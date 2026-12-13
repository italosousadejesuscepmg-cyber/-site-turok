// [preencher] WhatsApp da Turok Tattoo, só números com DDI e DDD (ex.: '5561999999999').
// Vazio: o botão abre o WhatsApp e a pessoa escolhe o contato.
const ZAP = '';
const MARCA = 'Turok';

const ART = {
  diogo: 'com o Diogo',
  artista2: 'com o Artista 2',
  artista3: 'com o Artista 3',
  qualquer: 'com quem tiver agenda antes',
};
const LUGAR = {
  antebraco: 'no antebraço',
  braco: 'no braço',
  costas: 'nas costas',
  costela: 'na costela',
  perna: 'na perna',
  pescoco: 'no pescoço',
  outro: 'em outro lugar',
};
const TAMANHO = {
  p: 'até 5 cm',
  m: 'de 5 a 15 cm',
  g: 'de 15 a 30 cm',
  f: 'fechando a região',
};

export function initContato() {
  const form = document.getElementById('pedido');
  if (!form) return;
  const out = form.querySelector('.pedido__msg');
  const hidden = form.querySelector('input[name="text"]');

  const mensagem = () => {
    const d = new FormData(form);
    const ideia = String(d.get('ideia') || '').trim();
    let m = `Oi, ${MARCA}! Quero tatuar ${ART[d.get('quem')]}, ${LUGAR[d.get('onde')]}, ${TAMANHO[d.get('tamanho')]}.`;
    if (ideia) m += ` A ideia: ${ideia}`;
    return m;
  };
  const update = () => {
    const m = mensagem();
    out.textContent = m;
    hidden.value = m;
  };
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    window.open(`https://wa.me/${ZAP}?text=${encodeURIComponent(mensagem())}`, '_blank', 'noopener');
  });
  update();
}
