// Os feriados e o calendário escolar, como linhas de «dia todo» na Agenda
// (21/12/2026, o desenho A de design/fatura-irs-escola.dc.html).
//
// Não são eventos: não se editam, não se apagam, não sobem ao servidor. São
// contas — a Páscoa calcula-se, o resto é uma tabela —, e cada pessoa escolhe
// as camadas que quer ver nas suas preferências (`agenda_camadas`).

import { dkey } from './format';
import { FERIADOS_MUNICIPAIS } from './feriados-municipais';

// A Páscoa (calendário gregoriano, o algoritmo anónimo de Meeus/Jones/Butcher).
// Dela saem a Sexta-feira Santa e o Corpo de Deus.
export function pascoa(ano) {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31) - 1;   // 0–11
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(ano, mes, dia);
}

const somaDias = (data, n) => new Date(data.getFullYear(), data.getMonth(), data.getDate() + n);
const chaveDe = (data) => dkey(data.getFullYear(), data.getMonth(), data.getDate());

// Os treze feriados nacionais obrigatórios (Código do Trabalho, art. 234.º).
// O Carnaval não é feriado — é tolerância — e por isso não está aqui; as
// escolas têm-no como interrupção, e aparece pelo calendário escolar.
export function feriadosNacionais(ano) {
  const p = pascoa(ano);
  const fixo = (m, d, nome) => ({ day: dkey(ano, m - 1, d), nome });
  return [
    fixo(1, 1, 'Ano Novo'),
    { day: chaveDe(somaDias(p, -2)), nome: 'Sexta-feira Santa' },
    { day: chaveDe(p), nome: 'Páscoa' },
    fixo(4, 25, 'Dia da Liberdade'),
    fixo(5, 1, 'Dia do Trabalhador'),
    { day: chaveDe(somaDias(p, 60)), nome: 'Corpo de Deus' },
    fixo(6, 10, 'Dia de Portugal'),
    fixo(8, 15, 'Assunção de Nossa Senhora'),
    fixo(10, 5, 'Implantação da República'),
    fixo(11, 1, 'Dia de Todos os Santos'),
    fixo(12, 1, 'Restauração da Independência'),
    fixo(12, 8, 'Imaculada Conceição'),
    fixo(12, 25, 'Natal'),
  ];
}

// Os feriados municipais dos 308 concelhos estão em `feriados-municipais.js`
// (21/12/2026; eram trinta, escritos à mão), com as fontes e as dúvidas.
export { FERIADOS_MUNICIPAIS };

// O n-ésimo `diaDaSemana` (0 = domingo) do mês `mes` (1–12); `n = -1` é o último.
const enesimoDiaDaSemana = (ano, mes, diaDaSemana, n) => {
  if (n > 0) {
    const primeiro = new Date(ano, mes - 1, 1);
    return new Date(ano, mes - 1, 1 + ((diaDaSemana - primeiro.getDay() + 7) % 7) + 7 * (n - 1));
  }
  const ultimo = new Date(ano, mes, 0);
  return new Date(ano, mes - 1, ultimo.getDate() - ((ultimo.getDay() - diaDaSemana + 7) % 7));
};

export function feriadoMunicipal(concelho, ano) {
  const f = FERIADOS_MUNICIPAIS.find(x => x.concelho === concelho);
  if (!f) return null;
  const nome = `${f.nome} · ${f.concelho}`;
  if (f.pascoa != null) return { day: chaveDe(somaDias(pascoa(ano), f.pascoa)), nome };
  if (f.regra) {
    const { mes, diaDaSemana, n, mais = 0 } = f.regra;
    return { day: chaveDe(somaDias(enesimoDiaDaSemana(ano, mes, diaDaSemana, n), mais)), nome };
  }
  const [m, d] = f.data.split('-').map(Number);
  return { day: dkey(ano, m - 1, d), nome };
}

// O calendário escolar do ensino público no Continente.
//
// Confirmado em 21/12/2026 no PDF do próprio Diário da República: Despacho
// n.º 8368/2024 (DR n.º 143, 25/07/2024, anexos I e II), alterado pelo
// n.º 9989/2025 (só o Natal de 2025/26) e pelo n.º 10430/2026 (DR n.º 162,
// 21/08/2026 — só o início dos científico-humanísticos do secundário, a
// 21/09/2026). O Natal acaba a 31/12 pela letra do despacho; dava o mesmo com
// 03/01 (o 1.º é feriado, 2 e 3 são fim de semana), mas a letra é 31/12.
//
// Cada escola pode usar até dois dias da pausa da Páscoa para outra
// interrupção (n.º 2.3 b), combinando com a câmara — a casa acerta-o no seu
// ano letivo. Os anos seguintes escrevem-se na app (`anos_letivos`).
export const CALENDARIO_ESCOLAR = [
  {
    ano: '2026/27',
    interrupcoes: [
      { de: '2026-12-16', ate: '2026-12-31', nome: 'Férias do Natal' },
      { de: '2027-02-08', ate: '2027-02-10', nome: 'Férias do Carnaval' },
      { de: '2027-03-22', ate: '2027-04-02', nome: 'Férias da Páscoa' },
    ],
    marcos: [
      { dia: '2027-01-04', nome: 'Regresso às aulas · 2.º período' },
      { dia: '2027-04-05', nome: 'Regresso às aulas · 3.º período' },
      { dia: '2027-06-04', nome: 'Último dia de aulas · 9.º, 11.º e 12.º anos' },
      { dia: '2027-06-11', nome: 'Último dia de aulas · 5.º a 8.º e 10.º anos' },
      { dia: '2027-06-30', nome: 'Último dia de aulas · pré-escolar e 1.º ciclo' },
    ],
  },
];

const deIso = (iso) => 'd' + iso;
const ddmm = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

export const CAMADAS_POR_OMISSAO = { nacionais: true, municipal: '', escola: true };

// As linhas de «dia todo» entre `de` e `ate` (chaves `dAAAA-MM-DD`), para quem
// tem estas `camadas`. `hoje` é a chave de hoje: uma interrupção aparece no
// PRIMEIRO dia e, se já começou, em hoje — e não em cada um dos dezanove dias,
// que encheriam a lista de grupos vazios. `criancas` são os nomes das crianças
// da casa, para a linha dizer a quem diz respeito.
//
// `cobrir` (1.43.0, a grelha da semana no computador): uma interrupção aparece
// UMA vez em qualquer intervalo que toque — no primeiro dia dela que lá cabe —,
// e leva o `ate`, para a grelha a desenhar como uma faixa até ao fim. Sem ele,
// a lista de sempre: o primeiro dia e hoje.
export function diasDaCasa({ de, ate, hoje, camadas, criancas = [], escolar = CALENDARIO_ESCOLAR, cobrir = false }) {
  const c = { ...CAMADAS_POR_OMISSAO, ...(camadas || {}) };
  const dentro = (k) => k >= de && k <= ate;
  const fora = [];
  const anos = [];
  for (let y = Number(de.slice(1, 5)); y <= Number(ate.slice(1, 5)); y++) anos.push(y);

  if (c.nacionais) for (const y of anos) for (const f of feriadosNacionais(y)) {
    if (dentro(f.day)) fora.push({ id: `feriado:${f.day}`, day: f.day, nome: f.nome, quem: 'Feriado nacional', tipo: 'feriado' });
  }
  if (c.municipal) for (const y of anos) {
    const f = feriadoMunicipal(c.municipal, y);
    if (f && dentro(f.day)) fora.push({ id: `municipal:${f.day}`, day: f.day, nome: f.nome, quem: 'Feriado municipal', tipo: 'feriado' });
  }
  if (c.escola) {
    const quem = criancas.length ? juntar(criancas) : 'Calendário escolar';
    for (const ano of escolar) {
      for (const i of ano.interrupcoes) {
        const ini = deIso(i.de), fim = deIso(i.ate);
        // Um dia só (a ponte, a formação da escola) não tem «até».
        const nome = i.ate === i.de ? i.nome : `${i.nome} · até ${ddmm(i.ate)}`;
        if (cobrir) {
          if (ini <= ate && fim >= de) fora.push({ id: `escola:${i.de}`, day: ini > de ? ini : de, ate: fim, nome, curto: i.nome, quem, tipo: 'escola' });
          continue;
        }
        if (dentro(ini)) fora.push({ id: `escola:${i.de}`, day: ini, ate: fim, nome, curto: i.nome, quem, tipo: 'escola' });
        if (hoje && hoje > ini && hoje <= fim && dentro(hoje)) fora.push({ id: `escola:${i.de}:hoje`, day: hoje, ate: fim, nome, curto: i.nome, quem, tipo: 'escola' });
      }
      for (const m of ano.marcos) {
        const k = deIso(m.dia);
        // O último dia de aulas escrito pela casa é de UMA criança.
        if (dentro(k)) fora.push({ id: `escola:${m.dia}:${m.quem || ''}`, day: k, nome: m.nome, quem: m.quem || quem, tipo: 'escola' });
      }
    }
  }
  return fora.sort((a, b) => a.day.localeCompare(b.day));
}

const juntar = (nomes) => nomes.length < 2 ? nomes.join('') : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;

// ── O ano letivo escrito pela casa (21/12/2026) ─────────────────────────────
//
// O despacho do calendário escolar sai todos os anos, em junho ou julho, e não
// há serviço nenhum de onde a app o possa ler. Em vez de alguém mexer neste
// ficheiro e publicar a app, um adulto escreve o ano na própria app — o
// formulário do despacho, desenho A de `design/calendario-escolar-na-app.dc.html`.
// Fica na coleção `anos_letivos` do servidor da casa e vale para todos.
//
// Um ano escrito pela casa SUBSTITUI o ano do mesmo nome que veio com a app:
// é assim que se corrige o 2026/27 para a escola que tem uma ponte.

// «2027/28» para o ano letivo que começa em setembro de `y`.
export const nomeDoAnoLetivo = (y) => `${y}/${String((y + 1) % 100).padStart(2, '0')}`;

// O ano letivo em curso: de setembro a agosto. `m` conta de 0, como o TODAY.
export const anoLetivoEmCurso = ({ y, m }) => nomeDoAnoLetivo(m >= 8 ? y : y - 1);

// Os anos que têm de existir HOJE: o em curso e, a partir de 1 de julho, o
// seguinte — é quando o despacho já saiu e as férias de setembro se planeiam.
export const anosQueImportam = (hoje) => {
  const fora = [anoLetivoEmCurso(hoje)];
  if (hoje.m >= 6 && hoje.m < 8) fora.push(nomeDoAnoLetivo(hoje.y));
  return fora;
};

// O primeiro ano que importa e não tem datas, ou null. `conhecidos` são os
// nomes dos anos que existem (os da app e os da casa).
//
// ⚠ Só a partir do primeiro ano que vem com a app: antes dele a funcionalidade
// não existia, e pedir o 2025/26 a meio de agosto de 2026 era pedir um ano que
// já acabou.
export const anoLetivoEmFalta = (hoje, conhecidos) =>
  anosQueImportam(hoje).find(a => a >= CALENDARIO_ESCOLAR[0].ano && !conhecidos.includes(a)) || null;

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const valido = (v) => ISO.test(String(v || ''));

// O dia útil a seguir a `iso` (salta o sábado e o domingo): é o regresso às
// aulas depois de umas férias que acabam num domingo.
export const diaUtilASeguir = (iso) => {
  const d = new Date(`${iso}T12:00:00Z`);
  do d.setUTCDate(d.getUTCDate() + 1); while (d.getUTCDay() === 0 || d.getUTCDay() === 6);
  return d.toISOString().slice(0, 10);
};

// As três férias do despacho, pela ordem do formulário.
export const FERIAS_DO_DESPACHO = [
  { campo: 'natal', nome: 'Férias do Natal', regresso: 'Regresso às aulas · 2.º período' },
  { campo: 'carnaval', nome: 'Férias do Carnaval', regresso: null },
  { campo: 'pascoa', nome: 'Férias da Páscoa', regresso: 'Regresso às aulas · 3.º período' },
];

// O formulário `{ ano, inicio, natal_de, natal_ate, …, fimAulas: { nome: iso },
// outros: [{ nome, de, ate }] }` na forma interna `{ ano, interrupcoes, marcos }`.
// O que está em branco não aparece: um ano meio escrito mostra o que tem.
export function anoDoFormulario(f) {
  const interrupcoes = [];
  const marcos = [];
  if (valido(f.inicio)) marcos.push({ dia: f.inicio, nome: 'Início das aulas' });
  for (const { campo, nome, regresso } of FERIAS_DO_DESPACHO) {
    const de = f[`${campo}_de`], ate = f[`${campo}_ate`];
    if (!valido(de) || !valido(ate)) continue;
    interrupcoes.push({ de, ate, nome });
    if (regresso) marcos.push({ dia: diaUtilASeguir(ate), nome: regresso });
  }
  for (const o of f.outros || []) {
    if (!valido(o.de)) continue;
    interrupcoes.push({ de: o.de, ate: valido(o.ate) ? o.ate : o.de, nome: String(o.nome || '').trim() || 'Sem aulas' });
  }
  for (const [quem, dia] of Object.entries(f.fimAulas || {})) {
    if (valido(dia)) marcos.push({ dia, nome: 'Último dia de aulas', quem });
  }
  return { ano: f.ano, interrupcoes, marcos };
}

// O inverso, para abrir no formulário um ano que veio com a app. O último dia
// de aulas da app é por ciclo e não por criança: fica em branco, para quem
// corrige o escrever.
export function formularioDoAno(a) {
  const f = { ano: a.ano, inicio: '', fimAulas: {}, outros: [] };
  for (const { campo } of FERIAS_DO_DESPACHO) { f[`${campo}_de`] = ''; f[`${campo}_ate`] = ''; }
  for (const i of a.interrupcoes || []) {
    const ferias = FERIAS_DO_DESPACHO.find(x => x.nome === i.nome);
    if (ferias) { f[`${ferias.campo}_de`] = i.de; f[`${ferias.campo}_ate`] = i.ate; }
    else f.outros.push({ nome: i.nome, de: i.de, ate: i.ate });
  }
  const inicio = (a.marcos || []).find(m => m.nome === 'Início das aulas');
  if (inicio) f.inicio = inicio.dia;
  return f;
}

// O que está mal num formulário, em palavras, ou null. Só recusa o que daria
// uma Agenda errada: um «até» antes do «de», metade de umas férias, uma data
// fora do ano letivo.
export function problemaDoFormulario(f) {
  if (!/^\d{4}\/\d{2}$/.test(String(f.ano || ''))) return 'O ano letivo tem de ser como 2027/28.';
  const y = Number(f.ano.slice(0, 4));
  const dentro = (v) => v >= `${y}-08-01` && v <= `${y + 1}-08-31`;
  const datas = [f.inicio, ...FERIAS_DO_DESPACHO.flatMap(({ campo }) => [f[`${campo}_de`], f[`${campo}_ate`]]),
    ...Object.values(f.fimAulas || {}), ...(f.outros || []).flatMap(o => [o.de, o.ate])].filter(valido);
  if (!datas.length) return 'Escreva pelo menos uma data.';
  if (datas.some(v => !dentro(v))) return `Há uma data fora do ano letivo ${f.ano} (de agosto de ${y} a agosto de ${y + 1}).`;
  for (const { campo, nome } of FERIAS_DO_DESPACHO) {
    const de = f[`${campo}_de`], ate = f[`${campo}_ate`];
    // «Férias do Natal» → «férias do Natal»: só a primeira letra desce.
    const nas = `Nas f${nome.slice(1)}`;
    if (valido(de) !== valido(ate)) return `${nas} falta ${valido(de) ? 'o «até»' : 'o «de»'}.`;
    if (valido(de) && ate < de) return `${nas} o «até» é antes do «de».`;
  }
  for (const o of f.outros || []) {
    if (valido(o.de) && valido(o.ate) && o.ate < o.de) return `Em «${o.nome || 'Sem aulas'}» o «até» é antes do «de».`;
  }
  // A ordem do ano (22/12/2026): o formulário aceitava as férias do Natal em
  // março e o início das aulas depois delas. Cada data tem de vir depois da
  // anterior que estiver escrita: início, Natal, Carnaval, Páscoa, último dia.
  const ordem = [['o início das aulas', f.inicio, f.inicio]];
  for (const { campo, nome } of FERIAS_DO_DESPACHO) {
    ordem.push([`as f${nome.slice(1)}`, f[`${campo}_de`], f[`${campo}_ate`]]);
  }
  const escritas = ordem.filter(([, de]) => valido(de));
  for (let i = 1; i < escritas.length; i++) {
    const [antes, , ateAntes] = escritas[i - 1];
    const [depois, de] = escritas[i];
    if (de <= ateAntes) return `${depois[0].toUpperCase()}${depois.slice(1)} têm de vir depois d${antes.startsWith('o ') ? 'o ' + antes.slice(2) : 'as ' + antes.slice(3)}.`;
  }
  if (valido(f.natal_de) && f.natal_de.slice(5, 7) !== '12') return 'As férias do Natal começam em dezembro.';
  const ultima = escritas.length ? escritas[escritas.length - 1] : null;
  for (const [quem, dia] of Object.entries(f.fimAulas || {})) {
    if (valido(dia) && ultima && dia <= ultima[2]) return `O último dia de aulas ${quem ? `de ${quem} ` : ''}tem de vir depois d${ultima[0].startsWith('o ') ? 'o ' + ultima[0].slice(2) : 'as ' + ultima[0].slice(3)}.`;
  }
  return null;
}

// Os anos que a Agenda usa: os da app, com os da casa por cima (pelo nome).
export function calendarioEscolar(daCasa = []) {
  const porAno = new Map(CALENDARIO_ESCOLAR.map(a => [a.ano, a]));
  for (const f of daCasa) porAno.set(f.ano, anoDoFormulario(f));
  return [...porAno.values()].sort((a, b) => a.ano.localeCompare(b.ano));
}
