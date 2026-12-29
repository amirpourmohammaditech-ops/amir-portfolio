// Runs before the page is drawn, so the opening movement never flashes.
// It also applies a saved light mode, if there is one.
// If anything goes wrong, the page is uncovered after two and a half seconds.
try { if (localStorage.getItem('amirtechlab-theme') === 'light') document.documentElement.dataset.theme = 'light'; } catch {}
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const root = document.documentElement;
  root.classList.add('covered', 'play');
  setTimeout(() => root.classList.remove('covered'), 2500);
}
