// Acessos do site: sem cookies, sem guardar IP. O código do visitante muda todo dia e não pode ser refeito.
import { cortes, dados, hoje, type Corte } from './banco.ts';
import type { Ambiente } from './contato.ts';
import { cifra, dia, h, pagina, topo, vazio, type Quem } from './tela.ts';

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
export const acessos = async (busca: URLSearchParams, _forma: URLSearchParams | null, env: Ambiente, quem: Quem) => {
  const dias = [7, 30, 90].includes(Number(busca.get('dias'))) ? Number(busca.get('dias')) : 30;
  const corte = cortes.find((c) => c === busca.get('corte')), valor = (busca.get('valor') ?? '').slice(0, 120);
  const a = await dados(env).acessos(dias, corte, valor);
  const mapa = new Map(a.porDia.map((d) => [d.dia, d]));
  const serie = Array.from({ length: dias }, (_, i) => hoje(dias - 1 - i)).map((d) => ({ dia: d, pessoas: mapa.get(d)?.pessoas ?? 0, paginas: mapa.get(d)?.paginas ?? 0 }));
  const pais = (() => { const x = new Intl.DisplayNames(['pt-BR'], { type: 'region' }); return (c: string) => { try { return x.of(c) ?? c; } catch { return c; } }; })();
  const nome = (c: Corte, v: string) => (c === 'pais' ? pais(v) : v);
  const muda = (n: number, v: number) => { if (!v) return '<small>sem período anterior</small>'; const x = Math.round((n / v - 1) * 100); return `<small class="${x >= 0 ? 'sobe' : 'desce'}">${x >= 0 ? '+' : ''}${x}% sobre os ${dias} dias anteriores</small>`; };
  const vai = (n: number) => `/portal/acessos?dias=${n}${corte ? `&corte=${corte}&valor=${encodeURIComponent(valor)}` : ''}`;
  return pagina({ titulo: 'Acessos', quem, aqui: '/acessos', corpo: `${topo(corte ? nome(corte, valor) : 'Acessos do site', `<nav class="troca" aria-label="Período">${[7, 30, 90].map((n) => `<a href="${h(vai(n))}"${n === dias ? ' aria-current="true"' : ''}>${n} dias</a>`).join('')}</nav>`, corte ? `${nomes[corte]}: só os acessos deste item` : 'Clique em qualquer item para ver só os acessos dele.')}
<div class="cifras">${cifra(a.agora.pessoas, 'visitantes', '', 'clientes', muda(a.agora.pessoas, a.antes.pessoas))}${cifra(a.agora.paginas, 'páginas vistas', '', 'site', muda(a.agora.paginas, a.antes.paginas))}${cifra(a.agora.pessoas ? (a.agora.paginas / a.agora.pessoas).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : '-', 'páginas por visitante', '', 'acessos')}</div>
<section class="cartao"><h2>Visitantes por dia</h2>${grafico(serie)}</section>
${a.agora.paginas ? `<div class="duas">${cortes.filter((c) => c !== corte && a.cortes[c].length).map((c) => `<section class="cartao"><h2>${nomes[c]}</h2><ol class="barras">${a.cortes[c].map((x) => `<li data-l="${Math.round((x.n / a.cortes[c][0].n) * 100)}">${corte ? `<span>${h(nome(c, x.nome))}</span>` : `<a data-janela href="/portal/acessos?dias=${dias}&corte=${c}&valor=${h(encodeURIComponent(x.nome))}">${h(nome(c, x.nome))}</a>`}<b>${x.n}</b></li>`).join('')}</ol></section>`).join('')}</div>` : vazio('Nenhum acesso neste período.')}
<p class="nota">Contado por dia: quem volta em outro dia conta de novo. Quem pede para não ser medido no navegador fica fora.</p>` });
};

/** Barras de uma só série, com o valor ao passar o mouse e a tabela para leitor de tela. */
export const grafico = (serie: { dia: string; pessoas: number; paginas: number }[]) => {
  const alto = Math.max(1, ...serie.map((s) => s.pessoas)), teto = Math.ceil(alto / 5) * 5, d1 = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;
  return `<div class="grafico" data-grafico><div class="escala" aria-hidden="true"><span>${teto}</span><span>${teto % 2 ? '' : teto / 2}</span><span>0</span></div><div class="colunas" aria-hidden="true">${serie.map((s) => `<i tabindex="-1" data-dica="${h(dia(s.dia))}|${s.pessoas} ${s.pessoas === 1 ? 'visitante' : 'visitantes'}|${s.paginas} ${s.paginas === 1 ? 'página' : 'páginas'}"><span data-h="${s.pessoas ? Math.max(2, Math.round((s.pessoas / teto) * 100)) : 0}"></span></i>`).join('')}</div><p class="eixo" aria-hidden="true"><span>${d1(serie[0].dia)}</span><span>${d1(serie[Math.floor(serie.length / 2)].dia)}</span><span>hoje</span></p><table class="so-leitor"><caption>Visitantes por dia</caption>${serie.map((s) => `<tr><th>${h(dia(s.dia))}</th><td>${s.pessoas}</td></tr>`).join('')}</table></div>`;
};
