import React, { useState } from 'react';
import { View, Text, TextInput } from 'react-native';
import { useStore } from '../store';
import { S, R, FONT } from '../theme';
import { Label, Choice, Primary, NumField, SectionTitle, raioDoCampo } from '../ui';
import { useAcaoDaFolha } from '../Sheet';
import CampoDeEscolha from '../CampoDeEscolha';
import CampoDoRitmo from '../CampoDoRitmo';
import { nomeDoCorredor } from '../data';

// `inicial`: o nome já escrito — vem do «Criar «x»» do campo «Pôr na lista».
export default function NovoArtigo({ t, user, onClose, inicial = '' }) {
  const { criarArtigo, corredores: seccoes, iconeDaSeccao, produtoDaCasa, ritmoDoArtigo } = useStore();
  const [form, setForm] = useState({
    label: inicial,
    // ⚠ O primeiro corredor já ESCOLHIDO, como no protótipo (`itemDraft.s: 0`).
    // Nascia a `null` e «o primeiro é o predefinido» ficava só no código: a
    // folha abria com as quatro pastilhas brancas e o botão desactivado — nem
    // uma cor do perfil à vista, e o dono da casa perguntou porquê. A escolha
    // que a loja ia fazer em silêncio passa a estar visível, e muda-se.
    section: seccoes[0] || null,
    staple: false,
    // «Só quando pedir» até se escolher outro (22/12/2026).
    ritmo: 'pedido',
    est: 0,
    // Quem vê: a casa toda, salvo se for uma prenda. Predefinição «familia»,
    // que é o que a lista sempre foi.
    vis: 'familia',
  });

  const handleSave = () => {
    if (!form.label.trim()) return;

    // ⚠ Pelo `criarArtigo` da loja, que também o manda para o servidor. Isto
    // era um `set` direto, e o artigo ficava só neste telefone — numa lista de
    // compras que é, por natureza, de duas pessoas.
    criarArtigo({
      label: form.label,
      // Sem escolha, vai para o primeiro corredor — que é onde a lista começa.
      section: form.section || seccoes[0],
      est: form.est || 0,
      staple: form.staple,
      by: user,
      vis: form.vis,
    });
    // O ritmo vive no produto da casa. «Só quando pedir» é o que um artigo
    // sem produto já é — não se cria um produto para o dizer.
    const conhecido = produtoDaCasa(form.label);
    if (form.ritmo !== 'pedido' || (conhecido && conhecido.ritmo && conhecido.ritmo !== form.ritmo)) {
      ritmoDoArtigo(form.label, form.section || seccoes[0], form.ritmo);
    }

    onClose();
  };

  const canSave = form.label.trim();

  return (
    <View style={{ gap: S.lg }}>
      {/* ⚠ O formulário em SECÇÕES (15/09/2026, opção E de
          `design/formularios-das-folhas.dc.html`). Aqui não há dois campos
          curtos para emparelhar — o ganho é a hierarquia: o que o artigo É,
          e depois quem o vê. */}
      <SectionTitle t={t}>O Artigo</SectionTitle>
      <View style={{ gap: S.sm }}>
        <Label t={t}>Nome</Label>
        <TextInput accessibilityLabel="Nome do artigo"
          value={form.label}
          onChangeText={(v) => setForm(f => {
            // Um produto que a casa já arrumou (numa fatura, 21/12/2026) traz
            // o corredor dele — enquanto ninguém tiver escolhido outro aqui.
            const conhecido = f.corredorTocado ? null : produtoDaCasa(v);
            const lembrado = conhecido && seccoes.includes(conhecido.corredor) ? conhecido.corredor : null;
            const ritmo = !f.ritmoTocado && conhecido && conhecido.ritmo ? { ritmo: conhecido.ritmo, staple: conhecido.ritmo === 'cada-ida' } : {};
            return { ...f, label: v, ...(lembrado ? { section: lembrado } : {}), ...ritmo };
          })}
          placeholder="Ex: Leite meio-gordo · 1 L"
          placeholderTextColor={t.text3}
          maxLength={60}
          style={{
            minHeight: 44, paddingHorizontal: S.md, fontFamily: FONT.body,
            fontSize: 15, color: t.text2, borderRadius: raioDoCampo(t), borderWidth: 1,
            borderColor: t.border, backgroundColor: t.card,
          }}
        />
      </View>

      {/* ⚠ «Corredor», como na folha de gerir e como em todo o resto da app
          (16/09/2026). O mesmo campo do mesmo artigo chamava-se «Secção» a
          criar e «Corredor» a editar — e o modo de loja, a lista e o «Como
          fazemos compras» dizem todos corredor. A palavra interna
          (`seccoes`, `section`) fica como está: essa não se lê.

          ⚠ Um CAMPO, e não uma fila de pastilhas (25/09/2026, opção B de
          `design/escolher-corredor.dc.html`). As pastilhas custavam 149 px com
          quatro corredores e 485 com vinte e sete — passavam a ser o maior
          campo da folha e empurravam o «Guardar artigo» para fora do ecrã. O
          campo mede o mesmo com quatro e com vinte e sete.

          ⚠ E a escolha guarda o NOME. O formulário guardava o índice, e a
          partir do momento em que a casa pode reordenar os corredores um índice
          deixa de apontar para o mesmo. */}
      <CampoDeEscolha t={t} rotulo="Corredor" titulo="Corredor"
        sub="Onde este artigo se apanha na loja"
        valor={form.section}
        opcoes={seccoes.map(sec => ({ valor: sec, titulo: nomeDoCorredor(sec), icone: iconeDaSeccao(sec) }))}
        aoEscolher={(sec) => setForm(f => ({ ...f, section: sec, corredorTocado: true }))}
        vazio="Esta casa ainda não tem corredores." />

      <View style={{ gap: S.sm }}>
        <Label t={t}>Preço estimado</Label>
        {/* O campo de número da app, com «−» e «+» de 0,50 € (14/09/2026). */}
        <NumField t={t} value={form.est} onChange={(v) => setForm(f => ({ ...f, est: v || 0 }))}
          step={0.5} min={0} max={9999} rotulo="Preço estimado em euros" />
      </View>

      {/* ⚠ Era o interruptor «Artigo habitual» (22/12/2026, a lista que
          sugere): o habitual é o ritmo «Cada ida», e os outros vivem no
          produto da casa — é daí que «Está na altura» os lê. */}
      <CampoDoRitmo t={t} valor={form.ritmo}
        aoEscolher={(ritmo) => setForm(f => ({ ...f, ritmo, staple: ritmo === 'cada-ida', ritmoTocado: true }))} />

      {/* Quem vê o artigo. «Só os adultos» é a prenda: a criança não a recebe
          do servidor (INVARIANTE #3) e a app dela não a mostra. Esta folha é
          dos adultos — a criança pede artigos pela dela, sem esta escolha. */}
      {/* O título da secção é o rótulo: as duas escolhas por baixo não
          precisam de um «Quem vê» a dizer o mesmo duas vezes. */}
      <SectionTitle t={t}>Quem Vê</SectionTitle>
      <View style={{ gap: S.sm }}>
        <View style={{ flexDirection: 'row', gap: S.sm, flexWrap: 'wrap' }}>
          <Choice t={t} label="A casa toda" selected={form.vis !== 'adultos' && form.vis !== 'so-eu'}
            onPress={() => setForm(f => ({ ...f, vis: 'familia' }))} />
          <Choice t={t} label="Só os adultos" selected={form.vis === 'adultos'}
            onPress={() => setForm(f => ({ ...f, vis: 'adultos' }))} />
          <Choice t={t} label="Só eu" selected={form.vis === 'so-eu'}
            onPress={() => setForm(f => ({ ...f, vis: 'so-eu' }))} />
        </View>
        <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 18, color: t.text3 }}>
          {form.vis === 'so-eu'
            ? 'Só o vê quem o pediu. Se for outro adulto às compras, não o vê — e não o compra.'
            : form.vis === 'adultos'
            ? 'Uma prenda: as crianças não veem esta linha, nem no telemóvel delas.'
            : 'Todos os membros da casa veem este artigo.'}
        </Text>
      </View>

      {/* O botão principal vai para o rodapé FIXO da folha (`useAcaoDaFolha`,
          14/09/2026): estava no fim do conteúdo, só visível depois de rolar. */}
      {useAcaoDaFolha(<Primary comum
        t={t}
        label="Guardar artigo"
        disabled={!canSave}
        onPress={handleSave}
      />)}
    </View>
  );
}
