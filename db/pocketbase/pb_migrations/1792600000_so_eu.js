/// <reference path="../pb_data/types.d.ts" />
// «Só eu» nas tarefas e nas compras (02/12/2026).
//
// «Tarefas/compras/eventos devem ter opção de só o próprio ver.» Os eventos já
// tinham. As tarefas ganham `autor` e `visibilidade`; a escolha dos artigos
// ganha «so-eu»; e as regras de `tarefas`, `tarefas_feitas` e `artigos` deixam
// de devolver uma linha «so-eu» a quem não a criou (INVARIANTE #3).
//
// O texto das regras é o do `criar-colecoes.mjs` e do `acrescentar-campos.mjs`.
const REGRAS = {
  "tarefas": {
    "listRule": "casa = @request.auth.casa && (visibilidade != \"so-eu\" || autor = @request.auth.id)",
    "viewRule": "casa = @request.auth.casa && (visibilidade != \"so-eu\" || autor = @request.auth.id)",
    "createRule": "casa = @request.auth.casa && @request.auth.papel != \"crianca\" && (atribuido_a = \"\" || atribuido_a.casa = @request.auth.casa) && (autor = \"\" || autor = @request.auth.id) && (visibilidade != \"so-eu\" || (autor = @request.auth.id && (atribuido_a = \"\" || atribuido_a = @request.auth.id) && pontos = 0))",
    "updateRule": "casa = @request.auth.casa && @request.auth.papel != \"crianca\" && (atribuido_a = \"\" || atribuido_a.casa = @request.auth.casa) && (visibilidade != \"so-eu\" || autor = @request.auth.id) && (@request.body.autor:isset = false || @request.body.autor = autor || (autor = \"\" && @request.body.autor = @request.auth.id)) && (@request.body.visibilidade:isset = false || @request.body.visibilidade != \"so-eu\" || autor = @request.auth.id || (autor = \"\" && @request.body.autor = @request.auth.id))",
    "deleteRule": "casa = @request.auth.casa && @request.auth.papel != \"crianca\" && (visibilidade != \"so-eu\" || autor = @request.auth.id)"
  },
  "tarefas_feitas": {
    "listRule": "casa = @request.auth.casa && (tarefa.visibilidade != \"so-eu\" || tarefa.autor = @request.auth.id)",
    "viewRule": "casa = @request.auth.casa && (tarefa.visibilidade != \"so-eu\" || tarefa.autor = @request.auth.id)",
    "createRule": "casa = @request.auth.casa && tarefa.casa = @request.auth.casa && marcada_por = @request.auth.id && (confirmada_por = \"\" || confirmada_por.casa = @request.auth.casa) && (tarefa.atribuido_a = @request.auth.id || @request.auth.papel != \"crianca\") && (tarefa.visibilidade != \"so-eu\" || tarefa.autor = @request.auth.id)",
    "updateRule": "casa = @request.auth.casa && tarefa.casa = @request.auth.casa && @request.auth.papel != \"crianca\" && marcada_por.casa = @request.auth.casa && (confirmada_por = \"\" || confirmada_por.casa = @request.auth.casa) && (tarefa.visibilidade != \"so-eu\" || tarefa.autor = @request.auth.id)",
    "deleteRule": "casa = @request.auth.casa && tarefa.casa = @request.auth.casa && (@request.auth.papel != \"crianca\" || (marcada_por = @request.auth.id && confirmada_em = \"\")) && (tarefa.visibilidade != \"so-eu\" || tarefa.autor = @request.auth.id)"
  },
  "artigos": {
    "listRule": "casa = @request.auth.casa && (visibilidade != \"adultos\" || @request.auth.papel != \"crianca\") && (visibilidade != \"so-eu\" || pedido_por = @request.auth.id)",
    "viewRule": "casa = @request.auth.casa && (visibilidade != \"adultos\" || @request.auth.papel != \"crianca\") && (visibilidade != \"so-eu\" || pedido_por = @request.auth.id)",
    "createRule": "casa = @request.auth.casa && (lista = \"\" || lista.casa = @request.auth.casa) && (pedido_por = \"\" || pedido_por.casa = @request.auth.casa) && (corredor = \"\" || corredor.casa = @request.auth.casa) && (visibilidade != \"so-eu\" || pedido_por = @request.auth.id)",
    "updateRule": "casa = @request.auth.casa && (lista = \"\" || lista.casa = @request.auth.casa) && (pedido_por = \"\" || pedido_por.casa = @request.auth.casa) && (corredor = \"\" || corredor.casa = @request.auth.casa) && (visibilidade != \"so-eu\" || pedido_por = @request.auth.id) && (@request.body.visibilidade:isset = false || @request.body.visibilidade != \"so-eu\" || pedido_por = @request.auth.id)",
    "deleteRule": "casa = @request.auth.casa && @request.auth.papel != \"crianca\" && (visibilidade != \"so-eu\" || pedido_por = @request.auth.id)"
  }
};

migrate((app) => {
  const membros = app.findCollectionByNameOrId('membros');
  const tarefas = app.findCollectionByNameOrId('tarefas');
  if (!tarefas.fields.getByName('autor')) {
    tarefas.fields.add(new RelationField({ name: 'autor', collectionId: membros.id, maxSelect: 1, cascadeDelete: false }));
  }
  if (!tarefas.fields.getByName('visibilidade')) {
    tarefas.fields.add(new SelectField({ name: 'visibilidade', values: ['familia', 'so-eu'], maxSelect: 1 }));
  }
  app.save(tarefas);

  const artigos = app.findCollectionByNameOrId('artigos');
  const vis = artigos.fields.getByName('visibilidade');
  if (vis && vis.values.indexOf('so-eu') < 0) {
    vis.values = [...vis.values, 'so-eu'];
    app.save(artigos);
  }

  for (const nome of Object.keys(REGRAS)) {
    const c = app.findCollectionByNameOrId(nome);
    const r = REGRAS[nome];
    c.listRule = r.listRule; c.viewRule = r.viewRule;
    c.createRule = r.createRule; c.updateRule = r.updateRule; c.deleteRule = r.deleteRule;
    app.save(c);
  }
}, (app) => {
  // Sem volta automática: desfazer o «Só eu» mostrava a toda a casa o que cada
  // um marcou como só seu. Isso decide-se à mão, com as linhas à frente.
});
