# Padrão visual do site e do portal

Vale para toda tela nova e toda mudança. As medidas ficam em `src/styles/padrao.css`; a marca, em `docs/MARCA.md`. `npm run verificar` recusa letra, canto, altura e largura de corte fora deste padrão.

## Princípios
1. **Uma medida para cada coisa.** Use as variáveis. Precisou de um valor novo: primeiro mude este documento e `padrao.css`.
2. **O celular vem primeiro.** Toda tela é conferida em 360 e 390 px antes do computador.
3. **Nada fica por cima de nada.** O que é fixo tem fundo opaco e espaço reservado.
4. **Uma ação principal por tela.** Só ela é azul cheia.

## Cores
| Variável | Uso |
|---|---|
| `--noite` | Texto, menu do portal, fundos escuros |
| `--azul`, `--azul-forte` | Ação principal, item atual; `forte` ao passar o mouse |
| `--ciano` | Contadores, foco, detalhes. Texto sobre ele sempre em `--noite` |
| `--nevoa` | Botão secundário, fundo de apoio |
| `--linha`, `--borda` | Divisórias; contorno de campos |
| `--fraca` | Texto de apoio |

Situação: verde pronto, amarelo atenção, vermelho erro ou apagar. Sempre com palavra, nunca só a cor.

## Letra
Nunito. Peso 800 em títulos e botões, 700 em rótulos, 400 no texto. Entrelinha 1,5 no texto e 1,1 nos títulos.

| Variável | Tamanho | Uso |
|---|---|---|
| `--t-mini` | 12 | Rótulo da barra do celular e contador |
| `--t-apoio` | 14 | Data, legenda, selo, ajuda |
| `--t-texto` | 16 | Texto, campos e botões. Campo menor que 16 faz o iPhone dar zoom |
| `--t-destaque` | 18 | Título de cartão, título da janela no celular |
| `--t-cartao` | 22 | Título da janela no computador, título da tela no celular, número do painel |
| `--t-numero` | 28 | Título da tela e total do orçamento |
| `--t-item`, `--t-h4`, `--t-h3`, `--t-h2`, `--t-h1`, `--t-enorme` | crescem com a tela | Só no site, do menor para o maior |

O corpo do site usa 17, definido em `tokens.css`. Uma página tem um único `h1`.

## Altura e toque
| Peça | Altura |
|---|---|
| Botão, campo, lista de escolha, etiqueta, aba, botão redondo | 44 (`--a-controle`) |
| Botão principal do site, entrada do portal, item do menu no celular | 52 (`--a-grande`) |
| Barra do topo | 68 no computador, 60 no celular |
| Barra de baixo no celular | 64, mais a área segura do aparelho |

Nada que se toca tem menos de 44, salvo item de calendário, opção dentro de um seletor de 44 e o menu lateral do computador em tela baixa (36). Distância mínima entre dois botões: 8.

## Espaço, cantos e sombra
- **Espaço:** múltiplos de 4. Entre peças 8 ou 12; dentro do cartão 16 no celular e 24 no computador; entre cartões 16.
- **Cantos:** `--r-mini` 8 (miniatura, item de calendário), `--r-campo` 12 (campo, item de menu), `--raio` 20 (cartão), `--r-janela` 28 (janela), `--r-cheio` (botão).
- **Sombra:** `--s-leve` no cartão, `--s-sobe` no que flutua, `--s-janela` na janela.
- **Larguras de corte:** 600, 900 (celular e tablet), 1040 (menu do site) e 1200.

## Movimento
| Variável | Tempo | Uso |
|---|---|---|
| `--m-toque` | 0,15 s | Cor e contorno ao passar o mouse ou tocar |
| `--m-peca` | 0,25 s | Cartão que sobe, menu que abre, aviso |
| `--m-janela` | 0,35 s | Janela e menu do celular |

- Curva única: `--curva`. Mover só `transform` e `opacity`.
- Cenas do site (pontos, abertura, etapas) podem ser mais longas, porque contam uma história. Nunca escondem texto.
- Com `prefers-reduced-motion`, tudo fica parado.

## Peças do portal
- **Botão:** azul cheio é a ação principal; `claro` é a secundária; `risco leve` apaga ou bloqueia. Texto com verbo.
- **Janela:** título, situação e fechar ficam no cabeçalho fixo (`.cabeca`). O conteúdo rola abaixo dele, só para cima e para baixo. No celular sobe de baixo e acompanha o dedo (`src/equipe/gestos.ts`): puxar para baixo fecha, puxar o cabeçalho para cima abre até o topo. Com janela aberta, nada fora dela se move.
- **Calendário:** mês em grade também no celular, com pontos coloridos. Tocar no dia mostra a lista dele ao lado ou abaixo; o botão da lista cria naquele dia. Vale para Publicações e Agenda.
- **Publicação:** três etapas no topo (Revisar, Publicar, No ar) e só as ações da etapa atual.
- **Rodapé da janela:** uma linha só, com fundo opaco: ação principal, no máximo uma secundária e o botão de três pontos (`maisAcoes`) para o que é raro ou apaga. Campos nunca ficam no rodapé.
- **Campo:** rótulo em cima, sempre visível. O texto de exemplo só dá exemplo. Data, hora e lista de escolha não usam a aparência do aparelho, que no iPhone passa da largura do cartão.
- **Número do painel:** número, rótulo e, no computador, ícone. Duas colunas no celular.
- **Etiquetas e abas:** no celular correm para o lado, em uma linha.
- **Tabela:** no celular, cada linha vira um cartão em duas colunas, com o nome da coluna em cima do valor.
- **Menu solto:** fundo branco opaco. Vidro dentro de vidro não funciona no iPhone.
- **Vidro:** só na janela e nas barras fixas (topo do site, topo e base do portal). A barra do site é `fixed` e o vidro continua acima da tela, para nada aparecer sobre ela no iPhone.
- **Aviso:** pílula escura acima do rodapé; some em 2,6 s, ou em 6 s quando é erro.
- **Vazio:** uma frase e, se houver, a ação que resolve.
- **Espera:** a logo que se desenha (`marcaViva`), nunca texto ou roda girando. Em troca de tela e gravação aparece só se passar de um instante (`trabalhando`).
- **Próximos passos:** lista vertical numerada. Feito em verde com o que aconteceu; o atual aberto, com a ação; o seguinte com cadeado e o que falta.
- **Cartão do serviço:** degradê noite para azul, reflexo diagonal e a logo em marca d'água (`marca-dagua.svg`). A faixa do topo traz a cor do prazo; em atenção, urgente ou atrasado, um anel da mesma cor contorna o cartão.
- **Cores de prazo:** verde no prazo, amarelo perto, vermelho atrasado, sempre com a data escrita junto.
- **Gantt:** azul cheio é o feito, claro é o previsto, contorno laranja é o caminho crítico, linha cinza é a linha de base. No celular, só nome e progresso ao lado das barras.
- **Gestos:** o portal não dá zoom nem desloca a tela; só rolam as áreas de conteúdo.
- **Pergunta antes de agir:** apagar, bloquear, enviar a muitos ou publicar.

## Peças do site
- Blocos de largura total com `--margem` nas laterais e `--bloco` em cima e embaixo; conteúdo até 1240.
- Dois tons por página, claro e escuro, alternados. O escuro é `--noite` ou `--azul`.
- Desenhos em pontos usam `src/lib/pontos.ts`. Nenhum banco de ícones coloridos.
- Texto em português e inglês na mesma entrega.

## Arte das publicações
- 1080 x 1350, desenhada em `src/equipe/arte.ts`. Margem de 84. Logo embaixo à esquerda, páginas à direita.
- Três montagens: foto inteira, foto com a onda da marca e foto em quadro. Sem foto, desenho em pontos.
- Título com até 60 letras. Cada página do carrossel traz uma ideia.
- Imagem de IA: uma cena concreta que mostra a ideia do texto. Sem letras, marcas ou rosto reconhecível. Foto de banco sai com crédito.

## Conferência antes de publicar
1. `npm run verificar`.
2. Cada tela mudada em 360, 390 e 1366 px: nada cortado, sobreposto ou fora da tela.
3. Abrir a janela, rolar até o fim e conferir cabeçalho e rodapé.
4. No iPhone: data, hora, lista de escolha e teclado aberto.
