// Publicações do LinkedIn: escritas no portal, mostradas no site e enviadas a quem assina.
import { dados, type Publicacao } from './banco.ts';
import type { Ambiente } from './contato.ts';
import { campo, dia, ehId, erro, h, hoje, ir, limpo, pagina, topo } from './tela.ts';

type Idioma = 'pt' | 'en';
export const casaPublicacoes = { pt: '/publicacoes', en: '/en/posts' };
/** Sem tradução, mostra o português com a língua marcada. */
export const nasLinguas = (p: Publicacao, i: Idioma) => (i === 'en' && p.titulo_en && p.texto_en ? { titulo: p.titulo_en, texto: p.texto_en, lang: 'en' } : { titulo: p.titulo_pt, texto: p.texto_pt, lang: 'pt-BR' });
export const linkLinkedin = (t: string) => { try { const u = new URL(t); return u.protocol === 'https:' && /(^|\.)(linkedin\.com|lnkd\.in)$/.test(u.hostname) ? u.href : ''; } catch { return ''; } };

const situacao = (p: Publicacao) => (p.no_ar ? '<span class="selo bom">No site</span>' : '<span class="selo">Rascunho</span>') + (p.enviada ? ' <span class="selo">Enviada</span>' : p.enviar ? ' <span class="selo aviso">Enviando</span>' : '');

const telaLista = async (env: Ambiente, quem: string) => {
  const todas = await dados(env).publicacoes();
  return pagina({ titulo: 'Publicações', quem, aqui: '/publicacoes', corpo: `${topo('Publicações', '<a class="botao" href="/portal/publicacoes?nova">Nova publicação</a>')}${todas.length ? `<section class="cartao"><ul class="lista">${todas.map((p) => `<li><a href="/portal/publicacoes?id=${p.id}"><b>${h(p.titulo_pt)}</b><span>${h(dia(p.data, 'pt', 'medium'))}${p.link ? '' : ' · sem link do LinkedIn'}</span><span>${situacao(p)}</span></a></li>`).join('')}</ul></section>` : '<p class="cartao vazio">Nenhuma publicação ainda. A primeira que for para o site abre a seção na página inicial.</p>'}` });
};

const telaEditar = async (env: Ambiente, quem: string, p: Publicacao | null) => {
  const foram = p && (p.enviar || p.enviada) ? await dados(env).enviados(p.id) : 0;
  const ativos = p?.no_ar && !p.enviada && !p.enviar ? (await dados(env).assinantes()).filter((a) => a.estado === 'ativo').length : 0;
  return pagina({ titulo: p?.titulo_pt ?? 'Nova publicação', quem, aqui: '/publicacoes', corpo: `${topo(p ? 'Publicação' : 'Nova publicação', p ? `<span>${situacao(p)}</span>` : '')}
<form method="post" action="/portal/publicacoes" id="fp">${p ? `<input type="hidden" name="id" value="${p.id}">` : ''}<input type="hidden" name="imagem"><div class="duas">
<section class="cartao"><h2>Português</h2>${campo('titulo_pt', 'Título', p?.titulo_pt, 'text', 'required')}${campo('texto_pt', 'Texto', p?.texto_pt, 'longo', 'required rows="10"')}<button class="claro" type="button" data-copia="texto_pt">Copiar texto</button></section>
<section class="cartao"><h2>Inglês</h2>${campo('titulo_en', 'Título', p?.titulo_en)}${campo('texto_en', 'Texto', p?.texto_en, 'longo', 'rows="10"')}<button class="claro" type="button" data-copia="texto_en">Copiar texto</button></section></div>
<section class="cartao depois"><div class="grade">${campo('data', 'Data', p?.data ?? hoje(), 'date', 'required')}${campo('link', 'Link no LinkedIn', p?.link, 'url')}<label>Imagem<input type="file" id="arq" accept="image/*"></label></div><img id="ver" alt="" ${p?.imagem ? `src="/api/imagem/${p.imagem}"` : 'hidden'}>${p?.imagem ? '<label><input type="checkbox" name="sem_imagem" value="1">Tirar a imagem</label>' : ''}
<label><input type="checkbox" name="no_ar" value="1"${p?.no_ar ? ' checked' : ''}>Mostrar no site</label></section>
<div class="acoes"><button name="acao" value="salvar">Salvar</button>${p ? '<button class="risco" name="acao" value="apagar" id="apagar">Apagar</button>' : ''}</div></form>
${p ? `<section class="cartao envio"><h2>Newsletter</h2>${p.enviada ? `<p>Enviada em ${h(dia(p.enviada))} para ${foram} ${foram === 1 ? 'pessoa' : 'pessoas'}.</p>` : p.enviar ? `<p>Envio em andamento: ${foram} até agora. Segue sozinho, em partes.</p>` : p.no_ar ? (ativos ? `<p>${ativos} ${ativos === 1 ? 'pessoa recebe' : 'pessoas recebem'} por e-mail. Depois de começar, não dá para parar.</p><form method="post" action="/portal/publicacoes"><input type="hidden" name="id" value="${p.id}"><button name="acao" value="enviar">Enviar aos assinantes</button></form>` : '<p class="vazio">Ainda não há assinantes confirmados.</p>') : '<p class="vazio">Coloque no site antes de enviar.</p>'}</section>` : ''}`,
  extra: '.depois{margin-top:16px}.envio{margin-top:28px}#ver{display:block;max-width:min(100%,360px);border-radius:12px;margin-bottom:16px}#ver[hidden]{display:none}',
  codigo: `const fp=document.getElementById('fp');fp.querySelectorAll('[data-copia]').forEach(b=>b.addEventListener('click',async()=>{const c=fp[b.dataset.copia];try{await navigator.clipboard.writeText(c.value)}catch{c.select();document.execCommand('copy')}b.textContent='Copiado';setTimeout(()=>b.textContent='Copiar texto',1800)}));document.getElementById('arq').addEventListener('change',async e=>{const a=e.target.files[0];if(!a)return;try{const i=await createImageBitmap(a),k=Math.min(1,1200/Math.max(i.width,i.height)),t=document.createElement('canvas');t.width=i.width*k;t.height=i.height*k;const c=t.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,t.width,t.height);c.drawImage(i,0,0,t.width,t.height);let q=.86,u;do{u=t.toDataURL('image/jpeg',q);q-=.12}while(u.length>1200000&&q>.3);fp.imagem.value=u;const v=document.getElementById('ver');v.src=u;v.hidden=false}catch{alert('Não consegui abrir essa imagem.');e.target.value=''}});document.getElementById('apagar')?.addEventListener('click',e=>{if(!confirm('Apagar esta publicação? Ela some do site também.'))e.preventDefault()});` });
};

/** Só JPEG, até 1 MB. */
export const lerImagem = (t: string): ArrayBuffer | null => {
  const m = t.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/);
  if (!m || m[1].length > 1_400_000) return null;
  const b = Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0));
  return b[0] === 0xff && b[1] === 0xd8 ? b.buffer : null;
};

const gravar = async (d: URLSearchParams, env: Ambiente) => {
  const banco = dados(env), acao = limpo(d, 'acao'), i = d.get('id');
  const p = i === null ? null : ehId(i) ? await banco.publicacao(i) : null;
  if (i !== null && !p) return erro(404, 'Publicação não encontrada.');
  if (p && acao === 'apagar') { await banco.apagarPublicacao(p.id); return ir('/portal/publicacoes'); }
  if (p && acao === 'enviar') { await banco.pedirEnvio(p.id); return ir(`/portal/publicacoes?id=${p.id}`); }
  if (acao !== 'salvar') return erro(400, 'Ação inválida.');
  const v = (k: string, max = 300) => limpo(d, k, max);
  if (!v('titulo_pt') || !v('texto_pt') || !/^\d{4}-\d\d-\d\d$/.test(v('data'))) return erro(400, 'Faltam a data, o título e o texto em português.');
  const link = linkLinkedin(v('link', 500));
  if (v('link') && !link) return erro(400, 'O link precisa ser do LinkedIn. Volte e confira.');
  const n = await banco.gravarPublicacao({ data: v('data'), titulo_pt: v('titulo_pt', 200), titulo_en: v('titulo_en', 200), texto_pt: v('texto_pt', 6000), texto_en: v('texto_en', 6000), link, no_ar: d.has('no_ar') ? 1 : 0 }, p?.id);
  const nova = lerImagem(d.get('imagem') ?? '');
  if (nova || d.has('sem_imagem')) await banco.trocarImagem(n, nova);
  return ir(`/portal/publicacoes?id=${n}`);
};

export const publicacoes = async (busca: URLSearchParams, forma: URLSearchParams | null, env: Ambiente, quem: string) => {
  if (forma) return gravar(forma, env);
  if (busca.has('nova')) return telaEditar(env, quem, null);
  const i = busca.get('id');
  if (i === null) return telaLista(env, quem);
  const p = ehId(i) ? await dados(env).publicacao(i) : null;
  return p ? telaEditar(env, quem, p) : erro(404, 'Publicação não encontrada.');
};

export const imagem = async (i: string, env: Ambiente) => {
  const b = ehId(i) ? await dados(env).imagem(i) : null;
  return b ? new Response(b, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'" } }) : erro(404, 'Imagem não encontrada.');
};

const cartao = (p: Publicacao, i: Idioma, casa: boolean) => {
  const x = nasLinguas(p, i), nivel = casa ? 'h3' : 'h2', ver = i === 'en' ? 'View on LinkedIn' : 'Ver no LinkedIn', leia = i === 'en' ? 'Read' : 'Ler';
  const foto = p.imagem ? `<img src="/api/imagem/${p.imagem}" alt="" loading="lazy">` : '';
  const dentro = `${foto}<div><time datetime="${p.data}">${h(dia(p.data, i))}</time><${nivel} lang="${x.lang}">${h(x.titulo)}</${nivel}>`;
  return casa
    ? `<a class="post" href="${casaPublicacoes[i]}#p-${p.id.slice(0, 8)}">${dentro}<p lang="${x.lang}">${h(x.texto.replace(/\s+/g, ' ').slice(0, 150).replace(/\s\S*$/, ''))}...</p><b>${leia}</b></div></a>`
    : `<article class="post" id="p-${p.id.slice(0, 8)}">${dentro}<p class="texto" lang="${x.lang}">${h(x.texto)}</p>${p.link ? `<a href="${h(p.link)}" target="_blank" rel="noopener">${ver}</a>` : ''}</div></article>`;
};

const MARCA = '<!--publicacoes-->';
/** Coloca as publicações na página já pronta. Se algo falhar, a página sai sem elas. */
export const comPublicacoes = async (pedido: Request, env: Ambiente, i: Idioma, casa: boolean) => {
  // Sem estes, a página nunca volta "não mudou" com publicação nova no lugar.
  const p = new Request(pedido); p.headers.delete('If-None-Match'); p.headers.delete('If-Modified-Since');
  const r = await env.ASSETS.fetch(p);
  if (r.status !== 200 || pedido.method !== 'GET') return r;
  const lista = await Promise.race([dados(env).publicacoes(true, casa ? 3 : 60), new Promise<never>((_, nao) => setTimeout(() => nao(new Error('demorou')), 1500))]).catch((e) => { console.error('publicações', String(e)); return [] as Publicacao[]; });
  const cabecas = new Headers(r.headers);
  cabecas.delete('ETag'); cabecas.delete('Content-Length'); cabecas.set('Cache-Control', 'public, max-age=0, must-revalidate');
  const texto = await r.text();
  return new Response(lista.length ? texto.replace(MARCA, () => `<div class="posts${casa ? ' tres' : ''}">${lista.map((x) => cartao(x, i, casa)).join('')}</div>`) : texto, { status: 200, headers: cabecas });
};
