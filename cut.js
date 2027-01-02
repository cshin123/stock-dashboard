// The way into the 3D market: the page is pulled into one blue spark, the spark explodes into a galaxy, and the camera
// flies through it to the dashboard. The score sets the clock: 80 beats a minute, so one bar is 3 seconds.
const PULL = 3600, LEAD = .6, BAR = 3, HUSH = 23.64, ARRIVE = 24, LAND = 28.4;
const LINES = [
  { say: [0, 2.6], text: 'Welcome' },
  { say: [2.716, 3.24], text: 'This is the market', at: 2.6, till: 5.7 },
  { say: [5.959, 4.75], text: 'Five hundred companies. Five hundred stars.', at: 7, till: 11.4 },
  { say: [10.71, 3.69], text: 'Ten of them burn brightest', at: 12.1, till: 15 },
  { say: [14.4, 3.5], text: 'Now, step inside', at: 18.7, till: 21.8 },
];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, soft = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const wait = ms => new Promise(r => setTimeout(r, ms));

/* Sound files are decoded ahead of time, so nothing waits for them once the scene runs. */
const files = {};
const load = name => files[name] ??= (async () => {
  const f = await fetch('music/' + name + '.mp3'); if (!f.ok) throw new Error(name + ' ' + f.status);
  return new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100).decodeAudioData(await f.arrayBuffer());
})().catch(e => { delete files[name]; throw e; });
export const warm = () => { const sounds = (backdrop(document.getElementById('under')), Promise.allSettled([...['enter', 'beat', 'welcome', 'voyage', 'rise'].map(load), ...(filmed() ? [load('glass'), opening().catch(() => {}).then(reel)] : [import('./three.module.min.js')])])); sounds.then(() => filmed() ? null : prepare()).catch(() => {}); return sounds; };

/* The flight is a rendered film, in one cut for upright screens and a wide one for the rest. Second 4 of the film is the music's big hit, so film time minus HIT is scene time.
   "flight.json" says where each sun stands in every picture, so today's names can be drawn on top of it. */
/* The two films are large. Their download is counted, so the page can say how far it is and tell a slow line from a dead one. */
const meters = {}, part = name => { const m = meters[name]; return m?.total ? Math.min(99, Math.floor(m.got / m.total * 100)) : 0; }, stalled = name => performance.now() - (meters[name]?.at ?? performance.now()) > 9000;
const grab = async (name, tries = 3) => {
  for (;;) try {
    const m = meters[name] = { got: 0, total: 0, at: performance.now() }, r = await fetch('film/' + name + '.mp4'); if (!r.ok) throw new Error(name + ' ' + r.status); m.total = +r.headers.get('content-length') || 0;
    const parts = []; for (const from = r.body.getReader(); ;) { const { done, value } = await from.read(); if (done) break; parts.push(value); m.got += value.length; m.at = performance.now(); } return new Blob(parts, { type: 'video/mp4' });
  } catch (e) { if (!--tries) throw e; await wait(1200); }
};
// The shape is chosen once, when the page opens: both films of one showing must match.
const HIT = 4, CUT = innerWidth / innerHeight < .8 ? '' : '-wide';
let noFilm = false, reelReady = null; const filmed = () => !noFilm && !!document.createElement('video').canPlayType('video/mp4; codecs="avc1.640028"');
const reel = () => reelReady ??= (async () => {
  const [film, track] = await Promise.all([grab('flight' + CUT), fetch(`film/flight${CUT}.json`).then(r => r.json())]);
  const v = document.createElement('video'); v.muted = v.defaultMuted = true; v.playsInline = true; v.preload = 'auto'; v.disablePictureInPicture = true; v.setAttribute('aria-hidden', 'true');
  v.src = URL.createObjectURL(film); await new Promise((yes, no) => { v.oncanplay = yes; v.onerror = () => no(new Error('film cannot play')); v.load(); }); return { v, track };
})().catch(e => { noFilm = true; reelReady = null; throw e; });
/* The opening: the page turns to glass, breaks, and feeds the portal. From second FED on, the film shows the
   portal's heartbeats, one every 1.5 seconds and dark at each end, for as long as the dashboard needs to load. */
const FED = 4.125, GONE = 3.7; let glass = null; const opening = () => import('./glass.js').then(m => { glass = m; return m.load(grab, CUT); });
/** After the third tap: waits for the opening to finish loading, telling `say` how far it is. Gives up on a dead or very slow line. */
export const ready = async say => {
  if (!filmed() || glass?.api.ready) return; let settled = false; const began = performance.now(); opening().catch(() => {}).then(() => { settled = true; });
  while (!settled && performance.now() - began < 40000 && !stalled('open' + CUT)) { say(part('open' + CUT)); await wait(150); }
};

/** The sound of one showing. Everything runs through `out`, so a skip can fade it all at once. */
function deck(ac, { score, voice }) {
  if (!ac) return { play() {}, fade() {} };
  const out = ac.createGain(), lim = ac.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 8; out.connect(lim); lim.connect(ac.destination); const all = new Set();
  return {
    play(name, { on = 0, from = 0, len, gain = 1, loop = 0, dips = [] } = {}) {
      if (name === 'welcome' ? !voice : !score) return null; const due = ac.currentTime + on, h = { stop() { h.dead = true; } };
      load(name).then(b => {
        if (h.dead || out.over) return; const s = ac.createBufferSource(), g = ac.createGain(), late = Math.max(0, ac.currentTime - due); s.buffer = b; g.gain.value = gain; s.connect(g); g.connect(out);
        if (loop) { s.loop = true; s.loopEnd = loop; }
        if (!loop && late > (len ?? b.duration) - .1) return;
        // The music steps back while a line is spoken.
        if (voice) for (const [at, sec] of dips) { g.gain.setTargetAtTime(gain * .28, Math.max(ac.currentTime, due + at - .15), .1); g.gain.setTargetAtTime(gain, due + at + sec, .45); }
        s.start(Math.max(due, ac.currentTime), from + (loop ? 0 : late), ...(len && !loop ? [len - late] : [])); all.add(s);
        h.stop = (ease = .3) => { g.gain.setTargetAtTime(0, ac.currentTime, ease); s.stop(ac.currentTime + ease * 6); };
      }).catch(e => console.error('scene sound', e)); return h;
    },
    fade(sec) { if (out.over) return; out.over = true; out.gain.setTargetAtTime(0, ac.currentTime, sec / 3); for (const s of all) try { s.stop(ac.currentTime + sec * 2); } catch {} },
  };
}

/* Act one: every piece of the page that is on screen spirals into the middle. */
function pull(pieces, spark, from) {
  const X = innerWidth / 2, Y = innerHeight / 2, far = Math.hypot(X, Y), boxes = pieces.map(e => e.getBoundingClientRect());
  for (const [i, e] of pieces.entries()) {
    const b = boxes[i], x = b.left + b.width / 2 - X, y = b.top + b.height / 2 - Y, r = Math.hypot(x, y), a = Math.atan2(y, x), near = clamp(r / far, 0, 1);
    const turns = 2.2 + Math.random() * 1.5 + (1 - near) * .8, twist = (Math.random() - .3) * 700, frames = [], N = 18, up = 1.12 + Math.random() * .2;
    for (let i = 0; i <= N; i++) {
      const k = i / N, pullIn = k ** 2.1, d = (r + 46 * Math.sin(Math.min(1, k * 2.4) * Math.PI) * near) * (1 - pullIn), w = a + turns * k ** 1.7;
      frames.push({ transform: `translate(${(Math.cos(w) * d - x).toFixed(1)}px,${(Math.sin(w) * d * (1 - .12 * k) - y).toFixed(1)}px) rotate(${(twist * k ** 1.8).toFixed(1)}deg) scale(${(mix(1, up, Math.sin(Math.min(1, k * 1.8) * Math.PI / 2)) * (1 - k ** 2.6) + .02).toFixed(3)})`, opacity: k > .93 ? 0 : 1 });
    }
    const delay = 120 + (1 - near) * 420 + Math.random() * 420; e.animate(frames, { duration: PULL - 140 - delay, delay, fill: 'both' });
  }
  spark.animate([{ transform: `translate(${from.x - X}px,${from.y - Y}px) scale(2.6)` }, { transform: 'translate(0,0) scale(.8)', offset: .45, easing: 'ease-in' }, { transform: 'scale(1.7)', offset: .97 }, { transform: 'scale(1)' }], { duration: PULL, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' });
}

const STAR = `
attribute vec3 disc; attribute vec4 dir; attribute vec4 tint; uniform float t, px, gain, big; varying vec4 vC;
void main(){
  float s=dir.w, out1=1.-exp(-t*(.55+s*1.5)), g=smoothstep(.8+s*.9,4.4+s*1.7,t);
  float an=disc.y+t*(.07+.05/(1.+disc.x*.3)); vec3 home=vec3(cos(an)*disc.x,disc.z,sin(an)*disc.x);
  float q=t*.22, c=cos(q), d=sin(q); vec3 v=dir.xyz*(3.+50.*pow(s,.7))*out1; v=vec3(c*v.x-d*v.z,v.y,d*v.x+c*v.z);
  vec4 m=modelViewMatrix*vec4(mix(v,home,g),1.); gl_Position=projectionMatrix*m; float z=max(.05,-m.z), raw=tint.w*big*px*260./z;
  gl_PointSize=clamp(raw,1.6,px*15.); float hot=exp(-t*1.1)*2.2;
  vC=vec4(mix(tint.rgb,vec3(.75,.92,1.),clamp(hot,0.,.8)),gain*(.75+hot)*min(1.,.35+raw/2.4)*smoothstep(.2,1.6,z)*smoothstep(0.,.12,t)*(.82+.18*sin(t*(1.+s*3.)+s*60.)));
}`, DOT = `varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard; float a=exp(-d*d*4.2)+.35*exp(-d*d*28.); gl_FragColor=vec4(vC.rgb*a*vC.a,1.); }`;
const RUSH = `attribute vec4 at; uniform float t, speed; varying float vA; void main(){ float z=mod(at.z+t*70.,90.); vec3 p=vec3(at.xy,-90.+z-at.w*speed*9.); vA=speed*smoothstep(0.,30.,z)*(1.-at.w*.95); gl_Position=projectionMatrix*vec4(p,1.); }`;

// The deep blue and the streaks are small pictures, drawn once and only scaled, so a phone has nothing to repaint while they move.
function backdrop(under) {
  if (under.querySelector('canvas')) return; const make = (name, w, f) => { const c = document.createElement('canvas'); c.width = c.height = w; c.className = name; f(c.getContext('2d'), w / 2); under.append(c); };
  make('deep', 512, (c, m) => { const g = c.createRadialGradient(m, m, 0, m, m, m); for (const [a, k] of [[0, '#2f5cff'], [.3, '#1420a8'], [.62, '#070b4a'], [.985, '#060a44'], [1, 'rgba(6,10,68,0)']]) g.addColorStop(a, k); c.fillStyle = g; c.fillRect(0, 0, 2 * m, 2 * m); });
  make('whirl', 512, (c, m) => { c.translate(m, m); for (let i = 0; i < 18; i++) { const g = c.createRadialGradient(0, 0, 0, 0, 0, m), k = i % 2 ? '130,205,255' : '180,150,255'; g.addColorStop(0, `rgba(${k},.42)`); g.addColorStop(.35, `rgba(${k},.24)`); g.addColorStop(1, `rgba(${k},0)`); c.fillStyle = g; const a = i * Math.PI / 9, w = i % 2 ? .045 : .03; for (const s of [1, .55]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a - w * s) * m, Math.sin(a - w * s) * m); c.lineTo(Math.cos(a + w * s) * m, Math.sin(a + w * s) * m); c.fill(); } } });
}
const painted = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

/* The galaxy is built in small steps while someone still reads the simple page, so nothing is left to do at the explosion.
   Between steps the page gets its turn; `busy` stops the work while the page is flying apart, and `hurry` finishes it in the dark. */
let made = null, busy = false, hurry = false;
const turn = async () => { do await new Promise(r => hurry || !window.requestIdleCallback ? setTimeout(r, busy ? 60 : 0) : requestIdleCallback(r, { timeout: 400 })); while (busy || (document.hidden && !hurry)); };
const prepare = () => made ??= galaxy(document.createElement('canvas')).catch(e => { made = null; throw e; });

/* Acts two to four, drawn with three.js. `draw(t)` paints the moment t seconds after the explosion. */
async function galaxy(canvas) {
  const T = await import('./three.module.min.js'), small = Math.min(innerWidth, innerHeight) < 700, tall = innerWidth < innerHeight, N = small ? 60e3 : 110e3;
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); renderer.setClearColor(0x000103, 1); renderer.outputColorSpace = T.LinearSRGBColorSpace;
  let ratio = Math.min(devicePixelRatio, small ? 1.4 : 1.5); const scene = new T.Scene(), eye = new T.PerspectiveCamera(50, 1, .05, 600), px = { value: 1 }, time = { value: 0 };
  const rnd = Math.random, bell = () => (rnd() + rnd() + rnd() + rnd() - 2) / 2, col = new T.Color(), A = T.AdditiveBlending;
  const place = () => { const core = rnd() < .15, r = core ? Math.abs(bell()) * 5.5 : (2.2 + 27 * rnd() ** .82) * (1 + .16 * bell()), arm = Math.floor(rnd() * 4) * Math.PI / 2 + (rnd() < .22 ? 1.1 * bell() * 2 : 0); return [r, core ? rnd() * 6.283 : arm - 2.15 * Math.log(1 + r * .42) + bell() * (.62 + 1.1 / (1 + r * .35)), bell() * (core ? 2.4 * Math.exp(-r * .28) : .55 + r * .018)]; };
  const cloud = async (n, colour, size, uniforms) => {
    const g = new T.BufferGeometry(), disc = new Float32Array(n * 3), dir = new Float32Array(n * 4), tint = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { if (i % 5e3 === 4999) await turn(); const p = place(), u = rnd() * 2 - 1, f = rnd() * 6.283, q = Math.sqrt(1 - u * u); disc.set(p, i * 3); dir.set([q * Math.cos(f), u * .8, q * Math.sin(f), rnd()], i * 4); colour(p, i); col.convertLinearToSRGB(); tint.set([col.r, col.g, col.b, size(p, i)], i * 4); }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('disc', new T.BufferAttribute(disc, 3)); g.setAttribute('dir', new T.BufferAttribute(dir, 4)); g.setAttribute('tint', new T.BufferAttribute(tint, 4));
    const m = new T.ShaderMaterial({ vertexShader: STAR, fragmentShader: DOT, uniforms: { t: time, px, ...uniforms }, blending: A, depthTest: false, depthWrite: false, transparent: true }), o = new T.Points(g, m); o.frustumCulled = false; scene.add(o); return Object.assign(m.uniforms, { tints: { value: g.getAttribute('tint') } });
  };
  const dust = await cloud(N, ([r]) => { const k = clamp(r / 30, 0, 1), v = rnd(); if (r < 5) col.setHSL(.55 + v * .06, .8, .55 + v * .25); else if (v < .07) col.setHSL(.92, .9, .68); else if (v < .12) col.setHSL(.10, .9, .7); else col.setHSL(mix(.54, .72, clamp(k + (v - .5) * .45, 0, 1)), .85, .34 + v * .2); }, () => .11 + .30 * rnd() ** 6, { gain: { value: small ? 1.15 : .95 }, big: { value: 1 } });
  // One star for each company: blue if it gained, rose if it fell.
  const five = await cloud(500, () => col.setHSL(.53, 1, .75), () => .34, { gain: { value: 0 }, big: { value: 1 } });

  await turn();
  const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return new T.CanvasTexture(c); };
  const fog = paint(128, 128, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); for (let i = 0; i <= 12; i++) g.addColorStop(i / 12, `rgba(255,255,255,${(Math.exp(-((i / 12) ** 2) * 5) * (1 - i / 12)).toFixed(4)})`); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  const flare = paint(512, 512, (c, w) => { const m = w / 2; c.globalCompositeOperation = 'lighter'; let g = c.createRadialGradient(m, m, 0, m, m, m * .34); g.addColorStop(0, '#fff'); g.addColorStop(.12, 'rgba(255,255,255,.8)'); g.addColorStop(.35, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); for (const [sx, sy, a] of [[1, .012, .95], [.012, .5, .5]]) { c.save(); c.translate(m, m); c.scale(sx, sy); g = c.createRadialGradient(0, 0, 0, 0, 0, m); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.3, `rgba(255,255,255,${a * .4})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-m, -m, w, w); c.restore(); } });
  const ring = paint(512, 512, (c, w) => { const m = w / 2, g = c.createRadialGradient(m, m, 0, m, m, m); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.72, 'rgba(255,255,255,.03)'); g.addColorStop(.93, 'rgba(255,255,255,.6)'); g.addColorStop(.96, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  await turn();
  const sprite = (map, colour, opacity, w, h = w) => { const s = new T.Sprite(new T.SpriteMaterial({ map, color: new T.Color(colour).convertLinearToSRGB(), opacity, blending: A, depthTest: false, depthWrite: false, transparent: true })); s.scale.set(w, h, 1); scene.add(s); return s; };
  const clouds = Array.from({ length: small ? 10 : 16 }, (_, i) => { const [r, a] = place(), s = sprite(fog, new T.Color().setHSL([.6, .72, .55, .86][i % 4], .85, .5), 0, 14 + rnd() * 12); s.userData = { r: 4 + r * .8, a, o: .05 + rnd() * .05 }; return s; });
  // The glow of the arms, painted flat along the same spiral the stars follow.
  let sky; const veil = new T.Mesh(new T.PlaneGeometry(70, 70), new T.MeshBasicMaterial({ map: paint(1024, 1024, (c, w) => { sky = [c, w]; }), blending: A, transparent: true, depthTest: false, side: T.DoubleSide, opacity: 0 })); await turn();
  {
    const [c, w] = sky; c.globalCompositeOperation = 'lighter'; const m = w / 2, k = w / 70, blob = document.createElement('canvas'); blob.width = blob.height = 64; const b = blob.getContext('2d');
    for (const [h, n] of [[212, 3400], [258, 1900], [192, 1100], [322, 620]]) {
      b.clearRect(0, 0, 64, 64); const g = b.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, `hsla(${h},90%,62%,.075)`); g.addColorStop(.5, `hsla(${h},90%,52%,.022)`); g.addColorStop(1, `hsla(${h},90%,45%,0)`); b.fillStyle = g; b.fillRect(0, 0, 64, 64);
      for (let i = 0; i < n; i++) { if (i % 400 === 399) await turn(); const [r, a] = place(), z = (1.3 + 7 * rnd() ** 2.4) * k * (.6 + r * .016); if (r < 31) c.drawImage(blob, m + Math.cos(a) * r * k - z / 2, m + Math.sin(a) * r * k - z / 2, z, z); }
    }
    veil.material.map.needsUpdate = true;
  }
  veil.rotation.x = -Math.PI / 2; const disc = new T.Group(); disc.add(veil); scene.add(disc);
  const core = sprite(fog, 0x3f8dff, 0, 26), heart = sprite(fog, 0xd5efff, 0, 7), lens = sprite(flare, 0x8fd0ff, 0, 50), shock = sprite(ring, 0x9fdcff, 0, 1), hoop = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: ring, color: 0x4da6ff, blending: A, transparent: true, depthTest: false, side: T.DoubleSide })); hoop.rotation.x = -Math.PI / 2; scene.add(hoop);
  // Far stars, so the camera's own movement can be felt.
  { const n = 2600, p = new Float32Array(n * 3), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const u = rnd() * 2 - 1, f = rnd() * 6.283, q = Math.sqrt(1 - u * u), b = .12 + .6 * rnd() ** 4; p.set([q * Math.cos(f) * 260, u * 260, q * Math.sin(f) * 260], i * 3); c.set([b * .8, b * .92, b], i * 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); scene.add(new T.Points(g, new T.PointsMaterial({ size: small ? 2.2 : 1.8, sizeAttenuation: false, vertexColors: true, blending: A, depthTest: false }))); }
  // Streaks for the dive.
  const speed = { value: 0 }; { const n = 700, at = new Float32Array(n * 8); for (let i = 0; i < n; i++) { const f = rnd() * 6.283, r = 1.6 + 15 * rnd(), z = rnd() * 90; for (const e of [0, 1]) at.set([Math.cos(f) * r, Math.sin(f) * r, z, e], i * 8 + e * 4); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('at', new T.BufferAttribute(at, 4)); const l = new T.LineSegments(g, new T.ShaderMaterial({ vertexShader: RUSH, fragmentShader: 'varying float vA; void main(){ gl_FragColor=vec4(vec3(.55,.82,1.)*vA,1.); }', uniforms: { t: time, speed }, blending: A, depthTest: false, transparent: true })); l.frustumCulled = false; scene.add(l); }
  // The real top 10 stand along the camera's path, from number 10 to number 1.
  const R = 17, STEP = .17, arc = (a, r, y) => new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), TEN = Array.from({ length: 10 });
  const suns = TEN.map((s, i) => { const first = i === TEN.length - 1, o = sprite(flare, first ? 0xffd489 : 0xffc06a, 0, first ? 5.6 : 2.6), side = i % 2 ? 1 : -1, w = tall ? .55 : 1; o.position.copy(first ? arc(i * STEP + .12, R, .35) : arc(i * STEP, R + side * w * 1.25, .15 + .5 * Math.sin(i * 2.1))); return { o, size: o.scale.x }; });
  const last = (TEN.length - 1) * STEP + .12;

  function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); eye.aspect = w / h; px.value = ratio * h / 900 * (tall ? 1.05 : 1); }
  size(); const later = () => { stale = true; }; addEventListener('resize', later);
  const look = new T.Vector3(), back = tall ? 1.5 : 1; let slow = 0, prev = 0, stale = false;
  const film = {
    canvas, tall, suns, eye, lost: false,
    /** Puts today's market into it: a colour for each company's star. */
    dress(all) { const a = five.tints.value; for (let i = 0; i < 500; i++) { if ((all[i] ?? 0) < 0) col.setHSL(.95, .95, .68); else col.setHSL(.53, 1, .75); col.convertLinearToSRGB(); a.setXYZ(i, col.r, col.g, col.b); } a.needsUpdate = true; slow = prev = 0; stale = true; },
    draw(t) {
      if (stale) { stale = false; size(); }
      time.value = t; let roll = 0, fov = 50, shake = .9 * Math.exp(-t * 2.1), glow = 1; speed.value = 0; look.set(0, 0, 0);
      if (t < 2 * BAR) { const u = 1 - (1 - t / (2 * BAR)) ** 2.2, d = mix(20, 58 * back, u), e = mix(.12, tall ? .95 : .7, u), a = .4 + t * .06; eye.position.set(Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d); roll = mix(-.22, .06, u); }
      else if (t < 4 * BAR) { const u = (t - 2 * BAR) / (2 * BAR); eye.position.set(mix(25, 9, u), mix(2.9, 1.7, u), mix(17, 21, u)); look.set(mix(4, -3, u), mix(.2, 1.1, u), mix(0, -2, u)); roll = mix(.16, -.05, u); fov = 46; }
      else if (t < 6 * BAR) { const u = (t - 4 * BAR) / (2 * BAR), a = mix(-.42, last - .24, 1 - (1 - u) ** 1.55); eye.position.copy(arc(a, R, .55)); look.copy(arc(mix(a + .34, last, soft(.55, 1, u)), R, .3)); roll = .10 * Math.sin(u * 5); fov = tall ? 58 : 48; glow = .55; }
      else { const u = clamp((t - 6 * BAR) / (HUSH - 6 * BAR), 0, 1), d = 54 * (1 - u ** 2.3) + .4, a = 1 + u * 1.5, e = mix(1.12, .5, u); eye.position.set(Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d); roll = u * u * 1.3; fov = mix(48, 104, u ** 2.6); speed.value = soft(.3, .95, u) * 1.1; shake += .28 * u ** 5; glow = 1 + 2.4 * u ** 5; }
      if (shake > .004) { eye.position.x += shake * Math.sin(t * 41); eye.position.y += shake * Math.sin(t * 53 + 1); }
      eye.up.set(0, 1, 0); eye.lookAt(look); eye.rotateZ(roll); eye.fov = fov; eye.updateProjectionMatrix();
      const far = soft(18, 42, eye.position.length() / back), formed = soft(1.6, 5.5, t), boom = Math.exp(-t * 1.25);
      five.gain.value = 1.25 * soft(6.4, 9, t) * (1 - .55 * soft(12, 13, t)); five.big.value = 1 + 1.1 * Math.exp(-(((t - 8.6) / 1.1) ** 2)); dust.gain.value = (small ? 1.1 : .9) * (1 - .3 * soft(6.4, 9, t)) * (1 + (small ? 4.2 : 2.8) * far * soft(1, 4, t));
      disc.rotation.y = -t * .078; disc.scale.setScalar(mix(.35, 1, soft(1, 5, t))); veil.material.opacity = formed * mix(.4, .78, far) * (1 - .5 * soft(21.5, 23.4, t));
      for (const s of clouds) { const { r, a, o } = s.userData, w = a + t * .1, k = mix(.15, 1, formed); s.position.set(Math.cos(w) * r * k, 0, Math.sin(w) * r * k); s.material.opacity = o * formed * smoothNear(eye.position.distanceTo(s.position)); }
      core.material.opacity = Math.min(1, .5 * glow + boom); core.scale.setScalar(20 + 46 * boom + 10 * (glow - 1)); heart.material.opacity = Math.min(1, .75 * glow + boom); heart.scale.setScalar(6.5 + 20 * boom);
      lens.material.opacity = Math.min(1, .42 * glow + boom * 1.2); const wide = 34 + 90 * boom; lens.scale.set(wide, wide * .62, 1);
      const w1 = 1 - Math.exp(-t * 1.1); shock.scale.setScalar(120 * w1 + .01); shock.material.opacity = .85 * Math.exp(-t * 1.5); hoop.scale.setScalar(150 * (1 - Math.exp(-t * .75)) + .01); hoop.material.opacity = .8 * Math.exp(-t * .85);
      const lit = soft(11.6, 12.4, t) * (1 - soft(18, 18.4, t) * .4); suns.forEach(({ o, size: z }, i) => { const p = 1 + .1 * Math.sin(t * 5 + i * 2), n = eye.position.distanceTo(o.position); o.material.opacity = lit * soft(.5, 1.6, n); o.scale.set(z * p, z * p, 1); });
      renderer.render(scene, eye);
      // If the frames come slowly, draw fewer pixels rather than drop frames.
      const now = performance.now(); if (prev && now - prev < 3000) { slow = mix(slow || 16, Math.min(now - prev, 200), .08); if (slow > 27 && ratio > .8) { ratio = Math.max(.8, ratio * .8); slow = 16; stale = true; } } prev = now;
    },
    end() { removeEventListener('resize', later); scene.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); renderer.dispose(); renderer.forceContextLoss(); },
  };
  // If the phone takes the graphics away, the scene moves on instead of standing still.
  canvas.addEventListener('webglcontextlost', () => { film.lost = true; });
  // Hand everything to the graphics chip now, one piece at a time, and let the shaders compile beside the page.
  for (const map of [fog, flare, ring, veil.material.map]) { renderer.initTexture(map); renderer.getContext().flush(); await turn(); }
  await Promise.race([renderer.compileAsync(scene, eye), wait(6000)]); for (const t of [.02, 8, 14, 21]) { await turn(); film.draw(t); renderer.getContext().flush(); prev = 0; }
  return film;
}
const smoothNear = d => soft(2, 12, d);

/**
 * Plays the whole scene over the page. `page` is the simple page, `ac` the audio context, `boot` loads the dashboard behind
 * the black and gives the prices, `reveal` shows its galaxy, and `land` brings in its controls.
 */
export async function play({ box, under, page, ac, score, voice, quick, boot, wake, reveal, land }) {
  const q = s => box.querySelector(s), spark = q('.spark'), cap = q('.cap'), flash = q('.flash'), sound = deck(ac, { score, voice }), root = document.documentElement;
  let skipped = false, over = false, film = null, canvas, beat, beatAt = 0; const skip = q('.skip'), stop = new Promise(r => { skip.onclick = () => { skipped = true; r(); }; });
  const still = e => e.preventDefault(), keys = e => { if (e.key === 'Escape') { e.preventDefault(); skip.click(); } else if ([' ', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key) && e.target !== skip) e.preventDefault(); };
  for (const k of ['wheel', 'touchmove']) addEventListener(k, still, { passive: false }); addEventListener('keydown', keys, true);
  const caption = text => { cap.classList.toggle('on', !!text); if (text) cap.textContent = text; }, blink = (a, ms) => flash.animate([{ opacity: a }, { opacity: 0 }], { duration: ms, easing: 'ease-out' });
  box.hidden = under.hidden = false; box.className = quick ? 'quick' : ''; q('.names').replaceChildren(); q('.film')?.remove(); busy = true; hurry = false; skip.focus({ preventScroll: true });
  let tape = null, shell = null; const race = p => Promise.race([p, stop]);
  try {
    if (!quick && filmed() && glass?.api.ready && !glass.api.ready.lost.is) shell = await shatter(glass.api.ready).catch(e => { console.error('opening', e); return null; });
    if (shell) { await race(shell.fed); }
    else if (!quick) {
      // The portal's light bursts over the page first. It runs by itself while the page is taken apart behind it.
      backdrop(under); const at = page.spot(), burst = q('.burst'); burst.style.left = at.x + 'px'; burst.style.top = at.y + 'px'; box.classList.add('go');
      burst.animate([{ transform: 'scale(.16)', opacity: .9 }, { transform: 'scale(1.5)', opacity: 1, offset: .22, easing: 'ease-out' }, { transform: 'scale(3.4)', opacity: 0 }], { duration: 1150, easing: 'cubic-bezier(.3,0,.5,1)' }); await painted();
      const look = page.leave(); under.style.setProperty('--page', look.bg); under.style.setProperty('--band', look.band); under.style.setProperty('--edge', look.edge + 'px');
      under.className = 'go'; sound.play('enter'); pull(look.pieces, spark, look.orb);
      await race(wait(PULL));
    } else { box.classList.add('go'); under.className = 'go quick'; await wait(350); }
    busy = false; hurry = !quick && !skipped; under.className = 'black'; page.gone(); box.classList.add('dark');
    // Black, with one blue light and a heartbeat, for as long as loading takes.
    const began = performance.now(); let hello; if (!quick && !skipped) { const first = shell ? shell.next() : .5; beat = sound.play('beat', { on: first, loop: 1.5, gain: .9 }); beatAt = performance.now() + first * 1000; hello = setTimeout(() => { if (skipped) return; caption('Welcome'); sound.play('welcome', { from: LINES[0].say[0], len: LINES[0].say[1], gain: 1.7 }); setTimeout(() => { if (!film || film.v) caption(''); }, 2300); }, 900); }
    await wait(60); const market = await boot();
    if (!quick && !skipped && filmed()) { const since = performance.now(); let told; try {
        // The portal's heartbeat can go on for as long as the flight needs to load. Without the portal the screen is black, so wait less.
        if (shell) told = setInterval(() => { if (performance.now() - since > 4000) caption('Loading ' + part('flight' + CUT) + '%'); }, 500);
        const late = (async () => { const most = shell ? 60000 : 14000; while (!tape && !skipped && performance.now() - since < most && !(shell && stalled('flight' + CUT))) await wait(300); })(); tape = await race(Promise.race([reel(), late]));
      } catch (e) { console.error('film', e); } clearInterval(told); if (performance.now() - since > 4000) caption(''); hurry = true; }
    if (tape && !skipped) { film = tape; canvas = tape.v; canvas.className = 'film'; canvas.hidden = true; canvas.currentTime = 0; if (shell) shell.v.after(canvas); else box.prepend(canvas); }
    else if (!quick && !skipped) try { shell?.end(); box.classList.remove('shell'); film = await race(prepare()); if (film && film.tall !== innerWidth < innerHeight) { film.end(); made = null; film = await race(prepare()); } if (film) { canvas = film.canvas; canvas.className = 'film'; canvas.hidden = true; box.prepend(canvas); film.dress(market.all); film.draw(.02); } } catch (e) { console.error('scene', e); film = null; made = null; }
    if (film) await race(Promise.all([load('voyage').catch(() => {}), wait((tape ? 3000 : 3400) - (performance.now() - began))])); clearTimeout(hello);
    if (tape && !skipped) await screen(market, tape); else if (film && !skipped) await voyage(market); else { sound.fade(.5); await wait(quick || skipped ? 250 : 0); }
  } finally {
    over = true; beat?.stop(); if (skipped) sound.fade(.6); caption(''); q('.names').replaceChildren(); for (const k of ['wheel', 'touchmove']) removeEventListener(k, still); removeEventListener('keydown', keys, true);
    busy = hurry = false; canvas?.remove(); shell?.end(); box.classList.remove('shell'); reveal(skipped || !film || quick); box.classList.add('open'); under.hidden = true; blink(film && !skipped ? 1 : 0, 1500);
  }
  if (film && !skipped) await race(wait((LAND - ARRIVE) * 1000)); land(skipped || quick || !film); setTimeout(() => { made?.then(f => f.end()).catch(() => {}); made = null; if (tape) { tape.v.pause(); tape.v.currentTime = 0; } }, 2600); box.classList.add('done'); setTimeout(() => { if (over && box.classList.contains('done')) { box.hidden = true; for (const a of spark.getAnimations()) a.cancel(); } }, 1300);

  /* The page as glass: the live page is drawn on every piece while the rendered film runs under it. */
  async function shatter({ v, canvas: top, dress, draw, lost }) {
    const root = page.root(), look = page.colours(); dress(glass.picture(root), look.band.match(/[\d.]+/g).slice(0, 3).map(x => x / 255)); page.rest(); v.currentTime = 0; draw(v, 0);
    if (!await Promise.race([v.play().then(() => true, () => false), wait(1500).then(() => false)])) throw new Error('opening did not play');
    for (const e of [v, top]) { e.className = 'film'; e.hidden = false; } box.classList.add('go', 'shell'); box.prepend(v, top);
    sound.play('enter', { from: v.currentTime }); sound.play('glass', { from: v.currentTime, gain: .7 }); navigator.vibrate?.([40, 30, 70]);
    top.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 90 }).finished.then(() => { under.className = 'black'; }).catch(() => {}); v.style.opacity = 0; let over = false, fed; const done = new Promise(r => { fed = r; });
    const frame = (_, m) => { if (over) return; const t = m?.mediaTime ?? v.currentTime; if (t >= GONE || lost.is) { v.style.opacity = ''; top.hidden = true; return fed(); } draw(v, t); if (t > .1) v.style.opacity = ''; next(); }, next = () => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(frame) : requestAnimationFrame(() => frame()); next(); setTimeout(fed, (GONE + 1.5) * 1000);
    v.onended = () => { if (!over) { v.currentTime = FED; v.play().catch(() => {}); } };
    return { v, fed: done, next: () => { const t = v.currentTime + .1 - FED; return t < 0 ? -t : 1.5 - t % 1.5; }, end() { if (over) return; over = true; v.onended = null; v.pause(); v.remove(); top.remove(); } };
  }

  /* The rendered film, with the voice, the captions and today's top 10 laid over it. */
  async function screen(market, { v, track }) {
    // The portal wakes on a heartbeat, so the last beat falls exactly on the hit.
    const top = [...market.top].slice(0, 10).reverse(), step = 1500, gap = beatAt ? (step - (performance.now() + 120 + (HIT - 1.5) * 1000 - beatAt) % step) % step : 0; await race(wait(gap)); if (skipped) return;
    caption(''); let live = await Promise.race([v.play().then(() => true, () => false), wait(2500).then(() => false)]); if (!live) { noFilm = true; canvas.remove(); shell?.end(); sound.fade(.5); film = null; return; }
    const names = top.map((m, i) => { const d = document.createElement('div'); for (const [c, x] of [['r', market.top.indexOf(m) + 1], ['t', m.t], ['c', m.c]]) { const e = document.createElement(c === 't' ? 'b' : 'span'); e.className = c; e.textContent = x; d.append(e); } if (i === top.length - 1) d.className = 'first'; q('.names').append(d); return d; });
    const from = 10 - names.length, zero = performance.now() - v.currentTime * 1000, on = s => Math.max(0, s + HIT - (performance.now() - zero) / 1000);
    sound.play('rise', { on: on(-HIT), gain: .8 }); sound.play('voyage', { on: on(-LEAD), dips: LINES.slice(1).map(l => [LEAD + l.at, l.say[1] - 1.6]) }); for (const l of LINES.slice(1)) sound.play('welcome', { on: on(l.at), from: l.say[0], len: l.say[1], gain: 1.7 });
    canvas.hidden = false; canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500 }).finished.then(() => shell?.end()).catch(() => {}); spark.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.04)', opacity: 0 }], { duration: 500, easing: 'ease-in', fill: 'forwards' });
    let dark = false, hit = false, stuck = 0, seen = -1; const sides = []; const len = HIT + HUSH;
    const place = at => {
      // The film covers the screen, so its edges may be cut off: put each name where its sun really is.
      const W = innerWidth, H = innerHeight, k = Math.max(W / track.w, H / track.h), ox = (W - track.w * k) / 2, oy = (H - track.h * k) / 2, f = at * track.fps, a = Math.floor(f), u = f - a;
      names.forEach((d, i) => {
        const T = track.suns[i + from], A = T[a - track.from], B = T[a + 1 - track.from] ?? A; let see = 0;
        if (A && B) { const [x, y, r, n] = A.map((z, j) => mix(z, B[j], u)), last = i === names.length - 1, X = ox + x * track.w * k, Y = oy + y * track.h * k, rad = r * track.w * k, w = d.offsetWidth, h = d.offsetHeight, up = !last && track.up[i + from];
          see = soft(last ? 9.5 : 6.6, last ? 7.5 : 5.6, n) * soft(last ? 2.2 : .95, last ? 2.7 : 1.3, n) * soft(-.05, .05, x) * soft(1.05, .95, x);   // only while the star is in the picture
          if (see) { const z = clamp(4.4 / n, .8, 1.15) * (CUT ? clamp(H / 800, .8, 1.7) : 1); let px = X - w * z / 2, py = up ? Y - rad - h * z - 12 : Y + rad + 22;
            // A wide picture has its room at the sides, so the name stands beside its star, toward the middle.
            if (CUT) { sides[i] ??= x < .5 ? 1 : -1; px = sides[i] > 0 ? X + rad + 30 : X - rad - 30 - w * z; py = Y - h * z / 2; } px = clamp(px, 14, W - w * z - 14); py = clamp(py, H * .12, H * .8 - h * z); d.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) scale(${z.toFixed(3)})`; } }
        const o = see ? see.toFixed(2) : '0'; if (d.style.opacity !== o) d.style.opacity = o;
      });
    };
    await new Promise(done => {
      const now = () => v.currentTime, tick = () => {
        if (skipped || v.error) return done(); const at = now(), t = at - HIT, clock = (performance.now() - zero) / 1000;
        // Keep the picture on the music: nudge its speed, and give up on it if it stands still.
        const off = clock - at; v.playbackRate = Math.abs(off) > .05 ? clamp(1 + off * .5, .9, 1.12) : 1; if (at !== seen) { seen = at; stuck = performance.now(); } else if (performance.now() - stuck > 3000 && !v.ended) return done();
        if (!hit && t >= -.05) { hit = true; box.classList.remove('shell'); beat?.stop(.12); box.classList.add('lit'); }
        if (!dark && (t >= HUSH || clock >= len + .4 || v.ended)) { dark = true; wake(); canvas.hidden = true; box.classList.remove('lit'); for (const a of spark.getAnimations()) a.cancel(); spark.animate([{ transform: 'scale(.9)' }, { transform: 'scale(.12)' }], { duration: 360, fill: 'forwards' }); }
        if (clock >= HIT + ARRIVE) return done();
        if (!dark) { const l = LINES.find(l => t >= l.at && t < l.till); caption(l?.text); place(at); } else { caption(''); for (const d of names) d.style.opacity = '0'; }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  function voyage(market) {
    beat?.stop(.12); caption(''); sound.play('voyage', { dips: LINES.slice(1).map(l => [LEAD + l.at, l.say[1] - 1.6]) }); spark.animate([{ transform: 'scale(1)' }, { transform: 'scale(2.1)', offset: .3 }, { transform: 'scale(.04)' }], { duration: LEAD * 1000, easing: 'ease-in', fill: 'forwards' });
    for (const l of LINES.slice(1)) sound.play('welcome', { on: LEAD + l.at, from: l.say[0], len: l.say[1], gain: 1.7 });
    const start = performance.now() + LEAD * 1000, names = film.suns.map((s, i) => { const m = [...market.top].slice(0, 10).reverse()[i], d = document.createElement('div'); for (const [c, v] of [['r', market.top.indexOf(m) + 1], ['t', m.t], ['c', m.c]]) { const e = document.createElement(c === 't' ? 'b' : 'span'); e.className = c; e.textContent = v; d.append(e); } q('.names').append(d); return d; });
    if (names.length) names.at(-1).className = 'first'; const p = film.eye.position.clone(); let shot = -1;
    return new Promise(done => {
      const frame = () => {
        if (skipped) return done(); if (film.lost) { sound.fade(1.5); return done(); } const t = (performance.now() - start) / 1000; if (t >= ARRIVE) return done(); requestAnimationFrame(frame); if (t < 0) return;
        const s = t < 6 ? 0 : t < 12 ? 1 : t < 18 ? 2 : t < HUSH ? 3 : 4;
        if (s !== shot) { shot = s; if (s === 0) { canvas.hidden = false; box.classList.add('lit'); blink(1, 1700); } else if (s < 4) blink(.4, 420); else { wake(); canvas.hidden = true; box.classList.remove('lit'); for (const a of spark.getAnimations()) a.cancel(); spark.animate([{ transform: 'scale(.9)' }, { transform: 'scale(.12)' }], { duration: 360, fill: 'forwards' }); } }
        if (s === 4) return; film.draw(t); const l = LINES.find(l => t >= l.at && t < l.till); caption(l?.text);
        names.forEach((d, i) => { const o = film.suns[i].o.position, n = film.eye.position.distanceTo(o); p.copy(o).project(film.eye); const see = s === 2 && p.z < 1 ? soft(1.1, 2.3, n) * (1 - soft(i === names.length - 1 ? 5.4 : 4.6, i === names.length - 1 ? 7 : 6.4, n)) : 0; if (see || d.style.opacity !== '0') d.style.opacity = see ? see.toFixed(2) : '0'; if (see) d.style.transform = `translate(${((p.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - p.y) / 2 * innerHeight).toFixed(1)}px) scale(${clamp(3.2 / n, .6, 1.1).toFixed(3)})`; });
      };
      requestAnimationFrame(frame);
    });
  }
}
