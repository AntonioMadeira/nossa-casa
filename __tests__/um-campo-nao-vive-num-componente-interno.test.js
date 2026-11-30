// Um campo de texto nunca vive num componente definido DENTRO de outro.
//
// 30/11/2026, na ficha de saúde: «cada vez que pressiono uma letra o focus
// salta fora da caixa de texto». O cartão de cada consulta era
// `const RecordCard = ({ record }) => …` dentro da `Saude`, usado como
// `<RecordCard />`. Cada letra mudava o estado da `Saude`; a `Saude` voltava a
// correr e criava um `RecordCard` NOVO — para o React, outro tipo de
// componente. Desmontava o cartão, montava outro, e a caixa perdia o foco.
//
// Um botão ou uma pré-visualização sobrevivem a isso sem se notar; um campo de
// texto não. Este guarda enumera os componentes internos de cada ecrã e folha
// — os que se usam como `<Nome …>` — e recusa os que tenham um campo lá dentro.
// A saída é a da `Saude`: uma função que devolve JSX, chamada como função
// (`{cartao(x)}`), ou um componente declarado fora, ao nível do ficheiro.
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const PASTAS = ['src/screens', 'src/sheets', 'src/modals'];
const SOLTOS = ['src/KidApp.jsx', 'App.jsx'];
const CAMPOS = /<(TextInput|NumField|CampoData)\b/;

const ficheiros = [
  ...PASTAS.flatMap((p) => {
    const d = path.join(RAIZ, p);
    return fs.existsSync(d)
      ? fs.readdirSync(d).filter((f) => f.endsWith('.jsx')).map((f) => path.join(p, f))
      : [];
  }),
  ...SOLTOS.filter((f) => fs.existsSync(path.join(RAIZ, f))),
];

// O corpo de um componente interno: da sua linha até à primeira linha que
// fecha com a MESMA indentação (`  };` ou `  );`). É texto e não uma árvore —
// basta, porque os ficheiros seguem todos a mesma forma.
function internos(texto) {
  const linhas = texto.split(/\r?\n/);
  const achados = [];
  linhas.forEach((linha, i) => {
    const m = /^(\s{2,})const ([A-Z][A-Za-z0-9]*) = \(/.exec(linha);
    if (!m) return;
    const [, recuo, nome] = m;
    if (!new RegExp(`<${nome}[\\s/>]`).test(texto)) return;   // não é usado como componente
    let fim = i + 1;
    while (fim < linhas.length && !new RegExp(`^${recuo}[)}];?\\s*$`).test(linhas[fim])) fim++;
    achados.push({ nome, linha: i + 1, corpo: linhas.slice(i, fim + 1).join('\n') });
  });
  return achados;
}

describe('um campo de texto não vive num componente interno', () => {
  it('há ficheiros para ler — um guarda que não lê nada passa sempre', () => {
    expect(ficheiros.length).toBeGreaterThan(10);
  });

  it('nenhum componente interno usado como <Nome /> tem um campo de texto', () => {
    const maus = [];
    for (const f of ficheiros) {
      const texto = fs.readFileSync(path.join(RAIZ, f), 'utf8');
      for (const c of internos(texto)) {
        if (CAMPOS.test(c.corpo)) maus.push(`${f}:${c.linha}  <${c.nome} /> tem um campo de texto`);
      }
    }
    expect(maus).toEqual([]);
  });

  it('⚠ e o guarda apanha o caso que o fez nascer', () => {
    const exemplo = [
      'export default function Saude() {',
      '  const RecordCard = ({ record }) => {',
      '    return <View><TextInput value={x} /></View>;',
      '  };',
      '  return <RecordCard record={r} />;',
      '}',
    ].join('\n');
    const achados = internos(exemplo);
    expect(achados.map((c) => c.nome)).toEqual(['RecordCard']);
    expect(CAMPOS.test(achados[0].corpo)).toBe(true);
  });

  it('a Saúde chama o cartão da consulta como função', () => {
    // Sem as linhas de comentário: o comentário da `Saude` cita `<RecordCard />`
    // para contar o defeito, e isso não é código.
    const saude = fs.readFileSync(path.join(RAIZ, 'src/screens/Saude.jsx'), 'utf8')
      .split(/\r?\n/).filter((l) => !/^\s*\/\//.test(l)).join('\n');
    expect(saude).toMatch(/\{cartaoDaConsulta\(record\)\}/);
    expect(saude).not.toMatch(/<RecordCard[\s/>]/);
  });
});
