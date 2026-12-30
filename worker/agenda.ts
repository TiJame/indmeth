// Agenda: compromissos próprios, próximos passos dos clientes, publicações e validade dos orçamentos no mesmo mês.
import { agora, dados, maisDias, type Compromisso } from './banco.ts';
import { chaveCerta, lerTodos, link, nomeDe } from './clientes.ts';
import type { Ambiente } from './contato.ts';
import { valorDe } from './orcamentos.ts';
import { fases } from './fases.ts';
import { calendario, campo, diaCerto, doDia, dia, ehId, erro, escolha, h, hoje, icone, ir, limpo, mesCerto, pagina, topo, vazio, type Quem, maisAcoes } from './tela.ts';

export interface Evento { data: string; hora: string; titulo: string; tipo: 'compromisso' | 'publicacao' | 'orcamento' | 'servico'; para: string; feito?: boolean }
const tiposDe = { compromisso: 'Compromissos', publicacao: 'Publicações', orcamento: 'Validade de orçamentos', servico: 'Entregas' } as const;
export const eventos = async (env: Ambiente, quem: Quem, de: string, ate: string): Promise<Evento[]> => {
  const d = dados(env);
  const [cs, posts, orcs, ordens] = await Promise.all([d.compromissos(de, ate), d.publicacoes(false, 500), d.orcamentos(), d.servicos()]);
  const dentro = (x: string) => x >= de && x <= ate;
  return [
    ...cs.map((c): Evento => ({ data: c.data, hora: c.hora, titulo: c.titulo, tipo: 'compromisso', para: `/portal/agenda?id=${c.id}`, feito: !!c.feito })),
    ...posts.filter((p) => dentro(p.data)).map((p): Evento => ({ data: p.data, hora: p.hora, titulo: p.titulo_pt, tipo: 'publicacao', para: `/portal/publicacoes?id=${p.id}`, feito: p.estado === 'publicada' })),
    ...orcs.filter((o) => quem.nivel > 1 && o.estado === 'enviado' && dentro(valorDe(o).validade)).map((o): Evento => ({ data: valorDe(o).validade, hora: '', titulo: `${o.numero} vence: ${valorDe(o).para}`, tipo: 'orcamento', para: `/portal/orcamentos?id=${o.id}` })),
    ...ordens.filter((s) => ['pagamento', 'andamento', 'finalizado'].includes(s.fase) && s.prazo && dentro(s.prazo)).map((s): Evento => ({ data: s.prazo, hora: '', titulo: `${s.fase === 'finalizado' ? fases.finalizado : 'Entregar'}: ${s.titulo}`, tipo: 'servico', para: `/portal/servicos?id=${s.id}`, feito: s.fase === 'finalizado' })),
  ].sort((a, b) => a.data.localeCompare(b.data) || (a.hora || '00').localeCompare(b.hora || '00'));
};
export const linhaEvento = (e: Evento) => `<li data-tipo="${e.tipo}"><a data-janela href="${h(e.para)}"${e.feito ? ' class="feito"' : ''}><i class="ponto t-${e.tipo}"></i><span class="txt"><b>${h(e.titulo)}</b><small>${e.data === hoje() ? 'Hoje' : e.data === maisDias(hoje(), 1) ? 'Amanhã' : h(dia(e.data, 'pt', 'medium'))}${e.hora ? `, ${e.hora}` : ''}</small></span></a></li>`;

const telaMes = async (busca: URLSearchParams, env: Ambiente, quem: Quem) => {
  const mes = mesCerto(busca.get('mes')), de = maisDias(`${mes}-01`, -7), ate = maisDias(`${mes}-28`, 12);
  const lista = await eventos(env, quem, de < hoje() ? de : hoje(), ate > maisDias(hoje(), 14) ? ate : maisDias(hoje(), 14));
  const dias = new Map<string, string[]>(), linhas = new Map<string, string[]>();
  for (const e of lista) dias.set(e.data, [...(dias.get(e.data) ?? []), `<a class="cal-item t-${e.tipo}${e.feito ? ' feito' : ''}" data-tipo="${e.tipo}" data-janela href="${h(e.para)}" title="${h(e.titulo)}"><span>${e.hora ? `<time>${e.hora}</time>` : ''}${h(e.titulo)}</span></a>`]);
  for (const e of lista) linhas.set(e.data, [...(linhas.get(e.data) ?? []), linhaEvento(e)]);
  const sel = diaCerto(busca.get('dia'), mes, linhas);
  const prox = lista.filter((e) => e.data >= hoje() && e.data <= maisDias(hoje(), 14) && !e.feito).slice(0, 12);
  return pagina({ titulo: 'Agenda', quem, aqui: '/agenda', corpo: `${topo('Agenda', `<a class="botao" data-janela href="/portal/agenda?novo">${icone('mais')}Novo compromisso</a>`)}<div class="legenda">${Object.entries(tiposDe).filter(([k]) => quem.nivel > 1 || k !== 'orcamento').map(([k, n]) => `<button type="button" aria-pressed="true" data-liga="${k}"><i class="ponto t-${k}"></i>${n}</button>`).join('')}</div>
<div class="lado-a-lado"><section class="cartao sem-margem">${calendario(mes, dias, (m) => `/portal/agenda?mes=${m}`, sel)}</section><div>${doDia(sel, linhas, '/portal/agenda?novo&data=', 'Marcar', 'Nada marcado neste dia.')}<section class="cartao"><h2>Próximos 14 dias</h2>${prox.length ? `<ul class="lista">${prox.map(linhaEvento).join('')}</ul>` : vazio('Nada marcado.')}</section></div></div>` });
};
const telaUm = async (env: Ambiente, quem: Quem, c: Partial<Compromisso>) => {
  const clientes = Object.fromEntries((await lerTodos(env)).map(([k, f]) => [k, nomeDe(f)]));
  return pagina({ titulo: c.id ? 'Compromisso' : 'Novo compromisso', quem, aqui: '/agenda', corpo: `${topo(c.id ? 'Compromisso' : 'Novo compromisso', c.cliente && clientes[c.cliente] ? `<a class="botao claro" data-janela href="${h(link(c.cliente))}">Abrir o cliente</a>` : '')}<form method="post" action="/portal/agenda">${c.id ? `<input type="hidden" name="id" value="${c.id}">` : ''}<section class="cartao">${campo('titulo', 'O que', c.titulo, 'text', 'required autofocus')}<div class="grade">${campo('data', 'Data', c.data ?? hoje(), 'date', 'required')}${campo('hora', 'Hora', c.hora, 'time')}${escolha('cliente', 'Cliente', { '': 'Nenhum', ...clientes }, c.cliente ?? '')}</div>${campo('nota', 'Detalhes', c.nota, 'longo')}<label class="chave"><input type="checkbox" name="feito" value="1"${c.feito ? ' checked' : ''}><span>Já foi feito</span></label></section><div class="rodape"><button name="acao" value="salvar">Salvar</button>${c.id ? maisAcoes(`<button class="risco leve" name="acao" value="apagar" formnovalidate data-confirma="Apagar este compromisso?">${icone('apagar')}Apagar</button>`) : ''}</div></form>` });
};

export const agenda = async (busca: URLSearchParams, forma: URLSearchParams | null, env: Ambiente, quem: Quem) => {
  const d = dados(env), i = (forma ?? busca).get('id'), c = ehId(i) ? await d.compromisso(i) : null;
  if (i !== null && !c) return erro(404, 'Compromisso não encontrado.');
  if (forma) {
    const v = (k: string, max = 300) => limpo(forma, k, max);
    if (c && v('acao') === 'apagar') { await d.apagarCompromisso(c.id); await d.anotar(quem.email, 'agenda', '', `Compromisso apagado: ${c.titulo}`); return ir('/portal/agenda'); }
    if (!v('titulo') || !/^\d{4}-\d\d-\d\d$/.test(v('data'))) return erro(400, 'Faltam o título e a data.');
    const cliente = v('cliente'), hora = /^\d\d:\d\d$/.test(v('hora')) ? v('hora') : '';
    const n = await d.gravarCompromisso({ titulo: v('titulo', 200), data: v('data'), hora, nota: v('nota', 4000), cliente: chaveCerta(cliente) ? cliente : '', feito: forma.has('feito') ? 1 : 0 }, c?.id);
    await d.anotar(quem.email, 'agenda', n, `${!c ? 'Compromisso criado' : forma.has('feito') && !c.feito ? 'Compromisso feito' : 'Compromisso alterado'}: ${v('titulo', 200)}, ${dia(v('data'), 'pt', 'medium')}${hora ? ` às ${hora}` : ''}`);
    return ir(`/portal/agenda?mes=${v('data').slice(0, 7)}&dia=${v('data')}#${n}`);
  }
  if (c) return telaUm(env, quem, c);
  if (busca.has('novo')) return telaUm(env, quem, { data: /^\d{4}-\d\d-\d\d$/.test(busca.get('data') ?? '') ? busca.get('data')! : agora().slice(0, 10), cliente: chaveCerta(busca.get('cliente')) ? busca.get('cliente')! : '' });
  return telaMes(busca, env, quem);
};
