// «Juntar com outro…» nos artigos da casa (22/12/2026). O nome que sai fica
// como escrita do produto que fica — e tudo o que tinha esse nome passa a
// contar como o outro, sem reescrever nada do que ficou para trás.
import { artigosDaCasa, juntosDe, precosComJuntos, escritaJunta } from '../src/artigos-da-casa';
import { chaveDoArtigo } from '../src/precos';
import { reconhecer } from '../src/fatura-linhas';
import { escritasDe, semAEscrita } from '../src/produtos-e-precos';
const fs = require('fs');
const path = require('path');

const HOJE = Date.UTC(2026, 11, 22);
const CAFE = { nome: 'Café moído · 250 g', corredor: 'Mercearia', ignorar: false, ritmo: 'quinzenal',
  lidos: [{ nif: '500', texto: 'CAFE MOIDO 250G' }, escritaJunta('Café moído 250g')] };

test('a escrita junta é marcada, sem loja, e o mapa vai do nome que saiu para o que ficou', () => {
  expect(escritaJunta('  Café moído 250g ')).toEqual({ nif: '', texto: 'Café moído 250g', junto: true });
  const m = juntosDe([CAFE, { nome: 'Outro', ignorar: true, lidos: [escritaJunta('Xpto')] }]);
  expect([...m.entries()]).toEqual([[chaveDoArtigo('Café moído 250g'), 'Café moído · 250 g']]);
});

test('as idas, os preços e a lista com o nome que saiu contam como o que ficou — e não lhe mudam o nome', () => {
  const cat = artigosDaCasa({
    produtos: [CAFE],
    historico: [{ at: 'd2026-12-01', artigos: [{ rotulo: 'Café moído 250g', corredor: 'Outro' }] }],
    precos: [{ rotulo: 'Café moído 250g', artigo: chaveDoArtigo('Café moído 250g'), dia: '2026-12-15', valor: 2.49 }],
    lista: [{ label: 'Café moído 250g', s: '-' }],
    hoje: HOJE,
  });
  expect(cat).toHaveLength(1);
  expect(cat[0]).toMatchObject({ nome: 'Café moído · 250 g', corredor: 'Mercearia', ritmo: 'quinzenal', naLista: true, preco: 2.49, ultima: 7 });
});

test('um produto que ainda tem o nome que saiu (outro telemóvel) não manda no artigo', () => {
  const cat = artigosDaCasa({ produtos: [CAFE, { nome: 'Café moído 250g', corredor: 'Bebidas', ritmo: 'mensal', lidos: [] }], hoje: HOJE });
  expect(cat.map(a => [a.nome, a.corredor, a.ritmo])).toEqual([['Café moído · 250 g', 'Mercearia', 'quinzenal']]);
});

test('os preços leem-se pela chave do que ficou, e a lista é a mesma enquanto nada muda', () => {
  const precos = [{ artigo: chaveDoArtigo('Café moído 250g'), loja: 'A', valor: 2 }, { artigo: chaveDoArtigo('Pão'), loja: 'A', valor: 1 }];
  const produtos = [CAFE];
  const p = precosComJuntos(precos, produtos);
  expect(p.map(x => x.artigo)).toEqual([chaveDoArtigo('Café moído · 250 g'), chaveDoArtigo('Pão')]);
  expect(precos[0].artigo).toBe(chaveDoArtigo('Café moído 250g'));   // a observação não muda
  expect(precosComJuntos(precos, produtos)).toBe(p);
  const sem = [{ nome: 'Pão', lidos: [] }];
  expect(precosComJuntos(precos, sem)).toBe(precos);
});

test('uma linha de fatura com o nome que saiu é reconhecida como o que ficou', () => {
  expect(reconhecer({ lido: 'Café moído 250g' }, '999', [CAFE])).toMatchObject({ estado: 'ligado', produto: 'Café moído · 250 g' });
});

test('a ficha mostra a escrita junta, e «Desligar» separa-os outra vez', () => {
  const e = escritasDe(CAFE, () => 'Continente');
  expect(e[1]).toEqual({ nif: '', texto: 'Café moído 250g', junto: true, loja: null });
  const solto = semAEscrita(CAFE, e[1]);
  expect(juntosDe([solto]).size).toBe(0);
  expect(artigosDaCasa({ produtos: [solto], lista: [{ label: 'Café moído 250g', s: '-' }], hoje: HOJE })).toHaveLength(2);
});

test('a folha tem o «Juntar com outro…» e o store junta, apaga o produto que sai e escreve no registo', () => {
  const folha = fs.readFileSync(path.join(__dirname, '../src/ListaQueSugere.jsx'), 'utf8');
  expect(folha).toMatch(/Juntar com outro…/);
  expect(folha).toMatch(/st\.juntarArtigos\(artigo, para\)/);
  const store = fs.readFileSync(path.join(__dirname, '../src/store.jsx'), 'utf8');
  const corpo = store.slice(store.indexOf('const juntarArtigos = '), store.indexOf('const ritmoDoArtigo = '));
  expect(corpo).toMatch(/escritaJunta\(a\)/);
  expect(corpo).toMatch(/sync\.apagarProduto\(pa\.idServidor\)/);
  expect(corpo).toMatch(/juntou-se a/);
  expect(store).toMatch(/precos: precosComJuntos\(/);
  expect(fs.readFileSync(path.join(__dirname, '../src/sync.js'), 'utf8')).toMatch(/export async function apagarProduto\(/);
});

test('a ficha de um produto tem o ritmo, o mesmo dos artigos da casa', () => {
  const ficha = fs.readFileSync(path.join(__dirname, '../src/sheets/ProdutosEPrecos.jsx'), 'utf8');
  expect(ficha).toMatch(/<CampoDoRitmo t=\{t\} valor=\{\(artigo && artigo\.ritmo\) \|\| produto\.ritmo\}/);
  expect(ficha).toMatch(/st\.ritmoDoArtigo\(nome, produto\.corredor, v\)/);
});
