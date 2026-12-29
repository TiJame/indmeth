// Banco do portal no servidor próprio: atende o Worker em /chamar e guarda tudo no Postgres.
// Um pedido por vez, cada um numa transação: o mesmo comportamento do Durable Object.
import { createServer } from 'node:http';
import { createHash, timingSafeEqual } from 'node:crypto';
import { Banco, ESQUEMA } from '../worker/banco.ts';
import { abrir, fechar } from '../worker/fio.ts';
import { ligar } from './postgres.ts';

const { DATABASE_URL = '', BANCO_SENHA = '', PORT = '3124' } = process.env;
if (!DATABASE_URL || BANCO_SENHA.length < 32) { console.error('Faltam DATABASE_URL e BANCO_SENHA (32 caracteres ou mais).'); process.exit(1); }

const { sql, transacao, fim } = ligar(DATABASE_URL);
let acordar = 0;
const banco = new Banco(sql, (quando) => { acordar = acordar ? Math.min(acordar, quando) : quando; });
const resumo = (t: string) => createHash('sha256').update(t).digest();
const certa = (t = '') => timingSafeEqual(resumo(t), resumo(`Bearer ${BANCO_SENHA}`));

let fila: Promise<unknown> = Promise.resolve();
const emFila = <T>(f: () => Promise<T>) => { const p = fila.then(f, f); fila = p.catch(() => {}); return p; };

const atende = createServer(async (q, r) => {
  const responde = (s: number, j: unknown) => { r.writeHead(s, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); r.end(JSON.stringify(j)); };
  try {
    if (q.url === '/saude') { await emFila(() => sql.exec('SELECT 1')); return responde(200, { ok: true, esquema: ESQUEMA }); }
    if (q.method !== 'POST' || q.url !== '/chamar') return responde(404, { ok: false });
    if (!certa(q.headers.authorization)) return responde(401, { ok: false });
    const partes: Buffer[] = []; let tamanho = 0;
    for await (const p of q) { tamanho += p.length; if (tamanho > 40_000_000) return responde(413, { ok: false, erro: 'pedido grande demais' }); partes.push(p); }
    const { metodo, args } = JSON.parse(Buffer.concat(partes).toString());
    if (!Object.hasOwn(Banco.prototype, metodo) || metodo === 'constructor') return responde(400, { ok: false, erro: 'método inválido' });
    responde(200, await emFila(async () => {
      acordar = 0;
      await transacao(() => banco.pronto());
      const valor = await transacao(() => (banco as any)[metodo](...abrir(args)));
      return { ok: true, valor: fechar(valor), acordar: acordar || undefined };
    }));
  } catch (e) {
    console.error(new Date().toISOString(), q.url, e);
    if (!r.headersSent) responde(500, { ok: false, erro: 'erro no banco do servidor' });
  }
});
// Só esta máquina: quem expõe é o túnel.
atende.listen(Number(PORT), '127.0.0.1', () => console.log(`Banco da IndMeth na porta ${PORT}`));
for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, () => atende.close(() => fim().finally(() => process.exit(0))));
