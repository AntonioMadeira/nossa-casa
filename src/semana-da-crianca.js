// A semana de uma criança, para se rever de uma vez (21/12/2026, a proposta 5
// de `design/o-que-o-mercado-faz-dezembro-2.dc.html`; desenho em
// `design/cinco-do-mercado.dc.html`).
//
// Puro. Lê o livro das tarefas feitas (`feitas`: «tarefa|AAAA-MM-DD» →
// { id, confirmada }) — o mesmo de onde saem os pontos — e as marcações de
// hoje que ainda não subiram (`pending`). Não escreve nada: confirmar é o
// `confirmarSemana` da loja, linha a linha, como o confirmar de sempre.
//
// A semana são os ÚLTIMOS SETE DIAS, e não «de segunda a domingo»: a revisão
// faz-se ao domingo, e o que ficar por rever no domingo não pode desaparecer
// na segunda por ter mudado de semana.
//
// ⚠ «Ficou por fazer» é só para as tarefas que se repetem (todos os dias, ou
// dias de semana) e só com servidor — sem ele o `feitas` está vazio e TUDO
// pareceria por fazer. É informação para o adulto, a cinzento e sem número.

const UM_DIA = 86400000;
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);

// Os sete dias que acabam em `hoje` ('AAAA-MM-DD'), do mais antigo ao de hoje.
export const ultimosSeteDias = (hoje) => {
  const [y, m, d] = String(hoje).split('-').map(Number);
  const fim = Date.UTC(y, m - 1, d);
  return Array.from({ length: 7 }, (_, i) => iso(fim - (6 - i) * UM_DIA));
};

const diaDaSemana = (dia) => new Date(`${dia}T00:00:00Z`).getUTCDay();   // 0 domingo
const esperadaEm = (t, dia) => (t.recur === 'Todos os dias'
  || (t.recur === 'Dias de semana' && diaDaSemana(dia) >= 1 && diaDaSemana(dia) <= 5));

// `tarefas`: as da casa (com `id`, `idServidor`, `who`, `title`, `pts`, `recur`).
export function semanaDe(kid, { tarefas, feitas, pending, hoje }) {
  const dias = ultimosSeteDias(hoje);
  const minhas = (tarefas || []).filter(t => t.who === kid);
  const porChave = new Map(minhas.map(t => [String(t.idServidor || t.id), t]));
  const linhas = [];
  for (const [k, v] of Object.entries(feitas || {})) {
    const corte = k.lastIndexOf('|');
    const tarefa = porChave.get(k.slice(0, corte));
    const dia = k.slice(corte + 1);
    if (!tarefa || !dias.includes(dia)) continue;
    linhas.push({ chave: k, linha: v && v.id, tarefa: tarefa.id, titulo: tarefa.title, pts: Number(tarefa.pts) || 0,
      dia, confirmada: !!(v && v.confirmada) });
  }
  // Hoje, marcada pela criança e ainda sem linha no servidor (ou sem servidor).
  for (const t of minhas) {
    const k = `${t.idServidor || t.id}|${hoje}`;
    if ((pending || {})[t.id] && !(feitas || {})[k]) {
      linhas.push({ chave: k, linha: null, tarefa: t.id, titulo: t.title, pts: Number(t.pts) || 0, dia: hoje, confirmada: false });
    }
  }
  const comServidor = Object.keys(feitas || {}).length > 0;
  const ficaram = comServidor ? minhas.flatMap(t => dias.filter(d => d < hoje && esperadaEm(t, d)
    && !(feitas || {})[`${t.idServidor || t.id}|${d}`]).map(d => ({ tarefa: t.id, titulo: t.title, dia: d }))) : [];
  const porDia = (a, b) => b.dia.localeCompare(a.dia) || a.titulo.localeCompare(b.titulo);
  const porConfirmar = linhas.filter(l => !l.confirmada).sort(porDia);
  const confirmadas = linhas.filter(l => l.confirmada).sort(porDia);
  return {
    kid, de: dias[0], ate: hoje,
    porConfirmar, confirmadas, ficaram: ficaram.sort(porDia),
    pontosPorConfirmar: porConfirmar.reduce((a, l) => a + l.pts, 0),
    pontosConfirmados: confirmadas.reduce((a, l) => a + l.pts, 0),
  };
}

// Quando a semana se oferece para rever no «Precisa de Si»: ao domingo, com
// alguma coisa por confirmar; ou qualquer dia, se ficou por confirmar alguma
// de um dia que já passou (a revisão de domingo que não se fez).
export const pedeRevisao = (semana, hoje) => semana.porConfirmar.length > 0
  && (diaDaSemana(hoje) === 0 || semana.porConfirmar.some(l => l.dia < hoje));
