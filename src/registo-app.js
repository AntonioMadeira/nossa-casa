// Registo de alterações da app — a fonte das duas vistas da Documentação.
// Vem do protótipo (`design/Nossa Casa App.dc.html`), onde é escrito à mão a
// cada correção. A Documentação gera daqui as novidades por versão e o «Como
// funciona» por área: nada é escrito duas vezes.
//
// Não confundir com `s.registo`, que é o histórico de alterações que a
// FAMÍLIA faz à casa. São duas coisas diferentes, e o ecrã mostrava a segunda
// onde a referência 17 mostra a primeira.
export const APP_VERSION = '1.63.0';

// ── O que a app é, e o que cada área faz ─────────────────────────────────────
//
// ⚠ Isto é ESCRITO À MÃO, e é de propósito.
//
// O «Como funciona» era o registo de alterações cortado por área: respondia a
// «o que mudou nas Compras», não a «para que servem as Compras». E as frases de
// um registo são escritas como diferenças — «o botão era menor do que o mínimo
// para o dedo» — que só se entendem a quem já conhece a app. Uma lista de
// funcionalidades DERIVADA de um registo de alterações envelhece a ler como um
// registo de alterações.
//
// O que muda, muda no `REGISTO_APP` em baixo. O que a coisa É muda aqui, e
// muda muito menos vezes. São dois textos porque são duas perguntas.
//
// ⚠ O nome da área tem de bater CERTO com o campo `a` do `REGISTO_APP`: é por
// ele que o ecrã junta o que a área faz com o que mudou nela. Há uma prova que
// o confere — `__tests__/documentacao-cobre-as-areas.test.js`.
export const AMBITO = 'A Nossa Casa é a casa de uma família num sítio só: a '
  + 'agenda de todos, as tarefas com pontos, a lista de compras que fecha em '
  + 'despesa, o orçamento por envelopes, os equipamentos com as garantias e as '
  + 'fichas de saúde. Corre nos telemóveis dos adultos e das crianças, com '
  + 'aquilo que cada um pode ver decidido pelo papel que tem na casa.';

export const AREAS = [
  { area: 'Início', icon: 'home',
    o: 'O resumo do dia, e o primeiro ecrã de quem abre a app.',
    faz: [
      'Mostra o que precisa de si hoje: prazos a acabar, tarefas por confirmar e contas por acertar',
      'Os testes da escola da semana, os aniversários de que é avisado, e a semana de cada criança por rever — que se confirma de uma vez',
      'Traz a agenda e as tarefas de hoje, e o estado do orçamento do mês',
      'O avatar abre o Perfil; terminar sessão fica no cabeçalho',
    ] },

  { area: 'Dinheiro', icon: 'wallet',
    o: 'O orçamento da casa, por envelopes, um mês de cada vez.',
    faz: [
      'Divide o rendimento por envelopes — Mercearia, Casa & contas, e os que a casa criar',
      'Regista despesas, com a opção de as dividir a meias entre os adultos',
      'Corrige ou apaga uma despesa já lançada: toca-se nela no extrato do mês ou no IRS do ano, e a folha «Despesa» muda o valor, a descrição, o envelope, quem pagou e a divisão. Numa fatura lida pelo código, antes de guardar ou apagar, a app pergunta se já se registou no e-Fatura — os valores podem deixar de coincidir. Nada se reescreve: a despesa antiga fica anulada e deixa de contar',
      'Move dinheiro de um envelope para outro sem mexer no total',
      'Acerta contas entre os dois adultos: quem pagou mais recebe a diferença. A folha «Acertar Contas» lista as despesas partilhadas do mês, e uma dividida por engano deixa de se dividir com «Não dividir» — continua no envelope e sai do acerto',
      'Abre e fecha o mês. Fechar não apaga nada — o mês seguinte é outra contagem, e o saldo pode ir para uma meta',
      'As metas da família, em euros: um objetivo, quanto já está junto, e de onde veio',
      'Os cofres das crianças, com a semanada e os bónus',
      'As contas fixas — a renda, a luz, a internet — com o dia em que vencem; marcar como paga regista a despesa no envelope, e a conta aparece na Agenda no dia e no Início dois dias antes',
      'O extrato de cada mês — cada movimento por ordem do tempo, com o saldo a seguir — exportável em PDF; os meses anteriores ficam em Documentação › Nesta casa',
      'Um envelope pode ficar a zero: é um que este mês não leva dinheiro',
      'Ler uma fatura pelo código QR, com a câmara, uma fotografia ou o PDF da loja: o valor, o IVA, a data e o NIF entram sozinhos, e a casa lembra o nome e o envelope de cada loja. O código lê-se no próprio aparelho. Um PDF sem código lê-se pelo texto — o NIF da loja e o do cliente, a data e o total —, e a fotografia de um talão sem código lê-se pelas letras, no próprio telemóvel; o total confere-se e corrige-se antes de registar. Um talão sem NIF da loja (o do Multibanco) regista-se só como despesa, fora do IRS',
      'O PDF de uma fatura de supermercado traz também os produtos: os novos ligam-se a um artigo da casa ou arrumam-se num corredor, os conhecidos mostram a diferença para a última vez, e a fatura avisa quando outra loja vendeu o mesmo mais barato',
      'Registar uma fatura tira da lista de compras os artigos que vieram nela — os que a fatura mostra em «Da lista desta ida», menos os desmarcados e os habituais',
      'O IRS do ano, por pessoa: as faturas com o NIF de cada um, por categoria, e uma caixa para marcar as que já se confirmaram no e-Fatura — à mão, porque a app não fala com as Finanças. No topo, um aviso fixo lembra que os valores podem não estar corretos e que contam os do e-Fatura. Em fevereiro, o Início conta os dias até 25/02',
    ] },

  { area: 'Tarefas', icon: 'checkSquare',
    o: 'O que há para fazer na casa, e quem o faz.',
    faz: [
      'Tarefas com responsável, prazo (dia e hora, num calendário), recorrência e pontos',
      'Uma tarefa pode ser «Só eu»: fica sua, sem pontos, e não chega ao telemóvel de mais ninguém — nem ao do outro adulto',
      'Ou «Escolher»: quem a criou diz quem a vê, pessoa a pessoa, e quem fica de fora não a recebe. Quem a faz escolhe-se depois, entre quem a vê',
      'Uma tarefa tem passos, que se marcam um a um, e notas livres. A linha mostra «2/5» e o ícone da nota, para se saber sem abrir',
      'Uma tarefa de uma vez conclui-se sozinha à hora marcada; a de uma criança com pontos fica à espera de um adulto. Concluída, vai para o Arquivo 24 h depois, ou já, pelo ícone',
      'As tarefas com prazo entram na agenda Google de quem as criou, com os avisos que cada um escolhe no Perfil (1 h, 2 h, 3 h… antes)',
      'A urgência manda na ordem; dentro de cada grupo, arrastar muda o lugar',
      'Uma criança marca a tarefa como feita e um adulto confirma — os pontos só contam depois disso',
      '«Alternar entre as crianças» passa a tarefa à criança seguinte todas as segundas-feiras, em todos os telemóveis da casa',
      'Os irmãos trocam tarefas entre si, só para o dia: um propõe, o outro aceita ou recusa, um adulto pode anular',
      'Os pontos convertem-se em semanada no Dinheiro, ao valor que a casa definir, e podem ser desligados',
      'A semana de cada criança revê-se de uma vez: as marcadas por confirmar dos últimos sete dias, o que ficou por fazer, e um botão que as confirma todas. Ao domingo — ou quando sobra uma de um dia que já passou — aparece no Início',
      'Uma criança vê nas suas Tarefas os testes das próximas duas semanas e os aniversários de que é avisada',
    ] },

  { area: 'Compras', icon: 'storefront',
    o: 'A lista de compras da casa, e a ida à loja.',
    faz: [
      'A lista é de todos: as crianças também pedem artigos',
      'Partilha-se com quem não tem a app por um endereço só de leitura, válido uma hora — rótulos e corredores, sem prendas, sem preços, sem nomes',
      'Os corredores da loja são da casa — renomeiam-se, ordenam-se e apagam-se —, e o modo de loja anda por eles nessa ordem',
      'Cada artigo altera-se e arrasta-se para o lugar certo dentro do corredor; sem corredor, fica no «-»',
      'Um artigo pode ser «Só os adultos» (uma prenda) ou «Só eu» — esse só o vê quem o pediu',
      'Cada artigo marca-se como apanhado ou sem stock, e os dois telemóveis veem o mesmo',
      'Um artigo que não é para esta ida adia-se para a próxima: fica na lista, em «Para a Próxima Ida», fora da estimativa e do Modo Compras, e um toque trá-lo de volta',
      'Fechar a conta regista a despesa e guarda a ida no histórico. Passam para a ida seguinte os habituais e tudo o que não se apanhou — por apanhar ou sem stock —, outra vez por apanhar; só sai o que se comprou e não é habitual. E entram nela, sozinhos, os artigos cujo ritmo vence até ao dia da próxima ida',
      'Os preços pagos ficam por artigo e por loja, para se saber onde é mais barato — no servidor da casa, os mesmos nos dois telemóveis',
      'Um artigo da lista que a casa já comprou mais barato noutra loja do que na da ida di-lo na própria linha, a verde, com a loja e o preço',
      '«ler fatura», ao lado de «acrescentar artigo», é para o CATÁLOGO: os produtos e os preços de uma fatura, sem envelope, sem IRS e sem registar despesa. Lê o PDF da loja e também a FOTOGRAFIA do talão em papel — as letras leem-se no próprio telemóvel e a fotografia não sai dele (na primeira leitura descarrega cerca de 5 MB). Se a fotografia apanhar o código QR, a loja, a data e o total vêm dele; senão, do texto do talão. Só os adultos',
      'Um artigo novo com o nome de um produto que a casa já arrumou numa fatura vem com o corredor dele',
      'Uma fatura lida em PDF propõe para cada produto o artigo da lista com o mesmo nome, e ao registá-la saem da lista os que vieram — menos os habituais e os que se desmarcarem',
      '«Pôr na lista», no topo: ao escrever aparecem os artigos que a casa já comprou, com «Pôr»; só se cria um novo quando o nome não existe. Só os adultos',
      'Cada artigo tem um ritmo — cada ida, semanal, quinzenal, mensal ou só quando pedir. O habitual é «Cada ida». Os que passaram esse tempo desde a última compra aparecem em «Está na altura», com «Pôr» e «Ainda há»; a última compra calcula-se das idas fechadas e das faturas',
      '«Artigos da casa», por baixo da lista: todos os que a casa já comprou, por corredor, e o ritmo de cada um. «Mudar o nome», «Juntar com outro…» (dois artigos escritos de maneiras diferentes passam a um; desfaz-se com «Desligar» em «Produtos e preços») e «Tirar», que o deixa de sugerir até voltar a ser comprado',
      '«Produtos e preços», por baixo da lista: os produtos que as faturas criaram, por corredor, com o último preço e a loja mais barata. A ficha de cada um tem o gráfico do que a casa pagou, uma linha por loja, e corrige o corredor, o ritmo e as escritas das faturas («Desligar»). Só os adultos',
    ] },

  { area: 'Agenda', icon: 'calendar',
    o: 'Os compromissos da casa, com três níveis de quem vê o quê.',
    faz: [
      'Um evento é «Só eu», «Os adultos» ou «A casa toda» — e o que é privado não chega sequer ao telemóvel dos outros',
      'As consultas de saúde aparecem aqui como eventos, sem se escreverem duas vezes',
      'As manutenções dos equipamentos também: «Revisão · Caldeira», com quem a agendou',
      'A agenda da Google pode ser importada, evento a evento — e o que já cá está (o mesmo dia, hora e título) não entra duas vezes',
      'Um dia sem nada mostra os próximos cinco eventos',
      'No computador, a semana é uma grelha de sete colunas; as férias da escola são uma faixa que atravessa os dias que ocupam. Para agendar num dia, passa-se o rato por ele (ou toca-se no espaço vazio, no tablet)',
      'No computador, «Semana · Mês» muda para o mês: um calendário pequeno, com a bandeira dos feriados, um ponto por evento e as férias em tinta, e ao lado a lista dos dias que têm alguma coisa. Tocar num dia leva a lista até ele. A escolha fica guardada neste computador',
      'Ao rodar o tablet ou estreitar a janela, a pessoa escolhida e o dia passam do ecrã do computador ao do telemóvel, e ao contrário',
      'Uma data que já passou avisa, ao marcar',
      'Os feriados nacionais, o do concelho (qualquer um dos 308), as férias da escola e os aniversários aparecem como dias inteiros; cada um escolhe os seus em «escola, feriados e aniversários»',
      'O calendário escolar de cada ano escreve-o um adulto, em «escola, feriados e aniversários», com as datas do despacho; a partir de julho, o Início lembra o ano que falta',
      'Os aniversários escrevem-se lá também: nome, dia e mês, o ano só para a idade, quem é avisado e com que antecedência, e quem vê. O aviso oferece «Prenda na lista» (em «Só os adultos») e «Já tratado». A app não guarda a data de nascimento de ninguém da casa',
      'Um evento pode ser um teste da escola: «É um teste», de que criança e a disciplina — o título escreve-se sozinho. Aparece no Início uma semana antes, e a criança vê-o nas Tarefas dela',
    ] },

  { area: 'Saúde', icon: 'heartPulse',
    o: 'As fichas de saúde da família — a área mais fechada da app.',
    faz: [
      'Uma consulta por membro, com especialidade, médico e notas; o dia e a hora mudam-se depois, e o evento da agenda vai com eles',
      'Uma consulta pode ter um contacto da casa, com «Ligar». O contacto fica neste telemóvel — a saúde não sobe —, e é uma pessoa, não um dado clínico',
      'Notas, receitas e decisões acrescentam-se à consulta ao longo do tempo; uma nota altera-se e apaga-se por quem a escreveu',
      'A medicação a partir da receita: tomas por dia, dias e caixa; as tomas põem-se na Agenda só para os adultos, e cada uma marca-se com quem e quando',
      'Quando a caixa acaba antes da receita, o Início avisa três dias antes',
      'Documentos e exames anexam-se à consulta que os originou — digitalizados (a folha direita e sem a mesa, numa ou mais páginas, num PDF feito no telemóvel), fotografados na hora, da galeria ou em PDF — e abrem-se com um toque. Alteram-se e apagam-se como as notas, e apagar pergunta primeiro',
      '«Ler o texto do documento», ligado documento a documento, pede ao servidor da casa que leia o texto do exame, para o encontrar na pesquisa — e o «Descarregar o PDF com texto» faz um documento com a cara da ficha médica: a imagem e o texto lido, que se procura fora da app. O documento não sai de casa, e o texto tem as regras dele: quem não vê o exame não vê o texto',
      'Uma consulta passa ao arquivo 24 h depois da hora marcada; no arquivo vê-se e altera-se como antes, e «Desarquivar» volta a pô-la em cima',
      'A ficha de um adulto é dele: nem o outro adulto a vê, a menos que ele a partilhe — na própria ficha, um interruptor por adulto da casa, só para leitura. Uma criança não vê a sua própria ficha',
      'A ficha de emergência da criança — alergias, medicação em curso, médico, contactos — exporta-se em PDF para a escola',
      'Sobe para o servidor da casa, e quem vê o quê decide-se lá: o que não é seu não chega ao seu telemóvel. Os documentos só abrem a quem tem sessão',
    ] },

  { area: 'Equipamentos', icon: 'fileDone',
    o: 'As máquinas da casa e o que se sabe delas.',
    faz: [
      'Data de compra, loja, preço e fim da garantia',
      'Avisa quando uma garantia está a acabar',
      '«Agendar manutenção» marca-a na Agenda: o tipo (revisão, limpeza ou assistência técnica), o dia, a hora, notas e quem vê. Entra como «Revisão · Caldeira», vai para a agenda da Google como qualquer evento, e a ficha lê-a de lá — mudar a hora na Agenda muda-a na ficha. Remover o equipamento leva a manutenção',
      'Cada equipamento pode ter o contacto de assistência, um dos contactos da casa, com «Ligar» na ficha',
      'As fotografias em duas linhas: a fatura, e o equipamento — a chapa do n.º de série e até seis mais, empilhadas, que abrem uma galeria. Na galeria cada fotografia tem um nome, que se muda com o lápis, e a câmara substitui-a. Tocar numa abre-a em grande, com o caixote do lixo no canto para a tirar',
      'Os contratos — o seguro, a internet, a inspeção — com a data em que renovam, a fidelização, quem trata e o documento; avisa 30 dias antes',
      'A fatura e o documento do contrato podem ser fotografia ou PDF; as fotografias tiram-se na hora ou escolhem-se da galeria, e «Digitalizar» faz de uma folha fotografada um PDF direito, sem a mesa à volta',
      '«Ler o texto do documento», opcional em cada ficheiro, pede ao servidor da casa que leia a fatura, a chapa ou o contrato — para os encontrar na pesquisa pelo número da fatura ou do contrato',
    ] },

  { area: 'Gestão da Casa', icon: 'houseGear',
    o: 'As regras da casa, e quem lá vive. Só para quem administra.',
    faz: [
      'Acrescentar e retirar membros, e mudar o papel de cada um — a mudança pede confirmação e diz o que muda',
      'O PIN de entrada das crianças',
      'O rendimento mensal, os envelopes e os limites de cada um',
      'O valor do ponto, o dia de pagamento da semanada e se as despesas se dividem a meias',
      'As listas da casa, na aba «Listas»: as lojas e as categorias de equipamento (renomear uma categoria leva os equipamentos com ela; só se apaga vazia). As especialidades médicas gerem-se em «Marcar consulta»',
      'Os contactos úteis, na aba «Contactos»: o pediatra, a escola, o canalizador — por grupos, com o telefone a um toque. Só os adultos os veem',
    ] },

  { area: 'Perfil', icon: 'user',
    o: 'O que é de cada um, e não da casa.',
    faz: [
      'O avatar: dezasseis figuras, a cor do perfil, ou a fotografia da conta Google',
      'O aspeto claro ou escuro e o esquema de cor — cada membro escolhe o seu',
      'O visual novo, experimental, em toda a app: o cabeçalho claro com o título grande, o rodapé em pílula com o «+» ao lado, cartões, linhas, todos os botões e campos de cantos largos, a agenda em fio, os envelopes em mosaico, e o Início a abrir com o «Agora» e o que pode gastar hoje. Liga-se e desliga-se no Perfil — as crianças em «O meu perfil» —, e acompanha cada um de aparelho em aparelho',
      'Os avisos das tarefas: 1 h, 2 h, 3 h, 6 h, 12 h ou 1 dia antes — chegam pela app do Google Calendar',
      'A preferência do resumo diário guarda-se, mas a app não o envia',
      'Repor os dados de demonstração ou começar de zero — com a confirmação de todos os administradores, que o servidor exige; no «Começar de Zero» cada um confirma no seu telemóvel, pelo «Precisa de Si»',
    ] },

  { area: 'Entrada', icon: 'idcard',
    o: 'Como cada um entra na casa.',
    faz: [
      'Os adultos entram com a Conta Google',
      'Quem ainda não tem casa cria a sua: «Criar a minha casa» no ecrã de entrada, ou a pergunta «Quer criar uma casa?» depois de entrar pela Google com uma conta que não está em nenhuma. Diz-se o nome da casa e o seu, quem mais vive lá (pode ficar para depois) e aceita-se a responsabilidade pelos dados, que fica registada. Quem a cria é o administrador, e os PIN das crianças aparecem uma vez',
      'As crianças entram com um PIN, e vão para um modo próprio — sem orçamento nenhum à vista',
      'Dez PINs errados seguidos bloqueiam essa entrada quinze minutos',
    ] },

  { area: 'A App', icon: 'sliders',
    o: 'O que é igual em todos os ecrãs.',
    faz: [
      'No telemóvel e no tablet, o cabeçalho e o rodapé aparecem sempre, mesmo com folhas e diálogos abertos',
      'Num ecrã de 1200 px ou mais, no navegador, a app passa à versão desktop: um menu lateral fixo, o conteúdo ao centro, e os cinco ecrãs em listas calmas, com uma coluna de consulta à direita e o filtro «Quem» no menu — com os mesmos números e as mesmas ações do telemóvel',
      'No computador, o Painel mostra a casa toda num relance: em cima um círculo por área na cor do seu estado, e por baixo o pormenor de uma de cada vez — o dinheiro do mês com o ritmo do gasto, as tarefas por pessoa, a saúde dos próximos dias, a lista por corredor, o dia na agenda, as garantias e os cofres',
      'A app das crianças também passa ao computador: um menu lateral com Tarefas, Compras e O Meu Cofre, e nas Tarefas o cofre ao lado',
      'Seis esquemas de cor e dois aspetos, por membro e não por casa',
      'Sem ligação, a app continua a funcionar: o que se escreve fica em fila e sobe depois',
    ] },

  { area: 'Documentação', icon: 'fileText',
    o: 'Este ecrã: o que a app faz, o que mudou nela, e o que a casa fez.',
    faz: [
      '«Novidades» diz o que mudou na app, versão a versão',
      '«Como funciona» diz o que a app faz, área a área — e o que mudou em cada uma',
      '«Nesta casa» diz o que a família fez: quem mudou o quê, e quando',
    ] },
];

export const REGISTO_APP = [
  { v: '1.63.0', d: '27/12/2026', k: 'novo', a: 'Entrada', t: 'Uma casa nova cria-se na app. O ecrã de entrada tem «Criar a minha casa», e quem entra pela Google com uma conta que não está em nenhuma casa é perguntado se quer criar uma, sem voltar à Google. Em quatro passos: o nome da casa, o seu nome, as crianças e os outros adultos (pode saltar-se) e a confirmação, onde se aceita a responsabilidade pelos dados da casa, que fica registada com a data e o e-mail. Quem a cria fica administrador, e os PIN das crianças mostram-se uma vez. Enquanto o aparelho não conhece nenhuma casa, o ecrã de entrada já não diz «Família Bengui»' },
  { v: '1.62.0', d: '24/12/2026', k: 'novo', a: 'Dinheiro', t: '«Ler fatura» lê também a fotografia de um talão sem código QR: se a fotografia não apanhar o código, leem-se as letras do talão no próprio telemóvel, como nas Compras, e a despesa sai preenchida — a loja, a data, o total e os produtos. A folha avisa que os valores vieram da fotografia e deixa corrigir o total. Um talão sem NIF da loja, como o do Multibanco, regista-se só como despesa e não conta para o IRS. Com código, continua a ler-se só o código. Ao fim de 8 segundos sem código, a câmara sugere fotografar o talão inteiro, e o botão passou a «Fotografia ou PDF»' },
  { v: '1.61.2', d: '24/12/2026', k: 'novo', a: 'Compras', t: 'Na folha «Produtos da Fatura», cada produto lido tem «Tirar» ao lado do preço: uma linha mal lida sai logo, só desta leitura — não se guarda, não fica a ser ignorada nas faturas seguintes e deixa de contar na soma. As linhas tiradas ficam em «Tirados», no fim, e «Repor» devolve-as' },
  { v: '1.61.1', d: '24/12/2026', k: 'corrigido', a: 'Compras', t: 'A fotografia de um talão verdadeiro lia-se mal: o texto do verso do papel, que se vê por transparência, entrava na leitura, e o pagamento e o quadro do IVA apareciam como produtos. Agora a leitura recorta só o papel, ignora o verso e as manchas, separa o nome do preço pelo espaço entre as duas colunas, e pára onde as compras acabam. Num talão do Lidl, os dez produtos e os dez preços saem certos, e a soma bate com o total' },
  { v: '1.61.0', d: '24/12/2026', k: 'novo', a: 'Dinheiro', t: '«Ler fatura» lê também o PDF que não traz código QR — as faturas da luz, da água, das telecomunicações e de muitas lojas online. O NIF da loja e o do cliente, a data, o total, o IVA e o ATCUD tiram-se do texto do PDF, lido no próprio aparelho. A folha diz que os valores vieram do texto e deixa corrigir o total antes de registar; se o NIF do cliente não se ler, pergunta em nome de quem é a fatura. Sem ATCUD, a mesma loja no mesmo dia com o mesmo total não entra duas vezes' },
  // ── 1.29.0 ───────────────────────────────────────────────
  // A fatura pelo código, o IRS e a escola (design/fatura-irs-escola.dc.html).
  { v: '1.60.1', d: '24/12/2026', k: 'corrigido', a: 'Compras', t: 'A fotografia do talão não se lia no site publicado: a política de segurança do site não deixava correr o leitor de letras, e a folha ficava em «A ler o talão…» sem nunca acabar. O site passou a deixá-lo correr, e a leitura tem agora um prazo: se o leitor falhar, a folha diz que não conseguiu e propõe o PDF' },
  { v: '1.60.0', d: '24/12/2026', k: 'alterado', a: 'Compras', t: '«ler fatura» nas Compras deixou de ser a leitura de Dinheiro: serve só os produtos e os preços. Lê-se o talão, revêem-se os produtos (ligar a um artigo da casa, dar-lhe corredor ou ignorar), confirma-se o nome da loja, e «Guardar N preços» põe-nos no catálogo. Sem envelope, sem IRS, sem despesa e sem mexer na lista. A despesa continua a registar-se em Dinheiro' },
  { v: '1.60.0', d: '24/12/2026', k: 'novo', a: 'Compras', t: 'O talão em papel lê-se pela fotografia: os artigos e os preços saem das letras do talão, lidas no próprio telemóvel, e a fotografia não sai dele. Na primeira leitura descarrega o leitor de letras (cerca de 5 MB, uma vez). Sem o código QR na fotografia, a loja, a data e o total tiram-se do texto do talão; a soma das linhas lidas é conferida com o total. O PDF da loja continua a ler-se, e melhor' },
  { v: '1.59.1', d: '23/12/2026', k: 'corrigido', a: 'Compras', t: 'No telemóvel, o preço à direita de cada artigo da lista passa a ser o que a casa pagou da última vez na loja da ida (senão noutra loja, senão o escrito no artigo), como já eram a estimativa do cimo e o Modo Compras. Mostrava sempre o valor escrito à mão, e ao lado de «Mais barato em…» os dois números contradiziam-se. O mesmo para «Para a próxima ida» e para os «sem stock» do carrinho' },
  { v: '1.59.0', d: '23/12/2026', k: 'novo', a: 'Dinheiro', t: 'As despesas já se corrigem e apagam. Toque numa despesa no extrato do mês ou numa fatura no IRS do ano: a folha «Despesa» muda o valor, a descrição, o envelope, quem pagou e a divisão a meias, e tem «Apagar despesa» em baixo. Numa fatura lida pelo código, a app pergunta primeiro «Já registou no e-Fatura?» — caso contrário, os valores apresentados poderão não estar corretos. E o IRS do ano avisa sempre, no topo, que os valores podem não estar corretos e que contam os do e-Fatura' },
  { v: '1.58.0', d: '23/12/2026', k: 'novo', a: 'Compras', t: 'Lê-se a fatura das compras nas próprias Compras: «ler fatura», ao lado de «acrescentar artigo» (no computador, o botão do código QR no cimo da lista). É a mesma leitura de Dinheiro — os produtos e os preços entram em «Produtos e preços», a despesa regista-se e os artigos que vieram saem da lista. Só os adultos' },
  { v: '1.58.0', d: '23/12/2026', k: 'novo', a: 'Compras', t: 'Um artigo da lista que a casa já comprou mais barato noutra loja di-lo na própria linha, a verde: «Mais barato em Lidl · 0,79 €» (ao quilo quando se compara ao quilo). Compara com a loja da ida, e só quando a casa sabe o preço nas duas; diferenças abaixo de 0,05 € ou de 2 % não contam' },
  { v: '1.57.0', d: '23/12/2026', k: 'corrigido', a: 'Dinheiro', t: 'Uma despesa registada com «Dividir a meias» por engano já se desfaz: a folha «Acertar Contas» mostra as despesas partilhadas do mês, e «Não dividir» tira uma do acerto sem a tirar do envelope. E uma despesa anulada deixou de contar no gasto do mês, nos envelopes, nas contas fixas, no acerto e no extrato — contava, ao lado da que a corrigia' },
  { v: '1.56.1', d: '23/12/2026', k: 'corrigido', a: 'Compras', t: 'No telemóvel, os artigos sem corredor aparecem em «Sem corredor» em vez de «-»: na lista de compras, na lista das crianças, nas abas e no talão do modo compras, e na escolha do corredor ao acrescentar ou alterar um artigo' },
  { v: '1.56.0', d: '23/12/2026', k: 'alterado', a: 'Início', t: 'No Painel do computador, os círculos das sete áreas passam para cima, logo por baixo de «Mover entre envelopes» e «Registar despesa», e o pormenor da área escolhida fica por baixo deles. A faixa que dizia quantas áreas estavam urgentes saiu' },
  { v: '1.55.0', d: '23/12/2026', k: 'alterado', a: 'Compras', t: 'No computador, o cimo da lista de compras tem dois botões só com ícone, alinhados com a coluna da direita: o «+» abre o campo de acrescentar (também com a tecla N; o Esc fecha-o) e o outro inicia as compras na loja. Quando se pára de escrever, o «+» do campo passa a um círculo cheio que acrescenta o artigo ao toque; o Enter continua a servir' },
  { v: '1.55.0', d: '23/12/2026', k: 'alterado', a: 'Compras', t: 'No computador, um artigo que a casa já comprou vai para o corredor onde estava, mesmo sem o escrever no fim do nome; um corredor escrito continua a mandar. E os artigos sem corredor aparecem num grupo «Sem corredor», na lista e no Painel, em vez de «-»' },
  { v: '1.55.0', d: '23/12/2026', k: 'corrigido', a: 'Compras', t: 'No computador, a estimativa diz «sem preços» quando a casa ainda não sabe o preço de nenhum artigo da lista, em vez de «~ 0,00 €», e conta os que faltam; o envelope sem valor no mês diz «por definir» em vez de «resta 0,00 €»; e «Está na altura» só aparece quando há alguma coisa a repor' },
  { v: '1.54.0', d: '23/12/2026', k: 'alterado', a: 'Agenda', t: 'No computador, o mês da Agenda passa a um calendário pequeno com a lista do mês ao lado. Na grelha, cada dia tem o número, a bandeira do feriado e um ponto por evento na cor de quem o marcou; as férias da escola são os dias em tinta. A lista mostra só os dias com alguma coisa, mais hoje, e as férias numa linha só («16 – 31»). Tocar num dia leva a lista até ele, com «Agendar neste dia» e «Ver a semana»' },
  { v: '1.54.0', d: '23/12/2026', k: 'alterado', a: 'Agenda', t: 'Na semana do computador, os dias vazios já não dizem «Livre» nem mostram sete «Agendar»: o «Agendar» aparece no dia por onde passa o rato, e no tablet basta tocar no espaço vazio de um dia. As férias da escola ficam na mesma tinta do mês' },
  { v: '1.53.0', d: '23/12/2026', k: 'novo', a: 'A App', t: 'A app das crianças no computador: um menu lateral com Tarefas, Compras e O Meu Cofre, como o dos adultos, e nas Tarefas o cofre ao lado — o que tem e os pontos por pagar. Uma folha aberta, como pedir um artigo, passa de um ecrã ao outro sem fechar' },
  { v: '1.53.0', d: '23/12/2026', k: 'novo', a: 'Perfil', t: 'As crianças também podem ligar o visual novo, em «O meu perfil»: o cabeçalho claro com «Olá» grande e o rodapé em pílula. A escolha é de cada uma e acompanha-a entre aparelhos' },
  { v: '1.52.1', d: '23/12/2026', k: 'corrigido', a: 'Início', t: 'No computador, a pesquisa do Início tem a altura dos botões ao lado — era mais alta do que «Agendar evento» e «Nova tarefa», na mesma linha. Clicar em qualquer ponto da caixa põe o cursor lá dentro' },
  { v: '1.52.0', d: '23/12/2026', k: 'corrigido', a: 'A App', t: 'Uma folha aberta já não se fecha ao rodar o tablet ou ao estreitar a janela do navegador: a nova tarefa, o evento, a despesa ou o artigo que se estava a escrever passam do ecrã do computador ao do telemóvel, e de volta, abertos e com o que já lá estava escrito' },
  { v: '1.52.0', d: '23/12/2026', k: 'alterado', a: 'Perfil', t: 'O visual novo acompanha cada um de aparelho em aparelho: ligado no telemóvel, aparece também no tablet e no computador. Quem já o tinha ligado num aparelho não precisa de fazer nada — a escolha sobe sozinha da primeira vez' },
  { v: '1.51.1', d: '23/12/2026', k: 'corrigido', a: 'Agenda', t: 'No mês da Agenda, no computador, as férias da escola levam o capelo e os feriados a bandeira, como na semana e no telemóvel — antes liam-se todos como feriados. Num dia com feriado e férias aparecem os dois, o feriado primeiro: o Natal deixou de ficar escondido no «+1»' },
  { v: '1.51.0', d: '23/12/2026', k: 'alterado', a: 'Perfil', t: 'Os cantos ficaram todos iguais. No visual novo, as confirmações têm os cantos largos das folhas (24), e os avisos, as miniaturas e as caixas dentro dos cartões os das linhas (16). No computador, os blocos, os dias e o «Agendar» da Agenda passaram a 16, como o resto. O visual de sempre não muda' },
  { v: '1.50.0', d: '23/12/2026', k: 'corrigido', a: 'Agenda', t: 'Ao rodar o tablet ou estreitar a janela do navegador, a app troca o ecrã do computador pelo do telemóvel — e perdia a pessoa escolhida e o dia da Agenda. Agora passam de um ecrã ao outro: o «Quem» do menu lateral é o filtro das Tarefas no telemóvel, e o dia escolhido abre na Agenda do outro lado. Uma folha aberta continua a fechar-se ao trocar' },
  { v: '1.49.0', d: '23/12/2026', k: 'alterado', a: 'Perfil', t: 'No visual novo, os botões que tinham ficado com os cantos de sempre passaram a ter os cantos largos dos outros: o «Cancelar» e o «Apagar» das confirmações, os botões pequenos das listas («Reforçar», «Pagar»…), as setas do calendário e das páginas, o «−» e o «+» dos números e os dias do «Ver mês». O visual de sempre não muda' },
  { v: '1.48.0', d: '23/12/2026', k: 'alterado', a: 'Perfil', t: 'No visual novo, os campos — de texto, de data, de escolha, a caixa das notas — passaram a ter os cantos largos dos botões e das linhas, em todas as folhas. Tinham ficado com os cantos de sempre, e a mesma folha mostrava as duas formas. O visual de sempre não muda' },
  { v: '1.47.0', d: '23/12/2026', k: 'novo', a: 'Agenda', t: 'No computador, a Agenda vê o mês: «Semana · Mês» no cabeçalho. Os dias têm todos o mesmo tamanho, e o texto encolhe-se em vez de os alargar — a hora e o título numa linha, as férias numa faixa, «+N» para o que não cabe. Tocar num dia abre a semana dele, com o dia marcado. A escolha fica guardada neste computador' },
  { v: '1.46.0', d: '23/12/2026', k: 'alterado', a: 'Perfil', t: '«Começar de Zero» deixou de pedir a palavra-passe dos outros administradores neste telemóvel — quem entra pela Google pode não ter nenhuma, e ficava sem poder apagar. Agora quem pede confirma com a sua sessão, e a folha espera pelos outros e atualiza-se sozinha. Quando todos confirmam, o «Apagar» acorda; «Cancelar o pedido» acaba com ele. O pedido vale 30 minutos' },
  { v: '1.46.0', d: '23/12/2026', k: 'novo', a: 'Início', t: 'Quando outro administrador pede para apagar os dados da casa, o pedido aparece em primeiro lugar no «Precisa de Si», a vermelho, com quem pediu e até quando vale. Abre o aviso inteiro, e confirma-se ou recusa-se neste telemóvel. Só os administradores o veem' },
  { v: '1.45.0', d: '23/12/2026', k: 'novo', a: 'Dinheiro', t: '«alterar os limites», por baixo dos envelopes, leva o administrador à Gestão da Casa já nos Envelopes. A linha de cada envelope continua a não abrir nada, para o «Reforçar» dentro dela não se confundir com ela. No computador é a ação da secção Envelopes' },
  { v: '1.45.0', d: '23/12/2026', k: 'alterado', a: 'A App', t: 'O espaço entre o ícone, o texto e o valor de uma linha passou de 12 a 8 px em toda a app, que é a medida da escala e a do protótipo. As linhas ficam um pouco mais compactas; os alvos de toque não mudaram' },
  { v: '1.44.0', d: '23/12/2026', k: 'novo', a: 'Compras', t: '«outra loja…» no fim da folha «Onde» da próxima ida: escreve-se o nome, a loja entra na lista da casa e fica já marcada para esta ida' },
  { v: '1.44.0', d: '23/12/2026', k: 'novo', a: 'Perfil', t: 'Depois de «Começar de Zero», a folha «Vamos Preparar a Casa» mostra os quatro passos — o nome da casa, o outro adulto, as crianças e os envelopes do mês —, marca os que já estão feitos e leva diretamente aos envelopes. Pode fechar-se e fazer o resto mais tarde, na Gestão da Casa' },
  { v: '1.44.0', d: '23/12/2026', k: 'alterado', a: 'Gestão da Casa', t: 'Ao editar um envelope, uma linha diz o rendimento da casa, quanto fica atribuído aos envelopes e quanto sobra para as metas. Se o novo limite passar do rendimento, a folha avisa e não guarda a subida — reduz-se outro envelope primeiro' },
  { v: '1.44.0', d: '23/12/2026', k: 'corrigido', a: 'Gestão da Casa', t: 'Editar o limite de um envelope que tinha recebido um reforço este mês somava o reforço duas vezes ao guardar. A folha abre agora com o limite de base' },
  { v: '1.44.0', d: '23/12/2026', k: 'corrigido', a: 'Compras', t: 'Escolher a loja da próxima ida pelo nome apagava-a no servidor: o outro telemóvel via a ida sem loja' },
  { v: '1.43.0', d: '23/12/2026', k: 'alterado', a: 'Agenda', t: 'No computador, a semana é uma grelha de sete colunas, um dia em cada uma, com os eventos pela hora. Os feriados, as férias da escola e os aniversários vão numa faixa por cima, que atravessa os dias que ocupam: as férias do Natal são uma barra só, e aparecem em todas as semanas que tocam. Quem tem quantos eventos, os feriados e escola e a importação da Google passaram para uma linha por cima da grelha, e cada dia tem o seu «Agendar». No telemóvel e no tablet a Agenda continua uma lista' },
  { v: '1.42.0', d: '23/12/2026', k: 'novo', a: 'Compras', t: '«Adiar para a próxima ida», na folha de cada artigo: o artigo fica na lista, numa secção «Para a Próxima Ida» no fim, mas sai desta ida — não conta na estimativa nem no «Por comprar», não aparece no Modo Compras nem na lista partilhada. Tocar na linha trá-lo de volta, e ao fechar a conta volta por apanhar. Os dois telemóveis veem o mesmo' },
  { v: '1.41.4', d: '23/12/2026', k: 'corrigido', a: 'Gestão da Casa', t: 'Na casa de demonstração, a recusa diz o que se tentou — mudar o papel de um membro, o nome dele, o nome da casa, acrescentar ou tirar alguém. Era uma frase só, «para acrescentar ou remover membros», mesmo para quem mudava um papel' },
  { v: '1.41.3', d: '23/12/2026', k: 'alterado', a: 'A App', t: 'No computador, num ecrã maior, o conteúdo ocupa mais da janela: cresce com ela até 1680 px, em vez de ficar sempre nos 1120 ao centro. Até cerca de 1470 px de janela nada muda' },
  { v: '1.41.2', d: '23/12/2026', k: 'corrigido', a: 'A App', t: 'No computador, os diálogos de confirmação escurecem a janela toda, como as folhas. Até aqui o escurecido era uma faixa ao meio, da largura do telemóvel, e o resto da janela ficava por tapar' },
  { v: '1.41.1', d: '23/12/2026', k: 'alterado', a: 'Gestão da Casa', t: 'Mudar o papel de um membro pede confirmação: o diálogo diz o que muda — quem passa a administrar pode alterar o rendimento, os envelopes, a semanada, as lojas e os papéis dos outros; quem deixa de administrar continua a usar a app toda; e a criança que passa a adulto precisa de uma Conta Google e não volta a ser criança. Até aqui o papel mudava ao toque' },
  { v: '1.41.0', d: '23/12/2026', k: 'novo', a: 'Equipamentos', t: '«Agendar manutenção» marca a manutenção na Agenda, como um evento: o tipo (revisão, limpeza ou assistência técnica), o dia, a hora, notas e quem vê. Vai também para a agenda da Google, e a ficha do equipamento lê-a da Agenda — mudar a hora lá muda-a na ficha, e remover o equipamento leva-a. As antigas, «a fazer até», continuam na ficha até serem reagendadas' },
  { v: '1.40.3', d: '22/12/2026', k: 'alterado', a: 'Compras', t: 'A app deixa de descarregar todas as idas às compras de sempre, com os artigos de cada uma: pede ao servidor a lista aberta e as idas do último ano, e a leitura da casa não cresce com os anos' },
  { v: '1.40.2', d: '22/12/2026', k: 'corrigido', a: 'Compras', t: 'Um artigo de que a casa ainda não sabe o preço diz «sem preço» na lista, no computador e nos «sem stock» do carrinho, em vez de «~ 0,00 €»' },
  { v: '1.40.1', d: '22/12/2026', k: 'corrigido', a: 'Compras', t: 'A app lembra-se das idas às compras do último ano, e não só das dez últimas: um artigo comprado de três em três meses já não aparece como «nunca comprado», nem um mensal entra na lista todas as semanas. O histórico no ecrã continua a mostrar as dez mais recentes' },
  { v: '1.40.0', d: '22/12/2026', k: 'corrigido', a: 'Compras', t: 'A frase por baixo de um artigo da lista segue o ritmo: «Artigo habitual» só para os de cada ida, e «Semanal», «Quinzenal» ou «Mensal» para os outros. Mudar o ritmo nos Artigos da casa ou em Produtos e preços deixa de manter um quinzenal a passar todas as semanas como habitual' },
  { v: '1.39.0', d: '22/12/2026', k: 'novo', a: 'Compras', t: 'Os semanais, quinzenais e mensais entram sozinhos na lista: ao fechar a conta de uma ida, os artigos cujo ritmo vence até ao dia da próxima entram nela, com «Pelo ritmo» por baixo do nome. Os «Só quando pedir» nunca entram' },
  { v: '1.38.0', d: '22/12/2026', k: 'novo', a: 'Compras', t: 'Arrumar os Artigos da casa: cada artigo aberto tem «Mudar o nome» — as compras, os preços e as faturas com o nome antigo continuam a contar, e a lista passa ao nome novo — e «Tirar», que o deixa de sugerir até voltar a ser comprado ou posto na lista' },
  { v: '1.37.0', d: '22/12/2026', k: 'novo', a: 'Compras', t: 'A ficha de um produto, em «Produtos e preços», tem também o ritmo — «De quanto em quanto tempo», por baixo do corredor —, o mesmo que se escolhe nos Artigos da casa' },
  { v: '1.36.0', d: '22/12/2026', k: 'novo', a: 'Compras', t: '«Juntar com outro…» nos Artigos da casa: dois artigos que são o mesmo escrito de duas maneiras — «Bananas da Madeira» e «Banana · 1 kg» — passam a ser um. As compras, os preços e as faturas de um contam no outro, e desfaz-se com «Desligar» na ficha do produto' },
  { v: '1.35.0', d: '22/12/2026', k: 'novo', a: 'Compras', t: 'A fatura conhece a lista: ao confirmar o PDF de uma fatura, cada produto novo vem proposto como o artigo da lista ou da casa com o mesmo nome — «LEITE MEIO GORDO 1L» passa a «Leite meio-gordo» —, num campo «É o artigo da casa» que também aceita «Artigo novo» e «Não é produto»' },
  { v: '1.35.0', d: '22/12/2026', k: 'novo', a: 'Compras', t: '«Da lista desta ida»: a fatura mostra os artigos da lista que vieram nela, marcados para sair, e o botão diz «Registar X € e tirar N da lista». Desmarca-se o que veio mas ainda falta; os habituais ficam sempre para a ida seguinte' },
  { v: '1.34.1', d: '22/12/2026', k: 'corrigido', a: 'A App', t: 'As grafias de antes do Acordo Ortográfico passaram às de agora: «Extrato» em vez de «Extracto» no Dinheiro, «Esta ação» no Perfil, e «atualizada» no aviso de uma ficha de saúde' },
  { v: '1.34.1', d: '22/12/2026', k: 'corrigido', a: 'Dinheiro', t: 'No computador, o botão «Registar» de uma fatura lida ocupa a largura do fundo da folha, em vez de ficar pequeno e encostado à esquerda' },
  { v: '1.34.1', d: '22/12/2026', k: 'corrigido', a: 'Dinheiro', t: 'Ao ler uma fatura, o campo do nome da loja diz «Ex: Continente», e a explicação passa para baixo dele — no telemóvel cortava-se a meio' },
  { v: '1.34.0', d: '22/12/2026', k: 'novo', a: 'Compras', t: 'A lista que sugere: um campo «Pôr na lista» no topo das Compras procura nos artigos que a casa já comprou — escrever «det» mostra «Detergente da roupa», com o corredor, a última compra e o preço — e só oferece «Criar» quando o nome não existe. No computador, a caixa de acrescentar faz o mesmo. Só os adultos' },
  { v: '1.34.0', d: '22/12/2026', k: 'novo', a: 'Compras', t: '«Está na altura»: cada artigo tem um ritmo — cada ida, semanal, quinzenal, mensal ou só quando pedir — e os que passaram esse tempo desde a última compra aparecem por cima da lista, com «Pôr», «Ainda há» (conta como verificado hoje) e «Pôr todos». No computador, na coluna da direita' },
  { v: '1.34.0', d: '22/12/2026', k: 'novo', a: 'Compras', t: '«Artigos da casa»: todos os que a casa já comprou, por corredor, com o ritmo de cada um, que se muda tocando no nome' },
  { v: '1.34.0', d: '22/12/2026', k: 'alterado', a: 'Compras', t: 'Na folha de um artigo, o interruptor «Artigo habitual» passou a «De quanto em quanto tempo»: o habitual é «Cada ida», e há mais três ritmos entre ele e «Só quando pedir»' },
  { v: '1.34.0', d: '22/12/2026', k: 'corrigido', a: 'Compras', t: 'Vários artigos acrescentados de uma vez — ao repetir uma ida antiga — já não ficam com o mesmo identificador: marcar um deixava os outros marcados também' },
  { v: '1.33.8', d: '22/12/2026', k: 'corrigido', a: 'Compras', t: 'Ao fechar a conta das compras, o que não se comprou já não se perde: o que ficou por apanhar e o que estava sem stock passam para a próxima ida, junto com os habituais, outra vez por apanhar. Antes desaparecia tudo o que não era habitual, e com o servidor a lista nova nascia vazia — sem os habituais também' },
  { v: '1.33.7', d: '22/12/2026', k: 'corrigido', a: 'A App', t: 'Termos do português do Brasil trocados pelos de cá: «Soltar» passa a «Desligar» nos Produtos e Preços, «Role dentro da moldura» passa a «Deslize», «os pontos viram semanada» passa a «convertem-se em semanada», «segure firme» passa a «não mexa», «não tem como o abrir» passa a «não consegue abri-lo», e o ícone de corredor «Laticínios» passa a «Lácteos»' },
  { v: '1.33.6', d: '22/12/2026', k: 'corrigido', a: 'Compras', t: 'O nome da loja deixou de levar «no» ou «o» à frente: «Mais barato em Mercearia da Praça», e não «no Mercearia da Praça». Vale para o aviso da fatura, os Produtos e Preços, a comparação da lista e o modo compras' },
  { v: '1.33.6', d: '22/12/2026', k: 'corrigido', a: 'Dinheiro', t: 'Ao ler uma fatura em PDF, o nome proposto para um produto novo já vem com acentos: «PAO DE FORMA» passa a «Pão de forma». Os acentos vêm das palavras que a casa já escreveu na lista de compras e nos produtos, e de palavras comuns de mercearia. Uma palavra desconhecida fica como vem na fatura' },
  { v: '1.33.5', d: '22/12/2026', k: 'alterado', a: 'A App', t: 'No computador, o logotipo no topo do menu lateral tem os cantos menos redondos, na mesma proporção do ícone da app no telemóvel. Quase parecia um círculo' },
  { v: '1.33.4', d: '22/12/2026', k: 'alterado', a: 'Equipamentos', t: 'No computador, o fundo da ficha de um equipamento tem os três botões numa fila e do mesmo tamanho: «Agendar manutenção», «Exportar fatura» e «Guardar alterações». O «Guardar» era pequeno e encostado à esquerda, por cima de dois botões a meias. No telemóvel fica como estava' },
  { v: '1.33.3', d: '22/12/2026', k: 'corrigido', a: 'A App', t: 'Um campo de data tem a mesma altura que os outros campos: tinha 46 em vez de 44, e ao lado do Preço, na ficha do equipamento, o «Comprado a» ficava 2 px mais abaixo' },
  { v: '1.33.2', d: '22/12/2026', k: 'corrigido', a: 'Equipamentos', t: 'Na ficha de um equipamento, o «Contacto» aparecia escrito duas vezes, um por cima do outro, e o «Ligar» ficava mais alto do que a caixa ao lado. Fica um rótulo só, e o botão ao nível da caixa. O mesmo na consulta da Saúde' },
  { v: '1.33.2', d: '22/12/2026', k: 'corrigido', a: 'Compras', t: 'No ícone de um corredor, o da caixa chama-se «Genérico» — «Por escolher» não cabia na grelha e lia-se «Por escol…»' },
  { v: '1.33.2', d: '22/12/2026', k: 'corrigido', a: 'A App', t: 'Uma data escrita à mão fora do que o campo aceita já não passa: uma compra no futuro diz «Essa data ainda não chegou.» e não se grava. Até aqui o limite só valia ao escolher no calendário' },
  { v: '1.33.2', d: '22/12/2026', k: 'corrigido', a: 'Agenda', t: 'O ano letivo escrito pela casa confere a ordem: o início das aulas, o Natal (em dezembro), o Carnaval, a Páscoa e o último dia de aulas, por esta ordem. Aceitava as férias do Natal em março' },
  { v: '1.33.2', d: '22/12/2026', k: 'corrigido', a: 'Perfil', t: 'Na folha «O Meu PIN» da criança, um PIN novo igual ao atual diz «O PIN novo é igual ao atual.» em vez de dizer que mudou' },
  { v: '1.33.1', d: '21/12/2026', k: 'corrigido', a: 'Entrada', t: 'O PIN de uma criança tem 6 dígitos, e é isso que a entrada e a folha «O Meu PIN» passam a dizer — diziam 4, e a Gestão da Casa e o servidor pediam 6. Quem ainda tem um PIN antigo de 4 continua a entrar com ele' },
  { v: '1.33.1', d: '21/12/2026', k: 'corrigido', a: 'Dinheiro', t: 'A linha «Extracto de …» abre sempre: num mês sem movimentos não fazia nada, e agora a folha diz porque está vazia' },
  { v: '1.33.1', d: '21/12/2026', k: 'corrigido', a: 'Tarefas', t: 'Na app da criança, «Terminar sessão» pede confirmação, como nos adultos — um toque no canto deixava-a à porta, a precisar do PIN' },
  { v: '1.33.0', d: '21/12/2026', k: 'novo', a: 'Agenda', t: 'Um evento pode ser um teste da escola: «É um teste», de que criança e a disciplina, e o título escreve-se sozinho. O Início avisa uma semana antes, e a criança vê os seus nas Tarefas, duas semanas antes' },
  { v: '1.33.0', d: '21/12/2026', k: 'novo', a: 'Tarefas', t: 'A semana de cada criança revê-se de uma vez: as tarefas marcadas por confirmar dos últimos sete dias, o que ficou por fazer, e «Confirmar» para todas. Ao domingo, ou quando sobra uma de um dia que já passou, aparece no Início no lugar das «por confirmar»' },
  { v: '1.33.0', d: '21/12/2026', k: 'novo', a: 'Compras', t: '«Produtos e preços», por baixo da lista: os produtos das faturas por corredor, com o último preço e onde é mais barato. Cada um abre o gráfico do que a casa pagou, uma linha por loja (cor e traço), a tabela por loja, o corredor e as escritas das faturas, com «Desligar» para uma mal ligada' },
  { v: '1.33.0', d: '21/12/2026', k: 'novo', a: 'Agenda', t: 'Os aniversários: uma camada nova da Agenda, todos os anos, com a idade quando se escreve o ano. Quem é escolhido recebe o aviso os dias antes que se escolheram, com «Prenda na lista» (em «Só os adultos») e «Já tratado». As crianças também podem ser avisadas, e veem os da casa toda. «Escola e feriados» passa a «Camadas da Agenda»' },
  { v: '1.33.0', d: '21/12/2026', k: 'novo', a: 'Gestão da Casa', t: 'Os contactos úteis, numa aba nova «Contactos»: por grupos (Saúde, Escola, Casa, Família), com o telefone a um toque. Um equipamento e uma consulta podem ter o seu contacto, com «Ligar» na ficha. Só os adultos os veem' },
  { v: '1.32.0', d: '21/12/2026', k: 'novo', a: 'Dinheiro', t: 'O PDF de uma fatura de supermercado traz agora os produtos e os preços. Em «Confirmar a Fatura» ficam em três montes: Novos (o nome corrige-se e o corredor escolhe-se — a app não o adivinha), Reconhecidos (com a diferença para a última vez nessa loja) e Ignorados (o saco, fechado). A casa aprende a escrita de cada loja, e a fatura seguinte já se reconhece. Por baixo do total, a soma das linhas lidas diz se bate' },
  { v: '1.32.0', d: '21/12/2026', k: 'novo', a: 'Dinheiro', t: 'Quando outra loja vendeu o mesmo produto mais barato — pelo que a casa lá pagou —, a fatura avisa: «Mais barato no Lidl: 0,99 €» em cada linha e, no cimo, quantos produtos e quanto se poupava. Ao peso compara-se o quilo, e ao pacote a unidade' },
  { v: '1.32.0', d: '21/12/2026', k: 'alterado', a: 'Compras', t: 'O histórico de preços e os produtos da casa passam a viver no servidor e são os mesmos nos dois telemóveis — antes cada um tinha os seus. Um artigo novo na lista com o nome de um produto já arrumado vem com o corredor dele' },
  { v: '1.32.0', d: '21/12/2026', k: 'alterado', a: 'Dinheiro', t: 'O Continente e o Lidl reconhecem-se pelo NIF logo na primeira fatura. O Intermarché aprende-se na primeira de cada loja, porque cada uma tem o seu NIF' },
  { v: '1.31.1', d: '21/12/2026', k: 'corrigido', a: 'A App', t: 'No computador, o cartão da Saúde do Painel mostra a medicação a acabar na lista e na linha do tempo, e a frase fala do que é mais urgente — uma caixa que acaba amanhã já não fica atrás de uma receita que expira daqui a três semanas. A caixa que acaba em dois dias ou menos põe o cartão a vermelho' },
  { v: '1.31.1', d: '21/12/2026', k: 'corrigido', a: 'A App', t: 'No computador, na linha do tempo do Painel, a etiqueta de uma marca de hoje ou de daqui a um mês saía do cartão — por cima do menu, à esquerda. Perto das pontas encosta-se agora para dentro' },
  // O que faltava das propostas do mercado (design/o-que-o-mercado-faz-dezembro.dc.html).
  { v: '1.31.0', d: '21/12/2026', k: 'novo', a: 'Dinheiro', t: '«Ler fatura» lê também o PDF que a loja envia por correio: escolhe-se (ou larga-se, no computador) e o código QR procura-se na primeira, na última e na segunda página. O PDF lê-se no próprio aparelho e não sai dele' },
  { v: '1.31.0', d: '21/12/2026', k: 'novo', a: 'Início', t: 'Quando a caixa de um medicamento acaba antes da receita, o «Precisa de Si» avisa três dias antes — «Medicação a acabar», com o nome e o dia —, e continua a avisar depois de acabar enquanto a receita corre. Só o vê quem vê a ficha' },
  { v: '1.31.0', d: '21/12/2026', k: 'alterado', a: 'Tarefas', t: '«Alternar entre as crianças» passa mesmo a alternar por semana: a tarefa muda de criança à segunda-feira, à volta da lista, e a frase diz quem a tem esta semana e quem a terá na próxima. A rotação passa a ser da tarefa e a viver no servidor — antes ficava só no telemóvel de quem a ligou, e passava a tarefa à criança seguinte de uma vez' },
  { v: '1.31.0', d: '21/12/2026', k: 'alterado', a: 'Agenda', t: 'O feriado municipal dos 308 concelhos — eram trinta. Os que as fontes não deixam assentar dizem «por confirmar» ao lado do nome. Castelo Branco passa à terça-feira de Nossa Senhora de Mércoles' },
  { v: '1.31.0', d: '21/12/2026', k: 'corrigido', a: 'Agenda', t: 'As datas da escola de 2026/27 confirmadas no Diário da República: as férias do Natal acabam a 31/12, como diz o despacho (o regresso continua a 04/01)' },
  { v: '1.30.1', d: '21/12/2026', k: 'corrigido', a: 'Agenda', t: 'No telemóvel, o formulário do ano letivo tinha um espaço vazio por baixo do «Início das aulas»' },
  { v: '1.30.0', d: '21/12/2026', k: 'novo', a: 'Agenda', t: 'O calendário escolar escreve-se na própria app: em «escola e feriados», um adulto acrescenta o ano letivo seguinte com as datas do despacho — o início das aulas, as férias do Natal, do Carnaval e da Páscoa, o último dia de aulas de cada criança e os dias sem aulas da escola (pontes, formações). Vale para toda a casa, e o regresso às aulas calcula-se. O ano que veio com a app também se pode corrigir' },
  { v: '1.30.0', d: '21/12/2026', k: 'novo', a: 'Início', t: 'A partir de 1 de julho, se o ano letivo seguinte ainda não tiver datas, o Início lembra-o aos adultos; tocar no aviso abre o formulário desse ano. O aviso desaparece quando o ano fica escrito' },
  { v: '1.29.0', d: '21/12/2026', k: 'novo', a: 'Dinheiro', t: '«Ler fatura», ao lado de «registar despesa»: a câmara procura o código QR da fatura e a despesa sai preenchida — o total, o IVA, a data, o NIF da loja e de quem a pediu. O código não traz o nome da loja: escreve-se uma vez e a casa lembra-o, com o envelope, para a próxima. No computador larga-se a fotografia da fatura. A fatura não sai do aparelho para ser lida, e uma fatura já registada não entra duas vezes' },
  { v: '1.29.0', d: '21/12/2026', k: 'novo', a: 'Dinheiro', t: 'O IRS do ano, por baixo do extrato: as faturas com o NIF de cada pessoa, por categoria, e as que não têm NIF de ninguém à parte (não contam). Cada fatura tem uma caixa para marcar que já se confirmou no e-Fatura — a app não fala com as Finanças, a marca é de quem lá foi ver. No computador, uma tabela com as categorias e as pessoas. O NIF de cada pessoa guarda-se aí, e só os adultos o veem' },
  { v: '1.29.0', d: '21/12/2026', k: 'novo', a: 'Início', t: 'De 1 a 25 de fevereiro, o Início conta os dias até ao fim do prazo para confirmar as faturas no e-Fatura, e lembra as receitas da farmácia até dia 15' },
  { v: '1.29.0', d: '21/12/2026', k: 'novo', a: 'Agenda', t: 'Os feriados nacionais, o feriado do concelho e as férias da escola aparecem na Agenda como dias inteiros, no telemóvel e no computador. Cada um liga e desliga os seus em «escola e feriados». As datas da escola de 2026/27 ainda se estão a confirmar no Diário da República' },
  // ── 1.24.0 ──────────────────────────────────────────────────────────────
  // Anexos com PDF e o texto lido (design/anexos-pdf-e-ocr.dc.html).
  { v: '1.28.0', d: '15/12/2026', k: 'novo', a: 'A App', t: '«Digitalizar», ao lado do «Fotografar», no anexo de saúde, na fatura de um equipamento e no documento de um contrato. A câmara procura a folha e tira a fotografia sozinha quando ela fica parada; os cantos acertam-se com o dedo; e a página sai direita, sem a mesa e sem a sombra, em «Documento» (preto no branco, o que se lê melhor) ou em «Cor». Várias páginas juntam-se num só PDF. Tudo é feito no telemóvel — a fotografia não sai de lá antes de ser um PDF. Uma folha muito dobrada continua curva: alise-a na mesa primeiro' },
  { v: '1.27.3', d: '15/12/2026', k: 'corrigido', a: 'Saúde', t: 'O texto de um documento fotografado ao contrário saía em palavras de pernas para o ar. O servidor da casa passa a detetar a orientação da folha antes de a ler. Um documento lido antes disto lê-se outra vez com «Apagar o texto lido» e «Ler o texto agora»' },
  { v: '1.27.2', d: '15/12/2026', k: 'corrigido', a: 'A App', t: 'No iPhone, tocar num campo de texto já não amplia a página. O Safari ampliava sozinho e não voltava a encolher, e o ecrã ficava cortado à direita, com o rodapé a meio. Continua a dar para ampliar com dois dedos' },
  { v: '1.27.1', d: '15/12/2026', k: 'corrigido', a: 'A App', t: 'A pré-visualização de um PDF enche a caixa toda no telemóvel. O papel encolhia para um terço da caixa, com o resto vazio, e o texto lido e o carimbo só se viam numa faixa estreita que era preciso percorrer. Vale para todos os PDF da app: as fichas de saúde e de emergência, a fatura, o extrato do mês e o PDF com texto' },
  { v: '1.27.0', d: '14/12/2026', k: 'alterado', a: 'Saúde', t: 'O «PDF com texto» tem a cara da ficha médica: a faixa do esquema com o logótipo, a marca de água, o carimbo de quem imprime — e duas secções, o documento (a fotografia já direita) e o texto lido, em letra que se lê e o Ctrl+F encontra. Abre na pré-visualização, como a ficha, antes de sair. Um original em PDF leva o texto, e o original descarrega-se ao lado. O mesmo na fatura de um equipamento e no documento de um contrato' },
  { v: '1.26.0', d: '14/12/2026', k: 'novo', a: 'Saúde', t: '«Descarregar o PDF com texto»: lido o texto de uma fotografia ou de um PDF digitalizado, o servidor da casa guarda também o documento com o texto escondido por baixo. À vista é o original (a fotografia já direita); no computador, o Ctrl+F encontra as palavras e dá para copiar. Um PDF que já tinha texto descarrega-se tal como está. O mesmo na fatura de um equipamento e no documento de um contrato' },
  { v: '1.25.0', d: '14/12/2026', k: 'novo', a: 'Saúde', t: 'Um anexo de uma consulta altera-se e apaga-se, como as notas: o lápis abre a folha com o tipo, o nome e o documento — que se troca ou se tira — e o caixote apaga-o. Quem só lê a ficha não tem nem um nem outro' },
  { v: '1.25.0', d: '14/12/2026', k: 'alterado', a: 'Saúde', t: 'Apagar uma nota ou um anexo pergunta primeiro, e diz o que vai com ele — a fotografia ou o PDF, e o texto lido. Antes, o caixote de uma nota apagava ao primeiro toque' },
  { v: '1.24.1', d: '14/12/2026', k: 'corrigido', a: 'Saúde', t: 'O texto de uma fotografia tirada com o telemóvel saía em letras sem sentido: o servidor lia a imagem deitada, como o sensor a grava, e não direita, como o telemóvel a mostra. Passa a endireitá-la antes de ler. Um documento já lido assim lê-se outra vez com «Apagar o texto lido» e «Ler o texto agora»' },
  { v: '1.24.0', d: '14/12/2026', k: 'novo', a: 'Saúde', t: 'Anexar um exame tem três caminhos: fotografar na hora, escolher da galeria ou escolher um PDF. E um anexo abre-se com um toque — a fotografia em grande, ou o PDF — onde antes só se via o nome' },
  { v: '1.24.0', d: '14/12/2026', k: 'novo', a: 'Saúde', t: '«Ler o texto do documento»: um interruptor, desligado por omissão, em cada anexo. Ligado, o servidor da casa lê o texto do exame — de um PDF diretamente, de uma fotografia com reconhecimento de texto — e ele aparece por baixo do documento, com a pastilha «texto lido». O documento não sai de casa, e quem não vê o exame não vê o texto. Pode ter erros em tabelas e letra à mão; o original é o que conta' },
  { v: '1.24.0', d: '14/12/2026', k: 'novo', a: 'Equipamentos', t: 'A fatura de um equipamento e o documento de um contrato podem ser um PDF, e as fotografias tiram-se na hora ou escolhem-se da galeria — antes só da galeria. Cada um tem o mesmo «Ler o texto do documento». Uma fatura em PDF abre-se tal como está' },
  { v: '1.24.0', d: '14/12/2026', k: 'novo', a: 'Início', t: 'A pesquisa da casa encontra também o que está escrito DENTRO dos documentos cujo texto foi lido — a ferritina numas análises, o número de uma fatura — e diz a linha onde está' },
  // ── 1.23.2 ──────────────────────────────────────────────────────────────
  { v: '1.23.2', d: '11/12/2026', k: 'corrigido', a: 'Tarefas', t: 'A frase de «Quem Vê» dizia «Veem-na si»; passa a dizer «Só a vê quem a criou», ou «Veem-na quem a criou, o Tomás e a Mia»' },
  // ── 1.23.1 ──────────────────────────────────────────────────────────────
  { v: '1.23.1', d: '11/12/2026', k: 'alterado', a: 'Tarefas', t: 'Primeiro escolhe-se quem vê a tarefa, e só depois quem a faz — entre as pessoas que a veem. Em «Escolher», as pessoas escolhem-se com as mesmas bolas do «Quem Faz»; quem a criou está sempre escolhido' },
  // ── 1.23.0 ──────────────────────────────────────────────────────────────
  { v: '1.23.0', d: '10/12/2026', k: 'novo', a: 'Tarefas', t: 'Uma tarefa tem passos, que se marcam um a um, e notas para escrever o que quiser; a linha da lista mostra «2/5» e o ícone da nota' },
  { v: '1.23.0', d: '10/12/2026', k: 'novo', a: 'Tarefas', t: '«Quem vê» passa a ter três escolhas — Só eu, A casa e Escolher. Em «Escolher» diz-se quem a vê, pessoa a pessoa; quem fica de fora não a recebe, nem o registo de quando foi feita' },
  // ── 1.22.1 ──────────────────────────────────────────────────────────────
  { v: '1.22.1', d: '10/12/2026', k: 'alterado', a: 'Tarefas', t: 'Na versão desktop, a caixa de marcar de cada tarefa tem a cor do seu grupo — vermelha nas urgentes, âmbar nas normais, cinzenta nas sem pressa —, a mesma do título do grupo' },
  // ── 1.22.0 ──────────────────────────────────────────────────────────────
  { v: '1.22.0', d: '10/12/2026', k: 'alterado', a: 'A App', t: 'Na versão desktop, o Painel passa a mostrar a casa toda: um círculo por área (dinheiro, tarefas, saúde, compras, agenda, equipamentos e cofres) na cor do seu estado — urgente, atenção ou tudo bem — e por cima, à largura toda, o pormenor de uma área de cada vez. As setas, as teclas ← → ou um toque no círculo mudam de área; abre na mais urgente' },
  // ── 1.21.0 ──────────────────────────────────────────────────────────────
  { v: '1.21.0', d: '10/12/2026', k: 'novo', a: 'Dinheiro', t: 'Na versão desktop, uma página nova «Painel», entre o Início e o Dinheiro: o que ainda há para gastar em grande, o ritmo do gasto dia a dia contra o ritmo do orçamento, os envelopes com o total, e ao lado as metas, as contas entre nós e o que é de hoje' },
  // ── 1.20.8 ──────────────────────────────────────────────────────────────
  { v: '1.20.8', d: '10/12/2026', k: 'alterado', a: 'A App', t: 'Na versão desktop, os botões ficam mais pequenos: 36 px à vista em vez de 44, com a mesma área de clique, e à largura do texto em vez de esticarem — o «Repor Demonstração» e o «Começar de Zero» encostam-se à direita' },
  { v: '1.20.8', d: '10/12/2026', k: 'alterado', a: 'Perfil', t: 'Na versão desktop, as horas dos avisos das tarefas passam a uma régua junta em vez de seis caixas soltas' },
  // ── 1.20.7 ──────────────────────────────────────────────────────────────
  { v: '1.20.7', d: '10/12/2026', k: 'corrigido', a: 'Perfil', t: 'Na versão desktop, o Perfil ocupa a largura toda, como as outras páginas — estava limitado a 720 px e encostado à esquerda' },
  // ── 1.20.6 ──────────────────────────────────────────────────────────────
  { v: '1.20.6', d: '10/12/2026', k: 'alterado', a: 'Perfil', t: 'Na versão desktop, o Perfil numa só coluna, pela ordem em que se usa: o email e o papel com «Terminar sessão» ao lado, a aparência, os avisos, a casa e a app, e no fim o apagar dados numa caixa com a borda vermelha, com os dois botões lado a lado' },
  // ── 1.20.5 ──────────────────────────────────────────────────────────────
  { v: '1.20.5', d: '10/12/2026', k: 'novo', a: 'A App', t: 'Na versão desktop, o logotipo da app como marca de água, transparente, ao centro da área de conteúdo — como no telemóvel' },
  // ── 1.20.4 ──────────────────────────────────────────────────────────────
  { v: '1.20.4', d: '09/12/2026', k: 'corrigido', a: 'Saúde', t: 'Quando todas as consultas estavam no arquivo, o arquivo também desaparecia do ecrã — uma consulta passada sozinha ao arquivo deixava de se ver. Não se perdia nada; agora vê-se em «Arquivadas»' },
  // ── 1.20.3 ──────────────────────────────────────────────────────────────
  { v: '1.20.3', d: '09/12/2026', k: 'novo', a: 'Saúde', t: 'Uma consulta passa ao arquivo sozinha 24 h depois da hora marcada. No arquivo continua a ver-se e a alterar-se — dia, notas, decisão, anexos — e «Desarquivar» volta a pô-la em cima, de onde já não sai sozinha' },
  // ── 1.20.2 ──────────────────────────────────────────────────────────────
  { v: '1.20.2', d: '09/12/2026', k: 'novo', a: 'A App', t: 'Na versão desktop, o logotipo da app no topo do menu lateral, ao lado do nome' },
  { v: '1.20.2', d: '09/12/2026', k: 'alterado', a: 'Dinheiro', t: 'Na versão desktop, fechar e abrir o mês passam a um só botão no cabeçalho, que muda com o estado do mês: «Fechar Novembro» com o mês aberto, «Abrir Dezembro» depois de fechado. A coluna da direita é uma lista só com o nome do mês: contas entre nós, extrato, metas e equipamentos, com o valor à direita' },
  { v: '1.20.2', d: '09/12/2026', k: 'corrigido', a: 'Dinheiro', t: 'Sem servidor, um mês fechado continuava a contar como aberto, e o «Fechar» não se desativava' },
  // ── 1.20.1 ──────────────────────────────────────────────────────────────
  { v: '1.20.1', d: '09/12/2026', k: 'corrigido', a: 'Perfil', t: 'Com o servidor da casa ligado, o Perfil diz «Sincronizado com o servidor da casa» — dizia que os dados não saíam do aparelho, e não era verdade' },
  { v: '1.20.1', d: '09/12/2026', k: 'corrigido', a: 'Início', t: 'Na versão desktop, o Início sem tarefas para hoje e sem nada à espera já não fica com a coluna da esquerda em branco: diz «Nada à sua espera hoje.» e leva às Tarefas e à Agenda' },
  { v: '1.20.1', d: '09/12/2026', k: 'alterado', a: 'A App', t: 'Na versão desktop, o Perfil no mesmo desenho calmo: sem cartões, a aparência e os avisos na coluna de leitura (com o rótulo de cada escolha à esquerda), e a casa, a app, a sessão e o apagar dados na coluna à direita' },
  // ── 1.20.0 ────────────────────────────────────────────────
  { v: '1.20.0', d: '09/12/2026', k: 'alterado', a: 'A App', t: 'Na versão desktop, um desenho mais calmo: sem cartões nem painéis vazios, cada ecrã é uma lista com títulos finos, e o que é de consulta (as contas entre os dois, as metas, a ida às compras, os calendários) vai para uma coluna à direita. Uma secção sem nada não aparece' },
  { v: '1.20.0', d: '09/12/2026', k: 'novo', a: 'A App', t: 'Na versão desktop, o menu lateral mostra quanto há por fazer em cada área e, em «Quem», as pessoas com tarefas por fazer: escolher uma mostra só as tarefas e a agenda dela' },
  { v: '1.20.0', d: '09/12/2026', k: 'alterado', a: 'Tarefas', t: 'Na versão desktop, as tarefas agrupam-se em Urgentes, Normais e Sem Pressa, com o título na cor da urgência, numa só lista sem páginas; o Arquivo é uma linha no fim' },
  { v: '1.20.0', d: '09/12/2026', k: 'alterado', a: 'Dinheiro', t: 'Na versão desktop, os envelopes são linhas com uma barra e um traço onde deviam estar hoje, se o mês se gastasse por igual; e as contas fixas mostram só as que faltam pagar' },
  { v: '1.20.0', d: '09/12/2026', k: 'novo', a: 'Compras', t: 'Na versão desktop, uma caixa para acrescentar artigos sem abrir a folha: escreve-se o nome e, se quiser, o corredor no fim («iogurtes lacticínios»), e carrega-se em Enter' },
  { v: '1.20.0', d: '09/12/2026', k: 'corrigido', a: 'Compras', t: 'Na versão desktop, deixaram de aparecer no fundo da lista dois botões repetidos, «acrescentar artigo» e «iniciar compras na loja»' },
  { v: '1.20.0', d: '09/12/2026', k: 'alterado', a: 'Agenda', t: 'Na versão desktop, a semana mostra só os dias com alguma coisa, com uma linha a dizer os que estão livres, e a cor de quem vai em cada evento' },
  // ── 1.19.5 ────────────────────────────────────────────────
  { v: '1.19.5', d: '09/12/2026', k: 'alterado', a: 'A App', t: 'Na versão desktop, o Perfil e ajustes é uma página em duas colunas — a casa, a app e a sessão à esquerda; a aparência e os avisos à direita —, com uma linha «Terminar sessão». No telemóvel continua a ser a folha de sempre' },
  { v: '1.19.5', d: '09/12/2026', k: 'alterado', a: 'A App', t: 'Na versão desktop, a Documentação usa a largura toda: as três abas num menu à esquerda, as Novidades numa linha do tempo com a versão e a data ao lado das alterações, e o «Como funciona» em duas colunas' },
  // ── 1.19.4 ────────────────────────────────────────────────
  { v: '1.19.4', d: '09/12/2026', k: 'alterado', a: 'A App', t: 'Na versão desktop, o Perfil e todas as folhas (uma tarefa nova, uma despesa, um evento…) abrem num diálogo ao centro da janela, até 640 px, com o resto escurecido — e não na coluna estreita do telemóvel, colada ao fundo' },
  // ── 1.19.3 ────────────────────────────────────────────────
  { v: '1.19.3', d: '09/12/2026', k: 'corrigido', a: 'A App', t: 'Na versão desktop, os cartões de uma mesma linha têm a mesma altura, com os botões alinhados em baixo; e dois botões que não cabem lado a lado (como «Fechar Dezembro» e «Abrir Janeiro») passam para a linha de baixo em vez de saírem do cartão' },
  // ── 1.19.2 ────────────────────────────────────────────────
  { v: '1.19.2', d: '09/12/2026', k: 'alterado', a: 'A App', t: 'Na versão desktop, o caminho no topo de todos os ecrãs, das vistas e das folhas — por exemplo «Início › Tarefas › Nova Tarefa» ou «Início › Tarefas › Saúde da Família › A minha ficha» —, e cada passo leva lá de uma vez. Substitui a seta de voltar; e o menu lateral continua a marcar o separador de onde se veio' },
  // ── 1.19.1 ────────────────────────────────────────────────
  { v: '1.19.1', d: '09/12/2026', k: 'corrigido', a: 'A App', t: 'Na versão desktop, o botão «voltar» do navegador volta ao ecrã anterior da app (e o «avançar» repete), em vez de sair da página' },
  { v: '1.19.1', d: '09/12/2026', k: 'corrigido', a: 'Tarefas', t: 'Na versão desktop, o número de cada tarefa leva a cor da urgência, como no telemóvel: cheio a vermelho nas urgentes, tracejado nas normais, só o contorno nas sem pressa' },
  // ── 1.19.0 ────────────────────────────────────────────────
  { v: '1.19.0', d: '08/12/2026', k: 'novo', a: 'A App', t: 'A versão desktop: num navegador com 1200 px ou mais, um menu lateral fixo, o conteúdo até 1120 px ao centro, sem a fotografia à volta, e o Início, o Dinheiro, as Tarefas, as Compras e a Agenda em painéis largos. Os números e as ações são os do telemóvel — cada botão abre a mesma folha. No telemóvel e no tablet nada mudou' },
  // ── 1.18.0 ────────────────────────────────────────────────
  { v: '1.18.0', d: '08/12/2026', k: 'novo', a: 'Equipamentos', t: 'Cada fotografia do equipamento tem um nome — «N.º de série», «Manual», «Etiqueta» —, numa barra translúcida por baixo dela, com o lápis para o mudar e a câmara para substituir a fotografia. A chapa chama-se «N.º de série» até lhe darem outro. O lixo saiu das casas da galeria: tira-se na fotografia aberta em grande' },
  // ── 1.17.6 ────────────────────────────────────────────────
  { v: '1.17.6', d: '08/12/2026', k: 'alterado', a: 'Equipamentos', t: 'O fundo do caixote do lixo sobre a fotografia aberta em grande passa a translúcido: a fotografia vê-se por trás' },
  // ── 1.17.5 ────────────────────────────────────────────────
  { v: '1.17.5', d: '06/12/2026', k: 'alterado', a: 'Equipamentos', t: 'A linha da fatura deixa de ter o caixote do lixo — a fatura tira-se com o lixo da fotografia aberta em grande' },
  // ── 1.17.4 ────────────────────────────────────────────────
  { v: '1.17.4', d: '06/12/2026', k: 'alterado', a: 'Equipamentos', t: 'A fotografia aberta em grande tem o caixote do lixo no canto — em todas, a fatura e a chapa incluídas. O botão «Tirar esta fotografia» por baixo saiu' },
  // ── 1.17.3 ────────────────────────────────────────────────
  { v: '1.17.3', d: '06/12/2026', k: 'novo', a: 'Equipamentos', t: 'Cada fotografia tem o seu caixote do lixo — a fatura ao lado de «Substituir», as da galeria por baixo de cada uma. Tirar pede confirmação, e a fotografia sai em todos os aparelhos. A fatura e a chapa só se podiam substituir' },
  // ── 1.17.2 ────────────────────────────────────────────────
  { v: '1.17.2', d: '06/12/2026', k: 'alterado', a: 'Equipamentos', t: 'As fotografias ficam em duas linhas: a fatura, e o equipamento. A do equipamento junta a chapa do n.º de série e as outras, empilhadas, e abre uma galeria onde se veem, se acrescentam e se tiram — sai a secção «Mais fotografias», e a fotografia do aparelho deixa de ter dois sítios' },
  // ── 1.17.1 ────────────────────────────────────────────────
  { v: '1.17.1', d: '06/12/2026', k: 'corrigido', a: 'A App', t: 'Um campo de data a meia largura — o «Comprado a» da ficha de um equipamento — escondia o botão do calendário: a caixa do texto não encolhia e empurrava-o para fora. O mesmo foi corrigido em todas as caixas de texto que partilham a linha com outra coisa' },
  // ── 1.17.0 ────────────────────────────────────────────────
  { v: '1.17.0', d: '06/12/2026', k: 'novo', a: 'Gestão da Casa', t: 'As categorias de equipamento gerem-se na Gestão da Casa, na aba «Listas» (que era «Lojas»): acrescentar, renomear — os equipamentos vão com o nome novo — e apagar uma categoria sem equipamentos. Não havia sítio nenhum para as gerir' },
  // ── 1.16.1 ────────────────────────────────────────────────
  { v: '1.16.1', d: '06/12/2026', k: 'alterado', a: 'Equipamentos', t: 'As fotografias a mais de um equipamento passam de doze a seis' },
  // ── 1.16.0 ────────────────────────────────────────────────
  { v: '1.16.0', d: '06/12/2026', k: 'novo', a: 'Equipamentos', t: 'Até doze fotografias mais em cada equipamento (seis desde a 1.16.1), além da fatura e da chapa do n.º de série — o aparelho por todos os lados, a etiqueta, o manual. Escolhem-se várias de uma vez, e tiram-se uma a uma' },
  { v: '1.16.0', d: '06/12/2026', k: 'novo', a: 'Equipamentos', t: 'Tocar na miniatura de uma fotografia abre-a em grande. O «Adicionar» e o «Substituir» passaram a ser um toque à parte, à direita' },
  // ── 1.15.0 ────────────────────────────────────────────────
  { v: '1.15.0', d: '04/12/2026', k: 'novo', a: 'Perfil', t: 'O visual novo, experimental, ligado no Perfil, em toda a app: o cabeçalho claro com o título grande, o rodapé em pílula com o «+» da ação do ecrã, cartões, linhas, botões e folhas de cantos largos, a agenda como um fio de bolhas, os envelopes em mosaico com o que resta, e o Início a abrir com o «Agora» — o evento a decorrer ou o próximo de hoje — e o que pode gastar hoje para chegar ao fim do mês' },
  // ── 1.14.0 ────────────────────────────────────────────────
  // De 30/11 a 02/12/2026, a primeira ronda com a casa na VPS. Escrita de uma vez
  // a 02/12, porque a documentação tinha ficado parada na 1.13.0 — desde então,
  // cada mudança traz a sua linha no mesmo commit.
  { v: '1.14.0', d: '30/11/2026', k: 'corrigido', a: 'Compras', t: 'A lista de compras não guardava artigos: sem uma ida às compras aberta, o artigo ficava só no telemóvel e desaparecia na leitura seguinte. Acrescentar um artigo passou a abrir a ida' },
  { v: '1.14.0', d: '30/11/2026', k: 'novo', a: 'Compras', t: 'O corredor «-»: é o que vem escolhido num artigo novo, e é onde ficam os artigos sem corredor. Guardavam-se sem corredor e não apareciam em lado nenhum' },
  { v: '1.14.0', d: '30/11/2026', k: 'corrigido', a: 'Dinheiro', t: 'Um envelope pode ficar a zero — o «Guardar» recusava 0,00 € sem dizer nada. E os envelopes de origem passaram a existir no servidor: editá-los ficava só num telemóvel, e criar um novo fazia desaparecer os outros' },
  { v: '1.14.0', d: '30/11/2026', k: 'novo', a: 'Agenda', t: 'Um dia sem nada mostra os próximos cinco eventos, com o dia em cada linha — no «Hoje» e no dia que se toca no calendário' },
  { v: '1.14.0', d: '30/11/2026', k: 'novo', a: 'Saúde', t: 'O dia e a hora de uma consulta mudam-se depois de marcada, e o evento da agenda — e da Google Calendar — vai com eles. Uma consulta no dia errado só se corrigia apagando-a, e com ela as notas e as receitas' },
  { v: '1.14.0', d: '30/11/2026', k: 'novo', a: 'Saúde', t: 'Partilhar a minha ficha: na própria ficha, um interruptor por cada outro adulto da casa. Quem a recebe lê-a — consultas, notas, receitas, tomas, alergias, anexos — e não altera nada; desligar corta o acesso no servidor' },
  { v: '1.14.0', d: '30/11/2026', k: 'corrigido', a: 'Saúde', t: 'A caixa das notas de uma consulta perdia o foco a cada letra' },
  { v: '1.14.0', d: '30/11/2026', k: 'corrigido', a: 'Saúde', t: 'Os documentos — exames, contratos, faturas — só abrem a quem tem sessão. Descarregavam-se só com o endereço' },
  { v: '1.14.0', d: '30/11/2026', k: 'corrigido', a: 'Entrada', t: 'Dez PINs errados seguidos bloqueiam essa entrada quinze minutos, venham de onde vierem. O PIN de seis dígitos só tinha o limite por endereço' },
  { v: '1.14.0', d: '30/11/2026', k: 'corrigido', a: 'Perfil', t: '«Começar de Zero» passou a exigir no servidor a confirmação de todos os administradores. O ecrã pedia-a, mas o servidor apagava a casa com o pedido de um só' },
  { v: '1.14.0', d: '30/11/2026', k: 'novo', a: 'A App', t: 'A Política de Privacidade e os Termos de Serviço, em anossacasa.app/privacidade e /termos' },
  { v: '1.14.0', d: '02/12/2026', k: 'novo', a: 'Tarefas', t: '«Só eu» nas tarefas: fica sua, sem pontos, e não chega ao telemóvel de mais ninguém. Escolhe-se ao criar, e muda-se depois na folha da tarefa' },
  { v: '1.14.0', d: '02/12/2026', k: 'novo', a: 'Compras', t: '«Só eu» nos artigos, ao lado de «A casa toda» e «Só os adultos»: só o vê quem o pediu' },
  { v: '1.14.0', d: '02/12/2026', k: 'novo', a: 'Tarefas', t: '«Concluir até»: o dia e a hora num calendário — era só «hoje». À hora marcada, uma tarefa de uma vez em que ninguém mexeu conclui-se; a de uma criança com pontos fica à espera de um adulto. Concluída, vai para o Arquivo 24 h depois, ou já, pelo ícone. O Arquivo está no fim da lista' },
  { v: '1.14.0', d: '02/12/2026', k: 'novo', a: 'Tarefas', t: 'Os avisos das tarefas: uma tarefa com prazo entra na agenda Google de quem a criou, com os avisos escolhidos no Perfil — 1 h, 2 h, 3 h, 6 h, 12 h ou 1 dia antes. É a app do Google Calendar que avisa' },
  { v: '1.14.0', d: '02/12/2026', k: 'novo', a: 'A App', t: 'Uma data que já passou avisa, ao marcar uma consulta, um evento ou o prazo de uma tarefa' },
  { v: '1.14.0', d: '02/12/2026', k: 'corrigido', a: 'Agenda', t: 'A importação da Google deixa de trazer duas vezes o mesmo evento: o que já está na agenda da casa, com o mesmo dia, hora e título, não é oferecido' },

  // ── 1.13.0 ────────────────────────────────────────────────
  // O extracto do mês (17/09/2026, desenho 1 com o cabeçalho do 4 de
  // design/cinco-extractos-do-mes.dc.html), a pré-visualização antes de exportar,
  // e a terceira porta para «Abrir o mês» que saiu do Dinheiro.
  { v: '1.13.0', d: '17/09/2026', k: 'novo', a: 'Dinheiro', t: 'O extrato do mês: cada movimento de dinheiro da casa por ordem do tempo — despesas, semanadas e bónus dos cofres, o que se juntou a uma meta, os acertos entre os adultos e o dinheiro movido entre envelopes — com o dia, a bola de quem o fez e o saldo a seguir a ele. Por cima, o mês em três números: entrou, saiu, sobrou. Abre-se pela linha «Extrato de Setembro» no cartão do topo, tem os meses anteriores numa fila lá dentro, e exporta em PDF. Nada se grava ao fechar o mês: é feito das linhas que a base de dados já tem, e por isso um mês fechado não muda quando o seguinte abre' },
  { v: '1.13.0', d: '17/09/2026', k: 'alterado', a: 'Dinheiro', t: 'O «Retrato do Mês» deu lugar ao extrato. Era a SOMA do mesmo mês — gasto por envelope, tarefas e pontos por criança, compras, acertos — e respondia à mesma pergunta com menos detalhe; o extrato tem as mesmas linhas de origem e mostra-as uma a uma. Os meses anteriores continuam em Documentação › Nesta casa, agora como «Arquivo dos Meses»' },
  { v: '1.13.0', d: '17/09/2026', k: 'alterado', a: 'A App', t: '«Exportar em PDF» passou a MOSTRAR o documento antes de ele sair, nos quatro sítios que exportam: a ficha de saúde, a ficha de emergência, a fatura do equipamento e o extrato do mês. Vê-se a página como vai sair — a faixa do esquema, a marca de água e o carimbo — e só depois se exporta. Ia direto ao diálogo de impressão, e com uma ficha clínica de um menor a última altura de fechar a folha sem consequências era depois de o ficheiro já estar a sair' },
  { v: '1.13.0', d: '17/09/2026', k: 'corrigido', a: 'Dinheiro', t: 'Havia duas portas para «Abrir o mês» no mesmo ecrã, com dois desenhos: uma linha com ícone e seta debaixo de «Envelopes», e o botão da Administração. E não faziam o mesmo — a linha deixava lá a distribuição de uma tentativa anterior. Ficou a da Administração, que anda em par com «Fechar Setembro»' },

  // ── 1.12.1 ────────────────────────────────────────────────────────────────
  // A pesquisa global (13/09/2026, opção A de design/pesquisa-global.dc.html) e a
  // fila de escritas que perdia dinheiro.
  { v: '1.12.1', d: '13/09/2026', k: 'novo', a: 'Início', t: 'A pesquisa da casa: a lupa no cabeçalho do Início abre um campo no próprio cabeçalho, e o que se encontra aparece à medida que se escreve, por área — tarefas, agenda, compras, dinheiro, equipamentos, saúde, pessoas, documentação — com a palavra a negrito e três sugestões para completar. Um toque leva ao sítio. Procura só no que já está neste telemóvel, sem acentos nem maiúsculas a contar. A criança tem a mesma lupa sobre o que ela vê' },
  { v: '1.12.1', d: '13/09/2026', k: 'corrigido', a: 'Dinheiro', t: 'Semanadas, bónus e despesas registadas pela app ficavam no ecrã e desapareciam na leitura seguinte: a fila de escritas era lida e regravada por duas escritas ao mesmo tempo — o movimento entrava, a linha do registo lia a fila antiga e gravava por cima. O movimento morria sem ser enviado e o registo ia duas vezes. A fila passou a atender uma escrita de cada vez, e há uma prova contra o servidor que faz as duas em simultâneo' },
  { v: '1.12.1', d: '13/09/2026', k: 'alterado', a: 'Equipamentos', t: 'Na ficha do equipamento, «Agendar Manutenção» e «Exportar Fatura» ficam lado a lado, como «Exportar» e «Marcar» na ficha de saúde. E «Exportar Fatura» passou a fazer o que diz: sai um PDF com a cara da app — o equipamento, a garantia, a compra e a fotografia da fatura. Era um botão sem ação' },
  { v: '1.12.1', d: '13/09/2026', k: 'corrigido', a: 'Saúde', t: 'Um exame anexado no navegador subia ao servidor, mas ao recarregar a página o PDF da consulta dizia «um documento não pôde ser incluído»: a app continuava a usar a cópia local da fotografia, que o navegador já tinha deitado fora, em vez do ficheiro no servidor. Depois de subir, o documento passa a apontar para o servidor' },
  { v: '1.12.1', d: '13/09/2026', k: 'corrigido', a: 'A App', t: 'Uma base de dados criada do zero nascia sem a coleção que guarda a autorização da agenda da Google: o ficheiro que a cria estava fora da cadeia de criação, e ligar a agenda num servidor novo falhava. Passou a fazer parte de «npm run db:colecoes», e lê as credenciais do mesmo sítio que os outros' },
  { v: '1.12.1', d: '13/09/2026', k: 'corrigido', a: 'Equipamentos', t: 'A fotografia da fatura e a do equipamento passaram a subir ao servidor: escolhiam-se, a ficha dizia «Guardada», e ficavam só naquele telemóvel — e no navegador desapareciam ao recarregar a página. Agora ficam no aparelho primeiro, com «Só neste aparelho · por subir» à vista, sobem à parte como o documento do contrato, e chegam ao outro adulto' },
  { v: '1.12.1', d: '14/09/2026', k: 'alterado', a: 'A App', t: 'A segunda revisão de coerência. O botão principal de todas as folhas passou a ficar fixo em baixo, sempre à vista — em dez folhas estava no fim do conteúdo e só aparecia depois de deslizar o ecrã. Os títulos de secção e de folha ficaram todos com maiúsculas iniciais. O vazio da lista de compras e o da troca de tarefas passaram a ter o mesmo desenho dos outros, com ícone e dica. Duas pastilhas da Saúde passaram a seguir o modo escuro. E todo o número se escreve no mesmo campo, com «−» e «+»: os pontos da tarefa, a garantia em dias, o plano de tomas, o limite de um envelope e o preço estimado de um artigo' },
  { v: '1.12.1', d: '14/09/2026', k: 'alterado', a: 'Documentação', t: 'O registo «Nesta casa» lê-se como a Agenda: os dias como secções («Hoje · Segunda, 14/09»), e em cada linha a hora, a bola de quem fez, um título curto com o detalhe por baixo e a pastilha da área. Saiu o cartão e o mesmo ícone em todas as linhas. Entradas iguais seguidas ficam uma só («4 vezes entre sábado e domingo»). Cabem oito entradas no ecrã em vez de quatro' },
  { v: '1.12.1', d: '14/09/2026', k: 'alterado', a: 'Documentação', t: 'Os filtros do registo «Nesta casa» ficaram em duas linhas: as pessoas pela bola de cada uma, como nas Tarefas e na Saúde, e as áreas numa fila que desliza para o lado, com o ícone de cada área e a escolhida logo a seguir a «Tudo». Eram nove pastilhas em três linhas dentro de um cartão, antes da primeira entrada' },
  { v: '1.12.1', d: '14/09/2026', k: 'alterado', a: 'A App', t: 'A marca de água dos ecrãs passou a cores: as quatro bolas com as cores da marca, e só o telhado na tinta do texto — suave, atrás de tudo. E o cinzento de fundo dos ecrãs ficou um tom mais claro' },
  { v: '1.12.1', d: '14/09/2026', k: 'alterado', a: 'A App', t: 'A revisão de coerência de todos os ecrãs. O scroll volta ao topo ao mudar de ecrã — abrir a Documentação depois de descer na Gestão abria-a a meio. «Acrescentar» é um só botão em toda a app, o tracejado em minúsculas, também no Dinheiro («registar despesa»). Os botões escrevem-se em frase («Guardar alterações», «Exportar fatura», «Confirmar abertura»). Os envelopes leem-se «gasto / limite» na Gestão como no Dinheiro. A marca do cabeçalho passou para a esquerda do avatar, em vez de ficar por trás dele. As cores da urgência das tarefas e do ecrã de entrada vêm do tema, e os tamanhos de letra passaram a uma escala de dezassete valores' },
  { v: '1.12.1', d: '13/09/2026', k: 'alterado', a: 'Início', t: 'O campo da pesquisa deixou a caixa: escreve-se a branco no próprio cabeçalho, com uma linha por baixo que acende quando tem o foco — e é a app que desenha esse foco, em vez do anel do navegador, que no Windows saía laranja. Antes de escrever, em vez de um cartão a repetir «Procurar na casa», aparece «Onde se procura»: uma linha por área, e um toque leva lá. A criança vê só as áreas dela' },
  { v: '1.12.1', d: '13/09/2026', k: 'novo', a: 'A App', t: 'O logótipo da app em marca de água em todos os ecrãs — a mesma marca dos documentos em papel, centrada entre o cabeçalho e o rodapé, numa tinta só e quase transparente, atrás do conteúdo. Nos adultos e na app da criança' },
  { v: '1.12.1', d: '13/09/2026', k: 'alterado', a: 'Compras', t: 'A ementa da semana saiu da app, por decisão do dono da casa: a secção das Compras, o interruptor na Gestão e o «Jantar de hoje» da criança. Poderá voltar numa versão futura — os pratos e os jantares que já estavam no servidor ficam guardados, e a pesquisa deixou de os mostrar' },
  { v: '1.12.1', d: '13/09/2026', k: 'corrigido', a: 'Saúde', t: 'No navegador, «Guardar como PDF» deixou de depender de uma janela nova: o bloqueador de janelas travava-a e a app dizia «O navegador bloqueou a janela de impressão». O documento imprime-se agora dentro da própria página, e o diálogo do navegador abre com o nome do ficheiro. Vale para a ficha de saúde, o retrato do mês e a fatura do equipamento' },
  // A casa SIMULADA de 13/09/2026 («testa a app toda, simula o que tiveres de
  // simular»): um servidor temporário, uma casa cheia e difícil, todos os ecrãs.
  { v: '1.12.1', d: '13/09/2026', k: 'corrigido', a: 'A App', t: 'Quem entrar de OUTRA casa num telemóvel onde antes entrou outra família começa do zero. A cópia local da casa anterior ficava: uma administradora de uma casa nova via o jantar, as tarefas e a garantia do frigorífico de quem lá entrara antes. Ao mudar a casa, o aparelho esvazia-se antes de ler' },
  { v: '1.12.1', d: '13/09/2026', k: 'corrigido', a: 'Compras', t: 'No Modo Compras, com mais de cinco corredores a fila dos separadores passa a deslizar para o lado, cada um com o seu nome inteiro e alvo de 44. Com oito corredores ficavam com 40 px e os nomes cortados a «Fresc…». E o subtítulo das Compras conta os adultos da casa em vez de dizer sempre «2 adultos»' },
  { v: '1.12.1', d: '13/09/2026', k: 'corrigido', a: 'Dinheiro', t: '«Reforçar» num envelope no limite abre a folha de mover com esse envelope como destino e o que tem mais livre como origem — abria com o primeiro e o quarto da lista, fossem quais fossem. E a folha «Abrir Mês» mostra o limite que cada envelope vai ficar a ter, não «0,00 €» em todos com o total certo no botão; o máximo acompanha o orçamento em vez de parar nos 2 000 €' },
  { v: '1.12.1', d: '13/09/2026', k: 'alterado', a: 'Saúde', t: 'O filtro por membro passou a ser o das Tarefas: «Todos» e a bola de cada pessoa, agora com o nome por baixo, e o nome de quem se filtra no título da secção («Precisa de ação · Léo»). As pastilhas com o nome saíram — com cinco membros ficavam com 39 px — e «Adicionar receita» passou aos 44 px. A caixa «Procurar por especialidade» saiu: o protótipo nunca a teve, e com o filtro por pessoa cada ficha mostra duas ou três consultas' },
  { v: '1.12.1', d: '13/09/2026', k: 'alterado', a: 'Tarefas', t: 'As bolas do filtro por membro ganharam o nome por baixo, para se saber quem é quem antes de tocar. O filtro é agora o mesmo componente nas Tarefas e na Saúde' },
  { v: '1.12.1', d: '13/09/2026', k: 'corrigido', a: 'A App', t: 'Uma base de dados criada do zero nascia sem o avatar e a figura dos membros — só a tabela que acrescenta campos a um servidor a andar os tinha —, e correr a criação pela segunda vez tropeçava em três coleções que não estavam na lista de limpeza. Os dois sítios voltaram a dizer o mesmo, e há um guarda que os compara' },
  // A revisão de 13/09/2026: «testa o código, procura por bugs». Três leituras
  // (lógica, servidor, ecrãs) sobre o que se escreveu de 11 a 13/09.
  { v: '1.12.1', d: '13/09/2026', k: 'corrigido', a: 'Tarefas', t: 'Uma troca de tarefas aceite deixou de mudar o histórico de pontos: contava a quem tem a tarefa HOJE todas as vezes que ela foi feita no mês — o Léo herdava os lixos da Mia até à meia-noite e o «por pagar» dela ficava negativo. Cada dia é de quem tinha a tarefa nesse dia' },
  { v: '1.12.1', d: '13/09/2026', k: 'corrigido', a: 'Tarefas', t: 'A urgência e o prazo de uma tarefa passaram a chegar ao servidor: mudavam só no telemóvel onde se mexeu, e o outro adulto continuava a ver a ordem antiga. E o botão «Sem prazo» passou a LIGAR o prazo — hoje às 18:00 — em vez de só o tirar' },
  { v: '1.12.1', d: '13/09/2026', k: 'corrigido', a: 'Tarefas', t: 'Uma tarefa que alterna entre as crianças não entra numa troca, e uma proposta com uma tarefa que ainda não chegou ao servidor é recusada com uma frase. Antes a proposta aparecia como feita, o servidor recusava-a em silêncio, e ela desaparecia na leitura seguinte' },
  { v: '1.12.1', d: '13/09/2026', k: 'corrigido', a: 'A App', t: 'No servidor, aceitar uma troca passou a exigir a data e a trancar a casa: quem aceitava podia assinar sem datar — e voltar a assinar — ou, sabendo o id de outra casa, mudar a troca para lá. Três provas novas' },
  { v: '1.12.1', d: '13/09/2026', k: 'corrigido', a: 'Dinheiro', t: 'O retrato do mês passou a contar o dinheiro movido entre envelopes: dizia «acima do limite» num envelope que o Dinheiro mostrava dentro dele, porque só lia o limite de base. Os dois ecrãs somam agora as mesmas linhas' },
  { v: '1.12.1', d: '13/09/2026', k: 'corrigido', a: 'Dinheiro', t: '«Mover Dinheiro» rebentava numa casa com menos de quatro envelopes: a folha nascia a apontar para o quarto, que não existia. Os envelopes escolhidos prendem-se à lista da casa' },
  { v: '1.12.1', d: '13/09/2026', k: 'corrigido', a: 'Compras', t: 'A página da lista partilhada deixou de se guardar em cache e de se indexar, e um corredor chamado «constructor» ou «__proto__» já não a deita abaixo. Um rótulo com código HTML sai como texto — agora provado, antes só assumido. «Desfazer a partilha» sem servidor diz que não pôde, em vez de afirmar que o endereço morreu' },
  { v: '1.12.1', d: '13/09/2026', k: 'corrigido', a: 'Compras', t: 'O histórico de compras tinha em cada linha um botão «Repetir compra» que não fazia nada, com seta e tudo; as linhas passaram a ser só de leitura, e dizem «1 artigo» em vez de «1 artigos». O cartão de cima só mostra o envelope Mercearia quando a casa o tem — mostrava «0,00 €» a verde quando não' },
  { v: '1.12.1', d: '13/09/2026', k: 'corrigido', a: 'Saúde', t: 'No telemóvel, as imagens guardadas no servidor entram no PDF da ficha: só as acabadas de tirar entravam, e as outras saíam como «não pôde ser incluída». Se a preparação do documento falhar, o botão volta a si em vez de ficar em «A preparar…». A frase da folha já não diz que os ficheiros ficam na aplicação' },
  { v: '1.12.1', d: '13/09/2026', k: 'corrigido', a: 'Início', t: 'Uma consulta sem hora lia-se «Amanhã às » no «Precisa de Si». Sem hora, fica só o dia' },
  { v: '1.12.1', d: '13/09/2026', k: 'corrigido', a: 'Dinheiro', t: 'No cofre da criança, «Pedir para usar o dinheiro» dizia «A Rita ou o Tomás têm de autorizar» fosse qual fosse a casa; passou a nomear os adultos desta, e a dizer que o pedido fica neste telemóvel — não há linha no servidor para ele' },
  // ── 1.11.1 ────────────────────────────────────────────────────────────────
  // ── 1.12.0 ────────────────────────────────────────────────────────────────
  { v: '1.12.0', d: '12/09/2026', k: 'alterado', a: 'Saúde', t: 'O PDF da ficha de saúde passou a incluir as imagens dos documentos de cada consulta — a radiografia, o relatório, a receita fotografada —, cada uma com a sua legenda. Antes só os nomeava e avisava que os ficheiros ficavam na aplicação; agora só o diz do que não puder incluir' },
  { v: '1.12.0', d: '12/09/2026', k: 'novo', a: 'Compras', t: 'A lista partilhada com quem não tem a app: «Partilhar a lista» pede ao servidor um endereço só de leitura, válido uma hora; quem o abre vê os rótulos por corredor, riscados os já comprados — sem prendas «só adultos», sem preços, sem nomes, e sem poder escrever. «Desfazer a partilha» mata o endereço na hora. O endereço só serve onde o servidor da casa for alcançável, e a folha di-lo' },
  { v: '1.12.0', d: '12/09/2026', k: 'alterado', a: 'A App', t: 'Os documentos que a app gera — a ficha de saúde, a ficha de emergência, o retrato do mês — passaram a ter a cara da app: a faixa de cabeçalho na cor do esquema de quem imprime, com o logótipo, os títulos de secção e as linhas como nos ecrãs, o logótipo em marca de água em cada página, e no canto inferior direito «Impresso por António · 12/09/2026 · 19:40». Saíam a preto e branco, em serifa, sem nada que dissesse de onde vinham' },
  { v: '1.12.0', d: '12/09/2026', k: 'novo', a: 'Dinheiro', t: 'O retrato do mês: uma página por mês com o gasto por envelope contra o limite, as tarefas feitas e os pontos por criança, as idas às compras e os acertos entre os adultos — e «Exportar em PDF». Abre-se pela linha «Retrato de Setembro» no Dinheiro, abre-se sozinho ao fechar o mês, e os meses anteriores ficam em Documentação › Nesta casa. Nenhum número é escrito: é a soma das linhas do mês, e um mês fechado não muda quando o seguinte abre' },
  { v: '1.12.0', d: '12/09/2026', k: 'alterado', a: 'Tarefas', t: 'O filtro por membro passou a avatares: «Todos» e a bola de cada pessoa numa linha só, em vez de seis pastilhas com o nome que caíam para uma segunda linha. O escolhido ganha um anel e o nome passa para o título da secção; tocar outra vez volta a «Todos»' },
  { v: '1.12.0', d: '12/09/2026', k: 'novo', a: 'Tarefas', t: 'A troca de tarefas entre irmãos: na app da criança, «Propor uma troca» escolhe uma tarefa sua e uma do irmão, só para hoje; o irmão vê a proposta em «Trocas» e aceita ou recusa. Aceite, a tarefa passa para quem a troca diz — com «Troca com o Léo · só hoje» na linha — e os pontos são de quem a faz. À meia-noite cada tarefa volta a quem era, sem ninguém desfazer nada' },
  { v: '1.12.0', d: '12/09/2026', k: 'novo', a: 'Início', t: 'Uma troca de tarefas de hoje entra no «Precisa de Si» dos adultos, a cinzento — informação, não risco —, e a linha leva às Tarefas, onde «Trocas de Hoje» mostra o estado e «Anular a troca» a desfaz' },
  { v: '1.12.0', d: '12/09/2026', k: 'novo', a: 'Saúde', t: 'A ficha de emergência da criança: alergias com gravidade e nota, a medicação em curso (das receitas com plano), o médico das consultas e os contactos dos adultos — e «Exportar em PDF para a escola», uma página, pelo mesmo caminho da ficha de saúde. Só as alergias são dado novo; a criança não vê a sua ficha, e o PDF sai do telemóvel de um adulto' },
  { v: '1.12.0', d: '12/09/2026', k: 'corrigido', a: 'A App', t: 'Uma adulta de outra casa conseguia escrever uma consulta, um movimento de cofre ou um acerto de contas a apontar para pessoas desta casa — sem os ver, mas a escrever. O guarda das relações não via as relações para os membros; passou a ver, e as quatro coleções ficaram presas à casa da pessoa' },
  { v: '1.12.0', d: '12/09/2026', k: 'corrigido', a: 'Saúde', t: 'A faixa de cor de uma consulta aberta deixou de crescer com o acordeão: media a primeira linha e passou a acompanhar receitas, notas e anexos — uma régua azul de 700 px pela página abaixo. Fica nos 52 px do título' },
  { v: '1.12.0', d: '12/09/2026', k: 'novo', a: 'Saúde', t: 'A medicação a partir da receita: a receita ganha o plano de tomas — quantas por dia, durante quantos dias, e quantas unidades traz a caixa — e avisa quando a caixa acaba antes da receita. «Pôr as tomas na Agenda» cria um dia por toma, só para os adultos. Cada toma marca-se com um toque e fica com quem e quando; só quem marcou desmarca. A criança não vê nada disto, e as tomas só sobem para um servidor que viva na casa, como as consultas' },
  { v: '1.12.0', d: '12/09/2026', k: 'alterado', a: 'Compras', t: 'A ementa da semana passou a ser opcional: um interruptor na Gestão da Casa desliga-a para toda a casa — a secção sai das Compras e o «Jantar de hoje» sai da app das crianças; os pratos ficam guardados. Ligada, mostra só os dias com jantar, e sem nenhum é uma linha só, «Planear a semana», que abre os sete dias' },
  { v: '1.12.0', d: '12/09/2026', k: 'novo', a: 'Equipamentos', t: 'Os contratos e as renovações, ao lado dos equipamentos: o seguro do carro, a internet, a inspeção, cada um com o fornecedor, a data em que renova, a fidelização e quem trata. A ficha guarda o documento — a apólice, o contrato assinado — e diz «só aqui» enquanto ele não chegar ao servidor' },
  { v: '1.12.0', d: '12/09/2026', k: 'novo', a: 'Início', t: 'Um contrato que renova dentro de 30 dias entra no «Precisa de Si», como as garantias; a linha abre a ficha desse contrato. Depois da data passar, fica a vermelho' },
  { v: '1.12.0', d: '12/09/2026', k: 'novo', a: 'Dinheiro', t: 'As contas fixas: a renda, a luz, a internet, cada uma com o valor, o dia do mês em que vence, o envelope e quem paga. «Marcar como paga» regista a despesa do mês no envelope com um toque, e a segunda do mesmo mês não entra. «Paga» é a despesa existir, nunca um número escrito' },
  { v: '1.12.0', d: '12/09/2026', k: 'novo', a: 'Início', t: 'Uma conta fixa por pagar entra no «Precisa de Si» dois dias antes de vencer — e fica lá, a vermelho, depois de vencer' },
  { v: '1.12.0', d: '12/09/2026', k: 'novo', a: 'Agenda', t: 'As contas fixas aparecem na Agenda no dia em que vencem, este mês e o seguinte, só para os adultos. Não são eventos: gerem-se no Dinheiro' },
  { v: '1.12.0', d: '11/09/2026', k: 'novo', a: 'Compras', t: 'A ementa da semana: sete jantares, um prato por dia, nas Compras. Cada prato tem os seus ingredientes, e «Pôr o que falta na lista» acrescenta só os que a lista ainda não tem, com o seu nome. A criança vê o jantar de hoje na lista dela' },
  { v: '1.12.0', d: '11/09/2026', k: 'novo', a: 'Dinheiro', t: 'A criança escolhe um objetivo para o cofre — «Bicicleta, 120 €» — e vê a barra a encher com a semanada e os bónus, e quantas semanadas faltam ao ritmo de agora. Os adultos veem para que ela junta na linha do cofre. O juntado é o saldo do cofre, nunca um número escrito' },
  { v: '1.12.0', d: '11/09/2026', k: 'novo', a: 'Compras', t: 'Um artigo pode ser «só os adultos»: a prenda de anos que a criança não deve ver. Não é escondida no ecrã, é o servidor que não a manda ao telemóvel dela. Na lista aparece com a pastilha «Só adultos»' },
  { v: '1.12.0', d: '11/09/2026', k: 'novo', a: 'Compras', t: 'O modo criança ganhou o separador Compras: a lista da casa, corredor a corredor, sem preços, e «Pedir um artigo», que entra na lista com o nome da criança. A documentação prometia-o desde o início e a app não o tinha' },
  { v: '1.11.1', d: '10/09/2026', k: 'corrigido', a: 'Tarefas', t: 'No modo criança, marcar uma tarefa deixa-a «a confirmar por um adulto» e chega ao servidor: a mãe vê-a à espera no telemóvel dela e confirma-a nas Tarefas. Ficava feita só no telemóvel da criança, sem confirmação de ninguém. A criança desmarca a sua enquanto ninguém a confirmou; o que já foi confirmado não se desfaz daí' },
  { v: '1.11.1', d: '10/09/2026', k: 'novo', a: 'Entrada', t: 'No modo criança, a bola do nome abre «O meu perfil»: a criança escolhe o avatar (figura e cor) e o esquema de cor, e continua a poder mudar o PIN. As escolhas ficam no servidor, como as dos adultos' },
  { v: '1.11.1', d: '10/09/2026', k: 'corrigido', a: 'Perfil', t: 'A figura escolhida para o avatar chega ao servidor. Ficava só no aparelho onde se escolheu, e o outro telemóvel continuava a ver a inicial' },
  { v: '1.11.1', d: '10/09/2026', k: 'alterado', a: 'A App', t: 'Na app da criança o cabeçalho e o rodapé passam a ter a cor do esquema, como nos adultos. Tinham a cor da criança e não mudavam com o esquema; essa cor fica agora na bola do avatar, que é o que diz quem entrou' },
  { v: '1.11.1', d: '10/09/2026', k: 'corrigido', a: 'A App', t: 'A app da criança segue o esquema de cor guardado para ela, como já seguia o aspeto claro ou escuro. Ficava sempre em Violeta, fosse qual fosse a preferência no servidor' },
  { v: '1.11.1', d: '10/09/2026', k: 'corrigido', a: 'A App', t: 'A data passa sozinha à meia-noite: a app deixada aberta dizia «Quarta, 09/09» na quinta até recarregar. Agora confere o dia a cada meio minuto e ao voltar à frente, sem recarregar nem reiniciar a sessão' },
  { v: '1.11.1', d: '10/09/2026', k: 'alterado', a: 'Dinheiro', t: 'Os cofres das crianças vivem no Dinheiro, como «Cofres das Crianças»: uma linha por criança com os pontos por pagar e o saldo, e a linha abre o cofre. Estavam nas Tarefas, onde só a origem dos pontos fazia sentido' },
  { v: '1.11.1', d: '10/09/2026', k: 'alterado', a: 'Tarefas', t: 'O cartão «Semanada das Crianças» saiu — o dinheiro é do Dinheiro. Os pontos de cada tarefa continuam na linha, e o filtro por membro mostra as de cada criança' },
  // O varrimento continuou pelas folhas da Gestão, do Perfil e das tarefas. E
  // o dono da casa achou os títulos de secção grandes e os cartões a mais:
  // cinco alternativas em `design/titulos-e-cartoes.dc.html`, escolheu a C.
  { v: '1.11.1', d: '09/09/2026', k: 'alterado', a: 'A App', t: 'Os títulos de secção passaram de 20 px a negro para uma linha de 13 px na cor do perfil, com uma régua por baixo — pesavam mais do que o que rotulavam' },
  { v: '1.11.1', d: '09/09/2026', k: 'alterado', a: 'A App', t: 'As listas deixaram de ter um cartão por item: as linhas assentam na página, separadas por divisórias, e a cor do estado passa para uma faixa à esquerda — Agenda, Início, Tarefas, Compras, Dinheiro, Gestão, Saúde, Equipamentos, Perfil e modo criança' },
  { v: '1.11.1', d: '09/09/2026', k: 'corrigido', a: 'A App', t: 'A Gestão, a Saúde e os outros ecrãs inteiros abertos a partir do Início ficavam sem o avatar no cabeçalho — e sem caminho para o Perfil; o avatar está lá venha-se de onde se vier' },
  { v: '1.11.1', d: '09/09/2026', k: 'alterado', a: 'Entrada', t: 'A criança entra com o PIN verificado no servidor — o PIN deixou de ser comparado no telemóvel — e «ainda sem PIN» passa a ser o que o servidor sabe, em todos os telemóveis' },
  { v: '1.11.1', d: '09/09/2026', k: 'novo', a: 'Entrada', t: 'No modo criança, tocar na bola do nome abre «O meu PIN»: a criança muda o seu PIN sabendo o atual; sem o atual, é um adulto que define outro na Gestão da Casa' },
  { v: '1.11.1', d: '09/09/2026', k: 'corrigido', a: 'Entrada', t: 'No modo criança, o cabeçalho e o rodapé levam a cor da criança escurecida até o branco se ler por cima — o azul do Léo dava 3,2 de contraste com o «Olá, Léo», o resumo e os rótulos; e a inicial passa a ler-se na bola' },
  { v: '1.11.1', d: '09/09/2026', k: 'corrigido', a: 'Entrada', t: 'No monitor, o modo criança ia de ponta a ponta da janela; passa a viver na mesma coluna que a app dos adultos' },
  { v: '1.11.1', d: '09/09/2026', k: 'corrigido', a: 'A App', t: 'Três textos pequenos na cor do perfil abaixo do contraste mínimo, apanhados no varrimento: o «livre» do envelope escolhido ao registar despesa, o «Confirmar» de um artigo sem stock no Modo Compras, e «Pagar Semanada» no cofre' },
  { v: '1.11.1', d: '09/09/2026', k: 'alterado', a: 'Saúde', t: 'As consultas do arquivo clínico passaram a linhas planas, como o resto das listas' },
  { v: '1.11.1', d: '09/09/2026', k: 'corrigido', a: 'Agenda', t: 'O rótulo lido em voz de um dia da semana dizia «1 eventos»' },
  { v: '1.11.1', d: '09/09/2026', k: 'alterado', a: 'A App', t: 'Todos os campos de texto passaram a ter um rótulo lido em voz — eram 33 sem ele; um leitor de ecrã dizia só «campo de texto»' },
  { v: '1.11.1', d: '09/09/2026', k: 'corrigido', a: 'Gestão da Casa', t: 'Os campos de texto das folhas do envelope e da loja tinham 36 px de altura, abaixo dos 44 mínimos para o dedo; passam aos 44, e ganham rótulo em voz' },
  { v: '1.11.1', d: '09/09/2026', k: 'corrigido', a: 'A App', t: 'No aspeto escuro, quatro botões e linhas pintados com o tijolo claro de informação ou de aviso ficavam com texto claro por cima — «Agendar Manutenção», «Pagar Semanada», um artigo sem stock no Modo Compras, a próxima consulta na ficha. Passam aos preenchimentos do botão comum e às tintas que escurecem' },
  { v: '1.11.1', d: '09/09/2026', k: 'corrigido', a: 'Compras', t: 'Os artigos do Modo Compras passaram a linhas planas de 64 px; o estado é a faixa à esquerda, e o «sem stock» deixou de pintar a linha inteira de âmbar' },
  { v: '1.11.1', d: '09/09/2026', k: 'corrigido', a: 'A App', t: 'Na web, uma folha aberta por cima de outra — o avatar sobre o Perfil — podia ficar presa fora do ecrã, invisível; as folhas abrem sem animação na web e continuam a deslizar no telemóvel' },
  { v: '1.11.1', d: '09/09/2026', k: 'corrigido', a: 'Gestão da Casa', t: 'Na lista de envelopes da Gestão, o limite e o que está livre colavam-se num número só — «590,00 €43,40 €»; a linha passa a ocupar o cartão todo' },

  // ── 1.11.0 ────────────────────────────────────────────────────────────────
  // As metas em euros, as compras que se arrumam, e a cor que faltava aos
  // botões. E um varrimento com a casa a sério apanhou uma escrita que se
  // perdia em silêncio.
  { v: '1.11.0', d: '08/09/2026', k: 'novo', a: 'Dinheiro', t: 'As metas da família: criar, reforçar e ver de onde veio o dinheiro — tudo em euros, e o juntado é a soma dos reforços' },
  { v: '1.11.0', d: '08/09/2026', k: 'alterado', a: 'Dinheiro', t: 'Fechar o mês pode levar o saldo para uma meta, no valor que quem administra escolher — e não numa percentagem' },
  { v: '1.11.0', d: '08/09/2026', k: 'alterado', a: 'A App', t: 'Os botões seguem a cor do perfil escolhido; deixou de haver botões pretos' },
  { v: '1.11.0', d: '08/09/2026', k: 'corrigido', a: 'A App', t: 'O texto pequeno lê-se no aspeto escuro e nos seis esquemas: as datas em atraso, os valores a verde, os dias da agenda e as etiquetas estavam abaixo do contraste mínimo — medido tema a tema' },
  { v: '1.11.0', d: '08/09/2026', k: 'alterado', a: 'A App', t: 'Um botão que ainda não pode agir fica na cor do perfil, com o contorno tracejado, em vez de cinzento — a folha do artigo abria sem uma cor do perfil à vista' },
  { v: '1.11.0', d: '08/09/2026', k: 'corrigido', a: 'A App', t: 'Nos esquemas de cabeçalho claro — Cinza, Menta, Rosa, Cião — o subtítulo do cabeçalho e os rótulos do rodapé ficavam abaixo do contraste mínimo; o branco passa a calcular-se para o cumprir' },
  { v: '1.11.0', d: '08/09/2026', k: 'corrigido', a: 'Dinheiro', t: 'As barras dos envelopes não enchiam: os envelopes da casa vêm sem cor e a barra pintava-se com nada — passam a usar a cor do perfil' },
  { v: '1.11.0', d: '08/09/2026', k: 'alterado', a: 'A App', t: 'Uma escolha marcada — a urgência, o responsável, «com prazo», o aspeto, o interruptor ligado — fica na cor do perfil, e não na cor escura do cabeçalho' },
  { v: '1.11.0', d: '08/09/2026', k: 'alterado', a: 'Compras', t: 'Ao acrescentar um artigo, o primeiro corredor já vem escolhido — a escolha que a app fazia em silêncio passa a ver-se, e muda-se' },
  { v: '1.11.0', d: '08/09/2026', k: 'corrigido', a: 'Início', t: 'No «Precisa de Si» a faixa e o ícone de cada aviso são duas cores, como no desenho: a faixa das linhas cinzentas era da cor do ícone e ficava quase preta ao lado das coloridas' },
  { v: '1.11.0', d: '08/09/2026', k: 'novo', a: 'Compras', t: 'Um artigo altera-se — nome, corredor, estimativa, habitual — e arrasta-se para mudar a ordem dentro do corredor' },
  { v: '1.11.0', d: '08/09/2026', k: 'novo', a: 'Compras', t: '«Como fazemos compras»: quem vai, quando e a que loja, e os corredores da loja pela ordem em que se anda neles' },
  { v: '1.11.0', d: '08/09/2026', k: 'corrigido', a: 'Compras', t: 'Passar um artigo de corredor ficava só neste telemóvel: duas escritas no mesmo instante e a primeira perdia-se em silêncio' },
  { v: '1.11.0', d: '08/09/2026', k: 'alterado', a: 'Compras', t: 'No Modo Compras a loja e os separadores por corredor ficam por cima da lista, e a lista desliza por baixo — deixou de ser preciso voltar ao topo para mudar de corredor' },
  { v: '1.11.0', d: '07/09/2026', k: 'corrigido', a: 'Saúde', t: 'Cada nota de uma consulta diz de quem é e quando foi escrita; só quem a escreveu a altera, e uma criança não escreve notas noutra' },
  { v: '1.11.0', d: '07/09/2026', k: 'alterado', a: 'Dinheiro', t: 'O orçamento fala só em euros: saíram as percentagens da frase do rendimento e dos envelopes' },

  // ── 1.10.0 ────────────────────────────────────────────────────────────────
  // A casa encheu-se de dados a sério — três meses de despesas, quatro
  // consultas, dezoito artigos — e cinco defeitos apareceram que nenhuma prova
  // via com a casa vazia. São estes.
  { v: '1.10.0', d: '06/09/2026', k: 'alterado', a: 'A App', t: 'A app abre mais depressa: o registo da casa deixou de vir todo de cada vez' },
  { v: '1.10.0', d: '06/09/2026', k: 'corrigido', a: 'Agenda', t: 'Mudar o responsável ou a etiqueta de um evento ficava só neste telemóvel' },
  { v: '1.10.0', d: '06/09/2026', k: 'corrigido', a: 'Dinheiro', t: 'Uma despesa sem data contava no total de todos os meses' },
  { v: '1.10.0', d: '06/09/2026', k: 'corrigido', a: 'Dinheiro', t: 'O gasto de um envelope era o do mês inteiro, e não o do envelope' },
  { v: '1.10.0', d: '06/09/2026', k: 'corrigido', a: 'Tarefas', t: 'As tarefas de hoje não apareciam no Início quando vinham do servidor' },

  // ── 1.9.0 ─────────────────────────────────────────────────────────────────
  // A casa deixou de viver em cada telemóvel e passou a viver num servidor
  // próprio. Quase tudo o que está aqui é consequência disso: o que dois
  // telefones já não se anulam, e o que passou a ser visto pelos dois.
  { v: '1.9.0', d: '05/09/2026', k: 'novo', a: 'A App', t: 'A casa passou a viver num servidor próprio: dois telemóveis veem as mesmas tarefas, as mesmas compras e o mesmo dinheiro' },
  { v: '1.9.0', d: '05/09/2026', k: 'novo', a: 'Documentação', t: '«Nesta casa» diz o que a família fez: quem mudou o quê, e quando' },
  { v: '1.9.0', d: '05/09/2026', k: 'novo', a: 'Documentação', t: 'O registo filtra-se por área e por pessoa, e tocar numa linha leva ao ecrã de que ela fala' },
  { v: '1.9.0', d: '05/09/2026', k: 'alterado', a: 'Documentação', t: 'O «Como funciona» passou a descrever o âmbito da app e o que cada área faz' },
  { v: '1.9.0', d: '05/09/2026', k: 'novo', a: 'Tarefas', t: 'A ordem à mão das tarefas é da casa: quem arrasta muda a lista dos dois' },
  { v: '1.9.0', d: '05/09/2026', k: 'corrigido', a: 'Tarefas', t: 'A semanada podia ser paga duas vezes — o segundo adulto não via que já tinha sido paga' },
  { v: '1.9.0', d: '05/09/2026', k: 'corrigido', a: 'Compras', t: 'Dois adultos na mesma loja apagavam as marcações um do outro; agora cada um marca a sua linha' },
  { v: '1.9.0', d: '05/09/2026', k: 'corrigido', a: 'Dinheiro', t: 'Dois telemóveis a mover dinheiro entre envelopes anulavam-se; agora somam-se' },
  { v: '1.9.0', d: '05/09/2026', k: 'alterado', a: 'Dinheiro', t: 'O mês do orçamento passou a ser uma linha que abre e fecha — o mês novo começa do zero sem apagar o anterior' },
  { v: '1.9.0', d: '05/09/2026', k: 'alterado', a: 'Dinheiro', t: 'Os valores escrevem-se à mão, além de subirem e descerem ao toque' },
  { v: '1.9.0', d: '05/09/2026', k: 'novo', a: 'Perfil', t: 'O esquema de cor e o aspeto seguem a pessoa, e não o telemóvel onde entrou' },
  { v: '1.9.0', d: '05/09/2026', k: 'corrigido', a: 'Entrada', t: 'Uma oscilação da rede terminava a sessão e obrigava a entrar outra vez' },

  { v: '1.9.0', d: '04/09/2026', k: 'novo', a: 'Gestão da Casa', t: 'As lojas, as categorias de equipamento e as especialidades são da casa, e não de cada telemóvel' },
  { v: '1.9.0', d: '04/09/2026', k: 'alterado', a: 'Tarefas', t: 'Os pontos passaram a ser opcionais: uma tarefa pode não valer nada' },

  // ── 1.8.0 ─────────────────────────────────────────────────────────────────
  { v: '1.8.0', d: '02/09/2026', k: 'novo', a: 'Perfil', t: 'O avatar escolhe-se: dezasseis figuras, a cor do perfil, ou a fotografia da conta Google' },
  { v: '1.8.0', d: '02/09/2026', k: 'novo', a: 'Perfil', t: 'A fotografia da conta Google traz-se sem terminar a sessão' },
  { v: '1.8.0', d: '02/09/2026', k: 'alterado', a: 'Perfil', t: 'O ecrã passou a cinco secções com nome — A Casa, Aparência, Avisos, A App e Apagar Dados' },
  { v: '1.8.0', d: '02/09/2026', k: 'alterado', a: 'Perfil', t: '«Repor Dados de Demonstração» e «Começar de Zero» deixaram de apagar ao toque: pedem a confirmação de todos os administradores da casa' },
  { v: '1.8.0', d: '02/09/2026', k: 'corrigido', a: 'Perfil', t: 'A fotografia da conta ficava guardada e não aparecia em lado nenhum' },
  { v: '1.8.0', d: '02/09/2026', k: 'alterado', a: 'Início', t: 'O avatar passou para junto do nome, e é ele que abre o Perfil' },
  { v: '1.8.0', d: '02/09/2026', k: 'alterado', a: 'Início', t: 'Os dois atalhos do topo saíram: levavam aos mesmos ecrãs que o rodapé e ocupavam o lugar do «Precisa de Si»' },
  { v: '1.8.0', d: '02/09/2026', k: 'alterado', a: 'Tarefas', t: 'Dentro de cada grupo de urgência, a lista passou a ordenar-se pelo prazo — quem acaba primeiro aparece primeiro' },
  { v: '1.8.0', d: '02/09/2026', k: 'alterado', a: 'Início', t: 'Terminar sessão passou para o cabeçalho, à direita — deixou de ser preciso abrir o Perfil para sair' },
  { v: '1.8.0', d: '02/09/2026', k: 'alterado', a: 'A App', t: 'O modo escuro segue o esquema de cor escolhido — a página deixou de ser azul-marinho para os seis' },
  { v: '1.8.0', d: '02/09/2026', k: 'corrigido', a: 'A App', t: 'O rodapé não levava onde dizia: com a Saúde, os Equipamentos, a Gestão ou a Documentação abertos, tocar num separador não saía de lá' },
  { v: '1.8.0', d: '02/09/2026', k: 'corrigido', a: 'A App', t: 'A seta de voltar estava dez pixels mais perto da borda do que todo o resto do ecrã' },
  { v: '1.8.0', d: '02/09/2026', k: 'corrigido', a: 'A App', t: 'As folhas abriam a ocupar a janela toda no monitor, em vez de ficarem dentro da app' },
  { v: '1.8.0', d: '02/09/2026', k: 'corrigido', a: 'A App', t: 'Botões, pastilhas e interruptores mais pequenos do que o mínimo para o dedo — em cinco ecrãs' },
  { v: '1.8.0', d: '02/09/2026', k: 'alterado', a: 'A App', t: 'A marca da casa no cabeçalho ganhou as suas cores, em vez de um cinzento só' },
  { v: '1.8.0', d: '02/09/2026', k: 'corrigido', a: 'A App', t: 'A marca do cabeçalho ficava por fora da coluna e era cortada em quatro dos cinco separadores' },
  { v: '1.8.0', d: '02/09/2026', k: 'corrigido', a: 'A App', t: 'O avatar mudava de tamanho ao mudar de separador — 44 no Início e 36 nos outros' },
  { v: '1.8.0', d: '02/09/2026', k: 'novo', a: 'Tarefas', t: 'Uma tarefa apaga-se — e os pontos que ela já rendeu ficam com a criança' },
  { v: '1.8.0', d: '02/09/2026', k: 'corrigido', a: 'Tarefas', t: 'Toda a tarefa criada na app dizia «undefined» por baixo do título' },
  { v: '1.8.0', d: '02/09/2026', k: 'corrigido', a: 'Tarefas', t: 'Uma criança acrescentada à casa mostrava «NaN pt» na semanada' },
  { v: '1.8.0', d: '02/09/2026', k: 'corrigido', a: 'Tarefas', t: 'A folha do cofre de uma criança abria em branco' },
  { v: '1.8.0', d: '02/09/2026', k: 'novo', a: 'Compras', t: 'Um artigo apaga-se da lista — e os preços que a casa já registou para ele ficam' },
  { v: '1.8.0', d: '02/09/2026', k: 'corrigido', a: 'Compras', t: 'A lista deixava de abrir depois de a casa ter preços registados' },
  { v: '1.8.0', d: '02/09/2026', k: 'corrigido', a: 'Saúde', t: 'Marcar consulta abria um ecrã em branco' },
  { v: '1.8.0', d: '02/09/2026', k: 'alterado', a: 'Saúde', t: 'As especialidades médicas passaram a ser geridas num sítio só — em Marcar Consulta, onde aparecem' },
  { v: '1.8.0', d: '02/09/2026', k: 'corrigido', a: 'Saúde', t: 'Apagar uma especialidade pergunta primeiro, e diz que as consultas já marcadas com ela ficam' },
  { v: '1.8.0', d: '02/09/2026', k: 'corrigido', a: 'Saúde', t: 'O botão de apagar uma especialidade era menor do que o mínimo para o dedo' },
  { v: '1.8.0', d: '02/09/2026', k: 'corrigido', a: 'Saúde', t: 'Renomear uma especialidade trocava o nome na lista e deixava as consultas a apontar para um nome que já não existia' },
  { v: '1.8.0', d: '02/09/2026', k: 'corrigido', a: 'Saúde', t: 'Marcar consulta não punha nada na ficha — o ecrã dizia «Use Marcar Consulta para a primeira» e usá-lo não punha lá nada' },
  { v: '1.8.0', d: '02/09/2026', k: 'corrigido', a: 'Saúde', t: 'A consulta de uma criança aparecia na agenda das outras crianças, e a de um adulto aparecia ao outro' },
  { v: '1.8.0', d: '02/09/2026', k: 'corrigido', a: 'Saúde', t: 'Marcar consulta deixava escolher o outro adulto, cuja ficha não se pode ver' },
  { v: '1.8.0', d: '03/09/2026', k: 'novo', a: 'Saúde', t: 'Médico ou clínica ao marcar uma consulta — o nome passa a aparecer na ficha, no histórico e no PDF exportado' },
  { v: '1.8.0', d: '03/09/2026', k: 'novo', a: 'Saúde', t: 'Nota ao marcar uma consulta, para o que é preciso levar ou saber' },
  { v: '1.8.0', d: '03/09/2026', k: 'novo', a: 'Saúde', t: 'Marcar uma consulta diz quem a vai ver, antes de a marcar' },
  { v: '1.8.0', d: '03/09/2026', k: 'alterado', a: 'Saúde', t: 'O botão passou a «Marcar e Pôr na Agenda», e o «Gerir» das especialidades está ao lado do título' },
  { v: '1.8.0', d: '03/09/2026', k: 'corrigido', a: 'Saúde', t: 'O cartão de uma consulta não abria — «Resolvida», «Pendente», as notas e as receitas eram inalcançáveis' },
  { v: '1.8.0', d: '03/09/2026', k: 'corrigido', a: 'Saúde', t: 'Uma criança recebia a sua própria ficha do servidor; era só a interface a esconder-lha' },
  { v: '1.8.0', d: '03/09/2026', k: 'novo', a: 'Saúde', t: 'As consultas passam a ficar no servidor da casa — e só nele, nunca num servidor fora de casa' },
  { v: '1.8.0', d: '03/09/2026', k: 'alterado', a: 'Saúde', t: 'O dia e a hora de uma consulta passaram a um só campo, e a hora escolhe-se em vez de se escrever' },
  { v: '1.8.0', d: '03/09/2026', k: 'novo', a: 'Saúde', t: 'Anexar um exame, uma receita ou um relatório a uma consulta' },
  { v: '1.8.0', d: '03/09/2026', k: 'novo', a: 'Saúde', t: 'Arquivar uma consulta — sai da lista, não se apaga, e volta com um toque' },
  { v: '1.8.0', d: '03/09/2026', k: 'novo', a: 'Saúde', t: 'Fotografar o exame ou a receita, e a fotografia fica guardada no servidor da casa' },
  { v: '1.8.0', d: '03/09/2026', k: 'novo', a: 'Saúde', t: 'Um anexo que ainda só existe no telemóvel diz «só aqui», em vez de parecer guardado' },
  { v: '1.8.0', d: '02/09/2026', k: 'corrigido', a: 'Gestão da Casa', t: 'As abas tinham espaços mortos entre elas, e um toque ali não acertava em nenhuma' },
  { v: '1.8.0', d: '02/09/2026', k: 'corrigido', a: 'Gestão da Casa', t: 'A faixa de abas cortava a última no telemóvel — «Especialidades» perdia o fim da palavra' },
  // ── 1.7.0 ─────────────────────────────────────────────────────────────────
  { v: '1.7.0', d: '01/09/2026', k: 'corrigido', a: 'A App', t: 'A data era 20 de agosto, sempre — o cabeçalho, os prazos e as garantias contavam a partir daí' },
  { v: '1.7.0', d: '01/09/2026', k: 'corrigido', a: 'Início', t: '«Bom dia» aparecia a qualquer hora, e uma tarefa das 18:00 dizia sempre «falta 3h30»' },
  { v: '1.7.0', d: '01/09/2026', k: 'alterado', a: 'Perfil', t: 'Três esquemas de cor novos — Rosa, Menta e Cinza — com cabeçalhos mais claros' },
  { v: '1.7.0', d: '01/09/2026', k: 'alterado', a: 'Perfil', t: 'A bola do esquema mostra as duas cores separadas na diagonal' },
  { v: '1.7.0', d: '01/09/2026', k: 'novo', a: 'Agenda', t: 'A autorização da agenda da Google liga-se uma vez e fica — deixou de a pedir a cada sessão' },
  { v: '1.7.0', d: '01/09/2026', k: 'corrigido', a: 'Entrada', t: 'O servidor em baixo dizia que a Google não estava configurada; agora diz o que é' },
  { v: '1.7.0', d: '01/09/2026', k: 'corrigido', a: 'Dinheiro', t: 'Abrir o mês punha sempre «Setembro», qualquer que fosse o mês' },
  { v: '1.7.0', d: '01/09/2026', k: 'corrigido', a: 'Tarefas', t: '«Cofre do Mia» — o artigo passa a acompanhar o género de cada membro' },

  // ── 1.6.0 ─────────────────────────────────────────────────────────────────
  { v: '1.6.0', d: '31/08/2026', k: 'novo', a: 'Agenda', t: 'Eventos editam-se e apagam-se, e vão para a agenda da Google nos dois sentidos' },
  { v: '1.6.0', d: '31/08/2026', k: 'novo', a: 'Agenda', t: 'Visibilidade com três níveis: toda a família, só os adultos, ou só eu' },
  { v: '1.6.0', d: '31/08/2026', k: 'corrigido', a: 'Agenda', t: 'Guardar um evento não fazia nada — gravava num campo que nenhum ecrã lê' },
  { v: '1.6.0', d: '31/08/2026', k: 'novo', a: 'Saúde', t: 'Exportar fichas em PDF: uma consulta, uma especialidade, ou tudo' },
  { v: '1.6.0', d: '31/08/2026', k: 'novo', a: 'Saúde', t: 'O PDF pode seguir por correio para outro adulto da casa' },
  { v: '1.6.0', d: '31/08/2026', k: 'novo', a: 'Compras', t: 'O preço escreve-se no corredor, e a ida seguinte já o sabe' },
  { v: '1.6.0', d: '31/08/2026', k: 'novo', a: 'Compras', t: 'A lista diz em que loja sai mais barata, sobre os artigos que conhece nas duas' },
  { v: '1.6.0', d: '31/08/2026', k: 'novo', a: 'A App', t: 'Instala-se no telemóvel a partir do navegador, sem loja de aplicações' },
  { v: '1.6.0', d: '31/08/2026', k: 'novo', a: 'A App', t: 'Datas escrevem-se à mão ou escolhem-se no calendário, em todos os ecrãs' },
  { v: '1.6.0', d: '31/08/2026', k: 'alterado', a: 'A App', t: 'Uma secção sem nada mostra um aviso, em vez de um título a apontar para o vazio' },
  { v: '1.6.0', d: '31/08/2026', k: 'alterado', a: 'Início', t: 'Tocar num evento ou numa tarefa leva ao ecrã dele, já aberto' },
  { v: '1.6.0', d: '31/08/2026', k: 'corrigido', a: 'Entrada', t: 'Entrar com a conta Google — três defeitos, nenhum na configuração' },
  { v: '1.6.0', d: '31/08/2026', k: 'corrigido', a: 'Dinheiro', t: 'Uma casa nova já não herdava o orçamento da família de demonstração' },

  // ── 1.5.0 ─────────────────────────────────────────────────────────────────
  { v: '1.5.0', d: '30/08/2026', k: 'novo', a: 'Gestão da Casa', t: 'A casa configura-se: nome, membros, papéis e quem sai' },
  { v: '1.5.0', d: '30/08/2026', k: 'novo', a: 'Gestão da Casa', t: 'Renomear um membro leva com ele as tarefas, as despesas e o cofre' },
  { v: '1.5.0', d: '30/08/2026', k: 'alterado', a: 'A App', t: 'A casa deixou de ser quatro nomes escritos no código' },

  { v: '1.4.0', d: '25/08/2026', k: 'novo', a: 'Documentação', t: 'Registo de versões e Como funciona, gerados deste registo' },
  { v: '1.4.0', d: '25/08/2026', k: 'novo', a: 'Saúde', t: 'Ficha por membro com episódios, anexos e notas' },
  { v: '1.4.0', d: '25/08/2026', k: 'novo', a: 'Saúde', t: 'Especialidades geridas na Gestão da Casa' },
  { v: '1.4.0', d: '25/08/2026', k: 'alterado', a: 'Compras', t: 'Listas acima de 5 linhas paginam; 10 por página no modo de loja' },
  { v: '1.4.0', d: '25/08/2026', k: 'alterado', a: 'Perfil', t: 'Aspeto e Esquema de Cor num só bloco, com três ícones' },
  { v: '1.4.1', d: '25/08/2026', k: 'alterado', a: 'Perfil', t: 'Gestão da Casa e Saúde com ícones próprios: houseGear e heartPulse' },
  { v: '1.4.1', d: '25/08/2026', k: 'novo', a: 'A App', t: 'Marca da casa no arranque, no ecrã de entrada e no resumo diário' },
  { v: '1.4.1', d: '25/08/2026', k: 'alterado', a: 'Gestão da Casa', t: 'Divisão das despesas passou a alternador' },
  { v: '1.4.1', d: '25/08/2026', k: 'alterado', a: 'Entrada', t: 'Painéis de vidro passaram de preto a Storm Blue — a cor do cabeçalho onde se entra' },
  { v: '1.4.1', d: '26/08/2026', k: 'alterado', a: 'Perfil', t: 'Escala de espaçamento única (2/4/8/16/24) e entradas da casa num só contentor' },
  { v: '1.4.2', d: '26/08/2026', k: 'corrigido', a: 'Gestão da Casa', t: 'PIN sem valor de fábrica, definido por um adulto e nunca mostrado em claro' },
  { v: '1.4.2', d: '26/08/2026', k: 'alterado', a: 'Gestão da Casa', t: 'Membros: a linha abre a ficha, com PIN e papel como linhas dentro dela' },
  { v: '1.4.2', d: '26/08/2026', k: 'corrigido', a: 'Gestão da Casa', t: 'Cinco tentativas de PIN erradas bloqueiam o perfil por um minuto' },
  { v: '1.4.1', d: '26/08/2026', k: 'corrigido', a: 'Perfil', t: 'Documentação passou a linha do bloco A App e os Dados' },
  { v: '1.4.1', d: '25/08/2026', k: 'alterado', a: 'Gestão da Casa', t: 'Concluir removido — a folha grava ao toque e fecha pelo ✕ do cabeçalho' },
  { v: '1.4.1', d: '25/08/2026', k: 'alterado', a: 'Gestão da Casa', t: 'Valor do ponto livre entre 0,01 e 5,00 €; semanada em qualquer dia da semana' },
  { v: '1.4.0', d: '25/08/2026', k: 'corrigido', a: 'Agenda', t: 'Consultas da Saúde passam a aparecer na Agenda de Hoje' },
  { v: '1.4.0', d: '25/08/2026', k: 'corrigido', a: 'Início', t: 'Rodapé desaparecia em algumas janelas — a raiz fechava cedo' },
  { v: '1.4.0', d: '25/08/2026', k: 'corrigido', a: 'Perfil', t: 'Subtítulo do cabeçalho ilegível nos esquemas mais claros' },
  { v: '1.3.0', d: '24/08/2026', k: 'novo', a: 'Dinheiro', t: 'Registar Despesa fora das compras, com envelope e divisão' },
  { v: '1.3.0', d: '24/08/2026', k: 'novo', a: 'Dinheiro', t: 'Fecho do mês guarda o que foi gasto por envelope' },
  { v: '1.3.0', d: '24/08/2026', k: 'novo', a: 'Tarefas', t: 'Prazo com aviso, e urgência que ordena a lista' },
  { v: '1.3.0', d: '24/08/2026', k: 'alterado', a: 'Gestão da Casa', t: 'Papéis editáveis, com validação das transições possíveis' },
  { v: '1.3.0', d: '24/08/2026', k: 'alterado', a: 'Perfil', t: 'Terminar sessão passou a ícone no cabeçalho da folha' },
  { v: '1.2.0', d: '22/08/2026', k: 'novo', a: 'Compras', t: 'Carrinho, últimas 10 compras e preço habitual de cada artigo' },
  { v: '1.2.0', d: '22/08/2026', k: 'novo', a: 'Compras', t: 'Lojas com a sua própria ordem de corredor' },
  { v: '1.2.0', d: '22/08/2026', k: 'alterado', a: 'Compras', t: 'Aba Todos no modo de loja, para não andar secção a secção' },
  { v: '1.2.0', d: '22/08/2026', k: 'alterado', a: 'Dinheiro', t: 'Valores escritos à mão em vez de montantes fixos' },
  { v: '1.1.0', d: '21/08/2026', k: 'novo', a: 'Equipamentos', t: 'Compra, fatura, garantia e manutenções agendadas' },
  { v: '1.1.0', d: '21/08/2026', k: 'novo', a: 'Gestão da Casa', t: 'Rendimento, semanada, divisão e envelopes, só para quem administra' },
  { v: '1.1.0', d: '21/08/2026', k: 'novo', a: 'Tarefas', t: 'Modo criança com PIN: só as suas tarefas e o seu cofre' },
  { v: '1.0.0', d: '20/08/2026', k: 'novo', a: 'Início', t: 'Cinco separadores: Início, Dinheiro, Tarefas, Compras e Agenda' },
  { v: '1.0.0', d: '20/08/2026', k: 'novo', a: 'Agenda', t: 'Calendário com mês expansível e visibilidade por evento' },
  { v: '1.0.0', d: '20/08/2026', k: 'novo', a: 'Perfil', t: 'Entrada com conta Google, dados guardados no dispositivo' },
];

// Novo / Alterado / Corrigido. As cores vêm do tema em quem desenha.
export const TIPOS = {
  novo:      'Novo',
  alterado:  'Alterado',
  corrigido: 'Corrigido',
};
