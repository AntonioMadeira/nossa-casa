// O código QR das faturas portuguesas, e o que a casa faz com ele (21/12/2026).
//
// Desde 2022 toda a fatura emitida por um programa certificado traz um código
// QR no fundo (Portaria n.º 195/2020). Dentro dele vem, em texto, o que a AT
// precisa para a conferir: o NIF de quem vende, o NIF de quem compra, a data,
// o número, o ATCUD, o IVA e o total. Lê-lo poupa escrever o valor à mão — e
// guarda o que o IRS de fevereiro vai pedir.
//
// O formato: campos `LETRA:valor` separados por `*`, decimais com ponto, a data
// em AAAAMMDD. Exemplo (inventado):
//
//   A:509123456*B:999999990*C:PT*D:FS*E:N*F:20261219*G:FS 1/1423*
//   H:JJ3K7M2P-1423*I1:PT*I3:31.20*I4:1.87*I7:9.78*I8:2.25*N:4.12*O:47.83*Q:hCHM*R:1234
//
// ⚠ A especificação técnica da AT (o PDF «Especificações Técnicas Código QR»)
// deu 404 nas duas versões, em 21/12/2026. O que aqui está é o que se conhece
// do formato e o que os códigos reais mostram; por isso o leitor é TOLERANTE:
// exige só o mínimo (A, F e O) e ignora o que não reconhece, em vez de recusar
// uma fatura por um campo novo.
//
// ⚠ O QR NÃO traz o nome da loja — só o NIF. O nome escreve-se uma vez e a
// casa lembra-o pelo NIF (`lojaPeloNif`).
//
// Nada disto sai do dispositivo: o código é lido na câmara ou na imagem, aqui.

export const CONSUMIDOR_FINAL = '999999990';

// As categorias do IRS em que uma despesa pode contar. Os nomes são os do
// Portal das Finanças; `nenhuma` é a saída de quem sabe que aquela fatura não
// conta (uma compra pessoal com o NIF da casa, por exemplo).
//
// ⚠ Quem classifica a fatura, a sério, é a AT, pelo setor da loja. A app
// guarda o que a casa acha e lembra-o por loja — a confirmação final é no
// e-Fatura, e é para isso que serve a lista de fevereiro.
export const CATEGORIAS_IRS = [
  { id: 'gerais', nome: 'Despesas gerais familiares' },
  { id: 'saude', nome: 'Saúde' },
  { id: 'educacao', nome: 'Educação' },
  { id: 'habitacao', nome: 'Habitação' },
  { id: 'lares', nome: 'Lares' },
  { id: 'iva_faturas', nome: 'IVA de faturas' },
  { id: 'nenhuma', nome: 'Não conta para o IRS' },
];
export const nomeDaCategoria = (id) => (CATEGORIAS_IRS.find(c => c.id === id) || CATEGORIAS_IRS[0]).nome;

// Os tipos de documento que NÃO são uma despesa: a nota de crédito devolve
// dinheiro, e os documentos de conferência/orçamento não são faturas.
const NAO_SAO_DESPESA = { NC: 'nota de crédito', ND: 'nota de débito', OR: 'orçamento', PF: 'fatura pró-forma', CM: 'consulta de mesa' };

const numero = (v) => {
  if (v == null || v === '') return null;
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
};

// O texto do código → o que interessa, ou `null` se não for uma fatura.
// Devolve também `motivo` quando É um código da AT mas não serve para despesa.
export function lerCodigoDaFatura(texto) {
  if (typeof texto !== 'string' || !texto.includes('*') || !/(^|\*)A:/.test(texto)) return null;
  const c = {};
  for (const parte of texto.trim().split('*')) {
    const i = parte.indexOf(':');
    if (i < 1) continue;
    c[parte.slice(0, i).trim().toUpperCase()] = parte.slice(i + 1).trim();
  }
  const nifEmitente = (c.A || '').replace(/\D/g, '');
  const data = /^(\d{4})(\d{2})(\d{2})$/.exec(c.F || '');
  const total = numero(c.O);
  if (nifEmitente.length !== 9 || !data || total == null) return null;
  const tipo = (c.D || '').toUpperCase();
  const fatura = {
    nifEmitente,
    nifAdquirente: (c.B || '').replace(/\D/g, '') || CONSUMIDOR_FINAL,
    pais: c.C || 'PT',
    tipo,
    data: `${data[1]}-${data[2]}-${data[3]}`,
    numero: c.G || '',
    atcud: (c.H || '').slice(0, 70),
    iva: numero(c.N) || 0,
    total,
  };
  if (NAO_SAO_DESPESA[tipo]) return { ...fatura, motivo: `É uma ${NAO_SAO_DESPESA[tipo]}, não uma despesa.` };
  if ((c.E || '').toUpperCase() === 'A') return { ...fatura, motivo: 'A fatura foi anulada pela loja.' };
  if (!(total > 0)) return { ...fatura, motivo: 'A fatura tem total zero.' };
  return fatura;
}

// O dígito de controlo do NIF (módulo 11). Um NIF mal escrito no perfil faria
// as faturas de alguém cair em «sem NIF» sem ninguém perceber porquê.
export function nifValido(nif) {
  const n = String(nif || '').replace(/\s/g, '');
  if (!/^\d{9}$/.test(n) || !'1235689'.includes(n[0]) && !['45', '70', '71', '72', '74', '75', '77', '79', '90', '91', '98', '99'].includes(n.slice(0, 2))) return false;
  let soma = 0;
  for (let k = 0; k < 8; k++) soma += Number(n[k]) * (9 - k);
  const resto = soma % 11;
  const controlo = resto < 2 ? 0 : 11 - resto;
  return controlo === Number(n[8]);
}

export const formatarNif = (nif) => {
  const n = String(nif || '').replace(/\D/g, '');
  return n.length === 9 ? `${n.slice(0, 3)}\u00A0${n.slice(3, 6)}\u00A0${n.slice(6)}` : n;
};

// De quem é este NIF, entre os da casa. `nifs` é `{ nome: nif }`.
export function pessoaDoNif(nif, nifs) {
  if (!nif || nif === CONSUMIDOR_FINAL) return null;
  return Object.keys(nifs || {}).find(nome => nifs[nome] === nif) || null;
}

// O que a casa lembra de uma loja, pelo NIF: o nome que lhe deu, o envelope e a
// categoria da última vez. `faturas` são as da casa, a mais recente primeiro
// ou não — escolhe-se pela data.
export function lojaPeloNif(nif, faturas) {
  const da = (faturas || []).filter(f => f.nifEmitente === nif)
    .sort((a, b) => String(b.data).localeCompare(String(a.data)));
  if (!da.length) return null;
  const ult = da[0];
  return { nome: ult.loja || '', envelope: ult.envelope || null, categoria: ult.categoria || null };
}

// ── O IRS do ano ─────────────────────────────────────────────────────────────
//
// `faturas`: { id, data 'AAAA-MM-DD', valor, loja, nifEmitente, nifAdquirente,
// categoria, pessoa (nome ou null), confirmada }. Devolve, por pessoa, o total
// e as categorias, mais o grupo das sem NIF de ninguém da casa.
//
// ⚠ Um total é a SOMA da lista que se mostra: o `total` de cada pessoa é a soma
// das categorias dela, e o da casa é a soma das pessoas. Nunca uma contagem ao
// lado.
export const SEM_NIF = '';
export function resumoDoIrs(faturas, ano) {
  const doAno = (faturas || []).filter(f => String(f.data).startsWith(`${ano}-`));
  const pessoas = {};
  for (const f of doAno) {
    if (f.categoria === 'nenhuma') continue;
    const quem = f.pessoa || SEM_NIF;
    const p = pessoas[quem] || (pessoas[quem] = { total: 0, porCategoria: {}, faturas: [] });
    const v = Math.round(Number(f.valor) * 100) / 100;
    const cat = f.categoria || 'gerais';
    p.porCategoria[cat] = Math.round(((p.porCategoria[cat] || 0) + v) * 100) / 100;
    p.faturas.push(f);
  }
  for (const p of Object.values(pessoas)) {
    p.total = Math.round(Object.values(p.porCategoria).reduce((a, b) => a + b, 0) * 100) / 100;
    p.faturas.sort((a, b) => String(b.data).localeCompare(String(a.data)));
  }
  // Para confirmar no e-Fatura são as que têm NIF de alguém da casa: as sem
  // NIF não aparecem lá, e pedir que se confirmem seria pedir o impossível.
  const confirmaveis = Object.entries(pessoas).filter(([q]) => q !== SEM_NIF).flatMap(([, p]) => p.faturas);
  const totalCasa = Math.round(Object.entries(pessoas).filter(([q]) => q !== SEM_NIF)
    .reduce((a, [, p]) => a + p.total, 0) * 100) / 100;
  return {
    ano, pessoas, total: totalCasa,
    confirmaveis: confirmaveis.length,
    confirmadas: confirmaveis.filter(f => f.confirmada).length,
  };
}

// ── O prazo de fevereiro ─────────────────────────────────────────────────────
//
// A AT dá até 25 de fevereiro para confirmar no e-Fatura as faturas do ano
// anterior, e até 15 para associar as receitas às faturas da farmácia (FAQ
// 346 do Portal das Finanças). Fora de 1–25 de fevereiro não há nada a dizer.
// `hoje` é { y, m (0–11), d }.
export function prazoDoIrs(hoje) {
  if (!hoje || hoje.m !== 1 || hoje.d > 25) return null;
  return {
    ano: hoje.y - 1,
    dias: 25 - hoje.d,
    receitas: hoje.d <= 15 ? 15 - hoje.d : null,
  };
}
