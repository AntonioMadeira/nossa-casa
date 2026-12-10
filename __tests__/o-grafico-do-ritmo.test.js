// O gráfico do ritmo do Painel (1.21.0), DESENHADO e não lido como texto.
//
// A demonstração corre sem servidor e por isso não tem despesas datadas: lá o
// Painel mostra a frase e não o gráfico. Esta prova é o sítio onde o gráfico
// se desenha com dados — uma série de dez dias num mês de 31.
const React = require('react');
const TestRenderer = require('react-test-renderer');
const { buildTheme } = require('../src/theme');
const { EUR } = require('../src/format');
const GraficoDoRitmo = require('../src/desktop/GraficoDoRitmo').default;

const SERIE = [520, 560, 610, 700, 840, 905, 1010, 1120, 1240, 1387];

function desenhar(props = {}) {
  const t = buildTheme('violet', false);
  let r;
  TestRenderer.act(() => {
    r = TestRenderer.create(React.createElement(GraficoDoRitmo,
      { t, serie: SERIE, dias: 31, orcamento: 1770, mes: 11, ...props }));
  });
  // A largura só chega pelo `onLayout`; sem ele o desenho não se faz.
  const caixa = r.root.findAll(n => typeof n.props.onLayout === 'function')[0];
  TestRenderer.act(() => { caixa.props.onLayout({ nativeEvent: { layout: { width: 700, height: 220 } } }); });
  return r;
}
const texto = (r) => JSON.stringify(r.toJSON());

describe('o gráfico do ritmo, desenhado', () => {
  it('uma linha de dez pontos, que acaba no gasto de hoje', () => {
    const r = desenhar();
    // O `findAll` devolve o componente e o elemento que ele desenha — os dois
    // com os mesmos `points`. Uma linha é um conjunto de pontos diferente.
    const linhas = [...new Set(r.root.findAll(n => n.props && typeof n.props.points === 'string').map(n => n.props.points))];
    expect(linhas.length).toBe(1);
    expect(linhas[0].trim().split(' ').length).toBe(10);
    expect(texto(r)).toContain(EUR(1387));
  });

  it('a régua do orçamento diz o orçamento', () => {
    expect(texto(desenhar())).toContain(`orçamento ${EUR(1770)}`);
  });

  it('a linha de cima diz o de hoje — e o de um dia por onde o rato passa', () => {
    const r = desenhar();
    expect(texto(r)).toContain(`Hoje, 10/12 · gasto ${EUR(1387)}`);
    const dias = r.root.findAll(n => typeof n.props.onHoverIn === 'function');
    expect(dias.length).toBe(31);
    TestRenderer.act(() => { dias[3].props.onHoverIn(); });
    expect(texto(r)).toContain(`04/12 · gasto ${EUR(700)}`);
    TestRenderer.act(() => { dias[20].props.onHoverIn(); });
    expect(texto(r)).toContain('21/12 · ainda não chegou');
  });

  it('a tabela abre-se e tem um dia por linha', () => {
    const r = desenhar();
    const botao = r.root.findAll(n => n.props.accessibilityLabel === 'Ver em tabela' && typeof n.props.onPress === 'function')[0];
    TestRenderer.act(() => { botao.props.onPress(); });
    expect(texto(r)).toContain(EUR(560));
    expect(texto(r)).toContain('Esconder a tabela');
  });
});
