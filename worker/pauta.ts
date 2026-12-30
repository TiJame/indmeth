// Publicações no portal: calendário, texto, arte, aprovação, LinkedIn, site e newsletter.
import { CAPA_EN, FUNDO, agora, dados, type Dados, type Post } from './banco.ts';
import type { Ambiente } from './contato.ts';
import { acharFoto } from './fotos.ts';
import { capaPadrao, desenhos, estilosArte, modelos, moldes, motores, pintar, tipos, visuais, type Arte } from './ia.ts';
import { lerLigacao } from './linkedin.ts';
import { lerImagem, linkLinkedin } from './publicacoes.ts';
import { marcaViva, abas, calendario, campo, dia, diaCerto, doDia, ehId, erro, escolha, h, hoje, icone, ir, limpo, linhaTempo, mesCerto, pagina, semNivel, topo, vazio, type Quem, maisAcoes } from './tela.ts';

export const estados = { gerando: 'Escrevendo', falhou: 'Não gerada', rascunho: 'Para revisar', aprovada: 'Pronta para publicar', fila: 'Publicando', publicando: 'Publicando', publicada: 'Publicada' } as const;
const cor: Record<string, string> = { gerando: '', falhou: 'ruim', rascunho: 'aviso', aprovada: 'calmo', fila: 'calmo', publicando: 'calmo', publicada: 'bom' };
const seloDe = (p: Post) => `<span class="selo ${p.estado === 'aprovada' && p.erro ? 'ruim' : cor[p.estado] ?? ''}">${p.estado === 'aprovada' && p.erro ? 'Não saiu' : estados[p.estado]}</span>`;
const horaCerta = (t: string) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(t) ? t : '09:00');
const curta = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;
export const linhaPost = (p: Post) => `<li><a data-janela href="/portal/publicacoes?id=${p.id}">${p.imagem ? `<img class="mini" src="/api/imagem/${p.imagem}" alt="" loading="lazy">` : `<span class="mini">${icone('publicacoes')}</span>`}<span class="txt"><b>${h(p.titulo_pt)}</b><small>${h(dia(p.data, 'pt', 'medium'))}${p.hora ? `, ${p.hora}` : ''}${p.tipo in tipos ? ` · ${tipos[p.tipo as keyof typeof tipos]}` : ''}</small></span>${seloDe(p)}</a></li>`;
/** As três etapas de toda publicação, na ordem. */
const etapas = { rever: 'Revisar', pronta: 'Publicar', feita: 'No ar' } as const;
const etapa = (p: Post): keyof typeof etapas => (p.estado === 'publicada' ? 'feita' : ['aprovada', 'fila', 'publicando'].includes(p.estado) ? 'pronta' : 'rever');
const passos = (p: Post) => { const ks = Object.keys(etapas) as (keyof typeof etapas)[], n = ks.indexOf(etapa(p)); return `<ol class="passos-pub">${ks.map((k, i) => `<li class="${i < n || k === 'feita' && n === 2 ? 'ok' : i === n ? 'agora' : ''}"${i === n ? ' aria-current="step"' : ''}><i>${i < n || n === 2 ? icone('certo') : i + 1}</i>${etapas[k]}</li>`).join('')}</ol>`; };
const cartaoPost = (p: Post) => `<li data-tipo="${etapa(p)}"><a class="post" data-janela href="/portal/publicacoes?id=${p.id}">${p.imagem ? `<img class="mini" src="/api/imagem/${p.imagem}" alt="" loading="lazy">` : `<span class="mini">${icone('publicacoes')}</span>`}<span class="txt"><b>${h(p.titulo_pt)}</b><small>${[p.hora, p.tipo in tipos ? tipos[p.tipo as keyof typeof tipos] : 'Escrita à mão'].filter(Boolean).map(h).join(' · ')}</small>${seloDe(p)}</span><span class="vai">${{ rever: p.estado === 'gerando' ? 'Ver' : 'Revisar', pronta: 'Publicar', feita: 'Ver' }[etapa(p)]}</span></a></li>`;
const noDia = (p: Post) => `<a class="cal-item c-${p.erro && p.estado === 'aprovada' ? 'falhou' : p.estado}" data-tipo="${etapa(p)}" data-janela data-arrasta="${p.id}"${p.estado === 'publicada' ? '' : ' draggable="true"'} href="/portal/publicacoes?id=${p.id}" title="${h(p.titulo_pt)}">${p.imagem ? `<img src="/api/imagem/${p.imagem}" alt="" loading="lazy">` : ''}<span>${p.hora ? `<time>${p.hora}</time>` : ''}${h(p.titulo_pt)}</span></a>`;

const telaLista = async (busca: URLSearchParams, env: Ambiente, quem: Quem) => {
  const d = dados(env), [todas, programa] = await Promise.all([d.publicacoes(false, 500), d.programa()]);
  const ver = busca.get('ver') === 'lista' ? 'lista' : 'calendario', mes = mesCerto(busca.get('mes'));
  const em = (...e: string[]) => todas.filter((p) => e.includes(p.estado));
  const dias = new Map<string, string[]>();
  for (const p of [...todas].sort((a, b) => a.hora.localeCompare(b.hora))) dias.set(p.data, [...(dias.get(p.data) ?? []), noDia(p)]);
  const grupos: [string, string, Post[]][] = [['rever', 'Revisar', em('rascunho', 'falhou', 'gerando')], ['aprovada', 'Publicar', em('aprovada', 'fila', 'publicando')], ['publicada', 'No ar', em('publicada')]];
  const grupo = (p: Post) => grupos.find(([, , l]) => l.includes(p))?.[0];
  const linhas = new Map<string, string[]>();
  for (const p of [...todas].sort((a, b) => a.hora.localeCompare(b.hora))) linhas.set(p.data, [...(linhas.get(p.data) ?? []), cartaoPost(p)]);
  const sel = diaCerto(busca.get('dia'), mes, linhas), conta = (k: string) => todas.filter((p) => etapa(p) === k).length;
  // O que fazer agora: um de cada vez, do mais antigo para o mais novo.
  const fila = (l: Post[]) => [...l].sort((a, b) => `${a.data}${a.hora}`.localeCompare(`${b.data}${b.hora}`)), rever = fila(em('rascunho', 'falhou')), publicar = quem.nivel > 1 ? fila(em('aprovada')).filter((p) => p.data <= hoje()) : [];
  const chama = (l: Post[], um: string, tipo: string) => (l.length ? `<a class="chama ${tipo}" data-janela href="/portal/publicacoes?id=${l[0].id}"><span class="txt"><b>${um}${l.length > 1 ? ` (${l.length})` : ''}</b><small>${h(l[0].titulo_pt)}</small></span>${icone('seta')}</a>` : '');
  return pagina({ titulo: 'Publicações', quem, aqui: '/publicacoes', corpo: `${topo('Publicações', `<nav class="troca"><a href="/portal/publicacoes"${ver === 'calendario' ? ' aria-current="true"' : ''}>Calendário</a><a href="/portal/publicacoes?ver=lista"${ver === 'lista' ? ' aria-current="true"' : ''}>Lista</a></nav><a class="botao" data-janela href="/portal/publicacoes?nova">${icone('ia')}Nova publicação</a>`, quem.nivel > 1 ? `<a href="/portal/programa">Agente de conteúdo ${programa.ligada ? 'ligado' : 'desligado'}</a>` : '')}
${ver === 'calendario' ? `${rever.length || publicar.length ? `<div class="chamas">${chama(publicar, 'Publicar no LinkedIn', 'c-aprovada')}${chama(rever, 'Revisar e aprovar', 'c-rascunho')}</div>` : ''}<div class="legenda">${([['rever', 'c-rascunho'], ['pronta', 'c-aprovada'], ['feita', 'c-publicada']] as const).map(([k, c]) => `<button type="button" aria-pressed="true" data-liga="${k}"><i class="ponto ${c}"></i>${etapas[k]} ${conta(k)}</button>`).join('')}</div>
<div class="lado-a-lado"><section class="cartao sem-margem" data-quadro="/portal/publicacoes" data-campo="data">${calendario(mes, dias, (m) => `/portal/publicacoes?mes=${m}`, sel)}</section>${doDia(sel, linhas, '/portal/publicacoes?nova&data=', 'Criar', 'Nenhuma publicação neste dia.')}</div>`
    : todas.length ? `<div class="linha-filtros"><div class="chips" data-chips="tbody tr"><button type="button" aria-pressed="true" data-chip="">Todas ${todas.length}</button>${grupos.filter(([, , l]) => l.length).map(([k, n, l]) => `<button type="button" aria-pressed="false" data-chip="${k}">${n} ${l.length}</button>`).join('')}</div><label class="filtro">${icone('buscar')}<input type="search" data-filtra="tbody tr" placeholder="Filtrar" aria-label="Filtrar publicações"></label></div>
<section class="cartao sem-margem"><table class="tabela"><thead><tr><th>Publicação</th><th>Tipo</th><th>Data</th><th>Situação</th><th>Onde está</th></tr></thead><tbody>${todas.map((p) => `<tr data-grupo="${grupo(p)}" data-texto="${h([p.titulo_pt, p.titulo_en, p.texto_pt.slice(0, 300)].join(' ').toLowerCase())}"><td class="dupla">${p.imagem ? `<img class="mini" src="/api/imagem/${p.imagem}" alt="" loading="lazy">` : `<span class="mini">${icone('publicacoes')}</span>`}<a data-janela href="/portal/publicacoes?id=${p.id}">${h(p.titulo_pt)}</a></td><td data-r="Tipo">${h(tipos[p.tipo as keyof typeof tipos] ?? 'Escrita à mão')}</td><td data-r="Data">${h(dia(p.data, 'pt', 'medium'))}${p.hora ? `, ${p.hora}` : ''}</td><td data-r="Situação">${seloDe(p)}</td><td data-r="Onde está">${[p.link && 'LinkedIn', p.no_ar && 'Site', p.enviada && 'Newsletter'].filter(Boolean).join(', ') || '-'}</td></tr>`).join('')}</tbody></table></section>` : vazio('Nenhuma publicação ainda.')}` });
};

const telaNova = async (env: Ambiente, quem: Quem, data: string) => {
  const [modelo, estilo] = await Promise.all([dados(env).ajuste('modelo'), dados(env).ajuste('estilo')]);
  const d = /^\d{4}-\d\d-\d\d$/.test(data) ? data : hoje();
  const quando = `<div class="grade">${campo('data', 'Data', d, 'date', 'required')}${campo('hora', 'Hora', '09:00', 'time')}</div>`;
  return pagina({ titulo: 'Nova publicação', quem, aqui: '/publicacoes', corpo: `${topo('Nova publicação', '', h(dia(d)))}${abas([
    ['ia', 'Escrever com a IA', `<form method="post" action="/portal/publicacoes"><section class="cartao"><fieldset class="opcoes"><legend>Sobre o que</legend>${Object.entries(tipos).map(([k, n], i) => `<label><input type="radio" name="tipo" value="${k}"${i ? '' : ' checked'}><span>${n}</span></label>`).join('')}</fieldset>${campo('pedido', 'Orientação para o texto', '', 'longo', 'placeholder="Opcional. Ex.: fale de quem espera assinatura para comprar"')}<div class="grade">${escolha('modelo', 'Modelo que escreve', modelos, modelo || 'claude-opus-5-6')}${escolha('estilo', 'Imagem da capa', estilosArte, estilo || capaPadrao(env))}</div>${quando}</section><div class="rodape"><button name="acao" value="gerar">${icone('ia')}Escrever</button><p class="nota">Texto em português e inglês, capa e páginas. Você revisa antes de publicar.</p></div></form>`],
    ['mao', 'Escrever eu mesmo', `<form method="post" action="/portal/publicacoes"><section class="cartao">${campo('titulo_pt', 'Título no site', '', 'text', 'required')}${campo('texto_pt', 'Texto', '', 'longo', 'required rows="9"')}${quando}</section><div class="rodape"><button name="acao" value="salvar">Continuar</button></div></form>`],
  ])}` });
};

const telaEspera = (p: Post, quem: Quem) => pagina({ titulo: 'Publicação', quem, aqui: '/publicacoes', corpo: `${topo(p.estado === 'gerando' ? (p.texto_pt ? 'Refazendo o texto' : 'Escrevendo a publicação') : 'Publicando no LinkedIn', '', h(dia(p.data)))}<div class="espera" data-espera="/portal/publicacoes?id=${p.id}">${marcaViva}<p>${p.estado === 'gerando' ? 'Costuma levar menos de dois minutos. Pode fechar: o rascunho aparece no calendário.' : 'Enviando as imagens e o texto. Pode fechar: o resultado fica no histórico.'}</p></div>` });

const telaEditar = async (env: Ambiente, quem: Quem, p: Post) => {
  const d = dados(env);
  const [foram, lista, passado, ligado, artes, padrao] = await Promise.all([p.enviar || p.enviada ? d.enviados(p.id) : 0, p.no_ar && !p.enviada && !p.enviar ? d.assinantes() : [], d.historico(p.id), lerLigacao(env, d), d.artes(p.id), d.ajuste('modelo')]);
  const ativos = lista.filter((a) => a.estado === 'ativo').length, saiu = p.estado === 'publicada', pode = !!ligado?.pagina.id;
  const arte = JSON.parse(p.arte) as Arte, paginas = JSON.parse(p.slides) as { titulo: string; texto: string }[], fontes = JSON.parse(p.fontes) as { titulo: string; link: string }[];
  const de = (o: number) => artes.find((a) => a.ordem === o)?.imagem ?? '';
  const seguro = (v: unknown) => h(JSON.stringify(v));
  const texto = `<section class="cartao">${campo('titulo_pt', 'Título no site', p.titulo_pt, 'text', 'required')}<label>Texto<textarea name="texto_pt" maxlength="2950" required rows="12">${h(p.texto_pt)}</textarea></label>${campo('hashtags', 'Hashtags', p.hashtags)}${saiu ? '' : `<div class="grade">${campo('data', 'Data', p.data, 'date', 'required')}${campo('hora', 'Hora', p.hora || '09:00', 'time')}</div>`}${fontes.length ? `<p class="nota">${fontes.length > 1 ? 'Páginas consultadas' : 'Fonte'}: ${fontes.map((f) => `<a href="${h(f.link)}" target="_blank" rel="noopener">${h(f.titulo)}</a>`).join('; ')}. Confira antes de aprovar.</p>` : ''}</section>
${saiu ? '' : `<section class="cartao tinta"><h2>${icone('ia')}Pedir ajuste à IA</h2><textarea name="pedido" aria-label="O que mudar" maxlength="600" rows="2" placeholder="Ex.: mais curto, com um exemplo de manutenção"></textarea>${escolha('modelo', 'Modelo', modelos, arte.modelo && arte.modelo in modelos ? arte.modelo : padrao || 'claude-opus-5-6')}<button class="claro" name="acao" value="refazer">Refazer o texto</button></section>`}`;
  const ingles = `<section class="cartao">${campo('titulo_en', 'Título', p.titulo_en)}<label>Texto<textarea name="texto_en" maxlength="2950" rows="12">${h(p.texto_en)}</textarea></label><p class="nota">Aparece no site em inglês e na newsletter de quem escolheu inglês. O LinkedIn recebe o português.</p></section>`;
  const estudio = `<section class="cartao" data-estudio data-arte="${seguro(arte)}" data-paginas="${seguro(paginas)}" data-fundo="${de(FUNDO)}" data-pronta="${p.imagem}" data-titulo="${h(p.titulo_pt)}" data-id="${p.id}" data-ia="${env.AI ? 1 : 0}" data-listas="${seguro({ desenhos, visuais, moldes, motores })}"></section>`;
  const site = `<section class="cartao"><label class="chave"><input type="checkbox" name="no_ar" value="1"${p.no_ar ? ' checked' : ''}><span>Mostrar no site<small>Em português e, se houver, em inglês.</small></span></label>${campo('link', 'Link no LinkedIn', p.link, 'url', 'placeholder="https://www.linkedin.com/..."')}</section>
<section class="cartao"><h2>Newsletter</h2>${p.enviada ? `<p>Enviada em ${h(dia(p.enviada))} para ${foram} ${foram === 1 ? 'pessoa' : 'pessoas'}.</p>` : p.enviar ? `<p>Envio em andamento: ${foram} até agora. Segue sozinho, em partes.</p>` : p.no_ar ? (ativos ? `<p>${ativos} ${ativos === 1 ? 'pessoa recebe' : 'pessoas recebem'} por e-mail.</p><button name="acao" value="enviar" formnovalidate data-confirma="Enviar aos ${ativos} assinantes? Depois de começar, não dá para parar.">${icone('assinantes')}Enviar aos assinantes</button>` : '<p class="nota">Ainda não há assinantes confirmados.</p>') : '<p class="nota">Coloque no site antes de enviar.</p>'}</section>`;
  const gestor = quem.nivel > 1, fase = etapa(p), hist = `<section class="cartao">${linhaTempo(passado)}</section>`;
  const oculto = (n: string, v: string) => `<input type="hidden" name="${n}" value="${h(v)}">`;
  const previa = `<aside class="previa"><h2>Como fica no LinkedIn</h2><div class="cartao-in"><div class="de"><img src="/marca/portal-192.png" alt=""><p><b>IndMeth</b><small>Metodologias industriais avançadas</small></p></div><p class="texto-in" data-previa-texto></p><button type="button" class="ver-mais" data-ver-mais hidden>ver mais</button><div class="paginas" data-previa-arte></div></div><p class="nota"><span data-letras></span></p></aside>`;
  const quando = `${dia(p.data)}${p.hora ? `, ${p.hora}` : ''}`;
  // Pronta: o texto fica travado e a tela só ajuda a publicar.
  const publicar = `<section class="cartao publicar"><h2>${pode ? 'Sai sozinha na data' : 'Publicar no LinkedIn'}</h2><p>${pode ? `Marcada para ${h(quando)}, na página ${h(ligado!.pagina.nome)}.` : `Marcada para ${h(quando)}. São três toques:`}</p>${pode || !gestor ? '' : `<ol class="mao" data-publicar><li class="vez"><div><b>Leve a arte e o texto</b><small>A arte é guardada e o texto fica copiado.</small></div><button type="button" data-guardar>${icone('baixar')}Guardar e copiar</button></li><li><div><b>Publique na página</b><small>Cole o texto e inclua as imagens.</small></div><button type="button" data-abrir="https://www.linkedin.com/company/indmeth/admin/page-posts/published/?share=true">${icone('enviar')}Abrir o LinkedIn</button></li><li><div><b>Avise que saiu</b><small>Ela entra no site na hora.</small></div><button name="acao" value="publicada">${icone('certo')}Já publiquei</button></li></ol>`}</section>
<details class="cartao"><summary>Histórico</summary>${linhaTempo(passado)}</details>
<div hidden>${oculto('titulo_pt', p.titulo_pt)}<textarea name="texto_pt">${h(p.texto_pt)}</textarea>${oculto('hashtags', p.hashtags)}${oculto('titulo_en', p.titulo_en)}<textarea name="texto_en">${h(p.texto_en)}</textarea>${oculto('data', p.data)}${oculto('hora', p.hora || '09:00')}${estudio}</div>`;
  const guardados = fase === 'feita' && gestor ? '' : `${p.no_ar ? oculto('no_ar', '1') : ''}${p.link ? oculto('link', p.link) : ''}`;
  const corpo = fase === 'pronta' ? publicar : abas([...(fase === 'feita' && gestor ? [['site', 'No ar', site] as [string, string, string]] : []), ['texto', 'Texto', texto], ['arte', 'Arte', estudio], ['ingles', 'Inglês', ingles], ['historico', 'Histórico', hist]]);
  const agoraNo = pode ? `<button name="acao" value="publicar" data-confirma="Publicar agora na página ${h(ligado!.pagina.nome)}, com esta arte e este texto?">${icone('enviar')}Publicar agora</button>` : '';
  const botoes = fase === 'rever' ? `<button class="claro" name="acao" value="salvar">Salvar</button>${gestor ? `<button name="acao" value="aprovar">${icone('certo')}Aprovar</button>` : ''}`
    : !gestor ? '' : fase === 'pronta' ? `<button class="claro" name="acao" value="rascunho">Editar</button>${agoraNo}`
      : `<button name="acao" value="salvar">Salvar</button>${p.link ? `<a class="botao claro" href="${h(p.link)}" target="_blank" rel="noopener">Ver no LinkedIn</a>` : ''}`;
  const nota = fase === 'rever' ? `<p class="nota">${gestor ? 'Aprovar guarda o que você mudou e abre a etapa de publicar.' : 'Um gestor revisa e aprova.'}</p>` : '<p class="nota"></p>';
  const apagar = gestor ? maisAcoes(`<button class="risco leve" name="acao" value="apagar" formnovalidate data-confirma="Apagar esta publicação do portal e do site?${saiu ? ' No LinkedIn ela continua.' : ''}">${icone('apagar')}Apagar</button>`) : '';
  return pagina({ titulo: p.titulo_pt, quem, aqui: '/publicacoes', corpo: `${topo({ rever: 'Revisar publicação', pronta: 'Publicar', feita: 'Publicação no ar' }[fase], p.erro || p.estado === 'falhou' ? seloDe(p) : '', h(`${p.titulo_pt} · ${quando}`))}
${passos(p)}${p.erro ? `<p class="alerta">${h(p.erro)}</p>` : ''}
<form method="post" action="/portal/publicacoes" id="fp">${oculto('id', p.id)}<input type="hidden" name="arte"><input type="hidden" name="slides">${guardados}<div class="mesa"><div>${corpo}</div>${previa}</div>
${botoes || apagar ? `<div class="rodape">${botoes}${nota}${apagar}</div>` : ''}</form>` });
};

const limparArte = (t: string): string => {
  try {
    const a = JSON.parse(t) as Arte, par = (c: any) => ({ titulo: String(c?.titulo ?? '').slice(0, 120), apoio: String(c?.apoio ?? '').slice(0, 200) });
    if (!a.capa_pt) return '{}';
    return JSON.stringify({ capa_pt: par(a.capa_pt), capa_en: par(a.capa_en), desenho: String(a.desenho) in desenhos ? a.desenho : 'medidor', cena: String(a.cena ?? '').slice(0, 700), fundo: a.fundo === 'foto' ? 'foto' : 'pontos', tom: a.tom === 'claro' ? 'claro' : 'noite', busca: String(a.busca ?? '').slice(0, 80), visual: String(a.visual) in visuais ? a.visual : 'foto', molde: String(a.molde) in moldes ? a.molde : 'cheia', ...(String(a.modelo) in modelos ? { modelo: a.modelo } : {}), ...(String(a.estilo) in estilosArte ? { estilo: a.estilo } : {}), ...(a.credito?.fonte ? { credito: { nome: String(a.credito.nome).slice(0, 120), link: String(a.credito.link).slice(0, 400), fonte: String(a.credito.fonte).slice(0, 40), pagina: String(a.credito.pagina).slice(0, 500) } } : {}) });
  } catch { return ''; }
};
const limparPaginas = (t: string): string => { try { return JSON.stringify((JSON.parse(t) as any[]).slice(0, 8).map((x) => ({ titulo: String(x?.titulo ?? '').slice(0, 120), texto: String(x?.texto ?? '').slice(0, 400) }))); } catch { return ''; } };

const jaFoi = (data: string, hora: string) => `${data} ${hora}` <= agora();
const gravar = async (f: URLSearchParams, env: Ambiente, quem: Quem) => {
  const d: Dados = dados(env), acao = limpo(f, 'acao'), i = f.get('id'), v = (k: string, max = 300) => limpo(f, k, max);
  const data = /^\d{4}-\d\d-\d\d$/.test(v('data')) ? v('data') : '';
  if (acao === 'gerar') {
    if (!data || !(v('tipo') in tipos)) return erro(400, 'Escolha o assunto e a data.');
    if (v('tipo') === 'livre' && !v('pedido')) return erro(400, 'No tema livre, diga sobre o que escrever.');
    const n = await d.pedirTexto({ data, hora: horaCerta(v('hora')), tipo: v('tipo'), pedido: v('pedido', 600), origem: 'pedido', arte: JSON.stringify({ ...(v('modelo') in modelos ? { modelo: v('modelo') } : {}), ...(v('estilo') in estilosArte ? { estilo: v('estilo') } : {}) }) });
    await d.anotar(quem.email, 'publicacao', n, `Pediu um texto: ${tipos[v('tipo') as keyof typeof tipos]}`);
    return ir(`/portal/publicacoes?id=${n}`);
  }
  const p = i === null ? null : ehId(i) ? await d.publicacao(i) : null;
  if (i !== null && !p) return erro(404, 'Publicação não encontrada.');
  const aprova = quem.nivel > 1;
  if (!aprova && (['apagar', 'enviar', 'aprovar', 'publicar', 'publicada', 'rascunho'].includes(acao) || (p && ['aprovada', 'publicada'].includes(p.estado)))) return semNivel(2);
  if (p && acao === 'apagar') { await d.apagarPublicacao(p.id); await d.anotar(quem.email, 'publicacao', '', `Publicação apagada: ${p.titulo_pt}`); return ir('/portal/publicacoes'); }
  if (p && acao === 'enviar') { await d.pedirEnvio(p.id); await d.anotar(quem.email, 'publicacao', p.id, 'Newsletter enviada aos assinantes'); return ir(`/portal/publicacoes?id=${p.id}`); }
  if (p && ['gerando', 'fila', 'publicando'].includes(p.estado)) return erro(409, 'Esta publicação está sendo preparada. Espere terminar.');
  if (p && acao === 'mover') {
    if (!data || p.estado === 'publicada') return erro(400, 'Não dá para mudar a data.');
    if (p.estado === 'aprovada' && jaFoi(data, p.hora)) return erro(400, 'Essa data já passou.');
    await d.gravarPublicacao({ ...p, data }, p.id);
    await d.gravarPauta(p.id, { erro: '', urn: '' });
    await d.anotar(quem.email, 'publicacao', p.id, `Data: ${curta(p.data)} para ${curta(data)}`);
    await d.agendar();
    return Response.json({ ok: true });
  }
  if (p && acao === 'arte') {
    const ordem = Number(v('ordem')), b = lerImagem(f.get('imagem') ?? '');
    if (!Number.isInteger(ordem) || !(ordem === FUNDO || ordem === CAPA_EN || (ordem >= 0 && ordem < 10))) return erro(400, 'Imagem inválida.');
    if (!b && !f.has('tirar')) return erro(400, 'Não consegui ler a imagem.');
    if (ordem === 0) { await d.trocarImagem(p.id, b); return Response.json({ imagem: (await d.publicacao(p.id))!.imagem }); }
    return Response.json({ imagem: await d.trocarArte(p.id, ordem, b) });
  }
  if (p && acao === 'foto') {
    try {
      const f = await acharFoto(env, v('busca', 80), v('menos', 500));
      return Response.json({ imagem: await d.trocarArte(p.id, FUNDO, f.bytes), credito: f.credito });
    } catch (e) { return erro(502, e instanceof Error ? e.message : 'A foto não veio. Tente de novo.'); }
  }
  if (p && acao === 'pintar') {
    if (!v('cena', 700)) return erro(400, 'Descreva a cena da foto.');
    try { return Response.json({ imagem: await d.trocarArte(p.id, FUNDO, await pintar(env, v('cena', 700), v('visual'), v('motor'))) }); } catch (e) { return erro(502, (e as Error).message); }
  }
  if (!['salvar', 'aprovar', 'rascunho', 'publicar', 'publicada', 'refazer'].includes(acao)) return erro(400, 'Ação inválida.');
  const quando = data || p?.data || '';
  if (!v('titulo_pt') || !v('texto_pt') || !quando) return erro(400, 'Faltam a data, o título e o texto em português.');
  const link = aprova ? linkLinkedin(v('link', 500)) : p?.link ?? '';
  if (aprova && v('link') && !link) return erro(400, 'O link precisa ser do LinkedIn. Volte e confira.');
  if (acao === 'salvar' && p?.estado === 'aprovada' && !link && jaFoi(quando, horaCerta(v('hora') || p.hora)) && (await lerLigacao(env, d))?.pagina.id) return erro(400, 'Essa data já passou. Escolha outra ou use Publicar agora.');
  const n = await d.gravarPublicacao({ data: quando, titulo_pt: v('titulo_pt', 200), titulo_en: v('titulo_en', 200), texto_pt: v('texto_pt', 2950), texto_en: v('texto_en', 2950), link, no_ar: aprova ? (f.has('no_ar') || acao === 'publicada' ? 1 : 0) : p?.no_ar ?? 0 }, p?.id);
  const nova = lerImagem(f.get('imagem') ?? '');
  if (nova || f.has('sem_imagem')) await d.trocarImagem(n, nova);
  const arte = limparArte(f.get('arte') ?? ''), slides = limparPaginas(f.get('slides') ?? '');
  const comum = { hashtags: v('hashtags', 120), hora: horaCerta(v('hora') || p?.hora || ''), ...(arte ? { arte } : {}), ...(slides ? { slides } : {}) };
  const antes = p?.estado ?? 'rascunho';
  // Marcou que publicou ou colou o link: saiu à mão.
  if ((link || acao === 'publicada') && antes !== 'publicada') {
    await d.gravarPauta(n, { ...comum, estado: 'publicada', erro: '', publicada: new Date().toISOString() });
    await d.anotar(quem.email, 'publicacao', n, 'Marcada como publicada');
  } else if (acao === 'refazer') {
    const a = JSON.parse(comum.arte ?? p?.arte ?? '{}') as Arte;
    if (v('modelo') in modelos) a.modelo = v('modelo');
    await d.gravarPauta(n, { ...comum, arte: JSON.stringify(a), estado: 'gerando', pedido: v('pedido', 600), erro: '' });
    await d.anotar(quem.email, 'publicacao', n, `Pediu ajuste: ${v('pedido', 200) || 'mais claro e curto'}`);
    await d.acordar();
  } else if (acao === 'publicar' && antes !== 'publicada') {
    if (!(await lerLigacao(env, d))?.pagina.id) return erro(400, 'Conecte a página do LinkedIn em Ajustes.');
    await d.gravarPauta(n, { ...comum, estado: 'fila', erro: '' });
    await d.anotar(quem.email, 'publicacao', n, 'Pediu para publicar agora');
    await d.acordar();
  } else if (acao === 'aprovar' && antes !== 'publicada') {
    if (jaFoi(quando, comum.hora) && (await lerLigacao(env, d))?.pagina.id) return erro(400, 'Essa data já passou. Escolha outra ou use Publicar agora.');
    await d.gravarPauta(n, { ...comum, estado: 'aprovada', erro: '', urn: '' });
    await d.anotar(quem.email, 'publicacao', n, `Aprovada para ${curta(quando)} às ${comum.hora}`);
    await d.agendar();
  } else {
    await d.gravarPauta(n, { ...comum, ...(acao === 'rascunho' ? { estado: 'rascunho' as const, erro: '' } : p ? (antes === 'falhou' ? { estado: 'rascunho' as const, erro: '' } : quando !== p.data || comum.hora !== p.hora ? { urn: '' } : {}) : { estado: 'rascunho' as const, origem: 'mao' }) });
    await d.anotar(quem.email, 'publicacao', n, p ? (acao === 'rascunho' ? 'Voltou a rascunho' : 'Publicação atualizada') : 'Publicação criada');
    await d.agendar();
  }
  return ir(`/portal/publicacoes?id=${n}`);
};

export const publicacoes = async (busca: URLSearchParams, forma: URLSearchParams | null, env: Ambiente, quem: Quem) => {
  if (forma) return gravar(forma, env, quem);
  if (busca.has('nova')) return telaNova(env, quem, busca.get('data') ?? '');
  const i = busca.get('id');
  if (i === null) return telaLista(busca, env, quem);
  const p = ehId(i) ? await dados(env).publicacao(i) : null;
  if (!p) return erro(404, 'Publicação não encontrada.');
  if (['gerando', 'fila', 'publicando'].includes(p.estado)) return telaEspera(p, quem);
  if (p.estado === 'falhou') return pagina({ titulo: 'Publicação', quem, aqui: '/publicacoes', corpo: `${topo('O texto não foi gerado', seloDe(p), h(dia(p.data)))}<p class="alerta">${h(p.erro)}</p><form method="post" action="/portal/publicacoes"><input type="hidden" name="id" value="${p.id}"><section class="cartao">${campo('titulo_pt', 'Título no site', '', 'text', 'required')}${campo('texto_pt', 'Texto', '', 'longo', 'required rows="8"')}</section><div class="rodape"><button name="acao" value="salvar">Escrever à mão</button><button class="risco leve" name="acao" value="apagar" formnovalidate data-confirma="Apagar este pedido?">${icone('apagar')}Apagar</button></div></form>` });
  return telaEditar(env, quem, p);
};
