// As despesas que CONTAM — uma regra, num sítio só (23/12/2026).
//
// Uma despesa não se edita nem se apaga: a coleção não tem `updateRule` nem
// `deleteRule`. Corrigi-la é ANULAR e recriar — escreve-se uma segunda linha,
// a MARCA, com `anula_id` = o id da que deixa de contar.
//
// ⚠ A regra tem DUAS metades, e durante três meses só uma estava escrita.
// Todos os sítios que somavam despesas — o gasto do mês, o gasto por envelope,
// as contas fixas pagas, o acerto entre os dois adultos, o extracto — tiravam a
// MARCA (`!d.anula_id`) e deixavam a ANULADA a contar. O esquema PostgreSQL de
// referência tinha as duas desde o primeiro dia
// (`and not exists (select 1 from despesas x where x.anula_id = d.id)`), e só o
// IRS do ano a copiou. Ninguém deu por isso porque a app nunca anulava nada:
// uma despesa marcada «a meias» por engano ficava no acerto para sempre.
//
// Por isso a regra vive AQUI e mais nenhum ficheiro lê o `anula_id` — o guarda
// `__tests__/uma-despesa-anulada-nao-conta.test.js` enumera o `src/` e falha
// se outro o fizer.

/** As linhas de `despesas` que contam: nem marcas de anulação, nem anuladas. */
export function despesasQueContam(linhas) {
  const todas = Array.isArray(linhas) ? linhas : [];
  const anuladas = new Set(todas.filter(d => d && d.anula_id).map(d => d.anula_id));
  return todas.filter(d => d && !d.anula_id && !anuladas.has(d.id));
}

/**
 * A marca que anula `d`, com os campos obrigatórios da coleção copiados (o
 * `valor`, o `envelope` e o `pagador` são `required`, e um 0 não passa). A
 * marca não conta em soma nenhuma — é só o sinal de que `d` deixou de contar.
 * A `idem_key` faz a segunda anulação da mesma despesa colidir no índice único
 * em vez de criar outra marca.
 */
export function marcaQueAnula(d) {
  return {
    casa: d.casa, envelope: d.envelope, valor: d.valor, pagador: d.pagador,
    descricao: d.descricao || '', data: d.data, divide_meias: false,
    anula_id: d.id, idem_key: `anula:${d.id}`,
  };
}
