/// <reference path="../pb_data/types.d.ts" />
// O nome de cada fotografia de um equipamento (08/12/2026, variante 5 da
// galeria: «a label e os dois ícones numa barra»). `equipamentos.etiquetas` é um
// objeto: a chave é `foto` (a chapa) ou o nome do ficheiro em `fotos`, e o valor
// o nome que se lhe deu («N.º de série», «Manual»…). Só ACRESCENTA um campo — o
// mesmo que o `criar-colecoes.mjs` e o `acrescentar-campos.mjs` declaram.
migrate((app) => {
  const c = app.findCollectionByNameOrId('equipamentos');
  if (c.fields.getByName('etiquetas')) return;
  c.fields.add(new JSONField({ name: 'etiquetas', maxSize: 4000 }));
  app.save(c);
}, (app) => {
  const c = app.findCollectionByNameOrId('equipamentos');
  if (!c.fields.getByName('etiquetas')) return;
  c.fields.removeByName('etiquetas');
  app.save(c);
});
