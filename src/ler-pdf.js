// As páginas de um PDF desenhadas num `canvas`, para se procurar nelas o
// código QR de uma fatura (21/12/2026). Só na web, como o resto de «Ler Fatura».
//
// O pdf.js NÃO vem no pacote da app: está em `public/pdfjs/`, e carrega-se
// aqui, uma vez, quando alguém escolhe um PDF (`scripts/copiar-pdfjs.mjs`
// explica porquê). O PDF é lido neste aparelho — não sobe a lado nenhum.

let carregamento = null;

export function carregarPdfjs() {
  if (typeof window === 'undefined') return Promise.reject(new Error('sem navegador'));
  if (window.__nossaCasaPdfjs) return Promise.resolve(window.__nossaCasaPdfjs);
  if (carregamento) return carregamento;
  carregamento = new Promise((resolve, reject) => {
    const pronto = () => resolve(window.__nossaCasaPdfjs);
    window.addEventListener('nossa-casa-pdfjs', pronto, { once: true });
    const s = document.createElement('script');
    s.type = 'module';
    s.src = '/pdfjs/carregar.js';
    s.onerror = () => {
      window.removeEventListener('nossa-casa-pdfjs', pronto);
      carregamento = null;                 // à próxima, tenta outra vez
      reject(new Error('o leitor de PDF não carregou'));
    };
    document.head.appendChild(s);
  });
  return carregamento;
}

// Que páginas ver, e por que ordem: a primeira, a última, e a segunda. O
// código de uma fatura portuguesa vem quase sempre no fundo da primeira ou
// da última página; ler mais do que três é demorar sem ganhar nada.
export const paginasAVer = (n) => [...new Set([1, n, 2].filter(p => p >= 1 && p <= n))];

// Abre o ficheiro e entrega, página a página, um `canvas` com o lado maior em
// `lado` píxeis. Pára quando `procurar(canvas)` devolver alguma coisa, e
// devolve-a; `null` se nenhuma página a tiver.
export async function procurarNoPdf(ficheiro, lado, procurar) {
  const pdfjs = await carregarPdfjs();
  const dados = new Uint8Array(await ficheiro.arrayBuffer());
  // `isEvalSupported: false` — o pdf.js não compila nada do que vem no
  // ficheiro (a classe de defeito do CVE-2024-4367, já corrigida nesta
  // versão; fica fechada também por aqui). Nem scripts, nem formulários.
  // Quem se destrói no fim é a TAREFA, e não o documento: nesta versão o
  // documento já não tem `destroy`, e o erro no `finally` engolia o código lido.
  const tarefa = pdfjs.getDocument({ data: dados, isEvalSupported: false, enableXfa: false });
  try {
    const doc = await tarefa.promise;
    for (const n of paginasAVer(doc.numPages)) {
      const pagina = await doc.getPage(n);
      const base = pagina.getViewport({ scale: 1 });
      const escala = lado / Math.max(base.width, base.height);
      const vista = pagina.getViewport({ scale: escala });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(vista.width);
      canvas.height = Math.round(vista.height);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      // Fundo branco: uma página sem fundo desenha-se transparente, e o
      // leitor do código vê preto sobre preto.
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await pagina.render({ canvasContext: ctx, viewport: vista }).promise;
      const achado = procurar(canvas);
      pagina.cleanup();
      if (achado) return achado;
    }
    return null;
  } finally {
    tarefa.destroy();
  }
}
