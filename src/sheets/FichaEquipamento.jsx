import React, { useState } from 'react';
import { View, Text, Pressable, Image, TextInput } from 'react-native';
import CampoData from '../CampoData';
import * as ImagePicker from 'expo-image-picker';
import { useStore } from '../store';
import { S, R, FONT } from '../theme';
import { plural, warrantyDaysLeft, chaveDeDMY, dmyDeChave, TODAY_KEY } from '../format';
import { Label, Primary, NumField } from '../ui';
import VerFotografia from '../VerFotografia';
import Icon from '../Icon';
import Sheet from '../Sheet';
import Confirm from '../Confirm';
import { documentoDaFatura, nomeDoFicheiroDaFatura } from '../exportar-equipamento';
import { lerComoDataURI } from '../ler-imagem';
import PreVisualizarPDF from '../PreVisualizarPDF';
import { CATEGORIAS_DE_EQUIPAMENTO, categoriasDaCasa } from '../categorias-de-equipamento';
import CampoDeEscolha from '../CampoDeEscolha';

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
  const { s: daCasa, editEquip, maisUmaFotoEquip, tirarFotoEquip, removeEquip, nomeDaCasa } = useStore();
  // A fotografia a ver em grande (06/12/2026): `{ uri, titulo, sub, campo }`
  // para a fatura e a chapa, ou `{ …, foto }` para uma das outras.
  const [aVerFoto, setAVerFoto] = useState(null);
  // A fotografia a tirar, à espera da confirmação.
  const [aTirar, setATirar] = useState(null);
  // A galeria das fotografias do equipamento (a chapa e as outras), aberta.
  const [galeria, setGaleria] = useState(false);
  const fotos = equip.fotos || [];
  // A lista da CASA, com recuo para as sementes — ver `categoriasDaCasa`.
  const categorias = categoriasDaCasa(daCasa.equipCats);
  const [remover, setRemover] = useState(false);
  const [manut, setManut] = useState(null);   // rascunho da manutenção
  // A exportação da fatura: `null` parada, `'a preparar'`, ou a frase do fim.
  const [exportacao, setExportacao] = useState(null);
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
    setExportacao('a preparar');
    try {
      const imagem = await lerComoDataURI(equip.fatura);
      const html = documentoDaFatura({ equip, estado: e, imagem, casa: nomeDaCasa, hoje: TODAY_KEY, quemImprime: user, t });
      setExportacao(null);
      setAVer({ nome: nomeDoFicheiroDaFatura(equip, TODAY_KEY), html });
    } catch (err) {
      setExportacao('Não foi possível exportar a fatura. Tente outra vez.');
    }
  };

  const escolherImagem = async (campo) => {
    const r = await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });
    if (!r.canceled && r.assets && r.assets[0]) editEquip(equip.id, { [campo]: r.assets[0].uri });
  };

  // Mais fotografias, várias de uma vez, até ao limite.
  const acrescentarFotos = async () => {
    const cabem = MAX_FOTOS - fotos.length;
    if (cabem <= 0) return;
    const r = await ImagePicker.launchImageLibraryAsync({ quality: 0.7,
      allowsMultipleSelection: true, selectionLimit: cabem });
    if (r.canceled || !r.assets) return;
    r.assets.slice(0, cabem).forEach(a => maisUmaFotoEquip(equip.id, a.uri));
  };

  // As fotografias do EQUIPAMENTO, por ordem: a chapa do n.º de série (o campo
  // `foto`) e as outras (`fotos`). É o que a linha empilha e a galeria mostra.
  const doEquip = [
    ...(equip.foto ? [{ uri: equip.foto, chapa: true, porSubir: !!equip.fotoPorSubir }] : []),
    ...fotos,
  ];
  const nDoEquip = doEquip.length;
  const linhaDaFoto = {
    flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60,
    paddingVertical: S.sm, paddingLeft: S.sm, paddingRight: S.xs,
    borderRadius: R.card, borderWidth: 1, borderColor: t.border, backgroundColor: t.card,
  };
  const miniatura = { width: 48, height: 48, borderRadius: R.row, overflow: 'hidden',
    backgroundColor: t.subtle, borderWidth: 1, borderColor: t.border,
    alignItems: 'center', justifyContent: 'center' };
  const acaoDaLinha = { minHeight: 44, minWidth: 44, paddingHorizontal: S.md, justifyContent: 'center' };
  // O caixote do lixo de cada fotografia (06/12/2026): um alvo PRÓPRIO de 44,
  // ao lado ou por baixo da fotografia — nunca por cima dela, que já é tocável
  // e abre-a em grande (erro #6 do CLAUDE.md). O ícone é um objeto gráfico, e
  // leva a cor-base do perigo, como o «Remover equipamento».
  const lixo = { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' };
  // Uma casa da galeria: 100 de lado, três por linha na folha.
  const CASA = 100;
  const casaVaga = { width: CASA, height: CASA, borderRadius: R.row, borderWidth: 1, borderStyle: 'dashed',
    borderColor: t.titulo, alignItems: 'center', justifyContent: 'center', gap: S.xs, padding: S.xs };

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
            minHeight: 48, borderRadius: R.row, borderWidth: 1, paddingHorizontal: S.sm,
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
            <Primary comum t={t} label="Guardar alterações"
              sub={!form.name.trim() ? 'Escreva o nome do equipamento' : !mudou ? 'Nada mudou' : 'A ficha fica como escreveu'}
              disabled={!form.name.trim() || !mudou} onPress={guardar} />
            {/* Lado a lado, como «Exportar» e «Marcar» na ficha de saúde — o
                dono da casa (13/09/2026): «botões lado a lado (agendar e
                exportar) em todos os ecrãs que tiverem estes dois». */}
            <View style={{ flexDirection: 'row', gap: S.md, alignItems: 'flex-start' }}>
              <Acao meio preenchido label="Agendar manutenção" icone="calendar"
                onPress={() => setManut({ maint: equip.maint || '', maintDate: equip.maintDate || '' })} />
              <Acao meio label={exportacao === 'a preparar' ? 'A preparar…' : 'Exportar fatura'} icone="printer"
                desativado={!equip.fatura || exportacao === 'a preparar'}
                porque={!equip.fatura ? 'Ainda não há fatura para exportar.' : null}
                onPress={exportarFatura} />
            </View>
            {exportacao && exportacao !== 'a preparar' ? (
              <Text style={{ fontFamily: FONT.ui, fontSize: 12, lineHeight: 18, textAlign: 'center',
                color: /^PDF pronto/.test(exportacao) ? t.state.okTexto : t.state.errTexto }}>{exportacao}</Text>
            ) : null}
          </View>
        }>

        {/* Garantia */}
        <View style={{ borderRadius: R.card, borderWidth: 1, borderColor: e.cor,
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
                    style={({ pressed }) => ({ ...miniatura, opacity: pressed ? 0.8 : 1 })}>
                    {uri ? <Image source={{ uri }} style={{ width: '100%', height: '100%' }} />
                         : <Icon name={a.icone} size={20} color={t.text3} />}
                  </Pressable>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text1 }}>{a.titulo}</Text>
                    {/* «Só neste aparelho» enquanto não subiu ao servidor — a
                        verdade sobre onde a fotografia está. */}
                    <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: porSubir ? t.state.warnTexto : t.text3 }}>
                      {uri ? (porSubir ? 'Só neste aparelho · por subir' : 'Toque para ver') : 'Por adicionar'}
                    </Text>
                  </View>
                  <Pressable onPress={() => escolherImagem(a.campo)} accessibilityRole="button"
                    accessibilityLabel={`${uri ? 'Substituir' : 'Adicionar'} — ${a.titulo}`}
                    style={({ pressed }) => ({ ...acaoDaLinha, opacity: pressed ? 0.7 : 1 })}>
                    <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.actFg }}>
                      {uri ? 'Substituir' : 'Adicionar'}
                    </Text>
                  </Pressable>
                  {uri ? (
                    <Pressable onPress={() => setATirar({ campo: a.campo, titulo: a.titulo })}
                      accessibilityRole="button" accessibilityLabel={`Tirar — ${a.titulo}`}
                      style={({ pressed }) => ({ ...lixo, opacity: pressed ? 0.6 : 1 })}>
                      <Icon name="trash" size={20} color={t.state.err} />
                    </Pressable>
                  ) : null}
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
                      <View key={k} style={{ width: 40, height: 40, borderRadius: R.row, overflow: 'hidden',
                        marginLeft: k ? -14 : 0, borderWidth: 2, borderColor: t.surface, backgroundColor: t.subtle }}>
                        <Image source={{ uri: f.uri }} style={{ width: '100%', height: '100%' }} />
                      </View>
                    ))}
                    {nDoEquip > 2 ? (
                      <View style={{ width: 40, height: 40, borderRadius: R.row, marginLeft: -14,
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
              color: t.text2, borderRadius: R.row, borderWidth: 1, borderColor: t.border,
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

        {/* Manutenção marcada, se houver */}
        {equip.maint ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Icon name="refresh" size={20} color={t.slate} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text2 }}>{equip.maint}</Text>
              {equip.maintDate ? (
                <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.text3 }}>
                  a fazer até {equip.maintDate}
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
      {galeria ? (
        <Sheet t={t} title="Fotografias do Equipamento" sub={equip.name} onClose={() => setGaleria(false)}>
          <Text style={{ fontFamily: FONT.ui, fontSize: 12, lineHeight: 18, color: t.text3 }}>
            A chapa com o n.º de série e até {MAX_FOTOS} fotografias mais — o aparelho, a etiqueta, o
            manual. Toque numa para a ver em grande.
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.md }}>
            {equip.foto ? (
              <View style={{ width: CASA }}>
              <Pressable onPress={() => setAVerFoto({ uri: equip.foto, titulo: 'N.º de série', sub: equip.name, campo: 'foto' })}
                accessibilityRole="button" accessibilityLabel="Ver — N.º de série"
                style={({ pressed }) => ({ width: CASA, height: CASA, borderRadius: R.row, overflow: 'hidden',
                  borderWidth: equip.fotoPorSubir ? 2 : 1, borderColor: equip.fotoPorSubir ? t.state.warn : t.border,
                  backgroundColor: t.subtle, opacity: pressed ? 0.8 : 1 })}>
                <Image source={{ uri: equip.foto }} style={{ width: '100%', height: '100%' }} />
                <View style={{ position: 'absolute', left: S.xs, bottom: S.xs, backgroundColor: t.surface,
                  borderRadius: R.sm, paddingHorizontal: S.sm, paddingVertical: 1 }}>
                  <Text style={{ fontFamily: FONT.ui, fontSize: 11, fontWeight: '700', color: t.text1 }}>N.º de série</Text>
                </View>
              </Pressable>
              <Pressable onPress={() => setATirar({ campo: 'foto', titulo: 'chapa do n.º de série' })}
                accessibilityRole="button" accessibilityLabel="Tirar — N.º de série"
                style={({ pressed }) => ({ ...lixo, width: CASA, opacity: pressed ? 0.6 : 1 })}>
                <Icon name="trash" size={20} color={t.state.err} />
              </Pressable>
              </View>
            ) : (
              <Pressable onPress={() => escolherImagem('foto')} accessibilityRole="button"
                accessibilityLabel="Adicionar — N.º de série"
                style={({ pressed }) => ({ ...casaVaga, opacity: pressed ? 0.7 : 1 })}>
                <Icon name="camera" size={20} color={t.titulo} />
                <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.text2, textAlign: 'center' }}>
                  N.º de série
                </Text>
              </Pressable>
            )}
            {fotos.map((f, i) => (
              <View key={f.nome || f.chave} style={{ width: CASA }}>
              <Pressable
                onPress={() => setAVerFoto({ uri: f.uri, foto: f,
                  titulo: `Fotografia ${i + 1} de ${fotos.length}`,
                  sub: f.porSubir ? 'Só neste aparelho · por subir' : equip.name })}
                accessibilityRole="button" accessibilityLabel={`Ver a fotografia ${i + 1} de ${fotos.length}`}
                style={({ pressed }) => ({ width: CASA, height: CASA, borderRadius: R.row, overflow: 'hidden',
                  borderWidth: f.porSubir ? 2 : 1, borderColor: f.porSubir ? t.state.warn : t.border,
                  backgroundColor: t.subtle, opacity: pressed ? 0.8 : 1 })}>
                <Image source={{ uri: f.uri }} style={{ width: '100%', height: '100%' }} />
              </Pressable>
              <Pressable onPress={() => setATirar(f)}
                accessibilityRole="button" accessibilityLabel={`Tirar a fotografia ${i + 1} de ${fotos.length}`}
                style={({ pressed }) => ({ ...lixo, width: CASA, opacity: pressed ? 0.6 : 1 })}>
                <Icon name="trash" size={20} color={t.state.err} />
              </Pressable>
              </View>
            ))}
            {fotos.length < MAX_FOTOS ? (
              <Pressable onPress={acrescentarFotos} accessibilityRole="button"
                accessibilityLabel="Acrescentar fotografias"
                style={({ pressed }) => ({ ...casaVaga, opacity: pressed ? 0.7 : 1 })}>
                <Icon name="plus" size={20} color={t.titulo} />
                <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.text2 }}>Fotografia</Text>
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
                onPress={() => { const c = aVerFoto.campo; setAVerFoto(null); escolherImagem(c); }} />} />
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
          titulo="Fatura" sub={equip.name} onFechar={() => setAVer(null)} />
      ) : null}

      {/* Agendar manutenção */}
      {manut ? (
        <Sheet t={t} title="Agendar Manutenção" sub={equip.name} onClose={() => setManut(null)}
          action={<Primary t={t} comum label="Guardar" disabled={!manut.maint.trim()}
            onPress={() => { editEquip(equip.id, manut); setManut(null); }} />}>
          <View style={{ gap: S.sm }}>
            <Label t={t}>O que é preciso fazer</Label>
            <TextInput accessibilityLabel="O que é preciso fazer" value={manut.maint}
              onChangeText={(v) => setManut(m => ({ ...m, maint: v }))}
              placeholder="Ex: Revisão anual obrigatória" placeholderTextColor={t.text3}
              style={{ minHeight: 44, paddingHorizontal: S.md, fontFamily: FONT.body, fontSize: 15,
                color: t.text2, borderRadius: R.row, borderWidth: 1, borderColor: t.border,
                backgroundColor: t.card }} />
          </View>
          <View style={{ gap: S.sm }}>
            <Label t={t}>A fazer até</Label>
            {/* Uma manutenção é no futuro. */}
            <CampoData t={t} valor={chaveDeDMY(manut.maintDate)} minimo={TODAY_KEY}
              onChange={(k) => setManut(m => ({ ...m, maintDate: dmyDeChave(k) }))} />
          </View>
        </Sheet>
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
