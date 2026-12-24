# Estado do projeto (24/12/2026)

- **Sprint 1, base nova: aprovada.**
- **Sprint 2, a história: aprovada.** Oito cenas em `src/components/cenas/`: abertura com diagrama, um dia comum, seis processos, conta, quatro etapas, produtos, limites e contato. Textos em `src/i18n/`; desenho do diagrama em `src/lib/diagrama.ts`.
- **Sprint 3, páginas internas: aprovada.** Serviços, processos (lista e seis páginas), método com teste rápido, produtos, privacidade e termos, em PT e EN; menu no celular, sitemap e dados estruturados.
- **Privacidade e termos são versões provisórias**, escritas a partir do que o site faz hoje. Revisar com jurídico e atualizar antes de ligar o formulário (Sprint 4) e de lançar (Sprint 5).
- **Sprint 4, contato e e-mail: código pronto, falta configurar.** `worker/` recebe o formulário (`POST /api/contato`), confere o antirrobô, guarda o contato por 24 meses e envia dois e-mails pelo Resend; o que falhar fica na fila `fila:` e é tentado a cada 30 minutos. Testes: `npm run testar`.
- **Para ligar:** `TURNSTILE_SECRET` e `RESEND_API_KEY` como segredos do Worker, chave pública do Turnstile em `src/config.ts`. Sem ela, o formulário avisa que é uma prévia, e a página de privacidade diz o mesmo.
- Em 24/12/2026, `indmeth.com.br` usava o DNS do registro.br e não tinha nenhum registro: mudar o DNS não derruba nada.
- Na Sprint 5, trocar `SITE` em `wrangler.jsonc` para `https://indmeth.com.br` (endereço da logo nos e-mails).
- Prévia: https://indmeth.jaimedias-contato.workers.dev. Cada envio publica sozinho. Branch de produção provisória na Cloudflare: `claude/brave-maxwell-2qvsw9`; volta para `main` no lançamento.
- Testado: 360, 390, 768 e 1200 px, PT e EN, teclado, movimento reduzido e sem JavaScript. Lighthouse local: 100 em desempenho, acessibilidade e boas práticas. SEO fica baixo de propósito, por causa do `noindex`.
- Fora dos buscadores (`noindex`) até `publicado = true` em `src/i18n/index.ts`, na Sprint 5.
- `npm audit`: avisos em dependências do Astro (svgo), usadas só na geração do site. Não rodar `audit fix --force`, que volta o Astro para a versão 5.

## Próximos passos
1. Domínio na Cloudflare, Turnstile, Email Routing e Resend.
2. Ligar o formulário e testar a entrega no Gmail e no Outlook, com SPF, DKIM e DMARC aprovados.
