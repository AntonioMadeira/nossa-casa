// O calendário escolar de cada ano letivo — o que o servidor guarda e a quem.
//
//   node db/pocketbase/provar-anos-letivos.mjs
//
// ── O que nasceu em 21/12/2026 ───────────────────────────────────────────────
//
// A coleção `anos_letivos`: um registo por ano letivo e por casa, com o início,
// as três interrupções (Natal, Carnaval, Páscoa), o fim das aulas de cada
// criança e os outros dias sem aulas. Estava fixo no código da app e tinha de
// ser reescrito todos os anos; passa a ser escrito pelos adultos da casa.
//
// ── O que se prova ───────────────────────────────────────────────────────────
//
// Cada prova tenta o que NÃO pode acontecer e falha se passar:
//
//   - a criança LÊ (vê as férias na Agenda), mas não cria, não altera, não apaga;
//   - uma adulta de outra casa não lê, não escreve, não altera, não apaga;
//   - ao alterar, o corpo não muda a linha de casa, nem lhe põe um `por` de fora;
//   - um ano por casa: o mesmo ano duas vezes na mesma casa colide, e em casas
//     diferentes entra;
//   - uma data mal formada é recusada, e uma vazia entra (o despacho ainda não
//     saiu);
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
const casa = await admin.collection('casas').create({ nome: PREFIXO + 'Escola', valor_ponto: 0.1 });
const outra = await admin.collection('casas').create({ nome: PREFIXO + 'Escola vizinha', valor_ponto: 0.1 });
const mk = (c, nome, papel, extra) => admin.collection('membros').create({
  nome, login: `${c.id}_${nome}`, casa: c.id, papel, verified: true, ...extra });

const rita = await mk(casa, 'Rita', 'admin', { email: 'rita-esc@x.pt', ...s('palavra-longa-1') });
const tomas = await mk(casa, 'Tomas', 'adulto', { email: 'tomas-esc@x.pt', ...s('palavra-longa-2') });
const leo = await mk(casa, 'Leo', 'crianca', { ...s('135790') });
const mia = await mk(casa, 'Mia', 'crianca', { ...s('246800') });
const nela = await mk(outra, 'Vizinha', 'admin', { email: 'viz-esc@x.pt', ...s('palavra-longa-9') });

const telemovel = async (id, senha) => {
  const c = new PocketBase(URL);
  c.autoCancellation(false);   // uma escrita não se perde por chegar outra atrás
  await c.collection('membros').authWithPassword(id, senha);
  return c;
};
const daRita = await telemovel('rita-esc@x.pt', 'palavra-longa-1');
const doTomas = await telemovel('tomas-esc@x.pt', 'palavra-longa-2');
const doLeo = await telemovel(`${casa.id}_Leo`, '135790');
const daVizinha = await telemovel('viz-esc@x.pt', 'palavra-longa-9');

// Um ano letivo inteiro, como o despacho o publica.
const ANO = {
  ano: '2027/28',
  inicio: '2027-09-14',
  natal_de: '2027-12-18', natal_ate: '2028-01-03',
  carnaval_de: '2028-02-28', carnaval_ate: '2028-03-01',
  pascoa_de: '2028-03-27', pascoa_ate: '2028-04-07',
};
const FIM = { [leo.id]: '2028-06-09', [mia.id]: '2028-06-30' };
const OUTROS = [
  { nome: 'Feriado municipal', de: '2028-06-13', ate: '2028-06-13' },
  { nome: 'Ponte', de: '2027-12-07', ate: '2027-12-07' },
];

console.log('\n── um adulto escreve o ano letivo, e ele lê-se de volta inteiro ──');

let doAno = null;

await prova('a Rita cria o ano 2027/28, com as datas, o fim das aulas de cada criança e os outros dias', async () => {
  doAno = await daRita.collection('anos_letivos').create({
    casa: casa.id, ...ANO, fim_aulas: FIM, outros: OUTROS, por: rita.id });
  if (!doAno.id) throw new Error('não veio id');
});

await prova('⚠ e os doze campos LEEM-SE DE VOLTA — nenhum foi ignorado em silêncio', async () => {
  const l = await admin.collection('anos_letivos').getOne(doAno.id);
  igual(l.casa, casa.id, 'casa');
  for (const [k, v] of Object.entries(ANO)) igual(l[k], v, k);
  // Chave a chave: o servidor devolve o JSON com as chaves por outra ordem.
  igual(Object.keys(l.fim_aulas).length, 2, 'fim_aulas: quantas crianças');
  igual(l.fim_aulas[leo.id], '2028-06-09', 'fim_aulas do Léo');
  igual(l.fim_aulas[mia.id], '2028-06-30', 'fim_aulas da Mia');
  igual(Array.isArray(l.outros), true, 'outros é uma lista');
  igual(l.outros.length, 2, 'outros: quantos');
  igual(l.outros[0].nome, 'Feriado municipal', 'outros[0].nome');
  igual(l.outros[0].de, '2028-06-13', 'outros[0].de');
  igual(l.outros[1].ate, '2027-12-07', 'outros[1].ate');
  igual(l.por, rita.id, 'por');
});

await prova('o Tomás lê-o pela sua sessão', async () => {
  const l = await doTomas.collection('anos_letivos').getOne(doAno.id);
  igual(l.inicio, '2027-09-14');
});

await prova('um ano com as datas por preencher entra — o despacho ainda não saiu', async () => {
  const r = await doTomas.collection('anos_letivos').create({ casa: casa.id, ano: '2028/29', por: tomas.id });
  const l = await admin.collection('anos_letivos').getOne(r.id);
  for (const k of ['inicio', 'natal_de', 'natal_ate', 'carnaval_de', 'carnaval_ate', 'pascoa_de', 'pascoa_ate']) {
    igual(l[k], '', `${k} devia estar vazio`);
  }
  // E o `por` é opcional.
  const semPor = await doTomas.collection('anos_letivos').create({ casa: casa.id, ano: '2029/30' });
  igual((await admin.collection('anos_letivos').getOne(semPor.id)).por, '', 'por');
});

await prova('o Tomás altera o fim das aulas e acrescenta um dia, e lê-se de volta', async () => {
  await doTomas.collection('anos_letivos').update(doAno.id, {
    fim_aulas: { ...FIM, [leo.id]: '2028-06-16' },
    outros: [...OUTROS, { nome: 'Greve', de: '2028-01-20', ate: '2028-01-20' }],
    natal_ate: '2028-01-04', por: tomas.id,
  });
  const l = await admin.collection('anos_letivos').getOne(doAno.id);
  igual(l.fim_aulas[leo.id], '2028-06-16', 'fim_aulas do Léo');
  igual(l.fim_aulas[mia.id], '2028-06-30', 'fim_aulas da Mia');
  igual(l.outros.length, 3, 'outros');
  igual(l.natal_ate, '2028-01-04', 'natal_ate');
  igual(l.por, tomas.id, 'por');
});

console.log('\n── um ano por casa ──');

await prova('⚠ o mesmo ano duas vezes na MESMA casa colide', () =>
  recusado(() => doTomas.collection('anos_letivos').create({ casa: casa.id, ano: '2027/28' })));

await prova('…e o mesmo ano noutra casa entra — o índice é por casa', async () => {
  const r = await daVizinha.collection('anos_letivos').create({ casa: outra.id, ano: '2027/28', por: nela.id });
  igual(r.ano, '2027/28');
});

await prova('⚠ mudar um ano para um que a casa já tem também colide', () =>
  recusado(async () => {
    const r = await admin.collection('anos_letivos').getFirstListItem(`casa = "${casa.id}" && ano = "2028/29"`);
    await doTomas.collection('anos_letivos').update(r.id, { ano: '2027/28' });
  }));

console.log('\n── o que não é uma data não entra ──');

await prova('⚠ um ano que não é AAAA/AA é recusado', async () => {
  for (const mau of ['2027-28', '2027/2028', '27/28', '2027/8', '', 'ano']) {
    await recusado(() => daRita.collection('anos_letivos').create({ casa: casa.id, ano: mau }));
  }
});

await prova('⚠ uma data mal formada é recusada, em qualquer dos sete campos', async () => {
  const maus = ['14/09/2027', '2027-9-14', '2027-09-14T00', '20270914', 'amanhã'];
  for (const campo of ['inicio', 'natal_de', 'natal_ate', 'carnaval_de', 'carnaval_ate', 'pascoa_de', 'pascoa_ate']) {
    for (const mau of maus) {
      await recusado(() => daRita.collection('anos_letivos').create({ casa: casa.id, ano: '2030/31', [campo]: mau }));
    }
  }
  // E ao alterar também.
  await recusado(() => daRita.collection('anos_letivos').update(doAno.id, { inicio: '14/09/2027' }));
  igual((await admin.collection('anos_letivos').getOne(doAno.id)).inicio, '2027-09-14');
});

await prova('⚠ os outros dias não passam dos 5000 bytes, nem o fim das aulas dos 2000', async () => {
  const muitos = Array.from({ length: 120 }, (_, i) => ({ nome: 'Dia sem aulas ' + i, de: '2028-01-01', ate: '2028-01-01' }));
  await recusado(() => daRita.collection('anos_letivos').create({ casa: casa.id, ano: '2031/32', outros: muitos }));
  const fim = Object.fromEntries(Array.from({ length: 80 }, (_, i) => ['crianca' + String(i).padStart(8, '0'), '2028-06-30']));
  await recusado(() => daRita.collection('anos_letivos').create({ casa: casa.id, ano: '2031/32', fim_aulas: fim }));
});

console.log('\n── a criança lê, e mais nada ──');

await prova('o Léo LÊ os anos letivos da casa — vê as férias na Agenda', async () => {
  const lidos = await doLeo.collection('anos_letivos').getFullList();
  igual(lidos.filter(l => l.casa === casa.id).length, 3, 'quantos o Léo lê');
  const l = await doLeo.collection('anos_letivos').getOne(doAno.id);
  igual(l.natal_de, '2027-12-18');
});

await prova('⚠ …mas só os da casa dele: o 2027/28 da vizinha não lhe chega', async () => {
  const lidos = await doLeo.collection('anos_letivos').getFullList();
  igual(lidos.filter(l => l.casa !== casa.id).length, 0, 'leu anos de outra casa');
});

await prova('⚠ o Léo não cria um ano letivo', () =>
  recusado(() => doLeo.collection('anos_letivos').create({ casa: casa.id, ano: '2032/33' })));

await prova('⚠ o Léo não altera um ano letivo — nem para pôr as férias mais cedo', async () => {
  await recusado(() => doLeo.collection('anos_letivos').update(doAno.id, { natal_de: '2027-12-01' }));
  igual((await admin.collection('anos_letivos').getOne(doAno.id)).natal_de, '2027-12-18');
});

await prova('⚠ o Léo não apaga um ano letivo', async () => {
  await recusado(() => doLeo.collection('anos_letivos').delete(doAno.id));
  igual((await admin.collection('anos_letivos').getOne(doAno.id)).id, doAno.id);
});

console.log('\n── a vizinha não toca no calendário desta casa ──');

await prova('⚠ uma adulta de outra casa não lê os anos letivos desta', async () => {
  const lidos = await daVizinha.collection('anos_letivos').getFullList();
  igual(lidos.filter(l => l.casa === casa.id).length, 0, 'leu anos desta casa');
  await recusado(() => daVizinha.collection('anos_letivos').getOne(doAno.id));
});

await prova('⚠ nem cria um ano letivo nesta casa', () =>
  recusado(() => daVizinha.collection('anos_letivos').create({ casa: casa.id, ano: '2032/33', por: nela.id })));

await prova('⚠ nem assina um ano dela em nome da Rita — o `por` de outra casa é recusado', async () => {
  await recusado(() => daVizinha.collection('anos_letivos').create({ casa: outra.id, ano: '2032/33', por: rita.id }));
  // E a Rita também não põe a vizinha a assinar um ano desta casa.
  await recusado(() => daRita.collection('anos_letivos').create({ casa: casa.id, ano: '2032/33', por: nela.id }));
});

await prova('⚠ nem altera nem apaga um ano desta casa', async () => {
  await recusado(() => daVizinha.collection('anos_letivos').update(doAno.id, { inicio: '2027-10-01' }));
  await recusado(() => daVizinha.collection('anos_letivos').delete(doAno.id));
  igual((await admin.collection('anos_letivos').getOne(doAno.id)).inicio, '2027-09-14');
});

console.log('\n── ao alterar, a linha não sai da casa ──');

await prova('⚠ o corpo não muda a casa — nem para a casa da vizinha', async () => {
  await recusado(() => daRita.collection('anos_letivos').update(doAno.id, { casa: outra.id }));
  // Nem a repetir a própria: a casa simplesmente não vem no corpo.
  await recusado(() => daRita.collection('anos_letivos').update(doAno.id, { casa: casa.id, inicio: '2027-09-15' }));
  const l = await admin.collection('anos_letivos').getOne(doAno.id);
  igual(l.casa, casa.id, 'a casa mudou');
  igual(l.inicio, '2027-09-14', 'a alteração recusada passou em parte');
});

await prova('⚠ e não lhe põe um `por` de outra casa', async () => {
  await recusado(() => daRita.collection('anos_letivos').update(doAno.id, { por: nela.id }));
  igual((await admin.collection('anos_letivos').getOne(doAno.id)).por, tomas.id);
});

await prova('…e o controlo: o `por` de alguém da casa, ou nenhum, entra', async () => {
  await daRita.collection('anos_letivos').update(doAno.id, { por: rita.id });
  igual((await admin.collection('anos_letivos').getOne(doAno.id)).por, rita.id);
  await daRita.collection('anos_letivos').update(doAno.id, { por: '' });
  igual((await admin.collection('anos_letivos').getOne(doAno.id)).por, '');
});

console.log('\n── apagar ──');

await prova('a Rita apaga um ano letivo, e ele sai', async () => {
  const r = await admin.collection('anos_letivos').getFirstListItem(`casa = "${casa.id}" && ano = "2029/30"`);
  await daRita.collection('anos_letivos').delete(r.id);
  await recusado(() => admin.collection('anos_letivos').getOne(r.id));
});

await prova('e um adulto que não administra também apaga — é a escola dos filhos dele', async () => {
  const r = await admin.collection('anos_letivos').getFirstListItem(`casa = "${casa.id}" && ano = "2028/29"`);
  await doTomas.collection('anos_letivos').delete(r.id);
  await recusado(() => admin.collection('anos_letivos').getOne(r.id));
});

await prova('apagado o ano, o mesmo ano volta a poder escrever-se', async () => {
  const r = await doTomas.collection('anos_letivos').create({ casa: casa.id, ano: '2028/29' });
  igual(r.ano, '2028/29');
});

resumo();
