/// <reference path="../pb_data/types.d.ts" />
// Um segredo NOVO para os tokens de ficheiro dos `membros` (30/11/2026).
//
// No ensaio da migração anterior, numa cópia da base, o segredo que assina os
// tokens de ficheiro foi impresso por inteiro num registo de trabalho. Um
// segredo que se viu troca-se. O único efeito é que os tokens de ficheiro já
// emitidos (válidos uma hora) deixam de abrir — a app pede outro na leitura
// seguinte.
migrate((app) => {
  const membros = app.findCollectionByNameOrId('membros');
  membros.fileToken.secret = $security.randomString(50);
  app.save(membros);
}, (app) => {
  // Não há volta: o segredo antigo não se repõe.
});
