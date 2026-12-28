import { enviarFila, receber, type Ambiente } from './contato.ts';
import { painel } from './painel.ts';

export default {
  async fetch(pedido, env, ctx) {
    const { pathname } = new URL(pedido.url);
    if (pathname === '/api/contato') return receber(pedido, env, (p) => ctx.waitUntil(p));
    if (pathname === '/painel') return painel(pedido, env);
    return env.ASSETS.fetch(pedido);
  },
  async scheduled(_evento, env) {
    await enviarFila(env);
  },
} satisfies ExportedHandler<Ambiente>;
