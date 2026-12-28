// Área interna: contatos, etapa de cada um, roteiro da conversa e proposta. Tudo em /painel, protegido pelo Cloudflare Access.
import { quemEntrou } from './acesso.ts';
import { PRAZO, type Ambiente, type Contato } from './contato.ts';
import { camposProposta, estiloProposta, folha, type CampoProposta } from './proposta.ts';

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

const h = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const hoje = () => new Date(Date.now() - 3 * 3_600_000).toISOString().slice(0, 10);
const dia = (v: string, idioma: 'pt' | 'en' = 'pt') => {
  const d = new Date(`${v}T12:00:00Z`);
  return /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(+d) ? d.toLocaleDateString(idioma === 'en' ? 'en-US' : 'pt-BR', { dateStyle: 'long', timeZone: 'UTC' }) : v;
};
const etapaDe = (f: Ficha): Etapa => (f.etapa && f.etapa in etapas ? f.etapa : 'novo');
const chaveCerta = (c: string | null): c is string => !!c && /^contato:[\d:.TZ-]{24}:[\da-f-]{36}$/.test(c);
const link = (oQue: 'ficha' | 'proposta', c: string) => `/painel?${oQue}=${encodeURIComponent(c)}`;
const reais = (n: number) => `R$ ${Math.round(n).toLocaleString('pt-BR')}`;

const estilo = `@font-face{font-family:Nunito;src:url(/marca/nunito.woff2) format("woff2");font-weight:200 1000}:root{color-scheme:only light}*{box-sizing:border-box;min-width:0}body{margin:0;color:#0a1633;font:17px/1.5 Nunito,"Trebuchet MS",sans-serif;background:#fff}p{margin:0 0 6px}a{color:#1f5ae4}.barra{background:#0a1633;color:#fff;padding:14px max(4vw,16px);display:flex;flex-wrap:wrap;gap:6px 24px;align-items:center;justify-content:space-between}.barra a{color:#fff;font-weight:800;padding:8px 0}main{max-width:1080px;margin:auto;padding:32px max(4vw,16px) 80px}main h1{font-size:36px;line-height:1.1;margin:0 0 8px}main h2{font-size:23px;margin:40px 0 10px}label{display:block;font-weight:700;margin:16px 0 0}input,select,textarea{display:block;width:100%;margin-top:5px;font:inherit;font-weight:400;color:inherit;background:#fff;border:1px solid #8a9ab5;border-radius:10px;padding:10px 12px;min-height:46px}textarea{min-height:84px;resize:vertical;field-sizing:content}:focus-visible{outline:3px solid #02b2d4;outline-offset:2px}button,.botao{display:inline-flex;align-items:center;font:inherit;font-weight:800;border:0;border-radius:24px;min-height:48px;padding:0 22px;background:#1f5ae4;color:#fff;cursor:pointer;text-decoration:none}.claro{background:#e8f1fc;color:#0a1633}.risco{background:#a3121f}.grade{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:0 20px}.acoes{display:flex;flex-wrap:wrap;gap:12px;margin-top:26px}.numeros{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:3px;margin:24px 0}.numeros div{background:#e8f1fc;padding:14px 16px}.numeros b{display:block;font-size:32px;line-height:1.1}ul.lista{list-style:none;margin:0;padding:0}.lista a{display:grid;grid-template-columns:1.2fr 1.6fr auto;gap:4px 20px;padding:15px 0;border-top:1px solid #cbd8ea;color:inherit;text-decoration:none}.lista a:hover{color:#1f5ae4}.lista .atrasado{color:#a3121f;font-weight:800}summary{cursor:pointer;font-weight:800;padding:12px 0}.recado{background:#e8f1fc;border-radius:14px;padding:18px 20px;white-space:pre-line;overflow-wrap:anywhere;margin:16px 0}.alerta{background:#ffe3e3;color:#7a0000;border-radius:12px;padding:12px 16px;font-weight:700}@media(max-width:640px){.lista a{grid-template-columns:1fr}}`;

const pagina = (titulo: string, corpo: string, extra = '', codigo = '') => {
  const n = crypto.randomUUID();
  return new Response(
    `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>${h(titulo)}</title><link rel="icon" href="/favicon.svg"><style nonce="${n}">${estilo}${extra}</style></head><body>${corpo}${codigo && `<script nonce="${n}">${codigo}</script>`}</body></html>`,
    {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        // no-transform: a Cloudflare não acrescenta a medição de visitas aqui.
        'Cache-Control': 'private, no-store, no-transform',
        'X-Robots-Tag': 'noindex',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'same-origin',
        'Strict-Transport-Security': 'max-age=31536000',
        'Content-Security-Policy': `default-src 'none'; style-src 'nonce-${n}'; script-src 'nonce-${n}'; img-src 'self'; font-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`,
      },
    },
  );
};
const barra = (quem: string) => `<header class="barra tela"><a href="/painel">Contatos</a><span>${h(quem)} · <a href="/cdn-cgi/access/logout">Sair</a></span></header>`;
const erro = (status: number, texto: string) => new Response(texto, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });

const campo = (nome: string, rotulo: string, valor: unknown, tipo = 'text') =>
  tipo === 'longo' ? `<label>${h(rotulo)}<textarea name="${nome}" maxlength="4000">${h(valor)}</textarea></label>` : `<label>${h(rotulo)}<input name="${nome}" type="${tipo}" maxlength="300" value="${h(valor)}"></label>`;
const escolha = (nome: string, rotulo: string, opcoes: Record<string, string>, valor: string) =>
  `<label>${h(rotulo)}<select name="${nome}">${Object.entries(opcoes).map(([k, v]) => `<option value="${k}"${k === valor ? ' selected' : ''}>${h(v)}</option>`).join('')}</select></label>`;
const linguas = { pt: 'Português', en: 'Inglês' };

const lerTodos = async (env: Ambiente) => {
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

const telaLista = async (env: Ambiente, quem: string) => {
  const todos = await lerTodos(env);
  const em = (e: Etapa) => todos.filter(([, f]) => etapaDe(f) === e);
  const linha = ([c, f]: [string, Ficha]) => {
    const atrasado = f.dataProximo && f.dataProximo <= hoje() && !['fechado', 'encerrado'].includes(etapaDe(f));
    return `<li><a href="${link('ficha', c)}"><b>${h([f.nome, f.empresa].filter(Boolean).join(', '))}</b><span>${h(f.proximo || f.mensagem.slice(0, 110))}</span><span${atrasado ? ' class="atrasado"' : ''}>${h(dia(f.dataProximo || f.quando.slice(0, 10)))}${atrasado ? (f.dataProximo === hoje() ? ', hoje' : ', atrasado') : ''}</span></a></li>`;
  };
  return pagina('Contatos | IndMeth', `${barra(quem)}<main><h1>Contatos</h1><div class="numeros">${(Object.keys(etapas) as Etapa[]).map((e) => `<div><b>${em(e).length}</b>${etapas[e]}</div>`).join('')}</div>
<details${todos.length ? '' : ' open'}><summary>Adicionar contato</summary><form method="post" action="/painel"><div class="grade">${campo('nome', 'Nome', '').replace('<input', '<input required')}${campo('empresa', 'Empresa', '')}${campo('email', 'E-mail', '', 'email')}${campo('telefone', 'Telefone', '', 'tel')}${campo('origem', 'De onde veio', '')}${escolha('idioma', 'Idioma', linguas, 'pt')}</div>${campo('mensagem', 'O que a pessoa contou', '', 'longo')}<div class="acoes"><button name="acao" value="criar">Adicionar</button></div></form></details>
${(Object.keys(etapas) as Etapa[]).filter((e) => em(e).length).map((e) => `<h2>${etapas[e]}</h2><ul class="lista">${em(e).map(linha).join('')}</ul>`).join('')}</main>`);
};

const telaFicha = (chave: string, f: Ficha, quem: string) => {
  const [pessoas, horas, custo] = (['pessoas', 'horas', 'custo'] as const).map((k) => Number((f.conta?.[k] ?? '').replace(',', '.')) || 0);
  const ano = pessoas * horas * 48;
  return pagina(`${f.nome} | IndMeth`, `${barra(quem)}<main><h1>${h(f.nome)}</h1><p>${f.email ? `<a href="mailto:${h(encodeURIComponent(f.email).replace('%40', '@'))}">${h(f.email)}</a> · ` : ''}chegou em ${h(dia(f.quando.slice(0, 10)))}${f.origem ? ` · ${h(f.origem)}` : ''}</p>${f.mensagem ? `<div class="recado">${h(f.mensagem)}</div>` : ''}
<form method="post" action="/painel"><input type="hidden" name="chave" value="${h(chave)}">
<div class="grade">${escolha('etapa', 'Etapa', etapas, etapaDe(f))}${campo('proximo', 'Próximo passo', f.proximo)}${campo('dataProximo', 'Data do próximo passo', f.dataProximo, 'date')}</div>
<details><summary>Dados do contato</summary><div class="grade">${campo('nome', 'Nome', f.nome).replace('<input', '<input required')}${campo('empresa', 'Empresa', f.empresa)}${campo('email', 'E-mail', f.email, 'email')}${campo('telefone', 'Telefone', f.telefone, 'tel')}${campo('origem', 'De onde veio', f.origem)}${escolha('idioma', 'Idioma da proposta', linguas, f.idioma)}</div></details>
<h2>Primeira conversa</h2>${Object.entries(perguntas).map(([k, r]) => campo(`r_${k}`, r, f.respostas?.[k as keyof typeof perguntas], 'longo')).join('')}
<div class="grade">${Object.entries(conta).map(([k, r]) => campo(`c_${k}`, r, f.conta?.[k as keyof typeof conta])).join('')}</div>
${ano ? `<p class="recado">Esse trabalho ocupa ${ano.toLocaleString('pt-BR')} horas por ano${custo ? `, ou ${reais(ano * custo)}` : ''}, em 48 semanas. É o custo de hoje, não a economia prometida.</p>` : ''}
${campo('notas', 'Outras anotações', f.notas, 'longo')}
<h2>Proposta de Raio-X</h2>${Object.entries(camposProposta).map(([k, r]) => campo(`p_${k}`, r, f.proposta?.[k as CampoProposta], k === 'validade' ? 'date' : ['contexto', 'medir', 'condicoes', 'processo'].includes(k) ? 'longo' : 'text')).join('')}
<div class="acoes"><button name="acao" value="salvar">Salvar</button><button class="claro" name="acao" value="proposta">Salvar e abrir a proposta</button></div></form>
<details><summary>Apagar este contato</summary><form method="post" action="/painel"><input type="hidden" name="chave" value="${h(chave)}"><p>Apaga a ficha, as anotações e a proposta. Não dá para desfazer. Os e-mails trocados continuam no Gmail.</p><button class="risco" name="acao" value="apagar">Apagar de vez</button></form></details></main>`);
};

const telaProposta = (chave: string, f: Ficha, quem: string) => {
  const faltam = Object.entries(camposProposta).filter(([k]) => !f.proposta?.[k as CampoProposta]).map(([, r]) => r);
  return pagina(`IndMeth, proposta ${f.empresa || f.nome}`, `${barra(quem)}<div class="tela topo"><p><a href="${link('ficha', chave)}">Voltar à ficha</a></p>${faltam.length ? `<p class="alerta">Falta preencher: ${h(faltam.join('; '))}.</p>` : '<p>Tudo preenchido. Confira, salve em PDF e anexe ao e-mail.</p>'}<div class="acoes"><button id="pdf" type="button">Salvar em PDF</button></div></div>${folha(f, h, dia)}`,
    `.topo{max-width:820px;margin:20px auto 0;padding:0 16px}${estiloProposta}`, "document.getElementById('pdf').addEventListener('click',()=>print())");
};

const receberForm = async (pedido: Request, env: Ambiente) => {
  if (pedido.headers.get('Origin') !== new URL(pedido.url).origin) return erro(403, 'Pedido recusado.');
  const texto = await pedido.text();
  if (texto.length > 200_000) return erro(413, 'Texto grande demais.');
  const d = new URLSearchParams(texto);
  const v = (k: string, max = 300) => (d.get(k) ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max);
  const grupo = <T extends string>(nomes: Record<T, string>, letra: string) => Object.fromEntries(Object.keys(nomes).map((k) => [k, v(`${letra}_${k}`, 4000)]).filter(([, x]) => x)) as Partial<Record<T, string>>;
  const acao = v('acao');
  const ir = (para: string) => new Response(null, { status: 303, headers: { Location: para, 'Cache-Control': 'no-store' } });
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
    return ir('/painel');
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

export const painel = async (pedido: Request, env: Ambiente) => {
  const quem = await quemEntrou(pedido, env);
  if (!quem) return erro(403, 'Área interna. Entre por indmeth.com.br/painel com o acesso autorizado.');
  if (pedido.method === 'POST') return receberForm(pedido, env);
  if (pedido.method !== 'GET' && pedido.method !== 'HEAD') return erro(405, 'Método não aceito.');
  const busca = new URL(pedido.url).searchParams;
  const chave = busca.get('ficha') ?? busca.get('proposta');
  if (chave === null) return telaLista(env, quem);
  if (!chaveCerta(chave)) return erro(400, 'Contato inválido.');
  const f = await env.CONTATOS.get<Ficha>(chave, 'json');
  if (!f) return erro(404, 'Contato não encontrado.');
  return busca.has('proposta') ? telaProposta(chave, f, quem) : telaFicha(chave, f, quem);
};
