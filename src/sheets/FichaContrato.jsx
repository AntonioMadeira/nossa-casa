import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useStore } from '../store';
import { S, R, FONT } from '../theme';
import { Label, Primary, Pill, raioDoToque, raioDaPeca, raioDoCartao } from '../ui';
import Icon from '../Icon';
import Sheet from '../Sheet';
import Confirm from '../Confirm';
import { estadoDoContrato, linhaDoContrato } from '../contratos';
import CamposContrato from './CamposContrato';
import VerFotografia from '../VerFotografia';
import { FolhaDoDocumento, MiniaturaDoDocumento, TextoLido } from '../AnexarDocumento';
import { ehPDF, leituraDe, nomeNoServidor } from '../documentos';
import PreVisualizarPDF from '../PreVisualizarPDF';
import { lerComoDataURI } from '../ler-imagem';
import { documentoComTextoLido, nomeDoFicheiroComTexto } from '../exportar-texto-lido';
import { TODAY_KEY } from '../format';

/**
 * A ficha de um contrato: o estado da renovação, o documento, os campos, e
 * remover — a mesma ficha dos equipamentos, com os dados de um contrato.
 *
 * ⚠ O documento e os campos são duas escritas à MESMA linha do servidor, e
 * por isso vão por dois botões: escolher a imagem escreve só o ficheiro;
 * «Guardar alterações» escreve só os campos. Duas no mesmo tique é a classe
 * 27 — a primeira perdia-se em silêncio.
 *
 * `contrato` vem de `contratosDaCasa()`: traz `dias` e `diasFidelizacao`.
 */
export default function FichaContrato({ t, contrato, user = null, onClose }) {
  const { alterarContrato, apagarContrato, pedirLeitura, esquecerLeitura, atualizarLeitura, nomeDaCasa } = useStore();
  const [aEscolher, setAEscolher] = useState(false);
  const [aVer, setAVer] = useState(false);
  // O PDF com o texto lido, a pré-visualizar (14/12/2026): `{ nome, html }`.
  const [pdf, setPdf] = useState(null);
  const [form, setForm] = useState({
    nome: contrato.nome || '', fornecedor: contrato.fornecedor || '',
    renovaEm: contrato.renovaEm || '', fidelizacaoAte: contrato.fidelizacaoAte || '',
    responsavel: contrato.responsavel || null,
  });
  const [erro, setErro] = useState(null);
  const [remover, setRemover] = useState(false);

  const estado = estadoDoContrato(contrato);
  const imagem = contrato.ficheiroLocal || contrato.ficheiro || null;
  const mudou = form.nome.trim() !== (contrato.nome || '')
    || form.fornecedor.trim() !== (contrato.fornecedor || '')
    || form.renovaEm !== (contrato.renovaEm || '')
    || form.fidelizacaoAte !== (contrato.fidelizacaoAte || '')
    || (form.responsavel || null) !== (contrato.responsavel || null);

  // A folha comum (14/12/2026): Fotografar, Galeria ou PDF, e o «Ler o texto
  // do documento» — a mesma da fatura de um equipamento e do anexo de saúde,
  // para não haver dois modos de escolher um documento nesta app.
  const escolherDocumento = () => setAEscolher(true);
  const escolhido = (uris, lerTexto) => {
    if (!uris.length) return;
    const msg = alterarContrato(contrato.id, { ficheiro: uris[0], lerTexto });
    if (msg) setErro(msg);
  };
  // O texto lido guarda-se pelo nome que o servidor deu ao ficheiro.
  const nomeDoFicheiro = contrato.ficheiroLocal ? null : nomeNoServidor(contrato.ficheiro);
  const leitura = leituraDe(contrato.textos, nomeDoFicheiro);
  const alvo = { colecao: 'contratos', id: contrato.id, nome: nomeDoFicheiro };

  const guardar = () => {
    const msg = alterarContrato(contrato.id, form);
    if (msg) { setErro(msg); return; }
    onClose();
  };

  // O tom da caixa do estado: os três papéis de cada estado (CLAUDE.md). O
  // `err` e o `ok` são tintas com alfa e levam `xTexto`; o `warn` é o tijolo
  // opaco e leva `warnDeep`.
  const caixa = !estado
    ? { cor: t.state.okBorder, fundo: t.state.okBg, texto: t.state.okTexto,
        titulo: contrato.renovaEm ? 'Em dia' : 'Sem data de renovação' }
    : estado.tom === 'err'
      ? { cor: t.state.err, fundo: t.state.errBg, texto: t.state.errTexto, titulo: 'Renovação passada' }
      : { cor: t.state.warn, fundo: t.state.warnBg, texto: t.state.warnDeep, titulo: 'Renova em breve' };

  return (
    <>
      <Sheet t={t} title={contrato.nome} sub={contrato.fornecedor || 'Contrato'} onClose={onClose}
        action={
          // ⚠ O botão PRINCIPAL da folha vive no rodapé fixo — regra 9 do
          // `a-coerencia-do-desenho` (15/09/2026). Aqui estava o «Remover», e
          // o «Guardar alterações» ficava no fim do corpo, depois de cinco
          // campos. Trocaram de sítio: o remover desceu para o fim, separado
          // por uma régua, como nas folhas de gerir o artigo e a meta.
          <Primary comum t={t} label="Guardar alterações"
            sub={!form.nome.trim() ? 'Escreva o nome do contrato' : !mudou ? 'Nada mudou' : 'O contrato fica como escreveu'}
            disabled={!form.nome.trim() || !mudou} onPress={guardar} />
        }>

        {/* ── A renovação ─────────────────────────────────────────────── */}
        <View style={{ borderRadius: raioDoCartao(t), borderWidth: 1, borderColor: caixa.cor,
          backgroundColor: caixa.fundo, padding: 16, gap: S.sm }}>
          <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.slate }}>
            Renovação
          </Text>
          <Text style={{ fontFamily: FONT.display, fontSize: 22, fontWeight: '500', color: caixa.texto }}>
            {caixa.titulo}
          </Text>
          <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>
            {linhaDoContrato(contrato) || 'Sem datas nem responsável.'}
            {estado ? ` · ${estado.texto}` : ''}
          </Text>
        </View>

        {/* ── O documento ─────────────────────────────────────────────── */}
        <View>
          <Label t={t}>Documento</Label>
          {/* ⚠ DOIS toques e não um (14/12/2026), como a linha da fatura: a
              miniatura MOSTRA o documento (e o texto lido) e o «Adicionar»/
              «Substituir» ESCOLHE. A linha em si não se toca (erro #6). */}
          <View style={{
              flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 60, marginTop: S.sm,
              paddingVertical: S.sm, paddingLeft: S.sm, paddingRight: S.xs, borderRadius: raioDaPeca(t), borderWidth: 1,
              borderColor: t.border, backgroundColor: t.card,
            }}>
            <Pressable onPress={() => (imagem ? setAVer(true) : escolherDocumento())} accessibilityRole="button"
              accessibilityLabel={imagem ? 'Ver o documento do contrato' : 'Adicionar — Documento do contrato'}
              style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
              <MiniaturaDoDocumento t={t} uri={imagem} />
            </Pressable>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text1 }}>A apólice ou o contrato</Text>
              <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>
                {imagem ? `Toque para ver${leitura.estado === 'lido' ? ' · texto lido'
                  : leitura.estado === 'a-ler' ? ' · a ler o texto' : ''}` : 'Por adicionar'}
              </Text>
            </View>
            {/* Um documento que ainda só existe neste telemóvel diz «só aqui»,
                em vez de parecer guardado em casa — como o anexo de saúde. */}
            {imagem && contrato.porSubir ? (
              <Pill label="só aqui" fg={t.state.warnDeep} bg={t.state.warnBg} border={t.state.warn} />
            ) : null}
            <Pressable onPress={escolherDocumento} accessibilityRole="button"
              accessibilityLabel={`${imagem ? 'Substituir' : 'Adicionar'} — Documento do contrato`}
              style={({ pressed }) => ({ minHeight: 44, minWidth: 44, paddingHorizontal: S.md,
                justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
              <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.actFg }}>
                {imagem ? 'Substituir' : 'Adicionar'}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* ── Alterar ─────────────────────────────────────────────────── */}
        <CamposContrato t={t} form={form} onChange={(f) => { setErro(null); setForm(f); }} />

        {erro ? (
          <Text style={{ fontFamily: FONT.ui, fontSize: 12.5, lineHeight: 19, color: t.state.errTexto }}>
            {erro}
          </Text>
        ) : null}

        {/* ── Remover ──────────────────────────────────────────────────────
            Em baixo, depois de tudo o que se ajusta, e separado por uma régua:
            quem vem mudar a data de renovação não passa pelo remover. */}
        <View style={{ height: 1, backgroundColor: t.divider }} />
        <Pressable onPress={() => setRemover(true)} accessibilityRole="button"
          accessibilityLabel={`Remover o contrato ${contrato.nome}`}
          style={({ pressed }) => ({
            minHeight: 48, borderRadius: raioDoToque(t), borderWidth: 1, borderColor: t.state.err,
            flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: S.md,
            backgroundColor: t.surface, opacity: pressed ? 0.85 : 1,
          })}>
          <Icon name="trash" size={20} color={t.state.err} />
          <Text style={{ fontFamily: FONT.display, fontSize: 15, fontWeight: '700', color: t.state.errTexto }}>
            Remover Contrato
          </Text>
        </Pressable>
      </Sheet>

      {aEscolher ? (
        <FolhaDoDocumento t={t} titulo="Documento do Contrato" sub={contrato.nome}
          onEscolhido={escolhido} onClose={() => setAEscolher(false)} />
      ) : null}

      {aVer && imagem ? (
        <VerFotografia t={t} uri={imagem} titulo="Documento do Contrato" sub={contrato.nome}
          onFechar={() => setAVer(false)}>
          <TextoLido t={t} leitura={leitura} porSubir={!!contrato.porSubir || !nomeDoFicheiro}
            onLer={() => pedirLeitura(alvo)} onApagar={() => esquecerLeitura(alvo)}
            onAtualizar={() => atualizarLeitura(alvo)}
            uri={imagem} onExportar={async () => {
              setPdf({
                nome: nomeDoFicheiroComTexto(contrato.nome, TODAY_KEY),
                html: documentoComTextoLido({
                  titulo: `${contrato.nome}`,
                  sobre: contrato.fornecedor || '',
                  legenda: 'Documento do contrato',
                  imagem: ehPDF(imagem) ? null : await lerComoDataURI(imagem),
                  ehPdf: ehPDF(imagem), texto: leitura && leitura.texto,
                  casa: nomeDaCasa, hoje: TODAY_KEY, quemImprime: user, t,
                }),
              });
            }} />
        </VerFotografia>
      ) : null}

      {pdf ? (
        <PreVisualizarPDF t={t} nome={pdf.nome} html={pdf.html}
          titulo="O PDF com o texto lido" sub={contrato.nome} onFechar={() => setPdf(null)} />
      ) : null}

      {remover ? (
        <Confirm t={t} destructive icon="trash"
          title={`Remover «${contrato.nome}»?`}
          message="O contrato sai da lista, e com ele o documento e o aviso de renovação. Não se desfaz."
          confirmLabel="Remover"
          onCancel={() => setRemover(false)}
          onConfirm={() => { apagarContrato(contrato.id); setRemover(false); onClose(); }} />
      ) : null}
    </>
  );
}
