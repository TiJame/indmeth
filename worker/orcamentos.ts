// Orçamentos com itens, situação e folha pronta para salvar em PDF. Valores e condições vêm de quem preenche, nunca do código.
import { dados, type Orcamento } from './banco.ts';
import { chaveCerta, lerTodos, type Ficha } from './clientes.ts';
import type { Ambiente } from './contato.ts';
import { estiloProposta } from './proposta.ts';
import { campo, dia, ehId, erro, escolha, h, hoje, ir, limpo, linguas, pagina, topo } from './tela.ts';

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

export const linhaOrcamento = (o: Orcamento) => {
  const f = ler(o);
  const vencido = o.estado === 'enviado' && f.validade && f.validade < hoje();
  return `<li><a href="/portal/orcamentos?id=${o.id}"><b>${h(o.numero)} · ${h(f.para || 'Sem cliente')}</b><span>${h(f.titulo)}</span><span>${h(dinheiro(conta(f).total, { moeda: f.moeda, idioma: 'pt' }))} <span class="selo${vencido ? ' ruim' : cor[o.estado] ?? ''}">${vencido ? 'Vencido' : situacoes[o.estado as keyof typeof situacoes]}</span></span></a></li>`;
};

const telaLista = async (env: Ambiente, quem: string) => {
  const todos = await dados(env).orcamentos();
  const por = (e: string) => todos.filter((o) => o.estado === e);
  return pagina({ titulo: 'Orçamentos', quem, aqui: '/orcamentos', corpo: `${topo('Orçamentos', '<a class="botao" href="/portal/orcamentos?novo=">Novo orçamento</a>')}<div class="numeros">${Object.entries(situacoes).map(([e, n]) => `<div><b>${por(e).length}</b>${n}</div>`).join('')}</div>${todos.length ? `<section class="cartao"><ul class="lista">${todos.map(linhaOrcamento).join('')}</ul></section>` : '<p class="cartao vazio">Nenhum orçamento ainda.</p>'}` });
};

const linhaItem = (i?: Item) => `<div class="item"><input name="o" aria-label="Descrição" maxlength="300" value="${h(i?.o)}"><input name="q" aria-label="Quantidade" inputmode="decimal" value="${curto(i?.q ?? 0)}"><input name="u" aria-label="Unidade" maxlength="12" value="${h(i?.u ?? '')}"><input name="v" aria-label="Valor unitário" inputmode="decimal" value="${curto(i?.v ?? 0)}"><output></output></div>`;

const telaEditar = async (env: Ambiente, quem: string, o: Orcamento | null, cliente = '') => {
  const todos = await lerTodos(env);
  const c = todos.find(([k]) => k === (o?.cliente || cliente))?.[1];
  const nome = (f: Ficha) => [f.nome, f.empresa].filter(Boolean).join(', ');
  const f: Folha = o ? ler(o) : { titulo: '', para: c ? nome(c) : '', idioma: c?.idioma ?? 'pt', moeda: 'BRL', data: hoje(), validade: '', escopo: '', entregas: '', prazo: '', condicoes: '', quem: '', desconto: 0, itens: [] };
  return pagina({ titulo: o ? o.numero : 'Novo orçamento', quem, aqui: '/orcamentos', corpo: `${topo(o ? o.numero : 'Novo orçamento', o ? `<a class="botao claro" href="/portal/orcamentos?folha=${o.id}">Ver a folha</a>` : '')}
<form method="post" action="/portal/orcamentos">${o ? `<input type="hidden" name="id" value="${o.id}">` : ''}
<section class="cartao"><div class="grade">${escolha('cliente', 'Cliente cadastrado', { '': 'Nenhum', ...Object.fromEntries(todos.map(([k, x]) => [k, nome(x)])) }, o?.cliente ?? cliente)}${campo('para', 'Nome que aparece na folha', f.para, 'text', 'required')}${escolha('estado', 'Situação', situacoes, o?.estado ?? 'rascunho')}</div>
${campo('titulo', 'Título', f.titulo, 'text', 'required')}<div class="grade">${campo('data', 'Data', f.data, 'date')}${campo('validade', 'Válido até', f.validade, 'date')}${escolha('idioma', 'Idioma', linguas, f.idioma)}${escolha('moeda', 'Moeda', moedas, f.moeda)}</div>
${campo('escopo', 'O que será feito', f.escopo, 'longo')}${campo('entregas', 'O que o cliente recebe (um por linha)', f.entregas, 'longo')}</section>
<section class="cartao"><h2>Itens</h2><div class="item cab" aria-hidden="true"><span>Descrição</span><span>Qtd.</span><span>Unidade</span><span>Valor</span><span>Total</span></div><div id="itens">${[...f.itens, undefined, ...(f.itens.length ? [] : [undefined])].map(linhaItem).join('')}</div><button class="claro" type="button" id="mais">Adicionar item</button>
<div class="grade soma">${campo('desconto', 'Desconto, em valor', curto(f.desconto), 'text', 'inputmode="decimal"')}<p>Total<b id="total">${h(dinheiro(conta(f).total, { moeda: f.moeda, idioma: 'pt' }))}</b></p></div></section>
<section class="cartao"><div class="grade">${campo('prazo', 'Prazo', f.prazo)}${campo('quem', 'Responsável pela proposta', f.quem)}</div>${campo('condicoes', 'Pagamento e condições', f.condicoes, 'longo')}</section>
<div class="acoes"><button name="acao" value="salvar">Salvar</button><button class="claro" name="acao" value="folha">Salvar e ver a folha</button>${o ? '<button class="claro" name="acao" value="copiar">Duplicar</button><button class="risco" name="acao" value="apagar" id="apagar">Apagar</button>' : ''}</div></form>`,
  extra: '.item{display:grid;grid-template-columns:minmax(0,1fr) 84px 96px 130px 130px;gap:8px;align-items:center;margin-bottom:8px}.item input{margin:0}.item.cab{font-size:14px;font-weight:700}.item output{text-align:right;font-weight:700}.soma{align-items:end;margin-top:20px}.soma p{margin:0 0 16px;text-align:right}.soma b{display:block;font-size:30px;line-height:1.1}@media(max-width:860px){.item.cab{display:none}.item{grid-template-columns:1fr 1fr 1.3fr;padding-bottom:12px;border-bottom:1px solid var(--linha)}.item :first-child,.item output{grid-column:1/-1}}',
  codigo: `const cx=document.getElementById('itens'),fm=cx.closest('form'),nu=t=>{const s=t.replace(/[^\\d.,]/g,'');return Number(s.includes(',')?s.replace(/\\./g,'').replace(',','.'):/^\\d{1,3}(\\.\\d{3})+$/.test(s)?s.replace(/\\./g,''):s)||0};const so=()=>{const $=n=>n.toLocaleString('pt-BR',{style:'currency',currency:fm.moeda.value});let t=0;for(const l of cx.children){const v=Math.round(nu(l.querySelector('[name=q]').value)*nu(l.querySelector('[name=v]').value)*100)/100;t+=v;l.querySelector('output').textContent=v?$(v):''}document.getElementById('total').textContent=$(Math.max(0,t-nu(fm.desconto.value)))};fm.addEventListener('input',so);so();document.getElementById('mais').addEventListener('click',()=>{if(cx.children.length>=${LINHAS})return;const l=cx.firstElementChild.cloneNode(true);l.querySelectorAll('input').forEach(i=>i.value='');l.querySelector('output').textContent='';cx.append(l);l.querySelector('input').focus()});fm.cliente.addEventListener('change',()=>{if(fm.cliente.value)fm.para.value=fm.cliente.selectedOptions[0].text});document.getElementById('apagar')?.addEventListener('click',e=>{if(!confirm('Apagar este orçamento? Não dá para desfazer.'))e.preventDefault()});` });
};

const t = {
  pt: { html: 'pt-BR', nome: 'Orçamento', para: 'Para', data: 'Data', escopo: 'O que será feito', entregas: 'O que você recebe', itens: 'Itens', cab: ['Descrição', 'Qtd.', 'Valor', 'Total'], desconto: 'Desconto', total: 'Total', prazo: 'Prazo', validade: 'Válido até', condicoes: 'Pagamento e condições', lema: 'Metodologias industriais avançadas', email: 'contato@indmeth.com.br' },
  en: { html: 'en', nome: 'Quote', para: 'For', data: 'Date', escopo: 'What will be done', entregas: 'What you get', itens: 'Items', cab: ['Description', 'Qty', 'Price', 'Total'], desconto: 'Discount', total: 'Total', prazo: 'Timeframe', validade: 'Valid until', condicoes: 'Payment and terms', lema: 'Advanced industrial methodologies', email: 'contact@indmeth.com.br' },
};
const telaFolha = (o: Orcamento, quem: string) => {
  const f = ler(o), x = t[f.idioma], $ = (n: number) => h(dinheiro(n, f)), { soma, total } = conta(f);
  const linhas = f.entregas.split('\n').map((l) => l.trim()).filter(Boolean);
  const bloco = (n: string, v: string) => (v ? `<h2>${n}</h2><p class="texto">${h(v)}</p>` : '');
  const termos = ([['prazo', f.prazo], ['validade', f.validade && dia(f.validade, f.idioma)]] as const).filter(([, v]) => v);
  return pagina({ titulo: `${o.numero} ${f.para}`, quem, aqui: '/orcamentos', corpo: `<div class="tela"><p><a href="/portal/orcamentos?id=${o.id}">Voltar e editar</a></p><div class="acoes"><button id="pdf" type="button">Salvar em PDF</button>${o.estado === 'rascunho' ? `<form method="post" action="/portal/orcamentos"><input type="hidden" name="id" value="${o.id}"><button class="claro" name="acao" value="enviado">Marcar como enviado</button></form>` : ''}</div></div>
<div class="folha" lang="${x.html}"><header><img src="/marca/logo.svg" alt="IndMeth"><p>${x.lema}<br>${x.email}<br>CNPJ 45.210.112/0001-05</p></header><h1>${h(f.titulo)}</h1>
<div class="quem"><p><b>${x.nome}:</b> ${h(o.numero)}</p><p><b>${x.para}:</b> ${h(f.para)}</p><p><b>${x.data}:</b> ${h(dia(f.data, f.idioma))}</p></div>
${bloco(x.escopo, f.escopo)}${linhas.length ? `<h2>${x.entregas}</h2><ul>${linhas.map((l) => `<li>${h(l)}</li>`).join('')}</ul>` : ''}
<h2>${x.itens}</h2><table><thead><tr>${x.cab.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${f.itens.map((i) => `<tr><td>${h(i.o)}</td><td>${h(i.q.toLocaleString(x.html))} ${h(i.u)}</td><td>${$(i.v)}</td><td>${$(i.q * i.v)}</td></tr>`).join('')}</tbody><tfoot>${f.desconto ? `<tr><td colspan="3">${x.desconto}</td><td>- ${$(soma - total)}</td></tr>` : ''}<tr class="total"><td colspan="3">${x.total}</td><td>${$(total)}</td></tr></tfoot></table>
${termos.length ? `<div class="termos">${termos.map(([k, v]) => `<div><b>${x[k]}</b><span>${h(v)}</span></div>`).join('')}</div>` : ''}${bloco(x.condicoes, f.condicoes)}${f.quem ? `<p class="assina"><b>${h(f.quem)}</b><br>IndMeth</p>` : ''}</div>`,
  extra: `${estiloProposta}.folha table{width:100%;border-collapse:collapse}.folha th{text-align:left;font-size:14px;padding:6px 0;border-bottom:2px solid var(--noite)}.folha td{padding:9px 12px 9px 0;border-bottom:1px solid var(--linha);vertical-align:top}.folha :is(th,td):nth-child(n+2):not([colspan]),.folha tfoot td:last-child{text-align:right;white-space:nowrap;padding-right:0;padding-left:12px}.folha .total td{font-size:22px;font-weight:800;border:0;padding-top:14px}.folha tr{break-inside:avoid}.assina{margin-top:34px}@media(max-width:640px){.folha table{font-size:14px}}`,
  codigo: "document.getElementById('pdf').addEventListener('click',()=>print());" });
};

const gravar = async (d: URLSearchParams, env: Ambiente) => {
  const banco = dados(env), acao = limpo(d, 'acao'), i = d.get('id');
  if (i !== null && !ehId(i)) return erro(400, 'Orçamento inválido.');
  const antigo = i ? await banco.orcamento(i) : null;
  if (i && !antigo) return erro(404, 'Orçamento não encontrado.');
  if (acao === 'apagar' && antigo) { await banco.apagarOrcamento(antigo.id); return ir('/portal/orcamentos'); }
  if (acao === 'enviado' && antigo) { await banco.gravarOrcamento({ ...antigo, estado: 'enviado' }, antigo.id); return ir(`/portal/orcamentos?folha=${antigo.id}`); }
  if (!['salvar', 'folha', 'copiar'].includes(acao)) return erro(400, 'Ação inválida.');
  const v = (k: string, max = 300) => limpo(d, k, max);
  const [o, q, u, p] = ['o', 'q', 'u', 'v'].map((k) => d.getAll(k));
  const itens = o.slice(0, LINHAS).map((x, n): Item => ({ o: x.trim().slice(0, 300), q: numero(q[n] ?? ''), u: (u[n] ?? '').trim().slice(0, 12), v: numero(p[n] ?? '') })).filter((x) => x.o);
  const f: Folha = { titulo: v('titulo'), para: v('para'), idioma: v('idioma') === 'en' ? 'en' : 'pt', moeda: v('moeda') in moedas ? v('moeda') : 'BRL', data: v('data', 10), validade: v('validade', 10), escopo: v('escopo', 6000), entregas: v('entregas', 6000), prazo: v('prazo'), condicoes: v('condicoes', 6000), quem: v('quem'), desconto: numero(v('desconto')), itens };
  if (!f.titulo || !f.para) return erro(400, 'Faltam o título e o nome do cliente.');
  const cliente = v('cliente'), copia = acao === 'copiar';
  const novo = await banco.gravarOrcamento({ cliente: chaveCerta(cliente) ? cliente : '', estado: copia ? 'rascunho' : v('estado') in situacoes ? v('estado') : 'rascunho', dados: JSON.stringify(copia ? { ...f, data: hoje(), validade: '' } : f) }, copia ? undefined : antigo?.id);
  return ir(`/portal/orcamentos?${acao === 'folha' ? 'folha' : 'id'}=${novo}`);
};

export const orcamentos = async (busca: URLSearchParams, forma: URLSearchParams | null, env: Ambiente, quem: string) => {
  if (forma) return gravar(forma, env);
  if (busca.has('novo')) return telaEditar(env, quem, null, chaveCerta(busca.get('novo')) ? busca.get('novo')! : '');
  const i = busca.get('id') ?? busca.get('folha');
  if (i === null) return telaLista(env, quem);
  const o = ehId(i) ? await dados(env).orcamento(i) : null;
  if (!o) return erro(404, 'Orçamento não encontrado.');
  return busca.has('folha') ? telaFolha(o, quem) : telaEditar(env, quem, o);
};
