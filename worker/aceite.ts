// Página do cliente: lê o orçamento pelo link, aceita, pede ajuste ou recusa. Sem senha: o link é o segredo.
import { empurrar } from './avisos.ts';
import { dados, type Orcamento } from './banco.ts';
import { entregar, type Ambiente } from './contato.ts';
import { carta, caixa, seguro } from './emails.ts';
import { conta, dinheiro, estiloFolha, fluxoDe, folhaOrcamento, ler, linkCliente, numeroDe, vencido } from './orcamentos.ts';
import { cabecas, dia, erro, h, limpo } from './tela.ts';

const t = {
  pt: {
    velho: ['Link não encontrado', 'Este orçamento não existe mais ou o link está incompleto. Fale com a gente em'], revisao: ['Orçamento em revisão', 'Estamos preparando uma nova versão. Ela chega no seu e-mail assim que ficar pronta.'],
    vencido: 'A validade deste orçamento terminou. Escreva para nós e atualizamos a proposta.', pdf: 'Salvar em PDF', responder: 'Sua resposta', nome: 'Seu nome', cargo: 'Cargo (opcional)', aceito: (n: string, v: string) => `Li e aceito o orçamento ${n}, no valor de ${v}.`,
    aceitar: 'Aceitar orçamento', outro: 'Quero pedir um ajuste ou recusar', conte: 'O que precisa mudar?', ajuste: 'Pedir ajuste', recusar: 'Recusar', falta: 'Preencha seu nome e marque a confirmação para aceitar.', faltaTexto: 'Preencha seu nome e conte o que precisa mudar.', tarde: 'Este orçamento mudou ou já foi respondido. Confira a versão atual abaixo.',
    feitoSim: (q: string, d: string) => `Aceito por ${q} em ${d}. Obrigado! Entraremos em contato para combinar o início.`, feitoAjuste: 'Recebemos seu pedido de ajuste. A nova versão chega no seu e-mail.', feitoNao: 'Este orçamento foi recusado. Se mudar de ideia, escreva para nós.',
    mail: (n: string) => [`Orçamento ${n} aceito`, `Recebemos o seu aceite do orçamento ${n}.`, 'Vamos entrar em contato para combinar o início. O link abaixo guarda uma cópia do que foi aceito.', 'Ver o orçamento'],
  },
  en: {
    velho: ['Link not found', 'This quote no longer exists or the link is incomplete. Write to us at'], revisao: ['Quote under review', 'We are preparing a new version. It will arrive in your inbox as soon as it is ready.'],
    vencido: 'This quote has expired. Write to us and we will update it.', pdf: 'Save as PDF', responder: 'Your answer', nome: 'Your name', cargo: 'Job title (optional)', aceito: (n: string, v: string) => `I have read and accept quote ${n}, for ${v}.`,
    aceitar: 'Accept quote', outro: 'I’d like to request a change or decline', conte: 'What needs to change?', ajuste: 'Request a change', recusar: 'Decline', falta: 'Enter your name and tick the confirmation to accept.', faltaTexto: 'Enter your name and tell us what needs to change.', tarde: 'This quote has changed or was already answered. See the current version below.',
    feitoSim: (q: string, d: string) => `Accepted by ${q} on ${d}. Thank you! We’ll be in touch to agree on a start date.`, feitoAjuste: 'We received your change request. The new version will arrive in your inbox.', feitoNao: 'This quote was declined. If you change your mind, write to us.',
    mail: (n: string) => [`Quote ${n} accepted`, `We received your acceptance of quote ${n}.`, 'We’ll be in touch to agree on a start date. The link below keeps a copy of what was accepted.', 'View the quote'],
  },
};

const estilo = `@font-face{font-family:Nunito;src:url(/marca/nunito.woff2) format("woff2");font-weight:200 1000}:root{color-scheme:only light;--noite:#0a1633;--azul:#1f5ae4;--linha:#d5deec}*{box-sizing:border-box}body{margin:0;background:#e8f1fc;color:var(--noite);font:17px/1.5 Nunito,"Trebuchet MS",sans-serif;-webkit-text-size-adjust:100%}main{max-width:820px;margin:0 auto;padding:16px}main>div.folha{margin:16px 0;border-radius:20px;overflow-wrap:anywhere}p{margin:0 0 12px}h1{font-size:28px;line-height:1.15;margin:24px 0 12px}h2{font-size:22px;margin:0 0 12px}.caixa{background:#fff;border-radius:20px;padding:24px;margin:16px 0}.aviso{background:#0a1633;color:#fff;font-weight:700}.aviso p{margin:0}.ruim{background:#ffe3e3;color:#7a0000}label{display:block;font-weight:700;margin:0 0 16px}input,textarea{display:block;width:100%;margin-top:4px;min-height:52px;padding:10px 14px;font:inherit;font-weight:500;color:inherit;background:#fff;border:1px solid #93a3bf;border-radius:12px}textarea{min-height:120px}label.marca{display:flex;gap:12px;align-items:flex-start}.marca input{width:26px;height:26px;min-height:0;margin:0;flex:none;accent-color:var(--azul)}button{font:inherit;font-weight:800;border:0;border-radius:26px;min-height:52px;padding:0 26px;background:var(--azul);color:#fff;cursor:pointer}.claro{background:#e8f1fc;color:var(--noite)}.pdf{background:#fff}.botoes{display:flex;flex-wrap:wrap;gap:12px}summary{cursor:pointer;font-weight:800;min-height:44px;padding:10px 0}a{color:var(--azul)}:focus-visible{outline:3px solid #22cbea;outline-offset:2px}.linha{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:0 16px}@media print{body{background:#fff}main{max-width:none;padding:0}main>div.folha{border-radius:0;margin:0}}`;

export const mostrar = (i: 'pt' | 'en', titulo: string, corpo: string, status = 200, extra = '') => {
  const n = crypto.randomUUID();
  // O aviso de leitura sai por script: leitores automáticos de e-mail abrem o link, mas não contam como leitura.
  return new Response(`<!doctype html><html lang="${i === 'en' ? 'en' : 'pt-BR'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><meta name="color-scheme" content="only light"><title>${h(titulo)} | IndMeth</title><link rel="icon" href="/favicon.svg"><style nonce="${n}">${estiloFolha}${estilo}${extra}</style></head><body><main>${corpo}</main><script nonce="${n}">document.querySelector('[data-pdf]')?.addEventListener('click',()=>print());if(document.querySelector('[data-novo]'))setTimeout(()=>fetch(location.href,{method:'POST',body:new URLSearchParams({acao:'visto'})}).catch(()=>{}),1500);document.querySelectorAll('form').forEach(f=>f.addEventListener('submit',e=>{if(f.dataset.foi)e.preventDefault();f.dataset.foi='1'}))</script></body></html>`, { status, headers: cabecas(n) });
};
const quando = (q: string, i: 'pt' | 'en') => dia(new Date(Date.parse(q) - 10_800_000).toISOString().slice(0, 10), i);

const tela = (o: Orcamento, aviso = '', status = 200) => {
  const f = ler(o), i = f.idioma, x = t[i], z = fluxoDe(o), passou = vencido(o), r = z.resposta, valor = dinheiro(conta(f).total, f);
  if (o.estado === 'rascunho') return mostrar(i, x.revisao[0], `<h1>${x.revisao[0]}</h1><p>${x.revisao[1]}</p><p><a href="mailto:${caixa(i)}">${caixa(i)}</a></p>`, status);
  const feito = o.estado === 'aceito' ? (r ? x.feitoSim(r.nome, quando(r.quando, i)) : '') : o.estado === 'ajuste' ? x.feitoAjuste : o.estado === 'recusado' ? x.feitoNao : '';
  const nome = `<div class="linha"><label>${x.nome}<input name="nome" maxlength="120" autocomplete="name" required></label><label>${x.cargo}<input name="cargo" maxlength="120" autocomplete="organization-title"></label></div>`, rev = `<input type="hidden" name="revisao" value="${z.revisao ?? 1}">`;
  const resposta = o.estado !== 'enviado' ? '' : passou ? `<div class="caixa"><p>${x.vencido}</p><a href="mailto:${caixa(i)}">${caixa(i)}</a></div>` : `<div class="caixa tela"><h2>${x.responder}</h2><form method="post">${rev}${nome}<label class="marca"><input type="checkbox" name="li" value="1" required><span>${h(x.aceito(numeroDe(o), valor))}</span></label><button name="acao" value="aceitar">${x.aceitar}</button></form><details><summary>${x.outro}</summary><form method="post">${rev}${nome}<label>${x.conte}<textarea name="texto" maxlength="2000" required></textarea></label><div class="botoes"><button name="acao" value="ajuste">${x.ajuste}</button><button class="claro" name="acao" value="recusar" formnovalidate>${x.recusar}</button></div></form></details></div>`;
  return mostrar(i, numeroDe(o), `${feito ? `<div class="caixa aviso tela" role="status"><p>${h(feito)}</p></div>` : ''}${aviso ? `<div class="caixa ruim tela" role="alert"><p>${h(aviso)}</p></div>` : ''}<div class="tela botoes"${o.estado === 'enviado' && !z.visto ? ' data-novo' : ''}><button type="button" class="claro pdf" data-pdf>${x.pdf}</button></div>${folhaOrcamento(o)}${resposta}`, status);
};

export const orcamentoDoCliente = async (pedido: Request, env: Ambiente, depois: (p: Promise<unknown>) => void) => {
  const u = new URL(pedido.url), envia = pedido.method === 'POST';
  if (!envia && pedido.method !== 'GET' && pedido.method !== 'HEAD') return erro(405, 'Método não aceito.');
  if (!(await env.LIMITE_SITE.limit({ key: `orc:${pedido.headers.get('CF-Connecting-IP') ?? 'sem-ip'}` })).success) return erro(429, 'Muitas tentativas. Espere um minuto. / Too many attempts. Wait a minute.');
  const token = u.searchParams.get('t') ?? '', d = dados(env), o = /^[\da-f]{64}$/.test(token) ? await d.orcamentoPorLink(token) : null;
  if (!o) return mostrar('pt', t.pt.velho[0], `<h1>${t.pt.velho[0]}</h1><p>${t.pt.velho[1]} <a href="mailto:${caixa('pt')}">${caixa('pt')}</a>.</p>`, 404);
  if (!envia) return tela(o);
  if (pedido.headers.get('Origin') !== u.origin) return erro(403, 'Pedido recusado.');
  const c = new URLSearchParams((await pedido.text()).slice(0, 20_000)), acao = limpo(c, 'acao'), f = ler(o), x = t[f.idioma], z = fluxoDe(o);
  if (acao === 'visto') { if (o.estado === 'enviado' && !z.visto) { await d.mudarFluxo(o.id, 'enviado', { visto: new Date().toISOString() }); depois(empurrar(env)); await d.anotar('Cliente', 'orcamento', o.id, 'Abriu o orçamento'); } return new Response(null, { status: 204 }); }
  const sim = acao === 'aceitar', nao = acao === 'recusar', nome = limpo(c, 'nome', 120), cargo = limpo(c, 'cargo', 120), texto = limpo(c, 'texto', 2000);
  if (!sim && !nao && acao !== 'ajuste') return erro(400, 'Ação inválida.');
  if (sim && vencido(o)) return tela(o, x.vencido, 409);
  if (sim && (!nome || !c.has('li'))) return tela(o, x.falta, 400);
  if (acao === 'ajuste' && (!nome || !texto)) return tela(o, x.faltaTexto, 400);
  const quem = nome || f.para, foi = await d.responderOrcamento(o.id, Number(c.get('revisao')) || 1, { quando: new Date().toISOString(), nome: quem, cargo, texto, sim }, nao);
  if (!foi) return tela((await d.orcamentoPorLink(token)) ?? o, x.tarde, 409);
  const dito = sim ? 'aceitou' : nao ? 'recusou' : 'pediu ajuste em', nota = `${quem} ${dito} o orçamento ${numeroDe(o)}`;
  await d.anotar('Cliente', 'orcamento', o.id, nota, texto); depois(empurrar(env));
  const casa = `${env.SITE.replace('://', '://portal.')}/portal/${sim && foi.servico ? `servicos?id=${foi.servico}` : `orcamentos?id=${o.id}`}`, linhas = [`${nota}.`, `${f.para}: ${f.titulo}, ${dinheiro(conta(f).total, f)}.`, texto].filter(Boolean);
  depois(entregar(env, `resposta-${o.id}-${z.revisao ?? 1}-${acao}`, { from: 'Portal IndMeth <site@indmeth.com.br>', to: [caixa('pt')], reply_to: z.para || caixa('pt'), subject: `Orçamento ${o.numero}: ${sim ? 'aceito' : nao ? 'recusado' : 'ajuste pedido'}`, text: [...linhas, casa].join('\n\n'), html: carta('pt', [...linhas.map(seguro), `<a href="${casa}" style="color:#1F5AE4">${sim ? 'Abrir o serviço' : 'Abrir no portal'}</a>`], env.SITE) }));
  if (sim && z.para) { const [assunto, a, b, ver] = x.mail(numeroDe(o)), url = linkCliente(env, o); depois(entregar(env, `aceite-${o.id}-${z.revisao ?? 1}`, { from: `IndMeth <${caixa(f.idioma)}>`, to: [z.para], reply_to: caixa(f.idioma), subject: assunto, text: [a, b, url].join('\n\n'), html: carta(f.idioma, [seguro(a), b, `<a href="${url}" style="color:#1F5AE4">${ver}</a>`], env.SITE) })); }
  return new Response(null, { status: 303, headers: { Location: `/orcamento?t=${token}`, 'Cache-Control': 'no-store' } });
};
