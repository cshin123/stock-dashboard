#!/usr/bin/env python3
"""Test the signals of update.py on past prices and write track.json for the page.

Usage: python3 backtest.py track.json   (needs numpy; run by hand now and then)

Every fifth trading day, each stock is sorted with the same rules the page uses.
It is then "bought" at the next day's close and held for 21 trading days, and its
return including dividends is compared with the SPY fund, which follows the
S&P 500. The stocks are today's members, so companies that dropped out are
missing, which flatters every row.
"""
import json
import os
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import update as u

YEARS, HOLD, STEP, WINDOW = 6, 21, 5, 264  # WINDOW: sessions update.py sees


def history(sym):
    """[(date, close, volume, close adjusted for dividends)]"""
    now = int(time.time())
    try:
        r = u.chart(sym, period1=now - YEARS * 365 * 86400, period2=now, interval="1d")
    except Exception as e:
        print("skip", sym, e, file=sys.stderr)
        return None
    q = r["indicators"]["quote"][0]
    rows = zip(r["timestamp"], q["close"], q["volume"], r["indicators"]["adjclose"][0]["adjclose"])
    return [(datetime.fromtimestamp(t, u.NY).date(), c, v, a) for t, c, v, a in rows if c and a][:-1]


def signals(rows):
    """{row index: (kind, week's volume / normal)}, the fast twin of u.trend and u.volume_ratios"""
    c = np.array([r[1] for r in rows])
    v = np.array([r[2] or np.nan for r in rows], float)
    total = np.concatenate([[0], np.cumsum(c)])
    avg = np.full(len(c), np.nan)
    avg[u.NORMAL - 1:] = (total[u.NORMAL:] - total[:-u.NORMAL]) / u.NORMAL
    gap, step = c / avg - 1, np.diff(np.log(c), prepend=np.log(c[0]))
    out = {}
    for k in range(WINDOW - 1, len(c)):
        g, month, quarter = gap[k], c[k] / c[k - u.MONTH] - 1, c[k] / c[k - u.QUARTER] - 1
        share = step[k - u.MONTH + 1:k + 1].max() / np.log1p(month) if month > 0 else 0
        seen = gap[k - WINDOW + u.NORMAL:k + 1]
        kind = ("spike" if month >= 0.05 and share >= 0.6 else
                "stretched" if g >= 0.15 or (g >= 0.08 and (seen < g).sum() >= 0.95 * (len(seen) - 1)) else
                "steady" if month > 0 and quarter > 0 and g > 0 and avg[k] > avg[k - u.MONTH] and share < 0.5 else
                "falling" if month < 0 and quarter < 0 and g < 0 else "mixed")
        normal = np.nanmedian(v[k - u.WEEK - u.NORMAL + 1:k - u.WEEK + 1])
        out[k] = kind, np.nanmean(v[k - u.WEEK + 1:k + 1]) / normal
    return out


def main(out_path):
    members = u.constituents()
    with ThreadPoolExecutor(u.WORKERS) as pool:
        spy, *stocks = pool.map(history, ["SPY", *members])
    dates = [r[0] for r in spy]
    at = {d: i for i, d in enumerate(dates)}
    market = np.array([r[3] for r in spy])
    found = {}  # day -> [(kind, volume ratio, return minus the market's)]
    checked = 0
    for rows in filter(None, stocks):
        for k, (kind, ratio) in signals(rows).items():
            i = at.get(rows[k][0])
            if i is None:
                continue
            if k == len(rows) - 1:
                assert u.trend([r[:3] for r in rows[-WINDOW:]])["k"] == kind, "the rules here and in update.py differ"
                checked += 1
            if i % STEP or k + 1 + HOLD >= len(rows) or i + 1 + HOLD >= len(dates):
                continue
            gain = rows[k + 1 + HOLD][3] / rows[k + 1][3] - market[i + 1 + HOLD] / market[i + 1]
            found.setdefault(i, []).append((kind, ratio, gain * 100))

    groups = {"steady": [], "spike": [], "stretched": [], "heavy": [], "any": []}
    for i, day in found.items():
        usual = np.median([r for _, r, _ in day])
        for kind, ratio, gain in day:
            for name in (kind, "heavy" if ratio >= max(1, 1.5 * usual) else None, "any"):
                if name in groups:
                    groups[name].append((i, gain))
    rows = {}
    for name, all_ in groups.items():
        by_day = {}
        for i, gain in all_:
            by_day.setdefault(i, []).append(gain)
        rows[name] = {"n": len(all_), "won": round(np.mean([g > 0 for _, g in all_]) * 100),
                      "by": round(float(np.mean([np.mean(g) for g in by_day.values()])), 1)}
    result = {"from": dates[min(found)].isoformat(), "to": dates[max(found)].isoformat(), "rows": rows}
    with open(out_path, "w") as f:
        f.write(json.dumps(result) + "\n")
    print(json.dumps(result), "| rules checked on", checked, "stocks")


if __name__ == "__main__":
    main(sys.argv[1])
