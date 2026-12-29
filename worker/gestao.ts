// Programação da IA, histórico e ajustes.
import { dados, type Programa } from './banco.ts';
import type { Ambiente } from './contato.ts';
import { autorizados } from './entrada.ts';
import { lerFontes, modelos, tipos } from './ia.ts';
import { escolherPagina, lerLigacao, linkedinPronto } from './linkedin.ts';
import { campo, dia, erro, escolha, h, icone, ir, limpo, linhaTempo, pagina, topo } from './tela.ts';

const semana = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const programa = async (_b: URLSearchParams, forma: URLSearchParams | null, env: Ambiente, quem: string) => {
  const d = dados(env);
  if (forma) {
    const fontes = limpo(forma, 'fontes', 3000).split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 12);
    for (const f of fontes) { try { if (new URL(f).protocol !== 'https:') throw 0; } catch { return erro(400, `Endereço de fonte inválido: ${f}`); } }
    const p: Programa = { ligada: forma.has('ligada'), antes: Math.min(6, Math.max(0, Number(limpo(forma, 'antes')) || 0)), dias: semana.map((_, i) => ({ tipo: limpo(forma, `tipo${i}`) in tipos ? limpo(forma, `tipo${i}`) : '', tema: limpo(forma, `tema${i}`, 300), hora: /^\d\d:\d\d$/.test(limpo(forma, `hora${i}`)) ? limpo(forma, `hora${i}`) : '09:00' })) };
    if (p.dias.some((x) => x.tipo === 'livre' && !x.tema)) return erro(400, 'No tema livre, escreva a orientação do dia.');
    const antes = await d.programa();
    await d.gravarAjuste('programa', JSON.stringify(p));
    await d.gravarAjuste('fontes', fontes.length ? JSON.stringify(fontes) : '');
    await d.gravarAjuste('modelo', limpo(forma, 'modelo') in modelos ? limpo(forma, 'modelo') : '');
    await d.anotar(quem, 'ajuste', '', antes.ligada === p.ligada ? 'Programação atualizada' : p.ligada ? 'Programação ligada' : 'Programação desligada');
    await d.agendar();
    return ir('/portal/programa');
  }
  const [p, fontes, modelo] = await Promise.all([d.programa(), d.ajuste('fontes'), d.ajuste('modelo')]);
  const ordem = [1, 2, 3, 4, 5, 6, 0];
  return pagina({ titulo: 'Programação', quem, aqui: '/programa', corpo: `${topo('Programação', '', 'A IA prepara os rascunhos nos dias escolhidos. Você revisa, aprova e só então eles saem.')}
${env.ANTHROPIC_API_KEY ? '' : `<p class="faixa">${icone('alerta')}<span>Falta a chave da IA. <a href="/portal/ajustes">Ver em Ajustes</a></span></p>`}
<form method="post" action="/portal/programa"><section class="cartao"><label class="chave grande"><input type="checkbox" name="ligada" value="1"${p.ligada ? ' checked' : ''}><span>Preparar rascunhos sozinha<small>Cada rascunho pronto avisa em contato@indmeth.com.br.</small></span></label>
<div class="semana">${ordem.map((i) => `<fieldset><legend>${semana[i]}</legend>${escolha(`tipo${i}`, 'Assunto', { '': 'Não gerar', ...tipos }, p.dias[i].tipo)}${campo(`tema${i}`, 'Orientação', p.dias[i].tema, 'text', 'placeholder="Opcional"')}${campo(`hora${i}`, 'Hora de sair', p.dias[i].hora, 'time')}</fieldset>`).join('')}</div></section>
<section class="cartao"><div class="grade">${escolha('antes', 'Preparar com antecedência de', { 0: 'No próprio dia', 1: '1 dia', 2: '2 dias', 3: '3 dias', 5: '5 dias' }, String(p.antes))}${escolha('modelo', 'Modelo da IA', modelos, modelo || 'claude-opus-5-6')}</div><details><summary>Fontes das notícias comentadas</summary>${campo('fontes', 'Endereços RSS, um por linha', lerFontes(fontes).join('\n'), 'longo', 'rows="5"')}</details></section>
<div class="rodape"><button>Salvar</button></div></form>` });
};

const assuntos = { '': 'Tudo', cliente: 'Clientes', orcamento: 'Orçamentos', publicacao: 'Publicações', assinante: 'Assinantes', ajuste: 'Ajustes' } as const;
export const historico = async (busca: URLSearchParams, _f: URLSearchParams | null, env: Ambiente, quem: string) => {
  const t = (busca.get('tipo') ?? '') in assuntos ? busca.get('tipo') ?? '' : '';
  const l = await dados(env).historico('', t, 200);
  const para = (x: (typeof l)[number]) => (!x.ref ? '' : x.tipo === 'cliente' ? `/portal/clientes?ficha=${encodeURIComponent(x.ref)}` : x.tipo === 'orcamento' ? `/portal/orcamentos?id=${x.ref}` : x.tipo === 'publicacao' ? `/portal/publicacoes?id=${x.ref}` : '');
  const dias = new Map<string, typeof l>();
  for (const x of l) { const k = new Date(x.quando - 3 * 3_600_000).toISOString().slice(0, 10); dias.set(k, [...(dias.get(k) ?? []), x]); }
  return pagina({ titulo: 'Histórico', quem, aqui: '/historico', corpo: `${topo('Histórico', '', 'O que foi feito no portal, por quem e quando.')}<nav class="chips">${Object.entries(assuntos).map(([k, n]) => `<a href="/portal/historico${k ? `?tipo=${k}` : ''}"${k === t ? ' aria-current="true"' : ''}>${n}</a>`).join('')}</nav>
${[...dias].map(([d, xs]) => `<section class="cartao"><h2>${h(dia(d))}</h2><ul class="lista">${xs.map((x) => { const u = para(x), c = `<time>${new Date(x.quando).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' })}</time><span class="txt"><b>${h(x.texto)}</b><small>${h(assuntos[x.tipo as keyof typeof assuntos] ?? '')} · ${h(x.quem)}</small></span>`; return `<li>${u ? `<a data-janela href="${h(u)}">${c}</a>` : `<div class="linha">${c}</div>`}</li>`; }).join('')}</ul></section>`).join('') || `<section class="cartao">${linhaTempo([])}</section>`}` });
};

const avisos: Record<string, [string, string]> = { ligado: ['bom', 'LinkedIn conectado.'], recusado: ['ruim', 'O acesso não foi liberado no LinkedIn.'], vencido: ['ruim', 'O pedido venceu. Conecte de novo.'], sempagina: ['ruim', 'Esta conta do LinkedIn não administra nenhuma página.'], falhou: ['ruim', 'O LinkedIn não completou a ligação. Confira se o acesso Community Management foi aprovado.'] };
export const ajustes = async (busca: URLSearchParams, forma: URLSearchParams | null, env: Ambiente, quem: string) => {
  const d = dados(env);
  if (forma) {
    const acao = limpo(forma, 'acao');
    if (acao === 'desligar') { await d.gravarAjuste('linkedin', ''); await d.anotar(quem, 'ajuste', '', 'LinkedIn desconectado'); return ir('/portal/ajustes'); }
    if (acao === 'pagina') return (await escolherPagina(env, limpo(forma, 'pagina', 30))) ? ir('/portal/ajustes') : erro(400, 'Página não encontrada.');
    return erro(400, 'Ação inválida.');
  }
  const l = await lerLigacao(env, d), aviso = avisos[busca.get('linkedin') ?? ''];
  const item = (nome: string, ok: boolean, texto: string, extra = '') => `<li><span class="luz${ok ? ' acesa' : ''}"></span><span class="txt"><b>${nome}</b><small>${texto}</small></span>${extra}</li>`;
  const segredo = (n: string) => `Falta ${n} nos segredos da Cloudflare.`;
  return pagina({ titulo: 'Ajustes', quem, aqui: '/ajustes', corpo: `${topo('Ajustes')}${aviso ? `<p class="alerta ${aviso[0]}">${aviso[1]}</p>` : ''}
<section class="cartao"><h2>LinkedIn</h2>${l ? `<p>Conectado${l.pagina.nome ? ` à página <b>${h(l.pagina.nome)}</b>` : ''}. O acesso vale até ${h(dia(new Date(l.renovaAte ?? l.vence).toISOString().slice(0, 10)))}${l.renova ? ' e se renova sozinho até lá' : ''}.</p>${l.paginas.length > 1 || !l.pagina.id ? `<form method="post" action="/portal/ajustes">${escolha('pagina', 'Página que recebe as publicações', { ...(l.pagina.id ? {} : { '': 'Escolha' }), ...Object.fromEntries(l.paginas.map((p) => [p.id, p.nome])) }, l.pagina.id)}<button name="acao" value="pagina">Usar esta página</button></form>` : ''}<form method="post" action="/portal/ajustes" class="acoes"><a class="botao claro" href="/portal/linkedin/conectar">Renovar o acesso</a><button class="risco leve" name="acao" value="desligar" data-confirma="Desconectar o LinkedIn? As publicações aprovadas deixam de sair sozinhas.">Desconectar</button></form>` : linkedinPronto(env) ? `<p>Entre com a conta que administra a página da IndMeth e autorize.</p><a class="botao" href="/portal/linkedin/conectar">Conectar o LinkedIn</a>` : `<p>Para publicar com um clique, o LinkedIn exige um aplicativo aprovado para a empresa:</p><ol class="passos"><li>Crie o aplicativo em <a href="https://www.linkedin.com/developers/apps/new" target="_blank" rel="noopener">linkedin.com/developers</a>, ligado à página da IndMeth, e confirme a página em <b>Settings</b>.</li><li>Em <b>Products</b>, peça <b>Community Management API</b> e responda ao formulário.</li><li>Em <b>Auth</b>, inclua o endereço de retorno <code>${h(env.SITE.replace('://', '://portal.'))}/portal/linkedin/volta</code></li><li>Na Cloudflare, guarde <b>LINKEDIN_CLIENT_ID</b> e <b>LINKEDIN_CLIENT_SECRET</b> como segredos do projeto indmeth.</li></ol>`}</section>
<section class="cartao"><h2>Serviços</h2><ul class="estado">${item('Textos com IA', !!env.ANTHROPIC_API_KEY, env.ANTHROPIC_API_KEY ? 'Claude, da Anthropic' : segredo('ANTHROPIC_API_KEY'))}${item('Imagens com IA', !!env.AI, env.AI ? 'Cloudflare, com cota gratuita por dia' : 'Desligadas')}${item('E-mails', !!env.RESEND_API_KEY, env.RESEND_API_KEY ? 'Resend, até 100 por dia' : segredo('RESEND_API_KEY'))}${item('Antirrobô do formulário', !!env.TURNSTILE_SECRET, env.TURNSTILE_SECRET ? 'Turnstile, da Cloudflare' : segredo('TURNSTILE_SECRET'))}</ul></section>
<section class="cartao"><h2>Quem entra no portal</h2><ul class="estado">${autorizados(env).map((e) => item(h(e), true, e === quem ? 'Você' : 'Autorizado')).join('')}</ul><p class="nota">Para incluir alguém, coloque o e-mail no segredo PORTAL_EMAILS, na Cloudflare, separado por vírgula.</p></section>
<section class="cartao so-cel"><form method="post" action="/portal/sair" data-solto><button class="claro">${icone('sair')}Sair do portal</button></form></section>` });
};
