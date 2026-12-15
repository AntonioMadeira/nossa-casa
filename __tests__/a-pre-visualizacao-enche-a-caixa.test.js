/**
 * A PRÉ-VISUALIZAÇÃO DE UM PDF ENCHE A CAIXA (15/12/2026)
 *
 * A moldura tinha 2200 px de altura fixa e era filha de uma coluna flex: o
 * navegador encolhia-a para a caixa (428) ANTES da escala, e num telemóvel de
 * 402 px (escala 0,49) o papel ocupava 209 px — um terço da caixa, e o resto
 * vazio. Medido no navegador ao mostrar o «PDF com texto» ao dono da casa; o
 * defeito era das cinco pré-visualizações, não desse documento.
 *
 * A altura passa a ser a da caixa desfeita a escala, e a moldura não encolhe.
 */
const fs = require('fs');
const path = require('path');
const { alturaDaMoldura } = require('../src/PreVisualizarPDF');

const codigo = fs.readFileSync(path.join(__dirname, '..', 'src', 'PreVisualizarPDF.jsx'), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');

describe('a moldura da pré-visualização', () => {
  it('depois da escala, enche a caixa de 430 à justa — no telemóvel e no computador', () => {
    for (const largura of [355, 370, 600, 760]) {
      const escala = largura / 760;
      const visivel = alturaDaMoldura(escala) * escala;
      expect(visivel).toBeGreaterThanOrEqual(430);
      expect(visivel).toBeLessThan(432);
    }
  });

  it('sem largura medida, não desenha nada', () => {
    expect(alturaDaMoldura(0)).toBe(0);
  });

  it('⚠ a moldura não encolhe, e a altura vem da escala — não de um número fixo', () => {
    const estilo = codigo.slice(codigo.indexOf("React.createElement('iframe'"));
    const bloco = estilo.slice(0, estilo.indexOf('}) : null}'));
    expect(bloco).toMatch(/height: alturaDaMoldura\(escala\)/);
    expect(bloco).toMatch(/flexShrink: 0/);
    expect(codigo).not.toMatch(/ALTURA_DA_MOLDURA/);
  });
});
