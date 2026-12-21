import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useStore } from '../store';
import { S, R, FONT } from '../theme';
import { Primary, SectionTitle } from '../ui';
import Icon from '../Icon';
import Sheet from '../Sheet';
import { dmyDeChave, plural } from '../format';

/**
 * A semana de uma criança, revista de uma vez (21/12/2026; desenho em
 * `design/cinco-do-mercado.dc.html`, proposta 5).
 *
 *   Por confirmar   já marcadas — desmarca-se o que não foi bem feito
 *   Ficou por fazer a cinzento e sem número: informação, não castigo
 *   Já confirmadas  só a contagem
 *
 * O botão conta o que vai confirmar — «Confirmar 4 · 10 pontos» — e muda com
 * cada toque: um total é a soma do que se vê.
 */
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const nomeDoDia = (iso) => DIAS[new Date(`${iso}T00:00:00Z`).getUTCDay()];

export default function RevisaoDaSemana({ t, kid, onClose }) {
  const { semanaDaCrianca, confirmarSemana, pontosNasTarefas, artigo } = useStore();
  const sem = semanaDaCrianca(kid);
  const [fora, setFora] = useState({});          // as desmarcadas
  const escolhidas = sem.porConfirmar.filter(l => !fora[l.chave]);
  const pontos = escolhidas.reduce((a, l) => a + l.pts, 0);
  const comPontos = pontosNasTarefas && pontos > 0;
  const confirmar = () => { confirmarSemana(kid, escolhidas.map(l => l.chave)); onClose(); };
  const sub = `${dmyDeChave(`d${sem.de}`)} a ${dmyDeChave(`d${sem.ate}`)} · ${plural(sem.confirmadas.length, 'confirmada', 'confirmadas')}, ${sem.porConfirmar.length} por confirmar`;

  return (
    <Sheet t={t} title={`A Semana d${artigo(kid)} ${kid}`} sub={sub} onClose={onClose}
      action={(
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Rever depois"
            style={({ pressed }) => ({ minWidth: 76, minHeight: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
            <Text style={{ fontFamily: FONT.ui, fontSize: 14, fontWeight: '600', color: t.actFg }}>Depois</Text>
          </Pressable>
          <View style={{ flex: 1 }}>
            <Primary t={t} comum disabled={!escolhidas.length}
              label={escolhidas.length
                ? `Confirmar ${escolhidas.length}${comPontos ? ` · ${plural(pontos, 'ponto', 'pontos')}` : ''}`
                : 'Nada para confirmar'}
              onPress={confirmar} />
          </View>
        </View>
      )}>
      {sem.porConfirmar.length ? (
        <View>
          <SectionTitle t={t}>{`Por Confirmar · ${sem.porConfirmar.length}`}</SectionTitle>
          {sem.porConfirmar.map((l, i) => {
            const on = !fora[l.chave];
            return (
              <Pressable key={l.chave} onPress={() => setFora(f => ({ ...f, [l.chave]: on }))}
                accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on}
                accessibilityLabel={`${l.titulo}, ${nomeDoDia(l.dia)}`}
                style={({ pressed }) => ({ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: S.md,
                  paddingHorizontal: S.xs, opacity: pressed ? 0.6 : 1,
                  borderBottomWidth: i === sem.porConfirmar.length - 1 ? 0 : 1, borderBottomColor: t.divider })}>
                <View style={{ width: 24, height: 24, borderRadius: R.row, alignItems: 'center', justifyContent: 'center',
                  borderWidth: on ? 0 : 2, borderColor: t.border, backgroundColor: on ? t.actBg : 'transparent' }}>
                  {on ? <Icon name="check" size={16} color={t.actFg} /> : null}
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontFamily: FONT.body, fontSize: 15, color: on ? t.text1 : t.text3 }}>{l.titulo}</Text>
                  <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>
                    {`${nomeDoDia(l.dia)}${pontosNasTarefas && l.pts ? ` · ${plural(l.pts, 'ponto', 'pontos')}` : ''}${on ? '' : ' · fica por confirmar'}`}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text2 }}>Nada por confirmar nesta semana.</Text>
      )}

      {sem.ficaram.length ? (
        <View>
          <SectionTitle t={t}>{`Ficou por Fazer · ${sem.ficaram.length}`}</SectionTitle>
          {sem.ficaram.map((l, i) => (
            <View key={`${l.tarefa}|${l.dia}`} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: S.xs,
              borderBottomWidth: i === sem.ficaram.length - 1 ? 0 : 1, borderBottomColor: t.divider }}>
              <Text style={{ fontFamily: FONT.body, fontSize: 14, color: t.text2 }}>{l.titulo}</Text>
              <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>{nomeDoDia(l.dia)}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {sem.confirmadas.length ? (
        <Text style={{ fontFamily: FONT.ui, fontSize: 12.5, color: t.text3 }}>
          {`Já confirmadas nesta semana: ${sem.confirmadas.length}${pontosNasTarefas && sem.pontosConfirmados ? ` · ${plural(sem.pontosConfirmados, 'ponto', 'pontos')}` : ''}.`}
        </Text>
      ) : null}
    </Sheet>
  );
}
