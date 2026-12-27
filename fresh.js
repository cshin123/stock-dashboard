// Browsers may show a saved copy of this page long after a new version is out. When the page opens or comes back into view,
// ask which version is current and reload once if this one is older. Never while the opening or the 3D market is showing.
(() => {
  const mine = 'VERSION';
  const check = async () => {
    try {
      if (document.hidden || !document.documentElement.classList.contains('plain')) return;
      const r = await fetch('version.txt', { cache: 'no-store' }), now = (await r.text()).trim();
      if (!r.ok || !/^[0-9a-f]{8}$/.test(now) || now === mine || sessionStorage.getItem('fresh') === now) return;
      if (!document.documentElement.classList.contains('plain')) return;
      sessionStorage.setItem('fresh', now); location.reload();
    } catch {}
  };
  check(); addEventListener('pageshow', e => { if (e.persisted) check(); }); document.addEventListener('visibilitychange', check);
})();
