// Os contactos úteis da casa (21/12/2026, a proposta 12 de
// `design/o-que-o-mercado-faz-dezembro-2.dc.html`; desenho em
// `design/cinco-do-mercado.dc.html`).
//
// Puro. O pediatra, a secretaria da escola, o canalizador — por grupos, cada
// um com o telefone a um toque. Só os adultos (o servidor não devolve uma
// linha a uma criança).

export const GRUPOS_DE_CONTACTO = ['Saúde', 'Escola', 'Casa', 'Família', 'Outros'];

// Os grupos com contactos, pela ordem fixa. Um grupo vazio não existe.
export const porGrupo = (lista) => GRUPOS_DE_CONTACTO
  .map(g => ({ grupo: g, contactos: (lista || []).filter(c => (GRUPOS_DE_CONTACTO.includes(c.grupo) ? c.grupo : 'Outros') === g)
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt')) }))
  .filter(g => g.contactos.length);

// O endereço `tel:` de um número escrito à mão: fica o «+» do início e os
// algarismos, mais nada. Sem algarismos, não há chamada.
export const enderecoDeTelefone = (telefone) => {
  const t = String(telefone || '').trim();
  const digitos = t.replace(/[^\d]/g, '');
  if (digitos.length < 3) return null;
  return `tel:${t.startsWith('+') ? '+' : ''}${digitos}`;
};
