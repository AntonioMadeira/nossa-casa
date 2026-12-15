// Digitalizar um documento (15/12/2026, `design/digitalizar-documento.dc.html`).
//
// A câmara encontra a folha, a pessoa acerta os cantos, e a app endireita a
// página, tira a mesa e a sombra, e junta as páginas num PDF — TUDO NO
// TELEMÓVEL. A fotografia não sai do aparelho antes de ser um PDF; depois é o
// caminho de sempre: o PDF sobe, e o servidor da casa lê-o página a página.
//
// ⚠ O nome não é `digitalizar.js`: ao lado do `Digitalizar.jsx`, só a
// maiúscula os separava, e no Windows o `import './Digitalizar'` podia cair
// neste.
//
// Puro de propósito: sem React, sem DOM e sem plataforma, para se provar em
// Node (`__tests__/digitalizar.test.js`). A peça que mexe na câmara e nas telas
// é `src/Digitalizar.jsx`.
//
// ⚠ Sem OpenCV. O desenho previa o OpenCV.js (~9 MB e WebAssembly, que pedia
// mais uma exceção na regra de segurança do site). Uma folha numa mesa é a
// mancha clara maior da imagem, e os cantos tiram-se do contorno dela — umas
// cem linhas, e os cantos acertam-se à mão quando a mesa também é clara.

// ── A homografia ─────────────────────────────────────────────────────────────
// A transformação de perspetiva que leva 4 pontos `de` a 4 pontos `para`:
// 8 equações, eliminação de Gauss com pivô. Devolve os 9 coeficientes.
export function homografia(de, para) {
  const A = [], b = [];
  for (let k = 0; k < 4; k++) {
    const [x, y] = de[k], [u, v] = para[k];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
  }
  for (let i = 0; i < 8; i++) {
    let m = i;
    for (let r = i + 1; r < 8; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r;
    [A[i], A[m]] = [A[m], A[i]]; [b[i], b[m]] = [b[m], b[i]];
    if (Math.abs(A[i][i]) < 1e-12) return null; // três cantos em linha: não há folha
    for (let r = i + 1; r < 8; r++) {
      const f = A[r][i] / A[i][i];
      for (let c = i; c < 8; c++) A[r][c] -= f * A[i][c];
      b[r] -= f * b[i];
    }
  }
  const h = new Array(8);
  for (let i = 7; i >= 0; i--) {
    let s = b[i];
    for (let c = i + 1; c < 8; c++) s -= A[i][c] * h[c];
    h[i] = s / A[i][i];
  }
  return [...h, 1];
}

export const aplicar = (H, x, y) => {
  const w = H[6] * x + H[7] * y + H[8];
  return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w];
};

// ── Os cantos ────────────────────────────────────────────────────────────────
// Sempre pela mesma ordem: cima-esquerda, cima-direita, baixo-direita,
// baixo-esquerda. O de cima à esquerda é o de menor x+y; os outros seguem à
// volta do centro, no sentido dos ponteiros.
export function ordenarCantos(pts) {
  const cx = pts.reduce((s, p) => s + p[0], 0) / 4, cy = pts.reduce((s, p) => s + p[1], 0) / 4;
  const volta = [...pts].sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
  let i0 = 0;
  volta.forEach((p, i) => { if (p[0] + p[1] < volta[i0][0] + volta[i0][1]) i0 = i; });
  return [0, 1, 2, 3].map(k => volta[(i0 + k) % 4].slice());
}

// Quando não se encontra a folha: a imagem inteira. Era um retângulo 10 % para
// dentro, e uma fotografia que JÁ é só a folha (da galeria, ou um ecrã) perdia
// o princípio de cada linha — visto na primeira prova pela galeria, 15/12/2026.
// Se houver mesa à volta, os cantos arrastam-se até à folha.
export const cantosPorOmissao = (w, h) => [[0, 0], [w, 0], [w, h], [0, h]];

export const escalarCantos = (cantos, f) => cantos.map(([x, y]) => [x * f, y * f]);

const area = (q) => {
  let s = 0;
  for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; s += a[0] * b[1] - b[0] * a[1]; }
  return Math.abs(s) / 2;
};

// ── Cinzento ─────────────────────────────────────────────────────────────────
export function cinzentoDe(rgba, w, h) {
  const g = new Float32Array(w * h);
  for (let k = 0, o = 0; k < w * h; k++, o += 4) g[k] = 0.299 * rgba[o] + 0.587 * rgba[o + 1] + 0.114 * rgba[o + 2];
  return g;
}

function desfocar(g, w, h) {
  const t = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = g[y * w + Math.max(0, x - 1)], b = g[y * w + x], c = g[y * w + Math.min(w - 1, x + 1)];
    t[y * w + x] = (a + b + c) / 3;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = t[Math.max(0, y - 1) * w + x], b = t[y * w + x], c = t[Math.min(h - 1, y + 1) * w + x];
    out[y * w + x] = (a + b + c) / 3;
  }
  return out;
}

// O limiar de Otsu: o valor que melhor separa os claros dos escuros.
export function otsu(g) {
  const hist = new Float64Array(256);
  for (let k = 0; k < g.length; k++) hist[Math.max(0, Math.min(255, g[k] | 0))]++;
  let total = g.length, soma = 0;
  for (let i = 0; i < 256; i++) soma += i * hist[i];
  let sB = 0, wB = 0, melhor = 0, limiar = 127;
  for (let i = 0; i < 256; i++) {
    wB += hist[i]; if (!wB) continue;
    const wF = total - wB; if (!wF) break;
    sB += i * hist[i];
    const mB = sB / wB, mF = (soma - sB) / wF, v = wB * wF * (mB - mF) * (mB - mF);
    if (v > melhor) { melhor = v; limiar = i; }
  }
  return limiar;
}

function envolvente(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cruz = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const baixo = [], cima = [];
  for (const q of p) { while (baixo.length >= 2 && cruz(baixo[baixo.length - 2], baixo[baixo.length - 1], q) <= 0) baixo.pop(); baixo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (cima.length >= 2 && cruz(cima[cima.length - 2], cima[cima.length - 1], q) <= 0) cima.pop(); cima.push(q); }
  return baixo.slice(0, -1).concat(cima.slice(0, -1));
}

// O quadrilátero de maior área com vértices no polígono convexo: para cada
// diagonal (i, k), o melhor j de um lado e o melhor l do outro.
function maiorQuadrilatero(h) {
  const n = h.length;
  const tri = (a, b, c) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
  let melhor = -1, q = null;
  for (let i = 0; i < n; i++) for (let k = i + 2; k < n; k++) {
    let bj = -1, j0 = -1, bl = -1, l0 = -1;
    for (let j = i + 1; j < k; j++) { const a = tri(h[i], h[j], h[k]); if (a > bj) { bj = a; j0 = j; } }
    for (let l = k + 1; l < n + i; l++) { const a = tri(h[k], h[l % n], h[i]); if (a > bl) { bl = a; l0 = l % n; } }
    if (j0 < 0 || l0 < 0) continue;
    if (bj + bl > melhor) { melhor = bj + bl; q = [h[i], h[j0], h[k], h[l0]]; }
  }
  return q;
}

// ── Encontrar a folha ────────────────────────────────────────────────────────
// `g` é o cinzento de uma imagem PEQUENA (240 a 640 px de lado). A folha é a
// mancha clara maior: limiar de Otsu, a maior região ligada, o contorno dela
// (os extremos de cada linha chegam para o contorno convexo), e os quatro
// cantos são o quadrilátero de maior área lá dentro. Devolve os cantos
// ordenados, ou `null` quando não há uma folha que se distinga da mesa.
export function encontrarFolha(g0, w, h) {
  const g = desfocar(desfocar(g0, w, h), w, h);
  const t = otsu(g);
  const n = w * h, rotulo = new Int32Array(n);
  const pilha = new Int32Array(n);
  let melhor = 0, melhorArea = 0, prox = 0;
  for (let s = 0; s < n; s++) {
    if (rotulo[s] || g[s] <= t) continue;
    prox++; let topo = 0, area0 = 0;
    pilha[topo++] = s; rotulo[s] = prox;
    while (topo) {
      const k = pilha[--topo]; area0++;
      const x = k % w, y = (k / w) | 0;
      if (x > 0 && !rotulo[k - 1] && g[k - 1] > t) { rotulo[k - 1] = prox; pilha[topo++] = k - 1; }
      if (x < w - 1 && !rotulo[k + 1] && g[k + 1] > t) { rotulo[k + 1] = prox; pilha[topo++] = k + 1; }
      if (y > 0 && !rotulo[k - w] && g[k - w] > t) { rotulo[k - w] = prox; pilha[topo++] = k - w; }
      if (y < h - 1 && !rotulo[k + w] && g[k + w] > t) { rotulo[k + w] = prox; pilha[topo++] = k + w; }
    }
    if (area0 > melhorArea) { melhorArea = area0; melhor = prox; }
  }
  // Pequena demais (não é a folha) ou a imagem toda (a mesa é tão clara como ela).
  if (!melhor || melhorArea < n * 0.1 || melhorArea > n * 0.97) return null;
  // Uma mancha que enche três bordas da imagem não é uma folha em cima da mesa:
  // é a mesa clara colada à folha (ou a folha a sair do enquadramento). Os
  // cantos seriam os da fotografia, inventados — melhor deixá-los à pessoa.
  const naBorda = (k0, passo, quantos) => {
    let c = 0;
    for (let i = 0; i < quantos; i++) if (rotulo[k0 + i * passo] === melhor) c++;
    return c / quantos > 0.3;
  };
  const bordas = [naBorda(0, 1, w), naBorda((h - 1) * w, 1, w), naBorda(0, w, h), naBorda(w - 1, w, h)]
    .filter(Boolean).length;
  if (bordas >= 3) return null;
  const pts = [];
  for (let y = 0; y < h; y++) {
    let a = -1, b = -1;
    for (let x = 0; x < w; x++) if (rotulo[y * w + x] === melhor) { if (a < 0) a = x; b = x; }
    if (a >= 0) { pts.push([a, y]); pts.push([b + 1, y]); }
  }
  let casca = envolvente(pts);
  if (casca.length > 120) { const passo = casca.length / 120; casca = Array.from({ length: 120 }, (_, i) => casca[Math.floor(i * passo)]); }
  if (casca.length < 4) return null;
  const q = maiorQuadrilatero(casca);
  if (!q || area(q) < n * 0.1) return null;
  return ordenarCantos(q);
}

// A folha está parada? As últimas deteções, todas com folha, e nenhum canto se
// mexeu mais do que `tolerancia` (em fração da diagonal da imagem).
export function cantosQuietos(historico, w, h, tolerancia = 0.025) {
  if (historico.length < 3 || historico.some(c => !c)) return false;
  const diag = Math.hypot(w, h), ref = historico[historico.length - 1];
  return historico.every(c => c.every((p, k) => Math.hypot(p[0] - ref[k][0], p[1] - ref[k][1]) <= diag * tolerancia));
}

// ── Endireitar ───────────────────────────────────────────────────────────────
// O tamanho da página: as proporções dos lados (o maior de cada par), com o
// lado maior em `lado` px. Uma fatura em A4 sai A4; um talão sai comprido.
export function tamanhoDeSaida(cantos, lado = 1800) {
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const [a, b, c, e] = cantos;
  const larg = Math.max(d(a, b), d(e, c)), alt = Math.max(d(a, e), d(b, c));
  const f = lado / Math.max(larg, alt, 1);
  return { w: Math.max(1, Math.round(larg * f)), h: Math.max(1, Math.round(alt * f)) };
}

// Leva a folha (os `cantos` na imagem `rgba` de `w`×`h`) para um retângulo de
// `ow`×`oh`, com interpolação bilinear. Devolve RGBA.
//
// `margem` (fração do lado maior) corta um pouco para DENTRO dos cantos: um
// canto que caiu dois píxeis na mesa deixava, no modo «Documento», um
// tracejado preto ao longo da borda da página. Visto na primeira digitalização
// a sério, 15/12/2026.
export function endireitar(rgba, w, h, cantos, ow, oh, margem = 0) {
  const m = margem * Math.max(ow, oh);
  const H = homografia([[-m, -m], [ow + m, -m], [ow + m, oh + m], [-m, oh + m]], cantos);
  const out = new Uint8ClampedArray(ow * oh * 4);
  if (!H) return out;
  for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) {
    const [u, v] = aplicar(H, x + 0.5, y + 0.5);
    const uu = Math.min(w - 1.001, Math.max(0, u - 0.5)), vv = Math.min(h - 1.001, Math.max(0, v - 0.5));
    const xi = uu | 0, yi = vv | 0, fx = uu - xi, fy = vv - yi;
    const o = (y * ow + x) * 4, p = (yi * w + xi) * 4, q = p + w * 4;
    for (let ch = 0; ch < 3; ch++) {
      out[o + ch] = (rgba[p + ch] * (1 - fx) + rgba[p + 4 + ch] * fx) * (1 - fy)
        + (rgba[q + ch] * (1 - fx) + rgba[q + 4 + ch] * fx) * fy;
    }
    out[o + 3] = 255;
  }
  return out;
}

// ── O modo «Documento» ───────────────────────────────────────────────────────
// Cada ponto compara-se com a média da sua vizinhança (imagem integral): a
// sombra e o papel amarelado sobem a branco, as letras ficam pretas, e o
// servidor lê melhor. Numa mancha escura (um logótipo) a vizinhança também é
// escura, e aí decide o valor absoluto — senão o logótipo saía oco.
export function modoDocumento(rgba, w, h) {
  const g = cinzentoDe(rgba, w, h);
  const W = w + 1, I = new Float64Array(W * (h + 1));
  for (let y = 0; y < h; y++) {
    let s = 0;
    for (let x = 0; x < w; x++) { s += g[y * w + x]; I[(y + 1) * W + x + 1] = I[y * W + x + 1] + s; }
  }
  const R = Math.max(4, Math.round(Math.max(w, h) / 60));
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - R), y1 = Math.min(h, y + R + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - R), x1 = Math.min(w, x + R + 1);
      const m = (I[y1 * W + x1] - I[y0 * W + x1] - I[y1 * W + x0] + I[y0 * W + x0]) / ((x1 - x0) * (y1 - y0));
      const k = y * w + x, r = g[k] / (m + 1);
      const v = m < 110 ? (g[k] < 110 ? 0 : 255)
        : r > 0.88 ? 255 : Math.max(0, Math.min(255, ((r - 0.55) / 0.33) * 255));
      out[k * 4] = out[k * 4 + 1] = out[k * 4 + 2] = v; out[k * 4 + 3] = 255;
    }
  }
  return out;
}

// ── O PDF ────────────────────────────────────────────────────────────────────
// As dimensões e o número de componentes de um JPEG, lidos do marcador SOF.
export function dimensoesDoJPEG(b) {
  if (!b || b[0] !== 0xFF || b[1] !== 0xD8) return null;
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xFF) { i++; continue; }
    const m = b[i + 1];
    if (m === 0xD8 || m === 0x01 || (m >= 0xD0 && m <= 0xD7)) { i += 2; continue; }
    const len = (b[i + 2] << 8) | b[i + 3];
    if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) {
      return { h: (b[i + 5] << 8) | b[i + 6], w: (b[i + 7] << 8) | b[i + 8], componentes: b[i + 9] };
    }
    i += 2 + len;
  }
  return null;
}

// Um PDF com uma página por JPEG, sem biblioteca. A página tem 595 pt de largura
// (A4) ao alto, ou 842 ao baixo, e a altura das proporções da imagem.
export function pdfDeJPEGs(jpegs) {
  const enc = (s) => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 0xFF; return u; };
  const partes = [], offs = [];
  let pos = 0;
  const add = (x) => { const u = typeof x === 'string' ? enc(x) : x; partes.push(u); pos += u.length; };
  const n = jpegs.length, total = 2 + 3 * n;
  const obj = (num, ...corpo) => { offs[num] = pos; add(`${num} 0 obj\n`); corpo.forEach(add); add('\nendobj\n'); };
  add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Kids [${jpegs.map((_, i) => `${3 + 3 * i} 0 R`).join(' ')}] /Count ${n} >>`);
  jpegs.forEach((jpeg, i) => {
    const d = dimensoesDoJPEG(jpeg);
    if (!d) throw new Error('Uma das páginas não é um JPEG.');
    const W = d.w >= d.h ? 842 : 595, Hh = +(W * d.h / d.w).toFixed(2);
    const p = 3 + 3 * i;
    obj(p, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${Hh}] /Resources << /XObject << /Im0 ${p + 2} 0 R >> >> /Contents ${p + 1} 0 R >>`);
    const conteudo = `q ${W} 0 0 ${Hh} 0 0 cm /Im0 Do Q`;
    obj(p + 1, `<< /Length ${conteudo.length} >>\nstream\n${conteudo}\nendstream`);
    const cor = d.componentes === 1 ? '/DeviceGray' : d.componentes === 4 ? '/DeviceCMYK' : '/DeviceRGB';
    obj(p + 2, `<< /Type /XObject /Subtype /Image /Width ${d.w} /Height ${d.h} /ColorSpace ${cor} /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, '\nendstream');
  });
  const xref = pos;
  add(`xref\n0 ${total + 1}\n0000000000 65535 f \n`);
  for (let k = 1; k <= total; k++) add(`${String(offs[k]).padStart(10, '0')} 00000 n \n`);
  add(`trailer\n<< /Size ${total + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(pos);
  let o = 0;
  partes.forEach(u => { out.set(u, o); o += u.length; });
  return out;
}

// O máximo de páginas de um documento digitalizado.
export const MAX_PAGINAS = 10;
