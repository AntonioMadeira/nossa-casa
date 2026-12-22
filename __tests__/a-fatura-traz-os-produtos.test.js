// As linhas de uma fatura de supermercado (21/12/2026): ler, reconhecer, e
// avisar quando outra loja vendeu o mesmo mais barato.
//
// «avança com os três montes» — o desenho B de design/fatura-com-produtos.dc.html.
// «se encontrar o mesmo produto ou semelhante mais barato em alguma outra loja
// tem de me avisar».

import {
  linhasDaFatura, somaDasLinhas, diferencaDoTotal, reconhecer, parecenca,
  maisBaratoNoutraLoja, prepararLinhas, resumoDoMaisBarato, cadeiaDoNif, nomeSugerido, aplicarConfirmacao,
} from '../src/fatura-linhas';
import { chaveDoArtigo } from '../src/precos';

const FATURA = [
  'CONTINENTE',
  'Fatura simplificada FS 0123/45678',
  'NIF 502011475',
  'IOG NAT PACK4 1,29 C',
  'LEITE MG UHT 1L',
  '6 X 0,79 4,74 A',
  'BANANA',
  '0,935 kg X 1,19 €/kg 1,11',
  'SACO PLASTICO 0,10',
  'Ovos caixa 12 2,49',
  'DESCONTO CARTAO CONTINENTE -0,50',
  'SUBTOTAL 9,23',
  'TOTAL 9,23',
  'IVA 6% 0,52',
  'MULTIBANCO 9,23',
];

describe('ler as linhas', () => {
  const linhas = linhasDaFatura(FATURA);

  test('cada produto, com o seu valor, e nada dos cabeçalhos nem dos totais', () => {
    expect(linhas.map(l => [l.lido, l.valor])).toEqual([
      ['IOG NAT PACK4', 1.29],
      ['LEITE MG UHT 1L', 4.74],
      ['BANANA', 1.11],
      ['SACO PLASTICO', 0.10],
      ['Ovos caixa 12', 2.49],
      ['DESCONTO CARTAO CONTINENTE', -0.50],
    ]);
  });

  test('a quantidade e o preço da unidade, mesmo na linha de baixo', () => {
    const leite = linhas.find(l => l.lido.startsWith('LEITE'));
    expect([leite.quantidade, leite.unidade, leite.unitario]).toEqual([6, 'un', 0.79]);
    const banana = linhas.find(l => l.lido === 'BANANA');
    expect([banana.quantidade, banana.unidade, banana.unitario]).toEqual([0.935, 'kg', 1.19]);
  });

  test('o desconto é negativo, e a soma bate com o total do código', () => {
    expect(linhas.find(l => l.tipo === 'desconto').valor).toBe(-0.5);
    expect(somaDasLinhas(linhas)).toBe(9.23);
    expect(diferencaDoTotal(linhas, 9.23)).toBe(0);
    expect(diferencaDoTotal(linhas.slice(1), 9.23)).toBe(1.29);
  });

  test('o texto em bloco lê-se como as linhas separadas', () => {
    expect(linhasDaFatura(FATURA.join('\n'))).toEqual(linhas);
  });

  test('nada depois do TOTAL: o quadro do IVA não é uma compra', () => {
    expect(linhasDaFatura([...FATURA, 'PAO DE FORMA 1,99']).length).toBe(linhas.length);
  });
});

describe('reconhecer', () => {
  const produtos = [
    { nome: 'Iogurte natural', corredor: 'Frescos', lidos: [{ nif: '502011475', texto: 'IOG NAT PACK4' }] },
    { nome: 'Leite meio-gordo', corredor: 'Frescos', lidos: [{ nif: '503340855', texto: 'LEITE MG UHT 1L' }] },
    { nome: 'PILHAS AA', ignorar: true, lidos: [{ nif: '502011475', texto: 'PILHAS AA' }] },
    { nome: 'Banana da Madeira', corredor: 'Fruta', lidos: [] },
  ];

  test('o que a casa já disse nesta loja é Reconhecido', () => {
    expect(reconhecer({ lido: 'Iog. Nat. Pack4' }, '502011475', produtos))
      .toEqual({ estado: 'ligado', produto: 'Iogurte natural', corredor: 'Frescos' });
  });

  test('a mesma escrita, vista noutra loja, também serve', () => {
    expect(reconhecer({ lido: 'LEITE MG UHT 1L' }, '502011475', produtos).produto).toBe('Leite meio-gordo');
  });

  test('o que a casa ignorou volta ignorado; um saco é ignorado à partida', () => {
    expect(reconhecer({ lido: 'PILHAS AA' }, '502011475', produtos).estado).toBe('ignorado');
    expect(reconhecer({ lido: 'SACO PLASTICO' }, '502011475', produtos).estado).toBe('ignorado');
  });

  test('um nome parecido vem proposto; um desconhecido é Novo e SEM corredor', () => {
    expect(reconhecer({ lido: 'BANANA MADEIRA' }, '502011475', produtos))
      .toEqual({ estado: 'novo', produto: 'Banana da Madeira', corredor: 'Fruta', parecido: true });
    // ⚠ «A APP NÃO ADIVINHA» — o corredor de um produto novo fica por escolher.
    expect(reconhecer({ lido: 'QUEIJO FLAMENGO FATIAS' }, '502011475', produtos))
      .toEqual({ estado: 'novo', produto: 'Queijo flamengo fatias', corredor: null, parecido: false });
  });

  test('a parecença conta palavras, não letras soltas', () => {
    expect(parecenca('LEITE MG UHT', 'Leite meio-gordo')).toBeLessThan(0.75);
    expect(parecenca('IOGURTE NAT', 'Iogurte natural')).toBe(1);
    expect(nomeSugerido('PAO DE FORMA')).toBe('Pão de forma');
  });

  // 22/12/2026, «corrige os acentos»: a fatura escreve em maiúsculas sem acento.
  test('o nome sugerido leva os acentos — das palavras da casa e das de mercearia', () => {
    expect(nomeSugerido('CAFE MOIDO 250G')).toBe('Café moído 250g');
    expect(nomeSugerido('ACUCAR BRANCO 1KG')).toBe('Açúcar branco 1kg');
    // A casa escreveu «Requeijão fresco» e «Grelos»: o que ela já escreveu manda.
    expect(nomeSugerido('REQUEIJAO FRESCO', ['Requeijão fresco'])).toBe('Requeijão fresco');
    expect(nomeSugerido('NATAS CULINARIA', ['Natas para culinária'])).toBe('Natas culinária');
    // Uma palavra que ninguém conhece fica como veio; nunca se troca por outra.
    expect(nomeSugerido('QUEIJO FLAMENGO FATIAS')).toBe('Queijo flamengo fatias');
    expect(nomeSugerido('PERA ROCHA')).toBe('Pera rocha');
  });

  test('as linhas novas vêm com os acentos da lista de compras', () => {
    const [l] = prepararLinhas([{ lido: 'PAO DE FORMA', valor: 1.49, tipo: 'produto' }],
      { nif: '509999999', loja: 'X', produtos: [], precos: [], vocabulario: ['Pão de forma'] });
    expect(l).toMatchObject({ estado: 'novo', produto: 'Pão de forma' });
  });

  test('as cadeias nacionais pelo NIF; o Intermarché aprende-se por loja', () => {
    expect(cadeiaDoNif('502011475')).toBe('Continente');
    expect(cadeiaDoNif(503340855)).toBe('Lidl');
    expect(cadeiaDoNif('509123456')).toBeNull();
  });
});

describe('mais barato noutra loja', () => {
  const obs = (rotulo, loja, valor, dia, quantidade) => ({ artigo: chaveDoArtigo(rotulo), rotulo, loja, valor, dia, quantidade });

  test('avisa com a loja, o preço e quanto se poupava — o último preço de cada loja conta', () => {
    const precos = [
      obs('Iogurte natural', 'Lidl', 0.99, '2026-12-01'),
      obs('Iogurte natural', 'Lidl', 1.05, '2026-12-14'),
      obs('Iogurte natural', 'Intermarché', 1.25, '2026-12-10'),
    ];
    expect(maisBaratoNoutraLoja(precos, 'Iogurte natural', 'Continente', 1.29))
      .toEqual(expect.objectContaining({ loja: 'Lidl', valor: 1.05, poupanca: 0.24 }));
  });

  test('a mesma loja não conta, e diferenças de ruído também não', () => {
    const precos = [obs('Leite', 'Continente', 0.5, '2026-12-01'), obs('Leite', 'Lidl', 0.77, '2026-12-01')];
    expect(maisBaratoNoutraLoja(precos, 'Leite', 'Continente', 0.79)).toBeNull();
  });

  test('ao peso compara-se o quilo, e a poupança é a desta compra', () => {
    const precos = [obs('Banana', 'Lidl', 1.98, '2026-12-01', 2)];          // 0,99 €/kg
    const r = maisBaratoNoutraLoja(precos, 'Banana', 'Continente', 1.11, 0.935); // 1,19 €/kg
    expect(r).toEqual(expect.objectContaining({ loja: 'Lidl', porUnidade: true, unitario: 0.99 }));
    expect(r.poupanca).toBe(0.18);               // (1,187 − 0,99) × 0,935
  });

  test('a folha: cada linha com o destino e o aviso, e o resumo no topo', () => {
    const produtos = [{ nome: 'Iogurte natural', corredor: 'Frescos', lidos: [{ nif: '502011475', texto: 'IOG NAT PACK4' }] }];
    const precos = [obs('Iogurte natural', 'Lidl', 0.99, '2026-12-01'), obs('Iogurte natural', 'Continente', 1.19, '2026-12-07')];
    const prontas = prepararLinhas(linhasDaFatura(FATURA), { nif: '502011475', loja: 'Continente', produtos, precos });
    const iog = prontas[0];
    expect([iog.estado, iog.produto, iog.diferenca, iog.maisBarato.loja]).toEqual(['ligado', 'Iogurte natural', 0.1, 'Lidl']);
    expect(prontas.find(l => l.lido.startsWith('SACO')).estado).toBe('ignorado');
    expect(prontas.find(l => l.tipo === 'desconto').estado).toBe('desconto');
    expect(resumoDoMaisBarato(prontas)).toEqual({ n: 1, poupanca: 0.3 });
  });
});

describe('confirmar', () => {
  const linhas = [
    { lido: 'QUEIJO FLAMENGO FAT', valor: 2.39, tipo: 'produto', estado: 'novo', produto: 'Queijo flamengo', corredor: 'Frescos' },
    { lido: 'IOG NAT PACK4', valor: 1.29, tipo: 'produto', estado: 'ligado', produto: 'Iogurte natural', corredor: 'Frescos' },
    { lido: 'BANANA', valor: 1.11, quantidade: 0.935, unidade: 'kg', tipo: 'produto', estado: 'novo', produto: 'Banana', corredor: '-' },
    { lido: 'SACO PLASTICO', valor: 0.1, tipo: 'produto', estado: 'ignorado', produto: '' },
    { lido: 'DESCONTO', valor: -0.5, tipo: 'desconto', estado: 'desconto' },
  ];
  const produtos = [{ nome: 'Iogurte natural', corredor: 'Frescos', idServidor: 'x1', lidos: [{ nif: '502011475', texto: 'IOG NAT PACK4' }] }];
  const r = aplicarConfirmacao(produtos, linhas, { nif: '502011475', loja: 'Continente', dia: 'd2026-12-19' });

  test('o novo nasce com o corredor escolhido; «sem corredor» não se grava', () => {
    expect(r.lista.find(p => p.nome === 'Queijo flamengo')).toEqual(expect.objectContaining({
      corredor: 'Frescos', ignorar: false, lidos: [{ nif: '502011475', texto: 'QUEIJO FLAMENGO FAT' }] }));
    expect(r.lista.find(p => p.nome === 'Banana').corredor).toBeNull();
  });

  test('o ignorado fica a ser ignorado na próxima fatura desta loja', () => {
    const saco = r.lista.find(p => p.ignorar);
    expect(reconhecer({ lido: 'SACO PLASTICO' }, '502011475', r.lista).estado).toBe('ignorado');
    expect(saco.lidos).toEqual([{ nif: '502011475', texto: 'SACO PLASTICO' }]);
  });

  test('a escrita não se repete no produto que já a tinha, e o ligado não perde o id', () => {
    const iog = r.lista.find(p => p.nome === 'Iogurte natural');
    expect(iog.lidos.length).toBe(1);
    expect(iog.idServidor).toBe('x1');
  });

  test('um preço por produto, com a loja, o dia da fatura e o peso; nem o saco nem o desconto', () => {
    expect(r.observacoes.map(o => [o.rotulo, o.loja, o.valor, o.dia, o.quantidade || null])).toEqual([
      ['Queijo flamengo', 'Continente', 2.39, 'd2026-12-19', null],
      ['Iogurte natural', 'Continente', 1.29, 'd2026-12-19', null],
      ['Banana', 'Continente', 1.11, 'd2026-12-19', 0.935],
    ]);
    expect(r.observacoes.every(o => o.origem === 'fatura')).toBe(true);
  });

  test('sem nome de loja não há preço; e uma escrita mudada de produto sai do antigo', () => {
    expect(aplicarConfirmacao(produtos, linhas, { nif: '502011475', loja: ' ', dia: 'd2026-12-19' }).observacoes).toEqual([]);
    const outra = aplicarConfirmacao(produtos, [{ ...linhas[1], produto: 'Iogurte grego' }], { nif: '502011475', loja: 'Continente', dia: 'd' });
    expect(outra.lista.find(p => p.nome === 'Iogurte natural').lidos).toEqual([]);
    expect(outra.mudados.map(p => p.nome).sort()).toEqual(['Iogurte grego', 'Iogurte natural']);
  });
});
