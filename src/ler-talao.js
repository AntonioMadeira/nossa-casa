// Ler as letras de uma fotografia de talão, NESTE aparelho (24/12/2026, 1.60.0).
// Só na web, como o resto de «Ler Fatura».
//
// O Tesseract NÃO vem no pacote da app: está em `public/tesseract/` e carrega-se
// aqui, uma vez, na primeira leitura (`scripts/copiar-tesseract.mjs` explica
// porquê). Tudo — o cliente, o trabalhador, o motor e o português — vem do
// PRÓPRIO site: nada vai a uma CDN, e a fotografia não sai do telemóvel.
let carregamento = null;
export function carregarTesseract() {
  if (typeof window === 'undefined') return Promise.reject(new Error('sem navegador'));
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  if (carregamento) return carregamento;
  carregamento = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = '/tesseract/tesseract.min.js';
    s.onload = () => (window.Tesseract ? resolve(window.Tesseract) : reject(new Error('o leitor de letras não carregou')));
    s.onerror = () => { carregamento = null; reject(new Error('o leitor de letras não carregou')); };
    document.head.appendChild(s);
  });
  return carregamento;
}

// A imagem preparada para ler — MEDIDA a 24/12/2026 no primeiro talão
// verdadeiro (do Lidl, fotografado num telemóvel em cima de uma mesa clara).
//
// Na 1.60.0 a preparação era a de um talão desenhado: toda a fotografia a
// 2400 px e um limiar adaptativo com uma folga FIXA (10 níveis abaixo da média
// local). No papel verdadeiro isso apanhava o texto do VERSO, que se vê por
// transparência, e os códigos de lá: saíram 3 produtos, dois deles lixo. Agora,
// por esta ordem, cada passo medido contra o anterior no mesmo talão:
// 1. Recorta-se ao PAPEL: uma passagem pequena (1200 px) acha a caixa da
//    tinta, e só essa caixa se lê, da fotografia ORIGINAL — o talão ocupa
//    metade da largura, e as letras ganham o dobro dos píxeis.
// 2. Limiar RELATIVO: preto só o que está 25 % abaixo da média local, numa
//    janela larga (1/16 do lado). O verso é cinzento-claro e fica branco; a
//    tinta do talão é preta e fica.
// 3. Tiram-se as manchas pequenas — os pontos que sobram do verso caíam entre
//    o nome e o preço e liam-se como letras («1,99 A» → «1,998»).
// Resultado: 10 produtos de 10, os 10 preços certos, a soma igual ao total.
const LADO = 3200;            // a caixa do papel, no lado maior
const LADO_DA_PROCURA = 1200; // a passagem que acha o papel
const FRACAO = 0.25;          // quanto abaixo da média local é tinta
export function limiarAdaptativo(cinz, w, h, raio, folga = 10, fracao = 0) {
  const S = new Float64Array((w + 1) * (h + 1));      // a imagem integral
  for (let y = 0; y < h; y++) {
    let linha = 0;
    for (let x = 0; x < w; x++) { linha += cinz[y * w + x]; S[(y + 1) * (w + 1) + x + 1] = S[y * (w + 1) + x + 1] + linha; }
  }
  const saida = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - raio), y1 = Math.min(h, y + raio + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - raio), x1 = Math.min(w, x + raio + 1);
      const media = (S[y1 * (w + 1) + x1] - S[y0 * (w + 1) + x1] - S[y1 * (w + 1) + x0] + S[y0 * (w + 1) + x0]) / ((y1 - y0) * (x1 - x0));
      saida[y * w + x] = cinz[y * w + x] < media * (1 - fracao) - folga ? 0 : 255;
    }
  }
  return saida;
}
// Apaga (põe a branco) as manchas pretas com menos de `minimo` píxeis.
export function semManchas(pb, w, h, minimo) {
  const visto = new Uint8Array(w * h), fila = new Int32Array(w * h);
  for (let s = 0; s < w * h; s++) {
    if (pb[s] || visto[s]) continue;
    let n = 0, i = 0;
    fila[n++] = s; visto[s] = 1;
    while (i < n) {
      const p = fila[i++], x = p % w;
      if (x > 0 && !pb[p - 1] && !visto[p - 1]) { visto[p - 1] = 1; fila[n++] = p - 1; }
      if (x < w - 1 && !pb[p + 1] && !visto[p + 1]) { visto[p + 1] = 1; fila[n++] = p + 1; }
      if (p >= w && !pb[p - w] && !visto[p - w]) { visto[p - w] = 1; fila[n++] = p - w; }
      if (p < w * (h - 1) && !pb[p + w] && !visto[p + w]) { visto[p + w] = 1; fila[n++] = p + w; }
    }
    if (n < minimo) for (let k = 0; k < n; k++) pb[fila[k]] = 255;
  }
  return pb;
}
// A caixa da tinta: as colunas com tinta em mais de 1 % da altura, e as linhas
// com mais de 3 píxeis. Uma caixa pequena de mais é uma fotografia que não se
// percebeu — e então lê-se a imagem inteira, como antes.
export function caixaDaTinta(pb, w, h) {
  const col = new Uint32Array(w), lin = new Uint32Array(h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!pb[y * w + x]) { col[x]++; lin[y]++; }
  const limites = (v, n) => { let a = 0, b = v.length - 1; while (a < b && v[a] < n) a++; while (b > a && v[b] < n) b--; return [a, b]; };
  const [x0, x1] = limites(col, h * 0.01), [y0, y1] = limites(lin, 3);
  if (x1 - x0 < w * 0.15 || y1 - y0 < h * 0.3) return { x0: 0, y0: 0, x1: w - 1, y1: h - 1 };
  return { x0, y0, x1, y1 };
}
function cinzentoDe(fonte, sx, sy, sw, sh, w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(fonte, sx, sy, sw, sh, 0, 0, w, h);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const cinz = new Float32Array(w * h);
  for (let i = 0, j = 0; i < d.length; i += 4, j++) cinz[j] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  return { c, ctx, img, cinz };
}
function prepararImagem(fonte, W, H) {
  // 1. O papel, numa passagem pequena.
  const f1 = Math.min(1, LADO_DA_PROCURA / Math.max(W, H));
  const w1 = Math.max(1, Math.round(W * f1)), h1 = Math.max(1, Math.round(H * f1));
  const p1 = cinzentoDe(fonte, 0, 0, W, H, w1, h1);
  const cx = caixaDaTinta(limiarAdaptativo(p1.cinz, w1, h1, Math.max(8, Math.round(Math.min(w1, h1) / 16)), 0, FRACAO), w1, h1);
  const m = 20;   // uma margem, para não cortar a primeira letra
  const sx = Math.max(0, (cx.x0 - m) / f1), sy = Math.max(0, (cx.y0 - m) / f1);
  const sw = Math.min(W - sx, (cx.x1 - cx.x0 + 2 * m) / f1), sh = Math.min(H - sy, (cx.y1 - cx.y0 + 2 * m) / f1);
  // 2. Só o papel, da fotografia original, a preto e branco. Uma fotografia
  //    pequena AMPLIA-SE, até ao dobro: nos talões desenhados de 900 px, sem
  //    isso, o limiar relativo comia traços finos («QUEIJO» → «AUEIJO»).
  const f = Math.min(2, LADO / Math.max(sw, sh));
  const w = Math.max(1, Math.round(sw * f)), h = Math.max(1, Math.round(sh * f));
  const { c, ctx, img, cinz } = cinzentoDe(fonte, sx, sy, sw, sh, w, h);
  // 25 píxeis numa caixa de 3200; numa fotografia mais pequena, menos — senão
  // a vírgula de «1,99» também ia.
  const manchas = Math.max(4, Math.round(25 * (Math.max(w, h) / LADO) ** 2));
  const pb = semManchas(limiarAdaptativo(cinz, w, h, Math.max(8, Math.round(Math.min(w, h) / 16)), 0, FRACAO), w, h, manchas);
  const d = img.data;
  for (let j = 0, i = 0; j < pb.length; j++, i += 4) d[i] = d[i + 1] = d[i + 2] = pb[j];
  ctx.putImageData(img, 0, 0);
  return c;
}

// O texto da imagem. `aoAvancar(0..1)` diz quanto falta — a primeira leitura
// descarrega ~5,5 MB, e um ecrã parado durante isso parece avariado.
// ⚠ Com PRAZO (1.60.1). Na 1.60.0 publicada, a política de segurança do site
// recusava o WebAssembly; o motor morria dentro do trabalhador e o
// `createWorker` nunca respondia — nem sim, nem não. A folha ficou em «A ler o
// talão…» para sempre. Agora um erro do trabalhador, ou o prazo, rebentam a
// promessa, e a folha diz que não conseguiu.
// O prazo é largo: a primeira leitura descarrega ~5,5 MB num telemóvel.
export const PRAZO_DA_LEITURA = 120000;
export function comPrazo(promessa, ms, mensagem) {
  let id;
  const prazo = new Promise((_, rejeitar) => { id = setTimeout(() => rejeitar(new Error(mensagem)), ms); });
  return Promise.race([promessa, prazo]).finally(() => clearTimeout(id));
}
export async function lerTextoDaImagem(fonte, W, H, aoAvancar = () => {}) {
  const Tesseract = await carregarTesseract();
  let falhou = null;
  const falhaDoTrabalhador = new Promise((_, rejeitar) => { falhou = rejeitar; });
  falhaDoTrabalhador.catch(() => {});
  let worker = null;
  const ler = async () => {
    worker = await Tesseract.createWorker('por', 1, {
      workerPath: '/tesseract/worker.min.js',
      corePath: '/tesseract',
      langPath: '/tesseract',
      gzip: true,
      // Sem `blob:`: o trabalhador vem do site, como o resto (`script-src 'self'`,
      // com 'wasm-unsafe-eval' para o motor — `servidor/nginx/seguranca.conf`).
      workerBlobURL: false,
      logger: (m) => {
        if (m && m.status === 'recognizing text' && typeof m.progress === 'number') aoAvancar(0.2 + 0.8 * m.progress);
        else if (m && /loading|initializ/i.test(String(m.status)) && typeof m.progress === 'number') aoAvancar(0.2 * m.progress);
      },
      errorHandler: (e) => falhou(e instanceof Error ? e : new Error(String(e))),
    });
    // PSM 6: um bloco de texto uniforme — o nome e o preço na MESMA linha, mesmo
    // com o talão um pouco torto (medido: o 4 e o 3 partiam-nos em dois). Os
    // espaços entre palavras ficam: o preço é o que está à direita na linha.
    await worker.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' });
    // `rotateAuto`: o Tesseract endireita a imagem antes de ler. Medido no talão
    // inclinado 2°: sem ele, «1,11 C» lia-se «1,1 C€» e a banana ficava com o
    // preço ao quilo em vez do que se pagou.
    const { data } = await worker.recognize(prepararImagem(fonte, W, H), { rotateAuto: true });
    return String((data && data.text) || '');
  };
  try {
    return await comPrazo(Promise.race([falhaDoTrabalhador, ler()]), PRAZO_DA_LEITURA, 'a leitura do talão não acabou a tempo');
  } finally {
    if (worker) worker.terminate().catch(() => {});
  }
}
