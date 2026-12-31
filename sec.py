#!/usr/bin/env python3
"""Collect insider trades and big fund holdings of S&P 500 stocks from the SEC.

Usage: python3 sec.py insiders insiders.json   (adds the days since the last run)
       python3 sec.py funds funds.json         (does nothing until a new quarter is reported)

The SEC wants automated programs to name a contact. Set it in SEC_CONTACT; it is
sent to the SEC only and never printed. Needs nothing but Python.
"""
import json
import os
import re
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import update as u

ARCHIVE = "https://www.sec.gov/Archives/"
FIRST_DAYS, KEEP_DAYS = 45, 90
PER_SECOND = 7  # the SEC allows 10
CHANGE = 0.05  # a fund bought or sold if its number of shares moved at least this much
# Well-known funds that pick stocks themselves: SEC number and a word its registered name must contain.
FUNDS = {
    "Berkshire Hathaway": (1067983, "BERKSHIRE"), "Duquesne": (1536411, "DUQUESNE"),
    "Pershing Square": (1336528, "PERSHING"), "Appaloosa": (1656456, "APPALOOSA"),
    "Third Point": (1040273, "THIRD POINT"), "Tiger Global": (1167483, "TIGER GLOBAL"),
    "Coatue": (1135730, "COATUE"), "Lone Pine": (1061165, "LONE PINE"), "Viking Global": (1103804, "VIKING"),
    "Baupost": (1061768, "BAUPOST"), "Greenlight": (1489933, "DME"), "Soros": (1029160, "SOROS"),
    "Maverick": (934639, "MAVERICK"), "ValueAct": (1418814, "VALUEACT"), "Elliott": (1791786, "ELLIOTT"),
    "Icahn": (921669, "ICAHN"), "Starboard": (1517137, "STARBOARD"), "Trian": (1345471, "TRIAN"),
    "Farallon": (909661, "FARALLON"), "D1 Capital": (1747057, "D1"), "TCI": (1647251, "TCI"),
    "Dodge & Cox": (200217, "DODGE"), "Altimeter": (1541617, "ALTIMETER"), "Egerton": (1581811, "EGERTON"),
}
_lock, _next = threading.Lock(), [0.0]


def sec(url, tries=4):
    for n in range(tries):
        with _lock:
            wait = _next[0] - time.monotonic()
            _next[0] = max(time.monotonic(), _next[0]) + 1 / PER_SECOND
        if wait > 0:
            time.sleep(wait)
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Stock dashboard " + os.environ["SEC_CONTACT"].strip()})
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 404 or n == tries - 1:
                raise RuntimeError(f"SEC answered {e.code} for {url}") from None
        except OSError:
            if n == tries - 1:
                raise
        time.sleep(3 * 2 ** n)


def ciks():
    """{SEC number: [symbols]} from Wikipedia's S&P 500 table"""
    page = u.get(u.WIKI)
    table = re.search(r'<table[^>]*id="constituents".*?</table>', page, re.S).group(0)
    out = {}
    for row in re.findall(r"<tr.*?</tr>", table, re.S):
        cells = [re.sub(r"<[^>]+>", "", c).strip() for c in re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)]
        if len(cells) >= 7 and cells[6].isdigit():
            out.setdefault(int(cells[6]), []).append(cells[0])
    if sum(map(len, out.values())) < 490:
        raise SystemExit("Could not read the SEC numbers")
    return out


def text(node, path):
    found = node.find(path) if node is not None else None
    return (found.text or "").strip() if found is not None else ""


def form4(url, filed, symbols):
    """Open-market purchases (P) and sales (S) in one filing: [[filed, traded, symbol, side, person, role, dollars, planned]]"""
    raw = sec(url).decode("utf-8", "replace")
    m = re.search(r"<ownershipDocument>.*?</ownershipDocument>", raw, re.S)
    if not m:
        return []
    doc = ET.fromstring(m.group(0))
    if int(text(doc, "issuer/issuerCik") or 0) not in symbols:
        return []  # an S&P 500 company reporting its trade in another company
    listed = symbols[int(text(doc, "issuer/issuerCik"))]
    ticker = text(doc, "issuer/issuerTradingSymbol").upper().replace("-", ".").replace("/", ".")
    owner = doc.find("reportingOwner")
    rel = owner.find("reportingOwnerRelationship")
    yes = lambda tag, node=rel: text(node, tag).lower() in ("1", "true")
    role = ("officer" if yes("isOfficer") else "director" if yes("isDirector") else "holder" if yes("isTenPercentOwner") else "other")
    title = text(rel, "officerTitle") if role == "officer" else {"director": "Director", "holder": "Owns over 10%"}.get(role, "Insider")
    sums = {}
    for t in doc.iterfind("nonDerivativeTable/nonDerivativeTransaction"):
        code = text(t, "transactionCoding/transactionCode")
        try:
            dollars = float(text(t, "transactionAmounts/transactionShares/value")) * float(text(t, "transactionAmounts/transactionPricePerShare/value"))
        except ValueError:
            continue
        day = text(t, "transactionDate/value")[:10]
        if code in ("P", "S") and dollars > 0 and "2000" < day <= filed:
            old = sums.get(code, (0, ""))
            sums[code] = old[0] + dollars, max(old[1], day)
    sym = ticker if ticker in listed else listed[0]
    return [[filed, day, sym, "b" if code == "P" else "s", text(owner, "reportingOwnerId/rptOwnerName"), title[:60], round(d), int(yes("aff10b5One", doc))]
            for code, (d, day) in sums.items()]


def insiders(path):
    try:
        with open(path) as f:
            old = json.load(f)
    except FileNotFoundError:
        old = {"through": None, "from": None, "rows": []}
    today = datetime.now(u.NY).date()
    first = date.fromisoformat(old["through"]) + timedelta(1) if old["through"] else today - timedelta(FIRST_DAYS)
    symbols, rows, seen, through, lists = ciks(), old["rows"], 0, old["through"], {}
    # The SEC sometimes publishes a day's list a day or more late, even after the next one. Keep asking for
    # days without a list for 10 days; most of them turn out to be holidays.
    waiting = {date.fromisoformat(d) for d in old.get("missing", [])}
    days = waiting | {first + timedelta(n) for n in range((today - first).days)}
    missing = []
    for day in sorted(d for d in days if d.weekday() < 5):
        folder, name = f"{ARCHIVE}edgar/daily-index/{day.year}/QTR{(day.month + 2) // 3}/", f"form.{day:%Y%m%d}.idx"
        if folder not in lists:
            try:
                lists[folder] = {i["name"] for i in json.loads(sec(folder + "index.json"))["directory"]["item"]}
            except RuntimeError:
                if today.month % 3 != 1 or today.day > 10:
                    raise
                lists[folder] = set()  # a new quarter's folder appears with its first list
        if name not in lists[folder]:
            if day >= today - timedelta(10):
                missing.append(day.isoformat())
            continue
        urls = set()
        for line in sec(folder + name).decode("latin-1").splitlines():
            m = re.match(r"4 .*\s(\d+)\s+\d{8}\s+(edgar/data/\S+\.txt)\s*$", line)
            if m and int(m[1]) in symbols:
                urls.add(ARCHIVE + m[2])
        # The same filing can be listed under the company and under the person.
        urls = {x.rsplit("/", 1)[1]: x for x in urls}.values()
        with ThreadPoolExecutor(6) as pool:
            got = list(pool.map(lambda x: form4(x, day.isoformat(), symbols), urls))
        rows += [r for g in got for r in g]
        seen += len(got)
        through = max(through or "", day.isoformat())
        print(day, len(got), "filings", sum(map(len, got)), "trades", flush=True)
    keep = (today - timedelta(KEEP_DAYS)).isoformat()
    start = max(old["from"] or first.isoformat(), keep)
    rows = sorted(r for r in rows if r[0] >= keep)
    write(path, {"through": through, "from": start, "missing": missing, "rows": rows})
    print("insiders", start, "to", through, "| new filings", seen, "| rows", len(rows), Counter(r[3] for r in rows), "| no list yet", missing)


def holdings(cik, filing):
    """{CUSIP: shares} of one 13F report, without options"""
    base = f"{ARCHIVE}edgar/data/{cik}/{filing.replace('-', '')}/"
    names = [i["name"] for i in json.loads(sec(base + "index.json"))["directory"]["item"]]
    for name in names:
        if name.lower().endswith(".xml") and name.lower() != "primary_doc.xml":
            root = ET.fromstring(sec(base + urllib.parse.quote(name)))
            out = Counter()
            for row in root:
                v = {re.sub(r"\{.*\}", "", e.tag): (e.text or "").strip() for e in row.iter()}
                if v.get("sshPrnamtType") == "SH" and not v.get("putCall"):
                    out[v["cusip"].upper().zfill(9)] += int(float(v["sshPrnamt"]))
            return out
    raise RuntimeError(f"no table in {base}")


def tickers(cusips, known):
    """{CUSIP: symbol} from OpenFIGI, which is free; answers are kept so each is asked once"""
    ask = sorted(set(cusips) - set(known))
    for i in range(0, len(ask), 10):
        body = json.dumps([{"idType": "ID_CUSIP", "idValue": c, "exchCode": "US"} for c in ask[i:i + 10]]).encode()
        for n in range(5):
            try:
                req = urllib.request.Request("https://api.openfigi.com/v3/mapping", body, {"Content-Type": "application/json"})
                with urllib.request.urlopen(req, timeout=30) as r:
                    for c, a in zip(ask[i:i + 10], json.load(r)):
                        known[c] = a["data"][0]["ticker"].replace("/", ".") if a.get("data") else ""
                break
            except (urllib.error.HTTPError, OSError):
                if n == 4:
                    raise
                time.sleep(20)
        time.sleep(2.6)  # 25 requests a minute without a key
    return known


def splits(sym, start, end):
    """How many shares one share became between two days"""
    r = u.chart(sym, period1=int(start.timestamp()), period2=int(end.timestamp()), interval="1d", events="split")
    factor = 1
    for s in r.get("events", {}).get("splits", {}).values():
        factor *= s["numerator"] / s["denominator"]
    return factor


def funds(path):
    try:
        with open(path) as f:
            old = json.load(f)
    except FileNotFoundError:
        old = {"quarter": None, "cusips": {}, "of": []}
    today = datetime.now(u.NY).date()
    ends = [date(y, m, d) for y in (today.year - 1, today.year) for m, d in ((3, 31), (6, 30), (9, 30), (12, 31))]
    # Reports are due 45 days after the quarter ends.
    quarter, before = [e for e in reversed(ends) if e + timedelta(47) <= today][:2]
    if old["quarter"] == quarter.isoformat():
        print("funds", quarter, "already collected")
        return
    pairs = {}
    for name, (cik, word) in FUNDS.items():
        try:
            info = json.loads(sec(f"https://data.sec.gov/submissions/CIK{cik:010d}.json"))
            if word not in info["name"].upper():
                raise RuntimeError(f"is {info['name']}")
            r = info["filings"]["recent"]
            by = {}
            for form, day, filing in zip(r["form"], r["reportDate"], r["accessionNumber"]):
                if form == "13F-HR":
                    by.setdefault(day, filing)
            pairs[name] = [holdings(cik, by[q.isoformat()]) for q in (before, quarter)]
            a, b = map(len, pairs[name])
            print(name, "=", info["name"], a, b, flush=True)
            if max(a, b) > 2 * min(a, b):
                # The report itself changed, for example to cover more accounts, so comparing the two would mislead.
                del pairs[name]
                raise RuntimeError("holds more than twice as many stocks as in the other quarter")
        except (RuntimeError, KeyError, ET.ParseError) as e:
            print("skip", name, repr(e), flush=True)
    if len(pairs) < 12:
        raise SystemExit("Too few funds")
    members = {s for group in ciks().values() for s in group}
    cusips = tickers({c for p in pairs.values() for h in p for c in h}, old["cusips"])
    at = lambda d: datetime(d.year, d.month, d.day, 21, tzinfo=timezone.utc)
    factor, by = {}, {}
    for name, (a, b) in pairs.items():
        for c in {*a, *b}:
            sym = cusips.get(c)
            if sym not in members:
                continue
            if sym not in factor:
                factor[sym] = splits(sym, at(before), at(quarter))
            was, now = a[c] * factor[sym], b[c]
            side = "b" if now > was * (1 + CHANGE) else "s" if now < was * (1 - CHANGE) else None
            if side:
                kind = "new" if not was else "out" if not now else "more" if side == "b" else "less"
                by.setdefault(sym, {"b": [], "s": []})[side].append([name, kind])
    write(path, {"quarter": quarter.isoformat(), "of": sorted(pairs), "by": dict(sorted(by.items())), "cusips": cusips})
    print("funds", quarter, "| funds", len(pairs), "| stocks", len(by), "| splits", {k: v for k, v in factor.items() if v != 1})
    print("most bought", [(k, len(v["b"]), len(v["s"])) for k, v in sorted(by.items(), key=lambda x: -len(x[1]["b"]))[:10]])


def write(path, data):
    with open(path + ".tmp", "w") as f:
        f.write(json.dumps(data, separators=(",", ":")) + "\n")
    os.replace(path + ".tmp", path)


if __name__ == "__main__":
    {"insiders": insiders, "funds": funds}[sys.argv[1]](sys.argv[2])
