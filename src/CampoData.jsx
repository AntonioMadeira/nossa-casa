import React, { useState } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { S, R, FONT } from './theme';
import { MONTHS, WD_SHORT, TODAY, TODAY_KEY, dkey, parseKey, chaveDeDMY, dmyDeChave, dayLabel, pad2 } from './format';
import { Tap, raioDoCampo, raioDoToque, raioDoCartao } from './ui';
import Icon from './Icon';

// Um campo de data: escreve-se, ou escolhe-se no calendário.
//
// As duas coisas, e não uma. Quem sabe a data escreve-a mais depressa do que
// navega até ela — uma garantia de 2027 são catorze toques na seta do mês. E
// quem não sabe («a consulta é na terça a seguir») não a consegue escrever sem
// primeiro ir a um calendário noutro sítio.
//
// Antes disto havia os dois males: campos de texto sozinhos na Saúde e nos
// Equipamentos, e no «Agendar Evento» um botão cujo `onPress` era um corpo
// vazio com um comentário lá dentro a dizer «será implementado com date
// picker». Um controlo que parece tocável e não faz nada é o defeito que o
// CLAUDE.md manda não repetir, e estava no meio do caminho de marcar um evento.
//
// ⚠ Esse comentário estava aqui CITADO, com as barras e os asteriscos, e era
// uma armadilha: um comentário de linha que contém a abertura de um bloco
// engana todos os guardas desta casa que leem código como texto. Ver
// `__tests__/um-comentario-nao-abre-um-bloco.test.js`.
//
// O valor entra e sai em chave (`d2026-08-20`), que é como a app guarda datas.
// O que se escreve é dd/mm/aaaa, que é como se lê em português.

// O que se mostra na caixa: `dmyDeChave` vive no format.js, com o inverso.
const paraTexto = dmyDeChave;

// Barras automáticas: escreve-se 15092026 e sai 15/09/2026. Sem isto, um campo
// de data obriga a três toques em teclas que num teclado numérico de telemóvel
// nem sequer estão à vista.
const comBarras = (texto) => {
  const so = String(texto).replace(/\D/g, '').slice(0, 8);
  if (so.length <= 2) return so;
  if (so.length <= 4) return `${so.slice(0, 2)}/${so.slice(2)}`;
  return `${so.slice(0, 2)}/${so.slice(2, 4)}/${so.slice(4)}`;
};

// A grelha do mês, de segunda a domingo. É a mesma forma que a Agenda usa —
// mesmos dias da semana, mesma ordem, mesmo destaque de hoje.
const grelhaDoMes = (y, m) => {
  const primeiro = new Date(y, m, 1);
  const dias = new Date(y, m + 1, 0).getDate();
  // getDay(): 0 = domingo. A semana desta app começa à segunda.
  const desloca = (primeiro.getDay() + 6) % 7;
  const celulas = [...Array(desloca).fill(null),
    ...Array.from({ length: dias }, (_, i) => i + 1)];
  while (celulas.length % 7) celulas.push(null);
  const linhas = [];
  for (let i = 0; i < celulas.length; i += 7) linhas.push(celulas.slice(i, i + 7));
  return linhas;
};

// ── A hora, quando o campo também a pede ─────────────────────────────────────
//
// `hora` e `onHora` são opcionais: sem eles este componente é exactamente o que
// era, e os ecrãs que já o usam não mudam nada.
//
// Com eles, o dia e a hora passam a ser UM controlo — que é o ponto 5 da
// revalidação da Saúde. Estavam dois: um `CampoData` e um `TextInput` com
// placeholder «hh:mm», e a hora escrevia-se à mão em todos os ecrãs da app.
//
// ⚠ O que NÃO se faz aqui é trocar o campo de texto da data por uma linha de
// resumo, como o protótipo mostra. A app decidiu o contrário e registou-o na
// 1.6.0 — «datas escrevem-se à mão ou escolhem-se no calendário, em todos os
// ecrãs» — e desfazer isso num ecrã só deixava a app com duas maneiras de
// escrever uma data. O que o ponto 5 pede em substância é que o dia e a hora
// sejam uma coisa, e que a hora não seja texto livre. É isso que está feito.
const HORAS = Array.from({ length: 24 }, (_, i) => i);
const MINUTOS = [0, 15, 30, 45];
const doisDigitos = pad2;
const partesDaHora = (hhmm) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || '').trim());
  if (!m) return null;
  const [h, min] = [+m[1], +m[2]];
  if (h > 23 || min > 59) return null;
  return { h, min };
};

// `avisoSePassou` (02/12/2026): `true`, ou a frase a dizer. Liga-se onde a data
// é de uma coisa que VAI acontecer — uma consulta, um evento, um prazo. A
// «Consulta Otorrino» foi marcada para 03/11 em vez de 03/12, e nada disse que
// o dia já tinha passado. É um aviso e não um bloqueio: há datas no passado
// que são de propósito (registar uma consulta que já foi).
export default function CampoData({ t, valor, onChange, placeholder = 'dd/mm/aaaa',
  minimo, maximo, hora, onHora, avisoSePassou }) {
  const comHora = typeof onHora === 'function';
  const [texto, setTexto] = useState(paraTexto(valor));
  const [aberto, setAberto] = useState(false);
  const inicial = parseKey(valor) || TODAY;
  const [ym, setYm] = useState({ y: inicial.y, m: inicial.m });

  // O texto é a fonte enquanto se escreve; a chave só muda quando o que está
  // escrito é uma data inteira e possível. Assim escrever «15/0» não apaga o
  // que já lá estava, e «31/02/2026» não passa a 3 de março em silêncio.
  const escrever = (bruto) => {
    const v = comBarras(bruto);
    setTexto(v);
    const chave = chaveDeDMY(v);
    // ⚠ O mínimo e o máximo valiam só no calendário (22/12/2026): escrita à
    // mão, uma compra para o ano que vem passava. Fora do intervalo a data não
    // chega ao formulário, e a legenda diz porquê.
    if (chave && diaValido(v) && !foraDoIntervalo(chave)) onChange(chave);
    else if (chave && diaValido(v)) onChange(null);
    else if (v === '') onChange(null);
  };

  // `chaveDeDMY` aceita 31 em qualquer mês. Fevereiro não tem 31 dias, e uma
  // data que a app aceita e o calendário não mostra é uma data que ninguém
  // consegue corrigir.
  const diaValido = (v) => {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v);
    if (!m) return false;
    const [d, mes, ano] = [+m[1], +m[2], +m[3]];
    return d <= new Date(ano, mes, 0).getDate();
  };

  const escolher = (dia, mes = ym) => {
    const chave = dkey(mes.y, mes.m, dia);
    setTexto(paraTexto(chave));
    onChange(chave);
    // ⚠ Com hora, o painel FICA aberto: escolher o dia e ver o painel fechar
    // antes de se poder escolher a hora obrigava a reabri-lo, e a segunda
    // metade do controlo parecia não existir.
    if (!comHora) setAberto(false);
  };

  // A hora actual do campo, ou 09:00 — que é a hora com que uma consulta se
  // marca mais vezes, e é a que o protótipo mostra.
  const hp = partesDaHora(hora) || { h: 9, min: 0 };
  const porHora = (h, min) => onHora(`${doisDigitos(h)}:${doisDigitos(min)}`);

  const foraDoIntervalo = (chave) =>
    (minimo && chave < minimo) || (maximo && chave > maximo);
  const chaveEscrita = texto.length === 10 && diaValido(texto) ? chaveDeDMY(texto) : null;
  const escritaFora = chaveEscrita && foraDoIntervalo(chaveEscrita)
    ? (maximo && chaveEscrita > maximo
      ? (maximo === TODAY_KEY ? 'Essa data ainda não chegou.' : `Não pode ser depois de ${paraTexto(maximo)}.`)
      : (minimo === TODAY_KEY ? 'Essa data já passou.' : `Não pode ser antes de ${paraTexto(minimo)}.`))
    : null;
  const escritoMasInvalido = (texto.length === 10 && !diaValido(texto)) || !!escritaFora;

  // O que a caixa diz por baixo. Um campo de data tem três estados que valem a
  // pena distinguir, e antes tinha um: silêncio, ou vermelho.
  const horaValida = comHora ? !!partesDaHora(hora) : true;
  // Já passou? Com hora, conta o instante; sem ela, conta o dia — hoje ainda
  // não passou.
  const jaPassou = (() => {
    if (!avisoSePassou || !valor) return false;
    const o = parseKey(valor);
    if (!o) return false;
    if (comHora && hora && horaValida) {
      const [h, m] = String(hora).split(':').map(Number);
      return new Date(o.y, o.m, o.d, h, m) < new Date();
    }
    return valor < TODAY_KEY;
  })();
  const fraseDoAviso = typeof avisoSePassou === 'string' ? avisoSePassou
    : 'esta data já passou. Confirme se é mesmo esta.';

  const legenda = escritaFora ? { texto: escritaFora, cor: t.state.errTexto }
    : escritoMasInvalido ? { texto: 'Esse dia não existe nesse mês.', cor: t.state.errTexto }
    : (comHora && hora && !horaValida) ? { texto: 'Essa hora não existe.', cor: t.state.errTexto }
    : valor ? {
      // «Hoje, Quinta, 03/09 às 09:00» — o dia e a hora numa frase, que é o
      // que o protótipo mostra na linha de resumo.
      texto: dayLabel(valor).replace('Hoje · ', 'Hoje, ')
        + (comHora && horaValida && hora ? ` às ${hora}` : '')
        + (jaPassou ? ` — ${fraseDoAviso}` : ''),
      // `warnTexto`: o texto de aviso sobre as superfícies do tema (4,5:1 nos
      // doze temas), e não o `warn`, que é o do objeto gráfico.
      cor: jaPassou ? t.state.warnTexto : t.text3,
    }
    : { texto: comHora ? 'Escreva o dia, ou toque no calendário para o dia e a hora.'
                       : 'Escreva a data, ou toque no calendário.', cor: t.text3 };

  return (
    <View style={{ gap: S.md }}>
      {/* A caixa e o botão são uma coisa só: um contorno à volta dos dois, com
          uma divisória pelo meio. Estavam separados por um espaço, e liam-se
          como um campo e um botão sem relação — o botão parecia poder abrir
          outra coisa qualquer. */}
      {/* ⚠ O contorno é uma camada POR CIMA, e não a borda da caixa
          (22/12/2026). Com a borda, a caixa media 46 — 44 da caixa de texto
          mais um píxel de cada lado — e ao lado de um campo de 44 (o Preço, na
          ficha do equipamento) ficava 2 px mais baixa. Encolher a caixa de
          texto para 42 punha o botão do calendário abaixo dos 44 de alvo. */}
      <View style={{ flexDirection: 'row', alignItems: 'stretch',
        borderRadius: raioDoCampo(t), overflow: 'hidden',
        backgroundColor: t.card }}>
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
          zIndex: 1, borderWidth: 1, borderRadius: raioDoCampo(t),
          borderColor: escritoMasInvalido ? t.state.err : aberto ? t.accent : t.border }} />
        <TextInput
          value={texto}
          onChangeText={escrever}
          placeholder={placeholder}
          placeholderTextColor={t.text3}
          keyboardType="numeric"
          maxLength={10}
          accessibilityLabel="Data, em dia, mês e ano"
          // ⚠ `minWidth: 0` (06/12/2026). No navegador uma caixa de texto tem
          // uma largura mínima PRÓPRIA — a de uns vinte caracteres — e o
          // `flex: 1` não a encolhe abaixo disso. A meia largura («Comprado a»,
          // ao lado do Preço, na ficha do equipamento) a caixa empurrava o
          // botão do calendário para fora, e o `overflow: hidden` cortava-o:
          // via-se a divisória e mais nada. A largura toda escondia o defeito.
          style={{
            flex: 1, minWidth: 0, minHeight: 44, paddingHorizontal: S.md,
            fontFamily: FONT.body, fontSize: 15.5, color: t.text1,
          }}
        />
        <View style={{ width: 1, backgroundColor: t.border }} />
        <Pressable onPress={() => setAberto(a => !a)}
          accessibilityRole="button"
          accessibilityLabel={aberto ? 'Fechar o calendário' : 'Escolher no calendário'}
          accessibilityState={{ expanded: aberto }} aria-expanded={aberto}
          style={({ pressed }) => ({
            width: 46, flexShrink: 0, alignItems: 'center', justifyContent: 'center',
            backgroundColor: aberto ? t.subtle : pressed ? t.subtle : 'transparent',
          })}>
          <Icon name="calendar" size={19} color={aberto ? t.titulo : t.text3} />
        </Pressable>
      </View>

      <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, color: legenda.cor }}>
        {legenda.texto}
      </Text>

      {aberto ? (
        <View style={{ gap: S.md, borderWidth: 1, borderColor: t.border,
          borderRadius: raioDoCartao(t), backgroundColor: t.card, padding: 14 }}>
          {/* O cabeçalho: mês e ano ao centro, setas nas pontas com 44 de alvo.
              Tinham 4 de raio e liam-se como duas caixas soltas. */}
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Tap label="Mês anterior"
              onPress={() => setYm(v => (v.m === 0 ? { y: v.y - 1, m: 11 } : { ...v, m: v.m - 1 }))}
              style={{ borderRadius: raioDoToque(t) }}>
              <Icon name="caretLeft" size={18} color={t.text2} />
            </Tap>
            <Text style={{ flex: 1, textAlign: 'center', fontFamily: FONT.display,
              fontSize: 15, fontWeight: '600', color: t.text1 }}>
              {MONTHS[ym.m]} {ym.y}
            </Text>
            <Tap label="Mês seguinte"
              onPress={() => setYm(v => (v.m === 11 ? { y: v.y + 1, m: 0 } : { ...v, m: v.m + 1 }))}
              style={{ borderRadius: raioDoToque(t) }}>
              <Icon name="caretRight" size={18} color={t.text2} />
            </Tap>
          </View>

          <View style={{ flexDirection: 'row' }}>
            {WD_SHORT.map(w => (
              <Text key={w} style={{ flex: 1, textAlign: 'center', fontFamily: FONT.ui,
                fontSize: 11, fontWeight: '600', color: t.slate }}>{w}</Text>
            ))}
          </View>

          <View style={{ gap: S.xs }}>
            {grelhaDoMes(ym.y, ym.m).map((linha, li) => (
              <View key={li} style={{ flexDirection: 'row' }}>
                {linha.map((dia, di) => {
                  if (!dia) return <View key={di} style={{ flex: 1, height: 44 }} />;
                  const chave = dkey(ym.y, ym.m, dia);
                  const hoje = ym.y === TODAY.y && ym.m === TODAY.m && dia === TODAY.d;
                  const escolhido = chave === valor;
                  const fora = foraDoIntervalo(chave);
                  return (
                    <Pressable key={di} onPress={() => { if (!fora) escolher(dia); }} disabled={fora}
                      accessibilityRole="button"
                      accessibilityLabel={`${dia} de ${MONTHS[ym.m].toLowerCase()} de ${ym.y}`}
                      accessibilityState={{ selected: escolhido, disabled: fora }} aria-pressed={escolhido}
                      style={({ pressed }) => ({
                        flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center',
                        opacity: fora ? 0.25 : (pressed ? 0.6 : 1),
                      })}>
                      {/* O dia escolhido é um disco cheio na cor de ação; hoje é
                          um contorno. Antes o escolhido levava um contorno de 2
                          e hoje um fundo `chrome` — dois destaques do mesmo
                          peso, e o olho não sabia qual era a resposta. */}
                      <View style={{
                        width: 36, height: 36, borderRadius: R.pill,
                        alignItems: 'center', justifyContent: 'center',
                        backgroundColor: escolhido ? t.accent : 'transparent',
                        borderWidth: hoje && !escolhido ? 1 : 0, borderColor: t.accent,
                      }}>
                        <Text style={{ fontFamily: FONT.ui, fontSize: 14.5,
                          fontWeight: escolhido || hoje ? '600' : '400',
                          color: escolhido ? '#FFFFFF' : hoje ? t.actFg : t.text2 }}>
                          {dia}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>

          {/* ── A hora, por baixo do calendário ──────────────────────────
              «Calendário em cima, hora em baixo», que é a forma que o
              TAREFAS.md descreve para este controlo.

              ⚠ Um contador para a hora e pastilhas para os minutos, e não um
              rolo. Um rolo é um gesto novo numa app que não tem nenhum, e as
              24 horas em pastilhas não cabem nos 380 px úteis — foi medido.
              Assim são cinco alvos, todos de 44, e sem gesto novo.

              Os minutos são os quartos de hora. Quem precisar de 09:07 escreve
              no campo de texto lá em cima, que continua a aceitar tudo. */}
          {comHora ? (
            <View style={{ gap: S.md, borderTopWidth: 1, borderTopColor: t.divider, paddingTop: 14 }}>
              <Text style={{ fontFamily: FONT.ui, fontSize: 12, fontWeight: '600', color: t.slate }}>
                Hora
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
                <Tap label="Hora anterior"
                  onPress={() => porHora((hp.h + 23) % 24, hp.min)}
                  style={{ borderRadius: raioDoToque(t), borderWidth: 1, borderColor: t.border }}>
                  <Icon name="caretLeft" size={18} color={t.text2} />
                </Tap>
                <Text style={{ flex: 1, textAlign: 'center', fontFamily: FONT.display,
                  fontSize: 22, fontWeight: '600', color: t.text1 }}>
                  {doisDigitos(hp.h)}:{doisDigitos(hp.min)}
                </Text>
                <Tap label="Hora seguinte"
                  onPress={() => porHora((hp.h + 1) % 24, hp.min)}
                  style={{ borderRadius: raioDoToque(t), borderWidth: 1, borderColor: t.border }}>
                  <Icon name="caretRight" size={18} color={t.text2} />
                </Tap>
              </View>
              <View style={{ flexDirection: 'row', gap: S.sm }}>
                {MINUTOS.map(min => {
                  const escolhido = hp.min === min;
                  return (
                    <Pressable key={min} onPress={() => porHora(hp.h, min)}
                      accessibilityRole="button"
                      accessibilityLabel={`${doisDigitos(hp.h)}:${doisDigitos(min)}`}
                      accessibilityState={{ selected: escolhido }} aria-pressed={escolhido}
                      style={({ pressed }) => ({
                        flex: 1, minHeight: 44, borderRadius: raioDoToque(t), borderWidth: 1,
                        alignItems: 'center', justifyContent: 'center',
                        borderColor: escolhido ? t.accent : t.border,
                        backgroundColor: escolhido ? t.accent : pressed ? t.subtle : 'transparent',
                      })}>
                      <Text style={{ fontFamily: FONT.ui, fontSize: 14, fontWeight: '600',
                        color: escolhido ? '#FFFFFF' : t.text2 }}>
                        :{doisDigitos(min)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* Hoje a um toque. Numa app de casa a data que mais se escolhe é a
              de agora, e chegar-lhe obrigava a navegar de volta se já se tivesse
              saído do mês. */}
          <Pressable onPress={() => { setYm({ y: TODAY.y, m: TODAY.m }); escolher(TODAY.d, TODAY); }}
            accessibilityRole="button" accessibilityLabel="Escolher hoje"
            style={({ pressed }) => ({ minHeight: 44, alignItems: 'center', justifyContent: 'center',
              borderTopWidth: 1, borderTopColor: t.divider, opacity: pressed ? 0.6 : 1 })}>
            <Text style={{ fontFamily: FONT.ui, fontSize: 13, fontWeight: '600', color: t.actFg }}>
              Hoje
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
