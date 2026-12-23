import React, { useState, useMemo } from 'react';
import { View, Text, TextInput, Pressable } from 'react-native';

import { useStore } from './store';
import { S, R, FONT } from './theme';
import { EUR, plural } from './format';
import { SectionTitle, Linha, BotaoCompacto, Empty, Label, raioDoCampo } from './ui';
import Icon from './Icon';
import Sheet from './Sheet';
import { sugestoes, existe, quandoFoi, ritmoDe } from './artigos-da-casa';
import CampoDoRitmo from './CampoDoRitmo';
import { ListaDeEscolha } from './CampoDeEscolha';
import { nomeDoCorredor } from './data';

// ── A lista que sugere (22/12/2026) ─────────────────────────────────────────
//
// O desenho B de `design/compras-com-despensa.dc.html`, escolhido pelo dono da
// casa («avança com a lista que sugere»). Três peças, as mesmas no telemóvel e
// no computador:
//
//   - `PorNaLista`: um campo no topo. Ao escrever aparecem os artigos que a
//     casa já conhece — «det» dá «Detergente da roupa» — com «Pôr». Só se
//     oferece «Criar» quando o nome não existe.
//   - `EstaNaAltura`: os artigos cujo ritmo venceu, com «Ainda há» (conta como
//     comprado hoje) e «Pôr»; e «Pôr todos».
//   - `ArtigosDaCasa`: todos, por corredor, para mudar o ritmo de cada um.
//
// ⚠ Só dos ADULTOS: os produtos são uma coleção de adultos (o servidor não os
// devolve à criança), e o catálogo leva preços.

const Sub = ({ t, children }) => (
  <Text numberOfLines={2} style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 16, color: t.text3 }}>{children}</Text>
);
const Nome = ({ t, children }) => (
  <Text numberOfLines={2} style={{ fontFamily: FONT.body, fontSize: 15, color: t.text2 }}>{children}</Text>
);

export function PorNaLista({ t, user, onCriar }) {
  const st = useStore();
  const [texto, setTexto] = useState('');
  const catalogo = st.catalogoDaCasa();
  const achados = useMemo(() => sugestoes(catalogo, texto), [catalogo, texto]);
  const escrito = texto.trim();
  const novo = escrito && !existe(catalogo, escrito);
  const por = (a) => { st.porNaLista(a, user); setTexto(''); };

  return (
    <View style={{ gap: S.xs }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10,
        minHeight: 44, paddingHorizontal: 13, borderRadius: raioDoCampo(t),
        borderWidth: 1, borderColor: t.border, backgroundColor: t.card }}>
        <Icon name="plus" size={18} color={t.titulo} />
        <TextInput value={texto} onChangeText={setTexto}
          placeholder="Pôr na lista — escreva o nome" placeholderTextColor={t.text3}
          accessibilityLabel="Pôr na lista"
          autoCorrect={false} maxLength={60}
          onSubmitEditing={() => { if (achados[0] && !achados[0].naLista) por(achados[0]); else if (novo) onCriar(escrito); }}
          style={{ flex: 1, minWidth: 0, minHeight: 44, fontFamily: FONT.body,
            fontSize: 15, color: t.text2, outlineStyle: 'none' }} />
        {texto ? (
          <Pressable onPress={() => setTexto('')} accessibilityRole="button"
            accessibilityLabel="Limpar" style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', marginRight: -13 }}>
            <Icon name="close" size={18} color={t.text3} />
          </Pressable>
        ) : null}
      </View>
      {escrito ? (
        <View style={{ paddingHorizontal: S.xs }}>
          {achados.map((a, i) => (
            <Linha key={a.chave} t={t} last={!novo && i === achados.length - 1}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 48 }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Nome t={t}>{a.nome}</Nome>
                  <Sub t={t}>{[a.corredor, a.naLista ? 'já está na lista' : quandoFoi(a),
                    !a.naLista && a.preco ? EUR(a.preco) : null].filter(Boolean).join(' · ')}</Sub>
                </View>
                {a.naLista
                  ? <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>na lista</Text>
                  : <BotaoCompacto t={t} tom="comum" largura="conteudo" label="Pôr" etiqueta={`Pôr ${a.nome} na lista`} onPress={() => por(a)} />}
              </View>
            </Linha>
          ))}
          {novo ? (
            <Linha t={t} last>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 48 }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Nome t={t}>{`«${escrito}»`}</Nome>
                  <Sub t={t}>Artigo novo — escolhe-se o corredor</Sub>
                </View>
                <BotaoCompacto t={t} tom="contorno" largura="conteudo" label="Criar" etiqueta={`Criar ${escrito}`}
                  onPress={() => { onCriar(escrito); setTexto(''); }} />
              </View>
            </Linha>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

// `semTitulo` para quem já tem o título à volta; `vazio` diz o que mostrar
// sem nada na altura (no telemóvel a secção some, no computador diz-se).
export function EstaNaAltura({ t, user, vazio = null }) {
  const st = useStore();
  const naAltura = st.catalogoDaCasa().filter(a => a.naAltura);
  if (!naAltura.length && !vazio) return null;
  return (
    <View>
      <SectionTitle t={t} right={naAltura.length > 1 ? (
        <Pressable onPress={() => naAltura.forEach(a => st.porNaLista(a, user))} accessibilityRole="button"
          accessibilityLabel={`Pôr todos na lista · ${plural(naAltura.length, 'artigo', 'artigos')}`}
          style={{ minHeight: 44, minWidth: 44, justifyContent: 'center', paddingHorizontal: S.sm }}>
          <Text style={{ fontFamily: FONT.display, fontSize: 13, fontWeight: '700', color: t.actFg }}>Pôr todos</Text>
        </Pressable>
      ) : null}>{`Está na altura · ${naAltura.length}`}</SectionTitle>
      {naAltura.length ? (
        <View style={{ paddingHorizontal: S.xs }}>
          {naAltura.map((a, i) => (
            <Linha key={a.chave} t={t} last={i === naAltura.length - 1}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm, minHeight: 48 }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Nome t={t}>{a.nome}</Nome>
                  <Sub t={t}>{quandoFoi(a)}</Sub>
                </View>
                <BotaoCompacto t={t} tom="contorno" largura="conteudo" label="Ainda há"
                  etiqueta={`Ainda há ${a.nome}`} onPress={() => st.aindaHaDe(a.nome, a.corredor)} />
                <BotaoCompacto t={t} tom="comum" largura="conteudo" label="Pôr"
                  etiqueta={`Pôr ${a.nome} na lista`} onPress={() => st.porNaLista(a, user)} />
              </View>
            </Linha>
          ))}
        </View>
      ) : (
        <Text style={{ fontFamily: FONT.ui, fontSize: 12.5, color: t.text3, paddingHorizontal: S.xs }}>{vazio}</Text>
      )}
    </View>
  );
}

// A linha que abre a folha de todos os artigos.
export function LinhaDosArtigos({ t, onPress }) {
  const st = useStore();
  const n = st.catalogoDaCasa().length;
  if (!n) return null;
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      accessibilityLabel={`Artigos da casa · ${plural(n, 'artigo', 'artigos')}`}
      style={({ pressed }) => ({ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: S.md,
        paddingHorizontal: S.xs, opacity: pressed ? 0.6 : 1, borderBottomWidth: 1, borderBottomColor: t.divider })}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontFamily: FONT.body, fontSize: 15, color: t.text2 }}>Artigos da casa</Text>
        <Sub t={t}>{`${plural(n, 'artigo', 'artigos')} · por corredor, e o ritmo de cada um`}</Sub>
      </View>
      <Icon name="caretRight" size={18} color={t.text3} />
    </Pressable>
  );
}

// Arrumar um artigo (22/12/2026): «Mudar o nome», «Juntar com outro…» e
// «Tirar», dentro do artigo aberto e na mesma folha. Cada uma abre o seu
// passo no lugar dos botões — e do ritmo (`aoMudar`), porque duas perguntas
// seguidas pareciam a mesma. Ver `mudarNomeDoArtigo`, `juntarArtigos` e
// `tirarDosArtigos` em src/store.jsx.
const Acao = ({ t, label, etiqueta, dica, onPress }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={etiqueta} accessibilityHint={dica}
    style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', paddingRight: S.md, opacity: pressed ? 0.6 : 1 })}>
    <Text style={{ fontFamily: FONT.ui, fontSize: 14, fontWeight: '600', color: t.actFg }}>{label}</Text>
  </Pressable>
);
const Explica = ({ t, children, forte = false }) => (
  <Text style={{ fontFamily: FONT.ui, fontSize: forte ? 13 : 12, lineHeight: forte ? 19 : 17, color: forte ? t.text2 : t.text3 }}>{children}</Text>
);
const Botoes = ({ t, children }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.sm }}>{children}</View>;

function ArrumarArtigo({ t, artigo, catalogo, aoFeito, aoMudar }) {
  const st = useStore();
  // null | 'nome' | 'escolher' | 'tirar' | o artigo com que se vai juntar
  const [passo, setPassoAqui] = useState(null);
  const [nome, setNome] = useState(artigo.nome);
  const [erro, setErro] = useState('');
  const setPasso = (v) => { setPassoAqui(v); setErro(''); if (aoMudar) aoMudar(!!v); };
  const outros = catalogo.filter(a => a.chave !== artigo.chave);
  const cancelar = <BotaoCompacto t={t} tom="contorno" largura="conteudo" label="Cancelar" etiqueta="Cancelar" onPress={() => setPasso(null)} />;

  if (!passo) {
    return (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: S.sm }}>
        <Acao t={t} label="Mudar o nome" etiqueta={`Mudar o nome de ${artigo.nome}`}
          onPress={() => { setNome(artigo.nome); setPasso('nome'); }} />
        {outros.length ? (
          <Acao t={t} label="Juntar com outro…" etiqueta={`Juntar ${artigo.nome} com outro artigo`}
            dica="Para dois artigos que são o mesmo, escritos de duas maneiras" onPress={() => setPasso('escolher')} />
        ) : null}
        {artigo.naLista ? null : (
          <Acao t={t} label="Tirar" etiqueta={`Tirar ${artigo.nome} dos artigos da casa`}
            dica="Deixa de ser sugerido até voltar a ser comprado" onPress={() => setPasso('tirar')} />
        )}
      </View>
    );
  }
  if (passo === 'nome') {
    const escrito = nome.trim();
    const guardar = () => {
      const e = st.mudarNomeDoArtigo(artigo, escrito);
      if (e) setErro(e); else aoFeito();
    };
    return (
      <View style={{ gap: S.sm }}>
        <Label t={t}>Nome</Label>
        <TextInput value={nome} onChangeText={(v) => { setNome(v); setErro(''); }} autoFocus maxLength={80}
          accessibilityLabel={`Nome novo de ${artigo.nome}`} onSubmitEditing={guardar}
          style={{ minHeight: 44, paddingHorizontal: 13, borderRadius: raioDoCampo(t), borderWidth: 1, borderColor: erro ? t.state.err : t.border,
            backgroundColor: t.card, fontFamily: FONT.body, fontSize: 15, color: t.text2, outlineStyle: 'none' }} />
        {erro ? <Text style={{ fontFamily: FONT.ui, fontSize: 12, lineHeight: 17, color: t.state.errTexto }}>{erro}</Text>
          : <Explica t={t}>As compras, os preços e as faturas com o nome antigo continuam a contar, e a lista desta ida passa ao nome novo.</Explica>}
        <Botoes t={t}>
          {cancelar}
          <BotaoCompacto t={t} tom="comum" largura="conteudo" label="Guardar" etiqueta={`Guardar o nome de ${artigo.nome}`}
            disabled={!escrito || escrito === artigo.nome} onPress={guardar} />
        </Botoes>
      </View>
    );
  }
  if (passo === 'tirar') {
    return (
      <View style={{ gap: S.sm }}>
        <Explica t={t} forte>{`«${artigo.nome}» sai dos artigos da casa: deixa de aparecer nas sugestões e em «Está na altura».`}</Explica>
        <Explica t={t}>Volta sozinho se for comprado ou posto na lista outra vez. Os preços que a casa pagou ficam em Produtos e preços.</Explica>
        <Botoes t={t}>
          {cancelar}
          <BotaoCompacto t={t} tom="comum" largura="conteudo" label="Tirar" etiqueta={`Tirar ${artigo.nome} dos artigos da casa`}
            onPress={() => { const e = st.tirarDosArtigos(artigo); if (e) setErro(e); else aoFeito(); }} />
        </Botoes>
        {erro ? <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.state.errTexto }}>{erro}</Text> : null}
      </View>
    );
  }
  if (passo === 'escolher') {
    return (
      <View style={{ gap: S.sm }}>
        <Label t={t}>{`«${artigo.nome}» é o mesmo que`}</Label>
        <ListaDeEscolha t={t} valor={null} nomeDaLista="Artigos da casa"
          opcoes={outros.map(a => ({ valor: a.chave, titulo: a.nome, sub: [a.corredor, quandoFoi(a)].filter(Boolean).join(' · ') }))}
          aoEscolher={(chave) => setPasso(outros.find(a => a.chave === chave) || null)} />
        <Botoes t={t}>{cancelar}</Botoes>
      </View>
    );
  }
  const para = passo;
  return (
    <View style={{ gap: S.sm }}>
      <Explica t={t} forte>
        {`«${artigo.nome}» passa a ser «${para.nome}». As compras, os preços e as faturas de um contam no outro, e fica o corredor e o ritmo de «${para.nome}».`}
      </Explica>
      <Explica t={t}>{`Desfaz-se com «Desligar» na ficha de «${para.nome}», em Produtos e preços.`}</Explica>
      <Botoes t={t}>
        {cancelar}
        <BotaoCompacto t={t} tom="comum" largura="conteudo" label="Juntar" etiqueta={`Juntar ${artigo.nome} com ${para.nome}`}
          onPress={() => { st.juntarArtigos(artigo, para); aoFeito(); }} />
      </Botoes>
    </View>
  );
}

// A folha: todos, por corredor. Tocar no nome mostra o ritmo — DENTRO da
// mesma folha, com a lista de escolha, e não numa segunda por cima.
export function ArtigosDaCasa({ t, user, onClose }) {
  const st = useStore();
  const [aberto, setAbertoAqui] = useState(null);   // a chave do artigo com o ritmo à vista
  const [juntando, setJuntando] = useState(false);
  const setAberto = (v) => { setAbertoAqui(v); setJuntando(false); };
  const catalogo = st.catalogoDaCasa();
  const corredores = [...new Set(catalogo.map(a => nomeDoCorredor(a.corredor)))]
    .sort((a, b) => a.localeCompare(b, 'pt'));
  return (
    <Sheet t={t} title="Artigos da casa" sub="O que a casa já comprou, e de quanto em quanto tempo" onClose={onClose}>
      {!catalogo.length ? (
        <Empty t={t} icon="fileDone" title="Ainda não há artigos da casa."
          hint="Aparecem aqui os artigos das idas fechadas e os das faturas lidas." />
      ) : corredores.map(cor => {
        const doCorredor = catalogo.filter(a => nomeDoCorredor(a.corredor) === cor);
        return (
          <View key={cor}>
            <SectionTitle t={t}>{`${cor} · ${doCorredor.length}`}</SectionTitle>
            <View style={{ paddingHorizontal: S.xs }}>
              {doCorredor.map((a, i) => (
                <Linha key={a.chave} t={t} last={i === doCorredor.length - 1}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 48 }}>
                    <Pressable onPress={() => setAberto(aberto === a.chave ? null : a.chave)} accessibilityRole="button"
                      accessibilityLabel={`${a.nome} · ${ritmoDe(a.ritmo).titulo}`}
                      accessibilityHint="Mostra de quanto em quanto tempo se compra"
                      style={{ flex: 1, gap: 2, minHeight: 44, justifyContent: 'center' }}>
                      <Nome t={t}>{a.nome}</Nome>
                      <Sub t={t}>{quandoFoi(a)}</Sub>
                    </Pressable>
                    {a.naLista
                      ? <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>na lista</Text>
                      : <BotaoCompacto t={t} tom="comum" largura="conteudo" label="Pôr" etiqueta={`Pôr ${a.nome} na lista`} onPress={() => st.porNaLista(a, user)} />}
                  </View>
                  {aberto === a.chave ? (
                    <View style={{ paddingBottom: S.md, gap: S.sm }}>
                      {juntando ? null : (
                        <CampoDoRitmo t={t} dentroDeFolha valor={a.ritmo}
                          aoEscolher={(ritmo) => { st.ritmoDoArtigo(a.nome, a.corredor, ritmo); setAberto(null); }} />
                      )}
                      <ArrumarArtigo t={t} artigo={a} catalogo={catalogo} aoMudar={setJuntando}
                        aoFeito={() => setAberto(null)} />
                    </View>
                  ) : null}
                </Linha>
              ))}
            </View>
          </View>
        );
      })}
    </Sheet>
  );
}
