/**
 * A tarefa de uma vez conclui-se à hora marcada e vai para o arquivo (02/12/2026).
 *
 * «Uma tarefa pode ter agendamento data e hora para conclusão. Se não for
 * alterada é dada como concluída. Vai para arquivo clicando num ícone ou
 * passado 24 h.» Decisões do dono da casa: só as tarefas de uma vez; uma de
 * criança com pontos fica «a aguardar confirmação»; as 24 h contam da conclusão.
 * Desenho em `design/tarefa-conclui-e-arquiva.dc.html`.
 *
 * O estado é CALCULADO (`estadoDaTarefa`), por isso prova-se com o relógio na
 * mão: o mesmo estado da loja, perguntado a horas diferentes.
 */
const React = require('react');
const TestRenderer = require('react-test-renderer');
const { StoreProvider, useStore } = require('../src/store');
const { TODAY_KEY } = require('../src/format');

const loja = () => {
  let api = null;
  const Sonda = () => { api = useStore(); return null; };
  TestRenderer.act(() => {
    TestRenderer.create(React.createElement(StoreProvider, null, React.createElement(Sonda)));
  });
  return () => api;
};

// Hoje às hh:mm, e hoje + n dias, como Date local — a hora da tarefa é local.
const hoje = (hh, mm = 0, dias = 0) => {
  const [y, m, d] = TODAY_KEY.slice(1).split('-').map(Number);
  return new Date(y, m - 1, d + dias, hh, mm);
};
const criar = (l, campos) => {
  let id = null;
  TestRenderer.act(() => { id = l().criarTarefa({ urg: 1, recur: 'Uma vez', ...campos }); });
  return id;
};
const tarefa = (l, id) => l().allTasks().find(x => x.id === id);

describe('a tarefa de uma vez conclui-se à hora marcada', () => {
  it('antes da hora está por fazer; à hora, sem ninguém lhe mexer, está concluída', () => {
    const l = loja();
    const id = criar(l, { title: 'Comprar a prenda', who: 'Rita', pts: 0, dueKey: TODAY_KEY, dueTime: '18:00' });
    const antes = l().estadoDaTarefa(tarefa(l, id), hoje(17, 0));
    expect(antes.concluida).toBe(false);
    const depois = l().estadoDaTarefa(tarefa(l, id), hoje(18, 5));
    expect(depois.concluida).toBe(true);
    expect(depois.auto).toBe(true);
    expect(depois.concluidaEm.getHours()).toBe(18);
  });

  it('⚠ a de uma criança COM pontos fica à espera de um adulto — e não conta como feita', () => {
    const l = loja();
    const id = criar(l, { title: 'Arrumar o quarto', who: 'Léo', pts: 2, dueKey: TODAY_KEY, dueTime: '18:00' });
    const e = l().estadoDaTarefa(tarefa(l, id), hoje(18, 5));
    expect(e.aguarda).toBe(true);
    expect(e.concluida).toBe(false);
    expect(e.arquivada).toBe(false);
  });

  it('a de uma criança SEM pontos conclui-se, como as outras', () => {
    const l = loja();
    const id = criar(l, { title: 'Ler um livro', who: 'Léo', pts: 0, dueKey: TODAY_KEY, dueTime: '18:00' });
    expect(l().estadoDaTarefa(tarefa(l, id), hoje(18, 5)).concluida).toBe(true);
  });

  it('⚠ uma tarefa que se REPETE não entra nisto', () => {
    const l = loja();
    const id = criar(l, { title: 'Lixo', who: 'Rita', pts: 0, recur: 'Todos os dias', dueKey: TODAY_KEY, dueTime: '18:00' });
    const e = l().estadoDaTarefa(tarefa(l, id), hoje(18, 5, 2));
    expect(e.concluida).toBe(false);
    expect(e.arquivada).toBe(false);
  });

  it('sem prazo, não se conclui sozinha', () => {
    const l = loja();
    const id = criar(l, { title: 'Ligar ao canalizador', who: 'Rita', pts: 0 });
    expect(l().estadoDaTarefa(tarefa(l, id), hoje(23, 0, 5)).concluida).toBe(false);
  });
});

describe('e vai para o arquivo — 24 h depois de concluída, ou já, pelo ícone', () => {
  it('fica 24 h na lista, e depois está arquivada', () => {
    const l = loja();
    const id = criar(l, { title: 'Comprar a prenda', who: 'Rita', pts: 0, dueKey: TODAY_KEY, dueTime: '18:00' });
    expect(l().estadoDaTarefa(tarefa(l, id), hoje(17, 0, 1)).arquivada).toBe(false);   // amanhã 17:00
    expect(l().estadoDaTarefa(tarefa(l, id), hoje(18, 5, 1)).arquivada).toBe(true);    // amanhã 18:05
  });

  it('o ícone arquiva já, mesmo sem prazo', () => {
    const l = loja();
    const id = criar(l, { title: 'Ligar ao canalizador', who: 'Rita', pts: 0 });
    TestRenderer.act(() => { l().arquivarTarefa(id, true); });
    expect(l().estadoDaTarefa(tarefa(l, id)).arquivada).toBe(true);
  });

  it('⚠ tirar do arquivo segura-a cá fora — as 24 h não a levam de volta', () => {
    const l = loja();
    const id = criar(l, { title: 'Comprar a prenda', who: 'Rita', pts: 0, dueKey: TODAY_KEY, dueTime: '18:00' });
    expect(l().estadoDaTarefa(tarefa(l, id), hoje(18, 5, 2)).arquivada).toBe(true);
    TestRenderer.act(() => { l().arquivarTarefa(id, false); });
    expect(l().estadoDaTarefa(tarefa(l, id), hoje(18, 5, 2)).arquivada).toBe(false);
    TestRenderer.act(() => { l().arquivarTarefa(id, true); });
    expect(l().estadoDaTarefa(tarefa(l, id), hoje(18, 5, 2)).arquivada).toBe(true);
  });
});
