// Orçamentos: cliente, itens, envio por e-mail, resposta e ordem de serviço. Valores e condições vêm de quem preenche, nunca do código.
import { dados, maisDias, type Fluxo, type Orcamento } from './banco.ts';
import { chaveCerta, criarFicha, etapaDe, gravarFicha, lerTodos, lerUm, link, nomeDe, type Ficha } from './clientes.ts';
import { ehEmail, entregar, type Ambiente } from './contato.ts';
import { caixa, carta, seguro } from './emails.ts';
import { estiloProposta } from './proposta.ts';
import { campo, cifra, dia, ehId, erro, escolha, h, hoje, icone, ir, limpo, linguas, linhaTempo, pagina, topo, vazio, type Quem, maisAcoes } from './tela.ts';

export const situacoes = { rascunho: 'Rascunho', enviado: 'Enviado', ajuste: 'Ajuste pedido', aceito: 'Aceito', recusado: 'Recusado' } as const;
const cor: Record<string, string> = { enviado: ' calmo', ajuste: ' aviso', aceito: ' bom', recusado: ' ruim' };
const moedas = { BRL: 'Real', USD: 'Dólar', EUR: 'Euro' };
interface Item { o: string; q: number; u: string; v: number }
export interface Folha { /** Dias corridos até a entrega, contados do aceite. */ dias?: number; titulo: string; para: string; idioma: 'pt' | 'en'; moeda: string; data: string; validade: string; escopo: string; entregas: string; prazo: string; condicoes: string; quem: string; desconto: number; itens: Item[] }
const LINHAS = 40;

/** Aceita 1.234,56 e 1234.56. */
export const numero = (t: string) => {
  const s = t.replace(/[^\d.,]/g, '');
  const n = Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, '') : s);
  return Number.isFinite(n) ? Math.min(n, 1e9) : 0;
};
export const conta = (f: Folha) => { const soma = f.itens.reduce((t, i) => t + Math.round(i.q * i.v * 100) / 100, 0); return { soma, total: Math.max(0, soma - f.desconto) }; };
export const dinheiro = (n: number, f: Pick<Folha, 'moeda' | 'idioma'>) => n.toLocaleString(f.idioma === 'en' ? 'en-US' : 'pt-BR', { style: 'currency', currency: f.moeda in moedas ? f.moeda : 'BRL' });
const curto = (n: number) => (n ? n.toLocaleString('pt-BR', { useGrouping: false, maximumFractionDigits: 2 }) : '');
export const ler = (o: Orcamento) => JSON.parse(o.dados) as Folha;
export const fluxoDe = (o: Orcamento) => JSON.parse(o.fluxo || '{}') as Fluxo;
/** Número com a revisão, quando já houve mais de uma. */
export const numeroDe = (o: Orcamento) => { const n = fluxoDe(o).revisao ?? 1; return n > 1 ? `${o.numero} rev. ${n}` : o.numero; };
export const linkCliente = (env: Ambiente, o: Orcamento) => `${env.SITE}/orcamento?t=${o.token}`;

export const vencido = (o: Orcamento, f = ler(o)) => o.estado === 'enviado' && !!f.validade && f.validade < hoje();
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
<div class="cifras">${cifra(somar(por('enviado')), `esperando resposta (${por('enviado').length})`, '', 'enviar')}${cifra(somar(por('aceito')), `aceitos (${por('aceito').length})`, '', 'certo')}${por('ajuste').length ? cifra(por('ajuste').length, 'com ajuste pedido', '', 'alerta') : ''}${cifra(respondidos ? `${Math.round((por('aceito').length / respondidos) * 100)}%` : '-', 'de aceite entre os respondidos', '', 'acessos')}${cifra(por('rascunho').length, 'em rascunho', '', 'orcamentos')}</div>
${todos.length ? `<div class="chips" data-chips="tbody tr"><button type="button" aria-pressed="true" data-chip="">Todos ${todos.length}</button>${Object.entries(situacoes).filter(([e]) => por(e).length).map(([e, n]) => `<button type="button" aria-pressed="false" data-chip="${e}">${n} ${por(e).length}</button>`).join('')}</div>
<section class="cartao sem-margem"><table class="tabela"><thead><tr><th>Número</th><th>Cliente</th><th>Título</th><th>Data</th><th>Válido até</th><th class="num">Valor</th><th>Situação</th></tr></thead><tbody>${todos.map((o) => { const f = ler(o), v = valorDe(o); return `<tr data-grupo="${o.estado}" data-texto="${h([o.numero, f.para, f.titulo].join(' ').toLowerCase())}"><td data-r="Número"><a data-janela href="/portal/orcamentos?id=${o.id}">${h(o.numero)}</a></td><td data-r="Cliente"><b>${h(f.para)}</b></td><td data-r="Título">${h(f.titulo)}</td><td data-r="Data">${h(dia(f.data, 'pt', 'medium'))}</td><td data-r="Válido até">${h(f.validade ? dia(f.validade, 'pt', 'medium') : '-')}</td><td class="num" data-r="Valor">${h(v.texto)}</td><td data-r="Situação">${seloDe(o)}</td></tr>`; }).join('')}</tbody></table></section>` : vazio('Nenhum orçamento ainda.', '<a class="botao" data-janela href="/portal/orcamentos?novo=">Fazer o primeiro</a>')}` });
};

const linhaItem = (i?: Item) => `<div class="item"><input name="o" aria-label="Descrição" maxlength="300" value="${h(i?.o)}"><input name="q" aria-label="Quantidade" inputmode="decimal" value="${curto(i?.q ?? 0)}"><input name="u" aria-label="Unidade" maxlength="12" value="${h(i?.u ?? '')}"><input name="v" aria-label="Valor unitário" inputmode="decimal" value="${curto(i?.v ?? 0)}"><output></output></div>`;

const pessoais = { nome: 'Nome do contato', empresa: 'Empresa', email: 'E-mail', telefone: 'Telefone', documento: 'CNPJ ou CPF', cidade: 'Cidade e estado' } as const;
type Pessoal = keyof typeof pessoais;
const telaEditar = async (env: Ambiente, quem: Quem, o: Orcamento | null, cliente = '') => {
  const todos = await lerTodos(env), chave = o?.cliente || cliente, c = todos.find(([k]) => k === chave)?.[1];
  const f: Folha = o ? ler(o) : { titulo: '', para: '', idioma: c?.idioma ?? 'pt', moeda: 'BRL', data: hoje(), validade: maisDias(hoje(), 15), escopo: '', entregas: '', prazo: '', condicoes: '', quem: quem.nome, desconto: 0, itens: [] };
  const fichas = Object.fromEntries(todos.map(([k, x]) => [k, Object.fromEntries((Object.keys(pessoais) as Pessoal[]).map((p) => [p, x[p] ?? '']))]));
  const aviso = o && o.estado !== 'rascunho' ? `<p class="faixa">${icone('alerta')}<span>Ao salvar, este orçamento vira a revisão ${(fluxoDe(o).revisao ?? 1) + 1} e volta a rascunho. O cliente só vê a nova versão depois que você enviar.</span></p>` : '';
  return pagina({ titulo: o ? o.numero : 'Novo orçamento', quem, aqui: '/orcamentos', corpo: `${topo(o ? `Editar ${o.numero}` : 'Novo orçamento', '', o ? '' : 'O número sai ao salvar.')}${aviso}
<form method="post" action="/portal/orcamentos" data-conta>${o ? `<input type="hidden" name="id" value="${o.id}">` : ''}
<section class="cartao"><h2>Cliente</h2><label>Cliente cadastrado<select name="cliente" data-fichas="${h(JSON.stringify(fichas))}"><option value="">Novo cliente</option>${todos.map(([k, x]) => `<option value="${h(k)}"${k === chave ? ' selected' : ''}>${h(nomeDe(x))}</option>`).join('')}</select></label>
<div class="grade">${(Object.keys(pessoais) as Pessoal[]).map((k) => campo(`c_${k}`, pessoais[k], c?.[k] ?? (k === 'nome' && o ? f.para : ''), k === 'email' ? 'email' : k === 'telefone' ? 'tel' : 'text', k === 'nome' ? 'required' : '')).join('')}</div><p class="nota">O que mudar aqui também muda na ficha do cliente.</p></section>
<section class="cartao"><h2>Proposta</h2>${campo('titulo', 'Título', f.titulo, 'text', 'required')}<div class="grade">${campo('data', 'Data', f.data, 'date')}${campo('validade', 'Válido até', f.validade, 'date')}${escolha('idioma', 'Idioma', linguas, f.idioma)}${escolha('moeda', 'Moeda', moedas, f.moeda)}</div>
${campo('escopo', 'O que será feito', f.escopo, 'longo')}${campo('entregas', 'O que o cliente recebe (um por linha)', f.entregas, 'longo')}<p class="nota">Cada linha vira uma tarefa na ordem de serviço.</p></section>
<section class="cartao"><h2>Itens</h2><div class="item cab" aria-hidden="true"><span>Descrição</span><span>Qtd.</span><span>Unidade</span><span>Valor</span><span>Total</span></div><div data-itens>${[...f.itens, undefined, ...(f.itens.length ? [] : [undefined])].map(linhaItem).join('')}</div><button class="claro" type="button" data-mais>${icone('mais')}Adicionar item</button>
<div class="grade soma">${campo('desconto', 'Desconto, em valor', curto(f.desconto), 'text', 'inputmode="decimal"')}<p>Total<b data-total>${h(dinheiro(conta(f).total, { moeda: f.moeda, idioma: 'pt' }))}</b></p></div></section>
<section class="cartao"><h2>Prazo e condições</h2><div class="grade">${campo('dias', 'Dias corridos para entregar', f.dias || '', 'text', 'inputmode="numeric"')}${campo('prazo', 'Prazo escrito na folha', f.prazo)}${campo('quem', 'Responsável pela proposta', f.quem)}</div>${campo('condicoes', 'Pagamento e condições', f.condicoes, 'longo')}<p class="nota">Os dias contam do aceite e definem a data de entrega na ordem de serviço.</p></section>
<div class="rodape"><button name="acao" value="salvar">${o ? 'Salvar' : 'Gerar orçamento'}</button>${o ? `<a class="botao claro" href="/portal/orcamentos?id=${o.id}" data-aqui>Voltar</a>` : ''}</div></form>` });
};

const hora = (q?: string) => (q ? new Date(q).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' }) : '');
/** O que impede o envio. */
const faltaPara = (f: Folha) => [!f.itens.length && 'pelo menos um item', !f.validade && 'a data de validade', f.validade && f.validade < hoje() && 'uma validade que não tenha passado'].filter(Boolean) as string[];
const recadoPadrao = (f: Folha, nome: string) => (f.idioma === 'en' ? `Hello, ${nome}.\n\nHere is the quote we discussed. If you agree, you can accept it on the page itself. If something should change, tell us there or reply to this email.` : `Olá, ${nome}.\n\nSegue o orçamento que combinamos. Se estiver de acordo, você pode aceitar na própria página. Se quiser mudar algo, conte por lá ou responda a este e-mail.`);

/** Tela do orçamento gerado: mostra onde ele está no caminho e o próximo passo. */
const telaVer = async (env: Ambiente, quem: Quem, o: Orcamento) => {
  const d = dados(env), [c, passado, os] = await Promise.all([o.cliente ? lerUm(env, o.cliente) : null, d.historico(o.id), d.servico(o.id)]);
  const f = ler(o), x = fluxoDe(o), url = linkCliente(env, o), v = valorDe(o), falta = faltaPara(f), zap = (c?.telefone ?? '').replace(/\D/g, '');
  const oculto = `<input type="hidden" name="id" value="${o.id}">`, forma = (corpo: string, classe = '') => `<form method="post" action="/portal/orcamentos"${classe ? ` class="${classe}"` : ''}>${oculto}${corpo}</form>`;
  const passos = ['Gerado', 'Enviado', 'Lido', 'Aceito', 'Em serviço'], n = os ? 4 : o.estado === 'aceito' ? 3 : o.estado === 'rascunho' ? 0 : x.visto ? 2 : 1;
  const envio = (botao: string) => falta.length ? `<p class="alerta">Para enviar, falta ${h(falta.join(' e '))}.</p><a class="botao" href="/portal/orcamentos?editar=${o.id}" data-aqui>Completar</a>` : forma(`${campo('para', 'E-mail do cliente', x.para || c?.email, 'email', 'required')}<label>Mensagem<textarea name="recado" maxlength="3000">${h(recadoPadrao(f, (c?.nome ?? f.para).split(/[ ,]/)[0]))}</textarea></label><button name="acao" value="mandar">${icone('enviar')}${botao}</button>`);
  const texto = f.idioma === 'en' ? `Hello! Here is quote ${o.numero} from IndMeth: ${url}` : `Olá! Aqui está o orçamento ${o.numero} da IndMeth: ${url}`;
  const partilha = `<div class="rapidas"><button type="button" class="rapida" data-copia-texto="${h(url)}">${icone('copiar')}Copiar o link</button>${zap.length >= 10 ? `<a class="rapida" href="https://wa.me/${zap.length <= 11 ? `55${zap}` : zap}?text=${encodeURIComponent(texto)}" target="_blank" rel="noopener">${icone('telefone')}WhatsApp</a>` : ''}<a class="rapida" href="${h(url)}" target="_blank" rel="noopener">${icone('site')}Ver como o cliente</a></div>`;
  const amao = `<details><summary>O cliente respondeu por outro meio</summary>${forma(`<div class="grade">${campo('nome', 'Quem respondeu', c?.nome, 'text', 'required')}${campo('texto', 'O que disse')}</div><div class="acoes"><button name="acao" value="aceito">${icone('certo')}Aceitou</button><button class="claro" name="acao" value="recusado">Recusou</button></div>`)}</details>`;
  const resposta = x.resposta && `<div class="recado">${h([x.resposta.nome, x.resposta.cargo].filter(Boolean).join(', '))} · ${hora(x.resposta.quando)}${x.resposta.por ? ` · anotado por ${h(x.resposta.por)}` : ''}${x.resposta.texto ? `\n\n${h(x.resposta.texto)}` : ''}</div>`;
  const passo = o.estado === 'rascunho' ? `<h2>Enviar ao cliente</h2><p>Ele recebe um link para ler, salvar em PDF e aceitar.</p>${envio('Enviar por e-mail')}${falta.length ? '' : `<details><summary>Enviar por WhatsApp ou outro meio</summary><p>O link passa a funcionar e você mesmo envia. O orçamento fica marcado como enviado.</p>${forma('<button class="claro" name="acao" value="link">Liberar o link</button>')}</details>`}`
    : o.estado === 'enviado' ? `<h2>Esperando a resposta</h2><p>Enviado ${x.para ? `para <b>${h(x.para)}</b> ` : ''}em ${hora(x.enviado) || h(dia(o.alterado))}. ${x.visto ? `Lido em ${hora(x.visto)}.` : 'Ainda não foi aberto.'}${v.vencido ? ' <b>A validade passou: edite a data e envie de novo.</b>' : ''}</p>${partilha}<details><summary>Enviar de novo</summary>${envio('Enviar de novo')}</details>${amao}`
    : o.estado === 'ajuste' ? `<h2>O cliente pediu um ajuste</h2>${resposta || ''}<a class="botao" href="/portal/orcamentos?editar=${o.id}" data-aqui>Fazer o ajuste</a>${amao}`
    : o.estado === 'aceito' ? `<h2>${icone('certo')}Aceito</h2>${resposta || ''}${os ? `<a class="botao" data-janela href="/portal/servicos?id=${os.id}">Abrir a ordem de serviço</a>` : forma(`<button name="acao" value="servico">Abrir ordem de serviço</button>`)}`
    : `<h2>Recusado</h2>${resposta || ''}<p>Para tentar outra vez, edite e envie de novo.</p>`;
  const dado = (r: string, t?: string) => (t ? `<div><dt>${r}</dt><dd>${h(t)}</dd></div>` : '');
  return pagina({ titulo: o.numero, quem, aqui: '/orcamentos', corpo: `${topo(o.numero, seloDe(o), h([(x.revisao ?? 1) > 1 && `Revisão ${x.revisao}`, f.para, f.titulo].filter(Boolean).join(' · ')))}
<ol class="trilho">${passos.map((p, i) => `<li${i <= n ? ` class="${i === n ? 'aqui' : 'foi'}"` : ''}>${p}</li>`).join('')}</ol>
<div class="duas"><section class="cartao tinta">${passo}</section><div class="pilha-larga"><section class="cartao"><h2>Cliente${c ? `<a data-janela href="${h(link('ficha', o.cliente))}">Abrir a ficha</a>` : ''}</h2>${c ? `<dl class="dados">${dado('Número', String(c.numero ?? 0).padStart(4, '0'))}${(Object.keys(pessoais) as Pessoal[]).map((k) => dado(pessoais[k], c[k])).join('')}</dl>` : '<p>Sem ficha vinculada. Edite o orçamento para vincular.</p>'}</section>
<section class="cartao"><h2>Resumo<a href="/portal/orcamentos?folha=${o.id}">Ver a folha</a></h2><ul class="resumo-itens">${f.itens.map((i) => `<li><span>${h(i.o)}<small>${h(i.q.toLocaleString('pt-BR'))} ${h(i.u)}</small></span><b>${h(dinheiro(i.q * i.v, { moeda: f.moeda, idioma: 'pt' }))}</b></li>`).join('')}${f.desconto ? `<li><span>Desconto</span><b>- ${h(dinheiro(f.desconto, { moeda: f.moeda, idioma: 'pt' }))}</b></li>` : ''}<li class="total"><span>Total</span><b>${h(v.texto)}</b></li></ul><dl class="dados">${dado('Válido até', f.validade && dia(f.validade))}${dado('Prazo', f.prazo || (f.dias ? `${f.dias} dias corridos` : ''))}</dl></section></div></div>
<details class="cartao"><summary>Histórico</summary>${linhaTempo(passado)}</details>
${forma(`<div class="rodape">${o.estado === 'aceito' ? '' : `<a class="botao" href="/portal/orcamentos?editar=${o.id}" data-aqui>Editar</a>`}<a class="botao claro" href="/portal/orcamentos?folha=${o.id}">${icone('baixar')}Folha em PDF</a>${maisAcoes(`<button name="acao" value="copiar">${icone('copiar')}Duplicar</button><button class="risco leve" name="acao" value="apagar" formnovalidate data-confirma="Apagar este orçamento? O link do cliente deixa de funcionar. Não dá para desfazer.">${icone('apagar')}Apagar</button>`)}</div>`, 'contido')}` });
};

const t = {
  pt: { html: 'pt-BR', nome: 'Orçamento', para: 'Para', data: 'Data', escopo: 'O que será feito', entregas: 'O que você recebe', itens: 'Itens', cab: ['Descrição', 'Qtd.', 'Valor', 'Total'], desconto: 'Desconto', total: 'Total', prazo: 'Prazo', validade: 'Válido até', condicoes: 'Pagamento e condições', lema: 'Metodologias industriais avançadas', email: 'contato@indmeth.com.br' },
  en: { html: 'en', nome: 'Quote', para: 'For', data: 'Date', escopo: 'What will be done', entregas: 'What you get', itens: 'Items', cab: ['Description', 'Qty', 'Price', 'Total'], desconto: 'Discount', total: 'Total', prazo: 'Timeframe', validade: 'Valid until', condicoes: 'Payment and terms', lema: 'Advanced industrial methodologies', email: 'contact@indmeth.com.br' },
};
export const estiloFolha = `${estiloProposta}.folha table{width:100%;border-collapse:collapse}.folha th{text-align:left;font-size:14px;padding:6px 0;border-bottom:2px solid var(--noite)}.folha td{padding:9px 12px 9px 0;border-bottom:1px solid var(--linha);vertical-align:top}.folha :is(th,td):nth-child(n+2):not([colspan]),.folha tfoot td:last-child{text-align:right;white-space:nowrap;padding-right:0;padding-left:12px}.folha .total td{font-size:22px;font-weight:800;border:0;padding-top:14px}.folha tr{break-inside:avoid}.assina{margin-top:34px}@media screen and (max-width:640px){.folha header{display:block}.folha header p{text-align:left;margin-top:12px}.folha :is(table,thead,tbody,tfoot){display:block}.folha thead{display:none}.folha tbody tr{display:grid;grid-template-columns:1fr 1fr 1fr;padding:12px 0;border-bottom:1px solid var(--linha)}.folha tbody td{border:0;padding:0!important}.folha tbody td:first-child{grid-column:1/-1;font-weight:700}.folha tbody td:nth-child(2){text-align:left}.folha tfoot tr{display:flex;justify-content:space-between}.folha tfoot td{border:0}}`;
export const folhaOrcamento = (o: Orcamento) => {
  const f = ler(o), x = t[f.idioma], $ = (n: number) => h(dinheiro(n, f)), { soma, total } = conta(f);
  const linhas = f.entregas.split('\n').map((l) => l.trim()).filter(Boolean);
  const bloco = (n: string, v: string) => (v ? `<h2>${n}</h2><p class="texto">${h(v)}</p>` : '');
  const termos = ([['prazo', f.prazo], ['validade', f.validade && dia(f.validade, f.idioma)]] as const).filter(([, v]) => v);
  return `<div class="folha" lang="${x.html}"><header><img src="/marca/logo.svg" alt="IndMeth"><p>${x.lema}<br>${x.email}<br>CNPJ 45.210.112/0001-05</p></header><h1>${h(f.titulo)}</h1>
<div class="quem"><p><b>${x.nome}:</b> ${h(numeroDe(o))}</p><p><b>${x.para}:</b> ${h(f.para)}</p><p><b>${x.data}:</b> ${h(dia(f.data, f.idioma))}</p></div>
${bloco(x.escopo, f.escopo)}${linhas.length ? `<h2>${x.entregas}</h2><ul>${linhas.map((l) => `<li>${h(l)}</li>`).join('')}</ul>` : ''}
<h2>${x.itens}</h2><table><thead><tr>${x.cab.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${f.itens.map((i) => `<tr><td>${h(i.o)}</td><td>${h(i.q.toLocaleString(x.html))} ${h(i.u)}</td><td>${$(i.v)}</td><td>${$(i.q * i.v)}</td></tr>`).join('')}</tbody><tfoot>${f.desconto ? `<tr><td colspan="3">${x.desconto}</td><td>- ${$(soma - total)}</td></tr>` : ''}<tr class="total"><td colspan="3">${x.total}</td><td>${$(total)}</td></tr></tfoot></table>
${termos.length ? `<div class="termos">${termos.map(([k, v]) => `<div><b>${x[k]}</b><span>${h(v)}</span></div>`).join('')}</div>` : ''}${bloco(x.condicoes, f.condicoes)}${f.quem ? `<p class="assina"><b>${h(f.quem)}</b><br>IndMeth</p>` : ''}</div>`;
};
const telaFolha = (o: Orcamento, quem: Quem) => pagina({ cheia: true, titulo: `${o.numero} ${ler(o).para}`, quem, aqui: '/orcamentos', corpo: `<div class="tela"><p><a href="/portal/orcamentos?id=${o.id}">Voltar ao orçamento</a></p><div class="acoes"><button data-imprime type="button">Salvar em PDF</button></div></div>${folhaOrcamento(o)}`, extra: estiloFolha });

const enviarAoCliente = async (env: Ambiente, o: Orcamento, para: string, recado: string, c: Ficha | null) => {
  const f = ler(o), en = f.idioma === 'en', url = linkCliente(env, o), x = en ? ['Open the quote', 'Quote', 'Valid until', 'If you were not expecting this message, please let us know.'] : ['Abrir o orçamento', 'Orçamento', 'Válido até', 'Se você não esperava esta mensagem, avise a gente.'];
  const linha = `${x[1]} ${numeroDe(o)}: ${f.titulo}. ${x[2]} ${dia(f.validade, f.idioma)}.`;
  const foi = await entregar(env, `orcamento-${o.id}-${Date.now()}`, { from: `IndMeth <${caixa(f.idioma)}>`, to: [para], reply_to: caixa(f.idioma), subject: `${x[1]} ${o.numero} | IndMeth`, text: [recado, linha, url, x[3]].join('\n\n'), html: carta(f.idioma, [...recado.split(/\n{2,}/).map((p) => seguro(p).replace(/\n/g, '<br>')), seguro(linha), `<a href="${url}" style="display:inline-block;background:#1F5AE4;color:#ffffff;font-weight:bold;text-decoration:none;padding:13px 26px;border-radius:24px">${x[0]}</a>`, `<span style="font-size:14px">${x[3]}</span>`], env.SITE) });
  if (!foi) return false;
  await dados(env).mudarFluxo(o.id, 'enviado', { enviado: new Date().toISOString(), para, visto: '', resposta: null });
  if (c && ['novo', 'marcada', 'feita'].includes(etapaDe(c))) await gravarFicha(env, o.cliente, { ...c, etapa: 'proposta' });
  return true;
};

const gravar = async (d: URLSearchParams, env: Ambiente, quem: Quem) => {
  const banco = dados(env), acao = limpo(d, 'acao'), i = d.get('id'), v = (k: string, max = 300) => limpo(d, k, max);
  if (i !== null && !ehId(i)) return erro(400, 'Orçamento inválido.');
  const antigo = i ? await banco.orcamento(i) : null, tela = (n: string) => ir(`/portal/orcamentos?id=${n}`);
  if (i && !antigo) return erro(404, 'Orçamento não encontrado.');
  if (antigo) {
    if (acao === 'apagar') { await banco.apagarOrcamento(antigo.id); await banco.esquecer(antigo.id); await banco.anotar(quem.email, 'orcamento', '', `Orçamento ${antigo.numero} apagado`); return ir('/portal/orcamentos'); }
    if (acao === 'copiar') {
      const novo = await banco.gravarOrcamento({ cliente: antigo.cliente, estado: 'rascunho', dados: JSON.stringify({ ...ler(antigo), data: hoje(), validade: maisDias(hoje(), 15) }) });
      await banco.anotar(quem.email, 'orcamento', novo, `Orçamento ${(await banco.orcamento(novo))!.numero} criado a partir de ${antigo.numero}`);
      return tela(novo);
    }
    if (acao === 'mandar') {
      const para = v('para', 200).toLowerCase(), falta = faltaPara(ler(antigo));
      if (!['rascunho', 'enviado'].includes(antigo.estado)) return erro(409, 'Este orçamento já foi respondido. Edite para enviar uma nova revisão.');
      if (falta.length) return erro(400, `Para enviar, falta ${falta.join(' e ')}.`);
      if (!ehEmail(para)) return erro(400, 'Confira o e-mail do cliente.');
      if (!env.RESEND_API_KEY) return erro(503, 'O envio de e-mail está desligado. Copie o link e envie você mesmo.');
      const c = antigo.cliente ? await lerUm(env, antigo.cliente) : null;
      if (!(await enviarAoCliente(env, antigo, para, v('recado', 3000), c))) return erro(503, 'O e-mail não saiu. Confira o endereço e tente de novo.');
      await banco.anotar(quem.email, 'orcamento', antigo.id, `Enviado para ${para}`);
      if (antigo.cliente) await banco.anotar(quem.email, 'cliente', antigo.cliente, `Orçamento ${antigo.numero} enviado para ${para}`);
      return tela(antigo.id);
    }
    if (acao === 'link') {
      const falta = faltaPara(ler(antigo));
      if (antigo.estado !== 'rascunho') return erro(409, 'O link deste orçamento já funciona.');
      if (falta.length) return erro(400, `Para enviar, falta ${falta.join(' e ')}.`);
      await banco.mudarFluxo(antigo.id, 'enviado', { enviado: new Date().toISOString(), para: '', visto: '', resposta: null });
      await banco.anotar(quem.email, 'orcamento', antigo.id, 'Link liberado para envio à mão');
      return tela(antigo.id);
    }
    if (acao === 'aceito' || acao === 'recusado') {
      if (!['enviado', 'ajuste'].includes(antigo.estado)) return erro(409, 'Este orçamento não está esperando resposta.');
      if (!v('nome')) return erro(400, 'Falta dizer quem respondeu.');
      await banco.mudarFluxo(antigo.id, acao, { resposta: { quando: new Date().toISOString(), nome: v('nome', 120), cargo: '', texto: v('texto', 1000), sim: acao === 'aceito', por: quem.nome || quem.email } });
      await banco.anotar(quem.email, 'orcamento', antigo.id, `${acao === 'aceito' ? 'Aceito' : 'Recusado'} por ${v('nome', 120)}, anotado à mão`);
      if (acao === 'aceito') await banco.abrirServico(antigo.id);
      return tela(antigo.id);
    }
    if (acao === 'servico') { if (antigo.estado !== 'aceito') return erro(409, 'O orçamento ainda não foi aceito.'); return ir(`/portal/servicos?id=${await banco.abrirServico(antigo.id)}`); }
    if (antigo.estado === 'aceito') return erro(409, 'Orçamento aceito não muda. Duplique para fazer outro.');
  }
  if (acao !== 'salvar') return erro(400, 'Ação inválida.');
  const [o, q, u, p] = ['o', 'q', 'u', 'v'].map((k) => d.getAll(k));
  const itens = o.slice(0, LINHAS).map((x, n): Item => ({ o: x.trim().slice(0, 300), q: numero(q[n] ?? ''), u: (u[n] ?? '').trim().slice(0, 12), v: numero(p[n] ?? '') })).filter((x) => x.o);
  const pessoa = Object.fromEntries((Object.keys(pessoais) as Pessoal[]).map((k) => [k, v(`c_${k}`, 200)])) as Record<Pessoal, string>;
  if (!v('titulo') || !pessoa.nome) return erro(400, 'Faltam o título e o nome do cliente.');
  if (pessoa.email && !ehEmail(pessoa.email)) return erro(400, 'Confira o e-mail do cliente.');
  const idioma = v('idioma') === 'en' ? ('en' as const) : ('pt' as const);
  let cliente = v('cliente');
  const ficha = chaveCerta(cliente) ? await lerUm(env, cliente) : null;
  if (ficha) { if ((Object.keys(pessoais) as Pessoal[]).some((k) => (ficha[k] ?? '') !== pessoa[k])) { await gravarFicha(env, cliente, { ...ficha, ...pessoa }); await banco.anotar(quem.email, 'cliente', cliente, 'Dados atualizados pelo orçamento'); } }
  else { cliente = await criarFicha(env, { mensagem: '', idioma, ...pessoa, origem: 'Orçamento', etapa: 'feita' }); await banco.anotar(quem.email, 'cliente', cliente, 'Cliente adicionado pelo orçamento'); }
  const f: Folha = { titulo: v('titulo'), para: [pessoa.nome, pessoa.empresa].filter(Boolean).join(', '), idioma, moeda: v('moeda') in moedas ? v('moeda') : 'BRL', data: v('data', 10), validade: v('validade', 10), escopo: v('escopo', 6000), entregas: v('entregas', 6000), prazo: v('prazo'), dias: Math.min(3650, Math.round(numero(v('dias', 6)))), condicoes: v('condicoes', 6000), quem: v('quem'), desconto: numero(v('desconto')), itens };
  const x = antigo ? fluxoDe(antigo) : {}, revisa = antigo && antigo.estado !== 'rascunho';
  const novo = await banco.gravarOrcamento({ cliente, estado: 'rascunho', dados: JSON.stringify(f), ...(revisa ? { fluxo: JSON.stringify({ revisao: (x.revisao ?? 1) + 1, para: x.para }) } : {}) }, antigo?.id);
  const atual = (await banco.orcamento(novo))!;
  await banco.anotar(quem.email, 'orcamento', novo, !antigo ? `Orçamento ${atual.numero} criado` : `${revisa ? `Revisão ${(x.revisao ?? 1) + 1}` : 'Atualizado'}, ${valorDe(atual).texto}`);
  return tela(novo);
};

export const orcamentos = async (busca: URLSearchParams, forma: URLSearchParams | null, env: Ambiente, quem: Quem) => {
  if (forma) return gravar(forma, env, quem);
  if (busca.has('novo')) return telaEditar(env, quem, null, chaveCerta(busca.get('novo')) ? busca.get('novo')! : '');
  const i = busca.get('id') ?? busca.get('editar') ?? busca.get('folha');
  if (i === null) return telaLista(env, quem);
  const o = ehId(i) ? await dados(env).orcamento(i) : null;
  if (!o) return erro(404, 'Orçamento não encontrado.');
  return busca.has('folha') ? telaFolha(o, quem) : busca.has('editar') && o.estado !== 'aceito' ? telaEditar(env, quem, o) : telaVer(env, quem, o);
};
