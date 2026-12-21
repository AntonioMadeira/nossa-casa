// A rotação semanal de uma tarefa (21/12/2026): `tarefas.roda_desde`.
//
// A tarefa guarda a segunda-feira em que a rotação começou (AAAA-MM-DD); quem
// a tem em cada semana calcula-se no cliente (`src/rotacao.js`). O que se
// prova aqui é o que o servidor guarda e devolve — o PocketBase IGNORA EM
// SILÊNCIO um campo que não conhece, e uma escrita que não se lê de volta
// passa por boa. Cada prova com ⚠ tenta o que NÃO pode acontecer e falha se
// PASSAR.
import PocketBase from 'pocketbase';
import { URL, comecar, criarCasa, criarMembro, prova, igual, recusado, resumo } from './provas.mjs';

const { pb: admin } = await comecar();
const casa = await criarCasa(admin, 'rotacao-A');
const outra = await criarCasa(admin, 'rotacao-B');
const senha = (n) => ({ password: `palavra-de-provas-${n}`, passwordConfirm: `palavra-de-provas-${n}`, verified: true });

const rita = await criarMembro(admin, casa, 'Rita', 'admin', { email: 'rita.rot@exemplo.pt', ...senha(1) });
await criarMembro(admin, casa, 'Tomás', 'adulto', { email: 'tomas.rot@exemplo.pt', ...senha(2) });
const leo = await criarMembro(admin, casa, 'Léo', 'crianca', { password: '246835', passwordConfirm: '246835', verified: true });
await criarMembro(admin, outra, 'Sofia', 'admin', { email: 'sofia.rot@exemplo.pt', ...senha(4) });

const entrar = async (id, palavra) => {
  const c = new PocketBase(URL);
  c.autoCancellation(false);
  await c.collection('membros').authWithPassword(id, palavra);
  return c;
};
const comoRita = await entrar('rita.rot@exemplo.pt', 'palavra-de-provas-1');
const comoTomas = await entrar('tomas.rot@exemplo.pt', 'palavra-de-provas-2');
const comoLeo = await entrar(`${casa.id}_léo`, '246835');
const comoSofia = await entrar('sofia.rot@exemplo.pt', 'palavra-de-provas-4');

const base = { casa: casa.id, recorrencia: 'diaria', urgencia: 1, pontos: 5, autor: rita.id };

console.log('\n── a segunda-feira em que a rotação começou ──');

const roda = await comoRita.collection('tarefas').create({
  ...base, titulo: 'Pôr a mesa', atribuido_a: leo.id, roda_desde: '2026-12-21' });

await prova('a Rita liga a rotação ao criar — e a data volta igual', async () => {
  igual((await admin.collection('tarefas').getOne(roda.id)).roda_desde, '2026-12-21');
});

await prova('o Léo lê a tarefa dele com a data — é com ela que o telemóvel dele calcula a semana', async () => {
  igual((await comoLeo.collection('tarefas').getOne(roda.id)).roda_desde, '2026-12-21');
});

await prova('uma tarefa nasce sem rotação', async () => {
  const t = await comoRita.collection('tarefas').create({ ...base, titulo: 'Regar', atribuido_a: rita.id });
  igual((await admin.collection('tarefas').getOne(t.id)).roda_desde, '');
});

await prova('o Tomás, adulto da casa, desliga-a — e fica vazia', async () => {
  await comoTomas.collection('tarefas').update(roda.id, { roda_desde: '' });
  igual((await admin.collection('tarefas').getOne(roda.id)).roda_desde, '');
});

await prova('e volta a ligá-la noutra segunda-feira', async () => {
  await comoTomas.collection('tarefas').update(roda.id, { roda_desde: '2027-01-04' });
  igual((await admin.collection('tarefas').getOne(roda.id)).roda_desde, '2027-01-04');
});

await prova('⚠ uma data noutro formato é recusada — o cliente conta semanas a partir dela', () =>
  recusado(() => comoRita.collection('tarefas').update(roda.id, { roda_desde: '04/01/2027' })));

await prova('⚠ nem texto solto', () =>
  recusado(() => comoRita.collection('tarefas').update(roda.id, { roda_desde: 'sempre' })));

await prova('⚠ a Sofia, de outra casa, não lhe mexe', () =>
  recusado(() => comoSofia.collection('tarefas').update(roda.id, { roda_desde: '2027-01-11' })));

await prova('…e a data ficou a de antes', async () => {
  igual((await admin.collection('tarefas').getOne(roda.id)).roda_desde, '2027-01-04');
});

resumo();
