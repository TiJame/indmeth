// Notificações: a tela do sino e o envio aos aparelhos por Web Push, sem serviço de terceiros.
import { dados } from './banco.ts';
import type { Ambiente } from './contato.ts';
import { erro, h, icone, ir, limpo, pagina, topo, vazio, type Quem } from './tela.ts';

type Bytes = Uint8Array<ArrayBuffer>;
const texto = new TextEncoder();
export const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const de64 = (t: string): Bytes => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const junta = (...l: Uint8Array[]): Bytes => { const r = new Uint8Array(l.reduce((s, x) => s + x.length, 0)); let n = 0; for (const x of l) { r.set(x, n); n += x.length; } return r; };
const hkdf = async (sal: Bytes, chave: Bytes, info: Uint8Array, n: number) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info: info as Bytes }, await crypto.subtle.importKey('raw', chave, 'HKDF', false, ['deriveBits']), n * 8));
const ECDH = { name: 'ECDH', namedCurve: 'P-256' }, ECDSA = { name: 'ECDSA', namedCurve: 'P-256' };

/** Corpo cifrado que só o aparelho abre (RFC 8291). A chave e o sal só vêm de fora nos testes. */
export const cifrarPush = async (corpo: string, p256dh: string, auth: string, par?: CryptoKeyPair, sal: Bytes = crypto.getRandomValues(new Uint8Array(16))) => {
  const eu = par ?? ((await crypto.subtle.generateKey(ECDH, true, ['deriveBits'])) as CryptoKeyPair), minha = new Uint8Array((await crypto.subtle.exportKey('raw', eu.publicKey)) as ArrayBuffer), dele = de64(p256dh);
  const publica = await crypto.subtle.importKey('raw', dele, ECDH, false, []);
  const comum = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: publica } as any, eu.privateKey, 256));
  const base = await hkdf(de64(auth), comum, junta(texto.encode('WebPush: info\0'), dele, minha), 32);
  const [chave, iv] = [await hkdf(sal, base, texto.encode('Content-Encoding: aes128gcm\0'), 16), await hkdf(sal, base, texto.encode('Content-Encoding: nonce\0'), 12)];
  const cifra = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await crypto.subtle.importKey('raw', chave, 'AES-GCM', false, ['encrypt']), junta(texto.encode(corpo), new Uint8Array([2]))));
  return junta(sal, new Uint8Array([0, 0, 16, 0, minha.length]), minha, cifra);
};
interface Par { publica: string; jwk: JsonWebKey }
/** Par de chaves que identifica o portal nos servidores de aviso. Nasce no primeiro uso. */
const chaves = async (env: Ambiente): Promise<Par> => {
  const d = dados(env), t = await d.ajuste('push');
  if (t) return JSON.parse(t);
  const par = (await crypto.subtle.generateKey(ECDSA, true, ['sign'])) as CryptoKeyPair;
  const novo: Par = { publica: b64((await crypto.subtle.exportKey('raw', par.publicKey)) as ArrayBuffer), jwk: (await crypto.subtle.exportKey('jwk', par.privateKey)) as JsonWebKey };
  await d.gravarAjuste('push', JSON.stringify(novo));
  return novo;
};
const assinatura = async (p: Par, endpoint: string) => {
  const parte = (o: unknown) => b64(texto.encode(JSON.stringify(o))), corpo = `${parte({ typ: 'JWT', alg: 'ES256' })}.${parte({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'mailto:contato@indmeth.com.br' })}`;
  const chave = await crypto.subtle.importKey('jwk', p.jwk, ECDSA, false, ['sign']);
  return `vapid t=${corpo}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, chave, texto.encode(corpo)))}, k=${p.publica}`;
};
/** Só servidores de aviso conhecidos: o endereço vem do navegador. */
const casas = /(^|\.)(push\.apple\.com|googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
const enderecoCerto = (e: string) => { try { const u = new URL(e); return u.protocol === 'https:' && casas.test(u.hostname) && e.length < 1000; } catch { return false; } };
interface Envio { endpoint: string; p256dh: string; auth: string; titulo: string; texto: string; link: string; numero: number; id: string }
const mandarPush = async (env: Ambiente, p: Par, x: Envio) => {
  const corpo = await cifrarPush(JSON.stringify({ titulo: x.titulo, texto: x.texto, link: x.link, numero: x.numero, id: x.id }), x.p256dh, x.auth);
  const r = await fetch(x.endpoint, { method: 'POST', headers: { Authorization: await assinatura(p, x.endpoint), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'high' }, body: corpo, signal: AbortSignal.timeout(8000) });
  if (r.status === 404 || r.status === 410) await dados(env).tirarAparelho(x.endpoint);
  else if (!r.ok) console.error('push', r.status, (await r.text()).slice(0, 200));
  return r.ok;
};
/** Leva aos aparelhos o que ainda não foi. */
export const empurrar = async (env: Ambiente) => {
  const l = await dados(env).porEmpurrar();
  if (!l.length) return;
  const p = await chaves(env);
  await Promise.all(l.map((x) => mandarPush(env, p, x).catch((e) => console.error('push', String(e)))));
};

const quando = (n: number) => new Date(n).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });
export const notificacoes = async (busca: URLSearchParams, f: URLSearchParams | null, env: Ambiente, quem: Quem, sessao = '') => {
  const d = dados(env);
  if (f) {
    const acao = limpo(f, 'acao'), endpoint = limpo(f, 'endpoint', 1000);
    if (acao === 'ligar') {
      const p256dh = limpo(f, 'p256dh', 200), auth = limpo(f, 'auth', 60);
      if (!enderecoCerto(endpoint) || !/^[\w-]{86,88}$/.test(p256dh) || !/^[\w-]{20,24}$/.test(auth)) return erro(400, 'Este navegador não aceita os avisos do portal.');
      await d.guardarAparelho({ endpoint, email: quem.email, sessao, p256dh, auth });
      return Response.json({ ok: true });
    }
    if (acao === 'desligar') { await d.tirarAparelho(endpoint); return Response.json({ ok: true }); }
    if (acao === 'testar') {
      const x = (await d.aparelhosDe(quem.email)).find((a) => a.endpoint === endpoint), foi = x && (await mandarPush(env, await chaves(env), { ...x, titulo: 'Portal IndMeth', texto: 'Os avisos estão funcionando neste aparelho.', link: '/portal', numero: await d.naoLidas(quem.email), id: 'teste' }).catch(() => false));
      return foi ? Response.json({ ok: true }) : erro(503, 'O aviso de teste não saiu. Desligue e ligue de novo os avisos neste aparelho.');
    }
    if (acao === 'ler') { await d.lerAvisos(quem.email, limpo(f, 'id', 200)); return ir('/portal/notificacoes'); }
    return erro(400, 'Ação inválida.');
  }
  if (busca.has('chave')) return Response.json({ chave: (await chaves(env)).publica }, { headers: { 'Cache-Control': 'no-store' } });
  const l = await d.avisosDe(quem.email), minhas = l.filter((a) => a.para), gerais = l.filter((a) => !a.para);
  const lista = (x: typeof l, nada: string) => (x.length ? `<ul class="lista avisos">${x.map((a) => `<li><a data-aviso="${a.id}"${a.link.includes('/cronograma') ? '' : ' data-janela'} href="${h(a.link)}"${a.lida ? '' : ' class="nova"'}><span class="txt"><b>${h(a.titulo)}</b><small>${h(a.texto)}</small></span><time>${quando(a.quando)}</time></a></li>`).join('')}</ul>` : vazio(nada));
  return pagina({ titulo: 'Notificações', quem, corpo: `${topo('Notificações')}<section class="cartao em-linha" data-push hidden><div class="txt"><b data-push-texto></b></div><button type="button" class="claro" data-push-botao></button></section>
${l.some((a) => !a.lida) ? '<form method="post" action="/portal/notificacoes" class="acoes"><button class="claro" name="acao" value="ler">Marcar todas como lidas</button></form>' : ''}
<section class="cartao"><h2>Para você</h2>${lista(minhas, 'Nada para você por enquanto.')}</section><section class="cartao"><h2>De todo o portal</h2>${lista(gerais, 'Nenhuma novidade no portal.')}</section>` });
};
