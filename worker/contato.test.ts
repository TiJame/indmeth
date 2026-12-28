import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { enviarFila, receber } from './contato.ts';

let kv: Map<string, string>;
let enviados: { chave: string; corpo: any }[];
let resend: () => number;
let gente: boolean;
let livre: boolean;
let env: any;

beforeEach(() => {
  kv = new Map(); enviados = []; resend = () => 200; gente = true; livre = true;
  env = {
    SITE: 'https://site.teste', TURNSTILE_SECRET: 's', RESEND_API_KEY: 'r',
    LIMITE: { limit: async () => ({ success: livre }) },
    CONTATOS: {
      put: async (k: string, v: string, o: any) => { assert.equal(o.expirationTtl, 730 * 86400); kv.set(k, v); },
      get: async (k: string) => JSON.parse(kv.get(k)!),
      delete: async (k: string) => void kv.delete(k),
      list: async ({ prefix }: any) => ({ keys: [...kv.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })) }),
    },
  };
  globalThis.fetch = (async (u: string, o: any) => {
    if (u.includes('siteverify')) return Response.json({ success: gente });
    const status = resend();
    if (status === 200) enviados.push({ chave: o.headers['Idempotency-Key'], corpo: JSON.parse(o.body) });
    return new Response('{}', { status });
  }) as any;
  console.error = () => {};
});

const bom = { nome: 'Ana <b>', email: 'ana@exemplo.com', mensagem: 'linha 1\r\nlinha <2>', idioma: 'pt', token: 't' };
const mandar = async (dados: unknown = bom, origem = 'https://x.teste', metodo = 'POST') => {
  const fila: Promise<unknown>[] = [];
  const r = await receber(new Request('https://x.teste/api/contato', { method: metodo, headers: { Origin: origem }, body: metodo === 'POST' ? (typeof dados === 'string' ? dados : JSON.stringify(dados)) : undefined }), env, (p) => fila.push(p));
  await Promise.all(fila);
  return r.status;
};
const filas = () => [...kv.keys()].filter((k) => k.startsWith('fila:')).length;

test('guarda, avisa a equipe e confirma ao visitante', async () => {
  assert.equal(await mandar(), 200);
  assert.equal(kv.size, 1);
  assert.equal(filas(), 0);
  const [equipe, visitante] = enviados.map((e) => e.corpo);
  assert.deepEqual([equipe.to, equipe.reply_to], [['contato@indmeth.com.br'], 'ana@exemplo.com']);
  assert.ok(!equipe.html.includes('<b>') && equipe.html.includes('linha 1\nlinha &#60;2&#62;'));
  assert.deepEqual(visitante.to, ['ana@exemplo.com']);
  assert.ok(!/Ana|linha/.test(visitante.html + visitante.text + visitante.subject));
});
test('confirma em inglês', async () => {
  await mandar({ ...bom, idioma: 'en' });
  assert.equal(enviados[1].corpo.subject, 'We received your message');
  assert.equal(enviados[1].corpo.reply_to, 'contact@indmeth.com.br');
});
test('recusa o que não serve, sem guardar nada', async () => {
  assert.equal(await mandar(bom, 'https://outro.teste'), 403);
  assert.equal(await mandar(bom, 'https://x.teste', 'GET'), 405);
  for (const d of ['{', 'null', '[]', { ...bom, nome: ' ' }, { ...bom, email: 'a@b' }, { ...bom, email: 'a@b.co,c@d.co' }, { ...bom, mensagem: 'x'.repeat(3001) }, { ...bom, nome: 5 }]) assert.equal(await mandar(d), 400, JSON.stringify(d).slice(0, 60));
  assert.equal(await mandar({ ...bom, mensagem: 'x'.repeat(21000) }), 413);
  assert.equal(await mandar({ ...bom, token: '' }), 403);
  gente = false; assert.equal(await mandar(), 403);
  livre = false; assert.equal(await mandar(), 429);
  livre = true; env.TURNSTILE_SECRET = undefined; assert.equal(await mandar(), 503);
  assert.equal(kv.size + enviados.length, 0);
});
test('robô que preenche o campo invisível não gera contato', async () => {
  assert.equal(await mandar({ ...bom, empresa_site: 'x' }), 200);
  assert.equal(kv.size, 0);
});
test('quebra de linha não entra no assunto', async () => {
  await mandar({ ...bom, nome: 'Ana\r\nBcc: x@y.co' });
  assert.ok(!/[\r\n]/.test(enviados[0].corpo.subject));
});
test('e-mail fora do ar: o contato espera na fila e sai depois, sem repetir', async () => {
  let n = 0; resend = () => (++n === 1 ? 200 : 500);
  assert.equal(await mandar(), 200);
  assert.equal(filas(), 1);
  resend = () => 200;
  await enviarFila(env);
  assert.equal(filas(), 0);
  assert.deepEqual(enviados.map((e) => e.chave.split('-')[0]), ['equipe', 'visitante']);
});
test('sem chave do Resend, guarda e espera', async () => {
  env.RESEND_API_KEY = undefined;
  assert.equal(await mandar(), 200);
  assert.equal(filas(), 1);
  env.RESEND_API_KEY = 'r';
  await enviarFila(env);
  assert.equal(enviados.length, 2);
});
test('endereço recusado de vez não fica na fila para sempre', async () => {
  let n = 0; resend = () => (++n === 1 ? 200 : 422);
  await mandar();
  assert.equal(filas(), 0);
});
