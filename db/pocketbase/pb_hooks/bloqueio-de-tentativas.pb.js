/// <reference path="../pb_data/types.d.ts" />

// O bloqueio POR CONTA das tentativas de entrada (30/11/2026).
//
// -- Porquê ---------------------------------------------------------------------
//
// O PIN de uma criança é a palavra-passe dela: seis dígitos, um milhão de
// combinações. A única defesa era o limite de 20 tentativas por minuto POR IP
// (`rateLimits`). Contra um atacante, um IP é barato: com cem endereços o
// milhão percorre-se num dia. Achado no exame de segurança de 30/11/2026.
//
// O que falta a esse limite é a CONTA. Este hook conta as falhas por
// identidade — o `login` de uma criança, o e-mail de um adulto —, venham de
// onde vierem: dez falhas em quinze minutos bloqueiam ESSA conta durante quinze
// minutos, mesmo para o PIN certo. Cem IPs passam a ter, juntos, dez tentativas
// por quarto de hora: um milhão de combinações leva quase três anos.
//
// O preço é que alguém pode bloquear de propósito a entrada de uma criança,
// errando dez vezes. Dura quinze minutos e não apaga nada; um adulto entra pela
// Google, que não passa por aqui.
//
// -- Como ------------------------------------------------------------------------
//
// A palavra-passe valida-se DENTRO do `e.next()`: uma falha é um erro lançado
// por ele. Conta-se no `catch` e relança-se o mesmo erro — quem errou vê a
// resposta de sempre, sem saber que está a contar.
//
// O contador vive em `$app.store()`, em memória: reiniciar o servidor limpa-o, o
// que é aceitável para uma janela de quinze minutos. E guarda TEXTO
// («falhas|desde|ate»), não um objeto: cada handler corre num contexto isolado
// do JSVM, e um objeto de um contexto não se lê com segurança noutro.
//
// ATENÇÃO: nada de constantes ou funções fora do handler — cada um corre
// isolado e não as vê. Os números estão escritos lá dentro.

onRecordAuthWithPasswordRequest((e) => {
  const FALHAS = 10;
  const JANELA = 15 * 60 * 1000;
  const BLOQUEIO = 15 * 60 * 1000;

  const chave = 'tentativas:' + String(e.identity || '').trim().toLowerCase();
  const agora = Date.now();
  const guardado = String($app.store().get(chave) || '');
  const partes = guardado ? guardado.split('|').map(Number) : [0, 0, 0];
  let falhas = partes[0] || 0;
  let desde = partes[1] || 0;
  const ate = partes[2] || 0;

  if (ate > agora) {
    const minutos = Math.ceil((ate - agora) / 60000);
    throw new TooManyRequestsError(
      `Demasiadas tentativas erradas para esta conta. Tente outra vez daqui a ${minutos} min.`);
  }

  try {
    e.next();
  } catch (err) {
    // Uma janela nova se a anterior já passou.
    if (!desde || agora - desde > JANELA) { falhas = 0; desde = agora; }
    falhas += 1;
    const bloqueadoAte = falhas >= FALHAS ? agora + BLOQUEIO : 0;
    $app.store().set(chave, `${bloqueadoAte ? 0 : falhas}|${bloqueadoAte ? 0 : desde}|${bloqueadoAte}`);
    throw err;
  }

  // Entrou: a conta fica limpa.
  $app.store().remove(chave);
}, 'membros');
