/// <reference path="../pb_data/types.d.ts" />
// Os avisos das tarefas (02/12/2026): `preferencias.avisos_tarefas`, uma lista
// de minutos antes do prazo («1 h antes, e 1 dia antes»). Cada um escolhe os
// seus no Perfil, e vão para a agenda Google de quem cria a tarefa. Só
// ACRESCENTA um campo — o mesmo que o `criar-colecoes.mjs` e o
// `acrescentar-campos.mjs` declaram.
migrate((app) => {
  const c = app.findCollectionByNameOrId('preferencias');
  if (c.fields.getByName('avisos_tarefas')) return;
  c.fields.add(new JSONField({ name: 'avisos_tarefas', maxSize: 2000 }));
  app.save(c);
}, (app) => {
  const c = app.findCollectionByNameOrId('preferencias');
  if (!c.fields.getByName('avisos_tarefas')) return;
  c.fields.removeByName('avisos_tarefas');
  app.save(c);
});
