import React, { useState } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { useStore } from '../store';
import { S, FONT } from '../theme';
import { Label, NumField, Primary, Toggle, raioDoCampo, raioDoToque, raioDoCartao } from '../ui';
import Icon from '../Icon';
import Sheet from '../Sheet';
import Confirm from '../Confirm';
import CampoDeEscolha from '../CampoDeEscolha';
import { EscolherPessoa } from '../FiltroDeMembros';
import { EUR } from '../format';

/**
 * Corrigir ou apagar uma despesa já lançada (23/12/2026, 1.58.0).
 *
 * Abre-se ao tocar numa despesa do «Extrato do mês» ou numa fatura do «IRS do
 * ano». Os campos são os da «Registar Despesa» — valor, descrição, envelope,
 * quem pagou, dividir a meias — e o «Apagar despesa» fica em baixo, separado
 * por uma linha, como na folha da conta fixa.
 *
 * ⚠ Não se edita nada no servidor: corrigir é ANULAR e recriar, apagar é só
 * anular (`corrigirDespesa` / `apagarDespesa` na loja). A linha original fica
 * lá, marcada, e nenhuma soma a conta (INVARIANTE #2).
 *
 * ⚠ A PERGUNTA DO e-FATURA. Pedido dele: ao editar ou apagar, «alertar o user
 * com a pergunta verifique se já registou no e-Fatura, caso contrário os
 * valores apresentados poderão não estar corretos». Escolheu (23/12/2026) que
 * aparece SÓ nas faturas lidas pelo código — as que têm NIF do emitente, as
 * únicas que vão ao e-Fatura. Um café lançado à mão corrige-se sem pergunta;
 * apagá-lo pede só a confirmação de que não se desfaz.
 *
 * `linha` é a linha crua do servidor. `onFeito` corre depois de guardar ou
 * apagar, para quem abriu a folha reler o que mostra.
 */
export const PERGUNTA_DO_EFATURA = 'Já registou no e-Fatura?';
export const AVISO_DO_EFATURA = 'Verifique se já registou esta fatura no e-Fatura. Caso contrário, os valores apresentados poderão não estar corretos.';

export default function EditarDespesa({ t, linha, onClose, onFeito = () => {} }) {
  const { envelopes, adultos, membros: MEMBERS, despesaParaAFolha, corrigirDespesa, apagarDespesa } = useStore();
  const antes = despesaParaAFolha(linha);
  const [form, setForm] = useState(() => ({ ...antes }));
  const [pergunta, setPergunta] = useState(null);   // 'guardar' | 'apagar'
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(null);
  if (!antes) return null;

  const campo = (k) => (v) => { setErro(null); setForm(f => ({ ...f, [k]: v })); };
  const mudou = Math.abs((Number(form.valor) || 0) - antes.valor) > 0.004
    || String(form.descricao || '').trim() !== String(antes.descricao || '').trim()
    || form.envelope !== antes.envelope
    || form.pagador !== antes.pagador
    || !!form.divideMeias !== !!antes.divideMeias;
  const valorValido = Number(form.valor) > 0;
  const completo = valorValido && !!form.envelope && !!form.pagador;

  const fazer = async (qual) => {
    setPergunta(null);
    setOcupado(true);
    const msg = qual === 'apagar' ? await apagarDespesa(linha) : await corrigirDespesa(linha, form);
    setOcupado(false);
    if (msg) { setErro(msg); return; }
    onFeito();
    onClose();
  };

  // Corrigir uma fatura pergunta pelo e-Fatura; corrigir outra despesa não
  // pergunta nada — volta a corrigir-se se estiver errada.
  const guardar = () => (antes.eFatura ? setPergunta('guardar') : fazer('guardar'));

  // O que o apagar tira, dito pelo nome: o envelope, o gasto do mês e, se for
  // a meias, a conta entre os dois.
  const oQueSai = `${EUR(antes.valor)} sai${antes.envelope ? ` de ${antes.envelope}` : ' do envelope'}, do gasto do mês`
    + `${antes.divideMeias ? ' e da conta entre os dois' : ''}. Não se desfaz.`;

  return (
    <Sheet t={t} title="Despesa" sub="Corrigir ou apagar o que já foi lançado" onClose={onClose}
      action={<Primary t={t} comum label="Guardar alterações"
        sub={ocupado ? 'A guardar…' : !valorValido ? 'Escreva um valor' : !completo ? 'Escolha o envelope e quem pagou'
          : !mudou ? 'Nada mudou' : 'Fica no mesmo dia, com os valores novos'}
        disabled={ocupado || !mudou || !completo} onPress={guardar} />}>

      <View style={{ gap: S.md }}>
        <Label t={t}>Valor</Label>
        <NumField t={t} value={form.valor} step={5} min={0} max={9999} onChange={campo('valor')} />
      </View>

      <View style={{ gap: S.sm }}>
        <Label t={t}>Descrição</Label>
        <TextInput accessibilityLabel="Descrição da despesa"
          value={form.descricao}
          onChangeText={campo('descricao')}
          placeholder="Ex: Pingo Doce, farmácia"
          placeholderTextColor={t.text3}
          maxLength={80}
          style={{
            minHeight: 44, paddingHorizontal: S.md, fontFamily: FONT.body,
            fontSize: 15, color: t.text2, borderRadius: raioDoCampo(t), borderWidth: 1,
            borderColor: t.border, backgroundColor: t.card,
          }} />
      </View>

      <View style={{ gap: S.md }}>
        <CampoDeEscolha t={t} rotulo="Envelope" titulo="Envelope"
          sub="Onde esta despesa entra"
          valor={form.envelope}
          opcoes={envelopes.map(e => ({ valor: e.name, titulo: e.name }))}
          aoEscolher={campo('envelope')} />
      </View>

      <View style={{ gap: S.md }}>
        <Label t={t}>Quem pagou</Label>
        <EscolherPessoa t={t} membros={adultos} valor={form.pagador} MEMBERS={MEMBERS}
          onEscolher={campo('pagador')} />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, backgroundColor: t.subtle,
        borderWidth: 1, borderColor: t.border, borderRadius: raioDoCartao(t), padding: 14 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text1 }}>Dividir a meias</Text>
          <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 18, color: t.text3 }}>
            {form.divideMeias ? `Metade (${EUR((Number(form.valor) || 0) / 2)}) entra na conta entre os dois.` : 'A despesa fica a cargo de quem pagou.'}
          </Text>
        </View>
        <Toggle t={t} on={!!form.divideMeias} label="Dividir a meias"
          onPress={() => campo('divideMeias')(!form.divideMeias)} />
      </View>

      {antes.contaFixa ? (
        <Text style={{ fontFamily: FONT.ui, fontSize: 12, lineHeight: 18, color: t.text3 }}>
          Esta despesa paga uma conta fixa. Apagá-la volta a deixar a conta por pagar nesse mês.
        </Text>
      ) : null}

      {erro ? (
        <Text style={{ fontFamily: FONT.ui, fontSize: 12.5, lineHeight: 19, color: t.state.errTexto }}>{erro}</Text>
      ) : null}

      {/* ── Apagar ─────────────────────────────────────────────────────────
          Em baixo, separado por uma linha — o desenho do «Apagar conta». */}
      <View style={{ height: 1, backgroundColor: t.divider }} />
      <Pressable onPress={() => setPergunta('apagar')} disabled={ocupado}
        accessibilityRole="button" accessibilityLabel={`Apagar a despesa de ${EUR(antes.valor)}`}
        style={{ minHeight: 44, borderRadius: raioDoToque(t), borderWidth: 1, borderColor: t.state.err,
          flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: ocupado ? 0.5 : 1 }}>
        <Icon name="trash" size={18} color={t.state.errTexto} />
        <Text style={{ fontFamily: FONT.display, fontSize: 14, fontWeight: '500', color: t.state.errTexto }}>
          Apagar despesa
        </Text>
      </Pressable>

      {pergunta === 'guardar' ? (
        <Confirm t={t} icon="warning" title={PERGUNTA_DO_EFATURA} message={AVISO_DO_EFATURA}
          confirmLabel="Guardar" cancelLabel="Voltar"
          onConfirm={() => fazer('guardar')} onCancel={() => setPergunta(null)} />
      ) : null}

      {pergunta === 'apagar' ? (
        <Confirm t={t} destructive icon="trash"
          title={antes.eFatura ? PERGUNTA_DO_EFATURA : 'Apagar a despesa?'}
          message={antes.eFatura ? `${AVISO_DO_EFATURA}\n\n${oQueSai}` : oQueSai}
          confirmLabel="Apagar" cancelLabel="Voltar"
          onConfirm={() => fazer('apagar')} onCancel={() => setPergunta(null)} />
      ) : null}
    </Sheet>
  );
}
