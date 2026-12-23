// O espaçamento é 2 / 4 / 8 / 16 / 24 (CLAUDE.md, «Sistema visual»).
//
// 23/12/2026, 1.45.0 — opção C de design/o-que-falta-decidir.dc.html: os 51
// `gap: 12` passaram a 8 (todos eram o espaço DENTRO de uma fila: ícone, texto,
// valor). O protótipo não tem nenhum `gap: 12`.
//
// Este guarda LÊ o código como texto. Duas coisas:
//   1. `gap: 12` não volta — nem `rowGap`/`columnGap`, nem `12px` no CSS do
//      documento exportado.
//   2. os outros valores fora da escala que ainda existem (eram ruído antigo,
//      e não estavam na lista) ficam com o número CONGELADO: podem descer, não
//      podem subir. Quando um descer, baixe-se aqui o teto.
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const ficheiros = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
  const p = path.join(dir, e.name);
  if (e.isDirectory()) return ficheiros(p);
  return /\.(jsx?|tsx?)$/.test(e.name) ? [p] : [];
});
const TODOS = [...ficheiros(path.join(RAIZ, 'src')), path.join(RAIZ, 'App.jsx')];
const GAP = /\b(?:gap|rowGap|columnGap):\s*'?(\d+)(px)?'?/g;

const ocorrencias = () => {
  const porValor = {};
  const onde = {};
  for (const f of TODOS) {
    const s = fs.readFileSync(f, 'utf8');
    let m;
    while ((m = GAP.exec(s))) {
      const v = Number(m[1]);
      porValor[v] = (porValor[v] || 0) + 1;
      (onde[v] = onde[v] || []).push(path.relative(RAIZ, f));
    }
  }
  return { porValor, onde };
};

const ESCALA = new Set([0, 2, 4, 8, 16, 24]);

// O teto de cada valor fora da escala, contado a 23/12/2026.
const TETO = { 1: 11, 3: 6, 5: 2, 6: 7, 10: 18, 14: 14 };

describe('O espaçamento é da escala', () => {
  test('nenhum gap de 12', () => {
    const { onde } = ocorrencias();
    expect(onde[12] || []).toEqual([]);
  });

  test('nenhum valor fora da escala que não estivesse já cá', () => {
    const { porValor, onde } = ocorrencias();
    const novos = Object.keys(porValor).map(Number)
      .filter(v => !ESCALA.has(v) && !(v in TETO))
      .map(v => `${v}: ${[...new Set(onde[v])].join(', ')}`);
    expect(novos).toEqual([]);
  });

  test('os que já cá estavam não crescem', () => {
    const { porValor } = ocorrencias();
    const cresceram = Object.entries(TETO)
      .filter(([v, teto]) => (porValor[v] || 0) > teto)
      .map(([v, teto]) => `gap ${v}: ${porValor[v]} (teto ${teto})`);
    expect(cresceram).toEqual([]);
  });

  test('o guarda vê o que procura', () => {
    // Um guarda que não encontra nada passa sempre. A escala tem de aparecer.
    const { porValor } = ocorrencias();
    expect(porValor[2]).toBeGreaterThan(50);
    expect(porValor[8]).toBeGreaterThan(0);
  });
});
