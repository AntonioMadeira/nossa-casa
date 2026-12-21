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

// O texto de uma página em LINHAS, pela posição de cada pedaço: o pdf.js dá
// pedaços soltos («IOG NAT», «PACK4», «1,29»), e uma linha da fatura é o que
// está à mesma altura, da esquerda para a direita.
async function linhasDaPagina(pagina) {
  const { items } = await pagina.getTextContent();
  const porAltura = [];
  for (const it of items) {
    const txt = String(it.str || '');
    if (!txt.trim()) continue;
    const y = it.transform[5], x = it.transform[4];
    let linha = porAltura.find(l => Math.abs(l.y - y) <= 2.5);
    if (!linha) { linha = { y, pedacos: [] }; porAltura.push(linha); }
    linha.pedacos.push({ x, txt, fim: x + (it.width || 0) });
  }
  return porAltura.sort((a, b) => b.y - a.y).map(l => {
    const ps = l.pedacos.sort((a, b) => a.x - b.x);
    let s = '', fim = null;
    for (const p of ps) { s += (fim != null && p.x - fim > 1 ? ' ' : '') + p.txt; fim = p.fim; }
    return s.replace(/\s+/g, ' ').trim();
  }).filter(Boolean);
}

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

// O PDF inteiro, numa só abertura: o código (como acima) e o TEXTO, em linhas,
// das primeiras dez páginas — as linhas dos produtos de uma fatura de
// supermercado (`src/fatura-linhas.js`). Um PDF digitalizado (uma fotografia
// dentro de um PDF) não tem texto: `linhas` vem vazio, e a folha di-lo.
export async function lerPdf(ficheiro, lado, procurar) {
  const pdfjs = await carregarPdfjs();
  const dados = new Uint8Array(await ficheiro.arrayBuffer());
  const tarefa = pdfjs.getDocument({ data: dados, isEvalSupported: false, enableXfa: false });
  try {
    const doc = await tarefa.promise;
    const linhas = [];
    for (let n = 1; n <= Math.min(doc.numPages, 10); n++) {
      const pagina = await doc.getPage(n);
      linhas.push(...await linhasDaPagina(pagina));
      pagina.cleanup();
    }
    let codigo = null;
    for (const n of paginasAVer(doc.numPages)) {
      const pagina = await doc.getPage(n);
      const base = pagina.getViewport({ scale: 1 });
      const vista = pagina.getViewport({ scale: lado / Math.max(base.width, base.height) });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(vista.width);
      canvas.height = Math.round(vista.height);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await pagina.render({ canvasContext: ctx, viewport: vista }).promise;
      codigo = procurar(canvas);
      pagina.cleanup();
      if (codigo) break;
    }
    return { codigo, linhas };
  } finally {
    tarefa.destroy();
  }
}
