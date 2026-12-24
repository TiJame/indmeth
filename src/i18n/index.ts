import { en } from './en';
import { pt } from './pt';

export type Idioma = 'pt' | 'en';
export const textos = { pt, en };

/** Rotas nos dois idiomas. Toda página nova entra aqui, com o par. */
export const rotas = {
  home: { pt: '/', en: '/en/' },
} satisfies Record<string, Record<Idioma, string>>;
export type Rota = keyof typeof rotas;

export const contato = 'contato@indmeth.com.br';
/** Trocar para true na Sprint 5, quando o domínio apontar para este site. */
export const publicado = false;
