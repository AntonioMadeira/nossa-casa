// 22/12/2026, «soltar é brasileiro, revê a app toda»: a app é em português
// europeu (CLAUDE.md). A revisão leu os ~3150 textos e encontrou «Soltar»,
// «rolar», «os pontos viram semanada», «não tem como o abrir», «segure firme» e
// «laticínios». Este guarda lê TODOS os textos da interface — literais e texto
// de JSX, sem comentários — e falha com um termo do Brasil.
//
// A lista é de palavras que, NUM TEXTO DA INTERFACE, são sempre do Brasil.
// «arquivo» não está: aqui é o arquivo das consultas e das tarefas, que é
// português de Portugal. As Novidades contam a história e podem citar o termo
// antigo entre «»; só aí as citações se ignoram.
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '../src');
const ficheiros = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? ficheiros(path.join(d, e.name)) : /\.(js|jsx)$/.test(e.name) ? [path.join(d, e.name)] : []);

const BRASIL = [
  'soltar', 'solte', 'rolar', 'role', 'rola', 'rolando', 'tela', 'telas', 'celular', 'baixar', 'baixe',
  'salvar', 'salve', 'deletar', 'excluir', 'exclua', 'usuário', 'usuários', 'senha', 'senhas', 'cadastro',
  'cadastrar', 'equipe', 'registro', 'registrar', 'registrado', 'contato', 'contatos', 'câmera', 'você', 'vocês',
  'a gente', 'pra', 'pro', 'compartilhar', 'compartilhe', 'gerenciar', 'acessar', 'acesse', 'checar', 'zerar',
  'planejar', 'controle', 'banheiro', 'geladeira', 'cardápio', 'açougue', 'suco', 'sorvete', 'aluguel',
  'laticínios', 'laticínio', 'xampu', 'ônibus', 'econômico', 'eletrônico', 'bônus', 'prêmio', 'bebê',
  'gênero', 'tênis', 'higiênico', 'segure firme', 'tem como', 'viram semanada', 'vira observações',
  'carregando', 'salvando', 'enviando', 'baixando', 'processando', 'aguardando', 'buscando',
];
// E as grafias de ANTES do Acordo Ortográfico (22/12/2026, «e o resto da
// lista?»): «Esta acção», «Extracto de dezembro», «vêem», «actualizada». A app
// escreve como o Acordo — a mesma palavra com duas grafias lia-se como desleixo.
const ANTES_DO_ACORDO = [
  'acção', 'acções', 'actual', 'actuais', 'actualizar', 'actualiza', 'actualizada', 'actualizado',
  'actualização', 'actualmente', 'activar', 'activa', 'activo', 'activado', 'activada', 'desactivar',
  'desactiva', 'desactivado', 'desactivada', 'desactivava', 'exacto', 'exacta', 'exactamente', 'óptimo',
  'direcção', 'colecção', 'factura', 'facturas', 'eléctrico', 'eléctrica', 'selecção', 'protecção',
  'afectar', 'afecta', 'afectado', 'vêem', 'lêem', 'crêem', 'dêem', 'extracto', 'extractos', 'adoptar',
  'objectivo', 'objectivos', 'colectivo', 'espectáculo', 'recepção', 'projecto', 'correcção', 'correcto',
  'correcta', 'inspecção', 'excepção', 'excepto', 'efectuar', 'efectivo', 'respectivo', 'respectiva',
];
const ANTES = new RegExp(`^(${ANTES_DO_ACORDO.join('|')})$`, 'i');
const PROCURA = new RegExp(`(?<![\\wà-ÿ])(${[...BRASIL, ...ANTES_DO_ACORDO].map(p => p.replace(/ /g, '\\s+')).join('|')})(?![\\wà-ÿ])`, 'i');

const semComentarios = (txt) => txt
  .replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '))
  .split('\n').map(l => l.replace(/(^|[^:'"`\\])\/\/.*$/, '$1')).join('\n');

const LITERAL = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`|>([^<>{}\n]*[A-Za-zÀ-ÿ][^<>{}\n]*)</g;

test('nenhum texto da interface usa um termo do português do Brasil, nem uma grafia de antes do Acordo', () => {
  const achados = [];
  for (const f of ficheiros(RAIZ)) {
    const rel = path.relative(RAIZ, f).split(path.sep).join('/');
    const historia = rel === 'registo-app.js';
    const txt = semComentarios(fs.readFileSync(f, 'utf8'));
    for (const m of txt.matchAll(LITERAL)) {
      let s = m[1] ?? m[2] ?? m[3] ?? m[4];
      // ⚠ Uma palavra SOZINHA com maiúscula também é texto — um título, um
      // rótulo («Extracto» na coluna do Dinheiro escapou-se por ser uma só).
      if (s && /^[A-ZÀ-Ý][a-zà-ÿ]+$/.test(s.trim()) && ANTES.test(s)) {
        achados.push(`${rel}:${txt.slice(0, m.index).split('\n').length} «${s.trim()}»`);
        continue;
      }
      if (!s || !/[a-zà-ÿ]{3,}\s+[a-zà-ÿ]/i.test(s)) continue;     // frases, não chaves
      s = s.replace(/\$\{[^}]*\}/g, ' ');                       // o código dentro de `${…}` não é texto
      if (historia) s = s.replace(/«[^»]*»/g, ' ');
      const a = PROCURA.exec(s);
      if (a) achados.push(`${rel}:${txt.slice(0, m.index).split('\n').length} «${a[1]}» — ${s.trim().slice(0, 90)}`);
    }
  }
  expect(achados).toEqual([]);
});

test('o guarda apanha o que deve apanhar', () => {
  expect(PROCURA.test('Soltar tira a escrita')).toBe(true);
  expect(PROCURA.test('os pontos viram semanada')).toBe(true);
  expect(PROCURA.test('Role dentro da moldura')).toBe(true);
  expect(PROCURA.test('Carregando…')).toBe(true);
  expect(PROCURA.test('Desligar tira esta escrita')).toBe(false);
  expect(PROCURA.test('Vai para o arquivo')).toBe(false);
  expect(PROCURA.test('Controlo da casa')).toBe(false);
  expect(PROCURA.test('Esta acção apaga a casa')).toBe(true);
  expect(PROCURA.test('Extracto de dezembro')).toBe(true);
  expect(PROCURA.test('Extrato de dezembro')).toBe(false);
  expect(PROCURA.test('o contacto do técnico')).toBe(false);
});
