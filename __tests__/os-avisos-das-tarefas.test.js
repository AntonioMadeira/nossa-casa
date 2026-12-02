/**
 * Os avisos das tarefas (02/12/2026).
 *
 * «O 7 implementa, mas tem de ser possível configurar os avisos (1 h antes,
 * 2, 3…).» Uma tarefa de uma vez com prazo entra na agenda Google de quem a
 * criou, com os avisos que essa pessoa escolheu no Perfil; quem avisa é a app
 * do Google Calendar. Aqui: a forma dos avisos que vai à Google, e que cada
 * peça está ligada onde tem de estar.
 */
const fs = require('fs');
const path = require('path');
const { lembretes, tarefaParaGoogle } = require('../src/agenda-google');

const ler = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

describe('os avisos que vão à Google', () => {
  it('um aviso por minuto escolhido, como «popup»', () => {
    expect(lembretes([60, 1440])).toEqual({ reminders: { useDefault: false,
      overrides: [{ method: 'popup', minutes: 60 }, { method: 'popup', minutes: 1440 }] } });
  });

  it('⚠ no máximo cinco — o que a Google aceita — e sem repetidos', () => {
    const r = lembretes([60, 60, 120, 180, 360, 720, 1440]);
    expect(r.reminders.overrides.map(o => o.minutes)).toEqual([60, 120, 180, 360, 720]);
  });

  it('uma lista vazia quer dizer «sem avisos», e não os da agenda', () => {
    expect(lembretes([])).toEqual({ reminders: { useDefault: false, overrides: [] } });
  });

  it('sem lista, não se manda nada — a Google usa os da agenda', () => {
    expect(lembretes(undefined)).toEqual({});
  });
});

describe('a tarefa que vai à Google', () => {
  const quadro = { 'António': { kid: false, email: 'a@x.pt' }, Bruna: { kid: false, email: 'b@x.pt' }, 'Léo': { kid: true } };
  const t = { title: 'Comprar a prenda', who: 'Bruna', dueKey: 'd2026-12-05', dueTime: '18:00' };

  it('à hora marcada, marcada como tarefa, com os avisos de quem a criou', () => {
    const c = tarefaParaGoogle(t, { eu: 'António', quadro, avisos: [60, 180] });
    expect(c).toMatchObject({ titulo: 'Tarefa · Comprar a prenda', dia: 'd2026-12-05', hora: '18:00',
      marca: 'tarefa', avisos: [60, 180] });
  });

  it('o adulto a quem foi atribuída é convidado; uma criança não', () => {
    expect(tarefaParaGoogle(t, { eu: 'António', quadro }).convidados).toEqual(['b@x.pt']);
    expect(tarefaParaGoogle({ ...t, who: 'Léo' }, { eu: 'António', quadro }).convidados).toEqual([]);
    expect(tarefaParaGoogle({ ...t, who: 'António' }, { eu: 'António', quadro }).convidados).toEqual([]);
  });

  it('⚠ uma tarefa «Só eu» não convida ninguém', () => {
    expect(tarefaParaGoogle({ ...t, vis: 'so-eu' }, { eu: 'António', quadro }).convidados).toEqual([]);
  });
});

describe('e as peças estão ligadas', () => {
  it('o servidor guarda os avisos de cada um, nos três sítios', () => {
    expect(ler('db/pocketbase/criar-colecoes.mjs')).toMatch(/json\('avisos_tarefas'/);
    expect(ler('db/pocketbase/acrescentar-campos.mjs')).toMatch(/\['preferencias', 'avisos_tarefas'/);
    expect(ler('db/pocketbase/pb_migrations/1792800000_avisos_tarefas.js')).toMatch(/avisos_tarefas/);
  });

  it('o Perfil deixa escolher 1 h, 2 h, 3 h… e a preferência sobe', () => {
    const perfil = ler('src/screens/Perfil.jsx');
    expect(perfil).toMatch(/\[60, '1 h'\], \[120, '2 h'\], \[180, '3 h'\]/);
    expect(ler('src/store.jsx')).toMatch(/avisosTarefas: Array\.isArray\(n\.avisos\)/);
    expect(ler('src/sync.js')).toMatch(/linha\.avisos_tarefas = /);
  });

  it('⚠ a tarefa vai marcada, e a importação não a traz de volta como evento', () => {
    expect(ler('src/agenda-google.js')).toMatch(/marca: 'tarefa'/);
    expect(ler('src/store.jsx')).toMatch(/tarefaParaGoogle\(t, \{ eu, quadro, avisos: avisosDasTarefas\(\) \}\)/);
    expect(ler('src/pocketbase.js')).toMatch(/extendedProperties: \{ private: \{ nossaCasa: marca \} \}/);
    expect(ler('src/sheets/ImportarGoogle.jsx')).toMatch(/!e\.daNossaCasa/);
  });
});
