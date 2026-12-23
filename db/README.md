# Base de dados — Nossa Casa

O alvo é o **PocketBase**: um binário só, SQLite por dentro, com autenticação,
regras por coleção, tempo real e armazenamento de ficheiros já lá.

```
db/pocketbase/pb_migrations/       o que a casa que JÁ CORRE aplica ao arrancar
db/pocketbase/pb_hooks/            as regras que as regras de API não conseguem exprimir
db/pocketbase/criar-colecoes.mjs   a base construída do zero — a verdade do esquema
db/pocketbase/acrescentar-campos.mjs   o que mudou depois, para uma casa a andar
db/pocketbase/provar-*.mjs         as provas: tentam o que NÃO deve ser possível (~670)
db/pocketbase/aceitacao/           as histórias, de ponta a ponta pela camada da app (10)
db/postgres/                       o esquema PostgreSQL anterior, como referência
```

## Correr

```bash
./pocketbase serve --migrationsDir db/pocketbase/pb_migrations \
                   --hooksDir db/pocketbase/pb_hooks
```

⚠ **Numa base NOVA, as migrações não a constroem.** O histórico delas cria e
apaga as mesmas coleções várias vezes, e numa base vazia rebenta («Collection
name must be unique»). Uma base nova constrói-se com o `criar-colecoes.mjs`
(arranque com uma pasta de migrações VAZIA), seguido do
`criar-credenciais-agenda.mjs` e do `acrescentar-campos.mjs`. As migrações são
para a casa que já corre: aplicam-se ao arrancar, só as que faltam.

Para criar o primeiro administrador: `./pocketbase superuser upsert <email> <palavra-passe>`.

Depois, no projeto: copie `.env.example` para `.env.local` e aponte
`EXPO_PUBLIC_PB_URL` ao servidor. Sem essa variável, a app corre local como
sempre correu — a ligação é opcional, não um pré-requisito.

## As provas

Isto é o que distingue este esquema do anterior: **as regras estão provadas a
correr**, não escritas e esperadas.

```bash
node db/pocketbase/provar-regras.mjs    # 19 provas
node db/pocketbase/provar-hooks.mjs     # 12 provas
```

Cada prova tenta o que a `docs/seguranca.html` diz que não pode acontecer, e
falha se **passar**. Entre elas:

- o orçamento e as despesas estão **ausentes da resposta** a um perfil de
  criança — não escondidos na interface (§5);
- um evento privado do Tomás não chega à Rita, mas chega ao próprio (§5);
- nem um adulto edita ou apaga um movimento do cofre: a coleção não tem regra
  de update nem de delete, portanto o servidor recusa-os (INVARIANTE #2);
- uma criança não credita o próprio cofre; um adulto credita o dela;
- a mesma chave de idempotência duas vezes não duplica (§6);
- uma casa vizinha não vê nada desta;
- o PIN errado é recusado pelo servidor, e o hash nunca chega ao cliente (§3).

## Mudar o esquema — três sítios

Um campo, uma coleção ou uma regra nova nasce em **três** sítios: o
`criar-colecoes.mjs` (uma base do zero), o `acrescentar-campos.mjs` (uma casa a
andar, pela tabela `CAMPOS`, `COLECOES` ou `REGRAS`) e uma migração em
`pb_migrations/` (o que a VPS aplica). Uma escolha (`select`) que ganha valores
alarga-se no `acrescentar-campos.mjs` — só acrescenta, nunca tira.

Os acrescentos desde 30/11/2026, com as suas provas:

| O quê | Onde | Provas |
|---|---|---|
| Adiar um artigo para a próxima ida (23/12/2026) | `artigos.estado` ganha o valor `adiado` (opção A de `design/adiar-um-artigo.dc.html`): o artigo fica na lista, fora desta ida. O fecho da conta já limpa as marcas e passa o que não se comprou, por isso volta por apanhar sem mais nada. A página partilhada (`partilha-lista.pb.js`) filtra `estado != "adiado"`. Migração 1794300000; o `acrescentar-campos` só ACRESCENTA o valor à escolha | `provar-compras` (+1: grava e lê `adiado`), `provar-partilha` (+1: a página não o mostra) |
| O visual novo acompanha a pessoa (23/12/2026) | `preferencias.visual` — `novo` ou `sempre`. VAZIO é «ainda não escolheu neste servidor»: o aparelho fica com o que tinha e sobe-o uma vez. Um booleano não sabia dizer isto — o `false` de quem nunca escolheu desligava o visual de quem o tinha ligado. A regra da coleção não muda (cada um a sua linha). Migração 1794400000 | (só o campo) |
| A manutenção de um equipamento na Agenda (23/12/2026) | `eventos.equipamento` — relação única e opcional a `equipamentos`, com `cascadeDelete` (a manutenção sai com o equipamento). «Agendar manutenção» cria um EVENTO ligado ao equipamento, que entra na Agenda e na Google Calendar, e a ficha lê a manutenção dele. Ancorada à casa: ao criar pelo campo, ao alterar pelo CORPO (`@request.body.equipamento.casa`). Acrescenta-se no `criar-colecoes.mjs` no mesmo `update` do `eventos.episodio`, porque os `equipamentos` nascem depois dos `eventos`; na lista `NOSSAS` os `eventos` já se apagam antes dos `equipamentos`. Migração 1794200000, ensaiada numa cópia: só a migração e só o `acrescentar-campos` dão o mesmo campo e as mesmas duas regras, letra a letra; a segunda corrida do `acrescentar-campos` não tem nada a fazer | `provar-relacoes-ancoradas` (+2 ataques: ao criar e ao alterar; sem a âncora, falham 3), `provar-agenda-e-tarefas` (+1: o equipamento sai e a revisão sai com ele) |
| Os aniversários e os contactos da casa, e o contacto de um equipamento (21/12/2026) | `aniversarios` — `nome` (≤ 80), `dia` (1–31) e `mes` (1–12) obrigatórios e inteiros, `ano` opcional (1900–2100, inteiro; sem ele a app não diz a idade), `avisar` (relação múltipla a `membros`, até 20), `dias_antes` (0–30, inteiro), `visibilidade` obrigatória — `casa` ou `adultos` — e `por`. Não são eventos: repetem-se todos os anos sem ninguém os escrever outra vez. ⚠ A criança lê os `casa` e NÃO recebe os `adultos` — nem pela lista, nem pelo id, nem pelo filtro (INVARIANTE #3); só os adultos criam, alteram e apagam. Âncoras: `avisar` com o `=` de uma relação múltipla, que o exige de CADA pessoa da lista (`?=` bastava-se com uma) — uma pessoa de fora misturada com as de cá é recusada; `por` é QUEM ESCREVE (`por = @request.auth.id`), portanto obrigatório ao criar; na alteração, os dois pelo CORPO, e o corpo não muda a `casa`. Medido: o `avisar+` (acrescentar sem mandar a lista) também passa pela âncora do corpo. `contactos` — `nome` (≤ 80, obrigatório), `papel` (≤ 80), `telefone` (≤ 30), `email` (≤ 120), `grupo` (`Saúde`, `Escola`, `Casa`, `Família`, `Outros`, com os acentos) e `por` (ancorado como nos `produtos`). ⚠ SÓ os adultos, em todas as operações: a criança não lê nem uma linha — são telefones e e-mails de terceiros. `equipamentos.contacto` — relação única e opcional a `contactos`, ancorada à casa: ao criar pelo campo, ao alterar pelo CORPO (`@request.body.contacto.casa`); uma adulta de outra casa não aponta o equipamento dela para um contacto desta, nem esta para um dela. Os `contactos` criam-se ANTES dos `equipamentos` no `criar-colecoes.mjs` e apagam-se DEPOIS deles (lista `NOSSAS`). As duas coleções entram no «Começar de Zero» pelo nome (os equipamentos já saíam antes). Migração 1793900000, ensaiada sobre uma base do guião anterior: só a migração, e só o `acrescentar-campos`, cada um contra uma base do zero — 0 diferenças nos dois, campo a campo e regra a regra (51 coleções, 337 campos) | `provar-aniversarios-e-contactos` (53), `provar-relacoes-ancoradas` (+4 ataques: `aniversarios.avisar`, `aniversarios.por`, `contactos.por`, `equipamentos.contacto`), `provar-limpar-casa` |
| Os produtos da casa e os preços observados (21/12/2026) | `produtos` — o catálogo contra o qual se reconhecem as linhas de uma fatura de supermercado: `nome` (único por casa, índice `(casa, nome)`), `corredor` pelo NOME (não uma relação: apagar um corredor não leva o produto), `ignorar` (o texto que não é produto, «SACO REUTILIZAVEL») e `lidos` `[{ nif, texto }]` em JSON — como cada loja o escreve no talão (desde 22/12/2026 também `{ nif: '', texto, junto: true }`, o nome de um artigo que a casa juntou a este — sem campo novo); `por` opcional e ancorado, na alteração pelo CORPO, e o corpo não muda a `casa`. `precos` — um artigo, uma loja, um dia (`AAAA-MM-DD` em texto, sem fuso), um `valor` (≥ 0,01), e opcionalmente a `quantidade` e a `unidade` para o preço à unidade; `origem` `fatura` ou `compras`. Viviam só na memória de cada telefone, e cada um comparava lojas com o que ELE tinha visto; passam ao servidor para a casa inteira. São observações ADITIVAS (INVARIANTE #2): `updateRule` a `null`, nem quem escreveu altera — um preço novo é uma linha nova; o índice único `(casa, artigo, loja, dia, valor)` faz de chave de idempotência, e a mesma fatura lida duas vezes não duplica. ⚠ As duas são só dos ADULTOS, a leitura incluída: preços e compras são orçamento, e nada disso chega ao aparelho da criança (INVARIANTE #3). Entram no «Começar de Zero» pelo nome; migração 1793800000, ensaiada num descartável (apagadas as duas e recriadas só pela migração): 0 diferenças, campo a campo e regra a regra, e o `acrescentar-campos` sem nada a mudar. **22/12/2026, a lista que sugere:** `produtos.ritmo` (seleção `cada-ida`, `semanal`, `quinzenal`, `mensal`, `pedido`) e `produtos.ainda_ha_em` (`AAAA-MM-DD`); a última compra NÃO se guarda, calcula-se. Migração 1794000000, ensaiada num descartável construído pelo `criar-colecoes` anterior: as três provas novas falham antes (o campo era ignorado em silêncio) e passam depois, e o `acrescentar-campos` fica sem nada a acrescentar. **22/12/2026, arrumar os artigos da casa:** `produtos.fora_em` (`AAAA-MM-DD`), o dia em que o artigo se tirou dos artigos da casa — um dia e não um sim/não, porque o artigo volta sozinho com uma compra depois dele. Migração 1794100000, ensaiada da mesma maneira: as duas provas novas falham antes e passam depois (40 de 40), e o `acrescentar-campos` sem nada a acrescentar | `provar-produtos-e-precos`, `provar-relacoes-ancoradas`, `provar-limpar-casa` |
| O calendário escolar de cada ano letivo (21/12/2026) | `anos_letivos` (um por ano e por casa, índice único `(casa, ano)`; `ano` em `AAAA/AA`; o início e as três interrupções em texto `AAAA-MM-DD` — dias do calendário, sem fuso —, vazios enquanto o despacho não sai, porque o PocketBase não aplica o `pattern` a um texto vazio não obrigatório; `fim_aulas` `{ criança: dia }` e `outros` `[{ nome, de, ate }]` em JSON; `por` opcional e ancorado). As crianças LEEM (veem as férias na Agenda); só os adultos escrevem e apagam. ⚠ Na `updateRule` o `por` ancora-se pelo CORPO (`@request.body.por.casa`): os campos simples de uma regra de alteração são os da linha GUARDADA, e com `por.casa` a Rita punha a vizinha a assinar — medido, a prova morde. O corpo não muda a `casa`. Entra no «Começar de Zero» pelo nome; migração 1793600000, ensaiada sobre uma base do guião anterior (só a migração, e só o `acrescentar-campos`): 0 diferenças contra uma base do zero, campo a campo e regra a regra | `provar-anos-letivos`, `provar-relacoes-ancoradas`, `provar-limpar-casa` |
| A fatura pelo código QR, o dossier do IRS e as camadas da agenda (21/12/2026) | `despesas.nif_emitente/nif_adquirente/atcud/iva/data_fatura/categoria_irs/pessoa_irs` (a `createRule` ganha `pessoa_irs.casa`); `nifs_membros` (um NIF de nove algarismos por membro; dado pessoal, a criança não lê nada, e ao alterar o corpo não muda a `casa` nem o `membro`); `irs_confirmadas` (a fatura confirmada à mão no e-Fatura, uma por despesa, assinada por quem confirma); `preferencias.agenda_camadas`; as duas coleções entram no «Começar de Zero» pelo nome; migração 1793500000, ensaiada sobre uma base do guião anterior: 0 diferenças, regra a regra, contra uma base do zero | `provar-irs`, `provar-relacoes-ancoradas`, `provar-limpar-casa` |
| Ficheiros protegidos (anexos, contratos, faturas, fotos) | `fich(…, protected)`, migração 1792400000 | `provar-anexo-sobe`, `provar-contratos` |
| Bloqueio do PIN por conta | `pb_hooks/bloqueio-de-tentativas.pb.js` | `provar-bloqueio-de-tentativas` |
| «Começar de Zero» com todos os administradores — e, desde 23/12/2026 (1.46.0), cada um no SEU telemóvel: `GET /api/casa/limpar` (o pedido em curso: quem pediu, quem confirmou, quem falta, até quando, e como acabou o último), `POST /api/casa/limpar/recusar` (recusa, ou cancela se for quem pediu) e `?pedido=<desde>` na confirmação, que recusa confirmar um pedido que já acabou em vez de abrir um novo. Só administradores, só da sua casa. Sem campos novos: vive no `$app.store()` como antes | `pb_hooks/limpar-casa.pb.js` | `provar-limpar-casa` (27, 9 delas do pedido) |
| A ficha de saúde partilhada | `partilhas_saude`, leitura das 7 coleções, migração 1792500000 | `provar-partilha-saude` |
| «Só eu» nas tarefas e nos artigos | `tarefas.autor/visibilidade`, regras, migração 1792600000 | `provar-so-eu` |
| O texto lido dos documentos (14/12/2026) | `textos` (JSON, pelo nome do ficheiro) e `ler_pendente` em `equipamentos`, `contratos` e `anexos`; `pb_hooks/ler-texto.pb.js` (marca no pedido, lê de minuto a minuto com `pdftotext`/Tesseract, repõe o que o cliente mandar); migração 1793300000 | `provar-texto-lido` |
| O PDF com texto (14/12/2026) | `pdfs_com_texto` (ficheiros, protegido, até 10 de 20 MB) e `pdfs_texto` (JSON: documento → PDF) nas mesmas três coleções; o hook escreve-o na mesma leitura (`tesseract … txt pdf`, páginas juntas com o `pdfunite`), repõe o que o cliente mandar, e tira-o quando o texto de que nasceu sai; migração 1793400000. A leitura usa `--psm 1` (o Tesseract deteta a orientação da folha) e imagens até 2000 px, desde a 1.27.3. Desde a 1.27.0 a app faz o seu PDF, no molde da ficha médica, e o hook deixou de o gerar (`tesseract … txt` só, sem `pdfunite`): os dois campos ficam, vazios, e o `marcar` continua a não deixar o cliente escrevê-los | `provar-texto-lido` |
| Passos, notas e «Escolher» quem vê (10/12/2026) | `tarefas.passos/notas/ve`, visibilidade «escolher», regras de `tarefas` e `tarefas_feitas`, migração 1793200000 | `provar-escolher-quem-ve` |
| O arquivo das tarefas | `tarefas.arquivada_em/fora_do_arquivo`, migração 1792700000 | `provar-arquivo-tarefas` |
| Os avisos das tarefas | `preferencias.avisos_tarefas`, migração 1792800000 | (só o campo) |
| O nome de cada fotografia (08/12/2026) | `equipamentos.etiquetas` — JSON, `foto` ou o nome do ficheiro → o nome; migração 1793100000 | ensaio numa cópia da base da casa: o campo nasce, os nomes guardam-se e leem-se |
| Mais fotografias num equipamento (06/12/2026) | `equipamentos.fotos` — ficheiro, até 6, protegido; migrações 1792900000 (criar, com 12) e 1793000000 (baixar a 6) | ensaio numa cópia da base da casa (abaixo) |

⚠ **O `equipamentos.fotos` não tem prova de servidor própria.** Não traz regra nova — vale a
do equipamento (adultos da casa) —, e a migração foi ensaiada a 06/12/2026 numa CÓPIA da base
da casa, sem hooks, na porta 8098: o campo nasce protegido, o `fotos+` junta sem substituir, o
`fotos-` tira só a indicada, e sem token o ficheiro não abre (404). A bateria completa
(`provar-tudo`) não correu contra um descartável nesta mudança, nem se comparou o esquema regra a
regra. Do lado da app, `__tests__/mais-fotografias-do-equipamento.test.js` confere os três sítios.

## Provar sem tocar na casa

As provas e as histórias criam e apagam casas — **nunca contra a casa a
sério**. A receita que se usa desde 30/11/2026:

1. Na VPS, um PocketBase descartável noutra porta (8097) e noutra pasta, com o
   mesmo executável e os hooks a provar, e uma pasta de migrações **vazia**;
   guardar o PID. ⚠ Com `--automigrate=false`: sem ele, o `serve` ESCREVE na
   pasta de migrações um ficheiro por cada mudança de coleção que os guiões
   fazem (148 numa construção do zero, medido a 21/12/2026), e o descartável
   seguinte que use a mesma pasta rebenta a aplicá-los.
2. Um túnel `ssh -N -L 8097:127.0.0.1:8097 root@<vps>`.
3. Com `PB_URL=http://127.0.0.1:8097` e o superutilizador do descartável:
   `criar-colecoes.mjs`, `criar-credenciais-agenda.mjs`, `acrescentar-campos.mjs`,
   `provar-tudo.mjs` e `aceitacao/correr.mjs`. As 3 provas da agenda falham ali
   por falta de credenciais Google — é ambiente.
4. Antes de aplicar uma migração à casa: ensaiá-la numa CÓPIA da base da casa
   (cópia com a API de backup do SQLite), noutra porta, e comparar o esquema
   resultante com o do descartável, regra a regra — tem de dar 0 diferenças.
5. Parar pelo PID (nunca por filtro de nome), apagar as pastas, fechar o túnel.

Os scripts recusam qualquer endereço que não seja local, salvo `PB_REMOTO=1`
(`ambiente.mjs`): sem `PB_URL`, o `.env.local` mandava-os para a casa a sério.

## A casa de simulação

`npm run simular:casa` cria uma casa cheia e difícil — cinco membros, oito
corredores, três meses de despesas, títulos longos, anexos — para se percorrer
a app à procura de ecrãs que rebentem. **Não é auto-suficiente**: não arranca
servidor nenhum nem constrói a base. Espera as duas coisas já feitas, no
servidor de simulação (8096), e sai com código 2 se lhe apontarem a porta da
casa a sério (8095).

```bash
# 1. um servidor só para a simulação, com dados à parte
./pocketbase.exe serve --http=127.0.0.1:8096 --dir .simulacao/pb_data \
    --migrationsDir db/pocketbase/pb_migrations \
    --hooksDir db/pocketbase/pb_hooks

# 2. o superutilizador — os scripts autenticam-se com ele, e numa base
#    acabada de nascer ele ainda não existe
./pocketbase.exe superuser upsert admin@nossacasa.local <PB_ADMIN_PASS> \
    --dir .simulacao/pb_data

# 3. as coleções, e só então a casa
PB_URL=http://127.0.0.1:8096 npm run db:colecoes
PB_URL=http://127.0.0.1:8096 npm run simular:casa
```

`PB_ADMIN`, `PB_ADMIN_PASS` e `PB_URL` saem do `.env.local` pelo
`db/pocketbase/ambiente.mjs`, com o ambiente a ganhar ao ficheiro — daí o
prefixo `PB_URL=` na linha, que é o que desvia os scripts da casa a sério.

⚠ **É esse prefixo que separa a simulação da casa — e já não é ele sozinho.** O
`simular-casa.mjs` recusa pela PORTA: apontado à 8095, sai com o código 2. O
`criar-colecoes.mjs` não olha para a porta, olha para o NOME da casa que está do
outro lado. Um `npm run db:colecoes` sem o `PB_URL` à frente, com o `.env.local`
a apontar à casa, não a perde: preserva `casas`, `membros`, a
`credenciais_agenda` e toda a coleção com linhas, recria as vazias e aplica as
regras. O que a perderia é a reconstrução total — e essa pede-se escrevendo o
nome exacto da casa a destruir, `PB_RECRIAR="Madeira"`. Um valor que não bate
certo com nenhuma casa do servidor é RECUSADO, com o código 2 e sem apagar nada:
o «1» de antes escrevia-se igual para a simulação e para a casa a sério.
Confira à mesma o endereço antes do Enter.

Três coisas que já custaram tempo:

**As migrações não constroem a base do zero.** O `pb_migrations/` é um
instantâneo do esquema, não uma história — aplicá-lo a uma pasta de dados vazia
pára logo na primeira, com «failed to apply migration
`1788620964_created_acertos.js`: … Collection name must be unique (case
insensitive)». O caminho deste projeto é o `db:colecoes`; as migrações servem
um servidor que já tem a base.

**A app não entra na casa simulada.** Correr o Expo numa segunda porta a apontar
à 8096 mostra o ecrã de entrada, mas o «Continuar com Google» não leva a lado
nenhum: aquele servidor não tem a Google configurada (é o `db:google`, e exige
credenciais reais), e o ecrã cai no «Escolher uma conta» — que é a lista das
sementes locais (`rita.bengui@gmail.com`), não os membros simulados
(`rita@simulacao.pt`). Para ver uma casa grande na interface sem tocar na casa
a sério, o caminho curto é escrever o estado local dessa origem: a chave
`nossa-casa/v1` do `localStorage`, com as `seccoesDaCasa` e os `iconesDeSeccao`
que se quer experimentar.

**A simulação prova o `criar-colecoes.mjs`.** É o único sítio onde esse ficheiro
corre de verdade, e foi assim que se apanhou o sétimo caso do par de sítios —
coleções que ele criava e não constavam da lista `NOSSAS`, a fazerem a segunda
corrida parar em «Collection name must be unique». O guarda que o fixou é
`__tests__/a-casa-simulada-apanhou.test.js`.

## Três decisões que valem explicação

**O PIN é a palavra-passe da criança.** `membros` é uma coleção de
autenticação, e o PocketBase já faz hash com bcrypt e verifica no servidor. É
exatamente o que a §3.2 exige — função lenta, com sal, verificada no servidor —
sem escrever criptografia nenhuma. Foi a razão principal para o esquema
PostgreSQL, que precisava de `crypt()` e de uma função à mão, ficar para trás.

E é no servidor que a criança **entra** (`authWithPassword` por `login`, desde
09/09/2026 — antes comparava um resumo local), que se sabe se ela **tem PIN**
(`membros.pin_definido`, posto a verdadeiro pelo hook quando a palavra-passe
entra e pela rota do PIN), e que ela o **muda** sabendo o atual
(`POST /api/casa/pin/proprio`, `pb_hooks/pin.pb.js`). A reposição sem o atual
continua a ser só de quem administra (`POST /api/casa/pin`). O resumo local
do cliente serve a entrada sem servidor e mais nada.

**As crianças entram por `login`, não por e-mail.** O campo de identidade tem de
ser único em toda a coleção, e `nome` não pode ser: duas casas podem ter um Léo.
O `login` é um identificador interno, `casa_nome`. As crianças continuam sem
e-mail nem conta própria, como a §8 pede — há um hook que recusa uma criança com
e-mail.

**O mínimo da palavra-passe é 4, e um hook obriga os adultos a 10.** Quatro
dígitos são precisos para o PIN, mas deixar um adulto proteger a casa com
«1234» seria uma fraqueza a sério. As regras de API não olham para o valor da
palavra-passe; por isso esta regra vive num hook.

**Uma despesa corrige-se anulando, e a anulação tem duas metades.** A coleção
`despesas` não tem `updateRule` nem `deleteRule`. Corrigir é escrever uma MARCA
(`anula_id` = o id da despesa, `idem_key` = `anula:<id>`) e, se for o caso, uma
cópia corrigida (o «Não dividir» da 1.57.0: `sem-meias:<id>`, igual mas sem
`divide_meias`; a folha «Despesa» da 1.59.0: `corrige:<id>`, com os campos que a
pessoa mudou). Apagar é só a marca. Contam as linhas que não são marca **nem** foram anuladas — o
esquema PostgreSQL de referência já o dizia (`not exists (… x.anula_id = d.id)`),
e o cliente só tirava as marcas até 23/12/2026. No cliente a regra vive em
`src/despesas-que-contam.js`. As vistas `v_envelope_gasto` e `v_acerto_saldo`
tiram as duas metades desde a 1.59.0 (`criar-colecoes.mjs` e a migração
`1794500000_vistas_sem_anuladas.js`, os dois sítios) — ⚠ e só por uma marca da
MESMA casa (`x.casa = d.casa`): o `anula_id` é texto e não uma relação, e uma
adulta de outra casa podia escrever na casa dela uma marca a apontar para uma
despesa desta. No cliente isto não acontece porque a leitura só traz linhas da
casa. Dois telemóveis a corrigir a mesma despesa com valores diferentes colidem
na chave `corrige:<id>`, e o segundo recebe um erro dito, não um «guardado»
com a correção do primeiro. Provas: `provar-corrigir-despesas.mjs` (13).

## O que ficou de fora

**A saúde.** `episodios_saude` e `anexos` não existem nestas coleções. O
`CLAUDE.md` põe-nas atrás da conformidade RGPD, e a última secção do
`db/postgres/README.md` lista os cinco pontos a resolver antes da primeira
linha gravada. São dados clínicos de menores.

O PocketBase melhora um deles por construção: sendo um binário auto-alojado, a
**região de alojamento** deixa de ser uma escolha de fornecedor e passa a ser
onde puser a máquina.
