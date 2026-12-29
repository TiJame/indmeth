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
// Portal: aplicativo separado, com ícone próprio.
await writeFile('public/marca/logo-claro.svg', await ler('logo-negativa'));
// Marca d'água dos cartões do portal: só o símbolo, em branco.
const formas = [...(await ler('logo-negativa')).matchAll(/<path d="([^"]+)" fill="url|<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)].map((m) => (m[1] ? `<path d="${m[1]}"/>` : `<circle cx="${m[2]}" cy="${m[3]}" r="${m[4]}"/>`)).join('');
await writeFile('public/marca/marca-dagua.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="125 340 639 445" fill="#fff">${formas}</svg>\n`);
const portal = (l, canto, ocupa) => {
  const [, , w, h] = medida(negativo), lw = l * ocupa, lh = (lw * h) / w;
  const pl = l * 0.44, pa = l * 0.135, y = (l - lh - pa - l * 0.075) / 2;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${l}" height="${l}"><defs><linearGradient id="fundo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1f5ae4"/><stop offset=".55" stop-color="#142a63"/><stop offset="1" stop-color="#0a1633"/></linearGradient></defs><rect width="${l}" height="${l}" rx="${l * canto}" fill="url(#fundo)"/>${negativo.replace('<svg ', `<svg x="${(l - lw) / 2}" y="${y}" width="${lw}" height="${lh}" `)}<rect x="${(l - pl) / 2}" y="${y + lh + l * 0.075}" width="${pl}" height="${pa}" rx="${pa / 2}" fill="#fff"/><text x="${l / 2}" y="${y + lh + l * 0.075 + pa * 0.71}" text-anchor="middle" font-family="Nunito, DejaVu Sans, sans-serif" font-weight="900" font-size="${pa * 0.6}" letter-spacing="${pa * 0.06}" fill="#0a1633">PORTAL</text></svg>`);
};
for (const [nome, l, canto, ocupa] of [['180', 180, 0, 0.6], ['192', 192, 0.22, 0.62], ['512', 512, 0.22, 0.62], ['maskable', 512, 0, 0.5]]) await writeFile(`public/marca/portal-${nome}.png`, await png(portal(l, canto, ocupa)));
await writeFile('public/marca/simbolo-claro.png', await png(quadro(negativo, 176, 176, '#0a1633', 0.72)));
await writeFile('public/marca/compartilhar-pt.png', await png(quadro(logo, 1200, 630, '#ffffff', 0.66)));
await writeFile('public/marca/compartilhar-en.png', await png(quadro(logo.replaceAll('#01A2E8"', '#0A1633"'), 1200, 630, '#ffffff', 0.66)));
await writeFile('public/site.webmanifest', JSON.stringify({
  name: 'IndMeth', short_name: 'IndMeth', start_url: '/', display: 'browser', background_color: '#ffffff', theme_color: '#ffffff',
  icons: [192, 512].map((s) => ({ src: `/marca/icone-${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose: 'any maskable' })),
}));
