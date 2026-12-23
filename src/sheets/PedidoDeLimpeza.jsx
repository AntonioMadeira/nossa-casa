import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useStore } from '../store';
import { S, R, FONT } from '../theme';
import { Primary, Tile, Linha, Avatar, avatarDe, MarcaDeEstado, raioDoToque } from '../ui';
import { useAcaoDaFolha } from '../Sheet';
import * as servidor from '../pocketbase';
import { INTERVALO_DA_FOLHA, hora, fraseDoFim } from '../pedido-de-limpeza';

// O «Começar de Zero» confirmado no telemóvel de cada administrador.
//
// 23/12/2026, 1.46.0 — opção A de
// `design/comecar-de-zero-no-telemovel-de-cada-um.dc.html`.
//
// ── Porque mudou ─────────────────────────────────────────────────────────────
//
// A folha antiga (`ConfirmarAdministradores`) pedia, NO TELEMÓVEL DE QUEM
// APAGA, a palavra-passe de todos os administradores. Quem entra pela Google
// pode não ter palavra-passe nenhuma — e a limpeza ficava bloqueada para
// sempre. E escrever a palavra-passe de outra pessoa no seu telemóvel nunca foi
// boa prática.
//
// ── Como é agora ─────────────────────────────────────────────────────────────
//
// `modo="pede"`: quem toca «Começar de Zero» confirma com a sua própria sessão,
// e a folha fica à espera — lê o pedido de quatro em quatro segundos. O botão
// «Apagar» só acorda quando todos confirmaram, e é QUEM PEDIU que apaga.
//
// `modo="confirma"`: o pedido aparece no «Precisa de Si» dos outros
// administradores (ver `App.jsx`); esta folha mostra-lhes o aviso inteiro e
// deixa-os confirmar ou recusar NO SEU aparelho.
//
// As regras são do servidor: só administradores leem e recusam, cada um na sua
// casa, e uma confirmação diz a QUE pedido diz que sim — 27 provas em
// `db/pocketbase/provar-limpar-casa.mjs`. Esta folha é a porta; o servidor é a
// fechadura.

export default function PedidoDeLimpeza({ t, user, modo = 'pede', aviso, pedidoInicial = null, onApagar, onFechar }) {
  const { s, membros: MEMBROS } = useStore();
  const administradores = Object.keys(MEMBROS).filter(n => s.roles[n] === 'admin');
  const sozinho = administradores.length <= 1;

  const [estado, setEstado] = useState({ pedido: pedidoInicial, fim: null, carregado: !!pedidoInicial });
  const [faltamAoPedir, setFaltamAoPedir] = useState(null);   // a resposta do próprio pedido
  const [erro, setErro] = useState(null);
  const [aFazer, setAFazer] = useState(false);
  const [confirmei, setConfirmei] = useState(false);
  const vivo = useRef(true);

  // ⚠ Tudo dentro do `try`: isto corre num relógio, e uma promessa rejeitada
  // sem ninguém à espera não aparece em lado nenhum — no Node deita o processo
  // abaixo (foi assim que a prova o apanhou), no navegador perde-se em silêncio.
  // Uma leitura que falha deixa o que se via, e a seguinte tenta outra vez.
  const ler = async () => {
    try {
      const d = await servidor.auth.pedidoDeLimpeza();
      if (!vivo.current || !d) return;
      setEstado({ pedido: d.pedido || null, fim: d.fim || null, carregado: true });
    } catch (e) { /* a próxima volta do relógio tenta outra vez */ }
  };

  useEffect(() => {
    vivo.current = true;
    (async () => {
      if (modo === 'pede') {
        try {
          const d = await servidor.auth.pedirLimpeza();
          if (vivo.current) setFaltamAoPedir(d.faltam || []);
        } catch (e) {
          if (vivo.current) setErro(e.message);
        }
      }
      await ler();
    })();
    const relogio = setInterval(ler, INTERVALO_DA_FOLHA);
    return () => { vivo.current = false; clearInterval(relogio); };
  }, []);

  const { pedido, fim, carregado } = estado;
  const confirmados = pedido ? pedido.confirmados : (sozinho ? [user] : []);
  const faltam = pedido ? pedido.faltam : (faltamAoPedir || administradores.filter(n => n !== user));
  // Sem pedido em curso numa casa com vários administradores, depois de ler:
  // ou acabou (há `fim`), ou expirou.
  const acabou = !sozinho && carregado && !pedido;
  const podeApagar = modo === 'pede' && !aFazer && (sozinho ? faltamAoPedir !== null : (!!pedido && pedido.faltam.length === 0));
  const euFalto = modo === 'confirma' && !!pedido && pedido.faltam.includes(user) && !confirmei;

  const apagar = async () => {
    setAFazer(true); setErro(null);
    try { await onApagar?.(); } catch (e) { if (vivo.current) setErro(e.message || 'Não foi possível apagar.'); }
    if (vivo.current) setAFazer(false);
  };
  const confirmar = async () => {
    setAFazer(true); setErro(null);
    try {
      await servidor.auth.confirmarPedidoDeLimpeza(pedido.desde);
      setConfirmei(true);
      await ler();
    } catch (e) { setErro(e.message); }
    setAFazer(false);
  };
  const recusar = async () => {
    setAFazer(true); setErro(null);
    try { await servidor.auth.recusarLimpeza(); onFechar(); }
    catch (e) { setErro(e.message); setAFazer(false); }
  };

  const frase = (n) => {
    if (confirmados.includes(n)) return 'confirmado';
    if (acabou) return '—';
    return n === user ? 'por confirmar' : `à espera · no telemóvel ${MEMBROS[n]?.fem ? 'dela' : 'dele'}`;
  };

  const acao = modo === 'pede'
    ? <Primary t={t} icon="trash" label={aFazer ? 'A apagar…' : 'Apagar os dados da casa'}
        disabled={!podeApagar} onPress={apagar} />
    : <Primary t={t} icon="trash" label={aFazer ? 'A confirmar…' : 'Confirmar que se apague'}
        disabled={!euFalto || aFazer} onPress={confirmar} />;

  return (
    <View style={{ gap: S.lg }}>
      {aviso ? <Tile t={t} kind="err" icon="warning">{aviso}</Tile> : null}

      {modo === 'confirma' && pedido ? (
        <Text style={{ fontFamily: FONT.ui, fontSize: 13, color: t.text3 }}>
          Pedido {MEMBROS[pedido.por]?.fem ? 'pela' : 'pelo'} {pedido.por} às {hora(pedido.desde)} · vale até {hora(pedido.ate)}
        </Text>
      ) : null}

      {!sozinho ? (
        <View>
          {administradores.map((n, i) => {
            const ok = confirmados.includes(n);
            return (
              <Linha key={n} t={t} last={i === administradores.length - 1}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 44 }}>
                  <Avatar {...avatarDe(n, MEMBROS[n], t.text3)} />
                  <Text style={{ flex: 1, fontFamily: FONT.body, fontSize: 15, color: t.text2 }}>{n}</Text>
                  <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: ok ? t.state.okTexto : t.text3 }}>{frase(n)}</Text>
                  {ok ? <MarcaDeEstado t={t} estado="marcado" /> : null}
                </View>
              </Linha>
            );
          })}
        </View>
      ) : null}

      {fim && !pedido ? (
        <Tile t={t} kind={fim.como === 'apagado' ? 'info' : 'warn'}>{fraseDoFim(fim, user)}</Tile>
      ) : acabou && carregado ? (
        <Tile t={t} kind="warn">O pedido expirou ao fim de 30 minutos. Nada foi apagado.</Tile>
      ) : null}

      {modo === 'pede' && pedido && pedido.faltam.length ? (
        <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 18, color: t.text3 }}>
          O pedido aparece no Início {pedido.faltam.length === 1
            ? `${MEMBROS[pedido.faltam[0]]?.fem ? 'da' : 'do'} ${pedido.faltam[0]}`
            : `de ${pedido.faltam.join(' e de ')}`}. Vale até às {hora(pedido.ate)}. Esta folha atualiza-se sozinha.
        </Text>
      ) : null}
      {modo === 'confirma' && confirmei && pedido ? (
        <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 18, color: t.text3 }}>
          A sua confirmação ficou registada. Quem apaga é {pedido.por}, no seu telemóvel.
        </Text>
      ) : null}

      {erro ? <Tile t={t} kind="err">{erro}</Tile> : null}

      {useAcaoDaFolha(acao)}

      {/* A saída. Quem pede pode cancelar o pedido; quem confirma pode
          recusar. Contorno, e não preenchimento: é desistir, não agir. */}
      {(() => {
        const cancela = !acabou && !!pedido && (modo === 'pede' || euFalto);
        const rotulo = cancela ? (modo === 'pede' ? 'Cancelar o pedido' : 'Recusar') : 'Fechar';
        return (
          <Pressable onPress={cancela ? recusar : onFechar} disabled={aFazer}
            accessibilityRole="button" accessibilityLabel={rotulo}
            style={({ pressed }) => ({ minHeight: 48, borderRadius: raioDoToque(t), borderWidth: 1,
              borderColor: t.border, alignItems: 'center', justifyContent: 'center',
              backgroundColor: pressed ? t.subtle : 'transparent' })}>
            <Text style={{ fontFamily: FONT.display, fontSize: 15, fontWeight: '500', color: t.text2 }}>{rotulo}</Text>
          </Pressable>
        );
      })()}
    </View>
  );
}
