/**
 * O PDF com texto (14/12/2026, `design/pdf-com-texto.dc.html`).
 *
 * Lido um documento, «Descarregar o PDF com texto» monta-o no molde da ficha
 * médica (`src/exportar-texto-lido.js`) — a imagem e o texto lido em letra — e
 * abre a pré-visualização, a porta única por onde um PDF sai da app. Um
 * original em PDF tem também «Descarregar o original».
 *
 * O servidor fazia o seu PDF (o do Tesseract) e a app deixou de o ir buscar
 * quando o dono da casa pediu o desenho da ficha médica; a seguir deixou de o
 * fazer («sim, tira»). Provado em `db/pocketbase/provar-texto-lido.mjs`.
 */
const fs = require('fs');
const path = require('path');
const React = require('react');
const TestRenderer = require('react-test-renderer');
const { buildTheme } = require('../src/theme');
const { TextoLido } = require('../src/AnexarDocumento');

const ler = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
// O primeiro desenho de um ecrã inteiro passa dos 5 s quando a bateria corre
// em paralelo — o tempo é de espera, não de defeito.
jest.setTimeout(30000);
const t = buildTheme('violet', false);

const montar = async (props) => {
  let r = null;
  await TestRenderer.act(async () => {
    r = TestRenderer.create(React.createElement(TextoLido, { t, ...props }));
  });
  // A promessa do endereço resolve-se depois do primeiro desenho.
  await TestRenderer.act(async () => { await Promise.resolve(); });
  return r;
};
const rotulos = (r) => r.root.findAll(x => x.props && x.props.accessibilityRole === 'button'
  && typeof x.props.accessibilityLabel === 'string').map(x => x.props.accessibilityLabel);
const lido = { estado: 'lido', texto: 'Ferritina 9 ng/mL' };

describe('o botão de descarregar', () => {
  it('lido, com texto: «Descarregar o PDF com texto» — e o toque abre a pré-visualização', async () => {
    const onExportar = jest.fn(async () => {});
    const r = await montar({ leitura: lido, uri: 'https://casa/api/files/a/b/foto_k.jpg', onExportar });
    expect(rotulos(r)).toContain('Descarregar o PDF com texto');
    expect(rotulos(r)).not.toContain('Descarregar o original');
    const b = r.root.findAll(x => x.props && x.props.accessibilityLabel === 'Descarregar o PDF com texto'
      && typeof x.props.onPress === 'function')[0];
    await TestRenderer.act(async () => { b.props.onPress(); });
    expect(onExportar).toHaveBeenCalledTimes(1);
  });

  it('um original em PDF: os dois — o documento com o texto, e o original à parte', async () => {
    const r = await montar({ leitura: lido, uri: 'https://casa/api/files/a/b/fatura_k.pdf', onExportar: async () => {} });
    expect(rotulos(r)).toContain('Descarregar o PDF com texto');
    expect(rotulos(r)).toContain('Descarregar o original');
  });

  it('lido mas sem texto: não há PDF com texto para fazer', async () => {
    const r = await montar({ leitura: { estado: 'lido', texto: '' }, uri: 'https://casa/x.jpg', onExportar: async () => {} });
    expect(rotulos(r).filter(l => /^Descarregar/.test(l))).toEqual([]);
  });

  it('a ler: o botão está lá, desligado, e a frase diz que fica pronto com a leitura', async () => {
    const r = await montar({ leitura: { estado: 'a-ler' }, uri: 'blob:x', onExportar: async () => {} });
    const b = r.root.findAll(x => x.props && x.props.accessibilityLabel === 'Descarregar o PDF com texto'
      && x.props.accessibilityRole === 'button')[0];
    expect(b).toBeTruthy();
    expect(b.props.disabled).toBe(true);
    expect(JSON.stringify(r.toJSON())).toContain('o PDF com texto fica pronto com ele');
  });

  it('sem `onExportar` (quem não o liga), nada muda', async () => {
    const r = await montar({ leitura: lido, uri: 'https://casa/x.pdf' });
    expect(rotulos(r).filter(l => /^Descarregar/.test(l))).toEqual([]);
  });
});

// «o pdf deve ficar com o mesmo design que a ficha medica» (14/12/2026).
describe('o documento tem a cara da ficha médica', () => {
  const { documentoComTextoLido, nomeDoFicheiroComTexto, AVISO_SAUDE, AVISO_CASA } = require('../src/exportar-texto-lido');
  const { documentoDeSaude } = require('../src/exportar-saude');
  const base = { titulo: 'Análises · Léo', sobre: 'Análises da consulta de Pediatria', legenda: 'Análises (Exame)',
    imagem: 'data:image/jpeg;base64,AAAA', texto: 'Ferritina 9 ng/mL\n\nValidado <Dra.>', saude: true,
    casa: 'Bengui', hoje: 'd2026-12-14', quemImprime: 'Rita', t };

  it('o mesmo molde: a faixa, a marca de água e o carimbo — a mesma folha de estilos da ficha', () => {
    const html = documentoComTextoLido(base);
    const ficha = documentoDeSaude({ membro: 'Léo', casa: 'Bengui', consultas: [], docs: [], hoje: 'd2026-12-14', quemImprime: 'Rita', t });
    for (const peca of ['class="faixa"', 'class="marca"', 'class="carimbo"', 'Impresso por Rita']) {
      expect(html).toContain(peca);
      expect(ficha).toContain(peca);
    }
    const estilo = (h) => h.slice(h.indexOf('<style>'), h.indexOf('.anexo figcaption'));
    expect(estilo(html)).toBe(estilo(ficha));
    expect(html).toContain(`background: ${t.chrome}`);
  });

  it('a imagem vai dentro, e o texto vai em LETRA — escapado, em parágrafos', () => {
    const html = documentoComTextoLido(base);
    expect(html).toContain('<img src="data:image/jpeg;base64,AAAA"');
    expect(html).toContain('<p class="lido">Ferritina 9 ng/mL</p>');
    expect(html).toContain('Validado &lt;Dra.&gt;');
    expect(html).not.toContain('<Dra.>');
    expect(html).toContain('Casa Bengui · Análises da consulta de Pediatria · exportado a');
  });

  it('a saúde leva o aviso dos dados de saúde; a casa, o seu', () => {
    expect(documentoComTextoLido(base)).toContain(AVISO_SAUDE);
    const casa = documentoComTextoLido({ ...base, saude: false });
    expect(casa).toContain(AVISO_CASA);
    expect(casa).not.toContain('dados de saúde');
  });

  it('um original em PDF diz que ficou de fora, em vez de uma moldura vazia', () => {
    const html = documentoComTextoLido({ ...base, imagem: null, ehPdf: true });
    expect(html).not.toContain('<img');
    expect(html).toContain('O original é um PDF e não vem dentro deste documento');
  });

  it('o nome do ficheiro percebe-se numa pasta', () => {
    expect(nomeDoFicheiroComTexto('Relatório de Exame', 'd2026-12-14')).toBe('relatorio-de-exame-com-texto-2026-12-14.pdf');
    expect(nomeDoFicheiroComTexto('', 'd2026-12-14')).toBe('documento-com-texto-2026-12-14.pdf');
  });
});

describe('ligado nos três sítios, pela pré-visualização', () => {
  it('a saúde, o equipamento e o contrato montam o documento e abrem a pré-visualização', () => {
    for (const f of ['src/screens/Saude.jsx', 'src/sheets/FichaEquipamento.jsx', 'src/sheets/FichaContrato.jsx']) {
      const txt = ler(f);
      expect(txt).toMatch(/onExportar=\{async \(\) => \{/);
      expect(txt).toContain('documentoComTextoLido({');
      expect(txt).toMatch(/<PreVisualizarPDF\b/);
    }
    // Só a saúde leva o aviso dos dados de saúde.
    expect(ler('src/screens/Saude.jsx')).toMatch(/saude: true/);
    expect(ler('src/sheets/FichaEquipamento.jsx')).not.toMatch(/saude: true/);
    expect(ler('src/sheets/FichaContrato.jsx')).not.toMatch(/saude: true/);
  });

  it('a app já não vai buscar o PDF do servidor — o que sai é o da pré-visualização', () => {
    expect(ler('src/sync.js')).not.toContain('pdfs_com_texto');
    expect(ler('src/store.jsx')).not.toMatch(/\bpdfComTexto\b/);
    expect(ler('src/AnexarDocumento.jsx')).not.toMatch(/onPdfComTexto/);
  });

  it('os dois campos do servidor continuam nos três sítios — criar, acrescentar e a migração', () => {
    const criar = ler('db/pocketbase/criar-colecoes.mjs');
    expect(criar.match(/fich\('pdfs_com_texto'/g)).toHaveLength(3);
    expect(criar.match(/json\('pdfs_texto'/g)).toHaveLength(3);
    const acrescentar = ler('db/pocketbase/acrescentar-campos.mjs');
    for (const c of ['equipamentos', 'contratos', 'anexos']) {
      expect(acrescentar).toContain(`['${c}', 'pdfs_com_texto', { type: 'file'`);
      expect(acrescentar).toContain(`['${c}', 'pdfs_texto', { type: 'json'`);
    }
    expect(ler('db/pocketbase/pb_migrations/1793400000_pdfs_com_texto.js')).toContain("protected: true");
  });

  it('⚠ o servidor já não gera o PDF do Tesseract — só o texto («sim, tira», 14/12/2026)', () => {
    const h = ler('db/pocketbase/pb_hooks/ler-texto-comum.js').replace(/\/\/[^\n]*/g, '');
    expect(h).toMatch(/'-l', 'por', '--psm', '1', 'txt'/);
    expect(h).not.toMatch(/'txt', 'pdf'/);
    expect(h).not.toContain('pdfunite');
    expect(h).not.toContain("CAMPO_PDF + '+'");
    expect(h).not.toContain('fileFromPath');
  });

  it('⚠ a leitura deteta a orientação da página, e lê a 2000 px (15/12/2026)', () => {
    const h = ler('db/pocketbase/pb_hooks/ler-texto-comum.js').replace(/\/\/[^\n]*/g, '');
    expect(h).toMatch(/correr\('tesseract', \[caminho, saida, '-l', 'por', '--psm', '1', 'txt'\]\)/);
    expect(h).toMatch(/const LADO_PARA_LER = '2000x2000f';/);
    expect(fs.existsSync(path.join(__dirname, '..', 'db', 'pocketbase', 'relatorio-ao-contrario.jpg'))).toBe(true);
    expect(ler('db/pocketbase/provar-texto-lido.mjs')).toMatch(/uma folha fotografada AO CONTRÁRIO lê-se direita/);
  });

  it('⚠ o hook repõe o que o cliente mandar nos dois campos', () => {
    const h = ler('db/pocketbase/pb_hooks/ler-texto-comum.js');
    const marcar = h.slice(h.indexOf('function marcar('), h.indexOf('function correr('));
    expect(marcar).toContain('r.set(CAMPO_PDF,');
    expect(marcar).toContain("r.set('pdfs_texto', pdfs)");
  });
});
