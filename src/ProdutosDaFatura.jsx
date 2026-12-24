import React, { useState } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { S, R, FONT } from './theme';
import { EUR } from './format';
import { SectionTitle, raioDoCampo } from './ui';
import CampoDeEscolha from './CampoDeEscolha';
import Icon from './Icon';
import { SEM_CORREDOR, nomeDoCorredor, NOME_SEM_CORREDOR } from './data';
import { nomeSugerido } from './fatura-linhas';
import { chaveDoArtigo } from './precos';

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
 *   Tirados        (1.61.2) fechados, no fim: o que se tirou DESTA leitura
 *                  com «Tirar», ao lado do preço — uma linha mal lida de uma
 *                  fotografia. Não se guarda nem se ensina à casa; «Repor»
 *                  devolve-a ao monte de onde veio.
 *
 * As linhas e as escolhas vivem na folha (`LerFatura`); isto só desenha.
 * `linhas`: as de `prepararLinhas`, já com as escolhas por cima.
 *
 * ⚠ «É o artigo da casa» (22/12/2026, desenho A de
 * `design/ligar-faturas-a-lista.dc.html`): cada linha nova diz que artigo da
 * casa ela é — um que já existe (da lista, das idas, das faturas) ou um novo.
 * O nome e o corredor só se escrevem para um NOVO; ligar a um que existe leva
 * o nome e o corredor dele. `catalogo`: [{ nome, corredor, naLista }].
 */
const NOVO = '__novo';
const NAO_E_PRODUTO = '__ignorar';
export default function ProdutosDaFatura({ t, linhas, corredores, mudar, catalogo = [] }) {
  const porChave = new Map(catalogo.map(a => [chaveDoArtigo(a.nome), a]));
  const naLista = (nome) => { const a = porChave.get(chaveDoArtigo(nome)); return !!(a && a.naLista); };
  const artigoDe = (l) => (l.escrever ? null : porChave.get(chaveDoArtigo(l.produto)) || null);
  const opcoesDoArtigo = (l) => [
    { valor: NOVO, titulo: 'Artigo novo', sub: `«${l.escrever ? l.produto : nomeSugerido(l.lido)}» — entra nos artigos da casa; escreve-se o nome e o corredor` },
    { valor: NAO_E_PRODUTO, titulo: 'Não é produto', sub: 'Um saco, uma taxa — a próxima fatura já o ignora' },
    ...catalogo.map(a => ({ valor: a.nome, titulo: a.nome,
      sub: [nomeDoCorredor(a.corredor), a.naLista ? 'na lista desta ida' : null].filter(Boolean).join(' · ') })),
  ];
  const escolherArtigo = (l, v) => {
    if (v === NAO_E_PRODUTO) mudar(l.i, { estado: 'ignorado' });
    else if (v === NOVO) mudar(l.i, { produto: nomeSugerido(l.lido), corredor: null, escrever: true });
    else { const a = porChave.get(chaveDoArtigo(v)); mudar(l.i, { produto: v, corredor: (a && a.corredor) || null, escrever: false }); }
  };
  const [verIgnorados, setVerIgnorados] = useState(false);
  const [verTirados, setVerTirados] = useState(false);
  const novos = linhas.filter(l => l.estado === 'novo');
  const ligados = linhas.filter(l => l.estado === 'ligado');
  const ignorados = linhas.filter(l => l.estado === 'ignorado');
  const tirados = linhas.filter(l => l.estado === 'tirado');
  const tirar = (l) => mudar(l.i, { estado: 'tirado', antes: l.estado });
  const opcoesDeCorredor = [
    ...corredores.filter(c => c !== SEM_CORREDOR).map(c => ({ valor: c, titulo: c })),
    { valor: SEM_CORREDOR, titulo: NOME_SEM_CORREDOR },
  ];

  const botaoPequeno = (rotulo, fn, etiqueta, largura = 76) => (
    <Pressable onPress={fn} accessibilityRole="button" accessibilityLabel={etiqueta}
      style={({ pressed }) => ({ minWidth: largura, minHeight: 44, alignItems: 'center', justifyContent: 'center',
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
          {novos.map(l => {
            const artigo = artigoDe(l);
            return (
            <View key={l.i} style={{ gap: S.sm, paddingBottom: S.md, borderBottomWidth: 1, borderBottomColor: t.divider }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
                <Text style={{ flex: 1, fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>
                  {`Na fatura: ${l.lido}${quantidade(l)}`}
                </Text>
                <Text style={{ fontFamily: FONT.display, fontSize: 15, color: t.text1 }}>{EUR(l.valor)}</Text>
                {botaoPequeno('Tirar', () => tirar(l), `Tirar ${l.lido} desta leitura`, 56)}
              </View>
              <CampoDeEscolha t={t} rotulo="É o artigo da casa" titulo="Que artigo da casa é este?" sub={`Na fatura: ${l.lido}`}
                valor={artigo ? artigo.nome : NOVO} opcoes={opcoesDoArtigo(l)}
                aoEscolher={(v) => escolherArtigo(l, v)} />
              {artigo ? (
                <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: artigo.naLista ? t.actFg : t.text3 }}>
                  {artigo.naLista ? 'Está na lista desta ida' : `${nomeDoCorredor(artigo.corredor)} · dos artigos da casa`}
                </Text>
              ) : (
                <>
                  <TextInput value={l.produto} onChangeText={(v) => mudar(l.i, { produto: v.slice(0, 80), escrever: true })}
                    accessibilityLabel={`Nome do produto lido como ${l.lido}`} placeholder="Nome do produto"
                    placeholderTextColor={t.text3}
                    style={{ minHeight: 44, borderWidth: 1, borderColor: t.border, borderRadius: raioDoCampo(t),
                      paddingHorizontal: S.md, fontFamily: FONT.body, fontSize: 16, color: t.text1, backgroundColor: t.surface }} />
                  <CampoDeEscolha t={t} rotulo="Corredor" titulo="Corredor" sub={`Onde fica «${l.produto || l.lido}» na lista`}
                    valor={l.corredor || ''} opcoes={opcoesDeCorredor}
                    aoEscolher={(v) => mudar(l.i, { corredor: v })} />
                </>
              )}
              {aviso(l)}
            </View>
            );
          })}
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
                    {`${nomeDoCorredor(l.corredor)}${quantidade(l)}${naLista(l.produto) ? ' · na lista desta ida' : ''}`}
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

      {tirados.length ? (
        <View>
          <Pressable onPress={() => setVerTirados(v => !v)} accessibilityRole="button"
            accessibilityLabel={verTirados ? 'Fechar os tirados' : 'Ver os tirados'}
            style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: S.sm, opacity: pressed ? 0.6 : 1 })}>
            <Text style={{ flex: 1, fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.actFg }}>
              {`Tirados · ${tirados.length}`}
            </Text>
            <Icon name={verTirados ? 'caretUp' : 'caretDown'} size={20} color={t.titulo} />
          </Pressable>
          {verTirados ? tirados.map(l => (
            <View key={l.i} style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 44,
              borderTopWidth: 1, borderTopColor: t.divider, paddingLeft: S.xs }}>
              <Text style={{ flex: 1, fontFamily: FONT.ui, fontSize: 13, color: t.text2 }} numberOfLines={1}>{l.lido}</Text>
              <Text style={{ fontFamily: FONT.ui, fontSize: 13, color: t.text2 }}>{EUR(l.valor)}</Text>
              {botaoPequeno('Repor', () => mudar(l.i, { estado: l.antes || 'novo' }), `Repor ${l.lido}`)}
            </View>
          )) : null}
        </View>
      ) : null}
    </View>
  );
}
