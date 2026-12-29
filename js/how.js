// "How it works": one small simulation per build, beside the circuit that runs it.
// rt2 corrects its heading with a sensor. ev2 evens out its wheels with encoders.
// Both v1 builds are timed: they run for a set time and nothing measures the result.
import { build, wireChooser } from './build.js';

const CLOSED = 'M70 40 H540 L600 100 V360 L540 420 H100 L40 360 V70 L70 40 Z';
const OPEN = 'M70 40 H540 L600 100 V360 L540 420';

const INFO = {
  rt2: {
    title: 'How Robot Tour v2 holds a heading',
    lead: 'Turn the robot off course and let go. The control loop brings it back.',
    nodes: [['BNO055', 'reads the heading'], ['Arduino Uno', 'compares it with the target'], ['TB6612FNG', 'drives each motor'], ['Two motors', 'turn the robot']],
    controls: [['turn', 'Turn the robot', -60, 60, 0]],
  },
  ev2: {
    title: 'How Electric Vehicle v2 covers a distance',
    lead: 'Encoders count both wheels. When one pulls ahead, the code evens them out, then stops the car at the set distance.',
    nodes: [['Encoders', 'count each wheel'], ['Arduino Uno', 'compares the counts and the time'], ['TB6612FNG', 'drives each motor'], ['Two motors', 'turn the wheels']],
    controls: [['mismatch', 'Motor mismatch', -30, 30, 20]],
    run: true,
  },
  rt1: {
    title: 'How Robot Tour v1 makes a turn',
    lead: 'It turns for a set time, then stops. A weaker battery means a smaller turn, so the time has to be tuned by testing.',
    nodes: [['Arduino Uno', 'starts a timer'], ['TB6612FNG', 'drives each motor'], ['Two motors', 'run until time is up'], ['', 'No sensor in the loop']],
    controls: [['charge', 'Battery', 60, 100, 78], ['time', 'Run time', 60, 130, 100]],
    run: true, open: true,
  },
  ev1: {
    title: 'How Electric Vehicle v1 covers a distance',
    lead: 'It drives for a set time, then stops. As the battery drains, the same time covers less ground, so the time has to be tuned by testing.',
    nodes: [['Arduino Uno', 'starts a timer'], ['TB6612FNG', 'drives each motor'], ['Two motors', 'run until time is up'], ['', 'No encoders to count distance']],
    controls: [['charge', 'Battery', 60, 100, 78], ['time', 'Run time', 60, 130, 100]],
    run: true, open: true,
  },
};

/* ---------- Drawings, seen from above, front towards the top ---------- */
const wheels = (x, y) => `<rect x="${-x - 24}" y="${y}" width="24" height="64"/><rect x="${x}" y="${y}" width="24" height="64"/>`;
const TOP = {
  rt2: `${wheels(68, 6)}<path d="M-64 12 H-37 V-112 H-31 V-78 A31 31 0 0 1 31 -78 V-112 H37 V12 H64 V66 H-64 Z"/>
    <path d="M-27 -38 H27 V4 H-27 Z M-40 24 H40 V33 H-40 Z"/><rect class="chip" x="-10" y="44" width="20" height="13"/>`,
  ev2: `${wheels(68, 6)}<path d="M-64 12 H-37 V-78 H37 V12 H64 V66 H-64 Z"/><path d="M-28 -70 H28 V-20 H-28 Z M-40 24 H40 V33 H-40 Z"/>
    <circle class="chip" cx="-56" cy="38" r="5"/><circle class="chip" cx="56" cy="38" r="5"/>`,
  rt1: `<rect x="-54" y="-118" width="108" height="76"/>${wheels(70, -32)}<circle r="68"/><path d="M-30 -46 H30 V0 H-30 Z M-38 12 H38 V44 H-38 Z"/>`,
  ev1: `${wheels(38, 8)}<path d="M-28 -72 H28 V-20 H-28 Z"/><rect x="-40" y="-16" width="80" height="9"/><rect x="-36" y="-4" width="72" height="74"/>`,
};
const art = (id) => `<g class="top">${TOP[id]}</g>`;

function dial(id, target) {
  let ticks = '';
  for (let a = 0; a < 360; a += 10) ticks += `<line y1="-196" y2="${a % 30 ? -186 : -178}" transform="rotate(${a})"/>`;
  return `<g class="ticks">${ticks}</g><line class="target" y1="-170" y2="-128" transform="rotate(${target})"/>
    <g id="mover">${art(id)}<g class="push"><line id="wl" x1="-104" x2="-104" y1="38" y2="38"/><line id="wr" x1="104" x2="104" y1="38" y2="38"/></g></g>`;
}
function track(id, counts) {
  let ticks = '';
  for (let i = 0; i <= 36; i++) ticks += `<line x1="-190" x2="${i % 6 ? -180 : -170}" y1="${180 - i * 10}" y2="${180 - i * 10}"/>`;
  const bars = counts ? `<g class="counts"><path d="M150 180 V-120 M186 180 V-120"/><line id="cl" x1="150" x2="150" y1="180" y2="180"/><line id="cr" x1="186" x2="186" y1="180" y2="180"/>
    <text x="150" y="203">L</text><text x="186" y="203">R</text></g>` : '';
  return `<g class="ticks">${ticks}<line x1="-150" x2="110" y1="104" y2="104" stroke-dasharray="4 8"/></g><line class="target" x1="-150" x2="110" y1="-130" y2="-130"/>${bars}
    <g id="mover">${art(id)}</g>`;
}

export function initHow({ still, sound }) {
  const $ = (id) => document.getElementById(id);
  const section = $('how'), scene = $('scene'), panel = $('controls');
  const trace = $('trace'), pulse = $('pulse'), loop = $('loop'), vias = [...loop.querySelectorAll('.vias circle')], steps = [...loop.querySelectorAll('li')];
  const input = {}, output = {};
  let info, length, stops, run = null, quiet = true, go = null, halt = () => {}, lit = -1;
  wireChooser($('how-builds'), sound);

  /* ---- The circuit ---- */
  function light(i) {
    if (i === lit) return;
    lit = i;
    vias.forEach((v, n) => v.classList.toggle('hot', n === i));
    steps.forEach((s, n) => s.classList.toggle('hot', n === i));
    if (i >= 0 && !quiet) sound.node(i);
  }
  function signal(at) {
    const p = trace.getPointAtLength(at * length);
    pulse.setAttribute('cx', p.x);
    pulse.setAttribute('cy', p.y);
    pulse.style.visibility = 'visible';
    let i = 0;
    stops.forEach((s, n) => { if (at >= s - 0.01) i = n; });
    light(i);
  }
  function stop() {
    run?.kill();
    run = null;
    halt();
    halt = () => {};
    pulse.style.visibility = 'hidden';
    light(-1);
    $('progress')?.style.setProperty('transform', 'scaleX(0)');
  }
  const say = (text) => { $('result').textContent = text; };

  /* ---- Simulations. Each sets up its scene and returns { draw, go }. ---- */
  const SIMS = {
    rt2() {
      const s = { angle: 0, drive: 0, at: 0 };
      scene.innerHTML = dial('rt2', 0);
      const draw = () => {
        $('mover').setAttribute('transform', `rotate(${s.angle})`);
        input.turn.value = s.angle;
        say(`${Math.abs(Math.round(s.angle))}° off`);
        $('wl').setAttribute('y2', 38 + s.drive);
        $('wr').setAttribute('y2', 38 - s.drive);
      };
      const finish = () => { s.angle = 0; s.drive = 0; draw(); };
      const correct = () => {
        stop();
        s.drive = 0;
        if (Math.abs(s.angle) < 1 || still.matches) return finish();
        run = gsap.timeline({ onUpdate: draw, onComplete() { stop(); finish(); if (!quiet) sound.settle(); } });
        // every trip round the loop removes 60% of what is left
        for (let angle = s.angle; Math.abs(angle) >= 1;) {
          const next = Math.abs(angle) < 3 ? 0 : angle * 0.4;
          run.fromTo(s, { at: 0 }, { at: 0.999, duration: 0.5, ease: 'none', onUpdate: () => signal(s.at) });
          // the robot only moves once the signal has reached the motors
          run.to(s, { drive: gsap.utils.clamp(-44, 44, angle * 1.1), duration: 0.06, ease: 'none' }, '-=0.11');
          run.to(s, { angle: next, duration: 0.22, ease: 'power2.inOut' }, '<');
          run.to(s, { drive: 0, duration: 0.06, ease: 'none' }, '>-0.06');
          angle = next;
        }
      };
      let detent = 0;
      input.turn.addEventListener('input', () => {
        quiet = false;
        stop();
        s.angle = +input.turn.value;
        s.drive = 0;
        draw();
        const n = Math.trunc(s.angle / 5);
        if (n !== detent) { detent = n; sound.tick(); }
      });
      input.turn.addEventListener('change', correct);
      return { draw, go() { gsap.to(s, { angle: 34, duration: 0.3, ease: 'power2.inOut', onUpdate: draw, onComplete() { run = gsap.delayedCall(0.35, correct); } }); } };
    },

    // Open loop: distance or angle = charge x time. Used by both v1 builds.
    timed(place) {
      const s = { done: 0, at: 0 };
      const reach = () => (input.charge.value * input.time.value) / 1e4;
      const draw = () => place(s.done);
      const end = () => {
        stop();
        const r = reach(), good = Math.abs(r - 1) < 0.035;
        say(good ? 'On target' : r < 1 ? 'Stopped short' : 'Went too far');
        if (!quiet) good ? sound.settle() : sound.miss();
      };
      return { draw, go() {
        stop();
        say('');
        s.done = 0;
        if (still.matches) { s.done = reach(); draw(); return end(); }
        const seconds = 1.7 * input.time.value / 100;
        run = gsap.timeline({ onComplete: end });
        run.fromTo(s, { at: 0 }, { at: 1, duration: 0.45, ease: 'none', onUpdate: () => signal(s.at) });
        run.add(() => { if (!quiet) halt = sound.motor(seconds, input.charge.value / 100); });
        run.fromTo(s, { done: 0 }, { done: reach(), duration: seconds, ease: 'none', onUpdate: draw });
        run.fromTo('#progress', { scaleX: 0 }, { scaleX: 1, duration: seconds, ease: 'none' }, '<');
      } };
    },
    rt1() {
      scene.innerHTML = dial('rt1', 90);
      return SIMS.timed((r) => $('mover').setAttribute('transform', `rotate(${r * 90})`));
    },
    ev1() {
      scene.innerHTML = track('ev1');
      return SIMS.timed((r) => $('mover').setAttribute('transform', `translate(-20 ${144 - r * 234}) scale(.55)`));
    },

    // Closed loop on wheel counts
    ev2() {
      const s = { l: 0, r: 0, x: 0, trim: 0, sum: 0, lap: 0, clicks: 0 };
      scene.innerHTML = track('ev2', true);
      const draw = () => {
        const yaw = (s.l - s.r) * 420;
        $('mover').setAttribute('transform', `translate(${-20 + s.x} ${147 - (s.l + s.r) / 2 * 234}) rotate(${yaw}) scale(.55)`);
        $('cl').setAttribute('y2', 180 - s.l * 300);
        $('cr').setAttribute('y2', 180 - s.r * 300);
      };
      const step = (dt) => {
        const m = input.mismatch.value / 100, gap = s.l - s.r, v = 1 / 2.6;
        s.sum += gap * dt;
        s.trim = 9 * gap + 26 * s.sum;           // slow the wheel that is ahead, speed up the other
        s.l += (1 + m - s.trim) * v * dt;
        s.r += (1 - m + s.trim) * v * dt;
        s.x += Math.sin(gap * 420 * Math.PI / 180) * 234 * v * dt;
        return s.l + s.r >= 2;
      };
      const reset = () => Object.assign(s, { l: 0, r: 0, x: 0, trim: 0, sum: 0, lap: 0, clicks: 0 });
      const end = () => { stop(); say('On target'); if (!quiet) sound.settle(); };
      return { draw, go() {
        stop();
        reset();
        say('');
        if (still.matches) { while (!step(1 / 60)); draw(); return end(); }
        if (!quiet) halt = sound.motor(4, 1);
        const tick = (time, ms) => {
          const dt = Math.min(ms, 40) / 1000;
          s.lap = (s.lap + dt / 0.9) % 1;
          signal(s.lap);
          const finished = step(dt);
          if (!quiet && Math.floor(s.l * 16) !== s.clicks) { s.clicks = Math.floor(s.l * 16); sound.count(); }
          draw();
          if (finished) end();
        };
        gsap.ticker.add(tick);
        run = { kill: () => gsap.ticker.remove(tick) };
      } };
    },
  };

  /* ---- Show one build ---- */
  function show(id) {
    stop();
    gsap.killTweensOf(scene);
    info = INFO[id];
    $('how-title').textContent = info.title;
    $('how-lead').textContent = info.lead;
    trace.setAttribute('d', info.open ? OPEN : CLOSED);
    trace.removeAttribute('style');
    length = trace.getTotalLength();
    vias[3].style.display = info.open ? 'none' : '';
    steps.forEach((li, i) => {
      const [name, does] = info.nodes[i], strong = document.createElement('strong');
      strong.textContent = name;
      li.replaceChildren(...(name ? [strong, ' ' + does] : [does]));
    });
    stops = vias.slice(0, info.open ? 3 : 4).map((v) => {
      let best = 0, gap = Infinity;
      for (let d = 0; d <= length; d += 4) {
        const p = trace.getPointAtLength(d), g = Math.hypot(p.x - v.cx.baseVal.value, p.y - v.cy.baseVal.value);
        if (g < gap - 0.01) { gap = g; best = d; }
      }
      return best / length;
    });

    panel.replaceChildren();
    for (const [key, name, min, max, value] of info.controls) {
      const row = document.createElement('div');
      row.className = 'turn';
      row.innerHTML = `<label for="c-${key}">${name}</label><output for="c-${key}"></output><input id="c-${key}" type="range" min="${min}" max="${max}" value="${value}">`;
      panel.append(row);
      input[key] = row.querySelector('input');
      output[key] = row.querySelector('output');
      if (key !== 'turn') {
        let notch = 0;
        const text = () => { output[key].textContent = key === 'mismatch' ? (+input[key].value === 0 ? 'Matched' : input[key].value > 0 ? 'Left faster' : 'Right faster') : `${input[key].value}%`; };
        input[key].addEventListener('input', () => { text(); const n = Math.trunc(input[key].value / 5); if (n !== notch) { notch = n; sound.tick(); } });
        // letting go of a slider runs it with the new setting
        input[key].addEventListener('change', () => { quiet = false; go(); });
        text();
      } else output[key].id = 'result';
    }
    if (info.run) {
      const row = document.createElement('div');
      row.className = 'run-row';
      row.innerHTML = '<button class="run" type="button">Run<i id="progress"></i></button><output id="result"></output>';
      panel.append(row);
      row.firstChild.addEventListener('click', () => { quiet = false; sound.press(); go(); });
    }
    const sim = SIMS[id]();
    go = sim.go;
    sim.draw();
  }

  const seen = () => { const b = section.getBoundingClientRect(); return b.top < innerHeight * 0.7 && b.bottom > innerHeight * 0.3; };
  build.onChange((id) => {
    show(id);
    if (seen() && !still.matches) { quiet = false; run = gsap.delayedCall(0.3, go); }
  });
  show(build.id);
  if (still.matches) return;

  // The trace is routed as the section scrolls in, then one quiet demonstration
  gsap.fromTo(trace, { strokeDasharray: length, strokeDashoffset: length }, {
    strokeDashoffset: 0, ease: 'none',
    scrollTrigger: { trigger: loop, start: 'top 85%', end: 'top 30%', scrub: 0.3, once: true, onLeave: () => trace.removeAttribute('style') },
  });
  ScrollTrigger.create({ trigger: loop, start: 'top 28%', once: true, onEnter() { if (!run && !section.contains(document.activeElement)) { quiet = true; go(); } } });
}
