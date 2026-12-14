// O texto lido dos documentos (14/12/2026) — `pb_hooks/ler-texto.pb.js`.
//
// Ler o texto de um documento é OPCIONAL, documento a documento, e é o servidor
// da casa que o lê. O texto fica num campo da linha (`textos`), e por isso tem
// as regras dela: quem não lê o anexo não lê o texto (INVARIANTE #3). Cada prova
// tenta o que não pode acontecer e falha se PASSAR.
//
// ⚠ O cliente NUNCA escreve `textos` nem `ler_pendente`. O PocketBase aceitava
// os dois — são campos como os outros —, e uma app adulterada punha lá o texto
// que quisesse, ou deixava a tarefa de minuto a minuto a ler para sempre.
//
// ⚠ O PDF desta prova tem texto, e lê-se com o `pdftotext`. A fotografia passa
// pelo Tesseract; numa máquina sem ele, o texto fica com a frase do que falta —
// e a prova aceita as duas coisas, mas nunca o «por ler» para sempre.
import PocketBase from 'pocketbase';
import { readFileSync } from 'node:fs';
import { URL, comecar, criarCasa, criarMembro, prova, igual, recusado, resumo } from './provas.mjs';

const { pb: admin } = await comecar();
const casa = await criarCasa(admin, 'texto-A');
const outra = await criarCasa(admin, 'texto-B');
const senha = (n) => ({ password: `palavra-de-provas-${n}`, passwordConfirm: `palavra-de-provas-${n}`, verified: true });

const rita = await criarMembro(admin, casa, 'Rita', 'admin', { email: 'rita.texto@exemplo.pt', ...senha(1) });
const tomas = await criarMembro(admin, casa, 'Tomás', 'adulto', { email: 'tomas.texto@exemplo.pt', ...senha(2) });
await criarMembro(admin, casa, 'Léo', 'crianca', { password: '246824', passwordConfirm: '246824', verified: true });
await criarMembro(admin, outra, 'Sofia', 'admin', { email: 'sofia.texto@exemplo.pt', ...senha(4) });

const entrar = async (id, palavra) => {
  const c = new PocketBase(URL);
  c.autoCancellation(false);
  await c.collection('membros').authWithPassword(id, palavra);
  return c;
};
const comoRita = await entrar('rita.texto@exemplo.pt', 'palavra-de-provas-1');
const comoTomas = await entrar('tomas.texto@exemplo.pt', 'palavra-de-provas-2');
const comoLeo = await entrar(`${casa.id}_léo`, '246824');
const comoSofia = await entrar('sofia.texto@exemplo.pt', 'palavra-de-provas-4');

// Um PDF mínimo, com texto a sério — as posições do `xref` contam-se aqui.
function pdfCom(linhas) {
  const corpo = linhas.map((l, i) => `BT /F1 12 Tf 72 ${720 - i * 18} Td (${l}) Tj ET`).join('\n');
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${corpo.length} >>\nstream\n${corpo}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let s = '%PDF-1.4\n';
  const pos = [];
  objetos.forEach((o, i) => { pos.push(s.length); s += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = s.length;
  s += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  pos.forEach((p) => { s += `${String(p).padStart(10, '0')} 00000 n \n`; });
  s += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(s, 'latin1');
}
const PDF = pdfCom(['HEMOGRAMA', 'Ferritina 9 ng/mL', 'Ferro serico 38 ug/dL']);
const PNG_1x1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==',
  'base64');

const formulario = (campos, ficheiros = {}) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(campos)) fd.append(k, typeof v === 'string' ? v : JSON.stringify(v));
  for (const [k, [buf, nome, tipo]] of Object.entries(ficheiros)) fd.append(k, new Blob([buf], { type: tipo }), nome);
  return fd;
};
const lerAgora = () => admin.send('/api/casa/textos/ler-agora', { method: 'POST' });
const textosDe = async (cliente, col, id) => (await cliente.collection(col).getOne(id)).textos || {};

console.log('\n── pedir a leitura com o ficheiro ──');

let contrato = null;
await prova('a Rita anexa o PDF do contrato com «ler o texto» — fica «por ler»', async () => {
  const c = await comoRita.collection('contratos').create({ casa: casa.id, nome: 'Seguro da casa' });
  contrato = await comoRita.collection('contratos').update(c.id,
    formulario({ ler_texto: 'novos' }, { ficheiro: [PDF, 'apolice.pdf', 'application/pdf'] }));
  igual(contrato.ler_pendente, true);
  igual(contrato.textos[contrato.ficheiro], null);
});

await prova('a leitura enche o texto do PDF, e o «por ler» cai', async () => {
  await lerAgora();
  const r = await comoRita.collection('contratos').getOne(contrato.id);
  igual(r.ler_pendente, false);
  const t = r.textos[r.ficheiro];
  if (typeof t !== 'string' || !/Ferritina 9 ng\/mL/.test(t)) throw new Error(`texto lido: ${JSON.stringify(t)}`);
});

await prova('sem «ler o texto», o documento sobe e nada fica por ler', async () => {
  const c = await comoRita.collection('contratos').create(formulario({ casa: casa.id, nome: 'Internet' },
    { ficheiro: [PDF, 'internet.pdf', 'application/pdf'] }));
  igual(c.ler_pendente, false);
  igual(Object.keys(c.textos || {}).length, 0);
});

console.log('\n── o cliente não escreve o texto ──');

await prova('⚠ um «textos» mandado pelo cliente ao criar é ignorado', async () => {
  const c = await comoRita.collection('contratos').create({ casa: casa.id, nome: 'Luz',
    textos: { 'falso.pdf': 'texto inventado' }, ler_pendente: true });
  igual(Object.keys(c.textos || {}).length, 0);
  igual(c.ler_pendente, false);
});

await prova('⚠ um «textos» mandado pelo cliente ao alterar é ignorado — o lido fica', async () => {
  const r = await comoRita.collection('contratos').update(contrato.id,
    { textos: { [contrato.ficheiro]: 'texto inventado' }, ler_pendente: true });
  if (!/Ferritina/.test(r.textos[contrato.ficheiro])) throw new Error('o texto lido foi trocado');
  igual(r.ler_pendente, false);
});

console.log('\n── ler depois, esquecer, trocar ──');

await prova('«apagar o texto lido» esquece-o, e o documento fica', async () => {
  const r = await comoRita.collection('contratos').update(contrato.id, { apagar_texto: [contrato.ficheiro] });
  igual(r.textos[contrato.ficheiro], undefined);
  igual(r.ficheiro, contrato.ficheiro);
});

await prova('«ler o texto agora» num documento que já lá está', async () => {
  const r = await comoRita.collection('contratos').update(contrato.id, { ler_texto: [contrato.ficheiro] });
  igual(r.textos[contrato.ficheiro], null);
  await lerAgora();
  if (!/Ferritina/.test((await textosDe(comoRita, 'contratos', contrato.id))[contrato.ficheiro])) throw new Error('não leu');
});

await prova('⚠ trocar o documento leva o texto do antigo — não fica um texto de outro ficheiro', async () => {
  const r = await comoRita.collection('contratos').update(contrato.id,
    formulario({}, { ficheiro: [PDF, 'apolice-nova.pdf', 'application/pdf'] }));
  igual(r.textos[contrato.ficheiro], undefined);
  igual(Object.keys(r.textos || {}).length, 0);
});

await prova('⚠ pedir a leitura de um ficheiro que a linha não tem não faz nada', async () => {
  const r = await comoRita.collection('contratos').update(contrato.id, { ler_texto: ['../../../segredo.pdf'] });
  igual(Object.keys(r.textos || {}).length, 0);
  igual(r.ler_pendente, false);
});

console.log('\n── os equipamentos: a fatura e as fotografias ──');

let equip = null;
await prova('a fatura em PDF e uma fotografia a mais, ambas a ler', async () => {
  const e = await comoRita.collection('equipamentos').create({ casa: casa.id, nome: 'Frigorífico' });
  await comoRita.collection('equipamentos').update(e.id,
    formulario({ ler_texto: 'novos' }, { fatura: [PDF, 'fatura.pdf', 'application/pdf'] }));
  equip = await comoRita.collection('equipamentos').update(e.id,
    formulario({ ler_texto: 'novos' }, { 'fotos+': [PNG_1x1, 'chapa.png', 'image/png'] }));
  igual(equip.textos[equip.fatura] === null || typeof equip.textos[equip.fatura] === 'string', true);
  igual(equip.textos[equip.fotos[0]], null);
});

await prova('a leitura resolve as duas — nenhuma fica «por ler» para sempre', async () => {
  await lerAgora();
  const r = await comoRita.collection('equipamentos').getOne(equip.id);
  igual(r.ler_pendente, false);
  if (!/Ferritina/.test(r.textos[r.fatura])) throw new Error(`fatura: ${JSON.stringify(r.textos[r.fatura])}`);
  const f = r.textos[r.fotos[0]];
  if (!(typeof f === 'string' || (f && typeof f.erro === 'string'))) throw new Error(`fotografia: ${JSON.stringify(f)}`);
});

// ⚠ A fotografia de um telemóvel guarda os píxeis deitados e diz no EXIF como
// se roda (orientação 6). O navegador obedece e mostra-a direita; o Tesseract lia
// os píxeis como estão, e um relatório real saiu como «UIBILIJU9P! 9S OEN»
// (14/12/2026). Esta imagem é isso: texto rodado 90° com a etiqueta 6.
const DEITADA = readFileSync(new globalThis.URL('./relatorio-deitado.jpg', import.meta.url));
await prova('⚠ uma fotografia deitada pelo EXIF lê-se DIREITA', async () => {
  await comoRita.collection('equipamentos').update(equip.id,
    formulario({ ler_texto: 'novos' }, { 'fotos+': [DEITADA, 'relatorio.jpg', 'image/jpeg'] }));
  await lerAgora();
  const r = await comoRita.collection('equipamentos').getOne(equip.id);
  const t = r.textos[r.fotos[r.fotos.length - 1]];
  // Sem Tesseract na máquina das provas, a frase do que falta; com ele, o texto.
  if (t && t.erro && /não está instalada/.test(t.erro)) return;
  if (typeof t !== 'string' || !/Ferritina/.test(t)) throw new Error(`lido: ${JSON.stringify(t)}`);
});

// ── O PDF com texto (14/12/2026) ─────────────────────────────────────────────
// Lida uma imagem, o servidor guarda também o documento com o texto escondido
// por baixo (`pdfs_com_texto`, e `pdfs_texto` diz de qual é). Sem Tesseract
// na máquina das provas não há PDF nenhum, e as provas dizem só isso.
const descarregar = async (cliente, linha, nome) => {
  const token = await cliente.files.getToken();
  const r = await fetch(cliente.files.getURL(linha, nome, { token }));
  return { estado: r.status, corpo: Buffer.from(await r.arrayBuffer()) };
};
let comTesseract = false;
let pdfDaFoto = null;
await prova('a fotografia lida ganha o PDF com texto; a fatura que já tinha texto não', async () => {
  const r = await comoRita.collection('equipamentos').getOne(equip.id);
  const nome = r.fotos[r.fotos.length - 1];
  igual((r.pdfs_texto || {})[r.fatura], undefined);
  if (r.textos[nome] && r.textos[nome].erro) { igual(Object.keys(r.pdfs_texto || {}).length, 0); return; }
  comTesseract = true;
  pdfDaFoto = r.pdfs_texto[nome];
  if (!pdfDaFoto || !r.pdfs_com_texto.includes(pdfDaFoto)) throw new Error(`sem PDF: ${JSON.stringify(r.pdfs_texto)}`);
  const { estado, corpo } = await descarregar(comoRita, r, pdfDaFoto);
  igual(estado, 200);
  igual(corpo.slice(0, 4).toString(), '%PDF');
});

// Um PDF digitalizado (duas páginas, só imagens): cada página passa pelo
// Tesseract e os PDFs juntam-se num só, com o `pdfunite`.
const DIGITALIZADO = readFileSync(new globalThis.URL('./analises-digitalizadas.pdf', import.meta.url));
await prova('um PDF digitalizado lê-se página a página e ganha o PDF com texto', async () => {
  const c = await comoRita.collection('contratos').create(formulario({ casa: casa.id, nome: 'Análises', ler_texto: 'novos' },
    { ficheiro: [DIGITALIZADO, 'analises.pdf', 'application/pdf'] }));
  await lerAgora();
  const r = await comoRita.collection('contratos').getOne(c.id);
  const t = r.textos[r.ficheiro];
  if (!comTesseract) return;
  if (typeof t !== 'string' || (t.match(/Hemoglobina/g) || []).length !== 2) throw new Error(`lido: ${JSON.stringify(t)}`);
  const pdf = r.pdfs_texto[r.ficheiro];
  if (!pdf) throw new Error('sem PDF com texto');
  igual((await descarregar(comoRita, r, pdf)).corpo.slice(0, 4).toString(), '%PDF');
});

await prova('⚠ o cliente não sobe PDFs «com texto» nem escreve o mapa deles', async () => {
  const antes = await comoRita.collection('equipamentos').getOne(equip.id);
  const r = await comoRita.collection('equipamentos').update(equip.id,
    formulario({ pdfs_texto: { 'inventado.jpg': 'falso.pdf' } }, { 'pdfs_com_texto+': [PDF, 'falso.pdf', 'application/pdf'] }));
  igual(JSON.stringify(r.pdfs_com_texto), JSON.stringify(antes.pdfs_com_texto));
  igual(JSON.stringify(r.pdfs_texto), JSON.stringify(antes.pdfs_texto));
  const c = await comoRita.collection('contratos').create(formulario({ casa: casa.id, nome: 'Gás', pdfs_texto: { a: 'b' } },
    { pdfs_com_texto: [PDF, 'falso.pdf', 'application/pdf'] }));
  igual((c.pdfs_com_texto || []).length, 0);
  igual(Object.keys(c.pdfs_texto || {}).length, 0);
});

await prova('«apagar o texto lido» leva o PDF com texto', async () => {
  if (!comTesseract) return;
  const antes = await comoRita.collection('equipamentos').getOne(equip.id);
  const nome = antes.fotos[antes.fotos.length - 1];
  const r = await comoRita.collection('equipamentos').update(equip.id, { apagar_texto: [nome] });
  igual(r.pdfs_texto[nome], undefined);
  igual(r.pdfs_com_texto.includes(pdfDaFoto), false);
});

await prova('⚠ o Léo (criança) não pede leituras num equipamento', async () => {
  await recusado(() => comoLeo.collection('equipamentos').update(equip.id, { ler_texto: [equip.fatura] }));
});

await prova('⚠ a Sofia, de outra casa, não lê o texto nem pede leituras', async () => {
  await recusado(() => comoSofia.collection('equipamentos').getOne(equip.id));
  await recusado(() => comoSofia.collection('equipamentos').update(equip.id, { ler_texto: 'novos' }));
});

console.log('\n── a saúde: o texto tem a regra do anexo ──');

const epRita = await admin.collection('episodios_saude').create({
  casa: casa.id, membro: rita.id, especialidade: 'Medicina geral', dia: '2026-12-02', medico: 'Dra. Marques' });
let anexo = null;
await prova('a Rita anexa as análises dela em PDF, com «ler o texto»', async () => {
  anexo = await comoRita.collection('anexos').create(formulario(
    { casa: casa.id, episodio: epRita.id, titulo: 'Análises', tipo: 'exame', ler_texto: 'novos' },
    { ficheiro: [PDF, 'analises.pdf', 'application/pdf'] }));
  igual(anexo.textos[anexo.ficheiro], null);
  await lerAgora();
  if (!/Ferritina/.test((await textosDe(comoRita, 'anexos', anexo.id))[anexo.ficheiro])) throw new Error('não leu');
});

await prova('⚠ o Tomás, adulto da mesma casa, NÃO recebe o anexo da Rita — nem o texto dele', async () => {
  const lista = await comoTomas.collection('anexos').getFullList({ filter: `id = "${anexo.id}"` });
  igual(lista.length, 0);
  await recusado(() => comoTomas.collection('anexos').getOne(anexo.id));
});

await prova('⚠ e não pede leituras nele', async () => {
  await recusado(() => comoTomas.collection('anexos').update(anexo.id, { ler_texto: [anexo.ficheiro] }));
});

await prova('⚠ o PDF com texto de um exame da Rita não se descarrega como Tomás', async () => {
  const a = await comoRita.collection('anexos').create(formulario(
    { casa: casa.id, episodio: epRita.id, titulo: 'Relatório', tipo: 'relatorio', ler_texto: 'novos' },
    { ficheiro: [DEITADA, 'relatorio.jpg', 'image/jpeg'] }));
  await lerAgora();
  const r = await comoRita.collection('anexos').getOne(a.id);
  if (!comTesseract) return;
  const pdf = r.pdfs_texto[r.ficheiro];
  if (!pdf) throw new Error('o exame não ganhou PDF com texto');
  igual((await descarregar(comoRita, r, pdf)).estado, 200);
  const dele = await descarregar(comoTomas, r, pdf);
  if (dele.estado === 200) throw new Error('o Tomás descarregou o PDF do exame da Rita');
});

// ── Alterar e apagar um anexo (14/12/2026) ──────────────────────────────────
// «Os anexos, como as notas, podem ser alterados e apagados.» A app chama
// `alterarAnexoDeSaude` e `apagarAnexoDeSaude`; quem decide é a regra.
console.log('\n── alterar e apagar um anexo ──');

await prova('a Rita muda o nome e o tipo do anexo — o texto lido fica', async () => {
  const r = await comoRita.collection('anexos').update(anexo.id, { titulo: 'Análises de dezembro', tipo: 'relatorio' });
  igual(r.titulo, 'Análises de dezembro');
  igual(r.tipo, 'relatorio');
  if (!/Ferritina/.test(r.textos[r.ficheiro])) throw new Error('o texto lido perdeu-se ao mudar o nome');
});

await prova('⚠ trocar o documento do anexo leva o texto do antigo', async () => {
  const r = await comoRita.collection('anexos').update(anexo.id,
    formulario({}, { ficheiro: [PDF, 'analises-novas.pdf', 'application/pdf'] }));
  igual(Object.keys(r.textos || {}).length, 0);
  anexo = r;
});

await prova('tirar o documento deixa o anexo com o nome, sem ficheiro', async () => {
  const r = await comoRita.collection('anexos').update(anexo.id, { ficheiro: null });
  igual(r.ficheiro, '');
  igual(r.titulo, 'Análises de dezembro');
});

await prova('⚠ o Tomás não altera nem apaga o anexo da Rita', async () => {
  await recusado(() => comoTomas.collection('anexos').update(anexo.id, { titulo: 'mexido' }));
  await recusado(() => comoTomas.collection('anexos').delete(anexo.id));
});

await prova('⚠ a Sofia, de outra casa, também não', async () => {
  await recusado(() => comoSofia.collection('anexos').update(anexo.id, { titulo: 'mexido' }));
  await recusado(() => comoSofia.collection('anexos').delete(anexo.id));
});

await prova('a Rita apaga o anexo, e ele deixa de existir', async () => {
  await comoRita.collection('anexos').delete(anexo.id);
  await recusado(() => admin.collection('anexos').getOne(anexo.id));
});

await prova('⚠ a rota de «ler já» é só do administrador do servidor', async () => {
  await recusado(() => comoRita.send('/api/casa/textos/ler-agora', { method: 'POST' }));
});

resumo();
