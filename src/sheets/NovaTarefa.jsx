import React, { useState } from 'react';
import { View, Text, TextInput, Pressable } from 'react-native';
import { useStore } from '../store';
import { S, R, FONT } from '../theme';
import { Label, Choice, Segmented, Primary, NumField, SectionTitle, raioDoCampo } from '../ui';
import { EscolherPessoa } from '../FiltroDeMembros';
import CampoData from '../CampoData';
import { useAcaoDaFolha } from '../Sheet';
import { TODAY_KEY } from '../format';
import Icon from '../Icon';
import { Passos, Notas, QuemVe, podemFazer } from './PartesDaTarefa';

const RECUR_OPTS = ['Uma vez', 'Todos os dias', 'Dias de semana'];
const URG_OPTS = [
  { label: 'Urgente', value: 0 },
  { label: 'Normal', value: 1 },
  { label: 'Sem pressa', value: 2 },
];

export default function NovaTarefa({ t, user, onClose }) {
  const { criarTarefa, membrosDaCasa, membros: MEMBROS, pontosNasTarefas } = useStore();
  const [form, setForm] = useState({
    title: '',
    who: user,
    recur: 'Uma vez',
    pts: 0,
    urg: 1,
    dueKey: null,
    dueTime: '18:00',
    // Quem vê (02/12/2026): «familia» ou «so-eu». Desenho em
    // `design/so-eu-ve.dc.html`. E «escolher», com `ve` (10/12/2026).
    // ⚠ Por escolher (11/12/2026): «quem faz só aparece depois de se
    // escolher» quem vê — e a tarefa não se guarda sem essa escolha.
    vis: null,
    ve: [],
    // Os passos e as notas (10/12/2026).
    passos: [],
    notas: '',
  });
  // Uma tarefa «Só eu» é de quem a cria: atribuída a si e sem pontos. Uma
  // tarefa privada atribuída a uma criança seria uma tarefa que ela não vê.
  const soEu = form.vis === 'so-eu';

  // ⚠ A escrita saiu daqui para o `criarTarefa` da loja. Esta folha escrevia
  // direto no `set`, e enquanto nada subia dava no mesmo — a partir do momento
  // em que uma tarefa vai para o servidor, uma escrita numa folha é uma escrita
  // sem sítio onde a sincronização possa viver.
  const handleSave = () => {
    if (!criarTarefa({ ...form, by: user, ...(soEu ? { who: user, pts: 0 } : {}) })) return;
    onClose();
  };

  const canSave = !!form.title.trim() && !!form.vis;
  // Quem pode fazer: só quem vê (11/12/2026). Ver `podemFazer`.
  const quemPode = form.vis ? podemFazer({ vis: form.vis, ve: form.ve, autor: user, membros: membrosDaCasa }) : [];

  return (
    <View style={{ gap: S.lg }}>
      {/* ⚠ O formulário em SECÇÕES, com os campos curtos dois a dois na mesma
          linha (15/09/2026, opção E de `design/formularios-das-folhas.dc.html`).
          As secções são o `SectionTitle` que os ecrãs já usam; o título de uma
          secção com um campo só substitui o rótulo desse campo. */}
      <SectionTitle t={t}>A Tarefa</SectionTitle>
      <View style={{ gap: S.sm }}>
        <Label t={t}>Título</Label>
        <TextInput accessibilityLabel="Título da tarefa"
          value={form.title}
          onChangeText={(v) => setForm(f => ({ ...f, title: v }))}
          placeholder="Ex: Lavar a louça"
          placeholderTextColor={t.text3}
          maxLength={60}
          style={{
            minHeight: 44, paddingHorizontal: S.md, fontFamily: FONT.body,
            fontSize: 15, color: t.text2, borderRadius: raioDoCampo(t), borderWidth: 1,
            borderColor: t.border, backgroundColor: t.card,
          }}
        />
      </View>

      {/* Os pontos e o prazo, lado a lado: dois campos curtos. Sem os pontos
          ligados, o prazo fica com a linha toda. */}
      <View style={{ flexDirection: 'row', gap: S.md, alignItems: 'flex-start' }}>
        {pontosNasTarefas ? (
          <View style={{ flex: 1, minWidth: 0, gap: S.sm, opacity: soEu ? 0.45 : 1 }}
            pointerEvents={soEu ? 'none' : 'auto'}>
            <Label t={t}>Pontos</Label>
            {/* `compacto`: em meia linha não há largura para o «−» e o «+» sem
                descer dos 44 px (INVARIANTE #5). */}
            <NumField t={t} compacto value={soEu ? 0 : form.pts} onChange={(v) => setForm(f => ({ ...f, pts: v }))}
              step={1} min={0} max={99} suffix={false} rotulo="Pontos de bónus" />
          </View>
        ) : null}
        <View style={{ flex: 1, minWidth: 0, gap: S.sm }}>
          <Label t={t}>Prazo</Label>
          <View style={{ flexDirection: 'row', gap: S.sm, alignItems: 'center' }}>
            <Pressable accessibilityRole="button"
              accessibilityLabel={form.dueKey ? 'Tirar o prazo' : 'Pôr prazo para hoje'}
              onPress={() => setForm(f => ({ ...f, dueKey: form.dueKey ? null : TODAY_KEY }))}
              style={{
                flex: 1, minWidth: 0, minHeight: 44, paddingHorizontal: S.md, borderRadius: raioDoCampo(t), borderWidth: 1,
                borderColor: form.dueKey ? t.accent : t.border, backgroundColor: form.dueKey ? t.accent : t.card,
                justifyContent: 'center',
              }}>
              <Text numberOfLines={1} style={{ fontFamily: FONT.body, fontSize: 15, color: form.dueKey ? '#FFFFFF' : t.text2 }}>
                {form.dueKey ? '✓ Com prazo' : 'Sem prazo'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      {/* ── Concluir até (02/12/2026) ────────────────────────────────────────
          O dia e a hora, num calendário — era só «hoje» e uma caixa de hora.
          O mesmo controlo do «Marcar consulta». À hora marcada, se ninguém lhe
          mexer, a tarefa de uma vez dá-se como concluída, e 24 h depois vai
          para o arquivo (`design/tarefa-conclui-e-arquiva.dc.html`). */}
      {form.dueKey ? (
        <View style={{ gap: S.sm }}>
          <Label t={t}>Concluir até</Label>
          <CampoData t={t} valor={form.dueKey} minimo={TODAY_KEY}
            avisoSePassou="esta hora já passou: a tarefa conta como concluída assim que a guardar."
            onChange={(k) => setForm(f => ({ ...f, dueKey: k || f.dueKey }))}
            hora={form.dueTime}
            onHora={(v) => setForm(f => ({ ...f, dueTime: v }))} />
          <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 18, color: t.text3 }}>
            {form.recur === 'Uma vez'
              ? 'À hora marcada, se ninguém lhe mexer, dá-se como concluída — e 24 h depois vai para o arquivo.'
              : 'Uma tarefa que se repete volta no dia seguinte; o prazo é só o deste dia.'}
          </Text>
        </View>
      ) : null}

      <View style={{ gap: S.sm }}>
        <Label t={t}>Urgência</Label>
        <View style={{ flexDirection: 'row', gap: S.sm, flexWrap: 'wrap' }}>
          {URG_OPTS.map(opt => (
            <Choice
              key={opt.value}
              t={t}
              label={opt.label}
              selected={form.urg === opt.value}
              onPress={() => setForm(f => ({ ...f, urg: opt.value }))}
            />
          ))}
        </View>
      </View>

      {/* A recorrência sobe para «A Tarefa» (11/12/2026): vivia no «Quem Faz»,
          que agora só aparece depois de se escolher quem vê. */}
      <View style={{ gap: S.sm }}>
        <Label t={t}>Recorrência</Label>
        <Segmented
          t={t}
          options={RECUR_OPTS}
          value={form.recur}
          onChange={(v) => setForm(f => ({ ...f, recur: v }))}
        />
      </View>

      {/* ── Passos e notas (10/12/2026) ─────────────────────────────────────
          Opção A de `design/tarefas-subtarefas-notas-partilha.dc.html`. */}
      <Passos t={t} passos={form.passos} onMudar={(p) => setForm(f => ({ ...f, passos: p }))} />
      <Notas t={t} valor={form.notas} onMudar={(v) => setForm(f => ({ ...f, notas: v }))} />

      {/* ── Quem vê, e DEPOIS quem faz (11/12/2026) ─────────────────────────
          «Quem vê vem primeiro e quem faz só aparece depois de se escolher. A
          escolha de quem faz é condicionada por quem vê.» Uma tarefa feita por
          quem não a vê não faz sentido — e o servidor devolvia-a a quem a faz
          de qualquer maneira, abrindo a lista por trás.

          «Só eu» (02/12/2026): o servidor não a devolve a mais ninguém — nem ao
          outro adulto (INVARIANTE #3). «Escolher» (10/12/2026): chega a quem
          está na lista e a quem a criou, e a mais ninguém. */}
      <QuemVe t={t} vis={form.vis} ve={form.ve} user={user}
        membros={membrosDaCasa} MEMBERS={MEMBROS}
        onMudar={({ vis, ve }) => setForm(f => {
          const podem = podemFazer({ vis, ve, autor: user, membros: membrosDaCasa });
          return { ...f, vis, ve,
            // Quem fazia e deixou de ver passa a ser quem cria.
            ...(podem.includes(f.who) ? {} : { who: user }),
            ...(vis === 'so-eu' ? { who: user, pts: 0 } : {}) };
        })} />

      {form.vis ? (
        <>
          <SectionTitle t={t}>Quem Faz</SectionTitle>
          {/* A bola de cada pessoa que VÊ a tarefa (11/12/2026). Numa «Só eu»
              é uma bola só, a de quem cria. */}
          <EscolherPessoa t={t} membros={quemPode} MEMBERS={MEMBROS}
            valor={soEu ? user : form.who} onEscolher={(name) => setForm(f => ({ ...f, who: name }))} />
        </>
      ) : null}

      {/* O botão principal vai para o rodapé FIXO da folha (`useAcaoDaFolha`,
          14/09/2026): estava no fim do conteúdo, só visível depois de rolar. */}
      {useAcaoDaFolha(<Primary comum
        t={t}
        label="Guardar tarefa"
        disabled={!canSave}
        sub={form.title.trim() && !form.vis ? 'Escolha quem vê a tarefa' : null}
        onPress={handleSave}
      />)}
    </View>
  );
}
