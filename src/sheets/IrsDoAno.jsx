import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { useStore } from '../store';
import { S, R, FONT } from '../theme';
import { EUR, TODAY } from '../format';
import { Label, Linha, Avatar, avatarDe, Segmented, raioDoCampo, raioDoToque } from '../ui';
import Icon from '../Icon';
import Sheet from '../Sheet';
import { useIsDesktop } from '../desktop/useIsDesktop';
import EditarDespesa from './EditarDespesa';
import { resumoDoIrs, nomeDaCategoria, CATEGORIAS_IRS, SEM_NIF, formatarNif, nifValido, prazoDoIrs } from '../fatura-qr';

/**
 * O IRS do ano, por pessoa (21/12/2026 — o desenho C, com o prazo do D, de
 * `design/fatura-irs-escola.dc.html`).
 *
 * Cada pessoa com o total das faturas com o NIF dela e as categorias; tocar
 * abre as faturas, e cada uma tem a caixa «confirmada no e-Fatura» — que se
 * marca À MÃO, depois de lá ir ver: o e-Fatura não tem acesso para
 * particulares, e a app não finge que fala com a AT. No computador, por cima,
 * a tabela inteira: categorias nas linhas, pessoas nas colunas.
 *
 * As faturas sem NIF de ninguém da casa aparecem à parte e NÃO somam: no
 * e-Fatura não estão, e somá-las prometia uma dedução que não existe.
 *
 * ⚠ Um total é a soma do que se mostra: o de cada pessoa é a soma das
 * categorias dela, e o da casa é a soma das pessoas (`resumoDoIrs`).
 */

// O ano que interessa: até junho, o que se declara agora (o anterior); depois,
// o que está a correr.
export const anoDoIrs = (hoje = TODAY) => (hoje.m <= 5 ? hoje.y - 1 : hoje.y);

// O aviso que está sempre no topo da folha (1.58.0).
export const AVISO_DOS_VALORES = 'Estes valores podem não estar corretos: confirme-os no e-Fatura, que é onde contam.';

const ddmm = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

export default function IrsDoAno({ t, onClose, anoInicial }) {
  const { membros: MEMBERS, s, faturasDoAno, marcarNoEfatura, guardarNif } = useStore();
  const desktop = useIsDesktop();
  const [ano, setAno] = useState(anoInicial || anoDoIrs());
  const [lista, setLista] = useState(null);
  const [aberta, setAberta] = useState(null);       // a pessoa aberta
  const [aEditar, setAEditar] = useState(null);     // { nome, nif }
  const [aCorrigir, setACorrigir] = useState(null); // a linha crua da fatura (1.58.0)

  useEffect(() => {
    let vivo = true;
    setLista(null);
    faturasDoAno(ano).then(l => { if (vivo) setLista(l); }).catch(() => { if (vivo) setLista([]); });
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ano]);

  const r = lista ? resumoDoIrs(lista, ano) : null;
  const pessoas = Object.keys(MEMBERS);
  const prazo = prazoDoIrs(TODAY);

  const marcar = async (f) => {
    const nova = await marcarNoEfatura(f, !f.confirmada).catch(() => null);
    if (nova) setLista(l => l.map(x => (x.id === f.id ? nova : x)));
  };

  const reler = () => faturasDoAno(ano).then(setLista).catch(() => {});

  // ── Uma fatura, com a caixa do e-Fatura ───────────────────────────────────
  //
  // ⚠ Dois alvos LADO A LADO, nunca um dentro do outro (erro 6): a caixa
  // marca o e-Fatura, e o resto da linha abre a folha «Despesa» para a corrigir
  // ou apagar (1.58.0). Só as faturas do servidor têm linha crua — as locais
  // não se corrigem, e não se tocam.
  const linhaDaFatura = (f, comCaixa, last) => (
    <Linha key={f.id} t={t} last={last}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
        {comCaixa ? (
          <Pressable onPress={() => marcar(f)} accessibilityRole="checkbox" accessibilityState={{ checked: f.confirmada }}
            aria-checked={f.confirmada} accessibilityLabel={`${f.loja || 'Fatura'} de ${ddmm(f.data)} confirmada no e-Fatura`}
            style={{ width: 44, height: 44, marginLeft: -S.md, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 22, height: 22, borderRadius: R.sm, borderWidth: 1.75,
              borderColor: f.confirmada ? t.actBrd : t.border, backgroundColor: f.confirmada ? t.actBg : 'transparent',
              alignItems: 'center', justifyContent: 'center' }}>
              {f.confirmada ? <Icon name="check" size={14} color={t.actFg} /> : null}
            </View>
          </Pressable>
        ) : null}
        <Pressable onPress={() => setACorrigir(f.linha)} disabled={!f.linha}
          accessibilityRole="button" accessibilityLabel={`${f.loja || 'Fatura'} de ${ddmm(f.data)}, ${EUR(f.valor)}. Corrigir ou apagar`}
          style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: S.md, opacity: pressed ? 0.6 : 1 })}>
          <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
            <Text numberOfLines={1} style={{ fontFamily: FONT.body, fontSize: 15, color: t.text1 }}>{f.loja || `NIF ${formatarNif(f.nifEmitente)}`}</Text>
            <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.text3 }}>
              {`${ddmm(f.data)} · ${nomeDaCategoria(f.categoria)}${f.categoria === 'saude' && comCaixa && !f.confirmada ? ' · receita até 15/02' : ''}`}
            </Text>
          </View>
          <Text style={{ fontFamily: FONT.ui, fontSize: 13, color: t.text2 }}>{EUR(f.valor)}</Text>
        </Pressable>
      </View>
    </Linha>
  );

  // ── Uma pessoa ────────────────────────────────────────────────────────────
  const linhaDaPessoa = (nome) => {
    const p = r.pessoas[nome] || { total: 0, porCategoria: {}, faturas: [] };
    const cats = Object.entries(p.porCategoria).map(([c, v]) => `${nomeDaCategoria(c)} ${EUR(v)}`).join(' · ');
    const aberto = aberta === nome;
    const semNif = !s.nifs || !s.nifs[nome];
    return (
      <View key={nome}>
        <Linha t={t}>
          <Pressable onPress={() => setAberta(aberto ? null : nome)} disabled={!p.faturas.length}
            accessibilityRole="button" accessibilityState={{ expanded: aberto }} aria-expanded={aberto}
            accessibilityLabel={`${nome} · ${EUR(p.total)}`}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 44, opacity: pressed ? 0.6 : 1 })}>
            <Avatar {...avatarDe(nome, MEMBERS[nome], t.text3)} size={28} />
            <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
              <Text numberOfLines={1} style={{ fontFamily: FONT.body, fontSize: 15, color: t.text1 }}>
                {nome}{MEMBERS[nome] && MEMBERS[nome].kid ? ' · dependente' : ''}
              </Text>
              <Text numberOfLines={2} style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.text3 }}>
                {p.faturas.length ? cats : semNif ? 'Sem NIF guardado — indique-o abaixo' : 'Sem faturas com este NIF'}
              </Text>
            </View>
            <Text style={{ fontFamily: FONT.ui, fontSize: 13, color: t.text2 }}>{EUR(p.total)}</Text>
            {p.faturas.length ? <Icon name={aberto ? 'caretUp' : 'caretDown'} size={18} color={t.text3} /> : null}
          </Pressable>
        </Linha>
        {aberto ? (
          <View style={{ paddingLeft: S.xl }}>
            {p.faturas.map((f, i) => linhaDaFatura(f, true, i === p.faturas.length - 1))}
          </View>
        ) : null}
      </View>
    );
  };

  // ── A tabela do computador ────────────────────────────────────────────────
  const tabela = () => {
    const cats = CATEGORIAS_IRS.filter(c => c.id !== 'nenhuma' && pessoas.some(n => (r.pessoas[n] || {}).porCategoria?.[c.id]));
    const cel = (txt, forte, largura = 96, alinhar = 'right') => (
      <Text style={{ width: largura, textAlign: alinhar, fontFamily: forte ? FONT.display : FONT.ui, fontSize: 13, color: forte ? t.text1 : t.text2 }}>{txt}</Text>
    );
    const linha = (chave, filhos, ultima) => (
      <View key={chave} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40, borderBottomWidth: ultima ? 0 : 1, borderBottomColor: t.divider }}>{filhos}</View>
    );
    return (
      <View>
        {linha('cab', <>
          <View style={{ flex: 1 }}><Label t={t}>Categoria</Label></View>
          {pessoas.map(n => <View key={n} style={{ width: 96, alignItems: 'flex-end' }}><Avatar {...avatarDe(n, MEMBERS[n], t.text3)} size={22} /></View>)}
          <View style={{ width: 96, alignItems: 'flex-end' }}><Label t={t}>Casa</Label></View>
        </>)}
        {cats.map(c => linha(c.id, <>
          <Text style={{ flex: 1, fontFamily: FONT.body, fontSize: 14, color: t.text1 }}>{c.nome}</Text>
          {pessoas.map(n => <React.Fragment key={n}>{cel((r.pessoas[n] || {}).porCategoria?.[c.id] ? EUR(r.pessoas[n].porCategoria[c.id]) : '—')}</React.Fragment>)}
          {cel(EUR(pessoas.reduce((a, n) => a + ((r.pessoas[n] || {}).porCategoria?.[c.id] || 0), 0)))}
        </>))}
        {linha('tot', <>
          <Text style={{ flex: 1, fontFamily: FONT.display, fontSize: 14, color: t.text1 }}>Total</Text>
          {pessoas.map(n => <React.Fragment key={n}>{cel(r.pessoas[n] ? EUR(r.pessoas[n].total) : '—', true)}</React.Fragment>)}
          {cel(EUR(r.total), true)}
        </>, true)}
      </View>
    );
  };

  const semNif = r && r.pessoas[SEM_NIF];
  const anos = [anoDoIrs() - 1, anoDoIrs()].filter((a, i, l) => l.indexOf(a) === i);

  return (
    <Sheet t={t} title={`IRS de ${ano}`} sub="Faturas com o NIF de cada pessoa · a declarar no ano seguinte" onClose={onClose}>
      {/* ⚠ O AVISO FIXO (1.58.0). Pedido dele: «avisar sempre que se
          consultarem os valores, podem não estar corretos». A app não fala com
          a AT, e uma despesa pode ter sido corrigida ou apagada aqui sem o ter
          sido lá. Está sempre, no topo, antes de qualquer número — também
          enquanto a lista carrega. Escolheu este sítio (e só este) a 23/12/2026. */}
      <View style={{ flexDirection: 'row', gap: S.md, alignItems: 'flex-start' }}>
        <Icon name="warning" size={20} color={t.state.warnTexto} />
        <Text style={{ flex: 1, fontFamily: FONT.body, fontSize: 14, lineHeight: 20, color: t.text2 }}>
          {AVISO_DOS_VALORES}
        </Text>
      </View>

      <Segmented t={t} value={ano} onChange={setAno} options={anos.map(a => ({ value: a, label: String(a) }))} />

      {!r ? (
        <Text style={{ fontFamily: FONT.ui, fontSize: 13, color: t.text3 }}>A ler as faturas do ano…</Text>
      ) : (
        <>
          <View style={{ gap: 2 }}>
            <Label t={t}>Despesas com NIF da casa</Label>
            <Text style={{ fontFamily: FONT.display, fontSize: 28, color: t.text1 }}>{EUR(r.total)}</Text>
            <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.text3 }}>
              {r.confirmaveis
                ? `${r.confirmadas} de ${r.confirmaveis} marcadas como confirmadas no e-Fatura`
                : 'Ainda não há faturas lidas com o NIF de alguém da casa'}
            </Text>
          </View>

          {prazo && prazo.ano === ano ? (
            <View style={{ flexDirection: 'row', gap: S.md, alignItems: 'flex-start' }}>
              <Icon name="clock" size={20} color={t.state.warnTexto} />
              <Text style={{ flex: 1, fontFamily: FONT.body, fontSize: 14.5, lineHeight: 21, color: t.text2 }}>
                {prazo.dias === 0 ? 'Hoje é o último dia' : `Faltam ${prazo.dias === 1 ? '1 dia' : `${prazo.dias} dias`}`} para confirmar as faturas no e-Fatura (25/02).
                {prazo.receitas != null ? ' As receitas da farmácia associam-se até 15/02.' : ''}
              </Text>
            </View>
          ) : null}

          {desktop && r.total > 0 ? tabela() : null}

          <View>
            {pessoas.map(linhaDaPessoa)}
          </View>

          {semNif && semNif.faturas.length ? (
            <View style={{ gap: S.sm }}>
              <Label t={t}>{`Sem NIF de ninguém da casa · ${EUR(semNif.total)}, não conta`}</Label>
              {semNif.faturas.map((f, i) => linhaDaFatura(f, false, i === semNif.faturas.length - 1))}
            </View>
          ) : null}

          {/* O NIF de cada pessoa: é com ele que a fatura sabe de quem é. */}
          <View style={{ gap: S.sm }}>
            <Label t={t}>NIF de cada pessoa</Label>
            {pessoas.map((nome, i) => (
              aEditar && aEditar.nome === nome ? (
                <View key={nome} style={{ gap: S.sm, paddingVertical: S.sm }}>
                  <TextInput value={aEditar.nif} autoFocus inputMode="numeric" maxLength={9}
                    onChangeText={(v) => setAEditar({ nome, nif: v.replace(/\D/g, '') })}
                    accessibilityLabel={`NIF de ${nome}`} placeholder="9 algarismos" placeholderTextColor={t.text3}
                    style={{ minHeight: 44, borderWidth: 1, borderColor: t.border, borderRadius: raioDoCampo(t), paddingHorizontal: S.md,
                      fontFamily: FONT.body, fontSize: 16, color: t.text1, backgroundColor: t.surface }} />
                  {aEditar.nif && !nifValido(aEditar.nif) ? (
                    <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.state.errTexto }}>Este NIF não é válido — confira os algarismos.</Text>
                  ) : null}
                  <View style={{ flexDirection: 'row', gap: S.md }}>
                    <Pressable onPress={() => setAEditar(null)} accessibilityRole="button" accessibilityLabel="Cancelar"
                      style={{ minHeight: 44, minWidth: 76, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ fontFamily: FONT.ui, fontSize: 14, fontWeight: '600', color: t.actFg }}>Cancelar</Text>
                    </Pressable>
                    {/* Um botão de linha, e não o principal: o rodapé da folha
                        é do IRS, e isto guarda um campo só. */}
                    <Pressable disabled={!!aEditar.nif && !nifValido(aEditar.nif)}
                      onPress={() => { guardarNif(nome, aEditar.nif); setAEditar(null); reler(); }}
                      accessibilityRole="button" accessibilityLabel={aEditar.nif ? `Guardar o NIF de ${nome}` : `Apagar o NIF de ${nome}`}
                      style={({ pressed }) => ({ flex: 1, minHeight: 44, borderRadius: raioDoToque(t), borderWidth: 1, borderColor: t.actBrd,
                        backgroundColor: t.actBg, alignItems: 'center', justifyContent: 'center',
                        opacity: aEditar.nif && !nifValido(aEditar.nif) ? 0.5 : pressed ? 0.7 : 1 })}>
                      <Text style={{ fontFamily: FONT.display, fontSize: 14, fontWeight: '700', color: t.actFg }}>
                        {aEditar.nif ? 'Guardar o NIF' : 'Apagar o NIF'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <Linha key={nome} t={t} last={i === pessoas.length - 1}>
                  <Pressable onPress={() => setAEditar({ nome, nif: (s.nifs || {})[nome] || '' })} accessibilityRole="button"
                    accessibilityLabel={`NIF de ${nome}`}
                    style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 44, opacity: pressed ? 0.6 : 1 })}>
                    <Text style={{ flex: 1, fontFamily: FONT.body, fontSize: 15, color: t.text1 }}>{nome}</Text>
                    <Text style={{ fontFamily: FONT.ui, fontSize: 13, color: (s.nifs || {})[nome] ? t.text2 : t.text3 }}>
                      {(s.nifs || {})[nome] ? formatarNif(s.nifs[nome]) : 'por indicar'}
                    </Text>
                    <Icon name="caretRight" size={18} color={t.text3} />
                  </Pressable>
                </Linha>
              )
            ))}
          </View>

          <Text style={{ fontFamily: FONT.ui, fontSize: 12, lineHeight: 18, color: t.text3 }}>
            A categoria e o valor que contam são os do e-Fatura. A app não fala com a AT: a confirmação faz-se lá, e marca-se aqui.
          </Text>
        </>
      )}

      {aCorrigir ? (
        <EditarDespesa t={t} linha={aCorrigir} onClose={() => setACorrigir(null)} onFeito={reler} />
      ) : null}
    </Sheet>
  );
}
