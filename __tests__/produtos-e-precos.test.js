// Produtos e Preços (21/12/2026, proposta 4 de
// `design/o-que-o-mercado-faz-dezembro-2.dc.html`).
const fs = require('fs');
const path = require('path');
import { catalogo, resumoDoProduto, seriesDoProduto, fraseDoProduto, semAEscrita, escritasDe } from '../src/produtos-e-precos';
import { observacao } from '../src/precos';

const ler = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const o = (rotulo, loja, valor, dia, quantidade, unidade) => observacao({ rotulo, loja, valor, dia: `d${dia}`, quantidade, unidade });

const precos = [
  o('Iogurte natural', 'Continente', 1.19, '2026-09-05'),
  o('Iogurte natural', 'Continente', 1.29, '2026-12-19'),
  o('Iogurte natural', 'Lidl', 0.99, '2026-12-12'),
  o('Iogurte natural', 'Intermarché', 1.09, '2026-11-30'),
  o('Banana', 'Continente', 1.19, '2026-12-19', 1, 'kg'),
  o('Banana', 'Intermarché', 1.98, '2026-12-01', 2, 'kg'),
  o('Queijo flamengo', 'Continente', 2.39, '2026-12-19'),
];
const produtos = [
  { nome: 'Iogurte natural', corredor: 'Laticínios', lidos: [{ nif: '502011475', texto: 'IOG NAT PACK4' }] },
  { nome: 'Banana', corredor: 'Fruta' },
  { nome: 'Queijo flamengo', corredor: null },
  { nome: 'SACO', ignorar: true },
];

test('o resumo diz a última compra, o mais barato e quanto subiu', () => {
  const r = resumoDoProduto(precos, 'Iogurte natural');
  expect(r.vezes).toBe(4);
  expect(r.ultima).toMatchObject({ loja: 'Continente', valor: 1.29, variacao: 0.1 });
  expect(r.maisBarato).toMatchObject({ loja: 'Lidl', valor: 0.99 });
  expect(r.porLoja.map(l => l.loja)).toEqual(['Lidl', 'Intermarché', 'Continente']);
  expect(r.jaNoMaisBarato).toBe(false);
});

test('com quantidade em todas as lojas compara-se o quilo, não a linha', () => {
  const r = resumoDoProduto(precos, 'Banana');
  expect(r.porUnidade).toBe(true);
  expect(r.maisBarato).toMatchObject({ loja: 'Intermarché', valor: 0.99, unidade: 'kg' });
});

test('uma loja só não tem «mais barato»', () => {
  const r = resumoDoProduto(precos, 'Queijo flamengo');
  expect(r.soUmaLoja).toBe(true);
  expect(r.maisBarato).toBeNull();
});

test('o catálogo deixa os ignorados de fora e agrupa pela ordem dos corredores', () => {
  const g = catalogo(produtos, precos, { corredores: ['Fruta', 'Laticínios', '-'], semCorredor: '-' });
  expect(g.map(x => x.corredor)).toEqual(['Fruta', 'Laticínios', null]);
  expect(g.flatMap(x => x.produtos.map(p => p.nome))).not.toContain('SACO');
  expect(catalogo(produtos, precos, { corredores: [], procurar: 'iog' }).flatMap(x => x.produtos.map(p => p.nome))).toEqual(['Iogurte natural']);
});

test('a frase diz o que subiu e onde é mais barato', () => {
  const f = fraseDoProduto(resumoDoProduto(precos, 'Iogurte natural'));
  expect(f[0]).toMatchObject({ valor: 0.1, sobe: true, depois: ' desde setembro.' });
  expect(f[1].texto).toBe('O mais barato é o Lidl.');
});

test('as séries têm uma linha por loja, no eixo do tempo', () => {
  const sr = seriesDoProduto(precos, 'Iogurte natural');
  expect(sr.lojas[0].loja).toBe('Continente');      // a da última compra primeiro
  expect(sr.lojas[0].pontos.map(p => p.x)).toEqual([0, 105]);
  expect(sr.min).toBe(0.99);
  expect(sr.max).toBe(1.29);
});

test('soltar tira a escrita só desta loja', () => {
  const p = { nome: 'X', lidos: [{ nif: '1', texto: 'A' }, { nif: '2', texto: 'A' }] };
  expect(semAEscrita(p, { nif: '1', texto: 'A' }).lidos).toEqual([{ nif: '2', texto: 'A' }]);
  expect(escritasDe(produtos[0], () => 'Continente')).toEqual([{ nif: '502011475', texto: 'IOG NAT PACK4', loja: 'Continente' }]);
});

test('a criança não vê preços: a folha só se abre nas Compras dos adultos', () => {
  expect(ler('src/KidApp.jsx')).not.toMatch(/ProdutosEPrecos/);
  expect(ler('src/screens/Compras.jsx')).toMatch(/<ProdutosEPrecos /);
});
