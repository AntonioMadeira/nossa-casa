/**
 * O que se toca tem um canto só (1.49.0, 23/12/2026).
 *
 * Opção A de `design/botoes-a-6-no-visual-novo.dc.html`. Depois dos campos
 * (1.48.0, `o-campo-tem-o-canto-do-botao`), ficavam 69 tocáveis com o canto de
 * 6 escrito à mão (`R.row`): no visual novo, o «Cancelar» e o «Apagar» das
 * confirmações, o `BotaoCompacto` (29 sítios), as setas do calendário e da
 * paginação e os dias do «Ver mês» tinham 6, ao lado do «Guardar», das linhas
 * e dos campos a 16. A regra de 07/09/2026 — reconfirmada duas vezes a
 * 23/12/2026 — é uma forma só para o que se toca.
 *
 * O canto vem agora de `raioDoToque(t)` (`src/ui.jsx`): 16 no visual novo, 6
 * no de sempre. Este guarda lê cada `<Pressable>` e `<Tap>` de `src/` pela
 * árvore do código e recusa um `borderRadius` escrito à mão no estilo.
 * A primeira contagem, só dos que têm borda, deu 71 e deixava de fora o
 * «Apagar» da confirmação, que não tem borda — por isso aqui não se exige.
 */
const fs = require('fs');
const path = require('path');
const babel = require('@babel/parser');

const RAIZ = path.join(__dirname, '..');

// Onde o visual novo nunca chega — e por isso o 6 é o canto certo.
const SEM_VISUAL_NOVO = {
  'src/screens/Login.jsx': 'a entrada: ainda não se sabe quem é, e o visual novo é de cada pessoa',
  'src/KidApp.jsx': 'a app da criança não tem o visual novo (TAREFAS, «Visual novo — o que falta»)',
};
// O computador desenha os seus tocáveis com `R_INNER` (16) em qualquer visual.
const COMPUTADOR = /^src\/desktop\//;

const ficheiros = [];
const andar = (d) => {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) andar(p); else if (/\.jsx?$/.test(f.name)) ficheiros.push(p);
  }
};
andar(path.join(RAIZ, 'src'));

const tocaveis = [];
for (const f of ficheiros) {
  const src = fs.readFileSync(f, 'utf8');
  const rel = path.relative(RAIZ, f).replace(/\\/g, '/');
  const ast = babel.parse(src, { sourceType: 'module', plugins: ['jsx'] });
  const visitar = (no) => {
    if (!no || typeof no.type !== 'string') return;
    if (no.type === 'JSXOpeningElement' && no.name && ['Pressable', 'Tap'].includes(no.name.name)) {
      const st = no.attributes.find(a => a.name && a.name.name === 'style');
      tocaveis.push({ rel, linha: no.loc.start.line, estilo: st ? src.slice(st.start, st.end) : '' });
    }
    for (const k of Object.keys(no)) {
      if (k === 'loc') continue;
      const v = no[k];
      if (Array.isArray(v)) v.forEach(visitar); else if (v && typeof v.type === 'string') visitar(v);
    }
  };
  visitar(ast.program);
}

describe('o que se toca tem um canto só', () => {
  it('há tocáveis para ler (o guarda não passa por não encontrar nada)', () => {
    expect(tocaveis.length).toBeGreaterThan(200);   // 246 a 23/12/2026
  });

  it('nenhum tocável escreve `R.row` à mão — o canto vem de `raioDoToque(t)`', () => {
    const mal = tocaveis
      .filter(c => !SEM_VISUAL_NOVO[c.rel] && !COMPUTADOR.test(c.rel))
      .filter(c => /borderRadius: R\.row\b/.test(c.estilo))
      .map(c => `${c.rel}:${c.linha}`);
    expect(mal).toEqual([]);
  });

  it('os sítios sem visual novo ainda existem e ainda têm tocáveis com canto', () => {
    for (const rel of Object.keys(SEM_VISUAL_NOVO)) {
      expect([rel, tocaveis.some(c => c.rel === rel && /borderRadius/.test(c.estilo))]).toEqual([rel, true]);
    }
  });

  it('os botões partilhados seguem-no: BotaoCompacto, PastilhaTocavel, Pager e o −/+ dos números', () => {
    const ui = fs.readFileSync(path.join(RAIZ, 'src', 'ui.jsx'), 'utf8');
    const de = (nome) => ui.slice(ui.indexOf(`export const ${nome}`), ui.indexOf('\n);\n', ui.indexOf(`export const ${nome}`)));
    expect(de('PastilhaTocavel')).toMatch(/borderRadius: raioDoToque\(t\)/);
    expect((de('Pager').match(/borderRadius: raioDoToque\(t\)/g) || []).length).toBe(2);
    expect(ui).toMatch(/borderRadius: raioDoToque\(t\),\s+\/\/ o canto de tudo o que se toca/);
    expect(ui).toMatch(/width: 44, height: 44, borderRadius: raioDoToque\(t\), borderWidth: 1/);
  });

  it('a confirmação: «Cancelar» e o botão que confirma têm o mesmo canto', () => {
    const c = fs.readFileSync(path.join(RAIZ, 'src', 'Confirm.jsx'), 'utf8');
    expect((c.match(/borderRadius: raioDoToque\(t\)/g) || []).length).toBe(2);
    expect(c).not.toMatch(/borderRadius: R\.row/);
  });
});

describe('o valor', () => {
  it('16 no visual novo, 6 no de sempre; e o do campo é o mesmo valor', () => {
    const ui = fs.readFileSync(path.join(RAIZ, 'src', 'ui.jsx'), 'utf8');
    expect(ui).toMatch(/export const raioDoToque = \(t\) => \(novo\(t\) \? RAIO_LINHA : R\.row\);/);
    expect(ui).toMatch(/export const raioDoCampo = raioDoToque;/);
  });
});
