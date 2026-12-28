import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://indmeth.com.br',
  i18n: { locales: ['pt', 'en'], defaultLocale: 'pt', routing: { prefixDefaultLocale: false } },
  // Estilo dentro da página: em arquivo separado, uma visita no meio da publicação pode guardar um 404 e ficar sem estilo.
  build: { format: 'preserve', inlineStylesheets: 'always' },
  trailingSlash: 'ignore',
});
