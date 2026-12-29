// Confere o padrão visual (docs/DESIGN.md) no estilo do site e do portal.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const letra = new Set([0, 12, 14, 16, 18, 22, 28, 34, 46, 56, 72, 88]), corte = new Set([400, 600, 900, 901, 1040, 1200]);
const erros = [];
const arquivos = readdirSync('src', { recursive: true }).filter((f) => /\.(astro|css)$/.test(f) && !f.endsWith('padrao.css')).map((f) => join('src', f));
for (const arq of arquivos) {
  const t = readFileSync(arq, 'utf8'), css = arq.endsWith('.css') ? t : (t.match(/<style[^>]*>[\s\S]*?<\/style>/g) ?? []).join('\n');
  const falha = (m) => erros.push(`${arq}: ${m}`);
  for (const [d, v] of css.matchAll(/font-size:\s*([^;}]+)/g)) for (const [, n] of v.matchAll(/([\d.]+)px/g)) if (!letra.has(+n) && !/^clamp/.test(v)) falha(`letra fora da escala: ${d}`);
  for (const [d, v] of css.matchAll(/border-radius:\s*([^;}]+)/g)) for (const [, n] of v.matchAll(/([\d.]+)px/g)) if (+n > 3) falha(`canto fora do padrão: ${d}`);
  for (const [d, n] of css.matchAll(/min-height:\s*(\d+)px/g)) if (+n > 36 && +n < 56) falha(`altura de controle fora do padrão: ${d}`);
  for (const [d, n] of css.matchAll(/(?:min|max)-width:\s*(\d+)px\)/g)) if (!corte.has(+n)) falha(`largura de corte fora do padrão: ${d}`);
  if (arq.includes('equipe')) for (const [d, , v] of css.matchAll(/[;{](gap|(?:padding|margin)(?:-[a-z]+)?):([^;}]+)/g)) for (const [, n] of v.matchAll(/(?<![\w.])(\d+)px/g)) if (+n > 2 && +n % 4) falha(`espaço que não é múltiplo de 4: ${d}`);
}
if (erros.length) { console.error(erros.join('\n')); process.exit(1); }
console.log(`Padrão visual: ${arquivos.length} arquivos conferidos.`);
