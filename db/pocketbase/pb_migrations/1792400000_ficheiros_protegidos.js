/// <reference path="../pb_data/types.d.ts" />
// Os ficheiros passam a PROTEGIDOS (30/11/2026): os anexos clínicos, o
// documento de um contrato, a fatura e a foto de um equipamento.
//
// Sem `protected`, o PocketBase serve um ficheiro a quem trouxer o endereço —
// sem sessão e sem passar pela `viewRule`. Achado no exame de segurança de
// 30/11/2026. Protegido, o pedido leva um token de ficheiro e a regra manda.
//
// E o token de ficheiro dos `membros` passa a durar uma hora; a app pede outro
// a cada leitura da casa. É o mesmo que o `criar-colecoes.mjs` declara para uma
// base nova — os dois sítios.
const CAMPOS = [
  ['anexos', 'ficheiro'],
  ['contratos', 'ficheiro'],
  ['equipamentos', 'fatura'],
  ['equipamentos', 'foto'],
];
const proteger = (app, valor) => {
  for (const [colecao, campo] of CAMPOS) {
    const c = app.findCollectionByNameOrId(colecao);
    const f = c.fields.getByName(campo);
    if (!f || f.protected === valor) continue;
    f.protected = valor;
    app.save(c);
  }
};
migrate((app) => {
  proteger(app, true);
  const membros = app.findCollectionByNameOrId('membros');
  membros.fileToken.duration = 60 * 60;
  app.save(membros);
}, (app) => {
  proteger(app, false);
  const membros = app.findCollectionByNameOrId('membros');
  membros.fileToken.duration = 180;
  app.save(membros);
});
