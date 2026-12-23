// Os botões compactos do desktop (10/12/2026, 1.20.8).
//
// «Botões demasiado grandes em toda a app web.» Formas A + B + D de
// `design/botoes-desktop-cinco-formas.dc.html`: 36 à vista, o alvo de 44
// devolvido pela `Folga`, nenhum botão a esticar, e a régua no lugar das
// filas de caixas soltas.
//
// O que este guarda vigia é o INVARIANTE #5: um botão desenhado com `VISIVEL`
// (36) só cumpre os 44 se tiver a `Folga` — e a folga só serve se o pai não a
// cortar com `overflow: 'hidden'`.
const fs = require('fs');
const path = require('path');

const ler = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

// Os componentes, um a um: do `export`/`const` ao primeiro `\n};` ou `\n);\n`.
function blocos(codigo) {
  const out = [];
  const re = /\n(?:export )?(?:const|function) (\w+)/g;
  let m;
  const inicios = [];
  while ((m = re.exec(codigo))) inicios.push({ nome: m[1], i: m.index });
  inicios.forEach((b, k) => {
    out.push({ nome: b.nome, texto: codigo.slice(b.i, k + 1 < inicios.length ? inicios[k + 1].i : undefined) });
  });
  return out;
}

describe('os botões compactos no desktop', () => {
  test('a densidade deriva do alvo: 36 + 2 × 4 = 44', () => {
    const d = ler('src/densidade.js');
    expect(d).toMatch(/export const ALVO = 44;/);
    expect(d).toMatch(/export const FOLGA = 4;/);
    expect(d).toMatch(/export const VISIVEL = ALVO - 2 \* FOLGA;/);
    expect(d).toMatch(/export const Compacto = React\.createContext\(false\);/);
  });

  test('só a casca do desktop liga a densidade', () => {
    const todos = [];
    const andar = (dir) => fs.readdirSync(path.join(__dirname, '..', dir), { withFileTypes: true }).forEach(e => {
      const f = `${dir}/${e.name}`;
      if (e.isDirectory()) andar(f);
      else if (/\.jsx?$/.test(e.name) && ler(f).includes('Compacto.Provider')) todos.push(f);
    });
    andar('src');
    // O App (1.52.0, as folhas do ecrã montadas na raiz) e a app da criança
    // (1.53.0) ligam-na SÓ no computador: `value={isDesktop}` / `value={pc}`.
    expect(todos.sort()).toEqual(['src/KidApp.jsx', 'src/desktop/Desktop.jsx']);
    expect(ler('src/KidApp.jsx')).toMatch(/<Compacto\.Provider value=\{pc\}>/);
  });

  test('todo o componente que se desenha com VISIVEL tem a Folga', () => {
    const sem = [];
    for (const f of ['src/ui.jsx', 'src/desktop/Desktop.jsx', 'src/screens/Perfil.jsx']) {
      for (const b of blocos(ler(f))) {
        if (b.nome === 'Folga' || b.nome === 'VISIVEL') continue;
        if (/minHeight: [^,\n]*VISIVEL/.test(b.texto) && !/<Folga\b/.test(b.texto)) sem.push(`${f}: ${b.nome}`);
      }
    }
    expect(sem).toEqual([]);
  });

  test('onde a folga existe, o grupo não a corta', () => {
    const ui = ler('src/ui.jsx');
    const seg = ui.slice(ui.indexOf('export const Segmented'), ui.indexOf('\n};\n', ui.indexOf('export const Segmented')));
    expect(seg).toMatch(/compacto \? \{\} : \{ overflow: 'hidden' \}/);
    const regua = ui.slice(ui.indexOf('export const Regua'), ui.indexOf('\n};\n', ui.indexOf('export const Regua')));
    expect(regua).not.toMatch(/overflow/);
    expect(regua).toMatch(/<Folga \/>/);
    expect(seg).toMatch(/<Folga \/>/);
  });

  test('a folga soma o pixel do contorno (o alvo media 42 sem ele)', () => {
    const ui = ler('src/ui.jsx');
    const folga = ui.slice(ui.indexOf('export const Folga'), ui.indexOf('\n);\n', ui.indexOf('export const Folga')));
    expect(folga).toMatch(/top: -FOLGA - 1, bottom: -FOLGA - 1/);
  });

  test('no desktop, os botões não esticam (forma B)', () => {
    const ui = ler('src/ui.jsx');
    // O `largo` (22/12/2026) é a única saída: um principal numa fila de botões
    // iguais (a ficha do equipamento, opção C). Sem ele, encosta à esquerda.
    expect(ui).toMatch(/compacto \? \{ paddingHorizontal: S\.lg, \.\.\.\(largo \? \{\} : \{ alignSelf: 'flex-start' \}\) \} : \{\}/);
    const largos = require('fs').readdirSync(require('path').join(__dirname, '..', 'src'), { recursive: true })
      .filter(f => /\.jsx$/.test(f)).filter(f => /<Primary\b[^>]*\blargo\b/.test(ler(`src/${f.replace(/\\/g, '/')}`)));
    // E o fundo da fatura lida (22/12/2026): «Registar X €» numa fila com
    // «Ler outra» ficava pequeno e encostado à esquerda — a mesma queixa da ficha.
    expect(largos.map(f => f.replace(/\\/g, '/')).sort()).toEqual(['LerFatura.jsx', 'sheets/FichaEquipamento.jsx']);
    expect(ui).toMatch(/largura === 'conteudo' \|\| compacto \? \{ paddingHorizontal: 14 \} : \{ flex: 1 \}/);
    const perfil = ler('src/screens/Perfil.jsx');
    expect(perfil).toMatch(/const apagarBotao = comoPagina \? \{ minHeight: VISIVEL, paddingHorizontal: S\.lg \} : \{ flex: 1, minHeight: 44 \};/);
  });

  test('as horas dos avisos são uma régua no desktop e Choice no telemóvel (forma D)', () => {
    const perfil = ler('src/screens/Perfil.jsx');
    expect(perfil).toMatch(/if \(comoPagina\) \{\s*return \(\s*<Regua t=\{t\}/);
    expect(perfil).toMatch(/<Choice key=\{min\}/);
  });
});
