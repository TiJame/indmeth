// Dados do portal: publicações, assinantes, orçamentos, acessos e entrada. Um só lugar, em SQLite, sem servidor à parte.
import type { Ambiente } from './contato.ts';

export interface Sql { exec(comando: string, ...valores: any[]): { toArray(): Record<string, any>[] } }
export interface Publicacao { id: string; data: string; titulo_pt: string; titulo_en: string; texto_pt: string; texto_en: string; link: string; imagem: string; no_ar: number; enviar: number; enviada: string; imagem_en: string }
export type EstadoPauta = 'gerando' | 'falhou' | 'rascunho' | 'aprovada' | 'fila' | 'publicando' | 'publicada';
/** O que o LinkedIn e a IA precisam saber de cada publicação. */
export interface Pauta { estado: EstadoPauta; tipo: string; origem: string; pedido: string; hora: string; slides: string; hashtags: string; arte: string; fontes: string; urn: string; erro: string; publicada: string; mudou: number }
export type Post = Publicacao & Pauta;
export interface Atividade { quando: number; quem: string; tipo: string; ref: string; texto: string }
export type Nivel = 1 | 2 | 3;
/** Quem usa o portal. Endereço, CPF e telefone são preenchidos pela própria pessoa. */
export interface Usuario { id: string; email: string; nome: string; nivel: Nivel; funcao: string; estado: 'convidado' | 'ativo' | 'bloqueado'; cadastro: string; foto: string; convite: string; vence: number; por: string; criado: string; entrou: string; dono: number; tem_senha: number }
export const funcoesPadrao = ['Gestão', 'Comercial', 'Consultoria de processos', 'Automação e sistemas', 'Marketing e conteúdo', 'Administrativo e financeiro', 'Parceiro'];
export interface Compromisso { id: string; data: string; hora: string; titulo: string; nota: string; cliente: string; feito: number }
export interface DiaPrograma { tipo: string; tema: string; hora: string }
export interface Programa { ligada: boolean; antes: number; dias: DiaPrograma[] }
export interface Assinante { id: string; email: string; idioma: 'pt' | 'en'; estado: 'pendente' | 'ativo' | 'saiu'; token: string; criado: string }
export interface Visita { visitante: string; caminho: string; origem: string; campanha: string; idioma: string; pais: string; cidade: string; aparelho: string; navegador: string }
export interface Orcamento { id: string; numero: string; cliente: string; estado: string; dados: string; criado: string; alterado: string }

const DIA = 86_400_000;
const id = () => crypto.randomUUID();
/** Data de Brasília. */
export const hoje = (menos = 0) => new Date(Date.now() - 3 * 3_600_000 - menos * DIA).toISOString().slice(0, 10);

const tabelas = `
CREATE TABLE IF NOT EXISTS codigos(id TEXT PRIMARY KEY, email TEXT, resumo TEXT, criado INTEGER, tentativas INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessoes(resumo TEXT PRIMARY KEY, email TEXT, vence INTEGER);
CREATE TABLE IF NOT EXISTS publicacoes(id TEXT PRIMARY KEY, data TEXT, titulo_pt TEXT, titulo_en TEXT, texto_pt TEXT, texto_en TEXT, link TEXT, imagem TEXT DEFAULT '', no_ar INTEGER DEFAULT 0, enviar INTEGER DEFAULT 0, enviada TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS imagens(id TEXT PRIMARY KEY, dados BLOB);
CREATE TABLE IF NOT EXISTS assinantes(id TEXT PRIMARY KEY, email TEXT UNIQUE, idioma TEXT, estado TEXT, token TEXT UNIQUE, criado TEXT, avisado INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS envios(publicacao TEXT, assinante TEXT, quando INTEGER, PRIMARY KEY(publicacao, assinante));
CREATE TABLE IF NOT EXISTS visitas(dia TEXT, visitante TEXT, caminho TEXT, origem TEXT, campanha TEXT, idioma TEXT, pais TEXT, cidade TEXT, aparelho TEXT, navegador TEXT);
CREATE INDEX IF NOT EXISTS visitas_dia ON visitas(dia);
CREATE TABLE IF NOT EXISTS sal(dia TEXT PRIMARY KEY, valor TEXT);
CREATE TABLE IF NOT EXISTS orcamentos(id TEXT PRIMARY KEY, numero TEXT UNIQUE, cliente TEXT, estado TEXT, dados TEXT, criado TEXT, alterado TEXT);
CREATE TABLE IF NOT EXISTS pauta(publicacao TEXT PRIMARY KEY, estado TEXT, tipo TEXT DEFAULT '', origem TEXT DEFAULT '', pedido TEXT DEFAULT '', hora TEXT DEFAULT '', slides TEXT DEFAULT '[]', hashtags TEXT DEFAULT '', arte TEXT DEFAULT '{}', fontes TEXT DEFAULT '[]', urn TEXT DEFAULT '', erro TEXT DEFAULT '', publicada TEXT DEFAULT '', mudou INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS artes(publicacao TEXT, ordem INTEGER, imagem TEXT, PRIMARY KEY(publicacao, ordem));
CREATE TABLE IF NOT EXISTS ajustes(chave TEXT PRIMARY KEY, valor TEXT);
CREATE TABLE IF NOT EXISTS atividades(quando INTEGER, quem TEXT, tipo TEXT, ref TEXT, texto TEXT);
CREATE INDEX IF NOT EXISTS atividades_ref ON atividades(ref, quando);
CREATE INDEX IF NOT EXISTS atividades_quando ON atividades(quando);
CREATE TABLE IF NOT EXISTS compromissos(id TEXT PRIMARY KEY, data TEXT, hora TEXT, titulo TEXT, nota TEXT, cliente TEXT, feito INTEGER DEFAULT 0);
CREATE INDEX IF NOT EXISTS compromissos_data ON compromissos(data);
CREATE TABLE IF NOT EXISTS usuarios(id TEXT PRIMARY KEY, email TEXT UNIQUE, nome TEXT DEFAULT '', nivel INTEGER, funcao TEXT DEFAULT '', estado TEXT, senha TEXT DEFAULT '', cadastro TEXT DEFAULT '{}', foto TEXT DEFAULT '', convite TEXT DEFAULT '', vence INTEGER DEFAULT 0, por TEXT DEFAULT '', criado TEXT, entrou TEXT DEFAULT '', dono INTEGER DEFAULT 0, falhas INTEGER DEFAULT 0, trava INTEGER DEFAULT 0);`;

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
const USUARIO = "SELECT id, email, nome, nivel, funcao, estado, cadastro, foto, convite, vence, por, criado, entrou, dono, senha <> '' tem_senha FROM usuarios";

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
  constructor(sql: Sql, despertar: (quando: number) => void = () => {}) {
    this.sql = sql; this.despertar = despertar;
    for (const c of tabelas.split(';')) if (c.trim()) sql.exec(c);
  }
  private um(comando: string, ...v: any[]) { return this.sql.exec(comando, ...v).toArray()[0]; }
  private todos<T>(comando: string, ...v: any[]) { return this.sql.exec(comando, ...v).toArray() as T[]; }

  // Entrada
  /** Guarda o código e devolve o número do pedido; null quando já houve pedidos demais. */
  novoCodigo(email: string, resumo: string) {
    const agora = Date.now();
    this.sql.exec('DELETE FROM codigos WHERE criado < ?', agora - 3_600_000);
    if (this.um('SELECT count(*) n FROM codigos WHERE email = ?', email).n >= 12) return null;
    const pedido = id();
    this.sql.exec('INSERT INTO codigos(id, email, resumo, criado) VALUES(?,?,?,?)', pedido, email, resumo, agora);
    return pedido;
  }
  /** Vale 10 minutos, cinco tentativas e um só uso. Devolve o e-mail de quem entrou. */
  usarCodigo(pedido: string, resumo: string): string | null {
    const c = this.um('SELECT * FROM codigos WHERE id = ?', pedido);
    if (!c || c.criado < Date.now() - 600_000 || c.tentativas >= 5) return null;
    if (c.resumo !== resumo) { this.sql.exec('UPDATE codigos SET tentativas = tentativas + 1 WHERE id = ?', pedido); return null; }
    this.sql.exec('DELETE FROM codigos WHERE id = ?', pedido);
    return c.email;
  }
  abrirSessao(resumo: string, email: string, vence: number) { this.sql.exec('INSERT INTO sessoes VALUES(?,?,?)', resumo, email, vence); }
  lerSessao(resumo: string): string | null { return this.um('SELECT email FROM sessoes WHERE resumo = ? AND vence > ?', resumo, Date.now())?.email ?? null; }
  fecharSessao(resumo: string) { this.sql.exec('DELETE FROM sessoes WHERE resumo = ?', resumo); }

  // Usuários
  usuarios() { return this.todos<Usuario>(`${USUARIO} ORDER BY estado = 'bloqueado', nome = '', nome, email`); }
  usuario(i: string) { return (this.um(`${USUARIO} WHERE id = ? OR email = ?`, i, i) as Usuario | undefined) ?? null; }
  /** Quem está na lista da Cloudflare entra sempre, com nível 3. */
  garantirDono(email: string) {
    this.sql.exec("INSERT OR IGNORE INTO usuarios(id, email, nivel, funcao, estado, criado, dono) VALUES(?,?,3,'Gestão','ativo',?,1)", id(), email, hoje());
    this.sql.exec("UPDATE usuarios SET nivel = 3, estado = 'ativo', dono = 1 WHERE email = ?", email);
    return this.usuario(email)!;
  }
  /** Devolve null quando o e-mail já existe. */
  convidar(email: string, nivel: Nivel, funcao: string, por: string) {
    if (this.usuario(email)) return null;
    const i = id();
    this.sql.exec("INSERT INTO usuarios(id, email, nivel, funcao, estado, por, criado) VALUES(?,?,?,?,'convidado',?,?)", i, email, nivel, funcao, por, hoje());
    return this.renovarConvite(i);
  }
  /** Convite novo, sete dias. O anterior deixa de valer. */
  renovarConvite(i: string) {
    this.sql.exec("UPDATE usuarios SET convite = ?, vence = ? WHERE id = ? AND estado = 'convidado'", hex(crypto.getRandomValues(new Uint8Array(32))), Date.now() + 7 * DIA, i);
    return this.usuario(i);
  }
  convite(t: string) { return t.length === 64 ? ((this.um(`${USUARIO} WHERE convite = ? AND estado = 'convidado' AND vence > ?`, t, Date.now()) as Usuario | undefined) ?? null) : null; }
  async aceitar(t: string, nome: string, senha: string, cadastro: string) {
    const guardada = await cifrar(senha), u = this.convite(t);
    if (!u) return null;
    this.sql.exec("UPDATE usuarios SET nome = ?, senha = ?, cadastro = ?, estado = 'ativo', convite = '', vence = 0 WHERE id = ?", nome, guardada, cadastro, u.id);
    return this.usuario(u.id);
  }
  /** Oito erros travam a senha por 15 minutos; o código por e-mail continua valendo. */
  async entrarComSenha(email: string, senha: string): Promise<Usuario | null> {
    const l = this.um('SELECT senha, trava FROM usuarios WHERE email = ?', email), certo = await conferir(senha, l?.senha ?? '');
    if (!l || l.trava > Date.now()) return null;
    if (certo) { this.sql.exec('UPDATE usuarios SET falhas = 0, trava = 0 WHERE email = ?', email); return this.usuario(email); }
    this.sql.exec('UPDATE usuarios SET falhas = falhas + 1 WHERE email = ?', email);
    this.sql.exec('UPDATE usuarios SET falhas = 0, trava = ? WHERE email = ? AND falhas >= 8', Date.now() + 900_000, email);
    return null;
  }
  /** Trocar a senha encerra as sessões abertas. */
  async mudarSenha(i: string, senha: string) {
    const guardada = await cifrar(senha), u = this.usuario(i);
    if (!u) return;
    this.sql.exec('UPDATE usuarios SET senha = ?, falhas = 0, trava = 0 WHERE id = ?', guardada, u.id);
    this.fecharTudo(u.email);
  }
  gravarUsuario(i: string, p: Partial<Pick<Usuario, 'nome' | 'nivel' | 'funcao' | 'estado' | 'cadastro' | 'entrou'>>) {
    for (const k of ['nome', 'nivel', 'funcao', 'estado', 'cadastro', 'entrou'] as const) if (p[k] !== undefined) this.sql.exec(`UPDATE usuarios SET ${k} = ? WHERE id = ?`, p[k], i);
    const u = this.usuario(i);
    if (u?.estado === 'bloqueado') this.fecharTudo(u.email);
  }
  trocarFoto(i: string, dados: ArrayBuffer | null) { this.sql.exec('UPDATE usuarios SET foto = ? WHERE id = ?', this.guardarImagem(this.usuario(i)?.foto, dados), i); }
  apagarUsuario(i: string) {
    const u = this.usuario(i);
    if (!u) return;
    this.trocarFoto(i, null); this.fecharTudo(u.email);
    this.sql.exec('DELETE FROM usuarios WHERE id = ?', i);
  }
  fecharTudo(email: string) { this.sql.exec('DELETE FROM sessoes WHERE email = ?', email); }
  funcoes(): string[] { const t = this.ajuste('funcoes'); return t ? JSON.parse(t) : funcoesPadrao; }
  /** Trocar o nome de uma função muda também quem já a usa. */
  gravarFuncoes(l: string[], de = '', para = '') {
    this.gravarAjuste('funcoes', JSON.stringify(l));
    if (de && para) this.sql.exec('UPDATE usuarios SET funcao = ? WHERE funcao = ?', para, de);
  }

  // Publicações
  publicacoes(soNoAr = false, limite = 200) { return this.todos<Post>(`${POST} ${soNoAr ? 'WHERE p.no_ar = 1' : ''} ORDER BY p.data DESC, p.rowid DESC LIMIT ?`, limite); }
  publicacao(i: string) { return (this.um(`${POST} WHERE p.id = ?`, i) as Post | undefined) ?? null; }
  gravarPublicacao(p: Pick<Publicacao, 'data' | 'titulo_pt' | 'titulo_en' | 'texto_pt' | 'texto_en' | 'link' | 'no_ar'>, i?: string) {
    const v = [p.data, p.titulo_pt, p.titulo_en, p.texto_pt, p.texto_en, p.link, p.no_ar];
    if (i) { this.sql.exec('UPDATE publicacoes SET data=?, titulo_pt=?, titulo_en=?, texto_pt=?, texto_en=?, link=?, no_ar=? WHERE id=?', ...v, i); return i; }
    const novo = id();
    this.sql.exec('INSERT INTO publicacoes(data, titulo_pt, titulo_en, texto_pt, texto_en, link, no_ar, id) VALUES(?,?,?,?,?,?,?,?)', ...v, novo);
    return novo;
  }
  private guardarImagem(antiga: string | undefined, dados: ArrayBuffer | null) {
    if (antiga) this.sql.exec('DELETE FROM imagens WHERE id = ?', antiga);
    const nova = dados ? id() : '';
    if (dados) this.sql.exec('INSERT INTO imagens VALUES(?,?)', nova, dados);
    return nova;
  }
  trocarImagem(publicacao: string, dados: ArrayBuffer | null) {
    this.sql.exec('UPDATE publicacoes SET imagem = ? WHERE id = ?', this.guardarImagem(this.publicacao(publicacao)?.imagem, dados), publicacao);
  }
  imagem(i: string): ArrayBuffer | null { return this.um('SELECT dados FROM imagens WHERE id = ?', i)?.dados ?? null; }
  artes(publicacao: string) { return this.todos<{ ordem: number; imagem: string }>('SELECT ordem, imagem FROM artes WHERE publicacao = ? ORDER BY ordem', publicacao); }
  trocarArte(publicacao: string, ordem: number, dados: ArrayBuffer | null) {
    const nova = this.guardarImagem(this.um('SELECT imagem FROM artes WHERE publicacao = ? AND ordem = ?', publicacao, ordem)?.imagem, dados);
    if (nova) this.sql.exec('INSERT OR REPLACE INTO artes VALUES(?,?,?)', publicacao, ordem, nova);
    else this.sql.exec('DELETE FROM artes WHERE publicacao = ? AND ordem = ?', publicacao, ordem);
    return nova;
  }
  apagarPublicacao(i: string) {
    this.trocarImagem(i, null);
    for (const a of this.artes(i)) this.trocarArte(i, a.ordem, null);
    for (const [t, c] of [['envios', 'publicacao'], ['pauta', 'publicacao'], ['atividades', 'ref'], ['publicacoes', 'id']]) this.sql.exec(`DELETE FROM ${t} WHERE ${c} = ?`, i);
  }
  /** Muda só o que veio. O estado novo marca a hora, para achar o que ficou parado. */
  gravarPauta(i: string, p: Partial<Omit<Pauta, 'mudou'>>) {
    const antes = this.publicacao(i);
    if (!antes) return;
    this.sql.exec('INSERT OR IGNORE INTO pauta(publicacao, estado) VALUES(?,?)', i, antes.estado);
    const nomes = (Object.keys(p) as (keyof typeof p)[]).filter((k) => ['estado', 'tipo', 'origem', 'pedido', 'hora', 'slides', 'hashtags', 'arte', 'fontes', 'urn', 'erro', 'publicada'].includes(k));
    if (nomes.length) this.sql.exec(`UPDATE pauta SET ${nomes.map((k) => `${k} = ?`).join()}${p.estado ? ', mudou = ?' : ''} WHERE publicacao = ?`, ...nomes.map((k) => p[k]), ...(p.estado ? [Date.now()] : []), i);
  }
  /** Só um pedido por vez toma a publicação para si. */
  tomar(i: string, de: EstadoPauta, para: EstadoPauta) {
    if (this.publicacao(i)?.estado !== de) return false;
    this.gravarPauta(i, { estado: para });
    return true;
  }
  pedirTexto(p: { data: string; hora: string; tipo: string; pedido: string; origem: string; arte?: string }) {
    const i = this.gravarPublicacao({ data: p.data, titulo_pt: 'Preparando...', titulo_en: '', texto_pt: '', texto_en: '', link: '', no_ar: 0 });
    this.gravarPauta(i, { estado: 'gerando', tipo: p.tipo, pedido: p.pedido, origem: p.origem, hora: p.hora, ...(p.arte ? { arte: p.arte } : {}) });
    this.acordar();
    return i;
  }
  porFazer() { return this.todos<Post>(`${POST} WHERE a.estado IN ('gerando', 'fila') ORDER BY a.mudou LIMIT 10`); }
  /** Sem o LinkedIn ligado, a hora marcada vira um lembrete, uma vez só. */
  paraLembrar() {
    if (this.ajuste('linkedin')) return [];
    const l = this.todos<Post>(`${POST} WHERE a.estado = 'aprovada' AND a.urn = '' AND p.data || ' ' || a.hora <= ?`, agora());
    for (const p of l) this.gravarPauta(p.id, { urn: 'lembrada' });
    return l.filter((p) => instante(p.data, p.hora) > Date.now() - 12 * 3_600_000);
  }
  acordar() { this.despertar(Date.now()); }

  // Programação e fila
  programa(): Programa {
    const p = this.ajuste('programa');
    return p ? JSON.parse(p) : { ligada: false, antes: 2, dias: Array.from({ length: 7 }, () => ({ tipo: '', tema: '', hora: '09:00' })) };
  }
  /** Passa o que venceu para a fila, prepara os próximos dias e acorda na hora certa. */
  agendar() {
    const velho = Date.now() - 20 * 60_000, [d, h] = agora().split(' '), p = this.programa();
    this.sql.exec("UPDATE pauta SET estado = 'aprovada', erro = 'A publicação parou no meio. Veja na página do LinkedIn se ela saiu antes de tentar de novo.' WHERE estado = 'publicando' AND mudou < ?", velho);
    if (this.ajuste('linkedin')) for (const x of this.todos<{ id: string; data: string; hora: string }>("SELECT q.id, q.data, b.hora FROM publicacoes q JOIN pauta b ON b.publicacao = q.id WHERE b.estado = 'aprovada' AND b.erro = '' AND q.data || ' ' || b.hora <= ?", `${d} ${h}`)) {
      // Data que passou com o LinkedIn desligado não sai de surpresa quando ele volta.
      const passou = instante(x.data, x.hora) < Date.now() - 6 * 3_600_000;
      this.gravarPauta(x.id, passou ? { erro: 'A data passou sem o LinkedIn conectado. Escolha outra data ou publique agora.' } : { estado: 'fila' });
    }
    if (p.ligada && h >= '06:00') for (let k = 0; k <= p.antes; k++) {
      const quando = maisDias(d, k), x = p.dias[new Date(`${quando}T12:00:00Z`).getUTCDay()];
      if (!x?.tipo || this.ajuste(`auto:${quando}`)) continue;
      this.gravarAjuste(`auto:${quando}`, '1');
      this.pedirTexto({ data: quando, hora: x.hora, tipo: x.tipo, pedido: x.tema, origem: 'programa' });
    }
    this.sql.exec("DELETE FROM ajustes WHERE chave LIKE 'auto:%' AND chave < ?", `auto:${maisDias(d, -2)}`);
    if (this.um("SELECT count(*) n FROM pauta WHERE estado IN ('gerando', 'fila')").n) return this.acordar();
    const prox = this.um("SELECT q.data, b.hora FROM publicacoes q JOIN pauta b ON b.publicacao = q.id WHERE b.estado = 'aprovada' AND b.erro = '' AND b.urn = '' ORDER BY q.data, b.hora LIMIT 1");
    if (prox) this.despertar(Math.max(Date.now() + 1000, instante(prox.data, prox.hora)));
  }

  // Ajustes, histórico e compromissos
  ajuste(k: string): string { return this.um('SELECT valor FROM ajustes WHERE chave = ?', k)?.valor ?? ''; }
  gravarAjuste(k: string, v: string) { if (v) this.sql.exec('INSERT OR REPLACE INTO ajustes VALUES(?,?)', k, v); else this.sql.exec('DELETE FROM ajustes WHERE chave = ?', k); }
  anotar(quem: string, tipo: string, ref: string, texto: string) { this.sql.exec('INSERT INTO atividades VALUES(?,?,?,?,?)', Date.now(), quem, tipo, ref, texto.slice(0, 400)); }
  historico(ref = '', tipo = '', limite = 60, de = '') { return this.todos<Atividade>(`SELECT a.quando, a.tipo, a.ref, a.texto, coalesce(nullif(u.nome, ''), a.quem) quem FROM atividades a LEFT JOIN usuarios u ON u.email = a.quem WHERE (? = '' OR a.ref = ?) AND (? = '' OR a.tipo = ?) AND (? = '' OR a.quem = ?) ORDER BY a.quando DESC, a.rowid DESC LIMIT ?`, ref, ref, tipo, tipo, de, de, limite); }
  esquecer(ref: string) { this.sql.exec('DELETE FROM atividades WHERE ref = ?', ref); this.sql.exec("UPDATE compromissos SET cliente = '' WHERE cliente = ?", ref); }
  compromissos(de: string, ate: string) { return this.todos<Compromisso>('SELECT * FROM compromissos WHERE data >= ? AND data <= ? ORDER BY data, hora', de, ate); }
  compromisso(i: string) { return (this.um('SELECT * FROM compromissos WHERE id = ?', i) as Compromisso | undefined) ?? null; }
  gravarCompromisso(c: Omit<Compromisso, 'id'>, i?: string) {
    const novo = i ?? id();
    this.sql.exec('INSERT OR REPLACE INTO compromissos(id, data, hora, titulo, nota, cliente, feito) VALUES(?,?,?,?,?,?,?)', novo, c.data, c.hora, c.titulo, c.nota, c.cliente, c.feito);
    return novo;
  }
  apagarCompromisso(i: string) { this.sql.exec('DELETE FROM compromissos WHERE id = ?', i); }

  // Assinantes e envio
  /** Devolve quem deve receber a confirmação. Nada a fazer: null. */
  assinar(email: string, idioma: string): Assinante | null {
    const a = this.um('SELECT * FROM assinantes WHERE email = ?', email), agora = Date.now();
    if (a && (a.estado === 'ativo' || a.avisado > agora - DIA)) return null;
    if (a) this.sql.exec("UPDATE assinantes SET estado = 'pendente', idioma = ?, avisado = ?, criado = ? WHERE id = ?", idioma, agora, hoje(), a.id);
    else this.sql.exec("INSERT INTO assinantes VALUES(?,?,?,'pendente',?,?,?)", id(), email, idioma, id(), hoje(), agora);
    return this.um('SELECT * FROM assinantes WHERE email = ?', email) as Assinante;
  }
  porToken(token: string) { return (this.um('SELECT * FROM assinantes WHERE token = ?', token) as Assinante | undefined) ?? null; }
  mudarAssinante(token: string, estado: 'ativo' | 'saiu') {
    // Quem saiu só volta com um novo pedido.
    this.sql.exec(`UPDATE assinantes SET estado = ? WHERE token = ?${estado === 'ativo' ? " AND estado = 'pendente'" : ''}`, estado, token);
  }
  assinantes() { return this.todos<Assinante>("SELECT * FROM assinantes ORDER BY estado, criado DESC LIMIT 2000"); }
  apagarAssinante(i: string) { this.sql.exec('DELETE FROM envios WHERE assinante = ?', i); this.sql.exec('DELETE FROM assinantes WHERE id = ?', i); }
  pedirEnvio(i: string) { this.sql.exec("UPDATE publicacoes SET enviar = 1 WHERE id = ? AND no_ar = 1 AND enviada = ''", i); }
  /** Próximos e-mails, respeitando o limite de um dia. */
  lote(porVez: number, porDia: number): { publicacao: Publicacao; assinantes: Assinante[] } | null {
    const p = this.um('SELECT * FROM publicacoes WHERE enviar = 1 AND no_ar = 1 ORDER BY data LIMIT 1') as Publicacao | undefined;
    if (!p) return null;
    const vagas = Math.min(porVez, porDia - this.um('SELECT count(*) n FROM envios WHERE quando > ?', Date.now() - DIA).n);
    if (vagas <= 0) return null;
    const quem = this.todos<Assinante>("SELECT * FROM assinantes a WHERE estado = 'ativo' AND NOT EXISTS(SELECT 1 FROM envios e WHERE e.publicacao = ? AND e.assinante = a.id) LIMIT ?", p.id, vagas);
    if (quem.length) return { publicacao: p, assinantes: quem };
    this.sql.exec('UPDATE publicacoes SET enviar = 0, enviada = ? WHERE id = ?', hoje(), p.id);
    return null;
  }
  anotarEnvio(publicacao: string, assinante: string) { this.sql.exec('INSERT OR IGNORE INTO envios VALUES(?,?,?)', publicacao, assinante, Date.now()); }
  recebeu(assinante: string) { return this.todos<{ titulo_pt: string; quando: number; id: string }>('SELECT p.titulo_pt, p.id, e.quando FROM envios e JOIN publicacoes p ON p.id = e.publicacao WHERE e.assinante = ? ORDER BY e.quando DESC LIMIT 50', assinante); }
  assinante(i: string) { return (this.um('SELECT * FROM assinantes WHERE id = ?', i) as Assinante | undefined) ?? null; }
  enviados(publicacao: string): number { return this.um('SELECT count(*) n FROM envios WHERE publicacao = ?', publicacao).n; }

  // Acessos
  /** Segredo do dia. O de ontem é apagado: ninguém consegue ligar uma visita à outra depois. */
  salDoDia(): string {
    const d = hoje();
    this.sql.exec('DELETE FROM sal WHERE dia <> ?', d);
    this.sql.exec('INSERT OR IGNORE INTO sal VALUES(?,?)', d, id());
    return this.um('SELECT valor FROM sal WHERE dia = ?', d).valor;
  }
  anotarVisita(v: Visita) { this.sql.exec('INSERT INTO visitas VALUES(?,?,?,?,?,?,?,?,?,?)', hoje(), v.visitante, v.caminho, v.origem, v.campanha, v.idioma, v.pais, v.cidade, v.aparelho, v.navegador); }
  acessos(dias: number, corte?: Corte, valor = '') {
    const de = hoje(dias - 1), antes = hoje(dias * 2 - 1);
    const so = corte && cortes.includes(corte) ? `AND ${corte} = ?` : '', v = so ? [valor] : [];
    const total = (a: string, b: string) => this.um(`SELECT count(*) paginas, count(DISTINCT visitante) pessoas FROM visitas WHERE dia >= ? AND dia < ? ${so}`, a, b, ...v) as { paginas: number; pessoas: number };
    return {
      agora: total(de, '9999'), antes: total(antes, de),
      porDia: this.todos<{ dia: string; pessoas: number; paginas: number }>(`SELECT dia, count(DISTINCT visitante) pessoas, count(*) paginas FROM visitas WHERE dia >= ? ${so} GROUP BY dia`, de, ...v),
      cortes: Object.fromEntries(cortes.map((c) => [c, this.todos<{ nome: string; n: number }>(`SELECT ${c} nome, count(DISTINCT visitante) n FROM visitas WHERE dia >= ? AND ${c} <> '' ${so} GROUP BY ${c} ORDER BY n DESC, nome LIMIT 10`, de, ...v)])) as Record<Corte, { nome: string; n: number }[]>,
    };
  }

  // Orçamentos
  orcamentos() { return this.todos<Orcamento>('SELECT * FROM orcamentos ORDER BY criado DESC, rowid DESC LIMIT 500'); }
  orcamento(i: string) { return (this.um('SELECT * FROM orcamentos WHERE id = ?', i) as Orcamento | undefined) ?? null; }
  gravarOrcamento(o: { cliente: string; estado: string; dados: string }, i?: string) {
    if (i) { this.sql.exec('UPDATE orcamentos SET cliente=?, estado=?, dados=?, alterado=? WHERE id=?', o.cliente, o.estado, o.dados, hoje(), i); return i; }
    const novo = id(), ano = hoje().slice(0, 4);
    const ultimo = Number(this.um("SELECT max(CAST(substr(numero, 10) AS INTEGER)) n FROM orcamentos WHERE numero LIKE ?", `ORC-${ano}-%`).n ?? 0);
    this.sql.exec('INSERT INTO orcamentos VALUES(?,?,?,?,?,?,?)', novo, `ORC-${ano}-${String(ultimo + 1).padStart(3, '0')}`, o.cliente, o.estado, o.dados, hoje(), hoje());
    return novo;
  }
  apagarOrcamento(i: string) { this.sql.exec('DELETE FROM orcamentos WHERE id = ?', i); }

  resumo() {
    const n = (c: string, ...v: any[]) => this.um(c, ...v).n as number;
    return {
      pessoas: n('SELECT count(DISTINCT visitante) n FROM visitas WHERE dia >= ?', hoje(6)),
      ativos: n("SELECT count(*) n FROM assinantes WHERE estado = 'ativo'"),
      enviados: n("SELECT count(*) n FROM orcamentos WHERE estado = 'enviado'"),
      revisar: n("SELECT count(*) n FROM pauta WHERE estado IN ('rascunho', 'falhou') OR (estado = 'aprovada' AND erro <> '')"),
      hoje: n('SELECT count(*) n FROM compromissos WHERE feito = 0 AND data <= ?', hoje()),
    };
  }
  /** Prazos da página de privacidade: visitas por 13 meses, pedido sem confirmação por 7 dias. */
  limpar() {
    this.sql.exec('DELETE FROM visitas WHERE dia < ?', hoje(395));
    this.sql.exec("DELETE FROM assinantes WHERE estado = 'pendente' AND criado < ?", hoje(7));
    this.sql.exec('DELETE FROM atividades WHERE quando < ?', Date.now() - 730 * DIA);
    this.sql.exec('DELETE FROM sessoes WHERE vence < ?', Date.now());
    this.sql.exec('DELETE FROM codigos WHERE criado < ?', Date.now() - 3_600_000);
  }
}

type Metodos = { [K in keyof Banco as Banco[K] extends (...a: any[]) => any ? K : never]: Banco[K] };
export type Dados = { [K in keyof Metodos]: (...a: Parameters<Metodos[K]>) => Promise<Awaited<ReturnType<Metodos[K]>>> };
export const dados = (env: Ambiente) =>
  new Proxy({}, { get: (_, m) => (...a: unknown[]) => env.DADOS.get(env.DADOS.idFromName('indmeth'), { locationHint: 'sam' }).chamar(m as string, a) }) as Dados;
/** O mesmo contrato, para quem já está dentro do banco. */
export const perto = (b: Banco) => new Proxy({}, { get: (_, m) => async (...a: unknown[]) => (b as any)[m](...a) }) as Dados;
