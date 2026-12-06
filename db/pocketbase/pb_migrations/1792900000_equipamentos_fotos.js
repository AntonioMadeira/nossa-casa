/// <reference path="../pb_data/types.d.ts" />
// Mais fotografias num equipamento (06/12/2026): `equipamentos.fotos`, até doze
// imagens, protegidas como a `fatura` e a `foto` — abrem só com o token de
// ficheiro de quem tem sessão. A fatura e a chapa do n.º de série continuam nos
// seus campos; isto é o resto (o aparelho por todos os lados, a etiqueta da
// assistência, o manual). Só ACRESCENTA um campo — o mesmo que o
// `criar-colecoes.mjs` e o `acrescentar-campos.mjs` declaram.
migrate((app) => {
  const c = app.findCollectionByNameOrId('equipamentos');
  if (c.fields.getByName('fotos')) return;
  c.fields.add(new FileField({ name: 'fotos', maxSelect: 12, maxSize: 8388608, protected: true }));
  app.save(c);
}, (app) => {
  const c = app.findCollectionByNameOrId('equipamentos');
  if (!c.fields.getByName('fotos')) return;
  c.fields.removeByName('fotos');
  app.save(c);
});
