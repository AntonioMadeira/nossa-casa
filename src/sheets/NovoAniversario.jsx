import React, { useState } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { useStore } from '../store';
import { S, R, FONT } from '../theme';
import { MONTHS } from '../format';
import { Label, Primary, Segmented, NumField, raioDoCampo } from '../ui';
import CampoDeEscolha from '../CampoDeEscolha';
import { EscolherPessoa } from '../FiltroDeMembros';
import Sheet from '../Sheet';
import Confirm from '../Confirm';
import { DIAS_ANTES } from '../aniversarios';

/**
 * Um aniversário, novo ou a alterar (21/12/2026, a proposta 9 de
 * `design/o-que-o-mercado-faz-dezembro-2.dc.html`; desenho em
 * `design/cinco-do-mercado.dc.html`).
 *
 * Abre-se DENTRO das camadas da Agenda, no lugar delas, e não numa segunda
 * folha — como o formulário do ano letivo. «Voltar» regressa à lista.
 *
 * O ano é opcional: sem ele, o dia diz «Aniversário · Avó Teresa» e mais nada.
 * Avisar é uma escolha de pessoas da casa (as crianças também: o aniversário
 * do colega). «Quem vê» são duas escolhas fixas, num `Segmented`.
 */
export default function NovoAniversario({ t, user, aniversario, onVoltar, onClose }) {
  const { guardarAniversario, apagarAniversario, adultos, criancas, membros } = useStore();
  const [form, setForm] = useState(() => (aniversario ? {
    id: aniversario.id, nome: aniversario.nome, dia: aniversario.dia, mes: aniversario.mes,
    ano: aniversario.ano || null, avisar: aniversario.avisar || [],
    diasAntes: aniversario.diasAntes || 0, visibilidade: aniversario.visibilidade || 'casa', por: aniversario.por,
  } : { nome: '', dia: null, mes: null, ano: null, avisar: [user], diasAntes: 7, visibilidade: 'casa' }));
  const [erro, setErro] = useState(null);
  const [aGuardar, setAGuardar] = useState(false);
  const [aApagar, setAApagar] = useState(false);
  const muda = (campos) => { setErro(null); setForm(f => ({ ...f, ...campos })); };
  const pessoas = [...(adultos || []), ...(criancas || [])];

  const guardar = async () => {
    setAGuardar(true);
    const e = await guardarAniversario(form, user);
    setAGuardar(false);
    if (e) setErro(e); else onVoltar();
  };

  const campo = { minHeight: 44, paddingHorizontal: S.md, borderRadius: raioDoCampo(t), borderWidth: 1, borderColor: t.border,
    backgroundColor: t.card, fontFamily: FONT.body, fontSize: 16, color: t.text1 };

  return (
    <Sheet t={t} title={aniversario ? aniversario.nome : 'Novo Aniversário'} sub="Aparece na Agenda todos os anos" onClose={onClose}
      action={(
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
          <BotaoDeTexto t={t} rotulo="Voltar" etiqueta="Voltar às camadas da Agenda" onPress={onVoltar} />
          {aniversario ? <BotaoDeTexto t={t} rotulo="Apagar" etiqueta={`Apagar o aniversário de ${aniversario.nome}`} onPress={() => setAApagar(true)} /> : null}
          <View style={{ flex: 1 }}>
            <Primary t={t} comum disabled={aGuardar} label="Guardar" onPress={guardar} />
          </View>
        </View>
      )}>
      <View style={{ gap: S.xs }}>
        <Label t={t}>Nome</Label>
        <TextInput value={form.nome} onChangeText={(v) => muda({ nome: v })} maxLength={80} autoFocus={!aniversario}
          accessibilityLabel="Nome" placeholder="Ex: Avó Teresa" placeholderTextColor={t.text3} style={campo} />
      </View>
      <View style={{ flexDirection: 'row', gap: S.sm }}>
        <View style={{ width: 88, gap: S.xs }}>
          <Label t={t}>Dia</Label>
          <NumField t={t} compacto vazio suffix={false} step={1} min={1} max={31} rotulo="Dia" placeholder="27"
            value={form.dia} onChange={(v) => muda({ dia: v == null ? null : Math.round(v) })} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: S.xs }}>
          <CampoDeEscolha t={t} rotulo="Mês" titulo="Mês" valor={form.mes} porEscolher="Escolher"
            opcoes={MONTHS.map((m, i) => ({ valor: i + 1, titulo: m }))} aoEscolher={(v) => muda({ mes: v })} />
        </View>
      </View>
      <View style={{ gap: S.xs }}>
        <Label t={t}>Ano (para a idade)</Label>
        <NumField t={t} compacto vazio suffix={false} step={1} min={0} max={9999} rotulo="Ano, para a idade" placeholder="Opcional"
          value={form.ano} onChange={(v) => muda({ ano: v == null ? null : Math.round(v) })} />
      </View>
      <View style={{ gap: S.sm }}>
        <Label t={t}>Avisar</Label>
        <EscolherPessoa t={t} membros={pessoas} MEMBERS={membros || {}} varios valor={form.avisar}
          onEscolher={(nomes) => muda({ avisar: nomes })} />
      </View>
      <CampoDeEscolha t={t} rotulo="Com antecedência" titulo="Com antecedência" valor={form.diasAntes}
        opcoes={DIAS_ANTES} aoEscolher={(v) => muda({ diasAntes: v })} />
      <View style={{ gap: S.sm }}>
        <Label t={t}>Quem vê</Label>
        <Segmented t={t} value={form.visibilidade} onChange={(v) => muda({ visibilidade: v })}
          options={[{ value: 'casa', label: 'A casa toda' }, { value: 'adultos', label: 'Os adultos' }]} />
      </View>
      {erro ? (
        <Text accessibilityRole="alert" style={{ fontFamily: FONT.ui, fontSize: 13, lineHeight: 19, color: t.state.errTexto }}>{erro}</Text>
      ) : null}
      {aApagar ? (
        <Confirm t={t} title={`Apagar o aniversário de ${aniversario.nome}?`} message="Deixa de aparecer na Agenda e de avisar. Não se desfaz."
          confirmLabel="Apagar" destructive
          onCancel={() => setAApagar(false)}
          onConfirm={() => { apagarAniversario(aniversario.id); setAApagar(false); onVoltar(); }} />
      ) : null}
    </Sheet>
  );
}

const BotaoDeTexto = ({ t, rotulo, etiqueta, onPress }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={etiqueta || rotulo}
    style={({ pressed }) => ({ minWidth: 76, minHeight: 44, alignItems: 'center', justifyContent: 'center',
      paddingHorizontal: S.sm, opacity: pressed ? 0.6 : 1 })}>
    <Text style={{ fontFamily: FONT.ui, fontSize: 14, fontWeight: '600', color: t.actFg }}>{rotulo}</Text>
  </Pressable>
);
