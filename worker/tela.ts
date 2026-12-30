// Moldura e peças das telas do portal.
import { hoje, type Nivel, type Usuario } from './banco.ts';
import { partes, claro } from '../src/marca/logo.ts';

export type Quem = Pick<Usuario, 'id' | 'email' | 'nome' | 'nivel' | 'funcao' | 'foto'>;

export const h = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const dia = (v: string, idioma: 'pt' | 'en' = 'pt', estilo: 'long' | 'medium' = 'long') => {
  const d = new Date(`${v}T12:00:00Z`);
  return /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(+d) ? d.toLocaleDateString(idioma === 'en' ? 'en-US' : 'pt-BR', { dateStyle: estilo, timeZone: 'UTC' }) : v;
};
export const semNivel = (n: Nivel) => erro(403, `Esta ação pede nível ${n}. Fale com quem administra o portal.`);
export const limpo = (d: URLSearchParams, k: string, max = 300) => (d.get(k) ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max);
export const erro = (status: number, texto: string) => new Response(texto, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
export const ir = (para: string, cookie?: string) => new Response(null, { status: 303, headers: { Location: para, 'Cache-Control': 'no-store', ...(cookie ? { 'Set-Cookie': cookie } : {}) } });
export const ehId = (v: string | null): v is string => !!v && /^[\da-f-]{36}$/.test(v);

export const campo = (nome: string, rotulo: string, valor: unknown = '', tipo = 'text', extra = '') =>
  tipo === 'longo' ? `<label>${h(rotulo)}<textarea name="${nome}" maxlength="6000" ${extra}>${h(valor)}</textarea></label>` : `<label>${h(rotulo)}<input name="${nome}" type="${tipo}" maxlength="300" value="${h(valor)}" ${extra}></label>`;
export const escolha = (nome: string, rotulo: string, opcoes: Record<string, string>, valor: string) =>
  `<label>${h(rotulo)}<select name="${nome}">${Object.entries(opcoes).map(([k, v]) => `<option value="${h(k)}"${k === valor ? ' selected' : ''}>${h(v)}</option>`).join('')}</select></label>`;
export const linguas = { pt: 'Português', en: 'Inglês' };
/** Cabeçalho da tela: título, uma linha de apoio e as ações. */
export const topo = (titulo: string, lado = '', apoio = '') => `<header class="topo"><div><h1>${h(titulo)}</h1>${apoio ? `<p>${apoio}</p>` : ''}</div>${lado ? `<div class="topo-acoes">${lado}</div>` : ''}</header>`;

const desenho = {
  inicio: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', clientes: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-2a7 7 0 0 1 14 0v2M16 3.5a4 4 0 0 1 0 7M18 14a7 7 0 0 1 4 5v2',
  servicos: 'M9 4h6v3H9zM9 5H5v16h14V5h-4M8 13l2 2 5-5',
  orcamentos: 'M6 2h9l4 4v16H6zM10 11h6M10 15h6M10 7h2', agenda: 'M4 5h16v16H4zM4 10h16M8 2v5M16 2v5', publicacoes: 'M4 10v4h4l8 5V5L8 10zM19 9a5 5 0 0 1 0 6',
  programa: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l4 2', assinantes: 'M3 5h18v14H3zM3 6l9 7 9-7', acessos: 'M4 20V11M10 20V4M16 20v-7M22 20H2', historico: 'M4 4v5h5M4.5 9a8 8 0 1 1-.5 4M12 8v5l3 2',
  equipe: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 21a7 7 0 0 1 14 0M19 5l1.5 1.5L23 4', cadeado: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
  sino: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4', projeto: 'M4 5h9M8 12h10M6 19h7M20 4v16', alvo: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', dinheiro: 'M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 9v.01M18 15v.01', editar: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4', logs: 'M5 3h14v18H5zM9 8h6M9 12h6M9 16h3',
  ajustes: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', buscar: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5', mais: 'M12 5v14M5 12h14', menu: 'M4 7h16M4 12h16M4 17h16',
  pontos: 'M5 12a1 1 0 1 0 .01 0M12 12a1 1 0 1 0 .01 0M19 12a1 1 0 1 0 .01 0', fechar: 'M6 6l12 12M18 6L6 18', recolher: 'M4 4h16v16H4zM9 4v16M15 9l-3 3 3 3', sair: 'M14 4h6v16h-6M10 8l-4 4 4 4M6 12h9', site: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  ia: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 3v4M17 5h4', seta: 'M9 6l6 6-6 6', volta: 'M15 6l-6 6 6 6', copiar: 'M9 9h11v11H9zM5 15H4V4h11v1', enviar: 'M21 3L10 14M21 3l-7 18-4-7-7-4z', baixar: 'M12 4v11M7 11l5 5 5-5M4 20h16', apagar: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', certo: 'M5 13l4 4L19 7', imagem: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5M15.5 9.5h.01', telefone: 'M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4c-9 1-17-7-16-16z', alerta: 'M12 4l9 16H3zM12 10v4M12 17v.01',
} as const;
export type Icone = keyof typeof desenho;
export const icone = (n: Icone) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${desenho[n]}"/></svg>`;

/** O último valor é o nível mínimo para ver a tela. */
const menu: [string, [string, string, Icone, Nivel?][]][] = [
  ['', [['', 'Início', 'inicio']]],
  ['Trabalho', [['/servicos', 'Serviços', 'servicos'], ['/clientes', 'Clientes', 'clientes'], ['/orcamentos', 'Orçamentos', 'orcamentos', 2], ['/agenda', 'Agenda', 'agenda']]],
  ['Conteúdo', [['/publicacoes', 'Publicações', 'publicacoes'], ['/programa', 'Agente de conteúdo', 'programa', 2], ['/assinantes', 'Assinantes', 'assinantes', 2]]],
  ['Gestão', [['/acessos', 'Acessos do site', 'acessos', 2], ['/usuarios', 'Usuários', 'equipe', 3], ['/logs', 'Logs', 'logs', 3], ['/ajustes', 'Ajustes', 'ajustes', 3]]],
];
const noDedo = ['', '/servicos', '/clientes', '/orcamentos'];
/** Do menu saem também as permissões: não há tela visível sem acesso, nem acesso sem tela. */
export const minimo = new Map(menu.flatMap(([, l]) => l).map(([c, , , n]) => [`/portal${c}`, n ?? 1]));
export const criar: [string, string, Icone, Nivel?][] = [['/portal/servicos?novo', 'Solicitação', 'servicos'], ['/portal/clientes?novo', 'Cliente', 'clientes'], ['/portal/publicacoes?nova', 'Publicação', 'publicacoes'], ['/portal/agenda?novo', 'Compromisso', 'agenda']];

/** Número grande com rótulo; com endereço, abre o detalhe. */
export const cifra = (n: string | number, rotulo: string, para = '', ic?: Icone, extra = '') => { const t = para ? 'a' : 'div'; return `<${t} class="cifra"${para ? ` href="${h(para)}"` : ''}>${ic ? `<i>${icone(ic)}</i>` : ''}<b>${h(n)}</b><span>${h(rotulo)}</span>${extra}</${t}>`; };
/** O que é raro ou apaga fica guardado aqui: o rodapé nunca passa de uma linha. */
export const maisAcoes = (acoes: string) => (acoes ? `<details class="mais"><summary aria-label="Mais ações">${icone('pontos')}</summary><div class="flutua">${acoes}</div></details>` : '');
export const vazio = (texto: string, acao = '') => `<div class="vazio"><p>${h(texto)}</p>${acao}</div>`;
export const abas = (lista: [string, string, string][]) => `<div class="abas" role="tablist">${lista.map(([k, n], i) => `<button type="button" role="tab" data-aba="${k}" aria-selected="${!i}">${h(n)}</button>`).join('')}</div>${lista.map(([k, , c], i) => `<section class="painel" role="tabpanel" data-painel="${k}"${i ? ' data-oculto' : ''}>${c}</section>`).join('')}`;
export const linhaTempo = (l: { quando: number; quem: string; texto: string; detalhe?: string }[]) => (l.length ? `<ol class="tempo">${l.map((a) => `<li><time>${h(new Date(a.quando).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' }))}</time><p>${h(a.texto)}</p>${a.detalhe ? `<small class="texto">${h(a.detalhe)}</small>` : ''}<small>${h(a.quem)}</small></li>`).join('')}</ol>` : vazio('Nada registrado ainda.'));
/** Mês em grade: tocar no dia mostra a lista dele (`doDia`). No celular cada item vira um ponto. */
export const calendario = (mes: string, itens: Map<string, string[]>, para: (m: string) => string, sel: string) => {
  const [a, m] = mes.split('-').map(Number), hj = hoje();
  const vizinho = (n: number) => new Date(Date.UTC(a, m - 1 + n, 1, 12)).toISOString().slice(0, 7);
  const ini = new Date(Date.UTC(a, m - 1, 1, 12)), folga = ini.getUTCDay(), dias = new Date(Date.UTC(a, m, 0, 12)).getUTCDate();
  const total = Math.ceil((folga + dias) / 7) * 7;
  const nome = ini.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return `<div class="cal"><div class="cal-topo"><h2>${nome[0].toUpperCase()}${nome.slice(1)}</h2><nav><a class="redondo" href="${h(para(vizinho(-1)))}" aria-label="Mês anterior">${icone('volta')}</a><a class="botao claro curto" href="${h(`${para(hj.slice(0, 7))}&dia=${hj}`)}">Hoje</a><a class="redondo" href="${h(para(vizinho(1)))}" aria-label="Próximo mês">${icone('seta')}</a></nav></div>
<div class="cal-dias" aria-hidden="true">${['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => `<span>${d}</span>`).join('')}</div><div class="cal-grade">${Array.from({ length: total }, (_, i) => {
    const d = new Date(Date.UTC(a, m - 1, 1 - folga + i, 12)).toISOString().slice(0, 10), l = itens.get(d) ?? [];
    return `<div class="cal-dia${d === hj ? ' hoje' : ''}${d.slice(0, 7) === mes ? '' : ' fora'}" data-dia="${d}"><a class="cal-n" data-escolhe="${d}"${d === sel ? ' aria-current="date"' : ''} href="${h(`${para(d.slice(0, 7))}&dia=${d}`)}" aria-label="${h(diaDaSemana(d))}"><span>${Number(d.slice(8))}</span></a>${l.slice(0, 3).join('')}${l.length > 3 ? `<small class="cal-mais">mais ${l.length - 3}</small>` : ''}</div>`;
  }).join('')}</div></div>`;
};
const diaDaSemana = (d: string) => { const t = new Date(`${d}T12:00:00Z`).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }); return t[0].toUpperCase() + t.slice(1); };
/** O dia escolhido: o pedido no endereço; senão hoje, no mês atual, ou o primeiro com algo. */
export const diaCerto = (d: string | null, mes: string, itens: Map<string, unknown>) => (d && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)) ? d : mes === hoje().slice(0, 7) ? hoje() : [...itens.keys()].filter((x) => x.slice(0, 7) === mes).sort()[0] ?? `${mes}-01`);
export const doDia = (sel: string, linhas: Map<string, string[]>, novo: string, rotulo: string, nada: string) => `<section class="cartao do-dia"><div class="do-dia-topo"><h2>${h(diaDaSemana(sel))}</h2>${novo ? `<a class="botao claro curto" data-janela data-novo="${h(novo)}" href="${h(novo + sel)}">${icone('mais')}${h(rotulo)}</a>` : ''}</div>${[...linhas].map(([d, l]) => `<ul class="lista" data-do-dia="${d}"${d === sel ? '' : ' hidden'}>${l.join('')}</ul>`).join('')}<div data-do-dia=""${linhas.has(sel) ? ' hidden' : ''}>${vazio(nada)}</div></section>`;
export const mesCerto = (m: string | null) => (m && /^20\d\d-(0[1-9]|1[0-2])$/.test(m) ? m : hoje().slice(0, 7));

export const cabecas = (n: string) => ({
  'Content-Type': 'text/html; charset=utf-8',
  // no-transform: a Cloudflare não acrescenta a medição de visitas aqui.
  'Cache-Control': 'private, no-store, no-transform',
  'X-Robots-Tag': 'noindex',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'Strict-Transport-Security': 'max-age=31536000',
  'Content-Security-Policy': `default-src 'none'; style-src 'self' 'nonce-${n}'; script-src 'self' 'nonce-${n}'; img-src 'self' data: blob:; font-src 'self'; manifest-src 'self'; worker-src 'self'; connect-src 'self' https://viacep.com.br https://brasilapi.com.br; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`,
});

/** A logo que se acende por partes, igual à do site: aparece em toda espera. */
export const marcaViva = `<svg class="marca-viva" viewBox="125 340 639 445" aria-hidden="true"><defs>${Object.entries(claro).map(([k, g]) => `<linearGradient id="mv-${k}" gradientUnits="userSpaceOnUse" x1="${g.eixo[0]}" y1="${g.eixo[1]}" x2="${g.eixo[2]}" y2="${g.eixo[3]}">${g.cores.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`).join('')}</defs>${(['haste', 'subida1', 'dobra', 'subida2', 'entrega'] as const).map((k) => `<path class="mv" fill="url(#mv-${k})" d="${partes[k]}"/>`).join('')}<circle class="mv" cx="175.5" cy="391" r="50.5" fill="url(#mv-ponto)"/></svg>`;
export const avatar = (u: Pick<Usuario, 'nome' | 'email' | 'foto'>) => (u.foto ? `<img src="/api/imagem/${u.foto}" alt="">` : h((u.nome || u.email).slice(0, 1).toUpperCase()));
export interface Tela { titulo: string; corpo: string; quem?: Quem; aqui?: string; extra?: string; status?: number; /** Folha de impressão: não abre em janela. */ cheia?: boolean }
export const pagina = ({ titulo, corpo, quem, aqui, extra = '', status = 200, cheia }: Tela) => {
  const n = crypto.randomUUID();
  const pode = <T extends unknown[]>(l: T[]) => l.filter((x) => ((x[3] as number) ?? 1) <= (quem?.nivel ?? 0));
  const elo = ([c, nome, ic]: [string, string, Icone, Nivel?]) => `<a href="/portal${c}" title="${h(nome)}"${c === aqui ? ' aria-current="page"' : ''}>${icone(ic)}<span>${h(nome)}</span><b class="conta" data-conta="${c.slice(1)}" hidden></b></a>`;
  const moldura = quem ? `<aside class="lado" id="lado"><div class="marca"><a href="/portal" aria-label="Início"><img class="inteira" src="/marca/logo-claro.svg" alt="IndMeth"><img class="so-marca" src="/marca/simbolo-claro.png" alt=""></a></div><nav>${menu.map(([g, l]) => { const v = pode(l); return v.length ? `${g ? `<h2>${g}</h2>` : ''}${v.map(elo).join('')}` : ''; }).join('')}</nav><div class="pe"><a data-janela href="/portal/perfil" title="Meu perfil">${icone('clientes')}<span>Meu perfil</span></a><a href="https://indmeth.com.br" target="_blank" rel="noopener" title="Abrir o site">${icone('site')}<span>Abrir o site</span></a><form method="post" action="/portal/sair" data-solto><button title="Sair">${icone('sair')}<span>Sair</span></button></form></div></aside>
<header class="barra"><button type="button" class="redondo" id="recolher" aria-label="Recolher o menu">${icone('recolher')}</button><a class="barra-marca" href="/portal"><img src="/marca/logo.svg" alt="IndMeth"></a><button type="button" class="procura" id="procura">${icone('buscar')}<span>Buscar no portal</span><kbd>Ctrl K</kbd></button><details class="novo"><summary class="botao">${icone('mais')}<span>Criar</span></summary><div class="flutua">${pode(criar).map(([u, t, ic]) => `<a data-janela href="${u}">${icone(ic)}${t}</a>`).join('')}</div></details><a class="redondo sino" data-janela href="/portal/notificacoes" aria-label="Notificações">${icone('sino')}<b class="conta" data-conta="sino" hidden></b></a><a class="eu" data-janela href="/portal/perfil" title="${h(quem.nome || quem.email)}" aria-label="Meu perfil">${avatar(quem)}</a></header>
<nav class="dedo" aria-label="Principal">${pode(menu.flatMap(([, l]) => l)).filter(([c]) => (quem.nivel === 1 ? ['', '/clientes', '/servicos', '/agenda'] : noDedo).includes(c)).map(elo).join('')}<button type="button" id="abrir-menu">${icone('menu')}<span>Menu</span></button></nav>` : '';
  return new Response(
    `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"><meta name="robots" content="noindex"><meta name="color-scheme" content="only light"><meta name="theme-color" content="#0a1633"><title>${h(titulo)} | Portal IndMeth</title><link rel="icon" href="/marca/portal-192.png"><link rel="apple-touch-icon" href="/marca/portal-180.png"><meta name="apple-mobile-web-app-title" content="Portal IndMeth"><link rel="manifest" href="/portal/manifest.webmanifest"><link rel="stylesheet" href="/equipe/portal.css">${extra ? `<style nonce="${n}">${extra}</style>` : ''}<script src="/equipe/portal.js" defer></script></head><body${quem ? ' class="com"' : ' class="entrada"'}>${moldura}<main${cheia ? ' data-cheia' : ''}>${corpo}</main><div class="carga" popover="manual" role="status" aria-label="Carregando">${marcaViva}</div></body></html>`,
    { status, headers: cabecas(n) },
  );
};

export const manifesto = () => Response.json({
  id: '/portal', name: 'Portal IndMeth', short_name: 'Portal', lang: 'pt-BR', start_url: '/portal', scope: '/portal', display: 'standalone', background_color: '#0a1633', theme_color: '#0a1633',
  icons: [['192', 'any'], ['512', 'any'], ['maskable', 'maskable']].map(([s, purpose]) => ({ src: `/marca/portal-${s}.png`, sizes: s === '192' ? '192x192' : '512x512', type: 'image/png', purpose })),
}, { headers: { 'Content-Type': 'application/manifest+json' } });
/** Sem internet, o portal avisa. Nada do que é interno fica guardado no aparelho. */
export const servico = () => new Response(`addEventListener('install',()=>skipWaiting());addEventListener('activate',e=>e.waitUntil(clients.claim()));
addEventListener('fetch',e=>{if(e.request.mode==='navigate')e.respondWith(fetch(e.request).catch(()=>new Response('<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><title>Sem internet</title><body style="font:18px sans-serif;background:#0a1633;color:#fff;display:grid;place-items:center;min-height:90vh;text-align:center"><p>Sem internet.<br>Tente de novo quando a conexão voltar.</p>',{headers:{'Content-Type':'text/html;charset=utf-8'}})))});
addEventListener('push',e=>{let d={};try{d=e.data.json()}catch{}const n=d.numero;e.waitUntil(Promise.all([registration.showNotification(d.titulo||'Portal IndMeth',{body:d.texto||'',icon:'/marca/portal-192.png',tag:d.id,data:{link:d.link||'/portal',id:d.id}}),clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l.forEach(c=>c.postMessage('aviso'))),typeof n==='number'&&navigator.setAppBadge?(n?navigator.setAppBadge(n):navigator.clearAppBadge()).catch(()=>{}):0]))});
addEventListener('notificationclick',e=>{e.notification.close();const d=e.notification.data||{},u=new URL(d.link||'/portal',location.origin);if(u.origin!==location.origin)return;if(d.id)u.searchParams.set('aviso',d.id);e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(async l=>{for(const c of l)if('focus'in c){await c.focus();return c.navigate(u.href).catch(()=>clients.openWindow(u.href))}return clients.openWindow(u.href)}))});`, { headers: { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-cache', 'Service-Worker-Allowed': '/portal' } });
export { hoje };
