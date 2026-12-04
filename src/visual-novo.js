// O visual novo (04/12/2026) — o que se calcula para ele, num sítio só.
//
// O desenho é o de `design/nova-casa.dc.html`, escolhido depois de três rondas
// de propostas: «uma casa que se usa com o polegar». Liga-se no Perfil, por
// cada um, e o visual de sempre continua a ser o predefinido.
//
// Aqui vivem as duas contas que esse visual mostra e o de sempre não mostra —
// o «Agora» e o «pode gastar hoje» —, separadas dos ecrãs para se poderem
// provar sem montar nada (`__tests__/o-visual-novo.test.js`).

// O raio dos cartões e da pílula do rodapé neste visual. ⚠ É o valor do
// desenho, e afasta-se de propósito do `R.card` (8) do visual de sempre: os
// cantos largos são metade do que o faz ler-se como outro visual. Não se usa
// fora dele.
export const RAIO = 24;
// O das LINHAS de uma lista e das opções: cada linha é uma peça própria, e
// 24 numa peça de 52 de altura parecia uma pílula.
export const RAIO_LINHA = 16;

// Quanto tempo um evento sem fim marcado conta como «a decorrer». Os eventos
// desta casa têm hora de início e não têm duração; uma hora é o que a maior
// parte deles dura (a natação, a consulta, o jantar).
const DURACAO_PRESUMIDA = 60;

const minutosDe = (hhmm) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || ''));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

/**
 * O cartão «Agora»: o evento de hoje que está a decorrer, ou o próximo.
 *
 * `eventos` são os de HOJE que esta pessoa pode ver (o Início já os filtra
 * pelo `podeVerEvento` — o INVARIANTE #3 não passa por aqui). Os sem hora, ou
 * com a hora «00:00» que a app usa para «o dia todo», não entram: não têm um
 * «agora».
 *
 * Devolve `null` quando não há nada a decorrer nem por vir.
 */
export function agoraOuASeguir(eventos, agora) {
  const min = agora.getHours() * 60 + agora.getMinutes();
  const comHora = (eventos || [])
    .map(e => ({ e, ini: minutosDe(e.time) }))
    .filter(x => x.ini !== null && x.e.time !== '00:00')
    .sort((a, b) => a.ini - b.ini);
  // O mais recente que já começou e ainda não acabou.
  const decorrer = comHora.filter(x => x.ini <= min && min < x.ini + DURACAO_PRESUMIDA).pop();
  if (decorrer) {
    const passou = min - decorrer.ini;
    return { tipo: 'agora', evento: decorrer.e, fracao: passou / DURACAO_PRESUMIDA,
      faltam: DURACAO_PRESUMIDA - passou };
  }
  const prox = comHora.find(x => x.ini > min);
  return prox ? { tipo: 'a-seguir', evento: prox.e, faltam: prox.ini - min } : null;
}

// «daqui a 20 min», «daqui a 1 h 05».
export const daquiA = (minutos) => (minutos < 60
  ? `daqui a ${minutos} min`
  : `daqui a ${Math.floor(minutos / 60)} h${minutos % 60 ? ` ${String(minutos % 60).padStart(2, '0')}` : ''}`);

/**
 * Quanto se pode gastar HOJE para o disponível chegar ao fim do mês: o
 * disponível a dividir pelos dias que faltam, contando com hoje. Nunca
 * negativo — passado o orçamento, a resposta honesta é zero.
 */
export function podeGastarHoje(disponivel, hoje) {
  const ultimo = new Date(hoje.y, hoje.m + 1, 0).getDate();
  const dias = Math.max(1, ultimo - hoje.d + 1);
  return { valor: Math.max(0, disponivel) / dias, dias };
}
