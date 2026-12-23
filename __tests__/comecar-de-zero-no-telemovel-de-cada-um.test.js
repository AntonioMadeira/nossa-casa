/**
 * «Começar de Zero» confirmado no telemóvel de cada administrador.
 * ============================================================================
 *
 * 23/12/2026, 1.46.0 — opção A de
 * design/comecar-de-zero-no-telemovel-de-cada-um.dc.html.
 *
 * A folha antiga pedia, no telemóvel de quem apaga, a palavra-passe de todos
 * os administradores — e quem entra pela Google pode não ter nenhuma. Agora
 * quem pede confirma com a sua sessão, o pedido aparece no «Precisa de Si» dos
 * outros, e cada um confirma ou recusa no SEU aparelho.
 *
 * As regras do servidor estão provadas em db/pocketbase/provar-limpar-casa.mjs
 * (quem lê, quem recusa, a que pedido se diz que sim). Aqui prova-se a app: a
 * folha dos dois lados, contra um servidor simulado, e as ligações.
 */
const fs = require('fs');
const path = require('path');
const React = require('react');
const TestRenderer = require('react-test-renderer');
const { SafeAreaProvider } = require('react-native-safe-area-context');

// O servidor simulado: responde o que `global.__RESPOSTA` tiver, e anota as
// escritas em `global.__CHAMADAS`.
jest.mock('../src/pocketbase', () => ({
  estaLigado: () => false,
  auth: {
    valida: () => false, membro: () => null,
    pedidoDeLimpeza: async () => global.__RESPOSTA,
    pedirLimpeza: async () => {
      global.__CHAMADAS.push('pedir');
      const p = global.__RESPOSTA && global.__RESPOSTA.pedido;
      return { confirmado: true, faltam: p ? p.faltam : [] };
    },
    confirmarPedidoDeLimpeza: async (desde) => { global.__CHAMADAS.push(`confirmar:${desde}`); return { confirmado: true }; },
    recusarLimpeza: async () => { global.__CHAMADAS.push('recusar'); return { recusado: true }; },
  },
  ler: {},
  google: { disponivel: () => false, porLigar: () => false, verificar: async () => false },
}));

const { StoreProvider, useStore } = require('../src/store');
const { buildTheme } = require('../src/theme');
const PedidoDeLimpeza = require('../src/sheets/PedidoDeLimpeza').default;
const { fraseDoFim, linhaDoPedido, hora, AVISO_DE_COMECAR_DE_ZERO } = require('../src/pedido-de-limpeza');

const RAIZ = path.join(__dirname, '..');
const lerFicheiro = (p) => fs.readFileSync(path.join(RAIZ, p), 'utf8');
const T = buildTheme(1, false);

const DESDE = 1798000000000;
const pedido = (confirmados, faltam) => ({ por: 'Rita', desde: DESDE, ate: DESDE + 30 * 60 * 1000, confirmados, faltam });

const junta = (n) => {
  if (n === null || n === undefined || n === false) return '';
  if (typeof n === 'string' || typeof n === 'number') return String(n);
  if (Array.isArray(n)) return n.map(junta).join(' ');
  return junta(n.children || (n.props && n.props.children) || null);
};

const esperar = async () => {
  for (let i = 0; i < 5; i++) {
    // eslint-disable-next-line no-await-in-loop
    await TestRenderer.act(async () => { await Promise.resolve(); });
  }
};

// Monta a folha numa casa com DOIS administradores (a demonstração só tem a Rita).
const montar = async (props) => {
  let r = null, api = null;
  const Sonda = () => { api = useStore(); return null; };
  const Folha = () => (api ? React.createElement(PedidoDeLimpeza, { t: T, ...props }) : null);
  await TestRenderer.act(async () => {
    r = TestRenderer.create(React.createElement(SafeAreaProvider,
      { initialMetrics: { frame: { x: 0, y: 0, width: 402, height: 874 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } } },
      React.createElement(StoreProvider, null, React.createElement(React.Fragment, null,
        React.createElement(Sonda), React.createElement(Folha)))));
  });
  await TestRenderer.act(async () => { api.set({ roles: { ...api.s.roles, Rita: 'admin', 'Tomás': 'admin' } }); });
  await esperar();
  const alvo = (label) => r.root.findAll(n => typeof n.type === 'string' && n.props
    && n.props.accessibilityLabel === label).pop();
  return {
    r,
    // Os pedaços de uma frase vêm em filhos separados: junta-os um espaço só.
    texto: () => junta(r.toJSON()).replace(/\s+/g, ' '),
    desligado: (label) => {
      const a = alvo(label);
      if (!a) throw new Error(`Sem alvo «${label}»`);
      return !!(a.props.accessibilityState && a.props.accessibilityState.disabled);
    },
    tocar: async (label) => {
      const a = alvo(label);
      if (!a) throw new Error(`Sem alvo «${label}»`);
      const premir = a.props.onPress || a.props.onClick;
      if (!premir) throw new Error(`O alvo «${label}» não faz nada`);
      await TestRenderer.act(async () => { await premir(); });
      await esperar();
    },
    desmontar: () => TestRenderer.act(() => { r.unmount(); }),
  };
};

// O `jest.setup.js` simula o AsyncStorage com `jest.fn()` vazios, que devolvem
// `undefined` — e a loja faz `setItem(...).catch(...)` quando o estado muda.
// Esta prova muda o estado (põe dois administradores) DEPOIS de montar, dentro
// de um `act` assíncrono, e por isso precisa que a escrita devolva uma promessa.
const AsyncStorage = require('@react-native-async-storage/async-storage');
beforeEach(() => {
  global.__CHAMADAS = []; global.__RESPOSTA = { pedido: null, fim: null };
  AsyncStorage.setItem.mockImplementation(() => Promise.resolve());
  AsyncStorage.getItem.mockImplementation(() => Promise.resolve(null));
  AsyncStorage.removeItem.mockImplementation(() => Promise.resolve());
});

describe('quem pede', () => {
  test('confirma com a sua sessão ao abrir, e o «Apagar» dorme enquanto falta alguém', async () => {
    global.__RESPOSTA = { pedido: pedido(['Rita'], ['Tomás']), fim: null };
    const f = await montar({ user: 'Rita', modo: 'pede', aviso: AVISO_DE_COMECAR_DE_ZERO, onApagar: jest.fn(), onFechar: jest.fn() });
    expect(global.__CHAMADAS).toContain('pedir');
    expect(f.desligado('Apagar os dados da casa')).toBe(true);
    expect(f.texto()).toContain('O pedido aparece no Início do Tomás');
    expect(f.texto()).toContain('à espera · no telemóvel dele');
    f.desmontar();
  });

  test('⚠ sem campos de palavra-passe — quem entra pela Google não fica bloqueado', async () => {
    global.__RESPOSTA = { pedido: pedido(['Rita'], ['Tomás']), fim: null };
    const f = await montar({ user: 'Rita', modo: 'pede', onApagar: jest.fn(), onFechar: jest.fn() });
    expect(f.r.root.findAll(n => n.props && n.props.secureTextEntry).length).toBe(0);
    expect(f.texto()).not.toMatch(/palavra-passe/i);
    f.desmontar();
  });

  test('com todos confirmados, o «Apagar» acorda — e é ele que apaga', async () => {
    global.__RESPOSTA = { pedido: pedido(['Rita', 'Tomás'], []), fim: null };
    const onApagar = jest.fn(async () => {});
    const f = await montar({ user: 'Rita', modo: 'pede', onApagar, onFechar: jest.fn() });
    expect(f.desligado('Apagar os dados da casa')).toBe(false);
    await f.tocar('Apagar os dados da casa');
    expect(onApagar).toHaveBeenCalledTimes(1);
    f.desmontar();
  });

  test('«Cancelar o pedido» diz ao servidor e fecha', async () => {
    global.__RESPOSTA = { pedido: pedido(['Rita'], ['Tomás']), fim: null };
    const onFechar = jest.fn();
    const f = await montar({ user: 'Rita', modo: 'pede', onApagar: jest.fn(), onFechar });
    await f.tocar('Cancelar o pedido');
    expect(global.__CHAMADAS).toContain('recusar');
    expect(onFechar).toHaveBeenCalled();
    f.desmontar();
  });

  test('se o outro recusou, a folha diz quem e que nada foi apagado', async () => {
    global.__RESPOSTA = { pedido: null, fim: { como: 'recusado', por: 'Tomás', em: DESDE } };
    const f = await montar({ user: 'Rita', modo: 'pede', onApagar: jest.fn(), onFechar: jest.fn() });
    expect(f.texto()).toContain('Tomás recusou o pedido. Nada foi apagado.');
    expect(f.desligado('Apagar os dados da casa')).toBe(true);
    f.desmontar();
  });
});

describe('quem confirma', () => {
  test('confirma ESTE pedido — o servidor recebe o `desde` que ele viu', async () => {
    const p = pedido(['Rita'], ['Tomás']);
    global.__RESPOSTA = { pedido: p, fim: null };
    const f = await montar({ user: 'Tomás', modo: 'confirma', aviso: AVISO_DE_COMECAR_DE_ZERO, pedidoInicial: p, onFechar: jest.fn() });
    expect(f.texto()).toContain(AVISO_DE_COMECAR_DE_ZERO);
    expect(f.texto()).toContain('Pedido pela Rita');
    expect(f.desligado('Confirmar que se apague')).toBe(false);
    await f.tocar('Confirmar que se apague');
    expect(global.__CHAMADAS).toContain(`confirmar:${DESDE}`);
    expect(global.__CHAMADAS).not.toContain('pedir');   // confirmar não abre um pedido novo
    f.desmontar();
  });

  test('«Recusar» diz ao servidor e fecha', async () => {
    const p = pedido(['Rita'], ['Tomás']);
    global.__RESPOSTA = { pedido: p, fim: null };
    const onFechar = jest.fn();
    const f = await montar({ user: 'Tomás', modo: 'confirma', pedidoInicial: p, onFechar });
    await f.tocar('Recusar');
    expect(global.__CHAMADAS).toContain('recusar');
    expect(onFechar).toHaveBeenCalled();
    f.desmontar();
  });
});

describe('as partes puras', () => {
  test('o desfecho numa frase, sem género para quem está a ler', () => {
    expect(fraseDoFim({ como: 'recusado', por: 'Tomás' }, 'Rita')).toBe('Tomás recusou o pedido. Nada foi apagado.');
    expect(fraseDoFim({ como: 'cancelado', por: 'Rita' }, 'Rita')).toBe('Cancelou o pedido. Nada foi apagado.');
    expect(fraseDoFim({ como: 'apagado', por: 'Rita' }, 'Tomás')).toBe('Rita apagou os dados da casa.');
    expect(fraseDoFim(null, 'Rita')).toBe(null);
  });

  test('a linha do «Precisa de Si» diz quem pediu e até quando, a vermelho', () => {
    const abrir = jest.fn();
    const l = linhaDoPedido(pedido(['Rita'], ['Tomás']), T, abrir);
    expect(l.title).toBe('Rita pediu para apagar os dados da casa');
    expect(l.sub).toBe(`Precisa da sua confirmação até às ${hora(DESDE + 30 * 60 * 1000)}`);
    expect(l.color).toBe(T.state.errTexto);
    l.go();
    expect(abrir).toHaveBeenCalled();
  });
});

describe('as ligações', () => {
  test('o «Precisa de Si» põe o pedido em PRIMEIRO, antes da agenda por ligar', () => {
    const f = lerFicheiro('src/screens/Inicio.jsx');
    const pedido = f.indexOf('if (pedidoDeLimpeza) needs.push(linhaDoPedido(');
    const agenda = f.indexOf('if (agendaPorLigar) needs.push(');
    expect(pedido).toBeGreaterThan(0);
    expect(pedido).toBeLessThan(agenda);
  });

  test('a App só o mostra a quem FALTA confirmar, e só lê o pedido quem administra', () => {
    const a = lerFicheiro('App.jsx');
    expect(a).toMatch(/const pedidoParaMim = pedidoDeLimpeza && pedidoDeLimpeza\.faltam\.includes\(user\) \? pedidoDeLimpeza : null;/);
    expect(a).toMatch(/if \(!administra \|\| !servidor\.estaLigado\(\)\) \{ setPedidoDeLimpeza\(null\); return undefined; \}/);
    // Nos dois Inícios — telemóvel e computador.
    expect((a.match(/pedidoDeLimpeza=\{pedidoParaMim\} onPedidoDeLimpeza=\{abrirPedidoDeLimpeza\}/g) || []).length).toBe(2);
  });

  test('com servidor, o Perfil abre a folha nova; sem ele (a demonstração), a de sempre', () => {
    const p = lerFicheiro('src/screens/Perfil.jsx');
    expect(p).toMatch(/\{aApagar === 'zero' && servidor\.estaLigado\(\) \? \(\s*<PedidoDeLimpeza t=\{t\} user=\{user\} modo="pede"/);
    expect(p).toContain('<ConfirmarAdministradores');
  });
});
