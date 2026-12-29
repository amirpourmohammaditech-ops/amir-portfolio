// Exploded views of the four builds. The geometry is in models.js.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, LineSegments, EdgesGeometry,
  BufferGeometry, Float32BufferAttribute, MeshStandardMaterial, LineBasicMaterial,
  HemisphereLight, DirectionalLight, Color, Vector3, MathUtils,
} from '../vendor/three.custom.min.js';
import { MODELS } from './models.js';
import { build, wireChooser } from './build.js';
import { isLight } from './theme.js';
import { replot } from './plot.js';

// The line drawing's colours: unfilled part, line, grid, and the page behind
const INK = {
  dark: { draft: '#0A1E26', edge: '#9CC3D0', grid: '#2B5361', page: '#03080A' },
  light: { draft: '#D3DDDC', edge: '#2C5563', grid: '#A9BABB', page: '#EDEFEB' },
};
const DRAFT = new Color(), EDGE = new Color(), PAGE = new Color();

export function initAssembly({ section, still, sound }) {
  const only = section.dataset.model; // set on project pages, which show a single build
  const view = section.querySelector('#view'), partsBox = section.querySelector('.parts');
  const wires = section.querySelector('#wires'), now = section.querySelector('#now');
  const title = section.querySelector('#assembly-name');
  const small = matchMedia('(max-width: 900px)');

  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small.matches ? 1.5 : 2));
  renderer.shadowMap.enabled = !small.matches;
  view.append(renderer.domElement);
  const built = {};
  const scene = new Scene(), camera = new PerspectiveCamera(26, 1, 50, 4000);
  scene.add(new HemisphereLight('#DCE9ED', '#0E2B36', 1.05));
  const key = new DirectionalLight('#FFFFFF', 2.7);
  key.position.set(140, 420, 230);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 3;
  key.shadow.normalBias = 0.8;
  Object.assign(key.shadow.camera, { left: -230, right: 230, top: 230, bottom: -230, near: 100, far: 900 });
  const rim = new DirectionalLight('#BFE3EE', 1.3);
  rim.position.set(-260, 160, -260);
  scene.add(key, rim);

  // 20 mm grid, like the cutting mat in the photos
  const turntable = new Group(), lines = [];
  scene.add(turntable);
  for (let i = -240; i <= 240; i += 20) lines.push(i, 0, -240, i, 0, 240, -240, 0, i, 240, 0, i);
  const grid = new LineSegments(
    new BufferGeometry().setAttribute('position', new Float32BufferAttribute(lines, 3)),
    new LineBasicMaterial({ transparent: true, opacity: 0.55 }));
  grid.position.x = 25;
  turntable.add(grid);

  function ink() {
    const c = isLight() ? INK.light : INK.dark;
    DRAFT.set(c.draft); EDGE.set(c.edge); PAGE.set(c.page);
    grid.material.color.set(c.grid);
    for (const m of Object.values(built)) for (const p of m.list) p.edges.color.copy(EDGE);
  }
  addEventListener('themechange', () => { ink(); ask(); });

  /* ---- Build a model the first time it is chosen ---- */
  const svg = (tag) => document.createElementNS('http://www.w3.org/2000/svg', tag);
  let model = null, held = null, seen = false;

  ink();

  function make(id) {
    const def = MODELS[id], parts = {}, slides = [];
    const m = { id, def, parts, slides, drawn: [], body: new Group(), labels: document.createElement('div'), wires: svg('g'), rig: { solid: 0, yaw: -0.95 } };
    for (const [part, [name, detail, side, offset, anchor]] of Object.entries(def.parts)) {
      parts[part] = {
        id: part, name, detail, side, offset, group: new Group(), anchor: new Vector3(...anchor), out: 0, dim: 0,
        paints: new Map(), edges: new LineBasicMaterial({ color: EDGE, transparent: true }),
      };
      m.body.add(parts[part].group);
    }
    m.list = Object.values(parts);
    m.high = Math.max(...m.list.map((p) => p.offset[1]));

    // What a build function works with
    const paint = (part, color, rough = 0.7, metal = 0) => {
      const { paints } = parts[part], key = color + rough;
      if (!paints.has(key)) paints.set(key, {
        base: new Color(color),
        material: new MeshStandardMaterial({ color, roughness: rough, metalness: metal, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
      });
      return paints.get(key).material;
    };
    def.build({
      paint,
      group: (part) => parts[part].group,
      // a sub-group that also moves outwards, to one side
      slide(part, side, distance) {
        const group = new Group();
        parts[part].group.add(group);
        slides.push({ part: parts[part], side, distance, group });
        return group;
      },
      add(part, geometry, color, [x, y, z], { rot, rough, metal, edges = true, into } = {}) {
        const mesh = new Mesh(geometry, paint(part, color, rough, metal));
        mesh.position.set(x, y, z);
        if (rot) mesh.rotation.set(...rot);
        mesh.castShadow = mesh.receiveShadow = true;
        if (edges) {
          const lines = new EdgesGeometry(geometry, 28);
          m.drawn.push([lines, lines.attributes.position.count]);
          mesh.add(new LineSegments(lines, parts[part].edges));
        }
        (into || parts[part].group).add(mesh);
      },
    });

    for (const p of m.list) {
      p.label = document.createElement('button');
      p.label.type = 'button';
      p.label.className = `part ${p.side}`;
      p.label.setAttribute('aria-pressed', 'false');
      const strong = document.createElement('strong');
      strong.textContent = p.name;
      p.label.append(strong, p.detail);
      m.labels.append(p.label);
      p.wire = svg('g');
      p.line = svg('polyline');
      p.dot = svg('circle');
      p.dot.setAttribute('r', 3);
      p.wire.append(p.line, p.dot);
      m.wires.append(p.wire);
      p.label.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && isolate(p));
      p.label.addEventListener('pointerleave', () => isolate(held));
      p.label.addEventListener('focus', () => isolate(p));
      p.label.addEventListener('blur', () => isolate(held));
      p.label.addEventListener('click', () => { held = held === p ? null : p; sound.pick(held === p); isolate(held); });
    }

    // The sequence: drawing, then solid, then apart from the top down
    m.take = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } });
    m.take.to(m.rig, { solid: 1, duration: 1.8, ease: 'none' }, 0);
    m.take.to(m.rig, { yaw: -0.52, duration: 10, ease: 'none' }, 0);
    for (const [part, at, length = 1.6] of def.order) m.take.to(parts[part], { out: 1, duration: length }, at);
    m.take.to({}, { duration: 1.6 });
    return m;
  }

  // Isolating a part returns every other part to its drawing
  function isolate(target) {
    for (const p of model.list) {
      p.label.setAttribute('aria-pressed', String(held === p));
      p.wire.classList.toggle('hot', p === target);
      gsap.to(p, { dim: target && p !== target ? 1 : 0, duration: still ? 0 : 0.18, ease: 'power2.out', overwrite: 'auto', onUpdate: ask });
    }
  }

  /* ---- Position in the sequence. A part unlatching or seating makes one soft click. ---- */
  const drive = { at: 0 }, draft = { real: 1, drawn: still ? 1 : 0 };
  const gauge = section.querySelector('#gauge');
  function seek(quiet) {
    if (gauge) {
      gauge.style.setProperty('--at', drive.at);
      gauge.firstElementChild.textContent = drive.at > 0.97 ? 'All apart' : 'Keep scrolling';
    }
    const before = model.list.map((p) => p.out > 0.04);
    model.take.progress(drive.at);
    if (!quiet) for (const [i, p] of model.list.entries()) {
      if (before[i] === p.out > 0.04 || !(p.offset[1] || model.slides.some((s) => s.part === p))) continue;
      const nth = model.list.filter((q) => q.out > 0.04).length;
      sound.part(nth);
    }
    ask();
  }

  function choose(id) {
    if (model?.id === id) return;
    if (model) {
      if (held) { held = null; isolate(null); }
      turntable.remove(model.body);
      model.labels.remove();
      model.wires.remove();
    }
    model = built[id] ??= make(id);
    turntable.add(model.body);
    partsBox.append(model.labels);
    wires.append(model.wires);
    if (title.textContent !== model.def.name) { title.textContent = model.def.name; replot(title.parentElement); }
    view.setAttribute('aria-label', `3D model of ${model.def.name}. Use the left and right arrow keys to turn it.`);
    seek(true);
    size();
    if (seen) arrive();
  }
  // A model arrives as a drawing being plotted, then takes on its materials
  function arrive() {
    seen = true;
    if (still) return;
    gsap.killTweensOf(draft);
    Object.assign(draft, { real: 0, drawn: 0 });
    gsap.timeline({ onUpdate: ask }).to(draft, { drawn: 1, duration: 0.8, ease: 'power1.inOut' }).to(draft, { real: 1, duration: 0.4, ease: 'none' }, '-=0.15');
  }
  if (!only) { wireChooser(section.querySelector('#models'), sound); build.onChange(choose); }

  /* ---- Drawing a frame, only when something changed ---- */
  const hand = { turn: 0 };
  let width = 1, height = 1, visible = true, asked = false;
  const v = new Vector3();
  function ask() { if (!asked && visible) { asked = true; requestAnimationFrame(render); } }

  function render() {
    asked = false;
    const { def, list, rig, slides } = model;
    const open = Math.max(...list.map((p) => p.offset[1] * p.out)) / model.high; // how tall the stack is now
    turntable.rotation.y = rig.yaw + hand.turn;
    for (const [lines, count] of model.drawn) lines.setDrawRange(0, Math.ceil(count * draft.drawn / 2) * 2);
    for (const p of list) {
      p.group.position.set(...p.offset.map((n) => n * p.out));
      const real = rig.solid * draft.real * (1 - p.dim);
      for (const { material, base } of p.paints.values()) material.color.lerpColors(DRAFT, base, real).lerp(PAGE, 0.65 * (1 - draft.drawn));
      p.edges.opacity = MathUtils.lerp(p.dim ? 0.3 : 0.85, def.edge ?? 0.16, real);
    }
    for (const { part, side, distance, group } of slides) group.position.z = side * distance * part.out;
    // keep the whole assembly in frame, open or closed, wide or narrow
    const tall = MathUtils.lerp(...def.tall, open);
    const wide = MathUtils.lerp(...def.wide, open) * (small.matches ? MathUtils.lerp(0.87, 0.675, open) : 1);
    const tan = Math.tan(MathUtils.degToRad(camera.fov / 2));
    const distance = Math.max(tall / tan / 2, wide / tan / 2 / camera.aspect) * 1.12 + (small.matches ? 40 : 120);
    const pitch = 0.62, aim = MathUtils.lerp(...def.aim, open);
    camera.position.set(0, aim + Math.sin(pitch) * distance, Math.cos(pitch) * distance);
    camera.lookAt(0, aim, 0);
    renderer.render(scene, camera);
    if (small.matches) caption(); else label();
  }

  function label() {
    const { list, slides } = model;
    turntable.updateMatrixWorld();
    for (const side of ['left', 'right']) {
      const shown = list.filter((p) => p.side === side && p.out > 0.7);
      for (const p of shown) {
        v.copy(p.anchor);
        const slide = slides.find((s) => s.part === p && Math.sign(s.side) === Math.sign(p.anchor.z));
        const from = slide ? slide.group : p.group;
        from.localToWorld(v).project(camera);
        p.x = (v.x + 1) / 2 * width;
        p.y = (1 - v.y) / 2 * height;
      }
      shown.sort((a, b) => a.y - b.y);
      // spread labels so they never overlap, keeping them near their part
      const gap = Math.min(62, (height - 190) / Math.max(shown.length - 1, 1)), first = 104, last = height - 90;
      let y = first;
      shown.forEach((p) => { p.ly = Math.max(p.y, y); y = p.ly + gap; });
      y = last;
      [...shown].reverse().forEach((p) => { p.ly = Math.min(p.ly, y); y = p.ly - gap; });
      for (const p of shown) {
        const box = p.label;
        const edge = side === 'left' ? box.offsetLeft + p.text : width - (width - box.offsetLeft - box.offsetWidth) - p.text;
        const dir = side === 'left' ? 1 : -1;
        const bend = Math.min(Math.abs(p.y - p.ly), Math.max(0, (p.x - edge) * dir - 24));
        box.style.transform = `translateY(${p.ly - 11}px)`;
        p.line.setAttribute('points', `${edge + 10 * dir},${p.ly} ${p.x - bend * dir},${p.ly} ${p.x},${p.y}`);
        p.dot.setAttribute('cx', p.x);
        p.dot.setAttribute('cy', p.y);
      }
    }
    for (const p of list) {
      const on = p.out > 0.7;
      p.label.style.visibility = on ? 'visible' : 'hidden';
      p.wire.style.display = on ? '' : 'none';
    }
  }
  // Phones: name the part that is moving, instead of ten labels
  function caption() {
    const moving = model.list.filter((p) => p.out > 0.02).sort((a, b) => a.out - b.out)[0];
    now.textContent = moving ? [moving.name, moving.detail].filter(Boolean).join(', ') : '';
  }

  function size() {
    width = view.clientWidth;
    height = view.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    wires.setAttribute('viewBox', `0 0 ${width} ${height}`);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const range = document.createRange();
    for (const p of model.list) { range.selectNodeContents(p.label); p.text = range.getBoundingClientRect().width; }
    asked = false;
    render();
  }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; ask(); }).observe(view);

  choose(only || build.id);
  new ResizeObserver(size).observe(view);
  document.fonts.ready.then(size);
  section.classList.add('loaded');
  const first = new IntersectionObserver(([e]) => { if (e.isIntersecting) { first.disconnect(); arrive(); } }, { threshold: 0.35 });
  first.observe(view);

  if (still || only) {
    drive.at = 0.2;
    seek(true);
    const button = section.querySelector('#apart');
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', String(open));
      button.textContent = open ? 'Put together' : 'Take apart';
      if (still) { drive.at = open ? 1 : 0.2; seek(true); sound.pick(open); return; }
      // each part clicks as it leaves or meets its seat
      gsap.to(drive, { at: open ? 0.94 : 0.2, duration: 2.6, ease: 'power1.inOut', overwrite: true, onUpdate: () => seek(false) });
    });
  } else {
    gsap.to(drive, {
      at: 1, ease: 'none', onUpdate: () => seek(false),
      scrollTrigger: { trigger: section, start: 'top 25%', end: 'bottom bottom', scrub: 0.35 },
    });
  }

  /* ---- Turning by hand: 15 degree detents ---- */
  const DETENT = Math.PI / 12;
  let drag = null, notch = 0;
  const turned = () => (Math.sin(hand.turn / 2) + 1) / 2; // rises one way, falls the other
  const feel = () => { const n = Math.round(hand.turn / DETENT); if (n !== notch) { notch = n; sound.tick(turned()); } };
  const seat = (to) => gsap.to(hand, { turn: to, duration: still ? 0 : 0.16, ease: 'power3.out', onUpdate: ask, onComplete: ask, overwrite: 'auto' });
  view.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    drag = { x: e.clientX, turn: hand.turn };
    gsap.killTweensOf(hand);
    view.setPointerCapture(e.pointerId);
  });
  view.addEventListener('pointermove', (e) => {
    if (!drag) return;
    hand.turn = drag.turn + (e.clientX - drag.x) * 0.008;
    feel();
    ask();
  });
  const release = () => { if (drag) { drag = null; seat(Math.round(hand.turn / DETENT) * DETENT); } };
  view.addEventListener('pointerup', release);
  view.addEventListener('pointercancel', release);
  view.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    notch = Math.round(hand.turn / DETENT) + step;
    sound.tick((Math.sin(notch * DETENT / 2) + 1) / 2);
    seat(notch * DETENT);
  });
  ScrollTrigger.refresh();
}
