// Depois do build: libera só os scripts deste site, pela impressão digital de cada um.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const digitais = new Set();
for (const f of readdirSync('dist', { recursive: true }).filter((f) => f.endsWith('.html'))) {
  for (const [, atributos, codigo] of readFileSync(join('dist', f), 'utf8').matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (codigo && !/ld\+json/.test(atributos)) digitais.add(`'sha256-${createHash('sha256').update(codigo).digest('base64')}'`);
  }
}
const robo = 'https://challenges.cloudflare.com';
const regra = [
  "default-src 'self'",
  `script-src 'self' ${robo} https://static.cloudflareinsights.com ${[...digitais].sort().join(' ')}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  `connect-src 'self' ${robo} https://cloudflareinsights.com`,
  `frame-src ${robo}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');
const arquivo = join('dist', '_headers');
const linha = `  Content-Security-Policy: ${regra}`;
if (linha.length > 1900) throw new Error(`regra de segurança com ${linha.length} letras; a Cloudflare aceita até 2000`);
const texto = readFileSync(arquivo, 'utf8');
if (!texto.includes('  # CSP')) throw new Error('falta a marca "# CSP" em public/_headers');
writeFileSync(arquivo, texto.replace('  # CSP', () => linha));
console.log(`Segurança: ${digitais.size} scripts liberados.`);
