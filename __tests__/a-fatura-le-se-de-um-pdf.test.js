// «Ler Fatura» lê o código QR de um PDF (21/12/2026). Provado no navegador
// com três faturas (uma página, três páginas com o código na última, e sem
// código), no telemóvel e no computador. Estas provas guardam a forma:
//
//   1. o pdf.js NÃO entra no pacote da app — vive em `public/pdfjs/` e só se
//      descarrega quando alguém escolhe um PDF;
//   2. a cópia em `public/pdfjs/` é a da versão instalada;
//   3. o PDF abre-se sem avaliar nada do que traz (`isEvalSupported: false`);
//   4. a escolha de ficheiro aceita PDF, e o texto di-lo.
import fs from 'fs';
import path from 'path';
import { paginasAVer } from '../src/ler-pdf';

const raiz = path.join(__dirname, '..');
const ler = (f) => fs.readFileSync(path.join(raiz, f), 'utf8');
const ficheirosDe = (dir) => fs.readdirSync(path.join(raiz, dir), { withFileTypes: true })
  .flatMap(e => (e.isDirectory() ? ficheirosDe(path.join(dir, e.name)) : [path.join(dir, e.name)]));

describe('o pdf.js fica fora do pacote', () => {
  test('nenhum ficheiro da app o importa', () => {
    const quem = ficheirosDe('src').filter(f => /\.(js|jsx)$/.test(f))
      .filter(f => /from ['"]pdfjs-dist|require\(['"]pdfjs-dist/.test(ler(f)));
    expect(quem).toEqual([]);
  });

  test('é uma dependência de desenvolvimento, e não da app', () => {
    const pkg = JSON.parse(ler('package.json'));
    expect((pkg.dependencies || {})['pdfjs-dist']).toBeUndefined();
    expect(pkg.devDependencies['pdfjs-dist']).toMatch(/^\d+\.\d+\.\d+$/);
  });

  test('a cópia em public/pdfjs é a da versão instalada', () => {
    const pkg = JSON.parse(ler('package.json'));
    expect(ler('public/pdfjs/VERSAO').trim()).toBe(pkg.devDependencies['pdfjs-dist']);
    for (const f of ['pdf.min.js', 'pdf.worker.min.js', 'LICENSE', 'carregar.js']) {
      expect([f, fs.existsSync(path.join(raiz, 'public/pdfjs', f))]).toEqual([f, true]);
    }
  });

  test('o carregador aponta o trabalhador ao ficheiro ao lado', () => {
    const c = ler('public/pdfjs/carregar.js');
    expect(c).toMatch(/import \* as pdfjs from '\.\/pdf\.min\.js'/);
    expect(c).toMatch(/new URL\('\.\/pdf\.worker\.min\.js', import\.meta\.url\)/);
  });
});

describe('abrir um PDF', () => {
  test('sem avaliar código do ficheiro, e sem formulários XFA', () => {
    const l = ler('src/ler-pdf.js');
    expect(l).toMatch(/isEvalSupported: false/);
    expect(l).toMatch(/enableXfa: false/);
  });

  test('destrói-se a tarefa e não o documento — o erro do `finally` engolia o código lido', () => {
    const l = ler('src/ler-pdf.js');
    expect(l).toMatch(/tarefa\.destroy\(\)/);
    expect(l).not.toMatch(/doc\.destroy\(\)/);
  });

  test('a primeira página, a última e a segunda — e mais nenhuma', () => {
    expect(paginasAVer(1)).toEqual([1]);
    expect(paginasAVer(2)).toEqual([1, 2]);
    expect(paginasAVer(3)).toEqual([1, 3, 2]);
    expect(paginasAVer(12)).toEqual([1, 12, 2]);
  });
});

describe('a folha', () => {
  const f = ler('src/LerFatura.jsx');

  test('a escolha de ficheiro aceita PDF', () => {
    expect(f).toMatch(/accept: IMAGEM_OU_PDF/);
    expect(f).toMatch(/application\/pdf/);
  });

  test('o botão e o texto falam do PDF', () => {
    // «Imagem ou PDF» passou a «Fotografia ou PDF» na 1.62.0: a fotografia do
    // talão lê-se também sem código.
    expect(f).toMatch(/'Fotografia ou PDF'/);
    expect(f).toMatch(/largue aqui a fotografia ou o PDF da fatura/);
    expect(f).not.toMatch(/Num PDF, faça uma captura/);
  });
});
