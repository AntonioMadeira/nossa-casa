/**
 * A data que já passou avisa (02/12/2026).
 *
 * A «Consulta Otorrino» foi marcada para 03/11 em vez de 03/12, e nada disse
 * que o dia já tinha passado — ficou na agenda no passado e teve de ser
 * refeita. O `CampoData` ganhou `avisoSePassou`: a legenda por baixo do campo
 * diz-o, na cor de aviso. É um aviso e não um bloqueio.
 */
const React = require('react');
const TestRenderer = require('react-test-renderer');
const fs = require('fs');
const path = require('path');
const CampoData = require('../src/CampoData').default;
const { buildTheme } = require('../src/theme');
const { TODAY_KEY } = require('../src/format');

const t = buildTheme('violet', false);

const chaveMais = (dias) => {
  const [y, m, d] = TODAY_KEY.slice(1).split('-').map(Number);
  const x = new Date(y, m - 1, d + dias);
  return `d${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};

// O texto todo do campo, junto — a legenda vive num <Text> por baixo.
const textoDe = (props) => {
  let r = null;
  TestRenderer.act(() => {
    r = TestRenderer.create(React.createElement(CampoData, { t, onChange: () => {}, ...props }));
  });
  const junta = (n) => {
    if (n === null || n === undefined || n === false) return '';
    if (typeof n === 'string' || typeof n === 'number') return String(n);
    if (Array.isArray(n)) return n.map(junta).join(' ');
    return junta(n.children);
  };
  return junta(r.toJSON());
};

describe('a data que já passou avisa', () => {
  it('ontem, com o aviso ligado, diz que já passou', () => {
    expect(textoDe({ valor: chaveMais(-1), avisoSePassou: true })).toMatch(/esta data já passou/);
  });

  it('hoje e amanhã não avisam — sem hora, hoje ainda não passou', () => {
    expect(textoDe({ valor: TODAY_KEY, avisoSePassou: true })).not.toMatch(/já passou/);
    expect(textoDe({ valor: chaveMais(1), avisoSePassou: true })).not.toMatch(/já passou/);
  });

  it('com hora, conta o instante: hoje às 00:01 já passou', () => {
    const txt = textoDe({ valor: TODAY_KEY, hora: '00:01', onHora: () => {}, avisoSePassou: true });
    // Só falha se o teste correr no primeiro minuto do dia.
    if (new Date().getHours() > 0 || new Date().getMinutes() > 1) expect(txt).toMatch(/já passou/);
  });

  it('a frase pode ser a do sítio — a da tarefa diz o que acontece', () => {
    expect(textoDe({ valor: chaveMais(-1), avisoSePassou: 'esta hora já passou: x.' })).toMatch(/esta hora já passou: x\./);
  });

  it('⚠ sem o aviso ligado, uma data passada não diz nada — a data de compra É no passado', () => {
    expect(textoDe({ valor: chaveMais(-30) })).not.toMatch(/já passou/);
  });

  it('está ligado onde a data é de uma coisa que vai acontecer', () => {
    const ler = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
    const saude = ler('src/screens/Saude.jsx');
    expect(saude).toMatch(/valor=\{chaveDeDMY\(form\.date\)\} avisoSePassou/);      // marcar consulta
    expect(saude).toMatch(/valor=\{chaveDeDMY\(quando\.date\)\} avisoSePassou/);    // alterar consulta
    expect(ler('src/sheets/NovoEvento.jsx')).toMatch(/valor=\{form\.day\} avisoSePassou/);
    expect(ler('src/sheets/NovaTarefa.jsx')).toMatch(/avisoSePassou="esta hora já passou/);
    expect(ler('src/screens/Tarefas.jsx')).toMatch(/avisoSePassou="esta hora já passou/);
  });
});
