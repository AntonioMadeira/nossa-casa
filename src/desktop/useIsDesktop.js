import { Platform, useWindowDimensions } from 'react-native';

// A versão desktop (08/12/2026, `NossaCasa-web-spec.md`): só no navegador, e só
// a partir de 1200 px de largura. Abaixo disso — telemóvel e tablet — a app é a
// de sempre, ao píxel: coluna única, cabeçalho e rodapé (INVARIANTE #1).
export const DESKTOP_MIN_WIDTH = 1200;

export function useIsDesktop() {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= DESKTOP_MIN_WIDTH;
}
