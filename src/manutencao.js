// A manutenção de um equipamento (23/12/2026, opção B de
// `design/manutencao-na-agenda.dc.html`).
//
// «Agendar manutenção» cria um EVENTO ligado ao equipamento (`equipId` na loja,
// `eventos.equipamento` no servidor). É assim que entra na Agenda e, como tudo o
// que se agenda, na Google Calendar. A ficha do equipamento LÊ a manutenção do
// evento: mudar a hora na Agenda muda-a na ficha, e apagar o evento devolve a
// ficha a «Sem manutenção agendada». Uma fonte só — duas datas, uma no
// equipamento e outra na Agenda, divergiam na primeira alteração.
//
// Antes disto a ficha guardava um texto e uma data «a fazer até» no próprio
// equipamento (`maint`, `maintDate`), que a Agenda não via. Essas continuam a
// aparecer na ficha, como «até», enquanto não forem reagendadas. O `maint`
// passa a guardar as NOTAS da manutenção agendada.
//
// Puro: sem loja, sem React. Provas em `__tests__/a-manutencao-entra-na-agenda.test.js`.
import { dmyDeChave, diaCurtoDaSemana, evTime } from './format';

// Os três tipos do ecrã 24 da especificação. Fixos e poucos: vêem-se todos de
// uma vez num `Choice`, e não num campo que abre uma lista.
export const TIPOS_DE_MANUTENCAO = ['Revisão', 'Limpeza', 'Assistência técnica'];

// O título do evento: «Revisão · Caldeira Vulcano 24 kW».
export const tituloDaManutencao = (tipo, nome) => `${tipo} · ${String(nome || '').trim()}`;

// O tipo, lido de volta do título. Se alguém mudou o título na Agenda, a ficha
// mostra o que lá está, sem o nome do equipamento a repetir-se.
export const tipoDoTitulo = (titulo, nome) => {
  const t = String(titulo || '');
  const fim = ` · ${String(nome || '').trim()}`;
  return t.endsWith(fim) && t.length > fim.length ? t.slice(0, -fim.length) : t;
};

// Os eventos que são de um equipamento. O id do equipamento pode ser o local
// (criado neste telemóvel, ainda sem resposta do servidor) ou o do servidor; o
// do evento é o que a ligação tiver guardado. Contam os dois.
export const eventosDoEquipamento = (equip, eventos) => {
  if (!equip) return [];
  const ids = new Set([equip.id, equip.idServidor].filter(Boolean));
  return (eventos || []).filter(e => e && e.equipId && ids.has(e.equipId));
};

const porDiaEHora = (a, b) => (a.day + (a.time || '')).localeCompare(b.day + (b.time || ''));

// A manutenção que a ficha mostra.
//
// `eventos` são os que QUEM OLHA pode ver — a visibilidade decide-se antes, na
// loja (`podeVerEvento`), e o servidor nem devolve os outros (INVARIANTE #3).
//
//   { naAgenda: true, evento, tipo, dia, hora, notas }   o próximo evento ligado
//   { naAgenda: false, tipo, ate }                        a antiga, «a fazer até»
//   null                                                   nenhuma
export const manutencaoDoEquipamento = ({ equip, eventos, hoje }) => {
  if (!equip) return null;
  const proximo = eventosDoEquipamento(equip, eventos)
    .filter(e => e.day && e.day >= hoje)
    .sort(porDiaEHora)[0];
  if (proximo) {
    return {
      naAgenda: true, evento: proximo,
      tipo: tipoDoTitulo(proximo.title, equip.name),
      dia: proximo.day, hora: evTime(proximo.time),
      notas: String(equip.maint || '').trim(),
    };
  }
  // A antiga só conta com data: o `maint` sozinho são as notas de uma
  // manutenção agendada cujo evento já passou ou foi apagado.
  if (equip.maint && equip.maintDate) return { naAgenda: false, tipo: equip.maint, ate: equip.maintDate };
  return null;
};

// A linha curta, para a lista dos equipamentos: «Revisão · Qui 14/01 às 10:00».
export const linhaDaManutencao = (m) => {
  if (!m) return '';
  if (!m.naAgenda) return `${m.tipo} · até ${m.ate}`;
  return `${m.tipo} · ${diaCurtoDaSemana(m.dia)}${m.hora ? ` às ${m.hora}` : ''}`;
};

// A data por extenso, para a ficha: «14/01/2027 às 10:00».
export const quandoDaManutencao = (m) => {
  if (!m) return '';
  if (!m.naAgenda) return `a fazer até ${m.ate}`;
  return `${dmyDeChave(m.dia)}${m.hora ? ` às ${m.hora}` : ''} · na Agenda`;
};

// O dia, para contar quantos faltam: a chave do evento, ou o «até» antigo.
export const diaDaManutencao = (m) => (!m ? null : m.naAgenda ? m.dia : m.ate);
