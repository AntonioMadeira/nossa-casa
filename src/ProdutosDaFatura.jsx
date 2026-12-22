import React, { useState } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { S, R, FONT } from './theme';
import { EUR } from './format';
import { SectionTitle } from './ui';
import CampoDeEscolha from './CampoDeEscolha';
import Icon from './Icon';
import { SEM_CORREDOR } from './data';
import { nomeSugerido } from './fatura-linhas';

/**
 * Os produtos de uma fatura de supermercado, em três montes (21/12/2026, o
 * desenho B de `design/fatura-com-produtos.dc.html`; «avança com os três
 * montes»):
 *
 *   Novos          o que pede uma decisão, aberto: o nome (que se corrige) e o
 *                  corredor. ⚠ O corredor vem POR ESCOLHER — a app não adivinha
 *                  (`src/icone-do-corredor.js`); o desenho mostrava-o
 *                  preenchido, e não é assim.
 *   Reconhecidos   compactos: o preço, a diferença para a última vez nesta
 *                  loja, e o aviso de outra loja que o vendeu mais barato.
 *                  Tocar devolve-o aos Novos, para o corrigir.
 *   Ignorados      fechados, no fim: o saco, a tara, o que não é da casa.
 *
 * As linhas e as escolhas vivem na folha (`LerFatura`); isto só desenha.
 * `linhas`: as de `prepararLinhas`, já com as escolhas por cima.
 */
export default function ProdutosDaFatura({ t, linhas, corredores, mudar }) {
  const [verIgnorados, setVerIgnorados] = useState(false);
  const novos = linhas.filter(l => l.estado === 'novo');
  const ligados = linhas.filter(l => l.estado === 'ligado');
  const ignorados = linhas.filter(l => l.estado === 'ignorado');
  const opcoesDeCorredor = [
    ...corredores.filter(c => c !== SEM_CORREDOR).map(c => ({ valor: c, titulo: c })),
    { valor: SEM_CORREDOR, titulo: 'Sem corredor' },
  ];

  const botaoPequeno = (rotulo, fn, etiqueta) => (
    <Pressable onPress={fn} accessibilityRole="button" accessibilityLabel={etiqueta}
      style={({ pressed }) => ({ minWidth: 76, minHeight: 44, alignItems: 'center', justifyContent: 'center',
        paddingHorizontal: S.sm, opacity: pressed ? 0.6 : 1 })}>
      <Text style={{ fontFamily: FONT.ui, fontSize: 14, fontWeight: '600', color: t.actFg }}>{rotulo}</Text>
    </Pressable>
  );

  const aviso = (l) => (l.maisBarato ? (
    <Text style={{ fontFamily: FONT.ui, fontSize: 12, lineHeight: 17, color: t.state.warnTexto }}>
      {`Mais barato em ${l.maisBarato.loja}: ${l.maisBarato.porUnidade
        ? `${EUR(l.maisBarato.unitario)}/${l.maisBarato.unidade || 'un'}`
        : EUR(l.maisBarato.valor)} · poupava ${EUR(l.maisBarato.poupanca)}`}
    </Text>
  ) : null);

  const quantidade = (l) => (l.quantidade ? ` · ${String(l.quantidade).replace('.', ',')} ${l.unidade || 'un'}` : '');

  return (
    <View style={{ gap: S.lg }}>
      {novos.length ? (
        <View style={{ gap: S.md }}>
          <SectionTitle t={t}>{`Novos · ${novos.length}`}</SectionTitle>
          {novos.map(l => (
            <View key={l.i} style={{ gap: S.sm, paddingBottom: S.md, borderBottomWidth: 1, borderBottomColor: t.divider }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
                <TextInput value={l.produto} onChangeText={(v) => mudar(l.i, { produto: v.slice(0, 80) })}
                  accessibilityLabel={`Nome do produto lido como ${l.lido}`} placeholder="Nome do produto"
                  placeholderTextColor={t.text3}
                  style={{ flex: 1, minWidth: 0, minHeight: 44, borderWidth: 1, borderColor: t.border, borderRadius: R.row,
                    paddingHorizontal: S.md, fontFamily: FONT.body, fontSize: 16, color: t.text1, backgroundColor: t.surface }} />
                <Text style={{ fontFamily: FONT.display, fontSize: 15, color: t.text1 }}>{EUR(l.valor)}</Text>
              </View>
              <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>
                {`Na fatura: ${l.lido}${quantidade(l)}${l.parecido ? ' · parecido com um produto da casa' : ''}`}
              </Text>
              {aviso(l)}
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: S.md }}>
                <View style={{ flex: 1 }}>
                  <CampoDeEscolha t={t} rotulo="Corredor" titulo="Corredor" sub={`Onde fica «${l.produto || l.lido}» na lista`}
                    valor={l.corredor || ''} opcoes={opcoesDeCorredor}
                    aoEscolher={(v) => mudar(l.i, { corredor: v })} />
                </View>
                {botaoPequeno('Ignorar', () => mudar(l.i, { estado: 'ignorado' }), `Ignorar ${l.lido}`)}
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {ligados.length ? (
        <View>
          <SectionTitle t={t}>{`Reconhecidos · ${ligados.length}`}</SectionTitle>
          {ligados.map((l, n) => (
            <Pressable key={l.i} onPress={() => mudar(l.i, { estado: 'novo' })} accessibilityRole="button"
              accessibilityLabel={`${l.produto}, ${EUR(l.valor)}. Tocar para corrigir`}
              style={({ pressed }) => ({ minHeight: 52, paddingVertical: S.sm, paddingHorizontal: S.xs, gap: 2,
                borderBottomWidth: n === ligados.length - 1 ? 0 : 1, borderBottomColor: t.divider, opacity: pressed ? 0.6 : 1 })}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
                <View style={{ flex: 1, gap: 1 }}>
                  <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text1 }} numberOfLines={1}>{l.produto}</Text>
                  <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }} numberOfLines={1}>
                    {`${l.corredor && l.corredor !== SEM_CORREDOR ? l.corredor : 'Sem corredor'}${quantidade(l)}`}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 1 }}>
                  <Text style={{ fontFamily: FONT.display, fontSize: 15, color: t.text1 }}>{EUR(l.valor)}</Text>
                  {l.diferenca ? (
                    <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: l.diferenca > 0 ? t.state.errTexto : t.state.okTexto }}>
                      {`${l.diferenca > 0 ? '+' : '−'}${EUR(Math.abs(l.diferenca))}`}
                    </Text>
                  ) : null}
                </View>
              </View>
              {aviso(l)}
            </Pressable>
          ))}
        </View>
      ) : null}

      {ignorados.length ? (
        <View>
          <Pressable onPress={() => setVerIgnorados(v => !v)} accessibilityRole="button"
            accessibilityLabel={verIgnorados ? 'Fechar os ignorados' : 'Ver os ignorados'}
            style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: S.sm, opacity: pressed ? 0.6 : 1 })}>
            <Text style={{ flex: 1, fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.actFg }}>
              {`Ignorados · ${ignorados.length}`}
            </Text>
            <Icon name={verIgnorados ? 'caretUp' : 'caretDown'} size={20} color={t.titulo} />
          </Pressable>
          {verIgnorados ? ignorados.map(l => (
            <View key={l.i} style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 44,
              borderTopWidth: 1, borderTopColor: t.divider, paddingLeft: S.xs }}>
              <Text style={{ flex: 1, fontFamily: FONT.ui, fontSize: 13, color: t.text2 }} numberOfLines={1}>{l.lido}</Text>
              <Text style={{ fontFamily: FONT.ui, fontSize: 13, color: t.text2 }}>{EUR(l.valor)}</Text>
              {botaoPequeno('Repor', () => mudar(l.i, { estado: 'novo', produto: l.produto || nomeSugerido(l.lido) }), `Repor ${l.lido}`)}
            </View>
          )) : null}
        </View>
      ) : null}
    </View>
  );
}
