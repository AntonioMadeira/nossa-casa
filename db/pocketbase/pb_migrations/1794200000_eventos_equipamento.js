/// <reference path="../pb_data/types.d.ts" />
// A manutenção de um equipamento na Agenda (23/12/2026).
//
// «Agendar manutenção» passa a criar um EVENTO ligado ao equipamento
// (`eventos.equipamento`), e não só uma data «a fazer até» na ficha: é assim
// que a manutenção entra na Agenda e, como tudo o que se agenda, na Google
// Calendar. A ficha do equipamento lê a manutenção do evento — uma fonte só.
//
// `cascadeDelete`: a manutenção sai com o equipamento («sai da lista, e com ele
// a garantia e a manutenção que lhe estão marcadas»).
//
// A âncora à casa: ao criar pelo campo, ao alterar pelo CORPO (numa
// `updateRule` os campos simples são os da linha guardada). O resto das duas
// regras é o que já lá estava.
//
// É o mesmo que o `criar-colecoes.mjs` (base nova) e o `acrescentar-campos.mjs`
// (casa a andar) declaram. Idempotente: o campo só se acrescenta se faltar, e
// as regras escrevem-se sempre (são o mesmo texto dos outros dois sítios).
const DA_CASA = 'casa = @request.auth.casa';
const ADULTO = '@request.auth.papel != "crianca"';

migrate((app) => {
  const eventos = app.findCollectionByNameOrId('eventos');
  const equipamentos = app.findCollectionByNameOrId('equipamentos');
  if (!eventos.fields.getByName('equipamento')) {
    eventos.fields.add(new RelationField({
      name: 'equipamento', collectionId: equipamentos.id, maxSelect: 1, cascadeDelete: true,
    }));
  }
  eventos.createRule = `${DA_CASA} && ${ADULTO} && autor = @request.auth.id`
    + ' && (responsavel = "" || responsavel.casa = @request.auth.casa)'
    + ' && (episodio = "" || episodio.casa = @request.auth.casa)'
    + ' && (equipamento = "" || equipamento.casa = @request.auth.casa)';
  eventos.updateRule = `${DA_CASA} && autor = @request.auth.id`
    + ' && (responsavel = "" || responsavel.casa = @request.auth.casa)'
    + ' && (episodio = "" || episodio.casa = @request.auth.casa)'
    + ' && (@request.body.equipamento:isset = false || @request.body.equipamento = "" || @request.body.equipamento.casa = @request.auth.casa)';
  app.save(eventos);
}, (app) => {
  // A volta não tira o campo: tirá-lo desligava as manutenções dos equipamentos.
});
