/// <reference path="../pb_data/types.d.ts" />
// Os produtos da casa e os preços observados (21/12/2026).
//
// `produtos` é o catálogo contra o qual se reconhecem as linhas de uma fatura
// de supermercado: o nome como a casa o diz, o corredor (o nome, não uma
// relação), `lidos` — como cada loja o escreve, `[{ nif, texto }]` — e
// `ignorar`, para o texto que não é produto («SACO REUTILIZAVEL»). Um nome por
// casa.
//
// `precos` são observações ADITIVAS (INVARIANTE #2): um artigo, uma loja, um
// dia, um valor. Ninguém as altera; o índice único faz com que a mesma fatura
// lida duas vezes não duplique. Viviam só em cada telefone.
//
// ⚠ As duas são só dos ADULTOS: preços e compras são orçamento, e nada disso
// chega à criança.
//
// É o mesmo que o `criar-colecoes.mjs` (base nova) e o `acrescentar-campos.mjs`
// (casa a andar) declaram — os três sítios dizem o mesmo, letra a letra. Uma
// migração não importa nada, por isso o texto vai aqui por extenso.
//
// Idempotente: cada coleção só se cria se ainda não existir (criada por um dos
// outros dois).
const DA_CASA = 'casa = @request.auth.casa';
const ADULTO = '@request.auth.papel != "crianca"';
const UM_DIA = '^[0-9]{4}-[0-9]{2}-[0-9]{2}$';

migrate((app) => {
  const existe = (nome) => {
    try { return !!app.findCollectionByNameOrId(nome); } catch (e) { return false; }
  };

  const casas = app.findCollectionByNameOrId('casas');
  const membros = app.findCollectionByNameOrId('membros');

  if (!existe('produtos')) {
    app.save(new Collection({
      type: 'base',
      name: 'produtos',
      fields: [
        { name: 'casa', type: 'relation', collectionId: casas.id, maxSelect: 1, required: true, cascadeDelete: true },
        { name: 'nome', type: 'text', required: true, max: 80 },
        { name: 'corredor', type: 'text', max: 60 },
        { name: 'ignorar', type: 'bool' },
        { name: 'lidos', type: 'json', maxSize: 20000 },
        { name: 'por', type: 'relation', collectionId: membros.id, maxSelect: 1, cascadeDelete: false },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_produto_por_casa ON produtos (casa, nome)'],
      listRule: `${DA_CASA} && ${ADULTO}`,
      viewRule: `${DA_CASA} && ${ADULTO}`,
      createRule: `${DA_CASA} && ${ADULTO} && (por = "" || por.casa = @request.auth.casa)`,
      // ⚠ Numa `updateRule` os campos simples são os da linha GUARDADA: o `por`
      // que vem a caminho só se vê pelo `@request.body`. E o corpo não muda a casa.
      updateRule: `${DA_CASA} && ${ADULTO}`
        + ' && (@request.body.por:isset = false || @request.body.por = "" || @request.body.por.casa = @request.auth.casa)'
        + ' && @request.body.casa:isset = false',
      deleteRule: `${DA_CASA} && ${ADULTO}`,
    }));
  }

  if (!existe('precos')) {
    app.save(new Collection({
      type: 'base',
      name: 'precos',
      fields: [
        { name: 'casa', type: 'relation', collectionId: casas.id, maxSelect: 1, required: true, cascadeDelete: true },
        { name: 'artigo', type: 'text', required: true, max: 80 },
        { name: 'rotulo', type: 'text', max: 80 },
        { name: 'loja', type: 'text', required: true, max: 60 },
        { name: 'valor', type: 'number', required: true, min: 0.01 },
        { name: 'quantidade', type: 'number', min: 0 },
        { name: 'unidade', type: 'text', max: 8 },
        { name: 'dia', type: 'text', required: true, pattern: UM_DIA },
        { name: 'origem', type: 'select', values: ['fatura', 'compras'], maxSelect: 1 },
        { name: 'por', type: 'relation', collectionId: membros.id, maxSelect: 1, cascadeDelete: false },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_preco_observado ON precos (casa, artigo, loja, dia, valor)'],
      listRule: `${DA_CASA} && ${ADULTO}`,
      viewRule: `${DA_CASA} && ${ADULTO}`,
      createRule: `${DA_CASA} && ${ADULTO} && (por = "" || por.casa = @request.auth.casa)`,
      // INVARIANTE #2: um preço observado não se reescreve — ninguém altera.
      updateRule: null,
      deleteRule: `${DA_CASA} && ${ADULTO}`,
    }));
  }
}, (app) => {
  // A volta não apaga as coleções: levava o catálogo e os preços que a casa
  // juntou. Isso decide-se à mão, com as linhas à frente.
});
