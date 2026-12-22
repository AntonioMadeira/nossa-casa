// A ronda dos formulários cheios (22/12/2026): a simulação de todas as folhas
// com todos os campos preenchidos, no telemóvel, apanhou estes defeitos.
const fs = require('fs');
const path = require('path');
const RAIZ = path.join(__dirname, '..');
const ler = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const semComentarios = (txt) => txt.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const jsx = [];
const andar = (d) => {
  for (const e of fs.readdirSync(path.join(RAIZ, d), { withFileTypes: true })) {
    const r = `${d}/${e.name}`;
    if (e.isDirectory()) andar(r);
    else if (r.endsWith('.jsx')) jsx.push(r);
  }
};
andar('src');

// O `CampoDeEscolha` desenha o seu `rotulo`. Um rótulo igual escrito à mão
// logo antes dele aparece duas vezes, um por cima do outro. Aconteceu ao «Mês»
// do aniversário e ao «Contacto» do equipamento e da consulta, os três na 1.33.0.
describe('um campo de escolha não leva um segundo rótulo por cima', () => {
  it('a varredura encontra campos de escolha', () => {
    expect(jsx.filter(f => /<CampoDeEscolha\b/.test(ler(f))).length).toBeGreaterThan(5);
  });
  it.each(jsx)('%s', (f) => {
    const s = semComentarios(ler(f));
    const repetidos = [];
    const re = /<CampoDeEscolha\b[^>]*?\brotulo="([^"]+)"/g;
    let m;
    while ((m = re.exec(s))) {
      const antes = s.slice(Math.max(0, m.index - 500), m.index);
      const rotulo = m[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`>\\s*${rotulo}\\s*</(Label|Text)>`).test(antes)) repetidos.push(m[1]);
    }
    expect(repetidos).toEqual([]);
  });
});

it('a legenda do ícone genérico cabe na célula de 66 px', () => {
  const { rotuloDoIcone, ICONES_DE_CORREDOR } = require('../src/icone-do-corredor');
  // «Pastelaria», «Congelados» (10) cabem na galeria de 22/12; «Por escolher» (12) cortava.
  for (const i of ICONES_DE_CORREDOR) expect(rotuloDoIcone(i).length).toBeLessThanOrEqual(10);
});

it('a criança não muda o PIN para o mesmo', () => {
  expect(semComentarios(ler('src/KidApp.jsx'))).toMatch(/if \(novo === atual\) \{ setErro\('O PIN novo é igual ao atual\.'\); return; \}/);
});

// O campo de data tem 44 como os outros: o contorno é uma camada por cima e
// não uma borda que soma 2 px à caixa de 44 da caixa de texto.
it('o campo de data não soma a borda à altura', () => {
  const c = semComentarios(ler('src/CampoData.jsx'));
  expect(c).toMatch(/<View pointerEvents="none" style=\{\{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,\s*zIndex: 1, borderWidth: 1/);
  expect(c).not.toMatch(/alignItems: 'stretch',\s*borderWidth: 1/);
});
