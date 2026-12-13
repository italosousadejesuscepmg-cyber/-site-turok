import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function initNav(reduced, lenis, scrollTo) {
  const nav = document.querySelector('.nav');
  const pill = nav.querySelector('.nav__pill');
  const links = [...nav.querySelectorAll('[data-nav]')];
  const menuBtn = nav.querySelector('.nav__menu');
  const menu = document.getElementById('menu');

  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => {
      const y = self.scroll();
      nav.classList.toggle('is-solid', y > 40);
      if (reduced || menu.hidden === false) return;
      const v = self.getVelocity();
      if (self.direction === 1 && v > 20 && y > 40) nav.classList.add('is-hidden');
      else if (self.direction === -1) nav.classList.remove('is-hidden');
    },
  });

  const setCurrent = (id) => {
    const link = links.find((l) => l.dataset.nav === id);
    links.forEach((l) => (l === link ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')));
    if (!link) { pill.style.opacity = '0'; return; }
    pill.style.opacity = '1';
    pill.style.width = `${link.offsetWidth}px`;
    pill.style.transform = `translateX(${link.offsetLeft}px)`;
  };
  const zones = [
    ['estudio', '#estudio', '#sessao'],
    ['artistas', '#artistas', '#artistas'],
    ['trabalhos', '#trabalhos', '#trabalhos'],
    ['contato', '#contato', '.footer'],
  ];
  zones.forEach(([id, from, to]) => {
    ScrollTrigger.create({
      trigger: from,
      endTrigger: to,
      start: 'top 55%',
      end: 'bottom 55%',
      onToggle: (self) => self.isActive && setCurrent(id),
    });
  });
  setCurrent('estudio');
  window.addEventListener('resize', () => {
    const cur = links.find((l) => l.hasAttribute('aria-current'));
    if (cur) setCurrent(cur.dataset.nav);
  });

  // Âncoras.
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    if (a.hasAttribute('data-filter')) return;
    a.addEventListener('click', (e) => {
      const target = document.querySelector(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      closeMenu();
      scrollTo(target);
    });
  });

  // Menu do celular.
  function openMenu() {
    menu.hidden = false;
    menuBtn.setAttribute('aria-expanded', 'true');
    menuBtn.textContent = 'Fechar';
    document.documentElement.classList.add('menu-open');
    nav.classList.remove('is-hidden');
    lenis && lenis.stop();
  }
  function closeMenu() {
    if (menu.hidden) return;
    menu.hidden = true;
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.textContent = 'Menu';
    document.documentElement.classList.remove('menu-open');
    lenis && lenis.start();
  }
  menuBtn.addEventListener('click', () => (menu.hidden ? openMenu() : closeMenu()));
  document.addEventListener('keydown', (e) => e.key === 'Escape' && closeMenu());
}
