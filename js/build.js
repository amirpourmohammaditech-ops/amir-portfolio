// The build being looked at. The 3D view and the diagram below it share this choice.
const listeners = [];
export const BUILDS = [['rt2', 'Robot Tour v2'], ['ev2', 'Electric Vehicle v2'], ['rt1', 'Robot Tour v1'], ['ev1', 'Electric Vehicle v1']];
export const build = {
  id: 'rt2',
  set(id) {
    if (id === build.id || !BUILDS.some(([b]) => b === id)) return;
    build.id = id;
    listeners.forEach((fn) => fn(id));
  },
  onChange(fn) { listeners.push(fn); },
};

// Fills a .chooser with one button per build and keeps it in step with the shared choice
export function wireChooser(box, sound) {
  for (const [i, [id, name]] of BUILDS.entries()) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.build = id;
    b.textContent = name;
    b.addEventListener('click', () => { if (id !== build.id) sound.choose(i); build.set(id); });
    box.append(b);
  }
  const show = (id) => { for (const b of box.children) b.setAttribute('aria-pressed', String(b.dataset.build === id)); };
  show(build.id);
  build.onChange(show);
}
