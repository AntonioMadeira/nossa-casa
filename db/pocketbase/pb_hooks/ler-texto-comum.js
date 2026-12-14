// O texto lido dos documentos (14/12/2026) — o que os handlers do
// `ler-texto.pb.js` partilham. Vive num módulo à parte porque cada handler do
// JSVM corre num contexto ISOLADO e não vê as funções do ficheiro onde está.
//
// O mapa `textos` de uma linha é `{ <nome do ficheiro>: valor }`:
//   null          por ler — a tarefa de minuto a minuto lê-o
//   "texto"       lido (pode ser "" quando o documento não tem texto)
//   { erro }      não se conseguiu ler, e a frase diz porquê
//   (sem chave)   ninguém pediu a leitura
//
// ⚠ O caminho é construído a partir do nome que o PRÓPRIO servidor deu ao
// ficheiro, e o programa corre sem shell — nada do que o cliente escreve chega
// à linha de comandos.

const CAMPOS_DE_FICHEIRO = {
  equipamentos: ['fatura', 'foto', 'fotos'],
  contratos: ['ficheiro'],
  anexos: ['ficheiro'],
};
const COLECOES = Object.keys(CAMPOS_DE_FICHEIRO);
const MAX_TEXTO = 20000;
const NAO_INSTALADA = 'A leitura de texto ainda não está instalada no servidor da casa.';

function objeto(v) {
  if (v === null || v === undefined) return {};
  let s = v;
  if (typeof v !== 'string') {
    try { s = toString(v); } catch (_) { return {}; }
  }
  try {
    const o = JSON.parse(s || '{}');
    return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  } catch (_) { return {}; }
}

function lista(v) {
  if (v === null || v === undefined) return [];
  if (Array.isArray(v)) return v.map(String);
  const s = String(v).trim();
  if (s.charAt(0) !== '[') return [];
  try {
    const a = JSON.parse(s);
    return Array.isArray(a) ? a.map(String) : [];
  } catch (_) { return []; }
}

function nomesDe(record, campo) {
  const out = [];
  const v = record.getStringSlice(campo) || [];
  for (let i = 0; i < v.length; i++) if (v[i]) out.push(String(v[i]));
  return out;
}

// Antes de gravar, num pedido de criar ou alterar: repõe o que o cliente tiver
// mandado em `textos`/`ler_pendente`, e marca como «por ler» o que ele pediu.
//   ler_texto: "novos"            os ficheiros que este pedido traz
//   ler_texto: ["nome", …]        ficheiros que a linha já tem
//   apagar_texto: ["nome", …]     esquecer o texto lido
function marcar(e, criar) {
  const r = e.record;
  const col = r.collection().name;
  const campos = CAMPOS_DE_FICHEIRO[col];
  if (!campos) return;
  const corpo = (e.requestInfo().body) || {};
  const pedeNovos = corpo.ler_texto === 'novos' || corpo.ler_texto === true || corpo.ler_texto === 'true';
  const pedeLer = lista(corpo.ler_texto);
  const pedeApagar = lista(corpo.apagar_texto);

  const novos = [];
  for (let i = 0; i < campos.length; i++) {
    const f = r.getUnsavedFiles(campos[i]) || [];
    for (let j = 0; j < f.length; j++) if (f[j] && f[j].name) novos.push(String(f[j].name));
  }
  const atuais = {};
  for (let i = 0; i < campos.length; i++) nomesDe(r, campos[i]).forEach((n) => { atuais[n] = true; });
  novos.forEach((n) => { atuais[n] = true; });

  const antes = criar ? {} : objeto(r.original().get('textos'));
  const textos = {};
  Object.keys(antes).forEach((k) => { if (atuais[k]) textos[k] = antes[k]; });
  if (pedeNovos) novos.forEach((n) => { textos[n] = null; });
  pedeLer.forEach((n) => { if (atuais[n]) textos[n] = null; });
  pedeApagar.forEach((n) => { delete textos[n]; });

  r.set('textos', textos);
  r.set('ler_pendente', Object.keys(textos).some((k) => textos[k] === null));
}

function correr(programa, args) {
  return toString($os.cmd(programa, ...args).output());
}

function naoInstalado(err) {
  return /executable file not found|no such file or directory|cannot find the file|not recognized/i
    .test(String((err && err.message) || err));
}

// O Tesseract com o português; sem o pacote da língua, com o que houver.
function tesseract(caminho) {
  try {
    return correr('tesseract', [caminho, 'stdout', '-l', 'por']);
  } catch (err) {
    if (naoInstalado(err)) throw err;
    return correr('tesseract', [caminho, 'stdout']);
  }
}

// Uma fotografia de telemóvel guarda os píxeis na posição do sensor e diz no
// EXIF como se roda; o navegador obedece, o Tesseract não — e leu um relatório
// deitado como lixo (14/12/2026, orientação 6). A miniatura do próprio
// PocketBase aplica a orientação (`imaging.AutoOrientation`) e reduz o tamanho,
// sem pacote nenhum na máquina. Devolve a chave da cópia direita, ou null para
// se ler o original; quem a pede apaga-a com `largar`.
const LADO_PARA_LER = '3200x3200f';
function direita(app, r, nome) {
  let fs = null;
  try {
    fs = app.newFilesystem();
    const chave = r.baseFilesPath() + '/thumbs_' + nome + '/ler_' + nome;
    fs.createThumb(r.baseFilesPath() + '/' + nome, chave, LADO_PARA_LER);
    return chave;
  } catch (_) {
    return null;
  } finally {
    if (fs) try { fs.close(); } catch (_) { /* nada */ }
  }
}
function largar(app, chave) {
  if (!chave) return;
  let fs = null;
  try { fs = app.newFilesystem(); fs.delete(chave); } catch (_) { /* o PocketBase apaga-a com o original */ }
  finally { if (fs) try { fs.close(); } catch (_) { /* nada */ } }
}

function lerUm(app, r, nome) {
  if (app.settings().s3 && app.settings().s3.enabled) {
    return { erro: 'Os ficheiros desta casa não estão no disco do servidor, e a leitura precisa deles lá.' };
  }
  const caminho = app.dataDir() + '/storage/' + r.baseFilesPath() + '/' + nome;
  let copia = null;
  try {
    let texto = '';
    if (/\.pdf$/i.test(nome)) {
      // Um PDF com texto lê-se direto: rápido e sem erros de leitura.
      texto = correr('pdftotext', ['-layout', '-l', '10', caminho, '-']);
      // Sem texto é um PDF digitalizado: cada página passa a imagem e ao Tesseract.
      if (texto.replace(/\s+/g, '').length < 20) {
        const dir = $os.tempDir() + '/nossa-casa-ler-' + r.id + '-' + Date.now();
        $os.mkdirAll(dir, 448);
        try {
          correr('pdftoppm', ['-r', '200', '-l', '5', '-png', caminho, dir + '/p']);
          const entradas = $os.readDir(dir);
          const pngs = [];
          for (let i = 0; i < entradas.length; i++) {
            const n = entradas[i].name();
            if (/\.png$/i.test(n)) pngs.push(n);
          }
          pngs.sort();
          texto = pngs.map((n) => tesseract(dir + '/' + n)).join('\n\n');
        } finally {
          $os.removeAll(dir);
        }
      }
    } else {
      copia = /\.(jpe?g|png|webp|gif|bmp|tiff?)$/i.test(nome) ? direita(app, r, nome) : null;
      texto = tesseract(copia ? app.dataDir() + '/storage/' + copia : caminho);
    }
    return String(texto || '')
      .replace(/\r/g, '')
      .replace(/\f/g, '\n')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
      .slice(0, MAX_TEXTO);
  } catch (err) {
    if (naoInstalado(err)) return { erro: NAO_INSTALADA };
    return { erro: 'Não foi possível ler este documento.' };
  } finally {
    largar(app, copia);
  }
}

// A tarefa: lê o que está «por ler». Relê a linha antes de gravar e só preenche
// o que AINDA está por ler — um ficheiro trocado entretanto não recebe o texto
// do antigo, e um «apagar o texto lido» entretanto não é desfeito.
function lerPendentes(app, limite) {
  let lidos = 0;
  COLECOES.forEach((col) => {
    let linhas = [];
    try {
      linhas = app.findRecordsByFilter(col, 'ler_pendente = true', '', limite || 10, 0) || [];
    } catch (_) { return; }
    for (let i = 0; i < linhas.length; i++) {
      const r = linhas[i];
      const campos = CAMPOS_DE_FICHEIRO[col];
      const textos = objeto(r.get('textos'));
      const resultado = {};
      Object.keys(textos).forEach((k) => {
        if (textos[k] !== null) return;
        let existe = false;
        campos.forEach((c) => { if (nomesDe(r, c).indexOf(k) >= 0) existe = true; });
        if (!existe) return;
        resultado[k] = lerUm(app, r, k);
        lidos++;
      });
      let fresco;
      try { fresco = app.findRecordById(col, r.id); } catch (_) { continue; }
      const agora = objeto(fresco.get('textos'));
      const vivos = {};
      campos.forEach((c) => nomesDe(fresco, c).forEach((n) => { vivos[n] = true; }));
      const final = {};
      Object.keys(agora).forEach((k) => {
        if (!vivos[k]) return;
        final[k] = (agora[k] === null && Object.prototype.hasOwnProperty.call(resultado, k)) ? resultado[k] : agora[k];
      });
      fresco.set('textos', final);
      fresco.set('ler_pendente', Object.keys(final).some((k) => final[k] === null));
      app.save(fresco);
    }
  });
  return lidos;
}

module.exports = { marcar, lerPendentes, COLECOES, NAO_INSTALADA };
