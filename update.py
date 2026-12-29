#!/usr/bin/env python3
"""Collect a year of S&P 500 prices and write data.json for the dashboard.

Usage: python3 -I update.py <output data.json>

Prices are daily closes from Yahoo Finance, adjusted for splits but not
dividends. Trading volume from the same source gives the signals in "money". Only finished trading sessions are used. Exits non-zero, without
writing anything, if the data is too incomplete to rank.
"""
import calendar
import html
import json
import math
import os
import re
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
from statistics import mean, median
from zoneinfo import ZoneInfo

NY = ZoneInfo("America/New_York")
UA = {"User-Agent": "Mozilla/5.0"}
WIKI = "https://en.wikipedia.org/wiki/List_of_S%26P_500_companies"
CONGRESS = "https://github.com/kadoa-org/congress-trading-monitor"
CHART = "https://query1.finance.yahoo.com/v8/finance/chart/"
PERIODS = [("1d", 0), ("1w", 0), ("1m", 1), ("3m", 3), ("6m", 6), ("1y", 12)]
INDEX = "^GSPC"
WORKERS = 6
MIN_COVERAGE = 0.97
WEEK, MONTH, QUARTER, NORMAL = 5, 21, 63, 50  # trading sessions


def get(url, tries=4):
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                return r.read().decode("utf-8")
        except urllib.error.HTTPError as e:
            if e.code == 404 or attempt == tries - 1:
                raise
        except OSError:
            if attempt == tries - 1:
                raise
        time.sleep(2 ** (attempt + 1))


def constituents():
    page = get(WIKI)
    table = re.search(r'<table[^>]*id="constituents".*?</table>', page, re.S).group(0)
    out = {}
    for row in re.findall(r"<tr.*?</tr>", table, re.S):
        cells = re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)
        if len(cells) >= 3:
            sym, name, sector = (html.unescape(re.sub(r"<[^>]+>", "", c)).strip() for c in cells[:3])
            out[sym] = {"name": name, "sector": sector}
    if not 495 <= len(out) <= 510:
        raise SystemExit(f"Unexpected S&P 500 list size: {len(out)}")
    return out


def chart(sym, **params):
    url = CHART + urllib.parse.quote(sym.replace(".", "-")) + "?" + urllib.parse.urlencode(params)
    return json.loads(get(url))["chart"]["result"][0]


def daily(sym, now):
    """Return [(date, close, volume)] for finished sessions, oldest first."""
    start = int((now - timedelta(days=385)).timestamp())
    r = chart(sym, period1=start, period2=int(now.timestamp()) + 86400, interval="1d")
    end = r["meta"]["currentTradingPeriod"]["regular"]["end"]
    today = now.astimezone(NY).date()
    bars = {}
    quote = r["indicators"]["quote"][0]
    closes = quote.get("close", [])
    for t, c, v in zip(r.get("timestamp", []), closes, quote.get("volume") or [None] * len(closes)):
        d = datetime.fromtimestamp(t, NY).date()
        if c is None or (d == today and now.timestamp() < end + 900):
            continue
        bars[d] = c, v
    return [(d, c, v) for d, (c, v) in sorted(bars.items())]


def months_back(d, n):
    y, m = divmod(d.year * 12 + d.month - 1 - n, 12)
    return date(y, m + 1, min(d.day, calendar.monthrange(y, m + 1)[1]))


def start_date(dates, key, months):
    """Index in dates of the close a period is measured from."""
    if key == "1d":
        return len(dates) - 2
    last = dates[-1]
    target = last - timedelta(days=7) if key == "1w" else months_back(last, months)
    return max(i for i, d in enumerate(dates) if d <= target)


def intraday(sym, day):
    """Return {"HH:MM": price} in 5-minute steps for one session."""
    start = int(datetime(day.year, day.month, day.day, 9, 30, tzinfo=NY).timestamp())
    r = chart(sym, period1=start, period2=start + 23400, interval="5m")
    closes = r["indicators"]["quote"][0].get("close", [])
    return {datetime.fromtimestamp(t, NY).strftime("%H:%M"): c
            for t, c in zip(r.get("timestamp", []), closes) if c and t < start + 23400}


def fill(grid, values):
    """Values aligned to grid, gaps carried forward; None before the first one."""
    out, seen = [], None
    for g in grid:
        seen = values.get(g, seen)
        out.append(seen)
    return out


def pack(values):
    """[first price in cents, then changes in cents]"""
    cents = [round(v * 100) for v in values]
    return cents[:1] + [b - a for a, b in zip(cents, cents[1:])]


def volume_ratios(bars):
    """Volume on the last day and over the last week, as multiples of the
    median day in the 50 sessions before that week."""
    before = [v for *_, v in bars[-NORMAL - WEEK:-WEEK] if v]
    week = [v for *_, v in bars[-WEEK:]]
    if len(before) < NORMAL * 0.8 or not all(week):
        return None
    normal = median(before)
    return round(week[-1] / normal, 2), round(mean(week) / normal, 2)


def trend(bars):
    """Sort a stock's recent path into one of five plain descriptions.

    spike:     up 5% or more in a month, and one day made at least 60% of that
    stretched: 15% or more above its 50-day average, or 8% or more when that is
               further above it than on 95% of days in the past year
    steady:    up over a month and three months, above a rising 50-day average,
               with no single day making half of the month's gain
    falling:   down over a month and three months, and below its 50-day average
    mixed:     anything else
    """
    c = [b[1] for b in bars]
    if len(c) < NORMAL + QUARTER:
        return None
    averages = [mean(c[i - NORMAL + 1:i + 1]) for i in range(NORMAL - 1, len(c))]
    gaps = [p / a - 1 for p, a in zip(c[NORMAL - 1:], averages)]
    month, quarter = c[-1] / c[-1 - MONTH] - 1, c[-1] / c[-1 - QUARTER] - 1
    first = len(c) - MONTH
    best = max(range(first, len(c)), key=lambda i: c[i] / c[i - 1])
    share = math.log(c[best] / c[best - 1]) / math.log1p(month) if month > 0 else 0
    stretched = gaps[-1] >= 0.15 or (
        gaps[-1] >= 0.08 and sum(g < gaps[-1] for g in gaps) >= 0.95 * (len(gaps) - 1))
    if month >= 0.05 and share >= 0.6:
        kind = "spike"
    elif stretched:
        kind = "stretched"
    elif month > 0 and quarter > 0 and gaps[-1] > 0 and averages[-1] > averages[-1 - MONTH] and share < 0.5:
        kind = "steady"
    elif month < 0 and quarter < 0 and gaps[-1] < 0:
        kind = "falling"
    else:
        kind = "mixed"
    return {"k": kind, "x": int(stretched), "g": round(gaps[-1] * 100, 1), "m": round(month * 100, 1),
            "b": [round((c[best] / c[best - 1] - 1) * 100, 1), bars[best][0].isoformat()]}


def money(bars):
    """The volume and trend signals of one stock, or None without enough history."""
    ratios, path = volume_ratios(bars), trend(bars)
    return {"v": ratios, **path} if ratios and path else None


def up_share(stocks, weeks_ago):
    """Of all dollars traded in a week, the percentage traded in stocks on days
    they closed higher. Days without a change are left out. Also returns the
    dollars traded per stock."""
    up, total, each = 0, 0, {}
    for sym, bars in stocks.items():
        end = len(bars) - WEEK * weeks_ago
        for i in range(end - WEEK, end):
            if i < 1 or not bars[i][2]:
                continue
            (_, before, _), (_, close, volume) = bars[i - 1], bars[i]
            if close == before:
                continue
            dollars = close * volume
            total += dollars
            up += dollars * (close > before)
            each[sym] = each.get(sym, 0) + dollars
    return (round(up / total * 100, 1) if total else None), each


def week_change(bars):
    return (bars[-1][1] / bars[-1 - WEEK][1] - 1) * 100 if len(bars) > WEEK else None


def sector_flow(series, members, current):
    """This week against the week before, for each sector and for all stocks."""
    def group(symbols):
        stocks = {s: series[s] for s in symbols}
        now, each = up_share(stocks, 0)
        biggest = max(each, key=each.get)
        return {"up": now, "was": up_share(stocks, 1)[0],
                "mid": round(median(c for c in map(week_change, stocks.values()) if c is not None), 2),
                "top": [biggest, round(each[biggest] / sum(each.values()) * 100)]}

    sectors = sorted({members[s]["sector"] for s in current})
    return {"all": group(current),
            "sectors": [{"s": n, **group([s for s in current if members[s]["sector"] == n])} for n in sectors]}


def congress_reports(symbols):
    """Every trade on file for these stocks. The project keeps one file per stock,
    so fetch that folder in one go instead of asking for 500 files."""
    with tempfile.TemporaryDirectory() as tmp:
        def git(*args):
            subprocess.run(["git", *args], cwd=tmp, check=True, timeout=240, stdout=subprocess.DEVNULL)

        git("clone", "-q", "--depth", "1", "--filter=blob:none", "--no-checkout", CONGRESS, "repo")
        git("-C", "repo", "sparse-checkout", "set", "--no-cone", "/public/data/ticker/")
        git("-C", "repo", "checkout", "-q")
        rows = []
        for sym in symbols:
            path = os.path.join(tmp, "repo", "public", "data", "ticker", sym.replace(".", "-") + ".json")
            if os.path.isfile(path) and not os.path.islink(path):
                with open(path) as f:
                    rows += json.load(f)["trades"]
        return rows


def congress(symbols, last, days=90):
    """Trades members of Congress made in the past 90 days and have reported.

    Counts people, not trades or dollars: reports give only a dollar range, and
    one person can report hundreds of trades. Goes by the day of the trade,
    because late reports can hold trades that are years old.
    """
    since = (last - timedelta(days=days)).isoformat()
    rows = congress_reports(symbols)
    by, latest = {}, []
    for r in rows:
        sym, kind = (r["ticker"] or "").replace("-", "."), r["transaction_type"].split()[0]
        if (r["branch"] != "congress" or r["asset_class"] != "stock" or sym not in symbols or kind not in ("Purchase", "Sale")
                or not since <= r["transaction_date"] <= r["filing_date"]):
            continue
        side = "b" if kind == "Purchase" else "s"
        stock = by.setdefault(sym, {"b": set(), "s": set()})
        stock[side].add(r["filer_id"])
        latest.append([r["filing_date"], r["transaction_date"], sym, side, r["filer_name"], f'{r["party"]}-{r["state"]}',
                       r["amount_range_low"], r["amount_range_high"], r["doc_url"]])
    if not latest:
        raise ValueError("no trades")
    # The newest reports, at most two trades from each person so that one long report can't fill the list.
    latest.sort(key=lambda t: (t[0], t[1], t[7] or 0), reverse=True)
    shown, each = [], {}
    for t in latest:
        each[t[4]] = each.get(t[4], 0) + 1
        if each[t[4]] <= 2 and t[8].startswith("https://"):
            shown.append(t)
    return {"since": since, "to": max(r["filing_date"] for r in rows if r["branch"] == "congress"),
            "by": {k: [len(v["b"]), len(v["s"])] for k, v in sorted(by.items())}, "latest": shown[:8]}


def beside(name):
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), name)) as f:
        return json.load(f)


def insider_buys(symbols, least=10_000):
    """Stocks that insiders bought on the open market, from sec.py's insiders.json.

    Sales are left out: people sell for many ordinary reasons, such as taxes.
    Purchases under $10,000 are mostly automatic ones.
    """
    data = beside("insiders.json")
    buys = [r for r in data["rows"] if r[3] == "b" and r[6] >= least and r[2] in symbols]
    by = {}
    for _, _, sym, _, who, _, dollars, _ in buys:
        stock = by.setdefault(sym, [set(), 0])
        stock[0].add(who)
        stock[1] += dollars
    top = sorted(((s, len(p), d) for s, (p, d) in by.items()), key=lambda x: -x[2])
    latest = sorted(buys, key=lambda r: (r[0], r[1], r[6]), reverse=True)
    return {"since": data["from"], "to": data["through"], "top": top[:8],
            "latest": [[f, t, s, w, "Insider" if "remark" in role.lower() else role, d] for f, t, s, _, w, role, d, _ in latest[:8]]}


def big_funds(symbols):
    """What well-known funds bought and sold in the last reported quarter, from sec.py's funds.json."""
    data = beside("funds.json")
    return {"quarter": data["quarter"], "of": data["of"], "by": {s: v for s, v in data["by"].items() if s in symbols}}


def track_record():
    """What backtest.py found, kept next to this script."""
    return beside("track.json")


def main(out_path):
    now = datetime.now(timezone.utc)
    members = constituents()
    symbols = [INDEX, *members]

    def attempt(fn, *args):
        try:
            return fn(*args)
        except Exception as e:
            print(f"skip {args[0]}: {e}", file=sys.stderr)
            return None

    with ThreadPoolExecutor(WORKERS) as pool:
        series = dict(zip(symbols, pool.map(lambda s: attempt(daily, s, now), symbols)))
        if not series[INDEX]:
            raise SystemExit("No S&P 500 index prices")
        dates = [d for d, *_ in series[INDEX]]
        last = dates[-1]
        current = [s for s in members if series[s] and series[s][-1][0] == last]
        if len(current) < MIN_COVERAGE * len(members):
            raise SystemExit(f"Only {len(current)} of {len(members)} stocks have a {last} close")
        ticks = dict(zip(symbols, pool.map(lambda s: attempt(intraday, s, last), symbols)))

    dates = dates[start_date(dates, "1y", 12):]
    starts = {key: start_date(dates, key, months) for key, months in PERIODS}
    times = sorted(ticks[INDEX] or {})
    if not times:
        raise SystemExit(f"No intraday index prices for {last}")

    def record(sym):
        closes = fill(dates, {d: c for d, c, _ in series[sym]})
        offset = next(i for i, c in enumerate(closes) if c is not None)
        end = closes[-1]
        changes = [round((end / closes[i] - 1) * 100, 4) if closes[i] else None for i in starts.values()]
        previous = closes[-2] or end
        day = fill(times, {"": previous, **(ticks[sym] or {})})
        day = [previous if v is None else v for v in day]
        return {"c": changes, "o": offset, "d": pack(closes[offset:]), "i": pack([previous, *day, end])}

    missing = sorted(set(members) - set(current))
    header = {"updated": now.isoformat(timespec="seconds"), "missing": missing, "starts": starts,
              "dates": [d.isoformat() for d in dates], "times": ["Previous close", *times, "Close"],
              "index": record(INDEX), "week": dates[-1 - WEEK].isoformat()}
    # Signals are an extra. If the volume is missing, the prices still go out and the page hides that part.
    signals = {s: attempt(lambda _, b: money(b), s, series[s]) for s in current}
    if sum(map(bool, signals.values())) >= MIN_COVERAGE * len(current):
        header["flow"] = attempt(lambda _, *a: sector_flow(*a), "sector flow", series, members, current)
    else:
        print("skip signals: too little volume data", file=sys.stderr)
        signals = {}
    header["congress"] = attempt(lambda _, *a: congress(*a), "Congress", set(current), last)
    header["insiders"] = attempt(lambda _, *a: insider_buys(*a), "insiders", set(current))
    header["funds"] = attempt(lambda _, *a: big_funds(*a), "funds", set(current))
    header["track"] = attempt(lambda _: track_record(), "track record")
    rows = [{"t": s, "n": members[s]["name"], "s": members[s]["sector"], **record(s),
             **({"m": signals[s]} if signals.get(s) else {})} for s in current]

    def dump(x):
        return json.dumps(x, separators=(",", ":"))

    # The first line holds only the date, so it can be read without the rest.
    tmp = out_path + ".tmp"
    with open(tmp, "w") as f:
        f.write('{"asOf":' + dump(last.isoformat()) + ",\n" + dump(header)[1:-1] + ',\n"stocks":[\n')
        f.write(",\n".join(map(dump, rows)) + "\n]}\n")
    os.replace(tmp, out_path)

    print(f"As of {last}: {len(current)}/{len(members)} stocks; missing {missing}")
    for n, key in enumerate(starts):
        best = sorted((r for r in rows if r["c"][n] is not None), key=lambda r: -r["c"][n])[:10]
        print(key, "from", dates[starts[key]], "index", header["index"]["c"][n],
              [(r["t"], round(r["c"][n], 2)) for r in best])


if __name__ == "__main__":
    main(sys.argv[1])
