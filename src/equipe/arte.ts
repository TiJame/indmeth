// Arte das publicações: 1080 x 1350, desenhada no navegador com os mesmos pontos do site.
import { DIA, mescla, preparar, type NomeFigura } from '../lib/pontos';

export interface Capa { titulo: string; apoio: string }
export interface Arte { capa_pt?: Capa; capa_en?: Capa; desenho?: string; cena?: string; fundo?: 'pontos' | 'foto'; tom?: 'noite' | 'claro'; busca?: string; credito?: { nome: string; link: string; fonte: string; pagina: string } }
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
const cobrir = (c: CanvasRenderingContext2D, i: HTMLImageElement) => { const k = Math.max(L / i.width, A / i.height); c.drawImage(i, (L - i.width * k) / 2, (A - i.height * k) / 2, i.width * k, i.height * k); };

/** Página 0 é a capa. */
export const desenhar = async (tela: HTMLCanvasElement, arte: Arte, capa: Capa, paginas: Folha[], n: number, fundo: string) => {
  await Promise.all([600, 800, 900].map((p) => document.fonts.load(`${p} 40px Nunito`, 'Ação')));
  const foto = arte.fundo === 'foto' && fundo ? await abrir(fundo) : null;
  const claro = arte.tom === 'claro' && !(foto && !n), logo = await abrir(claro ? '/marca/logo.svg' : '/marca/logo-claro.svg');
  const rascunho = document.createElement('canvas'); rascunho.width = L; rascunho.height = A;
  const c = rascunho.getContext('2d')!;
  const tinta = claro ? '#0a1633' : '#fff', apoio = claro ? '#33456f' : '#cfdaf2', largura = L - M * 2;
  c.fillStyle = claro ? '#fff' : '#0a1633'; c.fillRect(0, 0, L, A);
  const pe = A - M;
  if (!n) {
    c.fillStyle = tinta;
    const t = caber(c, capa.titulo || ' ', 800, 92, 50, largura, 400, 1.08), s = capa.apoio ? caber(c, capa.apoio, 600, 40, 28, largura, 160, 1.3) : null;
    const y = pe - 74 - 46 - (s ? s.alto + 22 : 0) - t.alto;
    if (foto) {
      cobrir(c, foto);
      const g = c.createLinearGradient(0, A * 0.18, 0, y + 120);
      g.addColorStop(0, 'rgba(10,22,51,0)'); g.addColorStop(1, 'rgba(10,22,51,.93)');
      c.fillStyle = g; c.fillRect(0, 0, L, A);
    } else nuvem(c, arte.desenho || 'medidor', L / 2, y / 2 + 10, Math.min(400, (y - 60) / 2.35), claro);
    if (foto && arte.credito) { c.font = '600 22px Nunito'; c.textAlign = 'right'; c.fillStyle = '#fff'; c.shadowColor = 'rgba(10,22,51,.9)'; c.shadowBlur = 10; c.fillText(`Foto: ${arte.credito.nome} / ${arte.credito.fonte}`.slice(0, 90), L - 32, 46); c.shadowBlur = 0; c.textAlign = 'left'; }
    c.fillStyle = tinta; escrever(c, M, y, t, 800);
    if (s) { c.fillStyle = apoio; escrever(c, M, y + t.alto + 22, s, 600); }
  } else {
    const p = paginas[n - 1];
    nuvem(c, arte.desenho || 'medidor', L - 260, 262, 190, claro, 0.34 + n * 0.5, 0.5);
    c.fillStyle = claro ? '#1f5ae4' : '#22cbea'; c.font = '900 190px Nunito'; c.textBaseline = 'alphabetic'; c.fillText(String(n), M - 6, 330);
    c.fillStyle = tinta;
    const t = caber(c, p.titulo || ' ', 800, 80, 46, largura, 280, 1.1);
    escrever(c, M, 520, t, 800);
    c.fillStyle = apoio;
    escrever(c, M, 520 + t.alto + 34, caber(c, p.texto, 600, 50, 30, largura, pe - 110 - (520 + t.alto + 34), 1.36), 600);
  }
  if (logo) { const w = 250; c.drawImage(logo, M, pe - 62, w, (w * 445) / 1751); }
  if (paginas.length) for (let i = 0; i <= paginas.length; i++) { const x = L - M - (paginas.length - i) * 30; c.fillStyle = i === n ? (claro ? '#1f5ae4' : '#22cbea') : claro ? '#b9c7de' : '#46598a'; c.beginPath(); c.arc(x, pe - 32, i === n ? 10 : 7, 0, 7); c.fill(); }
  tela.width = L; tela.height = A;
  tela.getContext('2d')!.drawImage(rascunho, 0, 0);
};
