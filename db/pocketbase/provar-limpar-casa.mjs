// Apagar os dados de uma casa — o que NÃO pode acontecer.
//
// É a operação mais destrutiva desta app. A app exige por cima dela a
// confirmação de todos os administradores, mas isso é a regra da INTERFACE, e
// uma regra de interface não é uma regra: basta uma consola aberta. O que estas
// provas verificam é o que não se contorna.
//
//   node db/pocketbase/provar-limpar-casa.mjs
import PocketBase from 'pocketbase';
import { URL, comecar, criarCasa, criarMembro, prova, resumo } from './provas.mjs';

const chamar = async (token) => {
  const r = await fetch(`${URL}/api/casa/limpar`, {
    method: 'POST',
    headers: token ? { Authorization: token } : {},
  });
  return { estado: r.status, corpo: await r.text() };
};

const { pb: admin } = await comecar();

// ── Duas casas, para provar que uma não alcança a outra ─────────────────────
const casaA = await criarCasa(admin, 'limpar-A');
const casaB = await criarCasa(admin, 'limpar-B');

const senha = (n) => ({ password: `palavra-de-provas-${n}`, passwordConfirm: `palavra-de-provas-${n}` });

const adminA = await criarMembro(admin, casaA, 'Rita', 'admin',
  { email: 'rita.limpar@exemplo.pt', ...senha(1), verified: true });
const adultoA = await criarMembro(admin, casaA, 'Tomás', 'adulto',
  { email: 'tomas.limpar@exemplo.pt', ...senha(2), verified: true });
// O PIN de uma criança tem de ter 4 dígitos — um hook do servidor exige-o, e a
// primeira versão desta prova ignorava-o. A regra é boa; a prova é que estava
// a inventar um membro que a casa não aceitaria.
const PIN_DO_LEO = '473190';
const criancaA = await criarMembro(admin, casaA, 'Léo', 'crianca',
  { password: PIN_DO_LEO, passwordConfirm: PIN_DO_LEO, verified: true });
const adminB = await criarMembro(admin, casaB, 'Sofia', 'admin',
  { email: 'sofia.limpar@exemplo.pt', ...senha(4), verified: true });

// ── Dados nas duas casas ────────────────────────────────────────────────────
const semear = async (casa, dono) => {
  const feitos = {};
  const tenta = async (colecao, dados) => {
    try { feitos[colecao] = (await admin.collection(colecao).create({ casa: casa.id, ...dados })).id; }
    catch (e) { /* coleção com outra forma neste servidor */ }
  };
  await tenta('eventos', { titulo: 'Almoço', dia: '2026-09-06', criado_por: dono.id, visibilidade: 'familia' });
  await tenta('tarefas', { titulo: 'Lixo', pontos: 3, urgencia: 1 });
  await tenta('envelopes', { nome: 'Mercearia', limite: 550 });
  await tenta('lojas', { nome: 'Continente' });
  await tenta('especialidades', { nome: 'Dentista' });

  // ⚠ E SAÚDE, que faltava. Esta prova semeava cinco coleções e nenhuma delas
  // era de saúde — portanto media «a casa esvazia-se» olhando só para onde já
  // sabia que ia olhar. Foi assim que as ALERGIAS ficaram para trás no
  // «Começar de Zero» até 29/09/2026, sem ninguém dar por isso: as notas, as
  // receitas, as decisões e os anexos cascateiam do episódio, e as tomas da
  // receita, mas as alergias apontam para a `casa` e para o `membro` — e o
  // «Começar de Zero» não apaga nenhum dos dois.
  await tenta('episodios_saude', {
    membro: dono.id, especialidade: 'Pediatria', medico: 'Dra. Prova',
    dia: '2026-09-20 10:00:00', notas: 'NOTAS CLINICAS',
  });
  if (feitos.episodios_saude) {
    await tenta('notas_saude', { episodio: feitos.episodios_saude, autor: dono.id, texto: 'uma nota' });
    await tenta('receitas_saude', { episodio: feitos.episodios_saude, nome: 'Ferro' });
  }
  await tenta('alergias_saude', { membro: dono.id, nome: 'amendoim', gravidade: 'grave' });
  // O NIF (21/12/2026): aponta à casa e ao membro, que ficam — a mesma forma
  // das alergias, e por isso semeado e contado aqui.
  await tenta('nifs_membros', { membro: dono.id, nif: '123456789' });
  // O calendário escolar (21/12/2026): aponta à casa e a quem o escreveu, que
  // ficam — a mesma forma, e por isso semeado e contado aqui.
  await tenta('anos_letivos', { ano: '2027/28', inicio: '2027-09-14', por: dono.id });
  // Os produtos e os preços (21/12/2026): a mesma forma — apontam à casa e a
  // quem os escreveu, que ficam.
  await tenta('produtos', { nome: 'Leite meio-gordo', corredor: 'Laticínios',
    lidos: [{ nif: '502011475', texto: 'LEITE M/G 1L' }], por: dono.id });
  await tenta('precos', { artigo: 'leite meio-gordo', loja: 'Continente', valor: 0.89,
    dia: '2026-12-21', origem: 'fatura', por: dono.id });
  // Os aniversários e os contactos (21/12/2026): a mesma forma — apontam à casa
  // e aos membros, que ficam. O equipamento aponta ao contacto, e sai antes.
  await tenta('aniversarios', { nome: 'Avó Lurdes', dia: 3, mes: 5, ano: 1950,
    avisar: [dono.id], dias_antes: 7, visibilidade: 'casa', por: dono.id });
  await tenta('contactos', { nome: 'Dr. Prova', papel: 'Pediatra', telefone: '+351 239 000 000',
    email: 'pediatra@exemplo.pt', grupo: 'Saúde', por: dono.id });
  if (feitos.contactos) {
    await tenta('equipamentos', { nome: 'Caldeira', contacto: feitos.contactos });
  }

  return feitos;
};
const dadosA = await semear(casaA, adminA);
const dadosB = await semear(casaB, adminB);

const quantos = async (casa) => {
  let n = 0;
  // ⚠ As de saúde contam-se TODAS, e pelo nome. Uma que não esteja aqui é uma
  // que pode sobreviver ao «Começar de Zero» sem esta prova reparar.
  for (const c of ['eventos', 'tarefas', 'envelopes', 'lojas', 'especialidades',
    'episodios_saude', 'notas_saude', 'receitas_saude', 'decisoes_saude',
    'tomas_saude', 'alergias_saude', 'anexos', 'nifs_membros', 'anos_letivos',
    'produtos', 'precos', 'aniversarios', 'contactos', 'equipamentos']) {
    try {
      n += (await admin.collection(c).getFullList({ filter: `casa = "${casa.id}"` })).length;
    } catch (e) { /* segue */ }
  }
  return n;
};

const entrar = async (email, n) => {
  const c = new PocketBase(URL);
  c.autoCancellation(false);   // uma escrita não se perde por chegar outra atrás
  await c.collection('membros').authWithPassword(email, `palavra-de-provas-${n}`);
  return c;
};
const comoAdminA = await entrar('rita.limpar@exemplo.pt', 1);
const comoAdultoA = await entrar('tomas.limpar@exemplo.pt', 2);
const comoAdminB = await entrar('sofia.limpar@exemplo.pt', 4);

console.log('\n── quem NÃO pode apagar a casa ──');

await prova('sem sessão, recusa', async () => {
  const r = await chamar();
  if (r.estado !== 401) throw new Error(`devolveu ${r.estado}, esperava 401`);
});

await prova('um ADULTO da casa não é administrador, e recusa', async () => {
  const r = await chamar(comoAdultoA.authStore.token);
  if (r.estado !== 403) throw new Error(`devolveu ${r.estado}, esperava 403`);
  if (await quantos(casaA) === 0) throw new Error('apagou mesmo assim');
});

await prova('uma CRIANÇA não apaga a casa', async () => {
  const c = new PocketBase(URL);
  c.autoCancellation(false);   // uma escrita não se perde por chegar outra atrás
  // As crianças entram pelo `login`, não por e-mail: não têm conta própria (§8).
  await c.collection('membros').authWithPassword(criancaA.login, PIN_DO_LEO);
  const r = await chamar(c.authStore.token);
  if (r.estado === 200) throw new Error('a criança apagou a casa');
  if (await quantos(casaA) === 0) throw new Error('apagou mesmo assim');
});

await prova('⚠ o administrador da casa B não toca na casa A', async () => {
  // O caso que mais importa: o `casa` vem do MEMBRO autenticado, não do
  // pedido. Se viesse do pedido, bastava mudar um campo no corpo.
  const antesA = await quantos(casaA);
  if (!antesA) throw new Error('a casa A já estava vazia — a prova não prova nada');
  const r = await chamar(comoAdminB.authStore.token);
  if (r.estado !== 200) throw new Error(`o admin da B devia poder limpar a SUA casa: ${r.estado}`);
  const depoisA = await quantos(casaA);
  if (depoisA !== antesA) throw new Error(`a casa A perdeu ${antesA - depoisA} linhas`);
  if (await quantos(casaB) !== 0) throw new Error('a casa B não foi limpa');
});

console.log('\n── o que o administrador da própria casa faz ──');

// ⚠ A semente engole os erros (`tenta`), e uma coleção que não chegou a ser
// semeada sai «apagada» sem a limpeza lhe tocar. O calendário escolar confere-se.
await prova('o calendário escolar foi semeado nas duas casas — senão a limpeza dele não se prova', () => {
  if (!dadosA.anos_letivos || !dadosB.anos_letivos) throw new Error('anos_letivos não foi semeado');
});

// E pela mesma razão, os produtos e os preços.
await prova('os produtos e os preços foram semeados nas duas casas — senão a limpeza deles não se prova', () => {
  for (const c of ['produtos', 'precos']) {
    if (!dadosA[c] || !dadosB[c]) throw new Error(`${c} não foi semeado`);
  }
});

// E os aniversários, os contactos, e o equipamento que aponta a um contacto.
await prova('os aniversários e os contactos foram semeados nas duas casas — senão a limpeza deles não se prova', () => {
  for (const c of ['aniversarios', 'contactos', 'equipamentos']) {
    if (!dadosA[c] || !dadosB[c]) throw new Error(`${c} não foi semeado`);
  }
});

await prova('apaga os dados da sua casa', async () => {
  const antes = await quantos(casaA);
  if (!antes) throw new Error('sem dados para apagar — a prova não prova nada');
  const r = await chamar(comoAdminA.authStore.token);
  if (r.estado !== 200) throw new Error(`devolveu ${r.estado}: ${r.corpo.slice(0, 120)}`);
  if (await quantos(casaA) !== 0) throw new Error('ficaram linhas por apagar');
});

await prova('e diz o que apagou, coleção a coleção', async () => {
  // Uma operação destas não responde «pronto»: quem a pediu tem de poder ver
  // que o que saiu foi o que esperava.
  await semear(casaA, adminA);
  const r = await chamar(comoAdminA.authStore.token);
  const d = JSON.parse(r.corpo);
  if (typeof d.total !== 'number' || d.total < 1) throw new Error(`total: ${d.total}`);
  if (!d.apagadas || !Object.keys(d.apagadas).length) throw new Error('não disse quais');
});

console.log('\n── o que TEM de sobreviver ──');

await prova('a casa continua a existir', async () => {
  const c = await admin.collection('casas').getOne(casaA.id);
  if (!c || !c.id) throw new Error('a casa desapareceu');
});

await prova('os membros continuam lá, com os seus papéis', async () => {
  // «Começar de zero» é recomeçar a vida da família, não dissolver a família.
  const ms = await admin.collection('membros').getFullList({ filter: `casa = "${casaA.id}"` });
  const porNome = Object.fromEntries(ms.map(m => [m.nome, m.papel]));
  for (const [nome, papel] of [['Rita', 'admin'], ['Tomás', 'adulto'], ['Léo', 'crianca']]) {
    if (porNome[nome] !== papel) throw new Error(`${nome} devia ser ${papel} e é ${porNome[nome]}`);
  }
});

await prova('a autorização da agenda não é tocada', async () => {
  // É a autorização da agenda de uma PESSOA, não um dado desta casa. Apagá-la
  // obrigaria a religar a Google por causa de uma limpeza de dados.
  await admin.collection('credenciais_agenda').create({ membro: adminA.id, refresh_token: 'fica' })
    .catch(() => {});
  await chamar(comoAdminA.authStore.token);
  const linhas = await admin.collection('credenciais_agenda')
    .getFullList({ filter: `membro = "${adminA.id}"` });
  if (!linhas.length || !linhas[0].refresh_token) throw new Error('a autorização foi apagada');
});

// Limpeza do que estas provas criaram fora das casas.
for (const m of [adminA.id, adultoA.id, criancaA.id, adminB.id]) {
  const linhas = await admin.collection('credenciais_agenda')
    .getFullList({ filter: `membro = "${m}"` }).catch(() => []);
  for (const l of linhas) await admin.collection('credenciais_agenda').delete(l.id).catch(() => {});
}

// ── ⚠ Com DOIS administradores, um só não apaga (30/11/2026) ─────────────────
//
// O comentário do hook prometia que «a app exige a confirmação de todos os
// administradores», e ninguém a exigia: um administrador apagava a casa
// inteira, fichas de saúde incluídas. Agora é o servidor.
console.log('\n── com dois administradores, os dois têm de confirmar ──');
const casaC = await criarCasa(admin, 'limpar-C');
await criarMembro(admin, casaC, 'Ana', 'admin', { email: 'ana.limpar@exemplo.pt', ...senha(5), verified: true });
await criarMembro(admin, casaC, 'Rui', 'admin', { email: 'rui.limpar@exemplo.pt', ...senha(6), verified: true });
await admin.collection('lojas').create({ casa: casaC.id, nome: 'Mercado' });
const comoAna = await entrar('ana.limpar@exemplo.pt', 5);
const comoRui = await entrar('rui.limpar@exemplo.pt', 6);
const lojasDaC = async () => (await admin.collection('lojas').getFullList({ filter: `casa = "${casaC.id}"` })).length;
const json = (r) => { try { return JSON.parse(r.corpo); } catch (e) { return {}; } };

await prova('⚠ a Ana pede sozinha — 409, e nada é apagado', async () => {
  const r = await chamar(comoAna.authStore.token);
  if (r.estado !== 409) throw new Error(`esperava 409, veio ${r.estado}: ${r.corpo}`);
  if ((await lojasDaC()) !== 1) throw new Error('apagou com a confirmação de um só administrador');
});

await prova('e a resposta diz quem falta, pelo nome', async () => {
  const r = await chamar(comoAna.authStore.token);
  if (r.estado !== 409) throw new Error(`esperava 409, veio ${r.estado}`);
  const faltam = JSON.stringify(json(r).faltam);
  if (faltam !== '["Rui"]') throw new Error(`faltam: ${faltam}`);
});

await prova('o Rui confirma — agora sim, apaga', async () => {
  const r = await chamar(comoRui.authStore.token);
  if (r.estado !== 200) throw new Error(`esperava 200, veio ${r.estado}: ${r.corpo}`);
  if ((await lojasDaC()) !== 0) throw new Error('confirmado pelos dois, não apagou');
});

await prova('⚠ e a confirmação não fica para a próxima vez: a Ana sozinha volta a ter 409', async () => {
  const r = await chamar(comoAna.authStore.token);
  if (r.estado !== 409) throw new Error(`esperava 409, veio ${r.estado}`);
});

// O caminho da APP: o ecrã recolhe a palavra-passe do Rui no telemóvel da Ana,
// e essa verificação regista a confirmação dele com `?so_confirmar=1`.
console.log('\n── o caminho da app: confirmar sem apagar, e o pedido final apaga ──');
await admin.collection('lojas').create({ casa: casaC.id, nome: 'Talho' });
const soConfirmar = async (cliente) => {
  const r = await fetch(`${URL}/api/casa/limpar?so_confirmar=1`, {
    method: 'POST', headers: { Authorization: cliente.authStore.token } });
  return { estado: r.status, corpo: await r.text() };
};

await prova('⚠ só confirmar NUNCA apaga — nem quando já estão todos', async () => {
  // A Ana já confirmou (o 409 da prova anterior registou-a); o Rui confirma agora.
  const r = await soConfirmar(comoRui);
  if (r.estado !== 200) throw new Error(`esperava 200, veio ${r.estado}: ${r.corpo}`);
  if ((await lojasDaC()) !== 1) throw new Error('uma confirmação a meio da folha disparou a limpeza');
});

await prova('e o pedido final da Ana apaga — os dois confirmaram', async () => {
  const r = await chamar(comoAna.authStore.token);
  if (r.estado !== 200) throw new Error(`esperava 200, veio ${r.estado}: ${r.corpo}`);
  if ((await lojasDaC()) !== 0) throw new Error('não apagou');
});

// ── O pedido no telemóvel de cada um (23/12/2026, 1.46.0) ─────────────────────
// design/comecar-de-zero-no-telemovel-de-cada-um.dc.html, opção A: quem pede
// confirma com a sua sessão; os outros administradores leem o pedido e dizem
// que sim ou que não no SEU aparelho.
console.log('\n── o pedido em curso: quem o lê, quem o recusa ──');
await admin.collection('lojas').create({ casa: casaC.id, nome: 'Peixaria' });
const lerPedido = async (cliente) => {
  const r = await fetch(`${URL}/api/casa/limpar`, {
    headers: cliente ? { Authorization: cliente.authStore.token } : {} });
  return { estado: r.status, corpo: await r.text() };
};
const recusar = async (cliente) => {
  const r = await fetch(`${URL}/api/casa/limpar/recusar`, {
    method: 'POST', headers: { Authorization: cliente.authStore.token } });
  return { estado: r.status, corpo: await r.text() };
};
const confirmarPedido = async (cliente, desde) => {
  const r = await fetch(`${URL}/api/casa/limpar?so_confirmar=1&pedido=${desde}`, {
    method: 'POST', headers: { Authorization: cliente.authStore.token } });
  return { estado: r.status, corpo: await r.text() };
};

await prova('sem sessão, ninguém lê o pedido', async () => {
  const r = await lerPedido(null);
  if (r.estado !== 401) throw new Error(`devolveu ${r.estado}, esperava 401`);
});

await prova('⚠ um ADULTO não lê o pedido nem o recusa — a decisão não é dele', async () => {
  const l = await lerPedido(comoAdultoA);
  if (l.estado !== 403) throw new Error(`ler devolveu ${l.estado}, esperava 403`);
  const r = await recusar(comoAdultoA);
  if (r.estado !== 403) throw new Error(`recusar devolveu ${r.estado}, esperava 403`);
});

let desdeDaAna = 0;
await prova('a Ana pede; o Rui lê quem pediu, quem confirmou, quem falta e até quando', async () => {
  await soConfirmar(comoAna);
  const d = json(await lerPedido(comoRui));
  const p = d.pedido;
  if (!p) throw new Error(`sem pedido: ${JSON.stringify(d)}`);
  if (p.por !== 'Ana') throw new Error(`por: ${p.por}`);
  if (JSON.stringify(p.confirmados) !== '["Ana"]') throw new Error(`confirmados: ${JSON.stringify(p.confirmados)}`);
  if (JSON.stringify(p.faltam) !== '["Rui"]') throw new Error(`faltam: ${JSON.stringify(p.faltam)}`);
  if (p.ate - p.desde !== 30 * 60 * 1000) throw new Error(`validade: ${p.ate - p.desde}`);
  desdeDaAna = p.desde;
});

await prova('⚠ o administrador de OUTRA casa não vê o pedido desta, nem o recusa', async () => {
  const d = json(await lerPedido(comoAdminB));
  if (d.pedido) throw new Error(`a Sofia viu um pedido: ${JSON.stringify(d.pedido)}`);
  await recusar(comoAdminB);
  const c = json(await lerPedido(comoRui));
  if (!c.pedido) throw new Error('o recusar da Sofia apagou o pedido da casa C');
});

await prova('o Rui confirma ESTE pedido — e nada se apaga ainda', async () => {
  const r = await confirmarPedido(comoRui, desdeDaAna);
  if (r.estado !== 200) throw new Error(`esperava 200, veio ${r.estado}: ${r.corpo}`);
  if (JSON.stringify(json(r).faltam) !== '[]') throw new Error(`faltam: ${r.corpo}`);
  if ((await lojasDaC()) !== 1) throw new Error('confirmar apagou');
});

await prova('⚠ o Rui recusa — o pedido acaba, e o «apagar» da Ana volta a ter 409', async () => {
  const r = await recusar(comoRui);
  if (r.estado !== 200 || !json(r).recusado) throw new Error(`recusar: ${r.estado} ${r.corpo}`);
  const d = json(await lerPedido(comoAna));
  if (d.pedido) throw new Error('o pedido continua lá');
  if (!d.fim || d.fim.como !== 'recusado' || d.fim.por !== 'Rui') throw new Error(`fim: ${JSON.stringify(d.fim)}`);
  const a = await chamar(comoAna.authStore.token);
  if (a.estado !== 409) throw new Error(`apagar depois da recusa: ${a.estado}`);
  if ((await lojasDaC()) !== 1) throw new Error('apagou depois da recusa');
});

await prova('⚠ confirmar um pedido que já acabou é recusado, e não entra no pedido novo', async () => {
  const r = await confirmarPedido(comoRui, desdeDaAna);
  if (r.estado !== 409) throw new Error(`esperava 409, veio ${r.estado}: ${r.corpo}`);
  const d = json(await lerPedido(comoAna));
  if (!d.pedido || !d.pedido.faltam.includes('Rui')) throw new Error(`o Rui entrou no pedido novo: ${JSON.stringify(d.pedido)}`);
});

await prova('quem pediu pode cancelar — e o desfecho diz «cancelado»', async () => {
  await recusar(comoAna);
  const d = json(await lerPedido(comoRui));
  if (d.pedido) throw new Error('o pedido continua lá');
  if (!d.fim || d.fim.como !== 'cancelado' || d.fim.por !== 'Ana') throw new Error(`fim: ${JSON.stringify(d.fim)}`);
});

await prova('o caminho inteiro: a Ana pede, o Rui confirma no seu, a Ana apaga — e o Rui fica a saber', async () => {
  await soConfirmar(comoAna);
  const p = json(await lerPedido(comoRui)).pedido;
  if (!p) throw new Error('sem pedido');
  const c = await confirmarPedido(comoRui, p.desde);
  if (c.estado !== 200) throw new Error(`confirmar: ${c.estado} ${c.corpo}`);
  const a = await chamar(comoAna.authStore.token);
  if (a.estado !== 200) throw new Error(`apagar: ${a.estado} ${a.corpo}`);
  if ((await lojasDaC()) !== 0) throw new Error('não apagou');
  const d = json(await lerPedido(comoRui));
  if (d.pedido) throw new Error('o pedido ficou depois de apagar');
  if (!d.fim || d.fim.como !== 'apagado' || d.fim.por !== 'Ana') throw new Error(`fim: ${JSON.stringify(d.fim)}`);
});

resumo();
