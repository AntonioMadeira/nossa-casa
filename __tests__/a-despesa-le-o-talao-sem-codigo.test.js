// «Avança com só o código» (24/12/2026, 1.62.0, a opção A de
// `design/fotografia-do-talao-nas-despesas.dc.html`). Nas despesas, a
// fotografia de um talão SEM código lê-se pelas letras; COM código, só o
// código. Sem NIF da loja (o talão do Multibanco) não é uma fatura.
import fs from 'fs';
import path from 'path';
import { totalDoTexto, faturaDoTexto } from '../src/fatura-texto';

const f = fs.readFileSync(path.join(__dirname, '..', 'src', 'LerFatura.jsx'), 'utf8');
// O corpo de uma função da folha, de `const nome = (` até à próxima `const … = (`
// ao mesmo nível.
const corpo = (nome) => {
  const i = f.indexOf(`  const ${nome} = (`);
  const j = f.indexOf('\n  const ', i + 10);
  return f.slice(i, j);
};

describe('o talão do Multibanco', () => {
  test('o total de um talão que diz «MONTANTE» e não «Total»', () => {
    expect(totalDoTexto(['COMPRA', 'MONTANTE: 23,47 EUR'])).toBe(23.47);
    expect(totalDoTexto(['VALOR 9,90'])).toBe(9.9);
  });

  test('o «Total» ganha ao «Valor» quando há os dois', () => {
    expect(totalDoTexto(['Valor unitário 1,29', 'TOTAL 23,47'])).toBe(23.47);
  });

  test('sem NIF da loja, lê-se o total e o NIF da loja fica por ler', () => {
    const x = faturaDoTexto('MULTIBANCO\nCOMPRA\nMONTANTE: 23,47 EUR\n19-12-2026', {});
    expect(x.nifEmitente).toBeNull();
    expect(x.total).toBe(23.47);
  });
});

describe('a fotografia nas despesas', () => {
  test('com código, só o código: as letras só se leem se o código faltar', () => {
    const d = corpo('daImagem');
    const iCodigo = d.indexOf('texto && lido(texto)');
    const iLetras = d.indexOf('daFotografia(');
    expect(iCodigo).toBeGreaterThan(0);
    expect(iLetras).toBeGreaterThan(iCodigo);
    expect(d).not.toMatch(/Não se encontrou o código QR nesta imagem/);
  });

  test('sem código, as letras leem-se e a despesa sai pelo caminho do texto', () => {
    const d = corpo('daFotografia');
    expect(d).toMatch(/lerTextoDaImagem\(/);
    expect(d).toMatch(/faturaDoTexto\(/);
    expect(d).toMatch(/produtosDoTalao\(/);
    expect(d).toMatch(/doTexto: true, deFotografia: true/);
  });

  test('sem NIF da loja regista-se só como despesa, fora do IRS e do catálogo', () => {
    expect(f).toMatch(/fatura: semNifDaLoja \? null : \{/);
    expect(f).toMatch(/linhas\.length && !semNifDaLoja\) confirmarProdutos/);
    expect(f).toMatch(/consumidorFinal \|\| semNifDaLoja \? null : \(\s*<CampoDeEscolha t=\{t\} rotulo="Para o IRS"/);
  });

  test('a câmara ao vivo sugere a fotografia ao fim de 8 s sem código', () => {
    expect(f).toMatch(/setTimeout\(\(\) => setTarde\(true\), 8000\)/);
    expect(f).toMatch(/'Não encontra o código\? Fotografe o talão inteiro'/);
  });

  test('o aviso da fotografia pede para conferir os cêntimos', () => {
    expect(f).toMatch(/os valores leram-se da fotografia\. Confira o total, sobretudo os cêntimos/);
  });
});
