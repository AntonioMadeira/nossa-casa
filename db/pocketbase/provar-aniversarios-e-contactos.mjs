// Os aniversários e os contactos da casa, e o contacto de um equipamento — o que
// o servidor guarda e a quem.
//
//   node db/pocketbase/provar-aniversarios-e-contactos.mjs
//
// ── O que nasceu em 21/12/2026 ───────────────────────────────────────────────
//
//   `aniversarios` — o dia e o mês, o ano se se souber, quem avisar (`avisar`,
//   várias pessoas), com quantos dias de antecedência, e a `visibilidade`:
//   `casa` (toda a gente) ou `adultos`.
//
//   `contactos` — o nome, o papel, o telefone, o e-mail e o grupo (`Saúde`,
//   `Escola`, `Casa`, `Família`, `Outros`).
//
//   `equipamentos.contacto` — o contacto de quem assiste o aparelho.
//
// ── O que se prova ───────────────────────────────────────────────────────────
//
// Cada prova marcada ⚠ tenta o que NÃO pode acontecer e falha se passar:
//
//   - a criança lê os aniversários «casa» e NÃO recebe os «adultos» — nem pela
//     lista, nem pelo id, nem pedindo-os pelo filtro (INVARIANTE #3: o dado não
//     chega ao aparelho);
//   - a criança não cria, não altera e não apaga um aniversário;
//   - a criança não lê nem uma linha dos contactos, e não escreve nenhuma;
//   - uma adulta de outra casa não lê nem escreve nada disto;
//   - `avisar` só leva pessoas desta casa — nem uma de fora, nem uma de fora
//     misturada com as de cá, nem ao criar nem ao alterar;
//   - o `por` de um aniversário é quem escreve, e mais ninguém; o de um
//     contacto é desta casa;
//   - o corpo de uma alteração não muda a `casa`;
//   - os limites dos campos (dia 1–31, mês 1–12, ano 1900–2100, inteiros; os
//     dias de antecedência 0–30; os tamanhos dos textos; os valores das
//     escolhas) são impostos pelo servidor;
//   - um equipamento não aponta para um contacto de outra casa — nem o dela
//     para um nosso, nem o nosso para um dela, nem ao criar nem ao alterar;
//   - e os campos LEEM-SE DE VOLTA. O PocketBase aceita uma escrita e ignora em
//     silêncio o campo que não conhece — uma escrita que não se lê de volta
//     passa por boa.
//
// ⚠ Fala com o servidor DIRETAMENTE, sem a camada da app: o cliente está a ser
// escrito à parte, e uma prova de regras não pode depender dele para dizer o
// que o servidor deixa passar.
import PocketBase from 'pocketbase';
import { URL, PREFIXO, comecar, prova, igual, recusado, resumo } from './provas.mjs';

const { pb: admin } = await comecar();

const s = (p) => ({ password: p, passwordConfirm: p });
const casa = await admin.collection('casas').create({ nome: PREFIXO + 'Aniversários', valor_ponto: 0.1 });
const outra = await admin.collection('casas').create({ nome: PREFIXO + 'Aniversários vizinha', valor_ponto: 0.1 });
const mk = (c, nome, papel, extra) => admin.collection('membros').create({
  nome, login: `${c.id}_${nome}`, casa: c.id, papel, verified: true, ...extra });

const rita = await mk(casa, 'Rita', 'admin', { email: 'rita-ani@x.pt', ...s('palavra-longa-1') });
const tomas = await mk(casa, 'Tomas', 'adulto', { email: 'tomas-ani@x.pt', ...s('palavra-longa-2') });
const leo = await mk(casa, 'Leo', 'crianca', { ...s('135790') });
const nela = await mk(outra, 'Vizinha', 'admin', { email: 'viz-ani@x.pt', ...s('palavra-longa-9') });
const filho = await mk(outra, 'Filho', 'crianca', { ...s('246813') });

const telemovel = async (id, senha) => {
  const c = new PocketBase(URL);
  c.autoCancellation(false);   // uma escrita não se perde por chegar outra atrás
  await c.collection('membros').authWithPassword(id, senha);
  return c;
};
const daRita = await telemovel('rita-ani@x.pt', 'palavra-longa-1');
const doTomas = await telemovel('tomas-ani@x.pt', 'palavra-longa-2');
const doLeo = await telemovel(`${casa.id}_Leo`, '135790');
const daVizinha = await telemovel('viz-ani@x.pt', 'palavra-longa-9');

const lista = (a) => JSON.stringify([...(a || [])].sort());

// ═════════════════════════════════════════════════════════════════════════════
console.log('\n── um adulto escreve um aniversário, e ele lê-se de volta inteiro ──');

let avo = null;        // visibilidade «casa»
let surpresa = null;   // visibilidade «adultos»

await prova('a Rita escreve o aniversário da avó, para toda a casa, a avisar os dois adultos', async () => {
  avo = await daRita.collection('aniversarios').create({
    casa: casa.id, nome: 'Avó Lurdes', dia: 3, mes: 5, ano: 1950,
    avisar: [rita.id, tomas.id], dias_antes: 7, visibilidade: 'casa', por: rita.id });
  if (!avo.id) throw new Error('não veio id');
});

await prova('⚠ e os campos LEEM-SE DE VOLTA — nenhum foi ignorado em silêncio', async () => {
  const l = await admin.collection('aniversarios').getOne(avo.id);
  igual(l.casa, casa.id, 'casa');
  igual(l.nome, 'Avó Lurdes', 'nome');
  igual(l.dia, 3, 'dia');
  igual(l.mes, 5, 'mes');
  igual(l.ano, 1950, 'ano');
  igual(lista(l.avisar), lista([rita.id, tomas.id]), 'avisar');
  igual(l.dias_antes, 7, 'dias_antes');
  igual(l.visibilidade, 'casa', 'visibilidade');
  igual(l.por, rita.id, 'por');
});

await prova('o ano, quem avisar e a antecedência são opcionais — um aniversário só com o dia e o mês entra', async () => {
  const r = await daRita.collection('aniversarios').create({
    casa: casa.id, nome: 'Tia Ana', dia: 29, mes: 2, visibilidade: 'casa', por: rita.id });
  const l = await admin.collection('aniversarios').getOne(r.id);
  igual(l.ano, 0, 'ano por preencher');
  igual(lista(l.avisar), '[]', 'avisar');
  igual(l.dias_antes, 0, 'dias_antes');
  await admin.collection('aniversarios').delete(r.id);
});

await prova('o Tomás escreve um aniversário só para os adultos — a surpresa da Rita', async () => {
  surpresa = await doTomas.collection('aniversarios').create({
    casa: casa.id, nome: 'Rita — surpresa', dia: 14, mes: 8, ano: 1985,
    avisar: [tomas.id], dias_antes: 14, visibilidade: 'adultos', por: tomas.id });
  igual((await admin.collection('aniversarios').getOne(surpresa.id)).visibilidade, 'adultos');
});

await prova('os dois adultos lêem os dois aniversários pela sua sessão', async () => {
  for (const c of [daRita, doTomas]) {
    const ids = (await c.collection('aniversarios').getFullList()).map(l => l.id);
    igual(lista(ids), lista([avo.id, surpresa.id]), 'o que cada adulto lê');
  }
});

// ═════════════════════════════════════════════════════════════════════════════
console.log('\n── a criança lê os da casa, e os dos adultos não lhe chegam ──');

await prova('o Léo lê o aniversário da avó — é para toda a casa', async () => {
  igual((await doLeo.collection('aniversarios').getOne(avo.id)).nome, 'Avó Lurdes');
});

await prova('⚠ a lista do Léo traz SÓ os «casa» — o «adultos» não chega ao aparelho', async () => {
  const ids = (await doLeo.collection('aniversarios').getFullList()).map(l => l.id);
  igual(lista(ids), lista([avo.id]), 'o que o Léo lê');
});

await prova('⚠ nem pelo id', () =>
  recusado(() => doLeo.collection('aniversarios').getOne(surpresa.id)));

await prova('⚠ nem pedindo-os pelo filtro', async () => {
  const r = await doLeo.collection('aniversarios').getFullList({ filter: 'visibilidade = "adultos"' });
  igual(r.length, 0, 'quantos «adultos» o Léo recebe');
});

await prova('⚠ o Léo não cria um aniversário — nem em nome próprio', () =>
  recusado(() => doLeo.collection('aniversarios').create({
    casa: casa.id, nome: 'Amigo', dia: 1, mes: 1, visibilidade: 'casa', por: leo.id })));

await prova('⚠ o Léo não altera um aniversário — nem o que lê', async () => {
  await recusado(() => doLeo.collection('aniversarios').update(avo.id, { dia: 4 }));
  await recusado(() => doLeo.collection('aniversarios').update(surpresa.id, { visibilidade: 'casa' }));
  igual((await admin.collection('aniversarios').getOne(avo.id)).dia, 3, 'dia');
  igual((await admin.collection('aniversarios').getOne(surpresa.id)).visibilidade, 'adultos', 'visibilidade');
});

await prova('⚠ o Léo não apaga um aniversário', async () => {
  await recusado(() => doLeo.collection('aniversarios').delete(avo.id));
  await recusado(() => doLeo.collection('aniversarios').delete(surpresa.id));
});

// ═════════════════════════════════════════════════════════════════════════════
console.log('\n── quem avisar é desta casa, e quem escreve é quem assina ──');

await prova('⚠ avisar uma pessoa de outra casa é recusado', () =>
  recusado(() => daRita.collection('aniversarios').create({
    casa: casa.id, nome: 'X', dia: 1, mes: 1, visibilidade: 'casa', por: rita.id, avisar: [nela.id] })));

await prova('⚠ …e misturá-la com as de cá também — o `=` exige-o de cada pessoa da lista', () =>
  recusado(() => daRita.collection('aniversarios').create({
    casa: casa.id, nome: 'X', dia: 1, mes: 1, visibilidade: 'casa', por: rita.id, avisar: [rita.id, filho.id] })));

await prova('⚠ ao ALTERAR, uma lista com alguém de fora é recusada', async () => {
  await recusado(() => daRita.collection('aniversarios').update(avo.id, { avisar: [nela.id] }));
  await recusado(() => daRita.collection('aniversarios').update(avo.id, { avisar: [rita.id, nela.id] }));
  igual(lista((await admin.collection('aniversarios').getOne(avo.id)).avisar), lista([rita.id, tomas.id]), 'avisar');
});

await prova('⚠ …nem acrescentando-a com o `avisar+`', async () => {
  await recusado(() => daRita.collection('aniversarios').update(avo.id, { 'avisar+': nela.id }));
  igual(lista((await admin.collection('aniversarios').getOne(avo.id)).avisar), lista([rita.id, tomas.id]), 'avisar');
});

await prova('mudar quem avisar para pessoas da casa entra, e lê-se de volta', async () => {
  await daRita.collection('aniversarios').update(avo.id, { avisar: [rita.id, tomas.id, leo.id] });
  igual(lista((await admin.collection('aniversarios').getOne(avo.id)).avisar), lista([rita.id, tomas.id, leo.id]));
  await daRita.collection('aniversarios').update(avo.id, { 'avisar-': leo.id });
  igual(lista((await admin.collection('aniversarios').getOne(avo.id)).avisar), lista([rita.id, tomas.id]));
});

await prova('⚠ a Rita não escreve um aniversário assinado pelo Tomás — o `por` é quem escreve', () =>
  recusado(() => daRita.collection('aniversarios').create({
    casa: casa.id, nome: 'X', dia: 1, mes: 1, visibilidade: 'casa', por: tomas.id })));

await prova('⚠ …nem sem assinatura', () =>
  recusado(() => daRita.collection('aniversarios').create({
    casa: casa.id, nome: 'X', dia: 1, mes: 1, visibilidade: 'casa' })));

await prova('⚠ ao ALTERAR, o `por` também só pode ser quem altera', async () => {
  await recusado(() => daRita.collection('aniversarios').update(avo.id, { por: tomas.id }));
  await recusado(() => daRita.collection('aniversarios').update(avo.id, { por: nela.id }));
  await recusado(() => daRita.collection('aniversarios').update(avo.id, { por: '' }));
  igual((await admin.collection('aniversarios').getOne(avo.id)).por, rita.id, 'por');
});

await prova('o Tomás corrige a antecedência e assina a alteração, e lê-se de volta', async () => {
  await doTomas.collection('aniversarios').update(avo.id, { dias_antes: 3, por: tomas.id });
  const l = await admin.collection('aniversarios').getOne(avo.id);
  igual(l.dias_antes, 3, 'dias_antes');
  igual(l.por, tomas.id, 'por');
});

await prova('⚠ o corpo de uma alteração não muda a casa', async () => {
  await recusado(() => daRita.collection('aniversarios').update(avo.id, { casa: outra.id }));
  igual((await admin.collection('aniversarios').getOne(avo.id)).casa, casa.id, 'casa');
});

// ═════════════════════════════════════════════════════════════════════════════
console.log('\n── os limites dos campos são do servidor ──');

const ANIV = { casa: casa.id, nome: 'Limite', dia: 10, mes: 10, visibilidade: 'casa', por: rita.id };

await prova('⚠ um dia fora de 1–31, ou partido, é recusado', async () => {
  for (const dia of [0, 32, -1, 1.5]) {
    await recusado(() => daRita.collection('aniversarios').create({ ...ANIV, dia }));
  }
});

await prova('⚠ um mês fora de 1–12, ou partido, é recusado', async () => {
  for (const mes of [0, 13, 2.5]) {
    await recusado(() => daRita.collection('aniversarios').create({ ...ANIV, mes }));
  }
});

await prova('⚠ um ano fora de 1900–2100, ou partido, é recusado', async () => {
  for (const ano of [1899, 2101, 1990.5]) {
    await recusado(() => daRita.collection('aniversarios').create({ ...ANIV, ano }));
  }
});

await prova('⚠ mais de 30 dias de antecedência, ou negativos, é recusado', async () => {
  for (const dias_antes of [31, -1, 2.5]) {
    await recusado(() => daRita.collection('aniversarios').create({ ...ANIV, dias_antes }));
  }
});

await prova('⚠ uma visibilidade que não existe, ou em falta, é recusada', async () => {
  await recusado(() => daRita.collection('aniversarios').create({ ...ANIV, visibilidade: 'so-eu' }));
  await recusado(() => daRita.collection('aniversarios').create({ ...ANIV, visibilidade: 'familia' }));
  await recusado(() => daRita.collection('aniversarios').create({ ...ANIV, visibilidade: '' }));
});

await prova('⚠ um aniversário sem nome, com mais de 80 letras, ou sem dia ou mês, é recusado', async () => {
  await recusado(() => daRita.collection('aniversarios').create({ ...ANIV, nome: '' }));
  await recusado(() => daRita.collection('aniversarios').create({ ...ANIV, nome: 'x'.repeat(81) }));
  const { dia, ...semDia } = ANIV;
  const { mes, ...semMes } = ANIV;
  await recusado(() => daRita.collection('aniversarios').create(semDia));
  await recusado(() => daRita.collection('aniversarios').create(semMes));
});

await prova('e os extremos entram: 31/12/2100, 1/1/1900, 30 dias, 80 letras', async () => {
  const a = await daRita.collection('aniversarios').create({ ...ANIV, dia: 31, mes: 12, ano: 2100, dias_antes: 30, nome: 'y'.repeat(80) });
  const b = await daRita.collection('aniversarios').create({ ...ANIV, dia: 1, mes: 1, ano: 1900 });
  igual((await admin.collection('aniversarios').getOne(a.id)).ano, 2100);
  igual((await admin.collection('aniversarios').getOne(b.id)).ano, 1900);
  await admin.collection('aniversarios').delete(a.id);
  await admin.collection('aniversarios').delete(b.id);
});

// ═════════════════════════════════════════════════════════════════════════════
console.log('\n── os contactos: só os adultos, e a criança não recebe nem uma linha ──');

let pediatra = null;

await prova('a Rita escreve o contacto do pediatra, e ele lê-se de volta inteiro', async () => {
  pediatra = await daRita.collection('contactos').create({
    casa: casa.id, nome: 'Dra. Marta Sousa', papel: 'Pediatra do Léo e da Mia',
    telefone: '+351 239 000 000', email: 'marta.sousa@exemplo.pt', grupo: 'Saúde', por: rita.id });
  const l = await admin.collection('contactos').getOne(pediatra.id);
  igual(l.casa, casa.id, 'casa');
  igual(l.nome, 'Dra. Marta Sousa', 'nome');
  igual(l.papel, 'Pediatra do Léo e da Mia', 'papel');
  igual(l.telefone, '+351 239 000 000', 'telefone');
  igual(l.email, 'marta.sousa@exemplo.pt', 'email');
  igual(l.grupo, 'Saúde', 'grupo — com o acento');
  igual(l.por, rita.id, 'por');
});

await prova('os cinco grupos entram, «Família» com o acento, e o grupo é opcional', async () => {
  for (const grupo of ['Saúde', 'Escola', 'Casa', 'Família', 'Outros', '']) {
    const r = await daRita.collection('contactos').create({ casa: casa.id, nome: 'G ' + grupo, grupo });
    igual((await admin.collection('contactos').getOne(r.id)).grupo, grupo, 'grupo');
    await admin.collection('contactos').delete(r.id);
  }
});

await prova('o Tomás lê o contacto e corrige o telefone, e lê-se de volta', async () => {
  igual((await doTomas.collection('contactos').getOne(pediatra.id)).nome, 'Dra. Marta Sousa');
  await doTomas.collection('contactos').update(pediatra.id, { telefone: '+351 912 345 678', por: tomas.id });
  const l = await admin.collection('contactos').getOne(pediatra.id);
  igual(l.telefone, '+351 912 345 678', 'telefone');
  igual(l.por, tomas.id, 'por');
});

await prova('⚠ o Léo não lista nem uma linha dos contactos', async () => {
  igual((await doLeo.collection('contactos').getFullList()).length, 0, 'contactos que o Léo lê');
});

await prova('⚠ nem pelo id', () =>
  recusado(() => doLeo.collection('contactos').getOne(pediatra.id)));

await prova('⚠ o Léo não cria, não altera e não apaga um contacto', async () => {
  await recusado(() => doLeo.collection('contactos').create({ casa: casa.id, nome: 'Amigo', telefone: '910000000' }));
  await recusado(() => doLeo.collection('contactos').update(pediatra.id, { telefone: '000' }));
  await recusado(() => doLeo.collection('contactos').delete(pediatra.id));
  igual((await admin.collection('contactos').getOne(pediatra.id)).telefone, '+351 912 345 678', 'telefone');
});

await prova('⚠ um grupo que não existe é recusado', async () => {
  for (const grupo of ['Médicos', 'saude', 'Familia']) {
    await recusado(() => daRita.collection('contactos').create({ casa: casa.id, nome: 'X', grupo }));
  }
});

await prova('⚠ os tamanhos: nome (80), papel (80), telefone (30), e-mail (120), e o nome é obrigatório', async () => {
  await recusado(() => daRita.collection('contactos').create({ casa: casa.id, nome: '' }));
  await recusado(() => daRita.collection('contactos').create({ casa: casa.id, nome: 'x'.repeat(81) }));
  await recusado(() => daRita.collection('contactos').create({ casa: casa.id, nome: 'X', papel: 'p'.repeat(81) }));
  await recusado(() => daRita.collection('contactos').create({ casa: casa.id, nome: 'X', telefone: '9'.repeat(31) }));
  await recusado(() => daRita.collection('contactos').create({ casa: casa.id, nome: 'X', email: 'e'.repeat(121) }));
});

await prova('⚠ um contacto assinado por alguém de outra casa é recusado — ao criar e ao alterar', async () => {
  await recusado(() => daRita.collection('contactos').create({ casa: casa.id, nome: 'X', por: nela.id }));
  await recusado(() => daRita.collection('contactos').update(pediatra.id, { por: nela.id }));
  igual((await admin.collection('contactos').getOne(pediatra.id)).por, tomas.id, 'por');
});

await prova('⚠ o corpo de uma alteração não muda a casa de um contacto', async () => {
  await recusado(() => daRita.collection('contactos').update(pediatra.id, { casa: outra.id }));
  igual((await admin.collection('contactos').getOne(pediatra.id)).casa, casa.id, 'casa');
});

// ═════════════════════════════════════════════════════════════════════════════
console.log('\n── uma adulta de outra casa não lê nem escreve nada disto ──');

let deles = null;   // um contacto DELA, para os ataques ao contrário

await prova('a vizinha escreve o contacto dela, na casa dela', async () => {
  deles = await daVizinha.collection('contactos').create({ casa: outra.id, nome: 'Eletricista', grupo: 'Casa', por: nela.id });
  if (!deles.id) throw new Error('não veio id');
});

await prova('⚠ a vizinha não lista os nossos aniversários nem os nossos contactos', async () => {
  const a = await daVizinha.collection('aniversarios').getFullList();
  const c = await daVizinha.collection('contactos').getFullList();
  igual(a.filter(l => l.casa === casa.id).length, 0, 'aniversários');
  igual(c.filter(l => l.casa === casa.id).length, 0, 'contactos');
});

await prova('⚠ …nem pelo id', async () => {
  await recusado(() => daVizinha.collection('aniversarios').getOne(avo.id));
  await recusado(() => daVizinha.collection('aniversarios').getOne(surpresa.id));
  await recusado(() => daVizinha.collection('contactos').getOne(pediatra.id));
});

await prova('⚠ a vizinha não escreve na nossa casa', async () => {
  await recusado(() => daVizinha.collection('aniversarios').create({
    casa: casa.id, nome: 'X', dia: 1, mes: 1, visibilidade: 'casa', por: nela.id }));
  await recusado(() => daVizinha.collection('contactos').create({ casa: casa.id, nome: 'X', por: nela.id }));
});

await prova('⚠ a vizinha não altera nem apaga o que é nosso', async () => {
  await recusado(() => daVizinha.collection('aniversarios').update(avo.id, { nome: 'Mudado' }));
  await recusado(() => daVizinha.collection('contactos').update(pediatra.id, { telefone: '000' }));
  await recusado(() => daVizinha.collection('aniversarios').delete(avo.id));
  await recusado(() => daVizinha.collection('contactos').delete(pediatra.id));
  igual((await admin.collection('aniversarios').getOne(avo.id)).nome, 'Avó Lurdes', 'nome');
});

await prova('⚠ a vizinha não pede que a Rita seja avisada de um aniversário dela', () =>
  recusado(() => daVizinha.collection('aniversarios').create({
    casa: outra.id, nome: 'X', dia: 1, mes: 1, visibilidade: 'casa', por: nela.id, avisar: [rita.id] })));

// ═════════════════════════════════════════════════════════════════════════════
console.log('\n── o contacto de um equipamento é desta casa ──');

let caldeira = null;

await prova('a Rita liga a caldeira ao contacto do técnico da casa, e lê-se de volta', async () => {
  const tecnico = await daRita.collection('contactos').create({ casa: casa.id, nome: 'Técnico da caldeira', grupo: 'Casa', por: rita.id });
  caldeira = await daRita.collection('equipamentos').create({ casa: casa.id, nome: 'Caldeira', contacto: tecnico.id });
  igual((await admin.collection('equipamentos').getOne(caldeira.id)).contacto, tecnico.id, 'contacto');
  const comContacto = await doTomas.collection('equipamentos').getOne(caldeira.id, { expand: 'contacto' });
  igual(comContacto.expand?.contacto?.nome, 'Técnico da caldeira', 'expand do contacto pelo Tomás');
});

await prova('⚠ a Rita não liga um equipamento nosso ao contacto da vizinha — ao criar', () =>
  recusado(() => daRita.collection('equipamentos').create({ casa: casa.id, nome: 'Esquentador', contacto: deles.id })));

await prova('⚠ …nem ao alterar', async () => {
  const antes = (await admin.collection('equipamentos').getOne(caldeira.id)).contacto;
  await recusado(() => daRita.collection('equipamentos').update(caldeira.id, { contacto: deles.id }));
  igual((await admin.collection('equipamentos').getOne(caldeira.id)).contacto, antes, 'contacto');
});

await prova('⚠ a vizinha não liga o equipamento dela ao nosso pediatra — ao criar', () =>
  recusado(() => daVizinha.collection('equipamentos').create({ casa: outra.id, nome: 'Frigorífico', contacto: pediatra.id })));

await prova('⚠ …nem ao alterar o que já tem', async () => {
  const dela = await daVizinha.collection('equipamentos').create({ casa: outra.id, nome: 'Forno', contacto: deles.id });
  await recusado(() => daVizinha.collection('equipamentos').update(dela.id, { contacto: pediatra.id }));
  igual((await admin.collection('equipamentos').getOne(dela.id)).contacto, deles.id, 'contacto');
});

await prova('⚠ e uma alteração que não mexe no contacto continua a passar, e tirar o contacto também', async () => {
  await daRita.collection('equipamentos').update(caldeira.id, { loja: 'Leroy Merlin' });
  igual((await admin.collection('equipamentos').getOne(caldeira.id)).loja, 'Leroy Merlin', 'loja');
  await daRita.collection('equipamentos').update(caldeira.id, { contacto: '' });
  igual((await admin.collection('equipamentos').getOne(caldeira.id)).contacto, '', 'contacto');
});

await prova('⚠ o Léo não chega ao contacto pelo equipamento — não lê o equipamento', () =>
  recusado(() => doLeo.collection('equipamentos').getOne(caldeira.id, { expand: 'contacto' })));

// ═════════════════════════════════════════════════════════════════════════════
console.log('\n── e os adultos apagam ──');

await prova('o Tomás apaga a surpresa, e a Rita o contacto', async () => {
  await doTomas.collection('aniversarios').delete(surpresa.id);
  await daRita.collection('contactos').delete(pediatra.id);
  await recusado(() => admin.collection('aniversarios').getOne(surpresa.id));
  await recusado(() => admin.collection('contactos').getOne(pediatra.id));
});

resumo();
