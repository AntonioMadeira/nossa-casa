// A caixa de entrada rápida das Compras no desktop (1.20.0): o nome do artigo
// e, se quiser, o corredor no fim («iogurtes laticínios»). Sem corredor
// reconhecido, vai para o primeiro — o mesmo que a folha «Novo artigo»
// escolhe por omissão. O nome de um corredor sozinho é um artigo, não um corredor.
//
// `conhecido` (1.55.0, «faz o corredor conhecido»): sem corredor escrito, um
// artigo que a casa já comprou vai para o corredor que tinha — `conhecido(nome)`
// devolve-o, ou nada. Um corredor que já não existe não conta. O escrito manda
// sempre sobre o conhecido.
const semAcentos = (x) => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const lerEntradaRapida = (texto, corredores, conhecido) => {
  const v = String(texto || '').trim();
  if (!v) return null;
  const alvo = semAcentos(v);
  const achado = [...corredores].sort((a, b) => b.length - a.length)
    .find(c => alvo.endsWith(' ' + semAcentos(c)) && alvo.length > c.length + 1);
  const label = achado ? v.slice(0, v.length - achado.length).trim() : v;
  const nome = label.replace(/^./, (c) => c.toUpperCase());
  if (achado) return { label: nome, section: achado };
  const dele = conhecido ? conhecido(nome) : null;
  return { label: nome, section: dele && corredores.includes(dele) ? dele : corredores[0] };
};
