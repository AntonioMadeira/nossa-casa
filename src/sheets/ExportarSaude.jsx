import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useStore } from '../store';
import { S, R, FONT } from '../theme';
import { plural, dayLabel, TODAY_KEY } from '../format';
import { Label, Primary, Opcao, Tile, raioDoToque, raioDoCartao } from '../ui';
import { EscolherPessoa } from '../FiltroDeMembros';
import Sheet from '../Sheet';
import CampoDeEscolha from '../CampoDeEscolha';
import Icon from '../Icon';
import {
  AMBITOS, resumoDoAmbito, documentoDeSaude, nomeDoFicheiro, anexosComImagens,
} from '../exportar-saude';
import { enviarPorCorreio } from '../guardar-ficheiro';
import PreVisualizarPDF from '../PreVisualizarPDF';
import { lerComoDataURI } from '../ler-imagem';

// A folha do âmbito.
//
// Abre-se de dois sítios, com o âmbito já escolhido: o ícone de uma consulta
// abre em «só esta», o botão do topo abre em «ficha completa». Em ambos se pode
// mudar aqui dentro — é a mesma folha, e o que muda é onde ela começa.
//
// O que este ecrã tem de fazer, e que um botão de exportar sozinho não faz:
// dizer o que vai sair ANTES de sair. Uma exportação clínica que a pessoa só
// percebe depois de abrir o ficheiro é uma exportação que já saiu.
export default function ExportarSaude({
  t, membro, casa, user, consultas, docs, notas,
  ambitoInicial = 'tudo', alvoInicial = null, onClose,
}) {
  const { deNome, aoNome, adultos, membros: MEMBROS } = useStore();
  const [ambito, setAmbito] = useState(ambitoInicial);
  const [aGuardar, setAGuardar] = useState(false);
  const [erro, setErro] = useState(null);
  const [feito, setFeito] = useState(null);
  // O documento a pré-visualizar, ou `null` (17/09/2026).
  const [aVer, setAVer] = useState(null);
  // Para quem se pode enviar: os outros adultos da casa, e só esses.
  //
  // Não é uma caixa de texto de propósito. Uma ficha clínica de uma criança
  // não se manda para um endereço escrito à pressa, e um erro de escrita aqui
  // é irreversível — o correio já saiu. A lista vem do quadro da casa, e quem
  // não estiver lá não recebe.
  const destinatarios = adultos
    .filter(n => n !== user && MEMBROS[n]?.email)
    .map(n => ({ nome: n, email: MEMBROS[n].email }));
  const [para, setPara] = useState(null);

  // As especialidades que esta ficha tem — não a lista de especialidades da
  // casa. Oferecer «Cardiologia» a quem nunca lá foi é oferecer um ficheiro
  // vazio.
  const especialidades = [...new Set(consultas.map(h => h.specialty))].sort();
  const aConsulta = consultas.find(h => h.id === alvoInicial);

  // Cada âmbito tem o SEU alvo, e lembra-se dele. Um alvo só, partilhado,
  // significava que escolher uma especialidade apagava a consulta escolhida
  // antes — e voltar atrás não a trazia de volta.
  const [alvos, setAlvos] = useState({
    consulta: alvoInicial && consultas.some(h => h.id === alvoInicial) ? alvoInicial : null,
    especialidade: null,
  });
  const alvoDe = (a) => alvos[a] || null;
  const alvo = ambito === 'tudo' ? null : alvoDe(ambito);

  const escolher = (novo) => {
    setErro(null); setFeito(null);
    setAmbito(novo);
  };
  const escolherAlvo = (a, v) => {
    setErro(null); setFeito(null);
    setAlvos(x => ({ ...x, [a]: x[a] === v ? null : v }));
  };

  const rotuloDaConsulta = (id) => {
    const h = consultas.find(x => x.id === id);
    if (!h) return '';
    return `${h.specialty} · ${dayLabel(h.day).replace('Hoje · ', '')}`;
  };

  const resumo = resumoDoAmbito(consultas, docs, ambito, alvo);
  // Duas coisas diferentes: não haver nada nesta ficha, e faltar dizer qual.
  // A segunda não é um beco — é o passo seguinte.
  const faltaEscolher = ambito !== 'tudo' && !alvo && consultas.length > 0;
  const nada = resumo.consultas === 0;

  // ⚠ Assíncrono: as IMAGENS dos documentos vão dentro do PDF (12/09/2026),
  // e ler cada ficheiro para `data:` URI leva o seu tempo. Com quem imprime e
  // o tema dele: a faixa do documento é o cabeçalho do esquema de quem o
  // tira, e o carimbo do canto diz o nome.
  const documento = async () => ({
    html: documentoDeSaude({ membro, casa, consultas, docs: await anexosComImagens(docs, lerComoDataURI),
      notas, ambito, alvo, hoje: TODAY_KEY, quemImprime: user, t }),
    nome: nomeDoFicheiro({ membro, ambito, alvo, dia: TODAY_KEY }),
  });

  const correr = async (accao) => {
    setAGuardar(true); setErro(null); setFeito(null);
    const r = await accao();
    setAGuardar(false);
    if (!r.ok) { setErro(r.motivo); return null; }
    return r;
  };

  // O documento lê as imagens dos anexos; se uma leitura rebentar, o botão não
  // pode ficar em «A preparar…» para sempre (revisão de 13/09/2026).
  const preparar = async () => {
    setAGuardar(true); setErro(null); setFeito(null);
    try {
      return await documento();
    } catch (e) {
      setAGuardar(false);
      setErro('Não foi possível preparar o documento. Tente outra vez.');
      return null;
    }
  };

  // ⚠ «Guardar como PDF» MOSTRA a ficha primeiro (17/09/2026). O documento
  // leva as imagens dos anexos e põe-se de pé com trabalho — o `preparar` é o
  // mesmo —, e a pré-visualização é a última altura em que ainda se fecha a
  // folha sem que os dados clínicos de um menor saiam da app.
  const guardar = async () => {
    const doc = await preparar();
    setAGuardar(false);
    if (!doc) return;
    setAVer({ nome: doc.nome, html: doc.html });
  };

  const enviar = async () => {
    if (!para) return;
    const doc = await preparar();
    if (!doc) return;
    const { html, nome } = doc;
    const r = await correr(() => enviarPorCorreio({
      nome, html, para: [para.email],
      assunto: `Ficha de saúde ${deNome(membro)} ${membro}`,
      // O corpo diz o que vai anexado e de que âmbito. Quem recebe abre o
      // correio semanas depois e tem de perceber o que aquilo é.
      corpo: `Segue em anexo ${ambito === 'tudo' ? 'a ficha de saúde completa'
        : ambito === 'especialidade' ? `o registo de ${alvo}`
        : 'o registo de uma consulta'} ${deNome(membro)} ${membro}, da casa ${casa}.`,
    }));
    if (r) setFeito(`Correio aberto para ${para.nome}. Falta carregar em enviar, na aplicação de correio.`);
  };

  return (
    <Sheet t={t} title="Exportar" sub={`Ficha ${deNome(membro)} ${membro} · casa ${casa}`}
      onClose={onClose}
      action={
        <View style={{ gap: S.md }}>
          {/* ⚠ `comum`, e o ACENTO mudou-se para dentro da pré-visualização
              (17/09/2026). Este botão já não tira nada de lado nenhum: prepara
              a ficha e mostra-a. Quem a tira é o «Exportar em PDF» de lá
              dentro, e é esse que leva a cor que promete consequências.
              Sem linha por baixo porque a folha já conta o que vai lá dentro,
              consulta a consulta e anexo a anexo, dois blocos acima. */}
          <Primary t={t} comum icon="printer"
            label={aGuardar ? 'A preparar…' : 'Guardar como PDF'}
            disabled={aGuardar || nada}
            onPress={guardar} />
          {destinatarios.length ? (
            <Pressable onPress={enviar} disabled={aGuardar || nada || !para}
              accessibilityRole="button"
              accessibilityLabel={para ? `Enviar por correio a ${para.nome}` : 'Enviar por correio'}
              style={({ pressed }) => ({ minHeight: 48, borderRadius: raioDoToque(t), borderWidth: 1,
                borderColor: t.border, alignItems: 'center', justifyContent: 'center',
                flexDirection: 'row', gap: 8,
                opacity: (aGuardar || nada || !para) ? 0.45 : (pressed ? 0.7 : 1) })}>
              <Icon name="mail" size={18} color={t.text2} />
              <Text style={{ fontFamily: FONT.display, fontSize: 15, fontWeight: '600', color: t.text2 }}>
                {para ? `Enviar ${aoNome(para.nome)}` : 'Escolha quem recebe'}
              </Text>
            </Pressable>
          ) : null}
        </View>
      }>
      <View style={{ gap: S.lg }}>
        <View style={{ gap: S.md }}>
          <Label t={t}>O que exportar</Label>
          <View style={{ gap: S.md }}>
            {/* Os três escolhem-se sempre. «Só uma consulta» estava apagada
                quando a folha abria pelo botão do topo — a opção existia, não
                se podia tocar, e não havia como dizer QUAL. Agora cada âmbito
                revela a sua escolha por baixo. */}
            {[
              ['consulta', 'Só uma consulta',
                alvoDe('consulta')
                  ? `${rotuloDaConsulta(alvoDe('consulta'))}`
                  : plural(consultas.length, 'consulta para escolher', 'consultas para escolher')],
              ['especialidade', 'Por especialidade',
                alvoDe('especialidade') || plural(especialidades.length, 'especialidade', 'especialidades')],
              ['tudo', 'Ficha completa',
                plural(consultas.length, 'consulta', 'consultas')],
            ].map(([chave, titulo, detalhe]) => (
              <Opcao key={chave} t={t} titulo={titulo} detalhe={detalhe}
                selected={ambito === chave}
                onPress={() => escolher(chave)} />
            ))}
          </View>
        </View>

        {ambito === 'consulta' ? (
          <View style={{ gap: S.md }}>
            <Label t={t}>Qual consulta</Label>
            {consultas.map(h => (
              <Opcao key={h.id} t={t} titulo={h.specialty}
                detalhe={[dayLabel(h.day).replace('Hoje · ', ''), h.doctor].filter(Boolean).join(' · ')}
                selected={alvo === h.id}
                onPress={() => escolherAlvo('consulta', h.id)} />
            ))}
          </View>
        ) : null}

        {/* ⚠ Um CAMPO, e não uma fila de pastilhas (25/09/2026, opção B de
            `design/escolher-corredor.dc.html`). As especialidades de uma casa
            crescem com o histórico de saúde, que é o dado que mais cresce nesta
            app — e esta fila ficava ao lado da folha de MARCAR consulta, que já
            tinha resolvido o mesmo problema com a mesma forma. Duas respostas
            diferentes à mesma pergunta, no mesmo módulo. */}
        {ambito === 'especialidade' ? (
          <CampoDeEscolha t={t} rotulo="Qual especialidade" titulo="Qual especialidade"
            sub="A área a exportar"
            iconeDoCampo="heartPulse"
            valor={alvo}
            opcoes={especialidades.map(e => ({ valor: e, titulo: e }))}
            aoEscolher={(e) => escolherAlvo('especialidade', e)}
            porEscolher="Escolher a especialidade"
            vazio="Sem especialidades nesta ficha."
            dicaVazia="Aparecem aqui assim que houver uma consulta marcada." />
        ) : null}

        {/* O que vai sair, em números, antes de sair. */}
        <View style={{ backgroundColor: t.subtle, borderWidth: 1, borderColor: t.border,
          borderRadius: raioDoCartao(t), padding: 14, gap: 4 }}>
          <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text1 }}>
            {faltaEscolher ? (ambito === 'consulta' ? 'Escolha qual consulta.' : 'Escolha qual especialidade.')
              : nada ? 'Nada a exportar neste âmbito.'
              : plural(resumo.consultas, 'consulta', 'consultas')}
          </Text>
          <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 18, color: t.text3 }}>
            {faltaEscolher ? 'A lista está aqui em cima.'
              : nada ? 'Esta ficha não tem consultas.'
              : resumo.anexos
                ? `${plural(resumo.anexos, 'documento do arquivo vai', 'documentos do arquivo vão')} no PDF, com a imagem de cada um quando a há.`
                : 'Sem documentos de arquivo neste âmbito.'}
          </Text>
        </View>

        {destinatarios.length ? (
          <View style={{ gap: S.md }}>
            <Label t={t}>Enviar a</Label>
            {/* A bola de cada pessoa, como nos filtros (15/09/2026). É como a
                app escolhe um membro em todo o lado; não havia razão para esta
                folha inventar outra. Tocar no escolhido tira-o. */}
            <EscolherPessoa t={t} membros={destinatarios.map(d => d.nome)} MEMBERS={MEMBROS}
              valor={para ? para.nome : null}
              onEscolher={(nome) => {
                setPara(p => (p && p.nome === nome ? null : destinatarios.find(d => d.nome === nome)));
                setErro(null); setFeito(null);
              }} />
            {para ? (
              <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.text3 }}>
                {para.email}
              </Text>
            ) : null}
          </View>
        ) : null}

        {/* Onde é que isto vai parar, dito antes de acontecer. É a única porta
            por onde dados de saúde saem da app, e quem a usa merece sabê-lo
            sem ter de deduzir.
            Este texto dizia «não é enviado para lado nenhum». Deixou de ser
            verdade no momento em que o envio passou a existir, e um aviso de
            privacidade desatualizado é pior do que nenhum. */}
        <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 18, color: t.text3 }}>
          O PDF fica no dispositivo. A aplicação não envia nada sozinha: enviar
          abre o correio com a mensagem pronta, e o envio fica do seu lado. Só
          aparecem aqui os adultos desta casa — e o correio não vai cifrado,
          como um postal.
        </Text>

        {erro ? <Tile t={t} kind="warn">{erro}</Tile> : null}
        {feito ? <Tile t={t} kind="info" icon="checkCircle">{feito}</Tile> : null}

        {aVer ? (
          <PreVisualizarPDF t={t} acento nome={aVer.nome} html={aVer.html}
            titulo="Ficha de Saúde" sub="É isto que sai da app"
            onFechar={() => setAVer(null)} />
        ) : null}
      </View>
    </Sheet>
  );
}
