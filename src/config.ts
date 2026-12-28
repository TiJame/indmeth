export const contato = { pt: 'contato@indmeth.com.br', en: 'contact@indmeth.com.br' };
/** Trocar para true na Sprint 5, quando o domínio apontar para este site. */
export const publicado = false;
/** Chave pública do Turnstile. Vazia: o formulário aparece, mas avisa que é uma prévia. */
export const turnstile: string = import.meta.env.PUBLIC_TURNSTILE ?? '0x4AAAAAAG_bhuxm1wiwnukk';
/** Código público da medição sem cookies (Cloudflare Web Analytics). Vazio: não mede. */
export const medicao: string = import.meta.env.PUBLIC_MEDICAO ?? '';
