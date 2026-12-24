// Uma fatura em PDF SEM código QR, lida pelo texto (24/12/2026, 1.61.0) — puro.
//
// «Nas despesas também deve ser possível ler PDF para além de QR code.» A
// folha já abria o PDF, mas só para procurar o código: sem ele, dizia «Não se
// encontrou o código QR neste PDF» e parava — mesmo com o NIF, a data e o
// total escritos ali, em letras. As faturas da luz, da água, das
// telecomunicações e de muitas lojas online chegam assim: o código vem só na
// versão em papel, ou numa imagem que não se lê.
//
// Isto tira do texto o que o código traria. É menos seguro do que o código —
// o código é o que a AT assina, o texto é o que a loja paginou — e por isso a
// folha deixa CORRIGIR o total, e diz de onde veio.
import { textoDoTalao, dataDoTalao } from './talao';
import { nifValido, CONSUMIDOR_FINAL } from './fatura-qr';

const VALOR = /(\d{1,4}(?:[.\s\u00A0\u202F]\d{3})*,\d{2})(?!\d)/g;
const paraNumero = (s) => Number(s.replace(/[.\s\u00A0\u202F]/g, '').replace(',', '.'));
const valoresDe = (l) => [...l.matchAll(VALOR)].map(m => paraNumero(m[1]));

// Os NIF válidos do texto, por ordem, cada um com a linha onde está. Os que
// vêm a seguir a um rótulo («NIF», «NIPC», «Contribuinte», «PT») e não numa
// linha de IBAN ou NIB — um IBAN começa por «PT50» e o algarismo de controlo
// deixaria passar um em onze.
const ROTULO = /(?:n\.?\s*i\.?\s*f\.?|nipc|contribuinte(?:\s*n\.?[ºo°]?)?|\bpt)(?:\s*(?:do|da)?\s*(?:cliente|adquirente))?\s*[:.\-]?\s*(\d[\d\s]{8,11})/gi;
export function nifsDoTexto(linhas) {
  const achados = [];
  for (const l of linhas) {
    if (/\b(iban|nib|swift|bic)\b/i.test(l)) continue;
    for (const m of l.matchAll(ROTULO)) {
      const nif = m[1].replace(/\s/g, '').slice(0, 9);
      if (nif.length === 9 && nifValido(nif) && !achados.some(a => a.nif === nif)) achados.push({ nif, linha: l });
    }
  }
  return achados;
}

// O total: a linha «a pagar», se houver; senão o MAIOR valor das linhas que
// começam por «Total» e não são parciais («Total ilíquido», «Total do IVA»,
// «Total s/ IVA», «Total de descontos»). O total de uma fatura é sempre maior
// ou igual a cada parcial; um engano aqui vê-se na folha, que o deixa corrigir.
const PARCIAL = /il[íi]quido|\biva\b|imposto|s\s*\/\s*iva|sem\s+iva|desconto|base|incid[êe]ncia|mercadoria|portes|reten[çc][ãa]o|subtotal/i;
export function totalDoTexto(linhas) {
  const aPagar = linhas.find(l => /\b(total\s+)?a\s+pagar\b/i.test(l) && valoresDe(l).length);
  if (aPagar) { const v = valoresDe(aPagar); return v[v.length - 1]; }
  let maior = null;
  for (const l of linhas) {
    if (!/^total\b/i.test(l) || PARCIAL.test(l)) continue;
    for (const v of valoresDe(l)) if (maior == null || v > maior) maior = v;
  }
  if (maior != null) return maior;
  // O talão do Multibanco não diz «Total»: diz «MONTANTE», «VALOR» ou
  // «IMPORTÂNCIA» (1.62.0, a fotografia do talão nas despesas).
  const mb = linhas.find(l => /^(montante|valor|import[âa]ncia)\b/i.test(l) && valoresDe(l).length);
  return mb ? valoresDe(mb)[valoresDe(mb).length - 1] : null;
}

// O IVA: o valor da linha «Total IVA» / «Total do IVA» / «IVA total».
export function ivaDoTexto(linhas) {
  const l = linhas.find(x => /^(total\s+(do\s+)?iva|iva\s+total)\b/i.test(x) && valoresDe(x).length);
  if (!l) return 0;
  const v = valoresDe(l);
  return v[v.length - 1];
}

// O ATCUD: «ATCUD: JJ3K7M2P-1423» — o código de validação e o número.
export function atcudDoTexto(linhas) {
  for (const l of linhas) {
    const m = /\bATCUD\s*[:\-]?\s*([A-Z0-9]{4,}-\d+)/i.exec(l);
    if (m) return m[1].slice(0, 70);
  }
  return '';
}

// O número do documento: «FT 2026A1/123», «FR A/45», «FS 1/1423».
export function numeroDoTexto(linhas) {
  for (const l of linhas) {
    const m = /\b(F[TRS]|FAC)\s+([A-Z0-9][\w.\-]*\/\d+)\b/i.exec(l);
    if (m) return `${m[1].toUpperCase()} ${m[2]}`;
  }
  return '';
}

// Tudo junto. `nifsDaCasa` é `{ nome: nif }`: um NIF da casa no texto é o
// do CLIENTE, e a loja é o primeiro NIF que não é de ninguém da casa — numa
// fatura da luz o NIF do cliente vem no topo e o da empresa no rodapé, e a
// ordem sozinha enganava-se.
//
// `nifAdquirente`: o NIF da casa, ou o que vem numa linha «cliente» /
// «adquirente», ou um NIF de pessoa que não é o da loja, ou CONSUMIDOR_FINAL se o texto o disser, ou `null` — não se
// sabe, e a folha pergunta.
//
// Devolve `null` se não houver nada por onde pegar (nem NIF da loja nem total).
export function faturaDoTexto(texto, nifsDaCasa = {}) {
  const linhas = Array.isArray(texto) ? textoDoTalao(texto.join('\n')) : textoDoTalao(texto);
  const daCasa = new Set(Object.values(nifsDaCasa || {}).filter(Boolean));
  const nifs = nifsDoTexto(linhas);
  const deCliente = (a) => daCasa.has(a.nif) || /cliente|adquirente/i.test(a.linha);
  // Um NIF que começa por 1, 2 ou 3 é de uma pessoa; de 5 a 9, de uma empresa
  // ou entidade. A loja é quase sempre uma empresa: um NIF de pessoa que não é
  // da casa (um cliente que a casa ainda não registou) não passa por loja
  // enquanto houver um de empresa no texto.
  const singular = (a) => /^[123]/.test(a.nif);
  const candidatos = nifs.filter(a => !deCliente(a));
  const emitente = candidatos.find(a => !singular(a)) || candidatos[0] || null;
  const cliente = nifs.find(a => daCasa.has(a.nif))
    || nifs.find(a => a !== emitente && /cliente|adquirente/i.test(a.linha))
    || nifs.find(a => a !== emitente && singular(a)) || null;
  const total = totalDoTexto(linhas);
  if (!emitente && total == null) return null;
  return {
    nifEmitente: emitente ? emitente.nif : null,
    nifAdquirente: cliente ? cliente.nif
      : linhas.some(l => /consumidor\s+final/i.test(l)) ? CONSUMIDOR_FINAL : null,
    data: dataDoTalao(linhas),
    numero: numeroDoTexto(linhas),
    atcud: atcudDoTexto(linhas),
    iva: ivaDoTexto(linhas),
    total,
    linhas,
  };
}
