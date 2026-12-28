// Artigos nos dois idiomas. Cada bloco é texto, lista ou tabela.
export type Bloco = string | { lista: string[] } | { tabela: string[][]; nota?: string };
export interface Artigo { titulo: string; descricao: string; nome: string; chamada: string; abre: string; secoes: [string, ...Bloco[]][] }
export const artigos = ['medir', 'ia'] as const;
export type IdArtigo = (typeof artigos)[number];
export const publicadoEm = { medir: '2026-12-28', ia: '2026-12-28' } satisfies Record<IdArtigo, string>;

export const textosArtigos: Record<'pt' | 'en', { nome: string; titulo: string; descricao: string; chamada: string; abre: string; itens: Record<IdArtigo, Artigo> }> = {
  pt: {
    nome: 'Artigos', titulo: 'Artigos sobre processos e automação | IndMeth',
    descricao: 'Como medir um processo com papel e caneta e onde a IA ajuda no trabalho industrial. Textos práticos, para usar sem contratar ninguém.',
    chamada: 'Para usar antes de contratar alguém', abre: 'Textos práticos sobre medir, cortar e automatizar processos.',
    itens: {
      medir: {
        nome: 'Medir um processo', titulo: 'Como medir um processo com papel e caneta | IndMeth',
        descricao: 'Uma folha, cinco colunas e uma semana bastam para ver onde o processo espera, volta e se repete. Passo a passo com exemplo.',
        chamada: 'Meça um processo em uma semana, com papel e caneta', abre: 'Antes de comparar sistemas, descubra para onde vai o tempo. Uma folha com cinco colunas basta.',
        secoes: [
          ['Escolha um caso, não um departamento', '“Compras” é grande demais para medir. “Pedido de cotação, da requisição até o fornecedor escolhido” tem começo e fim. Escreva os dois antes de começar, porque quase toda discussão sobre o processo nasce de cada pessoa imaginar um começo diferente.', 'Prefira um caso que aconteça várias vezes por semana. Em cinco dias você terá exemplos suficientes para enxergar um padrão.'],
          ['Faça a folha andar junto com o trabalho', 'A folha acompanha o pedido, presa ao papel ou aberta ao lado da planilha. Quem recebe anota a hora em que chegou, a hora em que começou a mexer e a hora em que passou adiante.',
            { tabela: [['Quem', 'Chegou', 'Começou', 'Passou', 'O que houve'], ['Produção', '8h00', '8h00', '8h10', 'Faltou o código da peça'], ['Compras', '8h10', '14h00', '14h15', 'Voltou para pedir o código'], ['Produção', '14h15', '16h30', '16h35', 'Código informado'], ['Compras', '16h35', '9h00', '9h40', 'Cotação enviada no dia seguinte']], nota: 'Exemplo ilustrativo.' },
            'No exemplo, alguém trabalhou no pedido durante 70 minutos. Ele levou mais de um dia para sair. Um sistema que deixasse a digitação duas vezes mais rápida quase não mudaria o prazo.'],
          ['Combine a regra com quem faz', 'Explique que a folha mede o pedido, e não a pessoa. Se a equipe desconfiar que vai ser cobrada, os horários virão arredondados e a medição perde o valor. Mostre o resultado primeiro a quem preencheu.'],
          ['No fim da semana, conte quatro coisas', { lista: ['Espera: o tempo entre chegar e começar.', 'Volta: quantas vezes o caso retornou a alguém por falta de informação.', 'Repetição: quantas vezes o mesmo dado foi escrito de novo.', 'Exceção: quantos casos fugiram do caminho normal, e por quê.'] }, 'A maior das quatro mostra por onde começar. Espera costuma pedir uma regra de prioridade. Volta pede um campo obrigatório. Repetição é a que mais combina com um sistema. Exceção demais avisa que ainda não existe um processo combinado.'],
          ['Corrija o que não custa nada', 'No exemplo, bastaria a requisição não sair sem o código da peça. Mude isso, meça mais uma semana com a mesma folha e compare. Se o problema acabou, você economizou um projeto. Se sobrou muita digitação repetida, agora você sabe exatamente o que o sistema precisa fazer.'],
        ],
      },
      ia: {
        nome: 'Onde a IA ajuda', titulo: 'Onde a IA ajuda no processo industrial | IndMeth',
        descricao: 'Quando usar regra simples, quando usar IA e quando deixar a decisão com uma pessoa. Critérios práticos para processos industriais.',
        chamada: 'Onde a IA ajuda e onde uma regra simples resolve', abre: 'IA serve para ler o que vem bagunçado. Para fazer conta, cobrar prazo e bloquear erro, uma regra é mais barata e não muda de opinião.',
        secoes: [
          ['Comece pelo tipo de entrada', 'Se a informação chega sempre no mesmo formato, uma regra dá conta. Se cada fornecedor manda a proposta de um jeito, a IA pode ler todas e preencher a mesma tabela. O que decide é a variação da entrada, e não o tamanho da empresa.',
            { tabela: [['Tarefa', 'O que usar', 'Quem confere'], ['Avisar que a inspeção venceu', 'Regra', 'Ninguém, basta registrar'], ['Impedir envio sem o código da peça', 'Regra', 'Ninguém, o formulário bloqueia'], ['Ler propostas em formatos diferentes', 'IA', 'Comprador, antes de escolher'], ['Sugerir a categoria de uma não conformidade', 'IA', 'Qualidade, antes de fechar'], ['Achar o trecho do procedimento', 'IA, citando o documento', 'Quem perguntou, lendo o trecho'], ['Liberar uma máquina para operar', 'Pessoa', 'Responsável habilitado']] }],
          ['Pergunte quanto custa um erro', 'A IA erra com a mesma segurança com que acerta. Por isso a pergunta útil é o que acontece quando ela errar. Se alguém vê e corrige em segundos, o risco é baixo. Se o erro só aparece no cliente, a conferência precisa vir antes do envio.', 'Quando a falha pode ferir alguém, a IA não decide. Ela pode organizar a informação para quem é responsável pela decisão.'],
          ['Peça que ela mostre de onde tirou', 'Uma resposta sem origem obriga a pessoa a acreditar ou a refazer o trabalho. Uma resposta com o trecho do documento ao lado pode ser conferida na hora. Exija também que o sistema diga “não encontrei”. Se ele sempre responde, desconfie.'],
          ['Teste com casos que você já conhece', { lista: ['Separe casos reais antigos, com a resposta certa já conhecida. Inclua os difíceis.', 'Retire dados pessoais e segredos antes de usar em qualquer ferramenta.', 'Rode todos e anote acertos, erros e casos sem resposta.', 'Veja se quem confere gasta menos tempo do que gastava fazendo.', 'Guarde esses casos e repita o teste sempre que algo mudar.'] }, 'O quarto ponto costuma ser esquecido. Se conferir demora tanto quanto fazer, a IA só mudou o trabalho de lugar.'],
          ['Coloque a regra em volta da IA', 'O arranjo que mais recomendamos é simples: a IA lê e propõe, a regra confere o que pode ser conferido e a pessoa aprova o que tem consequência. Na cotação, a IA preenche a tabela, a regra aponta total que não fecha com quantidade vezes preço, e o comprador escolhe.', 'Se o processo muda de pessoa para pessoa, volte um passo. A IA não tem como seguir um combinado que ainda não existe.'],
        ],
      },
    },
  },
  en: {
    nome: 'Articles', titulo: 'Articles on processes and automation | IndMeth',
    descricao: 'How to measure a process with pen and paper, and where AI helps in industrial work. Practical reads you can use without hiring anyone.',
    chamada: 'Use these before you hire anyone', abre: 'Practical reads on measuring, cutting and automating processes.',
    itens: {
      medir: {
        nome: 'Measuring a process', titulo: 'How to measure a process with pen and paper | IndMeth',
        descricao: 'One sheet, five columns and one week are enough to see where a process waits, goes back and repeats itself. Steps and an example.',
        chamada: 'Measure a process in one week, with pen and paper', abre: 'Before you compare systems, find out where the time goes. One sheet with five columns will do.',
        secoes: [
          ['Pick a case, not a department', '“Purchasing” is too big to measure. “Request for quote, from the requisition to the chosen supplier” has a start and an end. Write both down first, because most arguments about a process come from people picturing different starting points.', 'Choose a case that happens several times a week. In five days you’ll have enough examples to see a pattern.'],
          ['Let the sheet travel with the work', 'The sheet follows the request, clipped to the paper or open next to the spreadsheet. Whoever receives it writes down when it arrived, when they started on it and when they passed it on.',
            { tabela: [['Who', 'Arrived', 'Started', 'Passed on', 'What happened'], ['Production', '8:00', '8:00', '8:10', 'Part code missing'], ['Purchasing', '8:10', '14:00', '14:15', 'Sent back for the code'], ['Production', '14:15', '16:30', '16:35', 'Code added'], ['Purchasing', '16:35', '9:00', '9:40', 'Quote request sent the next day']], nota: 'Illustrative example.' },
            'In this example, people worked on the request for 70 minutes. It took more than a day to go out. A system that made typing twice as fast would barely change the lead time.'],
          ['Agree on the rule with the people doing it', 'Explain that the sheet measures the request, not the person. If the team suspects it will be used against them, the times will come back rounded and the measurement loses its value. Show the results first to those who filled it in.'],
          ['At the end of the week, count four things', { lista: ['Waiting: the time between arriving and starting.', 'Going back: how often the case returned to someone because information was missing.', 'Repeating: how often the same data was written again.', 'Exceptions: how many cases left the normal path, and why.'] }, 'The biggest of the four tells you where to start. Waiting usually calls for a priority rule. Going back calls for a required field. Repeating is the best match for a system. Too many exceptions mean there’s no agreed process yet.'],
          ['Fix what costs nothing', 'In the example, it would be enough to stop requisitions from leaving without a part code. Change that, measure one more week with the same sheet and compare. If the problem is gone, you’ve saved yourself a project. If there’s still a lot of repeated typing, you now know exactly what the system has to do.'],
        ],
      },
      ia: {
        nome: 'Where AI helps', titulo: 'Where AI helps in industrial processes | IndMeth',
        descricao: 'When to use a simple rule, when to use AI and when to leave the decision to a person. Practical criteria for industrial processes.',
        chamada: 'Where AI helps, and where a simple rule will do', abre: 'AI is good at reading messy input. For sums, deadlines and blocking mistakes, a rule is cheaper and never changes its mind.',
        secoes: [
          ['Start with the kind of input', 'If the information always arrives in the same format, a rule can handle it. If every supplier sends quotes in a different layout, AI can read them all and fill in one table. What decides it is how much the input varies, not the size of the company.',
            { tabela: [['Task', 'What to use', 'Who checks'], ['Flag an overdue inspection', 'Rule', 'No one, just log it'], ['Block a request without a part code', 'Rule', 'No one, the form stops it'], ['Read quotes in different formats', 'AI', 'Buyer, before choosing'], ['Suggest a category for a nonconformity', 'AI', 'Quality, before closing'], ['Find the right passage in a procedure', 'AI, quoting the document', 'Whoever asked, by reading it'], ['Clear a machine to run', 'Person', 'The qualified person in charge']] }],
          ['Ask what a mistake costs', 'AI is just as confident when it’s wrong as when it’s right. So the useful question is what happens when it gets something wrong. If someone spots it and fixes it in seconds, the risk is low. If the error only shows up at the customer, the check has to come before anything is sent.', 'When a failure could hurt someone, AI doesn’t decide. It can organize the information for the person responsible for the decision.'],
          ['Make it show its source', 'An answer without a source leaves people to either trust it or redo the work. An answer with the passage beside it can be checked on the spot. The system should also be able to say “I couldn’t find it”. If it always has an answer, be suspicious.'],
          ['Test it on cases you already know', { lista: ['Pull real past cases where the right answer is known. Include the hard ones.', 'Remove personal data and trade secrets before using any tool.', 'Run them all and note what it got right, got wrong and left unanswered.', 'See whether checking takes less time than doing the work used to.', 'Keep these cases and rerun the test whenever something changes.'] }, 'The fourth point is easy to forget. If checking takes as long as doing, AI has only moved the work somewhere else.'],
          ['Put rules around the AI', 'The setup we recommend most is simple: AI reads and proposes, rules check whatever can be checked, and a person approves anything with consequences. For quotes, AI fills in the table, a rule flags totals that don’t match quantity times price, and the buyer chooses.', 'If the process changes from one person to the next, take a step back. AI can’t follow an agreement that doesn’t exist yet.'],
        ],
      },
    },
  },
};
