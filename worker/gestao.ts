// Programação da IA, histórico e ajustes.
import { dados, hoje, maisDias, type Programa } from './banco.ts';
import type { Ambiente } from './contato.ts';
import { temBanco } from './fotos.ts';
import { capaPadrao, estilosArte, lerFontes, modelos, sitesPadrao, tipos } from './ia.ts';
import { escolherPagina, lerLigacao, linkedinPronto } from './linkedin.ts';
import { formaPrazos, lerPrazos } from './servicos.ts';
import { campo, dia, erro, escolha, h, icone, ir, limpo, pagina, topo, vazio, type Quem } from './tela.ts';

const semana = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const programa = async (_b: URLSearchParams, forma: URLSearchParams | null, env: Ambiente, quem: Quem) => {
  const d = dados(env);
  if (forma) {
    const fontes = limpo(forma, 'fontes', 3000).split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 20);
    const sites = limpo(forma, 'sites', 2000).split(/[\s,;]+/).map((x) => x.replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase()).filter((x) => /^[a-z0-9.-]+\.[a-z]{2,}$/.test(x)).slice(0, 25);
    for (const f of fontes) { try { if (new URL(f).protocol !== 'https:') throw 0; } catch { return erro(400, `Endereço de fonte inválido: ${f}`); } }
    const p: Programa = { ligada: forma.has('ligada'), antes: Math.min(6, Math.max(0, Number(limpo(forma, 'antes')) || 0)), dias: semana.map((_, i) => ({ tipo: limpo(forma, `tipo${i}`) in tipos ? limpo(forma, `tipo${i}`) : '', tema: limpo(forma, `tema${i}`, 300), hora: /^\d\d:\d\d$/.test(limpo(forma, `hora${i}`)) ? limpo(forma, `hora${i}`) : '09:00' })) };
    if (p.dias.some((x) => x.tipo === 'livre' && !x.tema)) return erro(400, 'No tema livre, escreva a orientação do dia.');
    const antes = await d.programa();
    await d.gravarAjuste('programa', JSON.stringify(p));
    await d.gravarAjuste('fontes', fontes.length ? JSON.stringify(fontes) : '');
    await d.gravarAjuste('modelo', limpo(forma, 'modelo') in modelos ? limpo(forma, 'modelo') : '');
    await d.gravarAjuste('sites', sites.length ? JSON.stringify(sites) : '');
    await d.gravarAjuste('orientacao', limpo(forma, 'orientacao', 1500));
    await d.gravarAjuste('estilo', limpo(forma, 'estilo') in estilosArte ? limpo(forma, 'estilo') : '');
    await d.anotar(quem.email, 'ajuste', '', antes.ligada === p.ligada ? 'Programação atualizada' : p.ligada ? 'Programação ligada' : 'Programação desligada');
    await d.agendar();
    return ir('/portal/programa');
  }
  const [p, fontes, modelo, sites, orientacao, estilo] = await Promise.all([d.programa(), ...['fontes', 'modelo', 'sites', 'orientacao', 'estilo'].map((k) => d.ajuste(k))]);
  const ordem = [1, 2, 3, 4, 5, 6, 0];
  return pagina({ titulo: 'Agente de conteúdo', quem, aqui: '/programa', corpo: `${topo('Agente de conteúdo', '', 'A IA prepara os rascunhos nos dias escolhidos. Você revisa, aprova e só então eles saem.')}
${env.ANTHROPIC_API_KEY ? '' : `<p class="faixa">${icone('alerta')}<span>Falta a chave da IA. <a href="/portal/ajustes">Ver em Ajustes</a></span></p>`}
<form method="post" action="/portal/programa"><section class="cartao"><h2>Como o agente trabalha</h2><div class="grade">${escolha('modelo', 'Modelo que escreve', modelos, modelo || 'claude-opus-5-6')}${escolha('estilo', 'Capa dos rascunhos', estilosArte, estilo || capaPadrao(env))}${escolha('antes', 'Preparar com antecedência de', { 0: 'No próprio dia', 1: '1 dia', 2: '2 dias', 3: '3 dias', 5: '5 dias' }, String(p.antes))}</div>${campo('orientacao', 'Orientação fixa para todos os textos', orientacao, 'longo', 'rows="3" placeholder="Opcional. Ex.: fale mais com donos de indústrias de médio porte"')}<p class="nota">Banco de imagens em uso: ${temBanco(env)}.</p></section>
<section class="cartao"><label class="chave grande"><input type="checkbox" name="ligada" value="1"${p.ligada ? ' checked' : ''}><span>Gerar rascunhos automaticamente<small>Cada rascunho pronto avisa em contato@indmeth.com.br.</small></span></label>
<div class="semana">${ordem.map((i) => `<fieldset><legend>${semana[i]}</legend>${escolha(`tipo${i}`, 'Assunto', { '': 'Não gerar', ...tipos }, p.dias[i].tipo)}${campo(`tema${i}`, 'Orientação', p.dias[i].tema, 'text', 'placeholder="Opcional"')}${campo(`hora${i}`, 'Hora de sair', p.dias[i].hora, 'time')}</fieldset>`).join('')}</div></section>
<section class="cartao"><h2>Onde ele se inspira</h2><p class="nota">Nas notícias, ele escolhe uma destas fontes, lê o artigo e cita a origem. No tema livre, pesquisa na internet começando pelos sites abaixo. Para voltar à lista original, apague o campo e salve.</p>${campo('fontes', 'Fontes de notícia (RSS), uma por linha', lerFontes(fontes).join('\n'), 'longo', 'rows="6"')}${campo('sites', 'Sites para a pesquisa', (sites ? (JSON.parse(sites) as string[]) : sitesPadrao).join('\n'), 'longo', 'rows="5"')}</section>
<div class="rodape"><button>Salvar</button></div></form>` });
};

const assuntos = { servico: 'Serviços', cliente: 'Clientes', orcamento: 'Orçamentos', agenda: 'Agenda', publicacao: 'Publicações', assinante: 'Assinantes', usuario: 'Usuários', ajuste: 'Ajustes' } as const;
const periodos = { 1: 'Hoje', 7: '7 dias', 30: '30 dias', 0: 'Desde o começo' } as const;
const PAGINA = 100;
export const logs = async (busca: URLSearchParams, _f: URLSearchParams | null, env: Ambiente, quem: Quem) => {
  const v = (k: string) => (busca.get(k) ?? '').trim().slice(0, 120), d = dados(env), pessoas = await d.usuarios();
  const grupo = ['acesso', 'atividade'].includes(v('grupo')) ? v('grupo') : '', tipo = grupo !== 'acesso' && v('tipo') in assuntos ? v('tipo') : '', dono = pessoas.some((u) => u.email === v('quem')) ? v('quem') : '', dias = v('dias') in periodos ? v('dias') : '30', q = v('q'), pag = Math.max(1, Math.min(9999, Math.floor(Number(v('p'))) || 1));
  const de = dias === '0' ? 0 : Date.parse(`${maisDias(hoje(), 1 - Number(dias))}T03:00:00Z`);
  const { total, linhas: l } = await d.logs({ grupo, tipo, quem: dono, de, ate: Date.now() + 60_000, q }, PAGINA, (pag - 1) * PAGINA), folhas = Math.max(1, Math.ceil(total / PAGINA));
  const u = (m: Record<string, string>) => { const x = new URLSearchParams(Object.entries({ grupo, tipo, quem: dono, dias, q, ...m }).filter(([k, y]) => y && !(k === 'dias' && y === '30'))); return h(`/portal/logs${x.size ? `?${x}` : ''}`); };
  const para = (x: (typeof l)[number]) => (!x.ref ? '' : x.tipo === 'cliente' ? `/portal/clientes?ficha=${encodeURIComponent(x.ref)}` : { orcamento: `/portal/orcamentos?id=${x.ref}`, servico: `/portal/servicos?id=${x.ref}`, agenda: `/portal/agenda?id=${x.ref}`, usuario: `/portal/usuarios?id=${x.ref}`, acesso: `/portal/usuarios?id=${x.ref}`, publicacao: `/portal/publicacoes?id=${x.ref}` }[x.tipo] ?? '');
  const porDia = new Map<string, typeof l>();
  for (const x of l) { const k = new Date(x.quando - 3 * 3_600_000).toISOString().slice(0, 10); porDia.set(k, [...(porDia.get(k) ?? []), x]); }
  const aba = (k: string, n: string) => `<a href="${u({ grupo: k, tipo: '' })}"${k === grupo ? ' aria-current="page"' : ''}>${n}</a>`;
  return pagina({ titulo: 'Logs', quem, aqui: '/logs', corpo: `${topo('Logs', `<nav class="troca">${aba('', 'Tudo')}${aba('acesso', 'Acessos')}${aba('atividade', 'Atividades')}</nav>`, 'Quem entrou no portal e o que foi feito, por quem e quando.')}
${grupo === 'acesso' ? '' : `<nav class="chips"><a href="${u({ tipo: '' })}"${tipo ? '' : ' aria-current="true"'}>Todas as áreas</a>${Object.entries(assuntos).map(([k, n]) => `<a href="${u({ tipo: k })}"${k === tipo ? ' aria-current="true"' : ''}>${n}</a>`).join('')}</nav>`}
<form class="cartao filtros" method="get" action="/portal/logs">${grupo ? `<input type="hidden" name="grupo" value="${grupo}">` : ''}${tipo ? `<input type="hidden" name="tipo" value="${tipo}">` : ''}<div class="grade">${campo('q', 'Buscar', q, 'search')}${escolha('quem', 'Pessoa', { '': 'Todas', ...Object.fromEntries(pessoas.map((x) => [x.email, x.nome || x.email])) }, dono)}${escolha('dias', 'Período', periodos as unknown as Record<string, string>, dias)}</div><button class="claro">Filtrar</button></form>
<p>${total.toLocaleString('pt-BR')} ${total === 1 ? 'registro' : 'registros'}</p>
${[...porDia].map(([k, xs]) => `<section class="cartao"><h2>${h(dia(k))}</h2><ul class="lista">${xs.map((x) => { const y = para(x), c = `<time>${new Date(x.quando).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' })}</time><span class="txt"><b>${h(x.texto)}</b>${x.detalhe ? `<small class="detalhe">${h(x.detalhe)}</small>` : ''}<small>${h([x.tipo === 'acesso' ? 'Acesso' : assuntos[x.tipo as keyof typeof assuntos], x.quem].filter(Boolean).join(' · '))}</small></span>`; return `<li>${y ? `<a data-janela href="${h(y)}">${c}</a>` : `<div class="linha">${c}</div>`}</li>`; }).join('')}</ul></section>`).join('') || `<section class="cartao">${vazio('Nada com estes filtros.')}</section>`}
${folhas > 1 ? `<nav class="acoes">${pag > 1 ? `<a class="botao claro" href="${u({ p: String(pag - 1) })}">Mais recentes</a>` : ''}<span class="nota">Página ${pag} de ${folhas}</span>${pag < folhas ? `<a class="botao claro" href="${u({ p: String(pag + 1) })}">Mais antigos</a>` : ''}</nav>` : ''}` });
};

const avisos: Record<string, [string, string]> = { ligado: ['bom', 'LinkedIn conectado.'], recusado: ['ruim', 'O acesso não foi liberado no LinkedIn.'], vencido: ['ruim', 'O pedido venceu. Conecte de novo.'], sempagina: ['ruim', 'Esta conta do LinkedIn não administra nenhuma página.'], falhou: ['ruim', 'O LinkedIn não completou a ligação. Confira se o acesso Community Management foi aprovado.'] };
type Onde = Awaited<ReturnType<ReturnType<Ambiente['DADOS']['get']>['situacao']>>;
const telaBanco = (o: Onde) => {
  const n = (x: number) => `${x.toLocaleString('pt-BR')} registros`, forma = (corpo: string) => `<form method="post" action="/portal/ajustes" class="acoes">${corpo}</form>`;
  const servidor = !o.ligado ? 'Ainda não configurado. O passo a passo está em docs/SERVIDOR.md.' : typeof o.servidor === 'number' ? `Respondendo, ${n(o.servidor)}` : h(o.servidor);
  const linha = (nome: string, luz: boolean, texto: string) => `<li><span class="luz${luz ? ' acesa' : ''}"></span><span class="txt"><b>${nome}</b><small>${texto}</small></span></li>`;
  return `<section class="cartao"><h2>Banco de dados</h2><ul class="estado">${linha('Servidor próprio', o.lugar === 'servidor', `${servidor}${o.lugar === 'servidor' ? '. Em uso' : ''}`)}${linha('Cloudflare', o.lugar === 'nuvem', `${n(o.nuvem)}${o.lugar === 'nuvem' ? '. Em uso' : ', cópia do dia da mudança'}`)}</ul>${o.lugar === 'nuvem' && typeof o.servidor === 'number' ? forma('<input type="hidden" name="para" value="servidor"><button name="acao" value="mudar" data-confirma="Copiar tudo para o servidor próprio e passar a usar o banco de lá? O portal espera enquanto copia. Se algo falhar, nada muda.">Mudar para o servidor</button>') : ''}${o.lugar === 'servidor' ? forma(`${typeof o.servidor === 'number' ? '<input type="hidden" name="para" value="nuvem"><button class="claro" name="acao" value="mudar" data-confirma="Copiar tudo de volta para a Cloudflare e passar a usar o banco de lá?">Voltar para a Cloudflare</button>' : ''}${o.nuvem ? '<button class="risco leve" name="acao" value="esquecer-copia" data-confirma="Apagar da Cloudflare a cópia feita no dia da mudança? Os dados em uso, no servidor, não mudam.">Apagar a cópia antiga</button>' : ''}`) : ''}</section>`;
};
export const ajustes = async (busca: URLSearchParams, forma: URLSearchParams | null, env: Ambiente, quem: Quem) => {
  const d = dados(env);
  if (forma) {
    const acao = limpo(forma, 'acao');
    if (acao === 'desligar') { await d.gravarAjuste('linkedin', ''); await d.anotar(quem.email, 'ajuste', '', 'LinkedIn desconectado'); return ir('/portal/ajustes'); }
    if (acao === 'pagina') { if (!(await escolherPagina(env, limpo(forma, 'pagina', 30)))) return erro(400, 'Página não encontrada.'); await d.anotar(quem.email, 'ajuste', '', 'Página do LinkedIn trocada'); return ir('/portal/ajustes'); }
    if (acao === 'prazos') {
      const r = lerPrazos(forma);
      if (typeof r === 'string') return erro(400, r);
      await d.gravarAjuste('regras', JSON.stringify(r)); await d.anotar(quem.email, 'ajuste', '', 'Cores e prazos dos serviços alterados', Object.entries(r.fases).map(([k, x]) => `${k}: ${x.prazo} dias, amarelo com ${x.amarelo}, vermelho com ${x.vermelho}`).join('\n'));
      return ir('/portal/ajustes');
    }
    if (acao === 'mudar' || acao === 'esquecer-copia') {
      const casa = env.DADOS.get(env.DADOS.idFromName('indmeth'), { locationHint: 'sam' });
      try { if (acao === 'mudar') await casa.mudar(limpo(forma, 'para') === 'nuvem' ? 'nuvem' : 'servidor'); else await casa.apagarCopia(); } catch (e) { return erro(503, `Nada mudou. ${String((e as Error).message).slice(0, 180)}`); }
      await d.anotar(quem.email, 'ajuste', '', acao === 'mudar' ? 'Dados do portal mudaram de lugar' : 'Cópia antiga da Cloudflare apagada');
      return ir('/portal/ajustes');
    }
    return erro(400, 'Ação inválida.');
  }
  const onde = await env.DADOS.get(env.DADOS.idFromName('indmeth'), { locationHint: 'sam' }).situacao();
  const l = await lerLigacao(env, d), aviso = avisos[busca.get('linkedin') ?? ''];
  const item = (nome: string, ok: boolean, texto: string, extra = '') => `<li><span class="luz${ok ? ' acesa' : ''}"></span><span class="txt"><b>${nome}</b><small>${texto}</small></span>${extra}</li>`;
  const segredo = (n: string) => `Falta ${n} nos segredos da Cloudflare.`;
  return pagina({ titulo: 'Ajustes', quem, aqui: '/ajustes', corpo: `${topo('Ajustes')}${aviso ? `<p class="alerta ${aviso[0]}">${aviso[1]}</p>` : ''}
<section class="cartao"><h2>LinkedIn</h2>${l ? `<p>Conectado${l.pagina.nome ? ` à página <b>${h(l.pagina.nome)}</b>` : ''}. O acesso vale até ${h(dia(new Date(l.renovaAte ?? l.vence).toISOString().slice(0, 10)))}${l.renova ? ' e se renova sozinho até lá' : ''}.</p>${l.paginas.length > 1 || !l.pagina.id ? `<form method="post" action="/portal/ajustes">${escolha('pagina', 'Página que recebe as publicações', { ...(l.pagina.id ? {} : { '': 'Escolha' }), ...Object.fromEntries(l.paginas.map((p) => [p.id, p.nome])) }, l.pagina.id)}<button name="acao" value="pagina">Usar esta página</button></form>` : ''}<form method="post" action="/portal/ajustes" class="acoes"><a class="botao claro" href="/portal/linkedin/conectar">Renovar o acesso</a><button class="risco leve" name="acao" value="desligar" data-confirma="Desconectar o LinkedIn? As publicações aprovadas deixam de sair sozinhas.">Desconectar</button></form>` : linkedinPronto(env) ? `<p>Entre com a conta que administra a página da IndMeth e autorize.</p><a class="botao" href="/portal/linkedin/conectar">Conectar o LinkedIn</a>` : '<p>Você publica pela tela da publicação: ela guarda a arte, copia o texto e abre a página da IndMeth já no formulário de publicação.</p>'}</section>
<section class="cartao"><h2>Integrações</h2><ul class="estado">${item('Textos com IA', !!env.ANTHROPIC_API_KEY, env.ANTHROPIC_API_KEY ? 'Claude, da Anthropic' : segredo('ANTHROPIC_API_KEY'))}${item('Banco de imagens', true, `${temBanco(env)}${temBanco(env) === 'Openverse' ? ', sem chave. Para fotos melhores, guarde na Cloudflare UNSPLASH_ACCESS_KEY, com a Access Key do Unsplash, ou PIXABAY_API_KEY' : ''}`)}${item('Imagens com IA', !!env.AI, env.AI ? 'FLUX.2, na Cloudflare. A cota gratuita dá cerca de 6 imagens de alta qualidade por dia' : 'Desligadas')}${item('E-mails', !!env.RESEND_API_KEY, env.RESEND_API_KEY ? 'Resend, até 100 por dia' : segredo('RESEND_API_KEY'))}${item('Antirrobô do formulário', !!env.TURNSTILE_SECRET, env.TURNSTILE_SECRET ? 'Turnstile, da Cloudflare' : segredo('TURNSTILE_SECRET'))}</ul></section>
<section class="cartao"><h2>Cores e prazos dos serviços</h2><p>Cada fase tem o seu prazo. Perto do limite, o cartão muda de cor e o líder recebe um aviso.</p>${formaPrazos(await d.regras())}</section>
${telaBanco(onde)}
<section class="cartao"><h2>Quem entra no portal</h2><p>Convites, níveis e bloqueio ficam em <a href="/portal/usuarios">Usuários</a>.</p></section>
<section class="cartao so-cel"><form method="post" action="/portal/sair" data-solto><button class="claro">${icone('sair')}Sair do portal</button></form></section>` });
};
