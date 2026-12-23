# Checklist de Implementação vs Especificação

## ★ Estado a 10/12/2026 — versão 1.21.0

A app está publicada em **https://anossacasa.app**, com o servidor da casa na VPS (ver `README.md`).
O que mudou, versão a versão, está na própria app (Perfil → Documentação → «Novidades»,
`src/registo-app.js`); esta lista é o histórico de como se chegou até aqui, e o que está por fazer.

### Feito de 03/12 a 06/12/2026
- **1.15.0 — o visual novo**, experimental, ligado no Perfil por cada um e guardado no aparelho:
  cabeçalho claro com o título grande, rodapé em pílula com o «+», cartões e linhas de cantos
  largos, agenda em fio, envelopes em mosaico, e o Início com o «Agora» e o «pode gastar hoje».
  Desenho: `design/nova-casa.dc.html`.
- **1.16.0 — fotografias dos equipamentos**: a miniatura abre a fotografia em grande, e há até
  seis fotografias mais além da fatura e da chapa (campo `equipamentos.fotos` no servidor;
  eram doze na 1.16.0, baixadas a seis na 1.16.1).
- **1.17.0 — categorias de equipamento** geridas na Gestão da Casa, aba «Listas» (não havia sítio).
- **1.17.1** — o campo de data a meia largura já não esconde o botão do calendário.
- **1.17.2** — as fotografias do equipamento em duas linhas e uma galeria (opção D de
  `design/fotografias-do-equipamento.dc.html`).
- **1.17.3** — o caixote do lixo em cada fotografia do equipamento.
- **1.17.4** — e sobre a fotografia aberta em grande.
- **1.17.5** — sem lixo na linha da fatura (tira-se na fotografia em grande).
- **1.17.6** — o fundo desse lixo translúcido.
- **1.18.0** — o nome de cada fotografia (variante 5, «Barra de ações»): barra translúcida com o
  nome, o lápis e a câmara; campo `equipamentos.etiquetas` no servidor.
- **1.19.0** — a versão desktop (≥ 1200 px no navegador): menu lateral e os cinco ecrãs em painéis.
- **1.19.1** — no desktop, o «voltar» do navegador volta ao ecrã anterior; e a cor da urgência
  no número de cada tarefa.
- **1.19.2** — no desktop, as migalhas no topo de todos os ecrãs, vistas e folhas (opção B de
  `design/navegacao-desktop.dc.html`), em vez da seta de voltar.
- **1.19.3** — no desktop, os cartões de cada linha com a mesma altura, e os botões de um painel
  passam à linha de baixo em vez de saírem do cartão.
- **1.19.4** — no desktop, o Perfil e as folhas num diálogo ao centro (até 640 px).
- **1.19.5** — no desktop, o Perfil numa página a duas colunas, e a Documentação com as abas à
  esquerda e as Novidades numa linha do tempo.
- **1.20.0** — o desktop calmo (referência 3 de `design/cinco-referencias-de-ux.dc.html`,
  simulada em `design/simulador-desktop-calmo.dc.html`): listas com títulos finos e uma coluna
  lateral, o «Quem» no menu, a entrada rápida nas Compras. O telemóvel não mudou.
- **1.20.1** — o Perfil do desktop no desenho calmo: sem cartões, aparência e avisos à
  esquerda, a casa, a app, a sessão e o apagar na coluna lateral. E o Início deixa de ter a
  coluna principal em branco quando só há compras: diz «Nada à sua espera hoje.»
- **1.20.2** — o Dinheiro do desktop com o mês no cabeçalho (opção A de
  `design/dinheiro-tres-arranjos.dc.html`): um botão só, «Fechar» ou «Abrir» conforme o estado
  do mês, e a coluna lateral numa lista só. Sem servidor, o mês fechado passa a contar como fechado.
  E o logotipo da app no topo do menu lateral.
- **1.20.3** — Saúde: a consulta passa ao arquivo 24 h depois da hora marcada (uma conta, não
  uma escrita: `estaArquivada` em `src/store.jsx`); desarquivada à mão, fica fora.
  E a CI deixou de publicar no GitHub Pages (só corre as provas); o `baseUrl` passou à raiz.
- **1.20.4** — Saúde: com todas as consultas no arquivo, as «Arquivadas» também sumiam do ecrã.
- **1.20.5** — a marca de água do logotipo também no desktop (440 px, a mesma `MarcaDeAgua`).
- **1.20.6** — o Perfil do desktop numa só coluna (opção B de `design/perfil-cinco-arranjos.dc.html`).
- **1.20.7** — e com a largura toda da vista, como as outras páginas.
- **1.20.8** — botões compactos no desktop (formas A + B + D de
  `design/botoes-desktop-cinco-formas.dc.html`): 36 à vista com a `Folga` a devolver os 44 ao
  alvo, à largura do rótulo, e a `Regua` no lugar das filas de `Choice`. Ver `src/densidade.js`.
- **1.21.0** — o **Painel** do desktop (desenho D de `design/dashboard-cinco-desenhos.dc.html`),
  entre o Início e o Dinheiro: o disponível, o ritmo do gasto (`src/desktop/GraficoDoRitmo.jsx`),
  os envelopes com o total, as metas, as contas entre nós e o hoje. O gráfico só com despesas
  datadas (servidor); a demonstração local mostra uma frase.
- **1.22.0** — o Painel passa a ser **a casa toda**: o Semáforo (E de
  `design/painel-cinco-visuais.dc.html`) com o palco de `design/painel-rotativo.dc.html`. Uma
  faixa geral, o PALCO à largura toda com uma área de cada vez (o Dinheiro é o Painel 1.21.0:
  disponível, ritmo e envelopes), setas ← → e teclas, e sete círculos por baixo na cor do estado,
  ordenados pela urgência. A escolha guarda-se pela chave da área.
- **1.22.1** — nas Tarefas do desktop, a caixa por marcar tem a cor do grupo de urgência.
- **1.23.0** — passos, notas e «Quem vê» nas tarefas (opção A de
  `design/tarefas-subtarefas-notas-partilha.dc.html`), no telemóvel e no desktop. A folha ganha
  Passos (marcar, tirar, acrescentar), Notas (gravam ao sair da caixa) e Quem vê com Só eu · A casa ·
  Escolher; «Escolher» abre a lista dos membros (`CampoDeEscolha` com `multipla`). No servidor:
  `tarefas.passos/notas/ve` e a visibilidade «escolher», com as regras de `tarefas` e
  `tarefas_feitas` a não devolver a tarefa — nem o registo — a quem não a criou, não a faz e não
  está na lista. Migração 1793200000; prova `provar-escolher-quem-ve.mjs` (22).
- **1.23.1** — «Quem Vê» vem primeiro e «Quem Faz» depois, só com quem vê (`podemFazer`):
  «Só eu» é quem cria, «Escolher» é quem cria e a lista, «A casa» é toda a gente. Na Nova Tarefa
  o «Quem Vê» começa por escolher, o «Quem Faz» só aparece depois, e não se guarda sem essa
  escolha; a Recorrência sobe para «A Tarefa». Em «Escolher» as pessoas são as bolas do «Quem
  Faz» (`EscolherPessoa` com `varios` e `presos`), em vez do campo que abria a lista; quem
  criou está escolhido e preso. Quem fazia e deixa de ver passa a ser quem mudou a lista.
- **1.23.2** — o português da frase de «Quem Vê»: «Veem-na si» passa a «Só a vê quem a criou» ou
  «Veem-na quem a criou, o Tomás e a Mia», com o artigo pelo `fem` do membro.
- **1.32.0** — a fatura com produtos (`design/fatura-com-produtos.dc.html`, desenho B, «avança com os três montes»; e «se encontrar o mesmo produto ou semelhante mais barato noutra loja tem de me avisar»). O texto do PDF lido em linhas (`lerPdf` em `src/ler-pdf.js`), o leitor genérico e o reconhecimento em `src/fatura-linhas.js` (guarda `a-fatura-traz-os-produtos`, 20 provas), a folha em `src/ProdutosDaFatura.jsx`; coleções `produtos` e `precos` (criar, acrescentar, migração 1793800000, limpeza, âncoras; 35 provas em `provar-produtos-e-precos.mjs`). Por fazer: afinar o leitor com faturas verdadeiras do Continente, do Intermarché e do Lidl; os produtos de um talão em papel (fotografia)
- **1.33.0** — as cinco do mercado (`design/o-que-o-mercado-faz-dezembro-2.dc.html`, escolhidas 4, 5, 9, 12 e 13; desenhos em `design/cinco-do-mercado.dc.html`; «avança pela ordem, a criança vê os testes»). **13 Testes marcados**: «É um teste» no Novo Evento, a etiqueta `teste:<disciplina>` no campo `etiqueta` que já existia (`src/testes-escolares.js`, guarda `os-testes-marcados`); Início uma semana antes, Tarefas da criança duas. **5 Rever a semana**: `src/semana-da-crianca.js` sobre o livro `feitas`, folha `RevisaoDaSemana`, um `set` e uma confirmação por linha (guarda `rever-a-semana`). **4 Produtos e Preços**: `src/produtos-e-precos.js` e a folha `ProdutosEPrecos` (gráfico por loja com cor e traço, «Soltar»), sem nada novo no servidor (guarda `produtos-e-precos`). **9 Aniversários**: coleção `aniversarios`, camada da Agenda, aviso com «Prenda na lista» e «Já tratado» (o «tratado» fica no aparelho), ícone novo `bolo` (guarda `os-aniversarios`). **12 Contactos**: coleção `contactos` (só adultos), aba «Contactos» na Gestão (enchimento das abas a 5, medido: acaba em 339 a 402 px), `equipamentos.contacto`, o contacto da consulta só no aparelho (`healthContactos`), ícone novo `telefone` (guarda `os-contactos-uteis`). Servidor: migração 1793900000, 58 provas novas (53 em `provar-aniversarios-e-contactos.mjs`). Por fazer: o «Já tratado» de um aniversário não sincroniza entre telemóveis
- **1.31.1** — o cartão da Saúde do Painel (computador) conta a medicação a acabar: na cor (vermelho a dois dias ou menos), na frase (o mais urgente dos três) e na lista e linha do tempo. Visto nas fotografias da 1.31.0 no computador; guarda alargado em `a-caixa-de-medicacao-avisa`
- **1.31.0** — o que faltava das propostas do mercado (`design/o-que-o-mercado-faz-dezembro.dc.html`; decisão de 21/12: «faz»). A fatura em PDF (`src/ler-pdf.js`, pdf.js em `public/pdfjs/`; guarda `a-fatura-le-se-de-um-pdf`, 9 provas); a medicação a acabar no «Precisa de Si» (`caixasAAcabarDe`; guarda `a-caixa-de-medicacao-avisa`, 9 provas); a rotação semanal no servidor (`tarefas.roda_desde` — criar, acrescentar, migração 1793700000; 9 provas em `provar-rotacao.mjs`; guarda `a-rotacao-e-semanal`, 11 provas); as datas de 2026/27 confirmadas no Diário da República e os 308 feriados municipais (`src/feriados-municipais.js`; 4 provas novas em `fatura-irs-escola`)
- **1.30.0** — o calendário escolar escrito pela casa (`design/calendario-escolar-na-app.dc.html`; decisão de 21/12: «avança com o formulário do despacho» — desenho A). Coleção `anos_letivos` (criar, acrescentar, migração 1793600000, limpeza, âncora do `por`; 26 provas em `provar-anos-letivos.mjs`); `src/calendario-da-casa.js` ganha o formulário (`anoDoFormulario`, `formularioDoAno`, `problemaDoFormulario`, `calendarioEscolar`, `anoLetivoEmFalta`); a folha *Escola e Feriados* ganha os anos letivos e o formulário; o Início lembra o ano em falta a partir de 1 de julho. Guarda `o-calendario-escolar-escrito-pela-casa` (22 provas)
  - [x] **Na casa:** a migração 1793600000 está no servidor, e o `acrescentar-campos.mjs` por túnel de 22/12/2026 conferiu os campos sem nada a fazer
- **1.29.0** — fatura pelo código QR, IRS por pessoa e escola/feriados na Agenda (`design/fatura-irs-escola.dc.html`; decisão de 21/12: «avança com a mistura que recomendaste» — B, C com o prazo do D, A). `src/fatura-qr.js` e `src/calendario-da-casa.js` puros, com 32 provas em `__tests__/fatura-irs-escola.test.js`; `src/LerFatura.jsx` (o `jsqr` no navegador), `src/sheets/IrsDoAno.jsx`, `src/sheets/CamadasDaAgenda.jsx`. Servidor: sete campos em `despesas` (com a âncora do `pessoa_irs`), `nifs_membros`, `irs_confirmadas` e `preferencias.agenda_camadas` — criar, acrescentar e migração 1793500000 —, 34 provas em `provar-irs.mjs`, quatro ataques novos nas relações ancoradas, e os NIF no «Começar de Zero».
  - [x] **Na casa:** os 8 campos, 2 coleções e 1 regra — pela migração 1793500000, no reinício de 21/12; o `acrescentar-campos.mjs` por túnel conferiu e não teve nada a fazer
  - [x] Confirmar as datas do calendário escolar 2026/27 no Diário da República (Despacho n.º 10430/2026) — feito na 1.31.0; esta linha ficou por marcar até 23/12/2026
  - [x] Ler o código de um PDF — feito na 1.31.0 (21/12/2026): a primeira, a última e a segunda página desenham-se com o pdf.js e o código procura-se nelas (`src/ler-pdf.js`, guarda `a-fatura-le-se-de-um-pdf`). Esta linha ficou por marcar até 23/12
- **1.28.0** — «Digitalizar» (`design/digitalizar-documento.dc.html`; decisão de 15/12: avança, ao lado do «Fotografar», em «Documento» por omissão). `src/digitalizar-imagem.js` é puro e provado em Node: a homografia, a folha encontrada como a maior mancha clara (Otsu, a maior região ligada, o contorno convexo e o quadrilátero de maior área), o endireitar bilinear com uma margem de 0,8 % para dentro, o modo «Documento» (limiar adaptativo por imagem integral, com o valor absoluto nas manchas escuras) e o PDF escrito à mão (um JPEG por página, `DCTDecode`). `src/Digitalizar.jsx` é a folha: a câmara ao vivo (`getUserMedia`), a deteção três vezes por segundo, a fotografia que se tira sozinha com a folha parada, os cantos de 44 com lupa, «Rodar», «Outra página» (até 10) e o PDF em `data:`. Só na web e só onde se aceita PDF (saúde, fatura, contrato). Sem OpenCV — o desenho previa-o (~9 MB e WebAssembly). Guarda `digitalizar` (25 provas). Provado na demonstração com uma câmara falsa do Chrome (uma folha de lado numa mesa) e o PDF aberto pelo `pdfinfo`/`pdftoppm` da VPS
  - [x] **No nginx:** `Permissions-Policy` passa de `camera=()` a `camera=(self)` — está no servidor (conferido a 22/12/2026). Sem isso o navegador recusa a câmara ao vivo, e «Digitalizar» oferece a câmara do telemóvel e a galeria, que seguem para os mesmos cantos
- **1.27.3** — a leitura passa a `tesseract … --psm 1` (deteção de orientação, pacote `osd`) e a 2000 px em vez de 3200: um relatório de TAC fotografado ao contrário saía de pernas para o ar, e uma fotografia de iPhone a 3200 px esgotou a memória da VPS (1 CPU, 856 MB) ao lado de um PocketBase de provas. Fotografia de teste `relatorio-ao-contrario.jpg` (página ao contrário, sem EXIF); a prova falha com o hook anterior (28/1) e passa com o novo (29/29). Instalado na casa a 15/12, base antes em `/root/antes-da-orientacao-20261215-204434.db`
- **1.27.2** — o Safari do iOS ampliava a página ao tocar num campo com letra abaixo de 16 px (64 dos 68 campos) e não voltava atrás. `public/sem-zoom-no-ios.js` acrescenta `maximum-scale=1` ao viewport só no iOS (onde não trava o zoom de dois dedos); num ficheiro e não embutido, por causa do `script-src 'self'` da política de segurança. Guarda `o-iphone-nao-amplia-ao-escrever`
- **1.27.1** — a moldura do `PreVisualizarPDF` encolhia (altura fixa de 2200 numa coluna flex com `flexShrink: 1`): a 402 px o papel ocupava 209 de 430. A altura passa a ser `alturaDaMoldura(escala)` (a caixa desfeita a escala) com `flexShrink: 0`, e o documento rola dentro dela. Guarda `a-pre-visualizacao-enche-a-caixa`
- **Servidor, 14/12/2026** — o hook da leitura deixa de gerar o PDF do Tesseract (`ler-texto-comum.js`: só `txt`, sem `pdfunite` nem `pdfs_com_texto+`); a casa não tinha nenhum. 28 provas no `provar-texto-lido.mjs`, com o Tesseract num descartável na VPS; guarda novo em `pdf-com-texto`. Base antes em `/root/antes-de-tirar-o-pdf-do-servidor-20261214-181848.db`
- **1.27.0** — o PDF com texto no molde da ficha médica: `src/exportar-texto-lido.js` (`documentoComTextoLido`, pelo `paginaDaApp`) com a imagem em `data:` e o texto lido em parágrafos; o `TextoLido` passa a `onExportar` e os três sítios (saúde, equipamento, contrato) abrem o `PreVisualizarPDF`. Sai do cliente o `pdfComTexto`/`pdfComTextoDe`: o servidor continua a gerar o PDF do Tesseract, que a app deixou de usar. Guardas `pdf-com-texto` e `o-pdf-mostra-se-antes-de-sair` (seis que exportam)
- **1.26.0** — o PDF com texto (`design/pdf-com-texto.dc.html`): campos `pdfs_com_texto`/`pdfs_texto` nas três coleções (criar, acrescentar e migração 1793400000), o hook gera-o na mesma leitura (`tesseract txt pdf`, `pdfunite`), e «Descarregar o PDF com texto» / «Descarregar o original» no `TextoLido`. 29 provas no `provar-texto-lido.mjs`, com a fotografia deitada e um PDF digitalizado de duas páginas (`analises-digitalizadas.pdf`); guarda `pdf-com-texto`
- **1.25.0** — os anexos de saúde alteram-se e apagam-se (`alterarAnexoSaude`/`apagarAnexoSaude`, `alterarAnexoDeSaude`/`apagarAnexoDeSaude`; lápide `healthDocsGone` para as sementes), e apagar uma nota ou um anexo passa por um `Confirm`. 6 provas novas no `provar-texto-lido.mjs` (24); guarda `anexos-alteram-se-e-apagar-pergunta`
- **1.24.1** — a fotografia lê-se direita: o Tesseract ignorava a orientação EXIF e leu um relatório deitado como lixo; o hook endireita-a com a miniatura do próprio PocketBase (`createThumb`, `AutoOrientation`) e reduz a 3200 px. Prova nova com `db/pocketbase/relatorio-deitado.jpg` (falha com o hook antigo)
- **1.24.0** — anexos com PDF e o texto lido (`design/anexos-pdf-e-ocr.dc.html`), nos quatro sítios
  que levam ficheiros: a fatura e as fotografias de um equipamento, o documento de um contrato e um
  anexo de saúde. A peça comum `src/AnexarDocumento.jsx`: Fotografar · Galeria · PDF (o PDF só onde
  é documento) e o interruptor «Ler o texto do documento», desligado por omissão. O servidor lê
  (`pb_hooks/ler-texto.pb.js`: `pdftotext` num PDF com texto, `pdftoppm` + Tesseract num
  digitalizado ou numa fotografia), de minuto a minuto; o texto fica em `textos` na própria linha,
  com as regras dela, e o cliente nunca o escreve. A pesquisa do Início procura também no texto
  lido. Campos `textos`/`ler_pendente` nos três sítios e migração 1793300000; 18 provas em
  `provar-texto-lido.mjs`.
  - [x] **Na VPS:** `tesseract` (eng, osd, por), `pdftotext` e `pdftoppm` instalados (conferido a 22/12/2026).
    Sem eles, um PDF com texto não se lê e uma fotografia fica com «A leitura de texto ainda não
    está instalada no servidor da casa.»
- Provas: o módulo de sincronização passou a carregar no Jest; sem os avisos do React.

### Feito de 30/11 a 02/12/2026
- Compras: os artigos guardam-se (a ida abre-se sozinha), o corredor «-», o «Só eu».
- Dinheiro: envelope a zero; os envelopes de origem passam a existir no servidor.
- Agenda: os próximos cinco eventos num dia vazio; a importação da Google sem duplicados.
- Saúde: alterar o dia e a hora de uma consulta (com o evento); partilhar a ficha com outro
  adulto, só leitura; a caixa das notas já não perde o foco.
- Tarefas: «Só eu»; «Concluir até» com dia e hora; conclusão automática à hora marcada; o
  Arquivo; os avisos pela Google Calendar, configuráveis no Perfil.
- A App: aviso de data que já passou; Política de Privacidade e Termos.
- Segurança (exame de 30/11): documentos protegidos; bloqueio do PIN por conta; «Começar de Zero»
  com todos os administradores no servidor; os scripts só falam com servidores locais; CSP em
  modo de relatório; VPS actualizada.

### Por fazer
- [—] **Avisos B — notificações da própria app** (push): serviço de envio na VPS, chaves VAPID,
      registo de cada telemóvel, app instalável. **Decidido a 23/12/2026: não é para fazer** — os
      avisos vão pela Google.
- [x] **Cópias no Google Drive**: sobem cifradas todas as noites às 03:30 e ficam 30 dias
      (confirmado a 02/12/2026: a de 02/12 descarregada de volta é igual à original). A chave de
      cifra está guardada também fora da VPS, num gestor de palavras-passe do dono da casa.
- [—] **Correio**: a TransIP bloqueia o SMTP de saída — pedir à Amen que o levante. O resto está
      configurado (Gmail, remetente geral@anossacasa.app, SPF). **Decidido a 23/12/2026: não é para
      fazer.**
- [x] **CSP**: obrigatória desde 22/12/2026. Antes ensaiou-se a app inteira com ela obrigatória
      (fatura em PDF, câmara, pré-visualização, telemóvel e computador): zero bloqueios. Cópia da
      configuração anterior em `/root/seguranca.conf.antes-csp-20261222-233535`.
- [x] **«Começar de Zero»**: cada administrador confirma no próprio telemóvel (1.46.0, opção A de
      `design/comecar-de-zero-no-telemovel-de-cada-um.dc.html`): o pedido aparece no «Precisa de
      Si» dos outros administradores. Duas rotas novas no `limpar-casa.pb.js` e 9 provas;
      ensaiado com dois navegadores contra um descartável, a 402 e a 1440.
- [x] **Provas do servidor todas verdes** (22/12/2026): 46 ficheiros, 898 provas. As 3 da agenda
      não precisavam de credencial verdadeira — o `/ligar` só monta o endereço; a prova põe um
      cliente Google inventado quando o servidor não tem nenhum, e repõe-no no fim.
- [—] **O resumo diário**: a preferência guarda-se, mas nada o envia. **Decidido a 23/12/2026: não é
      para fazer** (dependia do correio).
- [x] **Uma folha aberta atravessa os 1200 px, com o que se escreveu** (1.52.0, opção B de
      `design/o-ecra-atravessa-os-1200.dc.html`): o ecrã do separador (Tarefas, Agenda, Compras,
      Dinheiro) monta-se uma vez, na raiz da app; no telemóvel entrega o conteúdo a um lugar dentro da
      área que rola (`src/LugarDoEcra.jsx`), no computador só desenha as folhas e a página pede-as.
      Guarda `a-folha-atravessa-os-1200`; medido no navegador nos dois sentidos.
- [x] **A app da criança no computador** (1.53.0, opção A de
      `design/a-crianca-no-visual-novo-e-no-computador.dc.html`): menu lateral com Tarefas, Compras e
      O Meu Cofre, «Procurar», «O meu perfil» e «Terminar sessão»; nas Tarefas, o cofre ao lado. A
      árvore tem a mesma forma nos dois tamanhos, e uma folha aberta atravessa os 1200 px.
      As peças do menu partilhadas vivem em `src/desktop/PecasDoMenu.jsx`.
- [x] **O filtro de pessoa e o dia da Agenda atravessam os 1200 px** (1.50.0, opção A de
      `design/o-ecra-atravessa-os-1200.dc.html`): vivem na raiz da app, ao lado do separador. A
      página já ficava — esta linha dizia que se perdia, e não se perdia.
- [x] **Os botões do computador ficam com canto de 16, e não em pílula** — decidido a 23/12/2026
      com `design/botoes-em-pilula-no-computador.dc.html` (opção A). Não era uma falha: é a regra
      de 07/09/2026, uma forma só para tudo o que se toca, nos dois aparelhos. Num botão de 36 a
      pílula seria canto 18 — 2 px —, e a pílula só nos botões punha duas formas lado a lado.
- [x] **O visual novo acompanha a pessoa entre aparelhos** (1.52.0): `preferencias.visual` — `novo`
      ou `sempre`; vazio é «ainda não escolheu», e o aparelho sobe o que tinha. Criar, acrescentar e
      migração 1794400000. Guarda `o-visual-acompanha-a-pessoa`.
- [x] **O visual novo na app da criança** (1.53.0, opção A do mesmo desenho): liga-o ela, em «O meu
      perfil», e guarda-se na linha dela em `preferencias.visual`. Cabeçalho claro, rodapé em pílula,
      e os cantos da regra de dois. Guarda `a-crianca-no-visual-novo-e-no-computador`.
- [x] **Os campos no visual novo têm o canto dos botões** (1.48.0, opção A de
      `design/cantos-dos-campos-no-visual-novo.dc.html`): `raioDoCampo(t)` em 77 campos de 32
      ficheiros; guarda `o-campo-tem-o-canto-do-botao`.
- [x] **Tudo o que se toca, no visual novo, tem o canto de 16** (1.49.0, opção A de
      `design/botoes-a-6-no-visual-novo.dc.html`): 69 tocáveis que tinham o 6 escrito à mão passam a
      `raioDoToque(t)`; guarda `o-que-se-toca-tem-um-canto-so`. A entrada e a app da criança ficam a 6.
- [x] **Os cantos são dois, em toda a app** (1.51.0, «normaliza tudo de uma vez»): peça 16 / 6,
      cartão e diálogo 24 / 8; no computador 16 e 24. Os 53 que restavam passaram a `raioDaPeca`,
      `raioDoCartao` e `R_INNER`; guarda `os-cantos-sao-dois`.
- [x] **A mesma linha tem a mesma altura** (1.52.1, «ajusta sempre»): a pesquisa do Início, no
      computador, passou de 44 a 36 desenhados, como os botões ao lado; o alvo fica nos 44. Guarda
      `a-mesma-linha-tem-a-mesma-altura`, que enumera as peças de cada `<Cabecalho>`.
- [x] **Equipamentos**: a bateria completa de provas do servidor contra um descartável correu a
      22/12/2026 com o resto — 46 ficheiros, 898 provas, todas verdes.
- [x] **O que ficou das listas antigas** (conferido no código a 23/12/2026; o pormenor está em cada
      secção abaixo). Feitas na 1.44.0: «Outra loja…», o rendimento na folha do envelope e a folha
      de arranque depois de «Começar de Zero». Decididas a 23/12/2026 com
      `design/o-que-falta-decidir.dc.html` («avança com as recomendadas nas quatro»), na 1.45.0:
      os 51 `gap: 12` passaram a 8 (C; guarda `o-espacamento-e-da-escala`, que congela também os
      58 `gap` fora da escala que restam — 10, 14, 6, 5, 3, 1); a linha do envelope não fica
      tocável e há «alterar os limites» para o administrador (B); «Gerir consulta» fica o
      acordeão (A). ⚠ O desenho do selector de membro descrevia-o como pastilhas, e é o
      `EscolherPessoa` — as bolas que todas as folhas usam para escolher uma pessoa. Decidido a
      23/12/2026, com isso à vista: «deixa as bolas de membro como estão».

## 1. NAVEGAÇÃO & LAYOUT ✅
- [x] Navbar Storm Blue com linhas de largura total
- [x] Menu inferior de cinco entradas (Início, Dinheiro, Tarefas, Compras, Agenda)
- [x] Cinco separadores ligados com estado partilhado
- [x] Avatar no cabeçalho para Gestão da Casa e Perfil

## 2. AUTENTICAÇÃO & ENTRADA
- [x] Entrar — Continuar com Google
- [x] Modo Criança — PIN de 6 dígitos (1.33.1: a entrada e «O Meu PIN» diziam 4)
- [x] Ao entrar — os eventos novos do Google Calendar — feito noutra forma: «Adicionar N eventos», «Quem vê» em três níveis (inclui «Só eu») e «Agora não» (`GoogleCalendarImportModal`)

## 3. DINHEIRO & FINANÇAS
- [x] Registar Despesa — valor, envelope, quem pagou
- [x] Acertar Contas — pagamento parcial (Tudo, Metade, Valor)
- [x] Limite de um envelope — muda-se na Gestão («Editar Envelope»), que mostra o rendimento, o atribuído e a sobra desde a 1.44.0; no Dinheiro, «alterar os limites» leva lá o administrador (1.45.0); a linha não é tocável, por causa do «Reforçar» dentro dela
- [x] Mover Dinheiro — botão «mover dinheiro entre envelopes» e «Reforçar» nos envelopes no limite
- [x] **O ORÇAMENTO vive na base de dados** (05/09/2026), com **13 provas** em
      `provar-orcamento.mjs`.
      - os envelopes eram **sementes no código** (`ENV_BASE`): a lista da casa
        não existia em lado nenhum, e «criar um envelope» acrescentava uma
        chave a um mapa de limites — que o ecrã nem sequer lia. Agora vêm do
        servidor quando há um, e as sementes ficam para quem corre sem rede.
      - ⚠ **e o `envMove` era um SALDO ESCRITO.** Um mapa `nome → número` que
        cada telefone reescrevia por inteiro: se a Rita movesse 50 € da
        Mercearia para o Lazer e o Tomás 30 € do Lazer para a Casa, o último a
        gravar apagava o outro. É o INVARIANTE #2 ao contrário, e o CLAUDE.md
        descreve esta consequência exacta — «a diferença entre uma app que
        funciona a dois e uma que perde dinheiro».
        Passou a ser a **soma das `transferencias`**, que são aditivas e têm
        chave de idempotência. Há uma prova que move dos dois telemóveis e
        exige que as duas contem, e outra que exige que a soma de todos os
        ajustes seja **zero** — mover dinheiro redistribui, não cria.
      - ⚠ **quinto** buraco de casa-cruzada, e nos dois sítios onde há dinheiro:
        `transferencias.de_envelope`/`para_envelope` e `despesas.envelope`. Uma
        adulta de outra casa movia dinheiro entre os envelopes desta, e lançava
        despesas contra eles — e o orçamento desta família mostrava-as gastas.
      - ~~falta: os limites do mês, o abrir e o fechar do mês, e o apagar de um
        envelope~~ — feitos depois: `meses.limites`, `abrirMes` em `src/sync.js`
        e `apagarEnvelope` (conferido no código a 23/12/2026).
- [x] Dinheiro — ver envelope Mercearia após compras
- [x] Marcar como Pago — acertar contas
- [x] **Contas fixas com prazo** (12/09/2026, a quarta das dez funcionalidades de
      `design/dez-funcionalidades.dc.html`). Coleção `contas_fixas` (nome, valor, dia do
      mês, envelope, quem paga) e o campo `despesas.conta_fixa`, nos dois sítios.
      - ⚠ **«paga» não é um campo**: é a despesa do mês com `conta_fixa` a apontar
        (INVARIANTE #2). Marcar como paga regista uma despesa NORMAL — o gasto e o
        acerto mexem — e a segunda do mês colide na chave `conta-fixa:<id>:<AAAA-MM>`,
        que é o índice `(casa, idem_key)` que as despesas já tinham. A fila trata a
        colisão como «já lá está», e é isso mesmo.
      - o vencimento respeita o mês: a conta do dia 31 vence a 30 de setembro.
      - a Agenda mostra a conta no dia (este mês e o seguinte), sem a deixar editar; o
        «Precisa de Si» avisa dois dias antes e fica a vermelho depois de vencer. A
        criança não recebe a lista — é orçamento — nem do servidor nem da loja.
      - guarda: `__tests__/as-contas-fixas.test.js`; provas: `provar-contas-fixas.mjs`
        (11) e três ataques novos em `provar-relacoes-ancoradas.mjs`.
      - visto no navegador como António (12/09/2026): a secção com o aviso de vazio e
        «acrescentar conta fixa», rodapé no sítio. ⚠ Só à segunda: o painel esteve a
        servir o bundle do checkout PRINCIPAL por causa de uma junção do `node_modules`
        no worktree — ver a classe 38 e seguintes na memória.
- [x] Abrir o mês — distribuir rendimento e reiniciar — folha «Abrir Mês»
- [x] Fecho do mês — arquivar e levar para uma meta — os 30 % saíram (1.11.0): leva-se o valor em euros que quem administra escolher

## 4. GESTÃO DA CASA (Admin)
- [x] Gestão da Casa — no avatar (rendimento, semanada, divisão, envelopes)
- [x] Papéis — mudam-se na ficha do membro (tocar na pastilha foi recusado: erro #6); confirmação feita na 1.41.1, com as frases do protótipo
- [x] Lojas — criar, renomear, apagar supermercados — na Gestão e em «Como fazemos as compras»
- [x] Membros e PIN — definir PIN das crianças — `pinError` recusa iguais, sequências e repetidos
- [x] Especialidades — em Marcar Consulta, no «Gerir» ao lado do campo (secção 8)

## 5. TAREFAS & PONTOS
- [x] Tarefas — toque para concluir, pontos recalculam
- [x] **As tarefas e a agenda SOBEM** (04/09/2026). Até aqui a base de dados
      tinha 31 coleções e o cliente escrevia em **10**: as tarefas e a agenda —
      as duas coisas para que a app mais serve — viviam só no telefone de quem
      as escreveu, e dois telefones nunca se viam.
      - `tarefas`, `tarefas_feitas` e `eventos`, com **30 provas de regra** e
        **13 de ponta a ponta** pelo cliente a sério contra o servidor a sério
      - ⚠ **marcar é ADITIVO**: cria uma linha em `tarefas_feitas`, e desmarcar
        apaga-a. Nunca um booleano «feita» na tarefa. O índice único em
        (tarefa, dia) faz dois telefones **colidirem em vez de se anularem**, e
        uma colisão quer dizer «já estava marcada» — que é o estado pedido.
      - ⚠ os `eventos` tinham `partilhado`, um BOOLEANO, e a app tem **três**
        níveis. O do meio é o que mais importa: a consulta de uma criança entra
        como «adultos», e com um booleano ou a criança passava a vê-la, ou o
        outro adulto deixava de a ver. Passou a `select`, e a regra do servidor
        é a tradução literal do `podeVerEvento`.
      - a folha «Nova Tarefa» deixou de escrever direto na loja: uma escrita
        numa folha é uma escrita sem sítio onde a sincronização possa viver
      - ⚠ **três buracos de casa-cruzada**, todos com a mesma forma: uma regra
        que fala de uma RELAÇÃO tem de perguntar de que casa é a relação, não
        de que casa se diz a linha. O `casa` da linha é escolhido por quem
        escreve. Apareceu em `eventos.responsavel`, `eventos.episodio`,
        `tarefas.atribuido_a` e `tarefas_feitas.tarefa` — e este último só se
        viu depois de eu alargar a regra a «ou é adulto», porque a vizinha de
        outra casa **também** é adulta. A regra apertada escondia-o.
      - ⚠ e a regra do `tarefas_feitas` era mais apertada do que a app: dizia
        «só a tarefa a si atribuída», e o `tapTask` deixa um adulto dar por
        feita a tarefa de uma criança. A marcação era recusada, caía na fila, e
        ficava feita no telefone dela e por fazer no dele — **em silêncio**.
        Apanhado pela prova de ponta a ponta.
      - ⚠ **e eu disse mais do que era verdade.** O commit `b0cd9d2` afirma que
        «as tarefas e a agenda passam a viver na base de dados». A LEITURA da
        agenda passou — os eventos do servidor apareciam — e **nada escrevia
        lá**: o `sync.eventoDaCasa` existia e ninguém o chamava. Corrigido em
        05/09/2026, com um guarda para o género de defeito (abaixo).
      - **falta ainda**: a ordem à mão (`taskOrder`).
- [x] ⚠ **Toda a relação para dentro da casa está ancorada à casa** — o guarda
      em `db/pocketbase/provar-relacoes-ancoradas.mjs`, escrito em 05/09/2026
      depois de o dono da casa perguntar o óbvio: «quando verificas isto várias
      vezes, não achas que vale a pena olhar com muito mais atenção e resolver
      de vez?»
      Eu tinha corrigido a MESMA falha **cinco vezes**, uma de cada vez, sempre
      depois de uma prova a apanhar por acaso. O levantamento completo mostrou
      **doze** relações; **três** ainda estavam soltas — `listas_compras.loja`,
      `artigos.lista`, `manutencoes.equipamento` — e duas delas exploráveis.
      - o guarda tem **duas metades**, e são precisas as duas: a **estática**
        enumera as coleções do servidor e exige a âncora (é completa — apanha a
        coleção que ainda não existe); a **dinâmica** monta duas casas e ataca
        mesmo, uma tentativa por relação (é a que prova que a regra faz o que
        diz). A estática sozinha aceitava uma regra que menciona a âncora sem a
        impor; a dinâmica sozinha só cobre o que eu me lembrei de tentar.
      - ⚠ e ele apanhou **dois defeitos meus**: faltava-me um ataque ao
        `transferencias.para_envelope`, e a primeira versão da metade estática
        juntava a `createRule` e a `updateRule` num texto só — a âncora numa
        salvava a outra. Confere-se cada regra sozinha.
      - corre **primeiro** no `db:provar`: se as âncoras estiverem mal, o resto
        não interessa.
- [x] ⚠ **Nenhuma função de escrita fica sem quem a chame** — o guarda em
      `__tests__/nenhuma-escrita-sem-quem-a-chame.test.js`, escrito em
      05/09/2026 depois de contar quantas havia. Eram **oito**:
      | função | consequência |
      |---|---|
      | `despesa` | as despesas nunca chegavam ao servidor |
      | `acerto` | nem o acerto de contas entre os adultos |
      | `eventoDaCasa` | escrita por mim no dia anterior, nunca ligada |
      | `alterarEvento` | editar um evento ficava num telefone |
      | `alterarTarefa` | reatribuir uma tarefa também |
      | `confirmarTarefaFeita` | os pontos ficavam por confirmar para sempre |
      | `receitaDeSaude` | a receita não chegava a quem ia à farmácia |
      | `decisaoDeSaude` | idem |

      É o mesmo padrão que este projeto já nomeou duas vezes — «o mesmo andaime
      sem obra que as tarefas tinham», sobre o `itemGone`, e o `addHealthRecord`
      que existia e nada chamava. Uma função de escrita sem chamador **não dá
      erro nenhum**: as provas do servidor passam, porque chamam-na
      diretamente, e a app não a usa.

      O guarda LÊ as exportações do `sync.js` em vez de as listar à mão — uma
      lista escrita à mão envelhece na próxima função que alguém escrever.
- [x] **As REGRAS DA CASA sobem** (04/09/2026): o valor do ponto, o dia de
      pagamento, a divisão a meias, o interruptor dos pontos, o rendimento, os
      **papéis** e os **PINs**. **19 provas** em `provar-regras-da-casa.mjs`.
      - ⚠ o papel e o PIN eram os mais graves da lista, porque não são
        aparência: decidem o que o servidor DEVOLVE. A Rita promovia o Tomás e
        o servidor continuava a recusar-lhe a Gestão; punha o PIN do Léo e ele
        não entrava no telemóvel dele.
      - ⚠ o **PIN vai por uma ROTA** (`pb_hooks/pin.pb.js`), não por um update
        da coleção: o PocketBase exige `oldPassword` para mudar uma
        palavra-passe, e quem põe o PIN de uma criança de sete anos não sabe o
        antigo — o objetivo é muitas vezes não saber. A app fazia o update e
        apanhava a recusa num `.catch(() => {})`: **falhava em silêncio**. A
        rota valida a qualidade do PIN outra vez do lado do servidor, recusa um
        adulto, e recusa uma criança de outra casa.
      - ⚠ o `valor_ponto` do servidor tinha `min: 0.01` e eu tinha baixado o
        ecrã a 0 no dia anterior: a escolha de 0 € era aceite no telefone e
        recusada ao subir. Mesma forma de falha silenciosa do `tarefas_feitas`.
      - ⚠ e um defeito no próprio `criar-colecoes.mjs`: numa casa habitada, o
        `casas` e o `membros` são **preservados** — e «preservado» estava a
        significar «intocado». Os campos novos nunca lhes chegavam. Corri o
        script, ele disse «criadas», e nem o `pontos_ligados` nem o mínimo do
        `valor_ponto` estavam lá. Numa base vazia funcionava; na casa a sério —
        a única que interessa — não fazia nada.
- [x] **As três listas da casa sobem** — especialidades, categorias de
      equipamento e lojas. Têm a mesma forma no servidor (`casa`, `nome`) e por
      isso levam uma tradução só: três funções, não três cópias de três.
      - a loja continua a guardá-las como listas de **texto** — é o que oito
        ecrãs leem — e um mapa `nome → id` à parte é o que permite renomear e
        apagar do lado do servidor
      - ⚠ **renomear guarda a linha.** O `mudarListaDaCasa` compara a lista
        antes e depois, e um a sair com um a entrar **na mesma posição** é um
        renomear, não apagar-e-criar. A diferença importa: uma loja apagada
        leva atrás — ou trava — as listas de compras que a referem, e voltaria
        com id novo e sem histórico.
      - ⚠ e uma **fusão** de especialidades não é um renomear: quando o nome
        novo já existe, a linha antiga **apaga-se**. Renomeá-la deixava duas
        linhas com o mesmo nome, que é o defeito que a fusão existe para evitar.
      - ✅ **decidido em 05/09/2026: manda o servidor.** Só quem administra a
        casa cria, renomeia ou apaga uma especialidade — e a app diz agora o
        mesmo, e di-lo ANTES de tentar. As três funções exigem `quem`, e sem
        ele a chamada é recusada: um esquecimento não abre a porta. A quem não
        administra, o botão «Gerir» não aparece, e o estado vazio diz-lhe a
        quem pedir.
- [x] **Os pontos são OPCIONAIS** (04/09/2026, a pedido do dono da casa):
      «atribuir pontos a tarefas deve ser opcional — poder ligar e desligar, e
      se estiver ligado pode-se atribuir qualquer valor, mesmo 0 €».
      - um interruptor em Gestão da Casa → Semanada. Ligado por omissão, porque
        é o que a app fazia — e **ausente lê-se como ligado**, senão uma casa
        gravada antes disto ficava sem pontos, em silêncio, ao actualizar.
      - o valor do ponto desce a **0 €**; o mínimo era 0,01 €, o que obrigava os
        pontos a valer sempre algo. A zero, contam e não valem dinheiro — e as
        frases que falavam de euros dão lugar a frases que não mentem, em quatro
        sítios.
      - desligado, sai do ecrã: a semanada das crianças, as pastilhas de pontos
        nas tarefas e no Início, o campo «Pontos de bónus» ao criar uma tarefa,
        o cartão «Pontos da semana» no modo criança, e o «Pagar Semanada» no
        cofre. O cofre **fica** — um bónus não é um ponto.
      - ⚠ **desligar não apaga nada.** Os pontos são somas de movimentos
        (INVARIANTE #2) e ficam onde estão; voltar a ligar traz os mesmos
        números. Há uma prova que desliga, confere o estado, liga e exige a
        igualdade — porque «limpar ao desligar» seria perda de dados
        disfarçada de arrumação.
      - ⚠ e uma prova apanhou um defeito visual meu: o `Toggle` desenha **só** o
        interruptor (o `label` dele é o rótulo de acessibilidade), e eu tinha-o
        posto sem texto ao lado. Ficava um interruptor sem nome.
- [x] Nova Tarefa — partilha — «Quem vê» em três níveis
- [x] Lápis na tarefa — reatribuir, mudar pontos, remover — remover com confirmação
- [x] Recorrência — «feita hoje · volta amanhã» — `format.js`
- [x] Prazo — «hoje às 18:00», «atrasada 1 dia» a vermelho — `format.js`
- [x] Urgência — cores por grupo — `URG` em `Tarefas.jsx`
- [x] Ordem — renumeração 1, 2, 3 e arrastar dentro do grupo — `ListaArrastavel` com `grupoDe`
- [x] Paginação — total à esquerda, setas à direita — a página tem 12 itens, não 10 (`PAGINA` em `ui.jsx`)
- [x] Confirmação de tarefas — criança marca, pais confirmam — estado «aguarda» e «Confirmar»

## 6. COMPRAS & LOJA
- [x] Compras — Iniciar Compras abre modo de loja
- [x] Fechar conta — despesa entra no envelope Mercearia
- [x] Adicionar Artigo — corredor e se é habitual — o «habitual» passou a ritmo (1.37.0)
- [x] Lápis do artigo — remove com confirmação; «adiar» feito na 1.42.0 (estado `adiado`, secção «Para a Próxima Ida»)
- [x] Artigos ordenáveis à mão — arrastando na lista, por corredor, e não no lápis
- [x] Todos — primeira aba, na ordem do corredor — `ModoCompras.jsx`
- [x] Carrinho — preço, sem stock, validação — `Carrinho.jsx`
- [x] Ordem do corredor — passos por corredor com o preço costumado — `ModoCompras.jsx`
- [x] Últimas compras — data, loja, quem, total, repetir — o ecrã mostra 10; o histórico guarda um ano desde a 1.40.1 (`idasQueFicam`)
- [x] Quem vai às compras — quem, quando e onde — «A Próxima Ida»
- [x] Lojas — «outra loja…» na folha «Onde» cria a loja e marca-a para a ida (1.44.0)

- [x] **A ementa da semana é opcional** (12/09/2026). O dono da casa viu sete linhas de «Sem
      jantar marcado» e pediu opções (`design/ementa-opcional.dc.html`); escolheu A e C.
      - A: `casas.ementa_desligada`, regra da casa como o `pontos_ligados` (nos dois
        sítios, na tradução `REGRA_NO_SERVIDOR`, interruptor na Gestão). ⚠ **Pela
        NEGATIVA**: a primeira versão era `ementa_ligada`, e um `bool` acrescentado a uma
        coleção com linhas nasce a `false` — a casa a sério ficou com a ementa desligada
        no instante em que o campo chegou ao servidor. «Ausente lê-se como ligado» só vale
        enquanto o campo NÃO existe; um interruptor novo com predefinição ligada guarda-se
        pela negativa. Desligar não apaga pratos nem jantares; a secção sai das Compras e
        o «Jantar de hoje» da criança.
      - C: ligada, só os dias com jantar; sem nenhum, uma linha «Planear a semana» que
        abre os sete. Guarda: `__tests__/a-ementa-e-opcional.test.js`.
      - ⚠ **13/09/2026 — a ementa saiu da interface.** O dono da casa, ao ver «Sem jantares
        marcados · Planear»: «remove esta funcionalidade, poderá ser implementada em futuras
        versões, mas não agora». Saíram a secção das Compras, as folhas `JantarDoDia` e
        `NovoPrato`, o interruptor da Gestão, o «Jantar de hoje» da criança e os pratos na
        pesquisa. Ficam, dormentes: as coleções `pratos`/`ementa`, `casas.ementa_desligada`,
        a loja (`criarPrato`, `marcarJantar`, `oQueFalta`…) e o `sync`. Para voltar: repor os
        ecrãs a partir do commit anterior a esta data. Guarda: `a-ementa-da-semana` («está
        FORA da interface»).

## 7. AGENDA & EVENTOS
- [x] Agendar — campo de texto + popup (calendário em cima, roller hora/minuto em baixo)
- [x] Calendário — «Ver mês» no telemóvel — tocar escolhe o dia, pressão longa agenda; no desktop desde a 1.47.0 («Semana · Mês»); desde a 1.54.0 o mês é de bolso com a lista ao lado (opção C de `design/agenda-do-computador-cinco-alternativas.dc.html`), e tocar num dia leva a lista até ele
- [x] Importar do Google — seleção, recorrentes desligados, visibilidade — `ImportarGoogle.jsx`
- [x] Agendar Evento — partilhado ou só seu — três níveis em vez de um interruptor
- [x] Saúde na Agenda — consulta é um evento com etiqueta Saúde
- [x] Agendar Manutenção (Equipamentos) — entra na Agenda como evento ligado ao equipamento, e na Google (1.41.0)

## 8. SAÚDE

### ⚠ Duas auditorias, e a primeira estava errada

Esta secção estava marcada como pendente de ponta a ponta, o que era falso.
Auditei-a em **02/09/2026** e marquei quase tudo como feito — e essa auditoria
**também estava errada**, ao contrário.

O erro tem nome: comparei o código consigo próprio. Para cada linha verifiquei
que existia *alguma coisa*, em vez de comparar o ecrã com o protótipo. O
`CLAUDE.md` diz, em letras: «abra-o num navegador antes de escrever qualquer
ecrã» e «quando este ficheiro e o protótipo discordarem, o protótipo ganha».
Não o abri.

Reauditada em **03/09/2026** contra `design/Nossa Casa App.dc.html`, campo por
campo. O que está feito continua feito; o que falta é bastante mais do que a
lista anterior dizia.

A prova mais dura está nos rascunhos:

```
protótipo    consDraft = { esp, doctor, day, time, note }    cinco campos
implementado     form  = { member, date, time, specialty }   sem doctor, sem note
protótipo    docDraft  = { kind, name, months }              a folha «Anexar»
implementado     —                                           não existe
```

E o `doctor` é **lido em cinco sítios** — `FichaSaude.jsx:51`, `:111`, `:159`,
`exportar-saude.js:113`, `ExportarSaude.jsx:169` — e escrito em **zero**. A app
mostra «Dentista · Dr. Cardoso» para as sementes e nunca o pode mostrar para
uma consulta a sério, porque não há onde escrever o nome.

### Feito

- [x] Saúde da Família — no Perfil, com o ícone `heartPulse`
- [x] Ficha por pessoa — `src/screens/FichaSaude.jsx`
- [x] Visibilidade (INVARIANTE #3) — a ficha de um adulto é só dele; as das
      crianças são visíveis aos adultos e invisíveis às próprias.
      `podeVerSaude` em `src/store.jsx`, pura e com provas, e a regra do
      servidor com 16 provas em `provar-saude.mjs`.
      ⚠ A linha original dizia «privada para adultos, visível para crianças»,
      que é a regra ao contrário. Uma criança nunca vê a sua própria ficha.
- [x] Arquivo clínico — procura e filtros, e o arquivo aparece acima de 5
      registos (`showArchive`)
- [x] Receitas — aviso 30 dias antes de expirar (`receitasAExpirarDe`)
- [x] Notas do episódio — quantas quiser, com autor e data (`addHealthNote`),
      **sempre à mão e alteráveis** (04/09/2026, a pedido do dono da casa)
      - o campo de escrita está sempre presente. Estava atrás de um «Adicionar
        nota» que o revelava, e escrever custava dois toques — uma nota de
        consulta escreve-se na sala de espera.
      - **alterar e apagar**, que não existiam: uma gralha ficava lá para
        sempre, e acrescentar o que faltava obrigava a uma segunda nota a dizer
        «na anterior queria dizer…»
      - ⚠ mexe-se numa nota pelo `id`, nunca pela posição. Dois telefones que
        acrescentem uma nota cada um produzem listas com ordens diferentes, e um
        `editar(indice)` alterava a nota errada no segundo — é a mesma razão do
        INVARIANTE #2.
      - ⚠ e o `id` era `'note-' + Date.now()`: duas notas no mesmo milissegundo
        ficavam com o **mesmo** id, e editar uma alterava as duas. Não era
        hipótese remota — a primeira prova a acrescentar duas notas seguidas
        caiu lá dentro.
      - **só quem escreveu altera ou apaga**, no cliente e no servidor. Uma nota
        é o relato de uma pessoa sobre o que ouviu; o outro adulto reescrevê-la
        em silêncio é pior do que não a poder corrigir.
      - a data em que foi escrita não se perde ao corrigir — a alteração fica
        num campo próprio (`editadaEm`)
- [x] Ficha de saúde — o topo mostra o que exige decisão, acordeão por consulta
- [x] Exportar em PDF — uma consulta, uma especialidade, ou tudo
- [x] Gerir especialidades — criar, renomear e apagar, numa folha própria e
      numa porta só; o renomear migra os episódios e o título do evento, e uma
      que tenha consultas não se apaga
- [x] **Nenhum exame órfão** — a consulta É o evento. Marcar consulta cria o
      episódio E o evento, ligados pelo `healthId`.
      ⚠ Estava em falta e em silêncio: o `addHealthRecord` existia na loja e
      **nada o chamava**. Numa casa a sério a ficha ficava vazia para sempre —
      o ecrã dizia «Use Marcar Consulta para a primeira» e usar Marcar Consulta
      não punha lá nada.
- [x] O cartão de uma consulta abre.
      ⚠ Não abria: `<Card onPress={...}>`, e o `Card` não aceita `onPress` —
      ignorava-o em silêncio. Todo o interior era inalcançável: «Resolvida»,
      «Pendente», as notas, as receitas. Descoberto porque o dono da casa
      tocou em «Ação» e não aconteceu nada.
- [x] Sincronizar as consultas — sobem se o servidor viver na casa. Ver a
      última entrada desta secção.
- [x] **As histórias de aceitação** (13/09/2026) — `npm run aceitacao`, em
      `db/pocketbase/aceitacao/`. O dono da casa pediu «testes de aceitação» e não havia
      nenhum com esse nome: as provas do servidor provam REGRAS, coleção a coleção; os guardas
      Jest provam ECRÃS. Faltava a pergunta «a história que prometemos acontece de ponta a
      ponta?». Uma história por funcionalidade (dez), cada uma com a sua casa e a mesma
      família (Rita administra, Tomás adulto, Léo e Mia com PIN), escrita em «Dado / Quando /
      Então», a trocar de pessoa pela sessão da app (`como.rita()`, `como.leo()`…) e a ler
      pelo `puxarCasa`/`puxarSaude`, como a app lê. `historia.mjs` é o andaime;
      `correr.mjs` corre-as pela ordem e soma. 70 passos, verdes contra o servidor da casa.
      - lições da primeira corrida: o que vai pela FILA (`despesa`, `movimentoDeCofre`)
        confere-se com `semRecusa`, não com `comId`; os contratos falam datas dd/mm/aaaa; o
        `dia` de uma consulta vai sem o «d»; e o `puxarSaude` leva o quadro `nome → id`
        inteiro, senão «quem marcou» vem como id.
- [x] **O PDF da ficha de saúde inclui as imagens dos documentos** (12/09/2026). O dono da
      casa, ao ver «Documentos em arquivo: …» no PDF da Mia: «tem de os incluir». Cada anexo
      com `foto` passa a trazer `dados` — a imagem em `data:` URI, lida pelo `lerComoDataURI`
      de `src/ler-imagem.js` (`fetch` na web, `File.base64()` no telemóvel; num módulo
      próprio porque o guarda «a app não envia» proíbe `fetch(` no `guardar-ficheiro.js`)
      através do `anexosComImagens` puro — e
      sai no documento como `<figure>` com legenda, dentro da consulta dele, nunca partida
      entre páginas. O que não trouxer imagem fica nomeado, e o aviso diz o que vai e o que
      ficou. A folha «Exportar» passou a montar o documento de forma assíncrona. Guarda:
      `exportar-saude` (as três provas dos anexos reescritas, mais a do leitor).
      - na casa real, os dois documentos da Mia (plano ortodôntico, radiografia) foram
        registados SEM fotografia — o campo `ficheiro` está vazio —, por isso o PDF dela
        diz que não puderam ser incluídos. Mal um anexo tenha fotografia, vai no papel.
      - `npm run simular:saude` (`scripts/simular-exportacao-saude.mjs`): fabrica duas
        imagens com o Chrome, marcadas como simulação, monta uma ficha da família de
        demonstração com as duas em anexo e um documento sem fotografia, e imprime o PDF em
        `.simulacao/` (ignorada pelo git). Sem tocar no servidor. Visto em 12/09/2026: as
        duas figuras com legenda dentro da consulta certa, o terceiro nomeado, o aviso a
        dizer os dois números.
- [x] **A lista partilhada com quem não tem a app** (12/09/2026, a nona das dez; bloco 9 de
      `design/dez-funcionalidades.dc.html`). O dono da casa disse «avança» sem decidir o
      servidor fora de casa; a funcionalidade fica construída e o endereço serve onde o
      servidor for alcançável — a folha avisa quando é `127.0.0.1`. `partilhas_lista` (casa,
      lista, criada_por, sinal único, expira_em) nos dois sítios, sem `updateRule`; o hook
      `pb_hooks/partilha-lista.pb.js` escreve o sinal (`$security.randomString(24)`) e o prazo
      de uma hora ao criar, e serve `GET /lista/{sinal}` sem sessão: HTML com rótulos por
      corredor, riscados os comprados, sem `visibilidade = "adultos"`, sem estimativa, sem
      `pedido_por`; 404 sem sinal, 410 expirada ou lista fechada; só GET. `sync.partilharLista`
      é direta (a resposta traz o sinal); `desfazerPartilha` apaga. Folha `PartilharLista`
      (pede ao abrir; «Copiar o endereço»; «Desfazer a partilha»); linha nas Compras, no cartão
      da ida. Ícone novo `share`. Guarda: `a-lista-partilhada` (6); prova: `provar-partilha.mjs`
      (12) e dois ataques no guarda das relações.
      - ⚠ o PocketBase da casa corria com `--hooksDir` de OUTRA árvore (a de outra conversa)
        e no Windows os hooks não recarregam: a rota dava 404 sem erro nenhum. A prova
        correu primeiro num PocketBase temporário em 8096 (base vazia, hooks desta árvore);
        depois o dono da casa autorizou o reinício e o de 8095 passou a correr com os hooks
        e as migrações desta árvore. Duas armadilhas no reinício: `Start-Process` partiu os
        caminhos com espaços (o PocketBase tratou «Casa\pb_data» como domínio e arrancou em
        HTTPS sobre uma base vazia), e o temporário tinha deixado 79 migrações automáticas
        na pasta desta árvore, que fizeram o arranque seguinte recusar «created_casas».
      - no navegador com a casa real viu-se a linha nas Compras (52 px); a folha não se
        abriu porque abrir CRIA uma partilha e duas linhas de registo na casa.
- [x] **Os documentos têm a cara da app** (12/09/2026). O dono da casa pediu «o logótipo em
      marca de água e o nome de quem imprime e a data no canto inferior direito», e depois
      «um design semelhante à app»; cinco páginas em `design/documentos-da-app.dc.html`,
      escolheu a A. Um molde só, `paginaDaApp` em `src/documento.js`, para os três documentos
      (`documentoDeSaude`, `documentoDeEmergencia`, `documentoDoRetrato`): faixa de cabeçalho
      na cor do `chrome` de quem imprime com o logótipo a cores, títulos de secção a 13 px em
      `actFg` com régua, linhas planas com os números tabulares à direita, letra da app (sem
      serifa), o logótipo centrado a 7 % como marca de água e o carimbo «Impresso por X ·
      dd/mm/aaaa · hh:mm» — os dois `position: fixed`, para se repetirem em cada página
      impressa. Quem chama passa `quemImprime` e `t`; a Documentação ganhou o `user` para o
      retrato. Guarda: `os-documentos-tem-a-cara-da-app` (exige `quemImprime` e `t` em toda a
      chamada dos ecrãs, e que não haja um segundo `<!doctype>` fora do molde).
- [x] ⚠ **Código partido a fingir-se de servidor em baixo** (12/09/2026, classe 39). A meio
      do retrato do mês editei o `sync.js` em dois lotes — a chamada `retratosDe(...)` no
      `puxarCasa` num, o `import` no seguinte — com o servidor de desenvolvimento a servir a
      árvore ao vivo e o dono da casa a entrar nesse minuto. As trinta leituras deram 200, o
      `ReferenceError` caiu no `catch` do `lerDoServidor` (que devolve «sem servidor»), a app
      ficou com a família de demonstração e o ecrã disse-lhe «António não faz parte desta
      casa». Nada vermelho em lado nenhum. Saídas: o `catch` do `lerDoServidor` e o do
      `carregarSync` passaram a dizer na consola o que apanharam; o guarda
      `a-leitura-da-casa-corre` corre o `puxarCasa` E o `lerDoServidor` com a ligação
      simulada a devolver TODAS as coleções da lista `COLECOES` (exige que a casa de prova
      as tenha); e o `babel.config.js` ganhou, só em testes, um plugin local que traduz
      `import()` para `require` — sem ele nenhum guarda conseguia chegar ao `lerDoServidor`.
      Regra: o `import` vai no MESMO lote que a primeira chamada, porque a árvore está a ser
      servida; e avisa-se o dono da casa quando uma edição possa partir a app que ele tem
      aberta.
- [x] **O retrato do mês** (12/09/2026, a décima das dez funcionalidades; desenho em
      `design/retrato-do-mes.dc.html`). Nenhum campo novo: `retratosDe` em
      `src/retrato-do-mes.js` soma, no `puxarCasa`, as `despesas` (não anuladas), as
      `tarefas_feitas` confirmadas (por criança, com os pontos da tarefa), as `listas_compras`
      fechadas e os `acertos` do intervalo de cada linha de `meses` — do `mes` até ao `mes` do
      seguinte, ou ao dia depois do `fechado_em`. Desce como `retratos` (chave `local` no
      `o-que-sobe`: é uma soma, não dado). Folha `RetratoDoMes` (quatro secções, «Exportar em
      PDF» comum pelo `guardarPDF`); portas: secção «Retrato do Mês» no Dinheiro (qualquer
      adulto), o fecho do mês (abre o retrato do que fechou, tirado ANTES do `fecharMes` zerar
      as somas locais) e «Retratos dos Meses» em Documentação › Nesta casa. Sem servidor,
      `retratoLocal()` faz o do mês corrente das somas do Dinheiro.
      - guarda: `o-retrato-do-mes` (10); prova: `provar-retrato.mjs` (7) — a soma é a das
        linhas do mês, Agosto não muda quando Setembro cresce nem quando Outubro abre, a
        criança recebe zero retratos.
- [x] **O filtro por membro das Tarefas passou a avatares** (12/09/2026). Seis pastilhas
      com o nome embrulhavam em duas linhas (355 px dão para quatro): 96 px antes da
      primeira tarefa, a crescer com a família. O dono da casa pediu cinco alternativas
      (`design/filtro-de-membros.dc.html`) e ficou a A: «Todos» continua pastilha; cada
      membro é a sua bola (`Avatar`/`avatarDe`, a mesma da linha da tarefa) num alvo de 44,
      com anel do acento no escolhido e o NOME no título («Rotinas e Tarefas · Léo»). Tocar
      outra vez volta a «Todos». Uma linha até cinco membros; medido no navegador: cinco
      alvos de 44 × 44 ao mesmo topo. Guarda: `o-filtro-de-membros-e-de-avatares`; o motivo
      da pílula em `o-canto-de-tudo-o-que-se-toca` passou do ponto de 8 px ao anel.
- [x] **A troca de tarefas entre irmãos** (12/09/2026, a oitava das dez funcionalidades;
      desenho em `design/troca-de-tarefas.dc.html`). `trocas_tarefas` (casa, dia, tarefa_de,
      tarefa_para, proposta_por, aceite_em, aceite_por) nos dois sítios, com índices únicos
      (tarefa_de, dia) e (tarefa_para, dia). A atribuição do dia é DERIVADA no `allTasks`
      (`trocadaCom` guarda o dono original), como a rotação — nada se escreve na tarefa, e
      à meia-noite acabou. Só as de hoje descem (filtro por data no `ler.casa`, com um dia
      de folga pelo fuso). Na app da criança: secção «Trocas» (aceitar, recusar, retirar) e
      «Propor uma troca» → folha `ProporTroca`; nos adultos: linha no «Precisa de Si» e
      «Trocas de Hoje» nas Tarefas com «Anular a troca». Ícone novo `swap`, só para isto.
      - servidor: só quem tem a `tarefa_de` propõe, criança para criança, e a linha nasce por
        aceitar; só quem tem a `tarefa_para` aceita e assina (`@request.body.aceite_por`,
        `:isset = false` no resto); apaga quem propôs/recebeu enquanto por aceitar, um adulto
        sempre. Quatro relações, quatro ataques novos no guarda (49 provas).
      - ⚠ limite conhecido, herdado da rotação e do reatribuir: com servidor, o histórico de
        `tarefas_feitas` de uma tarefa conta para quem a TEM hoje — no dia da troca, os
        pontos antigos do lixo contam para a Mia, e amanhã voltam ao Léo. Uma atribuição por
        linha resolvia-o; fica para quando doer.
      - guarda: `a-troca-de-tarefas` (12); provas: `provar-trocas.mjs` (18).
      - visto no navegador como António (12/09/2026): as Tarefas e o Início desenham-se sem
        a secção, porque a casa real não tem trocas hoje; nada foi escrito na casa. Como Léo
        não se viu — a entrada da criança pede o PIN dele, que não tenho.
- [x] **A ficha de emergência da criança** (12/09/2026, a sétima das dez funcionalidades).
      `alergias_saude` (membro, nome, gravidade, nota), nos dois sítios, com as regras da
      ficha e índice único (membro, nome). Na ficha da criança, a linha «Ficha de
      emergência» abre a folha: alergias (acrescentar e tirar), medicação em curso (das
      receitas com plano), médico (das consultas), contactos (os adultos), e «Exportar em
      PDF para a escola» — `documentoDeEmergencia` em `exportar-saude.js`, quatro secções
      sempre. Guarda: `a-ficha-de-emergencia`; prova: `provar-emergencia.mjs` (10).
      - ⚠ **A prova da alergia apanhou um buraco nas consultas**: a regra de escrita dos
        `episodios_saude` não tinha `membro.casa`, e uma adulta de outra casa criava uma
        consulta a uma criança desta. E o guarda das relações ancoradas NUNCA o tinha visto,
        porque o mapa de nomes só tinha coleções de base — `membros` é de autenticação — e
        toda a relação para `membros` era saltada, com um `daCasa.add('membros')` a
        prometer o contrário. Alargado: 41 relações, 45 provas, catorze ataques novos.
        Sete relações estavam soltas; duas eram buracos a sério (`cofre_movimentos.membro`
        e `acertos.de_membro/para_membro`). Ancoradas as quatro coleções nos dois sítios
        (tabela `REGRAS`), e o `acrescentar-campos` passou a aplicar regras a coleções da
        tabela `COLECOES` que já existam — «já existe» deixava a regra velha viva.
- [x] **A faixa da consulta aberta não cresce** (12/09/2026). O dono da casa viu a
      consulta do Léo aberta com a faixa azul a acompanhar os ~700 px do acordeão e pediu
      cinco opções (`design/faixa-da-consulta.dc.html`); escolheu a A: a `Linha` ganhou
      `faixaCurta` — 3 × 52 px, absoluta — e a consulta usa-a em vez de `faixa`. As
      linhas fechadas não mudam. Guarda: `a-faixa-da-consulta-nao-cresce`.
- [x] **A medicação a partir da receita** (12/09/2026, a sexta das dez funcionalidades).
      A receita ganha `frequencia`, `duracao_dias` e `caixa` (nos dois sítios; zero é «sem
      plano»); `tomas_saude` (receita, quando, por) nasce nos dois, aditiva, com índice
      único (receita, quando), regra `PELA_RECEITA` e `por = @request.auth.id`.
      - **as tomas sobem pelo travão de casa** — decisão do dono da casa. `tomas_saude`
        entrou na lista `SAUDE` do `recusaSaude`; a leitura da ficha traz as tomas.
      - a folha `TomasDaReceita` (aberta pelo botão «Tomas» da receita): o plano, o
        aviso da caixa, «Pôr as tomas na Agenda» (um evento «adultos» por dia, de hoje em
        diante, sem duplicar), «Tomado agora», e desmarcar só por quem marcou.
      - ⚠ as tomas guardam-se pela `chaveDaReceita` (`srv-<id>` mal exista): uma receita
        troca de id na leitura seguinte, e as tomas ficavam órfãs debaixo do antigo.
      - ⚠ «agora» é o `agoraNaApp()`, não `new Date()`: com o dia fixado nas provas, a
        toma marcada «agora» tem de cair em «hoje».
      - guarda: `__tests__/a-medicacao-a-partir-da-receita.test.js`; provas:
        `provar-medicacao.mjs` (14) e dois ataques em `provar-relacoes-ancoradas.mjs`.
      - visto no navegador como António (12/09/2026): as duas receitas da Pediatria do
        Léo com o botão «Tomas», e a folha com o plano por definir, «Pôr as tomas na
        Agenda» à espera do plano, «Hoje · 0 tomas» e «Tomado agora». Nada foi marcado.

### «Marcar Consulta», contra o protótipo

- [x] **Médico ou clínica.** Placeholder «Dr.ª Neves, Centro de Saúde…», ícone
      `idcard`. É o campo que desbloqueou os cinco sítios que já o leem — a
      próxima consulta na ficha, cada linha do histórico, o detalhe de cada
      documento, a folha de exportação e o PDF.
- [x] **Nota (opcional).** Placeholder «Jejum, levar exames anteriores…», ícone
      `edit`. Fica como `nota` (singular) na loja e `notas` no servidor, para
      não se confundir com o `healthNotes` — as notas escritas DEPOIS da
      consulta, cada uma com autor e data.
- [x] **Dia e hora, um controlo.** O protótipo tem UMA linha —
      «Hoje · Quinta, 20/08 às 09:00» — que abre um selector. Eram dois campos,
      e a hora escrevia-se à mão em «hh:mm» — nada impedia «25:99».
      Agora o calendário traz a hora por baixo e a legenda diz a frase inteira.
      ⚠ O campo de TEXTO da data fica: a app decidiu na 1.6.0 que «datas
      escrevem-se à mão ou escolhem-se no calendário, em TODOS os ecrãs», e
      trocar isso num ecrã só dava duas maneiras de escrever uma data.
- [x] **O aviso de quem vê a consulta.** Caixa com `lock` vermelho. O
      comportamento existia e estava provado; faltava dizê-lo a quem marca.
      ⚠ A frase NÃO é a do protótipo tal e qual. Lá é fixa — «entra na sua
      Agenda como Só eu» — porque aquela folha marca sempre para quem está a
      ver. Esta tem selector de membro, e a visibilidade não é a mesma: a de um
      adulto é `so-eu`, a de uma criança é `adultos`. Copiar a frase fixa dizia
      «só eu» ao marcar ao Léo, quando o outro adulto a vê. Há uma prova que
      compara a frase com a visibilidade do evento, membro a membro.
- [x] **O botão diz «Marcar e Pôr na Agenda»** — promete as duas coisas que
      acontecem, e são duas: o episódio na ficha e o evento na agenda.
- [x] **O «Gerir» é um botão ao lado do CAMPO da especialidade** — onde o
      protótipo o põe — e é a única porta. A faixa de abas «Nova Consulta» /
      «Especialidades» saiu: eram duas portas para o mesmo sítio, o mesmo
      defeito que os atalhos do Início tinham.
- [x] **As especialidades têm folha própria**, irmã da de marcar e nunca dentro
      dela (a `Sheet` é um `Modal`; empilhá-los põe o rodapé em risco —
      INVARIANTE #1). Fechar volta a marcar consulta.
      - o rascunho da consulta subiu para o ecrã da Saúde, senão um formulário
        meio preenchido perdia-se a caminho de acrescentar a especialidade que
        falta — que é precisamente quando se lá vai
      - criar uma deixa-a JÁ escolhida no rascunho, como no protótipo
      - cada linha diz «3 consultas» ou «sem consultas»
      - ⚠ **uma especialidade em uso não se apaga.** Apagava sempre, com um
        diálogo que prometia que as consultas ficavam como estavam — ficavam,
        a apontar em TEXTO para um nome que já não existe. É o defeito que
        obrigou o `renameSpecialty` a migrar os episódios, a entrar pela porta
        do lado. Agora a linha diz «Em uso» e não oferece alvo nenhum.
      - ⚠ a linha NÃO é tocável, e no protótipo é: lá o apagar vive dentro dela
        num alvo de ~28 px. As invariantes não cedem a medidas do protótipo
        (#5, 44 px, e o erro #6 do CLAUDE.md).
      - falta a linha com chevron para a especialidade — hoje são pastilhas em
        fila, e o protótipo tem um selector que abre
- [x] **DECIDIDO (23/12/2026): o selector de membro fica.** A folha do protótipo
      não o tem — quem marca está dentro de uma ficha, e é essa a pessoa
      (`healthWho`). Aqui fica o `EscolherPessoa`, as bolas de membro iguais às
      das outras folhas, e quem vem de uma ficha já a encontra escolhida.
      Decisão do dono da casa: «deixa as bolas de membro como estão».

### Os anexos e o arquivo

- [x] **A folha «Anexar».** Tipo (exame / receita / relatório) com ícones, nome
      («Análises de sangue, receita do ferro…») e validade só se for receita.
      O documento fica ligado à consulta pelo `healthId` — «nenhum exame
      órfão» — e trocar de tipo limpa a validade, senão um exame com prazo
      aparecia no «Precisa de Si» como receita a expirar.
      O arquivo clínico já LIA (`allHealthDocs`, com procura, filtros e a
      origem) e nada ESCREVIA: as sementes eram o único conteúdo possível.
- [x] **Arquivar uma consulta.** `healthArchived` no estado, e uma terceira
      secção «Arquivadas» — e não um esconderijo: arquivar não apaga, portanto
      a consulta tem de continuar a chegar-se. A frase do protótipo está no
      ecrã e é verdade: «os anexos ficam ligados e a consulta volta com um
      toque».
      ⚠ E fiz aqui um defeito que já estava documentado no `store.jsx`: pus o
      `healthArchived` nas `DATA_KEYS` e o valor por omissão só no `BLANK()`,
      não no `DEMO()`. A mesma prova de fumo que o tinha apanhado antes
      apanhou-o outra vez.
- [x] **DECIDIDO (23/12/2026): fica o acordeão** — opção A de
      `design/o-que-falta-decidir.dc.html`; as notas ficam à vista. A folha «Gerir consulta» do
      protótipo não se faz. O que estava escrito:
      No protótipo os anexos e o
      arquivar vivem numa folha que abre da consulta. Aqui vivem DENTRO do
      cartão expandido, onde as notas já estavam.

      ⚠ **A justificação que estava aqui era falsa**, e ficou por escrito duas
      semanas: dizia que «uma folha por consulta obrigava a um segundo alvo na
      linha, e a linha já é o alvo que abre o cartão (erro #6)». Fui ver o
      protótipo em 04/09/2026: a linha dele **substitui** o acordeão —
      `open: () => this.setState({ healthSel: c.id, sheet: 'consulta' })`,
      linha 6551. Um alvo só. Não há conflito nenhum com as invariantes.

      Fica pendente por **preferência**, e a preferência tem agora um argumento
      a favor do acordeão: o dono da casa pediu que as notas estejam «sempre à
      mão» para poder alterar e acrescentar texto. No acordeão estão à vista na
      lista; numa folha ficam um toque mais longe.

      ⚠ E ao ir ver, encontrei divergências maiores do que esta folha. Medido no
      protótipo:

      | | a app | o protótipo |
      |---|---|---|
      | «Precisa de ação» | uma secção no topo | **não existe** (0 ocorrências) |
      | Resolvida / Pendente | botões na consulta | **não existe** (0 ocorrências) |
      | Arquivadas | terceira secção | um **filtro** (`hFilter === 'arquivadas'`) |

      A decisão «resolvida/pendente» e o «Precisa de ação» são coisas que a app
      tem e o desenho não. Podem ser boas — mas não vieram do protótipo, e isso
      muda a conversa de «implementar o que falta» para «decidir o que fica».
- [x] **A fotografia do documento**, e ela SOBE — «sobe tudo», por decisão do
      dono da casa em 03/09/2026, pelas mesmas condições do resto da saúde: só
      para um servidor que viva na casa.
      Escolhe-se pelo `expo-image-picker`, o mesmo caminho que a fatura de um
      equipamento usa, para não haver dois modos de escolher uma imagem.
      ⚠ A fotografia fica no dispositivo PRIMEIRO, com `porSubir: true`, e só
      depois se tenta o carregamento. Um anexo não pode ir pela fila de
      escritas — ela serializa em JSON e um ficheiro não é JSON — portanto o
      carregamento é direto e pode falhar. Guardar antes de tentar é o que
      impede a fotografia de se perder por não haver rede; o `porSubir` é o que
      impede a app de fingir que ela já está no servidor, e o ecrã mostra-o
      como «só aqui».
      ⚠ E um anexo é uma RELAÇÃO para o episódio: foi por isso que o
      `episodioDeSaude` passou a tentar direto antes de cair na fila. A fila
      devolve quantas subiram, não o registo — uma consulta que fosse só pela
      fila nunca aprendia o seu `id`, e o anexo não teria para onde apontar.
      O ficheiro a atravessar a rede está provado em `provar-anexo-sobe.mjs`,
      com 11 provas e um PNG a sério que volta a ser pedido e conferido byte a
      byte.

### A sincronização

- [x] As **consultas** sobem, e só para um servidor que viva na casa —
      `eEnderecoDeCasa` em `src/endereco.js`, com 38 provas, e o caminho todo
      em `provar-saude-sobe.mjs`.
- [x] **Os anexos sobem, com o ficheiro** — pelo mesmo travão. Um ficheiro
      clínico de menor é categoria especial no RGPD, e é o dado mais difícil de
      retirar de um servidor depois de lá estar; sobe porque o dono da casa
      decidiu, e só para casa.
      ⚠ Os cinco pontos só colapsam ENQUANTO o servidor viver na casa. Voltam
      todos no dia em que for exposto à internet, e nesse dia é a fotografia
      que fica pior. A condição está em código — `eEnderecoDeCasa` — e não numa
      nota: se o endereço deixar de ser de casa, a saúde deixa de subir sozinha.
- [x] **As notas, as receitas e as decisões sobem** — `notas_saude`,
      `receitas_saude` e `decisoes_saude`, com **24 provas** em
      `provar-notas-saude.mjs` e pelo mesmo travão do `eEnderecoDeCasa`.
      Esta linha dizia «não têm coleção no servidor: não é que não subam, é que
      não há para onde». Passaram a ter, em 04/09/2026.
      - a visibilidade é a **mesma** dos anexos, e é a condição literal, não uma
        cópia dela: uma nota de uma consulta é o mesmo dado clínico que a
        consulta, e um segundo sítio onde a regra vive é um sítio onde ela pode
        divergir. Foi assim que a criança chegou a ler a própria ficha.
      - **só o autor altera ou apaga a sua nota**, e a regra é do servidor —
        `autor = @request.auth.id`, também na criação, senão bastava criar a
        nota já assinada por outra pessoa
      - a decisão tem **índice único** por episódio: é um estado, não um
        movimento, e não se pode somar. Dois telefones que decidam ao mesmo
        tempo encontram-se no servidor em vez de criarem uma linha cada um.
      - ⚠ **e uma prova nova encontrou um buraco que era anterior a tudo
        isto.** A regra dos anexos dizia `casa = @request.auth.casa && adulto
        && (episodio.membro = eu || episodio.membro.papel = "crianca")`. O
        `casa` é o da PRÓPRIA LINHA, e quem escreve escolhe-o: uma adulta de
        outra casa punha a casa dela na linha, apontava o `episodio` para a
        consulta de uma criança desta, e passava. Ler a consulta não conseguia;
        pendurar-lhe um exame conseguia — e depois lê-lo, porque o anexo era
        dela. **Onze provas dos anexos nunca tentaram isto.** Corrigido para
        `episodio.casa = @request.auth.casa`, nas quatro coleções.

## 9. EQUIPAMENTOS
- [x] Equipamentos da Casa — garantias, fotos da fatura
- [x] **Contratos e renovações** (12/09/2026, a quinta das dez funcionalidades). Coleção
      `contratos` (nome, fornecedor, renova_em, fidelizacao_ate, responsavel, ficheiro),
      nos dois sítios, com as regras dos equipamentos e `responsavel.casa` ancorado.
      - segunda secção no ecrã dos Equipamentos, mesma linha e ficha própria
        (`FichaContrato`): renovação, documento, campos, remover. Aviso a 30 dias no
        «Precisa de Si», e a linha abre a ficha DESTE contrato (`abrir: 'contrato:<id>'`).
      - ⚠ o documento vai à parte da definição: a fila serializa em JSON, por isso nasceu
        o `atualizarComFicheiro` — um `update` só com o ficheiro, na linha que já tem id.
        Fica «por subir» (e «só aqui» no ecrã) até subir; a leitura seguinte não o perde.
      - ⚠ os campos e o documento são DUAS escritas à mesma linha (classe 27): a ficha
        guarda uns num botão e escolhe o outro noutro; nunca no mesmo tique.
      - guarda: `__tests__/os-contratos-e-renovacoes.test.js`; provas:
        `provar-contratos.mjs` (10, com um PNG a atravessar e a voltar byte a byte) e
        um ataque novo em `provar-relacoes-ancoradas.mjs`.
      - visto no navegador como António (12/09/2026): «Contratos a renovar» no resumo, a
        secção com o aviso de vazio e «acrescentar contrato». O subtítulo do cabeçalho
        cortava em «3 em garanti…» com as três contagens — ficou «4 equipamentos · 0
        contratos», como o desenho diz.
- [x] Agendar Manutenção — entra na Agenda (1.41.0)

## 10. COFRE (Crianças)
- [x] Cofre — nas Tarefas, saldo, movimentos
- [x] Pagar Semanada e bónus
- [x] Semanada — campo com −/+ de 0,05 € — de 0 a 5,00 €; o mínimo passou a 0 por decisão
- [x] Semanada — pode ser paga em qualquer dia — tira «Pagar às»
- [x] Metas — +50 € por toque (só admin) — `reforcarMeta`

## 11. PERFIL & DADOS
- [x] Aspeto — sol, lua ou dispositivo
- [x] Esquema de cor — apenas no avatar navbar, apenas para perfil ligado
- [x] Modo criança — tarefas e cofre, sem orçamento — guarda em `smoke.test.js`
- [x] Repor Dados de Demonstração — com confirmação dos administradores; os dados vivem no servidor desde a 1.9.0
- [x] Terminar sessão — ícone no cabeçalho do perfil — `Perfil.jsx`
- [x] Começar de zero — pede confirmação — `ConfirmarAdministradores`
- [x] Casa nova — a folha *Vamos Preparar a Casa* depois de «Começar de Zero» (1.44.0, `src/sheets/ArranqueDaCasa.jsx`)

## 12. UI/UX DETALHES
- [x] Confirmação ao remover tarefa, artigo, evento, equipamento e ao repor a demonstração — `Confirm` em todos
- [x] Precisa de Si — topo do Início — `Inicio.jsx`
- [x] Resumo diário — a linha do perfil — o ENVIO continua por fazer (ver «Por fazer»)
- [x] Espaçamento — os 51 `gap: 12` passaram a 8 na 1.45.0, com o guarda `o-espacamento-e-da-escala` (que congela os 58 `gap` fora da escala que restam: 10, 14, 6, 5, 3, 1)
- [x] Ícones — houseGear (Gestão), heartPulse (Saúde) — 1.4.1
- [x] Cor por membro — `SEMENTES_DE_COR` em `theme.js`

## 13. SEGURANÇA & PAPÉIS
- [x] PIN das crianças — sem valor de fábrica, e bloqueio — dez PINs errados bloqueiam quinze minutos (1.14.0), no servidor
- [x] Papéis — as transições estão certas (`canChangeRole`), e a mudança pede confirmação (1.41.1)
- [x] Ficha do membro — PIN e papel como linhas — 1.4.2

## PRIORIDADE DE IMPLEMENTAÇÃO
1. **Crítica (INVARIANTE #1):** ✅ Já feito — Navbar, separadores, header/footer
2. **Alta (Funcionalidade Core):**
   - [x] Eventos do Google ao entrar (noutra forma — ver secção 2)
   - [x] Papéis & Membros (admin pode mudar)
   - [x] Lojas
   - [x] Limite de envelope
3. **Média (Funcionalidade Secundária):**
   - [x] Recorrência de tarefas
   - [x] Prazo com cores de urgência
   - [x] Saúde completa
4. **Baixa (UI/UX Polish):**
   - [x] Paginação
   - [x] Confirmações de delete
   - [—] Resumo diário — a preferência existe, o envio não; decidido a 23/12/2026 que não é para fazer

