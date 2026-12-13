import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { setInk, inkTo, LAST } from './ink.js';
import { print } from './scramble.js';

const STEP = 4.5;

export function initHero(reduced) {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const photo = hero.querySelector('.hero__photo');
  const word = hero.querySelector('.hero__word');
  const chars = hero.querySelectorAll('.hero__word .ch');
  const slides = [...hero.querySelectorAll('[data-slide]')];
  const bars = [...hero.querySelectorAll('.hero__bars i')];
  const prints = hero.querySelectorAll('[data-print]');
  const fades = hero.querySelectorAll('[data-fade]');

  slides.forEach((s) => setInk(s, 0));

  // Miniatura que troca de trabalho, como stories.
  let current = 0;
  let timer;
  const runBar = (i) => {
    bars.forEach((b, k) => gsap.set(b, { scaleX: k < i ? 1 : 0 }));
    if (reduced) { gsap.set(bars[i], { scaleX: 1 }); return; }
    gsap.fromTo(bars[i], { scaleX: 0 }, { scaleX: 1, duration: STEP, ease: 'none' });
  };
  const show = (i, first = false) => {
    const prev = slides[current];
    const next = slides[i];
    slides.forEach((s) => gsap.set(s, { zIndex: s === next ? 3 : s === prev ? 2 : 1 }));
    if (reduced) {
      slides.forEach((s) => setInk(s, s === next ? LAST : 0));
    } else {
      setInk(next, 0);
      inkTo(next, LAST, {
        duration: 1.1,
        from: 0,
        onComplete: () => { if (!first && prev !== next) setInk(prev, 0); },
      });
    }
    current = i;
    runBar(i);
  };
  const loop = () => {
    timer = gsap.delayedCall(STEP, () => { show((current + 1) % slides.length); loop(); });
  };

  if (reduced) {
    gsap.set(fades, { opacity: 1 });
    prints.forEach((p) => print(p));
    show(0, true);
    loop();
    return;
  }

  // Entrada: lâmpada fria piscando, letras sobem, textos imprimem.
  gsap.set(chars, { yPercent: 110 });
  gsap.set(fades, { opacity: 0 });
  gsap.set(photo, { opacity: 0 });
  const tl = gsap.timeline({ delay: 0.15 });
  tl.to(photo, { keyframes: { opacity: [0, 0.55, 0.08, 0.85, 0.3, 1] }, duration: 0.9, ease: 'none' }, 0)
    .to(chars, { yPercent: 0, duration: 1.1, stagger: 0.055, ease: 'expo.out' }, 0.55)
    .add(() => prints.forEach((p, i) => print(p, { delay: i * 0.15 })), 0.75)
    .add(() => { show(0, true); loop(); }, 0.75)
    .to(fades, { opacity: 1, duration: 0.6, ease: 'power1.out' }, 1.1);

  // Ao rolar: parallax e escurecimento.
  gsap.timeline({
    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
  })
    .fromTo(photo, { yPercent: 0 }, { yPercent: 14, ease: 'none', immediateRender: false }, 0)
    .fromTo(word, { yPercent: 0 }, { yPercent: -18, ease: 'none', immediateRender: false }, 0)
    .fromTo(hero, { '--dim': 0 }, { '--dim': 1, ease: 'none', immediateRender: false }, 0);

  return () => timer && timer.kill();
}

export { ScrollTrigger };
