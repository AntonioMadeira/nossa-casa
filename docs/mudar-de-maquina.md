# Mudar a casa para uma máquina alugada

> Escrito a 28/09/2026, antes de haver máquina. Decisão do dono da casa: uma VPS
> alugada, com a Cloudflare à frente. O fornecedor recomendado é a **Amen VPS
> XS** (1 GB, 1 vCPU, 25 GB NVMe, backups incluídos, 4 €/mês +IVA) — e a razão
> está em `docs/onde-alojar.md`.

## A ideia que torna isto pequeno

⚠ **O túnel vai com a casa, e mais nada muda lá fora.**

Seria natural pensar que mudar de máquina obriga a mexer no DNS, nos URIs
autorizados da consola da Google. **Não obriga** — desde que o `cloudflared` passe a correr na máquina nova com as
mesmas credenciais do túnel.

Um túnel da Cloudflare não é um endereço: é uma ligação de saída. O
`casa.anossacasa.app` aponta para o **túnel**, não para um IP. Quem corre o
`cloudflared` com aquele ficheiro de credenciais **é** o outro lado do túnel.
Mover o ficheiro move a casa.

O que isso poupa:

| | |
|---|---|
| DNS na Cloudflare | **não muda** |
| URIs autorizados na consola da Google | **não mudam** |
| Certificado TLS | **não há** — é da Cloudflare, como hoje |
| Portas abertas na VPS | **nenhuma** — nem 80, nem 443, nem 8095 |

E fica com a mesma propriedade que já provámos: o PocketBase escuta em
`127.0.0.1`, as regras do túnel tapam `/_/` e os superutilizadores, e a máquina
não tem porta nenhuma exposta à internet. Numa VPS alugada isso vale mais do que
aqui, porque uma VPS leva varrimentos de portas desde o primeiro minuto.

⚠ **O que MUDA, e é o preço disto:** o túnel só pode correr num sítio de cada
vez com as mesmas credenciais. No momento em que arrancar na VPS, a casa da sua
máquina deixa de responder. Não há um período com as duas — por isso a ordem dos
passos abaixo importa.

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

⚠ **E os 22 registos clínicos que já estão no servidor viajam dentro do
`pb_data`.** É o que se quer, dada a decisão — mas fica dito, porque é a razão
pela qual a cópia dessa pasta leva dados de saúde de menores para a máquina de
outra pessoa.

## Antes de começar

- [ ] Perguntar ao fornecedor, por escrito, **em que país fica a máquina**.
      Guardar a resposta. *(O contrato de subcontratação: ele disse que o RGPD
      é preocupação dele — fica como decisão tomada, não como passo por fazer.)*
- [ ] Ter uma cópia do `pb_data` **fora** das duas máquinas.
- [ ] Correr as três baterias **também** com `PB_URL=http://localtest.me:8095`,
      e as duas corridas têm de dar o mesmo. É o ensaio da mudança.

## A migração, por ordem

### 1. Encolher o que se vai copiar

⚠ O `auxiliary.db` tem **132 MB** e o `data.db` tem **909 KB**. Aquilo são os
registos de pedidos do PocketBase — 244 mil linhas a 28/09/2026 —, não é a casa.
Copiar 132 MB de registos de acesso para uma máquina nova é começar torto, e num
disco de 25 GB é o que mais cresce com o tempo.

No painel, em *Settings → Logs*, reduzir a retenção (7 dias chega) e deixar o
PocketBase limpar. Só depois copiar.

### 2. Preparar a VPS

```bash
ssh root@<a-maquina>
adduser --system --group --home /opt/nossa-casa casa
```

O `scripts/instalar-no-servidor.sh` faz o resto: descarrega o PocketBase 0.40.1,
põe o serviço do `systemd`, cria as pastas e deixa tudo pronto **sem arrancar**.

### 3. Parar a casa antiga

⚠ Pela ordem: primeiro o túnel, depois o servidor. Ao contrário, fica uma
janela em que o túnel entrega pedidos a um servidor que já morreu.

```powershell
Stop-Service Cloudflared
Stop-Service NossaCasaPocketBase
```

### 4. Copiar o `pb_data` inteiro

É só isto. O PocketBase tem o SQLite embutido: não há *dump*, não há restauro,
não há versões de motor a acertar. **A pasta é a base de dados.**

```bash
scp -r "C:/Users/amadeira/Claude/Projects/Nossa Casa/pb_data" casa@<a-maquina>:/opt/nossa-casa/
```

Leva com ela: a casa, os membros, as credenciais da Google (que vivem numa
coleção, não no `.env.local`) e a pasta `storage` com as fotografias.

### 5. Levar o túnel

```bash
scp C:/Users/amadeira/.cloudflared/458b213d-*.json  casa@<a-maquina>:/opt/nossa-casa/.cloudflared/
scp C:/Users/amadeira/.cloudflared/config.yml        casa@<a-maquina>:/opt/nossa-casa/.cloudflared/
```

⚠ **O `config.yml` tem de ser revisto**, não copiado às cegas: uma regra que
aponte para uma porta sem nada atrás dá 502 a quem lá bater.

### 6. Arrancar, e medir antes de acreditar

```bash
systemctl enable --now nossa-casa
systemctl enable --now cloudflared
curl -s http://127.0.0.1:8095/api/health          # na máquina
curl -s http://127.0.0.1:20241/ready              # readyConnections > 0
```

E de fora, **de uma rede que não a da empresa** — o filtro FortiGuard bloqueia
o domínio na máquina dele:

```bash
curl -s https://casa.anossacasa.app/api/health     # 200
curl -s -o /dev/null -w "%{http_code}" https://casa.anossacasa.app/_/   # 404
```

### 7. Apontar a app

No `.env.local`:

```
EXPO_PUBLIC_PB_URL=https://casa.anossacasa.app
CASA_URL_PUBLICA=https://casa.anossacasa.app
```

⚠ E é aqui que a app passa a falar com a máquina alugada. A saúde **continua a
subir** — ver a secção «A saúde vai com a casa», que explica porque é que isso
foi uma decisão e não o que aconteceria sozinho.

### 8. O que fica para trás

- Os serviços do Windows (`NossaCasaPocketBase` e `Cloudflared`)
  deixam de fazer sentido — remover com o NSSM depois de a casa nova estar
  provada, e **não antes**.
- O `pb_data` da máquina antiga **não se apaga**: é a cópia de segurança que
  resta enquanto a nova não tiver uma semana de vida.

## Como voltar atrás

Parar o `cloudflared` na VPS, arrancar o `Cloudflared` e o
`NossaCasaPocketBase` na máquina antiga, e repor o `EXPO_PUBLIC_PB_URL`. A casa
antiga está intacta — é por isso que o passo 8 diz para não apagar nada.

⚠ O que **não** volta atrás sozinho: o que tiver sido escrito na casa nova
depois da mudança. Voltar atrás é voltar ao estado do momento da cópia.
