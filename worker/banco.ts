// Dados do portal: clientes, orçamentos, serviços, publicações, assinantes, acessos e entrada.
// O mesmo código roda no SQLite da Cloudflare e no Postgres do servidor próprio (servidor/): o SQL aqui precisa valer nos dois.
import type { Ambiente } from './contato.ts';

export interface Sql { exec(comando: string, ...valores: any[]): Promise<Record<string, any>[]>; colunas(tabela: string): Promise<string[]>; pg?: boolean }
export interface Publicacao { id: string; data: string; titulo_pt: string; titulo_en: string; texto_pt: string; texto_en: string; link: string; imagem: string; no_ar: number; enviar: number; enviada: string; imagem_en: string }
export type EstadoPauta = 'gerando' | 'falhou' | 'rascunho' | 'aprovada' | 'fila' | 'publicando' | 'publicada';
/** O que o LinkedIn e a IA precisam saber de cada publicação. */
export interface Pauta { estado: EstadoPauta; tipo: string; origem: string; pedido: string; hora: string; slides: string; hashtags: string; arte: string; fontes: string; urn: string; erro: string; publicada: string; mudou: number }
export type Post = Publicacao & Pauta;
export interface Atividade { quando: number; quem: string; tipo: string; ref: string; texto: string }
export type Nivel = 1 | 2 | 3;
/** Quem usa o portal. Endereço, CPF e telefone são preenchidos pela própria pessoa. */
export interface Usuario { id: string; email: string; nome: string; nivel: Nivel; funcao: string; estado: 'convidado' | 'ativo' | 'bloqueado'; cadastro: string; foto: string; convite: string; vence: number; por: string; criado: string; entrou: string; dono: number; tem_senha: number; matricula: string }
export const funcoesPadrao = ['Gestão', 'Comercial', 'Consultoria de processos', 'Automação e sistemas', 'Marketing e conteúdo', 'Administrativo e financeiro', 'Parceiro'];
export interface Compromisso { id: string; data: string; hora: string; titulo: string; nota: string; cliente: string; feito: number }
export interface DiaPrograma { tipo: string; tema: string; hora: string }
export interface Programa { ligada: boolean; antes: number; dias: DiaPrograma[] }
export interface Assinante { id: string; email: string; idioma: 'pt' | 'en'; estado: 'pendente' | 'ativo' | 'saiu'; token: string; criado: string }
export interface Visita { visitante: string; caminho: string; origem: string; campanha: string; idioma: string; pais: string; cidade: string; aparelho: string; navegador: string }
export interface Orcamento { id: string; numero: string; cliente: string; estado: string; dados: string; criado: string; alterado: string; ordem: number; token: string; fluxo: string }
/** O caminho do orçamento: envio, leitura e resposta do cliente. */
export interface Fluxo { revisao?: number; enviado?: string; para?: string; visto?: string; resposta?: { quando: string; nome: string; cargo: string; texto: string; sim: boolean; por?: string } | null }
export interface Cliente { chave: string; numero: number; quando: string; ficha: string }
export const etapasServico = { fila: 'A iniciar', andamento: 'Em andamento', cliente: 'Esperando o cliente', revisao: 'Em revisão', entregue: 'Entregue', cancelado: 'Cancelado' } as const;
export type EtapaServico = keyof typeof etapasServico;
export interface Servico { id: string; numero: string; cliente: string; orcamento: string; titulo: string; etapa: EtapaServico; inicio: string; prazo: string; entregue: string; responsavel: string; tarefas: string; nota: string; criado: string }
export interface Tarefa { t: string; ok: boolean }

const DIA = 86_400_000;
const id = () => crypto.randomUUID();
/** Data de Brasília. */
export const hoje = (menos = 0) => new Date(Date.now() - 3 * 3_600_000 - menos * DIA).toISOString().slice(0, 10);

const tabelas = `
CREATE TABLE IF NOT EXISTS codigos(id TEXT PRIMARY KEY, email TEXT, resumo TEXT, criado BIGINT, tentativas BIGINT DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessoes(resumo TEXT PRIMARY KEY, email TEXT, vence BIGINT);
CREATE TABLE IF NOT EXISTS publicacoes(id TEXT PRIMARY KEY, data TEXT, titulo_pt TEXT, titulo_en TEXT, texto_pt TEXT, texto_en TEXT, link TEXT, imagem TEXT DEFAULT '', no_ar BIGINT DEFAULT 0, enviar BIGINT DEFAULT 0, enviada TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS imagens(id TEXT PRIMARY KEY, dados BLOB);
CREATE TABLE IF NOT EXISTS assinantes(id TEXT PRIMARY KEY, email TEXT UNIQUE, idioma TEXT, estado TEXT, token TEXT UNIQUE, criado TEXT, avisado BIGINT DEFAULT 0);
CREATE TABLE IF NOT EXISTS envios(publicacao TEXT, assinante TEXT, quando BIGINT, PRIMARY KEY(publicacao, assinante));
CREATE TABLE IF NOT EXISTS visitas(dia TEXT, visitante TEXT, caminho TEXT, origem TEXT, campanha TEXT, idioma TEXT, pais TEXT, cidade TEXT, aparelho TEXT, navegador TEXT);
CREATE INDEX IF NOT EXISTS visitas_dia ON visitas(dia);
CREATE TABLE IF NOT EXISTS sal(dia TEXT PRIMARY KEY, valor TEXT);
CREATE TABLE IF NOT EXISTS orcamentos(id TEXT PRIMARY KEY, numero TEXT UNIQUE, cliente TEXT, estado TEXT, dados TEXT, criado TEXT, alterado TEXT);
CREATE TABLE IF NOT EXISTS pauta(publicacao TEXT PRIMARY KEY, estado TEXT, tipo TEXT DEFAULT '', origem TEXT DEFAULT '', pedido TEXT DEFAULT '', hora TEXT DEFAULT '', slides TEXT DEFAULT '[]', hashtags TEXT DEFAULT '', arte TEXT DEFAULT '{}', fontes TEXT DEFAULT '[]', urn TEXT DEFAULT '', erro TEXT DEFAULT '', publicada TEXT DEFAULT '', mudou BIGINT DEFAULT 0);
CREATE TABLE IF NOT EXISTS artes(publicacao TEXT, ordem BIGINT, imagem TEXT, PRIMARY KEY(publicacao, ordem));
CREATE TABLE IF NOT EXISTS ajustes(chave TEXT PRIMARY KEY, valor TEXT);
CREATE TABLE IF NOT EXISTS atividades(quando BIGINT, quem TEXT, tipo TEXT, ref TEXT, texto TEXT);
CREATE INDEX IF NOT EXISTS atividades_ref ON atividades(ref, quando);
CREATE INDEX IF NOT EXISTS atividades_quando ON atividades(quando);
CREATE TABLE IF NOT EXISTS compromissos(id TEXT PRIMARY KEY, data TEXT, hora TEXT, titulo TEXT, nota TEXT, cliente TEXT, feito BIGINT DEFAULT 0);
CREATE INDEX IF NOT EXISTS compromissos_data ON compromissos(data);
CREATE TABLE IF NOT EXISTS usuarios(id TEXT PRIMARY KEY, email TEXT UNIQUE, nome TEXT DEFAULT '', nivel BIGINT, funcao TEXT DEFAULT '', estado TEXT, senha TEXT DEFAULT '', cadastro TEXT DEFAULT '{}', foto TEXT DEFAULT '', convite TEXT DEFAULT '', vence BIGINT DEFAULT 0, por TEXT DEFAULT '', criado TEXT, entrou TEXT DEFAULT '', dono BIGINT DEFAULT 0, falhas BIGINT DEFAULT 0, trava BIGINT DEFAULT 0);
CREATE TABLE IF NOT EXISTS sequencias(nome TEXT PRIMARY KEY, ultimo BIGINT);
CREATE TABLE IF NOT EXISTS clientes(chave TEXT PRIMARY KEY, numero BIGINT UNIQUE, quando TEXT, ficha TEXT);
CREATE TABLE IF NOT EXISTS servicos(id TEXT PRIMARY KEY, numero TEXT UNIQUE, cliente TEXT, orcamento TEXT DEFAULT '', titulo TEXT, etapa TEXT, inicio TEXT DEFAULT '', prazo TEXT DEFAULT '', entregue TEXT DEFAULT '', responsavel TEXT DEFAULT '', tarefas TEXT DEFAULT '[]', nota TEXT DEFAULT '', criado TEXT);
CREATE INDEX IF NOT EXISTS servicos_cliente ON servicos(cliente)`;

/** Colunas que vieram depois. Entram uma vez, sem mexer no que já existe. */
const novas: [string, string, string][] = [['usuarios', 'matricula', "TEXT DEFAULT ''"], ['orcamentos', 'ordem', 'BIGINT DEFAULT 0'], ['orcamentos', 'token', "TEXT DEFAULT ''"], ['orcamentos', 'fluxo', "TEXT DEFAULT '{}'"]];
/** Ordem da cópia entre a Cloudflare e o servidor próprio. O número é quantas linhas vão por vez. */
export const copiaveis: Record<string, number> = { sequencias: 500, ajustes: 500, usuarios: 200, sessoes: 500, clientes: 200, orcamentos: 100, servicos: 200, compromissos: 500, atividades: 1000, publicacoes: 100, pauta: 100, artes: 1000, imagens: 4, assinantes: 500, envios: 1000, visitas: 2000 };

// Senha: PBKDF2 com 100 mil voltas, o máximo que a Cloudflare aceita. Roda aqui, onde há tempo de processamento.
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const derivar = async (senha: string, sal: string) => hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-512', salt: new TextEncoder().encode(sal), iterations: 100_000 }, await crypto.subtle.importKey('raw', new TextEncoder().encode(senha.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']), 256));
const cifrar = async (senha: string) => { const sal = hex(crypto.getRandomValues(new Uint8Array(16))); return `${sal}.${await derivar(senha, sal)}`; };
const conferir = async (senha: string, guardada: string) => {
  const [sal, certo] = (guardada || `${'0'.repeat(32)}.${'0'.repeat(64)}`).split('.'), veio = await derivar(senha, sal);
  let dif = certo.length ^ veio.length;
  for (let i = 0; i < veio.length; i++) dif |= veio.charCodeAt(i) ^ certo.charCodeAt(i);
  return !!guardada && dif === 0;
};
const segredo = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const USUARIO = "SELECT id, email, nome, nivel, funcao, estado, cadastro, foto, convite, vence, por, criado, entrou, dono, matricula, CASE WHEN senha <> '' THEN 1 ELSE 0 END tem_senha FROM usuarios";

/** Data e hora de Brasília: 2026-12-29 14:05. */
export const agora = () => new Date(Date.now() - 3 * 3_600_000).toISOString().slice(0, 16).replace('T', ' ');
export const maisDias = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * DIA).toISOString().slice(0, 10);
const instante = (data: string, hora: string) => Date.parse(`${data}T${hora || '09:00'}:00-03:00`);
/** Lugares das imagens de uma publicação: 1 a 9 são as páginas do carrossel. */
export const FUNDO = -1, CAPA_EN = 100;

const POST = `SELECT p.*, coalesce((SELECT imagem FROM artes WHERE publicacao = p.id AND ordem = ${CAPA_EN}), '') imagem_en,
coalesce(a.estado, CASE WHEN p.link <> '' THEN 'publicada' ELSE 'rascunho' END) estado, coalesce(a.tipo,'') tipo, coalesce(a.origem,'') origem, coalesce(a.pedido,'') pedido, coalesce(a.hora,'') hora, coalesce(a.slides,'[]') slides, coalesce(a.hashtags,'') hashtags, coalesce(a.arte,'{}') arte, coalesce(a.fontes,'[]') fontes, coalesce(a.urn,'') urn, coalesce(a.erro,'') erro, coalesce(a.publicada,'') publicada, coalesce(a.mudou,0) mudou
FROM publicacoes p LEFT JOIN pauta a ON a.publicacao = p.id`;

export const cortes = ['caminho', 'origem', 'campanha', 'pais', 'cidade', 'aparelho', 'navegador', 'idioma'] as const;
export type Corte = (typeof cortes)[number];

export class Banco {
  sql: Sql;
  private despertar: (quando: number) => void;
  private inicio?: Promise<void>;
  constructor(sql: Sql, despertar: (quando: number) => void = () => {}) { this.sql = sql; this.despertar = despertar; }
  /** Cria o que falta, uma vez só. Chamado antes de qualquer outro método. */
  pronto() { return (this.inicio ??= this.criar().catch((e) => { this.inicio = undefined; throw e; })); }
  private async criar() {
    for (const c of tabelas.split(';')) if (c.trim()) await this.sql.exec(this.sql.pg ? c.replace('BLOB', 'BYTEA') : c);
    for (const [t, c, tipo] of novas) if (!(await this.sql.colunas(t)).includes(c)) await this.sql.exec(`ALTER TABLE ${t} ADD COLUMN ${c} ${tipo}`);
    // Quem já usava o portal recebe matrícula: primeiro a conta principal, depois por ordem de chegada.
    for (const u of await this.todos<{ id: string }>("SELECT id FROM usuarios WHERE coalesce(matricula, '') = '' ORDER BY dono DESC, CASE WHEN nome = '' THEN 1 ELSE 0 END, criado, email")) await this.sql.exec('UPDATE usuarios SET matricula = ? WHERE id = ?', await this.novaMatricula(), u.id);
    for (const o of await this.todos<{ id: string }>("SELECT id FROM orcamentos WHERE coalesce(token, '') = ''")) await this.sql.exec('UPDATE orcamentos SET token = ? WHERE id = ?', segredo(), o.id);
  }
  /** Próximo número de uma contagem. Nunca volta atrás, mesmo que o último seja apagado. */
  private async seguinte(nome: string, minimo = 0): Promise<number> { return (await this.um('INSERT INTO sequencias VALUES(?, ?) ON CONFLICT(nome) DO UPDATE SET ultimo = sequencias.ultimo + 1 RETURNING ultimo', nome, minimo + 1)).ultimo; }
  private async novaMatricula() { const ano = hoje().slice(0, 4); return `${ano}${String(await this.seguinte(`matricula:${ano}`)).padStart(4, '0')}`; }
  private async um(comando: string, ...v: any[]) { return (await this.sql.exec(comando, ...v))[0]; }
  private todos<T>(comando: string, ...v: any[]) { return this.sql.exec(comando, ...v) as Promise<T[]>; }

  // Entrada
  /** Guarda o código e devolve o número do pedido; null quando já houve pedidos demais. */
  async novoCodigo(email: string, resumo: string) {
    const agora = Date.now();
    await this.sql.exec('DELETE FROM codigos WHERE criado < ?', agora - 3_600_000);
    if ((await this.um('SELECT count(*) n FROM codigos WHERE email = ?', email)).n >= 12) return null;
    const pedido = id();
    await this.sql.exec('INSERT INTO codigos(id, email, resumo, criado) VALUES(?,?,?,?)', pedido, email, resumo, agora);
    return pedido;
  }
  /** Vale 10 minutos, cinco tentativas e um só uso. Devolve o e-mail de quem entrou. */
  async usarCodigo(pedido: string, resumo: string): Promise<string | null> {
    const c = await this.um('SELECT * FROM codigos WHERE id = ?', pedido);
    if (!c || c.criado < Date.now() - 600_000 || c.tentativas >= 5) return null;
    if (c.resumo !== resumo) { await this.sql.exec('UPDATE codigos SET tentativas = tentativas + 1 WHERE id = ?', pedido); return null; }
    await this.sql.exec('DELETE FROM codigos WHERE id = ?', pedido);
    return c.email;
  }
  async abrirSessao(resumo: string, email: string, vence: number) { await this.sql.exec('INSERT INTO sessoes VALUES(?,?,?)', resumo, email, vence); }
  async lerSessao(resumo: string): Promise<string | null> { return (await this.um('SELECT email FROM sessoes WHERE resumo = ? AND vence > ?', resumo, Date.now()))?.email ?? null; }
  async fecharSessao(resumo: string) { await this.sql.exec('DELETE FROM sessoes WHERE resumo = ?', resumo); }

  // Usuários
  async usuarios() { return await this.todos<Usuario>(`${USUARIO} ORDER BY estado = 'bloqueado', nome = '', nome, email`); }
  async usuario(i: string) { return (await this.um(`${USUARIO} WHERE id = ? OR email = ?`, i, i) as Usuario | undefined) ?? null; }
  /** Quem está na lista da Cloudflare entra sempre, com nível 3. */
  async garantirDono(email: string) {
    if (!(await this.usuario(email))) await this.sql.exec("INSERT INTO usuarios(id, email, nivel, funcao, estado, criado, dono, matricula) VALUES(?,?,3,'Gestão','ativo',?,1,?)", id(), email, hoje(), await this.novaMatricula());
    await this.sql.exec("UPDATE usuarios SET nivel = 3, estado = 'ativo', dono = 1 WHERE email = ?", email);
    return (await this.usuario(email))!;
  }
  /** Devolve null quando o e-mail já existe. */
  async convidar(email: string, nivel: Nivel, funcao: string, por: string) {
    if (await this.usuario(email)) return null;
    const i = id();
    await this.sql.exec("INSERT INTO usuarios(id, email, nivel, funcao, estado, por, criado, matricula) VALUES(?,?,?,?,'convidado',?,?,?)", i, email, nivel, funcao, por, hoje(), await this.novaMatricula());
    return await this.renovarConvite(i);
  }
  /** Convite novo, sete dias. O anterior deixa de valer. */
  async renovarConvite(i: string) {
    await this.sql.exec("UPDATE usuarios SET convite = ?, vence = ? WHERE id = ? AND estado = 'convidado'", hex(crypto.getRandomValues(new Uint8Array(32))), Date.now() + 7 * DIA, i);
    return await this.usuario(i);
  }
  async convite(t: string) { return t.length === 64 ? ((await this.um(`${USUARIO} WHERE convite = ? AND estado = 'convidado' AND vence > ?`, t, Date.now()) as Usuario | undefined) ?? null) : null; }
  async aceitar(t: string, nome: string, senha: string, cadastro: string) {
    const guardada = await cifrar(senha), u = await this.convite(t);
    if (!u) return null;
    await this.sql.exec("UPDATE usuarios SET nome = ?, senha = ?, cadastro = ?, estado = 'ativo', convite = '', vence = 0 WHERE id = ?", nome, guardada, cadastro, u.id);
    return await this.usuario(u.id);
  }
  /** Oito erros travam a senha por 15 minutos; o código por e-mail continua valendo. */
  async entrarComSenha(email: string, senha: string): Promise<Usuario | null> {
    const l = await this.um('SELECT senha, trava FROM usuarios WHERE email = ?', email), certo = await conferir(senha, l?.senha ?? '');
    if (!l || l.trava > Date.now()) return null;
    if (certo) { await this.sql.exec('UPDATE usuarios SET falhas = 0, trava = 0 WHERE email = ?', email); return await this.usuario(email); }
    await this.sql.exec('UPDATE usuarios SET falhas = falhas + 1 WHERE email = ?', email);
    await this.sql.exec('UPDATE usuarios SET falhas = 0, trava = ? WHERE email = ? AND falhas >= 8', Date.now() + 900_000, email);
    return null;
  }
  /** Trocar a senha encerra as sessões abertas. */
  async mudarSenha(i: string, senha: string) {
    const guardada = await cifrar(senha), u = await this.usuario(i);
    if (!u) return;
    await this.sql.exec('UPDATE usuarios SET senha = ?, falhas = 0, trava = 0 WHERE id = ?', guardada, u.id);
    await this.fecharTudo(u.email);
  }
  async gravarUsuario(i: string, p: Partial<Pick<Usuario, 'nome' | 'nivel' | 'funcao' | 'estado' | 'cadastro' | 'entrou'>>) {
    for (const k of ['nome', 'nivel', 'funcao', 'estado', 'cadastro', 'entrou'] as const) if (p[k] !== undefined) await this.sql.exec(`UPDATE usuarios SET ${k} = ? WHERE id = ?`, p[k], i);
    const u = await this.usuario(i);
    if (u?.estado === 'bloqueado') await this.fecharTudo(u.email);
  }
  /** Se outra pessoa já usa a matrícula, as duas trocam entre si. */
  async trocarMatricula(i: string, nova: string) {
    const u = await this.usuario(i), outro = (await this.um('SELECT id FROM usuarios WHERE matricula = ? AND id <> ?', nova, i))?.id;
    if (!u || !/^20\d{6}$/.test(nova)) return false;
    if (outro) await this.sql.exec('UPDATE usuarios SET matricula = ? WHERE id = ?', u.matricula, outro);
    await this.sql.exec('UPDATE usuarios SET matricula = ? WHERE id = ?', nova, i);
    const ano = nova.slice(0, 4), n = Number(nova.slice(4));
    await this.sql.exec('INSERT INTO sequencias VALUES(?, ?) ON CONFLICT(nome) DO UPDATE SET ultimo = CASE WHEN sequencias.ultimo < excluded.ultimo THEN excluded.ultimo ELSE sequencias.ultimo END', `matricula:${ano}`, n);
    return true;
  }
  async trocarFoto(i: string, dados: ArrayBuffer | null) { await this.sql.exec('UPDATE usuarios SET foto = ? WHERE id = ?', await this.guardarImagem((await this.usuario(i))?.foto, dados), i); }
  async apagarUsuario(i: string) {
    const u = await this.usuario(i);
    if (!u) return;
    await this.trocarFoto(i, null); await this.fecharTudo(u.email);
    await this.sql.exec('DELETE FROM usuarios WHERE id = ?', i);
  }
  async fecharTudo(email: string) { await this.sql.exec('DELETE FROM sessoes WHERE email = ?', email); }
  async funcoes(): Promise<string[]> { const t = await this.ajuste('funcoes'); return t ? JSON.parse(t) : funcoesPadrao; }
  /** Trocar o nome de uma função muda também quem já a usa. */
  async gravarFuncoes(l: string[], de = '', para = '') {
    await this.gravarAjuste('funcoes', JSON.stringify(l));
    if (de && para) await this.sql.exec('UPDATE usuarios SET funcao = ? WHERE funcao = ?', para, de);
  }

  // Publicações
  async publicacoes(soNoAr = false, limite = 200) { return await this.todos<Post>(`${POST} ${soNoAr ? 'WHERE p.no_ar = 1' : ''} ORDER BY p.data DESC, coalesce(a.mudou, 0) DESC, p.id LIMIT ?`, limite); }
  async publicacao(i: string) { return (await this.um(`${POST} WHERE p.id = ?`, i) as Post | undefined) ?? null; }
  async gravarPublicacao(p: Pick<Publicacao, 'data' | 'titulo_pt' | 'titulo_en' | 'texto_pt' | 'texto_en' | 'link' | 'no_ar'>, i?: string) {
    const v = [p.data, p.titulo_pt, p.titulo_en, p.texto_pt, p.texto_en, p.link, p.no_ar];
    if (i) { await this.sql.exec('UPDATE publicacoes SET data=?, titulo_pt=?, titulo_en=?, texto_pt=?, texto_en=?, link=?, no_ar=? WHERE id=?', ...v, i); return i; }
    const novo = id();
    await this.sql.exec('INSERT INTO publicacoes(data, titulo_pt, titulo_en, texto_pt, texto_en, link, no_ar, id) VALUES(?,?,?,?,?,?,?,?)', ...v, novo);
    return novo;
  }
  private async guardarImagem(antiga: string | undefined, dados: ArrayBuffer | null) {
    if (antiga) await this.sql.exec('DELETE FROM imagens WHERE id = ?', antiga);
    const nova = dados ? id() : '';
    if (dados) await this.sql.exec('INSERT INTO imagens VALUES(?,?)', nova, dados);
    return nova;
  }
  async trocarImagem(publicacao: string, dados: ArrayBuffer | null) {
    await this.sql.exec('UPDATE publicacoes SET imagem = ? WHERE id = ?', await this.guardarImagem((await this.publicacao(publicacao))?.imagem, dados), publicacao);
  }
  async imagem(i: string): Promise<ArrayBuffer | null> { return (await this.um('SELECT dados FROM imagens WHERE id = ?', i))?.dados ?? null; }
  async artes(publicacao: string) { return await this.todos<{ ordem: number; imagem: string }>('SELECT ordem, imagem FROM artes WHERE publicacao = ? ORDER BY ordem', publicacao); }
  async trocarArte(publicacao: string, ordem: number, dados: ArrayBuffer | null) {
    const nova = await this.guardarImagem((await this.um('SELECT imagem FROM artes WHERE publicacao = ? AND ordem = ?', publicacao, ordem))?.imagem, dados);
    if (nova) await this.sql.exec('INSERT INTO artes VALUES(?,?,?) ON CONFLICT(publicacao, ordem) DO UPDATE SET imagem = excluded.imagem', publicacao, ordem, nova);
    else await this.sql.exec('DELETE FROM artes WHERE publicacao = ? AND ordem = ?', publicacao, ordem);
    return nova;
  }
  async apagarPublicacao(i: string) {
    await this.trocarImagem(i, null);
    for (const a of await this.artes(i)) await this.trocarArte(i, a.ordem, null);
    for (const [t, c] of [['envios', 'publicacao'], ['pauta', 'publicacao'], ['atividades', 'ref'], ['publicacoes', 'id']]) await this.sql.exec(`DELETE FROM ${t} WHERE ${c} = ?`, i);
  }
  /** Muda só o que veio. O estado novo marca a hora, para achar o que ficou parado. */
  async gravarPauta(i: string, p: Partial<Omit<Pauta, 'mudou'>>) {
    const antes = await this.publicacao(i);
    if (!antes) return;
    await this.sql.exec('INSERT INTO pauta(publicacao, estado) VALUES(?,?) ON CONFLICT DO NOTHING', i, antes.estado);
    const nomes = (Object.keys(p) as (keyof typeof p)[]).filter((k) => ['estado', 'tipo', 'origem', 'pedido', 'hora', 'slides', 'hashtags', 'arte', 'fontes', 'urn', 'erro', 'publicada'].includes(k));
    if (nomes.length) await this.sql.exec(`UPDATE pauta SET ${nomes.map((k) => `${k} = ?`).join()}${p.estado ? ', mudou = ?' : ''} WHERE publicacao = ?`, ...nomes.map((k) => p[k]), ...(p.estado ? [Date.now()] : []), i);
  }
  /** Só um pedido por vez toma a publicação para si. */
  async tomar(i: string, de: EstadoPauta, para: EstadoPauta) {
    if ((await this.publicacao(i))?.estado !== de) return false;
    await this.gravarPauta(i, { estado: para });
    return true;
  }
  async pedirTexto(p: { data: string; hora: string; tipo: string; pedido: string; origem: string; arte?: string }) {
    const i = await this.gravarPublicacao({ data: p.data, titulo_pt: 'Preparando...', titulo_en: '', texto_pt: '', texto_en: '', link: '', no_ar: 0 });
    await this.gravarPauta(i, { estado: 'gerando', tipo: p.tipo, pedido: p.pedido, origem: p.origem, hora: p.hora, ...(p.arte ? { arte: p.arte } : {}) });
    await this.acordar();
    return i;
  }
  async porFazer() { return await this.todos<Post>(`${POST} WHERE a.estado IN ('gerando', 'fila') ORDER BY a.mudou LIMIT 10`); }
  /** Sem o LinkedIn ligado, a hora marcada vira um lembrete, uma vez só. */
  async paraLembrar() {
    if (await this.ajuste('linkedin')) return [];
    const l = await this.todos<Post>(`${POST} WHERE a.estado = 'aprovada' AND a.urn = '' AND p.data || ' ' || a.hora <= ?`, agora());
    for (const p of l) await this.gravarPauta(p.id, { urn: 'lembrada' });
    return l.filter((p) => instante(p.data, p.hora) > Date.now() - 12 * 3_600_000);
  }
  async acordar() { this.despertar(Date.now()); }

  // Programação e fila
  async programa(): Promise<Programa> {
    const p = await this.ajuste('programa');
    return p ? JSON.parse(p) : { ligada: false, antes: 2, dias: Array.from({ length: 7 }, () => ({ tipo: '', tema: '', hora: '09:00' })) };
  }
  /** Passa o que venceu para a fila, prepara os próximos dias e acorda na hora certa. */
  async agendar() {
    const velho = Date.now() - 20 * 60_000, [d, h] = agora().split(' '), p = await this.programa();
    await this.sql.exec("UPDATE pauta SET estado = 'aprovada', erro = 'A publicação parou no meio. Veja na página do LinkedIn se ela saiu antes de tentar de novo.' WHERE estado = 'publicando' AND mudou < ?", velho);
    if (await this.ajuste('linkedin')) for (const x of await this.todos<{ id: string; data: string; hora: string }>("SELECT q.id, q.data, b.hora FROM publicacoes q JOIN pauta b ON b.publicacao = q.id WHERE b.estado = 'aprovada' AND b.erro = '' AND q.data || ' ' || b.hora <= ?", `${d} ${h}`)) {
      // Data que passou com o LinkedIn desligado não sai de surpresa quando ele volta.
      const passou = instante(x.data, x.hora) < Date.now() - 6 * 3_600_000;
      await this.gravarPauta(x.id, passou ? { erro: 'A data passou sem o LinkedIn conectado. Escolha outra data ou publique agora.' } : { estado: 'fila' });
    }
    if (p.ligada && h >= '06:00') for (let k = 0; k <= p.antes; k++) {
      const quando = maisDias(d, k), x = p.dias[new Date(`${quando}T12:00:00Z`).getUTCDay()];
      if (!x?.tipo || await this.ajuste(`auto:${quando}`)) continue;
      await this.gravarAjuste(`auto:${quando}`, '1');
      await this.pedirTexto({ data: quando, hora: x.hora, tipo: x.tipo, pedido: x.tema, origem: 'programa' });
    }
    await this.sql.exec("DELETE FROM ajustes WHERE chave LIKE 'auto:%' AND chave < ?", `auto:${maisDias(d, -2)}`);
    if ((await this.um("SELECT count(*) n FROM pauta WHERE estado IN ('gerando', 'fila')")).n) return await this.acordar();
    const prox = await this.um("SELECT q.data, b.hora FROM publicacoes q JOIN pauta b ON b.publicacao = q.id WHERE b.estado = 'aprovada' AND b.erro = '' AND b.urn = '' ORDER BY q.data, b.hora LIMIT 1");
    if (prox) this.despertar(Math.max(Date.now() + 1000, instante(prox.data, prox.hora)));
  }

  // Ajustes, histórico e compromissos
  async ajuste(k: string): Promise<string> { return (await this.um('SELECT valor FROM ajustes WHERE chave = ?', k))?.valor ?? ''; }
  async gravarAjuste(k: string, v: string) { if (v) await this.sql.exec('INSERT INTO ajustes VALUES(?,?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor', k, v); else await this.sql.exec('DELETE FROM ajustes WHERE chave = ?', k); }
  async anotar(quem: string, tipo: string, ref: string, texto: string) { await this.sql.exec('INSERT INTO atividades VALUES(?,?,?,?,?)', Date.now(), quem, tipo, ref, texto.slice(0, 400)); }
  async historico(ref = '', tipo = '', limite = 60, de = '') { return await this.todos<Atividade>(`SELECT a.quando, a.tipo, a.ref, a.texto, coalesce(nullif(u.nome, ''), a.quem) quem FROM atividades a LEFT JOIN usuarios u ON u.email = a.quem WHERE (? = '' OR a.ref = ?) AND (? = '' OR a.tipo = ?) AND (? = '' OR a.quem = ?) ORDER BY a.quando DESC LIMIT ?`, ref, ref, tipo, tipo, de, de, limite); }
  async esquecer(ref: string) { await this.sql.exec('DELETE FROM atividades WHERE ref = ?', ref); await this.sql.exec("UPDATE compromissos SET cliente = '' WHERE cliente = ?", ref); }
  async compromissos(de: string, ate: string) { return await this.todos<Compromisso>('SELECT * FROM compromissos WHERE data >= ? AND data <= ? ORDER BY data, hora', de, ate); }
  async compromisso(i: string) { return (await this.um('SELECT * FROM compromissos WHERE id = ?', i) as Compromisso | undefined) ?? null; }
  async gravarCompromisso(c: Omit<Compromisso, 'id'>, i?: string) {
    const novo = i ?? id();
    await this.sql.exec('INSERT INTO compromissos(id, data, hora, titulo, nota, cliente, feito) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, hora = excluded.hora, titulo = excluded.titulo, nota = excluded.nota, cliente = excluded.cliente, feito = excluded.feito', novo, c.data, c.hora, c.titulo, c.nota, c.cliente, c.feito);
    return novo;
  }
  async apagarCompromisso(i: string) { await this.sql.exec('DELETE FROM compromissos WHERE id = ?', i); }

  // Assinantes e envio
  /** Devolve quem deve receber a confirmação. Nada a fazer: null. */
  async assinar(email: string, idioma: string): Promise<Assinante | null> {
    const a = await this.um('SELECT * FROM assinantes WHERE email = ?', email), agora = Date.now();
    if (a && (a.estado === 'ativo' || a.avisado > agora - DIA)) return null;
    if (a) await this.sql.exec("UPDATE assinantes SET estado = 'pendente', idioma = ?, avisado = ?, criado = ? WHERE id = ?", idioma, agora, hoje(), a.id);
    else await this.sql.exec("INSERT INTO assinantes VALUES(?,?,?,'pendente',?,?,?)", id(), email, idioma, id(), hoje(), agora);
    return await this.um('SELECT * FROM assinantes WHERE email = ?', email) as Assinante;
  }
  async porToken(token: string) { return (await this.um('SELECT * FROM assinantes WHERE token = ?', token) as Assinante | undefined) ?? null; }
  async mudarAssinante(token: string, estado: 'ativo' | 'saiu') {
    // Quem saiu só volta com um novo pedido.
    await this.sql.exec(`UPDATE assinantes SET estado = ? WHERE token = ?${estado === 'ativo' ? " AND estado = 'pendente'" : ''}`, estado, token);
  }
  async assinantes() { return await this.todos<Assinante>("SELECT * FROM assinantes ORDER BY estado, criado DESC LIMIT 2000"); }
  async apagarAssinante(i: string) { await this.sql.exec('DELETE FROM envios WHERE assinante = ?', i); await this.sql.exec('DELETE FROM assinantes WHERE id = ?', i); }
  async pedirEnvio(i: string) { await this.sql.exec("UPDATE publicacoes SET enviar = 1 WHERE id = ? AND no_ar = 1 AND enviada = ''", i); }
  /** Próximos e-mails, respeitando o limite de um dia. */
  async lote(porVez: number, porDia: number): Promise<{ publicacao: Publicacao; assinantes: Assinante[] } | null> {
    const p = await this.um('SELECT * FROM publicacoes WHERE enviar = 1 AND no_ar = 1 ORDER BY data LIMIT 1') as Publicacao | undefined;
    if (!p) return null;
    const vagas = Math.min(porVez, porDia - (await this.um('SELECT count(*) n FROM envios WHERE quando > ?', Date.now() - DIA)).n);
    if (vagas <= 0) return null;
    const quem = await this.todos<Assinante>("SELECT * FROM assinantes a WHERE estado = 'ativo' AND NOT EXISTS(SELECT 1 FROM envios e WHERE e.publicacao = ? AND e.assinante = a.id) LIMIT ?", p.id, vagas);
    if (quem.length) return { publicacao: p, assinantes: quem };
    await this.sql.exec('UPDATE publicacoes SET enviar = 0, enviada = ? WHERE id = ?', hoje(), p.id);
    return null;
  }
  async anotarEnvio(publicacao: string, assinante: string) { await this.sql.exec('INSERT INTO envios VALUES(?,?,?) ON CONFLICT DO NOTHING', publicacao, assinante, Date.now()); }
  async recebeu(assinante: string) { return await this.todos<{ titulo_pt: string; quando: number; id: string }>('SELECT p.titulo_pt, p.id, e.quando FROM envios e JOIN publicacoes p ON p.id = e.publicacao WHERE e.assinante = ? ORDER BY e.quando DESC LIMIT 50', assinante); }
  async assinante(i: string) { return (await this.um('SELECT * FROM assinantes WHERE id = ?', i) as Assinante | undefined) ?? null; }
  async enviados(publicacao: string): Promise<number> { return (await this.um('SELECT count(*) n FROM envios WHERE publicacao = ?', publicacao)).n; }

  // Acessos
  /** Segredo do dia. O de ontem é apagado: ninguém consegue ligar uma visita à outra depois. */
  async salDoDia(): Promise<string> {
    const d = hoje();
    await this.sql.exec('DELETE FROM sal WHERE dia <> ?', d);
    await this.sql.exec('INSERT INTO sal VALUES(?,?) ON CONFLICT DO NOTHING', d, id());
    return (await this.um('SELECT valor FROM sal WHERE dia = ?', d)).valor;
  }
  async anotarVisita(v: Visita) { await this.sql.exec('INSERT INTO visitas VALUES(?,?,?,?,?,?,?,?,?,?)', hoje(), v.visitante, v.caminho, v.origem, v.campanha, v.idioma, v.pais, v.cidade, v.aparelho, v.navegador); }
  async acessos(dias: number, corte?: Corte, valor = '') {
    const de = hoje(dias - 1), antes = hoje(dias * 2 - 1);
    const so = corte && cortes.includes(corte) ? `AND ${corte} = ?` : '', v = so ? [valor] : [];
    const total = async (a: string, b: string) => await this.um(`SELECT count(*) paginas, count(DISTINCT visitante) pessoas FROM visitas WHERE dia >= ? AND dia < ? ${so}`, a, b, ...v) as { paginas: number; pessoas: number };
    return {
      agora: await total(de, '9999'), antes: await total(antes, de),
      porDia: await this.todos<{ dia: string; pessoas: number; paginas: number }>(`SELECT dia, count(DISTINCT visitante) pessoas, count(*) paginas FROM visitas WHERE dia >= ? ${so} GROUP BY dia`, de, ...v),
      cortes: Object.fromEntries(await Promise.all(cortes.map(async (c) => [c, await this.todos<{ nome: string; n: number }>(`SELECT ${c} nome, count(DISTINCT visitante) n FROM visitas WHERE dia >= ? AND ${c} <> '' ${so} GROUP BY ${c} ORDER BY n DESC, nome LIMIT 10`, de, ...v)] as const))) as Record<Corte, { nome: string; n: number }[]>,
    };
  }

  // Clientes
  async clientes() { return await this.todos<Cliente>('SELECT * FROM clientes ORDER BY quando DESC, numero DESC LIMIT 2000'); }
  async cliente(chave: string) { return ((await this.um('SELECT * FROM clientes WHERE chave = ?', chave)) as Cliente | undefined) ?? null; }
  async gravarCliente(chave: string, ficha: string) {
    if ((await this.sql.exec('UPDATE clientes SET ficha = ? WHERE chave = ? RETURNING chave', ficha, chave)).length) return;
    await this.sql.exec('INSERT INTO clientes(chave, numero, quando, ficha) VALUES(?,?,?,?)', chave, await this.seguinte('cliente'), JSON.parse(ficha).quando, ficha);
  }
  /** Contatos que chegaram pelo site. O que já está aqui não é trocado. */
  async receberClientes(l: [string, string][]) { for (const [chave, ficha] of l) if (!(await this.cliente(chave))) await this.gravarCliente(chave, ficha); }
  async apagarCliente(chave: string) { await this.esquecer(chave); await this.sql.exec('DELETE FROM clientes WHERE chave = ?', chave); }

  // Orçamentos
  /** Ano e mês, número do cliente e contagem do ano: 202612-0007-0011. A contagem recomeça em 0001 a cada ano. */
  private async proximoNumero(cliente: string) {
    const [ano, mes] = hoje().split('-'), antigos = await this.um('SELECT count(*) n FROM orcamentos WHERE numero LIKE ?', `ORC-${ano}-%`);
    const n = await this.seguinte(`numero:${ano}`, antigos.n), c = (await this.cliente(cliente))?.numero ?? 0;
    return { numero: `${ano}${mes}-${String(c).padStart(4, '0')}-${String(n).padStart(4, '0')}`, ordem: Number(ano) * 10_000 + n };
  }
  async orcamentos() { return await this.todos<Orcamento>('SELECT * FROM orcamentos ORDER BY criado DESC, ordem DESC, numero DESC LIMIT 500'); }
  async orcamento(i: string) { return ((await this.um('SELECT * FROM orcamentos WHERE id = ?', i)) as Orcamento | undefined) ?? null; }
  async orcamentoPorLink(token: string) { return token.length === 64 ? (((await this.um('SELECT * FROM orcamentos WHERE token = ?', token)) as Orcamento | undefined) ?? null) : null; }
  async gravarOrcamento(o: { cliente: string; estado: string; dados: string; fluxo?: string }, i?: string) {
    if (i) { await this.sql.exec('UPDATE orcamentos SET cliente=?, estado=?, dados=?, alterado=?, fluxo=coalesce(?, fluxo) WHERE id=?', o.cliente, o.estado, o.dados, hoje(), o.fluxo ?? null, i); return i; }
    const novo = id(), { numero, ordem } = await this.proximoNumero(o.cliente);
    await this.sql.exec('INSERT INTO orcamentos(id, numero, cliente, estado, dados, criado, alterado, ordem, token, fluxo) VALUES(?,?,?,?,?,?,?,?,?,?)', novo, numero, o.cliente, o.estado, o.dados, hoje(), hoje(), ordem, segredo(), '{}');
    return novo;
  }
  async mudarFluxo(i: string, estado: string, novo: Partial<Fluxo>) {
    const o = await this.orcamento(i);
    if (o) await this.sql.exec('UPDATE orcamentos SET estado = ?, fluxo = ?, alterado = ? WHERE id = ?', estado, JSON.stringify({ ...JSON.parse(o.fluxo), ...novo }), hoje(), i);
  }
  /** Resposta do cliente. Vale uma vez, na revisão que ele leu; o aceite já abre a ordem de serviço. */
  async responderOrcamento(i: string, revisao: number, resposta: NonNullable<Fluxo['resposta']>, recusa = false): Promise<{ servico: string } | null> {
    const o = await this.orcamento(i);
    if (!o || o.estado !== 'enviado' || ((JSON.parse(o.fluxo) as Fluxo).revisao ?? 1) !== revisao) return null;
    await this.mudarFluxo(i, resposta.sim ? 'aceito' : recusa ? 'recusado' : 'ajuste', { resposta });
    return { servico: resposta.sim ? await this.abrirServico(i) : '' };
  }
  async apagarOrcamento(i: string) { await this.sql.exec('DELETE FROM orcamentos WHERE id = ?', i); await this.sql.exec("UPDATE servicos SET orcamento = '' WHERE orcamento = ?", i); }

  // Ordens de serviço
  async servicos() { return await this.todos<Servico>("SELECT * FROM servicos ORDER BY CASE WHEN prazo = '' THEN 1 ELSE 0 END, prazo, criado, numero LIMIT 1000"); }
  async servico(i: string) { return ((await this.um('SELECT * FROM servicos WHERE id = ? OR orcamento = ?', i, i)) as Servico | undefined) ?? null; }
  /** A ordem leva o mesmo número do orçamento aceito. */
  async abrirServico(orcamento: string) {
    const ja = await this.servico(orcamento), o = await this.orcamento(orcamento);
    if (ja || !o) return ja?.id ?? '';
    const f = JSON.parse(o.dados), dias = Number(f.dias) || 0;
    const novo = await this.gravarServico({ cliente: o.cliente, orcamento, titulo: f.titulo, etapa: 'fila', inicio: hoje(), prazo: dias ? maisDias(hoje(), dias) : '', entregue: '', responsavel: '', nota: '', tarefas: JSON.stringify(String(f.entregas ?? '').split('\n').map((t: string) => t.trim()).filter(Boolean).slice(0, 40).map((t: string): Tarefa => ({ t: t.slice(0, 200), ok: false }))) }, undefined, o.numero);
    const c = await this.cliente(o.cliente);
    if (c) await this.gravarCliente(c.chave, JSON.stringify({ ...JSON.parse(c.ficha), etapa: 'fechado' }));
    return novo;
  }
  async gravarServico(s: Omit<Servico, 'id' | 'numero' | 'criado'>, i?: string, numero = '') {
    const v = [s.cliente, s.orcamento, s.titulo, s.etapa, s.inicio, s.prazo, s.entregue, s.responsavel, s.tarefas, s.nota];
    if (i) { await this.sql.exec('UPDATE servicos SET cliente=?, orcamento=?, titulo=?, etapa=?, inicio=?, prazo=?, entregue=?, responsavel=?, tarefas=?, nota=? WHERE id=?', ...v, i); return i; }
    const novo = id();
    await this.sql.exec('INSERT INTO servicos(cliente, orcamento, titulo, etapa, inicio, prazo, entregue, responsavel, tarefas, nota, id, numero, criado) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)', ...v, novo, numero || (await this.proximoNumero(s.cliente)).numero, hoje());
    return novo;
  }
  async apagarServico(i: string) { await this.sql.exec('DELETE FROM servicos WHERE id = ?', i); }

  async resumo() {
    const n = async (c: string, ...v: any[]) => (await this.um(c, ...v)).n as number;
    return {
      pessoas: await n('SELECT count(DISTINCT visitante) n FROM visitas WHERE dia >= ?', hoje(6)),
      ativos: await n("SELECT count(*) n FROM assinantes WHERE estado = 'ativo'"),
      enviados: await n("SELECT count(*) n FROM orcamentos WHERE estado = 'enviado'"),
      revisar: await n("SELECT count(*) n FROM pauta WHERE estado IN ('rascunho', 'falhou') OR (estado = 'aprovada' AND erro <> '')"),
      hoje: await n('SELECT count(*) n FROM compromissos WHERE feito = 0 AND data <= ?', hoje()),
      responder: await n("SELECT count(*) n FROM orcamentos WHERE estado = 'ajuste'"),
      atrasados: await n("SELECT count(*) n FROM servicos WHERE etapa NOT IN ('entregue', 'cancelado') AND prazo <> '' AND prazo < ?", hoje()),
    };
  }
  /** Prazos da página de privacidade: visitas por 13 meses, pedido sem confirmação por 7 dias. */
  async limpar() {
    // Sem serviço contratado, a ficha some em 24 meses. Com serviço, some só o que veio pelo formulário.
    const velho = new Date(Date.now() - 730 * DIA).toISOString(), CONTRATOU = "(SELECT cliente FROM servicos UNION SELECT cliente FROM orcamentos WHERE estado = 'aceito')";
    for (const c of await this.todos<{ chave: string }>(`SELECT chave FROM clientes WHERE quando < ? AND chave NOT IN ${CONTRATOU}`, velho)) { await this.esquecer(c.chave); await this.sql.exec('DELETE FROM clientes WHERE chave = ?', c.chave); }
    for (const c of await this.todos<Cliente>(`SELECT * FROM clientes WHERE quando < ? AND ficha NOT LIKE '%"mensagem":""%'`, velho)) await this.sql.exec('UPDATE clientes SET ficha = ? WHERE chave = ?', JSON.stringify({ ...JSON.parse(c.ficha), mensagem: '' }), c.chave);
    await this.sql.exec('DELETE FROM visitas WHERE dia < ?', hoje(395));
    await this.sql.exec("DELETE FROM assinantes WHERE estado = 'pendente' AND criado < ?", hoje(7));
    await this.sql.exec('DELETE FROM atividades WHERE quando < ?', Date.now() - 730 * DIA);
    await this.sql.exec('DELETE FROM sessoes WHERE vence < ?', Date.now());
    await this.sql.exec('DELETE FROM codigos WHERE criado < ?', Date.now() - 3_600_000);
  }

  // Cópia entre a Cloudflare e o servidor próprio
  private tabela(t: string) { if (!Object.hasOwn(copiaveis, t)) throw new Error('tabela inválida'); return t; }
  async contar(): Promise<Record<string, number>> { const r: Record<string, number> = {}; for (const t of Object.keys(copiaveis)) r[t] = (await this.um(`SELECT count(*) n FROM ${t}`)).n; return r; }
  async tirar(t: string, pular: number) {
    const cs = await this.sql.colunas(this.tabela(t)), ordem = cs.filter((c) => c !== 'dados' || t !== 'imagens').join();
    return { colunas: cs, linhas: (await this.todos<Record<string, any>>(`SELECT ${cs.join()} FROM ${t} ORDER BY ${ordem} LIMIT ? OFFSET ?`, copiaveis[t], pular)).map((l) => cs.map((c) => l[c])) };
  }
  async por(t: string, colunas: string[], linhas: any[][]) {
    const minhas = await this.sql.colunas(this.tabela(t));
    if (colunas.some((c) => !minhas.includes(c))) throw new Error(`colunas diferentes em ${t}`);
    for (const l of linhas) await this.sql.exec(`INSERT INTO ${t}(${colunas.join()}) VALUES(${colunas.map(() => '?').join()})`, ...l);
  }
  async esvaziar() { for (const t of Object.keys(copiaveis)) await this.sql.exec(`DELETE FROM ${t}`); }
}

type Metodos = { [K in keyof Banco as Banco[K] extends (...a: any[]) => any ? K : never]: Banco[K] };
export type Dados = { [K in keyof Metodos]: (...a: Parameters<Metodos[K]>) => Promise<Awaited<ReturnType<Metodos[K]>>> };
export const dados = (env: Ambiente) =>
  new Proxy({}, { get: (_, m) => (...a: unknown[]) => env.DADOS.get(env.DADOS.idFromName('indmeth'), { locationHint: 'sam' }).chamar(m as string, a) }) as Dados;
/** O mesmo contrato, para quem já está dentro do banco. */
export const perto = (b: Banco) => new Proxy({}, { get: (_, m) => async (...a: unknown[]) => (b as any)[m](...a) }) as Dados;
