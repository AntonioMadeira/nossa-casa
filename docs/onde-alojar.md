# Onde alojar a casa

> Escrito a 01/10/2026, **depois** de a decisão estar tomada e a máquina
> comprada. O `docs/mudar-de-maquina.md` citava este ficheiro desde 28/09 e ele
> **não existia** — uma hiperligação para um ficheiro que não está no disco
> lê-se como «isto foi pensado e está documentado», e era o contrário disso.
>
> **Decisão: Amen (`www.amen.pt`), onde já estavam o domínio e agora o
> alojamento.**

## O que a casa precisa de uma máquina

Pouco, e é esse o ponto de partida. A casa é:

- **um binário.** O PocketBase 0.40.1, escrito em Go, com o SQLite **embutido**.
  Não há motor de base de dados a instalar, não há serviço de base de dados a
  administrar, não há versão de motor a acertar entre as duas máquinas. A pasta
  `pb_data` **é** a base de dados.
- **sem Node, sem PHP, sem servidor web.** A app corre nos telemóveis; o
  servidor só responde à API.
- **pequena.** O `data.db` tem ~900 KB. A pasta `storage`, com as fotografias
  dos exames, é a parte que cresce.
- **com quatro utilizadores.** Dois adultos e duas crianças, numa casa.

Daí sai o que NÃO é preciso comprar, e que é metade do que um fornecedor
oferece: painel de controlo (cPanel, Plesk), certificado TLS, base de dados
gerida, serviço de correio, segundo domínio.

## Porque é que é uma VPS, e não alojamento partilhado

Alojamento partilhado corre PHP num servidor web de outra pessoa. Não corre um
binário Go permanente, não deixa abrir um processo que fica a escutar, e não
deixa correr o `cloudflared`. Nada do que esta casa é cabe lá.

Uma VPS é a coisa mais pequena que serve: uma máquina Linux onde se pode pôr um
processo a correr e deixá-lo.

## Porque é que o túnel muda a conta toda

A arquitectura escolhida — o `cloudflared` a fazer uma ligação de **saída** para
a Cloudflare — tira requisitos ao fornecedor em vez de lhos acrescentar:

| | |
|---|---|
| IP fixo | **não é preciso** — o túnel é de saída |
| Certificado TLS | **não é preciso** — é da Cloudflare |
| Portas abertas para a app | **nenhuma** |
| Firewall configurável do fornecedor | **indiferente** |
| Largura de banda de entrada | **indiferente** |

O que **é** preciso: que a máquina possa abrir ligações de saída em 443 (e, de
preferência, UDP 7844 para o QUIC — sem ele o `cloudflared` funciona na mesma,
em HTTP/2, mas pior). Qualquer VPS o permite.

⚠ **E que os servidores de nomes de `anossacasa.app` continuem na Cloudflare.**
Medido a 01/10/2026: `drew.ns.cloudflare.com` e `raegan.ns.cloudflare.com`. O
domínio está **registado na Amen** e isso é indiferente — o que faz o túnel
funcionar é a delegação. Apontar os NS de volta para a Amen matava-o.

## O que ainda não está confirmado, e devia estar

⚠ **Nada do que se segue foi verificado na fonte.** Os números de 28/09/2026
(«VPS XS, 1 GB, 1 vCPU, 25 GB NVMe, backups incluídos, ~4 €/mês +IVA») foram
apurados uma vez e **nunca reconfirmados**; uma tentativa de os reconfirmar a
01/10 falhou — os cinco apuradores morreram sem devolver nada, e um resultado
vazio não quer dizer «confirmado». Ficam como estão, por escrito, para que
ninguém os tome por medidos.

A fazer, por ordem de importância:

- [x] **Em que país fica a máquina?** ✅ **Países Baixos.** Medido a 01/10/2026,
      do registo da RIPE para o endereço da máquina:

      ```
      TRANSIP-NL-VPS-POD0-RTM0-CUSTOMERS
      country: NL
      <...>.colo.transip.net
      ```

      O ferro é da **TransIP**, provavelmente em Roterdão (o `RTM0` do nome).
      A Amen e a TransIP são do mesmo grupo — team.blue —, e é por isso que a
      marca é portuguesa e a máquina não é.

      ⚠ **Vale a pena estar escrito:** ele pediu um fornecedor **português**, e
      o que comprou é alojamento **holandês com factura portuguesa**. Para a
      decisão tomada não muda nada — os Países Baixos são UE, não há
      transferência para país terceiro —, mas o disco onde ficam as fichas do
      Léo e da Mia está sob lei neerlandesa, e não portuguesa. Já não é preciso
      perguntar à Amen; está medido. *(O contrato de subcontratação não se faz:
      decisão do dono da casa, 30/09/2026 — «o RGPD é preocupação minha».)*
- [x] **Que imagem de sistema?** ✅ **Ubuntu 22.04 LTS.** É o que o
      `scripts/instalar-no-servidor.sh` espera; ele próprio recusa arrancar fora
      de Debian/Ubuntu, com a razão escrita.
- [x] **A máquina já tem Webmin.** ⚠ E, medido a 01/10/2026 de fora, a porta
      **10000 estava aberta para a internet**, a servir o formulário de entrada.
      O Webmin corre como **root**. O guião passou a prendê-lo a `127.0.0.1` e
      a abri-lo pelo túnel de SSH, como o painel do PocketBase — ver o §2 do
      `docs/mudar-de-maquina.md`.
- [ ] **É KVM ou contentor?** Num contentor (OpenVZ/LXC) as opções de contenção
      da unidade do `systemd` — `ProtectSystem=strict`, `PrivateDevices`,
      `PrivateTmp` — podem falhar ou ser ignoradas. O
      `scripts/instalar-no-servidor.sh` corre um `systemd-analyze verify` e
      **imprime** os reparos; é aí que se vê.
- [ ] **Há swap?** Em 1 GB sem swap, um `apt upgrade` num dia mau mata o
      processo com mais memória — que é a casa. O guião cria 1 GB de swap se não
      houver.
- [ ] **Os backups: o que são?** Instantâneo do disco ou cópia de ficheiros? De
      quantos em quantos dias, quantos se guardam, e restaura-se sozinho ou
      pede-se? *(Seja qual for a resposta, o `§11` do plano de mudança manda
      ligar as cópias do próprio PocketBase e puxá-las para fora da VPS: um
      instantâneo do disco de um SQLite a ser escrito pode sair rasgado, e um
      backup que vive em casa do fornecedor não protege do dia em que o problema
      é a conta.)*
- [ ] **Há consola de emergência no painel?** É o que resta no dia em que o SSH
      ficar de fora — e o passo 0 do guião mexe no `sshd_config`.

## O que se perde ao sair da máquina de casa

Vale a pena estar escrito, porque foi um custo aceite e não um detalhe:

- **A saúde deixa de estar só em casa.** Até 29/09/2026 a app só sincronizava
  dados clínicos para um servidor dentro da rede de casa, e o endereço é que
  decidia. A mudança teria desligado isso em silêncio. Decidiu-se o contrário —
  ver `src/endereco.js` e a secção «A saúde vai com a casa» do plano.
- **O disco não é cifrado.** O fornecedor consegue ler o `data.db` e as
  fotografias dos exames em repouso.
- **Passa a haver uma porta aberta na internet: o SSH.** Na máquina de casa não
  havia nenhuma.

O que se ganha: a casa deixa de depender de um computador de trabalho estar
ligado, acordado e fora da rede da empresa — que é o que a torna inútil hoje
sempre que ele fecha a tampa.
