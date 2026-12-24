// «Nas despesas também deve ser possível ler PDF para além de QR code»
// (24/12/2026, 1.61.0). Um PDF sem código QR lê-se pelo TEXTO: o NIF da loja,
// o do cliente, a data, o total, o IVA e o ATCUD. Estas provas guardam o
// leitor (`src/fatura-texto.js`) e a forma da folha.
import fs from 'fs';
import path from 'path';
import {
  faturaDoTexto, totalDoTexto, nifsDoTexto, atcudDoTexto,
} from '../src/fatura-texto';
import { CONSUMIDOR_FINAL } from '../src/fatura-qr';

// NIF válidos (o algarismo de controlo confere): 500100144, 503504564, 123456789, 234567899, 287654320.
const CASA = { Rita: '123456789', 'Tomás': '234567899' };

const SUPERMERCADO = `
Pingo Doce - Distribuição Alimentar, S.A.
Rua Actor António Silva, 7 · 1649-033 Lisboa
NIF: 500100144
Fatura FS 2026A1/1423   Data: 19-12-2026
NIF Cliente: 123456789
IOG NAT PACK4 1,29
LEITE MG 1L 0,95
Total Ilíquido 93,10
Total IVA 4,12
TOTAL 97,22
ATCUD: JJ3K7M2P-1423
IBAN PT50 0035 0123 4567 8901 2345 6
`;

// A fatura da luz: o cliente no topo, a empresa no rodapé.
const LUZ = `
Fatura FT 2026/889912
Contribuinte n.º 234567899
Data de emissão 2026-12-02
Data limite de pagamento 2026-12-22
Total s/ IVA 52,00
Total do IVA 11,96
Total a pagar 63,96 €
EDP Comercial, S.A. · NIPC 503504564
`;

describe('o texto de uma fatura sem código', () => {
  test('o supermercado: a loja, o cliente da casa, a data, o total, o IVA e o ATCUD', () => {
    const f = faturaDoTexto(SUPERMERCADO, CASA);
    expect(f.nifEmitente).toBe('500100144');
    expect(f.nifAdquirente).toBe('123456789');
    expect(f.data).toBe('2026-12-19');
    expect(f.total).toBe(97.22);
    expect(f.iva).toBe(4.12);
    expect(f.atcud).toBe('JJ3K7M2P-1423');
    expect(f.numero).toBe('FS 2026A1/1423');
  });

  test('a luz: o NIF da casa no topo é o do cliente, e a empresa é o do rodapé', () => {
    const f = faturaDoTexto(LUZ, CASA);
    expect(f.nifAdquirente).toBe('234567899');
    expect(f.nifEmitente).toBe('503504564');
    expect(f.data).toBe('2026-12-02');            // a emissão, e não o limite de pagamento
    expect(f.total).toBe(63.96);                  // «a pagar», e não «s/ IVA»
  });

  test('um NIF de pessoa que a casa não conhece é o do cliente, e não o da loja', () => {
    const f = faturaDoTexto('Contribuinte n.º 287654320\nTotal a pagar 20,00\nNIPC 503504564', {});
    expect(f.nifEmitente).toBe('503504564');
    expect(f.nifAdquirente).toBe('287654320');
  });

  test('sem NIF de cliente nenhum, não se sabe — e a folha pergunta', () => {
    const f = faturaDoTexto('Loja X\nNIF 500100144\n01/12/2026\nTotal 12,50', CASA);
    expect(f.nifAdquirente).toBeNull();
    expect(f.total).toBe(12.5);
  });

  test('«consumidor final» escrito no texto é consumidor final', () => {
    const f = faturaDoTexto('NIF 500100144\nCliente: Consumidor final\nTotal 3,10', CASA);
    expect(f.nifAdquirente).toBe(CONSUMIDOR_FINAL);
  });

  test('um IBAN não passa por NIF', () => {
    expect(nifsDoTexto(['IBAN PT50 0035 0123 4567 8901 2345 6'])).toEqual([]);
  });

  test('o total é o maior das linhas «Total» que não são parciais', () => {
    expect(totalDoTexto(['Total Ilíquido 93,10', 'Total IVA 4,12', 'Total 97,22'])).toBe(97.22);
    expect(totalDoTexto(['Total de descontos 2,00', 'TOTAL (EUR) 1.250,00'])).toBe(1250);
    expect(totalDoTexto(['Subtotal 10,00'])).toBeNull();
  });

  test('o ATCUD só com o rótulo', () => {
    expect(atcudDoTexto(['ATCUD:ABCD1234-7'])).toBe('ABCD1234-7');
    expect(atcudDoTexto(['ABCD1234-7'])).toBe('');
  });

  test('um texto sem NIF nem total não é uma fatura', () => {
    expect(faturaDoTexto('Obrigado pela sua visita', CASA)).toBeNull();
  });

});

describe('a folha', () => {
  const f = fs.readFileSync(path.join(__dirname, '..', 'src', 'LerFatura.jsx'), 'utf8');

  test('um PDF sem código não para no erro — passa ao texto', () => {
    expect(f).toMatch(/faturaDoTexto\(/);
    expect(f).not.toMatch(/'Não se encontrou o código QR neste PDF\. Uma fotografia da fatura também serve\.'/);
  });

  test('o total lido do texto corrige-se antes de registar', () => {
    expect(f).toMatch(/<NumField [^>]*vazio[^>]*rotulo="Total da fatura"/);
  });

  test('sem ATCUD, a mesma loja, o mesmo dia e o mesmo total são a mesma fatura', () => {
    expect(f).toMatch(/fx\.nifEmitente === fatura\.nifEmitente && fx\.data === fatura\.data/);
  });
});
