import React, { useState, useMemo, useEffect } from 'react';
import { View, Text, TextInput, Pressable } from 'react-native';
import CampoData from '../CampoData';
import { useStore } from '../store';
import { S, R, FONT, corDoMembro } from '../theme';
import { DE } from '../data';
import { Card, SectionTitle, Linha, Empty, AddButton, Label, Primary, Pill, Tile, Tap, Avatar, avatarDe, BotaoCompacto, PastilhaTocavel, Segmented, NumField, raioDoCampo, raioDoToque, raioDaPeca } from '../ui';
import { BotaoLigar } from '../sheets/ContactosDaCasa';
import Icon from '../Icon';
import Sheet from '../Sheet';
import Confirm from '../Confirm';
import { plural, dayLabel, daysUntil, chaveDeDMY, dmyDeChave, listaEmPortugues, TODAY_KEY } from '../format';
import { planoDaReceita, tomasDoDia } from '../medicacao';
import TomasDaReceita from '../sheets/TomasDaReceita';
import FiltroDeMembros, { EscolherPessoa } from '../FiltroDeMembros';
import CampoDeEscolha from '../CampoDeEscolha';
import VerFotografia from '../VerFotografia';
import { BotoesDasFontes, InterruptorDeLeitura, LinhaDoEscolhido, TextoLido, escolherFicheiros, lerTextoPorOmissao } from '../AnexarDocumento';
import { ehPDF, leituraDe, nomeNoServidor, textosLidos } from '../documentos';
import PreVisualizarPDF from '../PreVisualizarPDF';
import { lerComoDataURI } from '../ler-imagem';
import { documentoComTextoLido, nomeDoFicheiroComTexto } from '../exportar-texto-lido';

export default function Saude({ t, user, onClose, onAbrirFicha, marcarPara, onMarcado }) {
  const st = useStore();
  const { s, set, addHealthNote, addRecipe, setRecipeDecision, setHealthDecision, addSpecialty, removeSpecialty, addHealthDoc, arquivarConsulta, apagarConsulta, oQueCaiCom, membros: MEMBERS, membrosDaCasa, deNome } = st;
  const [membroDaFolha, setMembroDaFolha] = useState(null);  // pré-selecção ao marcar

  const [sheet, setSheet] = useState(null);

  // ── O rascunho da consulta vive AQUI, e não dentro da folha ────────────────
  //
  // ⚠ Estava dentro do `MarcarConsulta`, com um `useState` próprio. Enquanto as
  // especialidades eram uma aba dessa mesma folha, isso chegava — a folha nunca
  // desmontava. Agora «Gerir» abre uma folha IRMÃ, e a de marcar sai do ecrã:
  // um formulário meio preenchido perdia-se a caminho de acrescentar a
  // especialidade que faltava, que é precisamente quando se lá vai.
  //
  // É o que o protótipo faz — o `consDraft` dele está no estado do pai —, e é
  // também o que permite que criar uma especialidade a deixe já escolhida no
  // rascunho ao voltar.
  // Marcar é ESCREVER: uma ficha partilhada comigo lê-se, não se lhe marcam
  // consultas (30/11/2026).
  const marcaveis = membrosDaCasa.filter(n => st.canWriteHealth(n, user));
  const rascunhoVazio = (membro) => ({
    member: membro || st.criancas[0] || marcaveis[0],
    date: '', time: '', specialty: '', doctor: '', nota: '',
  });
  const [consulta, setConsulta] = useState(() => rascunhoVazio(null));

  const abrirMarcacao = (membro) => {
    setMembroDaFolha(membro || null);
    setConsulta(rascunhoVazio(membro));
    setSheet('consulta');
  };

  // Quem toca em «marcar consulta» dentro de uma ficha volta para aqui com o
  // membro em mão. Sem isto a folha abria no valor por omissão, e vir da
  // ficha da Mia propunha o Léo.
  useEffect(() => {
    if (!marcarPara) return;
    abrirMarcacao(marcarPara);
    onMarcado?.();
  }, [marcarPara]);
  const [expandedRecord, setExpandedRecord] = useState(null);
  const [expandedNote, setExpandedNote] = useState(null);
  const [memberFilter, setMemberFilter] = useState(null);
  // Um rascunho de nota POR consulta, não um só para todas — ver `handleAddNote`.
  const [newNoteForm, setNewNoteForm] = useState({});
  // A receita: o que sempre teve, e o plano de tomas (12/09/2026) — por dia,
  // dias, caixa — que é opcional: uma receita sem plano continua a ser uma receita.
  const RECEITA_VAZIA = { name: '', dosage: '', quantity: '', unit: '', expiresAt: '', notas: '', frequency: '', durationDays: '', boxSize: '' };
  const [recipeForm, setRecipeForm] = useState(RECEITA_VAZIA);
  // A receita cuja folha das tomas está aberta: `{ healthId, recipeId }`.
  const [tomasDe, setTomasDe] = useState(null);
  // A folha «Anexar»: de que consulta, e o que se está a escrever.
  const [anexoDe, setAnexoDe] = useState(null);
  // A consulta que está a ser apagada, e o não do servidor quando há um.
  const [aApagar, setAApagar] = useState(null);
  const [naoApagou, setNaoApagou] = useState(null);

  // ⚠ As fichas descem do servidor AO ABRIR este ecrã.
  //
  // A saúde era a única área da app de sentido único: subia e nunca voltava. O
  // `ler.saude()` do cliente existia e ninguém lhe chamava — a Rita marcava uma
  // consulta à Mia e o telemóvel do Tomás nunca a via.
  //
  // Aqui, e não no arranque: o `ler.casa()` não toca nas coleções de saúde de
  // propósito, para o dado não CHEGAR ao dispositivo de quem lá não tem nada
  // que fazer (INVARIANTE #3). Quem abre a Saúde tem.
  useEffect(() => { st.lerSaudeDoServidor(); }, []);
  const [anexoForm, setAnexoForm] = useState({ kind: 'Exame', title: '', expires: '', foto: null, lerTexto: false });
  // O erro de escolher o documento (mais de 8 MB, sem autorização à câmara).
  const [erroDoAnexo, setErroDoAnexo] = useState(null);
  // O anexo aberto em grande, com o texto lido (14/12/2026): o `id` local.
  const [anexoAberto, setAnexoAberto] = useState(null);
  // O PDF com o texto lido, a pré-visualizar (14/12/2026): `{ nome, html }`.
  const [pdfDoAnexo, setPdfDoAnexo] = useState(null);
  // Alterar um anexo (14/12/2026): a mesma folha do «Anexar», com o `id` do
  // anexo aqui. E as duas perguntas antes de apagar — uma nota, um anexo.
  const [anexoEmEdicao, setAnexoEmEdicao] = useState(null);
  const [notaAApagar, setNotaAApagar] = useState(null);     // { healthId, notaId, autor }
  const [anexoAApagar, setAnexoAApagar] = useState(null);   // o anexo inteiro

  // A visibilidade vem da loja. Havia aqui uma cópia própria, e era mais
  // permissiva: devolvia true para qualquer criança sem verificar se quem vê é
  // adulto. Hoje não dava fuga porque só adultos chegam a este ecrã, mas é o
  // INVARIANTE #3 escrito duas vezes, e a segunda mais fraca. Agora há uma
  // regra só, pura e com seis provas em __tests__.
  const podeVer = (member) => st.canSeeHealth(member, user);

  // allHealth(), não s.health: as sementes são código e só o que o utilizador
  // acrescenta é que se grava. Ler só o gravado deixava este ecrã a dizer «Sem
  // registos de saúde.» enquanto o cartão do membro, que lê pela loja, dizia
  // «1 consulta» duas linhas acima.
  const visibleRecords = st.allHealth().filter(h => podeVer(h.member));

  // ⚠ As arquivadas saem daqui. Arquivar não apaga, mas uma consulta
  // arquivada não «precisa de ação» — se ficasse, arquivar não fazia nada ao
  // que o ecrã mostra em primeiro lugar, que é o único sítio onde se nota.
  // ⚠ `eArquivada` e não `arquivada`: o `cartaoDaConsulta` tem um `arquivada`
  // BOOLEANO, e dois nomes iguais com tipos diferentes no mesmo ficheiro é
  // onde alguém escreve `if (arquivada)` sobre uma função e passa sempre.
  const eArquivada = (h) => st.estaArquivada(h.id);
  const activas = visibleRecords.filter(h => !eArquivada(h));
  const arquivadas = visibleRecords.filter(eArquivada).sort((x, y) => String(y.day||'').localeCompare(String(x.day||'')));

  // Determina o que precisa de decisão (topo do acordeão)
  const needsDecision = activas.filter(h => {
    const decision = s.healthDecisions[h.id];
    return !decision || decision.status !== 'resolvido';
  });

  // Por data descendente. Ordenava com `new Date(h.date)` sobre o texto do
  // formulário — «28/08/2026» dá Invalid Date, e a ordenação era o acaso.
  // As chaves comparam-se como texto e ficam por ordem.
  const porData = (a, b) => String(b.day || '').localeCompare(String(a.day || ''));
  const decisionsSorted = [
    ...needsDecision.sort(porData),
    ...activas.filter(h => !needsDecision.includes(h)).sort(porData),
  ];

  // Filtrar por membro. A pesquisa por texto saiu em 13/09/2026 (opção E de
  // `design/pesquisa-da-saude.dc.html`): o protótipo nunca a teve, e com o
  // filtro por pessoa cada ficha mostra duas ou três consultas — pesquisar era
  // mais lento do que olhar. Se um dia o arquivo crescer, a lupa volta no título
  // das «Arquivadas» (opção A), não em cima da lista do dia.
  const filtered = decisionsSorted.filter(h => !(memberFilter && h.member !== memberFilter));

  // O filtro por membro só quando há por onde filtrar: mais de 5 registos.
  const showArchive = visibleRecords.length > 5;

  // ── As notas: sempre à mão, e alteráveis ──────────────────────────────────
  //
  // ⚠ O rascunho é POR CONSULTA. Era um só — `newNoteForm.text` — e enquanto o
  // campo estava escondido atrás de um «Adicionar nota» isso passava. Com o
  // campo sempre visível, o que se escrevesse numa consulta aparecia na outra
  // ao mudar de cartão.
  const [notaEmEdicao, setNotaEmEdicao] = useState(null);   // { healthId, notaId }
  // O dia e a hora de uma consulta a ser alterados (30/11/2026):
  // { healthId, date (dd/mm/aaaa), time, erro, aGuardar }. Um de cada vez.
  const [quando, setQuando] = useState(null);
  const [textoEmEdicao, setTextoEmEdicao] = useState('');
  const [erroDaNota, setErroDaNota] = useState(null);

  const rascunhoDe = (healthId) => (newNoteForm[healthId] || '');

  const handleAddNote = (healthId) => {
    const erro = addHealthNote(healthId, user, rascunhoDe(healthId));
    if (erro) return setErroDaNota(erro);
    setNewNoteForm(f => ({ ...f, [healthId]: '' }));
    setErroDaNota(null);
  };

  const comecarAEditar = (healthId, nota) => {
    setNotaEmEdicao({ healthId, notaId: nota.id });
    setTextoEmEdicao(nota.text);
    setErroDaNota(null);
  };

  const pararDeEditar = () => {
    setNotaEmEdicao(null);
    setTextoEmEdicao('');
    setErroDaNota(null);
  };

  const guardarAEdicao = () => {
    const { healthId, notaId } = notaEmEdicao;
    const erro = st.editarNotaSaude(healthId, notaId, textoEmEdicao, user);
    if (erro) return setErroDaNota(erro);
    pararDeEditar();
  };

  // ⚠ Apagar uma nota pergunta primeiro (14/12/2026): o caixote apagava ao
  // primeiro toque, ao lado do lápis, e não se desfaz.
  const apagarNota = (healthId, notaId) => {
    const erro = st.apagarNotaSaude(healthId, notaId, user);
    if (erro) return setErroDaNota(erro);
    if (notaEmEdicao && notaEmEdicao.notaId === notaId) pararDeEditar();
    setErroDaNota(null);
  };

  const handleAddRecipe = (healthId) => {
    if (!recipeForm.name.trim() || !recipeForm.expiresAt.trim()) return;
    addRecipe(healthId, recipeForm.name, recipeForm.dosage, recipeForm.quantity, recipeForm.unit, recipeForm.expiresAt,
      { frequency: recipeForm.frequency, durationDays: recipeForm.durationDays, boxSize: recipeForm.boxSize, notas: recipeForm.notas });
    setRecipeForm(RECEITA_VAZIA);
  };

  // Era um cálculo próprio, com `new Date(2026, 7, 27)` escrito à mão: uma
  // terceira ideia de «hoje», sete dias à frente do TODAY da app. Uma receita
  // a expirar passava por válida durante essa semana. Agora conta como tudo
  // o resto — ver daysUntil em format.js.
  const getRecipeExpiration = (expiresAt) => daysUntil(expiresAt) ?? 0;

  // A data de uma receita, para ler. Aceita as duas formas que este campo teve:
  // «02/09/2026», que é o que o formulário escreve, e «d2026-09-02», que é a
  // chave — o servidor escrevia-a até 07/09/2026 e há fichas gravadas assim.
  const dataDaReceita = (v) => (/^d\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? dmyDeChave(v) : v);

  // A data de uma nota, para ler. ⚠ Devolve `null` quando não há — e é o ponto:
  // quem monta a linha filtra os vazios, e um separador nunca fica pendurado.
  //
  // A nota escrita aqui guarda um ISO completo; a que desce do servidor traz o
  // `editada_em`, e a que nunca foi editada não traz nada. As três formas
  // passam por aqui.
  const dataDaNota = (v) => {
    const iso = String(v || '').slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(iso) ? dmyDeChave(`d${iso}`) : null;
  };

  // A peça comum (14/12/2026, `src/Documento.jsx`): Fotografar, Galeria ou
  // PDF — a mesma da fatura de um equipamento e do documento de um contrato,
  // para não haver dois modos de escolher um documento nesta app.
  const escolherFotoDoAnexo = async (fonte) => {
    setErroDoAnexo(null);
    const r = await escolherFicheiros(fonte);
    if (r.erro) { setErroDoAnexo(r.erro); return; }
    if (r.uris && r.uris[0]) setAnexoForm(f => ({ ...f, foto: r.uris[0] }));
  };

  // ⚠ Uma FUNÇÃO que devolve o cartão, e não um componente (30/11/2026).
  //
  // Era `const RecordCard = ({ record }) => …`, usado como `<RecordCard />`. Um
  // componente definido DENTRO da `Saude` é um tipo novo a cada render — e cada
  // letra escrita numa nota é um render. O React via «outro componente»,
  // desmontava o cartão e montava outro, e a caixa de texto perdia o foco a
  // cada tecla: «cada vez que pressiono uma letra o focus salta fora da caixa
  // de texto». Chamado como função, o cartão é só JSX dentro da `Saude`, e a
  // caixa fica a mesma. Não tem hooks próprios, que é o que o permite.
  // Guarda: `__tests__/um-campo-nao-vive-num-componente-interno.test.js`.
  const cartaoDaConsulta = (record) => {
    const expanded = expandedRecord === record.id;
    // ⚠ Uma ficha PARTILHADA comigo lê-se e não se escreve (30/11/2026): sem
    // «Alterar», sem notas novas, sem receitas, tomas, decisões, anexos,
    // arquivar ou apagar. O servidor recusaria todas — isto é não as oferecer.
    const soLeitura = st.fichaPartilhadaComigo(record.member, user);
    const notes = s.healthNotes[record.id] || [];
    const recipes = s.healthRecipes[record.id] || [];
    const decision = s.healthDecisions[record.id];
    const needsDec = !decision || decision.status !== 'resolvido';
    const anexos = st.docsDaConsulta(record.id);
    const arquivada = st.estaArquivada(record.id);

    const recipeWarnings = recipes.filter(r => {
      const days = getRecipeExpiration(r.expiresAt);
      return days >= 0 && days <= 30;
    });

    return (
      /* Linha plana, sem cartão — desenho C (09/09/2026). A cor do membro,
         que era a borda esquerda do cartão, é a faixa da linha.
         ⚠ `faixaCurta`, e não `faixa` (12/09/2026): aberta, a consulta cresce
         até 700 px e a faixa crescia com ela — uma régua azul pela página
         abaixo. A faixa mede a primeira linha e para aí (opção A de
         `design/faixa-da-consulta.dc.html`). */
      <Linha t={t} style={{ paddingVertical: S.md }}
        faixaCurta={corDoMembro(record.member, MEMBERS[record.member]?.cor) || t.titulo}>
        <View style={{ gap: S.md }}>
          {/* ⚠ O `Pressable` está DENTRO do cartão, e é o único sítio onde
              pode estar. O `Card` não aceita `onPress` — nem nunca aceitou —
              e ignorava-o em SILÊNCIO. Este cartão passava-lho, e o efeito era
              todo o interior ficar inalcançável: o cartão nunca expandia, a
              seta nunca mudava de sentido, e com ele ficavam por chegar os
              botões «Resolvida» e «Pendente», as notas, as receitas e a
              decisão de cada receita.
              O `setHealthDecision`, o `addHealthNote`, o `addRecipe` e o
              `setRecipeDecision` estavam todos escritos e nenhum tinha caminho
              — a mesma forma de defeito do `addHealthRecord`.
              Todos os outros ecrãs põem o `Pressable` dentro do `Card`; era a
              Saúde a única fora do idioma. Descoberto porque o dono da casa
              tocou em «Ação» e não aconteceu nada. */}
          <Pressable accessibilityRole="button"
            accessibilityLabel={`${record.specialty}, ${record.member}${needsDec ? ' · precisa de ação' : ''}`}
            accessibilityState={{ expanded }} aria-expanded={expanded}
            accessibilityHint={expanded ? 'Toque para fechar' : 'Toque para ver notas, receitas e decidir'}
            onPress={() => setExpandedRecord(expanded ? null : record.id)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 44 }}>
            <Icon name="heartPulse" size={20} color={corDoMembro(record.member, MEMBERS[record.member]?.cor) || t.titulo} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: FONT.body, fontSize: 15, fontWeight: '500', color: t.text1 }}>
                {record.specialty}
              </Text>
              <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>
                {record.member} · {dayLabel(record.day)}{record.time ? ` às ${record.time}` : ''}
              </Text>
            </View>
            {/* Uma etiqueta, não um botão — e é a linha inteira que abre.
                Fazer da pastilha um alvo próprio dava duas coisas tocáveis na
                mesma linha e obrigava a adivinhar onde tocar (erro #6 do
                CLAUDE.md). */}
            {needsDec && (
              <Pill label="Ação" bg={t.state.warnBg} fg={t.state.warnDeep} border={t.state.warn} />
            )}
            <Icon name={expanded ? 'caretUp' : 'caretDown'} size={20} color={t.text3} />
          </Pressable>

          {/* Conteúdo expandido */}
          {expanded && (
            <View style={{ gap: S.md, paddingTop: S.md, borderTopWidth: 1, borderTopColor: t.border }}>
              {soLeitura ? (
                <Tile t={t} kind="info">{`Ficha partilhada por ${record.member}. Pode lê-la; não a altera.`}</Tile>
              ) : null}
              {/* ── O dia e a hora (30/11/2026) ──────────────────────────────
                  «Não consigo alterar a data e hora. Deve dar para alterar e,
                  após a alteração, ser alterada no calendário também.» Uma
                  consulta no dia errado só se corrigia apagando-a, e com ela
                  iam as notas, as receitas e os anexos. O `alterarConsulta`
                  leva o servidor primeiro, e o evento da agenda (e da Google)
                  com ela. O controlo é o mesmo do «Marcar Consulta». */}
              {(() => {
                const aEditar = quando && quando.healthId === record.id;
                const legenda = `${dayLabel(record.day)}${record.time ? ` às ${record.time}` : ''}`;
                return (
                  <View style={{ gap: S.sm }}>
                    <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.slate }}>
                      Dia e hora
                    </Text>
                    {!aEditar ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
                        <Text style={{ flex: 1, fontFamily: FONT.body, fontSize: 14, color: t.text2 }}>{legenda}</Text>
                        {!soLeitura ? (
                          <BotaoCompacto t={t} tom="contorno" label="Alterar"
                            etiqueta="Alterar o dia e a hora da consulta"
                            onPress={() => setQuando({ healthId: record.id, date: dmyDeChave(record.day),
                              time: record.time || '', erro: null, aGuardar: false })} />
                        ) : null}
                      </View>
                    ) : (
                      <View style={{ gap: S.sm }}>
                        <CampoData t={t} valor={chaveDeDMY(quando.date)} avisoSePassou
                          onChange={(k) => setQuando(q => ({ ...q, date: dmyDeChave(k), erro: null }))}
                          hora={quando.time}
                          onHora={(v) => setQuando(q => ({ ...q, time: v, erro: null }))} />
                        <Text style={{ fontFamily: FONT.ui, fontSize: 12, lineHeight: 17, color: t.text3 }}>
                          O evento na agenda — e na Google Calendar, se estiver ligada — muda com a consulta.
                        </Text>
                        {quando.erro ? <Tile t={t} kind="warn">{quando.erro}</Tile> : null}
                        <View style={{ flexDirection: 'row', gap: S.sm }}>
                          <View style={{ flex: 1 }}>
                            <BotaoCompacto t={t} tom="contorno" label="Cancelar"
                              disabled={quando.aGuardar} onPress={() => setQuando(null)} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <BotaoCompacto t={t} tom="comum"
                              label={quando.aGuardar ? 'A guardar…' : 'Guardar'}
                              disabled={quando.aGuardar}
                              onPress={async () => {
                                setQuando(q => ({ ...q, aGuardar: true }));
                                const erro = await st.alterarConsulta(record.id,
                                  { day: chaveDeDMY(quando.date), time: quando.time });
                                if (erro) setQuando(q => ({ ...q, aGuardar: false, erro }));
                                else setQuando(null);
                              }} />
                          </View>
                        </View>
                      </View>
                    )}
                  </View>
                );
              })()}

              {/* O contacto da consulta (21/12/2026): um dos contactos da casa,
                  com «Ligar». Vive fora da ficha de saúde — é uma pessoa, não
                  um dado clínico — e fica neste aparelho, porque a saúde não
                  sobe (`healthContactos`, como o arquivar). Só para quem
                  escreve nesta ficha e vê os contactos: os adultos. */}
              {!soLeitura && st.contactosDaCasa ? (() => {
                const escolhido = st.contactoDaCasa((s.healthContactos || {})[record.id]);
                return (
                  // O rótulo é o do CampoDeEscolha; o «Ligar» ao nível da caixa.
                  <View>
                    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: S.sm }}>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <CampoDeEscolha t={t} rotulo="Contacto" titulo="Contacto" sub={`Quem ligar sobre ${record.specialty}`}
                          valor={escolhido ? escolhido.id : ''} porEscolher="Nenhum"
                          vazio="Ainda não há contactos. Escrevem-se em Gestão da Casa › Contactos."
                          opcoes={[{ valor: '', titulo: 'Nenhum' },
                            ...st.contactosDaCasa().map(c => ({ valor: c.id, titulo: c.nome, sub: [c.papel, c.telefone].filter(Boolean).join(' · ') }))]}
                          aoEscolher={(v) => st.contactoDaConsulta(record.id, v || null)} />
                      </View>
                      {escolhido ? <BotaoLigar t={t} contacto={escolhido} comTexto /> : null}
                    </View>
                  </View>
                );
              })() : null}

              {/* Receitas com aviso de expiração */}
              {recipes.length > 0 && (
                <View style={{ gap: S.sm }}>
                  <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.slate }}>
                    Receitas ({recipes.length})
                  </Text>
                  {recipes.map(recipe => {
                    const daysLeft = getRecipeExpiration(recipe.expiresAt);
                    const isWarning = daysLeft >= 0 && daysLeft <= 30;
                    const isExpired = daysLeft < 0;

                    return (
                      <View key={recipe.id} style={{ gap: S.sm, padding: S.md, backgroundColor: t.subtle, borderRadius: raioDaPeca(t) }}>
                        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: S.md }}>
                          <View style={{ flex: 1, gap: 4 }}>
                            <Text style={{ fontFamily: FONT.body, fontSize: 14, color: t.text2 }}>
                              {recipe.name}
                            </Text>
                            {/* ⚠ Ternário, e não `&&`. A receita do servidor
                                chega com `dosage: ''` quando não tem dose
                                (`puxarSaude`), e `'' && Elemento` é `''` — uma
                                string vazia como filho deste View. O React
                                não a desenha; o react-native-web avisava, uma
                                vez por receita e por render. Guarda:
                                `__tests__/nenhum-texto-solto-num-view.test.js`. */}
                            {recipe.dosage ? (
                              <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>
                                Dose: {recipe.dosage} · {recipe.quantity} {recipe.unit}
                              </Text>
                            ) : null}
                            {/* As notas da receita (15/09/2026), quando há. */}
                            {recipe.notas ? (
                              <Text style={{ fontFamily: FONT.ui, fontSize: 12, lineHeight: 17, color: t.text3 }}>
                                {recipe.notas}
                              </Text>
                            ) : null}
                            <Text style={{
                              fontFamily: FONT.ui, fontSize: 11, color: isExpired ? t.state.errTexto : isWarning ? t.state.warnTexto : t.text3,
                              fontWeight: isWarning || isExpired ? '600' : '400',
                            }}>
                              {/* ⚠ Pelo `dataDaReceita`, e não cru. O campo
                                  já chegou aqui nas duas formas — «02/09/2026»
                                  do formulário e «d2026-09-02» do servidor — e
                                  imprimir o valor tal como está pôs a chave no
                                  ecrã. O servidor passou a escrever a forma da
                                  loja; isto é a rede de segurança para o que já
                                  está gravado com a outra. */}
                              {isExpired
                                ? `Expirou em ${dataDaReceita(recipe.expiresAt)}`
                                : isWarning
                                ? `Expira em ${dataDaReceita(recipe.expiresAt)} (${daysLeft} dias)`
                                : `Expira em ${dataDaReceita(recipe.expiresAt)}`}
                            </Text>
                          </View>
                          {/* ⚠ Um botão que VIRA ESTADO, e desenhado como
                              tal: verde, com a marca, igual à pastilha que vai
                              ficar no lugar dele três linhas abaixo. A pessoa
                              vê o resultado antes de tocar.

                              Levava o ACENTO cheio — a cor que a app reserva
                              para «isto não se desfaz» — e marcar uma receita
                              como guardada não é nada disso. Desenho E de
                              `design/botoes-da-saude.dc.html`. */}
                          {!soLeitura && !recipe.decision && (
                            <PastilhaTocavel t={t} label="Guardada"
                              fg={t.state.okDeep} bg={t.state.okBg} border={t.state.okBorder}
                              onPress={() => setRecipeDecision(record.id, recipe.id, 'guardada')} />
                          )}
                          {/* A mesma razão da dose: `decision: ''` vem do
                              servidor para a receita por decidir. */}
                          {recipe.decision ? (
                            <Pill label={recipe.decision} bg={t.state.okBg} fg={t.state.okTexto} border={t.state.ok} />
                          ) : null}
                        </View>
                        {/* ── As tomas (12/09/2026) ─────────────────────────
                            O plano numa linha, o aviso da caixa quando ela não
                            chega ao fim, e o botão que abre a folha das tomas
                            — marcar, pôr na Agenda, definir o plano. Um botão à
                            parte, e não a linha da receita: a receita já tem a
                            pastilha «Guardada» como alvo (erro #6). */}
                        {(() => {
                          const p = planoDaReceita(recipe, record.day);
                          const hoje = tomasDoDia(st.tomasDaReceita(record.id, recipe.id), TODAY_KEY);
                          return (
                            <View style={{ gap: S.sm }}>
                              {p ? (
                                <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.text3 }}>{p.descricao}</Text>
                              ) : null}
                              {p && p.aviso ? (
                                <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, fontWeight: '600', color: t.state.warnTexto }}>{p.aviso}</Text>
                              ) : null}
                              {!soLeitura ? (
                                <BotaoCompacto t={t} tom="contorno"
                                  label={p ? `Tomas · ${hoje.length} de ${p.frequencia} hoje` : 'Tomas'}
                                  etiqueta={`Tomas de ${recipe.name}`}
                                  onPress={() => setTomasDe({ healthId: record.id, recipeId: recipe.id })} />
                              ) : null}
                            </View>
                          );
                        })()}
                      </View>
                    );
                  })}

                  {/* Botão para adicionar receita */}
                  {!soLeitura ? (
                  <Pressable accessibilityRole="button"
                    onPress={() => setExpandedNote(expandedNote === `rx-${record.id}` ? null : `rx-${record.id}`)}
                    accessibilityLabel="Adicionar receita"
                    // ⚠ Media 24 px de altura — o único alvo abaixo dos 44 na
                    // consulta aberta (casa simulada, 13/09/2026).
                    style={{ minHeight: 44, paddingHorizontal: S.md, gap: S.sm, flexDirection: 'row', alignItems: 'center' }}
                  >
                    <Icon name="plus" size={16} color={t.titulo} />
                    <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.actFg }}>
                      Adicionar receita
                    </Text>
                  </Pressable>
                  ) : null}

                  {expandedNote === `rx-${record.id}` && (
                    <View style={{ gap: S.md, padding: S.md, backgroundColor: t.card, borderRadius: raioDaPeca(t) }}>
                      <TextInput accessibilityLabel="Nome da receita"
                        value={recipeForm.name}
                        onChangeText={(v) => setRecipeForm(f => ({ ...f, name: v }))}
                        placeholder="Nome da receita"
                        placeholderTextColor={t.text3}
                        style={{
                          minHeight: 44, paddingHorizontal: S.md, fontFamily: FONT.body,
                          fontSize: 14, color: t.text2, borderRadius: raioDoCampo(t), borderWidth: 1,
                          borderColor: t.border, backgroundColor: t.surface,
                        }}
                      />
                      <View style={{ flexDirection: 'row', gap: S.sm }}>
                        <TextInput accessibilityLabel="Dose"
                          value={recipeForm.dosage}
                          onChangeText={(v) => setRecipeForm(f => ({ ...f, dosage: v }))}
                          placeholder="Dose"
                          placeholderTextColor={t.text3}
                          style={{
                            flex: 1, flexBasis: 0, minWidth: 0, minHeight: 44, paddingHorizontal: S.md, fontFamily: FONT.body,
                            fontSize: 14, color: t.text2, borderRadius: raioDoCampo(t), borderWidth: 1,
                            borderColor: t.border, backgroundColor: t.surface,
                          }}
                        />
                        <TextInput accessibilityLabel="Quantidade"
                          value={recipeForm.quantity}
                          onChangeText={(v) => setRecipeForm(f => ({ ...f, quantity: v }))}
                          placeholder="Qtd"
                          placeholderTextColor={t.text3}
                          style={{
                            flex: 0.5, flexBasis: 0, minWidth: 0, minHeight: 44, paddingHorizontal: S.md, fontFamily: FONT.body,
                            fontSize: 14, color: t.text2, borderRadius: raioDoCampo(t), borderWidth: 1,
                            borderColor: t.border, backgroundColor: t.surface,
                          }}
                        />
                        {/* ⚠ `flexBasis: 0, minWidth: 0`: na web um campo tem
                            largura própria e a unidade cortava «frasco». */}
                        <TextInput accessibilityLabel="Unidade"
                          value={recipeForm.unit}
                          onChangeText={(v) => setRecipeForm(f => ({ ...f, unit: v }))}
                          placeholder="Unid"
                          placeholderTextColor={t.text3}
                          style={{
                            flex: 0.9, flexBasis: 0, minWidth: 0, minHeight: 44, paddingHorizontal: S.md, fontFamily: FONT.body,
                            fontSize: 14, color: t.text2, borderRadius: raioDoCampo(t), borderWidth: 1,
                            borderColor: t.border, backgroundColor: t.surface,
                          }}
                        />
                      </View>
                      <CampoData t={t} valor={chaveDeDMY(recipeForm.expiresAt)}
                        placeholder="Validade (dd/mm/aaaa)"
                        onChange={(k) => setRecipeForm(f => ({ ...f, expiresAt: dmyDeChave(k) }))} />
                      {/* As notas da receita (15/09/2026): opcionais, e as
                          mesmas que a folha das tomas deixa alterar. */}
                      <TextInput accessibilityLabel="Notas da receita"
                        value={recipeForm.notas}
                        onChangeText={(v) => setRecipeForm(f => ({ ...f, notas: v }))}
                        placeholder="Notas (ex: tomar depois do jantar)"
                        placeholderTextColor={t.text3}
                        maxLength={500}
                        style={{
                          minHeight: 44, paddingHorizontal: S.md, fontFamily: FONT.body,
                          fontSize: 14, color: t.text2, borderRadius: raioDoCampo(t), borderWidth: 1,
                          borderColor: t.border, backgroundColor: t.surface,
                        }}
                      />
                      {/* O plano de tomas, opcional: por dia · dias · caixa,
                          três `NumField compacto` lado a lado — a mesma linha
                          da folha das tomas (15/09/2026). Vazio é vazio: o
                          plano é opcional, e um «0» não é «sem plano». */}
                      <View style={{ gap: S.xs }}>
                        <Label t={t}>Plano de tomas</Label>
                        <View style={{ flexDirection: 'row', gap: S.sm }}>
                          {[['frequency', 'Por dia', 'Tomas por dia'], ['durationDays', 'Dias', 'Duração em dias'], ['boxSize', 'Caixa', 'Unidades na caixa']].map(([campo, curto, rotulo]) => (
                            <View key={campo} style={{ flex: 1, minWidth: 0, gap: 4 }}>
                              <Text style={{ fontFamily: FONT.ui, fontSize: 11, color: t.text3, textAlign: 'center' }}>{curto}</Text>
                              <NumField t={t} compacto vazio suffix={false} step={1} min={0} max={999} rotulo={rotulo} placeholder="—"
                                value={recipeForm[campo] === '' || recipeForm[campo] == null ? null : Number(recipeForm[campo])}
                                onChange={(v) => setRecipeForm(f => ({ ...f, [campo]: v == null ? '' : String(v) }))} />
                            </View>
                          ))}
                        </View>
                      </View>
                      {/* Confirmar um campo: peso COMUM. Guardar uma receita
                          acrescenta uma linha à ficha — não é dinheiro entre
                          pessoas, não apaga, não fecha um período. */}
                      <BotaoCompacto t={t} tom="comum" label="Guardar receita"
                        disabled={!recipeForm.name.trim() || !recipeForm.expiresAt.trim()}
                        onPress={() => handleAddRecipe(record.id)} />
                    </View>
                  )}
                </View>
              )}

              {/* Notas do episódio */}
              <View style={{ gap: S.sm }}>
                <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.slate }}>
                  Notas do episódio ({notes.length})
                </Text>
                {notes.length === 0 && (
                  <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>
                    Sem notas ainda.
                  </Text>
                )}
                {/* ⚠ A regra estava INVISÍVEL. Só quem escreveu uma nota a pode
                    alterar ou apagar — o lápis e o caixote só aparecem nas
                    próprias —, e quem olhava para a nota de outra pessoa via
                    apenas nada: sem ícone, sem explicação, sem forma de saber
                    se era assim de propósito ou se estava partido.

                    Foi lido como um defeito, e por boa razão. Uma linha, uma
                    vez, e só quando há de facto notas de outra pessoa — repetir
                    em cada nota seria ruído. */}
                {notes.some(n => n.author !== user) ? (
                  <Text style={{ fontFamily: FONT.ui, fontSize: 11, lineHeight: 16, color: t.text3 }}>
                    Cada nota só se altera ou apaga por quem a escreveu.
                  </Text>
                ) : null}
                {notes.map(note => {
                  const aEditar = notaEmEdicao
                    && notaEmEdicao.healthId === record.id
                    && notaEmEdicao.notaId === note.id;
                  // ⚠ Só quem escreveu. Uma nota é o relato de uma pessoa
                  // sobre o que ouviu na consulta; o outro adulto reescrevê-la
                  // em silêncio é pior do que não a poder corrigir. A loja
                  // recusa de qualquer modo — isto é só não oferecer o alvo.
                  const minha = note.author === user;
                  return (
                    <View key={note.id} style={{ gap: 4, padding: S.md,
                      backgroundColor: t.subtle, borderRadius: raioDaPeca(t),
                      borderWidth: aEditar ? 1 : 0, borderColor: t.accent }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
                        {/* ⚠ Três defeitos numa linha só, e todos visíveis:
                            «Rita · », com o separador pendurado.

                            1. O NOME sozinho. Num cartão que já diz «Mia» no
                               topo, um «Rita» três linhas abaixo lê-se como se
                               a nota fosse SOBRE a Rita. Foi lido assim.
                               Agora diz «Nota de Rita».
                            2. A DATA vazia. As notas do servidor não trazem
                               data — a coleção `notas_saude` só tem
                               `editada_em`, e uma nota nunca editada fica sem
                               nenhuma. O «·» ficava a prometer o que não vinha.
                            3. `date.split('T')[0]` dava «2026-09-07», que é a
                               forma da máquina. A app escreve dd/mm/aaaa.

                            A linha monta-se juntando só os pedaços que EXISTEM.
                            Assim nunca pode sobrar um separador — é a mesma
                            correcção do «Quarta, 09/09 ·  · Pingo Doce». */}
                        <Text style={{ flex: 1, fontFamily: FONT.ui, fontSize: 11, color: t.text3, fontWeight: '600' }}>
                          {[
                            `Nota de ${note.author}`,
                            dataDaNota(note.date),
                            note.editadaEm ? 'alterada' : null,
                          ].filter(Boolean).join(' · ')}
                        </Text>
                        {minha && !aEditar ? (
                          <>
                            <Tap label={`Alterar a nota de ${note.author}`}
                              onPress={() => comecarAEditar(record.id, note)}>
                              <Icon name="edit" size={16} color={t.text3} />
                            </Tap>
                            <Tap label={`Apagar a nota de ${note.author}`}
                              onPress={() => setNotaAApagar({ healthId: record.id, notaId: note.id, autor: note.author })}>
                              <Icon name="trash" size={16} color={t.state.err} />
                            </Tap>
                          </>
                        ) : null}
                      </View>

                      {aEditar ? (
                        // Altera-se no lugar, sem folha nem diálogo: o texto
                        // fica onde estava e o resto da consulta continua à
                        // vista.
                        <View style={{ gap: S.md }}>
                          <TextInput
                            value={textoEmEdicao}
                            onChangeText={(v) => { setTextoEmEdicao(v); setErroDaNota(null); }}
                            accessibilityLabel="Texto da nota"
                            placeholder="Escrever nota…"
                            placeholderTextColor={t.text3}
                            multiline
                            style={{ minHeight: 80, paddingHorizontal: S.md, paddingVertical: S.md,
                              fontFamily: FONT.body, fontSize: 13, color: t.text2,
                              borderRadius: raioDoCampo(t), borderWidth: 1, borderColor: t.border,
                              backgroundColor: t.card, textAlignVertical: 'top' }}
                          />
                          <View style={{ flexDirection: 'row', gap: S.sm }}>
                            <BotaoCompacto t={t} tom="comum" label="Guardar"
                              etiqueta="Guardar a alteração"
                              disabled={!textoEmEdicao.trim()} onPress={guardarAEdicao} />
                            <Pressable accessibilityRole="button" accessibilityLabel="Cancelar a alteração"
                              onPress={pararDeEditar}
                              style={{ minHeight: 44, minWidth: 44, paddingHorizontal: S.md, borderRadius: raioDoToque(t),
                                borderWidth: 1, borderColor: t.border, alignItems: 'center', justifyContent: 'center' }}>
                              <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.text2 }}>
                                Cancelar
                              </Text>
                            </Pressable>
                          </View>
                        </View>
                      ) : (
                        <Text style={{ fontFamily: FONT.body, fontSize: 13, color: t.text2, lineHeight: 18 }}>
                          {note.text}
                        </Text>
                      )}
                    </View>
                  );
                })}

                {/* ── O campo, sempre presente ────────────────────────────────
                    ⚠ Estava atrás de um «Adicionar nota» que o revelava. Uma
                    nota escreve-se na sala de espera e corrige-se depois — dois
                    toques para começar a escrever é um a mais. É também o que o
                    protótipo faz: campo e `+` numa linha, sempre à vista. */}
                {!soLeitura ? (
                <View style={{ flexDirection: 'row', gap: S.sm, alignItems: 'flex-start' }}>
                  <TextInput
                    value={rascunhoDe(record.id)}
                    onChangeText={(v) => { setNewNoteForm(f => ({ ...f, [record.id]: v })); setErroDaNota(null); }}
                    accessibilityLabel="Acrescentar uma nota"
                    placeholder="Acrescentar uma nota…"
                    placeholderTextColor={t.text3}
                    multiline
                    style={{ flex: 1, minWidth: 0, minHeight: 44, paddingHorizontal: S.md, paddingVertical: S.md,
                      fontFamily: FONT.body, fontSize: 13, color: t.text2,
                      borderRadius: raioDoCampo(t), borderWidth: 1, borderColor: t.border,
                      backgroundColor: t.card, textAlignVertical: 'top' }}
                  />
                  {/* ⚠ Este é só o «+», sem palavra, e por isso não passa pelo
                      `BotaoCompacto`: um botão de ícone tem de declarar as duas
                      medidas de 44 (INVARIANTE #5) e o `BotaoCompacto` só
                      declara a altura — a largura dele vem do rótulo.

                      O peso é o mesmo: COMUM. Acrescentar uma nota a uma
                      consulta não é dinheiro, não apaga, não fecha nada. */}
                  <Pressable accessibilityRole="button" accessibilityLabel="Guardar nota"
                    onPress={() => handleAddNote(record.id)}
                    disabled={!rascunhoDe(record.id).trim()}
                    style={{ minHeight: 44, minWidth: 44, borderRadius: raioDoToque(t),
                      backgroundColor: t.text1, alignItems: 'center', justifyContent: 'center',
                      opacity: !rascunhoDe(record.id).trim() ? 0.5 : 1 }}>
                    <Icon name="plus" size={19} color={t.page} />
                  </Pressable>
                </View>
                ) : null}

                {erroDaNota ? (
                  <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.state.errTexto }}>
                    {erroDaNota}
                  </Text>
                ) : null}
              </View>

              {/* Decisão/Ação necessária */}
              {needsDec && (
                <View style={{ gap: S.md, padding: S.md, backgroundColor: t.card, borderRadius: raioDaPeca(t), borderLeftWidth: 3, borderLeftColor: t.state.warn }}>
                  <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.state.warnTexto }}>
                    Precisa de ação
                  </Text>
                  {/* ⚠ Duas faces da MESMA pergunta, e por isso um
                      segmentado e não dois botões soltos: o que está escolhido
                      fica aceso, e a resposta actual lê-se sem se procurar.

                      «Resolvida» levava o acento cheio. Aqui o aceso é o
                      `chrome` do `Segmented` — a cor do cabeçalho do esquema,
                      que já é como a app marca uma escolha em todo o lado —, e
                      o acento fica livre para querer dizer o que quer dizer.

                      Escolher «Resolvida» faz esta caixa desaparecer, porque o
                      `needsDec` deixa de ser verdadeiro. Por isso o valor aceso
                      é só «pendente» ou nenhum. */}
                  {!soLeitura ? (
                  <Segmented t={t} small
                    value={decision && decision.status === 'pendente' ? 'pendente' : null}
                    options={[
                      { value: 'resolvido', label: 'Resolvida' },
                      { value: 'pendente', label: 'Pendente' },
                    ]}
                    onChange={(v) => (v === 'resolvido'
                      ? setHealthDecision(record.id, 'acompanhamento', 'resolvido', 'Consulta marcada')
                      : setHealthDecision(record.id, 'seguimento', 'pendente', 'A aguardar resultado'))} />
                  ) : null}
                </View>
              )}

              {/* ── Os anexos desta consulta ──────────────────────────────
                  No protótipo isto vive numa folha «Gerir consulta» que abre
                  da consulta. Aqui vive DENTRO do cartão expandido, onde as
                  notas já estavam.

                  ⚠ É uma divergência de estrutura, não de conteúdo, e é
                  deliberada: uma folha por consulta obrigava a um segundo alvo
                  na linha, e a linha já é o alvo que abre o cartão (erro #6 do
                  CLAUDE.md, «uma linha, um destino»). O conteúdo é o do
                  protótipo — anexos, anexar, arquivar. */}
              <View style={{ gap: S.sm, paddingTop: S.md, borderTopWidth: 1, borderTopColor: t.divider }}>
                <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.slate }}>
                  Anexos desta consulta ({anexos.length})
                </Text>
                {anexos.length === 0 ? (
                  <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.text3 }}>
                    Sem anexos. Junte o exame, a receita ou o relatório.
                  </Text>
                ) : anexos.map(d => {
                  // O texto lido (14/12/2026): a pastilha diz o estado dele.
                  const leitura = leituraDe(d.textos, d.porSubir ? null : nomeNoServidor(d.foto));
                  const linha = (
                    <>
                    <Icon name={d.kind === 'Receita' ? 'fileText' : 'fileDone'} size={18} color={t.text3} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: FONT.body, fontSize: 14, color: t.text2 }}>{d.title}</Text>
                      <Text style={{ fontFamily: FONT.ui, fontSize: 11, color: t.text3 }}>
                        {d.kind}{d.foto ? (ehPDF(d.foto) ? ' · PDF' : ' · fotografia') : ''}
                        {d.expires ? ` · válida até ${dayLabel(d.expires).replace('Hoje · ', '')}` : ''}
                      </Text>
                    </View>
                    {leitura.estado === 'a-ler' ? (
                      <Pill label="a ler o texto" bg={t.state.warnBg} fg={t.state.warnDeep} border={t.state.warn} />
                    ) : leitura.estado === 'lido' ? (
                      <Pill label="texto lido" bg={t.state.okBg} fg={t.state.okTexto} border={t.state.okBorder} />
                    ) : null}
                    {/* ⚠ A app diz onde a fotografia está, e não finge. O anexo
                        não pode ir pela fila de escritas, portanto o
                        carregamento é direto e pode falhar — e falha quando não
                        há rede ou quando a consulta ainda não chegou ao
                        servidor, porque um anexo é uma relação para ela.
                        Sem esta pastilha, uma fotografia que ficou só no
                        telemóvel parecia estar guardada em casa. */}
                    {d.foto && d.porSubir ? (
                      <Pill label="só aqui" bg={t.state.warnBg} fg={t.state.warnDeep} border={t.state.warn} />
                    ) : null}
                    </>
                  );
                  const estilo = { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 44,
                    paddingHorizontal: S.md, paddingVertical: S.sm };
                  // ⚠ Só se toca num anexo que tem documento — um título sem
                  // ficheiro não tem nada para abrir. Uma linha, um destino.
                  const corpo = d.foto ? (
                    <Pressable onPress={() => setAnexoAberto(d.id)} accessibilityRole="button"
                      accessibilityLabel={`Abrir — ${d.title}`}
                      style={({ pressed }) => ({ ...estilo, opacity: pressed ? 0.8 : 1 })}>
                      {linha}
                    </Pressable>
                  ) : (
                    <View style={estilo}>{linha}</View>
                  );
                  // Alterar e apagar (14/12/2026), como nas notas: o lápis e o
                  // caixote são IRMÃOS da linha que abre, nunca dentro dela
                  // (erro #6). Quem só lê a ficha não os tem.
                  return (
                    <View key={d.id} style={{ flexDirection: 'row', alignItems: 'center',
                      backgroundColor: t.subtle, borderRadius: raioDaPeca(t) }}>
                      {corpo}
                      {!soLeitura ? (
                        <>
                          <Tap label={`Alterar o anexo ${d.title}`} onPress={() => {
                            setAnexoEmEdicao(d.id); setAnexoDe(record.id); setErroDoAnexo(null);
                            setAnexoForm({ kind: d.kind || 'Exame', title: d.title || '', expires: d.expires || '',
                              foto: d.foto || null, fotoOriginal: d.foto || null, lerTexto: lerTextoPorOmissao() });
                          }}>
                            <Icon name="edit" size={16} color={t.text3} />
                          </Tap>
                          <Tap label={`Apagar o anexo ${d.title}`} onPress={() => setAnexoAApagar(d)}>
                            <Icon name="trash" size={16} color={t.state.err} />
                          </Tap>
                        </>
                      ) : null}
                    </View>
                  );
                })}

                {!soLeitura ? (
                  <AddButton t={t} label="anexar exame ou receita"
                    onPress={() => { setAnexoDe(record.id); setAnexoEmEdicao(null); setErroDoAnexo(null);
                      setAnexoForm({ kind: 'Exame', title: '', expires: '', foto: null, lerTexto: lerTextoPorOmissao() }); }} />
                ) : null}

                {!soLeitura ? (<>
                {/* ── Arquivar ──────────────────────────────────────────
                    Arquivar NÃO apaga, e a frase do protótipo diz-o. É por
                    isso que é um sinalizador e não uma remoção: o `healthGone`
                    é que apaga, e é outra coisa. */}
                <Pressable accessibilityRole="button"
                  accessibilityLabel={`${arquivada ? 'Desarquivar' : 'Arquivar'} a consulta de ${record.specialty}`}
                  onPress={() => arquivarConsulta(record.id, !arquivada)}
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center',
                    justifyContent: 'center', gap: S.md, minHeight: 44, borderRadius: raioDoToque(t),
                    borderWidth: 1, borderColor: t.border,
                    backgroundColor: pressed ? t.subtle : 'transparent' })}>
                  <Icon name="fileDone" size={18} color={t.text3} />
                  <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.text2 }}>
                    {arquivada ? 'Desarquivar Consulta' : 'Arquivar Consulta'}
                  </Text>
                </Pressable>
                <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 17, color: t.text3 }}>
                  Arquivar não apaga nada — os anexos ficam ligados e a consulta volta com um toque.
                </Text>

                {/* ── Apagar ────────────────────────────────────────────
                    ⚠ Isto não existia, e o `healthGone` que a apaga era lido
                    a cada leitura de fichas sem ninguém lhe escrever. Uma
                    consulta marcada por engano — no membro errado, no dia
                    errado, a dobrar — ficava para sempre.

                    Fica DEPOIS do arquivar e com a cor de erro, porque
                    arquivar é o que se quer quase sempre e apagar é o que não
                    se desfaz. E o texto por baixo não promete o contrário. */}
                <Pressable accessibilityRole="button"
                  accessibilityLabel={`Apagar a consulta de ${record.specialty}`}
                  onPress={() => { setNaoApagou(null); setAApagar(record); }}
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center',
                    justifyContent: 'center', gap: S.md, minHeight: 44, borderRadius: raioDoToque(t),
                    backgroundColor: pressed ? t.state.errBg : 'transparent' })}>
                  <Icon name="trash" size={18} color={t.state.errTexto} />
                  <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600',
                    color: t.state.errTexto }}>
                    Apagar Consulta
                  </Text>
                </Pressable>
                </>) : null}
              </View>
            </View>
          )}
        </View>
      </Linha>
    );
  };

  // Uma ficha por membro, como manda o desenho. Quem a pode abrir vem do
  // store; a lista só mostra as que o utilizador pode ver.
  // ⚠ Em dois grupos desde 30/11/2026: as minhas e as das crianças, e as que
  // outro adulto PARTILHOU comigo — que se leem e não se alteram.
  const todasAsFichas = Object.keys(MEMBERS).filter(m => st.canSeeHealth(m, user));
  const fichas = todasAsFichas.filter(m => !st.fichaPartilhadaComigo(m, user));
  const partilhadas = todasAsFichas.filter(m => st.fichaPartilhadaComigo(m, user));
  const minhaPartilhadaCom = Object.keys((MEMBERS[user] && MEMBERS[user].saudeCom) || {});

  // Nenhuma das fichas visíveis tem NADA lá dentro.
  //
  // Numa casa nova a secção mostrava uma linha por membro a dizer «0 consultas
  // · 0 documentos» — uma lista de nadas, com avatares e setas, a ocupar o
  // ecrã para dizer o que uma linha diz. Havendo uma consulta que seja, a
  // lista volta inteira: é a lista que espera por ter o que mostrar.
  const semNada = fichas.length > 0 && fichas.every(m =>
    st.healthOf(m, user).length === 0 && st.docsOf(m, user).length === 0);

  // ── Duas folhas IRMÃS, nunca uma dentro da outra ───────────────────────────
  //
  // ⚠ A `Sheet` é um `Modal`. Encaixar outro por cima põe o rodapé em risco, e
  // o INVARIANTE #1 já quebrou três vezes neste projeto. Por isso «Gerir» TROCA
  // a folha em vez de empilhar — é também o que o protótipo faz, onde `sheet` é
  // um valor só. Fechar as especialidades volta a marcar, com o rascunho como
  // ficou, porque ele vive uma camada acima das duas.
  const folha = sheet === 'consulta'
    ? <MarcarConsulta t={t} user={user} form={consulta} setForm={setConsulta}
        marcaveis={marcaveis}
        onGerirEspecialidades={() => setSheet('especialidades')}
        onClose={() => setSheet(null)} />
    : sheet === 'especialidades'
    ? <GerirEspecialidades t={t} user={user} form={consulta} setForm={setConsulta}
        onClose={() => setSheet('consulta')} />
    : null;

  return (
    <>
      <View style={{ gap: S.md }}>
        <Tile t={t} kind="err" icon="lock">
          {minhaPartilhadaCom.length
            ? `A sua ficha só é vista por si e por ${minhaPartilhadaCom.join(' e ')}, com quem a partilhou. `
            : 'A sua ficha é privada — só a partilha quem quiser, na própria ficha. '}
          As fichas das crianças são visíveis aos adultos e invisíveis às próprias.
        </Tile>

        <View>
          <SectionTitle t={t}>Fichas</SectionTitle>
          {fichas.length === 0 ? (
            <Empty t={t} icon="heartPulse" title="Não há fichas que possa ver."
              hint="A sua ficha é privada; as das crianças são visíveis aos adultos." />
          ) : null}
          {semNada ? (
            <Empty t={t} icon="heartPulse" title="Ainda não há nada nas fichas desta casa."
              hint="Use Marcar Consulta para a primeira. A sua ficha é privada; as das crianças são visíveis aos adultos." />
          ) : null}
          <View>
            {/* Linhas planas, sem cartão — desenho C (09/09/2026). */}
            {(semNada ? [] : fichas).map((m, k) => {
              const n = st.healthOf(m, user).length;
              const d = st.docsOf(m, user).length;
              const prox = st.nextHealth(m, user);
              return (
                <Linha key={m} t={t} faixa={corDoMembro(m, MEMBERS[m]?.cor)} last={k === fichas.length - 1}>
                  <Pressable onPress={() => onAbrirFicha(m)} accessibilityRole="button"
                    accessibilityLabel={m === user ? 'A minha ficha' : `Saúde ${DE(m)} ${m}`}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 52 }}>
                    <Avatar {...avatarDe(m, MEMBERS[m], t.text3)} size={40} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text1 }}>
                        {m === user ? 'A minha ficha' : m}
                      </Text>
                      <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.text3 }}>
                        {m === user ? 'Privada' : 'Visível aos adultos'}
                        {' · '}
                        {plural(n, 'consulta', 'consultas')} · {plural(d, 'documento', 'documentos')}
                      </Text>
                      {prox ? (
                        <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.state.infoTexto }}>
                          A seguir: {prox.specialty} · {dayLabel(prox.day).replace('Hoje · ', 'Hoje, ')}
                        </Text>
                      ) : null}
                    </View>
                    <Icon name="caretRight" size={18} color={t.text3} />
                  </Pressable>
                </Linha>
              );
            })}
          </View>

          {/* ── Partilhadas comigo (30/11/2026) ─────────────────────────────
              A ficha que outro adulto da casa partilhou, com «Só leitura» na
              linha — opção A de `design/partilhar-a-ficha.dc.html`. */}
          {partilhadas.length ? (
            <View style={{ marginTop: S.lg }}>
              <SectionTitle t={t}>Partilhadas Comigo</SectionTitle>
              {partilhadas.map((m, k) => {
                const n = st.healthOf(m, user).length;
                const d = st.docsOf(m, user).length;
                return (
                  <Linha key={m} t={t} faixa={corDoMembro(m, MEMBERS[m]?.cor)} last={k === partilhadas.length - 1}>
                    <Pressable onPress={() => onAbrirFicha(m)} accessibilityRole="button"
                      accessibilityLabel={`Ficha de ${m}, partilhada consigo, só leitura`}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 52 }}>
                      <Avatar {...avatarDe(m, MEMBERS[m], t.text3)} size={40} />
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text1 }}>{m}</Text>
                        <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.text3 }}>
                          {plural(n, 'consulta', 'consultas')} · {plural(d, 'documento', 'documentos')}
                        </Text>
                      </View>
                      <Pill label="Só leitura" bg={t.tileInfo} fg={t.state.infoTexto} border={t.state.info} />
                      <Icon name="caretRight" size={18} color={t.text3} />
                    </Pressable>
                  </Linha>
                );
              })}
            </View>
          ) : null}
        </View>

        {/* Botão Marcar Consulta */}
        <AddButton t={t} label="marcar consulta" onPress={() => abrirMarcacao(null)} />

        {/* O filtro por membro.
            ⚠ 13/09/2026, o dono da casa: «a pesquisa por especialidade é muito
            grande e os filtros devem ser como o segundo print». As pastilhas
            com o nome saíram (com cinco membros tinham 39 px): o filtro é o
            mesmo componente das Tarefas — «Todos» e uma bola por membro, com o
            nome por baixo (`FiltroDeMembros`). A caixa de pesquisa saiu de vez
            (opção E de design/pesquisa-da-saude.dc.html). */}
        {showArchive && (
          <FiltroDeMembros t={t} membros={membrosDaCasa} escolhido={memberFilter || 'Todos'}
            onEscolher={(v) => setMemberFilter(v === 'Todos' ? null : v)}
            MEMBERS={MEMBERS} rotuloDe={(n) => `Mostrar só a saúde ${deNome(n)} ${n}`} />
        )}

        {/* Registos acrescentados aqui. As consultas vivem nas fichas acima —
            mostrar «sem registos» por baixo de fichas que contam consultas
            era o ecrã a contradizer-se. */}
        {/* ⚠ E as ARQUIVADAS também abrem este bloco (09/12/2026). Só as
            activas o abriam, e as «Arquivadas» vivem cá dentro: com a única
            consulta de uma pessoa no arquivo — a regra das 24 h põe-na lá
            sozinha —, o bloco não se desenhava e a consulta sumia do ecrã.
            «A minha consulta não estava.» */}
        {filtered.length === 0 && arquivadas.length === 0 ? null : (
          <View style={{ gap: S.md }}>
            {/* ⚠ O número do título é o da LISTA MOSTRADA: com o filtro no Léo
                dizia «(7)» por cima de duas linhas (casa simulada, 13/09/2026).
                Um total é a soma do que o ecrã mostra, nunca uma contagem ao lado. */}
            {(() => {
              const aDecidir = filtered.filter(h => needsDecision.includes(h));
              return aDecidir.length > 0 ? (
                <View>
                  {/* O nome de quem se filtra vem para o título, como nas Tarefas
                      (opção A de design/nome-no-filtro.dc.html). */}
                  <SectionTitle t={t}>{memberFilter ? `Precisa de ação · ${memberFilter} (${aDecidir.length})` : `Precisa de ação (${aDecidir.length})`}</SectionTitle>
                  <View>
                    {aDecidir.map(record => (
                      <React.Fragment key={record.id}>{cartaoDaConsulta(record)}</React.Fragment>
                    ))}
                  </View>
                </View>
              ) : null;
            })()}

            {filtered.filter(h => !needsDecision.includes(h)).length > 0 && (
              <View>
                <SectionTitle t={t}>Arquivo Clínico</SectionTitle>
                <View>
                  {filtered.filter(h => !needsDecision.includes(h)).map(record => (
                    <React.Fragment key={record.id}>{cartaoDaConsulta(record)}</React.Fragment>
                  ))}
                </View>
              </View>
            )}

            {/* ── As arquivadas ────────────────────────────────────────────
                Uma terceira secção, e não um esconderijo: arquivar não apaga,
                portanto a consulta tem de continuar a chegar-se. Sem esta
                secção, arquivar era o mesmo que perder — e a frase do
                protótipo promete que «volta com um toque». */}
            {arquivadas.length > 0 && (
              <View>
                <SectionTitle t={t}>Arquivadas ({arquivadas.length})</SectionTitle>
                {/* O arquivo também se enche sozinho (09/12/2026): uma consulta
                    vai para cá 24 h depois da hora marcada. A frase diz porque é
                    que uma consulta que ninguém arquivou está aqui. */}
                <Text style={{ fontFamily: FONT.ui, fontSize: 12, lineHeight: 18, color: t.text3, marginBottom: S.md }}>
                  Uma consulta vem para o arquivo 24 h depois da hora marcada. Aqui continua a poder ver-se e
                  alterar-se, e volta para cima com «Desarquivar».
                </Text>
                <View>
                  {arquivadas.map(record => (
                    <React.Fragment key={record.id}>{cartaoDaConsulta(record)}</React.Fragment>
                  ))}
                </View>
              </View>
            )}
          </View>
        )}
      </View>

      {/* Sheet: Marcar Consulta */}
      {folha}

      {/* ── A folha «Anexar» ────────────────────────────────────────────────
          Tipo, nome, e a validade só se for receita. É o que o protótipo
          mostra, menos uma coisa: a FOTOGRAFIA do documento.

          ⚠ A fotografia não está aqui e não é esquecimento. Um ficheiro
          clínico de menor entra em `anexos`, e é dessa peça que os cinco
          pontos do db/postgres/README.md mais falam. Sem ficheiro, um
          documento é um título e um tipo — e isso já dá conteúdo ao arquivo
          clínico, que até hoje só podia mostrar as sementes. */}
      {anexoDe && (
        <Sheet t={t} title={anexoEmEdicao ? 'Alterar o Anexo' : 'Anexar'} sub="Exame, receita ou relatório"
          onClose={() => { setAnexoDe(null); setAnexoEmEdicao(null); }}
          action={
            <Primary t={t} comum label={anexoEmEdicao ? 'Guardar' : 'Anexar'} disabled={!anexoForm.title.trim()}
              onPress={() => {
                // Alterar (14/12/2026): o documento só vai se mudou — o mesmo
                // `foto` deixa-o como está, `null` tira-o.
                if (anexoEmEdicao) {
                  const mudou = anexoForm.foto !== anexoForm.fotoOriginal;
                  const erro = st.alterarAnexoSaude(anexoEmEdicao, {
                    kind: anexoForm.kind,
                    title: anexoForm.title,
                    expires: anexoForm.expires || null,
                    ...(mudou ? { foto: anexoForm.foto || null, lerTexto: !!(anexoForm.foto && anexoForm.lerTexto) } : {}),
                  }, user);
                  if (erro) return setErroDoAnexo(erro);
                  setAnexoEmEdicao(null);
                  return setAnexoDe(null);
                }
                const consulta = st.allHealth().find(h => h.id === anexoDe);
                if (!consulta) return setAnexoDe(null);
                addHealthDoc(anexoDe, consulta.member, {
                  kind: anexoForm.kind,
                  title: anexoForm.title,
                  expires: anexoForm.expires || null,
                  foto: anexoForm.foto || null,
                  lerTexto: !!(anexoForm.foto && anexoForm.lerTexto),
                });
                setAnexoDe(null);
              }} />
          }>
          <View style={{ gap: S.lg }}>
            <View style={{ gap: S.sm }}>
              <Label t={t}>Tipo</Label>
              <View style={{ flexDirection: 'row', gap: S.sm }}>
                {[['Exame', 'fileDone'], ['Receita', 'fileText'], ['Relatório', 'fileAdd']].map(([k, icone]) => {
                  const escolhido = anexoForm.kind === k;
                  return (
                    <Pressable key={k} accessibilityRole="button" accessibilityLabel={k}
                      accessibilityState={{ selected: escolhido }} aria-pressed={escolhido}
                      onPress={() => setAnexoForm(f => ({ ...f, kind: k,
                        // Só as receitas têm prazo. Trocar de tipo tem de
                        // limpar a validade, senão um exame ficava com data e
                        // aparecia no «Precisa de Si» como receita a expirar.
                        expires: k === 'Receita' ? f.expires : '' }))}
                      style={({ pressed }) => ({
                        flex: 1, minHeight: 44, borderRadius: raioDoToque(t), borderWidth: 1,
                        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: S.sm,
                        borderColor: escolhido ? t.accent : t.border,
                        backgroundColor: escolhido ? t.subtle : pressed ? t.subtle : 'transparent',
                      })}>
                      <Icon name={icone} size={18} color={escolhido ? t.titulo : t.text3} />
                      <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600',
                        color: escolhido ? t.actFg : t.text3 }}>{k}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={{ gap: S.sm }}>
              <Label t={t}>Nome</Label>
              <TextInput
                value={anexoForm.title}
                onChangeText={(v) => setAnexoForm(f => ({ ...f, title: v }))}
                placeholder="Análises de sangue, receita do ferro…"
                placeholderTextColor={t.text3}
                accessibilityLabel="Nome do documento"
                style={{ minHeight: 44, paddingHorizontal: S.md, fontFamily: FONT.body,
                  fontSize: 15, color: t.text2, borderRadius: raioDoCampo(t), borderWidth: 1,
                  borderColor: t.border, backgroundColor: t.card }}
              />
            </View>

            {/* A validade só aparece para receitas — é ela que põe a linha no
                «Precisa de Si» do Início, 30 dias antes. */}
            {anexoForm.kind === 'Receita' && (
              <View style={{ gap: S.sm }}>
                <Label t={t}>Validade da receita</Label>
                <CampoData t={t} valor={anexoForm.expires || null}
                  onChange={(k) => setAnexoForm(f => ({ ...f, expires: k || '' }))} />
              </View>
            )}

            {/* ── A fotografia do documento ─────────────────────────────
                O mesmo caminho que a fatura de um equipamento usa — o
                `expo-image-picker`, que já é dependência — para não haver dois
                modos de escolher uma imagem nesta app.

                ⚠ A fotografia fica no dispositivo primeiro e SÓ DEPOIS tenta
                subir. Um anexo não pode ir pela fila de escritas (ela
                serializa em JSON e um ficheiro não é JSON), portanto o
                carregamento é direto e pode falhar. Guardar antes de tentar é
                o que impede a fotografia de se perder por não haver rede.

                E sobe pelas mesmas condições do resto da saúde: só para um
                servidor que viva na casa. Quem decide é o `recusaSaude`. */}
            <View style={{ gap: S.sm }}>
              <Label t={t}>Documento</Label>
              {/* Fotografar, Galeria ou PDF (14/12/2026). Escolhido, fica numa
                  linha com o × para o trocar; só sobe com o «Anexar». */}
              {anexoForm.foto ? (
                <LinhaDoEscolhido t={t} uri={anexoForm.foto}
                  guardado={!!anexoEmEdicao && anexoForm.foto === anexoForm.fotoOriginal}
                  onTirar={() => setAnexoForm(f => ({ ...f, foto: null }))} />
              ) : (
                <BotoesDasFontes t={t} onFonte={escolherFotoDoAnexo}
                  onDigitalizado={(uris) => { setErroDoAnexo(null); setAnexoForm(f => ({ ...f, foto: uris[0] })); }} />
              )}
              {anexoEmEdicao && anexoForm.fotoOriginal && !anexoForm.foto ? (
                <Text style={{ fontFamily: FONT.ui, fontSize: 12, lineHeight: 17, color: t.state.warnTexto }}>
                  Sem um documento novo, o anexo fica só com o nome ao guardar.
                </Text>
              ) : null}
              {erroDoAnexo ? (
                <Text style={{ fontFamily: FONT.ui, fontSize: 12.5, lineHeight: 19, color: t.state.errTexto }}>
                  {erroDoAnexo}
                </Text>
              ) : null}
            </View>

            {/* «Ler o texto do documento» — opcional, e só com documento. */}
            {/* Ao alterar, só vale para um documento NOVO; o que já lá está
                lê-se ao abri-lo, com «Ler o texto agora». */}
            <InterruptorDeLeitura t={t} ligado={anexoForm.lerTexto}
              desativado={!anexoForm.foto || (!!anexoEmEdicao && anexoForm.foto === anexoForm.fotoOriginal)}
              onMudar={(v) => setAnexoForm(f => ({ ...f, lerTexto: v }))} />

            <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 17, color: t.text3 }}>
              O documento fica ligado a esta consulta. A fotografia ou o PDF guarda-se no
              dispositivo e sobe para o servidor da casa — nunca para fora dela.
            </Text>
          </View>
        </Sheet>
      )}

      {/* ── Um anexo aberto, com o texto lido (14/12/2026) ──────────────
          A fotografia em grande ou o PDF para abrir, e por baixo o texto que
          o servidor da casa leu — ou o «Ler o texto agora». Quem só lê a
          ficha (partilhada) vê o texto e não pede nem apaga leituras. */}
      {(() => {
        const d = anexoAberto ? st.allHealthDocs().find(x => x.id === anexoAberto) : null;
        if (!d || !d.foto) return null;
        const nome = d.porSubir ? null : nomeNoServidor(d.foto);
        const alvo = { colecao: 'anexos', id: d.id, nome };
        const soLe = st.fichaPartilhadaComigo(d.member, user);
        return (
          <VerFotografia t={t} uri={d.foto} titulo={d.title} sub={`${d.kind} · ${d.member}`}
            onFechar={() => setAnexoAberto(null)}>
            <TextoLido t={t} leitura={leituraDe(d.textos, nome)} porSubir={!!d.porSubir || !nome}
              onLer={soLe ? null : () => st.pedirLeitura(alvo)}
              onApagar={soLe ? null : () => st.esquecerLeitura(alvo)}
              onAtualizar={() => st.atualizarLeitura(alvo)}
              uri={d.foto} onExportar={async () => {
                const consulta = st.allHealth().find(h => h.id === d.healthId);
                const leitura = leituraDe(d.textos, nome);
                setPdfDoAnexo({
                  nome: nomeDoFicheiroComTexto(d.title, TODAY_KEY),
                  html: documentoComTextoLido({
                    titulo: `${d.title} · ${d.member}`,
                    sobre: consulta ? `${d.kind} da consulta de ${consulta.specialty}, ${dayLabel(consulta.day).replace(/^(Hoje|Amanhã|Ontem) · /, '')}` : d.kind,
                    legenda: `${d.title} (${d.kind})`,
                    imagem: ehPDF(d.foto) ? null : await lerComoDataURI(d.foto),
                    ehPdf: ehPDF(d.foto), texto: leitura && leitura.texto, saude: true,
                    casa: st.nomeDaCasa, hoje: TODAY_KEY, quemImprime: user, t,
                  }),
                });
              }} />
          </VerFotografia>
        );
      })()}

      {pdfDoAnexo ? (
        <PreVisualizarPDF t={t} acento nome={pdfDoAnexo.nome} html={pdfDoAnexo.html}
          titulo="O PDF com o texto lido" onFechar={() => setPdfDoAnexo(null)} />
      ) : null}

      {/* ⚠ A pergunta DIZ o que leva atrás, contado do estado e não escrito à
          mão: notas, receitas, decisão, documentos e o evento na agenda. Sem
          isso, apagar uma consulta com três exames anexados era uma surpresa
          que só se descobria depois — e não se desfaz.

          A contagem vem do `oQueCaiCom` da loja, que é o MESMO que o apagar
          usa. Duas contagens ao lado uma da outra divergem, e a pergunta
          passaria a mentir sobre o que o botão faz. */}
      {aApagar ? (() => {
        const cai = oQueCaiCom(aApagar.id);
        const partes = [
          cai.notas ? plural(cai.notas, 'nota', 'notas') : null,
          cai.receitas ? plural(cai.receitas, 'receita', 'receitas') : null,
          cai.documentos ? plural(cai.documentos, 'documento', 'documentos') : null,
          cai.decisao ? 'a decisão' : null,
          cai.naAgenda ? 'o evento na agenda' : null,
        ].filter(Boolean);
        return (
          <Confirm t={t}
            title={`Apagar a consulta de ${aApagar.specialty}?`}
            message={partes.length
              ? `Leva com ela ${listaEmPortugues(partes)}. Não se desfaz — para a esconder sem a perder, use Arquivar.`
              : 'Não se desfaz — para a esconder sem a perder, use Arquivar.'}
            confirmLabel="Apagar"
            destructive
            onConfirm={async () => {
              // A loja devolve a razão por escrito quando recusa: a ficha não é
              // sua, ou o servidor não deixou. Mostrar o não é a diferença
              // entre a app explicar-se e parecer avariada.
              //
              // ⚠ E ESPERA-SE por ela. O `apagarConsulta` passou a ser
              // assíncrono em 29/09/2026 porque chama o servidor PRIMEIRO, e
              // antes disso a recusa dele nunca chegava aqui: a função era
              // síncrona, o que o servidor atirava virava promessa rejeitada, e
              // a app dava a consulta por apagada com a linha ainda lá.
              //
              // Sem o `await`, o `porque` seria uma promessa — sempre
              // verdadeira — e a folha diria que não apagou mesmo quando apagou.
              const porque = await apagarConsulta(aApagar.id, user);
              setAApagar(null);
              setNaoApagou(porque || null);
              if (!porque) setExpandedRecord(null);
            }}
            onCancel={() => setAApagar(null)} />
        );
      })() : null}

      {/* ── Apagar uma nota ou um anexo pergunta primeiro (14/12/2026) ────
          O caixote apagava ao primeiro toque, e nenhum dos dois se desfaz. A
          pergunta diz o que vai com o anexo: o documento e o texto lido. */}
      {notaAApagar ? (
        <Confirm t={t}
          title="Apagar esta nota?"
          message="Sai da consulta para todos os que a veem. Não se desfaz."
          confirmLabel="Apagar"
          destructive
          onConfirm={() => { apagarNota(notaAApagar.healthId, notaAApagar.notaId); setNotaAApagar(null); }}
          onCancel={() => setNotaAApagar(null)} />
      ) : null}

      {anexoAApagar ? (() => {
        const d = anexoAApagar;
        const temTexto = textosLidos(d.textos).length > 0;
        const doc = d.foto ? (ehPDF(d.foto) ? 'o PDF' : 'a fotografia') : null;
        const leva = [doc, temTexto ? 'o texto lido' : null].filter(Boolean);
        return (
          <Confirm t={t}
            title={`Apagar «${d.title}»?`}
            message={leva.length
              ? `Leva com ele ${listaEmPortugues(leva)}. Não se desfaz.`
              : 'Não se desfaz.'}
            confirmLabel="Apagar"
            destructive
            onConfirm={async () => {
              // Espera-se pelo servidor, como no apagar da consulta: se ele
              // recusar, o anexo fica e a razão aparece por baixo.
              const porque = await st.apagarAnexoSaude(d.id, user);
              setAnexoAApagar(null);
              setNaoApagou(porque || null);
              if (!porque && anexoAberto === d.id) setAnexoAberto(null);
            }}
            onCancel={() => setAnexoAApagar(null)} />
        );
      })() : null}

      {naoApagou ? (
        <Tile t={t} kind="err" icon="lock">{naoApagou}</Tile>
      ) : null}

      {/* A folha das tomas de uma receita (12/09/2026). Irmã das outras
          folhas, nunca dentro do acordeão — e lê a receita da loja a cada
          desenho, para a contagem de hoje mexer ao marcar. */}
      {tomasDe ? (() => {
        const record = st.allHealth().find(h => h.id === tomasDe.healthId);
        const recipe = (s.healthRecipes[tomasDe.healthId] || []).find(r => r.id === tomasDe.recipeId);
        if (!record || !recipe) return null;
        return (
          <Sheet t={t} title={recipe.name} sub={`${record.member} · ${record.specialty || 'as tomas'}`} onClose={() => setTomasDe(null)}>
            <TomasDaReceita t={t} user={user} record={record} recipe={recipe} />
          </Sheet>
        );
      })() : null}
    </>
  );
}

// `membro` é quem estava aberto quando se tocou em «marcar consulta». Vinha
// por um setForm num estado que esta folha não lê — tem o seu próprio form —
// portanto abrir a partir da ficha da Mia propunha o Léo, que é o valor por
// omissão. Agora vem por prop.
// O rascunho (`form`/`setForm`) e a lista de quem se pode marcar vêm de cima:
// esta folha sai do ecrã quando se vai gerir as especialidades, e o que estiver
// escrito tem de sobreviver à ida.
function MarcarConsulta({ t, user, form, setForm, marcaveis, onGerirEspecialidades, onClose }) {
  const st = useStore();
  const { s, set, addHealthRecord, membros: MEMBERS, oNome } = st;

  // (O `escolhendoEsp` viveu aqui até 25/09/2026 — dizia se a lista das
  // especialidades estava aberta. O `CampoDeEscolha` passou a ser dono desse
  // estado, que é dele e de mais ninguém.)

  // Marcar uma consulta cria DUAS coisas, e é o «nenhum exame órfão» do
  // TAREFAS.md: o episódio na ficha e o evento na agenda, ligados.
  //
  // ⚠ Antes criava só o evento. O `addHealthRecord` existia na loja e nada o
  // chamava: numa casa a sério a Ficha de Saúde ficava vazia para sempre, e a
  // agenda tinha uma consulta que não correspondia a episódio nenhum. O ecrã
  // dizia «Ainda não há nada nas fichas desta casa. Use Marcar Consulta para a
  // primeira» — e usar Marcar Consulta não punha lá nada.
  // Quem decide a frase do aviso — e a visibilidade do evento, mais abaixo.
  // Uma leitura, dois usos: se fossem duas, discordavam.
  const paraCrianca = !!(MEMBERS[form.member] && MEMBERS[form.member].kid);

  const handleSaveConsultation = () => {
    if (!chaveDeDMY(form.date) || !form.specialty) return;

    const id = addHealthRecord(form.member, form.date, form.specialty, form.time,
      { doctor: form.doctor, nota: form.nota });

    // ⚠ A visibilidade do evento ESPELHA a da saúde (INVARIANTE #3), e não era
    // isso que fazia. Levava `shared: true` — o campo antigo, de antes dos três
    // níveis — e o `visibilidadeDe` lê `shared: true` como «família». Ou seja:
    // a consulta do Léo aparecia na agenda da Mia, e a de um adulto aparecia ao
    // outro. O ecrã da Saúde promete o contrário, em letras, na primeira linha.
    //
    // A regra é `podeVerSaude`: a ficha de um adulto é só dele; as das crianças
    // são visíveis aos adultos e invisíveis às próprias. Traduzida para um
    // evento:
    //
    //   criança   `adultos`, e o dono é quem marca — NÃO a criança. O
    //             `podeVerEvento` devolve verdade ao dono, portanto pôr a
    //             criança como dona mostrava-lhe a própria consulta.
    //   adulto    `so-eu`, e o dono é o adulto de quem é a consulta.
    // ⚠ Pelo `criarEvento` da loja, que também o manda para o servidor. Isto
    // era um `set` direto: o evento ficava neste telefone, e a consulta na
    // agenda do outro adulto não existia.
    st.criarEvento({
      day: chaveDeDMY(form.date),
      time: form.time || '10:00',
      title: `Consulta ${form.specialty}`,
      who: `${form.member} · Consulta de saúde`,
      owner: paraCrianca ? user : form.member,
      visibilidade: paraCrianca ? 'adultos' : 'so-eu',
      tag: 'Saúde',
      healthId: id,        // o episódio a que este evento pertence
    });
    onClose();
  };

  return (
    <Sheet t={t} title="Marcar Consulta"
      sub={form.member ? `Para ${form.member}` : 'Uma consulta e o evento na agenda'}
      onClose={onClose}
      action={
        // «Marcar e pôr na agenda», como no protótipo: promete as duas coisas
        // que acontecem — o episódio na ficha e o evento na agenda. Dizia só
        // «Marcar Consulta».
        // ⚠ E vive no RODAPÉ FIXO (15/09/2026): estava no fim de uma folha com
        // oito campos, e numa marcação de consulta isso são dois ecrãs de
        // rolagem até ao botão. É a regra 9 do `a-coerencia-do-desenho`.
        <Primary t={t} comum label="Marcar e pôr na agenda" onPress={handleSaveConsultation}
          disabled={!form.date || !form.specialty} />
      }>
      <View style={{ gap: S.lg }}>
        {/* ⚠ Aqui havia uma faixa de abas — «Nova Consulta» e «Especialidades»
            — E o «Gerir», os dois a levar ao mesmo sítio. Duas portas para a
            mesma coisa é o defeito que os atalhos do Início tinham. O
            protótipo não tem abas nesta folha: tem UM «Gerir», que abre uma
            folha própria.

            ⚠ E o «Gerir» é AQUI, ao lado do título. Movi-o uma vez para junto
            do campo da especialidade, com a prosa do registo do protótipo por
            fundamento — «o Gerir ao lado do campo». A marcação diz outra
            coisa, e é ela o protótipo: linha 3821, na mesma fila que «A
            consulta». Quando as duas discordam, ganha o que está desenhado. */}
        <View style={{ gap: S.lg }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
              <Text style={{ flex: 1, fontFamily: FONT.display, fontSize: 16,
                fontWeight: '600', color: t.actFg }}>
                A consulta
              </Text>
              {/* Só a quem administra: as listas da casa são dele, e é o
                  servidor que o impõe. Oferecer o botão a quem não pode era
                  prometer uma porta que se abre para uma recusa. */}
              {st.isAdmin(user) ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Gerir especialidades"
                onPress={onGerirEspecialidades}
                style={{ minHeight: 44, minWidth: 44, paddingHorizontal: S.md,
                  borderRadius: raioDoToque(t), borderWidth: 1, borderColor: t.border,
                  alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.text2 }}>
                  Gerir
                </Text>
              </Pressable>
              ) : null}
            </View>

            <View style={{ gap: S.sm }}>
              <Label t={t}>Membro</Label>
              {/* A bola de cada pessoa, como nos filtros (15/09/2026): eram
                  pastilhas de texto com a borda na cor do membro — a quarta
                  forma de escolher alguém nesta app. */}
              <EscolherPessoa t={t} membros={marcaveis} valor={form.member} MEMBERS={MEMBERS}
                onEscolher={(name) => setForm(f => ({ ...f, member: name }))} />
            </View>

            {/* ── Dia e hora, UM controlo ──────────────────────────────────
                Eram dois: um `CampoData` e um campo de texto com placeholder
                «hh:mm». A hora escrevia-se à mão, e nada impedia «25:99» de
                ser gravado — o `handleSaveConsultation` só exigia a data.
                Agora o calendário traz a hora por baixo, e a legenda diz a
                frase inteira: «Hoje, Quinta, 03/09 às 09:00». */}
            <View style={{ gap: S.sm }}>
              <Label t={t}>Dia e hora</Label>
              <CampoData t={t} valor={chaveDeDMY(form.date)} avisoSePassou
                onChange={(k) => setForm(f => ({ ...f, date: dmyDeChave(k) }))}
                hora={form.time}
                onHora={(v) => setForm(f => ({ ...f, time: v }))} />
            </View>

            {/* ── A especialidade: uma linha que abre ──────────────────────
                Eram pastilhas em fila, com quebra de linha. Com quatro
                especialidades cabiam; com dez ocupavam meia folha e empurravam
                o botão de marcar para fora do ecrã.

                ⚠ 25/09/2026: isto era a MESMA ideia escrita à mão aqui dentro —
                uma caixa de 44 que abria a lista POR BAIXO, em acordeão. Passou
                a ser o `CampoDeEscolha`, que é a opção B de
                `design/escolher-corredor.dc.html` e é agora o campo de toda a
                app. Duas Bs diferentes eram o defeito de origem outra vez.

                E a lista deixou de abrir por baixo para abrir numa FOLHA, que
                era a meia-correcção que faltava: o acordeão não tinha tecto, e
                com trinta especialidades voltava a empurrar o botão de marcar
                para fora do ecrã — o problema que ele veio resolver, adiado.

                As duas medidas que este campo tinha e que se mantêm: 44 de
                altura e a etiqueta FORA da caixa, para acompanhar o médico e a
                nota aqui abaixo. Vivem agora dentro do componente. */}
            <CampoDeEscolha t={t} rotulo="Especialidade" titulo="Especialidade"
              sub="A área desta consulta"
              iconeDoCampo="heartPulse"
              valor={form.specialty}
              opcoes={(s.specialities || []).map(spec => ({ valor: spec, titulo: spec }))}
              aoEscolher={(spec) => setForm(f => ({ ...f, specialty: spec }))}
              porEscolher="Escolher a especialidade"
              vazio="Sem especialidades."
              dicaVazia={st.isAdmin(user)
                ? 'Toque em Gerir para criar a primeira.'
                : 'Peça a quem administra a casa para criar a primeira.'} />

            {/* ── Médico ou clínica ────────────────────────────────────────
                ⚠ O campo que faltava e que a app já lia. O `h.doctor` aparece
                em cinco sítios — a próxima consulta na ficha, cada linha do
                histórico, o detalhe de cada documento, o PDF exportado e a
                folha de exportação — e nunca havia onde o escrever. Mostrava
                «Dentista · Dr. Cardoso» para as sementes e nada para uma
                consulta a sério. */}
            <View style={{ gap: S.sm }}>
              <Label t={t}>Médico ou clínica</Label>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md,
                minHeight: 44, paddingHorizontal: S.md, borderRadius: raioDoCampo(t),
                borderWidth: 1, borderColor: t.border, backgroundColor: t.card }}>
                <Icon name="idcard" size={19} color={t.text3} />
                <TextInput
                  value={form.doctor}
                  onChangeText={(v) => setForm(f => ({ ...f, doctor: v }))}
                  placeholder="Dr.ª Neves, Centro de Saúde…"
                  placeholderTextColor={t.text3}
                  accessibilityLabel="Médico ou clínica"
                  style={{ flex: 1, minWidth: 0, minHeight: 44, fontFamily: FONT.body,
                    fontSize: 15, color: t.text2 }}
                />
              </View>
            </View>

            {/* ── Nota (opcional) ──────────────────────────────────────────
                A nota de quem MARCA: «jejum, levar exames anteriores». Não é o
                `healthNotes`, que são as notas escritas depois da consulta,
                cada uma com autor e data. */}
            <View style={{ gap: S.sm }}>
              <Label t={t}>Nota (opcional)</Label>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md,
                minHeight: 44, paddingHorizontal: S.md, borderRadius: raioDoCampo(t),
                borderWidth: 1, borderColor: t.border, backgroundColor: t.card }}>
                <Icon name="edit" size={19} color={t.text3} />
                <TextInput
                  value={form.nota}
                  onChangeText={(v) => setForm(f => ({ ...f, nota: v }))}
                  placeholder="Jejum, levar exames anteriores…"
                  placeholderTextColor={t.text3}
                  accessibilityLabel="Nota da consulta"
                  style={{ flex: 1, minWidth: 0, minHeight: 44, fontFamily: FONT.body,
                    fontSize: 15, color: t.text2 }}
                />
              </View>
            </View>

            {/* ── O aviso da privacidade ───────────────────────────────────
                O comportamento já existia e estava provado; faltava DIZÊ-LO a
                quem marca.

                ⚠ A frase não é a do protótipo tal e qual, e é de propósito. Lá
                é fixa — «entra na sua Agenda como Só eu» — porque aquela folha
                marca sempre para quem está a ver. Esta tem selector de membro,
                e a visibilidade não é a mesma: a consulta de um adulto é
                `so-eu`, a de uma criança é `adultos`. Copiar a frase fixa
                dizia «só eu» ao marcar ao Léo, quando o outro adulto a vê —
                metade das vezes seria mentira. */}
            <View style={{ flexDirection: 'row', gap: S.md, padding: S.md,
              borderRadius: raioDaPeca(t), backgroundColor: t.state.errBg,
              borderWidth: 1, borderColor: t.state.err }}>
              <Icon name="lock" size={19} color={t.state.err} />
              <Text style={{ flex: 1, fontFamily: FONT.body, fontSize: 13,
                lineHeight: 19, color: t.state.errTexto }}>
                {paraCrianca
                  ? `A consulta entra na Agenda como Só os adultos. ${oNome(form.member)} não a vê, nem as outras crianças.`
                  : 'A consulta entra na sua Agenda como Só eu. Ninguém mais vê o motivo.'}
              </Text>
            </View>

          </View>
        </View>
    </Sheet>
  );
}

// ── As especialidades, no único sítio onde se gerem ──────────────────────────
//
// Folha própria e IRMÃ da de marcar — nunca uma dentro da outra, porque a
// `Sheet` é um `Modal` e empilhá-los põe o rodapé em risco (INVARIANTE #1).
// Fechar volta a marcar consulta, com o rascunho como ficou.
//
// Um campo faz dois trabalhos: acrescentar e renomear. Tocar em «Renomear»
// numa linha traz o nome para o campo e o botão muda de frase.
function GerirEspecialidades({ t, user, form, setForm, onClose }) {
  const st = useStore();
  const { s, addSpecialty, removeSpecialty, renameSpecialty, consultasDaEspecialidade } = st;
  // ⚠ Quem não administra a casa não gere as listas dela — é o que o SERVIDOR
  // diz, por decisão do dono da casa em 05/09/2026. A loja recusa de qualquer
  // modo; isto é não oferecer o alvo, e dizer porquê.
  const administra = st.isAdmin(user);

  const [nome, setNome] = useState('');
  const [aRenomear, setARenomear] = useState(null);
  const [erro, setErro] = useState(null);

  const lista = s.specialities || [];

  const guardar = () => {
    const n = nome.trim();
    if (!n) return;
    if (aRenomear) {
      const e = renameSpecialty(aRenomear, n, user);
      if (e) return setErro(e);
      // O rascunho segue o nome novo, senão a consulta que se estava a marcar
      // ficava com uma especialidade que já não está na lista.
      setForm(f => (f.specialty === aRenomear ? { ...f, specialty: n } : f));
      setARenomear(null);
    } else {
      const e = addSpecialty(n, user);
      if (e) return setErro(e);
      // Criada, fica JÁ escolhida no rascunho — é o que o protótipo faz, e é a
      // razão por que se veio aqui: faltava esta ao marcar.
      setForm(f => ({ ...f, specialty: n }));
    }
    setNome('');
    setErro(null);
  };

  const apagar = (esp) => {
    const e = removeSpecialty(esp, user);
    if (e) return setErro(e);
    // Apagada a que estava escolhida, o rascunho fica sem especialidade — e o
    // botão de marcar desliga-se sozinho, que é o correto.
    setForm(f => (f.specialty === esp ? { ...f, specialty: '' } : f));
    if (aRenomear === esp) { setARenomear(null); setNome(''); }
    setErro(null);
  };

  return (
    <Sheet t={t} title="Especialidades" sub={`${lista.length} na lista`}
      onClose={onClose}
      action={
        // O botão principal no rodapé fixo — regra 9 do
        // `a-coerencia-do-desenho` (15/09/2026): estava no fim de uma lista
        // que cresce com as especialidades da casa, e fugia do ecrã.
        <Primary t={t} comum label={aRenomear ? 'Guardar Nome' : 'Criar Especialidade'}
          onPress={guardar} disabled={!nome.trim()} />
      }>
      <View style={{ gap: S.lg }}>
        <View style={{ gap: S.sm }}>
          {!lista.length ? (
            <Empty t={t} icon="heartPulse" title="Sem especialidades."
              hint="São as que aparecem ao marcar uma consulta." />
          ) : null}
          {lista.map(esp => {
            const usadas = consultasDaEspecialidade(esp);
            const aEditar = aRenomear === esp;
            return (
              // ⚠ A linha NÃO é tocável, e no protótipo é: lá a linha inteira
              // renomeia e o apagar vive por dentro dela, num alvo de ~28 px.
              // São os dois defeitos já documentados — o INVARIANTE #5 (44) e o
              // erro #6 do CLAUDE.md (pílula tocável dentro de linha tocável).
              // As invariantes não cedem a medidas do protótipo: aqui há duas
              // ações, com 44 cada uma, e nenhuma linha a competir com elas.
              <View key={esp} style={{ flexDirection: 'row', alignItems: 'center', gap: S.md,
                paddingHorizontal: S.md, paddingVertical: S.sm, minHeight: 56,
                borderRadius: raioDaPeca(t), borderWidth: 1,
                borderColor: aEditar ? t.accent : t.border }}>
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <Text numberOfLines={1} style={{ fontFamily: FONT.body, fontSize: 14, color: t.text2 }}>
                    {esp}
                  </Text>
                  {/* A conta que decide se ela se pode apagar, dita antes de
                      alguém tentar. Sem isto o «Em uso» aparecia sem razão. */}
                  <Text style={{ fontFamily: FONT.ui, fontSize: 11, color: t.text3 }}>
                    {usadas ? plural(usadas, 'consulta', 'consultas') : 'sem consultas'}
                  </Text>
                </View>
                <Tap label={aEditar ? `A renomear ${esp}` : `Renomear ${esp}`}
                  onPress={() => { setARenomear(esp); setNome(esp); setErro(null); }}>
                  <Icon name="edit" size={18} color={aEditar ? t.titulo : t.text3} />
                </Tap>
                {usadas ? (
                  // Em uso: diz-se, e não se oferece. Um alvo que não faz nada
                  // é pior do que nenhum — daí ser texto e não um `Tap`.
                  <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600',
                    color: t.text3, paddingHorizontal: S.sm }}>
                    Em uso
                  </Text>
                ) : (
                  <Tap label={`Apagar ${esp}`} onPress={() => apagar(esp)}>
                    <Icon name="trash" size={18} color={t.state.err} />
                  </Tap>
                )}
              </View>
            );
          })}
        </View>

        <View style={{ height: 1, backgroundColor: t.border }} />

        <View style={{ gap: S.sm }}>
          <Label t={t}>{aRenomear ? `Renomear «${aRenomear}»` : 'Nova especialidade'}</Label>
          <View style={{ flexDirection: 'row', gap: S.sm }}>
            <TextInput accessibilityLabel="Nome da especialidade"
              value={nome}
              onChangeText={(v) => { setNome(v); setErro(null); }}
              placeholder="Ex.: Fisioterapia"
              placeholderTextColor={t.text3}
              style={{
                flex: 1, minWidth: 0, minHeight: 44, paddingHorizontal: S.md, fontFamily: FONT.body,
                fontSize: 14, color: t.text2, borderRadius: raioDoCampo(t), borderWidth: 1,
                borderColor: erro ? t.state.err : t.border, backgroundColor: t.card,
              }}
            />
            {aRenomear ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Cancelar edição"
                onPress={() => { setARenomear(null); setNome(''); setErro(null); }}
                style={{ paddingHorizontal: S.md, minWidth: 44, minHeight: 44, borderRadius: raioDoToque(t),
                  borderWidth: 1, borderColor: t.border, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="close" size={20} color={t.text3} />
              </Pressable>
            ) : null}
          </View>
          <Text style={{ fontFamily: FONT.ui, fontSize: 12, lineHeight: 18, color: t.text3 }}>
            Uma especialidade só se apaga quando não tem consultas. Renomear
            acompanha as consultas e o título do evento na agenda.
          </Text>
          {erro ? (
            <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.state.errTexto }}>
              {erro}
            </Text>
          ) : null}
        </View>

      </View>
    </Sheet>
  );
}
