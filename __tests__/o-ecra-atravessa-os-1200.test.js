/**
 * O filtro de pessoa e o dia escolhido passam de um ecrã ao outro (1.50.0,
 * 23/12/2026).
 *
 * Opção A de `design/o-ecra-atravessa-os-1200.dc.html`. Ao rodar um tablet (um
 * iPad tem 1366 deitado e 1024 de pé) ou estreitar a janela, a app troca o
 * ecrã do computador pelo do telemóvel. A página ficava — o separador já vivia
 * na raiz da app —, mas o filtro de pessoa e o dia da Agenda eram estado de
 * cada ecrã e perdiam-se: o Léo escolhido voltava a «Todos», e o dia 30
 * marcado voltava a hoje. Passaram para a raiz, ao lado do separador.
 *
 * Uma folha aberta continua a fechar-se ao trocar (opção B, por decidir).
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

const { StoreProvider } = require('../src/store');
const { buildTheme } = require('../src/theme');
const Tarefas = require('../src/screens/Tarefas').default;
const Agenda = require('../src/screens/Agenda').default;
const { dataDaChave, mesesEntre, semanasEntre } = require('../src/desktop/mesDaAgenda');

const RAIZ = path.join(__dirname, '..');
const ler = (p) => fs.readFileSync(path.join(RAIZ, p), 'utf8');
const T = buildTheme(1, false);

const comMargens = (filho) => React.createElement(SafeAreaProvider,
  { initialMetrics: { frame: { x: 0, y: 0, width: 402, height: 874 },
                      insets: { top: 47, left: 0, right: 0, bottom: 34 } } }, filho);
const montar = (Ecra, props) => {
  let r = null;
  TestRenderer.act(() => {
    r = TestRenderer.create(comMargens(React.createElement(StoreProvider, null, React.createElement(Ecra, props))));
  });
  const alvo = (label) => r.root.findAll(n => typeof n.type === 'string' && n.props
    && n.props.accessibilityLabel === label).pop();
  return {
    r, alvo,
    tocar: (label) => {
      const a = alvo(label);
      if (!a) throw new Error(`Sem alvo «${label}»`);
      TestRenderer.act(() => { (a.props.onPress || a.props.onClick)(); });
    },
    escolhido: (label) => {
      const a = alvo(label);
      return !!(a && a.props.accessibilityState && a.props.accessibilityState.selected);
    },
  };
};

describe('as contas', () => {
  it('a data de uma chave de dia', () => {
    const d = dataDaChave('d2026-12-30');
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 11, 30]);
    expect(dataDaChave(null)).toBeNull();
    expect(dataDaChave('30/12/2026')).toBeNull();
  });
  it('os meses entre dois dias, a atravessar o ano', () => {
    expect(mesesEntre(new Date(2026, 11, 23), new Date(2026, 11, 30))).toBe(0);
    expect(mesesEntre(new Date(2026, 11, 23), new Date(2027, 0, 4))).toBe(1);
    expect(mesesEntre(new Date(2026, 11, 23), new Date(2026, 9, 1))).toBe(-2);
  });
});

describe('as Tarefas do telemóvel usam o «Quem» do computador', () => {
  it('chegam com o Léo escolhido', () => {
    const e = montar(Tarefas, { t: T, user: 'Rita', quem: 'Léo', onQuem: () => {} });
    expect(e.escolhido('Todos')).toBe(false);
    expect(e.escolhido('Mostrar só as tarefas do Léo')).toBe(true);
  });
  it('sem ninguém escolhido, é «Todos»', () => {
    const e = montar(Tarefas, { t: T, user: 'Rita', quem: null, onQuem: () => {} });
    expect(e.escolhido('Todos')).toBe(true);
  });
  it('tocar em «Todos» limpa o filtro comum (null, como o computador o entende)', () => {
    const onQuem = jest.fn();
    const e = montar(Tarefas, { t: T, user: 'Rita', quem: 'Léo', onQuem });
    e.tocar('Todos');
    expect(onQuem).toHaveBeenCalledWith(null);
  });
  it('sem `onQuem` (as folhas que o computador monta) o filtro é deste ecrã só', () => {
    const e = montar(Tarefas, { t: T, user: 'Rita' });
    expect(e.escolhido('Todos')).toBe(true);
  });
});

describe('a Agenda do telemóvel usa o dia do computador', () => {
  it('um dia fora da semana de hoje abre o «Ver mês» nesse mês, com o dia escolhido', () => {
    const e = montar(Agenda, { t: T, user: 'Rita', dia: 'd2027-01-06', onDia: () => {} });
    expect(e.alvo('Ver semana')).toBeTruthy();          // o calendário do mês está aberto
    const seis = e.r.root.findAll(n => typeof n.type === 'string' && n.props
      && typeof n.props.accessibilityLabel === 'string' && n.props.accessibilityLabel.startsWith('6 de janeiro')).pop();
    expect(seis && seis.props.accessibilityState.selected).toBe(true);
  });
  it('sem dia, abre como sempre: a semana de hoje', () => {
    const e = montar(Agenda, { t: T, user: 'Rita', dia: null, onDia: () => {} });
    expect(e.alvo('Ver mês')).toBeTruthy();
  });
  it('tocar num dia escreve no dia comum', () => {
    const onDia = jest.fn();
    const e = montar(Agenda, { t: T, user: 'Rita', dia: null, onDia });
    const dia = e.r.root.findAll(n => typeof n.type === 'string' && n.props
      && /^(Seg|Ter|Qua|Qui|Sex|Sáb|Dom) \d+/.test(n.props.accessibilityLabel || '')).shift();
    TestRenderer.act(() => { (dia.props.onPress || dia.props.onClick)(); });
    expect(onDia).toHaveBeenCalledWith(expect.stringMatching(/^d\d{4}-\d{2}-\d{2}$/));
  });
});

describe('a raiz da app guarda os dois, e passa-os aos dois ecrãs', () => {
  const app = ler('App.jsx');
  const desk = ler('src/desktop/Desktop.jsx');
  it('o estado vive ao lado do separador, e recomeça com outra pessoa', () => {
    expect(app).toMatch(/const \[quem, setQuem\] = useState\(null\);\n\s+const \[diaDaAgenda, setDiaDaAgenda\] = useState\(null\);/);
    expect(app).toMatch(/useEffect\(\(\) => \{ setQuem\(null\); setDiaDaAgenda\(null\); \}, \[user\]\);/);
  });
  it('o computador recebe-os', () => {
    expect(app).toMatch(/quem=\{quem\} setQuem=\{setQuem\} diaDaAgenda=\{diaDaAgenda\} onDiaDaAgenda=\{setDiaDaAgenda\}/);
    expect(desk).toMatch(/const quem = props\.setQuem \? props\.quem : quemLocal;/);
    expect(desk).not.toMatch(/const \[quem, setQuem\] = useState\(null\);/);
  });
  it('o telemóvel recebe-os', () => {
    expect(app).toMatch(/quem=\{quem\} onQuem=\{setQuem\} dia=\{diaDaAgenda\} onDia=\{setDiaDaAgenda\} \/> : null\}/);
  });
  it('o computador abre na semana e no mês do dia, e marca-o', () => {
    expect(desk).toMatch(/useState\(diaInicial \? semanasEntre\(hojeD, diaInicial\) : 0\)/);
    expect(desk).toMatch(/useState\(diaInicial \? mesesEntre\(hojeD, diaInicial\) : 0\)/);
    expect(desk).toMatch(/const marcado = onDia \? dia : marcadoLocal;/);
  });
  it('a conta das semanas é a mesma dos dois lados', () => {
    expect(semanasEntre(new Date(2026, 11, 23), dataDaChave('d2026-12-30'))).toBe(1);
  });
});
