// Copia o Tesseract (o leitor de letras) para `public/tesseract/`, de onde o
// site o serve como ficheiro estático (24/12/2026, 1.60.0).
//
// É o que lê a FOTOGRAFIA de um talão nas Compras: os artigos e os preços,
// no próprio telemóvel — a imagem não sai do aparelho. Decisão do dono da
// casa: «no próprio telemóvel», e não no servidor (a VPS tem 856 MB, e foi
// uma leitura de imagem que a deixou sem rede a 15/12).
//
// Porquê assim e não um `import` na app — o mesmo do pdf.js
// (`copiar-pdfjs.mjs`): o Metro não lhe toca, o arranque da app não fica mais
// pesado, e só se descarrega quando alguém lê um talão. Na primeira leitura
// são ~5,5 MB (o motor e o português); o navegador guarda-os.
//
// O que vem:
//   tesseract.min.js                    o cliente (põe `window.Tesseract`)
//   worker.min.js                       o trabalhador, servido do site
//   tesseract-core-lstm.wasm.js         o motor, sem SIMD
//   tesseract-core-simd-lstm.wasm.js    o motor, com SIMD
//   tesseract-core-relaxedsimd-lstm.wasm.js  o motor, com SIMD relaxado — o que
//                                       o Chrome recente escolhe (medido: sem
//                                       ele, a primeira leitura rebentava)
// O navegador descarrega UM dos três motores, o que souber correr.
//   por.traineddata.gz                  o português, «best_int» (1,4 MB)
//
// As versões são as de devDependencies. Depois de as subir:
//
//   npm run tesseract:copiar
//
// O guarda `__tests__/o-talao-le-se-no-telemovel.test.js` confere que a cópia
// é a das versões instaladas.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const nm = (...p) => path.join(raiz, 'node_modules', ...p);
const destino = path.join(raiz, 'public', 'tesseract');
const versaoDe = (pacote) => JSON.parse(fs.readFileSync(nm(...pacote.split('/'), 'package.json'), 'utf8')).version;

fs.mkdirSync(destino, { recursive: true });
const copias = [
  [nm('tesseract.js', 'dist', 'tesseract.min.js'), 'tesseract.min.js'],
  [nm('tesseract.js', 'dist', 'worker.min.js'), 'worker.min.js'],
  [nm('tesseract.js', 'LICENSE.md'), 'LICENSE-tesseract.js'],
  [nm('tesseract.js-core', 'tesseract-core-lstm.wasm.js'), 'tesseract-core-lstm.wasm.js'],
  [nm('tesseract.js-core', 'tesseract-core-simd-lstm.wasm.js'), 'tesseract-core-simd-lstm.wasm.js'],
  [nm('tesseract.js-core', 'tesseract-core-relaxedsimd-lstm.wasm.js'), 'tesseract-core-relaxedsimd-lstm.wasm.js'],
  [nm('@tesseract.js-data', 'por', '4.0.0_best_int', 'por.traineddata.gz'), 'por.traineddata.gz'],
];
for (const [de, para] of copias) {
  if (!fs.existsSync(de)) { console.error(`falta ${de}`); process.exit(1); }
  fs.copyFileSync(de, path.join(destino, para));
}
const versao = `tesseract.js ${versaoDe('tesseract.js')}\ntesseract.js-core ${versaoDe('tesseract.js-core')}\n@tesseract.js-data/por ${versaoDe('@tesseract.js-data/por')}\n`;
fs.writeFileSync(path.join(destino, 'VERSAO'), versao);
console.log(`Tesseract copiado para public/tesseract/:\n${versao}`);
