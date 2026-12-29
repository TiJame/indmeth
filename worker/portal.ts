// Portal da equipe: portal.indmeth.com.br. Cada tela é uma função; esta é a porta única, com entrada e origem conferidas.
import { acessos, grafico } from './acessos.ts';
import { agenda, eventos, linhaEvento } from './agenda.ts';
import { dados, hoje, maisDias } from './banco.ts';
import { notificacoes } from './avisos.ts';
import { clientes, linhaCliente } from './clientes.ts';
import { cronograma } from './cronograma.ts';
import type { Ambiente } from './contato.ts';
import { chaveSessao, entrada, quemEntrou, sair } from './entrada.ts';
import { aberto, fases, ordem } from './fases.ts';
import { ajustes, logs, programa } from './gestao.ts';
import { aceitarConvite, perfil, usuarios } from './usuarios.ts';
import { conectar, lerLigacao, voltar } from './linkedin.ts';
import { assinantes, enviarNovidades } from './newsletter.ts';
import { linhaOrcamento, orcamentos, somar } from './orcamentos.ts';
import { contexto, faixaServico, linhaServico, servicos } from './servicos.ts';
import { linhaPost, publicacoes } from './pauta.ts';
import { cifra, criar, dia, ehId, erro, h, icone, ir, linhaTempo, manifesto, pagina, servico, topo, minimo, semNivel, vazio, type Quem } from './tela.ts';

const inicio = async (env: Ambiente, quem: Quem) => {
  const d = dados(env), h0 = hoje(), c = await contexto(env);
  const [r, orcs, posts, passado, visitas, ligado, naoLidas] = await Promise.all([d.resumo(), d.orcamentos(), d.publicacoes(false, 200), quem.nivel > 2 ? d.historico('', '', 8) : [], d.acessos(14), lerLigacao(env, d), d.naoLidas(quem.email)]);
  const vivos = c.servicos.filter(aberto), novos = vivos.filter((s) => s.sub === 'nao_iniciado'), apertados = vivos.filter((s) => ['atrasado', 'urgente', 'atencao'].includes(faixaServico(s, c))).sort((a, b) => ['atrasado', 'urgente', 'atencao'].indexOf(faixaServico(a, c)) - ['atrasado', 'urgente', 'atencao'].indexOf(faixaServico(b, c))), atrasados = apertados.filter((s) => faixaServico(s, c) === 'atrasado').length;
  const perto = (await eventos(env, quem, hoje(60), maisDias(h0, 7))).filter((e) => !e.feito && (e.data >= h0 || e.tipo === 'compromisso')).slice(0, 9);
  const rever = posts.filter((p) => ['rascunho', 'falhou'].includes(p.estado) || (p.estado === 'aprovada' && (p.erro || (!ligado && p.data <= h0)))).slice(0, 4);
  const porFase = ordem.filter((f) => f !== 'cancelado').map((f) => [f, vivos.filter((s) => s.fase === f).length] as const), maior = Math.max(1, ...porFase.map(([, n]) => n));
  const mapa = new Map(visitas.porDia.map((x) => [x.dia, x])), enviados = orcs.filter((o) => o.estado === 'enviado');
  const vence = ligado && !ligado.renova && ligado.vence < Date.now() + 7 * 86_400_000, hora = Number(new Date(Date.now() - 3 * 3_600_000).toISOString().slice(11, 13));
  const secao = (titulo: string, corpo: string, para = '') => `<section class="cartao"><h2>${titulo}${para ? `<a href="${para}">Ver tudo</a>` : ''}</h2>${corpo}</section>`, servicosDe = (l: typeof vivos) => `<ul class="lista">${l.slice(0, 6).map((s) => linhaServico(s, c)).join('')}</ul>`;
  return pagina({ titulo: 'Início', quem, aqui: '', corpo: `${topo((hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite') + (quem.nome ? `, ${quem.nome.split(' ')[0]}` : ''), '', h(dia(h0).replace(/^./, (x) => x.toUpperCase())))}
${vence && quem.nivel > 2 ? `<p class="faixa">${icone('alerta')}<span>O acesso ao LinkedIn vence em ${h(dia(new Date(ligado.vence).toISOString().slice(0, 10)))}. <a href="/portal/ajustes">Renovar</a></span></p>` : ''}
<div class="cifras">${cifra(novos.length, novos.length === 1 ? 'solicitação nova' : 'solicitações novas', '/portal/servicos', 'servicos')}${cifra(vivos.length, `${vivos.length === 1 ? 'serviço aberto' : 'serviços abertos'}${atrasados ? `, ${atrasados} em atraso` : ''}`, '/portal/servicos?ver=prazo', 'projeto')}${quem.nivel < 2 ? '' : cifra(somar(enviados), `em ${enviados.length} ${enviados.length === 1 ? 'orçamento aberto' : 'orçamentos abertos'}`, '/portal/orcamentos', 'orcamentos')}${cifra(r.revisar, r.revisar === 1 ? 'publicação para revisar' : 'publicações para revisar', '/portal/publicacoes?ver=lista', 'publicacoes')}${quem.nivel < 2 ? cifra(naoLidas, naoLidas === 1 ? 'aviso não lido' : 'avisos não lidos', '/portal/notificacoes', 'sino') : cifra(r.pessoas, 'visitantes em 7 dias', '/portal/acessos?dias=7', 'acessos') + cifra(r.ativos, 'assinantes', '/portal/assinantes', 'assinantes')}</div>
<div class="painel-grade"><div>${novos.length ? secao('Solicitações novas', servicosDe(novos), '/portal/servicos') : ''}
${apertados.length ? secao('Pedem atenção', servicosDe(apertados.filter((s) => !novos.includes(s) || novos.length > 6)) || vazio('Só as solicitações acima.'), '/portal/servicos?ver=prazo') : ''}
${secao('Próximos dias', perto.length ? `<ul class="lista">${perto.map(linhaEvento).join('')}</ul>` : vazio('Nada marcado para os próximos dias.', '<a class="botao claro" data-janela href="/portal/agenda?novo">Marcar compromisso</a>'), '/portal/agenda')}
${rever.length ? secao('Publicações para revisar', `<ul class="lista">${rever.map(linhaPost).join('')}</ul>`, '/portal/publicacoes') : ''}</div>
<div>${secao('Serviços por fase', `<ol class="barras">${porFase.map(([f, n]) => `<li data-l="${Math.round((n / maior) * 100)}"><a href="/portal/servicos">${fases[f]}</a><b>${n}</b></li>`).join('')}</ol>`, '/portal/servicos')}${quem.nivel < 2 ? '' : secao('Visitantes, 14 dias', grafico(Array.from({ length: 14 }, (_, i) => hoje(13 - i)).map((x) => ({ dia: x, pessoas: mapa.get(x)?.pessoas ?? 0, paginas: mapa.get(x)?.paginas ?? 0 }))), '/portal/acessos')}${quem.nivel < 3 ? '' : secao('Últimas atividades', linhaTempo(passado), '/portal/logs')}</div></div>` });
};

/** Busca única em clientes, orçamentos, publicações e telas. */
const buscar = async (busca: URLSearchParams, _f: URLSearchParams | null, env: Ambiente, quem: Quem) => {
  const plano = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), q = plano((busca.get('q') ?? '').trim().slice(0, 80));
  if (q.length < 2) return pagina({ titulo: 'Busca', quem, corpo: `<ul class="lista">${criar.filter(([, , , n]) => (n ?? 1) <= quem.nivel).map(([u, t, ic]) => `<li><a data-janela href="${u}"><span class="mini">${icone(ic)}</span><span class="txt"><b>Criar ${t.toLowerCase()}</b></span></a></li>`).join('')}</ul>` });
  const d = dados(env), [os, ps, cx] = await Promise.all([d.orcamentos(), d.publicacoes(false, 500), contexto(env)]);
  const tem = (...t: (string | undefined)[]) => plano(t.join(' ')).includes(q);
  const grupos = [
    ['Serviços', cx.servicos.filter((s) => { const f = cx.clientes.get(s.cliente); return tem(s.numero, s.titulo, s.nota, f?.empresa, f?.nome); }).slice(0, 6).map((s) => linhaServico(s, cx))],
    ['Clientes', [...cx.clientes].filter(([, f]) => tem(f.nome, f.empresa, f.fantasia, f.email, f.telefone, f.documento, f.endereco?.cidade, f.cidade, f.mensagem, f.notas)).slice(0, 6).map(linhaCliente)],
    ['Orçamentos', os.filter(() => quem.nivel > 1).filter((o) => { const f = JSON.parse(o.dados); return tem(o.numero, f.para, f.titulo); }).slice(0, 6).map(linhaOrcamento)],
    ['Publicações', ps.filter((p) => tem(p.titulo_pt, p.titulo_en, p.texto_pt)).slice(0, 6).map(linhaPost)],
  ] as const;
  return pagina({ titulo: 'Busca', quem, corpo: grupos.filter(([, l]) => l.length).map(([n, l]) => `<h2>${n}</h2><ul class="lista">${l.join('')}</ul>`).join('') || vazio('Nada encontrado.') });
};
/** Números do menu e as novidades desde a última consulta da tela. */
const avisos = async (b: URLSearchParams, _f: URLSearchParams | null, env: Ambiente, quem: Quem) => {
  const d = dados(env), agora = Date.now(), [r, sino, c] = await Promise.all([d.resumo(), d.naoLidas(quem.email), contexto(env)]), desde = Number(b.get('desde')) || agora;
  const novas = sino && desde < agora ? (await d.avisosDe(quem.email, 10)).filter((a) => !a.lida && a.quando > desde).slice(0, 3).map((a) => ({ id: a.id, titulo: a.titulo, texto: a.texto, link: a.link })) : [];
  return Response.json({ agora, novas, contas: { sino, publicacoes: r.revisar, servicos: c.servicos.filter((s) => aberto(s) && (s.sub === 'nao_iniciado' || faixaServico(s, c) === 'atrasado')).length, ...(quem.nivel > 1 ? { orcamentos: r.responder } : {}), agenda: r.hoje } }, { headers: { 'Cache-Control': 'no-store' } });
};

type TelaDe = (b: URLSearchParams, f: URLSearchParams | null, env: Ambiente, quem: Quem) => Promise<Response>;
const telas: Record<string, TelaDe> = {
  '/portal/clientes': clientes, '/portal/orcamentos': orcamentos, '/portal/servicos': servicos, '/portal/cronograma': cronograma, '/portal/agenda': agenda, '/portal/publicacoes': publicacoes, '/portal/programa': programa, '/portal/assinantes': assinantes, '/portal/acessos': acessos, '/portal/logs': logs, '/portal/ajustes': ajustes, '/portal/busca': buscar, '/portal/avisos': avisos, '/portal/perfil': perfil, '/portal/usuarios': usuarios,
  '/portal/linkedin/conectar': (_b, _f, env) => conectar(env), '/portal/linkedin/volta': (b, _f, env, quem) => voltar(b, env, quem),
};

export const portal = async (pedido: Request, env: Ambiente, depois: (p: Promise<unknown>) => void) => {
  const u = new URL(pedido.url), caminho = u.pathname.replace(/\/$/, '');
  if (caminho === '/portal/manifest.webmanifest') return manifesto();
  if (caminho === '/portal/sw.js') return servico();
  const envia = pedido.method === 'POST';
  if (!envia && pedido.method !== 'GET' && pedido.method !== 'HEAD') return erro(405, 'Método não aceito.');
  if (envia && pedido.headers.get('Origin') !== u.origin) return erro(403, 'Pedido recusado.');
  const ler = async () => { const t = await pedido.text(); return t.length > 2_200_000 ? null : new URLSearchParams(t); };
  if (caminho === '/portal/convite') {
    if (!(await env.LIMITE_SITE.limit({ key: `convite:${pedido.headers.get('CF-Connecting-IP') ?? 'sem-ip'}` })).success) return erro(429, 'Muitas tentativas. Espere um minuto.');
    const f = envia ? await ler() : null;
    return envia && !f ? erro(413, 'Conteúdo grande demais.') : aceitarConvite(u.searchParams, f, env);
  }
  const quem = await quemEntrou(pedido, env);
  if (envia && caminho === '/portal/sair') return sair(pedido, env);
  if (!quem) return entrada(pedido, env, caminho);
  // Quem chega por um aviso já o leu.
  const lido = u.searchParams.get('aviso');
  if (!envia && lido && ehId(lido)) await dados(env).lerAvisos(quem.email, lido);
  if (caminho === '/portal') return inicio(env, quem);
  if (caminho === '/portal/historico') return ir('/portal/logs');
  const tela = Object.hasOwn(telas, caminho) ? telas[caminho] : undefined;
  if (!tela && caminho !== '/portal/notificacoes') return erro(404, 'Página não encontrada.');
  const nivel = caminho.startsWith('/portal/linkedin/') ? 3 : minimo.get(caminho) ?? 1;
  if (quem.nivel < nivel) return semNivel(nivel);
  const forma = envia ? await ler() : null;
  if (envia && !forma) return erro(413, 'Conteúdo grande demais.');
  const r = caminho === '/portal/notificacoes' ? await notificacoes(u.searchParams, forma, env, quem, await chaveSessao(pedido)) : await tela!(u.searchParams, forma, env, quem);
  if (forma?.get('acao') === 'enviar') depois(enviarNovidades(env));
  return r;
};
