// Arte das publicações: 1080 x 1350, desenhada no navegador com os mesmos pontos do site.
import { DIA, mescla, preparar, type NomeFigura } from '../lib/pontos';

export interface Capa { titulo: string; apoio: string }
export interface Arte { capa_pt?: Capa; capa_en?: Capa; desenho?: string; cena?: string; fundo?: 'pontos' | 'foto'; tom?: 'noite' | 'claro'; busca?: string; visual?: string; molde?: 'cheia' | 'corte' | 'quadro'; falta?: string; credito?: { nome: string; link: string; fonte: string; pagina: string } }
export interface Folha { titulo: string; texto: string }
export const L = 1080, A = 1350;
const M = 84;

const imagens = new Map<string, Promise<HTMLImageElement | null>>();
export const abrir = (u: string) => {
  if (!imagens.has(u)) imagens.set(u, new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { imagens.delete(u); ok(null); }; i.src = u; }));
  return imagens.get(u)!;
};
const quebrar = (c: CanvasRenderingContext2D, t: string, largura: number) => {
  const linhas: string[] = [];
  for (const parte of t.split('\n')) {
    let l = '';
    for (const p of parte.split(/\s+/)) { const n = l ? `${l} ${p}` : p; if (l && c.measureText(n).width > largura) { linhas.push(l); l = p; } else l = n; }
    linhas.push(l);
  }
  return linhas;
};
/** Diminui a letra até caber. */
const caber = (c: CanvasRenderingContext2D, t: string, peso: number, tamanho: number, menor: number, largura: number, maximo: number, entre = 1.12) => {
  let s = tamanho, l: string[] = [];
  for (; s >= menor; s -= 3) { c.font = `${peso} ${s}px Nunito`; l = quebrar(c, t, largura); if (l.length * s * entre <= maximo && l.every((x) => c.measureText(x).width <= largura)) break; }
  return { l, s, alto: l.length * s * entre, entre };
};
const escrever = (c: CanvasRenderingContext2D, x: number, y: number, b: ReturnType<typeof caber>, peso: number) => {
  c.font = `${peso} ${b.s}px Nunito`; c.textBaseline = 'alphabetic';
  b.l.forEach((t, i) => c.fillText(t, x, y + b.s * 0.92 + i * b.s * b.entre));
};
const nuvem = (c: CanvasRenderingContext2D, nome: string, x: number, y: number, R: number, claro: boolean, giro = 0.34, forca = 1) => {
  const f = preparar(nome as NomeFigura), [co, si, ci, sn] = [Math.cos(giro), Math.sin(giro), Math.cos(0.2), Math.sin(0.2)];
  const vira = ([a, b, z]: readonly number[]) => { const p = a * co + z * si, r = -a * si + z * co, q = b * sn + r * ci, k = 1 + q * 0.13; return [x + p * R * k, y - (b * ci - r * sn) * R * k, q]; };
  for (const [a, b, z, l] of f.pontos.map((p) => [...vira(p), p[3]]).sort((m, n) => m[2] - n[2])) {
    const luz = Math.max(0.2, Math.min(1, 0.66 + z * 0.5));
    c.globalAlpha = forca * Math.min(1, l > 0.5 ? luz + 0.15 : luz * 0.9);
    c.fillStyle = claro ? DIA.ponto[l > 0.5 ? 1 : 0] : mescla(l);
    c.beginPath(); c.arc(a, b, (R / 400) * (3.5 + l * 1.5 + z), 0, 7); c.fill();
  }
  c.lineCap = 'round'; c.lineWidth = R / 110; c.strokeStyle = claro ? DIA.linha : '#22cbea';
  for (const linha of f.linhas) {
    c.globalAlpha = 0.62 * forca; c.beginPath();
    linha.forEach((p, i) => { const [a, b] = vira(p); if (i) c.lineTo(a, b); else c.moveTo(a, b); });
    c.stroke();
    if (f.pontas) { const [a, b] = vira(linha[linha.length - 1]); c.globalAlpha = forca; c.fillStyle = claro ? DIA.ponta : '#fff'; c.beginPath(); c.arc(a, b, R / 48, 0, 7); c.fill(); }
  }
  c.globalAlpha = 1;
};
/** Enche a área com a foto. `px` e `py` escolhem o pedaço; `perto` aproxima. */
const cobrir = (c: CanvasRenderingContext2D, i: HTMLImageElement, x = 0, y = 0, l = L, a = A, px = 0.5, py = 0.5, perto = 1) => {
  const k = Math.max(l / i.width, a / i.height) * perto, w = l / k, h = a / k;
  c.drawImage(i, (i.width - w) * px, (i.height - h) * py, w, h, x, y, l, a);
};
const brilho = (c: CanvasRenderingContext2D, x: number, y: number, r: number, cor: string) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, cor); g.addColorStop(1, 'rgba(10,22,51,0)'); c.fillStyle = g; c.fillRect(0, 0, L, A); };
/** Onda da marca: separa a foto do texto. */
const onda = (c: CanvasRenderingContext2D, y: number, d: number) => { c.beginPath(); c.moveTo(0, y + d + 40); c.bezierCurveTo(L * 0.3, y + d + 130, L * 0.52, y + d - 130, L, y + d - 70); };
const fita = (c: CanvasRenderingContext2D, y: number) => { const g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, '#1f5ae4'); g.addColorStop(1, '#22cbea'); onda(c, y, 0); c.lineWidth = 26; c.strokeStyle = g; c.stroke(); };

/** Página 0 é a capa. */
export const desenhar = async (tela: HTMLCanvasElement, arte: Arte, capa: Capa, paginas: Folha[], n: number, fundo: string) => {
  await Promise.all([600, 800, 900].map((p) => document.fonts.load(`${p} 40px Nunito`, 'Ação')));
  const foto = arte.fundo === 'foto' && fundo ? await abrir(fundo) : null;
  const molde = foto ? arte.molde ?? 'cheia' : '';
  const claro = arte.tom === 'claro' && !(molde === 'cheia' && !n), logo = await abrir(claro ? '/marca/logo.svg' : '/marca/logo-claro.svg');
  const rascunho = document.createElement('canvas'); rascunho.width = L; rascunho.height = A;
  const c = rascunho.getContext('2d')!;
  c.imageSmoothingQuality = 'high';
  const tinta = claro ? '#0a1633' : '#fff', apoio = claro ? '#33456f' : '#cfdaf2', largura = L - M * 2, base = claro ? '#fff' : '#0a1633';
  c.fillStyle = base; c.fillRect(0, 0, L, A);
  if (!claro) { brilho(c, L * 0.86, A * 0.2, 820, 'rgba(31,90,228,.5)'); brilho(c, 0, A, 620, 'rgba(2,178,212,.16)'); }
  const pe = A - M;
  if (!n) {
    const s = capa.apoio ? caber(c, capa.apoio, 600, 40, 28, largura, 160, 1.3) : null, sobra = s ? s.alto + 22 : 0;
    const t = caber(c, capa.titulo || ' ', 800, molde === 'cheia' ? 108 : 92, 50, largura, molde === 'cheia' ? 480 : 330, 1.04);
    let y = pe - 74 - 46 - sobra - t.alto;
    if (molde === 'cheia') {
      // A foto sobe um pouco: o assunto dela costuma estar no meio, onde entra o título.
      cobrir(c, foto!, 0, 0, L, A * 0.84);
      const g = c.createLinearGradient(0, y - 420, 0, A);
      for (const [p, o] of [[0, 0], [0.3, 0.34], [0.52, 0.8], [0.66, 1], [1, 1]]) g.addColorStop(p, `rgba(10,22,51,${o})`);
      c.fillStyle = g; c.fillRect(0, 0, L, A);
    } else if (molde === 'corte') {
      const f = y - 92;
      c.save(); onda(c, f, 0); c.lineTo(L, 0); c.lineTo(0, 0); c.closePath(); c.clip(); cobrir(c, foto!, 0, 0, L, f + 140); c.restore();
      fita(c, f);
    } else if (molde === 'quadro') {
      y = M;
      const topo = M + t.alto + sobra + 44, alto = pe - 74 - 40 - topo;
      c.save(); c.beginPath(); c.roundRect(M, topo, largura, alto, 44); c.clip(); cobrir(c, foto!, M, topo, largura, alto); c.restore();
    } else {
      if (!claro) brilho(c, L / 2, y / 2, 560, 'rgba(31,90,228,.62)');
      nuvem(c, arte.desenho || 'medidor', L / 2, y / 2 + 16, Math.min(470, (y - 40) / 2.1), claro);
    }
    if (foto && arte.credito) { c.font = '600 22px Nunito'; c.textAlign = 'right'; c.fillStyle = molde === 'quadro' ? apoio : '#fff'; if (molde !== 'quadro') { c.shadowColor = 'rgba(10,22,51,.9)'; c.shadowBlur = 10; } c.fillText(`Foto: ${arte.credito.nome} / ${arte.credito.fonte}`.slice(0, 90), L - (molde === 'quadro' ? M : 32), molde === 'quadro' ? pe - 78 : 46); c.shadowBlur = 0; c.textAlign = 'left'; }
    c.fillStyle = tinta; escrever(c, M, y, t, 800);
    if (s) { c.fillStyle = apoio; escrever(c, M, y + t.alto + 22, s, 600); }
  } else {
    const p = paginas[n - 1], t = caber(c, p.titulo || ' ', 800, 88, 46, largura, 290, 1.08), corpo = caber(c, p.texto, 600, 54, 30, largura, pe - 110 - (570 + t.alto + 32), 1.34);
    // Texto curto desce e abre espaço para a imagem.
    const y = Math.max(570, Math.min(760, pe - 150 - t.alto - 32 - corpo.alto)), f = y - 145;
    if (foto) {
      // Cada página mostra outro pedaço da mesma foto.
      c.save(); onda(c, f, 0); c.lineTo(L, 0); c.lineTo(0, 0); c.closePath(); c.clip();
      cobrir(c, foto, 0, 0, L, f + 140, [0.1, 0.9, 0.5, 0.2, 0.8][n % 5], [0.35, 0.6, 0.2, 0.75, 0.5][n % 5], 1.5);
      const g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, 'rgba(10,22,51,.62)'); g.addColorStop(0.75, 'rgba(10,22,51,.08)'); c.fillStyle = g; c.fillRect(0, 0, L, f + 160); c.restore();
      fita(c, f);
    } else { if (!claro) brilho(c, L - 250, 240, 420, 'rgba(31,90,228,.5)'); nuvem(c, arte.desenho || 'medidor', L - 300, f / 2 + 60, 250, claro, 0.34 + n * 0.5, 0.85); }
    c.fillStyle = foto ? '#fff' : claro ? '#1f5ae4' : '#22cbea'; c.font = '900 250px Nunito'; c.textBaseline = 'alphabetic'; c.fillText(String(n), M - 8, 330);
    c.fillStyle = tinta;
    escrever(c, M, y, t, 800);
    c.fillStyle = apoio;
    escrever(c, M, y + t.alto + 32, corpo, 600);
  }
  if (logo) { const w = 250; c.drawImage(logo, M, pe - 62, w, (w * 445) / 1751); }
  if (paginas.length) for (let i = 0; i <= paginas.length; i++) { const x = L - M - (paginas.length - i) * 30; c.fillStyle = i === n ? (claro ? '#1f5ae4' : '#22cbea') : claro ? '#b9c7de' : '#46598a'; c.beginPath(); c.arc(x, pe - 32, i === n ? 10 : 7, 0, 7); c.fill(); }
  tela.width = L; tela.height = A;
  tela.getContext('2d')!.drawImage(rascunho, 0, 0);
};
