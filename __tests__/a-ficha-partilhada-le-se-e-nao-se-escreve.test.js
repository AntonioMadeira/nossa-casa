// A ficha de saúde partilhada pelo próprio adulto (30/11/2026).
//
// Duas regras na loja, e é a separação delas que importa: VER soma as fichas
// que outro adulto partilhou comigo; ESCREVER não — quem recebe lê, não altera.
// O servidor decide de facto (`db/pocketbase/provar-partilha-saude.mjs`); isto
// guarda que os ecrãs não ofereçam o que ele recusaria.
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null), setItem: jest.fn(async () => {}), removeItem: jest.fn(async () => {}),
}));
const { podeVerSaude, podeEscreverSaude } = require('../src/store');

const quadro = {
  'António': { kid: false, saudeCom: { Bruna: 'ps1' } },   // partilhou com a Bruna
  Bruna: { kid: false, saudeCom: {} },
  Guilherme: { kid: false },
  'Léo': { kid: true },
};

describe('a ficha partilhada lê-se e não se escreve', () => {
  it('o próprio vê e escreve a sua', () => {
    expect(podeVerSaude('António', 'António', quadro)).toBe(true);
    expect(podeEscreverSaude('António', 'António', quadro)).toBe(true);
  });

  it('a Bruna, com quem o António partilhou, VÊ — e não escreve', () => {
    expect(podeVerSaude('António', 'Bruna', quadro)).toBe(true);
    expect(podeEscreverSaude('António', 'Bruna', quadro)).toBe(false);
  });

  it('⚠ o Guilherme, com quem não partilhou, não vê nem escreve', () => {
    expect(podeVerSaude('António', 'Guilherme', quadro)).toBe(false);
    expect(podeEscreverSaude('António', 'Guilherme', quadro)).toBe(false);
  });

  it('⚠ partilhar não é receber: o António não vê a da Bruna', () => {
    expect(podeVerSaude('Bruna', 'António', quadro)).toBe(false);
  });

  it('⚠ uma criança não recebe partilhas, mesmo que o quadro as tivesse', () => {
    const q = { ...quadro, 'António': { kid: false, saudeCom: { 'Léo': 'x' } } };
    expect(podeVerSaude('António', 'Léo', q)).toBe(false);
  });

  it('as fichas das crianças continuam dos adultos, para ver e escrever', () => {
    expect(podeVerSaude('Léo', 'Bruna', quadro)).toBe(true);
    expect(podeEscreverSaude('Léo', 'Bruna', quadro)).toBe(true);
    expect(podeVerSaude('Léo', 'Léo', quadro)).toBe(false);
  });

  it('o cartão da consulta e a ficha escondem a escrita nas partilhadas', () => {
    const fs = require('fs');
    const saude = fs.readFileSync(require.resolve('../src/screens/Saude.jsx'), 'utf8');
    expect(saude).toMatch(/const soLeitura = st\.fichaPartilhadaComigo\(record\.member, user\)/);
    expect(saude).toMatch(/const marcaveis = membrosDaCasa\.filter\(n => st\.canWriteHealth\(n, user\)\)/);
    const ficha = fs.readFileSync(require.resolve('../src/screens/FichaSaude.jsx'), 'utf8');
    expect(ficha).toMatch(/onMarcar && !soLeitura/);
    expect(ficha).toMatch(/Partilhar a Minha Ficha/);
  });
});
