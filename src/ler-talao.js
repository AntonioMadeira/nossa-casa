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

// A imagem preparada para ler: com o lado maior em 2400 píxeis (mais pequena, as
// letras de um talão comprido ficam com poucos píxeis; maior, um telemóvel
// demora sem ler melhor), e a PRETO E BRANCO por um limiar ADAPTATIVO — cada
// píxel contra a média da sua vizinhança. Medido a 24/12 num talão inclinado
// 2°, com sombra e fundo escuro: em cinzento, os modos 4 e 3 separavam os
// preços dos nomes (só 1 produto saía); com o limiar e o modo 6, as 8 linhas
// saíram inteiras. A sombra de uma fotografia é lenta e as letras são rápidas:
// o limiar local apaga a primeira e deixa as segundas.
const LADO = 2400;
export function limiarAdaptativo(cinz, w, h, raio, folga = 10) {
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
      const soma = S[y1 * (w + 1) + x1] - S[y0 * (w + 1) + x1] - S[y1 * (w + 1) + x0] + S[y0 * (w + 1) + x0];
      saida[y * w + x] = cinz[y * w + x] < soma / ((y1 - y0) * (x1 - x0)) - folga ? 0 : 255;
    }
  }
  return saida;
}
function prepararImagem(fonte, W, H) {
  const f = Math.min(1, LADO / Math.max(W, H));
  const w = Math.max(1, Math.round(W * f)), h = Math.max(1, Math.round(H * f));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(fonte, 0, 0, w, h);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const cinz = new Float32Array(w * h);
  for (let i = 0, j = 0; i < d.length; i += 4, j++) cinz[j] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  // A janela cresce com a imagem: ~1/60 do lado menor (15 px num talão de 900).
  const pb = limiarAdaptativo(cinz, w, h, Math.max(8, Math.round(Math.min(w, h) / 60)));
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
