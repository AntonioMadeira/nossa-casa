// Copia o pdf.js (o motor de PDF do Firefox) para `public/pdfjs/`, de onde o
// site o serve como ficheiro estático (21/12/2026).
//
// Porquê assim e não um `import` na app: o Metro não chega a tocar-lhe, o
// arranque da app não fica um megabyte e meio mais pesado, e só se descarrega
// quando alguém escolhe um PDF em «Ler Fatura». O `public/pdfjs/carregar.js`
// é que o importa, como módulo do próprio site — cabe no `script-src 'self'`.
//
// A versão é a do `pdfjs-dist` em devDependencies. Depois de a subir:
//
//   npm run pdfjs:copiar
//
// O guarda `__tests__/a-fatura-le-se-de-um-pdf.test.js` confere que a cópia
// é a da versão instalada.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const origem = path.join(raiz, 'node_modules', 'pdfjs-dist');
const destino = path.join(raiz, 'public', 'pdfjs');
const versao = JSON.parse(fs.readFileSync(path.join(origem, 'package.json'), 'utf8')).version;

fs.mkdirSync(destino, { recursive: true });
// A compilação «legacy»: os iPhones com um Safari de há dois anos também a
// correm. Nomes em `.js` e não `.mjs`: o nginx pode não conhecer o `.mjs`, e
// um módulo servido com outro tipo é recusado pelo navegador.
const copias = [
  ['legacy/build/pdf.min.mjs', 'pdf.min.js'],
  ['legacy/build/pdf.worker.min.mjs', 'pdf.worker.min.js'],
  ['LICENSE', 'LICENSE'],
];
for (const [de, para] of copias) fs.copyFileSync(path.join(origem, de), path.join(destino, para));
fs.writeFileSync(path.join(destino, 'VERSAO'), `${versao}\n`);
console.log(`pdf.js ${versao} copiado para public/pdfjs/`);
