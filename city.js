// The market in deep space: one glass prism per stock, one platform per sector.
// Height is the price change on a log scale; stocks that fell hang below their platform.
// The same prisms can also stand as one ranked peak, on a globe, or as a spiral galaxy.
let T;
try { T = await import('./three.module.min.js'); }
catch { T = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'); }

const FOV = 32, TALL = 13, GLOBE = 9.2, GLOBE_Y = 4, FIT = { city: 1, peak: .8, globe: .74, galaxy: .98, head: .55 }, HEAD = 6.6, HEAD_Y = 8.9;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

/** Cells of a honeycomb, from the middle outwards. */
function honeycomb(n) {
  const out = [[0, 0]], dirs = [[-1, 1], [-1, 0], [0, -1], [1, -1], [1, 0], [0, 1]];
  for (let k = 1; out.length < n; k++) { let q = k, r = 0; for (const [a, b] of dirs) for (let i = 0; i < k; i++) { out.push([q + r / 2, r * .866]); q += a; r += b; } }
  return out.slice(0, n);
}

// Shared shader pieces. All colours here are display values; nothing is lit by scene lights.
const FOG = `uniform float fogA, fogB; varying float vDepth; float clear(){ return 1.-smoothstep(fogA, fogB, vDepth); }`;
const LOOK = `vec3 spectrum(float t){ return .5+.5*cos(6.2832*(t+vec3(.02,.36,.68))); }
  float studio(vec3 r){ float a = smoothstep(.55,.62,r.y)*smoothstep(.92,.80,r.y), b = smoothstep(.10,.0,abs(r.y-.12+.25*r.x)); return a*.9+b*.55; }`;

export function createCity(host, stocks, on) {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, small = innerWidth < 700;
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000);
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Glass towers in space, one for each S&P 500 stock, grouped by sector. Taller towers gained more. The list shows the top 10.');
  host.prepend(canvas);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(FOV, 1, 1, 500);
  const time = { value: 0 }, mixCity = { value: 1 }, mixGlobe = { value: 0 }, mixHead = { value: 0 }, stuck = { value: 0 }, ripple = { value: new T.Vector4(0, 0, 0, -99) };
  const fog = { fogA: { value: 60 }, fogB: { value: 150 } }, mood = { value: 0 }, warp = { value: calm ? 0 : 1 };
  const shader = (o, uniforms, vertexShader, fragmentShader) => new T.ShaderMaterial({ ...o, uniforms, vertexShader, fragmentShader });
  const glow = { transparent: true, depthWrite: false, blending: T.AdditiveBlending };

  // Platforms, packed in rows with the largest sectors at the back.
  const sectors = Object.entries(stocks.reduce((o, s) => ((o[s.s] ??= []).push(s), o), {})).map(([name, list]) => {
    let k = 0; while (1 + 3 * k * (k + 1) < list.length) k++; return { name, list, k, side: 2 * k + 1 };
  }).sort((a, b) => b.list.length - a.list.length);
  const GAP = 3, lines = []; let line = [], width = 0;
  for (const s of sectors) { if (line.length && width + s.side > 42) { lines.push(line); line = []; width = 0; } line.push(s); width += s.side + GAP; }
  lines.push(line);
  let z = -lines.reduce((a, l) => a + Math.max(...l.map(s => s.side)) * .9 + GAP, -GAP) / 2;
  for (const l of lines) {
    const w = l.reduce((a, s) => a + s.side + GAP, -GAP), d = Math.max(...l.map(s => s.side)) * .9; let x = -w / 2;
    for (const s of l) { s.x = x + s.side / 2; s.z = z + d / 2; x += s.side + GAP; }
    z += d + GAP;
  }

  // Space: a slow aurora, stars that stretch when the view jumps, and streaks when the market is falling hard.
  const dome = new T.Mesh(new T.SphereGeometry(240, 32, 24), shader({ side: T.BackSide, depthWrite: false }, { time, mood },
    `varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    `varying vec3 d; uniform float time, mood; void main(){ float t = time*.02;
      float a = sin(d.x*3.1+t+sin(d.y*4.+d.z*2.-t*1.7))*sin(d.z*2.7-t+sin(d.x*3.+t)), b = sin(d.y*5.+d.x*4.+t*2.+a*2.);
      float veil = smoothstep(-.2,1.,a)*(.5+.5*b)*smoothstep(-.7,.25,d.y+.25);
      vec3 cool = mix(vec3(.02,.09,.15), vec3(.12,.05,.22), .5+.5*b), hot = mix(vec3(.24,.02,.05), vec3(.16,.04,.02), .5+.5*b);
      gl_FragColor = vec4(vec3(.004,.006,.012) + mix(cool, hot, mood)*veil*1.7, 1.); }`));
  dome.renderOrder = -5; dome.frustumCulled = false; scene.add(dome);
  const S = small ? 700 : 1300, sp = new Float32Array(S * 3), se = new Float32Array(S * 6), ends = new Float32Array(S * 2);
  for (let i = 0; i < S; i++) { const y = Math.random() * 2 - 1, a = Math.random() * 6.2832, r = 90 + Math.random() * 120, q = Math.sqrt(1 - y * y), p = [q * Math.cos(a) * r, y * r, q * Math.sin(a) * r]; sp.set(p, i * 3); se.set([...p, ...p], i * 6); ends[i * 2 + 1] = 1; }
  const stars = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(sp, 3)), shader(glow, { time },
    `uniform float time; varying float a; void main(){ float h = fract(sin(dot(position.xy, vec2(12.99,78.23)))*43758.5); a = .35+.65*h*(.7+.3*sin(time*1.5+h*40.)); gl_PointSize = 1.2+2.*h*h; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    `varying float a; void main(){ gl_FragColor = vec4(vec3(.75,.88,1.)*a, 1.); }`));
  const streaks = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(se, 3)).setAttribute('tail', new T.BufferAttribute(ends, 1)), shader(glow, { warp },
    `attribute float tail; uniform float warp; varying float a; void main(){ a = (1.-tail)*warp; vec4 m = modelViewMatrix*vec4(position,1.); m.z -= tail*warp*70.; gl_Position = projectionMatrix*m; }`,
    `varying float a; void main(){ gl_FragColor = vec4(vec3(.6,.85,1.)*a, 1.); }`));
  for (const m of [stars, streaks]) { m.frustumCulled = false; scene.add(m); }
  const R = 160, rp = new Float32Array(R * 6), rt = new Float32Array(R * 2);
  for (let i = 0; i < R; i++) { const p = [(Math.random() - .5) * 90, Math.random() * 60, (Math.random() - .5) * 90]; rp.set([...p, ...p], i * 6); rt[i * 2 + 1] = 1; }
  const wet = { value: 0 }, storm = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(rp, 3)).setAttribute('tail', new T.BufferAttribute(rt, 1)), shader(glow, { time, wet },
    `attribute float tail; uniform float time; varying float a; void main(){ a = 1.-tail; vec3 p = position; float y = mod(p.y-time*34., 60.); p.y = y-22.+tail*3.2; p.x += (y-30.)*.35+tail*1.1; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    `uniform float wet; varying float a; void main(){ gl_FragColor = vec4(vec3(1.,.28,.32)*a*wet, 1.); }`));
  storm.frustumCulled = false; scene.add(storm);

  // A radar floor.
  const floor = new T.Mesh(new T.CircleGeometry(70, 96).rotateX(-Math.PI / 2), shader({ ...glow, side: T.DoubleSide }, { time, away: mixGlobe, mood },
    `varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    `varying vec2 p; uniform float time, away, mood; void main(){ float r = length(p), a = atan(p.y,p.x), w = fwidth(r);
      float ring = 1.-smoothstep(0., w*1.3, abs(fract(r/6.+.5)-.5)*6.), spokes = (1.-smoothstep(0., fwidth(a)*1.4, abs(fract(a*1.90986+.5)-.5)/1.90986))*step(3.,r);
      float ticks = step(.82, fract(r/6.))*(1.-smoothstep(0., .012, abs(fract(a*11.459+.5)-.5)/11.459));
      float sweep = pow(fract((a+time*.35)/6.2832), 7.)*.16; float fade = exp(-r*r/900.)*(1.-away);
      gl_FragColor = vec4(mix(vec3(.30,.75,.95), vec3(1.,.35,.35), mood)*(ring*.26+spokes*.10+ticks*.35+sweep)*fade, 1.); }`));
  floor.position.y = -.12; floor.renderOrder = 1; scene.add(floor);

  // Hexagonal platforms.
  const disc = new T.CircleGeometry(1, 6).rotateX(-Math.PI / 2);
  const pads = new T.InstancedMesh(disc, shader({ transparent: true, depthWrite: false, side: T.DoubleSide }, { ...fog, here: mixCity },
    `varying vec2 p; varying float R, vDepth; void main(){ R = length(instanceMatrix[0].xyz); p = position.xz*R; vec4 m = modelViewMatrix*instanceMatrix*vec4(position,1.); vDepth = -m.z; gl_Position = projectionMatrix*m; }`,
    `varying vec2 p; varying float R; uniform float here; ${FOG} void main(){ vec2 q = abs(p); float d = R*.866-max(q.y, dot(q, vec2(.866,.5))), w = fwidth(d);
      float a = atan(p.y,p.x), corner = smoothstep(.80,.88, abs(cos(a*3.))); 
      float edge = 1.-smoothstep(.0, w*1.4, abs(d-.05)), inner = (1.-smoothstep(.0,w*1.4,abs(d-.28)))*corner;
      gl_FragColor = vec4(vec3(.05,.11,.17)+vec3(.55,.92,1.)*(edge*.9+inner), (.42+edge*.5+inner*.6)*here*clear()); }`), sectors.length);
  const mat = new T.Matrix4(); sectors.forEach((s, i) => { const r = s.k + 1.25; pads.setMatrixAt(i, mat.makeScale(r, 1, r).setPosition(s.x, -.02, s.z)); });
  pads.frustumCulled = false; pads.renderOrder = 2; scene.add(pads);

  // Platform names, turned to the side that faces the viewer.
  const drawName = s => {
    const words = s.name.split(' '), text = words.length > 1 ? [words.slice(0, -1).join(' '), words.at(-1)] : words;
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
    let size = 46; const font = () => g.font = `400 ${size}px Michroma, "Saira", sans-serif`; font();
    while (Math.max(...text.map(t => g.measureText(t).width)) > 500) { size -= 2; font(); }
    g.fillStyle = '#e4f8ff'; g.textAlign = 'center'; g.textBaseline = 'top'; text.forEach((t, i) => g.fillText(t, 256, 4 + i * size * 1.25));
    const tex = new T.CanvasTexture(c); tex.anisotropy = 8; return tex;
  };
  const names = sectors.map(s => { const w = Math.max(s.side + .6, 7.4), map = { value: drawName(s) };
    const m = new T.Mesh(new T.PlaneGeometry(w, w / 4).rotateX(-Math.PI / 2), shader(glow, { map, here: mixCity }, `varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`, `uniform sampler2D map; uniform float here; varying vec2 u; void main(){ vec4 t = texture2D(map,u); gl_FragColor = vec4(t.rgb*t.a*1.05*here, 1.); }`));
    m.renderOrder = 3; m.userData = { s, h: w / 4, map }; scene.add(m); return m; });
  document.fonts?.load('400 46px Michroma').then(() => names.forEach(m => { const { map, s } = m.userData; map.value.dispose(); map.value = drawName(s); })).catch(() => {});

  // The prisms.
  const N = stocks.length, unit = new T.LatheGeometry([[.5, 0], [.5, .94], [.43, 1], [0, 1]].map(([x, y]) => new T.Vector2(x, y)), 6).toNonIndexed(); unit.computeVertexNormals();
  const geo = new T.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'uv']) geo.setAttribute(k, unit.attributes[k]); geo.instanceCount = N;
  const attr = (name, size) => { const a = new T.InstancedBufferAttribute(new Float32Array(N * size), size); a.setUsage(T.DynamicDrawUsage); geo.setAttribute(name, a); return a; };
  const aBase = attr('aBase', 3), aUp = attr('aUp', 3), aLit = attr('aLit', 3), aH = attr('aH', 1);
  const towers = new T.Mesh(geo, shader({ side: T.DoubleSide }, { ...fog, time, globe: stuck, head: mixHead, ripple },
    `attribute vec3 aBase, aUp, aLit; attribute float aH; uniform float time, globe, head; uniform vec4 ripple;
     varying vec3 vLit, vN, vV; varying vec2 vF; varying float vH, vA, vY, vSeed, vHop, vCap, vDepth;
     vec3 turn(vec3 v, vec3 up){ vec3 k = vec3(up.z, 0., -up.x); return v*up.y + cross(k, v) + k*dot(k, v)/max(1.+up.y, .001); }
     void main(){
       float gone = max(time-ripple.w, 0.), far = distance(aBase, ripple.xyz)-gone*19.; vHop = exp(-far*far/6.)*exp(-gone*1.2);
       float low = aH < 0. ? mix(aH, 0., globe) : 0., high = (aH < 0. ? .10 : max(aH, .10))+vHop*1.6, tall = high-low, fit = min(tall, 1.); vec3 q = position;
       q.xz *= (.86+.14*aLit.y)*(1.-.5*head); q.y = low+(q.y > .5 ? tall-(1.-q.y)*fit : 0.);
       vec3 up = normalize(aUp), w = aBase+turn(q, up)-up*.75*head; vLit = aLit; vN = turn(normal, up); vF = vec2(uv.x*6., position.y); vH = aH; vA = tall; vY = q.y-low; vCap = step(.99, position.y)*step(.9, normal.y);
       vSeed = fract(sin(dot(aBase.xz+aUp.xz, vec2(12.99,78.23)))*43758.5); vV = cameraPosition-(modelMatrix*vec4(w,1.)).xyz; vec4 m = modelViewMatrix*vec4(w,1.); vDepth = -m.z; gl_Position = projectionMatrix*m; }`,
    `varying vec3 vLit, vN, vV; varying vec2 vF; varying float vH, vA, vY, vSeed, vHop, vCap; uniform float time; ${FOG} ${LOOK}
     void main(){
       vec3 n = normalize(vN), v = normalize(vV); if (dot(n,v) < 0.) n = -n; float ndv = dot(n,v), rim = pow(1.-ndv, 2.6), env = studio(reflect(-v, n));
       float up = step(0., vH), t = clamp(vY/vA, 0., 1.); if (up < .5) t = 1.-t; float f = fract(vF.x), side = 1.-smoothstep(.5,.9,abs(n.y));
       float e = min(f, 1.-f)*.5, w = max(fwidth(vF.x)*.5, 1e-4), edge = (1.-smoothstep(.0, w*1.6, e-.004))*(1.-vCap);
       float lip = (1.-smoothstep(.05,.05+fwidth(vY)*1.5, vA-vY))*side;
       vec3 film = spectrum(ndv*.85+vY*.045+vSeed*.12+time*.03), ice = vec3(.50,.86,1.), ember = vec3(1.,.22,.34), tone = mix(ember, ice, up);
       vec3 c = vec3(.012,.02,.03) + tone*env*.20 + mix(ember*.6, film, up*.75)*rim*.55 + tone*edge*(.10+.55*t) + tone*lip*.55 + tone*vCap*(.16+.22*film)*(up*.8+.2);
       c += tone*exp(-pow((f-.5)*7.,2.))*t*t*.16*side;
       float bit = smoothstep(.86,.9,fract(vY*.9-time*(.35+vSeed*.5)+vSeed*7.))*exp(-pow((f-.5)*11.,2.))*side; c += tone*bit*.7*up;
       // Rows of windows, some lit; they fade out before they get too small to draw cleanly.
       vec2 pq = vec2(vF.x*4., vY*2.4), pg = abs(fract(pq)-.5), pw = fwidth(pq); float far2 = 1.-smoothstep(.22,.6,max(pw.x,pw.y));
       float pane = (1.-smoothstep(.36-pw.x,.36+pw.x,pg.x))*(1.-smoothstep(.30-pw.y,.30+pw.y,pg.y))*side*far2*step(.25,vA-vY), on = step(.52, fract(sin(dot(floor(pq)+vSeed*37., vec2(12.99,78.23)))*43758.5));
       c += tone*pane*(.05+.34*on)*(.55+.45*up);
       vec3 hero = film*(.22+.75*t) + vec3(1.)*env*.55 + film*rim*.8 + vec3(1.)*(edge*.75+lip*.9) + (film*.5+.5)*vCap*1.1 + film*bit*1.6;
       hero *= 1.-.45*side*far2*(1.-pane); hero += vec3(1.)*pane*on*.35; c = mix(c, hero, vLit.x);
       vec3 star = vec3(.62,.72,.80)*(.35+.9*t) + vec3(1.)*(env*.5+edge*.9+lip+vCap*1.1+rim*.5+bit); float lift = (fract(time*.42)*1.5-.25-vY/max(vA,.1))*6.; star = star*.8+vec3(.45,.95,1.25)*exp(-lift*lift)*${calm ? '0.' : '1.9'}; c = mix(c, star, vLit.y);
       c *= 1.-.55*vLit.z*(1.-max(vLit.x*.7,vLit.y)); c += (film*.6+.4)*vHop*.8;
       gl_FragColor = vec4(c*clear(), 1.); }`));
  towers.frustumCulled = false; scene.add(towers);

  // The globe the prisms can stand on, with two orbits around it.
  const core = new T.Mesh(new T.SphereGeometry(GLOBE, 72, 48), shader({}, { ...fog, time, mood },
    `varying vec3 n, v, o; varying float vDepth; void main(){ o = normalize(position); n = normalize(normalMatrix*normal); vec4 m = modelViewMatrix*vec4(position,1.); v = normalize(-m.xyz); vDepth = -m.z; gl_Position = projectionMatrix*m; }`,
    `varying vec3 n, v, o; uniform float time, mood; ${FOG} void main(){ float rim = pow(1.-max(dot(n,v),0.), 2.4), lat = asin(clamp(o.y,-1.,1.))*5.73, lon = atan(o.x,o.z)*3.82;
      float g = 1.-min(min(abs(fract(lat+.5)-.5)/fwidth(lat), fwidth(lon) > .4 ? 1. : abs(fract(lon+.5)-.5)/fwidth(lon)), 1.), scan = exp(-pow((o.y-1.3*sin(time*.5))*9.,2.));
      vec3 k = mix(vec3(.35,.80,1.), vec3(1.,.35,.38), mood); gl_FragColor = vec4(vec3(.006,.012,.02)+k*(g*.30+rim*.75+scan*.22), 1.); }`));
  core.position.y = GLOBE_Y; scene.add(core);
  const orbits = [[17.5, .5, .2], [20, -.75, .9]].map(([r, x, z2]) => { const m = new T.Mesh(new T.RingGeometry(r - .035, r + .035, 200), shader({ ...glow, side: T.DoubleSide }, { time, here: mixGlobe },
    `varying float a; void main(){ a = atan(position.y,position.x); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    `varying float a; uniform float time, here; void main(){ float head = pow(fract((a+time*.6)/6.2832), 6.); gl_FragColor = vec4(vec3(.55,.9,1.)*(.22+head*1.6)*here, 1.); }`)); m.rotation.set(Math.PI / 2 + x, z2, 0); m.position.y = GLOBE_Y; scene.add(m); return m; });

  // The hologram head. Its shape is loaded the first time it is needed; every stock becomes one plate of its skin.
  const talk = { open: { value: 0 }, wide: { value: 0 }, blink: { value: 0 }, gaze: { value: new T.Vector2() } }; let skull = null, aura = null, seats = null, state = null, loading = null, nextBlink = 2;
  async function sculpt() {
    const { NU, NV, LOW, MAX, DATA, SEATS } = await import('./head.js'), raw = atob(DATA), rad = (u, j) => { const k = (j * NU + u) * 2; return (raw.charCodeAt(k) + raw.charCodeAt(k + 1) * 256) / 65535 * MAX; };
    const C = NU * 2 - 1, pos = new Float32Array(C * NV * 3), idx = [];
    for (let j = 0; j < NV; j++) for (let i = 0; i < C; i++) {
      const s = i - (NU - 1), u = Math.abs(s) / (NU - 1), a = Math.PI * (.42 * u + .58 * u * u) * Math.sign(s), b = LOW + (Math.PI / 2 - LOW) * j / (NV - 1), r = rad(Math.abs(s), j);
      pos.set([Math.cos(b) * Math.sin(a) * r, Math.sin(b) * r, Math.cos(b) * Math.cos(a) * r], (j * C + i) * 3);
      if (i < C - 1 && j < NV - 1) { const k = j * C + i; idx.push(k, k + 1, k + C, k + 1, k + C + 1, k + C); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const nor = g.attributes.normal.array;
    // One seat per stock, the best nearest the middle of the forehead. Each point of the skin belongs to its nearest seat.
    const at3 = []; for (let i = 0; i < N; i++) at3.push(i * 3 < SEATS.length ? [0, 1, 2].map(k => SEATS[i * 3 + k] / 1000) : [0, -.8, -.1]);
    at3.sort((p, r) => Math.hypot(p[0], p[1] - .56, p[2] - .55) - Math.hypot(r[0], r[1] - .56, r[2] - .55));
    const near = new Float32Array(C * NV * 4), cell = new Float32Array(C * NV * 2);
    for (let v = 0; v < C * NV; v++) {
      const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2]; let a = -1, b = -1, e = -1, f = -1, A = 9, B = 9, E = 9, F = 9;
      for (let i = 0; i < N; i++) { const s = at3[i], d = (s[0] - x) ** 2 + (s[1] - y) ** 2 + (s[2] - z) ** 2; if (d >= F) continue;
        if (d < A) { F = E; f = e; E = B; e = b; B = A; b = a; A = d; a = i; } else if (d < B) { F = E; f = e; E = B; e = b; B = d; b = i; } else if (d < E) { F = E; f = e; E = d; e = i; } else { F = d; f = i; } }
      near.set([a, b, e, f], v * 4); cell.set([v % C, Math.floor(v / C)], v * 2);
    }
    g.setAttribute('cell', new T.BufferAttribute(cell, 2));
    const table = (data, w, h) => { const t = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType); t.needsUpdate = true; return t; };
    state = table(new Float32Array(N * 4), N, 1);
    const spots = table(new Float32Array(at3.flatMap(p => [...p, 0])), N, 1), owner = table(near, C, NV);
    seats = at3.map(([x, y, z]) => { const l = Math.hypot(x, y * .8, z) || 1; return { x: x * HEAD, y: y * HEAD + HEAD_Y, z: z * HEAD, ux: x / l, uy: y * .8 / l, uz: z / l, who: 0 }; });
    skull = new T.Mesh(g, shader({ side: T.DoubleSide }, { ...fog, ...talk, time, mood, here: mixHead, owner: { value: owner }, spots: { value: spots }, state: { value: state }, focus: { value: 0 } },
      `attribute vec2 cell; varying vec3 vR, vN, vV; varying vec2 vG; varying float vDepth;
       void main(){ vR = position; vG = cell; vN = normalMatrix*normal; vec4 q = modelViewMatrix*vec4(position,1.); vV = -q.xyz; vDepth = -q.z; gl_Position = projectionMatrix*q; }`,
      `uniform float open, wide, time, mood, here, blink, focus; uniform vec2 gaze; uniform highp sampler2D owner, spots, state; varying vec3 vR, vN, vV; varying vec2 vG; ${FOG} ${LOOK}
       float pill(vec2 p, vec2 b, float r){ vec2 q = abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
       void main(){
         // Which stock this point belongs to, and how far it is from the edge of that stock's plate. Corners are rounded.
         vec4 id = texelFetch(owner, ivec2(vG+.5), 0); vec3 s[4]; float best = 9.; int w = 0;
         for (int i = 0; i < 4; i++) { s[i] = texelFetch(spots, ivec2(int(id[i]+.5),0), 0).xyz; float d = distance(s[i], vR); if (d < best) { best = d; w = i; } }
         float sum = 0.; for (int i = 0; i < 4; i++) if (i != w) sum += exp(-dot(vR-(s[w]+s[i])*.5, normalize(s[w]-s[i]))/.005);
         float edge = -.005*log(sum), me = id[w]; vec4 st = texelFetch(state, ivec2(int(me+.5),0), 0); float seed = fract(sin(me*12.99)*43758.5);
         // The head fades in as one shape, from the chin up, while the plates light up on it.
         vec2 mid = vR.xy-vec2(0.,-.13); float pane0 = (1.-step(.0,pill(mid, vec2(.50,.37), .34)))*step(.2,vR.z), born = clamp((here-.35)*3.-.7*smoothstep(-.9,1.,pane0 > .5 ? -.13 : vR.y)-.22*seed*(1.-pane0), 0., 1.); if (born <= 0.) discard;
         float px = length(fwidth(vR)); vec3 n = normalize(vN), v = normalize(vV); if (dot(n,v) < 0.) n = -n;
         // The face is a calm, dark, rounded window; the eyes and the smile are drawn on it in light.
         float front = smoothstep(.10,.30,vR.z), win = pill(vR.xy-vec2(0.,-.13), vec2(.50,.37), .34), glass = (1.-smoothstep(-.012,.012,win))*front;
         float plate = smoothstep(.0025,.0025+px*1.5,edge), dome = smoothstep(.0,.05,edge);
         float ndv = max(dot(n,v),0.), rim = pow(1.-ndv,2.2), env = studio(reflect(-v,n));
         vec3 cool = mix(vec3(.36,.84,1.), vec3(.66,.66,1.), mood), film = mix(vec3(1.,.70,.28), vec3(1.,.46,.72), .5+.5*sin(time*.5+seed*5.));
         vec3 tone = st.x < 0. ? mix(vec3(.30,.42,.86), vec3(.56,.40,.98), clamp(-st.x*1.6,0.,1.)) : mix(vec3(.20,.62,.88), vec3(.50,.96,1.), clamp(st.x*1.5,0.,1.));
         float key = max(dot(n, normalize(vec3(-.45,.6,.66))),0.);
         vec3 c = tone*(.27+.58*key*key)*(1.06-.12*dome)*(.94+.06*seed)*(.95+.05*sin(vR.y*150.-time*3.)) + cool*rim*.95 + vec3(1.)*env*.05;
         c += tone*.10*smoothstep(.6,1.,sin(time*(.5+.5*seed)+seed*40.));
         c = mix(c, film*(.62+.50*key), st.y);
         c *= 1.-.45*focus*(1.-st.z); c = mix(c, vec3(.86,.96,1.)*(.60+.5*key+rim*.4), st.z);
         vec3 under = tone*(.13+.22*key*key)+cool*rim*.6; c = mix(under, c, plate);
         // Talking sends a soft light outwards from the smile.
         float m = distance(vR.xy, vec2(0.,-.33)); c += cool*open*exp(-m*2.2)*.16*plate;
         vec3 pane = vec3(.012,.030,.055)+cool*(.035*plate*dome+.16*rim)+tone*.03*plate+vec3(1.)*env*.03; c = mix(c, pane, glass*(1.-.75*st.z)*(1.-.75*st.y));
         c += cool*front*exp(-abs(win)*150.)*.5;
         // Eyes: tall and round, and they close into two happy arcs.
         vec2 e = vec2(abs(vR.x)-.215, vR.y+.045)-vec2(sign(vR.x)*gaze.x, gaze.y)*1.4; float soft = px*.8+.002, shut = smoothstep(.0,1.,blink);
         float tall = mix(.108,.016,shut), bend = shut*(.030-3.2*e.x*e.x), eye = pill(e-vec2(0.,bend-.012*shut), vec2(.071,tall), min(.071,tall));
         float lit = 1.-smoothstep(-soft,soft,eye); vec3 ink = mix(cool, vec3(1.), .55);
         c += cool*front*(exp(-max(eye,0.)*20.)*.26)*(1.-lit); c = mix(c, ink*(1.02+.10*e.y/.118), lit*front);
         // Mouth: a smile that opens into a rounded shape with each word.
         vec2 q = vR.xy-vec2(0.,-.325); float half_ = .150+.022*wide-.030*open, u = clamp(q.x/half_,-1.,1.), curve = (.050-.044*open)*u*u-.022+.020*open;
         float gape = (.011+.066*open*pow(max(1.-u*u,0.),.42)), top = curve+.011, low = curve-gape*1.15;
         float lipsIn = max(max(q.y-top, low-q.y)*.92, abs(q.x)-half_), smile = max(lipsIn, -9.);
         float line = length(vec2(q.x-clamp(q.x,-half_,half_), q.y-curve))-.0125*(1.-.35*open); smile = min(smile, line);
         float on = 1.-smoothstep(-soft,soft,smile); c += cool*front*exp(-max(smile,0.)*24.)*.22*(1.-on); c = mix(c, ink*.98, on*front);
         // Two soft cheeks.
         c += mix(vec3(.55,.45,1.), cool, .25)*front*exp(-dot((vec2(abs(vR.x)-.335,vR.y+.235))/vec2(.075,.045), (vec2(abs(vR.x)-.335,vR.y+.235))/vec2(.075,.045)))*.22;
         gl_FragColor = vec4(c*clear()*born, 1.); }`));
    skull.scale.setScalar(HEAD); skull.position.y = HEAD_Y; skull.visible = false; scene.add(skull);

    // Around it: a dial of light behind the head, two orbits, and sparks rising off the plates.
    aura = new T.Group(); aura.position.y = HEAD_Y; aura.scale.setScalar(HEAD); scene.add(aura);
    const ring = (r, w, bars, speed, bright, set) => { const m = new T.Mesh(new T.RingGeometry(r - w, r + w, 180, 1), shader({ ...glow, side: T.DoubleSide }, { time, here: mixHead, open: talk.open, mood, k: { value: new T.Vector4(r, w, bars, speed) }, bright: { value: bright } },
      `varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      `varying vec2 p; uniform vec4 k; uniform float time, here, bright, open, mood; void main(){ float a = atan(p.y,p.x)/6.2832+.5, x = (length(p)-k.x)/k.y, t = a*k.z, on;
        a = fract(a+time*k.w); t = fract(a*k.z); if (k.y > .02) { float seg = step(.12,t)*step(.25,fract(sin(floor(a*k.z)*91.7)*437.5)), lvl = fract(sin(floor(a*k.z)*17.3)*937.1); on = seg*step(x*.5+.5, .25+.75*lvl*(.35+open*.9)); } else on = step(.06,t)*(.55+.45*step(.7,fract(a*5.)));
        gl_FragColor = vec4(mix(vec3(.38,.85,1.), vec3(.66,.62,1.), mood)*on*bright*smoothstep(.5,1.,here), 1.); }`)); set(m); aura.add(m); return m; };
    ring(1.36, .05, 96, .012, .42, m => m.position.set(0, .05, -.62)); ring(1.47, .006, 24, -.02, .8, m => m.position.set(0, .05, -.62)); ring(1.22, .004, 60, .03, .5, m => m.position.set(0, .05, -.62));
    ring(1.24, .007, 12, .05, .85, m => { m.rotation.set(Math.PI / 2 + .20, .10, 0); m.position.y = .62; }); ring(1.02, .008, 36, -.04, .8, m => { m.rotation.x = Math.PI / 2; m.position.y = -1.02; });
    const K = small ? 700 : 1300, from = new Float32Array(K * 3), out = new Float32Array(K * 3);
    for (let i = 0; i < K; i++) { const k = Math.floor(Math.random() * C * NV) * 3; for (let j = 0; j < 3; j++) { from[i * 3 + j] = pos[k + j]; out[i * 3 + j] = pos[k + j] * .28 + (Math.random() - .5) * .25 + (j === 1 ? .22 : 0); } }
    const sparks = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(from, 3)).setAttribute('away', new T.BufferAttribute(out, 3)), shader(glow, { time, here: mixHead, open: talk.open, mood },
      `attribute vec3 away; uniform float time, here, open; varying float a; void main(){ float h = fract(sin(dot(position.xy,vec2(12.99,78.23)))*43758.5), t = fract(h+time*(.08+.10*h)); a = smoothstep(0.,.12,t)*(1.-t)*(.35+.65*h)*here*step(-1.1,position.y); vec4 m = modelViewMatrix*vec4(position*1.01+away*t*(1.+open*.5),1.); gl_PointSize = (1.6+2.6*h*h)*clamp(60./-m.z,.7,2.4); gl_Position = projectionMatrix*m; }`,
      `uniform float mood; varying float a; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(mix(vec3(.5,.9,1.), vec3(.72,.68,1.), mood)*a*smoothstep(.5,.1,d), 1.); }`));
    sparks.frustumCulled = false; aura.add(sparks);
  }

  // Markers over the top 10 and the selected prism: a thin beam and a turning ring.
  const M = 11, tint = new T.InstancedBufferAttribute(new Float32Array(M * 3), 3);
  const beamGeo = new T.CylinderGeometry(.5, .5, 1, 8, 1, true).translate(0, .5, 0), ringGeo = new T.RingGeometry(.84, .92, 6).rotateX(-Math.PI / 2);
  beamGeo.setAttribute('tint', tint); ringGeo.setAttribute('tint', tint);
  const mark = frag => shader({ ...glow, side: T.DoubleSide }, { time }, `attribute vec3 tint; varying vec3 k, q; void main(){ k = tint; q = position; gl_Position = projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`, `uniform float time; varying vec3 k, q; void main(){ ${frag} }`);
  const beams = new T.InstancedMesh(beamGeo, mark('float w = (fract(time*.42)*1.6-.3-q.y)*7., a = pow(1.-q.y,1.8)*(.55+.25*sin(q.y*40.-time*9.))+(1.-q.y)*exp(-w*w)*' + (calm ? '0.' : '.7') + '; gl_FragColor = vec4(k*a,1.);'), M);
  const rings = new T.InstancedMesh(ringGeo, mark('gl_FragColor = vec4(k,1.);'), M);
  for (const m of [beams, rings]) { m.frustumCulled = false; m.renderOrder = 4; scene.add(m); }

  // A probe with a light trail. Tapping it picks a random stock.
  const plane = new T.Mesh(new T.OctahedronGeometry(.55), shader({}, {}, `varying vec3 n; void main(){ n = normalMatrix*normal; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`, `varying vec3 n; void main(){ gl_FragColor = vec4(vec3(.8,.95,1.)*(.7+.6*abs(normalize(n).y)), 1.); }`)); scene.add(plane);
  const L = 46, tp = new Float32Array(L * 3), ta = new Float32Array(L).map((_, i) => 1 - i / L), trail = new T.Line(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(tp, 3)).setAttribute('a', new T.BufferAttribute(ta, 1)), shader(glow, {}, `attribute float a; varying float f; void main(){ f = a; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`, `varying float f; void main(){ gl_FragColor = vec4(vec3(.5,.9,1.)*f*f, 1.); }`));
  trail.frustumCulled = false; scene.add(trail);
  const path = (t, o) => o.set(Math.sin(t) * 21, 13 + Math.sin(t * 2.3) * 3.5, Math.cos(t) * 21);

  // Light bloom: bright areas are blurred at low resolution and added back, with slight colour split at the edges.
  const half = { type: T.HalfFloatType, depthBuffer: false }, full = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: small ? 2 : 4 }), t1 = new T.WebGLRenderTarget(4, 4, half), t2 = new T.WebGLRenderTarget(4, 4, half), t3 = new T.WebGLRenderTarget(4, 4, half), t4 = new T.WebGLRenderTarget(4, 4, half);
  const quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), quadScene = new T.Scene(); quadScene.add(quad); quad.frustumCulled = false;
  const post = (u, f) => shader({ depthTest: false, depthWrite: false }, u, `varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }`, `varying vec2 u; ${f}`);
  const pick = post({ a: { value: null } }, `uniform sampler2D a; void main(){ vec3 c = texture2D(a,u).rgb; float l = max(c.r,max(c.g,c.b)); gl_FragColor = vec4(min(c, 3.)*smoothstep(.45,1.1,l), 1.); }`);
  const blur = post({ a: { value: null }, d: { value: new T.Vector2() } }, `uniform sampler2D a; uniform vec2 d; void main(){ vec3 c = texture2D(a,u).rgb*.227; c += (texture2D(a,u+d*1.385).rgb+texture2D(a,u-d*1.385).rgb)*.316; c += (texture2D(a,u+d*3.231).rgb+texture2D(a,u-d*3.231).rgb)*.0703; gl_FragColor = vec4(c, 1.); }`);
  const join = post({ a: { value: null }, b: { value: null }, c: { value: null }, split: { value: 0 }, edge: { value: small ? .002 : .006 }, time }, `uniform sampler2D a, b, c; uniform float split, time, edge; void main(){ vec2 k = (u-.5)*dot(u-.5,u-.5)*(edge+split*.07);
    vec3 s = vec3(texture2D(a,u+k).r, texture2D(a,u).g, texture2D(a,u-k).b); s += texture2D(b,u).rgb*.75 + texture2D(c,u).rgb*.95; s = 1.-exp(-s*1.28); s *= 1.-dot(u-.5,u-.5)*.55;
    s += (fract(sin(dot(u*vec2(913.1,717.7)+fract(time), vec2(12.99,78.23)))*43758.5)-.5)*.018; gl_FragColor = vec4(s, 1.); }`);
  const pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(quadScene, quadCam); };
  // Without the glow, the scene still goes through the same target and the same last pass. Drawing it straight to the screen would
  // make every shader compile again in one frame, and a phone stands still for that.
  const dark = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); dark.needsUpdate = true;
  function draw() {
    if (!LEVEL[level].bloom) { renderer.setRenderTarget(full); renderer.render(scene, camera); join.uniforms.a.value = full.texture; join.uniforms.b.value = join.uniforms.c.value = dark; join.uniforms.split.value = 0; pass(join, null); return; }
    renderer.setRenderTarget(full); renderer.render(scene, camera);
    pick.uniforms.a.value = full.texture; pass(pick, t1);
    const soften = (a, b, n) => { for (let i = 0; i < n; i++) { blur.uniforms.a.value = a.texture; blur.uniforms.d.value.set((1 + i) / a.width, 0); pass(blur, b); blur.uniforms.a.value = b.texture; blur.uniforms.d.value.set(0, (1 + i) / a.height); pass(blur, a); } };
    soften(t1, t2, 2); pick.uniforms.a.value = t1.texture; blur.uniforms.a.value = t1.texture; blur.uniforms.d.value.set(0, 0); pass(blur, t3); soften(t3, t4, 3);
    Object.assign(join.uniforms.a, { value: full.texture }); join.uniforms.b.value = t1.texture; join.uniforms.c.value = t3.texture; join.uniforms.split.value = warp.value; pass(join, null);
  }
  let dull = 0, rough = 0;

  // State: every tower eases towards its goal.
  const blank = () => ({ x: 0, y: 0, z: 0, ux: 0, uy: 1, uz: 0, h: 0, top: 0, sel: 0 }), AX = ['x', 'y', 'z', 'ux', 'uy', 'uz'];
  const now = stocks.map(blank), goal = stocks.map(blank);
  const index = new Map(stocks.map((s, i) => [s, i])), home = new Map(sectors.flatMap(d => d.list.map(s => [s, d])));
  let top = new Set(), order = [], sel = -1, hover = -1, scale = 1, live = false, born = false, clock = 0, dim = 0, shape = 'city', rank = () => 0, last10 = () => 0, area = null;
  const cam = { th: .62, ph: .56, r: calm ? 90 : 230, x: 0, y: 2, z: 0 }, to = { th: .62, ph: .56, zoom: 1, x: 0, y: 2, z: 0 };
  let base = 60, W = 1, H = 1, shift = 0, touched = -1e9, drift = 0, spin = 0, free = false, since = -9;
  const off = { x: null, y: 0 }; // where the scene sits in the frame, as a share of its size; it glides when a panel over it grows

  function arrange() {
    const put = (s, x, y, z, ux = 0, uy = 1, uz = 0) => Object.assign(goal[index.get(s)], { x, y, z, ux, uy, uz }), by = (a, b) => rank(b) - rank(a);
    if (shape === 'peak') { const cells = honeycomb(N); [...stocks].sort(by).forEach((s, i) => put(s, cells[i][0], 0, cells[i][1])); }
    else if (shape === 'galaxy') [...stocks].sort(by).forEach((s, i) => {
      if (i < 19) { const c = honeycomb(19)[i]; put(s, c[0], 0, c[1]); return; }
      const j = i - 19, arm = j % 3, k = Math.floor(j / 3), row = Math.floor(k / 4), r = 3.6 + Math.sqrt(row) * 2.55, a = arm * 2.0944 + r * .27, o = (k % 4 - 1.5) * 1.12;
      const tx = Math.cos(a), tz = Math.sin(a), px = -tz, pz = tx; put(s, tx * r + px * o * .95 + tx * (k % 4) * .1, 0, tz * r + pz * o * .95);
    });
    else if (shape === 'head') [...stocks].sort((a, b) => (b === stocks[sel]) - (a === stocks[sel]) || by(a, b)).forEach((s, i) => { const p = seats[i]; p.who = index.get(s); put(s, p.x, p.y, p.z, p.ux, p.uy, p.uz); });
    else if (shape === 'globe') {
      let i = 0; for (const d of sectors) for (const s of [...d.list].sort(by)) {
        const y = 1 - 2 * (i + .5) / N, q = Math.sqrt(1 - y * y), a = i * 2.399963; i++;
        put(s, q * Math.sin(a) * GLOBE, y * GLOBE + GLOBE_Y, q * Math.cos(a) * GLOBE, q * Math.sin(a), y, q * Math.cos(a));
      }
    } else for (const d of sectors) { const cells = honeycomb(d.list.length); [...d.list].sort(by).forEach((s, i) => put(s, d.x + cells[i][0], 0, d.z + cells[i][1])); }
    if (!born) { born = true; now.forEach((n, i) => { for (const k of AX) n[k] = goal[i][k]; }); }
  }
  const heights = fn => { last10 = fn; const k = scale * (shape === 'globe' ? .62 : 1);
    stocks.forEach((s, i) => { const c = fn(s); goal[i].h = c == null ? 0 : clamp(Math.log1p(Math.max(c, -99) / 100) * k, -7, TALL * 1.25); }); };

  const v = new T.Vector3(), mats = new T.Matrix4(), yaw = new T.Quaternion(), quat = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), up = new T.Vector3(), size3 = new T.Vector3();
  const spot = (i, h) => { const n = now[i]; h *= 1 - .96 * mixHead.value; return v.set(n.x + n.ux * h, n.y + n.uy * h, n.z + n.uz * h); };
  function project(i, h) {
    const n = now[i]; spot(i, h); let on = true;
    if (stuck.value > .5) on = n.ux * (camera.position.x - v.x) + n.uy * (camera.position.y - v.y) + n.uz * (camera.position.z - v.z) > -h * .4;
    const d = v.distanceTo(camera.position); v.project(camera); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, on: on && v.z < 1, d };
  }

  // The tower under a pointer: nearest to the viewer among those whose body passes close by on screen.
  function at(e) {
    const r = canvas.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top, slack = e.pointerType === 'touch' ? 9 : 2;
    let best = -1, near = 1e9;
    now.forEach((n, i) => {
      const a = project(i, Math.min(n.h, 0) * (1 - stuck.value)), b = project(i, Math.max(n.h, .1)); if (!a.on && !b.on) return;
      const dx = b.x - a.x, dy = b.y - a.y, t = clamp(((X - a.x) * dx + (Y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      const off = Math.hypot(a.x + dx * t - X, a.y + dy * t - Y), wide = H / (2 * Math.tan(FOV / 2 * Math.PI / 180) * b.d) * (.5 + .45 * mixHead.value);
      if (off > wide + slack) return; const cost = b.d + Math.max(0, off - wide) * .6; if (cost < near) { near = cost; best = i; }
    });
    return best;
  }

  const overPlane = e => { const r = canvas.getBoundingClientRect(); v.copy(plane.position).project(camera); return v.z < 1 && Math.hypot((v.x + 1) / 2 * W - e.clientX + r.left, (1 - v.y) / 2 * H - e.clientY + r.top) < (e.pointerType === 'touch' ? 34 : 24); };

  let zoomed = 0;
  // Drag to turn, pinch or Ctrl+wheel to zoom, two fingers to turn and tilt at once; plain scrolling still moves the page.
  const fingers = new Map(); let moved = 0, spread = 0;
  canvas.style.touchAction = 'pan-y'; const lowest = () => shape === 'globe' ? -1.2 : shape === 'head' ? -.35 : .12;
  canvas.addEventListener('pointerdown', e => { fingers.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; spread = 0; spin = 0; if (fingers.size === 2) { const [p, q] = [...fingers.values()]; spread = Math.hypot(p[0] - q[0], p[1] - q[1]); } if (e.pointerType === 'mouse') canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    const f = fingers.get(e.pointerId);
    if (!f) { if (e.pointerType === 'mouse') { hover = at(e); canvas.style.cursor = hover < 0 && !overPlane(e) ? 'grab' : 'pointer'; on.hover(hover < 0 ? null : stocks[hover]); } return; }
    const dx = e.clientX - f[0], dy = e.clientY - f[1]; moved += Math.abs(dx) + Math.abs(dy); f[0] = e.clientX; f[1] = e.clientY;
    if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (spread) to.zoom = clamp(to.zoom * spread / d, .35, 1.3); spread = d; to.ph = clamp(to.ph + dy * .0035, lowest(), 1.4); to.th -= dx * .00325; if (moved > 5) on.touch(); }
    else if (moved > 5) {
      // On the page, up and down belongs to scrolling; only sideways movement turns the scene.
      const page = !free && e.pointerType === 'touch';
      to.th -= dx * .0065; spin = spin * .6 - dx * .0065 * .4 * 60; if (!page) to.ph = clamp(to.ph + dy * .005, lowest(), 1.4); on.hover(null); on.touch(); }
    touched = performance.now();
  });
  // Two fingers belong to the scene, so the page must not scroll with them.
  for (const k of ['touchstart', 'touchmove']) canvas.addEventListener(k, e => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });
  const lift = e => { fingers.delete(e.pointerId); spread = 0; };
  canvas.addEventListener('pointerup', e => { const one = fingers.size === 1; lift(e); if (one && moved <= 5) { if (overPlane(e)) { on.plane(); on.touch(); return; } const i = at(e); on.pick(i < 0 ? null : stocks[i]); on.touch(); } });
  canvas.addEventListener('pointercancel', lift);
  // A finger that leaves without a word must not hold the view.
  for (const k of ['touchend', 'touchcancel']) addEventListener(k, e => { if (!e.touches.length) fingers.clear(); }, { passive: true });
  canvas.addEventListener('pointerleave', () => { hover = -1; on.hover(null); });
  canvas.addEventListener('wheel', e => { if (!free && !e.ctrlKey && !e.metaKey) return; e.preventDefault(); to.zoom = clamp(to.zoom * Math.exp(clamp(e.deltaY, -60, 60) * .004), .35, 1.3); touched = performance.now(); }, { passive: false });

  // Detail levels, best first. Every level stays sharp: slow devices give up smoothing, then the glow, before pixels.
  const phone = Math.min(screen.width, screen.height) < 700 || small, LEVEL = phone
    ? [{ px: 2.5, aa: 4, bloom: 1 }, { px: 2, aa: 4, bloom: 1 }, { px: 2, aa: 2, bloom: 1 }, { px: 2, bloom: 0 }, { px: 1.6, bloom: 0 }]
    : [{ px: 2, aa: 4, bloom: 1 }, { px: 1.5, aa: 4, bloom: 1 }, { px: 1.5, aa: 2, bloom: 1 }, { px: 1.5, bloom: 0 }, { px: 1.15, bloom: 0 }];
  let level = 0;
  function size() {
    W = host.clientWidth; H = host.clientHeight; if (!W || !H) return;
    const L = LEVEL[level], pr = Math.min(devicePixelRatio, L.px); if (L.aa && full.samples !== L.aa) { full.dispose(); full.samples = L.aa; } renderer.setPixelRatio(pr); renderer.setSize(W, H, false);
    const w = Math.round(W * pr), h = Math.round(H * pr); full.setSize(w, h); for (const t of [t1, t2]) t.setSize(w >> 2, h >> 2); for (const t of [t3, t4]) t.setSize(w >> 3, h >> 3);
    shift = on.inset(); camera.aspect = W / H;
    base = clamp((W < 700 ? 24.5 : 28) / (Math.tan(FOV / 2 * Math.PI / 180) * Math.min((W - shift) / H, 1.75)), 54, 122);
    if (off.x === null) aim(1); else aim(0);
  }
  function aim(k) {
    if (!W || !H) return; const x = -shift * .45 / W - (shape === 'head' && W >= 1000 ? (W <= 1180 ? .125 : .075) : 0), y = (W < 700 ? -.03 + (shape === 'head' ? clamp((on.lift() / H - .4) * .3, 0, .06) : 0) : .035) + on.lift() * .5 / H;
    if (off.x === null) { off.x = x; off.y = y; } else { off.x += (x - off.x) * k; off.y += (y - off.y) * k; }
    camera.setViewOffset(W, H, off.x * W, off.y * H, W, H);
  }

  let leant = -1;
  function frame(dt) {
    clock += dt; time.value = clock;
    const ease = q => calm ? 1 : 1 - Math.exp(-dt * q), k = ease(live ? 14 : 4.6), kp = ease(3.4), kc = ease(3.2);
    dim += ((sel >= 0 ? 1 : 0) - dim) * kc; warp.value *= Math.exp(-dt * 1.9);
    mixCity.value += ((shape === 'city' ? 1 : 0) - mixCity.value) * ease(5); mixGlobe.value += ((shape === 'globe' ? 1 : 0) - mixGlobe.value) * kp;
    mood.value += (dull - mood.value) * ease(1.6); wet.value += (rough - wet.value) * ease(1.6); storm.visible = wet.value > .02; streaks.visible = warp.value > .01;
    mixHead.value += ((shape === 'head' ? 1 : 0) - mixHead.value) * ease(shape === 'head' ? 1.7 : 5); stuck.value = Math.min(1, mixGlobe.value + mixHead.value);
    towers.visible = mixHead.value < .97;
    if (skull) {
      skull.visible = mixHead.value > .02; aura.visible = skull.visible; const m = on.talk(), fast = 1 - Math.exp(-dt * 26);
      talk.open.value += (m.open - talk.open.value) * fast; talk.wide.value += (m.wide - talk.wide.value) * fast;
      if (clock > nextBlink + .34) nextBlink = clock + 3 + Math.random() * 3.5; const q = clock - nextBlink; talk.blink.value = q > 0 ? Math.min(1, 1.35 * Math.sin(q / .34 * Math.PI)) : 0;
      talk.gaze.value.set(clamp(-Math.sin(cam.th) * .03 + .008 * Math.sin(clock * .7), -.03, .03), .006 * Math.sin(clock * .43));
      if (shape === 'head' && !fingers.size && (m.on || performance.now() - touched > 2500)) { const f = Math.round(to.th / (2 * Math.PI)) * 2 * Math.PI, e = ease(1.6); spin = 0; to.th += (f - to.th) * e; to.ph += (tilt('head') - to.ph) * e; to.zoom += (1 - to.zoom) * e * (m.on ? 0 : 1); }
      // The head itself is alive, by a degree or two. The camera is not: it stays still while the head talks.
      const alive = calm ? 0 : mixHead.value; skull.rotation.set(alive * .012 * Math.sin(clock * .6), alive * .03 * Math.sin(clock * .42), 0);
    }
    core.visible = mixGlobe.value > .02; core.scale.setScalar(Math.max(mixGlobe.value, .01) * .985); floor.visible = mixGlobe.value < .98; pads.visible = mixCity.value > .02;
    orbits.forEach((m, i) => { m.visible = mixGlobe.value > .02; m.rotation.z += dt * (i ? -.05 : .07); });
    now.forEach((n, i) => {
      const g = goal[i], wait = calm ? 0 : .5 + Math.hypot(g.x, g.z) * .035;
      if (clock > wait) n.h += (g.h - n.h) * k; for (const a of AX) n[a] += (g[a] - n[a]) * kp;
      n.top += ((top.has(stocks[i]) ? 1 : 0) - n.top) * k; n.sel += ((i === sel ? 1 : i === hover ? .55 : 0) - n.sel) * Math.max(k, .2);
      aBase.setXYZ(i, n.x, n.y, n.z); aUp.setXYZ(i, n.ux, n.uy, n.uz); aH.setX(i, n.h * (1 - .97 * mixHead.value)); aLit.setXYZ(i, n.top, n.sel, dim * .8);
    });
    if (skull?.visible) { const d = state.image.data; seats.forEach((p, i) => { const n = now[p.who]; d.set([n.h / TALL, n.top, n.sel, 0], i * 4); }); state.needsUpdate = true; skull.material.uniforms.focus.value = dim * .8; }
    aBase.needsUpdate = aUp.needsUpdate = aH.needsUpdate = aLit.needsUpdate = true;
    const t0 = clock * .24; path(t0, plane.position); plane.rotation.set(clock, clock * 1.4, 0); plane.scale.set(.8, 1.5, .8);
    for (let i = 0; i < L; i++) { path(t0 - i * .011, v); tp.set([v.x, v.y, v.z], i * 3); } trail.geometry.attributes.position.needsUpdate = true;

    const lit = order.slice(0, 10).map(s => index.get(s)); if (sel >= 0 && !lit.includes(sel)) lit.push(sel);
    yaw.setFromAxisAngle(UP, clock * .8);
    for (let j = 0; j < M; j++) {
      const i = lit[j], n = now[i], s = i === sel ? 1 : 0; if (n == null) { mats.makeScale(0, 0, 0); beams.setMatrixAt(j, mats); rings.setMatrixAt(j, mats); continue; }
      const a = clamp(n.top + n.sel, .01, 1), h = Math.max(n.h, .1); quat.setFromUnitVectors(UP, up.set(n.ux, n.uy, n.uz).normalize());
      beams.setMatrixAt(j, mats.compose(spot(i, h), quat, size3.set(.07 + .1 * s, (7 + 9 * s) * a * (1 - mixHead.value * (s ? .75 : 1)), .07 + .1 * s)));
      rings.setMatrixAt(j, mats.compose(spot(i, h + .55 + .15 * Math.sin(clock * 2 + j)), quat.multiply(yaw), size3.setScalar(a * (s ? 1.5 : .8) * (1 - mixHead.value * (s ? .3 : 1)))));
      const q = i * .13 + clock * .06; s ? tint.setXYZ(j, 1, 1, 1) : tint.setXYZ(j, .5 + .5 * Math.cos(6.28 * (q + .02)), .5 + .5 * Math.cos(6.28 * (q + .36)), .5 + .5 * Math.cos(6.28 * (q + .68)));
    }
    tint.needsUpdate = beams.instanceMatrix.needsUpdate = rings.instanceMatrix.needsUpdate = true;

    const held = shape === 'head', close = (sel >= 0 || area) && !held, mid = held ? HEAD_Y + (W < 700 ? -.15 : .55) : shape === 'globe' ? GLOBE_Y : shape === 'peak' ? 3 : 1.5;
    if (held) { to.x = 0; to.y = mid; to.z = 0; }
    else if (sel >= 0) { spot(sel, Math.max(now[sel].h * .55, 1)); const q = shape === 'globe' ? .7 : 1; to.x = v.x * q; to.y = mid + (v.y - mid) * q; to.z = v.z * q; }
    else if (area) { to.x = area.x; to.y = 2; to.z = area.z; } else { to.x = 0; to.y = mid; to.z = 0; }
    if (!fingers.size) { to.th += spin * dt; spin *= Math.exp(-dt * 2.6); }
    // The view never stands still by itself. It waits only for a finger, and eases back in after one.
    drift += ((!calm && !fingers.size && performance.now() - touched > 1200 && !held ? 1 : 0) - drift) * ease(fingers.size || held ? 9 : 1.6); to.th += dt * drift * (close || shape !== 'city' ? .1 : .045);
    const ramp = calm ? 1 : clamp((clock - since) / .9, .04, 1) ** 1.5, r = base * to.zoom * (held ? FIT.head * (W < 700 ? 1 + clamp((on.lift() / H - .4) * 1.6, 0, .3) : 1.34) : sel >= 0 ? (shape === 'globe' ? .52 : .46) : area ? .56 : FIT[shape]), turn = fingers.size ? ease(22) : ease((held ? 3 : 5) * ramp), kr = ease(3.2 * ramp);
    cam.th += (to.th - cam.th) * turn; cam.ph += (to.ph - cam.ph) * turn;
    const lean = Math.round((to.ph - lowest()) / (1.4 - lowest()) * 100); if (lean !== leant) { leant = lean; on.tilt(lean); }
    if (to.zoom !== zoomed) on.zoom?.(zoomed = to.zoom);
    cam.r += (r - cam.r) * kr; for (const a of ['x', 'y', 'z']) cam[a] += (to[a] - cam[a]) * kr;
    const { th, ph } = cam; aim(kc);
    camera.position.set(cam.x + cam.r * Math.cos(ph) * Math.sin(th), cam.y + cam.r * Math.sin(ph), cam.z + cam.r * Math.cos(ph) * Math.cos(th));
    camera.fov = FOV + warp.value * 26; camera.updateProjectionMatrix(); camera.lookAt(cam.x, cam.y, cam.z); camera.updateMatrixWorld();
    fog.fogA.value = cam.r + 6; fog.fogB.value = cam.r + 62; dome.position.copy(camera.position); stars.position.copy(camera.position); streaks.position.copy(camera.position);

    const q = Math.round(cam.th / (Math.PI / 2)), dir = [Math.sin(q * Math.PI / 2), Math.cos(q * Math.PI / 2)];
    for (const m of names) { const { s, h } = m.userData, o = (s.k + 1.25) * (q % 2 ? 1 : .866) + .35 + h / 2; m.visible = mixCity.value > .02; m.rotation.y = q * Math.PI / 2; m.position.set(s.x + dir[0] * o, .03, s.z + dir[1] * o); }

    draw();
    on.frame(s => { const i = index.get(s); return project(i, Math.max(now[i].h, 0)); });
  }

  // Step down only when it is clearly slow (under about 26 frames a second), and never because of loading or a phone's 30 fps battery mode.
  // A phone that is far behind (under about 14 frames a second) is helped after six frames, or it would drag for many seconds first.
  let slow = 0, count = 0, before = 0, six = [], fit = false;
  const lower = n => { if (level >= LEVEL.length - 1) return; level = Math.min(LEVEL.length - 1, level + n); size(); if (level > 1) on.lite(); };
  function pace(ms) {
    const alone = ms > 250 && before < 120; before = ms; if (alone) return; ms = Math.min(ms, 400);
    six.push(ms); if (six.length >= 6) { const m = six.reduce((a, b) => a + b) / six.length; six = []; if (m > 70) { slow = count = 0; fit = level >= LEVEL.length - 1; lower(m > 130 ? 2 : 1); return; } fit = true; }
    if (clock < 4) return; slow += ms; if (++count < 60) return;
    const mean = slow / count; slow = count = 0; if (mean > 38) lower(1);
  }

  let raf = 0, last = 0, seen = true, primed = false;
  // `still` stops the scene. `shared` is for while the page scrolls: the scene keeps moving, but draws fewer pictures, so scrolling gets
  // its part of the phone. The slower the phone, the longer the pause between two pictures.
  let still = 0, shared = 0, usual = 17;
  const tick = t => { raf = requestAnimationFrame(tick); const at = performance.now(), share = at < shared && !fingers.size; if (at < still && !fingers.size) { last = 0; return; }
    if (share && last && t - last < clamp(usual * 1.9, 31, 95)) return; const dt = Math.min(share ? .1 : .05, (t - last) / 1000 || .016);
    if (last && !share) { pace(t - last); usual += (Math.min(t - last, 120) - usual) * .1; } last = t; frame(dt); };
  const run = () => { const go = primed && seen && !document.hidden; if (go && !raf) { last = 0; raf = requestAnimationFrame(tick); } else if (!go && raf) { cancelAnimationFrame(raf); raf = 0; } };
  new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; run(); }).observe(host);
  document.addEventListener('visibilitychange', run);
  new ResizeObserver(size).observe(host); size();
  // The shaders compile beside the page; the first picture is drawn when they are ready.
  renderer.setRenderTarget(full); const compiled = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null);
  const ready = Promise.race([compiled, new Promise(r => setTimeout(r, 5000))]).catch(() => {}).then(async () => {
    // A first drawing is slow on the graphics chip. Do it one object at a time, tiny and unseen, so nothing on the page stands still.
    const parts = scene.children.filter(o => o.visible);
    try {
      for (const o of parts) o.visible = false;
      for (const o of parts) { o.visible = true; full.viewport.set(0, 0, 48, 48); renderer.setRenderTarget(full); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.getContext().flush(); o.visible = false; await new Promise(r => setTimeout(r, 20)); }
    } catch (e) { console.error(e); }
    for (const o of parts) o.visible = true; full.viewport.set(0, 0, full.width, full.height);
    // Then the glow, one pass at a time.
    if (LEVEL[level].bloom && t1.width) try {
      const step = async (m, to, uniforms) => { for (const k in uniforms) m.uniforms[k].value = uniforms[k]; pass(m, to); renderer.setRenderTarget(null); renderer.getContext().flush(); await new Promise(r => setTimeout(r, 20)); };
      renderer.setRenderTarget(full); renderer.render(scene, camera); renderer.getContext().flush(); await new Promise(r => setTimeout(r, 30));
      await step(pick, t1, { a: full.texture }); await step(blur, t2, { a: t1.texture }); await step(blur, t3, { a: t1.texture }); await step(join, null, { a: full.texture, b: t1.texture, c: t3.texture });
    } catch (e) { console.error(e); }
    primed = true; run();
  });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); on.lost(); });

  let want = 'city'; const tilt = k => ({ globe: .3, galaxy: .82, head: .06 })[k] ?? .56;
  function face(s) {
    if (shape === 'head') return;
    // Swing round to the side the tower stands on, so its neighbours don't hide it.
    const g = goal[index.get(s)], d = shape === 'city' ? home.get(s) : { x: 0, z: 0 }, dx = g.x - d.x, dz = g.z - d.z;
    to.zoom = Math.min(to.zoom, 1); to.ph = shape === 'globe' ? clamp(Math.asin(g.uy) + .3, -1, 1.3) : Math.max(to.ph, .66);
    if (Math.hypot(dx, dz) > .8) { const turn = Math.atan2(dx, dz) + (shape === 'globe' ? .4 : .25) - to.th; to.th += turn - Math.round(turn / (2 * Math.PI)) * 2 * Math.PI; }
  }
  const wave = i => { if (!calm) { const g = goal[i]; ripple.value.set(g.x, g.y, g.z, clock); } };
  return {
    ready,
    /** New period: regroup so the best stocks sit in the middle of their group. */
    period(change, peak) { scale = TALL / Math.log1p(Math.max(peak, .5) / 100); rank = s => change(s) ?? -1e9; arrange(); heights(change); if (sel >= 0) face(stocks[sel]); },
    /** 'city', 'peak' (one ranked mountain), 'globe', 'galaxy' or 'head' (a talking hologram). */
    async shape(k) { want = k; if (k === 'head' && !skull) try { await (loading ??= sculpt()); } catch (e) { console.error(e); loading = null; return; } if (k !== want || k === shape) return; const calmly = k === 'head' || shape === 'head'; shape = k; area = null; since = clock; if (!calm) warp.value = calmly ? 0 : .55; spin = 0; arrange(); heights(last10); to.ph = tilt(k); if (k === 'head') to.th = Math.round(cam.th / (2 * Math.PI)) * 2 * Math.PI; to.zoom = 1; touched = performance.now() - 2500; if (sel >= 0) face(stocks[sel]); },
    resize: size, heights, isLive(b) { live = b; }, setTop(list) { order = list; top = new Set(list); },
    select(s) { const was = sel; sel = s ? index.get(s) : -1; area = null; if (shape === 'head') arrange(); if (s) { face(s); if (was !== sel) wave(sel); } touched = shape === 'head' ? performance.now() : -1e9; },
    sector(name) { sel = -1; if (shape === 'head') return; area = sectors.find(d => d.name === name) || null; to.ph = .6; to.zoom = 1; },
    reset() { area = null; to.th = .62 + Math.round((cam.th - .62) / (2 * Math.PI)) * 2 * Math.PI; to.ph = tilt(shape); if (shape === 'head') to.th = Math.round(cam.th / (2 * Math.PI)) * 2 * Math.PI; to.zoom = 1; },
    /** Space follows the index: red light when it is down, a storm when it is down a lot. */
    weather(c) { dull = c < 0 ? 1 : 0; rough = c < -2 ? 1 : 0; },
    /** Full screen: one finger turns and tilts, nothing scrolls. */
    // How far the view is tilted, from 0 (level) to 1 (from above).
    tilt(f) { to.ph = lowest() + clamp(f, 0, 1) * (1.4 - lowest()); spin = 0; touched = performance.now(); },
    /** Closer (below 1) or further away (above 1), within the same limits as the wheel. */
    zoom(k) { to.zoom = clamp(to.zoom * k, .35, 1.3); touched = performance.now(); },
    /** True once the picture runs well enough, or cannot be made any lighter. */
    get fit() { return fit; },
    hold(ms) { still = performance.now() + ms; },
    share(ms) { shared = performance.now() + ms; },
    free(b) { free = b; canvas.style.touchAction = b ? 'none' : 'pan-y'; },
  };
}
