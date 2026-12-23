// O corredor sem nome não se mostra como «-» (1.56.1).
//
// O «-» é o nome INTERNO do grupo sem corredor (`SEM_CORREDOR`). Foi corrigido
// no computador na 1.55.0 e continuou no telemóvel: no título da lista, na
// lista da criança, nas abas do modo compras, na escolha do corredor das
// folhas. À segunda vez, um guarda que ENUMERA: todo o nome de corredor que vai
// para o ecrã passa pelo `nomeDoCorredor` do `data.js`, e o texto «Sem
// corredor» só existe lá.
const fs = require('fs');
const path = require('path');
const { nomeDoCorredor, NOME_SEM_CORREDOR, SEM_CORREDOR } = require('../src/data');

const RAIZ = path.join(__dirname, '..');
const ficheiros = [];
const andar = (d) => {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) andar(p); else if (/\.jsx?$/.test(f.name)) ficheiros.push(p);
  }
};
andar(path.join(RAIZ, 'src'));
const ler = (p) => fs.readFileSync(p, 'utf8');
const rel = (p) => path.relative(RAIZ, p).replace(/\\/g, '/');
// Sem comentários: uma frase sobre o defeito não é o defeito.
const semComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('o corredor sem nome não se mostra como «-»', () => {
  test('o nome de um corredor: o «-» e o vazio dizem «Sem corredor», o resto fica', () => {
    expect(SEM_CORREDOR).toBe('-');
    expect(nomeDoCorredor(SEM_CORREDOR)).toBe(NOME_SEM_CORREDOR);
    expect(nomeDoCorredor('')).toBe('Sem corredor');
    expect(nomeDoCorredor(null)).toBe('Sem corredor');
    expect(nomeDoCorredor('Frescos')).toBe('Frescos');
  });

  test('o texto «Sem corredor» só se escreve no data.js', () => {
    const fora = ficheiros.filter(f => rel(f) !== 'src/data.js' && /['"`]Sem corredor['"`]/.test(semComentarios(ler(f)))).map(rel);
    expect(fora).toEqual([]);
  });

  test('nenhuma lista de corredores dá o nome cru ao ecrã', () => {
    const maus = [];
    for (const f of ficheiros) {
      const s = semComentarios(ler(f));
      // uma escolha ou uma aba feita dos corredores: `titulo:`/`label:` com a própria variável
      const re = /\b(?:seccoes|corredores)\.map\(\s*\(?(\w+)\)?\s*=>\s*\(\{([^}]*)\}\)/g;
      let m;
      while ((m = re.exec(s))) {
        const v = m[1];
        if (new RegExp(`\\b(?:titulo|label):\\s*${v}\\b`).test(m[2])) maus.push(`${rel(f)}: ${m[0].slice(0, 90)}`);
      }
      // um título de secção com o nome cru de um corredor (as variáveis com que
      // os ecrãs percorrem os corredores; um título de passos não é um corredor)
      for (const t of s.match(/<SectionTitle\b[^>]*>\{(?:sec|nome|n|c|step|corredor)\}<\/SectionTitle>/g) || []) maus.push(`${rel(f)}: ${t}`);
    }
    expect(maus).toEqual([]);
  });

  test('e os sítios que mostram corredores usam a função', () => {
    for (const f of ['src/screens/Compras.jsx', 'src/KidApp.jsx', 'src/screens/ModoCompras.jsx',
      'src/sheets/GerirArtigo.jsx', 'src/sheets/NovoArtigo.jsx', 'src/ProdutosDaFatura.jsx', 'src/ListaQueSugere.jsx']) {
      expect({ f, usa: /nomeDoCorredor\(/.test(ler(path.join(RAIZ, f))) }).toEqual({ f, usa: true });
    }
  });
});
