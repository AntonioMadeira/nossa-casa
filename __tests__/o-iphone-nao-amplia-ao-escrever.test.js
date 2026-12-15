/**
 * O IPHONE NÃO AMPLIA A PÁGINA AO ESCREVER (15/12/2026)
 *
 * O Safari do iOS amplia a página ao tocar num campo com letra abaixo de 16 px,
 * e não a volta a encolher. O dono da casa mandou a captura: a nota de uma
 * consulta (13 px) deixava o ecrã cortado à direita, com o rodapé a meio.
 *
 * Este guarda ENUMERA os campos de texto da app e conta os que estão abaixo de
 * 16 px — se um dia forem todos 16 ou mais, o remédio do `index.html` deixa de
 * ser preciso e o guarda diz isso. Enquanto houver um, o remédio tem de estar
 * lá, e só para o iOS: no Android o `maximum-scale=1` impediria ampliar com
 * dois dedos, que é uma perda de acessibilidade.
 */
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const pagina = fs.readFileSync(path.join(RAIZ, 'public', 'index.html'), 'utf8');
const guiao = fs.readFileSync(path.join(RAIZ, 'public', 'sem-zoom-no-ios.js'), 'utf8');

const ficheiros = () => {
  const achados = [];
  const andar = (dir) => {
    for (const nome of fs.readdirSync(dir)) {
      const p = path.join(dir, nome);
      if (fs.statSync(p).isDirectory()) andar(p);
      else if (/\.jsx$/.test(nome)) achados.push(p);
    }
  };
  andar(path.join(RAIZ, 'src'));
  return achados;
};

// Os campos de texto cuja letra é menor do que 16, ou não está escrita no
// próprio campo (vem do estilo de outro sítio — conta como «não se sabe»).
const camposPequenos = () => {
  const maus = [];
  for (const f of ficheiros()) {
    const s = fs.readFileSync(f, 'utf8');
    const re = /<TextInput\b/g;
    let m;
    while ((m = re.exec(s))) {
      let bloco = s.slice(m.index, m.index + 1500);
      const fim = bloco.indexOf('/>');
      if (fim > 0) bloco = bloco.slice(0, fim);
      const tam = bloco.match(/fontSize:\s*([\d.]+)/);
      if (!tam || Number(tam[1]) < 16) maus.push(path.relative(RAIZ, f));
    }
  }
  return maus;
};

describe('o iPhone não amplia a página ao escrever', () => {
  it('há campos com letra abaixo de 16 px — e é por isso que o remédio existe', () => {
    expect(camposPequenos().length).toBeGreaterThan(0);
  });

  it('⚠ o `index.html` carrega o guião — de um ficheiro, que a política de segurança aceita', () => {
    expect(pagina).toContain('<script src="sem-zoom-no-ios.js"></script>');
    expect(pagina).not.toMatch(/<script>/);   // nada embutido: `script-src 'self'`
  });

  it('⚠ o guião diz ao Safari do iOS que não amplie sozinho', () => {
    expect(guiao).toMatch(/iPad\|iPhone\|iPod/);
    expect(guiao).toMatch(/maxTouchPoints > 1/);        // o iPad que diz que é um Mac
    expect(guiao).toContain("', maximum-scale=1'");
    expect(guiao).toMatch(/if \(!ios\) return;/);
  });

  it('⚠ e SÓ no iOS: o viewport escrito não trava o zoom a ninguém', () => {
    const meta = pagina.match(/<meta name="viewport"[\s\S]*?\/>/)[0];
    expect(meta).not.toMatch(/maximum-scale|user-scalable/);
  });
});
