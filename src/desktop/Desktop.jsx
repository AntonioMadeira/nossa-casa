import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView, TextInput } from 'react-native';
import { useStore, podeVerEvento } from '../store';
import { FONT, R, corDoMembro, onChrome } from '../theme';
import { EUR, plural, evTime, dayLabel, TODAY, TODAY_KEY, semanaDeHoje, mesComAno, mesSeguinte,
         dkey, WD_SHORT, warrantyDaysLeft, agoraNaApp } from '../format';
import Icon from '../Icon';
import { Avatar, avatarDe } from '../ui';
import { podeGastarHoje, RAIO, RAIO_LINHA } from '../visual-novo';
import { precisaDeSi } from '../screens/Inicio';
import Migalhas, { CaminhoDaPagina } from './Migalhas';
import DinheiroMobile from '../screens/Dinheiro';
import TarefasMobile, { URG } from '../screens/Tarefas';
import ComprasMobile from '../screens/Compras';
import AgendaMobile from '../screens/Agenda';

// ── A versão desktop (08/12/2026) ────────────────────────────────────────────
//
// `NossaCasa-web-spec.md` e `NossaCasa-web-referencia-design.zip`: um menu
// lateral fixo de 248, o conteúdo até 1120 ao centro, e os cinco ecrãs
// redesenhados para um ecrã largo. Só a partir de 1200 px no navegador — abaixo
// disso nada daqui se desenha (`useIsDesktop`).
//
// ⚠ Os DADOS e as AÇÕES são os do telemóvel. Os números vêm da mesma loja; e
// cada ação abre a MESMA folha que lá se abre: o ecrã do telemóvel é montado
// com `soFolhas` (só as folhas, sem o conteúdo) e um `pedido` diz qual abrir.
// Nada aqui escreve na loja por um caminho que o telemóvel não use.
//
// ⚠ As CORES são as do tema de quem entrou, e não o roxo fixo da especificação:
// cada membro escolhe o seu esquema, e o aspeto escuro tem de continuar a ler-se.
// No esquema Violeta isto é, à letra, o desenho.
//
// ⚠ INVARIANTE #1: aqui não há rodapé — o menu lateral é a navegação, por
// decisão do dono da casa (a especificação). Continua a haver em tudo o que
// tenha menos de 1200 px.

const GAP = 20;
// Os cantos do desenho, lidos do que já existe: 24 e 16 são os do visual novo,
// e o do chip é o do cartão da app. Nenhum valor novo. ⚠ Os BOTÕES ficam a 16 e
// não em pílula, como a especificação desenha: um retângulo tocável não leva
// pílula nesta casa (`o-canto-de-tudo-o-que-se-toca`), e essa regra não abre exceção.
const R_CARD = RAIO, R_INNER = RAIO_LINHA, R_CHIP = R.card;

// ── Componentes base ─────────────────────────────────────────────────────────
const Cartao = ({ t, style, children }) => (
  <View style={[{ backgroundColor: t.surface, borderWidth: 1, borderColor: t.border, borderRadius: R_CARD,
    paddingVertical: 20, paddingHorizontal: 22 }, style]}>{children}</View>
);
const Chip = ({ t, icone, sucesso }) => (
  <View style={{ width: 36, height: 36, borderRadius: R_CHIP, alignItems: 'center', justifyContent: 'center',
    backgroundColor: sucesso ? t.state.okBg : t.actBg }}>
    <Icon name={icone} size={18} color={sucesso ? t.state.okTexto : t.titulo} />
  </View>
);
const Pastilha = ({ t, children }) => (
  <View style={{ backgroundColor: t.page, borderRadius: R.pill, paddingVertical: 4, paddingHorizontal: 10 }}>
    <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.text3 }}>{children}</Text>
  </View>
);
const Vazio = ({ t, titulo, texto }) => (
  <View style={{ flex: 1, minHeight: 96, backgroundColor: t.page, borderRadius: R_INNER, padding: 16,
    alignItems: 'center', justifyContent: 'center', gap: 6 }}>
    <Text style={{ fontFamily: FONT.display, fontSize: 15, fontWeight: '500', color: t.text1, textAlign: 'center' }}>{titulo}</Text>
    {texto ? <Text style={{ fontFamily: FONT.body, fontSize: 13, lineHeight: 19, color: t.text3, textAlign: 'center', maxWidth: 260 }}>{texto}</Text> : null}
  </View>
);
// O botão principal do cabeçalho — o acento CHEIO, a pedido da especificação
// (no máximo um por ecrã, o último à direita). Ver `o-acento-e-reservado`.
const BotaoPrincipal = ({ t, label, icone = 'plus', onPress }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
    style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 18, borderRadius: R_INNER, backgroundColor: t.accent,
      flexDirection: 'row', alignItems: 'center', gap: 8, opacity: pressed ? 0.88 : 1 })}>
    {icone ? <Icon name={icone} size={18} color="#FFFFFF" /> : null}
    <Text style={{ fontFamily: FONT.display, fontSize: 15, fontWeight: '500', color: '#FFFFFF' }}>{label}</Text>
  </Pressable>
);
const BotaoFantasma = ({ t, label, icone = 'plus', onPress }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
    style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 14, borderRadius: R_INNER, backgroundColor: t.surface,
      borderWidth: 1, borderColor: t.border, flexDirection: 'row', alignItems: 'center', gap: 8, opacity: pressed ? 0.7 : 1 })}>
    {icone ? <Icon name={icone} size={16} color={t.text1} /> : null}
    <Text style={{ fontFamily: FONT.display, fontSize: 14, fontWeight: '500', color: t.text1 }}>{label}</Text>
  </Pressable>
);
const Mais = ({ t, label, onPress }) => (
  <Pressable onPress={onPress} accessibilityRole="link" accessibilityLabel={label}
    style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
    <Text style={{ fontFamily: FONT.display, fontSize: 14, fontWeight: '500', color: t.actFg }}>{label} →</Text>
  </Pressable>
);
// Um painel: cabeçalho (chip, título, contagem) → corpo → rodapé (ação, ligação).
const Painel = ({ t, icone, sucesso, titulo, contagem, children, acao, mais, minHeight = 240, style }) => (
  <Cartao t={t} style={[{ minHeight, gap: 16 }, style]}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Chip t={t} icone={icone} sucesso={sucesso} />
      <Text style={{ flex: 1, fontFamily: FONT.display, fontSize: 17, fontWeight: '500', color: t.text1 }}>{titulo}</Text>
      {contagem !== undefined && contagem !== null ? <Pastilha t={t}>{contagem}</Pastilha> : null}
    </View>
    <View style={{ flex: 1 }}>{children}</View>
    {acao || mais ? (
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44, gap: 8, flexWrap: 'wrap' }}>
        {/* `flexShrink` e `minWidth: 0`: sem eles a fila das ações não encolhe, e
            dois botões largos («Fechar Novembro», «Abrir Dezembro») saíam pela
            borda do cartão em vez de passarem para a linha de baixo. */}
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', flexShrink: 1, minWidth: 0 }}>{acao}</View>
        {mais || <View />}
      </View>
    ) : null}
  </Cartao>
);
// Uma barra de progresso: o troço cheio e o resto, em proporção — sem largura
// em percentagem.
const Barra = ({ cheio, fundo, fracao, altura }) => {
  const f = Math.max(0, Math.min(1, fracao || 0));
  return (
    <View style={{ height: altura, borderRadius: R.sm, backgroundColor: fundo, overflow: 'hidden', flexDirection: 'row' }}>
      <View style={{ flex: f, backgroundColor: cheio }} />
      <View style={{ flex: 1 - f }} />
    </View>
  );
};
// O branco a 25 % por cima do acento — o fundo da barra do cartão de destaque.
const comAlfaBranco = () => 'rgba(255,255,255,0.25)';
const Heroi = ({ t, rotulo, valor, sub, dRotulo, dValor, fracao, nota }) => (
  <View style={{ flexGrow: 2, flexBasis: 520, backgroundColor: t.accent, borderRadius: R_CARD,
    paddingVertical: 28, paddingHorizontal: 32, flexDirection: 'row', flexWrap: 'wrap', gap: 32 }}>
    <View style={{ gap: 6, justifyContent: 'center' }}>
      <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: onChrome(t.accent) }}>{rotulo}</Text>
      <Text style={{ fontFamily: FONT.display, fontSize: 48, lineHeight: 53, fontWeight: '500', color: '#FFFFFF' }}>{valor}</Text>
      <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: onChrome(t.accent) }}>{sub}</Text>
    </View>
    <View style={{ flexGrow: 1, flexBasis: 260, maxWidth: 360, justifyContent: 'flex-end', gap: 10, marginLeft: 'auto' }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
        <Text style={{ fontFamily: FONT.body, fontSize: 14, color: onChrome(t.accent) }}>{dRotulo}</Text>
        <Text style={{ fontFamily: FONT.display, fontSize: 14, fontWeight: '500', color: '#FFFFFF' }}>{dValor}</Text>
      </View>
      <Barra cheio="#FFFFFF" fundo={comAlfaBranco(t)} fracao={fracao} altura={8} />
      <Text style={{ fontFamily: FONT.body, fontSize: 13, color: onChrome(t.accent) }}>{nota}</Text>
    </View>
  </View>
);
const Lateral = ({ t, icone, sucesso, titulo, valor, texto, mais, style }) => (
  <Cartao t={t} style={[{ flexGrow: 1, flexBasis: 260, justifyContent: 'space-between', gap: 14 }, style]}>
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <Chip t={t} icone={icone} sucesso={sucesso} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={{ fontFamily: FONT.display, fontSize: 17, fontWeight: '500', color: t.text1 }}>{titulo}</Text>
        {valor ? <Text style={{ fontFamily: FONT.display, fontSize: 28, fontWeight: '500', color: t.text1 }}>{valor}</Text> : null}
        {texto ? <Text style={{ fontFamily: FONT.body, fontSize: 14, lineHeight: 20, color: t.text2 }}>{texto}</Text> : null}
      </View>
    </View>
    {mais}
  </Cartao>
);
const Linha2 = ({ children }) => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GAP, alignItems: 'stretch' }}>{children}</View>
);
// N colunas iguais: os filhos em linhas de N, cada um com `flex: 1`, e as casas
// que faltam na última linha preenchidas com vazio — para as colunas alinharem
// e os cartões da mesma linha terem a mesma altura.
const Grelha = ({ children, colunas = 3 }) => {
  const itens = React.Children.toArray(children).filter(Boolean);
  const linhas = [];
  for (let i = 0; i < itens.length; i += colunas) linhas.push(itens.slice(i, i + colunas));
  return (
    <View style={{ gap: GAP }}>
      {linhas.map((l, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: GAP, alignItems: 'stretch' }}>
          {/* ⚠ A casa estica até à altura da linha, mas o cartão lá dentro não
              (09/12/2026: «os cartões de baixo não estão alinhados»): ficava
              com a altura do seu conteúdo. O `flexGrow` leva-o até ao fundo da
              casa, e o rodapé do Painel desce com ele. */}
          {l.map((c, k) => <View key={k} style={{ flex: 1, minWidth: 0 }}>
            {React.isValidElement(c) ? React.cloneElement(c, { style: [c.props.style, { flexGrow: 1 }] }) : c}
          </View>)}
          {Array.from({ length: colunas - l.length }, (_, k) => <View key={`v${k}`} style={{ flex: 1 }} />)}
        </View>
      ))}
    </View>
  );
};
const TituloSec = ({ t, children, mais }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 }}>
    <Text style={{ fontFamily: FONT.display, fontSize: 18, fontWeight: '500', color: t.text1 }}>{children}</Text>
    {mais}
  </View>
);
const Cabecalho = ({ t, sobre, titulo, children }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
    <View style={{ gap: 4 }}>
      <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.actFg }}>{sobre}</Text>
      <Text style={{ fontFamily: FONT.display, fontSize: 32, fontWeight: '500', color: t.text1 }}>{titulo}</Text>
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>{children}</View>
  </View>
);
// Uma linha de lista num painel: 52 de altura, régua por cima.
const LinhaLista = ({ t, children, onPress, label }) => (
  <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={label}
    style={({ pressed }) => ({ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12,
      borderTopWidth: 1, borderTopColor: t.border, opacity: pressed ? 0.6 : 1 })}>{children}</Pressable>
);
const Marca = ({ t, feita, onPress, label }) => (
  <Pressable onPress={onPress} accessibilityRole="checkbox" accessibilityState={{ checked: feita }} aria-checked={feita} accessibilityLabel={label}
    style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: -12 }}>
    <View style={{ width: 20, height: 20, borderRadius: R.sm, borderWidth: 2, borderColor: feita ? t.accent : t.text3,
      backgroundColor: feita ? t.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
      {feita ? <Icon name="check" size={14} color="#FFFFFF" /> : null}
    </View>
  </Pressable>
);
const pedidoDe = (folha, extra = {}) => ({ folha, n: Date.now(), ...extra });

// ── O menu lateral ───────────────────────────────────────────────────────────
const NAV = [
  { key: 'inicio', label: 'Início', icone: 'home' },
  { key: 'dinheiro', label: 'Dinheiro', icone: 'wallet' },
  { key: 'tarefas', label: 'Tarefas', icone: 'checkSquare' },
  { key: 'compras', label: 'Compras', icone: 'fileDone' },
  { key: 'agenda', label: 'Agenda', icone: 'calendar' },
];
const rotuloDoSeparador = (k) => (NAV.find(n => n.key === k) || NAV[0]).label;

function MenuLateral({ t, tab, vista, irPara, nomeDaCasa, membros, user, onPerfil }) {
  const [sobre, setSobre] = useState(null);
  return (
    <View style={{ width: 248, height: '100vh', backgroundColor: t.surface, borderRightWidth: 1, borderRightColor: t.border,
      paddingVertical: 28, paddingHorizontal: 16, gap: 28 }}>
      <View style={{ gap: 2, paddingHorizontal: 14 }}>
        <Text style={{ fontFamily: FONT.display, fontSize: 24, fontWeight: '500', color: t.text1 }}>Nossa Casa</Text>
        <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.text3 }}>Família {nomeDaCasa}</Text>
      </View>
      <View style={{ gap: 4 }}>
        {NAV.map(n => {
          // Com uma vista aberta, marca o separador de onde se veio — o primeiro
          // passo das migalhas (opção B, 09/12/2026).
          const on = tab === n.key;
          return (
            <Pressable key={n.key} onPress={() => irPara(n.key)} onHoverIn={() => setSobre(n.key)} onHoverOut={() => setSobre(null)}
              accessibilityRole="tab" accessibilityLabel={n.label} accessibilityState={{ selected: on }} aria-selected={on}
              style={{ height: 44, paddingHorizontal: 14, borderRadius: R_INNER, flexDirection: 'row', alignItems: 'center', gap: 12,
                backgroundColor: on ? t.actBg : sobre === n.key ? t.page : 'transparent' }}>
              <Icon name={n.icone} size={20} color={on ? t.actFg : t.text2} />
              <Text style={{ fontFamily: FONT.display, fontSize: 15, fontWeight: on ? '500' : '400', color: on ? t.actFg : t.text2 }}>{n.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={{ borderTopWidth: 1, borderTopColor: t.border, paddingTop: 16, gap: 10, paddingHorizontal: 14 }}>
        <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.text3 }}>Casa partilhada</Text>
        {Object.keys(membros).map(n => (
          <View key={n} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Avatar {...avatarDe(n, membros[n], t.text3)} size={28} />
            <Text style={{ fontFamily: FONT.body, fontSize: 14, color: t.text2 }}>{n}</Text>
          </View>
        ))}
      </View>
      <View style={{ flex: 1 }} />
      {/* O Perfil e os ajustes — no telemóvel é o avatar do cabeçalho. */}
      <Pressable onPress={onPerfil} accessibilityRole="button" accessibilityLabel="Perfil e ajustes"
        style={({ pressed }) => ({ minHeight: 52, borderRadius: R_INNER, paddingHorizontal: 14, flexDirection: 'row',
          alignItems: 'center', gap: 12, backgroundColor: pressed ? t.page : 'transparent' })}>
        <Avatar {...avatarDe(user, membros[user], t.text3)} size={32} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: FONT.display, fontSize: 14, fontWeight: '500', color: t.text1 }}>{user}</Text>
          <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>Perfil e ajustes</Text>
        </View>
        <Icon name="sliders" size={18} color={t.text3} />
      </Pressable>
    </View>
  );
}

// ── Início ───────────────────────────────────────────────────────────────────
function InicioDesktop({ t, user, go, onAbrir, onEquip, onFicha, onSaude, onPerfil, agendaPorLigar, onLigarAgenda,
                         pesquisa, setPesquisa }) {
  const st = useStore();
  const { s, remaining, budget, spent, acerto, acertado, artigo, oNome, aoNome, allEvents, allTasks, membros } = st;
  const [pedidoT, setPedidoT] = useState(null);
  const [pedidoA, setPedidoA] = useState(null);
  const hora = agoraNaApp().getHours();
  const saudacao = hora < 13 ? 'Bom dia' : hora < 20 ? 'Boa tarde' : 'Boa noite';
  const gastar = podeGastarHoje(remaining, TODAY);
  const needs = precisaDeSi(st, t, { user, go, onEquip, onFicha, onSaude, agendaPorLigar, onLigarAgenda });
  const hoje = allEvents().filter(e => e.day === TODAY_KEY && podeVerEvento(e, user, membros))
    .sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const tarefas = allTasks().filter(x => x.today && !st.estadoDaTarefa(x).arquivada);
  const porFazer = tarefas.filter(x => !s.done[x.id] && !st.estadoDaTarefa(x).concluida);
  const contas = acertado
    ? (acerto ? `As contas entre ${artigo(acerto.credor)} ${acerto.credor} e ${artigo(acerto.devedor)} ${acerto.devedor} estão acertadas.`
      : 'Não há contas a acertar nesta casa.')
    : `${oNome(acerto.devedor)} deve ${aoNome(acerto.credor)} ${EUR(acerto.valor)} de despesas partilhadas.`;
  return (
    <>
      <Cabecalho t={t} sobre={dayLabel(TODAY_KEY).replace('Hoje · ', '')} titulo={`${saudacao}, ${user}`}>
        <View style={{ width: 260, minHeight: 44, borderRadius: R_INNER, borderWidth: 1, borderColor: t.border, backgroundColor: t.surface,
          flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14 }}>
          <Icon name="search" size={18} color={t.text3} />
          <TextInput value={pesquisa || ''} onChangeText={setPesquisa} accessibilityLabel="Procurar na casa"
            placeholder="Pesquisar tarefas, despesas, eventos" placeholderTextColor={t.text3}
            style={{ flex: 1, minWidth: 0, minHeight: 44, fontFamily: FONT.body, fontSize: 14, color: t.text1, outlineStyle: 'none' }} />
        </View>
        <Pressable onPress={onPerfil} accessibilityRole="button" accessibilityLabel="Perfil e ajustes"
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Avatar {...avatarDe(user, membros[user], t.text3)} size={44} />
        </Pressable>
      </Cabecalho>
      <Linha2>
        <Heroi t={t} rotulo="Pode gastar hoje" valor={EUR(gastar.valor)}
          sub={`para chegar ao fim do mês · ${plural(gastar.dias, 'dia', 'dias')}`}
          dRotulo={`Orçamento de ${s.monthName}`} dValor={`${EUR(spent)} de ${EUR(budget)}`}
          fracao={budget > 0 ? spent / budget : 0} nota={`${EUR(spent)} usados até agora.`} />
        <Lateral t={t} icone="checkCircle" sucesso titulo="Contas entre Nós" texto={contas}
          mais={<Mais t={t} label="Ver dinheiro" onPress={() => go('dinheiro')} />} />
      </Linha2>
      <Grelha>
        <Painel t={t} icone="checkCircle" titulo="Precisa de Si" contagem={needs.length || null} minHeight={280}
          acao={<BotaoFantasma t={t} label="Nova tarefa" onPress={() => setPedidoT(pedidoDe('nova'))} />}
          mais={<Mais t={t} label="Ver tarefas" onPress={() => go('tarefas')} />}>
          {needs.length ? needs.slice(0, 5).map((n, i) => (
            <LinhaLista key={i} t={t} onPress={n.go} label={n.title}>
              <Icon name={n.icon} size={18} color={n.color} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ fontFamily: FONT.body, fontSize: 14, color: t.text1 }}>{n.title}</Text>
                {n.sub ? <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>{n.sub}</Text> : null}
              </View>
            </LinhaLista>
          )) : <Vazio t={t} titulo="Nada à sua espera." texto="As tarefas de hoje, os prazos e as contas estão em dia." />}
        </Painel>
        <Painel t={t} icone="calendar" titulo="Agenda de Hoje" contagem={plural(hoje.length, 'evento', 'eventos')} minHeight={280}
          acao={<BotaoFantasma t={t} label="Agendar evento" onPress={() => setPedidoA(pedidoDe('novo', { dia: TODAY_KEY }))} />}
          mais={<Mais t={t} label="Ver agenda" onPress={() => go('agenda')} />}>
          {hoje.length ? hoje.slice(0, 5).map(e => (
            <LinhaLista key={e.id} t={t} onPress={() => onAbrir('agenda', e.id)} label={`Abrir ${e.title}`}>
              <Text style={{ width: 44, fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.text3 }}>{evTime(e.time)}</Text>
              <Text numberOfLines={1} style={{ flex: 1, minWidth: 0, fontFamily: FONT.body, fontSize: 14, color: t.text1 }}>{e.title}</Text>
              <Text numberOfLines={1} style={{ maxWidth: 110, fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>{e.owner || e.who}</Text>
            </LinhaLista>
          )) : <Vazio t={t} titulo="Nada agendado para hoje." />}
        </Painel>
        <Painel t={t} icone="checkSquare" titulo="Tarefas de Hoje" contagem={`${porFazer.length} por fazer`} minHeight={280}
          acao={<BotaoFantasma t={t} label="Nova tarefa" onPress={() => setPedidoT(pedidoDe('nova'))} />}
          mais={<Mais t={t} label="Ver tarefas" onPress={() => go('tarefas')} />}>
          {tarefas.length ? tarefas.slice(0, 5).map(x => (
            <LinhaLista key={x.id} t={t} onPress={() => onAbrir('tarefas', x.id)} label={`Abrir ${x.title}`}>
              <Text numberOfLines={1} style={{ flex: 1, fontFamily: FONT.body, fontSize: 14,
                color: porFazer.includes(x) ? t.text1 : t.text3 }}>{x.title}</Text>
              <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>{x.who}</Text>
            </LinhaLista>
          )) : <Vazio t={t} titulo="Nada para hoje." />}
        </Painel>
      </Grelha>
      <TarefasMobile t={t} user={user} soFolhas pedido={pedidoT} />
      <AgendaMobile t={t} user={user} soFolhas pedido={pedidoA} />
    </>
  );
}

// ── Dinheiro ─────────────────────────────────────────────────────────────────
function DinheiroDesktop({ t, user, onEquip }) {
  const st = useStore();
  const { s, envelopes, budget, spent, remaining, acerto, acertado, oNome, aoNome, metas, contasDoMes,
          extractoDoMesAberto, allEquip, isAdmin } = st;
  const [pedido, setPedido] = useState(null);
  const pedir = (folha, extra) => setPedido(pedidoDe(folha, extra));
  const rendimento = s.rendimento || 0;
  const semEnvelope = Math.max(0, rendimento - budget);
  const mes = s.monthName;
  const extracto = extractoDoMesAberto();
  const nMov = extracto ? extracto.movimentos.length : 0;
  const contas = contasDoMes();
  const equip = allEquip();
  const aExpirar = equip.filter(e => { const d = warrantyDaysLeft(e); return d > 0 && d <= 90; }).length;
  const fora = equip.filter(e => warrantyDaysLeft(e) <= 0).length;
  const admin = isAdmin(user);
  const totalMetas = metas.reduce((a, g) => a + (Number(g.at) || 0), 0);
  return (
    <>
      <Cabecalho t={t} sobre={`Conta conjunta · ${mesComAno(mes)}`} titulo="Dinheiro">
        <BotaoPrincipal t={t} label="Registar despesa" onPress={() => pedir('despesa')} />
      </Cabecalho>
      <Linha2>
        <Heroi t={t} rotulo={`Disponível em ${mes}`} valor={EUR(remaining)} sub={`${EUR(spent)} gastos de ${EUR(budget)}`}
          dRotulo="Atribuído aos envelopes" dValor={`${EUR(budget)} de ${EUR(rendimento)}`}
          fracao={rendimento > 0 ? budget / rendimento : 0} nota={`Sobram ${EUR(semEnvelope)} sem envelope.`} />
        <Lateral t={t} icone="wallet" titulo="Por atribuir" valor={EUR(semEnvelope)}
          texto="Dinheiro da conta que ainda não está em nenhum envelope."
          mais={<Mais t={t} label="Mover entre envelopes" onPress={() => pedir('mover')} />} />
      </Linha2>
      <TituloSec t={t} mais={<Mais t={t} label="Mover dinheiro entre envelopes" onPress={() => pedir('mover')} />}>Envelopes</TituloSec>
      <Grelha colunas={4}>
        {envelopes.map(e => (
          <Cartao key={e.name} t={t} style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Chip t={t} icone="wallet" />
              <Text numberOfLines={1} style={{ flex: 1, fontFamily: FONT.display, fontSize: 15, fontWeight: '500', color: t.text1 }}>{e.name}</Text>
            </View>
            <Text style={{ fontFamily: FONT.display, fontSize: 28, fontWeight: '500',
              color: e.limit > 0 && e.used / e.limit >= 0.94 ? t.state.errTexto : t.text1 }}>{EUR(Math.max(0, e.limit - e.used))}</Text>
            <Barra cheio={t.accent} fundo={t.actBg} fracao={e.limit > 0 ? e.used / e.limit : 0} altura={6} />
            <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.text3 }}>restam de {EUR(e.limit)}</Text>
          </Cartao>
        ))}
      </Grelha>
      <TituloSec t={t}>Este mês</TituloSec>
      <Grelha>
        <Painel t={t} icone="fileText" titulo={`Extracto de ${mes}`} contagem={plural(nMov, 'movimento', 'movimentos')}
          acao={<BotaoFantasma t={t} label="Registar despesa" onPress={() => pedir('despesa')} />}
          mais={<Mais t={t} label="Ver extracto" onPress={() => pedir('extracto')} />}>
          {nMov ? <Vazio t={t} titulo={plural(nMov, 'movimento este mês', 'movimentos este mês')} texto="O extracto abre com todos, e exporta em PDF." />
            : <Vazio t={t} titulo="Sem movimentos registados neste mês." />}
        </Painel>
        <Painel t={t} icone="wallet" titulo="Contas Fixas" contagem={contas.length || null}
          acao={<BotaoFantasma t={t} label="Acrescentar conta fixa" onPress={() => pedir('novaConta')} />}>
          {contas.length ? contas.slice(0, 4).map(c => (
            <LinhaLista key={c.id} t={t}>
              <Text numberOfLines={1} style={{ flex: 1, fontFamily: FONT.body, fontSize: 14, color: t.text1 }}>{c.nome}</Text>
              <Text style={{ fontFamily: FONT.display, fontSize: 14, fontWeight: '500', color: t.text1 }}>{EUR(c.valor)}</Text>
            </LinhaLista>
          )) : <Vazio t={t} titulo="Sem contas fixas." texto="A renda, a luz, a internet: o que se paga todos os meses no mesmo dia." />}
        </Painel>
        <Painel t={t} icone="bank" titulo="Metas da Família" contagem={metas.length ? EUR(totalMetas) : null}
          acao={admin ? <BotaoFantasma t={t} label="Acrescentar meta" onPress={() => pedir('novaMeta')} /> : null}>
          {metas.length ? metas.slice(0, 4).map(g => (
            <LinhaLista key={g.id} t={t}>
              <Text numberOfLines={1} style={{ flex: 1, fontFamily: FONT.body, fontSize: 14, color: t.text1 }}>{g.name || g.nome}</Text>
              <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>{EUR(Number(g.at) || 0)} de {EUR(Number(g.of) || 0)}</Text>
            </LinhaLista>
          )) : <Vazio t={t} titulo="Sem metas." texto="Uma meta junta dinheiro para uma coisa: as férias, o carro." />}
        </Painel>
        <Painel t={t} icone="checkCircle" sucesso={acertado} titulo="Contas entre Nós"
          acao={!acertado ? <BotaoFantasma t={t} label="Acertar contas" icone="check" onPress={() => pedir('settle')} /> : null}>
          {acertado ? <Vazio t={t} titulo="Está tudo acertado." texto="Sem valores pendentes entre os dois." />
            : <Vazio t={t} titulo={`${oNome(acerto.devedor)} deve ${aoNome(acerto.credor)} ${EUR(acerto.valor)}`} texto="De despesas partilhadas." />}
        </Painel>
        <Painel t={t} icone="houseGear" titulo="Equipamentos da Casa" contagem={equip.length || null}
          mais={<Mais t={t} label="Ver todos" onPress={() => onEquip()} />}>
          <Vazio t={t} titulo={plural(equip.length, 'equipamento registado', 'equipamentos registados')}
            texto={`${plural(aExpirar, 'garantia a expirar', 'garantias a expirar')} · ${fora} fora de garantia`} />
        </Painel>
        {admin ? (
          <Painel t={t} icone="sliders" titulo="Administração" contagem={mes}
            acao={<>
              <BotaoFantasma t={t} label={`Fechar ${mes}`} icone="check" onPress={() => pedir('closeMonth')} />
              <BotaoFantasma t={t} label={`Abrir ${mesSeguinte(mes)}`} onPress={() => pedir('openMonth')} />
            </>}>
            <Vazio t={t} titulo={`Mês em curso: ${mes}`} texto="Fechar arquiva as despesas e recomeça a contagem." />
          </Painel>
        ) : null}
      </Grelha>
      <DinheiroMobile t={t} user={user} onEquip={onEquip} soFolhas pedido={pedido} />
    </>
  );
}

// ── Tarefas ──────────────────────────────────────────────────────────────────
function TarefasDesktop({ t, user, abrirInicial }) {
  const st = useStore();
  const { s, allTasks, estadoDaTarefa, membros } = st;
  const [quem, setQuem] = useState('Todos');
  const [pagina, setPagina] = useState(0);
  const [arquivo, setArquivo] = useState(false);
  const [pedido, setPedido] = useState(null);
  const [abrir, setAbrir] = useState(null);
  const abrirTarefa = (id) => { setAbrir(null); setTimeout(() => setAbrir(id), 0); };
  const todas = allTasks();
  const ativas = todas.filter(x => !estadoDaTarefa(x).arquivada);
  const arquivadas = todas.filter(x => estadoDaTarefa(x).arquivada);
  const base = arquivo ? arquivadas : ativas;
  const lista = quem === 'Todos' ? base : base.filter(x => x.who === quem);
  const POR_PAGINA = 12;
  const paginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
  const p = Math.min(pagina, paginas - 1);
  const semana = semanaDeHoje();
  const col = { cx: 24, n: 28, resp: 150, freq: 110 };
  return (
    <>
      <Cabecalho t={t} sobre={`${semana.curta} · rotinas e tarefas`} titulo="Tarefas">
        <BotaoPrincipal t={t} label="Nova tarefa" onPress={() => setPedido(pedidoDe('nova'))} />
      </Cabecalho>
      <Linha2>
        <Cartao t={t} style={{ flexGrow: 2, flexBasis: 520, gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <Chip t={t} icone={arquivo ? 'arquivo' : 'checkSquare'} />
            <Text style={{ flex: 1, fontFamily: FONT.display, fontSize: 17, fontWeight: '500', color: t.text1 }}>
              {arquivo ? 'Arquivo' : 'Rotinas e Tarefas'}</Text>
            <Pastilha t={t}>{arquivo ? plural(arquivadas.length, 'tarefa', 'tarefas') : 'por urgência'}</Pastilha>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 32 }}>
            {[['', col.cx], ['#', col.n], ['Tarefa', null], ['Responsável', col.resp], ['Frequência', col.freq]].map(([r, w], i) => (
              <Text key={i} style={{ ...(w ? { width: w } : { flex: 1 }), fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.text3 }}>{r}</Text>
            ))}
          </View>
          {lista.length ? lista.slice(p * POR_PAGINA, (p + 1) * POR_PAGINA).map((x, i) => {
            const e = estadoDaTarefa(x);
            const feita = !!s.done[x.id] || e.concluida;
            return (
              <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 52, borderTopWidth: 1, borderTopColor: t.border }}>
                <View style={{ width: col.cx, alignItems: 'center' }}>
                  <Marca t={t} feita={feita} onPress={() => st.tapTask(x.id, false)} label={`Marcar ${x.title}`} />
                </View>
                {/* A caixa do número diz a urgência — cor E forma —, a mesma das
                    Tarefas do telemóvel (`URG`): cheia a vermelho, tracejada a
                    âmbar, contorno cinzento. «A cor das prioridades não aparece»
                    (09/12/2026): aqui era só o número. */}
                {(() => {
                  const u = URG[x.urgency] || URG[1];
                  return (
                    <View style={{ width: col.n, alignItems: 'flex-start' }}>
                      <View accessibilityLabel={u.label} style={{ width: 24, height: 24, borderRadius: R.sm,
                        backgroundColor: u.fill ? u.cor(t) : 'transparent',
                        borderWidth: u.fill ? 0 : 1.5, borderStyle: u.dash ? 'dashed' : 'solid',
                        borderColor: u.cor(t), alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '700',
                          color: u.fill ? '#FFFFFF' : t.text2 }}>{p * POR_PAGINA + i + 1}</Text>
                      </View>
                    </View>
                  );
                })()}
                <Pressable onPress={() => abrirTarefa(x.id)} accessibilityRole="button" accessibilityLabel={`Gerir ${x.title}`}
                  style={({ pressed }) => ({ flex: 1, minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
                  <Text numberOfLines={1} style={{ fontFamily: FONT.body, fontSize: 15, color: feita ? t.text3 : t.text1,
                    textDecorationLine: feita ? 'line-through' : 'none' }}>{x.title}</Text>
                </Pressable>
                <View style={{ width: col.resp, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  {x.who && membros[x.who] ? <Avatar {...avatarDe(x.who, membros[x.who], t.text3)} size={24} /> : null}
                  <Text numberOfLines={1} style={{ flex: 1, fontFamily: FONT.body, fontSize: 14, color: t.text2 }}>{x.who || '—'}</Text>
                </View>
                <View style={{ width: col.freq }}>
                  <View style={{ alignSelf: 'flex-start', backgroundColor: t.actBg, borderRadius: R.pill, paddingVertical: 3, paddingHorizontal: 10 }}>
                    <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.actFg }}>{x.recur || 'Uma vez'}</Text>
                  </View>
                </View>
              </View>
            );
          }) : <Vazio t={t} titulo={arquivo ? 'O arquivo está vazio.' : 'Sem tarefas.'} texto={arquivo ? null : 'Toque em «Nova tarefa» para acrescentar a primeira.'} />}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10,
            borderTopWidth: 1, borderTopColor: t.border, paddingTop: 12, marginTop: 4 }}>
            <Text style={{ fontFamily: FONT.ui, fontSize: 13, color: t.text3 }}>{plural(lista.length, 'tarefa', 'tarefas')} no total · página {p + 1} de {paginas}</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <BotaoFantasma t={t} label="Anterior" icone="caretLeft" onPress={() => setPagina(Math.max(0, p - 1))} />
              <BotaoFantasma t={t} label="Seguinte" icone="caretRight" onPress={() => setPagina(Math.min(paginas - 1, p + 1))} />
            </View>
          </View>
        </Cartao>
        <View style={{ flexGrow: 1, flexBasis: 260, gap: GAP }}>
          <Cartao t={t} style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 }}>
              <Chip t={t} icone="user" />
              <Text style={{ fontFamily: FONT.display, fontSize: 17, fontWeight: '500', color: t.text1 }}>Quem</Text>
            </View>
            {['Todos', ...Object.keys(membros)].map(n => {
              const on = quem === n;
              return (
                <Pressable key={n} onPress={() => { setQuem(n); setPagina(0); }} accessibilityRole="button" accessibilityLabel={n}
                  accessibilityState={{ selected: on }} aria-pressed={on}
                  style={{ minHeight: 48, borderRadius: R_INNER, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 10,
                    backgroundColor: on ? t.actBg : 'transparent' }}>
                  {n === 'Todos' ? <View style={{ width: 28, alignItems: 'center' }}><Icon name="user" size={18} color={on ? t.actFg : t.text3} /></View>
                    : <Avatar {...avatarDe(n, membros[n], t.text3)} size={28} />}
                  <Text style={{ fontFamily: FONT.body, fontSize: 15, color: on ? t.actFg : t.text2, fontWeight: on ? '600' : '400' }}>{n}</Text>
                </Pressable>
              );
            })}
          </Cartao>
          <Lateral t={t} icone="arquivo" titulo="Arquivo" texto="Tarefas concluídas e retiradas da lista."
            mais={<Mais t={t} label={arquivo ? 'Voltar às tarefas' : `Ver arquivo (${arquivadas.length})`}
              onPress={() => { setArquivo(a => !a); setPagina(0); }} />} />
        </View>
      </Linha2>
      <TarefasMobile t={t} user={user} soFolhas pedido={pedido} abrir={abrir || abrirInicial} />
    </>
  );
}

// ── Compras ──────────────────────────────────────────────────────────────────
function ComprasDesktop({ t, user, go, onModoCompras, onIda }) {
  const st = useStore();
  const { s, allItems, envelopes, membros, precoDe, marcarArtigo, corredores } = st;
  const [pedido, setPedido] = useState(null);
  const pedir = (folha, extra) => setPedido(pedidoDe(folha, extra));
  const itens = allItems();
  const estado = (i) => s.status[i.id] || (i.real ? 'done' : 'open');
  const feitos = itens.filter(i => estado(i) === 'done');
  const loja = st.lojaDoPlano();
  const estimativa = itens.reduce((a, i) => a + precoDe(i, loja).valor, 0);
  const mercearia = envelopes.find(e => e.name === 'Mercearia');
  const merc = mercearia ? mercearia.limit - mercearia.used : 0;
  const nAdultos = Object.values(membros).filter(m => !m.kid).length;
  const semana = semanaDeHoje();
  const plano = s.shopPlan || {};
  const dia = st.diaDoPlano();
  return (
    <>
      <Cabecalho t={t} sobre={`${semana.curta} · ${nAdultos === 1 ? 'só um adulto na casa' : `partilhada com ${plural(nAdultos, 'adulto', 'adultos')}`}`} titulo="Lista de Compras">
        <BotaoFantasma t={t} label="Acrescentar artigo" onPress={() => pedir('novo')} />
        <BotaoPrincipal t={t} label="Iniciar compras na loja" icone="fileDone" onPress={onModoCompras} />
      </Cabecalho>
      <Linha2>
        <Heroi t={t} rotulo="Por comprar" valor={plural(itens.length - feitos.length, 'artigo', 'artigos')}
          sub={`de ${itens.length} na lista desta semana`} dRotulo="Estimativa da lista" dValor={EUR(estimativa)}
          fracao={itens.length ? feitos.length / itens.length : 0}
          nota={mercearia ? `Envelope Mercearia: ${EUR(merc)} disponível.` : 'Sem envelope Mercearia.'} />
        <Lateral t={t} icone="wallet" titulo="Envelope Mercearia" valor={mercearia ? EUR(merc) : '—'}
          texto="Disponível para as compras deste mês." mais={<Mais t={t} label="Ver envelope" onPress={() => go('dinheiro')} />} />
      </Linha2>
      <Linha2>
        <View style={{ flexGrow: 2, flexBasis: 520, gap: GAP }}>
          {corredores.map(sec => {
            const linhas = itens.filter(i => i.s === sec);
            if (!linhas.length) return null;
            const est = linhas.reduce((a, i) => a + precoDe(i, loja).valor, 0);
            return (
              <Painel key={sec} t={t} icone={st.iconeDaSeccao(sec) || 'caixa'} titulo={sec} contagem={plural(linhas.length, 'artigo', 'artigos')}
                minHeight={0}
                acao={<BotaoFantasma t={t} label="Acrescentar artigo" onPress={() => pedir('novo')} />}
                mais={<Text style={{ fontFamily: FONT.display, fontSize: 14, fontWeight: '500', color: t.text2 }}>Estimativa ~ {EUR(est)}</Text>}>
                {linhas.map(i => {
                  const feito = estado(i) === 'done';
                  return (
                    <View key={i.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, borderTopWidth: 1, borderTopColor: t.border }}>
                      <Marca t={t} feita={feito} onPress={() => marcarArtigo(i.id, 'done')} label={`Marcar ${i.label}`} />
                      <Pressable onPress={() => pedir('gerir', { id: i.id })} accessibilityRole="button" accessibilityLabel={`Gerir ${i.label}`}
                        style={({ pressed }) => ({ flex: 1, minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
                        <Text numberOfLines={1} style={{ fontFamily: FONT.body, fontSize: 15, color: feito ? t.text3 : t.text1,
                          textDecorationLine: feito ? 'line-through' : 'none' }}>{i.label}</Text>
                        {i.by ? <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.text3 }}>{i.by}</Text> : null}
                      </Pressable>
                      <Text style={{ fontFamily: FONT.body, fontSize: 14, color: t.text2 }}>~ {EUR(precoDe(i, loja).valor)}</Text>
                    </View>
                  );
                })}
              </Painel>
            );
          })}
          {!itens.length ? <Cartao t={t}><Vazio t={t} titulo="A lista está vazia." texto="Acrescente o primeiro artigo." /></Cartao> : null}
        </View>
        <View style={{ flexGrow: 1, flexBasis: 260, gap: GAP }}>
          <Lateral t={t} icone="calendar" titulo="Ida às compras"
            texto={`${dia ? dayLabel(dia).replace('Hoje · ', '') : 'Sem dia marcado'} · ${loja || 'loja por escolher'}${plano.who ? ` · ${plano.who}` : ''}`}
            mais={<Mais t={t} label="Alterar" onPress={onIda} />} />
          <Lateral t={t} icone="share" titulo="Partilhar a lista" texto="Um endereço só de leitura, válido uma hora, para quem não tem a app."
            mais={<Mais t={t} label="Criar endereço" onPress={() => pedir('partilhar')} />} />
        </View>
      </Linha2>
      <ComprasMobile t={t} user={user} soFolhas pedido={pedido} onModoCompras={onModoCompras} onIda={onIda} />
    </>
  );
}

// ── Agenda ───────────────────────────────────────────────────────────────────
function AgendaDesktop({ t, user, abrirImportar, onImportarAberto, abrirInicial }) {
  const st = useStore();
  const { allEvents, membros } = st;
  const [deslocamento, setDeslocamento] = useState(0);   // semanas a partir desta
  const [sel, setSel] = useState(TODAY_KEY);
  const [pedido, setPedido] = useState(null);
  const [abrir, setAbrir] = useState(null);
  const abrirEvento = (id) => { setAbrir(null); setTimeout(() => setAbrir(id), 0); };
  const hoje = new Date(TODAY.y, TODAY.m, TODAY.d);
  const seg = new Date(hoje); seg.setDate(hoje.getDate() - ((hoje.getDay() + 6) % 7) + deslocamento * 7);
  const dias = Array.from({ length: 7 }, (_, k) => { const d = new Date(seg); d.setDate(seg.getDate() + k); return d; });
  const chave = (d) => dkey(d.getFullYear(), d.getMonth(), d.getDate());
  const visiveis = allEvents().filter(e => podeVerEvento(e, user, membros));
  const doDia = (k) => visiveis.filter(e => e.day === k).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const fim = dias[6];
  const intervalo = seg.getMonth() === fim.getMonth()
    ? `${seg.getDate()} – ${fim.getDate()} de ${MESES[fim.getMonth()]} de ${fim.getFullYear()}`
    : `${seg.getDate()} de ${MESES[seg.getMonth()]} – ${fim.getDate()} de ${MESES[fim.getMonth()]} de ${fim.getFullYear()}`;
  const doSel = doDia(sel);
  return (
    <>
      <Cabecalho t={t} sobre={intervalo} titulo="Agenda">
        <BotaoFantasma t={t} label="Importar do Google" icone="calendar" onPress={() => setPedido(pedidoDe('importar'))} />
        <BotaoPrincipal t={t} label="Agendar evento" onPress={() => setPedido(pedidoDe('novo', { dia: sel }))} />
      </Cabecalho>
      <Cartao t={t} style={{ gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <Chip t={t} icone="calendar" />
          <Text style={{ flex: 1, fontFamily: FONT.display, fontSize: 17, fontWeight: '500', color: t.text1 }}>
            {MESES[seg.getMonth()].replace(/^./, c => c.toUpperCase())} de {seg.getFullYear()}</Text>
          <BotaoFantasma t={t} label="Semana anterior" icone="caretLeft" onPress={() => setDeslocamento(d => d - 1)} />
          <BotaoFantasma t={t} label="Semana seguinte" icone="caretRight" onPress={() => setDeslocamento(d => d + 1)} />
          {deslocamento !== 0 ? <BotaoFantasma t={t} label="Esta semana" icone={null} onPress={() => { setDeslocamento(0); setSel(TODAY_KEY); }} /> : null}
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {dias.map(d => {
            const k = chave(d);
            const on = k === sel;
            const n = doDia(k).length;
            return (
              <Pressable key={k} onPress={() => setSel(k)} accessibilityRole="button"
                accessibilityLabel={`${WD_SHORT[(d.getDay() + 6) % 7]} ${d.getDate()}, ${plural(n, 'evento', 'eventos')}`} accessibilityState={{ selected: on }} aria-pressed={on}
                style={{ flex: 1, height: 96, borderRadius: R_INNER, alignItems: 'center', justifyContent: 'center', gap: 2,
                  backgroundColor: on ? t.accent : t.surface, borderWidth: 1, borderColor: on ? t.accent : t.border }}>
                <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: on ? onChrome(t.accent) : t.text3 }}>{WD_SHORT[(d.getDay() + 6) % 7]}</Text>
                <Text style={{ fontFamily: FONT.display, fontSize: 24, fontWeight: '500', color: on ? '#FFFFFF' : t.text1 }}>{d.getDate()}</Text>
                <Text style={{ fontFamily: FONT.ui, fontSize: 11, fontWeight: '600', color: on ? onChrome(t.accent) : t.text3 }}>{plural(n, 'evento', 'eventos')}</Text>
              </Pressable>
            );
          })}
        </View>
      </Cartao>
      <Linha2>
        <Painel t={t} icone="calendar" titulo={dayLabel(sel)} contagem={plural(doSel.length, 'evento', 'eventos')} minHeight={260}
          style={{ flexGrow: 2, flexBasis: 520 }}
          acao={<BotaoFantasma t={t} label="Agendar evento" onPress={() => setPedido(pedidoDe('novo', { dia: sel }))} />}>
          {doSel.length ? doSel.map(e => (
            <LinhaLista key={e.id} t={t} onPress={() => abrirEvento(e.id)} label={`Abrir ${e.title}`}>
              <Text style={{ width: 52, fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.text3 }}>{evTime(e.time) || 'Dia todo'}</Text>
              <Text numberOfLines={1} style={{ flex: 1, fontFamily: FONT.body, fontSize: 15, color: t.text1 }}>{e.title}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={{ width: 10, height: 10, borderRadius: R.pill, backgroundColor: corDoMembro(e.owner, membros[e.owner]?.cor) }} />
                <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>{e.who}</Text>
              </View>
            </LinhaLista>
          )) : <Vazio t={t} titulo="Nada agendado para este dia." />}
        </Painel>
        <Cartao t={t} style={{ flexGrow: 1, flexBasis: 260, gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 }}>
            <Chip t={t} icone="user" />
            <Text style={{ fontFamily: FONT.display, fontSize: 17, fontWeight: '500', color: t.text1 }}>Calendários</Text>
          </View>
          {Object.keys(membros).map(n => (
            <View key={n} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 32 }}>
              <View style={{ width: 12, height: 12, borderRadius: R.pill, backgroundColor: corDoMembro(n, membros[n]?.cor) }} />
              <Text style={{ fontFamily: FONT.body, fontSize: 14, color: t.text2 }}>{n}</Text>
            </View>
          ))}
        </Cartao>
      </Linha2>
      <AgendaMobile t={t} user={user} soFolhas pedido={pedido} abrir={abrir || abrirInicial}
        abrirImportar={abrirImportar} onImportarAberto={onImportarAberto} />
    </>
  );
}

// ── A casca ──────────────────────────────────────────────────────────────────
// `vista`: uma vista de ecrã inteiro aberta (Saúde, Equipamentos, Gestão…) —
// desenha-se no lugar do conteúdo, com a seta de voltar, até 760 de largura.
// `resultados`: a pesquisa, quando há texto escrito no campo do Início.
export default function DesktopShell(props) {
  const { t, user, tab, irPara, vista, caminho, membros, nomeDaCasa, onPerfil, pesquisa, resultados, sobreposicoes } = props;
  const ecras = {
    inicio: () => <InicioDesktop {...props} go={irPara} />,
    dinheiro: () => <DinheiroDesktop {...props} />,
    tarefas: () => <TarefasDesktop {...props} />,
    compras: () => <ComprasDesktop {...props} go={irPara} />,
    agenda: () => <AgendaDesktop {...props} />,
  };
  // O caminho desta página — o mesmo que as folhas abertas sobre ela continuam
  // (`CaminhoDaPagina`, lido pela `Sheet`). O Início é a raiz de tudo.
  const inicio = { chave: 'inicio', titulo: 'Início', ir: () => irPara('inicio') };
  const separador = tab === 'inicio' ? [inicio] : [inicio, { chave: tab, titulo: rotuloDoSeparador(tab), ir: () => irPara(tab) }];
  const passos = vista ? [...separador, ...(caminho || [])]
    : tab === 'inicio' && pesquisa ? [inicio, { chave: 'pesquisa', titulo: `Pesquisa: «${pesquisa}»` }]
    : separador;
  return (
    <CaminhoDaPagina.Provider value={passos}>
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: t.page, height: '100vh' }}>
      <MenuLateral t={t} tab={tab} vista={!!vista} irPara={irPara} nomeDaCasa={nomeDaCasa} membros={membros}
        user={user} onPerfil={onPerfil} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: 16, paddingHorizontal: 48, paddingBottom: 48 }}>
        <View style={{ width: '100%', maxWidth: 1120, alignSelf: 'center', gap: 24 }}>
          <View style={{ marginBottom: -16 }}><Migalhas t={t} passos={passos} /></View>
          {vista ? (
            <>
              <View style={{ gap: 2 }}>
                <Text style={{ fontFamily: FONT.display, fontSize: 28, fontWeight: '500', color: t.text1 }}>{vista.titulo}</Text>
                <Text style={{ fontFamily: FONT.ui, fontSize: 13, color: t.text3 }}>{vista.sub()}</Text>
              </View>
              <View style={{ width: '100%', maxWidth: vista.largo ? 1120 : 760, gap: 24 }}>{vista.render()}</View>
            </>
          ) : tab === 'inicio' && pesquisa ? (
            <>
              {ecras.inicio()}
              <View style={{ maxWidth: 760, gap: 16 }}>{resultados}</View>
            </>
          ) : (ecras[tab] || ecras.inicio)()}
        </View>
      </ScrollView>
      {sobreposicoes}
    </View>
    </CaminhoDaPagina.Provider>
  );
}
