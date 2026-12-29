import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { beforeEach, test } from 'node:test';
import { visita } from './acessos.ts';
import { Banco, hoje } from './banco.ts';
import { assinar, decidir, enviarNovidades } from './newsletter.ts';
import { numero } from './orcamentos.ts';
import { escapar, lerLigacao } from './linkedin.ts';
import { portal } from './portal.ts';
import { cpfCerto, senhaRuim } from './pessoa.ts';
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
    DADOS: { idFromName: () => 1, get: () => ({ chamar: async (m: string, a: unknown[]) => structuredClone(await (banco as any)[m](...a)) }) },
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
  assert.match(await (await pedir('/portal', undefined, c)).text(), /action="\/portal\/senha"/);
});
test('quem não está na lista não recebe código nem fica sabendo', async () => {
  const t = await (await pedir('/portal/entrar', { email: 'mau@x.co' })).text();
  assert.match(t, /Confira seu e-mail/);
  assert.equal(enviados.length, 0);
  env.PORTAL_EMAILS = 'Socio@x.co, outro@x.co';
  const { c } = await entrar('socio@x.co');
  assert.match(await (await pedir('/portal', undefined, c)).text(), /Próximos passos/);
  env.PORTAL_EMAILS = '';
  assert.match(await (await pedir('/portal', undefined, c)).text(), /action="\/portal\/senha"/);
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
  for (const x of ['clientes', 'orcamentos', 'agenda', 'publicacoes', 'programa', 'assinantes', 'acessos', 'historico', 'ajustes', 'usuarios', 'perfil', 'busca', 'avisos', 'linkedin/conectar', 'linkedin/volta']) {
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

const D = () => new Proxy({}, { get: (_, m: string) => async (...a: unknown[]) => structuredClone(await (banco as any)[m](...a)) }) as any;
const saida = { noticia: -1, titulo_pt: 'Medir antes', titulo_en: 'Measure first', texto_pt: 'Texto (novo) #1', texto_en: 'New text', hashtags: ['indústria'], capa_pt: { titulo: 'Capa', apoio: 'a' }, capa_en: { titulo: 'Cover', apoio: 'b' }, paginas: [{ titulo: 'Um', texto: 'x' }], desenho: 'medidor', cena: 'Bancada', foto: 'factory bench' };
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

const convidar = async (dono: string, email: string, nivel: string, funcao = 'Comercial') => pedir('/portal/usuarios', { acao: 'convidar', email, nivel, funcao }, dono);
const acesso = async (dono: string, email: string, nivel: string) => {
  await convidar(dono, email, nivel);
  const t = banco.usuario(email)!.convite;
  const r = await pedir('/portal/convite', { t, nome: `Pessoa ${nivel}`, senha: 'Torno-CNC-2027', senha2: 'Torno-CNC-2027' });
  return { t, r, c: (r.headers.get('Set-Cookie') ?? '').split(';')[0], u: banco.usuario(email)! };
};
test('convite: e-mail, nível e função bastam; a pessoa completa o resto e entra com senha', async () => {
  const { c } = await entrar();
  for (const d of [{ email: 'x' }, { nivel: '4' }, { nivel: '' }, { funcao: 'Inventada' }]) assert.equal((await pedir('/portal/usuarios', { acao: 'convidar', email: 'ana@x.co', nivel: '1', funcao: 'Comercial', ...d }, c)).status, 400);
  await convidar(c, 'Ana@x.co', '2');
  assert.equal((await convidar(c, 'ana@x.co', '3')).status, 409);
  const t = banco.usuario('ana@x.co')!.convite, m = enviados.at(-1);
  assert.deepEqual([m.to[0], m.text.includes(`${P}/portal/convite?t=${t}`)], ['ana@x.co', true]);
  assert.match(await (await pedir(`/portal/convite?t=${t}`)).text(), /Crie seu acesso/);
  const base = { t, nome: 'Ana <b>', senha: 'Torno-CNC-2027', senha2: 'Torno-CNC-2027', cpf: '529.982.247-25', cep: '13480-000', cidade: 'Limeira', uf: 'SP', foto: jpeg };
  for (const d of [{ senha: 'curta', senha2: 'curta' }, { senha2: 'outra' }, { cpf: '111.111.111-11' }, { nome: '' }, { cep: '123' }]) assert.equal((await pedir('/portal/convite', { ...base, ...d })).status, 400, JSON.stringify(d));
  assert.equal((await pedir('/portal/convite', base, '', 'https://mau.teste')).status, 403);
  const r = await pedir('/portal/convite', base), ana = (r.headers.get('Set-Cookie') ?? '').split(';')[0];
  assert.equal(r.status, 303);
  assert.equal((await pedir('/portal/convite', base)).status, 404);
  const u = banco.usuario('ana@x.co')!;
  assert.deepEqual([u.estado, u.nivel, JSON.parse(u.cadastro).cidade, !!u.foto, u.convite], ['ativo', 2, 'Limeira', true, '']);
  assert.ok(!JSON.stringify(db.prepare('SELECT senha FROM usuarios').all()).includes('Torno'));
  const tela = await (await pedir('/portal/usuarios', undefined, c)).text();
  assert.ok(tela.includes('Ana &#60;b&#62;') && !/Torno|senha/.test(tela));
  assert.equal((await pedir('/portal/orcamentos', undefined, ana)).status, 200);
  const s = await pedir('/portal/senha', { email: 'ANA@x.co', senha: base.senha });
  assert.match(s.headers.get('Set-Cookie')!, /__Host-portal=\w{64}/);
  assert.ok(cpfCerto('52998224725') && !cpfCerto('52998224724') && senhaRuim('1234567890'));
});
test('níveis: cada um só faz o que pode, mesmo chamando direto', async () => {
  const { c } = await entrar(), um = await acesso(c, 'um@x.co', '1'), dois = await acesso(c, 'dois@x.co', '2'), id = await publicar(c, { link: '', data: '2030-01-01' }), cli = await criar(c);
  const st = async (u: string, k: string, d?: Record<string, string>) => (await pedir(u, d, k)).status;
  for (const x of ['orcamentos', 'programa', 'assinantes', 'acessos', 'usuarios', 'historico', 'ajustes', 'linkedin/conectar']) assert.equal(await st(`/portal/${x}`, um.c), 403, x);
  for (const x of ['usuarios', 'historico', 'ajustes', 'linkedin/conectar', 'linkedin/volta']) assert.equal(await st(`/portal/${x}`, dois.c), 403, x);
  for (const x of ['clientes', 'agenda', 'publicacoes', 'perfil', 'busca', 'avisos']) assert.equal(await st(`/portal/${x}`, um.c), 200, x);
  for (const acao of ['aprovar', 'publicada', 'enviar', 'apagar', 'publicar']) assert.equal(await st('/portal/publicacoes', um.c, { id, acao, titulo_pt: 'x', texto_pt: 'y' }), 403, acao);
  assert.equal(await st('/portal/publicacoes', um.c, { id, acao: 'salvar', titulo_pt: 'Novo', texto_pt: 'y', no_ar: '1', link: 'https://www.linkedin.com/posts/x' }), 303);
  const p = banco.publicacao(id)!;
  assert.deepEqual([p.titulo_pt, p.no_ar, p.link, p.estado], ['Novo', 0, '', 'rascunho']);
  for (const acao of ['apagar', 'proposta']) assert.equal(await st('/portal/clientes', um.c, { chave: cli, acao, nome: 'x' }), 403);
  const inicio = await (await pedir('/portal', undefined, um.c)).text();
  assert.ok(!/portal\/(orcamentos|usuarios|ajustes|acessos)/.test(inicio));
  for (const k of [um.c, dois.c]) assert.equal(await st('/portal/usuarios', k, { acao: 'convidar', email: 'z@x.co', nivel: '3', funcao: 'Comercial' }), 403);
  await pedir('/portal/perfil', { acao: 'salvar', nome: 'Um', nivel: '3', funcao: 'Gestão' }, um.c);
  assert.deepEqual([banco.usuario('um@x.co')!.nivel, banco.usuario('um@x.co')!.nome], [1, 'Um']);
});
test('nível 3 edita e bloqueia; bloqueio vale na hora; dono e a própria conta ficam protegidos', async () => {
  const { c } = await entrar(), um = await acesso(c, 'um@x.co', '1'), tres = await acesso(c, 'tres@x.co', '3'), dono = banco.usuario('contato@indmeth.com.br')!;
  const faz = async (k: string, id: string, acao: string, d = {}) => (await pedir('/portal/usuarios', { id, acao, ...d }, k)).status;
  await faz(tres.c, um.u.id, 'salvar', { nivel: '2', funcao: 'Gestão', nome: 'Outro' });
  assert.deepEqual([banco.usuario('um@x.co')!.nivel, banco.usuario('um@x.co')!.funcao], [2, 'Gestão']);
  assert.equal((await pedir('/portal/orcamentos', undefined, um.c)).status, 200);
  for (const a of ['bloquear', 'apagar']) { assert.equal(await faz(tres.c, dono.id, a), 403); assert.equal(await faz(tres.c, tres.u.id, a), 403); }
  await faz(tres.c, dono.id, 'salvar', { nivel: '1' }); await faz(tres.c, tres.u.id, 'salvar', { nivel: '1' });
  assert.deepEqual([banco.usuario(dono.id)!.nivel, banco.usuario(tres.u.id)!.nivel], [3, 3]);
  assert.equal(await faz(tres.c, um.u.id, 'apagar'), 400);
  await faz(tres.c, um.u.id, 'bloquear');
  assert.equal((await pedir('/portal/clientes', undefined, um.c)).status, 303);
  assert.equal((await pedir('/portal/senha', { email: 'um@x.co', senha: 'Torno-CNC-2027' })).status, 403);
  const n = enviados.length; await pedir('/portal/entrar', { email: 'um@x.co' });
  assert.equal(enviados.length, n);
  await faz(tres.c, um.u.id, 'liberar');
  assert.equal((await pedir('/portal/senha', { email: 'um@x.co', senha: 'Torno-CNC-2027' })).status, 303);
  await faz(tres.c, um.u.id, 'bloquear'); await faz(tres.c, um.u.id, 'apagar');
  assert.equal(banco.usuario('um@x.co'), null);
  await pedir('/portal/usuarios', { acao: 'adicionar', funcao: 'Compras' }, c);
  await pedir('/portal/usuarios', { acao: 'renomear', de: 'Comercial', funcao: 'Vendas' }, c);
  assert.ok(banco.funcoes().includes('Compras') && banco.usuario('tres@x.co')!.funcao === 'Vendas');
  assert.equal((await pedir('/portal/usuarios', { acao: 'tirar', de: 'Vendas' }, c)).status, 400);
});
test('senha: oito erros travam, código por e-mail cria outra e encerra as sessões; convite vence', async () => {
  const { c } = await entrar(), um = await acesso(c, 'um@x.co', '1');
  for (let i = 0; i < 8; i++) assert.equal((await pedir('/portal/senha', { email: 'um@x.co', senha: 'errada' })).status, 403);
  assert.equal((await pedir('/portal/senha', { email: 'um@x.co', senha: 'Torno-CNC-2027' })).status, 403);
  assert.equal((await pedir('/portal/perfil', { acao: 'senha', atual: 'x', senha: 'Fresa-CNC-2027', senha2: 'Fresa-CNC-2027' }, um.c)).status, 403);
  const t = await (await pedir('/portal/entrar', { email: 'um@x.co' })).text(), pedido = t.match(/name="pedido" value="([^"]+)"/)![1], codigo = enviados.at(-1).subject.slice(0, 6);
  assert.equal((await pedir('/portal/codigo', { pedido, email: 'um@x.co', codigo, senha: '123' })).status, 400);
  assert.equal((await pedir('/portal/codigo', { pedido, email: 'um@x.co', codigo, senha: 'Fresa-CNC-2027' })).status, 303);
  assert.equal((await pedir('/portal/clientes', undefined, um.c)).status, 303);
  assert.equal((await pedir('/portal/senha', { email: 'um@x.co', senha: 'Fresa-CNC-2027' })).status, 303);
  await convidar(c, 'b@x.co', '1');
  const b = banco.usuario('b@x.co')!;
  db.exec('UPDATE usuarios SET vence = 1 WHERE email = ?'.replace('?', "'b@x.co'"));
  assert.equal((await pedir(`/portal/convite?t=${b.convite}`)).status, 404);
  await pedir('/portal/usuarios', { id: b.id, acao: 'reenviar' }, c);
  assert.equal((await pedir(`/portal/convite?t=${b.convite}`)).status, 404);
  assert.equal((await pedir(`/portal/convite?t=${banco.usuario('b@x.co')!.convite}`)).status, 200);
});
test('agente: notícia lê o artigo, tema livre pesquisa e guarda as páginas; foto traz o crédito', async () => {
  const { c } = await entrar(); env.ANTHROPIC_API_KEY = 'k';
  const corpos: any[] = [], foto = new Uint8Array(30_000).fill(7); foto.set([0xff, 0xd8]);
  let indice = 0;
  globalThis.fetch = (async (u: string, o: any = {}) => {
    u = String(u);
    if (u.includes('anthropic.com')) {
      const b = JSON.parse(o.body); corpos.push(b);
      const texto = b.tools ? '1. VERIFIED FACTS' : b.messages[0].content.startsWith?.('Items') || /\nItems:\n|^Items:/.test(b.messages[0].content) ? JSON.stringify({ indice }) : JSON.stringify(saida);
      return Response.json({ id: 'm', type: 'message', role: 'assistant', model: b.model, stop_reason: 'end_turn', content: [{ type: 'text', text: texto, ...(b.tools ? { citations: [{ type: 'web_search_result_location', url: 'https://www.lean.org/x', title: 'Lean', cited_text: '', encrypted_index: '' }] } : {}) }], usage: { input_tokens: 1, output_tokens: 1 } });
    }
    if (u.includes('openverse')) return Response.json({ results: [{ url: 'https://fotos.teste/a.jpg', creator: 'Rui', license: 'by', license_version: '4.0', foreign_landing_url: 'https://fotos.teste/a', width: 1200 }] });
    if (u.includes('fotos.teste')) return new Response(foto, { headers: { 'Content-Type': 'image/jpeg' } });
    if (u.endsWith('/artigo')) return new Response(`<article><p>${'O texto completo do artigo sobre produção. '.repeat(14)}</p></article>`);
    return new Response(`<rss><title>Fonte</title><item><title>Fábrica &amp; IA</title><link>https://n.teste/artigo</link><pubDate>${new Date().toUTCString()}</pubDate><description>r</description></item></rss>`);
  }) as any;
  banco.gravarAjuste('estilo', 'banco'); banco.gravarAjuste('modelo', 'claude-haiku-5-5'); banco.gravarAjuste('fontes', '["https://n.teste/rss"]');
  const pedirTexto = async (tipo: string) => { const id = banco.pedirTexto({ data: hoje(), hora: '10:00', tipo, pedido: tipo === 'livre' ? 'setup rápido' : '', origem: 'pedido' }); await trabalhar(env, D()); return banco.publicacao(id)!; };
  const n = await pedirTexto('noticia');
  assert.equal(n.estado, 'rascunho', n.erro);
  assert.match(corpos.at(-1).messages[0].content, /O texto completo do artigo/);
  assert.ok(corpos.every((b) => b.model === 'claude-haiku-5-5' && !b.fallbacks));
  assert.ok(n.texto_pt.endsWith('https://n.teste/artigo'));
  const arte = JSON.parse(n.arte);
  assert.deepEqual([arte.fundo, arte.credito.nome, banco.artes(n.id).length], ['foto', 'Rui (CC BY 4.0)', 1]);
  assert.equal((await pedirTexto('noticia')).estado, 'falhou');
  const l = await pedirTexto('livre');
  assert.deepEqual([l.estado, JSON.parse(l.fontes)[0].link], ['rascunho', 'https://www.lean.org/x']);
  assert.match(corpos.at(-2).messages[0].content, /lean\.org/);
  const r = await pedir('/portal/publicacoes', { id: l.id, acao: 'foto', busca: 'factory' }, c);
  assert.equal((await r.json() as any).credito.fonte, 'Openverse');
  // Modelo e capa escolhidos na própria publicação; se o motor maior falha, o menor responde.
  const usados: string[] = [];
  env.AI = { run: async (m: string) => { usados.push(m); if (m.endsWith('9b')) throw new Error('3040: capacity'); return { image: btoa('imagem') }; } } as any;
  const novo = await pedir('/portal/publicacoes', { acao: 'gerar', data: hoje(), hora: '11:00', tipo: 'metodo', modelo: 'claude-sonnet-5-6', estilo: 'ia' }, c);
  await trabalhar(env, D());
  const g = banco.publicacao(novo.headers.get('Location')!.split('id=')[1])!, ga = JSON.parse(g.arte);
  assert.deepEqual([g.estado, corpos.at(-1).model, ga.modelo, ga.fundo, usados.length, banco.artes(g.id).length], ['rascunho', 'claude-sonnet-5-6', 'claude-sonnet-5-6', 'foto', 2, 1]);
  env.AI = { run: async () => { throw new Error('4006: you have used up your daily free allocation of neurons'); } } as any;
  const sem = await pedir('/portal/publicacoes', { id: g.id, acao: 'pintar', cena: 'x' }, c);
  assert.match(await sem.text(), /cota gratuita/); delete env.AI;
});
test('sem o LinkedIn ligado: lembra uma vez na hora e marcar como publicada põe no site', async () => {
  const { c } = await entrar(), id = await publicar(c, { link: '', data: hoje() });
  await pedir('/portal/publicacoes', { id, titulo_pt: 'T', texto_pt: 'x', hora: '00:00', acao: 'aprovar' }, c);
  db.exec(`UPDATE pauta SET hora = '${new Date(Date.now() - 3 * 3_600_000 - 60_000).toISOString().slice(11, 16)}'`);
  const n = enviados.length;
  await trabalhar(env, D()); await trabalhar(env, D());
  if (new Date(Date.now() - 3 * 3_600_000).toISOString().slice(11, 16) > '00:01') assert.equal(enviados.length, n + 1);
  await pedir('/portal/publicacoes', { id, titulo_pt: 'T', texto_pt: 'x', acao: 'publicada' }, c);
  assert.deepEqual([banco.publicacao(id)!.estado, banco.publicacao(id)!.no_ar], ['publicada', 1]);
});
