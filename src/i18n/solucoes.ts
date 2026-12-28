// O que entregamos: grupos de soluções, simulador de cobertura e página de transformação digital.
export interface Grupo { nome: string; resumo: string; itens: [string, string][] }
const pt = {
  nome: 'Soluções', titulo: 'Soluções: processos, Lean e dados | IndMeth',
  descricao: 'Mapeamento, cronoanálise, trabalho padronizado, OEE, gestão à vista, qualidade, manutenção, materiais, simulação, IoT e IA para a indústria.',
  chamada: 'Do processo que trava ao dado que decide', abre: 'Escolhemos as ferramentas depois do Raio-X. Nenhuma empresa precisa de todas ao mesmo tempo.',
  casa: { titulo: 'O que entregamos', texto: 'Lean manufacturing com os recursos de hoje: rotina bem definida, dado do chão de fábrica e decisão no mesmo dia.', acao: 'Ver todas as soluções' },
  simulador: {
    titulo: 'Quando vai faltar material?', texto: 'A cobertura mostra, dia a dia, até onde o estoque chega. Mude o consumo e veja o que acontece com a entrega marcada para D+5.',
    consumo: 'Consumo por dia', unidade: 'peças', estoque: 'Estoque no fim do dia', chega: 'Chegam {n} peças',
    falta: 'Falta material em D+{d}. Hoje ainda dá tempo de antecipar a entrega.', depois: 'Falta material em D+{d}. É hora de programar a próxima entrega.', certo: 'O estoque cobre os dez dias.', aviso: 'Exemplo ilustrativo: 1.200 peças em estoque e 900 a receber em D+5.',
  },
  grupos: [
    { nome: 'Processos e fluxo', resumo: 'Menos espera, menos volta, menos custo.', itens: [
      ['Mapeamento do fluxo de valor (VSM)', 'O caminho do pedido, com o tempo de trabalho e o de espera separados.'],
      ['Cronoanálise', 'O tempo real de cada etapa, com o que é da pessoa e o que é da máquina.'],
      ['Redesenho de processo', 'Etapas cortadas ou juntadas com quem faz, antes de qualquer sistema.'],
      ['Trabalho padronizado', 'Ritmo, sequência e estoque em processo combinados com quem executa.'],
      ['Balanceamento de linha e layout', 'Carga dividida entre os postos e menos caminho entre eles.'],
      ['Melhoria contínua', 'Kaizen curto, com teste no local e revisão do padrão no fim.'],
    ] },
    { nome: 'Produtividade e custos', resumo: 'Mais resultado com o que já existe.', itens: [
      ['OEE e OEU', 'Quanto a máquina entrega de peça boa e quanto do tempo disponível ela é usada, com as regras do seu negócio.'],
      ['Capacidade e gargalos', 'Quanto a operação consegue entregar e qual etapa segura as outras.'],
      ['Troca rápida (SMED)', 'Menos tempo de máquina parada entre um produto e outro.'],
      ['Redução de custos operacionais', 'Perdas em ordem de valor, com responsável e resultado conferido.'],
    ] },
    { nome: 'Gestão à vista', resumo: 'O problema aparece no turno em que acontece.', itens: [
      ['Shop floor management', 'Reuniões rápidas no local de trabalho e um caminho claro para o que a equipe não resolve sozinha.'],
      ['Dashboards', 'Poucos indicadores, atualizados e com uma ação prevista quando saem da meta.'],
      ['Comparativos', 'Turnos, linhas e unidades lado a lado, medidos do mesmo jeito.'],
      ['SLA', 'Prazo de atendimento combinado entre áreas e fornecedores, com acompanhamento.'],
    ] },
    { nome: 'Pessoas e rotina', resumo: 'A melhoria que continua depois do projeto.', itens: [
      ['Organização do posto (5S)', 'Cada coisa no lugar, fácil de ver quando falta ou sobra.'],
      ['Treinamento no posto', 'A equipe aprende fazendo, com o padrão em mãos.'],
      ['Matriz de competências', 'Quem sabe fazer o quê e onde a operação depende de uma pessoa só.'],
      ['Rotina da liderança', 'O que conferir por turno, dia e semana, e o que fazer com o que aparecer.'],
    ] },
    { nome: 'Qualidade e documentação', resumo: 'O jeito certo, fácil de achar e de seguir.', itens: [
      ['Ferramentas da qualidade', 'PDCA, Ishikawa, FMEA, CEP e 8D, cada uma onde faz sentido.'],
      ['Lean Seis Sigma e DOE', 'Estudo da variação e experimentos planejados para achar o que muda o resultado.'],
      ['Sistema de gestão integrada', 'Qualidade, meio ambiente e segurança numa rotina só. A certificação, quando desejada, é feita por organismo independente.'],
      ['Instruções e documentação técnica', 'Curtas, com imagem, na versão em vigor e disponíveis no posto.'],
    ] },
    { nome: 'Manutenção', resumo: 'Menos parada de surpresa.', itens: [
      ['Manutenção autônoma', 'O operador cuida do básico e avisa cedo o que mudou.'],
      ['Plano de inspeção e preventiva', 'O que olhar, com que frequência e quem faz, conforme a importância do equipamento.'],
      ['Histórico e indicadores', 'Falhas, tempo entre elas e tempo de reparo por equipamento.'],
      ['Análise de falhas repetidas', 'A causa da parada que sempre volta, tratada até deixar de voltar.'],
    ] },
    { nome: 'Planejamento e materiais', resumo: 'O material certo antes de fazer falta.', itens: [
      ['Previsão de demanda', 'Quanto deve ser pedido, com base no histórico, na carteira e no que o comercial já sabe.'],
      ['Cobertura de material, de D+1 a D+n', 'Para quantos dias o estoque dá e em que dia cada item vai faltar.'],
      ['Produção puxada', 'Cada etapa produz o que a seguinte consumiu, com kanban em cartão ou na tela.'],
      ['Milk run', 'Uma rota de coleta ou abastecimento com horário fixo, no lugar de viagens avulsas.'],
    ] },
    { nome: 'Dados, simulação e IA', resumo: 'A decisão testada antes de custar caro.', itens: [
      ['Coleta de dados da produção', 'O registro sai da máquina ou do celular, sem digitação no fim do turno.'],
      ['Sensoriamento (IoT)', 'Contagem, temperatura, vibração, energia ou parada, inclusive em máquinas antigas quando for viável.'],
      ['Integração de sistemas', 'ERP, planilhas e equipamentos com o mesmo número.'],
      ['Simulação da operação', 'Teste turno, lote, layout e máquina nova, e veja onde a fila se forma antes de investir.'],
      ['IA aplicada', 'Leitura de documentos, previsão e alerta. Uma pessoa aprova o que tem consequência.'],
      ['Automação de tarefas', 'Relatórios, conferências e avisos que saem sozinhos, a partir de regras combinadas.'],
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
    ordem: { titulo: 'A ordem que seguimos', itens: [['Revisar', 'Tirar o que não precisa existir.'], ['Padronizar', 'Combinar um jeito só, com quem faz.'], ['Medir', 'Saber se melhorou.'], ['Digitalizar', 'Tirar a digitação e a espera.'], ['Ampliar', 'IoT, simulação e IA onde o ganho aparece.']] },
  },
};
const en: typeof pt = {
  nome: 'Solutions', titulo: 'Solutions: processes, Lean and data | IndMeth',
  descricao: 'Process mapping, time studies, standardized work, OEE, visual management, quality, maintenance, materials, simulation, IoT and AI for industry.',
  chamada: 'From the process that stalls to the data that decides', abre: 'We pick the tools after the X-ray. No company needs all of them at once.',
  casa: { titulo: 'What we deliver', texto: 'Lean manufacturing with today’s tools: a clear routine, data from the shop floor and decisions made the same day.', acao: 'See all solutions' },
  simulador: {
    titulo: 'When will you run out of material?', texto: 'Coverage shows, day by day, how far your stock will go. Change the daily use and see what it does to a delivery due on D+5.',
    consumo: 'Use per day', unidade: 'parts', estoque: 'Stock at the end of the day', chega: '{n} parts arrive',
    falta: 'You run out on D+{d}. There’s still time to bring the delivery forward.', depois: 'You run out on D+{d}. It’s time to schedule the next delivery.', certo: 'Stock covers all ten days.', aviso: 'Illustrative example: 1,200 parts in stock and 900 due on D+5.',
  },
  grupos: [
    { nome: 'Processes and flow', resumo: 'Less waiting, less rework, less cost.', itens: [
      ['Value stream mapping (VSM)', 'The order’s path, with working time and waiting time kept apart.'],
      ['Time study', 'The real time of each step, with people’s time and machine time kept apart.'],
      ['Process redesign', 'Steps cut or merged with the people who do them, before any software.'],
      ['Standardized work', 'Pace, sequence and work in progress agreed with the people who do the job.'],
      ['Line balancing and layout', 'Work shared evenly between stations, with less distance between them.'],
      ['Continuous improvement', 'Short kaizen events, tested on site, ending with an updated standard.'],
    ] },
    { nome: 'Productivity and costs', resumo: 'More output from what you already have.', itens: [
      ['OEE and OEU', 'How much good output a machine delivers and how much of the available time it’s used, under your own rules.'],
      ['Capacity and bottlenecks', 'How much the operation can deliver, and which step holds back the others.'],
      ['Quick changeover (SMED)', 'Less machine downtime between one product and the next.'],
      ['Operating cost reduction', 'Losses ranked by value, each with an owner and a checked result.'],
    ] },
    { nome: 'Visual management', resumo: 'Problems show up in the shift they happen.', itens: [
      ['Shop floor management', 'Quick meetings where the work happens, and a clear route for what the team can’t solve alone.'],
      ['Dashboards', 'A few up-to-date indicators, each with an action for when it goes off target.'],
      ['Comparisons', 'Shifts, lines and sites side by side, measured the same way.'],
      ['SLAs', 'Response times agreed between departments and suppliers, and tracked.'],
    ] },
    { nome: 'People and routine', resumo: 'Improvement that outlasts the project.', itens: [
      ['Workplace organization (5S)', 'Everything in its place, so it’s easy to see what’s missing or extra.'],
      ['On-the-job training', 'The team learns by doing, with the standard at hand.'],
      ['Skills matrix', 'Who can do what, and where the operation depends on a single person.'],
      ['Leadership routine', 'What to check each shift, day and week, and what to do with what turns up.'],
    ] },
    { nome: 'Quality and documentation', resumo: 'The right way, easy to find and follow.', itens: [
      ['Quality tools', 'PDCA, Ishikawa, FMEA, SPC and 8D, each where it makes sense.'],
      ['Lean Six Sigma and DOE', 'Variation studies and designed experiments to find what really changes the result.'],
      ['Integrated management system', 'Quality, environment and safety in one routine. Certification, if you want it, is done by an independent body.'],
      ['Work instructions and technical documents', 'Short, visual, in their current version and available at the workstation.'],
    ] },
    { nome: 'Maintenance', resumo: 'Fewer surprise stoppages.', itens: [
      ['Autonomous maintenance', 'Operators take care of the basics and flag changes early.'],
      ['Inspection and preventive plan', 'What to check, how often and by whom, based on how critical the equipment is.'],
      ['History and indicators', 'Failures, time between them and repair time for each machine.'],
      ['Recurring failure analysis', 'The cause of the stoppage that keeps coming back, handled until it stops.'],
    ] },
    { nome: 'Planning and materials', resumo: 'The right material before it’s missed.', itens: [
      ['Demand forecasting', 'How much will be ordered, based on history, the order book and what sales already knows.'],
      ['Material coverage, D+1 to D+n', 'How many days your stock will last, and the day each item runs out.'],
      ['Pull production', 'Each step makes what the next one used, with kanban cards or on screen.'],
      ['Milk run', 'One pickup or supply route on a fixed schedule, instead of one-off trips.'],
    ] },
    { nome: 'Data, simulation and AI', resumo: 'Decisions tested before they cost you.', itens: [
      ['Production data collection', 'Records come from the machine or a phone, with no typing at the end of the shift.'],
      ['Sensors (IoT)', 'Counts, temperature, vibration, energy or stoppages, including on older machines where feasible.'],
      ['System integration', 'ERP, spreadsheets and equipment showing the same number.'],
      ['Operations simulation', 'Test shifts, batches, layouts and a new machine, and see where queues build up before you invest.'],
      ['Applied AI', 'Document reading, forecasts and alerts. A person approves anything with consequences.'],
      ['Task automation', 'Reports, checks and alerts that run on their own, from rules you agreed on.'],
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
    ordem: { titulo: 'The order we follow', itens: [['Review', 'Remove what doesn’t need to exist.'], ['Standardize', 'Agree on one way, with those who do it.'], ['Measure', 'Know whether it got better.'], ['Digitalize', 'Take out the typing and the waiting.'], ['Expand', 'IoT, simulation and AI where the gain shows.']] },
  },
};
export const solucoes = { pt, en };
