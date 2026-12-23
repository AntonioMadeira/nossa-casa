import React, { useLayoutEffect, useSyncExternalStore } from 'react';

/**
 * O lugar do ecrã — as folhas atravessam os 1200 px (opção B de
 * `design/o-ecra-atravessa-os-1200.dc.html`, 23/12/2026).
 *
 * O ecrã de um separador (Tarefas, Agenda, Compras, Dinheiro) monta-se UMA
 * vez, na raiz da app, ao lado da casca do telemóvel e da do computador — e é
 * por isso que uma folha aberta, com o que se escreveu, sobrevive quando a
 * janela atravessa os 1200 px: a instância que a tem aberta nunca desmonta.
 *
 * No computador essa instância desenha só as folhas (`soFolhas`), e a página
 * do computador pede-as com um `pedido`. No telemóvel desenha também o
 * conteúdo — mas o conteúdo tem de aparecer DENTRO da área que rola, entre o
 * cabeçalho e o rodapé (INVARIANTE #1). O ecrã entrega-o a um `lugar`, e o
 * `<Lugar>` desenha-o lá. As folhas são `<Modal>` e saem para o topo da página
 * seja onde for que estejam na árvore; o conteúdo não, e por isso viaja.
 *
 * Sem `lugar` (as provas que montam um ecrã sozinho), o conteúdo desenha-se
 * onde sempre se desenhou.
 */
export function criarLugar() {
  let valor = null;
  const quem = new Set();
  return {
    por(x) { valor = x; quem.forEach(f => f()); },
    ler: () => valor,
    seguir(f) { quem.add(f); return () => { quem.delete(f); }; },
  };
}

export function Lugar({ lugar }) {
  const v = useSyncExternalStore(lugar.seguir, lugar.ler, lugar.ler);
  return v;
}

// `noEcra(x)`: cada pedaço do conteúdo passa por aqui. Com `soFolhas` não se
// desenha; com um `lugar`, vai para ele; sem nenhum dos dois, fica onde está.
// Os pedaços juntam-se pela ordem em que o ecrã os escreve — por isso TODOS os
// pedaços passam sempre por aqui, mesmo os que são `null`, para a chave de
// cada um ser sempre a mesma.
export function useNoEcra(soFolhas, lugar) {
  const pecas = [];
  const noEcra = (x) => {
    if (soFolhas) return null;
    if (!lugar) return x;
    pecas.push(x);
    return null;
  };
  useLayoutEffect(() => {
    if (!lugar) return;
    lugar.por(soFolhas ? null : <>{pecas.map((p, i) => <React.Fragment key={i}>{p}</React.Fragment>)}</>);
  });
  useLayoutEffect(() => () => { if (lugar) lugar.por(null); }, [lugar]);
  return noEcra;
}
