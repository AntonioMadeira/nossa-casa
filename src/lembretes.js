// Os avisos de um evento, na forma da Google Calendar (02/12/2026).
//
// Um ficheiro sem dependências de propósito: o `pocketbase.js` importa-o, e
// esse corre também no Node, nas provas do servidor — onde um `import` sem
// extensão, ou um ficheiro que importa outros sem ela, não se resolve.
//
// Os avisos, na forma da Google: no máximo cinco, sem repetidos, como «popup».
// Sem lista, não se manda nada e a Google usa os avisos por omissão da agenda;
// uma lista vazia quer dizer «sem avisos».
export const lembretes = (avisos) => (Array.isArray(avisos)
  ? { reminders: { useDefault: false,
    overrides: [...new Set(avisos.map(Number).filter(m => m > 0))].slice(0, 5)
      .map(minutes => ({ method: 'popup', minutes })) } }
  : {});
