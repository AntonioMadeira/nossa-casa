/**
 * O visual novo (04/12/2026) — liga-se no Perfil, e só muda o que promete.
 *
 * O desenho é o de `design/nova-casa.dc.html`: cabeçalho claro com o título
 * grande, rodapé em pílula com o «+» da ação do ecrã, e o Início a abrir com o
 * «Agora» e o que pode gastar hoje. O de sempre continua a ser o predefinido.
 *
 * Isto prova as contas novas (`src/visual-novo.js`), que o Início só as mostra
 * com o visual ligado, que a escolha se guarda por pessoa, e que o rodapé novo
 * continua a ser o último filho da raiz (INVARIANTE #1).
 */
const React = require('react');
const TestRenderer = require('react-test-renderer');
const fs = require('fs');
const path = require('path');
const { SafeAreaProvider } = require('react-native-safe-area-context');
const { StoreProvider, useStore } = require('../src/store');
const { buildTheme } = require('../src/theme');
const Inicio = require('../src/screens/Inicio').default;
const { agoraOuASeguir, podeGastarHoje, daquiA } = require('../src/visual-novo');

const RAIZ = path.join(__dirname, '..');
const as = (h, m) => new Date(2026, 11, 4, h, m);

describe('o «Agora»', () => {
  const ev = [
    { id: 'a', title: 'Escola', time: '08:30' },
    { id: 'b', title: 'Natação', time: '17:00' },
    { id: 'c', title: 'Jantar', time: '20:15' },
    { id: 'd', title: 'Anos da avó', time: '00:00' },
    { id: 'e', title: 'Sem hora' },
  ];

  it('um evento que começou há menos de uma hora está a decorrer', () => {
    const r = agoraOuASeguir(ev, as(17, 40));
    expect(r.tipo).toBe('agora');
    expect(r.evento.id).toBe('b');
    expect(r.faltam).toBe(20);
    expect(r.fracao).toBeCloseTo(40 / 60);
  });

  it('entre dois eventos, o próximo — com quanto falta', () => {
    const r = agoraOuASeguir(ev, as(18, 30));
    expect(r).toEqual(expect.objectContaining({ tipo: 'a-seguir', faltam: 105 }));
    expect(r.evento.id).toBe('c');
  });

  it('os do dia todo e os sem hora não têm «agora»; depois do último, nada', () => {
    expect(agoraOuASeguir(ev, as(23, 0))).toBeNull();
    expect(agoraOuASeguir([{ id: 'd', title: 'x', time: '00:00' }], as(0, 10))).toBeNull();
  });

  it('«daqui a» diz minutos e horas', () => {
    expect(daquiA(20)).toBe('daqui a 20 min');
    expect(daquiA(60)).toBe('daqui a 1 h');
    expect(daquiA(65)).toBe('daqui a 1 h 05');
  });
});

describe('o «pode gastar hoje»', () => {
  it('o disponível a dividir pelos dias que faltam, contando com hoje', () => {
    // 4 de dezembro: faltam 28 dias, de 4 a 31.
    expect(podeGastarHoje(481.4, { y: 2026, m: 11, d: 4 })).toEqual({ valor: 481.4 / 28, dias: 28 });
    // No último dia do mês é tudo o que resta.
    expect(podeGastarHoje(30, { y: 2026, m: 1, d: 28 })).toEqual({ valor: 30, dias: 1 });
  });

  it('passado o orçamento é zero, e não um número negativo', () => {
    expect(podeGastarHoje(-50, { y: 2026, m: 11, d: 4 }).valor).toBe(0);
  });
});

const montar = (filho) => {
  let r = null;
  TestRenderer.act(() => {
    r = TestRenderer.create(React.createElement(SafeAreaProvider,
      { initialMetrics: { frame: { x: 0, y: 0, width: 412, height: 915 },
                          insets: { top: 47, left: 0, right: 0, bottom: 34 } } },
      React.createElement(StoreProvider, null, filho)));
  });
  return r;
};
const rotulos = (r) => r.root
  .findAll(n => n.props && typeof n.props.onPress === 'function' && n.props.accessibilityLabel)
  .map(n => n.props.accessibilityLabel);

describe('o Início', () => {
  const t = buildTheme(0, false);
  const props = { t, user: 'Rita', go: () => {}, onAbrir: null, onSaude: () => {}, onEquip: () => {} };

  it('com o visual novo, abre com «Pode gastar hoje» e as tarefas de hoje', () => {
    const r = montar(React.createElement(Inicio, { ...props, visualNovo: true }));
    const l = rotulos(r);
    expect(l.some(x => x.startsWith('Pode gastar hoje:'))).toBe(true);
    expect(l.some(x => x.startsWith('Tarefas hoje:'))).toBe(true);
  });

  it('sem ele, nada disto aparece — o de sempre não muda', () => {
    const r = montar(React.createElement(Inicio, props));
    expect(rotulos(r).some(x => x.startsWith('Pode gastar hoje'))).toBe(false);
  });
});

describe('a escolha', () => {
  it('guarda-se POR PESSOA, e liga e desliga', () => {
    let loja = null;
    const Espia = () => { loja = useStore(); return null; };
    montar(React.createElement(Espia));
    expect(!!(loja.s.visualByUser || {}).Rita).toBe(false);
    TestRenderer.act(() => { loja.mudarPreferencia('Rita', { visual: true }); });
    expect(loja.s.visualByUser.Rita).toBe(true);
    expect(!!loja.s.visualByUser['Tomás']).toBe(false);
    TestRenderer.act(() => { loja.mudarPreferencia('Rita', { visual: false }); });
    expect(loja.s.visualByUser.Rita).toBe(false);
  });

  it('liga-se no Perfil, com o ícone próprio e o interruptor', () => {
    const perfil = fs.readFileSync(path.join(RAIZ, 'src/screens/Perfil.jsx'), 'utf8');
    expect(perfil).toMatch(/<Row t=\{t\} icon="visual" title="Visual novo"/);
    expect(perfil).toMatch(/mudarPreferencia\(user, \{ visual: !s\.visualByUser\?\.\[user\] \}\)/);
  });
});

describe('⚠ INVARIANTE #1 com o visual novo', () => {
  const app = fs.readFileSync(path.join(RAIZ, 'App.jsx'), 'utf8');

  it('o rodapé novo vem a seguir ao comentário do rodapé, e o de sempre fica no ramo do «senão»', () => {
    const i = app.indexOf('{/* rodapé — último filho da raiz, sempre (INVARIANTE #1) */}');
    const novo = app.indexOf('// ── O rodapé do visual novo', i);
    const perfil = app.indexOf('{/* Perfil sheet */}');
    expect(i).toBeGreaterThan(0);
    expect(novo).toBeGreaterThan(i);
    expect(novo).toBeLessThan(perfil);
    // Entre o rodapé e as folhas, nada mais se desenha na coluna.
    const meio = app.slice(i, perfil);
    expect(meio).toMatch(/\) : \(\n\s+<View style=\{\{\n\s+flexGrow: 0, flexShrink: 0, flexBasis: 'auto',\n\s+minHeight: 60, backgroundColor: t\.chrome/);
  });

  it('a barra da ação do ecrã não se desenha com o visual novo — o «+» é ela', () => {
    expect(app).toMatch(/\{acaoDoEcra && !novo \? \(/);
    expect(app).toMatch(/onPress=\{acaoDoEcra\.props\.onPress\}/);
  });
});
