// Ajusta a palavra gigante à largura do bloco.
export function fitWords(selector = '.hero__word, .contato__title, .footer__word') {
  document.querySelectorAll(selector).forEach((el) => {
    const inner = el.querySelector('.word__inner');
    if (!inner) return;
    inner.style.fontSize = '100px';
    const measured = inner.getBoundingClientRect().width;
    const box = el.clientWidth;
    if (measured > 0 && box > 0) inner.style.fontSize = `${(100 * box) / measured}px`;
  });
}
