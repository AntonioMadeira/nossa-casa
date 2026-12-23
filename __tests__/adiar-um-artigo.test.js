// Adiar um artigo para a próxima ida (23/12/2026, opção A de
// `design/adiar-um-artigo.dc.html`): o artigo fica na lista, numa secção à
// parte, fora desta ida — não conta na estimativa nem no «por comprar», não vai
// ao Modo Compras — e volta por apanhar quando se fecha a conta.
const fs = require('fs');
const path = require('path');
const React = require('react');
const TestRenderer = require('react-test-renderer');

const { StoreProvider, useStore } = require('../src/store');
const E = require('../src/compras-estado');

const RAIZ = path.join(__dirname, '..');
const ler = (p) => fs.readFileSync(path.join(RAIZ, p), 'utf8');

const montar = () => {
  let api = null;
  const Sonda = () => { api = useStore(); return null; };
  TestRenderer.act(() => { TestRenderer.create(React.createElement(StoreProvider, null, React.createElement(Sonda))); });
  return () => api;
};
const agir = (f) => { let r; TestRenderer.act(() => { r = f(); }); return r; };

describe('o vocabulário', () => {
  test('`adiado` tem uma grafia só, nos dois sentidos', () => {
    expect(E.paraOServidor('adiado')).toBe('adiado');
    expect(E.paraALoja('adiado')).toBe('adiado');
  });

  test('a ida não tem os adiados; o «por apanhar» também não tem os apanhados', () => {
    const status = { a: 'adiado', b: 'done', c: 'sem-stock' };
    const lista = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }, { id: 'e', real: 2 }];
    expect(lista.filter(E.daIda(status)).map(i => i.id)).toEqual(['b', 'c', 'd', 'e']);
    expect(lista.filter(E.porApanhar(status)).map(i => i.id)).toEqual(['c', 'd']);
  });
});

describe('na loja, de ponta a ponta', () => {
  const primeiro = (st) => st().allItems().find(i => E.estadoDoArtigo(st().s.status, i) === 'open');

  test('adiar marca `adiado`, e o mesmo toque traz de volta', () => {
    const st = montar();
    const a = primeiro(st);
    agir(() => st().adiarArtigo(a.id));
    expect(st().s.status[a.id]).toBe('adiado');
    expect(st().allItems().filter(E.daIda(st().s.status)).some(i => i.id === a.id)).toBe(false);
    // Continua NA LISTA.
    expect(st().allItems().some(i => i.id === a.id)).toBe(true);
    agir(() => st().adiarArtigo(a.id));
    expect(st().s.status[a.id]).toBe('open');
  });

  test('ao fechar a conta, o adiado passa para a ida seguinte por apanhar', () => {
    const st = montar();
    const a = primeiro(st);
    agir(() => st().adiarArtigo(a.id));
    agir(() => st().fecharIdaAsCompras(10));
    const depois = st().allItems().find(i => i.label === a.label);
    expect(depois).toBeDefined();
    expect(E.estadoDoArtigo(st().s.status, depois)).toBe('open');
  });
});

describe('os ecrãs falam da IDA pela mesma regra', () => {
  // O mesmo cálculo do estado vivia em oito sítios. O guarda: nenhum ecrã o
  // reescreve à mão — leem-no do `compras-estado.js`.
  const ECRAS = ['src/screens/Compras.jsx', 'src/screens/ModoCompras.jsx', 'src/KidApp.jsx', 'src/desktop/Desktop.jsx'];
  test.each(ECRAS)('%s não reescreve o estado de um artigo', (f) => {
    expect(ler(f)).not.toMatch(/status\[i\.id\] \|\| \(i\.real/);
    expect(ler(f)).toMatch(/from '\.\.?\/(\.\.\/)?compras-estado'/);
  });

  test('o Modo Compras e a app da criança só levam os desta ida', () => {
    expect(ler('src/screens/ModoCompras.jsx')).toMatch(/allItems\(\)\.filter\(daIda\(s\.status\)\)/);
    expect(ler('src/KidApp.jsx')).toMatch(/\.filter\(daIda\(s\.status\)\)/);
  });

  test('as Compras têm a secção «Para a Próxima Ida», e a linha traz o artigo de volta', () => {
    const c = ler('src/screens/Compras.jsx');
    expect(c).toContain('>Para a Próxima Ida</SectionTitle>');
    expect(c).toMatch(/onPress=\{\(\) => adiarArtigo\(i\.id\)\}/);
    expect(c).toMatch(/<MarcaDeEstado t=\{t\} estado="adiado"/);
  });

  test('a folha do artigo tem o botão, e diz o contrário quando já está adiado', () => {
    const g = ler('src/sheets/GerirArtigo.jsx');
    expect(g).toContain("'Adiar para a próxima ida'");
    expect(g).toContain("'Trazer para esta ida'");
  });

  test('a página partilhada não mostra os adiados', () => {
    const h = fs.readFileSync(path.join(RAIZ, 'db/pocketbase/pb_hooks/partilha-lista.pb.js')).toString('latin1');
    expect(h).toContain('estado != "adiado"');
  });

  test('o servidor conhece `adiado` nos três sítios', () => {
    expect(ler('db/pocketbase/criar-colecoes.mjs')).toMatch(/sel\('estado', \['por_comprar', 'confirmado', 'sem_stock', 'adiado'\]\)/);
    expect(ler('db/pocketbase/acrescentar-campos.mjs')).toMatch(/\['artigos', 'estado', \{ type: 'select', values: \[[^\]]*'adiado'\]/);
    expect(ler('db/pocketbase/pb_migrations/1794300000_artigos_adiado.js')).toContain("'adiado'");
  });
});
