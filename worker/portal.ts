// Portal da equipe: portal.indmeth.com.br. Cada tela é uma função; esta é a porta única, com entrada e origem conferidas.
import { acessos, grafico } from './acessos.ts';
import { agenda, eventos, linhaEvento } from './agenda.ts';
import { dados, hoje, maisDias } from './banco.ts';
import { clientes, etapaDe, etapas, lerTodos, linhaCliente } from './clientes.ts';
import type { Ambiente } from './contato.ts';
import { entrada, quemEntrou, sair } from './entrada.ts';
import { ajustes, historico, programa } from './gestao.ts';
import { aceitarConvite, perfil, usuarios } from './usuarios.ts';
import { conectar, lerLigacao, voltar } from './linkedin.ts';
import { assinantes, enviarNovidades } from './newsletter.ts';
import { linhaOrcamento, orcamentos, somar } from './orcamentos.ts';
import { aberto, linhaServico, regras, servicos } from './servicos.ts';
import { linhaPost, publicacoes } from './pauta.ts';
import { cifra, criar, dia, erro, h, icone, linhaTempo, manifesto, pagina, servico, topo, minimo, semNivel, vazio, type Quem } from './tela.ts';

const inicio = async (env: Ambiente, quem: Quem) => {
  const d = dados(env);
  const [r, todos, orcs, posts, passado, visitas, ligado, ordens, regra] = await Promise.all([d.resumo(), lerTodos(env), d.orcamentos(), d.publicacoes(false, 200), d.historico('', '', 8), d.acessos(14), lerLigacao(env, d), d.servicos(), regras(env)]);
  const vivos = ordens.filter(aberto), ajustes = orcs.filter((o) => o.estado === 'ajuste');
  const novos = todos.filter(([, f]) => etapaDe(f) === 'novo');
  const perto = (await eventos(env, quem, hoje(60), maisDias(hoje(), 7), todos)).filter((e) => !e.feito && (e.data >= hoje() || e.tipo !== 'publicacao')).slice(0, 9);
  const rever = posts.filter((p) => ['rascunho', 'falhou'].includes(p.estado) || (p.estado === 'aprovada' && (p.erro || (!ligado && p.data <= hoje())))).slice(0, 4);
  const abertas = (Object.keys(etapas) as (keyof typeof etapas)[]).slice(0, 5).map((e) => [e, todos.filter(([, f]) => etapaDe(f) === e).length] as const), maior = Math.max(1, ...abertas.map(([, n]) => n));
  const mapa = new Map(visitas.porDia.map((x) => [x.dia, x]));
  const enviados = orcs.filter((o) => o.estado === 'enviado');
  const vence = ligado && !ligado.renova && ligado.vence < Date.now() + 7 * 86_400_000;
  const hora = Number(new Date(Date.now() - 3 * 3_600_000).toISOString().slice(11, 13));
  const secao = (titulo: string, corpo: string, para = '') => `<section class="cartao"><h2>${titulo}${para ? `<a href="${para}">Ver tudo</a>` : ''}</h2>${corpo}</section>`;
  return pagina({ titulo: 'Início', quem, aqui: '', corpo: `${topo((hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite') + (quem.nome ? `, ${quem.nome.split(' ')[0]}` : ''), '', h(dia(hoje()).replace(/^./, (c) => c.toUpperCase())))}
${vence && quem.nivel > 2 ? `<p class="faixa">${icone('alerta')}<span>O acesso ao LinkedIn vence em ${h(dia(new Date(ligado.vence).toISOString().slice(0, 10)))}. <a href="/portal/ajustes">Renovar</a></span></p>` : ''}
<div class="cifras">${cifra(novos.length, novos.length === 1 ? 'contato novo' : 'contatos novos', '/portal/clientes', 'clientes')}${quem.nivel < 2 ? '' : cifra(somar(enviados), `em ${enviados.length} ${enviados.length === 1 ? 'orçamento aberto' : 'orçamentos abertos'}`, '/portal/orcamentos', 'orcamentos')}${cifra(vivos.length, r.atrasados ? `${vivos.length === 1 ? 'serviço aberto' : 'serviços abertos'}, ${r.atrasados} em atraso` : vivos.length === 1 ? 'serviço aberto' : 'serviços abertos', '/portal/servicos?ver=prazo', 'servicos')}${cifra(r.revisar, r.revisar === 1 ? 'publicação para revisar' : 'publicações para revisar', '/portal/publicacoes?ver=lista', 'publicacoes')}${quem.nivel < 2 ? '' : cifra(r.pessoas, 'visitantes em 7 dias', '/portal/acessos?dias=7', 'acessos') + cifra(r.ativos, 'assinantes', '/portal/assinantes', 'assinantes')}</div>
<div class="painel-grade"><div>${secao('Próximos passos', perto.length ? `<ul class="lista">${perto.map(linhaEvento).join('')}</ul>` : vazio('Nada marcado para os próximos dias.', '<a class="botao claro" data-janela href="/portal/agenda?novo">Marcar compromisso</a>'), '/portal/agenda')}
${vivos.length ? secao('Entregas', `<ul class="lista">${vivos.slice(0, 5).map((s) => linhaServico(s, regra)).join('')}</ul>`, '/portal/servicos?ver=prazo') : ''}
${ajustes.length && quem.nivel > 1 ? secao('Clientes pediram ajuste', `<ul class="lista">${ajustes.slice(0, 5).map(linhaOrcamento).join('')}</ul>`, '/portal/orcamentos') : ''}
${rever.length ? secao('Publicações para revisar', `<ul class="lista">${rever.map(linhaPost).join('')}</ul>`, '/portal/publicacoes') : ''}
${novos.length ? secao('Contatos novos', `<ul class="lista">${novos.slice(0, 5).map(linhaCliente).join('')}</ul>`, '/portal/clientes') : ''}
${enviados.length && quem.nivel > 1 ? secao('Orçamentos esperando resposta', `<ul class="lista">${enviados.slice(0, 5).map(linhaOrcamento).join('')}</ul>`, '/portal/orcamentos') : ''}</div>
<div>${secao('Funil', `<ol class="barras">${abertas.map(([e, n]) => `<li data-l="${Math.round((n / maior) * 100)}"><a href="/portal/clientes">${etapas[e]}</a><b>${n}</b></li>`).join('')}</ol>`, '/portal/clientes')}${quem.nivel < 2 ? '' : secao('Visitantes, 14 dias', grafico(Array.from({ length: 14 }, (_, i) => hoje(13 - i)).map((x) => ({ dia: x, pessoas: mapa.get(x)?.pessoas ?? 0, paginas: mapa.get(x)?.paginas ?? 0 }))), '/portal/acessos')}${quem.nivel < 3 ? '' : secao('Últimas atividades', linhaTempo(passado), '/portal/historico')}</div></div>` });
};

/** Busca única em clientes, orçamentos, publicações e telas. */
const buscar = async (busca: URLSearchParams, _f: URLSearchParams | null, env: Ambiente, quem: Quem) => {
  const plano = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), q = plano((busca.get('q') ?? '').trim().slice(0, 80));
  if (q.length < 2) return pagina({ titulo: 'Busca', quem, corpo: `<ul class="lista">${criar.filter(([, , , n]) => (n ?? 1) <= quem.nivel).map(([u, t, ic]) => `<li><a data-janela href="${u}"><span class="mini">${icone(ic)}</span><span class="txt"><b>Criar ${t.toLowerCase()}</b></span></a></li>`).join('')}</ul>` });
  const d = dados(env), [cs, os, ps, ss, regra] = await Promise.all([lerTodos(env), d.orcamentos(), d.publicacoes(false, 500), d.servicos(), regras(env)]);
  const tem = (...t: (string | undefined)[]) => plano(t.join(' ')).includes(q);
  const grupos = [
    ['Clientes', cs.filter(([, f]) => tem(f.nome, f.empresa, f.email, f.telefone, f.documento, f.cidade, f.mensagem, f.proximo, f.notas)).slice(0, 6).map(linhaCliente)],
    ['Orçamentos', os.filter(() => quem.nivel > 1).filter((o) => { const f = JSON.parse(o.dados); return tem(o.numero, f.para, f.titulo); }).slice(0, 6).map(linhaOrcamento)],
    ['Serviços', ss.filter((s) => tem(s.numero, s.titulo, s.nota)).slice(0, 6).map((s) => linhaServico(s, regra))],
    ['Publicações', ps.filter((p) => tem(p.titulo_pt, p.titulo_en, p.texto_pt)).slice(0, 6).map(linhaPost)],
  ] as const;
  return pagina({ titulo: 'Busca', quem, corpo: grupos.filter(([, l]) => l.length).map(([n, l]) => `<h2>${n}</h2><ul class="lista">${l.join('')}</ul>`).join('') || vazio('Nada encontrado.') });
};
const avisos = async (_b: URLSearchParams, _f: URLSearchParams | null, env: Ambiente, quem: Quem) => {
  const [r, todos] = await Promise.all([dados(env).resumo(), lerTodos(env)]);
  return Response.json({ clientes: todos.filter(([, f]) => etapaDe(f) === 'novo').length, publicacoes: r.revisar, servicos: r.atrasados, ...(quem.nivel > 1 ? { orcamentos: r.responder } : {}), agenda: r.hoje + todos.filter(([, f]) => f.dataProximo && f.dataProximo <= hoje() && !['fechado', 'encerrado'].includes(etapaDe(f))).length }, { headers: { 'Cache-Control': 'no-store' } });
};

type TelaDe = (b: URLSearchParams, f: URLSearchParams | null, env: Ambiente, quem: Quem) => Promise<Response>;
const telas: Record<string, TelaDe> = {
  '/portal/clientes': clientes, '/portal/orcamentos': orcamentos, '/portal/servicos': servicos, '/portal/agenda': agenda, '/portal/publicacoes': publicacoes, '/portal/programa': programa, '/portal/assinantes': assinantes, '/portal/acessos': acessos, '/portal/historico': historico, '/portal/ajustes': ajustes, '/portal/busca': buscar, '/portal/avisos': avisos, '/portal/perfil': perfil, '/portal/usuarios': usuarios,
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
  if (caminho === '/portal') return inicio(env, quem);
  const tela = Object.hasOwn(telas, caminho) ? telas[caminho] : undefined;
  if (!tela) return erro(404, 'Página não encontrada.');
  const nivel = caminho.startsWith('/portal/linkedin/') ? 3 : minimo.get(caminho) ?? 1;
  if (quem.nivel < nivel) return semNivel(nivel);
  const forma = envia ? await ler() : null;
  if (envia && !forma) return erro(413, 'Conteúdo grande demais.');
  const r = await tela(u.searchParams, forma, env, quem);
  if (forma?.get('acao') === 'enviar') depois(enviarNovidades(env));
  return r;
};
