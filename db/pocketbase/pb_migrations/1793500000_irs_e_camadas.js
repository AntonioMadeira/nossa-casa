/// <reference path="../pb_data/types.d.ts" />
// A fatura pelo código QR, o dossier do IRS e as camadas da agenda (21/12/2026).
//
// As `despesas` ganham o que o código QR de uma fatura traz — os dois NIF, o
// ATCUD, o IVA, a data da própria fatura — e a dedução do IRS onde ela conta: a categoria e a pessoa. A
// `createRule` ganha a âncora da pessoa (`pessoa_irs.casa`), senão uma adulta
// de outra casa punha uma fatura dela no IRS de alguém desta.
//
// Nascem duas coleções: `nifs_membros` (o NIF de cada um; dado pessoal, a
// criança não lê nada) e `irs_confirmadas` (a fatura marcada à mão como
// confirmada no e-Fatura; uma por despesa). E as `preferencias` ganham
// `agenda_camadas` — feriados nacionais, o municipal, o calendário escolar.
//
// É o mesmo que o `criar-colecoes.mjs` (base nova) e o `acrescentar-campos.mjs`
// (casa a andar) declaram — os três sítios dizem o mesmo, letra a letra. Uma
// migração não importa nada, por isso o texto vai aqui por extenso.
const DA_CASA = 'casa = @request.auth.casa';
const ADULTO = '@request.auth.papel != "crianca"';

const DESPESA_CRIAR = `${DA_CASA} && ${ADULTO} && pagador.papel != "crianca"`
  + ' && envelope.casa = @request.auth.casa && pagador.casa = @request.auth.casa'
  + ' && (conta_fixa = "" || conta_fixa.casa = @request.auth.casa)'
  + ' && (pessoa_irs = "" || pessoa_irs.casa = @request.auth.casa)';
// O que estava antes — para a volta.
const DESPESA_CRIAR_ANTES = `${DA_CASA} && ${ADULTO} && pagador.papel != "crianca"`
  + ' && envelope.casa = @request.auth.casa && pagador.casa = @request.auth.casa'
  + ' && (conta_fixa = "" || conta_fixa.casa = @request.auth.casa)';

const NIF_REGRA = `${DA_CASA} && ${ADULTO} && membro.casa = @request.auth.casa`;

migrate((app) => {
  const casas = app.findCollectionByNameOrId('casas');
  const membros = app.findCollectionByNameOrId('membros');

  const despesas = app.findCollectionByNameOrId('despesas');
  if (!despesas.fields.getByName('nif_emitente')) despesas.fields.add(new TextField({ name: 'nif_emitente', max: 9 }));
  if (!despesas.fields.getByName('nif_adquirente')) despesas.fields.add(new TextField({ name: 'nif_adquirente', max: 9 }));
  if (!despesas.fields.getByName('atcud')) despesas.fields.add(new TextField({ name: 'atcud', max: 70 }));
  if (!despesas.fields.getByName('iva')) despesas.fields.add(new NumberField({ name: 'iva' }));
  if (!despesas.fields.getByName('data_fatura')) despesas.fields.add(new DateField({ name: 'data_fatura' }));
  if (!despesas.fields.getByName('categoria_irs')) {
    despesas.fields.add(new SelectField({
      name: 'categoria_irs', maxSelect: 1,
      values: ['gerais', 'saude', 'educacao', 'habitacao', 'lares', 'iva_faturas', 'nenhuma'],
    }));
  }
  if (!despesas.fields.getByName('pessoa_irs')) {
    despesas.fields.add(new RelationField({ name: 'pessoa_irs', collectionId: membros.id, maxSelect: 1, cascadeDelete: false }));
  }
  // ⚠ A regra só DEPOIS do campo, e na mesma gravação: uma regra que fale de um
  // campo que ainda não existe é recusada.
  despesas.createRule = DESPESA_CRIAR;
  app.save(despesas);

  const pref = app.findCollectionByNameOrId('preferencias');
  if (!pref.fields.getByName('agenda_camadas')) {
    pref.fields.add(new JSONField({ name: 'agenda_camadas', maxSize: 500 }));
    app.save(pref);
  }

  let nifs = null;
  try { nifs = app.findCollectionByNameOrId('nifs_membros'); } catch (e) { nifs = null; }
  if (!nifs) {
    app.save(new Collection({
      type: 'base',
      name: 'nifs_membros',
      fields: [
        { name: 'casa', type: 'relation', collectionId: casas.id, maxSelect: 1, required: true, cascadeDelete: true },
        { name: 'membro', type: 'relation', collectionId: membros.id, maxSelect: 1, required: true, cascadeDelete: true },
        { name: 'nif', type: 'text', required: true, pattern: '^[0-9]{9}$' },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_nif_por_membro ON nifs_membros (membro)'],
      listRule: NIF_REGRA,
      viewRule: NIF_REGRA,
      createRule: NIF_REGRA,
      updateRule: `${NIF_REGRA} && @request.body.casa:isset = false && @request.body.membro:isset = false`,
      deleteRule: NIF_REGRA,
    }));
  }

  let conf = null;
  try { conf = app.findCollectionByNameOrId('irs_confirmadas'); } catch (e) { conf = null; }
  if (!conf) {
    app.save(new Collection({
      type: 'base',
      name: 'irs_confirmadas',
      fields: [
        { name: 'casa', type: 'relation', collectionId: casas.id, maxSelect: 1, required: true, cascadeDelete: true },
        { name: 'despesa', type: 'relation', collectionId: despesas.id, maxSelect: 1, required: true, cascadeDelete: true },
        { name: 'por', type: 'relation', collectionId: membros.id, maxSelect: 1, required: true, cascadeDelete: false },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_irs_por_despesa ON irs_confirmadas (despesa)'],
      listRule: `${DA_CASA} && ${ADULTO}`,
      viewRule: `${DA_CASA} && ${ADULTO}`,
      createRule: `${DA_CASA} && ${ADULTO} && despesa.casa = @request.auth.casa && por = @request.auth.id`,
      updateRule: null,
      deleteRule: `${DA_CASA} && ${ADULTO} && despesa.casa = @request.auth.casa`,
    }));
  }
}, (app) => {
  // A volta repõe só a REGRA. Os campos e as coleções ficam: tirá-los apagava
  // os NIF, as confirmações e o que as faturas já guardaram — isso decide-se à
  // mão, com as linhas à frente.
  const despesas = app.findCollectionByNameOrId('despesas');
  despesas.createRule = DESPESA_CRIAR_ANTES;
  app.save(despesas);
});
