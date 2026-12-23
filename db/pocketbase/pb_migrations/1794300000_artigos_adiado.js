/// <reference path="../pb_data/types.d.ts" />
// Adiar um artigo para a próxima ida (23/12/2026, opção A de
// `design/adiar-um-artigo.dc.html`).
//
// O `estado` de um artigo ganha o valor `adiado`: o artigo fica na lista, mas
// fora desta ida — não conta na estimativa nem aparece no Modo Compras — e
// volta por comprar quando se fecha a conta.
//
// É o mesmo que o `criar-colecoes.mjs` e o `acrescentar-campos.mjs` declaram.
migrate((app) => {
  const artigos = app.findCollectionByNameOrId('artigos');
  const estado = artigos.fields.getByName('estado');
  if (estado && !(estado.values || []).includes('adiado')) {
    estado.values = [...estado.values, 'adiado'];
    app.save(artigos);
  }
}, (app) => {
  // A volta não tira o valor: tirá-lo deixava linhas com um estado que o
  // campo já não aceita.
});
