// The portal on the simple page. It takes three taps: each one feeds it, and the third opens it.
const SAY = [['Enter the 3D market', 'Tap the portal 3 times'], ['It’s waking up', 'Tap again'], ['Almost open', 'One more tap']];
const REST = 9000, mix = (a, b, k) => a + (b - a) * k;
/** `button` holds a canvas, a title and a hint. `charge(n)` runs on every tap, `open()` on the third, once `hold(say)` is done: it may tell how far loading is. `dim` darkens the page. */
export function createPortal(button, dim, { charge, hold = () => {}, open }) {
  const canvas = button.querySelector('canvas'), c = canvas.getContext('2d'), title = button.querySelector('b'), hint = button.querySelector('small'), pips = [...button.querySelectorAll('.pips i')], calm = matchMedia('(prefers-reduced-motion:reduce)');
  let level = 0, power = 0, kick = 0, spin = 0, raf = 0, last = 0, rest, seen = true, busy = false, held = false; const waves = [], S = 360;
  canvas.width = canvas.height = S * Math.min(2, Math.max(1, devicePixelRatio)); const k = canvas.width / S;
  const motes = Array.from({ length: 150 }, () => ({ a: Math.random() * 6.283, r: Math.random(), v: .5 + Math.random(), s: Math.random(), h: Math.random() }));
  const stars = Array.from({ length: 46 }, () => ({ a: Math.random() * 6.283, r: Math.sqrt(Math.random()), s: Math.random() }));
  const glow = (r0, r1, stops) => { const g = c.createRadialGradient(0, 0, r0, 0, 0, r1); for (const [at, colour] of stops) g.addColorStop(at, colour); return g; }, disc = (r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(0, 0, r, 0, 6.2832); c.fill(); };

  function draw(t) {
    const p = power, R = 56 * (1 + .05 * p + .10 * kick + .012 * Math.sin(t * 2.2)); c.setTransform(k, 0, 0, k, canvas.width / 2, canvas.height / 2); c.clearRect(-S / 2, -S / 2, S, S);
    // Light thrown on the page.
    c.globalCompositeOperation = 'source-over'; const reach = mix(92, 178, Math.min(1, p / 2.4)); disc(reach, glow(R * .8, reach, [[0, `rgba(120,215,255,${mix(.42, .95, p / 3)})`], [.3, `rgba(70,150,255,${mix(.16, .5, p / 3)})`], [1, 'rgba(60,110,255,0)']]));
    // The hole, with deep space inside.
    disc(R, glow(0, R, [[0, '#0a1c5e'], [.45, '#050b30'], [1, '#010208']])); c.save(); c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.clip(); c.globalCompositeOperation = 'lighter';
    for (const s of stars) { const w = s.a + spin * .12, r = s.r * R; c.fillStyle = `rgba(200,235,255,${.25 + .5 * Math.abs(Math.sin(t * (1 + s.s * 2) + s.a * 9))})`; c.fillRect(Math.cos(w) * r, Math.sin(w) * r, .7 + s.s, .7 + s.s); }
    // Arms of light turning into the middle.
    c.lineCap = 'round'; for (let arm = 0; arm < 5; arm++) for (let j = 0; j < 26; j++) { const f = j / 26, w = arm * 1.2566 + spin - f * 3.6, r = R * (1 - f) * .98, w2 = w - .16, r2 = R * (1 - f - .04) * .98; c.strokeStyle = `hsla(${mix(196, 262, (arm % 3) / 2 * (1 - f))},100%,${mix(60, 84, f)}%,${mix(.16, .6, p / 3) * Math.sin(Math.min(1, f * 1.25 + .12) * 3.14) })`; c.lineWidth = mix(7.5, 1, f) * mix(.55, 1.25, p / 3); c.beginPath(); c.moveTo(Math.cos(w) * r, Math.sin(w) * r); c.lineTo(Math.cos(w2) * r2, Math.sin(w2) * r2); c.stroke(); }
    const heart = R * mix(.42, 1.35, p / 3) + 26 * kick; disc(heart, glow(0, heart, [[0, `rgba(255,255,255,${mix(.8, 1, p / 3)})`], [mix(.08, .26, p / 3), `rgba(190,238,255,${mix(.6, .95, p / 3)})`], [.5, `rgba(70,150,255,${mix(.28, .6, p / 3)})`], [1, 'rgba(40,90,255,0)']])); c.restore();
    // The rim: a hot ring with flames of light licking around it.
    c.globalCompositeOperation = 'lighter'; for (const [w, a, colour] of [[9, .22, '90,190,255'], [4.5, .5, '130,220,255'], [1.8, 1, '240,252,255']]) { c.strokeStyle = `rgba(${colour},${Math.min(1, a * mix(.75, 1.5, p / 3))})`; c.lineWidth = w * mix(1, 1.7, p / 3); c.beginPath(); for (let i = 0; i <= 90; i++) { const w1 = i / 90 * 6.2832, n = Math.sin(w1 * 5 + spin * 2.1) * Math.sin(w1 * 3 - spin * 1.3), r = R + n * mix(1.2, 5.5, p / 3) + kick * 3 * Math.sin(w1 * 11 + t * 30); c.lineTo(Math.cos(w1) * r, Math.sin(w1) * r); } c.stroke(); }
    // Sparks drawn in from the page, and rings thrown out by each tap.
    const n = Math.round(mix(34, motes.length, p / 3)); for (let i = 0; i < n; i++) { const m = motes[i], f = m.r, r = mix(R + 4, mix(96, 176, p / 3), f), w = m.a + spin * .5 + (1 - f) * 2.4, a = Math.sin(f * 3.14) * mix(.55, 1, p / 3), z = mix(.8, 2.1, m.s) * mix(1, 1.4, p / 3); c.fillStyle = `hsla(${190 + m.h * 70},100%,80%,${a})`; c.beginPath(); c.arc(Math.cos(w) * r, Math.sin(w) * r, z, 0, 6.2832); c.fill(); }
    for (const w of waves) { const f = w.t / .9; c.strokeStyle = `rgba(170,232,255,${(1 - f) * .9})`; c.lineWidth = 5 * (1 - f) + .5; c.beginPath(); c.arc(0, 0, mix(R, 178, 1 - (1 - f) ** 2), 0, 6.2832); c.stroke(); }
  }
  function frame(now) {
    raf = 0; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; power += (level - power) * Math.min(1, dt * 5); kick *= Math.exp(-dt * 4.5); spin += dt * (.7 + power * 1.9 + kick * 6);
    for (const m of motes) { m.r -= dt * m.v * mix(.16, .85, power / 3); if (m.r < 0) { m.r = 1; m.a = Math.random() * 6.283; } } for (const w of waves) w.t += dt; while (waves[0]?.t > .9) waves.shift();
    draw(now / 1000); if (!calm.matches || Math.abs(level - power) > .02 || waves.length) go();
  }
  const go = () => { if (!raf && seen && !busy && !document.hidden) raf = requestAnimationFrame(frame); };
  function set(n) { level = n; button.dataset.level = n; dim.dataset.level = n; const [a, b] = SAY[n] || SAY[2]; if (n < 3) { title.textContent = a; hint.textContent = b; } pips.forEach((e, i) => e.classList.toggle('on', i < n)); go(); }
  button.onclick = () => {
    if (busy || held) return; clearTimeout(rest); set(level + 1); kick = 1; waves.push({ t: 0 }); charge(level); if (!calm.matches) navigator.vibrate?.([0, 35, 60, 110][level]);
    if (level < 3) { button.classList.remove('hit'); void button.offsetWidth; button.classList.add('hit'); rest = setTimeout(() => set(0), REST); return; }
    // The portal keeps turning at full power until the opening has loaded.
    held = true; (async () => { try { await hold(n => { if (held) { title.textContent = 'Opening'; hint.textContent = 'Loading ' + n + '%'; } }); } catch {} if (!held) return; held = false; busy = true; cancelAnimationFrame(raf); raf = 0; open(); })();
  };
  new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; go(); }).observe(canvas); document.addEventListener('visibilitychange', go); set(0); draw(0);
  return { reset() { busy = held = false; power = kick = 0; waves.length = 0; button.classList.remove('hit'); set(0); }, halt() { busy = true; held = false; clearTimeout(rest); cancelAnimationFrame(raf); raf = 0; } };
}
