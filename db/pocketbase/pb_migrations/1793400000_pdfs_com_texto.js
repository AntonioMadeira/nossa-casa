/// <reference path="../pb_data/types.d.ts" />
// O PDF com texto dos documentos (14/12/2026).
//
// Opção de `design/pdf-com-texto.dc.html`. Os equipamentos, os contratos e os
// anexos de saúde ganham `pdfs_com_texto` (o documento lido de uma imagem, com
// o texto escondido por baixo) e `pdfs_texto` (de que documento é cada um).
// Escreve-os SÓ o servidor — o hook `ler-texto.pb.js` —, e as regras não
// mudam: são campos da linha, e o ficheiro é PROTEGIDO como os outros.
//
// Também no `criar-colecoes.mjs` e no `acrescentar-campos.mjs`.
migrate((app) => {
  for (const nome of ['equipamentos', 'contratos', 'anexos']) {
    const c = app.findCollectionByNameOrId(nome);
    if (!c.fields.getByName('pdfs_com_texto')) {
      c.fields.add(new FileField({ name: 'pdfs_com_texto', maxSelect: 10, maxSize: 20971520, protected: true }));
    }
    if (!c.fields.getByName('pdfs_texto')) c.fields.add(new JSONField({ name: 'pdfs_texto', maxSize: 20000 }));
    app.save(c);
  }
}, (app) => {
  // Sem volta automática: tirar os campos apagava os PDFs já feitos.
});
