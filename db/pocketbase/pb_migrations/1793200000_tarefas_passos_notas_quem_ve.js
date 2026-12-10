/// <reference path="../pb_data/types.d.ts" />
// Os passos, as notas e o «escolher» quem vê nas tarefas (10/12/2026).
//
// Opção A de `design/tarefas-subtarefas-notas-partilha.dc.html`. As tarefas
// ganham `passos` (a lista de subtarefas), `notas` (texto livre) e `ve` (as
// pessoas que veem uma tarefa «escolher»); a escolha `visibilidade` ganha
// «escolher»; e as regras de `tarefas` e `tarefas_feitas` deixam de devolver
// uma tarefa «escolher» — e o registo dela — a quem não está na lista, não a
// criou e não a tem atribuída (INVARIANTE #3).
//
// O texto das regras é o do `criar-colecoes.mjs` e do `acrescentar-campos.mjs`.
const REGRAS = {
  "tarefas": {
    "listRule": "casa = @request.auth.casa && (visibilidade != \"so-eu\" || autor = @request.auth.id) && (visibilidade != \"escolher\" || autor = @request.auth.id || atribuido_a = @request.auth.id || ve.id ?= @request.auth.id)",
    "viewRule": "casa = @request.auth.casa && (visibilidade != \"so-eu\" || autor = @request.auth.id) && (visibilidade != \"escolher\" || autor = @request.auth.id || atribuido_a = @request.auth.id || ve.id ?= @request.auth.id)",
    "createRule": "casa = @request.auth.casa && @request.auth.papel != \"crianca\" && (atribuido_a = \"\" || atribuido_a.casa = @request.auth.casa) && (autor = \"\" || autor = @request.auth.id) && (visibilidade != \"so-eu\" || (autor = @request.auth.id && (atribuido_a = \"\" || atribuido_a = @request.auth.id) && pontos = 0)) && (visibilidade != \"escolher\" || autor = @request.auth.id) && (ve:length = 0 || ve.casa = @request.auth.casa)",
    "updateRule": "casa = @request.auth.casa && @request.auth.papel != \"crianca\" && (atribuido_a = \"\" || atribuido_a.casa = @request.auth.casa) && (visibilidade != \"so-eu\" || autor = @request.auth.id) && (visibilidade != \"escolher\" || autor = @request.auth.id || atribuido_a = @request.auth.id || ve.id ?= @request.auth.id) && (@request.body.ve:isset = false || @request.body.ve:length = 0 || @request.body.ve.casa = @request.auth.casa) && (@request.body.autor:isset = false || @request.body.autor = autor || (autor = \"\" && @request.body.autor = @request.auth.id)) && (@request.body.visibilidade:isset = false || (@request.body.visibilidade = \"familia\" && visibilidade != \"escolher\") || autor = @request.auth.id || (autor = \"\" && @request.body.autor = @request.auth.id)) && (@request.body.ve:isset = false || autor = @request.auth.id || (autor = \"\" && @request.body.autor = @request.auth.id))",
    "deleteRule": "casa = @request.auth.casa && @request.auth.papel != \"crianca\" && (visibilidade != \"so-eu\" || autor = @request.auth.id) && (visibilidade != \"escolher\" || autor = @request.auth.id || atribuido_a = @request.auth.id || ve.id ?= @request.auth.id)"
  },
  "tarefas_feitas": {
    "listRule": "casa = @request.auth.casa && (tarefa.visibilidade != \"so-eu\" || tarefa.autor = @request.auth.id) && (tarefa.visibilidade != \"escolher\" || tarefa.autor = @request.auth.id || tarefa.atribuido_a = @request.auth.id || tarefa.ve.id ?= @request.auth.id)",
    "viewRule": "casa = @request.auth.casa && (tarefa.visibilidade != \"so-eu\" || tarefa.autor = @request.auth.id) && (tarefa.visibilidade != \"escolher\" || tarefa.autor = @request.auth.id || tarefa.atribuido_a = @request.auth.id || tarefa.ve.id ?= @request.auth.id)",
    "createRule": "casa = @request.auth.casa && tarefa.casa = @request.auth.casa && marcada_por = @request.auth.id && (confirmada_por = \"\" || confirmada_por.casa = @request.auth.casa) && (tarefa.atribuido_a = @request.auth.id || @request.auth.papel != \"crianca\") && (tarefa.visibilidade != \"so-eu\" || tarefa.autor = @request.auth.id) && (tarefa.visibilidade != \"escolher\" || tarefa.autor = @request.auth.id || tarefa.atribuido_a = @request.auth.id || tarefa.ve.id ?= @request.auth.id)",
    "updateRule": "casa = @request.auth.casa && tarefa.casa = @request.auth.casa && @request.auth.papel != \"crianca\" && marcada_por.casa = @request.auth.casa && (confirmada_por = \"\" || confirmada_por.casa = @request.auth.casa) && (tarefa.visibilidade != \"so-eu\" || tarefa.autor = @request.auth.id) && (tarefa.visibilidade != \"escolher\" || tarefa.autor = @request.auth.id || tarefa.atribuido_a = @request.auth.id || tarefa.ve.id ?= @request.auth.id)",
    "deleteRule": "casa = @request.auth.casa && tarefa.casa = @request.auth.casa && (@request.auth.papel != \"crianca\" || (marcada_por = @request.auth.id && confirmada_em = \"\")) && (tarefa.visibilidade != \"so-eu\" || tarefa.autor = @request.auth.id) && (tarefa.visibilidade != \"escolher\" || tarefa.autor = @request.auth.id || tarefa.atribuido_a = @request.auth.id || tarefa.ve.id ?= @request.auth.id)"
  }
};

migrate((app) => {
  const membros = app.findCollectionByNameOrId('membros');
  const tarefas = app.findCollectionByNameOrId('tarefas');
  const vis = tarefas.fields.getByName('visibilidade');
  if (vis && vis.values.indexOf('escolher') < 0) vis.values = [...vis.values, 'escolher'];
  if (!tarefas.fields.getByName('ve')) {
    tarefas.fields.add(new RelationField({ name: 've', collectionId: membros.id, maxSelect: 20, cascadeDelete: false }));
  }
  if (!tarefas.fields.getByName('passos')) tarefas.fields.add(new JSONField({ name: 'passos', maxSize: 20000 }));
  if (!tarefas.fields.getByName('notas')) tarefas.fields.add(new TextField({ name: 'notas', max: 5000 }));
  app.save(tarefas);

  for (const nome of Object.keys(REGRAS)) {
    const c = app.findCollectionByNameOrId(nome);
    const r = REGRAS[nome];
    c.listRule = r.listRule; c.viewRule = r.viewRule;
    c.createRule = r.createRule; c.updateRule = r.updateRule; c.deleteRule = r.deleteRule;
    app.save(c);
  }
}, (app) => {
  // Sem volta automática: desfazer isto mostrava a toda a casa as tarefas que
  // cada um partilhou só com algumas pessoas. Decide-se à mão.
});
