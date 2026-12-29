// Serviços: quadro por fase, detalhe com o caminho guiado e tudo o que se registra em cada passo.
import { dados, type DadosServico, type Orcamento, type Servico, type Usuario } from './banco.ts';
import { atalhos, camposCliente, chaveCerta, criarFicha, dadosCliente, ehCliente, falta, lerTodos, lerUm, link, nomeDe, type Ficha } from './clientes.ts';
import { ehEmail, entregar, type Ambiente } from './contato.ts';
import { caixa, carta, seguro } from './emails.ts';
import { aberto, caminho, contagem, cores, faixaDe, faixas, fases, nomeSub, ordem, passos, prazoDe, relogios, situacao, subs, type Cor, type Faixa, type Fase, type Passo, type Regras, type Relogio } from './fases.ts';
import { ler, linhaOrcamento, numero, conta, dinheiro, fluxoDe, situacoes } from './orcamentos.ts';
import type { Resumo } from './projeto.ts';
import { camposProposta, estiloProposta, folha, type CampoProposta } from './proposta.ts';
import { campo, dia, ehId, erro, escolha, h, hoje, icone, ir, limpo, linguas, linhaTempo, maisAcoes, pagina, semNivel, topo, vazio, type Quem } from './tela.ts';

export interface Contexto { servicos: Servico[]; projetos: Record<string, Resumo>; regras: Regras; clientes: Map<string, Ficha>; gente: Map<string, string>; pessoas: Usuario[] }
/** O que toda lista de serviços precisa. */
export const contexto = async (env: Ambiente): Promise<Contexto> => {
  const d = dados(env), clientes = new Map(await lerTodos(env)), [servicos, projetos, regras, pessoas] = await Promise.all([d.servicos(), d.projetos(), d.regras(), d.usuarios()]);
  return { servicos, projetos, regras, clientes, pessoas, gente: new Map(pessoas.map((u) => [u.id, u.nome || u.email])) };
};
export const faixaServico = (s: Servico, c: Pick<Contexto, 'projetos' | 'regras'>): Faixa => faixaDe(s, c.regras, c.projetos[s.id] ?? null, hoje());
const cor = (s: Servico, c: Contexto) => `p-${aberto(s) ? c.regras.cores[faixaServico(s, c)] : 'cinza'}`;
const curta = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;
const prazoTexto = (s: Servico, c: Contexto) => { const p = prazoDe(s, c.regras, c.projetos[s.id] ?? null); return !aberto(s) ? nomeSub(s) : p ? `${curta(p)} · ${contagem(p, hoje())}` : 'Sem prazo'; };
export const seloPrazo = (s: Servico, c: Contexto) => `<span class="selo prazo ${cor(s, c)}">${h(prazoTexto(s, c))}</span>`;
const cliente = (s: Servico, c: Contexto) => { const f = c.clientes.get(s.cliente); return f ? nomeDe(f) : 'Sem ficha'; };
export const rotuloNumero = (s: Servico) => (s.numero.startsWith('S-') ? `Solicitação ${s.numero.slice(2)}` : `OS ${s.numero}`);
export const linhaServico = (s: Servico, c: Contexto) => `<li><a data-janela href="/portal/servicos?id=${s.id}"><i class="ponto ${cor(s, c)}"></i><span class="txt"><b>${h(cliente(s, c))}</b><small>${h(situacao(s))} · ${h(rotuloNumero(s))}</small></span>${seloPrazo(s, c)}</a></li>`;
const barra = (p: Resumo) => `<div class="medidor" role="img" aria-label="Feito ${p.pct}%, planejado ${p.plano}%"><i data-l="${p.pct}"></i><u data-e="${p.plano}"></u></div>`;
const emExecucao = (s: Servico) => s.fase === 'andamento' || (s.fase === 'pagamento' && s.sub === 'recebido') || s.fase === 'finalizado';

const cartao = (s: Servico, c: Contexto, arrasta: boolean) => {
  const p = c.projetos[s.id], lider = c.gente.get(s.responsavel) ?? '', nome = cliente(s, c);
  return `<a class="ficha tinta-prazo ${cor(s, c)}" data-janela${arrasta ? ` data-arrasta="${s.id}" draggable="true"` : ''} href="/portal/servicos?id=${s.id}" data-grupo="${aberto(s) ? faixaServico(s, c) : 'fim'}" data-texto="${h([s.numero, s.titulo, nome, lider, nomeSub(s)].join(' ').toLowerCase())}"><small>${h(rotuloNumero(s))}</small><b>${h(nome)}</b><span>${h(s.titulo)}</span><p><strong>${h(nomeSub(s))}</strong></p>${p && emExecucao(s) ? `${barra(p)}<p>Feito ${p.pct}%, planejado ${p.plano}%</p>` : ''}<p>${lider ? `Líder: ${h(lider)}` : 'Sem líder'}</p>${seloPrazo(s, c)}</a>`;
};
const telaQuadro = async (busca: URLSearchParams, env: Ambiente, quem: Quem) => {
  const c = await contexto(env), porPrazo = busca.get('ver') === 'prazo', vivos = c.servicos.filter(aberto), arrasta = !porPrazo && quem.nivel > 1, onde = (s: Servico) => prazoDe(s, c.regras, c.projetos[s.id] ?? null), h0 = hoje();
  const ordenar = (l: Servico[]) => [...l].sort((a, b) => (onde(a) || '9').localeCompare(onde(b) || '9'));
  const coluna = (nome: string, l: Servico[], solta = '') => `<section class="coluna${solta ? ` f-${solta}" data-solta="${solta}` : ''}"><h2>${nome}<span data-soma>${l.length}</span></h2><div class="pilha">${ordenar(l).map((s) => cartao(s, c, arrasta)).join('')}</div></section>`;
  const quadro = porPrazo
    ? `<div class="quadro">${(['atrasado', 'urgente', 'atencao', 'folga', 'sem'] as Faixa[]).map((f) => coluna(faixas[f], vivos.filter((s) => faixaServico(s, c) === f))).join('')}</div>`
    // Avaliados saem do quadro depois de 60 dias; continuam na ficha do cliente e na busca.
    : `<div class="quadro"${arrasta ? ' data-quadro="/portal/servicos" data-campo="fase"' : ''}>${ordem.filter((f) => f !== 'cancelado').map((f) => coluna(fases[f], c.servicos.filter((s) => s.fase === f && (aberto(s) || s.entregue >= new Date(Date.parse(h0) - 60 * 86_400_000).toISOString().slice(0, 10))), f)).join('')}</div>`;
  return pagina({ titulo: 'Serviços', quem, aqui: '/servicos', corpo: `${topo('Serviços', `<nav class="troca"><a href="/portal/servicos"${porPrazo ? '' : ' aria-current="page"'}>Fases</a><a href="/portal/servicos?ver=prazo"${porPrazo ? ' aria-current="page"' : ''}>Prazo</a></nav><label class="filtro">${icone('buscar')}<input type="search" data-filtra=".ficha" placeholder="Filtrar" aria-label="Filtrar serviços"></label><a class="botao" data-janela href="/portal/servicos?novo">${icone('mais')}Nova solicitação</a>`, '<span class="so-mouse">A fase muda sozinha com o que acontece no serviço.</span>')}
<div class="chips cores" data-chips=".ficha"><button type="button" aria-pressed="true" data-chip="">Todos</button>${(Object.keys(faixas) as Faixa[]).map((f) => `<button type="button" aria-pressed="false" data-chip="${f}"><i class="ponto p-${c.regras.cores[f]}"></i>${faixas[f]} ${vivos.filter((s) => faixaServico(s, c) === f).length}</button>`).join('')}</div>
${c.servicos.length ? quadro : `<section class="cartao">${vazio('Nenhum serviço ainda. Cada contato do site abre uma solicitação aqui.')}</section>`}` });
};

// ---------- detalhe ----------
const perguntas = { hoje: 'Como funciona hoje, do começo ao fim?', gente: 'Quem faz e quem recebe o resultado?', trava: 'Onde para, volta ou é digitado de novo?', erro: 'O que acontece quando dá errado?', formatos: 'Em que está hoje: papel, planilha, WhatsApp, sistema?', tentou: 'O que já tentaram?', decide: 'Quem decide e quem cuidaria do processo?', seguranca: 'Uma falha aqui pode ferir alguém?', bom: 'Como seria um bom resultado em três meses?' } as const;
const custos = { pessoas: 'Pessoas', horas: 'Horas por semana, cada uma', custo: 'Custo da hora' } as const;
const canais = { WhatsApp: 'WhatsApp', telefone: 'Telefone', 'e-mail': 'E-mail', vídeo: 'Vídeo', visita: 'Visita' };
const formas = { Pix: 'Pix', Boleto: 'Boleto', Transferência: 'Transferência', Cartão: 'Cartão', Outra: 'Outra' };
export const lerDados = (s: Servico) => JSON.parse(s.dados || '{}') as DadosServico;
const gente = (c: Contexto, atual = '') => Object.fromEntries([['', 'Escolha'], ...c.pessoas.filter((u) => u.estado === 'ativo' || u.id === atual).map((u) => [u.id, u.nome || u.email])]);
const opcoesFase = Object.fromEntries(ordem.flatMap((f) => (f === 'andamento' ? [['andamento:', fases.andamento]] : Object.entries(subs[f]).map(([k, n]) => [`${f}:${k}`, f === 'cancelado' ? n : `${fases[f]}: ${n.toLowerCase()}`]))));
const formaFase = (s: Servico, valor: string) => `<form method="post" action="/portal/servicos"><input type="hidden" name="id" value="${s.id}">${escolha('para', 'Nova fase', opcoesFase, valor)}<label>Motivo da mudança<textarea name="motivo" maxlength="500" minlength="5" required></textarea></label><p class="nota">O motivo fica registrado no histórico e nos logs.</p><button name="acao" value="fase">Mudar a fase</button></form>`;
const linkAvaliacao = (env: Ambiente, s: Servico) => `${env.SITE}/avaliacao?t=${s.token}`;

const telaUm = async (env: Ambiente, quem: Quem, s: Servico) => {
  const d = dados(env), [c, orcs, regs] = await Promise.all([contexto(env), d.orcamentosDe(s.id), d.registros(s.id)]);
  const passado = await d.historicoDe([s.id, ...orcs.map((o) => o.id)]);
  const f = c.clientes.get(s.cliente), x = lerDados(s), p = c.projetos[s.id] ?? null, o: Orcamento | undefined = orcs[0], pagos = x.pagamentos ?? [], gestor = quem.nivel > 1;
  const estados = caminho({ fase: s.fase, sub: s.sub, contato: !!x.contato, cadastro: !!f && ehCliente(f), orcamento: o?.estado ?? '', pct: p?.pct ?? 0, entrega: !!x.entrega, feedback: !!x.feedback });
  const forma = (corpo: string, para = 'servicos') => `<form method="post" action="/portal/${para}"><input type="hidden" name="id" value="${s.id}">${corpo}</form>`;
  const abrirOrc = (texto: string) => (o ? `<a class="botao" data-janela href="/portal/orcamentos?id=${o.id}">${texto}</a>` : ''), soGestor = '<p>Este passo é feito por quem tem nível 2.</p>', total = o && gestor ? conta(ler(o)).total : 0, recebido = pagos.reduce((t, y) => t + y.valor, 0), $ = (n: number) => h(dinheiro(n, { moeda: o ? ler(o).moeda : 'BRL', idioma: 'pt' }));
  const dataHora = (q?: string) => (q ? new Date(q).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' }) : ''), sem = f ? falta(f) : [], url = linkAvaliacao(env, s), primeiro = (f?.nome ?? '').split(' ')[0];
  const formaPagar = `<div class="grade">${campo('valor', 'Valor recebido', '', 'text', 'inputmode="decimal" required')}${campo('data', 'Data', hoje(), 'date', 'required')}${escolha('forma', 'Forma', formas, 'Pix')}</div>${campo('nota', 'Observação')}<button name="acao" value="pagar">${icone('certo')}Registrar pagamento</button>`;
  // Cada passo: o que mostrar feito e o que pedir agora.
  const conteudo: Record<Passo, [string, string]> = {
    contato: [x.contato ? [`${x.contato.quando ? dia(x.contato.quando.slice(0, 10), 'pt', 'medium') : ''}`, x.contato.canal && `por ${x.contato.canal}`, c.gente.get(s.responsavel) && `líder: ${c.gente.get(s.responsavel)}`].filter(Boolean).join(', ') : '', `<p>Fale com o cliente e diga quem lidera o projeto.</p>${forma(`<div class="grade">${escolha('responsavel', 'Líder do projeto', gente(c, s.responsavel), s.responsavel || quem.id).replace('<select ', '<select required ')}${escolha('canal', 'Como foi o contato', canais, 'WhatsApp')}</div>${campo('nota', 'O que ficou combinado', '', 'longo')}<button name="acao" value="contato">${icone('certo')}Registrar primeiro contato</button>`)}`],
    cadastro: [f ? [f.empresa, f.documento].filter(Boolean).join(', ') : '', f ? `<p>Falta: ${h(sem.join(', '))}.</p><form method="post" action="/portal/clientes"><input type="hidden" name="chave" value="${h(s.cliente)}"><input type="hidden" name="servico" value="${s.id}">${camposCliente(f)}<button name="acao" value="salvar">Salvar cadastro</button></form>` : '<p>A ficha deste contato foi apagada.</p>'],
    orcamento: [o ? `${o.numero}, ${situacoes[o.estado as keyof typeof situacoes].toLowerCase()}` : '', !gestor ? soGestor : o?.estado === 'ajuste' ? `<p>O cliente pediu um ajuste. Refaça e envie de novo.</p>${abrirOrc('Ver o pedido')}` : o?.estado === 'recusado' ? `<p>O cliente recusou. Você pode revisar e enviar de novo, ou encerrar em "Mudar a fase".</p>${abrirOrc('Abrir o orçamento')}` : `<p>Itens, condições e o cronograma macro saem juntos.</p><a class="botao" data-janela href="/portal/orcamentos?novo=${s.id}">${icone('orcamentos')}Gerar orçamento</a>`],
    envio: [o && fluxoDe(o).enviado ? `Enviado em ${dataHora(fluxoDe(o).enviado)}` : '', gestor ? `<p>Confira a folha e envie por e-mail ou pelo link.</p>${abrirOrc('Conferir e enviar')}` : soGestor],
    aceite: [o && fluxoDe(o).resposta ? `${fluxoDe(o).resposta!.nome}, em ${dataHora(fluxoDe(o).resposta!.quando)}` : '', `<p>${o && fluxoDe(o).visto ? `O cliente abriu em ${dataHora(fluxoDe(o).visto)}.` : 'O cliente ainda não abriu.'} O aceite dele abre o próximo passo sozinho.</p>${gestor ? abrirOrc('Abrir o orçamento') : ''}`],
    pagamento: [gestor && pagos.length ? `${$(recebido)} de ${$(total)}` : pagos.length ? 'Recebido' : '', gestor ? `<p>Registre a entrada ou o valor todo. O registro libera a execução e guarda a linha de base do cronograma.</p>${forma(formaPagar)}` : soGestor],
    execucao: [p ? `${p.feitas} de ${p.total} tarefas` : '', `<p>${p ? `Feito ${p.pct}%, planejado ${p.plano}%.${p.proxima ? ` Agora: ${h(p.proxima)}.` : ''}` : 'Monte as tarefas no cronograma.'} Com tudo em 100%, o serviço vai para a entrega.</p><a class="botao" href="/portal/cronograma?id=${s.id}">${icone('projeto')}Abrir o cronograma</a>`],
    entrega: [x.entrega ? `Avisada em ${dataHora(x.entrega.quando)}` : '', !gestor ? soGestor : `<p>Avise a entrega. A mensagem leva o link da avaliação.</p>${forma(`${campo('para', 'E-mail do cliente', f?.email, 'email')}<label>Mensagem<textarea name="recado" maxlength="3000">${h(f?.idioma === 'en' ? `Hello, ${primeiro}.\n\nWe have completed "${s.titulo}". If anything needs adjusting, just reply to this email.\n\nYour opinion helps us improve. It takes one minute.` : `Olá, ${primeiro}.\n\nConcluímos o serviço "${s.titulo}". Se algo precisar de ajuste, é só responder a este e-mail.\n\nSua opinião nos ajuda a melhorar. Leva um minuto.`)}</textarea></label><div class="acoes"><button name="acao" value="entregar">${icone('enviar')}Enviar aviso</button><button class="claro" name="acao" value="entregue" formnovalidate>Já avisei por outro meio</button></div>`)}`],
    feedback: [x.feedback ? `Nota ${x.feedback.nota} de 5${x.feedback.texto ? `: ${x.feedback.texto}` : ''}` : '', `<p>O cliente responde pelo link, uma vez só.</p><div class="rapidas"><button type="button" class="rapida" data-copia-texto="${h(url)}">${icone('copiar')}Copiar o link</button><a class="rapida" href="${h(url)}" target="_blank" rel="noopener">${icone('site')}Ver como o cliente</a></div><details><summary>O cliente respondeu por outro meio</summary>${forma(`<div class="grade">${escolha('nota', 'Nota', { 5: '5, excelente', 4: '4, bom', 3: '3, regular', 2: '2, ruim', 1: '1, péssimo' }, '5')}${campo('nome', 'Quem respondeu', f?.nome, 'text', 'required')}</div>${campo('texto', 'O que disse', '', 'longo')}<button name="acao" value="feedback">Registrar avaliação</button>`)}</details>`],
  };
  const chaves = Object.keys(passos) as Passo[];
  const guia = `<ol class="guia">${chaves.map((k, i) => { const e = estados[k], [feito, agora] = conteudo[k]; return `<li class="g-${e}"><i>${e === 'feito' ? icone('certo') : e === 'travado' ? icone('cadeado') : i + 1}</i><div><b>${passos[k]}</b>${e === 'feito' ? (feito ? `<small>${h(feito)}</small>` : '') : e === 'travado' ? `<small>${s.fase === 'cancelado' ? 'Serviço cancelado' : `Abre depois de: ${passos[chaves[i - 1]].toLowerCase()}`}</small>` : e === 'pendente' ? `<details><summary>Ficou para trás: completar</summary>${agora}</details>` : agora}</div></li>`; }).join('')}</ol>`;
  const riscos = regs.filter((r) => r.tipo === 'risco' && r.estado !== 'encerrado').length, problemas = regs.filter((r) => r.tipo === 'problema' && r.estado !== 'resolvido').length, horas = regs.filter((r) => r.tipo === 'apontamento').reduce((t, r) => t + (Number(JSON.parse(r.dados).horas) || 0), 0);
  const par = (r: string, v: string) => `<div><dt>${r}</dt><dd>${v}</dd></div>`;
  const projeto = `<section class="cartao"><h2>Projeto${p ? `<a href="/portal/cronograma?id=${s.id}">Abrir o cronograma</a>` : ''}</h2>${p ? `<div class="placar"><div><b>${p.plano}%</b><span>planejado</span></div><div><b>${p.pct}%</b><span>concluído</span></div></div>${barra(p)}<dl class="dados">${par('Período', `${dia(p.inicio, 'pt', 'medium')} a ${dia(p.fim, 'pt', 'medium')}`)}${p.baseFim ? par('Linha de base', `${dia(p.baseFim, 'pt', 'medium')}${p.desvio ? `, ${Math.abs(p.desvio)} ${Math.abs(p.desvio) === 1 ? 'dia útil' : 'dias úteis'} ${p.desvio > 0 ? 'depois' : 'antes'}` : ', no prazo'}`) : ''}${par('Tarefas', `${p.feitas} de ${p.total}${p.atrasadas ? `, ${p.atrasadas} em atraso` : ''}`)}${riscos || problemas ? par('Em aberto', [riscos && `${riscos} ${riscos === 1 ? 'risco' : 'riscos'}`, problemas && `${problemas} ${problemas === 1 ? 'problema' : 'problemas'}`].filter(Boolean).join(', ')) : ''}${horas ? par('Horas apontadas', horas.toLocaleString('pt-BR')) : ''}</dl>` : '<p>O cronograma macro nasce com o orçamento.</p>'}</section>`;
  const time = (x.time ?? []).map((i) => c.gente.get(i)).filter(Boolean);
  const lista = (nomes: Record<string, string>, letra: string, v: Record<string, string> = {}, tipo = 'longo') => Object.entries(nomes).map(([k, r]) => campo(`${letra}_${k}`, r, v[k], k === 'validade' ? 'date' : ['responsavel', 'prazo', 'valor'].includes(k) ? 'text' : tipo)).join('');
  const [pess, hs, custo] = (['pessoas', 'horas', 'custo'] as const).map((k) => Number((x.conta?.[k] ?? '').replace(',', '.')) || 0), ano = pess * hs * 48;
  return pagina({ titulo: f ? nomeDe(f) : s.titulo, quem, aqui: '/servicos', corpo: `${topo(f ? nomeDe(f) : s.titulo, seloPrazo(s, c), h(`${rotuloNumero(s)} · ${s.titulo}`))}<div data-larga hidden></div>
<ol class="trilho">${ordem.filter((k) => k !== 'cancelado').map((k) => `<li${s.fase !== 'cancelado' && ordem.indexOf(k) <= ordem.indexOf(s.fase) ? ` class="${k === s.fase ? 'aqui' : 'foi'}"` : ''}>${fases[k]}${k === s.fase ? `<small>${h(nomeSub(s))}</small>` : ''}</li>`).join('')}</ol>${s.fase === 'cancelado' ? '<p class="alerta">Serviço cancelado. Para retomar, mude a fase.</p>' : ''}
<div class="duas servico"><section class="cartao"><h2>Próximos passos</h2>${guia}</section><div class="pilha-larga">
${x.pedido ? `<section class="cartao"><h2>O que o cliente pediu</h2><div class="recado">${h(x.pedido)}</div></section>` : ''}
<section class="cartao"><h2>Cliente${f ? `<a data-janela href="${h(link(s.cliente))}">Abrir a ficha</a>` : ''}</h2>${f ? `${dadosCliente(f)}<div class="rapidas">${atalhos(f)}<a class="rapida" data-janela href="/portal/agenda?novo&cliente=${encodeURIComponent(s.cliente)}">${icone('agenda')}Compromisso</a></div>` : '<p>Ficha apagada.</p>'}</section>
${projeto}
<section class="cartao"><h2>Time</h2><dl class="dados">${par('Líder', h(c.gente.get(s.responsavel) ?? 'A definir'))}${par('Participam', h(time.join(', ') || 'Só o líder'))}</dl><details><summary>Editar título, líder e time</summary>${forma(`${campo('titulo', 'Serviço', s.titulo, 'text', 'required')}${escolha('responsavel', 'Líder do projeto', gente(c, s.responsavel), s.responsavel)}<fieldset class="opcoes"><legend>Quem mais participa</legend>${c.pessoas.filter((u) => u.estado === 'ativo').map((u) => `<label><input type="checkbox" name="time" value="${u.id}"${x.time?.includes(u.id) ? ' checked' : ''}><span>${h(u.nome || u.email)}</span></label>`).join('')}</fieldset>${campo('nota', 'Anotações', s.nota, 'longo')}<button name="acao" value="salvar">Salvar</button>`)}</details>${s.nota ? `<div class="recado">${h(s.nota)}</div>` : ''}</section>
${gestor && (orcs.length || pagos.length) ? `<section class="cartao"><h2>Orçamentos e pagamentos</h2><ul class="lista">${orcs.map(linhaOrcamento).join('')}</ul>${pagos.length ? `<ul class="resumo-itens">${pagos.map((y) => `<li><span>${h(dia(y.data, 'pt', 'medium'))}, ${h(y.forma)}${y.nota ? `<small>${h(y.nota)}</small>` : ''}</span><b>${$(y.valor)}</b>${quem.nivel > 2 ? forma(`<input type="hidden" name="pagamento" value="${y.id}"><button class="risco leve so-icone" name="acao" value="tirar-pagamento" aria-label="Apagar registro" data-confirma="Apagar este registro de pagamento?">${icone('apagar')}</button>`) : ''}</li>`).join('')}<li class="total"><span>Recebido</span><b>${$(recebido)}</b></li></ul>${total - recebido > 0.004 ? `<p>Falta receber ${$(total - recebido)}.</p>` : ''}` : ''}${s.fase !== 'pagamento' && s.orcamento ? `<details><summary>Registrar outro pagamento</summary>${forma(formaPagar)}</details>` : ''}${['pagamento', 'andamento', 'finalizado'].includes(s.fase) ? `<a class="botao claro" data-janela href="/portal/orcamentos?novo=${s.id}">Orçamento adicional</a>` : ''}</section>` : ''}
</div></div>
<details class="cartao"><summary>Primeira conversa e proposta de Raio-X</summary>${forma(`${lista(perguntas, 'r', x.respostas)}<h3>Quanto custa hoje</h3><div class="grade">${lista(custos, 'c', x.conta, 'text')}</div>${ano ? `<p class="recado">Esse trabalho ocupa ${ano.toLocaleString('pt-BR')} horas por ano${custo ? `, ou R$ ${Math.round(ano * custo).toLocaleString('pt-BR')}` : ''}, em 48 semanas. É o custo de hoje, não a economia prometida.</p>` : ''}${gestor ? `<h3>Proposta de Raio-X</h3>${lista(camposProposta, 'p', x.proposta)}` : ''}<div class="acoes"><button name="acao" value="conversa">Salvar</button>${gestor ? '<button class="claro" name="acao" value="raiox">Salvar e abrir a proposta</button>' : ''}</div>`)}</details>
${gestor ? `<details class="cartao"><summary>Mudar a fase à mão</summary>${formaFase(s, `${s.fase}:${s.fase === 'andamento' ? '' : s.sub}`)}</details>` : ''}
<details class="cartao"><summary>Histórico</summary>${linhaTempo(passado)}</details>
${gestor ? forma(`<div class="rodape"><a class="botao" href="/portal/cronograma?id=${s.id}">${icone('projeto')}Cronograma</a>${maisAcoes(`<button class="risco leve" name="acao" value="apagar" data-confirma="Apagar este serviço? O cronograma, o diário e os registros somem junto. Para só encerrar, mude a fase para Cancelado.">${icone('apagar')}Apagar</button>`)}</div>`) : ''}` });
};
const telaNovo = async (env: Ambiente, quem: Quem, chave: string) => {
  const c = await contexto(env);
  return pagina({ titulo: 'Nova solicitação', quem, aqui: '/servicos', corpo: `${topo('Nova solicitação', '', 'Pedidos do site entram sozinhos. Use esta tela para os que chegam por outro meio.')}<form method="post" action="/portal/servicos"><section class="cartao">${escolha('cliente', 'Quem pediu', { '': 'Novo contato', ...Object.fromEntries([...c.clientes].map(([k, f]) => [k, f.empresa ? `${f.empresa}, ${f.nome}` : f.nome])) }, chave)}<div class="grade" data-so-novo>${campo('nome', 'Nome de quem pediu')}${campo('empresa', 'Empresa')}${campo('telefone', 'WhatsApp', '', 'tel', 'data-mascara="telefone"')}${campo('email', 'E-mail', '', 'email')}</div>${campo('titulo', 'Serviço', '', 'text', 'required placeholder="Ex.: medição da linha 2"')}<div class="grade">${escolha('responsavel', 'Líder do projeto', { ...gente(c), '': 'Definir no primeiro contato' }, '')}${campo('origem', 'De onde veio')}${escolha('idioma', 'Idioma', linguas, 'pt')}</div>${campo('pedido', 'O que a pessoa pediu', '', 'longo')}</section><div class="rodape"><button name="acao" value="criar">Abrir solicitação</button></div></form>` });
};

const gravar = async (f: URLSearchParams, env: Ambiente, quem: Quem) => {
  const d = dados(env), v = (k: string, max = 300) => limpo(f, k, max), acao = v('acao'), i = f.get('id');
  const pessoa = async (k: string) => { const u = ehId(v(k)) ? await d.usuario(v(k)) : null; return u?.estado === 'ativo' ? u.id : ''; };
  if (acao === 'criar') {
    if (!v('titulo')) return erro(400, 'Escreva o nome do serviço.');
    let chave = v('cliente');
    if (chave && !(chaveCerta(chave) && (await lerUm(env, chave)))) return erro(400, 'Cliente não encontrado.');
    if (!chave) {
      if (!v('nome')) return erro(400, 'Falta o nome de quem pediu.');
      if (v('email') && !ehEmail(v('email'))) return erro(400, 'Confira o e-mail.');
      chave = await criarFicha(env, { mensagem: '', nome: v('nome'), empresa: v('empresa'), telefone: v('telefone', 40), email: v('email'), idioma: v('idioma') === 'en' ? 'en' : 'pt', origem: v('origem') });
    }
    return ir(`/portal/servicos?id=${await d.abrirSolicitacao({ cliente: chave, titulo: v('titulo', 200), responsavel: await pessoa('responsavel'), dados: { pedido: v('pedido', 4000) || undefined, origem: v('origem') || undefined } }, quem.email)}`);
  }
  const s = ehId(i) ? await d.servico(i) : null, tela = () => ir(`/portal/servicos?id=${s!.id}`);
  if (!s) return erro(404, 'Serviço não encontrado.');
  const x = lerDados(s), grupo = (nomes: Record<string, string>, letra: string) => Object.fromEntries(Object.keys(nomes).map((k) => [k, v(`${letra}_${k}`, 4000)]).filter(([, t]) => t));
  if (acao === 'contato') {
    const lider = await pessoa('responsavel');
    if (!lider) return erro(400, 'Escolha o líder do projeto.');
    await d.iniciar(s.id, lider, { quando: new Date().toISOString(), canal: Object.hasOwn(canais, v('canal')) ? v('canal') : '', nota: v('nota', 2000) }, quem.email);
    return tela();
  }
  if (acao === 'salvar') {
    if (!v('titulo')) return erro(400, 'Escreva o nome do serviço.');
    const time = (await Promise.all(f.getAll('time').slice(0, 50).map(async (t) => (ehId(t) ? (await d.usuario(t))?.id : '')))).filter((t): t is string => !!t), novo = await pessoa('responsavel');
    await d.mudarServico(s.id, { titulo: v('titulo', 200), nota: v('nota', 6000), responsavel: novo }, quem.email); await d.mudarDados(s.id, { time });
    await d.anotar(quem.email, 'servico', s.id, novo !== s.responsavel ? 'Líder do projeto alterado' : 'Serviço atualizado');
    return tela();
  }
  if (acao === 'conversa' || acao === 'raiox') {
    if (acao === 'raiox' && quem.nivel < 2) return semNivel(2);
    await d.mudarDados(s.id, { respostas: grupo(perguntas, 'r'), conta: grupo(custos, 'c'), ...(quem.nivel > 1 ? { proposta: grupo(camposProposta, 'p') } : {}) });
    await d.anotar(quem.email, 'servico', s.id, 'Primeira conversa atualizada');
    return acao === 'raiox' ? ir(`/portal/servicos?raiox=${s.id}`) : tela();
  }
  if (acao === 'feedback') {
    const nota = Number(v('nota'));
    if (!(nota >= 1 && nota <= 5) || !v('nome')) return erro(400, 'Faltam a nota e o nome.');
    return (await d.avaliar(s.id, { quando: new Date().toISOString(), nota, nome: v('nome', 120), texto: v('texto', 2000) }, quem.email)) ? tela() : erro(409, 'A avaliação abre depois da entrega e vale uma vez.');
  }
  if (quem.nivel < 2) return semNivel(2);
  if (acao === 'fase') {
    const [fase, sub = ''] = v('para').split(':') as [Fase, string], motivo = v('motivo', 500);
    if (!Object.hasOwn(opcoesFase, `${fase}:${sub}`)) return erro(400, 'Fase inválida.');
    if (motivo.length < 5) return erro(400, 'Escreva o motivo da mudança.');
    if (fase === s.fase && (fase === 'andamento' || sub === s.sub)) return erro(400, 'O serviço já está nessa fase.');
    await d.ir(s.id, fase, sub, quem.email, motivo);
    return tela();
  }
  if (acao === 'pagar') {
    const valor = numero(v('valor'));
    if (!(valor > 0) || !/^\d{4}-\d\d-\d\d$/.test(v('data'))) return erro(400, 'Confira o valor e a data.');
    if (!s.orcamento && !['pagamento', 'andamento', 'finalizado'].includes(s.fase)) return erro(409, 'O pagamento abre depois do aceite do orçamento.');
    await d.pagar(s.id, { valor, data: v('data'), forma: Object.hasOwn(formas, v('forma')) ? v('forma') : 'Outra', nota: v('nota'), quem: quem.email });
    return tela();
  }
  if (acao === 'tirar-pagamento') { if (quem.nivel < 3) return semNivel(3); await d.tirarPagamento(s.id, v('pagamento', 40), quem.email); return tela(); }
  if (acao === 'entregar' || acao === 'entregue') {
    if (s.fase !== 'finalizado') return erro(409, 'A entrega abre quando o cronograma chega a 100%.');
    if (acao === 'entregar') {
      const para = v('para', 200).toLowerCase(), recado = v('recado', 3000), c = await lerUm(env, s.cliente), i2 = c?.idioma ?? 'pt', url = linkAvaliacao(env, s), ver = i2 === 'en' ? 'Leave feedback' : 'Avaliar o serviço';
      if (!ehEmail(para)) return erro(400, 'Confira o e-mail do cliente.');
      if (!recado) return erro(400, 'Escreva a mensagem.');
      const foi = await entregar(env, `entrega-${s.id}-${Date.now()}`, { from: `IndMeth <${caixa(i2)}>`, to: [para], reply_to: caixa(i2), subject: i2 === 'en' ? `Service completed: ${s.titulo}` : `Serviço concluído: ${s.titulo}`, text: `${recado}\n\n${ver}: ${url}`, html: carta(i2, [...recado.split(/\n{2,}/).map((t) => seguro(t).replace(/\n/g, '<br>')), `<a href="${url}" style="display:inline-block;background:#1F5AE4;color:#ffffff;font-weight:bold;text-decoration:none;padding:13px 26px;border-radius:24px">${ver}</a>`], env.SITE) });
      if (!foi) return erro(503, 'O e-mail não saiu. Tente de novo.');
      await d.entregar(s.id, para, quem.email);
    } else await d.entregar(s.id, '', quem.email);
    return tela();
  }
  if (acao === 'apagar') {
    if (x.pagamentos?.length) return erro(409, 'Este serviço tem pagamento registrado. Mude a fase para Cancelado em vez de apagar.');
    await d.apagarServico(s.id); await d.anotar(quem.email, 'servico', '', `${rotuloNumero(s)} apagado: ${s.titulo}`);
    return ir('/portal/servicos');
  }
  return erro(400, 'Ação inválida.');
};

export const servicos = async (busca: URLSearchParams, forma: URLSearchParams | null, env: Ambiente, quem: Quem) => {
  if (forma) return gravar(forma, env, quem);
  if (busca.has('novo')) return telaNovo(env, quem, chaveCerta(busca.get('novo')) ? busca.get('novo')! : '');
  const i = busca.get('id') ?? busca.get('mudar') ?? busca.get('raiox');
  if (i === null) return telaQuadro(busca, env, quem);
  const s = ehId(i) ? await dados(env).servico(i) : null;
  if (!s) return erro(404, 'Serviço não encontrado.');
  if (busca.has('id')) return telaUm(env, quem, s);
  if (quem.nivel < 2) return semNivel(2);
  const f = await lerUm(env, s.cliente);
  if (busca.has('mudar')) { const fase = (Object.hasOwn(fases, busca.get('fase') ?? '') ? busca.get('fase') : s.fase) as Fase; return pagina({ titulo: 'Mudar a fase', quem, aqui: '/servicos', corpo: `${topo('Mudar a fase', '', h(`${f ? nomeDe(f) : s.titulo} · hoje em ${fases[s.fase].toLowerCase()}`))}<section class="cartao">${formaFase(s, `${fase}:${Object.keys(subs[fase])[0] ?? ''}`)}</section>` }); }
  if (!f) return erro(404, 'A ficha deste contato foi apagada.');
  const x = lerDados(s), sem = Object.entries(camposProposta).filter(([k]) => !x.proposta?.[k]).map(([, r]) => r);
  return pagina({ cheia: true, titulo: `Proposta ${nomeDe(f)}`, quem, aqui: '/servicos', corpo: `<div class="tela"><p><a href="/portal/servicos?id=${s.id}">Voltar ao serviço</a></p>${sem.length ? `<p class="alerta">Falta preencher: ${h(sem.join('; '))}.</p>` : '<p>Tudo preenchido. Confira, salve em PDF e anexe ao e-mail.</p>'}<div class="acoes"><button data-imprime type="button">Salvar em PDF</button></div></div>${folha({ ...f, proposta: x.proposta as Partial<Record<CampoProposta, string>> }, h, dia)}`, extra: estiloProposta });
};

// ---------- prazos e cores, em Ajustes ----------
const num = (k: string, r: string, v: number, max = 365) => campo(k, r, v, 'number', `min="0" max="${max}" required`);
export const formaPrazos = (r: Regras) => `<form method="post" action="/portal/ajustes">${(Object.keys(relogios) as Relogio[]).map((k) => `<fieldset class="regra"><legend>${relogios[k]}</legend><div class="grade">${num(`${k}_prazo`, 'Prazo, em dias úteis', r.fases[k].prazo)}${num(`${k}_amarelo`, 'Amarelo: faltam até (dias)', r.fases[k].amarelo)}${num(`${k}_vermelho`, 'Vermelho: faltam até (dias)', r.fases[k].vermelho)}</div></fieldset>`).join('')}
<fieldset class="regra"><legend>Execução, pelo cronograma</legend><div class="grade">${num('execucao_amarelo', 'Amarelo: faltam até (dias)', r.execucao.amarelo)}${num('execucao_vermelho', 'Vermelho: faltam até (dias)', r.execucao.vermelho)}${num('execucao_desvioAmarelo', 'Amarelo: pontos abaixo do planejado', r.execucao.desvioAmarelo, 100)}${num('execucao_desvioVermelho', 'Vermelho: pontos abaixo do planejado', r.execucao.desvioVermelho, 100)}</div></fieldset>
<fieldset class="regra"><legend>Cores</legend><div class="grade">${(Object.keys(faixas) as Faixa[]).map((f) => escolha(`cor_${f}`, faixas[f], cores, r.cores[f])).join('')}</div></fieldset><button name="acao" value="prazos">Salvar cores e prazos</button></form>`;
export const lerPrazos = (f: URLSearchParams): Regras | string => {
  const n = (k: string) => (/^\d{1,3}$/.test(limpo(f, k)) ? Number(limpo(f, k)) : NaN), cs = Object.fromEntries((Object.keys(faixas) as Faixa[]).map((x) => [x, limpo(f, `cor_${x}`)])) as Record<Faixa, Cor>, r = { fases: {}, execucao: {}, cores: cs } as Regras;
  for (const k of Object.keys(relogios) as Relogio[]) { const x = { prazo: n(`${k}_prazo`), amarelo: n(`${k}_amarelo`), vermelho: n(`${k}_vermelho`) }; if (!(x.prazo > 0 && x.prazo <= 365 && x.amarelo >= x.vermelho && x.vermelho >= 0)) return `${relogios[k]}: o prazo vai de 1 a 365 dias, e o amarelo vem antes do vermelho.`; r.fases[k] = x; }
  const e = { amarelo: n('execucao_amarelo'), vermelho: n('execucao_vermelho'), desvioAmarelo: n('execucao_desvioAmarelo'), desvioVermelho: n('execucao_desvioVermelho') };
  if (!(e.amarelo >= e.vermelho && e.vermelho >= 0 && e.desvioAmarelo > 0 && e.desvioVermelho >= e.desvioAmarelo && e.desvioVermelho <= 100)) return 'Execução: o amarelo precisa vir antes do vermelho.';
  r.execucao = e;
  return Object.values(cs).every((c) => Object.hasOwn(cores, c)) ? r : 'Cor inválida.';
};
