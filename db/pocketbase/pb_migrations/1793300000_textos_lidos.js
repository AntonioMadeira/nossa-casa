/// <reference path="../pb_data/types.d.ts" />
// O texto lido dos documentos (14/12/2026).
//
// Opção de `design/anexos-pdf-e-ocr.dc.html`. Os equipamentos, os contratos e
// os anexos de saúde ganham `textos` (o texto lido de cada ficheiro, por nome)
// e `ler_pendente` (há leituras por fazer). Os dois escreve-os SÓ o servidor —
// o hook `ler-texto.pb.js` —, e as regras não mudam: o texto é um campo da
// linha, e quem não a lê não o lê.
//
// Também no `criar-colecoes.mjs` e no `acrescentar-campos.mjs`.
migrate((app) => {
  for (const nome of ['equipamentos', 'contratos', 'anexos']) {
    const c = app.findCollectionByNameOrId(nome);
    if (!c.fields.getByName('textos')) c.fields.add(new JSONField({ name: 'textos', maxSize: 200000 }));
    if (!c.fields.getByName('ler_pendente')) c.fields.add(new BoolField({ name: 'ler_pendente' }));
    app.save(c);
  }
}, (app) => {
  // Sem volta automática: tirar os campos apagava o texto já lido.
});
