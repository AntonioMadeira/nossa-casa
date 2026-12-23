import React, { useState } from 'react';
import { View, Text, Pressable, TextInput, Linking } from 'react-native';
import { useStore } from '../store';
import { S, R, FONT } from '../theme';
import { SectionTitle, Label, Primary, AddButton, Empty, raioDoCampo, raioDoToque } from '../ui';
import CampoDeEscolha from '../CampoDeEscolha';
import Icon from '../Icon';
import Sheet from '../Sheet';
import Confirm from '../Confirm';
import { GRUPOS_DE_CONTACTO, porGrupo, enderecoDeTelefone } from '../contactos';

/**
 * Os contactos úteis da casa (21/12/2026, a proposta 12 de
 * `design/o-que-o-mercado-faz-dezembro-2.dc.html`; desenho em
 * `design/cinco-do-mercado.dc.html`): a aba «Contactos» da Gestão da Casa.
 *
 * Por grupos (Saúde, Escola, Casa, Família, Outros), cada linha com o botão de
 * ligar à direita. A linha abre o contacto para o alterar; o botão liga. São
 * dois alvos lado a lado, cada um com 44, e não um dentro do outro.
 * Só os adultos: as crianças não têm a aba, e o servidor não lhes devolve uma
 * linha.
 */
export function ligarPara(telefone) {
  const u = enderecoDeTelefone(telefone);
  if (u) Linking.openURL(u).catch(() => {});
}

export function BotaoLigar({ t, contacto, comTexto = false }) {
  const u = enderecoDeTelefone(contacto && contacto.telefone);
  if (!u) return null;
  return (
    <Pressable onPress={() => ligarPara(contacto.telefone)} accessibilityRole="button"
      accessibilityLabel={`Ligar a ${contacto.nome}, ${contacto.telefone}`}
      style={({ pressed }) => ({ minWidth: 44, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: S.sm,
        paddingHorizontal: comTexto ? S.md : 0, borderRadius: raioDoToque(t),
        ...(comTexto ? { borderWidth: 1, borderColor: t.actBrd, backgroundColor: t.actBg } : {}), opacity: pressed ? 0.6 : 1 })}>
      <Icon name="telefone" size={20} color={t.titulo} />
      {comTexto ? <Text style={{ fontFamily: FONT.ui, fontSize: 14, fontWeight: '600', color: t.actFg }}>Ligar</Text> : null}
    </Pressable>
  );
}

export default function ContactosDaCasa({ t, user }) {
  const { contactosDaCasa } = useStore();
  const [aberto, setAberto] = useState(null);   // true = novo; objeto = a alterar
  const grupos = porGrupo(contactosDaCasa ? contactosDaCasa() : []);
  return (
    <View style={{ gap: S.lg }}>
      {grupos.length === 0 ? (
        <Empty t={t} icon="telefone" title="Ainda sem contactos."
          hint="O pediatra, a secretaria da escola, o canalizador — a um toque de distância." />
      ) : grupos.map(g => (
        <View key={g.grupo}>
          <SectionTitle t={t}>{`${g.grupo} · ${g.contactos.length}`}</SectionTitle>
          {g.contactos.map((c, i) => (
            <View key={c.id} style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: S.sm,
              borderBottomWidth: i === g.contactos.length - 1 ? 0 : 1, borderBottomColor: t.divider }}>
              <Pressable onPress={() => setAberto(c)} accessibilityRole="button" accessibilityLabel={`Alterar ${c.nome}`}
                style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 52, justifyContent: 'center', gap: 2, opacity: pressed ? 0.6 : 1 })}>
                <Text numberOfLines={1} style={{ fontFamily: FONT.body, fontSize: 15, color: t.text2 }}>{c.nome}</Text>
                <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.text3 }}>
                  {[c.papel, c.telefone || c.email].filter(Boolean).join(' · ')}
                </Text>
              </Pressable>
              <BotaoLigar t={t} contacto={c} />
            </View>
          ))}
        </View>
      ))}
      <AddButton t={t} label="novo contacto" onPress={() => setAberto(true)} />
      {aberto ? <NovoContacto t={t} user={user} contacto={aberto === true ? null : aberto} onClose={() => setAberto(null)} /> : null}
    </View>
  );
}

export function NovoContacto({ t, user, contacto, onClose, grupo = 'Casa', aoCriar }) {
  const { guardarContacto, apagarContacto } = useStore();
  const [form, setForm] = useState(() => (contacto ? { ...contacto } : { nome: '', papel: '', telefone: '', email: '', grupo }));
  const [erro, setErro] = useState(null);
  const [aGuardar, setAGuardar] = useState(false);
  const [aApagar, setAApagar] = useState(false);
  const muda = (campos) => { setErro(null); setForm(f => ({ ...f, ...campos })); };
  const guardar = async () => {
    setAGuardar(true);
    const e = await guardarContacto(form, user);
    setAGuardar(false);
    if (e) { setErro(e); return; }
    if (aoCriar && !contacto) aoCriar(form);
    onClose();
  };
  const campo = (rotulo, chave, extra = {}) => (
    <View style={{ gap: S.xs }}>
      <Label t={t}>{rotulo}</Label>
      <TextInput value={form[chave] || ''} onChangeText={(v) => muda({ [chave]: v })} accessibilityLabel={rotulo}
        placeholderTextColor={t.text3} {...extra}
        style={{ minHeight: 44, paddingHorizontal: S.md, borderRadius: raioDoCampo(t), borderWidth: 1, borderColor: t.border,
          backgroundColor: t.card, fontFamily: FONT.body, fontSize: 16, color: t.text1 }} />
    </View>
  );
  return (
    <Sheet t={t} title={contacto ? contacto.nome : 'Novo Contacto'} sub="Só os adultos da casa o veem" onClose={onClose}
      action={(
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
          {contacto ? (
            <Pressable onPress={() => setAApagar(true)} accessibilityRole="button" accessibilityLabel={`Apagar ${contacto.nome}`}
              style={({ pressed }) => ({ minWidth: 76, minHeight: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
              <Text style={{ fontFamily: FONT.ui, fontSize: 14, fontWeight: '600', color: t.actFg }}>Apagar</Text>
            </Pressable>
          ) : null}
          <View style={{ flex: 1 }}>
            <Primary t={t} comum disabled={aGuardar} label="Guardar contacto" onPress={guardar} />
          </View>
        </View>
      )}>
      {campo('Nome', 'nome', { placeholder: 'Ex: Dra. Ana Costa', maxLength: 80, autoFocus: !contacto })}
      {campo('Papel', 'papel', { placeholder: 'Ex: Pediatra · Léo e Mia', maxLength: 80 })}
      {campo('Telefone', 'telefone', { placeholder: '+351 912 345 678', maxLength: 30, keyboardType: 'phone-pad' })}
      {campo('E-mail', 'email', { placeholder: 'Opcional', maxLength: 120, keyboardType: 'email-address', autoCapitalize: 'none' })}
      <CampoDeEscolha t={t} rotulo="Grupo" titulo="Grupo" valor={form.grupo}
        opcoes={GRUPOS_DE_CONTACTO.map(g => ({ valor: g, titulo: g }))} aoEscolher={(v) => muda({ grupo: v })} />
      {erro ? <Text accessibilityRole="alert" style={{ fontFamily: FONT.ui, fontSize: 13, lineHeight: 19, color: t.state.errTexto }}>{erro}</Text> : null}
      {aApagar ? (
        <Confirm t={t} title={`Apagar ${contacto.nome}?`} message="Sai dos contactos da casa, e dos equipamentos que o tinham. Não se desfaz."
          confirmLabel="Apagar" destructive onCancel={() => setAApagar(false)}
          onConfirm={() => { apagarContacto(contacto.id); setAApagar(false); onClose(); }} />
      ) : null}
    </Sheet>
  );
}
