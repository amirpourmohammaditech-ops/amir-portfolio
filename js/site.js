import { animate } from '../vendor/motion-mini.min.js';
import { sound, wireSound } from './sound.js';
import { initHow } from './how.js';
import { build } from './build.js';
import { uncover } from './uncover.js';
import { wireTheme } from './theme.js';
import { plotOnArrival, replot } from './plot.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)');
const TRAVEL = [0.2, 0, 0, 1];

gsap.registerPlugin(ScrollTrigger);
wireSound($('#sound'));
wireTheme($('#theme'), sound);
plotOnArrival($$('main h2, footer h2'));

/* ---------- Project index: highlight a name, the shutter brings in its photo ---------- */
const stage = $('.stage'), photos = $('.photos'), leader = $('#leader');
const line = $('i', leader), ring = $('b', leader);
const text = $('#pick-text');
let current = $('.pick.on'), top = 1, moves = [];

const pickEdge = () => {
  let x = current.offsetWidth + 16;
  for (let el = current; el && el !== stage; el = el.offsetParent) x += el.offsetLeft;
  return x;
};
function placeLeader(run) {
  if (getComputedStyle(leader).display === 'none') return;
  const s = stage.getBoundingClientRect(), p = current.getBoundingClientRect();
  // the name slides 16px as it is chosen, so measure where it will come to rest
  const x = pickEdge() + 16, end = photos.getBoundingClientRect().left - s.left;
  const y = p.top - s.top + p.height / 2;
  const width = Math.max(end - x, 0), from = leader.dataset.y ? +leader.dataset.y : y;
  leader.dataset.y = y;
  leader.style.cssText = `left:${x}px;top:${y}px;width:${width}px`;
  moves.forEach((m) => m.stop());
  moves = [];
  line.style.transform = ring.style.transform = '';
  if (!run || still.matches) return;
  moves.push(
    animate(ring, { transform: [`translateY(${from - y}px)`, 'translateY(0px)'] }, { duration: 0.2, ease: TRAVEL }),
    animate(line, { transform: ['scaleX(0)', 'scaleX(1)'] }, { duration: 0.22, delay: 0.1, ease: TRAVEL }),
  );
}

function select(pick) {
  if (pick === current) return;
  const up = pick.getBoundingClientRect().top < current.getBoundingClientRect().top;
  current.classList.remove('on');
  pick.classList.add('on');
  current = pick;
  text.textContent = pick.dataset.text;
  replot(text);
  const photo = $('#photo-' + pick.dataset.photo);
  photo.style.zIndex = ++top;
  photo.classList.add('shown');
  if (!still.matches) animate(photo, { clipPath: [up ? 'inset(0 0 100% 0)' : 'inset(100% 0 0 0)', 'inset(0 0 0% 0)'] }, { duration: 0.34, ease: TRAVEL });
  placeLeader(true);
}

let firstTap = false;
$$('.pick').forEach((pick) => {
  pick.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse' || pick === current) return;
    sound.hover([...pick.parentElement.children].indexOf(pick));
    select(pick);
  });
  pick.addEventListener('focus', () => { if (pick.matches(':focus-visible')) select(pick); });
  // On touch, the first tap previews and the second opens
  pick.addEventListener('pointerdown', (e) => { firstTap = e.pointerType === 'touch' && pick !== current; });
  pick.addEventListener('click', (e) => {
    if (firstTap) e.preventDefault();
    firstTap = false;
    sound.choose([...pick.parentElement.children].indexOf(pick));
    select(pick);
  });
});

const tabs = $$('[role=tab]:not([hidden])');
function openTab(tab) {
  if (tab.getAttribute('aria-selected') === 'true') return;
  tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    $('#' + t.getAttribute('aria-controls')).hidden = !on;
  });
  sound.choose(tabs.indexOf(tab));
  select($('.pick', $('#' + tab.getAttribute('aria-controls'))));
}
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => openTab(tab));
  tab.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = tabs[(i + step + tabs.length) % tabs.length];
    next.focus();
    openTab(next);
  });
});
const opened = Promise.all([document.fonts.ready, uncover(photos, $('#photo-' + current.dataset.photo))]);
opened.then(() => {
  leader.classList.add('set');
  placeLeader(true);
  let first = true; // the observer reports once on start; only react to real resizes
  new ResizeObserver(() => { if (!first) placeLeader(false); first = false; }).observe(stage);
});

/* ---------- A short demonstration: a pointer runs down the names once ----------
   Only for someone arriving from elsewhere, and it stops at their first move. */
const ghost = $('#ghost');
async function demonstrate() {
  if (still.matches || document.hidden || scrollY > 40 || location.hash || document.referrer.startsWith(location.origin)) return;
  let stopped = false;
  const stop = () => { stopped = true; ghost.classList.remove('on'); };
  $('.lists').addEventListener('pointerenter', stop, { once: true });
  for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(type, stop, { once: true, passive: true });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const mouse = matchMedia('(hover: hover)').matches, names = $$('.list:not([hidden]) .pick');
  const at = (pick) => {
    const s = stage.getBoundingClientRect(), p = pick.getBoundingClientRect();
    return `translate(${p.left - s.left + Math.min(p.width * 0.62, 300)}px, ${p.top - s.top + p.height * 0.55}px)`;
  };
  await wait(700);
  if (stopped) return;
  let from = at(names[0]);
  ghost.style.transform = from;
  if (mouse) ghost.classList.add('on');
  await wait(350);
  for (const name of [...names.slice(1), names[0]]) {
    if (stopped) return;
    const to = at(name);
    if (mouse) animate(ghost, { transform: [from, to] }, { duration: 0.32, ease: TRAVEL });
    from = to;
    await wait(mouse ? 170 : 0);
    if (stopped) return;
    select(name);
    await wait(620);
  }
  stop();
}
opened.then(demonstrate);

/* ---------- Control loop ---------- */
initHow({ still, sound });

/* ---------- Links such as #inside-ev1 open the 3D view on that build ---------- */
const wanted = location.hash.match(/^#inside-(\w+)$/)?.[1];
if (wanted) { build.set(wanted); addEventListener('load', () => $('#assembly').scrollIntoView()); }

/* ---------- 3D assembly: loaded only when it is about to be needed ---------- */
const assembly = $('#assembly');
const flat = () => { assembly.classList.add('flat'); ScrollTrigger.refresh(); };
function has3D() {
  if (navigator.connection?.saveData || (navigator.deviceMemory && navigator.deviceMemory < 2)) return false;
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}
if (!has3D()) flat();
else {
  if (still.matches) assembly.classList.add('still');
  const near = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting) return;
    near.disconnect();
    try {
      const { initAssembly } = await import('./assembly.js');
      initAssembly({ section: assembly, still: still.matches, sound });
    } catch (err) { console.error(err); flat(); }
  }, { rootMargin: '100% 0px' });
  near.observe(assembly);
}
