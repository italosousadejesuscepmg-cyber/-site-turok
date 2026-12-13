import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { print } from './scramble.js';

export function initReveals(reduced) {
  // Títulos largos sobem por máscara.
  document.querySelectorAll('.wide > .line > span').forEach((span) => {
    const sec = span.closest('section');
    if (reduced) return;
    gsap.fromTo(span, { yPercent: 105 }, {
      yPercent: 0, duration: 1.2, ease: 'expo.out',
      scrollTrigger: { trigger: sec, start: 'top 62%', once: true },
    });
  });

  // "AGENDAR" sobe e aparece.
  const ag = document.querySelector('.contato__title .word__inner');
  if (ag && !reduced) {
    gsap.fromTo(ag, { yPercent: 40, opacity: 0 }, {
      yPercent: 0, opacity: 1, duration: 1.2, ease: 'expo.out',
      scrollTrigger: { trigger: ag, start: 'top 85%', once: true },
    });
  }

  // Textos que imprimem fora do hero e dos artistas.
  document.querySelectorAll('[data-print]').forEach((el) => {
    if (el.closest('.hero') || el.closest('.artistas')) return;
    const sec = el.closest('section') || el;
    if (reduced) { print(el); return; }
    ScrollTrigger.create({
      trigger: sec,
      start: 'top 58%',
      once: true,
      onEnter: () => print(el, { delay: 0.25 }),
    });
  });

  // Rodapé: a palavra sobe até o fim da página.
  const fw = document.querySelector('.footer__word .word__inner');
  if (fw && !reduced) {
    gsap.fromTo(fw, { yPercent: 45 }, {
      yPercent: 0, ease: 'none', immediateRender: false,
      scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true },
    });
  }
}
