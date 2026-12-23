import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useStore } from '../store';
import { S, R, FONT, onChrome } from '../theme';
const R_PILULA = R.pill;
import { EUR, plural, evTime, TODAY, TODAY_KEY, dayLabel, agoraNaApp, legendaDaTarefa, dmyDeChave } from '../format';
import { RAIO, agoraOuASeguir, daquiA, podeGastarHoje } from '../visual-novo';

import { Card, SectionTitle, Linha, Label, Pill, Row, Bar, Tile, Avatar, Empty, usePaged, Pager, PastilhaVisibilidade, avatarDe, MarcaDeEstado, MARCA } from '../ui';
import Icon from '../Icon';
import { prazoDoIrs } from '../fatura-qr';
import CamadasDaAgenda from '../sheets/CamadasDaAgenda';
import RevisaoDaSemana from '../sheets/RevisaoDaSemana';
import AvisoDeAniversario from '../sheets/AvisoDeAniversario';
import { fazAnos } from '../aniversarios';
import { linhaDoPedido } from '../pedido-de-limpeza';

// ── O «Precisa de Si» ─────────────────────────────────────────────────────────
// A lista do que espera por quem está a olhar, por ordem de urgência. Vivia
// dentro do Início; saiu para aqui (08/12/2026) para a versão desktop
// (`src/desktop/`) mostrar EXATAMENTE as mesmas linhas — duas cópias da mesma
// regra divergiam no primeiro dia. O Início do telemóvel não mudou.
export function precisaDeSi(st, t, { user, go, onEquip, onFicha, onSaude, agendaPorLigar, onLigarAgenda, onAnoLetivo, onSemana, onAniversario,
                                    pedidoDeLimpeza, onPedidoDeLimpeza }) {
  const { s, allTasks, envelopes, acerto, acertado, oNome, trocasDeHoje, contasAVencer,
          garantiasAExpirar, contratosARenovar, receitasAExpirar, consultasProximas, caixasAAcabar, testesProximos } = st;
  const tasks = allTasks().filter(x => !st.estadoDaTarefa(x).arquivada);
  const toConfirm = tasks.filter(x => s.pending[x.id] || st.estadoDaTarefa(x).aguarda);
  const overdue = tasks.filter(x => x.today && !s.done[x.id] && !s.pending[x.id]
    && !st.estadoDaTarefa(x).concluida && !st.estadoDaTarefa(x).aguarda);
  const tight = envelopes.filter(e => e.limit > 0 && e.used / e.limit >= 0.94);
  const settleBase = acerto ? acerto.valor : 0;
  // Precisa de si — só o que exige decisão, por ordem de urgência.
  //
  // A ordem e os ícones vêm do protótipo (`design/Nossa Casa App.dc.html`,
  // onde a lista se monta). Faltavam três entradas: garantias, receitas e
  // consultas próximas. O ecrã tinha três linhas onde a referência tem cinco,
  // e um equipamento a sair da garantia não aparecia em lado nenhum até
  // alguém abrir os Equipamentos de propósito.
  //
  // `idcard` é o ícone das duas primeiras: neste sistema quer dizer «papel com
  // prazo» — a garantia e a receita. Não é reutilização com outro sentido.
  const needs = [];

  // Outro administrador pediu para apagar os dados da casa (1.46.0, opção A de
  // design/comecar-de-zero-no-telemovel-de-cada-um.dc.html). Antes de tudo: é
  // a única linha desta lista que não se desfaz. Só chega aqui quando o
  // servidor diz que ESTE administrador falta — quem decide é o App.
  if (pedidoDeLimpeza) needs.push(linhaDoPedido(pedidoDeLimpeza, t, onPedidoDeLimpeza));

  // A agenda da Google por ligar.
  //
  // Vem primeiro de propósito. Com a autorização a viver no servidor, ligar a
  // agenda passou a ser um passo único — e um passo único que não se vê é um
  // passo que não se dá: entrar pela Google deixou de trazer a agenda, e o
  // ecrã não dizia porquê. Quem tinha a agenda a funcionar via-a desaparecer
  // sem uma palavra.
  //
  // Só aparece a quem TEM sessão no servidor e ainda não ligou — quem decide
  // isso é o App, que conhece a camada do servidor. Este ecrã não a importa:
  // um ecrã de apresentação que fala com a rede não se monta num teste sem
  // que alguém tenha de a simular primeiro.
  if (agendaPorLigar) needs.push({ icon: 'calendar', color: t.state.infoTexto, line: t.state.info,
    title: 'Agenda da Google por ligar',
    sub: 'Liga-se uma vez; depois os eventos vêm sozinhos',
    go: () => onLigarAgenda?.() });
  // ── A cor de cada linha diz o GÉNERO do que pede atenção ─────────────────
  //
  //   cinzento   há algo por fazer, mas nada em risco — contas, tarefas
  //   âmbar      um prazo aproxima-se — garantia, receita
  //   vermelho   um limite já foi ultrapassado — envelope
  //   azul       informação sem prazo nem risco — consulta marcada, agenda
  //
  // É a escala do CÓDIGO do protótipo (a lista `needs` do `Nossa Casa
  // App.dc.html`): cinzento com ícone `#6A7282` e linha `#A9B4C6`, vermelho
  // `#CE0002` nos dois, e a garantia a expirar com ícone `#8F5600` e linha
  // `--c-warn-yellow`. Aqui são os tokens equivalentes: `text3`+`faixa`,
  // `err`, `warnDeep`+`warn`. O azul não está no protótipo — as consultas e a
  // agenda vieram depois, e o azul é o estado de informação do tema.
  //
  // ⚠ Em 08/09/2026 o âmbar saiu e VOLTOU no mesmo dia. O dono da casa pediu
  // «sem laranja»; a especificação (item 7) dizia que o âmbar não se usava em
  // lado nenhum; e o protótipo usava-o. Decidiu-se seguir o protótipo, que é a
  // regra do CLAUDE.md quando os dois discordam. O que ficou da ida e volta é o
  // que estava errado de facto: a faixa das linhas cinzentas era o `text3` em
  // vez da linha mais clara do protótipo, e a faixa e o ícone passaram a ser
  // duas cores em todas as linhas — como lá.
  // A semana de cada criança por rever (21/12/2026): ao domingo, ou quando
  // ficou por confirmar alguma de um dia que passou. Quando há, SUBSTITUI a
  // linha das tarefas a confirmar — duas portas para a mesma decisão é a
  // classe que `duas-portas-para-a-mesma-decisao` guarda.
  const semanas = st.semanasPorRever && onSemana ? st.semanasPorRever() : [];
  semanas.forEach(sem => needs.push({ icon: 'clock', color: t.text3, line: t.faixa,
    title: `Semana ${st.artigo ? `d${st.artigo(sem.kid)}` : 'de'} ${sem.kid} por rever`,
    sub: `${sem.porConfirmar.length} por confirmar${st.pontosNasTarefas && sem.pontosPorConfirmar ? ` · ${plural(sem.pontosPorConfirmar, 'ponto', 'pontos')}` : ''}${sem.ficaram.length ? ` · ${sem.ficaram.length} ${sem.ficaram.length === 1 ? 'ficou' : 'ficaram'} por fazer` : ''}`,
    go: () => onSemana(sem.kid) }));
  if (toConfirm.length && !semanas.length) needs.push({ icon: 'clock', color: t.text3, line: t.faixa,
    title: plural(toConfirm.length, 'tarefa a confirmar', 'tarefas a confirmar'),
    sub: [...new Set(toConfirm.map(x => x.who))].join(', '), go: () => go('tarefas') });
  // As trocas de tarefas entre as crianças, de hoje: informação, não risco —
  // cinzento, ao lado da outra linha cinzenta das tarefas. Leva às Tarefas,
  // onde um adulto pode anulá-la (12/09/2026).
  trocasDeHoje().forEach(tr => needs.push({ icon: 'swap', color: t.text3, line: t.faixa,
    title: `Troca de tarefas · ${tr.quemDe} e ${tr.quemPara}`,
    sub: `«${tr.tarefaDe}» por «${tr.tarefaPara}» · ${tr.aceiteEm ? 'aceite' : 'por aceitar'}`,
    go: () => go('tarefas') }));
  if (!acertado) needs.push({ icon: 'wallet', color: t.text3, line: t.faixa,
    title: 'Contas por acertar', sub: `${oNome(acerto.devedor)} deve ${EUR(settleBase)}`, go: () => go('dinheiro') });
  tight.forEach(e => needs.push({ icon: 'warning', color: t.state.errTexto, line: t.state.err,
    title: `Envelope ${e.name} no limite`, sub: `${EUR(Math.max(0, e.limit - e.used))} disponíveis`, go: () => go('dinheiro') }));
  // As contas fixas por pagar que vencem dentro de dois dias — ou que já
  // venceram. Âmbar enquanto o prazo se aproxima, vermelho depois de passar
  // (a escala das linhas, acima). `wallet` é o dinheiro da casa, e é ao
  // Dinheiro que a linha leva. Só um adulto chega aqui: a lista da criança
  // vem vazia do servidor e da loja.
  // ⚠ Dois `push`, e não um com a cor num ternário: o guarda
  // `precisa-de-si-duas-cores-por-aviso` lê as duas cores de cada aviso por
  // texto, e um ternário é uma cor que ele não consegue conferir.
  contasAVencer(2).forEach(c => {
    const titulo = `${c.nome} · ${EUR(c.valor)}`;
    if (c.dias < 0) {
      needs.push({ icon: 'wallet', color: t.state.errTexto, line: t.state.err,
        title: titulo, sub: `Venceu há ${plural(-c.dias, 'dia', 'dias')} · por pagar`,
        go: () => go('dinheiro') });
    } else {
      needs.push({ icon: 'wallet', color: t.state.warnTexto, line: t.state.warn,
        title: titulo,
        sub: c.dias === 0 ? 'Vence hoje · por pagar' : `Vence em ${plural(c.dias, 'dia', 'dias')} · dia ${c.dia}`,
        go: () => go('dinheiro') });
    }
  });
  // O IRS em fevereiro (21/12/2026, o prazo do desenho D): de 1 a 25, a
  // contagem até ao último dia de confirmar as faturas no e-Fatura. Âmbar — é
  // um prazo a aproximar-se. Leva ao Dinheiro, onde está a linha do IRS.
  const prazoIrs = prazoDoIrs(TODAY);
  if (prazoIrs) needs.push({ icon: 'recibo', color: t.state.warnTexto, line: t.state.warn,
    title: `IRS de ${prazoIrs.ano} · ${prazoIrs.dias === 0 ? 'último dia' : `${prazoIrs.dias === 1 ? 'falta' : 'faltam'} ${plural(prazoIrs.dias, 'dia', 'dias')}`}`,
    sub: prazoIrs.receitas != null ? 'Receitas até 15/02 · faturas no e-Fatura até 25/02' : 'Confirmar as faturas no e-Fatura até 25/02',
    go: () => go('dinheiro') });
  // O calendário escolar que falta (21/12/2026): a partir de 1 de julho, o ano
  // letivo seguinte; e o em curso, se ninguém o escreveu. Só aos adultos — são
  // eles que o escrevem — e some no dia em que o ano fica escrito. Âmbar: sem
  // ele, as férias das crianças não aparecem na Agenda.
  const anoEmFalta = (st.adultos || []).includes(user) && st.anoLetivoQueFalta ? st.anoLetivoQueFalta() : null;
  if (anoEmFalta) needs.push({ icon: 'escola', color: t.state.warnTexto, line: t.state.warn,
    title: `Falta o calendário escolar de ${anoEmFalta}`,
    sub: 'Sem ele, as férias das crianças não aparecem na Agenda',
    go: () => (onAnoLetivo ? onAnoLetivo(anoEmFalta) : go('agenda')) });
  // ⚠ O NOME INTEIRO (25/09/2026). Isto dizia
  // `String(e.name).split(' ').slice(0, 2).join(' ')` — as duas primeiras
  // palavras — e «Máquina de lavar roupa» e «Máquina de lavar loiça» ficavam
  // as DUAS «Garantia a expirar · Máquina de»: duas linhas idênticas no mesmo
  // cartão, cada uma a abrir a ficha de um equipamento diferente. E o corte ia
  // também para o leitor de ecrã, porque a `Row` usa o `title` como rótulo.
  //
  // Não havia problema de largura para resolver: a `Row` não tem
  // `numberOfLines`, portanto um nome comprido parte para a segunda linha — que
  // é o que a conta fixa aqui em cima e o contrato aqui em baixo já fazem, com
  // o nome inteiro. Era só este que abreviava.
  garantiasAExpirar().forEach(e => needs.push({ icon: 'idcard', color: t.state.warnTexto, line: t.state.warn,
    title: `Garantia a expirar · ${e.name}`,
    sub: e.dias === 0 ? 'termina hoje' : `${e.dias === 1 ? 'Falta' : 'Faltam'} ${plural(e.dias, 'dia', 'dias')}`,
    // A ficha DESTE equipamento, e não a lista onde é preciso voltar a
    // procurá-lo. Uma linha que diz «Frigorífico» e abre uma lista de doze
    // obriga a fazer a busca outra vez, depois de a app já a ter feito.
    go: () => onEquip(e.id) }));
  // Os contratos que renovam dentro de trinta dias, ou cuja data já passou —
  // como as garantias. `fileDone` é o ícone dos Equipamentos, que é para onde
  // a linha leva, com a ficha DESTE contrato aberta. Dois `push` pela mesma
  // razão das contas fixas: o guarda lê as cores por texto.
  contratosARenovar(30).forEach(c => {
    const titulo = `${c.nome}${c.fornecedor ? ` · ${c.fornecedor}` : ''}`;
    if (c.dias < 0) {
      needs.push({ icon: 'fileDone', color: t.state.errTexto, line: t.state.err,
        title: titulo, sub: `A renovação passou há ${plural(-c.dias, 'dia', 'dias')} · ${c.renovaEm}`,
        go: () => onEquip(`contrato:${c.id}`) });
    } else {
      needs.push({ icon: 'fileDone', color: t.state.warnTexto, line: t.state.warn,
        title: titulo,
        sub: c.dias === 0 ? 'Renova hoje' : `Renova em ${plural(c.dias, 'dia', 'dias')} · ${c.renovaEm}`,
        go: () => onEquip(`contrato:${c.id}`) });
    }
  });
  receitasAExpirar(user).forEach(d => needs.push({ icon: 'idcard', color: t.state.warnTexto, line: t.state.warn,
    title: `Receita a expirar · ${d.member}`,
    sub: `${d.title} · ${d.dias < 0 ? `Expirou há ${plural(-d.dias, 'dia', 'dias')}`
      : d.dias === 0 ? 'Expira hoje'
      : `${d.dias === 1 ? 'Falta' : 'Faltam'} ${plural(d.dias, 'dia', 'dias')}`}`,
    go: () => (onFicha ? onFicha(d.member) : onSaude()) }));
  // A caixa que acaba antes da receita (21/12/2026): o dia vinha calculado
  // e só se via dentro da ficha. Três dias de antecedência — dá para passar
  // na farmácia. Mesma visibilidade da ficha: a lista não traz o que não se vê.
  (caixasAAcabar ? caixasAAcabar(user) : []).forEach(c => needs.push({ icon: 'idcard', color: t.state.warnTexto, line: t.state.warn,
    title: `Medicação a acabar · ${c.member}`,
    sub: `${c.nome} · ${c.dias < 0 ? `A caixa acabou a ${dmyDeChave(c.acabaEm)}`
      : c.dias === 0 ? 'A caixa acaba hoje'
      : `A caixa acaba ${c.dias === 1 ? 'amanhã' : `a ${dmyDeChave(c.acabaEm)}`}`}`,
    go: () => (onFicha ? onFicha(c.member) : onSaude()) }));
  consultasProximas(user).forEach(c => needs.push({ icon: 'heartPulse', color: t.state.infoTexto, line: t.state.info,
    title: `Consulta · ${c.member}`,
    sub: `${c.specialty} · ${dayLabel(c.day)}${c.time ? ` às ${c.time}` : ''}`,
    go: () => (onFicha ? onFicha(c.member) : onSaude()) }));
  // Os testes marcados das crianças, a partir de uma semana antes (21/12/2026).
  // Azul como a consulta: é uma data a lembrar, não um prazo a falhar.
  (testesProximos ? testesProximos(user, 7) : []).forEach(e => needs.push({ icon: 'escola', color: t.state.infoTexto, line: t.state.info,
    title: `${e.title}${e.who ? ` · ${e.who}` : ''}`,
    sub: dayLabel(e.day),
    go: () => go('agenda') }));
  // Os aniversários (21/12/2026): os dias antes que se escolheram, a quem foi
  // escolhido. A linha abre a folha com «Prenda na lista» e «Já tratado».
  (st.avisosDeAniversarioPara ? st.avisosDeAniversarioPara(user) : []).forEach(a => needs.push({ icon: 'bolo', color: t.state.infoTexto, line: t.state.info,
    title: `Aniversário de ${a.nome}`,
    sub: [dayLabel(a.dia), fazAnos(a.idade)].filter(Boolean).join(' · '),
    go: () => (onAniversario ? onAniversario(a) : go('agenda')) }));
  if (overdue.length) needs.push({ icon: 'checkSquare', color: t.text3, line: t.faixa,
    title: plural(overdue.length, 'tarefa por fazer hoje', 'tarefas por fazer hoje'),
    sub: [...new Set(overdue.map(x => x.who))].join(', '), go: () => go('tarefas') });
  return needs;
}

export default function Inicio({ t, user, go, onSaude, onEquip, onFicha, onAbrir,
                                 agendaPorLigar, onLigarAgenda, visualNovo, pedidoDeLimpeza, onPedidoDeLimpeza }) {
  const st = useStore();
  const { s, allTasks, allEvents, envelopes, budget, spent, remaining, dueOf, isRecurring,
          garantiasAExpirar, receitasAExpirar, consultasProximas, membros: MEMBERS,
          acerto, acertado, artigo, oNome, aoNome, podeVerEvento,
          pontosNasTarefas, contasAVencer, contasNaAgenda, contratosARenovar, trocasDeHoje } = st;

  // Era `const hour = 9`, e a app dizia «Bom dia» às onze da noite.
  const hora = agoraNaApp().getHours();
  const greet = hora < 13 ? 'Bom dia' : hora < 20 ? 'Boa tarde' : 'Boa noite';

  // ⚠ As arquivadas saem, e uma tarefa de uma vez concluída à hora marcada
  // conta como feita — ou «a confirmar», se for de uma criança com pontos
  // (02/12/2026, `estadoDaTarefa` na loja).
  const tasks = allTasks().filter(x => !st.estadoDaTarefa(x).arquivada);
  const toConfirm = tasks.filter(x => s.pending[x.id] || st.estadoDaTarefa(x).aguarda);
  const overdue = tasks.filter(x => x.today && !s.done[x.id] && !s.pending[x.id]
    && !st.estadoDaTarefa(x).concluida && !st.estadoDaTarefa(x).aguarda);
  const tight = envelopes.filter(e => e.limit > 0 && e.used / e.limit >= 0.94);
  const settleBase = acerto ? acerto.valor : 0;

  // O «Precisa de Si» vem de `precisaDeSi`, aqui em baixo — o mesmo cálculo
  // que a versão desktop usa (08/12/2026). Uma fonte só para as duas.
  // O ano letivo em falta abre a folha da Escola e Feriados aqui mesmo, já no
  // formulário desse ano — ir à Agenda e procurar o botão era um passo a mais.
  const [anoLetivo, setAnoLetivo] = useState(null);
  const [semana, setSemana] = useState(null);
  const [aniversario, setAniversario] = useState(null);
  const needs = precisaDeSi(st, t, { user, go, onEquip, onFicha, onSaude, agendaPorLigar, onLigarAgenda,
    pedidoDeLimpeza, onPedidoDeLimpeza,
    onAnoLetivo: setAnoLetivo, onSemana: setSemana, onAniversario: setAniversario });

  const needsPg = usePaged(needs);
  // E as contas fixas que vencem hoje, como na Agenda: não são eventos —
  // não se editam — e a linha leva ao Dinheiro, onde se marcam como pagas.
  const today = [
    ...allEvents().filter(e => e.day === TODAY_KEY && podeVerEvento(e, user)),
    ...contasNaAgenda(user).filter(e => e.day === TODAY_KEY),
  ].sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const todayTasks = tasks.filter(x => x.today);
  // Sem orçamento definido, não há percentagem a mostrar. `0/0` é NaN, e NaN
  // não rebenta — escreve «NaN %» no ecrã, que é pior do que rebentar.
  const pct = budget > 0 ? Math.round((spent / budget) * 100) : 0;

  // ── O visual novo (04/12/2026) ─────────────────────────────────────────
  // O cabeçalho dele não tem os três números: no lugar deles, o Início abre
  // com o «Agora» e dois números grandes. Só se calcula quando está ligado.
  const agoraCartao = visualNovo ? agoraOuASeguir(today.filter(e => !e.contaFixa), agoraNaApp()) : null;
  const gastar = visualNovo ? podeGastarHoje(remaining, TODAY) : null;

  return (
    <>
      {visualNovo ? (
        <View style={{ gap: S.md }}>
          {/* O «Agora»: o que está a decorrer, ou o próximo de hoje — como uma
              atividade ao vivo. Toca-se e abre o evento na Agenda. */}
          {agoraCartao ? (
            <Pressable onPress={() => (onAbrir ? onAbrir('agenda', agoraCartao.evento.id) : go('agenda'))}
              accessibilityRole="button"
              accessibilityLabel={`${agoraCartao.tipo === 'agora' ? 'Agora' : 'A seguir'}: ${agoraCartao.evento.title}, ${evTime(agoraCartao.evento.time)}`}
              style={({ pressed }) => ({ backgroundColor: t.chrome, borderRadius: RAIO, padding: S.lg,
                gap: S.sm, opacity: pressed ? 0.9 : 1 })}>
              <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '700', letterSpacing: 1,
                color: onChrome(t.chrome) }}>{agoraCartao.tipo === 'agora' ? 'AGORA' : 'A SEGUIR'}</Text>
              <Text numberOfLines={2} style={{ fontFamily: FONT.display, fontSize: 22, fontWeight: '600',
                color: '#FFFFFF' }}>{agoraCartao.evento.title}</Text>
              <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 13, color: onChrome(t.chrome) }}>
                {evTime(agoraCartao.evento.time)}{agoraCartao.evento.who ? ` · ${agoraCartao.evento.who}` : ''}
              </Text>
              {agoraCartao.tipo === 'agora' ? (
                <View style={{ height: 6, borderRadius: R_PILULA, backgroundColor: 'rgba(255,255,255,0.25)',
                  overflow: 'hidden', marginTop: S.sm }}>
                  <View style={{ width: `${Math.round(agoraCartao.fracao * 100)}%`, height: '100%',
                    backgroundColor: '#FFFFFF' }} />
                </View>
              ) : null}
              <Text style={{ fontFamily: FONT.ui, fontSize: 12.5, color: onChrome(t.chrome) }}>
                {agoraCartao.tipo === 'agora' ? `Termina ${daquiA(agoraCartao.faltam)}` : `Começa ${daquiA(agoraCartao.faltam)}`}
              </Text>
            </Pressable>
          ) : (
            <View style={{ backgroundColor: t.surface, borderRadius: RAIO, padding: S.lg,
              borderWidth: 1, borderColor: t.border }}>
              <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text2 }}>
                Nada mais marcado para hoje.
              </Text>
            </View>
          )}

          {/* Dois números num relance. Cada um leva ao ecrã de onde vem. */}
          <View style={{ flexDirection: 'row', gap: S.md }}>
            {[{ rot: 'Pode gastar hoje', val: EUR(gastar.valor),
                sub: `para chegar ao fim do mês · ${plural(gastar.dias, 'dia', 'dias')}`, destino: 'dinheiro', cor: true },
              { rot: 'Tarefas hoje', val: String(overdue.length),
                sub: 'por fazer', destino: 'tarefas' }].map(x => (
              <Pressable key={x.destino} onPress={() => go(x.destino)}
                accessibilityRole="button" accessibilityLabel={`${x.rot}: ${x.val}`}
                style={({ pressed }) => ({ flex: 1, minHeight: 112, borderRadius: RAIO, padding: S.lg,
                  gap: S.xs, justifyContent: 'space-between', opacity: pressed ? 0.85 : 1,
                  backgroundColor: x.cor ? t.actBg : t.surface,
                  borderWidth: 1, borderColor: x.cor ? t.actBrd : t.border })}>
                <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600',
                  color: x.cor ? t.actFg : t.text3 }}>{x.rot}</Text>
                <View style={{ gap: S.xs }}>
                  <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: FONT.display, fontSize: 28,
                    fontWeight: '600', color: x.cor ? t.actFg : t.text1 }}>{x.val}</Text>
                  <Text numberOfLines={2} style={{ fontFamily: FONT.ui, fontSize: 12, color: x.cor ? t.actFg : t.text3 }}>{x.sub}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
      {/* A saudação, a data e os três números vivem no cabeçalho — ver
          docs/referencia/04-inicio.png. Estavam aqui também, e a app
          cumprimentava duas vezes.

          ── Os dois atalhos saíram, e é uma DECISÃO ────────────────────────

          ⚠ Isto afasta-se do protótipo. As referências 04 e 22 mostram aqui
          dois botões, «Compras» e «Tarefas», o primeiro destacado e o segundo
          neutro. O CLAUDE.md diz que quando o protótipo e o código discordam
          o protótipo ganha — portanto quem vier comparar vai encontrar uma
          falta e vai querer repô-la. Não reponha: o dono da casa decidiu
          tirá-los em 02/09/2026, e a razão é medida.

          O `onPress` deles era `go('compras')` e `go('tarefas')` — o MESMO
          dos separadores do rodapé, que estão sempre visíveis 580 px abaixo.
          Sem contagem, sem filtro, sem estado: não levavam a uma vista
          diferente, levavam à mesma. Ocupavam 76 px (52 de altura mais o
          espaçamento) no topo do Início, ACIMA do «Precisa de Si», que é a
          razão de existir deste ecrã — o primeiro ecrã da app abria com dois
          botões que não diziam nada e empurrava para baixo o que diz tudo.

          E a ênfase não podia adaptar-se: o destaque do «Compras» era uma
          constante, não mudava por haver compras marcadas para hoje nem
          tarefas atrasadas. Decoração fixa onde parecia sinal.

          Se um dia voltarem, que voltem como AÇÕES — «Nova tarefa» e
          «Acrescentar à lista» — que poupam dois passos. Um atalho ganha o
          seu lugar quando poupa um passo, e navegar para onde o rodapé já
          leva poupa zero. */}
      {/* A secção fica SEMPRE. Desaparecer quando não há nada faz a app
          parecer meia carregada — e tira a única coisa que diz que se olhou e
          está tudo em ordem. É a mesma escolha que o acerto de contas já fazia
          com «Não há contas a acertar nesta casa.». */}
      <View>
        <SectionTitle t={t}>Precisa de Si</SectionTitle>
        {needs.length === 0 ? (
          <Empty t={t} icon="checkCircle" title="Nada à sua espera."
            hint="As tarefas de hoje, os prazos e as contas estão em dia." />
        ) : (
          <View>
            {/* Linhas planas, sem cartão — desenho C (09/09/2026). A faixa
                de cor do aviso passa para dentro da linha. */}
            {needsPg.slice.map((n, i) => (
              <Linha key={i} t={t} faixa={n.line || n.color}>
                <Row t={t} title={n.title} sub={n.sub} onPress={n.go} last
                  icon={n.icon} iconColor={n.color}
                  right={<Icon name="caretRight" size={18} color={t.text3} />} />
              </Linha>
            ))}
            <Pager t={t} pg={needsPg} />
          </View>
        )}
      </View>

      <View>
        <SectionTitle t={t}>Agenda de Hoje</SectionTitle>
        {today.length === 0 ? (
          <Empty t={t} icon="calendar" title="Nada agendado para hoje."
            hint="Use Agendar Evento na Agenda para acrescentar o primeiro." />
        ) : (
          <View>
            {today.map((e, i) => (
              <Linha key={e.id} t={t} last={i === today.length - 1}>
                <Pressable
                  onPress={() => (e.contaFixa ? go('dinheiro') : onAbrir ? onAbrir('agenda', e.id) : go('agenda'))}
                  accessibilityRole="button"
                  accessibilityLabel={`Abrir ${e.title}`}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 44 }}>
                  <Text style={{ width: 42, fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.text3 }}>
                    {evTime(e.time)}
                  </Text>
                  <Avatar {...avatarDe(e.owner, MEMBERS[e.owner], t.text3)} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text numberOfLines={2} style={{ fontFamily: FONT.body, fontSize: 15, color: t.text2 }}>{e.title}</Text>
                    <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.text3 }}>{e.who}</Text>
                  </View>
                  <PastilhaVisibilidade t={t} evento={e} />
                </Pressable>
              </Linha>
            ))}
          </View>
        )}
      </View>

      <View>
        <SectionTitle t={t}>Tarefas de Hoje</SectionTitle>
        {todayTasks.length === 0 ? (
          <Empty t={t} icon="checkSquare" title="Nada para hoje."
            hint="As tarefas de hoje aparecem aqui. Use Nova Tarefa nas Tarefas." />
        ) : (
        <View>
          {todayTasks.map((x, i) => {
            const e = st.estadoDaTarefa(x);
            const done = !!s.done[x.id] || e.concluida, pend = !!s.pending[x.id] || e.aguarda;
            const d = dueOf(x);
            const rec = isRecurring(x);
            // O estado que era a borda do cartão passa a ser a faixa e a
            // tinta da linha: verde feita, azul à espera de confirmação.
            return (
              <Linha key={x.id} t={t} last={i === todayTasks.length - 1}
                // ⚠ Âmbar em «a aguardar confirmação», como nas Tarefas: um
                // estado, uma cor. Era azul aqui e passou a âmbar lá.
                faixa={done ? t.state.okBorder : pend ? t.state.warn : undefined}
                tinta={done ? t.state.okBg : undefined}>
                <Row t={t} last
                  onPress={() => (onAbrir ? onAbrir('tarefas', x.id) : go('tarefas'))}
                  title={x.title}
                  // A mesma legenda das Tarefas, do mesmo sítio — era a mesma
                  // expressão escrita à mão nos dois ecrãs.
                  sub={legendaDaTarefa(x, d, { feita: done, pendente: pend, recorrente: rec, concluida: e })}
                  right={<>
                    {/* A pastilha dos pontos como o protótipo a desenha no
                        Início: contorno e fundo âmbar, texto âmbar-escuro.
                        ⚠ Passou a neutra e voltou no mesmo dia (08/09/2026):
                        o dono da casa pediu «sem laranja» e depois «segue o
                        esquema do design». A Tarefas tem a sua neutra por
                        outra razão, escrita lá — o amarelo competia com o
                        distintivo da urgência, que aqui não existe. */}
                    {pontosNasTarefas && x.pts > 0 && !done ? <Pill label={`${x.pts} pt`} fg={t.state.warnDeep} bg={t.state.warnBg} border={t.state.warn} /> : null}
                  </>}
                  // A mesma marca das Tarefas, no mesmo tamanho que a `Row` dá
                  // a um ícone — é a mesma tarefa vista de dois ecrãs.
                  leading={<MarcaDeEstado t={t} size={MARCA}
                    estado={done ? 'marcado' : pend ? 'aguarda' : 'por-marcar'} />} />
              </Linha>
            );
          })}
        </View>
        )}
      </View>

      <View>
        <SectionTitle t={t}>Orçamento de {s.monthName}</SectionTitle>
        <Card t={t} style={{ gap: S.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: S.md }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Label t={t}>Disponível</Label>
              <Text style={{ fontFamily: FONT.display, fontSize: 28, color: t.text2 }}>{EUR(remaining)}</Text>
            </View>
            <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3, textAlign: 'right' }}>
              de {EUR(budget)}{'\n'}orçamento
            </Text>
          </View>
          <Bar t={t} pct={pct} color={t.titulo} />
          {/* ⚠ Dizia «{pct} % do orçamento de Setembro usado até agora».
              A percentagem era CERTA — gasto sobre orçamento —, ao contrário da
              do Dinheiro, mas obrigava a fazer a conta de cabeça para saber de
              quanto dinheiro se falava, num cartão onde os outros dois números
              já são euros. E era o terceiro número da mesma conta escrito de
              uma terceira maneira: «771,36 €», «de 2 020,00 €», «62 %». Agora
              os três são euros e somam. */}
          <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>
            {EUR(spent)} do orçamento de {s.monthName} usados até agora.
          </Text>
        </Card>
      </View>

      <Tile t={t} kind={acertado ? 'info' : 'warn'}>
        {acertado
          ? acerto ? `As contas entre ${artigo(acerto.credor)} ${acerto.credor} e ${artigo(acerto.devedor)} ${acerto.devedor} estão acertadas.`
            : 'Não há contas a acertar nesta casa.'
          : `${oNome(acerto.devedor)} deve ${aoNome(acerto.credor)} ${EUR(settleBase)} de despesas partilhadas.`}
      </Tile>

      {anoLetivo ? <CamadasDaAgenda t={t} user={user} abrirAno={anoLetivo} onClose={() => setAnoLetivo(null)} /> : null}
      {semana ? <RevisaoDaSemana t={t} kid={semana} onClose={() => setSemana(null)} /> : null}
      {aniversario ? <AvisoDeAniversario t={t} user={user} aniversario={aniversario} onClose={() => setAniversario(null)} /> : null}
    </>
  );
}
