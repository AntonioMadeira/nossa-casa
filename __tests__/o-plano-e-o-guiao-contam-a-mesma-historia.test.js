/**
 * O PLANO DE MUDANÇA E O GUIÃO DE INSTALAÇÃO CONTAM A MESMA HISTÓRIA.
 *
 * ── O que aconteceu ──────────────────────────────────────────────────────────
 *
 * Em 01/10/2026, cinco leitores reviram o `docs/mudar-de-maquina.md` ao lado do
 * `scripts/instalar-no-servidor.sh`. Devolveram 67 achados, 62 de pé, 20 deles
 * capazes de deixar a casa em baixo. **Cinco eram a mesma forma de defeito**, e
 * nenhum deles se via lendo qualquer um dos dois ficheiros sozinho:
 *
 *  1. O plano mandava `scp ... casa@<maquina>`. O guião cria o `casa` com
 *     `--shell /usr/sbin/nologin` e sem palavra-passe, de propósito. O comando
 *     **nunca teria corrido**.
 *
 *  2. O plano mandava `systemctl enable --now cloudflared`. O guião instalava o
 *     `.deb` do cloudflared e **não escrevia unidade nenhuma**. O `.deb` traz o
 *     binário, não o serviço.
 *
 *  3. A unidade do guião apontava `--hooksDir=$RAIZ/db/pocketbase/pb_hooks`. O
 *     guião criava `$RAIZ/db/pocketbase` **vazia**, e o plano dizia «É só isto»
 *     ao copiar o `pb_data`. O PocketBase com um `--hooksDir` que não existe
 *     arranca **sem erro nenhum** e perde nove rotas em silêncio.
 *
 *  4. O guião criava as pastas a pertencer ao `casa`; a cópia do plano entrava
 *     como `root` e ninguém fazia `chown`. O serviço corre como `casa` e a base
 *     ficava só de leitura.
 *
 *  5. O plano citava `docs/onde-alojar.md` como a razão da escolha do
 *     fornecedor. O ficheiro **não existia**.
 *
 * ── Porque é que este guarda ENUMERA ─────────────────────────────────────────
 *
 * Porque a regra desta casa é que à segunda vez se varre tudo e se escreve um
 * guarda que enumera, em vez de remendar o caso. E aqui houve cinco.
 *
 * A forma é sempre a mesma: **dois ficheiros que têm de ser lidos juntos, e
 * cada um a assumir que o outro faz a parte que falta.** Um guarda que
 * confirmasse «o plano menciona os hooks» ficava verde com a menção num
 * parágrafo de despedida sem comando nenhum — que foi exactamente o que
 * aconteceu. Este pergunta o contrário: **de tudo o que o plano manda fazer,
 * o que é que o guião torna impossível?**
 *
 * ⚠ E lê COMANDOS, não prosa. Os dois ficheiros falam de `casa@` e de
 * `cloudflared` nos avisos, a explicar por que razão não se faz assim. Um
 * guarda que procurasse o texto acusava os próprios avisos — já aconteceu nesta
 * casa, com o `new URL(` que estava no comentário a explicar porque é que saiu.
 * Por isso só se olha para dentro dos blocos de código do markdown e para as
 * linhas do guião sem comentário.
 *
 * ── E este guarda já esteve verde com dois destes defeitos repostos ──────────
 *
 * A primeira versão passou as onze provas e depois deixou passar DOIS dos sete
 * defeitos, quando cada um foi reposto de propósito no disco. Os dois buracos
 * eram da mesma família — **medir uma parte e dar por medido o todo**:
 *
 *  • o `rsync` do plano leva o destino numa linha de CONTINUAÇÃO, a seguir a um
 *    `\`. A linha que começava por `rsync` não tinha o `casa@`; a que tinha o
 *    `casa@` não começava por `rsync`. Nenhuma das metades era culpada sozinha.
 *
 *  • a prova do `chown` perguntava «existe algum?». O plano tem um segundo, no
 *    passo do túnel, para o `.cloudflared` — apagar o que entrega a CASA deixava
 *    o outro de pé e a prova verde.
 *
 * Nenhum dos dois se via lendo as provas. Viam-se repondo os defeitos e
 * exigindo vermelho, que é o que o `scratchpad/provar-o-guarda.sh` faz e o que
 * esta casa aprendeu a 29/09/2026 com o `false &&` que o guarda de texto não
 * viu. **Um guarda só vale depois de se ter visto falhar.**
 */
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const ler = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');

const PLANO = 'docs/mudar-de-maquina.md';
const GUIAO = 'scripts/instalar-no-servidor.sh';

// ── Os COMANDOS do plano: só o que está dentro de blocos de código ───────────
//
// ⚠ As linhas de CONTINUAÇÃO juntam-se antes de se partir o texto. A primeira
// versão disto não as juntava, e o guarda deixou escapar o defeito nº 1 da
// lista acima quando ele foi reposto de propósito: no plano o `rsync` leva o
// destino na linha de baixo, a seguir a um `\`. A linha que começa por `rsync`
// não tinha o `casa@`, e a linha que tinha o `casa@` não começava por `rsync` —
// as duas metades do comando, cada uma inocente sozinha.
const comandosDoPlano = () => {
  const t = ler(PLANO);
  const blocos = [];
  for (const m of t.matchAll(/```(?:bash|powershell|sh|yaml)?\n([\s\S]*?)```/g)) {
    blocos.push(m[1]);
  }
  return blocos.join('\n')
    .replace(/\\\n\s*/g, ' ')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));
};

// ── O guião, sem comentários ─────────────────────────────────────────────────
const guiaoSemComentarios = () => ler(GUIAO).split('\n')
  .filter((l) => !/^\s*#/.test(l))
  .join('\n');

describe('o plano de mudança e o guião de instalação contam a mesma história', () => {
  const COMANDOS = comandosDoPlano();
  const GUIAO_NU = guiaoSemComentarios();

  it('há comandos para ler — um guarda que não lê nada passa sempre', () => {
    expect(COMANDOS.length).toBeGreaterThan(20);
    expect(GUIAO_NU.length).toBeGreaterThan(2000);
  });

  // ── 1. Para quem é que se copia ────────────────────────────────────────────
  it('⚠ nenhuma cópia do plano é feita para um utilizador sem shell', () => {
    // O guião decide quem recebe ficheiros. Se ele criar o `casa` com
    // `nologin`, nenhum `scp`/`rsync` do plano pode ter `casa@` do lado de lá.
    const semShell = [];
    for (const m of GUIAO_NU.matchAll(/adduser\b[^\n]*?--shell\s+(\S+)[^\n]*?"?\$?\{?(\w+)/g)) {
      if (/nologin|false/.test(m[1])) semShell.push('casa');
    }
    // O `adduser --system` do Debian dá `nologin` por omissão, mesmo sem a
    // opção escrita — por isso qualquer `--system` conta.
    if (/adduser\s+--system/.test(GUIAO_NU)) semShell.push('casa');

    if (!semShell.length) return;   // o guião mudou de ideias; nada a impor

    const maus = COMANDOS.filter((l) => /^\s*(scp|rsync)\b/.test(l))
      .filter((l) => /\bcasa@/.test(l));
    expect(maus).toEqual([]);
  });

  it('e a entrega acaba sempre com o `chown` sobre a RAIZ, não só sobre um canto', () => {
    // O serviço corre como `casa`; a cópia entra como `root`. Sem o `chown` a
    // base fica só de leitura e o PocketBase entra em ciclo de reinício.
    //
    // ⚠ «Existe algum chown» NÃO CHEGA, e esta prova já deixou escapar o
    // defeito por isso. O plano tem um segundo `chown` no passo do túnel, para
    // o `.cloudflared`; apagar o que entrega a CASA deixava o outro de pé e o
    // guarda verde. O que se exige é o que cobre a raiz inteira.
    const utilizador = (GUIAO_NU.match(/UTILIZADOR="(\w+)"/) || [])[1];
    const raiz = (GUIAO_NU.match(/RAIZ="([^"]+)"/) || [])[1];
    expect(utilizador).toBeTruthy();
    expect(raiz).toBeTruthy();

    const sobreARaiz = new RegExp(
      `chown\\s+-R\\s+${utilizador}:${utilizador}\\s+${raiz}(\\s|$|&|;)`);
    const cobre = COMANDOS.filter((l) => sobreARaiz.test(l));
    expect(cobre.length).toBeGreaterThan(0);
  });

  // ── 2. O que se manda arrancar tem de existir ──────────────────────────────
  it('⚠ toda a unidade que o plano manda arrancar é escrita pelo guião', () => {
    const escritas = new Set(
      [...GUIAO_NU.matchAll(/\/etc\/systemd\/system\/([a-z0-9._-]+)\.service/g)].map((m) => m[1]));
    expect(escritas.size).toBeGreaterThan(0);

    const pedidas = new Set();
    for (const l of COMANDOS) {
      const m = l.match(/systemctl\s+(?:enable|start|restart|disable|status)\b((?:\s+--[\w=-]+)*)\s+([a-z0-9._-]+)/);
      if (m) pedidas.add(m[2].replace(/\.service$/, ''));
    }
    expect(pedidas.size).toBeGreaterThan(0);

    const orfas = [...pedidas].filter((u) => !escritas.has(u));
    expect(orfas).toEqual([]);
  });

  // ── 3. As pastas que o serviço precisa ─────────────────────────────────────
  it('⚠ toda a pasta que a unidade aponta é criada pelo guião', () => {
    // O defeito que ninguém via: `--hooksDir` para uma pasta que nunca foi
    // criada faz o PocketBase arrancar a ler zero ficheiros, SEM ERRO.
    const criadas = new Set();
    for (const m of GUIAO_NU.matchAll(/install\s+-d\b[^\n]*?"(\$RAIZ[^"]*)"/g)) {
      criadas.add(m[1].replace('$RAIZ', ''));
    }
    expect(criadas.size).toBeGreaterThan(3);

    const apontadas = [];
    for (const m of GUIAO_NU.matchAll(/--(?:dir|hooksDir|migrationsDir)=(\$RAIZ[^\s\\]*)/g)) {
      apontadas.push(m[1].replace('$RAIZ', ''));
    }
    expect(apontadas.length).toBe(3);

    const semPasta = apontadas.filter((p) => !criadas.has(p));
    expect(semPasta).toEqual([]);
  });

  it('⚠ e o plano copia alguma coisa para cada uma delas', () => {
    // Criar a pasta não chega: o código tem de lá chegar. A versão anterior
    // criava `db/pocketbase` e mandava copiar só o `pb_data`.
    const destinos = COMANDOS.filter((l) => /^\s*(scp|rsync|mv)\b/.test(l)).join('\n')
      + '\n' + COMANDOS.filter((l) => /^\s*(scp|rsync|mv)\b/.test(l)).join('\n');
    const texto = ler(PLANO);
    for (const pasta of ['pb_hooks', 'pb_migrations', 'pb_data']) {
      const mencionadaNumComando = COMANDOS.some((l) => l.includes(pasta));
      expect([pasta, mencionadaNumComando]).toEqual([pasta, true]);
      // E não só mencionada: mencionada num comando que MOVE qualquer coisa.
      const numComandoQueMove = COMANDOS
        .filter((l) => /^\s*(scp|rsync|mv)\b/.test(l))
        .some((l) => l.includes(pasta));
      expect([pasta, numComandoQueMove]).toEqual([pasta, true]);
    }
    expect(destinos.length).toBeGreaterThan(0);
    expect(texto).toContain('--hooksDir');
  });

  // ── 4. Nada se cita sem existir ────────────────────────────────────────────
  it('⚠ todo o ficheiro do projecto que o plano cita existe no disco', () => {
    // O `docs/onde-alojar.md` foi citado durante três dias sem existir. Uma
    // hiperligação para um ficheiro que não está lá lê-se como «já foi pensado».
    const t = ler(PLANO);
    const citados = new Set();
    for (const m of t.matchAll(/`((?:docs|scripts|src|db|__tests__)\/[\w./-]+?\.\w+)`/g)) {
      citados.add(m[1]);
    }
    expect(citados.size).toBeGreaterThan(3);

    const fantasmas = [...citados].filter((f) => !fs.existsSync(path.join(RAIZ, f)));
    expect(fantasmas).toEqual([]);
  });

  // ── 5. O que a tabela promete ──────────────────────────────────────────────
  it('⚠ a tabela das portas não promete «nenhuma» sem dizer do SSH', () => {
    // A tabela dizia «Portas abertas na VPS | nenhuma» e o parágrafo seguinte
    // abria com `ssh root@...`. Uma contradição dentro do mesmo documento.
    const t = ler(PLANO);
    const linhaDasPortas = t.split('\n').filter((l) => /^\|.*[Pp]ortas abertas/.test(l));
    expect(linhaDasPortas.length).toBeGreaterThan(0);
    // Alguma delas tem de nomear o SSH.
    expect(linhaDasPortas.some((l) => /SSH/i.test(l))).toBe(true);
  });

  // ── 6. A medição que distingue uma casa sem código ─────────────────────────
  it('⚠ o plano mede os hooks, e não só a saúde do servidor', () => {
    // `/api/health` a 200 passa com zero hooks. A única assinatura visível é um
    // 404 onde devia estar um 401.
    const t = ler(PLANO);
    expect(t).toMatch(/api\/casa\/pin/);
    expect(t).toMatch(/401/);
  });

  it('e o verificador de Linux existe e mede a mesma coisa', () => {
    // O `verificar-a-casa.ps1` é de Windows e, depois da mudança, mente nos
    // dois sentidos. O de Linux tem de existir e tem de medir os hooks.
    const v = ler('scripts/verificar-a-casa.sh');
    expect(v).toMatch(/api\/casa\/pin/);
    expect(v).toMatch(/readyConnections/);
    expect(v).toMatch(/pb_data\/pb_data/);   // a armadilha do `mv`
  });

  // ── 7. O cabo sem ponta ────────────────────────────────────────────────────
  it('⚠ o plano não manda definir variáveis que ninguém lê', () => {
    // O `CASA_URL_PUBLICA` esteve no `.env.local` e na unidade do systemd, e
    // uma procura em todo o repositório devolvia essas duas linhas e mais nada.
    // Saiu dos dois sítios em 01/10/2026; a razão está no fim do plano.
    const emComando = COMANDOS.some((l) => /^\s*CASA_URL_PUBLICA\s*=/.test(l));
    expect(emComando).toBe(false);
    expect(GUIAO_NU).not.toMatch(/Environment=CASA_URL_PUBLICA/);
  });
});
