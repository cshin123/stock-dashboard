// The page as a sheet of glass. The break-up is a film made in Blender; the page itself is drawn here, live, on every piece.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), soft = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
let FW = 864, FH = 1872; const SUB = 8, SHUTTER = .42 / 24;

/** Draws what is on screen inside `root` (the simple page) on a canvas shaped like the film. Only the ink: the colour behind it is left clear. */
export function picture(root) {
  const W = innerWidth, H = innerHeight, fit = Math.max(W / FW, H / FH), S = Math.min(1.5, Math.max(1, devicePixelRatio * fit)), cv = document.createElement('canvas'); cv.width = FW * S; cv.height = FH * S;
  const c = cv.getContext('2d'), k = S / fit; c.setTransform(k, 0, 0, k, cv.width / 2 - W / 2 * k, cv.height / 2 - H / 2 * k);
  const clear = v => !v || v === 'transparent' || /,\s*0\)$/.test(v), box = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); };
  const text = (node, cs) => {
    const up = cs.textTransform === 'uppercase', range = document.createRange(), s = node.data; c.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; c.fillStyle = cs.color; try { c.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing; } catch {} c.textBaseline = 'alphabetic';
    for (const m of s.matchAll(/\S+/g)) {
      range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length); const r = range.getClientRects()[0]; if (!r || !r.width || r.bottom < 0 || r.top > H) continue;
      const t = up ? m[0].toUpperCase() : m[0], z = c.measureText(t), a = z.fontBoundingBoxAscent, d = z.fontBoundingBoxDescent; c.fillText(t, r.left, r.top + (r.height - a - d) / 2 + a);
    }
  };
  const walk = (e, alpha) => {
    const cs = getComputedStyle(e); if (cs.display === 'none' || cs.position === 'fixed') return; alpha *= +cs.opacity; if (alpha < .02) return;
    const r = e.getBoundingClientRect(), shown = cs.visibility !== 'hidden' && r.width && r.height && r.bottom > 0 && r.top < H; c.globalAlpha = alpha;
    if (shown && e instanceof SVGElement) {
      if (e instanceof SVGGeometryElement) {
        const m = e.getScreenCTM(), p = new Path2D(); let d; if (e.tagName === 'path') d = e.getAttribute('d'); else if (/^poly/.test(e.tagName)) d = 'M' + e.getAttribute('points'); else if (e.tagName === 'line') d = `M${e.x1.baseVal.value},${e.y1.baseVal.value}L${e.x2.baseVal.value},${e.y2.baseVal.value}`;
        if (d) p.addPath(new Path2D(d), m); else if (e.tagName === 'circle') p.arc(m.a * e.cx.baseVal.value + m.e, m.d * e.cy.baseVal.value + m.f, e.r.baseVal.value * Math.abs(m.a), 0, 7);
        const fixed = cs.vectorEffect === 'non-scaling-stroke' ? 1 : Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)); c.lineJoin = c.lineCap = 'round';
        if (cs.fill !== 'none' && !cs.fill.startsWith('url')) { c.globalAlpha = alpha * +cs.fillOpacity; c.fillStyle = cs.fill; c.fill(p); } if (cs.stroke !== 'none' && !cs.stroke.startsWith('url')) { c.globalAlpha = alpha * +cs.strokeOpacity; c.strokeStyle = cs.stroke; c.lineWidth = parseFloat(cs.strokeWidth) * fixed; c.stroke(p); }
      }
    } else if (shown) {
      const rad = parseFloat(cs.borderTopLeftRadius) || 0, big = r.width > W * .98 && r.height > 60 || e.id === 'lid' || e.getAttribute('role') === 'tablist';
      if (!big && !clear(cs.backgroundColor)) { c.fillStyle = cs.backgroundColor; box(r.x, r.y, r.width, r.height, rad); c.fill(); }
      const b = getComputedStyle(e, '::before'); if (b.content !== 'none' && b.position === 'absolute' && !clear(b.backgroundColor) && e.id !== 'lid') { const m = new DOMMatrix(b.transform === 'none' ? '' : b.transform); c.fillStyle = b.backgroundColor; c.fillRect(r.x, r.y, r.width * m.a, r.height * m.d); }
      const w = parseFloat(cs.borderTopWidth), all = ['Right', 'Bottom', 'Left'].every(s => cs[`border${s}Width`] === cs.borderTopWidth);
      if (all) { if (w && !clear(cs.borderTopColor)) { c.strokeStyle = cs.borderTopColor; c.lineWidth = w; box(r.x + w / 2, r.y + w / 2, r.width - w, r.height - w, rad); c.stroke(); } }
      else for (const [s, x, y, wd, ht] of [['Top', r.x, r.y, r.width, 0], ['Bottom', r.x, r.bottom, r.width, 0], ['Left', r.x, r.y, 0, r.height], ['Right', r.right, r.y, 0, r.height]]) { const z = parseFloat(cs[`border${s}Width`]), q = cs[`border${s}Color`]; if (z && !clear(q)) { c.fillStyle = q; c.fillRect(s === 'Right' ? x - z : x, s === 'Bottom' ? y - z : y, wd || z, ht || z); } }
      if (e.tagName === 'CANVAS') try { c.drawImage(e, r.x, r.y, r.width, r.height); } catch {}
      if (e.type === 'range') { const f = (e.value - e.min) / (e.max - e.min), y = r.y + r.height / 2; c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(r.x, y - 2, r.width, 4); c.fillStyle = '#fff'; c.fillRect(r.x, y - 2, r.width * f, 4); c.beginPath(); c.arc(r.x + 10 + (r.width - 20) * f, y, 10, 0, 7); c.fill(); }
      else if (e.tagName === 'INPUT') { const s = e.value || e.placeholder; c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; c.fillStyle = cs.color; c.textBaseline = 'middle'; c.globalAlpha = alpha * (e.value ? 1 : .7); c.fillText(s, r.x + parseFloat(cs.paddingLeft) + w, r.y + r.height / 2); }
    }
    for (const n of e.childNodes) if (n.nodeType === 1) { if (!/^(STYLE|SCRIPT|DEFS)$/i.test(n.tagName)) walk(n, alpha); } else if (n.nodeType === 3 && shown && n.data.trim()) { c.globalAlpha = alpha; text(n, cs); }
  };
  for (const e of root.children) if (e.tagName !== 'STYLE') walk(e, 1); return cv;
}

const PIECE = () => `#version 300 es
precision highp float; layout(location=0) in vec2 pos; layout(location=1) in vec2 uv; layout(location=2) in float id; uniform sampler2D moves; uniform vec3 eye[${SUB}]; uniform mat3 turn[${SUB}]; uniform float tn, half_, focus, detail; out vec2 vUv; out float vGain, vLod;
vec3 spin(vec4 q,vec3 v){ return v+2.*cross(q.yzw,cross(q.yzw,v)+q.x*v); }
void main(){ int s=gl_InstanceID; vec4 a=texelFetch(moves,ivec2(int(id)*2,s),0), q=normalize(texelFetch(moves,ivec2(int(id)*2+1,s),0));
  vec3 n=spin(q,vec3(0,0,1)), w=a.xyz+spin(q,vec3(pos,half_)*a.w), c=turn[s]*(w-eye[s]), v=normalize(eye[s]-a.xyz); float z=-c.z, f=dot(n,v);
  vGain=(f>0.?1.:.45)*min(1.,abs(f)*1.6)*step(.001,a.w); vUv=uv; vLod=max(0.,log2(1.+detail*.94*abs(z-focus)/max(.2,z)/focus*7.));
  gl_Position=vec4(c.x/tn, c.y/tn*${(FW / FH).toFixed(6)}, z-.1, z); }`;
const INK = `#version 300 es
precision highp float; in vec2 vUv; in float vGain, vLod; uniform sampler2D page; uniform vec3 back; out vec4 o; void main(){ vec4 p=textureLod(page,vUv,vLod); o=vec4((p.rgb*mix(.34,.95,smoothstep(.3,.85,p.a))+back*(1.-p.a))*vGain/${SUB}.,1.); }`;
const FULL = `#version 300 es
precision highp float; out vec2 v; void main(){ v=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(v*2.-1.,0,1); }`;
const MERGE = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D film, glass; uniform float glow; out vec4 o; void main(){ vec3 f=texture(film,vec2(v.x,1.-v.y)).rgb, g=texture(glass,v).rgb+glow*(textureLod(glass,v,3.).rgb*.10+textureLod(glass,v,5.).rgb*.14); vec2 e=(v-.5)*vec2(1.45,1.4); g*=1.-.3*dot(e,e); o=vec4(1.-(1.-f)*(1.-clamp(g,0.,1.)),1.); }`;

let kit = null;
/** Fetches the film and the motion of the pieces ahead of time. */
export const load = (grab, cut = '') => kit ??= (async () => {
  const get = async (u, how) => { const r = await fetch('film/' + u); if (!r.ok) throw new Error(u + ' ' + r.status); return r[how](); };
  const [shape, film] = await Promise.all([get(`glass${cut}.json`, 'json'), grab('open' + cut)]); [FW, FH] = [shape.w ?? 864, shape.height ?? 1872];
  const v = document.createElement('video'); v.muted = v.defaultMuted = true; v.playsInline = true; v.preload = 'auto'; v.disablePictureInPicture = true; v.setAttribute('aria-hidden', 'true'); v.src = URL.createObjectURL(film);
  await new Promise((yes, no) => { v.oncanplay = yes; v.onerror = () => no(new Error('opening cannot play')); v.load(); });
  // Everything is drawn once while the page is being read, so the third tap costs nothing.
  const s = stage(shape, new Float32Array(Uint8Array.from(atob(shape.moves), c => c.charCodeAt(0)).buffer)), blank = document.createElement('canvas'); blank.width = FW; blank.height = FH; blank.getContext('2d'); s.dress(blank, [0, 0, 0]); s.draw(v, 0); return api.ready = { v, ...s };
})().catch(e => { kit = null; throw e; });
export const api = { ready: null };

function stage(shape, moves) {
  const canvas = document.createElement('canvas'); canvas.width = FW; canvas.height = FH; const g = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!g) throw new Error('no webgl2');
  const make = (a, b) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, a], [g.FRAGMENT_SHADER, b]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); g.attachShader(p, h); } g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error('glass ' + g.getProgramInfoLog(p) + g.getAttachedShaders(p).map(h => g.getShaderInfoLog(h)).join()); return new Proxy(p, { get: (_, n) => n === 'p' ? p : g.getUniformLocation(p, n) }); };
  const pieces = make(PIECE(), INK), merge = make(FULL, MERGE), vao = g.createVertexArray(), none = g.createVertexArray(); g.bindVertexArray(vao);
  for (const [i, n, d] of [[0, 2, shape.pos.flat()], [1, 2, shape.uv.flat()], [2, 1, shape.id]]) { g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(d), g.STATIC_DRAW); g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, g.FLOAT, false, 0, 0); }
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(shape.tri), g.STATIC_DRAW); g.bindVertexArray(none);
  const tex = (min, mag = min) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, min); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, mag); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return t; };
  const film = tex(g.LINEAR), page = tex(g.LINEAR_MIPMAP_LINEAR, g.LINEAR), N = shape.n, row = 12 + N * 8, now = new Float32Array(N * 8 * SUB), eyes = new Float32Array(3 * SUB), turns = new Float32Array(9 * SUB), way = tex(g.NEAREST); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, N * 2, SUB, 0, g.RGBA, g.FLOAT, null);
  const fine = g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float'), glass = tex(g.LINEAR_MIPMAP_NEAREST, g.LINEAR); g.texStorage2D(g.TEXTURE_2D, 7, fine ? g.RGBA16F : g.RGBA8, FW, FH); const buffer = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, buffer); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, glass, 0);
  if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) throw new Error('glass buffer'); g.viewport(0, 0, FW, FH); g.disable(g.DEPTH_TEST);
  let back = [0, 0, 0], detail = 1; const lost = { is: false }; canvas.addEventListener('webglcontextlost', () => { lost.is = true; });
  const at = t => { for (let s = 0; s < SUB; s++) {
    const f = clamp((t + ((s + .5) / SUB - .5) * SHUTTER) * shape.fps, 0, shape.frames - 1.001), a = Math.floor(f), u = f - a, A = a * row, B = A + row; for (let i = 0; i < 3; i++) eyes[s * 3 + i] = moves[A + i] * (1 - u) + moves[B + i] * u;
    // The rows of the camera's turn are its right, up and back: written as columns here, so the shader gets world to camera.
    for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) turns[s * 9 + q * 3 + r] = moves[A + 3 + r * 3 + q] * (1 - u) + moves[B + 3 + r * 3 + q] * u;
    for (let i = 0, o = s * N * 8; i < N * 8; i++) now[o + i] = moves[A + 12 + i] * (1 - u) + moves[B + 12 + i] * u; } };
  return { canvas, lost,
    /** Takes the page's picture and the colour behind it. */
    dress(cv, rgb) { back = rgb; detail = cv.width / FW; g.bindTexture(g.TEXTURE_2D, page); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, cv); g.generateMipmap(g.TEXTURE_2D); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); },
    /** Paints second `t` of the film, `v` being on that picture. */
    draw(v, t) {
      at(t); g.bindFramebuffer(g.FRAMEBUFFER, buffer); g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT); g.useProgram(pieces.p); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, page); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, way); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, N * 2, SUB, g.RGBA, g.FLOAT, now);
      g.uniform1i(pieces.page, 0); g.uniform1i(pieces.moves, 1); g.uniform3fv(pieces['eye[0]'], eyes); g.uniformMatrix3fv(pieces['turn[0]'], false, turns); g.uniform1f(pieces.tn, shape.tan); g.uniform1f(pieces.half_, shape.h); g.uniform1f(pieces.detail, detail); const s = soft(.5, 2.6, t); g.uniform1f(pieces.focus, (shape.d + .3) * (1 - s) + 5.5 * s); const dim = .16 - .10 * soft(.2, 1, t); g.uniform3f(pieces.back, ...back.map(x => x * dim));
      g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.bindVertexArray(vao); g.drawElementsInstanced(g.TRIANGLES, shape.tri.length, g.UNSIGNED_SHORT, 0, SUB); g.disable(g.BLEND); g.bindVertexArray(none);
      g.bindFramebuffer(g.FRAMEBUFFER, null); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, glass); g.generateMipmap(g.TEXTURE_2D); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, film); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, v); g.useProgram(merge.p); g.uniform1i(merge.film, 0); g.uniform1i(merge.glass, 1); g.uniform1f(merge.glow, 1); g.drawArrays(g.TRIANGLES, 0, 3);
    } };
}
