// Dados do portal: publicações, assinantes, orçamentos, acessos e entrada. Um só lugar, em SQLite, sem servidor à parte.
import type { Ambiente } from './contato.ts';

export interface Sql { exec(comando: string, ...valores: any[]): { toArray(): Record<string, any>[] } }
export interface Publicacao { id: string; data: string; titulo_pt: string; titulo_en: string; texto_pt: string; texto_en: string; link: string; imagem: string; no_ar: number; enviar: number; enviada: string }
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
CREATE TABLE IF NOT EXISTS orcamentos(id TEXT PRIMARY KEY, numero TEXT UNIQUE, cliente TEXT, estado TEXT, dados TEXT, criado TEXT, alterado TEXT);`;

export const cortes = ['caminho', 'origem', 'campanha', 'pais', 'cidade', 'aparelho', 'navegador', 'idioma'] as const;
export type Corte = (typeof cortes)[number];

export class Banco {
  sql: Sql;
  constructor(sql: Sql) {
    this.sql = sql;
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

  // Publicações
  publicacoes(soNoAr = false, limite = 200) { return this.todos<Publicacao>(`SELECT * FROM publicacoes ${soNoAr ? 'WHERE no_ar = 1' : ''} ORDER BY data DESC, rowid DESC LIMIT ?`, limite); }
  publicacao(i: string) { return (this.um('SELECT * FROM publicacoes WHERE id = ?', i) as Publicacao | undefined) ?? null; }
  gravarPublicacao(p: Pick<Publicacao, 'data' | 'titulo_pt' | 'titulo_en' | 'texto_pt' | 'texto_en' | 'link' | 'no_ar'>, i?: string) {
    const v = [p.data, p.titulo_pt, p.titulo_en, p.texto_pt, p.texto_en, p.link, p.no_ar];
    if (i) { this.sql.exec('UPDATE publicacoes SET data=?, titulo_pt=?, titulo_en=?, texto_pt=?, texto_en=?, link=?, no_ar=? WHERE id=?', ...v, i); return i; }
    const novo = id();
    this.sql.exec('INSERT INTO publicacoes(data, titulo_pt, titulo_en, texto_pt, texto_en, link, no_ar, id) VALUES(?,?,?,?,?,?,?,?)', ...v, novo);
    return novo;
  }
  trocarImagem(publicacao: string, dados: ArrayBuffer | null) {
    const antiga = this.publicacao(publicacao)?.imagem;
    if (antiga) this.sql.exec('DELETE FROM imagens WHERE id = ?', antiga);
    const nova = dados ? id() : '';
    if (dados) this.sql.exec('INSERT INTO imagens VALUES(?,?)', nova, dados);
    this.sql.exec('UPDATE publicacoes SET imagem = ? WHERE id = ?', nova, publicacao);
  }
  imagem(i: string): ArrayBuffer | null { return this.um('SELECT dados FROM imagens WHERE id = ?', i)?.dados ?? null; }
  apagarPublicacao(i: string) {
    this.trocarImagem(i, null);
    this.sql.exec('DELETE FROM envios WHERE publicacao = ?', i);
    this.sql.exec('DELETE FROM publicacoes WHERE id = ?', i);
  }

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
  acessos(dias: number) {
    const de = hoje(dias - 1), antes = hoje(dias * 2 - 1);
    const total = (a: string, b: string) => this.um('SELECT count(*) paginas, count(DISTINCT visitante) pessoas FROM visitas WHERE dia >= ? AND dia < ?', a, b) as { paginas: number; pessoas: number };
    return {
      agora: total(de, '9999'), antes: total(antes, de),
      porDia: this.todos<{ dia: string; pessoas: number; paginas: number }>('SELECT dia, count(DISTINCT visitante) pessoas, count(*) paginas FROM visitas WHERE dia >= ? GROUP BY dia', de),
      cortes: Object.fromEntries(cortes.map((c) => [c, this.todos<{ nome: string; n: number }>(`SELECT ${c} nome, count(DISTINCT visitante) n FROM visitas WHERE dia >= ? AND ${c} <> '' GROUP BY ${c} ORDER BY n DESC, nome LIMIT 10`, de)])) as Record<Corte, { nome: string; n: number }[]>,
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
      rascunhos: n('SELECT count(*) n FROM publicacoes WHERE no_ar = 0'),
    };
  }
  /** Prazos da página de privacidade: visitas por 13 meses, pedido sem confirmação por 7 dias. */
  limpar() {
    this.sql.exec('DELETE FROM visitas WHERE dia < ?', hoje(395));
    this.sql.exec("DELETE FROM assinantes WHERE estado = 'pendente' AND criado < ?", hoje(7));
    this.sql.exec('DELETE FROM sessoes WHERE vence < ?', Date.now());
    this.sql.exec('DELETE FROM codigos WHERE criado < ?', Date.now() - 3_600_000);
  }
}

type Metodos = { [K in keyof Banco as Banco[K] extends (...a: any[]) => any ? K : never]: Banco[K] };
export type Dados = { [K in keyof Metodos]: (...a: Parameters<Metodos[K]>) => Promise<ReturnType<Metodos[K]>> };
export const dados = (env: Ambiente) =>
  new Proxy({}, { get: (_, m) => (...a: unknown[]) => env.DADOS.get(env.DADOS.idFromName('indmeth'), { locationHint: 'sam' }).chamar(m as string, a) }) as Dados;
