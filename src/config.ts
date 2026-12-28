export const contato = { pt: 'contato@indmeth.com.br', en: 'contact@indmeth.com.br' };
/** Trocar para true na Sprint 5, quando o domínio apontar para este site. */
export const publicado = false;
/** Chave pública do Turnstile. Vazia: o formulário aparece, mas avisa que é uma prévia. */
export const turnstile: string = import.meta.env.PUBLIC_TURNSTILE ?? '0x4AAAAAAG_bhuxm1wiwnukk';
/** A Cloudflare inclui a medição sem cookies (Web Analytics) nas páginas do domínio; aqui só muda o texto de privacidade. */
export const medicao: boolean = true;
/** WhatsApp da empresa, com país e DDD, só números. */
export const whatsapp = '5532991977784';
export const linkedin = 'https://www.linkedin.com/company/indmeth';
export const cnpj = '45.210.112/0001-05';
