import React from 'react';
import { View, Image, Pressable } from 'react-native';
import { R, S, comAlfa } from './theme';
import Sheet from './Sheet';
import Icon from './Icon';

/**
 * Uma fotografia em grande (06/12/2026: «quando se clica em cima do ícone de
 * uma foto deve aparecer um preview da mesma»).
 *
 * É uma folha como as outras — o cabeçalho e o rodapé da app continuam à vista
 * por baixo dela (INVARIANTE #1) —, com a imagem inteira, sem a cortar
 * (`contain`), e o que se pode fazer com ela no lugar da ação da folha:
 * substituir a fatura ou a chapa.
 *
 * ⚠ O caixote do lixo fica SOBRE a fotografia, no canto (06/12/2026: «o caixote
 * do lixo deve aparecer na foto quando está expandida»). Aqui pode: a imagem em
 * grande não é tocável, e por isso não há um toque dentro de outro (erro #6 do
 * CLAUDE.md). Na galeria, onde a miniatura abre, o lixo fica por baixo dela.
 */
export const ALTURA_DA_FOTOGRAFIA = 440;

export default function VerFotografia({ t, uri, titulo, sub, acao, onTirar, onFechar }) {
  return (
    <Sheet t={t} title={titulo} sub={sub} onClose={onFechar} action={acao}>
      <View style={{ height: ALTURA_DA_FOTOGRAFIA, borderRadius: R.card, overflow: 'hidden',
        backgroundColor: t.subtle, borderWidth: 1, borderColor: t.border }}>
        <Image source={{ uri }} resizeMode="contain" accessibilityLabel={titulo}
          style={{ width: '100%', height: '100%' }} />
        {onTirar ? (
          <Pressable onPress={onTirar} accessibilityRole="button" accessibilityLabel="Tirar esta fotografia"
            style={({ pressed }) => ({ position: 'absolute', top: S.md, right: S.md, width: 44, height: 44,
              // Translúcido (08/12/2026: «o fundo do ícone deve ter alguma
              // transparência»): a fotografia vê-se por trás, e o ícone continua
              // a separar-se dela.
              borderRadius: R.row, backgroundColor: comAlfa(t.surface, 0.7),
              borderWidth: 1, borderColor: comAlfa(t.border, 0.6),
              alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
            <Icon name="trash" size={20} color={t.state.err} />
          </Pressable>
        ) : null}
      </View>
    </Sheet>
  );
}
