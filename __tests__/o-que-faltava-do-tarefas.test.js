// O que faltava das listas antigas do TAREFAS (23/12/2026): «Outra loja…» na
// folha «Onde», o rendimento na folha do envelope, e a folha de arranque
// depois de Começar de Zero. E os dois defeitos que se encontraram a caminho.
const fs = require('fs');
const path = require('path');
const React = require('react');
const TestRenderer = require('react-test-renderer');

const { StoreProvider, useStore, DEMO, BLANK } = require('../src/store');

const RAIZ = path.join(__dirname, '..');
const ler = (p) => fs.readFileSync(path.join(RAIZ, p), 'utf8');

const montar = () => {
  let api = null;
  const Sonda = () => { api = useStore(); return null; };
  TestRenderer.act(() => { TestRenderer.create(React.createElement(StoreProvider, null, React.createElement(Sonda))); });
  return () => api;
};
const agir = (f) => { let r; TestRenderer.act(() => { r = f(); }); return r; };

describe('«Outra loja…» na folha «Onde»', () => {
  test('a folha tem a linha, e ela abre a «Nova Loja» marcada para a ida', () => {
    const c = ler('src/screens/ComoFazemosCompras.jsx');
    expect(c).toMatch(/<AddButton t=\{t\} label="outra loja…" onPress=\{outraLoja\} \/>/);
    expect(c).toMatch(/const outraLoja = \(\) => \{[^}]*setLojaParaAIda\(true\); setFolha\('loja'\)/);
    expect(c).toMatch(/\} else if \(lojaParaAIda\) \{\s*escolherLojaNova\(n\);/);
  });

  test('sem servidor, a loja nova entra na casa e fica a desta ida', () => {
    const st = montar();
    agir(() => st().escolherLojaNova('Mercado de Campo de Ourique'));
    expect(st().s.stores).toContain('Mercado de Campo de Ourique');
    expect(st().lojaDoPlano()).toBe('Mercado de Campo de Ourique');
  });

  test('uma loja que já existe não se duplica — escolhe-se', () => {
    const st = montar();
    const antes = st().s.stores.slice();
    agir(() => st().escolherLojaNova(antes[0]));
    expect(st().s.stores).toEqual(antes);
    expect(st().lojaDoPlano()).toBe(antes[0]);
  });

  test('⚠ a ida sobe com a loja pelo NOME — `stores[nome]` era `undefined` e apagava-a', () => {
    const c = ler('src/store.jsx');
    expect(c).not.toMatch(/loja: daLoja\(\(s\.stores \|\| \[\]\)\[campos\.store\]\)/);
    expect(c).toMatch(/const nomeDaLoja = typeof campos\.store === 'number' \? \(s\.stores \|\| \[\]\)\[campos\.store\] : campos\.store;/);
    // E a loja nova só sobe com a ida DEPOIS de ter id no servidor.
    expect(c).toMatch(/if \(id\) mudarPlanoDeCompras\(\{ store: n \}, \{ lojaNoServidor: id \}\);/);
  });
});

describe('o rendimento na folha do envelope', () => {
  const g = ler('src/screens/Gestao.jsx');

  test('a linha do protótipo, e o aviso quando passa do rendimento', () => {
    expect(g).toContain('`Rendimento ${EUR(contaDoRendimento.rendimento)} · atribuído ${EUR(contaDoRendimento.atribuido)} · sobra ${EUR(contaDoRendimento.sobra)} para as metas.`');
    expect(g).toContain('`Fica ${EUR(-contaDoRendimento.sobra)} acima do rendimento de ${EUR(contaDoRendimento.rendimento)}. Reduza outro envelope antes de subir este.`');
  });

  test('subir para lá do rendimento não se grava; baixar grava-se sempre', () => {
    expect(g).toMatch(/if \(contaDoRendimento && contaDoRendimento\.sobra < 0 && contaDoRendimento\.sobe\) \{/);
  });

  test('⚠ a folha abre com o limite BASE — o movido este mês não se soma duas vezes', () => {
    expect(g).toMatch(/setLimitInput\(String\(env\.limit - \(\(s\.envMove \|\| \{\}\)\[env\.name\] \|\| 0\)\)\);/);
    expect(g).not.toMatch(/setLimitInput\(String\(env\.limit\)\);/);
  });
});

describe('a folha de arranque depois de Começar de Zero', () => {
  test('a casa de demonstração não a mostra; a casa nova sim', () => {
    expect(DEMO().arranquePorFazer).toBe(false);
    expect(BLANK().arranquePorFazer).toBe(true);
  });

  test('Começar de Zero arma-a', () => {
    const st = montar();
    expect(st().s.arranquePorFazer).toBe(false);
    agir(() => st().startBlank());
    expect(st().s.arranquePorFazer).toBe(true);
  });

  test('a App mostra-a a quem administra, e os envelopes abrem a Gestão na aba deles', () => {
    const a = ler('App.jsx');
    expect(a).toMatch(/\{s\.arranquePorFazer && user && isAdmin\(user\) \? \(\s*<ArranqueDaCasa/);
    expect(a).toMatch(/setGestao\('envelopes'\)/);
    expect(ler('src/screens/Gestao.jsx')).toMatch(/useState\(abaInicial \|\| 'orcamento'\)/);
  });

  test('os quatro passos e os dois botões do protótipo', () => {
    const f = ler('src/sheets/ArranqueDaCasa.jsx');
    for (const p of ['Dar nome à casa', 'Convidar o outro adulto', 'Criar os perfis das crianças', 'Definir os envelopes do mês']) {
      expect(f).toContain(`'${p}'`);
    }
    expect(f).toContain('label="Definir os envelopes agora"');
    expect(f).toContain("temNome ? 'Concluir e entrar' : 'Fazer isto depois'");
  });
});

// 1.45.0, opção B de design/o-que-falta-decidir.dc.html: a linha do envelope
// continua NÃO tocável (o «Reforçar» é o alvo dentro dela, erro #6); a porta
// para os limites é uma ação à parte, só para quem administra.
describe('alterar os limites a partir do Dinheiro', () => {
  test('no telemóvel: um AddButton por visual, só ao administrador, que abre a aba dos envelopes', () => {
    const d = ler('src/screens/Dinheiro.jsx');
    // Na lista sem mosaico o contentor não tem gap: os dois tracejados ficavam
    // colados (medido a 402), e o segundo leva 8 por cima.
    const portas = d.match(/\{admin && onGestao \? (?:<View style=\{\{ marginTop: S\.sm \}\}>)?<AddButton t=\{t\} label="alterar os limites" onPress=\{\(\) => onGestao\('envelopes'\)\} \/>(?:<\/View>)? : null\}/g) || [];
    expect(portas).toHaveLength(2);
  });

  test('no computador: a ação da secção Envelopes', () => {
    const d = ler('src/desktop/Desktop.jsx');
    expect(d).toMatch(/function DinheiroDesktop\(\{ t, user, onEquip, onGestao, pedirNoEcra \}\)/);
    expect(d).toMatch(/acao=\{admin && onGestao \? <Ligacao t=\{t\} label="Alterar os limites" onPress=\{\(\) => onGestao\('envelopes'\)\} \/> : null\}/);
  });

  test('a App liga as duas portas à Gestão, fechando o que estiver aberto', () => {
    const a = ler('App.jsx');
    const ligacoes = a.match(/onGestao=\{\(aba\) => \{ fecharVistas\(\); setGestao\(aba \|\| true\); \}\}/g) || [];
    expect(ligacoes).toHaveLength(2);
  });
});
