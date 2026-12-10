// O ritmo do gasto — o gráfico do Painel do desktop (10/12/2026, 1.21.0).
//
// Uma série e um eixo: o gasto ACUMULADO do mês, dia a dia, contra a linha do
// ritmo — o que se teria gasto até cada dia se o orçamento se gastasse por
// igual até ao fim do mês. A linha do ritmo é referência, não série: tracejada
// e no cinzento do texto terciário. Desenho D de
// `design/dashboard-cinco-desenhos.dc.html`.
//
// ⚠ Só se desenha com as despesas DATADAS do extracto do mês (as linhas do
// servidor). Sem servidor, a app sabe quanto se gastou em cada envelope mas
// não em que dia — e um gráfico feito com dias inventados seria mentir com
// boa cara. Quem chama mostra uma frase em vez dele.
//
// O rato sobre um dia mostra esse dia na linha de cima (o gasto e o ritmo);
// sem rato, ela diz o de hoje. A tabela, para quem não lê gráficos, abre-se
// com «Ver em tabela».
import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import Svg, { Line, Polyline, Circle, Text as SvgText } from 'react-native-svg';
import { FONT, S } from '../theme';
import { EUR } from '../format';

const ALTURA = 220;
const M = { l: 64, r: 16, t: 16, b: 28 };
const PASSOS = [50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 25000, 50000];

// A grelha: um passo «redondo» que dê no máximo cinco linhas.
const passoPara = (max) => PASSOS.find(p => max / p <= 4) || PASSOS[PASSOS.length - 1];

export default function GraficoDoRitmo({ t, serie, dias, orcamento, mes }) {
  const [largura, setLargura] = useState(0);
  const [emFoco, setEmFoco] = useState(null);
  const [tabela, setTabela] = useState(false);
  const hoje = serie.length;
  const gasto = hoje ? serie[hoje - 1] : 0;
  const max = Math.max(orcamento, gasto, 1);
  const passo = passoPara(max);
  const topo = Math.ceil(max / passo) * passo;
  const W = Math.max(0, largura - M.l - M.r), H = ALTURA - M.t - M.b;
  const x = (d) => M.l + (dias > 1 ? (d - 1) / (dias - 1) : 0) * W;
  const y = (v) => M.t + H - (v / topo) * H;
  const ritmo = (d) => orcamento * d / dias;
  const mm = String(mes + 1).padStart(2, '0');
  const rotuloDia = (d) => `${String(d).padStart(2, '0')}/${mm}`;
  const marcas = [];
  for (let v = 0; v <= topo; v += passo) marcas.push(v);
  const diasDoEixo = [1, 8, 15, 22, 29].filter(d => d <= dias);

  const d = emFoco || hoje;
  const leitura = emFoco && emFoco > hoje
    ? `${rotuloDia(emFoco)} · ainda não chegou · o ritmo dá ${EUR(ritmo(emFoco))}`
    : `${emFoco ? rotuloDia(d) : `Hoje, ${rotuloDia(d)}`} · gasto ${EUR(serie[d - 1] || 0)} · o ritmo dá ${EUR(ritmo(d))}`;

  return (
    <View style={{ gap: S.sm }}>
      <Text style={{ fontFamily: FONT.ui, fontSize: 13, color: t.text2 }}>{leitura}</Text>
      <View onLayout={(e) => setLargura(e.nativeEvent.layout.width)} style={{ height: ALTURA }}>
        {largura > 0 ? (
          <Svg width={largura} height={ALTURA}>
            {marcas.map(v => (
              <React.Fragment key={v}>
                <Line x1={M.l} x2={M.l + W} y1={y(v)} y2={y(v)} stroke={t.divider} strokeWidth={1} />
                <SvgText x={M.l - 8} y={y(v) + 4} textAnchor="end" fontSize={11} fill={t.text3} fontFamily={FONT.ui}>
                  {EUR(v).replace(',00', '')}
                </SvgText>
              </React.Fragment>
            ))}
            {diasDoEixo.map(dd => (
              <SvgText key={dd} x={x(dd)} y={ALTURA - 8} textAnchor="middle" fontSize={11} fill={t.text3} fontFamily={FONT.ui}>
                {rotuloDia(dd)}
              </SvgText>
            ))}
            {/* O orçamento: uma régua no topo da linha do ritmo. */}
            <Line x1={M.l} x2={M.l + W} y1={y(orcamento)} y2={y(orcamento)} stroke={t.text3} strokeWidth={1} />
            <SvgText x={M.l + W} y={y(orcamento) - 6} textAnchor="end" fontSize={11} fill={t.text2} fontFamily={FONT.ui}>
              {`orçamento ${EUR(orcamento)}`}
            </SvgText>
            <Line x1={x(1)} y1={y(ritmo(1))} x2={x(dias)} y2={y(orcamento)} stroke={t.text3} strokeWidth={2} strokeDasharray="5 4" />
            {emFoco ? <Line x1={x(emFoco)} x2={x(emFoco)} y1={M.t} y2={M.t + H} stroke={t.text1} strokeWidth={1} opacity={0.3} /> : null}
            {hoje > 1 ? (
              <Polyline points={serie.map((v, i) => `${x(i + 1)},${y(v)}`).join(' ')}
                fill="none" stroke={t.titulo} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            ) : null}
            {hoje ? (
              <>
                <Circle cx={x(hoje)} cy={y(gasto)} r={4} fill={t.titulo} stroke={t.page} strokeWidth={2} />
                <SvgText x={x(hoje) + 8} y={y(gasto) - 8} fontSize={12} fontWeight="600" fill={t.text1} fontFamily={FONT.ui}>
                  {EUR(gasto)}
                </SvgText>
              </>
            ) : null}
          </Svg>
        ) : null}
        {/* As zonas do rato: uma coluna por dia, por cima do desenho. */}
        <View style={{ position: 'absolute', left: M.l, width: W, top: M.t, height: H, flexDirection: 'row' }}>
          {Array.from({ length: dias }, (_, i) => (
            <Pressable key={i} accessible={false} focusable={false}
              onHoverIn={() => setEmFoco(i + 1)} onHoverOut={() => setEmFoco(null)}
              style={{ flex: 1 }} />
          ))}
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.lg, flexWrap: 'wrap' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
          <View style={{ width: 16, height: 2, backgroundColor: t.titulo }} />
          <Text style={{ fontFamily: FONT.ui, fontSize: 12.5, color: t.text2 }}>Gasto acumulado</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
          <View style={{ width: 16, borderTopWidth: 2, borderStyle: 'dashed', borderColor: t.text3 }} />
          <Text style={{ fontFamily: FONT.ui, fontSize: 12.5, color: t.text2 }}>Ritmo do orçamento (o que se gastaria por igual até ao fim do mês)</Text>
        </View>
        <Pressable onPress={() => setTabela(v => !v)} accessibilityRole="button"
          accessibilityLabel={tabela ? 'Esconder a tabela' : 'Ver em tabela'}
          style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
          <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.actFg }}>{tabela ? 'Esconder a tabela' : 'Ver em tabela'}</Text>
        </Pressable>
      </View>
      {tabela ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: S.xl, rowGap: S.xs }}>
          {serie.map((v, i) => (
            <Text key={i} style={{ width: 168, fontFamily: FONT.ui, fontSize: 13, color: t.text2 }}>
              {rotuloDia(i + 1)} · {EUR(v)}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}
