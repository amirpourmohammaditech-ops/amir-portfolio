// Runs before the page is drawn, so nothing flashes: applies a saved light mode,
// and starts the opening text movement unless reduced motion is on.
try { if (localStorage.getItem('amirtechlab-theme') === 'light') document.documentElement.dataset.theme = 'light'; } catch {}
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.classList.add('play');
