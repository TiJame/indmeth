// Funil do método: as etapas entram soltas e, a cada pergunta, parte delas sai.
import { animar, mescla, revezar, sorteio, suave, type V } from './pontos';

const NIVEIS = 6;
/** Altura e raio de cada pergunta. */
const alto = (k: number) => 0.62 - k * 0.27;
const raio = (y: number) => 0.13 + 0.8 * Math.max(0, Math.min(1, (y + 0.8) / 1.42)) ** 1.25;

export const funil = (tela: HTMLCanvasElement, itens: HTMLElement[]) => {
  const ac = sorteio(23);
  // `sai` é a pergunta em que a etapa deixa o processo; 6 chega ao fim.
  const graos = Array.from({ length: 820 }, (_, i) => ({ sai: i % 9 === 8 || i % 9 === 7 ? 6 : Math.floor(ac() * 6), fase: ac(), ang: ac() * 6.283, r: Math.sqrt(ac()), vel: 0.05 + ac() * 0.022, tam: 0.8 + ac() * 0.5 }));
  const parede: V[] = [];
  for (let y = 0.62; y >= -0.8; y -= 0.055) { const n = Math.round(raio(y) * 34); for (let i = 0; i < n; i++) { const a = ((i + (Math.round(y / 0.055) % 2) * 0.5) / n) * 6.283; parede.push([Math.cos(a) * raio(y), y, Math.sin(a) * raio(y)]); } }
  let foco = 0, tempo = 30;
  const acesos: number[] = Array.from({ length: NIVEIS }, (_, i) => (i ? 0 : 1));
  const passo = revezar(itens, (n) => { foco = n; if (cena.parado.matches) { acesos.fill(0); acesos[n] = 1; cena.pintar(); } }, 5);
  const cena = animar(tela, (c, L, A, dt) => {
    tempo += dt;
    passo(dt);
    acesos.forEach((v, i) => (acesos[i] = v + ((i === foco ? 1 : 0) - v) * Math.min(1, dt * 5)));
    const R = Math.min(L / 2.5, A / 2.2), g = Math.min(1.25, Math.max(0.66, R / 250)), giro = tempo * 0.12, ci = Math.cos(0.36), sn = Math.sin(0.36);
    const vira = (x: number, y: number, z: number): V => { const a = x * Math.cos(giro) + z * Math.sin(giro), b = -x * Math.sin(giro) + z * Math.cos(giro), q = y * sn + b * ci, p = 1 + q * 0.12; return [L / 2 + a * R * p, A * 0.47 - (y * ci - b * sn) * R * p, q]; };
    const bola = (x: number, y: number, r: number) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };

    c.fillStyle = mescla(0);
    for (const v of parede) { const [x, y, z] = vira(...v); c.globalAlpha = 0.16 + Math.max(0, z + 0.5) * 0.22; bola(x, y, 1.15 * g); }

    const pontos: [number, number, number, number, number, number][] = [];
    for (const e of graos) {
      const u = (tempo * e.vel + e.fase) % 1;
      // Desce de 1,05 até o fundo; quem sai abre para fora e some.
      const y = 1.06 - u * 2.12, fim = e.sai < NIVEIS ? alto(e.sai) : -9;
      let r: number, yy = y, forca = Math.min(1, u * 12), l = 0;
      const dentro = (h: number) => (h > 0.62 ? raio(0.62) * (1 + (h - 0.62) * 0.5) : raio(h)) * e.r * 0.93;
      if (y > fim) { r = dentro(y); l = e.sai === NIVEIS ? suave((0.5 - y) / 1.1) : 0; if (y < -0.8) forca *= Math.max(0, 1 - (-0.8 - y) / 0.26); }
      else {
        const q = (fim - y) / 0.4;
        if (q > 1) continue;
        r = dentro(fim) + (raio(fim) * (1 - e.r * 0.93) + 0.34) * suave(q * 1.15); yy = fim - q * q * 0.2; forca *= 1 - q; l = acesos[e.sai] * 0.9;
      }
      if (e.sai < NIVEIS && y <= fim) forca *= 0.55 + acesos[e.sai] * 0.45;
      const a = e.ang + (1 - yy) * 0.9, [x, py, z] = vira(Math.cos(a) * r, yy, Math.sin(a) * r);
      pontos.push([x, py, z, l, forca, (1.55 + l * 0.8 + z * 0.5) * e.tam * g]);
    }
    pontos.sort((a, b) => a[2] - b[2]);
    for (const [x, y, z, l, f, t] of pontos) { c.globalAlpha = Math.max(0, Math.min(1, (0.72 + z * 0.4 + l * 0.2) * f)); c.fillStyle = mescla(l); bola(x, y, Math.max(0.3, t)); }

    // Anéis: um por pergunta. O escolhido acende.
    for (let k = 0; k < NIVEIS; k++) {
      const v = acesos[k], y = alto(k), r = raio(y) * (1 + v * 0.03), n = Math.round(r * 120), luz = (tempo * 0.35) % 1;
      for (let i = 0; i < n; i++) {
        const [x, py, z] = vira(Math.cos((i / n) * 6.283) * r, y, Math.sin((i / n) * 6.283) * r);
        const d = 1 - Math.min(1, Math.abs(((i / n - luz + 1.5) % 1) - 0.5) * 7);
        c.globalAlpha = Math.min(1, 0.3 + Math.max(0, z + 0.4) * 0.3 + v * 0.55);
        c.fillStyle = v > 0.5 && d > 0.3 ? '#d6fbff' : mescla(0.25 + v * 0.75);
        bola(x, py, (1.35 + v * (1 + d * 0.9)) * g);
      }
    }
    // O que chega ao fim é o que vale automatizar.
    const [x, y] = vira(0, -1, 0), pulso = 0.5 + Math.sin(tempo * 2) * 0.5;
    c.fillStyle = '#22cbea';
    c.globalAlpha = 0.16; bola(x, y, (19 + pulso * 7) * g);
    c.globalAlpha = 0.95; bola(x, y, 8 * g);
    c.fillStyle = '#fff'; c.globalAlpha = 1; bola(x, y, 3.4 * g);
  });
};
