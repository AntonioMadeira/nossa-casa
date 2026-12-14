/**
 * O PDF com texto (14/12/2026, `design/pdf-com-texto.dc.html`).
 *
 * Lido um documento de uma imagem — uma fotografia, ou um PDF digitalizado —,
 * o servidor da casa guarda também o documento com o texto escondido por baixo.
 * Onde o documento se abre aparece «Descarregar o PDF com texto»; um PDF que já
 * tinha texto mostra «Descarregar o original». As regras do servidor estão
 * provadas em `db/pocketbase/provar-texto-lido.mjs`, com o Tesseract a sério.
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
  it('com PDF com texto: «Descarregar o PDF com texto»', async () => {
    const r = await montar({ leitura: lido, uri: 'https://casa/api/files/a/b/foto_k.jpg', titulo: 'Relatório',
      onPdfComTexto: async () => 'https://casa/api/files/a/b/foto_k_com_texto_x.pdf' });
    expect(rotulos(r)).toContain('Descarregar o PDF com texto');
    expect(rotulos(r)).not.toContain('Descarregar o original');
  });

  it('um PDF que já tinha texto: «Descarregar o original»', async () => {
    const r = await montar({ leitura: lido, uri: 'https://casa/api/files/a/b/fatura_k.pdf', titulo: 'Fatura',
      onPdfComTexto: async () => null });
    expect(rotulos(r)).toContain('Descarregar o original');
    expect(rotulos(r)).not.toContain('Descarregar o PDF com texto');
  });

  it('uma fotografia lida antes disto (sem PDF): nenhum dos dois', async () => {
    const r = await montar({ leitura: lido, uri: 'https://casa/api/files/a/b/foto_k.jpg',
      onPdfComTexto: async () => null });
    expect(rotulos(r).filter(l => /^Descarregar/.test(l))).toEqual([]);
  });

  it('a ler: o botão está lá, desligado, e a frase diz que fica pronto com a leitura', async () => {
    const r = await montar({ leitura: { estado: 'a-ler' }, uri: 'blob:x', onPdfComTexto: async () => null });
    const b = r.root.findAll(x => x.props && x.props.accessibilityLabel === 'Descarregar o PDF com texto'
      && x.props.accessibilityRole === 'button')[0];
    expect(b).toBeTruthy();
    expect(b.props.disabled).toBe(true);
    expect(JSON.stringify(r.toJSON())).toContain('o PDF com texto fica pronto com ele');
  });

  it('sem `onPdfComTexto` (quem não o liga), nada muda', async () => {
    const r = await montar({ leitura: lido, uri: 'https://casa/x.pdf' });
    expect(rotulos(r).filter(l => /^Descarregar/.test(l))).toEqual([]);
  });
});

describe('ligado nos três sítios, e só o servidor escreve', () => {
  it('a saúde, a fatura e o contrato passam o pedido do PDF', () => {
    expect(ler('src/screens/Saude.jsx')).toMatch(/onPdfComTexto=\{\(\) => st\.pdfComTexto\(alvo\)\}/);
    expect(ler('src/sheets/FichaEquipamento.jsx')).toMatch(/onPdfComTexto=\{\(\) => pdfComTexto\(/);
    expect(ler('src/sheets/FichaContrato.jsx')).toMatch(/onPdfComTexto=\{\(\) => pdfComTexto\(alvo\)\}/);
  });

  it('os dois campos nascem nos três sítios — criar, acrescentar e a migração', () => {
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

  it('⚠ o hook repõe o que o cliente mandar nos dois campos', () => {
    const h = ler('db/pocketbase/pb_hooks/ler-texto-comum.js');
    const marcar = h.slice(h.indexOf('function marcar('), h.indexOf('function correr('));
    expect(marcar).toContain('r.set(CAMPO_PDF,');
    expect(marcar).toContain("r.set('pdfs_texto', pdfs)");
  });

  it('ir buscar o endereço é uma LEITURA: não passa pelo travão da saúde', () => {
    const sync = ler('src/sync.js');
    const f = sync.slice(sync.indexOf('export async function pdfComTextoDe'));
    const corpo = f.slice(0, f.indexOf('\n}\n'));
    expect(corpo).not.toContain('recusaSaude');
  });
});
