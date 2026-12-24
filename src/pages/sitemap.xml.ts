import type { APIRoute } from 'astro';
import { rotas } from '../i18n';

export const GET: APIRoute = ({ site }) => {
  const url = (c: string) => new URL(c, site).href;
  const itens = Object.values(rotas).flatMap((r) =>
    [r.pt, r.en].map((c) => `<url><loc>${url(c)}</loc><xhtml:link rel="alternate" hreflang="pt-BR" href="${url(r.pt)}"/><xhtml:link rel="alternate" hreflang="en" href="${url(r.en)}"/></url>`),
  );
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${itens.join('')}</urlset>`, { headers: { 'Content-Type': 'application/xml' } });
};
