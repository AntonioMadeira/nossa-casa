// A caixa de entrada rápida das Compras no desktop (1.20.0): o nome do artigo
// e, se quiser, o corredor no fim («iogurtes laticínios»). Sem corredor
// reconhecido, vai para o primeiro — o mesmo que a folha «Novo artigo»
// escolhe por omissão. O nome de um corredor sozinho é um artigo, não um corredor.
const semAcentos = (x) => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const lerEntradaRapida = (texto, corredores) => {
  const v = String(texto || '').trim();
  if (!v) return null;
  const alvo = semAcentos(v);
  const achado = [...corredores].sort((a, b) => b.length - a.length)
    .find(c => alvo.endsWith(' ' + semAcentos(c)) && alvo.length > c.length + 1);
  const label = achado ? v.slice(0, v.length - achado.length).trim() : v;
  return { label: label.replace(/^./, (c) => c.toUpperCase()), section: achado || corredores[0] };
};
