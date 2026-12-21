// A caixa de medicação que acaba antes da receita avisa no «Precisa de Si»
// (21/12/2026). O dia vinha calculado em `planoDaReceita` desde setembro e só
// se lia dentro da ficha. Estas provas guardam:
//
//   1. avisa nos três dias antes, no próprio dia, e depois de acabar enquanto
//      a receita corre;
//   2. não avisa quando a caixa chega, nem quando o plano já terminou;
//   3. a lista segue a visibilidade da ficha (INVARIANTE #3);
//   4. o Início e o painel do computador leem-na.
import fs from 'fs';
import path from 'path';
import { caixasAAcabarDe } from '../src/store.jsx';
import { TODAY, dkey } from '../src/format';

const raiz = path.join(__dirname, '..');
const ler = (f) => fs.readFileSync(path.join(raiz, f), 'utf8');
const dia = (n) => {
  const d = new Date(TODAY.y, TODAY.m, TODAY.d + n);
  return dkey(d.getFullYear(), d.getMonth(), d.getDate());
};

// Uma consulta há `ha` dias com uma receita de 2 tomas por dia, durante
// `duracao` dias, e uma caixa de `caixa` unidades: acaba no dia
// `caixa / 2 - 1` a contar da consulta.
const caso = (member, ha, caixa, duracao = 30) => {
  const h = { id: `h-${member}-${ha}-${caixa}`, member, day: dia(-ha) };
  const r = { id: `r-${h.id}`, name: 'Amoxicilina', frequency: 2, durationDays: duracao, boxSize: caixa };
  return { h, r };
};
const juntar = (...casos) => ({
  consultas: casos.map(c => c.h),
  receitas: Object.fromEntries(casos.map(c => [c.h.id, [c.r]])),
});

describe('quando a caixa avisa', () => {
  test('três dias antes, e não quatro', () => {
    // Consulta hoje, caixa de 8: cobre os dias 0..3 → acaba daqui a 3.
    const tres = juntar(caso('Léo', 0, 8));
    expect(caixasAAcabarDe(tres.consultas, tres.receitas, 'Rita').map(c => c.dias)).toEqual([3]);
    const quatro = juntar(caso('Léo', 0, 10));
    expect(caixasAAcabarDe(quatro.consultas, quatro.receitas, 'Rita')).toEqual([]);
  });

  test('no próprio dia e depois de acabar, enquanto a receita corre', () => {
    const hoje = juntar(caso('Léo', 3, 8));
    expect(caixasAAcabarDe(hoje.consultas, hoje.receitas, 'Rita')[0].dias).toBe(0);
    const acabou = juntar(caso('Léo', 10, 8));
    expect(caixasAAcabarDe(acabou.consultas, acabou.receitas, 'Rita')[0].dias).toBe(-7);
  });

  test('a caixa que chega não avisa, nem o plano que já terminou', () => {
    const chega = juntar(caso('Léo', 0, 60));
    expect(caixasAAcabarDe(chega.consultas, chega.receitas, 'Rita')).toEqual([]);
    const semCaixa = juntar(caso('Léo', 0, 0));
    expect(caixasAAcabarDe(semCaixa.consultas, semCaixa.receitas, 'Rita')).toEqual([]);
    const terminou = juntar(caso('Léo', 40, 8, 30));
    expect(caixasAAcabarDe(terminou.consultas, terminou.receitas, 'Rita')).toEqual([]);
  });

  test('a mais urgente primeiro', () => {
    const c = juntar(caso('Léo', 0, 8), caso('Mia', 3, 8));
    expect(caixasAAcabarDe(c.consultas, c.receitas, 'Rita').map(x => x.member)).toEqual(['Mia', 'Léo']);
  });
});

describe('quem vê o aviso', () => {
  const c = juntar(caso('Rita', 0, 8), caso('Léo', 0, 8));

  test('a Rita vê a sua e a das crianças; o Tomás só a das crianças', () => {
    expect(caixasAAcabarDe(c.consultas, c.receitas, 'Rita').map(x => x.member).sort()).toEqual(['Léo', 'Rita']);
    expect(caixasAAcabarDe(c.consultas, c.receitas, 'Tomás').map(x => x.member)).toEqual(['Léo']);
  });

  test('uma criança não vê a sua própria medicação', () => {
    expect(caixasAAcabarDe(c.consultas, c.receitas, 'Léo')).toEqual([]);
  });
});

describe('onde aparece', () => {
  test('o Início do telemóvel e o do computador põem a linha', () => {
    const inicio = ler('src/screens/Inicio.jsx');
    expect(inicio).toMatch(/caixasAAcabar\(user\)/);
    expect(inicio).toMatch(/Medicação a acabar · \$\{c\.member\}/);
  });

  // 1.31.1: o cartão contava a caixa na cor e escondia-a na frase, na lista e
  // na linha do tempo — uma caixa que acabava amanhã ficava atrás de uma
  // receita que expirava daqui a três semanas.
  test('o painel de Saúde do computador: a cor, a frase do mais urgente, e a lista', () => {
    const d = ler('src/desktop/Desktop.jsx');
    expect(d).toMatch(/caixas\.some\(c => c\.dias <= 1\) \? 'err'/);
    expect(d).toMatch(/\.reduce\(\(a, b\) => \(!a \|\| b\.dias < a\.dias \? b : a\), null\)/);
    expect(d).toMatch(/Medicação \$\{artigoDe\(st, c\.member\)\} \$\{c\.member\} a acabar/);
    expect(d).toMatch(/dados: \{ consultas, receitas, caixas \}/);
    expect(d).toMatch(/\.\.\.caixas\.map\(c => \(\{ quem: c\.member, dias: c\.dias, texto: `Medicação · \$\{c\.nome\}`/);
  });

  // Vista na mesma fotografia: a etiqueta de uma marca de hoje saía do cartão.
  test('na linha do tempo, a etiqueta perto das pontas encosta-se para dentro', () => {
    const d = ler('src/desktop/Desktop.jsx');
    expect(d).toMatch(/marginLeft: m\.fracao < 0\.15 \? -7 : m\.fracao > 0\.85 \? -193 : -100/);
    expect(d).not.toMatch(/width: 200, marginLeft: -100,/);
  });

  test('a loja expõe a função', () => {
    expect(ler('src/store.jsx')).toMatch(/caixasAAcabar = \(viewer\) => caixasAAcabarDe\(allHealth\(\), s\.healthRecipes/);
  });
});
