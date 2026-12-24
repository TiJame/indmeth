// Desenho do caminho de um pedido. Usado na geração da página e, depois, no navegador.
export type Local = 'escritorio' | 'pedido' | 'estoque' | 'producao' | 'qualidade' | 'expedicao';
export type Nomes = Record<Local, string>;
type Ponto = [number, number];

const lugar: Record<Local, Ponto> = {
  escritorio: [0.5, 0.13], pedido: [0.06, 0.5], estoque: [0.27, 0.82],
  producao: [0.5, 0.6], qualidade: [0.74, 0.82], expedicao: [0.94, 0.5],
};
const [o, p, e, m, q, x]: Local[] = ['escritorio', 'pedido', 'estoque', 'producao', 'qualidade', 'expedicao'];
const hoje = [p, o, e, o, e, m, o, m, q, o, m, q, o, x, o];
const depois = [p, e, m, q, x];
export const passagensHoje = hoje.length - 1;
export const passagensDepois = depois.length - 1;
export const N = 420;

const trilha = (seq: Local[], curva: number, L: number, A: number): Ponto[] =>
  Array.from({ length: N + 1 }, (_, i) => {
    const u = (i / N) * (seq.length - 1);
    const k = Math.min(Math.floor(u), seq.length - 2);
    const f = u - k;
    const [x0, y0] = [lugar[seq[k]][0] * L, lugar[seq[k]][1] * A];
    const [x1, y1] = [lugar[seq[k + 1]][0] * L, lugar[seq[k + 1]][1] * A];
    const d = Math.hypot(x1 - x0, y1 - y0) || 1;
    const c = curva * (((k * 37) % 5) - 2) * Math.min(46, d * 0.16) * Math.sin(Math.PI * f);
    return [x0 + (x1 - x0) * f - ((y1 - y0) / d) * c, y0 + (y1 - y0) * f + ((x1 - x0) / d) * c];
  });

export const trilhas = (L: number, A: number) => ({ a: trilha(hoje, 1, L, A), b: trilha(depois, 0, L, A) });

/** t vai de 0 (hoje) a 1 (com método). */
export const mistura = ({ a, b }: ReturnType<typeof trilhas>, t: number): Ponto[] => {
  const s = t * t * (3 - 2 * t);
  return a.map((v, i) => [v[0] + (b[i][0] - v[0]) * s, v[1] + (b[i][1] - v[1]) * s]);
};
export const caminho = (pts: Ponto[]) => 'M' + pts.map((v) => `${v[0].toFixed(1)} ${v[1].toFixed(1)}`).join('L');

export const desenho = (nomes: Nomes, L: number, A: number, t: number) => {
  const pts = mistura(trilhas(L, A), t);
  const [w, h] = L < 600 ? [78, 34] : [120, 46];
  const [ox, oy] = [lugar[o][0] * L, lugar[o][1] * A];
  const rede = depois.map((k) => `M${ox} ${oy}L${lugar[k][0] * L} ${lugar[k][1] * A}`).join('');
  const caixas = (Object.keys(lugar) as Local[]).map((k) => {
    const cx = Math.min(Math.max(lugar[k][0] * L, w / 2 + 1), L - w / 2 - 1);
    const y = lugar[k][1] * A - h / 2;
    return `<rect x="${cx - w / 2}" y="${y}" width="${w}" height="${h}" rx="${h / 2}"/><text x="${cx}" y="${y + h / 2 + 5}">${nomes[k]}</text>`;
  }).join('');
  return `<defs><linearGradient id="cor-caminho" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${L}" y2="0"><stop stop-color="#1d3a8c"/><stop offset=".45" stop-color="#1f5ae4"/><stop offset="1" stop-color="#02b2d4"/></linearGradient></defs><path class="rede" style="opacity:${t * 0.6}" d="${rede}"/><path class="fita" stroke-width="${3 + t * 9}" d="${caminho(pts)}"/>${caixas}<circle class="ponto" r="11" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`;
};
