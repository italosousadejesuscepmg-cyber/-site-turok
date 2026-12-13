import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { setInk, inkStep, inkTo, LAST } from './ink.js';
import { print, unprint } from './scramble.js';

export function initArtistas(reduced, mm) {
  const section = document.querySelector('.artistas');
  if (!section) return;
  const stage = section.querySelector('.artistas__stage');
  const pairs = [...section.querySelectorAll('.pair')];
  const pager = [...section.querySelectorAll('.artistas__pager li')];

  const parts = (pair) => ({
    figs: [...pair.querySelectorAll('.ink')],
    names: [...pair.querySelectorAll('.artist__name > span')],
    prints: [...pair.querySelectorAll('[data-print]')],
    rest: [...pair.querySelectorAll('.tick, .artist__link, .artist__tag')],
  });
  const A = parts(pairs[0]);
  const B = parts(pairs[1]);

  let active = 0;
  const setActive = (i, withText = false) => {
    if (i === active) return;
    active = i;
    pairs.forEach((p, k) => p.classList.toggle('is-active', k === i));
    pager.forEach((p, k) => p.classList.toggle('is-active', k === i));
    if (!withText) return;
    const on = i === 0 ? A : B;
    const off = i === 0 ? B : A;
    off.prints.forEach(unprint);
    on.prints.forEach((p, k) => print(p, { delay: k * 0.12 }));
  };

  mm.add('(min-width: 821px)', () => {
    if (reduced) {
      [...A.figs, ...B.figs].forEach((f) => setInk(f, LAST));
      gsap.set(pairs[1], { autoAlpha: 0 });
      A.prints.forEach((p) => print(p));
      ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: '+=120%',
        pin: stage,
        onUpdate: (self) => {
          const i = self.progress > 0.5 ? 1 : 0;
          gsap.set(pairs[0], { autoAlpha: i ? 0 : 1 });
          gsap.set(pairs[1], { autoAlpha: i ? 1 : 0 });
          setActive(i, true);
        },
      });
      return () => gsap.set(pairs, { clearProps: 'all' });
    }

    [...A.figs, ...B.figs].forEach((f) => setInk(f, 0));
    gsap.set([...A.names, ...B.names], { yPercent: 110 });
    gsap.set([...A.rest, ...B.rest], { autoAlpha: 0 });

    // Entrada do par A enquanto a seção sobe.
    const enter = gsap.timeline({
      scrollTrigger: { trigger: section, start: 'top 85%', end: 'top 12%', scrub: true },
    });
    A.figs.forEach((f, i) => enter.fromTo(...inkStep(f, 0, LAST, { duration: 0.8 }), i * 0.1));
    enter.fromTo(A.names, { yPercent: 110 }, { yPercent: 0, duration: 0.45, ease: 'power2.out', immediateRender: false }, 0.45)
      .fromTo(A.rest, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2, immediateRender: false }, 0.65)
      .set({}, {}, 1.1);
    ScrollTrigger.create({
      trigger: section,
      start: 'top 45%',
      once: true,
      onEnter: () => { if (active === 0) A.prints.forEach((p, k) => print(p, { delay: k * 0.12 })); },
    });

    // Troca seguindo o scroll.
    const swap = gsap.timeline({ defaults: { ease: 'none' } });
    A.figs.forEach((f, i) => swap.fromTo(...inkStep(f, LAST, 0, { duration: 0.16 }), 0.28 + i * 0.02));
    swap.fromTo(A.names, { yPercent: 0 }, { yPercent: -110, duration: 0.1, ease: 'power2.in', immediateRender: false }, 0.28)
      .fromTo(A.rest, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.06, immediateRender: false }, 0.28);
    B.figs.forEach((f, i) => swap.fromTo(...inkStep(f, 0, LAST, { duration: 0.16 }), 0.36 + i * 0.02));
    swap.fromTo(B.names, { yPercent: 110 }, { yPercent: 0, duration: 0.12, ease: 'power2.out', immediateRender: false }, 0.44)
      .fromTo(B.rest, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.08, immediateRender: false }, 0.48)
      .set({}, {}, 1);

    let shownA = true;
    let shownB = false;
    ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: '+=200%',
      pin: stage,
      scrub: true,
      animation: swap,
      onUpdate: (self) => {
        const p = self.progress;
        const i = p > 0.42 ? 1 : 0;
        if (i !== active) setActive(i);
        // textos: A some a 0,28; B imprime a 0,48
        const textA = p < 0.28;
        const textB = p >= 0.48;
        if (textA !== shownA) { shownA = textA; A.prints.forEach((el, k) => (textA ? print(el, { delay: k * 0.12 }) : unprint(el))); }
        if (textB !== shownB) { shownB = textB; B.prints.forEach((el, k) => (textB ? print(el, { delay: k * 0.12 }) : unprint(el))); }
      },
    });

    return () => {
      gsap.set([...A.names, ...B.names, ...A.rest, ...B.rest, ...A.prints, ...B.prints], { clearProps: 'all' });
    };
  });

  // Celular: cartões em fila, máscara ao chegar.
  mm.add('(max-width: 820px)', () => {
    const figs = [...A.figs, ...B.figs];
    if (reduced) {
      figs.forEach((f) => setInk(f, LAST));
      section.querySelectorAll('[data-print]').forEach((p) => print(p));
      return;
    }
    figs.forEach((f) => setInk(f, 0));
    section.querySelectorAll('.artist').forEach((card) => {
      ScrollTrigger.create({
        trigger: card,
        start: 'top 80%',
        once: true,
        onEnter: () => {
          card.querySelectorAll('.ink').forEach((f, i) => inkTo(f, LAST, { duration: 1, delay: i * 0.08, from: 0 }));
          card.querySelectorAll('[data-print]').forEach((p, i) => print(p, { delay: 0.3 + i * 0.12 }));
        },
      });
    });
  });
}
