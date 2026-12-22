import React from 'react';
import { Text, View } from 'react-native';
import { FONT, S } from './theme';
import CampoDeEscolha, { ListaDeEscolha } from './CampoDeEscolha';
import { RITMOS, ritmoDe } from './artigos-da-casa';

// «De quanto em quanto tempo» (22/12/2026, a lista que sugere). Substitui o
// interruptor «Artigo habitual»: o habitual é o ritmo «Cada ida», e passa a
// haver três entre ele e «Só quando pedir». Cinco escolhas fixas, mas com uma
// frase cada — um campo, e não uma fila de pastilhas que partia em duas linhas.
//
// `dentroDeFolha`: quem já está numa folha mostra a lista e não abre outra.
const OPCOES = RITMOS.map(r => ({ valor: r.valor, titulo: r.titulo, sub: r.explica }));

export default function CampoDoRitmo({ t, valor, aoEscolher, dentroDeFolha = false }) {
  const r = ritmoDe(valor);
  if (dentroDeFolha) {
    return <ListaDeEscolha t={t} valor={r.valor} opcoes={OPCOES} aoEscolher={aoEscolher} nomeDaLista="Ritmo" />;
  }
  return (
    <View style={{ gap: S.sm }}>
      <CampoDeEscolha t={t} rotulo="De quanto em quanto tempo" titulo="De quanto em quanto tempo"
        sub="Quando este artigo volta à lista" valor={r.valor} opcoes={OPCOES} aoEscolher={aoEscolher} />
      <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 18, color: t.text3 }}>{r.explica}</Text>
    </View>
  );
}
