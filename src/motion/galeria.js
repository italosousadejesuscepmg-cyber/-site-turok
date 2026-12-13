import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { setInk, setHover, inkTo, LAST } from './ink.js';

export function initGaleria(reduced, mm, scrollTo) {
  const section = document.querySelector('.galeria');
  if (!section) return;
  const stage = section.querySelector('.galeria__stage');
  const rail = section.querySelector('.galeria__rail');
  const track = section.querySelector('.galeria__track');
  const works = [...section.querySelectorAll('.work')];
  const pager = [...section.querySelectorAll('.galeria__pager li')];
  const rosto = section.querySelector('.galeria__rosto');
  const clear = section.querySelector('.galeria__clear');

  // Hover só de mouse: limiar vermelho entra manchando.
  works.forEach((w) => {
    setHover(w, 0);
    const o = { f: 0 };
    let tw;
    w.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      w.classList.add('is-hover');
      if (reduced) { setHover(w, LAST); return; }
      tw && tw.kill();
      tw = gsap.to(o, { f: LAST, duration: 0.5, ease: 'power1.inOut', onUpdate: () => setHover(w, o.f) });
    });
    w.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse') return;
      tw && tw.kill();
      if (reduced) { w.classList.remove('is-hover'); setHover(w, 0); return; }
      tw = gsap.to(o, {
        f: 0, duration: 0.4, ease: 'power1.inOut',
        onUpdate: () => setHover(w, o.f),
        onComplete: () => w.classList.remove('is-hover'),
      });
    });
  });

  // Filtro por artista.
  const filter = (who) => {
    if (!who) {
      section.classList.remove('is-filtered');
      works.forEach((w) => w.classList.remove('is-match'));
      clear.hidden = true;
      return;
    }
    section.classList.add('is-filtered');
    works.forEach((w) => w.classList.toggle('is-match', w.dataset.artist === who));
    clear.querySelector('[data-who]').textContent = who.replace(/^artista(\d)$/, 'artista $1');
    clear.hidden = false;
  };
  document.querySelectorAll('[data-filter]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      filter(a.dataset.filter);
      scrollTo(section);
    });
  });
  clear.addEventListener('click', () => filter(null));

  if (reduced) {
    works.forEach((w) => setInk(w, LAST));
  } else {
    works.forEach((w) => setInk(w, 0));
  }

  mm.add('(min-width: 821px)', () => {
    const dist = () => {
      const pad = parseFloat(getComputedStyle(rail).paddingLeft) || 0;
      return Math.max(0, track.scrollWidth + pad - rail.clientWidth);
    };
    let page = -1;
    const pan = gsap.to(track, {
      x: () => -dist(),
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: () => '+=' + (dist() + innerHeight * 0.35),
        pin: stage,
        scrub: reduced ? false : 0.6,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const p = Math.min(3, Math.floor(self.progress * 4 * 0.999));
          if (p !== page) { page = p; pager.forEach((li, i) => li.classList.toggle('is-active', i === p)); }
        },
      },
    });

    if (!reduced) {
      // Fotos da primeira tela entram juntas; as outras ao chegar pela direita.
      const firstScreen = works.filter((w) => w.getBoundingClientRect().left - track.getBoundingClientRect().left < rail.clientWidth);
      ScrollTrigger.create({
        trigger: section,
        start: 'top 55%',
        once: true,
        onEnter: () => firstScreen.forEach((w) => inkTo(w, LAST, { duration: 1.05, delay: Math.random() * 0.35, from: 0 })),
      });
      works.filter((w) => !firstScreen.includes(w)).forEach((w) => {
        ScrollTrigger.create({
          trigger: w,
          containerAnimation: pan,
          start: 'left 95%',
          once: true,
          onEnter: () => inkTo(w, LAST, { duration: 1.1, from: 0 }),
        });
      });
      gsap.fromTo(rosto, { clipPath: 'inset(0 0 100% 0)' }, {
        clipPath: 'inset(0 0 0% 0)', duration: 1.4, ease: 'expo.out',
        scrollTrigger: { trigger: section, start: 'top 60%', once: true },
      });
    }
    return () => gsap.set(track, { clearProps: 'transform' });
  });

  mm.add('(max-width: 820px)', () => {
    if (reduced) return;
    works.forEach((w) => {
      ScrollTrigger.create({
        trigger: w,
        start: 'top 88%',
        once: true,
        onEnter: () => inkTo(w, LAST, { duration: 1, from: 0 }),
      });
    });
  });
}
