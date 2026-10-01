#!/usr/bin/env bash
#
# Verifica a casa NA VPS.
#
#   bash /opt/nossa-casa/verificar-a-casa.sh
#
# ⚠ Corre melhor como root. Três medições — se o serviço escreve na base, o
# estado do fail2ban e o valor em vigor do sshd — precisam de privilégios, e
# sem eles este ficheiro diz «NÃO MEDIDO» em vez de dizer OK. Um verificador
# que dá por boa uma coisa que não conseguiu ver é pior do que não existir.
#
# ── Porque é que este ficheiro existe ────────────────────────────────────────
#
# Porque o `verificar-a-casa.ps1` é de Windows e, depois da mudança, mente nos
# dois sentidos: procura dois serviços do Windows que já não existem (grita numa
# casa sã) e lê o registo do Windows para confirmar que o servidor aponta ao
# `pb_data` certo — uma verificação que do lado de Linux desaparece, e ninguém
# repara (cala-se numa casa doente).
#
# ── O que este ficheiro já foi ───────────────────────────────────────────────
#
# A primeira versão, escrita a 01/10/2026 de manhã, tinha três defeitos que uma
# auditoria da tarde apanhou — e os três eram da mesma família, **medições que
# não podiam falhar**:
#
#  1. a secção da saúde calculava o valor ESPERADO a partir do OBTIDO
#     (`ver "$c" "${itens:-recusado}" "$([ -n "$itens" ] && echo 0 || echo recusado)"`).
#     Seis linhas que davam OK a qualquer resposta, incluindo a nenhuma.
#  2. `codigo()` fazia `curl ... || echo "sem resposta"`. Com `-w %{http_code}`
#     o curl escreve `000` E sai com erro: saíam os dois, `000sem resposta`.
#  3. os erros do diário eram impressos como nota solta — «TUDO BEM» com 400
#     erros —, e um diário ilegível contava como zero erros.
#
# ── O que só este ficheiro mede ──────────────────────────────────────────────
#
# ⚠ Que os HOOKS estão vivos. Um PocketBase com `--hooksDir` a apontar para uma
# pasta vazia arranca SEM ERRO NENHUM e responde 200 ao `/api/health`. Perdem-se
# nove rotas e três escritas automáticas. A assinatura é um 404 onde devia estar
# um 401.
set -uo pipefail

RAIZ="${RAIZ:-/opt/nossa-casa}"
PORTA="${PORTA:-8095}"
METRICA="${METRICA:-127.0.0.1:20241}"
PUBLICO="${PUBLICO:-https://casa.anossacasa.app}"
UTILIZADOR="${UTILIZADOR:-casa}"
PORTA_WEBMIN="${PORTA_WEBMIN:-10000}"

falhas=0
naomedido=0

ver() { # nome, obtido, esperado
  if [ "$2" = "$3" ]; then printf 'OK    %-54s %s\n' "$1" "$2"
  else falhas=$((falhas + 1)); printf 'FALHA %-54s %s (esperado %s)\n' "$1" "$2" "$3"; fi
}
# ⚠ Para quando há mais do que uma resposta certa. Sem isto, a tentação é
# derivar o esperado do obtido — que foi exactamente o defeito nº 1 acima.
verUmDe() { # nome, obtido, valor...
  local nome="$1" obtido="$2"; shift 2
  for bom in "$@"; do
    if [ "$obtido" = "$bom" ]; then printf 'OK    %-54s %s\n' "$nome" "$obtido"; return; fi
  done
  falhas=$((falhas + 1)); printf 'FALHA %-54s %s (esperado um de: %s)\n' "$nome" "$obtido" "$*"
}
naoMedi() { naomedido=$((naomedido + 1)); printf '  ?   %-54s %s\n' "$1" "NÃO MEDIDO: $2"; }

# ⚠ O curl com `-w %{http_code}` escreve `000` e sai com erro quando não há
# resposta — o `||` NÃO substitui, acrescenta. Captura-se e decide-se depois.
codigo() { # url [args do curl...]
  local url="$1"; shift
  local c
  c="$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$@" "$url" 2>/dev/null)" || c=""
  case "${c:-}" in ''|000) printf 'sem resposta' ;; *) printf '%s' "$c" ;; esac
}
comoCasa() { # corre um comando como o utilizador do serviço
  if [ "$(id -u)" -eq 0 ]; then runuser -u "$UTILIZADOR" -- "$@" 2>/dev/null
  else return 127; fi
}

echo "=== os serviços ==="
for s in nossa-casa cloudflared; do
  ver "$s" "$(systemctl is-active "$s" 2>/dev/null || echo inactive)" "active"
done

echo
echo "=== na máquina ==="
ver "127.0.0.1:$PORTA/api/health" "$(codigo "http://127.0.0.1:$PORTA/api/health")" "200"
ver "127.0.0.1:$PORTA/_/ (painel local, tem de funcionar)" "$(codigo "http://127.0.0.1:$PORTA/_/")" "200"

# ⚠ A MEDIÇÃO DOS HOOKS. Um POST sem sessão ao `/api/casa/pin` tem de dar 401:
# a rota existe e recusa quem não se identificou (pin.pb.js: `if (!quem) throw
# new UnauthorizedError`). Sem hooks a rota não existe e o PocketBase responde
# 404 — a única assinatura visível de uma casa que arrancou sem o seu código.
ver "os hooks estão vivos (/api/casa/pin devolve 401)" \
    "$(codigo "http://127.0.0.1:$PORTA/api/casa/pin" -X POST)" "401"

echo
echo "=== o túnel, medido na máquina (sem atravessar a rede) ==="
ligacoes=""
pronto="$(curl -s --max-time 10 "http://$METRICA/ready" 2>/dev/null)" || pronto=""
if [ -n "$pronto" ]; then
  ligacoes="$(printf '%s' "$pronto" | sed -n 's/.*"readyConnections"[^0-9]*\([0-9][0-9]*\).*/\1/p')"
fi
if [ -z "$ligacoes" ]; then
  naoMedi "ligações do cloudflared ao bordo" "a métrica em $METRICA não respondeu"
else
  ver "cloudflared com ligações ao bordo ($ligacoes)" \
      "$([ "$ligacoes" -gt 0 ] && echo sim || echo nao)" "sim"
fi

echo
echo "=== de fora, pela internet ==="
ver "$PUBLICO/api/health" "$(codigo "$PUBLICO/api/health")" "200"
ver "$PUBLICO/_/ (tem de ser 404)" "$(codigo "$PUBLICO/_/")" "404"
ver "superusers auth (tem de ser 404)" \
    "$(codigo "$PUBLICO/api/collections/_superusers/auth-with-password" -X POST)" "404"

echo
echo "=== a saúde não sai a quem não entrou ==="
# A saúde SOBE para este servidor (decisão de 30/09/2026, `src/endereco.js`).
# O que não pode é sair a quem não se identificou.
#
# ⚠ Duas respostas são boas: `0` (a regra deixa listar e não devolve nada) ou a
# recusa. O que NUNCA pode acontecer é vir um número maior que zero. A primeira
# versão disto derivava o esperado do obtido e dava OK a tudo — incluindo a não
# haver resposta nenhuma.
for c in episodios_saude notas_saude receitas_saude anexos alergias_saude tomas_saude; do
  cod="$(codigo "$PUBLICO/api/collections/$c/records")"
  if [ "$cod" = "200" ]; then
    corpo="$(curl -s --max-time 20 "$PUBLICO/api/collections/$c/records" 2>/dev/null)" || corpo=""
    itens="$(printf '%s' "$corpo" | sed -n 's/.*"totalItems"[^0-9-]*\([0-9][0-9]*\).*/\1/p')"
    ver "$c" "${itens:-ilegivel}" "0"
  elif [ "$cod" = "sem resposta" ]; then
    naoMedi "$c" "não houve resposta do endereço público"
  else
    verUmDe "$c" "recusado($cod)" "recusado(401)" "recusado(403)" "recusado(404)"
  fi
done

echo
echo "=== a casa é a verdadeira, e não uma base vazia ==="
# ⚠ Um `/api/health` a 200 NÃO prova que a base é a certa — só que há um
# servidor. Um PocketBase acabado de nascer noutra pasta responde o mesmo.
db="$RAIZ/pb_data/data.db"
if [ -f "$db" ]; then
  kb=$(( $(stat -c %s "$db") / 1024 ))
  # Uma base vazia do PocketBase anda pelos 300 KB; esta casa tem dados.
  ver "pb_data/data.db tem a casa dentro ($kb KB)" "$([ "$kb" -gt 500 ] && echo sim || echo nao)" "sim"
  ver "e o dono é o $UTILIZADOR" "$(stat -c %U "$db")" "$UTILIZADOR"
  if [ "$(id -u)" -eq 0 ]; then
    ver "e o serviço consegue escrever nele" \
        "$(comoCasa test -w "$db" && echo sim || echo nao)" "sim"
  else
    naoMedi "o serviço consegue escrever nele" "é preciso ser root para experimentar como $UTILIZADOR"
  fi
else
  ver "pb_data/data.db existe" "NÃO EXISTE" "sim"
fi

# ⚠ A armadilha do `mv`: se o `pb_data` for movido para dentro de um `pb_data`
# que já existia, fica `pb_data/pb_data` e o servidor arranca com uma base
# VAZIA, a responder 200 a tudo.
ver "e não há um pb_data dentro do pb_data" \
    "$([ -e "$RAIZ/pb_data/pb_data" ] && echo ha || echo nao)" "nao"

hooks="$(find "$RAIZ/db/pocketbase/pb_hooks" -name '*.js' 2>/dev/null | wc -l)"
ver "os ficheiros de hooks estão lá ($hooks)" "$([ "$hooks" -ge 8 ] && echo sim || echo nao)" "sim"

echo
echo "=== a porta por onde se entra ==="
# ⚠ A primeira versão não tinha uma única linha sobre isto — verificava a casa e
# ignorava a ÚNICA porta aberta da máquina, que é por onde ela se perde.
if [ "$(id -u)" -eq 0 ]; then
  ver "sshd: palavra-passe desligada" \
      "$(sshd -T 2>/dev/null | awk '/^passwordauthentication /{print $2}' || echo '?')" "no"
  ver "sshd: root só por chave" \
      "$(sshd -T 2>/dev/null | awk '/^permitrootlogin /{print $2}' || echo '?')" "prohibit-password"
  ver "fail2ban" "$(systemctl is-active fail2ban 2>/dev/null || echo inactive)" "active"
else
  naoMedi "sshd e fail2ban" "é preciso ser root"
fi
ver "ufw" "$(ufw status 2>/dev/null | awk '/^Status:/{print $2}' || echo '?')" "active"

# ⚠ O Webmin corre como root. Na internet aberta é a maior superfície de ataque
# desta casa — medido a 01/10/2026: a 10000 estava exposta, a servir o
# formulário de entrada. Tem de estar presa a 127.0.0.1 e abrir-se pelo túnel.
if [ -f /etc/webmin/miniserv.conf ]; then
  escuta="$(ss -ltn 2>/dev/null | grep ":${PORTA_WEBMIN}" || true)"
  if [ -z "$escuta" ]; then
    ver "webmin (parado)" "parado" "parado"
  elif printf '%s' "$escuta" | grep -q "127.0.0.1:${PORTA_WEBMIN}"; then
    ver "webmin preso a 127.0.0.1" "preso" "preso"
  else
    ver "webmin preso a 127.0.0.1" "EXPOSTO" "preso"
  fi
fi

echo
echo "=== a máquina aguenta-se ==="
livre="$(df -P / | awk 'NR==2{gsub(/%/,"",$5); print 100-$5}')"
ver "espaço livre em / ($livre%)" "$([ "$livre" -gt 15 ] && echo sim || echo nao)" "sim"
ver "há swap" "$([ "$(swapon --show --noheadings 2>/dev/null | wc -l)" -gt 0 ] && echo sim || echo nao)" "sim"
ver "o fuso é de Lisboa" "$(timedatectl show -p Timezone --value 2>/dev/null || echo '?')" "Europe/Lisbon"

# ⚠ Uma CONTA, não uma nota de rodapé. E um diário ilegível não é zero erros.
diario="$(journalctl -u nossa-casa --since -1d --no-pager 2>/dev/null)" || diario=""
if [ -z "$diario" ]; then
  naoMedi "erros no diário da casa (24 h)" "não consegui ler o journal"
else
  erros="$(printf '%s' "$diario" | grep -ciE 'error|fatal' || true)"
  ver "erros no diário da casa nas últimas 24 h ($erros)" \
      "$([ "${erros:-0}" -eq 0 ] && echo nenhum || echo ha)" "nenhum"
fi

echo
[ "$naomedido" -gt 0 ] && echo "NÃO MEDIDO: $naomedido (não conte como bom)"
if [ "$falhas" -gt 0 ]; then echo "FALHAS: $falhas"; exit 1
elif [ "$naomedido" -gt 0 ]; then echo "sem falhas, mas $naomedido por medir"; exit 2
else echo "TUDO BEM — a casa está de pé nesta máquina"; exit 0; fi
