/**
 * Os doze ecrãs que nenhuma prova desenhava.
 *
 * Havia 24 ecrãs e folhas. Doze eram montados por alguma prova; os outros doze
 * só eram LIDOS como texto — provas que verificam que o código diz certas
 * coisas, e que passam com a árvore partida. Um `</View>` a mais, um `map`
 * sobre `undefined`, um ícone com nome errado: nada disso aparece a quem lê o
 * ficheiro, e aparece a quem o desenha.
 *
 * Isto não verifica o que eles dizem — as provas de conteúdo estão noutros
 * ficheiros. Verifica que EXISTEM a correr, com uma casa por estrear e com uma
 * casa cheia, que são os dois estados em que uma app familiar vive.
 */
const React = require('react');
const TestRenderer = require('react-test-renderer');
const { SafeAreaProvider } = require('react-native-safe-area-context');

// A camada do servidor é substituída: o pacote `pocketbase` é ESM e o Jest não
// o parseia, portanto qualquer ecrã que o arraste nem chega a montar.
jest.mock('../src/pocketbase', () => ({
  estaLigado: () => false,
  ligado: false,
  auth: { valida: () => false, membro: () => null,
    provedores: async () => ({ alcancavel: false, semServidor: true, lista: [] }) },
  ler: {}, escrever: {},
  google: {
    disponivel: () => false, porLigar: () => false, verificar: async () => false,
    eventos: async () => [], criarEvento: async () => 'id', atualizarEvento: async () => {},
    apagarEvento: async () => {}, ligar: async () => false,
  },
  sessaoPronta: async () => false,
}));

const { StoreProvider, useStore } = require('../src/store');
const { buildTheme } = require('../src/theme');

const MARGENS = {
  frame: { x: 0, y: 0, width: 402, height: 874 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const junta = (n) => {
  if (n === null || n === undefined || n === false) return '';
  if (typeof n === 'string' || typeof n === 'number') return String(n);
  if (Array.isArray(n)) return n.map(junta).join(' ');
  return junta(n.children || (n.props && n.props.children) || null);
};

// Uma casa a sério, com gente, uma tarefa, um artigo e um equipamento — para
// os ecrãs terem o que desenhar em vez de caírem sempre no aviso de vazio.
const CASA = {
  membros: {
    'Rita': { initial: 'R', email: 'rita@exemplo.pt', fem: true },
    'Tomás': { initial: 'T', email: 'tomas@exemplo.pt' },
    'Léo': { initial: 'L', kid: true },
  },
  roles: { 'Rita': 'admin', 'Tomás': 'adulto', 'Léo': 'crianca' },
};

const montar = (Ecra, props = {}, casa = null) => {
  let arvore = null;
  const Envolve = () => {
    const st = useStore();
    // A casa entra num efeito e o ecrã só se desenha depois: mudar o estado da
    // loja A MEIO de um desenho (era um `useMemo`) dava o aviso do React
    // «Cannot update a component while rendering a different component».
    const [pronto, setPronto] = React.useState(false);
    React.useLayoutEffect(() => { if (casa) st.set(casa); setPronto(true); }, []);
    if (!pronto) return null;
    return React.createElement(Ecra, {
      t: buildTheme(0, false), user: 'Rita',
      onClose: () => {}, onBack: () => {}, go: () => {},
      onSaude: () => {}, onEquip: () => {}, onFicha: () => {},
      onAbrirFicha: () => {}, onMarcar: () => {}, onMarcado: () => {},
      onConfirm: () => {}, onLogout: () => {}, setKidTab: () => {},
      ...props,
    });
  };
  TestRenderer.act(() => {
    arvore = TestRenderer.create(
      React.createElement(SafeAreaProvider, { initialMetrics: MARGENS },
        React.createElement(StoreProvider, null, React.createElement(Envolve))));
  });
  const t = junta(arvore.toJSON());
  TestRenderer.act(() => arvore.unmount());
  return t;
};

// [nome, módulo, propriedades próprias]
const ECRAS = [
  ['Saúde',              '../src/screens/Saude', {}],
  ['Equipamentos',       '../src/screens/Equipamentos', {}],
  ['Documentação',       '../src/screens/Documentacao', {}],
  ['Modo Compras',       '../src/screens/ModoCompras', {}],
  ['Ficha de Saúde',     '../src/screens/FichaSaude', { member: 'Léo' }],
  ['Cofre',              '../src/sheets/Cofre', { kid: 'Léo' }],
  ['Nova Tarefa',        '../src/sheets/NovaTarefa', {}],
  ['Novo Artigo',        '../src/sheets/NovoArtigo', {}],
  // A ementa da semana (11/09/2026): a folha do jantar de um dia e a do prato novo.
  // As contas fixas (12/09/2026): a folha de criar e a de gerir uma conta.
  ['Nova Conta Fixa',    '../src/sheets/NovaContaFixa', {}],
  ['Campos da Conta Fixa', '../src/sheets/CamposContaFixa', { form: { nome: 'Renda', valor: 850, dia: 1, envelope: 'Casa & contas', quemPaga: null }, onChange: () => {} }],
  ['Gerir Conta Fixa',   '../src/sheets/GerirContaFixa', { conta: { id: 'cf-1', nome: 'Renda', valor: 850, dia: 1, envelope: 'Casa & contas', quemPaga: null, paga: false, vence: 'd2026-08-01', dias: -19 }, onApagar: () => {} }],
  ['Importar da Google', '../src/sheets/ImportarGoogle', {}],
  // Os contratos e as renovações (12/09/2026): a folha de criar, os campos e a ficha.
  // A ficha de emergência da criança (12/09/2026).
  ['Ficha de Emergência', '../src/sheets/FichaEmergencia', { member: 'Léo' }],
  // A troca de tarefas entre irmãos (12/09/2026): a folha de propor.
  ['Propor Troca',        '../src/sheets/ProporTroca', { kid: 'Léo' }],
  // A lista partilhada com quem não tem a app (12/09/2026): a folha do endereço.
  ['Partilhar Lista',     '../src/sheets/PartilharLista', { user: 'Rita' }],
  // O extracto do mês (17/09/2026): cada movimento, o arquivo e o PDF.
  ['Extracto do Mês',     '../src/sheets/ExtractoDoMes', { extractos: [{ idServidor: null, inicio: 'd2026-08-01', fechadoEm: null, aberto: true, nome: 'Agosto de 2026', entrou: 2020, saiu: 12, sobrou: 2008, movimentos: [{ chave: 'despesa:d1', especie: 'despesa', data: '2026-08-05', quem: 'Léo', titulo: 'Continente', detalhe: 'Mercearia', valor: -12, saldo: 2008 }, { chave: 'mes:m8', especie: 'rendimento', data: '2026-08-01', quem: null, titulo: 'Rendimento do mês', detalhe: 'abertura', valor: 2020, saldo: 2020 }] }] }],
  // A medicação a partir da receita (12/09/2026): a folha das tomas.
  ['Tomas da Receita',   '../src/sheets/TomasDaReceita', { record: { id: 'h2', member: 'Léo', day: 'd2026-08-08' }, recipe: { id: 'rx-1', name: 'Ferro 30 mg', frequency: 1, durationDays: 14, boxSize: 20 } }],
  // A pesquisa global (13/09/2026): os resultados no lugar do conteúdo do Início.
  ['Resultados da Pesquisa', '../src/screens/Resultados', { termo: 'li', itens: [{ area: 'Tarefas', titulo: 'Levar o lixo', sub: 'Léo', texto: 'levar o lixo · leo', ordem: '', destino: { tab: 'tarefas', id: 'lixo' } }], onAbrir: () => {}, onSugerir: () => {} }],
  ['Novo Contrato',      '../src/sheets/NovoContrato', {}],
  ['Campos do Contrato', '../src/sheets/CamposContrato', { form: { nome: 'Seguro', fornecedor: 'Fidelidade', renovaEm: '', fidelizacaoAte: '', responsavel: null }, onChange: () => {} }],
  ['Ficha do Contrato',  '../src/sheets/FichaContrato', { contrato: { id: 'ct-1', nome: 'Seguro do carro', fornecedor: 'Fidelidade', renovaEm: '12/09/2026', fidelizacaoAte: '', responsavel: null, dias: 23 } }],
  // A folha de uma ida às compras (18/09/2026): o que se comprou, com um visto
  // por artigo, e o botão que acrescenta o que ficou marcado à lista de hoje.
  // O IRS do ano e as camadas da Agenda (21/12/2026).
  ['IRS do Ano',         '../src/sheets/IrsDoAno', { anoInicial: 2026 }],
  ['Camadas da Agenda',  '../src/sheets/CamadasDaAgenda', {}],
  ['Aviso de Aniversário', '../src/sheets/AvisoDeAniversario', { user: 'Rita', aniversario: { id: 'aniv-avo', nome: 'Avó Teresa', dia: 'd2026-12-27', ano: 2026, faltam: 6, idade: 80 } }],
  ['Contactos da Casa',  '../src/sheets/ContactosDaCasa', { user: 'Rita' }],
  ['Novo Aniversário',   '../src/sheets/NovoAniversario', { user: 'Rita', onVoltar: () => {} }],
  // O formulário do despacho, aberto num ano que ainda não existe (21/12/2026).
  ['Ano Letivo',         '../src/sheets/CamadasDaAgenda', { abrirAno: '2027/28' }],
  // A semana de uma criança, para rever de uma vez (21/12/2026).
  // Produtos e Preços (21/12/2026).
  ['Produtos e Preços', '../src/sheets/ProdutosEPrecos', {}],
  // A folha de arranque depois de Começar de Zero (23/12/2026).
  ['Vamos Preparar a Casa', '../src/sheets/ArranqueDaCasa', { onEnvelopes: () => {}, onFechar: () => {} }],
  ['Começar de Zero (quem pede)', '../src/sheets/PedidoDeLimpeza', { user: 'Rita', modo: 'pede', aviso: 'Apaga os dados.', onApagar: () => {}, onFechar: () => {} }],
  ['Apagar os Dados da Casa (quem confirma)', '../src/sheets/PedidoDeLimpeza', { user: 'Tomás', modo: 'confirma', aviso: 'Apaga os dados.', pedidoInicial: { por: 'Rita', desde: 1798000000000, ate: 1798001800000, confirmados: ['Rita'], faltam: ['Tomás'] }, onFechar: () => {} }],
  ['Semana da Criança',  '../src/sheets/RevisaoDaSemana', { kid: 'Léo' }],
  ['Ida às Compras',     '../src/sheets/IdaAsCompras', { ida: { at: Date.parse('2026-08-31T18:00:00Z'), store: 'Continente de Belém', who: 'António', items: 4, total: 62.4, artigos: [{ rotulo: 'Leite meio-gordo', corredor: 'Laticínios' }, { rotulo: 'Pão de forma', corredor: 'Padaria' }] } }],
];

describe('montam com uma casa a sério', () => {
  it.each(ECRAS)('%s', (nome, modulo, props) => {
    const t = montar(require(modulo).default, props, CASA);
    expect(typeof t).toBe('string');
    expect(t.length).toBeGreaterThan(0);
  });
});

describe('e montam com a casa por estrear', () => {
  // ⚠ É o estado em que a app é vista pela primeira vez, e o menos testado:
  // listas vazias, sem membros além de quem entrou, sem histórico nenhum.
  const VAZIA = {
    membros: { 'Rita': { initial: 'R', fem: true } },
    roles: { 'Rita': 'admin' },
    clearedSeeds: true,
    newTasks: [], newItems: [], newEquip: [], health: [], shopHistory: [],
    done: {}, urg: {}, due: {}, status: {}, vaultMoves: [],
  };

  it.each(ECRAS)('%s', (nome, modulo, props) => {
    expect(() => montar(require(modulo).default, props, VAZIA)).not.toThrow();
  });
});

describe('nenhum deles escreve «undefined» ou «NaN» no ecrã', () => {
  // O sintoma clássico de um campo que não existe naquela casa. Não rebenta —
  // aparece, e fica lá. Foi assim que se descobriu o «António · undefined» das
  // tarefas, e por isso vale a pena perguntá-lo a todos.
  //
  // ⚠ O que está entre ASPAS ANGULARES não conta.
  //
  // A Documentação cita as palavras de propósito: a entrada do registo diz
  // «Toda a tarefa criada na app dizia «undefined» por baixo do título», que é
  // exactamente o que a família viu. Esta prova bateu nisso — e a saída não é
  // dispensar o ecrã da verificação nem reescrever a frase para pior, é
  // distinguir o que a app CUSPIU do que ela CITA.
  const semCitacoes = (t) => t.replace(/«[^»]*»/g, '«…»');

  it.each(ECRAS)('%s', (nome, modulo, props) => {
    const t = semCitacoes(montar(require(modulo).default, props, CASA));
    expect(t).not.toMatch(/\bundefined\b/);
    expect(t).not.toMatch(/\bNaN\b/);
    expect(t).not.toMatch(/\bInfinity\b/);
  });

  it('⚠ e a rede continua a apanhar o que NÃO está citado', () => {
    // Sem isto, o `semCitacoes` podia estar a engolir tudo e ninguém repara.
    expect(semCitacoes('António · undefined')).toContain('undefined');
    expect(semCitacoes('dizia «undefined» por baixo')).not.toContain('undefined');
    expect(semCitacoes('0 pt e NaN pt')).toContain('NaN');
  });
});

// ── As folhas que precisam de dados de fora ─────────────────────────────────

describe('o Carrinho', () => {
  const Carrinho = require('../src/sheets/Carrinho').default;
  const ARTIGOS = [
    { id: 'a1', s: 0, label: 'Maçã · 1 kg', est: 3.4 },
    { id: 'a2', s: 1, label: 'Leite · 6 un.', est: 5.1 },
  ];

  it('monta com o carrinho cheio', () => {
    const t = montar(Carrinho, {
      doneItems: ARTIGOS, items: ARTIGOS, cart: 8.5, pago: (i) => i.est,
      store: 'Pingo Doce', who: 'Rita',
    }, CASA);
    expect(t.length).toBeGreaterThan(0);
    expect(t).not.toMatch(/\bundefined\b/);
    expect(t).not.toMatch(/\bNaN\b/);
  });

  it('⚠ e com o carrinho VAZIO — fechar a conta sem nada é um caminho real', () => {
    // Quem abre a loja e desiste passa por aqui.
    const t = montar(Carrinho, {
      doneItems: [], items: [], cart: 0, pago: (i) => i.est, store: null, who: 'Rita',
    }, CASA);
    expect(t).not.toMatch(/\bundefined\b/);
    expect(t).not.toMatch(/\bNaN\b/);
  });
});

describe('a Ficha de Equipamento', () => {
  const Ficha = require('../src/sheets/FichaEquipamento').default;
  const EQUIP = {
    id: 'e1', name: 'Máquina de lavar', cat: 'Eletrodomésticos',
    brand: 'Bosch', bought: '12/03/2024', warrantyYears: 2,
  };

  it('monta com um equipamento', () => {
    const t = montar(Ficha, { equip: EQUIP }, CASA);
    expect(t).toContain('Máquina de lavar');
    expect(t).not.toMatch(/\bundefined\b/);
  });

  it('⚠ e um equipamento sem garantia nem fatura não escreve «undefined»', () => {
    const t = montar(Ficha, { equip: { id: 'e2', name: 'Torradeira' } }, CASA);
    expect(t).toContain('Torradeira');
    expect(t).not.toMatch(/\bundefined\b/);
    expect(t).not.toMatch(/\bNaN\b/);
  });
});

describe('o modo criança', () => {
  const KidApp = require('../src/KidApp').default;

  it('monta para uma criança da casa', () => {
    const t = montar(KidApp, { kid: 'Léo', kidTab: 'tarefas' }, CASA);
    expect(t.length).toBeGreaterThan(0);
    expect(t).not.toMatch(/\bundefined\b/);
    expect(t).not.toMatch(/\bNaN\b/);
  });

  it('⚠ e não deixa escapar uma palavra de orçamento (INVARIANTE #3)', () => {
    // A prova de leitura garante que o ficheiro não IMPORTA os ecrãs de
    // dinheiro. Esta garante que o que sai desenhado também não os nomeia.
    const t = montar(KidApp, { kid: 'Léo', kidTab: 'tarefas' }, CASA);
    for (const palavra of ['Envelope', 'Orçamento', 'Rendimento', 'Semanada por pagar']) {
      expect(t).not.toContain(palavra);
    }
  });
});

describe('e nenhum ecrã volta a ficar sem ser desenhado', () => {
  // A lista de cima envelhece sozinha: um ecrã novo entra em `src/screens` e
  // ninguém se lembra de o acrescentar aqui. Esta prova conta-os.
  const fs = require('fs');
  const path = require('path');
  const raiz = path.join(__dirname, '..');

  // ⚠ E o título não diz um número. Dizia «todos os 24», e um ecrã novo fazia
  // falhar a leitura do título antes de a prova falhar por bem: quem contava
  // 25 mudava o 24 e ficava a pensar que era isso. A propriedade é «nenhum
  // fica de fora», e o número é a contagem de hoje.
  it('todos são montados por alguma prova', () => {
    const ecras = [];
    for (const d of ['src/screens', 'src/sheets']) {
      for (const f of fs.readdirSync(path.join(raiz, d))) {
        if (f.endsWith('.jsx')) ecras.push(`${d}/${f}`);
      }
    }
    ecras.push('src/KidApp.jsx');

    const provas = fs.readdirSync(path.join(raiz, '__tests__'))
      .map(f => fs.readFileSync(path.join(raiz, '__tests__', f), 'utf8')).join('\n');

    const fora = ecras.filter(f => !provas.includes(`'../${f.replace(/\.jsx$/, '')}'`));
    expect(fora).toEqual([]);
  });
});

// ── Os caminhos que só se percorrem com a casa em certo estado ──────────────
//
// ⚠ Três `ReferenceError` viveram escondidos porque as linhas que os continham
// só corriam assim: uma criança com cofre, uma consulta a marcar, preços já
// registados. Compilava, montava, e as provas passavam.

describe('a Saúde com a folha de marcar consulta aberta', () => {
  const Saude = require('../src/screens/Saude').default;

  it('⚠ o «Marcar Consulta» monta — rebentava com MEMBERS is not defined', () => {
    // O `MarcarConsulta` é outro componente no mesmo ficheiro, e não trazia o
    // quadro da casa. Abrir a folha dava ecrã branco.
    const t = montar(Saude, { marcarPara: 'Léo' }, CASA);
    expect(t.length).toBeGreaterThan(0);
    expect(t).not.toMatch(/\bundefined\b/);
  });
});

describe('as Compras com preços já registados', () => {
  const Compras = require('../src/screens/Compras').default;

  it('⚠ a linha dos preços conhecidos monta — o `plural` não estava importado', () => {
    // Só se desenha quando `conhecidos > 0`, ou seja quando a casa já comprou
    // alguma coisa. Numa casa por estrear nunca corria.
    const comPrecos = {
      ...CASA,
      clearedSeeds: true,
      newItems: [
        { id: 'a1', s: 0, label: 'Maçã reineta · 1,5 kg', est: 3.4 },
        { id: 'a2', s: 1, label: 'Leite meio-gordo · 6 un.', est: 5.1 },
      ],
      status: {}, precoPago: {},
      stores: ['Pingo Doce', 'Continente'],
      precos: [
        { artigo: 'maca reineta 1 5 kg', loja: 'Pingo Doce', valor: 3.29, dia: 'd2026-08-30' },
        { artigo: 'maca reineta 1 5 kg', loja: 'Continente', valor: 3.55, dia: 'd2026-08-24' },
        { artigo: 'leite meio gordo 6 un', loja: 'Pingo Doce', valor: 4.99, dia: 'd2026-08-30' },
      ],
    };
    const t = montar(Compras, {}, comPrecos);
    // ⚠ A prova só vale se ela CHEGAR à linha: a chave dos preços é o rótulo
    // normalizado (`maca reineta 1 5 kg`), e com uma chave inventada o
    // `conhecidos` fica a zero e a linha nunca se desenha. Foi o que
    // aconteceu à primeira, e a prova passava sem tocar no defeito.
    expect(t).toMatch(/artigos? com preço/);
    expect(t.length).toBeGreaterThan(0);
    expect(t).not.toMatch(/\bundefined\b/);
    expect(t).not.toMatch(/\bNaN\b/);
  });
});
