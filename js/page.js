// Project pages: sound switch, and photos that open large.
import { sound, wireSound } from './sound.js';

wireSound(document.querySelector('#sound'));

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
    caption.textContent = a.nextElementSibling.textContent;
    box.showModal();
    sound.choose([...photos].indexOf(a));
  }));
  close.addEventListener('click', () => { box.close(); });
  box.addEventListener('click', (e) => { if (e.target === box || e.target === img) box.close(); });
}
