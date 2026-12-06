/**
 * As categorias de equipamento gerem-se na Gestão da Casa (06/12/2026).
 *
 * «Onde se faz a gestão das categorias?» — em lado nenhum. A lista vivia no
 * servidor (`categorias_equip`) e na loja (`equipCats`, `mudarListaDaCasa`), e
 * nenhum ecrã a mexia; o «Como funciona» da Gestão dizia que sim, e era falso.
 *
 * ⚠ O equipamento guarda a categoria pelo NOME. Por isso:
 *   · renomear leva os equipamentos dessa categoria para o nome novo;
 *   · apagar só uma categoria vazia, e nunca a última.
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

const loja = () => {
  let api = null;
  const Sonda = () => { api = useStore(); return null; };
  TestRenderer.act(() => {
    TestRenderer.create(React.createElement(SafeAreaProvider,
      { initialMetrics: { frame: { x: 0, y: 0, width: 402, height: 874 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } } },
      React.createElement(StoreProvider, null, React.createElement(Sonda))));
  });
  return () => api;
};
const faz = (f) => { let r; TestRenderer.act(() => { r = f(); }); return r; };

describe('as regras das categorias', () => {
  it('acrescenta, e não deixa repetir — nem com outras maiúsculas', () => {
    const api = loja();
    expect(faz(() => api().acrescentarCategoriaDeEquipamento('Jardim'))).toBe(true);
    expect(api().categoriasDeEquipamento()).toContain('Jardim');
    expect(faz(() => api().acrescentarCategoriaDeEquipamento('jardim'))).toBe(false);
    expect(faz(() => api().acrescentarCategoriaDeEquipamento('   '))).toBe(false);
  });

  it('⚠ renomear leva os equipamentos dessa categoria para o nome novo', () => {
    const api = loja();
    const antes = api().equipamentosNaCategoria('Eletrodomésticos').map(e => e.id);
    expect(antes.length).toBeGreaterThan(0);
    expect(faz(() => api().renomearCategoriaDeEquipamento('Eletrodomésticos', 'Cozinha'))).toBe(true);
    expect(api().categoriasDeEquipamento()).toContain('Cozinha');
    expect(api().categoriasDeEquipamento()).not.toContain('Eletrodomésticos');
    expect(api().equipamentosNaCategoria('Cozinha').map(e => e.id).sort()).toEqual(antes.sort());
    expect(api().equipamentosNaCategoria('Eletrodomésticos')).toEqual([]);
  });

  it('não renomeia para um nome que já existe', () => {
    const api = loja();
    expect(faz(() => api().renomearCategoriaDeEquipamento('Aquecimento', 'outros'))).toBe(false);
  });

  it('⚠ não apaga uma categoria com equipamentos; apaga uma vazia', () => {
    const api = loja();
    expect(api().equipamentosNaCategoria('Aquecimento').length).toBeGreaterThan(0);
    expect(faz(() => api().apagarCategoriaDeEquipamento('Aquecimento'))).toBe(false);
    expect(api().categoriasDeEquipamento()).toContain('Aquecimento');
    faz(() => api().acrescentarCategoriaDeEquipamento('Jardim'));
    expect(faz(() => api().apagarCategoriaDeEquipamento('Jardim'))).toBe(true);
    expect(api().categoriasDeEquipamento()).not.toContain('Jardim');
  });
});

describe('o ecrã', () => {
  const fonte = fs.readFileSync(path.join(__dirname, '..', 'src/screens/Gestao.jsx'), 'utf8');
  it('a aba das listas tem as categorias, e chama as regras da loja', () => {
    expect(fonte).toMatch(/\{ key: 'lojas', label: 'Listas' \}/);
    expect(fonte).toMatch(/<SectionTitle t=\{t\}>Categorias de Equipamento<\/SectionTitle>/);
    expect(fonte).toMatch(/renomearCategoriaDeEquipamento\(catSel, input\)/);
    expect(fonte).toMatch(/apagarCategoriaDeEquipamento\(catSel\)/);
    // o ecrã não escreve a lista por fora das regras
    expect(fonte).not.toMatch(/mudarListaDaCasa\('equipCats'/);
  });
});
