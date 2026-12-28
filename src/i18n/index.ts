import { whatsapp } from '../config';
import { en } from './en';
import { paginasEn } from './paginas.en';
import { paginasPt } from './paginas.pt';
import { pt } from './pt';

export type Idioma = 'pt' | 'en';
export const textos = { pt, en };
export const paginas = { pt: paginasPt, en: paginasEn };

/** Na mesma ordem de `processos.itens`. */
export const processos = ['apontamento', 'compras', 'manutencao', 'qualidade', 'procedimentos', 'relatorio'] as const;
export type Processo = (typeof processos)[number];

/** Rotas nos dois idiomas. Toda página nova entra aqui, com o par. */
export const rotas = {
  home: { pt: '/', en: '/en/' },
  solucoes: { pt: '/solucoes', en: '/en/solutions' },
  digital: { pt: '/transformacao-digital', en: '/en/digital-transformation' },
  servicos: { pt: '/servicos', en: '/en/services' },
  processos: { pt: '/processos', en: '/en/processes' },
  metodo: { pt: '/metodo', en: '/en/method' },
  privacidade: { pt: '/privacidade', en: '/en/privacy' },
  termos: { pt: '/termos', en: '/en/terms' },
  apontamento: { pt: '/processos/apontamento-de-producao', en: '/en/processes/production-reporting' },
  compras: { pt: '/processos/cotacao-e-compras', en: '/en/processes/quotes-and-purchasing' },
  manutencao: { pt: '/processos/manutencao-e-inspecao', en: '/en/processes/maintenance-and-inspection' },
  qualidade: { pt: '/processos/qualidade', en: '/en/processes/quality' },
  procedimentos: { pt: '/processos/procedimentos', en: '/en/processes/procedures' },
  relatorio: { pt: '/processos/relatorio-diario', en: '/en/processes/daily-report' },
  publicacoes: { pt: '/publicacoes', en: '/en/posts' },
  artigos: { pt: '/artigos', en: '/en/articles' },
  medir: { pt: '/artigos/medir-um-processo', en: '/en/articles/measure-a-process' },
  ia: { pt: '/artigos/onde-a-ia-ajuda', en: '/en/articles/where-ai-helps' },
} satisfies Record<string, Record<Idioma, string>>;
export type Rota = keyof typeof rotas;

export const linkContato = (i: Idioma) => `${rotas.home[i]}#${textos[i].ancoras.contato}`;
export const linkZap = (i: Idioma) => `https://wa.me/${whatsapp}?text=${encodeURIComponent(textos[i].zap.texto)}`;
export { contato, medicao, publicado, turnstile } from '../config';
