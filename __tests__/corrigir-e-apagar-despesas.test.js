/**
 * Corrigir e apagar uma despesa, com a pergunta do e-Fatura (23/12/2026, 1.58.0).
 *
 * Pedido dele: «podem editar-se ou apagar-se despesas mas tem que se alertar o
 * user com a pergunta verifique se já registou no e-Fatura caso contrario os
 * valores apresentados poderão não estar correctos. e deve tambem avisar sempre
 * que se consultarem os valores, podem nao estar correctos». As três escolhas
 * dele, no mesmo dia:
 *
 *  - corrige-se e apaga-se a partir do «Extrato do mês» e do «IRS do ano»;
 *  - a pergunta aparece SÓ nas faturas lidas pelo código (com NIF do emitente);
 *  - o aviso fixo está no topo do «IRS do ano», e só lá.
 *
 * O servidor prova-se em `db/pocketbase/provar-corrigir-despesas.mjs` (anular e
 * recriar, as vistas, a outra casa, a criança). Isto prova os ecrãs.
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
const { StoreProvider, useStore } = require('../src/store');
const { buildTheme } = require('../src/theme');
const { EUR } = require('../src/format');
const EditarDespesa = require('../src/sheets/EditarDespesa').default;
const { PERGUNTA_DO_EFATURA, AVISO_DO_EFATURA } = require('../src/sheets/EditarDespesa');
const ExtractoDoMes = require('../src/sheets/ExtractoDoMes').default;
const IrsDoAno = require('../src/sheets/IrsDoAno').default;
const { AVISO_DOS_VALORES } = require('../src/sheets/IrsDoAno');

const RAIZ = path.join(__dirname, '..');
const ler = (p) => fs.readFileSync(path.join(RAIZ, p), 'utf8');
const semComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/[^\n]*/gm, '');

const comMargens = (filho) => React.createElement(SafeAreaProvider,
  { initialMetrics: { frame: { x: 0, y: 0, width: 412, height: 915 },
                      insets: { top: 47, left: 0, right: 0, bottom: 34 } } }, filho);
const junta = (n) => {
  if (n === null || n === undefined || n === false) return '';
  if (typeof n === 'string' || typeof n === 'number') return String(n);
  if (Array.isArray(n)) return n.map(junta).join(' ');
  return junta(n.children || (n.props && n.props.children) || null);
};
const montar = (Ecra, props) => {
  let r = null, api = null;
  const Sonda = () => { api = useStore(); return null; };
  TestRenderer.act(() => {
    r = TestRenderer.create(comMargens(React.createElement(StoreProvider, null,
      React.createElement(React.Fragment, null,
        React.createElement(Sonda),
        React.createElement(Ecra, props)))));
  });
  return { r, loja: () => api, texto: () => junta(r.toJSON()) };
};
const T = buildTheme(1, false);
const alvo = (r, label) => r.root.findAll(n => typeof n.type === 'string' && n.props
  && n.props.accessibilityLabel === label).pop();
const tocar = (r, label) => {
  const a = alvo(r, label);
  if (!a) throw new Error(`Sem alvo «${label}»`);
  TestRenderer.act(() => { (a.props.onPress || a.props.onClick)(); });
};

const CAFE = { id: 'd-cafe', casa: 'c', envelope: 'e', valor: 4.5, pagador: 'm', descricao: 'Café', data: '2026-08-18', divide_meias: false };
const FATURA = { ...CAFE, id: 'd-fatura', valor: 40, descricao: 'Pingo Doce', divide_meias: true, nif_emitente: '500829993' };

describe('a folha «Despesa»', () => {
  test('os textos são os que ele pediu, em português de Portugal', () => {
    expect(PERGUNTA_DO_EFATURA).toBe('Já registou no e-Fatura?');
    expect(AVISO_DO_EFATURA).toBe('Verifique se já registou esta fatura no e-Fatura. Caso contrário, os valores apresentados poderão não estar corretos.');
  });

  test('abre com os campos e o «Apagar despesa»', () => {
    const { texto } = montar(EditarDespesa, { t: T, linha: CAFE, onClose: () => {} });
    for (const s of ['Despesa', 'Valor', 'Descrição', 'Envelope', 'Quem pagou', 'Dividir a meias', 'Apagar despesa', 'Guardar alterações']) {
      expect(texto()).toContain(s);
    }
    // Sem servidor a loja não sabe que envelope e que pessoa são os ids da
    // linha — e o botão di-lo, em vez de guardar uma cópia com eles vazios.
    expect(texto()).toContain('Escolha o envelope e quem pagou');
  });

  test('⚠ apagar uma despesa à mão pede confirmação, SEM a pergunta do e-Fatura', () => {
    const { r, texto } = montar(EditarDespesa, { t: T, linha: CAFE, onClose: () => {} });
    tocar(r, `Apagar a despesa de ${EUR(4.5)}`);
    expect(texto()).toContain('Apagar a despesa?');
    expect(texto()).toContain('Não se desfaz.');
    expect(texto()).not.toContain(PERGUNTA_DO_EFATURA);
    expect(texto()).not.toContain(AVISO_DO_EFATURA);
  });

  test('⚠ apagar uma FATURA pergunta pelo e-Fatura, e diz o que sai — incluindo a conta entre os dois', () => {
    const { r, texto } = montar(EditarDespesa, { t: T, linha: FATURA, onClose: () => {} });
    tocar(r, `Apagar a despesa de ${EUR(40)}`);
    expect(texto()).toContain(PERGUNTA_DO_EFATURA);
    expect(texto()).toContain(AVISO_DO_EFATURA);
    expect(texto()).toContain('da conta entre os dois');
    // «Voltar» fecha a pergunta e não apaga nada.
    tocar(r, 'Voltar');
    expect(texto()).not.toContain(PERGUNTA_DO_EFATURA);
  });

  test('⚠ guardar pergunta pelo e-Fatura só numa fatura', () => {
    const src = semComentarios(ler('src/sheets/EditarDespesa.jsx'));
    expect(src).toMatch(/const guardar = \(\) => \(antes\.eFatura \? setPergunta\('guardar'\) : fazer\('guardar'\)\)/);
    expect(src).toMatch(/pergunta === 'guardar'[\s\S]{0,120}title=\{PERGUNTA_DO_EFATURA\} message=\{AVISO_DO_EFATURA\}/);
  });

  test('sem servidor a loja diz porquê, e não finge que corrigiu', async () => {
    const { loja } = montar(EditarDespesa, { t: T, linha: CAFE, onClose: () => {} });
    expect(await loja().corrigirDespesa(CAFE, { valor: 5, envelope: 'Mercearia', pagador: 'Rita' })).toBe('Sem ligação ao servidor da casa.');
    expect(await loja().apagarDespesa(CAFE)).toBe('Sem ligação ao servidor da casa.');
  });

  test('⚠ a loja não escreve um total: corrige pela camada do servidor e relê a casa', () => {
    const src = semComentarios(ler('src/store.jsx'));
    const corpo = src.slice(src.indexOf('const corrigirDespesa = async'), src.indexOf('const despesaParaAFolha ='));
    expect(corpo).toMatch(/sync\.corrigirDespesa\(/);
    expect(corpo).toMatch(/await lerDoServidor\(\)/);
    expect(corpo).not.toMatch(/registered:|gastoLocal:|partilhasPagas:/);
  });
});

describe('de onde se abre', () => {
  const extracto = {
    inicio: '2026-08-01', nome: 'agosto de 2026', aberto: true, entrou: 3000, saiu: 44.5, sobrou: 2955.5,
    movimentos: [
      { chave: 'despesa:d-fatura', especie: 'despesa', data: 'd2026-08-18', quem: 'Rita', titulo: 'Pingo Doce', detalhe: 'Mercearia', valor: -40, saldo: 2960, linha: FATURA },
      { chave: 'cofre:x', especie: 'cofre', data: 'd2026-08-18', quem: 'Rita', titulo: 'Semanada', detalhe: 'Cofre · Léo', valor: -4.5, saldo: 2955.5 },
    ],
  };

  test('⚠ no extrato, tocar numa despesa abre a folha; um movimento do cofre não se toca', () => {
    const { r, texto } = montar(ExtractoDoMes, { t: T, extractos: [extracto], user: 'Rita', onClose: () => {} });
    expect(texto()).toContain('Toque numa despesa para a corrigir ou apagar.');
    expect(alvo(r, `Semanada, ${EUR(4.5)}. Corrigir ou apagar`)).toBeUndefined();
    tocar(r, `Pingo Doce, ${EUR(40)}. Corrigir ou apagar`);
    expect(texto()).toContain('Corrigir ou apagar o que já foi lançado');
  });

  test('o movimento de despesa do extrato traz a linha crua', () => {
    const src = semComentarios(ler('src/extracto-do-mes.js'));
    expect(src).toMatch(/especie: 'despesa',[\s\S]{0,700}linha: d,/);
  });

  test('⚠ no IRS do ano, o aviso fixo está no topo — antes do ano e de qualquer número, mesmo a carregar', () => {
    expect(AVISO_DOS_VALORES).toBe('Estes valores podem não estar corretos: confirme-os no e-Fatura, que é onde contam.');
    const { texto } = montar(IrsDoAno, { t: T, onClose: () => {} });
    const tx = texto();
    expect(tx).toContain(AVISO_DOS_VALORES);
    expect(tx.indexOf(AVISO_DOS_VALORES)).toBeLessThan(tx.indexOf('A ler as faturas do ano'));
  });

  test('⚠ no IRS, a caixa do e-Fatura e a fatura são dois alvos LADO A LADO, nunca um dentro do outro', () => {
    const src = semComentarios(ler('src/sheets/IrsDoAno.jsx'));
    const corpo = src.slice(src.indexOf('const linhaDaFatura'), src.indexOf('const linhaDaPessoa'));
    // A caixa fecha antes de a fatura abrir.
    const fimDaCaixa = corpo.indexOf('</Pressable>');
    const inicioDaFatura = corpo.indexOf('onPress={() => setACorrigir(f.linha)}');
    expect(fimDaCaixa).toBeGreaterThan(0);
    expect(inicioDaFatura).toBeGreaterThan(fimDaCaixa);
    // E só as do servidor se tocam.
    expect(corpo).toMatch(/disabled=\{!f\.linha\}/);
  });
});
