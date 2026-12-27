# Handoff: Nossa Casa — app familiar (agenda, tarefas, dinheiro, compras, equipamentos)

> **Version 3 — August 2026.** The visual language changed after the first export and this document is updated throughout. If you have the v1 package, the differences that matter are collected in **Visual language — v2 changes** immediately below; the per-screen specs further down already reflect v2.

## Visual language — v2/v3 changes

1. **No orange anywhere.** The action colour is **Midnight Blue `#011B58`** on a **Storm Blue `#001529`** chrome (scheme *Azul Sóbrio*, the default). `#F16505` and `#FF892E` appear nowhere in the app and the orange scheme was removed from the picker. Only three schemes ship: Azul Sóbrio, Violeta, Cião.
2. **Buttons are tonal, not filled, and smaller.** A primary action is `background: var(--c-act-bg)` + `1px solid var(--c-act-brd)` with the label in `var(--c-act-fg)`, height **44–48px** (was 52–60), **no shadow**. Those three tokens are derived from the active scheme's accent: tint 10 % (light) / 20 % (dark) for the fill, 38–45 % for the border, the accent itself for the label. Destructive actions are the only coloured exception: `2px solid var(--c-error-deep)` with red label and icon.
3. **Corners are much softer.** Buttons **8px**, list rows and cards **6px**, chips **4px**, sheets **8px 8px 0 0**. Nothing is a pill any more except avatars, colour dots, toggles and progress-bar fills (functional roundness).
4. **Shadows mostly gone.** Resting cards use `1px solid var(--c-grey-3)` instead of `elev-1`. Elevation survives on the navbar, sheets and modals.
5. **Início opens on a dark panel.** The navbar extends into a Storm Blue panel carrying the greeting, the date and three tappable figures (Disponível / Tarefas hoje / Eventos). Other tabs keep the compact navbar.
6. **Creation actions are the last row of their list**, in a dashed `1px dashed #A9B4C6` row (44px, 6px radius) — *Acrescentar tarefa*, *Agendar um evento*, *Acrescentar artigo à lista*, *Registar equipamento*. There is no full-width creation button anywhere.
7. **Alert colours: grey except real risk.** Informational rows in *Precisa de Si* use a `#A9B4C6` left edge and `#6A7282` icon; **only a limit that has been exceeded is red** (`#CE0002`). *(08/09/2026 — this paragraph used to say "Amber/Warning Yellow is used nowhere", and the prototype's own code contradicts it: the `needs` list paints an expiring warranty with a `--c-warn-yellow` edge and a `#8F5600` icon, and the store mode, the tiles and the badges use it too. The prototype wins over this text, by the project rule; the app follows the code — amber means "a deadline is near". Upcoming consultations and the calendar-to-connect row, which the prototype does not have, are blue (`state.info`).)* Note tiles are neutral, the points pill is neutral, envelope bars step straight from blue to red.
8. **Real dates.** Events carry `d{YYYY}-{MM}-{DD}` keys; the calendar is computed from the real calendar (20/08/2026 is a **Thursday**, the week shown is 17–23). Month and year navigation, and a selected-day state, exist — see *Agenda*.
9. **New: house history.** Every mutation is logged (who, what, when) and persisted; readable in *Histórico da Casa* inside the profile sheet.
10. **v3 — the scheduling sheet was rebuilt.** Free-text title field, one **Dia e hora** row that opens a calendar popup, and a compact fade roller for the time. Full spec in *13. Sheet: Agendar Evento* and *13b. Popup: Dia e hora*. The old three-preset rows for title / day / time are gone.
11. **v3 — chrome top and bottom.** The bottom menu is Storm Blue `#001529` with white icons and labels (inactive `rgba(255,255,255,.55)`), matching the navbar, so the menu survives dark mode; in the child app it takes that child's colour darkened to 62 %.

## Overview

**Nossa Casa** is a family-management mobile app for a household of two adults (Rita, Tomás) and two young children (Léo, Mia). It joins two things the market keeps separate: household organisation (shared calendar, chores, grocery list) and shared money (monthly budget, envelopes with limits, who-owes-whom settle-up, children's allowance). The single differentiating flow is that the grocery list closes into an expense: shopping mode → close the bill → the real total lands in the *Mercearia* envelope → the balance between the two adults updates.

All UI copy is **European Portuguese (PT-PT)**, currency **euro (€)**, dates **dd/mm/yyyy**. Copy register is procedural and formal (third person, never "tu"), matching the bound design system.

Target: **iOS and Android**. The prototype is framed as an iPhone (402 × 874 logical px) but the layout is a standard vertical flex stack and carries over to Android with its native navigation bar.

## Status

**Prototype version 1.4.2** (26 August 2026). Feature-complete for the flows below; static only where noted. The prototype carries its own changelog — open the app, tap the navbar avatar, then *Documentação* — generated from a single hand-written register in the source (`REGISTO`). Use it to see what changed and why, per version and per area.

**Read in this order:** this README (screens, tokens, interaction rules) → `Seguranca em Producao.dc.html` (security model — read before the first endpoint) → `Sincronizacao entre Membros.dc.html` (data model, sync, roles).

## About the Design Files

The files in `design/` are **design references created in HTML** — prototypes showing intended look and behaviour. They are **not production code to copy**. They use a bespoke in-house template runtime (`support.js`, `<x-dc>`, `<sc-for>`, `<sc-if>`) that exists only for design review; do not port that runtime.

The task is to **recreate these designs in the target codebase's environment** using its established patterns and libraries. If no codebase exists yet (the likely case here), choose the framework — one cross-platform codebase (React Native or Flutter) is the sensible default for a two-platform consumer app of this size — and implement the designs there.

Open `design/Nossa Casa App.dc.html` in a browser to interact with the full prototype. Everything described below is reachable in it.

## Fidelity

**High fidelity.** Final colours, typography, spacing, radii, shadows, states and copy. Recreate the UI faithfully using the target platform's components. Every value in this document is exact and comes from the bound design system's tokens (see *Design Tokens*), not from invention.

One caveat: the prototype's persistence is `localStorage` on one device and its Google sign-in is staged. Both are placeholders for real infrastructure — see *Backend & Sync*.

---

## Information Architecture

Two distinct applications behind one entry screen:

**Adult app** — five bottom-menu entries:
1. **Início** — dark panel (greeting + three figures), *Precisa de Si*, next events, today's tasks, budget summary
2. **Dinheiro** — budget, envelopes, settle-up, family goals, equipment
3. **Tarefas** — member filter, children's allowance, routines and tasks
4. **Compras** — grocery list → shopping mode → receipt
5. **Agenda** — week strip, member legend, grouped days

**Child app** — two bottom-menu entries, entered by PIN, in the child's own colour:
1. **Tarefas** — only that child's tasks, larger touch targets
2. **O Meu Cofre** — balance, movements, request-to-spend

The child app deliberately contains **no budget, envelope or expense information**. This is a product decision, not an oversight.

Two flows take over the whole screen (navbar and bottom menu hidden): **Modo Compras** (in-store) and **Equipamentos da Casa**.

---

## Screens / Views

### 1. Entrar (login)

**Purpose:** authenticate an adult via Google, or hand the device to a child.

**Layout:** full-bleed photographic background (`assets/login-bg.jpg`, `background-size: cover; background-position: center`) with a `rgba(0,0,0,.6)` overlay. Product name block absolutely positioned at `top: 76px; left: 16px`. A frosted glass panel is pinned to the bottom: `background: rgba(0,0,0,.6); backdrop-filter: blur(60px); border-radius: 8px; padding: 24px 20px;` inside a container with `padding: 0 16px 44px`. Column gap 20px.

**Components:**
- Title `Nossa Casa` — Roboto Medium 32px, `#FFFFFF`, letter-spacing 0.25px
- Subtitle `Família Bengui · agenda, tarefas e dinheiro` — Inter 13px, `rgba(255,255,255,.75)`
- Panel heading `Bem-vindo` — Roboto Medium 24px, `#FFFFFF`
- Body `Entre com a sua Conta Google para acessar a casa partilhada.` — Roboto Regular 15px/1.5, `rgba(255,255,255,.8)`
- **Primary button** `Continuar com Google` — white pill, height 56px, `border-radius: 100px`, shadow `0 2px 6px 0 rgba(76,123,166,.20), 0 -2px 6px 0 rgba(76,123,166,.20)`. Contains the 4-colour Google "G" mark (22 × 22, official blue `#4285F4`, green `#34A853`, yellow `#FBBC05`, red `#EA4335`) then label Roboto Bold 16px `#262626`, letter-spacing 0.4px. Hover: background `#FAFAFA`.
- Consent note — Inter 12px/1.6, `rgba(255,255,255,.62)`: *"Ao continuar, a Nossa Casa recebe o seu nome e endereço de e-mail. Nenhum dado bancário é partilhado com a Google."*
- 1px divider `rgba(255,255,255,.2)`
- **Secondary button** `Entrar como Criança` — outline pill, height 48px, `1px solid rgba(255,255,255,.45)`, smile icon 20px + Roboto Medium 15px `#FFFFFF`. Hover: `rgba(255,255,255,.08)`.
- Footer note — Inter 12px/1.6, `rgba(255,255,255,.55)`: *"Ainda não faz parte de uma casa? Peça o convite ao administrador da família, ou crie a sua."*
- 1.63.0 (October's house creation, brought to `main` on 27/12/2026): between the divider and *Entrar como criança*, a second outline button **Criar a minha casa** (48 px, `home` icon 20). With a server and no house known on the device, the subtitle reads *Agenda, tarefas e dinheiro da família* instead of *Família Bengui · …*.
- **Ainda não está numa casa** (same glass panel; after a Google sign-in whose e-mail is in no house — the server refuses with a one-use ticket): heading 24, *A conta {email} entrou, mas ainda não faz parte de nenhuma casa. Quer criar uma agora?*, a white 56 px **Sim, criar uma casa** (`home` 22), a 12 px note about asking an administrator, and an outline **Não, voltar**.
- **Criar a minha casa** (`src/CriarCasa.jsx`, same panel): a 12 px kicker *CRIAR A MINHA CASA · PASSO N DE 4*, a 24 px question, then: (1) *Nome da casa* — the surname only, shown as «Família X»; (2) *O seu nome* (pre-filled with the Google name on the ticket path); (3) *Crianças* and *Outros adultos* (name + e-mail), each added with a 48 × 48 `plus` and shown as 44 px chips with a 44 px `close`; the button reads *Saltar* while empty; (4) a summary box, the responsibility checkbox (28 px square in a 48 px row, `aria-checked`) with the v1 text, a 13 px line on what happens next, and the primary **Criar a minha casa** (ticket path) or **Criar com a Google** (with the G), disabled until accepted. *Voltar* (48, outline) under it. Fields 48 px, corners from `raioDoToque`/`raioDoCampo`.
- After the house is created, inside the app: the sheet **A casa {nome} está pronta** — *Guarde os PIN das crianças: não voltam a aparecer*, one 48 px row per child with the 6-digit PIN (20 px, selectable), any member that failed in `errTexto`, and `Primary comum` *Já anotei* (*Começar* without children).

### 2. Escolher uma conta (Google account picker)

Same background and glass panel. Google mark 20px + heading `Escolher uma conta` (Roboto Medium 18px white). Two account rows, then an "add account" row, then a `Voltar` outline pill.

**Account row:** `background: rgba(255,255,255,.95); border-radius: 16px; padding: 14px 15px; min-height: 64px; gap: 14px`. Left: 40px circular avatar in the member colour with the initial (Roboto Medium 17px white). Middle: name (Roboto Regular 16px `#262626`) over e-mail (Inter 12px `#6A7282`). Right: role pill — `padding: 4px 10px; border-radius: 100px; border: 1px solid #D9D9D9; background: #FAFAFA; Inter 600 11px #6A7282` — values `Administradora` (Rita) and `Adulto` (Tomás).

Accounts: `Rita Bengui / rita.bengui@gmail.com / R / #001529 chrome avatar / Administradora`; `Tomás Bengui / tomas.bengui@gmail.com / T / Adulto`.

"Add" row: transparent, `1px solid rgba(255,255,255,.4)`, 40px circle with dashed border and a plus icon, label `Usar outra conta Google` (15px white).

### 3. Popup: Novo evento no seu calendário

**Purpose:** on opening the app, offer to import an event found in the signed-in user's Google Calendar. This is the *only* moment the Calendar is read — never in the background.

**Layout:** centred modal over `rgba(0,0,0,.5)` scrim, `padding: 24px` around it. Card: white, `border-radius: 8px`, `padding: 24px 20px`, gap 16px, full available width.

**Components:** Google mark 26px + title `Novo evento no seu calendário` (Roboto Medium 20px `#262626`); body 16px/1.5 `#434343`; a `#FAFAFA` radius-8 summary block with three label/value rows (`Evento`, `Quando`, `Origem`) — labels Inter 600 12px `#67769B`, values 15px `#434343` right-aligned, origin value Inter 13px `#6A7282`; then three stacked actions:
- `Adicionar e Partilhar` — orange pill `#F16505`, 52px, home icon + Roboto Bold 15px white
- `Adicionar Só para Mim` — outline pill `1px solid #011B58`, 48px, lock icon + Roboto Medium 15px `#011B58`
- `Ignorar` — text only, 44px, Roboto Medium 15px `#6A7282`

**Data per user:** Rita → `Reunião de condomínio`, quarta 19:00, `Sala do 1.º andar`; Tomás → `Almoço de equipa`, quarta 13:00, `Restaurante do Parque`.

Adding jumps to Agenda with the event present, marked `via Google Calendar`, carrying the chosen visibility. Dismissing or adding marks it handled for that member for the session.

### 4. Navbar (adult app)

`background: #001529` (Storm Blue), `padding: 56px 16px 14px` (the top padding clears the status bar), `display: flex; align-items: center; gap: 12px`, shadow `0 2px 6px 0 rgba(76,123,166,.20), 0 -2px 6px 0 rgba(76,123,166,.20)`.

Contents, left to right: **the active tab's 24px outline icon in white**, then title (Roboto Medium 20px white, letter-spacing 0.25px) over subtitle (Inter 12px `rgba(255,255,255,.65)`), then a 36px white circular avatar with a `2px solid rgba(255,255,255,.5)` ring showing the member initial in `#001529` (tapping it opens the profile sheet), then a 22px search icon.

Titles/subtitles per tab:
| Tab | Icon | Title | Subtitle |
|---|---|---|---|
| Dinheiro | wallet | Dinheiro | Conta conjunta · Agosto de 2026 |
| Tarefas | checkSquare | Tarefas | Semana de 17/08 · rotinas e tarefas |
| Compras | fileDone | Lista de Compras | Semana de 17/08 · partilhada com 2 adultos |
| Agenda | calendar | Agenda | 17 – 23 de agosto de 2026 |

**Início has no navbar** — it renders the dark panel instead (see *6. Início*). The subtitle for Dinheiro follows the open month.

### 5. Bottom menu (adult app)

`background: #FFFFFF`, `border-top: 1px solid #F0F2F5`, shadow `0 -2px 6px 0 rgba(76,123,166,.15)`, `padding: 6px 4px 28px` (bottom padding clears the home indicator). Five equal flex items, each `min-height: 44px`, column, gap 4px: 22px outline icon over Inter 600 10.5px label. Active = the accent colour (default `#011B58`); inactive = `#6A7282`. Labels: `Início`, `Dinheiro`, `Tarefas`, `Compras`, `Agenda`.

### 6. Início

Scroll container `padding: 16px`, column, gap 24px.

- **Dark panel** (replaces the navbar on this tab): `background: #001529; padding: 56px 16px 20px`, column gap 18. Row one: `Bom dia, {primeiro nome}` (Roboto Medium 26px/1.2 white) over the date (Inter 12px `rgba(255,255,255,.65)`), then a 44px search target and the 40px white avatar. Row two: three equal tappable figures separated by `1px rgba(255,255,255,.18)` dividers — `Disponível` / `Tarefas hoje` / `Eventos`, label Inter 600 11px `rgba(255,255,255,.6)` over value Roboto 20px white. Each figure opens its tab.
- **Precisa de Si** — only what needs a decision, ordered by urgency: tasks awaiting confirmation, outstanding settle-up, envelopes at their limit, warranties expiring, tasks still open today. Since 1.31.0 also *Medicação a acabar · {member}* (amber, `idcard`), three days before a medicine box runs out ahead of the prescription, only for whoever can see that health record. Row: `1px solid var(--c-grey-3)`, `border-left: 4px solid {line}`, radius 6, `padding: 14px 16px`, 22px icon, title over meta, chevron. Colours per item 7 in *Visual language*. The whole block disappears when there is nothing.
- **Action pair** — two 44px buttons side by side: `Compras` (tonal: `var(--c-act-bg)` + `1px solid var(--c-act-brd)`, label `var(--c-act-fg)`) and `Tarefas` (`1px solid var(--c-grey-3)`, label `#6A7282`).
- **Section `Agenda de Hoje`** — heading Roboto Bold 20px `#67769B`, letter-spacing 0.1px. Rows: white card `border-radius: 16px`, shadow `elev-1`, `padding: 14px 16px`, gap 12px — time (Inter 600 13px `#6A7282`, fixed 44px width), a **4px full-height rounded bar in the responsible member's colour**, title (16px `#434343`) over who (Inter 12px `#6A7282`), then a status pill (`A Decorrer` info / `A Aguardar` neutral).
- **Section `Tarefas de Hoje`** — heading plus a `Ver todas` link (Inter 600 12px, accent). Three task rows (see Tarefas for row spec). Tapping toggles completion.
- **Section `Orçamento de Agosto`** — tappable white card radius 8: label `Disponível` (Inter 600 12px `#67769B`) over amount (Roboto 28px/1.2 `#434343`), right-aligned `de 2 400,00 € / orçamento` (Inter 12px `#6A7282`, `white-space: nowrap`); an 8px progress track `#F0F2F5` with a solid `#1890FF` fill at the spent percentage; then a pace line (Inter 12px `#6A7282`).
- **Note tile** — `background: var(--c-grey-1); border: 1px solid var(--c-grey-3); border-radius: 6px; padding: 14px 16px`, infoCircle icon 22px `#6A7282` + 15px/1.5 text. Copy switches between the outstanding settle-up amount and "As contas entre a Rita e o Tomás estão acertadas."

**1.33.0** (`design/cinco-do-mercado.dc.html`): *Precisa de Si* gains three rows — a school test (`escola`, info colours, «Teste de X · criança», day label), a birthday (`bolo`, info colours, «Aniversário de X», day · «faz N anos»; opens the sheet *Aniversário de X* with *Já tratado* and Primary *Prenda na lista*), and *Semana d{o/a} X por rever* (`clock`, gray; replaces the «por confirmar» row; opens *A Semana d{o/a} X*: 52 px checkbox rows under *Por Confirmar · N*, gray *Ficou por Fazer · N*, footer *Depois* + Primary *Confirmar N · X pontos*).

### 7. Dinheiro

- **Perfil Financeiro** card (radius 8, `padding: 18px 16px`): heading Roboto Bold 20px `#67769B`, then a 2-column grid (gap 16px 12px) of label/value pairs — `Orçamento` 2 400,00 €, `Gasto até 20/08` (live), `Disponível` (live, `#389E0D`), `Poupança do mês` 150,00 €. Labels Inter 600 12px `#67769B`, values Roboto 20px `#434343`. Then the 8px progress bar and pace line.
- **Envelopes** card: one tappable block per envelope — name (15px `#434343`) with `used / limit` right-aligned (Inter 13px; `#CE0002` at ≥94 % of limit), a 6px track with the envelope's colour fill, and when at ≥94 % an inline alert row: 18px warning icon `#CE0002` + Inter 12px `var(--c-error-deep)` text + a `Reforçar` action (Roboto Bold 13px, accent). After a transfer, a green line reports it (`Reforçado com 30,00 €` / `Cedeu 30,00 €`). Below all envelopes: a 1px divider and an outline pill `Mover Dinheiro entre Envelopes` (44px, refresh icon). **1.45.0** (option B of `design/o-que-falta-decidir.dc.html`): the envelope block is NOT tappable in the app — `Reforçar` is the target inside it (error #6). Admins get a second dashed `AddButton` *alterar os limites* that opens Gestão on the Envelopes tab; on desktop it is the `Ligacao` action of the Envelopes section. Row gaps across the app are 8 px (S.md) since 1.45.0 — the 51 `gap: 12` are gone, and `__tests__/o-espacamento-e-da-escala.test.js` keeps them out.
  Envelopes: Mercearia 412/550 `#1890FF`; Crianças & escola 318/340 `#1890FF`; Casa & contas 486/700 `#1890FF`; Sair & lazer 171/180 `#FF4D4F`.
- **Abrir {mês}** row above the envelopes: opens a sheet that distributes 3 200 € across the four envelopes in 25 € steps, shows what is left for the goals, and on confirm resets the month (spend to zero, transfers cleared, settle-up settled) and renames every month-bearing label.
- **Contas entre Nós** card: headline (`O Tomás deve à Rita 86,50 €` / `Está tudo acertado`) with subtitle, a status pill (`A Decorrer` / `Concluído`), divider, then three ledger rows — **a 10px dot in the payer's colour**, title over meta, signed amount right (green `#389E0D` / red `#CE0002`) — then the CTA `Marcar como Pago` (tonal 46px; becomes `var(--c-grey-1)` with muted label and `Contas Acertadas` once settled).
- **Acertar Contas** sheet (1.57.0): under the payment options, `Label` *Despesas partilhadas deste mês* and one flat `Linha` per shared expense of the month — `{descrição ou envelope} · {valor}` (15 px `text1`, one line) over `{dd/mm/aaaa} · pagou {nome}` (12 px `text3`), and a `BotaoCompacto` *Não dividir* (contorno, `largura="conteudo"`, 44 px) at the right; only the button is tappable. It opens a `Confirm` *Deixar de dividir {valor}?* («A despesa em {envelope} continua no envelope, mas fica a cargo de {nome} e sai da conta entre os dois. Para voltar a dividi-la, registe-a outra vez.»). A server error stays in the sheet in `errTexto` 14.5 px. The card's CTA (and the desktop «Contas entre nós» row) stays tappable when settled if there is any shared expense.
- **Despesa** sheet (1.59.0, `src/sheets/EditarDespesa.jsx`): title *Despesa*, sub *Corrigir ou apagar o que já foi lançado*. Opens from an expense row in **Extrato do mês** (the whole row is one `Pressable`, `minHeight` 44, label `{título}, {valor}. Corrigir ou apagar`; a 12 px `text3` hint *Toque numa despesa para a corrigir ou apagar.* under *Movimentos*; other movements are not tappable) and from an invoice row in **IRS do ano** (the text-and-value part, beside — never around — the 44 px e-Fatura checkbox; only server rows). Fields as in *Registar Despesa*: `Label` *Valor* + `NumField`, *Descrição* `TextInput` (44, `raioDoCampo`, `t.card`, max 80), `CampoDeEscolha` *Envelope*, *Quem pagou* `EscolherPessoa` (adults), the *Dividir a meias* `Toggle` card (`t.subtle`, padding 14, gap `S.md`). Footer `Primary comum` *Guardar alterações*, sub `Nada mudou` / `Escreva um valor` / `Escolha o envelope e quem pagou` / `Fica no mesmo dia, com os valores novos`. Then a 1 px `divider` and the outlined *Apagar despesa* button (44, `state.err` border, trash 18 + 14 px `errTexto`) — the *Apagar conta* pattern. On an invoice (has `nif_emitente`), both save and delete go through a `Confirm` titled *Já registou no e-Fatura?* with «Verifique se já registou esta fatura no e-Fatura. Caso contrário, os valores apresentados poderão não estar corretos.» (delete: destructive, adds what leaves). A manual expense saves directly; delete is a destructive `Confirm` *Apagar a despesa?* («{valor} sai de {envelope}, do gasto do mês[ e da conta entre os dois]. Não se desfaz.»). Buttons *Voltar* / *Guardar* or *Apagar*. Errors stay in the sheet, 12.5 px `errTexto`.
- **IRS do ano** (1.59.0): the first element of the sheet, above the year `Segmented` and shown while loading, is a fixed notice — `warning` 20 px in `state.warnTexto` + 14 px `text2`: «Estes valores podem não estar corretos: confirme-os no e-Fatura, que é onde contam.»
- **Equipamentos da Casa** card: fileDone icon + heading + `{n} equipamentos · {n} em garantia`, chevron; divider; 2-column summary (`Valor registado`, `Próxima manutenção`). Tapping opens the equipment screen.
- **Ler fatura** (1.29.0, `design/fatura-irs-escola.dc.html`, desenho B): a second dashed button beside *registar despesa*, same height, with the `codigoQr` icon; web only. Opens the sheet *Ler Fatura* (live camera, the QR scanned five times a second at 960 px with `jsqr`; on the computer a drop zone for the photograph or the PDF; 1.31.0: the file button reads *Imagem ou PDF* on the phone and *Escolher o ficheiro* on the computer, and a PDF is searched on its first, last and second page; 1.61.0: a PDF without a QR code is read from its text, the sheet warns *Este PDF não tem código QR…*, shows *Total da fatura* as a `NumField` to correct, the receipt box says *NIF da loja não lido* when it was not found, the IVA line hides when the text had none, and *Fatura em nome de* is a `CampoDeEscolha` when the buyer's NIF was not read; the action reads *Falta o total* while there is none; 1.62.0: the file button reads *Fotografia ou PDF* on the phone, a line under the viewfinder (`camera` icon) says *Sem código QR? Toque em «Fotografia ou PDF»…*, the viewfinder pill turns into *Não encontra o código? Fotografe o talão inteiro* after 8 s, and a photo without a code is read through its letters — the warning asks to check the cents; with no shop NIF the warning says it looks like a Multibanco slip and the IRS rows go away). Once read, *Confirmar a Fatura*: a receipt box (shop, `NIF · dd/mm/aaaa · número`, IVA, Total), *Nome da loja* (the QR does not carry it; remembered by NIF), the person from the buyer's NIF (avatar + «Fatura em nome de …»), or *De quem é o NIF …?* when nobody in the house has it, or a warning for a consumer-final invoice; *Para o IRS* and *Envelope* as `CampoDeEscolha`, *Quem pagou*, *Dividir a meias*; footer *Ler outra* + *Registar X €*. A repeated ATCUD disables the button with a warning. 1.32.0 (`design/fatura-com-produtos.dc.html`, design B): from a PDF the text lines are read too; under the Total a line in `okTexto` («As N linhas lidas somam X (com −Y de descontos).», `check`) or `warnTexto` («… faltam Z. Regista-se o total do código.», `warning`); above *Nome da loja* a `storefront` line «N produtos foram mais baratos noutra loja — poupava X.»; after *Para o IRS* three blocks: *Novos · N* (SectionTitle; per line a 44 px name TextInput with the price at the right, «Na fatura: …» 12 px, a *Corredor* `CampoDeEscolha` starting *Por escolher*, and an *Ignorar* text button), *Reconhecidos · N* (52 px rows: product, corridor · quantity, price, the difference to last time in `errTexto`/`okTexto`; tapping sends it back to Novos), *Ignorados · N* (a 44 px toggle with a caret; rows with *Repor*). «Mais barato em {loja}: X · poupava Y» in `warnTexto` 12 px under any line (1.33.6: «em», never «no» — a shop name has no known gender). 1.35.0 (`design/ligar-faturas-a-lista.dc.html`, option A): each *Novos* row is «Na fatura: …» 12 px with the price at the right, then *É o artigo da casa* as a `CampoDeEscolha` — the proposed article of the list or the house, *Artigo novo* (shows the 44 px name TextInput and *Corredor*) or *Não é produto* (replaces the *Ignorar* button) — and one 12 px line under it: «Está na lista desta ida» in `actFg`, or «{corredor} · dos artigos da casa». Recognised rows add «· na lista desta ida». Before *Envelope*, *Da lista desta ida · N* (SectionTitle): 52 px checkbox rows (`MarcaDeEstado`, `aria-checked`), name · quantity over «veio nesta fatura — sai da lista, comprado»; a habitual has no mark and reads «habitual — comprado, fica para a próxima ida»; a 12 px legend «N outros artigos ficam na lista. Desmarque o que veio mas ainda tem de se comprar.» The footer button reads *Registar X € e tirar N da lista*, `largo`. A new product's suggested name carries the accents the invoice drops (1.33.6): from words the house already wrote (products, shopping list), then a short list of grocery words («PAO DE FORMA» → «Pão de forma»); an unknown word stays as read. *Registar* is disabled while a Novo has no name. From a photograph: one line «Os produtos e os preços leem-se do PDF da fatura. De uma fotografia, só o código.»
- **IRS de {ano}** row inside the top card, under the statement row (same 44 px row, `recibo` icon): opens *IRS de {ano}* — a two-year `Segmented`, the house total (sum of the people), one row per member (avatar, categories, total; tap expands the invoices with a 44 px checkbox «confirmada no e-Fatura»), the invoices without a house NIF apart (not counted), and *NIF de cada pessoa* (editable, check digit validated). On the computer, a table above: categories × people × house. In February (1–25) the row's subtitle turns amber with the days left, and *Precisa de Si* gets an amber line.
- **Metas da Família** card: per goal, name + `1 920,00 € de 3 000,00 € · julho de 2027`, and a 6px `#1890FF` progress track. Goals: Férias no Algarve 64 %, Carro novo 22 %.

### 8. Tarefas

- **Member filter** — pill row, `min-height: 40px`, `padding: 10px 15px`, gap 8px. Each non-"Todos" pill carries an 8px dot in that member's colour (white when selected). Selected: `background/border #001529`, label white Inter 600 13px. Unselected: transparent, `1px solid #D9D9D9`, `#434343`. Options: `Todos`, `Rita`, `Tomás`, `Léo`, `Mia`.
- **Semanada das Crianças** card *(saiu das Tarefas em 10/09/2026: vive no Dinheiro como «Cofres das Crianças», uma linha plana por criança — avatar, nome, pontos por pagar, saldo à direita — e a linha abre o cofre)*: heading + `1 pt = 0,10 €`; a 2-column grid of tappable child cards (`#FAFAFA`, `1px solid #D9D9D9`, radius 16, padding 14): colour dot + name, points (`{n} pt` Roboto 20px) and `{€} por pagar`, divider, then `No cofre` with the vault balance in `#389E0D`. Tapping opens that child's vault sheet.
- **Task rows** — `border-radius: 16px; padding: 14px 15px; min-height: 44px; gap: 12px`. Contents: 26px status icon (checkCircle `#52C41A` when done, else infoCircle `#6A7282`), a **4px bar in the assignee's colour**, title (16px `#434343`) over `{quem} · {recorrência}` (Inter 12px `#6A7282`), a lock icon when the task is private, a status pill (`Concluído` success / `A Confirmar` info / `{n} pt` neutral / `A Aguardar` neutral), and a 20px **pencil** in a 36 × 44 tap target that opens the manage sheet. Done rows: `background: rgba(220,243,209,.2); border: 2px solid #BAE7A3`. Not-done: `#FCFCFD`, `1px solid #D9D9D9`. Tapping the row toggles completion; tapping the pencil must **not** toggle it (stop propagation). The **last row of the list is the creation action**: `1px dashed #A9B4C6`, radius 6, 44px, plus icon + `Acrescentar tarefa` (Inter 600 13.5px, accent).

**Two-step completion for children.** A child tapping a task sets it *A Confirmar* (clock icon, `#1890FF`, info-tinted row); an adult tapping that row confirms it and only then do the points count. An adult tapping an open task completes it directly. In the child app the meta line reads *"Feito — a aguardar confirmação"*.

**Rotation.** *Gerir Tarefa* carries an *Alternar entre as crianças* toggle: when on, the assignee changes every Monday, round the list of children, and the hint reads «Muda à segunda-feira. Esta semana: X; na próxima: Y.» Off, «A tarefa fica sempre com o mesmo membro.» (1.31.0: the rotation is stored on the task, `roda_desde`, and every phone computes the same week.)

Seed tasks (id, title, assignee, recurrence, points, today?, done?):
`lixo` Pôr o lixo na rua · Léo · Rotina de quinta · 20:30 · 3 pt · today;
`mesa` Levantar a mesa do jantar · Mia · Rotina diária · 2 pt · today · done;
`mochila` Arrumar a mochila da escola · Léo · Dias de semana · 21:00 · 2 pt · today;
`roupa` Máquina de roupa + estender · Tomás · Quinta e sábado · 0 pt · today;
`plantas` Regar as plantas da varanda · Mia · Quarta e domingo · 2 pt;
`meds` Vitamina D das crianças · Rita · Rotina diária · manhã · 0 pt · done.

Baseline points before task completions: Léo 14, Mia 11.

### 9. Compras — Lista

- **Summary card:** 2-column grid — `Artigos na lista`, `Por comprar`, `Estimativa`, `Envelope Mercearia` (the last in `#389E0D`). Divider. Then the shopper row: 36px `#FAFAFA` avatar ringed `2px solid #D9D9D9` with `T`, `Compras de sábado · Tomás` over `23/08/2026 · 10:30 · Continente de Belém`, and an `Alterar` action.
- **Per-section groups** (`Frutas & Legumes`, `Frescos`, `Mercearia`, `Casa`): heading + `{n} artigos`, then rows `padding: 13px 15px`: 26px state icon, label over meta, price right (`~ {est}` grey, or the real price in `#389E0D` 600 once bought), and a 20px pencil (34 × 44 target) opening the item manage sheet. Bought rows take the green filled treatment; out-of-stock rows show closeCircle and `Sem stock · adiado para a próxima lista` with the label in `#6A7282`.
- **Creation row** after the last section: `1px dashed #A9B4C6`, radius 6, 44px, `Acrescentar artigo à lista`.
- **Artigos Habituais** card: heading with count, explanatory line ("… entram na lista sozinhos, todas as segundas-feiras."), and a `Gerir Habituais` outline 44px.
- **Footer bar** (white, top divider, `padding: 12px 16px 10px`): a single tonal 44px `Iniciar Compras` — the creation action moved into the list.

Seed items — 13 rows across the four sections with `est`, `real`, provenance and a `staple` flag; full list in the prototype's `ITEMS` array. Total estimate 37,00 €.

**1.34.0 — a lista que sugere** (option B of `design/compras-com-despensa.dc.html`; adults only). At the top, a 44 px field *Pôr na lista — escreva o nome* (plus icon in `titulo`, clear × 44×44). Typing shows up to five of the house's articles (accent-insensitive; those starting with the text first; those already on the list last, marked *na lista*): name 15 px over `{corredor} · {ritmo} · comprado há N dias · {€}` 11.5 px, and a tonal `Pôr` (BotaoCompacto). When the name does not exist, a last row *«x» · Artigo novo — escolhe-se o corredor* with an outline `Criar`, which opens *Novo Artigo* with the name filled in. Below it, *Está na altura · N* (section title, *Pôr todos* on the right when N > 1, 44 px) with one 48 px row per article whose rhythm has run out: name over `{ritmo} · comprado há N dias`, an outline `Ainda há` and a tonal `Pôr`; the section is absent when N = 0. Under the list, after *Produtos e preços*, a 52 px row *Artigos da casa* («N artigos · por corredor, e o ritmo de cada um»), which opens a sheet with every article grouped by aisle; tapping a name shows the rhythm list inside the same sheet. On the computer the add box shows the same suggestions under it, and the right column gains *Está na Altura* (with *Nada a repor agora.* when empty) and *Artigos da Casa*.

**1.40.2 — no price.** A list row (phone and desktop) and an out-of-stock row of the cart whose estimate is zero show «sem preço» in `text3`, same size as the price, instead of «~ 0,00 €». The shop mode keeps its pencil.

**1.40.0 — the sub-line follows the rhythm.** On the phone list and the desktop list, the 11.5 px sub-line of a list row is computed from the article's current rhythm: «Artigo habitual» only for *Cada ida*, «Semanal» / «Quinzenal» / «Mensal» for the others, followed by «· Adicionado por …» when someone asked for it; «Só quando pedir» shows only who asked.

**1.39.0 — os que entram pelo ritmo.** Closing the bill adds to the next trip the articles whose rhythm runs out by its day; each is an ordinary list row whose 11.5 px sub-line reads «Pelo ritmo · semanal» (or quinzenal, mensal, cada ida) on the phone that closed the trip. No new screen.

**1.36.0 — juntar dois artigos.** In the *Artigos da casa* sheet, under the rhythm list of an open article, a 44 px text button *Juntar com outro…* in `actFg`. It opens, in the same sheet and in place of the rhythm list, a `Label` «"{nome}" é o mesmo que» over a `ListaDeEscolha` of every other article (name over `{corredor} · {ritmo} · comprado há N dias`; search above twelve) and an outline *Cancelar*. Choosing one shows 13 px `text2` «"A" passa a ser "B". As compras, os preços e as faturas de um contam no outro, e fica o corredor e o ritmo de "B".», 12 px `text3` «Desfaz-se com «Desligar» na ficha de "B", em Produtos e preços.», and *Cancelar* (outline) + *Juntar* (tonal). 1.38.0: the open article shows, under the rhythm list, a wrapping row of 44 px text buttons in `actFg` — *Mudar o nome*, *Juntar com outro…* (when there are others) and *Tirar* (not when the article is on the list). Each replaces the buttons and the rhythm list with its step: *Mudar o nome* is a `Label` *Nome*, a 44 px TextInput (border `state.err` on an error), a 12 px line — the error in `errTexto` («Já há «X» nos artigos da casa. Para os tornar um só, use «Juntar com outro…».») or «As compras, os preços e as faturas com o nome antigo continuam a contar, e a lista desta ida passa ao nome novo.» — and *Cancelar* + *Guardar* (disabled while empty or unchanged); *Tirar* is 13 px «"X" sai dos artigos da casa: deixa de aparecer nas sugestões e em «Está na altura».», 12 px «Volta sozinho se for comprado ou posto na lista outra vez. Os preços que a casa pagou ficam em Produtos e preços.», and *Cancelar* + *Tirar*. In the product sheet of *Produtos e preços*, a joined name is a row of *Nas Faturas* with the sub «Junto nos artigos da casa» and the same *Desligar*.

**1.33.0**: under the list, a 52 px row *Produtos e preços* («N produtos · o que a casa pagou, loja a loja», caret) when the house has products; on the computer a side section *Produtos e Preços*. The sheet lists products per corridor (SectionTitle «Corredor · N»), 52 px rows: name, «last price em {loja} · dd/mm», right the cheapest price with the shop in `okTexto` or «só aqui» / «o mais barato» in `text3`; a search field above 12 products. Tapping opens the product sheet (back arrow 44 px in the header): a sentence («Em Continente subiu **0,10 €** desde setembro. Mais barato em Lidl.»; when the last shop is already the cheapest, «É em {loja} que está mais barato.»), a 160 px SVG chart with one line per shop (colour **and** dash: `titulo` solid, `infoTexto` 6-4, `warnTexto` 2-4, `text2` dash-dot; a single purchase is a dot) and a legend, *Por Loja* rows, a *Corredor* `CampoDeEscolha`, a *De quanto em quanto tempo* `CampoDoRitmo` with its 11.5 px explanation under it (1.37.0; the article's rhythm, written by `ritmoDoArtigo`), and *Nas Faturas* rows with a *Desligar* text button (76 × 44; «Soltar» until 1.33.7 — a Brazilian usage).

### 10. Compras — Modo Compras (full screen)

**Purpose:** aisle-by-aisle confirmation while pushing a trolley. One hand, large targets.

- **Navbar:** back arrow (left) · `Modo Compras` / `Tomás · Continente de Belém · 10:42` · close X (right). Both exits leave shopping mode.
- **Stepper:** white strip, `padding: 14px 12px`, four equal tappable columns, each a 4px rounded bar over an Inter 11px centred label. Bar/label colours: active = accent; a section with nothing left open `#52C41A` / `#389E0D`; otherwise `#D9D9D9` / `#6A7282`. Labels `Frutas`, `Frescos`, `Mercearia`, `Casa`.
- **Cart card:** `Total no carrinho` label over the live total (Roboto 28px), right-aligned `estimativa … / envelope …`; an 8px track whose fill is `#1890FF` while within the envelope and `var(--c-error-deep)` once over — there is no intermediate amber step; then `{n} de {n} artigos confirmados · {n} por confirmar · {n} sem stock`.
- **Item rows:** `min-height: 64px; padding: 16px; gap: 14px` — 32px state icon, label (17px) over meta, and on the right either the two-line action stack (`Confirmar` Roboto Bold 14px accent above `Sem stock` Inter 600 11.5px `#6A7282`) or, once confirmed, the real price in `#389E0D`. Tapping the row confirms (and un-confirms); `Sem stock` must stop propagation.
- **Over-budget banner** when the cart exceeds the envelope's remaining amount, naming the excess.
- **Footer:** a note line, then the primary button 52px — `Secção Seguinte` on `var(--c-grey-1)` while items remain, `Fechar Conta e Registar Despesa` on `var(--c-act-bg)` when everything is handled or on the last section — then a text `Voltar à Lista` (44px, back arrow + Roboto Medium 14px `#6A7282`).

### 11. Compras — Compras Concluídas (receipt)

Navbar `Compras Concluídas` / `23/08/2026 · 11:18 · Continente de Belém`. A green success block (`rgba(220,243,209,.2)`, `2px solid #BAE7A3`, success-tinted shadow) with a 48px checkCircle, `Despesa registada com sucesso.` and the total at Roboto 32px. Then a **Detalhe da Despesa** card with label/value rows (`Envelope` Mercearia, `Pago por` Tomás, `Dividido a meias com` Rita · half the total, `Envelope após a despesa`), and a **Resumo da Lista** card (bought count and value; deferred count). Footer CTA `Ver Impacto no Orçamento` → Dinheiro, with the real total written into the envelope and the month's spend.

### 12. Agenda

- **Calendar card** with a header: the month name (or `Calendário` when expanded) and a **Ver mês / Ver semana** toggle.
  - *Collapsed* — the week strip: seven tappable columns (`padding: 8px 0`, radius 4) with weekday, day number and event count. The week is computed (17–23 August 2026).
  - *Expanded* — a month grid: a navigation row (`‹‹` year, `‹` month, month + year, `›` month, `››` year, each a 40px target), the seven weekday initials, then rows of 46px cells. The grid is computed from the real calendar — day count and starting weekday are correct for any month, and empty trailing weeks are dropped. Each cell shows the day number and up to three 5px dots in the owners' colours. Outside the current month the grid shows no events and a **Voltar a hoje** action appears; in the current month the footer reads *Mês atual*.
  - **Day states:** *selected* = `background: #001529` with white number (this is the primary state — tapping any day selects it, in both the strip and the grid); *today, not selected* = `var(--c-act-bg)` fill with `var(--c-act-fg)` number; *has events* = `var(--c-grey-1)`; otherwise transparent.
- **Selected-day panel** (below the calendar, only when a day is selected): the full date, a `Limpar` action, that day's **events** (tap the pencil to edit) and that day's **tasks** (the routines whose recurrence covers that weekday, with their current state), then `Agendar Neste Dia`.
- **Member legend:** a wrapping row of 10px dots + names (Inter 600 12px `#6A7282`).
- **Day groups:** every day that has events plus today, in date order, headed `Hoje · Quinta, 20/08` / `Amanhã · Sexta, 21/08` / `Domingo, 23/08`. Event rows: time, a 24px member avatar with the initial, title over who, a **visibility pill** (`Família` info / `Só eu` neutral) and a pencil that opens *Gerir Evento* (change time, flip visibility, remove).
- **Creation row** at the end: `1px dashed #A9B4C6`, radius 6, 44px, `Agendar um evento`.
- **Dias inteiros** (1.29.0, desenho A): national holidays, the chosen municipal holiday and the school calendar are all-day lines inside the day groups — no time, a 24 px disc (`subtle`) with the `feriado` or `escola` icon in `titulo` instead of the avatar, the name and who it concerns («Feriado nacional», «Léo e Mia»); not editable, no visibility pill. A school interruption shows on its first day and on today, never on every day. A third dashed button *escola e feriados* opens the sheet *Escola e Feriados* (two switches and the municipal `CampoDeEscolha`), saved per person in `preferencias.agenda_camadas`. On the computer the same lines read «Dia todo» with the icon, and the side column gains *Escola e Feriados*.
- **Anos letivos** (1.30.0, desenho A of `design/calendario-escolar-na-app.dc.html`): the *Escola e Feriados* sheet gains a section *Anos Letivos* — one `Row` per year with a pill («Veio com a app» in `subtle`, «Escrito pela casa» in `ok`, «Falta» in `warn`), and the sheet action *Acrescentar 2027/28* (tinted `Primary`, adults only). Tapping a year opens, inside the same sheet, *Ano Letivo 2027/28*: `CampoData` for *Início das aulas*, a «de»/«até» pair for each of the three holidays (side by side only where there is width — `flexBasis: 260` — because the calendar opens under the field), one `CampoData` per child for *Último dia de aulas* with the child's avatar, and *Outros Dias sem Aulas* (name, de, até, a 44 trash target, and a tinted «Outro dia sem aulas»). Action row: «Voltar» text button + *Guardar 2027/28*. Errors are one line in `errTexto`; from 1.33.2 the dates must also come in order — start, Natal (beginning in December), Carnaval, Páscoa, last day of classes. Children see the list without chevrons and cannot open it. From 1 July, *Precisa de Si* shows adults an amber `escola` line «Falta o calendário escolar de 2027/28» that opens the form directly.

**Visibility rule:** a private event is only ever listed for its owner. Enforce this server-side (see *Backend & Sync*).

### 13. Sheet: Agendar Evento

Bottom sheet: white, `border-radius: 8px 8px 0 0`, `padding: 20px 16px 0`, `max-height: 700px`, `box-sizing: border-box`. Structure is **fixed header / scrolling middle (`flex: 1; min-height: 0; overflow: auto`) / pinned footer (`padding: 14px 0 30px`)** — the sheet must never exceed the screen or cover the status bar.

Fields, in order:

1. **O que quer agendar** — a real text input (height 48, radius 8, `1px solid var(--c-grey-3)`, 15px). Below it, the three former presets survive as **suggestion chips** (radius 4, `padding: 7px 11px`, min-height 34) that fill the field; the active one takes the tonal treatment. Saving with an empty field stores *Compromisso*, never blank.
2. **Dia e hora** — a single 48px row: calendar icon, the full date (`Quinta, 20/08/2026`) over `às 19:00` (Inter 12px muted), and an `Alterar` action in the accent. Tapping anywhere on the row opens the popup in *13b*.
3. **Responsável** — a 2-column pill grid with member dots.
4. Then the **share block** — `#FAFAFA` card, `1px solid #D9D9D9`, radius 8, padding 16: a 24px icon (home when shared, lock when private), `Partilhar com a família` (16px) over a hint (Inter 12px/1.5), and a **toggle** on the right: 52 × 30 pill track (`#001529` on, `#D9D9D9` off), `padding: 3px`, with a 24px white knob (shadow `elev-1`) justified to the end when on. Footer CTA `Guardar Evento`.

Hints: on → *"Fica visível para os 4 membros da casa e entra na Agenda de todos."*; off → *"Fica apenas no calendário da Rita. Ninguém mais o vê."*

**1.33.0**: when the house has children, a toggle *É um teste* below the date; on, the *Responsáveis* section gives way to *O Teste*: *De quem* (child avatars) and *Disciplina* (`CampoDeEscolha` of ten subjects plus the house's own, and «Outra…» → a text field); the title fills itself («Teste de Matemática»). The sheet *escola e feriados* is now *Camadas da Agenda* (entry «escola, feriados e aniversários»): a third toggle *Aniversários*, a section *Aniversários* (rows with `bolo`, «dd/mm · faz N anos · daqui a N dias») and a tinted button *Novo aniversário*, which opens *Novo Aniversário* in place: Nome, Dia (`NumField`, 88 px) + Mês (`CampoDeEscolha`), Ano (para a idade), Avisar (member balls, several), Com antecedência (`CampoDeEscolha`), Quem vê (`Segmented`: A casa toda / Os adultos); footer *Voltar* (+ *Apagar* when editing) + Primary *Guardar*.

### 13b. Popup: Dia e hora

One popup owns both halves of "when", so day and time are never split across two controls. Centred modal (z above the sheet), scrim `rgba(0,0,0,.5)`, card `1px solid var(--c-grey-3)`, radius 6, `padding: 18px 16px`, column gap 14.

- **Header** — `Dia e hora` + close.
- **Navigation row** — `‹‹` year, `‹` month, `{Month} de {Year}`, `›` month, `››` year; each control a 38px target, radius 4.
- **Month grid** — the seven weekday initials, then rows of 42px cells computed from the real calendar (day count, starting weekday, trailing empty weeks dropped). Selected day = `var(--c-storm-blue)` with white number; today (unselected) = `var(--c-act-bg)` fill + `var(--c-act-brd)` border with `var(--c-act-fg)` number; otherwise transparent. **Tapping a day does not close the popup** — the time is chosen in the same view.
- **Hint** — *"Toque no dia. Toque na hora para a ajustar."*
- **Hora row** — the label on the left and the time as a **tappable chip** on the right (radius 4, `padding: 6px 10px`, min-height 32; tonal when open). Tapping toggles the roller.
- **Roller** (revealed only by that tap, right-aligned under the chip) — **60 × 45px**, `var(--c-grey-1)` bed, `1px solid var(--c-grey-3)`, radius 4, two scroll-snap columns (hours 00–23, minutes in 5-minute steps) separated by a 1px `var(--c-grey-2)` rule. **No selection band**: the centred value renders at 14px/700 in `var(--c-act-fg)` at full opacity, neighbours at 10px/600 in `var(--c-text-secondary)` at **opacity .35**. Row height 15px, with a 15px spacer top and bottom so the first and last values can centre. Both drag and tap select; the scrollbars are hidden (`.nc-roller` — the one rule that cannot be inline).
  **Known trade-off, decided deliberately:** the faded neighbours compute to ≈2.4:1 contrast. They are a position cue, not text to read — the selected value carries the information. If your platform's accessibility bar forbids that, the fallback already explored is a 60 × 42 box with a hairline selection band and neighbours at `var(--c-text-muted)` (4.63:1); see option **10a** in `Nossa Casa 5 Direcoes.dc.html`.
  **Implementation note:** in a scroll-snap wheel, wheel position is DOM state, not React state. The prototype writes `scrollTop = index × rowHeight` explicitly on open and on tap (repeated at 60/200/450 ms to win against mount and snap settling), and treats a scroll event as user input for 500 ms so programmatic alignment never fights the finger. Use your platform's native picker instead if it offers one — this is the behaviour to match, not the code.
- **Footer** — `Confirmar {dd/MM} · {HH:mm}`, tonal 44px, which closes the popup. Both values are already written to the draft as they are picked; the button is a dismissal, not a commit.

### 14. Popup: confirmation of a scheduled item

Shown before saving **any** scheduled thing — event, task, or maintenance. Centred modal, z above sheets. Icon (home/lock) + title, a body paragraph, a `#FAFAFA` summary block with three rows, and the actions `Confirmar e Partilhar` / `Confirmar como Privado` (orange pill 52px) and `Voltar e Alterar` (outline pill 48px).

The summary labels change with the kind — **do not hard-code "Evento"**:
| Kind | Row 1 label | Row 2 label |
|---|---|---|
| Event | Evento | Quando |
| Task | Tarefa | Recorrência |
| Maintenance | Manutenção | Quando |

Row 3 is always `Visibilidade` → `Família — 4 membros` (`#1890FF`) or `Só eu — {nome}` (`#6A7282`).

Bodies (shared / private):
- Event: *"Este evento vai aparecer na Agenda de todos os membros da casa e qualquer adulto poderá alterá-lo. Confirma?"* / *"Este evento fica visível apenas para si. Os restantes membros não o verão na Agenda partilhada nem receberão aviso. Confirma?"*
- Task: *"Esta tarefa vai aparecer nas Tarefas de todos os membros da casa, e os pontos contam para a semanada. Confirma?"* / *"Esta tarefa fica visível apenas para si. Não aparece na lista dos restantes membros nem gera aviso. Confirma?"*
- Maintenance: *"Esta manutenção vai aparecer na Agenda de todos os membros da casa e fica registada na ficha do equipamento. Confirma?"* / *"Esta manutenção fica visível apenas para si, mas continua registada na ficha do equipamento. Confirma?"*

### 15. Sheet: Nova Tarefa

Same sheet chrome. Fields: **Tarefa** (four option rows), **Atribuir a** (2-column member pill grid with dots), **Recorrência** (`Todos os dias`, `Dias de semana`, `Uma vez`), **Pontos para a semanada** (`Sem pontos`, `2 pt`, `3 pt`, `5 pt`), and the same share block and toggle. CTA `Guardar Tarefa` → the confirmation popup.

### 16. Sheet: Gerir Tarefa (from the row pencil)

Header: task title over `{quem} · {recorrência} · {n} pt`. **Reatribuir a** member grid; **Pontos** pill row. Actions: `Guardar Alterações` (orange 52px) and `Remover Tarefa` (destructive outline: `2px solid #F16505`, 48px, trash icon, Roboto Bold 15px `#F16505`, hover `rgba(241,101,5,.06)`).

### 17. Sheet: Adicionar Artigo

Fields: **Artigo** (four option rows), **Secção** (2-column pill grid, labels ellipsised), and an **Artigo habitual** toggle block (refresh icon; hint *"Entra na lista sozinho, todas as segundas-feiras."* / *"Compra pontual — entra apenas nesta lista."*). CTA `Adicionar à Lista` — no confirmation popup: a grocery item is not a scheduled, visibility-bearing thing.

### 18. Sheet: Gerir Artigo (from the row pencil)

Header: item label over `{secção} · estimativa {€}`. A `#FAFAFA` row stating `Artigo habitual · semanal` or `Compra pontual`. Actions: `Adiar para a Próxima Lista` (outline 52px, clock icon) and `Remover da Lista` (destructive outline 52px).

**1.42.0** (option A of `design/adiar-um-artigo.dc.html`): below the divider, a `Primary comum` with the `clock` icon — *Adiar para a próxima ida*, or *Trazer para esta ida* when the item is already deferred — and an 11.5 `text3` line saying what it does; it applies at once and closes the sheet, above *Apagar artigo*. In *Compras* the deferred items sit in a last section *Para a Próxima Ida* (`clock` section icon, count at the right): 15 `text3` label, the `clock` mark (`MarcaDeEstado estado="adiado"`, 20, `text3`) in place of the circle, «Toque para o trazer de volta a esta ida», `~ {est}` and the pencil. The row brings the item back; the pencil opens the sheet. They count in *Artigos na lista* and not in *Por comprar* nor *Estimativa*. Same section on the computer, with the clock as the 44 px target that brings it back.

### 19. Sheet: Mover Dinheiro

Fields: **Retirar de** and **Reforçar**, each a **2-column grid** of cells (radius 8, `min-height: 52px`) showing the envelope name on one line and `livre {€}` beneath — a single-line pill row does not fit at 402px and stacks into eight rows. Selecting a name for one side swaps it out of the other. Then a `#FAFAFA` amount block (`Valor a mover`, the amount at Roboto 32px, and 10/20/30/50 € pills), and a preview sentence naming both resulting limits: *"O limite de Casa & contas passa a 670,00 € e o de Sair & lazer a 210,00 €. Não sai dinheiro da conta — é só uma redistribuição do orçamento."*

Validation: if the amount exceeds the source envelope's free amount, the preview explains it and the CTA becomes grey `#D9D9D9` / `Valor Indisponível`. Otherwise `Confirmar Movimento`.

`max-height: 660px` with the scrolling middle and pinned CTA.

### 20. Sheet: Cofre da criança

Header: 44px avatar in the child's colour + `Cofre do Léo` / `Cofre da Mia` over `1 pt = 0,10 € · pago pela Rita`. A green balance block (label, balance at Roboto 36px, and either *"Mais {€} por pagar desta semana ({n} pt)."* or *"Semanada desta semana já paga."*). **Movimentos** list — icon, title over meta, signed amount. Actions: `Pagar Semanada · {€}` (orange 56px; grey + `Semanada Paga` when nothing is pending) and `Dar Bónus de 1,00 €` (outline 48px, smile icon). Paying moves the pending points' value into the vault and prepends a movement.

Seed balances: Léo 12,40 €, Mia 8,90 €. Seed movements per child: last week's allowance, a `Bónus — boletim escolar +5,00 €`, and an authorised withdrawal.

### 21. Equipamentos da Casa (full screen)

Navbar: back arrow + `Equipamentos da Casa` / `{n} equipamentos · {n} em garantia`.

Summary card: 2-column grid — `Equipamentos`, `Valor registado`, `Garantias a expirar` (`#AD8B00`), `Próxima manutenção`.

**Registados** list. Each card (`#FCFCFD`, `1px solid #D9D9D9`, radius 16, padding 16, shadow elev-1): name (16px) over `Comprado a {data} · {€}`, a warranty pill on the right, a divider, then a clock icon + `{manutenção} · {data}` or `Sem manutenção agendada`.

**Warranty state from days remaining:** `> 90` → `Em Garantia` (success pill); `0…90` → `Garantia a Expirar` (warning pill); `< 0` → `Fora de Garantia` (neutral pill).

Footer CTA `Registar Equipamento` (orange 56px, camera icon).

Seed equipment: Máquina de lavar roupa Bosch (Eletrodomésticos, 12/03/2025, Worten · Colombo, 549 €, warranty to 12/03/2027, 203 days, Limpeza do filtro 15/09/2026); Frigorífico Samsung RB34 (04/10/2023, El Corte Inglés, 899 €, to 04/10/2026, 44 days, Substituição do filtro de água 28/09/2026); Caldeira Vulcano 24 kW (Aquecimento, 18/11/2021, Instalador Aquatérmica, 1 250 €, to 18/11/2023, −1007 days, Revisão anual obrigatória 02/11/2026); Portátil Dell da Rita (Informática, 20/01/2026, Dell Online, 1 099 €, to 20/01/2028, 517 days, no maintenance).

### 22. Sheet: ficha do equipamento

`max-height: 720px`, scrolling middle, pinned footer.

- **Warranty block** tinted with the state's pill colours: `Garantia` label, the state at Roboto Medium 20px in the state colour, and a line — *"Faltam 203 dias · termina a 12/03/2027."* or *"A garantia terminou a 18/11/2023. Qualquer assistência é paga."*
- **Fotografias:** a 2-column grid of two image drop targets (radius 8, height 130px) captioned `Fatura de compra` and `Equipamento e n.º de série`. Each is per-equipment (ids `nc-fat-{id}` / `nc-eq-{id}`). In production these are camera captures / gallery picks, uploaded to file storage; the record keeps only a reference.
- **Details card:** label/value rows — `Preço de compra`, `Data de compra`, `Onde`, `Manutenção`.
- **Footer:** `Agendar Manutenção` (orange 56px, calendar icon); `Exportar Fatura` (outline 48px, printer icon) which becomes `Fatura Exportada` plus a green confirmation line — *"Fatura enviada para {email} em PDF, com o registo de compra e a garantia."*; `Remover Equipamento` (destructive outline 48px).

**1.33.0**: a *Contacto* field (`CampoDeEscolha` of the house contacts, «Nenhum» first) with a tinted *Ligar* button (`telefone` icon, 44 px) when the contact has a phone; the field draws its own label, and the row aligns to the bottom so *Ligar* sits level with the box (1.33.2 — the label was drawn twice). On the computer (1.33.4, option C of the footer study) the sheet footer is one row of three equal buttons, a third each and 48 high: *Agendar manutenção*, *Exportar fatura*, *Guardar alterações* (`Primary largo`, the only one); on the phone *Guardar alterações* stays full width above the other two. The same field sits in an expanded consultation in *Saúde*, after *Dia e hora*. *Gestão da Casa* gains a fifth tab *Contactos* (tab padding 5, measured: the strip ends at 339 px on a 402 px phone): groups Saúde/Escola/Casa/Família/Outros, 52 px rows (name; papel · telefone) with a 44 px `telefone` button at the right, and the dashed *novo contacto*; the sheet *Novo Contacto*: Nome, Papel, Telefone, E-mail, Grupo; footer (*Apagar* +) Primary *Guardar contacto*. Child app, *Tarefas*: *Os Meus Testes* and *Aniversários* sections above *Trocas*.

### 23. Sheet: Registar Equipamento

`max-height: 720px`. Fields in order: **Fotografias** (two 120px drop targets captioned `Fatura` and `Foto do equipamento`), **Que equipamento** (four option rows), **Categoria** (2-column pill grid: Eletrodomésticos, Aquecimento, Informática, Outros), **Preço pago** (99/199/549/899 € pills), **Garantia** (1 ano / 2 anos / 3 anos pills) with the hint *"A garantia fica registada até {data}. Avisamos 60 dias antes de expirar."*. CTA `Guardar Equipamento`.

### 24. Sheet: Agendar Manutenção

**1.41.0 (23/12/2026)** — built as specified, option B of `design/manutencao-na-agenda.dc.html`: the three types as `Choice`s, *Dia* (`CampoData`, future only) and *Hora* in two columns, an optional *Notas* field (kept in the equipment's `maint`), *Quem vê* as three `Choice`s (*Toda a família* / *Só os adultos* / *Só eu*), a hint line, and *Agendar* in the fixed footer → `ConfirmShare` → an event linked to the equipment (`eventos.equipamento`). The equipment sheet shows the next linked event (`{tipo}` over `{dd/mm/aaaa} às {hh:mm} · na Agenda`, then the notes); the list line reads `{tipo} · {Qui 14/01} às {hh:mm}`.

Header: `Agendar Manutenção` over the equipment name. **Tipo de intervenção** (`Revisão`, `Limpeza`, `Assistência técnica`), **Dia** and **Hora** columns, and the share block + toggle. CTA `Agendar` → the confirmation popup (kind: maintenance) → the event lands in the Agenda titled `{tipo} · {equipamento}`, marked `{nome} · manutenção agendada`.

### 25. Sheet: Perfil (from the navbar avatar)

`max-height: 760px`, scrolling. Header: 44px avatar, name over e-mail, close. Then:
- **Esquema de Cor** — four option rows, each showing two 22px swatches (accent + chrome), the name, a note, and a checkCircle when active. Selected row takes the green filled treatment. Note: *"O esquema altera a cor de ação e o cabeçalho apenas neste perfil. Os restantes membros da casa mantêm o esquema que escolheram."*
  Schemes: `Azul Sóbrio` (accent `#011B58`, hover `#0A2A7A`, chrome `#001529`) — **default**; `Violeta` (`#722ED1` / `#8B4EE0` / `#1E1035`); `Cião` (`#08979C` / `#13ADB3` / `#04333B`). The choice is **per member**, stored against that member, and repaints the action colour, the tonal button tokens and the chrome across the whole app. A stored index outside the list falls back to the default. No orange scheme exists.
- **Aspeto** — three cards: `Claro`, `Escuro`, `Sistema` (follows `prefers-color-scheme`), also **per member**. Dark mode replaces the neutral ramp only: page `#00101C`, surface `#0A2033`, subtle `#10293D`, border `#1E3A4F`, text `#F0F2F5 / #DCE3EA / #93A4B5`, slate `#9DB2D6`, outline text `#A9C0E8`. **`--c-white` stays pure white in both modes** — it is the foreground on dark chrome and on accent fills; surfaces use the separate `--c-surface` token. State tints drop to a veil of their own colour.
- **Avisos** — a `Resumo diário` toggle with an hour choice (08:00 / 20:00 / 21:30) and a preview of what today's single notification would say, composed from the live state. Explicit copy: no per-event or per-task notifications.
- **Dados e Armazenamento** — a `var(--c-grey-1)` block with a lock icon, where the data lives, what the user has added, and *"O Google Calendar é consultado apenas quando abre a app — nunca em segundo plano."* Then **Histórico da Casa · {n} registos** (opens the log), `Repor Dados de Demonstração` (destructive outline 48px) and `Começar de Zero (casa nova)` (outline 48px) which empties every seed so the empty states are reachable. **1.46.0** (option A of `design/comecar-de-zero-no-telemovel-de-cada-um.dc.html`): with a server, *Começar de Zero* opens `PedidoDeLimpeza` instead of the password sheet — the red `Tile` with the warning, one flat row per admin (avatar, name, *confirmado* + `MarcaDeEstado` or *à espera · no telemóvel dele*), a note *O pedido aparece no Início do X. Vale até às HH:MM. Esta folha atualiza-se sozinha.*, an outline *Cancelar o pedido* (48px) and the accent `Primary` *Apagar os dados da casa* in the footer, disabled until every admin confirmed. The other admins see a first, red row in *Precisa de Si* — *X pediu para apagar os dados da casa* / *Precisa da sua confirmação até às HH:MM* — that opens *Apagar os Dados da Casa* with the same warning, *Pedido pela X às HH:MM · vale até HH:MM*, an outline *Recusar* and the accent *Confirmar que se apague*. **1.44.0**: after it, the sheet *Vamos Preparar a Casa* (`src/sheets/ArranqueDaCasa.jsx`) opens over Início — the house name field (admins), four flat `Linha` steps (`home`, `user`, `user`, `wallet`) each with a `MarcaDeEstado` when done, and in the footer two `Primary comum`: *Definir os envelopes agora* (opens Gestão on the Envelopes tab) and *Concluir e entrar* / *Fazer isto depois*. In *Editar Envelope* a text line under the limit reads *Rendimento X · atribuído Y · sobra Z para as metas.*, or a `Tile warn` when the limit passes the income. In *Como fazemos compras*, the *Onde* sheet ends with a dashed `AddButton` *outra loja…*.
- `Terminar Sessão` (outline 48px, logout icon).

### 26. Histórico da Casa (full screen, from the profile sheet)

Navbar: back arrow + `Histórico da Casa` / `{n} registos · mais recente primeiro`. Rows: 22px icon in the entry's colour, title over meta, and on the right the member's first name over the stamp (`dd/mm · hh:mm`). Empty state explains what will appear.

Logged events: task done / confirmed / reopened, expense registered on closing the bill, envelope transfer, allowance paid, bonus given, settle-up, item added / deferred / removed, event or task removed, equipment registered / removed, invoice exported, month opened. Each entry stores icon, colour, title, meta, member and timestamp; the log is **persisted** and capped at 200 entries. Timestamps come from the app's own clock, not the device's.

### 27. Child app — Quem está a entrar / PIN / Tarefas / O Meu Cofre

**Picker:** same glass panel; heading `Quem está a entrar?` over *"Escolha o seu nome e introduza o PIN de 6 dígitos."*; two rows (avatar in the child's colour, name, `Perfil de criança · {€} no cofre`, chevron); `Voltar`.

**PIN:** avatar + `Olá, {nome}` / `PIN de 6 dígitos` (1.33.1; it said 4 while the house and the server asked for 6); six 16px dot indicators (`2px solid rgba(255,255,255,.6)`, filled white as digits are entered); a 3-column keypad of 52px-high cells (`rgba(255,255,255,.16)`, `1px solid rgba(255,255,255,.35)`, radius 8, digit at Roboto Medium 20px white) laid out 1–9, `←`, 0, `OK` (the last two at `rgba(255,255,255,.08)`); a `Trocar de perfil` text action. `OK` enters (4 still enters for an old PIN; new PINs have 6). The child's *O Meu PIN* sheet asks 6 for the new PIN, and *Terminar sessão* in the child app asks for confirmation (1.33.1). **Read state functionally when appending a digit** — reading a stale value drops digits on fast taps. In production this is a real per-child PIN with attempt limiting.

**Child navbar:** `background` = that child's colour, 40px translucent avatar (`rgba(255,255,255,.22)`, ring `rgba(255,255,255,.5)`), `Olá, {nome}` over `{n} pontos por pagar · {€} no cofre`, and a logout icon.

**Child bottom menu:** two entries only, 24px icons, `min-height: 48px`, labels `Tarefas` and `O Meu Cofre`, active in the child's colour.

**Tarefas:** a 2-up summary card (`Por fazer hoje`, `Pontos da semana`, values at Roboto 26px) then that child's task rows at `min-height: 64px; padding: 16px` with 32px icons, 17px titles and a points pill. Tapping completes.

**O Meu Cofre:** the green balance block (Roboto 38px), `Movimentos`, and `Pedir para Usar o Dinheiro` (outline 52px) which becomes `Pedido a Aguardar Autorização` and reveals an info tile — *"Pedido enviado. A Rita ou o Tomás têm de autorizar antes de poder usar o dinheiro."* A child never withdraws unilaterally.

---

## Interactions & Behavior

**Cross-cutting state effects.** Completing a task updates that child's points, the allowance figure, the open-task counts on Início, and the child app. Closing the shopping bill writes the real total into the Mercearia envelope, the month's spend, and the settle-up balance. A transfer changes both envelopes' limits and the amount available in shopping mode.

**Full-screen takeovers.** Modo Compras and Equipamentos hide the navbar and bottom menu; both offer a back affordance in the navbar, and Modo Compras also offers a footer `Voltar à Lista`.

**Sheets.** Every bottom sheet: `border-radius: 8px 8px 0 0`, scrim `rgba(0,0,0,.4)` that dismisses on tap, an explicit close in the header, a capped `max-height`, a scrolling middle and a pinned CTA. Never let a sheet reach the status bar.

**Row taps with a second action.** Task and item rows toggle on tap and expose a pencil that opens a manage sheet; the pencil must stop propagation. Same for `Sem stock` inside a shopping row.

**Animation** (from the design system, conservative): modal entry 200 ms fade + 8px translate-up, ease-out; accordion 320 ms height ease; button press 120 ms `opacity .8` + `scale(.98)`; hover 120 ms background lighten. No skeletons, no springs, no parallax. Loading is a circular spinner in the accent colour.

**States to build that the prototype only implies:** loading and empty states per list, network-failure retry, form validation on real free-text inputs (the prototype uses option pills where production needs text fields, numeric amounts and date/time pickers), and permission-denied states for Calendar access.

## State Management

Persisted per household: task definitions, task completions **and pending confirmations**, task rotation flags, grocery items and their states, envelope limits and movements, expenses with payer and split rule, settle-up state, children's vault balances and movements, events (with owner and visibility), equipment and maintenance, per-member colour scheme and appearance mode, notification preferences, the open month and its envelope limits, the house history log, and which Calendar suggestions have been handled.

Transient (never persisted): active tab, open sheet, confirmation modal, drafts, filter, PIN entry, shopping step, selected equipment, selected day, calendar month/year, search text, export receipts.

The prototype keeps the persisted set in one versioned `localStorage` entry (`nossa-casa/v1`, `{ v: 1, savedAt, …data }`), writes on change with a de-dupe, tolerates unavailable storage, and ignores a saved payload whose version does not match. Keep the shape; replace the storage.

## Backend & Sync

`design/Sincronizacao entre Membros.dc.html` is the full architecture reference. The essentials:

- **The house is the unit of data; the member is the unit of access.** Everything belongs to a household; each member sees what the household allows.
- **Enforce "Só eu" server-side.** If the filter lives on the client, a private event still reaches the other member's device. The server must return only what that member may see.
- **Balances are never written fields.** Vaults, envelope movements and task completions are append-only records; the balance is the sum. This is what stops two devices from cancelling each other out.
- **Offline first, queue of changes.** Write locally and enqueue; send *"o Tomás confirmou o leite a 5,34 €"*, not the whole list. Only the grocery list and shopping mode need live updates; everything else can sync on open and periodically.
- **Three roles:** administrator (creates the household, invites, sets limits), adult (everything but member management), child (own tasks and vault only — no budget). Children have no e-mail account: they are household profiles reached by PIN on their own device.
- **Files separately.** Invoices and equipment photos go to file storage with time-limited links; the record holds the reference. Invoices must be exportable as PDF.
- **Google Calendar is read only when the app opens.** No background sync, no persistent watch. Note that Calendar scopes require Google's verification process — start it early.
- **Compliance:** the app handles minors' data and household financial data. Privacy policy, processing record, explicit parental consent for child profiles, and a decision on hosting location are prerequisites, not follow-ups.

## Security — audited on the prototype, to be built in production

A security pass was run against the prototype (static read + runtime probing). Nothing below is a defect in the *design* — it is the list of controls the prototype deliberately does not have, and that the implementation must add. Ordered by priority.

**1. Real authentication.** The prototype's sign-in is staged: tapping an account name enters that account, no credential. Production needs Google OAuth with a session token, an expiry, and re-auth on sensitive actions (settling accounts, changing envelope limits, paying allowance).

**2. Child PIN — hash, never store.** The prototype keeps PINs in plaintext (`{"Léo":"1234"}`). Production stores a salted hash (Argon2id or bcrypt), in the platform's secure store (iOS Keychain / Android Keystore), never in web storage. The PIN comparison must be constant-time.

**3. Attempt limiting on the PIN.** A 4-digit PIN with no delay falls to brute force in minutes. Required: progressive backoff, lockout after ~5 failures, and a parent-side unlock. (The prototype now verifies the PIN — it added no rate limiting.)

**4. Nothing sensitive in plain client storage.** The prototype writes one unencrypted key holding e-mails, vault balances, the budget, and every expense. Production keeps the authoritative copy server-side; the local cache must be encrypted at rest and cleared on sign-out.

**5. Data integrity.** Local state is currently editable by hand — balances, debts and limits can be rewritten in the browser console. The server is the authority; the client validates schema and version on read and never trusts a restored payload.

**6. Visibility enforced server-side.** Repeated from *Backend & Sync* because it is the one that leaks: the "Só eu" filter runs on the client today. The server must return only what the member may see.

**7. Session lifecycle.** No token, no expiry, no auto-lock. Production needs session expiry, sign-out that clears the local cache, and a short auto-lock for the child profile.

**What the audit found clean, and should stay that way:** no `innerHTML`, `eval` or `new Function` anywhere — user text is escaped by the framework and an injected `<img onerror>` rendered as literal text; storage restore walks a fixed key list, so a `__proto__` key cannot pollute; reads and writes are wrapped so private mode and quota exhaustion degrade silently; a payload with a mismatched version is ignored; and the three third-party scripts load pinned with `integrity` + `crossorigin`. Add a Content-Security-Policy in production — the prototype has none.

**Compliance is a prerequisite, not a follow-up:** minors' data plus household financial data means a privacy policy at a stable URL, a processing record, explicit parental consent for child profiles, and a decision on hosting location, all before first release.

## Security — findings from the prototype

Two failures were found by probing the running prototype, both fixed at the interaction level and both needing server enforcement in production.

**Member card.** In *Gestão da Casa › Membros e PIN*, a member row states identity and role only — the role pill is a **state indicator, not a control**. Tapping the row opens that member's card, where PIN and role are separate rows. Do not put actions in the row: an earlier version had a text action next to a bordered role pill, and the pill read as the button. **1.41.1**: tapping another role in the card does not apply it — it opens a `Confirm` (`houseGear`) with the prototype's `roleAsk` texts (`src/papeis.js`): title «Passar {nome} a {administradora|administrador|adulto}?», a body per transition, *Cancelar* / *Confirmar* («A guardar…» while it waits; a server refusal is appended to the body). The card is also where future per-member settings go (colour, spending limit, notification preferences).

**Child PIN.** The prototype originally shipped a factory PIN (`1234`, identical for both children) in plain text in local storage, with unlimited retries. Now: no factory PIN — an adult sets it in *Gestão da Casa › Membros e PIN*; the app rejects four identical digits, ascending/descending runs, and a PIN already used by a sibling; the value is never rendered in clear (the row reads *PIN definido* / *sem PIN*); five wrong attempts lock the profile for 60 seconds. **In production the PIN must be verified server-side and stored as a salted hash — never persisted on the device, hashed or not.**

**Role escalation via local storage.** Editing the `nossa-casa/v1` entry in the browser to set `roles: {"Léo": "admin"}` was accepted, granting a child access to income, envelopes and allowance. This is inherent to a client-only prototype. **In production, roles must be returned by the server on every session and never read from device storage; every mutating call must re-check the caller's role server-side.**

**Full production specification: `design/Seguranca em Producao.dc.html`.** Threat model, session and identity, the complete PIN fix, an operation-by-operation authorisation table, record-level visibility rules, money integrity (append-only movements + idempotency keys), file handling, minors'-data compliance, a never-do checklist, and the probes above written up as a regression suite to run against the API. Read it before writing the first endpoint.

**What passed.** Text injection: user-typed values (`<img src=x onerror=…>`, `<b onmouseover=…>`, `&{alert(1)};`) are rendered as text — no `innerHTML` anywhere in the data path, no nodes created, no handlers fired. Numeric validation: garbage falls back to the previous value, negatives clamp to the minimum, oversized values clamp to the maximum. Stored payload (~4 kB) contains no tokens, passwords or bearer credentials. Private records (a member's own health record) are not reachable from another member's session, and admin-only screens are hidden for non-admins — both still client-side filters, so both need the server-side rule from `Sincronizacao entre Membros`.

## Design Tokens

All values come from the +Cliente design system (`design/_ds/…/colors_and_type.css`, `kit.css`). Use those files as the source of truth.

**Action:** Midnight Blue `#011B58` (the only "do the thing" colour), hover `#0A2A7A`. **Chrome:** Storm Blue `#001529` (navbar, Início panel, dark surfaces, selected day). The design system's Strong Orange `#F16505` is **deliberately unused** in this product — the client asked for it out, and the system's rule ("one colour means act") is preserved by giving that role to Midnight Blue.

**Derived action tokens** (recomputed from the active scheme, both modes): `--c-act-bg` = accent at 10 % (light) / 20 % (dark); `--c-act-brd` = accent at 38 % / 45 %; `--c-act-fg` = the accent, or a 55 %-lightened accent in dark mode.

**Neutrals:** `#FAFAFA` Light Cream, `#F0F2F5` page background, `#D9D9D9` Medium Grey, `#FCFCFD` card surface, `#FFFFFF`, `rgba(0,0,0,.40)`.

**Text:** primary `#262626`, secondary `#434343`, muted `#6A7282`, **subtle slate `#67769B` — section and card titles are slate, not black. This is the system's most distinctive type rule.**

**State:** Informative `#1890FF` (bg `#E8F4FF`), Success `#52C41A` (border `#BAE7A3`, bg `rgba(220,243,209,.2)`, deep text `#389E0D`), Error `#FF4D4F` / deep `#CE0002`, Violet `#722ED1`, Cyan `#08979C`, neutral edge `#A9B4C6`. **Warning Yellow `#FAAD14` is not used** — see change 7.

**Member colours** (all from the state palette): Rita `#722ED1`, Tomás `#08979C`, Léo `#1890FF`, Mia `#011B58`.

**Typography:** **Roboto** for display, body and buttons; **Inter** for dense data and the smallest labels. Scale 38/32/28/24/20/18/16/14/12. Page headers 38–32 Roboto Medium. Card titles 24–32 Roboto Bold in `#67769B`. Body 18 Roboto Regular at 1.5 (16 in the mobile adaptation). Field values 24 (20 on mobile). Tiny chrome 12 Inter. Letter-spacing: h1 0.25px, label 0.1px, button 0.4px. Never ALL-CAPS.

**Spacing — the scale is closed.** Five vertical values only: **2 / 4 / 8 / 16 / 24** (plus 48 for empty-state blocks). 2 and 4 are within a single item (label over value); 8 between rows of a group and between a section heading and its content; 16 between groups; 24 between sections. Card and row padding is **14px vertical / 16px horizontal**, one value, no exceptions. Screen gutters 16. Do not introduce 10, 11, 12, 13, 18 or 20 — the prototype had seven vertical gaps and five paddings before this was closed, and the visible symptom was 70px of dead space between two sibling cards.

**Grouping beats spacing.** Related entries go in ONE bordered container separated by 1px dividers, not in separate cards separated by gaps. This is the dominant pattern (storage block, house block, member list, equipment list): it removes the stacked-gap problem entirely and is how a 70px gap became a 1px line.

**Legacy note — 4-pt grid:**  — 4/8/12/16/24/32/48/64/96. Mobile screen gutters 16; section gaps 20–24; row padding 13–16.

**Radii:** buttons **8px**; cards and list rows **6px**; chips **4px**; inputs 8px; sheets `8px 8px 0 0`; modals 6px. `border-radius: 100px` only for avatars, colour dots, toggle tracks/knobs and progress-bar fills.

**Elevation** — same recipe, used sparingly: `0 2px 6px 0 rgba(76,123,166,X), 0 -2px 6px 0 rgba(76,123,166,X)` with X = 0.15 for sheets and the bottom menu, 0.20 for the navbar and the Início panel. **Resting cards carry no shadow** — they use `1px solid var(--c-grey-3)`. No inner shadows.

**Borders:** cards and rows `1px solid var(--c-grey-3)`; outline buttons `1px solid #011B58`; destructive outline `2px solid var(--c-error-deep)`; tonal buttons `1px solid var(--c-act-brd)`; creation rows `1px dashed #A9B4C6`; complete rows `2px solid #BAE7A3`; dividers `1px solid #F0F2F5`; **focus ring `2px solid #1890FF` with 2px offset**.

**Interaction states:** hover tonal → `var(--c-info-bg)`; hover outline and dashed → `rgba(1,27,88,.03–.04)`; press → `scale(.98)` + opacity `.8`; disabled → opacity 0.4, no shadow; focus → the blue ring.

**Transparency:** the login glass panel (`rgba(0,0,0,.6)` + `backdrop-filter: blur(60px)`), the tonal action fills, and state tints on rows. No gradients, no patterns, no textures.

**Touch targets:** never below 44px; in-store shopping rows 64px.

**Formatting:** currency `1 250,00 €` — thousands separated by a narrow no-break space (U+202F), decimal comma, and a **no-break space before the € sign** (U+00A0) so the symbol never orphans onto its own line. Dates `dd/mm/yyyy`.

## Iconography

Outlined, 1.5–2px stroke, 24px native, square caps — the Ant Design outline family. `design/cliente-icon.jsx` is the exact set used, copied from the design system's kit; the names referenced throughout this document (`home`, `wallet`, `checkSquare`, `calendar`, `fileDone`, `camera`, `bank`, `idcard`, `lock`, `logout`, `user`, `eye`, `printer`, `clock`, `refresh`, `trash`, `edit`, `plus`, `close`, `check`, `checkCircle`, `infoCircle`, `closeCircle`, `warning`, `exclamation`, `smile`, `caretUp/Down/Left/Right`, `arrowLeft/Right`, `search`, `fileText`, `fileAdd`, `eyeOff`) map to it.

Sizes: 24px in body context, 22px in navbars and menus, 26–32px on status rows, 48px on hero confirmations. Icon colour follows text colour; inside a status pill it takes the deep state colour. Never re-fill stroke icons solid. **No emoji anywhere** — this is a financial app.

Use a real icon library on the target platform rather than porting these SVGs; match the family (Ant Design outline or an equivalent 24px outline set).

## Assets

- `design/assets/login-bg.jpg` — the login backdrop, from the design system's asset set. Photographic, warm, natural light. Production needs a licensed equivalent if this one is not cleared for release.
- Invoice and equipment photographs are **user-supplied at runtime**; the prototype uses drop targets as placeholders.
- The Google "G" mark is drawn inline in official brand colours; use Google's supplied asset and follow their branding guidelines in production.
- App icon, listing copy and store screenshots are produced and live in `store/` — see *Store Assets*.

## Store Assets

In `store/` — production-ready exports of the app icon and the six store screenshots.

**Icon**
| File | Use |
|---|---|
| `icone-appstore-1024.png` | App Store, 1024 × 1024, opaque (no alpha, no rounded corners — the store applies its own mask) |
| `android-background-432.png` | Android adaptive icon, background layer (full-bleed Storm Blue) |
| `android-foreground-432.png` | Android adaptive icon, foreground layer (glyph at 42 % of the canvas, transparent) |
| `preview-180/120/76/48/34.png` | Size checks — 34 px is the real legibility test |

Construction: Storm Blue `#001529` field, a white roof stroke (two lines, 1.9 units at 24-unit scale, round caps) and **four equal dots for the four members** below it, in lightened variants of their app colours — violet `#8B4EE0` (Rita), cyan `#13ADB3` (Tomás), blue `#4A8FE0` (Léo), near-white `#E8EDF5` (Mia). Mia's real colour (midnight `#011B58`) is invisible on the field, hence the lightened set. No gradient, no texture, no text. The glyph occupies ~62 % of the canvas so iOS can apply its mask without clipping.

**Why there is no accent colour from the palette:** the icon is one image on the home screen, but the colour scheme is *per member* and there are six of them. An icon tinted with one scheme's accent goes stale the moment that scheme changes — which is exactly what happened to the previous orange-accented icon. The only colours constant across all six schemes are the Storm Blue chrome and white; the member dots are the one deliberate exception, and they come from the state palette, not from any scheme.

**Verified at the smallest size:** `preview-34.png` is included precisely because that is where icons fail. Four *equal* dots survive it; an earlier draft with two large and two small dots merged at that size and was rejected.

**Screenshots** — captured from the current build (v2), 804 × 1748 (2×), phone screen only. For App Store submission recapture at 3× (1206 × 2622) or scale up in the stores' own device templates; the aspect ratio already matches a 402 × 874 logical screen.
| File | Screen | Suggested caption |
|---|---|---|
| `screenshot-1-inicio.png` | Início | O dia da família num ecrã: o que vem a seguir e quem faz o quê. |
| `screenshot-2-dinheiro.png` | Dinheiro | Envelopes com limites — e as contas entre vocês acertadas. |
| `screenshot-3-tarefas.png` | Tarefas | Rotinas com pontos que viram semanada. |
| `screenshot-4-agenda.png` | Agenda | O mês inteiro, e o dia que escolher com tudo o que tem. |
| `screenshot-5-modo-compras.png` | Modo Compras | Corredor a corredor, com o total do carrinho sempre à vista. |
| `screenshot-6-modo-crianca.png` | Modo criança | As tarefas e o cofre do seu filho, no dispositivo dele. |

These are the phone screen without bezel — ready to frame.

Listing copy (name, subtitle, short and long description, keywords, category, rating notes) lives in the design file `Materiais de Loja.dc.html` in the project root.

## Screenshots

In `screenshots/` — captures of the **current** prototype (v3), 804 × 1748 (2×), phone screen only, in flow order.

| File | Screen |
|---|---|
| `01-entrar.png` | Entrar (Google sign-in + child entry) |
| `02-popup-google-calendar.png` | Calendar import popup on opening |
| `03-inicio.png` | Início — dark panel, Precisa de Si |
| `04-dinheiro.png` | Dinheiro |
| `05-tarefas.png` | Tarefas |
| `06-agenda-mes.png` | Agenda, month expanded |
| `07-agendar-evento.png` | Sheet: Agendar Evento (text field + Dia e hora row) |
| `08-dia-e-hora.png` | Popup: Dia e hora, roller revealed |
| `09-compras-lista.png` | Compras — Lista |
| `10-modo-compras.png` | Modo Compras (full screen) |
| `11-perfil.png` | Perfil — Aspeto, Esquema de Cor, Avisos, Dados |
| `12-crianca-tarefas.png` | Child app — Tarefas |
| `13-crianca-cofre.png` | Child app — O Meu Cofre |

**One capture artifact to ignore:** in `08-dia-e-hora.png` the roller's two columns both read from 00. The static capture cannot preserve a scrolled position, so both wheels render at scrollTop 0; live, they sit on the selected value (verified in the DOM). The chip and the confirm button in the same shot show the true value.

Older capture sets (v1, and the v2 seven-shot set) were deleted rather than kept — a stale screenshot is worse than none.


## Files

In `design/`:
- **`Nossa Casa App.dc.html`** — the complete interactive prototype. Every screen, sheet, popup and flow described above. Start here.
- `Sincronizacao entre Membros.dc.html` — data model per collection (who writes, conflict rule), sync strategy, roles, phased plan.
- **`Seguranca em Producao.dc.html`** — production security specification: threat model, sessions, PIN, authorisation table, record-level visibility, money integrity, files, compliance, regression suite.
- `Referencias e Sugestoes.dc.html` — competitive review (ten apps, August 2026) and the prioritised feature rationale behind what was built.
- `Nossa Casa - Opcoes +Cliente.dc.html` — the three navigation directions explored; direction **1a** (rows + bottom menu) was chosen and is what the app implements.
- `Nossa Casa 5 Direcoes.dc.html` — the design-review document behind v2/v3, newest exploration first: **10** small-roller treatments (fade roller chosen), **9** time-field treatments, **8** action colours (Midnight chosen), **7** state-colour schemes (grey-except-risk chosen), **6** creation-action placements (last row of the list chosen), **5** button treatments in the sober skin (compact pair chosen), **4** skins (colour/type/icons), **3** structural directions. Read this to understand *why* v2 looks like it does; every rejected option carries its trade-off in writing.
- `Materiais de Loja.dc.html` — app icon construction and the PT-PT store listing copy.
- `cliente-icon.jsx`, `image-slot.js`, `ios-frame.jsx`, `support.js` — support files the prototypes load. The device frame and the drop-target component are review scaffolding, not product code.
- `_ds/cliente-design-system-…/` — the design system's tokens (`colors_and_type.css`) and kit (`kit.css`). **Treat these as the source of truth for every value.**

To run the prototype: open `design/Nossa Casa App.dc.html` in a browser. No build step, no server.

---

## Acrescentos de 30/11 a 02/12/2026 (versão 1.14.0)

Em português, como a app. Cada peça segue o protótipo indicado em `design/`, e as medidas são as
dos componentes que já existiam — nenhum valor novo no `theme.js`.

### Tarefas
- **«Quem Vê»** (Nova Tarefa e folha de uma tarefa): `SectionTitle` antes de «Quem Faz»; duas
  `Choice` («A casa toda», «Só eu») e uma linha de 11,5 px em `text3`. Com «Só eu», o «Quem Faz»
  e os pontos ficam a 0,45 de opacidade e sem toque. Na folha de uma tarefa só aparece a quem a
  criou. Protótipo: `design/so-eu-ve.dc.html`.
- **«Concluir até»**: o «Com prazo» continua ao lado dos pontos; com prazo, aparece por baixo, à
  largura toda, o `CampoData` com hora (o do «Marcar consulta»). Com `avisoSePassou`.
- **A linha concluída**: faixa e tinta `ok`, legenda em `okTexto` («concluída às 18:00 · vai para o
  arquivo amanhã às 18:00»), e um `Tap` de 44 com o ícone `arquivo` à esquerda do lápis.
  À espera de confirmação: legenda em `warnTexto`, «a hora passou · a aguardar confirmação».
- **O Arquivo**: no fim da lista, uma linha de 48 com o ícone `arquivo` em `titulo`, «Arquivo (n)» em
  `actFg` e `caretDown`/`caretUp`. Aberto, as linhas planas com tinta `subtle` e um `Tap` de 44 com
  `tirarDoArquivo`. Protótipo: `design/tarefa-conclui-e-arquiva.dc.html`.
- **Pastilha «Só eu»** na linha: a mesma do evento privado (`text3` sobre `subtle`).

### Compras
- **Corredor «-»**: o primeiro dos corredores e o escolhido por omissão; no Modo Compras só é aba
  quando tem artigos.
- **«Só eu»** no Novo Artigo e no Gerir Artigo, a terceira `Choice` de «Quem Vê»; pastilha «Só eu»
  na linha.

### Agenda
- **Os próximos cinco**: num dia vazio, por baixo do vazio, um `SectionTitle` «Próximos 5 eventos» e
  as linhas da agenda com o DIA por cima da hora (coluna de 64 px em vez de 42).

### Saúde
- **«Dia e hora»** no cartão aberto da consulta: a data por extenso e um `BotaoCompacto` «Alterar»,
  que abre o `CampoData` com hora, «Cancelar» e «Guardar».
- **«Partilhar a Minha Ficha»** (na própria ficha de um adulto, por baixo das consultas): uma linha
  de 56 por cada outro adulto — avatar de 36, nome, «Pode ler a sua ficha / Não vê a sua ficha» e um
  `Toggle`. Protótipo: `design/partilhar-a-ficha.dc.html`, opção A.
- **«Partilhadas Comigo»**: um grupo próprio na lista de fichas, com a pastilha «Só leitura»; a ficha
  e o cartão da consulta abrem com o `Tile` info «Ficha partilhada por X. Pode lê-la; não a altera.»
  e sem nenhum controlo de escrita.

### Perfil
- **«Avisos das tarefas»** no cartão dos Avisos, por baixo de uma divisória: seis `Choice` de escolha
  múltipla — 1 h, 2 h, 3 h, 6 h, 12 h, 1 dia — e a frase do que acontece.

### A App
- **Data que já passou**: a legenda do `CampoData` passa a `warnTexto` e acrescenta «— esta data já
  passou. Confirme se é mesmo esta.» (nas tarefas, a frase do que acontece à tarefa).
- **Data fora do intervalo** (1.33.2): o `minimo` e o `maximo` do `CampoData` valem também para o
  que se escreve, e não só no calendário. Fora deles a data não chega ao formulário, a borda passa a
  `state.err` e a legenda, em `errTexto`, diz «Essa data ainda não chegou.» (máximo hoje), «Essa data
  já passou.» (mínimo hoje) ou «Não pode ser depois/antes de dd/mm/aaaa.».
- **Altura do campo de data** (1.33.3): 44, como o resto dos campos. O contorno é uma camada absoluta
  por cima (`pointerEvents="none"`) e não a borda da caixa, que somava 2 px — ao lado do Preço o
  «Comprado a» ficava 2 px mais abaixo. O botão do calendário mantém 44 de alvo.

---

## Acrescentos de 03/12 a 06/12/2026 (versões 1.15.0 a 1.17.0)

### O visual novo (1.15.0) — `design/nova-casa.dc.html`
Liga-se no Perfil, linha «Visual novo» (ícone `visual`, um mosaico de quatro caixas; `Toggle` à
direita, a linha não é tocável). O subtítulo, ligado, diz «Ligado em todos os seus aparelhos»: a
escolha vive em `preferencias.visual` (1.52.0) e acompanha a pessoa. Com ele ligado, o tema leva
`t.novo` e:
- **Cabeçalho**: fundo `page`; subtítulo de 13 px em `actFg`; título de 28 px a 700 em `text1`
  (22 nas vistas de ecrã inteiro, com a seta de voltar); lupa no Início; avatar de 44 na cor do
  membro. Continua a ser o primeiro filho da raiz.
- **Rodapé**: fundo `page`; uma pílula `surface` com contorno `border`, raio 24 e `elev(3)`, com os
  cinco separadores (52 de altura; o aceso em `actBg`/`actFg`); ao lado, quando o ecrã tem ação,
  um «+» de 60×60, raio 24, em `actBg`/`actBrd`/`actFg`. Último filho da raiz.
- **Componentes** (`src/ui.jsx`, `src/Sheet.jsx`): `Card` em `surface`, raio 24, contorno `border`;
  `SectionTitle` sem régua, 13 px a 700 em `text3`; `Linha` como peça própria — `surface`, raio 16,
  contorno, 8 de intervalo, sem divisória; `Opcao`, `Choice`, `Segmented` e `Primary` com raio 16
  (nunca pílula: um retângulo tocável não a leva); `AddButton` cheio em `actBg`/`actBrd`, raio 16,
  52 de altura, «+» em `titulo` e rótulo em `text2`; folhas com os cantos de cima a 24.
- **Campos** (1.48.0, opção A de `design/cantos-dos-campos-no-visual-novo.dc.html`): todo o campo
  — de texto, `CampoData`, `CampoDeEscolha`, a caixa das notas — tem o canto de `raioDoCampo(t)`
  (`src/ui.jsx`): 16 neste visual, 6 no de sempre, o mesmo dos botões. Os dois campos só com uma
  linha por baixo (a pesquisa da criança e o nome de uma fotografia) não têm canto. Guarda:
  `o-campo-tem-o-canto-do-botao`, que lê cada `<TextInput>` de `src/`.
- **Tudo o que se toca** (1.49.0, opção A de `design/botoes-a-6-no-visual-novo.dc.html`): o canto
  de cada `<Pressable>` e `<Tap>` vem de `raioDoToque(t)` (16 neste visual, 6 no de sempre; o
  `raioDoCampo` é o mesmo valor) — o `BotaoCompacto`, a `PastilhaTocavel`, o `Pager`, o «−/+» dos
  números, os botões do `Confirm`, as setas e os dias do «Ver mês». Ficam a 6 a entrada e a app da
  criança, onde este visual não chega. Guarda: `o-que-se-toca-tem-um-canto-so`.
- **Os cantos são dois** (1.51.0): toda a peça — o que se toca, um campo, uma caixa dentro de um
  cartão, uma miniatura — tem `raioDaPeca(t)` (16 / 6); todo o cartão ou diálogo, `raioDoCartao(t)`
  (24 / 8). O `Confirm` e o `ConfirmShare` têm 24 também no computador, como a folha por baixo; a
  Agenda do computador usa `R_INNER` (16). Ficam de fora o redondo por forma, as marcas pequenas
  (`R.sm`), um quadrado de 24 × 24 na revisão da semana, a entrada e a app da criança. Guarda:
  `os-cantos-sao-dois`, que recusa um `R.row` ou um `R.card` escrito como canto.
- **A mesma linha tem a mesma altura** (1.52.1): no cabeçalho do computador, tudo o que está ao lado
  do título desenha-se com 36 — os botões, o `Segmented` e a pesquisa do Início, que tinha 44. O alvo
  continua nos 44: nos botões pela `Folga`, no campo de pesquisa pelo próprio campo, que sai 5 px
  por cima e por baixo do contorno. Guarda: `a-mesma-linha-tem-a-mesma-altura`, que recusa no
  `<Cabecalho>` uma peça cuja altura não conhece.
- **Início**: o «Agora» num cartão `chrome` de raio 24 (rótulo «AGORA»/«A SEGUIR», título de 22,
  barra de progresso quando decorre); por baixo, dois mosaicos de 112 de altura mínima — «Pode
  gastar hoje» em `actBg`/`actFg` e «Tarefas hoje» em `surface`.
- **Agenda**: cada evento é uma bolha de 44 (o avatar do dono) presa a um fio de 2 px em `border`
  até à seguinte; título de 16 a 600.
- **Dinheiro**: os envelopes em mosaico de dois, raio 24 — o nome, o que RESTA a 22 (em `errTexto`
  no limite), «restam de X €», a barra, e «Reforçar» quando está no limite.
- Valores novos, só deste visual: `RAIO` 24 e `RAIO_LINHA` 16, em `src/visual-novo.js`.

### Equipamentos — fotografias (1.16.0)
- **Fatura de compra** e **Equipamento e n.º de série**: cada linha é um contentor (não tocável)
  com a miniatura de 48×48 — tocável: com imagem abre-a em grande, sem imagem escolhe — e, à
  direita, «Adicionar»/«Substituir» num alvo de 44 em `actFg`. A legenda diz «Toque para ver»,
  «Só neste aparelho · por subir» (`warnTexto`) ou «Por adicionar».
- **Mais fotografias** (seis desde a 1.16.1): `Label` com «n de 6» à direita; miniaturas de 72×72, raio 6, borda de 2 em
  `warn` enquanto estão por subir; `AddButton` «acrescentar fotografias» até às seis, e depois a
  frase «Chegou às 6. Para pôr outra, tire uma primeiro.».
- **A fotografia em grande** (`src/VerFotografia.jsx`): uma folha com a imagem inteira
  (`contain`) numa caixa de 440 de altura; a ação é «Substituir» (fatura e chapa) ou «Tirar esta
  fotografia» (as outras), com `Confirm`.

### Gestão da Casa — categorias de equipamento (1.17.0)
- A aba «Lojas» passa a **«Listas»** (são quatro abas, e uma quinta não cabe). Por baixo das lojas,
  um `SectionTitle` «Categorias de Equipamento» e uma `Linha` por categoria — `Row` sem ícone, com
  «n equipamentos» / «Sem equipamentos» por baixo e `caretRight` — e o `AddButton` «adicionar
  categoria».
- **Adicionar Categoria**: folha com o campo «Nome da categoria» (até 40), «Esta categoria já existe.»
  em `warnTexto` quando se repete; `Primary comum` «Adicionar».
- **Editar Categoria**: o mesmo campo, com a frase do que acontece («Renomear leva os n equipamentos
  desta categoria para o nome novo.»); `Primary comum` «Renomear»; por baixo, «Apagar categoria»
  em `errTexto` (alvo de 44) só quando está vazia e não é a única — senão uma frase em `text3` a
  dizer porquê. Apagar confirma-se com `Confirm`.

### A App — caixas de texto que partilham a linha (1.17.1)
- Toda a `TextInput` com `flex: 1` leva `minWidth: 0`: no navegador uma caixa de texto não encolhe
  abaixo de uns vinte caracteres, e a meia largura empurrava para fora o que estava ao lado (o
  botão do calendário do `CampoData`, que tem também `flexShrink: 0`). Guarda:
  `__tests__/uma-caixa-de-texto-encolhe.test.js`.

### Equipamentos — as fotografias em duas linhas (1.17.2)
Opção D de `design/fotografias-do-equipamento.dc.html`; substitui a secção «Mais fotografias».
- **Fatura de compra**: a linha de sempre (miniatura de 48 que mostra, «Adicionar»/«Substituir» à
  direita).
- **Equipamento**: a miniatura passa a uma PILHA — até duas fotografias de 40, sobrepostas 14, com
  contorno de 2 em `surface`, e uma terceira casa «+n» em `subtle` quando há mais. Por baixo do
  título, «n fotografias · com/sem o n.º de série» (e «· por subir» em `warnTexto`). À direita,
  «Ver todas» (ou «Adicionar»). A pilha e o botão abrem a galeria.
- **Fotografias do Equipamento** (folha): uma frase em `text3` e casas de 100×100, raio 6 — a chapa
  primeiro, com a etiqueta «N.º de série» em `surface`, ou uma casa tracejada em `titulo` com o
  ícone `camera` para a pôr; as outras a seguir; e uma casa tracejada «+ Fotografia» enquanto
  couberem. Tocar numa abre a `VerFotografia` por cima.

### Equipamentos — o lixo de cada fotografia (1.17.3)
- **Fatura**: sem lixo na linha desde a 1.17.5 — tira-se com o da fotografia aberta em grande.
- **Galeria**: por baixo de cada casa de 100, um alvo de 100×44 com o `trash` ao centro. Nunca por
  cima da fotografia, que é tocável e abre-a em grande (erro #6 do CLAUDE.md).
- Tirar abre um `Confirm` destrutivo — «Tirar a fatura de compra?», «Tirar a chapa do n.º de
  série?», «Tirar esta fotografia?» — que diz que sai em todos os aparelhos.

### Equipamentos — o lixo na fotografia em grande (1.17.4)
- Na `VerFotografia`, um alvo de 44×44 no canto superior direito da imagem (8 de margem), fundo
  `surface` a 70 % e contorno `border` a 60 % (translúcidos desde a 1.17.6), raio 6, com o `trash` de 20 em `state.err`. Por cima da imagem pode:
  ela não é tocável. Em todas as fotografias; a ação da folha fica só com «Substituir» (fatura e
  chapa) — o «Tirar esta fotografia» por baixo saiu.

### Equipamentos — a galeria, variante 5 «Barra de ações» (1.18.0)
- Duas casas por linha, quadradas (48 %, raio 8). Com fotografia: a imagem ocupa a casa (tocável:
  abre-a em grande) e, IRMÃ dela e por cima, uma barra de 44 em `chrome` a 62 % com o nome (13 px a
  700, branco), o `edit` e a `camera` (20, brancos, alvos de 44). Nada tocável dentro de outro.
- A escrever o nome: um campo branco com sublinhado em `onChrome`, o `trash` (apaga o NOME) e o
  `check` num alvo de 44 em `actBg` a 90 % com `actFg`.
- Casa vazia: tracejado em `titulo`, um círculo de 56 em `actBg` com a `camera` em `titulo`, e o
  nome por baixo; na da chapa, um `edit` de 44 no canto, em `surface` a 70 %.

### A versão desktop (1.19.0)
A especificação é `NossaCasa-web-spec.md`, e a referência visual `NossaCasa-web-referencia-design.zip`.
O que se afasta dela, e porquê:
- **Cores**: os tokens do tema de quem entrou (`accent`, `actBg`, `actFg`, `text1–3`, `border`,
  `page`, `surface`), e não o roxo fixo — cada membro tem o seu esquema, e o escuro tem de ler-se.
  No esquema Violeta é o desenho à letra.
- **Botões e menu**: canto de 16, e não pílula — nesta casa um retângulo tocável não leva pílula
  (`o-canto-de-tudo-o-que-se-toca`). As pílulas ficam nas etiquetas (contagens, frequência).
  Reconfirmado a 23/12/2026 (opção A de `design/botoes-em-pilula-no-computador.dc.html`).
- **Grelhas e barras**: sem larguras em «%» (`o-dinheiro-diz-se-em-euros`): as grelhas são linhas
  de N casas com `flex: 1`, e as barras dois troços em proporção.
- **Branco sobre o acento**: a transparência calcula-se (`onChrome`), não é fixa.
- O acento cheio (botão principal, cartão de destaque, dia escolhido) está justificado em
  `o-acento-e-reservado`.
- **O desenho calmo** (1.20.0) substitui os cartões, o cartão de destaque, as grelhas e a coluna
  «#» das linhas abaixo: títulos de secção de 13/600 em `actFg` (ou `errTexto`/`warnTexto`/`text3`
  nos grupos de urgência) com a contagem a `text3` e uma régua `border`; linhas de 48 com régua
  `divider`; uma linha de resumo de 14 px («rótulo **valor**»); a coluna lateral de 320, a 48 da
  principal; barras de 8 com o traço do ritmo de 2 px em `text1`. O menu lateral: contagens de 12/500 à direita.
- **Compras no computador** (1.55.0): a largura toda, como os outros ecrãs (a lista com 760 do
  desenho A de `design/compras-no-computador-cinco-desenhos.dc.html` foi recusada); os dois botões
  do cabeçalho acabam na borda direita da coluna lateral. Os
  dois são só ícone, 36 × 36 desenhados e 44 de alvo (`Folga`): `plus` (fantasma) e `fileDone` (o
  acento cheio). O `plus` abre a entrada rápida, a `Pesquisa` do cabeçalho com 480 × 36 e borda
  `actBrd` (forma 4 de `design/compras-a-campo-de-acrescentar.dc.html`); a tecla N abre-a fora de um
  campo, o Esc e o foco perdido com ela vazia fecham-na. Parada a escrita 400 ms, o `plus` do campo passa a
  um círculo de 26 no acento cheio, com o `plus` a branco e 44 de alvo, que acrescenta como o Enter. A estimativa vai para «Ida às Compras»;
  sem preços diz «sem preços», e o envelope sem valor «por definir».
- **Ler Fatura no modo «produtos»** (1.60.0, só nas Compras): primeiro passo, o mesmo visor
  tracejado do computador também no telemóvel (altura `ALTURA`, borda 2 tracejada `actBrd`, ícone
  `codigoQr` 32 em `titulo`), com «Fotografe o talão inteiro, direito e com boa luz — ou escolha
  o PDF que a loja enviou.» a 15 `text2` e, por baixo, a 12, «As letras leem-se neste aparelho — o
  talão não sai daqui.» em `text3`. A ler: «A ler o talão…» em `actFg` e, por baixo, a `Bar` de 220 × 4 (enchida em `titulo`). Abaixo dos 20 %
  aparece também, a 11,5 `text3`, «Da primeira vez descarrega o leitor de letras (cerca de 5 MB)…».
  Rodapé: «Cancelar» e `Primary comum` «Fotografia ou PDF», desligado durante a leitura. Segundo
  passo, «Produtos da Fatura»: o cartão da loja (15 `display`; NIF · data · número a 12 `text3`;
  com total, a régua, «Total» e `SomaDasLinhas`, que manda conferir os preços em vez de dizer que
  se regista o total), o aviso de «mais barato noutra loja», «Nome da loja» (campo de 44, borda
  `state.warn` quando vazio) e `ProdutosDaFatura`. Rodapé: «Ler outra» e `Primary comum largo`
  «Guardar N preços», desligado sem loja, sem preços ou com um produto novo sem nome.
  1.61.2: cada linha de *Novos* tem «Tirar» à direita do preço (texto 14 `actFg`, alvo 56 × 44);
  a linha tirada vai para *Tirados · N* no fim (o mesmo alternador de 44 dos *Ignorados*, linhas
  com «Repor», que a devolve ao monte de onde veio), e sai da soma, dos avisos e do «Guardar N».
  Também na folha de Dinheiro, que usa a mesma `ProdutosDaFatura`.
- **Compras, a fatura e o «mais barato»** (1.58.0): no telemóvel, «ler fatura» (`AddButton`
  com `codigoQr`) partilha a linha de «acrescentar artigo», metade cada um, `gap` 8 — só na web e
  só os adultos; «iniciar compras na loja» fica por baixo, à largura toda. No computador, um
  terceiro botão só ícone no cabeçalho, `codigoQr` fantasma, 36 desenhados e 44 de alvo, entre o
  `plus` e o `fileDone`. Em cada linha por apanhar, quando `maisBaratoNaLista` devolve alguma
  coisa: «Mais barato em <loja> · <valor>[/<unidade>]» em `state.okTexto` — no telemóvel a 11,5,
  numa linha SUA por baixo da frase, até duas linhas (na mesma linha da frase o corte levava o
  preço, medido a 412 com «Pingo Doce da Ajuda»); no computador a 13, NO LUGAR da `Nota` (os três
  na mesma linha apertavam o rótulo, medido a 1280).
- **Marca de água no desktop** (1.20.5): a `MarcaDeAgua` do telemóvel (opacidade
  `OPACIDADE_DA_MARCA`, 0,05), com 440 px, primeiro filho de uma `View` à volta do scroll do
  conteúdo — fica parada ao centro, por trás, e não apanha toque.
- **Agenda no desktop, a grelha da semana** (1.43.0, opção B de `design/agenda-grelha-semana.dc.html`;
  substitui a lista por dias e a coluna lateral): sete colunas `flex: 1`, sem `gap` — cada uma com
  4 de cada lado (8 entre duas). Cabeça de cada dia: o número a 22/500 (`text1`; hoje `actFg`), o
  dia a 13 em `text3` («Qua · hoje» a 600 em `actFg`) e uma régua de 2 em `border` (hoje `titulo`).
  Por baixo, os «dia todo» da casa em **faixas**: 36 de alto, `surface` com borda `divider`, canto
  `R.row`, ícone de 16 em `titulo`, o nome a 14 e quem a 13/`text3`; uma faixa de N dias é uma
  `View` de `flex: N`, e cada faixa vai para a primeira pista onde não se sobrepõe a outra (as mais
  longas primeiro). As férias aparecem em qualquer semana que toquem (`diasDaCasa({ cobrir })`).
  Em cada coluna, os eventos pela hora: blocos de 44 no mínimo, enchimento 8, `surface` com borda
  `divider` e um traço de 4 à esquerda na cor do membro; a hora a 13/`text3`, o título a 14 (até
  duas linhas) e o avatar de 18 com quem a 13. Por baixo de todos, «Agendar»: ocupa o resto da
  coluna (44 no mínimo, `flexGrow: 1`; a linha das colunas tem 240 no mínimo) e só se **desenha**
  sob o rato ou o foco — borda tracejada `actBrd`, ícone e texto em `actFg`; de resto é um alvo
  transparente. Desde a 1.54.0 nenhum dia diz «Livre». As faixas que duram vários dias (as férias)
  levam `actBg`, a tinta do mês. Por cima da grelha, uma linha com os calendários (bola de 10, nome a 14, «N eventos» a
  13) e, encostadas à direita, as ligações «Feriados e escola» e «Importar do Google».
- **Agenda no desktop, o mês** (1.47.0, opção A de `design/agenda-ver-mes-no-computador.dc.html`):
  no cabeçalho, à esquerda das setas, um `Segmented` de 176 «Semana · Mês» (36 desenhado, 44 de
  alvo pela `Folga`). Em «Mês», o «sobre» diz «Dezembro de 2026», as setas são «Mês anterior» /
  «Mês seguinte» e aparece «Este mês» fora do mês de hoje. A grelha (`grelhaDoMes`,
  `src/desktop/mesDaAgenda.js`) vai da segunda antes do dia 1 ao domingo depois do último: 4 a 6
  semanas. **Desde a 1.54.0** (opção C de `design/agenda-do-computador-cinco-alternativas.dc.html`)
  o mês é **de bolso, com a lista ao lado**: a grelha à esquerda (`flex: 6`) e a lista à direita
  (`flex: 5`), 24 entre as duas. Cabeça: os dias da semana a 13/`text3` com régua de 1 em `border`.
  Cada dia é uma célula de **largura igual** (`flex: 1, minWidth: 0`, 4 de cada lado) e **altura
  fixa de 56** com `overflow: hidden`: enchimento 8, `surface` (`actBg` nos dias de um período de
  vários dias — as férias), borda 1 `divider` (`actBrd` ao passar e no dia escolhido, a 2; hoje 2
  em `titulo`), canto `R.row`. Dentro: o número a 15/500 (`actFg` hoje e no escolhido) e uma linha
  de sinais — o ícone de 12 em `titulo` de cada «dia todo» de um só dia (bandeira, bolo, capelo; o
  feriado à frente) e um ponto de 6 por evento na cor do membro, três e depois «+N» a 11/600
  `actFg`. A célula inteira é UM alvo («10 de dezembro · Férias do Natal · 2 eventos — ver na
  lista»): escolhe o dia (o `diaDaAgenda`, comum ao telemóvel), põe a semana nesse dia e leva a
  lista até ele (`scrollIntoView`). Os dias dos meses ao lado mostram só o número em `text3`. Por
  baixo da grelha, «Em tinta: Férias do Natal» (amostra de 14 em `actBg`, `Nota`).
  A **lista** (`listaDoMes`, `src/desktop/mesDaAgenda.js`) tem só os dias com alguma coisa, mais
  hoje e o dia escolhido, mesmo vazios («Nada marcado»). Cada linha: enchimento 8, régua de 1 em
  `divider`; à esquerda, 72 com «Ter, 1» a 15/500 (e «hoje» a 12/600 `actFg`); à direita, os
  «dia todo» (ícone de 16 em `titulo`, nome a 14, quem a 13/`text3`) e os eventos — alvos de 44 que
  abrem o evento, com um traço de 3 na cor do membro, a hora a 13/`text3` e o título a 14 numa
  linha. Um período de vários dias é UMA linha, «16 – 31», cortada aos limites do mês, antes da
  linha do dia em que começa. O dia escolhido vai em `actBg` com canto `R.row` e leva duas
  ligações: «Agendar neste dia» e «Ver a semana». A escolha «Semana · Mês» guarda-se em
  `agendaEmMes` (local, neste aparelho). Medido a 1440: as 31 células com 79,8 × 56.
- **Atravessar os 1200 px** (1.50.0, opção A de `design/o-ecra-atravessa-os-1200.dc.html`): o filtro
  de pessoa (`quem`) e o dia escolhido da Agenda (`diaDaAgenda`) vivem na raiz da app, ao lado do
  separador, e não se guardam. O «Quem» do menu lateral é o filtro das bolas das Tarefas do
  telemóvel (`null` é «Todos»). O dia escolhido no telemóvel é o dia marcado no computador, que
  abre na semana e no mês dele; no telemóvel, um dia fora da semana de hoje abre o «Ver mês»
  nesse mês. As setas do computador limpam-no. Recomeçam a `null` quando muda quem entrou.
- **A app da criança no computador e no visual novo** (1.53.0, opção A e A de
  `design/a-crianca-no-visual-novo-e-no-computador.dc.html`): a raiz do `KidApp` tem a mesma forma
  nos dois tamanhos — [cabeçalho ou menu, conteúdo, rodapé ou nada, folhas] —, e a vista é sempre
  o primeiro filho da mesma linha, por isso as folhas das vistas atravessam os 1200 px. Menu de
  248 px (`MarcaDoMenu`, `ItemDoMenu`, de `src/desktop/PecasDoMenu.jsx`, partilhadas com os
  adultos); a página até 1120 com `Cabecalho` («Tarefas», «Compras», «O Meu Cofre», «Procurar»);
  nas Tarefas, o `CofreAoLado` de 320 px. `Compacto` ligado só no computador. O visual novo: linha
  «Visual novo» em «O meu perfil» (`Toggle`, a linha não é tocável); cabeçalho na cor da página
  com o cofre em `actFg` 13 e «Olá, Léo» a 28/700; rodapé em pílula `RAIO` sem «+». Guarda:
  `a-crianca-no-visual-novo-e-no-computador`.
- **Uma folha aberta atravessa os 1200 px** (1.52.0, opção B do mesmo desenho): o ecrã do
  separador (Tarefas, Agenda, Compras, Dinheiro) monta-se UMA vez, na raiz da app, como segundo
  filho do fragmento que os dois ramos devolvem — por isso nunca desmonta ao trocar. No telemóvel
  entrega o conteúdo a um lugar (`src/LugarDoEcra.jsx`: `useNoEcra`, `<Lugar>`) que se desenha
  dentro da área que rola, entre o cabeçalho e o rodapé (INVARIANTE #1); no computador desenha só
  as folhas, e a página pede-as com `pedirNoEcra` e `abrirNaFolha`. As folhas levam o caminho e os
  botões compactos da casca (`caminhoDaCasca`, `Compacto`). A ação do ecrã só se regista no
  telemóvel e fora das vistas de ecrã inteiro. Guarda: `a-folha-atravessa-os-1200`.
- **Logotipo no menu lateral** (1.20.2): o ícone da app num quadrado de 40 com canto de 9 (desde a 1.33.5 — 22 % do lado,
  a proporção do ícone de app; era `RAIO_LINHA`, 16, e lia-se quase um círculo) e fundo `#001529` (o do `app.json`, nunca a cor do esquema), a `Marca` de 32 por dentro; ao lado,
  «Nossa Casa» a 20/500 e «Família …» a 12/600 em `text3`.
- **Dinheiro no desktop** (1.20.2): no cabeçalho, à esquerda do «Mover entre envelopes», um
  `BotaoFantasma` do mês, só para administradores — «Fechar {mês}» (ícone `check`) com
  `mesAberto`, «Abrir {mês seguinte}» sem ele. A coluna lateral é UMA secção com o nome do mês,
  em linhas «rótulo · valor» (`Valor`): contas entre nós (abre o acerto se houver), extrato,
  metas (cada uma com o valor; «Sem metas» abre a nova meta) e equipamentos.
- **Painel** (1.22.0, o Semáforo de `design/painel-cinco-visuais.dc.html` com o palco de
  `design/painel-rotativo.dc.html`; era o desenho D de 1.21.0, só o dinheiro): item do menu
  entre Início e Dinheiro, ícone `painel`. `Cabecalho` «{dia}» / «Painel», com «Mover entre
  envelopes» (fantasma) e «Registar despesa» (principal). Por baixo, de cima para baixo:
  - os **sete círculos** (1.56.0: subiram para aqui, logo por baixo dos botões, e a faixa geral
    «N áreas urgentes · M a pedir atenção» saiu), descritos mais abaixo;
  - o **palco**, `surface` com borda `divider`, raio `R.card`, altura mínima 600 (os círculos
    não saltam): uma linha de título (luz de 40, nome a 20/500, pastilha do estado e a frase a
    14/`text3`) e o pormenor da área — Dinheiro: o disponível a 40/500, o `GraficoDoRitmo` (220,
    sem despesas datadas uma frase) e os envelopes com o Total; Tarefas: uma barra por pessoa
    (urgentes a `err`, o resto em acento) e a lista, urgentes primeiro, até oito; Saúde: uma linha
    do tempo de 30 dias e a lista (cada linha abre a ficha); Compras: o total a 40/500 e uma barra
    por corredor; Agenda: o dia das 7 às 23 com cada evento na sua hora (blocos `actBg` com a
    borda esquerda na cor do dono) e «O dia todo» por cima; Equipamentos: o tempo que falta a cada
    garantia (a barra cheia são dois anos, âmbar abaixo de 90 dias) e os contratos a renovar;
    Cofres: o juntado de cada criança contra o objetivo;
  - as **setas**: dois círculos de 44 (`actBg`, borda `actBrd`, `actFg` ao passar), «{área} ·
    i de 7» a 14/`text2` e os pontos (o atual a 18 × 6 em acento); dão a volta, e as teclas ← →
    fazem o mesmo fora de um campo;
  - os **sete círculos**, numa fila de partes iguais: luz de 56 (anel de 3 na cor do estado,
    fundo do estado a 12 %, ícone de 24 em `xTexto`), o nome a 14 e a pastilha. O escolhido leva
    uma borda de 2 em acento. Ordem: urgente, atenção, tudo bem; o palco abre no primeiro.
  Os estados: Dinheiro urgente com um envelope acima do limite ou uma conta fixa vencida, atenção
  com um acima de 92 % ou uma conta a vencer em dois dias; Tarefas urgente com uma urgente, atenção
  com uma a confirmar; Saúde urgente com uma consulta ou receita hoje ou amanhã, atenção com
  qualquer uma (só o que este membro pode ver); Compras atenção acima de 20 artigos; Agenda atenção
  acima de 3 eventos hoje; Equipamentos urgente com um contrato por renovar, atenção com uma
  garantia a acabar em 90 dias ou um contrato a renovar em 30; Cofres está sempre bem.
- **Botões compactos** (1.20.8): dentro da casca do desktop (`Compacto.Provider` em
  `Desktop.jsx`, `src/densidade.js`) o `Primary`, a `Choice`, o `Segmented`, o `BotaoCompacto`,
  o `BotaoPrincipal` e o `BotaoFantasma` desenham-se com 36 (`VISIVEL`), letra de 13–14 e ícone de
  16; o alvo continua a ter 44 pela `Folga` — um filho absoluto que sai 5 px para cima e para baixo
  (4 mais o pixel do contorno), e para os lados nos botões só de ícone. O `Primary` e o
  `BotaoCompacto` deixam de esticar (`alignSelf: 'flex-start'`, enchimento lateral de 16/14). As
  horas dos avisos do Perfil são uma `Regua` (segmentos de 34 dentro do contorno, vários
  escolhidos). O «Terminar sessão» e os dois do «Apagar Dados» também a 36, estes à largura do
  rótulo e encostados à direita. No telemóvel nada muda.
- **Perfil no desktop, uma coluna** (1.20.6, substitui as duas colunas da 1.20.1): uma coluna
  com a largura toda da vista (a do conteúdo, 1120 a 1680 desde a 1.41.3; tinha 720 até à 1.20.7); em cima o avatar de 56 (abre a escolha), o email a 15 e o papel a 13/`text3`, e o botão
  «Terminar sessão» (44, borda `border`, ícone `logout`); depois Aparência, Avisos, A Casa, A App
  e Apagar Dados — este numa caixa de borda 1 em `state.err`, canto `R.card`, fundo `surface`,
  com os dois botões lado a lado. A secção «Sessão» saiu.
- **Perfil no desktop** (1.20.1, substituído na 1.20.6): os cartões da Aparência, dos Avisos e do Apagar Dados saem
  (`caixa()` em `Perfil.jsx`: `Card` no telemóvel, uma `View` com `paddingTop` 16 na página);
  «Claro ou escuro» e «Cor do perfil» com o rótulo numa coluna de 140 à esquerda. Coluna de
  leitura: Aparência e Avisos; coluna lateral de 320: A Casa, A App, Sessão e Apagar Dados,
  com os dois botões empilhados.
- **Anexar um documento** (1.24.0, `src/AnexarDocumento.jsx`, `design/anexos-pdf-e-ocr.dc.html`):
  a fatura, a chapa e as fotografias do equipamento, o documento do contrato e o anexo de saúde.
  Três botões comuns lado a lado — Fotografar (`camera`), Galeria (`galeria`, novo) e PDF
  (`fileText`) — e, desde 1.28.0, Digitalizar (`digitalizar`) à frente deles onde se aceita PDF —, de 64 de altura, borda `actBrd`, fundo `actBg`, ícone de 20 em `titulo` e rótulo
  de 12/600 em `actFg`; o PDF só onde é documento. «Ler o texto do documento»: uma linha de 56 com
  o título (15, `text1`) e a frase do estado (12, `text3`) e o `Toggle` de 44 à direita; por baixo,
  a caixa `subtle` com o `lock` de 16 e a frase de que o documento não sai de casa. Na fatura, na
  chapa, nas fotografias e no contrato, «Adicionar»/«Substituir» abre a `FolhaDoDocumento` (o
  interruptor primeiro, porque escolher a fonte já é guardar); no anexo de saúde as fontes vivem
  dentro da folha «Anexar», e o escolhido fica numa linha de 60 com a miniatura de 48 e um × de 44.
  A miniatura de um PDF é a etiqueta «PDF» (11/700, `text2`) sobre `subtle` — nunca um `<Image>`.
  A fotografia em grande (`VerFotografia`) de um PDF tem 180 de altura, o `fileText` de 32 e
  «Abrir o PDF» (botão comum de 44). Por baixo, o **Texto lido**: o texto (13/20, `text2`,
  selecionável) numa caixa `surface` com borda e altura máxima de 240 que rola, o aviso de que
  pode ter erros, e «Apagar o texto lido» (borda `err`, rótulo `errTexto`); a ler, uma frase em
  `warnTexto`; sem leitura, «Ler o texto agora». Na Saúde, a linha de um anexo com documento é um
  alvo de 44 que o abre, com a pastilha «a ler o texto» (warn) ou «texto lido» (ok). A linha do
  contrato passou a ter dois alvos, como a da fatura: a miniatura abre, «Substituir» escolhe.
- **Descarregar o PDF com texto** (1.26.0, `design/pdf-com-texto.dc.html`): no **Texto lido**, por
  baixo da frase dos erros, um botão comum (`actBg`/`actBrd`, rótulo de 14/700 em `actFg`, ícone
  `descarregar` de 18 em `titulo`, novo) com a segunda linha de 11,5 «A fotografia e o texto lido,
  com a cara da ficha» (num PDF, «O texto lido, com a cara da ficha — procura-se no Ctrl+F»). Só
  aparece com texto lido. Toca-se e abre-se o `PreVisualizarPDF` «O PDF com o texto lido» (1.27.0; a
  moldura enche a caixa de 430 a qualquer largura e o documento rola dentro dela, desde a 1.27.1),
  com o documento do `paginaDaApp`: secção «Documento» (a imagem, ou a frase de que o original é
  um PDF) e «Texto lido» (parágrafos de 11 pt, e a nota dos erros). Num original em PDF, também
  «Descarregar o original», numa linha. A ler, o botão aparece desligado (opacidade 0,45) e a frase
  diz que fica pronto com a leitura.
- **Alterar e apagar um anexo** (1.25.0): a linha de um anexo leva, à direita e FORA do alvo que o
  abre (erro #6), o `edit` de 16 em `text3` e o `trash` de 16 em `err`, cada um num alvo de 44 — o
  mesmo par das notas; quem só lê a ficha não os tem. O lápis abre a folha «Anexar» com o título
  «Alterar o Anexo» e o botão «Guardar»; o documento que já lá está fica na linha do escolhido com
  «O que está guardado — o × troca-o», e tirá-lo sem escolher outro avisa em `warnTexto` que o
  anexo fica só com o nome. O caixote — da nota e do anexo — abre o `Confirm` destrutivo:
  «Apagar esta nota?» / «Apagar «nome»?», a dizer o que vai com ele (a fotografia ou o PDF, o texto
  lido) e «Não se desfaz.».
- **Tarefas, passos, notas e quem vê** (1.23.0 e 1.23.1, `src/sheets/PartesDaTarefa.jsx`): na folha
  da tarefa e na Nova Tarefa, Passos e Notas vêm depois do que já lá estava, depois «Quem Vê» e só
  então «Quem Faz», cujas bolas são só as de quem vê (1.23.1, `podemFazer`). Na Nova Tarefa o
  «Quem Vê» começa sem segmento escolhido, o «Quem Faz» não aparece até haver escolha, o botão
  diz «Escolha quem vê a tarefa» por baixo e fica desligado, e a Recorrência está em «A Tarefa»,
  a seguir à Urgência. **Passos**: título «Passos · 1 de 2»; cada passo é uma linha de 44 com a
  `MarcaDeEstado` (20) e o texto (15, riscado em `text3` quando feito), e um «×» de 44 à direita
  que o tira; no fim, um campo de 44 «Acrescentar um passo» e um «+» de 44 (Enter também
  acrescenta); até 30 passos de 120 caracteres. **Notas**: uma caixa de 88 de altura mínima, texto
  livre até 5000; numa tarefa que já existe grava ao sair da caixa. **Quem Vê**: `Segmented`
  pequeno Só eu · A casa · Escolher; em «Escolher», a fila de bolas do «Quem Faz»
  (`EscolherPessoa` com `varios`: a marca redonda no canto, cheia ou vazia) com todas as
  pessoas da casa — tocar liga ou desliga; quem criou está escolhido e PRESO (sem toque,
  `aria-disabled`). A frase por baixo diz quem a vê («Veem-na quem a criou, o Tomás e a Mia. Mais ninguém a
  recebe.»); sem escolha, «Escolha quem vê a tarefa. Quem a faz escolhe-se a seguir, entre quem a
  vê.». Na **linha** da lista, entre o título e os pontos: «1/2» (11,5,
  600, `text3`; no desktop 13) e o ícone `nota` de 16 em `text3` — não são alvos.
- **Tarefas, a caixa de marcar** (1.22.1): a borda de 2 da caixa por marcar tem a cor do título do
  grupo onde a linha está — `errTexto` nas Urgentes, `warnTexto` nas Normais, `text3` nas Sem
  Pressa (e no Arquivo). Marcada, é o acento cheio com o visto a branco, como antes.
- **Tarefas, coluna «#»** (1.19.1, substituída na 1.20.0): uma caixa de 24 × 24 com canto `R.sm` — urgente cheia em
  `errDeep` com o número a branco, normal tracejada em `warnTexto`, sem pressa com contorno `text3`.
- **Grelhas** (1.19.3, substituídas na 1.20.0): os cartões de uma linha têm a altura da linha (`flexGrow: 1` em cada um),
  e a fila de ações de um Painel encolhe e parte (`flexShrink: 1`, `minWidth: 0`).
- **Folhas** (1.19.4): diálogo centrado, largura até 640, altura até 88 %, canto `RAIO` nos
  quatro cantos, enchimento de 24; o escurecido cobre a janela toda.
- **Diálogos de confirmação** (1.41.2): o `Confirm` e o `ConfirmShare` escurecem a janela toda,
  como as folhas; até aqui o escurecido ficava preso à coluna de 460 e era uma faixa ao meio.
  Guarda `o-escurecido-cobre-a-janela-no-computador`.
- **Perfil** (1.19.5): vista larga (até 1120), duas colunas `flex: 1` com 24 entre elas — à
  esquerda A Casa, A App, Sessão, Apagar Dados; à direita Aparência, o cartão do aspeto e Avisos.
- **Documentação** (1.19.5): vista larga; menu de abas de 220 px (linhas de 44, canto
  `RAIO_LINHA`, a escolhida em `actBg`/`actFg`); Novidades num cartão só, a versão (20/600), a
  data e a contagem numa coluna de 120 e as alterações ao lado, uma régua entre versões.
- **Histórico** (1.19.1): o «voltar» do navegador volta ao separador ou à vista anterior.
- **Migalhas** (1.19.2): texto de 13 px em `actFg`, separadas por um `caretRight` de 14 em `text3`;
  cada passo tocável com 44 × 44 de alvo e canto `R_INNER`; o último a `text1`, com
  `aria-current="page"`. No topo de todas as páginas do desktop (a 16 px do cimo), e no topo de
  cada folha, por cima do título.
