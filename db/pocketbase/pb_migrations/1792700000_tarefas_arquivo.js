/// <reference path="../pb_data/types.d.ts" />
// O arquivo das tarefas de uma vez (02/12/2026).
//
// «Uma tarefa pode ter agendamento data e hora para conclusão. Se não for
// alterada é dada como concluída. Vai para arquivo clicando num ícone ou
// passado 24 h.» A conclusão à hora marcada e as 24 h calculam-se do prazo e do
// registo de feitas; o servidor só guarda as decisões de alguém: arquivar já
// (`arquivada_em`) e tirar do arquivo (`fora_do_arquivo`, pela negativa — nasce
// a `false`, que é o normal). Só ACRESCENTA dois campos; as regras não mudam.
// O mesmo que o `criar-colecoes.mjs` e o `acrescentar-campos.mjs` declaram.
migrate((app) => {
  const tarefas = app.findCollectionByNameOrId('tarefas');
  let mudou = false;
  if (!tarefas.fields.getByName('arquivada_em')) {
    tarefas.fields.add(new DateField({ name: 'arquivada_em' }));
    mudou = true;
  }
  if (!tarefas.fields.getByName('fora_do_arquivo')) {
    tarefas.fields.add(new BoolField({ name: 'fora_do_arquivo' }));
    mudou = true;
  }
  if (mudou) app.save(tarefas);
}, (app) => {
  const tarefas = app.findCollectionByNameOrId('tarefas');
  for (const nome of ['arquivada_em', 'fora_do_arquivo']) {
    if (tarefas.fields.getByName(nome)) tarefas.fields.removeByName(nome);
  }
  app.save(tarefas);
});
