/* On every page: dark mode, and an instant response when you click a link. */
{
  const root = document.documentElement;

  /* ---------- 1. Dark mode, on by default. The visitor's choice is remembered on their device. ---------- */
  const saved = () => { try { return localStorage.getItem('theme') || 'dark'; } catch { return root.dataset.theme; } };
  const paint = (theme) => {
    root.dataset.theme = theme === 'dark' ? 'dark' : 'light';
    document.getElementById('theme').setAttribute('aria-pressed', theme === 'dark');
  };
  paint(saved());
  document.getElementById('theme').addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', next); } catch {}
    paint(next);
  });
  // Pages loaded ahead of time, or reopened with Back, may have missed a change.
  addEventListener('storage', () => paint(saved()));
  document.addEventListener('prerenderingchange', () => paint(saved()));

  /* ---------- 2. Moving between pages: dim this page straight away while the next one arrives ---------- */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target) return;
    if (a.origin !== location.origin || a.pathname === location.pathname || a.protocol === 'mailto:') return;
    root.classList.add('leaving'); a.classList.add('going');
  });
  addEventListener('pageshow', (e) => {
    root.classList.remove('leaving');
    document.querySelectorAll('.going').forEach((a) => a.classList.remove('going'));
    if (e.persisted) paint(saved());
  });
}
