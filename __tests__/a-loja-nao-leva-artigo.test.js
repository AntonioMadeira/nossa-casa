// 22/12/2026, «corrige o "no"»: o nome da loja é escrito pela família e pode ser
// de qualquer género — «no Lidl» está certo, «no Mercearia da Praça» não. A app
// não adivinha o género: escreve «em Lidl», «em Mercearia da Praça».
//
// Enumera TODAS as frases do código em que um artigo («no», «o», «do», «ao»,
// «pelo», «para o», «contra o») vem colado a uma variável de loja.
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '../src');
const ficheiros = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? ficheiros(path.join(d, e.name)) : /\.(js|jsx)$/.test(e.name) ? [path.join(d, e.name)] : []);

const ARTIGO = '(?:[Nn]o|[Oo]|[Dd]o|[Aa]o|pelo|para o|[Cc]ontra o)';
const LOJA = '[^}]*(?:loja|Loja|contra)\\b[^}]*';
const NO_MODELO = new RegExp(`(?:^|[\\s\`(])${ARTIGO} \\$\\{${LOJA}\\}`);
const NO_JSX = new RegExp(`(?:^|[\\s>])${ARTIGO} \\{${LOJA}\\}`);

test('nenhuma frase põe «no»/«o» antes do nome de uma loja', () => {
  const achados = [];
  for (const f of ficheiros(RAIZ)) {
    if (/registo-app\.js$/.test(f)) continue;     // as Novidades contam a história
    fs.readFileSync(f, 'utf8').split('\n').forEach((linha, i) => {
      if (/^\s*(\/\/|\*)/.test(linha)) return;
      if (NO_MODELO.test(linha) || NO_JSX.test(linha)) achados.push(`${path.relative(RAIZ, f)}:${i + 1}: ${linha.trim()}`);
    });
  }
  expect(achados).toEqual([]);
});

test('o guarda apanha o que deve apanhar', () => {
  expect(NO_MODELO.test('`Mais barato no ${l.maisBarato.loja}:`')).toBe(true);
  expect(NO_MODELO.test('texto: `O ${u.loja} é o mais barato.`')).toBe(true);
  expect(NO_JSX.test('mais barata no {comparacao.loja}')).toBe(true);
  expect(NO_JSX.test('Contra o {comparacao.contra}, sobre')).toBe(true);
  expect(NO_MODELO.test('`Mais barato em ${l.maisBarato.loja}:`')).toBe(false);
});
