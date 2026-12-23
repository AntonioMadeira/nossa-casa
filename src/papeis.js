// A confirmação da mudança de papel — as frases do protótipo (`roleAsk` em
// `design/Nossa Casa App.dc.html`), à letra. Puro, para se provar sem ecrã.
//
// As transições possíveis são as do `canChangeRole`: criança → adulto,
// adulto ↔ administração. Uma criança não sobe direto a administração e
// ninguém volta a criança, por isso não há frase para isso.

export const tituloDoPapel = (nome, para, fem) =>
  `Passar ${nome} a ${para === 'admin' ? (fem ? 'administradora' : 'administrador') : 'adulto'}?`;

export const textoDoPapel = (nome, de, para) => {
  if (para === 'admin') {
    return `${nome} passa a poder alterar o rendimento, os envelopes, a semanada, as lojas e os papéis dos outros membros.`;
  }
  return de === 'admin'
    ? `${nome} deixa de gerir as regras da casa, mas continua a usar a app toda — despesas, compras, tarefas e agenda.`
    : `${nome} passa a ter conta própria e acesso a despesas, compras e agenda. Precisa de uma Conta Google, e não volta a ser criança.`;
};
