import assert from 'node:assert/strict';
import { test } from 'node:test';
import { caminho, faixaDe, prazoDe, regrasPadrao } from './fases.ts';
import { avancar, calcular, contarUteis, diferenca, proximoUtil, resumir, type Linha } from './projeto.ts';

const L = (id: string, d: Partial<Linha> = {}): Linha => ({ id, servico: 's', pai: '', ordem: Number(id) || 0, nome: id, dias: 1, minimo: '', pct: 0, prioridade: 3, depende: '[]', responsavel: '', nota: '', real_inicio: '', real_fim: '', inicio: '', fim: '', ...d });
const E = (id: string, tipo = 'TI', folga = 0) => JSON.stringify([{ id, tipo, folga }]);
const datas = (l: Linha[], cal: 5 | 6 | 7 = 5) => calcular(l, cal, '2027-01-04', '2027-01-04').map((x) => [x.id, x.inicio, x.fim]);

test('dias úteis: fim de semana não conta', () => {
  assert.deepEqual([proximoUtil('2027-01-09', 5), proximoUtil('2027-01-09', 6), avancar('2027-01-08', 1, 5), avancar('2027-01-11', -1, 5), contarUteis('2027-01-08', '2027-01-11', 5), diferenca('2027-01-08', '2027-01-11', 5), diferenca('2027-01-11', '2027-01-08', 5)], ['2027-01-11', '2027-01-09', '2027-01-11', '2027-01-08', 2, 1, -1]);
});
test('dependências: as quatro formas, com folga, marco e data mínima', () => {
  assert.deepEqual(datas([L('1', { dias: 5 }), L('2', { dias: 2, depende: E('1') }), L('3', { dias: 2, depende: E('1', 'II', 1) }), L('4', { dias: 2, depende: E('1', 'TT') }), L('5', { dias: 0, depende: E('2') }), L('6', { depende: E('5') }), L('7', { minimo: '2027-01-20', depende: E('1') })]),
    [['1', '2027-01-04', '2027-01-08'], ['2', '2027-01-11', '2027-01-12'], ['3', '2027-01-05', '2027-01-06'], ['4', '2027-01-07', '2027-01-08'], ['5', '2027-01-13', '2027-01-13'], ['6', '2027-01-13', '2027-01-13'], ['7', '2027-01-20', '2027-01-20']]);
  assert.throws(() => datas([L('1', { depende: E('2') }), L('2', { depende: E('1') })]), /esperando uma pela outra/);
  assert.throws(() => datas([L('1'), L('2', { pai: '1', depende: E('1') })]), /esperando/);
});
test('etapa soma as filhas; caminho crítico, planejado e desvio da linha de base', () => {
  const l = calcular([L('1'), L('2', { pai: '1', dias: 4, pct: 100 }), L('3', { pai: '1', dias: 1, depende: E('2') }), L('4', { dias: 5, depende: E('3') }), L('5', { dias: 1 })], 5, '2027-01-04', '2027-01-08');
  assert.deepEqual(l.map((x) => [x.numero, x.resumo, x.critica]), [['1', true, l[0].critica], ['1.1', false, true], ['1.2', false, true], ['2', false, true], ['3', false, false]]);
  assert.deepEqual([l[0].fim, Math.round(l[0].pct)], ['2027-01-08', 80]);
  const base = l.filter((x) => !x.resumo).map((x) => ({ id: x.id, nome: x.nome, inicio: x.inicio, fim: x.id === '4' ? '2027-01-13' : x.fim, dias: x.dias })), r = resumir(l, 5, '2027-01-08', base)!;
  assert.deepEqual([r.pct, r.plano, r.desvio, r.etapa, r.atrasadas], [36, 45, 2, '5', 1]);
});
test('prazo por fase e cor conforme o progresso', () => {
  const s = { fase: 'solicitado' as const, sub: 'nao_iniciado', desde: '2027-01-08' };
  assert.equal(prazoDe(s, regrasPadrao, null), '2027-01-12');
  assert.deepEqual(['2027-01-08', '2027-01-11', '2027-01-12', '2027-01-13'].map((h) => faixaDe(s, regrasPadrao, null, h)), ['folga', 'atencao', 'urgente', 'atrasado']);
  const p = { inicio: '', fim: '2027-03-01', pct: 10, plano: 15, total: 1, feitas: 0, atrasadas: 0, etapa: '', proxima: '', baseFim: '2027-03-01', desvio: 0 }, x = { fase: 'andamento' as const, sub: 'A', desde: '' };
  assert.deepEqual([15, 21, 31].map((plano) => faixaDe(x, regrasPadrao, { ...p, plano }, '2027-01-10')), ['folga', 'atencao', 'urgente']);
});
test('caminho: um passo por vez; fase mudada à mão libera o que ficou antes', () => {
  const f = { fase: 'solicitado' as const, sub: 'nao_iniciado', contato: false, cadastro: true, orcamento: '', pct: 0, entrega: false, feedback: false };
  assert.deepEqual(Object.values(caminho(f)), ['agora', 'feito', ...Array(7).fill('travado')]);
  assert.equal(caminho({ ...f, contato: true }).orcamento, 'agora');
  const m = caminho({ ...f, fase: 'andamento', sub: 'A', cadastro: false });
  assert.deepEqual([m.cadastro, m.pagamento, m.execucao, m.entrega], ['pendente', 'feito', 'agora', 'travado']);
  assert.ok(Object.values(caminho({ ...f, fase: 'cancelado', sub: 'cancelado' })).every((e) => e !== 'agora'));
});
