/**
 * A fatura pelo código QR, o IRS do ano e os feriados/escola na Agenda
 * (21/12/2026, a mistura B + C/D + A de `design/fatura-irs-escola.dc.html`).
 *
 * As contas são puras e provam-se aqui; o que os ecrãs mostram prova-se a
 * montá-los (`ecras-que-nunca-eram-desenhados`) e no navegador.
 */
const fs = require('fs');
const path = require('path');
const {
  lerCodigoDaFatura, nifValido, formatarNif, pessoaDoNif, lojaPeloNif, resumoDoIrs, prazoDoIrs,
  CONSUMIDOR_FINAL, SEM_NIF, CATEGORIAS_IRS,
} = require('../src/fatura-qr');
const { pascoa, feriadosNacionais, feriadoMunicipal, diasDaCasa, CALENDARIO_ESCOLAR, FERIADOS_MUNICIPAIS } = require('../src/calendario-da-casa');

const CODIGO = 'A:509123456*B:123456789*C:PT*D:FS*E:N*F:20261219*G:FS 1/1423*H:JJ3K7M2P-1423*I1:PT*I3:31.20*I4:1.87*I7:9.78*I8:2.25*N:4.12*O:47.83*Q:hCHM*R:1234';

describe('o código QR da fatura', () => {
  it('lê o que interessa: NIF, data, ATCUD, IVA e total', () => {
    const f = lerCodigoDaFatura(CODIGO);
    expect(f).toMatchObject({
      nifEmitente: '509123456', nifAdquirente: '123456789', tipo: 'FS', data: '2026-12-19',
      numero: 'FS 1/1423', atcud: 'JJ3K7M2P-1423', iva: 4.12, total: 47.83,
    });
    expect(f.motivo).toBeUndefined();
  });

  it('não é uma fatura: texto qualquer, um endereço, um código sem total', () => {
    expect(lerCodigoDaFatura('https://exemplo.pt')).toBeNull();
    expect(lerCodigoDaFatura('olá')).toBeNull();
    expect(lerCodigoDaFatura('A:509123456*F:20261219')).toBeNull();
    expect(lerCodigoDaFatura('A:5091*F:20261219*O:1.00')).toBeNull();
    expect(lerCodigoDaFatura(null)).toBeNull();
  });

  it('sem NIF do comprador é consumidor final', () => {
    expect(lerCodigoDaFatura('A:509123456*F:20261219*O:3.50').nifAdquirente).toBe(CONSUMIDOR_FINAL);
  });

  it('a nota de crédito e a fatura anulada leem-se, mas dizem porque não são despesa', () => {
    expect(lerCodigoDaFatura(CODIGO.replace('D:FS', 'D:NC')).motivo).toMatch(/nota de crédito/);
    expect(lerCodigoDaFatura(CODIGO.replace('E:N', 'E:A')).motivo).toMatch(/anulada/);
  });

  it('um campo que não conhece não a faz recusar — a especificação da AT pode crescer', () => {
    expect(lerCodigoDaFatura(CODIGO + '*Z9:qualquer').total).toBe(47.83);
  });
});

describe('o NIF', () => {
  it('o dígito de controlo', () => {
    expect(nifValido('123456789')).toBe(true);
    expect(nifValido('234567899')).toBe(true);
    expect(nifValido('287654320')).toBe(true);
    expect(nifValido('123456788')).toBe(false);
    expect(nifValido('12345678')).toBe(false);
    expect(nifValido('abc')).toBe(false);
  });
  it('escreve-se com espaços inquebráveis, para não partir', () => {
    expect(formatarNif('509123456')).toBe('509 123 456');
  });
  it('de quem é — e o consumidor final não é de ninguém', () => {
    const nifs = { Rita: '123456789', Léo: '287654320' };
    expect(pessoaDoNif('287654320', nifs)).toBe('Léo');
    expect(pessoaDoNif('999999990', nifs)).toBeNull();
    expect(pessoaDoNif('111111111', nifs)).toBeNull();
  });
  it('as NIF da demonstração passam no dígito de controlo', () => {
    const loja = fs.readFileSync(path.join(__dirname, '..', 'src', 'store.jsx'), 'utf8');
    const nifs = loja.match(/nifs: \{ Rita: '(\d+)', Tomás: '(\d+)', Léo: '(\d+)' \}/).slice(1);
    for (const n of nifs) expect(`${n}: ${nifValido(n)}`).toBe(`${n}: true`);
  });
});

describe('a loja lembra-se pelo NIF', () => {
  it('o nome, o envelope e a categoria da última vez', () => {
    const fs_ = [
      { nifEmitente: '509123456', data: '2026-10-01', loja: 'Antigo', envelope: 'Casa & contas', categoria: 'gerais' },
      { nifEmitente: '509123456', data: '2026-12-01', loja: 'Supermercado do Bairro', envelope: 'Mercearia', categoria: 'gerais' },
    ];
    expect(lojaPeloNif('509123456', fs_)).toEqual({ nome: 'Supermercado do Bairro', envelope: 'Mercearia', categoria: 'gerais' });
    expect(lojaPeloNif('000000000', fs_)).toBeNull();
  });
});

describe('o IRS do ano', () => {
  const F = [
    { id: 1, data: '2026-12-02', valor: 65, categoria: 'saude', pessoa: 'Rita', confirmada: true },
    { id: 2, data: '2026-12-12', valor: 38.2, categoria: 'saude', pessoa: 'Rita', confirmada: false },
    { id: 3, data: '2026-11-28', valor: 64.9, categoria: 'educacao', pessoa: 'Léo', confirmada: false },
    { id: 4, data: '2026-10-04', valor: 12.4, categoria: 'gerais', pessoa: null, confirmada: false },
    { id: 5, data: '2025-12-30', valor: 999, categoria: 'gerais', pessoa: 'Rita', confirmada: false },
    { id: 6, data: '2026-05-01', valor: 50, categoria: 'nenhuma', pessoa: 'Rita', confirmada: false },
  ];
  const r = resumoDoIrs(F, 2026);

  it('o total da casa é a soma das pessoas, e o de cada pessoa a soma das categorias', () => {
    expect(r.pessoas.Rita.total).toBe(103.2);
    expect(r.pessoas.Rita.porCategoria).toEqual({ saude: 103.2 });
    expect(r.pessoas['Léo'].total).toBe(64.9);
    expect(r.total).toBe(168.1);
    const soma = Object.entries(r.pessoas).filter(([q]) => q !== SEM_NIF).reduce((a, [, p]) => a + p.total, 0);
    expect(r.total).toBeCloseTo(soma, 2);
  });
  it('as sem NIF aparecem à parte e não somam; as de outro ano e as «não conta» ficam fora', () => {
    expect(r.pessoas[SEM_NIF].total).toBe(12.4);
    expect(r.pessoas.Rita.faturas.map(f => f.id)).toEqual([2, 1]);
  });
  it('as confirmáveis são as que têm NIF de alguém da casa', () => {
    expect(r.confirmaveis).toBe(3);
    expect(r.confirmadas).toBe(1);
  });
  it('as categorias têm os nomes do Portal das Finanças, e uma saída', () => {
    expect(CATEGORIAS_IRS.map(c => c.id)).toEqual(['gerais', 'saude', 'educacao', 'habitacao', 'lares', 'iva_faturas', 'nenhuma']);
  });
});

describe('o prazo de fevereiro', () => {
  it('de 1 a 25 de fevereiro, para as faturas do ano anterior', () => {
    expect(prazoDoIrs({ y: 2027, m: 1, d: 21 })).toEqual({ ano: 2026, dias: 4, receitas: null });
    expect(prazoDoIrs({ y: 2027, m: 1, d: 10 })).toEqual({ ano: 2026, dias: 15, receitas: 5 });
    expect(prazoDoIrs({ y: 2027, m: 1, d: 25 }).dias).toBe(0);
  });
  it('fora disso, nada', () => {
    expect(prazoDoIrs({ y: 2027, m: 1, d: 26 })).toBeNull();
    expect(prazoDoIrs({ y: 2026, m: 11, d: 21 })).toBeNull();
    expect(prazoDoIrs({ y: 2027, m: 0, d: 31 })).toBeNull();
  });
});

describe('os feriados', () => {
  it('a Páscoa, em anos conhecidos', () => {
    const d = (a) => { const p = pascoa(a); return `${p.getFullYear()}-${p.getMonth() + 1}-${p.getDate()}`; };
    expect(d(2024)).toBe('2024-3-31');
    expect(d(2025)).toBe('2025-4-20');
    expect(d(2026)).toBe('2026-4-5');
    expect(d(2027)).toBe('2027-3-28');
  });
  it('os treze nacionais, com a Sexta-feira Santa e o Corpo de Deus da Páscoa', () => {
    const f = feriadosNacionais(2027);
    expect(f).toHaveLength(13);
    expect(f.find(x => x.nome === 'Sexta-feira Santa').day).toBe('d2027-03-26');
    expect(f.find(x => x.nome === 'Corpo de Deus').day).toBe('d2027-05-27');
    expect(f.find(x => x.nome === 'Natal').day).toBe('d2027-12-25');
    expect(f.some(x => /Carnaval/.test(x.nome))).toBe(false);
  });
  it('o municipal: fixo, ou com a Páscoa', () => {
    expect(feriadoMunicipal('Lisboa', 2027).day).toBe('d2027-06-13');
    expect(feriadoMunicipal('Beja', 2027).day).toBe('d2027-05-06');
    expect(feriadoMunicipal('Atlântida', 2027)).toBeNull();
    expect(new Set(FERIADOS_MUNICIPAIS.map(f => f.concelho)).size).toBe(FERIADOS_MUNICIPAIS.length);
  });
  // Os 308 (21/12/2026). Eram trinta, e quem não estava escolhia «Nenhum».
  it('os 308 concelhos, cada um com uma data que se calcula', () => {
    expect(FERIADOS_MUNICIPAIS).toHaveLength(308);
    for (const f of FERIADOS_MUNICIPAIS) {
      const d = feriadoMunicipal(f.concelho, 2027);
      expect([f.concelho, /^d2027-\d{2}-\d{2}$/.test(d && d.day)]).toEqual([f.concelho, true]);
    }
    // A Quarteira é uma freguesia de Loulé, não um concelho.
    expect(feriadoMunicipal('Quarteira', 2027)).toBeNull();
  });
  it('a regra «segunda-feira depois do n.º domingo», e o último domingo', () => {
    expect(feriadoMunicipal('Gondomar', 2027).day).toBe('d2027-10-04');   // o Santander dá o mesmo
    expect(feriadoMunicipal('Maia', 2027).day).toBe('d2027-07-12');
    expect(feriadoMunicipal('Lousada', 2027).day).toBe('d2027-07-26');    // último domingo de julho, 25
  });
  it('Castelo Branco é a 3.ª terça-feira depois da Páscoa, e não a Ascensão', () => {
    expect(feriadoMunicipal('Castelo Branco', 2026).day).toBe('d2026-04-21');
    expect(feriadoMunicipal('Matosinhos', 2027).day).toBe('d2027-05-18');  // terça de Pentecostes
  });
  it('o Natal de 2026/27 acaba a 31/12, pela letra do despacho', () => {
    const natal = CALENDARIO_ESCOLAR.find(a => a.ano === '2026/27').interrupcoes.find(i => /Natal/.test(i.nome));
    expect(natal).toEqual({ de: '2026-12-16', ate: '2026-12-31', nome: 'Férias do Natal' });
  });
});

describe('as linhas de «dia todo» da Agenda', () => {
  const base = { de: 'd2026-12-01', ate: 'd2027-01-31', hoje: 'd2026-12-21', criancas: ['Léo', 'Mia'] };
  it('feriados e escola, por ordem do dia, a dizer a quem diz respeito', () => {
    const l = diasDaCasa(base);
    expect(l.map(x => x.day)).toEqual([...l.map(x => x.day)].sort());
    expect(l.find(x => x.day === 'd2026-12-25').nome).toBe('Natal');
    const ferias = l.filter(x => /Férias do Natal/.test(x.nome));
    expect(ferias.map(x => x.day)).toEqual(['d2026-12-16', 'd2026-12-21']);
    expect(ferias[0].quem).toBe('Léo e Mia');
    expect(l.find(x => x.day === 'd2027-01-04').nome).toMatch(/Regresso às aulas/);
  });
  it('a interrupção aparece no primeiro dia e em hoje — não nos dezanove', () => {
    const l = diasDaCasa(base).filter(x => x.tipo === 'escola' && /Natal/.test(x.nome));
    expect(l).toHaveLength(2);
  });
  it('as camadas desligam-se, e o municipal só existe se for escolhido', () => {
    expect(diasDaCasa({ ...base, camadas: { nacionais: false, escola: false } })).toEqual([]);
    const lx = diasDaCasa({ ...base, de: 'd2027-06-01', ate: 'd2027-06-30', camadas: { municipal: 'Lisboa', escola: false } });
    expect(lx.map(x => x.nome)).toEqual(['Dia de Portugal', 'Santo António · Lisboa']);
  });
  it('os ids não se repetem — são a chave das linhas', () => {
    const l = diasDaCasa({ ...base, de: 'd2026-09-01', ate: 'd2027-08-31' });
    expect(new Set(l.map(x => x.id)).size).toBe(l.length);
  });
  it('o calendário escolar tem o ano letivo que está a correr', () => {
    expect(CALENDARIO_ESCOLAR.map(a => a.ano)).toContain('2026/27');
  });
});

describe('a fatura sobe nos campos que o servidor conhece', () => {
  const sync = fs.readFileSync(path.join(__dirname, '..', 'src', 'sync.js'), 'utf8');
  const loja = fs.readFileSync(path.join(__dirname, '..', 'src', 'store.jsx'), 'utf8');
  const esquema = fs.readFileSync(path.join(__dirname, '..', 'db', 'pocketbase', 'criar-colecoes.mjs'), 'utf8');
  // O PocketBase ignora em silêncio o campo que não conhece: cada nome que a
  // loja manda tem de existir no esquema.
  it.each(['nif_emitente', 'nif_adquirente', 'atcud', 'iva', 'data_fatura', 'categoria_irs', 'pessoa_irs'])('%s', (campo) => {
    expect(loja).toMatch(new RegExp(`${campo}:`));
    expect(esquema).toMatch(new RegExp(`'${campo}'`));
  });
  it('as duas coleções novas e a preferência', () => {
    for (const c of ['irs_confirmadas', 'nifs_membros']) {
      expect(sync).toMatch(new RegExp(`collection\\('${c}'\\)`));
      expect(esquema).toMatch(new RegExp(`name: '${c}'`));
    }
    expect(sync).toMatch(/linha\.agenda_camadas = /);
    expect(esquema).toMatch(/'agenda_camadas'/);
  });
});
