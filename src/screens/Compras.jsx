import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, Modal, Platform } from 'react-native';

import { useStore } from '../store';
import { S, R, FONT } from '../theme';
import { EUR, dayLabel, parseKey, WD, plural } from '../format';
import { Card, SectionTitle, Linha, Label, AddButton, usePaged, Tap, Empty, Avatar, avatarDe, Pill, Row, MarcaDeEstado, MARCA, raioDoToque } from '../ui';
import PartilharLista from '../sheets/PartilharLista';
import Icon, { Marca } from '../Icon';
import Sheet from '../Sheet';
import Confirm from '../Confirm';
import ListaArrastavel, { ATRASO_PARA_PEGAR } from '../ListaArrastavel';
import NovoArtigo from '../sheets/NovoArtigo';
import GerirArtigo from '../sheets/GerirArtigo';
import IdaAsCompras from '../sheets/IdaAsCompras';
import ProdutosEPrecos from '../sheets/ProdutosEPrecos';
import LerFatura from '../LerFatura';
import { maisBaratoNaLista } from '../produtos-e-precos';
import { PorNaLista, EstaNaAltura, LinhaDosArtigos, ArtigosDaCasa } from '../ListaQueSugere';
import { estadoDoArtigo, daIda } from '../compras-estado';
import { useNoEcra } from '../LugarDoEcra';
import { nomeDoCorredor } from '../data';

// A lista partilhada. O modo de loja saiu daqui para ModoCompras.jsx: era um
// <Modal>, que no react-native-web escapa à raiz da app e tapava o rodapé.
// «Compras de domingo» — o dia por extenso, minúsculo, como na referência.
// «Mais barato em Lidl · 0,79 €» — ao quilo quando a casa compara ao quilo.
export const textoDoMaisBarato = (b) => `Mais barato em ${b.loja} · ${EUR(b.valor)}${b.unidade ? `/${b.unidade}` : ''}`;

const diaDaSemana = (k) => {
  const o = parseKey(k);
  return o ? WD[(new Date(o.y, o.m, o.d).getDay() + 6) % 7].toLowerCase() : '';
};

export default function Compras({ t, user, onModoCompras, onIda, soFolhas = false, lugar = null, pedido = null }) {
  const st = useStore();
  const { s, set, allItems, envelopes, membros: MEMBERS, precoDe, compararLojas, removerArtigo, marcarArtigo, adiarArtigo, mudarPlanoDeCompras, corredores: seccoes } = st;
  const [sheetOpen, setSheetOpen] = useState(false);
  const [aApagar, setAApagar] = useState(null);
  // A ida às compras que se vai repetir, à espera de confirmação. Trinta
  // artigos acrescentados sem aviso são uma lista que ninguém reconhece.
  const [aRepetir, setARepetir] = useState(null);
  const [produtosAbertos, setProdutosAbertos] = useState(false);
  // Ler a fatura das compras aqui mesmo (23/12/2026, 1.58.0). Desde a 1.60.0 no
  // modo «produtos»: só o catálogo — os artigos e os preços —, sem despesa, e
  // também da FOTOGRAFIA do talão (as letras leem-se no telemóvel).
  const [faturaAberta, setFaturaAberta] = useState(false);
  const nProdutos = (s.produtos || []).filter(p => !p.ignorar).length;
  const [gerir, setGerir] = useState(null);   // id do artigo com a folha aberta
  // A lista que sugere (22/12/2026): o nome que o «Criar» do campo leva para
  // a folha do artigo novo, e a folha de todos os artigos da casa.
  const [novoInicial, setNovoInicial] = useState('');
  const [artigosAbertos, setArtigosAbertos] = useState(false);

  // ── Dois adultos na mesma loja ────────────────────────────────────────────
  //
  // Enquanto este ecrã estiver aberto, o que o outro telemóvel marcar aparece
  // aqui sozinho. É a única área da app onde duas pessoas estão na mesma coisa
  // ao mesmo tempo — um nos frescos, o outro na mercearia — e é a única que
  // leva subscrição: em todo o resto, ler ao abrir chega.
  //
  // A subscrição fecha-se ao sair. Deixá-la aberta era uma ligação por ecrã
  // visitado, e bateria a arder por causa de uma lista que ninguém está a ver.
  useEffect(() => {
    st.seguirCompras(true);
    return () => st.seguirCompras(false);
  }, []);

  // ⚠ A LISTA e a IDA não são o mesmo (23/12/2026). Um artigo adiado está na
  // lista — conta em «Artigos na lista» e desce para «Para a próxima ida» —,
  // mas não é desta ida: fica fora da estimativa, do «Por comprar», dos
  // corredores e do Modo Compras. `items` é a ida; `todos` é a lista.
  const todos = allItems();
  const items = todos.filter(daIda(s.status));
  const adiados = todos.filter(i => !daIda(s.status)(i));
  const stateOf = (i) => estadoDoArtigo(s.status, i);
  // O artigo que está a ser apagado — a pergunta tem de continuar a saber de
  // qual fala depois de a lista já não o ter.
  const aApagarArtigo = todos.find(i => i.id === aApagar);
  const aGerir = todos.find(i => i.id === gerir);
  const doneItems = items.filter(i => stateOf(i) === 'done');
  const loja = st.lojaDoPlano();

  // A estimativa passa a usar o que a casa PAGOU nesta loja, e cai no que
  // está escrito só para o que ainda não se comprou. É o ganho de todos os
  // dias: um número que se aproxima da conta em vez de ser um palpite fixo.
  const estimate = items.reduce((a, i) => a + precoDe(i, loja).valor, 0);
  // Quantos artigos é que a estimativa já conhece — sem isto, um total baixo
  // porque se conhece pouco lê-se como uma lista barata.
  const conhecidos = items.filter(i => precoDe(i, loja).origem !== 'escrito').length;

  // A comparação entre lojas. Devolve `null` enquanto não houver o que dizer,
  // e é isso que a faz não aparecer no primeiro dia.
  const comparacao = compararLojas(items);
  const mercearia = envelopes.find(e => e.name === 'Mercearia');
  const merc = mercearia ? mercearia.limit - mercearia.used : 0;

  // Quem faz as compras tem de viver na casa. O plano guardava «Tomás» das
  // sementes, e continuava a nomeá-lo numa casa onde ele já não está — com o
  // avatar a «?», que é a guarda a funcionar e a pergunta a ficar por
  // responder. Sem ninguém válido, não se nomeia ninguém.
  // ⚠ PODE NÃO HAVER IDA MARCADA, e o ecrã tem de se ler à mesma.
  //
  // Isto era `s.shopPlan.who` cru, e o `puxarCasa` devolve `shopPlan: null`
  // sempre que não há lista aberta — que é o estado normal entre duas idas, e
  // o de uma casa acabada de abrir. Tocar em «Compras» dava ecrã BRANCO:
  // «Cannot read properties of null (reading 'who')».
  //
  // A loja guarda-o em cinco sítios (`(s.shopPlan || {})`, `s.shopPlan ? …`);
  // o ecrã não guardava em nenhum. Apanhado a percorrer os cinco separadores
  // com a casa vazia — nenhuma das 1385 provas o via, porque todas correm com
  // uma ida às compras marcada.
  const plano = s.shopPlan || {};
  const planoDe = MEMBERS[plano.who] ? plano.who : null;
  // A folha de partilhar a lista com quem não tem a app (12/09/2026).
  const [aPartilhar, setAPartilhar] = useState(false);

  // Quem fica com as compras se alguém tocar em «Alterar»: o adulto seguinte,
  // à roda. ⚠ Os adultos vêm do QUADRO da casa, e não de uma lista escrita
  // aqui — é a classe de defeito que já escondeu as fichas das crianças ao
  // administrador. Com um adulto só, não há a quem passar: fica `null` e o
  // botão desliga-se em vez de mentir.
  const adultos = Object.keys(MEMBERS).filter(n => !MEMBERS[n].kid);
  const adulto = !!(MEMBERS[user] && !MEMBERS[user].kid);
  const proximoComprador = adultos.length > 1
    ? adultos[(Math.max(0, adultos.indexOf(planoDe)) + 1) % adultos.length]
    : null;
  // O dia vem derivado: o gravado se ainda estiver para vir, senão o próximo
  // domingo. Ler `s.shopPlan.day` cru punha aqui datas de há duas semanas.
  const diaDoPlano = st.diaDoPlano();

  const listPg = usePaged(items);

  // Pelo `marcarArtigo` da loja, que altera a LINHA do artigo no servidor.
  const toggle = (id) => marcarArtigo(id, 'done');

  // ── Para a versão desktop (08/12/2026) ──────────────────────────────────
  // `soFolhas`: desenhar SÓ as folhas deste ecrã, sem o conteúdo — a versão
  // desktop (`src/desktop/`) tem o seu, e abre as folhas daqui para as ações
  // serem as mesmas do telemóvel. `pedido` ({ folha, n }) diz qual abrir. No
  // telemóvel nenhum dos dois vem, e o ecrã é o de sempre.
  React.useEffect(() => {
    if (!pedido) return;
    if (pedido.folha === 'novo') setSheetOpen(true);
    else if (pedido.folha === 'partilhar') setAPartilhar(true);
    else if (pedido.folha === 'gerir') setGerir(pedido.id);
    else if (pedido.folha === 'produtos') setProdutosAbertos(true);
    else if (pedido.folha === 'fatura') setFaturaAberta(true);
    else if (pedido.folha === 'artigos') setArtigosAbertos(true);
    else if (pedido.folha === 'criar') { setNovoInicial(pedido.nome || ''); setSheetOpen(true); }
  }, [pedido]);

  const noEcra = useNoEcra(soFolhas, lugar);
  return (
    <>
      {noEcra(<>
      {/* ── A lista que sugere (22/12/2026) ──────────────────────────────────
          Desenho B de `design/compras-com-despensa.dc.html`: o campo «Pôr na
          lista» em cima, e «Está na altura» por baixo dele. Só dos adultos —
          os produtos da casa não chegam à criança. */}
      {adulto ? <PorNaLista t={t} user={user} onCriar={(nome) => { setNovoInicial(nome); setSheetOpen(true); }} /> : null}
      {adulto ? <EstaNaAltura t={t} user={user} /> : null}

      {/* Sem nada na lista, o cartão do topo não se mostra.
          Eram quatro contadores a zero e um plano para uma ida às compras que
          não tem o que comprar — «Compras de domingo · António · loja por
          escolher», com uma lista vazia por baixo. Um aviso diz a mesma coisa
          numa linha, e diz-lhe a verdade.

          O plano volta assim que houver um artigo: ele existe, não se apagou —
          é o cartão que espera por ter o que anunciar. */}
      {todos.length === 0 ? (
        // O vazio da app — ícone, título e o que fazer a seguir —, e não um
        // aviso de uma linha (revisão de 14/09/2026: o vazio tinha três caras).
        <Empty t={t} icon="fileDone" title="Não há nada na lista de compras desta casa."
          hint="Toque em «acrescentar artigo» para começar a lista da semana." />
      ) : (
      <Card t={t} style={{ gap: S.lg }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {/* O envelope da Mercearia só quando a casa o TEM: sem ele, lia-se
              «0,00 €» a verde — um número inventado com ar de dado. */}
          {[['Artigos na lista', String(todos.length)],
            ['Por comprar', String(items.filter(i => stateOf(i) === 'open').length)],
            ['Estimativa', EUR(estimate)],
            ...(mercearia ? [['Envelope Mercearia', EUR(merc)]] : [])].map(([k, v]) => (
            <View key={k} style={{ width: '50%', gap: 2, paddingBottom: S.lg }}>
              <Label t={t}>{k}</Label>
              <Text style={{ fontFamily: FONT.display, fontSize: 20,
                color: k === 'Envelope Mercearia' ? t.state.okTexto : t.text2 }}>{v}</Text>
            </View>
          ))}
        </View>
        {/* Quantos artigos a estimativa já conhece. Um total baixo porque se
            conhece pouco lê-se como uma lista barata, e não é. */}
        {conhecidos > 0 ? (
          <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.text3, marginTop: -S.md }}>
            {`${plural(conhecidos, 'artigo com preço', 'artigos com preço')} de ${items.length}, do que já se comprou${loja ? ` em ${loja}` : ''}.`}
          </Text>
        ) : null}

        <View style={{ height: 1, backgroundColor: t.divider }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
          <Avatar {...avatarDe(planoDe, MEMBERS[planoDe], t.text3)} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text2 }}>
              {diaDoPlano ? `Compras de ${diaDaSemana(diaDoPlano)}` : 'Compras'}{planoDe ? ` · ${planoDe}` : ''}
            </Text>
            <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.text3 }}>
              {/* Sem loja escolhida não se escreve « · undefined». Uma casa
                  nova não tem lojas, e a linha tem de ler-se de qualquer forma.

                  ⚠ E havia aqui um `{plano.time || ''}` no meio, com um « · »
                  de cada lado. O `time` só existia na semente da demonstração
                  — o servidor devolve o plano inteiro sem ele —, e numa casa
                  ligada a linha lia-se «Quarta, 09/09 ·  · Pingo Doce do
                  Restelo». Dois separadores com nada entre eles. O campo saiu
                  também da semente: uma ida às compras tem dia, não hora. */}
              {diaDoPlano ? `${dayLabel(diaDoPlano)}` : ''}{loja ? `${diaDoPlano ? ' · ' : ''}${loja}` : ' · loja por escolher'}
            </Text>
          </View>
          {/* ⚠ Este botão não tinha `onPress`. Dizia «Alterar», com a cor de
              ação, e tocá-lo não fazia nada — «andaime sem obra» do lado do
              ecrã. Passa quem vai às compras ao adulto seguinte, que é o que o
              rótulo promete, e diz qual antes de o fazer.

              E tinha `minHeight: 44` sem `minWidth`: a palavra media 42 px de
              largura. O INVARIANTE #5 é nas duas medidas. */}
          {/* ⚠ Levava as compras ao adulto seguinte, e mais nada — o dia, a
              hora e a loja não se mudavam de sítio nenhum. Agora abre o ecrã
              «Como fazemos compras», onde as três estão juntas com as lojas e
              os corredores. Desenho E de `design/ida-as-compras.dc.html`. */}
          <Pressable accessibilityRole="button"
            accessibilityLabel="Alterar a ida às compras"
            accessibilityHint="Quem vai, o dia e a hora, e a loja"
            onPress={onIda}
            style={{ minHeight: 44, minWidth: 44, paddingHorizontal: S.sm, justifyContent: 'center' }}>
            <Text style={{ fontFamily: FONT.display, fontSize: 14, fontWeight: '700',
              color: t.actFg }}>Alterar</Text>
          </Pressable>
        </View>
        {/* ── Partilhar com quem não tem a app ──────────────────────────────
            «Manda-me a lista»: um endereço só de leitura, válido uma hora,
            com os rótulos e os corredores e mais nada — sem prendas «só
            adultos», sem preços, sem nomes (12/09/2026, a nona das dez). Uma
            linha, um destino: abre a folha, que pede o endereço ao servidor. */}
        <View style={{ height: 1, backgroundColor: t.divider }} />
        <Row t={t} icon="share" title="Partilhar a lista"
          sub="Um endereço só de leitura, válido uma hora, para quem não tem a app"
          right={<Icon name="caretRight" size={18} color={t.text3} />}
          onPress={() => setAPartilhar(true)} last />
      </Card>
      )}

      </>)}

      {aPartilhar ? <PartilharLista t={t} user={user} onClose={() => setAPartilhar(false)} /> : null}

      {/* ⚠ A ementa da semana VIVEU aqui (11–12/09/2026, a terceira das dez
          funcionalidades: sete jantares, um prato por dia, «Pôr o que falta na
          lista»). Em 13/09/2026 o dono da casa mandou tirá-la: «remove esta
          funcionalidade, poderá ser implementada em futuras versões, mas não
          agora». Saiu da INTERFACE — as coleções `pratos` e `ementa`, a loja e
          o `sync` ficam, dormentes, para o dia em que voltar. O guarda é
          `a-ementa-da-semana` («a ementa está fora da interface»). */}

      {/* Onde a lista sai mais barata.
          Só aparece quando há o que dizer: a comparação faz-se sobre os
          artigos conhecidos em AMBAS as lojas, e abaixo de três cala-se. Nas
          primeiras semanas não se vê nada, e é o correto — um conselho errado
          sobre onde ir ao sábado custa uma viagem.

          E leva uma ação: um conselho que não se pode seguir é meio conselho.
          Trocar a loja do plano é o passo que se dá a seguir a ler isto. */}
      {noEcra(comparacao ? (
        <Card t={t} style={{ gap: S.md, borderLeftWidth: 4, borderLeftColor: t.state.ok }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
            <Icon name="storefront" size={22} color={t.state.okTexto} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text1 }}>
                Esta lista sai {EUR(comparacao.poupanca)} mais barata em {comparacao.loja}
              </Text>
              <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 18, color: t.text3 }}>
                Comparada com {comparacao.contra}, sobre{' '}
                {plural(comparacao.sobre, 'artigo que já comprou', 'artigos que já comprou')} nas
                duas — de {comparacao.deQuantos} na lista.
              </Text>
            </View>
          </View>
          {/* Só se a loja mais barata ainda existir na casa: o `indexOf` de uma
              loja que saiu dava −1, e o plano ficava a apontar para nada. */}
          {comparacao.loja !== loja && s.stores.includes(comparacao.loja) ? (
            <Pressable
              onPress={() => mudarPlanoDeCompras({ store: comparacao.loja })}
              accessibilityRole="button"
              accessibilityLabel={`Fazer as compras em ${comparacao.loja}`}
              style={({ pressed }) => ({ minHeight: 44, borderRadius: raioDoToque(t), borderWidth: 1,
                borderColor: t.border, alignItems: 'center', justifyContent: 'center',
                backgroundColor: pressed ? t.subtle : 'transparent' })}>
              <Text style={{ fontFamily: FONT.display, fontSize: 14, fontWeight: '600', color: t.actFg }}>
                Fazer as compras em {comparacao.loja}
              </Text>
            </Pressable>
          ) : null}
        </Card>
      ) : null)}

      {/* ⚠ As secções da CASA, e não a constante do `data.js`. E a comparação
          é pelo NOME: o `i.s` guardava um índice, e a partir do momento em que
          a casa pode reordenar as secções um índice aponta para outra coisa. */}
      {noEcra(seccoes.map((sec) => {
        const rows = items.filter(i => i.s === sec);
        if (!rows.length) return null;
        return (
          <View key={sec}>
            {/* O ícone do corredor (25/09/2026): o nome sugere-o, a família
                troca-o em «Como fazemos compras». Ver `icone-do-corredor.js`. */}
            <SectionTitle t={t} icone={st.iconeDaSeccao(sec)} right={
              <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>{plural(rows.length, 'artigo', 'artigos')}</Text>
            }>{nomeDoCorredor(sec)}</SectionTitle>
            {/* ⚠ A ordem dentro do corredor é a que a mão dá. A pressão longa
                arma o arrasto e o artigo nunca sai do seu corredor — o
                corredor manda nos grupos, como a urgência manda nos das
                tarefas, e mudar de corredor faz-se na folha de gestão, com o
                nome do corredor à vista.

                Uma `ListaArrastavel` por corredor, e não uma para a lista
                toda: as secções são blocos com título pelo meio, e um só
                responsável ao longo de todos eles media o passo por cima dos
                títulos. Com uma por corredor, o `grupoDe` é constante e as
                fronteiras são as do bloco. */}
            <ListaArrastavel
              itens={rows}
              grupoDe={() => sec}
              espaco={0}
              aoLargar={(ids) => st.reordenarArtigos(ids)}
              render={(i, { arrastando, armar }) => {
                const done = stateOf(i) === 'done';
                // Já apanhado, já não há loja a escolher.
                const barato = done ? null : maisBaratoNaLista(st.precos, i.label, loja);
                // O que a casa PAGOU nesta loja, senão noutra, senão o escrito
                // (1.59.1): o mesmo número que entra na estimativa do cimo e no
                // Modo Compras. A linha mostrava o `i.est` escrito à mão, e com o
                // aviso «Mais barato em…» ao lado os dois números contradiziam-se.
                const estimado = precoDe(i, loja).valor;
                return (
                  <Linha key={i.id} t={t}
                    // Linha plana (desenho C, 09/09/2026): o estado que era a
                    // borda do cartão passa a faixa e tinta — verde apanhado,
                    // o acento enquanto se arrasta.
                    // ⚠ A FAIXA VERDE DO APANHADO FICA. Cheguei a tirá-la — li
                    // «a linha quando é marcado mantém» como «fica na mesma» e
                    // era o contrário: «as linhas quando se põe visto não era
                    // para sair, volta a pôr, sem afetar o sítio do visto e o
                    // texto à frente». O que estava mal nunca foi a faixa; era
                    // a faixa a EMPURRAR a linha 11 px para a direita, e isso
                    // resolve-se na `Linha` — desenha-se absoluta e o corredor
                    // existe em todas. A faixa diz o estado, o visto diz o
                    // toque, e nenhum mexe no outro.
                    faixa={arrastando ? t.accent : done ? t.state.okBorder : undefined}
                    tinta={arrastando ? t.subtle : done ? t.state.okBg : undefined}>
                    {/* A LINHA alterna apanhado/por apanhar; o lápis abre a
                        gestão. É o mesmo idioma das Tarefas, e o caixote saiu
                        daqui para dentro da folha: com o lápis a chegar, a
                        linha ficava com três alvos, e o erro #6 do CLAUDE.md
                        é exactamente esse — uma linha, um destino.

                        ⚠ É o `onLongPress` DESTA linha que arma o arrasto.
                        Não há alça, como nas tarefas e pela mesma razão: uma
                        alça era um terceiro alvo. O toque curto continua a
                        marcar o artigo — a `ListaArrastavel` só toma conta do
                        dedo depois de estar armada. */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
                      <Pressable onPress={() => toggle(i.id)} accessibilityRole="button"
                        onLongPress={() => armar(i.id)} delayLongPress={ATRASO_PARA_PEGAR}
                        accessibilityLabel={i.label}
                        accessibilityHint="Mantenha premido para mudar a ordem dentro do corredor"
                        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 44 }}>
                        {/* O círculo vazio de «por apanhar» e o visto do acento
                            do perfil, alinhados no mesmo diâmetro — ver
                            `MarcaDeEstado`. Era um «i» dentro de um círculo. */}
                        <MarcaDeEstado t={t} estado={done ? 'marcado' : 'por-marcar'} size={MARCA} />
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text numberOfLines={2} style={{ fontFamily: FONT.body, fontSize: 15, color: t.text2 }}>{i.label}</Text>
                          {/* Uma prenda: a criança não recebe esta linha do
                              servidor. A pastilha diz-o a quem a vê, para
                              ninguém a ler em voz alta à mesa.

                              ⚠ `t.tileInfo` e não `t.state.tileInfo`: o tijolo
                              com alfa vive na RAIZ do tema, não dentro do
                              `state`. O que lá estava era `undefined`, e um
                              `backgroundColor` a `undefined` não dá erro — dá
                              transparente: a pastilha ficava contorno azul e
                              letra azul sobre a página, a única da app sem
                              tijolo. */}
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
                            {i.vis === 'adultos' ? (
                              <Pill label="Só adultos" fg={t.state.infoTexto} bg={t.tileInfo} border={t.state.info} />
                            ) : null}
                            {/* «Só eu» (02/12/2026): a pastilha do evento privado. */}
                            {i.vis === 'so-eu' ? (
                              <Pill label="Só eu" fg={t.text3} bg={t.subtle} border={t.border} />
                            ) : null}
                            <Text numberOfLines={1} style={{ flex: 1, fontFamily: FONT.ui, fontSize: 11.5, color: t.text3 }}>{st.fraseDoArtigo(i)}</Text>
                          </View>
                          {/* Mais barato noutra loja (1.58.0), a verde e numa linha
                              SUA, que pode partir em duas. A primeira versão ia à
                              frente da frase numa linha só, e com «Pingo Doce da
                              Ajuda» o corte levava exatamente o preço (medido a 412). */}
                          {barato ? (
                            <Text numberOfLines={2} style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.state.okTexto }}>{textoDoMaisBarato(barato)}</Text>
                          ) : null}
                        </View>
                        <Text style={{ fontFamily: FONT.ui, fontSize: 13,
                          fontWeight: done ? '600' : '400', color: done ? t.state.okTexto : t.text3 }}>
                          {/* «sem preço» e não «~ 0,00 €» (22/12/2026): zero não é uma
                              estimativa, é não saber — e um artigo que entrou pelo
                              ritmo, sem preço na casa, dizia que custava nada. */}
                          {(done ? (i.real || estimado) : estimado) > 0
                            ? (done ? EUR(i.real || estimado) : `~ ${EUR(estimado)}`) : 'sem preço'}
                        </Text>
                      </Pressable>
                      <Tap onPress={() => setGerir(i.id)} label={`Gerir ${i.label}`} size={44}>
                        <Icon name="edit" size={20} color={t.text3} />
                      </Tap>
                    </View>
                  </Linha>
                );
              }}
            />
          </View>
        );
      }))}

      {/* ── Para a próxima ida (23/12/2026) ─────────────────────────────────
          Opção A de `design/adiar-um-artigo.dc.html`: o artigo adiado fica na
          lista, no fim, a cinzento e com o relógio no lugar do círculo. A
          LINHA traz-o de volta a esta ida; o lápis abre a folha, como nas
          outras. Ao fechar a conta volta por apanhar — o fecho limpa as marcas. */}
      {noEcra(adiados.length ? (
        <View>
          <SectionTitle t={t} icone="clock" right={
            <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>{plural(adiados.length, 'artigo', 'artigos')}</Text>
          }>Para a Próxima Ida</SectionTitle>
          {adiados.map((i) => (
            <Linha key={i.id} t={t}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
                <Pressable onPress={() => adiarArtigo(i.id)} accessibilityRole="button"
                  accessibilityLabel={`${i.label}, adiado`}
                  accessibilityHint="Traz o artigo de volta a esta ida"
                  style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 44 }}>
                  <MarcaDeEstado t={t} estado="adiado" size={MARCA} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text numberOfLines={2} style={{ fontFamily: FONT.body, fontSize: 15, color: t.text3 }}>{i.label}</Text>
                    <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.text3 }}>
                      Toque para o trazer de volta a esta ida
                    </Text>
                  </View>
                  <Text style={{ fontFamily: FONT.ui, fontSize: 13, color: t.text3 }}>
                    {precoDe(i, loja).valor > 0 ? `~ ${EUR(precoDe(i, loja).valor)}` : 'sem preço'}
                  </Text>
                </Pressable>
                <Tap onPress={() => setGerir(i.id)} label={`Gerir ${i.label}`} size={44}>
                  <Icon name="edit" size={20} color={t.text3} />
                </Tap>
              </View>
            </Linha>
          ))}
        </View>
      ) : null)}

      {/* ⚠ Um artigo apagado não desapaga o que a casa aprendeu sobre o preço
          dele: o histórico é indexado pelo RÓTULO e não pelo id. A pergunta
          diz isso, para ninguém hesitar a arrumar a lista com medo de perder
          a comparação entre lojas. */}
      {aApagarArtigo ? (
        <Confirm t={t} destructive icon="trash"
          title={`Apagar «${aApagarArtigo.label}»?`}
          message="O artigo sai da lista. Os preços que a casa já registou para ele ficam — a comparação entre lojas não se perde."
          confirmLabel="Apagar"
          onConfirm={() => { removerArtigo(aApagar); setAApagar(null); setGerir(null); }}
          onCancel={() => setAApagar(null)} />
      ) : null}

      {/* ⚠ A ida abre a FOLHA dela, e não um diálogo de volume (18/09/2026).
          O que aqui estava era um `Confirm` a dizer «4 artigos entram na lista
          de hoje» — quantos, e não quais. Ele, a olhar para o botão: «quando
          clico aqui não devia ver-se o que foi comprado para validar se quero
          repetir ou não?». Desenho 2 com os vistos do 4, de
          `design/ver-antes-de-repetir.dc.html`. */}
      {aRepetir !== null ? (() => {
        const ida = s.shopHistory.find(h => h.at === aRepetir);
        return ida ? (
          <IdaAsCompras t={t} ida={ida} user={user} onClose={() => setARepetir(null)} />
        ) : null;
      })() : null}

      {/* Alterar o artigo: o rótulo, o corredor, a estimativa, o habitual — os
          mesmos quatro campos com que ele foi criado. Havia criar e apagar, e
          mais nada: mudar o nome era apagar e voltar a escrever, e com isso
          perdia-se o lugar dele no corredor e o estado desta ida. */}
      {aGerir ? (
        <Sheet t={t} title={aGerir.label} sub={`Corredor · ${nomeDoCorredor(aGerir.s)}`}
          onClose={() => setGerir(null)}>
          <GerirArtigo t={t} artigo={aGerir}
            onApagar={() => setAApagar(aGerir.id)}
            onClose={() => setGerir(null)} />
        </Sheet>
      ) : null}

      {/* ⚠ Fora do bloco do `soFolhas`, os dois apareciam no fundo das Compras do
          desktop, repetidos — que tem os seus no cabeçalho (09/12/2026). */}
      {noEcra(<>
        {/* «ler fatura» ao lado (1.58.0): só na web, e só os adultos — os preços
            são dos adultos (o modo criança não tem preços). */}
        <View style={{ flexDirection: 'row', gap: S.md }}>
          <View style={{ flex: 1 }}><AddButton t={t} label="acrescentar artigo" onPress={() => setSheetOpen(true)} /></View>
          {adulto && Platform.OS === 'web' ? (
            <View style={{ flex: 1 }}><AddButton t={t} icone="codigoQr" label="ler fatura" onPress={() => setFaturaAberta(true)} /></View>
          ) : null}
        </View>
        <AddButton t={t} label="iniciar compras na loja" onPress={onModoCompras} />
      </>)}

      {/* Produtos e Preços (21/12/2026): os produtos que as faturas criaram, e
          o que a casa pagou por eles, loja a loja. Só aparece quando há. */}
      {noEcra(nProdutos ? (
        <Pressable onPress={() => setProdutosAbertos(true)} accessibilityRole="button"
          accessibilityLabel={`Produtos e preços · ${plural(nProdutos, 'produto', 'produtos')}`}
          style={({ pressed }) => ({ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: S.md,
            paddingHorizontal: S.xs, opacity: pressed ? 0.6 : 1, borderBottomWidth: 1, borderBottomColor: t.divider })}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text2 }}>Produtos e preços</Text>
            <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.text3 }}>
              {`${plural(nProdutos, 'produto', 'produtos')} · o que a casa pagou, loja a loja`}
            </Text>
          </View>
          <Icon name="caretRight" size={18} color={t.text3} />
        </Pressable>
      ) : null)}
      {produtosAbertos ? <ProdutosEPrecos t={t} onClose={() => setProdutosAbertos(false)} /> : null}
      {faturaAberta ? <LerFatura t={t} user={user} modo="produtos" onClose={() => setFaturaAberta(false)} /> : null}
      {noEcra(adulto ? <LinhaDosArtigos t={t} onPress={() => setArtigosAbertos(true)} /> : null)}
      {artigosAbertos ? <ArtigosDaCasa t={t} user={user} onClose={() => setArtigosAbertos(false)} /> : null}

      {noEcra(s.shopHistory.length ? (
        <View>
          <SectionTitle t={t}>Histórico de Compras</SectionTitle>
          {/* Linhas planas, sem cartão — desenho C (09/09/2026).

              ⚠ A LINHA VOLTA A FAZER ALGUMA COISA (16/09/2026 — ele, a olhar
              para esta secção: «para que serve isto afinal???»).

              Cada linha foi um botão «Repetir compra» com o `onPress` VAZIO —
              um botão que prometia e não fazia. Em 13/09 tirou-se o botão, e é
              o que ele viu: uma lista só de leitura, ao lado de uma despesa
              que o Dinheiro já regista. Não servia para nada.
              O que faltava não era o botão: eram os artigos. Vinham do servidor
              como uma CONTAGEM, e as linhas de cada ida continuavam lá, presas
              à sua lista. Agora vêm com rótulo e corredor (ver o `shopHistory`
              em `src/sync.js`), e repetir uma ida é acrescentar à lista de hoje
              o que falta dela. */}
          <View style={{ paddingHorizontal: S.xs }}>
            {s.shopHistory.slice(0, 10).map((h, i, arr) => {
              const faltam = st.artigosQueFaltamDaIda(h.at).length;
              return (
                <Pressable key={h.at} onPress={() => setARepetir(h.at)} accessibilityRole="button"
                  accessibilityLabel={`Ida de ${new Date(h.at).toLocaleDateString('pt-PT')}`
                    + ` a ${h.store || 'compras'} · ${EUR(h.total)}`
                    + `${faltam > 0 ? ` · ${plural(faltam, 'artigo por repetir', 'artigos por repetir')}` : ''}`}
                  style={({ pressed }) => ({ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: S.md,
                    opacity: pressed ? 0.6 : 1,
                    borderBottomWidth: i === Math.min(9, arr.length - 1) ? 0 : 1, borderBottomColor: t.divider })}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text2 }}>{h.store || 'Ida às compras'}</Text>
                    <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.text3 }}>
                      {`${h.who ? `${h.who} · ` : ''}${plural(h.items || 0, 'artigo', 'artigos')} · ${new Date(h.at).toLocaleDateString('pt-PT')}`}
                    </Text>
                  </View>
                  <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.text2 }}>{EUR(h.total)}</Text>
                  {/* ⚠ A pastilha diz o que a folha vai oferecer, ANTES de se
                      tocar. Uma ida cujos artigos já estão todos na lista de
                      hoje não tem nada a acrescentar, e antes disto era um
                      botão que desaparecia sem explicação — agora a linha abre
                      na mesma, para se ver o que se comprou. */}
                  {faltam > 0
                    ? <Pill label={`${faltam} por repetir`} fg={t.actFg} bg={t.actBg} border={t.actBrd} />
                    : null}
                  <Icon name="caretRight" size={18} color={t.text3} />
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null)}

      {sheetOpen ? (
        <Sheet t={t} title="Novo Artigo" sub="Acrescentar à lista de compras"
          onClose={() => { setSheetOpen(false); setNovoInicial(''); }}>
          <NovoArtigo t={t} user={user} inicial={novoInicial} onClose={() => { setSheetOpen(false); setNovoInicial(''); }} />
        </Sheet>
      ) : null}
    </>
  );
}

// Carrinho: validação antes de fechar e registar despesa