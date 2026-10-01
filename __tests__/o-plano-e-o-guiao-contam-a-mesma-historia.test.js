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

  // ── 7. O túnel de manutenção não pode confundir-se com a casa antiga ───────
  it('⚠ o túnel de SSH do plano não usa a porta onde vive a casa antiga', () => {
    // Na máquina dele o `127.0.0.1:8095` É a casa antiga. Um `ssh -L 8095:...`
    // que não consiga prender a porta escreve um aviso e CONTINUA LIGADO — e as
    // 590 provas correriam contra a casa antiga, verdes, a dizer que a mudança
    // correu bem.
    const tuneis = COMANDOS.filter((l) => /ssh\b.*-L\s+\d+:/.test(l));
    expect(tuneis.length).toBeGreaterThan(0);

    const maus = tuneis.filter((l) => /-L\s+8095:/.test(l));
    expect(maus).toEqual([]);

    // E o que leva a casa tem de morrer se não conseguir prender a porta.
    const paraACasa = tuneis.filter((l) => /:8095\b/.test(l));
    expect(paraACasa.length).toBeGreaterThan(0);
    expect(paraACasa.every((l) => /ExitOnForwardFailure=yes/.test(l))).toBe(true);
  });

  it('⚠ e o `PB_URL` que o plano manda escrever aponta ao túnel, não ao 8095', () => {
    // Senão o `.env.local` manda os scripts para a casa antiga para sempre.
    const pburl = COMANDOS.filter((l) => /^PB_URL=/.test(l));
    expect(pburl.length).toBeGreaterThan(0);
    expect(pburl.some((l) => /127\.0\.0\.1:8095/.test(l))).toBe(false);
  });

  // ── 8. O que o §1 decide, algum comando tem de cumprir ─────────────────────
  it('⚠ o que o plano decide não copiar é excluído por um comando', () => {
    // O §1 decidiu que o `auxiliary.db` e a pasta `backups` não viajam, e
    // nenhum dos `rsync` os excluía. Uma decisão que nenhum comando cumpre é
    // uma decisão que não existe.
    //
    // ⚠ E com asterisco: o `-wal` e o `-shm` do SQLite são onde vive o que
    // ainda não foi gravado no ficheiro principal, e podem ter dezenas de MB.
    //
    // ⚠ A regra não é «o rsync exclui» — é mais funda, e sobreviveu à mudança
    // de ferramenta. Medido a 01/10/2026: o `rsync` não existe na máquina dele
    // (o Git Bash não o traz), e o que viaja são 1,7 MB dos 169, por isso a
    // cópia passou a NOMEAR o que vai em vez de copiar a pasta e excluir.
    //
    // A invariante que vale nas duas formas: **nenhum comando leva a pasta
    // `pb_data` inteira sem excluir os dois.** Quem nomeia um ficheiro lá
    // dentro está a cumprir a decisão pela construção.
    const copias = COMANDOS.filter((l) => /^\s*(scp|rsync)\b/.test(l) && /pb_data/.test(l));
    expect(copias.length).toBeGreaterThan(0);

    const aPastaInteira = copias.filter((l) => {
      const nomeiaOQueVai = /pb_data\/[A-Za-z.]/.test(l);
      const excluiOsDois = /--exclude\s+'?auxiliary\.db\*/.test(l)
                        && /--exclude\s+'?backups/.test(l);
      return !nomeiaOQueVai && !excluiOsDois;
    });
    expect(aPastaInteira).toEqual([]);

    // E nenhuma os leva como ORIGEM, por nome.
    const levamOQueFica = copias.filter((l) => /pb_data\/(auxiliary\.db|backups)/.test(l));
    expect(levamOQueFica).toEqual([]);
  });

  // ── 9. O cabo sem ponta ────────────────────────────────────────────────────
  it('⚠ o plano não manda definir variáveis que ninguém lê', () => {
    // O `CASA_URL_PUBLICA` esteve no `.env.local` e na unidade do systemd, e
    // uma procura em todo o repositório devolvia essas duas linhas e mais nada.
    // Saiu dos dois sítios em 01/10/2026; a razão está no fim do plano.
    const emComando = COMANDOS.some((l) => /^\s*CASA_URL_PUBLICA\s*=/.test(l));
    expect(emComando).toBe(false);
    expect(GUIAO_NU).not.toMatch(/Environment=CASA_URL_PUBLICA/);
  });
});

/**
 * ── E a segunda família: ANUNCIAR NÃO É MEDIR ────────────────────────────────
 *
 * Uma auditoria a 01/10/2026, já com a máquina conhecida (Ubuntu 22.04 numa
 * VPS), encontrou 46 defeitos nos dois guiões — **30 deles silenciosos**. Quase
 * todos eram a mesma forma, repetida em sítios diferentes:
 *
 *   o guião faz uma coisa, não verifica o resultado, e IMPRIME que a fez.
 *
 *  • escrevia `PasswordAuthentication no` num ficheiro, corria `sshd -t` (que
 *    valida a SINTAXE) e anunciava «entrada por palavra-passe desligada» — sem
 *    nunca correr o `sshd -T`, que é quem diz o valor em vigor. E o ficheiro
 *    podia estar a ser ignorado por ordem de leitura.
 *  • `systemctl enable --now fail2ban >/dev/null 2>&1 || true` seguido de
 *    `echo "fail2ban e actualizações automáticas"`.
 *  • `systemd-analyze verify ... | grep -q .` e depois «leia os reparos acima»,
 *    com o `grep -q` a tê-los deitado fora.
 *  • no verificador, seis medições da saúde que calculavam o valor ESPERADO a
 *    partir do OBTIDO — e não podiam falhar, nem com o servidor em baixo.
 *
 * Estas provas não perguntam «está escrito». Perguntam **«o que se afirma foi
 * medido?»** — e proíbem a forma que torna uma medição incapaz de falhar.
 */
describe('o que os guiões anunciam, mediram-no primeiro', () => {
  const GUIAO = guiaoSemComentarios();
  const VERIF = ler('scripts/verificar-a-casa.sh');
  const VERIF_NU = VERIF.split('\n').filter((l) => !/^\s*#/.test(l)).join('\n');

  it('⚠ o passo sem volta do SSH só corre a pedido explícito', () => {
    // A máquina não se consegue provar a si própria: só o cliente dele prova
    // que a chave dele serve. Fechar por omissão é apostar a máquina.
    expect(GUIAO).toMatch(/FECHAR_O_SSH/);
    const i = GUIAO.indexOf('PasswordAuthentication no');
    expect(i).toBeGreaterThan(0);
    // O bloco que escreve isso vive dentro do ramo do pedido explícito.
    const antes = GUIAO.slice(0, i);
    expect(antes).toMatch(/FECHAR_O_SSH["' ]*-eq 0|FECHAR_O_SSH["' ]*-eq 1|if \[ "\$FECHAR_O_SSH"/);
  });

  it('⚠ e mede o EFEITO com `sshd -T` — e a medição pode REPROVAR o passo', () => {
    // ⚠ Não basta que o `sshd -T` apareça: o resumo final do guião também o
    // imprime, e com isso esta prova ficava verde mesmo tirando a medição a
    // sério. O que se exige é que o valor medido tenha um ramo que DESFAZ a
    // alteração — uma medição que não pode reprovar nada não é uma medição.
    const i = GUIAO.indexOf('PasswordAuthentication no');
    const depois = GUIAO.slice(i);
    expect(depois).toMatch(/sshd -T/);
    expect(depois).toMatch(/erro\s+"[^"]*passwordauthentication/);
  });

  it('⚠ e o ficheiro ordena ANTES do que o cloud-init deixa', () => {
    // No Ubuntu o `Include` está no topo do sshd_config e o PRIMEIRO valor
    // vence. Um `50-cloud-init.conf` com `PasswordAuthentication yes` ganhava a
    // um ficheiro chamado `nossa-casa.conf`.
    const m = GUIAO.match(/sshd_config\.d\/([\w.-]+\.conf)/);
    expect(m).toBeTruthy();
    const nome = m[1];
    const prefixo = (nome.match(/^(\d+)-/) || [])[1];
    expect(prefixo).toBeTruthy();
    expect(Number(prefixo)).toBeLessThan(50);
  });

  it('⚠ o guião NUNCA afrouxa uma definição de SSH que já esteja mais apertada', () => {
    // ⚠ 01/10/2026. O guião escrevia `PermitRootLogin prohibit-password` sempre.
    // A VPS do dono tem `PermitRootLogin no` — mais apertado — e correr o guião
    // ter-lhe-ia **ABERTO** a entrada do root por chave, numa máquina que a
    // tinha fechada, enquanto imprimia que a estava a endurecer.
    //
    // A classe não é «faltou uma linha»: é **presumir que o guião manda mais do
    // que o dono da máquina**. Um guião de segurança lê o que lá está e nunca
    // baixa — no limite, não mexe.
    expect(GUIAO).toMatch(/PermitRootLogin/);
    // Não pode ser um valor fixo escrito no heredoc.
    expect(GUIAO).not.toMatch(/^\s*PermitRootLogin\s+(prohibit-password|yes|without-password)\s*$/m);
    // Tem de ser calculado a partir do que o sshd diz estar em vigor...
    expect(GUIAO).toMatch(/PermitRootLogin \$\w+/);
    expect(GUIAO).toMatch(/permitrootlogin /);
    // ...e conhecer os valores mais apertados, para os deixar em paz.
    expect(GUIAO).toMatch(/forced-commands-only/);
  });

  it('⚠ com `set -u`, nenhuma variável de AMBIENTE é lida sem valor por omissão', () => {
    // ⚠ 01/10/2026, a correr na VPS do dono: «line 452: SSH_CONNECTION:
    // unbound variable». O guião morreu no passo 9 — depois de já ter mexido na
    // muralha e no Webmin — sem escrever o fail2ban nem imprimir o resumo.
    //
    // A causa: o `sudo` limpa o ambiente (`env_reset`), por isso o
    // `SSH_CONNECTION` da sessão não chega lá dentro; e com `set -u` ler uma
    // variável que não existe é fatal. **Um guião que pára a meio é pior do que
    // um que não começa**: deixa a máquina num estado que ninguém escreveu.
    //
    // Enumera-se: qualquer nome em MAIÚSCULAS que o guião LEIA sem o ter
    // atribuído é ambiente, e ambiente debaixo de `sudo` pode não existir.
    expect(GUIAO).toMatch(/set -[a-z]*u[a-z]* /);

    const atribuidas = new Set([
      // Da shell, sempre definidas.
      'IFS', 'PATH', 'HOME', 'PWD', 'LANG', 'LC_ALL',
      // ⚠ E as do AWK. O guião tem `awk '{print $NF}'` e companhia: o `$NF` ali
      // é do awk, não da shell, e o `set -u` não lhe toca. Foi o primeiro (e
      // único) achado desta prova, e era um falso positivo meu.
      'NF', 'NR', 'FS', 'OFS', 'ORS', 'RS', 'FILENAME', 'FNR',
    ]);
    for (const m of GUIAO.matchAll(/^\s*(?:export\s+|local\s+)?([A-Z][A-Z0-9_]*)=/gm)) {
      atribuidas.add(m[1]);
    }
    const semOmissao = new Set();
    for (const m of GUIAO.matchAll(/\$\{?([A-Z][A-Z0-9_]*)(:-|:=|:\?|[}\s]|$)?/g)) {
      if (atribuidas.has(m[1])) continue;
      if (m[2] === ':-' || m[2] === ':=' || m[2] === ':?') continue;
      semOmissao.add(m[1]);
    }
    expect([...semOmissao]).toEqual([]);
  });

  it('⚠ e o que o guião reinicia, espera-o — não pergunta ao segundo seguinte', () => {
    // O Webmin é um Perl que demora mais do que os 2 s que o guião esperava.
    // Ele gritou «não está a escutar em lado nenhum — reinicie-o à mão» a um
    // serviço que subiu logo a seguir, e o dono julgou que lhe tinham derrubado
    // o painel. Um instrumento que mede cedo de mais mente tão bem como um que
    // não mede.
    const i = GUIAO.indexOf('systemctl restart webmin');
    if (i < 0) return;
    const depois = GUIAO.slice(i, i + 900);
    expect(depois).not.toMatch(/^\s*sleep 2\s*$/m);
    expect(depois).toMatch(/for _ in \$\(seq/);     // espera em ciclo
    expect(depois).toMatch(/antes-da-casa/);        // e desfaz se não subir
  });

  it('⚠ a muralha preserva o que já escutava — e diz o que preservou', () => {
    // ⚠ 01/10/2026. A VPS do dono não era uma máquina vazia: além do SSH,
    // escutavam para a internet o nginx (80) e o Webmin (10000), e em
    // `127.0.0.1` uma MariaDB, uma PostgreSQL e mais um serviço. O bloco da
    // muralha fazia `default deny incoming` e abria só o SSH — cortava os dois,
    // em silêncio, numa máquina que o guião não pôs lá.
    //
    // É a terceira vez que a mesma forma aparece (o Webmin foi a segunda):
    // **fechar o que outra pessoa abriu, sem olhar.** Fechar é decisão do dono;
    // deixá-lo sem saber o que está aberto também não serve. Logo: enumerar.
    const i = GUIAO.indexOf('ufw default deny incoming');
    expect(i).toBeGreaterThan(0);
    //
    // ⚠ E não basta procurar `ss -ltn` antes do `ufw`: o bloco do Webmin também
    // tem um, e com isso esta prova ficava verde depois de se apagar a
    // enumeração da muralha. Exige-se a LISTA e o ciclo que a abre.
    const antes = GUIAO.slice(0, i);
    expect(antes).toMatch(/ja_abertas="\$\(ss -ltn/);   // enumerou o que escuta
    expect(antes).toMatch(/for p in \$ja_abertas/);     // e abriu cada uma
    expect(antes).toMatch(/ufw allow/);
    expect(GUIAO.slice(i)).toMatch(/preservadas/);      // e di-lo, depois
  });

  it('⚠ e valida a chave de QUEM entra, não a do root', () => {
    // Com `PermitRootLogin no` o root não entra de todo: validar
    // `/root/.ssh/authorized_keys` seria medir uma conta que ninguém usa, e
    // fechar a palavra-passe com base nisso tranca o dono fora da máquina.
    expect(GUIAO).toMatch(/SUDO_USER/);
    expect(GUIAO).not.toMatch(/chaves="\/root\/\.ssh\/authorized_keys"/);
  });

  it('⚠ nada que leve `|| true` é anunciado como feito sem um `is-active`', () => {
    // O fail2ban era ligado com `|| true` e dado por ligado na linha seguinte.
    const i = GUIAO.indexOf('fail2ban');
    expect(i).toBeGreaterThan(0);
    expect(GUIAO).toMatch(/is-active fail2ban/);
  });

  it('⚠ os reparos do systemd são IMPRESSOS, não engolidos por um `grep -q`', () => {
    expect(GUIAO).toMatch(/systemd-analyze verify/);
    expect(GUIAO).not.toMatch(/systemd-analyze verify[^\n]*\|\s*grep -q/);
  });

  it('⚠ se o guião prende o Webmin, mede-o — e o verificador também', () => {
    if (!/miniserv\.conf/.test(GUIAO)) return;    // não mexe nele: nada a impor
    expect(GUIAO).toMatch(/ss -ltn/);             // mediu onde ele escuta
    expect(VERIF_NU).toMatch(/miniserv\.conf/);   // e o verificador vigia-o
    expect(VERIF_NU).toMatch(/ss -ltn/);
  });

  it('⚠ NENHUMA medição do verificador calcula o esperado a partir do obtido', () => {
    // A forma proibida, e é a que lá estava:
    //   ver "$c" "${itens:-recusado}" "$([ -n "$itens" ] && echo 0 || echo recusado)"
    // O terceiro argumento do `ver` é o que se EXIGE: tem de ser uma constante
    // ou uma variável de configuração, nunca uma expressão calculada. Seis
    // linhas assim davam OK a qualquer resposta, incluindo a nenhuma.
    //
    // ⚠ E esta prova JÁ FALHOU EM APANHAR O QUE PROCURA. A primeira versão
    // exigia `"\$\([^"]*\)"$` — sem aspas dentro do `$(...)`. Mas a forma real,
    // tanto a que estava no ficheiro como a que se repôs para a provar, TEM
    // aspas lá dentro (`[ -n "${itens:-}" ]`). O guarda contra medições que não
    // podem falhar era, ele próprio, uma medição que não podia falhar.
    // Apanhado a 01/10/2026 pela 13.ª das catorze injecções.
    const tautologias = VERIF_NU.split('\n')
      .map((l) => l.trim())
      .filter((l) => /^ver(UmDe)?\s/.test(l))
      .filter((l) => /"\$\(.*\)"\s*$/.test(l));
    expect(tautologias).toEqual([]);
  });

  it('⚠ e o que não se conseguiu medir diz-se, em vez de passar por bom', () => {
    // Um verificador que dá por boa uma coisa que não viu é pior do que não
    // existir. O `naoMedi` e o código de saída 2 são o que impede isso.
    expect(VERIF_NU).toMatch(/naoMedi\(/);
    expect(VERIF_NU).toMatch(/NÃO MEDIDO/);
    expect(VERIF_NU).toMatch(/exit 2/);
  });

  it('⚠ e o `codigo()` não concatena o 000 do curl com a sua própria mensagem', () => {
    // `curl -w %{http_code}` escreve `000` E sai com erro: um `|| echo "sem
    // resposta"` não substitui, acrescenta — saía `000sem resposta`.
    const i = VERIF_NU.indexOf('codigo()');
    expect(i).toBeGreaterThan(0);
    const corpo = VERIF_NU.slice(i, VERIF_NU.indexOf('\n}', i));
    expect(corpo).not.toMatch(/\|\|\s*echo\s+["']sem resposta/);
    expect(corpo).toMatch(/000/);   // trata-o explicitamente
  });

  it('⚠ e o verificador mede a única porta por onde a máquina se perde', () => {
    // A primeira versão verificava a casa e ignorava o SSH, a ufw e o fail2ban.
    for (const oque of ['sshd -T', 'ufw status', 'is-active fail2ban']) {
      expect([oque, VERIF_NU.includes(oque)]).toEqual([oque, true]);
    }
  });
});
