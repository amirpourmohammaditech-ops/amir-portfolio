// Small text movement: words are plotted from left to right, like the opening.
const still = matchMedia('(prefers-reduced-motion: reduce)');

// Words that have just changed
export function replot(el) {
  if (still.matches) return;
  el.classList.remove('wait', 'replot');
  void el.offsetWidth; // restart the animation
  el.classList.add('replot');
}

// Section headings, once, as they come into view
export function plotOnArrival(headings) {
  if (still.matches) return;
  const watch = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) if (isIntersecting) { watch.unobserve(target); replot(target); }
  }, { rootMargin: '0px 0px -12% 0px' });
  for (const h of headings) {
    if (h.getBoundingClientRect().top < innerHeight) continue;
    h.classList.add('wait');
    watch.observe(h);
  }
}
