// O arquivo das tarefas (02/12/2026): `tarefas.arquivada_em` e
// `tarefas.fora_do_arquivo`.
//
// A conclusão à hora marcada e as 24 h calculam-se no cliente; o servidor
// guarda só as decisões de alguém — arquivar já, e tirar do arquivo. Cada prova
// tenta o que NÃO pode acontecer e falha se PASSAR.
import PocketBase from 'pocketbase';
import { URL, comecar, criarCasa, criarMembro, prova, igual, recusado, resumo } from './provas.mjs';

const { pb: admin } = await comecar();
const casa = await criarCasa(admin, 'arquivo-A');
const outra = await criarCasa(admin, 'arquivo-B');
const senha = (n) => ({ password: `palavra-de-provas-${n}`, passwordConfirm: `palavra-de-provas-${n}`, verified: true });

const rita = await criarMembro(admin, casa, 'Rita', 'admin', { email: 'rita.arq@exemplo.pt', ...senha(1) });
await criarMembro(admin, casa, 'Tomás', 'adulto', { email: 'tomas.arq@exemplo.pt', ...senha(2) });
const leo = await criarMembro(admin, casa, 'Léo', 'crianca', { password: '246835', passwordConfirm: '246835', verified: true });
await criarMembro(admin, outra, 'Sofia', 'admin', { email: 'sofia.arq@exemplo.pt', ...senha(4) });

const entrar = async (id, palavra) => {
  const c = new PocketBase(URL);
  c.autoCancellation(false);
  await c.collection('membros').authWithPassword(id, palavra);
  return c;
};
const comoRita = await entrar('rita.arq@exemplo.pt', 'palavra-de-provas-1');
const comoTomas = await entrar('tomas.arq@exemplo.pt', 'palavra-de-provas-2');
const comoLeo = await entrar(`${casa.id}_léo`, '246835');
const comoSofia = await entrar('sofia.arq@exemplo.pt', 'palavra-de-provas-4');

const base = { casa: casa.id, recorrencia: 'uma_vez', urgencia: 1, pontos: 0 };
const daCasa = await comoRita.collection('tarefas').create({ ...base, titulo: 'Comprar a prenda', autor: rita.id, atribuido_a: rita.id });
const doLeo = await comoRita.collection('tarefas').create({ ...base, titulo: 'Arrumar o quarto', autor: rita.id, atribuido_a: leo.id });
const privada = await comoRita.collection('tarefas').create({
  ...base, titulo: 'Só minha', autor: rita.id, atribuido_a: rita.id, visibilidade: 'so-eu' });

console.log('\n── arquivar e tirar do arquivo ──');

await prova('os dois campos existem, e uma tarefa nasce fora do arquivo', async () => {
  const t = await admin.collection('tarefas').getOne(daCasa.id);
  igual(t.arquivada_em, '');
  igual(t.fora_do_arquivo, false);
});

await prova('a Rita arquiva a sua tarefa — e a data fica lá', async () => {
  await comoRita.collection('tarefas').update(daCasa.id, { arquivada_em: '2026-12-02 18:30:00.000Z' });
  igual(String((await admin.collection('tarefas').getOne(daCasa.id)).arquivada_em).slice(0, 16), '2026-12-02 18:30');
});

await prova('o Tomás, adulto da casa, tira-a do arquivo', async () => {
  await comoTomas.collection('tarefas').update(daCasa.id, { arquivada_em: null, fora_do_arquivo: true });
  const t = await admin.collection('tarefas').getOne(daCasa.id);
  igual(t.arquivada_em, '');
  igual(t.fora_do_arquivo, true);
});

await prova('⚠ o Léo não arquiva a sua tarefa — arquivar é de um adulto', () =>
  recusado(() => comoLeo.collection('tarefas').update(doLeo.id, { arquivada_em: '2026-12-02 18:30:00.000Z' })));

await prova('⚠ a Sofia, de outra casa, não arquiva uma tarefa desta', () =>
  recusado(() => comoSofia.collection('tarefas').update(daCasa.id, { arquivada_em: '2026-12-02 18:30:00.000Z' })));

await prova('⚠ o Tomás não arquiva a tarefa «Só eu» da Rita — nem a vê', () =>
  recusado(() => comoTomas.collection('tarefas').update(privada.id, { arquivada_em: '2026-12-02 18:30:00.000Z' })));

await prova('a Rita arquiva a sua «Só eu»', async () => {
  await comoRita.collection('tarefas').update(privada.id, { arquivada_em: '2026-12-02 18:30:00.000Z' });
});

resumo();
