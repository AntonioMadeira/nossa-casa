// Os produtos da casa e os preços observados — o que o servidor guarda e a quem.
//
//   node db/pocketbase/provar-produtos-e-precos.mjs
//
// ── O que nasceu em 21/12/2026 ───────────────────────────────────────────────
//
// Duas coleções, para ler uma fatura de supermercado:
//
//   `produtos` — o catálogo da casa, contra o qual se reconhecem as linhas da
//   fatura: o nome, o corredor (pelo nome), `lidos` — como cada loja o escreve,
//   `[{ nif, texto }]` — e `ignorar`, para o texto que não é produto nenhum
//   («SACO REUTILIZAVEL»). Um nome por casa.
//
//   `precos` — observações ADITIVAS (INVARIANTE #2): um artigo, uma loja, um
//   dia, um valor. Viviam só na memória de cada telefone.
//
// ── O que se prova ───────────────────────────────────────────────────────────
//
// Cada prova marcada ⚠ tenta o que NÃO pode acontecer e falha se passar:
//
//   - a criança NÃO lê nada disto — nem lista, nem abre, nem cria, nem altera,
//     nem apaga. Preços e compras são orçamento, e nenhuma informação de
//     orçamento chega ao modo criança (INVARIANTE #3: não chega ao aparelho);
//   - uma adulta de outra casa não lê, não escreve, não altera, não apaga;
//   - um preço NÃO se altera, por ninguém — nem por quem o escreveu;
//   - o mesmo preço (casa, artigo, loja, dia, valor) não entra duas vezes: é o
//     que impede a mesma fatura lida duas vezes de duplicar;
//   - um dia fora de `AAAA-MM-DD` e um valor de zero são recusados;
//   - um nome de produto por casa, e o mesmo nome noutra casa entra;
//   - ao alterar um produto, o corpo não muda a casa nem lhe põe um `por` de
//     fora; e um `por` de outra casa é recusado na criação;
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
const casa = await admin.collection('casas').create({ nome: PREFIXO + 'Produtos', valor_ponto: 0.1 });
const outra = await admin.collection('casas').create({ nome: PREFIXO + 'Produtos vizinha', valor_ponto: 0.1 });
const mk = (c, nome, papel, extra) => admin.collection('membros').create({
  nome, login: `${c.id}_${nome}`, casa: c.id, papel, verified: true, ...extra });

const rita = await mk(casa, 'Rita', 'admin', { email: 'rita-prd@x.pt', ...s('palavra-longa-1') });
const tomas = await mk(casa, 'Tomas', 'adulto', { email: 'tomas-prd@x.pt', ...s('palavra-longa-2') });
await mk(casa, 'Leo', 'crianca', { ...s('135790') });
const nela = await mk(outra, 'Vizinha', 'admin', { email: 'viz-prd@x.pt', ...s('palavra-longa-9') });

const telemovel = async (id, senha) => {
  const c = new PocketBase(URL);
  c.autoCancellation(false);   // uma escrita não se perde por chegar outra atrás
  await c.collection('membros').authWithPassword(id, senha);
  return c;
};
const daRita = await telemovel('rita-prd@x.pt', 'palavra-longa-1');
const doTomas = await telemovel('tomas-prd@x.pt', 'palavra-longa-2');
const doLeo = await telemovel(`${casa.id}_Leo`, '135790');
const daVizinha = await telemovel('viz-prd@x.pt', 'palavra-longa-9');

const LIDOS = [
  { nif: '502011475', texto: 'LEITE UHT M/G MIMOSA 1L' },
  { nif: '503340855', texto: 'LEITE MEIO GORDO 1L' },
];

// Um preço inteiro, como sai de uma linha de fatura.
const PRECO = {
  artigo: 'bananas', rotulo: 'Bananas', loja: 'Continente Cantanhede',
  valor: 1.29, quantidade: 0.935, unidade: 'kg', dia: '2026-12-20', origem: 'fatura',
};

// ═════════════════════════════════════════════════════════════════════════════
console.log('\n── um adulto escreve um produto, e ele lê-se de volta inteiro ──');

let leite = null;
let saco = null;

await prova('a Rita cria o produto «Leite meio-gordo», com o corredor e como duas lojas o escrevem', async () => {
  leite = await daRita.collection('produtos').create({
    casa: casa.id, nome: 'Leite meio-gordo', corredor: 'Laticínios', ignorar: false, lidos: LIDOS, por: rita.id });
  if (!leite.id) throw new Error('não veio id');
});

await prova('⚠ e os campos LEEM-SE DE VOLTA — nenhum foi ignorado em silêncio', async () => {
  const l = await admin.collection('produtos').getOne(leite.id);
  igual(l.casa, casa.id, 'casa');
  igual(l.nome, 'Leite meio-gordo', 'nome');
  igual(l.corredor, 'Laticínios', 'corredor');
  igual(l.ignorar, false, 'ignorar');
  igual(Array.isArray(l.lidos), true, 'lidos é uma lista');
  igual(l.lidos.length, 2, 'lidos: quantos');
  igual(l.lidos[0].nif, '502011475', 'lidos[0].nif');
  igual(l.lidos[0].texto, 'LEITE UHT M/G MIMOSA 1L', 'lidos[0].texto');
  igual(l.lidos[1].texto, 'LEITE MEIO GORDO 1L', 'lidos[1].texto');
  igual(l.por, rita.id, 'por');
});

await prova('⚠ o «ignorar» guarda-se e lê-se de volta como verdadeiro — o saco não é produto', async () => {
  saco = await daRita.collection('produtos').create({
    casa: casa.id, nome: 'Saco reutilizável', ignorar: true,
    lidos: [{ nif: '502011475', texto: 'SACO REUTILIZAVEL' }] });
  const l = await admin.collection('produtos').getOne(saco.id);
  igual(l.ignorar, true, 'ignorar');
  igual(l.lidos[0].texto, 'SACO REUTILIZAVEL', 'lidos');
  igual(l.corredor, '', 'corredor');
  igual(l.por, '', 'por — é opcional');
});

await prova('o Tomás lê os produtos da casa pela sua sessão', async () => {
  const lidos = await doTomas.collection('produtos').getFullList();
  igual(lidos.filter(l => l.casa === casa.id).length, 2, 'quantos o Tomás lê');
  igual((await doTomas.collection('produtos').getOne(leite.id)).corredor, 'Laticínios');
});

await prova('o Tomás ensina como uma terceira loja o escreve e muda o corredor, e lê-se de volta', async () => {
  await doTomas.collection('produtos').update(leite.id, {
    lidos: [...LIDOS, { nif: '502607920', texto: 'LEITE MG 1L' }], corredor: 'Frio', por: tomas.id });
  const l = await admin.collection('produtos').getOne(leite.id);
  igual(l.lidos.length, 3, 'lidos');
  igual(l.lidos[2].nif, '502607920', 'lidos[2].nif');
  igual(l.corredor, 'Frio', 'corredor');
  igual(l.por, tomas.id, 'por');
});

console.log('\n── um nome por casa ──');

await prova('⚠ o mesmo nome duas vezes na MESMA casa colide', () =>
  recusado(() => doTomas.collection('produtos').create({ casa: casa.id, nome: 'Leite meio-gordo' })));

await prova('…e o mesmo nome noutra casa entra — o índice é por casa', async () => {
  const r = await daVizinha.collection('produtos').create({ casa: outra.id, nome: 'Leite meio-gordo', por: nela.id });
  igual(r.nome, 'Leite meio-gordo');
});

await prova('⚠ mudar um nome para um que a casa já tem também colide', () =>
  recusado(() => doTomas.collection('produtos').update(saco.id, { nome: 'Leite meio-gordo' })));

await prova('⚠ um produto sem nome, ou com mais de 80 letras, é recusado', async () => {
  await recusado(() => daRita.collection('produtos').create({ casa: casa.id, nome: '' }));
  await recusado(() => daRita.collection('produtos').create({ casa: casa.id, nome: 'x'.repeat(81) }));
  await recusado(() => daRita.collection('produtos').create({ casa: casa.id, nome: 'Arroz', corredor: 'c'.repeat(61) }));
});

await prova('⚠ os textos lidos não passam dos 20000 bytes', async () => {
  const muitos = Array.from({ length: 400 }, (_, i) => ({ nif: '502011475', texto: 'PRODUTO LIDO NUMERO ' + i }));
  await recusado(() => daRita.collection('produtos').create({ casa: casa.id, nome: 'Muitos', lidos: muitos }));
});

// ═════════════════════════════════════════════════════════════════════════════
console.log('\n── um preço observado, e ele lê-se de volta inteiro ──');

let banana = null;

await prova('a Rita regista o preço das bananas lido de uma fatura', async () => {
  banana = await daRita.collection('precos').create({ casa: casa.id, ...PRECO, por: rita.id });
  if (!banana.id) throw new Error('não veio id');
});

await prova('⚠ e os campos LEEM-SE DE VOLTA — nenhum foi ignorado em silêncio', async () => {
  const l = await admin.collection('precos').getOne(banana.id);
  igual(l.casa, casa.id, 'casa');
  for (const [k, v] of Object.entries(PRECO)) igual(l[k], v, k);
  igual(l.por, rita.id, 'por');
});

await prova('um preço do modo compras, sem quantidade nem unidade nem `por`, entra', async () => {
  const r = await doTomas.collection('precos').create({
    casa: casa.id, artigo: 'arroz carolino', loja: 'Lidl Cantanhede', valor: 1.15, dia: '2026-12-19', origem: 'compras' });
  const l = await admin.collection('precos').getOne(r.id);
  igual(l.quantidade, 0, 'quantidade');
  igual(l.unidade, '', 'unidade');
  igual(l.origem, 'compras', 'origem');
  igual(l.por, '', 'por');
});

await prova('o Tomás lê os preços da casa pela sua sessão', async () => {
  const lidos = await doTomas.collection('precos').getFullList();
  igual(lidos.filter(l => l.casa === casa.id).length, 2, 'quantos o Tomás lê');
  igual((await doTomas.collection('precos').getOne(banana.id)).valor, 1.29);
});

console.log('\n── a mesma fatura duas vezes não duplica ──');

await prova('⚠ o mesmo preço (casa, artigo, loja, dia, valor) é recusado — nem pelo outro adulto', async () => {
  await recusado(() => doTomas.collection('precos').create({ casa: casa.id, ...PRECO }));
  await recusado(() => daRita.collection('precos').create({ casa: casa.id, ...PRECO, rotulo: 'Banana', quantidade: 1.2 }));
  const n = (await admin.collection('precos').getFullList({ filter: `casa = "${casa.id}" && artigo = "bananas"` })).length;
  igual(n, 1, 'quantas linhas das bananas');
});

await prova('…e o controlo: outro valor, outra loja, outro dia, ou outra casa, entram', async () => {
  await doTomas.collection('precos').create({ casa: casa.id, ...PRECO, valor: 1.19 });
  await doTomas.collection('precos').create({ casa: casa.id, ...PRECO, loja: 'Intermarché Cantanhede' });
  await doTomas.collection('precos').create({ casa: casa.id, ...PRECO, dia: '2026-12-21' });
  const r = await daVizinha.collection('precos').create({ casa: outra.id, ...PRECO });
  igual(r.valor, 1.29);
});

console.log('\n── o que não é um preço não entra ──');

await prova('⚠ um dia fora de AAAA-MM-DD é recusado', async () => {
  for (const mau of ['20/12/2026', '2026-12-2', '2026-12-20T10:00', '20261220', 'ontem', '']) {
    await recusado(() => daRita.collection('precos').create({ casa: casa.id, ...PRECO, valor: 2.5, dia: mau }));
  }
});

await prova('⚠ um valor de zero, negativo, ou em falta é recusado', async () => {
  for (const mau of [0, -1.29, 0.001]) {
    await recusado(() => daRita.collection('precos').create({ casa: casa.id, ...PRECO, valor: mau }));
  }
  const semValor = { ...PRECO };
  delete semValor.valor;
  await recusado(() => daRita.collection('precos').create({ casa: casa.id, ...semValor, dia: '2026-12-18' }));
});

await prova('⚠ sem artigo, sem loja, ou com uma origem que não existe, é recusado', async () => {
  await recusado(() => daRita.collection('precos').create({ casa: casa.id, ...PRECO, valor: 3, artigo: '' }));
  await recusado(() => daRita.collection('precos').create({ casa: casa.id, ...PRECO, valor: 3, loja: '' }));
  await recusado(() => daRita.collection('precos').create({ casa: casa.id, ...PRECO, valor: 3, origem: 'adivinhado' }));
  await recusado(() => daRita.collection('precos').create({ casa: casa.id, ...PRECO, valor: 3, quantidade: -1 }));
  await recusado(() => daRita.collection('precos').create({ casa: casa.id, ...PRECO, valor: 3, unidade: 'quilogramas' }));
});

console.log('\n── um preço não se reescreve (INVARIANTE #2) ──');

await prova('⚠ ninguém altera um preço — nem a Rita, que o escreveu, nem o Tomás', async () => {
  await recusado(() => daRita.collection('precos').update(banana.id, { valor: 0.99 }));
  await recusado(() => doTomas.collection('precos').update(banana.id, { valor: 0.99 }));
  await recusado(() => daRita.collection('precos').update(banana.id, { rotulo: 'Banana da Madeira' }));
  const l = await admin.collection('precos').getOne(banana.id);
  igual(l.valor, 1.29, 'o valor mudou');
  igual(l.rotulo, 'Bananas', 'o rótulo mudou');
});

// ═════════════════════════════════════════════════════════════════════════════
console.log('\n── a criança não vê nada disto ──');

await prova('⚠ o Léo não lista os produtos nem os preços da casa — a lista vem vazia', async () => {
  igual((await doLeo.collection('produtos').getFullList()).length, 0, 'produtos que o Léo lê');
  igual((await doLeo.collection('precos').getFullList()).length, 0, 'preços que o Léo lê');
});

await prova('⚠ nem abre um produto ou um preço pelo id', async () => {
  await recusado(() => doLeo.collection('produtos').getOne(leite.id));
  await recusado(() => doLeo.collection('precos').getOne(banana.id));
});

await prova('⚠ nem cria um produto ou um preço', async () => {
  await recusado(() => doLeo.collection('produtos').create({ casa: casa.id, nome: 'Gomas' }));
  await recusado(() => doLeo.collection('precos').create({ casa: casa.id, ...PRECO, valor: 0.5 }));
});

await prova('⚠ nem altera um produto ou um preço', async () => {
  await recusado(() => doLeo.collection('produtos').update(leite.id, { corredor: 'Doces' }));
  await recusado(() => doLeo.collection('precos').update(banana.id, { valor: 0.01 }));
  igual((await admin.collection('produtos').getOne(leite.id)).corredor, 'Frio');
  igual((await admin.collection('precos').getOne(banana.id)).valor, 1.29);
});

await prova('⚠ nem apaga um produto ou um preço', async () => {
  await recusado(() => doLeo.collection('produtos').delete(leite.id));
  await recusado(() => doLeo.collection('precos').delete(banana.id));
  igual((await admin.collection('produtos').getOne(leite.id)).id, leite.id);
  igual((await admin.collection('precos').getOne(banana.id)).id, banana.id);
});

// ═════════════════════════════════════════════════════════════════════════════
console.log('\n── a vizinha não toca no que é desta casa ──');

await prova('⚠ uma adulta de outra casa não lê os produtos nem os preços desta', async () => {
  igual((await daVizinha.collection('produtos').getFullList()).filter(l => l.casa === casa.id).length, 0, 'produtos');
  igual((await daVizinha.collection('precos').getFullList()).filter(l => l.casa === casa.id).length, 0, 'preços');
  await recusado(() => daVizinha.collection('produtos').getOne(leite.id));
  await recusado(() => daVizinha.collection('precos').getOne(banana.id));
});

await prova('⚠ nem cria um produto ou um preço nesta casa', async () => {
  await recusado(() => daVizinha.collection('produtos').create({ casa: casa.id, nome: 'Pão', por: nela.id }));
  await recusado(() => daVizinha.collection('precos').create({ casa: casa.id, ...PRECO, valor: 0.5, por: nela.id }));
});

await prova('⚠ nem altera nem apaga um produto ou um preço desta casa', async () => {
  await recusado(() => daVizinha.collection('produtos').update(leite.id, { nome: 'Leite da vizinha' }));
  await recusado(() => daVizinha.collection('produtos').delete(leite.id));
  await recusado(() => daVizinha.collection('precos').update(banana.id, { valor: 9.99 }));
  await recusado(() => daVizinha.collection('precos').delete(banana.id));
  igual((await admin.collection('produtos').getOne(leite.id)).nome, 'Leite meio-gordo');
  igual((await admin.collection('precos').getOne(banana.id)).valor, 1.29);
});

await prova('⚠ um `por` de outra casa é recusado na criação — nos dois sentidos, nas duas coleções', async () => {
  await recusado(() => daVizinha.collection('produtos').create({ casa: outra.id, nome: 'Manteiga', por: rita.id }));
  await recusado(() => daRita.collection('produtos').create({ casa: casa.id, nome: 'Manteiga', por: nela.id }));
  await recusado(() => daVizinha.collection('precos').create({ casa: outra.id, ...PRECO, valor: 4.4, por: rita.id }));
  await recusado(() => daRita.collection('precos').create({ casa: casa.id, ...PRECO, valor: 4.4, por: nela.id }));
});

// ═════════════════════════════════════════════════════════════════════════════
console.log('\n── ao alterar, o produto não sai da casa ──');

await prova('⚠ o corpo não muda a casa — nem para a casa da vizinha', async () => {
  await recusado(() => daRita.collection('produtos').update(leite.id, { casa: outra.id }));
  // Nem a repetir a própria: a casa simplesmente não vem no corpo.
  await recusado(() => daRita.collection('produtos').update(leite.id, { casa: casa.id, corredor: 'Mercearia' }));
  const l = await admin.collection('produtos').getOne(leite.id);
  igual(l.casa, casa.id, 'a casa mudou');
  igual(l.corredor, 'Frio', 'a alteração recusada passou em parte');
});

await prova('⚠ e não lhe põe um `por` de outra casa', async () => {
  await recusado(() => daRita.collection('produtos').update(leite.id, { por: nela.id }));
  igual((await admin.collection('produtos').getOne(leite.id)).por, tomas.id);
});

await prova('…e o controlo: o `por` de alguém da casa, ou nenhum, entra', async () => {
  await daRita.collection('produtos').update(leite.id, { por: rita.id });
  igual((await admin.collection('produtos').getOne(leite.id)).por, rita.id);
  await daRita.collection('produtos').update(leite.id, { por: '' });
  igual((await admin.collection('produtos').getOne(leite.id)).por, '');
});

// ═════════════════════════════════════════════════════════════════════════════
console.log('\n── apagar ──');

await prova('o Tomás apaga um preço lançado por engano, e ele sai', async () => {
  const r = await admin.collection('precos').getFirstListItem(`casa = "${casa.id}" && artigo = "arroz carolino"`);
  await doTomas.collection('precos').delete(r.id);
  await recusado(() => admin.collection('precos').getOne(r.id));
});

await prova('apagado o preço, a mesma observação volta a poder escrever-se', async () => {
  const r = await doTomas.collection('precos').create({
    casa: casa.id, artigo: 'arroz carolino', loja: 'Lidl Cantanhede', valor: 1.15, dia: '2026-12-19', origem: 'compras' });
  igual(r.valor, 1.15);
});

await prova('a Rita apaga um produto, e o nome volta a poder escrever-se', async () => {
  await daRita.collection('produtos').delete(saco.id);
  await recusado(() => admin.collection('produtos').getOne(saco.id));
  const r = await doTomas.collection('produtos').create({ casa: casa.id, nome: 'Saco reutilizável', ignorar: true });
  igual(r.ignorar, true);
});

// ── A lista que sugere (22/12/2026): o ritmo e o «Ainda há» ──────────────────
await prova('o Tomás põe o leite a «semanal» com um «Ainda há» de hoje, e LÊ-SE DE VOLTA', async () => {
  await doTomas.collection('produtos').update(leite.id, { ritmo: 'semanal', ainda_ha_em: '2026-12-22' });
  const l = await admin.collection('produtos').getOne(leite.id);
  igual(l.ritmo, 'semanal');
  igual(l.ainda_ha_em, '2026-12-22');
});

await prova('⚠ um ritmo que não existe, ou um «Ainda há» que não é uma data, é recusado', async () => {
  await recusado(() => doTomas.collection('produtos').update(leite.id, { ritmo: 'diario' }));
  await recusado(() => doTomas.collection('produtos').update(leite.id, { ainda_ha_em: '22/12/2026' }));
});

// ── Arrumar os artigos da casa (22/12/2026): o dia em que se tirou ───────────
await prova('a Rita tira o leite dos artigos da casa, e o dia LÊ-SE DE VOLTA', async () => {
  await daRita.collection('produtos').update(leite.id, { fora_em: '2026-12-22' });
  igual((await admin.collection('produtos').getOne(leite.id)).fora_em, '2026-12-22');
  await daRita.collection('produtos').update(leite.id, { fora_em: '' });
  igual((await admin.collection('produtos').getOne(leite.id)).fora_em, '');
});

await prova('⚠ um «tirado em» que não é uma data é recusado, e a criança não o escreve', async () => {
  await recusado(() => doTomas.collection('produtos').update(leite.id, { fora_em: '22/12/2026' }));
  await recusado(() => doLeo.collection('produtos').update(leite.id, { fora_em: '2026-12-22' }));
  igual((await admin.collection('produtos').getOne(leite.id)).fora_em, '');
});

await prova('⚠ a criança não muda o ritmo de um produto — nem o vê', async () => {
  await recusado(() => doLeo.collection('produtos').update(leite.id, { ritmo: 'mensal' }));
  igual((await admin.collection('produtos').getOne(leite.id)).ritmo, 'semanal');
});

resumo();
