import React from 'react';
import { View, TextInput } from 'react-native';
import { useStore } from '../store';
import { S, R, FONT } from '../theme';
import { Label, NumField, raioDoCampo } from '../ui';
import CampoDeEscolha from '../CampoDeEscolha';
import { EscolherPessoa } from '../FiltroDeMembros';

/**
 * Os campos de uma conta fixa — nome, valor, dia do mês, envelope, quem paga.
 *
 * Partilhados pela folha de criar e pela de gerir: eram os mesmos cinco campos
 * escritos duas vezes, e a folha das metas já paga esse preço (o `NovaMeta` e
 * o `GerirMeta` têm o mesmo formulário copiado). Aqui vive uma vez.
 *
 * `form` é `{ nome, valor, dia, envelope, quemPaga }`; `onChange` recebe o
 * formulário inteiro. A validação é da loja (`validarConta`), não daqui — o
 * ecrã mostra a frase que ela devolver.
 */
export default function CamposContaFixa({ t, form, onChange }) {
  const { envelopes, adultos, membros: MEMBROS } = useStore();
  const campo = (k) => (v) => onChange({ ...form, [k]: v });

  return (
    <>
      <View style={{ gap: S.sm }}>
        <Label t={t}>Conta</Label>
        <TextInput accessibilityLabel="Nome da conta"
          value={form.nome}
          onChangeText={campo('nome')}
          placeholder="Ex: Renda, EDP, Internet"
          placeholderTextColor={t.text3}
          maxLength={60}
          style={{
            minHeight: 44, paddingHorizontal: S.md, fontFamily: FONT.body,
            fontSize: 15, color: t.text2, borderRadius: raioDoCampo(t), borderWidth: 1,
            borderColor: t.border, backgroundColor: t.card,
          }}
        />
      </View>

      {/* O valor e o dia, lado a lado: dois números curtos que eram dois blocos
          de largura inteira (15/09/2026, opção E de
          `design/formularios-das-folhas.dc.html`). `compacto` porque em meia
          linha não há largura para o «−» e o «+» sem descer dos 44 px. */}
      <View style={{ flexDirection: 'row', gap: S.md, alignItems: 'flex-start' }}>
        <View style={{ flex: 1, minWidth: 0, gap: S.sm }}>
          <Label t={t}>Valor</Label>
          <NumField t={t} compacto value={form.valor} step={5} min={0} max={99999}
            rotulo="Valor da conta em euros" onChange={campo('valor')} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: S.sm }}>
          <Label t={t}>Vence no dia</Label>
          {/* Sem o «€»: é um dia, não um valor. E arredonda-se — o campo aceita
              «15,5» e um dia é inteiro; a loja recusaria, mas é melhor não deixar
              escrever o que não pode ficar. */}
          <NumField t={t} compacto value={form.dia} step={1} min={1} max={31} suffix={false}
            rotulo="Dia do mês em que vence"
            onChange={(v) => campo('dia')(Math.round(v))} />
        </View>
      </View>

      {/* ⚠ Um CAMPO (26/09/2026). Era a terceira forma de escolher um envelope
          nesta app — fila de pastilhas aqui, grelha de dois no «Mover», pilha
          vertical na despesa nova —, e a única das três que não mostrava sequer
          o «livre X €». Era também a única sem uma linha de justificação
          escrita. As três passaram ao mesmo campo. */}
      <CampoDeEscolha t={t} rotulo="Envelope" titulo="Envelope"
        sub="Onde esta conta entra todos os meses"
        valor={form.envelope}
        opcoes={envelopes.map(e => ({ valor: e.name, titulo: e.name }))}
        aoEscolher={(n) => campo('envelope')(n)}
        vazio="Esta casa ainda não tem envelopes." />

      <View style={{ gap: S.sm }}>
        <Label t={t}>Quem paga</Label>
        {/* «Quem marcar»: a despesa fica em nome de quem tocar em «Marcar como
            paga». Com um nome escolhido, fica sempre nesse — a renda sai da
            conta do Tomás, marque quem marcar. */}
        {/* A bola de cada pessoa, como nos filtros (15/09/2026); «Quem
            marcar» é a pastilha de texto, como o «Todos». */}
        <EscolherPessoa t={t} membros={adultos} valor={form.quemPaga || null} MEMBERS={MEMBROS}
          opcional="Quem marcar" onEscolher={(n) => campo('quemPaga')(n)} />
      </View>
    </>
  );
}
