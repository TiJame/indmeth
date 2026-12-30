// Gestos das janelas: a folha acompanha o dedo, e o que está fora dela não sai do lugar.
import { calmo } from './pecas';

const raiz = document.documentElement;
/** Alguma área entre o toque e a janela ainda rola nesse sentido? */
const rolavel = (alvo: Element, ate: Element | null, dx: number, dy: number) => {
  for (let e: Element | null = alvo; e; e = e.parentElement) {
    const s = getComputedStyle(e), de = Math.abs(dx) > Math.abs(dy);
    if (de && e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(s.overflowX) && (dx > 0 ? e.scrollLeft > 0 : e.scrollLeft + e.clientWidth < e.scrollWidth - 1)) return true;
    if (!de && e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(s.overflowY) && (dy > 0 ? e.scrollTop > 0 : e.scrollTop + e.clientHeight < e.scrollHeight - 1)) return true;
    if (e === ate) break;
  }
  return false;
};
/** Com janela ou menu aberto, só rola o que tem conteúdo a mais. O resto fica preso. */
export const prender = () => {
  let x = 0, y = 0, modo: '' | 'rola' | 'preso' = '';
  document.addEventListener('touchstart', (e) => { [x, y, modo] = [e.touches[0].clientX, e.touches[0].clientY, '']; }, { passive: true, capture: true });
  document.addEventListener('touchmove', (e) => {
    if (e.touches.length > 1) { e.preventDefault(); return; }
    const alvo = e.target as Element, casa = alvo.closest?.('dialog, .lado') ?? null;
    if (!casa && !raiz.classList.contains('preso') && !raiz.classList.contains('menu')) return;
    if (!modo) {
      const dx = e.touches[0].clientX - x, dy = e.touches[0].clientY - y;
      if (!dx && !dy) return;
      modo = casa && (alvo.matches('input[type=range]') || rolavel(alvo, casa, dx, dy)) ? 'rola' : 'preso';
    }
    if (modo === 'preso' && e.cancelable) e.preventDefault();
  }, { passive: false });
};

/** Puxar para baixo fecha, puxar o cabeçalho para cima abre até o topo. No meio do texto, só rola. */
export const folha = (d: HTMLElement, v: HTMLElement, fechar: () => void, podeSair: () => boolean) => {
  let x0 = 0, y0 = 0, dy = 0, h0 = 0, cheia = 0, cabeca = false, modo: '' | 'talvez' | 'puxa' = '', trilha: [number, number][] = [];
  const solto = () => { v.style.transition = ''; v.style.transform = ''; d.style.removeProperty('--veu'); };
  const altura = (h: number, fim: () => void) => {
    if (calmo()) { fim(); return; }
    v.style.transition = ''; v.style.height = `${h}px`;
    setTimeout(() => { if (!modo) fim(); }, 340);
  };
  v.addEventListener('touchstart', (e) => {
    const alvo = e.target as HTMLElement;
    modo = '';
    if (e.touches.length > 1 || matchMedia('(min-width:901px)').matches) return;
    cabeca = !!alvo.closest('.pega, .cabeca');
    if (!cabeca && (alvo.closest('textarea, select, input[type=range], [draggable=true]') || alvo === document.activeElement)) return;
    for (let r: HTMLElement | null = alvo; r && r !== v; r = r.parentElement) if (r.scrollTop > 0 && !cabeca) return;
    [x0, y0, dy, modo] = [e.touches[0].clientX, e.touches[0].clientY, 0, 'talvez'];
    trilha = [[e.timeStamp, y0]];
  }, { passive: true });
  v.addEventListener('touchmove', (e) => {
    if (!modo) return;
    const y = e.touches[0].clientY, dx = e.touches[0].clientX - x0;
    dy = y - y0;
    // A primeira resposta decide tudo: depois dela o iPhone não deixa mais segurar a rolagem.
    if (modo === 'talvez') {
      if (!dx && !dy) return;
      if (Math.abs(dx) > Math.abs(dy) || (dy < 0 && !cabeca)) { modo = ''; return; }
      modo = 'puxa'; h0 = v.offsetHeight; cheia = innerHeight - 14 - parseFloat(getComputedStyle(v).getPropertyValue('--sobra') || '0');
      cheia = Math.max(h0, Math.min(cheia, parseFloat(getComputedStyle(v).maxHeight) || cheia));
      v.getAnimations().forEach((a) => a.cancel()); v.style.transition = 'none';
    }
    if (e.cancelable) e.preventDefault();
    trilha.push([e.timeStamp, y]); if (trilha.length > 6) trilha.shift();
    if (dy >= 0) { v.style.height = ''; v.style.transform = `translateY(${dy}px)`; d.style.setProperty('--veu', String(Math.max(0, 1 - dy / Math.max(320, h0)))); return; }
    const cabe = cheia - h0, passa = Math.max(0, -dy - cabe);
    v.style.height = `${h0 + Math.min(-dy, cabe)}px`;
    v.style.transform = passa ? `translateY(${-10 * Math.log1p(passa / 24)}px)` : '';
  }, { passive: false });
  const solta = (e: TouchEvent) => {
    if (modo !== 'puxa') { modo = ''; return; }
    modo = '';
    const [t, y] = trilha[0], pressa = (trilha.at(-1)![1] - y) / Math.max(16, e.timeStamp - t), alta = v.classList.contains('alta');
    if (dy < 0) {
      solto();
      if (cheia - h0 > 8 && (-dy > 48 || pressa < -0.4)) altura(cheia, () => { v.classList.add('alta'); v.style.height = ''; }); else if (v.style.height) altura(h0, () => (v.style.height = ''));
      return;
    }
    const some = e.type === 'touchend' && (pressa > 0.5 || (dy > Math.min(180, h0 * 0.32) && pressa > -0.2));
    if (some && !alta && podeSair()) { v.style.transition = ''; fechar(); return; }
    if (some && alta && pressa < 1.1 && dy < h0 * 0.5) { v.classList.remove('alta'); solto(); return; }
    solto();
    if (some) fechar();
  };
  v.addEventListener('touchend', solta); v.addEventListener('touchcancel', solta);
};

/** Quando o conteúdo muda de tamanho, a janela cresce ou encolhe em vez de pular. */
export const crescer = (v: HTMLElement, antes: number) => {
  const agora = v.offsetHeight;
  if (!calmo() && antes && Math.abs(agora - antes) > 24) v.animate([{ height: `${antes}px` }, { height: `${agora}px` }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
};
