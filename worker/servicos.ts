// Ordens de serviço: quadro por etapa ou por prazo, com cores definidas em Ajustes.
import { dados, etapasServico, maisDias, type EtapaServico, type Servico, type Tarefa } from './banco.ts';
import { chaveCerta, lerTodos, lerUm, link, nomeDe } from './clientes.ts';
import { ehEmail, entregar, type Ambiente } from './contato.ts';
import { caixa, carta, seguro } from './emails.ts';
import { campo, cifra, dia, ehId, erro, escolha, h, hoje, icone, ir, limpo, linhaTempo, maisAcoes, pagina, semNivel, topo, vazio, type Quem } from './tela.ts';

/** Cores que podem ser escolhidas para cada faixa de prazo. */
export const cores = { verde: 'Verde', azul: 'Azul', ciano: 'Ciano', roxo: 'Roxo', amarelo: 'Amarelo', laranja: 'Laranja', vermelho: 'Vermelho', cinza: 'Cinza' } as const;
export type Cor = keyof typeof cores;
export const faixas = { folga: 'No prazo', atencao: 'Atenção', urgente: 'Urgente', atrasado: 'Atrasado', sem: 'Sem prazo' } as const;
export type Faixa = keyof typeof faixas;
export interface Regras { atencao: number; urgente: number; cores: Record<Faixa, Cor> }
export const regrasPadrao: Regras = { atencao: 7, urgente: 2, cores: { folga: 'verde', atencao: 'amarelo', urgente: 'laranja', atrasado: 'vermelho', sem: 'cinza' } };
export const regras = async (env: Ambiente): Promise<Regras> => { const t = await dados(env).ajuste('prazos'); return t ? JSON.parse(t) : regrasPadrao; };

export const aberto = (s: Servico) => s.etapa !== 'entregue' && s.etapa !== 'cancelado';
const faltam = (s: Servico) => Math.round((Date.parse(`${s.prazo}T12:00:00Z`) - Date.parse(`${hoje()}T12:00:00Z`)) / 86_400_000);
export const faixaDe = (s: Servico, r: Regras): Faixa => { if (!s.prazo) return 'sem'; const n = faltam(s); return n < 0 ? 'atrasado' : n <= r.urgente ? 'urgente' : n <= r.atencao ? 'atencao' : 'folga'; };
const contagem = (s: Servico) => { if (!s.prazo) return 'Sem prazo'; const n = faltam(s); return n < 0 ? `${-n} ${n === -1 ? 'dia' : 'dias'} de atraso` : n === 0 ? 'Hoje' : n === 1 ? 'Amanhã' : `Em ${n} dias`; };
const curta = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;
const fim = (s: Servico) => (s.etapa === 'cancelado' ? 'Cancelado' : `Entregue em ${dia(s.entregue, 'pt', 'medium')}${s.prazo && s.entregue > s.prazo ? ', depois do prazo' : ''}`);
const classe = (s: Servico, r: Regras) => (aberto(s) ? `p-${r.cores[faixaDe(s, r)]}` : 'p-cinza');
const selo = (s: Servico, r: Regras) => `<span class="selo prazo ${classe(s, r)}">${h(aberto(s) ? (s.prazo ? `${curta(s.prazo)} · ${contagem(s)}` : contagem(s)) : fim(s))}</span>`;

export const linhaServico = (s: Servico, r: Regras) => `<li><a data-janela href="/portal/servicos?id=${s.id}"><i class="ponto ${classe(s, r)}"></i><span class="txt"><b>${h(s.titulo)}</b><small>${etapasServico[s.etapa]} · OS ${h(s.numero)}</small></span>${aberto(s) ? `<span class="selo prazo ${classe(s, r)}">${contagem(s)}</span>` : selo(s, r)}</a></li>`;

const cartao = (s: Servico, r: Regras, cliente: string, quem: string) => {
  const t = JSON.parse(s.tarefas) as Tarefa[], ok = t.filter((x) => x.ok).length;
  return `<a class="ficha tinta-prazo ${classe(s, r)}" data-janela data-arrasta="${s.id}" draggable="true" href="/portal/servicos?id=${s.id}" data-grupo="${aberto(s) ? faixaDe(s, r) : 'fim'}" data-texto="${h([s.numero, s.titulo, cliente, quem].join(' ').toLowerCase())}"><small>OS ${h(s.numero)}</small><b>${h(s.titulo)}</b>${cliente ? `<span>${h(cliente)}</span>` : ''}<p>${[t.length && `${ok} de ${t.length} ${t.length === 1 ? 'tarefa' : 'tarefas'}`, quem && h(quem)].filter(Boolean).join(' · ')}</p>${selo(s, r)}</a>`;
};

const telaQuadro = async (busca: URLSearchParams, env: Ambiente, quem: Quem) => {
  const d = dados(env), [todos, clientes, pessoas, r] = await Promise.all([d.servicos(), lerTodos(env), d.usuarios(), regras(env)]);
  const nomes = new Map(clientes.map(([k, f]) => [k, nomeDe(f)])), gente = new Map(pessoas.map((u) => [u.id, u.nome || u.email]));
  const vivos = todos.filter(aberto), porPrazo = busca.get('ver') === 'prazo', em = (f: Faixa) => vivos.filter((s) => faixaDe(s, r) === f);
  const cs = (l: Servico[]) => l.map((s) => cartao(s, r, nomes.get(s.cliente) ?? '', gente.get(s.responsavel) ?? '')).join('');
  const coluna = (nome: string, l: Servico[], solta = '', cor = '') => `<section class="coluna ${cor}"${solta ? ` data-solta="${solta}"` : ''}><h2>${nome}<span data-soma>${l.length}</span></h2><div class="pilha">${cs(l)}</div></section>`;
  const semana = maisDias(hoje(), 7), mes = maisDias(hoje(), 30);
  const quadro = porPrazo
    ? `<div class="quadro">${coluna('Atrasados', vivos.filter((s) => s.prazo && s.prazo < hoje()))}${coluna('Hoje', vivos.filter((s) => s.prazo === hoje()))}${coluna('Próximos 7 dias', vivos.filter((s) => s.prazo > hoje() && s.prazo <= semana))}${coluna('Até 30 dias', vivos.filter((s) => s.prazo > semana && s.prazo <= mes))}${coluna('Mais adiante', vivos.filter((s) => s.prazo > mes))}${coluna('Sem prazo', vivos.filter((s) => !s.prazo))}</div>`
    // Entregues saem do quadro depois de 60 dias; continuam na ficha do cliente e na busca.
    : `<div class="quadro" data-quadro="/portal/servicos" data-campo="etapa">${(Object.keys(etapasServico) as EtapaServico[]).filter((e) => e !== 'cancelado').map((e) => coluna(etapasServico[e], todos.filter((s) => s.etapa === e && (e !== 'entregue' || s.entregue >= hoje(60))), e, `o-${e}`)).join('')}</div>`;
  return pagina({ titulo: 'Serviços', quem, aqui: '/servicos', corpo: `${topo('Serviços', `<nav class="troca"><a href="/portal/servicos"${porPrazo ? '' : ' aria-current="page"'}>Etapa</a><a href="/portal/servicos?ver=prazo"${porPrazo ? ' aria-current="page"' : ''}>Prazo</a></nav><label class="filtro">${icone('buscar')}<input type="search" data-filtra=".ficha" placeholder="Filtrar" aria-label="Filtrar serviços"></label><a class="botao" data-janela href="/portal/servicos?novo">${icone('mais')}Novo serviço</a>`, porPrazo ? '' : '<span class="so-mouse">Arraste o cartão para mudar a etapa.</span>')}
<div class="chips cores" data-chips=".ficha"><button type="button" aria-pressed="true" data-chip="">Todos</button>${(Object.keys(faixas) as Faixa[]).map((f) => `<button type="button" aria-pressed="false" data-chip="${f}"><i class="ponto p-${r.cores[f]}"></i>${faixas[f]} ${em(f).length}</button>`).join('')}</div>
${todos.length ? quadro : vazio('Nenhum serviço ainda. Quando o cliente aceita um orçamento, a ordem de serviço aparece aqui.')}` });
};

const linhaTarefa = (t?: Tarefa) => `<div class="tarefa"><input type="checkbox" aria-label="Feita"${t?.ok ? ' checked' : ''}><input type="hidden" name="ok" value="${t?.ok ? 1 : 0}"><input name="t" aria-label="Tarefa" maxlength="200" value="${h(t?.t)}"></div>`;
const telaUm = async (env: Ambiente, quem: Quem, s: Servico | null, cliente = '') => {
  const d = dados(env), [clientes, pessoas, passado, o, r] = await Promise.all([lerTodos(env), d.usuarios(), s ? d.historico(s.id) : [], s?.orcamento && quem.nivel > 1 ? d.orcamento(s.orcamento) : null, regras(env)]);
  const chave = s?.cliente ?? cliente, c = clientes.find(([k]) => k === chave)?.[1], tarefas = s ? (JSON.parse(s.tarefas) as Tarefa[]) : [];
  const gente = Object.fromEntries([['', 'Ninguém ainda'], ...pessoas.filter((u) => u.estado === 'ativo' || u.id === s?.responsavel).map((u) => [u.id, u.nome || u.email])]);
  const rapidas = [c && `<a class="rapida" data-janela href="${h(link('ficha', chave))}">${icone('clientes')}${h(c.nome)}</a>`, o && `<a class="rapida" data-janela href="/portal/orcamentos?id=${o.id}">${icone('orcamentos')}Orçamento</a>`, c && `<a class="rapida" data-janela href="/portal/agenda?novo&cliente=${encodeURIComponent(chave)}">${icone('agenda')}Compromisso</a>`].filter(Boolean).join('');
  const entrega = s && s.etapa === 'entregue' && c?.email ? `<section class="cartao tinta"><h2>Avisar o cliente da entrega</h2><form method="post" action="/portal/servicos"><input type="hidden" name="id" value="${s.id}"><label>Mensagem para ${h(c.email)}<textarea name="recado" maxlength="3000">${h(c.idioma === 'en' ? `Hello, ${c.nome.split(' ')[0]}.\n\nWe have completed "${s.titulo}". If anything needs adjusting, just reply to this email.` : `Olá, ${c.nome.split(' ')[0]}.\n\nConcluímos o serviço "${s.titulo}". Se algo precisar de ajuste, é só responder a este e-mail.`)}</textarea></label><button name="acao" value="avisar">${icone('enviar')}Enviar aviso</button></form></section>` : '';
  return pagina({ titulo: s ? `OS ${s.numero}` : 'Novo serviço', quem, aqui: '/servicos', corpo: `${topo(s ? `OS ${s.numero}` : 'Novo serviço', s ? selo(s, r) : '', s ? h(s.titulo) : 'Para trabalhos sem orçamento. Orçamento aceito abre a ordem sozinho.')}${rapidas && s ? `<div class="rapidas">${rapidas}</div>` : ''}${entrega}
<form method="post" action="/portal/servicos">${s ? `<input type="hidden" name="id" value="${s.id}">` : ''}<section class="cartao">${campo('titulo', 'Serviço', s?.titulo, 'text', 'required')}<div class="grade">${s ? '' : escolha('cliente', 'Cliente', { '': 'Escolha', ...Object.fromEntries(clientes.map(([k, f]) => [k, nomeDe(f)])) }, chave)}${escolha('etapa', 'Etapa', etapasServico, s?.etapa ?? 'fila')}${escolha('responsavel', 'Responsável', gente, s?.responsavel ?? '')}${campo('inicio', 'Início', s?.inicio ?? hoje(), 'date')}${campo('prazo', 'Prazo de entrega', s?.prazo, 'date')}</div></section>
<section class="cartao"><h2>Tarefas</h2><div data-linhas>${[...tarefas, undefined].map(linhaTarefa).join('')}</div><button class="claro" type="button" data-mais-linha>${icone('mais')}Adicionar tarefa</button></section>
<section class="cartao">${campo('nota', 'Anotações', s?.nota, 'longo')}</section>${s ? `<details class="cartao"><summary>Histórico</summary>${linhaTempo(passado)}</details>` : ''}
<div class="rodape"><button name="acao" value="salvar">Salvar</button>${s && quem.nivel > 1 ? maisAcoes(`<button class="risco leve" name="acao" value="apagar" formnovalidate data-confirma="Apagar esta ordem de serviço? O orçamento continua.">${icone('apagar')}Apagar</button>`) : ''}</div></form>` });
};

const gravar = async (f: URLSearchParams, env: Ambiente, quem: Quem) => {
  const d = dados(env), v = (k: string, max = 300) => limpo(f, k, max), acao = v('acao'), i = f.get('id') ?? f.get('chave');
  const s = ehId(i) ? await d.servico(i) : null, etapa = v('etapa') as EtapaServico;
  if (i !== null && !s) return erro(404, 'Serviço não encontrado.');
  const certa = Object.hasOwn(etapasServico, etapa);
  const entregue = (nova: EtapaServico) => (nova !== 'entregue' ? '' : s?.etapa === 'entregue' ? s.entregue : hoje());
  if (s && acao === 'apagar') {
    if (quem.nivel < 2) return semNivel(2);
    await d.apagarServico(s.id); await d.esquecer(s.id); await d.anotar(quem.email, 'servico', '', `OS ${s.numero} apagada`);
    return ir('/portal/servicos');
  }
  if (s && acao === 'mover') {
    if (!certa) return erro(400, 'Etapa inválida.');
    if (etapa !== s.etapa) { await d.gravarServico({ ...s, etapa, entregue: entregue(etapa) }, s.id); await d.anotar(quem.email, 'servico', s.id, `Etapa: ${etapasServico[s.etapa]} para ${etapasServico[etapa]}`); }
    return Response.json({ ok: true });
  }
  if (s && acao === 'avisar') {
    const c = s.cliente ? await lerUm(env, s.cliente) : null, recado = v('recado', 3000);
    if (!c || !ehEmail(c.email)) return erro(400, 'O cliente não tem e-mail na ficha.');
    if (!recado) return erro(400, 'Escreva a mensagem.');
    const foi = await entregar(env, `entrega-${s.id}-${Date.now()}`, { from: `IndMeth <${caixa(c.idioma)}>`, to: [c.email], reply_to: caixa(c.idioma), subject: c.idioma === 'en' ? `Service completed: ${s.titulo}` : `Serviço concluído: ${s.titulo}`, text: recado, html: carta(c.idioma, recado.split(/\n{2,}/).map((p) => seguro(p).replace(/\n/g, '<br>')), env.SITE) });
    if (!foi) return erro(503, 'O e-mail não saiu. Tente de novo.');
    await d.anotar(quem.email, 'servico', s.id, `Cliente avisado da entrega em ${c.email}`);
    return ir(`/portal/servicos?id=${s.id}`);
  }
  if (acao !== 'salvar') return erro(400, 'Ação inválida.');
  const data = (k: string) => (/^\d{4}-\d\d-\d\d$/.test(v(k)) ? v(k) : ''), cliente = s ? s.cliente : v('cliente');
  if (!v('titulo') || !certa) return erro(400, 'Faltam o nome do serviço e a etapa.');
  if (!s && !(chaveCerta(cliente) && (await lerUm(env, cliente)))) return erro(400, 'Escolha o cliente.');
  if (data('prazo') && data('inicio') && data('prazo') < data('inicio')) return erro(400, 'O prazo não pode ser antes do início.');
  const resp = v('responsavel'), oks = f.getAll('ok'), tarefas = f.getAll('t').slice(0, 60).map((t, n): Tarefa => ({ t: t.trim().slice(0, 200), ok: oks[n] === '1' })).filter((t) => t.t);
  const novo = await d.gravarServico({ cliente, orcamento: s?.orcamento ?? '', titulo: v('titulo'), etapa, inicio: data('inicio'), prazo: data('prazo'), entregue: entregue(etapa), responsavel: ehId(resp) ? resp : '', tarefas: JSON.stringify(tarefas), nota: v('nota', 6000) }, s?.id);
  const mudou = !s ? 'Serviço criado' : s.etapa !== etapa ? `Etapa: ${etapasServico[s.etapa]} para ${etapasServico[etapa]}` : s.prazo !== data('prazo') ? `Prazo: ${data('prazo') ? dia(data('prazo'), 'pt', 'medium') : 'sem data'}` : 'Serviço atualizado';
  await d.anotar(quem.email, 'servico', novo, mudou);
  return ir(`/portal/servicos?id=${novo}`);
};

export const servicos = async (busca: URLSearchParams, forma: URLSearchParams | null, env: Ambiente, quem: Quem) => {
  if (forma) return gravar(forma, env, quem);
  if (busca.has('novo')) return telaUm(env, quem, null, chaveCerta(busca.get('novo')) ? busca.get('novo')! : '');
  const i = busca.get('id');
  if (i === null) return telaQuadro(busca, env, quem);
  const s = ehId(i) ? await dados(env).servico(i) : null;
  return s ? telaUm(env, quem, s) : erro(404, 'Serviço não encontrado.');
};

/** Quadro de cores e dias, em Ajustes. */
export const formaPrazos = (r: Regras) => `<form method="post" action="/portal/ajustes"><div class="grade">${campo('atencao', 'Atenção: faltam até (dias)', r.atencao, 'number', 'min="1" max="365" required')}${campo('urgente', 'Urgente: faltam até (dias)', r.urgente, 'number', 'min="0" max="364" required')}</div><div class="grade">${(Object.keys(faixas) as Faixa[]).map((f) => escolha(`cor_${f}`, `Cor: ${faixas[f].toLowerCase()}`, cores, r.cores[f])).join('')}</div><button name="acao" value="prazos">Salvar cores e prazos</button></form>`;
export const lerPrazos = (f: URLSearchParams): Regras | null => {
  const n = (k: string) => (/^\d{1,3}$/.test(limpo(f, k)) ? Number(limpo(f, k)) : -1), atencao = n('atencao'), urgente = n('urgente');
  const cs = Object.fromEntries((Object.keys(faixas) as Faixa[]).map((x) => [x, limpo(f, `cor_${x}`)])) as Record<Faixa, Cor>;
  return urgente >= 0 && atencao > urgente && Object.values(cs).every((c) => Object.hasOwn(cores, c)) ? { atencao, urgente, cores: cs } : null;
};
