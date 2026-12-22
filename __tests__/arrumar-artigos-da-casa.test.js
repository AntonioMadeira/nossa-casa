// Arrumar os artigos da casa (22/12/2026): «Tirar» guarda o DIA em que saiu,
// e o artigo volta sozinho se acontecer alguma coisa depois; «Mudar o nome»
// deixa o nome antigo como escrita junta.
import { artigosDaCasa, foiTirado } from '../src/artigos-da-casa';
const fs = require('fs');
const path = require('path');

const HOJE = Date.UTC(2026, 11, 22);
const ida = (dia, rotulo) => ({ at: `d${dia}`, artigos: [{ rotulo, corredor: 'Casa' }] });

test('um artigo tirado sai do catálogo — e com ele das sugestões e de «Está na altura»', () => {
  const cat = artigosDaCasa({
    produtos: [{ nome: 'Velas de aniversário', ritmo: 'mensal', foraEm: '2026-12-20', lidos: [] }],
    historico: [ida('2026-10-01', 'Velas de aniversário'), ida('2026-12-01', 'Pão')],
    hoje: HOJE,
  });
  expect(cat.map(a => a.nome)).toEqual(['Pão']);
});

test('volta sozinho se for comprado depois do dia em que saiu, ou se estiver na lista', () => {
  const produtos = [{ nome: 'Velas de aniversário', foraEm: '2026-12-10', lidos: [] }];
  const depois = artigosDaCasa({ produtos, historico: [ida('2026-12-15', 'Velas de aniversário')], hoje: HOJE });
  expect(depois.map(a => a.nome)).toEqual(['Velas de aniversário']);
  const naLista = artigosDaCasa({ produtos, lista: [{ label: 'Velas de aniversário', s: '-' }], hoje: HOJE });
  expect(naLista.map(a => a.nome)).toEqual(['Velas de aniversário']);
});

test('uma compra no próprio dia em que se tirou não o traz — foi a última', () => {
  expect(foiTirado({ fora: 3, ultima: 3, naLista: false })).toBe(true);
  expect(foiTirado({ fora: 3, ultima: 2, naLista: false })).toBe(false);
  expect(foiTirado({ fora: 3, ultima: null, naLista: false })).toBe(true);
  expect(foiTirado({ fora: null, ultima: null, naLista: false })).toBe(false);
  expect(foiTirado({ fora: 3, ultima: 9, naLista: true })).toBe(false);
});

const ler = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const corpo = (src, de, ate) => src.slice(src.indexOf(de), src.indexOf(ate));

test('o store muda o nome com a escrita junta, apaga o produto antigo e passa a lista ao nome novo', () => {
  const store = ler('src/store.jsx');
  const m = corpo(store, 'const mudarNomeDoArtigo = ', 'const tirarDosArtigos = ');
  expect(m).toMatch(/escritaJunta\(a\)/);
  expect(m).toMatch(/sync\.apagarProduto\(pa\.idServidor\)/);
  expect(m).toMatch(/alterarArtigo\(i\.id, \{ label: n \}\)/);
  expect(m).toMatch(/use «Juntar com outro…»/);   // um nome que já existe não se escreve por cima
  const t = corpo(store, 'const tirarDosArtigos = ', 'const ritmoDoArtigo = ');
  expect(t).toMatch(/foraEm: TODAY_KEY\.slice\(1\)/);
  expect(t).toMatch(/artigo\.naLista/);
  // e voltar à lista limpa o dia em que saiu
  expect(corpo(store, 'const criarArtigo = ', 'ultimoIdDeArtigo = Math.max')).toMatch(/foraEm: null/);
});

test('o campo `fora_em` está nos três sítios do servidor e sobe e desce pela ligação', () => {
  expect(ler('db/pocketbase/criar-colecoes.mjs')).toMatch(/txt\('fora_em'/);
  expect(ler('db/pocketbase/acrescentar-campos.mjs')).toMatch(/\['produtos', 'fora_em'/);
  expect(ler('db/pocketbase/pb_migrations/1794100000_produtos_fora_em.js')).toMatch(/name: 'fora_em'/);
  const sync = ler('src/sync.js');
  expect(sync).toMatch(/foraEm: p\.fora_em \|\| null/);
  expect(sync).toMatch(/fora_em: foraEm \|\| ''/);
});

test('a folha tem as três ações, e «Tirar» não aparece num artigo que está na lista', () => {
  const folha = ler('src/ListaQueSugere.jsx');
  for (const r of ['Mudar o nome', 'Juntar com outro…', 'label="Tirar"']) expect(folha).toContain(r);
  expect(folha).toMatch(/\{artigo\.naLista \? null : \(\s*<Acao t=\{t\} label="Tirar"/);
});
