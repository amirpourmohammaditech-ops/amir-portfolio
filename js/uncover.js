// Opens the first photo like a shutter once it is ready to be seen.
import { animate } from '../vendor/motion-mini.min.js';

export async function uncover(frame, photo) {
  const root = document.documentElement;
  if (!root.classList.contains('covered')) return;
  await Promise.race([photo.decode().catch(() => {}), new Promise((r) => setTimeout(r, 1800))]);
  root.classList.remove('covered');
  await animate(frame, { clipPath: ['inset(0 0 100% 0)', 'inset(0 0 0% 0)'] }, { duration: 0.7, ease: [0.6, 0, 0.1, 1] }).finished;
  frame.style.clipPath = '';
}
