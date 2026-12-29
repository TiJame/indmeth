import { empurrar } from './avisos.ts';
import { levar } from './clientes.ts';
import { confirmacao, avisoEquipe, type Mensagem } from './emails.ts';

export interface Ambiente {
  ASSETS: Fetcher;
  CONTATOS: KVNamespace;
  LIMITE: RateLimit;
  SITE: string;
  TURNSTILE_SECRET?: string;
  RESEND_API_KEY?: string;
  PORTAL_EMAILS?: string;
  ANTHROPIC_API_KEY?: string;
  LINKEDIN_CLIENT_ID?: string;
  LINKEDIN_CLIENT_SECRET?: string;
  UNSPLASH_ACCESS_KEY?: string;
  PIXABAY_API_KEY?: string;
  PEXELS_API_KEY?: string;
  AI?: Ai;
  /** Espera entre e-mails, em ms. Só os testes mudam. */
  PAUSA?: number;
  /** Segue depois da resposta. Existe dentro de um pedido do portal. */
  depois?: (p: Promise<unknown>) => void;
  LIMITE_SITE: RateLimit;
  /** Banco no servidor próprio: endereço e senha. Só valem depois da mudança feita em Ajustes. */
  BANCO_URL?: string;
  BANCO_SENHA?: string;
  DADOS: { idFromName(nome: string): DurableObjectId; get(id: DurableObjectId, o?: { locationHint?: 'sam' }): { chamar(metodo: string, args: unknown[]): Promise<any>; situacao(): Promise<{ lugar: 'nuvem' | 'servidor'; ligado: boolean; nuvem: number; servidor: number | string | null }>; mudar(para: 'nuvem' | 'servidor'): Promise<void>; apagarCopia(): Promise<void> } };
}
export interface Contato { id: string; quando: string; nome: string; email: string; mensagem: string; idioma: 'pt' | 'en' }
interface Pendente extends Contato { equipe?: true; visitante?: true }

/** 24 meses. O próprio armazenamento apaga o contato no prazo. */
export const PRAZO = 730 * 24 * 3600;
const TAMANHO = 20_000;

export const responder = (status: number, erro?: string) =>
  Response.json(erro ? { erro } : { ok: true }, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });

export const limpar = (v: unknown, linhas = false) =>
  typeof v === 'string' ? v.replace(linhas ? /[\u0000-\u0009\u000b-\u001f\u007f]/g : /[\u0000-\u001f\u007f]/g, ' ').trim() : '';

export const ehEmail = (e: string) => e.length <= 200 && /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]{2,}$/.test(e);

/** Devolve null quando algum campo não serve. */
export const validar = (d: Record<string, unknown>) => {
  const nome = limpar(d.nome);
  const email = limpar(d.email);
  const mensagem = limpar(typeof d.mensagem === 'string' ? d.mensagem.replace(/\r\n?/g, '\n') : '', true);
  const certo = nome && nome.length <= 100 && ehEmail(email) && mensagem && mensagem.length <= 3000;
  return certo ? { nome, email, mensagem, idioma: d.idioma === 'en' ? ('en' as const) : ('pt' as const) } : null;
};

const humano = async (env: Ambiente, token: string, ip: string) => {
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: token, remoteip: ip || undefined }),
  });
  const j = (await r.json()) as { success?: boolean };
  return j.success === true;
};

export const receber = async (pedido: Request, env: Ambiente, depois: (p: Promise<unknown>) => void) => {
  if (pedido.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  if (pedido.headers.get('Origin') !== new URL(pedido.url).origin) return responder(403, 'origem');
  if (!env.TURNSTILE_SECRET) return responder(503, 'desligado');

  const ip = pedido.headers.get('CF-Connecting-IP') ?? '';
  if (!(await env.LIMITE.limit({ key: ip || 'sem-ip' })).success) return responder(429, 'limite');

  const corpo = await pedido.text();
  if (corpo.length > TAMANHO) return responder(413, 'tamanho');
  let dados: Record<string, unknown>;
  try {
    const lido: unknown = JSON.parse(corpo);
    if (!lido || typeof lido !== 'object') throw 0;
    dados = lido as Record<string, unknown>;
  } catch {
    return responder(400, 'dados');
  }
  // Campo invisível: só robô preenche. Responde como se tivesse dado certo.
  if (limpar(dados.empresa_site)) return responder(200);
  const campos = validar(dados);
  if (!campos) return responder(400, 'dados');

  const token = typeof dados.token === 'string' ? dados.token : '';
  try {
    if (!token || token.length > 2048 || !(await humano(env, token, ip))) return responder(403, 'robo');
  } catch {
    return responder(503, 'robo');
  }

  const contato: Contato = { id: crypto.randomUUID(), quando: new Date().toISOString(), ...campos };
  try {
    // Guarda antes de enviar: falha no e-mail não perde o contato.
    await env.CONTATOS.put(`contato:${contato.quando}:${contato.id}`, JSON.stringify(contato), { expirationTtl: PRAZO });
    await env.CONTATOS.put(`fila:${contato.id}`, JSON.stringify(contato), { expirationTtl: PRAZO });
  } catch (e) {
    console.error('não guardou o contato', String(e));
    return responder(503, 'guardar');
  }
  // Passa para o banco. Se ele estiver fora, o contato espera aqui e a rotina leva depois.
  depois(Promise.all([enviar(env, contato), levar(env, [[`contato:${contato.quando}:${contato.id}`, JSON.stringify(contato)]]).then(() => empurrar(env)).catch((e) => console.error('contato na espera', String(e)))]));
  return responder(200);
};

const postar = (env: Ambiente, chave: string, m: Mensagem) => fetch('https://api.resend.com/emails', {
  method: 'POST',
  headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'User-Agent': 'indmeth-site/1.0', 'Idempotency-Key': chave },
  body: JSON.stringify(m),
});
/** true quando não há mais o que tentar: enviado, ou recusado de forma definitiva. */
export const mandar = async (env: Ambiente, chave: string, m: Mensagem) => {
  const r = await postar(env, chave, m);
  if (r.ok) return true;
  console.error('Resend recusou', chave, r.status, (await r.text()).slice(0, 300));
  return r.status === 400 || r.status === 422;
};
/** true só quando o e-mail saiu de verdade: para o que alguém está esperando na tela. */
export const entregar = async (env: Ambiente, chave: string, m: Mensagem) => !!env.RESEND_API_KEY && postar(env, chave, m).then((r) => r.ok, () => false);

export const enviar = async (env: Ambiente, c: Pendente) => {
  if (!env.RESEND_API_KEY) return;
  const antes = `${!!c.equipe}${!!c.visitante}`;
  try {
    if (!c.equipe && (await mandar(env, `equipe-${c.id}`, avisoEquipe(c, env.SITE)))) c.equipe = true;
    if (!c.visitante && (await mandar(env, `visitante-${c.id}`, confirmacao(c, env.SITE)))) c.visitante = true;
  } catch (e) {
    console.error('sem resposta do Resend', c.id, String(e));
  }
  if (c.equipe && c.visitante) await env.CONTATOS.delete(`fila:${c.id}`);
  else if (`${!!c.equipe}${!!c.visitante}` !== antes) await env.CONTATOS.put(`fila:${c.id}`, JSON.stringify(c), { expirationTtl: PRAZO });
};

export const enviarFila = async (env: Ambiente) => {
  if (!env.RESEND_API_KEY) return;
  const { keys } = await env.CONTATOS.list({ prefix: 'fila:', limit: 20 });
  for (const { name } of keys) {
    const c = await env.CONTATOS.get<Pendente>(name, 'json');
    if (c) await enviar(env, c);
  }
};
