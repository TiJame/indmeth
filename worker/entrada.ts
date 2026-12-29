// Entrada do portal: código de seis números por e-mail. Só entra quem está na lista.
import { dados } from './banco.ts';
import { mandar, type Ambiente } from './contato.ts';
import { carta } from './emails.ts';
import { erro, h, ir, limpo, pagina } from './tela.ts';

const PRAZO = 30 * 86400;
const resumir = async (t: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('');
const cookie = (pedido: Request) => (pedido.headers.get('Cookie') ?? '').match(/(?:^|;\s*)__Host-portal=([\w-]{40,90})/)?.[1];
const biscoito = (v: string, prazo: number) => `__Host-portal=${v}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${prazo}`;

/** contato@ sempre pode entrar; outros e-mails ficam em PORTAL_EMAILS, separados por vírgula. */
export const autorizados = (env: Ambiente) => ['contato@indmeth.com.br', ...(env.PORTAL_EMAILS ?? '').split(',')].map((e) => e.trim().toLowerCase()).filter(Boolean);

export const quemEntrou = async (pedido: Request, env: Ambiente) => {
  const c = cookie(pedido);
  const email = c ? await dados(env).lerSessao(await resumir(c)) : null;
  // Tirado da lista, perde o acesso na hora.
  return email && autorizados(env).includes(email) ? email : null;
};

const estilo = `body{background:var(--noite)}main{max-width:430px;min-height:100dvh;display:grid;align-content:center;padding:24px 20px;color:#fff}main img{width:190px;margin-bottom:34px;display:block}h1{margin-bottom:10px}form{margin-top:22px}input{border:0;min-height:54px;font-size:18px}.codigo{font-size:30px;font-weight:800;letter-spacing:.32em;text-align:center}main button{width:100%;min-height:54px;font-size:18px;border-radius:27px}main a{color:#7ff0ff}`;
const tela = (corpo: string, status = 200) => pagina({ titulo: 'Entrar', status, extra: estilo, corpo: `<div><img src="/marca/logo-claro.svg" alt="IndMeth">${corpo}</div>` });
const telaEmail = (aviso = '', status = 200) => tela(`<h1>Portal</h1><p>Digite seu e-mail para receber o código de entrada.</p>${aviso && `<p class="alerta" role="alert">${h(aviso)}</p>`}<form method="post" action="/portal/entrar"><label>E-mail<input name="email" type="email" autocomplete="email" required autofocus></label><button>Receber código</button></form>`, status);
const telaCodigo = (pedido: string, email: string, aviso = '', status = 200) => tela(`<h1>Confira seu e-mail</h1><p>Se ${h(email)} tiver acesso, o código chega em instantes e vale 10 minutos.</p>${aviso && `<p class="alerta" role="alert">${h(aviso)}</p>`}<form method="post" action="/portal/codigo"><input type="hidden" name="pedido" value="${h(pedido)}"><input type="hidden" name="email" value="${h(email)}"><label>Código<input class="codigo" name="codigo" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]{6,7}" maxlength="7" required autofocus></label><button>Entrar</button></form><p><a href="/portal">Usar outro e-mail</a></p>`, status);

export const entrada = async (pedido: Request, env: Ambiente, caminho: string) => {
  if (pedido.method !== 'POST') return caminho === '/portal' ? telaEmail() : ir('/portal');
  const ip = pedido.headers.get('CF-Connecting-IP') ?? 'sem-ip';
  if (!(await env.LIMITE.limit({ key: `portal:${ip}` })).success) return telaEmail('Muitas tentativas. Espere um minuto.', 429);
  const d = new URLSearchParams((await pedido.text()).slice(0, 2000));
  const email = limpo(d, 'email', 200).toLowerCase();

  if (caminho === '/portal/entrar') {
    if (!/^[^\s@]+@[^\s@]+$/.test(email)) return telaEmail('Confira o e-mail digitado.', 400);
    if (!env.RESEND_API_KEY) return telaEmail('O envio de e-mail está desligado.', 503);
    const codigo = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');
    // Quem não está na lista vê a mesma tela, sem saber que não tem acesso.
    if (!autorizados(env).includes(email)) return telaCodigo(crypto.randomUUID(), email);
    const n = await dados(env).novoCodigo(email, await resumir(`${email}:${codigo}`));
    if (!n) return telaEmail('Muitos códigos pedidos. Tente de novo em uma hora.', 429);
    const texto = ['Seu código para entrar no Portal IndMeth:', codigo, 'Vale por 10 minutos. Se você não pediu, ignore esta mensagem.'];
    const foi = await mandar(env, `codigo-${n}`, { from: 'Portal IndMeth <site@indmeth.com.br>', to: [email], reply_to: 'contato@indmeth.com.br', subject: `${codigo} é o seu código`, text: texto.join('\n\n'), html: carta('pt', [texto[0], `<strong style="font-size:30px;letter-spacing:6px">${codigo}</strong>`, texto[2]], env.SITE) }).catch(() => false);
    return foi ? telaCodigo(n, email) : telaEmail('Não foi possível enviar o código. Tente de novo.', 503);
  }
  if (caminho === '/portal/codigo') {
    const n = limpo(d, 'pedido', 40), codigo = limpo(d, 'codigo', 10).replace(/\D/g, '');
    const quem = await dados(env).usarCodigo(n, await resumir(`${email}:${codigo}`));
    if (!quem) return telaCodigo(n, email, 'Código errado ou vencido.', 403);
    const chave = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('');
    await dados(env).abrirSessao(await resumir(chave), quem, Date.now() + PRAZO * 1000);
    return ir('/portal', biscoito(chave, PRAZO));
  }
  return erro(403, 'Entre de novo no portal.');
};
export const sair = async (pedido: Request, env: Ambiente) => {
  const c = cookie(pedido);
  if (c) await dados(env).fecharSessao(await resumir(c));
  return ir('/portal', biscoito('', 0));
};
