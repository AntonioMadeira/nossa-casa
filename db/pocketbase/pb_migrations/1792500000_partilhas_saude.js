/// <reference path="../pb_data/types.d.ts" />
// A ficha de saúde PARTILHADA pelo próprio adulto (30/11/2026).
//
// «A ficha médica pode ser partilhada pelo próprio para outro(s) adulto(s)
// pertencentes à casa, com um switch.» Cria a coleção `partilhas_saude` e soma
// a partilha à LEITURA das sete coleções de saúde. A escrita não muda: quem
// recebe a ficha só a lê.
//
// É o mesmo que o `criar-colecoes.mjs` (base nova) e o `acrescentar-campos.mjs`
// (casa a andar) declaram — os três sítios dizem o mesmo, letra a letra. Uma
// migração não importa nada, por isso o texto vai aqui por extenso.
const PARTILHADA = (m) =>
  `(@collection.partilhas_saude.dono ?= ${m} && @collection.partilhas_saude.com ?= @request.auth.id)`;
const DA_CASA = 'casa = @request.auth.casa';
const ADULTO = '@request.auth.papel != "crianca"';

const SAUDE_LER =
  `${DA_CASA} && ${ADULTO} && (membro = @request.auth.id || membro.papel = "crianca" || ${PARTILHADA('membro')})`;
const EPISODIO_LER =
  `episodio.casa = @request.auth.casa && ${ADULTO}`
  + ` && (episodio.membro = @request.auth.id || episodio.membro.papel = "crianca"`
  + ` || ${PARTILHADA('episodio.membro')})`;
const RECEITA_LER =
  `receita.episodio.casa = @request.auth.casa && ${ADULTO}`
  + ` && (receita.episodio.membro = @request.auth.id || receita.episodio.membro.papel = "crianca"`
  + ` || ${PARTILHADA('receita.episodio.membro')})`;

// O que estava antes — para a volta.
const SAUDE_ANTES = `${DA_CASA} && ${ADULTO} && (membro = @request.auth.id || membro.papel = "crianca")`;
const EPISODIO_ANTES = `episodio.casa = @request.auth.casa && ${ADULTO}`
  + ` && (episodio.membro = @request.auth.id || episodio.membro.papel = "crianca")`;
const RECEITA_ANTES = `receita.episodio.casa = @request.auth.casa && ${ADULTO}`
  + ` && (receita.episodio.membro = @request.auth.id || receita.episodio.membro.papel = "crianca")`;

const LEITURAS = (saude, episodio, receita) => [
  ['episodios_saude', saude], ['alergias_saude', saude],
  ['anexos', episodio], ['notas_saude', episodio], ['receitas_saude', episodio], ['decisoes_saude', episodio],
  ['tomas_saude', receita],
];

migrate((app) => {
  let col = null;
  try { col = app.findCollectionByNameOrId('partilhas_saude'); } catch (e) { col = null; }
  if (!col) {
    const casas = app.findCollectionByNameOrId('casas');
    const membros = app.findCollectionByNameOrId('membros');
    col = new Collection({
      type: 'base',
      name: 'partilhas_saude',
      fields: [
        { name: 'casa', type: 'relation', collectionId: casas.id, maxSelect: 1, required: true, cascadeDelete: true },
        { name: 'dono', type: 'relation', collectionId: membros.id, maxSelect: 1, required: true, cascadeDelete: true },
        { name: 'com', type: 'relation', collectionId: membros.id, maxSelect: 1, required: true, cascadeDelete: true },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_partilha_saude ON partilhas_saude (dono, com)'],
      listRule: `${DA_CASA} && ${ADULTO} && (dono = @request.auth.id || com = @request.auth.id)`,
      viewRule: `${DA_CASA} && ${ADULTO} && (dono = @request.auth.id || com = @request.auth.id)`,
      createRule: `${DA_CASA} && ${ADULTO} && dono = @request.auth.id`
        + ` && com.casa = @request.auth.casa && com.papel != "crianca" && com != @request.auth.id`,
      updateRule: null,
      deleteRule: `${DA_CASA} && dono = @request.auth.id`,
    });
    app.save(col);
  }
  for (const [nome, regra] of LEITURAS(SAUDE_LER, EPISODIO_LER, RECEITA_LER)) {
    const c = app.findCollectionByNameOrId(nome);
    c.listRule = regra;
    c.viewRule = regra;
    app.save(c);
  }
}, (app) => {
  for (const [nome, regra] of LEITURAS(SAUDE_ANTES, EPISODIO_ANTES, RECEITA_ANTES)) {
    const c = app.findCollectionByNameOrId(nome);
    c.listRule = regra;
    c.viewRule = regra;
    app.save(c);
  }
  try { app.delete(app.findCollectionByNameOrId('partilhas_saude')); } catch (e) { /* já não existe */ }
});
