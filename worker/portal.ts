// Portal da equipe: portal.indmeth.com.br. Cada tela é uma função; esta é a porta única, com entrada e origem conferidas.
import { acessos } from './acessos.ts';
import { dados } from './banco.ts';
import { clientes, etapaDe, lerTodos, linhaCliente } from './clientes.ts';
import type { Ambiente } from './contato.ts';
import { entrada, quemEntrou, sair } from './entrada.ts';
import { assinantes, enviarNovidades } from './newsletter.ts';
import { orcamentos } from './orcamentos.ts';
import { publicacoes } from './publicacoes.ts';
import { erro, h, manifesto, pagina, servico, topo } from './tela.ts';

const inicio = async (env: Ambiente, quem: string) => {
  const [r, todos] = await Promise.all([dados(env).resumo(), lerTodos(env)]);
  const abertos = todos.filter(([, f]) => !['fechado', 'encerrado'].includes(etapaDe(f)));
  const novos = abertos.filter(([, f]) => etapaDe(f) === 'novo');
  const passos = abertos.filter(([, f]) => f.dataProximo).sort((a, b) => a[1].dataProximo!.localeCompare(b[1].dataProximo!)).slice(0, 8);
  const numero = (n: number, t: string, c: string) => `<a href="/portal${c}"><b>${n}</b>${t}</a>`;
  return pagina({ titulo: 'Início', quem, aqui: '', corpo: `${topo('Início', '<form class="so-cel" method="post" action="/portal/sair"><button class="claro">Sair</button></form>')}
<div class="numeros">${numero(novos.length, 'contatos novos', '/clientes')}${numero(r.enviados, 'orçamentos esperando resposta', '/orcamentos')}${numero(r.pessoas, 'visitantes em 7 dias', '/acessos?dias=7')}${numero(r.ativos, 'assinantes', '/assinantes')}${numero(r.rascunhos, 'publicações em rascunho', '/publicacoes')}</div>
<section class="cartao"><h2>Próximos passos</h2>${passos.length ? `<ul class="lista">${passos.map(linhaCliente).join('')}</ul>` : '<p class="vazio">Nenhum passo marcado. Coloque uma data na ficha do cliente e ele aparece aqui.</p>'}</section>
${novos.length ? `<section class="cartao"><h2>Contatos novos</h2><ul class="lista">${novos.slice(0, 8).map(linhaCliente).join('')}</ul></section>` : ''}
<div class="acoes"><a class="botao" href="/portal/orcamentos?novo=">Novo orçamento</a><a class="botao claro" href="/portal/publicacoes?nova">Nova publicação</a><a class="botao claro" href="${h(env.SITE)}" target="_blank" rel="noopener">Abrir o site</a></div>` });
};

const telas = { '/portal/clientes': clientes, '/portal/orcamentos': orcamentos, '/portal/publicacoes': publicacoes, '/portal/assinantes': assinantes, '/portal/acessos': acessos };

export const portal = async (pedido: Request, env: Ambiente, depois: (p: Promise<unknown>) => void) => {
  const u = new URL(pedido.url), caminho = u.pathname.replace(/\/$/, '');
  if (caminho === '/portal/manifest.webmanifest') return manifesto();
  if (caminho === '/portal/sw.js') return servico();
  const envia = pedido.method === 'POST';
  if (!envia && pedido.method !== 'GET' && pedido.method !== 'HEAD') return erro(405, 'Método não aceito.');
  if (envia && pedido.headers.get('Origin') !== u.origin) return erro(403, 'Pedido recusado.');
  const quem = await quemEntrou(pedido, env);
  if (envia && caminho === '/portal/sair') return sair(pedido, env);
  if (!quem) return entrada(pedido, env, caminho);
  if (caminho === '/portal') return inicio(env, quem);
  const tela = telas[caminho as keyof typeof telas];
  if (!tela) return erro(404, 'Página não encontrada.');
  let forma: URLSearchParams | null = null;
  if (envia) {
    const texto = await pedido.text();
    if (texto.length > 2_200_000) return erro(413, 'Conteúdo grande demais.');
    forma = new URLSearchParams(texto);
  }
  const r = await tela(u.searchParams, forma, env, quem);
  if (forma?.get('acao') === 'enviar') depois(enviarNovidades(env));
  return r;
};
