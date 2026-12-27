# Funcionalidades — especificação completa

Este documento existe para responder a uma pergunta: **o que acontece quando se toca em cada
coisa.** As medidas estão em `especificacao-ecras.md`, as imagens em `referencia/`. Aqui está o
comportamento.

Escrito a partir do protótipo (`design/Nossa Casa App.dc.html`). Quando houver dúvida, o
protótipo decide — abra-o e experimente.

---

# 1. Modelo de estado

## 1.1 Persistido — os dados da casa

Uma chave versionada. No protótipo é `localStorage['nossa-casa/v1']`; em produção é o Supabase
com cópia local. O formato é `{ v: 1, savedAt: ISO, ...dados }` — se `v` não corresponder, a
app ignora o guardado e arranca na demonstração, em vez de quebrar com um formato antigo.

| Chave | Forma | O que guarda |
|---|---|---|
| `done` | `{taskId: bool}` | Tarefas concluídas |
| `pending` | `{taskId: bool}` | Marcadas pela criança, à espera de confirmação |
| `doneAt` | `{taskId: dayKey}` | Dia em que foi concluída (para as recorrentes reaparecerem) |
| `urg` | `{taskId: 0\|1\|2}` | Urgência: 0 urgente, 1 normal, 2 sem pressa |
| `due` | `{taskId: {key, time}}` | Prazo |
| `rotate` | `{taskId: bool}` | O interruptor ANTIGO da rotação, só deste aparelho (até 1.30.1); lê-se como uma rotação que começou na semana passada. A rotação vive agora na tarefa (`rodaDesde`, no servidor `tarefas.roda_desde`) |
| `taskOrder` | `[taskId]` | Ordem manual dentro de cada grupo de urgência |
| `newTasks` | `[obj]` | Tarefas criadas pelo utilizador |
| `taskEdits` | `{taskId: patch}` | Alterações a tarefas de origem |
| `taskGone` | `{taskId: bool}` | Removidas |
| `status` | `{itemId: 'open'\|'done'\|'skip'}` | Estado de cada artigo na loja |
| `newItems`, `itemGone`, `itemOrder` | | Artigos criados / removidos / ordenados |
| `registered` | número | Total das compras fechadas este mês |
| `compras` | `[obj]` | Histórico — as idas do último ano (até 120; o ecrã mostra as 10 mais recentes) |
| `shopPlan` | `{who, key, time, loja}` | Quem vai às compras, quando, onde |
| `lojas` | `[string]` | Supermercados |
| `envMove` | `{envName: delta}` | Movimentos entre envelopes (aditivo) |
| `monthLimits` | `{envName: valor}` | Limites do mês corrente |
| `monthName`, `monthZero` | | Mês aberto e se os gastos foram reiniciados |
| `renda` | número | Rendimento mensal previsto |
| `despesas` | `[obj]` | Despesas registadas à mão |
| `settled` | bool | Contas entre os adultos acertadas |
| `settleLog` | `[obj]` | Pagamentos parciais (aditivo) |
| `vault` | `{criança: saldo}` | Cofres — **sempre a soma dos movimentos** |
| `paidPts` | `{criança: pontos}` | Pontos já pagos |
| `extraLog` | `{criança: [mov]}` | Bónus e retiradas |
| `ptValue`, `payDay`, `splitHalf` | | Valor do ponto, dia de pagamento, divisão |
| `newEquip`, `equipGone`, `equipEdits` | | Equipamentos |
| `cats` | `[string]` | Categorias de equipamento |
| `saude` | `{membro: [episódio]}` | Fichas de saúde |
| `especialidades` | `[string]` | Especialidades médicas |
| `added`, `eventGone`, `eventEdits` | | Eventos da agenda |
| `importDone` | `{membro: bool}` | Sugestões do Calendar já tratadas |
| `roles` | `{membro: 'admin'\|'adulto'\|'crianca'}` | Papéis |
| `pins` | `{criança: '1234'}` | PIN — **sem valor de fábrica** |
| `schemeByUser` | `{userIdx: n}` | Esquema de cor por perfil |
| `themeByUser` | `{userIdx: 'claro'\|'escuro'\|'sistema'}` | Aspeto por perfil |
| `notif` | `{digest, hour, lead}` | Avisos |
| `registo` | `[obj]` | Histórico de tudo o que mudou |
| `docSeen` | `{versão: bool}` | Versões da documentação já vistas |
| `setupDone` | bool | Arranque de casa nova concluído |
| `clearedSeeds` | bool | Casa começada de zero |

## 1.2 Transitório — nunca persistido

Separador ativo, folha aberta, diálogo de confirmação, rascunhos a meio, filtro, entrada de PIN,
passo da loja, equipamento selecionado, recibos de exportação, mês do calendário, campo numérico
em edição. **Abrir a app não a devolve a meio de uma folha.**

## 1.3 Regra que governa tudo

**Saldos nunca são campos escritos.** Cofres, envelopes, pontos e acerto de contas são somas de
movimentos. Escrever `saldo = X` é o erro que faz dois telefones anularem-se — e é a diferença
entre perder e não perder dinheiro. Ver `src/store.jsx`.

---

# 2. Valores derivados

Calculados a cada render, nunca guardados. Estão em `renderVals()` no protótipo e em
`src/store.jsx` no projeto.

## 2.1 Dinheiro

```
orçamento      = soma dos limites dos envelopes (ou 2400 por omissão)
gasto          = (monthZero ? 0 : 1687,40) + registered + soma(despesas)
disponível     = orçamento − gasto
envelope.usado = base + despesas nesse envelope (+ registered, na Mercearia)
envelope.limite= monthLimits[nome] + envMove[nome]
envelope.livre = limite − usado
aperta         = usado / limite >= 0,94   → aviso amarelo + ação Reforçar
```

**Mover dinheiro:** retira ao limite de um envelope e acrescenta ao de outro. Não sai dinheiro da
conta. O valor máximo é o livre do envelope de origem; acima disso o botão fica cinza e diz
*Valor Indisponível*. A pré-visualização nomeia os dois limites resultantes.

**Acerto de contas:** `deve = 86,50 − soma(settleLog)`. Pagamento parcial é permitido (Tudo,
Metade, ou valor à escolha) e o resto continua a dever-se. Casa nova começa a zero e o cartão diz
*Está tudo acertado*.

**Deixar de dividir (1.57.0).** A folha *Acertar Contas* lista as despesas partilhadas do mês
(descrição ou envelope · valor; dia · quem pagou), cada uma com *Não dividir*. Depois de confirmar,
a despesa continua no envelope e no gasto do mês, e sai do acerto. Uma despesa não se edita no
servidor: ANULA a linha (uma marca com `anula_id`, chave `anula:<id>`) e recria-a sem
`divide_meias` (chave `sem-meias:<id>`). Uma despesa acabada de registar procura-se pela chave que o
aparelho lhe deu; se ainda não subiu, a folha diz «A despesa ainda não chegou ao servidor». O
botão *Acertar Contas* abre também com tudo acertado quando há despesas partilhadas. E a anulação
passou a valer inteira: as anuladas saem do gasto, dos envelopes, das contas fixas, do acerto, do
extrato e do IRS (`src/despesas-que-contam.js`, o único ficheiro que lê o `anula_id`).

**Corrigir e apagar uma despesa (1.59.0).** Toca-se numa despesa no *Extrato do mês* (só as
despesas; cofres, metas, acertos e o rendimento não se tocam) ou numa fatura no *IRS do ano* (a
linha ao lado da caixa do e-Fatura; só as que vieram do servidor). Abre a folha *Despesa*: valor,
descrição, envelope, quem pagou e *Dividir a meias*, com *Guardar alterações* no rodapé e *Apagar
despesa* em baixo. Guardar anula a linha e recria-a com os valores novos, no mesmo dia e com os
campos da fatura iguais (chave `corrige:<id>`); apagar escreve só a anulação. Nenhum total se
escreve: a casa relê-se a seguir. **A pergunta do e-Fatura**, só nas faturas lidas pelo código
(com NIF do emitente): antes de guardar ou de apagar, *Já registou no e-Fatura?* — «Verifique se
já registou esta fatura no e-Fatura. Caso contrário, os valores apresentados poderão não estar
corretos.» Uma despesa lançada à mão corrige-se sem pergunta; apagá-la pede *Apagar a despesa?*,
que diz o que sai (o envelope, o gasto do mês e, se for a meias, a conta entre os dois). **O aviso
fixo**, no topo do *IRS do ano*, antes do ano e de qualquer número: «Estes valores podem não
estar corretos: confirme-os no e-Fatura, que é onde contam.» Sem servidor não há linhas, e nada
se corrige.

## 2.2 Semanada

```
pontos(criança)   = base + soma(pontos das tarefas concluídas dela)
por pagar         = pontos − paidPts[criança]
valor por pagar   = por pagar × ptValue
pagar semanada    → vault += valor · paidPts = pontos · movimento no extraLog
```

`ptValue` é livre entre 0,01 e 5,00 €, com passo de 0,05 no −/+. `payDay` é qualquer dia da
semana. Ambos só o administrador altera.

## 2.3 Tarefas

**Três estados:** por fazer → (criança marca) a confirmar → (adulto confirma) concluída. Um adulto
que toque numa tarefa por fazer conclui-a diretamente. **Os pontos só contam quando confirmada.**

**Recorrência:** uma tarefa recorrente concluída mostra *"feita hoje · volta amanhã"* e reaparece
por fazer no dia seguinte (compara `doneAt` com o dia atual). As pontuais ficam concluídas.

**Ordem:** por urgência (0, 1, 2), e dentro do grupo por `taskOrder`. Os números renumeram-se
1, 2, 3… dentro de cada grupo. **Mudar a urgência move a tarefa e renumera.**

**Rotação:** com `rotate` ligado, alterna entre Léo e Mia conforme a paridade da semana do ano.

**Troca entre irmãos** (12/09/2026): na app da criança, «Propor uma troca» escolhe uma tarefa sua e
uma do irmão (as feitas, as «a confirmar» e as já numa troca não entram); o irmão vê a proposta
em «Trocas» e aceita ou recusa; quem propôs pode retirar. Aceite, a tarefa fica com quem a troca
diz — a atribuição é DERIVADA no `allTasks`, como a rotação, e a linha diz «Troca com o Léo · só
hoje»; os pontos são de quem a faz. Vale só para o dia: à meia-noite cada tarefa volta a quem era,
sem nada para desfazer. Os adultos veem a troca no «Precisa de Si» e anulam em «Trocas de Hoje».
Servidor: `trocas_tarefas` (casa, dia, tarefa_de, tarefa_para, proposta_por, aceite_em,
aceite_por), índices únicos por (tarefa, dia) dos dois lados; só quem tem a `tarefa_de` propõe,
criança para criança; só quem tem a `tarefa_para` aceita e assina; só um adulto apaga uma aceite.

**Prazo:** a segunda linha mostra o prazo em vez da recorrência, com cor — *atrasada 1 dia*
(vermelho), *hoje às 18:00 · falta 2h20* (âmbar), *quinta, 22/08* (cinza).

## 2.4 Compras

```
carrinho    = soma dos preços reais dos artigos confirmados
estimativa  = soma das estimativas dos artigos por comprar
por confirmar= artigos com status 'open'
sem stock   = artigos com status 'skip'
```

A barra do carrinho é azul, âmbar acima de 80 % do livre do envelope Mercearia, e vermelha acima
de 100 %. Fechar a conta escreve o total em `registered`, acrescenta ao `compras`, e divide com o
outro adulto se `splitHalf`.

**A leitura não cresce com os anos** (1.40.3): o `ler.casa()` pedia todas as `listas_compras` e todos
os `artigos` de sempre. Pede agora a lista aberta (`fechada_em` vazio) e as fechadas do último ano, e
os artigos pela lista deles (`lista.fechada_em`) — o mesmo ano que os preços e o `shopHistory`. Um
filtro recusado pelo servidor cai para uma lista vazia sem erro; a prova em `provar-compras.mjs`
confere que a aberta e a ida deste ano continuam a vir, e que uma de há dois anos não.

**Sem preço** (1.40.2): um artigo sem estimativa diz «sem preço» na lista (telefone e computador) e
nos «sem stock» do carrinho — «~ 0,00 €» dizia que custava nada. O modo de loja já mostrava o lápis.

**O histórico guarda um ano** (1.40.1): o `shopHistory` eram as dez idas mais recentes — com idas
semanais, dois meses e meio —, e era dele que os artigos da casa tiravam a última compra. Passa a
guardar as idas fechadas do último ano, até 120 (`idasQueFicam`), na leitura do servidor e no fecho
da ida; o ecrã do histórico continua a mostrar as dez mais recentes. O servidor já devolvia todas:
o limite era só do telemóvel.

**A frase segue o ritmo** (1.40.0): o `by` de um artigo é texto fixo, escrito quando nasceu; a frase
por baixo do nome calcula-se agora com o ritmo do produto (`fraseDaLista`, `fraseDoArtigo` no store):
«Artigo habitual» só para «Cada ida», o nome do ritmo para os outros, e quem o pediu a seguir. E
`ritmoDoArtigo` acerta o habitual dos artigos da lista com esse nome — o habitual É «Cada ida», e é
o que passa sozinho de ida para ida. O modo criança mostra o `by` tal como está.

**O que entra sozinho na ida seguinte** (1.39.0): no mesmo fecho, `entramNaProxima`
(`src/artigos-da-casa.js`) escolhe do catálogo — já com as compras da ida que fecha e com o que passa
na lista — os artigos que vão estar na altura no DIA da próxima ida: o dia planeado, se for depois de
hoje, ou daqui a sete dias. Um semanal comprado hoje entra na ida da semana seguinte, não numa daqui a
cinco dias; um mensal nunca comprado entra já; «Só quando pedir» nunca; um tirado não. Entram com
«Pelo ritmo · {ritmo}» por baixo do nome e sem dono no servidor (o outro telemóvel vê-os sem a
frase), e uma linha no registo diz quais foram. É no fecho, e não ao abrir a app, porque só um
telemóvel fecha a ida — dois a acrescentar ao mesmo tempo eram artigos em duplicado. Sem campo novo
no servidor.

**O que passa para a ida seguinte** (1.33.8): os habituais e tudo o que não ficou apanhado (`open`
ou `skip`), outra vez por apanhar; só sai o que se apanhou e não é habitual. Com servidor, a lista
que fecha guarda os seus artigos como histórico; primeiro fecha-se, depois abre-se a seguinte e os
que passam sobem para ela como linhas novas (corredor, dono, habitual, estimativa, visibilidade).
Limite: um artigo «Só eu» de outra pessoa não chega a este telefone e por isso não passa.

**A lista que sugere** (1.34.0): por trás da lista há os *artigos da casa* — calculados, não
escritos (`src/artigos-da-casa.js`): os produtos, as idas fechadas (`shopHistory`, que agora guarda os
artigos também sem servidor), os preços pagos e a lista de agora, um por nome. Cada um tem um ritmo,
guardado no produto (`produtos.ritmo`: `cada-ida`, `semanal` 7 dias, `quinzenal` 14, `mensal` 30,
`pedido`); sem produto, o habitual é `cada-ida` e o resto `pedido`. «Ainda há» escreve
`produtos.ainda_ha_em` com o dia de hoje. Está na altura o que não está na lista e cujo ritmo venceu
desde a última compra ou o último «Ainda há», o que for mais recente; `cada-ida` está sempre, salvo um
«Ainda há» desta semana; `pedido` nunca. Mudar o ritmo de um artigo sem produto cria o produto.
Limite: o nome é a chave — «Café moído · 250 g» e «Café moído 250g» são dois artigos até a casa os
juntar.

**Juntar com outro…** (1.36.0): no artigo aberto dos *Artigos da casa*, escolhe-se o artigo que fica.
Nada do que ficou para trás se reescreve — os preços são observações aditivas e as idas são o que
foram: o nome que sai entra nos `lidos` do produto que fica como `{ nif: '', texto, junto: true }`
(`escritaJunta`, em `src/artigos-da-casa.js`), com as escritas de fatura que o outro tinha, e o produto
do que sai apaga-se. A partir daí `juntosDe` faz o nome que saiu contar como o que ficou — nas idas,
na lista, nos preços (`precosComJuntos`, que é o `precos` que o store dá aos ecrãs) e nas faturas
(`reconhecer` já lia os `lidos`). Ficam o corredor e o ritmo do que fica. Desfaz-se com «Desligar» na
ficha do produto, em *Produtos e preços*. Sem campo novo no servidor. Limite: um artigo da lista com o
nome que saiu fica na lista com esse nome — conta como o outro, mas não muda de rótulo.

**Arrumar os artigos da casa** (1.38.0): no artigo aberto, ao lado de *Juntar com outro…*:
*Mudar o nome* (`mudarNomeDoArtigo`) — nasce o produto com o nome novo, com o corredor, o ritmo e as
escritas do antigo, e o nome antigo fica como escrita junta, para as idas, os preços e as faturas com
ele continuarem a contar; o produto antigo apaga-se, e os artigos da lista com o nome antigo passam ao
novo. Um nome que já existe é recusado, com a indicação de usar *Juntar com outro…*. Só um acento ou
uma maiúscula muda o nome do mesmo produto. *Tirar* (`tirarDosArtigos`, não num artigo que está na
lista) guarda o dia em `produtos.fora_em`: o artigo sai do catálogo — sugestões, *Está na altura*, a
folha — até haver uma compra ou um preço DEPOIS desse dia, ou estar na lista (`foiTirado`); voltar a
pô-lo na lista limpa o dia. Os preços continuam em *Produtos e preços*. Migração 1794100000.

**A fatura conhece a lista** (1.35.0, opção A de `design/ligar-faturas-a-lista.dc.html`): ao
preparar as linhas de um PDF, os artigos da lista que ainda não são produtos entram como produtos
propostos (`produtosComALista`, em `src/fatura-linhas.js`), e a chave de nome liga «LEITE MEIO GORDO
1L» a «Leite meio-gordo». Em *Novos*, cada linha tem *É o artigo da casa* — o artigo proposto,
«Artigo novo» (nome e corredor à mão) ou «Não é produto». *Da lista desta ida · N* lista os artigos
da lista cujo nome é o produto de uma linha (`vieramNaFatura`), marcados; os habituais não têm marca
e ficam. *Registar* chama `compradosNaFatura`, que tira os marcados da lista — no servidor também —
e escreve uma linha no registo. Limite: o nome continua a ser a chave — dois nomes do mesmo artigo juntam-se nos Artigos da casa.

**Ordem dos corredores** segue a loja onde se está a comprar.

**Grafia** (1.34.1): a app escreve segundo o Acordo Ortográfico — «Extrato», «ação», «atualizada». O guarda `a-app-fala-portugues-de-portugal` recusa os termos do Brasil e as grafias de antes do Acordo, também numa palavra solta.

## 2.5 Garantias

**A manutenção de um equipamento é um evento** (1.41.0, opção B de
`design/manutencao-na-agenda.dc.html`). «Agendar manutenção» cria um evento ligado ao equipamento
(`equipId` na loja, `eventos.equipamento` no servidor) com o título «Revisão · Caldeira» — o tipo
(`Revisão`, `Limpeza`, `Assistência técnica`), o dia, a hora e quem vê — e entra na Agenda e na
Google Calendar como qualquer evento. A ficha LÊ a manutenção do evento (`src/manutencao.js`): o
próximo ligado ao equipamento que quem olha pode ver. Agendar outra vez altera o que está à frente,
em vez de pôr um segundo. As notas ficam em `maint` e o «a fazer até» antigo (`maintDate`) limpa-se;
um equipamento com a data antiga continua a mostrá-la, como «até», até ser reagendado. Remover o
equipamento leva o evento (servidor, Google e telemóvel).

```
dias = warrantyEnd − hoje
dias > 90   → Em Garantia        (verde)
0 … 90      → Garantia a Expirar (laranja: texto e contorno)
dias < 0    → Fora de Garantia   (vermelho: texto e contorno)
```

## 2.6 Precisa de Si

No topo do Início, por ordem de urgência, e **desaparece quando vazio**:

1. Tarefas a confirmar (azul) — se houver `pending`
2. Contas por acertar (ação) — se `!settled` e há valor
3. Envelope no limite (âmbar) — um por envelope acima de 94 %
4. Garantia a expirar (âmbar) — uma por equipamento entre 0 e 90 dias
5. Tarefas por fazer hoje (cinza)

Singular e plural tratados (*1 tarefa*, *2 tarefas*), nomes deduplicados. Cada linha navega para
o sítio respetivo.

## 2.7 Visibilidade

| Dado | Quem vê |
|---|---|
| Evento partilhado | Todos os membros |
| Evento privado | Só o autor |
| Ficha de saúde de adulto | Só esse adulto |
| Ficha de saúde de criança | Todos os adultos |
| Orçamento, envelopes, despesas | Adultos |
| Gestão da Casa | Só administradores |
| Cofre da criança | O próprio (leitura) e os adultos |

**Em produção isto é imposto no servidor.** Ver `seguranca.html`.

---

# 3. Ecrã a ecrã

## 3.1 Arranque

Storm Blue cheio, marca a 74 px, barra de progresso. 900 ms enquanto lê os dados. Depois:
entrada, ou a app se havia sessão.

## 3.2 Entrada

**Continuar com Google** → seletor de contas (Rita administradora, Tomás adulto, e *Usar outra
conta*). **Entrar como Criança** → seletor de perfis → PIN.

Escolher um adulto: se não há dados guardados, abre o **arranque de casa nova** (nome da casa,
rendimento, convite ao segundo adulto, perfis das crianças). Se há, entra e mostra o **popup do
Calendar** se houver sugestão não tratada para esse membro.

## 3.3 Popup do Calendar

Lido **só à abertura da app** — nunca em segundo plano. Caixas de seleção por evento, alternador
de partilha, e três saídas: *Adicionar e Partilhar*, *Adicionar Só para Mim*, *Agora não*.
Adicionar leva à Agenda com os eventos presentes, marcados *via Google Calendar*.

## 3.4 Início

Saudação com a data e a contagem viva de eventos e tarefas. Três números no cabeçalho.
**Precisa de Si**. **Agenda de Hoje** (eventos do dia, com estado vazio). **Tarefas de Hoje** com
*Ver todas*. **Orçamento do mês** tocável. Aviso do acerto de contas.

## 3.5 Dinheiro

**Envelopes** com barras, avisos aos 94 % e *Reforçar*. A linha do envelope não é tocável (o
*Reforçar* é o alvo dentro dela); o administrador muda os limites em *alterar os limites*, que
abre a Gestão da Casa nos Envelopes (1.45.0; no computador, a ação da secção). **Abrir mês seguinte** — distribuir o rendimento, reinicia os gastos.
**Contas entre Nós** com extrato e *Acertar Contas* (parcial). **Registar Despesa** — valor
escrevível, envelope em acordeão, quem pagou, divisão, fotografia do recibo.
**Contas Fixas** (12/09/2026) — a renda, a luz, a internet: uma linha por conta com o dia do
mês, o envelope, quem paga, a pastilha do estado (paga · em N dias · atrasada) e o valor; o total
à direita do título é a soma das linhas. A linha abre *Gerir conta* (marcar como paga, alterar,
apagar); o botão de baixo marca a próxima por pagar. «Paga» é a despesa do mês com a conta a
apontar — nunca um campo — e a segunda do mês colide no servidor. Cada conta entra na Agenda no
dia em que vence (este mês e o seguinte) e no «Precisa de Si» dois dias antes.
**Cofres das Crianças** — uma linha por criança (pontos por pagar, saldo), toque abre o cofre;
veio das Tarefas em 10/09/2026. **Equipamentos da Casa** e **Saúde da Família** como duas
linhas num contentor. **Metas**.

## 3.6 Tarefas

CTA **Acrescentar tarefa**. Filtro por membro com pontos de cor. **Rotinas e Tarefas** — as linhas, ordenadas por
urgência. O lápis abre *Gerir Tarefa*: reatribuir, pontos, urgência, prazo, rotação, ordem,
remover.

## 3.7 Compras

Resumo (artigos, por comprar, estimativa, envelope). **Quem vai às compras** — toque em *Alterar*
abre quem, quando, onde. **Ementa da Semana** (11/09/2026): um prato por jantar; a linha do dia
abre *Jantar de…*, onde se escolhe o prato (ou nenhum), se cria um novo (nome e ingredientes, um
por linha) e se põe na lista o que falta — só o que a lista aberta ainda não tem, com o nome de
quem pôs. **É opcional** (12/09/2026, `design/ementa-opcional.dc.html`, A e C): um interruptor na
Gestão da Casa desliga-a para toda a casa — a secção sai daqui e o «Jantar de hoje» sai da app da
criança, os pratos ficam. Ligada, mostra só os dias com jantar; sem nenhum é uma linha só,
«Planear a semana», que abre os sete dias. Secções com os artigos; o lápis abre *Gerir Artigo* (adiar,
remover, ordem). **Adiar** (1.42.0): o artigo fica na lista, numa secção «Para a Próxima Ida»
no fim, mas fora desta ida — sem estimativa, sem «Por comprar», fora do Modo Compras e da lista
partilhada; tocar na linha trá-lo de volta, e o fecho da conta devolve-o por apanhar. É o estado
`adiado` da linha do artigo no servidor. **Artigos Habituais**. **Últimas 10 compras** com média. **Acrescentar artigo** e
**Iniciar Compras**, ambos a rolar com a lista.

## 3.8 Modo de loja (ecrã inteiro)

Duas saídas: seta na navbar e *Voltar à Lista* no fim. Stepper com **Todos** + quatro corredores.
Cartão do carrinho com total ao vivo. Linhas de 64 px: toque confirma, *Sem stock* adia (para a
propagação). 10 artigos por página. **Acrescentar artigo à lista** — para o que se lembrou na
loja. *Secção Seguinte* → *Fechar Conta e Registar Despesa* → recibo → *Ver Impacto no
Orçamento*.

## 3.9 Agenda

**Agendar Evento**. Tira da semana, expansível para o mês com navegação de mês e ano e *Voltar a
hoje*. Toque num dia mostra **o dia** — eventos e tarefas desse dia — não abre logo a criar.
Legenda de membros. Dias agrupados a partir de hoje, com o lápis a abrir *Gerir Evento*.

## 3.10 Perfil

Toque no avatar. **Aspeto** — três ícones (sol, lua, dispositivo) e as seis cores, por perfil.
**Avisos** — a regra como frase editável, com colapso quando desligado. **Dados** — onde estão,
repor demonstração, começar de zero. **Gestão da Casa** e **Documentação**. Terminar sessão no
cabeçalho, com confirmação.

## 3.11 Equipamentos, Saúde, Gestão, Documentação

Ver `TAREFAS.md` tarefas 4 a 6 e as capturas 11 a 17.

**Medicação a partir da receita** (12/09/2026, Saúde) — a receita ganha o plano de tomas:
por dia, dias, caixa. Na consulta, a receita mostra o plano numa linha e avisa quando a caixa
acaba antes da receita; o botão «Tomas» abre a folha: definir o plano, «Pôr as tomas na Agenda»
(um evento «só adultos» por dia, de hoje em diante), «Tomado agora», e o que já se tomou hoje
com hora e quem. Só quem marcou desmarca. As tomas sobem pelo travão de casa das consultas.

**Lista partilhada com quem não tem a app** (12/09/2026, Compras) — a linha «Partilhar a lista»
no cartão da ida às compras pede ao servidor um endereço só de leitura da lista aberta, válido uma
hora (`partilhas_lista`: o hook `partilha-lista.pb.js` escreve o sinal de 24 caracteres e o prazo;
o cliente não escolhe nenhum). A folha mostra o endereço, «Copiar o endereço» (área de
transferência na web, folha de partilha no telemóvel) e «Desfazer a partilha», que apaga a linha e
mata o endereço na hora. Quem abre `GET /lista/{sinal}` vê, sem entrar, os rótulos por corredor,
riscados os já comprados — sem prendas «só adultos», sem preços, sem o nome de quem pediu; nada se
escreve por lá (404 sem sinal, 410 expirada ou lista fechada). Só adultos partilham. ⚠ O endereço
só serve onde o servidor for alcançável: hoje em `127.0.0.1`, só nesse computador; na rede de casa
se o `EXPO_PUBLIC_PB_URL` for o endereço da rede. A folha avisa-o. Expor o servidor é decisão do
dono da casa, e é a Saúde que decide esse calendário.

**Retrato do mês** (12/09/2026, Dinheiro e Documentação) — uma página por mês: o gasto por
envelope contra o limite do mês (pastilha «acima» quando passa), as tarefas confirmadas e os
pontos por criança, as idas às compras fechadas e o que custaram, as despesas a meias e os
acertos. «Exportar em PDF» pelo caminho da Saúde, quatro secções sempre. Nenhum campo novo:
`retratosDe` (em `retrato-do-mes.js`) soma as linhas do intervalo de cada linha de `meses` — do
dia em que abriu até ao dia em que o seguinte abriu, ou ao dia depois do fecho — e por isso um
mês fechado não muda quando o seguinte abre. Portas: a secção «Retrato do Mês» no Dinheiro (para
qualquer adulto), o fecho do mês (abre o retrato do que fechou) e «Retratos dos Meses» em
Documentação › Nesta casa. A criança não recebe `meses` nem `despesas` do servidor, logo recebe
zero retratos; sem servidor há um só, o do mês corrente, feito das somas do Dinheiro.

**Ficha de emergência** (12/09/2026, Saúde) — na ficha de uma criança, a linha «Ficha de
emergência» abre a folha: alergias (nome, gravidade, nota; acrescentar e tirar), medicação em
curso (as receitas com plano a decorrer, ou válidas), médico (o campo «médico» das consultas) e
contactos (os adultos da casa). «Exportar em PDF para a escola» sai pelo caminho da ficha de
saúde, com as quatro secções sempre presentes — uma vazia diz «nenhuma conhecida». Só as alergias
são dado novo (`alergias_saude`, do membro, regras da ficha, travão de casa).

**Contratos** (12/09/2026) — segunda secção do ecrã dos Equipamentos: o seguro do carro, a
internet, a inspeção. Uma linha por contrato com o fornecedor, quando renova, a fidelização
(«até 03/2027») e quem trata; a pastilha diz «renova em 23 dias» ou «passou há 4 dias». A linha
abre a ficha — a renovação, o documento (a apólice, escolhido pelo mesmo caminho da fatura; «só
aqui» enquanto não subir), os campos, remover. Aviso no «Precisa de Si» a 30 dias, como as
garantias, com a linha a abrir a ficha desse contrato. O cabeçalho conta os contratos.

## 3.12 Modo criança

PIN de 6 dígitos (os antigos de 4 continuam a entrar), sem valor de fábrica, com limite de tentativas e bloqueio. Três entradas:
**Tarefas** (alvos maiores, marca como *a confirmar*), **Compras** (a lista da casa corredor a
corredor, sem preços, e *Pedir um artigo* — 11/09/2026) e **O Meu Cofre** (saldo, movimentos,
o **objetivo** — «Bicicleta, 120 €», escolhido pela criança, com a barra a encher e as semanadas que
faltam ao ritmo de agora (11/09/2026) — e *Pedir para Usar o Dinheiro* sujeito a autorização). **Nada de orçamento.** Um artigo «só os
adultos» (a prenda) não chega ao telemóvel da criança: é a regra de leitura do servidor que o
impõe, não o ecrã.

A bola do nome, no cabeçalho, abre **O meu perfil** (10/09/2026): o **avatar** (figura e cor,
a mesma folha dos adultos sem a fotografia da Google — a criança não tem conta), a **cor do
perfil** (os seis esquemas) e **O meu PIN** (muda-o sabendo o atual). O cabeçalho, o rodapé e o
acento seguem o esquema escolhido, como nos adultos; a cor do membro fica na bola. As escolhas
sobem ao servidor pela rota do próprio membro e pela linha de preferências da criança. Desde a
1.53.0, «O meu perfil» tem também o **visual novo**, que a criança liga ela.

**No computador** (1.53.0, 1200 px ou mais): um menu lateral com o logotipo, Tarefas, Compras,
O Meu Cofre e «Procurar», e em baixo «O meu perfil» e «Terminar sessão» — o esqueleto dos
adultos, com menos. A página centra-se até 1120 px com o título por cima; nas Tarefas, o cofre
fica ao lado (o que tem, os pontos por pagar e o objetivo). Os botões são os compactos do
computador. Uma folha aberta atravessa os 1200 px, como nos adultos.

---

# 4. Confirmações

Tudo o que é agendado passa por confirmação antes de gravar. **As etiquetas mudam com o tipo:**

| Tipo | Linha 1 | Linha 2 |
|---|---|---|
| Evento | Evento | Quando |
| Tarefa | Tarefa | Recorrência |
| Manutenção | Manutenção | Quando |

Linha 3 é sempre *Visibilidade* → *Família — 4 membros* ou *Só eu — {nome}*.

Ações: *Confirmar e Partilhar* / *Confirmar como Privado*, e *Voltar e Alterar*.

**Remoções** também confirmam, nomeando o que se perde. **Mudanças de papel** confirmam e dizem
o que muda; criança→admin e adulto→criança são **impossíveis** e explicam porquê.

---

# 5. Copy

O registo é procedimental e formal — terceira pessoa, nunca "tu". Português europeu.

**Exemplos que dão o tom:**

- *"Um resumo por dia às 20:00, avisando 1 dia antes de cada prazo."*
- *"O limite de Casa & contas passa a 670,00 € e o de Sair & lazer a 210,00 €. Não sai dinheiro
  da conta — é só uma redistribuição do orçamento."*
- *"Fica apenas no calendário da Rita. Ninguém mais o vê."*
- *"Pedido enviado. A Rita ou o Tomás têm de autorizar antes de poder usar o dinheiro."*
- *"A garantia terminou a 18/11/2023. Qualquer assistência é paga."*
- *"O Google Calendar é consultado apenas quando abre a app — nunca em segundo plano."*

**Vocabulário de estado**, nunca inventado: `A Aguardar` · `A Confirmar` · `A Decorrer` ·
`Concluído` · `Em Garantia` · `Garantia a Expirar` · `Fora de Garantia` · `Família` · `Só eu` ·
`Urgente` · `Normal` · `Sem pressa`.

**Sem emoji.** Trata de dinheiro.

---

# 6. Dados de arranque

Em `src/data.js`. Duas origens:

**DEMO** — a família Bengui com histórico: 6 tarefas, 13 artigos em 4 secções, 4 envelopes
(412/550, 318/340, 486/700, 171/180), 4 equipamentos nos três estados de garantia, 7 eventos,
cofres a 12,40 € e 8,90 €, contas a 86,50 €.

**BLANK** — casa nova: tudo vazio, para ver os estados vazios e o arranque. É o que o
*Começar de Zero* usa.

Os quatro membros: Rita `#722ED1` administradora · Tomás `#08979C` adulto · Léo `#1890FF` e
Mia `#011B58` crianças. As cores vêm da paleta de estado — **nenhuma é a cor de ação**.

---

# 7. Ordem de implementação

`TAREFAS.md`. Resumida: compilar → folhas de criar → confirmações → equipamentos → saúde →
gestão e documentação → Supabase → lojas.

Um ecrã está feito quando a captura em `referencia/` e o simulador coincidem, e quando o
comportamento descrito aqui se verifica.

---

# 8. Acrescentos de 30/11 a 02/12/2026 (versão 1.14.0)

O comportamento das peças novas. As decisões de quem vê o quê vivem no servidor — a app só não
oferece o que ele recusaria.

## 8.1 «Só eu» — tarefas e artigos
- Uma tarefa «Só eu» é de quem a criou (`autor`): atribuída a si (ou a ninguém) e com 0 pontos. Não é
  devolvida a mais ninguém, nem o seu registo de feitas. Ninguém a cria em nome de outro, esconde a
  de outro, nem lhe muda o autor; numa tarefa antiga, sem autor, quem a torna «Só eu» fica com ela.
- Um artigo «Só eu» só o vê quem o pediu (`pedido_por`).
- O registo da casa não leva o título de uma tarefa privada.

## 8.1.1 «Escolher» quem vê uma tarefa, os passos e as notas (1.23.0)
- Uma tarefa «Escolher» chega a quem a criou, a quem a faz (`atribuido_a`) e a quem está em `ve` — a
  mais ninguém, nem o registo de quando foi feita. Só quem a criou muda a lista ou a visibilidade; as
  pessoas da lista são todas desta casa (ancorado ao criar E ao alterar, lendo o corpo do pedido).
- Quem a vê muda os passos e as notas (os adultos; uma criança marca a tarefa, não os passos).
- Dá pontos como uma tarefa da casa. O registo da casa não leva o título, como numa «Só eu».

## 8.2 A tarefa de uma vez conclui-se e vai para o arquivo
- **Calculado, não escrito** (`estadoDaTarefa`): do prazo e do registo de feitas de todos os dias.
- À hora marcada, sem ninguém lhe mexer: concluída — salvo se for de uma criança com pontos, que fica
  «a aguardar confirmação» até um adulto a confirmar (tocando na linha).
- Concluída, vai para o Arquivo 24 h depois **da conclusão**; o ícone arquiva já. Tirar do Arquivo
  marca-a `fora_do_arquivo`, para as 24 h não a levarem de volta.
- As recorrentes ficam como sempre. O servidor guarda só `arquivada_em` e `fora_do_arquivo`.

## 8.3 Os avisos das tarefas (Google Calendar)
- Cada um escolhe no Perfil quanto tempo antes (`preferencias.avisos_tarefas`, em minutos, até cinco).
- Uma tarefa de uma vez com prazo entra na agenda Google de quem a criou, à hora marcada (15 min),
  com esses avisos e a marca privada «tarefa». Um adulto a quem foi atribuída é convidado; uma
  criança não (avisa quem a criou).
- Reconcilia-se (`sincronizarTarefasNaGoogle`) quando as tarefas, os prazos ou os avisos mudam — só no
  aparelho de quem a criou. A importação ignora os eventos com a marca.
- As notificações da própria app (push) estão por fazer.

## 8.4 A ficha de saúde partilhada
- Só o próprio adulto partilha a sua ficha, com outros adultos da mesma casa (`partilhas_saude`).
- A partilha abre a LEITURA das sete coleções de saúde; a escrita não muda. Desligar corta o acesso
  no pedido seguinte. As crianças não recebem partilhas.

## 8.5 Outros
- **Consulta**: o dia e a hora mudam-se; o servidor primeiro, depois o evento (pelo `editarEvento`,
  servidor e Google).
- **Consulta no arquivo** (1.20.3): passa ao arquivo 24 h depois da hora marcada (sem hora, 24 h
  depois do fim do dia). É uma conta feita a cada leitura, não uma escrita; a marca guardada ganha
  sempre — arquivada à mão fica, desarquivada à mão (`false`) não volta lá sozinha. A marca
  continua local (`healthArchived`, `o-que-sobe.js`).
- **Compras**: acrescentar um artigo sem ida aberta abre-a; sem corredor, o artigo fica no «-».
- **Envelopes**: zero é um limite; editar ou criar sobe para o servidor os envelopes que lá faltam.
  A folha do envelope (1.44.0) abre com o limite de BASE — o reforço do mês já está no `envMove`, e
  contá-lo na caixa somava-o duas vezes — e diz «Rendimento · atribuído · sobra para as metas».
  Uma subida que passe do rendimento não se guarda; uma descida guarda-se sempre.
- **Loja da ida**: «outra loja…» na folha «Onde» (1.44.0) cria a loja na lista da casa e marca-a
  para esta ida, com o id do servidor quando chega. Escolher pelo nome mandava `loja: null` e
  apagava a loja da ida no servidor; corrigido na mesma versão.
- **Agenda**: um dia vazio mostra os próximos cinco; a importação não traz o que já cá está (mesmo
  dia, hora e título, sem maiúsculas nem acentos).
- **Datas**: consultas, eventos e prazos avisam quando a data já passou — aviso, não bloqueio.
- **Entrada**: dez PINs errados seguidos bloqueiam essa conta quinze minutos.
- **«Começar de Zero»**: o servidor só apaga com a confirmação de todos os administradores.
  Desde a 1.46.0 cada um confirma no SEU telemóvel (`src/sheets/PedidoDeLimpeza.jsx`): quem pede
  confirma com a sua sessão; o pedido aparece no «Precisa de Si» dos outros administradores
  (lido de 30 em 30 s); confirmam ou recusam com o aviso inteiro à vista; e o «Apagar» de quem
  pediu acorda quando estão todos. Vale 30 minutos. Sem servidor (a demonstração) e no «Repor»,
  fica a folha das palavras-passe.
  Depois de apagar (1.44.0), a folha *Vamos Preparar a Casa* mostra os quatro passos — nome,
  outro adulto, crianças, envelopes —, marca os feitos e leva aos envelopes. A marca é
  `arranquePorFazer`, local; fecha-se de vez ao concluir ou ao adiar.

---

# 9. Acrescentos de 03/12 a 06/12/2026 (versões 1.15.0 a 1.17.0)

## 9.1 O visual novo (1.15.0)
- Liga-se no Perfil, por cada um («Aparência» → «Visual novo»), e **acompanha a pessoa entre
  aparelhos** desde a 1.52.0: `preferencias.visual` — `novo` ou `sempre`. Vazio é «ainda não
  escolheu neste servidor», e aí o aparelho fica com o que tinha e sobe-o. Até à 1.51 ficava só
  no aparelho. O visual de sempre continua a ser o predefinido.
- As crianças ligam-no em «O meu perfil» (1.53.0), na linha delas: o cabeçalho claro com «Olá,
  Léo» a 28 px e o cofre por cima, o rodapé em pílula sem «+».
- Ligado, o tema leva `t.novo`, e é por aí que a app toda muda — os ecrãs são o mesmo código.
- **Início**: abre com o «Agora» — o evento de hoje a decorrer (até uma hora depois da hora de
  início, porque os eventos não têm fim) ou o próximo, com quanto falta — e dois números: o que
  **pode gastar hoje** (o disponível a dividir pelos dias até ao fim do mês, contando com hoje;
  nunca negativo) e as tarefas por fazer. Os eventos do dia todo e os sem hora não têm «Agora».
- **Rodapé**: o «+» ao lado da pílula é a ação do ecrã (hoje só as Tarefas têm uma); sem ação, não
  aparece.
- **Campos** (1.48.0): os campos de texto, de data e de escolha têm os cantos largos dos botões, e
  não os de sempre. O visual de sempre não muda.
- **Todos os botões** (1.49.0): os que tinham ficado com os cantos de sempre — as confirmações, os
  botões pequenos das listas, as setas, o «−/+» dos números e os dias do «Ver mês» — têm os cantos
  largos dos outros.
- **Os cantos** (1.51.0): dois, em toda a app — o das peças e o dos cartões. As confirmações têm o
  canto das folhas.
- **A mesma altura** (1.52.1): no computador, a pesquisa do Início tem a altura dos botões ao lado.
- Contas em `src/visual-novo.js`; guarda em `__tests__/o-visual-novo.test.js`.

## 9.2 As fotografias de um equipamento (1.16.0)
- A **fatura** e a **chapa do n.º de série** continuam nos seus campos. Tocar na miniatura abre a
  fotografia em grande; «Adicionar»/«Substituir» é um toque à parte.
- Desde a 1.17.2 a ficha tem DUAS linhas: a fatura, e o equipamento — que junta a chapa e as
  outras, empilhadas, e abre uma galeria onde se veem, se acrescentam e se tiram.
- Desde a 1.17.3 cada fotografia tem o seu caixote do lixo — e, desde a 1.17.4, também sobre a
  fotografia aberta em grande. Tirar confirma-se e sai em todos os
  aparelhos: a fatura e a chapa limpam o seu campo no servidor (`null`); as outras saem com `fotos-`.
- **Mais fotografias**: até seis (eram doze na 1.16.0), escolhidas várias de uma vez. Ficam no aparelho primeiro («por
  subir») e sobem com `fotos+`; tiram-se, com confirmação, com `fotos-` — em todos os aparelhos.
- A loja mostra as do servidor, menos as que se tiraram aqui, mais as que ainda só cá estão. Não
  reescreve a lista inteira: as que o outro telemóvel acrescentou não se perdem.
- Os ficheiros são protegidos, como a fatura: abrem só com o token de quem tem sessão.

## 9.3 As categorias de equipamento (1.17.0)
- Gerem-se na Gestão da Casa, aba «Listas» (que era «Lojas»), por baixo das lojas. Até aqui não
  havia sítio nenhum: a lista vivia no servidor (`categorias_equip`) e nada a mexia.
- O equipamento guarda a categoria pelo **nome**. Por isso renomear leva os equipamentos dessa
  categoria para o nome novo, e apagar só se deixa com a categoria vazia e nunca a última.
- Não há nomes repetidos, nem com outras maiúsculas. Enquanto a casa não tem lista no servidor,
  parte-se das quatro de origem, e a primeira mudança escreve-as lá.
- Regras na loja (`acrescentarCategoriaDeEquipamento`, `renomearCategoriaDeEquipamento`,
  `apagarCategoriaDeEquipamento`); prova em `__tests__/gerir-as-categorias-de-equipamento.test.js`.

## 9.4 O nome de cada fotografia (1.18.0)
- Cada fotografia do equipamento tem um nome. A chapa chama-se «N.º de série» até lhe darem outro;
  as outras começam sem nome. Um nome vazio é «sem nome».
- O nome guarda-se em `equipamentos.etiquetas` (`foto` → a chapa; o nome do ficheiro → as outras).
  Mudar um nome lê a linha do servidor e junta, para não desfazer o que outro telemóvel mudou.
- Uma fotografia por subir guarda o nome na sua entrada, e ele sobe com ela; substituir uma das
  outras mantém-lhe o nome.
- O lixo saiu das casas da galeria: tirar faz-se na fotografia aberta em grande.

## 9.5 A versão desktop (1.19.0)
- Num navegador com **1200 px ou mais** (`useIsDesktop`): um menu lateral fixo de 248 px com os
  cinco separadores, a casa e os membros, e o Perfil em baixo; o conteúdo ao centro, com 1120 px
  e, num ecrã maior, a crescer com a janela até 1680 (1.41.3);
  a página lisa, sem a fotografia de entrada. Abaixo de 1200 nada muda.
- A Agenda do computador é uma grelha da semana (1.43.0): sete colunas, os eventos pela hora em
  cada dia, e os feriados, as férias da escola e os aniversários numa faixa que atravessa os dias.
- E vê o mês (1.47.0): «Semana · Mês» no cabeçalho. Desde a 1.54.0 é um calendário pequeno — o
  número, a bandeira dos feriados, um ponto por evento, as férias em tinta — com a lista do mês ao
  lado: só os dias que têm alguma coisa, mais hoje, e as férias numa linha («16 – 31»). Tocar num
  dia leva a lista até ele, com «Agendar neste dia» e «Ver a semana». A escolha fica guardada no
  computador, não na casa.
- Na semana (1.54.0), nenhum dia diz «Livre»: o «Agendar» de um dia aparece sob o rato, e no
  tablet toca-se no espaço vazio do dia.
- Ao rodar o tablet ou estreitar a janela (1.50.0), a pessoa escolhida e o dia da Agenda passam de
  um ecrã ao outro. E desde a 1.52.0 uma folha aberta também, com o que se escreveu nela.
- Os ecrãs desktop (`src/desktop/Desktop.jsx`) leem a mesma loja que os do telemóvel, e as ações
  abrem as MESMAS folhas: cada ecrã do telemóvel monta-se com `soFolhas` (só as folhas) e o
  `pedido` diz qual abrir. Desde a 1.52.0 as Tarefas, a Agenda, as Compras e o Dinheiro montam-se
  UMA vez, na raiz da app, e a página do computador pede-lhes as folhas (`pedirNoEcra`). O «Precisa de Si» é a mesma função (`precisaDeSi`) nos dois.
- As vistas de ecrã inteiro (Saúde, Equipamentos, Gestão, Documentação…) abrem no lugar do
  conteúdo, até 760 px, com a seta de voltar; a pesquisa abre por baixo do Início.
- O «voltar» e o «avançar» do navegador andam pelos ecrãs da app (1.19.1): cada mudança de
  separador ou de vista acrescenta uma entrada ao histórico (`history.pushState`), e o `popstate`
  repõe-na. Só no desktop — no telemóvel o gesto de voltar é o da própria app.
- O Dinheiro no desktop (1.20.2): fechar e abrir o mês são um só botão no cabeçalho, que muda
  com o estado do mês; a coluna da direita é uma lista com o nome do mês (contas entre nós,
  extrato, metas, equipamentos).
- O Painel (1.22.0) é uma página só do desktop, entre o Início e o Dinheiro: a casa toda num
  relance. Sete círculos, um por área, na cor do seu estado (urgente, atenção, tudo bem) e
  ordenados por ela, logo por baixo dos botões (1.56.0); por baixo deles, à largura toda, o pormenor de UMA área de cada vez, que as setas,
  as teclas ← → ou um toque no círculo mudam. O Dinheiro é o que o Painel era em 1.21.0: o
  disponível, o ritmo do gasto (`GraficoDoRitmo`, só com as despesas datadas do servidor) e os
  envelopes com o total. Abaixo de 1200 px o separador cai no Dinheiro.
- O Perfil no desktop (1.20.6) é uma só coluna: quem é (com «Terminar sessão»), a aparência,
  os avisos, a casa e a app, e o apagar dados no fim, numa caixa de borda vermelha.
- O desenho calmo (1.20.0): os cinco ecrãs deixaram os cartões e os painéis. Cada um é uma coluna
  de leitura com títulos de secção finos e linhas planas; uma secção sem nada não aparece, e
  se não houver nada em lado nenhum uma frase diz isso. O que é de consulta vai para uma coluna
  lateral de 320 à direita, que passa para baixo quando não cabe.
  - **Menu lateral**: ao lado de cada área, quanto há por fazer; em «Quem», as pessoas com tarefas
    por fazer. Escolher uma filtra as Tarefas e a Agenda (e as migalhas dizem «Tarefas · Léo»).
  - **Tarefas**: Urgentes, Normais e Sem Pressa como títulos na cor da urgência (a mesma `URG`
    do telemóvel, INVARIANTE #6), sem páginas; o Arquivo é uma linha no fim.
  - **Dinheiro**: os envelopes em linhas com barra e um traço no ritmo do mês (dia ÷ dias do mês);
    as contas fixas por pagar; à direita as contas entre os dois, o extrato, as metas, os
    equipamentos e a administração do mês.
  - **Compras**: uma entrada rápida (`src/desktop/entradaRapida.js`) — o nome e, no fim,
    o corredor, com ou sem acentos; sem corredor escrito, o que a casa já lhe conhece (1.55.0), e
    senão o primeiro. Escreve pelo `criarArtigo`. O grupo sem corredor diz «Sem corredor». Desde a
    1.55.0 abre-se pelo botão «+» do cabeçalho, ou pela tecla N, num campo de 480 ao lado do
    botão (só ícone) que inicia as compras na loja. Desde a 1.58.0 há um terceiro, `codigoQr`,
    que abre «Ler fatura» (só os adultos).
  - **Agenda**: só os dias com eventos, uma linha com os dias livres, a cor de quem vai.
- As migalhas (1.19.2, opção B de `design/navegacao-desktop.dc.html`), em TODOS os ecrãs do
  desktop: no topo de cada página o caminho desde o Início — «Início › Tarefas», «Início › Tarefas ›
  Saúde da Família › A minha ficha» —, cada passo tocável menos o último. As folhas continuam o
  caminho da página por baixo («Início › Tarefas › Nova Tarefa»): o `DesktopShell` passa-o pelo
  contexto `CaminhoDaPagina` (`src/desktop/Migalhas.jsx`) e a `Sheet` acrescenta-lhe o título;
  fora do desktop o contexto é `null` e a folha fica como sempre. As vistas abertas umas sobre as outras empilham-se pela ordem do
  `vistaAberta`, e tocar num passo fecha as que estão acima dele. Substituem a seta de voltar.
  O menu lateral marca o separador de onde se veio, também com uma vista aberta.
- As folhas — o Perfil incluído — abrem num diálogo ao centro da janela, até 640 px
  (`LARGURA_DO_DIALOGO` em `src/Sheet.jsx`), com o escurecido a toda a largura (1.19.4). No
  telemóvel e no tablet continuam a subir do fundo.
- O Perfil e ajustes é uma VISTA no desktop (1.19.5, `perfilAberto` no `App.jsx`, `comoPagina` no
  `Perfil.jsx`): duas colunas com as mesmas secções da folha do telemóvel, e uma secção «Sessão»
  com o terminar sessão. A Documentação ocupa a largura toda (`largo: true`): abas à esquerda,
  as Novidades numa linha do tempo, o «Como funciona» a duas colunas.
- A app da criança continua a ser a do telemóvel em qualquer largura.

## 9.6 Anexos com PDF e o texto lido (1.24.0)
- Nos quatro sítios que levam ficheiros — a fatura e as fotografias de um equipamento, o documento
  de um contrato e um anexo de saúde — escolhe-se por **Fotografar**, **Galeria** ou **PDF** (o
  PDF só na fatura, no contrato e nos anexos; a chapa e as fotografias do equipamento são
  fotografias). Ficheiros até 8 MB.
- **«Ler o texto do documento»**: um interruptor por documento, desligado por omissão (a app
  lembra-se da última escolha enquanto está aberta). Ligado, o pedido segue com o ficheiro
  (`ler_texto`), e o servidor da casa lê de minuto a minuto: um PDF com texto pelo `pdftotext`; um
  PDF digitalizado (até 5 páginas) e uma fotografia pelo Tesseract, em português.
- O texto guarda-se na própria linha (`textos`, pelo nome do ficheiro), e por isso tem as regras
  dela: quem não vê o exame não vê o texto. Só o servidor o escreve — o hook repõe o que o cliente
  mandar. Ler depois, «Apagar o texto lido» e «Tentar outra vez» fazem-se onde o documento se abre.
- Um anexo de saúde passa a abrir-se com um toque (a fotografia em grande, ou o PDF), com o texto
  lido por baixo; a linha diz «texto lido» ou «a ler o texto». Uma fatura em PDF abre-se tal como
  está, em vez de se exportar.
- A pesquisa do Início encontra também o texto lido, e diz a linha onde está («no documento: …»).
- **Ler fatura, IRS e escola/feriados** (1.29.0, `design/fatura-irs-escola.dc.html`, a mistura
  B + C/D + A): o código QR da fatura lê-se no aparelho (`src/fatura-qr.js`, `src/LerFatura.jsx`)
  e a despesa leva `nif_emitente`, `nif_adquirente`, `atcud`, `iva`, `data_fatura`,
  `categoria_irs` e `pessoa_irs` na mesma linha; o IRS do ano é a soma por pessoa e categoria
  (`resumoDoIrs`), com a confirmação no e-Fatura marcada à mão (`irs_confirmadas`) e o NIF de
  cada pessoa em `nifs_membros` (só adultos); de 1 a 25 de fevereiro, o Início conta os dias. Os
  feriados nacionais (a Páscoa calcula-se), o municipal e o calendário escolar são linhas de dia
  inteiro na Agenda (`src/calendario-da-casa.js`), por camadas de cada um
  (`preferencias.agenda_camadas`). Os três limites desta versão fecharam-se na 1.31.0 (abaixo).
- **O calendário escolar escrito pela casa** (1.30.0, desenho A de
  `design/calendario-escolar-na-app.dc.html`): o ano letivo deixou de depender de uma versão nova.
  Na folha *Escola e Feriados*, um adulto acrescenta o ano seguinte pelo formulário do despacho —
  início das aulas, as três férias com «de» e «até», o último dia de aulas de cada criança e outros
  dias sem aulas — e o regresso às aulas calcula-se (o dia útil a seguir ao Natal e à Páscoa). Fica
  na coleção `anos_letivos` (uma linha por ano e por casa; só adultos escrevem, as crianças leem), e
  um ano da casa substitui o da app com o mesmo nome. A partir de 1 de julho, o Início lembra aos
  adultos o ano que falta. Desde a 1.33.2 as datas conferem-se por ordem — início, Natal (em
  dezembro), Carnaval, Páscoa, último dia de aulas — e um formulário fora de ordem não se grava.
- **A fatura com produtos** (1.32.0, `design/fatura-com-produtos.dc.html`, desenho B): o PDF de uma fatura
  de supermercado lê-se também em TEXTO, no aparelho, e as linhas viram produtos em três montes — Novos (nome
  e corredor por escolher; a app não adivinha), Reconhecidos (preço, diferença para a última vez nessa loja)
  e Ignorados (o saco, a tara). A casa guarda a escrita de cada loja num produto seu (`produtos.lidos`), e o
  preço de cada linha é uma observação nova (`precos`, aditiva). Quando outra loja vendeu o mesmo produto mais
  barato — pelo que a casa lá pagou, não por preços públicos — a linha e o cimo da folha avisam; ao peso
  compara-se o quilo. O Continente e o Lidl reconhecem-se pelo NIF; o Intermarché na primeira fatura de cada
  loja. Limites: o leitor foi escrito sem faturas verdadeiras à frente (a soma das linhas contra o total diz
  quando falha) e uma fotografia dá só o código, não os produtos.
- **Testes marcados** (1.33.0, `design/cinco-do-mercado.dc.html`): um evento com «É um teste» leva a criança e a
  disciplina (etiqueta `teste:<disciplina>`), e o título escreve-se sozinho. O Início avisa uma semana antes; a
  criança vê os seus nas Tarefas, duas semanas antes. Sem notas: a app não pede a nota do teste.
- **Rever a semana** (1.33.0): as tarefas de cada criança marcadas por confirmar nos últimos sete dias, o que ficou
  por fazer (só as que se repetem, e só com servidor) e «Confirmar N · X pontos» para todas. Aparece no Início ao
  domingo, ou quando sobra uma de um dia passado, no lugar da linha «por confirmar».
- **Produtos e Preços** (1.33.0): em Compras, os produtos que as faturas criaram, por corredor, com o último preço
  e a loja mais barata; a ficha de cada um tem o gráfico do que a casa pagou (uma linha por loja, cor e traço), a
  tabela por loja, o corredor, o ritmo (1.37.0, o mesmo dos Artigos da casa) e as escritas das faturas com
  «Desligar». Só os adultos. O nome não se muda: os preços
  guardam-se pela chave do nome.
- **Aniversários** (1.33.0): coleção `aniversarios` (nome, dia, mês, ano opcional, quem avisar, dias antes,
  visibilidade «casa» ou «adultos»). Camada da Agenda todos os anos (o 29/02 cai a 28 nos anos comuns), aviso no
  Início com «Prenda na lista» (um artigo «Só os adultos») e «Já tratado» (por pessoa e por ano, neste aparelho).
  A criança é avisada nas Tarefas e vê os da casa toda; a prenda nunca. A app não guarda datas de nascimento.
- **Contactos úteis** (1.33.0): coleção `contactos` (nome, papel, telefone, e-mail, grupo), só adultos, na aba
  «Contactos» da Gestão da Casa, com o telefone a um toque. Um equipamento aponta para um
  (`equipamentos.contacto`); uma consulta também, mas só neste aparelho — a saúde não sobe.
- **O que faltava das propostas do mercado** (1.31.0, `design/o-que-o-mercado-faz-dezembro.dc.html`):
  - *Fatura em PDF*: «Ler fatura» aceita o PDF da loja. O pdf.js não entra no pacote da app — vive
    em `public/pdfjs/` (copiado do `pdfjs-dist` das devDependencies por `npm run pdfjs:copiar`) e só
    se descarrega quando alguém escolhe um PDF (`src/ler-pdf.js`). Desenham-se a primeira, a
    última e a segunda página a 2000 px e procura-se o código em cada uma; o PDF abre-se com
    `isEvalSupported: false` e sem XFA, e não sai do aparelho.
  - *PDF sem código* (1.61.0): nas despesas, um PDF em que o código não se encontra lê-se pelo
    TEXTO (`faturaDoTexto`, `src/fatura-texto.js`): o NIF da loja e o do cliente (um NIF da casa no
    texto é o do cliente, e a loja é o primeiro que não é — numa fatura da luz a ordem engana), a
    data, o total («a pagar», ou o maior «Total» que não é parcial), o IVA, o ATCUD e o número.
    A folha avisa que os valores vieram do texto, deixa corrigir o total num `NumField` antes de
    registar, e pergunta em nome de quem é a fatura se o NIF do cliente não se leu. Sem ATCUD, a
    mesma loja no mesmo dia com o mesmo total conta como repetida.
  - *Fotografia de um talão sem código* (1.62.0, opção A de `design/fotografia-do-talao-nas-despesas.dc.html`):
    se a fotografia não apanha o código, `daFotografia` lê as letras (`lerTextoDaImagem`, o leitor das
    Compras) e a despesa sai pelo caminho do texto: NIF da loja e do cliente, IVA e ATCUD de
    `faturaDoTexto`; total, data e produtos de `dadosDoTalao` e `produtosDoTalao`. Com código, só o
    código. Sem NIF da loja (o talão do Multibanco, cujo total é «MONTANTE»/«VALOR») regista-se sem
    `fatura`: fora do IRS e do catálogo. A câmara ao vivo sugere a fotografia ao fim de 8 s sem código.
  - *Medicação a acabar*: quando `planoDaReceita` diz que a caixa acaba antes da receita, o «Precisa
    de Si» avisa três dias antes e depois de acabar, enquanto a receita corre (`caixasAAcabarDe`,
    com a visibilidade da ficha); no computador, o cartão da Saúde do Painel põe-na na lista e na
    linha do tempo, e a frase fala do mais urgente dos três (consulta, receita, caixa) — 1.31.1.
  - *Rotação semanal*: a tarefa guarda a segunda-feira em que a rotação começou (`tarefas.roda_desde`,
    AAAA-MM-DD, migração 1793700000; 9 provas em `provar-rotacao.mjs`), e quem a tem em cada
    semana calcula-se (`src/rotacao.js`): a criança de base mais as semanas passadas, à volta da
    lista. Mudar quem a faz numa tarefa que roda recomeça a contagem nesta semana. O interruptor
    antigo (`s.rotate`, só local) lê-se como uma rotação que começou na semana anterior.
  - *Escola e feriados*: as datas de 2026/27 confirmadas no PDF do Diário da República (Despacho
    n.º 8368/2024, alterado pelos n.º 9989/2025 e 10430/2026) — o Natal acaba a 31/12; e o feriado
    municipal dos 308 concelhos em `src/feriados-municipais.js` (fixo, com a Páscoa, ou «n-ésimo dia
    da semana do mês»), cruzado entre fontes públicas, com os que não assentam marcados «por
    confirmar» na folha.
- **Digitalizar** (1.28.0, `design/digitalizar-documento.dc.html`): a quarta fonte, à frente do
  «Fotografar», onde se aceita um PDF (saúde, fatura, contrato) e só na web. A câmara ao vivo
  procura a folha três vezes por segundo e tira a fotografia sozinha quando ela fica parada (ou
  pelo botão); os quatro cantos arrastam-se, com uma lupa; e a página sai direita e sem a mesa, em
  «Documento» (por omissão: a sombra sobe a branco e as letras ficam pretas) ou «Cor», com
  «Rodar» e «Outra página» (até 10). «Usar» faz o PDF no telemóvel, e daí é o caminho de
  sempre: sobe, e o servidor lê-o página a página. Sem câmara ao vivo (recusada ou sem
  autorização do site), oferece a câmara do telemóvel e a galeria, que seguem para os mesmos
  cantos. Não corrige a curvatura de uma folha dobrada.
- Limites: tabelas saem desalinhadas e letra à mão quase não se lê; serve para encontrar, não para
  preencher valores.
- **O PDF com texto** (1.26.0, `design/pdf-com-texto.dc.html`): lido o texto de uma fotografia ou de
  um PDF digitalizado, «Descarregar o PDF com texto» faz um documento com a cara da ficha médica
  (1.27.0): a faixa do esquema de quem imprime, a marca de água e o carimbo; a imagem do documento;
  e o texto lido em letra, que o Ctrl+F encontra. Abre na pré-visualização antes de sair. Um
  original em PDF não cabe lá dentro — o documento di-lo, e «Descarregar o original» fica ao lado.
  Na saúde leva o aviso dos dados de saúde. O PDF faz-se na app e sai pela pré-visualização: o
  servidor guarda o documento original e o texto lido, e mais nada — deixou de guardar o PDF do
  Tesseract (14/12/2026), que era uma segunda cópia de cada exame.
- **Alterar e apagar um anexo** (1.25.0): o lápis de cada anexo abre a folha com o tipo, o nome, a
  validade (receitas) e o documento, que se troca ou se tira — trocar leva o texto lido do antigo.
  O caixote apaga-o, no servidor primeiro: se ele recusar, o anexo fica e a razão aparece. Apagar
  uma nota ou um anexo pergunta sempre primeiro, e diz o que vai com ele.

## 9.x A fatura nas Compras e o «mais barato» na linha (1.58.0)

- **«ler fatura» nas Compras.** Ao lado de «acrescentar artigo» (só na web, como em Dinheiro, e só
  os adultos); no computador, um botão só ícone (`codigoQr`) no cabeçalho da lista. Desde a 1.60.0
  abre a folha no modo «produtos» (ver abaixo); na 1.58.0 era a folha de Dinheiro inteira.
- **O aviso por artigo.** `maisBaratoNaLista(precos, rótulo, loja)` (`src/produtos-e-precos.js`)
  compara a loja da ida com a mais barata do `resumoDoProduto` — ao quilo quando todas as últimas
  compras têm quantidade. Só fala quando a casa sabe o preço NAS DUAS lojas e a diferença passa de
  0,05 € e de 2 % (o limiar do aviso da fatura). Sem loja marcada, ou com o artigo já apanhado,
  cala-se. A linha mostra «Mais barato em Lidl · 0,79 €» em `state.okTexto`: no telemóvel numa
  linha própria por baixo da frase do artigo; no computador no lugar dela. O cartão «Esta lista sai X € mais barata em Y»
  continua, para a lista inteira.

## 9.x A fatura nas Compras é para o catálogo, e o talão lê-se pela fotografia (1.60.0)

«A leitura de faturas das compras está igual às despesas… não foi isso que pedi.» Escolhas dele
(24/12/2026): **só produtos e preços**; a fatura vem **das duas maneiras** (talão em papel e PDF);
as letras leem-se **no próprio telemóvel**.

- **O modo «produtos»** (`<LerFatura modo="produtos">`, só nas Compras). Sem câmara ao vivo — essa
  procura o código QR, e aqui interessa o talão inteiro numa fotografia, tirada pelo seletor de
  ficheiros do telemóvel («Fotografia ou PDF»). O segundo passo é `ConfirmarProdutos`: o cartão da
  loja (NIF e data quando se sabem; o total e a conferência das linhas quando há total), o nome da
  loja (pré-preenchido pelo NIF, senão pela loja da ida) e os produtos (`ProdutosDaFatura`).
  «Guardar N preços» chama só o `confirmarProdutos`. Sem envelope, NIF do cliente, IRS, despesa
  ou lista: a despesa continua a ser de Dinheiro.
- **O talão pela fotografia.** `src/ler-talao.js` carrega o Tesseract a partir de
  `public/tesseract/` (`npm run tesseract:copiar`; tesseract.js 7.0.0, motor 7.0.0, português
  «best_int»). Tudo vem do próprio site, sem CDN e sem `blob:`. Na primeira leitura são cerca de
  5,5 MB: um dos três motores (o navegador escolhe o que sabe correr) e o português. Depois ficam
  guardados. Na 1.60.0 (mudou na 1.61.1, em baixo) a imagem ficava com 2400 px no lado maior, passa a preto e branco por um **limiar
  adaptativo** (`limiarAdaptativo`, uma janela de ~1/60 do lado menor) e lê-se no modo de página
  **6**, com `rotateAuto`. Medido num talão inclinado 2°, com sombra: em cinzento e nos modos 4 e 3
  saía 1 produto; com o limiar e o 6, os 5, mas a banana a 1,19 (o preço ao quilo); com o
  `rotateAuto`, os 5 certos e a soma igual ao total. Cerca de 1,5 s depois de carregado.
- **O texto lido** (`src/talao.js`, puro): `textoDoTalao` põe a vírgula portuguesa («0.95»,
  «1, 29»), troca «O,95» por «0,95», tira a letra do IVA no fim (também lida «À») e deixa só os números na
  linha da balança («0,935 kg x 1,19 EUR/Kkg»), para ela se juntar ao produto de cima. Daí,
  `linhasDaFatura`, o mesmo leitor do PDF. Sem código QR na fotografia, `nifDoTalao` (o primeiro
  NIF válido depois de um rótulo), `dataDoTalao` e `totalDoTalao` dão a loja, o dia e o total.
- **Um PDF sem código** lê-se neste modo: só o texto interessa. Um PDF digitalizado (sem texto)
  diz para usar a fotografia.
- **A política do site** (1.60.1). No site publicado a CSP é obrigatória, e com `script-src 'self'`
  o navegador recusava compilar o motor do Tesseract (WebAssembly). O `createWorker` nunca
  respondia, e a 1.60.0 ficou em «A ler o talão…» para sempre. A VPS passou a
  `script-src 'self' 'wasm-unsafe-eval'` (só WebAssembly do próprio site; nada de `eval` de
  JavaScript), e `servidor/nginx/seguranca.conf` voltou a ser cópia da VPS: estava em «só de
  relatório» e sem a câmara, e foi contra ela que se julgou que passava. A leitura tem um prazo
  (`PRAZO_DA_LEITURA`, 120 s, largo para os ~5,5 MB da primeira vez) e apanha o `errorHandler`
  do trabalhador. Ao rebentar, a folha diz «Não foi possível ler as letras desta fotografia…».
- **O primeiro talão verdadeiro** (1.61.1, 24/12/2026, Lidl). A 1.60.0 foi medida num talão
  DESENHADO, e no papel verdadeiro leu «tudo mal»: 3 linhas, duas delas lixo («é A MATIBANCO» a
  3,86 €, uma de 1 720,29 €). O papel térmico deixa ver o verso por transparência, e a folga fixa
  do limiar (10 níveis) apanhava-o. Medido na fotografia, variante a variante, com o mesmo Tesseract:
  - a imagem **recorta-se ao papel** (uma passagem de 1200 px acha a caixa da tinta — `caixaDaTinta`
    —, e só essa caixa se lê, da fotografia original, com 3200 px no lado maior; uma fotografia
    pequena amplia-se até ao dobro);
  - o limiar passa a **relativo**: tinta é o que está 25 % abaixo da média local, numa janela de
    1/16 do lado. O verso, cinzento-claro, fica branco;
  - as **manchas** com menos de 25 píxeis saem (`semManchas`): eram elas que, entre o nome e o
    preço, se liam como letras («1,99 A» → «1,998»).
  Resultado: 10 produtos de 10, os 10 preços certos e a soma igual ao total (32,66 €), em ~4 s; e
  o mesmo com a fotografia reduzida a 1500 px e rodada 3°. Os dois talões desenhados continuam certos.
- **O texto do talão** (1.61.1). `textoDoTalao` usa o **espaço largo** entre as duas colunas: o nome
  é o pedaço com mais letras antes do preço, e o que estiver no meio sai. Tira a letra do IVA colada
  e lida como algarismo («1,998» → «1,99»; fora da linha da balança, onde as três casas são o
  peso), e o lixo da borda no princípio e no fim do nome. `totalDoTalao` aceita «Total» mal lido
  («Total]», «Tota])»). E `produtosDoTalao` corta onde as compras acabam, sem depender da palavra
  «Total» bem lida: na linha cujo valor é a **soma das de cima**, ou numa palavra do pagamento ou
  do quadro do IVA (também mal escrita: «MATIBANCO»); e deita fora as linhas com menos de 60 %
  de letras. Provas: `__tests__/o-talao-le-se-no-telemovel.test.js`, com o texto lido desse talão
  (o NIF do cliente trocado pelo do consumidor final).

## 9.x Tirar um produto lido, logo a seguir à leitura (1.61.2)

Pedido do dono da casa (24/12/2026), depois do primeiro talão verdadeiro: «deve ser possível remover
itens logo após a captura». Havia uma maneira, escondida e com outro efeito: «Não é produto» no campo
«É o artigo da casa» ensina a casa a ignorar aquela escrita nas faturas seguintes da loja — certo para
o saco, errado para uma linha mal lida de uma fotografia.

- **«Tirar»**, à direita do preço de cada produto novo (escolhido entre duas posições, «ao lado do
  preço»). A linha tirada fica com o estado `tirado` (e `antes`, o monte de onde veio).
- **Só desta leitura.** `LerFatura` separa `todas` (o que se desenha) de `linhas` (as que contam):
  uma tirada não se guarda, não se ensina, não conta na soma contra o total nem no «mais barato»,
  e não tira nada da lista de compras. Se for um produto verdadeiro, a soma diz quanto falta.
- **Repor.** *Tirados · N*, fechado no fim da folha, devolve-a com «Repor».
- Medido a 412 e a 1280 px com a fotografia do Lidl: 10 «Tirar» de 56 × 44, «Guardar 9 preços»
  depois de tirar um, 9 produtos e 9 preços gravados e nenhum `ignorar`; o rodapé à vista.

## 9.x Criar uma casa nova na app (1.63.0)

Pergunta do dono da casa (27/12/2026): «como começo uma casa nova?». A resposta era «não se começa»:
o servidor sabia criar casas desde outubro (`casa-criar.pb.js`, a migração da responsabilidade e os
campos `casas.responsabilidade_*`, iguais no `main` e na VPS), mas o lado da app ficou nos commits de
16/10 do ramo `origin/main-ate-21-10` (717eeb3, e6b3e62, 2f43e9b, bb04c28) e nunca chegou ao `main`.
«Traz a criação de casa de outubro para o main.»

- **Dois caminhos, uma passagem pela Google.** A: «Criar a minha casa» no ecrã de entrada, o
  formulário, e a Google com `nova_casa` em `createData` (o rascunho atravessa o redireccionamento no
  `sessionStorage`, só com nomes). B: «Continuar com Google» com uma conta sem casa — o servidor recusa
  mas dá um **bilhete** (40 caracteres, 15 minutos, uso único, ligado ao e-mail que a Google confirmou);
  a app pergunta «Quer criar uma casa?» e chama `POST /api/casa/criar` sem voltar à Google.
- **O cliente não escolhe a casa nem o papel**: diz que quer criar, o nome da casa e o seu; o servidor
  cria a casa e o administrador de uma vez (e apaga a casa se o administrador falhar).
- **A responsabilidade pelos dados** (texto `v1`, `src/criar-casa.js`): sem o «aceito» a casa não nasce;
  o servidor guarda a versão, a data e o e-mail, e nem o administrador os reescreve.
- **Depois de entrar**, a app acrescenta as crianças (PIN de 6 dígitos ao acaso, sem iguais nem
  sequências) e os adultos (entram pela Google com o e-mail escrito), e mostra os PIN uma vez.
- **O que mudou em relação a outubro**: os cantos vêm do tema (`raioDoToque`, `raioDoCampo`) e o
  espaçamento é o da escala, como pedem os guardas de hoje; a dica do nome da casa pede só o apelido
  (a app acrescenta «Família»); e o subtítulo neutro do ecrã de entrada veio também. Do resto dos 19
  commits de outubro, nada mais entrou.
- **Desenvolvimento**: `scripts/oidc-falso.mjs` faz de Google contra um PocketBase LOCAL
  (`EXPO_PUBLIC_OAUTH_PROVIDER=oidc`); recusa servidores que não sejam locais.
- **Provado** num PocketBase descartável: `provar-criar-casa.mjs`, 34 provas (os dois caminhos, o
  bilhete de uso único, o e-mail que não se escolhe, as coleções fechadas); e na app, a 412 px, os dois
  caminhos de ponta a ponta — a casa, o registo da responsabilidade, o administrador, uma adulta e uma
  criança com PIN no servidor, a folha dos PIN, o rodapé à vista e nenhum erro na página.
- ⚠ **`CASAS_PERMITIDAS`**: sem esta variável no servidor, qualquer conta Google pode criar uma casa.
