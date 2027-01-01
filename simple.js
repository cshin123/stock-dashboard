// The simple page people land on. It lives in its own shadow tree, so its look and ids stay apart from the 3D dashboard's.
import{createPortal}from'./portal.js';
import{createMoney,MONEY,MONEY_LOOK}from'./money.js';
import{feed}from'./live.js';
const LOOK=`:host{color-scheme:light dark;--bg:light-dark(#fff,#0d0e18);--ink:light-dark(#14110f,#f1f0f5);--soft:light-dark(#5c5d68,#a7a9ba);--rule:light-dark(#dfe0e7,#2a2c3d);
--band:light-dark(#1d2bd8,#141c94);--pale:#d3d7ff;--line:rgba(255,255,255,.24);--fill:rgba(255,255,255,.15);--hot:#ff9478;
--dot:light-dark(#b4b9da,#4c5178);--top:light-dark(#1d2bd8,#98a2ff);--pick:light-dark(#d43d16,#ff9478)}
*{box-sizing:border-box;min-width:0}
:host{display:block;min-height:100vh;background:var(--bg);color:var(--ink);font:16px/1.5 Inter,system-ui,sans-serif;font-variant-numeric:normal;letter-spacing:normal;overflow-x:clip}
h1,h2,h3{font-family:Spectral,Georgia,serif;font-weight:500;line-height:1.08;margin:0}
p{margin:0}
button,input{font:inherit;color:inherit}
button{cursor:pointer}
.wrap{max-width:1280px;margin:auto;padding-inline:24px}
.band{background:var(--band);color:#fff;padding-block:34px 40px}
.band :focus-visible{outline:3px solid #fff;outline-offset:2px}
h1{font-size:clamp(36px,5.4vw,60px)}
#story{color:var(--pale);margin-top:10px;max-width:72ch}
#stale{font-weight:600;margin-top:8px}
#lid{position:sticky;top:-1px;z-index:3;height:0}#lid::before{content:"";position:absolute;top:0;left:50%;width:100vw;height:67px;translate:-50% 0;background:var(--band)}:host(.out) #lid{display:none}
[role=tablist]{position:sticky;top:6px;z-index:4;background:var(--band);display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);margin-top:24px;border:2px solid #fff;border-radius:8px;overflow:hidden}
[role=tab]{font-weight:500;line-height:1.2;min-height:50px;padding:6px 2px;border:0;border-left:1px solid var(--line);background:none}
[role=tab]:first-child{border-left:0}
[role=tab][aria-selected=true]{background:#fff;color:#1d2bd8}
.band [role=tab]:focus-visible{outline-offset:-6px;outline-color:var(--hot)}
.short{display:none}
#tab-live i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;background:currentColor;opacity:.55;vertical-align:1px}#tab-live.on i{background:#ff5a3c;opacity:1;animation:beat 2s ease-out infinite}#tab-live.wait i{animation:beat .8s ease-out infinite}@keyframes beat{0%{box-shadow:0 0 0 0 rgba(255,90,60,.7)}70%,to{box-shadow:0 0 0 7px rgba(255,90,60,0)}}
.lead{display:flex;justify-content:space-between;align-items:center;gap:20px 40px}
/* The portal: its light spills over the page, so the canvas is larger than the button. */
#enter{position:relative;z-index:6;flex:none;display:flex;align-items:center;gap:20px;min-height:132px;padding:0 6px 0 0;border:0;background:none;color:#fff;text-align:left;touch-action:manipulation;-webkit-tap-highlight-color:transparent;user-select:none;border-radius:66px 14px 14px 66px}
#enter b{display:block;font:500 25px/1.15 Spectral,Georgia,serif}#enter small{display:block;color:#dfe5ff;font-size:15px;margin-top:5px;min-height:1.5em}#enter>span{position:relative;min-width:250px}
.pips{display:flex;gap:7px;margin-top:9px}.pips i{width:30px;height:5px;border-radius:3px;background:rgba(255,255,255,.28);transition:background .3s,box-shadow .3s}.pips .on{background:#fff;box-shadow:0 0 10px 2px #7fdcff}
#dim{position:fixed;inset:0;z-index:5;pointer-events:none;background:#01030f;opacity:0;transition:opacity .7s}#dim[data-level="1"]{opacity:.42}#dim[data-level="2"]{opacity:.74}#dim[data-level="3"]{opacity:.74}
.band .wrap{position:relative}#enter.hit canvas{animation:hit .5s cubic-bezier(.2,.8,.3,1)}@keyframes hit{0%{scale:.9}35%{scale:1.13}to{scale:1}}#enter[data-level="2"]>span{animation:hum .11s linear infinite}@keyframes hum{25%{translate:.7px -.5px}75%{translate:-.7px .6px}}
#quick{border:0;background:none;color:#fff;text-decoration:underline;text-underline-offset:5px;min-height:44px;padding:0 6px;font-size:14px}#quick[hidden]{display:none}.go3{display:grid;justify-items:center;gap:2px}
.orb{position:relative;width:120px;height:132px;flex:none}.orb canvas{position:absolute;left:50%;top:50%;width:360px;height:360px;margin:-180px;pointer-events:none}
.play{display:grid;grid-template-columns:132px minmax(0,1fr) auto;gap:16px;align-items:center;margin-block:14px 10px}
#go{min-height:44px;border:0;border-radius:8px;background:var(--hot);color:#14110f;font-weight:600}
#when{font:500 22px/1.1 Spectral,Georgia,serif;text-align:right;min-width:132px;font-variant-numeric:lining-nums tabular-nums}
input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:44px;background:none;margin:0;cursor:pointer}
input[type=range]::-webkit-slider-runnable-track{height:4px;border-radius:2px;background:linear-gradient(#fff 0 0) 0/var(--p,100%) 100% no-repeat var(--line)}
input[type=range]::-moz-range-track{height:4px;border-radius:2px;background:linear-gradient(#fff 0 0) 0/var(--p,100%) 100% no-repeat var(--line)}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:20px;height:20px;border-radius:50%;background:#fff;margin-top:-8px}
input[type=range]::-moz-range-thumb{width:20px;height:20px;border:0;border-radius:50%;background:#fff}
.duo{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.08fr);gap:44px;align-items:start}
#list{--h:56px;position:relative;height:calc(var(--h)*10);overflow:hidden;border-top:1px solid var(--line)}
.row{position:absolute;inset:0 0 auto;height:var(--h);width:100%;border:0;border-bottom:1px solid var(--line);background:none;padding:0 10px 0 0;text-align:left;display:grid;grid-template-columns:34px minmax(0,1fr) 96px 88px 96px;gap:10px;align-items:center;transform:translateY(calc(var(--i)*var(--h)));transition:transform .4s cubic-bezier(.3,.8,.3,1),opacity .3s}
.row::before{content:"";position:absolute;inset:0 auto 0 0;width:100%;background:var(--fill);transform-origin:0 0;transform:scaleX(var(--w,0));transition:transform .45s}
.live .row::before{transition:none}
.row>*{position:relative}
.row:hover::before{background:rgba(255,255,255,.22)}
.row[aria-pressed=true]::before{background:rgba(255,148,120,.42)}
.band .row:focus-visible{outline-offset:-3px}
.rank{color:var(--pale);padding-left:10px}
.tick{display:block;font-weight:600;font-size:17px;line-height:1.25}
.name{display:block;color:var(--pale);font-size:13px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.price,.chg{text-align:right;font-variant-numeric:tabular-nums}
.chg{font-weight:600;font-size:18px}
.row svg{display:block;width:100%;height:34px;overflow:visible}
.find{position:relative;margin-bottom:16px}
#q{width:100%;height:48px;padding:0 14px;border:1px solid var(--pale);border-radius:8px;background:none;color:#fff}
#q::placeholder{color:var(--pale);opacity:1}
#hits{position:absolute;z-index:5;inset:52px 0 auto;background:var(--bg);color:var(--ink);border-radius:8px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,30,.35)}
#hits button{display:flex;gap:12px;width:100%;min-height:46px;align-items:center;padding:6px 14px;border:0;background:none;text-align:left}
#hits button:hover,#hits button.on{background:var(--rule)}
#hits b{width:64px;flex:none}#hits p{padding:12px 14px}
.head{display:flex;justify-content:space-between;gap:16px;align-items:end}
.head h2{font-size:clamp(28px,3.4vw,40px)}
.head p{color:var(--pale);font-size:14px;margin-top:4px}
.big{text-align:right;font-variant-numeric:tabular-nums;flex:none}
.big b{display:block;font-size:clamp(24px,3vw,34px);line-height:1.1;font-weight:600}
#chart{position:relative;margin-top:12px;touch-action:pan-y;cursor:crosshair}
#chart svg{display:block;width:100%;height:264px;overflow:visible}
svg text{font:13px Inter,system-ui,sans-serif}
.tip{position:absolute;top:0;left:0;background:var(--ink);color:var(--bg);font-size:13px;line-height:1.4;padding:6px 10px;border-radius:6px;white-space:nowrap;pointer-events:none;z-index:3}
.band .tip{background:#fff;color:#14110f}
.tip b{display:block}
#stats{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));margin-top:14px;border-block:1px solid var(--line)}
#stats div{padding:10px 4px 10px 10px;border-left:1px solid var(--line);font-size:13px;color:var(--pale)}
#stats div:first-child{border-left:0;padding-left:0}
#stats b{display:block;color:#fff;font-size:16px;font-weight:600;font-variant-numeric:tabular-nums}
.more{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:28px;margin-top:16px;font-size:14px;color:var(--pale)}
.more b{color:#fff;font-weight:600;font-variant-numeric:tabular-nums}
.track{position:relative;height:4px;border-radius:2px;background:var(--line);margin:14px 6px 10px}
.track i{position:absolute;top:-5px;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:var(--hot)}
.ends{display:flex;justify-content:space-between}
#amt{width:104px;height:44px;padding:0 8px;border:1px solid var(--pale);border-radius:6px;background:none;color:#fff;font-size:16px;font-weight:600}
#worth{font-size:26px;line-height:1.3;display:block}
.market{padding-block:52px 28px}
.market h2{font-size:clamp(28px,4vw,44px)}
.market>.wrap>p{color:var(--soft);margin-top:10px;max-width:70ch}
.key{display:flex;flex-wrap:wrap;gap:6px 20px;margin-top:14px;font-size:14px;color:var(--soft)}
.key span::before{content:"";display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:7px;background:var(--c)}
.key .med::before{width:2px;height:14px;border-radius:0;vertical-align:-2px}
#swarm{position:relative;margin-top:14px;cursor:pointer}
#swarm svg{display:block;width:100%;overflow:visible}
#swarm circle{transition:transform .7s cubic-bezier(.3,.8,.3,1)}
footer{border-top:1px solid var(--rule);padding-block:18px 40px;font-size:14px;color:var(--soft)}
@media(max-width:1080px){.duo{grid-template-columns:minmax(0,1fr);gap:36px}#detail{scroll-margin-top:12px}}
@media(max-width:800px){.lead{display:block}#enter{width:100%;margin-top:12px;gap:16px}#enter>span{min-width:0}#enter b{font-size:clamp(19px,6vw,25px)}.go3{justify-items:start!important}#quick{margin-left:134px}}
@media(max-width:600px){.wrap{padding-inline:16px}.band{padding-block:22px 32px}.long{display:none}.short{display:inline}
[role=tablist]{margin-top:16px}#tab-live i{width:7px;height:7px;margin-right:4px}.play{grid-template-columns:96px minmax(0,1fr) 108px;gap:12px;margin-block:8px 6px}#when{font-size:18px;min-width:0}
.row{grid-template-columns:26px minmax(0,1fr) 62px 86px;gap:0 8px;padding-right:8px}.rank,.row>.who,.row>.mini{grid-row:1/3}.rank{padding-left:6px}.chg{grid-area:1/4;align-self:end;font-size:16px;line-height:1.3}.price{grid-area:2/4;align-self:start;font-size:13px;line-height:1.3;color:var(--pale)}
#stats{grid-template-columns:repeat(3,minmax(0,1fr))}#stats div:nth-child(4){border-left:0;padding-left:0}#stats div:nth-child(n+4){border-top:1px solid var(--line)}
.more{grid-template-columns:minmax(0,1fr);gap:20px}#chart svg{height:230px}.market{padding-top:38px}}
/* Leaving: every piece comes loose, so nothing may clip it. */
:host([hidden]){display:none}:host(.out) *{color:#e6f4ff!important;transition:none!important}:host(.out) .away{visibility:hidden}:host(.out) :is([role=tab],#go,input,.track){background-color:rgba(255,255,255,.12)!important}
:host(.out){background:none;pointer-events:none;user-select:none;animation:none}:host(.out) .band{background:none}:host(.out) :is(#list,.row,#hits,.name){overflow:visible}:host(.out) .row::before{opacity:0;transition:opacity .4s}:host(.out) #enter{background:none;box-shadow:none;transform:none}#enter b,#enter small{display:block;width:max-content}:host(.out) :is(.row,#list,#stats,#stats div,[role=tab],footer,.money *){border-color:transparent}:host(.out) :is(.bar,.bar *,.pills button){background:none!important}:host(.out) [role=tablist]{background:none;border-color:transparent;overflow:visible;position:relative;top:0}:host(.out) .orb{visibility:hidden}
:host(.out) #dim{opacity:0}:host(.out) .ghost{color:transparent!important}
.loose{display:inline-block}.bit{display:inline-block;white-space:pre}
@media(prefers-reduced-motion:reduce){#enter *,#tab-live i{animation:none!important}.row,.row::before,#swarm circle{transition:none}}
`;
const PAGE=`<div id="dim"></div><div class="band"><div class="wrap">
<div class="lead"><div><h1>Top 10 stocks</h1>
<p id="story">Loading prices…</p>
<p id="stale" hidden></p></div>
<div class="go3"><button type="button" id="enter"><i class="orb"><canvas aria-hidden="true"></canvas></i><span aria-live="polite"><b>Enter the 3D market</b><small>Tap the portal 3 times</small><span class="pips" aria-hidden="true"><i></i><i></i><i></i></span></span></button><button type="button" id="quick" hidden>Enter without the opening</button></div></div>
<div id="lid" aria-hidden="true"></div><div role="tablist" aria-label="Time period" id="tabs"></div>
<div class="play"><button id="go" type="button">Replay</button><input id="time" type="range" min="0" max="1000" value="1000" aria-label="Move through the period"><div id="when"></div></div>
<div class="duo">
<div id="list" role="tabpanel" aria-label="Highest performing stocks"></div>
<section id="detail" aria-label="Selected stock">
<div class="find"><input id="q" type="search" autocomplete="off" spellcheck="false" placeholder="Look up any S&amp;P 500 stock" aria-label="Look up any S&amp;P 500 stock"><div id="hits" hidden></div></div>
<div class="head"><div><h2 id="dn"></h2><p id="ds"></p></div><div class="big"><b id="dc"></b><span id="dp"></span></div></div>
<div id="sig" hidden></div>
<div id="chart"><svg role="img"></svg><div class="tip" hidden></div></div>
<div id="stats"></div>
<div class="more">
<div>Lowest and highest close in the past year<div class="track"><i id="spot"></i></div><div class="ends"><b id="lo"></b><b id="hi"></b></div></div>
<div><label for="amt">If you had invested $</label> <input id="amt" inputmode="numeric" maxlength="9" value="1,000"> <span id="since"></span> it would now be<b id="worth"></b></div>
</div></section>
</div></div></div>
<section class="market money" id="money" hidden><div class="wrap">
${MONEY}
</div></section>
<section class="market"><div class="wrap">
<h2 id="mh"></h2>
<p id="mp"></p>
<div class="key"><span style="--c:var(--top)">Top 10</span><span style="--c:var(--pick)">Selected stock</span><span style="--c:var(--dot)">Every other stock</span><span class="med" style="--c:var(--ink)">Middle of the sector</span></div>
<div id="swarm"><svg role="img" aria-label="Every S&amp;P 500 stock placed by price change, grouped by sector"></svg><div class="tip" hidden></div></div>
</div></section>
<div class="wrap"><footer>Ranks every stock in the S&amp;P 500 by change in closing price, not counting dividends. Prices come from Yahoo Finance and update after the market closes each trading day. The Live tab shows prices during the trading day, about a minute old at most times. For information only, not investment advice.</footer></div>
`;
/** Fills `host` with the simple page. `data` is a promise of data.json; `enter(quick)` runs when someone asks for the 3D market. */
export function createSimple(host,data,enter,flown=()=>false,charge=()=>{},hold=()=>{}){
const page=host.attachShadow({mode:'open'});page.innerHTML='<style>'+LOOK+MONEY_LOOK+'</style>'+PAGE;let money=null;
const theme=()=>{host.style.colorScheme=document.documentElement.dataset.theme||'light dark'};theme();new MutationObserver(theme).observe(document.documentElement,{attributeFilter:['data-theme']});
const P=[['1d','1 day','1D','the day'],['1w','1 week','1W','the week'],['1m','1 month','1M','the month'],['3m','3 months','3M','the past 3 months'],['6m','6 months','6M','the past 6 months'],['1y','1 year','1Y','the year']];if(feed.here)P.push(feed.tab);/* last here, because its change is c[6], but first on the page */const order=()=>[...$('tabs').children].map(b=>b.id.slice(4));let asking=false;
const $=i=>page.getElementById(i),NS='http://www.w3.org/2000/svg';
const el=(t,c,s)=>{const e=document.createElement(t);if(c)e.className=c;if(s!=null)e.textContent=s;return e};
const add=(p,t,a,s)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(s!=null)e.textContent=s;p.append(e);return e};
const day=(s,o)=>new Date(s+'T12:00').toLocaleDateString('en-US',o||{month:'short',day:'numeric',year:'numeric'});
const usd=(n,d=2)=>n.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:d,maximumFractionDigits:d});
const pct=(n,d=2)=>{const s=Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});return(+s.replace(/,/g,'')===0?'':n>0?'+':'−')+s+'%'};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const calm=matchMedia('(prefers-reduced-motion:reduce)');
const store={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};
let D,S,IX,key='1d',pi=0,pos=1,picked=null,cur,playing=0,lastRank=0,dots=[];
const rows=new Map();

// Each stock has a full year of closes (D) and one day of 5-minute prices (I).
const unpack=(a,o=0)=>{const v=Array(o);let c=0;for(const x of a)v.push((c+=x)/100);return v};
const series=s=>key==='live'?s.L:key==='1d'?s.I:s.D;
const oneDay=()=>key==='1d'||key==='live',times=()=>key==='live'?D.liveTimes:D.times;
const from=()=>oneDay()?0:D.starts[key];
const size=()=>(oneDay()?times().length:D.dates.length)-1-from();
const label=(i,o)=>{if(oneDay()){const t=times()[i];if(!/^\d/.test(t))return t;const[h,m]=t.split(':');return(h%12||12)+':'+m+(h<12?' AM':' PM')}return day(D.dates[i],o)};
const at=(s,p)=>{const v=series(s),a=from(),x=a+p*size(),i=Math.floor(x),y=v[i],z=v[Math.min(i+1,v.length-1)];return y+(z-y)*(x-i)};
const change=(s,p)=>s.c[pi]==null?null:p>=1?s.c[pi]:(at(s,p)/series(s)[from()]-1)*100;
const ranked=p=>S.filter(s=>s.c[pi]!=null).map(s=>[change(s,p),s]).sort((a,b)=>b[0]-a[0]);
const path=(pts)=>pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ');

function row(s){
  const b=el('button','row');b.type='button';
  const who=el('span','who'),mini=el('span','mini');who.append(el('span','tick',s.t),el('span','name',s.n));
  const svg=document.createElementNS(NS,'svg');svg.setAttribute('aria-hidden','true');mini.append(svg);
  const r={s,b,rank:el('span','rank'),svg,price:el('span','price'),chg:el('span','chg')};
  b.append(r.rank,who,mini,r.price,r.chg);b.onclick=()=>pick(s,true);
  b.style.setProperty('--i',10);b.style.opacity=0;return r;
}
// A price that moved while someone watches lights up for a moment: green up, red down.
function price(r,t){const e=r.price,was=r.was;e.textContent=t;r.was=key==='live'&&!playing&&pos>=1?at(r.s,1):null;
  if(was!=null&&r.was!=null&&was!==r.was&&!calm.matches)e.animate([{color:r.was>was?'#7dffb0':'#ffb09c'},{color:getComputedStyle(e).color}],{duration:1600,easing:'ease-in'})}
function mini(r){
  const v=series(r.s),a=from(),n=size(),w=r.svg.clientWidth||90,h=34,end=a+Math.max(1,Math.round(pos*n));
  let lo=1/0,hi=-1/0;for(let i=a;i<=a+n;i++){lo=Math.min(lo,v[i]);hi=Math.max(hi,v[i])}
  const step=Math.max(1,Math.floor(n/60)),pts=[];
  for(let i=a;i<=end;i++)if((i-a)%step===0||i===end)pts.push([(i-a)/n*w,h-3-(v[i]-lo)/(hi-lo||1)*(h-6)]);
  if(!r.line)r.line=add(r.svg,'polyline',{fill:'none',stroke:'#fff','stroke-width':1.75,'stroke-linejoin':'round','stroke-linecap':'round'});
  r.line.setAttribute('points',path(pts));
}
function drawList(force){
  const now=performance.now();
  if(force||now-lastRank>140){
    lastRank=now;const top=ranked(pos).slice(0,10),keep=new Set(top.map(x=>x[1]));
    for(const[s,r]of rows)if(!keep.has(s)){rows.delete(s);r.b.style.setProperty('--i',10);r.b.style.opacity=0;r.b.tabIndex=-1;setTimeout(()=>r.b.remove(),420)}
    const fresh=[];
    top.forEach(([,s],i)=>{let r=rows.get(s);if(!r){r=row(s);rows.set(s,r);$('list').append(r.b);fresh.push(r)}r.i=i});
    if(fresh.length)$('list').offsetHeight;
    for(const r of rows.values()){r.b.style.setProperty('--i',r.i);r.b.style.opacity=1;r.rank.textContent=r.i+1}
    if(force&&!playing){const order=[...rows.values()].sort((a,b)=>a.i-b.i).map(r=>r.b),f=document.activeElement;
      if(!$('list').contains(f))order.forEach(b=>$('list').append(b))}
  }
  const vals=[...rows.values()].map(r=>[r,change(r.s,pos)]),max=Math.max(...vals.map(v=>v[1]),.01);
  for(const[r,c]of vals){r.b.style.setProperty('--w',clamp(c/max,0,1));r.chg.textContent=pct(c);price(r,usd(at(r.s,pos)));r.b.setAttribute('aria-pressed',r.s===cur);mini(r)}
}

const nice=(lo,hi,n)=>{const raw=(hi-lo)/n,m=10**Math.floor(Math.log10(raw)),s=[1,2,5,10].find(k=>k*m>=raw)*m,o=[];for(let v=Math.ceil(lo/s)*s;v<=hi+1e-9;v+=s)o.push(Math.abs(v)<1e-9?0:v);return o};
function drawChart(){
  const box=$('chart'),svg=box.querySelector('svg'),tip=box.querySelector('.tip'),w=svg.clientWidth,h=svg.clientHeight;if(!w||!cur)return;
  svg.replaceChildren();tip.hidden=true;box.onpointermove=box.onpointerdown=box.onpointerleave=null;
  const n=size(),a=from(),v=series(cur);
  let b=a;while(v[b]==null)b++;
  const p=v.map(x=>(x/v[b]-1)*100),x0=series(IX)[b],q=series(IX).map(x=>(x/x0-1)*100);
  const all=[...p.slice(b),...q.slice(b)];let lo=Math.min(...all),hi=Math.max(...all);const g=(hi-lo||1)*.06;lo-=g;hi+=g;
  const L=50,R=w-70,T=8,B=h-26,x=i=>L+(i-a)/n*(R-L),y=c=>B-(c-lo)/(hi-lo)*(B-T);
  for(const t of nice(lo,hi,4)){add(svg,'line',{x1:L,x2:R,y1:y(t),y2:y(t),stroke:'#fff','stroke-opacity':t===0?.6:.2});
    add(svg,'text',{x:0,y:y(t)+4,fill:'var(--pale)'},t===0?'0%':pct(t,Math.abs(t)%1?1:0))}
  const short=oneDay()||n<40?undefined:{month:'short',year:'numeric'};
  add(svg,'text',{x:L,y:h-5,fill:'var(--pale)'},label(a,short));
  if(w>380)add(svg,'text',{x:(L+R)/2,y:h-5,fill:'var(--pale)','text-anchor':'middle'},label(a+Math.round(n/2),short));
  add(svg,'text',{x:R,y:h-5,fill:'var(--pale)','text-anchor':'end'},label(a+n,short));
  const end=Math.max(b,a+Math.round(pos*n)),pts=s=>{const o=[];for(let i=b;i<=end;i++)o.push([x(i),y(s[i])]);return o};
  add(svg,'polyline',{points:path(pts(q)),fill:'none',stroke:'#fff','stroke-opacity':.75,'stroke-width':1.75,'stroke-linejoin':'round'});
  add(svg,'polyline',{points:path(pts(p)),fill:'none',stroke:'var(--hot)','stroke-width':3,'stroke-linejoin':'round','stroke-linecap':'round'});
  let yp=y(p[end]),yq=y(q[end]);const gap=17-Math.abs(yp-yq);if(gap>0){const s=yp<=yq?-1:1;yp+=s*gap/2;yq-=s*gap/2}
  const over=Math.max(yp,yq)-(B+2);if(over>0){yp-=over;yq-=over}
  const ex=Math.min(x(end),R);
  add(svg,'text',{x:ex+10,y:yp+4,fill:'var(--hot)','font-weight':600},cur.t);
  add(svg,'text',{x:ex+10,y:yq+4,fill:'#fff'},'S&P 500');
  const rule=add(svg,'line',{y1:T,y2:B,stroke:'#fff','stroke-opacity':.5,visibility:'hidden'});
  const dq=add(svg,'circle',{r:4,cx:x(end),cy:y(q[end]),fill:'#fff',stroke:'var(--band)','stroke-width':2}),dp=add(svg,'circle',{r:5,cx:x(end),cy:y(p[end]),fill:'var(--hot)',stroke:'var(--band)','stroke-width':2});
  svg.setAttribute('aria-label',cur.n+' '+pct(p[end])+' against the S&P 500 index '+pct(q[end]));
  if(playing)return;
  const place=i=>{for(const[d,s]of[[dp,p],[dq,q]]){d.setAttribute('cx',x(i));d.setAttribute('cy',y(s[i]))}};
  box.onpointermove=box.onpointerdown=e=>{
    const i=clamp(a+Math.round((e.clientX-box.getBoundingClientRect().left-L)/(R-L)*n),b,end);place(i);
    rule.setAttribute('x1',x(i));rule.setAttribute('x2',x(i));rule.setAttribute('visibility','visible');
    tip.replaceChildren(el('b','',usd(v[i])+' · '+pct(p[i])),label(i)+' · index '+pct(q[i]));tip.hidden=false;
    tip.style.transform='translate('+clamp(x(i)-tip.offsetWidth/2,0,w-tip.offsetWidth)+'px,-14px)'};
  box.onpointerleave=()=>{tip.hidden=true;rule.setAttribute('visibility','hidden');place(end)};
}
function numbers(){
  const c=change(cur,pos);$('dc').textContent=c==null?'No '+P[pi][1]+' history':pct(c);
  $('dp').textContent=series(cur)[from()]==null?usd(cur.D.at(-1)):usd(at(cur,pos));
}
function worth(){
  const n=+$('amt').value.replace(/\D/g,'')||0,c=cur.c[pi];
  $('since').textContent=c==null?'':'at the '+day(D.dates[D.starts[key]])+' close,';
  $('worth').textContent=c==null?'Not enough history':usd(n*(1+c/100),n>=1e5?0:2);
}
function detail(){
  $('dn').textContent=cur.n;$('ds').textContent=cur.t+' · '+cur.s;numbers();money?.signal(cur);
  $('stats').replaceChildren(...P.slice(0,6).map(([,l],i)=>{const d=el('div','',l),c=cur.c[i];d.append(el('b','',c==null?'–':pct(c,Math.abs(c)>=100?0:1)));
    if(c!=null)d.append('#'+(1+S.filter(s=>s.c[i]>c).length)+' of '+S.filter(s=>s.c[i]!=null).length);return d}));
  const v=cur.D.filter(x=>x!=null),lo=Math.min(...v),hi=Math.max(...v);
  $('lo').textContent=usd(lo);$('hi').textContent=usd(hi);$('spot').style.left=(v.at(-1)-lo)/(hi-lo||1)*100+'%';
  worth();drawChart();
}
function pick(s,go){
  picked=cur=s;for(const r of rows.values())r.b.setAttribute('aria-pressed',r.s===s);detail();paint();
  if(go&&innerWidth<=1080)$('detail').scrollIntoView({behavior:calm.matches?'auto':'smooth'});
}

// Whole market: one dot per stock. Log scale, so doubling and halving are equally far from zero.
const med=a=>{const b=[...a].sort((x,y)=>x-y),m=b.length>>1;return b.length%2?b[m]:(b[m-1]+b[m])/2};
let circles,dotR=5;
function swarm(){
  const box=$('swarm'),svg=box.querySelector('svg'),w=svg.clientWidth;if(!w)return;
  const wide=w>720,left=wide?214:8,right=w-(wide?16:12),r=dotR=wide?5:3.6,g=v=>Math.log1p(v/100);
  const live=S.filter(s=>s.c[pi]!=null),vals=live.map(s=>g(s.c[pi]));let lo=Math.min(...vals,-.01),hi=Math.max(...vals,.01);
  const x=v=>left+(g(v)-lo)/(hi-lo)*(right-left);
  const by={};for(const s of live)(by[s.s]??=[]).push(s);
  const secs=Object.entries(by).map(([n,a])=>({n,a,m:med(a.map(s=>s.c[pi]))})).sort((a,b)=>b.m-a.m);
  let y=30;dots=[];svg.replaceChildren();const back=add(svg,'g',{});
  for(const sec of secs){
    const put=[];let ext=0;
    for(const s of sec.a.sort((a,b)=>a.c[pi]-b.c[pi])){
      const cx=x(s.c[pi]),near=put.filter(p=>cx-p.x<2*r+.6);let cy=0;
      for(let k=0;;k++){cy=(k%2?1:-1)*Math.ceil(k/2)*r*.7;if(near.every(p=>(p.x-cx)**2+(p.y-cy)**2>=(2*r+.6)**2))break}
      put.push({s,x:cx,y:cy});ext=Math.max(ext,Math.abs(cy));
    }
    const top=y+(wide?0:22),half=Math.max(ext+r+8,wide?20:14),mid=top+half;
    if(wide){add(svg,'text',{x:0,y:mid-3,fill:'var(--ink)','font-weight':600},sec.n);add(svg,'text',{x:0,y:mid+15,fill:'var(--soft)'},pct(sec.m,1)+' in the middle')}
    else{const t=add(svg,'text',{x:0,y:y+16,fill:'var(--ink)','font-weight':600},sec.n);add(t,'tspan',{fill:'var(--soft)','font-weight':400,dx:8},pct(sec.m,1))}
    add(svg,'line',{x1:x(sec.m),x2:x(sec.m),y1:mid-half+3,y2:mid+half-3,stroke:'var(--ink)','stroke-width':2});
    for(const p of put)dots.push({s:p.s,x:p.x,y:mid+p.y});
    y=mid+half;add(back,'line',{x1:0,x2:w,y1:y,y2:y,stroke:'var(--rule)'});
  }
  let lastX=-99;const ticks=hi-lo>1?[-75,-50,-25,0,50,100,200,400,800,1600]:nice(Math.expm1(lo)*100,Math.expm1(hi)*100,wide?7:4);
  for(const t of ticks){const X=x(t);if(X<left||X>right||(X-lastX<46&&t!==0))continue;lastX=X;
    add(back,'line',{x1:X,x2:X,y1:24,y2:y,stroke:t===0?'var(--soft)':'var(--rule)'});add(back,'text',{x:clamp(X,left+14,w-22),y:15,fill:'var(--soft)','text-anchor':'middle'},t===0?'0%':pct(t,Math.abs(t)%1?1:0))}
  svg.setAttribute('height',y+4);svg.style.height=y+4+'px';
  const old=circles||new Map();circles=new Map();const layer=add(svg,'g',{});
  for(const d of dots){let c=old.get(d.s);if(c)layer.append(c);else c=add(layer,'circle',{cx:0,cy:0});c.setAttribute('r',r);circles.set(d.s,c)}
  svg.getBoundingClientRect();for(const d of dots)circles.get(d.s).style.transform='translate('+d.x.toFixed(1)+'px,'+d.y.toFixed(1)+'px)';
  paint();
  const up=live.filter(s=>s.c[pi]>0).length;
  $('mh').textContent=up+' of '+live.length+' stocks rose over '+P[pi][3];
  $('mp').textContent=secs[0].n+' did best, with its middle stock at '+pct(secs[0].m,1)+'. '+secs.at(-1).n+' did worst, at '+pct(secs.at(-1).m,1)+'. Each dot is one stock. Select one to see its chart.';
}
function paint(){
  if(!circles)return;const top=new Set(ranked(1).slice(0,10).map(x=>x[1]));
  for(const[s,c]of circles){c.setAttribute('fill',s===cur?'var(--pick)':top.has(s)?'var(--top)':'var(--dot)');c.setAttribute('stroke','var(--bg)');c.setAttribute('stroke-width',s===cur?2:0)}
  for(const[s,c]of circles)c.setAttribute('r',s===cur?dotR+3:dotR);
  if(circles.has(cur))circles.get(cur).parentNode.append(circles.get(cur));
}
const nearest=e=>{const b=$('swarm').getBoundingClientRect(),X=e.clientX-b.left,Y=e.clientY-b.top;let m,dm=22**2;for(const d of dots){const k=(d.x-X)**2+(d.y-Y)**2;if(k<dm){dm=k;m=d}}return m};
{const box=$('swarm'),tip=box.querySelector('.tip');
box.onpointermove=e=>{const d=nearest(e);tip.hidden=!d;if(!d)return;tip.replaceChildren(el('b','',d.s.t+' '+pct(d.s.c[pi])),d.s.n);
  tip.style.transform='translate('+clamp(d.x-tip.offsetWidth/2,0,box.clientWidth-tip.offsetWidth)+'px,'+(d.y-tip.offsetHeight-12)+'px)'};
box.onpointerleave=()=>tip.hidden=true;
box.onclick=e=>{const d=nearest(e);if(!d)return;pick(d.s);const r=$('detail').getBoundingClientRect();if(r.top<0||r.top>innerHeight*.6)$('detail').scrollIntoView({behavior:calm.matches?'auto':'smooth'})}}

function moment(p,force){
  pos=p;const t=$('time');t.value=Math.round(p*1000);t.style.setProperty('--p',p*100+'%');
  const s=label(from()+Math.round(p*size()));$('when').textContent=s;t.setAttribute('aria-valuetext',s);
  drawList(force);numbers();drawChart();
}
function stop(){cancelAnimationFrame(playing);playing=0;$('list').classList.remove('live');$('go').textContent='Replay'}
$('go').onclick=()=>{
  if(!D)return;if(playing){stop();moment(pos,true);return}
  const span={live:9,'1d':9,'1w':7,'1m':10,'3m':13,'6m':16,'1y':22}[key]*1000,begin=pos>=1?0:pos;let t0;
  $('go').textContent='Pause';$('list').classList.add('live');
  const step=t=>{t0??=t;const p=Math.min(1,begin+(t-t0)/span);if(p>=1){stop();moment(1,true);return}moment(Math.max(p,.0001));playing=requestAnimationFrame(step)};
  playing=requestAnimationFrame(step);
};
$('time').oninput=e=>{if(!D)return;stop();moment(+e.target.value/1000,true)};

// The Live tab opens once its prices are here. Until then the page stays on what it was showing.
async function goLive(focus){
  asking=true;const b=$('tab-live');b.classList.add('wait');$('story').textContent='Getting live prices…';if(focus)b.focus();
  try{await feed.load();if(!asking)return;feed.apply(S,IX,D);asking=false;show('live',focus)}
  catch(e){console.error(e);if(!asking)return;show(key);$('story').textContent='Live prices can’t be reached right now, so these are from the last close. Try Live again in a minute. '+$('story').textContent}
  finally{b.classList.remove('wait')}
}
const mark=()=>$('tab-live')?.classList.toggle('on',feed.ready&&feed.open);
feed.join(()=>key==='live'&&!host.hidden,()=>{feed.apply(S,IX,D);mark();if(playing||pos<1||host.classList.contains('out'))return;show('live')});
function show(k,focus){
  if(k==='live'&&D&&!feed.ready){goLive(focus);return}
  asking=false;if(k==='live'&&D){feed.apply(S,IX,D);feed.load().catch(e=>console.error(e));mark()}
  key=k;pi=P.findIndex(p=>p[0]===k);if(D)store.set('period',k);
  for(const b of $('tabs').children){const on=b.id==='tab-'+k;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1;if(on&&focus)b.focus()}
  if(!D)return;stop();
  const top=ranked(1).slice(0,10),n={};for(const[,s]of top)n[s.s]=(n[s.s]||0)+1;
  const[sec,m]=Object.entries(n).sort((a,b)=>b[1]-a[1])[0],i=IX.c[pi];
  $('story').textContent=top[0][1].n+' leads '+P[pi][3]+' at '+pct(top[0][0])+', while the S&P 500 index '+(i>=0?'rose ':'fell ')+pct(Math.abs(i)).replace('+','')+'. '+(m>1?m+' of the top 10 are in '+sec+'. ':'')+(k==='live'?feed.note():'Prices are from the '+day(D.asOf,{weekday:'long',month:'short',day:'numeric'})+' close.');
  cur=picked||top[0][1];moment(1,true);detail();swarm();
}

P.forEach(([k,long,short])=>{const b=el('button');b.id='tab-'+k;b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-controls','list');b.setAttribute('aria-label',long);
  b.append(el('span','long',long),el('span','short',short));b.onclick=()=>{picked=null;show(k)};if(k==='live'){b.firstChild.prepend(el('i'));b.lastChild.prepend(el('i'));$('tabs').prepend(b)}else $('tabs').append(b)});
$('tabs').onkeydown=e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();picked=null;const o=order();show(o[(o.indexOf(key)+d+o.length)%o.length],true)}};

{let hit=0;const q=$('q'),box=$('hits');
const close=()=>{box.hidden=true},choose=s=>{q.value='';close();q.blur();pick(s)};
const look=()=>{const t=q.value.trim().toLowerCase();if(!t||!D){close();return}
  const f=S.map(s=>{const a=s.t.toLowerCase(),b=s.n.toLowerCase();return[a===t?0:a.startsWith(t)?1:b.startsWith(t)?2:b.includes(' '+t)?3:b.includes(t)?4:9,s]}).filter(x=>x[0]<9).sort((a,b)=>a[0]-b[0]).slice(0,6);
  hit=clamp(hit,0,Math.max(0,f.length-1));
  box.replaceChildren(...f.map(([,s],i)=>{const b=el('button',i===hit?'on':'');b.type='button';b.append(el('b','',s.t),el('span','',s.n));b.onpointerdown=e=>e.preventDefault();b.onclick=()=>choose(s);b.s=s;return b}));
  if(!f.length)box.append(el('p','','No S&P 500 stock matches that.'));box.hidden=false};
q.oninput=()=>{hit=0;look()};q.onfocus=look;q.onblur=e=>{if(!box.contains(e.relatedTarget))close()};
q.onkeydown=e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();hit+=e.key==='ArrowDown'?1:-1;look()}else if(e.key==='Enter'){const b=box.children[hit];if(!box.hidden&&b?.s)choose(b.s)}else if(e.key==='Escape')close()}}

{const a=$('amt'),s=store.get('amount');if(s)a.value=s;
a.oninput=()=>{const n=a.value.replace(/\D/g,'');a.value=n?(+n).toLocaleString('en-US'):'';store.set('amount',a.value);if(D)worth()}}

{const s=store.get('period');if(P.some(p=>p[0]===s))key=s}
show(key);
data.then(d=>{
  const load=s=>({...s,D:unpack(s.d,s.o),I:unpack(s.i)});
  S=d.stocks.map(load);IX=load(d.index);D=d;
  if(Date.now()-new Date(d.asOf+'T21:00Z')>5*864e5){$('stale').textContent='These prices are more than 5 days old. The daily update may have stopped.';$('stale').hidden=false}
  money=createMoney({$,D,S,pick:s=>pick(s,true)});if(key==='live'&&!feed.ready){show('1d');show('live')}else show(key);
  let w=innerWidth,raf;const ro=new ResizeObserver(()=>{if(innerWidth===w)return;w=innerWidth;cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{drawList(true);drawChart();swarm()})});ro.observe(host);
}).catch(e=>{console.error(e);$('story').textContent='Prices could not be loaded. Please reload the page.'});
const portal=createPortal($('enter'),$('dim'),{charge,hold,open:()=>enter(false)});$('quick').onclick=()=>{portal.halt();enter(true)};const offer=()=>{$('quick').hidden=!flown()};offer();
let kept=[];
// Cut a line of text into pieces that can fly on their own.
const cut=(e,by)=>{kept.push([e,[...e.childNodes]]);const t=e.textContent;e.replaceChildren(...t.split(by).filter(Boolean).map(w=>el('span','bit',w)));return[...e.children]};
return{period:()=>key,
  /** Takes the page apart for the scene: the pieces on screen, where the blue light is, and the colours behind it. */
  spot(){const o=page.querySelector('.orb').getBoundingClientRect();return{x:o.left+o.width/2,y:o.top+o.height/2}},
  leave(){
    stop();const seen=e=>{const b=e.getBoundingClientRect();return b.width&&b.height&&b.bottom>-20&&b.top<innerHeight+20},band=page.querySelector('.band'),css=getComputedStyle(host),o=page.querySelector('.orb').getBoundingClientRect();
    const look={bg:css.backgroundColor,band:getComputedStyle(band).backgroundColor,edge:Math.round(band.getBoundingClientRect().bottom),orb:{x:o.left+o.width/2,y:o.top+o.height/2}};
    const pieces=[];if(seen(page.querySelector('h1')))pieces.push(...cut(page.querySelector('h1'),''));for(const e of[$('story'),$('stale')])if(!e.hidden&&seen(e))pieces.push(...cut(e,/(?<= )/));
    const LEAF='#dp,button:not(.row,#enter),#enter>span>*,.row>*,input,label,svg,h2,h3,p,b,dt,dd,td,th,#when,#stats>div,.key>span';
    for(const e of page.querySelectorAll('.band .wrap,main,section,.wrap,footer'))for(const x of e.querySelectorAll(LEAF))if(!pieces.includes(x)&&!pieces.some(p=>p.contains(x)||x.contains(p))&&seen(x))pieces.push(x);
    for(const x of page.querySelectorAll('*')){if(x.closest('style')||![...x.childNodes].some(n=>n.nodeType===3&&n.data.trim())||pieces.some(p=>p.contains(x))||!seen(x))continue;if(pieces.some(p=>x.contains(p)))x.classList.add('ghost');else pieces.push(x)}
    for(const x of pieces)if(getComputedStyle(x).display==='inline')x.classList.add('loose');
    for(const x of page.querySelectorAll('.market,footer,#stats,.more,#chart'))x.classList.toggle('away',!seen(x));
    host.classList.add('out');return Object.assign(look,{pieces:pieces.slice(0,260)});
  },
  /** For the glass opening: the live page, its colours, and a way to stop what is playing on it. */
  root:()=>page,rest(){stop()},colours(){return{bg:getComputedStyle(host).backgroundColor,band:getComputedStyle(page.querySelector('.band')).backgroundColor}},
  gone(){host.hidden=true},
  back(k){for(const a of page.getAnimations())a.cancel();for(const[e,c]of kept)e.replaceChildren(...c);kept=[];host.classList.remove('out');for(const x of page.querySelectorAll('.ghost,.loose'))x.classList.remove('ghost','loose');host.hidden=false;portal.reset();offer();if(k!==key||k==='live'){picked=null;show(k)}$('enter').focus({preventScroll:true})}};
}
