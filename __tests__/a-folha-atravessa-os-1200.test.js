/**
 * Uma folha aberta, com o que se escreveu, atravessa os 1200 px (1.52.0,
 * opção B de design/o-ecra-atravessa-os-1200.dc.html).
 *
 * O ecrã do separador monta-se UMA vez, na raiz da app, no mesmo lugar da
 * árvore nos dois ramos (o do telemóvel e o do computador). No telemóvel o
 * conteúdo vai para um `lugar` dentro da área que rola; no computador só se
 * desenham as folhas, e a página pede-as com um `pedido`.
 *
 * Medido no navegador: «Nova tarefa» aberta no computador com o nome escrito,
 * a janela estreitada para 1000 e alargada outra vez — a folha ficou aberta e
 * o nome lá. E ao contrário com a despesa do Dinheiro.
 */
const fs = require('fs');
const path = require('path');
const React = require('react');
const TestRenderer = require('react-test-renderer');
const { Text } = require('react-native');
const { criarLugar, Lugar, useNoEcra } = require('../src/LugarDoEcra');

const ler = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n');
const QUATRO = ['Tarefas', 'Agenda', 'Compras', 'Dinheiro'];

describe('o lugar do ecrã', () => {
  let montagens = 0;
  function Ecra({ soFolhas, lugar, n }) {
    const noEcra = useNoEcra(soFolhas, lugar);
    const [rascunho] = React.useState(() => { montagens += 1; return `rascunho ${n}`; });
    return (
      <>
        {noEcra(<Text>conteúdo {n}</Text>)}
        {noEcra(n > 1 ? <Text>mais</Text> : null)}
        <Text>folha com {rascunho}</Text>
      </>
    );
  }
  const textos = (r) => r.root.findAllByType(Text).map(x => [].concat(x.props.children).join(''));

  it('sem lugar, o conteúdo fica onde sempre esteve', () => {
    let r;
    TestRenderer.act(() => { r = TestRenderer.create(<Ecra n={1} />); });
    expect(textos(r)).toEqual(['conteúdo 1', 'folha com rascunho 1']);
  });

  it('com lugar, o conteúdo vai para ele e as folhas ficam com o ecrã', () => {
    const lugar = criarLugar();
    let r;
    TestRenderer.act(() => { r = TestRenderer.create(<><Lugar lugar={lugar} /><Ecra n={2} lugar={lugar} /></>); });
    expect(textos(r)).toEqual(['conteúdo 2', 'mais', 'folha com rascunho 2']);
  });

  it('a atravessar: o ecrã não desmonta, e o rascunho fica', () => {
    const lugar = criarLugar();
    const Raiz = ({ pc }) => (
      <>
        {pc ? <Text>casca do computador</Text> : <Lugar lugar={lugar} />}
        <Ecra n={3} soFolhas={pc} lugar={pc ? null : lugar} />
      </>
    );
    let r;
    TestRenderer.act(() => { r = TestRenderer.create(<Raiz pc={false} />); });
    const antes = montagens;
    TestRenderer.act(() => { r.update(<Raiz pc />); });
    expect(textos(r)).toEqual(['casca do computador', 'folha com rascunho 3']);
    TestRenderer.act(() => { r.update(<Raiz pc={false} />); });
    expect(textos(r)).toEqual(['conteúdo 3', 'mais', 'folha com rascunho 3']);
    expect(montagens).toBe(antes);   // nunca desmontou
  });
});

describe('a raiz monta o ecrã uma vez', () => {
  const app = ler('App.jsx');
  it('um só <Screen>, e é o das folhas', () => {
    expect(app.match(/<Screen /g)).toHaveLength(1);
    expect(app).toMatch(/const folhasDoEcra = \(/);
    expect(app).toMatch(/soFolhas=\{isDesktop\} lugar=\{isDesktop \? null : lugarDoEcra\}/);
  });
  it('é o segundo filho do fragmento nos DOIS ramos', () => {
    expect(app).toMatch(/sobreposicoes=\{sobreposicoes\} \/>\n\s+\{folhasDoEcra\}\n\s+<\/>\);/);
    expect(app).toMatch(/\{sobreposicoes\}\n\s+<\/View>\n\s+\{folhasDoEcra\}\n\s+<\/>\);/);
  });
  it('o telemóvel desenha o conteúdo no lugar, dentro da área que rola', () => {
    expect(app).toMatch(/: <Lugar lugar=\{lugarDoEcra\} \/>\}/);
  });
  it('a ação do ecrã não se regista por cima de uma vista nem no computador', () => {
    expect(app).toMatch(/const comAcao = !isDesktop && !V && tab !== 'inicio';/);
    expect(app).toMatch(/<AcaoDoEcra\.Provider value=\{comAcao \? setAcaoDoEcra : semAcao\}>/);
  });
  it('as folhas do computador levam o caminho e os botões compactos da casca', () => {
    expect(app).toMatch(/<Compacto\.Provider value=\{isDesktop\}>/);
    expect(app).toMatch(/<CaminhoDaPagina\.Provider value=\{isDesktop\n\s+\? caminhoDaCasca\(/);
  });
  it('um pedido não passa de um separador para outro', () => {
    expect(app).toMatch(/useEffect\(\(\) => \{ setPedidoDoEcra\(null\); setAbrirNoEcra\(null\); \}, \[tab, user\]\);/);
    expect(app).toMatch(/pedido=\{pedidoDoEcra && pedidoDoEcra\.tab === tabDoEcra \? pedidoDoEcra : null\}/);
  });
});

describe('o computador pede, não monta', () => {
  const desk = ler('src/desktop/Desktop.jsx');
  it.each(QUATRO)('as folhas de %s só se montam na casca sem raiz', (nome) => {
    const montagens = desk.match(new RegExp(`.*<${nome}Mobile t=\\{t\\}.*`, 'g')) || [];
    const naPagina = montagens.filter(l => !/soFolhas pedido=\{pedido(T|A)\}/.test(l));   // o Início e o Painel têm as suas
    expect(naPagina.length).toBeGreaterThan(0);
    for (const l of naPagina) {
      if (/PalcoCofres|onGestao=\{onGestao\} soFolhas pedido=\{pedido\} \/>$/.test(l) && !/onEquip/.test(l)) continue;   // a vista dos Cofres
      expect(l).toMatch(/\{pedirNoEcra \? null : </);
    }
  });
});

describe('os quatro ecrãs passam o conteúdo pelo noEcra', () => {
  it.each(QUATRO)('%s', (nome) => {
    const f = ler(`src/screens/${nome}.jsx`);
    expect(f).toMatch(/const noEcra = useNoEcra\(soFolhas, lugar\);/);
    // Nenhum pedaço do conteúdo escapa ao lugar.
    expect(f).not.toMatch(/\{soFolhas \? null : \(<>/);
    expect(f).not.toMatch(/\{!soFolhas && /);
  });
});
