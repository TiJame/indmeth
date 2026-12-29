// Conta do cronograma: datas, dependências, resumo das etapas, caminho crítico e quanto deveria estar pronto. Sem banco e sem tela.
export type Calendario = 5 | 6 | 7;
export const calendarios = { 5: 'Segunda a sexta', 6: 'Segunda a sábado', 7: 'Todos os dias' } as const;
export type TipoElo = 'TI' | 'II' | 'TT' | 'IT';
export const elos: Record<TipoElo, string> = { TI: 'Começa quando a outra termina', II: 'Começam juntas', TT: 'Terminam juntas', IT: 'Termina quando a outra começa' };
export interface Elo { id: string; tipo: TipoElo; folga: number }
export const prioridades = { 1: 'Urgente', 2: 'Importante', 3: 'Média', 4: 'Baixa' } as const;
/** Uma linha do cronograma. `minimo` é a data antes da qual ela não começa; `inicio` e `fim` saem da conta. */
export interface Linha { id: string; servico: string; pai: string; ordem: number; nome: string; dias: number; minimo: string; pct: number; prioridade: number; depende: string; responsavel: string; nota: string; real_inicio: string; real_fim: string; inicio: string; fim: string }
export interface Calculada extends Linha { nivel: number; numero: string; resumo: boolean; critica: boolean; atrasada: boolean }
export interface Foto { id: string; nome: string; inicio: string; fim: string; dias: number }
export interface Resumo { inicio: string; fim: string; pct: number; plano: number; total: number; feitas: number; atrasadas: number; etapa: string; proxima: string; baseFim: string; /** Dias úteis além da linha de base; negativo é adiantado. */ desvio: number }

const DIA = 86_400_000;
const num = (d: string) => Date.parse(`${d}T12:00:00Z`);
const mais = (d: string, n: number) => new Date(num(d) + n * DIA).toISOString().slice(0, 10);
export const ehData = (d: string) => /^20\d\d-(0[1-9]|1[0-2])-([0-2]\d|3[01])$/.test(d) && !Number.isNaN(num(d)) && mais(d, 0) === d;
export const util = (d: string, c: Calendario) => { const s = new Date(num(d)).getUTCDay(); return c === 7 || (s !== 0 && (c === 6 || s !== 6)); };
/** O próprio dia, se for útil, ou o próximo. */
export const proximoUtil = (d: string, c: Calendario) => { while (!util(d, c)) d = mais(d, 1); return d; };
export const avancar = (d: string, n: number, c: Calendario) => { const passo = n < 0 ? -1 : 1; for (let k = Math.abs(n); k > 0;) { d = mais(d, passo); if (util(d, c)) k--; } return d; };
/** Dias úteis de a até b, contando os dois. */
export const contarUteis = (a: string, b: string, c: Calendario) => { let n = 0; for (let d = a; d <= b; d = mais(d, 1)) if (util(d, c)) n++; return n; };
export const diferenca = (a: string, b: string, c: Calendario) => (a === b ? 0 : a < b ? contarUteis(a, b, c) - (util(a, c) ? 1 : 0) : -(contarUteis(b, a, c) - (util(b, c) ? 1 : 0)));
export const lerElos = (t: string): Elo[] => { try { return JSON.parse(t || '[]'); } catch { return []; } };

export class Ciclo extends Error { constructor() { super('Estas tarefas ficariam esperando uma pela outra.'); } }

/** Devolve as linhas na ordem da tela, com datas, nível e o caminho crítico. Lança `Ciclo` quando a dependência dá a volta. */
export const calcular = (linhas: Linha[], c: Calendario, partida: string, hoje: string): Calculada[] => {
  const por = new Map(linhas.map((l) => [l.id, l])), filhos = new Map<string, Linha[]>();
  for (const l of linhas) { const p = por.has(l.pai) ? l.pai : ''; filhos.set(p, [...(filhos.get(p) ?? []), l]); }
  for (const f of filhos.values()) f.sort((a, b) => a.ordem - b.ordem || a.id.localeCompare(b.id));
  interface Conta { inicio: string; fim: string; dias: number; pct: number; motores: string[] }
  const pronto = new Map<string, Conta>(), indo = new Set<string>();
  const ver = (id: string): Conta => {
    const ja = pronto.get(id);
    if (ja) return ja;
    if (indo.has(id)) throw new Ciclo();
    indo.add(id);
    const l = por.get(id)!, fs = filhos.get(id) ?? [];
    let r: Conta;
    if (fs.length) {
      const xs = fs.map((f) => ver(f.id)), inicio = xs.map((x) => x.inicio).sort()[0], fim = xs.map((x) => x.fim).sort().at(-1)!, peso = xs.reduce((s, x) => s + x.dias, 0);
      r = { inicio, fim, dias: contarUteis(inicio, fim, c), pct: peso ? xs.reduce((s, x) => s + x.pct * x.dias, 0) / peso : xs.reduce((s, x) => s + x.pct, 0) / xs.length, motores: [] };
    } else {
      const dias = Math.max(0, l.dias), recuo = -(Math.max(1, dias) - 1), regras: [string, string][] = [];
      for (const e of lerElos(l.depende)) {
        const a = por.get(e.id);
        if (!a) continue;
        const p = ver(e.id), marco = p.dias === 0 && !filhos.has(e.id), anda = (d: string, n: number) => (n ? avancar(d, n, c) : proximoUtil(d, c));
        // Depois de um marco, a próxima começa no mesmo dia.
        regras.push([e.id, e.tipo === 'TI' ? anda(marco ? p.fim : avancar(p.fim, 1, c), e.folga) : e.tipo === 'II' ? anda(p.inicio, e.folga) : avancar(anda(e.tipo === 'TT' ? p.fim : p.inicio, e.folga), recuo, c)]);
      }
      const livre = proximoUtil(l.minimo || (regras.length ? '2000-01-03' : partida), c);
      const inicio = l.real_inicio || [livre, ...regras.map(([, d]) => d)].sort().at(-1)!;
      const conta = dias ? avancar(proximoUtil(inicio, c), dias - 1, c) : inicio, fim = l.real_fim ? (l.real_fim < inicio ? inicio : l.real_fim) : conta;
      r = { inicio, fim, dias, pct: l.pct, motores: l.real_inicio ? [] : regras.filter(([, d]) => d === inicio).map(([i]) => i) };
    }
    indo.delete(id); pronto.set(id, r);
    return r;
  };
  for (const l of linhas) ver(l.id);
  const folhas = linhas.filter((l) => !filhos.has(l.id)), fim = folhas.map((l) => pronto.get(l.id)!.fim).sort().at(-1);
  const critica = new Set<string>(), fila = folhas.filter((l) => pronto.get(l.id)!.fim === fim).map((l) => l.id);
  while (fila.length) {
    const i = fila.pop()!;
    if (critica.has(i)) continue;
    critica.add(i);
    const fs = filhos.get(i);
    fila.push(...(fs ? fs.filter((f) => pronto.get(f.id)!.fim === pronto.get(i)!.fim).map((f) => f.id) : pronto.get(i)!.motores));
  }
  const saida: Calculada[] = [];
  const descer = (pai: string, nivel: number, antes: string) => (filhos.get(pai) ?? []).forEach((l, i) => {
    const r = pronto.get(l.id)!, numero = `${antes}${i + 1}`, resumo = filhos.has(l.id);
    saida.push({ ...l, inicio: r.inicio, fim: r.fim, dias: r.dias, pct: Math.floor(r.pct + 1e-9), nivel, numero, resumo, critica: critica.has(l.id), atrasada: r.pct < 100 && r.fim < hoje });
    descer(l.id, nivel + 1, `${numero}.`);
  });
  descer('', 0, '');
  return saida;
};

/** Parte que já deveria estar pronta no começo de hoje, pesada pelos dias de cada tarefa. */
export const planejado = (l: { inicio: string; fim: string; dias: number }[], c: Calendario, hoje: string) => {
  const peso = l.reduce((s, x) => s + x.dias, 0), ontem = mais(hoje, -1);
  if (!peso) return 0;
  return (l.reduce((s, x) => s + (x.fim < hoje ? x.dias : x.inicio >= hoje ? 0 : Math.min(x.dias, contarUteis(x.inicio, ontem, c))), 0) / peso) * 100;
};
export const resumir = (l: Calculada[], c: Calendario, hoje: string, base?: Foto[] | null): Resumo | null => {
  const f = l.filter((x) => !x.resumo);
  if (!f.length) return null;
  const peso = f.reduce((s, x) => s + x.dias, 0), fim = f.map((x) => x.fim).sort().at(-1)!, baseFim = base?.length ? base.map((x) => x.fim).sort().at(-1)! : '';
  const falta = f.filter((x) => x.pct < 100), viva = falta.find((x) => x.pct > 0) ?? [...falta].sort((a, b) => a.inicio.localeCompare(b.inicio))[0];
  const raiz = (x?: Calculada) => { let a = x; while (a?.pai && l.some((y) => y.id === a!.pai)) a = l.find((y) => y.id === a!.pai); return a?.nome ?? ''; };
  return {
    inicio: f.map((x) => x.inicio).sort()[0], fim, total: f.length, feitas: f.length - falta.length, atrasadas: f.filter((x) => x.atrasada).length,
    pct: Math.floor(falta.length ? Math.min(99, peso ? f.reduce((s, x) => s + x.pct * x.dias, 0) / peso : f.reduce((s, x) => s + x.pct, 0) / f.length) : 100),
    plano: Math.round(planejado(base?.length ? base : f, c, hoje)), etapa: raiz(viva), proxima: viva?.nome ?? '', baseFim, desvio: baseFim ? diferenca(baseFim, fim, c) : 0,
  };
};
