/* phone menu: a native dialog, so focus, Escape and screen readers behave */
(() => {
  const menu = document.getElementById('menu'), open = document.querySelector('.menu-open');
  if (!menu || !open || !menu.showModal) { document.documentElement.classList.remove('js'); return; }
  const close = () => menu.close();
  open.addEventListener('click', () => { menu.showModal(); open.setAttribute('aria-expanded', 'true'); });
  menu.addEventListener('close', () => open.setAttribute('aria-expanded', 'false'));
  menu.querySelector('.menu-close').addEventListener('click', close);
  menu.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault(); close();
    const to = document.querySelector(a.getAttribute('href'));
    requestAnimationFrame(() => { to.scrollIntoView(); history.replaceState(null, '', a.getAttribute('href')); });
  }));
  matchMedia('(min-width: 701px)').addEventListener('change', e => { if (e.matches && menu.open) close(); });
})();
