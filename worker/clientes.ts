// Clientes e contatos. Contato é quem escreveu; vira cliente quando o cadastro fica completo.
import type { Ambiente, Contato } from './contato.ts';
import { ehEmail } from './contato.ts';
import { dados, type Cliente, type Servico } from './banco.ts';
import { aberto, situacao } from './fases.ts';
import { linhaOrcamento } from './orcamentos.ts';
import { linhaServico, contexto } from './servicos.ts';
import { campo, dia, erro, escolha, h, icone, ir, semNivel, limpo, linguas, linhaTempo, pagina, topo, vazio, type Quem, maisAcoes } from './tela.ts';

export interface Endereco { cep: string; rua: string; numero: string; complemento: string; bairro: string; cidade: string; uf: string }
/** `numero` é o do cliente; o do endereço fica em `endereco`. `cidade` é de fichas antigas. */
export interface Ficha extends Contato { numero?: number; empresa?: string; fantasia?: string; documento?: string; cidade?: string; telefone?: string; site?: string; origem?: string; notas?: string; endereco?: Partial<Endereco> }

export const chaveCerta = (c: string | null): c is string => !!c && /^contato:[\d:.TZ-]{24}:[\da-f-]{36}$/.test(c);
export const link = (c: string) => `/portal/clientes?ficha=${encodeURIComponent(c)}`;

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
export const lerUm = async (env: Ambiente, chave: string) => { const c = chave ? await dados(env).cliente(chave) : null; return c && lerFicha(c); };
export const gravarFicha = async (env: Ambiente, chave: string, { numero: _, ...f }: Ficha) => dados(env).gravarCliente(chave, JSON.stringify(f));
export const criarFicha = async (env: Ambiente, f: Omit<Ficha, 'id' | 'quando'>) => { const novo: Ficha = { id: crypto.randomUUID(), quando: new Date().toISOString(), ...f }, chave = `contato:${novo.quando}:${novo.id}`; await gravarFicha(env, chave, novo); return chave; };

/** Razão social primeiro; sem ela, quem escreveu. */
export const nomeDe = (f: Ficha) => f.empresa || f.nome;
export const numeroCliente = (f: Ficha) => String(f.numero ?? 0).padStart(4, '0');
/** O que falta para o contato virar cliente. A página na internet é pedida, mas nem toda empresa tem. */
export const falta = (f: Ficha) => {
  const e = f.endereco ?? {}, n = (t?: string) => (t ?? '').replace(/\D/g, '').length;
  return [!f.empresa && 'razão social', ![11, 14].includes(n(f.documento)) && 'CNPJ ou CPF', !f.nome && 'nome do responsável', n(f.telefone) < 10 && 'WhatsApp', !ehEmail(f.email ?? '') && 'e-mail', !(e.cep && e.rua && e.numero && e.cidade && e.uf) && 'endereço completo'].filter(Boolean) as string[];
};
export const ehCliente = (f: Ficha) => !falta(f).length;
const ufs = Object.fromEntries(['', 'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'].map((x) => [x, x || 'Escolha']));

export const camposCliente = (f: Partial<Ficha>) => { const e = f.endereco ?? {}; return `<div data-endereco><div class="grade">${campo('documento', 'CNPJ ou CPF', f.documento, 'text', 'inputmode="numeric" data-cnpj placeholder="O CNPJ preenche o resto"')}${campo('empresa', 'Razão social', f.empresa)}${campo('fantasia', 'Nome fantasia', f.fantasia)}${campo('nome', 'Nome do responsável', f.nome, 'text', 'required')}${campo('telefone', 'WhatsApp', f.telefone, 'tel', 'data-mascara="telefone"')}${campo('email', 'E-mail', f.email, 'email')}${campo('site', 'Página na internet, se tiver', f.site, 'text', 'inputmode="url" autocapitalize="none"')}${escolha('idioma', 'Idioma das mensagens', linguas, f.idioma ?? 'pt')}</div><div class="grade">${campo('cep', 'CEP', e.cep, 'text', 'inputmode="numeric" data-mascara="cep"')}${campo('rua', 'Rua', e.rua)}${campo('numero', 'Número', e.numero)}${campo('complemento', 'Complemento', e.complemento)}${campo('bairro', 'Bairro', e.bairro)}${campo('cidade', 'Cidade', e.cidade ?? f.cidade)}${escolha('uf', 'Estado', ufs, e.uf ?? '')}</div></div>`; };
export const lerCampos = (d: URLSearchParams): Omit<Ficha, 'id' | 'quando' | 'mensagem'> | string => {
  const v = (k: string, max = 200) => limpo(d, k, max), site = v('site').replace(/^https?:\/\//i, '').replace(/\/$/, '');
  if (!v('nome')) return 'Falta o nome do responsável.';
  if (v('email') && !ehEmail(v('email'))) return 'Confira o e-mail.';
  if (site && !/^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(site)) return 'Confira a página na internet.';
  return { nome: v('nome'), empresa: v('empresa'), fantasia: v('fantasia'), documento: v('documento', 30), telefone: v('telefone', 40), email: v('email'), site, idioma: v('idioma') === 'en' ? 'en' : 'pt', cidade: undefined, endereco: { cep: v('cep', 12), rua: v('rua'), numero: v('numero', 20), complemento: v('complemento', 80), bairro: v('bairro', 80), cidade: v('cidade', 80), uf: Object.hasOwn(ufs, v('uf')) ? v('uf') : '' } };
};
export const zapDe = (f: Pick<Ficha, 'telefone'>) => { const n = (f.telefone ?? '').replace(/\D/g, ''); return n.length < 10 ? '' : `https://wa.me/${n.length <= 11 ? `55${n}` : n}`; };
export const atalhos = (f: Ficha) => [
  zapDe(f) && `<a class="rapida" href="${zapDe(f)}" target="_blank" rel="noopener">${icone('telefone')}WhatsApp</a>`,
  f.email && `<a class="rapida" href="mailto:${h(encodeURIComponent(f.email).replace('%40', '@'))}">${icone('assinantes')}E-mail</a>`,
  f.site && `<a class="rapida" href="https://${h(f.site)}" target="_blank" rel="noopener">${icone('site')}Página</a>`,
].filter(Boolean).join('');
const lugar = (f: Ficha) => [f.endereco?.cidade || f.cidade, f.endereco?.uf].filter(Boolean).join(', ');
export const dadosCliente = (f: Ficha) => { const e = f.endereco ?? {}, l = (r: string, t?: string) => (t ? `<div><dt>${r}</dt><dd>${h(t)}</dd></div>` : ''); return `<dl class="dados">${l('Razão social', f.empresa)}${l('Nome fantasia', f.fantasia)}${l('CNPJ ou CPF', f.documento)}${l('Responsável', f.nome)}${l('WhatsApp', f.telefone)}${l('E-mail', f.email)}${l('Página', f.site)}${l('Endereço', [[e.rua, e.numero, e.complemento].filter(Boolean).join(', '), e.bairro, lugar(f), e.cep].filter(Boolean).join(' · '))}</dl>`; };

export const linhaCliente = ([c, f]: [string, Ficha]) => `<li><a data-janela href="${h(link(c))}"><span class="rosto">${h(nomeDe(f).slice(0, 1).toUpperCase())}</span><span class="txt"><b>${h(nomeDe(f))}</b><small>${h([f.empresa && f.nome, lugar(f), f.email].filter(Boolean).join(' · '))}</small></span>${ehCliente(f) ? '' : '<span class="selo">Contato</span>'}</a></li>`;

const telaLista = async (busca: URLSearchParams, env: Ambiente, quem: Quem) => {
  const [todos, ss] = await Promise.all([lerTodos(env), dados(env).servicos()]), contatos = busca.get('ver') === 'contatos';
  const doCliente = new Map<string, Servico[]>(); for (const s of ss) doCliente.set(s.cliente, [...(doCliente.get(s.cliente) ?? []), s]);
  const certos = todos.filter(([, f]) => ehCliente(f)), resto = todos.filter(([, f]) => !ehCliente(f)), l = contatos ? resto : certos;
  const linha = ([c, f]: [string, Ficha]) => {
    const meus = doCliente.get(c) ?? [], vivos = meus.filter(aberto), fechou = meus.some((s) => ['pagamento', 'andamento', 'finalizado'].includes(s.fase)), texto = h([f.nome, f.empresa, f.fantasia, f.email, f.telefone, f.documento, lugar(f)].join(' ').toLowerCase());
    const andamento = vivos.length ? h(situacao(vivos[0])) + (vivos.length > 1 ? ` e mais ${vivos.length - 1}` : '') : meus.length ? 'Nada aberto' : 'Sem serviço';
    return contatos
      ? `<tr data-texto="${texto}" data-grupo=""><td data-r="Contato"><a data-janela href="${h(link(c))}">${h(f.nome)}</a>${f.empresa ? `<br><small>${h(f.empresa)}</small>` : ''}</td><td data-r="E-mail">${h(f.email || '-')}</td><td data-r="Chegou em">${h(dia(f.quando.slice(0, 10), 'pt', 'medium'))}</td><td data-r="Serviço">${andamento}</td><td data-r="Falta para virar cliente">${h(falta(f).join(', '))}</td></tr>`
      : `<tr data-texto="${texto}" data-grupo="${fechou ? 'fechou' : 'contatou'}"><td data-r="Número">${numeroCliente(f)}</td><td data-r="Razão social"><a data-janela href="${h(link(c))}">${h(f.empresa)}</a>${f.fantasia ? `<br><small>${h(f.fantasia)}</small>` : ''}</td><td data-r="Responsável">${h(f.nome)}</td><td data-r="WhatsApp">${h(f.telefone)}</td><td data-r="Cidade">${h(lugar(f))}</td><td data-r="Situação"><span class="selo${fechou ? ' bom' : ' calmo'}">${fechou ? 'Já fechou serviço' : 'Em conversa'}</span></td><td data-r="Serviços">${andamento}</td></tr>`;
  };
  const cab = contatos ? ['Contato', 'E-mail', 'Chegou em', 'Serviço', 'Falta para virar cliente'] : ['Número', 'Razão social', 'Responsável', 'WhatsApp', 'Cidade', 'Situação', 'Serviços'];
  return pagina({ titulo: 'Clientes', quem, aqui: '/clientes', corpo: `${topo('Clientes', `<nav class="troca"><a href="/portal/clientes"${contatos ? '' : ' aria-current="page"'}>Clientes ${certos.length}</a><a href="/portal/clientes?ver=contatos"${contatos ? ' aria-current="page"' : ''}>Contatos ${resto.length}</a></nav><label class="filtro">${icone('buscar')}<input type="search" data-filtra="tbody tr" placeholder="Filtrar" aria-label="Filtrar"></label><a class="botao" data-janela href="/portal/clientes?novo">${icone('mais')}Novo cliente</a>`, contatos ? 'Quem escreveu e ainda não tem cadastro completo.' : 'Empresas com cadastro completo.')}
${contatos || !l.length ? '' : '<div class="chips" data-chips="tbody tr"><button type="button" aria-pressed="true" data-chip="">Todos</button><button type="button" aria-pressed="false" data-chip="fechou">Já fecharam serviço</button><button type="button" aria-pressed="false" data-chip="contatou">Em conversa</button></div>'}
${l.length ? `<section class="cartao sem-margem"><table class="tabela"><thead><tr>${cab.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${l.map(linha).join('')}</tbody></table></section>` : `<section class="cartao">${contatos ? vazio('Todos os contatos já viraram clientes.') : vazio('Nenhum cliente ainda. Um contato vira cliente quando o cadastro fica completo.', resto.length ? `<a class="botao claro" href="/portal/clientes?ver=contatos">Ver ${resto.length === 1 ? 'o contato' : `os ${resto.length} contatos`}</a>` : '')}</section>`}` });
};
const telaNovo = (quem: Quem) => pagina({ titulo: 'Novo cliente', quem, aqui: '/clientes', corpo: `${topo('Novo cliente', '', 'Só o nome é obrigatório agora. Com tudo preenchido, ele entra na lista de clientes.')}<form method="post" action="/portal/clientes"><section class="cartao">${camposCliente({})}</section><section class="cartao">${campo('origem', 'De onde veio')}${campo('notas', 'Anotações', '', 'longo')}</section><div class="rodape"><button name="acao" value="criar">Adicionar</button></div></form>` });

const telaFicha = async (env: Ambiente, chave: string, f: Ficha, quem: Quem) => {
  const d = dados(env), [orcs, passado, cx] = await Promise.all([d.orcamentos(), d.historico(chave), contexto(env)]);
  const servicos = cx.servicos.filter((s) => s.cliente === chave), orcamentos = orcs.filter((o) => o.cliente === chave), sem = falta(f);
  return pagina({ titulo: nomeDe(f), quem, aqui: '/clientes', corpo: `${topo(nomeDe(f), sem.length ? '<span class="selo aviso">Contato</span>' : '<span class="selo bom">Cliente</span>', h([`Nº ${numeroCliente(f)}`, `desde ${dia(f.quando.slice(0, 10))}`, f.origem].filter(Boolean).join(' · ')))}
<div class="rapidas">${atalhos(f)}<a class="rapida" data-janela href="/portal/servicos?novo=${encodeURIComponent(chave)}">${icone('servicos')}Nova solicitação</a><a class="rapida" data-janela href="/portal/agenda?novo&cliente=${encodeURIComponent(chave)}">${icone('agenda')}Compromisso</a></div>
${sem.length ? `<p class="faixa">${icone('alerta')}<span>Para virar cliente, falta: ${h(sem.join(', '))}.</span></p>` : ''}
<section class="cartao"><h2>Serviços</h2>${servicos.length ? `<ul class="lista">${servicos.map((s) => linhaServico(s, cx)).join('')}</ul>` : vazio('Nenhum serviço.')}</section>
${quem.nivel > 1 && orcamentos.length ? `<section class="cartao"><h2>Orçamentos</h2><ul class="lista">${orcamentos.map(linhaOrcamento).join('')}</ul></section>` : ''}
<form method="post" action="/portal/clientes"><input type="hidden" name="chave" value="${h(chave)}"><section class="cartao"><h2>Cadastro</h2>${camposCliente(f)}<div class="grade">${campo('origem', 'De onde veio', f.origem)}</div>${campo('notas', 'Anotações', f.notas, 'longo')}</section>
<details class="cartao"><summary>Histórico</summary>${linhaTempo(passado)}</details>
<div class="rodape"><button name="acao" value="salvar">Salvar</button>${quem.nivel > 1 ? maisAcoes(`<button class="risco leve" name="acao" value="apagar" formnovalidate data-confirma="Apagar esta ficha? As solicitações sem orçamento somem junto. Serviços com orçamento e e-mails continuam.">${icone('apagar')}Apagar</button>`) : ''}</div></form>` });
};

const receberForm = async (d: URLSearchParams, env: Ambiente, quem: Quem) => {
  const banco = dados(env), acao = limpo(d, 'acao'), servico = limpo(d, 'servico', 40);
  if (acao === 'criar') {
    const c = lerCampos(d);
    if (typeof c === 'string') return erro(400, c);
    const chave = await criarFicha(env, { mensagem: '', ...c, origem: limpo(d, 'origem'), notas: limpo(d, 'notas', 4000) });
    await banco.anotar(quem.email, 'cliente', chave, `Cadastro criado: ${nomeDe(c as Ficha)}`);
    return ir(link(chave));
  }
  const chave = d.get('chave');
  if (!chaveCerta(chave)) return erro(400, 'Contato inválido.');
  const antiga = await lerUm(env, chave);
  if (!antiga) return erro(404, 'Contato não encontrado.');
  if (acao === 'apagar') {
    if (quem.nivel < 2) return semNivel(2);
    await env.CONTATOS.delete(`fila:${antiga.id}`); await env.CONTATOS.delete(chave);
    await banco.apagarCliente(chave); await banco.anotar(quem.email, 'cliente', '', `Ficha apagada: nº ${numeroCliente(antiga)}`);
    return ir('/portal/clientes');
  }
  if (acao !== 'salvar') return erro(400, 'Ação inválida.');
  const c = lerCampos(d);
  if (typeof c === 'string') return erro(400, c);
  const f: Ficha = { ...antiga, ...c, ...(d.has('origem') ? { origem: limpo(d, 'origem'), notas: limpo(d, 'notas', 4000) } : {}) };
  await gravarFicha(env, chave, f);
  const nomes: Partial<Record<keyof Ficha, string>> = { empresa: 'Razão social', fantasia: 'Nome fantasia', documento: 'Documento', nome: 'Responsável', telefone: 'WhatsApp', email: 'E-mail', site: 'Página' };
  const mudou = [...(Object.keys(nomes) as (keyof typeof nomes)[]).filter((k) => (antiga[k] ?? '') !== (f[k] ?? '')).map((k) => `${nomes[k]}: ${antiga[k] || 'vazio'} para ${f[k] || 'vazio'}`), JSON.stringify(antiga.endereco ?? {}) !== JSON.stringify(f.endereco) ? 'Endereço alterado' : ''].filter(Boolean);
  const virou = !ehCliente(antiga) && ehCliente(f);
  await banco.anotar(quem.email, 'cliente', chave, virou ? `Virou cliente: ${nomeDe(f)}` : `Cadastro alterado: ${nomeDe(f)}`, mudou.join('\n'));
  return ir(/^[\da-f-]{36}$/.test(servico) ? `/portal/servicos?id=${servico}` : link(chave));
};

export const clientes = async (busca: URLSearchParams, forma: URLSearchParams | null, env: Ambiente, quem: Quem) => {
  if (forma) return receberForm(forma, env, quem);
  if (busca.has('novo')) return telaNovo(quem);
  const chave = busca.get('ficha');
  if (chave === null) return telaLista(busca, env, quem);
  if (!chaveCerta(chave)) return erro(400, 'Contato inválido.');
  const f = await lerUm(env, chave);
  return f ? telaFicha(env, chave, f, quem) : erro(404, 'Contato não encontrado.');
};
