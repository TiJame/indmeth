import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { visita } from './acessos.ts';
import { copiaveis, hoje, maisDias, type Banco } from './banco.ts';
import { abrir, fechar } from './fio.ts';
import { novoBanco, segundoBanco } from './teste-banco.ts';
import { orcamentoDoCliente } from './aceite.ts';
import { b64, cifrarPush, de64, empurrar } from './avisos.ts';
import { avaliacao } from './avaliacao.ts';
import { recolher } from './clientes.ts';
import { assinar, decidir, enviarNovidades } from './newsletter.ts';
import { numero } from './orcamentos.ts';
import { escapar, lerLigacao } from './linkedin.ts';
import { portal } from './portal.ts';
import { cpfCerto, senhaRuim } from './pessoa.ts';
import { trabalhar } from './trabalho.ts';
import { comPublicacoes, imagem, linkLinkedin } from './publicacoes.ts';

const P = 'https://portal.indmeth.com.br', S = 'https://indmeth.com.br';
let env: any, kv: Map<string, { v: string; o: any }>, banco: Banco, enviados: any[], aceita: () => boolean, cru: (c: string) => Promise<any[]>;
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Mobile Safari';

beforeEach(async () => {
  kv = new Map(); enviados = []; aceita = () => true;
  ({ banco, cru } = await novoBanco());
  const ler = (k: string) => (kv.has(k) ? JSON.parse(kv.get(k)!.v) : null);
  const livre = { limit: async () => ({ success: true }) };
  env = {
    SITE: S, RESEND_API_KEY: 'r', PAUSA: 0, LIMITE: livre, LIMITE_SITE: livre,
    DADOS: { idFromName: () => 1, get: () => ({ chamar: async (m: string, a: unknown[]) => structuredClone(await (banco as any)[m](...a)), situacao: async () => ({ lugar: 'nuvem', ligado: false, nuvem: 1, servidor: null }) }) },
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
const cadastro = { nome: 'Ana <i>', empresa: 'Metal <b>', documento: '11.222.333/0001-81', telefone: '19 99999-0000', email: 'ana@x.co', cep: '13480-000', rua: 'Rua A', numero: '10', bairro: 'Centro', cidade: 'Limeira', uf: 'SP' };
const criar = async (c: string, d = {}) => new URL((await pedir('/portal/clientes', { acao: 'criar', ...cadastro, ...d }, c)).headers.get('Location')!, P).searchParams.get('ficha')!;
const onde = (r: Response) => r.headers.get('Location')!;

test('entra com o código do e-mail, e o código serve uma vez só', async () => {
  const { r, n, codigo, c } = await entrar();
  assert.equal(r.status, 303);
  assert.match(r.headers.get('Set-Cookie')!, /^__Host-portal=\w{64}; Path=\/; Secure; HttpOnly; SameSite=Lax/);
  assert.match(await (await pedir('/portal', undefined, c)).text(), /Próximos dias/);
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
  assert.match(await (await pedir('/portal', undefined, c)).text(), /Próximos dias/);
  env.PORTAL_EMAILS = '';
  assert.match(await (await pedir('/portal', undefined, c)).text(), /action="\/portal\/senha"/);
});
test('código: cinco tentativas, dez minutos e doze pedidos por hora', async () => {
  const email = 'contato@indmeth.com.br';
  const t = await (await pedir('/portal/entrar', { email })).text(), n = t.match(/name="pedido" value="([^"]+)"/)![1], certo = enviados[0].subject.slice(0, 6), errado = certo === '000000' ? '000001' : '000000';
  for (let i = 0; i < 5; i++) assert.equal((await pedir('/portal/codigo', { pedido: n, email, codigo: errado })).status, 403);
  assert.equal((await pedir('/portal/codigo', { pedido: n, email, codigo: certo })).status, 403);
  const t2 = await (await pedir('/portal/entrar', { email })).text(), n2 = t2.match(/name="pedido" value="([^"]+)"/)![1];
  await cru('UPDATE codigos SET criado = criado - 601000');
  assert.equal((await pedir('/portal/codigo', { pedido: n2, email, codigo: enviados[1].subject.slice(0, 6) })).status, 403);
  for (let i = 0; i < 10; i++) await pedir('/portal/entrar', { email });
  assert.equal((await pedir('/portal/entrar', { email })).status, 429);
});
test('sem entrar, nenhuma tela nem gravação; de outro site, recusado', async () => {
  for (const x of ['clientes', 'orcamentos', 'agenda', 'publicacoes', 'programa', 'assinantes', 'acessos', 'logs', 'ajustes', 'usuarios', 'perfil', 'busca', 'avisos', 'notificacoes', 'cronograma', 'linkedin/conectar', 'linkedin/volta']) {
    assert.equal((await pedir(`/portal/${x}`)).status, 303, x);
    assert.equal((await pedir(`/portal/${x}`, { acao: 'criar', nome: 'A' })).status, 403, x);
    assert.equal((await pedir(`/portal/${x}`, undefined, '__Host-portal=' + 'a'.repeat(64))).status, 303, x);
  }
  const { c } = await entrar();
  assert.equal((await pedir('/portal/clientes', { acao: 'criar', nome: 'A' }, c, 'https://mau.teste')).status, 403);
  assert.equal(kv.size, 0);
});
const servico = async (c: string, d: Record<string, string> = {}) => { const chave = d.cliente ?? (await criar(c)); return new URL(onde(await pedir('/portal/servicos', { acao: 'criar', titulo: 'Mapa', ...d, cliente: chave }, c)), P).searchParams.get('id')!; };
test('contato do site abre solicitação, vira cliente com cadastro completo e não repete ficha', async () => {
  const { c } = await entrar(), quando = new Date(Date.now() - 86_400_000).toISOString(), novo = () => { const id = crypto.randomUUID(); return { id, chave: `contato:${quando}:${id}` }; };
  const a = novo(), b = novo(), ficha = (id: string) => ({ v: JSON.stringify({ id, quando, nome: 'Rui', email: 'rui@x.co', mensagem: '<script>alert(1)</script>', idioma: 'pt' }), o: {} });
  kv.set(a.chave, ficha(a.id)); await recolher(env, true); await recolher(env, true);
  kv.set(b.chave, ficha(b.id)); await recolher(env, true);
  assert.deepEqual([kv.size, (await banco.clientes()).length, (await banco.servicos()).map((s) => [s.fase, s.sub, s.cliente === a.chave, s.numero]).sort()], [0, 1, [['solicitado', 'nao_iniciado', true, 'S-0001'], ['solicitado', 'nao_iniciado', true, 'S-0002']]]);
  const lista = async (v = '') => (await pedir(`/portal/clientes${v}`, undefined, c)).text();
  assert.ok(!(await lista()).includes('Rui') && (await lista('?ver=contatos')).includes('Rui'));
  const tela = await (await pedir(`/portal/servicos?id=${a.id}`, undefined, c)).text();
  assert.ok(!tela.includes('<script>alert') && /Registrar primeiro contato/.test(tela) && /Abre depois de: primeiro contato/.test(tela));
  const eu = (await banco.usuario('contato@indmeth.com.br'))!;
  assert.equal((await pedir('/portal/servicos', { id: a.id, acao: 'contato', responsavel: '' }, c)).status, 400);
  await pedir('/portal/servicos', { id: a.id, acao: 'contato', responsavel: eu.id, canal: 'WhatsApp', nota: 'Quer medir' }, c);
  assert.deepEqual([(await banco.servico(a.id))!.sub, (await banco.servico(a.id))!.responsavel], ['iniciado', eu.id]);
  assert.equal(onde(await pedir('/portal/clientes', { ...cadastro, chave: a.chave, servico: a.id, acao: 'salvar', nome: 'Rui', empresa: 'Fábrica' }, c)), `/portal/servicos?id=${a.id}`);
  assert.match(await lista(), /Fábrica/);
  assert.match(await (await pedir(`/portal/servicos?id=${a.id}`, undefined, c)).text(), /Gerar orçamento/);
  await pedir('/portal/servicos', { id: a.id, acao: 'raiox', c_pessoas: '2', c_horas: '5', c_custo: '40', p_processo: 'Apontamento', p_medir: 'Tempo\nRetrabalho', p_validade: '2027-01-31' }, c);
  assert.match(await (await pedir(`/portal/servicos?id=${a.id}`, undefined, c)).text(), /480 horas por ano, ou R\$ 19\.200/);
  const prop = await (await pedir(`/portal/servicos?raiox=${a.id}`, undefined, c)).text();
  for (const x of ['Apontamento', '<li>Retrabalho</li>', 'Rui, Fábrica', '31 de janeiro de 2027', 'Falta preencher: O que ouvimos']) assert.ok(prop.includes(x), x);
  for (const ruim of [`fila:${a.id}`, 'x', '']) assert.equal((await pedir('/portal/clientes', { chave: ruim, acao: 'apagar' }, c)).status, 400);
  await pedir('/portal/clientes', { chave: a.chave, acao: 'apagar' }, c);
  assert.deepEqual([await banco.cliente(a.chave), (await banco.servicos()).length], [null, 0]);
});
const base = (d: Record<string, string> = {}): [string, string][] => { const m: Record<string, string> = { titulo: 'Cronoanálise', idioma: 'pt', moeda: 'BRL', data: '2026-12-28', validade: maisDias(hoje(), 10), entregas: 'Folha\nResumo', desconto: '100', acao: 'salvar', m_inicio: '2027-01-04', m_cal: '5', ...d }; return [...Object.entries(m), ['o', 'Medição'], ['q', '40'], ['u', 'h'], ['v', '1.000,50'], ['o', ''], ['q', '9'], ['u', ''], ['v', '9'], ['o', 'Viagem'], ['q', '1'], ['u', ''], ['v', '200'], ['m_n', 'Medir'], ['m_d', '5'], ['m_j', '0'], ['m_n', 'Redesenhar'], ['m_d', '3'], ['m_j', '0'], ['m_n', 'Treinar'], ['m_d', '2'], ['m_j', '1'], ['m_n', ''], ['m_d', ''], ['m_j', '0']]; };
const orcar = async (c: string, d: Record<string, string> = {}) => new URL(onde(await pedir('/portal/orcamentos', base(d.id || d.servico ? d : { servico: await servico(c), ...d }), c)), P).searchParams.get('id')!;
const cliente = async (token: string, d?: Record<string, string>, origem = S) => {
  const fila: Promise<unknown>[] = [], r = await orcamentoDoCliente(new Request(`${S}/orcamento?t=${token}`, { method: d ? 'POST' : 'GET', headers: { Origin: origem }, body: d && new URLSearchParams(d) }), env, (p) => fila.push(p));
  await Promise.all(fila); return r;
};
test('orçamento: nasce no serviço, com conta, número do ano, cronograma macro, folha, duplicar e apagar', async () => {
  for (const [t, n] of [['1.234,56', 1234.56], ['1234.56', 1234.56], ['1.234', 1234], ['12,5', 12.5], ['', 0], ['x', 0]] as const) assert.equal(numero(t), n, t);
  const { c } = await entrar(), sv = await servico(c), id = await orcar(c, { servico: sv }), [ano, mes] = hoje().split('-');
  const o = (await banco.orcamento(id))!, s = async () => (await banco.servico(sv))!, p = await banco.projeto(sv);
  assert.deepEqual([o.numero, (await s()).numero, (await s()).fase, (await s()).sub, (await s()).titulo], [`${ano}${mes}-0001-0001`, o.numero, 'orcamento', 'gerado', 'Cronoanálise']);
  assert.deepEqual(p.linhas.map((l) => [l.nome, l.inicio, l.fim]), [['Medir', '2027-01-04', '2027-01-08'], ['Redesenhar', '2027-01-11', '2027-01-13'], ['Treinar', '2027-01-11', '2027-01-12']]);
  assert.equal((await s()).prazo, '2027-01-13');
  const folha = await (await pedir(`/portal/orcamentos?folha=${id}`, undefined, c)).text();
  for (const x of [o.numero, 'Ana &#60;i&#62;, Metal &#60;b&#62;', '<li>Resumo</li>', 'R$\u00a040.120,00', '40 h', 'Cronograma previsto', '5 dias úteis']) assert.ok(folha.includes(x), x);
  await pedir('/portal/orcamentos', { id, acao: 'copiar' }, c);
  assert.deepEqual((await banco.orcamentos()).map((x) => [x.numero.slice(-4), x.estado, x.servico === sv]), [['0002', 'rascunho', true], ['0001', 'rascunho', true]]);
  for (const x of await banco.orcamentos()) await pedir('/portal/orcamentos', { id: x.id, acao: 'apagar' }, c);
  assert.deepEqual([(await s()).fase, (await s()).sub, (await banco.projeto(sv)).linhas.length], ['solicitado', 'iniciado', 0], 'sem orçamento, volta para a solicitação');
  await orcar(c, { servico: sv });
  assert.deepEqual((await banco.orcamentos()).map((x) => x.numero.slice(-4)), ['0003'], 'número apagado não volta');
  assert.equal((await pedir('/portal/orcamentos', base({ servico: '' }), c)).status, 400, 'fora de um serviço, não');
  assert.equal((await pedir('/portal/orcamentos', base({ servico: sv }).filter(([k]) => !k.startsWith('m_')), c)).status, 400, 'sem cronograma, não');
  const contato = await servico(c, { cliente: await criar(c, { documento: '' }) });
  assert.equal((await pedir('/portal/orcamentos', base({ servico: contato }), c)).status, 400, 'sem cadastro completo, não');
  assert.equal((await pedir(`/portal/orcamentos?id=${id}`, undefined, c)).status, 404);
});
test('orçamento: envia, o cliente lê e aceita uma vez, e o serviço vai para pagamento', async () => {
  const { c } = await entrar(), id = await orcar(c), token = (await banco.orcamento(id))!.token;
  assert.match(await (await cliente(token)).text(), /Orçamento em revisão/);
  assert.equal((await cliente('x')).status, 404);
  aceita = () => false;
  assert.equal((await pedir('/portal/orcamentos', { id, acao: 'mandar', para: 'rui@x.co', recado: 'Oi' }, c)).status, 503);
  assert.equal((await banco.orcamento(id))!.estado, 'rascunho', 'sem e-mail entregue, não vira enviado');
  aceita = () => true;
  assert.equal((await pedir('/portal/orcamentos', { id, acao: 'mandar', para: 'rui', recado: 'Oi' }, c)).status, 400);
  await pedir('/portal/orcamentos', { id, acao: 'mandar', para: 'rui@x.co', recado: 'Oi <i>' }, c);
  const m = enviados.at(-1); assert.deepEqual([m.to[0], m.text.includes(`${S}/orcamento?t=${token}`), m.html.includes('<i>')], ['rui@x.co', true, false]);
  await cliente(token, { acao: 'visto' });
  const li = { acao: 'aceitar', nome: 'Rui <s>', cargo: 'Dono', li: '1', revisao: '1' };
  assert.equal((await cliente(token, li, 'https://mau.teste')).status, 403);
  assert.equal((await cliente(token, { ...li, nome: '' })).status, 400);
  assert.equal((await cliente(token, { ...li, revisao: '2' })).status, 409);
  const n = enviados.length;
  assert.equal((await cliente(token, li)).status, 303);
  assert.equal((await cliente(token, li)).status, 409);
  assert.deepEqual([enviados.length - n, enviados[n].subject.includes('aceito'), enviados[n + 1].to[0]], [2, true, 'rui@x.co']);
  const o = (await banco.orcamento(id))!, s = (await banco.servicos())[0], pagina = await (await cliente(token)).text();
  assert.ok(pagina.includes('Aceito por Rui &#60;s&#62;') && !pagina.includes('name="li"'));
  assert.deepEqual([o.estado, s.numero, s.orcamento, s.fase, s.sub, (await banco.servicos()).length], ['aceito', o.numero, id, 'pagamento', 'aguardando', 1]);
  assert.equal((await pedir('/portal/orcamentos', base({ id }), c)).status, 409);
  assert.equal((await pedir('/portal/orcamentos', { id, acao: 'apagar' }, c)).status, 409);
});
test('orçamento: pedido de ajuste vira revisão, e o link antigo não aceita a versão nova sem envio', async () => {
  const { c } = await entrar(), id = await orcar(c), o = (await banco.orcamento(id))!, mandar = () => pedir('/portal/orcamentos', { id, acao: 'mandar', para: 'rui@x.co', recado: 'Oi' }, c);
  await mandar();
  assert.equal((await cliente(o.token, { acao: 'ajuste', nome: 'Rui', texto: '', revisao: '1' })).status, 400);
  await cliente(o.token, { acao: 'ajuste', nome: 'Rui', texto: 'Menos horas', revisao: '1' });
  assert.match(await (await pedir(`/portal/orcamentos?id=${id}`, undefined, c)).text(), /Menos horas/);
  assert.equal((await (await pedir('/portal/avisos', undefined, c)).json() as any).contas.orcamentos, 1);
  assert.equal((await banco.servico(o.servico))!.sub, 'ajuste');
  await orcar(c, { id, desconto: '200' });
  assert.equal((await banco.servico(o.servico))!.sub, 'gerado');
  assert.equal((await cliente(o.token, { acao: 'aceitar', nome: 'Rui', li: '1', revisao: '2' })).status, 409);
  await pedir('/portal/orcamentos', { id, acao: 'link' }, c);
  assert.match(await (await cliente(o.token)).text(), /rev\. 2/);
  await cliente(o.token, { acao: 'recusar', revisao: '2' });
  assert.equal((await banco.orcamento(id))!.estado, 'recusado');
  const outro = await orcar(c, { validade: maisDias(hoje(), -1) });
  assert.equal((await pedir('/portal/orcamentos', { id: outro, acao: 'mandar', para: 'rui@x.co' }, c)).status, 400);
});
const fase = async (i: string) => { const s = (await banco.servico(i))!; return [s.fase, s.sub]; };
const mexer = (c: string, i: string, d: Record<string, string>) => pedir('/portal/cronograma', { servico: i, json: '1', ...d }, c);
test('serviço: do aceite ao feedback, cada passo muda a fase sozinho e só abre depois do anterior', async () => {
  const { c } = await entrar(), id = await orcar(c, { m_inicio: '2026-01-05' }), sv = (await banco.orcamento(id))!.servico;
  assert.equal((await mexer(c, sv, { acao: 'nova', nome: 'Extra' })).status, 400, 'antes do aceite, muda pelo orçamento');
  await pedir('/portal/orcamentos', { id, acao: 'link' }, c); assert.deepEqual(await fase(sv), ['orcamento', 'enviado']);
  await cliente((await banco.orcamento(id))!.token, { acao: 'visto' }); assert.deepEqual(await fase(sv), ['orcamento', 'aguardando']);
  assert.equal((await pedir('/portal/servicos', { id: sv, acao: 'pagar', valor: '10', data: hoje() }, c)).status, 409);
  await pedir('/portal/orcamentos', { id, acao: 'aceito', nome: 'Ana' }, c); assert.deepEqual(await fase(sv), ['pagamento', 'aguardando']);
  const [a, b, d] = (await banco.projeto(sv)).linhas;
  assert.equal((await mexer(c, sv, { acao: 'mudar', id: a.id, pct: '10' })).status, 400, 'progresso só com o pagamento');
  await pedir('/portal/servicos', { id: sv, acao: 'pagar', valor: '1.000,00', data: hoje(), forma: 'Pix' }, c); assert.deepEqual(await fase(sv), ['pagamento', 'recebido']);
  const p = await banco.projeto(sv);
  assert.ok(p.resumo!.inicio >= hoje() && p.bases.length === 1 && p.base!.length === 3, 'plano vencido anda para hoje e vira linha de base');
  await mexer(c, sv, { acao: 'mudar', id: a.id, pct: '50' }); assert.deepEqual(await fase(sv), ['andamento', 'Medir']);
  await mexer(c, sv, { acao: 'mudar', id: a.id, pct: '100' }); assert.deepEqual(await fase(sv), ['andamento', 'Redesenhar']);
  assert.equal((await pedir('/portal/servicos', { id: sv, acao: 'entregue' }, c)).status, 409);
  for (const x of [b, d]) await mexer(c, sv, { acao: 'mudar', id: x.id, pct: '100' });
  assert.deepEqual(await fase(sv), ['finalizado', 'aguardando']);
  await pedir('/portal/servicos', { id: sv, acao: 'entregar', para: 'ana@x.co', recado: 'Pronto <i>' }, c);
  const s = (await banco.servico(sv))!, m = enviados.at(-1), ava = async (dd?: Record<string, string>, origem = S) => avaliacao(new Request(`${S}/avaliacao?t=${s.token}`, { method: dd ? 'POST' : 'GET', headers: { Origin: origem }, body: dd && new URLSearchParams(dd) }), env, () => {});
  assert.deepEqual([m.to[0], m.text.includes(`${S}/avaliacao?t=${s.token}`), m.html.includes('<i>')], ['ana@x.co', true, false]);
  assert.match(await (await ava()).text(), /Como foi o serviço/);
  assert.deepEqual([(await ava({ nota: '9', nome: 'A' })).status, (await ava({ nota: '5', nome: 'A' }, 'https://mau.teste')).status, (await ava({ nota: '5', nome: 'Ana', texto: 'Ótimo' })).status], [400, 403, 303]);
  assert.deepEqual(await fase(sv), ['finalizado', 'respondido']);
  await ava({ nota: '1', nome: 'Outra' });
  assert.equal(JSON.parse((await banco.servico(sv))!.dados).feedback.nota, 5, 'vale uma vez');
  const logs = await (await pedir('/portal/logs?tipo=servico', undefined, c)).text();
  for (const x of ['Fase: Orçamento: enviado para', 'Pagamento registrado', 'Linha de base criada', 'Avaliação de Ana']) assert.ok(logs.includes(x), x);
});
test('fase mudada à mão pede motivo e nível 2, e fica nos logs', async () => {
  const { c } = await entrar(), sv = await servico(c), um = await acesso(c, 'um@x.co', '1');
  assert.equal((await pedir('/portal/servicos', { id: sv, acao: 'fase', para: 'andamento:', motivo: '' }, c)).status, 400);
  assert.equal((await pedir('/portal/servicos', { id: sv, acao: 'fase', para: 'x:y', motivo: 'Cliente pediu' }, c)).status, 400);
  assert.equal((await pedir('/portal/servicos', { id: sv, acao: 'fase', para: 'andamento:', motivo: 'Cliente pediu' }, um.c)).status, 403);
  await pedir('/portal/servicos', { id: sv, acao: 'fase', para: 'andamento:', motivo: 'Cliente pediu urgência' }, c);
  assert.equal((await fase(sv))[0], 'andamento');
  assert.match(await (await pedir('/portal/logs?q=urg%C3%AAncia', undefined, c)).text(), /Fase mudada à mão: Solicitado[\s\S]*Motivo: Cliente pediu urgência/);
  assert.equal((await mexer(um.c, sv, { acao: 'nova', nome: 'Medir', dias: '2' })).status, 200);
  assert.equal((await pedir('/portal/servicos', { id: sv, acao: 'apagar' }, um.c)).status, 403);
  for (const x of [`?id=${sv}`, `?mudar=${sv}&fase=cancelado`]) assert.equal((await pedir(`/portal/servicos${x}`, undefined, c)).status, 200);
});
test('cronograma: subtarefa, dependência sem volta, ordem, linha de base, diário, riscos e horas', async () => {
  const { c } = await entrar(), id = await orcar(c), sv = (await banco.orcamento(id))!.servico;
  await banco.ir(sv, 'andamento', '', 'x', 'teste');
  const j = async (d: Record<string, string>) => (await mexer(c, sv, d)).json() as any, nomes = (x: any) => x.linhas.map((l: any) => `${l.numero} ${l.nome}`);
  let x = await j({ acao: 'nova', nome: 'Filmar', dias: '2', pai: (await banco.projeto(sv)).linhas[0].id });
  assert.deepEqual(nomes(x), ['1 Medir', '1.1 Filmar', '2 Redesenhar', '3 Treinar']);
  const [medir, filmar, redes, treinar] = x.linhas;
  assert.deepEqual([medir.resumo, medir.fim], [true, filmar.fim]);
  assert.equal((await mexer(c, sv, { acao: 'mudar', id: filmar.id, depende: JSON.stringify([{ id: redes.id, tipo: 'TI', folga: 0 }]) })).status, 400, 'não fecha círculo');
  x = await j({ acao: 'mudar', id: treinar.id, depende: JSON.stringify([{ id: redes.id, tipo: 'TI', folga: 1 }]) });
  assert.ok(x.linhas[3].inicio > x.linhas[2].fim);
  x = await j({ acao: 'subir', id: treinar.id }); assert.deepEqual(nomes(x), ['1 Medir', '1.1 Filmar', '2 Treinar', '3 Redesenhar']);
  assert.equal((await mexer(c, sv, { acao: 'recuar', id: treinar.id })).status, 400, 'mover também não fecha círculo'); assert.equal((await banco.projeto(sv)).linhas.length, 4);
  await j({ acao: 'mudar', id: treinar.id, depende: '[]' }); x = await j({ acao: 'recuar', id: treinar.id }); assert.deepEqual(nomes(x), ['1 Medir', '1.1 Filmar', '1.2 Treinar', '2 Redesenhar']);
  x = await j({ acao: 'apagar', id: filmar.id }); assert.equal(x.linhas.length, 3);
  const antes = x.resumo.fim; await j({ acao: 'base', nome: 'Plano B' });
  x = await j({ acao: 'mudar', id: redes.id, dias: '9' });
  assert.ok(x.resumo.fim > antes && x.resumo.desvio > 0 && x.linhas.at(-1).b);
  for (const d of [{ dias: '-1' }, { inicio: 'x' }, { pct: '101' }, { fim: '2020-01-01' }]) assert.equal((await mexer(c, sv, { acao: 'mudar', id: redes.id, ...d } as any)).status, 400, JSON.stringify(d));
  const eu = (await banco.usuario('contato@indmeth.com.br'))!, reg = (d: Record<string, string>) => pedir('/portal/cronograma', { servico: sv, acao: 'registrar', data: hoje(), ...d }, c);
  assert.equal(onde(await reg({ tipo: 'risco', titulo: 'Falta de luz <b>', chance: '3', impacto: '3', estado: 'aberto', responsavel: eu.id })), `/portal/cronograma?id=${sv}&ver=risco`);
  await reg({ tipo: 'problema', titulo: 'Máquina parada', estado: 'aberto', impacto: '2' }); await reg({ tipo: 'diario', titulo: 'Primeiro dia' }); await reg({ tipo: 'apontamento', titulo: 'Filmagem', horas: '2,5', responsavel: eu.id });
  assert.equal((await reg({ tipo: 'apontamento', titulo: 'x', horas: '30' })).status, 400);
  const ver = async (v: string) => (await pedir(`/portal/cronograma?id=${sv}&ver=${v}`, undefined, c)).text();
  assert.match(await ver('risco'), /Falta de luz &#60;b&#62;[\s\S]*Risco alto/); assert.match(await ver('apontamento'), /2,5 h/); assert.match(await ver('bases'), /Plano B/);
  for (const r of await banco.registros(sv)) assert.equal((await pedir(`/portal/cronograma?id=${sv}&registro=${r.id}`, undefined, c)).status, 200);
  assert.match(await (await pedir(`/portal/servicos?id=${sv}`, undefined, c)).text(), /1 risco, 1 problema/);
  for (const v of ['&nova', `&tarefa=${redes.id}`]) assert.equal((await pedir(`/portal/cronograma?id=${sv}${v}`, undefined, c)).status, 200);
});
test('prazos por fase: cores de Ajustes, avisos sem repetir e contagem do sino', async () => {
  const { c } = await entrar(), um = await acesso(c, 'um@x.co', '1'), sv = await servico(c), quadro = async (v = '') => (await pedir(`/portal/servicos${v}`, undefined, c)).text();
  const r = await banco.regras(), forma = (d: Record<string, string> = {}) => ({ acao: 'prazos', ...Object.fromEntries(Object.entries(r.fases).flatMap(([k, x]) => Object.entries(x).map(([n, y]) => [`${k}_${n}`, String(y)]))), ...Object.fromEntries(Object.entries(r.execucao).map(([k, y]) => [`execucao_${k}`, String(y)])), ...Object.fromEntries(Object.entries(r.cores).map(([k, y]) => [`cor_${k}`, y])), ...d });
  assert.equal((await pedir('/portal/ajustes', forma({ solicitado_amarelo: '1', solicitado_vermelho: '3' }), c)).status, 400);
  assert.equal((await pedir('/portal/ajustes', forma({ cor_sem: 'x' }), c)).status, 400);
  await pedir('/portal/ajustes', forma({ solicitado_prazo: '5', solicitado_amarelo: '90', solicitado_vermelho: '0', cor_atencao: 'roxo' }), c);
  assert.match(await quadro(), new RegExp(`p-roxo" data-janela data-arrasta="${sv}"`));
  await banco.vigiar(); await banco.vigiar();
  const do1 = await banco.avisosDe('um@x.co');
  assert.equal(do1.filter((a) => /: Solicitado/.test(a.titulo)).length, 1, 'um aviso por mudança de cor');
  await cru(`UPDATE servicos SET desde = '${hoje(60)}' WHERE id = '${sv}'`);
  assert.match(await quadro('?ver=prazo'), /dias de atraso/);
  const n = async () => (await (await pedir('/portal/avisos', undefined, um.c)).json() as any).contas.sino, antes = await n();
  await banco.vigiar(); assert.equal(await n(), antes + 1);
  assert.ok(!(await banco.avisosDe('contato@indmeth.com.br')).some((a) => a.titulo === 'Nova solicitação'), 'quem criou não é avisado');
  await pedir('/portal/notificacoes', { acao: 'ler' }, um.c); assert.equal(await n(), 0);
  assert.equal((await pedir('/portal/notificacoes', undefined, um.c)).status, 200);
});
test('avisos no aparelho: só servidores conhecidos, cifrados, e somem ao sair', async () => {
  const { c } = await entrar(), um = await acesso(c, 'um@x.co', '1'), par = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair;
  const p256dh = b64(await crypto.subtle.exportKey('raw', par.publicKey)), auth = b64(crypto.getRandomValues(new Uint8Array(16))), liga = (endpoint: string) => pedir('/portal/notificacoes', { acao: 'ligar', endpoint, p256dh, auth }, um.c);
  for (const mau of ['https://mau.teste/x', 'http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.mau.teste/x']) assert.equal((await liga(mau)).status, 400, mau);
  assert.equal((await liga('https://web.push.apple.com/abc')).status, 200);
  await servico(c);
  const vistos: [string, any][] = []; globalThis.fetch = (async (u: string, o: any) => { vistos.push([u, o]); return new Response('', { status: 201 }); }) as any;
  await empurrar(env); await empurrar(env);
  assert.equal(vistos.length, 1, 'cada aviso sai uma vez');
  assert.deepEqual([vistos[0][0], vistos[0][1].headers['Content-Encoding'], /^vapid t=[\w-]+\.[\w-]+\.[\w-]+, k=[\w-]{87}$/.test(vistos[0][1].headers.Authorization)], ['https://web.push.apple.com/abc', 'aes128gcm', true]);
  await pedir('/portal/sair', {}, um.c);
  assert.equal((await banco.aparelhosDe('um@x.co')).length, 0);
});
test('cifra dos avisos bate com o exemplo da RFC 8291', async () => {
  const pub = 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8', x = b64(de64(pub).slice(1, 33)), y = b64(de64(pub).slice(33));
  const par = { publicKey: await crypto.subtle.importKey('raw', de64(pub), { name: 'ECDH', namedCurve: 'P-256' }, true, []), privateKey: await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x, y, d: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw' }, { name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']) } as CryptoKeyPair;
  const r = await cifrarPush('When I grow up, I want to be a watermelon', 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', 'BTBZMqHH6r4Tts7J_aSIgg', par, de64('DGv6ra1nlYgDCS1FRnbzlw'));
  assert.equal(b64(r), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});
test('logs: entrada, saída, recusa e quem volta depois de parado; filtros', async () => {
  const { c } = await entrar();
  await pedir('/portal/senha', { email: 'x@x.co', senha: 'errada' });
  await cru('UPDATE sessoes SET visto = visto - 4000000'); await pedir('/portal', undefined, c); await pedir('/portal', undefined, c);
  await pedir('/portal/agenda', { titulo: 'Visita', data: hoje() }, c);
  const ver = async (q: string) => (await (await pedir(`/portal/logs${q}`, undefined, c)).text());
  const acessos = await ver('?grupo=acesso');
  assert.deepEqual(['Entrou com código', 'Tentativa de entrada recusada', 'Abriu o portal', 'Compromisso criado'].map((x) => acessos.split(x).length - 1), [1, 1, 1, 0]);
  assert.match(await ver('?grupo=atividade'), /Compromisso criado: Visita/);
  assert.match(await ver('?q=nadaassim'), /Nada com estes filtros/);
  assert.equal(onde(await pedir('/portal/historico', undefined, c)), '/portal/logs');
});
test('dados de antes das fases: cada contato, orçamento e serviço cai no lugar certo, uma vez só', async () => {
  const quando = new Date().toISOString(), f = (n: string, d = {}) => [`contato:${quando}:${crypto.randomUUID()}`, JSON.stringify({ quando, nome: n, mensagem: 'm', idioma: 'pt', ...d })] as [string, string], a = f('A', { etapa: 'novo' }), b = f('B', { etapa: 'proposta', respostas: { hoje: 'x' }, proximo: 'Ligar', dataProximo: maisDias(hoje(), 3) }), z = f('Z', { etapa: 'encerrado' });
  for (const [k, v] of [a, b, z]) await banco.gravarCliente(k, v);
  await cru(`INSERT INTO orcamentos(id, numero, cliente, estado, dados, criado, alterado, ordem, token, fluxo) VALUES('o1','202601-0002-0001','${b[0]}','enviado','{"titulo":"Mapa"}','${hoje()}','${hoje()}',1,'t','{}')`);
  await cru(`INSERT INTO servicos(id, numero, cliente, orcamento, titulo, etapa, inicio, prazo, entregue, responsavel, tarefas, nota, criado) VALUES('s1','OS-1','${b[0]}','','Velho','andamento','${hoje()}','','','','[{"t":"Medir","ok":true},{"t":"Montar","ok":false}]','','${hoje()}')`);
  await banco.gravarAjuste('esquema', '');
  await (banco as any).criar(); await banco.gravarAjuste('esquema', ''); await (banco as any).criar();
  const l = (await banco.servicos()).map((s) => [s.titulo, s.fase, s.sub, !!s.token]).sort();
  assert.deepEqual(l, [['Mapa', 'orcamento', 'enviado', true], ['Solicitação de A', 'solicitado', 'nao_iniciado', true], ['Velho', 'andamento', 'Execução', true]]);
  assert.deepEqual((await banco.projeto('s1')).linhas.map((x) => [x.nome, x.pct]), [['Medir', 100], ['Montar', 0]]);
  assert.equal((await banco.orcamento('o1'))!.servico.length, 36);
  assert.ok((await banco.servicos()).some((s) => s.cliente === b[0] && JSON.parse(s.dados).respostas?.hoje === 'x'));
});
test('matrícula: ano e contagem, quem já existia recebe, e a troca não repete número', async () => {
  const ano = hoje().slice(0, 4), { c } = await entrar(), um = await acesso(c, 'um@x.co', '1'), dono = (await banco.usuario('contato@indmeth.com.br'))!;
  assert.deepEqual([dono.matricula, um.u.matricula], [`${ano}0001`, `${ano}0002`]);
  await cru("UPDATE usuarios SET matricula = ''"); await cru('DELETE FROM sequencias');
  await (banco as any).criar();
  assert.deepEqual([(await banco.usuario(dono.id))!.matricula, (await banco.usuario(um.u.id))!.matricula], [`${ano}0001`, `${ano}0002`]);
  const troca = async (m: string) => (await pedir('/portal/usuarios', { id: um.u.id, acao: 'salvar', nivel: '1', funcao: 'Comercial', matricula: m }, c)).status;
  assert.equal(await troca('123'), 400);
  await troca(`${ano}0001`);
  assert.deepEqual([(await banco.usuario(dono.id))!.matricula, (await banco.usuario(um.u.id))!.matricula], [`${ano}0002`, `${ano}0001`]);
  await troca(`${ano}0009`);
  assert.equal((await acesso(c, 'dois@x.co', '1')).u.matricula, `${ano}0010`);
});
test('ficha vence em 24 meses; com serviço, some só a mensagem do formulário', async () => {
  const velho = new Date(Date.now() - 731 * 86_400_000).toISOString(), f = (n: string) => [`contato:${velho}:${crypto.randomUUID()}`, JSON.stringify({ quando: velho, nome: n, mensagem: 'segredo' })] as [string, string], a = f('A'), b = f('B');
  await banco.receberClientes([a, b]);
  await banco.ir(b[0].slice(-36), 'pagamento', 'aguardando', 'x', 'teste');
  await banco.limpar();
  assert.deepEqual((await banco.clientes()).map((x) => [JSON.parse(x.ficha).nome, JSON.parse(x.ficha).mensagem]), [['B', '']]);
  assert.deepEqual((await banco.servicos()).map((x) => x.id), [b[0].slice(-36)]);
});
test('cópia entre bancos leva tudo, com imagem, e confere a contagem', async () => {
  const { c } = await entrar(); await orcar(c); await publicar(c, { imagem: jpeg });
  const { banco: outro, soltar } = await segundoBanco();
  await outro.esvaziar();
  for (const t of Object.keys(copiaveis)) { const { colunas, linhas } = abrir(JSON.parse(JSON.stringify(fechar(await banco.tirar(t, 0))))); await outro.por(t, colunas, linhas); }
  assert.deepEqual(await outro.contar(), await banco.contar());
  const p = (await outro.publicacoes())[0];
  assert.deepEqual([...new Uint8Array((await outro.imagem(p.imagem))!)], [0xff, 0xd8, 1, 2, 3]);
  await soltar();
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
  const f = (await banco.publicacao(id))!.imagem;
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
  const t = (await banco.assinantes())[0].token;
  assert.equal((await decide('confirmar', t, 'GET')).status, 200);
  assert.equal((await banco.assinantes())[0].estado, 'pendente');
  await decide('confirmar', t);
  assert.equal((await banco.assinantes())[0].estado, 'ativo');
  await assina({ email: 'a@b.co' });
  assert.equal(enviados.length, 1);
  await decide('sair', t);
  assert.equal((await banco.assinantes())[0].estado, 'saiu');
  assert.equal((await decide('confirmar', t)).status, 404);
  assert.equal((await decide('confirmar', 'x')).status, 404);
});
test('newsletter: vai uma vez a cada confirmado, em partes, e recomeça de onde parou', async () => {
  const { c } = await entrar(), id = await publicar(c, { no_ar: '1' });
  for (let i = 0; i < 30; i++) { const a = (await banco.assinar(`p${i}@b.co`, 'pt'))!; if (i) (await banco.mudarAssinante(a.token, 'ativo')); }
  enviados = [];
  let n = 0; aceita = () => ++n <= 3;
  await pedir('/portal/publicacoes', { id, acao: 'enviar' }, c);
  assert.equal(enviados.length, 3);
  aceita = () => true;
  await enviarNovidades(env); await enviarNovidades(env); await enviarNovidades(env);
  assert.equal(enviados.length, 29);
  assert.equal(new Set(enviados.map((e) => e.to[0])).size, 29);
  assert.ok(enviados.every((e) => /\/api\/newsletter\/sair\?t=/.test(e.headers['List-Unsubscribe']) && e.html.includes('Medir &#60;antes&#62;')));
  assert.equal((await banco.publicacao(id))!.enviada, hoje());
  await pedir('/portal/publicacoes', { id, acao: 'enviar' }, c);
  assert.equal(enviados.length, 29);
});
test('visita: conta pessoa por dia, sem guardar IP; robô e quem pede para não ser medido ficam fora', async () => {
  const ver = (d: unknown, h: Record<string, string> = {}, ip = '1.1.1.1') => visita(new Request(`${S}/api/visita`, { method: 'POST', headers: { Origin: S, 'User-Agent': UA, 'CF-Connecting-IP': ip, ...h }, body: JSON.stringify(d) }), env);
  await ver({ caminho: '/', origem: 'https://www.linkedin.com/feed', idioma: 'pt-BR', campanha: 'li' });
  await ver({ caminho: '/metodo', origem: `${S}/` });
  await ver({ caminho: '/' }, {}, '2.2.2.2');
  for (const [d, h] of [[{ caminho: '/' }, { DNT: '1' }], [{ caminho: '/' }, { 'Sec-GPC': '1' }], [{ caminho: '/' }, { 'User-Agent': 'Googlebot/2.1' }], [{ caminho: '/' }, { Origin: 'https://mau.teste' }], [{ caminho: '<b>' }, {}], [null, {}]] as const) await ver(d, h as any);
  const a = (await banco.acessos(7));
  assert.deepEqual({ ...a.agora }, { paginas: 3, pessoas: 2 });
  assert.deepEqual(a.cortes.origem.map((x) => ({ ...x })), [{ nome: 'linkedin.com', n: 1 }]);
  assert.equal(a.cortes.aparelho[0].nome, 'Celular');
  assert.ok(!JSON.stringify(await cru('SELECT * FROM visitas')).includes('1.1.1'));
  const { c } = await entrar();
  assert.match(await (await pedir('/portal/acessos?dias=7', undefined, c)).text(), /linkedin\.com/);
});
test('limpeza respeita os prazos da página de privacidade', async () => {
  await cru(`INSERT INTO visitas(dia, visitante) VALUES('${hoje(396)}','x'),('${hoje(10)}','y')`);
  await banco.assinar('velho@b.co', 'pt'); await cru(`UPDATE assinantes SET criado = '${hoje(8)}'`); (await banco.assinar('novo@b.co', 'pt'));
  await banco.limpar();
  assert.equal((await cru('SELECT count(*) n FROM visitas'))[0].n, 1);
  assert.deepEqual((await banco.assinantes()).map((x) => x.email), ['novo@b.co']);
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
  let p = (await banco.publicacao(id))!;
  assert.deepEqual([p.estado, p.titulo_pt, p.hashtags, p.no_ar], ['rascunho', 'Medir antes', '#indústria', 0]);
  assert.match(corpo.messages[0].content, /cotação/);
  assert.match(await (await pedir(`/portal/publicacoes?id=${id}`, undefined, c)).text(), /data-estudio/);
  fim = 'refusal';
  await pedir('/portal/publicacoes', { id, acao: 'refazer', titulo_pt: 'Meu título', texto_pt: 'Meu texto', pedido: 'curto' }, c);
  await trabalhar(env, D());
  p = (await banco.publicacao(id))!;
  assert.deepEqual([p.estado, p.titulo_pt, !!p.erro], ['rascunho', 'Meu título', true]);
});
test('programação: prepara só os dias ligados, uma vez, e nada sai sem aprovação', async () => {
  const { c } = await entrar(), d: Record<string, string> = { ligada: '1', antes: '3' };
  for (let i = 0; i < 7; i++) { d[`tipo${i}`] = 'livre'; d[`tema${i}`] = 'manutenção'; d[`hora${i}`] = '08:00'; }
  assert.equal((await pedir('/portal/programa', { ...d, fontes: 'http://x.co/feed' }, c)).status, 400);
  await pedir('/portal/programa', d, c);
  const n = (await banco.publicacoes(false, 50)).length;
  assert.ok(n >= 3 && n <= 4, String(n));
  await banco.agendar();
  assert.equal((await banco.publicacoes(false, 50)).length, n);
  assert.ok((await banco.publicacoes(false, 50)).every((p) => p.estado === 'gerando' && !p.no_ar));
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
  assert.ok(!(await banco.ajuste('linkedin')).includes('SEGREDO'));
  const id = await publicar(c, { imagem: jpeg, link: '', data: '2030-01-01' });
  assert.equal((await pedir('/portal/publicacoes', { id, acao: 'arte', ordem: '1', imagem: jpeg }, c)).status, 200);
  assert.equal((await pedir('/portal/publicacoes', { id, acao: 'arte', ordem: '50', imagem: jpeg }, c)).status, 400);
  const base = { id, titulo_pt: 'T', texto_pt: 'Meta (dia) #1', hashtags: '#indústria', hora: '08:00' };
  posts = 422;
  await pedir('/portal/publicacoes', { ...base, acao: 'publicar' }, c); await trabalhar(env, D());
  assert.deepEqual([(await banco.publicacao(id))!.estado, !!(await banco.publicacao(id))!.erro, (await banco.publicacao(id))!.no_ar], ['aprovada', true, 0]);
  posts = 201; chamadas.length = 0;
  await pedir('/portal/publicacoes', { ...base, acao: 'publicar' }, c); await trabalhar(env, D()); await trabalhar(env, D());
  const p = (await banco.publicacao(id))!, idas = chamadas.filter((x) => x.u.endsWith('/posts'));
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
  await banco.gravarAjuste('linkedin', 'x'); (await banco.agendar());
  assert.deepEqual([(await banco.publicacao(id))!.estado, !!(await banco.publicacao(id))!.erro], ['aprovada', true]);
  await pedir('/portal/publicacoes', { id, acao: 'mover', data: '2099-01-05' }, c);
  assert.equal((await banco.publicacao(id))!.erro, '');
});
test('agenda e quadro: compromisso, mover etapa e data, busca e contadores', async () => {
  const { c } = await entrar(), cliente = await criar(c, { nome: 'Rui <b>' }), id = await publicar(c, { link: '', data: '2030-02-10' });
  await pedir('/portal/agenda', { titulo: 'Visita', data: hoje(), hora: '09:00', cliente }, c);
  const a = await (await pedir('/portal/agenda', undefined, c)).text();
  assert.ok(a.includes('Visita') && !a.includes('Rui <b>'));
  assert.equal((await pedir('/portal/publicacoes', { acao: 'mover', id, data: '2030-02-11' }, c)).status, 200);
  assert.equal((await banco.publicacao(id))!.data, '2030-02-11');
  assert.match(await (await pedir('/portal/busca?q=rui', undefined, c)).text(), /Rui &#60;b&#62;/);
  assert.deepEqual(await (await pedir('/portal/avisos', undefined, c)).json().then((x: any) => x.contas), { sino: 0, orcamentos: 0, publicacoes: 1, servicos: 0, agenda: 1 });
  assert.match(await (await pedir('/portal/logs', undefined, c)).text(), /Visita/);
});

const convidar = async (dono: string, email: string, nivel: string, funcao = 'Comercial') => pedir('/portal/usuarios', { acao: 'convidar', email, nivel, funcao }, dono);
const acesso = async (dono: string, email: string, nivel: string) => {
  await convidar(dono, email, nivel);
  const t = (await banco.usuario(email))!.convite;
  const r = await pedir('/portal/convite', { t, nome: `Pessoa ${nivel}`, senha: 'Torno-CNC-2027', senha2: 'Torno-CNC-2027' });
  return { t, r, c: (r.headers.get('Set-Cookie') ?? '').split(';')[0], u: (await banco.usuario(email))! };
};
test('convite: e-mail, nível e função bastam; a pessoa completa o resto e entra com senha', async () => {
  const { c } = await entrar();
  for (const d of [{ email: 'x' }, { nivel: '4' }, { nivel: '' }, { funcao: 'Inventada' }]) assert.equal((await pedir('/portal/usuarios', { acao: 'convidar', email: 'ana@x.co', nivel: '1', funcao: 'Comercial', ...d }, c)).status, 400);
  await convidar(c, 'Ana@x.co', '2');
  assert.equal((await convidar(c, 'ana@x.co', '3')).status, 409);
  const t = (await banco.usuario('ana@x.co'))!.convite, m = enviados.at(-1);
  assert.deepEqual([m.to[0], m.text.includes(`${P}/portal/convite?t=${t}`)], ['ana@x.co', true]);
  assert.match(await (await pedir(`/portal/convite?t=${t}`)).text(), /Crie seu acesso/);
  const base = { t, nome: 'Ana <b>', senha: 'Torno-CNC-2027', senha2: 'Torno-CNC-2027', cpf: '529.982.247-25', cep: '13480-000', cidade: 'Limeira', uf: 'SP', foto: jpeg };
  for (const d of [{ senha: 'curta', senha2: 'curta' }, { senha2: 'outra' }, { cpf: '111.111.111-11' }, { nome: '' }, { cep: '123' }]) assert.equal((await pedir('/portal/convite', { ...base, ...d })).status, 400, JSON.stringify(d));
  assert.equal((await pedir('/portal/convite', base, '', 'https://mau.teste')).status, 403);
  const r = await pedir('/portal/convite', base), ana = (r.headers.get('Set-Cookie') ?? '').split(';')[0];
  assert.equal(r.status, 303);
  assert.equal((await pedir('/portal/convite', base)).status, 404);
  const u = (await banco.usuario('ana@x.co'))!;
  assert.deepEqual([u.estado, u.nivel, JSON.parse(u.cadastro).cidade, !!u.foto, u.convite], ['ativo', 2, 'Limeira', true, '']);
  assert.ok(!JSON.stringify(await cru('SELECT senha FROM usuarios')).includes('Torno'));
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
  for (const x of ['orcamentos', 'programa', 'assinantes', 'acessos', 'usuarios', 'logs', 'ajustes', 'linkedin/conectar']) assert.equal(await st(`/portal/${x}`, um.c), 403, x);
  for (const x of ['usuarios', 'logs', 'ajustes', 'linkedin/conectar', 'linkedin/volta']) assert.equal(await st(`/portal/${x}`, dois.c), 403, x);
  for (const x of ['clientes', 'agenda', 'publicacoes', 'perfil', 'busca', 'avisos']) assert.equal(await st(`/portal/${x}`, um.c), 200, x);
  for (const acao of ['aprovar', 'publicada', 'enviar', 'apagar', 'publicar']) assert.equal(await st('/portal/publicacoes', um.c, { id, acao, titulo_pt: 'x', texto_pt: 'y' }), 403, acao);
  assert.equal(await st('/portal/publicacoes', um.c, { id, acao: 'salvar', titulo_pt: 'Novo', texto_pt: 'y', no_ar: '1', link: 'https://www.linkedin.com/posts/x' }), 303);
  const p = (await banco.publicacao(id))!;
  assert.deepEqual([p.titulo_pt, p.no_ar, p.link, p.estado], ['Novo', 0, '', 'rascunho']);
  assert.equal(await st('/portal/clientes', um.c, { chave: cli, acao: 'apagar' }), 403);
  const inicio = await (await pedir('/portal', undefined, um.c)).text();
  assert.ok(!/portal\/(orcamentos|usuarios|ajustes|acessos)/.test(inicio));
  for (const k of [um.c, dois.c]) assert.equal(await st('/portal/usuarios', k, { acao: 'convidar', email: 'z@x.co', nivel: '3', funcao: 'Comercial' }), 403);
  await pedir('/portal/perfil', { acao: 'salvar', nome: 'Um', nivel: '3', funcao: 'Gestão' }, um.c);
  assert.deepEqual([(await banco.usuario('um@x.co'))!.nivel, (await banco.usuario('um@x.co'))!.nome], [1, 'Um']);
});
test('nível 3 edita e bloqueia; bloqueio vale na hora; dono e a própria conta ficam protegidos', async () => {
  const { c } = await entrar(), um = await acesso(c, 'um@x.co', '1'), tres = await acesso(c, 'tres@x.co', '3'), dono = (await banco.usuario('contato@indmeth.com.br'))!;
  const faz = async (k: string, id: string, acao: string, d = {}) => (await pedir('/portal/usuarios', { id, acao, ...d }, k)).status;
  await faz(tres.c, um.u.id, 'salvar', { nivel: '2', funcao: 'Gestão', nome: 'Outro' });
  assert.deepEqual([(await banco.usuario('um@x.co'))!.nivel, (await banco.usuario('um@x.co'))!.funcao], [2, 'Gestão']);
  assert.equal((await pedir('/portal/orcamentos', undefined, um.c)).status, 200);
  for (const a of ['bloquear', 'apagar']) { assert.equal(await faz(tres.c, dono.id, a), 403); assert.equal(await faz(tres.c, tres.u.id, a), 403); }
  await faz(tres.c, dono.id, 'salvar', { nivel: '1' }); await faz(tres.c, tres.u.id, 'salvar', { nivel: '1' });
  assert.deepEqual([(await banco.usuario(dono.id))!.nivel, (await banco.usuario(tres.u.id))!.nivel], [3, 3]);
  assert.equal(await faz(tres.c, um.u.id, 'apagar'), 400);
  await faz(tres.c, um.u.id, 'bloquear');
  assert.equal((await pedir('/portal/clientes', undefined, um.c)).status, 303);
  assert.equal((await pedir('/portal/senha', { email: 'um@x.co', senha: 'Torno-CNC-2027' })).status, 403);
  const n = enviados.length; await pedir('/portal/entrar', { email: 'um@x.co' });
  assert.equal(enviados.length, n);
  await faz(tres.c, um.u.id, 'liberar');
  assert.equal((await pedir('/portal/senha', { email: 'um@x.co', senha: 'Torno-CNC-2027' })).status, 303);
  await faz(tres.c, um.u.id, 'bloquear'); await faz(tres.c, um.u.id, 'apagar');
  assert.equal((await banco.usuario('um@x.co')), null);
  await pedir('/portal/usuarios', { acao: 'adicionar', funcao: 'Compras' }, c);
  await pedir('/portal/usuarios', { acao: 'renomear', de: 'Comercial', funcao: 'Vendas' }, c);
  assert.ok((await banco.funcoes()).includes('Compras') && (await banco.usuario('tres@x.co'))!.funcao === 'Vendas');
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
  const b = (await banco.usuario('b@x.co'))!;
  await cru('UPDATE usuarios SET vence = 1 WHERE email = ?'.replace('?', "'b@x.co'"));
  assert.equal((await pedir(`/portal/convite?t=${b.convite}`)).status, 404);
  await pedir('/portal/usuarios', { id: b.id, acao: 'reenviar' }, c);
  assert.equal((await pedir(`/portal/convite?t=${b.convite}`)).status, 404);
  assert.equal((await pedir(`/portal/convite?t=${(await banco.usuario('b@x.co'))!.convite}`)).status, 200);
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
  await banco.gravarAjuste('estilo', 'banco'); (await banco.gravarAjuste('modelo', 'claude-haiku-5-5')); (await banco.gravarAjuste('fontes', '["https://n.teste/rss"]'));
  const pedirTexto = async (tipo: string) => { const id = (await banco.pedirTexto({ data: hoje(), hora: '10:00', tipo, pedido: tipo === 'livre' ? 'setup rápido' : '', origem: 'pedido' })); await trabalhar(env, D()); return (await banco.publicacao(id))!; };
  const n = await pedirTexto('noticia');
  assert.equal(n.estado, 'rascunho', n.erro);
  assert.match(corpos.at(-1).messages[0].content, /O texto completo do artigo/);
  assert.ok(corpos.every((b) => b.model === 'claude-haiku-5-5' && !b.fallbacks));
  assert.ok(n.texto_pt.endsWith('https://n.teste/artigo'));
  const arte = JSON.parse(n.arte);
  assert.deepEqual([arte.fundo, arte.credito.nome, (await banco.artes(n.id)).length], ['foto', 'Rui (CC BY 4.0)', 1]);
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
  const g = (await banco.publicacao(novo.headers.get('Location')!.split('id=')[1]))!, ga = JSON.parse(g.arte);
  assert.deepEqual([g.estado, corpos.at(-1).model, ga.modelo, ga.fundo, usados.length, (await banco.artes(g.id)).length], ['rascunho', 'claude-sonnet-5-6', 'claude-sonnet-5-6', 'foto', 2, 1]);
  env.AI = { run: async () => { throw new Error('4006: you have used up your daily free allocation of neurons'); } } as any;
  const sem = await pedir('/portal/publicacoes', { id: g.id, acao: 'pintar', cena: 'x' }, c);
  assert.match(await sem.text(), /cota gratuita/); delete env.AI;
});
test('sem o LinkedIn ligado: lembra uma vez na hora e marcar como publicada põe no site', async () => {
  const { c } = await entrar(), id = await publicar(c, { link: '', data: hoje() });
  await pedir('/portal/publicacoes', { id, titulo_pt: 'T', texto_pt: 'x', hora: '00:00', acao: 'aprovar' }, c);
  await cru(`UPDATE pauta SET hora = '${new Date(Date.now() - 3 * 3_600_000 - 60_000).toISOString().slice(11, 16)}'`);
  const n = enviados.length;
  await trabalhar(env, D()); await trabalhar(env, D());
  if (new Date(Date.now() - 3 * 3_600_000).toISOString().slice(11, 16) > '00:01') assert.equal(enviados.length, n + 1);
  await pedir('/portal/publicacoes', { id, titulo_pt: 'T', texto_pt: 'x', acao: 'publicada' }, c);
  assert.deepEqual([(await banco.publicacao(id))!.estado, (await banco.publicacao(id))!.no_ar], ['publicada', 1]);
});
