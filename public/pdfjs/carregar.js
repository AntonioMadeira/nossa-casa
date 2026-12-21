// Carrega o pdf.js para «Ler Fatura» (21/12/2026). Corre como módulo do
// próprio site, só quando alguém escolhe um PDF — ver src/ler-pdf.js.
import * as pdfjs from './pdf.min.js';

pdfjs.GlobalWorkerOptions.workerSrc = new URL('./pdf.worker.min.js', import.meta.url).href;
window.__nossaCasaPdfjs = pdfjs;
window.dispatchEvent(new Event('nossa-casa-pdfjs'));
