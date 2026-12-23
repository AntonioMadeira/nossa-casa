// As partes PURAS do pedido de limpeza (1.46.0): o aviso, as horas, as frases e
// a linha do «Precisa de Si». Vivem aqui, e não na folha, porque o Início as usa
// e não importa a camada do servidor — um ecrã de apresentação que fala com a
// rede não se monta num teste sem simular a rede primeiro.
//
// A folha está em `src/sheets/PedidoDeLimpeza.jsx`; o servidor em
// `db/pocketbase/pb_hooks/limpar-casa.pb.js`.

// A folha aberta lê o pedido de quatro em quatro segundos; o Início dos
// administradores, de meio em meio minuto — o pedido vale trinta.
export const INTERVALO_DA_FOLHA = 4000;
export const INTERVALO_DO_INICIO = 30000;

// O mesmo aviso nos dois telemóveis: quem confirma tem de ler exatamente o que
// quem pediu leu.
export const AVISO_DE_COMECAR_DE_ZERO = 'Esta ação apaga os dados desta casa — eventos, tarefas, '
  + 'despesas, cofres, equipamentos, preços e saúde — em todos os aparelhos e no servidor. '
  + 'Os membros e os papéis ficam. Não se desfaz.';

export const hora = (ms) => {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

// O desfecho de um pedido, numa frase. `fim` vem do servidor: como acabou
// (recusado, cancelado, apagado) e por quem.
export const fraseDoFim = (fim, user) => {
  if (!fim) return null;
  if (fim.como === 'recusado') return `${fim.por === user ? 'Recusou' : `${fim.por} recusou`} o pedido. Nada foi apagado.`;
  if (fim.como === 'cancelado') return `${fim.por === user ? 'Cancelou' : `${fim.por} cancelou`} o pedido. Nada foi apagado.`;
  if (fim.como === 'apagado') return `${fim.por === user ? 'Apagou' : `${fim.por} apagou`} os dados da casa.`;
  return null;
};

// A linha do «Precisa de Si» de quem tem de confirmar. Primeira da lista e a
// vermelho: é a única coisa ali que não se desfaz.
export const linhaDoPedido = (pedido, t, abrir) => ({
  icon: 'warning', color: t.state.errTexto, line: t.state.err,
  title: `${pedido.por} pediu para apagar os dados da casa`,
  sub: `Precisa da sua confirmação até às ${hora(pedido.ate)}`,
  go: () => abrir?.(),
});
