import React, { useState } from 'react';
import { View, Text, TextInput, Pressable } from 'react-native';
import { S, R, FONT } from '../theme';
import { SectionTitle, Segmented, Tap, MarcaDeEstado, MARCA, Avatar, avatarDe } from '../ui';
import CampoDeEscolha from '../CampoDeEscolha';
import Icon from '../Icon';

// ── PASSOS, NOTAS E QUEM VÊ ───────────────────────────────────────────────────
//
// 10/12/2026. «As tarefas podem ter subtarefas e notas para escrever o que
// quisermos. Também devem poder ser partilhadas apenas para a pessoa, para a
// casa ou escolher individualmente.» Opção A de
// `design/tarefas-subtarefas-notas-partilha.dc.html`: a folha de sempre ganha
// três secções por baixo do que já lá estava.
//
// Vivem aqui, e não dentro de cada folha, porque são DUAS folhas — a «Nova
// Tarefa» e a de gerir — e o desktop abre as mesmas no diálogo ao centro. Um
// desenho, um sítio.

export const MAX_PASSOS = 30;

// O «2/5» da linha da lista — e nada quando a tarefa não tem passos.
export const contaDosPassos = (passos) => {
  const p = Array.isArray(passos) ? passos : [];
  if (!p.length) return null;
  return `${p.filter(x => x.feito).length}/${p.length}`;
};

const campo = (t) => ({
  minHeight: 44, paddingHorizontal: S.md, fontFamily: FONT.body,
  fontSize: 15, color: t.text2, borderRadius: R.row, borderWidth: 1,
  borderColor: t.border, backgroundColor: t.card,
});

// ── Passos ────────────────────────────────────────────────────────────────────
// Cada passo é uma linha de 44 que se marca ao tocar, e um «×» à direita que o
// tira. O último campo acrescenta: escreve-se e carrega-se em Enter ou no «+».
export function Passos({ t, passos = [], onMudar }) {
  const [novo, setNovo] = useState('');
  const feitos = passos.filter(p => p.feito).length;
  const tituloDosPassos = passos.length ? `Passos · ${feitos} de ${passos.length}` : 'Passos';
  const acrescentar = () => {
    const texto = novo.trim();
    if (!texto || passos.length >= MAX_PASSOS) return;
    onMudar([...passos, { t: texto.slice(0, 120), feito: false }]);
    setNovo('');
  };
  return (
    <>
      <SectionTitle t={t}>{tituloDosPassos}</SectionTitle>
      <View style={{ gap: S.xs }}>
        {passos.map((p, i) => (
          <View key={`${i}-${p.t}`} style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
            <Pressable onPress={() => onMudar(passos.map((x, j) => (j === i ? { ...x, feito: !x.feito } : x)))}
              accessibilityRole="checkbox" accessibilityState={{ checked: p.feito }} aria-checked={p.feito}
              accessibilityLabel={p.t}
              style={{ flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <MarcaDeEstado t={t} size={MARCA} estado={p.feito ? 'marcado' : 'por-marcar'} />
              <Text style={{ flex: 1, fontFamily: FONT.body, fontSize: 15,
                color: p.feito ? t.text3 : t.text2,
                textDecorationLine: p.feito ? 'line-through' : 'none' }}>{p.t}</Text>
            </Pressable>
            <Tap onPress={() => onMudar(passos.filter((_, j) => j !== i))} label={`Tirar o passo ${p.t}`}>
              <Icon name="close" size={18} color={t.text3} />
            </Tap>
          </View>
        ))}
        {passos.length < MAX_PASSOS ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
            <TextInput accessibilityLabel="Acrescentar um passo"
              value={novo} onChangeText={setNovo}
              onSubmitEditing={acrescentar} blurOnSubmit={false} returnKeyType="done"
              placeholder="Acrescentar um passo" placeholderTextColor={t.text3}
              maxLength={120}
              style={{ ...campo(t), flex: 1, minWidth: 0 }} />
            <Tap onPress={acrescentar} label="Acrescentar o passo">
              <Icon name="plus" size={20} color={novo.trim() ? t.titulo : t.text3} />
            </Tap>
          </View>
        ) : null}
      </View>
    </>
  );
}

// ── Notas ─────────────────────────────────────────────────────────────────────
// Texto livre. ⚠ Numa tarefa que JÁ existe, a nota grava-se ao sair da caixa e
// não a cada tecla: gravar a cada tecla era uma escrita no servidor por letra.
export function Notas({ t, valor = '', onMudar, aoSair }) {
  return (
    <>
      <SectionTitle t={t}>Notas</SectionTitle>
      <TextInput accessibilityLabel="Notas da tarefa"
        value={valor} onChangeText={onMudar} onBlur={aoSair}
        multiline maxLength={5000}
        placeholder="O que quiser escrever sobre esta tarefa"
        placeholderTextColor={t.text3}
        style={{ ...campo(t), minHeight: 88, paddingVertical: S.md, textAlignVertical: 'top' }} />
    </>
  );
}

// ── Quem vê ───────────────────────────────────────────────────────────────────
// Três escolhas fixas num segmentado; as PESSOAS crescem com a casa, por isso
// são um campo que abre a lista (a regra de 25/09/2026), e não uma fila de
// pastilhas. ⚠ Quem não está na lista não RECEBE a tarefa — é o servidor que o
// impõe (`provar-escolher-quem-ve.mjs`, INVARIANTE #3).
//
// `ve` são os nomes ESCOLHIDOS; quem criou e quem faz veem-na sempre, e por
// isso quem cria não aparece na lista.
export function QuemVe({ t, vis, ve = [], user, quemFaz, membros = [], MEMBERS = {}, onMudar,
  podePrivar = true }) {
  const outros = membros.filter(n => n !== user);
  const escolhidos = ve.filter(n => n !== user);
  const valorDoSeg = vis === 'so-eu' ? 'so-eu' : vis === 'escolher' ? 'escolher' : 'familia';
  const frase = vis === 'so-eu'
    ? 'Só a vê quem a criou: fica atribuída a si, sem pontos. Nem o outro adulto a vê.'
    : vis === 'escolher'
      ? `Veem-na si${escolhidos.length ? `, ${escolhidos.join(', ')}` : ''}${quemFaz && quemFaz !== user && !escolhidos.includes(quemFaz) ? ` e ${quemFaz}, que a faz` : ''}. Mais ninguém a recebe.`
      : podePrivar
        ? 'Todos os membros da casa veem esta tarefa.'
        : 'Todos os membros da casa veem esta tarefa. Só uma tarefa sua, que ainda não rendeu pontos, pode passar a «Só eu».';
  return (
    <>
      <SectionTitle t={t}>Quem Vê</SectionTitle>
      <View style={{ gap: S.sm }}>
        <Segmented t={t} small value={valorDoSeg}
          options={[{ value: 'so-eu', label: 'Só eu' }, { value: 'familia', label: 'A casa' }, { value: 'escolher', label: 'Escolher' }]}
          onChange={(v) => {
            if (v === valorDoSeg) return;
            if (v === 'so-eu' && !podePrivar) return;
            onMudar({ vis: v, ve: v === 'escolher' ? escolhidos : [] });
          }} />
        {vis === 'escolher' ? (
          <CampoDeEscolha t={t} multipla titulo="Quem vê" sub="Toque para juntar ou tirar"
            porEscolher="Só si, por enquanto" iconeDoCampo="eye"
            valores={escolhidos}
            opcoes={outros.map(n => ({ valor: n, titulo: n,
              leading: <Avatar {...avatarDe(n, MEMBERS[n], t.text3)} /> }))}
            aoEscolher={(n) => onMudar({ vis: 'escolher',
              ve: escolhidos.includes(n) ? escolhidos.filter(x => x !== n) : [...escolhidos, n] })} />
        ) : null}
        <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 18, color: t.text3 }}>{frase}</Text>
      </View>
    </>
  );
}
