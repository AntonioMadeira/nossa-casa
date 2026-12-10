import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView, TextInput } from 'react-native';
import { useStore, podeVerEvento } from '../store';
import { FONT, R, S, corDoMembro } from '../theme';
import { EUR, plural, evTime, dayLabel, TODAY, TODAY_KEY, semanaDeHoje, mesComAno, mesSeguinte,
         dkey, WD_SHORT, warrantyDaysLeft, agoraNaApp } from '../format';
import Icon, { Marca as Logotipo } from '../Icon';
import { Avatar, avatarDe, MarcaDeAgua, Folga } from '../ui';
import { Compacto, VISIVEL } from '../densidade';
import { podeGastarHoje, RAIO_LINHA } from '../visual-novo';
import { precisaDeSi } from '../screens/Inicio';
import Migalhas, { CaminhoDaPagina } from './Migalhas';
import { lerEntradaRapida } from './entradaRapida';
import GraficoDoRitmo from './GraficoDoRitmo';
import DinheiroMobile from '../screens/Dinheiro';
import TarefasMobile, { URG } from '../screens/Tarefas';
import ComprasMobile from '../screens/Compras';
import AgendaMobile from '../screens/Agenda';

// ── A versão desktop (08/12/2026) ────────────────────────────────────────────
//
// Só a partir de 1200 px no navegador — abaixo disso nada daqui se desenha
// (`useIsDesktop`). Um menu lateral fixo de 248 e o conteúdo até 1120 ao centro.
//
// ⚠ O DESENHO CALMO (1.20.0, 09/12/2026, referência 3 de
// `design/cinco-referencias-de-ux.dc.html`, simulada em
// `design/simulador-desktop-calmo.dc.html`). Os cartões, o cartão roxo e os
// painéis vazios saíram: cada ecrã é uma COLUNA DE LEITURA com títulos finos
// (13 px em `actFg`, com régua) e linhas planas de 48 — o mesmo desenho C do
// telemóvel. Uma secção sem nada NÃO APARECE; se não houver nada em lado
// nenhum, uma frase calma diz isso. E porque o ecrã é largo, o que é de
// consulta (as contas entre os dois, as metas, a ida às compras) vai para uma
// COLUNA LATERAL à direita, que passa para baixo quando não cabe.
//
// O «Quem» vive no menu lateral, com as pessoas que têm tarefas por fazer, e
// filtra as Tarefas e a Agenda.
//
// ⚠ Os DADOS e as AÇÕES são os do telemóvel. Os números vêm da mesma loja; e
// cada ação abre a MESMA folha que lá se abre: o ecrã do telemóvel é montado
// com `soFolhas` (só as folhas, sem o conteúdo) e um `pedido` diz qual abrir.
// A única escrita feita aqui é a caixa de entrada rápida das Compras, e vai
// pelo `criarArtigo` da loja — o mesmo da folha «Novo artigo».
//
// ⚠ As CORES são as do tema de quem entrou. ⚠ INVARIANTE #1: aqui não há
// rodapé — o menu lateral é a navegação, por decisão do dono da casa.

const R_INNER = RAIO_LINHA;
// O fundo do ícone da app (`app.json`, `assets/icon.png`). O logotipo do menu
// lateral é o ícone tal e qual — e o ícone da app NÃO leva cor de esquema (erro
// #3 do CLAUDE.md: o acento fixo no ícone ficou incoerente quando o laranja saiu).
const FUNDO_DO_ICONE = '#001529';
const COLUNA_LATERAL = 320;

// ── Componentes base ─────────────────────────────────────────────────────────

// O título de uma secção: 13 px, a cor do esquema (ou a da urgência), a
// contagem a cinzento e uma régua até ao fim. `acao` é uma ligação à direita.
const Sec = ({ t, titulo, contagem, cor, acao }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 44 }}>
    <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: cor || t.actFg }}>{titulo}</Text>
    {contagem !== undefined && contagem !== null && contagem !== ''
      ? <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '500', color: t.text3 }}>{contagem}</Text> : null}
    <View style={{ flex: 1, height: 1, backgroundColor: t.border }} />
    {acao || null}
  </View>
);
// Uma secção inteira: o título e as linhas. Sem linhas, não se desenha.
const Seccao = ({ t, titulo, contagem, cor, acao, children }) => {
  const filhos = React.Children.toArray(children).filter(Boolean);
  if (!filhos.length) return null;
  return (
    <View>
      <Sec t={t} titulo={titulo} contagem={contagem} cor={cor} acao={acao} />
      {filhos}
    </View>
  );
};
// Uma linha plana: 48 de altura, a régua por baixo. Com `onPress`, a linha
// INTEIRA é o alvo — uma linha, um destino.
const Linha = ({ t, onPress, label, children }) => {
  const estilo = { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: S.md + S.sm,
    borderBottomWidth: 1, borderBottomColor: t.divider };
  if (!onPress) return <View style={estilo}>{children}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed, hovered }) => [estilo, { borderRadius: 0, backgroundColor: hovered || pressed ? t.page : 'transparent' }]}>
      {children}
    </Pressable>
  );
};
const Texto = ({ t, children, fraco, riscado, flex, tamanho = 15 }) => (
  <Text numberOfLines={1} style={{ ...(flex ? { flexGrow: 1, flexShrink: 1, flexBasis: 'auto', minWidth: 0 } : {}), fontFamily: FONT.body, fontSize: tamanho,
    color: fraco ? t.text3 : t.text1, textDecorationLine: riscado ? 'line-through' : 'none' }}>{children}</Text>
);
const Nota = ({ t, children }) => (
  <Text numberOfLines={1} style={{ flexShrink: 1, minWidth: 0, fontFamily: FONT.ui, fontSize: 13, color: t.text3 }}>{children}</Text>
);
// Uma linha «rótulo … valor» — a coluna lateral do Dinheiro. Com `onPress`, a
// linha inteira abre, e a seta di-lo.
const Valor = ({ t, rotulo, valor, onPress, acao }) => (
  <Linha t={t} onPress={onPress || undefined} label={acao}>
    <Texto t={t} flex>{rotulo}</Texto>
    <Nota t={t}>{valor}</Nota>
    {onPress ? <Icon name="caretRight" size={16} color={t.text3} /> : null}
  </Linha>
);
// Uma linha de resumo por cima de um ecrã: «rótulo **valor**», lado a lado.
const Resumo = ({ t, itens }) => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: S.xl, rowGap: S.sm }}>
    {itens.filter(Boolean).map(([rotulo, valor], i) => (
      <Text key={i} style={{ fontFamily: FONT.body, fontSize: 14, color: t.text2 }}>
        {rotulo}{valor ? ' ' : ''}{valor ? <Text style={{ fontFamily: FONT.display, fontWeight: '500', color: t.text1 }}>{valor}</Text> : null}
      </Text>
    ))}
  </View>
);
// Quando não há nada: uma frase, ao centro, sem caixa à volta.
const Calmo = ({ t, titulo, texto, children }) => (
  <View style={{ alignItems: 'center', gap: S.sm, paddingVertical: S.xl * 2 }}>
    <Text style={{ fontFamily: FONT.display, fontSize: 17, fontWeight: '500', color: t.text1, textAlign: 'center' }}>{titulo}</Text>
    {texto ? <Text style={{ fontFamily: FONT.body, fontSize: 15, lineHeight: 24, color: t.text3, textAlign: 'center', maxWidth: 420 }}>{texto}</Text> : null}
    {children ? <View style={{ marginTop: S.md }}>{children}</View> : null}
  </View>
);
// O botão principal do cabeçalho — o acento CHEIO (no máximo um por ecrã, o
// último à direita). Ver `o-acento-e-reservado`.
const BotaoPrincipal = ({ t, label, icone = 'plus', onPress }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
    style={({ pressed }) => ({ minHeight: VISIVEL, paddingHorizontal: S.lg, borderRadius: R_INNER, backgroundColor: t.accent,
      flexDirection: 'row', alignItems: 'center', gap: S.sm, opacity: pressed ? 0.88 : 1 })}>
    <Folga />
    {icone ? <Icon name={icone} size={16} color="#FFFFFF" /> : null}
    <Text style={{ fontFamily: FONT.display, fontSize: 14, fontWeight: '500', color: '#FFFFFF' }}>{label}</Text>
  </Pressable>
);
const BotaoFantasma = ({ t, label, icone = 'plus', onPress, so }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
    style={({ pressed }) => ({ minHeight: VISIVEL, minWidth: VISIVEL, paddingHorizontal: so ? 0 : 14, borderRadius: R_INNER,
      backgroundColor: t.surface, borderWidth: 1, borderColor: t.border, flexDirection: 'row', alignItems: 'center',
      justifyContent: 'center', gap: S.sm, opacity: pressed ? 0.7 : 1 })}>
    <Folga lados={so} />
    {icone ? <Icon name={icone} size={16} color={t.text1} /> : null}
    {so ? null : <Text style={{ fontFamily: FONT.display, fontSize: 14, fontWeight: '500', color: t.text1 }}>{label}</Text>}
  </Pressable>
);
// Uma ligação de texto — no título de uma secção, numa nota, na coluna lateral.
const Ligacao = ({ t, label, onPress }) => (
  <Pressable onPress={onPress} accessibilityRole="link" accessibilityLabel={label}
    style={({ pressed }) => ({ minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
    <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.actFg }}>{label}</Text>
  </Pressable>
);
// Uma barra de progresso, em proporção — sem largura em percentagem. `marca`
// (0 a 1) desenha um traço: onde a barra devia estar hoje.
const Barra = ({ t, cor, fracao, marca }) => {
  const f = Math.max(0, Math.min(1, fracao || 0));
  const m = marca === undefined ? null : Math.max(0, Math.min(1, marca));
  return (
    <View style={{ height: S.md, justifyContent: 'center' }}>
      <View style={{ height: S.md, borderRadius: R.sm, backgroundColor: t.divider, overflow: 'hidden', flexDirection: 'row' }}>
        <View style={{ flex: f, backgroundColor: cor }} />
        <View style={{ flex: 1 - f }} />
      </View>
      {m !== null ? (
        <View pointerEvents="none" style={{ position: 'absolute', top: -S.xs, bottom: -S.xs, left: 0, right: 0, flexDirection: 'row' }}>
          <View style={{ flex: m }} />
          <View style={{ width: 2, backgroundColor: t.text1 }} />
          <View style={{ flex: 1 - m }} />
        </View>
      ) : null}
    </View>
  );
};
const Cabecalho = ({ t, sobre, titulo, children }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: S.lg }}>
    <View style={{ gap: S.xs }}>
      <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.actFg }}>{sobre}</Text>
      <Text style={{ fontFamily: FONT.display, fontSize: 30, fontWeight: '500', color: t.text1 }}>{titulo}</Text>
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, flexWrap: 'wrap' }}>{children}</View>
  </View>
);
// A página: a coluna de leitura e, se houver, a coluna lateral — lado a lado
// num ecrã largo; a lateral passa para baixo quando as duas não cabem.
const Pagina = ({ principal, lateral }) => {
  const lado = React.Children.toArray(lateral).filter(Boolean);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: S.xl * 2, rowGap: S.xl, alignItems: 'flex-start' }}>
      <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 480, minWidth: 0, gap: S.xl }}>{principal}</View>
      {lado.length ? (
        <View style={{ flexGrow: 0, flexShrink: 1, flexBasis: COLUNA_LATERAL, minWidth: 0, gap: S.xl }}>{lado}</View>
      ) : null}
    </View>
  );
};
const Marca = ({ t, feita, onPress, label }) => (
  <Pressable onPress={onPress} accessibilityRole="checkbox" accessibilityState={{ checked: feita }} aria-checked={feita} accessibilityLabel={label}
    style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginHorizontal: -S.md }}>
    <View style={{ width: 20, height: 20, borderRadius: R.sm, borderWidth: 2, borderColor: feita ? t.accent : t.text3,
      backgroundColor: feita ? t.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
      {feita ? <Icon name="check" size={14} color="#FFFFFF" /> : null}
    </View>
  </Pressable>
);
const Pessoa = ({ t, nome, membros, tamanho = 24 }) => (nome && membros[nome]
  ? <Avatar {...avatarDe(nome, membros[nome], t.text3)} size={tamanho} /> : null);
const pedidoDe = (folha, extra = {}) => ({ folha, n: Date.now(), ...extra });
const diasDoMes = () => new Date(TODAY.y, TODAY.m + 1, 0).getDate();

// ── O menu lateral ───────────────────────────────────────────────────────────
const NAV = [
  { key: 'inicio', label: 'Início', icone: 'home' },
  { key: 'painel', label: 'Painel', icone: 'painel' },
  { key: 'dinheiro', label: 'Dinheiro', icone: 'wallet' },
  { key: 'tarefas', label: 'Tarefas', icone: 'checkSquare' },
  { key: 'compras', label: 'Compras', icone: 'fileDone' },
  { key: 'agenda', label: 'Agenda', icone: 'calendar' },
];
const rotuloDoSeparador = (k) => (NAV.find(n => n.key === k) || NAV[0]).label;
// O «Quem» filtra estes dois; nos outros não tem sentido.
const FILTRAM_POR_PESSOA = ['tarefas', 'agenda'];

const ItemDoMenu = ({ t, on, label, contagem, onPress, children, papel = 'tab' }) => {
  const [sobre, setSobre] = useState(false);
  return (
    <Pressable onPress={onPress} onHoverIn={() => setSobre(true)} onHoverOut={() => setSobre(false)}
      accessibilityRole={papel} accessibilityLabel={contagem ? `${label}, ${contagem}` : label}
      accessibilityState={{ selected: on }} aria-selected={papel === 'tab' ? on : undefined} aria-pressed={papel === 'tab' ? undefined : on}
      style={{ minHeight: 44, paddingHorizontal: S.md + S.xs, borderRadius: R_INNER, flexDirection: 'row', alignItems: 'center', gap: S.md + S.xs,
        backgroundColor: on ? t.actBg : sobre ? t.page : 'transparent' }}>
      {children}
      <Text style={{ flex: 1, fontFamily: FONT.display, fontSize: 15, fontWeight: on ? '500' : '400', color: on ? t.actFg : t.text2 }}>{label}</Text>
      {contagem ? <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '500', color: on ? t.actFg : t.text3 }}>{contagem}</Text> : null}
    </Pressable>
  );
};

function MenuLateral({ t, tab, irPara, nomeDaCasa, membros, user, onPerfil, contagens, pessoas, quem, setQuem }) {
  return (
    <ScrollView style={{ width: 248, flexGrow: 0, height: '100vh', backgroundColor: t.surface, borderRightWidth: 1, borderRightColor: t.border }}
      contentContainerStyle={{ flexGrow: 1, paddingVertical: S.xl, paddingHorizontal: S.lg, gap: 2 }}>
      {/* O logotipo (09/12/2026, «o logotipo deve aparecer na barra lateral»):
          o ícone da app — telhado branco e as quatro bolas sobre o azul-noite —
          ao lado do nome. É imagem e não alvo: o nome diz o mesmo à voz. */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, paddingHorizontal: S.md, paddingBottom: S.lg }}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
          style={{ width: 40, height: 40, borderRadius: R_INNER, backgroundColor: FUNDO_DO_ICONE, alignItems: 'center', justifyContent: 'center' }}>
          <Logotipo size={32} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text numberOfLines={1} style={{ fontFamily: FONT.display, fontSize: 20, fontWeight: '500', color: t.text1 }}>Nossa Casa</Text>
          <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.text3 }}>Família {nomeDaCasa}</Text>
        </View>
      </View>
      {NAV.map(n => (
        <ItemDoMenu key={n.key} t={t} on={tab === n.key} label={n.label} contagem={contagens[n.key]} onPress={() => irPara(n.key)}>
          <Icon name={n.icone} size={20} color={tab === n.key ? t.actFg : t.text2} />
        </ItemDoMenu>
      ))}
      {pessoas.length ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: S.md + S.xs, marginTop: S.lg }}>
            <Text style={{ flex: 1, fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.text3 }}>Quem</Text>
            {quem ? <Ligacao t={t} label="Todos" onPress={() => setQuem(null)} /> : null}
          </View>
          {pessoas.map(({ nome, n }) => (
            <ItemDoMenu key={nome} t={t} papel="button" on={quem === nome} label={nome} contagem={n || ''}
              onPress={() => {
                const sai = quem === nome;
                setQuem(sai ? null : nome);
                if (!sai && !FILTRAM_POR_PESSOA.includes(tab)) irPara('tarefas');
              }}>
              <Pessoa t={t} nome={nome} membros={membros} />
            </ItemDoMenu>
          ))}
        </>
      ) : null}
      <View style={{ flex: 1, minHeight: S.xl }} />
      {/* O Perfil e os ajustes — no telemóvel é o avatar do cabeçalho. */}
      <Pressable onPress={onPerfil} accessibilityRole="button" accessibilityLabel="Perfil e ajustes"
        style={({ pressed }) => ({ minHeight: 52, borderRadius: R_INNER, paddingHorizontal: S.md + S.xs, flexDirection: 'row',
          alignItems: 'center', gap: S.md + S.xs, backgroundColor: pressed ? t.page : 'transparent' })}>
        <Avatar {...avatarDe(user, membros[user], t.text3)} size={32} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: FONT.display, fontSize: 14, fontWeight: '500', color: t.text1 }}>{user}</Text>
          <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>Perfil e ajustes</Text>
        </View>
        <Icon name="sliders" size={18} color={t.text3} />
      </Pressable>
    </ScrollView>
  );
}

// ── Início ───────────────────────────────────────────────────────────────────
function InicioDesktop({ t, user, go, onAbrir, onEquip, onFicha, onSaude, agendaPorLigar, onLigarAgenda,
                         pesquisa, setPesquisa }) {
  const st = useStore();
  const { s, remaining, budget, spent, acerto, acertado, oNome, aoNome, allEvents, allTasks, allItems, membros } = st;
  const [pedidoT, setPedidoT] = useState(null);
  const [pedidoA, setPedidoA] = useState(null);
  const hora = agoraNaApp().getHours();
  const saudacao = hora < 13 ? 'Bom dia' : hora < 20 ? 'Boa tarde' : 'Boa noite';
  const gastar = podeGastarHoje(remaining, TODAY);
  const needs = precisaDeSi(st, t, { user, go, onEquip, onFicha, onSaude, agendaPorLigar, onLigarAgenda });
  const hoje = allEvents().filter(e => e.day === TODAY_KEY && podeVerEvento(e, user, membros))
    .sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const tarefas = allTasks().filter(x => x.today && !st.estadoDaTarefa(x).arquivada);
  const feita = (x) => !!s.done[x.id] || st.estadoDaTarefa(x).concluida;
  const porFazer = tarefas.filter(x => !feita(x));
  const itens = allItems();
  const porComprar = itens.filter(i => (s.status[i.id] || (i.real ? 'done' : 'open')) !== 'done').length;
  const dia = st.diaDoPlano();
  const loja = st.lojaDoPlano();
  const nada = !needs.length && !hoje.length && !tarefas.length && !porComprar;
  // ⚠ A coluna principal vazia com a lateral cheia (09/12/2026, 1.20.1): sem
  // nada à espera e sem tarefas para hoje, mas com compras na lista, a página
  // mostrava um vazio grande à esquerda e não dizia porquê — «não é suposto
  // aparecer algo aqui?». O `Calmo` de página inteira só vinha com TUDO vazio.
  const principalVazio = !needs.length && !tarefas.length;
  return (
    <>
      <Cabecalho t={t} sobre={dayLabel(TODAY_KEY).replace('Hoje · ', '')} titulo={`${saudacao}, ${user}`}>
        <View style={{ width: 280, minHeight: 44, borderRadius: R_INNER, borderWidth: 1, borderColor: t.border, backgroundColor: t.surface,
          flexDirection: 'row', alignItems: 'center', gap: S.md, paddingHorizontal: S.md + S.xs }}>
          <Icon name="search" size={18} color={t.text3} />
          <TextInput value={pesquisa || ''} onChangeText={setPesquisa} accessibilityLabel="Procurar na casa"
            placeholder="Pesquisar tarefas, despesas, eventos" placeholderTextColor={t.text3}
            style={{ flex: 1, minWidth: 0, minHeight: 44, fontFamily: FONT.body, fontSize: 14, color: t.text1, outlineStyle: 'none' }} />
        </View>
        <BotaoFantasma t={t} label="Agendar evento" onPress={() => setPedidoA(pedidoDe('novo', { dia: TODAY_KEY }))} />
        <BotaoPrincipal t={t} label="Nova tarefa" onPress={() => setPedidoT(pedidoDe('nova'))} />
      </Cabecalho>
      {budget > 0 ? (
        <Resumo t={t} itens={[
          ['Pode gastar hoje', EUR(gastar.valor)],
          [`Gasto em ${s.monthName}`, `${EUR(spent)} de ${EUR(budget)}`],
          !acertado && acerto ? [`${oNome(acerto.devedor)} deve ${aoNome(acerto.credor)}`, EUR(acerto.valor)] : null,
        ]} />
      ) : null}
      {nada ? (
        <Calmo t={t} titulo="A casa está em dia."
          texto="Nada à sua espera, nada agendado para hoje. Quando houver alguma coisa, aparece aqui — e só isso." />
      ) : (
        <Pagina
          principal={<>
            {principalVazio ? (
              <View>
                <Sec t={t} titulo="Hoje" />
                <View style={{ gap: S.sm, paddingTop: S.sm, alignItems: 'flex-start' }}>
                  <Text style={{ fontFamily: FONT.display, fontSize: 17, fontWeight: '500', color: t.text1 }}>
                    Nada à sua espera hoje.
                  </Text>
                  <Text style={{ fontFamily: FONT.body, fontSize: 15, lineHeight: 24, color: t.text3, maxWidth: 520 }}>
                    Nenhuma tarefa para hoje e nada que precise de si. As tarefas de outros dias estão nas Tarefas,
                    e o que está marcado, na Agenda.
                  </Text>
                  <View style={{ flexDirection: 'row', gap: S.lg }}>
                    <Ligacao t={t} label="Ver tarefas" onPress={() => go('tarefas')} />
                    <Ligacao t={t} label="Ver agenda" onPress={() => go('agenda')} />
                  </View>
                </View>
              </View>
            ) : null}
            <Seccao t={t} titulo="Precisa de Si" contagem={needs.length}>
              {needs.map((n, i) => (
                <Linha key={i} t={t} onPress={n.go} label={n.title}>
                  <Icon name={n.icon} size={18} color={n.color} />
                  <Texto t={t} flex>{n.title}</Texto>
                  {n.sub ? <Nota t={t}>{n.sub}</Nota> : null}
                  {n.go ? <Icon name="caretRight" size={16} color={t.text3} /> : null}
                </Linha>
              ))}
            </Seccao>
            <Seccao t={t} titulo="Tarefas de Hoje" contagem={`${porFazer.length} por fazer`}
              acao={<Ligacao t={t} label="Ver tarefas" onPress={() => go('tarefas')} />}>
              {tarefas.map(x => (
                <Linha key={x.id} t={t}>
                  <Marca t={t} feita={feita(x)} onPress={() => st.tapTask(x.id, false)} label={`Marcar ${x.title}`} />
                  <Pressable onPress={() => onAbrir('tarefas', x.id)} accessibilityRole="button" accessibilityLabel={`Abrir ${x.title}`}
                    style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
                    <Texto t={t} fraco={feita(x)} riscado={feita(x)}>{x.title}</Texto>
                  </Pressable>
                  <Pessoa t={t} nome={x.who} membros={membros} />
                </Linha>
              ))}
            </Seccao>
          </>}
          lateral={[
            <Seccao key="a" t={t} titulo="Agenda de Hoje" contagem={hoje.length}
              acao={<Ligacao t={t} label="Ver agenda" onPress={() => go('agenda')} />}>
              {hoje.map(e => (
                <Linha key={e.id} t={t} onPress={() => onAbrir('agenda', e.id)} label={`Abrir ${e.title}`}>
                  <Text style={{ width: 44, fontFamily: FONT.ui, fontSize: 13, color: t.text3 }}>{evTime(e.time) || 'Dia'}</Text>
                  <Texto t={t} flex>{e.title}</Texto>
                  <Pessoa t={t} nome={e.owner} membros={membros} />
                </Linha>
              ))}
            </Seccao>,
            <Seccao key="c" t={t} titulo="Compras">
              {porComprar ? (
                <Linha t={t} onPress={() => go('compras')} label="Ver a lista de compras">
                  <View style={{ flex: 1, minWidth: 0, paddingVertical: S.sm }}>
                    <Texto t={t}>{plural(porComprar, 'artigo na lista', 'artigos na lista')}</Texto>
                    {dia ? <Nota t={t}>{dayLabel(dia).replace('Hoje · ', '')}{loja ? ` · ${loja}` : ''}</Nota> : null}
                  </View>
                  <Icon name="caretRight" size={16} color={t.text3} />
                </Linha>
              ) : null}
            </Seccao>,
          ]} />
      )}
      <TarefasMobile t={t} user={user} soFolhas pedido={pedidoT} />
      <AgendaMobile t={t} user={user} soFolhas pedido={pedidoA} />
    </>
  );
}

// ── Dinheiro ─────────────────────────────────────────────────────────────────
function DinheiroDesktop({ t, user, onEquip }) {
  const st = useStore();
  const { s, envelopes, budget, spent, remaining, acerto, acertado, oNome, aoNome, metas, contasDoMes,
          extractoDoMesAberto, allEquip, isAdmin, mesAberto } = st;
  const [pedido, setPedido] = useState(null);
  const pedir = (folha, extra) => setPedido(pedidoDe(folha, extra));
  const rendimento = s.rendimento || 0;
  const semEnvelope = Math.max(0, rendimento - budget);
  const mes = s.monthName;
  const extracto = extractoDoMesAberto();
  const nMov = extracto ? extracto.movimentos.length : 0;
  const contas = contasDoMes();
  const porPagar = contas.filter(c => !c.paga);
  const pagas = contas.length - porPagar.length;
  const equip = allEquip();
  const aExpirar = equip.filter(e => { const d = warrantyDaysLeft(e); return d > 0 && d <= 90; }).length;
  const admin = isAdmin(user);
  // O ritmo: onde cada envelope devia estar hoje, se o mês se gastasse por igual.
  const ritmo = TODAY.d / diasDoMes();
  const corDoEnvelope = (f) => (f > 0.92 ? t.state.err : f > ritmo + 0.1 ? t.state.warn : t.accent);
  return (
    <>
      <Cabecalho t={t} sobre={`Conta conjunta · ${mesComAno(mes)}`} titulo="Dinheiro">
        {/* O mês no cabeçalho (09/12/2026, opção A de
            `design/dinheiro-tres-arranjos.dc.html`): fechar e abrir são AÇÕES
            do ecrã, e eram dois botões empilhados numa secção «Administração»
            no fundo da coluna lateral. Agora é UM botão, que muda com o estado
            do mês — «Fechar Novembro» com o mês aberto, «Abrir Dezembro» depois
            de fechado. Só para quem administra. */}
        {admin ? (mesAberto
          ? <BotaoFantasma t={t} label={`Fechar ${mes}`} icone="check" onPress={() => pedir('closeMonth')} />
          : <BotaoFantasma t={t} label={`Abrir ${mesSeguinte(mes)}`} onPress={() => pedir('openMonth')} />) : null}
        <BotaoFantasma t={t} label="Mover entre envelopes" icone="swap" onPress={() => pedir('mover')} />
        <BotaoPrincipal t={t} label="Registar despesa" onPress={() => pedir('despesa')} />
      </Cabecalho>
      {budget > 0 ? (
        <Resumo t={t} itens={[
          ['Disponível', EUR(remaining)],
          ['Gasto', `${EUR(spent)} de ${EUR(budget)}`],
          rendimento > 0 ? ['Por atribuir', EUR(semEnvelope)] : null,
        ]} />
      ) : null}
      {!envelopes.length ? (
        <Calmo t={t} titulo="O mês ainda não tem dinheiro atribuído."
          texto="Registe uma despesa, ou crie os envelopes em Gestão da Casa para dividir o que entra." />
      ) : null}
      <Pagina
        principal={<>
          <Seccao t={t} titulo="Envelopes" contagem={`dia ${TODAY.d} de ${diasDoMes()} · o traço é onde deviam estar hoje`}>
            {envelopes.map(e => {
              const f = e.limit > 0 ? e.used / e.limit : 0;
              const resta = e.limit - e.used;
              return (
                <Linha key={e.name} t={t}>
                  <View style={{ width: 168 }}><Texto t={t}>{e.name}</Texto></View>
                  <View style={{ flex: 1, minWidth: 96 }}><Barra t={t} cor={corDoEnvelope(f)} fracao={f} marca={ritmo} /></View>
                  <Nota t={t}>{EUR(e.used)} de {EUR(e.limit)}</Nota>
                  <Text style={{ width: 128, textAlign: 'right', fontFamily: FONT.display, fontSize: 14, fontWeight: '500',
                    color: f > 0.92 ? t.state.errTexto : t.text1 }}>{resta < 0 ? `excede ${EUR(-resta)}` : `resta ${EUR(resta)}`}</Text>
                </Linha>
              );
            })}
          </Seccao>
          <Seccao t={t} titulo="Contas Fixas por Pagar" contagem={porPagar.length}
            acao={<Ligacao t={t} label="Acrescentar conta fixa" onPress={() => pedir('novaConta')} />}>
            {porPagar.map(c => (
              <Linha key={c.id} t={t}>
                <Texto t={t} flex>{c.nome}</Texto>
                <Nota t={t}>{c.dias < 0 ? 'em atraso' : c.dias === 0 ? 'vence hoje' : `daqui a ${plural(c.dias, 'dia', 'dias')}`}</Nota>
                <Text style={{ width: 112, textAlign: 'right', fontFamily: FONT.display, fontSize: 14, fontWeight: '500', color: t.text1 }}>{EUR(c.valor)}</Text>
              </Linha>
            ))}
          </Seccao>
          {pagas || !contas.length ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm, marginTop: -S.lg }}>
              <Nota t={t}>{contas.length ? `${plural(pagas, 'conta fixa já paga', 'contas fixas já pagas')} este mês.` : 'Sem contas fixas.'}</Nota>
              {!contas.length ? <Ligacao t={t} label="Acrescentar a primeira" onPress={() => pedir('novaConta')} /> : null}
            </View>
          ) : null}
        </>}
        lateral={
          // Uma lista só, com o nome do mês por título e o valor à direita
          // (opção A). Eram quatro secções de UMA linha cada, cada uma com o
          // seu título e a sua régua — mais títulos do que conteúdo.
          <Seccao t={t} titulo={mes}
            acao={admin && metas.length ? <Ligacao t={t} label="Nova meta" onPress={() => pedir('novaMeta')} /> : null}>
            <Valor t={t} rotulo="Contas entre nós"
              valor={acertado ? 'Tudo acertado' : `${oNome(acerto.devedor)} deve ${EUR(acerto.valor)}`}
              onPress={acertado ? null : () => pedir('settle')} acao="Acertar contas" />
            <Valor t={t} rotulo="Extracto" valor={plural(nMov, 'movimento', 'movimentos')}
              onPress={() => pedir('extracto')} acao="Ver o extracto" />
            {metas.map(g => (
              <Valor key={g.id} t={t} rotulo={g.name || g.nome}
                valor={`${EUR(Number(g.at) || 0)} de ${EUR(Number(g.of) || 0)}`} />
            ))}
            {!metas.length && admin ? (
              <Valor t={t} rotulo="Metas" valor="Sem metas" onPress={() => pedir('novaMeta')} acao="Acrescentar uma meta" />
            ) : null}
            {equip.length ? (
              <Valor t={t} rotulo="Equipamentos"
                valor={aExpirar ? `${equip.length} · ${plural(aExpirar, 'garantia a expirar', 'garantias a expirar')}` : String(equip.length)}
                onPress={() => onEquip()} acao="Ver os equipamentos" />
            ) : null}
          </Seccao>
        } />
      <DinheiroMobile t={t} user={user} onEquip={onEquip} soFolhas pedido={pedido} />
    </>
  );
}

// ── O Painel ─────────────────────────────────────────────────────────────────
//
// 10/12/2026, 1.21.0: «implementa o D» — o desenho «O mês» de
// `design/dashboard-cinco-desenhos.dc.html`, numa página nova do menu lateral,
// entre o Início e o Dinheiro (decisão do dono da casa). Só no desktop: abaixo
// dos 1200 px o separador `painel` cai no Dinheiro (ver `App.jsx`).
//
// O dinheiro do mês num relance: o disponível em grande, o ritmo do gasto, os
// envelopes com o total, e ao lado as metas, as contas entre os dois e o que
// é de hoje. Cada número é uma soma do que a página mostra: o total dos
// envelopes é a soma das linhas por cima dele (`spent` e `budget` são-no).
function PainelDesktop({ t, user, onAbrir }) {
  const st = useStore();
  const { s, envelopes, budget, spent, remaining, acerto, acertado, oNome, metas, isAdmin,
          extractoDoMesAberto, allEvents, allTasks, membros } = st;
  const [pedido, setPedido] = useState(null);
  const pedir = (folha, extra) => setPedido(pedidoDe(folha, extra));
  const mes = s.monthName;
  const admin = isAdmin(user);
  const dias = diasDoMes();
  const ritmo = TODAY.d / dias;
  const corDoEnvelope = (f) => (f > 0.92 ? t.state.err : f > ritmo + 0.1 ? t.state.warn : t.accent);

  // O gasto acumulado, dia a dia, das despesas DATADAS do extracto. Sem elas
  // (sem servidor) não há gráfico — ver `GraficoDoRitmo`.
  const prefixo = `${TODAY.y}-${String(TODAY.m + 1).padStart(2, '0')}-`;
  const extracto = extractoDoMesAberto();
  const despesas = (extracto ? extracto.movimentos : [])
    .filter(m => m.especie === 'despesa' && String(m.data || '').startsWith(prefixo));
  const porDia = Array(TODAY.d).fill(0);
  despesas.forEach(m => {
    const d = Number(String(m.data).slice(8, 10));
    if (d >= 1 && d <= TODAY.d) porDia[d - 1] += -(Number(m.valor) || 0);
  });
  let soma = 0;
  const serie = porDia.map(v => (soma = Math.round((soma + v) * 100) / 100));

  const hojeEventos = allEvents().filter(e => e.day === TODAY_KEY && podeVerEvento(e, user, membros))
    .sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const hojeTarefas = allTasks().filter(x => x.today && !st.estadoDaTarefa(x).arquivada
    && !s.done[x.id] && !st.estadoDaTarefa(x).concluida);

  return (
    <>
      <Cabecalho t={t} sobre={`Conta conjunta · ${mesComAno(mes)}`} titulo="Painel">
        <BotaoFantasma t={t} label="Mover entre envelopes" icone="swap" onPress={() => pedir('mover')} />
        <BotaoPrincipal t={t} label="Registar despesa" onPress={() => pedir('despesa')} />
      </Cabecalho>
      {!envelopes.length || !(budget > 0) ? (
        <Calmo t={t} titulo="O mês ainda não tem dinheiro atribuído."
          texto="Registe uma despesa, ou crie os envelopes em Gestão da Casa para dividir o que entra." />
      ) : (
        <Pagina
          principal={<>
            <View style={{ gap: S.xs }}>
              <Text style={{ fontFamily: FONT.ui, fontSize: 14, color: t.text3 }}>Disponível em {mes}</Text>
              <Text style={{ fontFamily: FONT.display, fontSize: 44, fontWeight: '500', color: remaining < 0 ? t.state.errTexto : t.text1 }}>{EUR(remaining)}</Text>
              <Text style={{ fontFamily: FONT.ui, fontSize: 14, color: t.text3 }}>
                gasto {EUR(spent)} de {EUR(budget)} · dia {TODAY.d} de {dias} · {plural(dias - TODAY.d, 'dia por andar', 'dias por andar')}
              </Text>
            </View>
            <View>
              <Sec t={t} titulo="O ritmo do gasto" />
              {despesas.length ? (
                <GraficoDoRitmo t={t} serie={serie} dias={dias} orcamento={budget} mes={TODAY.m} />
              ) : (
                <View style={{ paddingVertical: S.md }}>
                  {/* Um `Text` que parte, e não a `Nota`: a `Nota` é de uma
                      linha e cortava a frase a meio («…em cada envelope, ma…»). */}
                  <Text style={{ fontFamily: FONT.ui, fontSize: 13, lineHeight: 20, color: t.text3 }}>
                    O ritmo dia a dia aparece com o servidor da casa ligado: sem ele, a app sabe quanto se gastou em cada envelope, mas não em que dia.
                  </Text>
                </View>
              )}
            </View>
            <Seccao t={t} titulo="Envelopes" contagem={`dia ${TODAY.d} de ${dias} · o traço é onde deviam estar hoje`}>
              {envelopes.map(e => {
                const f = e.limit > 0 ? e.used / e.limit : 0;
                const resta = e.limit - e.used;
                return (
                  <Linha key={e.name} t={t}>
                    <View style={{ width: 168 }}><Texto t={t}>{e.name}</Texto></View>
                    <View style={{ flex: 1, minWidth: 96 }}><Barra t={t} cor={corDoEnvelope(f)} fracao={f} marca={ritmo} /></View>
                    <View style={{ width: 176, alignItems: 'flex-end' }}><Nota t={t}>{EUR(e.used)} de {EUR(e.limit)}</Nota></View>
                    <Text style={{ width: 128, textAlign: 'right', fontFamily: FONT.display, fontSize: 14, fontWeight: '500',
                      color: f > 0.92 ? t.state.errTexto : t.text1 }}>{resta < 0 ? `excede ${EUR(-resta)}` : `resta ${EUR(resta)}`}</Text>
                  </Linha>
                );
              })}
              <Linha t={t}>
                <View style={{ flex: 1 }}><Text style={{ fontFamily: FONT.display, fontSize: 15, fontWeight: '500', color: t.text1 }}>Total</Text></View>
                <Text style={{ width: 176, textAlign: 'right', fontFamily: FONT.display, fontSize: 14, fontWeight: '500', color: t.text1 }}>{EUR(spent)} de {EUR(budget)}</Text>
                <Text style={{ width: 128, textAlign: 'right', fontFamily: FONT.display, fontSize: 14, fontWeight: '500',
                  color: remaining < 0 ? t.state.errTexto : t.text1 }}>{remaining < 0 ? `excede ${EUR(-remaining)}` : `resta ${EUR(remaining)}`}</Text>
              </Linha>
            </Seccao>
          </>}
          lateral={<>
            <Seccao t={t} titulo="Metas"
              acao={admin ? <Ligacao t={t} label="Nova meta" onPress={() => pedir('novaMeta')} /> : null}>
              {metas.map(g => {
                const junto = Number(g.at) || 0, alvo = Number(g.of) || 0;
                return (
                  <View key={g.id} style={{ paddingVertical: S.md, gap: S.sm, borderBottomWidth: 1, borderBottomColor: t.divider }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
                      <Texto t={t} flex>{g.name || g.nome}</Texto>
                      <Nota t={t}>{EUR(junto)} de {EUR(alvo)}</Nota>
                    </View>
                    <Barra t={t} cor={t.accent} fracao={alvo > 0 ? junto / alvo : 0} />
                  </View>
                );
              })}
              {!metas.length ? (
                <View style={{ paddingVertical: S.md }}><Nota t={t}>Sem metas.</Nota></View>
              ) : null}
            </Seccao>
            <Seccao t={t} titulo="Contas entre nós">
              <Valor t={t} rotulo={acertado ? 'Tudo acertado' : `${oNome(acerto.devedor)} deve`}
                valor={acertado ? '' : EUR(acerto.valor)}
                onPress={acertado ? null : () => pedir('settle')} acao="Acertar contas" />
            </Seccao>
            <Seccao t={t} titulo="Hoje">
              {hojeTarefas.map(x => (
                <Linha key={x.id} t={t} onPress={() => onAbrir('tarefas', x.id)} label={`Abrir ${x.title}`}>
                  <Pessoa t={t} nome={x.who} membros={membros} />
                  <Texto t={t} flex>{x.title}</Texto>
                </Linha>
              ))}
              {hojeEventos.map(e => (
                <Linha key={e.id} t={t} onPress={() => onAbrir('agenda', e.id)} label={`Abrir ${e.title}`}>
                  <Text style={{ width: 44, fontFamily: FONT.ui, fontSize: 13, color: t.text3 }}>{evTime(e.time) || 'Dia todo'}</Text>
                  <Texto t={t} flex>{e.title}</Texto>
                </Linha>
              ))}
            </Seccao>
          </>} />
      )}
      <DinheiroMobile t={t} user={user} soFolhas pedido={pedido} />
    </>
  );
}

// ── Tarefas ──────────────────────────────────────────────────────────────────
// Os grupos de urgência são títulos, na cor da urgência (INVARIANTE #6: a
// urgência manda na ordem). Sem páginas: o ecrã é largo e a lista é da casa.
const GRUPOS = [
  { u: 0, titulo: 'Urgentes', cor: (t) => t.state.errTexto },
  { u: 1, titulo: 'Normais', cor: (t) => t.state.warnTexto },
  { u: 2, titulo: 'Sem Pressa', cor: (t) => t.text3 },
];
function TarefasDesktop({ t, user, abrirInicial, quem }) {
  const st = useStore();
  const { s, allTasks, estadoDaTarefa, membros } = st;
  const [arquivo, setArquivo] = useState(false);
  const [pedido, setPedido] = useState(null);
  const [abrir, setAbrir] = useState(null);
  const abrirTarefa = (id) => { setAbrir(null); setTimeout(() => setAbrir(id), 0); };
  const todas = allTasks();
  const ativas = todas.filter(x => !estadoDaTarefa(x).arquivada);
  const arquivadas = todas.filter(x => estadoDaTarefa(x).arquivada);
  const doFiltro = (l) => (quem ? l.filter(x => x.who === quem) : l);
  const lista = doFiltro(arquivo ? arquivadas : ativas);
  const nArquivo = doFiltro(arquivadas).length;
  const semana = semanaDeHoje();
  const feita = (x) => !!s.done[x.id] || estadoDaTarefa(x).concluida;
  const linha = (x) => (
    <Linha key={x.id} t={t}>
      <Marca t={t} feita={feita(x)} onPress={() => st.tapTask(x.id, false)} label={`Marcar ${x.title}`} />
      <Pressable onPress={() => abrirTarefa(x.id)} accessibilityRole="button" accessibilityLabel={`Gerir ${x.title}`}
        style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
        <Texto t={t} fraco={feita(x)} riscado={feita(x)}>{x.title}</Texto>
      </Pressable>
      {x.today && !feita(x) ? <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.actFg }}>hoje</Text> : null}
      <View style={{ width: 136 }}><Nota t={t}>{x.recur || 'Uma vez'}</Nota></View>
      <View style={{ width: 120, flexDirection: 'row', alignItems: 'center', gap: S.md }}>
        <Pessoa t={t} nome={x.who} membros={membros} />
        <Text numberOfLines={1} style={{ flex: 1, fontFamily: FONT.body, fontSize: 14, color: t.text2 }}>{x.who || '—'}</Text>
      </View>
    </Linha>
  );
  return (
    <>
      <Cabecalho t={t} sobre={`${semana.curta} · rotinas e tarefas`}
        titulo={`${arquivo ? 'Arquivo' : 'Tarefas'}${quem ? ` · ${quem}` : ''}`}>
        <BotaoPrincipal t={t} label="Nova tarefa" onPress={() => setPedido(pedidoDe('nova'))} />
      </Cabecalho>
      {arquivo ? (
        <Seccao t={t} titulo="Arquivo" contagem={lista.length}
          acao={<Ligacao t={t} label="Voltar às tarefas" onPress={() => setArquivo(false)} />}>
          {lista.map(linha)}
        </Seccao>
      ) : GRUPOS.map(g => {
        const doGrupo = lista.filter(x => (URG[x.urgency] ? x.urgency : 1) === g.u);
        return (
          <Seccao key={g.u} t={t} titulo={g.titulo} cor={g.cor(t)} contagem={doGrupo.filter(x => !feita(x)).length}>
            {doGrupo.map(linha)}
          </Seccao>
        );
      })}
      {!lista.length ? (
        <Calmo t={t} titulo={arquivo ? 'O arquivo está vazio.' : quem ? `${quem} não tem tarefas.` : 'Sem tarefas.'}
          texto={arquivo || quem ? null : 'Uma tarefa nova aparece no grupo da sua urgência.'} />
      ) : null}
      {!arquivo && nArquivo ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
          <Nota t={t}>{plural(nArquivo, 'tarefa no arquivo', 'tarefas no arquivo')} ·</Nota>
          <Ligacao t={t} label="Ver o arquivo" onPress={() => setArquivo(true)} />
        </View>
      ) : null}
      <TarefasMobile t={t} user={user} soFolhas pedido={pedido} abrir={abrir || abrirInicial} />
    </>
  );
}

// ── Compras ──────────────────────────────────────────────────────────────────
// A caixa de entrada rápida: ver `lerEntradaRapida`.
function ComprasDesktop({ t, user, go, onModoCompras, onIda }) {
  const st = useStore();
  const { s, allItems, envelopes, membros, precoDe, marcarArtigo, corredores, criarArtigo } = st;
  const [pedido, setPedido] = useState(null);
  const [entrada, setEntrada] = useState('');
  const pedir = (folha, extra) => setPedido(pedidoDe(folha, extra));
  const itens = allItems();
  const estado = (i) => s.status[i.id] || (i.real ? 'done' : 'open');
  const feitos = itens.filter(i => estado(i) === 'done');
  const loja = st.lojaDoPlano();
  const estimativa = itens.filter(i => estado(i) !== 'done').reduce((a, i) => a + precoDe(i, loja).valor, 0);
  const mercearia = envelopes.find(e => e.name === 'Mercearia');
  const nAdultos = Object.values(membros).filter(m => !m.kid).length;
  const semana = semanaDeHoje();
  const plano = s.shopPlan || {};
  const dia = st.diaDoPlano();
  const acrescentar = () => {
    const a = lerEntradaRapida(entrada, corredores);
    if (!a || !a.label) return;
    criarArtigo({ label: a.label, section: a.section, est: 0, staple: false, by: user, vis: 'familia' });
    setEntrada('');
  };
  const grupos = [...corredores.map(sec => [sec, itens.filter(i => i.s === sec)]),
    ['Sem corredor', itens.filter(i => !corredores.includes(i.s))]].filter(([, l]) => l.length);
  return (
    <>
      <Cabecalho t={t} sobre={`${semana.curta} · ${nAdultos === 1 ? 'só um adulto na casa' : `partilhada com ${plural(nAdultos, 'adulto', 'adultos')}`}`} titulo="Lista de Compras">
        <BotaoFantasma t={t} label="Novo artigo" onPress={() => pedir('novo')} />
        {itens.length - feitos.length ? <BotaoPrincipal t={t} label="Iniciar compras na loja" icone="fileDone" onPress={onModoCompras} /> : null}
      </Cabecalho>
      <Resumo t={t} itens={[
        ['Por comprar', plural(itens.length - feitos.length, 'artigo', 'artigos')],
        itens.length - feitos.length ? ['Estimativa', `~ ${EUR(estimativa)}`] : null,
        mercearia ? ['Envelope Mercearia', EUR(mercearia.limit - mercearia.used)] : null,
      ]} />
      <Pagina
        principal={<>
          <View style={{ minHeight: 48, borderRadius: R_INNER, borderWidth: 1.5, borderColor: t.actBrd, backgroundColor: t.surface,
            flexDirection: 'row', alignItems: 'center', gap: S.md, paddingHorizontal: S.lg }}>
            <Icon name="plus" size={18} color={t.titulo} />
            <TextInput value={entrada} onChangeText={setEntrada} onSubmitEditing={acrescentar} blurOnSubmit={false}
              accessibilityLabel="Acrescentar um artigo à lista" placeholder="Acrescentar — por exemplo: iogurtes laticínios"
              placeholderTextColor={t.text3} returnKeyType="done"
              style={{ flex: 1, minWidth: 0, minHeight: 44, fontFamily: FONT.body, fontSize: 15, color: t.text1, outlineStyle: 'none' }} />
            <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>Enter</Text>
          </View>
          {grupos.map(([sec, linhas]) => (
            <Seccao key={sec} t={t} titulo={sec} contagem={linhas.filter(i => estado(i) !== 'done').length}>
              {linhas.map(i => {
                const feito = estado(i) === 'done';
                return (
                  <Linha key={i.id} t={t}>
                    <Marca t={t} feita={feito} onPress={() => marcarArtigo(i.id, 'done')} label={`Marcar ${i.label}`} />
                    <Pressable onPress={() => pedir('gerir', { id: i.id })} accessibilityRole="button" accessibilityLabel={`Gerir ${i.label}`}
                      style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: S.md + S.xs, opacity: pressed ? 0.6 : 1 })}>
                      <Texto t={t} fraco={feito} riscado={feito}>{i.label}</Texto>
                      {i.by ? <Nota t={t}>{i.by}</Nota> : null}
                    </Pressable>
                    <Text style={{ fontFamily: FONT.body, fontSize: 14, color: t.text2 }}>~ {EUR(precoDe(i, loja).valor)}</Text>
                  </Linha>
                );
              })}
            </Seccao>
          ))}
          {!itens.length ? <Calmo t={t} titulo="A lista está vazia." texto="Escreva acima o que falta em casa, e carregue em Enter." /> : null}
        </>}
        lateral={[
          <Seccao key="i" t={t} titulo="Ida às Compras" acao={<Ligacao t={t} label="Alterar" onPress={onIda} />}>
            <Linha t={t}>
              <Texto t={t} flex fraco={!dia}>{dia ? dayLabel(dia).replace('Hoje · ', '') : 'Sem dia marcado'}</Texto>
            </Linha>
            <Linha t={t}>
              <Texto t={t} flex fraco={!loja}>{loja || 'Loja por escolher'}</Texto>
              {plano.who ? <Pessoa t={t} nome={plano.who} membros={membros} /> : null}
            </Linha>
          </Seccao>,
          mercearia ? (
            <Seccao key="m" t={t} titulo="Envelope Mercearia" acao={<Ligacao t={t} label="Ver" onPress={() => go('dinheiro')} />}>
              <Linha t={t}>
                <View style={{ flex: 1 }}>
                  <Barra t={t} cor={t.accent} fracao={mercearia.limit > 0 ? mercearia.used / mercearia.limit : 0} />
                </View>
                <Nota t={t}>resta {EUR(mercearia.limit - mercearia.used)}</Nota>
              </Linha>
            </Seccao>
          ) : null,
          <Seccao key="p" t={t} titulo="Partilhar a Lista">
            <Linha t={t} onPress={() => pedir('partilhar')} label="Criar um endereço só de leitura">
              <Texto t={t} flex tamanho={14}>Um endereço só de leitura, por uma hora</Texto>
              <Icon name="caretRight" size={16} color={t.text3} />
            </Linha>
          </Seccao>,
        ]} />
      <ComprasMobile t={t} user={user} soFolhas pedido={pedido} onModoCompras={onModoCompras} onIda={onIda} />
    </>
  );
}

// ── Agenda ───────────────────────────────────────────────────────────────────
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const vaiAo = (e, quem) => !quem || e.owner === quem || String(e.who || '').split(/,\s*|\s+e\s+/).includes(quem);
function AgendaDesktop({ t, user, abrirImportar, onImportarAberto, abrirInicial, quem }) {
  const st = useStore();
  const { allEvents, membros } = st;
  const [deslocamento, setDeslocamento] = useState(0);   // semanas a partir desta
  const [pedido, setPedido] = useState(null);
  const [abrir, setAbrir] = useState(null);
  const abrirEvento = (id) => { setAbrir(null); setTimeout(() => setAbrir(id), 0); };
  const hoje = new Date(TODAY.y, TODAY.m, TODAY.d);
  const seg = new Date(hoje); seg.setDate(hoje.getDate() - ((hoje.getDay() + 6) % 7) + deslocamento * 7);
  const dias = Array.from({ length: 7 }, (_, k) => { const d = new Date(seg); d.setDate(seg.getDate() + k); return d; });
  const chave = (d) => dkey(d.getFullYear(), d.getMonth(), d.getDate());
  const visiveis = allEvents().filter(e => podeVerEvento(e, user, membros) && vaiAo(e, quem));
  const doDia = (k) => visiveis.filter(e => e.day === k).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const fim = dias[6];
  const intervalo = seg.getMonth() === fim.getMonth()
    ? `${seg.getDate()} – ${fim.getDate()} de ${MESES[fim.getMonth()]} de ${fim.getFullYear()}`
    : `${seg.getDate()} de ${MESES[seg.getMonth()]} – ${fim.getDate()} de ${MESES[fim.getMonth()]} de ${fim.getFullYear()}`;
  const nomeDoDia = (d) => `${WD_SHORT[(d.getDay() + 6) % 7]} ${d.getDate()}`;
  const comEventos = dias.filter(d => doDia(chave(d)).length);
  const livres = dias.filter(d => !doDia(chave(d)).length);
  const daSemana = dias.reduce((a, d) => a.concat(doDia(chave(d))), []);
  const porPessoa = Object.keys(membros).map(n => [n, daSemana.filter(e => e.owner === n).length]);
  return (
    <>
      <Cabecalho t={t} sobre={intervalo} titulo={`Agenda${quem ? ` · ${quem}` : ''}`}>
        <BotaoFantasma t={t} so label="Semana anterior" icone="caretLeft" onPress={() => setDeslocamento(d => d - 1)} />
        <BotaoFantasma t={t} so label="Semana seguinte" icone="caretRight" onPress={() => setDeslocamento(d => d + 1)} />
        {deslocamento !== 0 ? <BotaoFantasma t={t} label="Esta semana" icone={null} onPress={() => setDeslocamento(0)} /> : null}
        <BotaoPrincipal t={t} label="Agendar evento" onPress={() => setPedido(pedidoDe('novo', { dia: TODAY_KEY }))} />
      </Cabecalho>
      <Pagina
        principal={<>
          {comEventos.map(d => {
            const k = chave(d);
            const ehHoje = k === TODAY_KEY;
            return (
              <Seccao key={k} t={t} titulo={`${nomeDoDia(d)}${ehHoje ? ' · hoje' : ''}`} cor={ehHoje ? t.actFg : t.text1}
                contagem={doDia(k).length}
                acao={<Ligacao t={t} label={`Agendar ${nomeDoDia(d)}`} onPress={() => setPedido(pedidoDe('novo', { dia: k }))} />}>
                {doDia(k).map(e => (
                  <Linha key={e.id} t={t} onPress={() => abrirEvento(e.id)} label={`Abrir ${e.title}`}>
                    <Text style={{ width: 52, fontFamily: FONT.ui, fontSize: 13, color: t.text3 }}>{evTime(e.time) || 'Dia todo'}</Text>
                    <View style={{ width: S.xs, height: 22, borderRadius: R.sm, backgroundColor: corDoMembro(e.owner, membros[e.owner]?.cor) }} />
                    <Texto t={t} flex>{e.title}</Texto>
                    {e.who ? <Nota t={t}>{e.who}</Nota> : null}
                    <Pessoa t={t} nome={e.owner} membros={membros} />
                  </Linha>
                ))}
              </Seccao>
            );
          })}
          {!comEventos.length ? (
            <Calmo t={t} titulo="Semana livre." texto={`Nada agendado de ${intervalo}${quem ? ` para ${quem}` : ''}.`} />
          ) : livres.length ? (
            <Nota t={t}>Sem nada: {livres.map(nomeDoDia).join(', ')}.</Nota>
          ) : null}
        </>}
        lateral={[
          <Seccao key="c" t={t} titulo="Calendários" contagem="esta semana">
            {porPessoa.map(([n, c]) => (
              <Linha key={n} t={t}>
                <View style={{ width: 12, height: 12, borderRadius: R.pill, backgroundColor: corDoMembro(n, membros[n]?.cor) }} />
                <Texto t={t} flex tamanho={14}>{n}</Texto>
                <Nota t={t}>{c ? plural(c, 'evento', 'eventos') : '—'}</Nota>
              </Linha>
            ))}
          </Seccao>,
          <Seccao key="g" t={t} titulo="Google Calendar">
            <Linha t={t} onPress={() => setPedido(pedidoDe('importar'))} label="Importar do Google">
              <Texto t={t} flex tamanho={14}>Importar do Google</Texto>
              <Icon name="caretRight" size={16} color={t.text3} />
            </Linha>
          </Seccao>,
        ]} />
      <AgendaMobile t={t} user={user} soFolhas pedido={pedido} abrir={abrir || abrirInicial}
        abrirImportar={abrirImportar} onImportarAberto={onImportarAberto} />
    </>
  );
}

// ── A casca ──────────────────────────────────────────────────────────────────
// `vista`: uma vista de ecrã inteiro aberta (Saúde, Equipamentos, Gestão…) —
// desenha-se no lugar do conteúdo, até 760 de largura (1120 se for `largo`).
// `resultados`: a pesquisa, quando há texto escrito no campo do Início.
export default function DesktopShell(props) {
  const { t, user, tab, irPara, vista, caminho, membros, nomeDaCasa, onPerfil, pesquisa, resultados, sobreposicoes } = props;
  const st = useStore();
  // O «Quem» do menu lateral: filtra as Tarefas e a Agenda.
  const [quem, setQuem] = useState(null);
  const ecras = {
    inicio: () => <InicioDesktop {...props} go={irPara} />,
    painel: () => <PainelDesktop {...props} />,
    dinheiro: () => <DinheiroDesktop {...props} />,
    tarefas: () => <TarefasDesktop {...props} quem={quem} />,
    compras: () => <ComprasDesktop {...props} go={irPara} />,
    agenda: () => <AgendaDesktop {...props} quem={quem} />,
  };
  // As contagens do menu — o que está por fazer em cada área, e mais nada.
  const ativas = st.allTasks().filter(x => !st.estadoDaTarefa(x).arquivada
    && !st.s.done[x.id] && !st.estadoDaTarefa(x).concluida);
  const needs = precisaDeSi(st, t, { user, go: irPara, onEquip: props.onEquip, onFicha: props.onFicha, onSaude: props.onSaude,
    agendaPorLigar: props.agendaPorLigar, onLigarAgenda: props.onLigarAgenda });
  const contagens = {
    inicio: needs.length || '',
    tarefas: (quem ? ativas.filter(x => x.who === quem) : ativas).length || '',
    compras: st.allItems().filter(i => (st.s.status[i.id] || (i.real ? 'done' : 'open')) !== 'done').length || '',
    agenda: st.allEvents().filter(e => e.day === TODAY_KEY && podeVerEvento(e, user, membros) && vaiAo(e, quem)).length || '',
  };
  const pessoas = Object.keys(membros).map(nome => ({ nome, n: ativas.filter(x => x.who === nome).length }))
    .filter(p => p.n || p.nome === quem);
  // O caminho desta página — o mesmo que as folhas abertas sobre ela continuam
  // (`CaminhoDaPagina`, lido pela `Sheet`). O Início é a raiz de tudo.
  const inicio = { chave: 'inicio', titulo: 'Início', ir: () => irPara('inicio') };
  const filtro = quem && FILTRAM_POR_PESSOA.includes(tab) ? ` · ${quem}` : '';
  const separador = tab === 'inicio' ? [inicio] : [inicio, { chave: tab, titulo: rotuloDoSeparador(tab) + filtro, ir: () => irPara(tab) }];
  const passos = vista ? [...separador, ...(caminho || [])]
    : tab === 'inicio' && pesquisa ? [inicio, { chave: 'pesquisa', titulo: `Pesquisa: «${pesquisa}»` }]
    : separador;
  return (
    <CaminhoDaPagina.Provider value={passos}>
    {/* Os botões compactos (10/12/2026): tudo o que está dentro desta casca —
        páginas, folhas, diálogos — desenha os botões com 36 e o alvo de 44.
        Ver `src/densidade.js`. */}
    <Compacto.Provider value>
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: t.page, height: '100vh' }}>
      <MenuLateral t={t} tab={tab} irPara={irPara} nomeDaCasa={nomeDaCasa} membros={membros}
        user={user} onPerfil={onPerfil} contagens={contagens} pessoas={pessoas} quem={quem} setQuem={setQuem} />
      {/* A marca de água (10/12/2026, «põe o logo no background com
          transparência»): a mesma do telemóvel — `MarcaDeAgua`, a 5 %, a cores
          e com o telhado na tinta do texto —, maior, ao centro da área de
          conteúdo e PARADA atrás do scroll. É o primeiro filho, sem toque. */}
      <View style={{ flex: 1 }}>
        <MarcaDeAgua t={t} tamanho={440} />
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: S.lg, paddingHorizontal: S.xl * 2, paddingBottom: S.xl * 2 }}>
          <View style={{ width: '100%', maxWidth: 1120, alignSelf: 'center', gap: S.xl }}>
            <View style={{ marginBottom: -S.lg }}><Migalhas t={t} passos={passos} /></View>
            {vista ? (
              <>
                <View style={{ gap: 2 }}>
                  <Text style={{ fontFamily: FONT.display, fontSize: 28, fontWeight: '500', color: t.text1 }}>{vista.titulo}</Text>
                  <Text style={{ fontFamily: FONT.ui, fontSize: 13, color: t.text3 }}>{vista.sub()}</Text>
                </View>
                <View style={{ width: '100%', maxWidth: vista.largo ? 1120 : 760, gap: S.xl }}>{vista.render()}</View>
              </>
            ) : tab === 'inicio' && pesquisa ? (
              <>
                {ecras.inicio()}
                <View style={{ maxWidth: 760, gap: S.lg }}>{resultados}</View>
              </>
            ) : (ecras[tab] || ecras.inicio)()}
          </View>
        </ScrollView>
      </View>
      {sobreposicoes}
    </View>
    </Compacto.Provider>
    </CaminhoDaPagina.Provider>
  );
}
