// Fotos reais de bancos livres: usa o primeiro serviço com chave e, sem nenhuma, o Openverse.
import type { Ambiente } from './contato.ts';

export interface Credito { nome: string; link: string; fonte: string; pagina: string }
interface Achado extends Credito { url: string; usei?: string }
type Banco = (env: Ambiente, q: string) => Promise<Achado[]>;
const json = async (u: string, cab: Record<string, string> = {}) => {
  const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; banco-de-fotos/1.0)', ...cab }, signal: AbortSignal.timeout(9000) }).catch(() => null);
  if (!r?.ok) { console.error('fotos', new URL(u).hostname, r?.status ?? 'sem resposta'); return null; }
  return (await r.json().catch(() => null)) as any;
};
const q = encodeURIComponent;
const unsplash: Banco = async (env, t) => env.UNSPLASH_ACCESS_KEY ? ((await json(`https://api.unsplash.com/search/photos?query=${q(t)}&orientation=portrait&per_page=15&content_filter=high`, { Authorization: `Client-ID ${env.UNSPLASH_ACCESS_KEY}`, 'Accept-Version': 'v1' }))?.results ?? []).map((r: any) => ({ url: `${r.urls.raw}&w=1080&h=1350&fit=crop&q=80&fm=jpg`, nome: r.user.name, link: `${r.user.links.html}?utm_source=indmeth&utm_medium=referral`, fonte: 'Unsplash', pagina: r.links.html, usei: r.links.download_location })) : [];
const pixabay: Banco = async (env, t) => env.PIXABAY_API_KEY ? ((await json(`https://pixabay.com/api/?key=${q(env.PIXABAY_API_KEY)}&q=${q(t)}&image_type=photo&orientation=vertical&safesearch=true&per_page=20`))?.hits ?? []).map((r: any) => ({ url: r.largeImageURL, nome: r.user, link: `https://pixabay.com/users/${r.user}-${r.user_id}/`, fonte: 'Pixabay', pagina: r.pageURL })) : [];
const pexels: Banco = async (env, t) => env.PEXELS_API_KEY ? ((await json(`https://api.pexels.com/v1/search?query=${q(t)}&orientation=portrait&per_page=15`, { Authorization: env.PEXELS_API_KEY }))?.photos ?? []).map((r: any) => ({ url: r.src.portrait, nome: r.photographer, link: r.photographer_url, fonte: 'Pexels', pagina: r.url })) : [];
/** Só licenças que permitem uso comercial e adaptação. */
const openverse: Banco = async (_, t) => ((await json(`https://api.openverse.org/v1/images/?q=${q(t)}&license=cc0,pdm,by&category=photograph&mature=false&page_size=20`))?.results ?? []).filter((r: any) => !r.width || r.width >= 900).map((r: any) => ({ url: r.url, nome: `${r.creator || 'Autor não informado'} (${r.license === 'by' ? `CC BY ${r.license_version ?? ''}`.trim() : String(r.license).toUpperCase()})`, link: r.creator_url || r.foreign_landing_url, fonte: 'Openverse', pagina: r.foreign_landing_url }));

export const temBanco = (env: Ambiente) => (env.UNSPLASH_ACCESS_KEY ? 'Unsplash' : env.PIXABAY_API_KEY ? 'Pixabay' : env.PEXELS_API_KEY ? 'Pexels' : 'Openverse');
/** Tenta a busca inteira, depois mais curta e, por fim, uma cena geral. `menos` evita repetir a foto atual. */
export const acharFoto = async (env: Ambiente, busca: string, menos = ''): Promise<{ bytes: ArrayBuffer; credito: Credito }> => {
  const p = busca.trim().split(/\s+/).filter(Boolean);
  for (const t of new Set([p.join(' '), p.slice(0, 2).join(' '), 'factory production line'].filter(Boolean))) for (const banco of [unsplash, pixabay, pexels, openverse]) {
    const l = (await banco(env, t).catch(() => [])).filter((x) => x.pagina !== menos && /^https:\/\//.test(x.url));
    for (const x of l.slice(0, 8).sort(() => Math.random() - 0.5)) {
      const r = await fetch(x.url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; banco-de-fotos/1.0)' }, signal: AbortSignal.timeout(12_000) }).catch(() => null);
      if (!r?.ok || !/image\/(jpeg|png)/.test(r.headers.get('content-type') ?? '') || Number(r.headers.get('content-length') ?? 0) > 1_900_000) { await r?.body?.cancel(); continue; }
      const bytes = await r.arrayBuffer();
      // Uma linha do banco guarda até 2 MB.
      if (bytes.byteLength < 20_000 || bytes.byteLength > 1_900_000) continue;
      if (x.usei) await fetch(x.usei, { headers: { Authorization: `Client-ID ${env.UNSPLASH_ACCESS_KEY}` } }).catch(() => {});
      return { bytes, credito: { nome: x.nome, link: x.link, fonte: x.fonte, pagina: x.pagina } };
    }
  }
  throw new Error('Nenhuma foto veio. Tente outras palavras em inglês ou espere um minuto: sem chave própria, o banco de imagens limita as buscas.');
};
