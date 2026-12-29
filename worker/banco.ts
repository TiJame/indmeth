// Dados do portal: clientes, orçamentos, serviços, publicações, assinantes, acessos e entrada.
// O mesmo código roda no SQLite da Cloudflare e no Postgres do servidor próprio (servidor/): o SQL aqui precisa valer nos dois.
import type { Ambiente } from './contato.ts';
import { aberto, contagem, depoisDe, faixaDe, prazoDe, regrasPadrao, relogioDe, situacao, type Fase, type Regras } from './fases.ts';
import { avancar, calcular, calendarios, Ciclo, contarUteis, diferenca, ehData, elos, lerElos, prioridades, proximoUtil, resumir, type Calculada, type Calendario, type Elo, type Foto, type Linha, type Resumo } from './projeto.ts';

/** Sobe a cada mudança de tabela. O servidor próprio mostra em /saude, para conferir se já está na versão certa. */
export const ESQUEMA = 2;

export interface Sql { exec(comando: string, ...valores: any[]): Promise<Record<string, any>[]>; colunas(tabela: string): Promise<string[]>; pg?: boolean }
export interface Publicacao { id: string; data: string; titulo_pt: string; titulo_en: string; texto_pt: string; texto_en: string; link: string; imagem: string; no_ar: number; enviar: number; enviada: string; imagem_en: string }
export type EstadoPauta = 'gerando' | 'falhou' | 'rascunho' | 'aprovada' | 'fila' | 'publicando' | 'publicada';
/** O que o LinkedIn e a IA precisam saber de cada publicação. */
export interface Pauta { estado: EstadoPauta; tipo: string; origem: string; pedido: string; hora: string; slides: string; hashtags: string; arte: string; fontes: string; urn: string; erro: string; publicada: string; mudou: number }
export type Post = Publicacao & Pauta;
export interface Atividade { quando: number; quem: string; tipo: string; ref: string; texto: string; detalhe: string }
export type Nivel = 1 | 2 | 3;
/** Quem usa o portal. Endereço, CPF e telefone são preenchidos pela própria pessoa. */
export interface Usuario { id: string; email: string; nome: string; nivel: Nivel; funcao: string; estado: 'convidado' | 'ativo' | 'bloqueado'; cadastro: string; foto: string; convite: string; vence: number; por: string; criado: string; entrou: string; dono: number; tem_senha: number; matricula: string }
export const funcoesPadrao = ['Gestão', 'Comercial', 'Consultoria de processos', 'Automação e sistemas', 'Marketing e conteúdo', 'Administrativo e financeiro', 'Parceiro'];
export interface Compromisso { id: string; data: string; hora: string; titulo: string; nota: string; cliente: string; feito: number }
export interface DiaPrograma { tipo: string; tema: string; hora: string }
export interface Programa { ligada: boolean; antes: number; dias: DiaPrograma[] }
export interface Assinante { id: string; email: string; idioma: 'pt' | 'en'; estado: 'pendente' | 'ativo' | 'saiu'; token: string; criado: string }
export interface Visita { visitante: string; caminho: string; origem: string; campanha: string; idioma: string; pais: string; cidade: string; aparelho: string; navegador: string }
export interface Orcamento { id: string; numero: string; cliente: string; estado: string; dados: string; criado: string; alterado: string; ordem: number; token: string; fluxo: string; servico: string }
/** O caminho do orçamento: envio, leitura e resposta do cliente. */
export interface Fluxo { revisao?: number; enviado?: string; para?: string; visto?: string; resposta?: { quando: string; nome: string; cargo: string; texto: string; sim: boolean; por?: string } | null }
export interface Cliente { chave: string; numero: number; quando: string; ficha: string }
export interface Pagamento { id: string; data: string; valor: number; forma: string; nota: string; quem: string }
/** O que o serviço guarda além das colunas: pedido, primeira conversa, time, pagamentos, entrega e avaliação. */
export interface DadosServico { pedido?: string; origem?: string; cal?: Calendario; contato?: { quando: string; canal: string; nota: string }; respostas?: Record<string, string>; conta?: Record<string, string>; proposta?: Record<string, string>; time?: string[]; pagamentos?: Pagamento[]; entrega?: { quando: string; para: string }; feedback?: { quando: string; nota: number; nome: string; texto: string } }
export interface Servico { id: string; numero: string; cliente: string; orcamento: string; titulo: string; fase: Fase; sub: string; desde: string; inicio: string; prazo: string; entregue: string; responsavel: string; nota: string; criado: string; token: string; dados: string }
export interface Macro { inicio: string; cal: Calendario; linhas: { n: string; d: number; /** Começa junto com a anterior. */ j: number }[] }
export interface Base { id: string; servico: string; nome: string; quando: string; quem: string; linhas: string; ativa: number }
export interface Projeto { linhas: Calculada[]; resumo: Resumo | null; bases: Base[]; base: Foto[] | null; cal: Calendario }
export const tiposRegistro = { diario: 'Diário de bordo', risco: 'Riscos', problema: 'Problemas', apontamento: 'Apontamentos' } as const;
export type TipoRegistro = keyof typeof tiposRegistro;
export interface Registro { id: string; servico: string; tipo: TipoRegistro; data: string; titulo: string; texto: string; estado: string; responsavel: string; prazo: string; dados: string; quem: string; quando: number }
export interface Aviso { id: string; quando: number; para: string; nivel: number; titulo: string; texto: string; link: string; lida: number }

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
CREATE INDEX IF NOT EXISTS servicos_cliente ON servicos(cliente);
CREATE TABLE IF NOT EXISTS cronograma(id TEXT PRIMARY KEY, servico TEXT, pai TEXT DEFAULT '', ordem BIGINT, nome TEXT, dias BIGINT, minimo TEXT DEFAULT '', pct BIGINT DEFAULT 0, prioridade BIGINT DEFAULT 3, depende TEXT DEFAULT '[]', responsavel TEXT DEFAULT '', nota TEXT DEFAULT '', real_inicio TEXT DEFAULT '', real_fim TEXT DEFAULT '', inicio TEXT DEFAULT '', fim TEXT DEFAULT '');
CREATE INDEX IF NOT EXISTS cronograma_servico ON cronograma(servico);
CREATE TABLE IF NOT EXISTS bases(id TEXT PRIMARY KEY, servico TEXT, nome TEXT, quando TEXT, quem TEXT, linhas TEXT, ativa BIGINT DEFAULT 0);
CREATE INDEX IF NOT EXISTS bases_servico ON bases(servico);
CREATE TABLE IF NOT EXISTS registros(id TEXT PRIMARY KEY, servico TEXT, tipo TEXT, data TEXT, titulo TEXT, texto TEXT, estado TEXT DEFAULT '', responsavel TEXT DEFAULT '', prazo TEXT DEFAULT '', dados TEXT DEFAULT '{}', quem TEXT, quando BIGINT);
CREATE INDEX IF NOT EXISTS registros_servico ON registros(servico);
CREATE TABLE IF NOT EXISTS notificacoes(id TEXT PRIMARY KEY, quando BIGINT, para TEXT, nivel BIGINT, de TEXT, titulo TEXT, texto TEXT, link TEXT, chave TEXT UNIQUE, enviada BIGINT DEFAULT 0);
CREATE INDEX IF NOT EXISTS notificacoes_quando ON notificacoes(quando);
CREATE TABLE IF NOT EXISTS lidas(notificacao TEXT, email TEXT, PRIMARY KEY(notificacao, email));
CREATE TABLE IF NOT EXISTS aparelhos(endpoint TEXT PRIMARY KEY, email TEXT, sessao TEXT, p256dh TEXT, auth TEXT, criado TEXT)`;

/** Colunas que vieram depois. Entram uma vez, sem mexer no que já existe. */
const novas: [string, string, string][] = [['usuarios', 'matricula', "TEXT DEFAULT ''"], ['orcamentos', 'ordem', 'BIGINT DEFAULT 0'], ['orcamentos', 'token', "TEXT DEFAULT ''"], ['orcamentos', 'fluxo', "TEXT DEFAULT '{}'"], ['orcamentos', 'servico', "TEXT DEFAULT ''"], ['atividades', 'detalhe', "TEXT DEFAULT ''"], ['sessoes', 'visto', 'BIGINT DEFAULT 0'], ...['fase', 'sub', 'desde', 'token'].map((c): [string, string, string] => ['servicos', c, "TEXT DEFAULT ''"]), ['servicos', 'dados', "TEXT DEFAULT '{}'"]];
/** Ordem da cópia entre a Cloudflare e o servidor próprio. O número é quantas linhas vão por vez. */
export const copiaveis: Record<string, number> = { sequencias: 500, ajustes: 500, usuarios: 200, sessoes: 500, clientes: 200, orcamentos: 100, servicos: 200, cronograma: 500, bases: 50, registros: 500, notificacoes: 1000, lidas: 2000, aparelhos: 500, compromissos: 500, atividades: 1000, publicacoes: 100, pauta: 100, artes: 1000, imagens: 4, assinantes: 500, envios: 1000, visitas: 2000 };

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
    if ((await this.ajuste('esquema')) !== String(ESQUEMA)) { await this.porFases(); await this.gravarAjuste('esquema', String(ESQUEMA)); }
  }
  /** Uma vez: cada orçamento e cada contato passa a ter o seu serviço, na fase em que já estava. Nada é apagado. */
  private async porFases() {
    const antigas: Record<string, [Fase, string]> = { fila: ['pagamento', 'aguardando'], andamento: ['andamento', ''], cliente: ['andamento', ''], revisao: ['andamento', ''], entregue: ['finalizado', 'aguardando'], cancelado: ['cancelado', 'cancelado'] };
    for (const s of await this.todos<Servico & { etapa: string; tarefas: string }>("SELECT * FROM servicos WHERE coalesce(fase, '') = ''")) {
      const [fase, sub] = antigas[s.etapa] ?? antigas.andamento, ts = JSON.parse(s.tarefas || '[]') as { t: string; ok: boolean }[];
      await this.sql.exec('UPDATE servicos SET fase = ?, sub = ?, desde = ?, token = ?, dados = ? WHERE id = ?', fase, fase === 'andamento' ? 'Execução' : sub, s.entregue || hoje(), segredo(), JSON.stringify({ contato: { quando: s.criado, canal: '', nota: '' } }), s.id);
      let antes = '';
      for (const [n, x] of ts.entries()) { const i = id(); await this.sql.exec('INSERT INTO cronograma(id, servico, ordem, nome, dias, pct, depende) VALUES(?,?,?,?,1,?,?)', i, s.id, n, x.t, x.ok ? 100 : 0, antes ? JSON.stringify([{ id: antes, tipo: 'TI', folga: 0 }]) : '[]'); antes = i; }
      if (s.orcamento) await this.sql.exec('UPDATE orcamentos SET servico = ? WHERE id = ?', s.id, s.orcamento);
      if (ts.length) await this.recalcular(s.id, '', false);
    }
    const dosOrc: Record<string, [Fase, string]> = { rascunho: ['orcamento', 'gerado'], enviado: ['orcamento', 'enviado'], ajuste: ['orcamento', 'ajuste'], recusado: ['orcamento', 'recusado'], aceito: ['pagamento', 'aguardando'] };
    for (const o of await this.todos<Orcamento>("SELECT * FROM orcamentos WHERE coalesce(servico, '') = ''")) {
      const [fase, sub] = dosOrc[o.estado] ?? dosOrc.rascunho, i = await this.porServico({ cliente: o.cliente, titulo: JSON.parse(o.dados).titulo || 'Serviço', numero: o.numero, fase, sub, criado: o.criado, dados: { contato: { quando: o.criado, canal: '', nota: '' } } });
      if (o.estado === 'aceito') await this.sql.exec('UPDATE servicos SET orcamento = ? WHERE id = ?', o.id, i);
      await this.sql.exec('UPDATE orcamentos SET servico = ? WHERE id = ?', i, o.id);
    }
    for (const c of await this.todos<Cliente>('SELECT * FROM clientes')) {
      const f = JSON.parse(c.ficha), guardado = { pedido: f.mensagem || undefined, origem: f.origem || undefined, respostas: f.respostas, conta: f.conta, proposta: f.proposta };
      const seu = await this.um("SELECT id FROM servicos WHERE cliente = ? ORDER BY CASE WHEN fase IN ('cancelado', 'finalizado') THEN 1 ELSE 0 END, criado LIMIT 1", c.chave);
      if (seu) await this.mudarDados(seu.id, guardado);
      else if (f.etapa !== 'encerrado') await this.porServico({ id: c.chave.slice(-36), cliente: c.chave, titulo: `Solicitação de ${f.empresa || f.nome}`, fase: 'solicitado', sub: !f.etapa || f.etapa === 'novo' ? 'nao_iniciado' : 'iniciado', criado: String(f.quando).slice(0, 10), dados: { ...guardado, ...(!f.etapa || f.etapa === 'novo' ? {} : { contato: { quando: hoje(), canal: '', nota: f.notas ?? '' } }) } });
      if (/^\d{4}-\d\d-\d\d$/.test(f.dataProximo ?? '') && !['fechado', 'encerrado'].includes(f.etapa)) await this.gravarCompromisso({ data: f.dataProximo, hora: '', titulo: f.proximo || `Próximo passo com ${f.nome}`, nota: '', cliente: c.chave, feito: 0 });
    }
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
  async abrirSessao(resumo: string, email: string, vence: number) { await this.sql.exec('INSERT INTO sessoes(resumo, email, vence, visto) VALUES(?,?,?,?)', resumo, email, vence, Date.now()); }
  /** `voltou` é verdadeiro quando a pessoa reabre o portal depois de meia hora parada. */
  async lerSessao(resumo: string): Promise<{ email: string; voltou: boolean } | null> {
    const s = await this.um('SELECT email, visto FROM sessoes WHERE resumo = ? AND vence > ?', resumo, Date.now());
    if (!s) return null;
    const parado = Date.now() - (s.visto ?? 0), voltou = parado > 1_800_000;
    if (parado > 300_000) await this.sql.exec('UPDATE sessoes SET visto = ? WHERE resumo = ?', Date.now(), resumo);
    return { email: s.email, voltou };
  }
  async fecharSessao(resumo: string) { await this.sql.exec('DELETE FROM sessoes WHERE resumo = ?', resumo); await this.sql.exec('DELETE FROM aparelhos WHERE sessao = ?', resumo); }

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
  async fecharTudo(email: string) { await this.sql.exec('DELETE FROM sessoes WHERE email = ?', email); await this.sql.exec('DELETE FROM aparelhos WHERE email = ?', email); }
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
  async anotar(quem: string, tipo: string, ref: string, texto: string, detalhe = '') { await this.sql.exec('INSERT INTO atividades(quando, quem, tipo, ref, texto, detalhe) VALUES(?,?,?,?,?,?)', Date.now(), quem, tipo, ref, texto.slice(0, 400), detalhe.slice(0, 1500)); }
  /** Tudo o que aconteceu com um serviço, inclusive nos orçamentos dele. */
  async historicoDe(refs: string[], limite = 80) { return refs.length ? await this.todos<Atividade>(`SELECT a.quando, a.tipo, a.ref, a.texto, a.detalhe, coalesce(nullif(u.nome, ''), a.quem) quem FROM atividades a LEFT JOIN usuarios u ON u.email = a.quem WHERE a.ref IN (${refs.map(() => '?').join()}) ORDER BY a.quando DESC LIMIT ?`, ...refs, limite) : []; }
  /** Página de logs. Grupo: acesso ao portal ou atividades; o tipo refina as atividades. */
  async logs(f: { grupo: string; tipo: string; quem: string; de: number; ate: number; q: string }, limite: number, pular: number) {
    const onde = `(? = '' OR (? = 'acesso' AND a.tipo = 'acesso') OR (? = 'atividade' AND a.tipo <> 'acesso')) AND (? = '' OR a.tipo = ?) AND (? = '' OR a.quem = ?) AND a.quando >= ? AND a.quando < ? AND (? = '' OR lower(a.texto || ' ' || coalesce(a.detalhe, '')) LIKE ?)`, v = [f.grupo, f.grupo, f.grupo, f.tipo, f.tipo, f.quem, f.quem, f.de, f.ate, f.q, `%${f.q.toLowerCase()}%`];
    return { total: (await this.um(`SELECT count(*) n FROM atividades a WHERE ${onde}`, ...v)).n as number, linhas: await this.todos<Atividade>(`SELECT a.quando, a.tipo, a.ref, a.texto, coalesce(a.detalhe, '') detalhe, coalesce(nullif(u.nome, ''), a.quem) quem FROM atividades a LEFT JOIN usuarios u ON u.email = a.quem WHERE ${onde} ORDER BY a.quando DESC LIMIT ? OFFSET ?`, ...v, limite, pular) };
  }
  async historico(ref = '', tipo = '', limite = 60, de = '') { return await this.todos<Atividade>(`SELECT a.quando, a.tipo, a.ref, a.texto, coalesce(a.detalhe, '') detalhe, coalesce(nullif(u.nome, ''), a.quem) quem FROM atividades a LEFT JOIN usuarios u ON u.email = a.quem WHERE (? = '' OR a.ref = ?) AND (? = '' OR a.tipo = ?) AND (? = '' OR a.quem = ?) ORDER BY a.quando DESC LIMIT ?`, ref, ref, tipo, tipo, de, de, limite); }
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
  /** Contatos que chegaram pelo site: cada um abre uma solicitação. Quem já é conhecido pelo e-mail não ganha outra ficha. O id do contato é o do serviço, então repetir não duplica. */
  async receberClientes(l: [string, string][]) {
    for (const [chave, ficha] of l) {
      const f = JSON.parse(ficha), i = chave.slice(-36);
      if (await this.servico(i)) continue;
      const seu = f.email ? (await this.clientes()).find((c) => (JSON.parse(c.ficha).email ?? '').toLowerCase() === String(f.email).toLowerCase())?.chave : undefined;
      if (!seu && !(await this.cliente(chave))) await this.gravarCliente(chave, ficha);
      await this.porServico({ id: i, cliente: seu ?? chave, titulo: `Solicitação de ${f.empresa || f.nome}`, fase: 'solicitado', sub: 'nao_iniciado', criado: hoje(), dados: { pedido: f.mensagem, origem: 'Site' } });
      await this.avisar({ titulo: 'Nova solicitação', texto: `${f.nome}: ${String(f.mensagem ?? '').slice(0, 140)}`, link: `/portal/servicos?id=${i}`, chave: `novo:${i}` });
      await this.anotar('Site', 'servico', i, `Solicitação recebida de ${f.nome}`);
    }
  }
  /** Apaga a ficha e o que não passou de conversa. Serviço que já teve orçamento continua. */
  async apagarCliente(chave: string) {
    for (const s of await this.todos<Servico>("SELECT * FROM servicos WHERE cliente = ? AND NOT EXISTS(SELECT 1 FROM orcamentos o WHERE o.servico = servicos.id) AND fase IN ('solicitado', 'cancelado')", chave)) await this.apagarServico(s.id);
    await this.esquecer(chave); await this.sql.exec('DELETE FROM clientes WHERE chave = ?', chave);
  }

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
  async orcamentosDe(servico: string) { return await this.todos<Orcamento>("SELECT * FROM orcamentos WHERE servico = ? ORDER BY CASE WHEN estado = 'aceito' THEN 0 ELSE 1 END, criado DESC, ordem DESC", servico); }
  /** Criar ou mudar leva o serviço para "gerado" e refaz o cronograma macro, enquanto a execução não começou. */
  async gravarOrcamento(o: { cliente: string; servico: string; estado: string; dados: string; fluxo?: string }, i?: string, quem = '') {
    let novo = i ?? '';
    if (i) await this.sql.exec('UPDATE orcamentos SET cliente=?, estado=?, dados=?, alterado=?, fluxo=coalesce(?, fluxo) WHERE id=?', o.cliente, o.estado, o.dados, hoje(), o.fluxo ?? null, i);
    else {
      const { numero, ordem } = await this.proximoNumero(o.cliente); novo = id();
      await this.sql.exec('INSERT INTO orcamentos(id, numero, cliente, estado, dados, criado, alterado, ordem, token, fluxo, servico) VALUES(?,?,?,?,?,?,?,?,?,?,?)', novo, numero, o.cliente, o.estado, o.dados, hoje(), hoje(), ordem, segredo(), '{}', o.servico);
      // A ordem de serviço leva o número do primeiro orçamento.
      await this.sql.exec("UPDATE servicos SET numero = ? WHERE id = ? AND numero LIKE 'S-%'", numero, o.servico);
    }
    const s = await this.servico(o.servico), macro = JSON.parse(o.dados).macro as Macro | undefined;
    if (s && !depoisDe(s.fase, 'orcamento')) {
      if (macro) await this.montar(s.id, macro, quem);
      await this.sql.exec('UPDATE servicos SET titulo = ? WHERE id = ?', JSON.parse(o.dados).titulo || s.titulo, s.id);
      if (o.estado === 'rascunho') await this.ir(s.id, 'orcamento', 'gerado', quem);
    }
    return novo;
  }
  /** O estado do orçamento move o serviço sozinho: enviado, aberto pelo cliente, ajuste, recusa e aceite. */
  async mudarFluxo(i: string, estado: string, novo: Partial<Fluxo>, quem = 'Cliente') {
    const o = await this.orcamento(i);
    if (!o) return;
    const fluxo: Fluxo = { ...JSON.parse(o.fluxo), ...novo }, s = await this.servico(o.servico);
    await this.sql.exec('UPDATE orcamentos SET estado = ?, fluxo = ?, alterado = ? WHERE id = ?', estado, JSON.stringify(fluxo), hoje(), i);
    if (!s) return;
    const cedo = !depoisDe(s.fase, 'orcamento'), sub = estado === 'enviado' ? (fluxo.visto ? 'aguardando' : 'enviado') : estado === 'ajuste' ? 'ajuste' : estado === 'recusado' ? 'recusado' : '';
    if (estado === 'aceito') {
      if (cedo) { await this.sql.exec('UPDATE servicos SET orcamento = ? WHERE id = ?', i, s.id); await this.ir(s.id, 'pagamento', 'aguardando', quem); }
      // Adicional aceito no meio do projeto: as etapas dele entram no fim do cronograma.
      else if (s.orcamento !== i) { const m = JSON.parse(o.dados).macro as Macro | undefined; if (m) await this.montar(s.id, m, quem, true); }
    } else if (cedo && sub) await this.ir(s.id, 'orcamento', sub, quem);
  }
  /** Resposta do cliente. Vale uma vez, na revisão que ele leu. */
  async responderOrcamento(i: string, revisao: number, resposta: NonNullable<Fluxo['resposta']>, recusa = false): Promise<{ servico: string } | null> {
    const o = await this.orcamento(i);
    if (!o || o.estado !== 'enviado' || ((JSON.parse(o.fluxo) as Fluxo).revisao ?? 1) !== revisao) return null;
    await this.mudarFluxo(i, resposta.sim ? 'aceito' : recusa ? 'recusado' : 'ajuste', { resposta });
    return { servico: o.servico };
  }
  async apagarOrcamento(i: string, quem = '') {
    const o = await this.orcamento(i);
    if (!o) return;
    await this.sql.exec('DELETE FROM orcamentos WHERE id = ?', i); await this.sql.exec("UPDATE servicos SET orcamento = '' WHERE orcamento = ?", i);
    const s = await this.servico(o.servico);
    if (s?.fase === 'orcamento' && !(await this.orcamentosDe(s.id)).length) { await this.sql.exec('DELETE FROM cronograma WHERE servico = ?', s.id); await this.sql.exec("UPDATE servicos SET prazo = '' WHERE id = ?", s.id); await this.ir(s.id, 'solicitado', 'iniciado', quem); }
  }

  // Serviços e fases
  async servicos() { return await this.todos<Servico>("SELECT * FROM servicos ORDER BY CASE WHEN prazo = '' THEN 1 ELSE 0 END, prazo, criado, numero LIMIT 1000"); }
  async servico(i: string) { return i ? (((await this.um("SELECT * FROM servicos WHERE id = ?", i)) as Servico | undefined) ?? null) : null; }
  async servicoPorLink(token: string) { return token.length === 64 ? (((await this.um('SELECT * FROM servicos WHERE token = ?', token)) as Servico | undefined) ?? null) : null; }
  private async porServico(s: { id?: string; cliente: string; titulo: string; numero?: string; responsavel?: string; fase: Fase; sub: string; criado: string; dados: DadosServico }) {
    const livre = s.id && !(await this.servico(s.id)) ? s.id : id();
    await this.sql.exec('INSERT INTO servicos(id, numero, cliente, titulo, etapa, fase, sub, desde, criado, responsavel, token, dados) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)', livre, s.numero ?? `S-${String(await this.seguinte('solicitacao')).padStart(4, '0')}`, s.cliente, s.titulo.slice(0, 200), '', s.fase, s.sub, hoje(), s.criado, s.responsavel ?? '', segredo(), JSON.stringify(s.dados));
    return livre;
  }
  async abrirSolicitacao(p: { cliente: string; titulo: string; responsavel: string; dados: DadosServico }, quem: string) {
    const i = await this.porServico({ ...p, fase: 'solicitado', sub: 'nao_iniciado', criado: hoje() });
    await this.anotar(quem, 'servico', i, `Solicitação aberta: ${p.titulo}`);
    await this.avisar({ de: quem, titulo: 'Nova solicitação', texto: p.titulo, link: `/portal/servicos?id=${i}`, chave: `novo:${i}` });
    if (p.responsavel) await this.avisarPessoa(p.responsavel, quem, 'Você lidera um serviço', p.titulo, `/portal/servicos?id=${i}`);
    return i;
  }
  async mudarServico(i: string, p: Partial<Pick<Servico, 'titulo' | 'responsavel' | 'nota' | 'cliente'>>, quem = '') {
    const s = await this.servico(i);
    if (!s) return;
    for (const k of ['titulo', 'responsavel', 'nota', 'cliente'] as const) if (p[k] !== undefined && p[k] !== s[k]) await this.sql.exec(`UPDATE servicos SET ${k} = ? WHERE id = ?`, p[k], i);
    if (p.responsavel && p.responsavel !== s.responsavel) await this.avisarPessoa(p.responsavel, quem, 'Você lidera um serviço', `${s.numero}: ${p.titulo ?? s.titulo}`, `/portal/servicos?id=${i}`);
  }
  /** Muda só as partes que vieram. */
  async mudarDados(i: string, p: Partial<DadosServico>) {
    const s = await this.servico(i);
    if (s) await this.sql.exec('UPDATE servicos SET dados = ? WHERE id = ?', JSON.stringify({ ...JSON.parse(s.dados || '{}'), ...Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined)) }), i);
  }
  /** Primeiro contato feito: há um líder, e a solicitação passa a "iniciada". */
  async iniciar(i: string, responsavel: string, contato: NonNullable<DadosServico['contato']>, quem: string) {
    await this.mudarServico(i, { responsavel }, quem); await this.mudarDados(i, { contato });
    await this.anotar(quem, 'servico', i, `Primeiro contato${contato.canal ? ` por ${contato.canal}` : ''}`, contato.nota);
    if ((await this.servico(i))?.fase === 'solicitado') await this.ir(i, 'solicitado', 'iniciado', quem);
  }
  /** Mudança de fase. À mão, sempre com o motivo; sozinha, pelo que aconteceu no serviço. */
  async ir(i: string, fase: Fase, sub: string, quem: string, motivo = '') {
    const s = await this.servico(i);
    if (!s) return;
    if (fase === 'andamento') sub = (await this.projeto(i)).resumo?.etapa || 'Execução';
    if (s.fase === fase && s.sub === sub) return;
    const desde = relogioDe(s.fase, s.sub) === relogioDe(fase, sub) && s.fase !== 'cancelado' ? s.desde : hoje();
    await this.sql.exec('UPDATE servicos SET fase = ?, sub = ?, desde = ?, entregue = ? WHERE id = ?', fase, sub, desde, fase === 'finalizado' ? s.entregue || hoje() : '', i);
    await this.anotar(quem || 'Portal', 'servico', i, `${motivo ? 'Fase mudada à mão' : 'Fase'}: ${situacao(s)} para ${situacao({ fase, sub })}`, motivo && `Motivo: ${motivo}`);
    // Na execução, só a troca de fase avisa a todos; cada etapa do cronograma não.
    if (s.fase !== fase || fase === 'orcamento' || fase === 'finalizado') await this.avisar({ de: quem, titulo: situacao({ fase, sub }), texto: `${s.numero}: ${s.titulo}`, link: `/portal/servicos?id=${i}` });
    if (fase === 'andamento' || (fase === 'pagamento' && sub === 'recebido')) await this.liberar(i, quem);
  }
  async pagar(i: string, p: Omit<Pagamento, 'id'>) {
    const s = await this.servico(i);
    if (!s) return;
    const d = JSON.parse(s.dados) as DadosServico;
    await this.mudarDados(i, { pagamentos: [...(d.pagamentos ?? []), { ...p, id: id() }] });
    await this.anotar(p.quem, 'servico', i, `Pagamento registrado: ${p.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}, em ${p.data}`, [p.forma, p.nota].filter(Boolean).join('. '));
    if (s.fase === 'pagamento') await this.ir(i, 'pagamento', 'recebido', p.quem);
  }
  async tirarPagamento(i: string, pagamento: string, quem: string) {
    const s = await this.servico(i), l = s ? ((JSON.parse(s.dados) as DadosServico).pagamentos ?? []) : [];
    if (!s || !l.some((x) => x.id === pagamento)) return;
    await this.mudarDados(i, { pagamentos: l.filter((x) => x.id !== pagamento) }); await this.anotar(quem, 'servico', i, 'Registro de pagamento apagado');
    if (s.fase === 'pagamento' && l.length === 1) await this.ir(i, 'pagamento', 'aguardando', quem);
  }
  async entregar(i: string, para: string, quem: string) { await this.mudarDados(i, { entrega: { quando: new Date().toISOString(), para } }); await this.anotar(quem, 'servico', i, `Entrega avisada${para ? ` em ${para}` : ''}`); await this.ir(i, 'finalizado', 'aguardando', quem); }
  /** Avaliação do cliente, uma vez só. */
  async avaliar(i: string, f: NonNullable<DadosServico['feedback']>, quem = 'Cliente') {
    const s = await this.servico(i);
    if (!s || s.fase !== 'finalizado' || (JSON.parse(s.dados) as DadosServico).feedback) return false;
    await this.mudarDados(i, { feedback: f }); await this.anotar(quem, 'servico', i, `Avaliação de ${f.nome}: nota ${f.nota}`, f.texto);
    await this.ir(i, 'finalizado', 'respondido', quem);
    return true;
  }
  async apagarServico(i: string) {
    for (const t of ['cronograma', 'bases', 'registros']) await this.sql.exec(`DELETE FROM ${t} WHERE servico = ?`, i);
    await this.sql.exec("UPDATE orcamentos SET servico = '' WHERE servico = ?", i);
    await this.sql.exec('DELETE FROM notificacoes WHERE link LIKE ?', `%${i}%`);
    await this.esquecer(i); await this.sql.exec('DELETE FROM servicos WHERE id = ?', i);
  }

  // Cronograma
  private async linhas(servico: string) { return await this.todos<Linha>('SELECT * FROM cronograma WHERE servico = ? ORDER BY ordem', servico); }
  private montarProjeto(s: Servico, linhas: Linha[], bases: Base[]): Projeto {
    const cal = (JSON.parse(s.dados || '{}') as DadosServico).cal ?? 5, base = bases.find((b) => b.ativa), foto = base ? (JSON.parse(base.linhas) as Foto[]) : null;
    const l = calcular(linhas, cal, s.inicio || s.criado || hoje(), hoje());
    return { linhas: l, bases, base: foto, cal, resumo: resumir(l, cal, hoje(), foto) };
  }
  async projeto(servico: string): Promise<Projeto> {
    const s = await this.servico(servico);
    if (!s) return { linhas: [], resumo: null, bases: [], base: null, cal: 5 };
    return this.montarProjeto(s, await this.linhas(servico), await this.todos<Base>('SELECT * FROM bases WHERE servico = ? ORDER BY quando DESC', servico));
  }
  /** Resumo de todos os projetos vivos, para o quadro e os avisos. */
  async projetos(): Promise<Record<string, Resumo>> {
    const [ss, ls, bs] = [await this.servicos(), await this.todos<Linha>('SELECT * FROM cronograma ORDER BY ordem'), await this.todos<Base>('SELECT * FROM bases WHERE ativa = 1')], r: Record<string, Resumo> = {};
    const por = new Map<string, Linha[]>(); for (const l of ls) por.set(l.servico, [...(por.get(l.servico) ?? []), l]);
    for (const s of ss) { const l = por.get(s.id); if (l) { const x = this.montarProjeto(s, l, bs.filter((b) => b.servico === s.id)).resumo; if (x) r[s.id] = x; } }
    return r;
  }
  private async porLinha(l: Partial<Linha> & Pick<Linha, 'servico' | 'ordem' | 'nome' | 'dias'>) { const i = id(); await this.sql.exec('INSERT INTO cronograma(id, servico, pai, ordem, nome, dias, minimo, depende) VALUES(?,?,?,?,?,?,?,?)', i, l.servico, l.pai ?? '', l.ordem, l.nome.slice(0, 200), l.dias, l.minimo ?? '', l.depende ?? '[]'); return i; }
  /** Cronograma macro do orçamento. `soma` acrescenta em vez de trocar. */
  private async montar(servico: string, m: Macro, quem: string, soma = false) {
    let n = 0, antes = '', elo: Elo[] = [];
    if (soma) n = ((await this.um("SELECT coalesce(max(ordem), 0) n FROM cronograma WHERE servico = ? AND pai = ''", servico)).n as number) + 1;
    else { await this.sql.exec('DELETE FROM cronograma WHERE servico = ?', servico); await this.sql.exec('UPDATE servicos SET inicio = ? WHERE id = ?', m.inicio, servico); await this.mudarDados(servico, { cal: m.cal }); }
    for (const l of m.linhas) {
      elo = !antes ? [] : l.j ? [{ id: antes, tipo: 'II', folga: 0 }] : [{ id: antes, tipo: 'TI', folga: 0 }];
      antes = await this.porLinha({ servico, ordem: n++, nome: l.n, dias: l.d, minimo: soma && !elo.length ? (m.inicio > hoje() ? m.inicio : hoje()) : '', depende: JSON.stringify(elo) });
    }
    await this.recalcular(servico, quem);
  }
  /** Execução liberada: se a data de início já passou, o plano anda para hoje, e a linha de base nasce. */
  private async liberar(i: string, quem: string) {
    const s = (await this.servico(i))!, p = await this.projeto(i);
    if (!p.resumo || p.bases.length) return;
    if (p.resumo.inicio < hoje() && !p.linhas.some((l) => l.pct > 0 || l.real_inicio)) {
      const novo = proximoUtil(hoje(), p.cal), salto = diferenca(p.resumo.inicio, novo, p.cal);
      for (const l of p.linhas) if (l.minimo) await this.sql.exec('UPDATE cronograma SET minimo = ? WHERE id = ?', avancar(l.minimo, salto, p.cal), l.id);
      await this.sql.exec('UPDATE servicos SET inicio = ? WHERE id = ?', avancar(proximoUtil(s.inicio || s.criado, p.cal), salto, p.cal), i);
      await this.recalcular(i, quem);
    }
    await this.fotografar(i, 'Plano aprovado', quem);
  }
  private async fotografar(i: string, nome: string, quem: string) {
    const p = await this.projeto(i), fotos = p.linhas.filter((l) => !l.resumo).map((l): Foto => ({ id: l.id, nome: l.nome, inicio: l.inicio, fim: l.fim, dias: l.dias }));
    await this.sql.exec('UPDATE bases SET ativa = 0 WHERE servico = ?', i);
    await this.sql.exec('INSERT INTO bases VALUES(?,?,?,?,?,?,1)', id(), i, nome, new Date().toISOString(), quem, JSON.stringify(fotos));
    await this.anotar(quem || 'Portal', 'servico', i, `Linha de base criada: ${nome}`);
  }
  /** Refaz as datas e deixa a fase acompanhar o progresso. */
  private async recalcular(i: string, quem: string, mover = true) {
    const s = await this.servico(i), p = await this.projeto(i);
    if (!s) return;
    const antes = new Map((await this.linhas(i)).map((l) => [l.id, l]));
    for (const l of p.linhas) { const a = antes.get(l.id)!; if (a.inicio !== l.inicio || a.fim !== l.fim) await this.sql.exec('UPDATE cronograma SET inicio = ?, fim = ? WHERE id = ?', l.inicio, l.fim, l.id); }
    await this.sql.exec('UPDATE servicos SET prazo = ? WHERE id = ?', p.resumo?.fim ?? '', i);
    if (!mover || !p.resumo) return;
    const { pct } = p.resumo, comecou = p.linhas.some((l) => l.pct > 0);
    if (s.fase === 'andamento' || (s.fase === 'pagamento' && s.sub === 'recebido' && comecou) || (s.fase === 'finalizado' && s.sub === 'aguardando' && pct < 100 && !(JSON.parse(s.dados) as DadosServico).entrega)) await (pct >= 100 ? this.ir(i, 'finalizado', 'aguardando', quem) : this.ir(i, 'andamento', '', quem));
  }
  /** Toda edição do cronograma passa por aqui. Devolve o motivo quando não pode. */
  async mexer(servico: string, acao: string, d: Record<string, string>, quem: string): Promise<string> {
    const s = await this.servico(servico);
    if (!s) return 'Serviço não encontrado.';
    if (s.fase === 'cancelado') return 'Este serviço foi cancelado.';
    if (!depoisDe(s.fase, 'orcamento')) return 'Antes do aceite, o cronograma muda pelo orçamento.';
    const ls = await this.linhas(servico), l = ls.find((x) => x.id === d.id), notas: [string, string][] = [], nota = (t: string, detalhe = '') => { notas.push([t, detalhe]); }, irmas = (pai: string) => ls.filter((x) => x.pai === pai).sort((a, b) => a.ordem - b.ordem);
    const reordenar = async (lista: Linha[], pai: string) => { for (const [n, x] of lista.entries()) await this.sql.exec('UPDATE cronograma SET ordem = ?, pai = ? WHERE id = ?', n, pai, x.id); };
    const pai = (i: string) => ls.find((x) => x.id === i);
    if (!l && ['mudar', 'apagar', 'subir', 'descer', 'recuar', 'avancar'].includes(acao)) return 'Tarefa não encontrada.';
    if (acao === 'nova') {
      if (ls.length >= 400) return 'O cronograma vai até 400 linhas.';
      const casa = ls.some((x) => x.id === d.pai) ? d.pai : '', depois = irmas(casa).findIndex((x) => x.id === d.depois), dias = Math.min(999, Math.max(0, Math.round(Number(d.dias ?? 1)) || 0));
      if (!d.nome?.trim()) return 'Escreva o nome da tarefa.';
      const mae = pai(casa), novo = await this.porLinha({ servico, pai: casa, ordem: 0, nome: d.nome.trim(), dias, minimo: ehData(d.inicio ?? '') ? d.inicio : '' });
      // A tarefa que ganha a primeira filha vira etapa: o progresso dela passa a sair das filhas.
      if (mae && !irmas(casa).length) { await this.sql.exec("UPDATE cronograma SET depende = '[]', pct = 0, real_inicio = '', real_fim = '', minimo = ? WHERE id = ?", '', casa); await this.sql.exec('UPDATE cronograma SET depende = ?, minimo = ? WHERE id = ?', mae.depende, mae.minimo, novo); }
      const fila = irmas(casa); fila.splice(depois < 0 ? fila.length : depois + 1, 0, { id: novo } as Linha); await reordenar(fila, casa);
      await nota(`Tarefa incluída: ${d.nome.trim()}`);
    } else if (acao === 'apagar') {
      const some = [l!.id]; for (let n = 0; n < some.length; n++) some.push(...ls.filter((x) => x.pai === some[n]).map((x) => x.id));
      for (const x of some) await this.sql.exec('DELETE FROM cronograma WHERE id = ?', x);
      for (const x of ls) { const e = lerElos(x.depende), fica = e.filter((y) => !some.includes(y.id)); if (fica.length < e.length) await this.sql.exec('UPDATE cronograma SET depende = ? WHERE id = ?', JSON.stringify(fica), x.id); }
      await nota(`Tarefa apagada: ${l!.nome}`);
    } else if (acao === 'subir' || acao === 'descer') {
      const f = irmas(l!.pai), n = f.indexOf(l!), m = n + (acao === 'subir' ? -1 : 1);
      if (!f[m]) return ''; [f[n], f[m]] = [f[m], f[n]]; await reordenar(f, l!.pai);
    } else if (acao === 'recuar') {
      const f = irmas(l!.pai), antes = f[f.indexOf(l!) - 1];
      if (!antes) return 'Para virar subtarefa, ela precisa de uma tarefa acima no mesmo nível.';
      if (!ls.some((x) => x.pai === antes.id)) await this.sql.exec("UPDATE cronograma SET depende = '[]', pct = 0, real_inicio = '', real_fim = '', minimo = '' WHERE id = ?", antes.id);
      await reordenar([...irmas(antes.id), l!], antes.id); await reordenar(f.filter((x) => x !== l), l!.pai);
    } else if (acao === 'avancar') {
      const m = pai(l!.pai);
      if (!m) return 'Ela já está no primeiro nível.';
      const f = irmas(m.pai); f.splice(f.indexOf(m) + 1, 0, l!); await reordenar(f, m.pai);
    } else if (acao === 'mudar') {
      const folha = !ls.some((x) => x.pai === l!.id), atual = (await this.projeto(servico)).linhas.find((x) => x.id === l!.id)!, cal = (JSON.parse(s.dados) as DadosServico).cal ?? 5, novo: Partial<Linha> = {}, diz: string[] = [];
      const troca = <K extends keyof Linha>(k: K, v: Linha[K], rotulo: string, a: unknown = l![k], b: unknown = v) => { if (l![k] === v) return; novo[k] = v; if (rotulo) diz.push(`${rotulo}: ${a || 'vazio'} para ${b || 'vazio'}`); };
      if (d.nome !== undefined) { if (!d.nome.trim()) return 'Escreva o nome da tarefa.'; troca('nome', d.nome.trim().slice(0, 200), 'Nome'); }
      if (d.prioridade !== undefined && d.prioridade in prioridades) troca('prioridade', Number(d.prioridade), 'Prioridade', prioridades[l!.prioridade as 1], prioridades[Number(d.prioridade) as 1]);
      if (d.nota !== undefined) troca('nota', d.nota.slice(0, 4000), 'Anotação', '...', '...');
      if (d.responsavel !== undefined) { const u = d.responsavel ? await this.usuario(d.responsavel) : null, a = l!.responsavel ? await this.usuario(l!.responsavel) : null; troca('responsavel', u?.id ?? '', 'Responsável', a?.nome || a?.email, u?.nome || u?.email); }
      if (folha) {
        if (d.dias !== undefined) { const n = Math.round(Number(d.dias)); if (!(n >= 0 && n <= 999)) return 'A duração vai de 0 a 999 dias.'; if (n !== atual.dias) { troca('dias', n, 'Duração em dias'); if (l!.real_fim) novo.real_fim = avancar(atual.inicio, Math.max(1, n) - 1, cal); } }
        for (const k of ['real_inicio', 'real_fim'] as const) if (d[k] !== undefined) { if (d[k] && !ehData(d[k])) return 'Data inválida.'; troca(k, d[k], k === 'real_inicio' ? 'Início real' : 'Fim real'); }
        if (d.inicio !== undefined && d.inicio !== atual.inicio) { if (!ehData(d.inicio)) return 'Data de início inválida.'; const x = proximoUtil(d.inicio, cal); if (l!.real_inicio && d.real_inicio === undefined) troca('real_inicio', x, 'Início real', atual.inicio); else troca('minimo', x, 'Início', atual.inicio, x); }
        if (d.fim !== undefined && d.fim !== atual.fim) { const de = novo.real_inicio || novo.minimo || atual.inicio; if (!ehData(d.fim) || d.fim < de) return 'O fim não pode ser antes do início.'; if (l!.real_fim && d.real_fim === undefined) troca('real_fim', d.fim, 'Fim real', atual.fim); troca('dias', Math.max(1, contarUteis(de, d.fim, cal)), 'Fim', atual.fim, d.fim); }
        if (d.depende !== undefined) {
          const e = lerElos(d.depende).filter((x) => x && x.id !== l!.id && ls.some((y) => y.id === x.id) && Object.hasOwn(elos, x.tipo)).slice(0, 20).map((x) => ({ id: x.id, tipo: x.tipo, folga: Math.max(-99, Math.min(99, Math.round(Number(x.folga)) || 0)) }));
          troca('depende', JSON.stringify(e), 'Depende de', lerElos(l!.depende).map((x) => pai(x.id)?.nome).join(', '), e.map((x) => pai(x.id)?.nome).join(', '));
        }
        if (d.pct !== undefined) {
          const n = Math.round(Number(d.pct));
          if (!(n >= 0 && n <= 100)) return 'O progresso vai de 0 a 100.';
          if (n !== l!.pct) {
            if (s.fase === 'pagamento' && s.sub !== 'recebido') return 'O progresso abre depois que o pagamento for registrado.';
            troca('pct', n, 'Progresso', `${l!.pct}%`, `${n}%`);
            if (n && !l!.real_inicio && novo.real_inicio === undefined) novo.real_inicio = atual.inicio < hoje() ? atual.inicio : hoje();
            if (!n && novo.real_inicio === undefined) novo.real_inicio = '';
            if (novo.real_fim === undefined || !d.real_fim) novo.real_fim = n === 100 ? hoje() : '';
          }
        }
        const de = novo.real_inicio ?? l!.real_inicio, ate = novo.real_fim ?? l!.real_fim;
        if (de && ate && ate < de) return 'O fim real não pode ser antes do início real.';
      }
      const nomes = Object.keys(novo) as (keyof Linha)[];
      if (!nomes.length) return '';
      await this.sql.exec(`UPDATE cronograma SET ${nomes.map((k) => `${k} = ?`).join()} WHERE id = ?`, ...nomes.map((k) => novo[k]), l!.id);
      try { await this.projeto(servico); } catch (e) { if (!(e instanceof Ciclo)) throw e; await this.sql.exec(`UPDATE cronograma SET ${nomes.map((k) => `${k} = ?`).join()} WHERE id = ?`, ...nomes.map((k) => l![k]), l!.id); return e.message; }
      if (novo.responsavel) await this.avisarPessoa(novo.responsavel, quem, 'Tarefa para você', `${novo.nome ?? l!.nome}, em ${s.titulo}`, `/portal/cronograma?id=${servico}`);
      if (diz.length) await nota(`Tarefa alterada: ${novo.nome ?? l!.nome}`, diz.join('\n'));
    } else if (acao === 'calendario') {
      if (!Object.hasOwn(calendarios, d.cal)) return 'Calendário inválido.';
      await this.mudarDados(servico, { cal: Number(d.cal) as Calendario }); await nota(`Dias de trabalho: ${calendarios[Number(d.cal) as Calendario]}`);
    } else if (acao === 'base') { if (!ls.length) return 'Inclua tarefas antes.'; if ((await this.todos('SELECT id FROM bases WHERE servico = ?', servico)).length >= 20) return 'Cada projeto guarda até 20 linhas de base.'; await this.fotografar(servico, (d.nome || '').trim().slice(0, 80) || `Linha de base de ${hoje()}`, quem); }
    else if (acao === 'usar-base' || acao === 'apagar-base') {
      const b = (await this.um('SELECT * FROM bases WHERE id = ? AND servico = ?', d.id, servico)) as Base | undefined;
      if (!b) return 'Linha de base não encontrada.';
      if (acao === 'usar-base') { await this.sql.exec('UPDATE bases SET ativa = CASE WHEN id = ? THEN 1 ELSE 0 END WHERE servico = ?', b.id, servico); await nota(`Linha de base em uso: ${b.nome}`); }
      else { if (b.ativa) return 'Escolha outra linha de base antes de apagar a que está em uso.'; await this.sql.exec('DELETE FROM bases WHERE id = ?', b.id); await nota(`Linha de base apagada: ${b.nome}`); }
    } else return 'Ação inválida.';
    try { await this.recalcular(servico, quem); } catch (e) {
      if (!(e instanceof Ciclo)) throw e;
      // Mover uma tarefa também pode fechar um círculo: volta tudo como estava.
      await this.sql.exec('DELETE FROM cronograma WHERE servico = ?', servico);
      for (const x of ls) { const c = Object.keys(x); await this.sql.exec(`INSERT INTO cronograma(${c.join()}) VALUES(${c.map(() => '?').join()})`, ...Object.values(x)); }
      return e.message;
    }
    for (const [t, detalhe] of notas) await this.anotar(quem, 'servico', servico, t, detalhe);
    return '';
  }

  // Diário, riscos, problemas e apontamentos
  async registros(servico: string) { return await this.todos<Registro>('SELECT * FROM registros WHERE servico = ? ORDER BY data DESC, quando DESC LIMIT 1000', servico); }
  async registro(i: string) { return ((await this.um('SELECT * FROM registros WHERE id = ?', i)) as Registro | undefined) ?? null; }
  async gravarRegistro(r: Omit<Registro, 'id' | 'quem' | 'quando'>, quem: string, i?: string) {
    const antes = i ? await this.registro(i) : null, v = [r.data, r.titulo, r.texto, r.estado, r.responsavel, r.prazo, r.dados], novo = antes?.id ?? id(), nome = { diario: 'Diário', risco: 'Risco', problema: 'Problema', apontamento: 'Apontamento' }[r.tipo];
    if (antes) await this.sql.exec('UPDATE registros SET data=?, titulo=?, texto=?, estado=?, responsavel=?, prazo=?, dados=? WHERE id=?', ...v, novo);
    else await this.sql.exec('INSERT INTO registros(data, titulo, texto, estado, responsavel, prazo, dados, id, servico, tipo, quem, quando) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)', ...v, novo, r.servico, r.tipo, quem, Date.now());
    await this.anotar(quem, 'servico', r.servico, `${nome} ${antes ? 'alterado' : 'incluído'}: ${r.titulo || r.texto.slice(0, 80)}`, antes && antes.estado !== r.estado ? `Situação: ${antes.estado} para ${r.estado}` : '');
    if (r.responsavel && r.responsavel !== antes?.responsavel) await this.avisarPessoa(r.responsavel, quem, `${nome} para você`, r.titulo, `/portal/cronograma?id=${r.servico}&ver=${r.tipo}`);
    return novo;
  }
  async apagarRegistro(i: string, quem: string) { const r = await this.registro(i); if (r) { await this.sql.exec('DELETE FROM registros WHERE id = ?', i); await this.anotar(quem, 'servico', r.servico, `Registro apagado: ${r.titulo || r.texto.slice(0, 80)}`); } }

  // Notificações
  /** Sem `para`, vale para todos do nível pedido em diante. A mesma `chave` avisa uma vez só. Quem fez a ação não é avisado. */
  private async avisar(a: { para?: string; nivel?: number; de?: string; titulo: string; texto: string; link: string; chave?: string }) {
    const i = id();
    await this.sql.exec('INSERT INTO notificacoes(id, quando, para, nivel, de, titulo, texto, link, chave) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING', i, Date.now(), a.para ?? '', a.nivel ?? 1, a.de ?? '', a.titulo.slice(0, 120), a.texto.slice(0, 240), a.link, a.chave ?? i);
  }
  private async avisarPessoa(usuario: string, de: string, titulo: string, texto: string, link: string, chave?: string) { const u = await this.usuario(usuario); if (u && u.email !== de) await this.avisar({ para: u.email, de, titulo, texto, link, chave }); }
  private MEUS = "FROM notificacoes n JOIN usuarios u ON u.email = ? LEFT JOIN lidas l ON l.notificacao = n.id AND l.email = u.email WHERE (n.para = u.email OR (n.para = '' AND n.nivel <= u.nivel AND n.quando >= ?)) AND n.de <> u.email";
  /** Quem chegou depois não recebe os avisos gerais antigos. */
  private async chegada(email: string) { const u = await this.usuario(email); return u ? Date.parse(`${u.criado}T03:00:00Z`) || 0 : Date.now(); }
  async avisosDe(email: string, limite = 60) { return await this.todos<Aviso>(`SELECT n.id, n.quando, n.para, n.nivel, n.titulo, n.texto, n.link, CASE WHEN l.email IS NULL THEN 0 ELSE 1 END lida ${this.MEUS} ORDER BY n.quando DESC LIMIT ?`, email, await this.chegada(email), limite); }
  async naoLidas(email: string): Promise<number> { return (await this.um(`SELECT count(*) n ${this.MEUS} AND l.email IS NULL`, email, await this.chegada(email))).n; }
  async lerAvisos(email: string, i = '') { for (const a of await this.todos<{ id: string }>(`SELECT n.id ${this.MEUS} AND l.email IS NULL AND (? = '' OR n.id = ? OR n.link = ?)`, email, await this.chegada(email), i, i, i)) await this.sql.exec('INSERT INTO lidas VALUES(?,?) ON CONFLICT DO NOTHING', a.id, email); }
  async guardarAparelho(a: { endpoint: string; email: string; sessao: string; p256dh: string; auth: string }) { await this.sql.exec('INSERT INTO aparelhos(endpoint, email, sessao, p256dh, auth, criado) VALUES(?,?,?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET email = excluded.email, sessao = excluded.sessao, p256dh = excluded.p256dh, auth = excluded.auth', a.endpoint, a.email, a.sessao, a.p256dh, a.auth, hoje()); }
  async tirarAparelho(endpoint: string) { await this.sql.exec('DELETE FROM aparelhos WHERE endpoint = ?', endpoint); }
  async aparelhosDe(email: string) { return await this.todos<{ endpoint: string; p256dh: string; auth: string }>('SELECT endpoint, p256dh, auth FROM aparelhos WHERE email = ?', email); }
  /** O que falta mandar aos celulares, já marcado como mandado: um aviso nunca chega duas vezes. */
  async porEmpurrar() {
    const l = await this.todos<{ id: string; para: string; nivel: number; de: string; titulo: string; texto: string; link: string }>('SELECT * FROM notificacoes WHERE enviada = 0 AND quando > ? ORDER BY quando LIMIT 20', Date.now() - 6 * 3_600_000);
    if (!l.length) return [];
    const ap = await this.todos<{ endpoint: string; email: string; p256dh: string; auth: string; nivel: number }>("SELECT a.*, u.nivel FROM aparelhos a JOIN usuarios u ON u.email = a.email WHERE u.estado = 'ativo'"), saida = [], conta = new Map<string, number>();
    for (const a of ap) if (!conta.has(a.email)) conta.set(a.email, await this.naoLidas(a.email));
    for (const n of l) { await this.sql.exec('UPDATE notificacoes SET enviada = 1 WHERE id = ?', n.id); for (const a of ap) if (a.email !== n.de && (n.para ? n.para === a.email : n.nivel <= a.nivel)) saida.push({ id: n.id, titulo: n.titulo, texto: n.texto, link: n.link, endpoint: a.endpoint, p256dh: a.p256dh, auth: a.auth, numero: conta.get(a.email)! }); }
    return saida;
  }
  async regras(): Promise<Regras> {
    const t = await this.ajuste('regras'), v = await this.ajuste('prazos');
    if (t) return JSON.parse(t);
    // Cores escolhidas antes das fases continuam valendo.
    return v ? { ...regrasPadrao, cores: { ...regrasPadrao.cores, ...JSON.parse(v).cores } } : regrasPadrao;
  }
  /** Avisa uma vez a cada mudança de cor, e quando uma tarefa vence ou atrasa. */
  async vigiar() {
    const r = await this.regras(), ps = await this.projetos(), h = hoje(), vivos = (await this.servicos()).filter(aberto);
    for (const s of vivos) {
      const p = ps[s.id] ?? null, f = faixaDe(s, r, p, h);
      if (f !== 'atencao' && f !== 'urgente' && f !== 'atrasado') continue;
      const lider = s.responsavel ? await this.usuario(s.responsavel) : null, prazo = prazoDe(s, r, p);
      const atraso = p && ['andamento', 'pagamento'].includes(s.fase) && p.plano > p.pct ? ` Feito ${p.pct}%, planejado ${p.plano}%.` : '';
      await this.avisar({ para: lider?.email, titulo: `${contagem(prazo, h)}: ${situacao(s)}`, texto: `${s.numero}: ${s.titulo}.${atraso}`, link: `/portal/servicos?id=${s.id}`, chave: `prazo:${s.id}:${relogioDe(s.fase, s.sub)}:${s.desde}:${f}` });
    }
    const vivas = new Map(vivos.filter((s) => s.fase === 'andamento' || (s.fase === 'pagamento' && s.sub === 'recebido')).map((s) => [s.id, s]));
    for (const l of await this.todos<Linha>("SELECT * FROM cronograma c WHERE responsavel <> '' AND pct < 100 AND fim <> '' AND fim <= ? AND NOT EXISTS(SELECT 1 FROM cronograma f WHERE f.pai = c.id)", h)) {
      const s = vivas.get(l.servico);
      if (s) await this.avisarPessoa(l.responsavel, '', l.fim === h ? 'Tarefa vence hoje' : 'Tarefa atrasada', `${l.nome}, em ${s.titulo}`, `/portal/cronograma?id=${l.servico}`, `tarefa:${l.id}:${l.fim}:${l.fim === h ? 'hoje' : 'atraso'}`);
    }
    for (const x of await this.todos<Registro>("SELECT * FROM registros WHERE responsavel <> '' AND prazo <> '' AND prazo <= ? AND estado NOT IN ('resolvido', 'encerrado')", h)) if (vivas.has(x.servico)) await this.avisarPessoa(x.responsavel, '', x.prazo === h ? 'Vence hoje' : 'Em atraso', x.titulo, `/portal/cronograma?id=${x.servico}&ver=${x.tipo}`, `registro:${x.id}:${x.prazo}:${x.prazo === h ? 'hoje' : 'atraso'}`);
    for (const c of await this.todos<Compromisso>('SELECT * FROM compromissos WHERE feito = 0 AND data = ?', h)) await this.avisar({ titulo: `Hoje${c.hora ? `, ${c.hora}` : ''}`, texto: c.titulo, link: `/portal/agenda?id=${c.id}`, chave: `agenda:${c.id}:${c.data}:${c.hora}` });
  }

  async resumo() {
    const n = async (c: string, ...v: any[]) => (await this.um(c, ...v)).n as number;
    return {
      pessoas: await n('SELECT count(DISTINCT visitante) n FROM visitas WHERE dia >= ?', hoje(6)),
      ativos: await n("SELECT count(*) n FROM assinantes WHERE estado = 'ativo'"),
      enviados: await n("SELECT count(*) n FROM orcamentos WHERE estado = 'enviado'"),
      revisar: await n("SELECT count(*) n FROM pauta WHERE estado IN ('rascunho', 'falhou') OR (estado = 'aprovada' AND erro <> '')"),
      hoje: await n('SELECT count(*) n FROM compromissos WHERE feito = 0 AND data <= ?', hoje()),
      responder: await n("SELECT count(*) n FROM orcamentos WHERE estado = 'ajuste'"),
    };
  }
  /** Prazos da página de privacidade: visitas por 13 meses, pedido sem confirmação por 7 dias. */
  async limpar() {
    // Sem serviço contratado, a ficha some em 24 meses. Com serviço, some só o que veio pelo formulário.
    const velho = new Date(Date.now() - 730 * DIA).toISOString(), CONTRATOU = "(SELECT cliente FROM servicos WHERE fase IN ('pagamento', 'andamento', 'finalizado') UNION SELECT cliente FROM orcamentos WHERE estado = 'aceito')";
    for (const c of await this.todos<{ chave: string }>(`SELECT chave FROM clientes WHERE quando < ? AND chave NOT IN ${CONTRATOU}`, velho)) { for (const s of await this.todos<Servico>('SELECT * FROM servicos WHERE cliente = ?', c.chave)) await this.apagarServico(s.id); await this.esquecer(c.chave); await this.sql.exec('DELETE FROM clientes WHERE chave = ?', c.chave); }
    for (const c of await this.todos<Cliente>(`SELECT * FROM clientes WHERE quando < ? AND ficha NOT LIKE '%"mensagem":""%'`, velho)) await this.sql.exec('UPDATE clientes SET ficha = ? WHERE chave = ?', JSON.stringify({ ...JSON.parse(c.ficha), mensagem: '' }), c.chave);
    for (const s of await this.todos<Servico>("SELECT * FROM servicos WHERE criado < ? AND dados LIKE '%\"pedido\"%'", velho.slice(0, 10))) { const { pedido: _, ...resto } = JSON.parse(s.dados); await this.sql.exec('UPDATE servicos SET dados = ? WHERE id = ?', JSON.stringify(resto), s.id); }
    await this.sql.exec('DELETE FROM notificacoes WHERE quando < ?', Date.now() - 90 * DIA);
    await this.sql.exec('DELETE FROM lidas WHERE notificacao NOT IN (SELECT id FROM notificacoes)');
    await this.sql.exec('DELETE FROM aparelhos WHERE sessao NOT IN (SELECT resumo FROM sessoes)');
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
