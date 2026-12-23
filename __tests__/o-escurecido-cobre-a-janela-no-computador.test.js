// No computador, o escurecido de um diálogo cobre a janela toda (1.41.2).
//
// O `<Modal>` do react-native-web sai da raiz e vai para o topo do DOM. No
// telemóvel prende-se à coluna da app (`maxWidth: LARGURA_APP`), senão
// escurecia a fotografia à volta. No computador a app ocupa a janela, e
// preso a 460 deixava uma faixa escura ao meio: a `Sheet` já o sabia desde
// 09/12/2026, o `Confirm` e o `ConfirmShare` não — via-se na confirmação da
// mudança de papel. Este guarda enumera todos os ficheiros com um `<Modal>` e
// exige que quem o prende à coluna leia o contexto do computador.
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '../src');
const todos = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(dir, e.name);
  return e.isDirectory() ? todos(p) : /\.jsx?$/.test(e.name) ? [p] : [];
});

// Tira os comentários: um `<Modal>` citado num comentário não é um Modal.
const semComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const comModal = todos(SRC)
  .map((f) => ({ f: path.relative(SRC, f).replace(/\\/g, '/'), s: semComentarios(fs.readFileSync(f, 'utf8')) }))
  .filter(({ s }) => /<Modal\b/.test(s));

test('a lista dos diálogos é a que se conhece', () => {
  expect(comModal.map((x) => x.f).sort()).toEqual(['Confirm.jsx', 'ConfirmShare.jsx', 'Sheet.jsx']);
});

test.each(comModal.map((x) => [x.f, x.s]))('%s: preso à coluna só fora do computador', (f, s) => {
  if (!/maxWidth: LARGURA_APP/.test(s)) return;
  expect(s).toMatch(/React\.useContext\(CaminhoDaPagina\)/);
  // E a largura presa depende disso: cada linha que a prende ou pergunta pelo
  // `desk` (o `Confirm`) ou é o ramo do telemóvel de um `desk ? … : …` (a `Sheet`).
  const soltas = s.split('\n').filter((l) => /maxWidth: LARGURA_APP/.test(l))
    .filter((l) => !/desk \?/.test(l) && !/^\s*: \{/.test(l));
  expect(soltas).toEqual([]);
});
