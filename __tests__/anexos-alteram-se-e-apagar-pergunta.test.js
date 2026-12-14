/**
 * Os anexos de uma consulta alteram-se e apagam-se, e apagar PERGUNTA primeiro
 * (14/12/2026).
 *
 * «Os anexos, como as notas, podem ser vários e podem ser editados e apagados.
 * Ao apagar uma nota ou anexos devem validar se tem a certeza.»
 *
 * O caixote da nota apagava ao primeiro toque, ao lado do lápis, e uma nota
 * apagada não volta. O anexo não tinha nem lápis nem caixote: um nome errado ou
 * uma fotografia trocada ficavam para sempre.
 *
 * As regras do servidor (quem altera, quem apaga) estão provadas em
 * `db/pocketbase/provar-texto-lido.mjs`, secção «alterar e apagar um anexo».
 */
const fs = require('fs');
const path = require('path');
const React = require('react');
const TestRenderer = require('react-test-renderer');
const { SafeAreaProvider } = require('react-native-safe-area-context');
const { StoreProvider, useStore } = require('../src/store');
const { buildTheme } = require('../src/theme');
const Saude = require('../src/screens/Saude').default;

const ler = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
// O primeiro desenho de um ecrã inteiro passa dos 5 s quando a bateria corre
// em paralelo — o tempo é de espera, não de defeito.
jest.setTimeout(30000);

// O apagar do anexo é ASSÍNCRONO (espera pelo servidor), e esperar por ele
// deixa correr a gravação da loja — o simulador do `jest.setup.js` devolve
// `undefined` e o `.catch` rebenta. Aqui devolve promessas, como o verdadeiro.
const AsyncStorage = require('@react-native-async-storage/async-storage');
beforeEach(() => {
  AsyncStorage.getItem.mockResolvedValue(null);
  AsyncStorage.setItem.mockResolvedValue(undefined);
});

const abrir = (user) => {
  let r = null, api = null;
  const t = buildTheme('violet', false);
  const Sonda = () => { api = useStore(); return null; };
  TestRenderer.act(() => {
    r = TestRenderer.create(React.createElement(SafeAreaProvider,
      { initialMetrics: { frame: { x: 0, y: 0, width: 412, height: 915 },
                          insets: { top: 47, left: 0, right: 0, bottom: 34 } } },
      React.createElement(StoreProvider, null,
        React.createElement(React.Fragment, null,
          React.createElement(Sonda),
          React.createElement(Saude, { t, user, onClose: () => {}, onAbrirFicha: () => {} })))));
  });
  return { r, loja: () => api };
};

const junta = (n) => {
  if (n === null || n === undefined || n === false) return '';
  if (typeof n === 'string' || typeof n === 'number') return String(n);
  if (Array.isArray(n)) return n.map(junta).join(' ');
  return junta(n.children || (n.props && n.props.children) || null);
};
const alvos = (r, rot) => r.root.findAll(x => x.props
  && x.props.accessibilityLabel === rot && typeof x.props.onPress === 'function');
const tocar = async (r, rot) => {
  const lista = alvos(r, rot);
  expect(lista.length).toBeGreaterThan(0);
  const n = lista[lista.length - 1];
  await TestRenderer.act(async () => { await n.props.onPress(); });
};
const escrever = (r, rot, texto) => {
  const c = r.root.findAll(x => x.props && typeof x.props.onChangeText === 'function'
    && x.props.accessibilityLabel === rot)[0];
  expect(c).toBeTruthy();
  TestRenderer.act(() => { c.props.onChangeText(texto); });
};

// A consulta de Dentista da Mia (`h1`), com o anexo-semente «Plano ortodôntico».
const consultaDaMia = async (user) => {
  const { r, loja } = abrir(user);
  const linha = r.root.findAll(x => x.props && typeof x.props.onPress === 'function'
    && /^Dentista, Mia/.test(x.props.accessibilityLabel || ''))[0];
  expect(linha).toBeTruthy();
  await TestRenderer.act(async () => { linha.props.onPress(); });
  return { r, loja };
};
const docsDaMia = (loja) => loja().docsDaConsulta('h1');

describe('⚠ apagar uma nota pergunta primeiro', () => {
  it('o caixote abre a pergunta e a nota FICA até se confirmar', async () => {
    const { r, loja } = abrir('Rita');
    TestRenderer.act(() => { loja().addHealthNote('h1', 'Rita', 'Levar o raio-x'); });
    const linha = r.root.findAll(x => x.props && typeof x.props.onPress === 'function'
      && /^Dentista, Mia/.test(x.props.accessibilityLabel || ''))[0];
    await TestRenderer.act(async () => { linha.props.onPress(); });

    await tocar(r, 'Apagar a nota de Rita');
    expect(junta(r.toJSON())).toContain('Apagar esta nota?');
    expect((loja().s.healthNotes.h1 || []).length).toBe(1);

    await tocar(r, 'Cancelar');
    expect((loja().s.healthNotes.h1 || []).length).toBe(1);

    await tocar(r, 'Apagar a nota de Rita');
    await tocar(r, 'Apagar');
    expect((loja().s.healthNotes.h1 || []).length).toBe(0);
  });
});

describe('⚠ apagar um anexo pergunta primeiro', () => {
  it('o caixote abre a pergunta, «Cancelar» deixa-o, «Apagar» tira-o', async () => {
    const { r, loja } = await consultaDaMia('Rita');
    expect(docsDaMia(loja).map(d => d.title)).toContain('Plano ortodôntico');

    await tocar(r, 'Apagar o anexo Plano ortodôntico');
    expect(junta(r.toJSON())).toContain('Apagar «Plano ortodôntico»?');
    await tocar(r, 'Cancelar');
    expect(docsDaMia(loja).map(d => d.title)).toContain('Plano ortodôntico');

    await tocar(r, 'Apagar o anexo Plano ortodôntico');
    await tocar(r, 'Apagar');
    expect(docsDaMia(loja).map(d => d.title)).not.toContain('Plano ortodôntico');
  });

  it('a pergunta diz o que vai com ele: o documento e o texto lido', async () => {
    const { r, loja } = await consultaDaMia('Rita');
    TestRenderer.act(() => {
      loja().addHealthDoc('h1', 'Mia', { kind: 'Exame', title: 'Raio-x', foto: 'file:///raio-x.jpg' });
    });
    await tocar(r, 'Apagar o anexo Raio-x');
    expect(junta(r.toJSON())).toContain('Leva com ele a fotografia. Não se desfaz.');
  });
});

describe('um anexo altera-se', () => {
  it('o lápis abre a folha com o que lá está, e «Guardar» muda o nome', async () => {
    const { r, loja } = await consultaDaMia('Rita');
    await tocar(r, 'Alterar o anexo Plano ortodôntico');
    expect(junta(r.toJSON())).toContain('Alterar o Anexo');
    const campo = r.root.findAll(x => x.props && x.props.accessibilityLabel === 'Nome do documento'
      && typeof x.props.onChangeText === 'function')[0];
    expect(campo.props.value).toBe('Plano ortodôntico');

    escrever(r, 'Nome do documento', 'Plano do aparelho');
    await tocar(r, 'Guardar');
    const titulos = docsDaMia(loja).map(d => d.title);
    expect(titulos).toContain('Plano do aparelho');
    // ⚠ Uma semente alterada não fica a dobrar — a cópia toma o lugar dela.
    expect(titulos).not.toContain('Plano ortodôntico');
    expect(docsDaMia(loja).filter(d => d.id === 'd1')).toHaveLength(1);
  });

  it('trocar o tipo para fora de «Receita» leva a validade', () => {
    const { loja } = abrir('Rita');
    TestRenderer.act(() => { loja().alterarAnexoSaude('d3', { kind: 'Exame' }, 'Rita'); });
    const d = loja().allHealthDocs().find(x => x.id === 'd3');
    expect(d.kind).toBe('Exame');
    expect(d.expires).toBeUndefined();
  });

  it('trocar o documento leva o texto lido do antigo', () => {
    const { loja } = abrir('Rita');
    let id = null;
    TestRenderer.act(() => { id = loja().addHealthDoc('h1', 'Mia', { title: 'Exame', foto: 'file:///a.jpg' }); });
    TestRenderer.act(() => {
      loja().set(x => ({ healthDocs: x.healthDocs.map(d => (d.id === id ? { ...d, textos: { 'a.jpg': 'texto' } } : d)) }));
    });
    TestRenderer.act(() => { loja().alterarAnexoSaude(id, { foto: 'file:///b.jpg' }, 'Rita'); });
    const d = loja().allHealthDocs().find(x => x.id === id);
    expect(d.foto).toBe('file:///b.jpg');
    expect(d.textos).toEqual({});
  });

  it('⚠ sem nome não se guarda, e quem não escreve na ficha não mexe', async () => {
    const { loja } = abrir('Rita');
    let erro = null;
    TestRenderer.act(() => { erro = loja().alterarAnexoSaude('d1', { title: '   ' }, 'Rita'); });
    expect(erro).toBeTruthy();
    TestRenderer.act(() => { erro = loja().alterarAnexoSaude('d1', { title: 'Outro' }, 'Léo'); });
    expect(erro).toBeTruthy();
    await TestRenderer.act(async () => { erro = await loja().apagarAnexoSaude('d1', 'Léo'); });
    expect(erro).toBeTruthy();
    expect(loja().allHealthDocs().find(x => x.id === 'd1').title).toBe('Plano ortodôntico');
  });
});

describe('⚠ o desenho: alvos irmãos, e a escrita pelo travão', () => {
  const saude = ler('src/screens/Saude.jsx');
  const sync = ler('src/sync.js');

  it('nenhum caixote da Saúde apaga direto — cada um abre uma pergunta', () => {
    // Enumera TODOS os alvos «Apagar …» do ecrã. Um caixote novo que chame a
    // loja direto faz esta prova falhar com o rótulo dele.
    const tocaveis = [...saude.matchAll(/label=\{?[`'"]Apagar[^\n]*\n?[^\n]*onPress=\{\(\) => ([^}\n]+)/g)]
      .map(m => m[1]);
    expect(tocaveis.length).toBeGreaterThanOrEqual(2);
    // ⚠ A única exceção, com a razão: apagar uma ESPECIALIDADE só se oferece
    // quando nenhuma consulta a usa («Em uso» no lugar do caixote). Perde-se
    // um nome numa lista, que se volta a escrever — não um dado da casa.
    const EXCECOES = ['apagar(esp)'];
    for (const acao of tocaveis.filter(a => !EXCECOES.includes(a.trim()))) expect(acao).toMatch(/^set\w+\(/);
  });

  it('o lápis e o caixote do anexo vêm DEPOIS da linha que abre, não dentro dela (erro #6)', () => {
    const i = saude.indexOf('{corpo}');
    expect(i).toBeGreaterThan(0);
    expect(saude.indexOf('Alterar o anexo', i)).toBeGreaterThan(i);
  });

  it('alterar passa pelo travão da saúde; apagar não precisa', () => {
    const alterar = sync.slice(sync.indexOf('export async function alterarAnexoDeSaude'));
    expect(alterar.slice(0, 200)).toContain("recusaSaude('anexos')");
    const apagar = sync.slice(sync.indexOf('export async function apagarAnexoDeSaude'));
    expect(apagar.slice(0, 200)).toContain("apagarPodeSempre('anexos')");
  });
});
