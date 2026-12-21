import React, { useState } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { useStore } from '../store';
import { S, R, FONT } from '../theme';
import { Toggle, Linha, Row, Pill, Label, Primary, SectionTitle, Avatar, avatarDe } from '../ui';
import Icon from '../Icon';
import CampoDeEscolha from '../CampoDeEscolha';
import CampoData from '../CampoData';
import Sheet from '../Sheet';
import { FERIADOS_MUNICIPAIS, FERIAS_DO_DESPACHO, formularioDoAno } from '../calendario-da-casa';

/**
 * As camadas da Agenda (21/12/2026, o desenho A de
 * `design/fatura-irs-escola.dc.html`): os feriados nacionais, o feriado do
 * concelho e o calendário escolar, cada um ligado ou desligado por quem olha.
 *
 * É uma preferência de CADA UM (`preferencias.agenda_camadas`), como o
 * esquema de cor: a Rita pode querer o feriado de Lisboa e o Tomás o de
 * Oeiras, onde trabalha.
 *
 * E, desde a mesma noite, os ANOS LETIVOS: o formulário do despacho (desenho A
 * de `design/calendario-escolar-na-app.dc.html`). Um adulto escreve o ano
 * seguinte na própria app, e a Agenda de toda a casa passa a tê-lo — sem
 * publicar uma versão nova. Abre-se DENTRO desta folha, e não numa segunda.
 */
export default function CamadasDaAgenda({ t, user, onClose, abrirAno }) {
  const { camadasDe, mudarPreferencia, anosLetivosDaCasa, guardarAnoLetivo, adultos, criancas, membros, artigo } = useStore();
  const c = camadasDe(user);
  const mudar = (campos) => mudarPreferencia(user, { camadas: { ...c, ...campos } });
  const { lista, falta, seguinte } = anosLetivosDaCasa();
  const adulto = (adultos || []).includes(user);

  // O ano aberto no formulário. `abrirAno` vem do aviso do Início: «falta o
  // 2027/28» abre a folha já nele.
  const vazio = (ano) => ({ ...formularioDoAno({ ano, interrupcoes: [], marcos: [] }), origem: 'novo' });
  const deAno = (ano) => lista.find(a => a.ano === ano) || vazio(ano);
  const [form, setForm] = useState(() => (abrirAno && adulto ? deAno(abrirAno) : null));
  const [erro, setErro] = useState(null);
  const [aGuardar, setAGuardar] = useState(false);

  if (form) {
    const muda = (campos) => { setErro(null); setForm(f => ({ ...f, ...campos })); };
    const guardar = async () => {
      setAGuardar(true);
      const e = await guardarAnoLetivo(form, user);
      setAGuardar(false);
      if (e) setErro(e); else setForm(null);
    };
    return (
      <Sheet t={t} title={`Ano Letivo ${form.ano}`} sub="Escreva as datas do despacho ou da escola" onClose={onClose}
        action={(
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
            <BotaoDeTexto t={t} rotulo="Voltar" etiqueta="Voltar à Escola e Feriados" onPress={() => { setErro(null); setForm(null); }} />
            <View style={{ flex: 1 }}>
              <Primary t={t} comum disabled={aGuardar} label={`Guardar ${form.ano}`} onPress={guardar} />
            </View>
          </View>
        )}>
        <Formulario t={t} form={form} muda={muda} criancas={criancas || []} membros={membros || {}} />
        {erro ? (
          <Text accessibilityRole="alert" style={{ fontFamily: FONT.ui, fontSize: 13, lineHeight: 19, color: t.state.errTexto }}>{erro}</Text>
        ) : null}
      </Sheet>
    );
  }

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

  const estado = (a) => (a.origem === 'casa'
    ? <Pill label="Escrito pela casa" fg={t.state.okTexto} bg={t.surface} border={t.state.ok} />
    : <Pill label="Veio com a app" fg={t.text3} bg={t.subtle} border={t.border} />);
  const subDoAno = (a) => (a.origem === 'casa'
    ? (a.por ? `Escrito ${artigo(a.por) === 'a' ? 'pela' : 'pelo'} ${a.por}` : 'Escrito na app')
    : 'As datas do despacho');
  const seta = adulto ? <Icon name="caretRight" size={18} color={t.text3} /> : null;

  return (
    <Sheet t={t} title="Escola e Feriados" sub="O que aparece na sua Agenda, como dias inteiros" onClose={onClose}
      action={adulto ? (
        <Primary t={t} comum icon="plus" label={`Acrescentar ${seguinte}`} onPress={() => setForm(deAno(seguinte))} />
      ) : null}>
      <View>
        {interruptor('Feriados nacionais', 'Os treze do Código do Trabalho — a Páscoa e o Corpo de Deus calculam-se', c.nacionais, 'nacionais')}
        {interruptor('Calendário escolar', 'Férias e regresso às aulas, dos anos letivos abaixo', c.escola, 'escola')}
      </View>
      <CampoDeEscolha t={t} rotulo="Feriado municipal" titulo="Feriado municipal"
        sub="O do concelho onde vive ou trabalha"
        valor={c.municipal || ''}
        opcoes={[{ valor: '', titulo: 'Nenhum' },
          ...FERIADOS_MUNICIPAIS.map(f => ({ valor: f.concelho, titulo: f.concelho, sub: f.porConfirmar ? `Por confirmar · ${f.nome}` : f.nome }))]}
        aoEscolher={(v) => mudar({ municipal: v || '' })} />

      <View>
        <SectionTitle t={t}>Anos Letivos</SectionTitle>
        {lista.map((a, i) => (
          <Row key={a.ano} t={t} icon="escola" iconColor={t.titulo} title={a.ano} sub={subDoAno(a)}
            right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>{estado(a)}{seta}</View>}
            onPress={adulto ? () => setForm(a) : undefined} last={!falta && i === lista.length - 1} />
        ))}
        {falta ? (
          <Row t={t} icon="escola" iconColor={t.text3} title={falta}
            sub="Ainda sem datas · o despacho sai em junho ou julho"
            right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
              <Pill label="Falta" fg={t.state.warnTexto} bg={t.surface} border={t.state.warn} />{seta}
            </View>}
            onPress={adulto ? () => setForm(vazio(falta)) : undefined} last />
        ) : null}
      </View>

      <Text style={{ fontFamily: FONT.ui, fontSize: 12, lineHeight: 18, color: t.text3 }}>
        {adulto
          ? 'O calendário escolar muda todos os anos. Quando sair o despacho, em junho ou julho, acrescente o ano seguinte aqui: vale para toda a casa.'
          : 'Os anos letivos são escritos pelos adultos da casa.'}
        {' '}Os feriados dos 308 concelhos vêm de fontes públicas e não da câmara: confirme o seu no sítio dela, sobretudo se estiver «por confirmar».
      </Text>
    </Sheet>
  );
}

// ── O formulário do despacho ──────────────────────────────────────────────
//
// Pela ordem do despacho: o início das aulas, as três férias com «de» e «até»,
// o último dia de aulas de CADA criança (o despacho tem três datas, por ciclo;
// à casa só interessam as das suas crianças) e, por fim, os dias sem aulas que
// são da escola — pontes, formações.
//
// ⚠ O «de» e o «até» ficam lado a lado só onde há largura para isso (o
// computador). O calendário do `CampoData` abre por baixo do campo, e a meia
// largura de um telemóvel deixava cada dia com 24 px de alvo.
function Formulario({ t, form, muda, criancas, membros }) {
  const chave = (v) => (v ? `d${v}` : null);
  const iso = (k) => (k ? k.slice(1) : '');
  // ⚠ `naFila`: o `flexBasis: 260` é a LARGURA numa fila e a ALTURA numa
  // coluna. O início das aulas, sozinho na coluna do formulário, ganhava 260 px
  // de altura — um buraco de 200 px por baixo do campo, publicado na 1.30.0.
  const data = (rotulo, campo, placeholder, naFila) => (
    <View style={naFila ? { flexGrow: 1, flexBasis: 260, gap: S.xs } : { gap: S.xs }}>
      {rotulo ? <Label t={t}>{rotulo}</Label> : null}
      <CampoData t={t} valor={chave(form[campo])} placeholder={placeholder}
        onChange={(k) => muda({ [campo]: iso(k) })} />
    </View>
  );
  const par = (titulo, campo) => (
    <View style={{ gap: S.xs }}>
      <Label t={t}>{titulo}</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.sm }}>
        {data(null, `${campo}_de`, 'de dd/mm/aaaa', true)}
        {data(null, `${campo}_ate`, 'até dd/mm/aaaa', true)}
      </View>
    </View>
  );
  const outros = form.outros || [];
  const mudaOutro = (i, campos) => muda({ outros: outros.map((o, j) => (j === i ? { ...o, ...campos } : o)) });

  return (
    <View style={{ gap: S.lg }}>
      {data('Início das aulas', 'inicio', 'dd/mm/aaaa')}
      {FERIAS_DO_DESPACHO.map(f => <React.Fragment key={f.campo}>{par(f.nome, f.campo)}</React.Fragment>)}

      {criancas.length ? (
        <View style={{ gap: S.sm }}>
          <Label t={t}>Último dia de aulas</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.sm }}>
            {criancas.map(nome => (
              <View key={nome} style={{ flexGrow: 1, flexBasis: 260, gap: S.xs }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
                  <Avatar {...avatarDe(nome, membros[nome], t.text3)} size={20} />
                  <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.text2 }}>{nome}</Text>
                </View>
                <CampoData t={t} valor={chave((form.fimAulas || {})[nome])}
                  onChange={(k) => muda({ fimAulas: { ...(form.fimAulas || {}), [nome]: iso(k) } })} />
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <View style={{ gap: S.sm }}>
        <SectionTitle t={t}>Outros Dias sem Aulas</SectionTitle>
        {outros.map((o, i) => (
          <View key={i} style={{ gap: S.xs, paddingBottom: S.sm, borderBottomWidth: 1, borderBottomColor: t.divider }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
              <TextInput value={o.nome} onChangeText={(v) => mudaOutro(i, { nome: v })}
                placeholder="Ponte, formação…" placeholderTextColor={t.text3}
                accessibilityLabel="Nome do dia sem aulas"
                style={{ flex: 1, minWidth: 0, minHeight: 44, borderWidth: 1, borderColor: t.border, borderRadius: R.row,
                  backgroundColor: t.surface, paddingHorizontal: S.md, fontFamily: FONT.body, fontSize: 16, color: t.text1 }} />
              <Pressable onPress={() => muda({ outros: outros.filter((_, j) => j !== i) })}
                accessibilityRole="button" accessibilityLabel={`Tirar ${o.nome || 'este dia'}`}
                style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
                <Icon name="trash" size={20} color={t.text3} />
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.sm }}>
              <View style={{ flexGrow: 1, flexBasis: 260 }}>
                <CampoData t={t} valor={chave(o.de)} placeholder="de dd/mm/aaaa" onChange={(k) => mudaOutro(i, { de: iso(k) })} />
              </View>
              <View style={{ flexGrow: 1, flexBasis: 260 }}>
                <CampoData t={t} valor={chave(o.ate)} placeholder="até, se for mais de um dia" onChange={(k) => mudaOutro(i, { ate: iso(k) })} />
              </View>
            </View>
          </View>
        ))}
        <Pressable onPress={() => muda({ outros: [...outros, { nome: '', de: '', ate: '' }] })}
          accessibilityRole="button" accessibilityLabel="Acrescentar outro dia sem aulas"
          style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: S.sm,
            borderWidth: 1, borderColor: t.actBrd, backgroundColor: t.actBg, borderRadius: R.row, opacity: pressed ? 0.7 : 1 })}>
          <Icon name="plus" size={18} color={t.titulo} />
          <Text style={{ fontFamily: FONT.ui, fontSize: 14, fontWeight: '600', color: t.actFg }}>Outro dia sem aulas</Text>
        </Pressable>
        <Text style={{ fontFamily: FONT.ui, fontSize: 12, lineHeight: 18, color: t.text3 }}>
          O despacho sai em junho ou julho no Diário da República, e a escola costuma enviá-lo aos pais. As pontes e as formações são da escola.
        </Text>
      </View>
    </View>
  );
}

const BotaoDeTexto = ({ t, rotulo, etiqueta, onPress }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={etiqueta || rotulo}
    style={({ pressed }) => ({ minWidth: 76, minHeight: 44, alignItems: 'center', justifyContent: 'center',
      paddingHorizontal: S.sm, opacity: pressed ? 0.6 : 1 })}>
    <Text style={{ fontFamily: FONT.ui, fontSize: 14, fontWeight: '600', color: t.actFg }}>{rotulo}</Text>
  </Pressable>
);
