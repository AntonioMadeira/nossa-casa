// Corrigir e apagar uma despesa (1.58.0).
//
//   node db/pocketbase/provar-corrigir-despesas.mjs
//
// A despesa continua a não se editar nem apagar no servidor: o
// `sync.corrigirDespesa` escreve a MARCA (`anula:<id>`) e a CÓPIA corrigida
// (`corrige:<id>`); o `sync.apagarDespesa` escreve só a marca. O `puxarCasa`, o
// extracto e as VISTAS do servidor têm de deixar de contar a anulada — e uma
// marca escrita noutra casa não anula nada nesta. 23/12/2026.
import PocketBase from 'pocketbase';
import { URL, PREFIXO, comecar, prova, igual, recusado, semRecusa, resumo, memoriaDeTelemovel } from './provas.mjs';

const { configurar, auth } = await import('../../src/pocketbase.js');
const sync = await import('../../src/sync.js');
configurar({ url: URL, storage: memoriaDeTelemovel() });

const { pb: admin } = await comecar();
const casa = await admin.collection('casas').create({ nome: PREFIXO + 'Corrigir', valor_ponto: 0.1 });
const outra = await admin.collection('casas').create({ nome: PREFIXO + 'Corrigir-outra', valor_ponto: 0.1 });
const mk = (c, nome, papel, extra) => admin.collection('membros').create({
  nome, login: `${c.id}_${nome}`, casa: c.id, papel, verified: true, ...extra });
const s = (p) => ({ password: p, passwordConfirm: p });

const rita = await mk(casa, 'Rita', 'admin', { email: 'rita-cd@x.pt', ...s('palavra-longa-1') });
const tomas = await mk(casa, 'Tomás', 'adulto', { email: 'tomas-cd@x.pt', ...s('palavra-longa-2') });
await mk(casa, 'Leo', 'crianca', { ...s('135790') });
const vera = await mk(outra, 'Vera', 'admin', { email: 'vera-cd@x.pt', ...s('palavra-longa-3') });
const mercearia = await admin.collection('envelopes').create({ casa: casa.id, nome: 'Mercearia', limite_base: 500 });
const lazer = await admin.collection('envelopes').create({ casa: casa.id, nome: 'Lazer', limite_base: 100 });
const daVera = await admin.collection('envelopes').create({ casa: outra.id, nome: 'Casa', limite_base: 100 });
// O mês em curso aberto: é dele que o extracto e o gasto do mês contam.
await admin.collection('meses').create({ casa: casa.id, mes: `${new Date().toISOString().slice(0, 7)}-01`, rendimento: 3000, limites: {} });

const telemovel = async (id, senha) => {
  const c = new PocketBase(URL);
  c.autoCancellation(false);
  await c.collection('membros').authWithPassword(id, senha);
  return c;
};

await auth.entrarAdulto('rita-cd@x.pt', 'palavra-longa-1');
const daRita = sync.sessao();
const hoje = new Date().toISOString().slice(0, 10);
const linhas = async () => (await admin.collection('despesas').getFullList()).filter(d => d.casa === casa.id);
const porChave = async (k) => (await linhas()).find(d => d.idem_key === k);
const gastoNaVista = async (env) => (await admin.collection('v_envelope_gasto').getOne(env.id)).gasto;
const acertoNaVista = async (m) => (await admin.collection('v_acerto_saldo').getOne(m.id)).saldo;

console.log('\n── corrigir ──');

await prova('a Rita regista 40 € a meias na Mercearia, lida de uma fatura', async () => {
  await semRecusa(sync.despesa({ casa: daRita.casa, envelope: mercearia.id, valor: 40, pagador: rita.id,
    descricao: 'Pingo Doce', data: hoje, divideMeias: true, idemKey: 'despesa:corrigir-1',
    fatura: { nif_emitente: '500829993', nif_adquirente: '', atcud: 'ABCD-1', iva: 2.3, categoria_irs: 'gerais' } }), 'despesa');
  const c = await sync.puxarCasa();
  igual(c.registered, 40);
  igual(c.partilhasPagas.Rita, 40);
  igual(await gastoNaVista(mercearia), 40);
  igual(await acertoNaVista(rita), 20);
});

await prova('corrigir para 25 € no Lazer, pagos pelo Tomás e sem dividir: anula e recria', async () => {
  const original = await porChave('despesa:corrigir-1');
  const r = await sync.corrigirDespesa({ linha: original, mudancas: {
    valor: 25, descricao: 'Cinema', envelope: lazer.id, pagador: tomas.id, divide_meias: false } });
  igual(!!r.ok, true, r.erro);
  igual((await linhas()).length, 3);
  const marca = await porChave(`anula:${original.id}`);
  const copia = await porChave(`corrige:${original.id}`);
  igual(marca.anula_id, original.id);
  igual(copia.valor, 25);
  igual(copia.envelope, lazer.id);
  igual(copia.pagador, tomas.id);
  igual(copia.divide_meias, false);
  igual(copia.descricao, 'Cinema');
  igual(String(copia.data).slice(0, 10), String(original.data).slice(0, 10));
});

await prova('⚠ a cópia leva os campos da fatura que a folha não mostra', async () => {
  const original = await porChave('despesa:corrigir-1');
  const copia = await porChave(`corrige:${original.id}`);
  igual(copia.nif_emitente, '500829993');
  igual(copia.atcud, 'ABCD-1');
  igual(copia.categoria_irs, 'gerais');
});

await prova('⚠ a anulada sai de tudo: o gasto, os envelopes, o acerto e o extracto', async () => {
  const c = await sync.puxarCasa();
  igual(c.registered, 25);
  igual(c.gastoPorEnvelope.Mercearia || 0, 0);
  igual(c.gastoPorEnvelope.Lazer, 25);
  igual(c.partilhasPagas.Rita || 0, 0);
  const desp = c.extractos.find(e => e.aberto).movimentos.filter(m => m.especie === 'despesa');
  igual(desp.length, 1);
  igual(desp[0].valor, -25);
  igual(desp[0].linha.idem_key.startsWith('corrige:'), true);
});

await prova('⚠ e nas VISTAS do servidor também (eram só a marca que tiravam)', async () => {
  igual(await gastoNaVista(mercearia), 0);
  igual(await gastoNaVista(lazer), 25);
  igual(await acertoNaVista(rita), 0);
});

await prova('corrigir a corrigida volta a funcionar (outra chave, outra marca)', async () => {
  const original = await porChave('despesa:corrigir-1');
  const primeira = await porChave(`corrige:${original.id}`);
  const r = await sync.corrigirDespesa({ linha: primeira, mudancas: { valor: 30 } });
  igual(!!r.ok, true, r.erro);
  const c = await sync.puxarCasa();
  igual(c.registered, 30);
  igual(c.gastoPorEnvelope.Lazer, 30);
});

await prova('⚠ dois telemóveis a corrigir a MESMA com valores diferentes: o segundo diz-o', async () => {
  const original = await porChave('despesa:corrigir-1');
  const primeira = await porChave(`corrige:${original.id}`);
  const segunda = await porChave(`corrige:${primeira.id}`);
  const r1 = await sync.corrigirDespesa({ linha: segunda, mudancas: { valor: 31 } });
  igual(!!r1.ok, true, r1.erro);
  const r2 = await sync.corrigirDespesa({ linha: segunda, mudancas: { valor: 32 } });
  igual(!!r2.erro, true);
  igual((await sync.puxarCasa()).registered, 31);
});

console.log('\n── apagar ──');

await prova('apagar escreve só a marca, e a despesa deixa de contar', async () => {
  await semRecusa(sync.despesa({ casa: daRita.casa, envelope: mercearia.id, valor: 12, pagador: rita.id,
    descricao: 'Café', data: hoje, divideMeias: false, idemKey: 'despesa:apagar-1' }), 'despesa');
  const antes = (await linhas()).length;
  const d = await porChave('despesa:apagar-1');
  const r = await sync.apagarDespesa({ linha: d });
  igual(!!r.ok, true, r.erro);
  igual((await linhas()).length, antes + 1);
  igual((await porChave(`anula:${d.id}`)).anula_id, d.id);
  const c = await sync.puxarCasa();
  igual(c.registered, 31);
  igual(c.gastoPorEnvelope.Mercearia || 0, 0);
  igual(await gastoNaVista(mercearia), 0);
});

await prova('apagar duas vezes não escreve segunda marca', async () => {
  const d = await porChave('despesa:apagar-1');
  const antes = (await linhas()).length;
  const r = await sync.apagarDespesa({ linha: d });
  igual(!!r.ok, true, r.erro);
  igual((await linhas()).length, antes);
});

console.log('\n── quem não pode ──');

await prova('⚠ uma marca escrita noutra casa não anula uma despesa desta — nem na vista', async () => {
  await semRecusa(sync.despesa({ casa: daRita.casa, envelope: mercearia.id, valor: 50, pagador: rita.id,
    descricao: 'Continente', data: hoje, divideMeias: true, idemKey: 'despesa:alvo-1' }), 'despesa');
  const alvo = await porChave('despesa:alvo-1');
  const daOutra = await telemovel(`${outra.id}_Vera`, 'palavra-longa-3');
  await daOutra.collection('despesas').create({ casa: outra.id, envelope: daVera.id, valor: 50,
    pagador: vera.id, anula_id: alvo.id, idem_key: `anula:${alvo.id}` });
  igual(await gastoNaVista(mercearia), 50);
  igual(await acertoNaVista(rita), 25);
  const c = await sync.puxarCasa();
  igual(c.gastoPorEnvelope.Mercearia, 50);
});

await prova('⚠ e a marca da outra casa não tira a chave a esta: a Rita ainda a apaga', async () => {
  const alvo = await porChave('despesa:alvo-1');
  const r = await sync.apagarDespesa({ linha: alvo });
  igual(!!r.ok, true, r.erro);
  igual(await gastoNaVista(mercearia), 0);
});

await prova('⚠ a criança não apaga nem corrige uma despesa', async () => {
  const doLeo = await telemovel(`${casa.id}_Leo`, '135790');
  await recusado(() => doLeo.collection('despesas').create({ casa: casa.id, envelope: mercearia.id,
    valor: 30, pagador: rita.id, anula_id: 'qualquer', idem_key: 'leo-apaga' }));
});

await prova('⚠ e ninguém edita nem apaga a linha no servidor — continua a não haver regra', async () => {
  const d = (await linhas())[0];
  const daTomas = await telemovel('tomas-cd@x.pt', 'palavra-longa-2');
  await recusado(() => daTomas.collection('despesas').update(d.id, { valor: 1 }));
  await recusado(() => daTomas.collection('despesas').delete(d.id));
});

resumo();
