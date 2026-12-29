// Publicações no site: lista, cartões da página inicial e imagens. O portal cuida delas em pauta.ts.
import { dados, type Publicacao } from './banco.ts';
import type { Ambiente } from './contato.ts';
import { dia, ehId, erro, h } from './tela.ts';

type Idioma = 'pt' | 'en';
export const casaPublicacoes = { pt: '/publicacoes', en: '/en/posts' };
/** Sem tradução, mostra o português com a língua marcada. */
export const nasLinguas = (p: Publicacao, i: Idioma) => (i === 'en' && p.titulo_en && p.texto_en ? { titulo: p.titulo_en, texto: p.texto_en, lang: 'en' } : { titulo: p.titulo_pt, texto: p.texto_pt, lang: 'pt-BR' });
export const linkLinkedin = (t: string) => { try { const u = new URL(t); return u.protocol === 'https:' && /(^|\.)(linkedin\.com|lnkd\.in)$/.test(u.hostname) ? u.href : ''; } catch { return ''; } };

/** Só JPEG, até 1 MB. */
export const lerImagem = (t: string): ArrayBuffer | null => {
  const m = t.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/);
  if (!m || m[1].length > 1_400_000) return null;
  const b = Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0));
  return b[0] === 0xff && b[1] === 0xd8 ? b.buffer : null;
};

export const imagem = async (i: string, env: Ambiente) => {
  const b = ehId(i) ? await dados(env).imagem(i) : null;
  const png = b && new Uint8Array(b, 0, 2)[0] === 0x89;
  return b ? new Response(b, { headers: { 'Content-Type': png ? 'image/png' : 'image/jpeg', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'" } }) : erro(404, 'Imagem não encontrada.');
};

const cartao = (p: Publicacao, i: Idioma, casa: boolean) => {
  const x = nasLinguas(p, i), nivel = casa ? 'h3' : 'h2', ver = i === 'en' ? 'View on LinkedIn' : 'Ver no LinkedIn', leia = i === 'en' ? 'Read' : 'Ler';
  const capa = (i === 'en' && x.lang === 'en' && p.imagem_en) || p.imagem;
  const foto = capa ? `<img src="/api/imagem/${capa}" alt="" loading="lazy">` : '';
  const dentro = `${foto}<div><time datetime="${p.data}">${h(dia(p.data, i))}</time><${nivel} lang="${x.lang}">${h(x.titulo)}</${nivel}>`;
  return casa
    ? `<a class="post" href="${casaPublicacoes[i]}#p-${p.id.slice(0, 8)}">${dentro}<p lang="${x.lang}">${h(x.texto.replace(/\s+/g, ' ').slice(0, 150).replace(/\s\S*$/, ''))}...</p><b>${leia}</b></div></a>`
    : `<article class="post" id="p-${p.id.slice(0, 8)}">${dentro}<p class="texto" lang="${x.lang}">${h(x.texto)}</p>${p.link ? `<a href="${h(p.link)}" target="_blank" rel="noopener">${ver}</a>` : ''}</div></article>`;
};

const MARCA = '<!--publicacoes-->';
/** Coloca as publicações na página já pronta. Se algo falhar, a página sai sem elas. */
export const comPublicacoes = async (pedido: Request, env: Ambiente, i: Idioma, casa: boolean) => {
  // Sem estes, a página nunca volta "não mudou" com publicação nova no lugar.
  const p = new Request(pedido); p.headers.delete('If-None-Match'); p.headers.delete('If-Modified-Since');
  const r = await env.ASSETS.fetch(p);
  if (r.status !== 200 || pedido.method !== 'GET') return r;
  const lista = await Promise.race([dados(env).publicacoes(true, casa ? 3 : 60), new Promise<never>((_, nao) => setTimeout(() => nao(new Error('demorou')), 1500))]).catch((e) => { console.error('publicações', String(e)); return [] as Publicacao[]; });
  const cabecas = new Headers(r.headers);
  cabecas.delete('ETag'); cabecas.delete('Content-Length'); cabecas.set('Cache-Control', 'public, max-age=0, must-revalidate');
  const texto = await r.text();
  return new Response(lista.length ? texto.replace(MARCA, () => `<div class="posts${casa ? ' tres' : ''}">${lista.map((x) => cartao(x, i, casa)).join('')}</div>`) : texto, { status: 200, headers: cabecas });
};
