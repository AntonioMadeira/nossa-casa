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
export function diasDaCasa({ de, ate, hoje, camadas, criancas = [] }) {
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
    for (const ano of CALENDARIO_ESCOLAR) {
      for (const i of ano.interrupcoes) {
        const ini = deIso(i.de), fim = deIso(i.ate);
        const nome = `${i.nome} · até ${ddmm(i.ate)}`;
        if (dentro(ini)) fora.push({ id: `escola:${i.de}`, day: ini, nome, quem, tipo: 'escola' });
        if (hoje && hoje > ini && hoje <= fim && dentro(hoje)) fora.push({ id: `escola:${i.de}:hoje`, day: hoje, nome, quem, tipo: 'escola' });
      }
      for (const m of ano.marcos) {
        const k = deIso(m.dia);
        if (dentro(k)) fora.push({ id: `escola:${m.dia}`, day: k, nome: m.nome, quem, tipo: 'escola' });
      }
    }
  }
  return fora.sort((a, b) => a.day.localeCompare(b.day));
}

const juntar = (nomes) => nomes.length < 2 ? nomes.join('') : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;
