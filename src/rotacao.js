// A rotação de uma tarefa entre as crianças (21/12/2026).
//
// O interruptor dizia «Alterna semanalmente. Esta semana: Léo.», e o código
// fazia outra coisa: passava a tarefa à criança SEGUINTE e deixava-a lá, para
// sempre. E vivia só no aparelho de quem o ligou (`s.rotate`, sem campo no
// servidor) — no telemóvel do Tomás a tarefa nem rodava.
//
// Agora a tarefa guarda a SEGUNDA-FEIRA em que a rotação começou
// (`tarefas.roda_desde`), e quem a tem numa semana é uma conta: a criança de
// partida, mais uma por cada semana passada, à volta da lista das crianças.
// Uma conta sobre o mesmo dado dá o mesmo nome em todos os telemóveis, e a
// rotação roda pelo CALENDÁRIO e não por a tarefa ser feita — a lição das
// queixas do OurHome, onde uma criança que falhava parava a rotação.
//
// Puro de propósito: prova-se sem React.

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const UTC = (iso) => { const m = ISO.exec(iso || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : null; };
const paraISO = (ms) => new Date(ms).toISOString().slice(0, 10);
const UM_DIA = 86400000;

// A segunda-feira da semana de `{ y, m, d }` (o `m` conta de 0, como o TODAY).
export const segundaDe = ({ y, m, d }) => {
  const ms = Date.UTC(y, m, d);
  const diaDaSemana = new Date(ms).getUTCDay();         // 0 domingo … 6 sábado
  return paraISO(ms - ((diaDaSemana + 6) % 7) * UM_DIA);
};

export const maisSemanas = (iso, n) => paraISO(UTC(iso) + n * 7 * UM_DIA);

// Semanas inteiras de uma segunda-feira a outra (negativo se `b` vem antes).
export const semanasEntre = (a, b) => Math.round((UTC(b) - UTC(a)) / (7 * UM_DIA));

// Quem tem a tarefa na semana que começa em `segunda`, se começou com `base`
// na semana de `desde`. Quem não é criança não roda: fica com ela.
export const quemNaSemana = (base, criancas, desde, segunda) => {
  const i = (criancas || []).indexOf(base);
  if (i < 0 || !UTC(desde) || !UTC(segunda)) return base;
  const n = criancas.length;
  const k = semanasEntre(segundaDe(dePartes(desde)), segunda);
  return criancas[(((i + k) % n) + n) % n];
};

const dePartes = (iso) => { const m = ISO.exec(iso); return { y: +m[1], m: +m[2] - 1, d: +m[3] }; };

// O interruptor antigo (`s.rotate[id] === true`, só deste aparelho) passava a
// tarefa à criança seguinte. Lê-se como uma rotação que começou na semana
// PASSADA: esta semana continua a ser a criança que o ecrã já mostrava.
export const desdeDoInterruptorAntigo = (segunda) => maisSemanas(segunda, -1);
