// O documento com o texto lido, em PDF — pelo molde da app (`paginaDaApp`).
//
// 14/12/2026: o dono da casa pediu o PDF com o texto do OCR («da para copiar
// apenas o pdf mesmo com o texto do ocr?») e a primeira versão (1.26.0) era o
// PDF que o Tesseract faz no servidor: a fotografia numa página nua, com o
// texto invisível por baixo. A seguir: «o pdf deve ficar com o mesmo design
// que a ficha medica». Mostrei a página no navegador e ele disse «avança».
//
// Passa a ser o molde dos outros documentos: a faixa do esquema de quem
// imprime, a marca de água, o carimbo — e duas secções, «Documento» com a
// imagem e «Texto lido» com o texto em letra normal. Texto A SÉRIO, e não uma
// camada escondida: o Ctrl+F encontra-o na mesma, e quem lê o papel vê o que
// a máquina leu ao lado do que lá está.
//
// Um PDF digitalizado não tem imagem que a app consiga pôr dentro do documento
// — o documento diz isso, e o «Descarregar o original» fica ao lado do botão.
// Puro, como os outros: a imagem chega já em `data:` (o `lerComoDataURI`).
import { paginaDaApp, escapar } from './documento';
import { dayLabel } from './format';

const limpo = (x) => String(x || '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 40);

// `relatorio-de-exame-com-texto-2026-12-14.pdf`
export const nomeDoFicheiroComTexto = (titulo, dia) =>
  `${limpo(titulo) || 'documento'}-com-texto-${String(dia || '').replace(/^d/, '')}.pdf`;

// Os parágrafos do texto lido: uma linha em branco separa-os, uma quebra
// simples fica quebra.
const paragrafos = (texto) => String(texto || '').trim().split(/\n\s*\n/)
  .map(p => p.trim()).filter(Boolean)
  .map(p => `<p class="lido">${escapar(p).replace(/\n/g, '<br>')}</p>`).join('');

const ESTILO = '.lido { font-size: 11pt; margin: 8px 4px 0; overflow-wrap: anywhere; }';

export const AVISO_SAUDE = 'Documento gerado pela aplicação Nossa Casa. Contém dados de saúde — guarde-o com o mesmo cuidado que teria com o papel.';
export const AVISO_CASA = 'Documento gerado pela aplicação Nossa Casa.';

// `titulo` vai na faixa; `sobre` é o que diz de onde o documento vem (a
// consulta, o equipamento), ao lado da casa e da data; `legenda` fica debaixo
// da imagem. `imagem` é um `data:` ou null; `ehPdf` diz que o original é um
// PDF, e então não há imagem a pôr.
export function documentoComTextoLido({
  titulo, sobre = '', legenda = '', imagem = null, ehPdf = false, texto, saude = false,
  casa, hoje, quemImprime = null, t = null,
}) {
  const exportado = `exportado a ${dayLabel(hoje).replace('Hoje · ', '')}`;
  const origem = [`Casa ${casa || ''}`, sobre, exportado].filter(Boolean).map(escapar).join(' · ');

  const documento = imagem
    ? `<figure class="anexo"><img src="${escapar(imagem)}" alt="${escapar(legenda || titulo)}">`
      + `${legenda ? `<figcaption>${escapar(legenda)}</figcaption>` : ''}</figure>`
    : `<p class="vazio">${ehPdf
      ? 'O original é um PDF e não vem dentro deste documento — descarregue-o à parte, na aplicação.'
      : 'A imagem do documento não pôde ser incluída e continua na aplicação.'}</p>`;

  const lido = String(texto || '').trim()
    ? paragrafos(texto)
    : '<p class="vazio">Não se encontrou texto neste documento.</p>';

  return paginaDaApp({
    titulo,
    origem,
    corpo: `<section><h2>Documento<span>${ehPdf ? 'PDF' : 'fotografia'}</span></h2>${documento}</section>`
      + `<section><h2>Texto lido<span>procura-se com Ctrl+F</span></h2>${lido}`
      + '<p class="aviso">O texto foi lido pelo servidor da casa. Pode ter erros, sobretudo em tabelas e letra à mão — o que conta é o documento original.</p></section>',
    aviso: saude ? AVISO_SAUDE : AVISO_CASA,
    quemImprime, hoje, t,
    estilo: ESTILO,
  });
}
