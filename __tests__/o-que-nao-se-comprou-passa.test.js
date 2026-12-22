/**
 * O que não se comprou passa para a ida seguinte (22/12/2026).
 *
 * «Como saem dessa lista de compras?» — ao fechar a conta, os artigos não
 * habituais desapareciam TODOS, os que ficaram por apanhar e os sem stock
 * também, e tinham de ser escritos outra vez. E com o servidor era pior: os
 * artigos ficavam presos à lista que fechava e a lista nova nascia vazia — sem
 * o que faltou e SEM os habituais, que só ficavam no telefone de quem fechou.
 *
 * A propriedade:
 *   1. Ao fechar, ficam os habituais e tudo o que não ficou apanhado; o que se
 *      apanhou e não é habitual sai. Os que ficam voltam por apanhar.
 *   2. Com servidor, PRIMEIRO fecha-se a lista e SÓ DEPOIS se abre a seguinte
 *      e os artigos sobem para ela, com o corredor, o dono, o habitual, a
 *      estimativa e quem os vê.
 */
const fs = require('fs');
const path = require('path');
const React = require('react');
const TestRenderer = require('react-test-renderer');
const { StoreProvider, useStore } = require('../src/store');

const montar = () => {
  let api = null;
  const Sonda = () => { api = useStore(); return null; };
  TestRenderer.act(() => { TestRenderer.create(React.createElement(StoreProvider, null, React.createElement(Sonda))); });
  return () => api;
};

test('fechar a ida deixa os habituais e o que não se apanhou, por apanhar', () => {
  const loja = montar();
  TestRenderer.act(() => {
    loja().set({
      clearedSeeds: true, itemGone: {},
      newItems: [
        { id: 'a1', s: 'Frescos', label: 'Leite', est: 1, staple: true, by: 'Rita', vis: 'familia' },
        { id: 'a2', s: 'Frescos', label: 'Natas', est: 1, staple: false, by: 'Rita', vis: 'familia' },
        { id: 'a3', s: 'Mercearia', label: 'Arroz', est: 1, staple: false, by: 'Tomás', vis: 'familia' },
        { id: 'a4', s: 'Mercearia', label: 'Grão', est: 1, staple: false, by: 'Mia', vis: 'familia' },
      ],
      status: { a1: 'done', a2: 'done', a3: 'skip' },
    });
  });
  TestRenderer.act(() => { loja().fecharIdaAsCompras(12.5); });
  const ficaram = loja().allItems().map(i => i.id).sort();
  expect(ficaram).toEqual(['a1', 'a3', 'a4']);        // a natas foi comprada e não é habitual
  expect(loja().s.status).toEqual({});                // voltam todos por apanhar
});

test('com servidor, fecha-se primeiro e só depois a seguinte recebe os artigos', () => {
  const fonte = fs.readFileSync(path.join(__dirname, '../src/store.jsx'), 'utf8');
  const fecho = fonte.slice(fonte.indexOf('const fecharIdaAsCompras'), fonte.indexOf('const passarParaAIdaSeguinte'));
  expect(fecho).toMatch(/sync\.alterarListaDeCompras\(lista, \{ fechadaEm: TODAY_KEY, total \}\)\s*\.then\(\(\) => \(ses && \(passam\.length \|\| entram\.length\) \? passarParaAIdaSeguinte\(ses, \[\.\.\.passam, \.\.\.entram\]\)/);
  expect(fecho).toMatch(/const passam = allItems\(\)\.filter\(i => i\.staple \|\| estadoDe\(i\) !== 'done'\)/);
  const passar = fonte.slice(fonte.indexOf('const passarParaAIdaSeguinte'), fonte.indexOf('// ── Registar uma despesa'));
  for (const campo of ['rotulo: i.label', 'corredor:', 'pedidoPor: idDoMembro(dono)', 'habitual: !!i.staple', 'estimativa: i.est', "visibilidade: i.vis || 'familia'"]) {
    expect(passar).toContain(campo);
  }
});
