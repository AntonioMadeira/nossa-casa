/**
 * Tudo o que se toca tem o mesmo canto: `R.row`, 6 px.
 *
 * ── A decisão ────────────────────────────────────────────────────────────────
 *
 * Pedida pelo dono da casa em 07/09/2026, com um print do botão do aspeto no
 * Perfil — um quadrado de 44 com cantos de 6 — e a frase «os cantos dos botões
 * arredondados de toda a app serem assim».
 *
 * A app tinha os dois: `R.pill` (100) em metade dos botões e `R.row` (6) na
 * outra, escolhidos ficheiro a ficheiro. O `Primary` era um cilindro, o botão
 * do aspeto era um canto, a pastilha de filtro era um cilindro, a `Opcao` era
 * um canto — e a diferença não dizia nada: eram coisas do mesmo tipo com duas
 * formas. Uma app onde o mesmo tipo de coisa tem duas formas obriga a olhar
 * duas vezes para perceber que é a mesma coisa.
 *
 * Mudaram 19 sítios, e todos tinham um `minHeight` — a assinatura de um
 * retângulo tocável.
 *
 * ── O que FICA redondo, e porquê ─────────────────────────────────────────────
 *
 * O que é redondo POR FORMA e não por decisão de estilo: a barra de progresso,
 * o carril do interruptor e a bola dele, o anel do rádio, os avatares, os
 * discos de cor, os pontos do PIN, o disco do dia escolhido no calendário.
 * Nesses, quadrar os cantos não é uma escolha de desenho — é desenhar outra
 * coisa. E a `Pill`, a pastilha de estado, que não se toca.
 *
 * ⚠ Sete deles escaparam-me à primeira, e a causa é uma que vale a pena não
 * repetir: o meu varrimento procurava um `borderRadius` DENTRO de um
 * `<Pressable>`, e quatro avatares do Login, duas bolas do EscolherAvatar e um
 * ponto de cor das Tarefas vivem exactamente aí — são círculos dentro de um
 * botão, não o botão. **O raio que conta é o do próprio tocável**, e o teste
 * abaixo faz essa distinção pela linha, não pelo bloco.
 */
const fs = require('fs');
const path = require('path');
const { R } = require('../src/theme');

const RAIZ = path.join(__dirname, '..');

// ── O que fica redondo, com o motivo escrito ─────────────────────────────────
//
// A chave é `ficheiro` e o valor é a lista de motivos, um por ocorrência. É a
// lista que a prova exige que se mantenha exacta: uma pílula nova sem motivo
// falha, e um motivo que já não corresponde a pílula nenhuma falha também.
const FICAM_REDONDOS = {
  'src/ui.jsx': [
    'pastilha de estado — não se toca, é uma etiqueta',
    'anel do rádio da Opcao',
    'disco do rádio da Opcao',
    // A marca de estado de uma linha que se marca (15/09/2026). Dois discos: o
    // âmbar com o relógio de «à espera de confirmação», e o círculo VAZIO de
    // «por marcar», que substituiu o `infoCircle` em seis ecrãs. Redondos por
    // forma — é a marca que se lê, não um alvo: quem toca é a linha inteira.
    'disco âmbar de «à espera de confirmação» — é a marca, não o alvo',
    'círculo vazio de «por marcar» — é a marca, não o alvo',
    // O «disco de cor do membro» e o «disco da caixa de seleção» eram da
    // `PastilhaMembro`, que saiu daqui em 15/09/2026: escolher uma pessoa é a
    // bola do filtro (`EscolherPessoa`, em FiltroDeMembros.jsx).
    'carril do interruptor',
    'bola do interruptor',
    'avatar do cabeçalho — é um círculo',
    'avatar — é um círculo',
    'barra de progresso',
    'preenchimento da barra de progresso',
  ],
  'src/screens/Agenda.jsx': [
    'pontos dos eventos de um dia, 5 px',
    'discos de cor da legenda, 10 px',
    'o disco do feriado e da escola no lugar da bola da pessoa (21/12/2026) — desenho, o alvo é a linha',
  ],
  'src/CampoData.jsx': ['disco do dia escolhido no calendário'],
  // O extracto do mês (17/09/2026): cada movimento leva a bola de quem o fez, e
  // o rendimento do mês não tem pessoa — a coleção `meses` não guarda quem o
  // abriu. No lugar do avatar fica um círculo vazio do mesmo diâmetro, para a
  // coluna não partir. É a forma do avatar que substitui, e ninguém lhe toca:
  // quem abre a folha é a linha inteira.
  'src/sheets/ExtractoDoMes.jsx': ['lugar do avatar quando o movimento não tem pessoa — é a forma do avatar, não um alvo'],
  // E o traço por corredor da contagem decrescente (17/09/2026, desenho 3 de
  // `design/cinco-fora-da-caixa.dc.html`): um por corredor, cheio quando lá não
  // falta nada. É um indicador, não um alvo — ninguém lhe toca.
  'src/screens/ModoCompras.jsx': [
    'barra de progresso do corredor',
    'traço por corredor da contagem — indicador, não alvo',
  ],
  // O «disco de cor da criança no cofre» saiu das Tarefas com a semanada, que
  // passou ao Dinheiro em 10/09/2026 — e lá a linha usa o `Avatar`. O filtro
  // por membro passou a avatares (12/09/2026, opção A de
  // `design/filtro-de-membros.dc.html`) e em 13/09/2026 saiu das Tarefas para um
  // componente próprio, que a Saúde também usa: o anel do escolhido é um
  // círculo à volta de um círculo; o alvo é o `Pressable` de 44 por fora, sem raio.
  // E em 15/09/2026 recebeu o ESCOLHEDOR de pessoa («deve ser coerente com o
  // design da app e ter os avatares como os outros filtros»): a mesma bola,
  // com uma marca no canto quando se podem escolher várias.
  // E em 15/09/2026 a PASTILHA DE TEXTO («Todos», «Quem marcar», «A casa»)
  // deixou de ser o retângulo de raio 6 da `Choice` à cabeça de uma fila de
  // bolas: «implementa este ícone em todos os ecrãs que tenham ícone semelhante
  // ou igual ao segundo print», com o círculo num print e o retângulo no outro.
  // Tem agora a geometria da bola — anel de 2, vão de 2, disco por dentro —, e
  // a largura acompanha a palavra: «Todos» sai um círculo, «Quem marcar» sai uma
  // pastilha de extremos redondos.
  'src/FiltroDeMembros.jsx': [
    'anel do avatar escolhido no filtro — é um círculo',
    'marca de escolhido quando são vários — é um disco no canto do avatar',
    // ⚠ UMA pílula e não duas: a pastilha é um círculo só, sem o anel com vão
    // que a bola de uma pessoa tem. Com o anel fechava a 57 × 39 — um oval,
    // medido no navegador. Sem ele fecha a 40 × 40.
    'pastilha de texto do filtro — um círculo, como a bola ao lado',
  ],
  // O escolhedor de ASPETO passou a bolas com o nome por baixo (15/09/2026:
  // «põe em círculo como o avatar e cor do perfil»). São três: o anel do
  // escolhido e a amostra do aspeto — um círculo à volta de um círculo, como
  // na bola de uma pessoa.
  // E em 15/09/2026 passou a ser UMA bola só, com a borda por dentro e o mesmo
  // diâmetro da bola do esquema de cor, que vive quatro linhas abaixo no mesmo
  // cartão: «os círculos de cima devem ter o mesmo tamanho dos de baixo».
  'src/screens/Perfil.jsx': [
    'bola do aspeto — um círculo, do tamanho da bola do esquema',
  ],
  'src/sheets/EscolherAvatar.jsx': [
    'bola do avatar de uma figura',
    'bola da inicial',
    'disco de cor do avatar — é uma amostra de cor',
  ],
  'src/screens/Login.jsx': [
    'avatar de um adulto na entrada',
    'círculo tracejado de «outra conta Google»',
    'avatar de uma criança na entrada',
    'avatar da criança no ecrã do PIN',
    'os quatro pontos do PIN',
  ],
  'src/screens/Gestao.jsx': ['barra do envelope', 'preenchimento da barra do envelope'],
  'src/KidApp.jsx': ['forma do cabeçalho da app da criança', 'forma do cabeçalho da app da criança',
    // A barra do objetivo do cofre — uma barra de progresso, não um alvo.
    'barra do objetivo do cofre'],
  // A bola do esquema saiu do Perfil para um componente partilhado com a app
  // da criança (10/09/2026). É uma amostra de cor, como as do avatar.
  'src/EsquemaDeCor.jsx': ['bola do esquema de cor — é uma amostra de cor'],
  // O desenho calmo (1.20.0) tirou as pastilhas e o ponto de cada evento.
  'src/desktop/Desktop.jsx': ['ponto da cor da pessoa na legenda dos calendários — é uma amostra de cor',
    // O Painel (1.22.0): o semáforo é feito de círculos, por desenho.
    'a pastilha do estado de uma área no Painel — uma etiqueta, não um alvo',
    'a luz de uma área no Painel — um círculo de estado, desenho e não alvo (o alvo é o cartão)',
    'a seta do Painel — um alvo redondo de 44 × 44, igual em largura e altura',
    'o ponto de um prazo na linha do tempo da saúde — uma marca de 14, não um alvo',
    'os pontos da posição por baixo do palco — indicadores de 6, escondidos do leitor de ecrã',
    // O mês de bolso (1.54.0): um ponto por evento, na cor de quem o marcou.
    'o ponto de um evento numa célula do mês — uma marca de 6, não um alvo (o alvo é a célula)'],
  'src/sheets/FichaEquipamento.jsx': ['círculo da câmara numa casa vazia da galeria — desenho, não um alvo (o alvo é a casa inteira)'],
  // O «Digitalizar» (15/12/2026): o disparo é redondo em todas as câmaras do
  // mundo, e a dica por cima do vídeo não se toca.
  'src/Digitalizar.jsx': ['o anel do disparo da câmara — a forma universal de tirar uma fotografia',
    'o disco dentro do anel do disparo — desenho, o alvo é o anel de 72',
    'a dica sobre o vídeo («Procure a folha») — não é tocável'],
  // Ler uma fatura (21/12/2026): a dica sobre o vídeo, como a do «Digitalizar».
  'src/LerFatura.jsx': ['a dica sobre o vídeo («Aponte ao código») — não é tocável'],
  'App.jsx': ['a forma do ecrã de arranque'],
};

const jsx = (() => {
  const fora = [];
  const percorrer = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) percorrer(p);
      else if (/\.jsx$/.test(e.name)) fora.push(p);
    }
  };
  percorrer(path.join(RAIZ, 'src'));
  fora.push(path.join(RAIZ, 'App.jsx'));
  return fora.map(p => path.relative(RAIZ, p).split(path.sep).join('/'));
})();

// Cada `borderRadius: R.pill` da árvore.
const pilulas = () => {
  const fora = [];
  for (const rel of jsx) {
    const linhas = fs.readFileSync(path.join(RAIZ, rel), 'utf8').split('\n');
    linhas.forEach((l, i) => {
      if (/^\s*(\/\/|\*)/.test(l)) return;         // um comentário não desenha nada
      if (!/borderRadius: R\.pill/.test(l)) return;
      fora.push({ rel, linha: i + 1, texto: l.trim() });
    });
  }
  return fora;
};

const PILULAS = pilulas();

describe('⚠ o canto de tudo o que se toca é o mesmo', () => {
  it('a prova encontra pílulas — senão não prova nada', () => {
    expect(PILULAS.length).toBeGreaterThan(10);
  });

  it('⚠ nenhuma pílula está num sítio sem motivo escrito nesta prova', () => {
    const contas = {};
    const semMotivo = [];
    for (const p of PILULAS) {
      const permitidas = (FICAM_REDONDOS[p.rel] || []).length;
      contas[p.rel] = (contas[p.rel] || 0) + 1;
      if (contas[p.rel] > permitidas) {
        semMotivo.push(`${p.rel}:${p.linha} → ${p.texto.slice(0, 62)}`);
      }
    }
    expect(semMotivo).toEqual([]);
  });

  it('⚠ e nenhum motivo sobra sem pílula — a lista não envelhece a dizer sim', () => {
    const porFicheiro = {};
    for (const p of PILULAS) porFicheiro[p.rel] = (porFicheiro[p.rel] || 0) + 1;
    const sobras = [];
    for (const [rel, motivos] of Object.entries(FICAM_REDONDOS)) {
      const tem = porFicheiro[rel] || 0;
      if (tem < motivos.length) sobras.push(`${rel}: ${motivos.length} motivos, ${tem} pílulas`);
    }
    expect(sobras).toEqual([]);
  });

  it('cada motivo diz alguma coisa, e não «porque sim»', () => {
    for (const [rel, motivos] of Object.entries(FICAM_REDONDOS)) {
      for (const m of motivos) expect(m.split(/\s+/).length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('⚠ nenhum RETÂNGULO TOCÁVEL leva pílula', () => {
  // A assinatura de um retângulo tocável é o `minHeight`: um botão declara a
  // altura mínima do alvo (INVARIANTE #5), um círculo declara `width` e
  // `height` iguais. Foi a distinção que faltou ao primeiro varrimento.
  it('nenhuma linha junta `minHeight` e `R.pill`', () => {
    const maus = PILULAS
      .filter(p => /minHeight/.test(p.texto))
      .map(p => `${p.rel}:${p.linha} → ${p.texto.slice(0, 62)}`);
    expect(maus).toEqual([]);
  });

  it('⚠ nem `minHeight` e `R.card` — o buraco que a primeira versão tinha', () => {
    // A primeira versão desta prova só procurava `R.pill`, e havia ONZE
    // tocáveis a `R.card` (8): os dois botões do `Confirm`, os dois da modal da
    // Google, os dois da FichaSaude, o «Usar outra conta» do Login, a linha de
    // um artigo no Modo Compras, o Cofre, a FichaEquipamento e o KidApp.
    //
    // Um canto de 8 num botão não salta à vista ao lado de um de 6 — e é
    // precisamente por isso que precisa de prova: ninguém o ia ver, e ficavam
    // três cantos onde a decisão foi um.
    const maus = [];
    for (const rel of jsx) {
      const linhas = fs.readFileSync(path.join(RAIZ, rel), 'utf8').split('\n');
      linhas.forEach((l, i) => {
        if (/^\s*(\/\/|\*)/.test(l)) return;
        if (/minHeight/.test(l) && /borderRadius: R\.card/.test(l)) {
          maus.push(`${rel}:${i + 1} → ${l.trim().slice(0, 62)}`);
        }
      });
    }
    expect(maus).toEqual([]);
  });

  // ── ⚠ O raio do PRÓPRIO tocável, lido do bloco de estilo inteiro ───────────
  //
  // As duas provas acima procuram `minHeight` e o raio NA MESMA LINHA, e é
  // essa a assinatura que deixou passar dois casos em 08/09/2026, no
  // varrimento com a casa a sério:
  //
  //   o paginador   `Tap` com `borderRadius: R.sm` no `style` — o tamanho vem
  //                 do `size={44}` do componente, não há `minHeight` na linha
  //   o cofre       `Pressable` a `R.card` com `flex: 1` e `padding: 14` — o
  //                 alvo resulta do enchimento, e o raio está noutra linha
  //
  // A propriedade não é «minHeight e raio juntos»: é que o bloco de estilo de
  // um `<Pressable` ou `<Tap` — inteiro, com as chaves contadas — só declare
  // `R.row`, ou `R.pill` para o que for redondo por forma (e essa lista tem os
  // motivos escritos em cima). `R.card` e `R.sm` num tocável são o que não pode
  // existir.
  const blocosDeEstiloDosTocaveis = () => {
    const fora = [];
    for (const rel of jsx) {
      const txt = fs.readFileSync(path.join(RAIZ, rel), 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
        .split('\n').map(l => (/^\s*(\/\/|\*)/.test(l) ? '' : l)).join('\n');
      const re = /<(Pressable|Tap)\b/g;
      let m;
      while ((m = re.exec(txt))) {
        // ⚠ O fim da etiqueta é o primeiro `>` FORA de chavetas — não o
        // primeiro `>` que aparecer. Um estilo em função, `style={({ pressed })
        // => ({ … })}`, tem um `>` no `=>`, e a primeira versão disto cortava a
        // etiqueta aí, antes do `borderRadius`. Foi assim que os dois
        // «Adicionar» da ficha do equipamento ficaram a `R.card` com o guarda
        // verde — apanhados pela sonda no navegador, não por aqui.
        let fim = -1, prof = 0;
        for (let j = m.index; j < txt.length; j++) {
          const ch = txt[j];
          if (ch === '{') prof++;
          else if (ch === '}') prof--;
          else if (ch === '>' && prof === 0) { fim = j; break; }
        }
        const etiqueta = txt.slice(m.index, fim === -1 ? txt.length : fim + 1);
        const s = etiqueta.indexOf('style=');
        if (s === -1) continue;
        // ⚠ Um `Pressable` sem `onPress` não é um tocável: é o cartão de um
        // diálogo que existe para engolir o toque e não deixar fechar o fundo
        // (os dois da Gestão). Esse é um cartão, e um cartão leva `R.card`. O
        // `Tap` tem sempre `onPress` — é para isso que existe.
        if (m[1] === 'Pressable' && !/\bonPress=/.test(etiqueta)) continue;
        // Conta chaves a partir do `{` do `style=`.
        let nivel = 0, j = s + 6, ini = -1;
        for (; j < etiqueta.length; j++) {
          if (etiqueta[j] === '{') { if (nivel === 0) ini = j; nivel++; }
          else if (etiqueta[j] === '}') { nivel--; if (nivel === 0) break; }
        }
        const bloco = etiqueta.slice(ini, j + 1);
        const linha = txt.slice(0, m.index).split('\n').length;
        fora.push({ rel, linha, bloco });
      }
    }
    return fora;
  };

  it('⚠ nenhum `Pressable`/`Tap` declara `R.card` nem `R.sm` no seu próprio estilo', () => {
    const maus = blocosDeEstiloDosTocaveis()
      .filter(({ bloco }) => /borderRadius:\s*R\.(card|sm)\b/.test(bloco))
      .map(({ rel, linha, bloco }) => `${rel}:${linha} → ${bloco.match(/borderRadius:\s*R\.\w+/)[0]}`);
    expect(maus).toEqual([]);
  });

  it('e a prova lê blocos de estilo — senão não prova nada', () => {
    // Eram 39 em 08/09/2026, sem os dois cartões de diálogo da Gestão. O piso
    // é para apanhar o padrão a deixar de casar, não para contar botões.
    expect(blocosDeEstiloDosTocaveis().length).toBeGreaterThan(30);
  });

  it('e o `Primary`, a `Choice` e a `Opcao` levam `R.row`', () => {
    const ui = fs.readFileSync(path.join(RAIZ, 'src', 'ui.jsx'), 'utf8');
    for (const nome of ['Primary', 'Choice', 'Opcao']) {
      const i = ui.indexOf(`export const ${nome} =`);
      expect(i).toBeGreaterThan(0);
      // 900 e não 700: no desktop (1.20.8) o `Primary` e a `Choice` leem a
      // densidade antes do `return`, e a linha do raio desceu.
      const bloco = ui.slice(i, i + 900);
      // O raio do PRÓPRIO tocável: a linha que também tem o `minHeight`.
      const linha = bloco.split('\n').find(l => /minHeight/.test(l) && /borderRadius/.test(l));
      expect(linha).toBeTruthy();
      // ⚠ O visual novo (04/12/2026), ligado no Perfil, leva-os ao `RAIO_LINHA`
      // (16) — e é a ÚNICA outra forma aceite. O de sempre continua a ser o
      // `R.row`, e nunca uma pílula.
      expect(linha).toMatch(/borderRadius: (novo\(t\) \? RAIO_LINHA : )?R\.row/);
    }
  });
});

describe('a escala de cantos continua a ser quatro valores', () => {
  it('e o `row` é 6, que é o do print do botão do aspeto', () => {
    expect(R.row).toBe(6);
    expect(Object.keys(R).sort()).toEqual(['card', 'pill', 'row', 'sm']);
  });

  it('⚠ nenhum ficheiro escreve um raio à mão em vez de o ler do tema', () => {
    // Eu escrevi `borderRadius: 10` no cartão do mês, e um número solto é o
    // primeiro passo para haver cinco cantos em vez de quatro.
    const maus = [];
    for (const rel of jsx) {
      const linhas = fs.readFileSync(path.join(RAIZ, rel), 'utf8').split('\n');
      linhas.forEach((l, i) => {
        if (/^\s*(\/\/|\*)/.test(l)) return;
        const m = l.match(/borderRadius: (\d+)/);
        // O 0 é «sem canto», e não um valor da escala.
        if (m && Number(m[1]) !== 0) maus.push(`${rel}:${i + 1} → borderRadius: ${m[1]}`);
      });
    }
    expect(maus).toEqual([]);
  });
});
