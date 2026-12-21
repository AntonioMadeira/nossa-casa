// A rotação de uma tarefa entre as crianças é SEMANAL e é da casa (21/12/2026).
//
// O interruptor dizia «Alterna semanalmente. Esta semana: Léo.» e o código
// passava a tarefa à criança seguinte e deixava-a lá — para sempre, e só no
// aparelho de quem o ligou. Estas provas guardam o que a frase promete:
//
//   1. quem a tem muda à segunda-feira, à volta da lista das crianças;
//   2. ligar começa esta semana com quem já a tinha, e desligar deixa-a com
//      quem a tem esta semana;
//   3. o interruptor antigo continua a mostrar a mesma criança esta semana;
//   4. a data sobe para o servidor e desce para os outros telemóveis.
import fs from 'fs';
import path from 'path';
import { segundaDe, semanasEntre, quemNaSemana, maisSemanas, desdeDoInterruptorAntigo } from '../src/rotacao';

const raiz = path.join(__dirname, '..');
const ler = (f) => fs.readFileSync(path.join(raiz, f), 'utf8');
const CRIANCAS = ['Léo', 'Mia'];

describe('quem tem a tarefa em cada semana', () => {
  test('a segunda-feira de qualquer dia da semana', () => {
    expect(segundaDe({ y: 2026, m: 11, d: 21 })).toBe('2026-12-21');   // segunda
    expect(segundaDe({ y: 2026, m: 11, d: 27 })).toBe('2026-12-21');   // domingo
    expect(segundaDe({ y: 2027, m: 0, d: 1 })).toBe('2026-12-28');     // sexta, muda de ano
  });

  test('as semanas contam-se de segunda a segunda, também a passar o ano', () => {
    expect(semanasEntre('2026-12-21', '2027-01-04')).toBe(2);
    expect(maisSemanas('2026-12-28', 1)).toBe('2027-01-04');
  });

  test('roda à segunda-feira, à volta da lista', () => {
    const desde = '2026-12-21';
    expect(quemNaSemana('Léo', CRIANCAS, desde, '2026-12-21')).toBe('Léo');
    expect(quemNaSemana('Léo', CRIANCAS, desde, '2026-12-28')).toBe('Mia');
    expect(quemNaSemana('Léo', CRIANCAS, desde, '2027-01-04')).toBe('Léo');
    expect(quemNaSemana('Mia', ['Léo', 'Mia', 'Rui'], desde, '2027-01-04')).toBe('Léo');
  });

  test('o «desde» pode ser qualquer dia: conta a semana dele', () => {
    expect(quemNaSemana('Léo', CRIANCAS, '2026-12-24', '2026-12-28')).toBe('Mia');
  });

  test('antes de começar, conta para trás sem rebentar', () => {
    expect(quemNaSemana('Léo', CRIANCAS, '2026-12-21', '2026-12-14')).toBe('Mia');
  });

  test('quem não é criança não roda', () => {
    expect(quemNaSemana('Rita', CRIANCAS, '2026-12-21', '2027-01-04')).toBe('Rita');
  });

  test('o interruptor antigo mostra esta semana a criança que já se via', () => {
    // Antes: «a seguinte», fixo. Agora: começou na semana passada com a base.
    const seg = '2026-12-21';
    expect(quemNaSemana('Léo', CRIANCAS, desdeDoInterruptorAntigo(seg), seg)).toBe('Mia');
  });
});

describe('a loja e o ecrã', () => {
  const loja = ler('src/store.jsx');

  test('a loja calcula quem a tem esta semana e não «a seguinte» fixa', () => {
    expect(loja).toMatch(/quemNaSemana\(t\.who, criancas, rodaDesdeDe\(t\), segundaDeHoje\)/);
    expect(loja).not.toMatch(/criancas\[\(criancas\.indexOf\(t\.who\) \+ 1\) % criancas\.length\] : t\.who/);
  });

  test('o interruptor passa pela loja, e a frase diz a próxima criança', () => {
    const tarefas = ler('src/screens/Tarefas.jsx');
    expect(tarefas).toMatch(/alternarRotacao\(task\.id, !task\.roda\)/);
    expect(tarefas).not.toMatch(/rotate: \{ \.\.\.x\.rotate/);
    expect(tarefas).toMatch(/Muda à segunda-feira\. Esta semana:/);
  });
});

describe('o caminho até ao servidor', () => {
  test('sobe no alterarTarefa e desce no puxarCasa', () => {
    const sync = ler('src/sync.js');
    expect(sync).toMatch(/linha\.roda_desde = campos\.rodaDesde/);
    expect(sync).toMatch(/rodaDesde: .*t\.roda_desde/);
  });

  test('o campo nasce nos três sítios', () => {
    expect(ler('db/pocketbase/criar-colecoes.mjs')).toMatch(/txt\('roda_desde'/);
    expect(ler('db/pocketbase/acrescentar-campos.mjs')).toMatch(/\['tarefas', 'roda_desde'/);
    expect(ler('db/pocketbase/pb_migrations/1793700000_tarefas_roda_desde.js')).toMatch(/name: 'roda_desde'/);
  });
});
