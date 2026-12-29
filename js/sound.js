// Optional interface sounds, synthesised with the Web Audio API (no audio files).
// Off by default. Nothing is created until the visitor switches sound on.
const KEY = 'amirtechlab-sound';
let ctx, out, on = false;

function start() {
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = 0.9;
    out.connect(ctx.destination);
  }
  ctx.resume();
}

/* ---------- One ingredient: a soft, damped key ---------- */
// A clean tone with a quiet octave above it and a low knock underneath, like a well-made key
function key(freq, level = 0.2, length = 0.11, delay = 0, knock = 0.5) {
  const t = ctx.currentTime + delay;
  const partial = (from, to, amount, time) => {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + time);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(amount, t + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + time);
    osc.connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + time);
  };
  partial(freq, freq, level, length);
  partial(freq * 2, freq * 2, level * 0.22, length * 0.5);
  if (knock) partial(230, 120, level * knock, 0.035);
}

// Everything is tuned to one five-note scale, so any two sounds agree
const SCALE = [392, 440, 523.25, 587.33, 659.25, 784, 880, 1046.5, 1174.66, 1318.5, 1568];
const note = (i) => SCALE[Math.max(0, Math.min(SCALE.length - 1, Math.round(i)))];

// Each sound has a shortest gap, so fast scrolling or dragging never becomes a rattle
const last = {};
function ready(name, gap = 0) {
  if (!on) return false;
  const now = performance.now();
  if (now - (last[name] ?? -1e9) < gap) return false;
  last[name] = now;
  return true;
}

/* ---------- The sounds ---------- */
export const sound = {
  // The header switch: up when it comes on, down when it goes off
  toggle(up) { if (ready('toggle')) { key(note(up ? 2 : 4), 0.2, 0.09); key(note(up ? 4 : 2), 0.2, 0.13, 0.07); } },
  // Pointing at a project name or the next build: the same note, much quieter
  hover(i = 0) { if (ready('hover', 90)) key(note(2 + i), 0.09, 0.12, 0, 0.35); },
  // Choosing something: its place in the row sets the note
  choose(i = 0) { if (ready('choose', 60)) key(note(2 + i), 0.24, 0.13); },
  // Lifting one part out, and putting it back
  pick(held) { if (ready('pick')) { key(note(held ? 4 : 6), 0.18, 0.08); key(note(held ? 6 : 4), 0.18, 0.12, 0.06, 0); } },
  // A detent: the note follows the position, from 0 to 1
  tick(at = 0.5) { if (ready('tick', 45)) key(note(at * 10), 0.15, 0.05, 0, 0.8); },
  // Parts coming off the stack climb the scale, and going back they step down it
  part(i = 0) { if (ready('part', 90)) key(note(i), 0.2, 0.14, 0, 0.7); },
  // The signal reaching a component on the circuit
  node(i = 0) { if (ready('node', 80)) key(note(3 + i), 0.09, 0.1, 0, 0); },
  // Stopped on target, or not
  settle() { if (ready('end')) { key(note(4), 0.18, 0.16); key(note(6), 0.18, 0.2, 0.09, 0); key(note(7), 0.16, 0.28, 0.18, 0); } },
  miss() { if (ready('end')) { key(note(2), 0.18, 0.16); key(note(0), 0.18, 0.24, 0.11, 0); } },
};

/* ---------- Header switch ---------- */
export function wireSound(button) {
  const show = () => button.setAttribute('aria-checked', String(on));
  const save = () => { try { sessionStorage.setItem(KEY, on ? '1' : ''); } catch {} };
  button.addEventListener('click', () => {
    if (on) { sound.toggle(false); on = false; } else { start(); on = true; sound.toggle(true); }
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

}
