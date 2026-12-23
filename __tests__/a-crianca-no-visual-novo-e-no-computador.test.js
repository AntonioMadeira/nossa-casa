/**
 * A app da criança no visual novo e no computador (1.53.0, opções A e A de
 * design/a-crianca-no-visual-novo-e-no-computador.dc.html).
 *
 * - O visual novo liga-o a criança, em «O meu perfil», e guarda-se na linha
 *   DELA em `preferencias.visual` — o mesmo caminho da cor.
 * - No computador, um menu lateral com as três áreas, e nas Tarefas o cofre
 *   ao lado. A árvore tem a mesma forma nos dois tamanhos, para uma folha
 *   aberta numa vista atravessar os 1200 px.
 * - Nada do dinheiro da casa, e sem importar a casca dos adultos.
 *
 * Medido no navegador a 1000 e a 1440: a linha em «O meu perfil», o cabeçalho
 * a 28 px, o rodapé em pílula, o menu com as seis entradas, o cofre ao lado,
 * «Pedir um artigo» com o texto escrito a passar de 1000 a 1440, sem alvos
 * abaixo de 44 e sem erros.
 */
const fs = require('fs');
const path = require('path');

const ler = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n');
const kid = ler('src/KidApp.jsx');
const semComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/[^\n]*/gm, '');

describe('o visual novo da criança', () => {
  it('liga-o ela, em «O meu perfil», pelo mesmo caminho da cor', () => {
    const folha = kid.slice(kid.indexOf('function FolhaDoPerfil'), kid.indexOf('function FolhaDoPin'));
    expect(folha).toMatch(/<Row t=\{t\} icon="visual" title="Visual novo"/);
    expect(folha).toMatch(/onPress=\{\(\) => mudarPreferencia\(kid, \{ visual: !s\.visualByUser\?\.\[kid\] \}\)\}/);
  });
  it('o tema leva `t.novo` da escolha DELA', () => {
    expect(kid).toMatch(/const novo = !!\(s\.visualByUser \|\| \{\}\)\[kid\];/);
    expect(kid).toMatch(/const t = novo \? \{ \.\.\.temaBase, novo: true \} : temaBase;/);
  });
  it('a store sobe a escolha de quem está ligado — e a criança está ligada como ela', () => {
    const store = ler('src/store.jsx');
    expect(store).toMatch(/if \(!ses \|\| ses\.nome !== quem\) return;/);
    expect(store).toMatch(/\{ visual: campos\.visual \? 'novo' : 'sempre' \}/);
  });
  it('nenhum canto fixo de sempre ficou na app da criança', () => {
    expect(semComentarios(kid)).not.toMatch(/border\w*Radius: R\.(row|card)\b/);
  });
});

describe('no computador', () => {
  it('a árvore tem a mesma forma nos dois tamanhos', () => {
    const casca = kid.slice(kid.indexOf('export default function KidApp'));
    expect(casca).toMatch(/\{pc \? \(\n\s+\/\/ ── O menu lateral/);
    expect(casca).toMatch(/\{pc \? null : novo \? \(/);
    expect(casca).toMatch(/flexDirection: pc \? 'row' : 'column'/);
  });
  it('o menu tem as três áreas, a pesquisa, o perfil e a saída', () => {
    const casca = kid.slice(kid.indexOf('export default function KidApp'));
    for (const rotulo of ['label="Procurar"', 'accessibilityLabel="O meu perfil"', 'label="Terminar sessão"']) {
      expect(casca).toContain(rotulo);
    }
    expect(casca).toMatch(/\{AREAS_DA_CRIANCA\.map\(x => \(\n\s+<ItemDoMenu /);
  });
  it('os botões são os compactos, só no computador', () => {
    expect(kid).toMatch(/<Compacto\.Provider value=\{pc\}>/);
  });
  it('nas Tarefas, o cofre ao lado — as mesmas somas da vista do cofre', () => {
    expect(kid).toMatch(/\{pc && pesquisa === null && kidTab === 'tarefas' \? <CofreAoLado t=\{t\} kid=\{kid\} \/> : null\}/);
    const lado = kid.slice(kid.indexOf('function CofreAoLado'));
    expect(lado).toMatch(/const balance = st\.vaultOf\(kid\);/);
    expect(lado).toMatch(/const pending = \(st\.kidPts\[kid\] \?\? 0\) - \(s\.paidPts\[kid\] \?\? 0\);/);
  });
});

describe('nada do dinheiro da casa', () => {
  it('a app da criança não importa a casca dos adultos', () => {
    expect(kid).not.toMatch(/from '\.\/desktop\/Desktop'/);
    expect(kid).toMatch(/from '\.\/desktop\/PecasDoMenu'/);
  });
  it('as peças do menu não trazem ecrãs de adultos', () => {
    const pecas = ler('src/desktop/PecasDoMenu.jsx');
    expect(pecas).not.toMatch(/from '\.\.\/screens\//);
    expect(pecas).not.toMatch(/useStore/);
  });
});
