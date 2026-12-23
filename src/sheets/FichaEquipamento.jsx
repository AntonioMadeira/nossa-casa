import React, { useState } from 'react';
import { View, Text, Pressable, Image, TextInput } from 'react-native';
import CampoData from '../CampoData';
import { useStore, VISIBILIDADES } from '../store';
import ConfirmShare from '../ConfirmShare';
import { TIPOS_DE_MANUTENCAO, quandoDaManutencao, linhaDaManutencao } from '../manutencao';
import { S, R, FONT, comAlfa, onChrome } from '../theme';
import { plural, warrantyDaysLeft, chaveDeDMY, dmyDeChave, TODAY_KEY } from '../format';
import { Label, Primary, NumField, Choice, raioDoCampo, raioDoToque, raioDaPeca, raioDoCartao } from '../ui';
import { useCompacto } from '../densidade';
import VerFotografia from '../VerFotografia';
import Icon from '../Icon';
import Sheet from '../Sheet';
import Confirm from '../Confirm';
import { documentoComTextoLido, nomeDoFicheiroComTexto } from '../exportar-texto-lido';
import { documentoDaFatura, nomeDoFicheiroDaFatura } from '../exportar-equipamento';
import { lerComoDataURI } from '../ler-imagem';
import PreVisualizarPDF from '../PreVisualizarPDF';
import { CATEGORIAS_DE_EQUIPAMENTO, categoriasDaCasa } from '../categorias-de-equipamento';
import CampoDeEscolha from '../CampoDeEscolha';
import { BotaoLigar } from './ContactosDaCasa';
import { FolhaDoDocumento, MiniaturaDoDocumento, TextoLido, abrirDocumento } from '../AnexarDocumento';
import { ehPDF, leituraDe, nomeNoServidor } from '../documentos';

// Estado da garantia: a mesma regra de três estados da lista, para a ficha e a
// lista nunca discordarem.
const estado = (t, dias, fim) => {
  if (dias <= 0) return { titulo: 'Fora de Garantia', tom: t.state.errTexto,
    cor: t.state.err, fundo: t.tileErr,
    linha: `Terminou há ${plural(Math.abs(dias), 'dia', 'dias')}${fim ? ` · terminou a ${fim}.` : '.'}` };
  if (dias <= 90) return { titulo: 'Garantia a Expirar', tom: t.state.warnDeep,
    cor: t.state.warn, fundo: t.tileWarn,
    linha: `Faltam ${plural(dias, 'dia', 'dias')}${fim ? ` · termina a ${fim}.` : '.'}` };
  return { titulo: 'Em Garantia', tom: t.state.okTexto,
    cor: t.state.okBorder, fundo: t.state.okBg,
    linha: `Faltam ${plural(dias, 'dia', 'dias')}${fim ? ` · termina a ${fim}.` : '.'}` };
};

// Os dois anexos que um equipamento leva. `campo` é onde a imagem fica guardada.
const ANEXOS = [
  { campo: 'fatura', icone: 'fileDone', titulo: 'Fatura de compra' },
  { campo: 'foto',   icone: 'camera',   titulo: 'Equipamento e n.º de série' },
];

// Quantas fotografias além da fatura e da chapa — o `maxSelect` do campo
// `equipamentos.fotos` no servidor.
const MAX_FOTOS = 6;

export default function FichaEquipamento({ t, equip, user = null, onClose }) {
  const { s: daCasa, editEquip, maisUmaFotoEquip, tirarFotoEquip, etiquetaDaFotoEquip, substituirFotoEquip,
          removeEquip, nomeDaCasa, pedirLeitura, esquecerLeitura, atualizarLeitura, contactosDaCasa, contactoDaCasa,
          manutencaoDe, agendarManutencao } = useStore();
  // A manutenção que se mostra: o próximo evento ligado a este equipamento que
  // quem olha pode ver, ou a antiga «a fazer até» (`src/manutencao.js`).
  const manutencao = manutencaoDe(equip, user);
  // A folha de escolher (14/12/2026): `{ campo }` para a fatura e a chapa,
  // `{ mais: true }` para acrescentar fotografias, `{ substituir: foto }`.
  const [aEscolher, setAEscolher] = useState(null);
  // A fotografia a ver em grande (06/12/2026): `{ uri, titulo, sub, campo }`
  // para a fatura e a chapa, ou `{ …, foto }` para uma das outras.
  const [aVerFoto, setAVerFoto] = useState(null);
  // A fotografia a tirar, à espera da confirmação.
  const [aTirar, setATirar] = useState(null);
  // A galeria das fotografias do equipamento (a chapa e as outras), aberta.
  const [galeria, setGaleria] = useState(false);
  // A fotografia cujo NOME se está a escrever (`{ k, foto }`), e o rascunho.
  const [aNomear, setANomear] = useState(null);
  const [rascunhoEtq, setRascunhoEtq] = useState('');
  const fotos = equip.fotos || [];
  // A lista da CASA, com recuo para as sementes — ver `categoriasDaCasa`.
  const categorias = categoriasDaCasa(daCasa.equipCats);
  const [remover, setRemover] = useState(false);
  // O rascunho da manutenção (23/12/2026): `{ tipo, day, time, visibilidade, notas }`.
  // Agendar cria um EVENTO ligado ao equipamento — entra na Agenda e na
  // Google Calendar —, ou altera o que já está à frente.
  const [manut, setManut] = useState(null);
  const [confirmarManut, setConfirmarManut] = useState(false);
  const abrirManutencao = () => {
    const ev = manutencao && manutencao.naAgenda ? manutencao.evento : null;
    const antiga = manutencao && !manutencao.naAgenda ? chaveDeDMY(manutencao.ate) : null;
    setManut({
      tipo: ev && TIPOS_DE_MANUTENCAO.includes(manutencao.tipo) ? manutencao.tipo : TIPOS_DE_MANUTENCAO[0],
      day: ev ? ev.day : (antiga && antiga >= TODAY_KEY ? antiga : ''),
      time: ev ? (ev.time || '') : '',
      visibilidade: ev ? (ev.visibilidade || 'familia') : 'familia',
      // A antiga trazia o que era preciso fazer num texto livre; passa a nota.
      notas: ev ? (manutencao.notas || '') : (equip.maint || ''),
    });
  };
  // A exportação da fatura: `null` parada, `'a preparar'`, ou a frase do fim.
  const [exportacao, setExportacao] = useState(null);
  const compacto = useCompacto();
  // A fatura a pré-visualizar, ou `null` (17/09/2026).
  const [aVer, setAVer] = useState(null);
  // O que se altera (15/09/2026 — «quando se faz editar, o título não tem
  // opção de alterar»): o nome, a categoria, o preço, a data de compra e o fim
  // da garantia, como a ficha do contrato. Um rascunho, e vai de uma vez no
  // «Guardar alterações»; as fotografias e a manutenção continuam a ir por
  // si — duas escritas à mesma linha no mesmo tique é a classe 27.
  const [form, setForm] = useState({
    name: equip.name || '', cat: equip.cat || CATEGORIAS_DE_EQUIPAMENTO[0],
    price: typeof equip.price === 'number' ? equip.price : null,
    bought: equip.bought || '', warrantyEnd: equip.warrantyEnd || '',
  });
  const precoAntes = typeof equip.price === 'number' ? equip.price : null;
  const mudou = form.name.trim() !== (equip.name || '')
    || form.cat !== (equip.cat || CATEGORIAS_DE_EQUIPAMENTO[0])
    || (form.price ?? null) !== precoAntes
    || form.bought !== (equip.bought || '')
    || form.warrantyEnd !== (equip.warrantyEnd || '');
  const guardar = () => {
    if (!form.name.trim() || !mudou) return;
    editEquip(equip.id, {
      name: form.name.trim(), cat: form.cat,
      // ⚠ `null`, e não 0: o preço por saber lê-se «—» na ficha e no PDF da
      // fatura (`typeof equip.price === 'number'`). A 0 passava a «0,00 €», que
      // é uma afirmação — a de que o equipamento não custou nada.
      price: form.price ?? null,
      bought: form.bought, warrantyEnd: form.warrantyEnd,
    });
    onClose();
  };

  const dias = warrantyDaysLeft(equip);
  const e = estado(t, dias, equip.warrantyEnd);

  // ⚠ Era `onPress={() => {}}`: um botão que prometia e não fazia, com a
  // fatura fotografada mesmo ao lado (13/09/2026). Sai um PDF pelo molde da app,
  // com a imagem dentro — o mesmo caminho da ficha de saúde.
  // ⚠ E desde 17/09/2026 MOSTRA a fatura antes de a exportar. A imagem
  // lê-se do disco e o documento monta-se — é o trabalho que o «a preparar…»
  // conta —, e só depois se vê. O «Exportar em PDF» está lá dentro.
  const exportarFatura = async () => {
    if (!equip.fatura || exportacao === 'a preparar') return;
    // Uma fatura em PDF (14/12/2026) já é o documento: abre-se como está, em
    // vez de se meter dentro de outro PDF como se fosse uma imagem.
    if (ehPDF(equip.fatura)) { abrirDocumento(equip.fatura); return; }
    setExportacao('a preparar');
    try {
      const imagem = await lerComoDataURI(equip.fatura);
      const html = documentoDaFatura({ equip, estado: e, imagem, casa: nomeDaCasa, hoje: TODAY_KEY, quemImprime: user, t,
        manutencao: manutencao ? linhaDaManutencao(manutencao) : '' });
      setExportacao(null);
      setAVer({ nome: nomeDoFicheiroDaFatura(equip, TODAY_KEY), html });
    } catch (err) {
      setExportacao('Não foi possível exportar a fatura. Tente outra vez.');
    }
  };

  // ⚠ Desde 14/12/2026 escolher abre a folha comum (`FolhaDoDocumento`):
  // Fotografar, Galeria e — só na fatura — PDF, com o «Ler o texto do
  // documento». Abria a galeria direto, e só a galeria.
  const escolherImagem = (campo) => setAEscolher({ campo });

  // Mais fotografias, várias de uma vez, até ao limite.
  const acrescentarFotos = () => {
    if (MAX_FOTOS - fotos.length <= 0) return;
    setAEscolher({ mais: true });
  };
  const escolhido = (uris, lerTexto) => {
    const a = aEscolher;
    if (!a || !uris.length) return;
    if (a.campo) editEquip(equip.id, { [a.campo]: uris[0], lerTexto });
    else if (a.substituir) substituirFotoEquip(equip.id, a.substituir, uris[0], lerTexto);
    else uris.slice(0, MAX_FOTOS - fotos.length).forEach(u => maisUmaFotoEquip(equip.id, u, '', false, lerTexto));
  };

  // O texto lido de um ficheiro do equipamento: a fatura e a chapa pelo nome
  // que está no endereço do servidor, as outras pelo nome que já trazem.
  const nomeDoFicheiro = (v) => (v && v.foto ? v.foto.nome : nomeNoServidor(v && v.uri));
  const leituraDoVisto = (v) => leituraDe(equip.textos, nomeDoFicheiro(v));
  const resumoDaLeitura = (uri) => {
    const l = leituraDe(equip.textos, nomeNoServidor(uri));
    return l.estado === 'lido' ? ' · texto lido' : l.estado === 'a-ler' ? ' · a ler o texto' : '';
  };

  // As fotografias do EQUIPAMENTO, por ordem: a chapa do n.º de série (o campo
  // `foto`) e as outras (`fotos`). É o que a linha empilha e a galeria mostra.
  const doEquip = [
    ...(equip.foto ? [{ uri: equip.foto, chapa: true, porSubir: !!equip.fotoPorSubir }] : []),
    ...fotos,
  ];
  const nDoEquip = doEquip.length;
  const linhaDaFoto = {
    flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 60,
    paddingVertical: S.sm, paddingLeft: S.sm, paddingRight: S.xs,
    borderRadius: raioDoCartao(t), borderWidth: 1, borderColor: t.border, backgroundColor: t.card,
  };
  const miniatura = { width: 48, height: 48, borderRadius: raioDaPeca(t), overflow: 'hidden',
    backgroundColor: t.subtle, borderWidth: 1, borderColor: t.border,
    alignItems: 'center', justifyContent: 'center' };
  const acaoDaLinha = { minHeight: 44, minWidth: 44, paddingHorizontal: S.md, justifyContent: 'center' };
  // ── A galeria, variante 5 «Barra de ações» (08/12/2026) ──────────────────
  // Duas casas por linha, quadradas. Cada fotografia leva por baixo UMA barra
  // translúcida com o nome e dois ícones — o lápis (dar nome) e a câmara
  // (substituir). A pedido: «o background da label e dos ícones deve ter
  // transparência» — a barra é o `chrome` a 62 %, e a fotografia vê-se por trás.
  // A barra e a fotografia são IRMÃS dentro da casa, e não uma dentro da outra:
  // tocar na fotografia abre-a em grande, tocar num ícone faz o dele (erro #6).
  // Tirar a fotografia faz-se na fotografia em grande, com o lixo do canto.
  const casa = { width: '48%', aspectRatio: 1, borderRadius: raioDoCartao(t), overflow: 'hidden' };
  // O nome da chapa: o que lhe deram, ou «N.º de série» até lhe darem outro.
  const chapaNome = equip.etiquetaDaChapa !== undefined ? equip.etiquetaDaChapa
    : ((equip.etiquetas || {}).foto !== undefined ? equip.etiquetas.foto : 'N.º de série');
  const casaVaga = { ...casa, borderWidth: 1, borderStyle: 'dashed', borderColor: t.titulo,
    backgroundColor: t.subtle };
  const FUNDO_DA_BARRA = comAlfa(t.chrome, 0.62);
  const icone44 = { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' };
  const emEdicao = (k) => !!aNomear && aNomear.k === k;
  const guardarNome = () => { etiquetaDaFotoEquip(equip.id, aNomear.foto, rascunhoEtq); setANomear(null); };
  const apagarNome = () => { etiquetaDaFotoEquip(equip.id, aNomear.foto, ''); setANomear(null); };
  const substituirOutra = (f) => setAEscolher({ substituir: f });
  // A barra de uma casa: o nome e o lápis (e a câmara, com fotografia); ou, a
  // escrever o nome, o campo, o lixo que APAGA O NOME e o visto que o guarda.
  const barraDaFoto = (k, foto, rotulo, legivel, onCamera) => (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, minHeight: 44,
      flexDirection: 'row', alignItems: 'center', paddingLeft: S.md, backgroundColor: FUNDO_DA_BARRA }}>
      {emEdicao(k) ? (
        <>
          <TextInput autoFocus value={rascunhoEtq} onChangeText={setRascunhoEtq} maxLength={40}
            placeholder="Nome" placeholderTextColor={onChrome(t.chrome)} onSubmitEditing={guardarNome}
            accessibilityLabel={`Nome da fotografia — ${legivel}`}
            style={{ flex: 1, minWidth: 0, minHeight: 44, fontFamily: FONT.ui, fontSize: 13, fontWeight: '700',
              color: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: onChrome(t.chrome), outlineStyle: 'none' }} />
          <Pressable onPress={apagarNome} accessibilityRole="button" accessibilityLabel={`Apagar o nome — ${legivel}`}
            style={({ pressed }) => ({ ...icone44, opacity: pressed ? 0.6 : 1 })}>
            <Icon name="trash" size={20} color="#FFFFFF" />
          </Pressable>
          <Pressable onPress={guardarNome} accessibilityRole="button" accessibilityLabel={`Guardar o nome — ${legivel}`}
            style={({ pressed }) => ({ ...icone44, borderRadius: raioDoToque(t), backgroundColor: comAlfa(t.actBg, 0.9),
              opacity: pressed ? 0.8 : 1 })}>
            <Icon name="check" size={20} color={t.actFg} />
          </Pressable>
        </>
      ) : (
        <>
          <Text numberOfLines={1} style={{ flex: 1, minWidth: 0, fontFamily: FONT.ui, fontSize: 13, fontWeight: '700',
            color: '#FFFFFF' }}>{rotulo}</Text>
          <Pressable onPress={() => { setANomear({ k, foto }); setRascunhoEtq(rotulo || ''); }}
            accessibilityRole="button" accessibilityLabel={`Dar nome — ${legivel}`}
            style={({ pressed }) => ({ ...icone44, opacity: pressed ? 0.6 : 1 })}>
            <Icon name="edit" size={19} color="#FFFFFF" />
          </Pressable>
          {onCamera ? (
            <Pressable onPress={onCamera} accessibilityRole="button" accessibilityLabel={`Substituir — ${legivel}`}
              style={({ pressed }) => ({ ...icone44, opacity: pressed ? 0.6 : 1 })}>
              <Icon name="camera" size={20} color="#FFFFFF" />
            </Pressable>
          ) : null}
        </>
      )}
    </View>
  );
  // O círculo da câmara de uma casa vazia.
  const camaraVazia = (
    <View style={{ width: 56, height: 56, borderRadius: R.pill, backgroundColor: t.actBg,
      alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="camera" size={22} color={t.titulo} />
    </View>
  );

  // Botão de ação: preenchido para a ação principal, contorno para as outras.
  const Acao = ({ label, icone, onPress, preenchido, perigo, desativado, porque, meio }) => {
    // ⚠ Dois tons, não um. O contorno e o ícone são objetos gráficos (3:1) e
    // levam a cor-base do estado ou o `titulo`; o RÓTULO é texto de 15 px e
    // leva o `xTexto` ou o `actFg` — «Remover equipamento» a #FF4D4F sobre a
    // folha dava 3,27, e o acento como texto dava 2,50 no escuro.
    const tomGrafico = perigo ? t.state.err : t.titulo;
    const tomTexto = perigo ? t.state.errTexto : t.actFg;
    return (
      <View style={{ gap: 4, ...(meio ? { flex: 1 } : {}) }}>
        <Pressable onPress={desativado ? undefined : onPress} disabled={!!desativado} accessibilityRole="button"
          accessibilityLabel={label} accessibilityState={{ disabled: !!desativado }}
          style={({ pressed }) => ({
            minHeight: 48, borderRadius: raioDoToque(t), borderWidth: 1, paddingHorizontal: S.sm,
            flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: S.sm,
            // ⚠ `actBg`/`actBrd`, os tokens do botão comum — e não o `infoBg`,
            // que é um tijolo OPACO e claro nos dois aspetos: no escuro o
            // `actFg` (clareado) por cima dele dava 2,23 (09/09/2026). O
            // `actFg` só é garantido sobre o `actBg`.
            backgroundColor: desativado ? t.subtle : preenchido ? t.actBg : t.surface,
            borderColor: desativado ? t.border : preenchido ? t.actBrd : tomGrafico,
            opacity: pressed ? 0.85 : 1,
          })}>
          <Icon name={icone} size={20} color={desativado ? t.text3 : tomGrafico} />
          {/* Duas linhas no máximo: lado a lado, «Agendar manutenção» a 15 px
              não cabe em 170 e partia para fora do botão. */}
          <Text numberOfLines={2} style={{ fontFamily: FONT.display, fontSize: meio ? 14 : 15, fontWeight: '700',
            textAlign: 'center', flexShrink: 1, color: desativado ? t.text3 : tomTexto }}>{label}</Text>
        </Pressable>
        {desativado && porque ? (
          <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.text3, textAlign: 'center' }}>
            {porque}
          </Text>
        ) : null}
      </View>
    );
  };

  return (
    <>
      <Sheet t={t} title={equip.name} sub={equip.cat} onClose={onClose}
        action={
          <View style={{ gap: S.md }}>
            {/* ⚠ O botão PRINCIPAL da folha vive aqui, no rodapé fixo — é a
                regra 9 do `a-coerencia-do-desenho`. Desde que a ficha ganhou
                campos (15/09/2026), o principal é «Guardar alterações», e ele
                estava no fim do corpo, só visível depois de rolar cinco
                campos; o rodapé levava as três ações secundárias.
                O «Remover equipamento» desceu para o fim do corpo, separado
                por uma régua — é onde as folhas de gerir o têm (o artigo, a
                meta, a conta fixa, a tarefa): quem vem mudar o nome não passa
                pelo apagar a caminho. */}
            {/* ⚠ No desktop (22/12/2026, opção C de
                `design/rodape-ficha-equipamento.dc.html`): os três numa fila,
                um terço cada e da mesma altura. O «Guardar» compacto encostava
                à esquerda por cima de dois botões a meias — dois tamanhos e
                duas grelhas na mesma zona. No telemóvel fica como estava. */}
            {compacto ? null : (
              <Primary comum t={t} label="Guardar alterações"
                sub={!form.name.trim() ? 'Escreva o nome do equipamento' : !mudou ? 'Nada mudou' : 'A ficha fica como escreveu'}
                disabled={!form.name.trim() || !mudou} onPress={guardar} />
            )}
            {/* Lado a lado, como «Exportar» e «Marcar» na ficha de saúde — o
                dono da casa (13/09/2026): «botões lado a lado (agendar e
                exportar) em todos os ecrãs que tiverem estes dois». */}
            <View style={{ flexDirection: 'row', gap: S.md, alignItems: 'flex-start' }}>
              <Acao meio preenchido label="Agendar manutenção" icone="calendar"
                onPress={abrirManutencao} />
              <Acao meio label={exportacao === 'a preparar' ? 'A preparar…' : ehPDF(equip.fatura) ? 'Abrir fatura' : 'Exportar fatura'} icone="printer"
                desativado={!equip.fatura || exportacao === 'a preparar'}
                porque={!equip.fatura ? 'Ainda não há fatura para exportar.' : null}
                onPress={exportarFatura} />
              {compacto ? (
                <View style={{ flex: 1 }}>
                  <Primary comum largo t={t} label="Guardar alterações"
                    sub={!form.name.trim() ? 'Escreva o nome do equipamento' : !mudou ? 'Nada mudou' : 'A ficha fica como escreveu'}
                    disabled={!form.name.trim() || !mudou} onPress={guardar} />
                </View>
              ) : null}
            </View>
            {exportacao && exportacao !== 'a preparar' ? (
              <Text style={{ fontFamily: FONT.ui, fontSize: 12, lineHeight: 18, textAlign: 'center',
                color: /^PDF pronto/.test(exportacao) ? t.state.okTexto : t.state.errTexto }}>{exportacao}</Text>
            ) : null}
          </View>
        }>

        {/* Garantia */}
        <View style={{ borderRadius: raioDoCartao(t), borderWidth: 1, borderColor: e.cor,
          backgroundColor: e.fundo, padding: 16, gap: S.sm }}>
          <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.slate }}>
            Garantia
          </Text>
          <Text style={{ fontFamily: FONT.display, fontSize: 22, fontWeight: '500', color: e.tom }}>
            {e.titulo}
          </Text>
          <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>{e.linha}</Text>
        </View>

        {/* ── Fotografias — opção D de design/fotografias-do-equipamento.dc.html ──
            (06/12/2026). DUAS linhas, sempre: a fatura, que tem o PDF; e o
            EQUIPAMENTO, que junta a chapa do n.º de série e as outras
            fotografias — empilhadas na miniatura — e abre a galeria, onde se
            veem, se acrescentam e se tiram. Antes havia uma terceira secção,
            «Mais fotografias», e a fotografia do aparelho tinha dois sítios. */}
        <View>
          <Label t={t}>Fotografias</Label>
          <View style={{ gap: S.md, marginTop: S.sm }}>
            {ANEXOS.filter(a => a.campo === 'fatura').map(a => {
              const uri = equip[a.campo];
              const porSubir = uri && equip[`${a.campo}PorSubir`];
              return (
                // ⚠ DOIS toques e não um: a miniatura MOSTRA e o
                // «Adicionar»/«Substituir» ESCOLHE, e a linha em si não se toca
                // (erro #6 do CLAUDE.md — nada tocável dentro de uma linha tocável).
                <View key={a.campo} style={linhaDaFoto}>
                  <Pressable onPress={() => (uri
                      ? setAVerFoto({ uri, titulo: a.titulo, sub: equip.name, campo: a.campo })
                      : escolherImagem(a.campo))}
                    accessibilityRole="button"
                    accessibilityLabel={uri ? `Ver — ${a.titulo}` : `Adicionar — ${a.titulo}`}
                    style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
                    <MiniaturaDoDocumento t={t} uri={uri} vazio={a.icone} />
                  </Pressable>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text1 }}>{a.titulo}</Text>
                    {/* «Só neste aparelho» enquanto não subiu ao servidor — a
                        verdade sobre onde a fotografia está. */}
                    <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: porSubir ? t.state.warnTexto : t.text3 }}>
                      {uri ? (porSubir ? 'Só neste aparelho · por subir' : `Toque para ver${resumoDaLeitura(uri)}`) : 'Por adicionar'}
                    </Text>
                  </View>
                  <Pressable onPress={() => escolherImagem(a.campo)} accessibilityRole="button"
                    accessibilityLabel={`${uri ? 'Substituir' : 'Adicionar'} — ${a.titulo}`}
                    style={({ pressed }) => ({ ...acaoDaLinha, opacity: pressed ? 0.7 : 1 })}>
                    <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.actFg }}>
                      {uri ? 'Substituir' : 'Adicionar'}
                    </Text>
                  </Pressable>
                  {/* Sem lixo nesta linha (06/12/2026: «remove deste ecrã») — a
                      fatura tira-se com o lixo da fotografia aberta em grande. */}
                </View>
              );
            })}

            {/* O equipamento: a chapa e as outras, empilhadas; abre a galeria. */}
            <View style={linhaDaFoto}>
              <Pressable onPress={() => setGaleria(true)} accessibilityRole="button"
                accessibilityLabel={nDoEquip ? `Ver as fotografias do equipamento (${nDoEquip})` : 'Adicionar — fotografias do equipamento'}
                style={({ pressed }) => ({ minWidth: 48, height: 48, flexDirection: 'row', alignItems: 'center',
                  opacity: pressed ? 0.8 : 1 })}>
                {nDoEquip ? (
                  <>
                    {doEquip.slice(0, 2).map((f, k) => (
                      <View key={k} style={{ width: 40, height: 40, borderRadius: raioDaPeca(t), overflow: 'hidden',
                        marginLeft: k ? -14 : 0, borderWidth: 2, borderColor: t.surface, backgroundColor: t.subtle }}>
                        <Image source={{ uri: f.uri }} style={{ width: '100%', height: '100%' }} />
                      </View>
                    ))}
                    {nDoEquip > 2 ? (
                      <View style={{ width: 40, height: 40, borderRadius: raioDaPeca(t), marginLeft: -14,
                        borderWidth: 2, borderColor: t.surface, backgroundColor: t.subtle,
                        alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '700', color: t.text1 }}>
                          +{nDoEquip - 2}
                        </Text>
                      </View>
                    ) : null}
                  </>
                ) : (
                  <View style={miniatura}><Icon name="camera" size={20} color={t.text3} /></View>
                )}
              </Pressable>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text1 }}>Equipamento</Text>
                <Text style={{ fontFamily: FONT.ui, fontSize: 12,
                  color: doEquip.some(f => f.porSubir) ? t.state.warnTexto : t.text3 }}>
                  {nDoEquip
                    ? `${plural(nDoEquip, 'fotografia', 'fotografias')} · ${equip.foto ? 'com' : 'sem'} o n.º de série`
                      + (doEquip.some(f => f.porSubir) ? ' · por subir' : '')
                    : 'Por adicionar'}
                </Text>
              </View>
              <Pressable onPress={() => setGaleria(true)} accessibilityRole="button"
                accessibilityLabel={nDoEquip ? 'Ver todas as fotografias do equipamento' : 'Adicionar fotografias do equipamento'}
                style={({ pressed }) => ({ ...acaoDaLinha, opacity: pressed ? 0.7 : 1 })}>
                <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.actFg }}>
                  {nDoEquip ? 'Ver todas' : 'Adicionar'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* ── Alterar ──────────────────────────────────────────────────────
            Era um cartão só de leitura com o preço e a data de compra; agora
            são os campos da folha de registar, preenchidos com o que está. A
            loja fica de fora de propósito, como estava. */}
        <View style={{ gap: S.sm }}>
          <Label t={t}>Nome</Label>
          <TextInput accessibilityLabel="Nome do equipamento"
            value={form.name}
            onChangeText={(v) => setForm(f => ({ ...f, name: v }))}
            placeholder="Ex: Frigorífico LG"
            placeholderTextColor={t.text3}
            maxLength={60}
            style={{ minHeight: 44, paddingHorizontal: S.md, fontFamily: FONT.body, fontSize: 15,
              color: t.text2, borderRadius: raioDoCampo(t), borderWidth: 1, borderColor: t.border,
              backgroundColor: t.card }} />
        </View>

        {/* ⚠ A lista da CASA e um CAMPO (26/09/2026) — ver o comentário mais
            longo no ecrã dos Equipamentos, que é a outra metade deste campo. */}
        <CampoDeEscolha t={t} rotulo="Categoria" titulo="Categoria"
          sub="Para agrupar os equipamentos da casa"
          iconeDoCampo="houseGear"
          valor={form.cat}
          opcoes={categorias.map(c => ({ valor: c, titulo: c }))}
          aoEscolher={(c) => setForm(f => ({ ...f, cat: c }))}
          vazio="Esta casa ainda não tem categorias." />

        {/* O preço e a data de compra, lado a lado — e por baixo o fim da
            garantia, que é o que se lê na caixa lá em cima (15/09/2026, opção E
            de `design/formularios-das-folhas.dc.html`). Eram três blocos de
            largura inteira, um por baixo do outro. */}
        <View style={{ flexDirection: 'row', gap: S.md, alignItems: 'flex-start' }}>
          <View style={{ flex: 1, minWidth: 0, gap: S.sm }}>
            <Label t={t}>Preço</Label>
            {/* `compacto`: em meia linha não há largura para o «−» e o «+» sem
                descer dos 44 px. Vazio é «não se sabe», e lê-se «—». */}
            <NumField t={t} compacto vazio value={form.price} step={10} min={0} max={99999}
              rotulo="Preço de compra em euros" placeholder="—"
              onChange={(v) => setForm(f => ({ ...f, price: v }))} />
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: S.sm }}>
            <Label t={t}>Comprado a</Label>
            {/* Uma compra não é no futuro. */}
            <CampoData t={t} valor={chaveDeDMY(form.bought)} maximo={TODAY_KEY}
              onChange={(k) => setForm(f => ({ ...f, bought: k ? dmyDeChave(k) : '' }))} />
          </View>
        </View>

        <View style={{ gap: S.sm }}>
          <Label t={t}>Fim da garantia</Label>
          <CampoData t={t} valor={chaveDeDMY(form.warrantyEnd)}
            onChange={(k) => setForm(f => ({ ...f, warrantyEnd: k ? dmyDeChave(k) : '' }))} />
        </View>

        {/* O contacto de assistência (21/12/2026): um dos contactos da casa, e
            «Ligar» ao lado quando tem telefone. */}
        {(() => {
          const lista = contactosDaCasa ? contactosDaCasa() : [];
          const escolhido = contactoDaCasa ? contactoDaCasa(equip.contacto) : null;
          return (
            // O rótulo é o do CampoDeEscolha, e o «Ligar» encosta-se ao fundo
            // da linha para ficar ao nível da caixa e não do rótulo.
            <View>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: S.sm }}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <CampoDeEscolha t={t} rotulo="Contacto" titulo="Contacto" sub={`Quem chamar para ${equip.name}`}
                    valor={escolhido ? escolhido.id : ''} porEscolher="Nenhum"
                    vazio="Ainda não há contactos. Escrevem-se em Gestão da Casa › Contactos."
                    opcoes={[{ valor: '', titulo: 'Nenhum' },
                      ...lista.map(c => ({ valor: c.id, titulo: c.nome, sub: [c.papel, c.telefone].filter(Boolean).join(' · ') }))]}
                    aoEscolher={(v) => editEquip(equip.id, { contacto: v || null })} />
                </View>
                {escolhido ? <BotaoLigar t={t} contacto={escolhido} comTexto /> : null}
              </View>
            </View>
          );
        })()}

        {/* Manutenção marcada, se houver — lida do evento da Agenda, que é
            onde ela vive (23/12/2026); ou a antiga, «a fazer até». */}
        {manutencao ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
            <Icon name="refresh" size={20} color={t.slate} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text2 }}>{manutencao.tipo}</Text>
              <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.text3 }}>
                {quandoDaManutencao(manutencao)}
              </Text>
              {manutencao.naAgenda && manutencao.notas ? (
                <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 17, color: t.text3 }}>
                  {manutencao.notas}
                </Text>
              ) : null}
            </View>
          </View>
        ) : null}

        {/* ── Remover ─────────────────────────────────────────────────────
            Em baixo, depois de tudo o que se ajusta, e separado por uma
            régua — a mesma ordem das folhas de gerir o artigo, a meta, a
            conta fixa e a tarefa. */}
        <View style={{ height: 1, backgroundColor: t.divider }} />
        <Acao perigo label="Remover equipamento" icone="trash" onPress={() => setRemover(true)} />
      </Sheet>

      {/* A galeria do equipamento: a chapa do n.º de série primeiro — com a
          sua marca, ou uma casa vazia para a pôr —, as outras a seguir, e uma
          casa «+» enquanto couberem. Tocar numa abre-a em grande. */}
      {/* A galeria do equipamento: a chapa primeiro — com o seu nome, ou uma
          casa vazia para a pôr —, as outras a seguir, e uma casa «Fotografia»
          enquanto couberem. Tocar numa fotografia abre-a em grande. */}
      {galeria ? (
        <Sheet t={t} title="Fotografias do Equipamento" sub={equip.name}
          onClose={() => { setGaleria(false); setANomear(null); }}>
          <Text style={{ fontFamily: FONT.ui, fontSize: 12, lineHeight: 18, color: t.text3 }}>
            A chapa com o n.º de série e até {MAX_FOTOS} fotografias mais. O lápis dá nome a cada uma, a
            câmara substitui-a; para a tirar, abra-a.
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.md }}>
            {equip.foto ? (
              <View style={{ ...casa, borderWidth: equip.fotoPorSubir ? 2 : 1,
                borderColor: equip.fotoPorSubir ? t.state.warn : t.border, backgroundColor: t.subtle }}>
                <Pressable onPress={() => setAVerFoto({ uri: equip.foto, titulo: chapaNome || 'Chapa', sub: equip.name, campo: 'foto' })}
                  accessibilityRole="button" accessibilityLabel={`Ver — ${chapaNome || 'chapa'}`}
                  style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
                  <Image source={{ uri: equip.foto }} style={{ width: '100%', height: '100%' }} />
                </Pressable>
                {barraDaFoto('foto', 'foto', chapaNome, chapaNome || 'chapa',
                  () => escolherImagem('foto'))}
              </View>
            ) : (
              <View style={casaVaga}>
                <Pressable onPress={() => escolherImagem('foto')} accessibilityRole="button"
                  accessibilityLabel={`Adicionar — ${chapaNome || 'chapa'}`}
                  style={({ pressed }) => ({ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                    alignItems: 'center', justifyContent: 'center', gap: S.md, opacity: pressed ? 0.7 : 1 })}>
                  {camaraVazia}
                  <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.text2 }}>
                    {chapaNome || 'Fotografia'}
                  </Text>
                </Pressable>
                {/* O lápis da casa vazia: dar nome à chapa antes de a fotografar. */}
                {emEdicao('foto') ? barraDaFoto('foto', 'foto', chapaNome, 'chapa') : (
                  <Pressable onPress={() => { setANomear({ k: 'foto', foto: 'foto' }); setRascunhoEtq(chapaNome || ''); }}
                    accessibilityRole="button" accessibilityLabel="Dar nome — chapa"
                    style={({ pressed }) => ({ ...icone44, position: 'absolute', top: S.sm, right: S.sm,
                      borderRadius: raioDoToque(t), backgroundColor: comAlfa(t.surface, 0.7), borderWidth: 1,
                      borderColor: comAlfa(t.border, 0.6), opacity: pressed ? 0.7 : 1 })}>
                    <Icon name="edit" size={19} color={t.text2} />
                  </Pressable>
                )}
              </View>
            )}
            {fotos.map((f, i) => {
              const k = f.nome || f.chave;
              const legivel = f.etiqueta || `fotografia ${i + 1}`;
              return (
                <View key={k} style={{ ...casa, borderWidth: f.porSubir ? 2 : 1,
                  borderColor: f.porSubir ? t.state.warn : t.border, backgroundColor: t.subtle }}>
                  <Pressable
                    onPress={() => setAVerFoto({ uri: f.uri, foto: f,
                      titulo: f.etiqueta || `Fotografia ${i + 1} de ${fotos.length}`,
                      sub: f.porSubir ? 'Só neste aparelho · por subir' : equip.name })}
                    accessibilityRole="button" accessibilityLabel={`Ver a fotografia ${i + 1} de ${fotos.length}`}
                    style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
                    <Image source={{ uri: f.uri }} style={{ width: '100%', height: '100%' }} />
                  </Pressable>
                  {barraDaFoto(k, f, f.etiqueta, legivel, () => substituirOutra(f))}
                </View>
              );
            })}
            {fotos.length < MAX_FOTOS ? (
              <Pressable onPress={acrescentarFotos} accessibilityRole="button" accessibilityLabel="Acrescentar fotografias"
                style={({ pressed }) => ({ ...casaVaga, alignItems: 'center', justifyContent: 'center', gap: S.md,
                  opacity: pressed ? 0.7 : 1 })}>
                {camaraVazia}
                <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.text2 }}>Fotografia</Text>
              </Pressable>
            ) : null}
          </View>
          {fotos.length >= MAX_FOTOS ? (
            <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>
              Chegou às {MAX_FOTOS} fotografias mais. Para pôr outra, tire uma primeiro.
            </Text>
          ) : null}
        </Sheet>
      ) : null}

      {/* Uma fotografia em grande. A fatura e a chapa substituem-se lá; as
          outras tiram-se — com confirmação, porque saem do servidor. */}
      {aVerFoto ? (
        <VerFotografia t={t} uri={aVerFoto.uri} titulo={aVerFoto.titulo} sub={aVerFoto.sub}
          onFechar={() => setAVerFoto(null)}
          // O lixo fica sobre a fotografia, em todas (06/12/2026).
          onTirar={() => setATirar(aVerFoto.foto ? aVerFoto.foto
            : { campo: aVerFoto.campo, titulo: aVerFoto.campo === 'fatura' ? 'Fatura de compra' : 'chapa do n.º de série' })}
          acao={aVerFoto.foto ? null
            : <Acao preenchido label="Substituir" icone="camera"
                onPress={() => { const c = aVerFoto.campo; setAVerFoto(null); escolherImagem(c); }} />}>
          {/* O texto lido (14/12/2026) — por baixo da fotografia ou do PDF. */}
          <TextoLido t={t} leitura={leituraDoVisto(aVerFoto)}
            porSubir={aVerFoto.foto ? aVerFoto.foto.porSubir : !!equip[`${aVerFoto.campo}PorSubir`]}
            onLer={() => pedirLeitura({ colecao: 'equipamentos', id: equip.id, nome: nomeDoFicheiro(aVerFoto) })}
            onApagar={() => esquecerLeitura({ colecao: 'equipamentos', id: equip.id, nome: nomeDoFicheiro(aVerFoto) })}
            onAtualizar={() => atualizarLeitura({ colecao: 'equipamentos', id: equip.id })}
            uri={aVerFoto.uri}
            onExportar={async () => {
              // O texto lido no molde da ficha médica (14/12/2026), e pela
              // mesma pré-visualização da fatura.
              const leitura = leituraDoVisto(aVerFoto);
              setAVer({
                titulo: 'O PDF com o texto lido',
                nome: nomeDoFicheiroComTexto(`${aVerFoto.titulo} ${equip.name}`, TODAY_KEY),
                html: documentoComTextoLido({
                  titulo: `${aVerFoto.titulo} · ${equip.name}`,
                  sobre: equip.cat || '',
                  legenda: aVerFoto.titulo,
                  imagem: ehPDF(aVerFoto.uri) ? null : await lerComoDataURI(aVerFoto.uri),
                  ehPdf: ehPDF(aVerFoto.uri), texto: leitura && leitura.texto,
                  casa: nomeDaCasa, hoje: TODAY_KEY, quemImprime: user, t,
                }),
              });
            }} />
        </VerFotografia>
      ) : null}

      {/* Escolher a fatura, a chapa ou mais fotografias (14/12/2026). */}
      {aEscolher ? (
        <FolhaDoDocumento t={t}
          titulo={aEscolher.campo === 'fatura' ? 'Fatura de Compra' : aEscolher.campo === 'foto' ? 'Chapa do N.º de Série'
            : aEscolher.substituir ? 'Substituir Fotografia' : 'Mais Fotografias'}
          sub={equip.name}
          aceitaPDF={aEscolher.campo === 'fatura'}
          varios={!!aEscolher.mais} limite={aEscolher.mais ? Math.max(1, MAX_FOTOS - fotos.length) : 1}
          onEscolhido={escolhido} onClose={() => setAEscolher(null)} />
      ) : null}

      {aTirar ? (
        <Confirm t={t} destructive icon="trash"
          title={aTirar.campo ? `Tirar a ${aTirar.titulo.toLowerCase()}?` : 'Tirar esta fotografia?'}
          message={aTirar.porSubir
            ? 'Ainda só estava neste aparelho, e sai daqui.'
            : `Sai da ficha de ${equip.name} em todos os aparelhos da casa.`}
          confirmLabel="Tirar"
          onCancel={() => setATirar(null)}
          onConfirm={() => {
            // A fatura e a chapa limpam-se no seu campo; as outras saem da lista.
            if (aTirar.campo) editEquip(equip.id, { [aTirar.campo]: null });
            else tirarFotoEquip(equip.id, aTirar);
            setATirar(null); setAVerFoto(null);
          }} />
      ) : null}

      {/* A fatura, antes de sair: vê-se a página e só depois se exporta. */}
      {aVer ? (
        <PreVisualizarPDF t={t} nome={aVer.nome} html={aVer.html}
          titulo={aVer.titulo || 'Fatura'} sub={equip.name} onFechar={() => setAVer(null)} />
      ) : null}

      {/* Agendar manutenção (23/12/2026, ecrã 24 da especificação; opção B de
          design/manutencao-na-agenda.dc.html). Cria um evento ligado ao
          equipamento: entra na Agenda como «Revisão · Caldeira» e, como tudo
          o que se agenda, na Google Calendar. */}
      {manut ? (
        <Sheet t={t} title="Agendar Manutenção" sub={equip.name} onClose={() => setManut(null)}
          action={<Primary t={t} comum label="Agendar" disabled={!manut.day}
            onPress={() => setConfirmarManut(true)} />}>
          <View style={{ gap: S.sm }}>
            <Label t={t}>Tipo de intervenção</Label>
            <View style={{ flexDirection: 'row', gap: S.sm }}>
              {TIPOS_DE_MANUTENCAO.map(tipo => (
                <View key={tipo} style={{ flex: 1 }}>
                  <Choice t={t} label={tipo} selected={manut.tipo === tipo}
                    onPress={() => setManut(m => ({ ...m, tipo }))} />
                </View>
              ))}
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: S.md, alignItems: 'flex-start' }}>
            <View style={{ flex: 2, minWidth: 0, gap: S.sm }}>
              <Label t={t}>Dia</Label>
              {/* Uma manutenção é no futuro. */}
              <CampoData t={t} valor={manut.day} minimo={TODAY_KEY}
                onChange={(k) => setManut(m => ({ ...m, day: k }))} />
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: S.sm }}>
              <Label t={t}>Hora</Label>
              <TextInput accessibilityLabel="Hora da manutenção" value={manut.time}
                onChangeText={(v) => setManut(m => ({ ...m, time: v }))}
                placeholder="HH:MM" placeholderTextColor={t.text3} keyboardType="decimal-pad"
                style={{ minHeight: 44, paddingHorizontal: S.sm, fontFamily: FONT.body, textAlign: 'center',
                  fontSize: 15, color: t.text2, borderRadius: raioDoCampo(t), borderWidth: 1, borderColor: t.border,
                  backgroundColor: t.card }} />
            </View>
          </View>
          <View style={{ gap: S.sm }}>
            <Label t={t}>Notas (opcional)</Label>
            <TextInput accessibilityLabel="Notas da manutenção" value={manut.notas}
              onChangeText={(v) => setManut(m => ({ ...m, notas: v }))}
              placeholder="Ex: técnico da marca, trazer o livrete" placeholderTextColor={t.text3}
              style={{ minHeight: 44, paddingHorizontal: S.md, fontFamily: FONT.body, fontSize: 15,
                color: t.text2, borderRadius: raioDoCampo(t), borderWidth: 1, borderColor: t.border,
                backgroundColor: t.card }} />
          </View>
          <View style={{ gap: S.sm }}>
            <Label t={t}>Quem vê</Label>
            <View style={{ flexDirection: 'row', gap: S.sm }}>
              {VISIBILIDADES.map(v => (
                <View key={v.chave} style={{ flex: 1 }}>
                  <Choice t={t} label={v.rotulo} selected={manut.visibilidade === v.chave}
                    onPress={() => setManut(m => ({ ...m, visibilidade: v.chave }))} />
                </View>
              ))}
            </View>
          </View>
          <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 18, color: t.text3 }}>
            Entra na Agenda como «{manut.tipo} · {equip.name}», e na agenda da Google de quem a tiver ligada.
          </Text>
        </Sheet>
      ) : null}

      {/* A visibilidade INTEIRA, como em qualquer evento — e só depois grava. */}
      {manut && confirmarManut ? (
        <ConfirmShare t={t} visibilidade={manut.visibilidade}
          onConfirm={() => {
            agendarManutencao(equip.id, manut, user);
            setConfirmarManut(false);
            setManut(null);
          }}
          onCancel={() => setConfirmarManut(false)} />
      ) : null}

      {/* Remover — não se desfaz, portanto confirma-se */}
      {remover ? (
        <Confirm t={t} destructive icon="trash"
          title="Remover equipamento?"
          message={`${equip.name} sai da lista, e com ele a garantia e a manutenção que lhe estão marcadas.`}
          confirmLabel="Remover"
          onCancel={() => setRemover(false)}
          onConfirm={() => { removeEquip(equip.id); setRemover(false); onClose(); }} />
      ) : null}
    </>
  );
}
