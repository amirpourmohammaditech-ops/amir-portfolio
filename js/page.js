// Project pages: clips that play in view, the 3D model, and photos that open large.
import { sound, wireSound } from './sound.js';
import { wireTheme } from './theme.js';
import { plotOnArrival } from './plot.js';
import { load3D } from './load-3d.js';

wireSound(document.querySelector('#sound'));
wireTheme(document.querySelector('#theme'), sound);
plotOnArrival(document.querySelectorAll('.block h2, .step h2, .rig-head h2'));

const still = matchMedia('(prefers-reduced-motion: reduce)');
const assembly = document.querySelector('#assembly');
if (assembly) load3D(assembly, { still, sound });

// Clips are silent and play only while they are on screen. The button always wins.
for (const video of document.querySelectorAll('.show video')) {
  const button = document.createElement('button');
  let paused = still.matches || !!navigator.connection?.saveData;
  button.type = 'button';
  button.className = 'play-pause';
  video.controls = false;
  video.muted = true;
  video.after(button);
  let inView = false;
  const update = () => {
    button.textContent = paused ? 'Play' : 'Pause';
    if (inView && !paused) video.play().catch(() => { paused = true; button.textContent = 'Play'; }); else video.pause();
  };
  button.addEventListener('click', () => { paused = !paused; sound.choose(paused ? 0 : 2); update(); });
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; update(); }, { threshold: 0.3 }).observe(video);
  update();
}

document.querySelector('.next')?.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') sound.hover(3); });

const photos = document.querySelectorAll('[data-zoom]');
if (photos.length) {
  const box = document.createElement('dialog');
  box.setAttribute('aria-label', 'Photo');
  box.innerHTML = '<button type="button">Close</button><img alt=""><p></p>';
  document.body.append(box);
  const [close, img, caption] = box.children;
  photos.forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    img.src = a.href;
    img.alt = a.firstElementChild.alt;
    caption.textContent = a.firstElementChild.alt;
    box.showModal();
    sound.choose([...photos].indexOf(a));
  }));
  close.addEventListener('click', () => { box.close(); });
  box.addEventListener('click', (e) => { if (e.target === box || e.target === img) box.close(); });
}
