/// <reference path="../pb_data/types.d.ts" />
// Arrumar os artigos da casa (22/12/2026).
//
// «Tirar» um artigo dos artigos da casa guarda o DIA em que saiu (`fora_em`,
// AAAA-MM-DD), e não um sim/não: o artigo volta sozinho se for comprado ou
// posto na lista depois desse dia (`src/artigos-da-casa.js`). Um interruptor
// escondia-o para sempre, e a próxima compra dele ficava sem sítio.
//
// É o mesmo que o `criar-colecoes.mjs` e o `acrescentar-campos.mjs` declaram.
migrate((app) => {
  const produtos = app.findCollectionByNameOrId('produtos');
  if (!produtos.fields.getByName('fora_em')) {
    produtos.fields.add(new TextField({ name: 'fora_em', max: 10, pattern: '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' }));
    app.save(produtos);
  }
}, (app) => {
  // A volta não tira o campo: tirá-lo trazia de volta o que a casa arrumou.
});
