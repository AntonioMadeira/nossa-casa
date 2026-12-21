// Os testes marcados (21/12/2026; desenho em design/cinco-do-mercado.dc.html,
// «sim, avança pela ordem, a criança vê os testes»).
const fs = require('fs');
const path = require('path');
import {
  eTeste, disciplinaDe, etiquetaDeTeste, tituloDoTeste, disciplinasDe, testesProximos, DISCIPLINAS,
} from '../src/testes-escolares';

const ler = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const ev = (id, day, who, tag, extra = {}) => ({ id, day, who, tag, title: tag ? tituloDoTeste(tag.slice(6)) : id, ...extra });
const diasAte = (k) => Number(String(k).slice(-2)) - 21;    // «hoje» é 21

describe('um teste é um evento com etiqueta', () => {
  test('a etiqueta leva a disciplina, e lê-se de volta', () => {
    expect(etiquetaDeTeste('Matemática')).toBe('teste:Matemática');
    expect(eTeste({ tag: 'teste:Matemática' })).toBe(true);
    expect(eTeste({ etiqueta: 'teste:Inglês' })).toBe(true);
    expect(disciplinaDe({ tag: 'teste:Estudo do Meio' })).toBe('Estudo do Meio');
    expect(eTeste({ tag: 'Saúde' })).toBe(false);
    expect(eTeste({ tag: 'testes' })).toBe(false);
    expect(tituloDoTeste('Português')).toBe('Teste de Português');
  });

  test('as disciplinas crescem com as que a casa escreveu', () => {
    const d = disciplinasDe([ev('a', 'd2026-12-23', 'Mia', 'teste:Educação Visual'), ev('b', 'd2026-12-23', 'Mia', 'teste:Matemática')]);
    expect(d).toContain('Educação Visual');
    expect(d.filter(x => x === 'Matemática').length).toBe(1);
    expect(d.slice(0, DISCIPLINAS.length)).toEqual(DISCIPLINAS);
  });
});

describe('os próximos', () => {
  const eventos = [
    ev('passado', 'd2026-12-20', 'Mia', 'teste:Inglês'),
    ev('hoje', 'd2026-12-21', 'Léo', 'teste:Português'),
    ev('quinta', 'd2026-12-24', 'Mia', 'teste:Matemática'),
    ev('longe', 'd2026-12-30', 'Mia', 'teste:História'),
    ev('jantar', 'd2026-12-22', 'Rita', ''),
  ];

  test('de hoje a uma semana, do mais perto, e só testes', () => {
    expect(testesProximos(eventos, { dias: 7, diasAte }).map(e => e.id)).toEqual(['hoje', 'quinta']);
  });

  test('a criança vê os dela, duas semanas à frente', () => {
    const r = testesProximos(eventos, { quem: 'Mia', dias: 14, diasAte });
    expect(r.map(e => [e.id, e.disciplina, e.dias])).toEqual([['quinta', 'Matemática', 3], ['longe', 'História', 9]]);
  });
});

describe('⚠ onde aparecem', () => {
  test('a loja filtra pelo que quem pergunta pode VER, antes de escolher os testes', () => {
    expect(ler('src/store.jsx')).toMatch(/testesDe\(allEvents\(\)\.filter\(e => podeVerEvento\(e, viewer, quadro\)\)/);
  });

  test('o adulto vê-os no «Precisa de Si», com o ícone da escola', () => {
    const inicio = ler('src/screens/Inicio.jsx');
    expect(inicio).toMatch(/testesProximos\(user, 7\)/);
    expect(inicio).toMatch(/icon: 'escola', color: t\.state\.infoTexto/);
  });

  test('a criança vê os dela no cimo das Tarefas — e nada de notas', () => {
    const kid = ler('src/KidApp.jsx');
    expect(kid).toMatch(/st\.testesProximos\(kid, 14, kid\)/);
    expect(kid).toMatch(/Os Meus Testes/);
    expect(ler('src/testes-escolares.js')).not.toMatch(/\bnota:/);
  });

  test('a folha do evento: «É um teste», a criança e a disciplina, e a etiqueta sobe', () => {
    const f = ler('src/sheets/NovoEvento.jsx');
    expect(f).toMatch(/label="É um teste"/);
    expect(f).toMatch(/membros=\{criancas\}/);
    expect(f).toMatch(/tag: etiqueta/);
    // E a loja manda a etiqueta para o servidor, na criação e na alteração.
    const st = ler('src/store.jsx');
    expect(st).toMatch(/etiqueta: tag \|\| ''/);
    expect(st).toMatch(/campos\.tag !== undefined \? \{ etiqueta: campos\.tag \}/);
  });
});
