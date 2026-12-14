// Os documentos que se anexam — fotografias e PDF — e o texto lido deles
// (14/12/2026, opção de `design/anexos-pdf-e-ocr.dc.html`).
//
// Puro de propósito: sem React e sem plataforma, para se provar em Node.
//
// ── PDF ou imagem ────────────────────────────────────────────────────────────
// No telemóvel, um PDF escolhido traz a extensão no caminho. Na web vem como
// `blob:` ou `data:`, sem nome nenhum — e a app tem de saber que é um PDF para
// não o desenhar num `<Image>` (fica uma moldura vazia) e para o enviar com o
// nome e o tipo certos. A marca `#pdf` no fim da URI diz-lho; tira-se antes de
// a usar (`semMarca`).
export const MARCA_PDF = '#pdf';

export const ehPDF = (uri) => !!uri && (
  /#pdf$/i.test(String(uri))
  || /\.pdf(\?|#|$)/i.test(String(uri))
  || /^data:application\/pdf/i.test(String(uri)));

export const semMarca = (uri) => String(uri || '').replace(/#pdf$/i, '');

export const marcarPDF = (uri) => (!uri || /\.pdf(\?|$)/i.test(uri) || /#pdf$/i.test(uri) ? uri : `${uri}${MARCA_PDF}`);

// O que se manda ao servidor: a URI sem marca, um nome e o tipo.
export const ficheiroDeEnvio = (uri, base = 'documento') => (ehPDF(uri)
  ? { uri: semMarca(uri), nome: `${base}.pdf`, mime: 'application/pdf' }
  : { uri, nome: `${base}.jpg`, mime: 'image/jpeg' });

// O nome do ficheiro no servidor, tirado do endereço assinado
// (`…/api/files/<coleção>/<id>/<nome>?token=…`). Uma URI local não o tem.
export const nomeNoServidor = (url) => {
  if (!url || !/^https?:\/\//i.test(String(url))) return null;
  // O caminho sem a pergunta (`?token=…`) nem o fragmento — um endereço, não um nome da casa.
  const caminho = String(url).replace(/[?#].*$/, '');
  const nome = caminho.slice(caminho.lastIndexOf('/') + 1);
  try { return nome ? decodeURIComponent(nome) : null; } catch (_) { return nome || null; }
};

// ── O texto lido ─────────────────────────────────────────────────────────────
// O mapa `textos` de uma linha é escrito SÓ pelo servidor
// (`pb_hooks/ler-texto-comum.js`):
//   (sem chave)  não se pediu      → { estado: 'nao' }
//   null         por ler           → { estado: 'a-ler' }
//   "texto"      lido              → { estado: 'lido', texto }
//   { erro }     não se conseguiu  → { estado: 'erro', erro }
export function leituraDe(textos, nome) {
  if (!nome || !textos || typeof textos !== 'object'
    || !Object.prototype.hasOwnProperty.call(textos, nome)) return { estado: 'nao' };
  const v = textos[nome];
  if (v === null) return { estado: 'a-ler' };
  if (typeof v === 'string') return { estado: 'lido', texto: v };
  if (v && typeof v === 'object' && typeof v.erro === 'string') return { estado: 'erro', erro: v.erro };
  return { estado: 'nao' };
}

// O texto já lido de uma linha, todo junto — é o que a pesquisa procura.
export const textosLidos = (textos) => (!textos || typeof textos !== 'object' ? []
  : Object.values(textos).filter(v => typeof v === 'string' && v.trim()));

// O limite do servidor (`maxSize` dos campos de ficheiro): 8 MB.
export const MAX_BYTES = 8 * 1024 * 1024;
