import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, Image, ScrollView, Platform, Linking } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { S, R, FONT } from './theme';
import { Label, Toggle, raioDoToque, raioDaPeca, raioDoCartao } from './ui';
import Icon from './Icon';
import Sheet from './Sheet';
import Digitalizar from './Digitalizar';
import { ehPDF, semMarca, marcarPDF, MAX_BYTES } from './documentos';

/**
 * Anexar um documento — a peça comum dos quatro sítios que levam ficheiros
 * (14/12/2026, `design/anexos-pdf-e-ocr.dc.html`): a fatura e as fotografias de
 * um equipamento, o documento de um contrato e um anexo de saúde.
 *
 * Três fontes — Fotografar, Galeria e PDF — e, desde 15/12/2026, «Digitalizar»
 * à frente delas onde se aceita um PDF (`src/Digitalizar.jsx`): a folha
 * endireitada e sem a mesa, numa ou mais páginas. E o interruptor «Ler o texto do
 * documento», DESLIGADO por omissão. É por documento: liga-se nas análises e
 * fica desligado numa receita escrita à mão. A app lembra-se da última escolha
 * enquanto estiver aberta.
 *
 * A leitura é feita no servidor da casa (`pb_hooks/ler-texto.pb.js`): o
 * documento não sai de casa, e o texto fica com as regras dele.
 */

// A última escolha do interruptor, enquanto a app estiver aberta.
let ultimaEscolha = false;
export const lerTextoPorOmissao = () => ultimaEscolha;

// ── Escolher ─────────────────────────────────────────────────────────────────
// Devolve `{ uris }` ou `{ erro }`; `{ uris: [] }` quando se desistiu.
// ⚠ Na web não se pede autorização à câmara antes: o seletor de ficheiros só
// abre DENTRO do gesto, e um `await` antes dele pode deixá-lo fora — o mesmo
// defeito do `window.open` que impediu a entrada pela Google.
export async function escolherFicheiros(fonte, { varios = false, limite = 1 } = {}) {
  try {
    if (fonte === 'pdf') {
      const r = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf', multiple: varios, copyToCacheDirectory: true });
      if (r.canceled || !r.assets) return { uris: [] };
      const grandes = r.assets.filter(a => a.size && a.size > MAX_BYTES);
      if (grandes.length) return { erro: 'Esse PDF tem mais de 8 MB, e o servidor da casa não o aceita.' };
      return { uris: r.assets.slice(0, limite).map(a => marcarPDF(a.uri)) };
    }
    let r;
    if (fonte === 'camara') {
      if (Platform.OS !== 'web') {
        const p = await ImagePicker.requestCameraPermissionsAsync();
        if (!p.granted) return { erro: 'A app não tem autorização para usar a câmara. Dê-a nas definições do telemóvel.' };
      }
      r = await ImagePicker.launchCameraAsync({ quality: 0.7 });
    } else {
      r = await ImagePicker.launchImageLibraryAsync({ quality: 0.7,
        ...(varios ? { allowsMultipleSelection: true, selectionLimit: limite } : {}) });
    }
    if (r.canceled || !r.assets) return { uris: [] };
    const grandes = r.assets.filter(a => a.fileSize && a.fileSize > MAX_BYTES);
    if (grandes.length) return { erro: 'Essa fotografia tem mais de 8 MB, e o servidor da casa não a aceita.' };
    return { uris: r.assets.slice(0, limite).map(a => a.uri) };
  } catch (e) {
    return { erro: 'Não foi possível abrir. Tente outra vez.' };
  }
}

// Abrir um PDF (ou uma imagem) fora da app: na web, num separador novo — está
// dentro do gesto, que é o toque no botão —; no telemóvel, pelo sistema.
export function abrirDocumento(uri) {
  const u = semMarca(uri);
  if (!u) return;
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.open(u, '_blank', 'noopener');
  else Linking.openURL(u).catch(() => {});
}

// Descarregar um documento (14/12/2026). ⚠ SEM `await` antes de abrir: o
// navegador só deixa abrir dentro do gesto que o pediu, e uma janela aberta
// depois de uma espera é bloqueada em silêncio (o guarda
// `uma janela abre-se durante o gesto`). O PocketBase manda o ficheiro como
// transferência com `?download=1`; no telemóvel abre-se no leitor do sistema.
export function descarregarDocumento(uri) {
  const u = semMarca(uri);
  if (!u) return;
  const comoTransferencia = /^https?:/i.test(u) ? `${u}${u.includes('?') ? '&' : '?'}download=1` : u;
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.open(comoTransferencia, '_blank', 'noopener');
  else Linking.openURL(u).catch(() => {});
}

// ── A miniatura: a imagem, ou a etiqueta «PDF» ───────────────────────────────
export function MiniaturaDoDocumento({ t, uri, tamanho = 48, vazio = 'fileText' }) {
  const caixa = { width: tamanho, height: tamanho, borderRadius: raioDaPeca(t), overflow: 'hidden',
    backgroundColor: t.subtle, borderWidth: 1, borderColor: t.border,
    alignItems: 'center', justifyContent: 'center' };
  if (!uri) return <View style={caixa}><Icon name={vazio} size={20} color={t.text3} /></View>;
  if (ehPDF(uri)) {
    return (
      // Neutro de propósito: o vermelho dos leitores de PDF aqui leria-se como erro.
      <View style={{ ...caixa, gap: 0 }}>
        <Text style={{ fontFamily: FONT.ui, fontSize: 11, fontWeight: '700', color: t.text2 }}>PDF</Text>
      </View>
    );
  }
  return <View style={caixa}><Image source={{ uri }} style={{ width: '100%', height: '100%' }} /></View>;
}

// ── O interruptor ────────────────────────────────────────────────────────────
export function InterruptorDeLeitura({ t, ligado, onMudar, desativado, porque }) {
  const sub = desativado ? (porque || 'Escolha primeiro o documento.')
    : ligado ? 'Ligado. O servidor da casa lê o texto, para o poder procurar.'
      : 'Desligado. Guarda-se só o ficheiro.';
  return (
    <View style={{ gap: S.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 56,
        opacity: desativado ? 0.5 : 1 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text1 }}>Ler o texto do documento</Text>
          <Text style={{ fontFamily: FONT.ui, fontSize: 12, lineHeight: 17, color: t.text3 }}>{sub}</Text>
        </View>
        <Toggle t={t} on={!!ligado && !desativado} label="Ler o texto do documento"
          onPress={() => { if (desativado) return; ultimaEscolha = !ligado; onMudar(!ligado); }} />
      </View>
      <View style={{ flexDirection: 'row', gap: S.md, padding: S.md, borderRadius: raioDaPeca(t), backgroundColor: t.subtle }}>
        <Icon name="lock" size={16} color={t.text3} />
        <Text style={{ flex: 1, fontFamily: FONT.ui, fontSize: 12, lineHeight: 17, color: t.text2 }}>
          A leitura é feita no servidor da casa — o documento não sai de casa. O texto lido fica com as
          mesmas regras do documento: quem não o vê não vê o texto.
        </Text>
      </View>
    </View>
  );
}

// ── As fontes ────────────────────────────────────────────────────────────────
// «Digitalizar» (15/12/2026, `design/digitalizar-documento.dc.html`) vem AO LADO
// do «Fotografar», e só onde há quem receba um PDF (`onDigitalizado`): o anexo
// de saúde, a fatura e o documento de um contrato — não as fotografias de um
// equipamento, que não são folhas. E só na web, onde há câmara ao vivo e telas.
export function BotoesDasFontes({ t, aceitaPDF = true, onFonte, ocupado, onDigitalizado }) {
  const [aDigitalizar, setADigitalizar] = useState(false);
  const podeDigitalizar = Platform.OS === 'web' && aceitaPDF && !!onDigitalizado;
  const fontes = [
    ...(podeDigitalizar ? [['digitalizar', 'digitalizar', 'Digitalizar']] : []),
    ['camara', 'camera', 'Fotografar'],
    ['galeria', 'galeria', 'Galeria'],
    ...(aceitaPDF ? [['pdf', 'fileText', 'PDF']] : []),
  ];
  return (
    <>
    <View style={{ flexDirection: 'row', gap: S.md }}>
      {fontes.map(([k, icone, rotulo]) => (
        <Pressable key={k} onPress={() => (k === 'digitalizar' ? setADigitalizar(true) : onFonte(k))} disabled={!!ocupado} accessibilityRole="button"
          accessibilityLabel={rotulo === 'PDF' ? 'Escolher um PDF' : rotulo === 'Galeria' ? 'Escolher da galeria'
            : rotulo === 'Digitalizar' ? 'Digitalizar um documento' : 'Fotografar'}
          style={({ pressed }) => ({ flex: 1, minHeight: 64, borderRadius: raioDoToque(t), borderWidth: 1,
            borderColor: t.actBrd, backgroundColor: t.actBg, alignItems: 'center', justifyContent: 'center',
            gap: S.sm, paddingVertical: S.md, opacity: ocupado ? 0.5 : pressed ? 0.85 : 1 })}>
          <Icon name={icone} size={20} color={t.titulo} />
          <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.actFg }}>{rotulo}</Text>
        </Pressable>
      ))}
    </View>
    {aDigitalizar ? (
      <Digitalizar t={t} onClose={() => setADigitalizar(false)}
        onFeito={(uris) => { setADigitalizar(false); onDigitalizado(uris); }} />
    ) : null}
    </>
  );
}

// O documento escolhido, numa linha, com o × para o trocar.
// `guardado`: o documento que o anexo JÁ tem (ao alterar) — o × troca-o.
export function LinhaDoEscolhido({ t, uri, onTirar, guardado = false }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 60,
      paddingVertical: S.sm, paddingLeft: S.sm, paddingRight: S.xs, borderRadius: raioDoCartao(t),
      borderWidth: 1, borderColor: t.border, backgroundColor: t.card }}>
      <MiniaturaDoDocumento t={t} uri={uri} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text1 }}>
          {ehPDF(uri) ? 'Documento PDF' : 'Fotografia'}
        </Text>
        <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>
          {guardado ? 'O que está guardado — o × troca-o' : 'Escolhido — sobe ao guardar'}
        </Text>
      </View>
      <Pressable onPress={onTirar} accessibilityRole="button" accessibilityLabel={guardado ? 'Trocar o documento guardado' : 'Tirar o documento escolhido'}
        style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center',
          opacity: pressed ? 0.6 : 1 })}>
        <Icon name="close" size={20} color={t.text3} />
      </Pressable>
    </View>
  );
}

// ── A folha de escolher ──────────────────────────────────────────────────────
// Para quem escolhe e guarda NUM toque — a fatura, a chapa, as fotografias e o
// documento de um contrato. O interruptor vem PRIMEIRO, porque escolher a
// fonte já é guardar.
export function FolhaDoDocumento({ t, titulo, sub, aceitaPDF = true, varios = false, limite = 1, onEscolhido, onClose }) {
  const [ler, setLer] = useState(lerTextoPorOmissao());
  const [erro, setErro] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const escolher = async (fonte) => {
    setErro(null); setOcupado(true);
    const r = await escolherFicheiros(fonte, { varios, limite });
    setOcupado(false);
    if (r.erro) { setErro(r.erro); return; }
    if (!r.uris.length) return;
    onEscolhido(r.uris, ler);
    onClose();
  };
  return (
    <Sheet t={t} title={titulo} sub={sub} onClose={onClose}>
      <InterruptorDeLeitura t={t} ligado={ler} onMudar={setLer} />
      <View style={{ gap: S.sm }}>
        <Label t={t}>{aceitaPDF ? 'Fotografia ou PDF' : 'Fotografia'}</Label>
        <BotoesDasFontes t={t} aceitaPDF={aceitaPDF} onFonte={escolher} ocupado={ocupado}
          onDigitalizado={aceitaPDF ? (uris) => { onEscolhido(uris, ler); onClose(); } : undefined} />
      </View>
      {erro ? (
        <Text style={{ fontFamily: FONT.ui, fontSize: 12.5, lineHeight: 19, color: t.state.errTexto }}>{erro}</Text>
      ) : null}
    </Sheet>
  );
}

// ── O texto lido ─────────────────────────────────────────────────────────────
// `leitura` vem de `leituraDe` (src/documentos.js). Enquanto o servidor lê, a
// folha vai perguntar de dez em dez segundos (`onAtualizar`) — a leitura corre
// de minuto a minuto no servidor, e quem abriu a folha está à espera dela.
// `uri` é o documento original.
// `onExportar` (14/12/2026) monta o documento com o texto lido no molde da
// ficha médica (`exportar-texto-lido.js`) e abre a pré-visualização — a porta
// única por onde um PDF sai da app. Um original em PDF não cabe dentro do
// documento, e por isso tem também «Descarregar o original».
export function TextoLido({ t, leitura, porSubir, onLer, onApagar, onAtualizar, uri, onExportar }) {
  const [msg, setMsg] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const atualizar = useRef(onAtualizar);
  atualizar.current = onAtualizar;
  const estado = leitura ? leitura.estado : 'nao';
  useEffect(() => {
    if (estado !== 'a-ler' || !atualizar.current) return undefined;
    const id = setInterval(() => { Promise.resolve(atualizar.current()).catch(() => {}); }, 10000);
    return () => clearInterval(id);
  }, [estado]);

  // O botão comum desta app: o esquema em tinta (`actBg`/`actBrd`/`actFg`),
  // nunca preto. Com uma segunda linha a dizer o que se leva.
  const descarregar = (rotulo, sub, fn, desligado) => (
    <Pressable onPress={() => fazer(fn)} disabled={ocupado || desligado} accessibilityRole="button"
      accessibilityLabel={rotulo} accessibilityState={{ disabled: !!desligado }}
      style={({ pressed }) => ({ minHeight: 44, borderRadius: raioDoToque(t), borderWidth: 1, borderColor: t.actBrd,
        backgroundColor: t.actBg, alignItems: 'center', justifyContent: 'center', paddingVertical: S.xs,
        paddingHorizontal: S.md, opacity: desligado ? 0.45 : pressed || ocupado ? 0.8 : 1 })}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
        <Icon name="descarregar" size={18} color={t.titulo} />
        <Text style={{ fontFamily: FONT.ui, fontSize: 14, fontWeight: '700', color: t.actFg }}>{rotulo}</Text>
      </View>
      {sub ? <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.actFg, textAlign: 'center' }}>{sub}</Text> : null}
    </Pressable>
  );
  const porBaixo = ehPDF(uri) ? 'O texto lido, com a cara da ficha — procura-se no Ctrl+F'
    : 'A fotografia e o texto lido, com a cara da ficha';

  const fazer = async (fn) => {
    if (!fn || ocupado) return;
    setMsg(null); setOcupado(true);
    try { await fn(); } catch (e) { setMsg(String((e && e.message) || 'Não foi possível. Tente outra vez.')); }
    setOcupado(false);
  };
  const botao = (rotulo, fn, perigo) => (
    <Pressable onPress={() => fazer(fn)} disabled={ocupado} accessibilityRole="button" accessibilityLabel={rotulo}
      style={({ pressed }) => ({ minHeight: 44, borderRadius: raioDoToque(t), borderWidth: 1,
        borderColor: perigo ? t.state.err : t.border, alignItems: 'center', justifyContent: 'center',
        backgroundColor: pressed ? t.subtle : 'transparent', opacity: ocupado ? 0.6 : 1 })}>
      <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600',
        color: perigo ? t.state.errTexto : t.text2 }}>{ocupado ? 'Um momento…' : rotulo}</Text>
    </Pressable>
  );
  const aviso = (texto, tom) => (
    <Text style={{ fontFamily: FONT.ui, fontSize: 12, lineHeight: 18,
      color: tom === 'warn' ? t.state.warnTexto : tom === 'err' ? t.state.errTexto : t.text3 }}>{texto}</Text>
  );

  return (
    <View style={{ gap: S.sm }}>
      <Label t={t}>Texto lido</Label>
      {porSubir ? aviso('O documento ainda só está neste aparelho. O texto lê-se depois de ele subir ao servidor da casa.', 'warn')
        : estado === 'a-ler' ? (onExportar ? (
          <>
            {aviso('O servidor da casa está a ler o texto. Demora até um minuto — o PDF com texto fica pronto com ele.', 'warn')}
            {descarregar('Descarregar o PDF com texto', null, null, true)}
          </>
        ) : aviso('O servidor da casa está a ler o texto. Demora até um minuto.', 'warn'))
          : estado === 'erro' ? (<>{aviso(leitura.erro, 'err')}{onLer ? botao('Tentar outra vez', onLer) : null}</>)
            : estado === 'lido' ? (
              <>
                {leitura.texto ? (
                  <ScrollView nestedScrollEnabled style={{ maxHeight: 240, borderRadius: raioDaPeca(t), borderWidth: 1,
                    borderColor: t.border, backgroundColor: t.surface }}
                    contentContainerStyle={{ padding: S.md }}>
                    <Text selectable style={{ fontFamily: FONT.body, fontSize: 13, lineHeight: 20, color: t.text2 }}>
                      {leitura.texto}
                    </Text>
                  </ScrollView>
                ) : aviso('Não se encontrou texto neste documento.')}
                {aviso('Lido automaticamente — pode ter erros, sobretudo em tabelas e letra à mão. O que conta é o documento original.')}
                {onExportar && leitura.texto ? descarregar('Descarregar o PDF com texto', porBaixo, onExportar) : null}
                {onExportar && ehPDF(uri) ? descarregar('Descarregar o original', null,
                  () => descarregarDocumento(uri)) : null}
                {onApagar ? botao('Apagar o texto lido', onApagar, true) : null}
              </>
            ) : (<>{aviso('O texto deste documento não foi lido.')}{onLer ? botao('Ler o texto agora', onLer) : null}</>)}
      {msg ? aviso(msg, 'err') : null}
    </View>
  );
}
