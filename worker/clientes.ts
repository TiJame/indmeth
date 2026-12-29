// Clientes: contatos do site, etapa de cada um, roteiro da conversa e proposta de Raio-X.
import type { Ambiente, Contato } from './contato.ts';
import { camposProposta, estiloProposta, folha, type CampoProposta } from './proposta.ts';
import { abas, campo, dia, erro, escolha, h, hoje, icone, ir, semNivel, limpo, linguas, linhaTempo, pagina, topo, vazio, type Quem, maisAcoes } from './tela.ts';
import { dados, type Cliente } from './banco.ts';
import { linhaOrcamento } from './orcamentos.ts';
import { linhaServico, regras } from './servicos.ts';

export const etapas = { novo: 'Novo', marcada: 'Conversa marcada', feita: 'Conversa feita', proposta: 'Proposta enviada', fechado: 'Fechado', encerrado: 'Encerrado' } as const;
type Etapa = keyof typeof etapas;

const perguntas = {
  hoje: 'Como funciona hoje, do começo ao fim?',
  gente: 'Quem faz e quem recebe o resultado?',
  trava: 'Onde para, volta ou é digitado de novo?',
  erro: 'O que acontece quando dá errado?',
  formatos: 'Em que está hoje: papel, planilha, WhatsApp, sistema?',
  tentou: 'O que já tentaram?',
  decide: 'Quem decide e quem cuidaria do processo?',
  seguranca: 'Uma falha aqui pode ferir alguém?',
  bom: 'Como seria um bom resultado em três meses?',
} as const;
const conta = { pessoas: 'Pessoas', horas: 'Horas por semana, cada uma', custo: 'Custo da hora' } as const;

export interface Ficha extends Contato {
  numero?: number; empresa?: string; documento?: string; cidade?: string; telefone?: string; origem?: string; etapa?: Etapa; proximo?: string; dataProximo?: string; notas?: string;
  respostas?: Partial<Record<keyof typeof perguntas, string>>;
  conta?: Partial<Record<keyof typeof conta, string>>;
  proposta?: Partial<Record<CampoProposta, string>>;
}

export const etapaDe = (f: Ficha): Etapa => (f.etapa && f.etapa in etapas ? f.etapa : 'novo');
export const chaveCerta = (c: string | null): c is string => !!c && /^contato:[\d:.TZ-]{24}:[\da-f-]{36}$/.test(c);
export const link = (oQue: 'ficha' | 'proposta', c: string) => `/portal/clientes?${oQue}=${encodeURIComponent(c)}`;
const reais = (n: number) => `R$ ${Math.round(n).toLocaleString('pt-BR')}`;

/** Leva contatos da caixa de espera para o banco. Só sai da espera o que o banco confirmou. */
export const levar = async (env: Ambiente, l: [string, string][]) => { await dados(env).receberClientes(l); for (const [c] of l) await env.CONTATOS.delete(c); };
let olhada = 0;
/** O formulário grava primeiro na Cloudflare: nenhum contato se perde se o banco estiver fora. */
export const recolher = async (env: Ambiente, agora = false) => {
  if (!agora && Date.now() - olhada < 300_000) return;
  olhada = Date.now();
  let cursor: string | undefined;
  do {
    const r: KVNamespaceListResult<unknown> = await env.CONTATOS.list({ prefix: 'contato:', cursor });
    const l: [string, string][] = [];
    for (const { name } of r.keys) { const f = await env.CONTATOS.get<Ficha>(name, 'json'); if (f) l.push([name, JSON.stringify(f)]); }
    if (l.length) await levar(env, l);
    cursor = r.list_complete ? undefined : r.cursor;
  } while (cursor);
};
export const lerFicha = (c: Cliente): Ficha => ({ ...JSON.parse(c.ficha), numero: c.numero });
export const lerTodos = async (env: Ambiente) => {
  await recolher(env).catch((e) => console.error('recolher', String(e)));
  return (await dados(env).clientes()).map((c): [string, Ficha] => [c.chave, lerFicha(c)]);
};
export const lerUm = async (env: Ambiente, chave: string) => { const c = await dados(env).cliente(chave); return c && lerFicha(c); };
export const gravarFicha = async (env: Ambiente, chave: string, { numero: _, ...f }: Ficha) => dados(env).gravarCliente(chave, JSON.stringify(f));
export const criarFicha = async (env: Ambiente, f: Omit<Ficha, 'id' | 'quando'>) => { const novo: Ficha = { id: crypto.randomUUID(), quando: new Date().toISOString(), ...f }, chave = `contato:${novo.quando}:${novo.id}`; await gravarFicha(env, chave, novo); return chave; };

export const nomeDe = (f: Ficha) => [f.nome, f.empresa].filter(Boolean).join(', ');
const prazoDe = (f: Ficha) => (!f.dataProximo || ['fechado', 'encerrado'].includes(etapaDe(f)) ? '' : f.dataProximo < hoje() ? 'ruim' : f.dataProximo === hoje() ? 'aviso' : 'calmo');
const quandoDe = (f: Ficha) => (f.dataProximo ? `${dia(f.dataProximo, 'pt', 'medium')}${prazoDe(f) === 'ruim' ? ', atrasado' : prazoDe(f) === 'aviso' ? ', hoje' : ''}` : '');

export const linhaCliente = ([c, f]: [string, Ficha]) =>
  `<li><a data-janela href="${h(link('ficha', c))}"><span class="rosto">${h(f.nome.slice(0, 1).toUpperCase())}</span><span class="txt"><b>${h(nomeDe(f))}</b><small>${h(f.proximo || f.mensagem.slice(0, 110))}</small></span><span class="selo ${prazoDe(f)}">${h(quandoDe(f) || etapas[etapaDe(f)])}</span></a></li>`;

const cartaoCliente = ([c, f]: [string, Ficha]) => `<a class="ficha" data-janela data-arrasta="${h(c)}" draggable="true" href="${h(link('ficha', c))}" data-texto="${h([f.nome, f.empresa, f.email, f.telefone, f.documento, f.cidade].join(' ').toLowerCase())}"><b>${h(f.nome)}</b>${f.empresa ? `<span>${h(f.empresa)}</span>` : ''}<p>${h((f.proximo || f.mensagem).slice(0, 120))}</p>${f.dataProximo ? `<small class="selo ${prazoDe(f)}">${h(quandoDe(f))}</small>` : `<small>Chegou em ${h(dia(f.quando.slice(0, 10), 'pt', 'medium'))}</small>`}</a>`;

const telaLista = async (env: Ambiente, quem: Quem) => {
  const todos = await lerTodos(env);
  const em = (e: Etapa) => todos.filter(([, f]) => etapaDe(f) === e);
  const lista = Object.keys(etapas) as Etapa[];
  return pagina({ titulo: 'Clientes', quem, aqui: '/clientes', corpo: `${topo('Clientes', `<label class="filtro">${icone('buscar')}<input type="search" data-filtra=".ficha" placeholder="Filtrar" aria-label="Filtrar clientes"></label><a class="botao" data-janela href="/portal/clientes?novo">${icone('mais')}Novo cliente</a>`, '<span class="so-mouse">Arraste o cartão para mudar a etapa.</span>')}
<div class="quadro" data-quadro="/portal/clientes" data-campo="etapa">${lista.map((e) => `<section class="coluna e-${e}" data-solta="${e}"><h2>${etapas[e]}<span data-soma>${em(e).length}</span></h2><div class="pilha">${em(e).map(cartaoCliente).join('')}</div></section>`).join('')}</div>` });
};

const telaNovo = (quem: Quem) => pagina({ titulo: 'Novo cliente', quem, aqui: '/clientes', corpo: `${topo('Novo cliente', '', 'Só o nome é obrigatório. O resto pode vir depois.')}<form method="post" action="/portal/clientes"><section class="cartao"><div class="grade">${campo('nome', 'Nome', '', 'text', 'required autofocus')}${campo('empresa', 'Empresa')}${campo('email', 'E-mail', '', 'email')}${campo('telefone', 'Telefone', '', 'tel', 'data-mascara="telefone"')}${campo('documento', 'CNPJ ou CPF')}${campo('cidade', 'Cidade e estado')}${campo('origem', 'De onde veio')}${escolha('idioma', 'Idioma', linguas, 'pt')}</div>${campo('mensagem', 'O que a pessoa contou', '', 'longo')}</section><div class="rodape"><button name="acao" value="criar">Adicionar cliente</button></div></form>` });

const telaFicha = async (env: Ambiente, chave: string, f: Ficha, quem: Quem) => {
  const [pessoas, horas, custo] = (['pessoas', 'horas', 'custo'] as const).map((k) => Number((f.conta?.[k] ?? '').replace(',', '.')) || 0);
  const ano = pessoas * horas * 48;
  const [todos, passado, ordens, regra] = await Promise.all([dados(env).orcamentos(), dados(env).historico(chave), dados(env).servicos(), regras(env)]);
  const servicos = ordens.filter((s) => s.cliente === chave);
  const orcamentos = todos.filter((o) => o.cliente === chave);
  const zap = (f.telefone ?? '').replace(/\D/g, ''), lista = Object.keys(etapas) as Etapa[], n = lista.indexOf(etapaDe(f));
  const rapidas = [
    f.email && `<a class="rapida" href="mailto:${h(encodeURIComponent(f.email).replace('%40', '@'))}">${icone('assinantes')}E-mail</a>`,
    zap.length >= 10 && `<a class="rapida" href="https://wa.me/${zap.length <= 11 ? `55${zap}` : zap}" target="_blank" rel="noopener">${icone('telefone')}WhatsApp</a>`,
    quem.nivel > 1 && `<a class="rapida" data-janela href="/portal/orcamentos?novo=${encodeURIComponent(chave)}">${icone('orcamentos')}Orçamento</a>`,
    `<a class="rapida" data-janela href="/portal/agenda?novo&cliente=${encodeURIComponent(chave)}">${icone('agenda')}Compromisso</a>`,
  ].filter(Boolean).join('');
  const resumo = `<section class="cartao">${f.mensagem ? `<div class="recado">${h(f.mensagem)}</div>` : ''}<div class="grade">${escolha('etapa', 'Etapa', etapas, etapaDe(f))}${campo('dataProximo', 'Data do próximo passo', f.dataProximo, 'date')}</div>${campo('proximo', 'Próximo passo', f.proximo)}${campo('notas', 'Anotações', f.notas, 'longo')}</section>
<section class="cartao"><h2>Dados</h2><div class="grade">${campo('nome', 'Nome', f.nome, 'text', 'required')}${campo('empresa', 'Empresa', f.empresa)}${campo('email', 'E-mail', f.email, 'email')}${campo('telefone', 'Telefone', f.telefone, 'tel')}${campo('documento', 'CNPJ ou CPF', f.documento)}${campo('cidade', 'Cidade e estado', f.cidade)}${campo('origem', 'De onde veio', f.origem)}${escolha('idioma', 'Idioma da proposta', linguas, f.idioma)}</div></section>`;
  const conversa = `<section class="cartao">${Object.entries(perguntas).map(([k, r]) => campo(`r_${k}`, r, f.respostas?.[k as keyof typeof perguntas], 'longo')).join('')}</section>
<section class="cartao"><h2>Quanto custa hoje</h2><div class="grade">${Object.entries(conta).map(([k, r]) => campo(`c_${k}`, r, f.conta?.[k as keyof typeof conta], 'text', 'inputmode="decimal"')).join('')}</div>${ano ? `<p class="recado">Esse trabalho ocupa ${ano.toLocaleString('pt-BR')} horas por ano${custo ? `, ou ${reais(ano * custo)}` : ''}, em 48 semanas. É o custo de hoje, não a economia prometida.</p>` : ''}</section>`;
  const proposta = `<section class="cartao">${Object.entries(camposProposta).map(([k, r]) => campo(`p_${k}`, r, f.proposta?.[k as CampoProposta], k === 'validade' ? 'date' : ['contexto', 'medir', 'condicoes', 'processo'].includes(k) ? 'longo' : 'text')).join('')}<button class="claro" name="acao" value="proposta">Salvar e abrir a proposta</button></section>`;
  const orc = `<section class="cartao">${orcamentos.length ? `<ul class="lista">${orcamentos.map(linhaOrcamento).join('')}</ul>` : vazio('Nenhum orçamento para este cliente.', `<a class="botao claro" data-janela href="/portal/orcamentos?novo=${encodeURIComponent(chave)}">Novo orçamento</a>`)}</section>`;
  return pagina({ titulo: f.nome, quem, aqui: '/clientes', corpo: `${topo(f.nome, '', h([`Cliente ${String(f.numero ?? 0).padStart(4, '0')}`, f.empresa, `chegou em ${dia(f.quando.slice(0, 10))}`, f.origem].filter(Boolean).join(' · ')))}
<ol class="trilho" aria-label="Etapa atual: ${etapas[etapaDe(f)]}">${lista.slice(0, 5).map((e, i) => `<li${etapaDe(f) !== 'encerrado' && i <= n ? ` class="${i === n ? 'aqui' : 'foi'}"` : ''}>${etapas[e]}</li>`).join('')}</ol><div class="rapidas">${rapidas}</div>
<form method="post" action="/portal/clientes"><input type="hidden" name="chave" value="${h(chave)}">${abas([['resumo', 'Resumo', resumo], ['conversa', 'Primeira conversa', conversa], ...(quem.nivel > 1 ? ([['proposta', 'Raio-X', proposta], ['orcamentos', `Orçamentos${orcamentos.length ? ` (${orcamentos.length})` : ''}`, orc]] as [string, string, string][]) : []), ['servicos', `Serviços${servicos.length ? ` (${servicos.length})` : ''}`, `<section class="cartao">${servicos.length ? `<ul class="lista">${servicos.map((s) => linhaServico(s, regra)).join('')}</ul>` : vazio('Nenhum serviço para este cliente.', `<a class="botao claro" data-janela href="/portal/servicos?novo=${encodeURIComponent(chave)}">Novo serviço</a>`)}</section>`], ['historico', 'Histórico', `<section class="cartao">${linhaTempo(passado)}</section>`]])}
<div class="rodape"><button name="acao" value="salvar">Salvar</button>${quem.nivel > 1 ? maisAcoes(`<button class="risco leve" name="acao" value="apagar" formnovalidate data-confirma="Apagar este cliente? A ficha, as anotações, a proposta e o histórico somem de vez. Orçamentos e e-mails continuam.">${icone('apagar')}Apagar</button>`) : ''}</div></form>` });
};

const telaProposta = (chave: string, f: Ficha, quem: Quem) => {
  const faltam = Object.entries(camposProposta).filter(([k]) => !f.proposta?.[k as CampoProposta]).map(([, r]) => r);
  return pagina({ cheia: true, titulo: `Proposta ${f.empresa || f.nome}`, quem, aqui: '/clientes', corpo: `<div class="tela"><p><a href="${link('ficha', chave)}">Voltar à ficha</a></p>${faltam.length ? `<p class="alerta">Falta preencher: ${h(faltam.join('; '))}.</p>` : '<p>Tudo preenchido. Confira, salve em PDF e anexe ao e-mail.</p>'}<div class="acoes"><button data-imprime type="button">Salvar em PDF</button></div></div>${folha(f, h, dia)}`,
    extra: estiloProposta });
};

const receberForm = async (d: URLSearchParams, env: Ambiente, quem: Quem) => {
  const banco = dados(env);
  const v = (k: string, max = 300) => limpo(d, k, max);
  const grupo = <T extends string>(nomes: Record<T, string>, letra: string) => Object.fromEntries(Object.keys(nomes).map((k) => [k, v(`${letra}_${k}`, 4000)]).filter(([, x]) => x)) as Partial<Record<T, string>>;
  const acao = v('acao');
  if (quem.nivel < 2 && (acao === 'apagar' || acao === 'proposta')) return semNivel(2);
  const pessoais = { nome: v('nome'), empresa: v('empresa'), email: v('email'), telefone: v('telefone'), documento: v('documento', 30), cidade: v('cidade', 120), origem: v('origem'), idioma: v('idioma') === 'en' ? ('en' as const) : ('pt' as const) };

  if (acao === 'criar') {
    if (!pessoais.nome) return erro(400, 'Falta o nome.');
    const chave = await criarFicha(env, { mensagem: v('mensagem', 4000), ...pessoais, etapa: 'novo' });
    await banco.anotar(quem.email, 'cliente', chave, 'Cliente adicionado');
    return ir(link('ficha', chave));
  }
  const chave = d.get('chave');
  if (!chaveCerta(chave)) return erro(400, 'Contato inválido.');
  const antiga = await lerUm(env, chave);
  if (!antiga) return erro(404, 'Contato não encontrado.');
  if (acao === 'apagar') {
    await env.CONTATOS.delete(`fila:${antiga.id}`);
    await env.CONTATOS.delete(chave);
    await banco.apagarCliente(chave);
    return ir('/portal/clientes');
  }
  const guardar = (f: Ficha) => gravarFicha(env, chave, f);
  const mudou = (nova: Etapa) => (nova === etapaDe(antiga) ? '' : `Etapa: ${etapas[etapaDe(antiga)]} para ${etapas[nova]}`);
  if (acao === 'mover') {
    const nova = v('etapa') as Etapa;
    if (!(nova in etapas)) return erro(400, 'Etapa inválida.');
    const nota = mudou(nova);
    if (nota) { await guardar({ ...antiga, etapa: nova }); await banco.anotar(quem.email, 'cliente', chave, nota); }
    return Response.json({ ok: true });
  }
  if (acao !== 'salvar' && acao !== 'proposta') return erro(400, 'Ação inválida.');
  if (!pessoais.nome) return erro(400, 'Falta o nome.');
  const etapa = v('etapa');
  const f: Ficha = {
    ...antiga, ...pessoais, etapa: etapa in etapas ? (etapa as Etapa) : etapaDe(antiga),
    proximo: v('proximo'), dataProximo: v('dataProximo', 10), notas: v('notas', 4000),
    respostas: grupo(perguntas, 'r'), conta: grupo(conta, 'c'), proposta: quem.nivel > 1 ? grupo(camposProposta, 'p') : antiga.proposta,
  };
  await guardar(f);
  await banco.anotar(quem.email, 'cliente', chave, mudou(etapaDe(f)) || (f.proximo && f.proximo !== antiga.proximo ? `Próximo passo: ${f.proximo}` : 'Ficha atualizada'));
  return ir(link(acao === 'proposta' ? 'proposta' : 'ficha', chave));
};

export const clientes = async (busca: URLSearchParams, forma: URLSearchParams | null, env: Ambiente, quem: Quem) => {
  if (forma) return receberForm(forma, env, quem);
  if (busca.has('novo')) return telaNovo(quem);
  const chave = busca.get('ficha') ?? busca.get('proposta');
  if (chave === null) return telaLista(env, quem);
  if (!chaveCerta(chave)) return erro(400, 'Contato inválido.');
  const f = await lerUm(env, chave);
  if (!f) return erro(404, 'Contato não encontrado.');
  if (busca.has('proposta') && quem.nivel < 2) return semNivel(2);
  return busca.has('proposta') ? telaProposta(chave, f, quem) : telaFicha(env, chave, f, quem);
};
