import React from 'react';
import { View, Image } from 'react-native';
import { R } from './theme';
import Sheet from './Sheet';

/**
 * Uma fotografia em grande (06/12/2026: «quando se clica em cima do ícone de
 * uma foto deve aparecer um preview da mesma»).
 *
 * É uma folha como as outras — o cabeçalho e o rodapé da app continuam à vista
 * por baixo dela (INVARIANTE #1) —, com a imagem inteira, sem a cortar
 * (`contain`), e o que se pode fazer com ela no lugar da ação da folha:
 * substituir a fatura, ou tirar uma das outras fotografias.
 */
export const ALTURA_DA_FOTOGRAFIA = 440;

export default function VerFotografia({ t, uri, titulo, sub, acao, onFechar }) {
  return (
    <Sheet t={t} title={titulo} sub={sub} onClose={onFechar} action={acao}>
      <View style={{ height: ALTURA_DA_FOTOGRAFIA, borderRadius: R.card, overflow: 'hidden',
        backgroundColor: t.subtle, borderWidth: 1, borderColor: t.border }}>
        <Image source={{ uri }} resizeMode="contain" accessibilityLabel={titulo}
          style={{ width: '100%', height: '100%' }} />
      </View>
    </Sheet>
  );
}
