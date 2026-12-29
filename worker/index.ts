import { DurableObject } from 'cloudflare:workers';
import { visita } from './acessos.ts';
import { Banco, dados, perto } from './banco.ts';
import { enviarFila, receber, type Ambiente } from './contato.ts';
import { assinar, decidir, enviarNovidades } from './newsletter.ts';
import { portal } from './portal.ts';
import { casaPublicacoes, comPublicacoes, imagem } from './publicacoes.ts';
import { trabalhar } from './trabalho.ts';

export class Dados extends DurableObject<Ambiente> {
  private vez: Promise<unknown> = Promise.resolve();
  banco = new Banco(this.ctx.storage.sql, (quando) => { this.vez = this.vez.then(() => this.marcar(quando)).catch((e) => console.error('despertador', String(e))); this.ctx.waitUntil(this.vez); });
  /** Um só despertador: vale o horário mais próximo. */
  private async marcar(quando: number) {
    const ja = await this.ctx.storage.getAlarm();
    if (ja === null || quando < ja) await this.ctx.storage.setAlarm(quando);
  }
  /** IA e LinkedIn trabalham aqui: tem até 15 minutos e segue mesmo com o portal fechado. */
  async alarm() { await trabalhar(this.env, perto(this.banco)); }
  chamar(metodo: string, args: unknown[]) {
    if (!Object.hasOwn(Banco.prototype, metodo) || metodo === 'constructor') throw new Error('método inválido');
    return (this.banco as any)[metodo](...args);
  }
}

export default {
  async fetch(pedido, env, ctx) {
    const { pathname: c, hostname, search } = new URL(pedido.url);
    const depois = (p: Promise<unknown>) => ctx.waitUntil(p);
    const principal = new URL(env.SITE).hostname, casaPortal = `portal.${principal}`;
    if (c === '/portal' || c.startsWith('/portal/') || c === '/painel') {
      // O portal tem endereço próprio, para virar um aplicativo separado do site.
      if (hostname === principal || hostname === `www.${principal}`) return Response.redirect(`https://${casaPortal}${c === '/painel' ? '/portal' : c}${search}`, 302);
      return c === '/painel' ? Response.redirect(new URL('/portal', pedido.url).href, 302) : portal(pedido, env, depois);
    }
    if (hostname === casaPortal && c === '/') return Response.redirect(new URL('/portal', pedido.url).href, 302);
    if (c === '/api/contato') return receber(pedido, env, depois);
    if (c === '/api/visita') return visita(pedido, env);
    if (c === '/api/newsletter') return assinar(pedido, env, depois);
    if (c === '/api/newsletter/confirmar') return decidir(pedido, env, 'confirmar');
    if (c === '/api/newsletter/sair') return decidir(pedido, env, 'sair');
    if (c.startsWith('/api/imagem/')) return imagem(c.slice(12), env);
    if (c === '/' || c === casaPublicacoes.pt) return comPublicacoes(pedido, env, 'pt', c === '/');
    if (c === '/en/' || c === casaPublicacoes.en) return comPublicacoes(pedido, env, 'en', c === '/en/');
    return env.ASSETS.fetch(pedido);
  },
  async scheduled(_evento, env) {
    await enviarFila(env);
    await enviarNovidades(env);
    await dados(env).agendar();
    await dados(env).limpar();
  },
} satisfies ExportedHandler<Ambiente>;
