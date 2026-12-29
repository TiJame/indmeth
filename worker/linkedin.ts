// Página da empresa no LinkedIn: ligação por OAuth e publicação. A chave de acesso fica cifrada no banco.
import { dados, type Dados, type Post } from './banco.ts';
import type { Ambiente } from './contato.ts';
import { erro, ir, type Quem } from './tela.ts';

const VERSAO = '202611';
const API = 'https://api.linkedin.com/rest';
const ESCOPOS = 'w_organization_social r_organization_social rw_organization_admin';
export interface Pagina { id: string; nome: string }
interface Ligacao { acesso: string; vence: number; renova?: string; renovaAte?: number; pagina: Pagina; paginas: Pagina[] }

export const linkedinPronto = (env: Ambiente) => !!(env.LINKEDIN_CLIENT_ID && env.LINKEDIN_CLIENT_SECRET);
const voltaPara = (env: Ambiente) => `${env.SITE.replace('://', '://portal.')}/portal/linkedin/volta`;

const chave = async (env: Ambiente) => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`indmeth|${env.LINKEDIN_CLIENT_SECRET}`)), 'AES-GCM', false, ['encrypt', 'decrypt']);
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const de64 = (t: string) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
const guardar = async (env: Ambiente, d: Dados, l: Ligacao) => {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await chave(env), new TextEncoder().encode(JSON.stringify(l))));
  await d.gravarAjuste('linkedin', `${b64(iv)}.${b64(c)}`);
};
export const lerLigacao = async (env: Ambiente, d: Dados): Promise<Ligacao | null> => {
  const t = await d.ajuste('linkedin');
  if (!t || !linkedinPronto(env)) return null;
  try {
    const [iv, c] = t.split('.').map(de64);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await chave(env), c)));
  } catch { return null; }
};

const token = async (env: Ambiente, campos: Record<string, string>) => {
  const r = await fetch('https://www.linkedin.com/oauth/v2/accessToken', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ ...campos, client_id: env.LINKEDIN_CLIENT_ID!, client_secret: env.LINKEDIN_CLIENT_SECRET! }).toString() });
  const j = (await r.json().catch(() => ({}))) as Record<string, any>;
  if (!r.ok || !j.access_token) throw new Error(`O LinkedIn não liberou o acesso (${j.error_description ?? r.status}).`);
  const agora = Date.now();
  return { acesso: j.access_token as string, vence: agora + Number(j.expires_in ?? 0) * 1000, renova: j.refresh_token as string | undefined, renovaAte: j.refresh_token_expires_in ? agora + Number(j.refresh_token_expires_in) * 1000 : undefined };
};
const cabeca = (acesso: string) => ({ Authorization: `Bearer ${acesso}`, 'Linkedin-Version': VERSAO, 'X-Restli-Protocol-Version': '2.0.0', 'Content-Type': 'application/json' });
const falha = async (r: Response, oQue: string) => {
  const j = (await r.json().catch(() => ({}))) as { message?: string };
  return new Error(r.status === 401 ? 'A ligação com o LinkedIn venceu. Conecte de novo em Ajustes.' : r.status === 403 ? 'O LinkedIn recusou: falta permissão do aplicativo ou da pessoa na página.' : r.status === 429 ? 'O LinkedIn atingiu o limite de hoje. Tente amanhã.' : `${oQue} (${r.status}${j.message ? `: ${j.message.slice(0, 160)}` : ''}).`);
};

export const conectar = async (env: Ambiente) => {
  if (!linkedinPronto(env)) return erro(503, 'Faltam as chaves do aplicativo do LinkedIn na Cloudflare.');
  const estado = `${crypto.randomUUID()}.${Date.now()}`;
  await dados(env).gravarAjuste('linkedin_estado', estado);
  const u = new URL('https://www.linkedin.com/oauth/v2/authorization');
  for (const [k, v] of Object.entries({ response_type: 'code', client_id: env.LINKEDIN_CLIENT_ID!, redirect_uri: voltaPara(env), state: estado, scope: ESCOPOS })) u.searchParams.set(k, v);
  return ir(u.href.replaceAll('+', '%20'));
};

export const voltar = async (busca: URLSearchParams, env: Ambiente, quem: Quem) => {
  const d = dados(env), esperado = await d.ajuste('linkedin_estado');
  await d.gravarAjuste('linkedin_estado', '');
  if (!esperado || busca.get('state') !== esperado || Number(esperado.split('.')[1]) < Date.now() - 900_000) return ir('/portal/ajustes?linkedin=vencido');
  const codigo = busca.get('code');
  if (!codigo) return ir('/portal/ajustes?linkedin=recusado');
  try {
    const t = await token(env, { grant_type: 'authorization_code', code: codigo, redirect_uri: voltaPara(env) });
    const r = await fetch(`${API}/organizationAcls?q=roleAssignee&role=ADMINISTRATOR&state=APPROVED&count=50&start=0`, { headers: cabeca(t.acesso) });
    if (!r.ok) throw await falha(r, 'Não consegui ler as páginas');
    const ids = [...new Set((((await r.json()) as any).elements ?? []).map((e: any) => String(e.organization ?? '').split(':').pop()).filter((x: string) => /^\d+$/.test(x)))] as string[];
    if (!ids.length) return ir('/portal/ajustes?linkedin=sempagina');
    const paginas = await Promise.all(ids.slice(0, 20).map(async (id): Promise<Pagina> => {
      const o = await fetch(`${API}/organizations/${id}`, { headers: cabeca(t.acesso) }).then((x) => (x.ok ? x.json() : {})).catch(() => ({})) as { localizedName?: string };
      return { id, nome: o.localizedName ?? `Página ${id}` };
    }));
    // Sem adivinhar: só escolhe sozinho quando há uma página ou uma chamada IndMeth.
    const escolhida = paginas.length === 1 ? paginas[0] : paginas.find((p) => /^indmeth$/i.test(p.nome.trim()));
    await guardar(env, d, { ...t, pagina: escolhida ?? { id: '', nome: '' }, paginas });
    await d.anotar(quem.email, 'ajuste', '', `LinkedIn conectado${escolhida ? `: ${escolhida.nome}` : ''}`);
    await d.agendar();
    return ir('/portal/ajustes?linkedin=ligado');
  } catch (e) { console.error('LinkedIn', String(e)); return ir('/portal/ajustes?linkedin=falhou'); }
};
export const escolherPagina = async (env: Ambiente, id: string) => {
  const d = dados(env), l = await lerLigacao(env, d), p = l?.paginas.find((x) => x.id === id);
  if (!l || !p) return false;
  await guardar(env, d, { ...l, pagina: p });
  return true;
};

/** Os sinais da linguagem do LinkedIn precisam de barra, ou o texto sai cortado. */
export const escapar = (t: string) => t.replace(/[\\|{}@[\]()<>#*_~]/g, (c) => `\\${c}`);
export const lerTags = (t: string) => [...new Set(t.split(/[\s,;#]+/).map((x) => x.normalize('NFC').replace(/[^\p{L}\p{N}]/gu, '')).filter(Boolean))].slice(0, 5);
export const comentario = (p: Pick<Post, 'texto_pt' | 'hashtags'>) => [escapar(p.texto_pt), lerTags(p.hashtags).map((x) => `{hashtag|\\#|${x}}`).join(' ')].filter(Boolean).join('\n\n');

export const enviarAoLinkedin = async (env: Ambiente, d: Dados, p: Post): Promise<{ urn: string; link: string }> => {
  let l = await lerLigacao(env, d);
  if (!l?.pagina.id) throw new Error('Conecte a página do LinkedIn em Ajustes.');
  if (l.vence < Date.now() + 86_400_000 && l.renova && (l.renovaAte ?? 0) > Date.now()) {
    const t = await token(env, { grant_type: 'refresh_token', refresh_token: l.renova });
    l = { ...l, ...t, renova: t.renova ?? l.renova, renovaAte: t.renovaAte ?? l.renovaAte };
    await guardar(env, d, l);
  }
  if (l.vence < Date.now()) throw new Error('A ligação com o LinkedIn venceu. Conecte de novo em Ajustes.');
  const dono = `urn:li:organization:${l.pagina.id}`, cab = cabeca(l.acesso);
  const lista = [p.imagem, ...(await d.artes(p.id)).filter((a) => a.ordem > 0 && a.ordem < 10).map((a) => a.imagem)].filter(Boolean);
  const imagens: { id: string; altText: string }[] = [];
  for (const [n, i] of lista.entries()) {
    const bytes = await d.imagem(i);
    if (!bytes) continue;
    const r = await fetch(`${API}/images?action=initializeUpload`, { method: 'POST', headers: cab, body: JSON.stringify({ initializeUploadRequest: { owner: dono } }) });
    if (!r.ok) throw await falha(r, 'O LinkedIn não aceitou a imagem');
    const { value } = (await r.json()) as { value: { uploadUrl: string; image: string } };
    const s = await fetch(value.uploadUrl, { method: 'PUT', headers: { Authorization: cab.Authorization }, body: bytes });
    if (!s.ok) throw await falha(s, 'A imagem não subiu para o LinkedIn');
    // Espera o LinkedIn terminar de preparar a imagem.
    for (let k = 0; k < 12; k++) {
      const e = await fetch(`${API}/images/${encodeURIComponent(value.image)}`, { headers: cab });
      const st = e.ok ? ((await e.json()) as { status?: string }).status : 'AVAILABLE';
      if (st === 'AVAILABLE') break;
      if (st === 'PROCESSING_FAILED') throw new Error('O LinkedIn não conseguiu preparar a imagem.');
      await new Promise((ok) => setTimeout(ok, env.PAUSA ?? 1500));
    }
    imagens.push({ id: value.image, altText: (n ? `${p.titulo_pt}, página ${n + 1}` : p.titulo_pt).slice(0, 120) });
  }
  const corpo = {
    author: dono, commentary: comentario(p), visibility: 'PUBLIC', distribution: { feedDistribution: 'MAIN_FEED', targetEntities: [], thirdPartyDistributionChannels: [] },
    ...(imagens.length > 1 ? { content: { multiImage: { images: imagens } } } : imagens.length ? { content: { media: imagens[0] } } : {}),
    lifecycleState: 'PUBLISHED', isReshareDisabledByAuthor: false,
  };
  let r: Response;
  try { r = await fetch(`${API}/posts`, { method: 'POST', headers: cab, body: JSON.stringify(corpo) }); } catch { throw new Error('Sem resposta do LinkedIn. Veja na página se a publicação saiu antes de tentar de novo.'); }
  if (!r.ok) throw await falha(r, 'O LinkedIn recusou a publicação');
  const urn = r.headers.get('x-restli-id') ?? '';
  return { urn, link: urn ? `https://www.linkedin.com/feed/update/${urn}/` : 'https://www.linkedin.com/company/indmeth' };
};
