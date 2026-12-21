// Os aniversários (21/12/2026, a proposta 9 de
// `design/o-que-o-mercado-faz-dezembro-2.dc.html`; desenho em
// `design/cinco-do-mercado.dc.html`).
//
// Puro. Um aniversário é um nome, um dia e um mês — e o ano, só se se quiser a
// idade. A app NÃO guarda a data de nascimento de ninguém da casa, e assim
// fica: os da casa escrevem-se aqui como os outros, se se quiser.
//
// Aparece na Agenda todos os anos, como uma camada (ao lado dos feriados e da
// escola), e avisa os escolhidos os dias antes que se escolheram. A
// visibilidade é a do servidor (coleção `aniversarios`): «casa» (a casa toda,
// as crianças incluídas) ou «adultos».

export const DIAS_ANTES = [
  { valor: 0, titulo: 'No próprio dia' },
  { valor: 1, titulo: 'Na véspera' },
  { valor: 3, titulo: 'Três dias antes' },
  { valor: 7, titulo: 'Uma semana antes' },
  { valor: 14, titulo: 'Duas semanas antes' },
];

const bissexto = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const dois = (n) => String(n).padStart(2, '0');

// O dia deste aniversário num ano. O 29 de fevereiro, num ano que não o tem,
// festeja-se a 28 — é o que a maior parte das famílias faz.
export const diaNoAno = (a, ano) => {
  const d = a.mes === 2 && a.dia === 29 && !bissexto(ano) ? 28 : a.dia;
  return `d${ano}-${dois(a.mes)}-${dois(d)}`;
};

const UM_DIA = 86400000;
const ms = (chave) => Date.parse(`${String(chave).slice(1)}T00:00:00Z`);

// O próximo (hoje incluído), com quantos dias faltam e a idade que faz.
export function proximo(a, hoje) {
  const y = Number(String(hoje).slice(1, 5));
  let dia = diaNoAno(a, y);
  if (dia < hoje) dia = diaNoAno(a, y + 1);
  const ano = Number(dia.slice(1, 5));
  return { dia, ano, faltam: Math.round((ms(dia) - ms(hoje)) / UM_DIA), idade: a.ano ? ano - a.ano : null };
}

// A frase do «faz N anos». Sem ano, nada.
export const fazAnos = (idade) => (idade == null || idade < 0 ? '' : idade === 1 ? 'faz 1 ano' : `faz ${idade} anos`);

// Quem vê: a casa toda, ou só os adultos. A regra é do servidor; isto repete-a
// para a app sem servidor dizer o mesmo que ele diria.
export const podeVerAniversario = (a, eCrianca) => !eCrianca || a.visibilidade === 'casa';

// As linhas da Agenda entre `de` e `ate` (chaves `dAAAA-MM-DD`).
export function aniversariosNaAgenda(lista, { de, ate, eCrianca }) {
  const fora = [];
  for (let y = Number(de.slice(1, 5)); y <= Number(ate.slice(1, 5)); y++) {
    for (const a of lista || []) {
      if (!podeVerAniversario(a, eCrianca)) continue;
      const dia = diaNoAno(a, y);
      if (dia < de || dia > ate) continue;
      const idade = a.ano ? y - a.ano : null;
      fora.push({ id: `aniversario:${a.id}:${y}`, day: dia, nome: `Aniversário · ${a.nome}`,
        quem: idade != null && idade >= 0 ? `${idade === 1 ? '1 ano' : `${idade} anos`}` : 'Aniversário', tipo: 'aniversario' });
    }
  }
  return fora.sort((x, y) => x.day.localeCompare(y.day));
}

// Os avisos de quem olha: os aniversários em que é avisado, dentro dos dias
// antes escolhidos, e que ainda não deu por tratados neste ano.
export function avisosDeAniversario(lista, { hoje, quem, eCrianca, tratados = {} }) {
  return (lista || [])
    .filter(a => podeVerAniversario(a, eCrianca) && (a.avisar || []).includes(quem))
    .map(a => ({ ...a, ...proximo(a, hoje) }))
    .filter(a => a.faltam <= (Number(a.diasAntes) || 0) && !tratados[chaveTratado(quem, a.id, a.ano)])
    .sort((x, y) => x.faltam - y.faltam || x.nome.localeCompare(y.nome, 'pt'));
}

export const chaveTratado = (quem, id, ano) => `${quem}|${id}|${ano}`;

// O problema de um formulário, em palavras — ou null.
export function problemaDoAniversario(f, anoDeHoje) {
  if (!String(f.nome || '').trim()) return 'Escreva o nome.';
  const dia = Number(f.dia), mes = Number(f.mes);
  if (!(mes >= 1 && mes <= 12)) return 'Escolha o mês.';
  const max = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mes - 1];
  if (!(dia >= 1 && dia <= max)) return `O dia tem de ser de 1 a ${max}.`;
  if (f.ano !== '' && f.ano != null) {
    const ano = Number(f.ano);
    if (!(ano >= 1900 && ano <= anoDeHoje)) return `O ano tem de ser de 1900 a ${anoDeHoje}.`;
  }
  return null;
}
