# Mudar a casa para uma máquina alugada

> ✅ **Feito a 14/10/2026.** A casa vive em `root@136.144.202.8` (Ubuntu 22.04),
> em `/opt/nossa-casa`, com os serviços `nossa-casa` e `cloudflared` no
> `systemd`. A firewall deixa o SSH (22) e, desde 14/10/2026, o 80 e o 443: o
> Nginx serve a app web em `anossacasa.app` diretamente, sem túnel, e com as
> portas fechadas o site ficava inacessível. O PocketBase (8095) continua só em
> `127.0.0.1`, e a casa (`casa.anossacasa.app`) continua a chegar pelo túnel.
> O login por password está desligado. A máquina antiga ficou com os serviços
> parados e o `pb_data.antes-da-vps` como cópia de regresso.
>
> **Os scripts `db/pocketbase/*.mjs` apontam a `127.0.0.1:8095` por omissão**, e
> esse endereço já não é a casa. Contra a casa a sério, abra um túnel e corra-os
> como sempre: `ssh -L 8095:127.0.0.1:8095 root@136.144.202.8`.
> `npm run db:servir` arranca um servidor LOCAL — serve para desenvolver, já não
> é a casa. Para verificar a casa: `verificar-a-casa.ps1`.
>
> **Cópia diária:** o próprio PocketBase faz uma às 03:00 e guarda as 14 mais
> recentes, em `/opt/nossa-casa/pb_data/backups/` (Settings → Backups). Fica na
> mesma máquina: para ter uma fora dela, puxe-as com
> `scp root@136.144.202.8:/opt/nossa-casa/pb_data/backups/*.zip .`.
> A cópia pontual de 14/10/2026 está em `copias-da-vps/`, na máquina antiga.

> Escrito a 28/09/2026. **Reescrito a 01/10/2026**, depois de uma revisão
> adversarial — cinco leitores sobre o plano e o guião, 67 achados, 62 de pé,
> 20 deles capazes de deixar a casa em baixo ou de a partir em duas.
>
> A versão anterior mandava correr comandos que **não podiam funcionar**: um
> `scp` para um utilizador sem shell, um `systemctl enable` para uma unidade que
> ninguém escrevia, e uma cópia que deixava para trás o código de que o servidor
> precisa para ter rotas. Nenhum desses defeitos se via lendo o plano sozinho —
> viam-se lendo o plano **ao lado** do `scripts/instalar-no-servidor.sh`, porque
> cada um assumia que o outro fazia a parte que falta.
>
> Alojamento e domínio: **Amen** (`www.amen.pt`).

## A ideia que torna isto pequeno

⚠ **O túnel vai com a casa, e mais nada muda lá fora.**

Seria natural pensar que mudar de máquina obriga a mexer no DNS e nos URIs
autorizados da consola da Google. Quase não obriga — desde que o `cloudflared`
passe a correr na máquina nova com as mesmas credenciais do túnel.

Um túnel da Cloudflare não é um endereço: é uma ligação de saída. O
`casa.anossacasa.app` aponta para o **túnel**, não para um IP. Quem corre o
`cloudflared` com aquele ficheiro de credenciais **é** o outro lado do túnel.
Mover o ficheiro move a casa.

| | |
|---|---|
| DNS de `anossacasa.app` | **não muda** |
| Certificado TLS | **não há** — é da Cloudflare, como hoje |
| Portas abertas para a APP | **nenhuma** — nem 80, nem 443, nem 8095 |
| Portas abertas, ao todo | **uma: o SSH.** Trata-se no §2 — ver abaixo |
| URIs autorizados na Google | **os da app não mudam; os do servidor mudam, e são dois** |

⚠ **O domínio está registado na Amen, mas o DNS não.** Medido a 01/10/2026: os
servidores de nomes de `anossacasa.app` são `drew.ns.cloudflare.com` e
`raegan.ns.cloudflare.com`, e o `casa.anossacasa.app` resolve para endereços da
Cloudflare. É **essa delegação** que faz o túnel funcionar, e não o registador.
Se um dia alguém "arrumar" o domínio apontando os servidores de nomes de volta
para a Amen, o túnel morre e a casa deixa de ter endereço — o registo continuar
na Amen não é problema nenhum, mudar os NS é.

⚠ **«Nenhuma porta aberta» era meia verdade, e a meia que falta é a que conta.**
A app não expõe nada. Mas entra-se na máquina por SSH, e uma VPS leva
varrimentos de portas desde o primeiro minuto de vida. O
`scripts/instalar-no-servidor.sh` passou a tratar disso no passo 0: chave
pública apenas, `ufw` a deixar entrar só a porta do SSH, `fail2ban` e
actualizações de segurança automáticas. Dizer «nenhuma» e abrir o parágrafo
seguinte com `ssh <utilizador>@...` era uma contradição dentro do mesmo documento.

## ⚠ O que muda, e é o preço disto: duas pontas do mesmo túnel são RÉPLICAS

A versão anterior deste plano dizia que o túnel «só pode correr num sítio de
cada vez» e que, ao arrancar na VPS, «a casa da sua máquina deixa de responder».
**É falso, e é falso na direcção perigosa.**

O mesmo túnel a correr em dois sítios com as mesmas credenciais não dá erro nem
exclui ninguém: dá **réplicas**. A Cloudflare reparte os pedidos pelas duas
pontas. Metade da família fala com a base de dados da VPS e metade com a do
computador dele, ao acaso, pedido a pedido — e as duas bases divergem sem que
nada se queixe. Uma despesa lançada pela Rita pode nunca chegar ao telefone do
Tomás, e um dia depois é impossível saber qual das duas casas é a verdadeira.

Daí duas consequências que atravessam este documento:

- **Desarmar não é parar.** Os dois serviços do Windows estão em `StartMode:
  Auto` (medido a 01/10/2026). Um `Stop-Service` sobrevive até ao reinício
  seguinte, e nesse dia a casa antiga volta e fica a responder em paralelo com a
  nova. O §3 desarma-os primeiro.
- **A casa nova arranca antes do túnel, e confere-se em `127.0.0.1`.** Só depois
  de os números baterem é que o túnel sobe. Ver o §7.

## A saúde vai com a casa — decidido, e medido

Hoje a app marca `http://127.0.0.1:8095`. Na máquina nova marca
`https://casa.anossacasa.app`, e **a saúde continua a subir**.

⚠ **Isto foi uma decisão, tomada em 30/09/2026, e não o comportamento por
omissão.** Até 29/09 a regra era outra — a saúde só subia para um servidor que
vivesse dentro de casa, e o endereço é que decidia. Com essa regra, a mudança
para a máquina alugada teria **desligado a sincronização da saúde em silêncio**:
medido contra um endereço que não conta como de casa, davam 32 provas e 2
histórias de aceitação a falhar, e o outro adulto deixava de ver as receitas e
as alergias dos filhos.

O dono da casa decidiu que sobe na mesma, e que o RGPD é preocupação dele. A
decisão está declarada em `src/endereco.js` (`A_SAUDE_SOBE`), num sítio só,
lida pelos seis caminhos por onde a saúde sai do dispositivo — inverte-se numa
linha se um dia mudar.

**Verificado nos dois mundos**, que é o que dá confiança para mudar de máquina:

|  | hoje (`127.0.0.1`) | destino (fora de casa) |
|---|---|---|
| `db:provar` | 590 ✓ | **590 ✓** |
| `aceitacao` | 10 / 70 ✓ | **10 / 70 ✓** |

A simulação do destino faz-se com `PB_URL=http://localtest.me:8095` — um nome
público que resolve para `127.0.0.1` e que **não** conta como de casa. Mesmo
servidor, mesmos dados, comportamento do alugado.

⚠ **Os registos clínicos viajam dentro do `pb_data`, e o disco da VPS não é
cifrado.** O fornecedor consegue ler o `data.db` e as fotografias dos exames em
repouso, e um instantâneo do disco leva-os inteiros. Isto faz parte do que foi
decidido — fica escrito para que seja uma decisão informada e não uma surpresa.
Quem quiser reduzir o que lá fica **sem tocar na decisão**, o alvo prático é a
pasta `storage`: as fotografias são o que mais dói e o que mais fácil seria
guardar noutro lado.

## Antes de começar

- [x] **Em que país fica a máquina?** Já não é preciso perguntar: está medido.
      O endereço da VPS pertence a `TRANSIP-NL-VPS-POD0-RTM0-CUSTOMERS`,
      `country: NL` — o ferro é da **TransIP, nos Países Baixos**, do mesmo
      grupo que a Amen. Marca portuguesa, máquina holandesa. UE, portanto sem
      transferência para país terceiro; mas o disco está sob lei neerlandesa.
      Ver `docs/onde-alojar.md`. *(O contrato de subcontratação: ele disse que o
      RGPD é preocupação dele — fica como decisão tomada, não como passo por
      fazer.)*
- [ ] **Uma cópia de segurança tirada pelo próprio PocketBase**, e não uma cópia
      da pasta com o servidor a andar. Painel → *Settings* → *Backups* → *New
      backup*. Uma cópia de um SQLite tirada a quente pode sair rasgada a meio de
      uma escrita; a do PocketBase fecha a base no momento certo.
- [ ] **E restaurá-la uma vez**, num PocketBase descartável noutra porta, antes
      de começar. *Uma cópia que nunca foi aberta não é uma cópia.*
- [ ] **Levar essa cópia para fora das duas máquinas** (disco externo, ou a
      nuvem que ele usa).
- [ ] **Mudar o superutilizador do PocketBase.** O `db/pocketbase/ambiente.mjs`
      traz `admin@nossacasa.local` como valor por omissão, e este repositório é
      público: o *login* de administração da casa está publicado no GitHub. Antes
      de a base viajar para uma máquina alugada, no painel local: endereço novo,
      e palavra-passe nova e gerada. Actualizar `PB_ADMIN` e `PB_ADMIN_PASS` no
      `.env.local`.

      ⚠ **E NÃO ligar a autenticação de dois factores**, por mais tentador que
      pareça. O PocketBase 0.40 tem-na, e ligá-la no `_superusers` parte o §8
      inteiro e o `db:google` do §10: todos os scripts entram por
      `authWithPassword`, e com dois factores essa chamada passa a devolver um
      `mfaId` em vez de uma sessão. Perder-se-iam as 590 provas, as 10 histórias
      e o `db:campos` — toda a manutenção. A tranca que faz o trabalho aqui é
      outra: o `_superusers` não é alcançável da internet (regra do `config.yml`)
      e o painel só se abre pelo túnel de SSH do §8.
- [ ] **Confirmar que a máquina dele tem `rsync`.** O §5 usa-o quatro vezes, e o
      Git Bash do Windows **não o traz**. Descobrir isso com a casa já desarmada
      é a pior altura possível:

      ```bash
      rsync --version | head -1   # tem de escrever alguma coisa
      ```

      Se não tiver: instalar (`pacman -S rsync` no MSYS2, ou usar o WSL), ou
      trocar os quatro `rsync` por `scp -r` — que funciona, mas não retoma nem
      compara, e repete tudo a cada tentativa.
- [ ] **Acrescentar dois URIs na consola da Google**, sem tirar os que lá estão:
      `https://casa.anossacasa.app/api/agenda/retorno` e
      `https://casa.anossacasa.app/api/oauth2-redirect`. São **acrescentos**: os
      de `127.0.0.1:8095` e `localhost:8082` ficam, e são o que faz o «voltar
      atrás» funcionar. *(Ver mais abaixo porque é que estes mudam e os da app
      não.)*
- [ ] **Escrever o que os telemóveis da casa marcam HOJE.** O `.env.local` desta
      máquina diz `127.0.0.1:8095`, e isso não pode ser o que os telefones usam —
      um telefone não fala com o `127.0.0.1` do computador dele. O regresso tem
      de repor **o que eles usam**, não o que está no ficheiro.
- [ ] **Avisar a casa.** Há uma janela de minutos em que a app não responde.
- [ ] Correr as três baterias **também** com `PB_URL=http://localtest.me:8095`,
      e as duas corridas têm de dar o mesmo. É o ensaio da mudança.

## A migração, por ordem

### 1. Encolher o que se vai copiar

⚠ O `auxiliary.db` são os registos de pedidos do PocketBase — 244 mil linhas a
28/09/2026, 132 MB, e 163 MB uma semana depois. **Não é a casa**, e não precisa
de viajar: o PocketBase recria-o no arranque. Levá-lo seria levar o histórico de
acessos de uma app de saúde de uma família para a máquina de outra pessoa sem
razão nenhuma.

**Decisão: o `auxiliary.db` não se copia.** A retenção reduz-se dos dois lados
(Painel → *Settings* → *Logs*; 7 dias chegam) para o problema não voltar a
crescer no disco de 25 GB.

**E a pasta `pb_data/backups` também não.** São as cópias que o PocketBase já
tirou nesta máquina (8,5 MB a 28/09). Copiá-las seria levar o retrato da casa
antiga para dentro da casa nova — e o §12 promete que a máquina antiga fica
**intacta** como cópia de segurança, o que só é verdade se as cópias ficarem lá.
Do lado novo nascem cópias novas, que é o que o §11 manda ligar.

⚠ E se algum dia se quiser mesmo encolher o ficheiro: reduzir a retenção **não
encolhe o ficheiro**. O SQLite liberta as páginas para dentro e o tamanho fica.
Só um `VACUUM`, com o servidor parado, o reduz. Escreva o número medido no dia,
e não o de 28/09.

### 2. Preparar a VPS

⚠ **O root NÃO entra nesta máquina.** Medido a 01/10/2026: a VPS tem
`PermitRootLogin no`, que é a postura certa e mais apertada do que a que este
plano presumia. Tudo o que se segue passa por **uma conta com `sudo`** — o
`ssh`, os `scp`, o guião. Onde estiver `<utilizador>`, é essa conta.

⚠ **E o guião não baixa isso.** A versão anterior escrevia sempre
`PermitRootLogin prohibit-password`, o que **abriria** a entrada do root por
chave numa máquina que a tem fechada, enquanto imprimia que estava a endurecer.
Agora lê o valor em vigor e nunca o afrouxa.

⚠ **Os dois guiões têm de LÁ CHEGAR primeiro.** Nenhum passo os copiava, e o
`§7` manda correr um `/opt/nossa-casa/verificar-a-casa.sh` que nunca tinha sido
posto lá. Na máquina dele:

```bash
scp scripts/instalar-no-servidor.sh scripts/verificar-a-casa.sh <utilizador>@<a-maquina>:~/
```

E depois, **na VPS**:

```bash
ssh <utilizador>@<a-maquina>
sudo bash ~/instalar-no-servidor.sh
```

*(O `sudo` conta: o guião recusa correr sem ser como root, e usa o `SUDO_USER`
para saber de quem é a chave a validar e onde é que a cópia aterra.)*

O guião faz tudo o que não depende dos dados: espera pelo `cloud-init`, instala
os pacotes, o fuso de Lisboa, 1 GB de swap, o utilizador `casa`, **as pastas —
incluindo `pb_hooks` e `pb_migrations`**, o PocketBase 0.40.1 fixo, **as duas
unidades do `systemd`**, o Webmin, a `ufw` e o `fail2ban`. Instala também o
verificador em `/opt/nossa-casa/`. Deixa tudo pronto e **pára sem arrancar nada**.

#### ⚠ O SSH fecha-se num segundo passo, e só depois de provado

O guião **não** fecha a entrada por palavra-passe sozinho. A razão é dura: a
máquina não se consegue provar a si própria. Só o cliente dele prova que a chave
dele serve — e a versão anterior fechava-a porque o `authorized_keys` não estava
vazio, o que deixava passar por boa uma linha em branco, um comentário, ou o
prefixo `command="echo 'Please login as the user...'"` que o `cloud-init` escreve
no ficheiro do root e que liga, imprime uma frase e desliga.

**Na máquina dele, numa janela nova:**

```bash
ssh -o BatchMode=yes -o PreferredAuthentications=publickey \
    -o PasswordAuthentication=no <utilizador>@<a-maquina> true && echo CHAVE-BOA
```

Só se escrever `CHAVE-BOA`, **na VPS**:

```bash
bash /root/instalar-no-servidor.sh --fechar-o-ssh
```

Esse passo **mede** o resultado com `sshd -T` e desfaz-se sozinho se o valor em
vigor não for `no` — por exemplo porque um `50-cloud-init.conf` ganha ao ficheiro
da casa (no Ubuntu o `Include` está no topo e o **primeiro** valor vence; é por
isso que o ficheiro se chama `00-nossa-casa.conf`).

#### ⚠ O Webmin sai da internet

Esta máquina tem Webmin. Medido a 01/10/2026, de fora: a porta **10000 estava
aberta para a internet**, a servir o formulário de entrada. O Webmin corre como
**root** — é a maior superfície de ataque desta casa, maior do que o PocketBase,
que escuta em `127.0.0.1` e tem o painel tapado pelo túnel.

O guião prende-o a `127.0.0.1` (com cópia do ficheiro anterior em
`miniserv.conf.antes-da-casa`) e **não** abre a 10000 na `ufw`. Passa a abrir-se
como o painel do PocketBase:

```bash
ssh -N -L 10000:127.0.0.1:10000 <utilizador>@<a-maquina>
# e depois, no navegador:  https://127.0.0.1:10000/
```

Se preferir tirá-lo da máquina: `apt-get purge webmin`. É a superfície mais
pequena, e perde-se o painel.

### 3. Desarmar a casa antiga — e só depois pará-la

⚠ **Desarmar primeiro.** Os dois serviços estão em `StartMode: Auto`: um
`Stop-Service` sozinho volta atrás no reinício seguinte, e aí passam a existir
duas pontas do mesmo túnel. Ver a secção das réplicas, acima.

⚠ **E pela ordem: primeiro o túnel, depois o servidor.** Ao contrário, fica uma
janela em que o túnel entrega pedidos a um servidor que já morreu.

São quatro comandos que têm de correr por esta ordem, e **cada um tem de ser
medido depois** — mandar parar não é ter parado. Escritos à mão numa consola, a
tentação é mandar os quatro e ler só o último. Por isso são um ficheiro:

```powershell
# NUMA CONSOLA ELEVADA (Executar como administrador):
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\cortar-a-casa-antiga.ps1
```

O `scripts/cortar-a-casa-antiga.ps1` recusa correr sem elevação, desarma os dois
serviços e **confere o `StartMode` depois** de os desarmar, para-os pela ordem
certa esperando que parem de facto, confirma que o `127.0.0.1:8095` deixou de
responder — o que apanha um segundo PocketBase a correr fora do serviço — e
grava o resumo do §4 em `resumo-da-casa-antiga.txt`. Não apaga nada.

### 4. Gravar o resumo da casa antiga — **com ela já parada**

⚠ **Sem isto, o §7 mede que existe um servidor — não que é esta casa.** Um
PocketBase acabado de nascer numa pasta vazia responde `200` ao `/api/health`
exactamente como o verdadeiro. O `verificar-a-casa.ps1` já tem esse aviso
escrito, em letras, desde o dia em que o NSSM comeu as aspas dos argumentos e o
serviço arrancou a apontar para o sítio errado.

⚠ **E é por isso que este passo vem DEPOIS de parar, e não antes.** A versão
anterior mandava tirar o `sha256` «com a casa ainda a andar» e compará-lo do
outro lado — e **nunca poderia bater**: entre a leitura e a cópia o servidor
continuava a escrever na base. O resumo tem de ser tirado do mesmo ficheiro
parado que vai ser copiado.

```powershell
cd "C:\Users\amadeira\Claude\Projects\Nossa Casa"
certutil -hashfile pb_data\data.db SHA256
(Get-ChildItem -Recurse pb_data -File | Measure-Object Length -Sum).Sum
(Get-ChildItem -Recurse pb_data\storage -File).Count
```

Guarde os três números. O `sha256` do `data.db` repete-se do outro lado **antes
do primeiro arranque** — o primeiro arranque escreve na base e a partir daí o
resumo deixa de bater, e isso é normal.

### 5. Copiar o `pb_data` — **e o código**

⚠ **«É só isto» não era só isto.** A versão anterior copiava o `pb_data` e
dizia que a pasta é a base de dados. É verdade para os DADOS e falso para a
casa: os **hooks** são código, vivem em `db/pocketbase/pb_hooks`, e a unidade do
`systemd` aponta-lhes com `--hooksDir`. Um `--hooksDir` para uma pasta vazia faz
o PocketBase arrancar **sem erro nenhum**, e desaparecem nove rotas — os dois
caminhos do PIN (ninguém repõe nem muda o PIN de uma criança, e a criança fica
de fora da app), o avatar, o «Começar de Zero», as quatro da agenda da Google e
o `/lista/{sinal}` de quem está no supermercado. E pior do que as rotas: as
escritas automáticas caem — uma partilha nasce sem `sinal` e sem prazo, um
membro sem `pin_definido`, e o `Cross-Origin-Opener-Policy` da entrada pela
Google deixa de ser posto. Todas as medições do plano antigo passavam.

Esta casa já apanhou exactamente este defeito uma vez, com o servidor a correr
com o `--hooksDir` de outra árvore (`TAREFAS.md:396`): *«a rota dava 404 SEM
ERRO NENHUM»*.

⚠ **E a cópia é feita como `root`, não como `casa`.** O utilizador `casa` é
criado sem shell e sem palavra-passe, de propósito — não recebe um `scp`. A
resposta certa **não** é dar-lhe uma shell: é copiar para uma zona de chegada do
`root` e entregar a pasta a seguir.

#### O que viaja são 1,7 MB, e não os 169

Medido a 01/10/2026, na máquina antiga:

| | |
|---|---|
| `auxiliary.db` (+ `-wal`, `-shm`) | **159 MB** — **fica** (§1) |
| `backups/` | **8,6 MB** — **fica** (§1) |
| `types.d.ts` | 784 KB — fica; é um ficheiro gerado, para escrever hooks |
| **`data.db`** | **888 KB** — **vai** |
| **`storage/`** | **vazia** — vai na mesma, para existir |

⚠ **A pasta `storage` não tem um único ficheiro.** O plano assumia que levava as
fotografias dos exames; hoje não há nenhuma. Muda duas coisas: a cópia é
minúscula, e **nenhuma imagem clínica viaja nesta mudança**. No dia em que
houver anexos, isto deixa de ser verdade — e é por isso que fica medido, com
data.

**Por isso a cópia nomeia o que vai, em vez de copiar a pasta e excluir.** É
mais curto, não precisa de `rsync` (que o Git Bash **não traz** — confirmado
nesta máquina) e não há como enganar-se a excluir.

**Com a casa já parada (§3), na máquina dele:**

```bash
ssh <utilizador>@<a-maquina> 'mkdir -p ~/chegada/pb_data'
scp pb_data/data.db* <utilizador>@<a-maquina>:~/chegada/pb_data/
scp -r pb_data/storage <utilizador>@<a-maquina>:~/chegada/pb_data/
scp -r db/pocketbase/pb_hooks db/pocketbase/pb_migrations <utilizador>@<a-maquina>:~/chegada/
```

⚠ **`data.db*` com asterisco.** Com o servidor parado o SQLite normalmente já
fechou o `-wal` dentro do ficheiro principal — mas se ainda lá estiver, é onde
vivem as últimas escritas, e deixá-lo para trás perde-as em silêncio.

*(Se um dia a `storage` crescer, vale a pena o `rsync`, que retoma e compara:
`rsync -a --exclude 'auxiliary.db*' --exclude 'backups/' pb_data/ <utilizador>@…:~/chegada/pb_data/`.
O `scp` repete tudo a cada tentativa, o que com 1,7 MB é indiferente e com
1,7 GB não é.)*

**E entregar, na VPS:**

```bash
rmdir /opt/nossa-casa/pb_data 2>/dev/null
sudo mv ~/chegada/pb_data /opt/nossa-casa/
sudo mv ~/chegada/pb_hooks ~/chegada/pb_migrations /opt/nossa-casa/db/pocketbase/
sudo chown -R casa:casa /opt/nossa-casa
sudo chmod 750 /opt/nossa-casa
sudo chmod 700 /opt/nossa-casa/.cloudflared
```

⚠ **Confirme antes de avançar** — as três coisas que já partiram casas:

```bash
ls -l /opt/nossa-casa/pb_data/data.db        # existe, ~900 KB, dono casa
ls /opt/nossa-casa/pb_data/pb_data           # tem de dizer «não existe»
ls /opt/nossa-casa/db/pocketbase/pb_hooks/   # tem de ter 8 ficheiros .js
sha256sum /opt/nossa-casa/pb_data/data.db    # igual ao do §4
```

*(O `pb_data/pb_data` é a armadilha do `mv` para uma pasta que já existia: o
servidor arranca com uma base **vazia** e responde 200 a tudo.)*

### 6. Levar o túnel

⚠ **Leia primeiro o ficheiro que o serviço usa de facto.** O serviço do Windows
corre com `--config "C:\Windows\System32\config\systemprofile\.cloudflared\config.yml"`
(medido a 01/10/2026) — **não** com o que está no perfil do utilizador. Podem
ser diferentes. Numa consola **elevada**:

```powershell
Get-Content "C:\Windows\System32\config\systemprofile\.cloudflared\config.yml"
```

*(Sem elevação o acesso é negado, e um `Test-Path` sem `try` devolve «não
existe» a um ficheiro que existe. Já enganou nesta mesma revisão.)*

Copie **dois ficheiros nomeados**, e não a pasta. **Na máquina dele:**

```bash
scp "<a-config-que-o-servico-usa>"  <utilizador>@<a-maquina>:~/chegada/config.yml
scp "C:/Users/amadeira/.cloudflared/458b213d-"*.json \
    <utilizador>@<a-maquina>:~/chegada/
```

E **na VPS** — são outra máquina, e a versão anterior misturava os dois no mesmo
bloco, sem dizer onde é que cada linha corre:

```bash
sudo mv ~/chegada/config.yml ~/chegada/458b213d-*.json /opt/nossa-casa/.cloudflared/
sudo chown -R casa:casa /opt/nossa-casa/.cloudflared
sudo chmod 700 /opt/nossa-casa/.cloudflared
```

⚠ **O `cert.pem` que está ao lado NÃO vai.** É a credencial da **conta** da
Cloudflare: com ela criam-se e apagam-se túneis e mexe-se no DNS de
`anossacasa.app`. O túnel a correr não precisa dela — só o `.json` do túnel. O
atalho natural, `scp -r ~/.cloudflared`, levava-a junto; é por isso que os
ficheiros vão nomeados.

⚠ **E há uma linha do `config.yml` que tem de mudar**, sem a qual o túnel não
arranca:

```yaml
credentials-file: /opt/nossa-casa/.cloudflared/<o-nome-do-json-que-copiou>
```

*(O nome completo é o do único `.json` que está em `/opt/nossa-casa/.cloudflared/`
— confirme-o com `ls` na VPS. **Não vai escrito aqui de propósito:** este
repositório é público, e o identificador do túnel não é uma credencial mas também
não precisa de estar indexado.)*

O valor actual é `C:\Users\amadeira\.cloudflared\458b213d-...json` — um caminho
de **Windows**. No Linux o `cloudflared` lê aquilo como um nome de ficheiro com
barras invertidas, não o encontra, e sai no arranque com `tunnel credentials
file not found`. Com a casa antiga já desarmada, nesse momento não há casa
nenhuma a responder.

*(A versão anterior deste plano avisava «o config.yml tem de ser revisto» e dava
como razão uma regra de encaminhamento para uma porta vazia — a da Alexa, que
saiu a 29/09. Apontava para o problema errado. As regras de ingresso em si
copiam-se tal e qual: estão certas e a ordem delas está certa.)*

### 7. Arrancar — a casa primeiro, o túnel só depois

⚠ **A ordem aqui não é estética.** Qualquer resposta entre 400 e 499 faz o
`src/sessao.js` chamar `auth.sair()`, e a app renova a sessão a cada arranque.
Se o túnel subir antes de a casa estar conferida, uma medição falhada custa as
sessões de **toda a família** — e o «voltar atrás» não as devolve: quem volta a
entrar pela Google é só o dono da casa, e as crianças ficam à espera dele.

```bash
sudo -u casa test -w /opt/nossa-casa/pb_data/data.db && echo "escreve"
sudo systemctl enable --now nossa-casa
sudo systemctl status nossa-casa      # «active (running)», e NÃO «auto-restart»
```

**Confira aqui, em `127.0.0.1`, antes de deixar entrar alguém:**

```bash
curl -s http://127.0.0.1:8095/api/health
curl -s -o /dev/null -w "%{http_code}\n" -X POST http://127.0.0.1:8095/api/casa/pin
```

⚠ **O segundo comando tem de dar `401`.** É a única medição que distingue uma
casa com o seu código de uma casa sem ele: a rota existe e recusa quem não se
identificou. Um **`404` aqui é a assinatura de hooks em falta** — e todas as
outras medições continuariam verdes.

E só então:

```bash
sudo systemctl enable --now cloudflared
curl -s http://127.0.0.1:20241/ready          # readyConnections > 0
sudo bash /opt/nossa-casa/verificar-a-casa.sh
```

⚠ **Confirme no painel da Cloudflare que o túnel tem ligações de UM anfitrião
só.** É a prova de que a casa antiga não voltou.

E de fora, **de uma rede que não a da empresa** — o filtro FortiGuard bloqueia
o domínio na máquina dele:

```bash
curl -s https://casa.anossacasa.app/api/health                          # 200
curl -s -o /dev/null -w "%{http_code}" https://casa.anossacasa.app/_/   # 404
```

### 8. A prova a sério: as baterias contra a casa nova

⚠ **O túnel tapa o `_superusers` de propósito**, e é por isso que as baterias
não conseguem entrar pelo endereço público — todos os scripts fazem
`authWithPassword` em `_superusers`, e a regra do `config.yml` devolve-lhes 404.
**Essas três regras não se apagam para desbloquear um script.**

A manutenção faz-se por um túnel de SSH, que é também por onde se abre o painel:

```bash
ssh -N -o ExitOnForwardFailure=yes -L 8096:127.0.0.1:8095 <utilizador>@<a-maquina>
```

⚠ **A porta local é a 8096, e não a 8095. Isto não é um detalhe.** Na máquina
dele o `127.0.0.1:8095` é a casa ANTIGA. Se o túnel usasse a mesma porta e não
conseguisse prendê-la — porque o serviço antigo ainda lá está, ou voltou num
reinício —, o `ssh` escreve um aviso e **continua ligado na mesma**, e as 590
provas correriam contra a casa antiga, verdes, a dizer que a mudança correu bem.
Com a 8096 não há como confundir as duas. O `ExitOnForwardFailure=yes` é o
segundo cinto: faz o `ssh` morrer em vez de avisar.

Com ele aberto, noutra consola, na máquina dele:

```bash
PB_URL=http://127.0.0.1:8096 npm run db:provar     # 35 ficheiros, 590 provas
PB_URL=http://127.0.0.1:8096 npm run aceitacao     # 10 histórias, 70 passos
```

E o painel em `http://127.0.0.1:8096/_/`.

Isto prova muito mais do que contagens: prova as regras, os hooks, as rotas e o
comportamento inteiro contra a base que acabou de chegar.

⚠ **Confirme que está a falar com a casa NOVA antes de acreditar no verde:**

```bash
curl -s http://127.0.0.1:8096/api/health      # tem de responder
curl -s -o /dev/null -w "%{http_code}\n" -X POST http://127.0.0.1:8096/api/casa/pin   # 401
```

### 9. Apontar a app

No `.env.local`:

```
EXPO_PUBLIC_PB_URL=https://casa.anossacasa.app
PB_URL=http://127.0.0.1:8096
```

⚠ **O `PB_URL` ao lado do outro, de propósito.** O `ambiente.mjs` prefere-o, e
assim o endereço da app nunca mais arrasta os scripts atrás dele — eles
continuam a falar com o túnel de SSH do §8.

⚠ **E mudar o ficheiro não chega.** As variáveis `EXPO_PUBLIC_*` são
substituídas pelo Metro **no momento em que o pacote é construído**, não lidas
no arranque. É preciso parar o Expo e voltar a arrancar **com a cache limpa**:

```bash
npx expo start -c
```

Sem o `-c` a cache serve o valor antigo e a app continua a falar com a máquina
que já não existe.

⚠ **Cada telemóvel com pacote instalado precisa de um pacote novo.** Até lá fala
com a máquina antiga (ou com nada). No Expo Go basta voltar a ler o código; numa
instalação, é uma compilação nova. Uma linha por pessoa da casa, e confirme em
cada uma que o primeiro pedido vai a `https://casa.anossacasa.app/api/health`.

### 10. Fechar as credenciais que viajaram

A base leva consigo as credenciais da Google dos dois adultos — vivem na
configuração OAuth2 da coleção `membros` e nos `refresh_token` da
`credenciais_agenda`, e viajaram em claro para a máquina de outra pessoa. Isso é
conveniente (a agenda continua a funcionar) e é também uma janela aberta.

- [ ] Cada adulto revoga o acesso da aplicação em `myaccount.google.com` →
      *acessos de terceiros*, e volta a autorizar já contra a máquina nova. São
      dois toques, e invalida os tokens que viajaram.
- [ ] Gerar um **segredo de cliente novo** na consola da Google, correr
      `npm run db:google` contra a máquina nova (pelo túnel do §8), e só então
      apagar o antigo.
- [ ] Limpar o `.env.local` e o `pb_data` da máquina antiga quando ela deixar de
      ser a cópia de segurança (§12). O plano trata a máquina antiga como cópia
      e esquece que ela é também um armazém de credenciais.

### 11. Quem olha por ela

O plano antigo acabava na medição do §7. Uma casa numa máquina que ninguém vê
descobre-se em baixo pela família.

- **Uma verificação diária na VPS.** O `scripts/verificar-a-casa.sh` já faz
  tudo: serviços, saúde local, hooks vivos, ligações do túnel, o `data.db` com
  dono e tamanho certos, **o sshd, a `ufw`, o `fail2ban` e o Webmin preso ao
  `127.0.0.1`**, espaço em disco, swap, fuso e os erros do diário das últimas
  24 h. Pô-lo num `systemd timer` diário, ou num `cron`, **como root** — três
  das medições precisam disso, e sem root ele diz «NÃO MEDIDO» em vez de dizer
  que está bem.

  ⚠ Ele sai com **0** quando está tudo bem, **1** quando há falhas e **2**
  quando não houve falhas mas ficou coisa por medir. Um `cron` que só olhe para
  «falhou ou não» lê o 2 como falha, que é o lado certo para errar.
- **Uma cópia fora da VPS.** Ligar as cópias do próprio PocketBase (Painel →
  *Settings* → *Backups*, com calendário) e **puxá-las** para a máquina dele —
  `rsync` agendado. Os backups da Amen protegem do disco que avaria; não
  protegem de um apagamento, de uma migração errada, nem do dia em que a conta
  do fornecedor tiver um problema.
- **E restaurar uma, umas semanas depois**, num PocketBase descartável noutra
  porta, como o `npm run simular:casa` já faz. *Uma cópia que nunca foi
  restaurada é uma hipótese, não uma cópia de segurança.*
- **A retenção dos registos** fica nos 7 dias também do lado novo, senão o
  `auxiliary.db` volta a crescer — agora num disco de 25 GB.

### 12. O que fica para trás

- Os serviços do Windows (`NossaCasaPocketBase` e `Cloudflared`) ficam
  **desarmados** desde o §3. Remover com o NSSM depois de a casa nova estar
  provada, e **não antes**.
- O `verificar-a-casa.ps1` passa a mentir nos dois sentidos: procura dois
  serviços que já não existem e lê o registo do Windows para confirmar um
  caminho que já não é o da casa. Reduzi-lo ao que ainda é verdade daquela
  máquina — se o endereço público responde — ou marcá-lo como histórico. *Um
  verificador que grita numa casa sã desaparece de uso em duas semanas.*
- O `pb_data` da máquina antiga **não se apaga** enquanto a nova não tiver uma
  semana de vida e uma cópia restaurada com sucesso (§11). Depois disso, apaga-se
  — e com ele as credenciais do §10.

## Como voltar atrás

Pela ordem inversa, e completa:

```bash
# na VPS: desligar E desarmar, senão volta no reinício
sudo systemctl disable --now cloudflared
sudo systemctl disable --now nossa-casa
```

Confirmar no painel da Cloudflare que o túnel não tem ligações. Depois, no
Windows, **o servidor antes do túnel**:

```powershell
Set-Service NossaCasaPocketBase -StartupType Auto
Set-Service Cloudflared -StartupType Auto
Start-Service NossaCasaPocketBase
Start-Service Cloudflared
```

E repor o `EXPO_PUBLIC_PB_URL` no `.env.local` com `npx expo start -c` — e um
pacote novo em cada telemóvel, pelas mesmas razões do §9.

⚠ O que **não** volta atrás sozinho: o que tiver sido escrito na casa nova
depois da mudança. Voltar atrás é voltar ao estado do momento da cópia.

⚠ E as sessões perdidas não voltam com o servidor. Se algum telemóvel tiver
apanhado um 4xx durante a mudança, essa pessoa tem de entrar outra vez — e as
crianças só entram depois de o dono da casa entrar.

## Porque é que os URIs da Google mudam, se a tabela do topo diz que não

Mudam os do **servidor**, não os da **app**.

A app entra pela Google por redireccionamento para `http://localhost:8082/`, que
é o computador de quem está a entrar — não muda com a máquina do servidor.

Mas o `agenda-google-comum.js` constrói o endereço de retorno a partir do
**pedido** (`X-Forwarded-Host` e `X-Forwarded-Proto`, que o `cloudflared`
preenche). Hoje esse endereço é o `127.0.0.1:8095`; na VPS passa a ser
`https://casa.anossacasa.app/api/agenda/retorno`. É por isso que o «Antes de
começar» manda acrescentá-lo na consola — e **acrescentar**, não substituir,
porque o regresso precisa dos antigos.

⚠ **E por isso é que o `CASA_URL_PUBLICA` saiu.** A versão anterior punha-o no
`.env.local` e na unidade do `systemd`, e **ninguém o lia** — uma procura em
todo o repositório devolvia essas duas linhas e mais nada. A tentação era ligá-lo
a este cálculo, para o endereço público passar a ser declarado em vez de
inferido. Não se fez, e a razão está escrita no comentário do próprio
`agenda-google-comum.js`: a primeira versão preferia um valor declarado
(`appURL`), esse valor apodreceu — dizia `localhost:8090` com o servidor em
`127.0.0.1:8095` —, e a Google respondia `redirect_uri_mismatch`, que soa a
credencial mal configurada e manda quem o lê para o sítio errado. O endereço
certo é aquele por onde o navegador **chegou**. Declará-lo outra vez era repetir
um defeito já pago.
