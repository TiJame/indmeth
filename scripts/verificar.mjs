// Confere o site gerado: links internos, par de idiomas, título, descrição e dados que não podem ser publicados.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const raiz = 'dist';
const erros = [];
const paginas = readdirSync(raiz, { recursive: true }).filter((f) => f.endsWith('.html') && !f.startsWith('marca/')).map((f) => join(raiz, f));
const existe = (c) => {
  const p = join(raiz, decodeURIComponent(c.split(/[?#]/)[0]));
  return [p.endsWith('/') ? '' : p, `${p}.html`, join(p, 'index.html')].some((x) => x && existsSync(x));
};
const mapa = readFileSync(join(raiz, 'sitemap.xml'), 'utf8');
const titulos = new Map();
for (const arq of paginas) {
  const h = readFileSync(arq, 'utf8').replace(/(<script[^>]*>)[\s\S]*?<\/script>/g, '$1</script>');
  const onde = relative(raiz, arq);
  const falha = (m) => erros.push(`${onde}: ${m}`);
  for (const [, c] of h.matchAll(/(?:href|src)="(\/[^"/][^"]*|\/)"/g)) if (!existe(c)) falha(`link quebrado ${c}`);
  for (const [, i] of h.matchAll(/href="#([^"]+)"/g)) if (!h.includes(`id="${i}"`)) falha(`âncora sem destino #${i}`);
  if ((h.match(/<h1[\s>]/g) ?? []).length !== 1) falha('precisa de exatamente um h1');
  if (!/<title>[^<]{10,65}<\/title>/.test(h)) falha('título fora de 10 a 65 letras');
  if (!/name="description" content="[^"]{20,170}"/.test(h)) falha('descrição fora de 20 a 170 letras');
  if (!h.includes(`<html lang="${/^en[/.]/.test(onde) ? 'en' : 'pt-BR'}"`)) falha('idioma errado');
  const ids = [...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const rep = ids.filter((v, i) => ids.indexOf(v) !== i);
  if (rep.length) falha(`id repetido: ${rep[0]}`);
  if (/404/.test(onde)) continue;
  for (const [, en, i] of h.matchAll(/href="\/(en\/)?#([^"]+)"/g)) if (!readFileSync(join(raiz, en ?? '', 'index.html'), 'utf8').includes(`id="${i}"`)) falha(`seção sem destino #${i}`);
  const [, proprio] = h.match(/rel="canonical" href="https:\/\/[^/]+([^"]+)"/) ?? [];
  if (!mapa.includes(`<loc>https://indmeth.com.br${proprio}</loc>`)) falha('fora do sitemap');
  const titulo = h.match(/<title>([^<]+)/)[1];
  if (titulos.has(titulo)) falha(`título igual ao de ${titulos.get(titulo)}`);
  titulos.set(titulo, onde);
  const alt = [...h.matchAll(/hreflang="(pt-BR|en)" href="(https:[^"]+)"/g)];
  if (alt.length !== 2) falha('falta o par de idiomas');
  for (const [, , u] of alt) if (!existe(new URL(u).pathname)) falha(`par de idioma não existe: ${u}`);
}
for (const f of ['404.html', 'en/404.html', 'favicon.ico', 'marca/compartilhar-pt.png', 'marca/compartilhar-en.png']) if (!existsSync(join(raiz, f))) erros.push(`falta ${f}`);
if (!/Content-Security-Policy: .*sha256-/.test(readFileSync(join(raiz, '_headers'), 'utf8'))) erros.push('falta a regra de segurança em _headers');
if (erros.length) { console.error(erros.join('\n')); process.exit(1); }
console.log(`${paginas.length} páginas conferidas, sem erros.`);
