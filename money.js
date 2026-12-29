// "Where the money is going", shown on both the simple page and the 3D market. The numbers come ready-made from update.py.
// Each page puts MONEY in a section with class and id "money", and an empty <div id="sig" hidden> near its stock chart.
export const MONEY_LOOK=`.money h3{font-size:24px;margin-top:34px}
.money p{color:var(--soft);margin-top:8px;max-width:70ch}
.money .flow{margin-top:16px;border-top:1px solid var(--rule)}
.money .flow>div{display:grid;grid-template-columns:200px minmax(0,1fr) 250px;gap:4px 20px;align-items:center;padding:11px 0;border-bottom:1px solid var(--rule)}
.money .flow b{font-weight:600}
.money .flow small{font-size:14px;color:var(--soft);text-align:right}
.money .bar{position:relative;height:12px;border-radius:0 4px 4px 0;background:var(--rule)}
.money .bar i{position:absolute;inset:0 auto 0 0;border-radius:0 4px 4px 0;background:var(--top)}
.money .bar u{position:absolute;top:-4px;bottom:-4px;width:2px;margin-left:-1px;background:var(--ink)}
.money .pills{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.money .pills button{min-height:44px;padding:6px 16px;border:1px solid var(--soft);border-radius:22px;background:none;font-size:15px}
.money .pills [aria-pressed=true]{background:var(--top);border-color:var(--top);color:var(--bg);font-weight:600}
.money .finds{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 44px;margin-top:12px}
.money .finds button{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 14px;align-items:baseline;padding:10px 0;border:0;border-bottom:1px solid var(--rule);background:none;text-align:left}
.money .finds button:hover{background:var(--rule)}
.money .finds b{font-weight:600}
.money .finds span{font-size:14px;color:var(--soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.money .finds .n{text-align:right;color:var(--ink);font-variant-numeric:tabular-nums}
.money .fine{font-size:14px}
.money a{color:inherit}
.money :focus-visible{outline:3px solid var(--top);outline-offset:2px}
#sig{margin-top:12px;padding:10px 0;border-block:1px solid var(--line,var(--rule));color:var(--pale);font-size:14px}#sig b{color:#fff;font-weight:600}#sig p+p{margin-top:4px}
@media(max-width:600px){.money .flow>div{grid-template-columns:auto minmax(0,1fr);gap:4px 8px}.money .flow small{font-size:13px}.money .flow .bar{grid-area:2/1/3/3}.money .finds{grid-template-columns:minmax(0,1fr)}}
`;
export const MONEY=`<h2>Where the money is going</h2>
<p>Heavy trading can be a sign that big investors are active, but it can't show who is trading, and every trade has a buyer and a seller. Treat these as places to look closer, not as reasons to buy.</p>
<div id="sf"><h3>Sector strength</h3><p id="fp"></p>
<div class="key"><span style="--c:var(--top)">Traded in stocks that closed higher that day</span><span class="med" style="--c:var(--ink)">Whole market</span></div>
<div class="flow" id="flow"></div>
<p>Stronger means a sector beat the whole market on both this measure and the price change of its middle stock. Weaker means it trailed on both.</p>
</div><div id="uv"><h3>Unusual volume</h3><div class="pills" id="vt" role="group" aria-label="Volume over"></div><p id="vp"></p><div class="finds" id="vl"></div>
</div><div id="tc"><h3>Trend check</h3><div class="pills" id="kt" role="group" aria-label="Kind of trend"></div><p id="kp"></p><div class="finds" id="kl"></div></div>
<div id="ins" hidden><h3>Insiders buying</h3><div class="pills" id="it" role="group" aria-label="Insider purchases"></div><p id="ip"></p><div class="finds" id="il"></div>
<p class="fine">Insiders are a company's own executives, directors and largest owners. Only purchases of $10,000 or more at market prices count. Sales are left out, because people sell for many everyday reasons. Data from the SEC.</p></div>
<div id="fnd" hidden><h3>What big funds are buying</h3><div class="pills" id="ft" role="group" aria-label="Big fund trades"></div><p id="fq"></p><div class="finds" id="fl"></div>
<p class="fine" id="fn"></p></div>
<div id="cg" hidden><h3>What Congress is trading</h3><div class="pills" id="ct" role="group" aria-label="Congress trades"></div><p id="cp"></p><div class="finds" id="cl"></div>
<p class="fine">Members of Congress must report trades by themselves and their close family, but have up to 45 days, and some report late. Reports give a dollar range, not an exact amount. Data from official House and Senate reports, collected by <a href="https://www.kadoa.com/congress" target="_blank" rel="noopener">Kadoa</a>.</p></div>
<div id="tr" hidden><h3>Do these signals work?</h3><p id="tp"></p><div class="key"><span style="--c:var(--top)">How often it beat the S&amp;P 500 a month later</span><span class="med" style="--c:var(--ink)">Any stock</span></div><div class="flow" id="tl"></div><p class="fine" id="tf"></p></div>`;
/** $: finds an element by id. D: data.json, with S its stocks (D[] = closes). pick(stock) opens a stock's chart. */
export function createMoney({$,D,S,pick}){
const el=(t,c,s)=>{const e=document.createElement(t);if(c)e.className=c;if(s!=null)e.textContent=s;return e};
const day=(s,o)=>new Date(s+'T12:00').toLocaleDateString('en-US',o||{month:'short',day:'numeric',year:'numeric'});
const pct=(n,d=2)=>{const s=Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});return(+s.replace(/,/g,'')===0?'':n>0?'+':'−')+s+'%'};
const med=a=>{const b=[...a].sort((x,y)=>x-y),m=b.length>>1;return b.length%2?b[m]:(b[m-1]+b[m])/2};
// Where the money is going. The signals come ready-made from update.py (volume_ratios, trend, sector_flow).
const KIND={
  steady:['Steady climb','Up over both the past month and 3 months, above a rising 50-day average, with no single day making half of the month\'s gain. A climb can still end at any time.'],
  spike:['One-day spike','Up 5% or more in the past month, but a single day made most of that gain. News often causes this, and the move may already be over.'],
  stretched:['Already stretched','Far above its average price of the past 50 days. Buying now means paying much more than people did a few weeks ago.'],
  falling:['Falling','Down over both the past month and 3 months, and below its 50-day average.'],mixed:['No clear trend','']};
const times=n=>n.toFixed(1)+'×',five=s=>(s.D.at(-1)/s.D.at(-6)-1)*100,brief={month:'short',day:'numeric'};
let span=0,kind='steady';
const pills=(box,all,on,go)=>box.replaceChildren(...all.map(([k,t])=>{const b=el('button','',t);b.type='button';b.setAttribute('aria-pressed',k===on);b.onclick=()=>{go(k);[...box.children][all.findIndex(a=>a[0]===k)].focus()};return b}));
const finds=(box,list,week)=>box.replaceChildren(...list.map(s=>{
  const b=el('button'),name=el('span','',(box.id==='vl'?KIND[s.m.k][0]+' · ':'')+s.n);b.type='button';b.onclick=()=>pick(s);
  b.append(el('b','',s.t),el('b','n',times(s.m.v[week])+' normal'),name,el('span','n',pct(week?five(s):s.c[0],1)));
  b.setAttribute('aria-label',s.t+', '+s.n+', '+KIND[s.m.k][0]+', '+times(s.m.v[week])+' normal volume, price '+pct(week?five(s):s.c[0],1));return b}));
function volume(){
  const all=S.filter(s=>s.m),usual=med(all.map(s=>s.m.v[span])),f=all.filter(s=>s.m.v[span]>=Math.max(1,1.5*usual)).sort((a,b)=>b.m.v[span]-a.m.v[span]).slice(0,8);
  pills($('vt'),[[0,day(D.asOf,brief)],[1,'Past 5 trading days']],span,k=>{span=k;volume()});
  $('vp').textContent=(usual<.8?'Trading was quiet':usual>1.25?'Trading was busy':'Trading was about normal')+' across the market: the middle stock traded '+times(usual)+' its normal amount. '+
    (f.length?'These stocks traded the most compared with their own normal day'+(span?', averaged over 5 days':'')+'. The percentage is the price change.':'No stock stood out.');
  finds($('vl'),f,span);
}
function trends(){
  const of=k=>S.filter(s=>s.m?.k===k),f=of(kind).sort((a,b)=>b.m.v[1]-a.m.v[1]);
  pills($('kt'),['steady','spike','stretched'].map(k=>[k,KIND[k][0]+' ('+of(k).length+')']),kind,k=>{kind=k;trends()});
  $('kp').textContent=KIND[kind][1]+(f.length?' '+(f.length>8?'These 8 had the heaviest':'Sorted by')+' trading compared with their own normal over the past 5 trading days. The percentage is the price change in that time.':' No stock fits this today.');
  finds($('kl'),f.slice(0,8),1);
}
// One row that opens a stock: ticker and a figure on top, two smaller notes below.
const line=(s,right,left,small)=>{const b=el('button');b.type='button';b.onclick=()=>pick(s);b.append(el('b','',s.t),el('b','n',right),el('span','',left),el('span','n',small));b.setAttribute('aria-label',[s.t,s.n,right,left,small].join(', '));return b};
const find=t=>S.find(s=>s.t===t),many=(n,w)=>n+' '+w+(n===1?'':'s');
const cash=n=>{const[v,u]=n>=999.5e6?[n/1e9,'B']:n>=999.5e3?[n/1e6,'M']:n>=1e3?[n/1e3,'K']:[n,''];return'$'+(v>=10||v%1===0?Math.round(v):v.toFixed(1))+u};
const proper=n=>n.toLowerCase().replace(/(^|[\s\-'.&(])([a-z])/g,(m,a,b)=>a+b.toUpperCase()).replace(/\b(Llc|Lp|Iii|Ii|Iv|Llp)\b/g,m=>m.toUpperCase());
let order='top';
function insiders(){
  const g=D.insiders;if(!g?.top.length)return;$('ins').hidden=false;
  pills($('it'),[['top','Most money'],['new','Latest purchases']],order,k=>{order=k;insiders()});
  $('ip').textContent=order==='top'?'Stocks that insiders spent the most on, from reports filed '+day(g.since,brief)+' to '+day(g.to,brief)+'. Some buy through trading plans set up earlier.':'The first date is the purchase, the second is the report. Insiders have two business days to report.';
  $('il').replaceChildren(...(order==='top'?g.top.map(([t,n,d])=>line(find(t),cash(d)+' bought',find(t).n,many(n,'insider')))
    :g.latest.map(([filed,made,t,who,role,d])=>line(find(t),'Bought '+cash(d),proper(who)+', '+role,day(made,brief)+' → '+day(filed,brief)))));
}
let deal='b';
function funds(){
  const g=D.funds;if(!g)return;$('fnd').hidden=false;const o=deal==='b'?'s':'b';
  pills($('ft'),[['b','Most bought'],['s','Most sold']],deal,k=>{deal=k;funds()});
  const top=Object.entries(g.by).filter(([,v])=>v[deal].length).sort(([,a],[,b])=>b[deal].length-a[deal].length||a[o].length-b[o].length).slice(0,8);
  $('fq').textContent='How many of '+g.of.length+' well-known funds '+(deal==='b'?'bought':'sold')+' each stock in the 3 months to '+day(g.quarter)+'.';
  $('fl').replaceChildren(...top.map(([t,v])=>line(find(t),many(v[deal].length,'fund')+(deal==='b'?' bought':' sold'),v[deal].map(x=>x[0]).join(', '),v[o].length+(deal==='b'?' sold':' bought'))));
  $('fn').textContent='A fund counts if its number of shares changed by 5% or more. Funds report up to 45 days after each quarter ends, so they may have traded again since. The funds: '+g.of.join(', ')+'. Data from the SEC.';
}
let side='b';
function congress(){
  const g=D.congress;if(!g)return;$('cg').hidden=false;
  pills($('ct'),[['b','Most buyers'],['s','Most sellers'],['new','Latest reports']],side,k=>{side=k;congress()});
  const box=$('cl'),when='since '+day(g.since,brief)+', from reports up to '+day(g.to,brief);
  if(side==='new'){
    $('cp').textContent='The newest reports, up to two trades from each person. The first date is the trade, the second is the report.';
    box.replaceChildren(...g.latest.map(([filed,made,t,k,who,from,lo,hi])=>{const amount=lo&&hi?cash(lo)+' to '+cash(hi):'Amount not given',did=k==='b'?'Bought':'Sold',s=find(t);
      return line(s,did+' '+amount,who+' ('+from+')',day(made,brief)+' → '+day(filed,brief))}));return;
  }
  const i=side==='b'?0:1,top=Object.entries(g.by).filter(([,n])=>n[i]).sort((a,b)=>b[1][i]-a[1][i]||a[1][1-i]-b[1][1-i]).slice(0,8);
  $('cp').textContent='How many members of Congress '+(i?'sold':'bought')+' each stock '+when+'. Each person counts once per stock, however much they traded.';
  box.replaceChildren(...top.map(([t,n])=>{const s=find(t),a=n[i]+(i?n[i]>1?' sellers':' seller':n[i]>1?' buyers':' buyer'),o=n[1-i]+(i?n[0]===1?' buyer':' buyers':n[1]===1?' seller':' sellers');return line(s,a,s.n,o)}));
}
function record(){
  const t=D.track;if(!t)return;$('tr').hidden=false;const any=t.rows.any;
  const names={steady:KIND.steady[0],spike:KIND.spike[0],stretched:KIND.stretched[0],heavy:'Unusual volume'},won=Object.keys(names).map(k=>t.rows[k].won);
  const weak=Math.max(...won)-any.won<5;
  $('tp').textContent=weak?'Not on their own. From '+day(t.from,{month:'long',year:'numeric'})+' to '+day(t.to,{month:'long',year:'numeric'})+', stocks with these signals beat the S&P 500 over the next month about as often as any other stock did.'
    :'At least one did better than picking any stock from '+day(t.from,{month:'long',year:'numeric'})+' to '+day(t.to,{month:'long',year:'numeric'})+', which doesn\'t mean it will again.';
  $('tl').replaceChildren(...Object.entries(names).map(([k,n])=>{const x=t.rows[k],d=el('div'),bar=el('div','bar'),i=el('i'),u=el('u');i.style.width=x.won+'%';u.style.left=any.won+'%';bar.append(i,u);
    d.append(el('b','',n),bar,el('small','',x.won+'% · average '+pct(x.by,1)));return d}));
  $('tf').textContent='Any stock: '+any.won+'%. The average is how far these stocks finished above or below the S&P 500; a few big winners can lift it. Tested on today\'s S&P 500 companies, which makes the past look a little better than it was. Only these four were tested here.';
}
function sectors(){
  if(!D.flow){for(const i of['sf','uv','tc'])$(i).hidden=true;return}
  const all=D.flow.all,secs=[...D.flow.sectors].sort((a,b)=>b.up-a.up),name=t=>S.find(s=>s.t===t).n;
  $('fp').textContent='From '+day(D.week,brief)+' to '+day(D.asOf,brief)+', '+secs[0].s+' stood out: $'+Math.round(secs[0].up)+' of every $100 traded was in stocks that closed higher that day. Across the whole market it was $'+Math.round(all.up)+'. "Was" is the 5 trading days before that.';
  $('flow').replaceChildren(...secs.map(s=>{
    const d=el('div'),bar=el('div','bar'),i=el('i'),u=el('u'),up=s.up>all.up,mid=s.mid>all.mid;i.style.width=s.up+'%';u.style.left=all.up+'%';bar.append(i,u);
    const word=up&&mid?'Stronger':!up&&!mid?'Weaker':'Mixed',note=el('small','','$'+Math.round(s.up)+', was $'+Math.round(s.was)+' · '+word);
    bar.title='Middle stock '+pct(s.mid,1)+'. '+name(s.top[0])+' was '+s.top[1]+'% of the trading.';
    d.append(el('b','',s.s),bar,note);return d}));
  volume();trends();
}
function signal(cur){
  const m=cur.m,box=$('sig');box.hidden=!m;if(!m)return;
  const line=(b,t)=>{const p=el('p');p.append(el('b','',b),' '+t);return p};
  const avg=Math.abs(m.g).toFixed(1)+'% '+(m.g<0?'below':'above')+' its 50-day average';
  const why={spike:'It is up '+m.m.toFixed(1)+'% in a month, and one day, '+day(m.b[1],brief)+', rose '+m.b[0].toFixed(1)+'%. It is now '+avg+'.',
    stretched:'It is '+avg+', which is unusually high.',steady:'It is up '+m.m.toFixed(1)+'% in a month without one day making most of it, and '+avg+'.',
    falling:'It is down '+Math.abs(m.m).toFixed(1)+'% in a month and '+avg+'.',mixed:'It is '+(m.m<0?'down ':'up ')+Math.abs(m.m).toFixed(1)+'% in a month and '+avg+'.'}[m.k];
  box.replaceChildren(line(KIND[m.k][0]+'.',why),line('Volume '+times(m.v[0])+' normal','on '+day(D.asOf,brief)+', and '+times(m.v[1])+' over the past 5 trading days.'));
}
$('money').hidden=!(D.flow||D.congress);sectors();insiders();funds();congress();record();
return{signal};
}
