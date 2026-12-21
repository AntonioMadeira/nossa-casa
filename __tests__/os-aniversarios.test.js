// Os aniversários (21/12/2026, proposta 9 de
// `design/o-que-o-mercado-faz-dezembro-2.dc.html`).
const fs = require('fs');
const path = require('path');
import { diaNoAno, proximo, fazAnos, aniversariosNaAgenda, avisosDeAniversario, chaveTratado, problemaDoAniversario } from '../src/aniversarios';

const ler = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const avo = { id: 'a1', nome: 'Avó Teresa', dia: 27, mes: 12, ano: 1946, avisar: ['Rita', 'Léo'], diasAntes: 7, visibilidade: 'casa' };
const tio = { id: 'a2', nome: 'Tio Rui', dia: 14, mes: 2, ano: null, avisar: ['Rita', 'Léo'], diasAntes: 3, visibilidade: 'adultos' };

test('o 29 de fevereiro festeja-se a 28 nos anos que não o têm', () => {
  const b = { dia: 29, mes: 2 };
  expect(diaNoAno(b, 2027)).toBe('d2027-02-28');
  expect(diaNoAno(b, 2028)).toBe('d2028-02-29');
});

test('o próximo é hoje ou à frente, com a idade só quando há ano', () => {
  expect(proximo(avo, 'd2026-12-21')).toEqual({ dia: 'd2026-12-27', ano: 2026, faltam: 6, idade: 80 });
  expect(proximo(avo, 'd2026-12-28')).toMatchObject({ dia: 'd2027-12-27', idade: 81 });
  expect(proximo(tio, 'd2026-12-21')).toMatchObject({ dia: 'd2027-02-14', idade: null });
  expect(fazAnos(80)).toBe('faz 80 anos');
  expect(fazAnos(1)).toBe('faz 1 ano');
  expect(fazAnos(null)).toBe('');
});

test('na Agenda todos os anos; a criança só vê os da casa toda', () => {
  const adulto = aniversariosNaAgenda([avo, tio], { de: 'd2026-12-01', ate: 'd2027-12-31', eCrianca: false });
  expect(adulto.map(d => d.day)).toEqual(['d2026-12-27', 'd2027-02-14', 'd2027-12-27']);
  expect(adulto[0]).toMatchObject({ nome: 'Aniversário · Avó Teresa', quem: '80 anos', tipo: 'aniversario' });
  const crianca = aniversariosNaAgenda([avo, tio], { de: 'd2026-12-01', ate: 'd2027-12-31', eCrianca: true });
  expect(crianca.every(d => d.nome.includes('Avó'))).toBe(true);
});

test('avisa os escolhidos, nos dias antes escolhidos, até se dar por tratado', () => {
  expect(avisosDeAniversario([avo], { hoje: 'd2026-12-19', quem: 'Rita' })).toEqual([]);   // 8 dias antes
  expect(avisosDeAniversario([avo], { hoje: 'd2026-12-20', quem: 'Rita' }).map(a => a.faltam)).toEqual([7]);
  expect(avisosDeAniversario([avo], { hoje: 'd2026-12-20', quem: 'Tomás' })).toEqual([]);  // não escolhido
  const tratados = { [chaveTratado('Rita', 'a1', 2026)]: true };
  expect(avisosDeAniversario([avo], { hoje: 'd2026-12-21', quem: 'Rita', tratados })).toEqual([]);
  // O do ano seguinte volta a avisar.
  expect(avisosDeAniversario([avo], { hoje: 'd2027-12-21', quem: 'Rita', tratados })).toHaveLength(1);
  // Um aniversário só dos adultos não chega à criança, mesmo escolhida.
  expect(avisosDeAniversario([tio], { hoje: 'd2027-02-12', quem: 'Léo', eCrianca: true })).toEqual([]);
});

test('o formulário diz o que falta, em palavras', () => {
  expect(problemaDoAniversario({ nome: '', dia: 1, mes: 1 }, 2026)).toBe('Escreva o nome.');
  expect(problemaDoAniversario({ nome: 'X', dia: 30, mes: 2 }, 2026)).toBe('O dia tem de ser de 1 a 29.');
  expect(problemaDoAniversario({ nome: 'X', dia: 1, mes: 1, ano: 1850 }, 2026)).toMatch(/1900/);
  expect(problemaDoAniversario({ nome: 'X', dia: 29, mes: 2, ano: null }, 2026)).toBeNull();
});

test('a prenda nunca chega à criança', () => {
  expect(ler('src/KidApp.jsx')).not.toMatch(/prendaNaLista|Prenda na lista/);
  const store = ler('src/store.jsx');
  const i = store.indexOf('const prendaNaLista');
  expect(store.slice(i, i + 300)).toMatch(/if \(eCriancaNaCasa\(viewer\)\) return null/);
  expect(store.slice(i, i + 300)).toMatch(/vis: 'adultos'/);
});
