#!/usr/bin/env bash
#
# Prepara uma VPS Ubuntu para receber a casa. NÃO copia dados e NÃO arranca nada:
# deixa a máquina pronta e pára. A cópia e o arranque são passos do
# `docs/mudar-de-maquina.md`, feitos com a casa antiga já desarmada.
#
#   scp scripts/instalar-no-servidor.sh scripts/verificar-a-casa.sh root@<ip>:/root/
#   ssh root@<ip>
#   bash /root/instalar-no-servidor.sh
#
# E, DEPOIS de provar a chave (ver o passo 9), uma segunda vez:
#
#   bash /root/instalar-no-servidor.sh --fechar-o-ssh
#
# ⚠ Porque é que não arranca a casa no fim: o mesmo túnel a correr em dois
# sítios NÃO dá erro — dá RÉPLICAS. A Cloudflare reparte os pedidos pelas duas,
# e metade da família fala com uma base de dados e metade com a outra. Um script
# que arrancasse tudo partia a casa em duas, em silêncio.
#
# ── O que este ficheiro já foi, e porque é que mudou duas vezes ──────────────
#
# 28/09/2026: preparava a máquina e mais nada.
#
# 01/10/2026, de manhã: uma revisão adversarial do par plano+guião (67 achados,
# 62 de pé) mostrou que a mudança não chegava ao fim — o `scp` do plano era para
# um utilizador sem shell, os hooks não viajavam, não havia unidade de systemd
# para o túnel. Acrescentou-se o SSH, a ufw, o fail2ban, as duas unidades.
#
# 01/10/2026, à tarde: uma SEGUNDA auditoria, já com a máquina conhecida
# (Ubuntu 22.04 numa VPS), apanhou 46 defeitos no que tinha acabado de se
# escrever — **30 deles silenciosos e 9 capazes de trancar o dono fora da
# máquina**. O pior, e a razão desta reescrita:
#
#   o guião desligava a entrada por palavra-passe porque o `authorized_keys`
#   não estava VAZIO. Não porque uma chave funcionasse. `grep -c .` conta
#   linhas não vazias, não chaves — e passavam por boas um comentário, uma
#   linha em branco, uma chave com marca de ordem de bytes colada do Windows,
#   e o prefixo `command="echo 'Please login as the user...'"` que o cloud-init
#   escreve no `authorized_keys` do root. Em todos, a palavra-passe era
#   desligada a seguir e o acesso acabava ali.
#
# A lição, que vale mais do que a lista: **um passo sem volta não se dá com
# base numa suposição, e anunciar que se fez não é medir que se fez.** Por isso
# o fecho do SSH passou a ser um pedido explícito (`--fechar-o-ssh`), com uma
# prova a correr da máquina dele antes, e uma MEDIÇÃO (`sshd -T`) depois.
set -euo pipefail

VERSAO_PB="0.40.1"
UTILIZADOR="casa"
RAIZ="/opt/nossa-casa"
PORTA="8095"
METRICA="127.0.0.1:20241"
FUSO="Europe/Lisbon"
PORTA_WEBMIN="10000"

FECHAR_O_SSH=0
[ "${1:-}" = "--fechar-o-ssh" ] && FECHAR_O_SSH=1

# ⚠ QUEM entra nesta máquina — e não «o root», que era o que a primeira versão
# presumia. Esta VPS tem `PermitRootLogin no`: o root não entra de todo, e todo
# o plano passa por uma conta com `sudo`. O `SUDO_USER` diz quem invocou isto.
# É a chave DESSA conta que tem de ser validada antes de fechar a palavra-passe,
# e é na casa DELA que a cópia aterra.
QUEM="${SUDO_USER:-root}"
CASA_DE_QUEM="$(getent passwd "$QUEM" 2>/dev/null | cut -d: -f6)"
CASA_DE_QUEM="${CASA_DE_QUEM:-/root}"
CHEGADA="$CASA_DE_QUEM/chegada"

diz()   { printf '\n\033[1m%s\033[0m\n' "$*"; }
ok()    { printf '   %s\n' "$*"; }
aviso() { printf '\033[33m   ⚠ %s\033[0m\n' "$*"; }
erro()  { printf '\n\033[31mFALHOU: %s\033[0m\n' "$*" >&2; exit 1; }

[ "$(id -u)" -eq 0 ] || erro "corre isto como root"
command -v apt-get   >/dev/null 2>&1 || erro "isto só corre em Debian ou Ubuntu"
command -v systemctl >/dev/null 2>&1 || erro "não há systemd nesta máquina"

# ── 1. Esperar pela máquina antes de lhe pedir seja o que for ────────────────
#
# ⚠ Uma VPS acabada de nascer tem o cloud-init a acabar e o
# `unattended-upgrades` do primeiro arranque a segurar o cadeado do dpkg. Um
# `apt-get install` nesse minuto falha com «Could not get lock», e com
# `set -e` isso mata o guião a meio — no meio de uma instalação, que é o pior
# sítio para parar.
diz "1. Esperar que a máquina acabe de nascer"
if command -v cloud-init >/dev/null 2>&1; then
  cloud-init status --wait >/dev/null 2>&1 || true
  ok "cloud-init: $(cloud-init status 2>/dev/null | head -1 || echo '?')"
fi
for _ in $(seq 1 60); do
  if fuser /var/lib/dpkg/lock-frontend >/dev/null 2>&1 \
     || fuser /var/lib/apt/lists/lock >/dev/null 2>&1; then
    sleep 5
  else
    break
  fi
done
ok "o cadeado do dpkg está livre"

diz "2. Os pacotes"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq || erro "o apt-get update falhou — veja a rede da máquina"
apt-get install -y -qq ufw fail2ban unattended-upgrades rsync curl unzip \
  ca-certificates sqlite3 >/dev/null || erro "o apt-get install falhou"
ok "ufw, fail2ban, unattended-upgrades, rsync, curl, unzip, sqlite3"

# ⚠ O `dpkg-reconfigure` sozinho NÃO liga nada: reescreve o que já lá está.
# Quem liga é este ficheiro, e sem ele as actualizações de segurança são uma
# intenção escrita no relatório do guião e mais nada.
cat > /etc/apt/apt.conf.d/20auto-upgrades <<'AUTO'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
AUTO
ok "actualizações de segurança automáticas: $(grep -c '"1"' /etc/apt/apt.conf.d/20auto-upgrades) linhas ligadas"

# ⚠ O nome da máquina tem de resolver, nem que seja para si própria. Medido na
# VPS do dono: o anfitrião chama-se `cloud.example.com` e não está no
# `/etc/hosts`, pelo que TODO o `sudo` imprime
# «unable to resolve host cloud.example.com» e espera por um tempo-limite de
# DNS antes de correr. Não parte nada, mas suja toda a saída deste guião e
# torna lento o que devia ser instantâneo.
diz "2b. O nome da máquina"
nome="$(hostname 2>/dev/null || true)"
if [ -n "$nome" ] && ! getent hosts "$nome" >/dev/null 2>&1; then
  printf '127.0.1.1\t%s %s\n' "$nome" "${nome%%.*}" >> /etc/hosts
  ok "'$nome' não resolvia — acrescentado ao /etc/hosts"
else
  ok "'$nome' resolve"
fi

diz "3. O fuso e a memória"
# Uma VPS nasce em UTC. A casa marca consultas e a validade da lista partilhada
# em hora local: o `partilha-lista.pb.js` imprime a hora a que o endereço
# expira, e em UTC diria menos uma hora no Inverno e menos duas no Verão.
timedatectl set-timezone "$FUSO" 2>/dev/null || aviso "não consegui pôr o fuso"
ok "fuso: $(timedatectl show -p Timezone --value 2>/dev/null || echo '?')"

# 1 GB sem swap chega para o PocketBase e não chega para um `apt upgrade` num
# dia mau. O processo que o sistema mata é o que tem mais memória — a casa.
if [ "$(swapon --show --noheadings 2>/dev/null | wc -l)" -gt 0 ]; then
  ok "swap: $(swapon --show=NAME,SIZE --noheadings | tr '\n' ' ')"
else
  fallocate -l 1G /swapfile 2>/dev/null || dd if=/dev/zero of=/swapfile bs=1M count=1024 status=none
  chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
  ok "1 GB em /swapfile, e no fstab para sobreviver ao reinício"
fi

# ⚠ E quanto resta DEPOIS do que já lá está. Esta máquina pode não ser só da
# casa: medido a 01/10/2026, a VPS do dono tinha MariaDB, PostgreSQL, nginx,
# php-fpm e Webmin a correr em 856 MB, com a swap já a ser usada. O PocketBase
# é barato (dezenas de MB) mas a folga não é o que o plano presumia.
livre_mb="$(free -m | awk '/^Mem:/{print $7}')"
usado_swap="$(free -m | awk '/^Swap:/{print $3}')"
if [ "${livre_mb:-0}" -lt 200 ]; then
  aviso "só ${livre_mb} MB disponíveis — a casa cabe, mas a máquina está apertada"
  aviso "já em swap: ${usado_swap} MB. Veja o que mais corre aqui antes de carregar mais."
else
  ok "memória disponível: ${livre_mb} MB (swap em uso: ${usado_swap} MB)"
fi

# ── 4. Quem corre a casa ─────────────────────────────────────────────────────
#
# ⚠ Um utilizador de sistema, sem shell e sem palavra-passe. O PocketBase não
# precisa de privilégios nenhuns. E é POR ISSO que a cópia do `pb_data` não
# pode ser feita para `casa@`: um utilizador com `nologin` não recebe um `scp`.
# A resposta certa não é dar-lhe uma shell — é copiar como `root` para
# `$CHEGADA` (a casa de quem entra) e entregar a pasta a seguir, com um `chown`.
diz "4. O utilizador e as pastas"
if id "$UTILIZADOR" >/dev/null 2>&1; then
  ok "o utilizador $UTILIZADOR já existe"
else
  adduser --system --group --home "$RAIZ" --shell /usr/sbin/nologin "$UTILIZADOR"
  ok "$UTILIZADOR criado, sem shell e sem palavra-passe — de propósito"
fi

install -d -o "$UTILIZADOR" -g "$UTILIZADOR" -m 750 "$RAIZ"
install -d -o "$UTILIZADOR" -g "$UTILIZADOR" -m 750 "$RAIZ/pb_data"
install -d -o "$UTILIZADOR" -g "$UTILIZADOR" -m 750 "$RAIZ/db"
install -d -o "$UTILIZADOR" -g "$UTILIZADOR" -m 750 "$RAIZ/db/pocketbase"
# ⚠ As duas que faltavam na primeira versão. A unidade aponta-lhes com
# `--hooksDir` e `--migrationsDir`, e um `--hooksDir` que não existe faz o
# PocketBase arrancar a ler ZERO ficheiros, SEM ERRO NENHUM: desaparecem nove
# rotas (os dois caminhos do PIN, o avatar, o «Começar de Zero», as quatro da
# agenda e o `/lista/{sinal}`) e três escritas automáticas. Já aconteceu nesta
# casa com outra árvore de hooks — `TAREFAS.md:396`.
install -d -o "$UTILIZADOR" -g "$UTILIZADOR" -m 750 "$RAIZ/db/pocketbase/pb_hooks"
install -d -o "$UTILIZADOR" -g "$UTILIZADOR" -m 750 "$RAIZ/db/pocketbase/pb_migrations"
install -d -o "$UTILIZADOR" -g "$UTILIZADOR" -m 700 "$RAIZ/.cloudflared"
install -d -o "$QUEM" -g "$QUEM" -m 700 "$CHEGADA"
ok "$RAIZ (750), com pb_hooks e pb_migrations, e $CHEGADA para a cópia"

# O verificador vai para onde o plano diz que ele está. Nenhum passo o punha lá.
if [ -f "$(dirname "$0")/verificar-a-casa.sh" ]; then
  install -o root -g root -m 755 "$(dirname "$0")/verificar-a-casa.sh" "$RAIZ/verificar-a-casa.sh"
  ok "verificar-a-casa.sh instalado em $RAIZ"
else
  aviso "o verificar-a-casa.sh não veio ao lado deste ficheiro — copie-o à mão"
fi

# ── 5. O binário ─────────────────────────────────────────────────────────────
#
# ⚠ A versão é FIXA, e não «a última». A casa tem 35 ficheiros de provas
# escritos contra o comportamento do 0.40.1, e os hooks usam APIs do JSVM dessa
# versão. Subir de versão é uma decisão com provas a correr.
diz "5. O PocketBase $VERSAO_PB"
if [ -x "$RAIZ/pocketbase" ] && "$RAIZ/pocketbase" --version 2>/dev/null | grep -q "$VERSAO_PB"; then
  ok "já lá está, na versão certa"
else
  arq="$(uname -m)"
  case "$arq" in
    x86_64)        alvo="linux_amd64" ;;
    aarch64|arm64) alvo="linux_arm64" ;;
    *) erro "arquitectura não prevista: $arq" ;;
  esac
  url="https://github.com/pocketbase/pocketbase/releases/download/v${VERSAO_PB}/pocketbase_${VERSAO_PB}_${alvo}.zip"
  ok "$url"
  tmp="$(mktemp -d)"
  curl -fsSL "$url" -o "$tmp/pb.zip" || erro "não consegui descarregar o PocketBase"
  unzip -q -o "$tmp/pb.zip" -d "$tmp"
  install -o "$UTILIZADOR" -g "$UTILIZADOR" -m 755 "$tmp/pocketbase" "$RAIZ/pocketbase"
  rm -rf "$tmp"
  ok "$("$RAIZ/pocketbase" --version)"
fi

# ── 6. As unidades ───────────────────────────────────────────────────────────
#
# ⚠ `--automigrate=0` é uma DECISÃO. Neste projecto as migrações e os hooks são
# CÓDIGO, versionado no git; um servidor que as escrevesse sozinho passaria a
# ter uma verdade que o repositório não tem. E fecha a incoerência da contenção:
# com `ProtectSystem=strict` e `ReadWritePaths` só no `pb_data`, uma escrita
# automática falhava em silêncio e o remédio natural era afrouxar a contenção —
# pela razão errada.
diz "6. As unidades do systemd"
cat > /etc/systemd/system/nossa-casa.service <<UNIDADE
[Unit]
Description=Nossa Casa - PocketBase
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
ok "/etc/systemd/system/nossa-casa.service"

# ⚠ O `.deb` do cloudflared instala o BINÁRIO, não o serviço. A primeira versão
# do plano mandava `systemctl enable --now cloudflared` contra uma unidade que
# não existia em lado nenhum. `--no-autoupdate` pela mesma razão que o
# PocketBase está fixo; `--metrics` fixo para o verificador medir sempre no
# mesmo sítio (por omissão o cloudflared escolhe uma porta ao acaso, e um
# verificador que bate na porta errada grita numa casa sã).
if ! command -v cloudflared >/dev/null 2>&1; then
  arq="$(uname -m)"
  case "$arq" in
    x86_64)        a=amd64 ;;
    aarch64|arm64) a=arm64 ;;
    *) erro "arquitectura não prevista para o cloudflared: $arq" ;;
  esac
  curl -fsSL "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-${a}.deb" \
    -o /tmp/cf.deb || erro "não consegui descarregar o cloudflared"
  dpkg -i /tmp/cf.deb >/dev/null && rm -f /tmp/cf.deb
fi
ok "cloudflared: $(cloudflared --version 2>&1 | head -1)"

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
ok "/etc/systemd/system/cloudflared.service"

# ⚠ Provar que o systemd as lê, sem as arrancar. Uma unidade com um erro de
# sintaxe só se descobre no `start`, e o `start` certo é daqui a três passos,
# com a casa antiga já desarmada. É tarde.
for u in nossa-casa cloudflared; do
  systemctl cat "$u" >/dev/null 2>&1 || erro "o systemd não lê a unidade $u"
done
# ⚠ E os reparos IMPRIMEM-SE. A primeira versão fazia `| grep -q .` e mandava
# lê-los «acima» — o `grep -q` tinha-os deitado fora.
reparos="$(systemd-analyze verify /etc/systemd/system/nossa-casa.service \
             /etc/systemd/system/cloudflared.service 2>&1 || true)"
if [ -n "$reparos" ]; then
  aviso "o systemd-analyze tem reparos:"
  printf '%s\n' "$reparos" | sed 's/^/      /'
else
  ok "as duas unidades lêem-se, e o systemd-analyze não tem reparos"
fi

# ── 7. O Webmin ──────────────────────────────────────────────────────────────
#
# ⚠ Esta máquina tem Webmin, e a ufw do passo 8 fecha tudo menos o SSH — o que
# o trancaria para fora do painel que acabou de instalar, SEM AVISAR. Medido a
# 01/10/2026 de fora da máquina: a porta 10000 estava ABERTA para a internet, a
# servir `<title>Login to Webmin</title>`.
#
# O Webmin corre como ROOT. Um formulário de entrada de root na internet aberta,
# numa máquina que vai ter fichas clínicas de menores, é a maior superfície de
# ataque que esta casa alguma vez teve — maior do que o PocketBase, que escuta
# em 127.0.0.1 e tem o painel tapado pelo túnel.
#
# A decisão, que é a mesma que o plano já tomou para o painel `/_/`: o Webmin
# FICA, e sai da internet. Prende-se a 127.0.0.1 e abre-se pelo túnel de SSH.
# Não se perde nada a não ser abrir o SSH primeiro.
diz "7. O Webmin"
MINISERV=/etc/webmin/miniserv.conf
if [ -f "$MINISERV" ]; then
  antes="$(grep -E '^bind=' "$MINISERV" || echo '(sem bind: escuta em TODAS as interfaces)')"
  ok "encontrado. bind actual: $antes"
  if grep -qE '^bind=127\.0\.0\.1$' "$MINISERV"; then
    ok "já está preso a 127.0.0.1 — nada a fazer"
  else
    cp -a "$MINISERV" "$MINISERV.antes-da-casa"
    sed -i '/^bind=/d' "$MINISERV"
    echo 'bind=127.0.0.1' >> "$MINISERV"
    systemctl restart webmin 2>/dev/null || /etc/init.d/webmin restart >/dev/null 2>&1 || true

    # ⚠ ESPERAR, e não medir ao segundo seguinte. A versão anterior fazia
    # `sleep 2` e perguntava; o Webmin é um Perl que demora mais do que isso a
    # subir, e o guião gritou «não está a escutar em lado nenhum — reinicie-o à
    # mão» a um serviço que subiu dois segundos depois e ficou perfeito.
    # Medido a 01/10/2026, e o susto foi real: o dono julgou que lhe tinha
    # derrubado o painel.
    #
    # Um instrumento que mede cedo de mais mente tão bem como um que não mede.
    for _ in $(seq 1 20); do
      ss -ltn 2>/dev/null | grep -q ":${PORTA_WEBMIN}" && break
      sleep 1
    done

    if ss -ltn 2>/dev/null | grep -q "127.0.0.1:${PORTA_WEBMIN}"; then
      ok "preso a 127.0.0.1:${PORTA_WEBMIN} — medido com ss, não suposto"
    elif ss -ltn 2>/dev/null | grep -q ":${PORTA_WEBMIN}"; then
      aviso "AINDA escuta fora do 127.0.0.1: $(ss -ltn | grep ":${PORTA_WEBMIN}")"
      aviso "a cópia de antes está em $MINISERV.antes-da-casa"
    else
      # Vinte segundos e nada: aí sim, desfaz-se. Deixar o painel do dono em
      # baixo por causa de uma linha minha não é uma opção.
      aviso "o Webmin não subiu em 20 s — a repor a configuração anterior"
      cp -a "$MINISERV.antes-da-casa" "$MINISERV"
      systemctl restart webmin 2>/dev/null || true
      aviso "reposto. O Webmin fica como estava, e a $PORTA_WEBMIN volta a ficar exposta."
    fi
    ok "para o abrir:  ssh -N -L ${PORTA_WEBMIN}:127.0.0.1:${PORTA_WEBMIN} $QUEM@<esta-maquina>"
    ok "               e depois  https://127.0.0.1:${PORTA_WEBMIN}/"
  fi
else
  ok "não há Webmin nesta máquina"
fi

# ── 8. A muralha ─────────────────────────────────────────────────────────────
#
# ⚠ `allow` ANTES de `enable`, e com TODAS as portas que o sshd diz escutar —
# não só a primeira. A versão anterior fazia `awk '/^port /{print $2; exit}'`:
# num sshd com duas portas, abria uma e cortava a outra, possivelmente aquela
# por onde a sessão que está a correr isto entrou.
#
# ⚠ E o `set -e`: uma atribuição `x="$(cmd)"` com o `cmd` a falhar MATA o guião.
# O `|| true` é o que mantém o valor por omissão vivo em vez de ser código morto.
diz "8. A muralha"
#
# ⚠ ESTA MÁQUINA PODE NÃO SER SÓ DA CASA. Medido a 01/10/2026 na VPS do dono:
# além do SSH, escutavam para a internet o nginx (80) e o Webmin (10000), e em
# `127.0.0.1` uma MariaDB, uma PostgreSQL e mais um serviço. A versão anterior
# deste bloco fazia `default deny incoming` e abria só o SSH — **cortava o
# nginx e o Webmin**, em silêncio, numa máquina que não era dele saber que o
# guião ia tocar.
#
# A regra passou a ser: **preservar o que já escuta, e DIZER o que preservou.**
# Fechar o que outra pessoa abriu é uma decisão do dono, não deste ficheiro; mas
# deixá-lo sem saber o que está aberto também não serve. Por isso enumera-se.
#
# (O Webmin já foi preso ao 127.0.0.1 no passo 7, portanto já não aparece aqui —
# a ordem dos dois passos é de propósito.)
portas_ssh="$(sshd -T 2>/dev/null | awk '/^port /{print $2}' || true)"
[ -n "$portas_ssh" ] || portas_ssh="22"

# Tudo o que escuta FORA do 127.0.0.1 — é o que a muralha iria cortar.
ja_abertas="$(ss -ltnH 2>/dev/null \
  | awk '{print $4}' \
  | grep -vE '^(127\.|\[::1\])' \
  | sed 's/.*:\([0-9]\{1,5\}\)$/\1/' \
  | sort -un || true)"

for p in $portas_ssh; do
  ufw allow "${p}/tcp" >/dev/null
  ok "entra na $p/tcp (o sshd escuta lá)"
done

preservadas=""
for p in $ja_abertas; do
  case " $portas_ssh " in *" $p "*) continue ;; esac
  ufw allow "${p}/tcp" >/dev/null
  preservadas="$preservadas $p"
done

ufw default deny incoming >/dev/null
ufw default allow outgoing >/dev/null
ufw --force enable >/dev/null
ok "sai tudo — o túnel da Cloudflare é uma ligação de SAÍDA"

if [ -n "$preservadas" ]; then
  aviso "ESTA MÁQUINA JÁ TINHA ISTO ABERTO À INTERNET, e foi PRESERVADO:"
  for p in $preservadas; do
    quem="$(ss -ltnpH 2>/dev/null | awk -v P=":$p\$" '$4 ~ P {print $NF}' | head -1)"
    printf '\033[33m        %-6s %s\033[0m\n' "$p" "${quem:-?}"
  done
  aviso "a casa NÃO precisa de nenhuma delas — o túnel é de saída."
  aviso "para fechar uma:  ufw delete allow <porta>/tcp"
fi
if [ -f "$MINISERV" ]; then
  ok "a $PORTA_WEBMIN não foi aberta: o Webmin abre-se pelo túnel de SSH (passo 7)"
fi

# fail2ban com o IP de quem está a correr isto na lista de nunca banir — senão o
# guião pode banir o próprio dono a meio da instalação.
diz "9. O fail2ban"
# ⚠ `${SSH_CONNECTION%% *}` MATAVA O GUIÃO AQUI. Com `set -u`, ler uma variável
# que não existe é um erro fatal — e o `sudo` limpa o ambiente por omissão
# (`env_reset`), pelo que o `SSH_CONNECTION` da sessão NÃO chega cá dentro.
# Medido a 01/10/2026 na VPS do dono: «line 452: SSH_CONNECTION: unbound
# variable», e o guião morreu no passo 9 sem escrever o fail2ban nem imprimir o
# resumo final — depois de já ter mexido na muralha e no Webmin.
#
# Um guião que para a meio é pior do que um que não começa: deixa a máquina num
# estado que ninguém escreveu.
meu_ip="${SSH_CONNECTION:-}"
meu_ip="${meu_ip%% *}"
# E se o sudo o comeu, o `who` sabe de onde vem a sessão.
if [ -z "$meu_ip" ]; then
  meu_ip="$(who 2>/dev/null | awk 'NR==1{gsub(/[()]/,"",$NF); print $NF}' || true)"
  case "$meu_ip" in *[!0-9.]*) meu_ip="" ;; esac   # só serve se for um endereço
fi
if [ -n "${meu_ip:-}" ]; then
  cat > /etc/fail2ban/jail.d/nossa-casa.conf <<JAIL
[DEFAULT]
ignoreip = 127.0.0.1/8 ::1 $meu_ip
JAIL
  ok "o seu endereço ($meu_ip) nunca é banido"
fi
systemctl enable fail2ban >/dev/null 2>&1 || true
systemctl restart fail2ban >/dev/null 2>&1 || true
sleep 1
# ⚠ MEDIR. A versão anterior fazia `|| true` e anunciava-o como feito.
estado_f2b="$(systemctl is-active fail2ban 2>/dev/null || echo inactive)"
if [ "$estado_f2b" = "active" ]; then ok "fail2ban: active"
else aviso "fail2ban: $estado_f2b — NÃO está a proteger nada"; fi

# ── 10. O SSH: o passo sem volta ─────────────────────────────────────────────
#
# ⚠ ISTO SÓ CORRE COM `--fechar-o-ssh`, e é a correcção mais importante deste
# ficheiro. A versão anterior fechava a entrada por palavra-passe sempre que o
# `authorized_keys` não estivesse vazio — e «não vazio» não é «uma chave que
# funciona». Uma auditoria a 01/10/2026 enumerou o que passava por boa: um
# comentário, uma linha em branco, uma chave com marca de ordem de bytes colada
# do Windows, e — o caso mais provável numa imagem de fornecedor — o prefixo
# `command="echo 'Please login as the user...'"` que o cloud-init escreve no
# `authorized_keys` do root, que liga, imprime uma frase e desliga.
#
# A máquina NÃO SE CONSEGUE PROVAR A SI PRÓPRIA. Só o cliente dele prova que a
# chave dele serve. Por isso a prova é um comando que ele corre na máquina
# dele, e este passo é um pedido explícito feito depois.
if [ "$FECHAR_O_SSH" -eq 0 ]; then
  diz "10. O SSH — NÃO FECHADO (de propósito)"
  cat <<PROVA
   A entrada por palavra-passe continua LIGADA. Para a fechar, prove primeiro,
   NA SUA MÁQUINA e numa janela nova, que entra só com a chave:

     ssh -o BatchMode=yes -o PreferredAuthentications=publickey \\
         -o PasswordAuthentication=no $QUEM@<esta-maquina> true && echo CHAVE-BOA

   Se escrever CHAVE-BOA, volte aqui e corra:

     bash $0 --fechar-o-ssh

   ⚠ Se NÃO escrever, não feche nada: a palavra-passe é a única porta que resta.
PROVA
else
  diz "10. O SSH — a fechar, a seu pedido"
  chaves="$CASA_DE_QUEM/.ssh/authorized_keys"
  [ -s "$chaves" ] || erro "não há $chaves — fechar agora é ficar de fora"

  # Chaves a sério, e não linhas. E nenhuma delas presa a um comando forçado.
  reais="$(grep -cE '(^|[ ,])(ssh-(rsa|ed25519|dss)|ecdsa-sha2-|sk-(ssh|ecdsa))' "$chaves" || true)"
  [ "${reais:-0}" -gt 0 ] || erro "o $chaves não tem nenhuma chave reconhecível"
  forcados="$(grep -cE 'command="' "$chaves" || true)"
  livres=$(( reais - ${forcados:-0} ))
  [ "$livres" -gt 0 ] || erro \
    "as $reais chaves de $chaves têm todas um command= forçado (é o que o cloud-init escreve): não dão shell"
  ok "$reais chave(s), $livres sem command= forçado"
  chmod 700 "$CASA_DE_QUEM/.ssh"; chmod 600 "$chaves"
  chown -R "$QUEM" "$CASA_DE_QUEM/.ssh"

  # ⚠ NUNCA AFROUXAR O QUE JÁ ESTÁ MAIS APERTADO.
  #
  # A versão anterior escrevia `PermitRootLogin prohibit-password` sempre. Numa
  # máquina com `PermitRootLogin no` — que é mais apertado, e era o caso desta —
  # isso **abria** a entrada do root por chave. Um guião de segurança que relaxa
  # uma definição mais dura do que a sua, sem o dizer, é pior do que um que não
  # mexe em nada: o dono fica a pensar que endureceu a máquina.
  #
  # A ordem, do mais frouxo para o mais apertado:
  #   yes  <  prohibit-password / without-password  <  forced-commands-only  <  no
  raiz_actual="$(sshd -T 2>/dev/null | awk '/^permitrootlogin /{print $2}' || true)"
  case "${raiz_actual:-}" in
    no|forced-commands-only)
      raiz_nova="$raiz_actual"
      ok "PermitRootLogin fica em '$raiz_actual' — já é mais apertado, não baixo" ;;
    *)
      raiz_nova="prohibit-password"
      ok "PermitRootLogin: '${raiz_actual:-?}' → 'prohibit-password'" ;;
  esac

  cfg=/etc/ssh/sshd_config.d/00-nossa-casa.conf
  mkdir -p /etc/ssh/sshd_config.d
  # ⚠ `00-` e não o nome nu. No Ubuntu 22.04 o `sshd_config` faz
  # `Include /etc/ssh/sshd_config.d/*.conf` NO TOPO, e o sshd usa o PRIMEIRO
  # valor que encontra para cada chave. A imagem de nuvem costuma deixar lá um
  # `50-cloud-init.conf` com `PasswordAuthentication yes` — e «50» ordena antes
  # de «nossa-casa». O ficheiro era lido e ignorado, e o guião anunciava que
  # tinha fechado o que continuava aberto.
  rm -f /etc/ssh/sshd_config.d/nossa-casa.conf
  cat > "$cfg" <<SSHD
# A casa. Entra-se por chave; a palavra-passe deixa de servir.
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin $raiz_nova
SSHD

  sshd -t || { rm -f "$cfg"; erro "o sshd recusou a configuração; fica tudo como estava"; }
  systemctl reload ssh 2>/dev/null || systemctl reload sshd 2>/dev/null \
    || { rm -f "$cfg"; erro "não consegui recarregar o sshd; fica tudo como estava"; }

  # ⚠ MEDIR O EFEITO, e não anunciar a intenção. O `sshd -t` valida a SINTAXE;
  # quem diz o valor em vigor é o `sshd -T`. A versão anterior imprimia
  # «entrada por palavra-passe desligada» logo a seguir ao `-t`, e isso era
  # verdade sobre um ficheiro, não sobre a máquina.
  valor="$(sshd -T 2>/dev/null | awk '/^passwordauthentication /{print $2}' || true)"
  if [ "$valor" = "no" ]; then
    ok "medido com sshd -T: passwordauthentication $valor"
    aviso "ABRA UMA SEGUNDA JANELA e confirme que entra, ANTES de fechar esta."
  else
    rm -f "$cfg"
    systemctl reload ssh 2>/dev/null || systemctl reload sshd 2>/dev/null || true
    erro "o sshd continua com passwordauthentication=${valor:-?} — desfiz a alteração.
       Procure quem ganha em /etc/ssh/sshd_config.d/ (o primeiro valor vence)."
  fi
fi

# ── O que falta ──────────────────────────────────────────────────────────────
diz "Pronto — e NADA da casa está a correr. É de propósito."
cat <<FIM
   utilizador  $UTILIZADOR (sem shell — não recebe scp, e é assim que fica)
   raiz        $RAIZ
   entra como  $QUEM
   chegada     $CHEGADA   ← é para aqui que a cópia entra
   serviços    nossa-casa.service, cloudflared.service (escritos, PARADOS)
   ssh         portas: $portas_ssh | palavra-passe: $(sshd -T 2>/dev/null | awk '/^passwordauthentication /{print $2}' || echo '?')
   webmin      $([ -f "$MINISERV" ] && (ss -ltn 2>/dev/null | grep -q "127.0.0.1:$PORTA_WEBMIN" && echo "preso a 127.0.0.1" || echo "⚠ AINDA EXPOSTO") || echo "não instalado")
   fuso        $(timedatectl show -p Timezone --value 2>/dev/null || echo '?')

Falta, e está no \`docs/mudar-de-maquina.md\`, por esta ordem:

  §4  DESARMAR a casa antiga (Set-Service ... -StartupType Disabled nos dois) e
      só depois pará-la. Parar não chega: no reinício seguinte ela volta, e duas
      pontas do mesmo túnel são RÉPLICAS, não um conflito.
  §3  gravar o resumo da casa antiga COM ELA JÁ PARADA — é o que prova, do
      outro lado, que chegou ESTA casa e não uma casa qualquer.
  §5  copiar para $CHEGADA e entregar (com sudo):
        sudo mv $CHEGADA/pb_data $RAIZ/
        sudo mv $CHEGADA/pb_hooks $CHEGADA/pb_migrations $RAIZ/db/pocketbase/
        chown -R $UTILIZADOR:$UTILIZADOR $RAIZ && chmod 700 $RAIZ/.cloudflared
  §6  as credenciais do túnel, e no config.yml trocar o \`credentials-file\` —
      o valor que lá está é um caminho de WINDOWS e o cloudflared não arranca.
  §7  systemctl enable --now nossa-casa       ← a casa PRIMEIRO
      conferir aqui, em 127.0.0.1, contra o resumo
      systemctl enable --now cloudflared      ← e só então a internet

⚠ A casa antes do túnel. Qualquer resposta entre 400 e 499 faz a app chamar
  \`auth.sair()\`: uma medição falhada com o túnel já aberto custa as sessões de
  toda a família, e o regresso não as devolve.
FIM
