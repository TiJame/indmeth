// Clientes: contatos do site, etapa de cada um, roteiro da conversa e proposta de Raio-X.
import { PRAZO, type Ambiente, type Contato } from './contato.ts';
import { camposProposta, estiloProposta, folha, type CampoProposta } from './proposta.ts';
import { campo, dia, erro, escolha, h, hoje, ir, limpo, linguas, pagina, topo } from './tela.ts';
import { dados } from './banco.ts';
import { linhaOrcamento } from './orcamentos.ts';

export const etapas = { novo: 'Novo', marcada: 'Conversa marcada', feita: 'Conversa feita', proposta: 'Raio-X proposto', fechado: 'Fechado', encerrado: 'Encerrado' } as const;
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
  empresa?: string; telefone?: string; origem?: string; etapa?: Etapa; proximo?: string; dataProximo?: string; notas?: string;
  respostas?: Partial<Record<keyof typeof perguntas, string>>;
  conta?: Partial<Record<keyof typeof conta, string>>;
  proposta?: Partial<Record<CampoProposta, string>>;
}

export const etapaDe = (f: Ficha): Etapa => (f.etapa && f.etapa in etapas ? f.etapa : 'novo');
export const chaveCerta = (c: string | null): c is string => !!c && /^contato:[\d:.TZ-]{24}:[\da-f-]{36}$/.test(c);
export const link = (oQue: 'ficha' | 'proposta', c: string) => `/portal/clientes?${oQue}=${encodeURIComponent(c)}`;
const reais = (n: number) => `R$ ${Math.round(n).toLocaleString('pt-BR')}`;

export const lerTodos = async (env: Ambiente) => {
  const chaves: string[] = [];
  let cursor: string | undefined;
  do {
    const r: KVNamespaceListResult<unknown> = await env.CONTATOS.list({ prefix: 'contato:', cursor });
    chaves.push(...r.keys.map((k) => k.name));
    cursor = r.list_complete ? undefined : r.cursor;
  } while (cursor);
  const fichas: [string, Ficha][] = [];
  // Os mais novos primeiro. O armazenamento entrega até 100 por vez.
  for (let i = 0, novas = chaves.reverse().slice(0, 1000); i < novas.length; i += 100) {
    const grupo = novas.slice(i, i + 100);
    const lidas = await env.CONTATOS.get<Ficha>(grupo, 'json');
    for (const c of grupo) { const f = lidas.get(c); if (f) fichas.push([c, f]); }
  }
  return fichas;
};

export const linhaCliente = ([c, f]: [string, Ficha]) => {
  const atrasado = f.dataProximo && f.dataProximo <= hoje() && !['fechado', 'encerrado'].includes(etapaDe(f));
  return `<li data-busca="${h([f.nome, f.empresa, f.email].join(' ').toLowerCase())}"><a href="${link('ficha', c)}"><b>${h([f.nome, f.empresa].filter(Boolean).join(', '))}</b><span>${h(f.proximo || f.mensagem.slice(0, 110))}</span><span${atrasado ? ' class="atrasado"' : ''}>${h(dia(f.dataProximo || f.quando.slice(0, 10), 'pt', 'medium'))}${atrasado ? (f.dataProximo === hoje() ? ', hoje' : ', atrasado') : ''}</span></a></li>`;
};

const telaLista = async (env: Ambiente, quem: string) => {
  const todos = await lerTodos(env);
  const em = (e: Etapa) => todos.filter(([, f]) => etapaDe(f) === e);
  const lista = Object.keys(etapas) as Etapa[];
  return pagina({ titulo: 'Clientes', quem, aqui: '/clientes', corpo: `${topo('Clientes', '<input id="busca" type="search" placeholder="Buscar" aria-label="Buscar cliente" class="busca">')}<div class="numeros">${lista.map((e) => `<div><b>${em(e).length}</b>${etapas[e]}</div>`).join('')}</div>
<details class="cartao"${todos.length ? '' : ' open'}><summary>Adicionar cliente</summary><form method="post" action="/portal/clientes"><div class="grade">${campo('nome', 'Nome', '', 'text', 'required')}${campo('empresa', 'Empresa')}${campo('email', 'E-mail', '', 'email')}${campo('telefone', 'Telefone', '', 'tel')}${campo('origem', 'De onde veio')}${escolha('idioma', 'Idioma', linguas, 'pt')}</div>${campo('mensagem', 'O que a pessoa contou', '', 'longo')}<div class="acoes"><button name="acao" value="criar">Adicionar</button></div></form></details>
${lista.filter((e) => em(e).length).map((e) => `<section class="cartao"><h2>${etapas[e]}</h2><ul class="lista">${em(e).map(linhaCliente).join('')}</ul></section>`).join('')}`,
  extra: '.busca{max-width:280px;margin:0}', codigo: `document.getElementById('busca').addEventListener('input',e=>{const t=e.target.value.toLowerCase().trim();document.querySelectorAll('[data-busca]').forEach(l=>l.hidden=!l.dataset.busca.includes(t));document.querySelectorAll('section.cartao').forEach(s=>s.hidden=!s.querySelector('li:not([hidden])'))});` });
};

const telaFicha = async (env: Ambiente, chave: string, f: Ficha, quem: string) => {
  const [pessoas, horas, custo] = (['pessoas', 'horas', 'custo'] as const).map((k) => Number((f.conta?.[k] ?? '').replace(',', '.')) || 0);
  const ano = pessoas * horas * 48;
  const orcamentos = (await dados(env).orcamentos()).filter((o) => o.cliente === chave);
  const zap = (f.telefone ?? '').replace(/\D/g, '');
  return pagina({ titulo: f.nome, quem, aqui: '/clientes', corpo: `${topo(f.nome, `<a class="botao claro" href="/portal/orcamentos?novo=${encodeURIComponent(chave)}">Novo orçamento</a>`)}
<p>${f.email ? `<a href="mailto:${h(encodeURIComponent(f.email).replace('%40', '@'))}">${h(f.email)}</a> · ` : ''}${zap.length >= 10 ? `<a href="https://wa.me/${zap.length <= 11 ? `55${zap}` : zap}" target="_blank" rel="noopener">WhatsApp</a> · ` : ''}chegou em ${h(dia(f.quando.slice(0, 10)))}${f.origem ? ` · ${h(f.origem)}` : ''}</p>${f.mensagem ? `<div class="recado">${h(f.mensagem)}</div>` : ''}
${orcamentos.length ? `<section class="cartao"><h2>Orçamentos</h2><ul class="lista">${orcamentos.map(linhaOrcamento).join('')}</ul></section>` : ''}
<form method="post" action="/portal/clientes"><input type="hidden" name="chave" value="${h(chave)}">
<section class="cartao"><div class="grade">${escolha('etapa', 'Etapa', etapas, etapaDe(f))}${campo('proximo', 'Próximo passo', f.proximo)}${campo('dataProximo', 'Data do próximo passo', f.dataProximo, 'date')}</div>
<details><summary>Dados do cliente</summary><div class="grade">${campo('nome', 'Nome', f.nome, 'text', 'required')}${campo('empresa', 'Empresa', f.empresa)}${campo('email', 'E-mail', f.email, 'email')}${campo('telefone', 'Telefone', f.telefone, 'tel')}${campo('origem', 'De onde veio', f.origem)}${escolha('idioma', 'Idioma da proposta', linguas, f.idioma)}</div></details></section>
<section class="cartao"><h2>Primeira conversa</h2>${Object.entries(perguntas).map(([k, r]) => campo(`r_${k}`, r, f.respostas?.[k as keyof typeof perguntas], 'longo')).join('')}
<div class="grade">${Object.entries(conta).map(([k, r]) => campo(`c_${k}`, r, f.conta?.[k as keyof typeof conta])).join('')}</div>
${ano ? `<p class="recado">Esse trabalho ocupa ${ano.toLocaleString('pt-BR')} horas por ano${custo ? `, ou ${reais(ano * custo)}` : ''}, em 48 semanas. É o custo de hoje, não a economia prometida.</p>` : ''}
${campo('notas', 'Outras anotações', f.notas, 'longo')}</section>
<section class="cartao"><h2>Proposta de Raio-X</h2>${Object.entries(camposProposta).map(([k, r]) => campo(`p_${k}`, r, f.proposta?.[k as CampoProposta], k === 'validade' ? 'date' : ['contexto', 'medir', 'condicoes', 'processo'].includes(k) ? 'longo' : 'text')).join('')}</section>
<div class="acoes"><button name="acao" value="salvar">Salvar</button><button class="claro" name="acao" value="proposta">Salvar e abrir a proposta</button></div></form>
<details class="cartao apagar"><summary>Apagar este cliente</summary><form method="post" action="/portal/clientes"><input type="hidden" name="chave" value="${h(chave)}"><p>Apaga a ficha, as anotações e a proposta. Não dá para desfazer. Orçamentos e e-mails trocados continuam.</p><button class="risco" name="acao" value="apagar">Apagar de vez</button></form></details>`, extra: '.apagar{margin-top:28px}' });
};

const telaProposta = (chave: string, f: Ficha, quem: string) => {
  const faltam = Object.entries(camposProposta).filter(([k]) => !f.proposta?.[k as CampoProposta]).map(([, r]) => r);
  return pagina({ titulo: `Proposta ${f.empresa || f.nome}`, quem, aqui: '/clientes', corpo: `<div class="tela"><p><a href="${link('ficha', chave)}">Voltar à ficha</a></p>${faltam.length ? `<p class="alerta">Falta preencher: ${h(faltam.join('; '))}.</p>` : '<p>Tudo preenchido. Confira, salve em PDF e anexe ao e-mail.</p>'}<div class="acoes"><button id="pdf" type="button">Salvar em PDF</button></div></div>${folha(f, h, dia)}`,
    extra: estiloProposta, codigo: "document.getElementById('pdf').addEventListener('click',()=>print());" });
};

const receberForm = async (d: URLSearchParams, env: Ambiente) => {
  const v = (k: string, max = 300) => limpo(d, k, max);
  const grupo = <T extends string>(nomes: Record<T, string>, letra: string) => Object.fromEntries(Object.keys(nomes).map((k) => [k, v(`${letra}_${k}`, 4000)]).filter(([, x]) => x)) as Partial<Record<T, string>>;
  const acao = v('acao');
  const pessoais = { nome: v('nome'), empresa: v('empresa'), email: v('email'), telefone: v('telefone'), origem: v('origem'), idioma: v('idioma') === 'en' ? ('en' as const) : ('pt' as const) };

  if (acao === 'criar') {
    if (!pessoais.nome) return erro(400, 'Falta o nome.');
    const f: Ficha = { id: crypto.randomUUID(), quando: new Date().toISOString(), mensagem: v('mensagem', 4000), ...pessoais, etapa: 'novo' };
    const chave = `contato:${f.quando}:${f.id}`;
    await env.CONTATOS.put(chave, JSON.stringify(f), { expirationTtl: PRAZO });
    return ir(link('ficha', chave));
  }
  const chave = d.get('chave');
  if (!chaveCerta(chave)) return erro(400, 'Contato inválido.');
  const antiga = await env.CONTATOS.get<Ficha>(chave, 'json');
  if (!antiga) return erro(404, 'Contato não encontrado.');
  if (acao === 'apagar') {
    await env.CONTATOS.delete(`fila:${antiga.id}`);
    await env.CONTATOS.delete(chave);
    return ir('/portal/clientes');
  }
  if (acao !== 'salvar' && acao !== 'proposta') return erro(400, 'Ação inválida.');
  if (!pessoais.nome) return erro(400, 'Falta o nome.');
  const etapa = v('etapa');
  const f: Ficha = {
    ...antiga, ...pessoais, etapa: etapa in etapas ? (etapa as Etapa) : etapaDe(antiga),
    proximo: v('proximo'), dataProximo: v('dataProximo', 10), notas: v('notas', 4000),
    respostas: grupo(perguntas, 'r'), conta: grupo(conta, 'c'), proposta: grupo(camposProposta, 'p'),
  };
  // O prazo de 24 meses conta da chegada do contato, não da última edição.
  const fim = Math.floor(Date.parse(antiga.quando) / 1000) + PRAZO;
  await env.CONTATOS.put(chave, JSON.stringify(f), { expiration: Math.max(fim, Math.floor(Date.now() / 1000) + 120) });
  return ir(link(acao === 'proposta' ? 'proposta' : 'ficha', chave));
};

export const clientes = async (busca: URLSearchParams, forma: URLSearchParams | null, env: Ambiente, quem: string) => {
  if (forma) return receberForm(forma, env);
  const chave = busca.get('ficha') ?? busca.get('proposta');
  if (chave === null) return telaLista(env, quem);
  if (!chaveCerta(chave)) return erro(400, 'Contato inválido.');
  const f = await env.CONTATOS.get<Ficha>(chave, 'json');
  if (!f) return erro(404, 'Contato não encontrado.');
  return busca.has('proposta') ? telaProposta(chave, f, quem) : telaFicha(env, chave, f, quem);
};
