import { DurableObject } from 'cloudflare:workers';
import { visita } from './acessos.ts';
import { agora, Banco, copiaveis, dados, type Dados as Tudo } from './banco.ts';
import { recolher } from './clientes.ts';
import { chamarServidor, ForaDoAr } from './fio.ts';
import { enviarFila, receber, type Ambiente } from './contato.ts';
import { assinar, decidir, enviarNovidades } from './newsletter.ts';
import { orcamentoDoCliente } from './aceite.ts';
import { avaliacao } from './avaliacao.ts';
import { empurrar } from './avisos.ts';
import { portal } from './portal.ts';
import { casaPublicacoes, comPublicacoes, imagem } from './publicacoes.ts';
import { erro } from './tela.ts';
import { trabalhar } from './trabalho.ts';

type Lugar = 'nuvem' | 'servidor';
/** Porta única dos dados. Guarda no SQLite daqui ou, depois da mudança feita em Ajustes, repassa ao Postgres do servidor próprio. */
export class Dados extends DurableObject<Ambiente> {
  private vez: Promise<unknown> = Promise.resolve();
  private mudando: Promise<unknown> | null = null;
  banco = new Banco({
    exec: async (c, ...v) => this.ctx.storage.sql.exec(c, ...v).toArray(),
    colunas: async (t) => this.ctx.storage.sql.exec(`PRAGMA table_info(${t})`).toArray().map((x) => String(x.name)),
  }, (quando) => this.agendar(quando));
  private agendar(quando: number) { this.vez = this.vez.then(() => this.marcar(quando)).catch((e) => console.error('despertador', String(e))); this.ctx.waitUntil(this.vez); }
  /** Um só despertador: vale o horário mais próximo. */
  private async marcar(quando: number) {
    const ja = await this.ctx.storage.getAlarm();
    if (ja === null || quando < ja) await this.ctx.storage.setAlarm(quando);
  }
  /** IA e LinkedIn trabalham aqui: tem até 15 minutos e segue mesmo com o portal fechado. */
  async alarm() { await trabalhar(this.env, new Proxy({}, { get: (_, m) => (...a: unknown[]) => this.chamar(m as string, a) }) as Tudo); }
  private async lugar(): Promise<Lugar> { return (await this.ctx.storage.get<Lugar>('lugar')) ?? 'nuvem'; }
  private async em(lugar: Lugar, metodo: string, args: unknown[], espera?: number) {
    if (lugar === 'nuvem') { await this.banco.pronto(); return (this.banco as any)[metodo](...args); }
    if (!this.env.BANCO_URL || !this.env.BANCO_SENHA) throw new ForaDoAr('faltam BANCO_URL e BANCO_SENHA');
    const r = await chamarServidor(this.env.BANCO_URL, this.env.BANCO_SENHA, metodo, args, espera);
    if (r.acordar) this.agendar(r.acordar);
    return r.valor;
  }
  async chamar(metodo: string, args: unknown[]) {
    if (!Object.hasOwn(Banco.prototype, metodo) || ['constructor', 'esvaziar', 'por', 'tirar'].includes(metodo)) throw new Error('método inválido');
    let l = await this.lugar();
    while (this.mudando) { await this.mudando.catch(() => {}); l = await this.lugar(); }
    return this.em(l, metodo, args);
  }
  /** Onde os dados estão e quantas linhas há de cada lado. */
  async situacao() {
    const lugar = await this.lugar(), ligado = !!(this.env.BANCO_URL && this.env.BANCO_SENHA);
    const soma = async (l: Lugar) => Object.values((await this.em(l, 'contar', [], 6000)) as Record<string, number>).reduce((a, b) => a + b, 0);
    const [nuvem, servidor] = await Promise.all([soma('nuvem'), ligado ? soma('servidor').catch((e) => String(e.message)) : null]);
    return { lugar, ligado, nuvem, servidor };
  }
  /** Copia tudo, confere a contagem de cada tabela e só então troca. Enquanto isso, os outros pedidos esperam. */
  async mudar(para: Lugar) {
    if (this.mudando) throw new Error('Já existe uma mudança em andamento.');
    const de = await this.lugar();
    if (de === para) return;
    const copia = (async () => {
      await this.em(para, 'esvaziar', []);
      for (const t of Object.keys(copiaveis)) for (let n = 0; ;) {
        const { colunas, linhas } = await this.em(de, 'tirar', [t, n], 60_000);
        if (linhas.length) await this.em(para, 'por', [t, colunas, linhas], 60_000);
        n += linhas.length;
        if (linhas.length < copiaveis[t]) break;
      }
      const [a, b] = [await this.em(de, 'contar', []), await this.em(para, 'contar', [])];
      const errada = Object.keys(copiaveis).find((t) => a[t] !== b[t]);
      if (errada) throw new Error(`A cópia de ${errada} não ficou completa. Nada mudou.`);
      await this.ctx.storage.put('lugar', para);
    })();
    this.mudando = copia;
    try { await copia; } finally { this.mudando = null; }
  }
  /** Só depois da mudança: apaga o que ficou na Cloudflare. */
  async apagarCopia() { if ((await this.lugar()) !== 'servidor') throw new Error('Os dados ainda estão na Cloudflare.'); await this.em('nuvem', 'esvaziar', []); }
}

const atender = async (pedido: Request, env: Ambiente, ctx: ExecutionContext): Promise<Response> => {
  const { pathname: c, hostname, search } = new URL(pedido.url);
  const depois = (p: Promise<unknown>) => ctx.waitUntil(p);
  const principal = new URL(env.SITE).hostname, casaPortal = `portal.${principal}`;
  if (c === '/portal' || c.startsWith('/portal/') || c === '/painel') {
    // O portal tem endereço próprio, para virar um aplicativo separado do site.
    if (hostname === principal || hostname === `www.${principal}`) return Response.redirect(`https://${casaPortal}${c === '/painel' ? '/portal' : c}${search}`, 302);
    return c === '/painel' ? Response.redirect(new URL('/portal', pedido.url).href, 302) : portal(pedido, env, depois).then((r) => { if (pedido.method === 'POST' && r.status < 400) depois(empurrar(env)); return r; });
  }
  if (hostname === casaPortal && c === '/') return Response.redirect(new URL('/portal', pedido.url).href, 302);
  if (c === '/orcamento') return orcamentoDoCliente(pedido, env, depois);
  if (c === '/avaliacao') return avaliacao(pedido, env, depois);
  if (c === '/api/contato') return receber(pedido, env, depois);
  if (c === '/api/visita') return visita(pedido, env);
  if (c === '/api/newsletter') return assinar(pedido, env, depois);
  if (c === '/api/newsletter/confirmar') return decidir(pedido, env, 'confirmar');
  if (c === '/api/newsletter/sair') return decidir(pedido, env, 'sair');
  if (c.startsWith('/api/imagem/')) return imagem(c.slice(12), env);
  if (c === '/' || c === casaPublicacoes.pt) return comPublicacoes(pedido, env, 'pt', c === '/');
  if (c === '/en/' || c === casaPublicacoes.en) return comPublicacoes(pedido, env, 'en', c === '/en/');
  return env.ASSETS.fetch(pedido);
};

/** Avisos de prazo só em horário de trabalho: ninguém é acordado por um cartão amarelo. */
const vigiar = async (env: Ambiente) => { const hora = Number(agora().slice(11, 13)); if (hora >= 8 && hora < 19) await dados(env).vigiar(); };

export default {
  async fetch(pedido, env, ctx) {
    try { return await atender(pedido, env, ctx); } catch (e) {
      console.error('pedido', new URL(pedido.url).pathname, String(e));
      // A mensagem perde o tipo ao sair do Durable Object: vale o texto.
      const fora = String(e).includes('servidor fora do ar');
      return erro(fora ? 503 : 500, fora ? 'O servidor da IndMeth não respondeu. Tente de novo em alguns minutos.' : 'Algo deu errado. Tente de novo.');
    }
  },
  async scheduled(_evento, env) {
    // Uma tarefa que falha não impede as outras.
    for (const f of [() => enviarFila(env), () => recolher(env, true), () => enviarNovidades(env), () => dados(env).agendar(), () => dados(env).limpar(), () => vigiar(env), () => empurrar(env)]) await f().catch((e) => console.error('rotina', String(e)));
  },
} satisfies ExportedHandler<Ambiente>;
