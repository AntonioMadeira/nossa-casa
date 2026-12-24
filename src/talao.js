// O texto de um TALÃO fotografado (24/12/2026, 1.60.0) — puro, sem navegador.
//
// O leitor de letras (`src/ler-talao.js`) devolve o talão em texto, com os
// enganos de quem lê uma imagem: «0.95» em vez de «0,95», «1, 29» com um
// espaço, um «O» onde era um zero. Isto arruma o texto para o leitor de linhas
// das faturas (`linhasDaFatura`, `src/fatura-linhas.js`), que foi escrito para
// o texto de um PDF e espera a vírgula portuguesa.
//
// E tira do talão o que o código QR traria: o NIF da loja, a data e o total.
// Uma fotografia nem sempre apanha o código — o talão é comprido e o código
// está no fundo —, e sem ele a loja e o dia têm de vir de algum lado.
import { nifValido } from './fatura-qr';

// «0.95» → «0,95» e «0.935 kg» → «0,935 kg»: um ponto entre algarismos, com
// 2 ou 3 casas e nada colado a seguir, é a vírgula lida mal. «1.250,00» (o
// ponto dos milhares) fica: tem uma vírgula a seguir.
// «1, 29» → «1,29»: o espaço que a leitura mete depois da vírgula.
const LINHA_DA_BALANCA = /^\d+(?:,\d{1,3})?\s*(?:kg|g|l|lt|un|uni)?\s*[x×*]\s*\d/i;
export function textoDoTalao(texto) {
  return String(texto || '').split(/\r?\n/).map((l) => {
    let x = l
      .replace(/(\d)\s*,\s+(\d{2})(?!\d)/g, '$1,$2')
      .replace(/(\d)\.(\d{2,3})(?![\d,])/g, '$1,$2')
      // «O,95» / «0,9S»: letras parecidas com algarismos, só dentro de um valor.
      .replace(/\b[Oo](?=,\d{2}\b)/g, '0')
      .replace(/(\d,\d)[Ss](?!\w)/g, '$15')
      .replace(/\s+/g, ' ')
      .trim();
    // A letra do IVA no fim, depois do valor, lida com acento («À», «Á»):
    // medido a 24/12 — ficava colada ao nome do produto («IOG NAT PACK4 À»).
    x = x.replace(/(\d,\d{2})\s+[A-DÀ-Ä]\s*$/, '$1');
    // A linha da balança («0,935 kg x 1,19 €/kg  1,11») não tem nome: é do
    // produto de cima. O «€/kg» lê-se mal («EUR/Kkg», «€/Kg») e as letras que
    // sobram faziam dela um produto chamado «/Kkg» (medido a 24/12). Fica só
    // com os números, a unidade e o «x».
    if (LINHA_DA_BALANCA.test(x)) x = x.replace(/(?:€|\beur\b)?\s*\/\s*\S*/gi, ' ').replace(/€|\beur\b/gi, ' ').replace(/\s+/g, ' ').trim();
    return x;
  }).filter(Boolean);
}

// O NIF da loja: o primeiro NIF VÁLIDO que vem a seguir a «NIF»,
// «Contribuinte», «N.I.F.», «NIPC» ou «PT» — que nos talões está no cabeçalho,
// antes do NIF do cliente. O algarismo de controlo é o que impede um número de
// telefone ou de uma rua de passar por NIF.
const ROTULO_NIF = /(?:n\.?\s*i\.?\s*f\.?|nipc|contribuinte(?:\s*n\.?[ºo°]?)?|\bpt)\s*[:.\-]?\s*(\d[\d\s]{8,11})/gi;
export function nifDoTalao(linhas) {
  const texto = (Array.isArray(linhas) ? linhas : textoDoTalao(linhas)).join('\n');
  for (const m of texto.matchAll(ROTULO_NIF)) {
    const nif = m[1].replace(/\s/g, '').slice(0, 9);
    if (nif.length === 9 && nifValido(nif)) return nif;
  }
  return null;
}

// A data: a primeira «dd-mm-aaaa», «dd/mm/aaaa», «dd.mm.aaaa» ou «aaaa-mm-dd»
// que seja um dia que existe. Devolve «aaaa-mm-dd», como o código QR.
export function dataDoTalao(linhas) {
  const texto = (Array.isArray(linhas) ? linhas : textoDoTalao(linhas)).join('\n');
  const candidatos = [];
  for (const m of texto.matchAll(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/g)) candidatos.push({ i: m.index, a: +m[1], m: +m[2], d: +m[3] });
  for (const m of texto.matchAll(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\b/g)) candidatos.push({ i: m.index, a: +m[3], m: +m[2], d: +m[1] });
  candidatos.sort((x, y) => x.i - y.i);
  for (const c of candidatos) {
    const dt = new Date(Date.UTC(c.a, c.m - 1, c.d));
    if (c.a >= 2000 && c.a <= 2100 && dt.getUTCMonth() === c.m - 1 && dt.getUTCDate() === c.d) {
      return `${c.a}-${String(c.m).padStart(2, '0')}-${String(c.d).padStart(2, '0')}`;
    }
  }
  return null;
}

// O total: o valor da primeira linha que começa por «TOTAL» (não «SUBTOTAL»,
// nem o «Total IVA» do quadro dos impostos).
export function totalDoTalao(linhas) {
  for (const l of (Array.isArray(linhas) ? linhas : textoDoTalao(linhas))) {
    if (!/^total\b/i.test(l) || /\biva\b|\bimposto/i.test(l)) continue;
    const valores = [...l.matchAll(/(\d{1,4}(?:[.\s]\d{3})*,\d{2})(?!\d)/g)].map(m => m[1]);
    if (valores.length) return Number(valores[valores.length - 1].replace(/[.\s]/g, '').replace(',', '.'));
  }
  return null;
}

// Tudo junto: o que o talão diz de si próprio.
export function dadosDoTalao(texto) {
  const linhas = textoDoTalao(texto);
  return { linhas, nifEmitente: nifDoTalao(linhas), data: dataDoTalao(linhas), total: totalDoTalao(linhas) };
}
