// Os artigos da casa (22/12/2026, o desenho B de
// `design/compras-com-despensa.dc.html` — «avança com a lista que sugere»).
//
// Por trás da lista de compras há o que a casa JÁ COMPROU: os produtos das
// faturas, os artigos das idas fechadas e os preços pagos. Isto junta-os num
// catálogo, um artigo por nome, e diz de cada um:
//
//   - quando foi comprado pela última vez (e o último «Ainda há»);
//   - de quanto em quanto tempo se compra — o RITMO, que a casa escolhe;
//   - se está NA ALTURA de voltar à lista.
//
// Puro e sem React. Nada aqui se grava: o ritmo e o «Ainda há» vivem no
// produto (`produtos.ritmo`, `produtos.ainda_ha_em`), e a última compra
// CALCULA-SE do histórico — não há uma data escrita que dois telefones
// pudessem pôr diferente.
//
// ⚠ A chave é o nome inteiro, normalizado (`chaveDoArtigo`). «Café moído · 250 g»
// da lista e «Café moído 250g» de uma fatura são dois artigos até alguém os
// escrever igual — a app não adivinha que são o mesmo. Quem sabe que são
// JUNTA-OS (ver `juntosDe`, abaixo).

import { chaveDoArtigo } from './precos';
import { TODAY } from './format';

export const RITMOS = [
  { valor: 'cada-ida', titulo: 'Cada ida', dias: 0, explica: 'Volta à lista em todas as idas.' },
  { valor: 'semanal', titulo: 'Semanal', dias: 7, explica: 'Sugere-se uma semana depois da última compra.' },
  { valor: 'quinzenal', titulo: 'Quinzenal', dias: 14, explica: 'Sugere-se duas semanas depois da última compra.' },
  { valor: 'mensal', titulo: 'Mensal', dias: 30, explica: 'Sugere-se um mês depois da última compra.' },
  { valor: 'pedido', titulo: 'Só quando pedir', dias: null, explica: 'Nunca entra sozinho: põe-se na lista quando faz falta.' },
];
export const ritmoDe = (valor) => RITMOS.find(r => r.valor === valor) || RITMOS[RITMOS.length - 1];

const UM_DIA = 86400000;
const hojeEmMs = () => Date.UTC(TODAY.y, TODAY.m, TODAY.d);

// Dias desde uma chave `dAAAA-MM-DD` (ou `AAAA-MM-DD`), ou desde um instante
// em milissegundos. `null` quando não se percebe.
export function diasDesde(quando, hoje = hojeEmMs()) {
  if (quando == null || quando === '') return null;
  if (typeof quando === 'number') {
    const d = new Date(quando);
    return Math.round((hoje - Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())) / UM_DIA);
  }
  const m = /^d?(\d{4})-(\d{2})-(\d{2})/.exec(String(quando));
  if (!m) return null;
  return Math.round((hoje - Date.UTC(+m[1], +m[2] - 1, +m[3])) / UM_DIA);
}

// ── Juntar dois artigos (22/12/2026) ────────────────────────────────────
//
// «Café moído · 250 g» e «Café moído 250g» são o mesmo, e só a casa o sabe.
// Juntar o primeiro ao segundo NÃO reescreve nada do que ficou para trás — os
// preços são observações aditivas (INVARIANTE #2) e o histórico das idas é o
// que foi: o nome que sai fica como mais uma ESCRITA do produto que fica, nos
// `lidos`, marcada `junto`. A partir daí, tudo o que tiver esse nome — uma ida
// antiga, um preço, uma linha de fatura, um artigo da lista — conta como o
// outro. Desfaz-se com «Desligar» na ficha do produto, como qualquer escrita.
//
// Sem campo novo no servidor: os `lidos` são um JSON e aceitam a marca.
export const escritaJunta = (nome) => ({ nif: '', texto: String(nome || '').trim().slice(0, 80), junto: true });

// chave do nome que saiu → o nome do produto que ficou.
export function juntosDe(produtos) {
  const m = new Map();
  for (const p of produtos || []) {
    if (!p || p.ignorar || !p.nome) continue;
    for (const l of p.lidos || []) {
      if (!l || !l.junto) continue;
      const c = chaveDoArtigo(l.texto);
      if (c && c !== chaveDoArtigo(p.nome)) m.set(c, String(p.nome).trim());
    }
  }
  return m;
}

// Os preços com os nomes juntos a contar como o que ficou: a observação não
// muda (é do servidor e é aditiva), muda a chave por que se lê.
// A mesma lista enquanto os preços e os produtos forem os mesmos: os ecrãs
// põem-na nas dependências de um `useMemo`, e uma lista nova a cada desenho
// refazia as linhas da fatura a cada tecla.
let ultimo = { precos: null, produtos: null, saida: [] };
export function precosComJuntos(precos, produtos) {
  if (ultimo.precos === precos && ultimo.produtos === produtos) return ultimo.saida;
  const juntos = juntosDe(produtos);
  const saida = !juntos.size ? (precos || [])
    : (precos || []).map(p => (juntos.has(p.artigo) ? { ...p, artigo: chaveDoArtigo(juntos.get(p.artigo)) } : p));
  ultimo = { precos, produtos, saida };
  return saida;
}

// As idas que se guardam (22/12/2026). Eram as DEZ mais recentes — com idas
// semanais, dois meses e meio —, e um artigo comprado de três em três meses
// perdia a última compra: «Está na altura» dizia «nunca comprado», e um
// mensal entrava na lista todas as semanas. Guarda-se o último ANO, o mesmo
// que os preços (`precos`, em src/pocketbase.js), com um teto para uma casa
// que fecha muitas idas pequenas. O ecrã do histórico continua a mostrar dez.
export const IDAS_TETO = 120;
export function idasQueFicam(idas, agora = Date.now()) {
  const desde = agora - 366 * 86400000;
  return (idas || [])
    .filter(h => h && Number(h.at) >= desde)
    .sort((a, b) => Number(b.at) - Number(a.at))
    .slice(0, IDAS_TETO);
}

const menor = (a, b) => (a == null ? b : b == null ? a : Math.min(a, b));

// O catálogo. Entradas:
//   produtos   [{ nome, corredor, ignorar, ritmo, aindaHaEm }]
//   historico  [{ at, artigos: [{ rotulo, corredor }] }]   — as idas fechadas
//   precos     [{ rotulo, dia, valor }]
//   lista      [{ label, s, staple, est }]                  — a ida de agora
// Devolve [{ nome, chave, corredor, ritmo, ultima, desde, naLista, preco, naAltura }],
// por nome. `ultima`: dias desde a última compra; `desde`: desde a última
// compra OU o último «Ainda há», o que for mais recente.
export function artigosDaCasa({ produtos = [], historico = [], precos = [], lista = [], hoje = hojeEmMs() } = {}) {
  const porChave = new Map();
  const juntos = juntosDe(produtos);
  // `nome` de um artigo que se juntou a outro dá a entrada do outro, e não lhe
  // muda o nome (`juntou` diz a quem chama que foi assim).
  const entrada = (nomeEscrito) => {
    const juntou = juntos.has(chaveDoArtigo(nomeEscrito));
    const nome = juntou ? juntos.get(chaveDoArtigo(nomeEscrito)) : nomeEscrito;
    const chave = chaveDoArtigo(nome);
    if (!chave) return null;
    if (!porChave.has(chave)) {
      porChave.set(chave, { nome: String(nome).trim(), chave, corredor: null, ritmo: null, habitual: false,
        ultima: null, aindaHa: null, fora: null, naLista: false, preco: null, diaDoPreco: null, ignorar: false });
    }
    const e = porChave.get(chave);
    e.juntou = juntou;
    return e;
  };

  for (const h of historico || []) {
    const dias = diasDesde(h && h.at, hoje);
    for (const a of (h && h.artigos) || []) {
      const e = entrada(a.rotulo);
      if (!e) continue;
      e.ultima = menor(e.ultima, dias);
      if (!e.corredor && a.corredor && a.corredor !== '-') e.corredor = a.corredor;
    }
  }
  for (const p of precos || []) {
    const e = entrada(p.rotulo || p.artigo);
    if (!e) continue;
    const dias = diasDesde(p.dia, hoje);
    e.ultima = menor(e.ultima, dias);
    if (dias != null && (e.diaDoPreco == null || dias < e.diaDoPreco)) { e.diaDoPreco = dias; e.preco = Number(p.valor) || null; }
  }
  for (const i of lista || []) {
    const e = entrada(i.label);
    if (!e) continue;
    e.naLista = true;
    if (!e.juntou) e.nome = String(i.label).trim();
    if (i.s && i.s !== '-') e.corredor = i.s;
    if (i.staple) e.habitual = true;
    if (e.preco == null && Number(i.est) > 0) e.preco = Number(i.est);
  }
  // O produto manda no nome, no corredor e no ritmo — é o que a casa escolheu.
  for (const p of produtos || []) {
    const e = entrada(p.nome);
    // Um produto com o nome de um que se juntou a outro (outro telemóvel ainda
    // não o apagou) não manda em nada: manda o que ficou.
    if (!e || e.juntou) continue;
    if (p.ignorar) { e.ignorar = true; continue; }
    e.nome = String(p.nome).trim();
    if (p.corredor && p.corredor !== '-') e.corredor = p.corredor;
    if (p.ritmo) e.ritmo = p.ritmo;
    e.aindaHa = diasDesde(p.aindaHaEm, hoje);
    e.fora = diasDesde(p.foraEm, hoje);
  }

  return [...porChave.values()]
    .filter(e => !e.ignorar && !foiTirado(e))
    .map(({ ignorar, diaDoPreco, habitual, juntou, fora, ...e }) => {
      const ritmo = e.ritmo || (habitual ? 'cada-ida' : 'pedido');
      const desde = menor(e.ultima, e.aindaHa);
      return { ...e, ritmo, desde, naAltura: estaNaAltura({ ...e, ritmo, desde }) };
    })
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
}

// Tirado dos artigos da casa (22/12/2026, «Tirar»): sai do catálogo até
// voltar a acontecer alguma coisa DEPOIS desse dia — uma compra, um preço, ou
// estar na lista. No próprio dia da saída, uma compra desse dia não o traz:
// foi provavelmente a última, e é por isso que se tirou.
export function foiTirado(e) {
  if (!e || e.fora == null || e.naLista) return false;
  return e.ultima == null || e.ultima >= e.fora;
}

// Na altura de voltar: não está na lista, e o ritmo venceu. «Cada ida» está
// na altura sempre que não está na lista — se saiu, foi à mão, e a app
// lembra-o (salvo um «Ainda há» desta semana). «Só quando pedir» nunca. Um ritmo com prazo e sem compra nenhuma
// conhecida também está — não há nada que diga que ainda há.
export function estaNaAltura(a) {
  if (!a || a.naLista) return false;
  const r = ritmoDe(a.ritmo);
  if (r.dias == null) return false;
  // «Cada ida» com um «Ainda há» desta semana fica de fora até à seguinte:
  // foi alguém a dizer «desta vez não».
  if (r.dias === 0) return !(a.aindaHa != null && a.aindaHa < 7);
  return a.desde == null || a.desde >= r.dias;
}

// Os que ENTRAM SOZINHOS na próxima ida (22/12/2026). Ao fechar uma ida, a
// app olha para a seguinte: entra quem vai estar na altura no DIA dela —
// `horizonte` dias à frente —, e não só quem já está hoje. Um semanal
// comprado há cinco dias entra numa ida daqui a três; um mensal comprado há
// uma semana, não. O catálogo tem de já contar as compras da ida que fecha e
// ter na lista o que passa para a seguinte (esses não entram outra vez).
// «Só quando pedir» nunca entra.
export function entramNaProxima(catalogo, horizonte = 7) {
  const h = Math.max(0, Math.round(Number(horizonte) || 0));
  const mais = (d) => (d == null ? null : d + h);
  return (catalogo || []).filter(a => ritmoDe(a.ritmo).dias != null
    && estaNaAltura({ ...a, desde: mais(a.desde), aindaHa: mais(a.aindaHa) }));
}

// A frase debaixo de um artigo DA LISTA (22/12/2026). O `by` é texto fixo —
// «Artigo habitual», «Adicionado por Rita», «Pelo ritmo · mensal» —, escrito
// quando o artigo nasceu; o ritmo muda depois, nos Artigos da casa ou em
// Produtos e preços. A frase segue o ritmo de AGORA: «Artigo habitual» só
// para «Cada ida», o nome do ritmo para os outros, e o resto da frase (quem
// o pediu) fica. `ritmo` é o do produto, ou nulo quando a casa não o escolheu
// — aí vale o habitual da lista.
const SO_O_RITMO = /^(Artigo habitual|Pelo ritmo)(?: · (?:cada ida|semanal|quinzenal|mensal|só quando pedir))?(?: · |$)/i;
export function fraseDaLista(by, staple, ritmo) {
  const resto = String(by || '').replace(SO_O_RITMO, '').trim();
  const r = ritmo || (staple ? 'cada-ida' : null);
  const titulo = r === 'cada-ida' ? 'Artigo habitual'
    : r && ritmoDe(r).dias ? ritmoDe(r).titulo : null;
  if (!titulo) return resto;
  return resto ? `${titulo} · ${resto}` : titulo;
}

// O que dizer debaixo do nome: o ritmo e a última vez.
export function quandoFoi(a) {
  const r = ritmoDe(a.ritmo).titulo.toLowerCase();
  const d = a.ultima;
  const ultima = d == null ? 'nunca comprado' : d <= 0 ? 'comprado hoje' : d === 1 ? 'comprado ontem' : `comprado há ${d} dias`;
  const ainda = a.aindaHa != null && (a.ultima == null || a.aindaHa < a.ultima)
    ? ` · «ainda há» ${a.aindaHa <= 0 ? 'hoje' : a.aindaHa === 1 ? 'ontem' : `há ${a.aindaHa} dias`}` : '';
  return `${r} · ${ultima}${ainda}`;
}

const semAcentos = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

// As sugestões para o que se está a escrever: primeiro os que COMEÇAM assim,
// depois os que o têm no meio; os que já estão na lista vão no fim (veem-se,
// para não se pôr duas vezes, mas não à frente dos que faltam).
export function sugestoes(catalogo, texto, max = 5) {
  const q = semAcentos(texto);
  if (!q) return [];
  const comeca = [], tem = [];
  for (const a of catalogo || []) {
    const n = semAcentos(a.nome);
    if (n.startsWith(q) || n.split(/\s+/).some(p => p.startsWith(q))) comeca.push(a);
    else if (n.includes(q)) tem.push(a);
  }
  const ordem = (l) => [...l.filter(a => !a.naLista), ...l.filter(a => a.naLista)];
  return [...ordem(comeca), ...ordem(tem)].slice(0, max);
}

// Já existe um artigo com este nome? (para não oferecer «Criar» de um que há)
export const existe = (catalogo, texto) => {
  const c = chaveDoArtigo(texto);
  return !!c && (catalogo || []).some(a => a.chave === c);
};
