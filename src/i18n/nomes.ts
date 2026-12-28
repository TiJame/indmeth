import { textosArtigos } from './artigos';
import { paginas, type Idioma, type Rota } from './index';
import { solucoes } from './solucoes';

/** Nome curto de cada página, para menu, trilha e rodapé. */
export const nomeDe = (rota: Rota, i: Idioma): string =>
  rota === 'home' ? 'IndMeth'
  : rota === 'solucoes' ? solucoes[i].nome
  : rota === 'digital' ? solucoes[i].digital.nome
  : rota === 'artigos' ? textosArtigos[i].nome
  : (paginas[i][rota as 'servicos'] as { nome: string }).nome;
