import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createSessaoGL } from './sessao-gl.js';

// (progresso do pin, minutos)
const CLOCK = [
  [0.05, 0],
  [0.2, 35],
  [0.6, 170],
  [0.8, 260],
];
const CURA = { time: '21 dias', unit: 'depois, curada' };
const UNIT = 'de sessão';

function minutesAt(p) {
  if (p <= CLOCK[0][0]) return CLOCK[0][1];
  for (let i = 1; i < CLOCK.length; i++) {
    const [p1, m1] = CLOCK[i];
    const [p0, m0] = CLOCK[i - 1];
    if (p <= p1) return m0 + ((p - p0) / (p1 - p0)) * (m1 - m0);
  }
  return CLOCK[CLOCK.length - 1][1];
}
const fmt = (m) => {
  const t = Math.floor(m);
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};

export function initSessao(reduced) {
  const section = document.querySelector('.sessao');
  if (!section) return {};
  const stage = section.querySelector('.sessao__stage');
  const canvas = section.querySelector('.sessao__canvas');
  const steps = [...section.querySelectorAll('.step')];
  const pager = [...section.querySelectorAll('.sessao__pager li')];
  const clockT = section.querySelector('.clock__time');
  const clockU = section.querySelector('.clock__unit');

  const state = { reveal: 0, stencil: 0, t: 0, wipe: 0, red: 0, lamp: 0 };
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  tl.to(state, { reveal: 1, duration: 0.12, ease: 'power1.out' }, 0)
    .to(state, { stencil: 1, duration: 0.13 }, 0.05)
    .to(state, { lamp: 1, duration: 0.05 }, 0.17)
    .to(state, { red: 1, duration: 0.14 }, 0.2)
    .to(state, { t: 0.665, duration: 0.4 }, 0.2)
    .to(state, { t: 1.002, duration: 0.18 }, 0.6)
    .to(state, { wipe: 1, duration: 0.06 }, 0.73)
    .to(state, { red: 0, lamp: 0, duration: 0.12, ease: 'power1.inOut' }, 0.81)
    .set({}, {}, 1);

  let stepIdx = -1;
  const hud = (p) => {
    const idx = p < 0.2 ? 0 : p < 0.6 ? 1 : p < 0.8 ? 2 : 3;
    if (idx !== stepIdx) {
      stepIdx = idx;
      steps.forEach((s, i) => s.classList.toggle('is-active', i === idx));
      pager.forEach((s, i) => s.classList.toggle('is-active', i === idx));
    }
    if (idx === 3) {
      clockT.textContent = CURA.time;
      clockU.textContent = CURA.unit;
    } else {
      clockT.textContent = fmt(minutesAt(p));
      clockU.textContent = UNIT;
    }
  };

  if (reduced) tl.progress(1);

  const st = ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: '+=380%',
    pin: stage,
    pinSpacing: true,
    anticipatePin: 1,
    ...(reduced ? {} : { scrub: 0.6, animation: tl }),
    onUpdate: (self) => hud(self.progress),
  });
  hud(0);

  // Desenha só perto da tela.
  let gl = null;
  let visible = false;
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; }, { rootMargin: '20% 0px' }).observe(section);

  createSessaoGL(canvas)
    .then((g) => {
      gl = g;
      gsap.ticker.add((t) => { if (visible) gl.render(state, t); });
      gl.render(state, 0);
    })
    .catch((err) => {
      console.warn('Sessão sem WebGL:', err);
      section.classList.add('no-gl');
    });

  return {
    st,
    resize: () => gl && gl.resize(),
  };
}
