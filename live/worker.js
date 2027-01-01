// Passes Yahoo Finance's current prices for the S&P 500 on to the dashboard. Browsers may not ask Yahoo themselves,
// and the page on GitHub Pages has no server of its own.
//   /day  today's prices in 5-minute steps
//   /now  only the latest price, a seventh of the size
// Both answer with a list of Yahoo's own replies, 20 stocks each. They are passed on unread, which keeps the
// work inside the free plan's limit. There is no secret here: the source needs no key.
const SITE = 'https://cshin123.github.io';
const LIST = SITE + '/stock-dashboard/symbols.json';
const SPARK = 'https://query1.finance.yahoo.com/v8/finance/spark?range=1d';
const KINDS = { '/day': { interval: '5m', keep: 60 }, '/now': { interval: '1d', keep: 25 } };
const SIZE = 20;            // the most Yahoo takes in one request
const made = {};            // the last good answer of each kind: {at, body}
const busy = {};

const reply = (body, status, more) => new Response(body, { status, headers: {
  'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': SITE, 'Cache-Control': 'no-store', ...more } });

async function symbols() {
  const r = await fetch(LIST, { cf: { cacheTtl: 3600, cacheEverything: true } });
  const list = r.ok ? await r.json() : null;
  if (!Array.isArray(list) || !list.length || list.length > 600 || !list.every(s => /^[\^A-Z.-]{1,8}$/.test(s))) throw new Error('no list of stocks: ' + r.status);
  return list;
}

async function collect({ interval, keep }) {
  const all = await symbols(), groups = [];
  for (let i = 0; i < all.length; i += SIZE) groups.push(all.slice(i, i + SIZE).map(encodeURIComponent).join(','));
  const parts = await Promise.all(groups.map(async g => {
    try {
      const r = await fetch(`${SPARK}&interval=${interval}&symbols=${g}`, { headers: { 'User-Agent': 'Mozilla/5.0' }, cf: { cacheTtlByStatus: { '200-299': keep, '300-599': 0 }, cacheEverything: true } });
      const text = await r.text();
      if (r.ok && text[0] === '{') return text;
      console.error('Yahoo answered', r.status);
    } catch (e) { console.error('Yahoo', e?.message); }
    return null;
  }));
  const good = parts.filter(Boolean);
  // A few missing stocks are fine, but a ranking with many missing would be wrong.
  if (good.length < groups.length * 0.9) throw new Error(`only ${good.length} of ${groups.length} groups arrived`);
  return '[' + good.join(',') + ']';
}

export default {
  async fetch(req) {
    const path = new URL(req.url).pathname, kind = KINDS[path];
    if (!kind) return reply('{"why":"not_found"}', 404);
    if (req.method !== 'GET') return reply('{"why":"method"}', 405);
    const old = made[path];
    if (old && Date.now() - old.at < kind.keep * 1e3) return reply(old.body, 200);
    try {
      const body = await (busy[path] ??= collect(kind).finally(() => { delete busy[path]; }));
      made[path] = { at: Date.now(), body };
      return reply(body, 200);
    } catch (e) {
      console.error(e?.message);
      return reply('{"why":"source"}', 502);
    }
  }
};
