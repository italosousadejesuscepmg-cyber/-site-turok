import { gsap } from 'gsap';

// Sprite 6 × 4: quadro 0 vazio, 23 cheio.
export const LAST = 23;
export const pos = (i) => `${((i % 6) / 5) * 100}% ${(Math.floor(i / 6) / 3) * 100}%`;

export function setInk(fig, i) {
  const f = Math.max(0, Math.min(LAST, Math.round(i)));
  fig.style.setProperty('--ink', pos(f));
  fig.style.setProperty('--edge', pos(f === 0 ? 0 : Math.min(LAST, f + 2)));
  fig._ink = f;
}

export function setHover(fig, i) {
  fig.style.setProperty('--hov', pos(Math.max(0, Math.min(LAST, Math.round(i)))));
}

// Tween livre (relógio): de um quadro a outro.
export function inkTo(fig, to, { duration = 1.1, delay = 0, from, onComplete } = {}) {
  const o = { f: from ?? fig._ink ?? 0 };
  return gsap.to(o, {
    f: to,
    duration,
    delay,
    ease: 'power1.inOut',
    onUpdate: () => setInk(fig, o.f),
    onComplete,
  });
}

// Para timelines com scrub: fromTo num proxy, sem render imediato.
export function inkStep(fig, from, to, vars = {}) {
  const o = { f: from };
  return [o, { f: from }, { f: to, ease: 'power1.inOut', immediateRender: false, ...vars, onUpdate: () => setInk(fig, o.f) }];
}

export function showAll(root = document) {
  root.querySelectorAll('.ink').forEach((f) => setInk(f, LAST));
}
