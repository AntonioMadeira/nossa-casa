/// <reference path="../pb_data/types.d.ts" />
// Os aniversários e os contactos da casa, e o contacto de um equipamento
// (21/12/2026).
//
// `aniversarios` — o dia e o mês de cada um, o ano se se souber, quem avisar
// (`avisar`, várias pessoas) e com quantos dias de antecedência (`dias_antes`).
// `visibilidade`: `casa` (toda a gente) ou `adultos` (a criança não recebe a
// linha — INVARIANTE #3). Só os adultos escrevem. `avisar` — todas as pessoas
// da lista são desta casa; `por` é quem escreve.
//
// `contactos` — o nome, o papel, o telefone, o e-mail e o grupo. ⚠ Só os
// ADULTOS, em todas as operações: a criança não lê nem uma linha.
//
// `equipamentos.contacto` — o contacto de quem assiste o aparelho, ancorado à
// casa: ao criar pelo campo, ao alterar pelo CORPO (numa `updateRule` os campos
// simples são os da linha guardada).
//
// É o mesmo que o `criar-colecoes.mjs` (base nova) e o `acrescentar-campos.mjs`
// (casa a andar) declaram — os três sítios dizem o mesmo, letra a letra. Uma
// migração não importa nada, por isso o texto vai aqui por extenso.
//
// Idempotente: cada coleção só se cria se ainda não existir, o campo só se
// acrescenta se faltar, e as regras dos equipamentos escrevem-se sempre (são o
// mesmo texto dos outros dois sítios).
const DA_CASA = 'casa = @request.auth.casa';
const ADULTO = '@request.auth.papel != "crianca"';

migrate((app) => {
  const existe = (nome) => {
    try { return !!app.findCollectionByNameOrId(nome); } catch (e) { return false; }
  };

  const casas = app.findCollectionByNameOrId('casas');
  const membros = app.findCollectionByNameOrId('membros');

  if (!existe('aniversarios')) {
    app.save(new Collection({
      type: 'base',
      name: 'aniversarios',
      fields: [
        { name: 'casa', type: 'relation', collectionId: casas.id, maxSelect: 1, required: true, cascadeDelete: true },
        { name: 'nome', type: 'text', required: true, max: 80 },
        { name: 'dia', type: 'number', required: true, min: 1, max: 31, onlyInt: true },
        { name: 'mes', type: 'number', required: true, min: 1, max: 12, onlyInt: true },
        { name: 'ano', type: 'number', min: 1900, max: 2100, onlyInt: true },
        { name: 'avisar', type: 'relation', collectionId: membros.id, maxSelect: 20, cascadeDelete: false },
        { name: 'dias_antes', type: 'number', min: 0, max: 30, onlyInt: true },
        { name: 'visibilidade', type: 'select', values: ['casa', 'adultos'], maxSelect: 1, required: true },
        { name: 'por', type: 'relation', collectionId: membros.id, maxSelect: 1, cascadeDelete: false },
      ],
      // A criança lê os de `visibilidade = "casa"` e mais nenhum.
      listRule: `${DA_CASA} && (visibilidade = "casa" || ${ADULTO})`,
      viewRule: `${DA_CASA} && (visibilidade = "casa" || ${ADULTO})`,
      // ⚠ Numa relação múltipla o `=` exige-o de CADA pessoa da lista.
      createRule: `${DA_CASA} && ${ADULTO} && por = @request.auth.id`
        + ' && (avisar:length = 0 || avisar.casa = @request.auth.casa)',
      updateRule: `${DA_CASA} && ${ADULTO}`
        + ' && (@request.body.por:isset = false || @request.body.por = @request.auth.id)'
        + ' && (@request.body.avisar:isset = false || @request.body.avisar:length = 0 || @request.body.avisar.casa = @request.auth.casa)'
        + ' && @request.body.casa:isset = false',
      deleteRule: `${DA_CASA} && ${ADULTO}`,
    }));
  }

  if (!existe('contactos')) {
    app.save(new Collection({
      type: 'base',
      name: 'contactos',
      fields: [
        { name: 'casa', type: 'relation', collectionId: casas.id, maxSelect: 1, required: true, cascadeDelete: true },
        { name: 'nome', type: 'text', required: true, max: 80 },
        { name: 'papel', type: 'text', max: 80 },
        { name: 'telefone', type: 'text', max: 30 },
        { name: 'email', type: 'text', max: 120 },
        { name: 'grupo', type: 'select', values: ['Saúde', 'Escola', 'Casa', 'Família', 'Outros'], maxSelect: 1 },
        { name: 'por', type: 'relation', collectionId: membros.id, maxSelect: 1, cascadeDelete: false },
      ],
      listRule: `${DA_CASA} && ${ADULTO}`,
      viewRule: `${DA_CASA} && ${ADULTO}`,
      createRule: `${DA_CASA} && ${ADULTO} && (por = "" || por.casa = @request.auth.casa)`,
      updateRule: `${DA_CASA} && ${ADULTO}`
        + ' && (@request.body.por:isset = false || @request.body.por = "" || @request.body.por.casa = @request.auth.casa)'
        + ' && @request.body.casa:isset = false',
      deleteRule: `${DA_CASA} && ${ADULTO}`,
    }));
  }

  // ⚠ O campo ANTES das regras: uma regra que nomeie um campo que a coleção
  // ainda não tem é recusada («unknown field»).
  const equipamentos = app.findCollectionByNameOrId('equipamentos');
  const contactos = app.findCollectionByNameOrId('contactos');
  if (!equipamentos.fields.getByName('contacto')) {
    equipamentos.fields.add(new RelationField({ name: 'contacto', collectionId: contactos.id, maxSelect: 1, cascadeDelete: false }));
    app.save(equipamentos);
  }
  equipamentos.createRule = `${DA_CASA} && ${ADULTO} && (contacto = "" || contacto.casa = @request.auth.casa)`;
  equipamentos.updateRule = `${DA_CASA} && ${ADULTO}`
    + ' && (@request.body.contacto:isset = false || @request.body.contacto = "" || @request.body.contacto.casa = @request.auth.casa)';
  app.save(equipamentos);
}, (app) => {
  // A volta não apaga as coleções nem o campo: levava os aniversários e os
  // contactos que a casa juntou. Isso decide-se à mão, com as linhas à frente.
});
