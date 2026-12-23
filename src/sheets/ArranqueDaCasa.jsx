import React, { useState } from 'react';
import { View, Text, TextInput } from 'react-native';
import { useStore } from '../store';
import { S, R, FONT } from '../theme';
import { Label, Linha, Primary, Tile, MarcaDeEstado, MARCA, raioDoCampo } from '../ui';
import Sheet from '../Sheet';
import Icon from '../Icon';

/**
 * «Vamos Preparar a Casa» — a folha de arranque depois de Começar de Zero.
 *
 * 23/12/2026. É a do protótipo (`showSetup`, `setupSteps`): o nome da casa, e
 * quatro passos com o visto de cada um — dar nome à casa, convidar o outro
 * adulto, criar os perfis das crianças, definir os envelopes. «Definir os
 * envelopes agora» leva à Gestão, na aba dos envelopes; o botão de baixo
 * fecha, e diz «Concluir e entrar» quando a casa já tem nome.
 *
 * ⚠ Os passos NÃO são tocáveis, como no protótipo: dizem o que falta, e a
 * Gestão da Casa é onde se faz. Uma linha tocável que levasse a cada um eram
 * quatro portas novas para sítios que já têm a sua.
 *
 * ⚠ O ícone das crianças é o `user` e não o `smile` do protótipo: o `smile` é
 * o bónus de criança nesta app, e um ícone tem um sentido só (CLAUDE.md).
 */
export default function ArranqueDaCasa({ t, onEnvelopes, onFechar }) {
  const { nomeDaCasa, renomearCasa, podeGerirCasa, adultos, criancas, budget } = useStore();
  const [nome, setNome] = useState(nomeDaCasa || '');
  const [erro, setErro] = useState(null);

  const temNome = !!String(nomeDaCasa || '').trim();
  const passos = [
    { icone: 'home', titulo: 'Dar nome à casa', sub: temNome ? nomeDaCasa : 'Ainda sem nome', feito: temNome },
    { icone: 'user', titulo: 'Convidar o outro adulto', sub: 'Por e-mail, com papel de adulto', feito: (adultos || []).length > 1 },
    { icone: 'user', titulo: 'Criar os perfis das crianças', sub: 'Cada uma com o seu PIN', feito: (criancas || []).length > 0 },
    { icone: 'wallet', titulo: 'Definir os envelopes do mês', sub: 'Distribuir o rendimento', feito: budget > 0 },
  ];

  // O nome grava-se ao sair do campo — e só com servidor: a casa de
  // demonstração não tem onde o guardar, e a recusa diz porquê.
  const gravarNome = async () => {
    const n = nome.trim();
    if (!n || n === nomeDaCasa) return;
    const msg = await renomearCasa(n);
    setErro(msg || null);
  };

  return (
    <Sheet t={t} title="Vamos Preparar a Casa"
      sub="Quatro passos. Pode fazer os restantes mais tarde, na Gestão da Casa."
      onClose={onFechar}
      // Os dois botões no rodapé FIXO, como no protótipo (um por baixo do
      // outro): uma folha não tem botões no corpo (guarda 9b).
      action={(
        <View style={{ gap: S.md }}>
          <Primary t={t} comum icon="wallet" label="Definir os envelopes agora" onPress={onEnvelopes} />
          <Primary t={t} comum label={temNome ? 'Concluir e entrar' : 'Fazer isto depois'} onPress={onFechar} />
        </View>
      )}>
      <View style={{ gap: S.lg }}>
        {podeGerirCasa() ? (
          <View style={{ gap: S.sm }}>
            <Label t={t}>Nome da casa</Label>
            <TextInput value={nome} onChangeText={setNome} onBlur={gravarNome} onSubmitEditing={gravarNome}
              placeholder="Ex.: Família Bengui" placeholderTextColor={t.text3}
              accessibilityLabel="Nome da casa"
              style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: raioDoCampo(t), borderWidth: 1,
                borderColor: t.border, fontFamily: FONT.body, fontSize: 15, color: t.text1, backgroundColor: t.card }} />
          </View>
        ) : null}
        {erro ? <Tile t={t} kind="warn">{erro}</Tile> : null}

        <View>
          {passos.map((p, i) => (
            <Linha key={p.titulo} t={t} last={i === passos.length - 1}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.lg, minHeight: 44 }}>
                <Icon name={p.icone} size={20} color={t.text3} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text1 }}>{p.titulo}</Text>
                  <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>{p.sub}</Text>
                </View>
                {p.feito ? (
                  // O visto da app (`MarcaDeEstado`), e não o verde do protótipo:
                  // o `#52C41A` sobre a folha clara não chega aos 3:1 de um ícone.
                  <View accessibilityLabel="Feito">
                    <MarcaDeEstado t={t} estado="marcado" size={MARCA} />
                  </View>
                ) : null}
              </View>
            </Linha>
          ))}
        </View>

      </View>
    </Sheet>
  );
}
