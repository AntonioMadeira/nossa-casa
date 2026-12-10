// A densidade dos botões na versão desktop (10/12/2026).
//
// «Botões demasiado grandes em toda a app web.» Escolhidas as formas A + B + D
// de `design/botoes-desktop-cinco-formas.dc.html`:
//
//   A — o botão DESENHA-SE com 36 px, mas a zona que recebe o clique continua
//       a ter 44: a `Folga` (em `ui.jsx`) estende-a 4 px para cima e para
//       baixo, invisível. O INVARIANTE #5 fica cumprido à letra — é o alvo
//       que conta, não o desenho.
//   B — no desktop nenhum botão estica: mede o rótulo.
//   D — uma fila de escolhas soltas passa a uma régua junta (`Regua`).
//
// Só dentro da casca do desktop (≥ 1200 px), que dá `true` a este contexto.
// No telemóvel e no tablet o valor é `false` e nada muda.
//
// ⚠ Quem usar `VISIVEL` tem de pôr uma `<Folga />` no mesmo botão. Guarda:
// `__tests__/botoes-compactos-no-desktop.test.js`.
import React from 'react';

export const Compacto = React.createContext(false);
export const useCompacto = () => React.useContext(Compacto);

export const ALVO = 44;                       // INVARIANTE #5
export const FOLGA = 4;
export const VISIVEL = ALVO - 2 * FOLGA;      // 36: o que se vê
