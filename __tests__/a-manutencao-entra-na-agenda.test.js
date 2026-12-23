/**
 * A manutenção de um equipamento entra na Agenda.
 * ============================================================================
 *
 * 23/12/2026, opção B de `design/manutencao-na-agenda.dc.html` («avança com a
 * B, agendar cria um evento»). Antes, «Agendar manutenção» guardava um texto e
 * uma data «a fazer até» na ficha do equipamento, e a Agenda não a via — nem a
 * Google Calendar, para onde vai tudo o que a casa agenda (decisão de 06/09).
 *
 * Agora agendar cria um EVENTO ligado ao equipamento (`equipId` na loja,
 * `eventos.equipamento` no servidor), e a ficha lê a manutenção DELE. Uma
 * fonte só: mudar a hora na Agenda muda-a na ficha, apagar o evento devolve a
 * ficha a «sem manutenção», remover o equipamento leva o evento.
 *
 * O servidor prova-se a correr em `provar-agenda-e-tarefas.mjs` (a cascata) e
 * em `provar-relacoes-ancoradas.mjs` (a âncora à casa, ao criar e ao alterar).
 */
const fs = require('fs');
const path = require('path');
const React = require('react');
const TestRenderer = require('react-test-renderer');

const { StoreProvider, useStore } = require('../src/store');
const { TODAY_KEY, dkey, TODAY } = require('../src/format');
const M = require('../src/manutencao');

const RAIZ = path.join(__dirname, '..');
const ler = (p) => fs.readFileSync(path.join(RAIZ, p), 'utf8');
const semComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/[^\n]*/gm, '');

const daqui = (dias) => { const d = new Date(TODAY.y, TODAY.m, TODAY.d + dias); return dkey(d.getFullYear(), d.getMonth(), d.getDate()); };

const montar = () => {
  let api = null;
  const Sonda = () => { api = useStore(); return null; };
  TestRenderer.act(() => { TestRenderer.create(React.createElement(StoreProvider, null, React.createElement(Sonda))); });
  return () => api;
};
const agir = (f) => { let r; TestRenderer.act(() => { r = f(); }); return r; };

describe('as decisões, puras', () => {
  const caldeira = { id: 'cald', idServidor: 'srv-cald', name: 'Caldeira Vulcano', maint: '', maintDate: '' };

  test('o título é «tipo · equipamento», e o tipo lê-se de volta', () => {
    expect(M.tituloDaManutencao('Revisão', 'Caldeira Vulcano')).toBe('Revisão · Caldeira Vulcano');
    expect(M.tipoDoTitulo('Revisão · Caldeira Vulcano', 'Caldeira Vulcano')).toBe('Revisão');
    // Mudado na Agenda: mostra-se o que lá está.
    expect(M.tipoDoTitulo('Vem o técnico', 'Caldeira Vulcano')).toBe('Vem o técnico');
  });

  test('os três tipos do ecrã 24 da especificação', () => {
    expect(M.TIPOS_DE_MANUTENCAO).toEqual(['Revisão', 'Limpeza', 'Assistência técnica']);
  });

  test('o evento liga-se pelo id local OU pelo do servidor', () => {
    const evs = [{ id: 'a', equipId: 'cald' }, { id: 'b', equipId: 'srv-cald' }, { id: 'c', equipId: 'outro' }, { id: 'd' }];
    expect(M.eventosDoEquipamento(caldeira, evs).map(e => e.id)).toEqual(['a', 'b']);
  });

  test('a ficha mostra o PRÓXIMO evento ligado, e não um que já passou', () => {
    const evs = [
      { id: 'velho', equipId: 'cald', day: daqui(-3), time: '09:00', title: 'Limpeza · Caldeira Vulcano' },
      { id: 'longe', equipId: 'cald', day: daqui(40), time: '', title: 'Revisão · Caldeira Vulcano' },
      { id: 'perto', equipId: 'cald', day: daqui(5), time: '10:00', title: 'Revisão · Caldeira Vulcano' },
    ];
    const m = M.manutencaoDoEquipamento({ equip: { ...caldeira, maint: 'trazer o livrete' }, eventos: evs, hoje: TODAY_KEY });
    expect(m).toMatchObject({ naAgenda: true, tipo: 'Revisão', dia: daqui(5), hora: '10:00', notas: 'trazer o livrete' });
    expect(m.evento.id).toBe('perto');
  });

  test('a antiga «a fazer até» só conta com data; o texto sozinho são notas', () => {
    expect(M.manutencaoDoEquipamento({ equip: { ...caldeira, maint: 'Revisão anual', maintDate: '14/01/2027' }, eventos: [], hoje: TODAY_KEY }))
      .toEqual({ naAgenda: false, tipo: 'Revisão anual', ate: '14/01/2027' });
    expect(M.manutencaoDoEquipamento({ equip: { ...caldeira, maint: 'só notas' }, eventos: [], hoje: TODAY_KEY })).toBeNull();
    expect(M.manutencaoDoEquipamento({ equip: caldeira, eventos: [], hoje: TODAY_KEY })).toBeNull();
  });

  test('as linhas: a curta da lista e a da ficha', () => {
    const m = { naAgenda: true, tipo: 'Revisão', dia: 'd2027-01-14', hora: '10:00', notas: '' };
    expect(M.linhaDaManutencao(m)).toMatch(/^Revisão · \S+ 14\/01 às 10:00$/);
    expect(M.quandoDaManutencao(m)).toBe('14/01/2027 às 10:00 · na Agenda');
    expect(M.linhaDaManutencao({ naAgenda: false, tipo: 'Revisão anual', ate: '14/01/2027' })).toBe('Revisão anual · até 14/01/2027');
    expect(M.quandoDaManutencao({ ...m, hora: '' })).toBe('14/01/2027 · na Agenda');
  });
});

describe('na loja, de ponta a ponta', () => {
  const caldeiraDe = (loja) => loja().allEquip().find(e => e.id === 'cald');

  test('agendar cria UM evento na Agenda, ligado ao equipamento, e a ficha lê-o', () => {
    const loja = montar();
    const antes = loja().allEvents().length;
    agir(() => loja().agendarManutencao('cald', { tipo: 'Revisão', day: daqui(10), time: '10:00', visibilidade: 'familia', notas: 'trazer o livrete' }, 'Rita'));
    const novos = loja().allEvents().filter(e => e.equipId === 'cald');
    expect(loja().allEvents().length).toBe(antes + 1);
    expect(novos).toHaveLength(1);
    expect(novos[0]).toMatchObject({ title: 'Revisão · Caldeira Vulcano 24 kW', day: daqui(10), time: '10:00',
      owner: 'Rita', visibilidade: 'familia', who: 'Rita · manutenção agendada' });
    const m = loja().manutencaoDe(caldeiraDe(loja), 'Tomás');
    expect(m).toMatchObject({ naAgenda: true, tipo: 'Revisão', dia: daqui(10), notas: 'trazer o livrete' });
    // A data antiga limpa-se: a data passa a ser a do evento.
    expect(caldeiraDe(loja).maintDate || '').toBe('');
  });

  test('agendar outra vez ALTERA o evento que está à frente, e não põe um segundo', () => {
    const loja = montar();
    agir(() => loja().agendarManutencao('cald', { tipo: 'Revisão', day: daqui(10), time: '10:00', visibilidade: 'familia', notas: '' }, 'Rita'));
    agir(() => loja().agendarManutencao('cald', { tipo: 'Limpeza', day: daqui(12), time: '', visibilidade: 'adultos', notas: '' }, 'Rita'));
    const ligados = loja().allEvents().filter(e => e.equipId === 'cald');
    expect(ligados).toHaveLength(1);
    expect(ligados[0]).toMatchObject({ title: 'Limpeza · Caldeira Vulcano 24 kW', day: daqui(12), visibilidade: 'adultos' });
  });

  test('mudar a hora na Agenda muda-a na ficha', () => {
    const loja = montar();
    const id = agir(() => loja().agendarManutencao('cald', { tipo: 'Revisão', day: daqui(10), time: '10:00', visibilidade: 'familia', notas: '' }, 'Rita'));
    agir(() => loja().editarEvento(id, { time: '15:30' }));
    expect(loja().manutencaoDe(caldeiraDe(loja), 'Rita').hora).toBe('15:30');
  });

  test('«Só eu» não aparece na ficha do outro adulto (INVARIANTE #3)', () => {
    const loja = montar();
    agir(() => loja().agendarManutencao('cald', { tipo: 'Revisão', day: daqui(10), time: '', visibilidade: 'so-eu', notas: '' }, 'Rita'));
    expect(loja().manutencaoDe(caldeiraDe(loja), 'Rita')).toMatchObject({ naAgenda: true });
    expect(loja().manutencaoDe(caldeiraDe(loja), 'Tomás')).toBeNull();
  });

  test('apagar o evento na Agenda devolve a ficha a «sem manutenção»', () => {
    const loja = montar();
    const id = agir(() => loja().agendarManutencao('cald', { tipo: 'Revisão', day: daqui(10), time: '', visibilidade: 'familia', notas: 'x' }, 'Rita'));
    agir(() => loja().removerEvento(id));
    expect(loja().manutencaoDe(caldeiraDe(loja), 'Rita')).toBeNull();
  });

  test('remover o equipamento leva a manutenção da Agenda', () => {
    const loja = montar();
    agir(() => loja().agendarManutencao('cald', { tipo: 'Revisão', day: daqui(10), time: '', visibilidade: 'familia', notas: '' }, 'Rita'));
    agir(() => loja().removeEquip('cald'));
    expect(loja().allEvents().filter(e => e.equipId === 'cald')).toHaveLength(0);
  });

  test('sem dia, não agenda nada', () => {
    const loja = montar();
    const antes = loja().allEvents().length;
    expect(agir(() => loja().agendarManutencao('cald', { tipo: 'Revisão', day: '', time: '', visibilidade: 'familia' }, 'Rita'))).toBeNull();
    expect(loja().allEvents().length).toBe(antes);
  });
});

describe('o que liga as pontas — lido no código', () => {
  const sync = semComentarios(ler('src/sync.js'));
  const store = semComentarios(ler('src/store.jsx'));

  test('o evento sobe com o `equipamento` (o id do servidor) e desce como `equipId`', () => {
    expect(store).toMatch(/equipamento:\s*equipId\s*\?\s*equipNoServidor\(equipId\)\s*:\s*null/);
    expect(sync).toMatch(/equipamento:\s*equipamento\s*\|\|\s*null/);
    expect(sync).toMatch(/e\.equipamento\s*\?\s*\{\s*equipId:\s*e\.equipamento\s*\}/);
  });

  test('o campo está nos TRÊS sítios do servidor: base nova, casa a andar e migração', () => {
    expect(ler('db/pocketbase/criar-colecoes.mjs')).toMatch(/rel\('equipamento', ids\.equipamentos, \{ cascadeDelete: true \}\)/);
    expect(ler('db/pocketbase/acrescentar-campos.mjs')).toMatch(/\['eventos', 'equipamento', \{ type: 'relation', alvo: 'equipamentos', maxSelect: 1, cascadeDelete: true \}\]/);
    expect(fs.existsSync(path.join(RAIZ, 'db/pocketbase/pb_migrations/1794200000_eventos_equipamento.js'))).toBe(true);
  });

  test('nenhum ecrã lê a data antiga diretamente — todos passam pelo `manutencaoDe`', () => {
    for (const f of ['src/screens/Equipamentos.jsx', 'src/sheets/FichaEquipamento.jsx']) {
      expect(semComentarios(ler(f))).not.toMatch(/\.maintDate\b/);
    }
  });
});
