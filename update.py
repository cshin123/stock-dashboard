#!/usr/bin/env python3
"""Collect a year of S&P 500 prices and write data.json for the dashboard.

Usage: python3 -I update.py <output data.json>

Prices are daily closes from Yahoo Finance, adjusted for splits but not
dividends. Only finished trading sessions are used. Exits non-zero, without
writing anything, if the data is too incomplete to rank.
"""
import calendar
import html
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

NY = ZoneInfo("America/New_York")
UA = {"User-Agent": "Mozilla/5.0"}
WIKI = "https://en.wikipedia.org/wiki/List_of_S%26P_500_companies"
CHART = "https://query1.finance.yahoo.com/v8/finance/chart/"
PERIODS = [("1d", 0), ("1w", 0), ("1m", 1), ("3m", 3), ("6m", 6), ("1y", 12)]
INDEX = "^GSPC"
WORKERS = 6
MIN_COVERAGE = 0.97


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
    """Return [(date, close)] for finished sessions, oldest first."""
    start = int((now - timedelta(days=385)).timestamp())
    r = chart(sym, period1=start, period2=int(now.timestamp()) + 86400, interval="1d")
    end = r["meta"]["currentTradingPeriod"]["regular"]["end"]
    today = now.astimezone(NY).date()
    bars = {}
    for t, c in zip(r.get("timestamp", []), r["indicators"]["quote"][0].get("close", [])):
        d = datetime.fromtimestamp(t, NY).date()
        if c is None or (d == today and now.timestamp() < end + 900):
            continue
        bars[d] = c
    return sorted(bars.items())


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
        dates = [d for d, _ in series[INDEX]]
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
        closes = fill(dates, dict(series[sym]))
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
              "index": record(INDEX)}
    rows = [{"t": s, "n": members[s]["name"], "s": members[s]["sector"], **record(s)} for s in current]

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
