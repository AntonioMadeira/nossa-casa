// O mês da Agenda no computador (1.47.0): as contas, sem ecrã.
//
// A grelha começa na segunda-feira antes do dia 1 e acaba no domingo depois
// do último dia: cinco ou seis semanas (quatro, só num fevereiro de 28 dias
// que comece a uma segunda). Os dias dos meses ao lado entram para a grelha
// ficar retangular, e o ecrã desenha-os apagados e sem alvo.

export const segundaDe = (d) => {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
};

export const grelhaDoMes = (ano, mes) => {
  const primeiro = new Date(ano, mes, 1);
  const y = primeiro.getFullYear(), m = primeiro.getMonth();
  const antes = (primeiro.getDay() + 6) % 7;
  const nSemanas = Math.ceil((antes + new Date(y, m + 1, 0).getDate()) / 7);
  const celulas = Array.from({ length: nSemanas * 7 }, (_, k) => new Date(y, m, 1 - antes + k));
  return { ano: y, mes: m, nSemanas, celulas };
};

// Quantas semanas vão da semana de `de` à semana de `ate`. Arredonda, porque
// uma mudança de hora faz de uma semana 167 ou 169 horas.
export const semanasEntre = (de, ate) => Math.round((segundaDe(ate) - segundaDe(de)) / (7 * 864e5));

// A data de uma chave de dia (`d2026-12-30`), ou null.
export const dataDaChave = (k) => {
  const m = /^d(\d{4})-(\d{2})-(\d{2})$/.exec(k || '');
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
};

// Quantos meses vão do mês de `de` ao mês de `ate`.
export const mesesEntre = (de, ate) => (ate.getFullYear() - de.getFullYear()) * 12 + ate.getMonth() - de.getMonth();
