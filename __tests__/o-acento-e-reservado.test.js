/**
 * O acento no botão principal é RESERVADO, e é uma lista fechada.
 *
 * A app tinha trinta e sete botões principais e trinta e sete levavam a cor do
 * esquema. «Guardar artigo» pintado como «Acertar Contas»; «Fechar» — o botão
 * que fecha uma folha e não faz nada — igual ao que apaga a casa. Quando tudo
 * grita, nada se ouve: a cor deixa de dizer «isto tem consequências» e passa a
 * dizer «isto é um botão».
 *
 * A regra que os separa, e são três coisas:
 *
 *   1. mexe em dinheiro ENTRE PESSOAS
 *   2. apaga
 *   3. fecha um período, ou tira dados de dentro da app para fora
 *
 * Tudo o resto é `comum` — fundo escuro, rótulo claro, igualmente legível
 * (13,7:1 medido) e igualmente o botão principal da folha. Não é um botão
 * secundário: é o mesmo botão sem a cor que promete consequências.
 *
 * ⚠ Esta prova ENUMERA a árvore. Não sabe quantos botões a app tem nem quer
 * saber: percorre todos os `<Primary`, e cada um que fique com o acento tem de
 * estar aqui em baixo com o motivo escrito. Um botão novo com acento falha esta
 * prova até alguém dizer por escrito porque merece — que é exactamente a
 * conversa que não aconteceu quando os trinta e sete o tinham.
 *
 * Também não confia em contar: a lista abaixo tem de ser exactamente a que a
 * árvore devolve, sem sobras de nenhum dos lados. Uma entrada que já não
 * corresponde a botão nenhum falha igual — senão a lista envelhece a dizer sim.
 */
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');

// ── Quem leva o acento, e porquê ─────────────────────────────────────────────
//
// A chave é `ficheiro:rótulo`. O rótulo é o que está no código — literal ou
// expressão — porque a linha muda a cada edição e o rótulo não.
const COM_ACENTO = {
  'src/screens/Dinheiro.jsx': {
    "{acertado ? 'Contas Acertadas' : 'Acertar Contas'}":
      'Dinheiro entre pessoas: passa o saldo de um adulto para o outro.',
    '"Confirmar pagamento"':
      'Dinheiro entre pessoas: é o toque que move o valor.',
    '"Confirmar abertura"':
      'Fecha um período: o mês anterior deixa de ser o aberto e os totais passam a contar noutra soma.',
    '"Confirmar encerramento"':
      'Fecha um período: arquiva as despesas do mês e reinicia a contagem.',
  },
  'src/sheets/GerirMeta.jsx': {
    '{`+ ${EUR(reforco)}`}':
      'Move dinheiro: escreve um movimento na meta, e a linha do servidor não se '
      + 'edita nem se apaga — desfazer é lançar o movimento contrário. O par dele, '
      + '«retirar», leva contorno de propósito: é a acção de desistir.',
  },
  'src/sheets/Carrinho.jsx': {
    '"Fechar conta e registar"':
      'Dinheiro entre pessoas: escreve uma despesa na conta conjunta, paga por quem foi às compras, e entra no acerto entre os dois adultos.',
  },
  'src/sheets/ConfirmarAdministradores.jsx': {
    "{aExecutar ? 'A apagar…' : rotuloAcao}":
      'Apaga. Regra sem excepção.',
  },
  'src/sheets/PedidoDeLimpeza.jsx': {
    "{aFazer ? 'A apagar…' : 'Apagar os dados da casa'}":
      'Apaga. Regra sem excepção — é o «Começar de Zero» de quem pediu (1.46.0).',
    "{aFazer ? 'A confirmar…' : 'Confirmar que se apague'}":
      'Apaga: é a chave do segundo administrador. Depois dela, o pedido de quem '
      + 'pediu passa a apagar — confirmar aqui é dizer que sim a não se poder desfazer.',
  },
  // ⚠ As duas entradas que aqui estavam — o «Guardar como PDF» do
  // `ExportarSaude` e o «Exportar em PDF para a escola» da `FichaEmergencia` —
  // saíram em 17/09/2026, e o acento delas mudou-se para a linha de baixo.
  //
  // Os dois botões continuam a existir e passaram a `comum` porque deixaram de
  // tirar o que quer que seja de lado nenhum: agora MOSTRAM o documento. Quem o
  // tira é o «Exportar em PDF» de dentro da pré-visualização. Pintar de acento
  // um passo que se desfaz a fechar uma folha ensina a família a carregar sem
  // ler — é a mesma razão por que o carrinho das compras não o leva e a folha
  // que fecha a conta leva.
  'src/PreVisualizarPDF.jsx': {
    '{rotulo}':
      'A porta única por onde um documento sai da app (`__tests__/o-pdf-mostra-se-antes-de-sair`). '
      + 'Com a ficha de saúde e a de emergência tira dados clínicos de um menor de dentro da app e '
      + 'põe-nos num ficheiro que a app deixa de governar. Não se desfaz. '
      + 'O par dele, o mesmo botão em `comum`, serve o extracto e a fatura — dados da casa, não de saúde.',
  },
};

// ── A árvore, lida ───────────────────────────────────────────────────────────

const jsxDaApp = () => {
  const achados = [];
  const percorrer = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) percorrer(p);
      else if (e.name.endsWith('.jsx')) achados.push(p);
    }
  };
  percorrer(path.join(RAIZ, 'src'));
  achados.push(path.join(RAIZ, 'App.jsx'));
  // O `ui.jsx` é onde o `Primary` VIVE, não onde se usa.
  return achados
    .map(p => path.relative(RAIZ, p).split(path.sep).join('/'))
    .filter(p => p !== 'src/ui.jsx');
};

// ── O rótulo de uma etiqueta, inteiro ────────────────────────────────────────
//
// ⚠ Era `label=(\{[^}]*\}|"[^"]*")`, e parava na PRIMEIRA chave a fechar. Um
// rótulo com interpolação — `` label={`+ ${EUR(reforco)}`} `` — saía cortado a
// meio, e a chave que este guarda usa para casar com a lista de motivos deixava
// de ser o rótulo: o motivo estava escrito e a prova dizia que não estava, com o
// mesmo texto dos dois lados. Perdi uma corrida a olhar para dois valores
// aparentemente iguais.
//
// Contam-se as chaves. É a classe de defeito 23 outra vez — um guarda de texto
// que casa por acidente enquanto o código for simples.
const rotuloDe = (bloco) => {
  const i = bloco.indexOf('label=');
  if (i === -1) return null;
  const abre = bloco[i + 6];
  if (abre === '"') {
    const fim = bloco.indexOf('"', i + 7);
    return fim === -1 ? null : [null, bloco.slice(i + 6, fim + 1)];
  }
  if (abre !== '{') return null;
  let nivel = 0;
  for (let j = i + 6; j < bloco.length; j++) {
    if (bloco[j] === '{') nivel++;
    else if (bloco[j] === '}') {
      nivel--;
      if (nivel === 0) return [null, bloco.slice(i + 6, j + 1)];
    }
  }
  return null;
};

// Cada `<Primary` da árvore, com o ficheiro, o rótulo, e se pediu `comum`.
const botoes = () => {
  const fora = [];
  for (const rel of jsxDaApp()) {
    const txt = fs.readFileSync(path.join(RAIZ, rel), 'utf8');
    let i = txt.indexOf('<Primary');
    while (i !== -1) {
      // O bloco da etiqueta vai até ao `/>` que a fecha. Basta para ler as
      // propriedades — nenhum `Primary` desta app tem filhos.
      const fim = txt.indexOf('/>', i);
      const bloco = txt.slice(i, fim === -1 ? txt.length : fim);
      const rot = rotuloDe(bloco);
      fora.push({
        ficheiro: rel,
        linha: txt.slice(0, i).split('\n').length,
        rotulo: rot ? rot[1] : '(sem rótulo)',
        comum: /\bcomum\b/.test(bloco),
        temSub: /\bsub=/.test(bloco),
      });
      i = txt.indexOf('<Primary', i + 1);
    }
  }
  return fora;
};

const TODOS = botoes();

describe('⚠ o acento é uma lista fechada, e a lista é esta', () => {
  it('a prova encontra botões — senão não prova nada', () => {
    // Se o `Primary` mudar de nome, isto avisa em vez de passar em silêncio.
    expect(TODOS.length).toBeGreaterThan(20);
  });

  it('⚠ nenhum botão leva o acento sem o motivo escrito nesta prova', () => {
    const semMotivo = TODOS
      .filter(b => !b.comum)
      .filter(b => !((COM_ACENTO[b.ficheiro] || {})[b.rotulo]))
      .map(b => `${b.ficheiro}:${b.linha} ${b.rotulo}`);

    expect(semMotivo).toEqual([]);
  });

  it('⚠ e nenhum motivo desta lista sobra sem botão — a lista não envelhece', () => {
    const vivos = new Set(TODOS.filter(b => !b.comum).map(b => `${b.ficheiro} ${b.rotulo}`));
    const orfaos = [];
    for (const [f, rotulos] of Object.entries(COM_ACENTO)) {
      for (const r of Object.keys(rotulos)) {
        if (!vivos.has(`${f} ${r}`)) orfaos.push(`${f} ${r}`);
      }
    }
    expect(orfaos).toEqual([]);
  });

  it('cada motivo diz alguma coisa, e não «porque sim»', () => {
    for (const [f, rotulos] of Object.entries(COM_ACENTO)) {
      for (const [r, motivo] of Object.entries(rotulos)) {
        expect(typeof motivo).toBe('string');
        // Um motivo de três palavras é uma etiqueta, não um motivo.
        expect(motivo.split(/\s+/).length).toBeGreaterThanOrEqual(4);
      }
    }
  });

  it('a grande maioria é comum — se deixar de ser, a cor voltou a não dizer nada', () => {
    const acentuados = TODOS.filter(b => !b.comum).length;
    // Um quinto é generoso: hoje são sete de trinta e sete.
    expect(acentuados / TODOS.length).toBeLessThanOrEqual(0.2);
  });
});

// ── E o acento fora do `Primary` ────────────────────────────────────────────
//
// ⚠ A prova acima enumera `<Primary`, e é um COMPONENTE. A regra é sobre o
// ACENTO, e por isso ela tem um buraco do tamanho de tudo o que preenche com
// `t.accent` à mão — que eram onze sítios. Um deles era o «Fechar» do ecrã de
// acesso restrito: um botão de desistir, cheio de acento, na única cor forte de
// uma página que não decide nada.
//
// A distinção que interessa: `backgroundColor: t.accent` SEM condição é o uso
// reservado; `selected ? t.accent : …` é outra coisa — o acento a marcar a
// opção escolhida, que é como a `Choice` e a `Opcao` funcionam.
const ACENTO_A_MAO = (() => {
  const fora = [];
  for (const rel of jsxDaApp()) {
    // Os comentários são APAGADOS, não tirados: assim o número da linha
    // continua a ser o do ficheiro. Tirá-las desloca tudo o que vem abaixo.
    const txt = fs.readFileSync(path.join(RAIZ, rel), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
      .split('\n').map(l => (/^\s*(\/\/|\*)/.test(l) ? '' : l));
    // ⚠ Resolve UM nível de variável.
    //
    // O `Confirm.jsx` preenche com `backgroundColor: cheio`, e o `cheio` é
    // `destructive ? t.state.errDeep : t.accent`. Escrito assim — que é código
    // melhor do que repetir o ternário — o acento desaparecia deste guarda: ele
    // procurava `t.accent` na MESMA linha do `backgroundColor`. Dar um nome a
    // uma cor não devia tirá-la da lista.
    const porNome = new Set(
      [...txt.join('\n').matchAll(/const (\w+) = [^;\n]*t\.accent/g)].map(m => m[1]));
    const eAcento = (l) => /backgroundColor:[^,;]*t\.accent/.test(l)
      || [...porNome].some(n => new RegExp(`backgroundColor:\\s*${n}\\b`).test(l));

    txt.forEach((l, i) => {
      if (!eAcento(l)) return;
      if (/\?[^:]*t\.accent/.test(l)) return;          // marca uma escolha
      const volta = txt.slice(Math.max(0, i - 14), i + 8).join(' ');
      if (!/<Pressable\b|accessibilityRole="button"/.test(volta)) return;   // é uma forma
      if (!/minHeight/.test(l) && !/minHeight/.test(volta)) return;         // não é alvo
      fora.push({ rel, linha: i + 1, texto: l.trim() });
    });
  }
  return fora;
})();

// Quem pode preencher com o acento à mão, e porquê. A regra que a app pratica,
// escrita: o acento vive no CONFIRMAR de um diálogo — o último toque antes de
// algo acontecer — e no que mexe em dinheiro entre pessoas, apaga, ou fecha um
// período. A ENTRADA para um diálogo é comum; o confirmar é que leva a cor.
const ACENTO_JUSTIFICADO = {
  'src/ConfirmShare.jsx': 'o «Guardar» do diálogo que confirma a visibilidade de um evento — é o último toque antes de o evento sair, e de a Google convidar quem for por e-mail',
  'src/desktop/Desktop.jsx': 'a versão desktop (08/12/2026, `NossaCasa-web-spec.md`): o botão principal do cabeçalho — um por ecrã, o último à direita — e a marca de uma tarefa ou de um artigo feitos, a acento cheio por decisão do dono da casa no desenho que mandou (e no desenho calmo da 1.20.0)',
  'src/Confirm.jsx': 'o botão de confirmar do diálogo de confirmação da app — é o último toque antes de algo acontecer, e é CHEIO porque em contorno o rótulo de 15 px falhava 4,5:1 em seis dos doze temas (sete na variante destrutiva)',
  // O `ui.jsx` não entra: o `jsxDaApp()` exclui-o de propósito — é onde o
  // `Primary` VIVE, e o acento dele é governado pela lista do topo deste
  // ficheiro. Pô-lo aqui era um motivo sem sítio, e a prova de baixo apanha-o.
};

describe('⚠ e o acento preenchido à mão, fora do `Primary`', () => {
  it('a prova encontra sítios — senão o buraco continua tapado por acidente', () => {
    // ⚠ Eram ONZE quando este guarda nasceu; são DOIS, e a descida é o trabalho
    // feito: o «Fechar» do acesso restrito passou a comum, os dois diálogos do
    // mês passaram a usar o `Confirm`, e os cinco da Saúde ganharam os três
    // idiomas do desenho E. Ficam os dois diálogos de confirmação, que é onde o
    // acento pertence.
    //
    // O piso é 1 e não 0: se der zero, ou o padrão deixou de casar ou o acento
    // desapareceu da app — e nos dois casos quero saber.
    expect(ACENTO_A_MAO.length).toBeGreaterThan(0);
  });

  it('⚠ cada ficheiro que preenche com o acento tem o motivo escrito', () => {
    const semMotivo = [...new Set(ACENTO_A_MAO.map(a => a.rel))]
      .filter(rel => !ACENTO_JUSTIFICADO[rel]);
    expect(semMotivo).toEqual([]);
  });

  it('e nenhum motivo sobra sem sítio', () => {
    const vivos = new Set(ACENTO_A_MAO.map(a => a.rel));
    expect(Object.keys(ACENTO_JUSTIFICADO).filter(r => !vivos.has(r))).toEqual([]);
  });

  it('⚠ os cinco botões pequenos da Saúde deixaram de levar acento', () => {
    // Desenho E de `design/botoes-da-saude.dc.html`: três formas, três idiomas.
    // A marca da receita virou pastilha tocável (verde, com a cara do estado em
    // que vai ficar), o par de decisões virou `Segmented` (o aceso é o `chrome`,
    // que é como a app marca uma escolha), e os três confirmares de campo
    // passaram a `comum`.
    const saude = fs.readFileSync(path.join(RAIZ, 'src', 'screens', 'Saude.jsx'), 'utf8');
    expect(saude).toMatch(/<PastilhaTocavel t=\{t\} label="Guardada"/);
    expect(saude).toMatch(/<Segmented t=\{t\} small/);
    expect(saude).toMatch(/<BotaoCompacto t=\{t\} tom="comum" label="Guardar receita"/);
    expect(saude).toMatch(/<BotaoCompacto t=\{t\} tom="comum" label="Guardar"/);
    // E o «+» de guardar nota, que é botão de ícone e por isso fica à mão.
    expect(saude).toMatch(/accessibilityLabel="Guardar nota"[\s\S]{0,300}backgroundColor: t\.text1/);
  });

  it('⚠ o «Fechar» do acesso restrito deixou de levar acento', () => {
    // Um botão de desistir não é uma decisão. Passou a `Primary comum`, e ganhou
    // de caminho o alvo de 44 que lhe faltava.
    const g = fs.readFileSync(path.join(RAIZ, 'src', 'screens', 'Gestao.jsx'), 'utf8');
    const i = g.indexOf('Apenas administradores podem aceder');
    expect(i).toBeGreaterThan(0);
    // A janela é generosa: os comentários que explicam o defeito vivem entre a
    // frase e o botão, e 900 caracteres não chegavam para lá passar.
    const perto = g.slice(i, i + 1600);
    expect(perto).toMatch(/<Primary t=\{t\} comum label="Fechar"/);
    expect(perto).not.toMatch(/backgroundColor: t\.accent/);
  });
});

describe('o «Fechar» nunca é o botão de maior peso da folha', () => {
  // Havia três, todos com a cor do esquema: o botão que não faz nada pintado
  // como o que apaga a casa.
  it('nenhum `Primary` com rótulo «Fechar» ou «Cancelar» leva o acento', () => {
    const maus = TODOS
      .filter(b => /^"(Fechar|Cancelar|Voltar)"$/.test(b.rotulo) && !b.comum)
      .map(b => `${b.ficheiro}:${b.linha}`);
    expect(maus).toEqual([]);
  });
});

describe('a linha de consequência só aparece onde diz algo novo', () => {
  // O `sub` não é decoração: repetir o que a folha já diz três centímetros
  // acima gasta o único sítio onde caberia uma coisa que ela não diz.
  it('⚠ todos os botões que mexem em dinheiro entre pessoas dizem quanto e a quem', () => {
    const dinheiro = TODOS.filter(b =>
      !b.comum && /Acertar Contas|Confirmar pagamento|Fechar conta e registar/.test(b.rotulo));
    expect(dinheiro.length).toBeGreaterThan(0);
    for (const b of dinheiro) {
      expect(b.temSub).toBe(true);
    }
  });

  it('e os que fecham um período dizem o que fica fechado', () => {
    const periodo = TODOS.filter(b => !b.comum && /Confirmar (abertura|encerramento)/.test(b.rotulo));
    expect(periodo.length).toBe(2);
    for (const b of periodo) expect(b.temSub).toBe(true);
  });
});
