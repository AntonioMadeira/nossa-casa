// Os testes marcados de cada criança (21/12/2026, a proposta 13 de
// `design/o-que-o-mercado-faz-dezembro-2.dc.html`; desenho em
// `design/cinco-do-mercado.dc.html`; «a criança vê os testes»).
//
// Um teste é um EVENTO da Agenda, e não uma coisa nova: tem dia, quem vê e vai
// para a Google como os outros. O que o distingue é a `etiqueta` — um campo que
// o servidor já tinha e a interface não usava —, escrita «teste:Matemática».
// A criança de quem é o teste é o `responsavel` do evento (o «quem» da linha da
// Agenda), que no servidor é uma relação para `membros`.
//
// ⚠ A app não pergunta a nota. É dado escolar de um menor, e não faz falta
// para lembrar.

export const PREFIXO = 'teste';

// As disciplinas mais comuns do 1.º ao 12.º ano. A lista cresce com as que a
// casa escrever (`disciplinasDe`), que é o que uma escolha que cresce pede.
export const DISCIPLINAS = [
  'Português', 'Matemática', 'Estudo do Meio', 'Inglês', 'Ciências Naturais',
  'História', 'Geografia', 'Físico-Química', 'Francês', 'Educação Física',
];

export const etiquetaDeTeste = (disciplina) => `${PREFIXO}:${String(disciplina || '').trim().slice(0, 40)}`;
export const eTeste = (ev) => /^teste(:|$)/.test(String((ev && (ev.tag || ev.etiqueta)) || ''));
export const disciplinaDe = (ev) => (eTeste(ev) ? String(ev.tag || ev.etiqueta).slice(PREFIXO.length + 1) : '');

// O título que se propõe: «Teste de Matemática».
export const tituloDoTeste = (disciplina) => (disciplina ? `Teste de ${disciplina}` : 'Teste');

// As disciplinas para escolher: as comuns, mais as que a casa já usou.
export const disciplinasDe = (eventos) => {
  const usadas = (eventos || []).filter(eTeste).map(disciplinaDe).filter(Boolean);
  return [...new Set([...DISCIPLINAS, ...usadas])];
};

// Os testes de hoje até `dias` à frente, do mais perto para o mais longe.
// `quem`: só os desta criança (a app dela); sem ele, os de todas.
// `diasAte(chave)` dá os dias até ao evento (o `daysUntil` da app).
export const testesProximos = (eventos, { quem = null, dias = 7, diasAte }) => (eventos || [])
  .filter(eTeste)
  .filter(e => !quem || e.who === quem)
  .map(e => ({ ...e, disciplina: disciplinaDe(e), dias: diasAte(e.day) }))
  .filter(e => e.dias != null && e.dias >= 0 && e.dias <= dias)
  .sort((a, b) => a.dias - b.dias || String(a.time || '').localeCompare(String(b.time || '')));
