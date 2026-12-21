// A semana de uma criança revê-se de uma vez (21/12/2026, proposta 5 de
// `design/o-que-o-mercado-faz-dezembro-2.dc.html`).
const fs = require('fs');
const path = require('path');
import { semanaDe, pedeRevisao, ultimosSeteDias } from '../src/semana-da-crianca';

const ler = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

const tarefas = [
  { id: 1, idServidor: 'a', who: 'Léo', title: 'Fazer a cama', pts: 2, recur: 'Todos os dias' },
  { id: 2, idServidor: 'b', who: 'Léo', title: 'Pôr a mesa', pts: 3, recur: 'Uma vez' },
  { id: 3, idServidor: 'c', who: 'Mia', title: 'Regar', pts: 5, recur: 'Todos os dias' },
];

test('os sete dias acabam hoje e atravessam o mês', () => {
  expect(ultimosSeteDias('2026-12-03')).toEqual(['2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30',
    '2026-12-01', '2026-12-02', '2026-12-03']);
});

test('separa por confirmar e confirmadas, só da criança e só da semana', () => {
  const feitas = {
    'a|2026-12-20': { id: 'l1', confirmada: false },
    'a|2026-12-19': { id: 'l2', confirmada: true },
    'b|2026-12-18': { id: 'l3', confirmada: false },
    'a|2026-12-01': { id: 'l4', confirmada: false },   // fora da semana
    'c|2026-12-20': { id: 'l5', confirmada: false },   // da Mia
  };
  const s = semanaDe('Léo', { tarefas, feitas, pending: {}, hoje: '2026-12-20' });
  expect(s.porConfirmar.map(l => l.linha)).toEqual(['l1', 'l3']);
  expect(s.confirmadas.map(l => l.linha)).toEqual(['l2']);
  expect(s.pontosPorConfirmar).toBe(5);
  expect(s.pontosConfirmados).toBe(2);
});

test('o que hoje está marcado sem linha no servidor também entra', () => {
  const s = semanaDe('Léo', { tarefas, feitas: {}, pending: { 2: true }, hoje: '2026-12-20' });
  expect(s.porConfirmar).toHaveLength(1);
  expect(s.porConfirmar[0]).toMatchObject({ linha: null, tarefa: 2, dia: '2026-12-20' });
});

test('sem servidor nada «ficou por fazer»; com servidor, só as que se repetem e em dias passados', () => {
  expect(semanaDe('Léo', { tarefas, feitas: {}, pending: {}, hoje: '2026-12-20' }).ficaram).toEqual([]);
  const feitas = { 'a|2026-12-19': { id: 'x', confirmada: true } };
  const s = semanaDe('Léo', { tarefas, feitas, pending: {}, hoje: '2026-12-20' });
  expect(s.ficaram.map(f => f.dia)).toEqual(['2026-12-18', '2026-12-17', '2026-12-16', '2026-12-15', '2026-12-14']);
  expect(s.ficaram.every(f => f.tarefa === 1)).toBe(true);
});

test('pede revisão ao domingo, ou quando sobra um dia que já passou', () => {
  const vazia = { porConfirmar: [] };
  const hoje = { porConfirmar: [{ dia: '2026-12-22' }] };
  const ontem = { porConfirmar: [{ dia: '2026-12-21' }] };
  expect(pedeRevisao(vazia, '2026-12-20')).toBe(false);          // domingo, mas nada
  expect(pedeRevisao({ porConfirmar: [{ dia: '2026-12-20' }] }, '2026-12-20')).toBe(true);   // domingo
  expect(pedeRevisao(hoje, '2026-12-22')).toBe(false);           // terça, só de hoje
  expect(pedeRevisao(ontem, '2026-12-22')).toBe(true);
});

test('a linha da semana substitui a de «por confirmar» no Precisa de Si', () => {
  const src = ler('src/screens/Inicio.jsx');
  expect(src).toMatch(/toConfirm\.length && !semanas\.length/);
  expect(src).toMatch(/import RevisaoDaSemana from '..\/sheets\/RevisaoDaSemana'/);
  const desk = ler('src/desktop/Desktop.jsx');
  expect((desk.match(/onSemana/g) || []).length).toBeGreaterThanOrEqual(2);
  expect(desk).toMatch(/<RevisaoDaSemana /);
});

test('confirmar a semana escreve movimentos, nunca um saldo', () => {
  const src = ler('src/store.jsx');
  const i = src.indexOf('const confirmarSemana');
  const corpo = src.slice(i, src.indexOf('\n  };', i));
  expect(corpo).toMatch(/confirmarTarefaFeita/);
  expect(corpo).not.toMatch(/saldo\s*=/);
  // Um só `set` para a semana inteira antes de subir; o outro é a resposta do servidor.
  const local = corpo.slice(0, corpo.indexOf('if (!sync)'));
  expect((local.match(/\bset\(/g) || []).length).toBe(1);
});
