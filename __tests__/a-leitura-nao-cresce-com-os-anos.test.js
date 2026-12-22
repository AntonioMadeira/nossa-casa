// A leitura da casa não cresce com os anos (22/12/2026). As idas às compras e
// os artigos delas vinham todos, de sempre; pedem-se a lista aberta e o último
// ano, como os preços. A prova a sério — que a aberta continua a vir — é a do
// servidor (`provar-compras.mjs`): um filtro recusado cai para uma lista vazia.
const fs = require('fs');
const path = require('path');
const pb = fs.readFileSync(path.join(__dirname, '../src/pocketbase.js'), 'utf8');
const bloco = pb.slice(pb.indexOf('const OPCOES_POR_COLECAO = {'), pb.indexOf('// ── O token de FICHEIRO'));

test('as idas e os artigos pedem-se com a lista aberta e o último ano', () => {
  expect(bloco).toMatch(/listas_compras: \{ filtro: \(\) => `fechada_em = "" \|\| fechada_em >= "\$\{umAnoAtras\(\)\} 00:00:00"` \}/);
  expect(bloco).toMatch(/artigos: \{ filtro: \(\) => `lista\.fechada_em = "" \|\| lista\.fechada_em >= "\$\{umAnoAtras\(\)\} 00:00:00"` \}/);
  expect(pb).toMatch(/const umAnoAtras = \(\) => new Date\(Date\.now\(\) - 366 \* 86400000\)\.toISOString\(\)\.slice\(0, 10\);/);
});

test('o ano é o mesmo que o histórico guarda, e a prova do servidor existe', () => {
  const artigos = fs.readFileSync(path.join(__dirname, '../src/artigos-da-casa.js'), 'utf8');
  expect(artigos).toMatch(/agora - 366 \* 86400000/);
  const prova = fs.readFileSync(path.join(__dirname, '../db/pocketbase/provar-compras.mjs'), 'utf8');
  expect(prova).toMatch(/a leitura traz a aberta e o último ano, e não uma ida de há dois anos/);
  expect(prova).toMatch(/a lista ABERTA não veio/);
});
