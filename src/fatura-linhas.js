// As linhas de uma fatura de supermercado: ler, reconhecer, comparar
// (21/12/2026, o desenho B de design/fatura-com-produtos.dc.html — «avança com
// os três montes»; e «se encontrar o mesmo produto ou semelhante mais barato
// em alguma outra loja tem de me avisar»).
//
// Puro e sem React. O código QR da fatura não traz produtos: as linhas vêm do
// TEXTO da fatura — o PDF, lido no aparelho (`src/ler-pdf.js`).
//
// ── ⚠ Um leitor genérico, à espera das faturas a sério ─────────────────────
//
// Cada cadeia arruma a fatura à sua maneira, e este leitor foi escrito SEM uma
// fatura verdadeira do Continente, do Intermarché ou do Lidl à frente. Lê o
// que é comum: uma linha que acaba num valor é um produto; «2 x 1,29» e
// «0,935 kg x 1,19» dão a quantidade; um valor negativo, ou «desconto»,
// «poupança», «cupão», é um desconto; os totais, o IVA e os pagamentos saltam.
// O que ele falhar vê-se no ecrã — a soma das linhas tem de bater com o total
// do código, e a folha diz quanto falta.
//
// ── ⚠ E não adivinha corredores ─────────────────────────────────────────────
//
// A casa já tirou uma tabela que lia nomes e adivinhava («A APP NÃO ADIVINHA»,
// `src/icone-do-corredor.js`): os corredores são inventados pela família. Um
// produto novo vem com o corredor por escolher, salvo se a casa já o conhece.

import { chaveDoArtigo, precosDe, observacao } from './precos';

// As cadeias nacionais pelo NIF — só o nome da primeira fatura. Confirmados
// em registos públicos a 21/12/2026. O Intermarché NÃO está: cada loja é uma
// empresa com o seu NIF, e a casa aprende-o na primeira fatura de cada uma.
export const CADEIAS = {
  502011475: 'Continente',   // Modelo Continente Hipermercados, S.A.
  503340855: 'Lidl',         // Lidl & Companhia
};
export const cadeiaDoNif = (nif) => CADEIAS[String(nif || '').trim()] || null;

// O texto lido, normalizado para ser chave: «Iog. Nat. Pack4» e «IOG NAT
// PACK4» são a mesma linha.
export const chaveDoLido = (texto) => chaveDoArtigo(texto);

const VALOR = /(-?\d{1,4}(?:[.\s]\d{3})*,\d{2})(?!\d)/g;
const numero = (s) => Number(String(s).replace(/[.\s]/g, '').replace(',', '.'));

// O que não é um produto: totais, impostos, pagamentos, cabeçalhos.
const NAO_E_PRODUTO = new RegExp([
  '\\bsub-?total', '\\btotal\\b', '\\biva\\b', '\\bbase\\b', '\\bincid', '\\btaxa\\b',
  'multibanco', '\\bmb\\b', 'mb way', 'numer[aá]rio', 'dinheiro', '\\btroco\\b', '\\bpago\\b', 'pagamento',
  'cart[aã]o', 'visa', 'mastercard', '\\bnif\\b', 'contribuinte', '\\batcud\\b', 'fatura', 'factura',
  '\\bdata\\b', '\\bhora\\b', 'operador', 'obrigado', 'saldo', 'pontos', 'acumulad',
  // ⚠ Nem «caixa» nem «original»: «Ovos caixa 12» e «Sumo original» são compras.
  'processado', 'certificad', 'duplicado', '\\bp[aá]g', 'documento', 'cliente',
].join('|'), 'i');
const E_DESCONTO = /desc(onto)?\b|desc\.|promo|poupan|cup[aã]o|oferta|vale\b|redu[cç][aã]o|cart[aã]o continente|lidl plus/i;
// As linhas que costumam não ser compras de casa. Vêm já em «Ignorados», e
// tiram-se de lá com um toque.
const IGNORAR_POR_OMISSAO = /\bsaco|\btara\b|dep[oó]sito|vasilhame|taxa (de )?saco/i;

// «2 X 1,29», «2 x 1,29 €», «0,935 kg x 1,19 €/kg», «0,935KG X 1,19»
const QUANTIDADE = /(\d+(?:,\d{1,3})?)\s*(kg|g|l|lt|un|uni)?\s*[x×*]\s*(\d{1,4},\d{2})/i;

// O texto (linhas já separadas, ou um bloco) → as linhas da fatura.
//
// Devolve [{ lido, valor, quantidade, unidade, unitario, tipo }], com `tipo`
// 'produto' ou 'desconto'. Pára no primeiro «TOTAL» depois de haver produtos:
// o que vem a seguir são os quadros do IVA e do pagamento.
export function linhasDaFatura(texto) {
  const brutas = (Array.isArray(texto) ? texto : String(texto || '').split(/\r?\n/))
    .map(l => String(l || '').replace(/\s+/g, ' ').trim()).filter(Boolean);
  const linhas = [];
  // Uma descrição sem valor fica à espera: há faturas que escrevem o nome
  // numa linha e «2 X 1,29   2,58» na de baixo.
  let pendente = null;
  const unidadeDe = (u) => (/k?g/i.test(u || '') ? 'kg' : /l/i.test(u || '') ? 'l' : 'un');
  for (const l of brutas) {
    if (linhas.length && /^(sub-?)?total\b/i.test(l)) break;
    const valores = [...l.matchAll(VALOR)].map(m => m[1]);
    const q = QUANTIDADE.exec(l);
    const descricao = l.replace(QUANTIDADE, ' ').replace(VALOR, ' ')
      .replace(/€|eur\b|\/\s*kg|\b[A-D]\b(?=\s*$)|\b\d{1,2}(?:,\d+)?\s*%/gi, ' ')
      .replace(/\s+/g, ' ').trim();
    const temTexto = /[a-zà-ú]{2,}/i.test(descricao);
    // Só valores, sem descrição, debaixo de um nome à espera: são dele.
    if (!temTexto && valores.length && pendente) {
      const valor = numero(valores[valores.length - 1]);
      if (valor > 0) linhas.push({
        lido: pendente, valor,
        quantidade: q ? numero(q[1]) : null, unidade: q ? unidadeDe(q[2]) : null,
        unitario: q ? numero(q[3]) : null, tipo: 'produto',
      });
      pendente = null;
      continue;
    }
    // Só a quantidade, sem descrição: é da linha de cima (ou o total dela).
    if (!temTexto && q && linhas.length) {
      const ant = linhas[linhas.length - 1];
      ant.quantidade = numero(q[1]);
      ant.unidade = unidadeDe(q[2]);
      ant.unitario = numero(q[3]);
      const resto = valores.filter(v => v !== q[3]);
      if (resto.length) ant.valor = numero(resto[resto.length - 1]);
      continue;
    }
    if (!temTexto) continue;
    if (NAO_E_PRODUTO.test(descricao) && !E_DESCONTO.test(descricao)) { pendente = null; continue; }
    if (!valores.length) { pendente = descricao.slice(0, 80); continue; }
    pendente = null;
    const valor = numero(valores[valores.length - 1]);
    const desconto = valor < 0 || E_DESCONTO.test(descricao);
    const linha = {
      lido: descricao.slice(0, 80),
      valor: desconto ? -Math.abs(valor) : valor,
      quantidade: q ? numero(q[1]) : null,
      unidade: q ? unidadeDe(q[2]) : null,
      unitario: q ? numero(q[3]) : null,
      tipo: desconto ? 'desconto' : 'produto',
    };
    if (linha.valor === 0) continue;
    linhas.push(linha);
  }
  return linhas;
}

// A soma das linhas (produtos e descontos), em cêntimos certos.
export const somaDasLinhas = (linhas) =>
  Math.round((linhas || []).reduce((a, l) => a + Math.round(l.valor * 100), 0)) / 100;

// Quanto falta (ou sobra) para o total do código: 0 quando bate.
export const diferencaDoTotal = (linhas, total) =>
  Math.round((Number(total || 0) * 100) - Math.round(somaDasLinhas(linhas) * 100)) / 100;

// O nome que se propõe para um produto novo: a linha lida, em minúsculas com a
// primeira maiúscula — e COM OS ACENTOS que a fatura não traz (22/12/2026,
// «corrige os acentos»: «PAO DE FORMA» dava «Pao de forma», e passava).
//
// Os acentos vêm, por esta ordem, das palavras que a CASA já escreveu (os
// produtos e a lista de compras: se lá está «Pão de forma», «PAO» é «pão») e
// de uma lista curta de palavras de mercearia que só se escrevem de uma
// maneira. Uma palavra que não está em nenhuma fica como veio: corrige-se no
// ecrã, como antes. Só se põem acentos — nunca se troca uma palavra por outra.
export const PALAVRAS_COM_ACENTO = [
  'pão', 'pães', 'café', 'cafés', 'moído', 'moída', 'açúcar', 'feijão', 'grão', 'limão', 'limões',
  'maçã', 'maçãs', 'melão', 'mamão', 'maracujá', 'ananás', 'romã', 'abóbora', 'rúcula', 'agrião',
  'brócolos', 'salmão', 'camarão', 'água', 'águas', 'chá', 'néctar', 'óleo', 'requeijão',
  'orégãos', 'pó', 'pêssego', 'pêssegos', 'médio', 'média', 'médios', 'médias', 'almoço',
  'sabão', 'champô', 'lixívia', 'higiénico', 'dentífrica', 'alumínio', 'película', 'plástico',
  'lâminas', 'fécula', 'proteína', 'clássico', 'clássica', 'tradição', 'açores', 'pré',
];
const semAcento = (w) => String(w).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function comAcentos(texto, vocabulario = []) {
  const mapa = new Map(PALAVRAS_COM_ACENTO.map(w => [semAcento(w), w]));
  for (const nome of vocabulario || []) {
    for (const w of String(nome || '').toLowerCase().split(/[^a-zà-ÿ]+/)) {
      if (w && w !== semAcento(w)) mapa.set(semAcento(w), w);
    }
  }
  return String(texto || '').replace(/[a-zà-ÿ]+/gi, (w) => {
    const certo = mapa.get(semAcento(w).toLowerCase());
    return certo && w === w.toLowerCase() ? certo : w;
  });
}
export const nomeSugerido = (lido, vocabulario = []) => {
  const s = comAcentos(String(lido || '').toLowerCase().replace(/\s+/g, ' ').trim(), vocabulario);
  return s ? s[0].toUpperCase() + s.slice(1) : '';
};

// Quão parecidos são dois nomes (0 a 1): as palavras em comum, pelas da menor.
const palavras = (s) => chaveDoArtigo(s).split(' ').filter(p => p.length >= 3);
export const parecenca = (a, b) => {
  const pa = palavras(a), pb = palavras(b);
  if (!pa.length || !pb.length) return 0;
  const em = pa.filter(p => pb.some(q => q === p || (p.length >= 3 && q.startsWith(p)) || (q.length >= 3 && p.startsWith(q))));
  return em.length / Math.min(pa.length, pb.length);
};

// Uma linha → o produto da casa que ela já é, por esta loja.
//
// 1. A casa já disse o que esta linha é, NESTA loja (`lidos` do produto) —
//    é «Reconhecido», ou «Ignorado» se o produto é dos ignorados.
// 2. A mesma linha noutra loja — também serve (a mesma escrita é o mesmo
//    produto).
// 3. Não: é «Novo». Se um produto da casa se parece, vem proposto (o nome e o
//    corredor dele), e escolhê-lo liga em vez de criar.
export function reconhecer(linha, nif, produtos, vocabulario = []) {
  const chave = chaveDoLido(linha.lido);
  const lista = produtos || [];
  const temLido = (p, soNif) => (p.lidos || []).some(x => chaveDoLido(x.texto) === chave && (!soNif || String(x.nif) === String(nif)));
  const direto = lista.find(p => temLido(p, true)) || lista.find(p => temLido(p, false));
  if (direto) return { estado: direto.ignorar ? 'ignorado' : 'ligado', produto: direto.ignorar ? null : direto.nome, corredor: direto.corredor || null };
  if (IGNORAR_POR_OMISSAO.test(linha.lido)) return { estado: 'ignorado', produto: null, corredor: null };
  let melhor = null;
  for (const p of lista) {
    if (p.ignorar) continue;
    const v = parecenca(linha.lido, p.nome);
    if (v >= 0.75 && (!melhor || v > melhor.v)) melhor = { v, p };
  }
  return melhor
    ? { estado: 'novo', produto: melhor.p.nome, corredor: melhor.p.corredor || null, parecido: true }
    : { estado: 'novo', produto: nomeSugerido(linha.lido, [...lista.map(p => p.nome), ...(vocabulario || [])]), corredor: null, parecido: false };
}

// O preço de uma unidade, para comparar o que se compra em tamanhos
// diferentes. Sem quantidade, é o valor da linha.
const porUnidade = (valor, quantidade) => (quantidade > 0 ? valor / quantidade : valor);

// O último preço DESTE produto NESTA loja, antes de hoje — para o «+0,12 €».
export function ultimoNaLoja(precos, produto, loja) {
  const daLoja = precosDe(precos, produto).find(x => x.loja === loja);
  return daLoja ? daLoja.ultimo : null;
}

// ⚠ «Se encontrar o mesmo produto ou semelhante mais barato em alguma outra
// loja tem de me avisar.» O «semelhante» é o produto DA CASA: o Continente
// escreve «LEITE MG UHT» e o Lidl «Leite meio-gordo Milbona», e os dois estão
// ligados a «Leite meio-gordo». A comparação é por esse produto, com os
// preços que a casa pagou — não há preços públicos das cadeias (`precos.js`).
//
// Compara o preço por unidade quando as duas compras têm quantidade (kg, l,
// unidades), e o valor da linha quando não. Avisa a partir de 2 % e de 0,05 €
// de diferença: menos do que isso é ruído.
export function maisBaratoNoutraLoja(precos, produto, loja, valor, quantidade) {
  const chave = chaveDoArtigo(produto);
  const aqui = porUnidade(valor, quantidade);
  let melhor = null;
  const porLoja = new Map();
  for (const p of (precos || [])) {
    if (p.artigo !== chave || !p.loja || p.loja === loja) continue;
    const ant = porLoja.get(p.loja);
    if (!ant || String(p.dia) > String(ant.dia)) porLoja.set(p.loja, p);
  }
  for (const p of porLoja.values()) {
    const comparaPorUnidade = quantidade > 0 && p.quantidade > 0;
    const ali = comparaPorUnidade ? porUnidade(p.valor, p.quantidade) : p.valor;
    const ref = comparaPorUnidade ? aqui : valor;
    const poupa = ref - ali;
    if (poupa < 0.05 || poupa / ref < 0.02) continue;
    // A poupança nesta compra: por unidade × a quantidade de hoje.
    const naCompra = comparaPorUnidade ? Math.round(poupa * quantidade * 100) / 100 : Math.round(poupa * 100) / 100;
    if (!melhor || naCompra > melhor.poupanca) {
      melhor = { loja: p.loja, valor: Math.round(p.valor * 100) / 100, dia: p.dia, porUnidade: comparaPorUnidade,
        unidade: p.unidade || null, unitario: Math.round(ali * 100) / 100, poupanca: naCompra };
    }
  }
  return melhor;
}

// As linhas lidas, prontas para a folha: cada uma com o seu destino, o preço
// da última vez nesta loja e o aviso de outra loja mais barata.
export function prepararLinhas(linhas, { nif, loja, produtos, precos, vocabulario = [] }) {
  return (linhas || []).map((l, i) => {
    if (l.tipo === 'desconto') return { ...l, i, estado: 'desconto' };
    const r = reconhecer(l, nif, produtos, vocabulario);
    const nome = r.produto;
    const anterior = r.estado === 'ligado' && nome ? ultimoNaLoja(precos, nome, loja) : null;
    return {
      ...l, i, estado: r.estado, produto: nome || '', corredor: r.corredor, parecido: !!r.parecido,
      diferenca: anterior != null ? Math.round((l.valor - anterior) * 100) / 100 : null,
      maisBarato: nome && r.estado !== 'ignorado' ? maisBaratoNoutraLoja(precos, nome, loja, l.valor, l.quantidade) : null,
    };
  });
}

// O resumo do aviso: quantos produtos e quanto se poupava.
export const resumoDoMaisBarato = (preparadas) => {
  const com = (preparadas || []).filter(l => l.maisBarato && l.estado !== 'ignorado');
  return { n: com.length, poupanca: Math.round(com.reduce((a, l) => a + l.maisBarato.poupanca, 0) * 100) / 100 };
};

// ── A confirmação ───────────────────────────────────────────────────────────
//
// Cada linha fica a apontar para um produto da casa (criado se é novo, com o
// corredor escolhido); o que se ignorou fica ignorado na próxima fatura desta
// loja; e cada preço é uma observação nova — aditiva (INVARIANTE #2). Sem
// nome de loja não há preço: «quanto custou» sem «onde» não responde a nada.
//
// Devolve a lista nova, os produtos que mudaram (para subir) e as observações.
// `linhas`: [{ lido, valor, quantidade, unidade, tipo, estado, produto, corredor }].
export function aplicarConfirmacao(produtos, linhas, { nif, loja, dia, semCorredor = '-' }) {
  const lojaLimpa = String(loja || '').trim();
  const nifTexto = String(nif || '');
  const lista = (produtos || []).map(p => ({ ...p, lidos: [...(p.lidos || [])] }));
  const porChave = (nome) => lista.find(p => chaveDoArtigo(p.nome) === chaveDoArtigo(nome));
  const mudados = new Set();
  const observacoes = [];
  for (const l of linhas || []) {
    if (l.tipo === 'desconto') continue;
    const chave = chaveDoLido(l.lido);
    // Esta escrita, nesta loja, passa a ser de UM produto só.
    for (const p of lista) {
      const antes = p.lidos.length;
      p.lidos = p.lidos.filter(z => !(String(z.nif) === nifTexto && chaveDoLido(z.texto) === chave));
      if (p.lidos.length !== antes) mudados.add(p);
    }
    const ignorar = l.estado === 'ignorado';
    const nome = ignorar ? String(l.lido).slice(0, 80) : String(l.produto || '').trim().slice(0, 80);
    if (!nome) continue;
    let p = porChave(nome);
    if (!p) { p = { nome, corredor: null, ignorar, lidos: [], idServidor: null }; lista.push(p); }
    if (!ignorar && l.corredor && l.corredor !== semCorredor && p.corredor !== l.corredor) p.corredor = l.corredor;
    p.lidos.push({ nif: nifTexto, texto: String(l.lido).slice(0, 80) });
    mudados.add(p);
    if (!ignorar && lojaLimpa && l.valor > 0) {
      const o = observacao({ rotulo: p.nome, loja: lojaLimpa, valor: l.valor, dia,
        quantidade: l.quantidade, unidade: l.unidade, origem: 'fatura' });
      if (!observacoes.some(z => z.id === o.id)) observacoes.push(o);
    }
  }
  return { lista, mudados: [...mudados], observacoes };
}

// ── A fatura e a lista de compras (22/12/2026, desenho A de
// `design/ligar-faturas-a-lista.dc.html`, «avança com o da própria fatura») ──
//
// Os artigos da lista também se reconhecem: um artigo que só esteve na lista
// (ainda não é produto) entra como produto SEM escritas de loja, e a
// parecença propõe-no — «CAFE MOIDO 250G» dá «Café moído · 250 g». Confirmar
// a linha cria o produto com o nome do artigo, e a ligação fica.
// `lista`: [{ label, s }].
export function produtosComALista(produtos, lista) {
  const tem = new Set((produtos || []).map(p => chaveDoArtigo(p.nome)));
  const mais = [];
  for (const i of lista || []) {
    const k = chaveDoArtigo(i.label);
    if (!k || tem.has(k)) continue;
    tem.add(k);
    mais.push({ nome: String(i.label).trim(), corredor: i.s && i.s !== '-' ? i.s : null, ignorar: false, lidos: [] });
  }
  return [...(produtos || []), ...mais];
}

// Os artigos da lista que vieram nesta fatura: os que uma linha confirmada
// (nova ou reconhecida, não ignorada) aponta pelo nome. Uma vez cada.
// `lista`: [{ id, label, staple }].
export function vieramNaFatura(linhas, lista) {
  const chaves = new Set((linhas || [])
    .filter(l => l.tipo !== 'desconto' && (l.estado === 'novo' || l.estado === 'ligado') && String(l.produto || '').trim())
    .map(l => chaveDoArtigo(l.produto)));
  return (lista || []).filter(i => chaves.has(chaveDoArtigo(i.label)));
}
