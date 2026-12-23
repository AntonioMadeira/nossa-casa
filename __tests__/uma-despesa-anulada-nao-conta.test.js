/**
 * UMA DESPESA ANULADA NÃO CONTA — e uma despesa «a meias» por engano desfaz-se
 * ==========================================================================
 *
 * 23/12/2026. «No Acertar Contas, se me enganar e ao submeter despesa estiver
 * "partilhar" não consigo desfazer.» A app não mostrava as despesas em lado
 * nenhum, e a coleção não edita nem apaga: corrigir é ANULAR e recriar.
 *
 * E a anulação estava feita só pela metade. Todos os sítios que somam despesas
 * tiravam a MARCA (`!d.anula_id`) e deixavam a ANULADA a contar — o gasto do
 * mês, o gasto por envelope, as contas pagas, o acerto, o extracto. A regra
 * passou a viver num sítio só, `src/despesas-que-contam.js`, e este guarda
 * ENUMERA o `src/` para que nenhum ficheiro volte a ler o `anula_id` por si.
 */
const fs = require('fs');
const path = require('path');
const React = require('react');
const TestRenderer = require('react-test-renderer');
const { SafeAreaProvider } = require('react-native-safe-area-context');

jest.mock('../src/pocketbase', () => ({
  estaLigado: () => false,
  auth: { valida: () => false, membro: () => null },
  ler: {},
  google: { disponivel: () => false, porLigar: () => false, verificar: async () => false },
}));
const { despesasQueContam, marcaQueAnula } = require('../src/despesas-que-contam');
const { extractosDe } = require('../src/extracto-do-mes');
const { StoreProvider, useStore } = require('../src/store');
const { buildTheme } = require('../src/theme');
const { EUR } = require('../src/format');
const Dinheiro = require('../src/screens/Dinheiro').default;

const RAIZ = path.join(__dirname, '..');
const ler = (p) => fs.readFileSync(path.join(RAIZ, p), 'utf8');
const semComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/[^\n]*/gm, '').replace(/\s\/\/[^\n]*/g, '');

const todosOsFicheiros = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
  const p = path.join(dir, e.name);
  if (e.isDirectory()) return todosOsFicheiros(p);
  return /\.(js|jsx)$/.test(e.name) ? [p] : [];
});

describe('a regra das despesas que contam', () => {
  const linhas = [
    { id: 'd1', valor: 40, divide_meias: true },
    { id: 'd1x', valor: 40, anula_id: 'd1' },           // a marca que anula d1
    { id: 'd1b', valor: 40, divide_meias: false },      // a cópia sem meias
    { id: 'd2', valor: 15 },
  ];

  it('tira a MARCA e a ANULADA — as duas metades', () => {
    expect(despesasQueContam(linhas).map(d => d.id)).toEqual(['d1b', 'd2']);
  });

  it('o gasto do mês não muda ao deixar de dividir: a cópia substitui a anulada', () => {
    const soma = (ls) => despesasQueContam(ls).reduce((n, d) => n + d.valor, 0);
    expect(soma(linhas)).toBe(soma([linhas[0], linhas[3]]));
  });

  it('a marca leva os campos obrigatórios e uma chave que faz a segunda colidir', () => {
    const m = marcaQueAnula({ id: 'abc', casa: 'c', envelope: 'e', valor: 12.5, pagador: 'r', data: '2026-12-20', divide_meias: true });
    expect(m).toMatchObject({ anula_id: 'abc', idem_key: 'anula:abc', valor: 12.5, envelope: 'e', pagador: 'r', casa: 'c', divide_meias: false });
  });

  it('o extracto deixa de mostrar a despesa anulada', () => {
    const casa = {
      meses: [{ id: 'm', mes: '2026-12-01', rendimento: 0, fechado_em: null }],
      envelopes: [{ id: 'e1', nome: 'Mercearia' }],
      despesas: [
        { id: 'd1', envelope: 'e1', valor: 40, data: '2026-12-20', pagador: 'r', divide_meias: true },
        { id: 'd1x', envelope: 'e1', valor: 40, data: '2026-12-20', pagador: 'r', anula_id: 'd1' },
        { id: 'd1b', envelope: 'e1', valor: 40, data: '2026-12-20', pagador: 'r' },
      ],
    };
    const chaves = extractosDe(casa, { r: 'Rita' })[0].movimentos.map(m => m.chave);
    expect(chaves).toEqual(['despesa:d1b']);
  });

  it('⚠ nenhum ficheiro do src/ lê o `anula_id` fora da regra', () => {
    const fora = todosOsFicheiros(path.join(RAIZ, 'src'))
      .filter(f => !f.endsWith('despesas-que-contam.js'))
      .filter(f => /\.anula_id\b/.test(semComentarios(fs.readFileSync(f, 'utf8'))))
      .map(f => path.relative(RAIZ, f));
    expect(fora).toEqual([]);
  });

  it('o sync usa a regra nas cinco somas e devolve a lista das partilhadas', () => {
    const sync = semComentarios(ler('src/sync.js'));
    expect(sync).toMatch(/const despesasValidas = despesasQueContam\(casa\.despesas\)/);
    expect(sync).not.toMatch(/for \(const d of casa\.despesas/);
    expect(sync).not.toMatch(/\(casa\.despesas \|\| \[\]\)\s*\.filter/);
    expect(sync).toMatch(/despesasQueContam\(linhas\)\.filter\(d => d\.nif_emitente\)/);
    expect(sync).toMatch(/export async function deixarDeDividir\(/);
    expect(sync).toMatch(/\n\s*despesasPartilhadas,\n/);
  });
});

describe('deixar de dividir, pela loja e pela folha', () => {
  const comMargens = (filho) => React.createElement(SafeAreaProvider,
    { initialMetrics: { frame: { x: 0, y: 0, width: 412, height: 915 },
                        insets: { top: 47, left: 0, right: 0, bottom: 34 } } }, filho);
  const montar = () => {
    let r = null, api = null;
    const Sonda = () => { api = useStore(); return null; };
    TestRenderer.act(() => {
      r = TestRenderer.create(comMargens(React.createElement(StoreProvider, null,
        React.createElement(React.Fragment, null,
          React.createElement(Sonda),
          React.createElement(Dinheiro, { t: buildTheme(1, false), user: 'Rita', go: () => {}, onEquip: () => {} })))));
    });
    return { r, loja: () => api };
  };
  const alvo = (r, label) => r.root.findAll(n => typeof n.type === 'string' && n.props
    && typeof n.props.accessibilityLabel === 'string'
    && (n.props.accessibilityLabel === label || n.props.accessibilityLabel.startsWith(`${label} — `))).pop();

  it('a despesa a meias entra na lista; deixar de a dividir tira-a do acerto e deixa o gasto', async () => {
    const { r, loja } = montar();
    const gastoAntes = loja().s.registered;
    TestRenderer.act(() => {
      loja().registarDespesa({ envelope: loja().envelopes[0].name, valor: 40, pagador: 'Rita', divideMeias: true });
    });
    expect(loja().s.despesasPartilhadas).toHaveLength(1);
    expect(loja().acerto.base).toBe(20);
    expect(loja().s.registered).toBe(gastoAntes + 40);

    // A folha mostra-a, com o «Não dividir».
    TestRenderer.act(() => { const a = alvo(r, 'Acertar Contas'); (a.props.onPress || a.props.onClick)(); });
    const botao = alvo(r, `Deixar de dividir a despesa de ${EUR(40)}`);
    expect(botao).toBeTruthy();
    TestRenderer.act(() => { (botao.props.onPress || botao.props.onClick)(); });
    const confirmar = alvo(r, 'Deixar de dividir');
    expect(confirmar).toBeTruthy();
    await TestRenderer.act(async () => { await (confirmar.props.onPress || confirmar.props.onClick)(); });

    expect(loja().s.despesasPartilhadas).toHaveLength(0);
    expect(loja().acerto.base).toBe(0);
    // O dinheiro saiu na mesma: o envelope e o gasto do mês ficam.
    expect(loja().s.registered).toBe(gastoAntes + 40);
  });
});
