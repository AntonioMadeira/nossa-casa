// A mudança de papel pede confirmação (TAREFAS §4 e §13).
//
// Até à 1.41.1 o papel aplicava-se ao toque na pastilha: um toque ao lado
// fazia de um adulto administrador, sem uma palavra. O protótipo diz
// «Qualquer mudança pede confirmação», e as frases são as dele.
const fs = require('fs');
const path = require('path');
const { tituloDoPapel, textoDoPapel } = require('../src/papeis');

const GESTAO = fs.readFileSync(path.join(__dirname, '../src/screens/Gestao.jsx'), 'utf8');

describe('as frases da confirmação são as do protótipo', () => {
  test('o título concorda com a pessoa na administração', () => {
    expect(tituloDoPapel('Rita', 'admin', true)).toBe('Passar Rita a administradora?');
    expect(tituloDoPapel('Tomás', 'admin', false)).toBe('Passar Tomás a administrador?');
    expect(tituloDoPapel('Léo', 'adulto', false)).toBe('Passar Léo a adulto?');
  });

  test('subir a administração diz o que passa a poder', () => {
    expect(textoDoPapel('Tomás', 'adulto', 'admin'))
      .toBe('Tomás passa a poder alterar o rendimento, os envelopes, a semanada, as lojas e os papéis dos outros membros.');
  });

  test('sair da administração diz que continua a usar a app', () => {
    expect(textoDoPapel('Rita', 'admin', 'adulto'))
      .toBe('Rita deixa de gerir as regras da casa, mas continua a usar a app toda — despesas, compras, tarefas e agenda.');
  });

  test('a criança que sobe a adulto é avisada de que não volta atrás', () => {
    const txt = textoDoPapel('Léo', 'crianca', 'adulto');
    expect(txt).toContain('Precisa de uma Conta Google');
    expect(txt).toContain('não volta a ser criança');
  });
});

describe('na Gestão, o toque não grava', () => {
  // O bloco das pastilhas do papel, do rótulo «Papel» ao fim do map.
  const inicio = GESTAO.indexOf('<Label t={t}>Papel</Label>');
  const bloco = GESTAO.slice(inicio, GESTAO.indexOf('})}', inicio));

  test('o bloco existe', () => {
    expect(inicio).toBeGreaterThan(-1);
    expect(bloco).toContain('<Choice');
  });

  test('a pastilha abre a confirmação e não chama o editarMembro', () => {
    expect(bloco).toContain("setModal('confirmarPapel')");
    expect(bloco).not.toContain('editarMembro');
  });

  test('só o Confirmar grava o papel', () => {
    const i = GESTAO.indexOf("modal === 'confirmarPapel'");
    expect(i).toBeGreaterThan(-1);
    const dialogo = GESTAO.slice(i, GESTAO.indexOf('/>', GESTAO.indexOf('onCancel', i)));
    expect(dialogo).toMatch(/onConfirm=\{[\s\S]*editarMembro\(selectedMember, \{ papel: papelPedido\.para \}\)/);
    expect(dialogo).toContain("confirmLabel={aGuardar ? 'A guardar…' : 'Confirmar'}");
    expect(dialogo).toMatch(/onCancel=\{[\s\S]*setPapelPedido\(null\)/);
  });
});
