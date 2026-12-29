// Runs before the page is drawn, so the opening movement never flashes.
// If anything goes wrong, the page is uncovered after two and a half seconds.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const root = document.documentElement;
  root.classList.add('covered', 'play');
  setTimeout(() => root.classList.remove('covered'), 2500);
}
