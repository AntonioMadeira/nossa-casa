import React from 'react';
import { View, Image, Pressable, Text } from 'react-native';
import { R, S, FONT, comAlfa } from './theme';
import Sheet from './Sheet';
import Icon from './Icon';
import { raioDoToque, raioDoCartao } from './ui';
import { ehPDF } from './documentos';
import { abrirDocumento } from './AnexarDocumento';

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
 *
 * Um PDF (14/12/2026) não se desenha num `<Image>` — ficava uma moldura vazia.
 * Mostra-se a etiqueta e «Abrir o PDF», que o abre fora da app. O que vier em
 * `children` vai por baixo: é onde fica o texto lido.
 */
export const ALTURA_DA_FOTOGRAFIA = 440;

export default function VerFotografia({ t, uri, titulo, sub, acao, onTirar, onFechar, children }) {
  const pdf = ehPDF(uri);
  return (
    <Sheet t={t} title={titulo} sub={sub} onClose={onFechar} action={acao}>
      <View style={{ height: pdf ? 180 : ALTURA_DA_FOTOGRAFIA, borderRadius: raioDoCartao(t), overflow: 'hidden',
        backgroundColor: t.subtle, borderWidth: 1, borderColor: t.border }}>
        {pdf ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: S.md }}>
            <Icon name="fileText" size={32} color={t.text3} />
            <Pressable onPress={() => abrirDocumento(uri)} accessibilityRole="button" accessibilityLabel="Abrir o PDF"
              style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: S.lg, borderRadius: raioDoToque(t),
                borderWidth: 1, borderColor: t.actBrd, backgroundColor: t.actBg,
                alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1 })}>
              <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.actFg }}>Abrir o PDF</Text>
            </Pressable>
          </View>
        ) : (
          <Image source={{ uri }} resizeMode="contain" accessibilityLabel={titulo}
            style={{ width: '100%', height: '100%' }} />
        )}
        {onTirar ? (
          <Pressable onPress={onTirar} accessibilityRole="button" accessibilityLabel="Tirar esta fotografia"
            style={({ pressed }) => ({ position: 'absolute', top: S.md, right: S.md, width: 44, height: 44,
              // Translúcido (08/12/2026: «o fundo do ícone deve ter alguma
              // transparência»): a fotografia vê-se por trás, e o ícone continua
              // a separar-se dela.
              borderRadius: raioDoToque(t), backgroundColor: comAlfa(t.surface, 0.7),
              borderWidth: 1, borderColor: comAlfa(t.border, 0.6),
              alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
            <Icon name="trash" size={20} color={t.state.err} />
          </Pressable>
        ) : null}
      </View>
      {children}
    </Sheet>
  );
}
