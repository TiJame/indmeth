// Estúdio da publicação: prévia do LinkedIn, capa, páginas, foto da IA e envio das imagens.
import { abrir, desenhar, type Arte, type Folha } from './arte';
import { aviso, enviar, esc } from './pecas';

const FUNDO = -1, CAPA_EN = 100;
const jpeg = async (arquivo: File) => {
  const i = await createImageBitmap(arquivo), k = Math.min(1, 1600 / Math.max(i.width, i.height)), t = document.createElement('canvas');
  t.width = i.width * k; t.height = i.height * k;
  const c = t.getContext('2d')!; c.fillStyle = '#fff'; c.fillRect(0, 0, t.width, t.height); c.drawImage(i, 0, 0, t.width, t.height);
  return sair(t);
};
const sair = (t: HTMLCanvasElement) => { let q = 0.92, u = ''; do { u = t.toDataURL('image/jpeg', q); q -= 0.1; } while (u.length > 1_300_000 && q > 0.3); return u; };

export const montarEstudio = (raiz: ParentNode) => {
  const fp = raiz.querySelector<HTMLFormElement>('#fp'), e = fp?.querySelector<HTMLElement>('[data-estudio]');
  if (!fp || !e) return;
  const campo = (n: string) => fp.elements.namedItem(n) as HTMLInputElement;
  let arte: Arte = JSON.parse(e.dataset.arte!), paginas: Folha[] = JSON.parse(e.dataset.paginas!), fundo = e.dataset.fundo ? `/api/imagem/${e.dataset.fundo}` : '', pronta = e.dataset.pronta ? `/api/imagem/${e.dataset.pronta}` : '';
  const { desenhos, visuais, moldes, motores } = JSON.parse(e.dataset.listas!) as Record<'desenhos' | 'visuais' | 'moldes' | 'motores', Record<string, string>>, id = e.dataset.id!;
  let mexeu = !!arte.capa_pt && (!pronta || !arte.molde), vez = 0;
  const galeria = fp.querySelector<HTMLElement>('[data-previa-arte]')!, corpo = fp.querySelector<HTMLElement>('[data-previa-texto]')!, mais = fp.querySelector<HTMLElement>('[data-ver-mais]')!;

  const prever = () => {
    const t = [campo('texto_pt').value.trim(), campo('hashtags').value.trim()].filter(Boolean).join('\n\n');
    corpo.textContent = t;
    fp.querySelector('[data-letras]')!.textContent = `${t.length.toLocaleString('pt-BR')} de 3.000 letras`;
    requestAnimationFrame(() => { mais.hidden = corpo.classList.contains('aberto') || corpo.scrollHeight <= corpo.clientHeight + 4; });
  };
  mais.addEventListener('click', () => { corpo.classList.add('aberto'); mais.hidden = true; });
  fp.addEventListener('input', (x) => { if (['texto_pt', 'hashtags'].includes((x.target as HTMLInputElement).name)) prever(); });

  const pintar = async () => {
    const minha = ++vez;
    if (!arte.capa_pt) { galeria.innerHTML = pronta ? `<img src="${pronta}" alt="Imagem da publicação">` : ''; return; }
    const telas = Array.from({ length: paginas.length + 1 }, () => document.createElement('canvas'));
    await Promise.all(telas.map((t, n) => desenhar(t, arte, arte.capa_pt!, paginas, n, fundo)));
    if (minha !== vez) return;
    const x = galeria.scrollLeft;
    galeria.replaceChildren(...telas); galeria.scrollLeft = x;
  };
  let espera = 0;
  const mudou = () => { mexeu = true; fp.dispatchEvent(new Event('input', { bubbles: true })); clearTimeout(espera); espera = window.setTimeout(pintar, 180); };

  const lista = (l: Record<string, string>, v?: string) => Object.entries(l).map(([k, n]) => `<option value="${k}"${k === v ? ' selected' : ''}>${esc(n)}</option>`).join('');
  let motor = 'alta';
  const painel = () => {
    if (!arte.capa_pt) {
      e.innerHTML = `<div class="vazio"><p>${pronta ? 'Esta publicação usa uma imagem pronta.' : 'Esta publicação ainda não tem arte.'}</p><div class="acoes"><button type="button" data-cria>Criar arte da IndMeth</button><label class="botao claro">${pronta ? 'Trocar imagem' : 'Usar imagem minha'}<input type="file" accept="image/*" data-pronta-arq hidden></label>${pronta ? '<button type="button" class="risco leve" data-tira>Tirar</button>' : ''}</div></div>`;
      return;
    }
    const a = arte, par = (k: 'capa_pt' | 'capa_en', r: string) => `<div class="grade"><label>Título${r}<input data-a="${k}.titulo" maxlength="120" value="${esc(a[k]?.titulo)}"></label><label>Apoio${r}<input data-a="${k}.apoio" maxlength="200" value="${esc(a[k]?.apoio)}"></label></div>`;
    e.innerHTML = `<h2>Capa</h2>${par('capa_pt', '')}<div class="grade"><fieldset class="opcoes"><legend>Fundo</legend>${[['pontos', 'Pontos'], ['foto', 'Foto']].map(([v, n]) => `<label><input type="radio" name="_fundo" value="${v}"${(a.fundo ?? 'pontos') === v ? ' checked' : ''}><span>${n}</span></label>`).join('')}</fieldset><fieldset class="opcoes"><legend>Cor</legend>${[['noite', 'Azul-noite'], ['claro', 'Branco']].map(([v, n]) => `<label><input type="radio" name="_tom" value="${v}"${(a.tom ?? 'noite') === v ? ' checked' : ''}><span>${n}</span></label>`).join('')}</fieldset></div>
${a.falta ? `<p class="alerta">${esc(a.falta)}</p>` : ''}<div data-so="pontos"${a.fundo === 'foto' ? ' hidden' : ''}><label>Desenho<select data-a="desenho">${lista(desenhos, a.desenho)}</select></label></div>
<div class="foto" data-so="foto"${a.fundo === 'foto' ? '' : ' hidden'}><label>Montagem da capa<select data-a="molde">${lista(moldes, a.molde ?? 'cheia')}</select></label>
${e.dataset.ia === '1' ? `<div class="fonte"><h3>Gerar com IA</h3><label>Cena<textarea data-a="cena" maxlength="700" rows="4">${esc(a.cena)}</textarea></label><div class="grade"><label>Estilo<select data-a="visual">${lista(visuais, a.visual ?? 'foto')}</select></label><label>Qualidade<select data-motor>${lista(motores, motor)}</select></label></div><button type="button" data-ia-foto>${fundo && !a.credito ? 'Gerar outra imagem' : 'Gerar imagem'}</button></div>` : ''}
<div class="fonte"><h3>Buscar foto real</h3><label>Palavras em inglês<input data-a="busca" maxlength="80" value="${esc(a.busca)}" placeholder="factory clipboard"></label><div class="acoes"><button type="button" class="claro" data-banco>${a.credito ? 'Trocar foto' : 'Buscar foto'}</button><label class="botao claro">Enviar foto minha<input type="file" accept="image/*" data-foto-arq hidden></label></div>${a.credito ? `<p class="nota">Foto de <a href="${esc(a.credito.pagina)}" target="_blank" rel="noopener">${esc(a.credito.nome)} / ${esc(a.credito.fonte)}</a>. O crédito sai na capa.</p>` : ''}</div></div>
<h2>Páginas do carrossel</h2><div class="folhas">${paginas.map((p, i) => `<div class="folha-ed"><b>${i + 1}</b><div><input data-p="${i}.titulo" aria-label="Título da página ${i + 1}" maxlength="120" value="${esc(p.titulo)}"><textarea data-p="${i}.texto" aria-label="Texto da página ${i + 1}" maxlength="400" rows="2">${esc(p.texto)}</textarea></div><button type="button" class="redondo" data-menos="${i}" aria-label="Tirar a página ${i + 1}">&times;</button></div>`).join('')}</div>${paginas.length < 8 ? '<button type="button" class="claro" data-mais-pagina>Adicionar página</button>' : ''}
<details><summary>Capa em inglês, para o site</summary>${par('capa_en', ' em inglês')}</details><p class="nota"><button type="button" class="elo" data-sem-arte>Usar uma imagem pronta no lugar da arte</button></p>`;
  };
  e.addEventListener('input', (x) => {
    const t = x.target as HTMLInputElement;
    x.stopPropagation();
    if ('motor' in t.dataset) { motor = t.value; return; }
    if (t.dataset.a) { const [k, s] = t.dataset.a.split('.') as [keyof Arte, 'titulo' | 'apoio' | undefined]; if (s) (arte as any)[k] = { titulo: '', apoio: '', ...(arte as any)[k], [s]: t.value }; else (arte as any)[k] = t.value; if (k === 'cena' || k === 'busca' || k === 'visual') { fp.dispatchEvent(new Event('input', { bubbles: true })); return; } }
    else if (t.dataset.p) { const [i, s] = t.dataset.p.split('.') as [string, 'titulo' | 'texto']; paginas[+i][s] = t.value; }
    else if (t.name === '_tom') arte.tom = t.value as Arte['tom'];
    else if (t.name === '_fundo') { arte.fundo = t.value as Arte['fundo']; e.querySelectorAll<HTMLElement>('[data-so]').forEach((d) => (d.hidden = d.dataset.so !== arte.fundo)); }
    else return;
    mudou();
  });
  const mandar = async (ordem: number, imagem: string) => (await enviar('/portal/publicacoes', { id, acao: 'arte', ordem: String(ordem), ...(imagem ? { imagem } : { tirar: '1' }) })).json() as Promise<{ imagem: string }>;
  const ocupado = async (b: HTMLElement, texto: string, faz: () => Promise<void>) => {
    const antes = b.textContent; b.textContent = texto; b.setAttribute('aria-busy', 'true'); (b as HTMLButtonElement).disabled = true;
    try { await faz(); } catch (x) { aviso((x as Error).message, true); } finally { if (b.isConnected) { b.textContent = antes; b.removeAttribute('aria-busy'); (b as HTMLButtonElement).disabled = false; } }
  };
  e.addEventListener('click', (x) => {
    const b = (x.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    if ('cria' in b.dataset) { arte = { capa_pt: { titulo: campo('titulo_pt').value, apoio: '' }, capa_en: { titulo: campo('titulo_en').value, apoio: '' }, desenho: 'medidor', fundo: 'pontos', tom: 'noite' }; painel(); mudou(); }
    if ('semArte' in b.dataset) { arte = {}; paginas = []; mexeu = true; painel(); pintar(); }
    if ('maisPagina' in b.dataset) { paginas.push({ titulo: '', texto: '' }); painel(); mudou(); }
    if (b.dataset.menos) { paginas.splice(+b.dataset.menos, 1); painel(); mudou(); }
    if ('tira' in b.dataset) ocupado(b, 'Tirando...', async () => { await mandar(0, ''); pronta = ''; painel(); pintar(); });
    if ('iaFoto' in b.dataset) ocupado(b, 'Gerando, até um minuto...', async () => { const r = await (await enviar('/portal/publicacoes', { id, acao: 'pintar', cena: arte.cena ?? '', visual: arte.visual ?? 'foto', motor })).json(); fundo = `/api/imagem/${r.imagem}`; delete arte.credito; delete arte.falta; await abrir(fundo); painel(); mudou(); });
    if ('banco' in b.dataset) ocupado(b, 'Buscando...', async () => { const r = await (await enviar('/portal/publicacoes', { id, acao: 'foto', busca: arte.busca ?? '', menos: arte.credito?.pagina ?? '' })).json(); fundo = `/api/imagem/${r.imagem}`; arte.credito = r.credito; delete arte.falta; await abrir(fundo); painel(); mudou(); });
  });
  e.addEventListener('change', async (x) => {
    const t = x.target as HTMLInputElement, arq = t.files?.[0];
    if (!arq) return;
    try {
      const u = await jpeg(arq);
      if ('fotoArq' in t.dataset) { fundo = `/api/imagem/${(await mandar(FUNDO, u)).imagem}`; delete arte.credito; painel(); mudou(); }
      else { pronta = `/api/imagem/${(await mandar(0, u)).imagem}`; mexeu = false; for (let n = 1; n < 9; n++) await mandar(n, ''); painel(); pintar(); }
    } catch (y) { aviso(y instanceof Error && y.message ? y.message : 'Não consegui abrir essa imagem.', true); }
    t.value = '';
  });

  // Antes de gravar o formulário, as imagens sobem com o que está na tela.
  (fp as any).antes = async () => {
    campo('arte').value = JSON.stringify(arte); campo('slides').value = JSON.stringify(paginas);
    if (!mexeu) return;
    if (!arte.capa_pt) { for (const n of [CAPA_EN, 1, 2, 3, 4, 5, 6, 7, 8]) await mandar(n, ''); mexeu = false; return; }
    const t = document.createElement('canvas');
    for (let n = 0; n <= 8; n++) { if (n <= paginas.length) { await desenhar(t, arte, arte.capa_pt, paginas, n, fundo); await mandar(n, sair(t)); } else await mandar(n, ''); }
    if (arte.capa_en?.titulo) { await desenhar(t, arte, arte.capa_en, [], 0, fundo); await mandar(CAPA_EN, sair(t)); } else await mandar(CAPA_EN, '');
    mexeu = false;
  };
  // Publicar à mão: guarda a arte, copia o texto e abre a página no LinkedIn.
  const guia = fp.querySelector<HTMLElement>('[data-publicar]');
  if (guia) {
    const passo = (n: number) => [...guia.children].forEach((l, i) => { l.classList.toggle('feito', i < n); l.classList.toggle('vez', i === n); });
    const copiar = () => navigator.clipboard?.writeText([campo('texto_pt').value.trim(), campo('hashtags').value.trim()].filter(Boolean).join('\n\n')).then(() => true, () => false) ?? Promise.resolve(false);
    const arquivos = () => {
      const telas = [...galeria.querySelectorAll('canvas')];
      return telas.map((t, n) => { const [, d] = t.toDataURL('image/jpeg', 0.94).split(','); return new File([Uint8Array.from(atob(d), (c) => c.charCodeAt(0))], `indmeth-${n + 1}.jpg`, { type: 'image/jpeg' }); });
    };
    let pronto: File[] = [];
    if (pronta && !arte.capa_pt) fetch(pronta).then((r) => r.blob()).then((b) => { pronto = [new File([b], `indmeth-1.${b.type.includes('png') ? 'png' : 'jpg'}`, { type: b.type })]; }).catch(() => {});
    const toque = matchMedia('(pointer: coarse)').matches;
    guia.querySelector('[data-guardar]')!.addEventListener('click', async () => {
      // O celular só abre o Compartilhar logo depois do toque: nada demorado antes dele.
      const fs = arte.capa_pt ? arquivos() : pronto, copiou = copiar();
      if (fs.length && toque && navigator.canShare?.({ files: fs })) {
        try { await navigator.share({ files: fs }); } catch (x) { if ((x as Error).name === 'AbortError') return; aviso('Não consegui abrir o Compartilhar. Tente de novo.', true); return; }
      } else for (const f of fs) { const u = URL.createObjectURL(f), l = document.createElement('a'); l.href = u; l.download = f.name; l.click(); setTimeout(() => URL.revokeObjectURL(u), 20_000); await new Promise((ok) => setTimeout(ok, 300)); }
      passo(1);
      const texto = await copiou;
      aviso(texto ? (fs.length ? 'Arte guardada e texto copiado' : 'Texto copiado') : 'Arte guardada. Copie o texto à mão.', !texto);
    });
    guia.querySelector<HTMLElement>('[data-abrir]')!.addEventListener('click', (x) => { copiar(); window.open((x.currentTarget as HTMLElement).dataset.abrir, '_blank', 'noopener'); passo(2); });
  }
  painel(); prever(); pintar();
};
