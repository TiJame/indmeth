import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { beforeEach, test } from 'node:test';
import { visita } from './acessos.ts';
import { Banco, hoje } from './banco.ts';
import { assinar, decidir, enviarNovidades } from './newsletter.ts';
import { numero } from './orcamentos.ts';
import { escapar, lerLigacao } from './linkedin.ts';
import { portal } from './portal.ts';
import { trabalhar } from './trabalho.ts';
import { comPublicacoes, imagem, linkLinkedin } from './publicacoes.ts';

const P = 'https://portal.indmeth.com.br', S = 'https://indmeth.com.br';
let env: any, kv: Map<string, { v: string; o: any }>, banco: Banco, enviados: any[], aceita: () => boolean, db: DatabaseSync;
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Mobile Safari';

beforeEach(() => {
  kv = new Map(); enviados = []; aceita = () => true;
  db = new DatabaseSync(':memory:');
  banco = new Banco({ exec: (c, ...v) => {
    const linhas = db.prepare(c).all(...v.map((x) => (x instanceof ArrayBuffer ? new Uint8Array(x) : x))) as Record<string, any>[];
    // O armazenamento de verdade devolve ArrayBuffer.
    for (const l of linhas) for (const k in l) if (l[k] instanceof Uint8Array) l[k] = l[k].slice().buffer;
    return { toArray: () => linhas };
  } });
  const ler = (k: string) => (kv.has(k) ? JSON.parse(kv.get(k)!.v) : null);
  const livre = { limit: async () => ({ success: true }) };
  env = {
    SITE: S, RESEND_API_KEY: 'r', PAUSA: 0, LIMITE: livre, LIMITE_SITE: livre,
    DADOS: { idFromName: () => 1, get: () => ({ chamar: async (m: string, a: unknown[]) => structuredClone((banco as any)[m](...a)) }) },
    CONTATOS: {
      put: async (k: string, v: string, o: any) => void kv.set(k, { v, o }), delete: async (k: string) => void kv.delete(k),
      get: async (k: string | string[]) => (Array.isArray(k) ? new Map(k.map((x) => [x, ler(x)])) : ler(k)),
      list: async ({ prefix }: any) => ({ keys: [...kv.keys()].filter((k) => k.startsWith(prefix)).sort().map((name) => ({ name })), list_complete: true }),
    },
  };
  globalThis.fetch = (async (_: string, o: any) => { if (!aceita()) return new Response('{}', { status: 429 }); enviados.push(JSON.parse(o.body)); return Response.json({}); }) as any;
  console.error = () => {};
});

const pedir = async (caminho: string, corpo?: Record<string, string> | [string, string][], cookie = '', origem = P) => {
  const fila: Promise<unknown>[] = [];
  const r = await portal(new Request(P + caminho, { method: corpo ? 'POST' : 'GET', headers: { Origin: origem, Cookie: cookie, 'CF-Connecting-IP': '1.1.1.1' }, body: corpo && new URLSearchParams(corpo) }), env, (p) => fila.push(p));
  await Promise.all(fila);
  return r;
};
const entrar = async (email = 'contato@indmeth.com.br') => {
  const t = await (await pedir('/portal/entrar', { email })).text();
  const n = t.match(/name="pedido" value="([^"]+)"/)![1], codigo = enviados.at(-1).subject.slice(0, 6);
  const r = await pedir('/portal/codigo', { pedido: n, email, codigo });
  return { r, n, codigo, c: (r.headers.get('Set-Cookie') ?? '').split(';')[0] };
};
const criar = async (c: string, d = {}) => new URL((await pedir('/portal/clientes', { acao: 'criar', nome: 'Ana <i>', mensagem: 'x', ...d }, c)).headers.get('Location')!, P).searchParams.get('ficha')!;
const onde = (r: Response) => r.headers.get('Location')!;

test('entra com o código do e-mail, e o código serve uma vez só', async () => {
  const { r, n, codigo, c } = await entrar();
  assert.equal(r.status, 303);
  assert.match(r.headers.get('Set-Cookie')!, /^__Host-portal=\w{64}; Path=\/; Secure; HttpOnly; SameSite=Lax/);
  assert.match(await (await pedir('/portal', undefined, c)).text(), /Próximos passos/);
  assert.equal((await pedir('/portal/codigo', { pedido: n, email: 'contato@indmeth.com.br', codigo })).status, 403);
  await pedir('/portal/sair', {}, c);
  assert.match(await (await pedir('/portal', undefined, c)).text(), /Receber código/);
});
test('quem não está na lista não recebe código nem fica sabendo', async () => {
  const t = await (await pedir('/portal/entrar', { email: 'mau@x.co' })).text();
  assert.match(t, /Confira seu e-mail/);
  assert.equal(enviados.length, 0);
  env.PORTAL_EMAILS = 'Socio@x.co, outro@x.co';
  const { c } = await entrar('socio@x.co');
  assert.match(await (await pedir('/portal', undefined, c)).text(), /Próximos passos/);
  env.PORTAL_EMAILS = '';
  assert.match(await (await pedir('/portal', undefined, c)).text(), /Receber código/);
});
test('código: cinco tentativas, dez minutos e doze pedidos por hora', async () => {
  const email = 'contato@indmeth.com.br';
  const t = await (await pedir('/portal/entrar', { email })).text(), n = t.match(/name="pedido" value="([^"]+)"/)![1], certo = enviados[0].subject.slice(0, 6), errado = certo === '000000' ? '000001' : '000000';
  for (let i = 0; i < 5; i++) assert.equal((await pedir('/portal/codigo', { pedido: n, email, codigo: errado })).status, 403);
  assert.equal((await pedir('/portal/codigo', { pedido: n, email, codigo: certo })).status, 403);
  const t2 = await (await pedir('/portal/entrar', { email })).text(), n2 = t2.match(/name="pedido" value="([^"]+)"/)![1];
  db.exec('UPDATE codigos SET criado = criado - 601000');
  assert.equal((await pedir('/portal/codigo', { pedido: n2, email, codigo: enviados[1].subject.slice(0, 6) })).status, 403);
  for (let i = 0; i < 10; i++) await pedir('/portal/entrar', { email });
  assert.equal((await pedir('/portal/entrar', { email })).status, 429);
});
test('sem entrar, nenhuma tela nem gravação; de outro site, recusado', async () => {
  for (const x of ['clientes', 'orcamentos', 'agenda', 'publicacoes', 'programa', 'assinantes', 'acessos', 'historico', 'ajustes', 'busca', 'avisos', 'linkedin/conectar', 'linkedin/volta']) {
    assert.equal((await pedir(`/portal/${x}`)).status, 303, x);
    assert.equal((await pedir(`/portal/${x}`, { acao: 'criar', nome: 'A' })).status, 403, x);
    assert.equal((await pedir(`/portal/${x}`, undefined, '__Host-portal=' + 'a'.repeat(64))).status, 303, x);
  }
  const { c } = await entrar();
  assert.equal((await pedir('/portal/clientes', { acao: 'criar', nome: 'A' }, c, 'https://mau.teste')).status, 403);
  assert.equal(kv.size, 0);
});
test('cliente: do formulário do site à proposta, com o prazo de 24 meses', async () => {
  const { c } = await entrar();
  const quando = new Date(Date.now() - 86_400_000 * 100).toISOString(), id = crypto.randomUUID(), chave = `contato:${quando}:${id}`;
  kv.set(chave, { v: JSON.stringify({ id, quando, nome: 'Rui', email: 'rui@x.co', mensagem: '<script>alert(1)</script>', idioma: 'pt' }), o: {} });
  assert.match(await (await pedir('/portal/clientes', undefined, c)).text(), /Rui/);
  const r = await pedir('/portal/clientes', { chave, acao: 'proposta', nome: 'Rui', empresa: 'Fábrica <b>', email: 'rui@x.co', idioma: 'pt', etapa: 'proposta', c_pessoas: '2', c_horas: '5', c_custo: '40', p_processo: 'Apontamento', p_medir: 'Tempo\nRetrabalho', p_valor: 'R$ 1', p_validade: '2027-01-31' }, c);
  const prop = await (await pedir(onde(r), undefined, c)).text();
  for (const x of ['Apontamento', '<li>Retrabalho</li>', 'Fábrica &#60;b&#62;', '31 de janeiro de 2027', 'Falta preencher: O que ouvimos']) assert.ok(prop.includes(x), x);
  assert.equal(kv.get(chave)!.o.expiration, Math.floor(Date.parse(quando) / 1000) + 730 * 86400);
  const ficha = await (await pedir(`/portal/clientes?ficha=${encodeURIComponent(chave)}`, undefined, c)).text();
  assert.ok(!ficha.includes('<script>alert') && /480 horas por ano, ou R\$ 19\.200/.test(ficha));
  const en = await criar(c, { idioma: 'en' });
  assert.match(await (await pedir(`/portal/clientes?proposta=${encodeURIComponent(en)}`, undefined, c)).text(), /Process X-ray proposal/);
  kv.set(`fila:${id}`, { v: '{}', o: {} });
  for (const ruim of [`fila:${id}`, 'x', '']) assert.equal((await pedir('/portal/clientes', { chave: ruim, acao: 'apagar' }, c)).status, 400);
  await pedir('/portal/clientes', { chave, acao: 'apagar' }, c);
  assert.ok(!kv.has(chave) && !kv.has(`fila:${id}`));
});
test('orçamento: conta, numeração, folha, duplicar e apagar', async () => {
  for (const [t, n] of [['1.234,56', 1234.56], ['1234.56', 1234.56], ['1.234', 1234], ['12,5', 12.5], ['', 0], ['x', 0]] as const) assert.equal(numero(t), n, t);
  const { c } = await entrar(), cliente = await criar(c, { nome: 'Rui' });
  const base: [string, string][] = [['cliente', cliente], ['para', 'Rui <b>'], ['titulo', 'Cronoanálise'], ['idioma', 'pt'], ['moeda', 'BRL'], ['estado', 'rascunho'], ['data', '2026-12-28'], ['validade', '2027-01-31'], ['entregas', 'Folha\nResumo'], ['desconto', '100'], ['o', 'Medição'], ['q', '40'], ['u', 'h'], ['v', '1.000,50'], ['o', ''], ['q', '9'], ['u', ''], ['v', '9'], ['o', 'Viagem'], ['q', '1'], ['u', ''], ['v', '200']];
  const r = await pedir('/portal/orcamentos', [...base, ['acao', 'folha']], c);
  const folha = await (await pedir(onde(r), undefined, c)).text();
  for (const x of [`ORC-${hoje().slice(0, 4)}-001`, 'Rui &#60;b&#62;', '<li>Resumo</li>', 'R$\u00a040.120,00', '40 h', '31 de janeiro de 2027']) assert.ok(folha.includes(x), x);
  const id = new URL(onde(r), P).searchParams.get('folha')!;
  await pedir('/portal/orcamentos', { id, acao: 'enviado' }, c);
  assert.equal(banco.orcamento(id)!.estado, 'enviado');
  assert.match(await (await pedir(`/portal/clientes?ficha=${encodeURIComponent(cliente)}`, undefined, c)).text(), /ORC-\d{4}-001/);
  await pedir('/portal/orcamentos', [...base, ['id', id], ['acao', 'copiar']], c);
  assert.deepEqual(banco.orcamentos().map((o) => [o.numero.slice(-3), o.estado]), [['002', 'rascunho'], ['001', 'enviado']]);
  await pedir('/portal/orcamentos', { id, acao: 'apagar' }, c);
  assert.equal(banco.orcamentos().length, 1);
  assert.equal((await pedir('/portal/orcamentos', { titulo: 'x', acao: 'salvar' }, c)).status, 400);
  assert.equal((await pedir(`/portal/orcamentos?id=${id}`, undefined, c)).status, 404);
});
const jpeg = 'data:image/jpeg;base64,' + Buffer.from([0xff, 0xd8, 1, 2, 3]).toString('base64');
const publicar = async (c: string, d = {}) => new URL(onde(await pedir('/portal/publicacoes', { acao: 'salvar', data: '2026-12-28', titulo_pt: 'Medir <antes>', texto_pt: 'Um\n\nDois', link: 'https://www.linkedin.com/posts/x', ...d }, c)), P).searchParams.get('id')!;
const site = async (i: 'pt' | 'en' = 'pt', casa = false) => {
  env.ASSETS = { fetch: async (p: Request) => { assert.equal(p.headers.get('If-None-Match'), null); return new Response('<main><!--publicacoes--></main>', { headers: { ETag: 'x', 'Content-Security-Policy': 'y' } }); } };
  return comPublicacoes(new Request(`${S}/`, { headers: { 'If-None-Match': 'x' } }), env, i, casa);
};
test('publicação: rascunho não aparece, no ar aparece, nas duas línguas', async () => {
  const { c } = await entrar(), id = await publicar(c, { imagem: jpeg });
  assert.equal(await (await site()).text(), '<main><!--publicacoes--></main>');
  await publicar(c, { id, no_ar: '1' });
  const r = await site(), t = await r.text();
  assert.ok(t.includes('Medir &#60;antes&#62;') && t.includes('https://www.linkedin.com/posts/x') && t.includes('/api/imagem/'));
  assert.equal(r.headers.get('ETag'), null); assert.equal(r.headers.get('Content-Security-Policy'), 'y');
  assert.match(await (await site('en', true)).text(), /December 28, 2026.*lang="pt-BR"/);
  const f = banco.publicacao(id)!.imagem;
  assert.deepEqual([...new Uint8Array(await (await imagem(f, env)).arrayBuffer())], [0xff, 0xd8, 1, 2, 3]);
  await publicar(c, { id, no_ar: '1', sem_imagem: '1' });
  assert.equal((await imagem(f, env)).status, 404);
  assert.equal((await pedir('/portal/publicacoes', { acao: 'salvar', data: '2026-12-28', titulo_pt: 'a', texto_pt: 'b', link: 'javascript:alert(1)' }, c)).status, 400);
  for (const u of ['https://linkedin.com.mau.co/x', 'http://linkedin.com/x', 'x']) assert.equal(linkLinkedin(u), '');
  env.DADOS.get = () => ({ chamar: async () => { throw new Error('fora'); } });
  assert.equal((await site()).status, 200);
});
const assina = async (d: unknown, origem = S) => {
  const fila: Promise<unknown>[] = [];
  const r = await assinar(new Request(`${S}/api/newsletter`, { method: 'POST', headers: { Origin: origem }, body: JSON.stringify(d) }), env, (p) => fila.push(p));
  await Promise.all(fila);
  return r.status;
};
const decide = (o: 'confirmar' | 'sair', t: string, metodo = 'POST') => decidir(new Request(`${S}/api/newsletter/${o}?t=${t}`, { method: metodo }), env, o);
test('assinatura: só vale confirmada, sem repetir e-mail; sair é definitivo até novo pedido', async () => {
  assert.equal(await assina({ email: 'a@b.co' }, 'https://mau.teste'), 403);
  assert.equal(await assina({ email: 'a@b' }), 400);
  assert.equal(await assina({ email: 'a@b.co', empresa_site: 'x' }), 200);
  assert.equal(enviados.length, 0);
  assert.equal(await assina({ email: 'A@b.co', idioma: 'en' }), 200);
  assert.equal(await assina({ email: 'a@b.co' }), 200);
  assert.equal(enviados.length, 1);
  assert.equal(enviados[0].subject, 'Confirm your subscription');
  const t = banco.assinantes()[0].token;
  assert.equal((await decide('confirmar', t, 'GET')).status, 200);
  assert.equal(banco.assinantes()[0].estado, 'pendente');
  await decide('confirmar', t);
  assert.equal(banco.assinantes()[0].estado, 'ativo');
  await assina({ email: 'a@b.co' });
  assert.equal(enviados.length, 1);
  await decide('sair', t);
  assert.equal(banco.assinantes()[0].estado, 'saiu');
  assert.equal((await decide('confirmar', t)).status, 404);
  assert.equal((await decide('confirmar', 'x')).status, 404);
});
test('newsletter: vai uma vez a cada confirmado, em partes, e recomeça de onde parou', async () => {
  const { c } = await entrar(), id = await publicar(c, { no_ar: '1' });
  for (let i = 0; i < 30; i++) { const a = banco.assinar(`p${i}@b.co`, 'pt')!; if (i) banco.mudarAssinante(a.token, 'ativo'); }
  enviados = [];
  let n = 0; aceita = () => ++n <= 3;
  await pedir('/portal/publicacoes', { id, acao: 'enviar' }, c);
  assert.equal(enviados.length, 3);
  aceita = () => true;
  await enviarNovidades(env); await enviarNovidades(env); await enviarNovidades(env);
  assert.equal(enviados.length, 29);
  assert.equal(new Set(enviados.map((e) => e.to[0])).size, 29);
  assert.ok(enviados.every((e) => /\/api\/newsletter\/sair\?t=/.test(e.headers['List-Unsubscribe']) && e.html.includes('Medir &#60;antes&#62;')));
  assert.equal(banco.publicacao(id)!.enviada, hoje());
  await pedir('/portal/publicacoes', { id, acao: 'enviar' }, c);
  assert.equal(enviados.length, 29);
});
test('visita: conta pessoa por dia, sem guardar IP; robô e quem pede para não ser medido ficam fora', async () => {
  const ver = (d: unknown, h: Record<string, string> = {}, ip = '1.1.1.1') => visita(new Request(`${S}/api/visita`, { method: 'POST', headers: { Origin: S, 'User-Agent': UA, 'CF-Connecting-IP': ip, ...h }, body: JSON.stringify(d) }), env);
  await ver({ caminho: '/', origem: 'https://www.linkedin.com/feed', idioma: 'pt-BR', campanha: 'li' });
  await ver({ caminho: '/metodo', origem: `${S}/` });
  await ver({ caminho: '/' }, {}, '2.2.2.2');
  for (const [d, h] of [[{ caminho: '/' }, { DNT: '1' }], [{ caminho: '/' }, { 'Sec-GPC': '1' }], [{ caminho: '/' }, { 'User-Agent': 'Googlebot/2.1' }], [{ caminho: '/' }, { Origin: 'https://mau.teste' }], [{ caminho: '<b>' }, {}], [null, {}]] as const) await ver(d, h as any);
  const a = banco.acessos(7);
  assert.deepEqual({ ...a.agora }, { paginas: 3, pessoas: 2 });
  assert.deepEqual(a.cortes.origem.map((x) => ({ ...x })), [{ nome: 'linkedin.com', n: 1 }]);
  assert.equal(a.cortes.aparelho[0].nome, 'Celular');
  assert.ok(!JSON.stringify(db.prepare('SELECT * FROM visitas').all()).includes('1.1.1'));
  const { c } = await entrar();
  assert.match(await (await pedir('/portal/acessos?dias=7', undefined, c)).text(), /linkedin\.com/);
});
test('limpeza respeita os prazos da página de privacidade', () => {
  db.exec(`INSERT INTO visitas(dia, visitante) VALUES('${hoje(396)}','x'),('${hoje(10)}','y')`);
  banco.assinar('velho@b.co', 'pt'); db.exec(`UPDATE assinantes SET criado = '${hoje(8)}'`); banco.assinar('novo@b.co', 'pt');
  banco.limpar();
  assert.equal(db.prepare('SELECT count(*) n FROM visitas').get()!.n, 1);
  assert.deepEqual(banco.assinantes().map((x) => x.email), ['novo@b.co']);
});
test('aplicativo: manifesto e aviso de sem internet abrem sem entrar', async () => {
  const m = await (await pedir('/portal/manifest.webmanifest')).json() as any;
  assert.deepEqual([m.display, m.scope, m.icons.length], ['standalone', '/portal', 3]);
  assert.equal((await pedir('/portal/sw.js')).headers.get('Service-Worker-Allowed'), '/portal');
});

const D = () => new Proxy({}, { get: (_, m: string) => async (...a: unknown[]) => structuredClone((banco as any)[m](...a)) }) as any;
const saida = { noticia: -1, titulo_pt: 'Medir antes', titulo_en: 'Measure first', texto_pt: 'Texto (novo) #1', texto_en: 'New text', hashtags: ['indústria'], capa_pt: { titulo: 'Capa', apoio: 'a' }, capa_en: { titulo: 'Cover', apoio: 'b' }, paginas: [{ titulo: 'Um', texto: 'x' }], desenho: 'medidor', cena: 'Bancada' };
test('IA: escreve o rascunho, refaz a pedido e, se falhar, guarda o motivo', async () => {
  const { c } = await entrar(); env.ANTHROPIC_API_KEY = 'k';
  let fim = 'end_turn', corpo: any;
  globalThis.fetch = (async (_: unknown, o: any) => { corpo = JSON.parse(o.body); return Response.json({ id: 'm', type: 'message', role: 'assistant', model: corpo.model, stop_reason: fim, content: [{ type: 'text', text: JSON.stringify(saida) }], usage: { input_tokens: 1, output_tokens: 1 } }); }) as any;
  assert.equal((await pedir('/portal/publicacoes', { acao: 'gerar', tipo: 'livre', data: hoje(), hora: '10:00' }, c)).status, 400);
  const id = new URL(onde(await pedir('/portal/publicacoes', { acao: 'gerar', tipo: 'livre', pedido: 'cotação', data: hoje(), hora: '10:00' }, c)), P).searchParams.get('id')!;
  assert.match(await (await pedir(`/portal/publicacoes?id=${id}`, undefined, c)).text(), /data-espera/);
  assert.equal((await pedir('/portal/publicacoes', { id, acao: 'salvar', titulo_pt: 'x', texto_pt: 'y' }, c)).status, 409);
  await trabalhar(env, D());
  let p = banco.publicacao(id)!;
  assert.deepEqual([p.estado, p.titulo_pt, p.hashtags, p.no_ar], ['rascunho', 'Medir antes', '#indústria', 0]);
  assert.match(corpo.messages[0].content, /cotação/);
  assert.match(await (await pedir(`/portal/publicacoes?id=${id}`, undefined, c)).text(), /data-estudio/);
  fim = 'refusal';
  await pedir('/portal/publicacoes', { id, acao: 'refazer', titulo_pt: 'Meu título', texto_pt: 'Meu texto', pedido: 'curto' }, c);
  await trabalhar(env, D());
  p = banco.publicacao(id)!;
  assert.deepEqual([p.estado, p.titulo_pt, !!p.erro], ['rascunho', 'Meu título', true]);
});
test('programação: prepara só os dias ligados, uma vez, e nada sai sem aprovação', async () => {
  const { c } = await entrar(), d: Record<string, string> = { ligada: '1', antes: '3' };
  for (let i = 0; i < 7; i++) { d[`tipo${i}`] = 'livre'; d[`tema${i}`] = 'manutenção'; d[`hora${i}`] = '08:00'; }
  assert.equal((await pedir('/portal/programa', { ...d, fontes: 'http://x.co/feed' }, c)).status, 400);
  await pedir('/portal/programa', d, c);
  const n = banco.publicacoes(false, 50).length;
  assert.ok(n >= 3 && n <= 4, String(n));
  banco.agendar();
  assert.equal(banco.publicacoes(false, 50).length, n);
  assert.ok(banco.publicacoes(false, 50).every((p) => p.estado === 'gerando' && !p.no_ar));
});
test('LinkedIn: conecta, cifra a chave, publica uma vez com as imagens e põe no site', async () => {
  const { c } = await entrar(); env.LINKEDIN_CLIENT_ID = 'i'; env.LINKEDIN_CLIENT_SECRET = 's';
  const chamadas: { u: string; o: any }[] = []; let posts = 201;
  globalThis.fetch = (async (u: string, o: any = {}) => {
    u = String(u); chamadas.push({ u, o });
    if (u.includes('accessToken')) return Response.json({ access_token: 'SEGREDO', expires_in: 5_184_000 });
    if (u.includes('organizationAcls')) return Response.json({ elements: [{ organization: 'urn:li:organization:7' }, { organization: 'urn:li:organization:8' }] });
    if (u.includes('/organizations/')) return Response.json({ localizedName: u.endsWith('7') ? 'Outra' : 'IndMeth' });
    if (u.includes('initializeUpload')) return Response.json({ value: { uploadUrl: 'https://up.teste/x', image: 'urn:li:image:1' } });
    if (u.includes('/images/')) return Response.json({ status: 'AVAILABLE' });
    if (u.endsWith('/posts')) return new Response(posts === 201 ? null : '{}', { status: posts, headers: { 'x-restli-id': 'urn:li:share:9' } });
    return new Response('');
  }) as any;
  const ida = new URL(onde(await pedir('/portal/linkedin/conectar', undefined, c)));
  assert.equal(ida.searchParams.get('redirect_uri'), `${P}/portal/linkedin/volta`);
  assert.match(onde(await pedir('/portal/linkedin/volta?code=x&state=outro', undefined, c)), /vencido/);
  const ida2 = new URL(onde(await pedir('/portal/linkedin/conectar', undefined, c)));
  assert.match(onde(await pedir(`/portal/linkedin/volta?code=x&state=${ida2.searchParams.get('state')}`, undefined, c)), /ligado/);
  assert.equal((await lerLigacao(env, D()))!.pagina.id, '8');
  assert.ok(!banco.ajuste('linkedin').includes('SEGREDO'));
  const id = await publicar(c, { imagem: jpeg, link: '', data: '2030-01-01' });
  assert.equal((await pedir('/portal/publicacoes', { id, acao: 'arte', ordem: '1', imagem: jpeg }, c)).status, 200);
  assert.equal((await pedir('/portal/publicacoes', { id, acao: 'arte', ordem: '50', imagem: jpeg }, c)).status, 400);
  const base = { id, titulo_pt: 'T', texto_pt: 'Meta (dia) #1', hashtags: '#indústria', hora: '08:00' };
  posts = 422;
  await pedir('/portal/publicacoes', { ...base, acao: 'publicar' }, c); await trabalhar(env, D());
  assert.deepEqual([banco.publicacao(id)!.estado, !!banco.publicacao(id)!.erro, banco.publicacao(id)!.no_ar], ['aprovada', true, 0]);
  posts = 201; chamadas.length = 0;
  await pedir('/portal/publicacoes', { ...base, acao: 'publicar' }, c); await trabalhar(env, D()); await trabalhar(env, D());
  const p = banco.publicacao(id)!, idas = chamadas.filter((x) => x.u.endsWith('/posts'));
  assert.equal(idas.length, 1);
  const corpo = JSON.parse(idas[0].o.body);
  assert.equal(corpo.author, 'urn:li:organization:8');
  assert.equal(corpo.content.multiImage.images.length, 2);
  assert.equal(corpo.commentary, 'Meta \\(dia\\) \\#1\n\n{hashtag|\\#|indústria}');
  assert.deepEqual([p.estado, p.no_ar, p.link], ['publicada', 1, 'https://www.linkedin.com/feed/update/urn:li:share:9/']);
  assert.equal(escapar('a_b*'), 'a\\_b\\*');
});
test('LinkedIn religado não solta publicação de data que já passou', async () => {
  const { c } = await entrar(), id = await publicar(c, { link: '', data: '2026-01-10' });
  await pedir('/portal/publicacoes', { id, titulo_pt: 'T', texto_pt: 'x', hora: '08:00', acao: 'aprovar' }, c);
  banco.gravarAjuste('linkedin', 'x'); banco.agendar();
  assert.deepEqual([banco.publicacao(id)!.estado, !!banco.publicacao(id)!.erro], ['aprovada', true]);
  await pedir('/portal/publicacoes', { id, acao: 'mover', data: '2099-01-05' }, c);
  assert.equal(banco.publicacao(id)!.erro, '');
});
test('agenda e quadro: compromisso, mover etapa e data, busca e contadores', async () => {
  const { c } = await entrar(), cliente = await criar(c, { nome: 'Rui <b>' }), id = await publicar(c, { link: '', data: '2030-02-10' });
  await pedir('/portal/agenda', { titulo: 'Visita', data: hoje(), hora: '09:00', cliente }, c);
  const a = await (await pedir('/portal/agenda', undefined, c)).text();
  assert.ok(a.includes('Visita') && !a.includes('Rui <b>'));
  assert.equal((await pedir('/portal/clientes', { acao: 'mover', chave: cliente, etapa: 'marcada' }, c)).status, 200);
  assert.equal((await pedir('/portal/clientes', { acao: 'mover', chave: cliente, etapa: 'x' }, c)).status, 400);
  assert.equal((await pedir('/portal/publicacoes', { acao: 'mover', id, data: '2030-02-11' }, c)).status, 200);
  assert.equal(banco.publicacao(id)!.data, '2030-02-11');
  assert.match(await (await pedir('/portal/busca?q=rui', undefined, c)).text(), /Rui &#60;b&#62;/);
  assert.deepEqual(await (await pedir('/portal/avisos', undefined, c)).json(), { clientes: 0, publicacoes: 1, agenda: 1 });
  assert.match(await (await pedir('/portal/historico', undefined, c)).text(), /Visita/);
});
