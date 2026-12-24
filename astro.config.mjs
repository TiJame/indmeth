import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://indmeth.com.br',
  i18n: { locales: ['pt', 'en'], defaultLocale: 'pt', routing: { prefixDefaultLocale: false } },
  build: { format: 'preserve', inlineStylesheets: 'auto' },
  trailingSlash: 'ignore',
});
