// O calendário escolar escrito pela casa (21/12/2026).
//
// Antes, o ano letivo vivia no código e alguém tinha de o acrescentar e
// publicar a app todos os anos. Agora um adulto escreve-o na app (o formulário
// do despacho, desenho A de `design/calendario-escolar-na-app.dc.html`), e
// estas provas guardam as quatro coisas que o tornam independente:
//
//   1. o formulário vira o ano que a Agenda mostra — com o regresso às aulas
//      calculado e o último dia de aulas de cada criança;
//   2. um ano da casa SUBSTITUI o da app com o mesmo nome;
//   3. a app lembra-se do ano que falta, a partir de 1 de julho, e só dos anos
//      desde que a funcionalidade existe;
//   4. o que está mal recusa-se em palavras, e mudar o nome de uma criança não
//      a tira do último dia de aulas.
import fs from 'fs';
import path from 'path';
import {
  anoDoFormulario, formularioDoAno, problemaDoFormulario, calendarioEscolar, anoLetivoEmFalta,
  anoLetivoEmCurso, nomeDoAnoLetivo, diaUtilASeguir, diasDaCasa, CALENDARIO_ESCOLAR,
} from '../src/calendario-da-casa';
import { renomearNoEstado, CAMPOS_COM_MEMBRO } from '../src/store';

const raiz = path.join(__dirname, '..');
const ler = (f) => fs.readFileSync(path.join(raiz, f), 'utf8');

const ANO = {
  ano: '2027/28', inicio: '2027-09-14',
  natal_de: '2027-12-17', natal_ate: '2028-01-02',
  carnaval_de: '2028-02-28', carnaval_ate: '2028-03-01',
  pascoa_de: '2028-04-10', pascoa_ate: '2028-04-21',
  fimAulas: { 'Léo': '2028-06-09', Mia: '2028-06-30' },
  outros: [{ nome: 'Ponte do 5 de outubro', de: '2027-10-04', ate: '2027-10-04' }],
};

describe('o formulário vira o ano da Agenda', () => {
  const a = anoDoFormulario(ANO);

  test('as três férias e os outros dias são interrupções', () => {
    expect(a.interrupcoes.map(i => i.nome)).toEqual(
      ['Férias do Natal', 'Férias do Carnaval', 'Férias da Páscoa', 'Ponte do 5 de outubro']);
  });

  test('o regresso às aulas é o dia útil a seguir às férias do Natal e da Páscoa', () => {
    // O Natal acaba a um domingo: regressa-se na segunda, 03/01.
    expect(diaUtilASeguir('2028-01-02')).toBe('2028-01-03');
    // A Páscoa acaba a uma sexta: regressa-se na segunda, 24/04.
    expect(diaUtilASeguir('2028-04-21')).toBe('2028-04-24');
    const regressos = a.marcos.filter(m => m.nome.startsWith('Regresso')).map(m => m.dia);
    expect(regressos).toEqual(['2028-01-03', '2028-04-24']);
  });

  test('o último dia de aulas é de CADA criança', () => {
    const fim = a.marcos.filter(m => m.nome === 'Último dia de aulas');
    expect(fim).toEqual([
      { dia: '2028-06-09', nome: 'Último dia de aulas', quem: 'Léo' },
      { dia: '2028-06-30', nome: 'Último dia de aulas', quem: 'Mia' },
    ]);
    const linhas = diasDaCasa({ de: 'd2028-06-01', ate: 'd2028-06-30', camadas: { nacionais: false },
      criancas: ['Léo', 'Mia'], escolar: [a] });
    expect(linhas.map(l => [l.day, l.quem])).toEqual([['d2028-06-09', 'Léo'], ['d2028-06-30', 'Mia']]);
  });

  test('um dia só não diz «até»', () => {
    const linhas = diasDaCasa({ de: 'd2027-10-01', ate: 'd2027-10-31', camadas: { nacionais: false },
      criancas: ['Léo'], escolar: [a] });
    expect(linhas.map(l => l.nome)).toEqual(['Ponte do 5 de outubro']);
  });

  test('um ano meio escrito mostra o que tem, e as férias sem «até» não entram', () => {
    const meio = anoDoFormulario({ ano: '2027/28', inicio: '2027-09-14', natal_de: '2027-12-17', natal_ate: '' });
    expect(meio.interrupcoes).toEqual([]);
    expect(meio.marcos).toEqual([{ dia: '2027-09-14', nome: 'Início das aulas' }]);
  });

  test('o ano que veio com a app abre-se no formulário com as férias nos campos certos', () => {
    const f = formularioDoAno(CALENDARIO_ESCOLAR[0]);
    expect(f.natal_de).toBe('2026-12-16');
    expect(f.pascoa_ate).toBe('2027-04-02');
    expect(f.outros).toEqual([]);
    // E volta a dar as mesmas férias.
    expect(anoDoFormulario(f).interrupcoes).toEqual(CALENDARIO_ESCOLAR[0].interrupcoes);
  });
});

describe('um ano da casa substitui o da app com o mesmo nome', () => {
  test('o 2026/27 corrigido pela casa é o que a Agenda usa', () => {
    const corrigido = { ...formularioDoAno(CALENDARIO_ESCOLAR[0]), outros: [{ nome: 'Formação', de: '2027-01-29', ate: '' }] };
    const anos = calendarioEscolar([corrigido]);
    expect(anos.filter(a => a.ano === '2026/27')).toHaveLength(1);
    expect(anos[0].interrupcoes.map(i => i.nome)).toContain('Formação');
  });

  test('um ano novo junta-se, por ordem', () => {
    expect(calendarioEscolar([ANO]).map(a => a.ano)).toEqual(['2026/27', '2027/28']);
  });
});

describe('a app lembra-se do ano que falta', () => {
  const app = CALENDARIO_ESCOLAR.map(a => a.ano);

  test('o ano letivo vai de setembro a agosto', () => {
    expect(anoLetivoEmCurso({ y: 2027, m: 7 })).toBe('2026/27');
    expect(anoLetivoEmCurso({ y: 2027, m: 8 })).toBe('2027/28');
    expect(nomeDoAnoLetivo(2099)).toBe('2099/00');
  });

  test('em dezembro de 2026 não falta nada', () => {
    expect(anoLetivoEmFalta({ y: 2026, m: 11, d: 21 }, app)).toBe(null);
  });

  test('a 30 de junho ainda não; a 1 de julho falta o seguinte', () => {
    expect(anoLetivoEmFalta({ y: 2027, m: 5, d: 30 }, app)).toBe(null);
    expect(anoLetivoEmFalta({ y: 2027, m: 6, d: 1 }, app)).toBe('2027/28');
  });

  test('escrito o ano, o aviso some', () => {
    expect(anoLetivoEmFalta({ y: 2027, m: 6, d: 14 }, [...app, '2027/28'])).toBe(null);
  });

  test('em outubro, sem ninguém o ter escrito, falta o ano EM CURSO', () => {
    expect(anoLetivoEmFalta({ y: 2027, m: 9, d: 1 }, app)).toBe('2027/28');
  });

  test('nunca pede um ano anterior aos que vêm com a app', () => {
    expect(anoLetivoEmFalta({ y: 2026, m: 7, d: 15 }, app)).toBe(null);
  });
});

describe('o que está mal recusa-se em palavras', () => {
  test('o ano certo passa', () => {
    expect(problemaDoFormulario(ANO)).toBe(null);
  });
  test('sem nenhuma data', () => {
    expect(problemaDoFormulario({ ano: '2027/28' })).toMatch(/pelo menos uma data/);
  });
  test('férias com «de» e sem «até»', () => {
    expect(problemaDoFormulario({ ...ANO, carnaval_ate: '' })).toMatch(/^Nas férias do Carnaval falta o «até»\.$/);
  });
  test('«até» antes do «de»', () => {
    expect(problemaDoFormulario({ ...ANO, pascoa_ate: '2028-04-01' })).toMatch(/«até» é antes do «de»/);
  });
  test('uma data de outro ano letivo', () => {
    expect(problemaDoFormulario({ ...ANO, inicio: '2026-09-14' })).toMatch(/fora do ano letivo 2027\/28/);
  });
  // ⚠ 22/12/2026: a simulação com todos os campos cheios pôs o Natal em março
  // e o início das aulas em fevereiro, e o formulário aceitou.
  test('as férias do Natal antes do início das aulas', () => {
    expect(problemaDoFormulario({ ...ANO, inicio: '2027-12-20' }))
      .toBe('As férias do Natal têm de vir depois do início das aulas.');
  });
  test('o Natal em março', () => {
    expect(problemaDoFormulario({ ...ANO, natal_de: '2028-03-06', natal_ate: '2028-03-10', carnaval_de: '', carnaval_ate: '' }))
      .toBe('As férias do Natal começam em dezembro.');
  });
  test('o Carnaval antes do Natal', () => {
    expect(problemaDoFormulario({ ...ANO, carnaval_de: '2027-11-01', carnaval_ate: '2027-11-02' }))
      .toBe('As férias do Carnaval têm de vir depois das férias do Natal.');
  });
  test('o último dia de aulas antes da Páscoa', () => {
    expect(problemaDoFormulario({ ...ANO, fimAulas: { 'Léo': '2028-03-15' } }))
      .toBe('O último dia de aulas de Léo tem de vir depois das férias da Páscoa.');
  });
});

describe('mudar o nome de uma criança', () => {
  test('o último dia de aulas acompanha o nome', () => {
    expect(CAMPOS_COM_MEMBRO.find(c => c.chave === 'anosLetivos')).toBeTruthy();
    const fora = renomearNoEstado({ anosLetivos: [ANO] }, 'Léo', 'Leonardo');
    expect(fora.anosLetivos[0].fimAulas).toEqual({ Leonardo: '2028-06-09', Mia: '2028-06-30' });
  });
});

describe('o caminho até ao servidor', () => {
  test('lê-se na leitura da casa, desce no puxarCasa e sobe pelo guardarAnoLetivo', () => {
    expect(ler('src/pocketbase.js')).toMatch(/'anos_letivos'/);
    const sync = ler('src/sync.js');
    expect(sync).toMatch(/casa\.anos_letivos/);
    expect(sync).toMatch(/export async function guardarAnoLetivo/);
    expect(ler('src/store.jsx')).toMatch(/anosLetivos: casa\.anosLetivos/);
  });

  test('os campos que sobem são os que o servidor declara', () => {
    const criar = ler('db/pocketbase/criar-colecoes.mjs');
    const i = criar.indexOf("name: 'anos_letivos'");
    expect(i).toBeGreaterThan(-1);
    const bloco = criar.slice(i, criar.indexOf('indexes:', i));
    // O PocketBase ignora em silêncio um campo que não conhece: um nome
    // trocado aqui era um ano que se gravava sem as férias.
    for (const campo of ['ano', 'inicio', 'natal_de', 'natal_ate', 'carnaval_de', 'carnaval_ate',
      'pascoa_de', 'pascoa_ate', 'fim_aulas', 'outros', 'por']) {
      expect(bloco).toMatch(new RegExp(`\\('${campo}'`));
      expect(ler('src/sync.js')).toMatch(new RegExp(`\\b${campo}\\b`));
    }
  });
});
