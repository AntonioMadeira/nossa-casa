// Produtos e Preços (21/12/2026, proposta 4 de
// `design/o-que-o-mercado-faz-dezembro-2.dc.html`).
const fs = require('fs');
const path = require('path');
import { maisBaratoNaLista, catalogo, resumoDoProduto, seriesDoProduto, fraseDoProduto, semAEscrita, escritasDe } from '../src/produtos-e-precos';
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
  expect(f[1].texto).toBe('Mais barato em Lidl.');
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

// O aviso na linha da lista (1.58.0).
describe('maisBaratoNaLista', () => {
  test('diz a loja mais barata do que a da ida, com o preço de lá', () => {
    expect(maisBaratoNaLista(precos, 'Iogurte natural', 'Continente'))
      .toEqual({ loja: 'Lidl', valor: 0.99, unidade: null, poupanca: 0.3 });
  });
  test('compara ao quilo quando as compras têm quantidade', () => {
    // 1,98 € por 2 kg no Intermarché é 0,99 €/kg — mais barato do que 1,19 €/kg.
    expect(maisBaratoNaLista(precos, 'Banana', 'Continente'))
      .toEqual({ loja: 'Intermarché', valor: 0.99, unidade: 'kg', poupanca: 0.2 });
  });
  test('cala-se na loja que já é a mais barata', () => {
    expect(maisBaratoNaLista(precos, 'Iogurte natural', 'Lidl')).toBeNull();
    expect(maisBaratoNaLista(precos, 'Banana', 'Intermarché')).toBeNull();
  });
  test('cala-se sem o preço da loja da ida, sem loja, ou com um produto de uma loja só', () => {
    expect(maisBaratoNaLista(precos, 'Iogurte natural', 'Pingo Doce')).toBeNull();
    expect(maisBaratoNaLista(precos, 'Iogurte natural', null)).toBeNull();
    expect(maisBaratoNaLista(precos, 'Queijo flamengo', 'Continente')).toBeNull();
  });
  test('uma diferença abaixo de 0,05 € ou de 2 % não é notícia', () => {
    const quase = [o('Pão', 'A', 1.00, '2026-12-01'), o('Pão', 'B', 0.96, '2026-12-02'),
      o('Sal', 'A', 10.00, '2026-12-01'), o('Sal', 'B', 9.85, '2026-12-02')];
    expect(maisBaratoNaLista(quase, 'Pão', 'A')).toBeNull();
    expect(maisBaratoNaLista(quase, 'Sal', 'A')).toBeNull();
  });
  test('as Compras usam-no nas duas versões, e só nas linhas por apanhar', () => {
    const tel = ler('src/screens/Compras.jsx');
    const pc = ler('src/desktop/Desktop.jsx');
    expect(tel).toMatch(/const barato = done \? null : maisBaratoNaLista\(st\.precos, i\.label, loja\)/);
    expect(pc).toMatch(/const barato = feito \? null : maisBaratoNaLista\(st\.precos, i\.label, loja\)/);
    expect(tel).toMatch(/<LerFatura t=\{t\} user=\{user\}/);
    expect(pc).toMatch(/label="Ler fatura" icone="codigoQr" onPress=\{\(\) => pedir\('fatura'\)\}/);
  });
});
