// A ficha de saúde PARTILHADA pelo próprio adulto — `partilhas_saude` (30/11/2026).
//
// «A ficha médica pode ser partilhada pelo próprio para outro(s) adulto(s)
// pertencentes à casa, com um switch.» São dados de saúde: cada prova tenta o
// que NÃO pode acontecer e falha se PASSAR. A partilha abre a LEITURA da ficha
// a quem a recebe, e mais nada.
import PocketBase from 'pocketbase';
import { URL, comecar, criarCasa, criarMembro, prova, igual, recusado, resumo } from './provas.mjs';

const { pb: admin } = await comecar();
const casa = await criarCasa(admin, 'partilha-A');
const outra = await criarCasa(admin, 'partilha-B');
const senha = (n) => ({ password: `palavra-de-provas-${n}`, passwordConfirm: `palavra-de-provas-${n}`, verified: true });

const rita = await criarMembro(admin, casa, 'Rita', 'admin', { email: 'rita.partilha@exemplo.pt', ...senha(1) });
const tomas = await criarMembro(admin, casa, 'Tomás', 'adulto', { email: 'tomas.partilha@exemplo.pt', ...senha(2) });
const ana = await criarMembro(admin, casa, 'Ana', 'adulto', { email: 'ana.partilha@exemplo.pt', ...senha(3) });
const leo = await criarMembro(admin, casa, 'Léo', 'crianca', { password: '246813', passwordConfirm: '246813', verified: true });
const sofia = await criarMembro(admin, outra, 'Sofia', 'admin', { email: 'sofia.partilha@exemplo.pt', ...senha(4) });

const entrar = async (id, palavra) => {
  const c = new PocketBase(URL);
  c.autoCancellation(false);
  await c.collection('membros').authWithPassword(id, palavra);
  return c;
};
const comoRita = await entrar('rita.partilha@exemplo.pt', 'palavra-de-provas-1');
const comoTomas = await entrar('tomas.partilha@exemplo.pt', 'palavra-de-provas-2');
const comoAna = await entrar('ana.partilha@exemplo.pt', 'palavra-de-provas-3');
const comoLeo = await entrar(`${casa.id}_léo`, '246813');
const comoSofia = await entrar('sofia.partilha@exemplo.pt', 'palavra-de-provas-4');

// A ficha da Rita, com uma linha em cada uma das sete coleções.
const ep = await admin.collection('episodios_saude').create({
  casa: casa.id, membro: rita.id, especialidade: 'Otorrinolaringologia', dia: '2026-12-03 00:00:00.000Z', hora: '09:00' });
await admin.collection('notas_saude').create({ casa: casa.id, episodio: ep.id, autor: rita.id, texto: 'Levar exames' });
const rx = await admin.collection('receitas_saude').create({ casa: casa.id, episodio: ep.id, nome: 'Amoxicilina' });
await admin.collection('tomas_saude').create({ casa: casa.id, receita: rx.id, quando: '2026-12-03 09:00:00.000Z', por: rita.id });
await admin.collection('decisoes_saude').create({ casa: casa.id, episodio: ep.id, estado: 'pendente' });
await admin.collection('alergias_saude').create({ casa: casa.id, membro: rita.id, nome: 'Penicilina', gravidade: 'grave' });
// E a da Ana, para a prova das linhas cruzadas.
const epAna = await admin.collection('episodios_saude').create({
  casa: casa.id, membro: ana.id, especialidade: 'Dermatologia', dia: '2026-12-10 00:00:00.000Z' });

const AS_SETE = [
  ['episodios_saude', `membro = "${rita.id}"`],
  ['alergias_saude', `membro = "${rita.id}"`],
  ['notas_saude', `episodio = "${ep.id}"`],
  ['receitas_saude', `episodio = "${ep.id}"`],
  ['decisoes_saude', `episodio = "${ep.id}"`],
  ['tomas_saude', `receita = "${rx.id}"`],
];
const quantasVe = async (cliente) => {
  const n = {};
  for (const [c, filtro] of AS_SETE) n[c] = (await cliente.collection(c).getFullList({ filter: filtro })).length;
  return n;
};
const nada = (n) => Object.values(n).every(v => v === 0);
const tudo = (n) => Object.values(n).every(v => v === 1);

console.log('\n── antes de partilhar, a ficha é só da Rita ──');

await prova('a Rita vê a sua ficha inteira', async () => {
  const n = await quantasVe(comoRita);
  if (!tudo(n)) throw new Error(JSON.stringify(n));
});

await prova('⚠ o Tomás, adulto da casa, NÃO vê nada da ficha da Rita', async () => {
  const n = await quantasVe(comoTomas);
  if (!nada(n)) throw new Error(`viu: ${JSON.stringify(n)}`);
});

console.log('\n── ⚠ quem pode criar uma partilha ──');

await prova('⚠ o Tomás não partilha a ficha da Rita em nome dela', () =>
  recusado(() => comoTomas.collection('partilhas_saude').create({ casa: casa.id, dono: rita.id, com: tomas.id })));

await prova('⚠ a Rita não partilha com uma criança', () =>
  recusado(() => comoRita.collection('partilhas_saude').create({ casa: casa.id, dono: rita.id, com: leo.id })));

await prova('⚠ a Rita não partilha com uma adulta de OUTRA casa', () =>
  recusado(() => comoRita.collection('partilhas_saude').create({ casa: casa.id, dono: rita.id, com: sofia.id })));

await prova('⚠ nem consigo própria', () =>
  recusado(() => comoRita.collection('partilhas_saude').create({ casa: casa.id, dono: rita.id, com: rita.id })));

await prova('⚠ uma criança não cria partilhas', () =>
  recusado(() => comoLeo.collection('partilhas_saude').create({ casa: casa.id, dono: leo.id, com: rita.id })));

await prova('⚠ a Sofia, de outra casa, não cria uma partilha nesta', () =>
  recusado(() => comoSofia.collection('partilhas_saude').create({ casa: casa.id, dono: sofia.id, com: rita.id })));

let partilha = null;
await prova('a Rita partilha a sua ficha com o Tomás', async () => {
  partilha = await comoRita.collection('partilhas_saude').create({ casa: casa.id, dono: rita.id, com: tomas.id });
});

await prova('⚠ e não a partilha duas vezes com a mesma pessoa', () =>
  recusado(() => comoRita.collection('partilhas_saude').create({ casa: casa.id, dono: rita.id, com: tomas.id })));

console.log('\n── partilhada, o Tomás LÊ ──');

await prova('o Tomás vê agora a ficha da Rita — nas sete coleções', async () => {
  const n = await quantasVe(comoTomas);
  if (!tudo(n)) throw new Error(JSON.stringify(n));
});

await prova('e vê a partilha que o inclui', async () => {
  igual((await comoTomas.collection('partilhas_saude').getFullList()).length, 1);
});

console.log('\n── ⚠ mas não ESCREVE ──');

await prova('⚠ o Tomás não altera a consulta da Rita', () =>
  recusado(() => comoTomas.collection('episodios_saude').update(ep.id, { hora: '10:00' })));

await prova('⚠ nem lhe acrescenta uma nota', () =>
  recusado(() => comoTomas.collection('notas_saude').create({ casa: casa.id, episodio: ep.id, autor: tomas.id, texto: 'x' })));

await prova('⚠ nem lhe marca uma toma', () =>
  recusado(() => comoTomas.collection('tomas_saude').create({ casa: casa.id, receita: rx.id, quando: '2026-12-04 09:00:00.000Z', por: tomas.id })));

await prova('⚠ nem apaga a consulta', () =>
  recusado(() => comoTomas.collection('episodios_saude').delete(ep.id)));

await prova('⚠ nem desfaz a partilha da Rita', () =>
  recusado(() => comoTomas.collection('partilhas_saude').delete(partilha.id)));

console.log('\n── ⚠ a partilha é de UMA linha, não se junta com outras ──');

await prova('a Ana partilha a dela com a Rita', async () => {
  await comoAna.collection('partilhas_saude').create({ casa: casa.id, dono: ana.id, com: rita.id });
});

await prova('⚠ o Tomás NÃO vê a ficha da Ana — «a Ana partilhou» e «comigo» são linhas diferentes', async () => {
  const n = (await comoTomas.collection('episodios_saude').getFullList({ filter: `membro = "${ana.id}"` })).length;
  if (n !== 0) throw new Error('as duas partilhas juntaram-se numa autorização que ninguém deu');
  await recusado(() => comoTomas.collection('episodios_saude').getOne(epAna.id));
});

await prova('a Rita vê a da Ana, que lha partilhou', async () => {
  igual((await comoRita.collection('episodios_saude').getFullList({ filter: `membro = "${ana.id}"` })).length, 1);
});

await prova('⚠ e a Ana não vê a da Rita — partilhar não é receber', async () => {
  igual((await comoAna.collection('episodios_saude').getFullList({ filter: `membro = "${rita.id}"` })).length, 0);
});

await prova('⚠ a Sofia, de outra casa, não vê nada da Rita', async () => {
  const n = await quantasVe(comoSofia);
  if (!nada(n)) throw new Error(JSON.stringify(n));
});

await prova('⚠ o Léo continua sem ver fichas, nem a da Rita', async () => {
  const n = await quantasVe(comoLeo);
  if (!nada(n)) throw new Error(JSON.stringify(n));
});

console.log('\n── desligar o interruptor corta o acesso, no servidor ──');

await prova('a Rita desfaz a partilha', async () => {
  await comoRita.collection('partilhas_saude').delete(partilha.id);
});

await prova('⚠ e o Tomás deixa de ver a ficha no pedido seguinte', async () => {
  const n = await quantasVe(comoTomas);
  if (!nada(n)) throw new Error(`ainda vê: ${JSON.stringify(n)}`);
});

resumo();
