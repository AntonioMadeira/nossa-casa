import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useStore } from '../store';
import { S, FONT } from '../theme';
import { dayLabel } from '../format';
import { Primary } from '../ui';
import Sheet from '../Sheet';
import { fazAnos } from '../aniversarios';

/**
 * O aviso de um aniversário, aberto do «Precisa de Si» (21/12/2026, a proposta
 * 9; desenho em `design/cinco-do-mercado.dc.html`).
 *
 * Uma linha, um destino: a linha do Início abre ESTA folha, e é aqui que estão
 * as duas saídas — pôr a prenda na lista (em «Só os adultos», que é uma
 * prenda) ou dar o aviso por tratado. As duas o tiram do Início este ano.
 */
export default function AvisoDeAniversario({ t, user, aniversario: a, onClose }) {
  const { prendaNaLista, tratarAniversario, adultos } = useStore();
  const adulto = (adultos || []).includes(user);
  const quando = a.faltam === 0 ? 'É hoje' : a.faltam === 1 ? 'É amanhã' : `Daqui a ${a.faltam} dias`;
  return (
    <Sheet t={t} title={`Aniversário de ${a.nome}`}
      sub={[dayLabel(a.dia), fazAnos(a.idade)].filter(Boolean).join(' · ')} onClose={onClose}
      action={(
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
          <Pressable onPress={() => { tratarAniversario(user, a.id, a.ano); onClose(); }} accessibilityRole="button"
            accessibilityLabel={`Já tratado: o aniversário de ${a.nome}`}
            style={({ pressed }) => ({ minWidth: 96, minHeight: 44, alignItems: 'center', justifyContent: 'center',
              paddingHorizontal: S.sm, opacity: pressed ? 0.6 : 1 })}>
            <Text style={{ fontFamily: FONT.ui, fontSize: 14, fontWeight: '600', color: t.actFg }}>Já tratado</Text>
          </Pressable>
          {adulto ? (
            <View style={{ flex: 1 }}>
              <Primary t={t} comum icon="plus" label="Prenda na lista" onPress={() => { prendaNaLista(user, a); onClose(); }} />
            </View>
          ) : null}
        </View>
      )}>
      <Text style={{ fontFamily: FONT.body, fontSize: 15, lineHeight: 22, color: t.text2 }}>
        {`${quando}.${adulto ? ' «Prenda na lista» acrescenta-a às compras, em «Só os adultos».' : ''} Qualquer das duas tira este aviso do Início até ao ano que vem.`}
      </Text>
    </Sheet>
  );
}
