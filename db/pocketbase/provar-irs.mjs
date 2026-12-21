// A fatura pelo código QR e o dossier do IRS — o que o servidor guarda e a quem.
//
//   node db/pocketbase/provar-irs.mjs
//
// ── O que nasceu em 21/12/2026 ───────────────────────────────────────────────
//
// As `despesas` ganham o que o código QR de uma fatura traz (os dois NIF, o
// ATCUD, o IVA, a data da própria fatura) e a dedução onde ela conta (`categoria_irs`, `pessoa_irs`). E
// duas coleções: `nifs_membros`, o NIF de cada pessoa da casa, e
// `irs_confirmadas`, a fatura marcada à mão como confirmada no e-Fatura.
//
// ── O que se prova ───────────────────────────────────────────────────────────
//
// Cada prova tenta o que NÃO pode acontecer e falha se passar:
//
//   - a criança não lê nada disto — nem as despesas, nem os NIF (o dela
//     incluído), nem as confirmações: «ausentes da resposta», não escondidos;
//   - uma adulta de outra casa não põe uma fatura dela no IRS de alguém desta,
//     não escreve nem lê um NIF desta, não confirma uma despesa desta;
//   - um NIF tem nove algarismos, um por pessoa; uma despesa confirma-se uma vez,
//     e quem confirma assina como ele próprio;
//   - e os campos novos LEEM-SE DE VOLTA. O PocketBase aceita uma escrita e
//     ignora em silêncio o campo que não conhece — uma escrita que não se lê de
//     volta passa por boa.
//
// ⚠ Fala com o servidor DIRETAMENTE, sem a camada da app: o cliente destes
// campos está a ser escrito à parte, e uma prova de regras não pode depender
// dele para dizer o que o servidor deixa passar.
import PocketBase from 'pocketbase';
import { URL, PREFIXO, comecar, prova, igual, recusado, resumo } from './provas.mjs';

const { pb: admin } = await comecar();

const s = (p) => ({ password: p, passwordConfirm: p });
const casa = await admin.collection('casas').create({ nome: PREFIXO + 'IRS', valor_ponto: 0.1 });
const outra = await admin.collection('casas').create({ nome: PREFIXO + 'IRS vizinha', valor_ponto: 0.1 });
const mk = (c, nome, papel, extra) => admin.collection('membros').create({
  nome, login: `${c.id}_${nome}`, casa: c.id, papel, verified: true, ...extra });

const rita = await mk(casa, 'Rita', 'admin', { email: 'rita-irs@x.pt', ...s('palavra-longa-1') });
const tomas = await mk(casa, 'Tomas', 'adulto', { email: 'tomas-irs@x.pt', ...s('palavra-longa-2') });
const leo = await mk(casa, 'Leo', 'crianca', { ...s('135790') });
const nela = await mk(outra, 'Vizinha', 'admin', { email: 'viz-irs@x.pt', ...s('palavra-longa-9') });

const envelope = await admin.collection('envelopes').create({ casa: casa.id, nome: 'Saúde', limite_base: 300 });
const envelopeDela = await admin.collection('envelopes').create({ casa: outra.id, nome: 'Saúde deles', limite_base: 100 });

const telemovel = async (id, senha) => {
  const c = new PocketBase(URL);
  c.autoCancellation(false);   // uma escrita não se perde por chegar outra atrás
  await c.collection('membros').authWithPassword(id, senha);
  return c;
};
const daRita = await telemovel('rita-irs@x.pt', 'palavra-longa-1');
const doTomas = await telemovel('tomas-irs@x.pt', 'palavra-longa-2');
const doLeo = await telemovel(`${casa.id}_Leo`, '135790');
const daVizinha = await telemovel('viz-irs@x.pt', 'palavra-longa-9');

let n = 0;
const chave = () => `irs-prova-${++n}`;
const despesaDaRita = (extra = {}) => daRita.collection('despesas').create({
  casa: casa.id, envelope: envelope.id, valor: 42.5, pagador: rita.id, idem_key: chave(), ...extra });

console.log('\n── a fatura lida pelo código QR guarda-se inteira ──');

let farmacia = null;

await prova('a Rita lança uma despesa com os dois NIF, o ATCUD, o IVA, a data da fatura, a categoria e a pessoa', async () => {
  farmacia = await despesaDaRita({
    descricao: 'Farmácia', nif_emitente: '503504564', nif_adquirente: '234567890',
    atcud: 'JFM3NRT7-1234', iva: 2.41, data_fatura: '2026-12-30 00:00:00.000Z', categoria_irs: 'saude', pessoa_irs: leo.id,
  });
  if (!farmacia.id) throw new Error('não veio id');
});

await prova('⚠ e os sete campos LEEM-SE DE VOLTA — nenhum foi ignorado em silêncio', async () => {
  const d = await admin.collection('despesas').getOne(farmacia.id);
  igual(d.nif_emitente, '503504564', 'nif_emitente');
  igual(d.nif_adquirente, '234567890', 'nif_adquirente');
  igual(d.atcud, 'JFM3NRT7-1234', 'atcud');
  igual(d.iva, 2.41, 'iva');
  igual(String(d.data_fatura).slice(0, 10), '2026-12-30', 'data_fatura');
  igual(d.categoria_irs, 'saude', 'categoria_irs');
  igual(d.pessoa_irs, leo.id, 'pessoa_irs');
  // E a Rita lê-os pela sua sessão, não só o superutilizador.
  const pelaRita = await daRita.collection('despesas').getOne(farmacia.id);
  igual(pelaRita.pessoa_irs, leo.id, 'a Rita não lê a pessoa');
});

await prova('as sete categorias entram todas, e sem categoria nem pessoa também', async () => {
  for (const cat of ['gerais', 'saude', 'educacao', 'habitacao', 'lares', 'iva_faturas', 'nenhuma']) {
    const d = await despesaDaRita({ categoria_irs: cat });
    igual((await admin.collection('despesas').getOne(d.id)).categoria_irs, cat);
  }
  const semNada = await despesaDaRita();
  const lida = await admin.collection('despesas').getOne(semNada.id);
  igual(lida.categoria_irs, '', 'a categoria é opcional');
  igual(lida.pessoa_irs, '', 'a pessoa é opcional');
});

await prova('⚠ uma categoria que não existe é recusada', () =>
  recusado(() => despesaDaRita({ categoria_irs: 'ginasio' })));

await prova('⚠ um NIF com mais de nove caracteres não cabe na despesa', async () => {
  await recusado(() => despesaDaRita({ nif_emitente: '5035045641' }));
  await recusado(() => despesaDaRita({ nif_adquirente: '2345678901' }));
});

await prova('⚠ e um ATCUD com mais de 70 caracteres também não', () =>
  recusado(() => despesaDaRita({ atcud: 'A'.repeat(71) })));

await prova('⚠ a despesa continua a não se editar — nem para lhe mudar a pessoa do IRS', () =>
  recusado(() => daRita.collection('despesas').update(farmacia.id, { pessoa_irs: tomas.id })));

console.log('\n── a vizinha não põe as faturas dela no IRS desta casa ──');

await prova('⚠ uma adulta de outra casa não cria uma despesa com a `pessoa_irs` num membro desta', () =>
  recusado(() => daVizinha.collection('despesas').create({
    casa: outra.id, envelope: envelopeDela.id, valor: 10, pagador: nela.id,
    idem_key: chave(), categoria_irs: 'saude', pessoa_irs: leo.id })));

await prova('…e o controlo: com a `pessoa_irs` nela própria, a mesma despesa entra', async () => {
  // Sem isto, a recusa de cima podia vir de outra coisa — do envelope, do
  // pagador — e a prova passava sem provar a ponta que interessa.
  const d = await daVizinha.collection('despesas').create({
    casa: outra.id, envelope: envelopeDela.id, valor: 10, pagador: nela.id,
    idem_key: chave(), categoria_irs: 'saude', pessoa_irs: nela.id });
  igual(d.pessoa_irs, nela.id);
});

console.log('\n── o NIF de cada um ──');

let nifDoLeo = null;

await prova('a Rita guarda o NIF do Léo, e o Tomás lê-o', async () => {
  nifDoLeo = await daRita.collection('nifs_membros').create({ casa: casa.id, membro: leo.id, nif: '234567890' });
  const lido = await doTomas.collection('nifs_membros').getOne(nifDoLeo.id);
  igual(lido.nif, '234567890');
  igual(lido.membro, leo.id);
});

await prova('o Tomás guarda o seu', async () => {
  const r = await doTomas.collection('nifs_membros').create({ casa: casa.id, membro: tomas.id, nif: '198765432' });
  igual((await admin.collection('nifs_membros').getOne(r.id)).nif, '198765432');
});

await prova('⚠ um NIF que não tem nove algarismos é recusado', async () => {
  for (const mau of ['12345678', '1234567890', '12345678A', '123 456 789', '']) {
    await recusado(() => daRita.collection('nifs_membros').create({ casa: casa.id, membro: rita.id, nif: mau }));
  }
});

await prova('⚠ um segundo NIF para a mesma pessoa colide — um por membro', () =>
  recusado(() => daRita.collection('nifs_membros').create({ casa: casa.id, membro: leo.id, nif: '111111111' })));

await prova('a Rita corrige o NIF do Léo', async () => {
  await daRita.collection('nifs_membros').update(nifDoLeo.id, { nif: '234567891' });
  igual((await admin.collection('nifs_membros').getOne(nifDoLeo.id)).nif, '234567891');
});

await prova('⚠ ao corrigir, o corpo não muda a linha de casa nem de pessoa', async () => {
  await recusado(() => daRita.collection('nifs_membros').update(nifDoLeo.id, { casa: outra.id }));
  await recusado(() => daRita.collection('nifs_membros').update(nifDoLeo.id, { membro: nela.id }));
  await recusado(() => daRita.collection('nifs_membros').update(nifDoLeo.id, { membro: tomas.id }));
  const l = await admin.collection('nifs_membros').getOne(nifDoLeo.id);
  igual(l.casa, casa.id, 'a casa mudou');
  igual(l.membro, leo.id, 'o membro mudou');
});

console.log('\n── a criança não lê nada disto ──');

await prova('⚠ o Léo não lista as despesas — é orçamento, ausente da resposta', async () => {
  igual((await doLeo.collection('despesas').getFullList()).length, 0);
  await recusado(() => doLeo.collection('despesas').getOne(farmacia.id));
});

await prova('⚠ o Léo não lista os NIF — nem o seu', async () => {
  igual((await doLeo.collection('nifs_membros').getFullList()).length, 0);
  await recusado(() => doLeo.collection('nifs_membros').getOne(nifDoLeo.id));
});

await prova('⚠ o Léo não escreve nem apaga um NIF', async () => {
  await recusado(() => doLeo.collection('nifs_membros').create({ casa: casa.id, membro: rita.id, nif: '123456789' }));
  await recusado(() => doLeo.collection('nifs_membros').update(nifDoLeo.id, { nif: '999999999' }));
  await recusado(() => doLeo.collection('nifs_membros').delete(nifDoLeo.id));
});

console.log('\n── a vizinha não toca nos NIF desta casa ──');

await prova('⚠ uma adulta de outra casa não cria um NIF para um membro desta — nem com a casa dela, nem com a nossa', async () => {
  await recusado(() => daVizinha.collection('nifs_membros').create({ casa: outra.id, membro: rita.id, nif: '123456789' }));
  await recusado(() => daVizinha.collection('nifs_membros').create({ casa: casa.id, membro: rita.id, nif: '123456789' }));
});

await prova('⚠ nem lê os NIF desta casa', async () => {
  const lidos = await daVizinha.collection('nifs_membros').getFullList();
  igual(lidos.filter(l => l.casa === casa.id).length, 0, 'leu NIF desta casa');
  await recusado(() => daVizinha.collection('nifs_membros').getOne(nifDoLeo.id));
});

await prova('⚠ nem os altera nem os apaga', async () => {
  await recusado(() => daVizinha.collection('nifs_membros').update(nifDoLeo.id, { nif: '999999999' }));
  await recusado(() => daVizinha.collection('nifs_membros').delete(nifDoLeo.id));
  igual((await admin.collection('nifs_membros').getOne(nifDoLeo.id)).nif, '234567891');
});

await prova('…e o controlo: o NIF dela, na casa dela, entra', async () => {
  const r = await daVizinha.collection('nifs_membros').create({ casa: outra.id, membro: nela.id, nif: '287654321' });
  igual(r.membro, nela.id);
});

console.log('\n── confirmar no e-Fatura ──');

let confirmada = null;

await prova('a Rita marca a fatura da farmácia como confirmada no e-Fatura', async () => {
  confirmada = await daRita.collection('irs_confirmadas').create({ casa: casa.id, despesa: farmacia.id, por: rita.id });
  const l = await doTomas.collection('irs_confirmadas').getOne(confirmada.id);
  igual(l.despesa, farmacia.id);
  igual(l.por, rita.id);
});

await prova('⚠ uma segunda confirmação da MESMA despesa é recusada — uma por despesa', () =>
  recusado(() => doTomas.collection('irs_confirmadas').create({ casa: casa.id, despesa: farmacia.id, por: tomas.id })));

await prova('⚠ quem confirma assina como ele próprio — o Tomás não confirma em nome da Rita', async () => {
  const outraFatura = await despesaDaRita({ categoria_irs: 'gerais' });
  await recusado(() => doTomas.collection('irs_confirmadas').create({ casa: casa.id, despesa: outraFatura.id, por: rita.id }));
  // E o controlo: em nome dele, entra.
  const r = await doTomas.collection('irs_confirmadas').create({ casa: casa.id, despesa: outraFatura.id, por: tomas.id });
  igual(r.por, tomas.id);
});

await prova('⚠ uma confirmação não se altera', () =>
  recusado(() => daRita.collection('irs_confirmadas').update(confirmada.id, { por: tomas.id })));

await prova('⚠ o Léo não lista as confirmações, nem confirma', async () => {
  igual((await doLeo.collection('irs_confirmadas').getFullList()).length, 0);
  await recusado(() => doLeo.collection('irs_confirmadas').getOne(confirmada.id));
  const outraFatura = await despesaDaRita();
  await recusado(() => doLeo.collection('irs_confirmadas').create({ casa: casa.id, despesa: outraFatura.id, por: leo.id }));
});

await prova('⚠ uma adulta de outra casa não confirma uma despesa desta — nem com a casa dela, nem com a nossa', async () => {
  const outraFatura = await despesaDaRita({ categoria_irs: 'educacao' });
  await recusado(() => daVizinha.collection('irs_confirmadas').create({ casa: outra.id, despesa: outraFatura.id, por: nela.id }));
  await recusado(() => daVizinha.collection('irs_confirmadas').create({ casa: casa.id, despesa: outraFatura.id, por: nela.id }));
  igual((await admin.collection('irs_confirmadas').getFullList({ filter: `despesa = "${outraFatura.id}"` })).length, 0);
});

await prova('⚠ nem lê as confirmações desta casa, nem as apaga', async () => {
  const lidas = await daVizinha.collection('irs_confirmadas').getFullList();
  igual(lidas.filter(l => l.casa === casa.id).length, 0, 'leu confirmações desta casa');
  await recusado(() => daVizinha.collection('irs_confirmadas').getOne(confirmada.id));
  await recusado(() => daVizinha.collection('irs_confirmadas').delete(confirmada.id));
});

await prova('o Tomás desfaz a confirmação da Rita — apagando a linha, e a despesa fica', async () => {
  await doTomas.collection('irs_confirmadas').delete(confirmada.id);
  await recusado(() => admin.collection('irs_confirmadas').getOne(confirmada.id));
  igual((await admin.collection('despesas').getOne(farmacia.id)).valor, 42.5);
  // E volta a poder confirmar-se.
  confirmada = await daRita.collection('irs_confirmadas').create({ casa: casa.id, despesa: farmacia.id, por: rita.id });
});

await prova('apagar a despesa (só o superutilizador o faz) leva a confirmação com ela', async () => {
  const d = await despesaDaRita({ categoria_irs: 'habitacao' });
  const c = await daRita.collection('irs_confirmadas').create({ casa: casa.id, despesa: d.id, por: rita.id });
  await admin.collection('despesas').delete(d.id);
  await recusado(() => admin.collection('irs_confirmadas').getOne(c.id));
});

console.log('\n── as camadas da agenda ──');

await prova('a Rita guarda as suas camadas da agenda, e leem-se de volta', async () => {
  const camadas = { nacionais: true, municipal: 'Lisboa', escola: false };
  const p = await daRita.collection('preferencias').create({ membro: rita.id, agenda_camadas: camadas });
  const l = await admin.collection('preferencias').getOne(p.id);
  // Campo a campo: o servidor devolve o JSON com as chaves por outra ordem.
  igual(l.agenda_camadas.nacionais, true, 'nacionais');
  igual(l.agenda_camadas.municipal, 'Lisboa', 'municipal');
  igual(l.agenda_camadas.escola, false, 'escola');
});

await prova('⚠ as camadas não passam dos 500 bytes', () =>
  recusado(() => doTomas.collection('preferencias').create({
    membro: tomas.id, agenda_camadas: { nacionais: true, municipal: 'x'.repeat(600), escola: true } })));

await prova('⚠ e são de cada um: o Tomás não lê as da Rita', async () => {
  igual((await doTomas.collection('preferencias').getFullList()).filter(p => p.membro === rita.id).length, 0);
});

resumo();
