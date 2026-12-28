# Arquitetura

## Decisão: sair da Vercel e ir para a Cloudflare
- O plano gratuito da Vercel não permite uso comercial; este site é comercial.
- Na Cloudflare, arquivos estáticos em Workers são gratuitos e ilimitados; a parte dinâmica tem 100 mil chamadas por dia grátis.
- DNS, e-mail de entrada, antirrobô, banco e site ficam no mesmo painel.
- Diferente dos outros projetos, **não** usa o PC próprio: a vitrine não pode cair com a internet de casa.

## Pilha
| Parte | Escolha | Motivo |
|---|---|---|
| Site | Astro 7 + TypeScript | Página estática rápida, dois idiomas nativos; o Astro passou a integrar a Cloudflare |
| Estilo | CSS com tokens próprios | Sem dependência; identidade própria |
| Movimento | CSS + JS pequeno; biblioteca só se faltar | Leve no celular |
| Hospedagem | Cloudflare Workers (static assets) | Gratuito para este porte |
| Formulário | Rota no Worker + Turnstile | Antirrobô gratuito |
| Contatos | Cloudflare KV | Pedido não se perde se o e-mail falhar; o prazo de 24 meses apaga sozinho; a publicação automática já tem permissão para criá-lo (para D1, não teria) |
| Envio | Resend | 100/dia e 3.000/mês grátis, contando enviados e recebidos |
| Recebimento | Cloudflare Email Routing | Encaminha `contato@` para uma caixa existente |
| Dados do portal | Durable Object com SQLite | Gratuito, consistente e criado pela própria publicação |
| Medição | Contagem própria e Cloudflare Web Analytics | Sem cookies |

## Fluxo do formulário
Navegador → validação → Turnstile no servidor → grava no KV → Resend avisa a equipe e confirma ao visitante. Falha no e-mail não perde o contato: fica marcado para reenvio.

## E-mail sem conflito
MX da raiz `indmeth.com.br` só para o Email Routing. O Resend usa o subdomínio de envio `send.indmeth.com.br` nos registros que ele pedir. Nunca dois provedores de recebimento na raiz. Remetente: `contato@indmeth.com.br`. Um único SPF por nome.

## Estrutura
```
src/pages/{,en/}      rotas
src/components/       peças e cenas
src/layouts/          cabeça da página, SEO e idioma
src/i18n/{pt,en}.ts   textos da página inicial, com o mesmo tipo (falta de tradução quebra a verificação)
src/i18n/paginas.*   textos das páginas internas
src/components/paginas/  páginas internas, dentro da moldura Interna.astro
worker/               formulário, fila e e-mails
src/config.ts         e-mail, publicação e chave pública do antirrobô
src/marca/logo.ts     geometria da logo
src/styles/           tokens da marca e movimentos da logo
scripts/              ícones (`npm run marca`), regra de segurança e conferência do site gerado
public/_headers       cabeçalhos de segurança
```
Páginas novas entram em `rotas` (`src/i18n/index.ts`), sempre com o par PT/EN.

## Metas
Lighthouse 95+ no celular, página inicial até 200 KB comprimidos sem contar fontes, WCAG AA, funciona sem JavaScript exceto formulário, calculadora e diagrama interativo.

## Segurança
Segredos só no Worker. Cabeçalhos CSP, HSTS e nosniff. Limite por IP no formulário. Campos validados no servidor. Contatos apagados após 24 meses sem relação comercial.

## Portal da equipe
Telas geradas pelo Worker, em `portal.indmeth.com.br/portal`; no endereço do site, `/portal` e `/painel` levam para lá. Instalável (manifesto e `sw.js` em `worker/tela.ts`), sem guardar nada interno no aparelho.
- **Entrada** (`entrada.ts`): código de seis números por e-mail, dez minutos, cinco tentativas, sessão de 30 dias. Entram `contato@indmeth.com.br` e os e-mails do segredo `PORTAL_EMAILS`, separados por vírgula.
- **Clientes** (`clientes.ts`) no KV `CONTATOS`, com o prazo de 24 meses contado da chegada. **Orçamentos** (`orcamentos.ts`): itens, situação e folha em PDF pela impressão. Valores e condições nunca entram no código.
- **Publicações** (`publicacoes.ts`): entram na página pronta no lugar de `<!--publicacoes-->`; se o banco falhar, a página sai sem elas. **Newsletter** (`newsletter.ts`): confirmação e saída por página com botão; até 70 e-mails por dia, para caber no plano gratuito do Resend.
- **Acessos** (`acessos.ts`): `POST /api/visita`, sem cookie nem IP guardado; o código do visitante usa um segredo que troca todo dia.
- **Banco** (`banco.ts`): SQLite num Durable Object (`DADOS`, classe `Dados`), criado na publicação e gratuito neste porte. Nunca renomear nem apagar a classe: os dados vão junto. Prazos em `limpar()`, a cada 30 minutos.
- `/`, `/en/`, `/publicacoes` e `/en/posts` passam pelo Worker; o resto do site continua estático.
