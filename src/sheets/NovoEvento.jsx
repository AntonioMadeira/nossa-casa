import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, Pressable } from 'react-native';
import { useStore, VISIBILIDADES } from '../store';
import CampoData from '../CampoData';
import { S, R, FONT } from '../theme';
import { Label, Primary, Opcao, Tile, SectionTitle, Toggle, raioDoCampo, raioDoCartao } from '../ui';
import CampoDeEscolha from '../CampoDeEscolha';
import { eTeste, disciplinaDe, etiquetaDeTeste, tituloDoTeste } from '../testes-escolares';
import { EscolherPessoa } from '../FiltroDeMembros';
import { useAcaoDaFolha } from '../Sheet';
import Confirm from '../Confirm';
import Icon from '../Icon';
import ConfirmShare from '../ConfirmShare';
import { parseKey, listaEmPortugues } from '../format';
import * as servidor from '../pocketbase';

// A mesma folha cria e edita. Duas folhas para o mesmo objeto divergem — uma
// ganha um campo, a outra não — e depois um evento criado e um evento editado
// já não são a mesma coisa.
export default function NovoEvento({ t, user, onClose, preFillDay, evento }) {
  const { set, s, adultos, criancas, membros: MEMBROS, editarEvento, removerEvento, criarEvento, disciplinasDaCasa } = useStore();
  const aEditar = !!evento;
  const [aApagar, setAApagar] = useState(false);
  const [aLigar, setALigar] = useState(false);
  // ⚠ Só do LIGAR a agenda, e não do guardar. O erro de guardar desapareceu
  // com o interruptor: a folha já não espera pela Google, e o que não passar
  // fica na fila da loja e tenta outra vez.
  const [erroAoLigar, setErroAoLigar] = useState(null);

  // Ligar a agenda, uma vez e para sempre.
  //
  // Abre a janela do consentimento da Google e espera. A autorização de longa
  // duração fica no servidor — o telemóvel nunca a vê, e por isso não há nada
  // aqui para guardar nem para perder quando a app fechar.
  const ligarAgenda = async () => {
    setALigar(true);
    setErroAoLigar(null);
    try {
      const ligou = await servidor.google.ligar();
      if (!ligou) setErroAoLigar('A ligação à agenda não ficou concluída.');
    } catch (e) {
      setErroAoLigar(e.message);
    }
    setALigar(false);
  };

  // Apagar sai dos DOIS lados: da app, do servidor da casa e da agenda da
  // Google. Antes, o `removerEvento` só marcava a app e o
  // `google.apagarEvento` existia sem ninguém o chamar — um evento apagado
  // aqui continuava na Google a apitar à hora marcada para uma coisa que já não
  // existe. A app diz «apagado» e mentia.
  //
  // ⚠ E passou para a loja, porque era esta folha a
  // única a apagar dos dois lados, e um evento apagado noutro sítio ficava na
  // Google a apitar à hora de uma coisa que já não existe.
  const apagar = () => {
    setAApagar(false);
    removerEvento(evento.id);
    onClose();
  };

  const [form, setForm] = useState(evento ? {
    title: evento.title || '',
    day: evento.day || null,
    time: evento.time || '10:00',
    responsaveis: evento.responsaveis
      || (evento.responsible ? [evento.responsible] : []),
    visibilidade: evento.visibilidade || (evento.shared ? 'familia' : 'so-eu'),
    // Um teste (21/12/2026, `src/testes-escolares.js`): a criança é o «quem»
    // do evento, e a disciplina vai na etiqueta.
    teste: eTeste(evento),
    crianca: eTeste(evento) ? (evento.who || null) : null,
    disciplina: disciplinaDe(evento),
  } : {
    title: '',
    day: null,
    time: '10:00',
    // Quem fica responsável. Um ou mais, e só adultos: um evento é um
    // compromisso, e um compromisso é de quem o pode cumprir. As sementes já
    // diziam «Rita e Tomás» numa reunião de pais — em texto livre, porque a
    // folha só deixava escolher um.
    //
    // Arranca em quem está a criar, se for adulto. Uma criança que marque um
    // evento não fica responsável por ele: escolhe quem fica.
    responsaveis: MEMBROS[user] && !MEMBROS[user].kid ? [user] : [],
    visibilidade: 'familia',
    teste: false,
    crianca: null,
    disciplina: '',
  });
  // «Outra» disciplina: escreve-se, e fica para a próxima.
  const [outraDisciplina, setOutraDisciplina] = useState(false);
  const disciplinas = disciplinasDaCasa();
  // Escolher a disciplina propõe o título, enquanto ele for o proposto (ou vazio).
  const mudarDisciplina = (d) => setForm(f => ({
    ...f, disciplina: d,
    title: !f.title.trim() || f.title === tituloDoTeste(f.disciplina) ? tituloDoTeste(d) : f.title,
  }));
  // Quem fica no «quem» do evento: a criança, num teste; os adultos, nos outros.
  const quem = form.teste ? (form.crianca ? [form.crianca] : []) : form.responsaveis;
  const etiqueta = form.teste ? etiquetaDeTeste(form.disciplina) : (aEditar && eTeste(evento) ? '' : undefined);
  const [confirming, setConfirming] = useState(false);

  // ⚠ Isto TEM de vir depois do `form`, e estava antes.
  //
  // Lê `form.visibilidade`, e estava declarado acima do `useState` que cria o
  // `form`. Numa casa de UM adulto nunca rebentou, porque a condição é
  //
  //     nome !== user && m.email && !m.kid && (form.visibilidade === …)
  //
  // e com um adulto só o `nome !== user` é falso para ele: o `&&` corta antes
  // de tocar no `form`. As crianças caem no `m.email`. Ninguém chegava à
  // quarta condição.
  //
  // Bastava o SEGUNDO adulto com e-mail — a casa para que esta app foi feita —
  // e a folha deixava de abrir: «Cannot read properties of undefined (reading
  // 'visibilidade')», e a Agenda em branco.
  // Quem é convidado: os membros da casa que este evento alcança E têm e-mail.
  //
  // ⚠ Não se escreve na agenda de outra pessoa — nem esta app nem nenhuma. A
  // agenda de cada um é dela, e o único token que existe aqui é o de quem
  // entrou. O que se faz é CONVIDAR: a Google põe o evento na agenda de quem
  // aceitar, e manda-lhe um convite por correio.
  //
  // As crianças não têm e-mail (é uma decisão do §8, não um esquecimento),
  // portanto não se convidam. Veem o evento na app, que é onde a agenda delas
  // vive.
  const convidados = Object.entries(MEMBROS)
    .filter(([nome, m]) => nome !== user && m.email && !m.kid
      && (form.visibilidade === 'familia' || form.visibilidade === 'adultos'))
    .map(([, m]) => m.email);

  // Pre-fill date if provided
  useEffect(() => {
    if (preFillDay) {
      const parsed = parseKey(preFillDay);
      if (parsed) {
        setForm(f => ({ ...f, day: preFillDay }));
      }
    }
  }, [preFillDay]);

  const handleSave = () => {
    if (!form.title.trim() || !form.day || !quem.length || (form.teste && !form.disciplina.trim())) return;
    setConfirming(true);
  };

  // ⚠ Aqui montava-se o que a Google leva. Saiu para o `agenda-google.js`, e
  // não por arrumação: montado nesta folha, só os eventos DESTA folha iam para
  // a agenda — e a consulta marcada na Saúde não ia. E é lá que fica escrito
  // que uma consulta leva o título neutro.

  const handleConfirm = async () => {
    if (aEditar) {
      // Um remendo, e não um evento novo: as sementes vivem no código e não se
      // podem reescrever, e um evento criado na app segue o mesmo caminho para
      // não haver dois.
      const campos = {
        title: form.title,
        day: form.day,
        time: form.time,
        who: listaEmPortugues(quem),
        responsaveis: quem,
        visibilidade: form.visibilidade,
        ...(etiqueta !== undefined ? { tag: etiqueta } : {}),
      };
      // ⚠ A Google era empurrada AQUI, e agora é o `editarEvento` da loja que a
      // empurra. A folha deixa de esperar por ela: a app guarda, e o que não
      // passar fica em fila e tenta outra vez. Perder o que a pessoa escreveu
      // por causa de uma rede é pior do que a agenda chegar um minuto depois.
      editarEvento(evento.id, campos);
      setConfirming(false);
      onClose();
      return;
    }
    const id = 'evt-' + Date.now();
    // O campo é `day`, e a chave é `d2026-08-21`. Isto escrevia
    // `date: '2026-08-21'` — nome diferente e formato diferente do que a app
    // lê. O evento gravava-se e não aparecia em lado nenhum: nem na Agenda,
    // nem no Início, nem na grelha do mês. Guardar parecia não fazer nada, e
    // fazia — só que num campo que ninguém consulta.
    const event = {
      id,
      title: form.title,
      day: form.day,
      time: form.time,
      // `who` é a linha que a Agenda mostra por baixo do título.
      who: listaEmPortugues(quem),
      responsaveis: quem,
      owner: user,
      visibilidade: form.visibilidade,
      manual: true,
      ...(etiqueta ? { tag: etiqueta } : {}),
    };

    // ⚠ Pelo `criarEvento` da loja, que o manda para o servidor da casa E para
    // a agenda da Google. Isto era um `set` direto, e o evento ficava só neste
    // telefone; depois passou pela loja para o servidor, e a Google continuava
    // a ser empurrada daqui — com um interruptor que só esta folha tinha.
    //
    // Os campos que só a app usa — `responsaveis`, `manual` — ficam no estado
    // local: o servidor tem um `responsavel` só, e a lista de vários é forma
    // desta app. Não se perde nada, e não se inventa um campo lá.
    criarEvento(event);
    set(s => ({
      added: (s.added || []).map(e => (e.id === event.id
        ? { ...e, responsaveis: quem, manual: true } : e)),
    }));

    setConfirming(false);
    onClose();
  };

  const canSave = form.title.trim() && form.day && quem.length > 0 && (!form.teste || form.disciplina.trim());

  return (
    <View style={{ gap: S.lg }}>
      {/* ⚠ O formulário em SECÇÕES, com os campos curtos dois a dois na mesma
          linha (15/09/2026, opção E de `design/formularios-das-folhas.dc.html`). */}
      <SectionTitle t={t}>O Evento</SectionTitle>
      <View style={{ gap: S.sm }}>
        <Label t={t}>Título</Label>
        <TextInput accessibilityLabel="Título do evento"
          value={form.title}
          onChangeText={(v) => setForm(f => ({ ...f, title: v }))}
          placeholder="Ex: Reunião com professor"
          placeholderTextColor={t.text3}
          maxLength={60}
          style={{
            minHeight: 44, paddingHorizontal: S.md, fontFamily: FONT.body,
            fontSize: 15, color: t.text2, borderRadius: raioDoCampo(t), borderWidth: 1,
            borderColor: t.border, backgroundColor: t.card,
          }}
        />
      </View>

      {/* O dia e a hora, lado a lado: são a mesma pergunta em duas metades, e
          eram dois blocos de largura inteira um por baixo do outro. A hora
          leva um terço — «HH:MM» são cinco caracteres. */}
      <View style={{ flexDirection: 'row', gap: S.md, alignItems: 'flex-start' }}>
        <View style={{ flex: 2, minWidth: 0, gap: S.sm }}>
          <Label t={t}>Data</Label>
          {/* Era um botão cujo manipulador não fazia nada e trazia um comentário
              a prometer um calendário para mais tarde. Um controlo que parece
              tocável e não faz nada, a meio do caminho de marcar um evento.
              Agora escreve-se a data ou escolhe-se no calendário. */}
          <CampoData t={t} valor={form.day} avisoSePassou
            onChange={(chave) => setForm(f => ({ ...f, day: chave }))} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: S.sm }}>
          <Label t={t}>Hora</Label>
          <TextInput accessibilityLabel="Hora do evento"
            value={form.time}
            onChangeText={(v) => setForm(f => ({ ...f, time: v }))}
            placeholder="HH:MM"
            keyboardType="decimal-pad"
            style={{
              minHeight: 44, paddingHorizontal: S.sm, fontFamily: FONT.body, textAlign: 'center',
              fontSize: 15, color: t.text2, borderRadius: raioDoCampo(t), borderWidth: 1,
              borderColor: t.border, backgroundColor: t.card,
            }}
          />
        </View>
      </View>

      {/* ── Um teste (21/12/2026) ──────────────────────────────────────────
          Só numa casa com crianças. Ligado, o «quem» passa a ser a criança e
          a disciplina vai na etiqueta; a criança vê-o no cimo das Tarefas e o
          adulto no «Precisa de Si», uma semana antes. */}
      {criancas.length ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 44 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text1 }}>É um teste</Text>
            <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 18, color: t.text3 }}>
              Avisa uma semana antes, e a criança vê-o nas Tarefas
            </Text>
          </View>
          <Toggle t={t} on={form.teste} label="É um teste"
            onPress={() => setForm(f => ({ ...f, teste: !f.teste,
              crianca: f.crianca || (criancas.length === 1 ? criancas[0] : null) }))} />
        </View>
      ) : null}

      {form.teste ? (
        <>
          <SectionTitle t={t}>O Teste</SectionTitle>
          <View style={{ gap: S.sm }}>
            <Label t={t}>De quem</Label>
            <EscolherPessoa t={t} membros={criancas} MEMBERS={MEMBROS} valor={form.crianca}
              onEscolher={(v) => setForm(f => ({ ...f, crianca: v }))} />
          </View>
          {outraDisciplina ? (
            <View style={{ gap: S.sm }}>
              <Label t={t}>Disciplina</Label>
              <TextInput accessibilityLabel="Disciplina" value={form.disciplina} autoFocus maxLength={40}
                onChangeText={mudarDisciplina} placeholder="Ex: Educação Visual" placeholderTextColor={t.text3}
                style={{ minHeight: 44, paddingHorizontal: S.md, fontFamily: FONT.body, fontSize: 15, color: t.text2,
                  borderRadius: raioDoCampo(t), borderWidth: 1, borderColor: t.border, backgroundColor: t.card }} />
            </View>
          ) : (
            <CampoDeEscolha t={t} rotulo="Disciplina" titulo="Disciplina" sub="Do teste"
              valor={form.disciplina}
              opcoes={[...disciplinas.map(d => ({ valor: d, titulo: d })), { valor: '__outra__', titulo: 'Outra…' }]}
              aoEscolher={(v) => {
                if (v === '__outra__') { setOutraDisciplina(true); mudarDisciplina(''); } else mudarDisciplina(v);
              }} />
          )}
        </>
      ) : null}

      {/* ── Quem ─────────────────────────────────────────────────────────── */}
      {form.teste ? null : (<>
      <SectionTitle t={t}>{form.responsaveis.length > 1 ? 'Os Responsáveis' : 'O Responsável'}</SectionTitle>
      <View style={{ gap: S.sm }}>
        {/* A bola de cada pessoa, como nos filtros (15/09/2026); `varios`
            marca com um visto no canto — a pista de que se escolhem mais. */}
        <EscolherPessoa t={t} varios membros={adultos} MEMBERS={MEMBROS}
          valor={form.responsaveis}
          onEscolher={(nomes) => setForm(f => ({ ...f, responsaveis: nomes }))} />
        <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 18, color: t.text3 }}>
          {form.responsaveis.length === 0
            ? 'Escolha pelo menos um adulto.'
            : `${listaEmPortugues(form.responsaveis)} — toque outra vez para tirar.`}
        </Text>
      </View>
      </>)}

      {/* A agenda da Google vem ANTES do «Quem vê».

          Estava no fim, e no fim de uma folha que rola: medido a 375×812, a
          linha ficava 215 px dentro da parte escondida e o «Guardar evento»
          abaixo da dobra. Quem agendava não via se o evento ia — ou não ia —
          para a agenda da Google, e só descobria depois de gravar.

          «Isto sai da app?» é uma pergunta do mesmo nível que a data:
          decide-se antes de escolher quem vê, não a seguir. */}
      {/* Sem autorização da agenda, isto era `null` — a linha desaparecia do
          ecrã sem uma palavra, e quem tinha entrado com a Google agendava a
          pensar que estava a marcar nos dois sítios. O token da Google morre
          com o separador do navegador; a sessão da app não. Um interruptor
          que não pode fazer nada é pior do que a sua ausência, mas uma
          ausência silenciosa é pior do que as duas. */}
      {!servidor.google.disponivel() && servidor.google.porLigar() ? (
        <View style={{ gap: S.md }}>
          <Tile t={t} kind="warn" icon="calendar">
            Este evento fica só na Nossa Casa. A agenda da Google ainda não está
            ligada nesta conta.
          </Tile>
          <Primary t={t} comum label={aLigar ? 'A ligar…' : 'Ligar a agenda da Google'}
            icon="calendar" disabled={aLigar} onPress={ligarAgenda} />
          {erroAoLigar ? <Tile t={t} kind="err">{erroAoLigar}</Tile> : null}
        </View>
      ) : null}

      {/* ⚠ Aqui havia um INTERRUPTOR — «Marcar também na agenda da Google» —, e
          desapareceu porque passou a ser sempre. Decisão do dono da casa,
          06/09/2026: tudo o que a app marca em calendário vai para a Google.

          O interruptor tinha um defeito de fundo, e não era o de estar ligado
          ou desligado: só existia NESTA folha. Uma consulta marcada na Saúde
          nunca lhe chegava, e a app dizia «e o evento na agenda» sem que a
          agenda do telemóvel soubesse dela.

          O que fica é o AVISO, que não é opcional: convidar manda correio
          eletrónico em nome de quem carrega no botão, e isso diz-se antes de
          acontecer. */}
      {servidor.google.disponivel() ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14,
          borderWidth: 1, borderColor: t.border, borderRadius: raioDoCartao(t), padding: 14 }}>
          <Icon name="calendar" size={22} color={t.slate} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text1 }}>
              Entra também na agenda da Google
            </Text>
            <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 18, color: t.text3 }}>
              {convidados.length
                ? `E convida ${listaEmPortugues(convidados)} — a Google manda-lhes um e-mail.`
                : 'Não há mais ninguém com e-mail nesta casa para convidar.'}
            </Text>
          </View>
        </View>
      ) : null}

      {/* Três níveis, e não um interruptor. «Partilhar» ligado ou desligado
          eram a casa toda ou mais ninguém, e faltava o do meio — que é o que
          uma família precisa mais vezes: uma consulta, uma reunião na escola,
          uma conta a pagar. Coisas que os dois adultos têm de saber e que não
          têm de aparecer na agenda de uma criança de sete anos. */}
      <View style={{ gap: S.md }}>
        <Label t={t}>Quem vê</Label>
        {VISIBILIDADES.map(v => (
          <Opcao key={v.chave} t={t} titulo={v.rotulo} detalhe={v.detalhe}
            selected={form.visibilidade === v.chave}
            onPress={() => setForm(f => ({ ...f, visibilidade: v.chave }))} />
        ))}
      </View>

      {/* A agenda da Google. Só aparece se houver autorização — um interruptor
          que não pode fazer nada é pior do que a sua ausência.

          O texto diz que CONVIDA e que isso manda e-mail, antes de acontecer.
          Não se escreve na agenda de outra pessoa: a agenda de cada um é dela,
          e o que a app pode fazer é convidar. Quem aceita, fica com o evento. */}

      {/* O botão principal vai para o rodapé FIXO da folha (`useAcaoDaFolha`,
          14/09/2026): estava no fim do conteúdo, só visível depois de rolar. */}
      {useAcaoDaFolha(<Primary comum
        t={t}
        label={aEditar ? 'Guardar alterações' : 'Guardar evento'}
        disabled={!canSave}
        onPress={handleSave}
      />)}

      {aEditar ? (
        <Pressable onPress={() => setAApagar(true)}
          accessibilityRole="button" accessibilityLabel={`Apagar ${evento.title}`}
          style={({ pressed }) => ({ minHeight: 44, alignItems: 'center',
            justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
          <Text style={{ fontFamily: FONT.body, fontSize: 14, color: t.state.errTexto }}>
            Apagar evento
          </Text>
        </Pressable>
      ) : null}

      {/* Apagar não se desfaz, portanto confirma-se — como em toda a app. */}
      {aApagar ? (
        <Confirm t={t}
          title={`Apagar «${evento.title}»?`}
          message={evento.idGoogle && servidor.google.disponivel()
            ? 'Sai da agenda de quem o via e da agenda da Google. Não se desfaz.'
            : 'Sai da agenda de quem o via. Não se desfaz.'}
          confirmLabel="Apagar"
          destructive
          onConfirm={apagar}
          onCancel={() => setAApagar(false)} />
      ) : null}

      {/* ⚠ A visibilidade INTEIRA, e não um `isPrivate` de sim ou não: são
          três níveis, e o diálogo dizia «toda a família» ao do meio. */}
      {confirming ? (
        <ConfirmShare
          t={t}
          visibilidade={form.visibilidade}
          onConfirm={handleConfirm}
          onCancel={() => setConfirming(false)}
        />
      ) : null}
    </View>
  );
}
