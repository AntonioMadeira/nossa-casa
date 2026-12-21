// Os contactos úteis (21/12/2026, proposta 12 de
// `design/o-que-o-mercado-faz-dezembro-2.dc.html`).
const fs = require('fs');
const path = require('path');
import { porGrupo, enderecoDeTelefone, GRUPOS_DE_CONTACTO } from '../src/contactos';

const ler = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('por grupos, pela ordem fixa, sem grupos vazios', () => {
  const g = porGrupo([
    { nome: 'João', grupo: 'Casa' }, { nome: 'Dra. Ana', grupo: 'Saúde' },
    { nome: 'Ana', grupo: 'Casa' }, { nome: 'Sem grupo', grupo: 'xpto' },
  ]);
  expect(g.map(x => x.grupo)).toEqual(['Saúde', 'Casa', 'Outros']);
  expect(g[1].contactos.map(c => c.nome)).toEqual(['Ana', 'João']);
  expect(GRUPOS_DE_CONTACTO).toHaveLength(5);
});

test('o tel: guarda o + e os algarismos, e mais nada', () => {
  expect(enderecoDeTelefone('+351 912 345 678')).toBe('tel:+351912345678');
  expect(enderecoDeTelefone('231-000-111')).toBe('tel:231000111');
  expect(enderecoDeTelefone('')).toBeNull();
  expect(enderecoDeTelefone('ver site')).toBeNull();
});

test('o telefone é um ícone novo, só para ligar', () => {
  expect(ler('src/Icon.jsx')).toMatch(/telefone: '/);
  const usos = ['src/sheets/ContactosDaCasa.jsx', 'src/sheets/FichaEquipamento.jsx', 'src/screens/Saude.jsx']
    .filter(f => /BotaoLigar|name="telefone"/.test(ler(f)));
  expect(usos).toHaveLength(3);
});

test('a criança não tem contactos: nem a aba, nem a leitura', () => {
  expect(ler('src/KidApp.jsx')).not.toMatch(/ContactosDaCasa|contactosDaCasa/);
  const store = ler('src/store.jsx');
  const i = store.indexOf('const guardarContacto');
  expect(store.slice(i, i + 200)).toMatch(/if \(eCriancaNaCasa\(quem\)\) return/);
});

test('o contacto da consulta fica neste aparelho — a saúde não sobe', () => {
  const store = ler('src/store.jsx');
  const i = store.indexOf('const contactoDaConsulta');
  const corpo = store.slice(i, store.indexOf('};', i) + 2);
  expect(corpo).toMatch(/healthContactos/);
  expect(corpo).not.toMatch(/sync\./);
});
