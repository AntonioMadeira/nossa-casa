import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { FONT, S } from '../theme';
import { Marca as Logotipo } from '../Icon';
import { RAIO_LINHA } from '../visual-novo';

// As peças do menu lateral e do cabeçalho de página do computador — as que a
// casca dos adultos (`Desktop.jsx`) e a app da criança no computador
// (`KidApp.jsx`, 1.53.0) partilham. Vivem à parte para a app da criança não
// importar a casca dos adultos, que traz consigo o Dinheiro e o resto.
const R_INNER = RAIO_LINHA;

// O fundo do ícone da app (`app.json`, `assets/icon.png`). O logotipo do menu
// lateral é o ícone tal e qual — e o ícone da app NÃO leva cor de esquema (erro
// #3 do CLAUDE.md: o acento fixo no ícone ficou incoerente quando o laranja saiu).
const FUNDO_DO_ICONE = '#001529';
// O canto do logotipo (1.33.5, opção C de cinco): a proporção do ícone de app
// no telemóvel, cerca de 22 % do lado — 9 num quadrado de 40. Era o
// `RAIO_LINHA` (16), pensado para linhas largas, e no quadrado lia-se quase um
// círculo. Não é um raio do tema: é o do ícone, medido pelo lado.
const LADO_DO_LOGOTIPO = 40;
const RAIO_DO_LOGOTIPO = Math.round(LADO_DO_LOGOTIPO * 0.22);

export const Cabecalho = ({ t, sobre, titulo, children }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: S.lg }}>
    <View style={{ gap: S.xs }}>
      <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.actFg }}>{sobre}</Text>
      <Text style={{ fontFamily: FONT.display, fontSize: 30, fontWeight: '500', color: t.text1 }}>{titulo}</Text>
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, flexWrap: 'wrap' }}>{children}</View>
  </View>
);

export const ItemDoMenu = ({ t, on, label, contagem, onPress, children, papel = 'tab' }) => {
  const [sobre, setSobre] = useState(false);
  return (
    <Pressable onPress={onPress} onHoverIn={() => setSobre(true)} onHoverOut={() => setSobre(false)}
      accessibilityRole={papel} accessibilityLabel={contagem ? `${label}, ${contagem}` : label}
      accessibilityState={{ selected: on }} aria-selected={papel === 'tab' ? on : undefined} aria-pressed={papel === 'tab' ? undefined : on}
      style={{ minHeight: 44, paddingHorizontal: S.md + S.xs, borderRadius: R_INNER, flexDirection: 'row', alignItems: 'center', gap: S.md + S.xs,
        backgroundColor: on ? t.actBg : sobre ? t.page : 'transparent' }}>
      {children}
      <Text style={{ flex: 1, fontFamily: FONT.display, fontSize: 15, fontWeight: on ? '500' : '400', color: on ? t.actFg : t.text2 }}>{label}</Text>
      {contagem ? <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '500', color: on ? t.actFg : t.text3 }}>{contagem}</Text> : null}
    </Pressable>
  );
};

// O logotipo (09/12/2026, «o logotipo deve aparecer na barra lateral»): o
// ícone da app — telhado branco e as quatro bolas sobre o azul-noite — ao lado
// do nome. É imagem e não alvo: o nome diz o mesmo à voz. Exportado para o
// menu da app da criança no computador (1.53.0).
export const MarcaDoMenu = ({ t, nomeDaCasa }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, paddingHorizontal: S.md, paddingBottom: S.lg }}>
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={{ width: LADO_DO_LOGOTIPO, height: LADO_DO_LOGOTIPO, borderRadius: RAIO_DO_LOGOTIPO, backgroundColor: FUNDO_DO_ICONE, alignItems: 'center', justifyContent: 'center' }}>
      <Logotipo size={32} />
    </View>
    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
      <Text numberOfLines={1} style={{ fontFamily: FONT.display, fontSize: 20, fontWeight: '500', color: t.text1 }}>Nossa Casa</Text>
      <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.text3 }}>Família {nomeDaCasa}</Text>
    </View>
  </View>
);
