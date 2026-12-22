/// <reference path="../pb_data/types.d.ts" />
// A lista que sugere (22/12/2026, desenho B de `design/compras-com-despensa.dc.html`).
//
// Um produto da casa passa a guardar de quanto em quanto tempo se compra
// (`ritmo`: cada-ida, semanal, quinzenal, mensal, pedido) e o último «Ainda há»
// (`ainda_ha_em`, AAAA-MM-DD). A última compra não se guarda — calcula-se das
// idas fechadas (`src/artigos-da-casa.js`).
//
// É o mesmo que o `criar-colecoes.mjs` e o `acrescentar-campos.mjs` declaram.
migrate((app) => {
  const produtos = app.findCollectionByNameOrId('produtos');
  let mudou = false;
  if (!produtos.fields.getByName('ritmo')) {
    produtos.fields.add(new SelectField({ name: 'ritmo', values: ['cada-ida', 'semanal', 'quinzenal', 'mensal', 'pedido'], maxSelect: 1 }));
    mudou = true;
  }
  if (!produtos.fields.getByName('ainda_ha_em')) {
    produtos.fields.add(new TextField({ name: 'ainda_ha_em', max: 10, pattern: '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' }));
    mudou = true;
  }
  if (mudou) app.save(produtos);
}, (app) => {
  // A volta não tira os campos: tirá-los apagava os ritmos já escolhidos.
});
