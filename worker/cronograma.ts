// Cronograma do serviço em tela própria: Gantt editável, linhas de base, diário, riscos, problemas e apontamentos.
import { dados, tiposRegistro, type Projeto, type Registro, type Servico, type TipoRegistro } from './banco.ts';
import { lerUm, nomeDe } from './clientes.ts';
import type { Ambiente } from './contato.ts';
import { depoisDe, situacao } from './fases.ts';
import { calendarios, elos, lerElos, prioridades } from './projeto.ts';
import { rotuloNumero } from './servicos.ts';
import { campo, cifra, dia, ehId, erro, escolha, h, hoje, icone, ir, limpo, maisAcoes, pagina, semNivel, topo, vazio, type Quem } from './tela.ts';

const nivelRisco = { 1: 'Baixa', 2: 'Média', 3: 'Alta' };
const estados: Record<TipoRegistro, Record<string, string>> = { diario: {}, risco: { aberto: 'Aberto', tratamento: 'Em tratamento', aconteceu: 'Aconteceu', encerrado: 'Encerrado' }, problema: { aberto: 'Aberto', tratamento: 'Em tratamento', resolvido: 'Resolvido' }, apontamento: {} };
const fim = ['resolvido', 'encerrado'];
/** O que o Gantt recebe: só o necessário para desenhar. */
const paraTela = (s: Servico, p: Projeto, gente: Map<string, string>, quem: Quem) => {
  const base = new Map((p.base ?? []).map((b) => [b.id, b]));
  return { servico: s.id, hoje: hoje(), cal: p.cal, edita: depoisDe(s.fase, 'orcamento') && s.fase !== 'cancelado', progresso: s.fase !== 'pagamento' || s.sub === 'recebido', gestor: quem.nivel > 1, resumo: p.resumo,
    linhas: p.linhas.map((l) => ({ id: l.id, pai: l.pai, nome: l.nome, dias: l.dias, pct: l.pct, prioridade: l.prioridade, inicio: l.inicio, fim: l.fim, nivel: l.nivel, numero: l.numero, resumo: l.resumo, critica: l.critica, atrasada: l.atrasada, quem: gente.get(l.responsavel) ?? '', elos: lerElos(l.depende), b: base.get(l.id) ? [base.get(l.id)!.inicio, base.get(l.id)!.fim] : null })) };
};
const pessoas = async (env: Ambiente) => { const l = await dados(env).usuarios(); return { l, nomes: new Map(l.map((u) => [u.id, u.nome || u.email])) }; };
const opcoes = (l: Awaited<ReturnType<typeof pessoas>>['l'], atual = '') => Object.fromEntries([['', 'Ninguém'], ...l.filter((u) => u.estado === 'ativo' || u.id === atual).map((u) => [u.id, u.nome || u.email])]);

const painelRegistros = (s: Servico, tipo: TipoRegistro, l: Registro[], nomes: Map<string, string>, tarefas: Map<string, string>) => {
  const nota = { diario: 'O que aconteceu em cada dia do projeto.', risco: 'O que pode dar errado, a chance, o impacto e a resposta.', problema: 'O que já deu errado e quem resolve.', apontamento: 'Horas de trabalho por pessoa e tarefa.' }[tipo], novo = { diario: 'Novo registro', risco: 'Novo risco', problema: 'Novo problema', apontamento: 'Novo apontamento' }[tipo];
  const itens = [...l].sort((a, b) => (tipo === 'risco' ? Number(fim.includes(a.estado)) - Number(fim.includes(b.estado)) || peso(b) - peso(a) : tipo === 'problema' ? Number(fim.includes(a.estado)) - Number(fim.includes(b.estado)) : b.data.localeCompare(a.data) || b.quando - a.quando));
  const soma = tipo === 'apontamento' ? l.reduce((t, r) => t + (Number(JSON.parse(r.dados).horas) || 0), 0) : 0;
  return `<div class="topo"><p>${nota}${soma ? ` Total: ${soma.toLocaleString('pt-BR')} h.` : ''}</p><a class="botao" data-janela href="/portal/cronograma?id=${s.id}&registro=${tipo}">${icone('mais')}${novo}</a></div>${itens.length ? `<section class="cartao"><ul class="lista">${itens.map((r) => {
    const x = JSON.parse(r.dados), dono = nomes.get(r.responsavel), feito = fim.includes(r.estado), atraso = r.prazo && r.prazo < hoje() && !feito;
    const lado = tipo === 'risco' ? `<span class="selo ${feito ? '' : peso(r) >= 6 ? 'ruim' : peso(r) >= 3 ? 'aviso' : 'bom'}">${feito ? estados.risco[r.estado] : peso(r) >= 6 ? 'Risco alto' : peso(r) >= 3 ? 'Risco médio' : 'Risco baixo'}</span>` : tipo === 'problema' ? `<span class="selo ${feito ? 'bom' : r.estado === 'tratamento' ? 'aviso' : 'ruim'}">${estados.problema[r.estado]}</span>` : tipo === 'apontamento' ? `<span class="valor">${Number(x.horas).toLocaleString('pt-BR')} h</span>` : '';
    const sub = [dia(r.data, 'pt', 'medium'), dono ?? (tipo === 'diario' || tipo === 'apontamento' ? '' : ''), x.tarefa && tarefas.get(x.tarefa), r.prazo && `até ${dia(r.prazo, 'pt', 'medium')}${atraso ? ', em atraso' : ''}`].filter(Boolean).join(' · ');
    return `<li><a data-janela href="/portal/cronograma?id=${s.id}&registro=${r.id}"${feito ? ' class="feito"' : ''}><span class="txt"><b>${h(r.titulo || r.texto)}</b><small>${h(sub)}</small></span>${lado}</a></li>`;
  }).join('')}</ul></section>` : `<section class="cartao">${vazio('Nada registrado ainda.')}</section>`}`;
};
const peso = (r: Registro) => { const x = JSON.parse(r.dados); return (Number(x.chance) || 1) * (Number(x.impacto) || 1); };

const telaProjeto = async (busca: URLSearchParams, env: Ambiente, quem: Quem, s: Servico) => {
  const d = dados(env), [p, regs, g, f] = await Promise.all([d.projeto(s.id), d.registros(s.id), pessoas(env), lerUm(env, s.cliente)]);
  const ver = (Object.hasOwn(tiposRegistro, busca.get('ver') ?? '') || busca.get('ver') === 'bases' ? busca.get('ver') : '') as '' | 'bases' | TipoRegistro, edita = depoisDe(s.fase, 'orcamento') && s.fase !== 'cancelado', r = p.resumo;
  const abertos = (t: TipoRegistro) => regs.filter((x) => x.tipo === t && !fim.includes(x.estado)).length, tarefas = new Map(p.linhas.map((l) => [l.id, l.nome]));
  const abas: [string, string][] = [['', 'Gantt'], ...Object.entries(tiposRegistro).map(([k, n]): [string, string] => [k, `${n}${['risco', 'problema'].includes(k) && abertos(k as TipoRegistro) ? ` ${abertos(k as TipoRegistro)}` : ''}`]), ['bases', 'Linhas de base']];
  const forma = (corpo: string) => `<form method="post" action="/portal/cronograma"><input type="hidden" name="servico" value="${s.id}"><input type="hidden" name="ver" value="${ver}">${corpo}</form>`;
  const bases = () => `<section class="cartao"><h2>Linhas de base</h2><p>A linha de base guarda o plano de um dia. O planejado e o desvio são medidos por ela.</p>${p.bases.length ? `<ul class="estado">${p.bases.map((b) => `<li><span class="luz${b.ativa ? ' acesa' : ''}"></span><span class="txt"><b>${h(b.nome)}</b><small>${h(new Date(b.quando).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' }))} · fim em ${h(dia(JSON.parse(b.linhas).map((x: { fim: string }) => x.fim).sort().at(-1) ?? '', 'pt', 'medium'))}${b.ativa ? ' · em uso' : ''}</small></span>${b.ativa || quem.nivel < 2 ? '' : forma(`<input type="hidden" name="id" value="${b.id}"><div class="acoes"><button class="claro" name="acao" value="usar-base">Usar</button><button class="risco leve so-icone" name="acao" value="apagar-base" aria-label="Apagar" data-confirma="Apagar esta linha de base?">${icone('apagar')}</button></div>`)}</li>`).join('')}</ul>` : vazio('A primeira nasce quando o pagamento é registrado.')}</section>${edita && quem.nivel > 1 ? `<section class="cartao">${forma(`${campo('nome', 'Nome da nova linha de base', '', 'text', 'required placeholder="Ex.: replanejamento de março"')}<button name="acao" value="base">${icone('mais')}Guardar o plano de hoje</button>`)}</section>` : ''}`;
  const legenda = `<ul class="legenda-gantt"><li><i class="lg feito"></i>Concluído</li><li><i class="lg"></i>Previsto</li><li><i class="lg critica"></i>Caminho crítico</li><li><i class="lg atrasada"></i>Em atraso</li><li><i class="lg base"></i>Linha de base</li></ul>`;
  const gantt = `${edita ? '' : `<p class="faixa">${icone('cadeado')}<span>${s.fase === 'cancelado' ? 'Serviço cancelado: o cronograma está só para leitura.' : 'Este é o plano macro. Ele muda pelo orçamento até o aceite; depois, a edição abre aqui.'}</span></p>`}
<div class="gantt-topo"><nav class="troca" data-zoom><button type="button" data-z="dia">Dia</button><button type="button" data-z="semana">Semana</button><button type="button" data-z="mes">Mês</button></nav><button type="button" class="claro so-largo" data-colunas>Mostrar ou esconder datas</button>${edita ? `<a class="botao" data-janela href="/portal/cronograma?id=${s.id}&nova">${icone('mais')}Nova tarefa</a><form method="post" action="/portal/cronograma" class="cal-form"><input type="hidden" name="servico" value="${s.id}"><input type="hidden" name="acao" value="calendario">${escolha('cal', 'Dias de trabalho', calendarios as unknown as Record<string, string>, String(p.cal))}</form>` : ''}</div>
<section class="cartao sem-margem"><div class="gantt" data-gantt="${h(JSON.stringify(paraTela(s, p, g.nomes, quem)))}"></div></section>${legenda}`;
  return pagina({ titulo: `Cronograma ${s.numero}`, quem, aqui: '/servicos', corpo: `${topo('Cronograma', `<a class="botao claro" href="/portal/servicos?id=${s.id}">${icone('volta')}Voltar ao serviço</a>`, h(`${f ? nomeDe(f) : ''} · ${s.titulo} · ${rotuloNumero(s)} · ${situacao(s)}`))}
<div class="cifras" data-cifras>${r ? `${cifra(`${r.pct}%`, 'concluído')}${cifra(`${r.plano}%`, 'planejado até hoje')}${cifra(dia(r.fim, 'pt', 'medium'), r.baseFim ? (r.desvio > 0 ? `fim previsto, ${r.desvio} dias úteis depois` : r.desvio < 0 ? `fim previsto, ${-r.desvio} dias úteis antes` : 'fim previsto, no prazo') : 'fim previsto')}${cifra(`${r.feitas}/${r.total}`, r.atrasadas ? `tarefas, ${r.atrasadas} em atraso` : 'tarefas prontas')}` : ''}</div>
<nav class="chips">${abas.map(([k, n]) => `<a href="/portal/cronograma?id=${s.id}${k ? `&ver=${k}` : ''}"${k === ver ? ' aria-current="page"' : ''}>${h(n)}</a>`).join('')}</nav>
${ver === '' ? gantt : ver === 'bases' ? bases() : painelRegistros(s, ver, regs.filter((x) => x.tipo === ver), g.nomes, tarefas)}` });
};

const telaTarefa = async (env: Ambiente, quem: Quem, s: Servico, i: string) => {
  const [p, g] = await Promise.all([dados(env).projeto(s.id), pessoas(env)]), l = p.linhas.find((x) => x.id === i);
  if (!l) return erro(404, 'Tarefa não encontrada.');
  const edita = depoisDe(s.fase, 'orcamento') && s.fase !== 'cancelado', deps = lerElos(l.depende), abaixo = new Set([l.id]);
  for (const x of p.linhas) if (abaixo.has(x.pai)) abaixo.add(x.id);
  const outras = Object.fromEntries([['', 'Nenhuma'], ...p.linhas.filter((x) => !abaixo.has(x.id) && !p.linhas.some((y) => y.id === l.pai && y.id === x.id)).map((x) => [x.id, `${x.numero} ${x.nome}`])]);
  const elo = (e?: (typeof deps)[number]) => `<div class="elo-linha">${escolha('d_id', 'Depende de', outras, e?.id ?? '')}${escolha('d_tipo', 'Como', elos, e?.tipo ?? 'TI')}${campo('d_folga', 'Folga em dias', e?.folga ?? 0, 'number', 'min="-99" max="99"')}</div>`;
  const b = p.base?.find((x) => x.id === l.id);
  return pagina({ titulo: l.nome, quem, aqui: '/servicos', corpo: `${topo(l.nome, `<span class="selo${l.pct >= 100 ? ' bom' : l.atrasada ? ' ruim' : ' calmo'}">${l.pct >= 100 ? 'Pronta' : l.atrasada ? 'Em atraso' : l.pct ? 'Em andamento' : 'Não iniciada'}</span>`, h(`${l.numero}${l.critica ? ' · no caminho crítico' : ''}${b ? ` · linha de base: ${dia(b.inicio, 'pt', 'medium')} a ${dia(b.fim, 'pt', 'medium')}` : ''}`))}
<form method="post" action="/portal/cronograma" data-fecha><input type="hidden" name="servico" value="${s.id}"><input type="hidden" name="id" value="${l.id}"><fieldset${edita ? '' : ' disabled'}><section class="cartao">${campo('nome', 'Tarefa', l.nome, 'text', 'required')}${l.resumo ? `<p class="nota">Etapa com subtarefas: datas, duração e progresso saem delas. De ${h(dia(l.inicio, 'pt', 'medium'))} a ${h(dia(l.fim, 'pt', 'medium'))}, ${l.pct}% pronta.</p>` : `<div class="grade">${campo('inicio', 'Início', l.inicio, 'date', 'required')}${campo('dias', 'Duração em dias úteis (0 é marco)', l.dias, 'number', 'min="0" max="999" required')}${campo('pct', 'Progresso, em %', l.pct, 'number', 'min="0" max="100" step="5" required')}</div>`}<div class="grade">${escolha('responsavel', 'Responsável', opcoes(g.l, l.responsavel), l.responsavel)}${escolha('prioridade', 'Prioridade', prioridades as unknown as Record<string, string>, String(l.prioridade))}</div></section>
${l.resumo ? '' : `<section class="cartao"><h2>Dependências</h2><div data-elos>${[...deps, undefined].map(elo).join('')}</div><button type="button" class="claro" data-mais-elo>${icone('mais')}Outra dependência</button></section><section class="cartao"><h2>O que aconteceu de verdade</h2><div class="grade">${campo('real_inicio', 'Início real', l.real_inicio, 'date')}${campo('real_fim', 'Fim real', l.real_fim, 'date')}</div><p class="nota">São preenchidos ao mudar o progresso. Corrija se a data foi outra.</p></section>`}
<section class="cartao">${campo('nota', 'Anotações', l.nota, 'longo')}</section></fieldset>${edita ? `<div class="rodape"><button name="acao" value="mudar">Salvar</button>${maisAcoes(`<button name="acao" value="subir" formnovalidate>Subir</button><button name="acao" value="descer" formnovalidate>Descer</button><button name="acao" value="recuar" formnovalidate>Virar subtarefa</button><button name="acao" value="avancar" formnovalidate>Sair da etapa</button><button class="risco leve" name="acao" value="apagar" formnovalidate data-confirma="Apagar esta tarefa${l.resumo ? ' e todas as subtarefas' : ''}?">${icone('apagar')}Apagar</button>`)}</div>` : ''}</form>` });
};
const telaNova = async (env: Ambiente, quem: Quem, s: Servico) => {
  const p = await dados(env).projeto(s.id), nomes = p.linhas.map((l) => [l.id, `${l.numero} ${l.nome}`]);
  return pagina({ titulo: 'Nova tarefa', quem, aqui: '/servicos', corpo: `${topo('Nova tarefa')}<form method="post" action="/portal/cronograma" data-fecha><input type="hidden" name="servico" value="${s.id}"><section class="cartao">${campo('nome', 'Tarefa', '', 'text', 'required autofocus')}<div class="grade">${escolha('pai', 'Dentro da etapa', Object.fromEntries([['', 'Nenhuma, primeiro nível'], ...nomes]), '')}${campo('dias', 'Duração em dias úteis (0 é marco)', 1, 'number', 'min="0" max="999" required')}${campo('inicio', 'Não começa antes de', '', 'date')}</div><p class="nota">Dependências, responsável e prioridade ficam na própria tarefa: toque nela depois de criar.</p></section><div class="rodape"><button name="acao" value="nova">Incluir</button></div></form>` });
};
const telaRegistro = async (env: Ambiente, quem: Quem, s: Servico, qual: string) => {
  const d = dados(env), r = ehId(qual) ? await d.registro(qual) : null, tipo = (r?.tipo ?? qual) as TipoRegistro;
  if (!Object.hasOwn(tiposRegistro, tipo) || (r && r.servico !== s.id)) return erro(404, 'Registro não encontrado.');
  const [p, g] = await Promise.all([d.projeto(s.id), pessoas(env)]), x = r ? JSON.parse(r.dados) : {}, folhas = Object.fromEntries([['', 'Projeto todo'], ...p.linhas.map((l) => [l.id, `${l.numero} ${l.nome}`])]);
  const nome = { diario: 'Diário de bordo', risco: 'Risco', problema: 'Problema', apontamento: 'Apontamento de horas' }[tipo], graus = nivelRisco as unknown as Record<string, string>;
  const corpo = tipo === 'diario' ? `<div class="grade">${campo('data', 'Dia', r?.data ?? hoje(), 'date', 'required')}${escolha('tarefa', 'Tarefa', folhas, x.tarefa ?? '')}</div>${campo('titulo', 'Resumo do dia', r?.titulo, 'text', 'required')}${campo('texto', 'O que aconteceu, quem estava, o que ficou combinado', r?.texto, 'longo')}`
    : tipo === 'apontamento' ? `<div class="grade">${campo('data', 'Dia', r?.data ?? hoje(), 'date', 'required')}${campo('horas', 'Horas', x.horas ? String(x.horas).replace('.', ',') : '', 'text', 'inputmode="decimal" required')}${escolha('responsavel', 'Quem trabalhou', opcoes(g.l, r?.responsavel), r?.responsavel ?? quem.id)}${escolha('tarefa', 'Tarefa', folhas, x.tarefa ?? '')}</div>${campo('titulo', 'O que foi feito', r?.titulo, 'text', 'required')}`
    : `${campo('titulo', tipo === 'risco' ? 'O que pode acontecer' : 'O que aconteceu', r?.titulo, 'text', 'required')}<div class="grade">${tipo === 'risco' ? `${escolha('chance', 'Chance', graus, String(x.chance ?? 2))}${escolha('impacto', 'Impacto', graus, String(x.impacto ?? 2))}` : escolha('impacto', 'Gravidade', graus, String(x.impacto ?? 2))}${escolha('estado', 'Situação', estados[tipo], r?.estado || 'aberto')}${escolha('responsavel', 'Quem cuida', opcoes(g.l, r?.responsavel), r?.responsavel ?? '')}${campo('prazo', 'Resolver até', r?.prazo, 'date')}${escolha('tarefa', 'Tarefa', folhas, x.tarefa ?? '')}</div>${campo('texto', tipo === 'risco' ? 'O que faremos para evitar ou reduzir' : 'Causa e solução', r?.texto, 'longo')}`;
  return pagina({ titulo: nome, quem, aqui: '/servicos', corpo: `${topo(nome, '', r ? `Por ${h(g.l.find((u) => u.email === r.quem)?.nome || r.quem)}` : '')}<form method="post" action="/portal/cronograma" data-fecha><input type="hidden" name="servico" value="${s.id}"><input type="hidden" name="tipo" value="${tipo}">${r ? `<input type="hidden" name="id" value="${r.id}">` : ''}<section class="cartao">${corpo}</section><div class="rodape"><button name="acao" value="registrar">Salvar</button>${r && (quem.nivel > 1 || r.quem === quem.email) ? maisAcoes(`<button class="risco leve" name="acao" value="apagar-registro" formnovalidate data-confirma="Apagar este registro?">${icone('apagar')}Apagar</button>`) : ''}</div></form>` });
};

const gravar = async (f: URLSearchParams, env: Ambiente, quem: Quem) => {
  const d = dados(env), v = (k: string, max = 300) => limpo(f, k, max), acao = v('acao'), i = v('servico', 40), s = ehId(i) ? await d.servico(i) : null;
  if (!s) return erro(404, 'Serviço não encontrado.');
  const volta = (ver = v('ver', 20)) => ir(`/portal/cronograma?id=${s.id}${ver ? `&ver=${ver}` : ''}`);
  if (acao === 'registrar' || acao === 'apagar-registro') {
    const r = ehId(v('id', 40)) ? await d.registro(v('id', 40)) : null, tipo = (r?.tipo ?? v('tipo')) as TipoRegistro;
    if (!Object.hasOwn(tiposRegistro, tipo) || (r && r.servico !== s.id) || (f.has('id') && !r)) return erro(404, 'Registro não encontrado.');
    if (acao === 'apagar-registro') { if (quem.nivel < 2 && r?.quem !== quem.email) return semNivel(2); if (r) await d.apagarRegistro(r.id, quem.email); return volta(tipo); }
    const data = v('data', 10) || r?.data || hoje(), certo = (t: string) => /^\d{4}-\d\d-\d\d$/.test(t), horas = Number(v('horas', 8).replace(',', '.')), estado = v('estado', 20), grau = (k: string) => (['1', '2', '3'].includes(v(k)) ? Number(v(k)) : 2), tarefa = ehId(v('tarefa', 40)) ? v('tarefa', 40) : '', dono = ehId(v('responsavel', 40)) ? (await d.usuario(v('responsavel', 40)))?.id ?? '' : '';
    if (!v('titulo') || !certo(data)) return erro(400, 'Faltam a data e o resumo.');
    if (tipo === 'apontamento' && !(horas > 0 && horas <= 24)) return erro(400, 'As horas vão de 0,1 a 24 por dia.');
    if (Object.keys(estados[tipo]).length && !Object.hasOwn(estados[tipo], estado)) return erro(400, 'Situação inválida.');
    await d.gravarRegistro({ servico: s.id, tipo, data, titulo: v('titulo'), texto: v('texto', 6000), estado: Object.keys(estados[tipo]).length ? estado : '', responsavel: dono, prazo: certo(v('prazo', 10)) ? v('prazo', 10) : '', dados: JSON.stringify({ ...(tarefa ? { tarefa } : {}), ...(tipo === 'apontamento' ? { horas } : tipo === 'risco' ? { chance: grau('chance'), impacto: grau('impacto') } : tipo === 'problema' ? { impacto: grau('impacto') } : {}) }) }, quem.email, r?.id);
    return volta(tipo);
  }
  if (quem.nivel < 2 && ['base', 'usar-base', 'apagar-base'].includes(acao)) return semNivel(2);
  const campos: Record<string, string> = {};
  for (const k of ['id', 'pai', 'depois', 'nome', 'dias', 'inicio', 'fim', 'pct', 'prioridade', 'responsavel', 'nota', 'real_inicio', 'real_fim', 'depende', 'cal']) if (f.has(k)) campos[k] = v(k, k === 'nota' ? 4000 : k === 'depende' ? 4000 : 200);
  if (f.has('d_id')) { const [ids, tipos, folgas] = ['d_id', 'd_tipo', 'd_folga'].map((k) => f.getAll(k)); campos.depende = JSON.stringify(ids.map((x, n) => ({ id: x, tipo: tipos[n], folga: Number(folgas[n]) || 0 })).filter((x) => ehId(x.id))); }
  const ruim = await d.mexer(s.id, acao, campos, quem.email);
  if (ruim) return erro(400, ruim);
  if (!f.has('json')) return volta();
  const [novo, p, g] = [(await d.servico(s.id))!, await d.projeto(s.id), await pessoas(env)];
  return Response.json(paraTela(novo, p, g.nomes, quem), { headers: { 'Cache-Control': 'no-store' } });
};

export const cronograma = async (busca: URLSearchParams, forma: URLSearchParams | null, env: Ambiente, quem: Quem) => {
  if (forma) return gravar(forma, env, quem);
  const i = busca.get('id'), s = ehId(i) ? await dados(env).servico(i) : null;
  if (!s) return erro(404, 'Serviço não encontrado.');
  if (busca.has('nova')) return telaNova(env, quem, s);
  if (busca.has('tarefa')) return telaTarefa(env, quem, s, busca.get('tarefa')!);
  if (busca.has('registro')) return telaRegistro(env, quem, s, busca.get('registro')!);
  return telaProjeto(busca, env, quem, s);
};
