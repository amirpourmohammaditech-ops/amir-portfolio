// The 3D view is loaded only when it is about to be needed. If the device cannot
// show it, or is saving data, a photo takes its place.
function has3D() {
  if (navigator.connection?.saveData || (navigator.deviceMemory && navigator.deviceMemory < 2)) return false;
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}

export function load3D(section, { still, sound }) {
  const flat = () => { section.classList.add('flat'); ScrollTrigger.refresh(); };
  if (!has3D()) return flat();
  if (still.matches) section.classList.add('still');
  const near = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting) return;
    near.disconnect();
    try {
      const { initAssembly } = await import('./assembly.js');
      initAssembly({ section, still: still.matches, sound });
    } catch (err) { console.error(err); flat(); }
  }, { rootMargin: '100% 0px' });
  near.observe(section);
}
