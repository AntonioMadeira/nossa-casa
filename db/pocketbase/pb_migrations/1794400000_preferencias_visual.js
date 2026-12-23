/// <reference path="../pb_data/types.d.ts" />
// O visual novo acompanha a pessoa entre aparelhos (23/12/2026).
//
// As `preferencias` ganham `visual`: `novo` ou `sempre`. VAZIO quer dizer
// «ainda não escolheu neste servidor» — o aparelho fica com o que tinha e
// sobe-o. Um booleano não sabia dizer isto, e o `false` de quem nunca escolheu
// desligava o visual novo de quem o tinha ligado no telemóvel.
//
// A regra da coleção não muda: cada um lê e escreve a sua linha, e mais
// ninguém. É o mesmo que o `criar-colecoes.mjs` e o `acrescentar-campos.mjs`
// declaram.
migrate((app) => {
  const pref = app.findCollectionByNameOrId('preferencias');
  if (!pref.fields.getByName('visual')) {
    pref.fields.add(new SelectField({ name: 'visual', maxSelect: 1, values: ['novo', 'sempre'] }));
    app.save(pref);
  }
}, (app) => {
  // A volta não tira o campo: tirá-lo apagava a escolha de cada um.
});
