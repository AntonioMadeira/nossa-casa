import React, { useState } from 'react';
import { View, Text, TextInput, Pressable } from 'react-native';
import { S, R, FONT } from '../theme';
import { SectionTitle, Segmented, Tap, MarcaDeEstado, MARCA, Avatar, avatarDe, raioDoCampo } from '../ui';
import { EscolherPessoa } from '../FiltroDeMembros';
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
  fontSize: 15, color: t.text2, borderRadius: raioDoCampo(t), borderWidth: 1,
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

// ── Quem pode fazer: só quem vê (11/12/2026) ──────────────────────────────────
// «A escolha de quem faz é condicionada por quem vê.» «Só eu» é de quem a criou;
// «Escolher» é quem a criou e as pessoas da lista; «A casa» é toda a gente.
// «o Tomás e a Mia» (11/12/2026). Era «Veem-na si, Tomás» — e «si» não é
// sujeito de nada: o dono da casa viu-o publicado e pediu para corrigir o
// português. O artigo vem do `fem` do membro, como o «do»/«da» do filtro.
const comArtigo = (n, MEMBERS = {}) => `${MEMBERS[n] && MEMBERS[n].fem ? 'a' : 'o'} ${n}`;
export const listaComArtigo = (nomes, MEMBERS = {}) => {
  const ditos = nomes.map(n => comArtigo(n, MEMBERS));
  if (!ditos.length) return '';
  if (ditos.length === 1) return ` e ${ditos[0]}`;
  return `, ${ditos.slice(0, -1).join(', ')} e ${ditos[ditos.length - 1]}`;
};

export const podemFazer = ({ vis, ve = [], autor, membros = [] }) => (
  vis === 'so-eu' ? membros.filter(n => n === autor)
    : vis === 'escolher' ? membros.filter(n => n === autor || ve.includes(n))
      : membros
);

// ── Quem vê ───────────────────────────────────────────────────────────────────
// Três escolhas fixas num segmentado; em «Escolher», as pessoas são as BOLAS do
// «Quem Faz» (11/12/2026: «o design do quem vê deve ser igual ao do quem faz»),
// cada uma ligada ou desligada ao toque. Era um campo que abria a lista, pela
// regra de 25/09/2026; ele preferiu ver as pessoas, como no «Quem Faz», que é a
// secção logo acima. ⚠ Quem não está na lista não RECEBE a tarefa — é o servidor que o
// impõe (`provar-escolher-quem-ve.mjs`, INVARIANTE #3).
//
// `ve` são os nomes ESCOLHIDOS; quem criou vê-a sempre. Quem FAZ escolhe-se
// depois, entre quem vê (`podemFazer`), e por isso já não precisa de estar preso.
export function QuemVe({ t, vis, ve = [], user, membros = [], MEMBERS = {}, onMudar,
  podePrivar = true }) {
  const escolhidos = ve.filter(n => n !== user);
  // Quem criou vê-a sempre: a bola dele está presa.
  const presos = [user].filter(Boolean);
  // `null` é «ainda por escolher» — a Nova Tarefa começa assim (11/12/2026).
  const valorDoSeg = vis === 'so-eu' ? 'so-eu' : vis === 'escolher' ? 'escolher' : vis ? 'familia' : null;
  const frase = !vis ? 'Escolha quem vê a tarefa. Quem a faz escolhe-se a seguir, entre quem a vê.'
    : vis === 'so-eu'
    ? 'Só a vê quem a criou: fica atribuída a si, sem pontos. Nem o outro adulto a vê.'
    : vis === 'escolher'
      ? (escolhidos.length
        ? `Veem-na quem a criou${listaComArtigo(escolhidos, MEMBERS)}. Mais ninguém a recebe.`
        : 'Só a vê quem a criou. Mais ninguém a recebe.')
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
          <EscolherPessoa t={t} varios membros={membros} MEMBERS={MEMBERS}
            valor={[...presos, ...escolhidos]} presos={presos}
            rotuloDe={(n) => (presos.includes(n) ? `${n} vê sempre` : `${n} vê esta tarefa`)}
            onEscolher={(lista) => onMudar({ vis: 'escolher', ve: lista })} />
        ) : null}
        <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 18, color: t.text3 }}>{frase}</Text>
      </View>
    </>
  );
}
