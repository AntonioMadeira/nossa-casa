// A ronda dos popups (21/12/2026): três defeitos que as capturas de todas as
// folhas no telemóvel apanharam, e que não podem voltar.
const fs = require('fs');
const path = require('path');
const ler = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const semComentarios = (txt) => txt.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('o PIN da criança tem 6 dígitos — em todo o lado que o diz', () => {
  // A Gestão exigia 6 (`pinError`) e o servidor também (`pin.pb.js`), e a
  // entrada e a folha «O Meu PIN» diziam 4. Decisão do dono da casa: 6.
  const ficheiros = ['src/screens/Login.jsx', 'src/KidApp.jsx', 'src/store.jsx'];
  it.each(ficheiros)('%s não promete um PIN de quatro', (f) => {
    expect(semComentarios(ler(f))).not.toMatch(/PIN de 4 dígitos|Quatro dígitos|os quatro dígitos iguais/);
  });
  it('a Gestão e o servidor exigem 6', () => {
    expect(ler('src/store.jsx')).toMatch(/if \(!\/\^\\d\{6\}\$\/\.test\(pin\)\) return 'O PIN tem de ter 6 dígitos\.'/);
    expect(ler('db/pocketbase/pb_hooks/pin.pb.js')).toMatch(/\[0-9\]\{6\}/);
  });
  it('a folha «O Meu PIN» pede 6 no novo e aceita o antigo de 4 no atual', () => {
    const k = ler('src/KidApp.jsx');
    expect(k).toMatch(/\/\^\\d\{4,6\}\$\/\.test\(atual\) && \/\^\\d\{6\}\$\/\.test\(novo\) && \/\^\\d\{6\}\$\/\.test\(outraVez\)/);
    expect(k).not.toMatch(/maxLength=\{4\}/);
  });
});

it('a linha do extracto abre sempre — sem servidor, a folha diz porque está vazia', () => {
  const d = semComentarios(ler('src/screens/Dinheiro.jsx'));
  expect(d).toMatch(/setExtracto\(e \|\| \{ vazio: true \}\)/);
  expect(d).not.toMatch(/setExtracto\(e\)/);
  expect(d).not.toMatch(/setExtracto\(extractoDoMesAberto\(\)\)/);
});

it('a criança confirma antes de sair, como o adulto', () => {
  const k = semComentarios(ler('src/KidApp.jsx'));
  expect(k).not.toMatch(/onPress=\{onLogout\}/);
  expect(k).toMatch(/title="Terminar sessão\?"/);
  expect(k).toMatch(/onConfirm=\{\(\) => \{ setASair\(false\); onLogout\(\); \}\}/);
});
