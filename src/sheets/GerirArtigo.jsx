import React, { useState } from 'react';
import { View, Text, TextInput, Pressable } from 'react-native';
import { useStore } from '../store';
import { S, R, FONT } from '../theme';
import { Label, Choice, Primary, NumField, SectionTitle, raioDoCampo, raioDoToque } from '../ui';
import { useAcaoDaFolha } from '../Sheet';
import CampoDeEscolha from '../CampoDeEscolha';
import CampoDoRitmo from '../CampoDoRitmo';
import Icon from '../Icon';
import { EUR } from '../format';
import { estadoDoArtigo } from '../compras-estado';
import { nomeDoCorredor } from '../data';

/**
 * Alterar um artigo da lista de compras.
 *
 * ── Porque é que isto existe ─────────────────────────────────────────────────
 *
 * Havia criar e apagar, e mais nada. Escrever «Leite» e querer «Leite
 * meio-gordo · 6 un.» era apagar e voltar a escrever — e com isso perdia-se o
 * lugar do artigo no corredor e o que já se tinha marcado nesta ida.
 *
 * ── A forma é a da folha das Tarefas ────────────────────────────────────────
 *
 * A linha marca o artigo, o lápis abre esta folha, e o apagar vive aqui em
 * baixo, depois de tudo o que se pode ajustar e separado por uma linha: quem
 * vem mudar o corredor não passa pelo apagar a caminho.
 *
 * ⚠ E os campos são os MESMOS que a folha de criar oferece. Um artigo que se
 * cria com quatro coisas e se altera com duas obriga a apagar para mudar a
 * terceira, que é o defeito que esta folha vem resolver.
 *
 * ⚠ As alterações juntam-se num rascunho e vão de uma vez. Aplicar a cada
 * tecla era uma escrita no servidor por cada letra do nome.
 */
export default function GerirArtigo({ t, artigo, onApagar, onClose }) {
  const { s: casa, alterarArtigo, adiarArtigo, corredores: seccoes, iconeDaSeccao, produtoDaCasa, ritmoDoArtigo } = useStore();
  const adiado = estadoDoArtigo(casa.status, artigo) === 'adiado';
  // O ritmo: o do produto da casa, ou o que o habitual já dizia (22/12/2026).
  const produto = produtoDaCasa(artigo.label || '');
  const ritmoAntes = (produto && produto.ritmo) || (artigo.staple ? 'cada-ida' : 'pedido');
  const [form, setForm] = useState({
    label: artigo.label || '',
    s: artigo.s,
    est: artigo.est || 0,
    staple: !!artigo.staple,
    ritmo: ritmoAntes,
    vis: artigo.vis === 'adultos' || artigo.vis === 'so-eu' ? artigo.vis : 'familia',
  });
  const [erro, setErro] = useState(null);

  const rotulo = form.label.trim();
  const mudouCorredor = form.s !== artigo.s;
  const visAntes = artigo.vis === 'adultos' || artigo.vis === 'so-eu' ? artigo.vis : 'familia';
  const mudou = rotulo !== (artigo.label || '')
    || mudouCorredor
    || Number(form.est) !== Number(artigo.est || 0)
    || form.staple !== !!artigo.staple
    || form.ritmo !== ritmoAntes
    || form.vis !== visAntes;

  const guardar = () => {
    const msg = alterarArtigo(artigo.id, {
      label: rotulo, s: form.s, est: Number(form.est) || 0, staple: form.staple, vis: form.vis,
    });
    if (msg) { setErro(msg); return; }
    if (form.ritmo !== ritmoAntes) ritmoDoArtigo(rotulo, form.s, form.ritmo);
    onClose();
  };

  // ⚠ A consequência dita dentro do botão, e não numa legenda ao lado. Mudar
  // de corredor tira o artigo do lugar que a mão lhe deu, e quem toca tem de
  // saber isso ANTES — senão arrasta a lista outra vez sem entender porquê.
  const consequencia = !rotulo ? 'Escreva um nome para o artigo'
    : !mudou ? 'Nada mudou'
      : mudouCorredor ? `Passa para o fim de «${nomeDoCorredor(form.s)}»`
        : 'Fica na lista desta ida';

  return (
    <View style={{ gap: S.lg }}>
      {/* ⚠ O formulário em SECÇÕES (15/09/2026, opção E de
          `design/formularios-das-folhas.dc.html`). */}
      <SectionTitle t={t}>O Artigo</SectionTitle>
      <View style={{ gap: S.sm }}>
        <Label t={t}>Nome</Label>
        <TextInput accessibilityLabel="Nome do artigo"
          value={form.label}
          onChangeText={(v) => { setErro(null); setForm(f => ({ ...f, label: v })); }}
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

      {/* ⚠ Os corredores da CASA, e a escolha guarda o NOME. Um índice
          apontava para outro corredor a cada reordenação.

          ⚠ Um CAMPO, e não uma fila de pastilhas (25/09/2026, opção B de
          `design/escolher-corredor.dc.html`) — ver o comentário mais longo na
          folha de criar. A consequência de mudar de corredor continua dita
          dentro do botão, que é onde ela tem de estar. */}
      <CampoDeEscolha t={t} rotulo="Corredor" titulo="Corredor"
        sub="Onde este artigo se apanha na loja"
        valor={form.s}
        opcoes={seccoes.map(sec => ({ valor: sec, titulo: nomeDoCorredor(sec), icone: iconeDaSeccao(sec) }))}
        aoEscolher={(sec) => { setErro(null); setForm(f => ({ ...f, s: sec })); }}
        vazio="Esta casa ainda não tem corredores." />

      <View style={{ gap: S.sm }}>
        <Label t={t}>Preço estimado</Label>
        {/* O campo de número da app, com «−» e «+» de 0,50 € (14/09/2026). */}
        <NumField t={t} value={form.est} onChange={(v) => setForm(f => ({ ...f, est: v || 0 }))}
          step={0.5} min={0} max={9999} rotulo="Preço estimado em euros" />
        {/* O que a casa estimava até agora, para se ver o que se está a mudar. */}
        <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, color: t.text3 }}>
          Estimativa de agora: {EUR(artigo.est || 0)}
        </Text>
      </View>

      {/* ⚠ Era o interruptor «Artigo habitual» (22/12/2026, a lista que
          sugere): o habitual é o ritmo «Cada ida», e os outros vivem no
          produto da casa — é daí que «Está na altura» os lê. */}
      <CampoDoRitmo t={t} valor={form.ritmo}
        aoEscolher={(ritmo) => setForm(f => ({ ...f, ritmo, staple: ritmo === 'cada-ida' }))} />

      {/* Quem vê — a mesma escolha da folha de criar, pela mesma razão que
          os outros campos: o que se cria com cinco coisas altera-se com cinco. */}
      {/* O título da secção é o rótulo das duas escolhas por baixo. */}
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

      {erro ? (
        <Text style={{ fontFamily: FONT.ui, fontSize: 12.5, lineHeight: 19, color: t.state.errTexto }}>
          {erro}
        </Text>
      ) : null}

      {/* O botão principal vai para o rodapé FIXO da folha (`useAcaoDaFolha`,
          14/09/2026): estava no fim do conteúdo, só visível depois de rolar. */}
      {useAcaoDaFolha(<Primary comum t={t} label="Guardar alterações" sub={consequencia}
        disabled={!rotulo || !mudou} onPress={guardar} />)}

      {/* ── Apagar ──────────────────────────────────────────────────────────
          Em baixo, depois de tudo o que se ajusta, e separado por uma linha —
          a mesma ordem da folha das Tarefas. Saiu da LINHA da lista para
          aqui: com o lápis a chegar, a linha ficava com três alvos e o erro
          #6 do CLAUDE.md é exactamente esse. */}
      <View style={{ height: 1, backgroundColor: t.divider }} />

      {/* ── Adiar para a próxima ida (23/12/2026) ───────────────────────────
          Opção A de `design/adiar-um-artigo.dc.html`, acima do Apagar: o
          artigo fica na lista, fora desta ida. Aplica-se já e fecha a folha —
          não espera pelo «Guardar alterações», que é dos campos de cima. */}
      <View style={{ gap: S.sm }}>
        <Primary comum t={t} icon="clock"
          label={adiado ? 'Trazer para esta ida' : 'Adiar para a próxima ida'}
          onPress={() => { adiarArtigo(artigo.id); onClose && onClose(); }} />
        <Text style={{ fontFamily: FONT.ui, fontSize: 11.5, lineHeight: 18, color: t.text3 }}>
          {adiado
            ? 'Volta aos corredores e à estimativa desta ida, por apanhar.'
            : 'Fica na lista, mas fora desta ida: não conta na estimativa nem aparece na loja. Volta por apanhar quando se fechar a conta.'}
        </Text>
      </View>

      <Pressable onPress={onApagar}
        accessibilityRole="button" accessibilityLabel={`Apagar ${artigo.label}`}
        style={{ minHeight: 44, borderRadius: raioDoToque(t), borderWidth: 1, borderColor: t.state.err,
          flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        <Icon name="trash" size={18} color={t.state.errTexto} />
        <Text style={{ fontFamily: FONT.display, fontSize: 14, fontWeight: '500', color: t.state.errTexto }}>
          Apagar artigo
        </Text>
      </Pressable>
    </View>
  );
}
