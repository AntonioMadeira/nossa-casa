/**
 * ⚠ Uma caixa de texto que divide a linha com outra coisa tem de poder ENCOLHER.
 *
 * 06/12/2026, na ficha de um equipamento: o «Comprado a», a meia largura ao lado
 * do Preço, aparecia sem o botão do calendário — via-se a divisória e mais nada.
 * No navegador uma caixa de texto tem uma largura mínima PRÓPRIA (a de uns vinte
 * caracteres), e o `flex: 1` não a encolhe abaixo disso: a caixa empurrava o
 * botão para fora do contorno, e o `overflow: hidden` cortava-o. A largura toda
 * («Fim da garantia», logo abaixo) escondia o defeito.
 *
 * O remédio é o `minWidth: 0` ao lado do `flex: 1`. Havia mais oito caixas assim
 * — a pesquisa do cabeçalho, as notas da saúde, o campo de procurar das escolhas
 * —, que cabiam hoje e cortavam no dia em que a linha estreitasse. Corrigiram-se
 * todas, e esta prova ENUMERA: uma caixa nova com `flex: 1` e sem `minWidth`
 * falha aqui, com o ficheiro e a linha.
 */
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const ficheiros = () => {
  const out = ['App.jsx'];
  const andar = (d) => fs.readdirSync(path.join(RAIZ, d), { withFileTypes: true }).forEach(e => {
    const rel = path.join(d, e.name);
    if (e.isDirectory()) andar(rel);
    else if (/\.jsx$/.test(e.name)) out.push(rel);
  });
  andar('src');
  return out;
};

describe('⚠ uma caixa de texto com `flex: 1` encolhe', () => {
  const caixas = [];
  for (const f of ficheiros()) {
    const s = fs.readFileSync(path.join(RAIZ, f), 'utf8');
    const re = /<TextInput\b/g;
    let m;
    while ((m = re.exec(s))) {
      const bloco = s.slice(m.index, s.indexOf('/>', m.index));
      const estilo = (/style=\{\{([\s\S]*?)\}\}/.exec(bloco) || [])[1];
      if (estilo && /\bflex:\s*1\b/.test(estilo)) {
        caixas.push({ onde: `${f.replace(/\\/g, '/')}:${s.slice(0, m.index).split('\n').length}`, estilo });
      }
    }
  }

  it('há caixas para conferir — senão a prova não está a ler nada', () => {
    expect(caixas.length).toBeGreaterThanOrEqual(9);
  });

  it('todas levam `minWidth: 0`', () => {
    const sem = caixas.filter(c => !/\bminWidth:\s*0\b/.test(c.estilo)).map(c => c.onde);
    expect(sem).toEqual([]);
  });

  it('e o botão do calendário não encolhe', () => {
    const campo = fs.readFileSync(path.join(RAIZ, 'src/CampoData.jsx'), 'utf8');
    expect(campo).toMatch(/width: 46, flexShrink: 0,/);
  });
});
