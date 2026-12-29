// Proposta de Raio-X, pronta para salvar em PDF pelo navegador.
import type { Ficha } from './clientes.ts';

export const camposProposta = {
  processo: 'Processo que será medido',
  contexto: 'O que ouvimos (nas palavras do cliente)',
  medir: 'O que vamos medir (um por linha)',
  responsavel: 'Responsável no cliente',
  prazo: 'Prazo',
  valor: 'Valor',
  condicoes: 'Pagamento e condições',
  validade: 'Proposta válida até',
} as const;
export type CampoProposta = keyof typeof camposProposta;

const t = {
  pt: {
    html: 'pt-BR', titulo: 'Proposta de Raio-X do processo', para: 'Para', data: 'Data', ouvimos: 'O que ouvimos', processo: 'O processo', medir: 'O que vamos medir',
    recebe: 'O que você recebe', recebeItens: ['Nível de maturidade em seis dimensões e onde agir na primeira sprint', 'Desenho do processo como ele é hoje', 'Desenho do processo como deveria ser', 'Conta do retorno, com as premissas à vista', 'Recomendação clara: automatizar, só redesenhar ou não mexer'],
    precisamos: 'O que precisamos de você', precisamosItens: ['Acesso às pessoas que fazem o trabalho', 'Exemplos reais dos papéis e planilhas usados', 'Um responsável para tirar dúvidas'],
    responsavel: 'Responsável', prazo: 'Prazo', valor: 'Valor', condicoes: 'Condições', validade: 'Válida até',
    regra: 'Se a conta não fechar, recomendamos não automatizar. Os desenhos e a conta ficam com você nos dois casos.',
    fora: 'Esta etapa não inclui a construção do sistema. Se fizer sentido seguir, ela vem em outra proposta.',
    seguir: 'Para seguir', seguirTexto: 'Responda ao e-mail que trouxe esta proposta. Enviamos o contrato, com as condições completas e a confidencialidade, e combinamos o início.', email: 'contato@indmeth.com.br', lema: 'Metodologias industriais avançadas', falta: 'a preencher',
  },
  en: {
    html: 'en', titulo: 'Process X-ray proposal', para: 'For', data: 'Date', ouvimos: 'What we heard', processo: 'The process', medir: 'What we will measure',
    recebe: 'What you get', recebeItens: ['Maturity level in six dimensions and where to act in the first sprint', 'A map of the process as it is today', 'A map of the process as it should be', 'The return calculation, with every assumption visible', 'A clear recommendation: automate, only redesign, or leave it alone'],
    precisamos: 'What we need from you', precisamosItens: ['Access to the people who do the work', 'Real examples of the forms and spreadsheets in use', 'One person to answer questions'],
    responsavel: 'Contact person', prazo: 'Timeframe', valor: 'Price', condicoes: 'Terms', validade: 'Valid until',
    regra: 'If the numbers don’t add up, we recommend not automating. Either way, you keep the maps and the calculation.',
    fora: 'This step does not include building the system. If it makes sense to continue, that comes in a separate proposal.',
    seguir: 'To go ahead', seguirTexto: 'Reply to the email that brought you this proposal. We’ll send the contract, with full terms and confidentiality, and agree on a start date.', email: 'contact@indmeth.com.br', lema: 'Advanced industrial methodologies', falta: 'to be filled in',
  },
};

export const estiloProposta = `div.folha{background:#fff;max-width:820px;margin:24px auto;padding:56px 60px}.folha header{display:flex;justify-content:space-between;align-items:center;gap:24px;margin-bottom:44px}.folha header img{width:190px;height:auto}.folha header p{font-size:14px;text-align:right}div.folha h1{font-size:38px;line-height:1.08;margin:0 0 26px;max-width:16ch}div.folha h2{font-size:19px;margin:30px 0 8px}.folha .quem{display:flex;flex-wrap:wrap;gap:6px 44px;padding-bottom:22px;border-bottom:4px solid #1f5ae4}.folha ul{margin:0;padding-left:20px}.folha .duas{display:grid;grid-template-columns:1fr 1fr;gap:0 40px}.folha .termos{background:#0a1633;color:#fff;border-radius:16px;padding:24px 28px;margin-top:34px;display:grid;grid-template-columns:1fr 1fr;gap:18px 40px}.folha .termos b{display:block;font-size:14px;font-weight:600}.folha .termos span{font-size:20px;font-weight:800;white-space:pre-line}.folha .regra{margin-top:28px;font-weight:700}.folha .falta{background:#ffd9d9;color:#7a0000;padding:0 6px}.texto{white-space:pre-line}.folha h2,.folha .termos,.folha .duas>div{break-inside:avoid;break-after:auto}.folha h2{break-after:avoid}@media(max-width:640px){div.folha{padding:28px 20px;margin:0}.folha .duas,.folha .termos{grid-template-columns:1fr}}@page{size:A4;margin:16mm 15mm}@media print{body{background:#fff}.tela{display:none!important}.com main{margin:0;padding:0;max-width:none}div.folha{margin:0;padding:0;max-width:none;font-size:14px;line-height:1.42}.folha header{margin-bottom:22px}div.folha h1{font-size:30px;margin-bottom:16px}div.folha h2{font-size:16px;margin:18px 0 5px}.folha .quem{padding-bottom:12px}.folha .termos{margin-top:20px;padding:16px 22px;gap:10px 34px}.folha .termos span{font-size:16px}.folha .regra{margin-top:16px}.folha .termos{print-color-adjust:exact;-webkit-print-color-adjust:exact}}`;

export const folha = (f: Ficha & { proposta?: Partial<Record<CampoProposta, string>> }, h: (v: unknown) => string, dia: (v: string, idioma: 'pt' | 'en') => string) => {
  const x = t[f.idioma];
  const p = f.proposta ?? {};
  const c = (k: CampoProposta) => (p[k] ? h(k === 'validade' ? dia(p[k], f.idioma) : p[k]) : `<mark class="falta">${x.falta}</mark>`);
  const itens = (l: readonly string[]) => `<ul>${l.map((i) => `<li>${h(i)}</li>`).join('')}</ul>`;
  const medir = (p.medir ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
  return `<div class="folha" lang="${x.html}"><header><img src="/marca/logo.svg" alt="IndMeth"><p>${x.lema}<br>${x.email}</p></header>
<h1>${x.titulo}</h1>
<div class="quem"><p><b>${x.para}:</b> ${h([f.nome, f.empresa].filter(Boolean).join(', '))}</p><p><b>${x.data}:</b> ${h(dia(new Date(Date.now() - 3 * 3_600_000).toISOString().slice(0, 10), f.idioma))}</p></div>
<h2>${x.processo}</h2><p class="texto">${c('processo')}</p>
<h2>${x.ouvimos}</h2><p class="texto">${c('contexto')}</p>
<h2>${x.medir}</h2>${medir.length ? itens(medir) : `<p>${c('medir')}</p>`}
<div class="duas"><div><h2>${x.recebe}</h2>${itens(x.recebeItens)}</div><div><h2>${x.precisamos}</h2>${itens(x.precisamosItens)}<p><b>${x.responsavel}:</b> ${c('responsavel')}</p></div></div>
<div class="termos">${(['valor', 'prazo', 'condicoes', 'validade'] as const).map((k) => `<div><b>${x[k]}</b><span>${c(k)}</span></div>`).join('')}</div>
<p class="regra">${x.regra}</p><p>${x.fora}</p>
<h2>${x.seguir}</h2><p>${x.seguirTexto}</p></div>`;
};
