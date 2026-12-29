// Teia de maturidade em pontos: seis eixos, nota de 1 a 5.
import { animar, mescla } from './pontos';

export const radar = (tela: HTMLCanvasElement, nomes: string[], inicio: number[]) => {
  const n = nomes.length;
  let alvo = inicio, fraco = 0, tempo = 0;
  const v = inicio.map(() => 0.4);
  const cena = animar(tela, (c, L, A, dt) => {
    tempo += dt;
    v.forEach((x, i) => (v[i] = dt || !cena?.parado.matches ? x + (alvo[i] - x) * Math.min(1, dt * 4.5) : alvo[i]));
    const R = Math.min(L * 0.36, A * 0.405), cx = L / 2, cy = A * 0.5, g = Math.max(0.75, Math.min(1.2, R / 200));
    const no = (i: number, q: number) => { const a = ((i % n) / n) * 6.2832 - Math.PI / 2; return [cx + (Math.cos(a) * q * R) / 5, cy + (Math.sin(a) * q * R) / 5]; };
    const bola = (x: number, y: number, r: number) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
    const beira = (i: number, q: (k: number) => number, passo: number, cada: (x: number, y: number, u: number) => void) => {
      const [x0, y0] = no(i, q(i % n)), [x1, y1] = no(i + 1, q((i + 1) % n)), m = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / passo));
      for (let k = 0; k < m; k++) cada(x0 + ((x1 - x0) * k) / m, y0 + ((y1 - y0) * k) / m, (i + k / m) / n);
    };
    // Teia de fundo
    c.fillStyle = mescla(0);
    for (let q = 1; q <= 5; q++) for (let i = 0; i < n; i++) beira(i, () => q, 9 * g, (x, y) => { c.globalAlpha = q === 5 ? 0.6 : 0.3; bola(x, y, 1.1 * g); });
    for (let i = 0; i < n; i++) for (let q = 0.3; q < 5; q += 0.24) { const [x, y] = no(i, q); c.globalAlpha = 0.3; bola(x, y, 1 * g); }
    // Perfil, preenchido por contornos menores
    c.fillStyle = mescla(1);
    for (let f = 0.12; f < 1; f += 0.11) for (let i = 0; i < n; i++) beira(i, (k) => v[k] * f, 10 * g, (x, y) => { c.globalAlpha = 0.12 + f * 0.32; bola(x, y, 1.25 * g); });
    const luz = (tempo * 0.16) % 1;
    for (let i = 0; i < n; i++) beira(i, (k) => v[k], 6.5 * g, (x, y, u) => {
      const d = 1 - Math.min(1, Math.min(Math.abs(u - luz), 1 - Math.abs(u - luz)) * 9);
      c.globalAlpha = 0.95; c.fillStyle = d > 0.25 ? '#d6fbff' : mescla(1); bola(x, y, (1.9 + d * 1.3) * g);
    });
    for (let i = 0; i < n; i++) {
      const [x, y] = no(i, v[i]);
      if (i === fraco) { c.globalAlpha = 0.18 + Math.sin(tempo * 3) * 0.08; c.fillStyle = '#fff'; bola(x, y, 17 * g); }
      c.globalAlpha = 1; c.fillStyle = i === fraco ? '#fff' : mescla(1); bola(x, y, (i === fraco ? 7 : 5) * g);
      const [tx, ty] = no(i, 5.55), lado = Math.abs(tx - cx) < 4 ? 0 : tx < cx ? -1 : 1;
      c.fillStyle = i === fraco ? '#7ff0ff' : '#fff'; c.font = `800 ${L < 460 ? 15 : 18}px Nunito, sans-serif`;
      c.textAlign = lado ? (lado < 0 ? 'right' : 'left') : 'center'; c.textBaseline = 'middle';
      // O nome não passa da borda da tela.
      const w = c.measureText(nomes[i]).width, x0 = tx - lado * 4;
      c.fillText(nomes[i], lado < 0 ? Math.max(w + 2, x0) : lado ? Math.min(L - w - 2, x0) : x0, ty);
    }
  });
  return (notas: number[], menor: number) => { alvo = notas; fraco = menor; if (cena.parado.matches) cena.pintar(); };
};
