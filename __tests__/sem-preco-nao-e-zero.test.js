// «sem preço», e não «~ 0,00 €» (22/12/2026). Zero não é uma estimativa: é
// não saber. O modo de loja já punha um lápis; faltavam a lista do telefone,
// a do computador e os «sem stock» do carrinho.
const fs = require('fs');
const path = require('path');
const ler = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('nenhum ecrã das compras escreve «~» antes de um preço que pode ser zero', () => {
  const compras = ler('src/screens/Compras.jsx');
  expect(compras).toMatch(/\(done \? \(i\.real \|\| i\.est\) : i\.est\) > 0\s*\? \(done \? EUR\(i\.real \|\| i\.est\) : `~ \$\{EUR\(i\.est\)\}`\) : 'sem preço'/);
  expect(compras).not.toMatch(/\{done \? EUR\(i\.real \|\| i\.est\) : `~ \$\{EUR\(i\.est\)\}`\}/);

  const desktop = ler('src/desktop/Desktop.jsx');
  expect(desktop).toMatch(/\{precoDe\(i, loja\)\.valor > 0\s*\?/);
  expect(desktop).toMatch(/>sem preço<\/Text>/);

  expect(ler('src/sheets/Carrinho.jsx')).toMatch(/\{i\.est > 0 \? `~ \$\{EUR\(i\.est\)\}` : 'sem preço'\}/);
  // e o modo de loja continua com o lápis quando não há estimativa
  expect(ler('src/screens/ModoCompras.jsx')).toMatch(/<Icon name="edit" size=\{18\} color=\{t\.text3\} \/>/);
});
