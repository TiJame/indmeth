// O que entregamos: grupos de soluções, simulador de cobertura e página de transformação digital.
export interface Grupo { nome: string; resumo: string; itens: [string, string][] }
const pt = {
  nome: 'Soluções', titulo: 'Soluções: Lean, gestão à vista e IoT | IndMeth',
  descricao: 'Previsão de demanda, cobertura de material, OEE, gestão à vista, trabalho padronizado, qualidade, simulação e coleta de dados com IoT.',
  chamada: 'Do material que chega ao dado que decide', abre: 'Escolhemos as ferramentas depois do Raio-X. Nenhuma empresa precisa de todas ao mesmo tempo.',
  casa: { titulo: 'O que entregamos', texto: 'Lean manufacturing com os recursos de hoje: rotina bem definida, dado do chão de fábrica e decisão no mesmo dia.', acao: 'Ver todas as soluções' },
  simulador: {
    titulo: 'Quando vai faltar material?', texto: 'A cobertura mostra, dia a dia, até onde o estoque chega. Mude o consumo e veja o que acontece com a entrega marcada para D+5.',
    consumo: 'Consumo por dia', unidade: 'peças', estoque: 'Estoque no fim do dia', chega: 'Chegam {n} peças',
    falta: 'Falta material em D+{d}. Hoje ainda dá tempo de antecipar a entrega.', depois: 'Falta material em D+{d}. É hora de programar a próxima entrega.', certo: 'O estoque cobre os dez dias.', aviso: 'Exemplo ilustrativo: 1.200 peças em estoque e 900 a receber em D+5.',
  },
  grupos: [
    { nome: 'Planejamento e materiais', resumo: 'O material certo antes de fazer falta.', itens: [
      ['Previsão de demanda', 'Quanto deve ser pedido, com base no histórico, na carteira e no que o comercial já sabe.'],
      ['Cobertura de material, de D+1 a D+n', 'Para quantos dias o estoque dá e em que dia cada item vai faltar.'],
      ['Produção puxada', 'Cada etapa produz o que a seguinte consumiu, com kanban em cartão ou na tela.'],
      ['Milk run', 'Uma rota de coleta ou abastecimento com horário fixo, no lugar de viagens avulsas.'],
    ] },
    { nome: 'Fluxo e produtividade', resumo: 'Menos espera, menos volta, menos custo.', itens: [
      ['Mapeamento do fluxo de valor (VSM)', 'O caminho do pedido, com o tempo de trabalho e o de espera separados.'],
      ['Sistema de produção padronizada', 'Ritmo, sequência e estoque em processo combinados com quem executa.'],
      ['OEE e OEU', 'Quanto a máquina entrega de peça boa e quanto do tempo disponível ela é usada, com as regras do seu negócio.'],
      ['Redução de custos operacionais', 'Perdas em ordem de valor, com responsável e resultado conferido.'],
      ['Melhoria contínua', 'Kaizen curto, com teste no local e revisão do padrão no fim.'],
    ] },
    { nome: 'Gestão à vista', resumo: 'O problema aparece no turno em que acontece.', itens: [
      ['Shop floor management', 'Reuniões rápidas no local de trabalho e um caminho claro para o que a equipe não resolve sozinha.'],
      ['Dashboards', 'Poucos indicadores, atualizados e com uma ação prevista quando saem da meta.'],
      ['Comparativos', 'Turnos, linhas e unidades lado a lado, medidos do mesmo jeito.'],
      ['SLA', 'Prazo de atendimento combinado entre áreas e fornecedores, com acompanhamento.'],
    ] },
    { nome: 'Qualidade e documentação', resumo: 'O jeito certo, fácil de achar e de seguir.', itens: [
      ['Ferramentas da qualidade', 'PDCA, Ishikawa, FMEA, CEP e 8D, cada uma onde faz sentido.'],
      ['Sistema de gestão integrada', 'Qualidade, meio ambiente e segurança numa rotina só. A certificação, quando desejada, é feita por organismo independente.'],
      ['Instrução de trabalho', 'Curta, com imagem e disponível no posto.'],
      ['Documentação técnica', 'Versão em vigor, histórico de mudanças e acesso para quem usa.'],
    ] },
    { nome: 'Simulação', resumo: 'Erre no modelo, não na fábrica.', itens: [
      ['Simulador de produção', 'Teste turno, lote, layout e máquina nova antes de investir.'],
      ['Simulador de processos', 'Veja onde a fila se forma quando o volume muda.'],
    ] },
    { nome: 'IoT e dados', resumo: 'A máquina conta o que aconteceu.', itens: [
      ['Sensoriamento', 'Contagem, temperatura, vibração, energia ou parada, inclusive em máquinas antigas quando for viável.'],
      ['Coleta de dados da produção', 'O registro sai da máquina ou do celular, sem digitação no fim do turno.'],
      ['Integração de sistemas', 'ERP, planilhas e equipamentos com o mesmo número.'],
      ['IA aplicada', 'Leitura de documentos, previsão e alerta. Uma pessoa aprova o que tem consequência.'],
    ] },
  ] as Grupo[],
  digital: {
    nome: 'Transformação digital', titulo: 'Transformação digital na indústria | IndMeth',
    descricao: 'O que é transformação digital, para que serve e por que a IndMeth revisa o processo antes de colocar qualquer sistema.',
    chamada: 'Transformação digital começa sem computador', abre: 'Primeiro revisamos o processo. Só depois decidimos o que merece sensor, sistema ou IA.',
    niveis: { titulo: 'O que é, com o mesmo checklist', texto: 'Três palavras parecidas, três resultados bem diferentes.', itens: [
      ['Digitizar', 'O papel vira arquivo', 'O checklist da máquina agora é um PDF. Alguém ainda precisa abrir, ler e avisar.'],
      ['Digitalizar', 'O trabalho muda de meio', 'O operador preenche no celular. A falha já aparece para a manutenção.'],
      ['Transformar', 'A decisão muda', 'O histórico mostra que a peça falha antes da troca prevista. A manutenção muda o plano e a compra se antecipa.'],
    ] },
    serve: { titulo: 'Para que serve', itens: [['Ver antes', 'Falta, desvio e parada aparecem enquanto ainda dá para agir.'], ['Decidir igual', 'Todos olham o mesmo número, no mesmo horário.'], ['Crescer sem digitar mais', 'O volume aumenta e o trabalho manual não acompanha.']] },
    fabula: {
      selo: 'Uma história inventada', titulo: 'Os dez minutos de espera',
      cenas: [
        ['Ano 1', 'A impressora borra. A equipe combina: ninguém pega a ficha antes de dez minutos.', 'Espera secar!'],
        ['Ano 3', 'Chega uma impressora nova, que não borra. A espera continua.', 'Aqui é assim.'],
        ['Ano 6', 'Metade da equipe mudou. Os novos aprendem a regra com os antigos.', 'Dez minutos, tá?'],
        ['Ano 9', 'Ninguém ali conheceu a impressora velha. Todos esperam.', 'Sempre foi assim.'],
        ['Hoje', 'Alguém sugere um aplicativo para avisar quando os dez minutos acabarem.', 'Boa ideia!'],
      ],
      antes: 'Voltar', depois: 'Passar os anos', controle: 'Ano da história', conhece: 'Quem ainda sabe o motivo', novo: 'Quem só aprendeu a regra',
      moral: 'O aplicativo funcionaria perfeitamente. E a espera ficaria para sempre.', pergunta: 'Antes de digitalizar, perguntamos por que cada etapa existe. Quando ninguém sabe responder, é por ali que começamos.',
    },
    ordem: { titulo: 'A ordem que seguimos', itens: [['Revisar', 'Tirar o que não precisa existir.'], ['Padronizar', 'Combinar um jeito só, com quem faz.'], ['Medir', 'Saber se melhorou.'], ['Digitalizar', 'Tirar a digitação e a espera.'], ['Ampliar', 'IoT, simulação e IA onde o ganho aparece.']] },
  },
};
const en: typeof pt = {
  nome: 'Solutions', titulo: 'Solutions: Lean, visual management, IoT | IndMeth',
  descricao: 'Demand forecasting, material coverage, OEE, visual management, standardized work, quality, simulation and shop floor data with IoT.',
  chamada: 'From incoming material to the data that decides', abre: 'We pick the tools after the X-ray. No company needs all of them at once.',
  casa: { titulo: 'What we deliver', texto: 'Lean manufacturing with today’s tools: a clear routine, data from the shop floor and decisions made the same day.', acao: 'See all solutions' },
  simulador: {
    titulo: 'When will you run out of material?', texto: 'Coverage shows, day by day, how far your stock will go. Change the daily use and see what it does to a delivery due on D+5.',
    consumo: 'Use per day', unidade: 'parts', estoque: 'Stock at the end of the day', chega: '{n} parts arrive',
    falta: 'You run out on D+{d}. There’s still time to bring the delivery forward.', depois: 'You run out on D+{d}. It’s time to schedule the next delivery.', certo: 'Stock covers all ten days.', aviso: 'Illustrative example: 1,200 parts in stock and 900 due on D+5.',
  },
  grupos: [
    { nome: 'Planning and materials', resumo: 'The right material before it’s missed.', itens: [
      ['Demand forecasting', 'How much will be ordered, based on history, the order book and what sales already knows.'],
      ['Material coverage, D+1 to D+n', 'How many days your stock will last, and the day each item runs out.'],
      ['Pull production', 'Each step makes what the next one used, with kanban cards or on screen.'],
      ['Milk run', 'One pickup or supply route on a fixed schedule, instead of one-off trips.'],
    ] },
    { nome: 'Flow and productivity', resumo: 'Less waiting, less rework, less cost.', itens: [
      ['Value stream mapping (VSM)', 'The order’s path, with working time and waiting time kept apart.'],
      ['Standardized production system', 'Pace, sequence and work in progress agreed with the people who do the job.'],
      ['OEE and OEU', 'How much good output a machine delivers and how much of the available time it’s used, under your own rules.'],
      ['Operating cost reduction', 'Losses ranked by value, each with an owner and a checked result.'],
      ['Continuous improvement', 'Short kaizen events, tested on site, ending with an updated standard.'],
    ] },
    { nome: 'Visual management', resumo: 'Problems show up in the shift they happen.', itens: [
      ['Shop floor management', 'Quick meetings where the work happens, and a clear route for what the team can’t solve alone.'],
      ['Dashboards', 'A few up-to-date indicators, each with an action for when it goes off target.'],
      ['Comparisons', 'Shifts, lines and sites side by side, measured the same way.'],
      ['SLAs', 'Response times agreed between departments and suppliers, and tracked.'],
    ] },
    { nome: 'Quality and documentation', resumo: 'The right way, easy to find and follow.', itens: [
      ['Quality tools', 'PDCA, Ishikawa, FMEA, SPC and 8D, each where it makes sense.'],
      ['Integrated management system', 'Quality, environment and safety in one routine. Certification, if you want it, is done by an independent body.'],
      ['Work instructions', 'Short, visual and available at the workstation.'],
      ['Technical documentation', 'The current version, its change history and access for those who use it.'],
    ] },
    { nome: 'Simulation', resumo: 'Make mistakes in the model, not the plant.', itens: [
      ['Production simulator', 'Test shifts, batches, layouts and a new machine before you invest.'],
      ['Process simulator', 'See where the queue builds up when volume changes.'],
    ] },
    { nome: 'IoT and data', resumo: 'The machine tells you what happened.', itens: [
      ['Sensors', 'Counts, temperature, vibration, energy or stoppages, including on older machines where feasible.'],
      ['Production data collection', 'Records come from the machine or a phone, with no typing at the end of the shift.'],
      ['System integration', 'ERP, spreadsheets and equipment showing the same number.'],
      ['Applied AI', 'Document reading, forecasts and alerts. A person approves anything with consequences.'],
    ] },
  ],
  digital: {
    nome: 'Digital transformation', titulo: 'Digital transformation in industry | IndMeth',
    descricao: 'What digital transformation is, what it’s for and why IndMeth reviews the process before bringing in any system.',
    chamada: 'Digital transformation starts without a computer', abre: 'First we review the process. Only then do we decide what deserves a sensor, a system or AI.',
    niveis: { titulo: 'What it is, using one checklist', texto: 'Three similar words, three very different results.', itens: [
      ['Digitize', 'Paper becomes a file', 'The machine checklist is now a PDF. Someone still has to open it, read it and tell others.'],
      ['Digitalize', 'The work moves', 'The operator fills it in on a phone. Maintenance sees the fault right away.'],
      ['Transform', 'The decision changes', 'The history shows the part fails before its planned replacement. Maintenance changes the plan and purchasing gets ahead.'],
    ] },
    serve: { titulo: 'What it’s for', itens: [['See it sooner', 'Shortages, deviations and stoppages show up while you can still act.'], ['Decide on the same facts', 'Everyone looks at the same number at the same time.'], ['Grow without more typing', 'Volume goes up and manual work doesn’t follow.']] },
    fabula: {
      selo: 'A made-up story', titulo: 'The ten-minute wait',
      cenas: [
        ['Year 1', 'The printer smudges. The team agrees: nobody picks up a sheet for ten minutes.', 'Let it dry!'],
        ['Year 3', 'A new printer arrives. It doesn’t smudge. The wait stays.', 'That’s how it works.'],
        ['Year 6', 'Half the team has changed. Newcomers learn the rule from the others.', 'Ten minutes, OK?'],
        ['Year 9', 'Nobody there ever saw the old printer. Everyone waits.', 'It’s always been so.'],
        ['Today', 'Someone suggests an app to tell you when the ten minutes are up.', 'Great idea!'],
      ],
      antes: 'Back', depois: 'Let years pass', controle: 'Year in the story', conhece: 'Still knows why', novo: 'Only learned the rule',
      moral: 'The app would work perfectly. And the wait would stay forever.', pergunta: 'Before we digitalize, we ask why each step exists. When nobody can answer, that’s where we start.',
    },
    ordem: { titulo: 'The order we follow', itens: [['Review', 'Remove what doesn’t need to exist.'], ['Standardize', 'Agree on one way, with those who do it.'], ['Measure', 'Know whether it got better.'], ['Digitalize', 'Take out the typing and the waiting.'], ['Expand', 'IoT, simulation and AI where the gain shows.']] },
  },
};
export const solucoes = { pt, en };
