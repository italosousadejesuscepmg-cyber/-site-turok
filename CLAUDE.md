# Guia do projeto — Nanquim

(Salve como `CLAUDE.md` na raiz do projeto se você usa o Claude Code, ou como `AGENTS.md` se usa o Codex, o Cursor ou outro agente. O conteúdo é o mesmo.)

Guia do site da Nanquim (casa de tatuagem autoral em Belo Horizonte). Leia antes de mexer em qualquer arquivo. O prompt descreve o site; este guia guarda as regras e os números que fazem ele ficar bom.

## O que não pode se perder
1. **A sessão é a tatuagem sendo feita na própria foto.** O shader mostra cada pixel de tinta quando o "tempo da agulha" passa da ordem gravada em `tinta.png`: a linha corre pelo traço, do punho até a flor, e o pontilhado vem depois. Nunca troque por um `clip-path`, uma cortina varrendo ou um crossfade entre `limpa.jpg` e `final.jpg`.
2. **Uma máscara de tinta só.** Toda foto entra manchando com o mesmo sprite (`public/tex/tinta.png`) e a franja vermelha à frente. Nada de fade genérico ou slide.
3. **Vermelho é acento.** `#e0261c` só em fio curto, ponto, etiqueta, número de etapa e limiar das fotos. O fundo é sempre quase preto.
4. **Três fontes, papéis fixos:** Inter (a marca "nanquim", sempre em minúsculas, e os nomes dos artistas), Archivo larga 125% (títulos de seção em caixa alta e o relógio), Roboto Mono (todo o resto). Nunca uma quarta.
5. **Tom seco, de ateliê.** Frases curtas e fatos. Não invente prêmios, depoimentos ou número de seguidores.

## Design system (`src/styles/tokens.css`)
```css
--bg: #0a0909;  --bg-2: #131111;  --ink: #ece7de;  --muted: #8d867d;
--line: rgba(236, 231, 222, 0.16);  --red: #e0261c;  --red-deep: #5c0d09;  --stencil: #5b4fa8;
--f-brand: 'Inter Variable', 'Helvetica Neue', Arial, sans-serif;
--f-wide: 'Archivo Variable', 'Arial Black', sans-serif;
--f-mono: 'Roboto Mono Variable', ui-monospace, Menlo, monospace;
--fs-caps: clamp(10.5px, 0.78vw, 12.5px);  --fs-mono: clamp(12px, 0.9vw, 14px);  --track-caps: 0.18em;
--gutter: clamp(16px, 4.2vw, 64px);  --nav-h: clamp(64px, 6.4vw, 92px);  --gap: clamp(8px, 1.1vw, 18px);
--ease-out: cubic-bezier(0.22, 1, 0.36, 1);  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
```
- `.caps`: mono 400, `--fs-caps`, entrelinha 1,75, tracking `--track-caps`, caixa alta. É a voz do site.
- `.wide`: Archivo, `font-stretch: 125%`, 900, caixa alta, tracking −0,02em, entrelinha 0,82.
- Marca: Inter com `font-variation-settings: 'opsz' 32`, 900, tracking −0,065em, entrelinha 0,74. Nomes dos artistas: 800, tracking −0,045em.
- Fio (`.tick`): 34 × 1 px, off-white a 80% ou vermelho. Paginação (`.pager`): mono cinza; o ativo off-white com `margin-bottom: 0.9em` e um `::after` vermelho de 2,2em × 1 px que cresce de `scaleX(0)` em 0,5 s.
- Botões: pílula de 44 px, `padding: 0 28px`, mono 500 caixa alta. `.btn--light` (fundo `--ink`, letra `#111`, hover vermelho) e `.btn--red` (contorno vermelho, hover cheio).
- **Grão:** `div.grain` fixo, `inset: -60%`, `z-index: 60`, `pointer-events: none`, opacidade 0,075, `mix-blend-mode: screen`, fundo SVG em data URI (`feTurbulence fractalNoise`, `baseFrequency .9`, 3 oitavas, `stitchTiles`, `feColorMatrix` que deixa só pontos brancos), animado com `steps(6)` em 0,9 s entre translações de ±4%.
- **Carimbo:** `.word__inner` e `.wide > .line > span` recebem `mask-image: url('/tex/carimbo.png')` com `mask-size: 520px` (repetindo), também com o prefixo `-webkit-`.

## A sessão — números

### Texturas (`src/motion/sessao-gl.js`)
- Contexto WebGL 1: `canvas.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' })`. Um triângulo de tela cheia (`[-1,-1, 3,-1, -1,3]`).
- Os cinco mapas de `/sessao/` carregam em paralelo com `fetch` → `blob` → `createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })`, e antes do upload `gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)` e `gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)`. **A ordem de desenho mora nos canais**: qualquer conversão de cor estraga os números.
- `tinta.png` (tD) e `halo.png` (tH) com filtro **NEAREST** (interpolar ordem cria ordem falsa entre pixels); `final.jpg` (tF), `limpa.jpg` (tC) e `risco.png` (tS) com LINEAR. Todos `CLAMP_TO_EDGE`.
- Nunca recomprima, otimize ou converta esses PNGs (pngquant, WebP, "otimizador de imagem" da hospedagem). O Vite copia `public/` como está.

### O shader (fragment)
```glsl
precision highp float;
uniform sampler2D tF, tC, tD, tH, tS;
uniform vec2 uRes, uImg, uFocus;
uniform float uRot, uZoom, uReveal, uStencil, uT, uWipe, uRed, uLamp, uTime, uFade;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
float order(vec4 d) { return (d.r * 65280.0 + d.g * 255.0) / 65535.0; }
void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 img = uRot > 0.5 ? uImg.yx : uImg;
  float s = max(uRes.x / img.x, uRes.y / img.y) * uZoom;
  vec2 D = img * s;
  vec2 q = (px - (uRes - D) * uFocus) / D;           // uv na orientação da tela
  vec2 uv = uRot > 0.5 ? vec2(q.y, 1.0 - q.x) : q;    // uv na foto (girada 90° no retrato)
  vec3 bg = vec3(0.039, 0.035, 0.035);
  vec3 F = texture2D(tF, uv).rgb, C = texture2D(tC, uv).rgb;
  vec4 d = texture2D(tD, uv), h = texture2D(tH, uv);
  float st = texture2D(tS, uv).r;
  // traço: o pixel aparece quando o tempo da agulha passa da ordem dele
  float o = order(d), m = d.b;
  float drawn = clamp((uT - o) / 0.006, 0.0, 1.0);
  vec3 col = mix(mix(F, C, m), F, drawn);
  // pele irritada em volta do traço já feito
  float hd = clamp((uT - order(h)) / 0.03, 0.0, 1.0);
  col = mix(col, col * vec3(1.1, 0.83, 0.8), h.b * hd * uRed * 0.55);
  // decalque roxo: varre do punho até a flor, some sob a tinta e na limpeza
  float along = (uv.x + 1.0 - uv.y) * 0.5;
  float sw = smoothstep(along - 0.06, along, uStencil * 1.1 - 0.05);
  col = mix(col, col * vec3(0.5, 0.42, 0.86), st * sw * (1.0 - drawn * m) * (1.0 - uWipe) * 0.62);
  // ponta da agulha: brilho quente nos pixels que acabaram de receber tinta
  col += vec3(1.0, 0.55, 0.45) * m * clamp(1.0 - (uT - o) / 0.004, 0.0, 1.0) * drawn * 0.35;
  // luz de trabalho avermelhada durante a sessão
  col *= mix(vec3(1.0), vec3(1.05, 0.9, 0.87), uLamp);
  // a foto some no preto pelas bordas
  float edge = smoothstep(0.0, 0.2, q.x) * smoothstep(0.0, 0.08, 1.0 - q.x) * smoothstep(0.0, 0.1, q.y) * smoothstep(0.0, 0.1, 1.0 - q.y);
  col = mix(bg, col, edge);
  // escurece onde o texto fica (canto de cima à esquerda e faixa de baixo), só no desktop
  vec2 sc = px / uRes;
  col *= 1.0 - uFade * (smoothstep(0.55, 0.0, sc.x) * smoothstep(0.62, 0.1, sc.y) * 0.55 + smoothstep(0.72, 1.0, sc.y) * 0.45);
  // entrada: a foto mancha do preto, com franja vermelha à frente
  float n = fbm(q * 3.2 + 7.0) * 0.75 + (1.0 - along) * 0.25;
  float r = uReveal * 1.2;
  float a = smoothstep(n, n + 0.035, r);
  float fr = smoothstep(n - 0.09, n - 0.01, r) * (1.0 - a);
  col = mix(bg, col, a) + vec3(0.88, 0.15, 0.11) * fr * 0.9;
  // grão
  col += (hash(px + fract(uTime) * 91.0) - 0.5) * 0.06;
  gl_FragColor = vec4(col, 1.0);
}
```

### Enquadramento (no resize)
- `dpr = min(devicePixelRatio, 2)`; o canvas mede `clientWidth/Height × dpr`; `gl.viewport` e `uRes` com esse tamanho. `uImg` = tamanho do `final.jpg` (1536 × 1024).
- `retrato = h > w × 1.05`. `iw, ih` = (1024, 1536) no retrato, (1536, 1024) na paisagem. `cover = max(w/iw, h/ih)`; `escala = retrato ? w/iw : h × 1.04 / ih`; `uZoom = escala / cover`.
- Paisagem: `uRot 0`, `uFocus (1.0, 0.42)` (encosta à direita, um pouco acima do meio), `uFade 1`. Retrato: `uRot 1`, `uFocus (0.5, 0.5)`, `uFade 0`.

### Linha do tempo (`src/motion/sessao.js`)
Estado `{ reveal, stencil, t, wipe, red, lamp }`, todos começando em 0. Timeline pausada, `ease: 'none'` por padrão, com duração total 1 (`.set({}, {}, 1)` no fim), ligada ao pin:

| propriedade | de → para | começa | dura | curva |
|---|---|---|---|---|
| reveal | 0 → 1 | 0 | 0,12 | power1.out |
| stencil | 0 → 1 | 0,05 | 0,13 | none |
| lamp | 0 → 1 | 0,17 | 0,05 | none |
| red | 0 → 1 | 0,20 | 0,14 | none |
| t (linhas) | 0 → 0,665 | 0,20 | 0,40 | none |
| t (pontos) | 0,665 → 1,002 | 0,60 | 0,18 | none |
| wipe | 0 → 1 | 0,73 | 0,06 | none |
| red e lamp | → 0 | 0,81 | 0,12 | power1.inOut |

- Pin: `ScrollTrigger.create({ trigger: section, start: 'top top', end: '+=380%', pin: stage, pinSpacing: true, anticipatePin: 1, scrub: 0.6, animation: tl, onUpdate: (self) => hud(self.progress) })`. `stage` é o `div` interno de `100vh` (`100svh` no celular), `overflow: hidden`, fundo `--bg`.
- Etapa: `p < 0.2` → 01, `< 0.6` → 02, `< 0.8` → 03, senão 04. Troca `is-active` nas etapas e na paginação.
- Relógio: minutos interpolados entre os pares (0,05; 0), (0,2; 35), (0,6; 170), (0,8; 260), escritos `HH:MM` (`padStart`). Na etapa 04: "21 dias" e a unidade "depois, curada" (antes, "de sessão").
- Desenho: um `IntersectionObserver` (`rootMargin: '20% 0px'`) marca se a seção está visível; `gsap.ticker.add((t) => visible && gl.render(estado, t))`. `uTime` só move o grão.
- Sem WebGL (ou erro no shader): `console.warn`, classe `no-gl` na seção, o canvas some e aparece o `<img class="sessao__fallback" src="/sessao/final.jpg">` (`object-fit: contain`, `object-position: 100% 50%`).
- Movimento reduzido: `tl.progress(1)`, o pin sem `scrub` e sem `animation`; o `onUpdate` continua trocando etapas e relógio.

### Trocar a foto da sessão
Os mapas prontos já estão em `public/sessao/`. Para outro desenho:
1. Uma foto 1536 × 1024: antebraço na diagonal, do canto de baixo à esquerda (punho) ao de cima à direita, sobre fundo preto fosco, luz difusa e uniforme, pele lisa sem pelo nem pinta, terço esquerdo escuro. Nela, **uma tatuagem fine line pronta**: linhas pretas finas e um pontilhado leve, sem preenchimento chapado nem cor. Pessoa fictícia, sem rosto, sem texto.
2. Salve como `fonte/sessao.jpg`, rode `pip install Pillow` e, da raiz do projeto, `python3 fonte/processa.py sessao` (uns 10 segundos). Ele grava `final.jpg`, `limpa.jpg`, `tinta.png`, `halo.png` e `risco.png` em `public/sessao/` e imprime quantas linhas e pontos achou (a foto original dá "1 linhas, 304 pontos, 91902 px de tinta").
3. Se achar zero linhas, ou centenas, a foto não serve (sombra chapada, luz desigual, tinta muito clara). Troque a foto, não o shader.
4. Atualize os textos da sessão (o desenho, as horas) para bater com a peça nova.
`python3 fonte/processa.py tinta` e `carimbo` refazem o sprite da máscara e a textura de carimbo (o ruído sai diferente a cada vez).

## Máscara de tinta — números (`src/motion/ink.js`)
- Sprite `public/tex/tinta.png`: 2160 × 1440, 6 colunas × 4 linhas de quadros de 360 px; alfa = visível; quadro 0 vazio, 23 cheio, cada quadro cobre a mesma fração da área.
- CSS: `mask-size: 600% 400%`, `mask-repeat: no-repeat`; o quadro `i` fica em `mask-position: ((i % 6) / 5 × 100)% (floor(i / 6) / 3 × 100)%`. Use também os `-webkit-mask-*`.
- `figure.ink`: `position: relative; overflow: hidden; background: var(--bg-2)`. A `img` (cover, `z-index: 1`) e um `span.ink__edge` (`position: absolute; inset: 0; z-index: 0; background: var(--red)`) usam a mesma máscara; a franja usa o quadro `i + 2` (0 quando `i` é 0), então o vermelho chega antes e a foto vem por cima.
- Animar: um tween do GSAP num número `f` de 0 a 23 e, no `onUpdate`, o quadro `round(f)`. Durações: miniatura do hero 1,1 s; galeria 1,0–1,1 s; cartões no celular 1 s (0,08 s entre fotos); hover só a camada vermelha, sem franja, 0,5 s para entrar e 0,4 s para sair. Curva `power1.inOut`.
- No começo do `main.js`, a classe `js` no `html`. Sem `js` ou com `reduced`: `mask-image: none` na foto e a franja escondida.

## Limiar vermelho
Filtro no `index.html` (dentro de um `<svg class="defs" aria-hidden="true" width="0" height="0">`):
```html
<filter id="limiar" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
  <feColorMatrix type="matrix" values="0.3 0.55 0.15 0 0  0.3 0.55 0.15 0 0  0.3 0.55 0.15 0 0  0 0 0 1 0" result="cinza" />
  <feTurbulence type="fractalNoise" baseFrequency="0.95" numOctaves="2" seed="7" result="ruido" />
  <feComposite in="cinza" in2="ruido" operator="arithmetic" k1="0" k2="1.55" k3="0.45" k4="-0.3" result="mix" />
  <feComponentTransfer in="mix">
    <feFuncR type="discrete" tableValues="0.035 0.035 0.32 0.88" />
    <feFuncG type="discrete" tableValues="0.03 0.03 0.05 0.15" />
    <feFuncB type="discrete" tableValues="0.03 0.03 0.04 0.11" />
  </feComponentTransfer>
</filter>
```
- Rosto da galeria: `filter: url(#limiar)`, `object-position: 50% 52%`, e duas máscaras em degradê combinadas (`mask-composite: intersect`; `-webkit-mask-composite: source-in`): da esquerda (transparente → preto em 22%) e de baixo (transparente → preto em 12%).
- Hover da galeria: uma segunda `img.work__red` com a mesma foto, `z-index: 2`, `filter: brightness(1.7) contrast(1.1) url(#limiar)`, escondida (`visibility`) até o hover.
- Recorte do contato: `hero-1536.jpg`, quadro 4:3, `object-position: 46% 55%`, `transform: scale(1.45)` com origem `46% 52%`, `filter: brightness(2.4) contrast(1.15) url(#limiar)`.
- Fios: um `<svg viewBox="0 0 100 100" preserveAspectRatio="none">` por cima, `overflow: visible`, linhas com `stroke: var(--red)`, 1 px, `vector-effect: non-scaling-stroke`, opacidade 0,8. Rosto: (0,10)–(0,6;100), (−4,38)–(56,49), (36,98)–(104,92), (64,−2)–(62,40). Contato: (8,−4)–(5,104), (−4,70)–(104,78).

## Outras seções — números
- **Palavra gigante** (`fit-word.js`, em `.hero__word`, `.contato__title` e `.footer__word`): põe `font-size: 100px`, mede a largura do `.word__inner` e aplica `100 × largura do bloco / largura medida`. Roda depois das fontes e em todo resize.
- **Hero:** palavra com `left: calc(var(--gutter) - 0.04em)`, `bottom: 6.6vh`, `width: calc(78% - var(--gutter))`; o `.word__inner` tem `overflow: hidden` e `padding: 0.06em 0.06em 0.21em 0` com `margin-bottom: -0.21em` (a perna do "q" aparece e as letras sobem de dentro). Cada letra num `span` `inline-block`. Lâmpada: `keyframes: { opacity: [0, 0.55, 0.08, 0.85, 0.3, 1] }`, 0,9 s, linear, 0,15 s de espera; letras às 0,55 s; textos imprimem às 0,75 s (0,15 s entre blocos); cidade e endereço às 1,1 s. Saída com `scrub` de `top top` a `bottom top`: `.hero__photo` (com `inset: -4% 0`) `yPercent: 14`, a palavra `yPercent: -18` e a variável `--dim` de 0 a 1, que controla um `::before` com fundo `--bg` e opacidade `dim × 0.75`. Miniatura: a próxima foto vai para `z-index 3` e entra com a máscara; ao terminar, a anterior volta ao quadro 0; barras com `scaleX` 0 → 1 em 4,5 s, linear.
- **Texto que imprime** (`scramble.js`): `t` = tempo / duração (0,9 s); o caractere `k` de `total` aparece quando `t ≥ k/total × 0.75 + 0.25`, vira sinal aleatório (`#%&*+=<>01·×`) quando `t ≥ k/total × 0.75` e antes disso é ` `. Espaço, quebra e hífen ficam no lugar desde o início. Antes de imprimir, `visibility: hidden`. Fora do hero, imprime quando a seção chega a `top 58%` (0,25 s de espera).
- **Títulos `.wide`:** cada linha num `.line` com `overflow: hidden`; na `.wide`, `.line { padding-top: .45em; margin-top: -.45em }` e o `span` com `padding-top: .32em; margin-top: -.32em`, senão o til de "SESSÃO" é cortado pelo `overflow` ou pela máscara de carimbo. Sobem de `yPercent: 105` em 1,2 s `expo.out` quando a seção chega a `top 62%`. "AGENDAR" sobe de `yPercent: 40` com opacidade 0 a `top 85%`.
- **Nav:** um ScrollTrigger de `0` a `max`: `is-solid` acima de 40 px; esconde (`translateY(-101%)`, 0,5 s) quando desce com velocidade > 20 e mostra quando sobe. Seção atual com ScrollTriggers `start: 'top 55%'`, `end: 'bottom 55%'`: Estúdio de `#estudio` até o fim de `#sessao`, Artistas, Trabalhos, Contato de `#contato` até o `.footer`. A pílula recebe `width = link.offsetWidth` e `translateX(link.offsetLeft)`, transição 0,6 s `--ease-out`; o link ativo ganha `aria-current`.
- **Artistas (desktop ≥ 821 px):** os dois `.pair` na mesma célula (`grid-area: 1 / 1`), o inativo com `pointer-events: none`. Entrada com `scrub` de `top 85%` a `top 12%`: máscara das fotos do par A de 0 a 23 (duração 0,8, 0,1 entre fotos), nomes de `yPercent 110` a 0 em 0,45 (0,45 s, `power2.out`), fio e link aparecem em 0,65; os textos imprimem a `top 45%`. Troca no pin de `+=200%` (`scrub: true`), em frações do pin: 0,28 fotos de A de 23 a 0 (0,16; 0,02 entre fotos), nomes de A a `yPercent -110` (0,1, `power2.in`), textos de A somem (0,06); 0,36 fotos de B de 0 a 23 (0,16; 0,02); 0,44 nomes de B sobem (0,12, `power2.out`); 0,48 textos de B aparecem (0,08). No `onUpdate`, progresso > 0,42 ativa o par B (e imprime os textos dele); voltando, reativa o A. Em timelines com `scrub`, use `fromTo` com `immediateRender: false`, senão o estado pula ao rolar para cima. Movimento reduzido: pin de `+=120%` que troca o par na metade, fotos visíveis.
- **Galeria (desktop):** `dist = track.scrollWidth − rail.clientWidth`; tween `x: () => -dist()`; pin com `end: () => '+=' + (dist() + innerHeight * 0.35)`, `scrub: 0.6`, `invalidateOnRefresh: true`; paginação `min(3, floor(progresso × 4 × 0.999))`. Faixa: `left: 0`, `right: calc(var(--gutter) + 92px)`, `bottom: 5vh`, `height: 62vh` (`--rh`); trilho com `padding-left: var(--gutter)` (sangra pela esquerda ao correr). Largura das colunas em `--rh ×` 0,62 / 0,56 / 0,58 / 0,70 / 0,62 / 0,56 / 0,62. Fotos da primeira tela entram a `top 55%` da seção (espera aleatória até 0,35 s); as outras com `containerAnimation: pan`, `start: 'left 95%'`. Fotos com `saturate(.75) contrast(1.05)`. Rosto abre com `clipPath: 'inset(0 0 100% 0)'` → inteiro, 1,4 s `expo.out`, a `top 60%`.
- **Hover só de mouse:** `pointerenter`/`pointerleave` com `e.pointerType === 'mouse'`, não `@media (hover)`: alguns notebooks e o navegador headless dizem `pointer: none`.
- **Filtro:** os links "Ver trabalhos" têm `data-filter="juno"` etc. e cada foto `data-artist`; o clique põe `is-filtered` na seção e `is-match` nas fotos do artista (as outras com opacidade 0,14 e `grayscale(1)`), mostra o botão "Só juno ✕" e rola até a galeria.
- **Galeria (celular):** sem pin; `.galeria__track { columns: 2; column-gap: 10px }`, `.col { display: contents }`, fotos com `break-inside: avoid`, `margin-bottom: 10px`, `aspect-ratio: 3/4` (4/3 nas três da segunda coluna e na segunda da terceira); legendas sempre visíveis (8,5 px); máscara ao chegar a `top 88%`.
- **Contato (`src/contato.js`):** um número só, `const ZAP = '5531990000271'`. Mensagem: `Oi, Nanquim! Quero tatuar ${quem}, ${preposição} ${onde}, ${tamanho}.` + ` A ideia: ${texto}` quando houver. `quem`: "com a Juno", "com o Bento", "com a Odara", "com o Caio"; "Tanto faz" → "com quem tiver agenda antes". Preposição: no antebraço, no braço, nas costas, na costela, na perna, no pescoço, em outro lugar. Tamanho: "até 5 cm", "de 5 a 15 cm", "de 15 a 30 cm", "fechando a região". Atualiza em `input` e `change`; o `submit` cancela o envio e abre `https://wa.me/${ZAP}?text=${encodeURIComponent(mensagem)}` em nova aba. O `form` também tem `action` para o `wa.me` e um `input type="hidden" name="text"`, para funcionar sem JS.
- **Rodapé:** `overflow: hidden`; a palavra com `margin-bottom: -0.1em` e `fromTo` de `yPercent: 45` a 0 com `scrub` de `top bottom` a `bottom bottom`.

## Regras de qualidade
- Mobile tão cuidado quanto desktop; nada de rolagem horizontal (`overflow-x: clip` no `body`).
- A nav nunca cobre conteúdo: transparente no topo, some ao descer, volta com fundo ao subir. O que fica fixo no topo de uma seção presa começa abaixo de `--nav-h`.
- Texto sobre foto sempre em área escura (degradê do hero, escurecimento do shader na sessão, sombra no "Corpos…").
- Hero com `preload` (`imagesrcset` + `imagesizes`) e `fetchpriority="high"`, `width`/`height` declarados; todo o resto com `loading="lazy"` e `decoding="async"`.
- 60 fps na sessão: um passe de shader, DPR no máximo 2, só desenha quando visível.
- `prefers-reduced-motion` respeitado (ver o prompt); sem JS, tudo visível.

## Armadilhas
1. **Pins antes do Lenis.** Crie todos os ScrollTriggers com pin antes de `new Lenis()`, ou chame `lenis.resize()` depois deles (e ligue `ScrollTrigger.addEventListener('refresh', () => lenis.resize())`). Se o Lenis nasce antes, ele guarda o limite de rolagem errado e a página trava no meio.
2. **Fontes antes de medir.** `await document.fonts.ready` antes de ajustar as palavras gigantes e de criar os pins; senão "nanquim" estoura a largura e os pins calculam alturas erradas.
3. **Texturas de dados.** NEAREST, sem pré-multiplicação, sem conversão de cor, PNG intocado. Sintoma de erro: a tinta aparece em blocos ou fora de ordem, ou a pele avermelha onde ainda não há traço.
4. **Acentos cortados** em títulos com máscara: ver a folga do `.line` acima.
5. **Timelines com `scrub`**: `fromTo` com `immediateRender: false`.
6. **Hover por `pointerType`**, não por media query.
7. **Celular:** `100svh` no hero e no palco da sessão e `ScrollTrigger.config({ ignoreMobileResize: true })`, senão a barra do navegador recalcula os pins a cada rolagem.
8. **Âncoras** rolam com `lenis.scrollTo(alvo)` (com `scrollIntoView` quando não há Lenis); o menu do celular para o Lenis e põe `overflow: hidden` no `html` enquanto aberto.

## Como conferir
1. `npm run build` sem erro.
2. `npm run dev` e prints headless (Playwright) em desktop 1456 × 840 e celular 390 × 844 (`deviceScaleFactor: 3`, `isMobile`, `hasTouch`). Em desenvolvimento, exponha `window.ScrollTrigger` e `window.lenis` (`if (import.meta.env.DEV)`). Para um pin `st`, role até `st.start + f × (st.end − st.start)` com `lenis.scrollTo(y, { immediate: true })` e espere ~1,5 s (scrub e texturas).
3. Tire: o hero (depois de 2 s, com a entrada pronta); a sessão em f = 0,1 (decalque roxo sobre a pele), 0,4 (linhas pela metade, pele vermelha em volta, relógio em 01:42), 0,7 (pontilhado entrando), 0,9 ("21 DIAS", pele calma); os artistas em f = 0,1 (Juno e Bento) e 0,8 (Odara e Caio); a galeria em f = 0 e 0,5; o contato; o fim da página.
4. Na sessão a 0,4: a linha preta para no meio do desenho, o roxo continua onde ainda não há tinta e o texto da esquerda está legível. Role para cima e veja a tinta voltar do mesmo jeito.
5. Mouse sobre uma foto da galeria: o limiar vermelho entra manchando. "Ver trabalhos" do Bento filtra a galeria; "Só bento ✕" desfaz.
6. Mude os chips do pedido e veja a mensagem mudar; o botão abre o WhatsApp com o texto.
7. Emule `prefers-reduced-motion: reduce`: tatuagem pronta, etapas trocando em corte, tudo legível.
8. Console sem erros; nenhuma rolagem horizontal a 390 px.

## Personalizar

O site chega como a demo da Nanquim, um estúdio inventado, com artistas, trabalhos e fotos gerados por IA. Esta seção vale sempre que a pessoa pedir uma mudança, hoje ou daqui a meses: trocar a marca, um texto, uma foto, um artista, o desenho da sessão, ou levar uma seção para outro site.

### Antes de mexer
- Se ainda não sabe o objetivo, pergunte qual destes é (uma pergunta por vez, em linguagem simples):
  1. **Ver a demo funcionando** como está, para trocar depois.
  2. **O site do meu estúdio**, com esta estrutura e estas animações.
  3. **Só algumas peças** (uma animação ou seção) para um site que já existe.
- Para o caminho 2, pergunte o que ainda não sabe: nome do estúdio, endereço e horário, WhatsApp e Instagram, quantos artistas (nome, estilo, bio, agenda e preço de cada um), as regras (sinal, mínimo, retoque, idade), e **que material a pessoa já tem** (fotos dos trabalhos, retratos dos artistas, foto do estúdio, logo). Não peça tudo de uma vez.
- Para o caminho 3, pergunte quais peças e onde fica o site de destino. Leia o código do destino antes: se for React, Next ou outro framework, adapte o módulo de `src/motion/` (a sessão é `sessao.js` + `sessao-gl.js`; a máscara é `ink.js` com `public/tex/tinta.png`) ao framework em vez de colar o HTML desta página.
- Diga com clareza o que muda só com texto e o que depende de material novo (tabela abaixo). Ninguém consegue "pôr a minha tatuagem na sessão" editando os mapas atuais: eles foram calculados a partir da foto do cravo, e outro desenho só aparece com uma foto nova processada por `fonte/processa.py` (ver "Trocar a foto da sessão" acima e `arquivos/receitas/LEIA.md`).
- Num estúdio de verdade, retrato de artista e foto de trabalho precisam ser reais. Foto gerada por IA nunca entra como tatuagem feita pelo estúdio nem como rosto de artista.

### O que muda e onde
| o quê | onde | precisa de material novo? |
|---|---|---|
| Nome, manifesto, estilos, endereço, horário, regras, rodapé, `<title>` e descrição | `index.html` (hero, menu do celular, `.contato`, `.footer`, `<head>`) | não |
| Palavra gigante ("nanquim" no hero e no rodapé, "AGENDAR") | `index.html` (`.hero__word`, `.footer__word`, `.contato__title`); `src/motion/fit-word.js` ajusta o tamanho sozinho | não |
| WhatsApp | `ZAP` em `src/contato.js`, o `action` do formulário e o link do rodapé no `index.html` | não |
| Mensagem do pedido (artistas, lugares do corpo) | `ART` e `LUGAR` em `src/contato.js` + os chips do formulário no `index.html` | não |
| Artistas (nome, etiqueta, bio, agenda, fotos) | cartões `.pair` no `index.html` (dois por tela, em dois pares); o filtro usa `data-filter` nos links e `data-artist` nas fotos da galeria; com 2, 3 ou 6 artistas, os pares e o pin mudam em `src/motion/artistas.js` | retratos e trabalhos reais |
| Galeria (12 trabalhos em 7 colunas, legendas) | `.galeria__track` no `index.html`; larguras das colunas em `src/sections/galeria.css` | fotos dos trabalhos |
| Miniatura do hero (4 trabalhos que trocam) | `[data-slide]` no `index.html`; o tempo (`STEP`) em `src/motion/hero.js` | não |
| Textos e relógio da sessão (etapas, horas, "21 dias") | etapas no `index.html` (`#sessao`); horas em `CLOCK` e a cura em `src/motion/sessao.js` | não |
| Cores | `src/styles/tokens.css` (`--bg`, `--ink`, `--red`, `--stencil`...); o fundo do shader está fixo em `bg` no fragment de `src/motion/sessao-gl.js` e o vermelho do limiar no filtro `#limiar` do `index.html` | não |
| Fontes | `@fontsource-variable/inter`, `archivo` e `roboto-mono` importadas no `src/main.js` + `--f-brand`, `--f-wide`, `--f-mono` em `tokens.css` | não |
| Tirar uma seção | apague o HTML, o import do CSS e a criação do módulo no `src/main.js`, a entrada dela na nav (`src/motion/nav.js`) e confira os pins de novo | não |
| Foto do hero e recorte do contato | `public/img/hero-3072.jpg` e `hero-1536.jpg` (o contato usa a de 1536 em limiar vermelho) | sim: foto do estúdio |
| Rosto em limiar da galeria | `public/img/rosto.jpg` | sim, ou manter |
| A tatuagem da sessão | `public/sessao/` (5 mapas) gerados de `fonte/sessao.jpg` por `fonte/processa.py sessao` | sim: foto nova (receitas) |

### Material da pessoa
Para cada peça visual, ofereça estes caminhos, do mais simples para o mais trabalhoso, e deixe a pessoa escolher:
1. **Manter a imagem da demo por enquanto** e trocar o resto. Serve para a sessão (o cravo funciona como exemplo do processo), o rosto da galeria e a foto do hero. Retratos de artistas e trabalhos da demo não podem ir ao ar num estúdio real: ponha isso no topo da lista do fim.
2. **Usar fotos que ela já tem.** O que cada vaga espera (JPEG com croma cheio 4:4:4, qualidade 86; nunca WebP, que faz blocos nos pretos e vermelhos):
   - **Retratos dos artistas**: em pé, 2:3, 1024 × 1536, do peito para cima, fundo escuro ou com pouca coisa. Ficam ao lado de dois trabalhos quase em preto e branco.
   - **Trabalhos**: em pé 2:3 (1024 × 1536) ou deitados 3:2 (1024 × 683), close da tatuagem cicatrizada, fundo escuro, luz de lado. Foto de celular com flash, fundo de banheiro ou filtro colorido quebra a galeria.
   - **Hero**: 3:2 em 3072 e 1536 px, foto do estúdio com áreas escuras no canto de cima à esquerda e na base, onde fica o texto. Luz vermelha combina com o site, mas não é obrigatória.
   - **Rosto da galeria**: quadrado, 900 × 900, alto contraste, de perfil. Vira pontos vermelhos pelo filtro.
   - **Sessão**: uma foto de antebraço com uma tatuagem fine line pronta, 1536 × 1024, braço na diagonal (punho embaixo à esquerda), fundo preto, luz difusa, pele lisa, só traço preto e pontilhado leve. Uma foto real só serve se for assim: tirada de cima, num fundo preto, com a luz uniforme. Rode `python3 fonte/processa.py sessao` e confira a contagem de linhas e pontos (ver "Trocar a foto da sessão").
   - Se a foto não serve, diga isso e proponha o caminho 3 (só para a sessão, o hero e o rosto) ou uma foto nova.
3. **Gerar com IA** seguindo `arquivos/receitas/LEIA.md`: são os prompts que fizeram cada foto da demo. Serve para a sessão, o hero e o rosto, e para rascunho enquanto as fotos reais não chegam. Retrato de artista e trabalho de tatuagem gerados nunca vão ao ar como se fossem do estúdio.
4. **Sem WebGL a sessão já mostra `final.jpg` parada** (`.sessao__fallback`, classe `no-gl`), e o movimento reduzido mostra a tatuagem pronta trocando só as etapas. Não há versão da sessão sem a foto do antebraço: se a pessoa não quer essa peça, tire a seção.

### Regras ao trocar
- As regras de qualidade e as armadilhas acima continuam valendo: a tinta corre pelo traço (nunca cortina nem crossfade), os PNGs de dados nunca são recomprimidos, a nav nunca cobre texto.
- Sessão nova: os cinco mapas saem juntos do mesmo `processa.py`; nunca troque só o `final.jpg`. Depois, reescreva o desenho na frase da sessão e as horas do relógio para baterem com a peça nova.
- Trocou um artista? Mude o nome em todos os lugares juntos: cartão, chips do formulário, `ART` em `src/contato.js`, `data-artist`/`data-filter` e as legendas da galeria.
- Nada de preço, agenda, prêmio, depoimento ou número inventado como se fosse do estúdio: o que a pessoa não informou fica marcado como `[preencher]` e entra na lista do fim.
- Depois de cada troca, rode o "Como conferir" de novo nos trechos que mudaram, e no fim liste para a pessoa o que ficou da demo (fotos, textos, o cravo da sessão) e o que falta ela mandar.
