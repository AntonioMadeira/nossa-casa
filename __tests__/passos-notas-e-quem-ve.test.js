/**
 * Os passos, as notas e «quem vê» de uma tarefa (10/12/2026).
 *
 * «As tarefas podem ter subtarefas e notas para escrever o que quisermos.
 * Também devem poder ser partilhadas apenas para a pessoa, para a casa ou
 * escolher individualmente.» Opção A de
 * `design/tarefas-subtarefas-notas-partilha.dc.html`.
 *
 * O que pesa é o servidor: quem fica fora de uma tarefa «escolher» NÃO A
 * RECEBE (INVARIANTE #3). Isso prova-se a correr em
 * `db/pocketbase/provar-escolher-quem-ve.mjs`, contra um PocketBase; aqui
 * confere-se que o que foi provado está nos TRÊS sítios que constroem a base
 * — o `criar-colecoes`, o `acrescentar-campos` e a migração —, que o cliente
 * lê e escreve os campos novos, e que as folhas se desenham.
 */
const fs = require('fs');
const path = require('path');
const React = require('react');
const TestRenderer = require('react-test-renderer');

jest.mock('../src/pocketbase', () => ({
  estaLigado: () => false,
  ligado: false,
  auth: { valida: () => false, membro: () => null,
    provedores: async () => ({ alcancavel: false, semServidor: true, lista: [] }) },
  ler: {}, escrever: {},
  google: { disponivel: () => false, porLigar: () => false, verificar: async () => false },
  sessaoPronta: async () => false,
}));

const raiz = path.join(__dirname, '..');
const ler = (f) => fs.readFileSync(path.join(raiz, f), 'utf8');
const cria = ler('db/pocketbase/criar-colecoes.mjs');
const acresc = ler('db/pocketbase/acrescentar-campos.mjs');
const MIGRACAO = 'db/pocketbase/pb_migrations/1793200000_tarefas_passos_notas_quem_ve.js';

const constante = (txt, nome) => (txt.match(new RegExp(`const ${nome} = '([^']*)';`)) || [])[1];

describe('o servidor: os três sítios que constroem a base', () => {
  it('o `criar-colecoes` declara os campos novos das tarefas', () => {
    expect(cria).toMatch(/sel\('visibilidade', \['familia', 'so-eu', 'escolher'\]\)/);
    expect(cria).toMatch(/rel\('ve', ids\.membros, \{ maxSelect: 20 \}\)/);
    expect(cria).toMatch(/json\('passos', \{ maxSize: 20000 \}\)/);
    expect(cria).toMatch(/txt\('notas', \{ max: 5000 \}\)/);
  });

  it('e o `acrescentar-campos` também — um campo novo precisa dos DOIS sítios', () => {
    expect(acresc).toMatch(/\['tarefas', 'visibilidade', \{[^\]]*values: \['familia', 'so-eu', 'escolher'\]/);
    expect(acresc).toMatch(/\['tarefas', 've', \{ type: 'relation', alvo: 'membros', maxSelect: 20/);
    expect(acresc).toMatch(/\['tarefas', 'passos', \{ type: 'json'/);
    expect(acresc).toMatch(/\['tarefas', 'notas', \{ type: 'text'/);
  });

  it('⚠ as condições de quem vê são as MESMAS nos dois ficheiros', () => {
    for (const nome of ['VE_A_TAREFA', 'VE_O_REGISTO', 'VE_ANCORADO', 'VE_ANCORADO_NO_CORPO']) {
      expect(constante(cria, nome)).toBeTruthy();
      expect(constante(acresc, nome)).toBe(constante(cria, nome));
    }
  });

  it('⚠ ler, alterar e apagar uma tarefa «escolher» exige estar na lista, tê-la criado ou fazê-la', () => {
    expect(constante(cria, 'VE_A_TAREFA')).toBe(
      '(visibilidade != "escolher" || autor = @request.auth.id || atribuido_a = @request.auth.id || ve.id ?= @request.auth.id)');
    for (const txt of [cria, acresc]) {
      for (const regra of ['listRule', 'viewRule', 'updateRule', 'deleteRule']) {
        const linha = txt.split('\n').find(l => l.includes(`${regra}: \`\${DA_CASA} && `) && l.includes('${VE_A_TAREFA}'));
        expect(linha).toBeTruthy();
      }
    }
  });

  it('⚠ ao ALTERAR, a âncora da lista lê o CORPO — os campos simples são os da linha guardada', () => {
    // A primeira versão ancorava o `ve` guardado: a Rita punha alguém de outra
    // casa na lista ao alterar, e passava. Foi a prova a correr que o apanhou.
    expect(constante(cria, 'VE_ANCORADO_NO_CORPO')).toMatch(/@request\.body\.ve\.casa = @request\.auth\.casa/);
    for (const txt of [cria, acresc]) {
      const update = txt.split('\n').find(l => l.includes('updateRule') && l.includes('${VE_A_TAREFA}'));
      expect(update).toContain('${VE_ANCORADO_NO_CORPO}');
    }
  });

  it('⚠ e quem não criou a tarefa não a torna «da casa» — era a outra porta, a mesma prova a apanhou', () => {
    for (const txt of [cria, acresc]) {
      expect(txt).toContain('(@request.body.visibilidade = "familia" && visibilidade != "escolher")');
    }
  });

  it('o registo de uma tarefa «escolher» segue a tarefa, nas cinco regras', () => {
    const bloco = cria.slice(cria.indexOf("name: 'tarefas_feitas', type: 'base'"));
    const regras = bloco.slice(0, bloco.indexOf('\n});')).split('\n').filter(l => /^\s+(list|view|create|update|delete)Rule:/.test(l));
    expect(regras).toHaveLength(5);
    for (const r of regras) expect(r).toContain('${VE_O_REGISTO}');
  });

  it('a migração leva o servidor que já anda ao mesmo sítio', () => {
    const m = ler(MIGRACAO);
    expect(m).toContain("vis.values.indexOf('escolher') < 0");
    expect(m).toMatch(/name: 've', collectionId: membros\.id, maxSelect: 20/);
    expect(m).toContain("name: 'passos'");
    expect(m).toContain("name: 'notas'");
    expect(m).toContain('@request.body.ve.casa = @request.auth.casa');
    expect(m).toContain('visibilidade != \\"escolher\\")');
  });

  it('a prova a correr existe, e o `ve` é uma relação vigiada', () => {
    expect(fs.existsSync(path.join(raiz, 'db/pocketbase/provar-escolher-quem-ve.mjs'))).toBe(true);
    expect(ler('db/pocketbase/provar-relacoes-ancoradas.mjs')).toMatch(/\['tarefas', 've',/);
  });
});

describe('o cliente lê e escreve os campos novos', () => {
  const sync = require('../src/sync');

  it('«escolher» é uma visibilidade — e o desconhecido continua a ser «familia»', () => {
    expect(sync.visibilidadeDaTarefa('escolher')).toBe('escolher');
    expect(sync.visibilidadeDaTarefa('so-eu')).toBe('so-eu');
    expect(sync.visibilidadeDaTarefa('outra')).toBe('familia');
    expect(sync.visibilidadeDaTarefa(undefined)).toBe('familia');
  });

  it('um passo sem texto não é um passo', () => {
    expect(sync.passosDaTarefa(null)).toEqual([]);
    expect(sync.passosDaTarefa([{ t: '  Bolo ', feito: 1 }, { t: '' }, null, { feito: true }]))
      .toEqual([{ t: 'Bolo', feito: true }]);
  });

  it('a descida traz os passos, as notas e os NOMES de quem vê', () => {
    const fonte = ler('src/sync.js');
    expect(fonte).toContain('passos: passosDaTarefa(t.passos),');
    expect(fonte).toContain("notas: t.notas || '',");
    expect(fonte).toContain('ve: (t.ve || []).map(id => nomeDoMembro[id]).filter(Boolean),');
  });

  it('a subida leva os três, ao criar e ao alterar', () => {
    const fonte = ler('src/sync.js');
    const criar = fonte.slice(fonte.indexOf('export async function tarefaDaCasa'), fonte.indexOf('export async function alterarTarefa'));
    expect(criar).toMatch(/passos: passosDaTarefa\(passos\)/);
    expect(criar).toMatch(/notas: String\(notas/);
    expect(criar).toMatch(/ve: visibilidadeDaTarefa\(visibilidade\) === 'escolher'/);
    const alterar = fonte.slice(fonte.indexOf('export async function alterarTarefa'));
    expect(alterar).toMatch(/if \('passos' in campos\)/);
    expect(alterar).toMatch(/if \('notas' in campos\)/);
    expect(alterar).toMatch(/if \('ve' in campos\)/);
  });
});

describe('a loja', () => {
  const { StoreProvider, useStore } = require('../src/store');
  const comLoja = (fn) => {
    let st = null;
    const Apanha = () => { st = useStore(); return null; };
    let arvore;
    TestRenderer.act(() => { arvore = TestRenderer.create(
      React.createElement(StoreProvider, null, React.createElement(Apanha))); });
    TestRenderer.act(() => fn(() => st));
    const fim = st;
    TestRenderer.act(() => arvore.unmount());
    return fim;
  };

  it('uma tarefa «escolher» guarda a lista com quem a criou, os passos e as notas', () => {
    let id;
    const st = comLoja((loja) => {
      id = loja().criarTarefa({ title: 'Festa da Mia', who: 'Rita', recur: 'Uma vez', pts: 0, urg: 1,
        vis: 'escolher', ve: ['Tomás'], by: 'Rita',
        passos: [{ t: 'Bolo', feito: false }, { t: '' }], notas: 'Sem glúten' });
    });
    const tarefa = st.allTasks().find(x => x.id === id);
    expect(tarefa.vis).toBe('escolher');
    expect(tarefa.ve).toEqual(['Rita', 'Tomás']);
    expect(tarefa.passos).toEqual([{ t: 'Bolo', feito: false }]);
    expect(tarefa.notas).toBe('Sem glúten');
  });

  it('⚠ e o título não vai para o registo da casa — o registo lê-o quem ficou de fora', () => {
    const st = comLoja((loja) => {
      loja().criarTarefa({ title: 'Prenda surpresa', who: 'Rita', recur: 'Uma vez', pts: 0, urg: 1,
        vis: 'escolher', ve: ['Tomás'], by: 'Rita' });
    });
    expect(JSON.stringify(st.s.registo || [])).not.toContain('Prenda surpresa');
  });

  it('uma tarefa da casa não leva lista', () => {
    let id;
    const st = comLoja((loja) => {
      id = loja().criarTarefa({ title: 'Lixo', who: 'Léo', recur: 'Uma vez', pts: 0, urg: 1,
        vis: 'familia', ve: ['Tomás'], by: 'Rita' });
    });
    expect(st.allTasks().find(x => x.id === id).ve).toEqual([]);
  });
});

describe('as folhas', () => {
  const { buildTheme } = require('../src/theme');
  const { Passos, Notas, QuemVe, contaDosPassos } = require('../src/sheets/PartesDaTarefa');
  const t = buildTheme(0, false);
  const textos = (n) => {
    if (n === null || n === undefined) return '';
    if (typeof n === 'string') return n;
    if (Array.isArray(n)) return n.map(textos).join(' ');
    return textos(n.children || null);
  };
  const desenhar = (el) => {
    let a;
    TestRenderer.act(() => { a = TestRenderer.create(el); });
    return a;
  };

  it('o «2/5» da linha, e nada sem passos', () => {
    expect(contaDosPassos([{ t: 'a', feito: true }, { t: 'b', feito: false }])).toBe('1/2');
    expect(contaDosPassos([])).toBeNull();
    expect(contaDosPassos(undefined)).toBeNull();
  });

  it('os passos dizem quantos estão feitos, e tocar num marca-o', () => {
    const mudou = jest.fn();
    const a = desenhar(React.createElement(Passos, { t, onMudar: mudou,
      passos: [{ t: 'Bolo', feito: true }, { t: 'Convites', feito: false }] }));
    expect(textos(a.toJSON())).toContain('Passos · 1 de 2');
    const caixa = a.root.findAll(n => n.props.accessibilityRole === 'checkbox' && n.props.accessibilityLabel === 'Convites')[0];
    TestRenderer.act(() => caixa.props.onPress());
    expect(mudou).toHaveBeenCalledWith([{ t: 'Bolo', feito: true }, { t: 'Convites', feito: true }]);
  });

  it('acrescentar um passo junta-o no fim, por marcar', () => {
    const mudou = jest.fn();
    const a = desenhar(React.createElement(Passos, { t, onMudar: mudou, passos: [] }));
    const campo = a.root.findAll(n => n.props.accessibilityLabel === 'Acrescentar um passo' && n.props.onChangeText)[0];
    TestRenderer.act(() => campo.props.onChangeText('  Balões  '));
    TestRenderer.act(() => campo.props.onSubmitEditing());
    expect(mudou).toHaveBeenCalledWith([{ t: 'Balões', feito: false }]);
  });

  it('as notas desenham-se com o que lá está', () => {
    const a = desenhar(React.createElement(Notas, { t, valor: 'Sem glúten', onMudar: () => {} }));
    const campo = a.root.findAll(n => n.props.accessibilityLabel === 'Notas da tarefa' && n.props.multiline)[0];
    expect(campo.props.value).toBe('Sem glúten');
  });

  it('«Escolher» mostra quem está na lista e diz que mais ninguém a recebe', () => {
    const a = desenhar(React.createElement(QuemVe, { t, vis: 'escolher', ve: ['Rita', 'Tomás'], user: 'Rita',
      quemFaz: 'Léo', membros: ['Rita', 'Tomás', 'Léo'], MEMBERS: {}, onMudar: () => {} }));
    const txt = textos(a.toJSON());
    expect(txt).toContain('Tomás');
    // Quem faz já não se nomeia aqui (11/12/2026): escolhe-se depois, entre quem vê.
    expect(txt).toContain('Veem-na quem a criou e o Tomás. Mais ninguém a recebe.');
    expect(txt).not.toMatch(/Veem-na si/);
  });

  it('⚠ «Só eu» não se escolhe quando não se pode privar', () => {
    const mudou = jest.fn();
    const a = desenhar(React.createElement(QuemVe, { t, vis: 'familia', user: 'Rita', podePrivar: false,
      membros: ['Rita', 'Tomás'], onMudar: mudou }));
    const soEu = a.root.findAll(n => n.props.accessibilityLabel === 'Só eu' && n.props.onPress)[0];
    TestRenderer.act(() => soEu.props.onPress());
    expect(mudou).not.toHaveBeenCalled();
    const escolher = a.root.findAll(n => n.props.accessibilityLabel === 'Escolher' && n.props.onPress)[0];
    TestRenderer.act(() => escolher.props.onPress());
    expect(mudou).toHaveBeenCalledWith({ vis: 'escolher', ve: [] });
  });
});


describe('«Quem Vê» primeiro, e «Quem Faz» escolhe-se entre quem vê (1.23.1)', () => {
  const { buildTheme } = require('../src/theme');
  const { QuemVe, podemFazer } = require('../src/sheets/PartesDaTarefa');
  const t = buildTheme(0, false);
  const CASA = ['Rita', 'Tomás', 'Léo', 'Avó'];

  const desenhar = (mudou, props = {}) => {
    let a;
    TestRenderer.act(() => { a = TestRenderer.create(React.createElement(QuemVe, { t, vis: 'escolher',
      ve: ['Rita', 'Tomás'], user: 'Rita', membros: CASA, MEMBERS: {}, onMudar: mudou, ...props })); });
    return a;
  };
  // Uma por rótulo: o componente e o que ele desenha aparecem os dois na árvore.
  const bolas = (a) => a.root.findAll(n => n.props.accessibilityRole === 'checkbox' && n.props.accessibilityState)
    .filter((n, i, todos) => todos.findIndex(m => m.props.accessibilityLabel === n.props.accessibilityLabel) === i);

  it('⚠ a frase diz «quem a criou» e os nomes com artigo — nunca «Veem-na si» (1.23.2)', () => {
    const { listaComArtigo } = require('../src/sheets/PartesDaTarefa');
    const M = { 'Mia': { fem: true }, 'Tomás': {} };
    expect(listaComArtigo(['Tomás'], M)).toBe(' e o Tomás');
    expect(listaComArtigo(['Tomás', 'Mia'], M)).toBe(', o Tomás e a Mia');
    expect(listaComArtigo(['Mia', 'Tomás', 'Léo'], M)).toBe(', a Mia, o Tomás e o Léo');
    const a = desenhar(() => {}, { ve: ['Rita'] });
    expect(JSON.stringify(a.toJSON())).toContain('Só a vê quem a criou. Mais ninguém a recebe.');
  });

  it('quem pode fazer é quem vê', () => {
    expect(podemFazer({ vis: 'so-eu', ve: [], autor: 'Rita', membros: CASA })).toEqual(['Rita']);
    expect(podemFazer({ vis: 'escolher', ve: ['Léo'], autor: 'Rita', membros: CASA })).toEqual(['Rita', 'Léo']);
    expect(podemFazer({ vis: 'familia', ve: [], autor: 'Rita', membros: CASA })).toEqual(CASA);
  });

  it('as bolas do «Quem Faz», uma por pessoa da casa; só quem criou está preso', () => {
    expect(bolas(desenhar(() => {})).map(n => [n.props.accessibilityLabel,
      n.props.accessibilityState.checked, !!n.props.accessibilityState.disabled])).toEqual([
      ['Rita vê sempre', true, true], ['Tomás vê esta tarefa', true, false],
      ['Léo vê esta tarefa', false, false], ['Avó vê esta tarefa', false, false],
    ]);
  });

  it('tocar liga ou desliga — e quem criou não vai na lista que se grava', () => {
    const mudou = jest.fn();
    const a = desenhar(mudou);
    const por = (r) => bolas(a).find(n => n.props.accessibilityLabel === r);
    TestRenderer.act(() => por('Avó vê esta tarefa').props.onPress());
    expect(mudou).toHaveBeenLastCalledWith({ vis: 'escolher', ve: ['Tomás', 'Avó'] });
    TestRenderer.act(() => por('Tomás vê esta tarefa').props.onPress());
    expect(mudou).toHaveBeenLastCalledWith({ vis: 'escolher', ve: [] });
    expect(por('Rita vê sempre').props.onPress).toBeUndefined();
  });

  it('por escolher, nenhum segmento está escolhido e a frase diz o que vem a seguir', () => {
    const a = desenhar(() => {}, { vis: null, ve: [] });
    const txt = JSON.stringify(a.toJSON());
    expect(txt).toContain('Quem a faz escolhe-se a seguir, entre quem a vê.');
    expect(bolas(a)).toHaveLength(0);
  });

  it('⚠ nas duas folhas, «Quem Vê» vem ANTES de «Quem Faz», e o «Quem Faz» só oferece quem vê', () => {
    for (const f of ['src/sheets/NovaTarefa.jsx', 'src/screens/Tarefas.jsx']) {
      const fonte = ler(f);
      const faz = fonte.indexOf('<SectionTitle t={t}>Quem Faz</SectionTitle>');
      const ve = fonte.indexOf('<QuemVe ');
      expect(ve).toBeGreaterThan(0);
      expect(faz).toBeGreaterThan(ve);
      expect(fonte.slice(faz, faz + 900)).toMatch(/membros=\{(quemPode|podemFazer\()/);
    }
  });

  it('⚠ a Nova Tarefa começa sem quem vê, sem «Quem Faz», e não se guarda assim', () => {
    const fonte = ler('src/sheets/NovaTarefa.jsx');
    expect(fonte).toMatch(/\n\s+vis: null,/);
    expect(fonte).toMatch(/\{form\.vis \? \(\s*<>\s*<SectionTitle t=\{t\}>Quem Faz<\/SectionTitle>/);
    expect(fonte).toContain('const canSave = !!form.title.trim() && !!form.vis;');
  });
});

// Para o guarda `ecras-que-nunca-eram-desenhados`, que procura o caminho do
// módulo entre aspas simples: '../src/sheets/PartesDaTarefa'.
