/**
 * A importação da Google não traz duas vezes o mesmo evento (02/12/2026).
 *
 * A «Quick call» de 03/11 entrou duas vezes na agenda da casa. A importação só
 * reconhecia um evento pelo id da Google — que vive no telemóvel que o trouxe
 * e muda de agenda para agenda (a mesma reunião na agenda de dois adultos
 * convidados são dois ids). Agora reconhece-o pelo que ele é: o mesmo dia, a
 * mesma hora e o mesmo título, sem maiúsculas nem acentos a contar.
 */
const React = require('react');
const TestRenderer = require('react-test-renderer');
const { StoreProvider, useStore } = require('../src/store');

const loja = () => {
  let api = null;
  const Sonda = () => { api = useStore(); return null; };
  TestRenderer.act(() => {
    TestRenderer.create(React.createElement(StoreProvider, null, React.createElement(Sonda)));
  });
  return () => api;
};
// Pelo dia E pelo título: a família de demonstração já tem uma «Reunião de
// pais» e uma «Consulta do dentista», noutros dias.
const comTitulo = (l, re, dia) => l().allEvents().filter(e => e.day === dia && re.test(e.title || ''));

describe('a importação não duplica', () => {
  it('⚠ o mesmo evento, vindo de outra agenda (outro id), não entra outra vez', () => {
    const l = loja();
    TestRenderer.act(() => {
      l().importGoogleEvents([{ id: 'g-rita', title: 'Reunião na escola', date: 'd2026-12-10', time: '18:30' }], 'Rita');
    });
    expect(comTitulo(l, /reuni/i, 'd2026-12-10')).toHaveLength(1);
    TestRenderer.act(() => {
      // A mesma reunião, da agenda do Tomás: outro id, outra grafia.
      l().importGoogleEvents([{ id: 'g-tomas', title: '  REUNIAO na   Escola ', date: '2026-12-10', time: '18:30' }], 'Tomás');
    });
    expect(comTitulo(l, /reuni/i, 'd2026-12-10')).toHaveLength(1);
  });

  it('e o mesmo evento duas vezes no mesmo lote entra uma vez', () => {
    const l = loja();
    TestRenderer.act(() => {
      l().importGoogleEvents([
        { id: 'a', title: 'Dentista', date: 'd2026-12-11', time: '10:00' },
        { id: 'b', title: 'dentista', date: 'd2026-12-11', time: '10:00' },
      ], 'Rita');
    });
    expect(comTitulo(l, /dentista/i, 'd2026-12-11')).toHaveLength(1);
  });

  it('o eventoJaNaCasa diz sim ao que lá está, e não ao que difere na hora', () => {
    const l = loja();
    TestRenderer.act(() => {
      l().importGoogleEvents([{ id: 'x', title: 'Jantar', date: 'd2026-12-12', time: '20:00' }], 'Rita');
    });
    expect(l().eventoJaNaCasa({ dia: '2026-12-12', hora: '20:00', titulo: 'jantar' })).toBe(true);
    expect(l().eventoJaNaCasa({ dia: '2026-12-12', hora: '21:00', titulo: 'Jantar' })).toBe(false);
  });

  it('um evento novo continua a entrar', () => {
    const l = loja();
    TestRenderer.act(() => {
      l().importGoogleEvents([{ id: 'n', title: 'Natação', date: 'd2026-12-13', time: '09:00' }], 'Rita');
    });
    expect(comTitulo(l, /nata/i, 'd2026-12-13')).toHaveLength(1);
  });
});
