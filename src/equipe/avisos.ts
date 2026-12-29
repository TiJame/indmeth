// Avisos no aparelho: ligar, testar e desligar; e a faixa que aparece quando algo chega com o portal aberto.
import { aviso, enviar, esc } from './pecas';

const bytes = (t: string) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const suporta = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const maca = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const instalado = matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;
const inscricao = async () => (suporta ? (await navigator.serviceWorker.ready).pushManager.getSubscription() : null);
const guardar = (s: PushSubscription) => { const j = s.toJSON(); return enviar('/portal/notificacoes', { acao: 'ligar', endpoint: s.endpoint, p256dh: j.keys!.p256dh, auth: j.keys!.auth }); };
// Uma vez por sessão, liga de novo este aparelho à conta que entrou.
if (suporta && document.body.classList.contains('com') && Notification.permission === 'granted' && !sessionStorage.getItem('push')) inscricao().then((s) => s && guardar(s).then(() => sessionStorage.setItem('push', '1'))).catch(() => {});

export const ligarPush = (raiz: ParentNode) => raiz.querySelectorAll<HTMLElement>('[data-push]').forEach(async (c) => {
  const texto = c.querySelector('[data-push-texto]')!, b = c.querySelector<HTMLButtonElement>('[data-push-botao]')!;
  const mostrar = (t: string, botao = '') => { texto.textContent = t; b.textContent = botao; b.hidden = !botao; c.hidden = false; };
  if (!suporta) { mostrar(maca && !instalado ? 'Para receber avisos no iPhone, toque em Compartilhar, depois em Adicionar à Tela de Início, e abra o portal pelo ícone.' : 'Este navegador não recebe avisos.'); return; }
  if (Notification.permission === 'denied') { mostrar('Os avisos estão bloqueados neste aparelho. Libere nas configurações do navegador ou do celular.'); return; }
  let s = await inscricao().catch(() => null);
  const estado = () => (s ? mostrar('Avisos ligados neste aparelho.', 'Testar') : mostrar('Receba os avisos do portal neste aparelho, mesmo com ele fechado.', 'Ligar avisos'));
  const desliga = document.createElement('button');
  desliga.type = 'button'; desliga.className = 'risco leve'; desliga.textContent = 'Desligar'; desliga.hidden = !s; b.after(desliga);
  desliga.addEventListener('click', async () => { if (!s) return; await enviar('/portal/notificacoes', { acao: 'desligar', endpoint: s.endpoint }).catch(() => {}); await s.unsubscribe().catch(() => {}); s = null; desliga.hidden = true; estado(); });
  b.addEventListener('click', async () => {
    b.setAttribute('aria-busy', 'true');
    try {
      if (s) { await enviar('/portal/notificacoes', { acao: 'testar', endpoint: s.endpoint }); aviso('Aviso de teste enviado'); return; }
      if ((await Notification.requestPermission()) !== 'granted') { mostrar('Os avisos não foram liberados neste aparelho.'); return; }
      const { chave } = await (await fetch('/portal/notificacoes?chave')).json();
      s = await (await navigator.serviceWorker.ready).pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(chave) });
      await guardar(s); desliga.hidden = false; aviso('Avisos ligados');
    } catch (e) { aviso((e as Error).message || 'Não deu para ligar os avisos.', true); } finally { b.removeAttribute('aria-busy'); if (Notification.permission === 'granted') estado(); }
  });
  estado();
});

const fila: { id: string; titulo: string; texto: string; link: string }[] = [];
let aberta = false;
const proxima = (abrir: (u: string) => void) => {
  const n = fila.shift();
  aberta = !!n;
  if (!n) return;
  const f = document.createElement('div'), janela = !/\/cronograma/.test(n.link), url = `${n.link}${n.link.includes('?') ? '&' : '?'}aviso=${n.id}`;
  f.className = 'banner'; f.setAttribute('popover', 'manual'); f.setAttribute('role', 'status');
  f.innerHTML = `<a href="${esc(url)}"><b>${esc(n.titulo)}</b><span>${esc(n.texto)}</span></a><button type="button" aria-label="Fechar">×</button>`;
  document.body.append(f); f.showPopover();
  const fechar = () => { clearTimeout(t); f.remove(); proxima(abrir); }, t = window.setTimeout(fechar, 7000);
  f.querySelector('button')!.addEventListener('click', fechar);
  f.querySelector('a')!.addEventListener('click', (e) => { if (!janela) return; e.preventDefault(); fechar(); abrir(url); });
};
export const novidades = (l: typeof fila, abrir: (u: string) => void) => { fila.push(...l); if (!aberta) proxima(abrir); };
