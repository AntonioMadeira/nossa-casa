// Os artigos da casa e a lista que sugere (22/12/2026, desenho B de
// `design/compras-com-despensa.dc.html`).
import { artigosDaCasa, estaNaAltura, sugestoes, existe, diasDesde, quandoFoi, ritmoDe, RITMOS } from '../src/artigos-da-casa';

const HOJE = Date.UTC(2026, 11, 22);
const ha = (dias) => HOJE - dias * 86400000;

const casa = () => artigosDaCasa({
  hoje: HOJE,
  produtos: [
    { nome: 'Detergente da roupa', corredor: 'Limpeza', ritmo: 'mensal' },
    { nome: 'Café moído', corredor: 'Mercearia', ritmo: 'mensal', aindaHaEm: '2026-12-20' },
    { nome: 'Saco', ignorar: true },
    { nome: 'Queijo flamengo', ritmo: 'quinzenal' },
  ],
  historico: [
    { at: ha(31), artigos: [{ rotulo: 'Detergente da roupa', corredor: 'Limpeza' }, { rotulo: 'Café moído', corredor: 'Mercearia' }] },
    { at: ha(5), artigos: [{ rotulo: 'Bananas', corredor: 'Fruta' }, { rotulo: 'Saco', corredor: null }] },
  ],
  precos: [{ rotulo: 'Queijo flamengo', dia: 'd2026-12-02', valor: 2.49 }, { rotulo: 'Queijo flamengo', dia: 'd2026-11-01', valor: 2.99 }],
  lista: [{ label: 'Leite meio-gordo', s: 'Frescos', staple: true, est: 0.89 }, { label: 'Bananas', s: 'Fruta', staple: false }],
});
const de = (nome) => casa().find(a => a.nome === nome);

test('junta os produtos, as idas fechadas, os preços e a lista — um por nome, sem os ignorados', () => {
  expect(casa().map(a => a.nome)).toEqual(['Bananas', 'Café moído', 'Detergente da roupa', 'Leite meio-gordo', 'Queijo flamengo']);
});

test('a última compra calcula-se; o «Ainda há» conta como compra para a altura', () => {
  expect(de('Detergente da roupa')).toMatchObject({ ultima: 31, desde: 31, ritmo: 'mensal', naAltura: true, corredor: 'Limpeza' });
  expect(de('Café moído')).toMatchObject({ ultima: 31, aindaHa: 2, desde: 2, naAltura: false });
  expect(de('Queijo flamengo')).toMatchObject({ ultima: 20, preco: 2.49, naAltura: true });
});

test('o que está na lista nunca está na altura; o habitual é «cada ida»; sem ritmo é «só quando pedir»', () => {
  expect(de('Leite meio-gordo')).toMatchObject({ naLista: true, ritmo: 'cada-ida', naAltura: false, preco: 0.89 });
  expect(de('Bananas')).toMatchObject({ naLista: true, ritmo: 'pedido', ultima: 5 });
  expect(estaNaAltura({ ritmo: 'cada-ida', naLista: false })).toBe(true);
  expect(estaNaAltura({ ritmo: 'pedido', naLista: false, desde: 400 })).toBe(false);
  expect(estaNaAltura({ ritmo: 'semanal', naLista: false, desde: null })).toBe(true);
  expect(estaNaAltura({ ritmo: 'semanal', naLista: false, desde: 6 })).toBe(false);
});

test('as sugestões: sem acentos, primeiro os que começam assim, os da lista no fim', () => {
  expect(sugestoes(casa(), 'cafe').map(a => a.nome)).toEqual(['Café moído']);
  expect(sugestoes(casa(), 'me').map(a => a.nome)).toEqual(['Leite meio-gordo', 'Queijo flamengo']);
  expect(sugestoes(catalogoComDois(), 'le').map(a => a.nome)).toEqual(['Lentilhas', 'Leite meio-gordo']);
  expect(sugestoes(casa(), '')).toEqual([]);
  expect(existe(casa(), 'cafe MOIDO')).toBe(true);
  expect(existe(casa(), 'cafe')).toBe(false);
});

test('os dias e a frase debaixo do nome', () => {
  expect(diasDesde('d2026-12-15', HOJE)).toBe(7);
  expect(diasDesde('2026-12-22', HOJE)).toBe(0);
  expect(diasDesde(ha(3) + 5 * 3600000, HOJE)).toBe(3);
  expect(diasDesde('', HOJE)).toBeNull();
  expect(quandoFoi(de('Café moído'))).toBe('mensal · comprado há 31 dias · «ainda há» há 2 dias');
  expect(quandoFoi({ ritmo: 'semanal', ultima: null })).toBe('semanal · nunca comprado');
  expect(ritmoDe('xpto').valor).toBe('pedido');
  expect(RITMOS.map(r => r.titulo)).toEqual(['Cada ida', 'Semanal', 'Quinzenal', 'Mensal', 'Só quando pedir']);
});

function catalogoComDois() {
  return artigosDaCasa({ hoje: HOJE, produtos: [{ nome: 'Lentilhas' }], lista: [{ label: 'Leite meio-gordo', staple: true }] });
}

test('«cada ida» com um «Ainda há» desta semana sai da altura, e volta na seguinte', () => {
  expect(estaNaAltura({ ritmo: 'cada-ida', naLista: false, aindaHa: 0 })).toBe(false);
  expect(estaNaAltura({ ritmo: 'cada-ida', naLista: false, aindaHa: 6 })).toBe(false);
  expect(estaNaAltura({ ritmo: 'cada-ida', naLista: false, aindaHa: 7 })).toBe(true);
});
