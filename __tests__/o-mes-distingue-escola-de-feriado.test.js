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

// Desde 1.54.0 (opção C): a célula é de bolso. As férias são a TINTA da
// célula e uma linha «16 – 31» na lista; o feriado é a bandeira na célula e
// uma linha no dia. Distinguem-se pela forma, não só pela ordem.
test('na célula e na lista do mês, o feriado vem antes do resto da casa', () => {
  const ordem = fonte.match(/const ORDEM_DA_CASA = \{([^}]*)\}/);
  expect(ordem).not.toBeNull();
  const o = Function(`return {${ordem[1]}}`)();
  expect(o.feriado).toBeLessThan(o.escola);
  expect(fonte).toMatch(/daCasaNoDia\(k\)\.filter\(e => !\(e\.ate && e\.ate > e\.day\)\)\s+\.sort\(\(a, b\) => ORDEM_DA_CASA\[a\.diaDaCasa\] - ORDEM_DA_CASA\[b\.diaDaCasa\]\)/);
  expect(fonte).toMatch(/ordem: ORDEM_DA_CASA \}\)/);
});

test('no 25/12/2026 a lista tem as férias numa linha e o Natal no dia', () => {
  const { listaDoMes } = require('../src/desktop/mesDaAgenda');
  const casa = diasDaCasa({ de: 'd2026-11-30', ate: 'd2027-01-03', camadas: { nacionais: true, escola: true }, cobrir: true })
    .map(d => ({ id: d.id, day: d.day, title: d.nome, diaDaCasa: d.tipo, ...(d.ate ? { ate: d.ate } : {}) }));
  const l = listaDoMes({ primeiro: 'd2026-12-01', ultimo: 'd2026-12-31', doDia: () => [], casa, hoje: 'd2026-12-23', escolhido: null,
    ordem: { feriado: 0, aniversario: 1, escola: 2 } });
  const ferias = l.filter(x => x.tipo === 'periodo' && x.e.diaDaCasa === 'escola');
  expect(ferias).toHaveLength(1);
  expect(ferias[0]).toMatchObject({ k: 'd2026-12-16', ate: 'd2026-12-31' });
  const natal = l.find(x => x.k === 'd2026-12-25' && x.tipo === 'dia');
  expect(natal.casa.map(e => e.diaDaCasa)).toEqual(['feriado']);
});

test('cada sinal da casa no mês leva o seu ícone, na célula e na lista', () => {
  const icones = fonte.match(/const ICONE_DA_CASA = \{([^}]*)\}/);
  expect(icones).not.toBeNull();
  expect(Function(`return {${icones[1]}}`)()).toEqual({ escola: 'escola', aniversario: 'bolo', feriado: 'feriado' });
  const mes = fonte.slice(fonte.indexOf('{/* O mês de bolso. */}'), fonte.indexOf(') : (\n      <View style={{ marginHorizontal: -MEIO_INTERVALO'));
  expect((mes.match(/<Icon (?:key=\{e\.id\} )?name=\{ICONE_DA_CASA\[e\.diaDaCasa\]/g) || []).length).toBe(2);
});
