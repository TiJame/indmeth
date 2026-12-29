// Peças comuns do portal: pedidos ao servidor, avisos e perguntas.
export const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const enviar = async (u: string, d: Record<string, string> | URLSearchParams) => {
  const r = await fetch(u, { method: 'POST', body: new URLSearchParams(d) }).catch(() => { throw new Error('Sem internet. Tente de novo.'); });
  if (!r.ok) throw new Error((await r.text()).slice(0, 240) || 'Não deu certo. Tente de novo.');
  return r;
};
let sumir = 0;
export const aviso = (texto: string, ruim = false) => {
  let a = document.querySelector<HTMLElement>('.aviso-tela');
  if (!a) { a = document.createElement('div'); a.className = 'aviso-tela'; a.setAttribute('popover', 'manual'); a.setAttribute('role', 'status'); document.body.append(a); }
  a.textContent = texto; a.classList.toggle('ruim', ruim);
  // Fecha e abre para ficar acima da janela que estiver na frente.
  try { a.hidePopover(); } catch {}
  a.showPopover();
  clearTimeout(sumir);
  sumir = window.setTimeout(() => { try { a.hidePopover(); } catch {} }, ruim ? 6000 : 2600);
};
export const perguntar = (texto: string, sim = 'Confirmar', risco = false) => new Promise<boolean>((ok) => {
  const d = document.createElement('dialog');
  d.className = 'pergunta';
  d.innerHTML = `<form method="dialog"><p>${esc(texto)}</p><div class="acoes"><button value="sim" class="${risco ? 'risco' : ''}">${esc(sim)}</button><button value="" class="claro"${risco ? ' autofocus' : ''}>Voltar</button></div></form>`;
  d.addEventListener('close', () => { ok(d.returnValue === 'sim'); d.remove(); });
  d.addEventListener('click', (e) => { if (e.target === d) d.close(''); });
  document.body.append(d); d.showModal();
});
