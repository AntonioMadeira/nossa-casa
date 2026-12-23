/**
 * A lista ao lado do mês da Agenda no computador (1.54.0, 23/12/2026).
 *
 * Opção C de `design/agenda-do-computador-cinco-alternativas.dc.html`,
 * escolhida pelo dono da casa. O mês de quadrados dizia «Férias do Natal»
 * dezasseis vezes; a lista diz uma, «16 – 31». Isto prova a conta da lista:
 *   · só os dias com alguma coisa, mais hoje e o dia escolhido, mesmo vazios;
 *   · o que dura vários dias é UMA linha, cortada aos limites do mês, no dia
 *     em que começa dentro dele, e antes da linha desse dia;
 *   · o que acabou antes do mês (os dias da grelha do mês anterior) não entra;
 *   · dentro de um dia, a casa vem pela ordem dada (o feriado à frente).
 */
const { listaDoMes } = require('../src/desktop/mesDaAgenda');

const ORDEM = { feriado: 0, aniversario: 1, escola: 2 };
const base = { primeiro: 'd2026-12-01', ultimo: 'd2026-12-31', hoje: 'd2026-12-23', escolhido: null, ordem: ORDEM };
const evs = { 'd2026-12-03': [{ id: 'c', title: 'Consulta', time: '09:00' }] };
const doDia = (k) => evs[k] || [];

describe('a lista do mês', () => {
  it('tem os dias com alguma coisa e hoje — e mais nada', () => {
    const l = listaDoMes({ ...base, doDia, casa: [{ id: 'n', day: 'd2026-12-25', diaDaCasa: 'feriado' }] });
    expect(l.map(x => x.k)).toEqual(['d2026-12-03', 'd2026-12-23', 'd2026-12-25']);
    expect(l.find(x => x.k === 'd2026-12-23')).toMatchObject({ casa: [], eventos: [] });
  });
  it('o dia escolhido entra, mesmo vazio; e hoje noutro mês não entra', () => {
    const l = listaDoMes({ ...base, hoje: 'd2027-01-05', escolhido: 'd2026-12-10', doDia, casa: [] });
    expect(l.map(x => x.k)).toEqual(['d2026-12-03', 'd2026-12-10']);
  });
  it('as férias são UMA linha, cortada ao fim do mês, antes do dia em que começam', () => {
    const casa = [{ id: 'f', day: 'd2026-12-16', ate: 'd2027-01-04', diaDaCasa: 'escola' }];
    const l = listaDoMes({ ...base, escolhido: 'd2026-12-16', doDia, casa });
    const p = l.filter(x => x.tipo === 'periodo');
    expect(p).toHaveLength(1);
    expect(p[0]).toMatchObject({ k: 'd2026-12-16', ate: 'd2026-12-31' });
    const i = l.indexOf(p[0]);
    expect(l[i + 1]).toMatchObject({ tipo: 'dia', k: 'd2026-12-16' });
  });
  it('as férias que vêm do mês anterior começam no dia 1; as que lá acabaram não entram', () => {
    const casa = [
      { id: 'a', day: 'd2026-11-30', ate: 'd2026-11-30', diaDaCasa: 'escola' },
      { id: 'b', day: 'd2026-11-20', ate: 'd2026-11-30', diaDaCasa: 'escola' },
      { id: 'c', day: 'd2026-11-30', ate: 'd2026-12-02', diaDaCasa: 'escola' },
    ];
    const l = listaDoMes({ ...base, doDia: () => [], casa });
    expect(l.filter(x => x.tipo === 'periodo').map(x => [x.e.id, x.k, x.ate])).toEqual([['c', 'd2026-12-01', 'd2026-12-02']]);
  });
  it('num dia, o feriado vem antes do aniversário', () => {
    const casa = [{ id: 'b', day: 'd2026-12-08', diaDaCasa: 'aniversario' }, { id: 'f', day: 'd2026-12-08', diaDaCasa: 'feriado' }];
    const l = listaDoMes({ ...base, doDia: () => [], casa });
    expect(l.find(x => x.k === 'd2026-12-08').casa.map(e => e.id)).toEqual(['f', 'b']);
  });
  it('atravessa a mudança de hora sem saltar nem repetir um dia (março de 2027)', () => {
    const l = listaDoMes({ primeiro: 'd2027-03-01', ultimo: 'd2027-03-31', hoje: 'd2027-03-28', escolhido: 'd2027-03-29',
      doDia: () => [], casa: [] });
    expect(l.map(x => x.k)).toEqual(['d2027-03-28', 'd2027-03-29']);
  });
});
