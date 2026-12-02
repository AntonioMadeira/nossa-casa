// «Só eu» nas tarefas e nas compras (02/12/2026).
//
// «Tarefas/compras/eventos devem ter opção de só o próprio ver.» Os eventos já
// o tinham (`provar-agenda-e-tarefas.mjs`). Uma tarefa ou um artigo «so-eu» não
// é devolvido a mais ninguém — nem ao outro adulto (INVARIANTE #3). Cada prova
// tenta o que NÃO pode acontecer e falha se PASSAR.
import PocketBase from 'pocketbase';
import { URL, comecar, criarCasa, criarMembro, prova, igual, recusado, resumo } from './provas.mjs';

const { pb: admin } = await comecar();
const casa = await criarCasa(admin, 'so-eu-A');
const outra = await criarCasa(admin, 'so-eu-B');
const senha = (n) => ({ password: `palavra-de-provas-${n}`, passwordConfirm: `palavra-de-provas-${n}`, verified: true });

const rita = await criarMembro(admin, casa, 'Rita', 'admin', { email: 'rita.soeu@exemplo.pt', ...senha(1) });
const tomas = await criarMembro(admin, casa, 'Tomás', 'adulto', { email: 'tomas.soeu@exemplo.pt', ...senha(2) });
const leo = await criarMembro(admin, casa, 'Léo', 'crianca', { password: '246824', passwordConfirm: '246824', verified: true });
await criarMembro(admin, outra, 'Sofia', 'admin', { email: 'sofia.soeu@exemplo.pt', ...senha(4) });

const entrar = async (id, palavra) => {
  const c = new PocketBase(URL);
  c.autoCancellation(false);
  await c.collection('membros').authWithPassword(id, palavra);
  return c;
};
const comoRita = await entrar('rita.soeu@exemplo.pt', 'palavra-de-provas-1');
const comoTomas = await entrar('tomas.soeu@exemplo.pt', 'palavra-de-provas-2');
const comoLeo = await entrar(`${casa.id}_léo`, '246824');
const comoSofia = await entrar('sofia.soeu@exemplo.pt', 'palavra-de-provas-4');

const quantas = async (cliente, colecao, filtro) =>
  (await cliente.collection(colecao).getFullList({ filter: filtro })).length;

console.log('\n── as tarefas ──');

const base = { casa: casa.id, recorrencia: 'uma_vez', urgencia: 1 };
let privada = null;
await prova('a Rita cria uma tarefa «Só eu» — dela, sem pontos', async () => {
  privada = await comoRita.collection('tarefas').create({
    ...base, titulo: 'Marcar consulta', autor: rita.id, atribuido_a: rita.id, pontos: 0, visibilidade: 'so-eu' });
});

await prova('a Rita vê-a', async () => {
  igual(await quantas(comoRita, 'tarefas', `id = "${privada.id}"`), 1);
});

await prova('⚠ o Tomás, adulto da casa, NÃO a vê — nem na lista, nem pedindo-a pelo id', async () => {
  igual(await quantas(comoTomas, 'tarefas', `id = "${privada.id}"`), 0);
  await recusado(() => comoTomas.collection('tarefas').getOne(privada.id));
});

await prova('⚠ o Léo não a vê', async () => {
  igual(await quantas(comoLeo, 'tarefas', `id = "${privada.id}"`), 0);
});

await prova('⚠ a Sofia, de outra casa, não a vê', async () => {
  igual(await quantas(comoSofia, 'tarefas', `id = "${privada.id}"`), 0);
});

await prova('⚠ o Tomás não a altera nem a apaga', async () => {
  await recusado(() => comoTomas.collection('tarefas').update(privada.id, { titulo: 'x' }));
  await recusado(() => comoTomas.collection('tarefas').delete(privada.id));
});

await prova('⚠ uma tarefa «Só eu» não se atribui a outra pessoa', () =>
  recusado(() => comoRita.collection('tarefas').create({
    ...base, titulo: 'x', autor: rita.id, atribuido_a: leo.id, pontos: 0, visibilidade: 'so-eu' })));

await prova('⚠ nem dá pontos', () =>
  recusado(() => comoRita.collection('tarefas').create({
    ...base, titulo: 'x', autor: rita.id, atribuido_a: rita.id, pontos: 3, visibilidade: 'so-eu' })));

await prova('⚠ nem se cria em nome de outro', () =>
  recusado(() => comoRita.collection('tarefas').create({
    ...base, titulo: 'x', autor: tomas.id, atribuido_a: tomas.id, pontos: 0, visibilidade: 'so-eu' })));

let daCasa = null;
await prova('uma tarefa da casa, criada pela Rita, todos a veem', async () => {
  daCasa = await comoRita.collection('tarefas').create({
    ...base, titulo: 'Lixo', autor: rita.id, atribuido_a: leo.id, pontos: 2, visibilidade: 'familia' });
  igual(await quantas(comoTomas, 'tarefas', `id = "${daCasa.id}"`), 1);
  igual(await quantas(comoLeo, 'tarefas', `id = "${daCasa.id}"`), 1);
});

await prova('⚠ o Tomás não esconde a tarefa da Rita, tornando-a «Só eu»', () =>
  recusado(() => comoTomas.collection('tarefas').update(daCasa.id, { visibilidade: 'so-eu' })));

await prova('⚠ nem lhe muda o autor para si', () =>
  recusado(() => comoTomas.collection('tarefas').update(daCasa.id, { autor: tomas.id })));

let antiga = null;
await prova('uma tarefa de antes (sem autor): quem a torna «Só eu» fica com ela', async () => {
  antiga = await admin.collection('tarefas').create({ ...base, titulo: 'Antiga', atribuido_a: tomas.id, pontos: 0 });
  await comoTomas.collection('tarefas').update(antiga.id, { visibilidade: 'so-eu', autor: tomas.id });
  igual(await quantas(comoTomas, 'tarefas', `id = "${antiga.id}"`), 1);
  igual(await quantas(comoRita, 'tarefas', `id = "${antiga.id}"`), 0);
});

console.log('\n── o registo de uma tarefa «Só eu» ──');

await prova('a Rita marca a sua tarefa privada', async () => {
  await comoRita.collection('tarefas_feitas').create({
    casa: casa.id, tarefa: privada.id, data: '2026-12-02 00:00:00.000Z', marcada_por: rita.id });
});

await prova('⚠ o Tomás não vê esse registo', async () => {
  igual(await quantas(comoTomas, 'tarefas_feitas', `tarefa = "${privada.id}"`), 0);
});

await prova('⚠ nem cria um registo para ela', () =>
  recusado(() => comoTomas.collection('tarefas_feitas').create({
    casa: casa.id, tarefa: privada.id, data: '2026-12-03 00:00:00.000Z', marcada_por: tomas.id })));

console.log('\n── as compras ──');

const lista = await admin.collection('listas_compras').create({ casa: casa.id });
let meu = null;
await prova('a Rita acrescenta um artigo «Só eu», pedido por ela', async () => {
  meu = await comoRita.collection('artigos').create({
    casa: casa.id, lista: lista.id, rotulo: 'Creme de barbear', pedido_por: rita.id, visibilidade: 'so-eu' });
});

await prova('⚠ o Tomás não o vê — nem na lista, nem pelo id', async () => {
  igual(await quantas(comoTomas, 'artigos', `lista = "${lista.id}"`), 0);
  await recusado(() => comoTomas.collection('artigos').getOne(meu.id));
});

await prova('⚠ o Léo não o vê', async () => {
  igual(await quantas(comoLeo, 'artigos', `lista = "${lista.id}"`), 0);
});

await prova('⚠ o Tomás não o marca, não o altera, não o apaga', async () => {
  await recusado(() => comoTomas.collection('artigos').update(meu.id, { estado: 'confirmado' }));
  await recusado(() => comoTomas.collection('artigos').delete(meu.id));
});

await prova('⚠ um artigo «Só eu» não se cria em nome de outro', () =>
  recusado(() => comoRita.collection('artigos').create({
    casa: casa.id, lista: lista.id, rotulo: 'x', pedido_por: tomas.id, visibilidade: 'so-eu' })));

let comum = null;
await prova('um artigo da casa, pedido pela Rita, o Tomás vê', async () => {
  comum = await comoRita.collection('artigos').create({
    casa: casa.id, lista: lista.id, rotulo: 'Leite', pedido_por: rita.id, visibilidade: 'familia' });
  igual(await quantas(comoTomas, 'artigos', `id = "${comum.id}"`), 1);
});

await prova('⚠ e o Tomás não o esconde da Rita, tornando-o «Só eu»', () =>
  recusado(() => comoTomas.collection('artigos').update(comum.id, { visibilidade: 'so-eu' })));

await prova('a Rita torna o seu artigo «Só eu» — e o Tomás deixa de o ver', async () => {
  await comoRita.collection('artigos').update(comum.id, { visibilidade: 'so-eu' });
  igual(await quantas(comoTomas, 'artigos', `id = "${comum.id}"`), 0);
});

resumo();
