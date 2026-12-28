// Moldura e peças das telas do portal.
import { hoje } from './banco.ts';

export const h = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const dia = (v: string, idioma: 'pt' | 'en' = 'pt', estilo: 'long' | 'medium' = 'long') => {
  const d = new Date(`${v}T12:00:00Z`);
  return /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(+d) ? d.toLocaleDateString(idioma === 'en' ? 'en-US' : 'pt-BR', { dateStyle: estilo, timeZone: 'UTC' }) : v;
};
export const limpo = (d: URLSearchParams, k: string, max = 300) => (d.get(k) ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max);
export const erro = (status: number, texto: string) => new Response(texto, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
export const ir = (para: string, cookie?: string) => new Response(null, { status: 303, headers: { Location: para, 'Cache-Control': 'no-store', ...(cookie ? { 'Set-Cookie': cookie } : {}) } });
export const ehId = (v: string | null): v is string => !!v && /^[\da-f-]{36}$/.test(v);

export const campo = (nome: string, rotulo: string, valor: unknown = '', tipo = 'text', extra = '') =>
  tipo === 'longo' ? `<label>${h(rotulo)}<textarea name="${nome}" maxlength="6000" ${extra}>${h(valor)}</textarea></label>` : `<label>${h(rotulo)}<input name="${nome}" type="${tipo}" maxlength="300" value="${h(valor)}" ${extra}></label>`;
export const escolha = (nome: string, rotulo: string, opcoes: Record<string, string>, valor: string) =>
  `<label>${h(rotulo)}<select name="${nome}">${Object.entries(opcoes).map(([k, v]) => `<option value="${h(k)}"${k === valor ? ' selected' : ''}>${h(v)}</option>`).join('')}</select></label>`;
export const linguas = { pt: 'Português', en: 'Inglês' };
export const topo = (titulo: string, lado = '') => `<div class="topo"><h1>${h(titulo)}</h1>${lado}</div>`;

const itens = [
  ['', 'Início', 'M4 11l8-7 8 7v9h-5v-6H9v6H4z'],
  ['/clientes', 'Clientes', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-2a7 7 0 0 1 14 0v2M16 3.5a4 4 0 0 1 0 7M18 14a7 7 0 0 1 4 5v2'],
  ['/orcamentos', 'Orçamentos', 'M6 2h9l4 4v16H6zM10 11h6M10 15h6M10 7h2'],
  ['/publicacoes', 'Publicações', 'M4 10v4h4l8 5V5L8 10zM19 9a5 5 0 0 1 0 6'],
  ['/assinantes', 'Assinantes', 'M3 5h18v14H3zM3 6l9 7 9-7'],
  ['/acessos', 'Acessos', 'M4 20V11M10 20V4M16 20v-7M22 20H2'],
] as const;

const estilo = `@font-face{font-family:Nunito;src:url(/marca/nunito.woff2) format("woff2");font-weight:200 1000}:root{color-scheme:only light;--noite:#0a1633;--azul:#1f5ae4;--ciano:#02b2d4;--nevoa:#e8f1fc;--linha:#cbd8ea}*{box-sizing:border-box;min-width:0}html{-webkit-text-size-adjust:100%}body{margin:0;color:var(--noite);font:16px/1.5 Nunito,"Trebuchet MS",sans-serif;background:#f3f7fd}p{margin:0 0 8px}a{color:var(--azul)}h1{font-size:clamp(28px,4vw,38px);line-height:1.1;margin:0}h2{font-size:21px;line-height:1.2;margin:0 0 12px}
.lado{position:fixed;inset:0 auto 0 0;width:226px;background:var(--noite);color:#fff;display:flex;flex-direction:column;padding:22px 14px 18px;z-index:5}.lado img{width:134px;margin:0 10px 26px;display:block}.lado nav{display:grid;gap:4px}.lado nav a{display:flex;align-items:center;gap:12px;min-height:46px;padding:0 12px;border-radius:12px;color:#cfdaf2;font-weight:700;text-decoration:none}.lado nav a:hover{background:#182a57}.lado nav a[aria-current]{background:var(--azul);color:#fff}.lado svg{width:22px;height:22px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.lado .quem{margin-top:auto;padding:0 12px;font-size:14px;color:#cfdaf2;overflow-wrap:anywhere}.lado .quem button{min-height:36px;padding:0;background:none;color:#7ff0ff;font-size:15px}
main{max-width:1120px;margin:0 auto;padding:34px 28px 90px}.com main{margin-left:max(226px,calc((100vw - 1120px)/2 + 113px));}
.topo{display:flex;flex-wrap:wrap;gap:12px 24px;align-items:center;justify-content:space-between;margin-bottom:24px}.cartao{background:#fff;border-radius:18px;padding:22px 24px;margin-bottom:16px}.duas{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:16px}.duas .cartao{margin:0}
label{display:block;font-weight:700;margin:0 0 16px}input,select,textarea{display:block;width:100%;margin-top:5px;font:inherit;font-weight:400;color:inherit;background:#fff;border:1px solid #8a9ab5;border-radius:11px;padding:10px 12px;min-height:46px}textarea{min-height:92px;resize:vertical;field-sizing:content}input[type=checkbox]{display:inline-block;width:22px;height:22px;min-height:0;margin:0 10px 0 0;vertical-align:-5px;accent-color:var(--azul)}:focus-visible{outline:3px solid var(--ciano);outline-offset:2px}
button,.botao{display:inline-flex;align-items:center;justify-content:center;font:inherit;font-weight:800;border:0;border-radius:23px;min-height:46px;padding:0 21px;background:var(--azul);color:#fff;cursor:pointer;text-decoration:none}.claro{background:var(--nevoa);color:var(--noite)}.risco{background:#a3121f}.grade{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:0 18px}.acoes{display:flex;flex-wrap:wrap;gap:10px;margin-top:8px}
.numeros{display:grid;grid-template-columns:repeat(auto-fit,minmax(136px,1fr));gap:12px;margin-bottom:16px}.numeros>*{background:#fff;border-radius:16px;padding:15px 17px;color:inherit;text-decoration:none;line-height:1.3}.numeros a:hover{box-shadow:inset 0 0 0 2px var(--azul)}.numeros b{display:block;font-size:31px;line-height:1.1}
ul.lista{list-style:none;margin:0;padding:0}.lista a,.lista .linha{display:grid;grid-template-columns:1.2fr 1.6fr auto;gap:3px 20px;align-items:center;padding:14px 0;border-top:1px solid var(--linha);color:inherit;text-decoration:none}.lista li:first-child>*{border-top:0}.lista a:hover b{color:var(--azul)}.atrasado{color:#a3121f;font-weight:800}
.selo{display:inline-block;border-radius:14px;padding:2px 11px;font-size:14px;font-weight:800;background:var(--nevoa)}.selo.bom{background:#cdf5e2;color:#05502f}.selo.aviso{background:#ffe9a8}.selo.ruim{background:#ffe0e0;color:#7a0000}
summary{cursor:pointer;font-weight:800;padding:6px 0}details[open]>summary{margin-bottom:12px}.recado{background:var(--nevoa);border-radius:14px;padding:16px 18px;white-space:pre-line;overflow-wrap:anywhere;margin:0 0 16px}.alerta{background:#ffe3e3;color:#7a0000;border-radius:12px;padding:12px 16px;font-weight:700}.vazio{color:#45557d}
@media(max-width:860px){.com main{margin-left:0;padding:20px 16px calc(96px + env(safe-area-inset-bottom))}.lado{inset:auto 0 0;width:auto;padding:6px 4px calc(6px + env(safe-area-inset-bottom));display:block}.lado img,.lado .quem{display:none}.lado nav{grid-template-columns:repeat(6,minmax(0,1fr));gap:0}.lado nav a{flex-direction:column;justify-content:center;gap:2px;min-height:52px;padding:0;font-size:11px}.lista a,.lista .linha{grid-template-columns:1fr;}.cartao{padding:18px}}
@media(min-width:861px){.so-cel{display:none}}`;

export const cabecas = (n: string) => ({
  'Content-Type': 'text/html; charset=utf-8',
  // no-transform: a Cloudflare não acrescenta a medição de visitas aqui.
  'Cache-Control': 'private, no-store, no-transform',
  'X-Robots-Tag': 'noindex',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'Strict-Transport-Security': 'max-age=31536000',
  'Content-Security-Policy': `default-src 'none'; style-src 'nonce-${n}'; script-src 'nonce-${n}'; img-src 'self' data: blob:; font-src 'self'; manifest-src 'self'; worker-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`,
});

export interface Tela { titulo: string; corpo: string; quem?: string; aqui?: string; extra?: string; codigo?: string; status?: number; fora?: string }
export const pagina = ({ titulo, corpo, quem, aqui, extra = '', codigo = '', status = 200, fora = '' }: Tela) => {
  const n = crypto.randomUUID();
  const lado = quem ? `<aside class="lado tela"><img src="/marca/logo-claro.svg" alt="IndMeth"><nav>${itens.map(([c, nome, d]) => `<a href="/portal${c}"${c === aqui ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${nome}</a>`).join('')}</nav><form class="quem" method="post" action="/portal/sair">${h(quem)}<br><button>Sair</button></form></aside>` : '';
  const pwa = "if('serviceWorker' in navigator)navigator.serviceWorker.register('/portal/sw.js',{scope:'/portal'}).catch(()=>{});";
  return new Response(
    `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,viewport-fit=cover"><meta name="robots" content="noindex"><meta name="color-scheme" content="only light"><meta name="theme-color" content="#0a1633"><title>${h(titulo)} | Portal IndMeth</title><link rel="icon" href="/marca/portal-192.png"><link rel="apple-touch-icon" href="/marca/portal-180.png"><meta name="apple-mobile-web-app-title" content="Portal IndMeth"><link rel="manifest" href="/portal/manifest.webmanifest"><style nonce="${n}">${estilo}${extra}</style></head><body${quem ? ' class="com"' : ''}>${lado}<main>${corpo}</main>${fora}<script nonce="${n}">${pwa}${codigo}</script></body></html>`,
    { status, headers: cabecas(n) },
  );
};

export const manifesto = () => Response.json({
  id: '/portal', name: 'Portal IndMeth', short_name: 'Portal', lang: 'pt-BR', start_url: '/portal', scope: '/portal', display: 'standalone', background_color: '#0a1633', theme_color: '#0a1633',
  icons: [['192', 'any'], ['512', 'any'], ['maskable', 'maskable']].map(([s, purpose]) => ({ src: `/marca/portal-${s}.png`, sizes: s === '192' ? '192x192' : '512x512', type: 'image/png', purpose })),
}, { headers: { 'Content-Type': 'application/manifest+json' } });
/** Sem internet, o portal avisa. Nada do que é interno fica guardado no aparelho. */
export const servico = () => new Response(`addEventListener('install',()=>skipWaiting());addEventListener('activate',e=>e.waitUntil(clients.claim()));addEventListener('fetch',e=>{if(e.request.mode==='navigate')e.respondWith(fetch(e.request).catch(()=>new Response('<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><title>Sem internet</title><body style="font:18px sans-serif;background:#0a1633;color:#fff;display:grid;place-items:center;min-height:90vh;text-align:center"><p>Sem internet.<br>Tente de novo quando a conexão voltar.</p>',{headers:{'Content-Type':'text/html;charset=utf-8'}})))});`, { headers: { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-cache', 'Service-Worker-Allowed': '/portal' } });
export { hoje };
