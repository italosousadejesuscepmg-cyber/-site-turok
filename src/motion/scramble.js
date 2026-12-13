import { gsap } from 'gsap';

const SIGNS = '#%&*+=<>01·×';
const NBSP = ' ';
const KEEP = /[\s\-]/;

function collect(el) {
  if (el._nodes) return el._nodes;
  const nodes = [];
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walk.nextNode())) nodes.push({ node: n, text: n.nodeValue });
  el._nodes = nodes;
  el._total = nodes.reduce((s, x) => s + x.text.length, 0);
  return nodes;
}

function frame(el, t) {
  const nodes = collect(el);
  const total = Math.max(1, el._total);
  let k = 0;
  for (const { node, text } of nodes) {
    let out = '';
    for (let i = 0; i < text.length; i++, k++) {
      const c = text[i];
      if (KEEP.test(c)) { out += c; continue; }
      const at = (k / total) * 0.75;
      if (t >= at + 0.25) out += c;
      else if (t >= at) out += SIGNS[(Math.random() * SIGNS.length) | 0];
      else out += NBSP;
    }
    node.nodeValue = out;
  }
}

export function print(el, { delay = 0, duration = 0.9 } = {}) {
  if (!el || el._printed) return;
  el._printed = true;
  if (document.documentElement.classList.contains('reduced')) {
    el.classList.add('is-printed');
    return;
  }
  collect(el);
  frame(el, 0);
  const o = { t: 0 };
  gsap.to(o, {
    t: 1,
    duration,
    delay,
    ease: 'none',
    onStart: () => el.classList.add('is-printed'),
    onUpdate: () => frame(el, o.t),
    onComplete: () => frame(el, 1),
  });
}

// Some (usado na troca de artistas) e permite imprimir de novo.
export function unprint(el) {
  if (!el) return;
  el._printed = false;
  el.classList.remove('is-printed');
  if (el._nodes) frame(el, 1);
}
