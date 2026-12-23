/**
 * A versão desktop (08/12/2026, `NossaCasa-web-spec.md`).
 *
 * Só no navegador e a partir de 1200 px: menu lateral, conteúdo ao centro
 * (1120, e até 1680 num ecrã maior — 1.41.3), os cinco ecrãs redesenhados. Abaixo disso — telemóvel e tablet — a
 * app é a de sempre, ao píxel (medido a 375, 768 e 1024 contra o código de
 * antes: só o relógio e a fotografia de fundo mudavam).
 *
 * Isto prova as três regras que seguram isso:
 *   · o limiar é 1200 e só na web;
 *   · os ecrãs do telemóvel com `soFolhas` não desenham conteúdo nenhum — só as
 *     folhas, que o desktop abre pelo `pedido` (as MESMAS ações);
 *   · sem `soFolhas`, nada muda: o ecrã de sempre.
 */
const fs = require('fs');
const path = require('path');
const React = require('react');
const TestRenderer = require('react-test-renderer');
const { SafeAreaProvider } = require('react-native-safe-area-context');

jest.mock('../src/pocketbase', () => ({
  estaLigado: () => false,
  auth: { valida: () => false, membro: () => null },
  ler: {},
  google: { disponivel: () => false, porLigar: () => false, verificar: async () => false },
}));

const { StoreProvider } = require('../src/store');
const { buildTheme } = require('../src/theme');
const T = buildTheme(0, false);
const RAIZ = path.join(__dirname, '..');
const ler = (p) => fs.readFileSync(path.join(RAIZ, p), 'utf8');

const montar = (el) => {
  let r = null;
  TestRenderer.act(() => {
    r = TestRenderer.create(React.createElement(SafeAreaProvider,
      { initialMetrics: { frame: { x: 0, y: 0, width: 402, height: 874 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } } },
      React.createElement(StoreProvider, null, el)));
  });
  return r;
};
const textos = (r) => r.root.findAll(n => n.type === 'Text' || (n.type && n.type.displayName === 'Text'))
  .map(n => [].concat(n.props.children).join('')).join(' | ');

describe('o limiar', () => {
  it('é 1200, e só na web', () => {
    const f = ler('src/desktop/useIsDesktop.js');
    expect(f).toMatch(/export const DESKTOP_MIN_WIDTH = 1200;/);
    expect(f).toMatch(/Platform\.OS === 'web' && width >= DESKTOP_MIN_WIDTH/);
  });
  it('o App decide com um hook antes dos `return` antecipados, e o de sempre fica no ramo do «senão»', () => {
    const app = ler('App.jsx');
    const hook = app.indexOf('const isDesktop = useIsDesktop();');
    const primeiroReturn = app.indexOf('if (booting || !fontsReady) {');
    expect(hook).toBeGreaterThan(0);
    expect(hook).toBeLessThan(primeiroReturn);
    expect(app).toMatch(/if \(isDesktop\) \{\n\s+return \(<>\n\s+<DesktopShell /);
  });
});

describe('a largura do conteúdo cresce com o ecrã (1.41.3)', () => {
  const { larguraDoConteudo } = require('../src/desktop/Desktop');
  it('1120 enquanto não houver mais espaço, depois a janela, até 1680', () => {
    expect(larguraDoConteudo(1200)).toBe(1120);
    expect(larguraDoConteudo(1440)).toBe(1120);
    expect(larguraDoConteudo(1600)).toBe(1600 - 248 - 96);
    expect(larguraDoConteudo(1920)).toBe(1576);
    expect(larguraDoConteudo(2560)).toBe(1680);
  });
  it('a casca e as vistas largas usam-na; não há 1120 escrito à mão', () => {
    const d = ler('src/desktop/Desktop.jsx');
    expect(d).toMatch(/const largura = larguraDoConteudo\(useWindowDimensions\(\)\.width\);/);
    expect(d).toMatch(/maxWidth: largura, alignSelf: 'center'/);
    expect(d).toMatch(/maxWidth: vista\.largo \? largura : 760/);
    expect(d).not.toMatch(/maxWidth: 1120/);
  });
});

describe('⚠ os ecrãs do telemóvel com `soFolhas` não desenham conteúdo', () => {
  const casos = [
    ['Dinheiro', require('../src/screens/Dinheiro').default, 'Envelopes'],
    ['Tarefas', require('../src/screens/Tarefas').default, 'Rotinas e Tarefas'],
    ['Agenda', require('../src/screens/Agenda').default, 'Ver mês'],
  ];
  for (const [nome, Ecra, marca] of casos) {
    it(`${nome}: sem «soFolhas» desenha «${marca}»; com ele, não`, () => {
      expect(textos(montar(React.createElement(Ecra, { t: T, user: 'Rita' })))).toContain(marca);
      expect(textos(montar(React.createElement(Ecra, { t: T, user: 'Rita', soFolhas: true })))).not.toContain(marca);
    });
  }

  it('e o `pedido` abre a folha do telemóvel — a mesma ação', () => {
    const Tarefas = require('../src/screens/Tarefas').default;
    const r = montar(React.createElement(Tarefas, { t: T, user: 'Rita', soFolhas: true, pedido: { folha: 'nova', n: 1 } }));
    expect(textos(r)).toContain('Criar uma tarefa recorrente ou pontual');
  });
});

describe('o desktop usa as regras e os dados do telemóvel', () => {
  const d = ler('src/desktop/Desktop.jsx');
  it('o «Precisa de Si» é a MESMA função do Início', () => {
    expect(d).toMatch(/import \{ precisaDeSi \} from '\.\.\/screens\/Inicio';/);
    expect(ler('src/screens/Inicio.jsx')).toMatch(/const needs = precisaDeSi\(st, t, /);
  });
  it('as cores vêm do tema de quem entrou, não do roxo fixo da especificação', () => {
    expect(d).not.toMatch(/#722ED1|#531DAB|#F1EAFA/i);
  });
  it('e os botões não levam pílula — um retângulo tocável não a leva nesta casa', () => {
    expect(d).not.toMatch(/R_PILL/);
  });
});

describe('a navegação do desktop (1.19.2, opção B de design/navegacao-desktop.dc.html)', () => {
  const raiz = path.join(__dirname, '..');
  const app = fs.readFileSync(path.join(raiz, 'App.jsx'), 'utf8');
  const desk = fs.readFileSync(path.join(raiz, 'src/desktop/Desktop.jsx'), 'utf8');
  const mig = fs.readFileSync(path.join(raiz, 'src/desktop/Migalhas.jsx'), 'utf8');
  it('as vistas abertas empilham-se e chegam ao desktop como caminho', () => {
    expect(app).toMatch(/const pilhaDeVistas = \['ficha', 'saude', 'equip', 'gestao', 'doc', 'loja', 'ida', 'perfil'\]/);
    expect(app).toMatch(/caminho=\{caminhoDasVistas\}/);
  });
  it('em TODAS as páginas do desktop: uma só Migalhas, fora dos ramos, e o caminho vai para as folhas', () => {
    expect((desk.match(/<Migalhas /g) || []).length).toBe(1);
    expect(desk).toMatch(/<CaminhoDaPagina\.Provider value=\{passos\}>/);
  });
  it('cada migalha tocável tem 44 px, e a última diz onde se está', () => {
    expect(mig).toMatch(/minHeight: 44, minWidth: 44/);
    expect(mig).toMatch(/aria-current=/);
  });
  it('o «voltar» do navegador continua no histórico', () => {
    expect(app).toMatch(/window\.history\.pushState\(\{ nossaCasa: chaveDoHistorico \}/);
  });

  const Sheet = require('../src/Sheet').default;
  const { CaminhoDaPagina } = require('../src/desktop/Migalhas');
  const { buildTheme } = require('../src/theme');
  const t = buildTheme(0, false);
  const folha = (caminho) => {
    let r;
    const corpo = React.createElement(Sheet, { t, title: 'Nova tarefa', onClose: () => {} }, null);
    const arvore = React.createElement(SafeAreaProvider, { initialMetrics: { frame: { x: 0, y: 0, width: 402, height: 874 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } } },
      caminho ? React.createElement(CaminhoDaPagina.Provider, { value: caminho }, corpo) : corpo);
    TestRenderer.act(() => { r = TestRenderer.create(arvore); });
    return r.root.findAll(n => n.props && n.props['aria-label'] === 'Caminho' && typeof n.type === 'string' || (n.props && n.props['aria-label'] === 'Caminho' && n.props.accessibilityRole === 'navigation'));
  };
  it('no telemóvel e no tablet a folha não tem migalhas', () => {
    expect(folha(null)).toHaveLength(0);
  });
  it('no desktop a folha continua o caminho da página', () => {
    expect(folha([{ chave: 'inicio', titulo: 'Início', ir: () => {} }, { chave: 'tarefas', titulo: 'Tarefas' }]).length).toBeGreaterThan(0);
  });
});

describe('o desenho calmo do desktop (1.20.0, design/simulador-desktop-calmo.dc.html)', () => {
  const desk = fs.readFileSync(path.join(__dirname, '..', 'src/desktop/Desktop.jsx'), 'utf8');
  it('sem cartões nem painéis: os cinco ecrãs são secções e linhas planas', () => {
    expect(desk).not.toMatch(/const (Cartao|Painel|Heroi|Grelha) =/);
    expect(desk).toMatch(/const Seccao = /);
  });
  it('uma secção sem linhas não se desenha', () => {
    expect(desk).toMatch(/if \(!filhos\.length\) return null;/);
  });
  it('a coluna lateral passa para baixo quando não cabe — não sai do ecrã', () => {
    expect(desk).toMatch(/flexDirection: 'row', flexWrap: 'wrap'/);
    expect(desk).toMatch(/flexBasis: COLUNA_LATERAL, minWidth: 0/);
  });
  it('as tarefas agrupam-se pela urgência (INVARIANTE #6), na cor dela', () => {
    expect(desk).toMatch(/\{ u: 0, titulo: 'Urgentes', cor: \(t\) => t\.state\.errTexto \}/);
  });
  it('a caixa por marcar leva a cor do grupo onde está (1.22.1); marcada, o acento', () => {
    expect(desk).toMatch(/borderColor: feita \? t\.accent : \(cor \|\| t\.text3\)/);
    expect(desk).toMatch(/\{doGrupo\.map\(x => linha\(x, g\.cor\(t\)\)\)\}/);
    expect(desk).toMatch(/<Marca t=\{t\} feita=\{feita\(x\)\} cor=\{cor\}/);
  });
  it('o «Quem» do menu filtra as Tarefas e a Agenda', () => {
    expect(desk).toMatch(/const FILTRAM_POR_PESSOA = \['tarefas', 'agenda'\];/);
    expect(desk).toMatch(/<TarefasDesktop \{\.\.\.props\} quem=\{quem\} \/>/);
    // Desde a 1.50.0 leva também o dia escolhido, comum ao telemóvel.
    expect(desk).toMatch(/<AgendaDesktop \{\.\.\.props\} quem=\{quem\} dia=\{props\.diaDaAgenda\} onDia=\{props\.onDiaDaAgenda\} \/>/);
  });

  const { lerEntradaRapida } = require('../src/desktop/entradaRapida');
  const corredores = ['Frutas & Legumes', 'Laticínios', 'Limpeza'];
  it('a entrada rápida das Compras: o corredor no fim, com ou sem acentos', () => {
    expect(lerEntradaRapida('iogurtes laticinios', corredores)).toEqual({ label: 'Iogurtes', section: 'Laticínios' });
    expect(lerEntradaRapida('papel de cozinha Limpeza', corredores)).toEqual({ label: 'Papel de cozinha', section: 'Limpeza' });
  });
  it('sem corredor reconhecido vai para o primeiro, e o nome do corredor sozinho é um artigo', () => {
    expect(lerEntradaRapida('pão', corredores)).toEqual({ label: 'Pão', section: 'Frutas & Legumes' });
    expect(lerEntradaRapida('limpeza', corredores)).toEqual({ label: 'Limpeza', section: 'Frutas & Legumes' });
    expect(lerEntradaRapida('   ', corredores)).toBe(null);
  });
  // 1.55.0, «usa o corredor conhecido»: o «Dfdsf» e o «Papel cozinha» caíam no
  // primeiro corredor mesmo quando a casa já sabia onde o artigo mora.
  it('sem corredor escrito, um artigo que a casa conhece vai para o corredor dele', () => {
    const conhecido = (nome) => ({ 'Papel de cozinha': 'Limpeza', Fantasma: 'Corredor que já não existe' })[nome] || null;
    expect(lerEntradaRapida('papel de cozinha', corredores, conhecido)).toEqual({ label: 'Papel de cozinha', section: 'Limpeza' });
    // o escrito manda sobre o conhecido
    expect(lerEntradaRapida('papel de cozinha laticinios', corredores, conhecido)).toEqual({ label: 'Papel de cozinha', section: 'Laticínios' });
    // um corredor que já não existe não conta; um nome novo vai para o primeiro
    expect(lerEntradaRapida('fantasma', corredores, conhecido)).toEqual({ label: 'Fantasma', section: 'Frutas & Legumes' });
    expect(lerEntradaRapida('dfdsf', corredores, conhecido)).toEqual({ label: 'Dfdsf', section: 'Frutas & Legumes' });
  });
  it('o grupo sem corredor diz «Sem corredor» no computador, e não «-»', () => {
    const d = fs.readFileSync(path.join(__dirname, '..', 'src/desktop/Desktop.jsx'), 'utf8');
    expect(d).toMatch(/import \{[^}]*\bNOME_SEM_CORREDOR\b[^}]*\} from '\.\.\/data';/);
    // nenhum grupo se faz com o «-» cru: os dois sítios filtram-no dos corredores
    expect((d.match(/corredores\.filter\(c => c !== SEM_CORREDOR\)\.map/g) || []).length).toBe(2);
    expect(d).not.toMatch(/\[\.\.\.corredores\.map\(/);
  });
  it('⚠ os dois botões tracejados das Compras não aparecem no desktop', () => {
    const c = fs.readFileSync(path.join(__dirname, '..', 'src/screens/Compras.jsx'), 'utf8');
    // Desde a 1.58.0 o «acrescentar artigo» partilha uma `View` com o «ler
    // fatura» — dentro do MESMO `noEcra(<> … </>)`, que é o que se guarda.
    const bloco = c.match(/\{noEcra\(<>\n([\s\S]*?)\n\s+<\/>\)\}/g) || [];
    const dos = bloco.find(b => b.includes('label="acrescentar artigo"')) || '';
    expect(dos).toMatch(/<AddButton t=\{t\} label="acrescentar artigo"/);
    expect(dos).toMatch(/label="ler fatura"/);
    expect(dos).toMatch(/<AddButton t=\{t\} label="iniciar compras na loja"/);
  });
});

describe('as folhas no desktop são um diálogo ao centro (1.19.4)', () => {
  const Sheet = require('../src/Sheet').default;
  const { LARGURA_DO_DIALOGO } = require('../src/Sheet');
  const { CaminhoDaPagina } = require('../src/desktop/Migalhas');
  const { buildTheme } = require('../src/theme');
  const t = buildTheme(0, false);
  const estilos = (caminho) => {
    let r;
    const corpo = React.createElement(Sheet, { t, title: 'Perfil', onClose: () => {} }, null);
    const arvore = React.createElement(SafeAreaProvider, { initialMetrics: { frame: { x: 0, y: 0, width: 402, height: 874 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } } },
      caminho ? React.createElement(CaminhoDaPagina.Provider, { value: caminho }, corpo) : corpo);
    TestRenderer.act(() => { r = TestRenderer.create(arvore); });
    return r.root.findAll(n => typeof n.type !== 'string' && n.props && n.props.style && !Array.isArray(n.props.style) && typeof n.props.style === 'object').map(n => n.props.style);
  };
  it('no desktop: até 640 px, ao centro, sem os 86 do rodapé', () => {
    const e = estilos([{ chave: 'inicio', titulo: 'Início' }]);
    expect(LARGURA_DO_DIALOGO).toBe(640);
    expect(e.some(s => s.maxWidth === 640)).toBe(true);
    expect(e.some(s => s.marginBottom === 86)).toBe(false);
  });
  it('no telemóvel e no tablet: a folha de sempre, a subir do fundo', () => {
    const e = estilos(null);
    expect(e.some(s => s.maxWidth === 640)).toBe(false);
    expect(e.some(s => s.marginBottom === 86)).toBe(true);
  });
});

describe('o Perfil e a Documentação no desktop (1.19.5)', () => {
  const raiz = path.join(__dirname, '..');
  const app = fs.readFileSync(path.join(raiz, 'App.jsx'), 'utf8');
  const perfil = fs.readFileSync(path.join(raiz, 'src/screens/Perfil.jsx'), 'utf8');
  const doc = fs.readFileSync(path.join(raiz, 'src/screens/Documentacao.jsx'), 'utf8');
  it('o Perfil é uma vista só no desktop; no telemóvel continua a folha', () => {
    expect(app).toMatch(/const perfilAberto = isDesktop && perfil;/);
    expect(app).toMatch(/\{perfil && !isDesktop \? <Perfil /);
    expect(app).toMatch(/<Perfil t=\{t\} user=\{user\} comoPagina /);
  });
  it('a página e a folha do Perfil desenham as MESMAS secções', () => {
    for (const n of ['secCasa', 'secAparencia', 'cartaoAspeto', 'secAvisos', 'secApp', 'secApagar', 'folhas']) {
      expect((perfil.match(new RegExp(`\{${n}\}`, 'g')) || []).length).toBe(2);
    }
  });
  it('a Documentação no desktop: abas à esquerda e a largura toda', () => {
    expect(doc).toMatch(/const desk = !!React\.useContext\(CaminhoDaPagina\);/);
    expect(app).toMatch(/largo: true,\s+render: \(\) => <Documentacao/);
  });
  it('o Perfil no desenho calmo (1.20.1): sem cartões na página, e o telemóvel com os de sempre', () => {
    // Um só sítio decide: a `caixa()` é um Card no telemóvel e uma View solta na página.
    expect(perfil).toMatch(/const caixa = \(style, filhos\) => \(comoPagina\s+\? <View [^\n]*\s+: <Card t=\{t\} style=\{style\}>/);
    // Só duas formas de Card no ficheiro: a `caixa()` e a `caixaDePerigo()` —
    // a única caixa da página é a do apagar, com a borda de erro.
    expect((perfil.match(/<Card /g) || []).length).toBe(2);
    expect(perfil).toMatch(/const caixaDePerigo = \(style, filhos\) => \(comoPagina\s+\? <View style=\{\[style, \{ borderWidth: 1, borderColor: t\.state\.err/);
  });
  it('o Perfil numa só coluna (1.20.6, opção B): quem é, aparência, avisos, casa, app, apagar', () => {
    // E a largura toda, como as outras páginas — sem teto próprio (10/12/2026).
    expect(perfil).not.toMatch(/maxWidth: 720/);
    expect(perfil).toMatch(/<View style=\{\{ width: '100%', gap: S\.xl \}\}>[\s\S]*?label="Escolher avatar"[\s\S]*?accessibilityLabel="Terminar sessão"[\s\S]*?\{secAparencia\}\s+\{cartaoAspeto\}\s+\{secAvisos\}\s+\{secCasa\}\s+\{secApp\}\s+\{secApagar\}/);
    expect(perfil).not.toMatch(/<SectionTitle t=\{t\}>Sessão</);
  });
});

describe('o Início do desktop nunca fica com a coluna principal em branco (1.20.1)', () => {
  const fonte = require('fs').readFileSync(require('path').join(__dirname, '../src/desktop/Desktop.jsx'), 'utf8');
  it('sem tarefas de hoje nem nada à espera, a coluna diz porquê', () => {
    // Era assim: com compras na lista, o `nada` era falso, o `Calmo` não vinha,
    // e as duas secções da esquerda escondiam-se por estarem vazias.
    expect(fonte).toMatch(/const principalVazio = !needs\.length && !tarefas\.length;/);
    expect(fonte).toMatch(/\{principalVazio \? \(/);
    expect(fonte).toContain('Nada à sua espera hoje.');
  });
});

describe('o Dinheiro do desktop com o mês no cabeçalho (1.20.2, opção A)', () => {
  const fonte = require('fs').readFileSync(require('path').join(__dirname, '../src/desktop/Desktop.jsx'), 'utf8');
  // Até ao Painel (1.21.0), que nasceu logo a seguir ao Dinheiro.
  const dinheiro = fonte.slice(fonte.indexOf('function DinheiroDesktop'), fonte.indexOf('// ── O Painel ──'));
  it('UM botão do mês, que muda com o estado, só para quem administra', () => {
    expect(dinheiro).toMatch(/\{admin \? \(mesAberto\s+\? <BotaoFantasma t=\{t\} label=\{`Fechar \$\{mes\}`\}[^\n]*\s+: <BotaoFantasma t=\{t\} label=\{`Abrir \$\{mesSeguinte\(mes\)\}`\}/);
  });
  it('sem a secção «Administração» com os dois botões empilhados', () => {
    expect(dinheiro).not.toMatch(/titulo="Administração"/);
  });
  it('a coluna lateral é UMA secção, com o nome do mês', () => {
    expect(dinheiro).toMatch(/lateral=\{[\s\S]*?<Seccao t=\{t\} titulo=\{mes\}\s/);
    expect((dinheiro.match(/<Seccao /g) || []).length).toBe(3);
  });
});

describe('o logotipo no menu lateral (1.20.2)', () => {
  // Desde a 1.53.0 o logotipo vive em `PecasDoMenu.jsx` (`MarcaDoMenu`), que o
  // menu dos adultos e o da criança partilham.
  const fonte = require('fs').readFileSync(require('path').join(__dirname, '../src/desktop/PecasDoMenu.jsx'), 'utf8');
  const casca = require('fs').readFileSync(require('path').join(__dirname, '../src/desktop/Desktop.jsx'), 'utf8');
  it('o menu dos adultos desenha-o', () => {
    const menu = casca.slice(casca.indexOf('function MenuLateral'), casca.indexOf('{NAV.map'));
    expect(menu).toMatch(/<MarcaDoMenu t=\{t\} nomeDaCasa=\{nomeDaCasa\} \/>/);
  });
  it('é o ícone da app, no fundo do ícone e não na cor do esquema', () => {
    const app = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../app.json'), 'utf8'));
    const fundo = fonte.match(/const FUNDO_DO_ICONE = '([^']+)';/);
    expect(fundo).toBeTruthy();
    expect(fundo[1].toLowerCase()).toBe(String(app.expo.backgroundColor || app.expo.splash.backgroundColor).toLowerCase());
    const menu = fonte.slice(fonte.indexOf('export const MarcaDoMenu'));
    expect(menu).toMatch(/backgroundColor: FUNDO_DO_ICONE/);
    expect(menu).toMatch(/<Logotipo size=\{32\} \/>/);
  });
  it('o canto é o do ícone de app (≈ 22 % do lado), não o raio das linhas (1.33.5)', () => {
    const menu = fonte.slice(fonte.indexOf('export const MarcaDoMenu'));
    expect(menu).toMatch(/borderRadius: RAIO_DO_LOGOTIPO, backgroundColor: FUNDO_DO_ICONE/);
    expect(fonte).toMatch(/const RAIO_DO_LOGOTIPO = Math\.round\(LADO_DO_LOGOTIPO \* 0\.22\);/);
    expect(Math.round(40 * 0.22)).toBe(9);
  });
});

describe('a marca de água no desktop (1.20.5)', () => {
  const fonte = require('fs').readFileSync(require('path').join(__dirname, '../src/desktop/Desktop.jsx'), 'utf8');
  it('a MESMA do telemóvel, primeiro filho, atrás do scroll do conteúdo', () => {
    expect(fonte).toMatch(/import \{[^}]*MarcaDeAgua[^}]*\} from '\.\.\/ui';/);
    expect(fonte).toMatch(/<View style=\{\{ flex: 1 \}\}>\s*<MarcaDeAgua t=\{t\} tamanho=\{\d+\} \/>\s*<ScrollView/);
  });
});

// ── O Painel (10/12/2026, 1.21.0) ──────────────────────────────────────────
// O desenho D de `design/dashboard-cinco-desenhos.dc.html`, numa página nova
// entre o Início e o Dinheiro. Só no desktop.
describe('o Painel do desktop (1.22.0, o palco que roda entre as áreas)', () => {
  const fonte = fs.readFileSync(path.join(__dirname, '..', 'src', 'desktop', 'Desktop.jsx'), 'utf8');
  const painel = fonte.slice(fonte.indexOf('// ── O Painel ──'), fonte.indexOf('// ── Tarefas ──'));
  const principal = painel.slice(painel.indexOf('function PainelDesktop'));
  const grafico = fs.readFileSync(path.join(__dirname, '..', 'src', 'desktop', 'GraficoDoRitmo.jsx'), 'utf8');
  const app = fs.readFileSync(path.join(__dirname, '..', 'App.jsx'), 'utf8');

  it('é um item do menu, entre o Início e o Dinheiro, com o ícone próprio', () => {
    expect(fonte).toMatch(/\{ key: 'inicio'[^\n]*\n\s*\{ key: 'painel', label: 'Painel', icone: 'painel' \},\n\s*\{ key: 'dinheiro'/);
    expect(fonte).toMatch(/painel: \(\) => <PainelDesktop \{\.\.\.props\} \/>/);
    expect(fs.readFileSync(path.join(__dirname, '..', 'src', 'Icon.jsx'), 'utf8')).toMatch(/\n  painel: '/);
  });

  it('abaixo dos 1200 px o separador cai no Dinheiro — o telemóvel não tem Painel', () => {
    expect(app).toMatch(/if \(!isDesktop && tab === 'painel'\) setTab\('dinheiro'\);/);
  });

  it('o total dos envelopes é a soma das linhas (spent e budget), nunca um número à parte', () => {
    expect(painel).toMatch(/>Total<\/Text>[\s\S]*?\{EUR\(spent\)\} de \{EUR\(budget\)\}/);
  });

  it('o gráfico só se desenha com despesas DATADAS — sem servidor, uma frase', () => {
    expect(painel).toMatch(/m\.especie === 'despesa'/);
    expect(painel).toMatch(/\{n \? \(\s*<GraficoDoRitmo/);
    expect(painel).toMatch(/O ritmo dia a dia aparece com o servidor da casa ligado/);
  });

  it('sete áreas, ordenadas pela urgência — o palco abre no que precisa de si', () => {
    for (const k of ['dinheiro', 'tarefas', 'saude', 'compras', 'agenda', 'equip', 'cofres']) {
      expect(painel).toMatch(new RegExp(`\\{ k: '${k}'`));
      expect(painel).toMatch(new RegExp(`\\b${k}: Palco\\w+`));
    }
    expect(painel).toMatch(/\.sort\(\(a, b\) => ORDEM_DO_ESTADO\[a\.est\] - ORDEM_DO_ESTADO\[b\.est\]\)/);
  });

  it('a escolha guarda-se pela CHAVE — refazer a ordem não muda a área do palco', () => {
    expect(principal).toMatch(/areas\.findIndex\(a => a\.k === escolha\)/);
    expect(principal).toMatch(/setEscolha\(x\.k\)/);
    expect(principal).toMatch(/setEscolha\(areas\[\(i \+ d \+ areas\.length\) % areas\.length\]\.k\)/);
  });

  it('as setas e os círculos são alvos de 44 (INVARIANTE #5)', () => {
    expect(painel).toMatch(/const Seta = [\s\S]*?width: 44, height: 44/);
    expect(principal).toMatch(/accessibilityRole="tab"[\s\S]*?minHeight: 44/);
  });

  it('a saúde só traz o que ESTE membro pode ver (INVARIANTE #3)', () => {
    expect(painel).toMatch(/consultasProximas\(user\)/);
    expect(painel).toMatch(/receitasAExpirar\(user\)/);
  });

  it('o palco tem uma altura mínima, para os círculos não saltarem', () => {
    expect(principal).toMatch(/minHeight: ALTURA_DO_PALCO/);
  });

  it('o gráfico tem uma série, um eixo, a legenda e a tabela', () => {
    expect((grafico.match(/<Polyline /g) || []).length).toBe(1);
    expect(grafico).toMatch(/strokeDasharray="5 4"/);
    expect(grafico).toMatch(/Gasto acumulado/);
    expect(grafico).toMatch(/'Ver em tabela'/);
    // Cor de objeto gráfico: o `titulo` (3:1 nos doze temas), não o acento.
    expect(grafico).toMatch(/stroke=\{t\.titulo\}/);
  });
});
