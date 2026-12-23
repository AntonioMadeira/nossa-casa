/**
 * Um campo tem o canto do botão (1.48.0, 23/12/2026).
 *
 * Opção A de `design/cantos-dos-campos-no-visual-novo.dc.html`. No visual
 * novo, os botões, as escolhas, o `Segmented` e as linhas tinham canto de 16
 * (`RAIO_LINHA`), e os campos — de texto, de data, de escolha — tinham ficado
 * com o 6 de sempre: na folha «Agendar evento», o «Quem vê» e o «Agendar» a 16
 * e o título, a hora e as notas a 6. A regra de 07/09/2026 é uma forma só para
 * o que se toca, e um campo também se toca.
 *
 * Os campos não tinham um componente comum: eram 77 `<TextInput>` em 32
 * ficheiros, cada um com o seu estilo escrito à mão. Por isso este guarda
 * ENUMERA — lê cada `<TextInput>` de `src/` pela árvore do código (não por
 * expressões regulares, que se enganam com comentários) e exige que o canto
 * venha de `raioDoCampo(t)`: no próprio estilo, num `campo` partilhado do
 * mesmo ficheiro, ou na caixa que o desenha, se o campo não tiver borda.
 * Os que não têm caixa nenhuma estão abaixo, com a razão.
 */
const fs = require('fs');
const path = require('path');
const babel = require('@babel/parser');

const RAIZ = path.join(__dirname, '..');

// Campos sem borda própria, dentro de uma caixa que a desenha — e a caixa
// tem o canto certo. A chave é o ficheiro; o valor, quantos há nele.
const NUMA_CAIXA = {
  'src/CampoData.jsx': 'a caixa e o contorno por cima (linhas do `borderRadius: raioDoCampo(t)`)',
  'src/CampoDeEscolha.jsx': 'a pesquisa da lista, numa caixa com raioDoCampo',
  'src/ListaQueSugere.jsx': 'o campo do artigo, numa caixa com raioDoCampo',
  'src/screens/Saude.jsx': 'a pesquisa da medicação e a das notas, em caixas com raioDoCampo',
  'src/sheets/ProdutosEPrecos.jsx': 'a pesquisa, numa caixa com raioDoCampo',
  // O computador desenha sempre a 16 (`R_INNER`), em qualquer dos visuais.
  'src/desktop/Desktop.jsx': 'a pesquisa da lista de compras e a entrada rápida, em caixas com R_INNER (16)',
};
// Sem caixa nenhuma: só uma linha por baixo. Não há canto para seguir.
const SO_UMA_LINHA = {
  'src/KidApp.jsx': 'a pesquisa da criança, branca sobre o cabeçalho (opção C de design/campo-de-pesquisa.dc.html)',
  'src/sheets/FichaEquipamento.jsx': 'o nome de uma fotografia, escrito na barra por cima dela',
};

const ficheiros = [];
const andar = (d) => {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) andar(p); else if (/\.jsx?$/.test(f.name)) ficheiros.push(p);
  }
};
andar(path.join(RAIZ, 'src'));

const campos = [];
for (const f of ficheiros) {
  const src = fs.readFileSync(f, 'utf8');
  if (!src.includes('<TextInput')) continue;
  const rel = path.relative(RAIZ, f).replace(/\\/g, '/');
  const ast = babel.parse(src, { sourceType: 'module', plugins: ['jsx'] });
  const partilhados = [];
  const visitar = (no) => {
    if (!no || typeof no.type !== 'string') return;
    if (no.type === 'JSXOpeningElement' && no.name && no.name.name === 'TextInput') {
      const st = no.attributes.find(a => a.name && a.name.name === 'style');
      campos.push({ rel, linha: no.loc.start.line, estilo: st ? src.slice(st.start, st.end) : '' });
    }
    if (no.type === 'VariableDeclarator' && no.id && no.id.name === 'campo' && no.init) {
      partilhados.push({ rel, def: src.slice(no.init.start, no.init.end) });
    }
    for (const k of Object.keys(no)) {
      if (k === 'loc') continue;
      const v = no[k];
      if (Array.isArray(v)) v.forEach(visitar); else if (v && typeof v.type === 'string') visitar(v);
    }
  };
  visitar(ast.program);
  campos.filter(c => c.rel === rel).forEach(c => { c.partilhados = partilhados; c.fonte = src; });
}

// `{campo}`, `campo(t)`, `...campo`, `...campo(t)` — mas não `t.campo` nem `outroCampo`.
const usaCampo = (estilo) => /(^|\.\.\.|[^.\w])campo(\(t\))?([^\w(]|$)/.test(estilo.replace(/^style=\{/, ' '));
const temBorda = (estilo) => /border(Width|Color)\b/.test(estilo) && !/borderBottom(Width|Color)/.test(estilo);

describe('cada campo de texto tem o canto do botão', () => {
  it('há campos para ler (o guarda não passa por não encontrar nada)', () => {
    expect(campos.length).toBeGreaterThan(70);
  });

  it('o canto vem de `raioDoCampo(t)` — no estilo, no `campo` partilhado ou na caixa', () => {
    const mal = [];
    for (const c of campos) {
      if (/raioDoCampo\(t\)/.test(c.estilo)) continue;
      if (usaCampo(c.estilo)) {
        if (c.partilhados.length && c.partilhados.every(p => /raioDoCampo\(t\)/.test(p.def))) continue;
        mal.push(`${c.rel}:${c.linha} · o \`campo\` partilhado não usa raioDoCampo`);
        continue;
      }
      if (!temBorda(c.estilo) && (NUMA_CAIXA[c.rel] || SO_UMA_LINHA[c.rel])) continue;
      mal.push(`${c.rel}:${c.linha} · ${c.estilo.replace(/\s+/g, ' ').slice(0, 90)}`);
    }
    expect(mal).toEqual([]);
  });

  it('nenhum campo escreve o canto à mão (`R.row`, `R.card`, um número)', () => {
    const mal = campos
      .filter(c => /borderRadius: (R\.\w+|\d+)/.test(c.estilo))
      .map(c => `${c.rel}:${c.linha}`);
    expect(mal).toEqual([]);
  });

  it('quem está numa caixa tem a caixa com o canto certo, no mesmo ficheiro', () => {
    for (const rel of Object.keys(NUMA_CAIXA)) {
      const src = fs.readFileSync(path.join(RAIZ, rel), 'utf8');
      expect([rel, /raioDoCampo\(t\)|R_INNER/.test(src)]).toEqual([rel, true]);
    }
  });

  it('as listas de exceção não têm ficheiros que já não existem ou já não precisam', () => {
    const comCampos = new Set(campos.map(c => c.rel));
    for (const rel of [...Object.keys(NUMA_CAIXA), ...Object.keys(SO_UMA_LINHA)]) {
      expect([rel, comCampos.has(rel)]).toEqual([rel, true]);
    }
  });
});

// Botões com cara de campo: ficam ao lado de um campo e desenham-se como ele.
// O «Prazo» ficou a 6 na primeira volta — o guarda só lia `<TextInput>` e a
// fotografia da Nova Tarefa no visual novo é que o mostrou.
const COM_CARA_DE_CAMPO = [
  ['src/sheets/NovaTarefa.jsx', "'Tirar o prazo' : 'Pôr prazo para hoje'"],
  ['src/screens/Tarefas.jsx', "'Tirar o prazo' : 'Pôr prazo para hoje'"],
];
describe('os botões com cara de campo também', () => {
  it.each(COM_CARA_DE_CAMPO)('%s — o prazo, ao lado dos pontos', (rel, rotulo) => {
    const src = fs.readFileSync(path.join(RAIZ, rel), 'utf8');
    const i = src.indexOf(rotulo);
    expect(i).toBeGreaterThan(0);
    const bloco = src.slice(i, src.indexOf('}}', i));
    expect(bloco).toMatch(/borderRadius: raioDoCampo\(t\)/);
  });
});

describe('o valor', () => {
  const ui = fs.readFileSync(path.join(RAIZ, 'src', 'ui.jsx'), 'utf8');
  it('16 no visual novo, 6 no de sempre — os mesmos dois dos botões', () => {
    // Desde a 1.49.0 o campo e o botão têm o MESMO valor, e não dois iguais.
    expect(ui).toMatch(/export const raioDoToque = \(t\) => \(novo\(t\) \? RAIO_LINHA : R\.row\);/);
    expect(ui).toMatch(/export const raioDoCampo = raioDoToque;/);
    const { RAIO_LINHA } = require('../src/visual-novo');
    const { R } = require('../src/theme');
    expect([RAIO_LINHA, R.row]).toEqual([16, 6]);
  });
  it('o campo de escolha (a linha que abre a lista) também o segue', () => {
    const escolha = fs.readFileSync(path.join(RAIZ, 'src', 'CampoDeEscolha.jsx'), 'utf8');
    expect((escolha.match(/borderRadius: raioDoCampo\(t\)/g) || []).length).toBeGreaterThanOrEqual(2);
    const data = fs.readFileSync(path.join(RAIZ, 'src', 'CampoData.jsx'), 'utf8');
    expect((data.match(/borderRadius: raioDoCampo\(t\)/g) || []).length).toBe(2);
  });
});
