// «Artigo habitual» segue o ritmo (22/12/2026). A frase debaixo de um artigo
// da lista diz o ritmo de agora; e mudar o ritmo acerta o habitual da lista.
import { fraseDaLista } from '../src/artigos-da-casa';
const fs = require('fs');
const path = require('path');

test('«Artigo habitual» só para «Cada ida»; os outros ritmos dizem o seu nome', () => {
  expect(fraseDaLista('Artigo habitual', true, null)).toBe('Artigo habitual');
  expect(fraseDaLista('Artigo habitual', true, 'cada-ida')).toBe('Artigo habitual');
  expect(fraseDaLista('Artigo habitual', true, 'quinzenal')).toBe('Quinzenal');
  expect(fraseDaLista('Artigo habitual · semanal', true, 'mensal')).toBe('Mensal');   // a semente da demonstração
  expect(fraseDaLista('Artigo habitual', false, 'pedido')).toBe('');
});

test('quem pediu fica; o ritmo põe-se à frente', () => {
  expect(fraseDaLista('Adicionado por Rita · 21/12', false, null)).toBe('Adicionado por Rita · 21/12');
  expect(fraseDaLista('Adicionado por Rita · 21/12', false, 'semanal')).toBe('Semanal · Adicionado por Rita · 21/12');
  expect(fraseDaLista('Adicionado por Tomás', false, 'cada-ida')).toBe('Artigo habitual · Adicionado por Tomás');
  expect(fraseDaLista('Adicionado por Tomás', false, 'pedido')).toBe('Adicionado por Tomás');
});

test('o que entrou pelo ritmo diz o ritmo de agora, e não o de quando entrou', () => {
  expect(fraseDaLista('Pelo ritmo · mensal', false, 'mensal')).toBe('Mensal');
  expect(fraseDaLista('Pelo ritmo · mensal', false, 'quinzenal')).toBe('Quinzenal');
  expect(fraseDaLista('', false, null)).toBe('');
});

test('os ecrãs da lista leem a frase do store, e mudar o ritmo acerta o habitual', () => {
  const ler = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  expect(ler('src/screens/Compras.jsx')).toMatch(/\{st\.fraseDoArtigo\(i\)\}/);
  expect(ler('src/desktop/Desktop.jsx')).toMatch(/st\.fraseDoArtigo\(i\)/);
  const store = ler('src/store.jsx');
  const r = store.slice(store.indexOf('const ritmoDoArtigo = '), store.indexOf('const fraseDoArtigo = '));
  expect(r).toMatch(/const habitual = ritmo === 'cada-ida'/);
  expect(r).toMatch(/alterarArtigo\(i\.id, \{ staple: habitual \}\)/);
});
