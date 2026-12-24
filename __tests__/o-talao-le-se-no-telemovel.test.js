// A fatura nas Compras: só produtos e preços, e também do talão em papel
// (24/12/2026, 1.60.0). «A leitura de faturas das compras está igual às
// despesas… não foi isso que pedi.»
const fs = require('fs');
const path = require('path');
import { textoDoTalao, nifDoTalao, dataDoTalao, totalDoTalao, dadosDoTalao, produtosDoTalao } from '../src/talao';
import { linhasDaFatura, somaDasLinhas } from '../src/fatura-linhas';

const ler = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

// Um talão como o Tesseract o devolve: pontos por vírgulas, espaços a mais,
// um «O» por um zero, e o cabeçalho com morada e telefone.
const TALAO = `MODELO CONTINENTE HIPERMERCADOS S.A.
Rua João Mendonça, 505 4464-503 Senhora da Hora
Tel. 229 561 000
NIF: 502 011 475
Fatura Simplificada FS 0021/123456
Data: 21-12-2026 18:42

LEITE MG UHT 1L           0.95 A
IOG NAT PACK4             1, 29 A
BANANA
0.935 kg x 1.19 €/kg      1,11 C
QUEIJO FLAMENGO FATIAS    O,99 A
SACO PLASTICO             0,10 D

TOTAL                     4,44
Total IVA                 0,25
MULTIBANCO                4,44
NIF cliente: 999999990`;

test('a limpeza do texto lido põe a vírgula portuguesa e tira os enganos comuns', () => {
  const l = textoDoTalao(TALAO);
  expect(l).toContain('LEITE MG UHT 1L 0,95');
  expect(l).toContain('IOG NAT PACK4 1,29');
  expect(l).toContain('0,935 kg x 1,19 1,11');
  expect(l).toContain('QUEIJO FLAMENGO FATIAS 0,99');
  // Os dois enganos medidos a 24/12 no primeiro talão lido no navegador:
  expect(textoDoTalao('IOG NAT PACK4 1,29 À')).toEqual(['IOG NAT PACK4 1,29']);
  expect(textoDoTalao('0,935 kg x 1,19 EUR/Kkg 1,11 C')).toEqual(['0,935 kg x 1,19 1,11']);
  const banana = linhasDaFatura(textoDoTalao('BANANA\n0,935 kg x 1,19 EUR/Kkg 1,11 C'));
  expect(banana).toEqual([expect.objectContaining({ lido: 'BANANA', valor: 1.11, quantidade: 0.935, unidade: 'kg' })]);
  // O ponto dos milhares, com vírgula a seguir, fica como está.
  expect(textoDoTalao('TOTAL 1.250,00')).toEqual(['TOTAL 1.250,00']);
});

test('o NIF da loja é o primeiro NIF VÁLIDO depois de um rótulo — não o telefone, não o cliente', () => {
  expect(nifDoTalao(textoDoTalao(TALAO))).toBe('502011475');
  // Um número com o algarismo de controlo errado não é NIF.
  expect(nifDoTalao(['NIF: 502011476', 'Contribuinte 503504564'])).toBe('503504564');
  expect(nifDoTalao(['Tel. 229561000'])).toBeNull();
});

test('a data e o total do talão', () => {
  expect(dataDoTalao(textoDoTalao(TALAO))).toBe('2026-12-21');
  expect(dataDoTalao(['2026/12/03 10:00'])).toBe('2026-12-03');
  expect(dataDoTalao(['31-02-2026'])).toBeNull();               // um dia que não existe
  expect(totalDoTalao(textoDoTalao(TALAO))).toBe(4.44);          // e não o «Total IVA»
  expect(totalDoTalao(['SUBTOTAL 3,00'])).toBeNull();
});

test('os produtos saem do talão fotografado pelo mesmo leitor de linhas do PDF', () => {
  const d = dadosDoTalao(TALAO);
  const linhas = linhasDaFatura(d.linhas);
  const produtos = linhas.filter(l => l.tipo === 'produto').map(l => [l.lido, l.valor]);
  expect(produtos).toEqual(expect.arrayContaining([
    [expect.stringMatching(/^LEITE MG UHT/), 0.95],
    [expect.stringMatching(/^IOG NAT PACK4/), 1.29],
    [expect.stringMatching(/^QUEIJO FLAMENGO/), 0.99],
  ]));
  const banana = linhas.find(l => /BANANA/.test(l.lido));
  expect(banana).toMatchObject({ valor: 1.11, quantidade: 0.935, unidade: 'kg' });
  // Pára no TOTAL: o IVA e o pagamento não são produtos.
  expect(linhas.some(l => /MULTIBANCO|IVA/i.test(l.lido))).toBe(false);
});

describe('o leitor de letras vem do próprio site', () => {
  test('a cópia em public/tesseract/ é a das versões instaladas', () => {
    const versao = ler('public/tesseract/VERSAO');
    const pkg = JSON.parse(ler('package.json'));
    for (const p of ['tesseract.js', 'tesseract.js-core', '@tesseract.js-data/por']) {
      expect(versao).toContain(`${p} ${pkg.devDependencies[p]}`);
    }
    for (const f of ['tesseract.min.js', 'worker.min.js', 'tesseract-core-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js', 'tesseract-core-relaxedsimd-lstm.wasm.js', 'por.traineddata.gz']) {
      expect(fs.existsSync(path.join(__dirname, '..', 'public', 'tesseract', f))).toBe(true);
    }
  });
  test('nada vai a uma CDN, e o trabalhador não nasce de um blob:', () => {
    const c = ler('src/ler-talao.js');
    expect(c).not.toMatch(/https?:\/\//);
    expect(c).toMatch(/workerPath: '\/tesseract\/worker\.min\.js'/);
    expect(c).toMatch(/corePath: '\/tesseract'/);
    expect(c).toMatch(/langPath: '\/tesseract'/);
    expect(c).toMatch(/workerBlobURL: false/);
    // E o Tesseract não entra no pacote da app pelo Metro.
    for (const f of ['src/LerFatura.jsx', 'src/ler-talao.js', 'src/screens/Compras.jsx']) {
      expect(ler(f)).not.toMatch(/from 'tesseract\.js'|require\('tesseract\.js'\)/);
    }
  });
});

describe('nas Compras é o catálogo, não uma despesa', () => {
  test('as Compras abrem a leitura no modo «produtos»', () => {
    expect(ler('src/screens/Compras.jsx')).toMatch(/<LerFatura t=\{t\} user=\{user\} modo="produtos"/);
  });
  test('o passo de confirmar do modo «produtos» não regista despesa nem mexe na lista', () => {
    const c = ler('src/LerFatura.jsx');
    const i = c.indexOf('if (soProdutos) return (');
    const fim = c.indexOf('// ── O talão', i);
    expect(i).toBeGreaterThan(0);
    const ramo = c.slice(i, fim);
    expect(ramo).toMatch(/confirmarProdutos\(linhas/);
    expect(ramo).not.toMatch(/registarDespesa|compradosNaFatura|guardarNif/);
    const corpo = c.slice(c.indexOf('function ConfirmarProdutos('));
    expect(corpo).not.toMatch(/registarDespesa|compradosNaFatura|envelope|CATEGORIAS_IRS|pagador/);
  });
  test('a câmara ao vivo (que só procura o código) não abre no modo «produtos»', () => {
    expect(ler('src/LerFatura.jsx')).toMatch(/if \(etapa !== 'ler' \|\| desktop \|\| soProdutos\) return undefined;/);
  });
});

describe('a preparação da fotografia (medida a 24/12)', () => {
  const { limiarAdaptativo } = require('../src/ler-talao');
  test('o limiar adaptativo apaga uma sombra lenta e deixa as letras', () => {
    // Uma faixa de fundo que escurece da esquerda (240) para a direita (120) —
    // a sombra —, com um «traço» de letra (40 abaixo do fundo) a meio.
    const w = 60, h = 20, cinz = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) cinz[y * w + x] = 240 - 2 * x - (x >= 28 && x <= 31 && y >= 5 && y <= 14 ? 40 : 0);
    const pb = limiarAdaptativo(cinz, w, h, 8);
    // A letra fica preta; o fundo à direita, já escuro (~130), fica BRANCO.
    expect(pb[10 * w + 29]).toBe(0);
    expect(pb[10 * w + 55]).toBe(255);
    expect(pb[2 * w + 5]).toBe(255);
  });
  test('o modo de página é o 6, e a imagem passa pelo recorte, pelo limiar relativo e pela limpeza', () => {
    const c = ler('src/ler-talao.js');
    expect(c).toMatch(/tessedit_pageseg_mode: '6'/);
    expect(c).toMatch(/recognize\(prepararImagem\(fonte, W, H\), \{ rotateAuto: true \}\)/);
    expect(c).toMatch(/const cx = caixaDaTinta\(limiarAdaptativo\(/);
    expect(c).toMatch(/const pb = semManchas\(limiarAdaptativo\(cinz, w, h, .*, 0, FRACAO\), w, h, manchas\);/);
    // Uma fotografia pequena amplia-se (até ao dobro); medido nos talões desenhados de 900 px.
    expect(c).toMatch(/const f = Math\.min\(2, LADO \/ Math\.max\(sw, sh\)\);/);
  });
});

// 1.60.1: a 1.60.0 publicada ficou em «A ler o talão…» para sempre — o site
// recusava o WebAssembly e o `createWorker` nunca respondia.
describe('a leitura do talão não fica à espera para sempre', () => {
  const { comPrazo, PRAZO_DA_LEITURA } = require('../src/ler-talao');
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());
  test('uma promessa que nunca responde rebenta no prazo', async () => {
    const nunca = new Promise(() => {});
    const r = comPrazo(nunca, 5000, 'não acabou a tempo');
    jest.advanceTimersByTime(5000);
    await expect(r).rejects.toThrow('não acabou a tempo');
  });
  test('uma que responde a tempo passa, e o prazo apaga-se', async () => {
    const r = comPrazo(Promise.resolve('LEITE 0,95'), 5000, 'x');
    await expect(r).resolves.toBe('LEITE 0,95');
    expect(jest.getTimerCount()).toBe(0);
  });
  test('o prazo é largo para a primeira leitura (~5,5 MB num telemóvel), e há um', () => {
    expect(PRAZO_DA_LEITURA).toBeGreaterThanOrEqual(60000);
    const c = ler('src/ler-talao.js');
    expect(c).toMatch(/comPrazo\(Promise\.race\(\[falhaDoTrabalhador, ler\(\)\]\), PRAZO_DA_LEITURA/);
    expect(c).toMatch(/errorHandler: \(e\) => falhou\(/);
  });
  test('a folha diz que não conseguiu, quando a leitura rebenta', () => {
    expect(ler('src/LerFatura.jsx')).toMatch(/\.catch\(\(\) => setErro\('Não foi possível ler as letras desta fotografia/);
  });
});

describe('a política do site deixa correr o motor — e só ele', () => {
  // A cópia em `servidor/nginx/` é a da VPS (estava desatualizada: «só de
  // relatório» e sem a câmara, e foi contra ela que se julgou que o
  // WebAssembly passava).
  const conf = ler('servidor/nginx/seguranca.conf');
  test('a CSP é obrigatória e tem o wasm-unsafe-eval no script-src', () => {
    expect(conf).toMatch(/^add_header Content-Security-Policy "/m);
    expect(conf).not.toMatch(/^add_header Content-Security-Policy-Report-Only/m);
    expect(conf).toMatch(/script-src 'self' 'wasm-unsafe-eval';/);
  });
  test('e não abre o eval de JavaScript nem scripts de fora', () => {
    const script = /script-src([^;]*);/.exec(conf)[1];
    expect(script.trim().split(/\s+/)).toEqual(["'self'", "'wasm-unsafe-eval'"]);
  });
  test('a câmara continua permitida ao próprio site', () => {
    expect(conf).toMatch(/Permissions-Policy "camera=\(self\)/);
  });
});


// 1.60.2 — o PRIMEIRO TALÃO VERDADEIRO (do Lidl, 24/12/2026): «tudo mal». A
// 1.60.0 tirou 3 linhas, duas delas lixo («é A MATIBANCO o FAESO» a 3,86 € e
// uma de 1 720,29 €). O texto abaixo é o que o leitor devolve hoje dessa
// fotografia, à letra — com o NIF do cliente trocado pelo do consumidor final.
const LIDL = `LIDL & Cia - CANTANHEDE
Av Prof Anibal de Oliveira - Cantanhede -
NIF:503340855 C.S. 498.880 EUR
Rua Pé de Mouro 18,2714-510 Sintra “df
EE)        fia C
FATURA SIMPLIFICADA
Original]     Data de Venda: 2026-12-23
NIF...: 999999990
EUR
KINDER JOY 3UN                        4,39 À
PANDORO COM CREME NE LIMÃO            7,99 À
CAPPUCCINO EM SAQUETAS                1,99 A
BOMBONS DE MACAPAO C/RUM              1.99 À
CAPPUCCINO CARAMELO         !      17 1,998
BOMBONS DE MAUAPAO C/ CHOCO         1,99 À
NESTLE AFTER EIGHT                    4,99 A
CHOCOLATE FIND CARAMELO SAL           2,29 A
Pao Rustico Trigo                  ' 1,95 B
BIMBO RUSTIK BAKERY CEREAIS           3,09 B
Total]                               32, 66
MULTIBANCO          :               | 32, 66
Taxa Base Imp. — Val.Total Val.IVA
À 23%     22,46 “º 27,62       5, 16
B 6%      4,75     "> 6560 : 0,99`;

describe('o primeiro talão verdadeiro (Lidl, 24/12/2026)', () => {
  const ler10 = (texto) => produtosDoTalao(linhasDaFatura(dadosDoTalao(texto).linhas));
  test('saem os 10 produtos, com os 10 preços certos, e a soma é o total', () => {
    const d = dadosDoTalao(LIDL);
    expect(d).toMatchObject({ nifEmitente: '503340855', data: '2026-12-23', total: 32.66 });
    const l = ler10(LIDL);
    expect(l.map(x => x.valor)).toEqual([4.39, 7.99, 1.99, 1.99, 1.99, 1.99, 4.99, 2.29, 1.95, 3.09]);
    expect(somaDasLinhas(l)).toBe(32.66);
    expect(l[4].lido).toBe('CAPPUCCINO CARAMELO');   // e não «CAPPUCCINO CARAMELO ! 17»
    expect(l[8].lido).toBe('Pao Rustico Trigo');
  });
  test('o lixo entre as duas colunas sai, e o nome é o pedaço com mais letras', () => {
    expect(textoDoTalao('CAPPUCCINO CARAMELO      eso cs 1,998')).toEqual(['CAPPUCCINO CARAMELO 1,99']);
    expect(textoDoTalao('x         PANDORO COM CREME DE LIMAO        7,99 À')).toEqual(['PANDORO COM CREME DE LIMAO 7,99']);
    expect(textoDoTalao('BOMBONS DE MACAPAO C/ CHOCO.. 1.   1,99 A')).toEqual(['BOMBONS DE MACAPAO C/ CHOCO 1,99']);
    expect(textoDoTalao('| — 3 BIMBO RUSTIK BAKERY CEREAIS B   3,09')).toEqual(['3 BIMBO RUSTIK BAKERY CEREAIS B 3,09']);
    // A letra do IVA colada e lida como algarismo — mas o peso da balança fica.
    expect(textoDoTalao('BOMBONS 1,994')).toEqual(['BOMBONS 1,99']);
    expect(textoDoTalao('0,935 kg x 1,19 EUR/kg      1,11 C')).toEqual(['0,935 kg x 1,19 1,11']);
  });
  test('o «Total» mal lido também é o total', () => {
    expect(totalDoTalao(['Tota])                32, 66'].flatMap(textoDoTalao))).toBe(32.66);
    expect(totalDoTalao(['Total] 32,66'])).toBe(32.66);
    expect(totalDoTalao(['Totalmente novo 3,00'])).toBeNull();
  });
  test('o pagamento e o quadro do IVA nunca entram, mesmo com a palavra «Total» ilegível', () => {
    // O que a 1.60.0 mostrou no telemóvel: o total ilegível, e por isso o
    // pagamento e os impostos tomados por produtos.
    const l = ler10(`KINDER JOY 3UN    4,39 A
PANDORO COM CREME DE LIMAO   7,99 A
BIMBO RUSTIK BAKERY CEREAIS  3,09 B
otl                 15,47
é A MATIBANCO o FAESO ns o. Ns.   3,86
E B 6X ist: ,50 9b oêle 82::1 : - D   1 720,29`);
    expect(l.map(x => x.lido)).toEqual(['KINDER JOY 3UN', 'PANDORO COM CREME DE LIMAO', 'BIMBO RUSTIK BAKERY CEREAIS']);
  });
  test('a folha usa o corte', () => {
    expect(ler('src/LerFatura.jsx')).toMatch(/setLinhasLidas\(produtosDoTalao\(linhasDaFatura\(d\.linhas\)\)\)/);
  });
  test('o corte não apanha compras que se parecem com o fim', () => {
    const l = produtosDoTalao([
      { lido: 'LEITE', valor: 0.95 }, { lido: 'SKIP TOTAL', valor: 2.99 },
      { lido: 'TAXA SACO', valor: 0.10 }, { lido: 'BANCO DE COZINHA', valor: 12.5 },
    ]);
    expect(l.map(x => x.valor)).toEqual([0.95, 2.99, 0.10, 12.5]);
  });
});

describe('a preparação da fotografia verdadeira (1.60.2)', () => {
  const { limiarAdaptativo, semManchas, caixaDaTinta } = require('../src/ler-talao');
  test('o limiar relativo deixa a tinta e apaga o verso cinzento-claro', () => {
    // Papel a 235, o verso por transparência a 205 (13 % abaixo), a tinta a 60.
    const w = 60, h = 20, cinz = new Float32Array(w * h).fill(235);
    for (let y = 5; y < 15; y++) { for (let x = 10; x < 14; x++) cinz[y * w + x] = 60; for (let x = 40; x < 44; x++) cinz[y * w + x] = 205; }
    const pb = limiarAdaptativo(cinz, w, h, 8, 0, 0.25);
    expect(pb[10 * w + 11]).toBe(0);
    expect(pb[10 * w + 41]).toBe(255);
    // A folga fixa da 1.60.0 (10 níveis) apanhava o verso — era o defeito.
    expect(limiarAdaptativo(cinz, w, h, 8, 10)[10 * w + 41]).toBe(0);
  });
  test('as manchas pequenas saem e as letras ficam', () => {
    const w = 20, h = 10, pb = new Uint8ClampedArray(w * h).fill(255);
    pb[2 * w + 2] = 0; pb[2 * w + 3] = 0;                            // um ponto de 2
    for (let y = 2; y < 8; y++) for (let x = 10; x < 14; x++) pb[y * w + x] = 0;  // uma letra de 24
    semManchas(pb, w, h, 5);
    expect(pb[2 * w + 2]).toBe(255);
    expect(pb[5 * w + 11]).toBe(0);
  });
  test('a caixa da tinta é o papel; uma caixa que não se percebe é a imagem inteira', () => {
    const w = 100, h = 100, pb = new Uint8ClampedArray(w * h).fill(255);
    for (let y = 10; y < 90; y += 2) for (let x = 30; x < 70; x++) pb[y * w + x] = 0;
    expect(caixaDaTinta(pb, w, h)).toEqual({ x0: 30, y0: 10, x1: 69, y1: 88 });
    const vazia = new Uint8ClampedArray(w * h).fill(255);
    expect(caixaDaTinta(vazia, w, h)).toEqual({ x0: 0, y0: 0, x1: 99, y1: 99 });
  });
});
