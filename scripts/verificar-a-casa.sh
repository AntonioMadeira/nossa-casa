#!/usr/bin/env bash
#
# Verifica a casa NA VPS. Corre sem privilégios nenhuns.
#
#   bash /opt/nossa-casa/verificar-a-casa.sh
#
# ── Porque é que este ficheiro existe ────────────────────────────────────────
#
# Porque o `verificar-a-casa.ps1` é de Windows e, depois da mudança, mente nos
# dois sentidos: procura dois serviços do Windows que já não existem (grita numa
# casa sã) e lê o registo do Windows para confirmar que o servidor aponta ao
# `pb_data` certo — uma verificação que do lado de Linux desaparece, e ninguém
# repara (cala-se numa casa doente).
#
# O `.ps1` fica, reduzido ao que ainda é verdade daquela máquina: se o endereço
# público responde. Tudo o que é da máquina mede-se aqui.
#
# ── O que só este ficheiro mede, e é novo ────────────────────────────────────
#
# ⚠ Que os HOOKS estão vivos. Um PocketBase com `--hooksDir` a apontar para uma
# pasta vazia arranca SEM ERRO NENHUM e responde 200 ao `/api/health`. Perdem-se
# nove rotas e três escritas automáticas, e nenhuma medição do plano antigo dava
# por isso. A assinatura é um 404 onde devia estar um 401.
set -uo pipefail

RAIZ="${RAIZ:-/opt/nossa-casa}"
PORTA="${PORTA:-8095}"
METRICA="${METRICA:-127.0.0.1:20241}"
PUBLICO="${PUBLICO:-https://casa.anossacasa.app}"
UTILIZADOR="${UTILIZADOR:-casa}"

falhas=0
ver() { # nome, obtido, esperado
  if [ "$2" = "$3" ]; then printf 'OK    %-54s %s\n' "$1" "$2"
  else falhas=$((falhas + 1)); printf 'FALHA %-54s %s (esperado %s)\n' "$1" "$2" "$3"; fi
}
# Devolve o CÓDIGO, seja ele qual for — nunca rebenta, e «sem resposta» é uma
# resposta possível e distinta de um código.
codigo() { curl -s -o /dev/null -w '%{http_code}' --max-time 20 "${@:2}" "$1" 2>/dev/null || echo "sem resposta"; }

echo "=== os serviços ==="
for s in nossa-casa cloudflared; do
  ver "$s" "$(systemctl is-active "$s" 2>/dev/null || echo inactive)" "active"
done

echo
echo "=== na máquina ==="
ver "127.0.0.1:$PORTA/api/health" "$(codigo "http://127.0.0.1:$PORTA/api/health")" "200"
ver "127.0.0.1:$PORTA/_/ (painel local, tem de funcionar)" "$(codigo "http://127.0.0.1:$PORTA/_/")" "200"

# ⚠ A MEDIÇÃO DOS HOOKS. Um POST sem sessão ao `/api/casa/pin` tem de dar 401:
# a rota existe e recusa quem não se identificou. Sem hooks a rota não existe e
# o PocketBase responde 404 — e um 404 aqui é a única assinatura visível de uma
# casa que arrancou sem o seu código.
ver "os hooks estão vivos (/api/casa/pin devolve 401)" \
    "$(codigo "http://127.0.0.1:$PORTA/api/casa/pin" -X POST)" "401"

echo
echo "=== o túnel, medido na máquina (sem atravessar a rede) ==="
ligacoes=0
if pronto="$(curl -s --max-time 10 "http://$METRICA/ready" 2>/dev/null)"; then
  ligacoes="$(printf '%s' "$pronto" | sed -n 's/.*"readyConnections"[: ]*\([0-9]*\).*/\1/p')"
  ligacoes="${ligacoes:-0}"
fi
ver "cloudflared com ligações ao bordo ($ligacoes)" "$([ "$ligacoes" -gt 0 ] && echo sim || echo nao)" "sim"

echo
echo "=== de fora, pela internet ==="
ver "$PUBLICO/api/health" "$(codigo "$PUBLICO/api/health")" "200"
ver "$PUBLICO/_/ (tem de ser 404)" "$(codigo "$PUBLICO/_/")" "404"
ver "superusers auth (tem de ser 404)" \
    "$(codigo "$PUBLICO/api/collections/_superusers/auth-with-password" -X POST)" "404"

echo
echo "=== a saúde não sai a quem não entrou ==="
# A saúde SOBE para este servidor (decisão de 30/09/2026, `src/endereco.js`).
# O que não pode é sair a quem não se identificou — é a regra da coleção, e é a
# mesma medição que o `.ps1` fazia.
for c in episodios_saude notas_saude receitas_saude anexos alergias_saude tomas_saude; do
  corpo="$(curl -s --max-time 20 "$PUBLICO/api/collections/$c/records" 2>/dev/null)"
  itens="$(printf '%s' "$corpo" | sed -n 's/.*"totalItems"[: ]*\([0-9]*\).*/\1/p')"
  ver "$c" "${itens:-recusado}" "$([ -n "${itens:-}" ] && echo 0 || echo recusado)"
done

echo
echo "=== a casa é a verdadeira, e não uma base vazia ==="
# ⚠ Um `/api/health` a 200 NÃO prova que a base é a certa — só que há um
# servidor. Um PocketBase acabado de nascer noutra pasta responde exactamente o
# mesmo. Estas confirmam a PASTA, o FICHEIRO e o DONO.
db="$RAIZ/pb_data/data.db"
if [ -f "$db" ]; then
  kb=$(( $(stat -c %s "$db") / 1024 ))
  # Uma base vazia do PocketBase anda pelos 300 KB; esta casa tem dados.
  ver "pb_data/data.db tem a casa dentro ($kb KB)" "$([ "$kb" -gt 500 ] && echo sim || echo nao)" "sim"
  ver "e o dono é o $UTILIZADOR" "$(stat -c %U "$db")" "$UTILIZADOR"
  ver "e o serviço consegue escrever nele" \
      "$(sudo -u "$UTILIZADOR" test -w "$db" 2>/dev/null && echo sim || echo nao)" "sim"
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
echo "=== a máquina aguenta-se ==="
livre="$(df -P / | awk 'NR==2{gsub(/%/,"",$5); print 100-$5}')"
ver "espaço livre em / ($livre%)" "$([ "$livre" -gt 15 ] && echo sim || echo nao)" "sim"
ver "há swap" "$([ "$(swapon --show --noheadings 2>/dev/null | wc -l)" -gt 0 ] && echo sim || echo nao)" "sim"
ver "o fuso é de Lisboa" "$(timedatectl show -p Timezone --value 2>/dev/null)" "Europe/Lisbon"

erros="$(journalctl -u nossa-casa --since -1d --no-pager 2>/dev/null | grep -ciE 'error|fatal' || true)"
echo "      erros no diário da casa nas últimas 24 h: ${erros:-0}"

echo
if [ "$falhas" -gt 0 ]; then echo "FALHAS: $falhas"; exit 1
else echo "TUDO BEM — a casa está de pé nesta máquina"; exit 0; fi
