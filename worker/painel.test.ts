import assert from 'node:assert/strict';
import { before, beforeEach, test } from 'node:test';
import { painel } from './painel.ts';

const TIME = 'time.cloudflareaccess.com', AUD = 'app1', SITE = 'https://x.teste';
let par: CryptoKeyPair, outro: CryptoKeyPair, jwk: any;
let kv: Map<string, { v: string; o: any }>;
let env: any;
const b64 = (d: Uint8Array | string) => Buffer.from(d as any).toString('base64url');
const cracha = async (muda: any = {}, chave = par.privateKey, cabeca: any = {}) => {
  const t = `${b64(JSON.stringify({ alg: 'RS256', kid: 'k1', ...cabeca }))}.${b64(JSON.stringify({ iss: `https://${TIME}`, aud: [AUD], exp: Date.now() / 1000 + 600, email: 'dono@x.co', ...muda }))}`;
  return `${t}.${b64(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', chave, new TextEncoder().encode(t))))}`;
};
const pedir = async (busca = '', corpo?: Record<string, string>, opcoes: { token?: string | null; origem?: string } = {}) => {
  const token = opcoes.token === undefined ? await cracha() : opcoes.token;
  return painel(new Request(`${SITE}/painel${busca}`, { method: corpo ? 'POST' : 'GET', headers: { Origin: opcoes.origem ?? SITE, ...(token ? { 'Cf-Access-Jwt-Assertion': token } : {}) }, body: corpo && new URLSearchParams(corpo) }), env);
};
const criar = async (d = {}) => {
  const r = await pedir('', { acao: 'criar', nome: 'Ana <i>', mensagem: 'x', ...d });
  return new URL(r.headers.get('Location')!, SITE).searchParams.get('ficha')!;
};
before(async () => {
  const g = () => crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']) as Promise<CryptoKeyPair>;
  [par, outro] = await Promise.all([g(), g()]);
  jwk = { ...(await crypto.subtle.exportKey('jwk', par.publicKey)), kid: 'k1' };
  globalThis.fetch = (async (u: string) => { assert.equal(u, `https://${TIME}/cdn-cgi/access/certs`); return Response.json({ keys: [jwk] }); }) as any;
});
beforeEach(() => {
  kv = new Map();
  const ler = (k: string) => (kv.has(k) ? JSON.parse(kv.get(k)!.v) : null);
  env = { ACESSO_TIME: TIME, ACESSO_AUD: AUD, CONTATOS: {
    put: async (k: string, v: string, o: any) => void kv.set(k, { v, o }), delete: async (k: string) => void kv.delete(k),
    get: async (k: string | string[]) => (Array.isArray(k) ? new Map(k.map((x) => [x, ler(x)])) : ler(k)),
    list: async ({ prefix }: any) => ({ keys: [...kv.keys()].filter((k) => k.startsWith(prefix)).sort().map((name) => ({ name })), list_complete: true }),
  } };
});

test('só entra com crachá válido', async () => {
  assert.equal((await pedir()).status, 200);
  const agora = Date.now() / 1000;
  const ruins: (string | null)[] = [null, 'a.b.c', 'x', await cracha({ aud: ['outro'] }), await cracha({ iss: 'https://mau.cloudflareaccess.com' }), await cracha({ exp: agora - 1 }), await cracha({ exp: undefined }), await cracha({ nbf: agora + 900 }), await cracha({ email: '' }), await cracha({}, outro.privateKey), await cracha({}, par.privateKey, { alg: 'none' }), await cracha({}, par.privateKey, { kid: 'k9' })];
  for (const [i, token] of ruins.entries()) assert.equal((await pedir('', undefined, { token })).status, 403, `caso ${i}`);
  const bom = (await cracha()).split('.');
  assert.equal((await pedir('', undefined, { token: `${bom[0]}.${b64(JSON.stringify({ iss: `https://${TIME}`, aud: AUD, exp: agora + 900, email: 'mau@x.co' }))}.${bom[2]}` })).status, 403);
  for (const falta of ['ACESSO_TIME', 'ACESSO_AUD']) assert.equal(await painel(new Request(`${SITE}/painel`, { headers: { 'Cf-Access-Jwt-Assertion': bom.join('.') } }), { ...env, [falta]: '' }).then((r) => r.status), 403);
});
test('recusa formulário vindo de outro site ou sem crachá', async () => {
  assert.equal((await pedir('', { acao: 'criar', nome: 'A' }, { origem: 'https://mau.teste' })).status, 403);
  assert.equal((await pedir('', { acao: 'criar', nome: 'A' }, { token: null })).status, 403);
  assert.equal(kv.size, 0);
});
test('um contato do site vai do formulário à proposta', async () => {
  const quando = new Date(Date.now() - 86_400_000 * 100).toISOString();
  const id = crypto.randomUUID(), chave = `contato:${quando}:${id}`;
  kv.set(chave, { v: JSON.stringify({ id, quando, nome: 'Rui', email: 'rui@x.co', mensagem: '<script>alert(1)</script>', idioma: 'pt' }), o: {} });
  assert.match(await (await pedir()).text(), /Rui/);
  const ficha = await (await pedir(`?ficha=${encodeURIComponent(chave)}`)).text();
  assert.ok(!ficha.includes('<script>alert') && ficha.includes('&#60;script'));
  const r = await pedir('', { chave, acao: 'proposta', nome: 'Rui', empresa: 'Fábrica <b>', email: 'rui@x.co', idioma: 'pt', etapa: 'proposta', c_pessoas: '2', c_horas: '5', c_custo: '40', p_processo: 'Apontamento', p_medir: 'Tempo\nRetrabalho', p_valor: 'R$ 1', p_validade: '2027-01-31' });
  assert.equal(r.status, 303);
  const prop = await (await pedir(r.headers.get('Location')!.replace('/painel', ''))).text();
  for (const x of ['Apontamento', '<li>Retrabalho</li>', 'Fábrica &#60;b&#62;', '31 de janeiro de 2027', 'Falta preencher: O que ouvimos']) assert.ok(prop.includes(x), x);
  const g = kv.get(chave)!;
  assert.equal(JSON.parse(g.v).mensagem, '<script>alert(1)</script>');
  assert.equal(g.o.expiration, Math.floor(Date.parse(quando) / 1000) + 730 * 86400);
  assert.match(await (await pedir(`?ficha=${encodeURIComponent(chave)}`)).text(), /480 horas por ano, ou R\$ 19\.200/);
});
test('proposta em inglês', async () => {
  const chave = await criar({ idioma: 'en' });
  assert.match(await (await pedir(`?proposta=${encodeURIComponent(chave)}`)).text(), /Process X-ray proposal/);
});
test('apagar remove a ficha e o que estava na fila', async () => {
  const chave = await criar();
  kv.set(`fila:${chave.slice(-36)}`, { v: '{}', o: {} });
  assert.equal((await pedir('', { chave, acao: 'apagar' })).status, 303);
  assert.equal(kv.size, 0);
});
test('não deixa ler nem gravar fora dos contatos', async () => {
  const id = crypto.randomUUID();
  kv.set(`fila:${id}`, { v: '{}', o: {} });
  for (const c of [`fila:${id}`, 'x', '']) {
    assert.equal((await pedir(`?ficha=${encodeURIComponent(c)}`)).status, 400);
    assert.equal((await pedir('', { chave: c, acao: 'apagar' })).status, 400);
  }
  assert.equal((await pedir(`?ficha=contato:${new Date().toISOString()}:${id}`)).status, 404);
  assert.equal(kv.size, 1);
});
