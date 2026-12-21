// Os feriados e o calendário escolar, como linhas de «dia todo» na Agenda
// (21/12/2026, o desenho A de design/fatura-irs-escola.dc.html).
//
// Não são eventos: não se editam, não se apagam, não sobem ao servidor. São
// contas — a Páscoa calcula-se, o resto é uma tabela —, e cada pessoa escolhe
// as camadas que quer ver nas suas preferências (`agenda_camadas`).

import { dkey } from './format';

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

// Os feriados municipais. `data` é 'MM-DD' fixo, ou `pascoa: n` para os que
// andam com a Páscoa (a Quinta-feira da Ascensão é a Páscoa + 39).
//
// ⚠ Uma lista CURTA e escrita à mão: as capitais de distrito, as das regiões
// autónomas e os concelhos à volta de Lisboa e do Porto. Não há uma fonte
// oficial única com os 308; quem não estiver aqui escolhe «Nenhum», e a
// lista cresce quando for preciso. Confirmar no sítio da câmara.
export const FERIADOS_MUNICIPAIS = [
  { concelho: 'Almada', data: '06-24', nome: 'São João' },
  { concelho: 'Amadora', data: '09-11', nome: 'Dia do Município' },
  { concelho: 'Angra do Heroísmo', data: '06-24', nome: 'São João' },
  { concelho: 'Aveiro', data: '05-12', nome: 'Santa Joana' },
  { concelho: 'Beja', pascoa: 39, nome: 'Quinta-feira da Ascensão' },
  { concelho: 'Braga', data: '06-24', nome: 'São João' },
  { concelho: 'Bragança', data: '08-22', nome: 'Dia da Cidade' },
  { concelho: 'Cascais', data: '06-13', nome: 'Santo António' },
  { concelho: 'Castelo Branco', pascoa: 39, nome: 'Quinta-feira da Ascensão' },
  { concelho: 'Coimbra', data: '07-04', nome: 'Rainha Santa Isabel' },
  { concelho: 'Évora', data: '06-29', nome: 'São Pedro' },
  { concelho: 'Faro', data: '09-07', nome: 'Dia da Cidade' },
  { concelho: 'Funchal', data: '08-21', nome: 'Dia da Cidade' },
  { concelho: 'Guarda', data: '11-27', nome: 'Dia da Cidade' },
  { concelho: 'Leiria', data: '05-22', nome: 'Dia da Cidade' },
  { concelho: 'Lisboa', data: '06-13', nome: 'Santo António' },
  { concelho: 'Loures', data: '07-26', nome: 'Dia do Município' },
  { concelho: 'Odivelas', data: '11-19', nome: 'Dia do Município' },
  { concelho: 'Oeiras', data: '06-07', nome: 'Dia do Município' },
  { concelho: 'Ponta Delgada', pascoa: 36, nome: 'Senhor Santo Cristo dos Milagres' },
  { concelho: 'Portalegre', data: '05-23', nome: 'Dia da Cidade' },
  { concelho: 'Porto', data: '06-24', nome: 'São João' },
  { concelho: 'Santarém', data: '03-19', nome: 'São José' },
  { concelho: 'Seixal', data: '06-29', nome: 'Dia do Município' },
  { concelho: 'Setúbal', data: '09-15', nome: 'Bocage' },
  { concelho: 'Sintra', data: '06-29', nome: 'Dia do Município' },
  { concelho: 'Viana do Castelo', data: '08-20', nome: 'Senhora d’Agonia' },
  { concelho: 'Vila Nova de Gaia', data: '06-24', nome: 'São João' },
  { concelho: 'Vila Real', data: '06-13', nome: 'Santo António' },
  { concelho: 'Viseu', data: '09-21', nome: 'São Mateus' },
];

export function feriadoMunicipal(concelho, ano) {
  const f = FERIADOS_MUNICIPAIS.find(x => x.concelho === concelho);
  if (!f) return null;
  if (f.pascoa != null) return { day: chaveDe(somaDias(pascoa(ano), f.pascoa)), nome: `${f.nome} · ${f.concelho}` };
  const [m, d] = f.data.split('-').map(Number);
  return { day: dkey(ano, m - 1, d), nome: `${f.nome} · ${f.concelho}` };
}

// O calendário escolar do ensino público no Continente.
//
// ⚠ Datas por CONFIRMAR. O Despacho n.º 8368/2024 fixa o calendário, com a
// atualização do n.º 10430/2026; não se conseguiu ler o texto no Diário da
// República (a página não devolve conteúdo sem navegador), e as datas abaixo
// são as que o SIPE publicou a partir dele, em 21/12/2026. Outros sítios dão o
// fim das férias do Natal a 31/12 em vez de 03/01. Antes de setembro de 2027 é
// preciso acrescentar o ano letivo seguinte — sem ele, a camada fica vazia, e
// isso é melhor do que inventar.
export const CALENDARIO_ESCOLAR = [
  {
    ano: '2026/27',
    interrupcoes: [
      { de: '2026-12-16', ate: '2027-01-03', nome: 'Férias do Natal' },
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
export function diasDaCasa({ de, ate, hoje, camadas, criancas = [], escolar = CALENDARIO_ESCOLAR }) {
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
        if (dentro(ini)) fora.push({ id: `escola:${i.de}`, day: ini, nome, quem, tipo: 'escola' });
        if (hoje && hoje > ini && hoje <= fim && dentro(hoje)) fora.push({ id: `escola:${i.de}:hoje`, day: hoje, nome, quem, tipo: 'escola' });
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
  return null;
}

// Os anos que a Agenda usa: os da app, com os da casa por cima (pelo nome).
export function calendarioEscolar(daCasa = []) {
  const porAno = new Map(CALENDARIO_ESCOLAR.map(a => [a.ano, a]));
  for (const f of daCasa) porAno.set(f.ano, anoDoFormulario(f));
  return [...porAno.values()].sort((a, b) => a.ano.localeCompare(b.ano));
}
