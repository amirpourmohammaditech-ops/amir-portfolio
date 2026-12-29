// Dark by default. The choice is kept on this device and applied by intro.js before the page is drawn.
const KEY = 'amirtechlab-theme', root = document.documentElement;
export const isLight = () => root.dataset.theme === 'light';

export function wireTheme(button, sound) {
  const show = () => {
    button.setAttribute('aria-label', `Switch to ${isLight() ? 'dark' : 'light'} mode`);
    document.querySelector('meta[name=theme-color]').content = isLight() ? '#F3F3EF' : '#07161C';
  };
  button.addEventListener('click', () => {
    if (isLight()) delete root.dataset.theme; else root.dataset.theme = 'light';
    try { if (isLight()) localStorage.setItem(KEY, 'light'); else localStorage.removeItem(KEY); } catch {}
    sound.toggle(isLight());
    show();
    dispatchEvent(new Event('themechange'));
  });
  show();
}
