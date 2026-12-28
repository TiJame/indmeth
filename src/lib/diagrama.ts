// O caminho de um pedido pela fábrica, hoje e com método.
export type Local = 'pedido' | 'estoque' | 'producao' | 'qualidade' | 'expedicao' | 'escritorio';
export type Nomes = Record<Local, string>;
const [p, e, m, q, x, o]: Local[] = ['pedido', 'estoque', 'producao', 'qualidade', 'expedicao', 'escritorio'];
export const locais = [p, e, m, q, x, o];
export const hoje = [p, o, e, o, e, m, o, m, q, o, m, q, o, x, o];
export const depois = [p, e, m, q, x];
export const passagensHoje = hoje.length - 1;
export const passagensDepois = depois.length - 1;
