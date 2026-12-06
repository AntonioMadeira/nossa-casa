/// <reference path="../pb_data/types.d.ts" />
// As outras fotografias de um equipamento passam de doze a SEIS (06/12/2026,
// pedido do dono da casa: «até 6 fotos no máximo»). Só baixa o limite do campo
// que a 1792900000 criou; medido antes na casa, nenhum equipamento tinha mais
// de seis. O mesmo valor está no `criar-colecoes.mjs` e no `acrescentar-campos.mjs`.
migrate((app) => {
  const c = app.findCollectionByNameOrId('equipamentos');
  const f = c.fields.getByName('fotos');
  if (!f || f.maxSelect === 6) return;
  f.maxSelect = 6;
  app.save(c);
}, (app) => {
  const c = app.findCollectionByNameOrId('equipamentos');
  const f = c.fields.getByName('fotos');
  if (!f) return;
  f.maxSelect = 12;
  app.save(c);
});
