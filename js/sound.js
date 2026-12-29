// Optional interface sounds, synthesised with the Web Audio API (no audio files).
// Off by default. Nothing is created until the visitor switches sound on.
const KEY = 'amirtechlab-sound';
let ctx, out, noise, on = false;

function start() {
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = 0.9;
    out.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  ctx.resume();
}

/* ---------- Two ingredients ---------- */
// The contact: a short burst of filtered noise. `to` sweeps the filter.
function contact(freq, q, level, length, delay = 0, to = freq) {
  const t = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  src.buffer = noise;
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + length);
  filter.Q.value = q;
  gain.gain.setValueAtTime(level, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  src.connect(filter).connect(gain).connect(out);
  src.start(t);
  src.stop(t + length);
}
// The body: a small, quickly damped resonance, so it reads as an object and not as static
function body(from, to, level, length, delay = 0, type = 'sine') {
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + length);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(level, t + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(out);
  osc.start(t);
  osc.stop(t + length);
}

// Each sound has a shortest gap, so fast scrolling or dragging never becomes a rattle
const last = {};
function ready(name, gap = 0) {
  if (!on) return false;
  const now = performance.now();
  if (now - (last[name] ?? -1e9) < gap) return false;
  last[name] = now;
  return true;
}
// Real parts never sound identical twice
const vary = (n, by = 0.05) => n * (1 + (Math.random() * 2 - 1) * by);

const KEYS = [560, 630, 710, 800, 900, 1010];
const NODES = [523, 587, 659, 784];
let tock = false;

/* ---------- The sounds ---------- */
export const sound = {
  get on() { return on; },

  // Pointing at something: barely there, pitched by its place in the row
  hover(i = 0) { if (ready('hover', 70)) { contact(vary(5200), 1.6, 0.22, 0.01); body(vary(KEYS[i % 6], 0.02), KEYS[i % 6] * 0.85, 0.16, 0.035); } },
  // The photo shutter
  shutter() { if (ready('shutter', 120)) contact(700, 0.7, 0.45, 0.12, 0.01, 2600); },

  // Toggle switch: down-stroke, then the lighter release
  click() {
    if (!ready('click')) return;
    contact(2100, 0.9, 0.8, 0.022); body(520, 260, 0.35, 0.035);
    contact(3200, 1.2, 0.4, 0.014, 0.05); body(760, 480, 0.14, 0.02, 0.05);
  },
  // Relay: category tabs
  relay() {
    if (!ready('relay')) return;
    contact(1300, 0.9, 0.75, 0.02); body(310, 190, 0.34, 0.045);
    contact(2600, 1.3, 0.5, 0.012, 0.028);
  },
  // Cartridge seating: a different build is loaded
  load() {
    if (!ready('load')) return;
    contact(800, 0.6, 0.35, 0.06, 0, 1500);
    body(200, 120, 0.5, 0.08, 0.06); contact(1000, 0.7, 0.65, 0.028, 0.06);
    contact(3000, 1.2, 0.45, 0.012, 0.135); body(700, 460, 0.2, 0.026, 0.135);
  },
  // Push button: links and Run
  press() { if (ready('press', 60)) { contact(1700, 1, 0.55, 0.016); body(vary(430), 300, 0.28, 0.03); } },
  // Lifting one part out, and putting it back
  pick(held) {
    if (!ready('pick')) return;
    body(held ? 620 : 880, held ? 660 : 840, 0.2, 0.035); contact(4200, 1.5, 0.35, 0.01);
    body(held ? 930 : 590, held ? 960 : 560, 0.18, 0.05, 0.06);
  },

  // Encoder detent: tick, tock
  tick() { if (ready('tick', 40)) { tock = !tock; contact(tock ? 3100 : 2600, 1.1, 0.8, 0.02); body(tock ? 1250 : 1060, tock ? 850 : 720, 0.34, 0.032); } },
  // Wheel encoder pulses during a run, softer than a detent
  count() { if (ready('count', 70)) { contact(vary(3600), 1.8, 0.3, 0.01); body(vary(1500, 0.03), 1200, 0.1, 0.014); } },

  // A part unlatching, higher for each one off the stack
  unlatch(i = 0) { if (ready('latch', 90)) { contact(1300 + i * 110, 0.8, 0.5, 0.024); body(300 + i * 34, 380 + i * 40, 0.3, 0.05); } },
  // A part meeting its seat: lower, with a second contact
  seat(i = 0) { if (ready('latch', 90)) { body(300 + i * 26, 170 + i * 16, 0.38, 0.06); contact(1100, 0.8, 0.5, 0.024); contact(2300, 1.2, 0.25, 0.012, 0.03); } },

  // The signal reaching a component on the circuit
  node(i = 0) { if (ready('node', 80)) body(NODES[i % 4], NODES[i % 4], 0.07, 0.07, 0, 'triangle'); },
  // Motors running for `seconds`; returns a function that stops them early
  motor(seconds, speed = 1) {
    if (!ready('motor')) return () => {};
    const t = ctx.currentTime, osc = ctx.createOscillator(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(90, t);
    osc.frequency.linearRampToValueAtTime(190 * speed, t + 0.14);
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.05, t + 0.08);
    osc.connect(filter).connect(gain).connect(out);
    osc.start(t);
    let done = false;
    const end = () => {
      if (done) return;
      done = true;
      const n = ctx.currentTime;
      gain.gain.cancelScheduledValues(n);
      gain.gain.setTargetAtTime(0.0001, n, 0.025);
      osc.frequency.cancelScheduledValues(n);
      osc.frequency.setTargetAtTime(80, n, 0.05);
      osc.stop(n + 0.2);
    };
    setTimeout(end, seconds * 1000);
    return end;
  },
  // Stopped on target, or not
  settle() { if (ready('end')) { body(392, 392, 0.2, 0.14, 0, 'triangle'); body(588, 588, 0.12, 0.16, 0.07, 'triangle'); } },
  miss() { if (ready('end')) { body(294, 294, 0.18, 0.11, 0, 'triangle'); body(220, 208, 0.16, 0.16, 0.09, 'triangle'); } },
};

/* ---------- Header switch, and hover sounds for everything that can be pressed ---------- */
export function wireSound(button) {
  const show = () => button.setAttribute('aria-checked', String(on));
  const save = () => { try { sessionStorage.setItem(KEY, on ? '1' : ''); } catch {} };
  button.addEventListener('click', () => {
    if (on) { sound.click(); on = false; } else { start(); on = true; sound.click(); }
    show();
    save();
  });
  // If it was switched on earlier in this visit, resume at the next press, never on load
  let wanted = false;
  try { wanted = sessionStorage.getItem(KEY) === '1'; } catch {}
  if (wanted) addEventListener('pointerdown', (e) => {
    if (on || button.contains(e.target)) return;
    start(); on = true; show();
  }, { once: true });

  let over = null;
  document.addEventListener('pointerover', (e) => {
    const hit = e.pointerType === 'mouse' ? e.target.closest('a, button, input[type=range]') : null;
    if (hit && hit !== over) sound.hover([...hit.parentElement.children].indexOf(hit));
    over = hit;
  });
  document.addEventListener('click', (e) => { if (e.target.closest('a:not(.pick)')) sound.press(); });
}
