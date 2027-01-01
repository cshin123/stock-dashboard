// Live prices for the "Live" tab. The simple page and the 3D market share one feed.
// The prices come through the small helper in live/, which runs on Cloudflare.
const SOURCE = 'https://stock-live.northpine8.workers.dev';
const AGAIN = 30e3, LATER = 300e3, STEP = 300;          // ask again while the market is open / closed; seconds in one step of the chart
const TZ = 'America/New_York';
const time = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
const date = new Intl.DateTimeFormat('en-CA', { timeZone: TZ });
const clock = t => { const [h, m] = time.format(t * 1e3).split(':'); return (h % 12 || 12) + ':' + m + (h < 12 ? ' AM' : ' PM'); };
const users = new Map();
let timer = 0, loading = null, fullAt = 0, asked = 0;

export const feed = {
  /** Other copies of the page, such as the one on claude.ai, may not reach the helper. */
  here: /(^|\.)github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname),
  ready: false, open: false, day: '', at: 0, times: [], slots: [], px: new Map(),
  /** `fn` runs after each update while `active()` is true for at least one user. */
  join(active, fn) { users.set(fn, active); },
  /** Resolves once there are prices to show. */
  async load() {
    if (!this.ready) await full();
    else if (Date.now() - asked > (this.open ? AGAIN * 2 : LATER)) { await tick(); return; }
    plan();
  },
  tab: [ 'live', 'Live', 'Live', 'the day so far' ],
  /** Puts the prices on the page's own stocks: L is the day so far, starting with the previous close, and c[6] the change. */
  apply(S, IX, D) {
    D.liveTimes = this.times;
    D.starts.live = D.dates.findLastIndex(d => d < this.day);
    this.tab[3] = this.open ? 'the day so far' : 'the day';
    for (const s of [...S, IX]) {
      const p = this.px.get(s === IX ? '^GSPC' : s.t.replace('.', '-'));
      if (p) { s.L = [p.before, ...p.v]; s.c[6] = (p.v.at(-1) / p.before - 1) * 100; }
      else { s.L = Array(this.times.length).fill(s.D.at(-1)); s.c[6] = null; }
    }
  },
  /** What to say about the age of the prices. */
  note() {
    const day = new Date(this.day + 'T12:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    return this.open ? 'Live prices, updated at ' + clock(this.at) + ' Eastern.' : 'The market is closed, so these are the final prices from ' + day + '. They start moving again when it opens.';
  }
};

const get = async path => {
  asked = Date.now();
  const r = await fetch(SOURCE + path, { cache: 'no-store', signal: AbortSignal.timeout(20e3) });
  if (!r.ok) throw new Error('live prices: ' + r.status);
  return Object.assign({}, ...await r.json());
};
const good = n => typeof n === 'number' && n > 0;

function full() {
  return loading ??= (async () => {
    const all = await get('/day'), index = all['^GSPC'], now = Date.now() / 1e3;
    if (!index?.timestamp?.length || !good(index.chartPreviousClose)) throw new Error('live prices: no index');
    // Before the opening bell Yahoo still answers with the session before.
    const day = date.format(index.timestamp[0] * 1e3), first = index.timestamp[0], last = index.timestamp.at(-1);
    const open = now >= index.start && now < index.end + 60 && date.format(now * 1e3) === day;
    const slots = []; for (let t = first - first % STEP; t <= last; t += STEP) slots.push(t);
    const px = new Map();
    for (const [sym, q] of Object.entries(all)) {
      const before = q.chartPreviousClose, v = Array(slots.length).fill(null);
      if (!good(before) || !q.timestamp?.length || date.format(q.timestamp.at(-1) * 1e3) !== day) continue;
      q.timestamp.forEach((t, i) => { const k = Math.floor((t - slots[0]) / STEP); if (k >= 0 && k < v.length && good(q.close[i])) v[k] = q.close[i]; });
      let seen = before; for (let i = 0; i < v.length; i++) seen = v[i] ??= seen;   // no trade in a step: the price stands
      px.set(sym, { before, v });
    }
    if (px.size < 450) throw new Error('live prices: only ' + px.size);
    Object.assign(feed, { ready: true, open, day, at: Math.floor(open ? now : last), slots, px, end: index.end }); label(); fullAt = Date.now();
  })().finally(() => { loading = null; });
}

// Only the newest price of each stock. It moves the last point, or adds one when five minutes have passed.
async function latest() {
  const all = await get('/now'), now = Date.now() / 1e3, index = all['^GSPC'];
  if (!index?.timestamp?.length || date.format(index.timestamp.at(-1) * 1e3) !== feed.day) return full();
  const { slots, px } = feed, slot = Math.min(now, feed.end) - Math.min(now, feed.end) % STEP, grow = slot > slots.at(-1);
  if (slot - slots.at(-1) > STEP * 2) return full();   // the page was away for a while
  if (grow) slots.push(slot);
  for (const [sym, p] of px) { const c = all[sym]?.close?.at(-1), v = good(c) ? c : p.v.at(-1); if (grow) p.v.push(v); else p.v[p.v.length - 1] = v; }
  feed.at = Math.floor(now); label();
}
function label() { feed.times = ['Previous close', ...feed.slots.map(t => time.format(t * 1e3))]; feed.times[feed.times.length - 1] = feed.open ? time.format(feed.at * 1e3) : 'Close'; }

const active = () => !document.hidden && [...users.values()].some(f => f());
function plan() { clearTimeout(timer); timer = setTimeout(tick, feed.open ? AGAIN : LATER); }
async function tick() {
  if (!active()) return;       // starts again when someone looks
  try {
    // Near the close, and now and then, everything is read again so that no gap or late correction stays.
    if (!feed.open || Date.now() / 1e3 >= feed.end || Date.now() - fullAt > 9e5) await full(); else await latest();
    for (const [fn, on] of users) if (on()) try { fn(); } catch (e) { console.error(e); }
  } catch (e) { console.error(e); }
  plan();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && feed.ready && active() && Date.now() / 1e3 - feed.at > 20) { clearTimeout(timer); tick(); } });
