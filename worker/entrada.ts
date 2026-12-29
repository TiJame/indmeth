// Entrada do portal: e-mail e senha, ou código de seis números por e-mail. Só entra quem foi convidado.
import { dados, type Usuario } from './banco.ts';
import { mandar, type Ambiente } from './contato.ts';
import { carta } from './emails.ts';
import { senhaRuim } from './pessoa.ts';
import { erro, h, ir, limpo, pagina } from './tela.ts';

const PRAZO = 30 * 86400;
const resumir = async (t: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('');
const cookie = (pedido: Request) => (pedido.headers.get('Cookie') ?? '').match(/(?:^|;\s*)__Host-portal=([\w-]{40,90})/)?.[1];
const biscoito = (v: string, prazo: number) => `__Host-portal=${v}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${prazo}`;

/** Donos: contato@ e os e-mails de PORTAL_EMAILS, separados por vírgula. Entram sempre, com nível 3. */
export const donos = (env: Ambiente) => ['contato@indmeth.com.br', ...(env.PORTAL_EMAILS ?? '').split(',')].map((e) => e.trim().toLowerCase()).filter(Boolean);
/** Conta que pode entrar agora. Bloqueada ou tirada da lista, perde o acesso na hora. */
const conta = async (env: Ambiente, email: string): Promise<Usuario | null> => {
  const d = dados(env), u = await d.usuario(email), dono = donos(env).includes(email);
  if (dono) return u?.dono ? u : d.garantirDono(email);
  return u?.estado === 'ativo' && !u.dono ? u : null;
};
/** Aparelho e cidade de quem acessa, para os logs. O IP não é guardado. */
export const deOnde = (pedido: Request) => {
  const ua = pedido.headers.get('User-Agent') ?? '', cf = (pedido as Request<unknown, IncomingRequestCfProperties>).cf;
  const sistema = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'Aparelho não identificado';
  const programa = /Edg/.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : '';
  return [sistema, programa, [cf?.city, cf?.regionCode, cf?.country].filter(Boolean).join(', ')].filter(Boolean).join(' · ');
};
export const chaveSessao = async (pedido: Request) => { const c = cookie(pedido); return c ? resumir(c) : ''; };
export const quemEntrou = async (pedido: Request, env: Ambiente) => {
  const chave = await chaveSessao(pedido), s = chave ? await dados(env).lerSessao(chave) : null, u = s && (await conta(env, s.email));
  if (u && s?.voltou) await dados(env).anotar(u.email, 'acesso', u.id, 'Abriu o portal', deOnde(pedido));
  return u;
};
/** Abre a sessão e devolve o cookie. */
export const abrir = async (env: Ambiente, u: Usuario) => {
  const chave = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('');
  await dados(env).abrirSessao(await resumir(chave), u.email, Date.now() + PRAZO * 1000);
  await dados(env).gravarUsuario(u.id, { entrou: new Date().toISOString() });
  return biscoito(chave, PRAZO);
};

const estilo = `body{background:var(--noite)}main{max-width:430px;min-height:100dvh;display:grid;align-content:center;padding:24px 20px;color:#fff}main img{width:190px;margin-bottom:34px;display:block}h1{margin-bottom:10px}form{margin-top:22px}input{border:0;min-height:54px;font-size:18px}.codigo{font-size:30px;font-weight:800;letter-spacing:.32em;text-align:center}main button{width:100%;min-height:54px;font-size:18px;border-radius:27px}main a{color:#7ff0ff}main details{margin:0 0 16px}main summary{color:#cfdaf2}main form+p{margin-top:18px}`;
const tela = (corpo: string, status = 200) => pagina({ titulo: 'Entrar', status, extra: estilo, corpo: `<div><img src="/marca/logo-claro.svg" alt="IndMeth">${corpo}</div>` });
const alerta = (t: string) => t && `<p class="alerta" role="alert">${h(t)}</p>`;
const telaSenha = (aviso = '', status = 200, email = '') => tela(`<h1>Portal</h1>${alerta(aviso)}<form method="post" action="/portal/senha"><label>E-mail<input name="email" type="email" autocomplete="username" value="${h(email)}" required autofocus></label><label>Senha<input name="senha" type="password" autocomplete="current-password" maxlength="200" required></label><button>Entrar</button></form><p><a href="/portal?codigo">Entrar com código ou criar senha nova</a></p>`, status);
const telaEmail = (aviso = '', status = 200) => tela(`<h1>Código por e-mail</h1><p>Digite seu e-mail para receber o código de entrada.</p>${alerta(aviso)}<form method="post" action="/portal/entrar"><label>E-mail<input name="email" type="email" autocomplete="email" required autofocus></label><button>Receber código</button></form><p><a href="/portal">Entrar com senha</a></p>`, status);
const telaCodigo = (pedido: string, email: string, aviso = '', status = 200) => tela(`<h1>Confira seu e-mail</h1><p>Se ${h(email)} tiver acesso, o código chega em instantes e vale 10 minutos.</p>${aviso && `<p class="alerta" role="alert">${h(aviso)}</p>`}<form method="post" action="/portal/codigo"><input type="hidden" name="pedido" value="${h(pedido)}"><input type="hidden" name="email" value="${h(email)}"><label>Código<input class="codigo" name="codigo" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]{6,7}" maxlength="7" required autofocus></label><details><summary>Criar senha nova</summary><label>Nova senha, com 10 caracteres ou mais<input name="senha" type="password" autocomplete="new-password" maxlength="200"></label></details><button>Entrar</button></form><p><a href="/portal?codigo">Usar outro e-mail</a></p>`, status);

export const entrada = async (pedido: Request, env: Ambiente, caminho: string) => {
  if (pedido.method !== 'POST') return caminho === '/portal' ? (new URL(pedido.url).searchParams.has('codigo') ? telaEmail() : telaSenha()) : ir('/portal');
  const ip = pedido.headers.get('CF-Connecting-IP') ?? 'sem-ip';
  if (!(await env.LIMITE.limit({ key: `portal:${ip}` })).success) return telaEmail('Muitas tentativas. Espere um minuto.', 429);
  const d = new URLSearchParams((await pedido.text()).slice(0, 2000));
  const email = limpo(d, 'email', 200).toLowerCase();

  if (caminho === '/portal/entrar') {
    if (!/^[^\s@]+@[^\s@]+$/.test(email)) return telaEmail('Confira o e-mail digitado.', 400);
    if (!env.RESEND_API_KEY) return telaEmail('O envio de e-mail está desligado.', 503);
    const codigo = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');
    // Quem não está na lista vê a mesma tela, sem saber que não tem acesso.
    if (!(await conta(env, email))) return telaCodigo(crypto.randomUUID(), email);
    const n = await dados(env).novoCodigo(email, await resumir(`${email}:${codigo}`));
    if (!n) return telaEmail('Muitos códigos pedidos. Tente de novo em uma hora.', 429);
    const texto = ['Seu código para entrar no Portal IndMeth:', codigo, 'Vale por 10 minutos. Se você não pediu, ignore esta mensagem.'];
    const foi = await mandar(env, `codigo-${n}`, { from: 'Portal IndMeth <site@indmeth.com.br>', to: [email], reply_to: 'contato@indmeth.com.br', subject: `${codigo} é o seu código`, text: texto.join('\n\n'), html: carta('pt', [texto[0], `<strong style="font-size:30px;letter-spacing:6px">${codigo}</strong>`, texto[2]], env.SITE) }).catch(() => false);
    return foi ? telaCodigo(n, email) : telaEmail('Não foi possível enviar o código. Tente de novo.', 503);
  }
  if (caminho === '/portal/senha') {
    const u = await dados(env).entrarComSenha(email, (d.get('senha') ?? '').slice(0, 200)), certa = u && (await conta(env, email));
    await dados(env).anotar(certa ? certa.email : 'Visitante', 'acesso', certa ? certa.id : '', certa ? 'Entrou com senha' : u ? 'Conta sem acesso tentou entrar' : 'Tentativa de entrada recusada', [email, deOnde(pedido)].filter(Boolean).join(' · '));
    return certa ? ir('/portal', await abrir(env, certa)) : telaSenha('E-mail ou senha não conferem. Depois de várias tentativas, espere 15 minutos ou entre com o código.', 403, email);
  }
  if (caminho === '/portal/codigo') {
    const n = limpo(d, 'pedido', 40), codigo = limpo(d, 'codigo', 10).replace(/\D/g, '');
    const nova = (d.get('senha') ?? '').slice(0, 201), ruim = nova && senhaRuim(nova, email);
    // Antes de gastar o código, que só vale uma vez.
    if (ruim) return telaCodigo(n, email, ruim, 400);
    const quem = await dados(env).usarCodigo(n, await resumir(`${email}:${codigo}`)), u = quem ? await conta(env, quem) : null;
    await dados(env).anotar(u ? u.email : 'Visitante', 'acesso', u ? u.id : '', u ? 'Entrou com código' : 'Código recusado', [email, deOnde(pedido)].filter(Boolean).join(' · '));
    if (!u) return telaCodigo(n, email, 'Código errado ou vencido.', 403);
    if (nova) await dados(env).mudarSenha(u.id, nova);
    return ir('/portal', await abrir(env, u));
  }
  return erro(403, 'Entre de novo no portal.');
};
export const sair = async (pedido: Request, env: Ambiente) => {
  const chave = await chaveSessao(pedido), s = chave ? await dados(env).lerSessao(chave) : null;
  if (s) await dados(env).anotar(s.email, 'acesso', '', 'Saiu do portal', deOnde(pedido));
  if (chave) await dados(env).fecharSessao(chave);
  return ir('/portal', biscoito('', 0));
};
