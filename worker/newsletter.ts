// Assinatura com confirmação por e-mail, saída com um clique e envio em partes.
import { dados, type Assinante } from './banco.ts';
import { ehEmail, limpar, mandar, responder, type Ambiente } from './contato.ts';
import { caixa, carta, seguro, type Mensagem } from './emails.ts';
import { casaPublicacoes, nasLinguas } from './publicacoes.ts';
import { cabecas, cifra, dia, ehId, erro, h, icone, ir, limpo, pagina, topo, vazio, type Quem } from './tela.ts';

/** O plano gratuito do Resend permite 100 por dia; o resto fica para contatos e códigos. */
const POR_VEZ = 25, POR_DIA = 70;
const de = (i: Assinante['idioma']) => `IndMeth <${caixa(i)}>`;
const enlace = (env: Ambiente, a: Assinante, oQue: 'confirmar' | 'sair') => `${env.SITE}/api/newsletter/${oQue}?t=${a.token}`;
const a = (u: string, t: string) => `<a href="${seguro(u)}" style="color:#1F5AE4">${t}</a>`;

export const confirmacaoAssinatura = (x: Assinante, env: Ambiente): Mensagem => {
  const u = enlace(env, x, 'confirmar');
  const [assunto, ola, clique, botao, fora] = x.idioma === 'en'
    ? ['Confirm your subscription', 'Hello,', 'To receive IndMeth’s posts by email, confirm your address:', 'Confirm subscription', 'If you didn’t ask for this, ignore this message. You won’t receive anything else.']
    : ['Confirme sua assinatura', 'Olá,', 'Para receber as publicações da IndMeth por e-mail, confirme seu endereço:', 'Confirmar assinatura', 'Se você não pediu, ignore esta mensagem. Nada mais será enviado.'];
  return { from: de(x.idioma), to: [x.email], reply_to: caixa(x.idioma), subject: assunto, html: carta(x.idioma, [ola, clique, `<strong>${a(u, botao)}</strong>`, fora], env.SITE), text: [ola, clique, u, fora].join('\n\n') };
};

export const assinar = async (pedido: Request, env: Ambiente, depois: (p: Promise<unknown>) => void) => {
  if (pedido.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  if (pedido.headers.get('Origin') !== new URL(pedido.url).origin) return responder(403, 'origem');
  if (!env.RESEND_API_KEY) return responder(503, 'desligado');
  if (!(await env.LIMITE.limit({ key: `news:${pedido.headers.get('CF-Connecting-IP') ?? 'sem-ip'}` })).success) return responder(429, 'limite');
  const d = (await pedido.json().catch(() => null)) as Record<string, unknown> | null;
  if (!d || typeof d !== 'object') return responder(400, 'dados');
  if (limpar(d.empresa_site)) return responder(200);
  const email = limpar(d.email).toLowerCase();
  if (!ehEmail(email)) return responder(400, 'dados');
  // A resposta é a mesma para quem já assina: não revela quem está na lista.
  const quem = await dados(env).assinar(email, d.idioma === 'en' ? 'en' : 'pt');
  if (quem) depois(mandar(env, `assinar-${quem.id}-${Date.now()}`, confirmacaoAssinatura(quem, env)).catch((e) => console.error('confirmação', String(e))));
  return responder(200);
};

const falas = {
  pt: { confirmar: ['Receber as publicações', 'Você vai receber as publicações da IndMeth por e-mail.', 'Confirmar assinatura', 'Assinatura confirmada', 'A próxima publicação chega no seu e-mail.'], sair: ['Parar de receber', 'Você deixa de receber as publicações da IndMeth por e-mail.', 'Sair da lista', 'Você saiu da lista', 'Não enviaremos mais publicações.'], velho: 'Este link não vale mais.', voltar: 'Ir para as publicações' },
  en: { confirmar: ['Get the posts', 'You’ll receive IndMeth’s posts by email.', 'Confirm subscription', 'Subscription confirmed', 'The next post will arrive in your inbox.'], sair: ['Stop receiving', 'You’ll no longer receive IndMeth’s posts by email.', 'Unsubscribe', 'You’re off the list', 'We won’t send you any more posts.'], velho: 'This link is no longer valid.', voltar: 'Go to the posts' },
};
/** O link abre uma página com botão: leitores automáticos de e-mail não confirmam nem cancelam sozinhos. */
export const decidir = async (pedido: Request, env: Ambiente, oQue: 'confirmar' | 'sair') => {
  const t = new URL(pedido.url).searchParams.get('t');
  const x = ehId(t) ? await dados(env).porToken(t) : null;
  const i = x?.idioma ?? 'pt', f = falas[i], n = crypto.randomUUID();
  const mostrar = (titulo: string, texto: string, botao = '', status = 200) => new Response(`<!doctype html><html lang="${i === 'en' ? 'en' : 'pt-BR'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>${h(titulo)} | IndMeth</title><link rel="icon" href="/favicon.svg"><style nonce="${n}">@font-face{font-family:Nunito;src:url(/marca/nunito.woff2) format("woff2");font-weight:200 1000}:root{color-scheme:only light}body{margin:0;min-height:100dvh;display:grid;align-content:center;justify-content:center;padding:24px;box-sizing:border-box;font:19px/1.5 Nunito,sans-serif;color:#0a1633}main{max-width:460px}img{width:180px}h1{font-size:38px;line-height:1.1;margin:30px 0 10px}button{font:inherit;font-weight:800;border:0;border-radius:27px;min-height:54px;padding:0 28px;background:#1f5ae4;color:#fff;cursor:pointer;margin:10px 0 20px}a{color:#1f5ae4}</style></head><body><main><img src="/marca/logo.svg" alt="IndMeth"><h1>${h(titulo)}</h1><p>${h(texto)}</p>${botao ? `<form method="post"><button>${h(botao)}</button></form>` : `<p><a href="${casaPublicacoes[i]}">${h(f.voltar)}</a></p>`}</main></body></html>`, { status, headers: cabecas(n) });
  if (!x || (oQue === 'confirmar' && x.estado === 'saiu')) return mostrar(f.velho, '', '', 404);
  const [titulo, texto, botao, feito, fim] = f[oQue];
  if (pedido.method === 'POST') { await dados(env).mudarAssinante(x.token, oQue === 'sair' ? 'saiu' : 'ativo'); return mostrar(feito, fim); }
  if (pedido.method !== 'GET') return erro(405, 'Método não aceito.');
  return x.estado === (oQue === 'sair' ? 'saiu' : 'ativo') ? mostrar(feito, fim) : mostrar(titulo, texto, botao);
};

export const enviarNovidades = async (env: Ambiente) => {
  if (!env.RESEND_API_KEY) return;
  const l = await dados(env).lote(POR_VEZ, POR_DIA);
  if (!l) return;
  for (const x of l.assinantes) {
    const en = x.idioma === 'en', p = nasLinguas(l.publicacao, x.idioma), sair = enlace(env, x, 'sair');
    const site = `${env.SITE}${casaPublicacoes[x.idioma]}#p-${l.publicacao.id.slice(0, 8)}`;
    const ler = en ? 'Read on the site' : 'Ler no site', pare = en ? 'Unsubscribe' : 'Sair da lista';
    const m: Mensagem = {
      from: de(x.idioma), to: [x.email], reply_to: caixa(x.idioma), subject: p.titulo,
      headers: { 'List-Unsubscribe': `<${sair}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
      html: carta(x.idioma, [`<strong style="font-size:21px;line-height:27px">${seguro(p.titulo)}</strong>`, ...p.texto.split(/\n{2,}/).map((t) => seguro(t).replace(/\n/g, '<br>')), `${a(site, ler)}${l.publicacao.link ? ` · ${a(l.publicacao.link, 'LinkedIn')}` : ''}`, `<span style="font-size:13px">${en ? 'You’re receiving this because you subscribed at indmeth.com.br.' : 'Você recebe este e-mail porque assinou em indmeth.com.br.'} ${a(sair, pare)}</span>`], env.SITE),
      text: [p.titulo, p.texto, `${ler}: ${site}`, `${pare}: ${sair}`].join('\n\n'),
    };
    // Parou de aceitar: espera a próxima rodada.
    if (!(await mandar(env, `post-${l.publicacao.id}-${x.id}`, m).catch(() => false))) return;
    await dados(env).anotarEnvio(l.publicacao.id, x.id);
    await new Promise((ok) => setTimeout(ok, env.PAUSA ?? 550)); // o Resend aceita dois por segundo
  }
};

const nomes = { ativo: 'Confirmados', pendente: 'Aguardando confirmação', saiu: 'Saíram' } as const;
const seloDe = (x: Assinante) => `<span class="selo ${x.estado === 'ativo' ? 'bom' : x.estado === 'pendente' ? 'aviso' : ''}">${{ ativo: 'Confirmado', pendente: 'Aguardando', saiu: 'Saiu' }[x.estado]}</span>`;
export const assinantes = async (busca: URLSearchParams, forma: URLSearchParams | null, env: Ambiente, quem: Quem) => {
  const d = dados(env);
  if (forma) {
    const i = limpo(forma, 'id');
    if (!ehId(i)) return erro(400, 'Assinante inválido.');
    await d.apagarAssinante(i);
    await d.anotar(quem.email, 'assinante', '', 'Assinante apagado');
    return ir('/portal/assinantes');
  }
  if (busca.has('id')) {
    const i = busca.get('id'), x = ehId(i) ? await d.assinante(i) : null;
    if (!x) return erro(404, 'Assinante não encontrado.');
    const recebeu = await d.recebeu(x.id);
    return pagina({ titulo: x.email, quem, aqui: '/assinantes', corpo: `${topo(x.email, seloDe(x), h(`Desde ${dia(x.criado)} · ${x.idioma === 'en' ? 'inglês' : 'português'}`))}<section class="cartao"><h2>O que recebeu</h2>${recebeu.length ? `<ul class="lista">${recebeu.map((p) => `<li><a data-janela href="/portal/publicacoes?id=${p.id}"><span class="txt"><b>${h(p.titulo_pt)}</b><small>${h(new Date(p.quando).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'long' }))}</small></span></a></li>`).join('')}</ul>` : vazio('Nenhuma newsletter enviada para este e-mail.')}</section><form method="post" action="/portal/assinantes"><input type="hidden" name="id" value="${x.id}"><div class="rodape"><button class="risco leve" data-confirma="Apagar este assinante e o histórico de envios?">${icone('apagar')}Apagar</button></div></form>` });
  }
  const todos = await d.assinantes();
  const em = (e: string) => todos.filter((x) => x.estado === e);
  return pagina({ titulo: 'Assinantes', quem, aqui: '/assinantes', corpo: `${topo('Assinantes', `<label class="filtro">${icone('buscar')}<input type="search" data-filtra="tbody tr" placeholder="Filtrar" aria-label="Filtrar assinantes"></label>`, 'Quem pediu para receber as publicações por e-mail.')}<div class="cifras">${cifra(em('ativo').length, 'confirmados', '', 'certo')}${cifra(em('pendente').length, 'aguardando confirmação', '', 'programa')}${cifra(em('saiu').length, 'saíram', '', 'sair')}</div>
${todos.length ? `<div class="chips" data-chips="tbody tr"><button type="button" aria-pressed="true" data-chip="">Todos ${todos.length}</button>${Object.entries(nomes).filter(([e]) => em(e).length).map(([e, n]) => `<button type="button" aria-pressed="false" data-chip="${e}">${n} ${em(e).length}</button>`).join('')}</div><section class="cartao sem-margem"><table class="tabela"><thead><tr><th>E-mail</th><th>Desde</th><th>Idioma</th><th>Situação</th></tr></thead><tbody>${todos.map((x) => `<tr data-grupo="${x.estado}" data-texto="${h(x.email)}"><td data-r="E-mail"><a data-janela href="/portal/assinantes?id=${x.id}">${h(x.email)}</a></td><td data-r="Desde">${h(dia(x.criado, 'pt', 'medium'))}</td><td data-r="Idioma">${x.idioma === 'en' ? 'Inglês' : 'Português'}</td><td data-r="Situação">${seloDe(x)}</td></tr>`).join('')}</tbody></table></section>` : vazio('Ninguém assinou ainda. O formulário fica na página inicial e em Publicações.')}` });
};
