import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { FONT } from '../theme';
import Icon from '../Icon';
import { RAIO_LINHA } from '../visual-novo';

// ── As migalhas da versão desktop ────────────────────────────────────────────
// Opção B de design/navegacao-desktop.dc.html (09/12/2026): o caminho inteiro
// por cima do título, «Tarefas › Saúde da Família › A minha ficha». Cada passo
// menos o último leva lá de uma vez; o último é onde se está, e não se toca.
// Cada passo tocável tem 44 px de altura (INVARIANTE #5), mesmo sendo texto.
//
// Em TODOS os ecrãs do desktop («aplica a navegação em todos», 09/12/2026): nos
// cinco separadores, nas vistas e nas folhas. O `DesktopShell` diz pelo
// contexto qual é o caminho da página por baixo, e a `Sheet` acrescenta-lhe o
// seu título. Fora do desktop o contexto é `null` e nada se desenha — o
// telemóvel e o tablet ficam como estão.
export const CaminhoDaPagina = React.createContext(null);

export default function Migalhas({ t, passos }) {
  return (
    <View accessibilityRole="navigation" aria-label="Caminho" style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4 }}>
      {passos.map((p, i) => {
        const ultimo = i === passos.length - 1;
        return (
          <React.Fragment key={p.chave + i}>
            {i > 0 ? <Icon name="caretRight" size={14} color={t.text3} /> : null}
            {ultimo || !p.ir ? (
              <Text aria-current={ultimo ? 'page' : undefined}
                style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.text1, paddingHorizontal: 4 }}>{p.titulo}</Text>
            ) : (
              <Pressable onPress={p.ir} accessibilityRole="link" accessibilityLabel={`Ir para ${p.titulo}`}
                style={({ pressed }) => ({ minHeight: 44, minWidth: 44, paddingHorizontal: 4, borderRadius: RAIO_LINHA,
                  alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? t.actBg : 'transparent' })}>
                <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.actFg }}>{p.titulo}</Text>
              </Pressable>
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
}
