// Os produtos da casa e o que ela pagou por eles (21/12/2026, a proposta 4 de
// `design/o-que-o-mercado-faz-dezembro-2.dc.html`; desenho em
// `design/cinco-do-mercado.dc.html`).
//
// Puro. Lê os `produtos` e os `precos` da 1.32.0 e não escreve nada: corrigir
// o corredor ou soltar uma escrita é a loja (`corredorDoProduto`,
// `soltarEscrita`).
//
// ⚠ A comparação entre lojas é a do aviso da fatura (`maisBaratoNoutraLoja`):
// por unidade quando TODAS as últimas compras têm quantidade (kg, l, un), e
// pelo valor da linha quando não. Comparar 0,99 € a unidade com 1,19 € o quilo
// seria afirmar uma coisa que não se sabe.
import { chaveDoArtigo } from './precos';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho',
  'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

const diaIso = (d) => String(d || '').replace(/^d/, '');
export const diaCurto = (d) => { const [, m, dd] = diaIso(d).split('-'); return dd && m ? `${dd}/${m}` : ''; };
export const mesDe = (d) => MESES[Number(diaIso(d).slice(5, 7)) - 1] || '';
const unitario = (p) => (p.quantidade > 0 ? p.valor / p.quantidade : p.valor);
const cent = (v) => Math.round(v * 100) / 100;

// As observações de um produto, da mais antiga para a mais recente.
const observacoesDe = (precos, nome) => {
  const chave = chaveDoArtigo(nome);
  return (precos || []).filter(p => p.artigo === chave && p.loja && p.valor > 0)
    .sort((a, b) => diaIso(a.dia).localeCompare(diaIso(b.dia)));
};

// O que se sabe de um produto: loja a loja, a última compra, e qual sai mais
// barato. `porUnidade` diz em que base se compara (e se desenha o gráfico).
export function resumoDoProduto(precos, nome) {
  const obs = observacoesDe(precos, nome);
  const porLojaMap = new Map();
  for (const p of obs) {
    const a = porLojaMap.get(p.loja) || { loja: p.loja, vezes: 0, primeira: p, ultima: p };
    a.vezes += 1;
    a.ultima = p;               // ordenadas por dia: a última a passar é a mais recente
    porLojaMap.set(p.loja, a);
  }
  const lojas = [...porLojaMap.values()];
  const porUnidade = lojas.length > 0 && lojas.every(a => a.ultima.quantidade > 0);
  const base = (p) => (porUnidade && p.quantidade > 0 ? unitario(p) : p.valor);
  const porLoja = lojas.map(a => {
    const mesmaBase = !porUnidade || a.primeira.quantidade > 0;
    const variacao = a.vezes > 1 && mesmaBase ? cent(base(a.ultima) - base(a.primeira)) : 0;
    return {
      loja: a.loja, vezes: a.vezes, valor: cent(base(a.ultima)), dia: a.ultima.dia,
      unidade: porUnidade ? (a.ultima.unidade || 'un') : null,
      variacao: Math.abs(variacao) >= 0.01 ? variacao : 0, desde: a.primeira.dia,
    };
  }).sort((a, b) => a.valor - b.valor || a.loja.localeCompare(b.loja));
  const ultima = obs.length ? obs[obs.length - 1] : null;
  const daUltima = ultima ? porLoja.find(l => l.loja === ultima.loja) : null;
  const barato = porLoja[0] || null;
  return {
    nome, vezes: obs.length, desde: obs.length ? obs[0].dia : null, porUnidade,
    porLoja, ultima: daUltima,
    // O mais barato só é notícia quando há com que comparar.
    maisBarato: porLoja.length > 1 ? barato : null,
    soUmaLoja: porLoja.length === 1,
    // A última compra foi já na loja mais barata (ou empatada com ela).
    jaNoMaisBarato: !!(daUltima && barato && porLoja.length > 1 && daUltima.valor <= barato.valor),
  };
}

// O aviso de uma linha da lista (23/12/2026, 1.58.0): o artigo está mais
// barato noutra loja do que naquela onde a ida está marcada. «A app também
// pode comparar preços de itens adicionados e alertar para onde estão mais
// baratos.»
//
// ⚠ Só com o preço DESTA loja conhecido. Sem ele não se sabe se a outra é mais
// barata — e um conselho errado sobre onde ir ao sábado custa uma viagem (é a
// mesma prudência do `compararLojas`). Sem loja marcada, nada a dizer.
// O limiar é o do aviso da fatura (`maisBaratoNoutraLoja`): 2 % e 0,05 €.
export function maisBaratoNaLista(precos, rotulo, loja) {
  if (!loja || !rotulo) return null;
  const r = resumoDoProduto(precos, rotulo);
  const aqui = r.porLoja.find(l => l.loja === loja);
  const barato = r.porLoja[0];
  if (!aqui || !barato || barato.loja === loja) return null;
  const poupa = aqui.valor - barato.valor;
  if (poupa < 0.05 || poupa / aqui.valor < 0.02) return null;
  return { loja: barato.loja, valor: barato.valor, unidade: barato.unidade, poupanca: cent(poupa) };
}

// O catálogo: os produtos da casa (os ignorados não são produtos), com o
// resumo de cada um, agrupados por corredor — pela ordem dos corredores da
// casa, e «Sem corredor» no fim. `semCorredor` é o '-' de `src/data.js`.
export function catalogo(produtos, precos, { corredores = [], semCorredor = '-', procurar = '' } = {}) {
  const termo = chaveDoArtigo(procurar);
  const lista = (produtos || [])
    .filter(p => !p.ignorar && p.nome)
    .filter(p => !termo || chaveDoArtigo(p.nome).includes(termo))
    .map(p => ({ ...resumoDoProduto(precos, p.nome), corredor: p.corredor && p.corredor !== semCorredor ? p.corredor : null }))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
  // Os corredores da casa pela ordem dela; um corredor que a casa já não tem
  // (renomeado, apagado) fica com o seu nome, a seguir — não some em «Sem».
  const daCasa = corredores.filter(c => c !== semCorredor);
  const ordem = [...daCasa, ...[...new Set(lista.map(p => p.corredor).filter(c => c && !daCasa.includes(c)))].sort((a, b) => a.localeCompare(b, 'pt'))];
  const grupos = ordem.map(c => ({ corredor: c, produtos: lista.filter(p => p.corredor === c) }));
  const fora = lista.filter(p => !p.corredor || !ordem.includes(p.corredor));
  return [...grupos, { corredor: null, produtos: fora }].filter(g => g.produtos.length);
}

// A frase de cima da ficha: subiu ou desceu na loja da última compra, e qual
// é a mais barata. Nada a dizer, nada se diz.
export function fraseDoProduto(r) {
  if (!r || !r.ultima) return '';
  const partes = [];
  const u = r.ultima;
  if (u.variacao) partes.push({ texto: `Em ${u.loja} ${u.variacao > 0 ? 'subiu' : 'desceu'} `, valor: Math.abs(u.variacao),
    sobe: u.variacao > 0, depois: ` desde ${mesDe(u.desde)}.` });
  if (r.maisBarato && !r.jaNoMaisBarato) partes.push({ texto: `Mais barato em ${r.maisBarato.loja}.` });
  else if (r.jaNoMaisBarato) partes.push({ texto: `É em ${u.loja} que está mais barato.` });
  return partes;
}

// As séries do gráfico: uma por loja, na base do resumo. `x` em dias desde a
// primeira compra, para o eixo ser o tempo e não a ordem das compras.
export function seriesDoProduto(precos, nome) {
  const r = resumoDoProduto(precos, nome);
  const obs = observacoesDe(precos, nome);
  if (!obs.length) return { lojas: [], min: 0, max: 0, dias: 0, de: null, ate: null };
  const t0 = Date.parse(`${diaIso(obs[0].dia)}T00:00:00Z`);
  const x = (p) => Math.round((Date.parse(`${diaIso(p.dia)}T00:00:00Z`) - t0) / 86400000);
  const base = (p) => cent(r.porUnidade && p.quantidade > 0 ? unitario(p) : p.valor);
  const lojas = r.porLoja.map(l => l.loja)
    .sort((a, b) => (r.ultima && a === r.ultima.loja ? -1 : r.ultima && b === r.ultima.loja ? 1 : a.localeCompare(b)))
    .map(loja => ({ loja, pontos: obs.filter(p => p.loja === loja && (!r.porUnidade || p.quantidade > 0)).map(p => ({ x: x(p), v: base(p), dia: p.dia })) }))
    .filter(s => s.pontos.length);
  const vs = lojas.flatMap(s => s.pontos.map(p => p.v));
  return { lojas, min: Math.min(...vs), max: Math.max(...vs), dias: x(obs[obs.length - 1]), de: obs[0].dia, ate: obs[obs.length - 1].dia };
}

// As escritas das faturas ligadas a um produto, com o nome da loja quando a
// casa o conhece. `lojaDoNif` é o `lojaConhecida` da loja.
export const escritasDe = (produto, lojaDoNif) => (produto && produto.lidos ? produto.lidos : [])
  .map(l => ({ nif: String(l.nif || ''), texto: l.texto, ...(l.junto ? { junto: true } : {}), loja: l.junto ? null : (lojaDoNif && lojaDoNif(l.nif)) || null }));

// Soltar uma escrita: deixa de apontar para este produto, e a próxima fatura
// volta a perguntar o que ela é.
export const semAEscrita = (produto, { nif, texto }) => ({
  ...produto,
  lidos: (produto.lidos || []).filter(l => !(String(l.nif || '') === String(nif || '') && l.texto === texto)),
});
