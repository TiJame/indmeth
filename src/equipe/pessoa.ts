// Cadastro de pessoas: máscaras, CEP que preenche o endereço, CPF conferido e foto recortada.
import { cpfCerto } from '../../worker/pessoa';
import { aviso } from './pecas';

const mascaras: Record<string, (n: string) => string> = {
  cep: (n) => n.slice(0, 8).replace(/^(\d{5})(\d)/, '$1-$2'),
cpf: (n) => { const [a, b, c, d] = [n.slice(0, 3), n.slice(3, 6), n.slice(6, 9), n.slice(9, 11)]; return a + (b && `.${b}`) + (c && `.${c}`) + (d && `-${d}`); },
  telefone: (n) => n.slice(0, 11).replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{4,5})(\d{4})$/, '$1-$2'),
};
const lerCep = async (n: string) => {
  try {
    const j = await (await fetch(`https://viacep.com.br/ws/${n}/json/`, { signal: AbortSignal.timeout(6000) })).json();
    if (j.erro) return null;
    return { rua: j.logradouro, bairro: j.bairro, cidade: j.localidade, uf: j.uf };
  } catch {
    const r = await fetch(`https://brasilapi.com.br/api/cep/v1/${n}`, { signal: AbortSignal.timeout(6000) });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('fora do ar');
    const j = await r.json();
    return { rua: j.street, bairro: j.neighborhood, cidade: j.city, uf: j.state };
  }
};
/** CNPJ completo busca a empresa na base pública e preenche só o que está vazio. */
const ligarCnpj = (i: HTMLInputElement) => {
  const vestir = () => { const n = i.value.replace(/\D/g, '').slice(0, 14); i.value = n.length <= 11 ? mascaras.cpf(n) : n.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{0,2}).*/, '$1.$2.$3/$4-$5').replace(/-$/, ''); return n; };
  let ultimo = vestir();
  i.addEventListener('input', async () => {
    if (i.selectionStart !== i.value.length) return;
    const n = vestir(), f = i.form!;
    if (n.length !== 14 || n === ultimo) return;
    ultimo = n; i.classList.add('buscando');
    try {
      const r = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${n}`, { signal: AbortSignal.timeout(8000) });
      if (!r.ok) { aviso(r.status === 404 || r.status === 400 ? 'CNPJ não encontrado. Confira os números.' : 'A busca de CNPJ não respondeu. Preencha à mão.', true); return; }
      const j = await r.json(), por = (k: string, v?: string) => { const c = f.elements.namedItem(k) as HTMLInputElement | null; if (c && !c.value && v) { c.value = v; c.dispatchEvent(new Event('change')); } };
      por('empresa', j.razao_social); por('fantasia', j.nome_fantasia); por('telefone', j.ddd_telefone_1); por('email', j.email?.toLowerCase());
      // O CEP entra direto, sem disparar a busca de endereço.
      por('rua', [j.descricao_tipo_de_logradouro, j.logradouro].filter(Boolean).join(' ')); por('numero', j.numero); por('complemento', j.complemento); por('bairro', j.bairro); por('cidade', j.municipio); por('uf', j.uf); por('cep', String(j.cep ?? '').replace(/^(\d{5})(\d{3})$/, '$1-$2'));
      aviso('Dados da empresa preenchidos');
    } catch { aviso('A busca de CNPJ não respondeu. Preencha à mão.', true); } finally { i.classList.remove('buscando'); }
  });
};
export const ligarPessoa = (raiz: ParentNode) => {
  raiz.querySelectorAll<HTMLInputElement>('[data-cnpj]').forEach(ligarCnpj);
  raiz.querySelectorAll<HTMLInputElement>('[data-mascara]').forEach((i) => {
    const vestir = () => { const m = mascaras[i.dataset.mascara!], estrangeiro = i.value.trim().startsWith('+'); if (!estrangeiro) i.value = m(i.value.replace(/\D/g, '')); };
    vestir();
    i.addEventListener('input', () => { if (i.selectionStart === i.value.length) vestir(); if (i.name === 'cpf') i.setCustomValidity(''); });
    i.addEventListener('change', () => { vestir(); if (i.name === 'cpf') i.setCustomValidity(i.value && !cpfCerto(i.value) ? 'Confira o CPF.' : ''); });
  });
  raiz.querySelectorAll<HTMLElement>('[data-endereco]').forEach((e) => {
    const c = (n: string) => e.querySelector<HTMLInputElement>(`[name=${n}]`)!;
    let ultimo = c('cep').value.replace(/\D/g, '');
    c('cep').addEventListener('input', async () => {
      const n = c('cep').value.replace(/\D/g, '');
      if (n.length !== 8 || n === ultimo) return;
      ultimo = n; c('cep').classList.add('buscando');
      try {
        const a = await lerCep(n);
        if (ultimo !== n) return;
        if (!a) { aviso('CEP não encontrado. Preencha o endereço à mão.', true); return; }
        for (const [k, v] of Object.entries(a)) if (v) c(k).value = v;
        c(a.rua ? 'numero' : 'rua').focus();
      } catch { aviso('A busca de CEP não respondeu. Preencha o endereço à mão.', true); } finally { c('cep').classList.remove('buscando'); }
    });
  });
  raiz.querySelectorAll<HTMLElement>('[data-foto-eu]').forEach((e) => {
    const guardada = e.querySelector<HTMLInputElement>('[name=foto]')!, rosto = e.querySelector<HTMLElement>('.eu')!;
    e.querySelector<HTMLInputElement>('[type=file]')!.addEventListener('change', async (x) => {
      const arq = (x.target as HTMLInputElement).files?.[0];
      if (!arq) return;
      try {
        const i = await createImageBitmap(arq), l = Math.min(i.width, i.height), t = document.createElement('canvas');
        t.width = t.height = 320;
        const p = t.getContext('2d')!; p.fillStyle = '#fff'; p.fillRect(0, 0, 320, 320); p.drawImage(i, (i.width - l) / 2, (i.height - l) / 2.6, l, l, 0, 0, 320, 320);
        guardada.value = t.toDataURL('image/jpeg', 0.86);
        const v = new Image(); v.src = guardada.value; v.alt = ''; rosto.replaceChildren(v);
        guardada.dispatchEvent(new Event('input', { bubbles: true }));
      } catch { aviso('Não consegui abrir essa imagem.', true); }
    });
    e.querySelector('[data-sem-foto]')?.addEventListener('click', () => { guardada.value = 'tirar'; rosto.textContent = ''; guardada.dispatchEvent(new Event('input', { bubbles: true })); });
  });
  raiz.querySelectorAll<HTMLFormElement>('form:has([name=senha2])').forEach((f) => {
    const a = f.elements.namedItem('senha') as HTMLInputElement, b = f.elements.namedItem('senha2') as HTMLInputElement;
    const ver = () => b.setCustomValidity(b.value && a.value !== b.value ? 'As senhas não são iguais.' : '');
    a.addEventListener('input', ver); b.addEventListener('input', ver);
  });
};
