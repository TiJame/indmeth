// Página da avaliação: o cliente dá uma nota ao serviço pelo link, uma vez. Sem senha: o link é o segredo.
import { empurrar } from './avisos.ts';
import { dados, type DadosServico } from './banco.ts';
import { lerUm } from './clientes.ts';
import type { Ambiente } from './contato.ts';
import { caixa } from './emails.ts';
import { mostrar } from './aceite.ts';
import { erro, h, limpo } from './tela.ts';

const t = {
  pt: { titulo: 'Como foi o serviço?', velho: 'Este link não existe mais ou está incompleto. Fale com a gente em', cedo: 'A avaliação abre quando o serviço termina.', nota: 'Sua nota', notas: ['Péssimo', 'Ruim', 'Regular', 'Bom', 'Excelente'], nome: 'Seu nome', texto: 'O que foi bem e o que podemos melhorar? (opcional)', enviar: 'Enviar avaliação', falta: 'Escolha a nota e escreva seu nome.', obrigado: 'Obrigado!', feito: 'Recebemos a sua avaliação.', uso: 'Só a equipe da IndMeth vê a sua resposta.' },
  en: { titulo: 'How did we do?', velho: 'This link no longer exists or is incomplete. Write to us at', cedo: 'Feedback opens when the service is finished.', nota: 'Your rating', notas: ['Very poor', 'Poor', 'Fair', 'Good', 'Excellent'], nome: 'Your name', texto: 'What went well and what can we improve? (optional)', enviar: 'Send feedback', falta: 'Choose a rating and enter your name.', obrigado: 'Thank you!', feito: 'We received your feedback.', uso: 'Only the IndMeth team sees your answer.' },
};
const estilo = '.notas{border:0;padding:0;margin:0 0 16px;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}.notas legend{font-weight:700;margin-bottom:8px;padding:0}.notas label{margin:0;position:relative}.notas input{position:absolute;opacity:0;width:100%;height:100%;min-height:0;margin:0;cursor:pointer}.notas span{display:grid;place-items:center;align-content:center;min-height:84px;padding:4px;border-radius:16px;background:#e8f1fc;text-align:center;font-size:14px}.notas b{font-size:28px;line-height:1.2}.notas :checked+span{background:var(--azul);color:#fff}.notas :focus-visible+span{outline:3px solid #22cbea;outline-offset:2px}';
export const avaliacao = async (pedido: Request, env: Ambiente, depois: (p: Promise<unknown>) => void) => {
  const u = new URL(pedido.url), envia = pedido.method === 'POST';
  if (!envia && pedido.method !== 'GET' && pedido.method !== 'HEAD') return erro(405, 'Método não aceito.');
  if (!(await env.LIMITE_SITE.limit({ key: `ava:${pedido.headers.get('CF-Connecting-IP') ?? 'sem-ip'}` })).success) return erro(429, 'Muitas tentativas. Espere um minuto. / Too many attempts. Wait a minute.');
  const token = u.searchParams.get('t') ?? '', d = dados(env), s = /^[\da-f]{64}$/.test(token) ? await d.servicoPorLink(token) : null;
  const c = s && (await lerUm(env, s.cliente)), i = c?.idioma === 'en' ? 'en' : 'pt', x = t[i];
  const tela = (corpo: string, status = 200) => mostrar(i, x.titulo, `<p><img src="/marca/logo.svg" alt="IndMeth" width="170"></p>${corpo}`, status, estilo);
  if (!s) return tela(`<h1>${x.titulo}</h1><p>${x.velho} <a href="mailto:${caixa(i)}">${caixa(i)}</a>.</p>`, 404);
  if ((JSON.parse(s.dados) as DadosServico).feedback) return tela(`<h1>${x.obrigado}</h1><p>${x.feito}</p>`);
  if (s.fase !== 'finalizado') return tela(`<h1>${x.titulo}</h1><p>${x.cedo}</p>`, 409);
  const forma = (aviso = '') => tela(`<h1>${x.titulo}</h1><p>${h(s.titulo)}</p>${aviso ? `<div class="caixa ruim" role="alert"><p>${aviso}</p></div>` : ''}<div class="caixa"><form method="post"><fieldset class="notas"><legend>${x.nota}</legend>${x.notas.map((n, k) => `<label><input type="radio" name="nota" value="${k + 1}" required><span><b>${k + 1}</b>${n}</span></label>`).join('')}</fieldset><label>${x.nome}<input name="nome" maxlength="120" autocomplete="name" value="${h(c?.nome)}" required></label><label>${x.texto}<textarea name="texto" maxlength="2000"></textarea></label><button>${x.enviar}</button></form></div><p>${x.uso}</p>`, aviso ? 400 : 200);
  if (!envia) return forma();
  if (pedido.headers.get('Origin') !== u.origin) return erro(403, 'Pedido recusado.');
  const f = new URLSearchParams((await pedido.text()).slice(0, 20_000)), nota = Number(limpo(f, 'nota', 2)), nome = limpo(f, 'nome', 120);
  if (!Number.isInteger(nota) || nota < 1 || nota > 5 || !nome) return forma(x.falta);
  await d.avaliar(s.id, { quando: new Date().toISOString(), nota, nome, texto: limpo(f, 'texto', 2000) });
  depois(empurrar(env));
  return new Response(null, { status: 303, headers: { Location: `/avaliacao?t=${token}`, 'Cache-Control': 'no-store' } });
};
