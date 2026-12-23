/// <reference path="../pb_data/types.d.ts" />
// Uma despesa anulada deixa de contar também nas VISTAS do servidor (23/12/2026,
// 1.58.0 — corrigir e apagar despesas).
//
// O `v_envelope_gasto` e o `v_acerto_saldo` tiravam a MARCA de anulação
// (`anula_id` preenchido) e deixavam a despesa que ela anula a contar. A app
// soma no cliente (`despesasQueContam`) e não lê estas vistas, mas elas são a
// mesma pergunta feita ao servidor, e uma despesa corrigida contava lá duas
// vezes. ⚠ A marca só anula dentro da mesma casa (`x.casa = d.casa`): o
// `anula_id` é texto, e uma adulta de outra casa podia escrever uma marca na
// casa dela a apontar para uma despesa desta.
//
// As consultas são as do `criar-colecoes.mjs`, letra a letra — os dois sítios.
// Cada uma numa linha só: o analisador de vistas do PocketBase estropia as
// quebras de linha dentro de subconsultas.
const ENVELOPE = "SELECT e.id AS id, e.id AS envelope, e.casa AS casa, e.nome AS nome, COALESCE((SELECT SUM(d.valor) FROM despesas d WHERE d.envelope = e.id AND (d.anula_id IS NULL OR d.anula_id = '') AND NOT EXISTS (SELECT 1 FROM despesas x WHERE x.anula_id = d.id AND x.casa = d.casa)), 0) AS gasto FROM envelopes e";
const ACERTO = "SELECT m.id AS id, m.id AS membro, m.casa AS casa, (COALESCE((SELECT SUM(d.valor / 2) FROM despesas d WHERE d.pagador = m.id AND d.divide_meias = TRUE AND (d.anula_id IS NULL OR d.anula_id = '') AND NOT EXISTS (SELECT 1 FROM despesas x WHERE x.anula_id = d.id AND x.casa = d.casa)), 0) + COALESCE((SELECT SUM(a.valor) FROM acertos a WHERE a.de_membro = m.id), 0) - COALESCE((SELECT SUM(a2.valor) FROM acertos a2 WHERE a2.para_membro = m.id), 0)) AS saldo FROM membros m WHERE m.papel != 'crianca'";

migrate((app) => {
  for (const [nome, consulta] of [['v_envelope_gasto', ENVELOPE], ['v_acerto_saldo', ACERTO]]) {
    const v = app.findCollectionByNameOrId(nome);
    if (v.viewQuery !== consulta) {
      v.viewQuery = consulta;
      app.save(v);
    }
  }
}, (app) => {
  // A volta não repõe as consultas antigas: eram as que contavam a anulada.
});
