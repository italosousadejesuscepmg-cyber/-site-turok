document.documentElement.classList.add('js');

import '@fontsource-variable/inter/opsz.css';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/roboto-mono/wght.css';

import './styles/tokens.css';
import './styles/base.css';
import './sections/nav.css';
import './sections/hero.css';
import './sections/sessao.css';
import './sections/artistas.css';
import './sections/galeria.css';
import './sections/contato.css';
import './sections/footer.css';

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { fitWords } from './motion/fit-word.js';
import { initHero } from './motion/hero.js';
import { initSessao } from './motion/sessao.js';
import { initArtistas } from './motion/artistas.js';
import { initGaleria } from './motion/galeria.js';
import { initReveals } from './motion/reveals.js';
import { initNav } from './motion/nav.js';
import { initSmooth } from './motion/smooth.js';
import { initContato } from './contato.js';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduced) document.documentElement.classList.add('reduced');

let lenis = null;
const scrollTo = (target) => {
  if (lenis) lenis.scrollTo(target);
  else target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
};

async function start() {
  await document.fonts.ready;
  fitWords();

  const mm = gsap.matchMedia();
  initHero(reduced);
  const sessao = initSessao(reduced);
  initArtistas(reduced, mm);
  initGaleria(reduced, mm, scrollTo);
  initReveals(reduced);
  initContato();

  // Lenis só depois de todos os pins.
  lenis = initSmooth(reduced);
  initNav(reduced, lenis, scrollTo);

  ScrollTrigger.refresh();
  lenis && lenis.resize();

  let t;
  let lastW = innerWidth;
  window.addEventListener('resize', () => {
    clearTimeout(t);
    t = setTimeout(() => {
      fitWords();
      sessao.resize && sessao.resize();
      if (innerWidth !== lastW || !matchMedia('(pointer: coarse)').matches) ScrollTrigger.refresh();
      lastW = innerWidth;
    }, 150);
  });

  if (import.meta.env.DEV) {
    window.ScrollTrigger = ScrollTrigger;
    window.lenis = lenis;
    window.gsap = gsap;
  }
}

start();
