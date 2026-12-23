import React, { useState, useRef, useEffect } from 'react';
import { View, Text, Pressable, ScrollView, TextInput, useWindowDimensions } from 'react-native';
import { useStore, podeVerEvento } from '../store';
import { FONT, R, S, corDoMembro } from '../theme';
import { EUR, MONTHS, plural, evTime, dayLabel, TODAY, TODAY_KEY, semanaDeHoje, mesComAno, mesSeguinte,
         dkey, WD_SHORT, warrantyDaysLeft, agoraNaApp } from '../format';
import Icon from '../Icon';
import { Avatar, avatarDe, MarcaDeAgua, Folga, Segmented } from '../ui';
import { Compacto, VISIVEL } from '../densidade';
import { podeGastarHoje, RAIO_LINHA } from '../visual-novo';
import { precisaDeSi } from '../screens/Inicio';
import Migalhas, { CaminhoDaPagina } from './Migalhas';
import { Cabecalho, ItemDoMenu, MarcaDoMenu } from './PecasDoMenu';
import { lerEntradaRapida } from './entradaRapida';
import { SEM_CORREDOR, NOME_SEM_CORREDOR } from '../data';
import { sugestoes, existe, quandoFoi } from '../artigos-da-casa';
import { estadoDoArtigo, daIda, porApanhar } from '../compras-estado';
import GraficoDoRitmo from './GraficoDoRitmo';
import { grelhaDoMes, semanasEntre, dataDaChave, mesesEntre, listaDoMes } from './mesDaAgenda';
import DinheiroMobile from '../screens/Dinheiro';
import TarefasMobile, { URG } from '../screens/Tarefas';
import { contaDosPassos } from '../sheets/PartesDaTarefa';
import ComprasMobile, { textoDoMaisBarato } from '../screens/Compras';
import { maisBaratoNaLista } from '../produtos-e-precos';
import AgendaMobile from '../screens/Agenda';
import { anoDoIrs } from '../sheets/IrsDoAno';
import RevisaoDaSemana from '../sheets/RevisaoDaSemana';
import AvisoDeAniversario from '../sheets/AvisoDeAniversario';
import { prazoDoIrs } from '../fatura-qr';

// ── A versão desktop (08/12/2026) ────────────────────────────────────────────
//
// Só a partir de 1200 px no navegador — abaixo disso nada daqui se desenha
// (`useIsDesktop`). Um menu lateral fixo de 248 e o conteúdo ao centro: até
// 1120, e num ecrã maior cresce com a janela até 1680 (`larguraDoConteudo`).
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
// `so`: só o ícone, num quadrado de 36 (o nome fica no `accessibilityLabel`
// e no `title`, que o navegador mostra ao passar o rato).
const BotaoPrincipal = ({ t, label, icone = 'plus', onPress, so }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} title={so ? label : undefined}
    style={({ pressed }) => ({ minHeight: VISIVEL, minWidth: VISIVEL, paddingHorizontal: so ? 0 : S.lg, borderRadius: R_INNER, backgroundColor: t.accent,
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: S.sm, opacity: pressed ? 0.88 : 1 })}>
    <Folga lados={so} />
    {icone ? <Icon name={icone} size={so ? 18 : 16} color="#FFFFFF" /> : null}
    {so ? null : <Text style={{ fontFamily: FONT.display, fontSize: 14, fontWeight: '500', color: '#FFFFFF' }}>{label}</Text>}
  </Pressable>
);
const BotaoFantasma = ({ t, label, icone = 'plus', onPress, so }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} title={so ? label : undefined}
    style={({ pressed }) => ({ minHeight: VISIVEL, minWidth: VISIVEL, paddingHorizontal: so ? 0 : 14, borderRadius: R_INNER,
      backgroundColor: t.surface, borderWidth: 1, borderColor: t.border, flexDirection: 'row', alignItems: 'center',
      justifyContent: 'center', gap: S.sm, opacity: pressed ? 0.7 : 1 })}>
    <Folga lados={so} />
    {icone ? <Icon name={icone} size={16} color={t.text1} /> : null}
    {so ? null : <Text style={{ fontFamily: FONT.display, fontSize: 14, fontWeight: '500', color: t.text1 }}>{label}</Text>}
  </Pressable>
);
// O campo de pesquisa do cabeçalho (23/12/2026, 1.52.1). Mora na MESMA linha
// dos botões, e tinha 44 de altura contra os 36 deles: «não faz sentido na
// mesma linha teres objectos iguais ou semelhantes e de diferentes alturas».
// A caixa desenha-se com `VISIVEL`, como eles; o campo lá dentro continua a
// ter os 44 (INVARIANTE #5, `todo-campo-tem-44`) e sai 4 px por cima e por
// baixo do contorno, invisível — é a `Folga` dos botões, feita pelo próprio
// campo. Por isso a caixa não pode ter `overflow: 'hidden'`.
// Guarda: `__tests__/a-mesma-linha-tem-a-mesma-altura.test.js`.
//
// O mesmo campo serve o «Acrescentar» das Compras (1.55.0): `icone` e
// `largura` mudam, `onEnviar` é o Enter, `onSair` o Esc ou o foco perdido
// com o campo vazio, e `foco` abre-o já com o cursor lá dentro.
//
// E quando se pára de escrever (1.55.0, «deve aparecer um círculo preenchido
// no + à esquerda e permitir adicionar, o Enter também continua ativo»), o
// ícone passa a um círculo cheio com o «+» a branco, que acrescenta ao toque.
// Desenha-se com 26 dentro dos 36 da caixa; o alvo tem 44 e sai do contorno
// como o campo. O campo fica com o cursor depois de acrescentar.
const PAUSA_DA_ESCRITA = 400;
const LADO_DO_ENVIAR = 26;
const Pesquisa = ({ t, valor, onMudar, label, placeholder, icone = 'search', largura = 280, onEnviar, onSair, foco }) => {
  const campo = React.useRef(null);
  const [parado, setParado] = useState(false);
  const temTexto = !!(valor && valor.trim());
  React.useEffect(() => {
    setParado(false);
    if (!onEnviar || !temTexto) return undefined;
    const espera = setTimeout(() => setParado(true), PAUSA_DA_ESCRITA);
    return () => clearTimeout(espera);
  }, [valor]);
  const enviar = () => { if (!onEnviar) return; onEnviar(); if (campo.current) campo.current.focus(); };
  return (
  <View style={{ width: largura, height: VISIVEL, borderRadius: R_INNER, borderWidth: 1, borderColor: foco ? t.actBrd : t.border, backgroundColor: t.surface,
    flexDirection: 'row', alignItems: 'center', gap: S.md, paddingLeft: S.md + S.xs }}>
    {parado && temTexto ? (
      // 44 centrado onde estava o ícone de 16: -14 de cada lado deixa o campo no mesmo sítio
      <Pressable onPress={enviar} accessibilityRole="button" accessibilityLabel={`Acrescentar ${valor.trim()}`} title="Acrescentar (Enter)"
        style={({ pressed }) => ({ width: 44, height: 44, marginHorizontal: -14, marginVertical: -(44 - (VISIVEL - 2)) / 2,
          alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}>
        <View style={{ width: LADO_DO_ENVIAR, height: LADO_DO_ENVIAR, borderRadius: LADO_DO_ENVIAR / 2, backgroundColor: t.accent,
          alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={icone} size={16} color="#FFFFFF" />
        </View>
      </Pressable>
    ) : <Icon name={icone} size={16} color={foco ? t.titulo : t.text3} />}
    <TextInput ref={campo} value={valor || ''} onChangeText={onMudar} accessibilityLabel={label}
      placeholder={placeholder} placeholderTextColor={t.text3} autoFocus={!!foco}
      onSubmitEditing={onEnviar} blurOnSubmit={onEnviar ? false : undefined}
      onKeyPress={onSair ? (e) => { if (e.nativeEvent.key === 'Escape') onSair(); } : undefined}
      onBlur={onSair ? () => { if (!valor) onSair(); } : undefined}
      style={{ flex: 1, minWidth: 0, minHeight: 44, marginVertical: -(44 - (VISIVEL - 2)) / 2,  // -5: 34 por dentro do contorno, 44 de alvo
        paddingRight: S.md + S.xs, fontFamily: FONT.body, fontSize: 14, color: t.text1, outlineStyle: 'none' }} />
  </View>
  );
};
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
// `cor` é a borda da caixa por marcar — nas Tarefas, a cor do grupo de
// urgência onde a linha está (10/12/2026: «os retângulos devem ter a cor do
// texto que os identifica»). Marcada, é o acento cheio, como sempre.
const Marca = ({ t, feita, onPress, label, cor }) => (
  <Pressable onPress={onPress} accessibilityRole="checkbox" accessibilityState={{ checked: feita }} aria-checked={feita} accessibilityLabel={label}
    style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginHorizontal: -S.md }}>
    <View style={{ width: 20, height: 20, borderRadius: R.sm, borderWidth: 2, borderColor: feita ? t.accent : (cor || t.text3),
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


function MenuLateral({ t, tab, irPara, nomeDaCasa, membros, user, onPerfil, contagens, pessoas, quem, setQuem }) {
  return (
    <ScrollView style={{ width: 248, flexGrow: 0, height: '100vh', backgroundColor: t.surface, borderRightWidth: 1, borderRightColor: t.border }}
      contentContainerStyle={{ flexGrow: 1, paddingVertical: S.xl, paddingHorizontal: S.lg, gap: 2 }}>
      <MarcaDoMenu t={t} nomeDaCasa={nomeDaCasa} />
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
                         pesquisa, setPesquisa, pedidoDeLimpeza, onPedidoDeLimpeza }) {
  const st = useStore();
  const { s, remaining, budget, spent, acerto, acertado, oNome, aoNome, allEvents, allTasks, allItems, membros } = st;
  const [pedidoT, setPedidoT] = useState(null);
  const [pedidoA, setPedidoA] = useState(null);
  const hora = agoraNaApp().getHours();
  const saudacao = hora < 13 ? 'Bom dia' : hora < 20 ? 'Boa tarde' : 'Boa noite';
  const gastar = podeGastarHoje(remaining, TODAY);
  const [semana, setSemana] = useState(null);
  const [aniversario, setAniversario] = useState(null);
  const needs = precisaDeSi(st, t, { user, go, onEquip, onFicha, onSaude, agendaPorLigar, onLigarAgenda,
    pedidoDeLimpeza, onPedidoDeLimpeza,
    onAnoLetivo: (ano) => setPedidoA(pedidoDe('camadas', { ano })), onSemana: setSemana, onAniversario: setAniversario });
  const hoje = allEvents().filter(e => e.day === TODAY_KEY && podeVerEvento(e, user, membros))
    .sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const tarefas = allTasks().filter(x => x.today && !st.estadoDaTarefa(x).arquivada);
  const feita = (x) => !!s.done[x.id] || st.estadoDaTarefa(x).concluida;
  const porFazer = tarefas.filter(x => !feita(x));
  const itens = allItems();
  const porComprar = itens.filter(porApanhar(s.status)).length;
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
        <Pesquisa t={t} valor={pesquisa} onMudar={setPesquisa} label="Procurar na casa"
          placeholder="Pesquisar tarefas, despesas, eventos" />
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
      {semana ? <RevisaoDaSemana t={t} kid={semana} onClose={() => setSemana(null)} /> : null}
      {aniversario ? <AvisoDeAniversario t={t} user={user} aniversario={aniversario} onClose={() => setAniversario(null)} /> : null}
    </>
  );
}

// ── Dinheiro ─────────────────────────────────────────────────────────────────
function DinheiroDesktop({ t, user, onEquip, onGestao, pedirNoEcra }) {
  const st = useStore();
  const { s, envelopes, budget, spent, remaining, acerto, acertado, oNome, aoNome, metas, contasDoMes,
          extractoDoMesAberto, allEquip, isAdmin, mesAberto } = st;
  // As folhas pedem-se à raiz da app, onde o ecrã do telemóvel está montado
  // uma vez (1.52.0): é o que as deixa atravessar os 1200 px abertas. Sem
  // `pedirNoEcra` (uma prova que monte a casca sozinha), monta-as aqui.
  const [pedido, setPedidoLocal] = useState(null);
  const setPedido = pedirNoEcra || setPedidoLocal;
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
        {/* Ler uma fatura (21/12/2026): no computador, larga-se a fotografia. */}
        <BotaoFantasma t={t} label="Ler fatura" icone="codigoQr" onPress={() => pedir('fatura')} />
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
          {/* Os limites mudam-se na Gestão (1.45.0, opção B de
              design/o-que-falta-decidir.dc.html): a linha do envelope não é
              tocável, e a porta é esta — só para quem os pode mudar. */}
          <Seccao t={t} titulo="Envelopes" contagem={`dia ${TODAY.d} de ${diasDoMes()} · o traço é onde deviam estar hoje`}
            acao={admin && onGestao ? <Ligacao t={t} label="Alterar os limites" onPress={() => onGestao('envelopes')} /> : null}>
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
              onPress={acertado && !(s.despesasPartilhadas || []).length ? null : () => pedir('settle')} acao="Acertar contas" />
            <Valor t={t} rotulo="Extrato" valor={plural(nMov, 'movimento', 'movimentos')}
              onPress={() => pedir('extrato')} acao="Ver o extrato" />
            {/* O IRS do ano (21/12/2026), por pessoa — e, em fevereiro, o prazo. */}
            <Valor t={t} rotulo={`IRS de ${anoDoIrs()}`}
              valor={prazoDoIrs(TODAY) ? `até 25/02 · ${plural(prazoDoIrs(TODAY).dias, 'dia', 'dias')}` : 'por pessoa'}
              onPress={() => pedir('irs')} acao={`Ver o IRS de ${anoDoIrs()}`} />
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
      {pedirNoEcra ? null : <DinheiroMobile t={t} user={user} onEquip={onEquip} onGestao={onGestao} soFolhas pedido={pedido} />}
    </>
  );
}

// ── O Painel ─────────────────────────────────────────────────────────────────
//
// 10/12/2026, 1.22.0: «põe o gráfico e os envelopes a ocupar a largura toda e
// os círculos por baixo. O que aparece no gráfico vai rodando entre as
// diferentes partes, clicando numa seta ou no círculo» — o Semáforo (E) de
// `design/painel-cinco-visuais.dc.html`, com o PALCO de
// `design/painel-rotativo.dc.html`. Era (1.21.0) só o dinheiro do mês.
//
// Três andares, de cima para baixo (1.56.0: a faixa geral, que só dizia
// quantas áreas estavam urgentes, saiu, e os círculos subiram para o cimo):
//   1. os sete CÍRCULOS, um por área, na cor do estado, logo por baixo dos
//      botões. Tocar num círculo leva-o ao palco;
//   2. o PALCO, à largura toda, com UMA área de cada vez (o Dinheiro é o
//      disponível, o ritmo do gasto e os envelopes com o total — o que era o
//      Painel 1.21.0 inteiro);
//   3. as setas (← →, e as teclas).
//
// A ordem dos círculos é a da urgência (vermelho, âmbar, verde), e o palco
// abre no primeiro: abre no que precisa de si. A escolha guarda-se pela CHAVE
// da área e não pela posição — quando os dados mudam e a ordem se refaz, o
// palco não salta para outra área.
//
// ⚠ O estado de cada área sai das MESMAS funções da loja que o «Precisa de Si»
// usa (`garantiasAExpirar`, `receitasAExpirar`, `consultasProximas`,
// `contasAVencer`, `contratosARenovar`). A saúde passa pelo `viewer`
// (INVARIANTE #3): a lista não contém o que este membro não pode ver.
// ⚠ O palco tem uma altura MÍNIMA fixa, para os círculos não saltarem de sítio
// ao mudar de área.
// Só no desktop: abaixo dos 1200 px o separador `painel` cai no Dinheiro (ver
// `App.jsx`).
const ALTURA_DO_PALCO = 600;
const ORDEM_DO_ESTADO = { err: 0, warn: 1, ok: 2 };
const PALAVRA_DO_ESTADO = { err: 'Urgente', warn: 'Atenção', ok: 'Tudo bem' };
// O estado em três papéis, como no resto do tema: o anel (objeto gráfico), o
// texto e o fundo — um tom do próprio estado sobre a superfície, que serve nos
// dois aspetos (o `warnBg` do tema é opaco e claro, e no escuro acendia-se).
const corDoEstado = (t, est) => ({
  anel: t.state[est],
  texto: t.state[`${est}Texto`],
  fundo: `${t.state[est]}1F`,
});

// O gasto acumulado do mês, dia a dia, das despesas DATADAS do extracto. Sem
// elas (sem servidor) não há gráfico — ver `GraficoDoRitmo`.
function ritmoDoMes(st) {
  const prefixo = `${TODAY.y}-${String(TODAY.m + 1).padStart(2, '0')}-`;
  const extracto = st.extractoDoMesAberto();
  const despesas = (extracto ? extracto.movimentos : [])
    .filter(m => m.especie === 'despesa' && String(m.data || '').startsWith(prefixo));
  const porDia = Array(TODAY.d).fill(0);
  despesas.forEach(m => {
    const d = Number(String(m.data).slice(8, 10));
    if (d >= 1 && d <= TODAY.d) porDia[d - 1] += -(Number(m.valor) || 0);
  });
  let soma = 0;
  return { n: despesas.length, serie: porDia.map(v => (soma = Math.round((soma + v) * 100) / 100)) };
}

// As sete áreas: o estado de cada uma e a frase que o explica.
function areasDoPainel(st, user) {
  const { s, envelopes, remaining, allTasks, allEvents, allItems, allEquip, membros, criancas, vaultOf,
          contasAVencer, garantiasAExpirar, contratosARenovar, receitasAExpirar, consultasProximas, caixasAAcabar } = st;
  // Dinheiro: um envelope acima do limite, ou uma conta fixa vencida, é
  // urgente; um envelope a passar dos 92 % (a cor da barra) ou uma conta a
  // vencer em dois dias pede atenção.
  const excede = envelopes.filter(e => e.limit > 0 && e.used > e.limit);
  const limite = envelopes.filter(e => e.limit > 0 && e.used <= e.limit && e.used / e.limit > 0.92);
  const contas = contasAVencer(2);
  const vencidas = contas.filter(c => c.dias < 0);
  const dinheiro = remaining < 0 || excede.length || vencidas.length ? 'err' : limite.length || contas.length ? 'warn' : 'ok';
  // Tarefas: as que estão por fazer. Uma urgente é urgente.
  const tarefas = allTasks().filter(x => !st.estadoDaTarefa(x).arquivada && !s.done[x.id] && !st.estadoDaTarefa(x).concluida);
  const urgentes = tarefas.filter(x => x.urgency === 0);
  const aConfirmar = tarefas.filter(x => s.pending[x.id] || st.estadoDaTarefa(x).aguarda);
  // Saúde — o que ESTE membro pode ver, e mais nada.
  const consultas = consultasProximas(user);
  const receitas = receitasAExpirar(user);
  const caixas = caixasAAcabar ? caixasAAcabar(user) : [];
  const saude = consultas.some(c => c.dias <= 1) || receitas.some(d => d.dias <= 1) || caixas.some(c => c.dias <= 1) ? 'err'
    : consultas.length || receitas.length || caixas.length ? 'warn' : 'ok';
  // A frase fala do MAIS URGENTE dos três (21/12/2026, 1.31.1). Falava da
  // consulta, senão da receita, senão da caixa — e uma caixa que acaba amanhã
  // ficava atrás de uma receita que expira daqui a três semanas. Num empate,
  // a consulta, depois a receita.
  const fraseSaude = [
    ...consultas.slice(0, 1).map(c => ({ dias: c.dias, texto: `Consulta ${artigoDe(st, c.member)} ${c.member} ${quandoEm(c.dias)}` })),
    ...receitas.slice(0, 1).map(d => ({ dias: d.dias, texto: `Receita ${artigoDe(st, d.member)} ${d.member} a expirar` })),
    ...caixas.slice(0, 1).map(c => ({ dias: c.dias, texto: `Medicação ${artigoDe(st, c.member)} ${c.member} a acabar` })),
  ].reduce((a, b) => (!a || b.dias < a.dias ? b : a), null);
  const porComprar = allItems().filter(porApanhar(s.status));
  const hoje = allEvents().filter(e => e.day === TODAY_KEY && podeVerEvento(e, user, membros));
  const garantias = garantiasAExpirar();
  const renovar = contratosARenovar(30);
  const equipamentos = renovar.some(c => c.dias < 0) ? 'err' : garantias.length || renovar.length ? 'warn' : 'ok';
  const objetivos = s.objetivosCofre || {};
  return [
    { k: 'dinheiro', n: 'Dinheiro', icone: 'wallet', est: dinheiro,
      frase: excede.length ? `${excede.map(e => e.name).join(' e ')} acima do limite`
        : vencidas.length ? `${vencidas[0].nome} por pagar`
        : limite.length ? `${limite[0].name} no limite`
        : contas.length ? `${contas[0].nome} vence ${contas[0].dias === 0 ? 'hoje' : `em ${plural(contas[0].dias, 'dia', 'dias')}`}`
        : `${EUR(remaining)} disponíveis` },
    { k: 'tarefas', n: 'Tarefas', icone: 'checkSquare', est: urgentes.length ? 'err' : aConfirmar.length ? 'warn' : 'ok',
      frase: urgentes.length ? `${plural(urgentes.length, 'urgente', 'urgentes')} de ${tarefas.length}`
        : aConfirmar.length ? plural(aConfirmar.length, 'a confirmar', 'a confirmar')
        : tarefas.length ? `${tarefas.length} por fazer` : 'Nada por fazer', dados: { tarefas } },
    { k: 'saude', n: 'Saúde', icone: 'heartPulse', est: saude,
      frase: fraseSaude ? fraseSaude.texto : 'Nada marcado',
      dados: { consultas, receitas, caixas } },
    { k: 'compras', n: 'Compras', icone: 'fileDone', est: porComprar.length > 20 ? 'warn' : 'ok',
      frase: porComprar.length ? plural(porComprar.length, 'artigo na lista', 'artigos na lista') : 'A lista está vazia',
      dados: { porComprar } },
    { k: 'agenda', n: 'Agenda', icone: 'calendar', est: hoje.length > 3 ? 'warn' : 'ok',
      frase: hoje.length ? `${hoje.length} hoje` : 'Nada marcado hoje', dados: { hoje } },
    { k: 'equip', n: 'Equipamentos', icone: 'houseGear', est: equipamentos,
      frase: renovar.length ? `${renovar[0].nome} ${renovar[0].dias < 0 ? 'por renovar' : 'renova em breve'}`
        : garantias.length ? `Garantia a acabar · ${garantias[0].name}`
        : allEquip().length ? 'Garantias em dia' : 'Sem equipamentos', dados: { garantias, renovar } },
    { k: 'cofres', n: 'Cofres', icone: 'bank', est: 'ok',
      frase: criancas.length ? criancas.map(c => `${c} ${EUR(vaultOf(c))}`).join(' · ') : 'Sem crianças na casa',
      dados: { objetivos } },
  ].sort((a, b) => ORDEM_DO_ESTADO[a.est] - ORDEM_DO_ESTADO[b.est]);
}
// «da Mia», «do Léo».
const artigoDe = (st, nome) => `d${st.artigo(nome)}`;
const quandoEm = (dias) => (dias === 0 ? 'hoje' : dias === 1 ? 'amanhã' : `em ${plural(dias, 'dia', 'dias')}`);

// O círculo de uma área: o anel na cor do estado, o ícone dentro.
const Luz = ({ t, est, icone, tamanho = 56 }) => {
  const c = corDoEstado(t, est);
  return (
    <View style={{ width: tamanho, height: tamanho, borderRadius: R.pill, borderWidth: 3, borderColor: c.anel,
      backgroundColor: c.fundo, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icone} size={tamanho > 44 ? 24 : 20} color={c.texto} />
    </View>
  );
};
const Pastilha = ({ t, est }) => {
  const c = corDoEstado(t, est);
  return (
    <View style={{ paddingHorizontal: S.md, paddingVertical: 2, borderRadius: R.pill, backgroundColor: c.fundo }}>
      <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: c.texto }}>{PALAVRA_DO_ESTADO[est]}</Text>
    </View>
  );
};

// ── O que o palco mostra, área a área ──
function PalcoDinheiro({ t, st }) {
  const { s, envelopes, budget, spent, remaining } = st;
  const dias = diasDoMes();
  const ritmo = TODAY.d / dias;
  const corDoEnvelope = (f) => (f > 0.92 ? t.state.err : f > ritmo + 0.1 ? t.state.warn : t.accent);
  const { n, serie } = ritmoDoMes(st);
  if (!envelopes.length || !(budget > 0)) {
    return <Calmo t={t} titulo="O mês ainda não tem dinheiro atribuído."
      texto="Registe uma despesa, ou crie os envelopes em Gestão da Casa para dividir o que entra." />;
  }
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: S.lg }}>
        <Text style={{ fontFamily: FONT.display, fontSize: 40, fontWeight: '500', color: remaining < 0 ? t.state.errTexto : t.text1 }}>{EUR(remaining)}</Text>
        <Text style={{ fontFamily: FONT.ui, fontSize: 14, color: t.text3 }}>
          disponível em {s.monthName} · gasto {EUR(spent)} de {EUR(budget)} · dia {TODAY.d} de {dias}
        </Text>
      </View>
      <View>
        <Sec t={t} titulo="O ritmo do gasto" />
        {n ? (
          <GraficoDoRitmo t={t} serie={serie} dias={dias} orcamento={budget} mes={TODAY.m} />
        ) : (
          <View style={{ paddingVertical: S.md }}>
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
    </>
  );
}

function PalcoTarefas({ t, st, dados, onAbrir }) {
  const { tarefas } = dados;
  const { membros } = st;
  if (!tarefas.length) return <Calmo t={t} titulo="Nada por fazer." texto="Quando houver tarefas por fazer, aparecem aqui por pessoa." />;
  const pessoas = Object.keys(membros).map(nome => {
    const delas = tarefas.filter(x => x.who === nome);
    return { nome, total: delas.length, urg: delas.filter(x => x.urgency === 0).length };
  }).filter(p => p.total);
  const max = Math.max(1, ...pessoas.map(p => p.total));
  const lista = [...tarefas].sort((a, b) => a.urgency - b.urgency).slice(0, 8);
  return (
    <>
      <Seccao t={t} titulo="Por fazer, por pessoa">
        {pessoas.map(p => (
          <Linha key={p.nome} t={t}>
            <View style={{ width: 168, flexDirection: 'row', alignItems: 'center', gap: S.md }}>
              <Pessoa t={t} nome={p.nome} membros={membros} /><Texto t={t}>{p.nome}</Texto>
            </View>
            {/* A barra é o total; a parte vermelha, as urgentes dentro dele. */}
            <View style={{ flex: 1, minWidth: 96 }}>
              <View style={{ height: S.md, borderRadius: R.sm, backgroundColor: t.divider, overflow: 'hidden', flexDirection: 'row' }}>
                <View style={{ flex: p.urg / max, backgroundColor: t.state.err }} />
                <View style={{ flex: (p.total - p.urg) / max, backgroundColor: t.accent }} />
                <View style={{ flex: 1 - p.total / max }} />
              </View>
            </View>
            <Text style={{ width: 176, textAlign: 'right', fontFamily: FONT.display, fontSize: 14, fontWeight: '500', color: t.text1 }}>
              {plural(p.total, 'tarefa', 'tarefas')}{p.urg ? ` · ${plural(p.urg, 'urgente', 'urgentes')}` : ''}
            </Text>
          </Linha>
        ))}
      </Seccao>
      <Seccao t={t} titulo="Primeiro as urgentes" contagem={tarefas.length > lista.length ? `${lista.length} de ${tarefas.length}` : null}>
        {lista.map(x => (
          <Linha key={x.id} t={t} onPress={() => onAbrir('tarefas', x.id)} label={`Abrir ${x.title}`}>
            <Pessoa t={t} nome={x.who} membros={membros} />
            <Texto t={t} flex>{x.title}</Texto>
            {x.urgency === 0 ? <Pastilha t={t} est="err" /> : null}
            <Icon name="caretRight" size={16} color={t.text3} />
          </Linha>
        ))}
      </Seccao>
    </>
  );
}

// Uma linha do tempo, da esquerda para a direita: marcas em `fracao` (0 a 1).
const LinhaDoTempo = ({ t, marcas, rotulos }) => (
  <View style={{ height: 132, marginVertical: S.md }}>
    <View style={{ position: 'absolute', left: 0, right: 0, top: 58, height: 2, backgroundColor: t.divider }} />
    {rotulos.map(([f, texto]) => (
      <Text key={texto} style={{ position: 'absolute', left: `${f * 100}%`, top: 72, transform: [{ translateX: f === 0 ? 0 : f === 1 ? -64 : -32 }],
        width: 64, textAlign: f === 0 ? 'left' : f === 1 ? 'right' : 'center', fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>{texto}</Text>
    ))}
    {marcas.map((m, i) => (
      <React.Fragment key={i}>
        <View style={{ position: 'absolute', left: `${m.fracao * 100}%`, top: 52, width: 14, height: 14, marginLeft: -7,
          borderRadius: R.pill, backgroundColor: m.cor }} />
        {/* ⚠ A etiqueta tem 200 px e ficava CENTRADA na marca: uma marca de
            hoje ou amanhã deitava metade dela para fora do cartão, por cima do
            menu (visto a 21/12/2026, 1.31.1). Perto das pontas encosta-se à
            marca, para dentro. */}
        <View style={{ position: 'absolute', left: `${m.fracao * 100}%`, top: i % 2 ? 90 : 0, width: 200,
          marginLeft: m.fracao < 0.15 ? -7 : m.fracao > 0.85 ? -193 : -100,
          alignItems: m.fracao < 0.15 ? 'flex-start' : m.fracao > 0.85 ? 'flex-end' : 'center', gap: 2 }}>
          {m.pessoa}
          <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 13, color: t.text1 }}>{m.texto}</Text>
        </View>
      </React.Fragment>
    ))}
  </View>
);

function PalcoSaude({ t, st, dados, onFicha, onSaude }) {
  const { consultas, receitas, caixas = [] } = dados;
  const { membros } = st;
  const abrir = (quem) => (onFicha ? onFicha(quem) : onSaude && onSaude());
  const itens = [
    ...consultas.map(c => ({ quem: c.member, dias: c.dias, texto: `Consulta · ${c.specialty}`,
      quando: `${dayLabel(c.day).replace('Hoje · ', 'hoje, ')}${c.time ? ` às ${c.time}` : ''}` })),
    ...receitas.map(d => ({ quem: d.member, dias: d.dias, texto: `Receita · ${d.title}`,
      quando: d.dias < 0 ? `expirou há ${plural(-d.dias, 'dia', 'dias')}` : d.dias === 0 ? 'expira hoje' : `expira em ${plural(d.dias, 'dia', 'dias')}` })),
    // A caixa que acaba antes da receita (1.31.1) — a mesma lista do Início.
    ...caixas.map(c => ({ quem: c.member, dias: c.dias, texto: `Medicação · ${c.nome}`,
      quando: c.dias < 0 ? `a caixa acabou há ${plural(-c.dias, 'dia', 'dias')}` : c.dias === 0 ? 'a caixa acaba hoje'
        : c.dias === 1 ? 'a caixa acaba amanhã' : `a caixa acaba em ${plural(c.dias, 'dia', 'dias')}` })),
  ].sort((a, b) => a.dias - b.dias);
  if (!itens.length) return <Calmo t={t} titulo="Nada marcado." texto="Nenhuma consulta nos próximos dias, nenhuma receita a expirar e nenhuma caixa a acabar." />;
  const JANELA = 30;
  return (
    <>
      <Sec t={t} titulo={`Os próximos ${JANELA} dias`} />
      <LinhaDoTempo t={t} rotulos={[[0, 'hoje'], [0.5, `+${JANELA / 2} dias`], [1, `+${JANELA} dias`]]}
        marcas={itens.map(p => ({ fracao: Math.max(0, Math.min(1, p.dias / JANELA)), cor: p.dias <= 1 ? t.state.err : t.state.warn,
          texto: p.texto, pessoa: <Pessoa t={t} nome={p.quem} membros={membros} /> }))} />
      <Seccao t={t} titulo="A lista">
        {itens.map((p, n) => (
          <Linha key={n} t={t} onPress={() => abrir(p.quem)} label={`Abrir a ficha de ${p.quem}`}>
            <Pessoa t={t} nome={p.quem} membros={membros} />
            <Texto t={t} flex>{p.texto}</Texto>
            <Nota t={t}>{p.quando}</Nota>
            <Pastilha t={t} est={p.dias <= 1 ? 'err' : 'warn'} />
            <Icon name="caretRight" size={16} color={t.text3} />
          </Linha>
        ))}
      </Seccao>
    </>
  );
}

function PalcoCompras({ t, st, dados, go }) {
  const { porComprar } = dados;
  const { corredores } = st;
  if (!porComprar.length) return <Calmo t={t} titulo="A lista está vazia." texto="O que se acrescentar à lista de compras aparece aqui, por corredor." />;
  const grupos = [...corredores.filter(c => c !== SEM_CORREDOR).map(c => [c, porComprar.filter(i => i.s === c).length]),
    [NOME_SEM_CORREDOR, porComprar.filter(i => i.s === SEM_CORREDOR || !corredores.includes(i.s)).length]].filter(([, n]) => n);
  const max = Math.max(...grupos.map(([, n]) => n));
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: S.lg }}>
        <Text style={{ fontFamily: FONT.display, fontSize: 40, fontWeight: '500', color: t.text1 }}>{porComprar.length}</Text>
        <Text style={{ fontFamily: FONT.ui, fontSize: 14, color: t.text3 }}>{porComprar.length === 1 ? 'artigo na lista' : 'artigos na lista'}</Text>
      </View>
      <Seccao t={t} titulo="Por corredor" acao={<Ligacao t={t} label="Ver a lista" onPress={() => go('compras')} />}>
        {grupos.map(([c, n]) => (
          <Linha key={c} t={t}>
            <View style={{ width: 168 }}><Texto t={t}>{c}</Texto></View>
            <View style={{ flex: 1, minWidth: 96 }}><Barra t={t} cor={t.accent} fracao={n / max} /></View>
            <Text style={{ width: 128, textAlign: 'right', fontFamily: FONT.display, fontSize: 14, fontWeight: '500', color: t.text1 }}>
              {plural(n, 'artigo', 'artigos')}
            </Text>
          </Linha>
        ))}
      </Seccao>
    </>
  );
}

function PalcoAgenda({ t, st, dados, onAbrir }) {
  const { membros } = st;
  const hoje = [...dados.hoje].sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  if (!hoje.length) return <Calmo t={t} titulo="Nada marcado hoje." texto="Os eventos de hoje aparecem aqui, na hora a que estão marcados." />;
  const H0 = 7, H1 = 23;
  const hora = (e) => { const [h, m] = String(e.time || '').split(':').map(Number); return Number.isFinite(h) ? h + (m || 0) / 60 : null; };
  const comHora = hoje.filter(e => hora(e) !== null);
  const semHora = hoje.filter(e => hora(e) === null);
  const X = (h) => Math.max(0, Math.min(1, (h - H0) / (H1 - H0)));
  return (
    <>
      {semHora.length ? (
        <Seccao t={t} titulo="O dia todo">
          {semHora.map(e => (
            <Linha key={e.id} t={t} onPress={() => onAbrir('agenda', e.id)} label={`Abrir ${e.title}`}>
              <Pessoa t={t} nome={e.owner} membros={membros} /><Texto t={t} flex>{e.title}</Texto>
              <Icon name="caretRight" size={16} color={t.text3} />
            </Linha>
          ))}
        </Seccao>
      ) : null}
      {comHora.length ? (
        <View>
          <Sec t={t} titulo={`Hoje, das ${H0} às ${H1}`} />
          <View style={{ height: comHora.length * 52 + 32, marginTop: S.sm }}>
            {[7, 10, 13, 16, 19, 22].map(h => (
              <React.Fragment key={h}>
                <View style={{ position: 'absolute', left: `${X(h) * 100}%`, top: 0, bottom: 24, width: 1, backgroundColor: t.divider }} />
                <Text style={{ position: 'absolute', left: `${X(h) * 100}%`, bottom: 0, fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>{h}:00</Text>
              </React.Fragment>
            ))}
            {comHora.map((e, i) => {
              const cor = e.owner ? corDoMembro(e.owner, (membros[e.owner] || {}).cor) : t.text3;
              return (
                <Pressable key={e.id} onPress={() => onAbrir('agenda', e.id)} accessibilityRole="button" accessibilityLabel={`Abrir ${e.title}`}
                  style={({ hovered }) => ({ position: 'absolute', left: `${Math.min(X(hora(e)), 0.8) * 100}%`, top: i * 52 + 2, minHeight: 44,
                    minWidth: 220, maxWidth: '40%', paddingHorizontal: S.md, borderRadius: R_INNER, borderLeftWidth: 4, borderLeftColor: cor,
                    backgroundColor: t.actBg, opacity: hovered ? 0.8 : 1, flexDirection: 'row', alignItems: 'center', gap: S.sm })}>
                  <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.text1 }}>{evTime(e.time)}</Text>
                  <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: FONT.body, fontSize: 14, color: t.text1 }}>{e.title}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
    </>
  );
}

function PalcoEquipamentos({ t, st, dados, onEquip }) {
  const { allEquip } = st;
  const { renovar } = dados;
  const comGarantia = allEquip().map(e => ({ ...e, dias: warrantyDaysLeft(e) }))
    .filter(e => e.dias > 0).sort((a, b) => a.dias - b.dias).slice(0, 8);
  if (!comGarantia.length && !renovar.length) {
    return <Calmo t={t} titulo="Nada a acabar." texto="As garantias e os contratos a renovar aparecem aqui, pelo tempo que lhes falta." />;
  }
  const DOIS_ANOS = 730;
  return (
    <>
      <Seccao t={t} titulo="Garantias · o tempo que falta" contagem="a barra cheia são dois anos">
        {comGarantia.map(e => (
          <Linha key={e.id} t={t} onPress={() => onEquip(e.id)} label={`Abrir ${e.name}`}>
            <View style={{ width: 280 }}><Texto t={t}>{e.name}</Texto></View>
            <View style={{ flex: 1, minWidth: 96 }}>
              <Barra t={t} cor={e.dias <= 90 ? t.state.warn : t.state.ok} fracao={e.dias / DOIS_ANOS} />
            </View>
            <Text style={{ width: 128, textAlign: 'right', fontFamily: FONT.display, fontSize: 14, fontWeight: '500',
              color: e.dias <= 90 ? t.state.warnTexto : t.text1 }}>
              {e.dias < 31 ? plural(e.dias, 'dia', 'dias') : plural(Math.round(e.dias / 30), 'mês', 'meses')}
            </Text>
            <Icon name="caretRight" size={16} color={t.text3} />
          </Linha>
        ))}
      </Seccao>
      <Seccao t={t} titulo="Contratos a renovar">
        {renovar.map(c => (
          <Linha key={c.id} t={t} onPress={() => onEquip(`contrato:${c.id}`)} label={`Abrir ${c.nome}`}>
            <Texto t={t} flex>{c.nome}{c.fornecedor ? ` · ${c.fornecedor}` : ''}</Texto>
            <Nota t={t}>{c.dias < 0 ? `passou há ${plural(-c.dias, 'dia', 'dias')}` : c.dias === 0 ? 'renova hoje' : `renova em ${plural(c.dias, 'dia', 'dias')}`}</Nota>
            <Pastilha t={t} est={c.dias < 0 ? 'err' : 'warn'} />
            <Icon name="caretRight" size={16} color={t.text3} />
          </Linha>
        ))}
      </Seccao>
    </>
  );
}

function PalcoCofres({ t, st, dados }) {
  const { criancas, vaultOf, membros } = st;
  const { objetivos } = dados;
  if (!criancas.length) return <Calmo t={t} titulo="Sem crianças na casa." texto="Os cofres das crianças aparecem aqui." />;
  return (
    <Seccao t={t} titulo="A caminho do objetivo">
      {criancas.map(c => {
        const junto = vaultOf(c);
        const o = objetivos[c];
        const alvo = o ? Number(o.alvo) || 0 : 0;
        return (
          <Linha key={c} t={t}>
            <View style={{ width: 200, flexDirection: 'row', alignItems: 'center', gap: S.md }}>
              <Pessoa t={t} nome={c} membros={membros} />
              <Texto t={t}>{o ? `${c} · ${o.nome}` : c}</Texto>
            </View>
            <View style={{ flex: 1, minWidth: 96 }}>
              {alvo > 0 ? <Barra t={t} cor={t.accent} fracao={junto / alvo} /> : <Nota t={t}>Sem objetivo</Nota>}
            </View>
            <Text style={{ width: 176, textAlign: 'right', fontFamily: FONT.display, fontSize: 14, fontWeight: '500', color: t.text1 }}>
              {alvo > 0 ? `${EUR(junto)} de ${EUR(alvo)}` : EUR(junto)}
            </Text>
          </Linha>
        );
      })}
    </Seccao>
  );
}

const PALCOS = { dinheiro: PalcoDinheiro, tarefas: PalcoTarefas, saude: PalcoSaude, compras: PalcoCompras,
  agenda: PalcoAgenda, equip: PalcoEquipamentos, cofres: PalcoCofres };

// Uma seta redonda, de 44 — o alvo inteiro (INVARIANTE #5).
const Seta = ({ t, icone, label, onPress }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
    style={({ pressed, hovered }) => ({ width: 44, height: 44, borderRadius: R.pill, borderWidth: 1,
      borderColor: hovered || pressed ? t.actFg : t.actBrd, backgroundColor: t.actBg, alignItems: 'center', justifyContent: 'center' })}>
    <Icon name={icone} size={20} color={t.actFg} />
  </Pressable>
);

function PainelDesktop({ t, user, onAbrir, irPara, onEquip, onFicha, onSaude, onGestao }) {
  const st = useStore();
  const [pedido, setPedido] = useState(null);
  const pedir = (folha, extra) => setPedido(pedidoDe(folha, extra));
  const areas = areasDoPainel(st, user);
  const [escolha, setEscolha] = useState(null);
  const i = Math.max(0, areas.findIndex(a => a.k === escolha));
  const a = areas[i];
  const mover = (d) => setEscolha(areas[(i + d + areas.length) % areas.length].k);
  // As teclas ← e →, como as setas. Só quando o foco não está num campo.
  React.useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const tecla = (ev) => {
      const alvo = ev.target && ev.target.tagName;
      if (alvo === 'INPUT' || alvo === 'TEXTAREA') return;
      if (ev.key === 'ArrowLeft') mover(-1);
      if (ev.key === 'ArrowRight') mover(1);
    };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  });
  const Palco = PALCOS[a.k];
  return (
    <>
      <Cabecalho t={t} sobre={dayLabel(TODAY_KEY).replace('Hoje · ', '')} titulo="Painel">
        <BotaoFantasma t={t} label="Mover entre envelopes" icone="swap" onPress={() => pedir('mover')} />
        <BotaoPrincipal t={t} label="Registar despesa" onPress={() => pedir('despesa')} />
      </Cabecalho>
      {/* As áreas logo por baixo dos botões (1.56.0, «passa para baixo dos botões
          Mover e Registar; remove a parte que diz 1 área urgente»): os sete
          cartões contam e escolhem, e a faixa que só dizia quantas saiu. */}
      <View style={{ flexDirection: 'row', gap: S.md }}>
        {areas.map((x, n) => (
          <Pressable key={x.k} onPress={() => setEscolha(x.k)} accessibilityRole="tab" accessibilityLabel={`${x.n}, ${PALAVRA_DO_ESTADO[x.est]}`}
            accessibilityState={{ selected: n === i }} aria-selected={n === i}
            style={({ hovered }) => ({ flex: 1, minWidth: 0, minHeight: 44, alignItems: 'center', gap: S.sm, paddingVertical: S.lg, paddingHorizontal: S.xs,
              borderRadius: R_INNER, backgroundColor: t.surface, borderWidth: 2,
              borderColor: n === i ? t.accent : hovered ? t.border : t.divider })}>
            <Luz t={t} est={x.est} icone={x.icone} />
            <Text numberOfLines={1} style={{ fontFamily: FONT.display, fontSize: 14, fontWeight: n === i ? '600' : '500', color: t.text1 }}>{x.n}</Text>
            <Pastilha t={t} est={x.est} />
          </Pressable>
        ))}
      </View>
      <View>
        <View style={{ minHeight: ALTURA_DO_PALCO, backgroundColor: t.surface, borderRadius: R_INNER, borderWidth: 1, borderColor: t.divider,
          paddingHorizontal: S.xl, paddingTop: S.lg, paddingBottom: S.lg, gap: S.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
            <Luz t={t} est={a.est} icone={a.icone} tamanho={40} />
            <Text style={{ fontFamily: FONT.display, fontSize: 20, fontWeight: '500', color: t.text1 }}>{a.n}</Text>
            <Pastilha t={t} est={a.est} />
            <Text numberOfLines={1} style={{ flex: 1, minWidth: 0, fontFamily: FONT.ui, fontSize: 14, color: t.text3 }}>{a.frase}</Text>
          </View>
          <Palco t={t} st={st} dados={a.dados || {}} onAbrir={onAbrir} go={irPara} onEquip={onEquip} onFicha={onFicha} onSaude={onSaude} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: S.lg, marginTop: S.md }}>
          <Seta t={t} icone="caretLeft" label="Área anterior" onPress={() => mover(-1)} />
          <View style={{ minWidth: 200, alignItems: 'center', gap: S.sm }}>
            <Text style={{ fontFamily: FONT.ui, fontSize: 14, color: t.text2 }}>{a.n} · {i + 1} de {areas.length}</Text>
            <View style={{ flexDirection: 'row', gap: 6 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              {areas.map((x, n) => (
                <View key={x.k} style={{ width: n === i ? 18 : 6, height: 6, borderRadius: R.pill, backgroundColor: n === i ? t.accent : t.border }} />
              ))}
            </View>
          </View>
          <Seta t={t} icone="caretRight" label="Área seguinte" onPress={() => mover(1)} />
        </View>
      </View>
      <DinheiroMobile t={t} user={user} onGestao={onGestao} soFolhas pedido={pedido} />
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
function TarefasDesktop({ t, user, abrirInicial, quem, pedirNoEcra, abrirNaFolha }) {
  const st = useStore();
  const { s, allTasks, estadoDaTarefa, membros } = st;
  const [arquivo, setArquivo] = useState(false);
  // As folhas pedem-se à raiz da app, onde o ecrã do telemóvel está montado
  // uma vez (1.52.0): é o que as deixa atravessar os 1200 px abertas. Sem
  // `pedirNoEcra` (uma prova que monte a casca sozinha), monta-as aqui.
  const [pedido, setPedidoLocal] = useState(null);
  const setPedido = pedirNoEcra || setPedidoLocal;
  const [abrir, setAbrir] = useState(null);
  const abrirTarefa = abrirNaFolha || ((id) => { setAbrir(null); setTimeout(() => setAbrir(id), 0); });
  const todas = allTasks();
  const ativas = todas.filter(x => !estadoDaTarefa(x).arquivada);
  const arquivadas = todas.filter(x => estadoDaTarefa(x).arquivada);
  const doFiltro = (l) => (quem ? l.filter(x => x.who === quem) : l);
  const lista = doFiltro(arquivo ? arquivadas : ativas);
  const nArquivo = doFiltro(arquivadas).length;
  const semana = semanaDeHoje();
  const feita = (x) => !!s.done[x.id] || estadoDaTarefa(x).concluida;
  const linha = (x, cor) => (
    <Linha key={x.id} t={t}>
      <Marca t={t} feita={feita(x)} cor={cor} onPress={() => st.tapTask(x.id, false)} label={`Marcar ${x.title}`} />
      <Pressable onPress={() => abrirTarefa(x.id)} accessibilityRole="button" accessibilityLabel={`Gerir ${x.title}`}
        style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
        <Texto t={t} fraco={feita(x)} riscado={feita(x)}>{x.title}</Texto>
      </Pressable>
      {/* Os passos e a nota (10/12/2026), como na linha do telemóvel. */}
      {contaDosPassos(x.passos) ? (
        <Text accessibilityLabel={`${contaDosPassos(x.passos)} passos feitos`}
          style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.text3 }}>{contaDosPassos(x.passos)}</Text>
      ) : null}
      {x.notas ? <Icon name="nota" size={16} color={t.text3} /> : null}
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
          {lista.map(x => linha(x))}
        </Seccao>
      ) : GRUPOS.map(g => {
        const doGrupo = lista.filter(x => (URG[x.urgency] ? x.urgency : 1) === g.u);
        return (
          <Seccao key={g.u} t={t} titulo={g.titulo} cor={g.cor(t)} contagem={doGrupo.filter(x => !feita(x)).length}>
            {doGrupo.map(x => linha(x, g.cor(t)))}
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
      {pedirNoEcra ? null : <TarefasMobile t={t} user={user} soFolhas pedido={pedido} abrir={abrir || abrirInicial} />}
    </>
  );
}

// ── Compras ──────────────────────────────────────────────────────────────────
// A caixa de entrada rápida: ver `lerEntradaRapida`.
function ComprasDesktop({ t, user, go, onModoCompras, onIda, pedirNoEcra }) {
  const st = useStore();
  const { s, allItems, envelopes, membros, precoDe, marcarArtigo, corredores, criarArtigo } = st;
  // As folhas pedem-se à raiz da app, onde o ecrã do telemóvel está montado
  // uma vez (1.52.0): é o que as deixa atravessar os 1200 px abertas. Sem
  // `pedirNoEcra` (uma prova que monte a casca sozinha), monta-as aqui.
  const [pedido, setPedidoLocal] = useState(null);
  const setPedido = pedirNoEcra || setPedidoLocal;
  const [entrada, setEntrada] = useState('');
  const [aberto, setAberto] = useState(false);
  // A tecla N abre o «Acrescentar» — fora de um campo, e sem Ctrl, Alt ou ⌘.
  React.useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const tecla = (e) => {
      if ((e.key !== 'n' && e.key !== 'N') || e.ctrlKey || e.altKey || e.metaKey) return;
      const alvo = document.activeElement;
      if (alvo && (/^(INPUT|TEXTAREA|SELECT)$/.test(alvo.tagName) || alvo.isContentEditable)) return;
      e.preventDefault();
      setAberto(true);
    };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, []);
  const pedir = (folha, extra) => setPedido(pedidoDe(folha, extra));
  // A ida, sem os adiados (23/12/2026); esses descem para «Para a próxima ida».
  const itens = allItems().filter(daIda(s.status));
  const adiados = allItems().filter(i => !daIda(s.status)(i));
  const estado = (i) => estadoDoArtigo(s.status, i);
  const feitos = itens.filter(i => estado(i) === 'done');
  const loja = st.lojaDoPlano();
  const estimativa = itens.filter(i => estado(i) !== 'done').reduce((a, i) => a + precoDe(i, loja).valor, 0);
  const mercearia = envelopes.find(e => e.name === 'Mercearia');
  const nAdultos = Object.values(membros).filter(m => !m.kid).length;
  const semana = semanaDeHoje();
  const plano = s.shopPlan || {};
  const dia = st.diaDoPlano();
  const conhecido = (nome) => { const p = st.produtoDaCasa(nome); return p && p.corredor; };
  const acrescentar = () => {
    const a = lerEntradaRapida(entrada, corredores, conhecido);
    if (!a || !a.label) return;
    criarArtigo({ label: a.label, section: a.section, est: 0, staple: false, by: user, vis: 'familia' });
    setEntrada('');
  };
  // A lista que sugere (22/12/2026, «B no computador» de
  // `design/compras-com-despensa.dc.html`): o que se escreve na caixa procura
  // nos artigos da casa; «Está na altura» vai para a coluna da direita.
  const adulto = !!(membros[user] && !membros[user].kid);
  const catalogo = adulto ? st.catalogoDaCasa() : [];
  const escrito = lerEntradaRapida(entrada, corredores, conhecido);
  const achados = escrito && escrito.label ? sugestoes(catalogo, escrito.label) : [];
  const naAltura = catalogo.filter(a => a.naAltura);
  const por = (a) => { st.porNaLista(a, user); setEntrada(''); };
  // O «-» é o nome interno do grupo sem corredor; no ecrã diz-se «Sem corredor»
  // (1.55.0), e os artigos de um corredor que já não existe vão para lá também.
  const grupos = [...corredores.filter(c => c !== SEM_CORREDOR).map(sec => [sec, itens.filter(i => i.s === sec)]),
    [NOME_SEM_CORREDOR, itens.filter(i => i.s === SEM_CORREDOR || !corredores.includes(i.s))]].filter(([, l]) => l.length);
  // A estimativa diz o que sabe (1.55.0): sem preço nenhum não é «~ 0,00 €».
  const porComprar = itens.filter(i => estado(i) !== 'done');
  const semPreco = porComprar.filter(i => !(precoDe(i, loja).valor > 0)).length;
  const textoDaEstimativa = !porComprar.length ? null
    : semPreco === porComprar.length ? 'sem preços'
      : `~ ${EUR(estimativa)}${semPreco ? ` · ${semPreco} sem preço` : ''}`;
  // E o envelope sem valor no mês está «por definir» — não «resta 0,00 €».
  const envelopeDefinido = !!(mercearia && mercearia.limit > 0);
  return (
    // ⚠ O CABEÇALHO (1.55.0, forma 4 de `design/compras-a-campo-de-acrescentar.dc.html`):
    // dois botões só ícone, que acabam onde acaba a coluna lateral («o iniciar
    // compras deve estar alinhado com o quadro de baixo»); o «Acrescentar»
    // abre-se num campo de 480. O ecrã ocupa a largura toda, como os outros —
    // a lista com 760 do desenho A foi experimentada e recusada («deve ocupar a
    // largura toda como os outros ecrãs»).
    <View style={{ width: '100%', gap: S.xl }}>
      <Cabecalho t={t} sobre={`${semana.curta} · ${nAdultos === 1 ? 'só um adulto na casa' : `partilhada com ${plural(nAdultos, 'adulto', 'adultos')}`}`} titulo="Lista de Compras">
        {aberto
          ? <Pesquisa t={t} valor={entrada} onMudar={setEntrada} icone="plus" largura={480} foco onEnviar={acrescentar}
              onSair={() => { setEntrada(''); setAberto(false); }}
              label="Acrescentar um artigo à lista" placeholder="Acrescentar — por exemplo: iogurtes lacticínios" />
          : <BotaoFantasma t={t} so label="Acrescentar (tecla N)" onPress={() => setAberto(true)} />}
        {/* Ler a fatura das compras (1.58.0): a folha de Dinheiro, daqui. */}
        {adulto ? <BotaoFantasma t={t} so label="Ler fatura" icone="codigoQr" onPress={() => pedir('fatura')} /> : null}
        {porComprar.length ? <BotaoPrincipal t={t} so label="Iniciar compras na loja" icone="fileDone" onPress={onModoCompras} /> : null}
      </Cabecalho>
      <Pagina
        principal={<>
          {achados.length ? (
            <View>
              {achados.map(a => (
                <Linha key={a.chave} t={t}>
                  <Texto t={t} flex>{a.nome}</Texto>
                  <Nota t={t}>{[a.corredor, a.naLista ? 'já está na lista' : quandoFoi(a), !a.naLista && a.preco ? EUR(a.preco) : null].filter(Boolean).join(' · ')}</Nota>
                  {a.naLista ? null : <Ligacao t={t} label="Pôr" onPress={() => por(a)} />}
                </Linha>
              ))}
              {escrito && escrito.label && !existe(catalogo, escrito.label) ? (
                <Linha t={t}>
                  <Texto t={t} flex fraco>{`«${escrito.label}» é novo — Enter acrescenta-o${escrito.section && escrito.section !== SEM_CORREDOR ? ` em ${escrito.section}` : ''}`}</Texto>
                </Linha>
              ) : null}
            </View>
          ) : null}
          {grupos.map(([sec, linhas]) => (
            <Seccao key={sec} t={t} titulo={sec} contagem={linhas.filter(i => estado(i) !== 'done').length}>
              {linhas.map(i => {
                const feito = estado(i) === 'done';
                const barato = feito ? null : maisBaratoNaLista(st.precos, i.label, loja);
                return (
                  <Linha key={i.id} t={t}>
                    <Marca t={t} feita={feito} onPress={() => marcarArtigo(i.id, 'done')} label={`Marcar ${i.label}`} />
                    <Pressable onPress={() => pedir('gerir', { id: i.id })} accessibilityRole="button" accessibilityLabel={`Gerir ${i.label}`}
                      style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: S.md + S.xs, opacity: pressed ? 0.6 : 1 })}>
                      <Texto t={t} fraco={feito} riscado={feito}>{i.label}</Texto>
                      {/* Mais barato noutra loja (1.58.0), a verde, NO LUGAR da frase:
                          os três na mesma linha apertavam o nome do artigo até
                          «Maçã reineta ·…» (medido a 1280). O nome não encolhe. */}
                      {barato ? <Text numberOfLines={1} style={{ flexShrink: 1, minWidth: 0, fontFamily: FONT.ui, fontSize: 13, color: t.state.okTexto }}>{textoDoMaisBarato(barato)}</Text>
                        : st.fraseDoArtigo(i) ? <Nota t={t}>{st.fraseDoArtigo(i)}</Nota> : null}
                    </Pressable>
                    {precoDe(i, loja).valor > 0
                      ? <Text style={{ fontFamily: FONT.body, fontSize: 14, color: t.text2 }}>~ {EUR(precoDe(i, loja).valor)}</Text>
                      : <Text style={{ fontFamily: FONT.body, fontSize: 14, color: t.text3 }}>sem preço</Text>}
                  </Linha>
                );
              })}
            </Seccao>
          ))}
          {adiados.length ? (
            <Seccao t={t} titulo="Para a Próxima Ida" contagem={adiados.length}>
              {adiados.map(i => (
                <Linha key={i.id} t={t}>
                  {/* O relógio no lugar da marca: tocá-lo traz o artigo de volta. */}
                  <Pressable onPress={() => st.adiarArtigo(i.id)} accessibilityRole="button" accessibilityLabel={`Trazer ${i.label} para esta ida`}
                    style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginHorizontal: -S.md }}>
                    <Icon name="clock" size={20} color={t.text3} />
                  </Pressable>
                  <Pressable onPress={() => pedir('gerir', { id: i.id })} accessibilityRole="button" accessibilityLabel={`Gerir ${i.label}`}
                    style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: S.md + S.xs, opacity: pressed ? 0.6 : 1 })}>
                    <Texto t={t} fraco>{i.label}</Texto>
                    <Nota t={t}>adiado</Nota>
                  </Pressable>
                  <Text style={{ fontFamily: FONT.body, fontSize: 14, color: t.text3 }}>{i.est > 0 ? `~ ${EUR(i.est)}` : 'sem preço'}</Text>
                </Linha>
              ))}
            </Seccao>
          ) : null}
          {!itens.length && !adiados.length ? <Calmo t={t} titulo="A lista está vazia." texto="Toque em + (ou carregue em N), escreva o que falta em casa, e carregue em Enter." /> : null}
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
            {textoDaEstimativa ? (
              <Linha t={t}>
                <Texto t={t} flex fraco tamanho={14}>Estimativa</Texto>
                <Text style={{ fontFamily: FONT.body, fontSize: 14, color: semPreco === porComprar.length ? t.text3 : t.text1 }}>{textoDaEstimativa}</Text>
              </Linha>
            ) : null}
          </Seccao>,
          mercearia ? (
            <Seccao key="m" t={t} titulo="Envelope Mercearia" acao={<Ligacao t={t} label="Ver" onPress={() => go('dinheiro')} />}>
              {envelopeDefinido ? (
                <Linha t={t}>
                  <View style={{ flex: 1 }}>
                    <Barra t={t} cor={t.accent} fracao={mercearia.used / mercearia.limit} />
                  </View>
                  <Nota t={t}>resta {EUR(mercearia.limit - mercearia.used)}</Nota>
                </Linha>
              ) : (
                <Linha t={t}><Nota t={t}>Sem valor para este mês — por definir.</Nota></Linha>
              )}
            </Seccao>
          ) : null,
          // Uma secção sem nada não aparece (o desenho calmo): «Nada a repor
          // agora» ocupava 100 px para não dizer nada.
          adulto && naAltura.length ? (
            <Seccao key="na" t={t} titulo="Está na Altura" contagem={naAltura.length}
              acao={naAltura.length > 1 ? <Ligacao t={t} label="Pôr todos" onPress={() => naAltura.forEach(a => st.porNaLista(a, user))} /> : null}>
              {naAltura.map(a => (
                <Linha key={a.chave} t={t}>
                  <View style={{ flex: 1, minWidth: 0, gap: 2, paddingVertical: S.xs }}>
                    <Texto t={t} tamanho={14}>{a.nome}</Texto>
                    <Nota t={t}>{quandoFoi(a)}</Nota>
                  </View>
                  <Ligacao t={t} label="Ainda há" onPress={() => st.aindaHaDe(a.nome, a.corredor)} />
                  <Ligacao t={t} label="Pôr" onPress={() => st.porNaLista(a, user)} />
                </Linha>
              ))}
            </Seccao>
          ) : null,
          adulto && catalogo.length ? (
            <Seccao key="ac" t={t} titulo="Artigos da Casa">
              <Linha t={t} onPress={() => pedir('artigos')} label="Ver todos os artigos da casa e o ritmo de cada um">
                <Texto t={t} flex tamanho={14}>{`${plural(catalogo.length, 'artigo', 'artigos')} · e o ritmo de cada um`}</Texto>
                <Icon name="caretRight" size={16} color={t.text3} />
              </Linha>
            </Seccao>
          ) : null,
          (s.produtos || []).some(p => !p.ignorar) ? (
            <Seccao key="pp" t={t} titulo="Produtos e Preços">
              <Linha t={t} onPress={() => pedir('produtos')} label="Ver os produtos e o que a casa pagou">
                <Texto t={t} flex tamanho={14}>{`${plural((s.produtos || []).filter(p => !p.ignorar).length, 'produto', 'produtos')} · o que a casa pagou`}</Texto>
                <Icon name="caretRight" size={16} color={t.text3} />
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
      {pedirNoEcra ? null : <ComprasMobile t={t} user={user} soFolhas pedido={pedido} onModoCompras={onModoCompras} onIda={onIda} />}
    </View>
  );
}

// ── Agenda ───────────────────────────────────────────────────────────────────
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const vaiAo = (e, quem) => !quem || e.owner === quem || String(e.who || '').split(/,\s*|\s+e\s+/).includes(quem);
// ⚠ A GRELHA DA SEMANA (1.43.0, 23/12/2026, opção B de
// `design/agenda-grelha-semana.dc.html`, «faz a grelha de 7 colunas na app»).
// Era a lista do telemóvel, um dia por secção — e com o conteúdo a 1680 (1.41.3)
// o nome do evento e os detalhes ficavam a 1200 px um do outro. Agora:
//   · sete colunas, uma por dia, com os eventos empilhados pela hora;
//   · os «dia todo» da casa (feriados, escola, aniversários) numa FAIXA por
//     cima, que atravessa os dias que ocupa — as férias são uma barra só,
//     cada uma na primeira pista onde não se sobrepõe a outra;
//   · os calendários (quem tem quantos eventos) numa linha por cima, e as
//     camadas e a importação como ligações — a grelha fica com a largura toda;
//   · cada dia tem o seu «Agendar», que ocupa o resto da coluna (44 de alto, no
//     mínimo) e só se DESENHA sob o rato ou o foco (1.54.0, como a opção A de
//     design/agenda-do-computador-cinco-alternativas.dc.html): sete «Livre» e
//     sete «+ Agendar» eram o que mais se lia numa semana vazia. No tablet,
//     tocar no espaço vazio de um dia agenda nesse dia.
// As colunas não levam `gap`: cada uma tem 4 de cada lado (8 entre duas), e a
// faixa de N dias é uma View com `flex: N` e o mesmo 4 — assim a barra acaba
// exatamente onde acaba a coluna, sem medir nada.
const MEIO_INTERVALO = S.sm;
// Os «dia todo» da casa no mês: o que é mais do dia vai à frente.
const ORDEM_DA_CASA = { feriado: 0, aniversario: 1, escola: 2 };
const ICONE_DA_CASA = { escola: 'escola', aniversario: 'bolo', feriado: 'feriado' };

// ── O mês (1.54.0, opção C de design/agenda-do-computador-cinco-alternativas.dc.html) ──
// «Semana · Mês» no cabeçalho (1.47.0). Em «Mês», um calendário de BOLSO à
// esquerda e a LISTA do mês à direita. Era uma grelha de quadrados de 132, e
// numa casa com poucos eventos o mês dizia «Férias do Natal» dezasseis vezes.
//   · cada dia continua a ser uma célula de altura fixa e largura igual
//     (`flex: 1`): o número, os sinais da casa (bandeira, bolo, capelo) e um
//     ponto por evento na cor de quem o marcou — três, e depois «+N»;
//   · o que dura vários dias (as férias) é a célula em TINTA, e uma linha
//     por baixo da grelha diz o que é a tinta;
//   · a célula é UM alvo (erro #6): escolhe o dia, e a lista vai até ele;
//   · a lista tem só os dias com alguma coisa, mais hoje e o dia escolhido;
//     as férias são UMA linha, «16 – 31». Os eventos abrem-se lá.
const ALTURA_DO_DIA = 56;
const PONTOS_DO_DIA = 3;   // pontos de evento numa célula, antes do «+N»
// A semana tem esta altura no mínimo: um dia vazio é um alvo largo, para agendar.
const ALTURA_DA_SEMANA = 240;
function AgendaDesktop({ t, user, abrirImportar, onImportarAberto, abrirInicial, quem, dia = null, onDia = null, pedirNoEcra, abrirNaFolha }) {
  const st = useStore();
  const { allEvents, membros, s, set } = st;
  const emMes = !!s.agendaEmMes;
  // O dia marcado é o dia escolhido do telemóvel (1.50.0, opção A de
  // design/o-ecra-atravessa-os-1200.dc.html): comum aos dois, na raiz da app.
  // Ao chegar, a semana e o mês à vista são os dele. As setas limpam-no.
  const diaInicial = onDia ? dataDaChave(dia) : null;
  const hojeD = new Date(TODAY.y, TODAY.m, TODAY.d);
  const [deslocamento, setDeslocamento] = useState(diaInicial ? semanasEntre(hojeD, diaInicial) : 0);   // semanas a partir desta
  const [mesDesloc, setMesDesloc] = useState(diaInicial ? mesesEntre(hojeD, diaInicial) : 0);          // meses a partir deste
  const [marcadoLocal, setMarcadoLocal] = useState(null);
  const marcado = onDia ? dia : marcadoLocal;             // o dia de onde se veio
  const setMarcado = onDia || setMarcadoLocal;
  // As folhas pedem-se à raiz da app, onde o ecrã do telemóvel está montado
  // uma vez (1.52.0): é o que as deixa atravessar os 1200 px abertas. Sem
  // `pedirNoEcra` (uma prova que monte a casca sozinha), monta-as aqui.
  const [pedido, setPedidoLocal] = useState(null);
  const setPedido = pedirNoEcra || setPedidoLocal;
  const [abrir, setAbrir] = useState(null);
  const abrirEvento = abrirNaFolha || ((id) => { setAbrir(null); setTimeout(() => setAbrir(id), 0); });
  const hoje = new Date(TODAY.y, TODAY.m, TODAY.d);
  const seg = new Date(hoje); seg.setDate(hoje.getDate() - ((hoje.getDay() + 6) % 7) + deslocamento * 7);
  const dias = Array.from({ length: 7 }, (_, k) => { const d = new Date(seg); d.setDate(seg.getDate() + k); return d; });
  const chave = (d) => dkey(d.getFullYear(), d.getMonth(), d.getDate());
  const chaves = dias.map(chave);
  // Os feriados e a escola da semana (21/12/2026) são de toda a gente, e por
  // isso ficam fora do filtro do «Quem». Com `cobrir`, as férias que começaram
  // antes desta semana também cá estão, e trazem o dia em que acabam.
  const eventos = allEvents().filter(e => podeVerEvento(e, user, membros) && vaiAo(e, quem));
  const daCasa = st.diasDaCasaPara(user, chaves[0], chaves[6], { cobrir: true });
  const doDia = (k) => eventos.filter(e => e.day === k).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const faixas = daCasa
    .map(e => {
      const i = chaves.indexOf(e.day);
      const f = !e.ate || e.ate <= e.day ? i : e.ate > chaves[6] ? 6 : chaves.indexOf(e.ate);
      return { e, i, f: f < i ? i : f };
    })
    .filter(x => x.i >= 0)
    .sort((a, b) => (b.f - b.i) - (a.f - a.i) || a.i - b.i);
  const pistas = [];
  faixas.forEach(x => {
    let p = pistas.find(l => l.every(o => o.f < x.i || o.i > x.f));
    if (!p) pistas.push(p = []);
    p.push(x);
  });
  const fim = dias[6];
  const intervalo = seg.getMonth() === fim.getMonth()
    ? `${seg.getDate()} – ${fim.getDate()} de ${MESES[fim.getMonth()]} de ${fim.getFullYear()}`
    : `${seg.getDate()} de ${MESES[seg.getMonth()]} – ${fim.getDate()} de ${MESES[fim.getMonth()]} de ${fim.getFullYear()}`;
  const nomeDoDia = (d) => `${WD_SHORT[(d.getDay() + 6) % 7]} ${d.getDate()}`;
  const daSemana = chaves.reduce((a, k) => a.concat(doDia(k)), []);
  // O mês: começa na segunda antes do dia 1 e acaba no domingo depois do último.
  const { ano: anoDoMes, mes, nSemanas, celulas } = grelhaDoMes(TODAY.y, TODAY.m + mesDesloc);
  const chavesDoMes = celulas.map(chave);
  const daCasaDoMes = emMes ? st.diasDaCasaPara(user, chavesDoMes[0], chavesDoMes[chavesDoMes.length - 1], { cobrir: true }) : [];
  const daCasaNoDia = (k) => daCasaDoMes.filter(e => e.day === k || (e.ate && e.day < k && k <= e.ate));
  const doMes = chavesDoMes.filter((k, i) => celulas[i].getMonth() === mes).reduce((a, k) => a.concat(doDia(k)), []);
  const nomeDoMes = mesComAno(MONTHS[mes], anoDoMes);
  const lista = emMes ? listaDoMes({ primeiro: dkey(anoDoMes, mes, 1), ultimo: dkey(anoDoMes, mes, new Date(anoDoMes, mes + 1, 0).getDate()),
    doDia, casa: daCasaDoMes, hoje: TODAY_KEY, escolhido: marcado, ordem: ORDEM_DA_CASA }) : [];
  const periodos = lista.filter(x => x.tipo === 'periodo');
  const emPeriodo = (k) => periodos.some(p => p.k <= k && k <= p.ate);
  // Escolher um dia no mês leva a lista até ele; e a semana, se se mudar
  // para «Semana», é a desse dia.
  const linhasDaLista = useRef({});
  useEffect(() => {
    if (emMes && marcado) linhasDaLista.current[marcado]?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }, [emMes, marcado]);
  const escolherDia = (d) => { setMarcado(chave(d)); setDeslocamento(semanasEntre(hoje, d)); };
  const rotuloDoDia = (k) => { const d = dataDaChave(k); return `${WD_SHORT[(d.getDay() + 6) % 7]}, ${d.getDate()}`; };
  const abrirSemanaDe = (d) => {
    setDeslocamento(semanasEntre(hoje, d));
    setMarcado(chave(d));
    set({ agendaEmMes: false });
  };
  const porPessoa = Object.keys(membros).map(n => [n, (emMes ? doMes : daSemana).filter(e => e.owner === n).length]);
  const camadas = st.camadasDe(user);

  const faixa = ({ e, i, f }) => (
    <View key={e.id} style={{ flex: f - i + 1, paddingHorizontal: MEIO_INTERVALO }}>
      <View accessibilityLabel={`${e.title}${e.who ? ` · ${e.who}` : ''}`}
        style={{ minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: S.md, paddingHorizontal: S.md,
          borderRadius: R_INNER, backgroundColor: e.ate && e.ate > e.day ? t.actBg : t.surface, borderWidth: 1, borderColor: t.divider }}>
        <Icon name={e.diaDaCasa === 'escola' ? 'escola' : e.diaDaCasa === 'aniversario' ? 'bolo' : 'feriado'} size={16} color={t.titulo} />
        <Text numberOfLines={1} style={{ flexShrink: 1, minWidth: 0, fontFamily: FONT.body, fontSize: 14, color: t.text1 }}>
          {e.title}
          {e.who ? <Text style={{ fontFamily: FONT.ui, fontSize: 13, color: t.text3 }}>{` · ${e.who}`}</Text> : null}
        </Text>
      </View>
    </View>
  );
  const pista = (l, n) => {
    const partes = [];
    for (let c = 0; c < 7;) {
      const x = l.find(o => o.i === c);
      if (x) { partes.push(faixa(x)); c = x.f + 1; } else { partes.push(<View key={`v${c}`} style={{ flex: 1 }} />); c++; }
    }
    return <View key={n} style={{ flexDirection: 'row', marginTop: S.md }}>{partes}</View>;
  };
  const evento = (e) => (
    <Pressable key={e.id} onPress={() => abrirEvento(e.id)} accessibilityRole="button" accessibilityLabel={`Abrir ${e.title}`}
      style={({ pressed, hovered }) => ({ minHeight: 44, padding: S.md, gap: S.xs, borderRadius: R_INNER,
        backgroundColor: hovered || pressed ? t.page : t.surface, borderWidth: 1, borderColor: t.divider,
        borderLeftWidth: 4, borderLeftColor: corDoMembro(e.owner, membros[e.owner]?.cor) })}>
      <Text style={{ fontFamily: FONT.ui, fontSize: 13, color: t.text3 }}>{evTime(e.time) || 'Dia todo'}</Text>
      <Text numberOfLines={2} style={{ fontFamily: FONT.body, fontSize: 14, lineHeight: 19, color: t.text1 }}>{e.title}</Text>
      {e.owner || e.who ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm, minWidth: 0 }}>
          <Pessoa t={t} nome={e.owner} membros={membros} tamanho={18} />
          {e.who ? <Nota t={t}>{e.who}</Nota> : null}
        </View>
      ) : null}
    </Pressable>
  );

  return (
    <>
      <Cabecalho t={t} sobre={emMes ? nomeDoMes : intervalo} titulo={`Agenda${quem ? ` · ${quem}` : ''}`}>
        <View style={{ width: 176 }}>
          <Segmented t={t} options={[{ value: 'semana', label: 'Semana' }, { value: 'mes', label: 'Mês' }]}
            value={emMes ? 'mes' : 'semana'} onChange={(v) => set({ agendaEmMes: v === 'mes' })} />
        </View>
        {emMes ? (<>
          <BotaoFantasma t={t} so label="Mês anterior" icone="caretLeft" onPress={() => setMesDesloc(m => m - 1)} />
          <BotaoFantasma t={t} so label="Mês seguinte" icone="caretRight" onPress={() => setMesDesloc(m => m + 1)} />
          {mesDesloc !== 0 ? <BotaoFantasma t={t} label="Este mês" icone={null} onPress={() => setMesDesloc(0)} /> : null}
        </>) : (<>
          <BotaoFantasma t={t} so label="Semana anterior" icone="caretLeft" onPress={() => { setMarcado(null); setDeslocamento(d => d - 1); }} />
          <BotaoFantasma t={t} so label="Semana seguinte" icone="caretRight" onPress={() => { setMarcado(null); setDeslocamento(d => d + 1); }} />
          {deslocamento !== 0 ? <BotaoFantasma t={t} label="Esta semana" icone={null} onPress={() => { setMarcado(null); setDeslocamento(0); }} /> : null}
        </>)}
        <BotaoPrincipal t={t} label="Agendar evento" onPress={() => setPedido(pedidoDe('novo', { dia: TODAY_KEY }))} />
      </Cabecalho>
      {/* Os calendários da semana, e as duas ligações que eram a coluna lateral. */}
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: S.xl, rowGap: S.sm, marginTop: -S.md }}>
        {porPessoa.map(([n, c]) => (
          <View key={n} style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm, minHeight: 44 }}>
            <View style={{ width: 10, height: 10, borderRadius: R.pill, backgroundColor: corDoMembro(n, membros[n]?.cor) }} />
            <Text style={{ fontFamily: FONT.body, fontSize: 14, color: t.text1 }}>{n}</Text>
            <Nota t={t}>{c ? plural(c, 'evento', 'eventos') : '—'}</Nota>
          </View>
        ))}
        <View style={{ flexGrow: 1 }} />
        <Ligacao t={t} label={camadas.municipal ? `Feriado de ${camadas.municipal}` : 'Feriados e escola'}
          onPress={() => setPedido(pedidoDe('camadas'))} />
        <Ligacao t={t} label="Importar do Google" onPress={() => setPedido(pedidoDe('importar'))} />
      </View>
      {emMes ? (
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: S.xl, marginTop: -S.lg }}>
        {/* O mês de bolso. */}
        <View style={{ flex: 6, minWidth: 0, marginHorizontal: -S.xs }}>
          <View style={{ flexDirection: 'row' }}>
            {WD_SHORT.map(w => (
              <View key={w} style={{ flex: 1, minWidth: 0, paddingHorizontal: S.xs }}>
                <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 13, color: t.text3, paddingBottom: S.md,
                  borderBottomWidth: 1, borderBottomColor: t.border }}>{w}</Text>
              </View>
            ))}
          </View>
          {Array.from({ length: nSemanas }, (_, w) => (
            <View key={w} style={{ flexDirection: 'row', marginTop: S.sm }}>
              {celulas.slice(w * 7, w * 7 + 7).map((d, j) => {
                const k = chavesDoMes[w * 7 + j];
                if (d.getMonth() !== mes) {
                  // Os dias dos meses ao lado: só o número, sem caixa nem alvo.
                  return (
                    <View key={k} style={{ flex: 1, minWidth: 0, height: ALTURA_DO_DIA, paddingHorizontal: S.xs }}>
                      <Text style={{ padding: S.md, fontFamily: FONT.display, fontSize: 15, color: t.text3 }}>{d.getDate()}</Text>
                    </View>
                  );
                }
                const evs = doDia(k);
                // Os sinais da casa de UM dia, o feriado à frente (1.51.1). O que
                // dura vários dias não leva sinal: é a tinta da célula.
                const casa = daCasaNoDia(k).filter(e => !(e.ate && e.ate > e.day))
                  .sort((a, b) => ORDEM_DA_CASA[a.diaDaCasa] - ORDEM_DA_CASA[b.diaDaCasa]);
                const tinta = emPeriodo(k);
                const ehHoje = k === TODAY_KEY;
                const ehEscolhido = k === marcado;
                const resto = evs.length - PONTOS_DO_DIA;
                return (
                  <View key={k} style={{ flex: 1, minWidth: 0, paddingHorizontal: S.xs }}>
                    <Pressable onPress={() => escolherDia(d)} accessibilityRole="button"
                      accessibilityLabel={`${d.getDate()} de ${MESES[mes]}${periodos.filter(p => p.k <= k && k <= p.ate).map(p => ` · ${p.e.curto || p.e.title}`).join('')}${casa.map(e => ` · ${e.curto || e.title}`).join('')}${evs.length ? ` · ${plural(evs.length, 'evento', 'eventos')}` : ''} — ver na lista`}
                      style={({ pressed, hovered }) => ({ height: ALTURA_DO_DIA, padding: S.md, gap: S.xs, overflow: 'hidden',
                        borderRadius: R_INNER, backgroundColor: tinta ? t.actBg : t.surface, opacity: pressed ? 0.8 : 1,
                        borderWidth: ehHoje || ehEscolhido ? 2 : 1,
                        borderColor: ehHoje ? t.titulo : ehEscolhido || hovered ? t.actBrd : t.divider })}>
                      <Text style={{ fontFamily: FONT.display, fontSize: 15, fontWeight: '500', color: ehHoje || ehEscolhido ? t.actFg : t.text1 }}>{d.getDate()}</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.xs, minWidth: 0 }}>
                        {casa.map(e => <Icon key={e.id} name={ICONE_DA_CASA[e.diaDaCasa] || 'feriado'} size={12} color={t.titulo} />)}
                        {evs.slice(0, PONTOS_DO_DIA).map(e => (
                          <View key={e.id} style={{ width: 6, height: 6, borderRadius: R.pill, backgroundColor: corDoMembro(e.owner, membros[e.owner]?.cor) }} />
                        ))}
                        {resto > 0 ? <Text style={{ fontFamily: FONT.ui, fontSize: 11, fontWeight: '600', color: t.actFg }}>{`+${resto}`}</Text> : null}
                      </View>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          ))}
          {periodos.length ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm, marginTop: S.md, paddingHorizontal: S.xs }}>
              <View style={{ width: 14, height: 14, borderRadius: R.sm, backgroundColor: t.actBg, borderWidth: 1, borderColor: t.divider }} />
              <Nota t={t}>{`Em tinta: ${[...new Set(periodos.map(p => p.e.curto || p.e.title))].join(', ')}`}</Nota>
            </View>
          ) : null}
        </View>
        {/* A lista do mês: só os dias com alguma coisa, hoje e o escolhido. */}
        <View style={{ flex: 5, minWidth: 0 }}>
          {lista.map(x => {
            const ehPeriodo = x.tipo === 'periodo';
            const ehHoje = !ehPeriodo && x.k === TODAY_KEY;
            const ehEscolhido = !ehPeriodo && x.k === marcado;
            const vazio = !ehPeriodo && !x.casa.length && !x.eventos.length;
            return (
              <View key={ehPeriodo ? `p${x.e.id}` : x.k} ref={ehPeriodo ? undefined : (n) => { linhasDaLista.current[x.k] = n; }}
                style={{ flexDirection: 'row', gap: S.lg, padding: S.md, borderBottomWidth: 1, borderBottomColor: t.divider,
                  ...(ehEscolhido ? { backgroundColor: t.actBg, borderRadius: R_INNER } : {}) }}>
                {/* Quando o dia começa por um evento (um alvo de 44), o nome do dia
                    desce até à linha dele. */}
                <View style={{ width: 72, paddingTop: !ehPeriodo && !x.casa.length && x.eventos.length ? S.md : 0 }}>
                  <Text style={{ fontFamily: FONT.display, fontSize: 15, fontWeight: '500', color: ehHoje || ehEscolhido ? t.actFg : t.text1 }}>
                    {ehPeriodo ? (x.k === x.ate ? `${dataDaChave(x.k).getDate()}` : `${dataDaChave(x.k).getDate()} – ${dataDaChave(x.ate).getDate()}`) : rotuloDoDia(x.k)}
                  </Text>
                  {ehHoje ? <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.actFg }}>hoje</Text> : null}
                </View>
                <View style={{ flex: 1, minWidth: 0, gap: S.sm }}>
                  {(ehPeriodo ? [x.e] : x.casa).map(e => (
                    <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, minWidth: 0 }}>
                      <Icon name={ICONE_DA_CASA[e.diaDaCasa] || 'feriado'} size={16} color={t.titulo} />
                      <Text numberOfLines={1} style={{ flexShrink: 1, minWidth: 0, fontFamily: FONT.body, fontSize: 14, color: t.text1 }}>
                        {ehPeriodo ? e.curto || e.title : e.title}
                        {e.who ? <Text style={{ fontFamily: FONT.ui, fontSize: 13, color: t.text3 }}>{` · ${e.who}`}</Text> : null}
                      </Text>
                    </View>
                  ))}
                  {ehPeriodo ? null : x.eventos.map(e => (
                    <Pressable key={e.id} onPress={() => abrirEvento(e.id)} accessibilityRole="button" accessibilityLabel={`Abrir ${e.title}`}
                      style={({ pressed, hovered }) => ({ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: S.md, paddingHorizontal: S.md,
                        marginHorizontal: -S.md, borderRadius: R_INNER, backgroundColor: hovered || pressed ? t.page : 'transparent' })}>
                      <View style={{ width: 3, alignSelf: 'stretch', marginVertical: S.md, borderRadius: R.sm, backgroundColor: corDoMembro(e.owner, membros[e.owner]?.cor) }} />
                      <Text style={{ width: 44, fontFamily: FONT.ui, fontSize: 13, color: t.text3 }}>{evTime(e.time) || 'Dia'}</Text>
                      <Text numberOfLines={1} style={{ flex: 1, minWidth: 0, fontFamily: FONT.body, fontSize: 14, color: t.text1 }}>
                        {e.title}
                        {e.who ? <Text style={{ fontFamily: FONT.ui, fontSize: 13, color: t.text3 }}>{` · ${e.who}`}</Text> : null}
                      </Text>
                    </Pressable>
                  ))}
                  {vazio ? <Text style={{ fontFamily: FONT.ui, fontSize: 13, color: t.text3 }}>Nada marcado</Text> : null}
                  {ehEscolhido ? (
                    <View style={{ flexDirection: 'row', columnGap: S.lg, flexWrap: 'wrap' }}>
                      <Ligacao t={t} label="Agendar neste dia" onPress={() => setPedido(pedidoDe('novo', { dia: x.k }))} />
                      <Ligacao t={t} label="Ver a semana" onPress={() => abrirSemanaDe(dataDaChave(x.k))} />
                    </View>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      </View>
      ) : (
      <View style={{ marginHorizontal: -MEIO_INTERVALO, marginTop: -S.lg }}>
        <View style={{ flexDirection: 'row' }}>
          {dias.map((d, i) => {
            const ehHoje = chaves[i] === TODAY_KEY;
            // O dia de onde se veio, do mês: o cabeçalho da coluna em tinta.
            const ehMarcado = chaves[i] === marcado && !ehHoje;
            return (
              <View key={chaves[i]} style={{ flex: 1, minWidth: 0, paddingHorizontal: MEIO_INTERVALO }}>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: S.sm, paddingBottom: S.md,
                  ...(ehMarcado ? { backgroundColor: t.actBg, borderTopLeftRadius: R_INNER, borderTopRightRadius: R_INNER,
                    marginHorizontal: -S.xs, paddingHorizontal: S.xs, marginTop: -S.md, paddingTop: S.md } : {}),
                  borderBottomWidth: 2, borderBottomColor: ehHoje ? t.titulo : ehMarcado ? t.actBrd : t.border }}>
                  <Text style={{ fontFamily: FONT.display, fontSize: 22, fontWeight: '500', color: ehHoje || ehMarcado ? t.actFg : t.text1 }}>{d.getDate()}</Text>
                  <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: FONT.ui, fontSize: 13, fontWeight: ehHoje ? '600' : '400', color: ehHoje ? t.actFg : t.text3 }}>
                    {`${WD_SHORT[(d.getDay() + 6) % 7]}${ehHoje ? ' · hoje' : ''}`}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
        {pistas.map(pista)}
        <View style={{ flexDirection: 'row', alignItems: 'stretch', minHeight: ALTURA_DA_SEMANA, marginTop: S.md }}>
          {dias.map((d, i) => {
            const k = chaves[i];
            const doK = doDia(k);
            const agendar = (o) => o.hovered || o.focused || o.pressed;
            return (
              <View key={k} style={{ flex: 1, minWidth: 0, paddingHorizontal: MEIO_INTERVALO, gap: S.md }}>
                {doK.map(evento)}
                <Pressable onPress={() => setPedido(pedidoDe('novo', { dia: k }))} accessibilityRole="button" accessibilityLabel={`Agendar ${nomeDoDia(d)}`}
                  style={(o) => ({ minHeight: 44, flexGrow: 1, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', gap: S.sm,
                    paddingTop: S.md, borderRadius: R_INNER, borderWidth: 1, borderStyle: 'dashed',
                    borderColor: agendar(o) ? t.actBrd : 'transparent', opacity: o.pressed ? 0.7 : 1 })}>
                  {(o) => agendar(o) ? (<>
                    <Icon name="plus" size={14} color={t.actFg} />
                    <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.actFg }}>Agendar</Text>
                  </>) : null}
                </Pressable>
              </View>
            );
          })}
        </View>
      </View>
      )}
      {pedirNoEcra ? null : <AgendaMobile t={t} user={user} soFolhas pedido={pedido} abrir={abrir || abrirInicial}
        abrirImportar={abrirImportar} onImportarAberto={onImportarAberto} />}
    </>
  );
}

// ── A casca ──────────────────────────────────────────────────────────────────
// `vista`: uma vista de ecrã inteiro aberta (Saúde, Equipamentos, Gestão…) —
// desenha-se no lugar do conteúdo, até 760 de largura (a do conteúdo se for `largo`).
// `resultados`: a pesquisa, quando há texto escrito no campo do Início.
// A largura do conteúdo (1.41.3, 23/12/2026, «quando o ecrã é maior»): 1120
// era um teto fixo, e num ecrã de 2560 sobrava mais de metade da janela. Agora
// é o espaço que há ao lado do menu, nunca abaixo de 1120 nem acima de 1680 —
// as linhas planas levam o nome à esquerda e o valor à direita, e mais largo
// do que isso o olho perde a linha. Até ~1470 px de janela nada muda.
export const LARGURA_MINIMA_DO_CONTEUDO = 1120;
export const LARGURA_MAXIMA_DO_CONTEUDO = 1680;
export const larguraDoConteudo = (janela) =>
  Math.min(LARGURA_MAXIMA_DO_CONTEUDO, Math.max(LARGURA_MINIMA_DO_CONTEUDO, janela - 248 - S.xl * 4));

// O caminho da página (as migalhas). Uma função à parte porque as folhas do
// ecrã do separador vivem fora da casca, na raiz da app (1.52.0), e leem-no.
export function caminhoDaCasca({ tab, quem, vista, caminho, pesquisa, irPara }) {
  const inicio = { chave: 'inicio', titulo: 'Início', ir: () => irPara('inicio') };
  const filtro = quem && FILTRAM_POR_PESSOA.includes(tab) ? ` · ${quem}` : '';
  const separador = tab === 'inicio' ? [inicio] : [inicio, { chave: tab, titulo: rotuloDoSeparador(tab) + filtro, ir: () => irPara(tab) }];
  const passos = vista ? [...separador, ...(caminho || [])]
    : tab === 'inicio' && pesquisa ? [inicio, { chave: 'pesquisa', titulo: `Pesquisa: «${pesquisa}»` }]
    : separador;
  return passos;
}

export default function DesktopShell(props) {
  const { t, user, tab, irPara, vista, caminho, membros, nomeDaCasa, onPerfil, pesquisa, resultados, sobreposicoes } = props;
  const st = useStore();
  const largura = larguraDoConteudo(useWindowDimensions().width);
  // O «Quem» do menu lateral: filtra as Tarefas e a Agenda. Desde a 1.50.0
  // vive na raiz da app e é o mesmo filtro das Tarefas do telemóvel.
  const [quemLocal, setQuemLocal] = useState(null);
  const quem = props.setQuem ? props.quem : quemLocal;
  const setQuem = props.setQuem || setQuemLocal;
  const ecras = {
    inicio: () => <InicioDesktop {...props} go={irPara} />,
    painel: () => <PainelDesktop {...props} />,
    dinheiro: () => <DinheiroDesktop {...props} />,
    tarefas: () => <TarefasDesktop {...props} quem={quem} />,
    compras: () => <ComprasDesktop {...props} go={irPara} />,
    agenda: () => <AgendaDesktop {...props} quem={quem} dia={props.diaDaAgenda} onDia={props.onDiaDaAgenda} />,
  };
  // As contagens do menu — o que está por fazer em cada área, e mais nada.
  const ativas = st.allTasks().filter(x => !st.estadoDaTarefa(x).arquivada
    && !st.s.done[x.id] && !st.estadoDaTarefa(x).concluida);
  const needs = precisaDeSi(st, t, { user, go: irPara, onEquip: props.onEquip, onFicha: props.onFicha, onSaude: props.onSaude,
    agendaPorLigar: props.agendaPorLigar, onLigarAgenda: props.onLigarAgenda, onSemana: () => {},
    pedidoDeLimpeza: props.pedidoDeLimpeza, onPedidoDeLimpeza: props.onPedidoDeLimpeza });
  const contagens = {
    inicio: needs.length || '',
    tarefas: (quem ? ativas.filter(x => x.who === quem) : ativas).length || '',
    compras: st.allItems().filter(porApanhar(st.s.status)).length || '',
    agenda: st.allEvents().filter(e => e.day === TODAY_KEY && podeVerEvento(e, user, membros) && vaiAo(e, quem)).length || '',
  };
  const pessoas = Object.keys(membros).map(nome => ({ nome, n: ativas.filter(x => x.who === nome).length }))
    .filter(p => p.n || p.nome === quem);
  // O caminho desta página — o mesmo que as folhas abertas sobre ela continuam
  // (`CaminhoDaPagina`, lido pela `Sheet`). O Início é a raiz de tudo.
  const passos = caminhoDaCasca({ tab, quem, vista, caminho, pesquisa, irPara });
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
          <View style={{ width: '100%', maxWidth: largura, alignSelf: 'center', gap: S.xl }}>
            <View style={{ marginBottom: -S.lg }}><Migalhas t={t} passos={passos} /></View>
            {vista ? (
              <>
                <View style={{ gap: 2 }}>
                  <Text style={{ fontFamily: FONT.display, fontSize: 28, fontWeight: '500', color: t.text1 }}>{vista.titulo}</Text>
                  <Text style={{ fontFamily: FONT.ui, fontSize: 13, color: t.text3 }}>{vista.sub()}</Text>
                </View>
                <View style={{ width: '100%', maxWidth: vista.largo ? largura : 760, gap: S.xl }}>{vista.render()}</View>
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
