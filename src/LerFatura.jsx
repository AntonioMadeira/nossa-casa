import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Pressable, TextInput, useWindowDimensions } from 'react-native';
import jsQR from 'jsqr';
import { useStore } from './store';
import { S, R, FONT, corSobre } from './theme';
import { EUR, plural, TODAY_KEY } from './format';
import { Bar, Primary, Label, Toggle, NumField, Avatar, avatarDe, SectionTitle, MarcaDeEstado, MARCA, raioDoCampo, raioDoCartao } from './ui';
import { EscolherPessoa } from './FiltroDeMembros';
import CampoDeEscolha from './CampoDeEscolha';
import Icon from './Icon';
import Sheet from './Sheet';
import { lerPdf } from './ler-pdf';
import { lerTextoDaImagem } from './ler-talao';
import { dadosDoTalao, produtosDoTalao } from './talao';
import { faturaDoTexto } from './fatura-texto';
import ProdutosDaFatura from './ProdutosDaFatura';
import {
  linhasDaFatura, prepararLinhas, maisBaratoNoutraLoja, resumoDoMaisBarato, diferencaDoTotal, somaDasLinhas,
  produtosComALista, vieramNaFatura,
} from './fatura-linhas';
import { useIsDesktop } from './desktop/useIsDesktop';
import {
  lerCodigoDaFatura, pessoaDoNif, nifValido, formatarNif, CATEGORIAS_IRS, CONSUMIDOR_FINAL,
} from './fatura-qr';

/**
 * Ler uma fatura pelo código QR (21/12/2026, o desenho B de
 * `design/fatura-irs-escola.dc.html`; «avança com a mistura que recomendaste»).
 *
 * Dois passos dentro de UMA folha — o cabeçalho e o rodapé da app ficam à
 * vista (INVARIANTE #1):
 *
 *   ler        a câmara ao vivo procura o código cinco vezes por segundo; ou,
 *              no computador, larga-se a fotografia da fatura (ou escolhe-se).
 *   confirmar  o talão com o que o código diz, o nome da loja (que o código
 *              não traz), o envelope e o IRS, e «Registar».
 *
 * O código lê-se AQUI, no navegador (`jsqr`): a fatura não sai do aparelho.
 * Só na WEB, como o «Digitalizar» — é o `getUserMedia` e o `canvas`.
 *
 * PDF também (21/12/2026): a primeira, a última e a segunda página desenham-se
 * num `canvas` com o pdf.js, que vive em `public/pdfjs/` e só se descarrega
 * quando alguém escolhe um PDF — ver `src/ler-pdf.js`. Lido aqui, como a
 * fotografia.
 *
 * E os PRODUTOS (21/12/2026, o desenho B de `design/fatura-com-produtos.dc.html`):
 * o código não os traz, o texto do PDF traz. As linhas lidas vão em três
 * montes (`ProdutosDaFatura`), e cada preço fica no histórico da casa — com o
 * aviso de outra loja que vendeu o mesmo mais barato. Uma FOTOGRAFIA dá só o
 * talão: ler letras de uma imagem neste aparelho é outro trabalho.
 *
 * E um PDF SEM código (24/12/2026, 1.61.0): o texto diz o que o código diria —
 * o NIF da loja e o do cliente, a data, o total, o IVA, o ATCUD
 * (`src/fatura-texto.js`). Menos seguro do que o código, por isso o total
 * corrige-se antes de registar, e a folha diz de onde veio.
 *
 * E a FOTOGRAFIA de um talão sem código (24/12/2026, 1.62.0, a opção A de
 * `design/fotografia-do-talao-nas-despesas.dc.html`): se a fotografia não
 * apanha o código, leem-se as letras, como nas Compras, e a despesa sai pelo
 * mesmo caminho do PDF sem código. Com código, só o código — sem letras.
 * Sem NIF da loja (o talão do Multibanco) não é uma fatura: regista-se só
 * como despesa, fora do IRS.
 */

const QUALQUER_IMAGEM = 'image/' + '*';
const IMAGEM_OU_PDF = `${QUALQUER_IMAGEM},application/pdf,.pdf`;
const ePdf = (f) => f.type === 'application/pdf' || /\.pdf$/i.test(String(f.name || ''));
const LADO_AO_VIVO = 960;     // o lado maior da imagem onde se procura o código
const LADO_DA_IMAGEM = 2000;

const novaImagem = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// Procura o código numa imagem (vídeo, fotografia), reduzida a `lado`.
function codigoEm(fonte, W, H, lado, inversao = 'dontInvert') {
  const f = Math.min(1, lado / Math.max(W, H));
  const w = Math.max(1, Math.round(W * f)), h = Math.max(1, Math.round(H * f));
  const c = novaImagem(w, h).getContext('2d', { willReadFrequently: true });
  c.drawImage(fonte, 0, 0, w, h);
  const r = jsQR(c.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: inversao });
  return r ? r.data : null;
}

const ddmmaaaa = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

// ── O modo «produtos» (24/12/2026, 1.60.0) ──────────────────────────────────
//
// «A leitura de faturas das compras está igual às despesas… não foi isso que
// pedi.» Nas Compras a fatura serve o CATÁLOGO: os artigos e os preços, para a
// casa comparar lojas — sem envelope, sem NIF do cliente, sem IRS e sem
// despesa. E lê-se da FOTOGRAFIA do talão em papel, não só do PDF: as letras
// leem-se neste aparelho (`src/ler-talao.js`), e o código QR, se a fotografia
// o apanhar, só dá a loja, a data e o total.
//
// Sem câmara ao vivo neste modo: a câmara ao vivo procura o código, e o que
// interessa aqui é o talão INTEIRO numa fotografia — a do próprio telemóvel,
// pelo seletor de ficheiros, que no telemóvel oferece «Tirar fotografia».
export default function LerFatura({ t, user, onClose, modo = 'despesa' }) {
  const soProdutos = modo === 'produtos';
  const { envelopes, adultos, membros: MEMBERS, s, registarDespesa, guardarNif, lojaConhecida, lojaDoPlano,
    confirmarProdutos, seccoes, palavrasDaCasa, listaParaAFatura, compradosNaFatura, catalogoDaCasa, precos: precosDaCasa } = useStore();
  const desktop = useIsDesktop();
  const { height: altJanela } = useWindowDimensions();
  const ALTURA = Math.max(240, Math.min(420, Math.round((altJanela - 86) * 0.82 - 230)));

  const [etapa, setEtapa] = useState('ler');          // ler | confirmar
  const [semCamara, setSemCamara] = useState(soProdutos
    ? (desktop ? 'Largue aqui a fotografia do talão ou o PDF da fatura — ou escolha-o.'
      : 'Fotografe o talão inteiro, direito e com boa luz — ou escolha o PDF que a loja enviou.')
    : (desktop ? 'No computador, largue aqui a fotografia ou o PDF da fatura — ou escolha-o.' : null));
  // A ler as letras do talão: 0..1, ou null.
  const [aLerTalao, setALerTalao] = useState(null);
  const [dica, setDica] = useState(null);
  const [erro, setErro] = useState(null);
  const [fatura, setFatura] = useState(null);
  const [form, setForm] = useState(null);
  const [porCima, setPorCima] = useState(false);       // a arrastar um ficheiro por cima
  // As linhas do texto do PDF (vazias numa fotografia) e o que se mudou nelas.
  const [linhasLidas, setLinhasLidas] = useState([]);
  const [deFoto, setDeFoto] = useState(false);
  const [escolhas, setEscolhas] = useState({});
  // Os artigos da lista que vieram na fatura mas FICAM (desmarcados à mão).
  const [ficam, setFicam] = useState({});

  const video = useRef(null);
  const fluxo = useRef(null);
  const inputImagem = useRef(null);

  const pararCamara = () => {
    if (fluxo.current) fluxo.current.getTracks().forEach((tr) => tr.stop());
    fluxo.current = null;
  };
  useEffect(() => pararCamara, []);

  // O código lido: ou é uma fatura, e passa-se ao talão, ou diz-se porquê não.
  const lido = (texto, linhasDoPdf = null) => {
    const f = lerCodigoDaFatura(texto);
    if (!f) { setDica('Este código não é de uma fatura portuguesa.'); return false; }
    abrir(f, linhasDoPdf);
    return true;
  };

  // Um PDF sem código: o texto, se tiver o NIF da loja ou o total. A data que
  // o texto não diga é a de hoje; o total que não diga escreve-se na folha.
  const doTexto = (linhasDoPdf) => {
    const f = faturaDoTexto(linhasDoPdf, s.nifs);
    if (!f) return false;
    abrir({ ...f, nifEmitente: f.nifEmitente || '', data: f.data || TODAY_KEY.slice(1), doTexto: true }, linhasDoPdf);
    return true;
  };

  // `prontas`: as linhas dos produtos já preparadas (as de uma fotografia).
  const abrir = (f, linhasDoPdf, prontas = null) => {
    pararCamara();
    const conhecida = (f.nifEmitente && lojaConhecida(f.nifEmitente)) || {};
    const nomes = envelopes.map(e => e.name);
    const pessoa = pessoaDoNif(f.nifAdquirente, s.nifs);
    setFatura(f);
    setLinhasLidas(prontas || (linhasDoPdf ? linhasDaFatura(linhasDoPdf) : []));
    setDeFoto(!linhasDoPdf && !prontas);
    setEscolhas({}); setFicam({});
    setForm({
      total: f.total,
      loja: conhecida.nome || '',
      envelope: nomes.includes(conhecida.envelope) ? conhecida.envelope
        : (nomes.includes('Mercearia') ? 'Mercearia' : nomes[0] || null),
      categoria: conhecida.categoria || 'gerais',
      pessoa,
      donoDoNif: pessoa,           // para o NIF que ninguém da casa tem, ainda
      pagador: adultos.includes(user) ? user : adultos[0],
      meias: true,
    });
    setEtapa('confirmar');
  };

  // ── A câmara ao vivo ──────────────────────────────────────────────────────
  useEffect(() => {
    if (etapa !== 'ler' || desktop || soProdutos) return undefined;
    let vivo = true;
    const md = typeof navigator !== 'undefined' && navigator.mediaDevices;
    if (!md || !md.getUserMedia) {
      setSemCamara('Este navegador não deixa a app usar a câmara ao vivo. Pode escolher uma fotografia ou o PDF da fatura.');
      return undefined;
    }
    md.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } })
      .then((st) => {
        if (!vivo) { st.getTracks().forEach((tr) => tr.stop()); return; }
        fluxo.current = st; setSemCamara(null);
        const v = video.current;
        if (v) { v.srcObject = st; v.play().catch(() => {}); }
      })
      .catch(() => { if (vivo) setSemCamara('A câmara não abriu. Pode escolher uma fotografia ou o PDF da fatura.'); });
    return () => { vivo = false; pararCamara(); };
  }, [etapa, desktop]);

  // Oito segundos sem código: a pastilha do visor sugere a fotografia do
  // talão inteiro — a câmara ao vivo só procura o código (1.62.0).
  const [tarde, setTarde] = useState(false);
  useEffect(() => {
    setTarde(false);
    if (etapa !== 'ler' || semCamara || soProdutos || desktop) return undefined;
    const id = setTimeout(() => setTarde(true), 8000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [etapa, semCamara]);

  // Cinco vezes por segundo, numa cópia de 960 px.
  useEffect(() => {
    if (etapa !== 'ler' || semCamara) return undefined;
    const id = setInterval(() => {
      const v = video.current;
      if (!v || !v.videoWidth) return;
      const texto = codigoEm(v, v.videoWidth, v.videoHeight, LADO_AO_VIVO);
      if (texto) lido(texto);
    }, 200);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [etapa, semCamara]);

  // ── Só produtos: o que o talão diz, com ou sem código ─────────────────────
  // `linhasDoTexto` é o texto lido (da fotografia, ou do PDF); o código QR, se
  // houver, manda na loja, na data e no total — é o que a Autoridade Tributária
  // assina. Sem ele, o NIF, a data e o total tiram-se do próprio texto.
  const comProdutos = (codigo, linhasDoTexto) => {
    const q = codigo ? lerCodigoDaFatura(codigo) : null;
    const d = dadosDoTalao((linhasDoTexto || []).join('\n'));
    const nif = (q && q.nifEmitente) || d.nifEmitente || null;
    const conhecida = (nif && lojaConhecida(nif)) || {};
    setFatura({
      nifEmitente: nif, data: (q && q.data) || d.data || TODAY_KEY.slice(1),
      total: q && q.total != null ? q.total : d.total, numero: (q && q.numero) || null, comCodigo: !!q,
    });
    setLinhasLidas(produtosDoTalao(linhasDaFatura(d.linhas)));
    setDeFoto(false);
    setEscolhas({}); setFicam({});
    setForm({ loja: conhecida.nome || lojaDoPlano() || '' });
    setEtapa('confirmar');
  };
  const lerTalao = (fonte, W, H, codigo, depois) => {
    setALerTalao(0);
    lerTextoDaImagem(fonte, W, H, (p) => setALerTalao(p))
      .then((texto) => comProdutos(codigo, texto.split(/\r?\n/)))
      .catch(() => setErro('Não foi possível ler as letras desta fotografia. Experimente outra vez, ou o PDF da fatura.'))
      .finally(() => { setALerTalao(null); if (depois) depois(); });
  };

  // ── Despesa: a fotografia sem código lê-se pelas letras (1.62.0) ─────────
  // O NIF da loja e o do cliente, o IVA e o ATCUD vêm do leitor do texto das
  // faturas (`faturaDoTexto`); o total, a data e os produtos, do leitor do
  // talão (`dadosDoTalao`, `produtosDoTalao`), que foi medido num talão de
  // papel verdadeiro e conhece os enganos da leitura («Tota])»).
  const daFotografia = (fonte, W, H, depois) => {
    pararCamara();
    setSemCamara('Fotografe o talão inteiro, direito e com boa luz — ou escolha o PDF da fatura.');
    setALerTalao(0);
    lerTextoDaImagem(fonte, W, H, (p) => setALerTalao(p))
      .then((texto) => {
        const f = faturaDoTexto(texto.split(/\r?\n/), s.nifs) || {};
        const d = dadosDoTalao(texto);
        const total = d.total != null ? d.total : (f.total != null ? f.total : null);
        const nif = f.nifEmitente || d.nifEmitente || '';
        if (total == null && !nif) {
          setErro('Não se leram nesta fotografia nem o código QR, nem o NIF da loja ou o total. Fotografe o talão inteiro, direito e com boa luz.');
          return;
        }
        abrir({
          nifEmitente: nif, nifAdquirente: f.nifAdquirente || null, data: f.data || d.data || TODAY_KEY.slice(1),
          numero: f.numero || '', atcud: f.atcud || '', iva: f.iva || 0, total, doTexto: true, deFotografia: true,
        }, null, produtosDoTalao(linhasDaFatura(d.linhas)));
      })
      .catch(() => setErro('Não foi possível ler as letras desta fotografia. Experimente outra vez, ou o PDF da fatura.'))
      .finally(() => { setALerTalao(null); if (depois) depois(); });
  };

  // ── Uma imagem: a fotografia escolhida ou largada ─────────────────────────
  const daImagem = (ficheiro) => {
    if (!ficheiro) return;
    setErro(null); setDica(null);
    if (ePdf(ficheiro)) { doPdf(ficheiro); return; }
    if (!String(ficheiro.type || '').startsWith('image/')) {
      setErro('Isto não é uma imagem nem um PDF. Escolha a fotografia da fatura, ou o PDF que a loja enviou.');
      return;
    }
    const url = URL.createObjectURL(ficheiro);
    const img = new window.Image();
    img.onload = () => {
      if (soProdutos) {
        // O código, se a fotografia o apanhou; e as letras, sempre.
        const codigo = codigoEm(img, img.naturalWidth, img.naturalHeight, LADO_DA_IMAGEM, 'attemptBoth');
        lerTalao(img, img.naturalWidth, img.naturalHeight, codigo, () => URL.revokeObjectURL(url));
        return;
      }
      // Grande primeiro, e se não der, mais pequena e com as cores trocadas:
      // um código pequeno numa fotografia grande lê-se melhor ampliado, e um
      // código impresso a branco sobre escuro só se lê invertido.
      const texto = codigoEm(img, img.naturalWidth, img.naturalHeight, LADO_DA_IMAGEM, 'attemptBoth')
        || codigoEm(img, img.naturalWidth, img.naturalHeight, 1000, 'attemptBoth');
      if (texto && lido(texto)) { URL.revokeObjectURL(url); return; }
      // Sem código (ou com um que não é de fatura): as letras do talão.
      daFotografia(img, img.naturalWidth, img.naturalHeight, () => URL.revokeObjectURL(url));
    };
    img.onerror = () => { URL.revokeObjectURL(url); setErro('Não foi possível abrir esta imagem.'); };
    img.src = url;
  };

  // ── Um PDF: a fatura que chegou por correio ───────────────────────────────
  const [aLerPdf, setALerPdf] = useState(false);
  const doPdf = (ficheiro) => {
    setALerPdf(true); setDica('A ler o PDF…');
    lerPdf(ficheiro, LADO_DA_IMAGEM, (c) => codigoEm(c, c.width, c.height, LADO_DA_IMAGEM, 'attemptBoth')
      || codigoEm(c, c.width, c.height, 1000, 'attemptBoth'))
      .then(({ codigo, linhas }) => {
        if (soProdutos) {
          // Um PDF digitalizado é uma fotografia dentro de um PDF: não tem texto.
          if (!linhas.length) { setErro('Este PDF não tem texto — é uma digitalização. Uma fotografia do talão também serve.'); return; }
          comProdutos(codigo, linhas);
          return;
        }
        if (codigo && lido(codigo, linhas)) return;
        // Sem código (ou com um que não é de fatura): o texto do PDF.
        if (doTexto(linhas)) return;
        setErro(!linhas.length
          ? 'Este PDF não tem código QR nem texto — é uma digitalização. Uma fotografia do código da fatura também serve.'
          : 'Não se encontrou neste PDF o código QR, nem o NIF da loja ou o total. Uma fotografia do código da fatura também serve.');
      })
      .catch((e) => setErro(/password/i.test(String(e && e.name) + String(e && e.message))
        ? 'Este PDF tem palavra-passe. Abra-o, faça uma captura da página com o código e escolha-a aqui.'
        : 'Não foi possível abrir este PDF. Uma fotografia da fatura também serve.'))
      .finally(() => { setALerPdf(false); setDica(null); });
  };

  const fechar = () => { pararCamara(); onClose(); };
  const outra = () => {
    setFatura(null); setForm(null); setErro(null); setDica(null);
    setLinhasLidas([]); setEscolhas({}); setEtapa('ler');
  };

  // ── Os produtos: as linhas lidas, reconhecidas, com as escolhas por cima ──
  //
  // Recalcula-se com o nome da loja: a diferença para a última vez e a outra
  // loja mais barata dependem dela. Um nome mudado à mão volta a comparar.
  const lojaEscrita = form ? form.loja.trim() : '';
  // As palavras que a casa já escreveu dão os acentos ao nome sugerido.
  const palavras = palavrasDaCasa();
  const chaveDasPalavras = palavras.join('|');
  // ⚠ Com os artigos da LISTA também (22/12/2026): um artigo que só esteve na
  // lista reconhece-se como um produto, e a linha vem proposta para ele.
  const lista = listaParaAFatura();
  const chaveDaLista = lista.map(i => `${i.id}:${i.label}`).join('|');
  const preparadas = useMemo(() => (fatura && linhasLidas.length
    ? prepararLinhas(linhasLidas, { nif: fatura.nifEmitente, loja: lojaEscrita, produtos: produtosComALista(s.produtos || [], lista), precos: precosDaCasa,
        vocabulario: palavras })
    // eslint-disable-next-line react-hooks/exhaustive-deps
    : []), [fatura, linhasLidas, lojaEscrita, s.produtos, precosDaCasa, chaveDasPalavras, chaveDaLista]);
  const todas = preparadas.map(l => {
    const e = escolhas[l.i];
    if (!e) return l;
    const m = { ...l, ...e };
    if (e.produto !== undefined && e.produto !== l.produto) {
      m.maisBarato = m.produto ? maisBaratoNoutraLoja(precosDaCasa, m.produto, lojaEscrita, m.valor, m.quantidade) : null;
      m.diferenca = null;
    }
    if (m.estado === 'ignorado' || m.estado === 'tirado') m.maisBarato = null;
    return m;
  });
  // «Tirar» (1.61.2): uma linha tirada sai SÓ desta leitura — não se guarda,
  // não se ensina à casa (ao contrário de «Não é produto»), não conta na soma
  // nem nos avisos. Fica à vista em «Tirados», para se repor.
  const linhas = todas.filter(l => l.estado !== 'tirado');
  const mudarLinha = (i, campos) => setEscolhas(x => ({ ...x, [i]: { ...(x[i] || {}), ...campos } }));
  const novosSemNome = linhas.some(l => l.estado === 'novo' && !String(l.produto || '').trim());
  const resumo = resumoDoMaisBarato(linhas);
  // O que veio da lista desta ida. Os habituais não saem (ficam para a
  // próxima, como no fecho de uma ida); os outros saem, salvo os desmarcados.
  const vieram = linhas.length ? vieramNaFatura(linhas, lista) : [];
  const saem = vieram.filter(i => !i.staple && !ficam[i.id]);
  const catalogo = useMemo(() => (linhas.length ? catalogoDaCasa().map(a => ({ nome: a.nome, corredor: a.corredor, naLista: a.naLista })) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [linhas.length, s.produtos, chaveDaLista]);

  // ── O registo ─────────────────────────────────────────────────────────────
  // Do texto de um PDF, o NIF do cliente pode não se ter lido: não se sabe de
  // quem é a fatura, e pergunta-se — sem guardar NIF nenhum.
  // Sem o NIF da LOJA não é uma fatura (o talão do Multibanco): regista-se só
  // como despesa, fora do IRS e do catálogo.
  const semNifDaLoja = !!(fatura && fatura.doTexto && !fatura.nifEmitente);
  const semNifLido = !!(fatura && fatura.doTexto && !semNifDaLoja && !fatura.nifAdquirente);
  const nifSemDono = fatura && !semNifLido && fatura.nifAdquirente !== CONSUMIDOR_FINAL && !pessoaDoNif(fatura.nifAdquirente, s.nifs);
  // O total que se regista: o do código, ou o do texto como estiver no campo.
  const valor = fatura && fatura.doTexto ? (form && form.total > 0 ? form.total : null) : fatura && fatura.total;
  // A mesma fatura duas vezes: pelo ATCUD; e, do texto sem ATCUD, pela mesma
  // loja, no mesmo dia, com o mesmo total.
  const repetida = !fatura ? null : fatura.atcud
    ? (s.faturas || []).find(f => f.atcud && f.atcud === fatura.atcud && f.nifEmitente === fatura.nifEmitente)
    : fatura.doTexto && fatura.nifEmitente && valor
      ? (s.faturas || []).find(fx => fx.nifEmitente === fatura.nifEmitente && fx.data === fatura.data && Number(fx.valor) === valor) : null;
  const registar = () => {
    const f = fatura;
    const pessoa = nifSemDono ? (form.donoDoNif || null) : form.pessoa;
    // Sem NIF lido, o da pessoa escolhida, se a casa o souber.
    const nifAdquirente = semNifLido ? ((pessoa && (s.nifs || {})[pessoa]) || '') : f.nifAdquirente;
    // O NIF de quem a casa ainda não sabia fica guardado — a próxima fatura
    // dessa pessoa já se reconhece sozinha.
    if (nifSemDono && form.donoDoNif && nifValido(f.nifAdquirente)) guardarNif(form.donoDoNif, f.nifAdquirente);
    // Os produtos e os preços, com o dia da FATURA — é nesse dia que custou.
    if (linhas.length && !semNifDaLoja) confirmarProdutos(linhas, { nif: f.nifEmitente, loja: form.loja, dia: `d${f.data}` });
    // O que veio da lista sai dela, comprado (22/12/2026).
    if (saem.length) compradosNaFatura(saem.map(i => i.id), form.loja);
    registarDespesa({
      envelope: form.envelope, valor, descricao: form.loja.trim(),
      pagador: form.pagador, divideMeias: form.meias,
      fatura: semNifDaLoja ? null : {
        nifEmitente: f.nifEmitente, nifAdquirente, atcud: f.atcud, iva: f.iva,
        data: f.data, loja: form.loja.trim(),
        categoria: nifAdquirente === CONSUMIDOR_FINAL ? 'nenhuma' : form.categoria,
        pessoa,
      },
    });
    fechar();
  };

  // ── O desenho ─────────────────────────────────────────────────────────────
  const sobreVisor = corSobre(t.chrome);
  const botaoDeTexto = (rotulo, fn, etiqueta) => (
    <Pressable onPress={fn} accessibilityRole="button" accessibilityLabel={etiqueta || rotulo}
      style={({ pressed }) => ({ minWidth: 76, minHeight: 44, alignItems: 'center', justifyContent: 'center',
        paddingHorizontal: S.sm, opacity: pressed ? 0.6 : 1 })}>
      <Text style={{ fontFamily: FONT.ui, fontSize: 14, fontWeight: '600', color: t.actFg }}>{rotulo}</Text>
    </Pressable>
  );

  const entradaDaImagem = React.createElement('input', { ref: inputImagem, type: 'file', accept: IMAGEM_OU_PDF,
    onChange: (e) => { daImagem(e.target.files && e.target.files[0]); e.target.value = ''; }, style: { display: 'none' } });

  const visor = semCamara ? React.createElement('div', {
    onDragOver: (e) => { e.preventDefault(); setPorCima(true); },
    onDragLeave: () => setPorCima(false),
    onDrop: (e) => { e.preventDefault(); setPorCima(false); daImagem(e.dataTransfer.files && e.dataTransfer.files[0]); },
    style: { height: ALTURA, borderRadius: raioDoCartao(t), border: `2px dashed ${t.actBrd}`, background: porCima ? t.actBg : t.subtle,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: S.md, padding: S.xl, boxSizing: 'border-box' },
  },
  <Icon name="codigoQr" size={32} color={t.titulo} />,
  <Text style={{ fontFamily: FONT.body, fontSize: 15, lineHeight: 22, color: t.text2, textAlign: 'center', maxWidth: 360 }}>{semCamara}</Text>,
  <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: aLerTalao != null ? t.actFg : t.text3, textAlign: 'center' }}>
    {aLerTalao != null ? 'A ler o talão…'
      : aLerPdf ? 'A ler o PDF…'
        : soProdutos ? 'As letras leem-se neste aparelho — o talão não sai daqui.'
          : 'O código lê-se neste aparelho — a fatura não sai daqui.'}
  </Text>,
  // O andamento é uma BARRA e não «45 %»: a casa não escreve proporções em
  // percentagem (`o-dinheiro-diz-se-em-euros`, «as barras ficam»).
  aLerTalao != null ? (
    <View accessibilityRole="progressbar" accessibilityLabel="A ler o talão"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(aLerTalao * 100) }} style={{ width: 220 }}>
      <Bar t={t} pct={Math.max(4, aLerTalao * 100)} color={t.titulo} height={4} />
    </View>
  ) : null,
  aLerTalao != null && aLerTalao < 0.2 ? (
    <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.text3, textAlign: 'center', maxWidth: 320 }}>
      {'Da primeira vez descarrega o leitor de letras (cerca de 5\u00A0MB); depois fica neste aparelho.'}
    </Text>
  ) : null,
  ) : (
    <View style={{ height: ALTURA, borderRadius: raioDoCartao(t), overflow: 'hidden', backgroundColor: t.chrome }}>
      {React.createElement('video', { ref: video, playsInline: true, muted: true, autoPlay: true,
        style: { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' } })}
      <View pointerEvents="none" style={{ position: 'absolute', top: S.md, left: 0, right: 0, alignItems: 'center' }}>
        <Text style={{ fontFamily: FONT.ui, fontSize: 13, color: corSobre('#000000'), paddingHorizontal: S.md, paddingVertical: 6,
          borderRadius: R.pill, overflow: 'hidden', backgroundColor: 'rgba(0,0,0,0.6)' }}>
          {dica || (tarde ? 'Não encontra o código? Fotografe o talão inteiro' : 'Aponte ao código quadrado, no fundo da fatura')}
        </Text>
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', left: '50%', top: '50%', width: 180, height: 180,
        marginLeft: -90, marginTop: -90, borderWidth: 3, borderColor: sobreVisor, borderRadius: raioDoCartao(t), opacity: 0.85 }} />
    </View>
  );

  if (etapa === 'ler') {
    return (
      <Sheet t={t} title="Ler Fatura" sub={soProdutos ? 'Os produtos e os preços, para o catálogo'
        : desktop ? 'Largue a fotografia ou o PDF da fatura' : 'Aponte ao código QR da fatura'} onClose={fechar}
        action={(
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            {botaoDeTexto('Cancelar', fechar, 'Cancelar a leitura')}
            <View style={{ flex: 1, maxWidth: 240 }}>
              <Primary t={t} comum label={desktop ? 'Escolher o ficheiro' : 'Fotografia ou PDF'}
                disabled={aLerTalao != null || aLerPdf}
                onPress={() => inputImagem.current && inputImagem.current.click()} />
            </View>
          </View>
        )}>
        {entradaDaImagem}
        {visor}
        {!soProdutos && !desktop ? (
          <View style={{ flexDirection: 'row', gap: S.md, alignItems: 'flex-start' }}>
            <Icon name="camera" size={20} color={t.titulo} />
            <Text style={{ flex: 1, fontFamily: FONT.body, fontSize: 14, lineHeight: 21, color: t.text2 }}>
              {'Sem código QR? Toque em «Fotografia ou PDF» e fotografe o talão inteiro, direito e com boa luz: as letras leem-se neste telemóvel.'}
            </Text>
          </View>
        ) : null}
        {erro ? <Aviso t={t} texto={erro} /> : null}
      </Sheet>
    );
  }

  if (soProdutos) return (
    <ConfirmarProdutos t={t} fatura={fatura} form={form} setForm={setForm} linhas={linhas} todas={todas} resumo={resumo}
      seccoes={seccoes} mudarLinha={mudarLinha} catalogo={catalogo} novosSemNome={novosSemNome}
      botaoDeTexto={botaoDeTexto} outra={outra} fechar={fechar}
      guardar={(aGuardar) => {
        confirmarProdutos(linhas, { nif: fatura.nifEmitente, loja: form.loja.trim(), dia: `d${fatura.data}` });
        fechar();
      }} />
  );

  // ── O talão ───────────────────────────────────────────────────────────────
  const f = fatura;
  const consumidorFinal = f.nifAdquirente === CONSUMIDOR_FINAL;
  const linhaDoTalao = (a, b, forte) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: S.md }}>
      <Text style={{ fontFamily: forte ? FONT.display : FONT.ui, fontSize: forte ? 15 : 13, color: forte ? t.text1 : t.text2 }}>{a}</Text>
      <Text style={{ fontFamily: forte ? FONT.display : FONT.ui, fontSize: forte ? 15 : 13, color: forte ? t.text1 : t.text2 }}>{b}</Text>
    </View>
  );
  const quemTexto = consumidorFinal ? null
    : nifSemDono ? null
      : `Fatura em nome de ${form.pessoa}`;

  return (
    <Sheet t={t} title={f.motivo ? 'Fatura Lida' : 'Confirmar a Fatura'} sub="Lida agora · nada saiu deste aparelho" onClose={fechar}
      action={f.motivo ? (
        <Primary t={t} comum largo label="Ler outra fatura" onPress={outra} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
          {botaoDeTexto('Ler outra', outra, 'Ler outra fatura')}
          <View style={{ flex: 1 }}>
            <Primary t={t} comum largo disabled={!form.envelope || !!repetida || novosSemNome || !valor}
              label={valor ? `Registar ${EUR(valor)}${saem.length ? ` e tirar ${saem.length} da lista` : ''}` : 'Falta o total'} onPress={registar} />
          </View>
        </View>
      )}>
      <View style={{ borderWidth: 1, borderColor: t.border, borderRadius: raioDoCartao(t), backgroundColor: t.surface, padding: S.lg, gap: S.xs }}>
        <Text style={{ fontFamily: FONT.display, fontSize: 15, color: t.text1 }}>{form.loja || 'Loja por identificar'}</Text>
        <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>
          {[f.nifEmitente ? `NIF ${formatarNif(f.nifEmitente)}` : 'NIF da loja não lido', ddmmaaaa(f.data), f.numero].filter(Boolean).join(' · ')}
        </Text>
        <View style={{ height: 1, backgroundColor: t.divider, marginVertical: S.sm }} />
        {f.doTexto && !f.iva ? null : linhaDoTalao('IVA', EUR(f.iva))}
        {linhaDoTalao('Total', valor ? EUR(valor) : '—', true)}
        {linhas.length && valor && !semNifDaLoja ? <SomaDasLinhas t={t} linhas={linhas} total={valor} doTexto={f.doTexto} /> : null}
      </View>

      {f.motivo ? <Aviso t={t} texto={f.motivo} /> : (
        <>
          {repetida ? <Aviso t={t} texto={`Esta fatura já foi registada (${ddmmaaaa(repetida.data)}). Registá-la outra vez gastava o dinheiro duas vezes.`} /> : null}

          {/* Um PDF sem código (1.61.0): o que está no cartão leu-se do texto,
              e o total corrige-se aqui antes de registar. */}
          {f.doTexto ? (
            <View style={{ gap: S.sm }}>
              <Aviso t={t} texto={semNifDaLoja
                ? (f.deFotografia
                  ? 'Isto parece o talão do Multibanco: tem o total, mas não é uma fatura. Regista-se como despesa e não conta para o IRS. Se precisar da fatura, peça-a à loja.'
                  : 'Não se leu o NIF da loja neste PDF: regista-se como despesa e não conta para o IRS.')
                : f.deFotografia
                  ? 'Este talão não tem código QR: os valores leram-se da fotografia. Confira o total, sobretudo os cêntimos, antes de registar.'
                  : 'Este PDF não tem código QR: os valores leram-se do texto da fatura. Confira o total antes de registar.'} />
              <Label t={t}>Total da fatura</Label>
              <NumField t={t} value={form.total} vazio rotulo="Total da fatura" placeholder="Escreva o total" step={1}
                onChange={(v) => setForm(x => ({ ...x, total: v }))} />
            </View>
          ) : null}

          {resumo.n ? (
            <View style={{ flexDirection: 'row', gap: S.md, alignItems: 'flex-start' }}>
              <Icon name="storefront" size={20} color={t.state.warnTexto} />
              <Text style={{ flex: 1, fontFamily: FONT.body, fontSize: 14.5, lineHeight: 21, color: t.text1 }}>
                {`${resumo.n === 1 ? 'Um produto foi mais barato' : `${resumo.n} produtos foram mais baratos`} noutra loja — poupava ${EUR(resumo.poupanca)}.`}
              </Text>
            </View>
          ) : null}

          <View style={{ gap: S.sm }}>
            <Label t={t}>Nome da loja</Label>
            <TextInput value={form.loja} onChangeText={(v) => setForm(x => ({ ...x, loja: v.slice(0, 60) }))}
              placeholder="Ex: Continente"
              placeholderTextColor={t.text3} accessibilityLabel="Nome da loja"
              style={{ minHeight: 44, borderWidth: 1, borderColor: t.border, borderRadius: raioDoCampo(t), paddingHorizontal: S.md,
                fontFamily: FONT.body, fontSize: 16, color: t.text1, backgroundColor: t.surface }} />
            {/* ⚠ A explicação era o texto de exemplo do campo, e no telemóvel
                cortava-se a meio («…daqu», 22/12/2026). Passa para baixo. */}
            <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 18, color: t.text3 }}>
              {f.doTexto && !f.nifEmitente ? `Escreva o nome da loja, como vem ${f.deFotografia ? 'no talão' : 'na fatura'}.` : `${f.doTexto ? 'A casa' : 'O código não traz o nome — a casa'} lembra-o daqui em diante.`}
            </Text>
          </View>

          {/* Para o IRS de quem: o NIF da fatura diz — ou diz que não diz. */}
          {semNifDaLoja ? null : consumidorFinal ? (
            <Aviso t={t} texto="Fatura sem NIF: não conta para o IRS de ninguém. Ainda pode pedir à loja uma com o NIF." />
          ) : semNifLido ? (
            <CampoDeEscolha t={t} rotulo="Fatura em nome de" titulo="Em nome de quem"
              sub={f.deFotografia ? 'O NIF do cliente não se leu no talão' : 'O NIF do cliente não se leu no PDF'}
              valor={form.pessoa || ''}
              opcoes={[...Object.keys(MEMBERS).map(n => ({ valor: n, titulo: n })), { valor: '', titulo: 'De ninguém da casa' }]}
              aoEscolher={(v) => setForm(x => ({ ...x, pessoa: v || null }))} />
          ) : nifSemDono ? (
            <CampoDeEscolha t={t} rotulo={`De quem é o NIF ${formatarNif(f.nifAdquirente)}?`} titulo="De quem é este NIF"
              sub="Fica guardado para as próximas faturas"
              valor={form.donoDoNif || ''}
              opcoes={[...Object.keys(MEMBERS).map(n => ({ valor: n, titulo: n })), { valor: '', titulo: 'De ninguém da casa' }]}
              aoEscolher={(v) => setForm(x => ({ ...x, donoDoNif: v || null }))} />
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 44 }}>
              <Avatar {...avatarDe(form.pessoa, MEMBERS[form.pessoa], t.text3)} size={28} />
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text1 }}>{quemTexto}</Text>
                <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.text3 }}>Conta para o IRS desta pessoa, no e-Fatura</Text>
              </View>
            </View>
          )}
          {consumidorFinal || semNifDaLoja ? null : (
            <CampoDeEscolha t={t} rotulo="Para o IRS" titulo="Para o IRS"
              sub="A categoria final é a do e-Fatura; a casa lembra esta para a loja"
              valor={form.categoria}
              opcoes={CATEGORIAS_IRS.map(c => ({ valor: c.id, titulo: c.nome }))}
              aoEscolher={(v) => setForm(x => ({ ...x, categoria: v }))} />
          )}

          {todas.length && !semNifDaLoja ? (
            <ProdutosDaFatura t={t} linhas={todas} corredores={seccoes || []} mudar={mudarLinha} catalogo={catalogo} />
          ) : deFoto ? (
            <Text style={{ fontFamily: FONT.ui, fontSize: 12, lineHeight: 18, color: t.text3 }}>
              Os produtos e os preços leem-se do PDF da fatura. De uma fotografia com código, só o código.
            </Text>
          ) : null}

          {/* ── Da lista desta ida (22/12/2026) ──────────────────────────────
              O que veio na fatura sai da lista, comprado; desmarca-se o que
              tem de ficar (só se trouxe metade). O habitual fica sempre. */}
          {vieram.length ? (
            <View>
              <SectionTitle t={t}>{`Da lista desta ida · ${vieram.length}`}</SectionTitle>
              {vieram.map((i, n) => {
                const sai = !i.staple && !ficam[i.id];
                const linha = (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 52 }}>
                    {i.staple ? <View style={{ width: MARCA }} /> : <MarcaDeEstado t={t} estado={sai ? 'marcado' : 'por-marcar'} size={MARCA} />}
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text1 }} numberOfLines={2}>{i.label}</Text>
                      <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.text3 }}>
                        {i.staple ? 'habitual — comprado, fica para a próxima ida' : sai ? 'veio nesta fatura — sai da lista, comprado' : 'veio, mas fica na lista'}
                      </Text>
                    </View>
                  </View>
                );
                return (
                  <View key={i.id} style={{ borderBottomWidth: n === vieram.length - 1 ? 0 : 1, borderBottomColor: t.divider, paddingHorizontal: S.xs }}>
                    {i.staple ? linha : (
                      <Pressable onPress={() => setFicam(x => ({ ...x, [i.id]: !x[i.id] }))} accessibilityRole="checkbox"
                        accessibilityState={{ checked: sai }} aria-checked={sai} accessibilityLabel={`${i.label}: ${sai ? 'sai da lista' : 'fica na lista'}`}
                        style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
                        {linha}
                      </Pressable>
                    )}
                  </View>
                );
              })}
              <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 18, color: t.text3, marginTop: S.xs }}>
                {`${lista.length - vieram.length > 0 ? `${plural(lista.length - vieram.length, 'outro artigo fica', 'outros artigos ficam')} na lista. ` : ''}Desmarque o que veio mas ainda tem de se comprar.`}
              </Text>
            </View>
          ) : null}

          <CampoDeEscolha t={t} rotulo="Envelope" titulo="Envelope" sub="Onde esta despesa entra"
            valor={form.envelope}
            opcoes={envelopes.map(e => ({ valor: e.name, titulo: e.name }))}
            aoEscolher={(v) => setForm(x => ({ ...x, envelope: v }))} />

          <View style={{ gap: S.md }}>
            <Label t={t}>Quem pagou</Label>
            <EscolherPessoa t={t} membros={adultos} valor={form.pagador} MEMBERS={MEMBERS}
              onEscolher={(v) => setForm(x => ({ ...x, pagador: v }))} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 44 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text1 }}>Dividir a meias</Text>
              <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 18, color: t.text3 }}>
                {form.meias ? `Metade (${EUR(f.total / 2)}) entra na conta entre os dois.` : 'A despesa fica a cargo de quem pagou.'}
              </Text>
            </View>
            <Toggle t={t} on={form.meias} label="Dividir a meias" onPress={() => setForm(x => ({ ...x, meias: !x.meias }))} />
          </View>
        </>
      )}
    </Sheet>
  );
}

// A soma das linhas lidas contra o total do código. O leitor de linhas foi
// escrito sem as faturas verdadeiras à frente (`src/fatura-linhas.js`): é aqui
// que um engano dele se vê. O que se regista é SEMPRE o total do código.
function SomaDasLinhas({ t, linhas, total, guarda = null, doTexto = false }) {
  const falta = diferencaDoTotal(linhas, total);
  const descontos = linhas.filter(l => l.tipo === 'desconto').reduce((a, l) => a + l.valor, 0);
  const bate = falta === 0;
  return (
    <View style={{ flexDirection: 'row', gap: S.sm, alignItems: 'flex-start', marginTop: S.xs }}>
      <Icon name={bate ? 'check' : 'warning'} size={16} color={bate ? t.state.okTexto : t.state.warnTexto} />
      <Text style={{ flex: 1, fontFamily: FONT.ui, fontSize: 12, lineHeight: 17, color: bate ? t.state.okTexto : t.state.warnTexto }}>
        {bate
          ? `${linhas.length === 1 ? 'A linha lida soma' : `As ${plural(linhas.length, 'linha lida', 'linhas lidas')} somam`} ${EUR(total)}${descontos ? ` (com ${EUR(descontos)} de descontos)` : ''}.`
          : `As linhas lidas somam ${EUR(somaDasLinhas(linhas))} — ${falta > 0 ? 'faltam' : 'sobram'} ${EUR(Math.abs(falta))}. ${guarda ? 'Confira os preços antes de os guardar.' : doTexto ? 'Regista-se o total do campo abaixo.' : 'Regista-se o total do código.'}`}
      </Text>
    </View>
  );
}

// Um aviso de uma linha: o ícone e o texto, sem caixa de cor.
function Aviso({ t, texto }) {
  return (
    <View style={{ flexDirection: 'row', gap: S.md, alignItems: 'flex-start' }}>
      <Icon name="warning" size={20} color={t.state.warnTexto} />
      <Text style={{ flex: 1, fontFamily: FONT.body, fontSize: 14.5, lineHeight: 21, color: t.text2 }}>{texto}</Text>
    </View>
  );
}

// O segundo passo do modo «produtos» (1.60.0): a loja, os produtos e «Guardar».
// Nada de envelope, de NIF do cliente, de IRS nem de lista — é o catálogo.
// O que se guarda são os produtos e os PREÇOS (`confirmarProdutos`), com o dia
// do talão; a mesma compra lida duas vezes não entra duas vezes (o índice único
// dos `precos`).
function ConfirmarProdutos({ t, fatura: f, form, setForm, linhas, todas, resumo, seccoes, mudarLinha, catalogo, novosSemNome,
  botaoDeTexto, outra, fechar, guardar }) {
  const aGuardar = linhas.filter(l => l.tipo !== 'desconto' && l.estado !== 'ignorado' && l.estado !== 'desconto').length;
  const semLoja = !form.loja.trim();
  return (
    <Sheet t={t} title="Produtos da Fatura" sub="Lida agora · nada saiu deste aparelho" onClose={fechar}
      action={(
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
          {botaoDeTexto('Ler outra', outra, 'Ler outra fatura')}
          <View style={{ flex: 1 }}>
            <Primary t={t} comum largo disabled={!aGuardar || semLoja || novosSemNome}
              label={aGuardar ? `Guardar ${plural(aGuardar, 'preço', 'preços')}` : 'Nada para guardar'}
              onPress={() => guardar(aGuardar)} />
          </View>
        </View>
      )}>
      <View style={{ borderWidth: 1, borderColor: t.border, borderRadius: raioDoCartao(t), backgroundColor: t.surface, padding: S.lg, gap: S.xs }}>
        <Text style={{ fontFamily: FONT.display, fontSize: 15, color: t.text1 }}>{form.loja.trim() || 'Loja por identificar'}</Text>
        <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>
          {[f.nifEmitente ? `NIF ${formatarNif(f.nifEmitente)}` : null, ddmmaaaa(f.data), f.numero].filter(Boolean).join(' · ')}
        </Text>
        {f.total != null ? (
          <>
            <View style={{ height: 1, backgroundColor: t.divider, marginVertical: S.sm }} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: S.md }}>
              <Text style={{ fontFamily: FONT.display, fontSize: 15, color: t.text1 }}>Total</Text>
              <Text style={{ fontFamily: FONT.display, fontSize: 15, color: t.text1 }}>{EUR(f.total)}</Text>
            </View>
            {linhas.length ? <SomaDasLinhas t={t} linhas={linhas} total={f.total} guarda="preços" /> : null}
          </>
        ) : null}
      </View>

      {!todas.length ? (
        <Aviso t={t} texto="Não se leram produtos nesta fatura. Numa fotografia, o talão tem de estar inteiro, direito e com boa luz; o PDF que a loja envia lê-se sempre melhor." />
      ) : null}

      {resumo.n ? (
        <View style={{ flexDirection: 'row', gap: S.md, alignItems: 'flex-start' }}>
          <Icon name="storefront" size={20} color={t.state.warnTexto} />
          <Text style={{ flex: 1, fontFamily: FONT.body, fontSize: 14.5, lineHeight: 21, color: t.text1 }}>
            {`${resumo.n === 1 ? 'Um produto foi mais barato' : `${resumo.n} produtos foram mais baratos`} noutra loja — poupava ${EUR(resumo.poupanca)}.`}
          </Text>
        </View>
      ) : null}

      <View style={{ gap: S.sm }}>
        <Label t={t}>Nome da loja</Label>
        <TextInput value={form.loja} onChangeText={(v) => setForm(x => ({ ...x, loja: v.slice(0, 60) }))}
          placeholder="Ex: Continente" placeholderTextColor={t.text3} accessibilityLabel="Nome da loja"
          style={{ minHeight: 44, borderWidth: 1, borderColor: semLoja ? t.state.warn : t.border, borderRadius: raioDoCampo(t), paddingHorizontal: S.md,
            fontFamily: FONT.body, fontSize: 16, color: t.text1, backgroundColor: t.surface }} />
        <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 18, color: t.text3 }}>
          {semLoja ? 'Escreva a loja: é por ela que a casa compara os preços.' : 'É por ela que a casa compara os preços.'}
        </Text>
      </View>

      {todas.length ? (
        <ProdutosDaFatura t={t} linhas={todas} corredores={seccoes || []} mudar={mudarLinha} catalogo={catalogo} />
      ) : null}
    </Sheet>
  );
}
