/// <reference path="../pb_data/types.d.ts" />
// O calendário escolar de cada ano letivo (21/12/2026).
//
// Estava fixo no código da app (`src/calendario-da-casa.js`) e tinha de ser
// reescrito todos os anos, quando sai o despacho. Passa a ser escrito pelos
// adultos da casa: um registo por ano letivo e por casa (índice único), com o
// início, as três interrupções, o fim das aulas de cada criança e os outros
// dias sem aulas. As crianças leem — veem as férias na Agenda.
//
// É o mesmo que o `criar-colecoes.mjs` (base nova) e o `acrescentar-campos.mjs`
// (casa a andar) declaram — os três sítios dizem o mesmo, letra a letra. Uma
// migração não importa nada, por isso o texto vai aqui por extenso.
//
// Idempotente: se a coleção já existir (criada por um dos outros dois), não
// faz nada.
const DA_CASA = 'casa = @request.auth.casa';
const ADULTO = '@request.auth.papel != "crianca"';
const UM_DIA = '^[0-9]{4}-[0-9]{2}-[0-9]{2}$';

migrate((app) => {
  let existe = null;
  try { existe = app.findCollectionByNameOrId('anos_letivos'); } catch (e) { existe = null; }
  if (existe) return;

  const casas = app.findCollectionByNameOrId('casas');
  const membros = app.findCollectionByNameOrId('membros');

  app.save(new Collection({
    type: 'base',
    name: 'anos_letivos',
    fields: [
      { name: 'casa', type: 'relation', collectionId: casas.id, maxSelect: 1, required: true, cascadeDelete: true },
      { name: 'ano', type: 'text', required: true, pattern: '^[0-9]{4}/[0-9]{2}$' },
      { name: 'inicio', type: 'text', max: 10, pattern: UM_DIA },
      { name: 'natal_de', type: 'text', max: 10, pattern: UM_DIA },
      { name: 'natal_ate', type: 'text', max: 10, pattern: UM_DIA },
      { name: 'carnaval_de', type: 'text', max: 10, pattern: UM_DIA },
      { name: 'carnaval_ate', type: 'text', max: 10, pattern: UM_DIA },
      { name: 'pascoa_de', type: 'text', max: 10, pattern: UM_DIA },
      { name: 'pascoa_ate', type: 'text', max: 10, pattern: UM_DIA },
      { name: 'fim_aulas', type: 'json', maxSize: 2000 },
      { name: 'outros', type: 'json', maxSize: 5000 },
      { name: 'por', type: 'relation', collectionId: membros.id, maxSelect: 1, cascadeDelete: false },
    ],
    indexes: ['CREATE UNIQUE INDEX idx_ano_letivo_por_casa ON anos_letivos (casa, ano)'],
    listRule: DA_CASA,
    viewRule: DA_CASA,
    createRule: `${DA_CASA} && ${ADULTO} && (por = "" || por.casa = @request.auth.casa)`,
    // ⚠ Numa `updateRule` os campos simples são os da linha GUARDADA: o `por`
    // que vem a caminho só se vê pelo `@request.body`. E o corpo não muda a casa.
    updateRule: `${DA_CASA} && ${ADULTO}`
      + ' && (@request.body.por:isset = false || @request.body.por = "" || @request.body.por.casa = @request.auth.casa)'
      + ' && @request.body.casa:isset = false',
    deleteRule: `${DA_CASA} && ${ADULTO}`,
  }));
}, (app) => {
  // A volta não apaga a coleção: levava os calendários que a casa escreveu.
  // Isso decide-se à mão, com as linhas à frente.
});
