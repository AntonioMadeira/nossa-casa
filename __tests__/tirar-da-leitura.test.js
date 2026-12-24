// «Deve ser possível remover itens logo após a captura» (24/12/2026, 1.61.2).
// O «Tirar» tira uma linha SÓ desta leitura: não se guarda, não se ensina à
// casa — ao contrário de «Não é produto», que a faz ignorar nas faturas
// seguintes —, e não conta na soma nem nos avisos.
const fs = require('fs');
const path = require('path');
import { aplicarConfirmacao, somaDasLinhas } from '../src/fatura-linhas';

const ler = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

describe('o «Tirar» da folha de produtos', () => {
  const pf = ler('src/ProdutosDaFatura.jsx');
  const lf = ler('src/LerFatura.jsx');

  test('cada produto novo tem «Tirar» ao lado do preço, com alvo de 44', () => {
    const i = pf.indexOf('{`Na fatura: ${l.lido}${quantidade(l)}`}');
    const linha = pf.slice(i, pf.indexOf('</View>', i));
    expect(linha).toMatch(/\{EUR\(l\.valor\)\}<\/Text>\s*\{botaoPequeno\('Tirar', \(\) => tirar\(l\), `Tirar \$\{l\.lido\} desta leitura`, 56\)\}/);
    expect(pf).toMatch(/minWidth: largura, minHeight: 44/);
  });
  test('tirar guarda de onde veio, e «Repor» devolve-a lá', () => {
    expect(pf).toMatch(/const tirar = \(l\) => mudar\(l\.i, \{ estado: 'tirado', antes: l\.estado \}\);/);
    expect(pf).toMatch(/botaoPequeno\('Repor', \(\) => mudar\(l\.i, \{ estado: l\.antes \|\| 'novo' \}\)/);
    expect(pf).toMatch(/`Tirados · \$\{tirados\.length\}`/);
  });
  test('a folha separa o que se DESENHA (todas) do que CONTA (linhas)', () => {
    expect(lf).toMatch(/const linhas = todas\.filter\(l => l\.estado !== 'tirado'\);/);
    // A lista desenha-se com todas — senão uma tirada desaparecia sem «Repor».
    const desenhos = lf.match(/<ProdutosDaFatura t=\{t\} linhas=\{(\w+)\}/g);
    expect(desenhos).toHaveLength(2);
    for (const d of desenhos) expect(d).toMatch(/linhas=\{todas\}/);
    // E o que se guarda, soma ou avisa é das que contam.
    expect(lf).toMatch(/confirmarProdutos\(linhas, \{ nif: fatura\.nifEmitente/);
    // A 1.62.0 juntou-lhe a condição do talão sem NIF da loja (fora do catálogo).
    expect(lf).toMatch(/if \(linhas\.length(?: && !semNifDaLoja)?\) confirmarProdutos\(linhas,/);
    expect(lf).toMatch(/const resumo = resumoDoMaisBarato\(linhas\);/);
    expect(lf).toMatch(/const vieram = linhas\.length \? vieramNaFatura\(linhas, lista\)/);
    expect(lf).not.toMatch(/SomaDasLinhas t=\{t\} linhas=\{todas\}/);
  });
});

test('o que se guarda, com uma linha tirada, é o que fica — e nada se aprende dela', () => {
  const todas = [
    { lido: 'KINDER JOY 3UN', valor: 4.39, estado: 'novo', produto: 'Kinder joy 3un' },
    { lido: ', BOMBONS co Á o :', valor: 1.99, estado: 'tirado', antes: 'novo', produto: ', bombons co á o :' },
    { lido: 'PANDORO', valor: 7.99, estado: 'novo', produto: 'Pandoro' },
  ];
  const linhas = todas.filter(l => l.estado !== 'tirado');   // como a folha
  const r = aplicarConfirmacao([], linhas, { nif: '503340855', loja: 'Lidl', dia: 'd2026-12-23' });
  expect(r.lista.map(p => p.nome)).toEqual(['Kinder joy 3un', 'Pandoro']);
  expect(r.lista.some(p => p.ignorar)).toBe(false);
  expect(r.observacoes).toHaveLength(2);
  expect(somaDasLinhas(linhas)).toBe(12.38);
});
