/**
 * Mais fotografias num equipamento, e cada uma abre-se em grande (06/12/2026).
 *
 * «Deve poder-se adicionar mais fotos, e quando se clica em cima do ícone de
 * uma foto deve aparecer um preview da mesma.» A ficha tinha dois anexos fixos —
 * a fatura e a chapa do n.º de série — e a linha inteira era UM toque, que
 * escolhia outra imagem: a miniatura não se abria.
 *
 * Isto prova as três metades:
 *   · o servidor: o campo `equipamentos.fotos` nos TRÊS sítios (criar do zero,
 *     acrescentar a uma casa a andar, e a migração que a VPS aplica);
 *   · a loja: as fotografias do servidor, menos as tiradas, mais as que só
 *     estão neste aparelho — e o limite de doze;
 *   · a ficha: a miniatura MOSTRA e o botão da direita ESCOLHE, dois alvos.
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

const { StoreProvider, useStore } = require('../src/store');
const { buildTheme } = require('../src/theme');
const FichaEquipamento = require('../src/sheets/FichaEquipamento').default;

const RAIZ = path.join(__dirname, '..');
const ler = (p) => fs.readFileSync(path.join(RAIZ, p), 'utf8');
const T = buildTheme(1, false);

const montar = (filho) => {
  let r = null;
  TestRenderer.act(() => {
    r = TestRenderer.create(React.createElement(SafeAreaProvider,
      { initialMetrics: { frame: { x: 0, y: 0, width: 402, height: 874 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } } },
      React.createElement(StoreProvider, null, filho)));
  });
  return r;
};

describe('⚠ o campo nasce nos TRÊS sítios do servidor', () => {
  it('no `criar-colecoes.mjs`, protegido e até seis', () => {
    expect(ler('db/pocketbase/criar-colecoes.mjs')).toMatch(/fich\('fotos', \{ maxSelect: 6 \}\)/);
    // e o `fich` é protegido por omissão — a mesma regra da fatura
    expect(ler('db/pocketbase/criar-colecoes.mjs')).toMatch(/const fich = \(name, o = \{\}\) => \(\{[^}]*protected: true/);
  });
  it('no `acrescentar-campos.mjs`, com o mesmo `protected`', () => {
    expect(ler('db/pocketbase/acrescentar-campos.mjs'))
      .toMatch(/\['equipamentos', 'fotos', \{ type: 'file', maxSelect: 6, maxSize: 8388608, protected: true \}\]/);
  });
  it('e na migração que a VPS aplica ao arrancar', () => {
    const m = ler('db/pocketbase/pb_migrations/1792900000_equipamentos_fotos.js');
    expect(m).toMatch(/new FileField\(\{ name: 'fotos', maxSelect: 12, maxSize: 8388608, protected: true \}\)/);
    expect(m).toMatch(/if \(c\.fields\.getByName\('fotos'\)\) return;/);
    // e a que o baixa a seis numa casa que já o tem com doze
    const seis = ler('db/pocketbase/pb_migrations/1793000000_fotos_ate_seis.js');
    expect(seis).toMatch(/f\.maxSelect = 6;/);
  });
  it('a leitura traz a lista, com o nome de cada ficheiro para o poder tirar', () => {
    expect(ler('src/sync.js')).toMatch(/fotos: servidor\.ler\.ficheiros\(e, 'fotos'\)/);
    expect(ler('src/sync.js')).toMatch(/campo: 'fotos\+'/);
    expect(ler('src/sync.js')).toMatch(/\{ 'fotos-': \[nomeDoFicheiro\] \}/);
  });
});

describe('a loja', () => {
  const loja = () => {
    let api = null;
    const Sonda = () => { api = useStore(); return null; };
    montar(React.createElement(Sonda));
    return () => api;
  };
  const fotosDe = (api, id) => api().allEquip().find(e => e.id === id).fotos;

  it('acrescenta «por subir», tira, e não passa das seis', () => {
    const api = loja();
    expect(fotosDe(api, 'maq')).toEqual([]);
    TestRenderer.act(() => { api().maisUmaFotoEquip('maq', 'blob:um'); });
    const [uma] = fotosDe(api, 'maq');
    expect(uma).toEqual(expect.objectContaining({ uri: 'blob:um', porSubir: true }));
    TestRenderer.act(() => { api().tirarFotoEquip('maq', uma); });
    expect(fotosDe(api, 'maq')).toEqual([]);
    for (let i = 0; i < 9; i++) {
      // eslint-disable-next-line no-loop-func
      TestRenderer.act(() => { api().maisUmaFotoEquip('maq', `blob:${i}`); });
    }
    expect(fotosDe(api, 'maq')).toHaveLength(6);
  });

  it('⚠ o nome de cada fotografia: a chapa «N.º de série» por omissão; as outras pelo ficheiro', () => {
    const api = loja();
    TestRenderer.act(() => {
      api().set(x => ({ newEquip: [...(x.newEquip || []), { id: 'eq-n', name: 'Forno', foto: 'https://casa/c.jpg',
        fotos: [{ nome: 'a.jpg', uri: 'https://casa/a.jpg' }], etiquetas: { 'a.jpg': 'Etiqueta' } }] }));
    });
    const eq = () => api().allEquip().find(e => e.id === 'eq-n');
    expect(eq().etiquetaDaChapa).toBe('N.º de série');
    expect(eq().fotos[0].etiqueta).toBe('Etiqueta');
    TestRenderer.act(() => { api().etiquetaDaFotoEquip('eq-n', 'foto', 'Chapa de trás'); });
    expect(eq().etiquetaDaChapa).toBe('Chapa de trás');
    TestRenderer.act(() => { api().etiquetaDaFotoEquip('eq-n', eq().fotos[0], ''); });
    expect(eq().fotos[0].etiqueta).toBe('');
    // uma por subir guarda o nome na própria entrada, e ele sobe com ela
    TestRenderer.act(() => { api().maisUmaFotoEquip('eq-n', 'blob:nova', 'Manual'); });
    expect(eq().fotos.find(f => f.porSubir).etiqueta).toBe('Manual');
    // e o servidor tem a coluna, nos três sítios
    expect(ler('db/pocketbase/criar-colecoes.mjs')).toMatch(/json\('etiquetas', \{ maxSize: 4000 \}\)/);
    expect(ler('db/pocketbase/acrescentar-campos.mjs')).toMatch(/\['equipamentos', 'etiquetas', \{ type: 'json', maxSize: 4000 \}\]/);
    expect(ler('db/pocketbase/pb_migrations/1793100000_equipamentos_etiquetas.js')).toMatch(/new JSONField\(\{ name: 'etiquetas', maxSize: 4000 \}\)/);
  });

  it('as do servidor ficam, menos as que se tiraram aqui', () => {
    const api = loja();
    TestRenderer.act(() => {
      api().set(x => ({ newEquip: [...(x.newEquip || []), { id: 'eq-s', name: 'Forno', fotos: [
        { nome: 'a.jpg', uri: 'https://casa/a.jpg' }, { nome: 'b.jpg', uri: 'https://casa/b.jpg' }] }] }));
    });
    expect(fotosDe(api, 'eq-s').map(f => f.nome)).toEqual(['a.jpg', 'b.jpg']);
    TestRenderer.act(() => { api().tirarFotoEquip('eq-s', { nome: 'a.jpg', uri: 'https://casa/a.jpg' }); });
    expect(fotosDe(api, 'eq-s').map(f => f.nome)).toEqual(['b.jpg']);
  });
});

describe('⚠ a ficha: a miniatura MOSTRA, o botão da direita ESCOLHE', () => {
  const EQUIP = { id: 'q1', name: 'Frigorífico', cat: 'Eletrodomésticos', price: 899,
    bought: '02/10/2024', warrantyEnd: '02/10/2027', fatura: 'file:///fatura.jpg',
    fotos: [{ nome: 'x.jpg', uri: 'file:///x.jpg' }] };
  const rotulos = (r) => r.root.findAll(n => n.props && typeof n.props.onPress === 'function' && n.props.accessibilityLabel)
    .map(n => n.props.accessibilityLabel);

  it('com fatura: «Ver» na miniatura e «Substituir» à parte', () => {
    const l = rotulos(montar(React.createElement(FichaEquipamento, { t: T, equip: EQUIP, onClose: () => {} })));
    expect(l).toContain('Ver — Fatura de compra');
    expect(l).toContain('Substituir — Fatura de compra');
  });

  // Opção D de design/fotografias-do-equipamento.dc.html (06/12/2026): duas
  // linhas, sempre. A do EQUIPAMENTO junta a chapa e as outras, e abre a
  // galeria — já não há a secção «Mais fotografias».
  it('⚠ a linha do equipamento empilha as fotografias e abre a galeria', () => {
    const r = montar(React.createElement(FichaEquipamento, { t: T, equip: EQUIP, onClose: () => {} }));
    const l = rotulos(r);
    expect(l).toContain('Ver as fotografias do equipamento (1)');
    expect(l).toContain('Ver todas as fotografias do equipamento');
    expect(l).not.toContain('acrescentar fotografias');
    const abrir = r.root.find(n => n.props && n.props.accessibilityLabel === 'Ver todas as fotografias do equipamento' && typeof n.props.onPress === 'function');
    TestRenderer.act(() => { abrir.props.onPress(); });
    const g = rotulos(r);
    expect(g).toContain('Adicionar — N.º de série');      // a chapa ainda não está
    expect(g).toContain('Ver a fotografia 1 de 1');
    expect(g).toContain('Acrescentar fotografias');
  });

  // 06/12/2026: «cada foto deve ter um ícone do lixo para a poder eliminar».
  // Um alvo PRÓPRIO — ao lado da fatura, por baixo de cada casa da galeria —,
  // nunca por cima da fotografia, que já abre em grande.
  // Variante 5 «Barra de ações» (08/12/2026): cada fotografia da galeria leva
  // por baixo uma barra translúcida com o NOME, o lápis e a câmara. Tirar faz-se
  // na fotografia em grande — já não há lixo nas casas.
  it('⚠ cada fotografia tem a barra: o nome, o lápis e a câmara — fora do toque da fotografia', () => {
    const comChapa = { ...EQUIP, foto: 'file:///chapa.jpg', fotos: [{ nome: 'x.jpg', uri: 'file:///x.jpg', etiqueta: 'Manual' }] };
    const r = montar(React.createElement(FichaEquipamento, { t: T, equip: comChapa, onClose: () => {} }));
    expect(rotulos(r)).not.toContain('Tirar — Fatura de compra');
    const abrir = r.root.find(n => n.props && n.props.accessibilityLabel === 'Ver todas as fotografias do equipamento' && typeof n.props.onPress === 'function');
    TestRenderer.act(() => { abrir.props.onPress(); });
    const g = rotulos(r);
    // a chapa chama-se «N.º de série» até lhe darem outro nome
    expect(g).toEqual(expect.arrayContaining(['Ver — N.º de série', 'Dar nome — N.º de série', 'Substituir — N.º de série',
      'Ver a fotografia 1 de 1', 'Dar nome — Manual', 'Substituir — Manual', 'Acrescentar fotografias']));
    expect(g.filter(x => /^Tirar/.test(x))).toEqual([]);
    // nenhum ícone da barra vive dentro do tocável da fotografia
    const icones = r.root.findAll(n => n.props && /^(Dar nome|Substituir) — /.test(n.props.accessibilityLabel || '') && typeof n.props.onPress === 'function');
    for (const ic of icones) {
      let pai = ic.parent, dentro = false;
      while (pai) { if (pai.props && typeof pai.props.onPress === 'function' && /^Ver/.test(pai.props.accessibilityLabel || '')) dentro = true; pai = pai.parent; }
      expect(dentro).toBe(false);
    }
  });

  it('o lápis abre o nome a escrever, com o lixo que apaga o NOME e o visto que o guarda', () => {
    const comChapa = { ...EQUIP, foto: 'file:///chapa.jpg' };
    const r = montar(React.createElement(FichaEquipamento, { t: T, equip: comChapa, onClose: () => {} }));
    const abrir = r.root.find(n => n.props && n.props.accessibilityLabel === 'Ver todas as fotografias do equipamento' && typeof n.props.onPress === 'function');
    TestRenderer.act(() => { abrir.props.onPress(); });
    const lapis = r.root.find(n => n.props && n.props.accessibilityLabel === 'Dar nome — N.º de série' && typeof n.props.onPress === 'function');
    TestRenderer.act(() => { lapis.props.onPress(); });
    const g = rotulos(r);
    expect(g).toContain('Apagar o nome — N.º de série');
    expect(g).toContain('Guardar o nome — N.º de série');
    const campo = r.root.find(n => n.props && n.props.accessibilityLabel === 'Nome da fotografia — N.º de série' && typeof n.props.onChangeText === 'function');
    expect(campo.props.value).toBe('N.º de série');
  });

  it('⚠ o fundo da barra é translúcido (a pedido), e lê-se do tema', () => {
    const f = ler('src/sheets/FichaEquipamento.jsx');
    expect(f).toMatch(/const FUNDO_DA_BARRA = comAlfa\(t\.chrome, 0\.62\);/);
    expect(f).toMatch(/backgroundColor: FUNDO_DA_BARRA/);
  });

  it('tirar a fatura limpa-a na loja, e o servidor tem a escrita que a limpa', () => {
    let api = null;
    const Sonda = () => { api = useStore(); return null; };
    montar(React.createElement(Sonda));
    TestRenderer.act(() => { api.editEquip('maq', { fatura: 'blob:f' }); });
    expect(api.allEquip().find(e => e.id === 'maq').fatura).toBe('blob:f');
    TestRenderer.act(() => { api.editEquip('maq', { fatura: null }); });
    expect(api.allEquip().find(e => e.id === 'maq').fatura).toBeNull();
    expect(ler('src/sync.js')).toMatch(/update\(idNoServidor, \{ \[campo\]: null \}\)/);
    expect(ler('src/store.jsx')).toMatch(/sync\.limparFotografiaDoEquipamento\(noServidor, c\)/);
  });

  it('sem nenhuma fotografia do equipamento, a linha diz «Adicionar»', () => {
    const vazio = { ...EQUIP, fotos: [] };
    const l = rotulos(montar(React.createElement(FichaEquipamento, { t: T, equip: vazio, onClose: () => {} })));
    expect(l).toContain('Adicionar — fotografias do equipamento');
    expect(l).toContain('Adicionar fotografias do equipamento');
  });

  it('tocar na miniatura abre a fotografia em grande', () => {
    const r = montar(React.createElement(FichaEquipamento, { t: T, equip: EQUIP, onClose: () => {} }));
    const ver = r.root.find(n => n.props && n.props.accessibilityLabel === 'Ver — Fatura de compra' && typeof n.props.onPress === 'function');
    TestRenderer.act(() => { ver.props.onPress(); });
    const grande = r.root.findAll(n => n.props && n.props.resizeMode === 'contain');
    expect(grande.length).toBeGreaterThan(0);
    expect(grande[0].props.source).toEqual({ uri: 'file:///fatura.jpg' });
    // ⚠ e o lixo está SOBRE a fotografia aberta (06/12/2026), e pede confirmação
    const tirar = r.root.find(n => n.props && n.props.accessibilityLabel === 'Tirar esta fotografia' && typeof n.props.onPress === 'function');
    TestRenderer.act(() => { tirar.props.onPress(); });
    const titulos = r.root.findAll(n => n.props && n.props.title === 'Tirar a fatura de compra?');
    expect(titulos.length).toBeGreaterThan(0);
  });

  it('e a linha em si já não é um toque — nada tocável dentro de uma linha tocável', () => {
    const fonte = ler('src/sheets/FichaEquipamento.jsx');
    expect(fonte).not.toMatch(/<Pressable key=\{a\.campo\}/);
  });
});
