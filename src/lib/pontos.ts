// Desenhos feitos de pontos: formas, figuras prontas e o relógio que anima tudo.
export type V = [number, number, number];
/** x, y, z e luz (0 azul, 1 ciano). */
export type P = [number, number, number, number];
export interface Figura { pontos: P[]; linhas: V[][]; pontas?: boolean }

export const sorteio = (semente: number) => () => (semente = (semente * 16807) % 2147483647) / 2147483647;
export const suave = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

// ---------- formas ----------
const passo = (a: number, b: number, e = 0.043) => { const n = Math.max(1, Math.round(Math.abs(b - a) / e)); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); };
/** Só as faces que aparecem: frente, topo e lados. */
export const caixa = (f: P[], x: number, y: number, z: number, w: number, h: number, d: number, l = 0, e = 0.043) => {
  const X = passo(x - w / 2, x + w / 2, e), Y = passo(y, y + h, e), Z = passo(z - d / 2, z + d / 2, e).slice(0, -1);
  for (const a of X) { for (const b of Y) f.push([a, b, z + d / 2, l]); for (const q of Z) f.push([a, y + h, q, l]); }
  for (const b of Y.slice(0, -1)) for (const q of Z) f.push([x - w / 2, b, q, l], [x + w / 2, b, q, l]);
};
export const linha = (f: P[], a: V, b: V, l = 1, n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.03))) => {
  for (let i = 0; i <= n; i++) f.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, a[2] + ((b[2] - a[2]) * i) / n, l]);
};
export const roda = (f: P[], x: number, y: number, z: number, r: number, l = 1, e = 0.032) => {
  const n = Math.round((r * 6.283) / e);
  for (let i = 0; i < n; i++) f.push([x + Math.cos((i / n) * 6.283) * r, y + Math.sin((i / n) * 6.283) * r, z, l]);
};
export const plano = (f: P[], x: number, y: number, z: number, w: number, h: number, l = 0, e = 0.05) => {
  for (const a of passo(x - w / 2, x + w / 2, e)) for (const b of passo(y, y + h, e)) f.push([a, b, z, l]);
};
export const moldura = (f: P[], x: number, y: number, z: number, w: number, h: number, l = 0) => {
  const [a, b] = [x - w / 2, x + w / 2];
  linha(f, [a, y, z], [b, y, z], l); linha(f, [a, y + h, z], [b, y + h, z], l); linha(f, [a, y, z], [a, y + h, z], l); linha(f, [b, y, z], [b, y + h, z], l);
};
const visto = (f: P[], x: number, y: number, z: number, s: number) => {
  for (const o of [0, 0.03]) { linha(f, [x - s, y - o, z], [x - s * 0.3, y - s * 0.7 - o, z]); linha(f, [x - s * 0.3, y - s * 0.7 - o, z], [x + s, y + s * 0.8 - o, z]); }
};
const esfera = (f: P[], n: number, r: number, x = 0, y = 0, z = 0, alto = 1, l = 0) => {
  for (let i = 0; i < n; i++) { const h = 1 - (2 * (i + 0.5)) / n, a = i * 2.399963, q = Math.sqrt(1 - h * h); f.push([x + q * Math.cos(a) * r, y + h * r * alto, z + q * Math.sin(a) * r, l]); }
};
const tubo = (f: P[], x: number, y: number, z: number, r: number, h: number, l = 0) => {
  const n = Math.round((r * 6.283) / 0.055);
  for (const b of passo(y, y + h, 0.055)) for (let i = 0; i < n; i++) f.push([x + Math.cos((i / n) * 6.283) * r, b, z + Math.sin((i / n) * 6.283) * r, l]);
  for (const q of [0.35, 0.68]) for (let i = 0; i < n * q; i++) f.push([x + Math.cos((i / n / q) * 6.283) * r * q, y + h, z + Math.sin((i / n / q) * 6.283) * r * q, l]);
};
const engrenagem = (f: P[], x: number, y: number, r: number, dentes: number, giro: number, l = 0) => {
  const n = Math.round((r * 6.283) / 0.03);
  for (const z of [-0.1, -0.035, 0.035, 0.1]) for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283, d = Math.cos(a * dentes + giro) > 0 ? 0.13 : 0;
    f.push([x + Math.cos(a) * (r + d), y + Math.sin(a) * (r + d), z, l]);
  }
  // Laterais dos dentes, para a borda ficar contínua.
  for (let k = 0; k < dentes * 2; k++) for (const z of [-0.1, 0, 0.1]) for (const d of [0.03, 0.065, 0.1]) {
    const a = ((k + 0.5) * Math.PI - giro) / dentes;
    f.push([x + Math.cos(a) * (r + d), y + Math.sin(a) * (r + d), z, l]);
  }
  for (const q of [0.3, 0.36, 0.76, 0.84]) roda(f, x, y, 0.1, r * q, q < 0.5 ? 1 : l, 0.04);
};
const arco = (a: V, b: V, alto: number, fundo = 0): V[] => Array.from({ length: 49 }, (_, i) => {
  const t = i / 48, s = Math.sin(t * Math.PI);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + s * alto, a[2] + (b[2] - a[2]) * t + s * fundo];
});

// ---------- figuras ----------
const figura = (faz: (f: P[]) => V[][] | void, pontas = true): Figura => { const pontos: P[] = []; const linhas = faz(pontos) || []; return { pontos, linhas, pontas }; };

const quadros = {
  // Compromissos
  ordem: () => {
    const ac = sorteio(7);
    const F = 7;
    const via = (k: number, z: number): [number, number] => [(k - (F - 1) / 2) * 0.2, (z - 1) * 0.42];
    return figura((f) => {
      for (let i = 0; i < F * 90; i++) { const k = i % F, z = Math.floor(i / F) % 3, [y, q] = via(k, z); f.push([-0.1 + (Math.floor(i / (F * 3)) / 29) * 1.15, y, q, z === 1 && k % 2 === 0 ? 1 : 0]); }
      while (f.length < 1150) { const u = ac(), q = 1 - u, s = 0.2 + q * 0.8, [y, z] = via(Math.floor(ac() * F), Math.floor(ac() * 3)); f.push([-1.12 + u * 1.02, y * (1 - q * 0.6) + (ac() - 0.5) * 1.7 * s * q, z * (1 - q * 0.6) + (ac() - 0.5) * 1.5 * s * q, 0]); }
      return [0, 2, 4, 6].map((k) => {
        const [y, z] = via(k, 1), a = (ac() - 0.5) * 1.3, m = (ac() - 0.5) * 1.1;
        return Array.from({ length: 49 }, (_, i): V => { const x = -1 + (i / 48) * 2.05, s = Math.min(1, (x + 1) / 0.95), e = suave(s); return [x, (a * (1 - s) + m * Math.sin(s * Math.PI * 1.5) * (1 - s)) * (1 - e) + y * e, z]; });
      });
    });
  },
  pessoa: () => figura((f) => {
    esfera(f, 300, 0.27, 0.42, 0.42, 0, 1.14, 1);
    for (let i = 0; i < 560; i++) { const a = i * 2.399963, h = (i + 0.5) / 560, r = h ** 0.42; f.push([0.42 + Math.cos(a) * (0.12 + 0.5 * r), 0.02 - h * 0.72, Math.sin(a) * (0.1 + 0.26 * r), 1]); }
    caixa(f, -0.7, -0.12, 0, 0.44, 0.44, 0.44, 0, 0.088);
    return [0.34, 0.1, -0.12].map((_, j) => Array.from({ length: 49 }, (_, i): V => { const t = i / 48, s = Math.sin(t * Math.PI); return [-0.46 + t * 0.72, (0.1 - (j - 1) * 0.1) * (1 - t) + (0.42 + (1 - j) * 0.09) * t + s * (0.34 - j * 0.13), s * 0.12]; }));
  }),
  dentro: () => figura((f) => {
    for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) for (let d = 0; d < 7; d++) if ([a, b, d].some((v) => v === 0 || v === 6)) f.push([(a - 3) * 0.105, (b - 3) * 0.105, (d - 3) * 0.105, 1]);
    esfera(f, 880, 0.95);
    return ([[0.3, 0], [1.35, 1], [2.4, 2]] as const).map(([inc, o]) => Array.from({ length: 97 }, (_, i): V => { const t = (i / 96) * 6.2832 + o, y = Math.sin(t) * 0.68; return [Math.cos(t) * 0.68, y * Math.cos(inc), y * Math.sin(inc)]; }));
  }, false),
  meta: () => figura((f) => {
    const altos = [0.28, 0.37, 0.56, 0.74, 1.02, 1.3];
    altos.forEach((h, i) => caixa(f, -0.82 + i * 0.35, -0.74, 0, 0.21, h, 0.21, i === 5 ? 1 : 0, 0.07));
    const topo = altos.map((h, i): V => [-0.82 + i * 0.35, -0.62 + h, 0]);
    return [topo.slice(0, -1).flatMap((a, i) => Array.from({ length: 12 }, (_, k): V => { const t = k / 12, b = topo[i + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * suave(t), 0]; })).concat([topo[5]])];
  }),
  // Processos
  apontamento: () => figura((f) => {
    // Celular com o registro conferido; o turno aparece no painel ao lado.
    caixa(f, -0.62, -0.62, -0.06, 0.62, 1.22, 0.1, 0, 0.056);
    moldura(f, -0.62, -0.5, 0.03, 0.5, 0.98, 0);
    [0.3, 0.14].forEach((y, i) => linha(f, [-0.8, y, 0.05], [i ? -0.56 : -0.46, y, 0.05]));
    visto(f, -0.62, -0.18, 0.05, 0.15);
    [0.34, 0.58, 0.46, 0.86].forEach((h, i) => caixa(f, 0.2 + i * 0.28, -0.62, 0, 0.17, h, 0.17, i === 3 ? 1 : 0, 0.057));
    return [0.34, 0.58, 0.46, 0.86].map((h, i) => arco([-0.32, 0.12 - i * 0.04, 0.04], [0.2 + i * 0.28, -0.54 + h, 0], 0.62 - i * 0.05, 0.1));
  }),
  compras: () => figura((f) => {
    // Balança: propostas diferentes pesadas na mesma base.
    for (const o of [-0.03, 0, 0.03]) { linha(f, [o, -0.66, 0], [o, 0.62, 0], 0); linha(f, [-0.86, 0.6 + o, 0], [0.86, 0.6 + o, 0], 0); }
    tubo(f, 0, -0.74, 0, 0.3, 0.08); esfera(f, 60, 0.08, 0, 0.7, 0, 1, 1);
    for (const x of [-0.78, 0.78]) {
      for (const a of [-0.28, 0.28]) linha(f, [x, 0.57, 0], [x + a, -0.16, 0], 0);
      for (const r of [0.12, 0.2, 0.28, 0.34]) for (let i = 0; i < r * 110; i++) { const a = (i / (r * 110)) * 6.283; f.push([x + Math.cos(a) * r, -0.17, Math.sin(a) * r, 0]); }
    }
    caixa(f, -0.88, -0.13, 0, 0.2, 0.2, 0.2, 0, 0.05); caixa(f, -0.64, -0.13, 0, 0.16, 0.3, 0.16, 0, 0.05); caixa(f, 0.78, -0.13, 0, 0.32, 0.36, 0.26, 1, 0.05);
    return [arco([-0.88, 0.1, 0], [0.7, 0.26, 0], 0.72, 0.3), arco([-0.64, 0.2, 0], [0.78, 0.26, 0], 0.5, 0.3), arco([-0.76, -0.2, 0.2], [0.84, -0.2, 0.2], -0.44, 0.2)];
  }),
  manutencao: () => figura((f) => {
    engrenagem(f, -0.32, -0.1, 0.5, 10, 0); engrenagem(f, 0.62, 0.36, 0.28, 6, 1.9, 1);
    return [[0.74, 0], [0.74, 3.14]].map(([r, o]) => Array.from({ length: 49 }, (_, i): V => { const a = o + (i / 48) * 2.3; return [-0.32 + Math.cos(a) * r, -0.1 + Math.sin(a) * r, 0]; })).concat([Array.from({ length: 49 }, (_, i): V => { const a = 2.4 - (i / 48) * 4.4; return [0.62 + Math.cos(a) * 0.5, 0.36 + Math.sin(a) * 0.5, 0]; })]);
  }),
  qualidade: () => figura((f) => {
    // Lupa que encontra, entre as peças, a que saiu do padrão.
    for (let i = 0; i < 5; i++) for (let k = 0; k < 2; k++) caixa(f, -0.84 + i * 0.42, -0.74, k * -0.42 + 0.1, 0.24, 0.24, 0.24, i === 2 && k === 0 ? 1 : 0, 0.06);
    for (const z of [-0.03, 0.03]) for (const r of [0.44, 0.475, 0.51]) roda(f, -0.08, 0.3, z, r, 0, 0.036);
    for (const o of [-0.045, 0, 0.045]) for (const z of [-0.03, 0.03]) linha(f, [0.29 + o, -0.06 + o, z], [0.68 + o, -0.42 + o, z], 0);
    visto(f, -0.08, 0.31, 0, 0.22);
    return [arco([0, -0.46, 0.1], [-0.08, 0.1, 0.02], 0, 0.3), Array.from({ length: 73 }, (_, i): V => [-0.08 + Math.cos((i / 72) * 6.283) * 0.36, 0.3 + Math.sin((i / 72) * 6.283) * 0.36, 0.02])];
  }, false),
  procedimentos: () => figura((f) => {
    // Livro aberto: a resposta sobe com a linha de onde saiu.
    for (const l of [-1, 1]) {
      for (const a of passo(0.02, 0.92, 0.05)) for (const b of passo(-0.42, 0.42, 0.06)) f.push([l * a, -0.52 + Math.sin(a * 3.1) * 0.13, b, 0]);
      for (const c of [1, 2, 3]) for (const a of passo(0.02, 0.92, 0.04)) f.push([l * a, -0.52 + Math.sin(a * 3.1) * 0.13 - c * 0.045, 0.42, 0]);
      for (const b of [-0.24, -0.08, 0.08, 0.24]) for (const a of passo(0.16, b === 0.24 ? 0.5 : 0.78, 0.032)) f.push([l * a, -0.5 + Math.sin(a * 3.1) * 0.13, b, l > 0 && b < 0 ? 1 : 0]);
    }
    moldura(f, 0, 0.2, 0, 1.1, 0.56, 0); linha(f, [-0.12, 0.2, 0], [-0.2, 0.06, 0], 0); linha(f, [-0.2, 0.06, 0], [0.04, 0.2, 0], 0);
    for (const y of [0.6, 0.48]) linha(f, [-0.42, y, 0.02], [y > 0.5 ? 0.1 : -0.02, y, 0.02]);
    visto(f, 0.32, 0.5, 0.02, 0.13);
    return [arco([0.5, -0.36, -0.1], [0.44, 0.2, 0], 0.05, 0.3), arco([0.7, -0.38, -0.2], [0.54, 0.32, 0], 0.1, 0.35), arco([-0.5, -0.36, 0], [-0.44, 0.2, 0], 0.05, 0.3)];
  }),
  relatorio: () => figura((f) => {
    // Três sistemas que alimentam uma folha só.
    [0.42, -0.1, -0.62].forEach((y, i) => tubo(f, -0.82, y, 0, 0.22, 0.32, i === 1 ? 1 : 0));
    plano(f, 0.62, -0.62, -0.08, 0.86, 1.3); moldura(f, 0.54, -0.68, 0.06, 0.88, 1.32, 0);
    [0.46, 0.34].forEach((y, i) => linha(f, [0.2, y, 0.07], [i ? 0.58 : 0.82, y, 0.07]));
    [0.2, 0.36, 0.28, 0.52].forEach((h, i) => plano(f, 0.27 + i * 0.18, -0.52, 0.08, 0.09, h, i === 3 ? 1 : 0, 0.034));
    return [0.6, 0.06, -0.46].map((y, i) => arco([-0.58, y, 0], [0.1, 0.24 - i * 0.24, 0.06], 0.1 - i * 0.08, 0.15));
  }),
  // Soluções
  medidor: () => figura((f) => {
    // Medidor com o ponteiro na faixa boa.
    for (const r of [0.8, 0.86, 0.92]) for (let i = 0; i <= 96; i++) { const a = Math.PI * (1 - i / 96); f.push([Math.cos(a) * r, Math.sin(a) * r - 0.4, 0, i > 66 ? 1 : 0]); }
    for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 - i / 10); linha(f, [Math.cos(a) * 0.68, Math.sin(a) * 0.68 - 0.4, 0], [Math.cos(a) * 0.76, Math.sin(a) * 0.76 - 0.4, 0], i > 6 ? 1 : 0, 3); }
    const p = Math.PI * 0.22;
    for (const o of [-0.02, 0.02]) linha(f, [o, -0.4, 0.06], [Math.cos(p) * 0.6, Math.sin(p) * 0.6 - 0.4, 0.06]);
    esfera(f, 90, 0.09, 0, -0.4, 0.05, 1, 1);
    [0.16, 0.24, 0.2, 0.32].forEach((h, i) => caixa(f, -0.42 + i * 0.28, -0.84, 0.1, 0.16, h, 0.16, i === 3 ? 1 : 0, 0.05));
    return [Array.from({ length: 49 }, (_, i): V => { const a = Math.PI - (i / 48) * (Math.PI - p); return [Math.cos(a) * 1.02, Math.sin(a) * 1.02 - 0.4, 0]; })];
  }),
  quadro: () => figura((f) => {
    // Quadro de gestão, com a equipe em volta.
    moldura(f, 0, -0.22, 0, 1.7, 1.02, 0); moldura(f, 0, -0.18, 0.02, 1.62, 0.94, 0);
    for (const x of [-0.6, 0.6]) linha(f, [x, -0.22, 0], [x * 1.12, -0.8, 0], 0);
    [0.2, 0.32, 0.26, 0.44].forEach((h, i) => plano(f, -0.62 + i * 0.15, -0.08, 0.02, 0.08, h, i === 3 ? 1 : 0, 0.036));
    for (const y of [0.6, 0.48, 0.36]) linha(f, [0.12, y, 0.02], [y === 0.36 ? 0.42 : 0.66, y, 0.02], y === 0.6 ? 1 : 0);
    visto(f, 0.4, 0.1, 0.02, 0.14);
    for (const x of [-0.62, 0, 0.62]) { esfera(f, 46, 0.085, x, -0.42, 0.55, 1.1, x ? 0 : 1); for (let i = 0; i < 70; i++) { const a = i * 2.399963, h = (i + 0.5) / 70; f.push([x + Math.cos(a) * 0.17 * h ** 0.45, -0.56 - h * 0.24, 0.55 + Math.sin(a) * 0.1 * h ** 0.45, x ? 0 : 1]); } }
    return [[-0.18, 0.26, 0], [0.42, 0.5, 0], [0.4, 0.1, 0]].map((v, i) => arco([-0.62 + i * 0.62, -0.34, 0.55], v as V, 0.1, 0.25));
  }),
  equipe: () => figura((f) => {
    // Três pessoas e o mesmo jeito de fazer.
    for (const [x, z, s, l] of [[-0.62, -0.1, 0.8, 0], [0.62, -0.1, 0.8, 0], [0, 0.25, 1, 1]]) {
      esfera(f, Math.round(150 * s), 0.17 * s, x, 0.26 * s - 0.02, z, 1.14, l);
      for (let i = 0; i < 230 * s; i++) { const a = i * 2.399963, h = (i + 0.5) / (230 * s), r = h ** 0.42; f.push([x + Math.cos(a) * (0.08 + 0.3 * r) * s, (0.02 - h * 0.6) * s - 0.04, z + Math.sin(a) * (0.06 + 0.16 * r) * s, l]); }
    }
    return [arco([-0.62, 0.44, -0.1], [0, 0.56, 0.25], 0.26), arco([0, 0.56, 0.25], [0.62, 0.44, -0.1], 0.26), arco([0.62, 0.44, -0.1], [-0.62, 0.44, -0.1], 0.42, -0.3)];
  }),
  estoque: () => figura((f) => {
    // Pallet que abastece a linha, com o próximo já a caminho.
    for (const [x, y] of [[-0.66, -0.7], [-0.28, -0.7], [-0.66, -0.32], [-0.28, -0.32], [-0.47, 0.06]]) caixa(f, x, y, 0, 0.34, 0.34, 0.34, y > 0 ? 1 : 0, 0.068);
    for (let i = 0; i < 3; i++) caixa(f, 0.32 + i * 0.32, -0.62, 0, 0.2, 0.2, 0.2, i === 0 ? 1 : 0, 0.05);
    for (const z of [-0.16, 0, 0.16]) linha(f, [0.12, -0.67, z], [1.12, -0.67, z], 0);
    return [arco([-0.47, 0.42, 0], [0.32, -0.38, 0], 0.5, 0.2), arco([0.96, -0.38, 0], [-0.28, 0.06, 0], 0.8, -0.3)];
  }),
  rede: () => figura((f) => {
    // Pontos da fábrica ligados a um dado só.
    esfera(f, 330, 0.27, 0, 0, 0, 1, 1);
    const nos = Array.from({ length: 7 }, (_, i): V => { const a = (i / 7) * 6.283 + 0.4; return [Math.cos(a) * 0.92, Math.sin(a) * 0.72, Math.sin(a * 2) * 0.35]; });
    nos.forEach((n, i) => { if (i % 2) caixa(f, n[0], n[1] - 0.11, n[2], 0.22, 0.22, 0.22, 0, 0.055); else esfera(f, 80, 0.13, ...n); });
    return nos.map((n) => arco([n[0] * 0.85, n[1] * 0.85, n[2] * 0.85], [n[0] * 0.28, n[1] * 0.32, n[2] * 0.3], 0.06, 0.1));
  }),
  // Transformação digital e etapas
  papel: () => figura((f) => {
    // Pilha de papel: o registro existe, mas fica parado.
    for (let k = 0; k < 7; k++) { const g = (k % 3) * 0.05 - 0.05; moldura(f, g, -0.66 + k * 0.02, -0.3 + k * 0.1, 0.98, 1.28, 0); }
    [0.44, 0.3, 0.16, 0.02].forEach((y, i) => { moldura(f, -0.32, y - 0.04, 0.34, 0.08, 0.08, i < 2 ? 1 : 0); linha(f, [-0.18, y, 0.34], [i % 2 ? 0.2 : 0.34, y, 0.34], 0); });
    linha(f, [-0.36, -0.34, 0.34], [0.08, -0.34, 0.34], 0);
    return [arco([-0.32, 0.52, 0.34], [0.34, 0.44, 0.34], 0.16, 0.2)];
  }),
  raiox: () => figura((f) => {
    // O processo visto por dentro: tempo de trabalho e tempo de espera.
    for (let i = 0; i < 6; i++) caixa(f, -0.9 + i * 0.36, -0.7, 0, 0.24, [0.2, 0.5, 0.24, 0.66, 0.2, 0.32][i], 0.24, i % 2 ? 0 : 1, 0.06);
    for (const z of [-0.03, 0.03]) for (const r of [0.38, 0.42, 0.46]) roda(f, 0.12, 0.34, z, r, 0, 0.036);
    for (const o of [-0.04, 0, 0.04]) linha(f, [0.45 + o, 0.02 + o, 0], [0.82 + o, -0.34 + o, 0], 0);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; linha(f, [0.12 + Math.cos(a) * 0.27, 0.34 + Math.sin(a) * 0.27, 0], [0.12 + Math.cos(a) * 0.32, 0.34 + Math.sin(a) * 0.32, 0], 1, 2); }
    linha(f, [0.12, 0.34, 0.02], [0.12, 0.55, 0.02]); linha(f, [0.12, 0.34, 0.02], [0.27, 0.26, 0.02]);
    return [Array.from({ length: 73 }, (_, i): V => { const x = -1 + (i / 72) * 2; return [x, -0.76 + Math.max(0, Math.sin(i * 0.52)) * 0.05, 0.3]; })];
  }),
} satisfies Record<string, () => Figura>;
export type NomeFigura = keyof typeof quadros;

export const N = 1200;
/** Mesma quantidade de pontos em todas, para uma virar a outra. O que sobra vira piso. */
export const preparar = (nome: NomeFigura): Figura => {
  const g = quadros[nome]();
  const ac = sorteio(41);
  const f = g.pontos;
  while (f.length > N) f.splice(Math.floor(ac() * f.length), 1);
  const falta = N - f.length;
  for (let i = 0; i < falta; i++) { const a = i * 2.399963, r = Math.sqrt((i + 0.5) / falta); f.push([Math.cos(a) * r * 1.12, -0.88, Math.sin(a) * r * 0.62, 0]); }
  // Vizinhos continuam vizinhos na figura seguinte: o movimento fica limpo.
  f.sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
  return g;
};

// ---------- animação ----------
/** Desenha só enquanto aparece na tela. Quem pede menos movimento vê o quadro parado. */
export const animar = (tela: HTMLCanvasElement, quadro: (c: CanvasRenderingContext2D, L: number, A: number, dt: number) => void, dorme = () => false) => {
  const c = tela.getContext('2d')!;
  const parado = matchMedia('(prefers-reduced-motion: reduce)');
  let L = 0, A = 0, id = 0, antes = 0, visivel = false;
  const pintar = (dt = 0) => { if (!L || !A) return; c.globalAlpha = 1; c.clearRect(0, 0, L, A); quadro(c, L, A, dt); };
  const rodar = (agora: number) => {
    id = 0;
    if (!visivel || parado.matches) return;
    const dt = Math.min(Math.max(agora - antes, 0) / 1000, 0.05);
    antes = agora;
    // Durante a abertura da logo a cena espera, para não disputar o aparelho com ela.
    if (!document.documentElement.classList.contains('abrindo') && !dorme()) pintar(dt);
    id = requestAnimationFrame(rodar);
  };
  const seguir = () => { if (!id) { antes = performance.now(); id = requestAnimationFrame(rodar); } };
  new ResizeObserver(() => {
    L = tela.clientWidth; A = tela.clientHeight;
    const d = Math.min(devicePixelRatio, 2);
    tela.width = L * d; tela.height = A * d;
    c.setTransform(d, 0, 0, d, 0, 0);
    pintar();
  }).observe(tela);
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) seguir(); }).observe(tela);
  parado.addEventListener('change', seguir);
  document.fonts.ready.then(() => pintar());
  return { parado, pintar };
};

/** Lista que acende um item por vez. Para depois de duas voltas ou quando a pessoa escolhe. */
export const revezar = (itens: HTMLElement[], trocar: (n: number) => void, segundos = 7) => {
  let n = 0, tempo = 0, voltas = 0, auto = true;
  const marcar = () => itens.forEach((b, i) => {
    b.classList.toggle('ativo', i === n);
    if (b.matches('button')) b.setAttribute('aria-pressed', String(i === n));
    b.style.setProperty('--p', i === n && !auto ? '1' : '0');
  });
  const ir = (i: number, pessoa = false) => { if (pessoa) auto = false; const mudou = i !== n; n = i; tempo = 0; marcar(); if (mudou) trocar(n); };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) auto = false;
  itens.forEach((b, i) => {
    if (b.matches('button')) b.addEventListener('click', () => ir(i, true));
    else { b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') ir(i, true); }); b.addEventListener('focusin', () => ir(i, true)); }
  });
  marcar();
  return (dt: number) => {
    if (!auto) return;
    tempo += dt;
    itens[n].style.setProperty('--p', String(Math.min(1, tempo / segundos)));
    if (tempo < segundos) return;
    if (n === itens.length - 1 && ++voltas > 1) { auto = false; marcar(); } else ir((n + 1) % itens.length);
  };
};

/** Acende o item que passa pelo meio da tela. */
export const porRolagem = (itens: HTMLElement[], trocar: (n: number) => void) => {
  let n = -1;
  const ver = () => {
    const linha = innerHeight * 0.58;
    const i = Math.max(0, itens.filter((e) => e.getBoundingClientRect().top < linha).length - 1);
    if (i === n) return;
    n = i;
    itens.forEach((e, k) => e.classList.toggle('ativo', k === i));
    trocar(i);
  };
  addEventListener('scroll', ver, { passive: true });
  addEventListener('resize', ver);
  ver();
};

export const AZUL = [92, 139, 255] as const;
const CIANO = [34, 203, 234] as const;
export const mescla = (l: number) => `rgb(${AZUL.map((v, i) => Math.round(v + (CIANO[i] - v) * l)).join()})`;

/** Ícone vivo: em fundo claro, monta uma vez, descansa e só volta a andar com `vivo`. `alvo` é para onde olha. */
export interface Icone { alvo: number; vivo: boolean }
export const DIA = { ponto: ['#1f5ae4', '#0097b8'], linha: '#1f5ae4', luz: '#02b2d4', ponta: '#0a1633' };
const NOITE = { ponto: ['', ''], linha: '#22cbea', luz: '#a5f3ff', ponta: '#fff' };

/** Uma nuvem de pontos que muda de figura. Fundo escuro; com `icone`, fundo claro. */
export const figuras = (tela: HTMLCanvasElement, nomes: NomeFigura[], itens: HTMLElement[] = [], icone?: Icone) => {
  const cor = icone ? DIA : NOITE;
  const prontas = new Map<number, Figura>();
  const pega = (i: number) => { if (!prontas.has(i)) prontas.set(i, preparar(nomes[i])); return prontas.get(i)!; };
  const ac = sorteio(5);
  const atraso = Array.from({ length: N }, () => ac() * 0.35);
  let para = pega(0), mt = 0, tempo = 0, giro = icone?.alvo ?? 0;
  // Começa solta e se junta.
  let ini = para.pontos.map(([x, y, z, l]): P => [x * 1.25 + (ac() - 0.5) * 1.1, y * 1.15 + (ac() - 0.5) * 1.1, z + (ac() - 0.5), l]);
  const lugar = (i: number): P => {
    const k = suave(mt * 1.35 - atraso[i]), a = ini[i], b = para.pontos[i], v = Math.sin(k * Math.PI) * 0.16;
    return [a[0] + (b[0] - a[0]) * k - (b[1] - a[1]) * v, a[1] + (b[1] - a[1]) * k + (b[0] - a[0]) * v, a[2] + (b[2] - a[2]) * k + v * 0.6, a[3] + (b[3] - a[3]) * k];
  };
  const ir = (n: number) => {
    const nova = pega(n);
    if (nova === para) return;
    ini = Array.from({ length: N }, (_, i) => lugar(i));
    para = nova; mt = 0;
    if (cena.parado.matches) cena.pintar();
  };
  const passo = itens.length ? revezar(itens, ir) : undefined;
  const cena = animar(tela, (c, L, A, dt) => {
    tempo += dt;
    mt = cena?.parado.matches ? 1 : Math.min(1, mt + dt / 1.7);
    if (icone) giro += (icone.alvo - giro) * Math.min(1, dt * 7);
    passo?.(dt);
    const g = Math.min(1.25, Math.max(icone ? 0.4 : 0.62, Math.min(L, A) / 530)), R = Math.min(L / 2.32, A / 2.02);
    // Em desenho pequeno, metade dos pontos: mais leve e mais nítido.
    const salto = icone ? 2 : 1;
    const lon = icone ? giro + Math.sin(tempo * 0.7) * 0.12 : -0.12 + Math.sin(tempo * 0.35) * 0.42, [co, si, ci, sn] = [Math.cos(lon), Math.sin(lon), Math.cos(0.2), Math.sin(0.2)];
    const vira = ([x, y, z]: readonly number[]): V => { const a = x * co + z * si, b = -x * si + z * co, q = y * sn + b * ci, p = 1 + q * 0.13; return [L / 2 + a * R * p, A / 2 - (y * ci - b * sn) * R * p, q]; };
    const pts = Array.from({ length: N / salto }, (_, k): P => { const o = lugar(k * salto); return [...vira(o), o[3]]; }).sort((a, b) => a[2] - b[2]);
    for (const [x, y, z, l] of pts) {
      const f = Math.max(0.16, Math.min(1, 0.62 + z * 0.5));
      c.globalAlpha = Math.min(1, l > 0.5 ? f + 0.15 : f * 0.85);
      c.fillStyle = icone ? cor.ponto[l > 0.5 ? 1 : 0] : mescla(l);
      c.beginPath(); c.arc(x, y, ((icone ? 2.3 : 1.8) + l * 0.75 + z * 0.5) * g, 0, 7); c.fill();
    }
    const forca = Math.max(0, (mt - 0.72) / 0.28);
    if (!forca) return;
    c.lineCap = 'round';
    para.linhas.forEach((l, j) => {
      const n = l.length - 1, cabeca = ((tempo * 0.3 + j * 0.31) % 1.25) * n;
      let a = vira(l[0]);
      for (let k = 0; k < n; k++) {
        const b = vira(l[k + 1]), d = cabeca - k, luz = d >= 0 && d < n * 0.2 ? 1 - d / (n * 0.2) : 0;
        c.globalAlpha = (0.34 + luz * 0.66) * forca; c.strokeStyle = luz ? cor.luz : cor.linha; c.lineWidth = (1.4 + luz * 2.4) * g;
        c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
        a = b;
      }
      if (para.pontas) { c.globalAlpha = forca; c.fillStyle = cor.ponta; c.beginPath(); c.arc(a[0], a[1], 4 * g, 0, 7); c.fill(); }
    });
  }, () => !!icone && !icone.vivo && mt === 1 && Math.abs(icone.alvo - giro) < 0.004);
  return ir;
};
