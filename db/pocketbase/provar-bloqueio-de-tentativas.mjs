// O bloqueio POR CONTA das tentativas de entrada — `pb_hooks/bloqueio-de-tentativas.pb.js`.
//
// Achado no exame de segurança de 30/11/2026: o PIN de seis dígitos de uma
// criança só estava protegido pelo limite por IP, e cem IPs percorriam o milhão
// de combinações num dia. Cada prova tenta o que não pode acontecer e falha se
// PASSAR.
import PocketBase from 'pocketbase';
import { URL, PREFIXO, comecar, prova, igual, resumo } from './provas.mjs';

const { pb: admin } = await comecar();
const casa = await admin.collection('casas').create({ nome: PREFIXO + 'Tentativas', valor_ponto: 0.1 });
const mk = (nome, papel, extra) => admin.collection('membros').create({
  nome, login: `${casa.id}_${nome}`, casa: casa.id, papel, verified: true, ...extra });
await mk('rita', 'admin', { email: 'rita-tent@x.pt', password: 'palavra-longa-1', passwordConfirm: 'palavra-longa-1' });
await mk('leo', 'crianca', { password: '246810', passwordConfirm: '246810' });
await mk('mia', 'crianca', { password: '135791', passwordConfirm: '135791' });

const entrar = async (identidade, senha) => {
  const c = new PocketBase(URL);
  c.autoCancellation(false);
  try {
    await c.collection('membros').authWithPassword(identidade, senha);
    return 200;
  } catch (e) {
    return e.status || 0;
  }
};
const LEO = `${casa.id}_leo`;

console.log('\n── nove erros não bloqueiam ──');

await prova('o Léo erra o PIN nove vezes — cada uma é recusada', async () => {
  for (let i = 0; i < 9; i++) {
    const s = await entrar(LEO, String(100000 + i));
    if (s === 200) throw new Error('um PIN errado entrou');
  }
});

await prova('e à décima com o PIN CERTO entra — nove não chegam para bloquear', async () => {
  igual(await entrar(LEO, '246810'), 200);
});

console.log('\n── ⚠ dez erros bloqueiam a CONTA ──');

await prova('entrar limpou a contagem: mais dez erros seguidos', async () => {
  for (let i = 0; i < 10; i++) {
    const s = await entrar(LEO, String(200000 + i));
    if (s === 200) throw new Error('um PIN errado entrou');
  }
});

await prova('⚠ bloqueado, o PIN CERTO também é recusado — com 429', async () => {
  igual(await entrar(LEO, '246810'), 429);
});

await prova('⚠ e não importa de onde vem o pedido: a conta é que está bloqueada', async () => {
  // Um cliente novo, como se fosse outro telemóvel ou outro IP: o contador é
  // da IDENTIDADE, não da ligação.
  igual(await entrar(LEO, '246810'), 429);
});

await prova('⚠ a identidade com outra grafia não escapa ao bloqueio', async () => {
  igual(await entrar(`  ${LEO.toUpperCase()}  `, '246810') === 200, false);
});

console.log('\n── o bloqueio é só dessa conta ──');

await prova('a Mia, irmã, entra com o PIN dela', async () => {
  igual(await entrar(`${casa.id}_mia`, '135791'), 200);
});

await prova('a Rita, adulta, entra com a palavra-passe dela', async () => {
  igual(await entrar('rita-tent@x.pt', 'palavra-longa-1'), 200);
});

resumo();
