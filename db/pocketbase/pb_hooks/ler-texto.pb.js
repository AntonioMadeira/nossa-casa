/// <reference path="../pb_data/types.d.ts" />

// Ler o texto dos documentos (14/12/2026) — opcional, documento a documento.
//
// Quem anexa uma fotografia ou um PDF (a fatura e as fotografias de um
// equipamento, o documento de um contrato, um anexo de saúde) pode ligar
// «Ler o texto do documento». O pedido vai no MESMO envio do ficheiro, como
// `ler_texto: "novos"`; ler ou esquecer depois vai num `update` com
// `ler_texto: [nome]` ou `apagar_texto: [nome]`.
//
// Porque assim, e não uma rota: o pedido passa pelas REGRAS de escrita da
// coleção — só pede a leitura quem pode alterar a linha —, e o texto fica num
// campo da linha, com as regras de leitura dela. Quem não vê o anexo não vê o
// texto dele (INVARIANTE #3), sem uma regra nova a manter.
//
// A leitura é feita AQUI, no servidor da casa (pdftotext e Tesseract): o
// documento não sai de casa. Num servidor sem eles, o texto fica com a frase
// do que falta, e a app di-la.
//
// ATENÇÃO: cada handler corre num contexto ISOLADO no JSVM — o código comum
// está em `ler-texto-comum.js` e carrega-se dentro de cada um.

onRecordCreateRequest((e) => {
  require(`${__hooks}/ler-texto-comum.js`).marcar(e, true);
  e.next();
}, 'equipamentos', 'contratos', 'anexos');

onRecordUpdateRequest((e) => {
  require(`${__hooks}/ler-texto-comum.js`).marcar(e, false);
  e.next();
}, 'equipamentos', 'contratos', 'anexos');

// De minuto a minuto: o que está «por ler».
cronAdd('ler-textos', '* * * * *', () => {
  require(`${__hooks}/ler-texto-comum.js`).lerPendentes($app, 10);
});

// O mesmo, já — só para o administrador do servidor. É por aqui que as provas
// não esperam um minuto, e por onde se acorda a leitura à mão.
routerAdd('POST', '/api/casa/textos/ler-agora', (e) => {
  const lidos = require(`${__hooks}/ler-texto-comum.js`).lerPendentes(e.app, 50);
  return e.json(200, { lidos });
}, $apis.requireSuperuserAuth());
