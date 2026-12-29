// Gantt do serviço: lista editável à esquerda, barras em SVG à direita. As datas vêm prontas do servidor; aqui só se desenha e se arrasta.
import { aviso, enviar, esc } from './pecas';

interface Elo { id: string; tipo: 'TI' | 'II' | 'TT' | 'IT'; folga: number }
interface Linha { id: string; pai: string; nome: string; dias: number; pct: number; prioridade: number; inicio: string; fim: string; nivel: number; numero: string; resumo: boolean; critica: boolean; atrasada: boolean; quem: string; elos: Elo[]; b: [string, string] | null }
interface Resumo { fim: string; pct: number; plano: number; total: number; feitas: number; atrasadas: number; baseFim: string; desvio: number }
interface Plano { servico: string; hoje: string; cal: 5 | 6 | 7; edita: boolean; progresso: boolean; resumo: Resumo | null; linhas: Linha[] }

const DIA = 86_400_000, ALTO = 44, CAB = 52, escalas = { dia: 34, semana: 15, mes: 5 } as const;
type Escala = keyof typeof escalas;
const n = (d: string) => Math.round(Date.parse(`${d}T12:00:00Z`) / DIA), d = (k: number) => new Date(k * DIA + DIA / 2).toISOString().slice(0, 10);
const curta = (x: string) => `${x.slice(8)}/${x.slice(5, 7)}/${x.slice(2, 4)}`;
// O que a pessoa escolheu continua valendo quando a tela se refaz.
const fechadas = new Set<string>();
const guarda = (k: string, v?: string) => { try { if (v === undefined) return localStorage.getItem(k) ?? ''; localStorage.setItem(k, v); } catch {} return ''; };
let rolagem: { servico: string; x: number; y: number } | null = null;

export const montarGantt = (casa: HTMLElement, abrir: (u: string) => void) => {
  let p = JSON.parse(casa.dataset.gantt!) as Plano, escala = (guarda('gantt-escala') || (p.linhas.length && n(p.linhas.reduce((a, x) => (x.fim > a ? x.fim : a), '')) - n(p.linhas[0].inicio) > 120 ? 'mes' : 'semana')) as Escala;
  if (!(escala in escalas)) escala = 'semana';
  const pagina = casa.closest('main')!, zoom = pagina.querySelector('[data-zoom]');
  const visiveis = () => { const some = new Set<string>(); return p.linhas.filter((l) => { if (some.has(l.pai)) { some.add(l.id); return false; } if (fechadas.has(l.id)) some.add(l.id); return true; }); };

  const mandar = async (campos: Record<string, string>, texto = 'Salvo') => {
    casa.setAttribute('aria-busy', 'true');
    try { p = await (await enviar('/portal/cronograma', { json: '1', servico: p.servico, ...campos })).json(); cifras(); if (texto) aviso(texto); return true; }
    catch (e) { aviso((e as Error).message, true); return false; }
    finally { casa.removeAttribute('aria-busy'); desenhar(); }
  };
  const cifras = () => {
    const c = pagina.querySelectorAll<HTMLElement>('[data-cifras] .cifra'), r = p.resumo;
    if (!r || c.length < 4) return;
    const por = (k: number, valor: string, rotulo?: string) => { c[k].querySelector('b')!.textContent = valor; if (rotulo) c[k].querySelector('span')!.textContent = rotulo; };
    por(0, `${r.pct}%`); por(1, `${r.plano}%`); por(3, `${r.feitas}/${r.total}`, r.atrasadas ? `tarefas, ${r.atrasadas} em atraso` : 'tarefas prontas');
    por(2, new Date(`${r.fim}T12:00:00Z`).toLocaleDateString('pt-BR', { dateStyle: 'medium', timeZone: 'UTC' }), !r.baseFim ? 'fim previsto' : r.desvio ? `fim previsto, ${Math.abs(r.desvio)} dias úteis ${r.desvio > 0 ? 'depois' : 'antes'}` : 'fim previsto, no prazo');
  };

  const desenhar = () => {
    const vis = visiveis(), px = escalas[escala], datas = p.linhas.flatMap((l) => [l.inicio, l.fim, ...(l.b ?? [])]).filter(Boolean);
    const de = Math.min(n(p.hoje), ...datas.map(n)) - (escala === 'mes' ? 14 : 5), ate = Math.max(n(p.hoje), ...datas.map(n)) + (escala === 'mes' ? 60 : 21), W = (ate - de) * px, H = Math.max(1, vis.length) * ALTO, X = (x: string | number) => ((typeof x === 'string' ? n(x) : x) - de) * px;
    const folga = (k: number) => { const s = new Date(k * DIA + DIA / 2).getUTCDay(); return p.cal !== 7 && (s === 0 || (s === 6 && p.cal === 5)); };
    // Cabeçalho: meses em cima; embaixo, dias ou começos de semana.
    let cab = '', fundo = '';
    for (let k = de; k < ate; k++) {
      const x = new Date(k * DIA + DIA / 2), dd = x.getUTCDate(), sem = x.getUTCDay();
      if (dd === 1 || k === de) { cab += `<text class="mes" x="${X(k) + 6}" y="19">${x.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric', timeZone: 'UTC' }).replace('.', '')}</text>`; if (dd === 1) { fundo += `<path class="g-mes" d="M${X(k)} 0V${H}"/>`; cab += `<path class="g-mes" d="M${X(k)} 0V${CAB}"/>`; } }
      if (escala === 'dia' ? true : escala === 'semana' ? sem === 1 : sem === 1 && dd <= 28 && Math.floor((dd - 1) / 7) % 2 === 0) cab += `<text x="${X(k) + (escala === 'dia' ? px / 2 : 3)}" y="42"${escala === 'dia' ? ' text-anchor="middle"' : ''}>${dd}</text>`;
      if (escala !== 'mes' && folga(k)) fundo += `<rect class="g-folga" x="${X(k)}" width="${px}" height="${H}"/>`;
    }
    for (let i = 1; i <= vis.length; i++) fundo += `<path class="g-risca" d="M0 ${i * ALTO - 0.5}H${W}"/>`;
    const onde = new Map(vis.map((l, i) => [l.id, i])), ini = (l: Linha) => X(l.inicio), fim = (l: Linha) => X(n(l.fim) + 1), marco = (l: Linha) => !l.resumo && l.dias === 0;
    let setas = '', barras = '';
    for (const l of vis) for (const e of l.elos) {
      const i = onde.get(e.id), o = vis[i ?? -1];
      if (!o) continue;
      const meio = (y: number) => y * ALTO + ALTO / 2, y1 = meio(i!), y2 = meio(onde.get(l.id)!), saiFim = e.tipo === 'TI' || e.tipo === 'TT', chegaIni = e.tipo === 'TI' || e.tipo === 'II';
      const x1 = marco(o) ? X(o.inicio) + (saiFim ? 9 : -9) : saiFim ? fim(o) : ini(o), x2 = marco(l) ? X(l.inicio) + (chegaIni ? -9 : 9) : chegaIni ? ini(l) : fim(l), a = x1 + (saiFim ? 8 : -8), b = x2 + (chegaIni ? -10 : 10), direto = saiFim === chegaIni && (chegaIni ? b >= a : b <= a);
      setas += `<path class="g-elo${l.critica && o.critica ? ' critica' : ''}" d="M${x1} ${y1}H${a}V${direto ? y2 : y2 + (y2 > y1 ? -ALTO / 2 : ALTO / 2)}${direto ? '' : `H${b}V${y2}`}H${x2 + (chegaIni ? -5 : 5)}"/><path class="g-ponta${l.critica && o.critica ? ' critica' : ''}" d="M${x2} ${y2}l${chegaIni ? '-7 -4v8' : '7 -4v8'}z"/>`;
    }
    vis.forEach((l, i) => {
      const y = i * ALTO, a = ini(l), w = Math.max(4, fim(l) - a), classe = `g-barra${l.critica ? ' critica' : ''}${l.atrasada ? ' atrasada' : ''}${l.pct >= 100 ? ' pronta' : ''}`;
      const base = l.b && !l.resumo ? `<rect class="g-base" x="${X(l.b[0])}" y="${y + 34}" width="${Math.max(4, X(n(l.b[1]) + 1) - X(l.b[0]))}" height="4" rx="2"/>` : '', dica = `<title>${esc(l.nome)}: ${curta(l.inicio)} a ${curta(l.fim)}, ${l.pct}%</title>`;
      const texto = `<text class="g-lado" x="${(marco(l) ? a + 14 : a + w) + 13}" y="${y + 26}">${marco(l) ? curta(l.inicio) : `${Math.round(l.pct)}%`}</text>`;
      barras += `<g class="${classe}" data-id="${l.id}">${dica}${base}${l.resumo ? `<path class="g-resumo" d="M${a} ${y + 14}H${a + w}V${y + 28}L${a + w - 7} ${y + 21}H${a + 7}L${a} ${y + 28}Z"/>` : marco(l) ? `<path class="g-marco" d="M${a} ${y + 12}l10 10l-10 10l-10-10z"/>` : `<rect class="g-corpo" x="${a}" y="${y + 11}" width="${w}" height="20" rx="6"/>${l.pct ? `<rect class="g-pronto" x="${a}" y="${y + 11}" width="${Math.max(4, (w * l.pct) / 100)}" height="20" rx="6"/>` : ''}${p.edita ? `<rect class="g-puxa" x="${a + w - 8}" y="${y + 7}" width="12" height="28"/><circle class="g-liga" cx="${a + w + 4}" cy="${y + 21}" r="5"/>` : ''}`}${texto}</g>`;
    });
    const hj = X(p.hoje) + px / 2, sim = (x: boolean) => (x ? '' : ' disabled');
    const linha = (l: Linha) => `<div class="g-linha n${Math.min(5, l.nivel)}${l.resumo ? ' resumo' : ''}${l.atrasada ? ' atrasada' : ''}" data-id="${l.id}"><span class="g-num">${l.numero}</span><span class="g-nome">${l.resumo ? `<button type="button" class="g-abre" aria-expanded="${!fechadas.has(l.id)}" aria-label="Mostrar ou esconder subtarefas"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>` : ''}<button type="button" class="g-ver">${l.prioridade < 3 ? `<i class="ponto p-${l.prioridade === 1 ? 'vermelho' : 'laranja'}" title="${l.prioridade === 1 ? 'Urgente' : 'Importante'}"></i>` : ''}<span>${esc(l.nome)}</span></button></span><label class="g-dias"><input type="number" min="0" max="999" data-campo="dias" aria-label="Duração de ${esc(l.nome)}" value="${l.dias}"${sim(p.edita && !l.resumo)}></label><span class="g-data"><input type="date" data-campo="inicio" aria-label="Início" value="${l.inicio}"${sim(p.edita && !l.resumo)}></span><span class="g-data"><input type="date" data-campo="fim" aria-label="Fim" value="${l.fim}"${sim(p.edita && !l.resumo)}></span><span class="g-quem">${esc(l.quem.split(' ')[0])}</span><label class="g-pct"><input type="number" min="0" max="100" step="5" data-campo="pct" aria-label="Progresso de ${esc(l.nome)}" value="${Math.round(l.pct)}"${sim(p.edita && p.progresso && !l.resumo)}></label></div>`;
    const x0 = casa.scrollLeft, y0 = casa.scrollTop, primeira = !casa.childElementCount;
    casa.classList.toggle('tudo', guarda('gantt-colunas') === 'tudo');
    casa.innerHTML = `<div class="g-canto g-linha"><span class="g-num">Nº</span><span class="g-nome">Tarefa</span><span class="g-dias">Dias</span><span class="g-data">Início</span><span class="g-data">Fim</span><span class="g-quem">Quem</span><span class="g-pct">%</span></div><svg class="g-cab" width="${W}" height="${CAB}" viewBox="0 0 ${W} ${CAB}">${cab}<rect class="g-hoje-n" x="${hj - 18}" y="26" width="36" height="22" rx="8"/><text class="g-hoje-t" x="${hj}" y="42" text-anchor="middle">Hoje</text></svg><div class="g-lista">${vis.map(linha).join('') || '<p class="vazio">Nenhuma tarefa ainda.</p>'}</div><svg class="g-tela" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${fundo}<path class="g-hoje" d="M${hj} 0V${H}"/>${setas}${barras}</svg>`;
    if (p.edita) { const f = document.createElement('form'); f.className = 'g-nova'; f.dataset.solto = ''; f.innerHTML = '<input name="nome" maxlength="200" placeholder="Escreva uma nova tarefa e aperte Enter" aria-label="Nova tarefa">'; casa.append(f); f.addEventListener('submit', async (e) => { e.preventDefault(); const nome = (f.elements.namedItem('nome') as HTMLInputElement).value.trim(); if (nome && (await mandar({ acao: 'nova', nome }, 'Tarefa incluída'))) casa.querySelector<HTMLInputElement>('.g-nova input')?.focus(); }); }
    if (!primeira) casa.scrollTo(x0, y0);
    else if (rolagem?.servico === p.servico) casa.scrollTo(rolagem.x, rolagem.y);
    // Começa mostrando hoje, ou o início do projeto se ele for depois.
    else casa.scrollLeft = Math.max(0, X(Math.max(n(p.hoje), n(p.linhas[0]?.inicio ?? p.hoje))) - 90);
    zoom?.querySelectorAll<HTMLElement>('[data-z]').forEach((b) => b.toggleAttribute('aria-current', b.dataset.z === escala));
    arrastar(px);
  };

  const arrastar = (px: number) => {
    const tela = casa.querySelector<SVGSVGElement>('.g-tela')!;
    tela.addEventListener('pointerdown', (e) => {
      const alvo = e.target as SVGElement, g = alvo.closest<SVGGElement>('[data-id]'), l = p.linhas.find((x) => x.id === g?.dataset.id);
      if (!g || !l || e.button) return;
      const x0 = e.clientX, y0 = e.clientY, puxa = alvo.classList.contains('g-puxa'), liga = alvo.classList.contains('g-liga'), pode = p.edita && !l.resumo && e.pointerType !== 'touch', caixa = tela.getBoundingClientRect();
      const corpo = g.querySelector('.g-corpo'), w0 = Number(corpo?.getAttribute('width') ?? 0);
      let dias = 0, mexeu = false, fio: SVGPathElement | null = null;
      const move = (m: PointerEvent) => {
        if (Math.abs(m.clientX - x0) + Math.abs(m.clientY - y0) > 5) mexeu = true;
        if (!mexeu || !pode) return;
        if (liga) { fio ??= tela.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'path')); fio.setAttribute('class', 'g-fio'); fio.setAttribute('d', `M${x0 - caixa.left} ${y0 - caixa.top}L${m.clientX - caixa.left} ${m.clientY - caixa.top}`); return; }
        dias = Math.round((m.clientX - x0) / px);
        if (puxa) corpo?.setAttribute('width', String(Math.max(px, w0 + dias * px))); else g.setAttribute('transform', `translate(${dias * px} 0)`);
      };
      const solta = (m: PointerEvent) => {
        removeEventListener('pointermove', move); removeEventListener('pointerup', solta); removeEventListener('pointercancel', solta); fio?.remove();
        if (m.type === 'pointercancel') { if (mexeu && pode) desenhar(); return; }
        if (!mexeu) { ver(l.id); return; }
        if (!pode) return;
        if (liga) { const outra = document.elementFromPoint(m.clientX, m.clientY)?.closest<SVGElement>('.g-tela [data-id]')?.dataset.id, o = p.linhas.find((x) => x.id === outra); if (!o || o.id === l.id) return; if (o.resumo) { aviso('Ligue tarefas, não etapas com subtarefas.', true); return; } mandar({ acao: 'mudar', id: o.id, depende: JSON.stringify([...o.elos.filter((x) => x.id !== l.id), { id: l.id, tipo: 'TI', folga: 0 }]) }, 'Dependência criada'); return; }
        if (!dias) { desenhar(); return; }
        mandar({ acao: 'mudar', id: l.id, ...(puxa ? { fim: d(Math.max(n(l.inicio), n(l.fim) + dias)) } : { inicio: d(n(l.inicio) + dias) }) });
      };
      addEventListener('pointermove', move); addEventListener('pointerup', solta); addEventListener('pointercancel', solta);
    });
  };
  const ver = (id: string) => { rolagem = { servico: p.servico, x: casa.scrollLeft, y: casa.scrollTop }; abrir(`/portal/cronograma?id=${p.servico}&tarefa=${id}`); };
  casa.addEventListener('scroll', () => { rolagem = { servico: p.servico, x: casa.scrollLeft, y: casa.scrollTop }; }, { passive: true });
  casa.addEventListener('click', (e) => {
    const alvo = e.target as HTMLElement, id = alvo.closest<HTMLElement>('.g-lista [data-id]')?.dataset.id;
    if (!id) return;
    if (alvo.closest('.g-abre')) { if (!fechadas.delete(id)) fechadas.add(id); desenhar(); } else if (alvo.closest('.g-ver')) ver(id);
  });
  casa.addEventListener('change', (e) => {
    const i = e.target as HTMLInputElement, id = i.closest<HTMLElement>('[data-id]')?.dataset.id;
    if (id && i.dataset.campo && i.value) mandar({ acao: 'mudar', id, [i.dataset.campo]: i.value });
  });
  zoom?.addEventListener('click', (e) => { const z = (e.target as HTMLElement).closest<HTMLElement>('[data-z]')?.dataset.z as Escala | undefined; if (!z) return; const meio = (casa.scrollLeft + 90) / escalas[escala]; escala = z; guarda('gantt-escala', z); desenhar(); casa.scrollLeft = meio * escalas[z] - 90; });
  pagina.querySelector('[data-colunas]')?.addEventListener('click', () => { guarda('gantt-colunas', guarda('gantt-colunas') === 'tudo' ? 'menos' : 'tudo'); desenhar(); });
  desenhar();
};
