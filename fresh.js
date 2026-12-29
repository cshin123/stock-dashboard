// Browsers may show a saved copy of this page long after a new version is out. When the page opens or comes back into view,
// ask which version is current and reload once if this one is older. Never while the opening or the 3D market is showing,
// except in the installed phone app after half an hour away: phones keep apps open for days, and an app has no refresh button.
(() => {
  const mine = 'VERSION', root = document.documentElement;
  const app = matchMedia('(display-mode:standalone)').matches || navigator.standalone === true;
  let left = 0, long = false;
  const may = () => !document.hidden && (root.classList.contains('plain') || long);
  const check = async again => {
    try {
      if (!may()) return;
      const r = await fetch('version.txt', { cache: 'no-store' }), now = (await r.text()).trim();
      if (!r.ok || !/^[0-9a-f]{8}$/.test(now)) return;
      if (now === mine) { long = false; return; }
      if (sessionStorage.getItem('fresh') === now || !may()) return;
      sessionStorage.setItem('fresh', now); location.reload();
    } catch { if (again !== false) setTimeout(check, 4000, false); }   // a phone that just woke up may not be online yet
  };
  check(); addEventListener('pageshow', e => { if (e.persisted) check(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { left = Date.now(); return; }
    long = app && left > 0 && Date.now() - left > 18e5; check();
  });
  // The phone's status bar takes the color of the page under it: blue on the first page, near black in the 3D market.
  const bars = [...document.querySelectorAll('meta[name=theme-color]')], own = bars.map(m => m.content);
  const paint = () => bars.forEach((m, i) => { m.content = root.classList.contains('plain') ? own[i] : '#04070d'; });
  new MutationObserver(paint).observe(root, { attributeFilter: ['class'] }); paint();
})();
