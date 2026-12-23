/**
 * A Agenda do computador vê o mês (1.47.0, 23/12/2026).
 *
 * Opção A de `design/agenda-ver-mes-no-computador.dc.html`: um alternador
 * «Semana · Mês» no cabeçalho. Decisão do dono da casa, ao ver o desenho:
 * «os quadrados do dia devem ter o mesmo tamanho e o texto é que se deve
 * ajustar». Isto prova:
 *   · a grelha começa à segunda, acaba ao domingo, e tem 5 ou 6 semanas;
 *   · tocar num dia abre a semana CERTA, também noutro ano;
 *   · cada célula tem a mesma largura (`flex: 1, minWidth: 0`) e a mesma
 *     altura (fixa, com `overflow: 'hidden'`), e cada linha corta-se numa só;
 *   · a célula é UM alvo (erro #6): nenhum evento é tocável dentro dela;
 *   · a escolha fica neste aparelho (`agendaEmMes`, 'local').
 *
 * Medido no navegador a 1440 e a 1920: as 31 células de dezembro com
 * 149,7 e 218,3 px de largura, todas iguais, todas com 132 de altura.
 */
const fs = require('fs');
const path = require('path');
const { grelhaDoMes, semanasEntre, segundaDe } = require('../src/desktop/mesDaAgenda');
const { diasDaCasa } = require('../src/calendario-da-casa');

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

describe('a grelha do mês', () => {
  it('dezembro de 2026 começa na segunda 30/11 e acaba no domingo 03/01: cinco semanas', () => {
    const g = grelhaDoMes(2026, 11);
    expect(g.nSemanas).toBe(5);
    expect(iso(g.celulas[0])).toBe('2026-11-30');
    expect(iso(g.celulas[g.celulas.length - 1])).toBe('2027-01-03');
  });
  it('um mês de 31 dias que começa ao sábado precisa de seis semanas (agosto de 2026)', () => {
    const g = grelhaDoMes(2026, 7);
    expect(g.nSemanas).toBe(6);
    expect(g.celulas).toHaveLength(42);
  });
  it('um fevereiro de 28 dias que começa à segunda cabe em quatro (2027)', () => {
    expect(grelhaDoMes(2027, 1).nSemanas).toBe(4);
  });
  it('todas as semanas começam à segunda e todos os dias do mês lá estão, uma vez', () => {
    for (let m = 0; m < 24; m++) {
      const g = grelhaDoMes(2026, m);
      for (let w = 0; w < g.nSemanas; w++) expect(g.celulas[w * 7].getDay()).toBe(1);
      const doMes = g.celulas.filter(d => d.getMonth() === g.mes);
      expect(doMes).toHaveLength(new Date(g.ano, g.mes + 1, 0).getDate());
      expect(doMes[0].getDate()).toBe(1);
    }
  });
  it('o mês 12 é janeiro do ano seguinte, e o −1 é dezembro do anterior', () => {
    expect(grelhaDoMes(2026, 12)).toMatchObject({ ano: 2027, mes: 0 });
    expect(grelhaDoMes(2026, -1)).toMatchObject({ ano: 2025, mes: 11 });
  });
});

describe('tocar num dia abre a semana desse dia', () => {
  const hoje = new Date(2026, 11, 23);
  it('na semana de hoje: zero', () => {
    expect(semanasEntre(hoje, new Date(2026, 11, 21))).toBe(0);
    expect(semanasEntre(hoje, new Date(2026, 11, 27))).toBe(0);
  });
  it('para trás e para a frente, a atravessar o ano', () => {
    expect(semanasEntre(hoje, new Date(2026, 11, 9))).toBe(-2);
    expect(semanasEntre(hoje, new Date(2027, 0, 4))).toBe(2);
  });
  it('a mudança de hora não tira nem põe uma semana (março e outubro)', () => {
    expect(semanasEntre(new Date(2027, 2, 22), new Date(2027, 2, 29))).toBe(1);
    expect(semanasEntre(new Date(2027, 9, 25), new Date(2027, 9, 31))).toBe(0);
    expect(semanasEntre(new Date(2027, 9, 25), new Date(2027, 10, 1))).toBe(1);
  });
  it('a segunda de um domingo é a do dia anterior à semana, não a seguinte', () => {
    expect(iso(segundaDe(new Date(2026, 11, 27)))).toBe('2026-12-21');
  });
});

describe('as férias têm um nome curto, para a faixa do mês', () => {
  it('o nome longo leva o «até»; o curto não', () => {
    const f = diasDaCasa({ hoje: 'd2026-12-23', camadas: { escola: true }, criancas: ['Léo'],
      de: 'd2026-12-01', ate: 'd2026-12-31', cobrir: true }).find(d => d.tipo === 'escola' && d.ate);
    expect(f.nome).toMatch(/ · até /);
    expect(f.curto).toBe(f.nome.split(' · até ')[0]);
  });
});

describe('o ecrã', () => {
  const fonte = fs.readFileSync(path.join(__dirname, '..', 'src', 'desktop', 'Desktop.jsx'), 'utf8');
  const agenda = fonte.slice(fonte.indexOf('function AgendaDesktop'), fonte.indexOf('// ── A casca ──'));
  const mes = agenda.slice(agenda.indexOf('{emMes ? (\n'), agenda.indexOf(') : (\n      <View style={{ marginHorizontal: -MEIO_INTERVALO'));
  it('o alternador «Semana · Mês» está no cabeçalho e guarda-se no estado', () => {
    expect(agenda).toMatch(/<Segmented t=\{t\} options=\{\[\{ value: 'semana', label: 'Semana' \}, \{ value: 'mes', label: 'Mês' \}\]\}/);
    expect(agenda).toMatch(/set\(\{ agendaEmMes: v === 'mes' \}\)/);
  });
  it('cada célula tem a mesma largura e a mesma altura, e corta o que não cabe', () => {
    expect(mes.length).toBeGreaterThan(500);
    expect(mes).toMatch(/flex: 1, minWidth: 0, height: ALTURA_DO_DIA/);
    expect(mes).toMatch(/style=\{\(\{ pressed, hovered \}\) => \(\{ height: ALTURA_DO_DIA, padding: S\.md, gap: S\.xs, overflow: 'hidden'/);
    expect(mes).not.toMatch(/minHeight: ALTURA_DO_DIA/);
    // Cada texto de evento e de faixa cabe numa linha.
    const textos = mes.match(/<Text [^>]*>\s*\{(?:e\.time|e\.curto)/g) || [];
    const linhas = mes.match(/<Text key=\{e\.id\} numberOfLines=\{1\}|<Text numberOfLines=\{1\} style=\{\{ flex: 1, minWidth: 0/g) || [];
    expect(linhas.length).toBe(2);
    expect(textos.length).toBeLessThanOrEqual(linhas.length);
  });
  it('o dia é UM alvo, que abre a semana: nenhum evento é tocável dentro dele (erro #6)', () => {
    expect((mes.match(/<Pressable /g) || []).length).toBe(1);
    expect(mes).toMatch(/onPress=\{\(\) => abrirSemanaDe\(d\)\}/);
    expect(mes).toMatch(/abrir a semana`\}/);
    expect(mes).not.toMatch(/abrirEvento/);
  });
  it('o que não cabe vira «+N», e a conta inclui as faixas a mais', () => {
    // Desde 1.51.1 cabem DUAS da casa (o feriado e as férias), e o resto conta as que sobram.
    expect(mes).toMatch(/const resto = evs\.length - vistos\.length \+ casa\.length - faixasDoDia\.length;/);
    expect(mes).toMatch(/`\+\$\{resto\}`/);
  });
  it('sem cores inventadas: só tokens do tema e a cor do membro', () => {
    expect(mes).not.toMatch(/#[0-9A-Fa-f]{3,8}\b/);
  });
});

describe('a escolha fica neste aparelho', () => {
  it('`agendaEmMes` é um dado com valor de origem e não sobe para o servidor', () => {
    const store = fs.readFileSync(path.join(__dirname, '..', 'src', 'store.jsx'), 'utf8');
    expect(store).toMatch(/'agendaEmMes',/);
    expect((store.match(/agendaEmMes: false,/g) || []).length).toBe(2);
    const { O_QUE_SOBE } = require('../src/o-que-sobe');
    expect(O_QUE_SOBE.agendaEmMes[0]).toBe('local');
  });
});
