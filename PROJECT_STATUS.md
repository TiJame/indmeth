# Estado do projeto (24/12/2026)

- **Sprint 1, base nova: código pronto.** Site antigo removido. Astro 7 em PT e EN, logo e abertura animadas, cabeçalho, rodapé, troca de idioma, 404 por idioma, ícones, imagem de compartilhamento, verificação automática.
- Testado no ambiente local da Cloudflare: rotas, 404, cabeçalhos, 390 e 1200 px, sem JavaScript.
- Cloudflare conectada ao repositório (projeto `indmeth`). Branch de produção provisória: `claude/brave-maxwell-2qvsw9`; volta para `main` no lançamento.
- Fora dos buscadores (`noindex`) até `publicado = true` em `src/i18n/index.ts`, na Sprint 5.
- `npm audit`: avisos em dependências do Astro (svgo), usadas só na geração do site. Rever a cada atualização; não rodar `audit fix --force`, que volta o Astro para a versão 5.

## Próximos passos
1. Prévia na Cloudflare e aprovação no celular.
2. Sprint 2: as oito cenas da página inicial, a partir do protótipo aprovado.
