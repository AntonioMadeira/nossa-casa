// Os passos, as notas e o «escolher» quem vê nas tarefas (10/12/2026).
//
// «As tarefas podem ter subtarefas e notas… e devem poder ser partilhadas
// apenas para a pessoa, para a casa, ou escolher individualmente.» Opção A de
// `design/tarefas-subtarefas-notas-partilha.dc.html`.
//
// Uma tarefa «escolher» só é devolvida a quem a criou, a quem a tem atribuída e
// a quem está no `ve` — o resto da casa NÃO A RECEBE (INVARIANTE #3), nem o
// registo dela. Cada prova tenta o que não pode acontecer e falha se PASSAR.
//
// ⚠ E os passos e as notas LEEM-SE DE VOLTA: o PocketBase aceita um `update` e
// ignora em silêncio o campo que não conhece — uma escrita que não se relê
// passa por boa.
import PocketBase from 'pocketbase';
import { URL, comecar, criarCasa, criarMembro, prova, igual, recusado, resumo } from './provas.mjs';

const { pb: admin } = await comecar();
const casa = await criarCasa(admin, 'escolher-A');
const outra = await criarCasa(admin, 'escolher-B');
const senha = (n) => ({ password: `palavra-de-provas-${n}`, passwordConfirm: `palavra-de-provas-${n}`, verified: true });

const rita = await criarMembro(admin, casa, 'Rita', 'admin', { email: 'rita.escolher@exemplo.pt', ...senha(1) });
const tomas = await criarMembro(admin, casa, 'Tomás', 'adulto', { email: 'tomas.escolher@exemplo.pt', ...senha(2) });
const avo = await criarMembro(admin, casa, 'Lurdes', 'adulto', { email: 'lurdes.escolher@exemplo.pt', ...senha(3) });
const leo = await criarMembro(admin, casa, 'Léo', 'crianca', { password: '246824', passwordConfirm: '246824', verified: true });
const sofia = await criarMembro(admin, outra, 'Sofia', 'admin', { email: 'sofia.escolher@exemplo.pt', ...senha(4) });

const entrar = async (id, palavra) => {
  const c = new PocketBase(URL);
  c.autoCancellation(false);
  await c.collection('membros').authWithPassword(id, palavra);
  return c;
};
const comoRita = await entrar('rita.escolher@exemplo.pt', 'palavra-de-provas-1');
const comoTomas = await entrar('tomas.escolher@exemplo.pt', 'palavra-de-provas-2');
const comoAvo = await entrar('lurdes.escolher@exemplo.pt', 'palavra-de-provas-3');
const comoLeo = await entrar(`${casa.id}_léo`, '246824');
const comoSofia = await entrar('sofia.escolher@exemplo.pt', 'palavra-de-provas-4');

const quantas = async (cliente, colecao, filtro) =>
  (await cliente.collection(colecao).getFullList({ filter: filtro })).length;

const base = { casa: casa.id, recorrencia: 'uma_vez', urgencia: 0, pontos: 0 };
const PASSOS = [{ t: 'Encomendar o bolo', feito: true }, { t: 'Convites para a turma', feito: false }];
const NOTAS = 'Bolo SEM frutos secos — a Inês é alérgica.';

console.log('\n── os passos e as notas ──');

let festa = null;
await prova('a Rita cria uma tarefa «escolher» para si e o Tomás, com passos e notas', async () => {
  festa = await comoRita.collection('tarefas').create({
    ...base, titulo: 'Festa de anos da Mia', autor: rita.id, atribuido_a: rita.id,
    visibilidade: 'escolher', ve: [rita.id, tomas.id], passos: PASSOS, notas: NOTAS });
});

await prova('⚠ os passos e as notas leem-se de volta — não foram ignorados em silêncio', async () => {
  const lida = await comoRita.collection('tarefas').getOne(festa.id);
  // O servidor guarda o JSON com as chaves por outra ordem: compara-se o conteúdo.
  igual(JSON.stringify(lida.passos.map(p => [p.t, p.feito])), JSON.stringify(PASSOS.map(p => [p.t, p.feito])));
  igual(lida.notas, NOTAS);
  igual(lida.visibilidade, 'escolher');
  igual([...lida.ve].sort().join(','), [rita.id, tomas.id].sort().join(','));
});

console.log('\n── quem a vê ──');

await prova('o Tomás, que está na lista, vê-a', async () => {
  igual(await quantas(comoTomas, 'tarefas', `id = "${festa.id}"`), 1);
});

await prova('⚠ a Lurdes, adulta da casa fora da lista, NÃO a vê — nem na lista, nem pelo id', async () => {
  igual(await quantas(comoAvo, 'tarefas', `id = "${festa.id}"`), 0);
  await recusado(() => comoAvo.collection('tarefas').getOne(festa.id));
});

await prova('⚠ o Léo, fora da lista, não a vê', async () => {
  igual(await quantas(comoLeo, 'tarefas', `id = "${festa.id}"`), 0);
  await recusado(() => comoLeo.collection('tarefas').getOne(festa.id));
});

await prova('⚠ a Sofia, de outra casa, não a vê', async () => {
  igual(await quantas(comoSofia, 'tarefas', `id = "${festa.id}"`), 0);
});

await prova('⚠ a Lurdes não a altera nem a apaga', async () => {
  await recusado(() => comoAvo.collection('tarefas').update(festa.id, { titulo: 'x' }));
  await recusado(() => comoAvo.collection('tarefas').delete(festa.id));
});

await prova('o Tomás, que a vê, marca um passo — e lê-se de volta', async () => {
  const passos = [PASSOS[0], { ...PASSOS[1], feito: true }];
  await comoTomas.collection('tarefas').update(festa.id, { passos });
  const lida = await comoRita.collection('tarefas').getOne(festa.id);
  igual(lida.passos[1].feito, true);
});

await prova('⚠ mas o Tomás não muda quem a vê — a lista é de quem a criou', async () => {
  await recusado(() => comoTomas.collection('tarefas').update(festa.id, { ve: [rita.id, tomas.id, avo.id] }));
  await recusado(() => comoTomas.collection('tarefas').update(festa.id, { visibilidade: 'familia' }));
  igual(await quantas(comoAvo, 'tarefas', `id = "${festa.id}"`), 0);
});

await prova('a Rita junta a Lurdes à lista — e ela passa a vê-la', async () => {
  await comoRita.collection('tarefas').update(festa.id, { ve: [rita.id, tomas.id, avo.id] });
  igual(await quantas(comoAvo, 'tarefas', `id = "${festa.id}"`), 1);
});

await prova('a Rita tira o Tomás — e ele deixa de a ver', async () => {
  await comoRita.collection('tarefas').update(festa.id, { ve: [rita.id, avo.id] });
  igual(await quantas(comoTomas, 'tarefas', `id = "${festa.id}"`), 0);
});

let doLeo = null;
await prova('quem a tem atribuída vê-a sempre, mesmo fora da lista', async () => {
  doLeo = await comoRita.collection('tarefas').create({
    ...base, titulo: 'Arrumar a mochila', autor: rita.id, atribuido_a: leo.id, pontos: 2,
    visibilidade: 'escolher', ve: [rita.id] });
  igual(await quantas(comoLeo, 'tarefas', `id = "${doLeo.id}"`), 1);
  igual(await quantas(comoTomas, 'tarefas', `id = "${doLeo.id}"`), 0);
});

console.log('\n── o que não se pode fazer ──');

await prova('⚠ uma tarefa «escolher» não se cria em nome de outro', () =>
  recusado(() => comoRita.collection('tarefas').create({
    ...base, titulo: 'x', autor: tomas.id, visibilidade: 'escolher', ve: [tomas.id] })));

await prova('⚠ a lista não leva ninguém de outra casa — ao criar', () =>
  recusado(() => comoRita.collection('tarefas').create({
    ...base, titulo: 'x', autor: rita.id, visibilidade: 'escolher', ve: [rita.id, sofia.id] })));

await prova('⚠ nem ao alterar', () =>
  recusado(() => comoRita.collection('tarefas').update(festa.id, { ve: [rita.id, sofia.id] })));

let daCasa = null;
await prova('uma tarefa da casa, criada pela Rita, todos a veem', async () => {
  daCasa = await comoRita.collection('tarefas').create({ ...base, titulo: 'Lixo', autor: rita.id, atribuido_a: leo.id, visibilidade: 'familia' });
  igual(await quantas(comoAvo, 'tarefas', `id = "${daCasa.id}"`), 1);
});

await prova('⚠ o Tomás não a esconde da casa, tornando-a «escolher»', () =>
  recusado(() => comoTomas.collection('tarefas').update(daCasa.id, { visibilidade: 'escolher', ve: [tomas.id] })));

console.log('\n── o registo de uma tarefa «escolher» ──');

await prova('a Rita marca a festa como feita hoje', async () => {
  await comoRita.collection('tarefas_feitas').create({
    casa: casa.id, tarefa: festa.id, data: '2026-12-10 00:00:00.000Z', marcada_por: rita.id });
});

await prova('a Lurdes, que está na lista, vê o registo', async () => {
  igual(await quantas(comoAvo, 'tarefas_feitas', `tarefa = "${festa.id}"`), 1);
});

await prova('⚠ o Tomás, que saiu da lista, não vê o registo', async () => {
  igual(await quantas(comoTomas, 'tarefas_feitas', `tarefa = "${festa.id}"`), 0);
});

await prova('⚠ nem cria um registo para ela', () =>
  recusado(() => comoTomas.collection('tarefas_feitas').create({
    casa: casa.id, tarefa: festa.id, data: '2026-12-11 00:00:00.000Z', marcada_por: tomas.id })));

await prova('o Léo marca a sua tarefa «escolher» — é dele', async () => {
  await comoLeo.collection('tarefas_feitas').create({
    casa: casa.id, tarefa: doLeo.id, data: '2026-12-10 00:00:00.000Z', marcada_por: leo.id });
});

resumo();
