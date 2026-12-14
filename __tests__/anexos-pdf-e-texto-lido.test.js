// Anexos com PDF e o texto lido (14/12/2026, `design/anexos-pdf-e-ocr.dc.html`).
//
// «Implementa em todos os sítios com upload de fotos/faturas/documentos»: a
// fatura e as fotografias de um equipamento, o documento de um contrato e um
// anexo de saúde. Três fontes (Fotografar, Galeria, PDF), o interruptor «Ler o
// texto do documento» desligado por omissão, e o texto lido pelo SERVIDOR da
// casa — o documento não sai de casa (provas do servidor em
// `db/pocketbase/provar-texto-lido.mjs`).
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const ler = (p) => fs.readFileSync(path.join(RAIZ, p), 'utf8');

const { ehPDF, marcarPDF, semMarca, ficheiroDeEnvio, nomeNoServidor, leituraDe, textosLidos } = require('../src/documentos');
const { indexar, pesquisar } = require('../src/pesquisa');

describe('os documentos: PDF ou imagem', () => {
  it('um PDF da web (blob: sem nome) leva a marca, e a marca sai antes de se usar', () => {
    const u = marcarPDF('blob:http://localhost/abc');
    expect(ehPDF(u)).toBe(true);
    expect(semMarca(u)).toBe('blob:http://localhost/abc');
    expect(marcarPDF('file:///cache/analises.pdf')).toBe('file:///cache/analises.pdf');
    expect(ehPDF('https://casa/api/files/x/y/fatura_k2.pdf?token=t')).toBe(true);
    expect(ehPDF('https://casa/api/files/x/y/foto_k2.jpg?token=t')).toBe(false);
    expect(ehPDF(null)).toBe(false);
  });

  it('o envio leva o nome e o tipo certos — um PDF não vai como «anexo.jpg»', () => {
    expect(ficheiroDeEnvio('blob:x#pdf', 'fatura')).toEqual({ uri: 'blob:x', nome: 'fatura.pdf', mime: 'application/pdf' });
    expect(ficheiroDeEnvio('file:///a.jpg', 'fatura')).toEqual({ uri: 'file:///a.jpg', nome: 'fatura.jpg', mime: 'image/jpeg' });
  });

  it('o nome do ficheiro sai do endereço do servidor; uma URI local não o tem', () => {
    expect(nomeNoServidor('https://casa.pt/api/files/abc/def/fatura_k2.pdf?token=xyz')).toBe('fatura_k2.pdf');
    expect(nomeNoServidor('blob:http://localhost/abc')).toBe(null);
  });
});

describe('o texto lido: os quatro estados', () => {
  const textos = { 'a.pdf': 'Ferritina 9', 'b.jpg': null, 'c.jpg': { erro: 'Não instalada.' } };
  it('lido, a ler, erro e não pedido', () => {
    expect(leituraDe(textos, 'a.pdf')).toEqual({ estado: 'lido', texto: 'Ferritina 9' });
    expect(leituraDe(textos, 'b.jpg')).toEqual({ estado: 'a-ler' });
    expect(leituraDe(textos, 'c.jpg')).toEqual({ estado: 'erro', erro: 'Não instalada.' });
    expect(leituraDe(textos, 'd.jpg')).toEqual({ estado: 'nao' });
    expect(leituraDe(undefined, 'a.pdf')).toEqual({ estado: 'nao' });
  });
  it('só o texto lido de verdade entra na pesquisa', () => {
    expect(textosLidos(textos)).toEqual(['Ferritina 9']);
  });
});

describe('a pesquisa da casa encontra o texto lido', () => {
  const itens = indexar({
    documentos: [{ title: 'Análises', kind: 'Exame', member: 'Léo',
      textos: { 'a.pdf': 'HEMOGRAMA\nFerritina ........ 9 ng/mL\nVitamina D 24' } }],
    equipamentos: [{ id: 'e1', name: 'Frigorífico', cat: 'Cozinha', textos: { 'f.pdf': 'Fatura n.º FT 2026/118\nNIF 501234567' } }],
  });
  it('um exame encontra-se por uma palavra que só está no documento', () => {
    const r = pesquisar(itens, 'ferritina');
    expect(r.total).toBe(1);
    const it0 = r.grupos[0].itens[0];
    expect(it0.titulo).toBe('Análises');
    expect(it0.sub).toContain('no documento: «Ferritina ........ 9 ng/mL»');
  });
  it('e a fatura de um equipamento pelo número', () => {
    expect(pesquisar(itens, '2026/118').grupos[0].itens[0].titulo).toBe('Frigorífico');
  });
  it('o título continua a ganhar ao texto lido', () => {
    const r = pesquisar(indexar({ equipamentos: [
      { id: '1', name: 'Vitamina', textos: {} },
      { id: '2', name: 'Outro', textos: { x: 'vitamina' } }] }), 'vitamina');
    expect(r.grupos[0].itens.map(i => i.titulo)).toEqual(['Vitamina', 'Outro']);
  });
});

describe('os quatro sítios usam a peça comum', () => {
  const comum = ler('src/AnexarDocumento.jsx');
  it('três fontes, e o PDF só onde é documento', () => {
    expect(comum).toMatch(/\['camara', 'camera', 'Fotografar'\]/);
    expect(comum).toMatch(/\['galeria', 'galeria', 'Galeria'\]/);
    expect(comum).toMatch(/aceitaPDF \? \[\['pdf', 'fileText', 'PDF'\]\]/);
    const equip = ler('src/sheets/FichaEquipamento.jsx');
    // A fatura aceita PDF; a chapa e as fotografias são fotografias.
    expect(equip).toMatch(/aceitaPDF=\{aEscolher\.campo === 'fatura'\}/);
  });
  it('o interruptor começa DESLIGADO — ler é uma escolha, documento a documento', () => {
    expect(comum).toMatch(/let ultimaEscolha = false;/);
    expect(ler('src/screens/Saude.jsx')).toMatch(/lerTexto: !!\(anexoForm\.foto && anexoForm\.lerTexto\)/);
  });
  it('a frase diz que o documento não sai de casa', () => {
    expect(comum).toContain('A leitura é feita no servidor da casa — o documento não sai de casa.');
  });
  it('cada sítio mostra o texto lido onde o documento se abre', () => {
    for (const f of ['src/screens/Saude.jsx', 'src/sheets/FichaEquipamento.jsx', 'src/sheets/FichaContrato.jsx']) {
      expect(ler(f)).toMatch(/<TextoLido /);
    }
  });
  it('⚠ um PDF nunca se desenha num <Image> — fica uma moldura vazia', () => {
    expect(ler('src/VerFotografia.jsx')).toMatch(/const pdf = ehPDF\(uri\)/);
    expect(comum).toMatch(/if \(ehPDF\(uri\)\) \{/);
  });
});

describe('⚠ o cliente pede; só o servidor escreve o texto', () => {
  const sync = ler('src/sync.js');
  it('o pedido vai como `ler_texto`, e nenhuma escrita manda `textos`', () => {
    expect(sync).toMatch(/lerTexto \? \{ ler_texto: 'novos' \} : \{\}/);
    expect(sync).toMatch(/\{ ler_texto: \[nomeDoFicheiro\] \}/);
    expect(sync).toMatch(/\{ apagar_texto: \[nomeDoFicheiro\] \}/);
    expect(sync).not.toMatch(/update\([^)]*\{\s*textos:/);
  });
  it('⚠ nos anexos de saúde, pedir e esquecer passam pelo travão', () => {
    const i = sync.indexOf('const colecaoComTexto');
    expect(sync.slice(i, i + 300)).toMatch(/return recusaSaude\(colecao\)/);
  });
  it('o servidor repõe o que o cliente mandar — e o hook está nas três coleções', () => {
    const hook = ler('db/pocketbase/pb_hooks/ler-texto.pb.js');
    expect(hook).toMatch(/onRecordCreateRequest[\s\S]*?'equipamentos', 'contratos', 'anexos'\);/);
    expect(hook).toMatch(/onRecordUpdateRequest[\s\S]*?'equipamentos', 'contratos', 'anexos'\);/);
    expect(hook).toMatch(/\$apis\.requireSuperuserAuth\(\)/);
    const comum = ler('db/pocketbase/pb_hooks/ler-texto-comum.js');
    expect(comum).toMatch(/r\.set\('textos', textos\);/);
  });
  it('os campos nascem nos três sítios', () => {
    const cria = ler('db/pocketbase/criar-colecoes.mjs');
    expect((cria.match(/json\('textos', \{ maxSize: 200000 \}\)/g) || []).length).toBe(3);
    expect((cria.match(/bool\('ler_pendente'\)/g) || []).length).toBe(3);
    const campos = ler('db/pocketbase/acrescentar-campos.mjs');
    for (const c of ['equipamentos', 'contratos', 'anexos']) {
      expect(campos).toContain(`['${c}', 'textos', { type: 'json', maxSize: 200000 }]`);
      expect(campos).toContain(`['${c}', 'ler_pendente', { type: 'bool' }]`);
    }
    expect(fs.existsSync(path.join(RAIZ, 'db/pocketbase/pb_migrations/1793300000_textos_lidos.js'))).toBe(true);
  });
});
