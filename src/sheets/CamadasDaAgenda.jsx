import React from 'react';
import { View, Text } from 'react-native';
import { useStore } from '../store';
import { S, FONT } from '../theme';
import { Toggle, Linha } from '../ui';
import CampoDeEscolha from '../CampoDeEscolha';
import Sheet from '../Sheet';
import { FERIADOS_MUNICIPAIS, CALENDARIO_ESCOLAR } from '../calendario-da-casa';

/**
 * As camadas da Agenda (21/12/2026, o desenho A de
 * `design/fatura-irs-escola.dc.html`): os feriados nacionais, o feriado do
 * concelho e o calendário escolar, cada um ligado ou desligado por quem olha.
 *
 * É uma preferência de CADA UM (`preferencias.agenda_camadas`), como o
 * esquema de cor: a Rita pode querer o feriado de Lisboa e o Tomás o de
 * Oeiras, onde trabalha.
 */
export default function CamadasDaAgenda({ t, user, onClose }) {
  const { camadasDe, mudarPreferencia } = useStore();
  const c = camadasDe(user);
  const mudar = (campos) => mudarPreferencia(user, { camadas: { ...c, ...campos } });
  const anos = CALENDARIO_ESCOLAR.map(a => a.ano).join(', ');

  const interruptor = (titulo, sub, on, campo) => (
    <Linha t={t}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text1 }}>{titulo}</Text>
          <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 17, color: t.text3 }}>{sub}</Text>
        </View>
        <Toggle t={t} on={on} label={titulo} onPress={() => mudar({ [campo]: !on })} />
      </View>
    </Linha>
  );

  return (
    <Sheet t={t} title="Escola e Feriados" sub="O que aparece na sua Agenda, como dias inteiros" onClose={onClose}>
      <View>
        {interruptor('Feriados nacionais', 'Os treze do Código do Trabalho — a Páscoa e o Corpo de Deus calculam-se', c.nacionais, 'nacionais')}
        {interruptor('Calendário escolar', `Férias e regresso às aulas do ensino público, ano letivo ${anos}`, c.escola, 'escola')}
      </View>
      <CampoDeEscolha t={t} rotulo="Feriado municipal" titulo="Feriado municipal"
        sub="O do concelho onde vive ou trabalha"
        valor={c.municipal || ''}
        opcoes={[{ valor: '', titulo: 'Nenhum' },
          ...FERIADOS_MUNICIPAIS.map(f => ({ valor: f.concelho, titulo: f.concelho, sub: f.nome }))]}
        aoEscolher={(v) => mudar({ municipal: v || '' })} />
      <Text style={{ fontFamily: FONT.ui, fontSize: 12, lineHeight: 18, color: t.text3 }}>
        As datas da escola são as do despacho do calendário escolar e ainda se estão a confirmar no Diário da República.
        A lista de concelhos é curta: quem não encontrar o seu escolhe «Nenhum».
      </Text>
    </Sheet>
  );
}
