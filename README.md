# Stock dashboard

A 3D dashboard of the 10 best performing S&P 500 stocks over 1 day, 1 week, 1 month, 3 months, 6 months or 1 year.

- `index.html`, `simple.js`, `portal.js`, `cut.js`, `glass.js`, `chat.js`, `city.js`, `head.js`: the page. `three.module.min.js` is [three.js](https://threejs.org) (MIT license).
- `music/`, `v/`: background music and the recorded voice. `film/`: the opening films, in an upright and a wide cut, and where things are in each frame.
- `fresh.js`: added to the page when it is published, so a saved copy of an older version reloads itself.
- `app/`: the icon, name and full-screen start for phones that add the site to the home screen. `head.html` is added to the page when it is published. The PNG icons are drawn from `icon.svg`.
- `data.json`: prices, written by `update.py` from Yahoo Finance and Wikipedia's S&P 500 list. It also holds the volume, trend and sector signals behind "Where the money is going"; the rules are in `volume_ratios`, `trend` and `sector_flow` in `update.py`.
- `track.json`: how the signals did against the S&P 500 in the past, written by `backtest.py`, which is run by hand (it needs numpy).
- Trades by members of Congress come from [Kadoa's Congress Trading Monitor](https://github.com/kadoa-org/congress-trading-monitor) (MIT license, copyright 2026 Kadoa), which reads the official House and Senate reports.
- `insiders.json`, `funds.json`: insider trades and the holdings of well-known funds, written by `sec.py` from SEC reports. The SEC wants a contact address, which is the repository secret `SEC_CONTACT`; without it these files stay as they are.
- `money.js`: the "Where the money is going" section, shared by the simple page and the 3D market.
- `live.js`: the Live tab. During trading hours it asks the helper in `live/` for new prices every 30 seconds.
- `live/`: a small Cloudflare Worker that passes Yahoo Finance's current prices on to the page, which has no server of its own. The list of stocks it asks for is `symbols.json`, made when the site is published.
- `forecast.json`: Wall Street year-end targets with their sources. Updated by hand.
- `.github/workflows/site.yml`: collects new prices after each US trading day and publishes the site to GitHub Pages.

To run it locally: `python3 update.py data.json`, then `python3 -m http.server` and open http://localhost:8000.

Prices are for information only, not investment advice.
