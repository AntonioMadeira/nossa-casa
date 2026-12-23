/**
 * A Agenda do computador é uma grelha da semana (1.43.0, 23/12/2026).
 *
 * Opção B de `design/agenda-grelha-semana.dc.html`. Com o conteúdo a crescer
 * até 1680 (1.41.3), a lista do telemóvel deixava 1200 px entre o nome do
 * evento e os detalhes. Isto prova:
 *   · as férias da escola chegam a QUALQUER semana que toquem, uma vez, com o
 *     dia em que acabam (`diasDaCasa({ cobrir })`) — sem isso, a semana de
 *     28/12 não tinha as férias que vão até 31/12;
 *   · sem `cobrir`, a lista de sempre não mudou;
 *   · o ecrã desenha sete colunas, faixas e um «Agendar» por dia — e já não
 *     a lista por secções nem a coluna lateral.
 */
const fs = require('fs');
const path = require('path');
const { diasDaCasa } = require('../src/calendario-da-casa');

const escola = (r) => r.filter(d => d.tipo === 'escola' && d.nome.startsWith('Férias do Natal'));
const base = { hoje: 'd2026-12-23', camadas: { nacionais: true, escola: true }, criancas: ['Léo', 'Mia'] };

describe('as férias chegam a todas as semanas que tocam (`cobrir`)', () => {
  it('na semana de hoje: uma vez, no primeiro dia da semana, com o fim', () => {
    const f = escola(diasDaCasa({ ...base, de: 'd2026-12-21', ate: 'd2026-12-27', cobrir: true }));
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ day: 'd2026-12-21', ate: 'd2026-12-31', quem: 'Léo e Mia' });
  });
  it('na semana seguinte também — e era aqui que faltavam', () => {
    const com = escola(diasDaCasa({ ...base, de: 'd2026-12-28', ate: 'd2027-01-03', cobrir: true }));
    expect(com).toHaveLength(1);
    expect(com[0]).toMatchObject({ day: 'd2026-12-28', ate: 'd2026-12-31' });
    expect(escola(diasDaCasa({ ...base, de: 'd2026-12-28', ate: 'd2027-01-03' }))).toHaveLength(0);
  });
  it('na semana em que começam: no dia em que começam', () => {
    const f = escola(diasDaCasa({ ...base, de: 'd2026-12-14', ate: 'd2026-12-20', cobrir: true }));
    expect(f).toHaveLength(1);
    expect(f[0].day).toBe('d2026-12-16');
  });
  it('sem `cobrir`, a lista do telemóvel fica como era: o primeiro dia e hoje', () => {
    const f = escola(diasDaCasa({ ...base, de: 'd2026-12-01', ate: 'd2026-12-31' }));
    expect(f.map(d => d.day)).toEqual(['d2026-12-16', 'd2026-12-23']);
  });
  it('o feriado de um dia não leva fim', () => {
    const natal = diasDaCasa({ ...base, de: 'd2026-12-21', ate: 'd2026-12-27', cobrir: true }).find(d => d.nome === 'Natal');
    expect(natal).toBeTruthy();
    expect(natal.ate).toBeUndefined();
  });
});

describe('o ecrã desenha a grelha', () => {
  const fonte = fs.readFileSync(path.join(__dirname, '..', 'src', 'desktop', 'Desktop.jsx'), 'utf8');
  const agenda = fonte.slice(fonte.indexOf('function AgendaDesktop'), fonte.indexOf('// ── A casca ──'));
  it('pede os dias da casa com `cobrir`', () => {
    expect(agenda).toMatch(/st\.diasDaCasaPara\(user, chaves\[0\], chaves\[6\], \{ cobrir: true \}\)/);
    const store = fs.readFileSync(path.join(__dirname, '..', 'src', 'store.jsx'), 'utf8');
    expect(store).toMatch(/diasDaCasa\(\{ de, ate, hoje: TODAY_KEY, camadas, criancas, escolar, cobrir \}\)/);
    expect(store).toMatch(/diaDaCasa: d\.tipo, \.\.\.\(d\.ate \? \{ ate: d\.ate \} : \{\}\)/);
  });
  it('uma faixa de N dias é uma View de `flex: N` — acaba onde acaba a coluna', () => {
    expect(agenda).toMatch(/flex: f - i \+ 1, paddingHorizontal: MEIO_INTERVALO/);
    expect(agenda).toMatch(/flex: 1, minWidth: 0, paddingHorizontal: MEIO_INTERVALO/);
    expect(agenda).toMatch(/marginHorizontal: -MEIO_INTERVALO/);
  });
  // Desde 1.54.0 (opção C, com a semana da A): sem «Livre», e o «Agendar»
  // só se desenha sob o rato ou o foco — mas o ALVO está sempre lá, e ocupa o
  // resto da coluna, para o tablet tocar no espaço vazio de um dia.
  it('cada dia tem o seu «Agendar», com 44 (INVARIANTE #5), que enche a coluna; e nada diz «Livre»', () => {
    expect(agenda).toMatch(/accessibilityLabel=\{`Agendar \$\{nomeDoDia\(d\)\}`\}\s+style=\{\(o\) => \(\{ minHeight: 44, flexGrow: 1,/);
    expect(agenda).toMatch(/const agendar = \(o\) => o\.hovered \|\| o\.focused \|\| o\.pressed;/);
    expect(agenda).toMatch(/\{\(o\) => agendar\(o\) \? \(<>/);
    expect(agenda).toMatch(/flexDirection: 'row', alignItems: 'stretch', minHeight: ALTURA_DA_SEMANA/);
    expect(agenda).not.toMatch(/>Livre<\/Text>/);
  });
  it('cada evento é um alvo de 44, que abre o evento — uma linha, um destino', () => {
    expect(agenda).toMatch(/onPress=\{\(\) => abrirEvento\(e\.id\)\} accessibilityRole="button" accessibilityLabel=\{`Abrir \$\{e\.title\}`\}\s+style=\{\(\{ pressed, hovered \}\) => \(\{ minHeight: 44,/);
  });
  it('já não é a lista por secções nem tem coluna lateral', () => {
    expect(agenda).not.toMatch(/<Seccao /);
    expect(agenda).not.toMatch(/<Pagina/);
    expect(agenda).not.toMatch(/Sem nada:/);
  });
  it('o «Quem» continua a filtrar os eventos, e não os dias da casa', () => {
    expect(agenda).toMatch(/allEvents\(\)\.filter\(e => podeVerEvento\(e, user, membros\) && vaiAo\(e, quem\)\)/);
  });
  it('sem cores inventadas: só tokens do tema e a cor do membro', () => {
    expect(agenda).not.toMatch(/#[0-9A-Fa-f]{3,8}\b/);
  });
});
