// A fatura e a lista de compras (22/12/2026, desenho A de
// `design/ligar-faturas-a-lista.dc.html`): cada linha liga-se a um artigo da
// casa — os da lista também —, e o que veio sai da lista, comprado.
import { produtosComALista, vieramNaFatura, prepararLinhas } from '../src/fatura-linhas';
const fs = require('fs');
const path = require('path');

const LISTA = [
  { id: 'a1', label: 'Leite meio-gordo · 1 L', s: 'Frescos', staple: true },
  { id: 'a2', label: 'Café moído · 250 g', s: 'Mercearia', staple: false },
  { id: 'a3', label: 'Pão de forma', s: '-', staple: false },
  { id: 'a4', label: 'Bananas · 1 kg', s: 'Frutas & Legumes', staple: false },
  { id: 'a5', label: 'Detergente da roupa', s: 'Casa', staple: false },
];
const LIDAS = [
  { lido: 'LEITE MEIO GORDO 1L', valor: 1.78, quantidade: 2 },
  { lido: 'CAFE MOIDO 250G', valor: 2.49 },
  { lido: 'PAO FORMA', valor: 1.15 },
  { lido: 'BANANA KG', valor: 0.95 },
  { lido: 'SACO REUTILIZAVEL', valor: 0.10 },
];

test('os artigos da lista entram como produtos sem escritas — uma vez, e sem tapar os que já existem', () => {
  const p = produtosComALista([{ nome: 'Café moído · 250 g', corredor: 'Mercearia', lidos: [{ nif: '1', texto: 'x' }] }], LISTA);
  expect(p.map(x => x.nome)).toEqual(['Café moído · 250 g', 'Leite meio-gordo · 1 L', 'Pão de forma', 'Bananas · 1 kg', 'Detergente da roupa']);
  expect(p[0].lidos).toHaveLength(1);
  expect(p.find(x => x.nome === 'Pão de forma').corredor).toBeNull();
});

test('cada linha da fatura vem proposta para o artigo da lista que é', () => {
  const l = prepararLinhas(LIDAS, { nif: '509999999', loja: 'Mercearia da Praça', produtos: produtosComALista([], LISTA), precos: [] });
  expect(l.map(x => [x.estado, x.produto])).toEqual([
    ['novo', 'Leite meio-gordo · 1 L'], ['novo', 'Café moído · 250 g'], ['novo', 'Pão de forma'],
    ['novo', 'Bananas · 1 kg'], ['ignorado', ''],
  ]);
});

test('o que veio: pelo nome do artigo das linhas confirmadas, sem as ignoradas nem os descontos', () => {
  const linhas = [
    { estado: 'novo', produto: 'Café moído · 250 g' }, { estado: 'ligado', produto: 'cafe MOIDO 250 g' },
    { estado: 'ignorado', produto: 'Detergente da roupa' }, { tipo: 'desconto', estado: 'desconto', produto: 'Pão de forma' },
    { estado: 'novo', produto: 'Leite meio-gordo · 1 L' },
  ];
  expect(vieramNaFatura(linhas, LISTA).map(i => i.id)).toEqual(['a1', 'a2']);
  expect(vieramNaFatura([], LISTA)).toEqual([]);
});

test('a folha: «É o artigo da casa» nos novos, a secção da lista e o botão que diz quantos saem', () => {
  const folha = fs.readFileSync(path.join(__dirname, '../src/LerFatura.jsx'), 'utf8');
  const produtos = fs.readFileSync(path.join(__dirname, '../src/ProdutosDaFatura.jsx'), 'utf8');
  expect(produtos).toMatch(/rotulo="É o artigo da casa"/);
  expect(folha).toMatch(/produtosComALista\(s\.produtos \|\| \[\], lista\)/);
  expect(folha).toMatch(/Da lista desta ida · \$\{vieram\.length\}/);
  expect(folha).toMatch(/e tirar \$\{saem\.length\} da lista/);
  // O habitual nunca sai: fica para a próxima ida, como no fecho.
  expect(folha).toMatch(/vieram\.filter\(i => !i\.staple && !ficam\[i\.id\]\)/);
  const loja = fs.readFileSync(path.join(__dirname, '../src/store.jsx'), 'utf8');
  expect(loja).toMatch(/const tirar = allItems\(\)\.filter\(i => \(ids \|\| \[\]\)\.includes\(i\.id\) && !i\.staple\);/);
});
