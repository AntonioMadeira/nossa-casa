import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, TextInput, useColorScheme } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from './store';
import { buildTheme, onChrome, S, R, FONT, SCHEMES, corDoMembro, chromeDaCrianca, elev, LARGURA_APP } from './theme';
import { EUR, parseKey, pad2, plural, legendaDaTarefa, TODAY_KEY, dayLabel } from './format';
import { fazAnos } from './aniversarios';
import Icon from './Icon';
import { MarcaDeAgua, raioDoCampo, raioDaPeca, Toggle } from './ui';
import { useIsDesktop } from './desktop/useIsDesktop';
import { Compacto } from './densidade';
import { ItemDoMenu, Cabecalho as CabecalhoDaPagina, MarcaDoMenu } from './desktop/PecasDoMenu';
import { RAIO } from './visual-novo';
import { Card, SectionTitle, Pill, Empty, Label, Primary, Tile, Row, Avatar, avatarDe, Linha, BotaoCompacto, NumField, MarcaDeEstado, MARCA_DA_CRIANCA } from './ui';
import Sheet from './Sheet';
import Confirm from './Confirm';
import CampoDeEscolha from './CampoDeEscolha';
import EscolherAvatar from './sheets/EscolherAvatar';
import ProporTroca from './sheets/ProporTroca';
import EscolhaDeEsquema from './EsquemaDeCor';
import Figura from './Avatares';
import Resultados from './screens/Resultados';
import { indexar } from './pesquisa';
import { estadoDoArtigo, daIda } from './compras-estado';
import { nomeDoCorredor } from './data';

// A folha «O meu perfil» — o que é da criança e só dela: o avatar (figura e
// cor), o esquema de cor, e o PIN com que entra.
//
// 10/09/2026 — o dono da casa: «as crianças também podem escolher esquema de
// cor e avatar». As duas escolhas são EXACTAMENTE as dos adultos — a mesma
// folha de avatar e as mesmas seis bolas — e sobem pelos mesmos caminhos: a
// figura e a cor pela rota `/api/membro/aspeto`, que escreve no próprio membro
// autenticado, e o esquema pela linha de `preferencias` da criança, cuja regra
// é `membro = @request.auth.id`. Nada de novo no servidor. A fotografia da
// conta Google fica de fora: a criança não tem conta (§8 da segurança).
function FolhaDoPerfil({ t, kid, onClose }) {
  const { s, membros: MEMBROS, mudarPreferencia } = useStore();
  const [aEscolherAvatar, setAEscolherAvatar] = useState(false);
  const [aMudarPin, setAMudarPin] = useState(false);
  // O esquema vem do servidor como número; um que não exista na lista lê-se
  // como o primeiro, em vez de `SCHEMES[7].name` rebentar a folha.
  const scheme = SCHEMES[s.schemeByUser[kid]] ? s.schemeByUser[kid] : 0;

  return (
    <Sheet t={t} title="O Meu Perfil" sub={`Como ${kid} aparece, e o PIN com que entra`} onClose={onClose}>
      <View style={{ gap: S.xl }}>
        <View>
          <SectionTitle t={t}>Aparência</SectionTitle>
          <Row t={t} icon="user" title="Avatar" sub="A figura e a cor com que aparece na casa"
            right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
              <Avatar {...avatarDe(kid, MEMBROS[kid], t.text3)} size={28} />
              <Icon name="caretRight" size={18} color={t.text3} />
            </View>}
            onPress={() => setAEscolherAvatar(true)} />
          {/* O visual novo (1.53.0, opção A de
              design/a-crianca-no-visual-novo-e-no-computador.dc.html): a criança
              liga-o ela, como os adultos no Perfil. Guarda-se na linha DELA em
              `preferencias.visual` e acompanha-a entre aparelhos. A linha não é
              tocável — o toque é o do interruptor (erro #6). */}
          <Row t={t} icon="visual" title="Visual novo"
            sub={s.visualByUser?.[kid]
              ? 'Ligado em todos os meus aparelhos'
              : 'Cabeçalho claro e rodapé em pílula'}
            right={<Toggle t={t} on={!!s.visualByUser?.[kid]} label="Visual novo"
              onPress={() => mudarPreferencia(kid, { visual: !s.visualByUser?.[kid] })} />}
            last />
        </View>

        <View style={{ gap: S.md }}>
          <SectionTitle t={t}>Cor do Perfil</SectionTitle>
          <EscolhaDeEsquema t={t} escolhido={scheme}
            onEscolher={(i) => mudarPreferencia(kid, { esquema: i })} />
          <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 18, color: t.text3 }}>
            {SCHEMES[scheme].name}. Vale só para {kid} — os outros membros mantêm o que escolheram.
          </Text>
        </View>

        <View>
          <SectionTitle t={t}>Entrada</SectionTitle>
          <Row t={t} icon="idcard" title="O meu PIN" sub="Mudar o PIN sabendo o atual"
            right={<Icon name="caretRight" size={18} color={t.text3} />}
            onPress={() => setAMudarPin(true)} last />
        </View>
      </View>

      {/* As folhas empilhadas vivem DENTRO desta, como no Perfil dos adultos:
          o rodapé continua por baixo de todas (INVARIANTE #1). */}
      {aEscolherAvatar ? (
        <Sheet t={t} title="Avatar" sub={`Como ${kid} aparece na casa`}
          onClose={() => setAEscolherAvatar(false)}>
          <EscolherAvatar t={t} user={kid} comFotografia={false}
            onFeito={() => setAEscolherAvatar(false)} />
        </Sheet>
      ) : null}
      {aMudarPin ? <FolhaDoPin t={t} kid={kid} onClose={() => setAMudarPin(false)} /> : null}
    </Sheet>
  );
}

// A criança muda o SEU PIN, sabendo o atual (09/09/2026 — «as crianças podem
// alterar o PIN»). A reposição sem o atual continua a ser de quem administra,
// na Gestão. Três campos e um botão: o que uma criança de sete anos consegue
// fazer sozinha, e o servidor confere tudo outra vez.
function FolhaDoPin({ t, kid, onClose }) {
  const { mudarMeuPin } = useStore();
  const [atual, setAtual] = useState('');
  const [novo, setNovo] = useState('');
  const [outraVez, setOutraVez] = useState('');
  const [erro, setErro] = useState(null);
  const [feito, setFeito] = useState(false);
  const [aGuardar, setAGuardar] = useState(false);

  const campo = {
    marginTop: S.sm, paddingHorizontal: S.md, paddingVertical: S.md, minHeight: 44,
    borderWidth: 1, borderColor: t.border, borderRadius: raioDoCampo(t), backgroundColor: t.card,
    fontFamily: FONT.ui, fontSize: 16, color: t.text1, letterSpacing: 4,
  };
  // O PIN novo tem 6 dígitos, como o servidor exige (`pin.pb.js`); o atual
  // aceita 4 a 6, porque quem ainda tem um PIN antigo de 4 entra com ele.
  const pronto = /^\d{4,6}$/.test(atual) && /^\d{6}$/.test(novo) && /^\d{6}$/.test(outraVez);

  const guardar = async () => {
    if (novo !== outraVez) { setErro('O PIN novo não está igual nas duas caixas.'); return; }
    // Mudar para o mesmo PIN não muda nada, e dizer «PIN mudado» seria mentir.
    if (novo === atual) { setErro('O PIN novo é igual ao atual.'); return; }
    setAGuardar(true);
    const e = await mudarMeuPin(kid, atual, novo);
    setAGuardar(false);
    if (e) { setErro(e); return; }
    setErro(null); setFeito(true);
  };

  return (
    <Sheet t={t} title="O Meu PIN" sub="Seis dígitos, só seus" onClose={onClose}
      action={feito
        ? <Primary t={t} comum label="Fechar" onPress={onClose} />
        : <Primary t={t} comum label={aGuardar ? 'A guardar…' : 'Guardar o PIN novo'}
            disabled={!pronto || aGuardar} onPress={guardar} />}>
      {feito ? (
        <Tile t={t} kind="info">O PIN mudou. Da próxima vez que entrar, use o novo.</Tile>
      ) : (
        <View style={{ gap: S.lg }}>
          <View>
            <Label t={t}>PIN atual</Label>
            <TextInput value={atual} onChangeText={setAtual} keyboardType="numeric" maxLength={6}
              secureTextEntry placeholder="••••••" placeholderTextColor={t.text3}
              accessibilityLabel="PIN atual" style={campo} />
          </View>
          <View>
            <Label t={t}>PIN novo</Label>
            <TextInput value={novo} onChangeText={setNovo} keyboardType="numeric" maxLength={6}
              secureTextEntry placeholder="••••••" placeholderTextColor={t.text3}
              accessibilityLabel="PIN novo" style={campo} />
          </View>
          <View>
            <Label t={t}>PIN novo, outra vez</Label>
            <TextInput value={outraVez} onChangeText={setOutraVez} keyboardType="numeric" maxLength={6}
              secureTextEntry placeholder="••••••" placeholderTextColor={t.text3}
              accessibilityLabel="PIN novo, outra vez" style={campo} />
          </View>
          <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 18, color: t.text3 }}>
            Não pode ter os seis dígitos iguais nem ser uma sequência. Se se esquecer do PIN,
            um adulto define outro na Gestão da Casa.
          </Text>
          {erro ? <Tile t={t} kind="warn">{erro}</Tile> : null}
        </View>
      )}
    </Sheet>
  );
}

// dkey → dd/mm, para a linha do movimento
const dayShort = (k) => {
  const p = parseKey(k);
  return p ? `${pad2(p.d)}/${pad2(p.m + 1)}` : null;
};

// ⚠ O `TaskIcon` SAIU (16/09/2026). Era um `checkSquare` pintado de três
// cores, e a linha de tarefa passou a usar a `MarcaDeEstado` — a mesma dos
// adultos e a mesma da lista de compras desta app, um separador ao lado.

// Linha de tarefa da criança
function KidTaskRow({ t, task, kid, onPress }) {
  const { s, estadoDaTarefa } = useStore();
  // Concluída à hora marcada, ou à espera de um adulto (02/12/2026).
  const estado = estadoDaTarefa(task);
  // Três estados: por fazer, «a confirmar» (a criança marcou, um adulto ainda
  // não deu por feita) e feita (confirmada). A criança marca e desmarca a sua;
  // o que um adulto já confirmou não se desfaz daqui — e o servidor também
  // não deixaria.
  const isDone = !!s.done[task.id] || estado.concluida;
  const isPending = !isDone && (!!s.pending[task.id] || estado.aguarda);

  // ⚠ Na web é o `aria-pressed` que diz o estado, e não o `aria-checked`: o
  // papel aqui é `button`, e num botão que alterna o atributo é o `pressed` —
  // o `checked` só vale num `checkbox`, num `radio` ou num `switch`. O «mixed»
  // é a tarefa marcada pela criança e ainda por confirmar por um adulto.
  return (
    <Pressable onPress={isDone ? undefined : onPress} disabled={isDone}
      accessibilityRole="button"
      accessibilityLabel={task.title}
      accessibilityState={{ checked: isDone ? true : isPending ? 'mixed' : false, disabled: isDone }}
      aria-pressed={isDone ? true : isPending ? 'mixed' : false}
      style={({ pressed }) => ({
        minHeight: 64, paddingHorizontal: 16, paddingVertical: 12,
        flexDirection: 'row', alignItems: 'center', gap: 16,
        borderBottomWidth: 1, borderBottomColor: t.divider,
        opacity: isDone ? 0.6 : 1,
        backgroundColor: pressed ? t.subtle : 'transparent',
      })}>

      <View style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}>
        {/* ⚠ A MESMA MARCA DOS ADULTOS (16/09/2026). Era um quadrado de visto
            (`checkSquare`) pintado de três cores — o mesmo glifo nos três
            estados, só a cor a distingui-los, e por fazer era um quadrado
            cinzento com um visto já lá dentro.

            No mesmo telemóvel, um separador ao lado, a lista de compras desta
            criança já mostrava a `MarcaDeEstado`: círculo vazio por apanhar,
            visto na cor do perfil apanhado. «Feito» tinha duas caras a uma
            passagem de distância. */}
        <MarcaDeEstado t={t} size={MARCA_DA_CRIANCA}
          estado={isDone ? 'marcado' : isPending ? 'aguarda' : 'por-marcar'} />
      </View>

      <View style={{ flex: 1, gap: 4 }}>
        <Text numberOfLines={2} style={{
          fontFamily: FONT.body, fontSize: 17, fontWeight: isDone ? '400' : '500',
          color: isDone ? t.text3 : t.text2,
          textDecorationLine: isDone ? 'line-through' : 'none',
        }}>{task.title}</Text>
        {/* ⚠ A legenda vem do `legendaDaTarefa`, como nas Tarefas e no Início
            (16/09/2026). Estava escrita à mão, e dizia coisas diferentes: a
            criança lia «A confirmar por um adulto» onde a mãe, na mesma linha,
            lia «Feito — a aguardar confirmação»; e uma tarefa confirmada não
            dizia nada — a legenda desaparecia e ficava o `meta`, se houvesse.
            A frase de «à espera» fica mais explícita para a criança, e é isso
            que o terceiro argumento faz. */}
        <Text numberOfLines={1} style={{
          fontFamily: FONT.ui, fontSize: 12,
          color: isPending ? t.state.warnTexto : t.text3,
        }}>{isPending ? 'A confirmar por um adulto'
            : legendaDaTarefa({ ...task, who: '' }, null,
                { feita: isDone, recorrente: !!task.recur })}</Text>
      </View>

      {useStore().pontosNasTarefas && task.pts > 0 ? (
        <Pill label={`${task.pts} pt`} fg={t.text2} bg={t.subtle} border={t.border} />
      ) : null}
    </Pressable>
  );
}

// Uma parcela do cofre. O sinal vem do próprio movimento.
function VaultTransaction({ t, entry }) {
  const isCredit = entry.delta >= 0;
  const day = entry.day ? dayShort(entry.day) : null;

  return (
    <View style={{
      flexDirection: 'row', alignItems: 'center', gap: S.md,
      minHeight: 52, paddingHorizontal: 16, paddingVertical: 12,
      borderBottomWidth: 1, borderBottomColor: t.divider,
    }}>
      <View style={{
        width: 36, height: 36, borderRadius: R.pill,
        backgroundColor: isCredit ? t.state.okBg : t.subtle,
        alignItems: 'center', justifyContent: 'center',
      }}>
        <Icon name={isCredit ? 'caretUp' : 'caretDown'} size={18}
          color={isCredit ? t.state.okTexto : t.text3} />
      </View>

      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{
          fontFamily: FONT.body, fontSize: 15, color: t.text2,
        }}>{entry.label}</Text>
        {day ? <Text style={{
          fontFamily: FONT.ui, fontSize: 12, color: t.text3,
        }}>{day}</Text> : null}
      </View>

      <Text style={{
        fontFamily: FONT.display, fontSize: 15, fontWeight: '600',
        color: isCredit ? t.state.okTexto : t.text2,
      }}>
        {isCredit ? '+' : '−'}{EUR(Math.abs(entry.delta))}
      </Text>
    </View>
  );
}

// ── Uma troca de tarefas, vista pela criança ─────────────────────────────────
//
// «Léo propõe: «Pôr o lixo na rua» pela sua «Regar as plantas»» com «Aceitar a
// troca» e «Recusar»; a própria proposta com «Retirar a proposta»; a aceite
// sem botões — desfazer é dos adultos. (12/09/2026 — a oitava das dez.)
function LinhaDeTroca({ t, tr, kid }) {
  const { aceitarTroca, desfazerTroca, aoNome } = useStore();
  const [erro, setErro] = useState(null);
  const aceite = !!tr.aceiteEm;
  const paraMim = !aceite && tr.quemPara === kid;
  const minha = !aceite && tr.quemDe === kid;
  const outro = tr.quemDe === kid ? tr.quemPara : tr.quemDe;
  // Frases únicas num só nó de texto: com dois nós, o leitor de ecrã e o
  // guarda leem um espaço a mais no meio.
  const frase = aceite
    ? (tr.quemDe === kid
      ? `Trocou com ${outro}: hoje faz «${tr.tarefaPara}» em vez de «${tr.tarefaDe}»`
      : `Trocou com ${outro}: hoje faz «${tr.tarefaDe}» em vez de «${tr.tarefaPara}»`)
    : paraMim
      ? `${tr.quemDe} propõe: «${tr.tarefaDe}» pela sua «${tr.tarefaPara}»`
      : `Propôs ${aoNome(tr.quemPara)}: «${tr.tarefaDe}» pela «${tr.tarefaPara}»`;
  const estado = aceite ? 'aceite' : paraMim ? 'a aceitar' : 'à espera';
  return (
    <Linha t={t}>
      <View style={{ gap: S.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 44 }}>
          <Icon name="swap" size={24} color={aceite ? t.state.okTexto : t.state.infoTexto} />
          <Text style={{ flex: 1, fontFamily: FONT.body, fontSize: 15, lineHeight: 21, color: t.text2 }}>{frase}</Text>
          {aceite
            ? <Pill label={estado} fg={t.state.okTexto} bg={t.state.okBg} border={t.state.okBorder} />
            : <Pill label={estado} fg={t.state.infoDeep} bg={t.state.infoBg} border={t.state.info} />}
        </View>
        {paraMim ? (
          <View style={{ flexDirection: 'row', gap: S.sm }}>
            <BotaoCompacto t={t} tom="comum" label="Aceitar a troca" onPress={() => setErro(aceitarTroca(kid, tr.id))} />
            <BotaoCompacto t={t} label="Recusar" etiqueta="Recusar a troca" onPress={() => setErro(desfazerTroca(kid, tr.id))} />
          </View>
        ) : minha ? (
          <BotaoCompacto t={t} label="Retirar a proposta" onPress={() => setErro(desfazerTroca(kid, tr.id))} />
        ) : null}
        {erro ? <Tile t={t} kind="warn">{erro}</Tile> : null}
      </View>
    </Linha>
  );
}

// Vista de Tarefas
function KidTasksView({ t, kid, tasks }) {
  const st = useStore();
  const [aTrocar, setATrocar] = useState(false);
  // As trocas de hoje que lhe dizem respeito, e se há com quem trocar.
  const trocas = st.trocasDe(kid);
  const paraTrocar = st.tarefasParaTrocar(kid);
  const podePropor = paraTrocar.minhas.length > 0 && paraTrocar.deles.length > 0;
  // `done` vive dentro de `s`, não à cabeça da loja. Desestruturado assim
  // ficava undefined e `done[x.id]` rebentava no primeiro id — «Cannot read
  // properties of undefined (reading 'lixo')». O modo criança inteiro era um
  // ecrã branco, e nada no ecrã dizia porquê: o erro fica só na consola.
  // As outras três leituras neste ficheiro já usavam `s.done`.
  const { s } = st;
  const done = s.done;

  const tasksByKid = tasks.filter(x => x.who === kid);
  const todayTasks = tasksByKid.filter(x => !done[x.id]);
  // Os pontos ganhos na semana, que é o mesmo número que o cabeçalho mostra
  // como «por pagar». Contava a soma das tarefas ainda por fazer: dava 5 onde
  // a referência 28 mostra 14, e descia à medida que a criança trabalhava —
  // exactamente ao contrário do que um contador de pontos deve fazer.
  const weekPts = st.kidPts[kid] || 0;
  // Os testes dela, nas duas semanas que vêm (21/12/2026, «a criança vê os
  // testes»). Só a data e a disciplina: sem nota, sem contagem decrescente a
  // vermelho. O servidor só devolve os que ela pode ver.
  const testes = st.testesProximos ? st.testesProximos(kid, 14, kid) : [];
  // Os aniversários de que ela é avisada (21/12/2026). Sem prenda: a prenda
  // vai para a lista em «Só os adultos», e isso é deles.
  const aniversarios = st.avisosDeAniversarioPara ? st.avisosDeAniversarioPara(kid) : [];

  return (
    <ScrollView style={{ flex: 1, minHeight: 0 }}
      contentContainerStyle={{ paddingBottom: S.xl }}>

      {/* Cartão de resumo */}
      <View style={{ paddingHorizontal: 16, paddingTop: 16, gap: S.md }}>
        <View style={{ flexDirection: 'row', gap: S.md }}>
          <View style={{
            flex: 1, backgroundColor: t.card, borderRadius: raioDaPeca(t),
            borderWidth: 1, borderColor: t.border,
            paddingHorizontal: 16, paddingVertical: 14, gap: 8,
            alignItems: 'center', justifyContent: 'center',
          }}>
            <Text style={{
              fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.text3,
            }}>Por fazer hoje</Text>
            <Text style={{
              fontFamily: FONT.display, fontSize: 26, fontWeight: '600', color: t.text2,
            }}>{todayTasks.length}</Text>
          </View>

          {/* Sem pontos, o cartão sai e o «Por fazer hoje» fica com a
              largura toda — em vez de um número vazio ao lado dele. */}
          {st.pontosNasTarefas ? (
          <View style={{
            flex: 1, backgroundColor: t.card, borderRadius: raioDaPeca(t),
            borderWidth: 1, borderColor: t.border,
            paddingHorizontal: 16, paddingVertical: 14, gap: 8,
            alignItems: 'center', justifyContent: 'center',
          }}>
            <Text style={{
              fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.text3,
            }}>Pontos da semana</Text>
            <Text style={{
              fontFamily: FONT.display, fontSize: 26, fontWeight: '600', color: t.text2,
            }}>{weekPts}</Text>
          </View>
          ) : null}
        </View>
      </View>

      {testes.length > 0 ? (
        <View style={{ marginTop: S.xl, gap: S.md }}>
          <View style={{ paddingHorizontal: 16 }}>
            <SectionTitle t={t}>Os Meus Testes</SectionTitle>
          </View>
          <View style={{ marginHorizontal: 16 }}>
            {testes.map((e, i) => (
              <Linha key={e.id} t={t} last={i === testes.length - 1}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
                  <Icon name="escola" size={20} color={t.titulo} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text1 }}>{e.disciplina || e.title}</Text>
                    <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>
                      {`${dayLabel(e.day)}${e.dias > 1 ? ` · daqui a ${plural(e.dias, 'dia', 'dias')}` : ''}`}
                    </Text>
                  </View>
                </View>
              </Linha>
            ))}
          </View>
        </View>
      ) : null}

      {aniversarios.length > 0 ? (
        <View style={{ marginTop: S.xl, gap: S.md }}>
          <View style={{ paddingHorizontal: 16 }}>
            <SectionTitle t={t}>Aniversários</SectionTitle>
          </View>
          <View style={{ marginHorizontal: 16 }}>
            {aniversarios.map((a, i) => (
              <Linha key={a.id} t={t} last={i === aniversarios.length - 1}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
                  <Icon name="bolo" size={20} color={t.titulo} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text1 }}>{a.nome}</Text>
                    <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>
                      {[a.faltam === 0 ? 'Hoje' : dayLabel(a.dia), fazAnos(a.idade)].filter(Boolean).join(' · ')}
                    </Text>
                  </View>
                </View>
              </Linha>
            ))}
          </View>
        </View>
      ) : null}

      {/* As trocas de hoje — só quando há alguma que lhe diga respeito. */}
      {trocas.length > 0 ? (
        <View style={{ marginTop: S.xl, gap: S.md }}>
          <View style={{ paddingHorizontal: 16 }}>
            <SectionTitle t={t}>Trocas</SectionTitle>
          </View>
          <View style={{ marginHorizontal: 16 }}>
            {trocas.map(tr => <LinhaDeTroca key={tr.id} t={t} tr={tr} kid={kid} />)}
          </View>
        </View>
      ) : null}

      {/* Lista de tarefas */}
      <View style={{ marginTop: S.xl, gap: S.md }}>
        <View style={{ paddingHorizontal: 16 }}>
          <SectionTitle t={t}>As Minhas Tarefas</SectionTitle>
        </View>
        {tasksByKid.length > 0 ? (
          /* Linhas planas, sem cartão — desenho C (09/09/2026). A linha já
             traz a sua divisória. */
          <View style={{ marginHorizontal: 16 }}>
            {tasksByKid.map((task, idx) => (
              <KidTaskRow
                key={task.id}
                t={t}
                // A tarefa trocada diz de quem era: «Troca com o Léo · só hoje».
                task={task.trocadaCom ? { ...task, meta: `Troca com ${task.trocadaCom} · só hoje` } : task}
                kid={kid}
                // ⚠ Pela loja, como CRIANÇA: a tarefa fica «a confirmar», não
                // feita — é um adulto que a dá por feita, e são os pontos dele
                // que contam (`docs/funcionalidades.md` §3.12). Escrevia `done`
                // directamente: a criança confirmava-se a si própria, e nada
                // subia ao servidor. Apanhado em 10/09/2026.
                onPress={() => st.tapTask(task.id, true)}
              />
            ))}
          </View>
        ) : (
          <Empty t={t} icon="checkSquare" title="Sem tarefas agora" hint="Bom trabalho!" />
        )}
        {/* Propor uma troca: um botão por baixo da lista, e não na linha da
            tarefa — uma linha, um destino (erro #6 do CLAUDE.md). Só quando
            há uma tarefa sua e uma de um irmão que se possam trocar. */}
        {podePropor ? (
          <View style={{ marginHorizontal: 16 }}>
            <Primary t={t} comum icon="swap" label="Propor uma troca" sub="Uma tarefa sua por uma do irmão, só hoje"
              onPress={() => setATrocar(true)} />
          </View>
        ) : null}
      </View>

      {aTrocar ? <ProporTroca t={t} kid={kid} onClose={() => setATrocar(false)} /> : null}
    </ScrollView>
  );
}

// ── As Compras da criança ────────────────────────────────────────────────────
//
// 11/09/2026 — a documentação dizia «a lista é de todos: as crianças também
// pedem artigos», e a app da criança não tinha lista nenhuma. Passa a ter: a
// lista da casa, corredor a corredor, e «Pedir um artigo». SEM preços — o modo
// criança não mostra dinheiro da casa — e SEM as prendas: um artigo «só adultos» não
// chega sequer ao telemóvel dela (INVARIANTE #3, na regra de leitura do
// servidor). O filtro daqui é para a demonstração sem servidor e para o que já
// estivesse gravado neste aparelho.
function FolhaPedirArtigo({ t, kid, onClose }) {
  const { criarArtigo, corredores: seccoes, iconeDaSeccao } = useStore();
  const [rotulo, setRotulo] = useState('');
  const [seccao, setSeccao] = useState(seccoes[0] || null);
  const pronto = !!rotulo.trim();
  const pedir = () => {
    if (!pronto) return;
    // Pela loja, como tudo o resto: é ela que o manda ao servidor, com o
    // `pedido_por` da criança. A visibilidade é sempre «familia» — a criança
    // não esconde artigos aos adultos.
    criarArtigo({ label: rotulo, section: seccao || seccoes[0], est: 0, staple: false, by: kid, vis: 'familia' });
    onClose();
  };
  return (
    <Sheet t={t} title="Pedir um Artigo" sub="Entra na lista da casa, com o seu nome" onClose={onClose}
      action={<Primary t={t} comum label="Pedir" disabled={!pronto} onPress={pedir} />}>
      <View style={{ gap: S.lg }}>
        <View style={{ gap: S.sm }}>
          <Label t={t}>Artigo</Label>
          <TextInput value={rotulo} onChangeText={setRotulo} maxLength={60}
            placeholder="Ex: Iogurtes de morango" placeholderTextColor={t.text3}
            accessibilityLabel="Nome do artigo"
            style={{ minHeight: 44, paddingHorizontal: S.md, fontFamily: FONT.body, fontSize: 16,
              color: t.text1, borderRadius: raioDoCampo(t), borderWidth: 1, borderColor: t.border, backgroundColor: t.card }} />
        </View>
        {/* ⚠ O mesmo campo das folhas dos adultos (25/09/2026, opção B de
            `design/escolher-corredor.dc.html`), com o `grande` ligado: a app da
            criança tem a letra e as linhas maiores por decisão, como a
            `MARCA_DA_CRIANCA`. Aqui a fila de pastilhas doía mais do que lá —
            a folha dela tem dois campos, e um deles ocupava-a toda. */}
        <CampoDeEscolha t={t} grande rotulo="Corredor" titulo="Corredor"
          sub="Onde este artigo se apanha na loja"
          valor={seccao}
          opcoes={seccoes.map(sec => ({ valor: sec, titulo: nomeDoCorredor(sec), icone: iconeDaSeccao(sec) }))}
          aoEscolher={setSeccao}
          vazio="Esta casa ainda não tem corredores." />
      </View>
    </Sheet>
  );
}

function KidComprasView({ t, kid }) {
  const st = useStore();
  const { s, allItems, corredores: seccoes } = st;
  const [aPedir, setAPedir] = useState(false);
  // Só os desta ida (23/12/2026): o adiado não é para esta semana.
  const visiveis = allItems().filter(i => i.vis !== 'adultos').filter(daIda(s.status));
  const stateOf = (i) => estadoDoArtigo(s.status, i);
  // (O cartão «Jantar de hoje», da ementa da casa, viveu aqui de 11 a 13/09/2026.
  // A ementa saiu da interface por decisão do dono da casa — ver Compras.jsx.)

  return (
    <ScrollView style={{ flex: 1, minHeight: 0 }} contentContainerStyle={{ paddingBottom: S.xl }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 16, gap: S.md }}>
        <Primary t={t} comum label="Pedir um artigo" onPress={() => setAPedir(true)} />
      </View>

      {seccoes.map(sec => {
        const rows = visiveis.filter(i => i.s === sec);
        if (!rows.length) return null;
        return (
          <View key={sec} style={{ marginTop: S.xl, gap: S.md }}>
            <View style={{ paddingHorizontal: 16 }}>
              <SectionTitle t={t}>{nomeDoCorredor(sec)}</SectionTitle>
            </View>
            <View style={{ marginHorizontal: 16 }}>
              {rows.map(i => {
                const done = stateOf(i) === 'done';
                // A faixa do apanhado fica, como na lista dos adultos.
                return (
                  <Linha key={i.id} t={t}
                    faixa={done ? t.state.okBorder : undefined}
                    tinta={done ? t.state.okBg : undefined}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 44 }}>
                      {/* O mesmo marcador das compras dos adultos: círculo
                          vazio por apanhar, visto do acento apanhado. */}
                      <MarcaDeEstado t={t} estado={done ? 'marcado' : 'por-marcar'} size={MARCA_DA_CRIANCA} />
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text numberOfLines={2} style={{ fontFamily: FONT.body, fontSize: 16, color: done ? t.text3 : t.text2,
                          textDecorationLine: done ? 'line-through' : 'none' }}>{i.label}</Text>
                        {i.by ? <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>{i.by}</Text> : null}
                      </View>
                    </View>
                  </Linha>
                );
              })}
            </View>
          </View>
        );
      })}

      {!visiveis.length ? (
        <View style={{ paddingHorizontal: 16, paddingTop: S.xl }}>
          <Empty t={t} icon="storefront" title="A lista está vazia" hint="Peça o primeiro artigo." />
        </View>
      ) : null}

      {aPedir ? <FolhaPedirArtigo t={t} kid={kid} onClose={() => setAPedir(false)} /> : null}
    </ScrollView>
  );
}

// ── O objetivo do cofre ──────────────────────────────────────────────────────
//
// «Bicicleta, 120 €»: a criança escolhe para que junta, e vê a barra a
// encher com a semanada e os bónus. (11/09/2026 — a segunda das dez
// funcionalidades.) O juntado é o saldo do cofre; esta folha só guarda o nome
// e o alvo, pela loja.
function FolhaDoObjetivo({ t, kid, atual, onClose }) {
  const { definirObjetivo, apagarObjetivo } = useStore();
  const [nome, setNome] = useState(atual?.nome || '');
  const [alvo, setAlvo] = useState(atual ? String(atual.alvo).replace('.', ',') : '');
  const [erro, setErro] = useState(null);
  const guardar = () => {
    const e = definirObjetivo(kid, { nome, alvo });
    if (e) { setErro(e); return; }
    onClose();
  };
  const campo = {
    minHeight: 44, paddingHorizontal: S.md, fontFamily: FONT.body, fontSize: 16,
    color: t.text1, borderRadius: raioDoCampo(t), borderWidth: 1, borderColor: t.border, backgroundColor: t.card,
  };
  return (
    <Sheet t={t} title={atual ? 'Mudar o Objetivo' : 'O Meu Objetivo'} sub="Para que está a juntar?" onClose={onClose}
      action={<Primary t={t} comum label={atual ? 'Guardar' : 'Começar a juntar'} disabled={!nome.trim() || !alvo} onPress={guardar} />}>
      <View style={{ gap: S.lg }}>
        <View style={{ gap: S.sm }}>
          <Label t={t}>O que quer</Label>
          <TextInput value={nome} onChangeText={(v) => { setErro(null); setNome(v); }} maxLength={60}
            placeholder="Ex: Bicicleta" placeholderTextColor={t.text3} accessibilityLabel="Nome do objetivo" style={campo} />
        </View>
        <View style={{ gap: S.sm }}>
          <Label t={t}>Quanto custa (€)</Label>
          {/* O campo de número da app, com «−» e «+» (14/09/2026). O estado
              continua a ser texto, que é o que o «Guardar» já lia. */}
          <NumField t={t} vazio step={5} min={0} max={99999} rotulo="Valor do objetivo em euros" placeholder="120,00 €"
            value={String(alvo).trim() === '' ? null : Number(String(alvo).replace(',', '.'))}
            onChange={(v) => { setErro(null); setAlvo(v == null ? '' : String(v)); }} />
        </View>
        {erro ? <Tile t={t} kind="warn">{erro}</Tile> : null}
        {atual ? (
          <Pressable onPress={() => { apagarObjetivo(kid); onClose(); }} accessibilityRole="button"
            accessibilityLabel="Deixar de ter objetivo"
            style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.text3 }}>Deixar de ter objetivo</Text>
          </Pressable>
        ) : null}
      </View>
    </Sheet>
  );
}

// A frase do ritmo: quanto falta, e quantas semanadas ao ritmo de agora.
// ⚠ Até um ano, conta-se em semanadas; acima disso diz-se «mais de um ano».
// Medido com a casa a sério: 118,80 € a 0,30 € por semana davam «396
// semanadas», que é verdade e é a frase mais desanimadora que se pode dizer a
// uma criança de sete anos. O número certo, dito de outra maneira.
const fraseDoObjetivo = (falta, semanada) => {
  if (falta <= 0) return 'Já tem o suficiente!';
  if (!(semanada > 0)) return `Faltam ${EUR(falta)}.`;
  const semanas = Math.ceil(falta / semanada);
  if (semanas > 52) return `Faltam ${EUR(falta)} · mais de um ano ao ritmo de agora.`;
  return `Faltam ${EUR(falta)} · ${plural(semanas, 'semanada', 'semanadas')} ao ritmo de agora.`;
};

// Vista do Cofre
function KidVaultView({ t, kid }) {
  const st = useStore();
  const { s, set } = st;
  const [requested, setRequested] = useState(false);
  const [aMudarObjetivo, setAMudarObjetivo] = useState(false);
  const objetivo = (s.objetivosCofre || {})[kid] || null;
  // Quem autoriza são os adultos DESTA casa — estava «A Rita ou o Tomás» à
  // mão, e a criança de outra casa lia nomes de quem não vive lá. O pedido
  // não sai deste telemóvel (não há linha no servidor), e o texto diz isso.
  const artigo = (nome, maiuscula) => {
    const a = (st.membros[nome] || {}).fem ? 'a' : 'o';
    return maiuscula ? a.toUpperCase() : a;
  };
  const quemAutoriza = st.adultos.length === 0 ? 'Um adulto tem'
    : `${st.adultos.map((a, i) => `${artigo(a, i === 0)} ${a}`).join(' ou ')} ${st.adultos.length === 1 ? 'tem' : 'têm'}`;

  // O saldo é a soma dos movimentos, e a lista mostra as mesmas parcelas —
  // não uma lista à parte, que dantes contradizia o total.
  const moves = st.vaultMoves(kid);
  const balance = st.vaultOf(kid);
  const pending = (st.kidPts[kid] ?? 0) - (s.paidPts[kid] ?? 0);
  const pendingEur = pending * s.pointValue;

  return (
    <ScrollView style={{ flex: 1, minHeight: 0 }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 16, gap: S.lg, paddingBottom: S.xl }}>

      {/* Saldo. Na referência 29 é um cartão verde com o número em texto
          normal, alinhado à esquerda — não um número verde centrado num
          cartão branco. O verde é do cartão, não do algarismo: assim o
          dinheiro lê-se como dinheiro e não como um estado de sucesso. */}
      <Card t={t} style={{ gap: S.sm, backgroundColor: t.state.okBg,
        borderColor: t.state.okBorder }}>
        <Text style={{
          fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.text3,
        }}>O meu cofre</Text>
        <Text style={{
          fontFamily: FONT.display, fontSize: 32, fontWeight: '400',
          color: t.text1, lineHeight: 46,
        }}>{EUR(balance)}</Text>
        {/* ⚠ E só se os pontos valerem euros. A 0 € isto prometia «Mais
            0,00 € quando a semanada for paga», que é uma promessa vazia dita a
            uma criança. */}
        {st.pontosNasTarefas && pending > 0 && s.pointValue > 0 ? (
          <Text style={{
            fontFamily: FONT.ui, fontSize: 12.5, color: t.text3,
          }}>Mais {EUR(pendingEur)} quando a semanada for paga.</Text>
        ) : null}
      </Card>

      {/* O objetivo: para que está a juntar. A barra é o saldo contra o alvo,
          e a frase diz quantas semanadas faltam ao ritmo de agora — uma
          semanada é o que os pontos por pagar valem hoje. */}
      <View style={{ gap: S.md }}>
        <SectionTitle t={t}>O Meu Objetivo</SectionTitle>
        {objetivo ? (
          <Card t={t} style={{ gap: S.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: S.md }}>
              <Text style={{ flex: 1, fontFamily: FONT.display, fontSize: 17, fontWeight: '500', color: t.text1 }}
                numberOfLines={1}>{objetivo.nome}</Text>
              <Text style={{ fontFamily: FONT.ui, fontSize: 13, color: t.text3 }}>
                {EUR(Math.max(0, balance))} de {EUR(objetivo.alvo)}
              </Text>
            </View>
            {/* A barra são duas parcelas em `flex` — a cheia e a que falta —
                e não uma largura em percentagem: dinheiro nesta app nunca se
                diz em percentagem, nem numa largura. O valor lido em voz é o inteiro. */}
            {(() => {
              const cheio = Math.min(1, Math.max(0, balance) / objetivo.alvo);
              const inteiro = Math.round(cheio * 100);
              return (
                <View style={{ height: 8, borderRadius: R.pill, backgroundColor: t.subtle, overflow: 'hidden', flexDirection: 'row' }}
                  accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: inteiro }}>
                  <View style={{ flex: inteiro, backgroundColor: t.state.ok }} />
                  <View style={{ flex: 100 - inteiro }} />
                </View>
              );
            })()}
            <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>
              {fraseDoObjetivo(objetivo.alvo - balance, st.pontosNasTarefas ? pendingEur : 0)}
            </Text>
            <Pressable onPress={() => setAMudarObjetivo(true)} accessibilityRole="button" accessibilityLabel="Mudar o objetivo"
              style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.actFg }}>Mudar o objetivo</Text>
            </Pressable>
          </Card>
        ) : (
          <Pressable onPress={() => setAMudarObjetivo(true)} accessibilityRole="button" accessibilityLabel="Escolher um objetivo"
            style={({ pressed }) => ({
              minHeight: 52, borderRadius: raioDaPeca(t), borderWidth: 1.5, borderColor: t.accent, borderStyle: 'dashed',
              backgroundColor: pressed ? t.subtle : 'transparent',
              flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
            })}>
            <Icon name="smile" size={20} color={t.titulo} />
            <Text style={{ fontFamily: FONT.display, fontSize: 15, fontWeight: '700', color: t.actFg }}>Escolher um objetivo</Text>
          </Pressable>
        )}
      </View>

      {aMudarObjetivo ? <FolhaDoObjetivo t={t} kid={kid} atual={objetivo} onClose={() => setAMudarObjetivo(false)} /> : null}

      {/* Secção de Movimentos */}
      <View>
        <SectionTitle t={t}>Movimentos</SectionTitle>
        <View>
          {moves.length > 0 ? moves.map(m => (
            <VaultTransaction key={m.id} t={t} entry={m} />
          )) : (
            <View style={{ paddingHorizontal: 16, paddingVertical: 16 }}>
              <Text style={{
                fontFamily: FONT.body, fontSize: 15, color: t.text3, textAlign: 'center',
              }}>Sem movimentos ainda</Text>
            </View>
          )}
        </View>
      </View>

      {/* Botão de pedido */}
      <View style={{ gap: S.md }}>
        {!requested ? (
          /* Contornado com o smile, como na referência: é um pedido a um
             adulto, não a ação principal do ecrã — o cheio disputava a
             atenção com o próprio saldo. */
          <Pressable onPress={() => setRequested(true)} accessibilityRole="button"
            accessibilityLabel="Pedir para usar o dinheiro"
            style={({ pressed }) => ({
              minHeight: 52, borderRadius: raioDaPeca(t), borderWidth: 1.5, borderColor: t.accent,
              backgroundColor: pressed ? t.subtle : 'transparent',
              flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
            })}>
            <Icon name="smile" size={20} color={t.titulo} />
            <Text style={{ fontFamily: FONT.display, fontSize: 15, fontWeight: '700',
              color: t.actFg, letterSpacing: 0.3 }}>Pedir para Usar o Dinheiro</Text>
          </Pressable>
        ) : (
          <>
            <Pressable accessibilityRole="button" disabled
              accessibilityLabel="Pedido a aguardar autorização" style={{
              minHeight: 52, borderRadius: raioDaPeca(t), borderWidth: 1,
              borderColor: t.border, backgroundColor: t.subtle,
              alignItems: 'center', justifyContent: 'center',
            }}>
              <Text style={{
                fontFamily: FONT.display, fontSize: 15, fontWeight: '700',
                color: t.text3,
              }}>Pedido a Aguardar Autorização</Text>
            </Pressable>

            <Card t={t} style={{ backgroundColor: t.tileInfo, borderLeftWidth: 4, borderLeftColor: t.state.info }}>
              <Text style={{
                fontFamily: FONT.body, fontSize: 14, lineHeight: 21, color: t.text2,
              }}>{`Pedido registado neste telemóvel. ${quemAutoriza} de autorizar antes de poder usar o dinheiro — diga-lho.`}</Text>
            </Card>
          </>
        )}
      </View>
    </ScrollView>
  );
}

// Componente principal
export default function KidApp({ kid, kidTab, setKidTab, onLogout }) {
  const st = useStore();
  const { s, set, allTasks } = st;
  const sysDark = useColorScheme() === 'dark';
  const insets = useSafeAreaInsets();
  // Sair pede confirmação, como nos adultos (21/12/2026, a ronda dos popups):
  // um toque no canto e a criança ficava à porta, a precisar do PIN.
  const [aSair, setASair] = useState(false);

  // Cor da criança — fica na BOLA do avatar, escurecida até a inicial branca
  // se ler por cima (`chromeDaCrianca`; o #1890FF do Léo dava 3,24 com o
  // branco, medido em 09/09/2026). É ela que diz quem entrou.
  //
  // ⚠ O cabeçalho e o rodapé levavam esta cor, e não o `chrome` do esquema: a
  // criança mudava de esquema e o cabeçalho ficava azul. O dono da casa
  // perguntou porquê em 10/09/2026 e decidiu: seguem o esquema, como nos
  // adultos, e a cor do membro fica na bola.
  const kidColor = corDoMembro(kid);
  const bola = chromeDaCrianca(kidColor);

  // Tema: o da PRÓPRIA criança — esquema e aspeto da linha dela em
  // `preferencias`, que o servidor devolve a quem entra e o `puxarCasa` põe em
  // `schemeByUser[kid]` e `themeByUser[kid]`.
  //
  // ⚠ Era `buildTheme(0, dark)`: o aspeto seguia a criança e o esquema ficava
  // preso no Violeta, fosse qual fosse o `esquema_cor` guardado. Uma preferência
  // que o servidor guarda, o `store` lê e o ecrã ignora é a forma de
  // «escrita que não se lê de volta» aplicada ao tema — deu-se por ela em
  // 10/09/2026, ao tentar varrer o modo criança nos seis esquemas e ver o
  // título «As Minhas Tarefas» em Violeta com o servidor a dizer Cião.
  const mode = (s.themeByUser[kid]) || 'claro';
  const dark = mode === 'escuro' || (mode === 'sistema' && sysDark);
  const temaBase = buildTheme(s.schemeByUser[kid] ?? 0, dark);
  // O visual novo da criança (1.53.0): o mesmo `t.novo` dos adultos, lido
  // da escolha DELA. É o tema que o leva aos cartões, linhas e folhas.
  const novo = !!(s.visualByUser || {})[kid];
  const t = novo ? { ...temaBase, novo: true } : temaBase;
  // No computador (1.53.0, opção A do mesmo desenho), um
  // menu lateral com as três áreas, como o dos adultos.
  const pc = useIsDesktop();
  const onC = onChrome(t.chrome);
  // As arquivadas não voltam à app da criança (02/12/2026).
  const tasks = allTasks().filter(x => !st.estadoDaTarefa(x).arquivada);
  const [perfil, setPerfil] = useState(false);
  // A pesquisa global da criança (13/09/2026): a mesma lupa dos adultos, sobre
  // o que ELA vê — as tarefas dela, a lista sem preços, as pessoas.
  // Nada do dinheiro da casa: o índice constrói-se do que a app da criança já
  // mostra, e o servidor não lhe manda o resto (INVARIANTE #3).
  const [pesquisa, setPesquisa] = useState(null);
  const [pesquisaFocada, setPesquisaFocada] = useState(false);
  const indice = pesquisa === null ? [] : indexar({
    tarefas: tasks.filter(x => x.who === kid),
    artigos: st.allItems().filter(i => (i.vis || 'familia') !== 'adultos').map(i => ({ ...i, est: undefined })),
    membros: st.membrosDaCasa.map(n => ({ nome: n, kid: !!(st.membros[n] || {}).kid })),
  });
  const irParaResultado = (destino) => {
    setPesquisa(null);
    if (!destino) return;
    if (destino.tab === 'compras') setKidTab('compras');
    else if (destino.tab === 'dinheiro' || destino.tab === 'cofre') setKidTab('cofre');
    else setKidTab('tarefas');
  };

  // ⚠ A coluna vive na PRÓPRIA raiz, como no App.jsx — um <View> a mais em
  // volta dela é o erro #1 do CLAUDE.md. Sem isto a app da criança ia de ponta
  // a ponta do monitor enquanto a dos adultos vivia numa coluna de 460.
  const AREAS_DA_CRIANCA = [
    { key: 'tarefas', label: 'Tarefas', icon: 'checkSquare', titulo: 'Tarefas' },
    { key: 'compras', label: 'Compras', icon: 'storefront', titulo: 'Compras' },
    { key: 'cofre', label: 'O Meu Cofre', icon: 'bank', titulo: 'O Meu Cofre' },
  ];
  const linhaDoCofre = (() => {
    const noCofre = `${EUR(st.vaultOf(kid))} no cofre`;
    if (!st.pontosNasTarefas) return noCofre;
    const p = (st.kidPts[kid] ?? 0) - (s.paidPts[kid] ?? 0);
    return `${plural(p, 'ponto', 'pontos')} por pagar · ${noCofre}`;
  })();
  const area = AREAS_DA_CRIANCA.find(x => x.key === kidTab) || AREAS_DA_CRIANCA[0];

  // ⚠ A árvore tem a MESMA forma nos dois tamanhos: [cabeçalho ou menu,
  // conteúdo, rodapé ou nada, folhas]. O conteúdo é sempre o segundo filho, e a
  // vista sempre o primeiro filho da mesma linha — por isso uma folha aberta
  // dentro de uma vista (pedir um artigo, o objetivo, uma troca) atravessa os
  // 1200 px sem fechar, como nos adultos (1.52.0).
  return (
    <Compacto.Provider value={pc}>
    <View style={{ flex: 1, backgroundColor: t.page, flexDirection: pc ? 'row' : 'column',
      width: '100%', maxWidth: pc ? undefined : LARGURA_APP, marginHorizontal: 'auto',
      ...(pc ? { height: '100vh' } : {}) }}>

      {pc ? (
        // ── O menu lateral (1.53.0) ─────────────────────────────────────────
        // O esqueleto dos adultos com menos: o logotipo, as três áreas, a
        // pesquisa, e em baixo «O meu perfil» e «Terminar sessão». Faz as vezes
        // do cabeçalho e do rodapé, como no computador dos adultos.
        <ScrollView style={{ width: 248, flexGrow: 0, height: '100vh', backgroundColor: t.surface,
          borderRightWidth: 1, borderRightColor: t.border }}
          contentContainerStyle={{ flexGrow: 1, paddingVertical: S.xl, paddingHorizontal: S.lg, gap: 2 }}>
          <MarcaDoMenu t={t} nomeDaCasa={st.nomeDaCasa} />
          {AREAS_DA_CRIANCA.map(x => (
            <ItemDoMenu key={x.key} t={t} on={pesquisa === null && kidTab === x.key} label={x.label}
              onPress={() => { setPesquisa(null); setKidTab(x.key); }}>
              <Icon name={x.icon} size={20} color={pesquisa === null && kidTab === x.key ? t.actFg : t.text2} />
            </ItemDoMenu>
          ))}
          <ItemDoMenu t={t} papel="button" on={pesquisa !== null} label="Procurar"
            onPress={() => setPesquisa(pesquisa === null ? '' : null)}>
            <Icon name="search" size={20} color={pesquisa !== null ? t.actFg : t.text2} />
          </ItemDoMenu>
          <View style={{ flex: 1, minHeight: S.xl }} />
          <Pressable onPress={() => setPerfil(true)} accessibilityRole="button"
            accessibilityLabel="O meu perfil" accessibilityHint="O avatar, a cor do perfil e o PIN"
            style={({ pressed }) => ({ minHeight: 52, borderRadius: raioDaPeca(t), paddingHorizontal: S.md + S.xs,
              flexDirection: 'row', alignItems: 'center', gap: S.md + S.xs, backgroundColor: pressed ? t.page : 'transparent' })}>
            <Avatar {...avatarDe(kid, st.membros[kid], t.text3)} size={32} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: FONT.display, fontSize: 14, fontWeight: '500', color: t.text1 }}>{kid}</Text>
              <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>O meu perfil</Text>
            </View>
          </Pressable>
          <ItemDoMenu t={t} papel="button" on={false} label="Terminar sessão" onPress={() => setASair(true)}>
            <Icon name="logout" size={20} color={t.text2} />
          </ItemDoMenu>
        </ScrollView>
      ) : novo ? (
        // ── O cabeçalho do visual novo (1.53.0) ─────────────────────────────
        // O dos adultos: claro, da cor da página, com o título grande. O
        // subtítulo é o que a criança tem no cofre, como no de sempre.
        <View style={{ flexGrow: 0, flexShrink: 0, flexBasis: 'auto', backgroundColor: t.page,
          paddingTop: insets.top + S.lg, paddingBottom: S.md, paddingHorizontal: S.lg,
          flexDirection: 'row', alignItems: 'center', gap: S.md }}>
          {pesquisa !== null ? (
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: S.sm, minHeight: 44,
              borderBottomWidth: 2, borderBottomColor: pesquisaFocada ? t.actFg : t.border }}>
              <Icon name="search" size={18} color={t.text3} />
              <TextInput autoFocus value={pesquisa} onChangeText={setPesquisa}
                onFocus={() => setPesquisaFocada(true)} onBlur={() => setPesquisaFocada(false)}
                placeholder="Procurar" placeholderTextColor={t.text3}
                accessibilityLabel="Procurar na casa" returnKeyType="search" autoCorrect={false}
                style={{ flex: 1, minWidth: 0, minHeight: 44, fontFamily: FONT.body, fontSize: 16, color: t.text1, outlineStyle: 'none' }} />
              <Pressable onPress={() => setPesquisa(null)} accessibilityRole="button" accessibilityLabel="Fechar a pesquisa"
                style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="close" size={22} color={t.text2} />
              </Pressable>
            </View>
          ) : (
            <>
              <View style={{ flex: 1, gap: S.xs }}>
                <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.actFg }}>
                  {linhaDoCofre}
                </Text>
                <Text numberOfLines={1} style={{ fontFamily: FONT.display, fontSize: 28, fontWeight: '700',
                  color: t.text1, letterSpacing: -0.3 }}>Olá, {kid}</Text>
              </View>
              <Pressable onPress={() => setPesquisa('')} accessibilityRole="button" accessibilityLabel="Procurar na casa"
                style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="search" size={24} color={t.text2} />
              </Pressable>
              <Pressable onPress={() => setASair(true)} accessibilityRole="button" accessibilityLabel="Terminar sessão"
                style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="logout" size={22} color={t.text2} />
              </Pressable>
            </>
          )}
          <Pressable onPress={() => setPerfil(true)} accessibilityRole="button"
            accessibilityLabel="O meu perfil" accessibilityHint="O avatar, a cor do perfil e o PIN"
            style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Avatar {...avatarDe(kid, st.membros[kid], t.text3)} size={44} />
          </Pressable>
        </View>
      ) : (
      <View style={{
        flexGrow: 0, flexShrink: 0, flexBasis: 'auto',
        backgroundColor: t.chrome, overflow: 'hidden',
        paddingTop: insets.top + 10, paddingBottom: 14, paddingHorizontal: 16,
        flexDirection: 'row', alignItems: 'center', gap: S.md, ...elev(3),
      }}>
        {/* A bola leva a cor do MEMBRO escurecida e a inicial branca — é a
            única coisa no cabeçalho que diz quem entrou, agora que o fundo é o
            do esquema. O anel branco de 2 px separa-a do cabeçalho quando os
            dois são da mesma família (o azul do Léo sobre o Céu). Era branca com
            a inicial na cor do cabeçalho; antes disso, branco a 22 %: 2,51.

            E é ELA que abre «O meu perfil» — o mesmo gesto do avatar dos
            adultos, que abre o Perfil. Abria só «O meu PIN» até 10/09/2026; o
            PIN passou a ser uma das linhas da folha. Alvo de 44 à volta da bola
            de 40. */}
        <Pressable onPress={() => setPerfil(true)} accessibilityRole="button"
          accessibilityLabel="O meu perfil" accessibilityHint="O avatar, a cor do perfil e o PIN"
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{
            width: 40, height: 40, borderRadius: R.pill,
            backgroundColor: bola,
            borderWidth: 2, borderColor: 'rgba(255,255,255,0.9)',
            alignItems: 'center', justifyContent: 'center',
          }}>
            {/* A figura escolhida, se houver — senão a inicial. Sem isto a
                criança escolhia uma figura em «O meu perfil» e o seu próprio
                cabeçalho continuava a mostrar a letra (provado em 10/09/2026). */}
            {st.membros[kid]?.figura ? (
              <Figura nome={st.membros[kid].figura} size={24} color="#FFFFFF" />
            ) : (
              <Text style={{
                fontFamily: FONT.display, fontSize: 17, fontWeight: '500',
                color: '#FFFFFF',
              }}>{kid.charAt(0)}</Text>
            )}
          </View>
        </Pressable>

        {pesquisa !== null ? (
          <>
            {/* Sem caixa, com a linha por baixo — o mesmo campo dos adultos
                (opção C de design/campo-de-pesquisa.dc.html). */}
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: S.sm, minHeight: 44,
              paddingHorizontal: 2, borderBottomWidth: 2,
              borderBottomColor: pesquisaFocada ? '#FFFFFF' : 'rgba(255,255,255,0.6)' }}>
              <Icon name="search" size={18} color="#FFFFFF" />
              <TextInput autoFocus value={pesquisa} onChangeText={setPesquisa}
                onFocus={() => setPesquisaFocada(true)} onBlur={() => setPesquisaFocada(false)}
                placeholder="Procurar" placeholderTextColor={onC}
                accessibilityLabel="Procurar na casa" returnKeyType="search" autoCorrect={false}
                style={{ flex: 1, minWidth: 0, minHeight: 44, fontFamily: FONT.body, fontSize: 16, color: '#FFFFFF', outlineStyle: 'none' }} />
            </View>
            <Pressable onPress={() => setPesquisa(null)} accessibilityRole="button"
              accessibilityLabel="Fechar a pesquisa"
              style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="close" size={22} color="#FFFFFF" />
            </Pressable>
          </>
        ) : (
          <>
        <View style={{ flex: 1, gap: 1 }}>
          <Text style={{
            fontFamily: FONT.display, fontSize: 18, fontWeight: '500',
            color: '#FFFFFF',
          }}>Olá, {kid}</Text>
          <Text numberOfLines={1} style={{
            fontFamily: FONT.ui, fontSize: 12, color: onC,
          }}>
            {(() => {
              const noCofre = `${EUR(st.vaultOf(kid))} no cofre`;
              if (!st.pontosNasTarefas) return noCofre;
              const p = (st.kidPts[kid] ?? 0) - (s.paidPts[kid] ?? 0);
              return `${plural(p, 'ponto', 'pontos')} por pagar · ${noCofre}`;
            })()}
          </Text>
        </View>

        <Pressable onPress={() => setPesquisa('')} accessibilityRole="button"
          accessibilityLabel="Procurar na casa"
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="search" size={22} color="#FFFFFF" />
        </Pressable>
        <Pressable onPress={() => setASair(true)} accessibilityRole="button"
          accessibilityLabel="Terminar sessão"
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="logout" size={20} color="#FFFFFF" />
        </Pressable>
          </>
        )}
      </View>
      )}

      {/* Conteúdo */}
      <View style={{ flex: 1, minHeight: 0 }}>
        {/* A marca de água, como nos adultos: primeiro filho, absoluta, atrás. */}
        <MarcaDeAgua t={t} tamanho={pc ? 440 : undefined} />
        {/* A coluna da página. No telemóvel não se nota (largura toda, sem
            margem); no computador centra-se até 1120 e leva o título. */}
        <View style={{ flex: 1, minHeight: 0, width: '100%', alignSelf: 'center',
          ...(pc ? { maxWidth: 1120, paddingHorizontal: S.xl, paddingTop: S.xl, gap: S.lg } : {}) }}>
        {pc ? (
          <CabecalhoDaPagina t={t} sobre={pesquisa !== null ? 'Procurar' : dayLabel(TODAY_KEY).replace('Hoje · ', '')}
            titulo={pesquisa !== null ? 'Procurar' : area.titulo}>
            {pesquisa !== null ? (
              <View style={{ width: 320, flexDirection: 'row', alignItems: 'center', gap: S.sm, minHeight: 44,
                borderBottomWidth: 2, borderBottomColor: pesquisaFocada ? t.actFg : t.border }}>
                <Icon name="search" size={18} color={t.text3} />
                <TextInput autoFocus value={pesquisa} onChangeText={setPesquisa}
                  onFocus={() => setPesquisaFocada(true)} onBlur={() => setPesquisaFocada(false)}
                  placeholder="Procurar" placeholderTextColor={t.text3}
                  accessibilityLabel="Procurar na casa" returnKeyType="search" autoCorrect={false}
                  style={{ flex: 1, minWidth: 0, minHeight: 44, fontFamily: FONT.body, fontSize: 16, color: t.text1, outlineStyle: 'none' }} />
              </View>
            ) : null}
          </CabecalhoDaPagina>
        ) : null}
        <View style={{ flex: 1, minHeight: 0, flexDirection: 'row', gap: pc ? S.xl : 0 }}>
        {pesquisa !== null ? (
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: S.xl }}>
            <Resultados t={t} termo={pesquisa} itens={indice} areas={['Tarefas', 'Compras', 'Pessoas']}
              onAbrir={irParaResultado} onSugerir={(p) => setPesquisa(p)} />
          </ScrollView>
        ) : kidTab === 'tarefas' ? (
          <KidTasksView t={t} kid={kid} tasks={tasks} />
        ) : kidTab === 'compras' ? (
          <KidComprasView t={t} kid={kid} />
        ) : (
          <KidVaultView t={t} kid={kid} />
        )}
        {/* No computador, as Tarefas levam o cofre ao lado: o que ganha ao
            fazer (opção A do desenho). Nada do dinheiro da casa. */}
        {pc && pesquisa === null && kidTab === 'tarefas' ? <CofreAoLado t={t} kid={kid} /> : null}
        </View>
        </View>
      </View>

      {/* Rodapé — três separadores (as Compras entraram em 11/09/2026) */}
      {pc ? null : novo ? (
        // ── O rodapé do visual novo (1.53.0) ─────────────────────────────────
        // A pílula dos adultos, sem o «+»: a criança não acrescenta nada daqui.
        // Continua a ser o último filho da coluna (INVARIANTE #1).
        <View style={{ flexGrow: 0, flexShrink: 0, flexBasis: 'auto', backgroundColor: t.page, zIndex: 100,
          paddingTop: S.md, paddingBottom: Math.max(insets.bottom, S.lg), paddingHorizontal: S.lg }}>
          <View style={{ flexDirection: 'row', backgroundColor: t.surface, borderRadius: RAIO,
            borderWidth: 1, borderColor: t.border, padding: S.sm, ...elev(3) }}>
            {AREAS_DA_CRIANCA.map(x => {
              const on = pesquisa === null && kidTab === x.key;
              return (
                <Pressable key={x.key} onPress={() => { setPesquisa(null); setKidTab(x.key); }}
                  accessibilityRole="tab" accessibilityLabel={x.label}
                  accessibilityState={{ selected: on }} aria-selected={on}
                  style={{ flex: 1, minHeight: 52, borderRadius: RAIO, alignItems: 'center', justifyContent: 'center',
                    gap: S.xs, backgroundColor: on ? t.actBg : 'transparent' }}>
                  <Icon name={x.icon} size={22} color={on ? t.actFg : t.text3} />
                  <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 11, fontWeight: '600',
                    color: on ? t.actFg : t.text3 }}>{x.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : (
      <View style={{
        flexGrow: 0, flexShrink: 0, flexBasis: 'auto',
        backgroundColor: t.chrome, flexDirection: 'row',
        paddingTop: 6, paddingBottom: Math.max(insets.bottom, 10), paddingHorizontal: 4,
      }}>
        {[
          { key: 'tarefas', label: 'Tarefas', icon: 'checkSquare' },
          { key: 'compras', label: 'Compras', icon: 'storefront' },
          { key: 'cofre', label: 'O Meu Cofre', icon: 'bank' },
        ].map(x => {
          const on = kidTab === x.key;
          return (
            <Pressable key={x.key} onPress={() => { setPesquisa(null); setKidTab(x.key); }}
              accessibilityRole="tab" accessibilityLabel={x.label}
              accessibilityState={{ selected: on }} aria-selected={on}
              style={{ flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
              <Icon name={x.icon} size={24} color={on ? '#FFFFFF' : onC} />
              <Text style={{
                fontFamily: FONT.ui, fontSize: 11, fontWeight: '600',
                color: on ? '#FFFFFF' : onC,
              }}>{x.label}</Text>
            </Pressable>
          );
        })}
      </View>

      )}

      {/* A folha vive DENTRO da raiz, com o rodapé por baixo dela (INVARIANTE #1). */}
      {perfil ? <FolhaDoPerfil t={t} kid={kid} onClose={() => setPerfil(false)} /> : null}
      {aSair ? (
        <Confirm t={t} destructive icon="warning"
          title="Terminar sessão?"
          message="Volta ao ecrã de entrada. Para voltar a entrar, precisa do seu PIN."
          confirmLabel="Terminar sessão"
          onCancel={() => setASair(false)}
          onConfirm={() => { setASair(false); onLogout(); }} />
      ) : null}
    </View>
    </Compacto.Provider>
  );
}

// O cofre ao lado das Tarefas, no computador (1.53.0, opção A de
// design/a-crianca-no-visual-novo-e-no-computador.dc.html): o que tem, o que
// tem por receber em pontos, e para que está a juntar. As MESMAS somas da
// vista do cofre (`vaultOf`, `kidPts − paidPts`): nada escrito à parte.
function CofreAoLado({ t, kid }) {
  const st = useStore();
  const { s } = st;
  const balance = st.vaultOf(kid);
  const pending = (st.kidPts[kid] ?? 0) - (s.paidPts[kid] ?? 0);
  const objetivo = (s.objetivosCofre || {})[kid] || null;
  return (
    <ScrollView style={{ width: 320, flexGrow: 0 }} contentContainerStyle={{ paddingVertical: 16, gap: S.lg }}>
      <View style={{ gap: S.md }}>
        <SectionTitle t={t}>O Meu Cofre</SectionTitle>
        <Card t={t} style={{ gap: S.sm, backgroundColor: t.state.okBg, borderColor: t.state.okBorder }}>
          <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.text3 }}>Tenho</Text>
          <Text style={{ fontFamily: FONT.display, fontSize: 28, fontWeight: '400', color: t.text1 }}>{EUR(balance)}</Text>
          {st.pontosNasTarefas ? (
            <Text style={{ fontFamily: FONT.ui, fontSize: 12.5, color: t.text3 }}>{plural(pending, 'ponto', 'pontos')} por pagar</Text>
          ) : null}
        </Card>
      </View>
      {objetivo ? (
        <Card t={t} style={{ gap: S.xs }}>
          <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.text3 }}>A juntar para</Text>
          <Text numberOfLines={2} style={{ fontFamily: FONT.display, fontSize: 16, fontWeight: '500', color: t.text1 }}>{objetivo.nome}</Text>
          <Text style={{ fontFamily: FONT.ui, fontSize: 12.5, color: t.text3 }}>{EUR(Math.max(0, balance))} de {EUR(objetivo.alvo)}</Text>
        </Card>
      ) : null}
    </ScrollView>
  );
}
