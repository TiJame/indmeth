// Gera ícones e imagens a partir dos vetores em docs/marca. Rodar com: npm run marca
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const ler = (n) => readFile(`docs/marca/${n}.svg`, 'utf8');
const medida = (svg) => svg.match(/viewBox="([\d.-]+) ([\d.-]+) ([\d.-]+) ([\d.-]+)"/).slice(1).map(Number);
/** Centraliza o desenho num fundo de cor lisa. `ocupa` é a fração da largura. */
const quadro = (svg, l, a, cor, ocupa) => {
  const [, , w, h] = medida(svg);
  const lw = l * ocupa;
  const lh = (lw * h) / w;
  const dentro = svg.replace('<svg ', `<svg x="${(l - lw) / 2}" y="${(a - lh) / 2}" width="${lw}" height="${lh}" `);
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${l}" height="${a}">${cor ? `<rect width="100%" height="100%" fill="${cor}"/>` : ''}${dentro}</svg>`);
};
const png = (svg) => sharp(svg).png({ compressionLevel: 9 }).toBuffer();

await mkdir('public/marca', { recursive: true });
const simbolo = await ler('simbolo');
const negativo = await ler('simbolo-negativo');
const logo = await ler('logo');

await writeFile('public/favicon.svg', quadro(simbolo, 64, 64, '', 1).toString().replace('width="64" height="64">', 'viewBox="0 0 64 64">'));
const p32 = await png(quadro(simbolo, 32, 32, '', 1));
const cab = Buffer.alloc(22);
cab.writeUInt16LE(1, 2); cab.writeUInt16LE(1, 4); cab.writeUInt8(32, 6); cab.writeUInt8(32, 7);
cab.writeUInt16LE(1, 10); cab.writeUInt16LE(32, 12); cab.writeUInt32LE(p32.length, 14); cab.writeUInt32LE(22, 18);
await writeFile('public/favicon.ico', Buffer.concat([cab, p32]));

await writeFile('public/apple-touch-icon.png', await png(quadro(simbolo, 180, 180, '#ffffff', 0.7)));
await writeFile('public/marca/icone-192.png', await png(quadro(simbolo, 192, 192, '#ffffff', 0.7)));
await writeFile('public/marca/icone-512.png', await png(quadro(simbolo, 512, 512, '#ffffff', 0.6)));
await writeFile('public/marca/simbolo-claro.png', await png(quadro(negativo, 176, 176, '#0a1633', 0.72)));
await writeFile('public/marca/compartilhar-pt.png', await png(quadro(logo, 1200, 630, '#ffffff', 0.66)));
await writeFile('public/marca/compartilhar-en.png', await png(quadro(logo.replaceAll('#01A2E8"', '#0A1633"'), 1200, 630, '#ffffff', 0.66)));
await writeFile('public/site.webmanifest', JSON.stringify({
  name: 'IndMeth', short_name: 'IndMeth', start_url: '/', display: 'browser', background_color: '#ffffff', theme_color: '#ffffff',
  icons: [192, 512].map((s) => ({ src: `/marca/icone-${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose: 'any maskable' })),
}));
