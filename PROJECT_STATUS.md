# Estado do projeto (28/12/2026)

- **Sprint 1, base nova: aprovada.**
- **Sprint 2, a história: aprovada.** Oito cenas em `src/components/cenas/`: abertura com diagrama, um dia comum, seis processos, conta, quatro etapas, produtos, limites e contato. Textos em `src/i18n/`; desenho do diagrama em `src/lib/diagrama.ts`.
- **Sprint 3, páginas internas: aprovada.** Serviços, processos (lista e seis páginas), método com teste rápido, produtos, privacidade e termos, em PT e EN; menu no celular, sitemap e dados estruturados.
- **Privacidade e termos aprovados pelo dono em 28/12/2026.**
- **Sprint 4, contato e e-mail: concluída em 28/12/2026.** `worker/` recebe o formulário (`POST /api/contato`), confere o antirrobô, guarda o contato por 24 meses e envia dois e-mails pelo Resend; o que falhar fica na fila `fila:` e é tentado a cada 30 minutos. Testes: `npm run testar`.
- Resend verificado (São Paulo), Email Routing ativo para `contato@` e `contact@` (inglês), DMARC em `p=none`. Chaves como segredo no painel.
- Teste real em 28/12/2026: aviso à equipe e confirmação na caixa de entrada do Gmail, com SPF, DKIM e DMARC aprovados. No Hotmail, a primeira confirmação caiu no spam (domínio novo); o e-mail foi simplificado depois. Subir o DMARC para `p=quarantine` a partir de 11/01/2027, se não houver falha.
- **No ar em https://indmeth.com.br desde 24/12/2026, ainda sem divulgação** (domínio ligado ao Worker pelo painel; não declarar `routes` em `wrangler.jsonc`). Também responde em https://indmeth.jaimedias-contato.workers.dev. Cada envio publica sozinho. Branch de produção provisória na Cloudflare: `claude/brave-maxwell-2qvsw9`; volta para `main` no lançamento.
- Testado: 360, 390, 768 e 1200 px, PT e EN, teclado, movimento reduzido e sem JavaScript. Lighthouse local: 100 em desempenho, acessibilidade e boas práticas.
- **Aberto aos buscadores desde 28/12/2026** (`publicado = true` em `src/config.ts`).
- `npm audit`: avisos em dependências do Astro (svgo), usadas só na geração do site. Não rodar `audit fix --force`, que volta o Astro para a versão 5.
- **Sprint 5, no ar: em andamento.** Regra de segurança (CSP) gerada no build por `scripts/seguranca.mjs`, HSTS, assinatura para o Gmail em `/marca/assinatura` e medição sem cookies ligada automaticamente pela Cloudflare no domínio (não incluir outro código, para não contar em dobro).
- **Publicação:** `main` é a produção; o trabalho segue na branch e vai para `main` depois de testado. **Para voltar atrás:** Cloudflare → indmeth → Deployments → versão anterior → Rollback; ou reverter o commit em `main`.
- **Sprint 6, motor comercial:** passou a viver no portal (abaixo). Dois artigos em cada idioma.
- **Revisão geral de 28/12/2026 (15 pontos do dono), aguardando aprovação:** página de soluções com simulador de cobertura, transformação digital, Raio-X de maturidade no método, calculadora nova, menu novo, transição com a marca entre páginas (`Espera.astro`), estados de envio no formulário, WhatsApp, rodapé com Limeira, CNPJ, LinkedIn e um globo do Brasil para o mundo (`Mundo.astro`). Produtos saiu do site (`_redirects`). "Um dia comum" foi para a página de apontamento.

- **Desenhos em pontos (28/12/2026), aprovados e enviados ao `main`:** `src/lib/pontos.ts` (formas, figuras, animação e `revezar`, que acende um item por vez), `src/lib/funil.ts` (funil do método) e `Pontos.astro` (uma figura por página de processo). Usados na abertura, em `cenas/Compromissos.astro` (no lugar de "Quatro pedidos que recusamos"), em Processos e no Método. Só rodam enquanto aparecem na tela; com movimento reduzido ficam parados. Saíram a trilha visível das páginas internas (continua nos dados para buscadores) e "Quando não somos a escolha certa". "O que entregamos" passou a oito grupos, começando por processos; o simulador de cobertura fica junto de Planejamento e materiais.

- **Pedido de 28/12/2026 (8 itens), aprovado e publicado:** abertura em fundo branco e sem legenda nem botão; "Quando não vale" retirado; WhatsApp só com a logo; cartões de "O que entregamos" com ícones 3D em pontos e contorno com luz; Soluções e Etapas com a cena fixa que muda na rolagem (`cenas/Palco.astro`); Transformação digital refeita (`cenas/Vitrine.astro`, três caminhos, camadas, cuidados); Raio-X de maturidade interativo (`src/lib/radar.ts`); entrada da logo por contornos (`logo.css`), sem máscaras e com as cenas paradas enquanto ela roda.
- **Portal (`https://portal.indmeth.com.br`), no ar.** Em 29/12/2026 entrou a versão com janelas de vidro, agenda, calendário de publicações e estúdio de arte.
- **Usuários e agente, no ar desde 29/12/2026:** convite por e-mail, três níveis de acesso, funções, perfil com CEP e foto, bloqueio, entrada por senha ou código; agente de conteúdo no modelo do Boofoll (escolhe e lê a notícia, pesquisa o tema livre), bancos de imagens; publicação no LinkedIn à mão, com arte guardada e texto copiado.
- **Chaves (segredos na Cloudflare):** `ANTHROPIC_API_KEY` para os textos; opcionais `UNSPLASH_ACCESS_KEY` ou `PIXABAY_API_KEY` para fotos (sem elas, Openverse, que limita as buscas). O aplicativo do LinkedIn não foi aprovado; o código da ligação ficou e só aparece se as chaves dele existirem. A IA foi testada só com respostas simuladas.
- **Padrão visual, no ar desde 29/12/2026:** `docs/DESIGN.md` e `src/styles/padrao.css`, conferidos por `scripts/padrao.mjs`. Portal refeito no celular (cabeçalho e rodapé fixos nas janelas, uma linha de ações, campos de data próprios); site com a mesma escala de letra, cantos e tempos. Publicação: modelo escolhido em cada texto, imagem por IA com direção de arte (FLUX.2 9B), três montagens de capa e fotos também nas páginas. Falta conferir no iPhone e com a IA real.
- **Publicações no site:** `/publicacoes` e `/en/posts`, mais as três últimas na página inicial; assinatura por e-mail com confirmação. Testado localmente no ambiente da Cloudflare; e-mails reais (código, confirmação e newsletter) só dão para testar depois de publicar.

## Próximos passos
1. Search Console: cadastrar o domínio e enviar o sitemap.
2. Portal: colar a chave da IA e a do Unsplash e gerar o primeiro texto real. Testar um convite, a assinatura e uma newsletter com e-mail próprio.
3. Responder como `contato@` pelo Gmail.
4. Após 7 dias estáveis (a partir de 04/01/2027), apagar o projeto da Vercel.
