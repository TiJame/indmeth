# Estado do projeto (28/12/2026)

- **Sprint 1, base nova: aprovada.**
- **Sprint 2, a história: aprovada.** Oito cenas em `src/components/cenas/`: abertura com diagrama, um dia comum, seis processos, conta, quatro etapas, produtos, limites e contato. Textos em `src/i18n/`; desenho do diagrama em `src/lib/diagrama.ts`.
- **Sprint 3, páginas internas: aprovada.** Serviços, processos (lista e seis páginas), método com teste rápido, produtos, privacidade e termos, em PT e EN; menu no celular, sitemap e dados estruturados.
- **Privacidade e termos aprovados pelo dono em 28/12/2026.**
- **Sprint 4, contato e e-mail: concluída em 28/12/2026.** `worker/` recebe o formulário (`POST /api/contato`), confere o antirrobô, guarda o contato por 24 meses e envia dois e-mails pelo Resend; o que falhar fica na fila `fila:` e é tentado a cada 30 minutos. Testes: `npm run testar`.
- Resend verificado (São Paulo), Email Routing ativo para `contato@` e `contact@` (inglês), DMARC em `p=none`. Chaves como segredo no painel.
- Teste real em 28/12/2026: aviso à equipe e confirmação na caixa de entrada do Gmail, com SPF, DKIM e DMARC aprovados. No Hotmail, a primeira confirmação caiu no spam (domínio novo); o e-mail foi simplificado depois. Subir o DMARC para `p=quarantine` a partir de 11/01/2027, se não houver falha.
- **No ar em https://indmeth.com.br desde 24/12/2026, ainda sem divulgação** (domínio ligado ao Worker pelo painel; não declarar `routes` em `wrangler.jsonc`). Também responde em https://indmeth.jaimedias-contato.workers.dev. Cada envio publica sozinho. Branch de produção provisória na Cloudflare: `claude/brave-maxwell-2qvsw9`; volta para `main` no lançamento.
- Testado: 360, 390, 768 e 1200 px, PT e EN, teclado, movimento reduzido e sem JavaScript. Lighthouse local: 100 em desempenho, acessibilidade e boas práticas. SEO fica baixo de propósito, por causa do `noindex`.
- Fora dos buscadores (`noindex`) até `publicado = true` em `src/i18n/index.ts`, na Sprint 5.
- `npm audit`: avisos em dependências do Astro (svgo), usadas só na geração do site. Não rodar `audit fix --force`, que volta o Astro para a versão 5.
- **Sprint 5, no ar: em andamento.** Regra de segurança (CSP) gerada no build por `scripts/seguranca.mjs`, HSTS, assinatura para o Gmail em `/marca/assinatura` e medição sem cookies ligada automaticamente pela Cloudflare no domínio (não incluir outro código, para não contar em dobro).
- **Publicação:** `main` é a produção; o trabalho segue na branch e vai para `main` depois de testado. **Para voltar atrás:** Cloudflare → indmeth → Deployments → versão anterior → Rollback; ou reverter o commit em `main`.
- **Sprint 6, motor comercial:** passou a viver no portal (abaixo). Dois artigos em cada idioma.
- **Revisão geral de 28/12/2026 (15 pontos do dono), aguardando aprovação:** página de soluções com simulador de cobertura, transformação digital, Raio-X de maturidade no método, calculadora nova, menu novo, transição com a marca entre páginas (`Espera.astro`), estados de envio no formulário, WhatsApp, rodapé com Limeira, CNPJ, LinkedIn e um globo do Brasil para o mundo (`Mundo.astro`). Produtos saiu do site (`_redirects`). "Um dia comum" foi para a página de apontamento.

- **Desenhos em pontos (28/12/2026), aprovados e enviados ao `main`:** `src/lib/pontos.ts` (formas, figuras, animação e `revezar`, que acende um item por vez), `src/lib/funil.ts` (funil do método) e `Pontos.astro` (uma figura por página de processo). Usados na abertura, em `cenas/Compromissos.astro` (no lugar de "Quatro pedidos que recusamos"), em Processos e no Método. Só rodam enquanto aparecem na tela; com movimento reduzido ficam parados. Saíram a trilha visível das páginas internas (continua nos dados para buscadores) e "Quando não somos a escolha certa". "O que entregamos" passou a oito grupos, começando por processos; o simulador de cobertura fica junto de Planejamento e materiais.

- **Pedido de 28/12/2026 (8 itens), pronto na branch, aguardando aprovação para publicar:** abertura em fundo branco e sem legenda nem botão; "Quando não vale" retirado; WhatsApp só com a logo; cartões de "O que entregamos" que viram cena em pontos; Soluções e Etapas com a cena fixa que muda na rolagem (`cenas/Palco.astro`); Transformação digital refeita (`cenas/Vitrine.astro`, três caminhos, camadas, cuidados); Raio-X de maturidade interativo (`src/lib/radar.ts`); entrada da logo por contornos (`logo.css`), sem máscaras e com as cenas paradas enquanto ela roda.
- **Portal (`portal.indmeth.com.br/portal`), pronto, falta ligar o endereço:** aplicativo instalável com Início, Clientes, Orçamentos, Publicações, Assinantes e Acessos. Entrada por código no e-mail. Substitui `/painel` e o Cloudflare Access. Ver `docs/ARQUITETURA.md`.
- **Publicações no site:** `/publicacoes` e `/en/posts`, mais as três últimas na página inicial; assinatura por e-mail com confirmação. Testado localmente no ambiente da Cloudflare; e-mails reais (código, confirmação e newsletter) só dão para testar depois de publicar.

## Próximos passos
1. Aprovação do dono para publicar; junto, `publicado = true`, Search Console e sitemap.
2. Cloudflare → indmeth → Settings → Domains & Routes → adicionar `portal.indmeth.com.br`. Depois testar entrada, assinatura e uma newsletter com e-mail próprio.
3. Responder como `contato@` pelo Gmail.
4. Após 7 dias estáveis (a partir de 04/01/2027), apagar o projeto da Vercel.
