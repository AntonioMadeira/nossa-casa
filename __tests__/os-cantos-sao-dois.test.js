/**
 * Os cantos são dois (1.51.0, 23/12/2026).
 *
 * «Já estou cansado dos desenhos dos cantos… normaliza tudo de uma vez.» Depois
 * dos campos (1.48.0) e dos botões (1.49.0), sobravam 54 cantos escritos à mão
 * e mais cinco na Agenda do computador: as confirmações a 8 por cima de folhas
 * a 24, os avisos e as miniaturas a 6 ao lado de linhas a 16, os blocos e os
 * dias da Agenda do computador a 6 entre botões a 16.
 *
 * A regra, uma só, para toda a app:
 *   · peça (o que se toca, um campo, uma caixa dentro de um cartão, uma
 *     miniatura) — `raioDoToque` / `raioDoCampo` / `raioDaPeca`: 16 no visual
 *     novo, 6 no de sempre;
 *   · cartão ou diálogo — `raioDoCartao`: 24 no visual novo, 8 no de sempre;
 *   · no computador, sempre 16 (`R_INNER`) e 24 (`RAIO`), em qualquer visual.
 * O que é redondo por forma (avatares, pontos, pastilhas) e as marcas pequenas
 * (`R.sm`) ficam fora: um canto de 16 desenharia outra coisa.
 *
 * Este guarda lê o texto de `src/` e recusa um `R.row` ou um `R.card` escrito
 * como canto — fora da escolha entre os dois visuais e das exceções abaixo.
 */
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');

// Onde o visual novo nunca chega: o 6 e o 8 são os cantos certos.
// A app da criança saiu daqui na 1.53.0: tem o visual novo.
const SEM_VISUAL_NOVO = ['src/screens/Login.jsx'];
// Pequeno de mais para 16: ficaria quase um círculo, e é um quadrado.
const PEQUENOS = [['src/sheets/RevisaoDaSemana.jsx', 'width: 24, height: 24, borderRadius: R.row']];

const ficheiros = [];
const andar = (d) => {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) andar(p); else if (/\.jsx?$/.test(f.name)) ficheiros.push(p);
  }
};
andar(path.join(RAIZ, 'src'));

const achados = [];
for (const f of ficheiros) {
  const rel = path.relative(RAIZ, f).replace(/\\/g, '/');
  if (SEM_VISUAL_NOVO.includes(rel)) continue;
  fs.readFileSync(f, 'utf8').split('\n').forEach((linha, i) => {
    if (/^\s*(\/\/|\*)/.test(linha)) return;
    // Só os cantos de borda: o `shadowRadius` da sombra não é um canto.
    const m = linha.match(/border\w*Radius: ([^,}]+)/g) || [];
    for (const r of m) {
      if (!/\bR\.(row|card)\b/.test(r)) continue;
      // A escolha entre os dois visuais: `novo(t) ? RAIO… : R.row`.
      if (/(novo\(t\)|t\.novo) \?/.test(r)) continue;
      if (PEQUENOS.some(([q, txt]) => q === rel && linha.includes(txt))) continue;
      achados.push(`${rel}:${i + 1} · ${r}`);
    }
  });
}

describe('os cantos são dois', () => {
  it('nenhum canto de 6 ou de 8 escrito à mão, fora da escolha entre os visuais', () => {
    expect(achados).toEqual([]);
  });

  it('nenhum canto escrito com um número (fora do `0` de quem o apaga)', () => {
    const mal = [];
    for (const f of ficheiros) {
      const rel = path.relative(RAIZ, f).replace(/\\/g, '/');
      if (SEM_VISUAL_NOVO.includes(rel)) continue;
      fs.readFileSync(f, 'utf8').split('\n').forEach((linha, i) => {
        if (/^\s*(\/\/|\*)/.test(linha)) return;
        if (/border\w*Radius: [1-9]\d*\b/.test(linha)) mal.push(`${rel}:${i + 1}`);
      });
    }
    expect(mal).toEqual([]);
  });

  it('as exceções ainda existem, tal e qual', () => {
    for (const [rel, txt] of PEQUENOS) {
      expect([rel, fs.readFileSync(path.join(RAIZ, rel), 'utf8').includes(txt)]).toEqual([rel, true]);
    }
  });

  it('os valores: peça 16/6, cartão 24/8', () => {
    const ui = fs.readFileSync(path.join(RAIZ, 'src', 'ui.jsx'), 'utf8');
    expect(ui).toMatch(/export const raioDaPeca = raioDoToque;/);
    expect(ui).toMatch(/export const raioDoCartao = \(t\) => \(novo\(t\) \? RAIO : R\.card\);/);
    const { RAIO, RAIO_LINHA } = require('../src/visual-novo');
    const { R } = require('../src/theme');
    expect([RAIO_LINHA, R.row, RAIO, R.card]).toEqual([16, 6, 24, 8]);
  });

  it('a confirmação tem o canto da folha por baixo: 24 no computador e no visual novo', () => {
    for (const rel of ['src/Confirm.jsx', 'src/ConfirmShare.jsx']) {
      const src = fs.readFileSync(path.join(RAIZ, rel), 'utf8');
      expect([rel, /borderRadius: desk \? RAIO : raioDoCartao\(t\)/.test(src)]).toEqual([rel, true]);
    }
  });
});
