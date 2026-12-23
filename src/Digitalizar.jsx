import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, useWindowDimensions } from 'react-native';
import { S, R, FONT, corSobre } from './theme';
import { Primary, Segmented, raioDoToque, raioDoCartao } from './ui';
import Icon from './Icon';
import Sheet from './Sheet';
import { MAX_BYTES } from './documentos';
import {
  encontrarFolha, cinzentoDe, escalarCantos, cantosQuietos, cantosPorOmissao,
  tamanhoDeSaida, endireitar, modoDocumento, pdfDeJPEGs, MAX_PAGINAS,
} from './digitalizar-imagem';

/**
 * Digitalizar um documento (15/12/2026, `design/digitalizar-documento.dc.html`;
 * «avança, ao lado do fotografar, em documento»).
 *
 * Três passos dentro de UMA folha — o cabeçalho e o rodapé da app ficam à
 * vista (INVARIANTE #1):
 *
 *   câmara   a câmara ao vivo procura a folha (`encontrarFolha`, três vezes por
 *            segundo); quando ela fica parada, a fotografia tira-se sozinha.
 *   cantos   os quatro cantos arrastam-se (alvos de 44), com uma lupa.
 *   pronta   a página endireitada, em «Documento» por omissão ou «Cor»;
 *            «Rodar», «Outra página», e «Usar» faz o PDF.
 *
 * Só na WEB: a câmara ao vivo é o `getUserMedia` e as contas são feitas em
 * `canvas` do navegador. Precisa de `camera=(self)` no `Permissions-Policy` do nginx — com
 * `camera=()` o navegador recusa-a, e a folha oferece a câmara do telemóvel e
 * a galeria, que seguem para os mesmos cantos.
 *
 * O PDF devolve-se como `data:` — como as fotografias da câmara na web —, e
 * não como `blob:`, que morre ao recarregar a página antes de o anexo subir.
 */

const LADO_DA_PAGINA = 1800;   // o lado maior da página endireitada, em px
const LADO_DA_FOTOGRAFIA = 3200;
const DETECAO_AO_VIVO = 240;   // o lado da imagem pequena onde se procura a folha
const DETECAO_NA_FOTOGRAFIA = 640;
// ⚠ Construída por concatenação, de propósito: escrita inteira, a barra e o
// asterisco abrem um comentário de bloco para os guardas que leem o código
// como texto, e eles apagavam o ficheiro daqui até ao próximo fecho
// (`um-comentario-nao-abre-um-bloco`).
const QUALQUER_IMAGEM = 'image/' + '*';
const MARGEM = 0.008;           // um pouco para dentro dos cantos, para a mesa não ficar na borda

const novaImagem = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// Procura a folha numa imagem (ou no vídeo), numa cópia pequena, e devolve os
// cantos na escala dela. ⚠ O `width` de um <video> é o do elemento, não o da
// imagem: as dimensões vêm à parte (`videoWidth`).
function detectarEm(cv, W, H, lado) {
  const f = Math.min(1, lado / Math.max(W, H));
  const w = Math.max(1, Math.round(W * f)), h = Math.max(1, Math.round(H * f));
  const p = novaImagem(w, h), c = p.getContext('2d', { willReadFrequently: true });
  c.drawImage(cv, 0, 0, w, h);
  const q = encontrarFolha(cinzentoDe(c.getImageData(0, 0, w, h).data, w, h), w, h);
  return q ? escalarCantos(q, 1 / f) : null;
}

// Uma imagem rodada `quartos` × 90°.
function rodada(cv, quartos) {
  if (!quartos) return cv;
  const deitada = quartos % 2 === 1, out = novaImagem(deitada ? cv.height : cv.width, deitada ? cv.width : cv.height);
  const c = out.getContext('2d');
  c.translate(out.width / 2, out.height / 2); c.rotate((quartos * Math.PI) / 2);
  c.drawImage(cv, -cv.width / 2, -cv.height / 2);
  return out;
}

const jpegDe = (cv, qualidade = 0.85) => new Promise((ok, falha) => cv.toBlob((b) => {
  if (!b) { falha(new Error('sem JPEG')); return; }
  b.arrayBuffer().then(a => ok(new Uint8Array(a)), falha);
}, 'image/jpeg', qualidade));

const comoDataURI = (bytes, tipo) => new Promise((ok, falha) => {
  const r = new FileReader();
  r.onload = () => ok(r.result); r.onerror = falha;
  r.readAsDataURL(new Blob([bytes], { type: tipo }));
});

export default function Digitalizar({ t, onFeito, onClose }) {
  const { height: altJanela } = useWindowDimensions();
  // O visor cabe na folha (82 % acima do rodapé) com o cabeçalho e os botões.
  const ALTURA = Math.max(260, Math.min(460, Math.round((altJanela - 86) * 0.82 - 250)));

  const [etapa, setEtapa] = useState('camara');       // camara | cantos | a-fazer | pronta
  const [largura, setLargura] = useState(0);
  const [semCamara, setSemCamara] = useState(null);
  const [aoVivo, setAoVivo] = useState(null);          // { w, h, cantos } do vídeo
  const [foto, setFoto] = useState(null);              // a fotografia tirada
  const [cantos, setCantos] = useState(null);
  const [pagina, setPagina] = useState(null);          // { cor, doc } — imagens
  const [modo, setModo] = useState('doc');
  const [rodar, setRodar] = useState(0);
  const [paginas, setPaginas] = useState([]);          // JPEGs já tirados
  const [erro, setErro] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [aArrastar, setAArrastar] = useState(null);    // o índice do canto

  const video = useRef(null);
  const fluxo = useRef(null);
  const historico = useRef([]);
  const tirada = useRef(false);
  const visor = useRef(null);
  const mostrador = useRef(null);
  const lupa = useRef(null);
  const inputCamara = useRef(null);
  const inputGaleria = useRef(null);

  const pararCamara = () => {
    if (fluxo.current) fluxo.current.getTracks().forEach((tr) => tr.stop());
    fluxo.current = null;
  };
  useEffect(() => pararCamara, []);

  // ── A câmara ao vivo ──────────────────────────────────────────────────────
  useEffect(() => {
    if (etapa !== 'camara') return undefined;
    let vivo = true;
    setAoVivo(null); historico.current = []; tirada.current = false;
    const md = typeof navigator !== 'undefined' && navigator.mediaDevices;
    if (!md || !md.getUserMedia) {
      setSemCamara('Este navegador não deixa a app usar a câmara ao vivo.');
      return undefined;
    }
    md.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' },
      width: { ideal: 3840 }, height: { ideal: 2160 } } })
      .then((s) => {
        if (!vivo) { s.getTracks().forEach((tr) => tr.stop()); return; }
        fluxo.current = s; setSemCamara(null);
        const v = video.current;
        if (v) { v.srcObject = s; v.play().catch(() => {}); }
      })
      .catch(() => { if (vivo) setSemCamara('A câmara ao vivo não abriu. Pode usar a câmara do telemóvel ou uma fotografia da galeria.'); });
    return () => { vivo = false; pararCamara(); };
  }, [etapa]);

  // Procurar a folha três vezes por segundo; parada, tira-se sozinha.
  useEffect(() => {
    if (etapa !== 'camara' || semCamara) return undefined;
    const id = setInterval(() => {
      const v = video.current;
      if (!v || !v.videoWidth || tirada.current) return;
      const q = detectarEm(v, v.videoWidth, v.videoHeight, DETECAO_AO_VIVO);
      setAoVivo({ w: v.videoWidth, h: v.videoHeight, cantos: q });
      historico.current = [...historico.current, q].slice(-4);
      if (cantosQuietos(historico.current, v.videoWidth, v.videoHeight)) tirar();
    }, 300);
    return () => clearInterval(id);
  }, [etapa, semCamara]);

  const comecarCantos = (cv) => {
    const q = detectarEm(cv, cv.width, cv.height, DETECAO_NA_FOTOGRAFIA);
    setFoto(cv); setCantos(q || cantosPorOmissao(cv.width, cv.height));
    setPagina(null); setRodar(0); setEtapa('cantos');
  };

  const tirar = () => {
    const v = video.current;
    if (!v || !v.videoWidth || tirada.current) return;
    tirada.current = true;
    const cv = novaImagem(v.videoWidth, v.videoHeight);
    cv.getContext('2d').drawImage(v, 0, 0);
    pararCamara();
    comecarCantos(cv);
  };

  // Uma fotografia da câmara do telemóvel ou da galeria segue para os mesmos cantos.
  const daFotografia = (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const url = URL.createObjectURL(f), img = new Image();
    img.onload = () => {
      const k = Math.min(1, LADO_DA_FOTOGRAFIA / Math.max(img.naturalWidth, img.naturalHeight));
      const cv = novaImagem(Math.round(img.naturalWidth * k), Math.round(img.naturalHeight * k));
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      pararCamara();
      comecarCantos(cv);
    };
    img.onerror = () => { URL.revokeObjectURL(url); setErro('Não foi possível abrir essa fotografia.'); };
    img.src = url;
  };

  // ── Endireitar ────────────────────────────────────────────────────────────
  const continuar = () => {
    setEtapa('a-fazer');
    setTimeout(() => {
      try {
        const { w, h } = tamanhoDeSaida(cantos, LADO_DA_PAGINA);
        const rgba = foto.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, foto.width, foto.height).data;
        const dir = endireitar(rgba, foto.width, foto.height, cantos, w, h, MARGEM);
        const cor = novaImagem(w, h);
        cor.getContext('2d').putImageData(new ImageData(dir, w, h), 0, 0);
        const doc = novaImagem(w, h);
        doc.getContext('2d').putImageData(new ImageData(modoDocumento(dir, w, h), w, h), 0, 0);
        setPagina({ cor, doc }); setEtapa('pronta');
      } catch (_) {
        setErro('Não foi possível endireitar a página. Tente outra vez.'); setEtapa('cantos');
      }
    }, 30);
  };

  const paginaFinal = () => rodada(modo === 'doc' ? pagina.doc : pagina.cor, rodar);

  // A página pronta desenha-se no mostrador, rodada como estiver.
  useEffect(() => {
    if (etapa !== 'pronta' || !pagina || !mostrador.current || !largura) return;
    const src = paginaFinal(), e = Math.min(largura / src.width, ALTURA / src.height);
    const m = mostrador.current, dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    m.width = Math.round(src.width * e * dpr); m.height = Math.round(src.height * e * dpr);
    m.style.width = `${Math.round(src.width * e)}px`; m.style.height = `${Math.round(src.height * e)}px`;
    m.getContext('2d').drawImage(src, 0, 0, m.width, m.height);
  });

  // E a fotografia, no passo dos cantos.
  const escala = foto && largura ? Math.min(largura / foto.width, ALTURA / foto.height) : 0;
  const caixa = foto && escala ? { w: foto.width * escala, h: foto.height * escala,
    x: (largura - foto.width * escala) / 2, y: (ALTURA - foto.height * escala) / 2 } : null;
  useEffect(() => {
    if (etapa !== 'cantos' || !caixa || !mostrador.current) return;
    const m = mostrador.current, dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    m.width = Math.round(caixa.w * dpr); m.height = Math.round(caixa.h * dpr);
    m.getContext('2d').drawImage(foto, 0, 0, m.width, m.height);
  }, [etapa, foto, largura]);

  // Arrastar um canto, com a lupa no canto oposto do visor.
  const arrastar = (k) => ({
    onPointerDown: (e) => { e.currentTarget.setPointerCapture(e.pointerId); setAArrastar(k); },
    onPointerMove: (e) => {
      if (aArrastar !== k || !visor.current || !caixa) return;
      const r = visor.current.getBoundingClientRect();
      const x = Math.max(0, Math.min(foto.width, (e.clientX - r.left - caixa.x) / escala));
      const y = Math.max(0, Math.min(foto.height, (e.clientY - r.top - caixa.y) / escala));
      setCantos((c) => c.map((p, i) => (i === k ? [x, y] : p)));
      if (lupa.current) {
        const l = lupa.current.getContext('2d'), raio = 24 / escala;
        l.imageSmoothingEnabled = false;
        l.clearRect(0, 0, 96, 96);
        l.drawImage(foto, x - raio, y - raio, raio * 2, raio * 2, 0, 0, 96, 96);
      }
    },
    onPointerUp: () => setAArrastar(null),
    onPointerCancel: () => setAArrastar(null),
  });

  // ── Juntar e acabar ───────────────────────────────────────────────────────
  const outraPagina = async () => {
    setOcupado(true); setErro(null);
    try {
      const j = await jpegDe(paginaFinal());
      setPaginas((p) => [...p, j]);
      setPagina(null); setFoto(null); setEtapa('camara');
    } catch (_) { setErro('Não foi possível guardar a página. Tente outra vez.'); }
    setOcupado(false);
  };

  const usar = async () => {
    setOcupado(true); setErro(null);
    try {
      const todas = [...paginas, await jpegDe(paginaFinal())];
      const pdf = pdfDeJPEGs(todas);
      if (pdf.length > MAX_BYTES) {
        setErro('O PDF passa dos 8 MB, e o servidor da casa não o aceita. Faça-o com menos páginas.');
        setOcupado(false); return;
      }
      const uri = await comoDataURI(pdf, 'application/pdf');
      pararCamara();
      onFeito([uri]);
    } catch (_) {
      setErro('Não foi possível fazer o PDF. Tente outra vez.');
    }
    setOcupado(false);
  };

  const fechar = () => { pararCamara(); onClose(); };

  // ── O desenho ─────────────────────────────────────────────────────────────
  const n = paginas.length + 1;
  const sub = etapa === 'camara' ? `Página ${n} · aponte para a folha`
    : etapa === 'cantos' ? 'Arraste cada canto para o canto da folha'
      : etapa === 'a-fazer' ? 'A endireitar a página…' : 'Direita, sem a mesa — pronta para o PDF';
  const titulo = etapa === 'cantos' ? 'Acerte os cantos' : etapa === 'pronta' ? `Página ${n}` : 'Digitalizar';

  const botaoDeTexto = (rotulo, fn, etiqueta) => (
    <Pressable onPress={fn} disabled={ocupado} accessibilityRole="button" accessibilityLabel={etiqueta || rotulo}
      style={({ pressed }) => ({ minWidth: 76, minHeight: 44, alignItems: 'center', justifyContent: 'center',
        paddingHorizontal: S.sm, opacity: pressed ? 0.6 : 1 })}>
      <Text style={{ fontFamily: FONT.ui, fontSize: 14, fontWeight: '600', color: t.actFg }}>{rotulo}</Text>
    </Pressable>
  );
  const botaoComum = (rotulo, fn, icone) => (
    <Pressable onPress={fn} disabled={ocupado} accessibilityRole="button" accessibilityLabel={rotulo}
      style={({ pressed }) => ({ flex: 1, minHeight: 44, borderRadius: raioDoToque(t), borderWidth: 1, borderColor: t.border,
        flexDirection: 'row', gap: S.sm, alignItems: 'center', justifyContent: 'center',
        backgroundColor: pressed ? t.subtle : 'transparent', opacity: ocupado ? 0.6 : 1 })}>
      {icone ? <Icon name={icone} size={18} color={t.text2} /> : null}
      <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.text2 }}>{rotulo}</Text>
    </Pressable>
  );

  const acao = etapa === 'camara' ? (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      {botaoDeTexto('Cancelar', fechar, 'Cancelar a digitalização')}
      {semCamara ? botaoDeTexto('Câmara', () => inputCamara.current && inputCamara.current.click(), 'Abrir a câmara do telemóvel') : (
        <Pressable onPress={tirar} accessibilityRole="button" accessibilityLabel="Tirar a fotografia"
          style={({ pressed }) => ({ width: 72, height: 72, borderRadius: R.pill, borderWidth: 4, borderColor: t.titulo,
            alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
          <View style={{ width: 54, height: 54, borderRadius: R.pill, backgroundColor: t.actBg, borderWidth: 1, borderColor: t.actBrd }} />
        </Pressable>
      )}
      {botaoDeTexto('Galeria', () => inputGaleria.current && inputGaleria.current.click(), 'Escolher uma fotografia da galeria')}
    </View>
  ) : etapa === 'cantos' ? (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
      {botaoDeTexto('Repetir', () => { setFoto(null); setEtapa('camara'); }, 'Tirar outra fotografia')}
      <View style={{ flex: 1 }}><Primary t={t} comum label="Continuar" onPress={continuar} /></View>
    </View>
  ) : etapa === 'pronta' ? (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
      {paginas.length + 1 < MAX_PAGINAS ? botaoComum('Outra página', outraPagina, 'plus') : null}
      <View style={{ flex: 1 }}>
        <Primary t={t} comum label={ocupado ? 'Um momento…' : n > 1 ? `Usar as ${n} páginas` : 'Usar esta página'}
          onPress={ocupado ? undefined : usar} />
      </View>
    </View>
  ) : null;

  // O visor é do `chrome`; o que se escreve nele é branco ou preto, conforme ele.
  const sobreVisor = corSobre(t.chrome);

  const quadro = (filhos) => (
    <View onLayout={(e) => setLargura(Math.round(e.nativeEvent.layout.width))}
      style={{ height: ALTURA, borderRadius: raioDoCartao(t), overflow: 'hidden', backgroundColor: etapa === 'pronta' ? t.subtle : t.chrome }}>
      {React.createElement('div', { ref: visor, style: { position: 'relative', width: '100%', height: '100%', touchAction: 'none' } }, filhos)}
    </View>
  );

  const dica = (texto, achou) => (
    <View pointerEvents="none" style={{ position: 'absolute', top: S.md, left: 0, right: 0, alignItems: 'center' }}>
      <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: achou ? '700' : '400', color: corSobre('#000000'),
        paddingHorizontal: S.md, paddingVertical: 6, borderRadius: R.pill, overflow: 'hidden',
        backgroundColor: 'rgba(0,0,0,0.6)' }}>{texto}</Text>
    </View>
  );

  const poligono = (pts) => pts.map(([x, y]) => `${x},${y}`).join(' ');

  return (
    <Sheet t={t} title={titulo} sub={sub} onClose={fechar} action={acao}>
      {/* As duas portas de uma fotografia: a câmara do telemóvel e a galeria. */}
      {React.createElement('input', { ref: inputCamara, type: 'file', accept: QUALQUER_IMAGEM, capture: 'environment',
        onChange: daFotografia, style: { display: 'none' } })}
      {React.createElement('input', { ref: inputGaleria, type: 'file', accept: QUALQUER_IMAGEM,
        onChange: daFotografia, style: { display: 'none' } })}

      {etapa === 'camara' ? quadro(semCamara ? (
        <View style={{ flex: 1, height: ALTURA, alignItems: 'center', justifyContent: 'center', padding: S.xl, gap: S.md }}>
          <Icon name="digitalizar" size={32} color={sobreVisor} />
          <Text style={{ fontFamily: FONT.ui, fontSize: 14, lineHeight: 20, color: sobreVisor, textAlign: 'center' }}>{semCamara}</Text>
        </View>
      ) : (
        <>
          {React.createElement('video', { ref: video, playsInline: true, muted: true, autoPlay: true,
            style: { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' } })}
          {aoVivo && aoVivo.cantos ? React.createElement('svg', {
            viewBox: `0 0 ${aoVivo.w} ${aoVivo.h}`, preserveAspectRatio: 'xMidYMid meet',
            style: { position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' } },
          React.createElement('polygon', { points: poligono(aoVivo.cantos), fill: t.actBg, fillOpacity: 0.35,
            stroke: t.titulo, strokeWidth: Math.max(aoVivo.w, aoVivo.h) / 130, strokeLinejoin: 'round' })) : null}
          {dica(aoVivo && aoVivo.cantos ? 'Folha encontrada — não mexa' : 'Procure a folha', !!(aoVivo && aoVivo.cantos))}
        </>
      )) : null}

      {etapa === 'cantos' && caixa ? quadro(
        <>
          {React.createElement('canvas', { ref: mostrador, style: { position: 'absolute', left: caixa.x, top: caixa.y, width: caixa.w, height: caixa.h } })}
          {React.createElement('svg', { width: largura, height: ALTURA, style: { position: 'absolute', left: 0, top: 0, pointerEvents: 'none' } },
            React.createElement('polygon', { points: poligono(cantos.map(([x, y]) => [caixa.x + x * escala, caixa.y + y * escala])),
              fill: t.actBg, fillOpacity: 0.3, stroke: t.titulo, strokeWidth: 3, strokeLinejoin: 'round' }))}
          {cantos.map(([x, y], k) => React.createElement('div', {
            key: k, role: 'slider', 'aria-label': ['Canto de cima, à esquerda', 'Canto de cima, à direita', 'Canto de baixo, à direita', 'Canto de baixo, à esquerda'][k],
            ...arrastar(k),
            style: { position: 'absolute', left: caixa.x + x * escala - 22, top: caixa.y + y * escala - 22, width: 44, height: 44,
              borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'grab', touchAction: 'none' },
          }, React.createElement('div', { style: { width: 18, height: 18, borderRadius: '50%', background: t.surface,
            border: `3px solid ${t.titulo}`, boxShadow: '0 1px 4px rgba(0,0,0,.5)' } })))}
          {React.createElement('canvas', { ref: lupa, width: 96, height: 96, style: {
            position: 'absolute', top: 12, width: 96, height: 96, borderRadius: '50%', border: `3px solid ${t.surface}`,
            boxShadow: '0 2px 10px rgba(0,0,0,.5)', pointerEvents: 'none',
            display: aArrastar === null ? 'none' : 'block',
            ...(aArrastar !== null && cantos[aArrastar][0] < foto.width / 2 ? { right: 12 } : { left: 12 }) } })}
        </>
      ) : etapa === 'cantos' ? quadro(null) : null}

      {etapa === 'a-fazer' ? quadro(
        <View style={{ flex: 1, height: ALTURA, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: FONT.ui, fontSize: 14, color: sobreVisor }}>A endireitar a página…</Text>
        </View>
      ) : null}

      {etapa === 'pronta' ? (
        <>
          <Segmented t={t} value={modo} onChange={setModo}
            options={[{ value: 'cor', label: 'Cor' }, { value: 'doc', label: 'Documento' }]} />
          {quadro(
            <View style={{ flex: 1, height: ALTURA, alignItems: 'center', justifyContent: 'center' }}>
              {React.createElement('canvas', { ref: mostrador, style: { display: 'block', boxShadow: '0 2px 10px rgba(0,0,0,.18)' } })}
            </View>
          )}
          <View style={{ flexDirection: 'row', gap: S.md }}>
            {botaoComum('Rodar', () => setRodar((r) => (r + 1) % 4), 'rodar')}
            {botaoComum('Acertar os cantos', () => setEtapa('cantos'))}
          </View>
          {paginas.length ? (
            <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>
              {paginas.length === 1 ? 'Já há 1 página tirada' : `Já há ${paginas.length} páginas tiradas`} — esta é a {n}.ª.
            </Text>
          ) : null}
        </>
      ) : null}

      {erro ? (
        <Text style={{ fontFamily: FONT.ui, fontSize: 12.5, lineHeight: 19, color: t.state.errTexto }}>{erro}</Text>
      ) : null}
    </Sheet>
  );
}
