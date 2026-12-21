/// <reference path="../pb_data/types.d.ts" />
// A rotação semanal de uma tarefa entre as crianças (21/12/2026).
//
// O interruptor «Alternar entre as crianças» vivia só no aparelho de quem o
// ligava, e não alternava por semana. A tarefa passa a guardar a segunda-feira
// em que a rotação começou (`roda_desde`, AAAA-MM-DD); quem a tem em cada
// semana calcula-se (`src/rotacao.js`). Vazio: não roda.
//
// É o mesmo que o `criar-colecoes.mjs` e o `acrescentar-campos.mjs` declaram.
migrate((app) => {
  const tarefas = app.findCollectionByNameOrId('tarefas');
  if (!tarefas.fields.getByName('roda_desde')) {
    tarefas.fields.add(new TextField({ name: 'roda_desde', max: 10, pattern: '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' }));
    app.save(tarefas);
  }
}, (app) => {
  // A volta não tira o campo: tirá-lo apagava as rotações já ligadas.
});
