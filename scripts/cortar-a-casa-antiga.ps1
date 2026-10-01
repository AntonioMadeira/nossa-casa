# Corta a casa antiga: desarma os servicos, para-os pela ordem certa, e grava o
# resumo que prova, do outro lado, que chegou ESTA casa.
#
#   Numa consola ELEVADA (Executar como administrador):
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\cortar-a-casa-antiga.ps1
#
# NOTA: ficheiro so ASCII e sem acentos. O powershell.exe 5.1 le os .ps1 como
# ANSI, e um ficheiro com acentos rebenta-lhe o analisador com um erro de
# chaveta numa linha que nao tem chaveta nenhuma. E escrita assim desde o
# verificar-a-casa.ps1, pela mesma razao.
#
# ---- O que este ficheiro faz, e porque e que e um ficheiro ----------------
#
# Sao quatro comandos que tem de correr pela ordem certa, e cada um deles tem
# de ser MEDIDO depois - nao basta mandar parar e seguir. Escritos a mao numa
# consola, a tentacao e mandar os quatro e ler o ultimo.
#
# DESARMAR ANTES DE PARAR. Os dois servicos estao em StartMode Auto: um
# Stop-Service sozinho volta atras no reinicio seguinte. E duas pontas do mesmo
# tunel da Cloudflare nao dao erro - dao REPLICAS: a Cloudflare reparte os
# pedidos pelas duas, metade da familia fala com uma base de dados e metade com
# a outra, e as duas divergem em silencio.
#
# O TUNEL PRIMEIRO, DEPOIS O SERVIDOR. Ao contrario, fica uma janela em que o
# tunel entrega pedidos a um servidor que ja morreu - e cada 4xx que a app
# apanhar faz o terminaSessao() por toda a gente fora da aplicacao.
#
# O RESUMO E TIRADO COM A CASA JA PARADA. Com ela a andar, o sha256 do data.db
# muda entre a leitura e a copia, e nunca poderia bater do outro lado.

$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent $PSScriptRoot

function Diz($t)   { Write-Host "`n$t" -ForegroundColor White }
function Ok($t)    { Write-Host "   $t" }
function Aviso($t) { Write-Host "   ! $t" -ForegroundColor Yellow }
function Erro($t)  { Write-Host "`nFALHOU: $t" -ForegroundColor Red; exit 1 }

# ---- 0. Elevacao ---------------------------------------------------------
$id = [Security.Principal.WindowsIdentity]::GetCurrent()
$pr = New-Object Security.Principal.WindowsPrincipal($id)
if (-not $pr.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  Erro "isto precisa de uma consola ELEVADA. Abra o PowerShell com `"Executar como administrador`" e repita."
}
Ok "elevado: sim ($($id.Name))"

# ---- 1. Desarmar ---------------------------------------------------------
Diz "1. Desarmar (StartupType Disabled) - para nao voltarem no reinicio"
foreach ($s in 'Cloudflared','NossaCasaPocketBase') {
  try { Set-Service -Name $s -StartupType Disabled } catch { Erro "nao consegui desarmar o $s : $_" }
  # MEDIR, nao presumir.
  $modo = (Get-CimInstance Win32_Service -Filter "Name='$s'").StartMode
  if ($modo -ne 'Disabled') { Erro "$s ficou em '$modo' e nao em 'Disabled'" }
  Ok "$s : StartMode = $modo"
}

# ---- 2. Parar, pela ordem ------------------------------------------------
Diz "2. Parar - primeiro o tunel, depois o servidor"
foreach ($s in 'Cloudflared','NossaCasaPocketBase') {
  $svc = Get-Service $s
  if ($svc.Status -eq 'Stopped') { Ok "$s : ja estava parado"; continue }
  Stop-Service -Name $s -Force
  try { (Get-Service $s).WaitForStatus('Stopped', (New-TimeSpan -Seconds 30)) }
  catch { Erro "$s nao parou em 30 s (esta em $((Get-Service $s).Status))" }
  Ok "$s : $((Get-Service $s).Status)"
}

# ---- 3. Medir que a casa esta mesmo calada -------------------------------
Diz "3. A casa antiga esta calada?"
$vivo = $false
try { Invoke-WebRequest -Uri 'http://127.0.0.1:8095/api/health' -TimeoutSec 5 -UseBasicParsing | Out-Null; $vivo = $true } catch { }
if ($vivo) { Erro "o 127.0.0.1:8095 AINDA responde - ha outro PocketBase a correr fora do servico" }
Ok "127.0.0.1:8095 nao responde"

# ---- 4. O resumo que prova que chegou ESTA casa --------------------------
Diz "4. O resumo da casa antiga (guarde isto)"
$db = Join-Path $raiz 'pb_data\data.db'
if (-not (Test-Path $db)) { Erro "nao encontro $db" }

$sha = (Get-FileHash -Algorithm SHA256 -Path $db).Hash.ToLower()
$bytes = (Get-Item $db).Length
$storage = Join-Path $raiz 'pb_data\storage'
$nFich = 0
if (Test-Path $storage) { $nFich = @(Get-ChildItem -Recurse -File $storage).Count }

Write-Host ""
Write-Host "   data.db sha256 : $sha"
Write-Host "   data.db bytes  : $bytes"
Write-Host "   storage ficheiros: $nFich"
Write-Host ""

$resumo = Join-Path $raiz 'resumo-da-casa-antiga.txt'
@(
  "data.db sha256 = $sha"
  "data.db bytes  = $bytes"
  "storage ficheiros = $nFich"
  "parada em $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
) | Set-Content -Path $resumo -Encoding UTF8
Ok "gravado em $resumo"

Write-Host ""
Write-Host "A casa antiga esta parada e DESARMADA." -ForegroundColor White
Write-Host "Nada foi apagado: o pb_data fica intacto e e a copia de seguranca que resta."
Write-Host ""
Write-Host "Para voltar atras, se for preciso:" -ForegroundColor White
Write-Host "   Set-Service NossaCasaPocketBase -StartupType Auto"
Write-Host "   Set-Service Cloudflared -StartupType Auto"
Write-Host "   Start-Service NossaCasaPocketBase    # o servidor ANTES do tunel"
Write-Host "   Start-Service Cloudflared"
