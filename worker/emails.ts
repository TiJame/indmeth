import type { Contato } from './contato.ts';

export interface Mensagem { from: string; to: string[]; reply_to: string; subject: string; html: string; text: string; headers?: Record<string, string> }
const CAIXA = 'contato@indmeth.com.br';
export const caixa = (idioma: Contato['idioma']) => (idioma === 'en' ? 'contact@indmeth.com.br' : CAIXA);

export const seguro = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const assinatura = (site: string, idioma: Contato['idioma']) => `<table cellpadding="0" cellspacing="0" role="presentation" style="margin-top:32px"><tr>
<td style="background:#0A1633;padding:16px;border-radius:12px"><img src="${site}/marca/simbolo-claro.png" width="44" height="44" alt="IndMeth" style="display:block"></td>
<td style="padding-left:16px;font-size:14px;line-height:21px"><strong style="font-size:16px">IndMeth</strong><br>${idioma === 'en' ? 'Advanced industrial methodologies' : 'Metodologias industriais avançadas'}<br><a href="mailto:${caixa(idioma)}" style="color:#1F5AE4">${caixa(idioma)}</a></td>
</tr></table>`;

export const moldura = (idioma: Contato['idioma'], titulo: string, corpo: string, site: string) => `<!doctype html><html lang="${idioma === 'en' ? 'en' : 'pt-BR'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><title>${titulo}</title></head>
<body style="margin:0;background:#E8F1FC"><table width="100%" cellpadding="0" cellspacing="0" role="presentation"><tr><td align="center" style="padding:28px 14px">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:560px;background:#FFFFFF;border-radius:20px"><tr><td style="padding:36px 30px;font-family:Nunito,'Trebuchet MS',Arial,sans-serif;font-size:17px;line-height:27px;color:#0A1633">
<h1 style="margin:0 0 18px;font-size:27px;line-height:33px">${titulo}</h1>${corpo}${assinatura(site, idioma)}
</td></tr></table></td></tr></table></body></html>`;

/** Mensagem simples, com cara de carta: domínio novo com e-mail muito desenhado cai mais no spam. */
export const carta = (idioma: Contato['idioma'], p: string[], site: string) => `<!doctype html><html lang="${idioma === 'en' ? 'en' : 'pt-BR'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:25px;color:#0A1633"><div style="max-width:560px">${paragrafos(p)}${assinatura(site, idioma)}</div></body></html>`;

const paragrafos = (p: string[]) => p.map((x) => `<p style="margin:0 0 14px">${x}</p>`).join('');

/**
 * Não repete nome nem mensagem de quem escreveu: qualquer pessoa pode digitar o
 * e-mail de outra no formulário, e assim ele não serve para mandar texto alheio.
 */
export const confirmacao = (c: Contato, site: string): Mensagem => {
  const [assunto, ...p] = c.idioma === 'en'
    ? ['We received your process', 'Hello,', 'Thank you for writing to IndMeth. We’ll read what you described and reply in writing, saying whether an X-ray is worth it.', 'If you want to add something, such as a form, a spreadsheet or a photo of the process, just reply to this email. Please leave out personal data and trade secrets for now.', 'You are receiving this because this address was entered in the form at indmeth.com.br.']
    : ['Recebemos seu processo', 'Olá,', 'Obrigado por escrever para a IndMeth. Vamos ler o que você descreveu e responder por escrito, dizendo se vale um Raio-X.', 'Se quiser completar com um formulário, uma planilha ou uma foto do processo, é só responder a este e-mail. Por enquanto, deixe de fora dados pessoais e segredos da empresa.', 'Você recebeu esta mensagem porque este endereço foi informado no formulário de indmeth.com.br.'];
  return {
    from: `IndMeth <${caixa(c.idioma)}>`,
    to: [c.email],
    reply_to: caixa(c.idioma),
    subject: assunto,
    html: carta(c.idioma, p, site),
    text: `${p.join('\n\n')}\n\nIndMeth\n${caixa(c.idioma)}`,
  };
};

export const avisoEquipe = (c: Contato, site: string): Mensagem => {
  const quando = new Date(c.quando).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });
  const ficha: [string, string][] = [['Nome', c.nome], ['E-mail', c.email], ['Idioma', c.idioma === 'en' ? 'Inglês' : 'Português'], ['Quando', quando]];
  return {
    from: `Site IndMeth <site@indmeth.com.br>`,
    to: [CAIXA],
    reply_to: c.email,
    subject: `Novo processo: ${c.nome}`,
    html: moldura('pt', 'Chegou um processo pelo site', `${paragrafos(ficha.map(([n, v]) => `<strong>${n}:</strong> ${seguro(v)}`))}<div style="background:#E8F1FC;border-radius:14px;padding:18px 20px;white-space:pre-wrap">${seguro(c.mensagem)}</div><p style="margin:18px 0 0">Para responder à pessoa, é só responder a este e-mail.</p>`, site),
    text: `${ficha.map(([n, v]) => `${n}: ${v}`).join('\n')}\n\n${c.mensagem}`,
  };
};
