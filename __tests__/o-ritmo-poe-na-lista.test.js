// Os semanais e os mensais entram sozinhos na lista (22/12/2026): ao fechar
// uma ida, entram na seguinte os artigos cujo ritmo vence até ao dia dela.
import { artigosDaCasa, entramNaProxima } from '../src/artigos-da-casa';
const fs = require('fs');
const path = require('path');

const HOJE = Date.UTC(2026, 11, 22);
const ida = (dia, ...rotulos) => ({ at: `d${dia}`, artigos: rotulos.map(rotulo => ({ rotulo, corredor: 'Casa' })) });
const produtos = [
  { nome: 'Detergente da roupa', ritmo: 'mensal', lidos: [] },
  { nome: 'Leite', ritmo: 'semanal', lidos: [] },
  { nome: 'Fruta', ritmo: 'semanal', lidos: [] },
  { nome: 'Pilhas', ritmo: 'pedido', lidos: [] },
  { nome: 'Pão', ritmo: 'cada-ida', lidos: [] },
];
const cat = (extra = {}) => artigosDaCasa({ produtos, hoje: HOJE, ...extra });
const nomes = (l) => l.map(a => a.nome).sort();

test('entra quem vence até ao dia da próxima ida — não só quem já venceu hoje', () => {
  const c = cat({ historico: [
    ida('2026-12-22', 'Leite'),               // comprado hoje: daqui a 7 dias faz uma semana
    ida('2026-12-15', 'Detergente da roupa'), // mensal comprado há uma semana: ainda não
    ida('2026-12-20', 'Fruta', 'Pilhas'),     // semanal há 2 dias: entra numa ida daqui a 5
  ] });
  expect(nomes(entramNaProxima(c, 7))).toEqual(['Fruta', 'Leite', 'Pão']);
  expect(nomes(entramNaProxima(c, 3))).toEqual(['Pão']);
  expect(nomes(entramNaProxima(c, 5))).toEqual(['Fruta', 'Pão']);
});

test('«Só quando pedir» nunca entra, e o que já está na lista não entra outra vez', () => {
  const c = cat({ lista: [{ label: 'Pão', s: 'Casa' }, { label: 'Leite', s: 'Casa' }] });
  expect(nomes(entramNaProxima(c, 30))).toEqual(['Detergente da roupa', 'Fruta']);
});

test('um «Ainda há» conta como uma compra — e um artigo tirado não entra', () => {
  const c = artigosDaCasa({ hoje: HOJE, produtos: [
    { nome: 'Leite', ritmo: 'semanal', aindaHaEm: '2026-12-21', lidos: [] },
    { nome: 'Velas', ritmo: 'mensal', foraEm: '2026-12-01', lidos: [] },
  ] });
  expect(nomes(entramNaProxima(c, 5))).toEqual([]);
  expect(nomes(entramNaProxima(c, 6))).toEqual(['Leite']);
});

test('uma casa sem ritmos escolhidos não ganha artigos nenhuns', () => {
  const c = artigosDaCasa({ hoje: HOJE, historico: [ida('2026-11-01', 'Arroz', 'Massa')] });
  expect(entramNaProxima(c, 7)).toEqual([]);
});

test('o fecho da ida põe-nos na seguinte — local e no servidor —, sem dono, e diz no registo', () => {
  const store = fs.readFileSync(path.join(__dirname, '../src/store.jsx'), 'utf8');
  const fecho = store.slice(store.indexOf('const fecharIdaAsCompras = '), store.indexOf('const passarParaAIdaSeguinte = '));
  expect(fecho).toMatch(/entramNaProxima\(catalogo, diasAte > 0 \? diasAte : 7\)/);
  expect(fecho).toMatch(/historico: \[\{ at: Date\.now\(\), artigos: comprados/);   // conta o que se comprou agora
  expect(fecho).toMatch(/lista: passam/);                                             // e o que passa não entra outra vez
  expect(fecho).toMatch(/\.\.\.entram\]/);
  expect(fecho).toMatch(/passarParaAIdaSeguinte\(ses, \[\.\.\.passam, \.\.\.entram\]\)/);
  expect(fecho).toMatch(/sozinhos? na próxima ida, pelo ritmo/);
  const passar = store.slice(store.indexOf('const passarParaAIdaSeguinte = '), store.indexOf('// ── Registar uma despesa'));
  expect(passar).toMatch(/\/\^Pelo ritmo\/\.test\(i\.by \|\| ''\) \? null/);
});
