// Fases do serviço, prazos de cada uma e o caminho que leva de uma à outra. Vale no banco, nas telas e nos avisos.
import { avancar, type Resumo } from './projeto.ts';

export const fases = { solicitado: 'Solicitado', orcamento: 'Orçamento', pagamento: 'Pagamento', andamento: 'Em andamento', finalizado: 'Finalizado', cancelado: 'Cancelado' } as const;
export type Fase = keyof typeof fases;
/** Em andamento, a situação é a etapa atual do cronograma. */
export const subs = {
  solicitado: { nao_iniciado: 'Não iniciado', iniciado: 'Iniciado' },
  orcamento: { gerado: 'Gerado, não enviado', enviado: 'Enviado', aguardando: 'Aguardando retorno', ajuste: 'Ajuste pedido', recusado: 'Recusado' },
  pagamento: { aguardando: 'Aguardando', recebido: 'Recebido' },
  andamento: {} as Record<string, string>,
  finalizado: { aguardando: 'Aguardando feedback', respondido: 'Feedback respondido' },
  cancelado: { cancelado: 'Cancelado' },
} satisfies Record<Fase, Record<string, string>>;
export const nomeSub = (s: { fase: Fase; sub: string }) => (s.fase === 'andamento' ? s.sub || 'Execução' : (subs[s.fase] as Record<string, string>)[s.sub] ?? '');
export const situacao = (s: { fase: Fase; sub: string }) => (s.fase === 'cancelado' ? 'Cancelado' : `${fases[s.fase]}: ${s.fase === 'andamento' ? nomeSub(s) : nomeSub(s).toLowerCase()}`);
export const ordem = Object.keys(fases) as Fase[];
export const depoisDe = (a: Fase, b: Fase) => ordem.indexOf(a) > ordem.indexOf(b);
/** Etapas do método, ponto de partida de todo cronograma. */
export const etapasPadrao = ['Raio-X', 'Redesenho', 'Processo no ar', 'Operação assistida'];

// ---------- prazo de resposta de cada fase ----------
export const relogios = { solicitado: 'Atender uma solicitação', orcamento: 'Gerar e enviar o orçamento', retorno: 'Retorno do cliente', pagamento: 'Pagamento', feedback: 'Feedback do cliente' } as const;
export type Relogio = keyof typeof relogios;
export const cores = { verde: 'Verde', azul: 'Azul', ciano: 'Ciano', roxo: 'Roxo', amarelo: 'Amarelo', laranja: 'Laranja', vermelho: 'Vermelho', cinza: 'Cinza' } as const;
export type Cor = keyof typeof cores;
export const faixas = { folga: 'No prazo', atencao: 'Atenção', urgente: 'Urgente', atrasado: 'Atrasado', sem: 'Sem prazo' } as const;
export type Faixa = keyof typeof faixas;
export interface Regra { prazo: number; amarelo: number; vermelho: number }
/** Prazos em dias úteis. Na execução vale o cronograma: dias até a entrega e pontos abaixo do planejado. */
export interface Regras { fases: Record<Relogio, Regra>; execucao: { amarelo: number; vermelho: number; desvioAmarelo: number; desvioVermelho: number }; cores: Record<Faixa, Cor> }
export const regrasPadrao: Regras = {
  fases: { solicitado: { prazo: 2, amarelo: 1, vermelho: 0 }, orcamento: { prazo: 5, amarelo: 2, vermelho: 1 }, retorno: { prazo: 7, amarelo: 3, vermelho: 1 }, pagamento: { prazo: 7, amarelo: 3, vermelho: 1 }, feedback: { prazo: 10, amarelo: 3, vermelho: 1 } },
  execucao: { amarelo: 7, vermelho: 2, desvioAmarelo: 10, desvioVermelho: 20 },
  cores: { folga: 'verde', atencao: 'amarelo', urgente: 'vermelho', atrasado: 'vermelho', sem: 'cinza' },
};
export const relogioDe = (fase: Fase, sub: string): Relogio | 'execucao' | '' =>
  fase === 'solicitado' ? 'solicitado' : fase === 'orcamento' ? (sub === 'enviado' || sub === 'aguardando' ? 'retorno' : 'orcamento') : fase === 'pagamento' ? (sub === 'recebido' ? 'execucao' : 'pagamento') : fase === 'andamento' ? 'execucao' : fase === 'finalizado' && sub === 'aguardando' ? 'feedback' : '';
type Situado = { fase: Fase; sub: string; desde: string };
export const aberto = (s: { fase: Fase; sub: string }) => s.fase !== 'cancelado' && !(s.fase === 'finalizado' && s.sub === 'respondido');
/** Data limite da fase atual: do cronograma na execução, dos Ajustes no resto. */
export const prazoDe = (s: Situado, r: Regras, p: Resumo | null) => { const k = relogioDe(s.fase, s.sub); return !k ? '' : k === 'execucao' ? p?.baseFim || p?.fim || '' : avancar(s.desde, r.fases[k].prazo, 5); };
const dias = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);
export const faixaDe = (s: Situado, r: Regras, p: Resumo | null, hoje: string): Faixa => {
  const prazo = prazoDe(s, r, p), k = relogioDe(s.fase, s.sub);
  if (!prazo || !k) return 'sem';
  if (prazo < hoje) return 'atrasado';
  const x = k === 'execucao' ? r.execucao : r.fases[k], n = dias(hoje, prazo), falta = k === 'execucao' && p ? p.plano - p.pct : 0;
  if (n <= x.vermelho || (k === 'execucao' && falta >= r.execucao.desvioVermelho)) return 'urgente';
  return n <= x.amarelo || (k === 'execucao' && (falta >= r.execucao.desvioAmarelo || (p?.desvio ?? 0) > 0)) ? 'atencao' : 'folga';
};
export const contagem = (prazo: string, hoje: string) => { const n = dias(hoje, prazo); return n < 0 ? `${-n} ${n === -1 ? 'dia' : 'dias'} de atraso` : n === 0 ? 'Vence hoje' : n === 1 ? 'Vence amanhã' : `Faltam ${n} dias`; };

// ---------- caminho guiado ----------
export const passos = { contato: 'Primeiro contato', cadastro: 'Cadastro do cliente', orcamento: 'Orçamento e cronograma', envio: 'Envio ao cliente', aceite: 'Aceite', pagamento: 'Pagamento', execucao: 'Execução', entrega: 'Entrega', feedback: 'Feedback' } as const;
export type Passo = keyof typeof passos;
/** Fase em que cada passo acontece: quem já passou dela não volta por causa do passo. */
const casa: Record<Passo, Fase> = { contato: 'solicitado', cadastro: 'solicitado', orcamento: 'orcamento', envio: 'orcamento', aceite: 'orcamento', pagamento: 'pagamento', execucao: 'andamento', entrega: 'finalizado', feedback: 'finalizado' };
export type Estado = 'feito' | 'agora' | 'pendente' | 'travado';
export interface Fatos { fase: Fase; sub: string; contato: boolean; cadastro: boolean; orcamento: string; pct: number; entrega: boolean; feedback: boolean }
/** Um passo só abre quando o anterior acontece. Fase mudada à mão libera o que vem antes dela, e o que ficou para trás aparece como pendente. */
export const caminho = (f: Fatos): Record<Passo, Estado> => {
  const certo: Record<Passo, boolean> = {
    contato: f.contato || f.sub === 'iniciado', cadastro: f.cadastro, orcamento: ['rascunho', 'enviado', 'aceito'].includes(f.orcamento), envio: ['enviado', 'aceito'].includes(f.orcamento), aceite: f.orcamento === 'aceito',
    pagamento: f.fase === 'pagamento' && f.sub === 'recebido', execucao: f.pct >= 100, entrega: f.entrega, feedback: f.feedback,
  };
  let livre = true;
  return Object.fromEntries((Object.keys(passos) as Passo[]).map((k) => {
    const passou = f.fase !== 'cancelado' && depoisDe(f.fase, casa[k]);
    const e: Estado = certo[k] ? 'feito' : passou ? (k === 'cadastro' ? 'pendente' : 'feito') : livre && f.fase !== 'cancelado' ? 'agora' : 'travado';
    if (e === 'agora' || e === 'travado') livre = false;
    return [k, e];
  })) as Record<Passo, Estado>;
};
