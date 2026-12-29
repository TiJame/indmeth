// Portal: janelas de vidro sobrepostas, gestos, formulários sem recarregar, busca e quadros.
import { calcular, type Linha } from '../../worker/projeto';
import { montarEstudio } from './estudio';
import { montarGantt } from './gantt';
import { ligarPessoa } from './pessoa';
import { aviso, calmo, enviar, esc, marca, perguntar, trabalhando } from './pecas';
import { ligarPush, novidades } from './avisos';

const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
const principal = $('main')!;
// No aplicativo instalado a tela fica presa ao aparelho: sem zoom de pinça e sem arrastar a página.
for (const g of ['gesturestart', 'gesturechange']) document.addEventListener(g, (e) => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/portal/sw.js', { scope: '/portal' }).catch(() => {});

// ---------- janelas ----------
interface Janela { d: HTMLDialogElement; corpo: HTMLElement; url: string; sujo: boolean }
const pilha: Janela[] = [];
const ler = async (r: Response) => {
  if (!(r.headers.get('Content-Type') ?? '').includes('html')) throw new Error((await r.text()).slice(0, 240) || 'Não deu certo. Tente de novo.');
  const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
  if (doc.body.classList.contains('entrada')) { location.href = '/portal'; throw new Error('Entre de novo no portal.'); }
  return doc.querySelector('main')!;
};
const buscar = async (u: string) => ler(await fetch(u).catch(() => { throw new Error('Sem internet. Tente de novo.'); }));
const caminho = (u: string) => new URL(u, location.href);

const encher = (j: Janela, m: Element, url: string) => {
  const aba = $('[role=tab][aria-selected=true]', j.corpo)?.dataset.aba, y = j.corpo.scrollTop, tipo = (u: string) => caminho(u).pathname + [...caminho(u).searchParams.keys()].join(), mesma = tipo(url) === tipo(j.url);
  j.corpo.innerHTML = m.innerHTML; j.url = url; j.sujo = false;
  j.d.classList.toggle('larga', !!$('.mesa, .cal, .tabela, [data-larga]', j.corpo));
  // Título, situação e fechar ficam fora do que rola: nada passa por baixo deles.
  const cab = $('.cabeca', j.d)!, t = $('.topo', j.corpo), h1 = $('h1', j.corpo);
  j.d.setAttribute('aria-label', h1?.textContent ?? '');
  $$('.cabeca > :not(.fecha)', j.d).forEach((x) => x.remove());
  cab.prepend(...[h1, $('.topo-acoes > .selo', j.corpo)].filter((x) => x !== null));
  if (t && !t.textContent!.trim()) t.remove();
  montar(j.corpo);
  if (mesma && aba) $(`[data-aba="${aba}"]`, j.corpo)?.click();
  j.corpo.scrollTop = mesma ? y : 0;
};
const abrir = async (url: string) => {
  const d = document.createElement('dialog');
  d.className = 'janela';
  d.innerHTML = '<div class="vidro"><div class="pega" aria-hidden="true"></div><header class="cabeca"><button type="button" class="redondo fecha" aria-label="Fechar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header><div class="corpo"><div class="espera"></div></div></div>';
  $('.espera', d)!.append(marca());
  const j: Janela = { d, corpo: $('.corpo', d)!, url, sujo: false };
  document.body.append(d); d.showModal();
  pilha.push(j); empilhar();
  history.pushState({ janela: pilha.length }, '');
  d.addEventListener('cancel', (e) => { e.preventDefault(); fechar(); });
  d.addEventListener('mousedown', (e) => { if (e.target === d) d.addEventListener('mouseup', (f) => { if (f.target === d) fechar(); }, { once: true }); });
  $('.fecha', d)!.addEventListener('click', () => fechar());
  j.corpo.addEventListener('input', (e) => { if (!(e.target as HTMLElement).dataset.filtra) j.sujo = true; });
  puxar(j);
  try { const m = await buscar(url); if ('cheia' in (m as HTMLElement).dataset) { location.href = url; return; } if (d.isConnected) encher(j, m, url); } catch (e) { aviso((e as Error).message, true); fechar(true); }
};
const empilhar = () => { document.documentElement.classList.toggle('preso', pilha.length > 0); pilha.forEach((j, i) => { const n = pilha.length - 1 - i; j.d.style.setProperty('--fundo', String(n)); j.d.classList.toggle('atras', n > 0); }); };
const livrar = (j: Janela) => {
  j.d.classList.add('sai');
  const fim = () => { j.d.close(); j.d.remove(); };
  if (calmo()) fim(); else setTimeout(fim, 230);
};
/** Fechar é voltar no histórico: o gesto e o botão de voltar do aparelho fazem o mesmo. */
const fechar = async (certo = false) => {
  const j = pilha.at(-1);
  if (!j) return;
  if (!certo && j.sujo && !(await perguntar('Sair sem salvar o que você mudou?', 'Sair sem salvar', true))) return;
  j.sujo = false;
  history.back();
};
addEventListener('popstate', async (e) => {
  if (menuAberto()) { abrirMenu(false, true); return; }
  const n = (e.state as { janela?: number } | null)?.janela ?? 0;
  const j = pilha.at(-1);
  if (pilha.length <= n || !j) return;
  if (j.sujo) { history.pushState({ janela: pilha.length }, ''); fechar(); return; }
  while (pilha.length > n) livrar(pilha.pop()!);
  empilhar();
});
if (history.state?.janela) history.replaceState(null, '');

/** Puxar para baixo fecha; no meio do texto, só rola. */
const puxar = (j: Janela) => {
  const v = $('.vidro', j.d)!;
  let x0 = 0, y0 = 0, t0 = 0, dy = 0, modo: '' | 'talvez' | 'puxa' = '';
  v.addEventListener('touchstart', (e) => {
    const alvo = e.target as HTMLElement;
    let rola: HTMLElement | null = alvo;
    while (rola && rola !== v && !(rola.scrollTop > 0)) rola = rola.parentElement;
    if (e.touches.length > 1 || (rola && rola !== v) || alvo.closest('input,textarea,select,[draggable=true]')) { modo = ''; return; }
    [x0, y0, t0, dy, modo] = [e.touches[0].clientX, e.touches[0].clientY, e.timeStamp, 0, 'talvez'];
  }, { passive: true });
  v.addEventListener('touchmove', (e) => {
    if (!modo) return;
    dy = e.touches[0].clientY - y0;
    const dx = Math.abs(e.touches[0].clientX - x0);
    if (modo === 'talvez') { if (dy < -6 || dx > 12) { modo = ''; return; } if (dy < 10) return; modo = 'puxa'; v.style.transition = 'none'; }
    e.preventDefault();
    v.style.transform = `translateY(${Math.max(0, dy)}px)`;
    j.d.style.setProperty('--veu', String(Math.max(0, 1 - dy / 500)));
  }, { passive: false });
  const solta = (e: TouchEvent) => {
    if (modo !== 'puxa') { modo = ''; return; }
    modo = ''; v.style.transition = ''; j.d.style.removeProperty('--veu');
    const some = dy > 140 || dy / Math.max(1, e.timeStamp - t0) > 0.65;
    if (some && !j.sujo) { fechar(); return; }
    v.style.transform = '';
    if (some) fechar();
  };
  v.addEventListener('touchend', solta); v.addEventListener('touchcancel', solta);
};

const atualizar = async () => {
  try {
    const m = await buscar(location.href), y = scrollY, f = $<HTMLInputElement>('[data-filtra]', principal)?.value, chip = $('[data-chip][aria-pressed=true]', principal)?.dataset.chip;
    principal.innerHTML = m.innerHTML; montar(principal); scrollTo(0, y);
    const c = $<HTMLInputElement>('[data-filtra]', principal);
    if (c && f) { c.value = f; c.dispatchEvent(new Event('input')); }
    if (chip) $(`[data-chip="${chip}"]`, principal)?.click();
  } catch {}
  for (const j of pilha.slice(0, -1)) if (!j.sujo) { try { encher(j, await buscar(j.url), j.url); } catch {} }
  contar();
};

// ---------- cliques e formulários ----------
document.addEventListener('click', (e) => {
  const alvo = e.target as HTMLElement;
  const novo = $<HTMLDetailsElement>('.novo');
  if (novo?.open && !alvo.closest('.novo')) novo.open = false;
  $$<HTMLDetailsElement>('.mais[open]').forEach((m) => { if (!m.contains(alvo) || alvo.closest('button')) m.open = false; });
  const linha = alvo.closest('tr');
  const a = alvo.closest<HTMLAnchorElement>('a[data-janela]') ?? (linha && !alvo.closest('a,button,input') ? $<HTMLAnchorElement>('a[data-janela]', linha) : null);
  if (alvo.closest('[data-imprime]')) print();
  const dentro = alvo.closest('.janela') && alvo.closest<HTMLAnchorElement>('.troca a, .cal nav a, a[data-aqui]');
  if (dentro && !e.ctrlKey && !e.metaKey) { e.preventDefault(); const j = pilha.at(-1)!; trabalhando(buscar((dentro as HTMLAnchorElement).href).then((m) => encher(j, m, (dentro as HTMLAnchorElement).href))).catch((x) => aviso(x.message, true)); return; }
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  e.preventDefault();
  if (novo) novo.open = false;
  const u = a.href;
  if (procura?.open) procura.close();
  abrir(u);
});
const feito: Record<string, string> = { apagar: 'Apagado', criar: 'Cliente adicionado', aprovar: 'Aprovada', copiar: 'Duplicado', rascunho: 'Voltou a rascunho', enviar: 'Envio começou', gerar: '', refazer: '', publicar: '', convidar: 'Convite criado', reenviar: 'Convite renovado', bloquear: 'Acesso bloqueado', liberar: 'Acesso liberado', senha: 'Senha salva', sair: 'Outros aparelhos desconectados', publicada: 'Marcada como publicada', mandar: 'Orçamento enviado', link: 'Link liberado', aceito: 'Aceito. O serviço foi para pagamento', recusado: 'Marcado como recusado', contato: 'Primeiro contato registrado', fase: 'Fase alterada', pagar: 'Pagamento registrado', entregar: 'Cliente avisado', entregue: 'Entrega registrada', feedback: 'Avaliação registrada', nova: 'Tarefa incluída', ler: 'Tudo lido', base: 'Linha de base guardada', avisar: 'Aviso enviado', mudar: 'Banco trocado' };
document.addEventListener('submit', async (e) => {
  const f = e.target as HTMLFormElement;
  if (f.method !== 'post' || 'solto' in f.dataset || !document.body.classList.contains('com')) return;
  e.preventDefault();
  if (f.getAttribute('aria-busy')) return;
  const b = (e as SubmitEvent).submitter as HTMLButtonElement | null;
  if (!b?.formNoValidate) {
    const ruim = [...f.elements].find((x) => x instanceof HTMLElement && 'checkValidity' in x && !(x as HTMLInputElement).checkValidity()) as HTMLInputElement | undefined;
    if (ruim) { const p = ruim.closest<HTMLElement>('[data-painel]'); if (p) $(`[data-aba="${p.dataset.painel}"]`, p.parentElement!)?.click(); ruim.closest('details')?.setAttribute('open', ''); ruim.reportValidity(); return; }
  }
  if (b?.dataset.confirma && !(await perguntar(b.dataset.confirma, b.textContent?.trim() || 'Apagar', b.classList.contains('risco')))) return;
  const j = pilha.find((x) => x.d.contains(f));
  f.setAttribute('aria-busy', 'true'); b?.setAttribute('aria-busy', 'true');
  try {
    if (b?.value !== 'apagar') await (f as any).antes?.();
    const d = new URLSearchParams(new FormData(f) as any);
    if (b?.name) d.set(b.name, b.value);
    const r = await trabalhando(enviar(f.action, d)), m = await ler(r), volta = caminho(r.url), texto = feito[b?.value ?? ''] ?? 'Salvo';
    if ('cheia' in m.dataset) { location.href = r.url; return; }
    if (j && 'fecha' in f.dataset) { await fechar(true); setTimeout(atualizar, 60); } else if (j) {
      const lista = volta.pathname === location.pathname && ![...volta.searchParams.keys()].some((k) => ['id', 'ficha', 'funcoes'].includes(k));
      const outra = volta.pathname !== caminho(j.url).pathname;
      if (lista || (outra && !volta.search && volta.pathname !== '/portal/perfil') || (volta.pathname === caminho(j.url).pathname && volta.pathname !== '/portal/perfil' && !/[?&](id=|ficha=|funcoes)/.test(volta.search))) await fechar(true); else encher(j, m, r.url);
      setTimeout(atualizar, 60);
    } else if (volta.pathname === location.pathname) { principal.innerHTML = m.innerHTML; montar(principal); contar(); } else { location.href = r.url; return; }
    if (texto) aviso(texto);
  } catch (x) { aviso((x as Error).message, true); } finally { f.removeAttribute('aria-busy'); b?.removeAttribute('aria-busy'); }
});

// ---------- o que cada tela liga ----------
const plano = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function montar(r: ParentNode) {
  $$<HTMLFormElement>('form[method=post]', r).forEach((f) => { if (!('solto' in f.dataset)) f.noValidate = true; });
  $$('[role=tablist]', r).forEach((t) => {
    const casa = t.parentElement!, bs = $$('[data-aba]', t);
    const ir = (b: HTMLElement) => { bs.forEach((x) => x.setAttribute('aria-selected', String(x === b))); [...casa.children].forEach((p) => { if (p instanceof HTMLElement && p.dataset.painel) p.toggleAttribute('data-oculto', p.dataset.painel !== b.dataset.aba); }); t.closest<HTMLElement>('.mesa')?.setAttribute('data-aqui', b.dataset.aba!); b.scrollIntoView({ block: 'nearest', inline: 'center' }); };
    bs.forEach((b, i) => { b.addEventListener('click', () => ir(b)); b.addEventListener('keydown', (e) => { const n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -1; if (bs[n]) { bs[n].focus(); ir(bs[n]); } }); });
  });
  $$('[data-h]', r).forEach((e) => requestAnimationFrame(() => (e.style.height = `${e.dataset.h}%`)));
  $$('[data-l]', r).forEach((e) => e.style.setProperty('--l', `${e.dataset.l}%`));
  filtros(r); quadros(r); graficos(r);
  $$('[data-liga]', r).forEach((b) => b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); $$(`.cal-item[data-tipo="${b.dataset.liga}"]`, r).forEach((x) => (x.hidden = !on)); }));
  $$<HTMLFormElement>('form[data-conta]', r).forEach(conta);
  $$('[data-linhas]', r).forEach((caixa) => {
    caixa.addEventListener('change', (e) => { const x = e.target as HTMLInputElement; if (x.type === 'checkbox') (x.nextElementSibling as HTMLInputElement).value = x.checked ? '1' : '0'; });
    $('[data-mais-linha]', caixa.parentElement!)!.addEventListener('click', () => { if (caixa.children.length >= 60) return; const l = caixa.lastElementChild!.cloneNode(true) as HTMLElement, [m, o, t] = $$<HTMLInputElement>('input', l); m.checked = false; o.value = '0'; t.value = ''; caixa.append(l); t.focus(); });
  });
  $$('[data-espera]', r).forEach(vigiar);
  $$('[data-e]', r).forEach((e) => e.style.setProperty('--e', `${e.dataset.e}%`));
  $$('[data-gantt]', r).forEach((g) => montarGantt(g, abrir));
  $$('[data-macro]', r).forEach(macro);
  $$<HTMLFormElement>('.cal-form', r).forEach((f) => f.addEventListener('change', () => f.requestSubmit()));
  $$('[data-so-novo]', r).forEach((g) => { const c = $<HTMLSelectElement>('[name=cliente]', g.closest('form')!)!, ver = () => { g.toggleAttribute('data-oculto', !!c.value); $<HTMLInputElement>('[name=nome]', g)!.required = !c.value; }; c.addEventListener('change', ver); ver(); });
  $$('[data-mais-elo]', r).forEach((b) => b.addEventListener('click', () => { const casa = b.previousElementSibling!, l = casa.lastElementChild!.cloneNode(true) as HTMLElement; $$<HTMLSelectElement>('select', l).forEach((s) => (s.selectedIndex = 0)); casa.append(l); }));
  montarEstudio(r); ligarPessoa(r); ligarPush(r);
  $$('[data-copia-texto]', r).forEach((b) => b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(b.dataset.copiaTexto!); aviso('Link copiado'); } catch { aviso('Não consegui copiar.', true); } }));
}
const filtros = (r: ParentNode) => {
  const campo = $<HTMLInputElement>('[data-filtra]', r), chips = $('[data-chips]', r), alvo = campo?.dataset.filtra ?? chips?.dataset.chips;
  if (!alvo) return;
  let grupo = '';
  const passar = () => {
    const q = plano(campo?.value.trim() ?? '');
    $$(alvo, r).forEach((x) => (x.hidden = !((!grupo || x.dataset.grupo === grupo) && plano(x.dataset.texto ?? '').includes(q))));
    somar(r);
  };
  campo?.addEventListener('input', passar);
  chips?.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-chip]'); if (!b) return; grupo = b.dataset.chip!; $$('[data-chip]', chips).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); passar(); });
};
const somar = (r: ParentNode) => $$('.coluna', r).forEach((c) => ($('[data-soma]', c)!.textContent = String($$('.ficha:not([hidden])', c).length)));
const quadros = (r: ParentNode) => $$('[data-quadro]', r).forEach((q) => {
  let vai: HTMLElement | null = null;
  const casa = (e: Event) => (e.target as HTMLElement).closest<HTMLElement>('[data-solta], [data-dia]');
  q.addEventListener('dragstart', (e) => { vai = (e.target as HTMLElement).closest('[data-arrasta]'); if (!vai) return; e.dataTransfer!.effectAllowed = 'move'; e.dataTransfer!.setData('text/plain', ''); requestAnimationFrame(() => vai?.classList.add('voando')); });
  q.addEventListener('dragover', (e) => { const c = casa(e); if (!vai || !c) return; e.preventDefault(); $$('.recebe', q).forEach((x) => x !== c && x.classList.remove('recebe')); c.classList.add('recebe'); });
  q.addEventListener('dragend', () => { vai?.classList.remove('voando'); $$('.recebe', q).forEach((x) => x.classList.remove('recebe')); vai = null; });
  q.addEventListener('drop', async (e) => {
    const c = casa(e), x = vai, de = x?.parentElement, antes = x?.nextSibling ?? null;
    if (!x || !c || !de || c.contains(x)) return;
    e.preventDefault();
    // Mudar de fase à mão pede o motivo.
    if (q.dataset.campo === 'fase') { c.classList.remove('recebe'); abrir(`/portal/servicos?mudar=${x.dataset.arrasta}&fase=${c.dataset.solta}`); return; }
    ($('.pilha', c) ?? c).append(x); c.classList.remove('livre'); somar(q);
    const campo = q.dataset.campo!;
    try { await enviar(q.dataset.quadro!, { acao: 'mover', [campo === 'etapa' ? 'chave' : 'id']: x.dataset.arrasta!, [campo]: c.dataset.solta ?? c.dataset.dia! }); aviso('Movido'); contar(); } catch (y) { de.insertBefore(x, antes); somar(q); aviso((y as Error).message, true); }
  });
});
const graficos = (r: ParentNode) => $$('[data-grafico]', r).forEach((g) => {
  const dica = document.createElement('div'); dica.className = 'dica'; dica.hidden = true; g.append(dica);
  const cs = $('.colunas', g)!;
  const ver = (e: PointerEvent) => {
    const x = cs.getBoundingClientRect(), i = Math.min(cs.children.length - 1, Math.max(0, Math.floor(((e.clientX - x.left) / x.width) * cs.children.length))), c = cs.children[i] as HTMLElement;
    [...cs.children].forEach((k) => k.classList.toggle('viva', k === c));
    const [d, a, b] = c.dataset.dica!.split('|');
    dica.innerHTML = `<b>${esc(a)}</b><span>${esc(b)}</span><small>${esc(d)}</small>`; dica.hidden = false;
    const p = g.getBoundingClientRect(), m = c.getBoundingClientRect(); dica.style.left = `${Math.min(p.width - dica.offsetWidth, Math.max(0, m.left - p.left + m.width / 2 - dica.offsetWidth / 2))}px`;
  };
  cs.addEventListener('pointermove', ver); cs.addEventListener('pointerdown', ver);
  cs.addEventListener('pointerleave', () => { dica.hidden = true; $$('.viva', cs).forEach((k) => k.classList.remove('viva')); });
});
const numero = (t: string) => { const s = t.replace(/[^\d.,]/g, ''); return Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, '') : s) || 0; };
const conta = (f: HTMLFormElement) => {
  const caixa = $('[data-itens]', f)!, c = (n: string) => f.elements.namedItem(n) as HTMLInputElement;
  const fazer = () => {
    const $$$ = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: c('moeda').value });
    let t = 0;
    for (const l of caixa.children) { const v = Math.round(numero($<HTMLInputElement>('[name=q]', l)!.value) * numero($<HTMLInputElement>('[name=v]', l)!.value) * 100) / 100; t += v; $('output', l)!.textContent = v ? $$$(v) : ''; }
    $('[data-total]', f)!.textContent = $$$(Math.max(0, t - numero(c('desconto').value)));
  };
  f.addEventListener('input', fazer); fazer();
  $('[data-mais]', f)!.addEventListener('click', () => { if (caixa.children.length >= 40) return; const l = caixa.firstElementChild!.cloneNode(true) as HTMLElement; $$<HTMLInputElement>('input', l).forEach((i) => (i.value = '')); $('output', l)!.textContent = ''; caixa.append(l); $('input', l)!.focus(); });
};
/** Prévia do cronograma macro, com as mesmas contas do servidor. */
const macro = (s: HTMLElement) => {
  const f = s.closest('form')!, caixa = $('[data-etapas]', s)!, saida = $('[data-previa]', s)!, c = (n: string) => f.elements.namedItem(n) as HTMLInputElement;
  const fazer = () => {
    let antes = '';
    const casas = [...caixa.children] as HTMLElement[], cal = Number(c('m_cal').value) as 5 | 6 | 7, inicio = c('m_inicio').value;
    casas.forEach((l, i) => { $('select', l)!.toggleAttribute('data-primeira', !i); $('output', l)!.textContent = ''; });
    const l = casas.map((e, i) => ({ e, nome: $<HTMLInputElement>('[name=m_n]', e)!.value.trim(), dias: Number($<HTMLInputElement>('[name=m_d]', e)!.value) || 0, junto: i > 0 && $<HTMLSelectElement>('select', e)!.value === '1' })).filter((x) => x.nome);
    if (!l.length || !/^20\d\d-\d\d-\d\d$/.test(inicio)) { saida.textContent = ''; return; }
    const linhas = l.map((x, i) => { const id = String(i), depende = antes ? JSON.stringify([{ id: antes, tipo: x.junto ? 'II' : 'TI', folga: 0 }]) : '[]'; antes = id; return { id, servico: '', pai: '', ordem: i, nome: x.nome, dias: x.dias, minimo: '', pct: 0, prioridade: 3, depende, responsavel: '', nota: '', real_inicio: '', real_fim: '', inicio: '', fim: '' } as Linha; });
    const r = calcular(linhas, cal, inicio, inicio), n = (d: string) => Date.parse(`${d}T12:00:00Z`) / 86_400_000, de = Math.min(...r.map((x) => n(x.inicio))), todo = Math.max(...r.map((x) => n(x.fim))) + 1 - de, dia = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;
    r.forEach((x, i) => ($('output', l[i].e)!.textContent = x.dias ? `${dia(x.inicio)} a ${dia(x.fim)}` : dia(x.inicio)));
    saida.innerHTML = `${r.map((x) => `<div><span>${esc(x.nome)}</span><svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><rect class="fundo" width="100" height="10"/><rect x="${((n(x.inicio) - de) / todo) * 100}" width="${Math.max(1.5, ((n(x.fim) + 1 - n(x.inicio)) / todo) * 100)}" height="10"/></svg></div>`).join('')}<p>De ${dia(r.map((x) => x.inicio).sort()[0])} a ${dia(r.map((x) => x.fim).sort().at(-1)!)}</p>`;
  };
  s.addEventListener('input', fazer); fazer();
  $('[data-mais-etapa]', s)!.addEventListener('click', () => { if (caixa.children.length >= 60) return; const l = caixa.lastElementChild!.cloneNode(true) as HTMLElement; $$<HTMLInputElement>('input', l).forEach((i) => (i.value = '')); caixa.append(l); fazer(); $('input', l)!.focus(); });
};
const vigiar = (e: HTMLElement) => {
  const u = e.dataset.espera!;
  const olhar = async () => {
    if (!e.isConnected) return;
    try {
      const m = await buscar(u);
      if (!m.querySelector('[data-espera]') && e.isConnected) {
        const j = pilha.find((x) => x.d.contains(e));
        if (j) encher(j, m, u); else { principal.innerHTML = m.innerHTML; montar(principal); }
        if (j) atualizar();
        return;
      }
    } catch {}
    setTimeout(olhar, 3000);
  };
  setTimeout(olhar, 2500);
};

// ---------- menu, busca e contadores ----------
const raiz = document.documentElement, lado = $('#lado');
const menuAberto = () => raiz.classList.contains('menu');
const abrirMenu = (sim: boolean, veio = false) => { if (sim === menuAberto()) return; raiz.classList.toggle('menu', sim); if (sim) history.pushState({ menu: 1 }, ''); else if (!veio) history.back(); };
if (localStorage.getItem('menu') === 'magro') raiz.classList.add('magro');
$('#recolher')?.addEventListener('click', () => { const m = raiz.classList.toggle('magro'); localStorage.setItem('menu', m ? 'magro' : ''); });
$('#abrir-menu')?.addEventListener('click', () => abrirMenu(!menuAberto()));
if (lado) {
  const veu = document.createElement('div'); veu.className = 'veu'; lado.after(veu);
  veu.addEventListener('click', () => abrirMenu(false));
  let y0 = 0, dy = 0;
  lado.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; dy = 0; }, { passive: true });
  lado.addEventListener('touchmove', (e) => { if (!menuAberto() || lado.scrollTop > 0) return; dy = e.touches[0].clientY - y0; if (dy > 8) { e.preventDefault(); lado.style.transition = 'none'; lado.style.transform = `translateY(${dy}px)`; } }, { passive: false });
  lado.addEventListener('touchend', () => { lado.style.transition = lado.style.transform = ''; if (dy > 90) abrirMenu(false); dy = 0; });
}
let procura: HTMLDialogElement | null = null;
const procurar = () => {
  if (!procura) {
    procura = document.createElement('dialog'); procura.className = 'procurar';
    procura.innerHTML = '<div class="vidro"><input type="search" placeholder="Cliente, orçamento, serviço ou publicação" aria-label="Buscar no portal" autocomplete="off"><div class="achados"></div></div>';
    document.body.append(procura);
    const c = $<HTMLInputElement>('input', procura)!, saida = $('.achados', procura)!;
    let t = 0, vez = 0;
    const ir = async () => { const m = ++vez; try { const x = await buscar(`/portal/busca?q=${encodeURIComponent(c.value)}`); if (m === vez) saida.innerHTML = x.innerHTML; } catch (e) { aviso((e as Error).message, true); } };
    c.addEventListener('input', () => { clearTimeout(t); t = window.setTimeout(ir, 220); });
    procura.addEventListener('click', (e) => { if (e.target === procura) procura!.close(); });
    procura.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); procura!.close(); return; } const l = [c, ...$$('a', saida)], i = l.indexOf(document.activeElement as HTMLElement); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); l[(i + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length].focus(); } });
    ir();
  }
  if (!procura.open) procura.showModal();
  $<HTMLInputElement>('input', procura)!.select();
};
$('#procura')?.addEventListener('click', procurar);
addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && document.body.classList.contains('com')) { e.preventDefault(); procurar(); } });
let contado = 0;
const contar = async () => {
  if (!document.body.classList.contains('com')) return;
  contado = Date.now();
  try {
    const { contas: n, novas, agora } = (await (await fetch(`/portal/avisos?desde=${sessionStorage.getItem('desde') ?? ''}`)).json()) as { contas: Record<string, number>; novas: { id: string; titulo: string; texto: string; link: string }[]; agora: number };
    sessionStorage.setItem('desde', String(agora)); novidades(novas, abrir);
    $$('.conta').forEach((b) => { const v = n[b.dataset.conta!] ?? 0; b.hidden = !v; b.textContent = v > 99 ? '99+' : String(v); });
    const t = n.sino ?? 0;
    if ('setAppBadge' in navigator) (t ? (navigator as any).setAppBadge(t) : (navigator as any).clearAppBadge()).catch(() => {});
  } catch {}
};
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - contado > 30_000) { contar(); if (!pilha.length && !$('form[method=post]', principal)) atualizar(); } });
navigator.serviceWorker?.addEventListener('message', (e) => { if (e.data === 'aviso') contar(); });
setInterval(() => { if (!document.hidden) contar(); }, 60_000);
// Troca de tela: a marca aparece se a página demorar.
addEventListener('click', (e) => { const a = (e.target as HTMLElement).closest?.<HTMLAnchorElement>('a[href]'); if (!a || e.defaultPrevented || a.target || e.ctrlKey || e.metaKey || e.shiftKey || a.origin !== location.origin || a.hash || a.download) return; trabalhando(new Promise((ok) => { addEventListener('pageshow', ok, { once: true }); setTimeout(ok, 15_000); })); });
addEventListener('submit', (e) => { if (!e.defaultPrevented) trabalhando(new Promise((ok) => { addEventListener('pageshow', ok, { once: true }); setTimeout(ok, 15_000); })); });
montar(principal); contar();
