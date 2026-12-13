# Receitas: como as fotos da Nanquim foram feitas

Todas as fotos do site foram geradas por IA para um estúdio inventado, a partir destes prompts: o hero, o antebraço da sessão, os quatro retratos, os doze trabalhos e o rosto da galeria. Não há vídeo: a tatuagem que se desenha com o scroll é um shader que lê mapas calculados de **uma foto só** (`sessao`).

**Antes de tudo:** num estúdio de verdade, os retratos dos artistas e as fotos dos trabalhos têm que ser reais. Foto gerada nunca entra como tatuagem feita pelo estúdio nem como rosto de artista. Use estas receitas para:
- a foto da sessão (é uma peça de demonstração do processo, não um trabalho de cliente);
- a foto do hero e o rosto da galeria, se você não tiver fotos do estúdio nesse clima;
- um rascunho do site enquanto as fotos reais não chegam.

Os prompts estão em inglês porque os geradores entendem melhor.

## Do que você precisa

- **Um gerador de imagem**: ChatGPT (imagens), Gemini, Midjourney ou outro. Não precisa de foto de referência: cada prompt descreve a cena inteira.
- Custo: as 19 imagens cabem na cota normal de um plano pago de gerador de imagem; por API, cada uma sai por alguns centavos de dólar.
- Para a sessão: Python 3 com Pillow (`pip install Pillow`). O script `fonte/processa.py` vem no pacote.

## Passo a passo

1. **Sessão** (`sessao`). A peça principal. O prompt pede um antebraço de cima, na diagonal (punho no canto de baixo à esquerda), sobre fundo preto, luz difusa, pele lisa, com uma tatuagem fine line pronta: só linhas pretas finas e um pontilhado leve, sem preenchimento chapado nem cor. Para outro desenho, troque só a frase que descreve a tatuagem ("a single long-stemmed carnation...") e mantenha todo o resto. Gere em 1536 × 1024.
   - Salve como `fonte/sessao.jpg` e rode, da raiz do projeto, `python3 fonte/processa.py sessao`. Em uns 10 segundos ele grava os cinco mapas em `public/sessao/` e imprime quantas linhas e pontos achou (a foto da demo dá "1 linhas, 304 pontos").
   - Zero linhas ou centenas de linhas: a foto não serve (sombra chapada, luz desigual, tinta clara demais, preenchimento sólido). Gere de novo; não mexa no shader.
   - Depois, peça para a IA do seu editor reescrever a frase da sessão ("Um cravo fine line no antebraço...") e as horas do relógio para baterem com o desenho novo.
2. **Hero** (`hero`). O tatuador sob luz vermelha, 1536 × 1024, com o canto de cima à esquerda e a base escuros (é onde fica o texto). O site usa 3072 e 1536 px de largura: amplie a de 1536 com um ampliador de imagem (Real-ESRGAN, Upscayl ou o do próprio gerador) para ter a de 3072, ou use só a de 1536 nos dois tamanhos.
3. **Rosto da galeria** (`rosto`). Perfil em preto e branco de alto contraste, quadrado. O site transforma em pontos vermelhos (filtro `#limiar`), então só a luz e o contraste importam.
4. **Retratos dos artistas** (`p-juno`, `p-bento`, `p-odara`, `p-caio`). Só para rascunho. Os quatro dividem o mesmo começo (estilo de foto de filme 35 mm, do peito para cima) e mudam no "Subject". No site real, use os retratos dos seus artistas.
5. **Trabalhos** (`w01-juno` a `w12-caio`). Só para rascunho. Todos dividem o mesmo começo (close da pele, fundo quase preto, luz de lado, grão de filme) e mudam no "Subject". No site real, use as fotos dos trabalhos do estúdio.

Formatos que o site espera: JPEG com croma cheio (4:4:4), qualidade 86, nunca WebP (faz blocos nos pretos e vermelhos escuros). Retratos e trabalhos em pé com 1024 × 1536; trabalhos deitados com 1024 × 683; rosto com 900 × 900; hero com 3072 × 2048 e 1536 × 1024. Os mapas da sessão (`tinta.png`, `halo.png`, `risco.png`) guardam números nos canais de cor: nunca otimize, recomprima ou converta esses arquivos. A IA do seu editor converte e redimensiona as fotos.

## Sem foto nova da sessão

A sessão continua funcionando com o cravo da demo: ela mostra o processo (decalque, traço, sombra, cura), não um trabalho de cliente. Sem WebGL no aparelho, a seção já mostra a foto pronta parada (`final.jpg`).
