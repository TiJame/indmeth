// Orçamentos com itens, situação e folha pronta para salvar em PDF. Valores e condições vêm de quem preenche, nunca do código.
import { dados, type Orcamento } from './banco.ts';
import { chaveCerta, lerTodos, type Ficha } from './clientes.ts';
import type { Ambiente } from './contato.ts';
import { estiloProposta } from './proposta.ts';
import { campo, cifra, dia, ehId, erro, escolha, h, hoje, icone, ir, limpo, linguas, linhaTempo, pagina, topo, vazio, type Quem } from './tela.ts';

export const situacoes = { rascunho: 'Rascunho', enviado: 'Enviado', aceito: 'Aceito', recusado: 'Recusado' } as const;
const cor: Record<string, string> = { enviado: ' aviso', aceito: ' bom', recusado: ' ruim' };
const moedas = { BRL: 'Real', USD: 'Dólar', EUR: 'Euro' };
interface Item { o: string; q: number; u: string; v: number }
interface Folha { titulo: string; para: string; idioma: 'pt' | 'en'; moeda: string; data: string; validade: string; escopo: string; entregas: string; prazo: string; condicoes: string; quem: string; desconto: number; itens: Item[] }
const LINHAS = 40;

/** Aceita 1.234,56 e 1234.56. */
export const numero = (t: string) => {
  const s = t.replace(/[^\d.,]/g, '');
  const n = Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, '') : s);
  return Number.isFinite(n) ? Math.min(n, 1e9) : 0;
};
const conta = (f: Folha) => { const soma = f.itens.reduce((t, i) => t + Math.round(i.q * i.v * 100) / 100, 0); return { soma, total: Math.max(0, soma - f.desconto) }; };
const dinheiro = (n: number, f: Pick<Folha, 'moeda' | 'idioma'>) => n.toLocaleString(f.idioma === 'en' ? 'en-US' : 'pt-BR', { style: 'currency', currency: f.moeda in moedas ? f.moeda : 'BRL' });
const curto = (n: number) => (n ? n.toLocaleString('pt-BR', { useGrouping: false, maximumFractionDigits: 2 }) : '');
const ler = (o: Orcamento) => JSON.parse(o.dados) as Folha;

const vencido = (o: Orcamento, f = ler(o)) => o.estado === 'enviado' && !!f.validade && f.validade < hoje();
const seloDe = (o: Orcamento) => `<span class="selo${vencido(o) ? ' ruim' : cor[o.estado] ?? ''}">${vencido(o) ? 'Vencido' : situacoes[o.estado as keyof typeof situacoes]}</span>`;
export const valorDe = (o: Orcamento) => { const f = ler(o); return { total: conta(f).total, moeda: f.moeda, para: f.para, titulo: f.titulo, validade: f.validade, texto: dinheiro(conta(f).total, { moeda: f.moeda, idioma: 'pt' }), vencido: vencido(o, f) }; };
/** Soma por moeda: nunca mistura real com dólar. */
export const somar = (l: Orcamento[]) => {
  const m = new Map<string, number>();
  for (const o of l) { const v = valorDe(o); m.set(v.moeda, (m.get(v.moeda) ?? 0) + v.total); }
  // Soma de painel, sem centavos: o valor exato está em cada orçamento.
  const cheio = (n: number, moeda: string) => n.toLocaleString('pt-BR', { style: 'currency', currency: moeda, maximumFractionDigits: 0 });
  return [...m].map(([moeda, n]) => cheio(n, moeda)).join(' + ') || cheio(0, 'BRL');
};
export const linhaOrcamento = (o: Orcamento) => {
  const f = valorDe(o);
  return `<li><a data-janela href="/portal/orcamentos?id=${o.id}"><span class="txt"><b>${h(o.numero)} · ${h(f.para || 'Sem cliente')}</b><small>${h(f.titulo)}</small></span><span class="valor">${h(f.texto)}</span>${seloDe(o)}</a></li>`;
};

const telaLista = async (env: Ambiente, quem: Quem) => {
  const todos = await dados(env).orcamentos();
  const por = (e: string) => todos.filter((o) => o.estado === e);
  const respondidos = por('aceito').length + por('recusado').length;
  return pagina({ titulo: 'Orçamentos', quem, aqui: '/orcamentos', corpo: `${topo('Orçamentos', `<label class="filtro">${icone('buscar')}<input type="search" data-filtra="tbody tr" placeholder="Filtrar" aria-label="Filtrar orçamentos"></label><a class="botao" data-janela href="/portal/orcamentos?novo=">${icone('mais')}Novo orçamento</a>`)}
<div class="cifras">${cifra(somar(por('enviado')), `esperando resposta (${por('enviado').length})`, '', 'enviar')}${cifra(somar(por('aceito')), `aceitos (${por('aceito').length})`, '', 'certo')}${cifra(respondidos ? `${Math.round((por('aceito').length / respondidos) * 100)}%` : '-', 'de aceite entre os respondidos', '', 'acessos')}${cifra(por('rascunho').length, 'em rascunho', '', 'orcamentos')}</div>
${todos.length ? `<div class="chips" data-chips="tbody tr"><button type="button" aria-pressed="true" data-chip="">Todos ${todos.length}</button>${Object.entries(situacoes).filter(([e]) => por(e).length).map(([e, n]) => `<button type="button" aria-pressed="false" data-chip="${e}">${n} ${por(e).length}</button>`).join('')}</div>
<section class="cartao sem-margem"><table class="tabela"><thead><tr><th>Número</th><th>Cliente</th><th>Título</th><th>Data</th><th>Válido até</th><th class="num">Valor</th><th>Situação</th></tr></thead><tbody>${todos.map((o) => { const f = ler(o), v = valorDe(o); return `<tr data-grupo="${o.estado}" data-texto="${h([o.numero, f.para, f.titulo].join(' ').toLowerCase())}"><td data-r="Número"><a data-janela href="/portal/orcamentos?id=${o.id}">${h(o.numero)}</a></td><td data-r="Cliente"><b>${h(f.para)}</b></td><td data-r="Título">${h(f.titulo)}</td><td data-r="Data">${h(dia(f.data, 'pt', 'medium'))}</td><td data-r="Válido até">${h(f.validade ? dia(f.validade, 'pt', 'medium') : '-')}</td><td class="num" data-r="Valor">${h(v.texto)}</td><td data-r="Situação">${seloDe(o)}</td></tr>`; }).join('')}</tbody></table></section>` : vazio('Nenhum orçamento ainda.', '<a class="botao" data-janela href="/portal/orcamentos?novo=">Fazer o primeiro</a>')}` });
};

const linhaItem = (i?: Item) => `<div class="item"><input name="o" aria-label="Descrição" maxlength="300" value="${h(i?.o)}"><input name="q" aria-label="Quantidade" inputmode="decimal" value="${curto(i?.q ?? 0)}"><input name="u" aria-label="Unidade" maxlength="12" value="${h(i?.u ?? '')}"><input name="v" aria-label="Valor unitário" inputmode="decimal" value="${curto(i?.v ?? 0)}"><output></output></div>`;

const telaEditar = async (env: Ambiente, quem: Quem, o: Orcamento | null, cliente = '') => {
  const [todos, passado] = await Promise.all([lerTodos(env), o ? dados(env).historico(o.id) : []]);
  const c = todos.find(([k]) => k === (o?.cliente || cliente))?.[1];
  const nome = (f: Ficha) => [f.nome, f.empresa].filter(Boolean).join(', ');
  const f: Folha = o ? ler(o) : { titulo: '', para: c ? nome(c) : '', idioma: c?.idioma ?? 'pt', moeda: 'BRL', data: hoje(), validade: '', escopo: '', entregas: '', prazo: '', condicoes: '', quem: '', desconto: 0, itens: [] };
  return pagina({ titulo: o ? o.numero : 'Novo orçamento', quem, aqui: '/orcamentos', corpo: `${topo(o ? o.numero : 'Novo orçamento', o ? `${seloDe(o)}<a class="botao claro" href="/portal/orcamentos?folha=${o.id}">${icone('baixar')}Folha em PDF</a>` : '')}
<form method="post" action="/portal/orcamentos" data-conta>${o ? `<input type="hidden" name="id" value="${o.id}">` : ''}
<section class="cartao"><div class="grade">${escolha('cliente', 'Cliente cadastrado', { '': 'Nenhum', ...Object.fromEntries(todos.map(([k, x]) => [k, nome(x)])) }, o?.cliente ?? cliente)}${campo('para', 'Nome que aparece na folha', f.para, 'text', 'required')}${escolha('estado', 'Situação', situacoes, o?.estado ?? 'rascunho')}</div>
${campo('titulo', 'Título', f.titulo, 'text', 'required')}<div class="grade">${campo('data', 'Data', f.data, 'date')}${campo('validade', 'Válido até', f.validade, 'date')}${escolha('idioma', 'Idioma', linguas, f.idioma)}${escolha('moeda', 'Moeda', moedas, f.moeda)}</div>
${campo('escopo', 'O que será feito', f.escopo, 'longo')}${campo('entregas', 'O que o cliente recebe (um por linha)', f.entregas, 'longo')}</section>
<section class="cartao"><h2>Itens</h2><div class="item cab" aria-hidden="true"><span>Descrição</span><span>Qtd.</span><span>Unidade</span><span>Valor</span><span>Total</span></div><div data-itens>${[...f.itens, undefined, ...(f.itens.length ? [] : [undefined])].map(linhaItem).join('')}</div><button class="claro" type="button" data-mais>${icone('mais')}Adicionar item</button>
<div class="grade soma">${campo('desconto', 'Desconto, em valor', curto(f.desconto), 'text', 'inputmode="decimal"')}<p>Total<b data-total>${h(dinheiro(conta(f).total, { moeda: f.moeda, idioma: 'pt' }))}</b></p></div></section>
<section class="cartao"><div class="grade">${campo('prazo', 'Prazo', f.prazo)}${campo('quem', 'Responsável pela proposta', f.quem)}</div>${campo('condicoes', 'Pagamento e condições', f.condicoes, 'longo')}</section>
${o ? `<details class="cartao"><summary>Histórico</summary>${linhaTempo(passado)}</details>` : ''}
<div class="rodape"><button name="acao" value="salvar">Salvar</button><button class="claro" name="acao" value="folha">Salvar e ver a folha</button>${o ? `<button class="claro" name="acao" value="copiar">${icone('copiar')}Duplicar</button><button class="risco leve" name="acao" value="apagar" formnovalidate data-confirma="Apagar este orçamento? Não dá para desfazer.">${icone('apagar')}Apagar</button>` : ''}</div></form>` });
};

const t = {
  pt: { html: 'pt-BR', nome: 'Orçamento', para: 'Para', data: 'Data', escopo: 'O que será feito', entregas: 'O que você recebe', itens: 'Itens', cab: ['Descrição', 'Qtd.', 'Valor', 'Total'], desconto: 'Desconto', total: 'Total', prazo: 'Prazo', validade: 'Válido até', condicoes: 'Pagamento e condições', lema: 'Metodologias industriais avançadas', email: 'contato@indmeth.com.br' },
  en: { html: 'en', nome: 'Quote', para: 'For', data: 'Date', escopo: 'What will be done', entregas: 'What you get', itens: 'Items', cab: ['Description', 'Qty', 'Price', 'Total'], desconto: 'Discount', total: 'Total', prazo: 'Timeframe', validade: 'Valid until', condicoes: 'Payment and terms', lema: 'Advanced industrial methodologies', email: 'contact@indmeth.com.br' },
};
const telaFolha = (o: Orcamento, quem: Quem) => {
  const f = ler(o), x = t[f.idioma], $ = (n: number) => h(dinheiro(n, f)), { soma, total } = conta(f);
  const linhas = f.entregas.split('\n').map((l) => l.trim()).filter(Boolean);
  const bloco = (n: string, v: string) => (v ? `<h2>${n}</h2><p class="texto">${h(v)}</p>` : '');
  const termos = ([['prazo', f.prazo], ['validade', f.validade && dia(f.validade, f.idioma)]] as const).filter(([, v]) => v);
  return pagina({ cheia: true, titulo: `${o.numero} ${f.para}`, quem, aqui: '/orcamentos', corpo: `<div class="tela"><p><a href="/portal/orcamentos?id=${o.id}">Voltar e editar</a></p><div class="acoes"><button data-imprime type="button">Salvar em PDF</button>${o.estado === 'rascunho' ? `<form method="post" action="/portal/orcamentos"><input type="hidden" name="id" value="${o.id}"><button class="claro" name="acao" value="enviado">Marcar como enviado</button></form>` : ''}</div></div>
<div class="folha" lang="${x.html}"><header><img src="/marca/logo.svg" alt="IndMeth"><p>${x.lema}<br>${x.email}<br>CNPJ 45.210.112/0001-05</p></header><h1>${h(f.titulo)}</h1>
<div class="quem"><p><b>${x.nome}:</b> ${h(o.numero)}</p><p><b>${x.para}:</b> ${h(f.para)}</p><p><b>${x.data}:</b> ${h(dia(f.data, f.idioma))}</p></div>
${bloco(x.escopo, f.escopo)}${linhas.length ? `<h2>${x.entregas}</h2><ul>${linhas.map((l) => `<li>${h(l)}</li>`).join('')}</ul>` : ''}
<h2>${x.itens}</h2><table><thead><tr>${x.cab.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${f.itens.map((i) => `<tr><td>${h(i.o)}</td><td>${h(i.q.toLocaleString(x.html))} ${h(i.u)}</td><td>${$(i.v)}</td><td>${$(i.q * i.v)}</td></tr>`).join('')}</tbody><tfoot>${f.desconto ? `<tr><td colspan="3">${x.desconto}</td><td>- ${$(soma - total)}</td></tr>` : ''}<tr class="total"><td colspan="3">${x.total}</td><td>${$(total)}</td></tr></tfoot></table>
${termos.length ? `<div class="termos">${termos.map(([k, v]) => `<div><b>${x[k]}</b><span>${h(v)}</span></div>`).join('')}</div>` : ''}${bloco(x.condicoes, f.condicoes)}${f.quem ? `<p class="assina"><b>${h(f.quem)}</b><br>IndMeth</p>` : ''}</div>`,
  extra: `${estiloProposta}.folha table{width:100%;border-collapse:collapse}.folha th{text-align:left;font-size:14px;padding:6px 0;border-bottom:2px solid var(--noite)}.folha td{padding:9px 12px 9px 0;border-bottom:1px solid var(--linha);vertical-align:top}.folha :is(th,td):nth-child(n+2):not([colspan]),.folha tfoot td:last-child{text-align:right;white-space:nowrap;padding-right:0;padding-left:12px}.folha .total td{font-size:22px;font-weight:800;border:0;padding-top:14px}.folha tr{break-inside:avoid}.assina{margin-top:34px}@media(max-width:640px){.folha table{font-size:14px}}` });
};

const gravar = async (d: URLSearchParams, env: Ambiente, quem: Quem) => {
  const banco = dados(env), acao = limpo(d, 'acao'), i = d.get('id');
  if (i !== null && !ehId(i)) return erro(400, 'Orçamento inválido.');
  const antigo = i ? await banco.orcamento(i) : null;
  if (i && !antigo) return erro(404, 'Orçamento não encontrado.');
  if (acao === 'apagar' && antigo) { await banco.apagarOrcamento(antigo.id); await banco.esquecer(antigo.id); await banco.anotar(quem.email, 'orcamento', '', `Orçamento ${antigo.numero} apagado`); return ir('/portal/orcamentos'); }
  if (acao === 'enviado' && antigo) { await banco.gravarOrcamento({ ...antigo, estado: 'enviado' }, antigo.id); await banco.anotar(quem.email, 'orcamento', antigo.id, 'Situação: Enviado'); return ir(`/portal/orcamentos?folha=${antigo.id}`); }
  if (!['salvar', 'folha', 'copiar'].includes(acao)) return erro(400, 'Ação inválida.');
  const v = (k: string, max = 300) => limpo(d, k, max);
  const [o, q, u, p] = ['o', 'q', 'u', 'v'].map((k) => d.getAll(k));
  const itens = o.slice(0, LINHAS).map((x, n): Item => ({ o: x.trim().slice(0, 300), q: numero(q[n] ?? ''), u: (u[n] ?? '').trim().slice(0, 12), v: numero(p[n] ?? '') })).filter((x) => x.o);
  const f: Folha = { titulo: v('titulo'), para: v('para'), idioma: v('idioma') === 'en' ? 'en' : 'pt', moeda: v('moeda') in moedas ? v('moeda') : 'BRL', data: v('data', 10), validade: v('validade', 10), escopo: v('escopo', 6000), entregas: v('entregas', 6000), prazo: v('prazo'), condicoes: v('condicoes', 6000), quem: v('quem'), desconto: numero(v('desconto')), itens };
  if (!f.titulo || !f.para) return erro(400, 'Faltam o título e o nome do cliente.');
  const cliente = v('cliente'), copia = acao === 'copiar';
  const novo = await banco.gravarOrcamento({ cliente: chaveCerta(cliente) ? cliente : '', estado: copia ? 'rascunho' : v('estado') in situacoes ? v('estado') : 'rascunho', dados: JSON.stringify(copia ? { ...f, data: hoje(), validade: '' } : f) }, copia ? undefined : antigo?.id);
  const atual = (await banco.orcamento(novo))!;
  await banco.anotar(quem.email, 'orcamento', novo, !antigo || copia ? `Orçamento ${atual.numero} criado` : atual.estado !== antigo.estado ? `Situação: ${situacoes[atual.estado as keyof typeof situacoes]}` : `Orçamento ${atual.numero} atualizado, ${valorDe(atual).texto}`);
  return ir(`/portal/orcamentos?${acao === 'folha' ? 'folha' : 'id'}=${novo}`);
};

export const orcamentos = async (busca: URLSearchParams, forma: URLSearchParams | null, env: Ambiente, quem: Quem) => {
  if (forma) return gravar(forma, env, quem);
  if (busca.has('novo')) return telaEditar(env, quem, null, chaveCerta(busca.get('novo')) ? busca.get('novo')! : '');
  const i = busca.get('id') ?? busca.get('folha');
  if (i === null) return telaLista(env, quem);
  const o = ehId(i) ? await dados(env).orcamento(i) : null;
  if (!o) return erro(404, 'Orçamento não encontrado.');
  return busca.has('folha') ? telaFolha(o, quem) : telaEditar(env, quem, o);
};
