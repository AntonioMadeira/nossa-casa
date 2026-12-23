// Deixar de dividir uma despesa registada «a meias» por engano (1.57.0).
//
//   node db/pocketbase/provar-deixar-de-dividir.mjs
//
// A despesa não se edita nem se apaga. O `sync.deixarDeDividir` escreve a
// MARCA (`anula_id`, chave `anula:<id>`) e a CÓPIA sem `divide_meias` (chave
// `sem-meias:<id>`); o `puxarCasa` tem de deixar de contar a anulada — no
// acerto, no gasto e na lista — e o gasto do mês fica igual. 23/12/2026.
import PocketBase from 'pocketbase';
import { URL, PREFIXO, comecar, prova, igual, recusado, semRecusa, resumo, memoriaDeTelemovel } from './provas.mjs';

const { configurar, auth } = await import('../../src/pocketbase.js');
const sync = await import('../../src/sync.js');
configurar({ url: URL, storage: memoriaDeTelemovel() });

const { pb: admin } = await comecar();
const casa = await admin.collection('casas').create({ nome: PREFIXO + 'Meias', valor_ponto: 0.1 });
const mk = (nome, papel, extra) => admin.collection('membros').create({
  nome, login: `${casa.id}_${nome}`, casa: casa.id, papel, verified: true, ...extra });
const s = (p) => ({ password: p, passwordConfirm: p });

const rita = await mk('Rita', 'admin', { email: 'rita-dm@x.pt', ...s('palavra-longa-1') });
await mk('Tomás', 'adulto', { email: 'tomas-dm@x.pt', ...s('palavra-longa-2') });
await mk('Leo', 'crianca', { ...s('135790') });
const envelope = await admin.collection('envelopes').create({ casa: casa.id, nome: 'Mercearia', limite_base: 500 });

const telemovel = async (id, senha) => {
  const c = new PocketBase(URL);
  c.autoCancellation(false);
  await c.collection('membros').authWithPassword(id, senha);
  return c;
};

await auth.entrarAdulto('rita-dm@x.pt', 'palavra-longa-1');
const daRita = sync.sessao();
const hoje = new Date().toISOString().slice(0, 10);
const linhas = async () => (await admin.collection('despesas').getFullList()).filter(d => d.casa === casa.id);

console.log('\n── a despesa «a meias» por engano ──');

let antes = null;
await prova('a Rita regista 40 € a meias, com a chave que o aparelho lhe dá', async () => {
  await semRecusa(sync.despesa({ casa: daRita.casa, envelope: envelope.id, valor: 40, pagador: rita.id,
    descricao: 'Pingo Doce', data: hoje, divideMeias: true, idemKey: 'despesa:prova-1' }), 'despesa');
  antes = await sync.puxarCasa();
  igual(antes.despesasPartilhadas.length, 1);
  igual(antes.despesasPartilhadas[0].idem, 'despesa:prova-1');
  igual(antes.partilhasPagas.Rita, 40);
  igual(antes.registered, 40);
});

await prova('deixar de dividir pela CHAVE (o aparelho ainda não sabe o id) anula e recria', async () => {
  const r = await sync.deixarDeDividir({ idem: 'despesa:prova-1' });
  igual(!!r.ok, true, r.erro);
  const ls = await linhas();
  igual(ls.length, 3);
  const original = ls.find(d => d.idem_key === 'despesa:prova-1');
  const marca = ls.find(d => d.idem_key === `anula:${original.id}`);
  const copia = ls.find(d => d.idem_key === `sem-meias:${original.id}`);
  igual(marca.anula_id, original.id);
  igual(copia.divide_meias, false);
  igual(copia.valor, 40);
  igual(copia.envelope, envelope.id);
  igual(copia.pagador, rita.id);
});

await prova('⚠ o acerto deixa de a contar, e o gasto do mês e do envelope ficam iguais', async () => {
  const depois = await sync.puxarCasa();
  igual(depois.despesasPartilhadas.length, 0);
  igual(depois.despesasMeias, 0);
  igual(depois.partilhasPagas.Rita || 0, 0);
  igual(depois.registered, antes.registered);
  igual(depois.gastoPorEnvelope.Mercearia, 40);
});

await prova('⚠ o segundo toque (ou o outro telemóvel) não anula duas vezes', async () => {
  const original = (await linhas()).find(d => d.idem_key === 'despesa:prova-1');
  const r = await sync.deixarDeDividir({ linha: original });
  igual(!!r.ok, true, r.erro);
  igual((await linhas()).length, 3);
});

await prova('uma despesa que ainda não subiu diz que ainda não chegou, e não escreve nada', async () => {
  const r = await sync.deixarDeDividir({ idem: 'despesa:nunca-subiu' });
  igual(r.erro, 'A despesa ainda não chegou ao servidor. Tente daqui a pouco.');
  igual((await linhas()).length, 3);
});

await prova('⚠ a criança não anula uma despesa — nem a lê', async () => {
  const doLeo = await telemovel(`${casa.id}_Leo`, '135790');
  const original = (await linhas()).find(d => d.idem_key === 'despesa:prova-1');
  await recusado(() => doLeo.collection('despesas').create({ casa: casa.id, envelope: envelope.id,
    valor: 40, pagador: rita.id, anula_id: original.id, idem_key: 'leo-anula' }));
  igual((await doLeo.collection('despesas').getFullList()).length, 0);
});

resumo();
