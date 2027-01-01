// The conversation. It understands ordinary questions, remembers what was just discussed, and answers only from the
// page's own prices and forecast.json. Everything runs in the page: no account, no server, nothing leaves the device.
//
// Every fixed sentence is in LINES, PARTS or a FIRMS phrase, because each one is also a recorded clip. If you add or change
// one, record it again (voice-maker/plan.py reads them from here), or the voice falls back to "this company".
export const LINES = {
  hello: ['Hello. I am the market. Ask me about any stock.', 'Hello again. What would you like to know?'],
  who: 'I am the market. Five hundred companies, one voice.',
  real: 'I am a program on this page, with a recorded voice. Everything I tell you comes from the numbers here.',
  thanks: ['You are welcome.', 'Any time. What else would you like to know?'],
  bye: 'Goodbye.',
  nice: 'I am glad you like it. What shall we look at next?',
  help: 'Ask me how a stock has done, compare two of them, or ask what Wall Street expects. You can follow up in your own words.',
  good: 'It is a good day for me. More stocks rose than fell.',
  bad: 'It has been a hard day. More stocks fell than rose.',
  jokes: ['Why did the stock bring a ladder? It heard that prices were going up.', 'I used to be a calm stock. Then I had an earnings call.', 'My favorite exercise is a market rally. My least favorite is a run on the bank.'],
  why: 'I only see prices, so I can not tell you why. I can tell you when.',
  advice: 'I can not tell you what to buy or sell, and nobody knows what comes next. I can tell you how it has done, or what Wall Street expects.',
  noTarget: 'I do not have analyst targets for single stocks, and I will not make one up. The link below has them. I do have projections for the whole market. Shall I go on?',
  opinions: 'These are opinions, and they are often wrong.',
  noForecast: 'The projections did not load. Please try again later.',
  noFirm: 'I do not have a target from them.',
  index: 'The S&P 500 is a list of about five hundred of the largest companies in America. When people say the market is up, they often mean this.',
  target: 'A price target is where an analyst thinks a price will be, usually a year from now. It is an opinion, not a promise.',
  sector: 'A sector is a group of companies in the same kind of business. There are eleven of them.',
  source: 'My prices are daily closes from Yahoo Finance. I update after each trading day.',
  lost: ['I am not sure what you mean. Ask about a company by name, compare two, or ask for the projections.', 'I did not follow that. Try something like, how has Apple done this year.'],
  which: 'Which company do you mean?',
  two: 'Which other company shall I compare it with?',
  more: 'Would you like its best day, its price, or a comparison?',
  yes: 'Good. What would you like to know?',
  no: 'All right. Just ask when you are ready.',
  first: 'That is the top of the list.',
  last: 'That is the bottom of the list.',
  nothing: 'I have not said anything yet.'
};
export const PARTS = {
  'the last close was': 'the last close was,', 'Its best day was': 'Its best day was,', 'Its worst day was': 'Its worst day was,', 'Its biggest move was': 'Its biggest move was,',
  'Its highest close was': 'Its highest close was,', 'Its lowest close was': 'Its lowest close was,', 'It is ahead of the S&P 500': 'It is ahead of the S and P five hundred.',
  'It is behind the S&P 500': 'It is behind the S and P five hundred.', 'Out in front is': 'Out in front is,', 'dollars became': 'dollars became,', 'dollars and': 'dollars and,', 'cents': 'cents.',
  'On a typical day it moves': 'On a typical day it moves,', 'The S&P 500 moves': 'The S and P five hundred moves,', 'The wildest stock is': 'The wildest stock is,', 'The calmest stock is': 'The calmest stock is,',
  'The strongest sector is': 'The strongest sector is,', 'The weakest sector is': 'The weakest sector is,', 'The leader there is': 'The leader there is,', 'Here are the top 3': 'Here are the top three.', 'Here are the top 5': 'Here are the top five.',
  'Here are the top 10': 'Here are the top ten.', 'Here are the bottom 3': 'Here are the bottom three.', 'Here are the bottom 5': 'Here are the bottom five.', 'Here are the bottom 10': 'Here are the bottom ten.',
  'Wall Street expects the S&P 500 to reach about': 'Wall Street expects the S and P five hundred to reach about,', 'above the last close': 'above the last close.', 'below the last close': 'below the last close.',
  'The highest target is': 'The highest target is,', 'The lowest target is': 'The lowest target is,', 'My prices are from': 'My prices are from,', 'thousand': 'thousand,', 'million': 'million,', 'billion': 'billion,', 'and': 'and'
};
for (const y of [2026, 2027, 2028, 2029]) PARTS['by the end of ' + y] = 'by the end of twenty ' + ({ 6: 'twenty-six', 7: 'twenty-seven', 8: 'twenty-eight', 9: 'twenty-nine' })[y % 10] + '.';
// Firms the recorded voice can name: more than the list uses today, so a weekly update can add one.
export const FIRMS = ['Deutsche Bank', 'UBS', 'Fundstrat', 'Goldman Sachs', 'Morgan Stanley', 'Barclays', 'Societe Generale', 'Citigroup', 'Wells Fargo', 'RBC', 'Bank of America', 'JPMorgan', 'Stifel',
  'Oppenheimer', 'Yardeni Research', 'HSBC', 'Scotiabank', 'Seaport Research', 'Jefferies', 'Ned Davis Research', 'Capital Economics', 'Evercore', 'BMO', 'Piper Sandler'];
const FIRM_WORDS = { 'Deutsche Bank': 'deutsche', 'Goldman Sachs': 'goldman', 'Morgan Stanley': 'morgan stanley', 'Societe Generale': 'societe|socgen', Citigroup: 'citi|citigroup|citibank', 'Wells Fargo': 'wells fargo|wells', 'Bank of America': 'bank of america|bofa', JPMorgan: 'jpmorgan|jp morgan|jpm|chase',
  'Yardeni Research': 'yardeni', 'Seaport Research': 'seaport', 'Ned Davis Research': 'ned davis', RBC: 'rbc|royal bank' };

const ALSO = { google: 'GOOGL', alphabet: 'GOOGL', facebook: 'META', instagram: 'META', whatsapp: 'META', youtube: 'GOOGL', coke: 'KO', 'coca cola': 'KO', chase: 'JPM', 'jp morgan': 'JPM', berkshire: 'BRK.B', 'warren buffett': 'BRK.B', disney: 'DIS', att: 'T', 'at and t': 'T',
  'procter and gamble': 'PG', 'p and g': 'PG', 'johnson and johnson': 'JNJ', jnj: 'JNJ', exxon: 'XOM', 'exxon mobil': 'XOM', boa: 'BAC', bofa: 'BAC', amex: 'AXP', 'home depot': 'HD', lilly: 'LLY', 'eli lilly': 'LLY', mcdonalds: 'MCD', starbucks: 'SBUX', square: 'XYZ', 'news corp': 'NWSA', 'super micro': 'SMCI',
  citi: 'C', citibank: 'C', ups: 'UPS', fedex: 'FDX', gm: 'GM', ge: 'GE', hp: 'HPQ', ibm: 'IBM', '3m': 'MMM', wells: 'WFC', schwab: 'SCHW', raytheon: 'RTX', kfc: 'YUM', 'taco bell': 'YUM', 'burger king': '', tiktok: '', windows: 'MSFT', xbox: 'MSFT', iphone: 'AAPL', aws: 'AMZN', 'best buy': 'BBY', 'the gap': '', 'crowd strike': 'CRWD', 'door dash': 'DASH', 'pay pal': 'PYPL', 'sales force': 'CRM', 'service now': 'NOW', 'black rock': 'BLK', 'master card': 'MA', 'gold man': 'GS', 'walt disney': 'DIS', 'at t': 'T' };
// First words of company names that people also use as ordinary words.
const PLAIN = new Set(('advanced air align american analog applied automatic avery ball bank best block booking boston bristol brown capital cardinal charter church citizens coherent comfort consolidated constellation crown digital dollar edwards electronic equity everest expand extra fair federal first ' +
  'fox general genuine global globe henry home host human intuitive interactive intercontinental international invitation iron jack key live martin match meta mid monster morgan news northern old on packaging palo parker philip principal progressive public quest ralph raymond realty regency regions republic rocket ' +
  'rollins ross royal simon southern southwest stanley state steel stock storage take target the tractor trade travelers union united universal ventas vertex walt waste waters western west williams willis johnson charles gen micro').split(' '));
// Tickers that are also words, so they only count in capitals.
const WORDS = new Set('a all are it on so now key low fast has can cat day ball pool well dash deck cost tech doc gen ice fox hood love met coin eg es ed el d dow the pay arm man fun big cf be ben mas mos pm am ms ma pa ip hon host hum low iv dis ea flex form gap cd car call open out are for net nice mix post run see sun tap tax top true two way win wow ups up odd link line hal emr hig ice tel ter tdy pep o q c f v t l p r'.split(' '));

export const simple = s => ' ' + s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/s&p/g, 's and p').replace(/&/g, ' and ').replace(/['’.]/g, '').replace(/(\d),(?=\d{3})/g, '$1').replace(/[^a-z0-9$]+/g, ' ').trim() + ' ';
function near(a, b) { // Edit distance, for misspelled names
  let p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(p[j] + 1, n[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = n } return p[b.length];
}

/** env: {S, IX, D, forecast(), key(), show(key), top()} with S[i] = {t, n, s, c[6], D[]}. reply(text) -> null | {text, chips, links, stock, sector, card, list, reset} */
export function createChat(env) {
  const { S, IX, D } = env, KEYS = ['1d', '1w', '1m', '3m', '6m', '1y', 'live'], OVER = ['the day', 'the week', 'the month', 'the past 3 months', 'the past 6 months', 'the year', 'the day so far'];
  const cx = { stock: null, others: [], topic: null, sector: null, rank: null, offer: null, said: null, n: {}, amount: 1000 };
  const pi = () => KEYS.indexOf(env.key()), over = () => 'over ' + OVER[pi()];
  const num = (n, d = 2) => Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) + '%';
  const way = (c, d) => (c < 0 ? 'down ' : 'up ') + num(c, d), usd = (n, d = 0) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const date = i => new Date(D.dates[i] + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const name = s => s.n.replace(/ \((?:The|Class.*?)\)/, '').replace(/,? (Inc\.|Company|Corporation|Corp\.?)$/, '').replace(/[.,]+$/, '');
  const turn = k => { const a = LINES[k]; if (!Array.isArray(a)) return a; cx.n[k] = (cx.n[k] ?? -1) + 1; return a[cx.n[k] % a.length] };
  const ranked = () => S.filter(s => s.c[pi()] != null).sort((a, b) => b.c[pi()] - a.c[pi()]);
  const mid = a => { a = [...a].sort((x, y) => x - y); const n = a.length >> 1; return a.length % 2 ? a[n] : (a[n - 1] + a[n]) / 2 };
  const last = s => s.D[s.D.length - 1], start = () => env.key() === '1d' ? D.starts['1d'] : D.starts[env.key()];
  const moves = (s, a = 0) => { const o = []; for (let i = a + 1; i < s.D.length; i++) if (s.D[i - 1] != null && s.D[i] != null) o.push([(s.D[i] / s.D[i - 1] - 1) * 100, i]); return o };
  const typical = s => mid(moves(s).map(m => Math.abs(m[0])));
  const words = S.map(s => { const full = simple(s.n).replace(/ (inc|corp|corporation|company|companies|co|plc|ltd|group|holdings|platforms|class [abc]|the|nv|sa|incorporated)(?= )/g, '').replace(/ (class [abc]|the)(?= )/g, '').trim(); return { s, full, one: full.split(' ')[0] } });

  function find(text) { // Every company mentioned, in the order it was mentioned
    let t = simple(text).replace(/\$(?=[a-z])/g, ''); const got = [], take = (s, at, w) => { if (s && !got.some(g => g[1] === s)) got.push([at, s]); t = t.slice(0, at) + ' ' + '~'.repeat(w.length) + t.slice(at + 1 + w.length) };
    const seek = w => t.search(new RegExp(' ' + w.replace(/[$]/g, '\\$') + '(?=s? )'));
    for (const [w, k] of Object.entries(ALSO).sort((a, b) => b[0].length - a[0].length)) { const at = seek(w); if (at >= 0) take(S.find(s => s.t === k), at, w) }
    for (const { s, full } of [...words].sort((a, b) => b.full.length - a.full.length)) if (full.length > 2 && (!PLAIN.has(full) || text.slice(1).includes(name(s).split(' ')[0]) || new RegExp(' (about|has|is|did|for|of|buy|compare|and|or|with|at|in|vs|versus|to|than) ' + full + ' (stock |shares? |done |doing |and |or |this |over |today )?').test(simple(text)) && !/ price targets? /.test(simple(text)))) { const at = seek(full); if (at >= 0) take(s, at, full) }
    for (const { s, one } of words) if (one.length > 3 && !PLAIN.has(one) || one.length === 3 && /^(aes|bny|cbre|cme|cvs|dte|hca|kkr|kla|nrg|pnc|ppg|ppl|rtx|sba|tjx|tko|amd|cdw|gap)$/.test(one)) { const at = seek(one); if (at >= 0) take(s, at, one) }
    for (const s of S) { const k = s.t.toLowerCase().replace('.', ''), caps = new RegExp('(^|[^A-Za-z])\\$?' + s.t.replace('.', '\\.') + '(?![A-Za-z])').test(text) && text !== text.toUpperCase();
      if (caps && !(s.t === 'A' || s.t === 'IT' && !/\bIT\b/.test(text)) || s.t.length > 2 && !WORDS.has(k) || t.trim() === k) { const at = t.search(new RegExp(' ' + k + '(?= )')); if (at >= 0) take(s, at, k) } }
    if (!got.length) for (const m of t.matchAll(/ ([a-z]{5,})(?= )/g)) { // Nothing exact: allow a small slip in a long word
      if (COMMON.has(m[1])) continue; let b = null, v = 9; for (const { s, one } of words) if (one.length > 4 && !PLAIN.has(one) && one[0] === m[1][0]) { const d = near(m[1], one); if (d < v) { v = d; b = s } } if (v <= (m[1].length > 6 ? 2 : 1)) take(b, m.index, m[1]) }
    return got.sort((a, b) => a[0] - b[0]).map(g => g[1]);
  }
  const SECTORS = [...new Set(S.map(s => s.s))], NICK = [['Information Technology', 'tech|technology|software|chips?|semiconductors?|computers?'], ['Health Care', 'health|healthcare|health care|medical|pharma|drugs?|medicine|biotech'], ['Financials', 'financials?|finance|banks?|banking|insurance'], ['Energy', 'energy|oil|gas'], ['Communication Services', 'communications?|communication services|media|telecom'],
    ['Consumer Staples', 'staples|consumer staples|food|groceries|grocery'], ['Consumer Discretionary', 'discretionary|consumer discretionary|retail|shopping'], ['Industrials', 'industrials?|industry|defense|manufacturing'], ['Materials', 'materials|mining|chemicals'], ['Real Estate', 'real estate|property|reits?'], ['Utilities', 'utilities|utility|electricity|power companies']];
  const period = t => { const r = [[/ (6|six) months? | half (a )?year | 6m /, '6m'], [/ (3|three) months? | quarter | 3m /, '3m'], [/ (this|past|last|a|one|1|the|per|whole|full) (last |past |whole |full )?year | 12 months | twelve months | 1y | yearly | annual | year to date | ytd /, '1y'], [/ months? | 1m | monthly /, '1m'], [/ weeks? | 1w | weekly /, '1w'], [/ (1|one|a|the|past|last|this) day | today | todays | daily | 1d | yesterday | right now /, '1d']]; return r.find(x => x[0].test(t))?.[1] ?? null };

  // ---- answers ----
  const seeChart = 'See the chart', ST = {};
  const chipsFor = (s, not) => [['Best day', 'best'], ['Compare it', 'compare'], ['Projections', 'project'], ['Why?', 'why'], ['Its price', 'price'], ['If I put in $1,000', 'if'], ['How risky is it?', 'risk']].filter(c => c[1] !== not).map(c => c[0]).slice(0, 5).concat(seeChart);
  const about = (s, topic, text, more = {}) => { cx.others = cx.stock && cx.stock !== s ? [cx.stock] : cx.others.filter(x => x !== s).slice(0, 3); cx.stock = s; cx.topic = topic; cx.sector = null; const r = ranked().indexOf(s); cx.rank = r < 0 ? null : r; return { text, stock: s, chips: chipsFor(s, topic), ...more } };
  const short = s => ({ text: name(s) + ' has not traded long enough for that.', stock: s, chips: ['Its price', 'Projections'] });
  const site = s => s.t.toLowerCase();
  ST.report = s => { const c = s.c[pi()], a = ranked(); if (c == null) return short(s); const x = IX.c[pi()]; return about(s, 'report', name(s) + ' is ' + way(c) + ' ' + over() + '. That is number ' + (1 + a.indexOf(s)) + ' of ' + a.length + '. It is ' + (c >= x ? 'ahead of' : 'behind') + ' the S&P 500.') };
  ST.price = s => about(s, 'price', name(s) + ': the last close was ' + usd(last(s), 2) + '.');
  const swing = (s, only) => { let a = start(); if (D.dates.length - a < 5) a = D.starts['1w']; const yr = D.dates.length - a < 8 && ['1d', 'live'].includes(env.key()); if (yr) a = D.starts['1y']; const m = moves(s, a).sort((x, y) => y[0] - x[0]); return m.length ? { m, span: yr ? 'over the year' : over() } : null };
  ST.best = s => { const w = swing(s); if (!w) return short(s); const b = w.m[0], z = w.m.at(-1); return about(s, 'best', name(s) + ', ' + w.span + '. Its best day was ' + date(b[1]) + ', ' + way(b[0], 1) + '. Its worst day was ' + date(z[1]) + ', ' + way(z[0], 1) + '.') };
  ST.why = s => { const w = swing(s); if (!w) return short(s); const b = w.m.reduce((x, y) => Math.abs(y[0]) > Math.abs(x[0]) ? y : x); return about(s, 'why', LINES.why + ' ' + name(s) + ', ' + w.span + '. Its biggest move was ' + date(b[1]) + ', ' + way(b[0], 1) + '.', { links: [['Latest ' + name(s) + ' news on Yahoo Finance', 'https://finance.yahoo.com/quote/' + s.t.replace('.', '-') + '/news/']] }) };
  ST.high = s => { let hi = 0, lo = 0; const v = s.D; v.forEach((x, i) => { if (x == null) return; if (!v[hi] || x > v[hi]) hi = i; if (!v[lo] || x < v[lo]) lo = i }); return about(s, 'high', name(s) + ', over the year. Its highest close was ' + usd(v[hi], 2) + ' on ' + date(hi) + '. Its lowest close was ' + usd(v[lo], 2) + ' on ' + date(lo) + '.') };
  ST.risk = s => { const a = typical(s), b = typical(IX); return about(s, 'risk', name(s) + '. On a typical day it moves ' + num(a, 1) + '. The S&P 500 moves ' + num(b, 1) + '.') };
  ST.if = s => { const c = s.c[pi()]; return c == null ? short(s) : about(s, 'if', name(s) + ', ' + over() + '. ' + usd(cx.amount) + ' became ' + usd(cx.amount * (1 + c / 100)) + '.') };
  ST.project = s => { cx.offer = () => market(); return about(s, 'project', name(s) + '. ' + LINES.noTarget, { chips: ['Yes, the whole market', 'Best day', 'How risky is it?', seeChart], links: [['Analyst targets for ' + name(s), 'https://stockanalysis.com/stocks/' + site(s) + '/forecast/']] }) };
  ST.advice = s => about(s, 'advice', LINES.advice, { chips: ['How has it done?', 'Projections', 'How risky is it?', 'Compare it'] });
  const versus = list => { const l = list.slice(0, 4).filter(s => s.c[pi()] != null).sort((a, b) => b.c[pi()] - a.c[pi()]); if (l.length < 2) return short(list[0]); cx.others = list.slice(1); const r = about(list[0], 'versus', l.map((s, i) => name(s) + ' is ' + way(s.c[pi()]) + (i ? '' : ' ' + over())).join('. ') + '. Out in front is ' + name(l[0]) + '.');
    cx.others = list.slice(1); r.stock = l[0]; r.chips = ['This year', 'This week', 'If I put in $1,000', 'Projections', seeChart]; return r };
  const peer = s => ranked().filter(x => x.s === s.s && x !== s).sort((a, b) => Math.abs(IXR(a) - IXR(s)) - Math.abs(IXR(b) - IXR(s)))[0], IXR = s => BIG.indexOf(s.t) < 0 ? 99 : BIG.indexOf(s.t);

  function market(firm) {
    const f = env.forecast(); cx.topic = 'market'; cx.offer = null; if (!f?.firms?.length) return { text: LINES.noForecast };
    const now = last(IX), gap = v => { const g = (v / now - 1) * 100; return 'That is ' + num(g, 1) + (g < 0 ? ' below' : ' above') + ' the last close.' }, n = v => v.toLocaleString('en-US'), list = [...f.firms].sort((a, b) => b[1] - a[1]), chips = ['Who is most hopeful?', 'Who is most worried?', 'What does Goldman think?', 'What is a price target?'];
    const card = { type: 'targets', firm };
    if (firm) { const x = list.find(y => y[0] === firm); if (!x) return { text: LINES.noFirm, chips, card: { type: 'targets' } }; return { text: firm + ' expects ' + n(x[1]) + ' by the end of ' + f.end + '. ' + gap(x[1]), card, chips } }
    const avg = Math.round(list.reduce((a, x) => a + x[1], 0) / list.length), z = list.at(-1);
    return { text: 'Wall Street expects the S&P 500 to reach about ' + n(avg) + ' by the end of ' + f.end + '. ' + gap(avg) + ' The highest target is ' + n(list[0][1]) + ', from ' + list[0][0] + '. The lowest target is ' + n(z[1]) + ', from ' + z[0] + '. ' + LINES.opinions, card, chips };
  }
  function list(n, low) { const a = ranked(), l = low ? a.slice(-n).reverse() : a.slice(0, n), say = 'Here are the ' + (low ? 'bottom ' : 'top ') + n; cx.topic = 'list'; cx.stock = l[0]; cx.rank = a.indexOf(l[0]);
    return { text: say + ' ' + over() + '. ' + (n > 5 ? '' : l.map(s => name(s) + ' is ' + way(s.c[pi()], 1)).join('. ') + '.'), rows: l.map(s => [s, a.indexOf(s) + 1]), reset: true, chips: [low ? 'The best ones' : 'The worst ones', 'Strongest sector', 'This year', 'This week'] } }
  const sectors = () => SECTORS.map(n => [mid(S.filter(s => s.s === n && s.c[pi()] != null).map(s => s.c[pi()])), n]).sort((a, b) => b[0] - a[0]);
  function sector(n, lead = '') { const a = ranked().filter(s => s.s === n), m = mid(a.map(s => s.c[pi()])); cx.topic = 'sector'; cx.sector = n; cx.stock = a[0]; return { text: lead + 'The middle ' + n + ' stock is ' + way(m, 1) + ' ' + over() + '. The leader there is ' + name(a[0]) + '.', sector: n, chips: ['Tell me about the leader', 'Weakest sector', 'Strongest sector', 'This year'] } }
  function health() { const a = ranked(), up = a.filter(s => s.c[pi()] > 0).length; cx.topic = 'health'; return { text: 'The S&P 500 is ' + way(IX.c[pi()], 1) + ' ' + over() + '. ' + up + ' of ' + a.length + ' went up.', reset: true, chips: ['Projections', 'Strongest sector', 'Top 5', 'Worst 5', 'This year'] } }
  const START = ['How is the market?', 'What are the projections?', 'Top 5 this year', 'Compare Apple and Microsoft', 'Tell me a joke'];
  const plain = (k, chips = START) => ({ text: turn(k), chips });
  function again() { // The same question for a new company or period
    const t = cx.topic, s = cx.stock; if (t === 'versus') return versus([s, ...cx.others]); if (t === 'list') return list(5); if (t === 'health') return health(); if (t === 'sector' && cx.sector) return sector(cx.sector); if (s && ST[t]) return ST[t](s); return null }

  function answer(text) {
    const t = simple(text), has = r => r.test(t); let firm = null;
    // Controls belong to the page: the mix, the tour, replay, the games and the shapes
    if (has(/ (mix|tour|replay|rewind|time ?lapse|game|quiz|guess|guessing|draw|drawing|full ?screen|stop|pause|be quiet|hologram|galaxy|spiral|planet|pyramid|mountain) /) || has(/^ (play|show me the|go to|switch to) /) && has(/ (play|globe|sphere|peak|city|towers|head) /) || has(/^ (reset|home|back|globe|peak|city|head|zoom out|clear) $/)) return null;
    const asksAhead = has(/ (projections?|projected|projecting|forecasts?|predictions?|predict|expect|expects|expecting|expected|experts|expectations?|price targets?|targets? prices?|targets|analysts?|wall street|outlook|next (year|12 months|twelve months|month|week|quarter|few)|in the future|future|2027|2028|going to (go|be|do|happen|rise|fall|crash|drop)|gonna|where (is|will|are) .* (going|heading|headed|be)|headed|heading|will ([a-z0-9]+ ){1,4}(go|be|rise|fall|crash|drop|keep|grow|do|hit|reach|recover|continue|end|happen)|upside|strategists?|going (up|down)|bullish|bearish|hopeful|optimistic|pessimistic|worried) /);
    let all = find(text); const k = asksAhead ? null : period(t);
    const they = has(/ (it|its|that|this one|this stock|that one|that stock|they|their|them|he|same|the leader|the company|this company) /), money = t.match(/ \$ ?(\d+)( ?(k|thousand|million))?(?= )/) || t.match(/ (\d+)( ?(k|thousand|million))? (dollars|bucks|usd)(?= )/) || t.match(/ (\d+)( ?(k|thousand|million))(?= )/) || t.match(/ (?:put|invest|invested|investing|spent) (\d{2,})( (k|thousand|million))?(?= )/);
    if (k && k !== env.key()) env.show(k);

    if (asksAhead && !all.length && has(/ (first|top|best|leading|leader|winner|second|third|worst|last)( (one|stock|company|performer))? $/)) all = [ranked().at(has(/ second/) ? 1 : has(/ third/) ? 2 : has(/ (worst|last)/) ? -1 : 0)];
    // What Wall Street thinks
    for (const n of FIRMS) if (new RegExp(' (' + (FIRM_WORDS[n] || n.toLowerCase()) + ')s? ').test(t) && !new RegExp(' (for|about|on) (' + (FIRM_WORDS[n] || n.toLowerCase()) + ') ').test(t)) { firm = n; break }
    if (firm && (asksAhead || has(/ (thinks?|says?|believes?|views?|opinion|call) /) || cx.topic === 'market') && !(all.length > 1)) return market(firm);
    if (has(/ (what is|whats|what does|explain|meaning of|define) .*(price target|target) /)) return plain('target', ['What are the projections?', 'Top 5']);
    if (cx.topic === 'market' || asksAhead) { const f = [...(env.forecast()?.firms || [])].sort((a, b) => b[1] - a[1]);
      if (f.length && !all.length && has(/ (hopeful|optimistic|bullish|highest|most positive|upside) /)) return market(f[0][0]); if (f.length && !all.length && has(/ (worried|pessimistic|bearish|lowest|most negative|negative) /)) return market(f.at(-1)[0]) }
    const advice = has(/ (should (i|we|you)|good (buy|investment|time)|worth (buying|it)|buy|sell|invest in|recommend|recommendation|advice) /) && !has(/ (invested|if i) /);
    if (advice) { const s = all[0] || (they && cx.stock); if (s) return ST.advice(s); cx.topic = 'advice'; return { text: LINES.advice, chips: ['What are the projections?', 'Top 5 this year', 'Calmest stock'] } }
    if (asksAhead) { if (all.length) return ST.project(all[0]); if (they && cx.stock && !has(/ market | s and p | index | stocks /) && cx.topic !== 'market') return ST.project(cx.stock); return market() }

    // Small talk
    if (!all.length) {
      if (has(/^ (yes|yeah|yep|yup|sure|ok|okay|please|go on|go ahead|do it|continue|yes please|sounds good)( please| the whole market| go on)? $/) || has(/^ yes /)) { const o = cx.offer; cx.offer = null; if (o) return o(); if (cx.stock) return { text: LINES.more, chips: chipsFor(cx.stock), quiet: true }; return plain('yes') }
      if (has(/^ (no|nope|nah|no thanks|no thank you|not now|never mind|nevermind) $/)) { cx.offer = null; return plain('no') }
      if (has(/ (thanks|thank you|thank|thx|cheers) /)) return plain('thanks');
      if (has(/ (bye|goodbye|good night|see you|later) $/)) return { text: LINES.bye };
      if (has(/ (repeat|say that again|say it again|what did you say|pardon|come again) /)) return cx.said || { text: LINES.nothing, chips: START };
      if (has(/ (joke|funny|make me laugh) /)) return plain('jokes', ['Another joke', ...START.slice(0, 3)]);
      if (has(/ (are you (real|human|alive|a robot|an ai|ai|a person|a bot|claude|chatgpt|jarvis)|how do you work|who made you) /)) return plain('real');
      if (has(/ (who are you|what are you|your name|introduce yourself) /)) return plain('who');
      if (has(/ (how are you|hows it going|how do you feel|whats up|how you doing|how are things) /) && !has(/ market | stocks /)) { const a = S.filter(s => s.c[0] != null); return plain(a.filter(s => s.c[0] > 0).length * 2 >= a.length ? 'good' : 'bad') }
      if (has(/ (help|what can you|what can i|what do you (do|know)|how does this work|what should i ask) /)) return plain('help');
      if (has(/^ (hello|hi|hey|yo|howdy|good (morning|afternoon|evening))( there| again)? $/)) return plain('hello');
      if (has(/ (cool|awesome|amazing|wow|great|nice|love (it|this)|impressive|good job|well done|incredible) $/) && t.split(' ').length < 8) return plain('nice');
      if (has(/ (where|how) .*(data|prices|numbers|information) .*(from|come)| (get|got) your | your source | sources? | how often | when .*update /)) return plain('source');
      if (has(/ (how (old|recent|current|fresh)|what (day|date)|as of when|up to date) /)) return { text: 'My prices are from ' + date(D.dates.length - 1) + '.', chips: START };
      if (has(/ (what is|whats|what are|explain|define|tell me about|meaning of) (the |an? )?(s and p|sp500|sp|index)( 500)? /)) return plain('index', ['How is the market?', 'What are the projections?', 'Top 5']);
      if (has(/ (what is|whats|what are|explain|define) (an? |the )?(sectors?) /)) return plain('sector', ['Strongest sector', 'Weakest sector', 'How is tech doing?']);
    }

    // Lists, sectors and the market as a whole
    const wild = has(/ (most volatile|riskiest|wildest|jumpiest|most risky|most dangerous|biggest swings) /), calm = has(/ (calmest|safest|steadiest|least volatile|least risky|most stable|quietest) /);
    if (wild || calm) { const a = S.filter(s => moves(s).length > 120).map(s => [typical(s), s]).sort((x, y) => x[0] - y[0]), x = wild ? a.at(-1) : a[0]; return about(x[1], 'risk', 'The ' + (wild ? 'wildest' : 'calmest') + ' stock is ' + name(x[1]) + '. On a typical day it moves ' + num(x[0], 1) + '. The S&P 500 moves ' + num(typical(IX), 1) + '.') }
    const low = has(/ (worst|bottom|losers?|loser|falling|fell|lowest|weakest|biggest (drop|loss|losers?|fall)|down the most|lost the most) /), high = has(/ (best|top|winners?|leaders?|leading|highest|strongest|biggest (gain|gains|gainers?|winners?)|up the most|gained the most|gainers?|favou?rite) /);
    if (has(/ sectors? /) && (low || high)) { const a = sectors(), x = low ? a.at(-1) : a[0]; return sector(x[1], 'The ' + (low ? 'weakest' : 'strongest') + ' sector is ' + x[1] + '. ') }
    if (!all.length && !has(/ (best|worst) day/)) {
      const m = t.match(/ (?:top|bottom|best|worst|first|last) (\d+|three|five|ten)(?= )(?! (day|week|month|year))/); if (m && (low || high || has(/ bottom /))) { const n = { three: 3, five: 5, ten: 10 }[m[1]] || +m[1]; return list(n <= 3 ? 3 : n <= 7 ? 5 : 10, low) }
      if ((low || high) && has(/ (stocks|companies|ones|list|performers|winners|losers|gainers) /)) return list(5, low);
      const rank = t.match(/ (?:number|rank|no|place|position|spot) (\d+) /) || t.match(/ (\d+)(?:st|nd|rd|th) /), a = ranked();
      if (rank && a[rank[1] - 1]) return ST.report(a[rank[1] - 1]);
      if (cx.rank != null && has(/ (next|after (that|it|them)|below (it|that|them)|runner up|second|behind (it|them)) /)) return a[cx.rank + 1] ? ST.report(a[cx.rank + 1]) : { text: LINES.last };
      if (cx.rank != null && has(/ (previous|before (that|it|them)|above (it|that|them)|ahead of (it|them)) /)) return cx.rank ? ST.report(a[cx.rank - 1]) : { text: LINES.first };
      if (has(/ (random|surprise me|interesting|pick one|pick a stock|any stock) /)) return ST.report(S[Math.floor(Math.random() * S.length)]);
      const n = NICK.find(([, w]) => new RegExp(' (' + w + ') ').test(t)); if (n && !(they && cx.stock && has(/ (compare|versus|vs) /))) return sector(n[0]);
      if (has(/ (market|index|s and p|sp500|stocks|wall street|economy|everything|how many) /) && !has(/ (reset|show me the whole|zoom) /) && !(they && cx.stock && has(/ (compare|versus|vs|against|beat|beats|beaten|beating|outperform|outperformed|than) /))) return health();
      if ((low || high) && !they && !(cx.stock && has(/ (high|low|highest|lowest|its) /) && cx.topic !== 'list')) return ST.report(low ? a.at(-1) : a[0]);
      if (/^ the (best|worst) ones $/.test(t)) return list(5, low);
    }

    // One or more companies
    const comparing = has(/ (compare|compared|comparison|versus|vs|against|better than|worse than|or|beat|beats|beaten|beating|outperform|outperformed|than|difference|which (one )?(is|did|has|was)) /);
    if (all.length > 1) return versus(all);
    if (all.length && cx.topic === 'versus' && has(/^ (and|also|add|plus|what about|how about|include) /)) return versus([cx.stock, ...cx.others, all[0]].filter((x, i, a) => a.indexOf(x) === i));
    if (!all.length && cx.others.length && has(/ (which|who|better|worse|winner|won) /) && comparing) return versus([cx.stock, ...cx.others]);
    if (comparing && all.length === 1 && cx.stock && cx.stock !== all[0]) return versus([cx.stock, all[0]]);
    if (comparing && all.length === 1 && has(/ (market|index|s and p) /)) return ST.report(all[0]);
    if (comparing && !all.length && cx.stock) { if (has(/ (market|index|s and p) /)) return ST.report(cx.stock); const p = peer(cx.stock); if (has(/ compare /) && p) return versus([cx.stock, p]) }
    const s = all[0] || cx.stock, ask = has(/ (why|reason|caused?|what happened|how come|news) /) ? 'why' : money || has(/ (if i|had i|would i have|i had|put in|invested) /) ? 'if' : has(/ (best|worst|biggest|good|bad) (single )?(day|move|jump|days) /) ? 'best' : has(/ (all time|highest|lowest|high|low|highs|lows|peak|range|record) /) ? 'high' : has(/ (risk|risky|safe|volatile|volatility|stable|steady|swings?|jumpy|calm) /) ? 'risk' : has(/ (when) /) ? 'best' : has(/ (price|cost|costs|trading at|worth|how much|per share|a share|close|closed) /) && !has(/ (up|down|gain|gained|gains|lost|lose|rise|risen|rose|fall|fallen|fell|grow|grown|grew|change|changed|made) /) ? 'price' : null;
    if (money) cx.amount = Math.min(1e8, +money[1] * (/k|thousand/.test(money[2] || '') ? 1e3 : /million/.test(money[2] || '') ? 1e6 : 1)); else if (ask === 'if' && !has(/ (that|same) /)) cx.amount = 1000;
    if (ask && s) return ST[ask](s); if (ask && ask !== 'price') return { text: LINES.which, chips: ['Nvidia', 'Apple', 'Tesla', 'The best one'] };
    if (all.length) return has(/^ (and|what about|how about|or|now|ok|okay|then|and what about|and how about|same for|try) /) && ST[cx.topic] && cx.topic !== 'advice' ? ST[cx.topic](all[0]) : ST.report(all[0]);
    if (k) return again() || list(5);
    if (they && cx.stock && has(/ (how|what|tell|more|doing|done|do|about|details?|good|bad|up|down) /) || cx.stock && has(/ (tell me more|more|go on|and|what else|how has it done|how much) /)) return ST.report(cx.stock);
    return null;
  }
  return {
    find, about: s => { cx.stock = s; cx.topic ??= 'report'; const r = ranked().indexOf(s); cx.rank = r < 0 ? null : r }, lost: () => plain('lost'), hello: () => ({ text: LINES.hello[0], chips: START }),
    reply(text) { const r = answer(text); if (r) cx.said = r; return r }
  };
}
// Rough order of size, used to pick a sensible company to compare with.
const BIG = 'NVDA AAPL MSFT GOOGL AMZN META AVGO TSLA BRK.B JPM LLY WMT V ORCL MA XOM NFLX JNJ COST BAC PLTR ABBV HD AMD PG KO UNH CSCO GE CVX WFC IBM PM MRK CAT GS MS AXP CRM MCD RTX DIS PEP TMO INTC MU QCOM UBER BA PFE NEE NKE SBUX T VZ LIN AMGN HON LOW UNP C F GM DAL UAL'.split(' ');
const COMMON = new Set(('about after again along among analyst apple around because before being below better between could doing down during every first going great happen happened having heard hello highest index interest lately least level little lowest market markets maybe money month months never other others people please price prices really recent recently right shall should show since single small something sorry stock stocks still strong table thanks their there these thing things think those three through times today together tomorrow total trade trading under until using value watch weeks which while whole without words world worst worth would years yesterday compare company companies invest invested number numbers question reason sector sectors second share shares simple tower towers moving moved performing performance performed perform dollars dollar thousand million billion explain meaning change changed changes chart charts better').split(' '));
