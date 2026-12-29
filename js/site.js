import { animate } from '../vendor/motion-mini.min.js';
import { sound, wireSound } from './sound.js';
import { initHow } from './how.js';
import { build } from './build.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)');
const TRAVEL = [0.2, 0, 0, 1];

gsap.registerPlugin(ScrollTrigger);
wireSound($('#sound'));

/* ---------- Project index: highlight a name, the shutter brings in its photo ---------- */
const stage = $('.stage'), photos = $('.photos'), leader = $('#leader');
const line = $('i', leader), ring = $('b', leader);
const text = $('#pick-text');
let current = $('.pick.on'), top = 1, moves = [];

function placeLeader(run) {
  if (getComputedStyle(leader).display === 'none') return;
  const s = stage.getBoundingClientRect(), p = current.getBoundingClientRect();
  const x = p.right - s.left + 18, end = photos.getBoundingClientRect().left - s.left;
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
  const photo = $('#photo-' + pick.dataset.photo);
  photo.style.zIndex = ++top;
  if (!still.matches) animate(photo, { clipPath: [up ? 'inset(0 0 100% 0)' : 'inset(100% 0 0 0)', 'inset(0 0 0% 0)'] }, { duration: 0.34, ease: TRAVEL });
  placeLeader(true);
}

let firstTap = false;
$$('.pick').forEach((pick) => {
  pick.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') select(pick); });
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
document.fonts.ready.then(() => {
  placeLeader(true);
  let first = true; // the observer reports once on start; only react to real resizes
  new ResizeObserver(() => { if (!first) placeLeader(false); first = false; }).observe(stage);
});

/* ---------- Control loop ---------- */
initHow({ still, sound });

/* ---------- Links such as #inside-ev1 open the 3D view on that build ---------- */
const wanted = location.hash.match(/^#inside-(\w+)$/)?.[1];
if (wanted) { build.set(wanted); addEventListener('load', () => $('#assembly').scrollIntoView()); }

/* ---------- Contact form (Formspree; its address is the form's action) ---------- */
const form = $('#contactForm'), note = $('#formStatus'), send = $('#submitBtn');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!form.checkValidity()) { note.textContent = 'Please fill in every field.'; form.reportValidity(); return; }
  send.disabled = true;
  note.textContent = 'Sending…';
  try {
    const res = await fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
    if (!res.ok) throw new Error(res.status);
    form.reset();
    location.href = 'thank-you.html';
  } catch {
    note.textContent = "That didn't send. Email amirpourmohammadi.tech@gmail.com or try again.";
  }
  send.disabled = false;
});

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
