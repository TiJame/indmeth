// Programação da IA, histórico e ajustes.
import { dados, type Programa } from './banco.ts';
import type { Ambiente } from './contato.ts';
import { temBanco } from './fotos.ts';
import { capaPadrao, estilosArte, lerFontes, modelos, sitesPadrao, tipos } from './ia.ts';
import { escolherPagina, lerLigacao, linkedinPronto } from './linkedin.ts';
import { formaPrazos, lerPrazos, regras } from './servicos.ts';
import { campo, dia, erro, escolha, h, icone, ir, limpo, linhaTempo, pagina, topo, type Quem } from './tela.ts';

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

const assuntos = { '': 'Tudo', usuario: 'Usuários', cliente: 'Clientes', orcamento: 'Orçamentos', publicacao: 'Publicações', assinante: 'Assinantes', ajuste: 'Ajustes' } as const;
export const historico = async (busca: URLSearchParams, _f: URLSearchParams | null, env: Ambiente, quem: Quem) => {
  const t = (busca.get('tipo') ?? '') in assuntos ? busca.get('tipo') ?? '' : '';
  const l = await dados(env).historico('', t, 200);
  const para = (x: (typeof l)[number]) => (!x.ref ? '' : x.tipo === 'cliente' ? `/portal/clientes?ficha=${encodeURIComponent(x.ref)}` : x.tipo === 'orcamento' ? `/portal/orcamentos?id=${x.ref}` : x.tipo === 'usuario' ? `/portal/usuarios?id=${x.ref}` : x.tipo === 'publicacao' ? `/portal/publicacoes?id=${x.ref}` : '');
  const dias = new Map<string, typeof l>();
  for (const x of l) { const k = new Date(x.quando - 3 * 3_600_000).toISOString().slice(0, 10); dias.set(k, [...(dias.get(k) ?? []), x]); }
  return pagina({ titulo: 'Histórico', quem, aqui: '/historico', corpo: `${topo('Histórico', '', 'O que foi feito no portal, por quem e quando.')}<nav class="chips">${Object.entries(assuntos).map(([k, n]) => `<a href="/portal/historico${k ? `?tipo=${k}` : ''}"${k === t ? ' aria-current="true"' : ''}>${n}</a>`).join('')}</nav>
${[...dias].map(([d, xs]) => `<section class="cartao"><h2>${h(dia(d))}</h2><ul class="lista">${xs.map((x) => { const u = para(x), c = `<time>${new Date(x.quando).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' })}</time><span class="txt"><b>${h(x.texto)}</b><small>${h(assuntos[x.tipo as keyof typeof assuntos] ?? '')} · ${h(x.quem)}</small></span>`; return `<li>${u ? `<a data-janela href="${h(u)}">${c}</a>` : `<div class="linha">${c}</div>`}</li>`; }).join('')}</ul></section>`).join('') || `<section class="cartao">${linhaTempo([])}</section>`}` });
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
    if (acao === 'pagina') return (await escolherPagina(env, limpo(forma, 'pagina', 30))) ? ir('/portal/ajustes') : erro(400, 'Página não encontrada.');
    if (acao === 'prazos') {
      const r = lerPrazos(forma);
      if (!r) return erro(400, 'O número de dias de Atenção precisa ser maior que o de Urgente.');
      await d.gravarAjuste('prazos', JSON.stringify(r)); await d.anotar(quem.email, 'ajuste', '', `Prazos: atenção com ${r.atencao} dias, urgente com ${r.urgente}`);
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
<section class="cartao"><h2>Cores e prazos dos serviços</h2><p>Valem no quadro de Serviços, no Início e na ficha do cliente.</p>${formaPrazos(await regras(env))}</section>
${telaBanco(onde)}
<section class="cartao"><h2>Quem entra no portal</h2><p>Convites, níveis e bloqueio ficam em <a href="/portal/usuarios">Usuários</a>.</p></section>
<section class="cartao so-cel"><form method="post" action="/portal/sair" data-solto><button class="claro">${icone('sair')}Sair do portal</button></form></section>` });
};
