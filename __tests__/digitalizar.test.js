/**
 * Digitalizar um documento (15/12/2026, `design/digitalizar-documento.dc.html`).
 * ============================================================================
 *
 * «avança, ao lado do fotografar, em documento». A câmara encontra a folha, a
 * pessoa acerta os cantos, e a app endireita a página, tira a mesa e a sombra,
 * e junta as páginas num PDF — tudo no telemóvel.
 *
 * O que se prova aqui é a parte que não precisa de câmara (`src/digitalizar-imagem.js`):
 * a folha encontra-se numa mesa, de lado e rodada; a página endireitada tem as
 * cores nos sítios certos; o modo «Documento» apaga a sombra e guarda as letras;
 * e o PDF escrito à mão é um PDF — cada entrada da tabela de referências aponta
 * para o objeto que diz.
 *
 * E a ligação: «Digitalizar» aparece ao lado do «Fotografar» só onde já se
 * aceita um PDF (o anexo de saúde, a fatura, o documento de um contrato), e
 * nunca nas fotografias de um equipamento, que não são folhas.
 */
const fs = require('fs');
const path = require('path');
const {
  homografia, aplicar, ordenarCantos, encontrarFolha, cantosQuietos, tamanhoDeSaida,
  endireitar, modoDocumento, dimensoesDoJPEG, pdfDeJPEGs, cinzentoDe, otsu, cantosPorOmissao,
} = require('../src/digitalizar-imagem');

const ler = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

// Uma «fotografia»: uma mesa escura com ruído e uma folha clara nos `cantos`,
// com linhas de texto escuras lá dentro.
function fotografia(w, h, cantos, { mesa = 85, folha = 235 } = {}) {
  const H = homografia(cantos, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  const rgba = new Uint8ClampedArray(w * h * 4);
  let semente = 7;
  const ruido = () => { semente = (semente * 1103515245 + 12345) & 0x7fffffff; return (semente % 21) - 10; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [u, v] = aplicar(H, x + 0.5, y + 0.5);
    let c = mesa + ruido();
    if (u >= 0 && u <= 1 && v >= 0 && v <= 1) {
      c = folha;
      const linha = (v * 30) % 1;
      if (u > 0.1 && u < 0.85 && v > 0.1 && v < 0.9 && linha < 0.25 && ((u * 40) | 0) % 3) c = 40;
    }
    const o = (y * w + x) * 4;
    rgba[o] = rgba[o + 1] = rgba[o + 2] = c; rgba[o + 3] = 255;
  }
  return rgba;
}
const perto = (a, b, tol) => a.every((p, k) => Math.hypot(p[0] - b[k][0], p[1] - b[k][1]) <= tol);

describe('a homografia', () => {
  test('leva os quatro cantos aos quatro cantos', () => {
    const de = [[12, 30], [200, 18], [220, 300], [5, 280]], para = [[0, 0], [100, 0], [100, 140], [0, 140]];
    const H = homografia(de, para);
    de.forEach((p, k) => {
      const [u, v] = aplicar(H, p[0], p[1]);
      expect(u).toBeCloseTo(para[k][0], 6); expect(v).toBeCloseTo(para[k][1], 6);
    });
  });
  test('três cantos em linha não são uma folha', () => {
    expect(homografia([[0, 0], [1, 1], [2, 2], [3, 3]], [[0, 0], [1, 0], [1, 1], [0, 1]])).toBeNull();
  });
  test('os cantos ordenam-se sempre da mesma maneira, venham como vierem', () => {
    const certo = [[10, 12], [90, 8], [95, 120], [6, 110]];
    expect(ordenarCantos([certo[2], certo[0], certo[3], certo[1]])).toEqual(certo);
    expect(ordenarCantos([certo[1], certo[3], certo[0], certo[2]])).toEqual(certo);
  });
});

describe('encontrar a folha numa mesa', () => {
  const W = 320, H = 240;
  test.each([
    ['de frente', [[60, 30], [250, 32], [252, 215], [58, 212]]],
    ['de lado (perspetiva)', [[90, 25], [240, 45], [270, 220], [40, 200]]],
    ['rodada uns 25°', [[120, 10], [290, 90], [210, 235], [40, 150]]],
  ])('%s: os cantos acertam a 4 px', (_, cantos) => {
    const g = cinzentoDe(fotografia(W, H, cantos), W, H);
    const achados = encontrarFolha(g, W, H);
    expect(achados).not.toBeNull();
    expect(perto(achados, cantos, 4)).toBe(true);
  });
  test('uma mesa tão clara como a folha não dá cantos inventados', () => {
    const g = cinzentoDe(fotografia(W, H, [[60, 30], [250, 32], [252, 215], [58, 212]], { mesa: 236 }), W, H);
    expect(encontrarFolha(g, W, H)).toBeNull();
  });
  test('sem folha nenhuma, também não', () => {
    expect(encontrarFolha(new Float32Array(W * H).fill(90), W, H)).toBeNull();
  });
  test('sem folha, os cantos são os da imagem inteira — nada do documento se corta', () => {
    expect(cantosPorOmissao(1000, 800)).toEqual([[0, 0], [1000, 0], [1000, 800], [0, 800]]);
  });
  test('o limiar separa os claros dos escuros', () => {
    const g = new Float32Array(100).map((_, i) => (i < 50 ? 40 : 220));
    const t = otsu(g);
    expect(t).toBeGreaterThanOrEqual(40); expect(t).toBeLessThan(220);
  });
});

describe('a fotografia tira-se sozinha quando a folha fica parada', () => {
  const c = [[10, 10], [100, 10], [100, 140], [10, 140]];
  const mexido = c.map(([x, y]) => [x + 30, y]);
  test('três deteções iguais: parada', () => expect(cantosQuietos([c, c, c], 320, 240)).toBe(true));
  test('uma que se mexeu: não', () => expect(cantosQuietos([c, mexido, c], 320, 240)).toBe(false));
  test('uma sem folha: não', () => expect(cantosQuietos([c, null, c], 320, 240)).toBe(false));
  test('só duas: ainda não', () => expect(cantosQuietos([c, c], 320, 240)).toBe(false));
});

describe('endireitar', () => {
  test('uma folha A4 sai com as proporções de A4; um talão sai comprido', () => {
    const a4 = tamanhoDeSaida([[0, 0], [210, 0], [210, 297], [0, 297]], 1800);
    expect(a4.h).toBe(1800); expect(a4.w / a4.h).toBeCloseTo(210 / 297, 2);
    const talao = tamanhoDeSaida([[0, 0], [80, 0], [80, 400], [0, 400]], 1800);
    expect(talao.h / talao.w).toBeCloseTo(5, 1);
  });
  test('a metade esquerda da folha fica à esquerda, e a mesa fica de fora', () => {
    // Uma folha de lado, vermelha à esquerda e azul à direita, numa mesa verde.
    const W = 300, H = 300, cantos = [[80, 40], [240, 70], [260, 270], [40, 240]];
    const Hm = homografia(cantos, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    const rgba = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const [u, v] = aplicar(Hm, x + 0.5, y + 0.5), o = (y * W + x) * 4;
      const dentro = u >= 0 && u <= 1 && v >= 0 && v <= 1;
      rgba[o] = dentro && u < 0.5 ? 255 : 0; rgba[o + 1] = dentro ? 0 : 255; rgba[o + 2] = dentro && u >= 0.5 ? 255 : 0; rgba[o + 3] = 255;
    }
    const ow = 100, oh = 140, out = endireitar(rgba, W, H, cantos, ow, oh);
    let erros = 0, verde = 0;
    for (let y = 5; y < oh - 5; y++) for (let x = 5; x < ow - 5; x++) {
      if (Math.abs(x - ow / 2) < 4) continue;
      const o = (y * ow + x) * 4;
      if (out[o + 1] > 100) verde++;
      if (x < ow / 2 ? out[o] < 200 : out[o + 2] < 200) erros++;
    }
    expect(verde).toBe(0);
    expect(erros).toBe(0);
  });
});

describe('o modo «Documento»', () => {
  test('a sombra sobe a branco, as letras ficam pretas, e um logótipo não sai oco', () => {
    const w = 240, h = 240, rgba = new Uint8ClampedArray(w * h * 4);
    const letra = (x, y) => y % 20 < 4 && x > 20 && x < 200 && y > 60;
    const logo = (x, y) => x >= 20 && x < 60 && y >= 10 && y < 50;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const papel = 235 - 0.45 * x;                // sombra a crescer para a direita
      const c = logo(x, y) ? 30 : letra(x, y) ? papel * 0.35 : papel;
      const o = (y * w + x) * 4; rgba[o] = rgba[o + 1] = rgba[o + 2] = c; rgba[o + 3] = 255;
    }
    const d = modoDocumento(rgba, w, h);
    const v = (x, y) => d[(y * w + x) * 4];
    expect(v(220, 70)).toBe(255);   // papel na sombra
    expect(v(10, 200)).toBe(255);   // papel com luz
    expect(v(180, 81)).toBeLessThan(60); // uma letra na sombra
    expect(v(40, 30)).toBe(0);      // o meio do logótipo
  });
});

describe('o PDF, escrito sem biblioteca', () => {
  const jpeg = fs.readFileSync(path.join(__dirname, '..', 'db', 'pocketbase', 'relatorio-ao-contrario.jpg'));
  test('as dimensões vêm do próprio JPEG', () => {
    const d = dimensoesDoJPEG(jpeg);
    expect(d.w).toBeGreaterThan(100); expect(d.h).toBeGreaterThan(100);
    expect([1, 3]).toContain(d.componentes);
    expect(dimensoesDoJPEG(new Uint8Array([1, 2, 3]))).toBeNull();
  });
  test('duas páginas: cabeçalho, fim, e cada referência aponta para o objeto que diz', () => {
    const pdf = pdfDeJPEGs([jpeg, jpeg]);
    const txt = Buffer.from(pdf).toString('latin1');
    expect(txt.startsWith('%PDF-1.4\n')).toBe(true);
    expect(txt.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(txt).toContain('/Count 2');
    expect((txt.match(/\/Subtype \/Image/g) || []).length).toBe(2);
    const inicio = Number(/startxref\n(\d+)/.exec(txt)[1]);
    expect(txt.slice(inicio, inicio + 4)).toBe('xref');
    const linhas = txt.slice(inicio).split('\n');
    const total = Number(linhas[1].split(' ')[1]);
    expect(total).toBe(9);
    for (let k = 1; k < total; k++) {
      const off = Number(linhas[2 + k].slice(0, 10));
      expect(txt.slice(off, off + `${k} 0 obj`.length)).toBe(`${k} 0 obj`);
    }
    // o JPEG vai inteiro, byte a byte, com o comprimento certo
    expect(txt).toContain(`/Length ${jpeg.length} >>`);
    expect(Buffer.from(pdf).indexOf(jpeg)).toBeGreaterThan(0);
  });
  test('uma página que não é JPEG não passa por PDF', () => {
    expect(() => pdfDeJPEGs([new Uint8Array([0, 1, 2, 3])])).toThrow(/JPEG/);
  });
});

describe('onde aparece', () => {
  const anexar = ler('src/AnexarDocumento.jsx');
  test('ao lado do «Fotografar», e só na web e com quem o receba', () => {
    expect(anexar).toMatch(/\['digitalizar', 'digitalizar', 'Digitalizar'\][\s\S]{0,40}\['camara', 'camera', 'Fotografar'\]/);
    expect(anexar).toMatch(/podeDigitalizar\s*=\s*Platform\.OS === 'web'/);
  });
  test('o anexo de saúde e a folha comum (fatura, contrato) recebem o PDF digitalizado', () => {
    expect(ler('src/screens/Saude.jsx')).toMatch(/<BotoesDasFontes[^>]*onDigitalizado=/);
    expect(anexar).toMatch(/onDigitalizado=\{aceitaPDF \?/);
  });
  test('o modo começa em «Documento»', () => {
    expect(ler('src/Digitalizar.jsx')).toMatch(/useState\('doc'\)/);
  });
  test('a câmara para quando o ecrã fecha', () => {
    expect(ler('src/Digitalizar.jsx')).toMatch(/getTracks\(\)\.forEach\(\(?\w+\)? => \w+\.stop\(\)\)/);
  });
});

describe('a borda da página', () => {
  test('com margem, um canto que caiu na mesa não a traz para dentro da página', () => {
    // A folha branca nos cantos certos; os cantos dados estão 3 px para fora, na mesa preta.
    const W = 200, H = 200;
    const rgba = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4, dentro = x >= 40 && x < 160 && y >= 40 && y < 160;
      rgba[o] = rgba[o + 1] = rgba[o + 2] = dentro ? 240 : 0; rgba[o + 3] = 255;
    }
    const fora = [[37, 37], [163, 37], [163, 163], [37, 163]];
    const minimoNaBorda = (out) => { let m = 255; for (let x = 0; x < 120; x++) m = Math.min(m, out[x * 4]); return m; };
    expect(minimoNaBorda(endireitar(rgba, W, H, fora, 120, 120))).toBeLessThan(100);
    expect(minimoNaBorda(endireitar(rgba, W, H, fora, 120, 120, 0.04))).toBeGreaterThan(200);
  });
});
