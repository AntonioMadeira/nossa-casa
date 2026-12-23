// A mesma linha tem a mesma altura (23/12/2026, 1.52.1).
//
// No cabeçalho do Início, no computador, a pesquisa tinha 44 de altura e os
// dois botões ao lado 36. «Ajusta sempre... não faz sentido na mesma linha
// teres objectos iguais ou semelhantes e de diferentes alturas.»
//
// O guarda ENUMERA: lê cada `<Cabecalho>` do desktop, tira de lá todas as
// peças que se desenham, e exige que cada uma seja de uma lista conhecida —
// cada uma com a sua prova de que se desenha com `VISIVEL` (36). Uma peça
// nova no cabeçalho parte este teste até alguém dizer a altura dela.
const fs = require('fs');
const path = require('path');

const ler = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const desktop = ler('src/desktop/Desktop.jsx');
const ui = ler('src/ui.jsx');

// O corpo de um componente: do `const Nome =` ao componente seguinte.
function corpo(codigo, nome) {
  const i = codigo.search(new RegExp(`\\n(?:export )?const ${nome} = `));
  if (i < 0) return null;
  const resto = codigo.slice(i + 1);
  const fim = resto.search(/\n(?:export )?(?:const|function) \w+/);
  return fim < 0 ? resto : resto.slice(0, fim);
}

// As peças que podem morar no cabeçalho, e onde se prova a altura de cada uma.
const PECAS = {
  BotaoPrincipal: () => corpo(desktop, 'BotaoPrincipal'),
  BotaoFantasma: () => corpo(desktop, 'BotaoFantasma'),
  Pesquisa: () => corpo(desktop, 'Pesquisa'),
  // o `Segmented` compacto: segmentos de 34 dentro do contorno do grupo = 36
  Segmented: () => corpo(ui, 'Segmented'),
};
// Contentores que não se desenham (sem borda, sem fundo, sem altura).
const INVISIVEIS = new Set(['View', 'Cabecalho']);

const cabecalhos = [];
{
  const re = /<Cabecalho\b[\s\S]*?<\/Cabecalho>/g;
  let m;
  while ((m = re.exec(desktop))) cabecalhos.push(m[0]);
}

describe('a mesma linha tem a mesma altura', () => {
  test('há cabeçalhos para vigiar', () => {
    expect(cabecalhos.length).toBeGreaterThanOrEqual(6);
  });

  test('cada peça de um cabeçalho é de uma lista com altura conhecida', () => {
    const fora = [];
    cabecalhos.forEach((c) => {
      (c.match(/<([A-Z]\w*)/g) || []).map(x => x.slice(1)).forEach((nome) => {
        if (!PECAS[nome] && !INVISIVEIS.has(nome)) fora.push(nome);
      });
    });
    expect(fora).toEqual([]);
  });

  test('cada peça da lista desenha-se com VISIVEL e devolve o alvo pela Folga', () => {
    Object.entries(PECAS).forEach(([nome, ler]) => {
      const c = ler();
      expect({ nome, existe: !!c }).toEqual({ nome, existe: true });
      expect({ nome, visivel: /(?:minHeight|height): (?:compacto \? )?VISIVEL/.test(c) }).toEqual({ nome, visivel: true });
      // o alvo volta aos 44: pela `Folga`, ou — num campo — pelo próprio
      // campo de 44 a sair do contorno com margens negativas
      const alvo = /<Folga\b/.test(c) || (/minHeight: 44\b/.test(c) && /marginVertical: -\(44 - \(VISIVEL - 2\)\) \/ 2/.test(c));
      expect({ nome, alvo }).toEqual({ nome, alvo: true });
      // nenhum 44 ou 48 desenhado escondido no meio (o campo da `Pesquisa`
      // tem 44, mas é o alvo e não o desenho — o contorno é o da caixa)
      if (nome !== 'Segmented' && nome !== 'Pesquisa') expect({ nome, alto: /minHeight: (?:44|48)\b/.test(c) }).toEqual({ nome, alto: false });
    });
  });

  test('os contentores sem desenho de um cabeçalho não têm altura própria', () => {
    cabecalhos.forEach((c) => {
      (c.match(/<View style=\{\{[^}]*\}\}/g) || []).forEach((v) => {
        expect({ v, desenha: /minHeight|height:|borderWidth|backgroundColor/.test(v) }).toEqual({ v, desenha: false });
      });
    });
  });
});
