// Acessos do site: sem cookies, sem guardar IP. O código do visitante muda todo dia e não pode ser refeito.
import { cortes, dados, hoje, type Corte } from './banco.ts';
import type { Ambiente } from './contato.ts';
import { dia, h, pagina, topo } from './tela.ts';

const robo = /bot|crawl|spider|slurp|preview|scan|monitor|curl|wget|python|headless|lighthouse|facebookexternalhit|embedly|go-http|java\//i;
const texto = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max) : '');
const aparelho = (ua: string) => (/iPad|Tablet|Android(?!.*Mobile)/i.test(ua) ? 'Tablet' : /Mobi|iPhone/i.test(ua) ? 'Celular' : 'Computador');
const navegador = (ua: string) => (/Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung' : /LinkedInApp/.test(ua) ? 'LinkedIn' : /Instagram/.test(ua) ? 'Instagram' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Outro');

export const visita = async (pedido: Request, env: Ambiente) => {
  const nada = new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  const ua = pedido.headers.get('User-Agent') ?? '', ip = pedido.headers.get('CF-Connecting-IP') ?? '';
  const site = new URL(pedido.url).origin;
  if (pedido.method !== 'POST' || pedido.headers.get('Origin') !== site || !ua || robo.test(ua) || pedido.headers.get('DNT') === '1' || pedido.headers.get('Sec-GPC') === '1') return nada;
  if (!(await env.LIMITE_SITE.limit({ key: ip || 'sem-ip' })).success) return nada;
  let d: Record<string, unknown>;
  try { d = JSON.parse((await pedido.text()).slice(0, 2000)) ?? {}; } catch { return nada; }
  const caminho = texto(d.caminho, 120);
  if (!/^\/[\w\-/.]*$/.test(caminho)) return nada;
  let origem = '';
  try { const u = new URL(texto(d.origem, 400)); if (u.origin !== site) origem = u.hostname.replace(/^www\./, ''); } catch {}
  const cf = (pedido as Request<unknown, IncomingRequestCfProperties>).cf;
  const sal = await dados(env).salDoDia();
  const marca = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${sal}|${ip}|${ua}`)));
  await dados(env).anotarVisita({
    visitante: [...marca.slice(0, 10)].map((b) => b.toString(16).padStart(2, '0')).join(''), caminho, origem: origem.slice(0, 80), campanha: texto(d.campanha, 60),
    idioma: texto(d.idioma, 5).toLowerCase().slice(0, 2), pais: texto(cf?.country, 2), cidade: texto(cf?.city, 60), aparelho: aparelho(ua), navegador: navegador(ua),
  });
  return nada;
};

const nomes: Record<Corte, string> = { caminho: 'Páginas', origem: 'De onde vieram', campanha: 'Campanhas', pais: 'Países', cidade: 'Cidades', aparelho: 'Aparelhos', navegador: 'Navegadores', idioma: 'Idiomas do navegador' };
export const acessos = async (busca: URLSearchParams, _forma: URLSearchParams | null, env: Ambiente, quem: string) => {
  const dias = [7, 30, 90].includes(Number(busca.get('dias'))) ? Number(busca.get('dias')) : 30;
  const a = await dados(env).acessos(dias);
  const mapa = new Map(a.porDia.map((d) => [d.dia, d]));
  const serie = Array.from({ length: dias }, (_, i) => hoje(dias - 1 - i)).map((d) => ({ dia: d, pessoas: mapa.get(d)?.pessoas ?? 0, paginas: mapa.get(d)?.paginas ?? 0 }));
  const alto = Math.max(1, ...serie.map((s) => s.pessoas));
  const pais = (() => { const x = new Intl.DisplayNames(['pt-BR'], { type: 'region' }); return (c: string) => { try { return x.of(c) ?? c; } catch { return c; } }; })();
  const muda = (n: number, v: number) => (v ? `${n >= v ? '+' : ''}${Math.round((n / v - 1) * 100)}% sobre os ${dias} dias anteriores` : 'sem período anterior para comparar');
  const dia1 = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;
  return pagina({ titulo: 'Acessos', quem, aqui: '/acessos', corpo: `${topo('Acessos do site', `<nav class="dias" aria-label="Período">${[7, 30, 90].map((n) => `<a href="?dias=${n}"${n === dias ? ' aria-current="true"' : ''}>${n} dias</a>`).join('')}</nav>`)}
<div class="numeros"><div><b>${a.agora.pessoas}</b>visitantes<br><small>${muda(a.agora.pessoas, a.antes.pessoas)}</small></div><div><b>${a.agora.paginas}</b>páginas vistas<br><small>${muda(a.agora.paginas, a.antes.paginas)}</small></div></div>
<section class="cartao"><h2>Visitantes por dia</h2><div class="grafico" role="img" aria-label="Visitantes por dia, máximo de ${alto}">${serie.map((s) => `<i title="${h(dia(s.dia))}: ${s.pessoas} visitantes, ${s.paginas} páginas"><span data-h="${s.pessoas ? Math.max(3, Math.round((s.pessoas / alto) * 100)) : 0}"></span></i>`).join('')}</div><p class="eixo"><span>${dia1(serie[0].dia)}</span><span>${dia1(serie[Math.floor(dias / 2)].dia)}</span><span>hoje</span></p></section>
${a.agora.paginas ? `<div class="duas">${cortes.filter((c) => a.cortes[c].length).map((c) => `<section class="cartao"><h2>${nomes[c]}</h2><ol class="barras">${a.cortes[c].map((x) => `<li data-l="${Math.round((x.n / a.cortes[c][0].n) * 100)}"><span>${h(c === 'pais' ? pais(x.nome) : x.nome)}</span><b>${x.n}</b></li>`).join('')}</ol></section>`).join('')}</div>` : '<p class="cartao vazio">Nenhum acesso neste período.</p>'}
<p class="vazio nota">Contado por dia: quem volta em outro dia conta de novo. Quem pede para não ser medido no navegador fica fora.</p>`,
  extra: '.dias{display:flex;gap:6px}.dias a{padding:9px 16px;border-radius:20px;background:#fff;color:inherit;font-weight:700;text-decoration:none}.dias a[aria-current]{background:var(--noite);color:#fff}small{font-size:14px;color:#45557d}.grafico{display:flex;align-items:end;gap:2px;height:190px;border-bottom:1px solid var(--linha)}.grafico i{flex:1;height:100%;display:flex;align-items:end}.grafico span{display:block;width:100%;background:var(--azul);border-radius:4px 4px 0 0;height:0;transition:height .5s cubic-bezier(.3,.8,.3,1)}.grafico i:hover span{background:var(--ciano)}.eixo{display:flex;justify-content:space-between;font-size:14px;margin:6px 0 0}.barras{list-style:none;margin:0;padding:0}.barras li{position:relative;display:flex;justify-content:space-between;gap:12px;padding:8px 10px;margin-bottom:4px;border-radius:8px;background:linear-gradient(90deg,var(--nevoa) var(--l,0%),transparent var(--l,0%))}.barras span{overflow-wrap:anywhere}.nota{margin-top:20px}',
  codigo: "document.querySelectorAll('[data-h]').forEach(e=>e.style.height=e.dataset.h+'%');document.querySelectorAll('[data-l]').forEach(e=>e.style.setProperty('--l',e.dataset.l+'%'));" });
};
