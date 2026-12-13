// Prepara as fotos reais da Turok Tattoo para o site.
// Uso (da pasta site): node ferramentas/preparar-turok.mjs
// Corta as bordas com os ícones do Instagram (contador "1/2", som) e salva JPEG 4:4:4, qualidade 86.
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fotos = path.resolve(raiz, '..', 'fotos de tatoo');
const saida = path.join(raiz, 'public', 'img', 'turok');
const A = 'WhatsApp Unknown 2026-12-13 at 15.11.48';
const B = 'WhatsApp Unknown 2026-12-13 at 15.11.50';
const C = 'WhatsApp Unknown 2026-12-13 at 15.11.53';

const TRABALHOS = {
  't01-guerreira': [A, 'WhatsApp Image 2026-12-13 at 15.11.39 (1).jpeg'],
  't02-rosa-mao': [B, 'WhatsApp Image 2026-12-13 at 15.09.58.jpeg'],
  't03-onca-flores': [B, 'WhatsApp Image 2026-12-13 at 15.09.59 (1).jpeg'],
  't04-justica': [B, 'WhatsApp Image 2026-12-13 at 15.09.59 (2).jpeg'],
  't05-fechamento': [B, 'WhatsApp Image 2026-12-13 at 15.09.59 (3).jpeg'],
  't06-gangster': [B, 'WhatsApp Image 2026-12-13 at 15.09.59.jpeg'],
  't08-onca-perna': [C, 'WhatsApp Image 2026-12-13 at 15.08.12 (1).jpeg'],
  't09-mulheres-oldschool': [C, 'WhatsApp Image 2026-12-13 at 15.08.12 (2).jpeg'],
  't10-polvo': [C, 'WhatsApp Image 2026-12-13 at 15.08.12 (3).jpeg'],
  't11-pernas': [C, 'WhatsApp Image 2026-12-13 at 15.08.12.jpeg'],
  't12-pantera-cobra': [C, 'WhatsApp Image 2026-12-13 at 15.08.13 (1).jpeg'],
  't13-pirata': [C, 'WhatsApp Image 2026-12-13 at 15.08.13 (2).jpeg'],
  't14-samurai': [C, 'WhatsApp Image 2026-12-13 at 15.08.13.jpeg'],
};

const JPG = { quality: 86, chromaSubsampling: '4:4:4', mozjpeg: true };

await mkdir(saida, { recursive: true });

for (const [nome, [pasta, arquivo]] of Object.entries(TRABALHOS)) {
  const img = sharp(path.join(fotos, pasta, arquivo));
  const { width: w, height: h } = await img.metadata();
  // tira 8% em cima e embaixo e 2% dos lados (ícones do Instagram)
  const top = Math.round(h * 0.08);
  const left = Math.round(w * 0.02);
  await img
    .extract({ left, top, width: w - left * 2, height: h - top * 2 })
    .resize({ width: 1024 })
    .jpeg(JPG)
    .toFile(path.join(saida, `${nome}.jpg`));
  console.log('ok', nome);
}

// Capa (hero): imagem gerada com o rosto do Diogo, 1536 × 1024.
// Gera a de 1536 e uma ampliada de 3072 (o site usa as duas no srcset; o contato usa a de 1536).
{
  const capa = path.join(fotos, 'capa-diogo.png');
  const img = path.join(raiz, 'public', 'img');
  await sharp(capa).resize({ width: 1536, height: 1024, fit: 'cover' }).jpeg(JPG).toFile(path.join(img, 'hero-1536.jpg'));
  await sharp(capa).resize({ width: 3072, height: 2048, kernel: 'lanczos3' }).sharpen({ sigma: 0.6 }).jpeg(JPG).toFile(path.join(img, 'hero-3072.jpg'));
  console.log('ok capa');
}

// Retrato do Diogo: a foto de perfil vem num círculo sobre fundo cinza.
// Recorta 2:3 em volta do rosto e escurece o que fica fora do círculo.
{
  const src = path.join(fotos, 'foto de perfil.jpeg');
  const cx = 558, cy = 625, r = 423;
  const box = { left: 278, top: 200, width: 560, height: 840 };
  const mask = Buffer.from(
    `<svg width="${box.width}" height="${box.height}"><defs><radialGradient id="g" cx="${cx - box.left}" cy="${cy - box.top}" r="${r}" gradientUnits="userSpaceOnUse"><stop offset="0.9" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`,
  );
  const foto = await sharp(src).extract(box).toBuffer();
  const alpha = await sharp(mask).extractChannel(0).toBuffer();
  const montado = await sharp({ create: { width: box.width, height: box.height, channels: 3, background: '#0b0a0c' } })
    .composite([{ input: await sharp(foto).joinChannel(alpha).png().toBuffer() }])
    .png()
    .toBuffer();
  await sharp(montado)
    .resize({ width: 1024, height: 1536, kernel: 'lanczos3' })
    .jpeg(JPG)
    .toFile(path.join(saida, 'p-diogo.jpg'));
  console.log('ok p-diogo');
}
