/**
 * O mês da Agenda no computador (23/12/2026): as férias da escola e os
 * feriados eram a mesma pastilha cinzenta, sem sinal — «Férias do Natal» lia-se
 * como um feriado. E no 25/12 as férias, que começaram a 16, ficavam à frente e
 * o feriado do Natal ia para o «+1».
 *
 * Prova as duas metades: o dia 25/12/2026 tem as duas coisas (senão este guarda
 * não guarda nada), e a célula do mês ordena o feriado primeiro, mostra duas e
 * desenha o ícone de cada uma.
 */
const fs = require('fs');
const path = require('path');
const { diasDaCasa } = require('../src/calendario-da-casa');

const fonte = fs.readFileSync(path.join(__dirname, '../src/desktop/Desktop.jsx'), 'utf8');

test('o 25/12/2026 é feriado e é férias da escola', () => {
  const dias = diasDaCasa({ de: 'd2026-12-01', ate: 'd2026-12-31', camadas: { nacionais: true, escola: true }, cobrir: true });
  const no25 = dias.filter(e => e.day === 'd2026-12-25' || (e.ate && e.day < 'd2026-12-25' && 'd2026-12-25' <= e.ate));
  expect(no25.map(e => e.tipo).sort()).toEqual(['escola', 'feriado']);
});

test('na célula do mês, o feriado vem antes das férias', () => {
  const ordem = fonte.match(/const ORDEM_DA_CASA = \{([^}]*)\}/);
  expect(ordem).not.toBeNull();
  const o = Function(`return {${ordem[1]}}`)();
  expect(o.feriado).toBeLessThan(o.escola);
  expect(fonte).toMatch(/daCasaNoDia\(k\)\.sort\(\(a, b\) => ORDEM_DA_CASA\[a\.diaDaCasa\] - ORDEM_DA_CASA\[b\.diaDaCasa\]\)/);
  expect(fonte).toMatch(/const faixasDoDia = casa\.slice\(0, 2\);/);
});

test('cada pastilha da casa no mês leva o seu ícone', () => {
  const icones = fonte.match(/const ICONE_DA_CASA = \{([^}]*)\}/);
  expect(icones).not.toBeNull();
  expect(Function(`return {${icones[1]}}`)()).toEqual({ escola: 'escola', aniversario: 'bolo', feriado: 'feriado' });
  const celula = fonte.slice(fonte.indexOf('{faixasDoDia.map(e => ('), fonte.indexOf('{vistos.map(e => ('));
  expect(celula).toMatch(/<Icon name=\{ICONE_DA_CASA\[e\.diaDaCasa\]/);
});
