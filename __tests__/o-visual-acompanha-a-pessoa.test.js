/**
 * O visual novo acompanha a pessoa entre aparelhos (1.52.0, 23/12/2026).
 *
 * Vivia só no aparelho: a coleção `preferencias` não tinha campo para ele, e o
 * PocketBase ignora em silêncio um campo que não conhece. Passa a ter
 * `visual` — `novo` ou `sempre` — e VAZIO quer dizer «ainda não escolheu neste
 * servidor»: o aparelho fica com o seu e sobe-o. Um booleano não sabia dizer
 * isto, e o `false` de quem nunca escolheu desligava o visual novo de quem o
 * tinha ligado no telemóvel.
 */
const fs = require('fs');
const path = require('path');

const ler = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n');

describe('o campo nasce nos três sítios', () => {
  it('na base criada do zero', () => {
    expect(ler('db/pocketbase/criar-colecoes.mjs')).toMatch(/sel\('visual', \['novo', 'sempre'\]\),/);
  });
  it('na casa a andar', () => {
    expect(ler('db/pocketbase/acrescentar-campos.mjs'))
      .toMatch(/\['preferencias', 'visual', \{ type: 'select', values: \['novo', 'sempre'\], maxSelect: 1 \}\],/);
  });
  it('na migração', () => {
    const m = ler('db/pocketbase/pb_migrations/1794400000_preferencias_visual.js');
    expect(m).toMatch(/new SelectField\(\{ name: 'visual', maxSelect: 1, values: \['novo', 'sempre'\] \}\)/);
    expect(m).toMatch(/if \(!pref\.fields\.getByName\('visual'\)\)/);
  });
});

describe('desce e sobe', () => {
  const sync = ler('src/sync.js');
  const store = ler('src/store.jsx');
  it('a leitura só aceita os dois valores; o resto é «ainda não escolheu»', () => {
    expect(sync).toMatch(/visual: minhaPref\.visual === 'novo' \|\| minhaPref\.visual === 'sempre' \? minhaPref\.visual : null,/);
  });
  it('a escrita nunca manda vazio', () => {
    expect(sync).toMatch(/if \(visual !== undefined\) linha\.visual = visual === 'novo' \? 'novo' : 'sempre';/);
  });
  it('o Perfil sobe a escolha, e já não pára antes do servidor', () => {
    expect(store).toMatch(/\.\.\.\(campos\.visual !== undefined \? \{ visual: campos\.visual \? 'novo' : 'sempre' \} : \{\}\),/);
    expect(store).not.toMatch(/if \(campos\.visual !== undefined && Object\.keys\(campos\)\.length === 1\) return;/);
  });
  it('o servidor manda quando sabe; quando não sabe, o aparelho sobe o seu', () => {
    expect(store).toMatch(/\? \{ visualByUser: \{ \.\.\.\(x\.visualByUser \|\| \{\}\), \[p\.nome\]: p\.visual === 'novo' \} \}\n\s+: typeof \(x\.visualByUser \|\| \{\}\)\[p\.nome\] === 'boolean' \? \{ visualPorSubir: p\.nome \} : \{\}\),/);
    expect(store).toMatch(/sync\.preferenciasDoMembro\(\{ membro: ses\.membro, visual: v \? 'novo' : 'sempre' \}\)/);
  });
  it('a marca de subir não se grava no aparelho', () => {
    const chaves = store.match(/const DATA_KEYS = \[[\s\S]*?\];/);
    expect(chaves).not.toBeNull();
    expect(chaves[0]).not.toMatch(/visualPorSubir/);
  });
  it('o mapa do que sobe diz que é um campo', () => {
    expect(ler('src/o-que-sobe.js')).toMatch(/visualByUser: \['campo', 'O `visual` da linha de `preferencias`/);
  });
  it('o Perfil já não promete «neste aparelho»', () => {
    const perfil = ler('src/screens/Perfil.jsx');
    expect(perfil).not.toMatch(/Ligado neste aparelho/);
    expect(perfil).toMatch(/Ligado em todos os seus aparelhos/);
  });
});
