#!/usr/bin/env bash
#
# Prepara uma VPS Linux para receber a casa. NÃO copia dados e NÃO arranca nada:
# deixa a máquina pronta e pára. A cópia e o arranque são passos do
# `docs/mudar-de-maquina.md`, feitos com a casa antiga já desarmada.
#
#   ssh root@<a-maquina>
#   bash instalar-no-servidor.sh
#
# ⚠ Porque é que não arranca no fim: o mesmo túnel a correr em dois sítios NÃO
# dá erro — dá RÉPLICAS. A Cloudflare reparte os pedidos pelas duas, e metade da
# família fala com uma base de dados e metade com a outra. Um script que
# arrancasse tudo partia a casa em duas, em silêncio, a meio de uma instalação.
#
# ── O que este ficheiro já foi ───────────────────────────────────────────────
#
# A primeira versão (28/09/2026) preparava a máquina e mais nada. Uma revisão
# adversarial a 01/10/2026 — cinco leitores, 67 achados, 62 de pé — mostrou que
# o par plano+guião não chegava ao fim: o `scp` do plano era para um utilizador
# sem shell, os ficheiros ficavam do `root` com o serviço a correr como `casa`,
# os HOOKS não viajavam em comando nenhum (e o PocketBase arranca calado sem
# eles), não existia unidade de `systemd` para o `cloudflared`, e o SSH — a
# única porta aberta da máquina — não tinha uma linha escrita.
#
# O que se aprendeu, e vale mais do que a lista: **um guião que prepara e um
# documento que manda copiar têm de ser lidos JUNTOS**, senão cada um assume
# que o outro faz a parte que falta.
set -euo pipefail

VERSAO_PB="0.40.1"
UTILIZADOR="casa"
RAIZ="/opt/nossa-casa"
PORTA="8095"
METRICA="127.0.0.1:20241"
FUSO="Europe/Lisbon"

diz() { printf '\n\033[1m%s\033[0m\n' "$*"; }
aviso() { printf '\033[33m   ⚠ %s\033[0m\n' "$*"; }
erro() { printf '\n\033[31mFALHOU: %s\033[0m\n' "$*" >&2; exit 1; }

[ "$(id -u)" -eq 0 ] || erro "corre isto como root"

command -v apt-get >/dev/null 2>&1 || erro \
  "isto só corre em Debian ou Ubuntu — não há apt-get nesta máquina"
command -v systemctl >/dev/null 2>&1 || erro \
  "não há systemd nesta máquina; a unidade abaixo não serviria de nada"

# ── 0. O SSH, que é a única porta aberta ─────────────────────────────────────
#
# ⚠ A tabela do plano diz «portas abertas na VPS: nenhuma». Isso é verdade para
# a APP — o PocketBase escuta em 127.0.0.1 e a internet chega pelo túnel. Mas
# para entrar na máquina há o SSH, e é por aí que uma VPS é atacada desde o
# primeiro minuto de vida. Dizer «nenhuma» e depois abrir a secção seguinte com
# `ssh root@...` era uma contradição dentro do mesmo documento.
#
# ⚠ E a ordem aqui tem uma razão de vida ou de morte: NÃO se desliga a entrada
# por palavra-passe antes de haver uma chave que funcione. Quem o fizer fica de
# fora da própria máquina, e a única saída é a consola do painel do fornecedor.
diz "0. O SSH"

chaves="/root/.ssh/authorized_keys"
if [ -s "$chaves" ]; then
  echo "   $(grep -c . "$chaves") chave(s) em $chaves"

  cfg=/etc/ssh/sshd_config.d/nossa-casa.conf
  mkdir -p /etc/ssh/sshd_config.d
  cat > "$cfg" <<'SSHD'
# A casa. Entra-se por chave; a palavra-passe deixa de servir.
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin prohibit-password
SSHD
  # ⚠ Validar ANTES de recarregar. Um sshd_config com um erro de sintaxe não
  # arranca, e a sessão aberta é a última que existe.
  if sshd -t 2>/dev/null; then
    systemctl reload ssh 2>/dev/null || systemctl reload sshd 2>/dev/null || true
    echo "   entrada por palavra-passe desligada"
    aviso "ABRA UMA SEGUNDA JANELA e confirme que entra, ANTES de fechar esta."
  else
    rm -f "$cfg"
    aviso "o sshd recusou a configuração; fica como estava"
  fi
else
  aviso "não há chave em $chaves — a entrada por palavra-passe FICA LIGADA"
  aviso "ponha a sua chave pública lá (ssh-copy-id) e volte a correr isto"
fi

porta_ssh="$(sshd -T 2>/dev/null | awk '/^port /{print $2; exit}')"
porta_ssh="${porta_ssh:-22}"
echo "   o sshd escuta na porta $porta_ssh"

diz "0b. A muralha e as actualizações"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq ufw fail2ban unattended-upgrades rsync curl unzip ca-certificates >/dev/null
# ⚠ O `allow` ANTES do `enable`, e com a porta que o sshd diz usar — não com o
# 22 presumido. Ao contrário, a muralha sobe e corta a sessão que a está a pôr.
ufw allow "${porta_ssh}/tcp" >/dev/null
ufw default deny incoming >/dev/null
ufw default allow outgoing >/dev/null
ufw --force enable >/dev/null
echo "   ufw: entra só a $porta_ssh; sai tudo (o túnel é uma ligação de SAÍDA)"
systemctl enable --now fail2ban >/dev/null 2>&1 || true
dpkg-reconfigure -f noninteractive unattended-upgrades >/dev/null 2>&1 || true
echo "   fail2ban e actualizações de segurança automáticas"

# ── 0c. O fuso ───────────────────────────────────────────────────────────────
#
# Uma VPS nasce em UTC. A casa marca consultas, tarefas e a validade da lista
# partilhada em hora local — o `partilha-lista.pb.js` imprime a hora a que o
# endereço expira, e em UTC diria menos uma hora em todo o Inverno e menos duas
# no Verão. Quem estiver no supermercado vê a hora errada.
diz "0c. O fuso horário"
timedatectl set-timezone "$FUSO" 2>/dev/null || aviso "não consegui pôr o fuso"
echo "   $(timedatectl show -p Timezone --value 2>/dev/null || echo '?')"

# ── 0d. A memória ────────────────────────────────────────────────────────────
#
# 1 GB sem swap chega para o PocketBase (que é um binário Go com um SQLite e uma
# casa de 4 pessoas) e NÃO chega para um `apt upgrade` num dia mau. Um ficheiro
# de swap de 1 GB custa 1 GB dos 25 e evita o dia em que o sistema mata o
# processo com mais memória — que é, precisamente, a casa.
diz "0d. A swap"
if [ "$(swapon --show --noheadings 2>/dev/null | wc -l)" -gt 0 ]; then
  echo "   já há swap: $(swapon --show=NAME,SIZE --noheadings | tr '\n' ' ')"
else
  fallocate -l 1G /swapfile 2>/dev/null || dd if=/dev/zero of=/swapfile bs=1M count=1024 status=none
  chmod 600 /swapfile
  mkswap /swapfile >/dev/null
  swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
  echo "   1 GB em /swapfile, e no fstab para sobreviver ao reinício"
fi

# ── 1. Quem corre a casa ─────────────────────────────────────────────────────
#
# ⚠ Um utilizador de sistema, sem shell e sem palavra-passe. O PocketBase não
# precisa de privilégios nenhuns: escuta em 127.0.0.1 numa porta alta e escreve
# numa pasta sua. Correr isto como root seria dar à casa toda a máquina por um
# defeito que ainda não conhecemos.
#
# ⚠ E é POR ISSO que a cópia do `pb_data` não pode ser feita para `casa@`: um
# utilizador com `nologin` não recebe um `scp`. A primeira versão do plano
# mandava `scp ... casa@<maquina>` e o comando nunca teria corrido. A resposta
# certa não é dar-lhe uma shell — é copiar como `root` para a zona de chegada
# abaixo e entregar a pasta a seguir, com um `chown`.
diz "1. O utilizador"
if id "$UTILIZADOR" >/dev/null 2>&1; then
  echo "   já existe"
else
  adduser --system --group --home "$RAIZ" --shell /usr/sbin/nologin "$UTILIZADOR"
  echo "   criado, sem shell e sem palavra-passe — de propósito"
fi

diz "2. As pastas"
install -d -o "$UTILIZADOR" -g "$UTILIZADOR" -m 750 "$RAIZ"
install -d -o "$UTILIZADOR" -g "$UTILIZADOR" -m 750 "$RAIZ/pb_data"
install -d -o "$UTILIZADOR" -g "$UTILIZADOR" -m 750 "$RAIZ/db"
install -d -o "$UTILIZADOR" -g "$UTILIZADOR" -m 750 "$RAIZ/db/pocketbase"
# ⚠ As duas que faltavam. A unidade aponta-lhes com `--hooksDir` e
# `--migrationsDir`, e um `--hooksDir` que não existe faz o PocketBase arrancar
# a ler ZERO ficheiros, SEM ERRO NENHUM. Todas as medições do plano passavam —
# `/api/health` a 200, o túnel a entregar — e desapareciam nove rotas: os dois
# caminhos do PIN, o avatar, o «Começar de Zero», as quatro da agenda da Google
# e o `/lista/{sinal}`. Pior: os `onRecordCreateRequest` deixavam de escrever o
# `sinal` e o `expira_em` de uma partilha, e o `pin_definido` de um membro.
# Isto já aconteceu nesta casa, com outra árvore de hooks (TAREFAS.md:396).
install -d -o "$UTILIZADOR" -g "$UTILIZADOR" -m 750 "$RAIZ/db/pocketbase/pb_hooks"
install -d -o "$UTILIZADOR" -g "$UTILIZADOR" -m 750 "$RAIZ/db/pocketbase/pb_migrations"
install -d -o "$UTILIZADOR" -g "$UTILIZADOR" -m 700 "$RAIZ/.cloudflared"
# A zona de chegada: é para aqui que o `root` copia, antes de entregar.
install -d -o root -g root -m 700 /root/chegada
echo "   $RAIZ (750), com pb_hooks e pb_migrations, e /root/chegada para a cópia"

# ── 3. O binário ─────────────────────────────────────────────────────────────
#
# ⚠ A versão é FIXA, e não «a última». A casa tem 35 ficheiros de provas
# escritos contra o comportamento do 0.40.1, e os hooks usam APIs do JSVM dessa
# versão — o `getProviderConfig`, o `initProvider`, o `$os.getenv`. Subir de
# versão é uma decisão com provas a correr, não um efeito secundário de instalar.
diz "3. O PocketBase $VERSAO_PB"
if [ -x "$RAIZ/pocketbase" ] && "$RAIZ/pocketbase" --version 2>/dev/null | grep -q "$VERSAO_PB"; then
  echo "   já lá está, na versão certa"
else
  arq="$(uname -m)"
  case "$arq" in
    x86_64)  alvo="linux_amd64" ;;
    aarch64|arm64) alvo="linux_arm64" ;;
    *) erro "arquitectura não prevista: $arq" ;;
  esac
  url="https://github.com/pocketbase/pocketbase/releases/download/v${VERSAO_PB}/pocketbase_${VERSAO_PB}_${alvo}.zip"
  echo "   $url"
  tmp="$(mktemp -d)"
  curl -fsSL "$url" -o "$tmp/pb.zip" || erro "não consegui descarregar"
  unzip -q -o "$tmp/pb.zip" -d "$tmp"
  install -o "$UTILIZADOR" -g "$UTILIZADOR" -m 755 "$tmp/pocketbase" "$RAIZ/pocketbase"
  rm -rf "$tmp"
  "$RAIZ/pocketbase" --version
fi

# ── 4. O serviço da casa ─────────────────────────────────────────────────────
#
# ⚠ Escuta em 127.0.0.1, e não em 0.0.0.0. A porta para a internet é o túnel da
# Cloudflare, que já traz as regras que tapam o painel `/_/` e os
# superutilizadores.
#
# ⚠ `--automigrate=0` é uma DECISÃO, e não uma poupança. Neste projecto as
# migrações e os hooks são CÓDIGO, versionado no git e levado para cá pelo passo
# da cópia; um servidor que as escrevesse sozinho passaria a ter uma verdade que
# o repositório não tem. E fecha a incoerência que a contenção abaixo criava:
# com `ProtectSystem=strict` e `ReadWritePaths` só no `pb_data`, uma escrita
# automática numa migração falhava em silêncio no `journalctl`, e o remédio
# natural seria afrouxar a contenção — pela razão errada.
diz "4. O serviço do systemd: nossa-casa"
cat > /etc/systemd/system/nossa-casa.service <<UNIDADE
[Unit]
Description=Nossa Casa - PocketBase
Documentation=file://$RAIZ/docs/mudar-de-maquina.md
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=$UTILIZADOR
Group=$UTILIZADOR
WorkingDirectory=$RAIZ
ExecStart=$RAIZ/pocketbase serve \\
  --http=127.0.0.1:$PORTA \\
  --dir=$RAIZ/pb_data \\
  --migrationsDir=$RAIZ/db/pocketbase/pb_migrations \\
  --hooksDir=$RAIZ/db/pocketbase/pb_hooks \\
  --automigrate=0
Restart=always
RestartSec=5

# A casa só precisa de escrever na pasta dela.
NoNewPrivileges=true
PrivateTmp=true
PrivateDevices=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=$RAIZ/pb_data
ProtectKernelTunables=true
ProtectControlGroups=true
RestrictSUIDSGID=true
AmbientCapabilities=

[Install]
WantedBy=multi-user.target
UNIDADE
echo "   /etc/systemd/system/nossa-casa.service"

# ── 5. O cloudflared, e a unidade que faltava ────────────────────────────────
#
# ⚠ O `.deb` instala o BINÁRIO. Não deixa nenhum serviço configurado: o
# `cloudflared service install` é que o faria, e esse quer as credenciais, que
# ainda não chegaram. O plano mandava `systemctl enable --now cloudflared`
# contra uma unidade que não existia em lado nenhum — e no Windows a mesma
# classe de defeito já custou dez reinícios em ciclo, com o serviço a ler a
# configuração de outro perfil.
#
# Por isso a unidade escreve-se aqui, com o caminho EXPLÍCITO da configuração.
diz "5. O cloudflared"
if command -v cloudflared >/dev/null 2>&1; then
  echo "   binário já instalado: $(cloudflared --version 2>&1 | head -1)"
else
  arq="$(uname -m)"
  case "$arq" in
    x86_64) a=amd64 ;;
    aarch64|arm64) a=arm64 ;;
    *) erro "arquitectura não prevista para o cloudflared: $arq" ;;
  esac
  curl -fsSL "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-${a}.deb" -o /tmp/cf.deb \
    || erro "não consegui descarregar o cloudflared"
  dpkg -i /tmp/cf.deb >/dev/null && rm -f /tmp/cf.deb
  echo "   binário instalado: $(cloudflared --version 2>&1 | head -1)"
fi

# A unidade que o `.deb` não traz. `--no-autoupdate` pela mesma razão que o
# PocketBase está fixo em 0.40.1: uma versão nova a entrar sem ninguém pedir é
# uma mudança por efeito secundário. `--metrics` fixo para o verificador poder
# medir sempre no mesmo sítio — por omissão o cloudflared escolhe uma porta ao
# acaso, e um verificador que bate numa porta errada grita numa casa sã.
diz "5b. A unidade do túnel"
cat > /etc/systemd/system/cloudflared.service <<UNIDADE
[Unit]
Description=Nossa Casa - tunel da Cloudflare
After=network-online.target nossa-casa.service
Wants=network-online.target nossa-casa.service

[Service]
Type=simple
User=$UTILIZADOR
Group=$UTILIZADOR
WorkingDirectory=$RAIZ
ExecStart=/usr/bin/cloudflared --no-autoupdate \\
  --config $RAIZ/.cloudflared/config.yml \\
  --metrics $METRICA \\
  tunnel run
Restart=always
RestartSec=5

# O túnel não escreve em lado nenhum.
NoNewPrivileges=true
PrivateTmp=true
PrivateDevices=true
ProtectSystem=strict
ProtectHome=true
ProtectKernelTunables=true
ProtectControlGroups=true
RestrictSUIDSGID=true
AmbientCapabilities=

[Install]
WantedBy=multi-user.target
UNIDADE
systemctl daemon-reload
echo "   /etc/systemd/system/cloudflared.service"

# ⚠ Provar que as unidades existem e que o systemd as lê — sem as arrancar.
# Uma unidade com um erro de sintaxe só se descobre no `start`, e o `start`
# certo é daqui a três passos, com a casa antiga já desarmada. É tarde.
diz "6. As unidades lêem-se?"
for u in nossa-casa cloudflared; do
  systemctl cat "$u" >/dev/null 2>&1 || erro "o systemd não lê a unidade $u"
  echo "   $u: lida"
done
if systemd-analyze verify /etc/systemd/system/nossa-casa.service \
     /etc/systemd/system/cloudflared.service 2>&1 | grep -q .; then
  aviso "o systemd-analyze tem reparos — leia-os acima antes de avançar"
else
  echo "   systemd-analyze: sem reparos"
fi

cat <<FIM

────────────────────────────────────────────────────────────────────────────
A máquina está pronta, e NADA da casa está a correr. É de propósito.

  utilizador  $UTILIZADOR (sem shell — não recebe scp, e é assim que fica)
  raiz        $RAIZ
  chegada     /root/chegada   ← é para aqui que a cópia entra
  serviços    nossa-casa.service, cloudflared.service (escritos, parados)
  ssh         porta $porta_ssh, só por chave, com ufw e fail2ban
  fuso        $(timedatectl show -p Timezone --value 2>/dev/null || echo '?')

Falta, e está no \`docs/mudar-de-maquina.md\`, por esta ordem:

  §3  gravar o resumo da casa antiga (contagens e sha256) — é o que prova,
      do outro lado, que chegou ESTA casa e não uma casa qualquer
  §4  DESARMAR a casa antiga: Set-Service ... -StartupType Disabled nos dois,
      e só depois Stop-Service. Parar não chega: no reinício seguinte ela
      volta, e duas pontas do mesmo túnel são RÉPLICAS, não um conflito
  §5  copiar para /root/chegada e entregar:
        mv /root/chegada/pb_data $RAIZ/
        mv /root/chegada/pb_hooks /root/chegada/pb_migrations $RAIZ/db/pocketbase/
        chown -R $UTILIZADOR:$UTILIZADOR $RAIZ && chmod 700 $RAIZ/.cloudflared
  §6  as credenciais do túnel para $RAIZ/.cloudflared/, e no config.yml
      trocar o \`credentials-file\` — o valor que lá está é um caminho de
      WINDOWS e o cloudflared não arranca com ele
  §7  systemctl enable --now nossa-casa       ← a casa PRIMEIRO
      conferir aqui, em 127.0.0.1, contra o resumo do §3
      systemctl enable --now cloudflared      ← e só então a internet

⚠ A casa antes do túnel, e não ao contrário: enquanto a casa nova não estiver
  conferida, nenhum telemóvel deve conseguir falar com ela. Qualquer resposta
  entre 400 e 499 faz a app chamar \`auth.sair()\` — uma medição falhada com o
  túnel já aberto custa as sessões de toda a família, e o regresso não as
  devolve.
────────────────────────────────────────────────────────────────────────────
FIM
