import React, { useState } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import Svg, { Line, Polyline, Circle, Text as SvgText } from 'react-native-svg';
import Sheet from '../Sheet';
import { useStore } from '../store';
import { S, R, FONT } from '../theme';
import { EUR, plural } from '../format';
import { SectionTitle, Empty, raioDoCampo, raioDaPeca } from '../ui';
import CampoDeEscolha from '../CampoDeEscolha';
import CampoDoRitmo from '../CampoDoRitmo';
import { chaveDoArtigo } from '../precos';
import Icon from '../Icon';
import { SEM_CORREDOR, NOME_SEM_CORREDOR, nomeDoCorredor } from '../data';
import { catalogo, resumoDoProduto, seriesDoProduto, fraseDoProduto, escritasDe, diaCurto, mesDe } from '../produtos-e-precos';

/**
 * Produtos e Preços (21/12/2026, a proposta 4 de
 * `design/o-que-o-mercado-faz-dezembro-2.dc.html`; desenho em
 * `design/cinco-do-mercado.dc.html`).
 *
 * Os produtos que as faturas foram criando, por corredor, com o último preço e
 * a loja mais barata. Tocar num abre a ficha dele: o que a casa pagou ao longo
 * do tempo — uma linha por loja, cada uma com a sua cor E o seu traço, porque a
 * cor sozinha não chega a quem não distingue cores —, a tabela por loja, as
 * escritas das faturas (com «Desligar» — era «Soltar», que é do Brasil), o corredor
 * e — desde 22/12/2026 — o ritmo, o mesmo dos «Artigos da casa» (`ritmoDoArtigo`).
 *
 * Só os adultos: o modo criança não tem preços. Não precisa de nada novo no
 * servidor — são os `produtos` e os `precos` da 1.32.0.
 */
const valorDe = (l) => (l.unidade ? `${EUR(l.valor)}/${l.unidade}` : EUR(l.valor));

export default function ProdutosEPrecos({ t, onClose }) {
  const st = useStore();
  const { s } = st;
  const [procurar, setProcurar] = useState('');
  const [aberto, setAberto] = useState(null);
  const corredores = st.seccoes || [];
  const todos = catalogo(s.produtos, st.precos, { corredores, semCorredor: SEM_CORREDOR });
  const grupos = procurar.trim() ? catalogo(s.produtos, st.precos, { corredores, semCorredor: SEM_CORREDOR, procurar }) : todos;
  const total = todos.reduce((a, g) => a + g.produtos.length, 0);

  if (aberto) return <FichaDoProduto t={t} nome={aberto} onVoltar={() => setAberto(null)} onClose={onClose} />;

  return (
    <Sheet t={t} title="Produtos e Preços" sub={`${plural(total, 'produto', 'produtos')} · o que a casa pagou`} onClose={onClose}>
      {total > 12 ? (
        <View style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: S.md, paddingHorizontal: 14,
          borderRadius: raioDoCampo(t), borderWidth: 1, borderColor: t.border, backgroundColor: t.card }}>
          <Icon name="search" size={18} color={t.text3} />
          <TextInput value={procurar} onChangeText={setProcurar} accessibilityLabel="Procurar um produto"
            placeholder="Procurar um produto" placeholderTextColor={t.text3}
            style={{ flex: 1, minWidth: 0, minHeight: 44, fontFamily: FONT.body, fontSize: 15, color: t.text2, outlineStyle: 'none' }} />
        </View>
      ) : null}
      {!grupos.length ? (
        <Empty t={t} title={procurar.trim() ? 'Nenhum produto com esse nome.' : 'Ainda não há produtos.'}
          hint={procurar.trim() ? 'Experimente só o começo do nome.' : 'Nascem das faturas do supermercado: leia uma em Dinheiro.'} />
      ) : null}
      {grupos.length ? grupos.map(g => (
        <View key={g.corredor || '-'}>
          <SectionTitle t={t} icone={g.corredor && st.iconeDaSeccao ? st.iconeDaSeccao(g.corredor) : undefined}>
            {`${g.corredor || 'Sem Corredor'} · ${g.produtos.length}`}
          </SectionTitle>
          {g.produtos.map((p, i) => (
            <LinhaDoProduto key={p.nome} t={t} p={p} last={i === g.produtos.length - 1} onPress={() => setAberto(p.nome)} />
          ))}
        </View>
      )) : null}
    </Sheet>
  );
}

function LinhaDoProduto({ t, p, last, onPress }) {
  const u = p.ultima;
  const direita = !u ? null
    : p.maisBarato && !p.jaNoMaisBarato ? { valor: valorDe(p.maisBarato), nota: p.maisBarato.loja, cor: t.state.okTexto }
      : { valor: valorDe(u), nota: p.soUmaLoja ? 'só aqui' : 'o mais barato', cor: t.text3 };
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      accessibilityLabel={`${p.nome}${u ? ` · ${valorDe(u)} em ${u.loja}` : ' · sem preço'}${direita && direita.cor === t.state.okTexto ? ` · mais barato em ${direita.nota}: ${direita.valor}` : ''}`}
      style={({ pressed }) => ({ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: S.md,
        paddingVertical: S.xs, opacity: pressed ? 0.6 : 1,
        borderBottomWidth: last ? 0 : 1, borderBottomColor: t.divider })}>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text numberOfLines={1} style={{ fontFamily: FONT.body, fontSize: 15, color: t.text2 }}>{p.nome}</Text>
        <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.text3 }}>
          {u ? `${valorDe(u)} em ${u.loja} · ${diaCurto(u.dia)}` : 'Ainda sem preço'}
        </Text>
      </View>
      {direita ? (
        <View style={{ alignItems: 'flex-end', gap: 2 }}>
          <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.text2 }}>{direita.valor}</Text>
          <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, color: direita.cor }}>{direita.nota}</Text>
        </View>
      ) : null}
      <Icon name="caretRight" size={18} color={t.text3} />
    </Pressable>
  );
}

// As linhas do gráfico: cor E traço por loja. As cores são as de texto do
// tema (≥ 4,5:1), por isso passam os 3:1 de um objeto gráfico nos doze temas.
const tracos = (t) => [
  { cor: t.titulo, traco: undefined, legenda: '——' },
  { cor: t.state.infoTexto, traco: '6 4', legenda: '- - -' },
  { cor: t.state.warnTexto, traco: '2 4', legenda: '· · ·' },
  { cor: t.text2, traco: '8 3 2 3', legenda: '-·-·' },
];

function FichaDoProduto({ t, nome, onVoltar, onClose }) {
  const st = useStore();
  const { s } = st;
  const produto = st.produtoDaCasa(nome);
  const r = resumoDoProduto(st.precos, nome);
  const frase = fraseDoProduto(r);
  const escritas = escritasDe(produto, (nif) => { const l = st.lojaConhecida(nif); return l ? l.nome : null; });
  const corredores = (st.seccoes || []).filter(c => c !== SEM_CORREDOR);
  const opcoes = [...corredores.map(c => ({ valor: c, titulo: nomeDoCorredor(c), icone: st.iconeDaSeccao ? st.iconeDaSeccao(c) : undefined })),
    { valor: SEM_CORREDOR, titulo: NOME_SEM_CORREDOR }];
  const corredor = produto && produto.corredor ? produto.corredor : SEM_CORREDOR;
  // O ritmo é o do artigo da casa: o que o produto guarda, ou o que o artigo
  // tem por omissão (habitual na lista → «Cada ida»; o resto, «Só quando pedir»).
  const artigo = st.catalogoDaCasa().find(a => a.chave === chaveDoArtigo(nome));

  return (
    <Sheet t={t} title={nome}
      sub={`${corredor !== SEM_CORREDOR ? `${corredor} · ` : ''}${r.vezes ? `${plural(r.vezes, 'compra', 'compras')} desde ${mesDe(r.desde)}` : 'ainda sem preço'}`}
      onClose={onClose}
      leading={(
        <Pressable onPress={onVoltar} accessibilityRole="button" accessibilityLabel="Voltar aos produtos"
          style={({ pressed }) => ({ width: 44, height: 44, marginLeft: -S.md, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
          <Icon name="arrowLeft" size={22} color={t.text2} />
        </Pressable>
      )}>
      {frase.length ? (
        <Text style={{ fontFamily: FONT.body, fontSize: 14, lineHeight: 20, color: t.text2 }}>
          {frase.map((f, i) => (
            <Text key={i}>
              {i ? ' ' : ''}{f.texto}
              {f.valor != null ? <Text style={{ fontWeight: '700', color: f.sobe ? t.state.errTexto : t.state.okTexto }}>{EUR(f.valor)}</Text> : null}
              {f.depois || ''}
            </Text>
          ))}
        </Text>
      ) : null}

      {r.vezes ? <Grafico t={t} series={seriesDoProduto(st.precos, nome)} unidade={r.porUnidade ? (r.ultima && r.ultima.unidade) : null} /> : null}

      {r.porLoja.length ? (
        <View>
          <SectionTitle t={t}>Por Loja</SectionTitle>
          {r.porLoja.map((l, i) => (
            <View key={l.loja} style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: S.md, paddingVertical: S.xs,
              borderBottomWidth: i === r.porLoja.length - 1 ? 0 : 1, borderBottomColor: t.divider }}>
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Text numberOfLines={1} style={{ fontFamily: FONT.body, fontSize: 15, color: t.text2 }}>{l.loja}</Text>
                <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.text3 }}>
                  {`último a ${diaCurto(l.dia)} · ${plural(l.vezes, 'vez', 'vezes')}`}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 2 }}>
                <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.text2 }}>{valorDe(l)}</Text>
                {i === 0 && r.porLoja.length > 1 ? <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.state.okTexto }}>o mais barato</Text>
                  : l.variacao ? (
                    <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, color: l.variacao > 0 ? t.state.errTexto : t.state.okTexto }}>
                      {`${l.variacao > 0 ? '+' : '−'}${EUR(Math.abs(l.variacao))}`}
                    </Text>
                  ) : null}
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {produto ? (
        <CampoDeEscolha t={t} rotulo="Corredor" titulo="Corredor" sub={`Onde fica «${nome}» na lista`}
          valor={corredor} opcoes={opcoes} aoEscolher={(v) => st.corredorDoProduto(nome, v)} />
      ) : null}

      {produto ? (
        <CampoDoRitmo t={t} valor={(artigo && artigo.ritmo) || produto.ritmo}
          aoEscolher={(v) => st.ritmoDoArtigo(nome, produto.corredor, v)} />
      ) : null}

      {escritas.length ? (
        <View>
          <SectionTitle t={t}>Nas Faturas</SectionTitle>
          {escritas.map((e, i) => (
            <View key={`${e.nif}|${e.texto}`} style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: S.md,
              borderBottomWidth: i === escritas.length - 1 ? 0 : 1, borderBottomColor: t.divider }}>
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 14, color: t.text2 }}>{e.texto}</Text>
                <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.text3 }}>{e.junto ? 'Junto nos artigos da casa' : e.loja || `NIF ${e.nif}`}</Text>
              </View>
              <Pressable onPress={() => st.soltarEscrita(nome, e)} accessibilityRole="button"
                accessibilityLabel={`Desligar «${e.texto}» de ${nome}`}
                accessibilityHint={e.junto ? 'Volta a ser um artigo à parte' : 'A próxima fatura volta a perguntar o que é'}
                style={({ pressed }) => ({ minWidth: 76, minHeight: 44, alignItems: 'center', justifyContent: 'center',
                  paddingHorizontal: S.sm, opacity: pressed ? 0.6 : 1 })}>
                <Text style={{ fontFamily: FONT.ui, fontSize: 14, fontWeight: '600', color: t.actFg }}>Desligar</Text>
              </Pressable>
            </View>
          ))}
          <Text style={{ marginTop: S.sm, fontFamily: FONT.ui, fontSize: 12, lineHeight: 17, color: t.text3 }}>
            {escritas.some(e => e.junto)
              ? 'Desligar tira esta escrita do produto. Um nome junto volta a ser um artigo à parte; uma escrita de fatura volta a ser perguntada na próxima.'
              : 'Desligar tira esta escrita do produto: a próxima fatura volta a perguntar o que ela é.'}
          </Text>
        </View>
      ) : null}
    </Sheet>
  );
}

const ALTURA = 160;
const M = { l: 48, r: 12, t: 12, b: 24 };

function Grafico({ t, series, unidade }) {
  const [largura, setLargura] = useState(0);
  const estilos = tracos(t);
  const { lojas, dias } = series;
  // Uma margem de 5 % acima e abaixo, para uma linha direita não colar ao bordo.
  const folga = Math.max((series.max - series.min) * 0.15, 0.05);
  const lo = Math.max(0, series.min - folga), hi = series.max + folga;
  const W = Math.max(0, largura - M.l - M.r), H = ALTURA - M.t - M.b;
  const x = (d) => M.l + (dias > 0 ? d / dias : 0.5) * W;
  const y = (v) => M.t + H - ((v - lo) / (hi - lo)) * H;
  const marcas = [series.max, (series.max + series.min) / 2, series.min].filter((v, i, a) => a.indexOf(v) === i);
  const sufixo = unidade ? `/${unidade}` : '';
  return (
    <View style={{ gap: S.sm }}>
      <View onLayout={(e) => setLargura(e.nativeEvent.layout.width)} accessible
        accessibilityLabel={`Gráfico do preço${sufixo ? ' por unidade' : ''}, ${plural(lojas.length, 'loja', 'lojas')}, de ${diaCurto(series.de)} a ${diaCurto(series.ate)}`}
        style={{ height: ALTURA, borderRadius: raioDaPeca(t), borderWidth: 1, borderColor: t.divider, backgroundColor: t.surface }}>
        {largura > 0 ? (
          <Svg width={largura} height={ALTURA}>
            {marcas.map(v => (
              <React.Fragment key={v}>
                <Line x1={M.l} x2={M.l + W} y1={y(v)} y2={y(v)} stroke={t.divider} strokeWidth={1} />
                <SvgText x={M.l - 6} y={y(v) + 4} textAnchor="end" fontSize={10} fill={t.text3} fontFamily={FONT.ui}>
                  {EUR(v).replace(/\s*€$/, '')}
                </SvgText>
              </React.Fragment>
            ))}
            <SvgText x={M.l} y={ALTURA - 6} fontSize={10} fill={t.text3} fontFamily={FONT.ui}>{diaCurto(series.de)}</SvgText>
            {dias > 0 ? <SvgText x={M.l + W} y={ALTURA - 6} textAnchor="end" fontSize={10} fill={t.text3} fontFamily={FONT.ui}>{diaCurto(series.ate)}</SvgText> : null}
            {lojas.map((sr, i) => {
              const e = estilos[i % estilos.length];
              const ultimo = sr.pontos[sr.pontos.length - 1];
              return (
                <React.Fragment key={sr.loja}>
                  {sr.pontos.length > 1 ? (
                    <Polyline points={sr.pontos.map(p => `${x(p.x)},${y(p.v)}`).join(' ')} fill="none"
                      stroke={e.cor} strokeWidth={2.5} strokeDasharray={e.traco} strokeLinejoin="round" />
                  ) : null}
                  <Circle cx={x(ultimo.x)} cy={y(ultimo.v)} r={3.5} fill={e.cor} />
                </React.Fragment>
              );
            })}
          </Svg>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: S.md, rowGap: S.xs }}>
        {lojas.map((sr, i) => {
          const e = estilos[i % estilos.length];
          return (
            <Text key={sr.loja} style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text2 }}>
              <Text style={{ fontWeight: '700', color: e.cor }}>{e.legenda}</Text>{` ${sr.loja}`}
            </Text>
          );
        })}
        {sufixo ? <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>{`em €${sufixo}`}</Text> : null}
      </View>
    </View>
  );
}
