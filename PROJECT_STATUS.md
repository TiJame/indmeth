# Estado do projeto (24/12/2026)

- **Sprint 1, base nova: aprovada.**
- **Sprint 2, a história: pronta, aguardando aprovação.** Oito cenas em `src/components/cenas/`: abertura com diagrama, um dia comum, seis processos, conta, quatro etapas, produtos, limites e contato. Textos em `src/i18n/`; desenho do diagrama em `src/lib/diagrama.ts`.
- **O formulário ainda não envia nada**: só mostra um aviso. O envio entra na Sprint 4.
- Prévia: https://indmeth.jaimedias-contato.workers.dev. Cada envio publica sozinho. Branch de produção provisória na Cloudflare: `claude/brave-maxwell-2qvsw9`; volta para `main` no lançamento.
- Testado: 360, 390, 768 e 1200 px, PT e EN, teclado, movimento reduzido e sem JavaScript. Lighthouse local: 100 em desempenho, acessibilidade e boas práticas. SEO fica baixo de propósito, por causa do `noindex`.
- Fora dos buscadores (`noindex`) até `publicado = true` em `src/i18n/index.ts`, na Sprint 5.
- `npm audit`: avisos em dependências do Astro (svgo), usadas só na geração do site. Não rodar `audit fix --force`, que volta o Astro para a versão 5.

## Próximos passos
1. Aprovação da Sprint 2 no celular.
2. Sprint 3: páginas internas e menu no celular.
