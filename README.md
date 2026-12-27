# Nossa Casa

App familiar: agenda, tarefas, compras, dinheiro, equipamentos e saúde. Uma base de código em
Expo / React Native, publicada como app web em **https://anossacasa.app**.

Português europeu, registo formal, euro com vírgula decimal, datas `dd/mm/aaaa`.

> Actualizado a 02/12/2026 (versão 1.14.0). O que a app faz, versão a versão, está dentro dela:
> Perfil → Documentação → «Novidades» e «Como funciona» (`src/registo-app.js`).

## Como está montada

```
telemóvel / navegador ──► anossacasa.app ─────────── nginx na VPS (a app web, ficheiros estáticos)
                     └──► casa.anossacasa.app ─────── túnel Cloudflare ──► PocketBase 127.0.0.1:8095
```

- **A app** é a construção web do Expo, servida pelo nginx de `/var/www/anossacasa`.
- **O servidor da casa** é o PocketBase (`/opt/nossa-casa`, serviço `nossa-casa`), só em
  `127.0.0.1`. Chega-se a ele pelo túnel da Cloudflare (serviço `cloudflared`), que tapa o painel
  `/_/` e o login de superutilizador.
- **A VPS** é da TransIP (Países Baixos), alugada pela Amen. O DNS de `anossacasa.app` está na
  Cloudflare — é a delegação que segura o túnel. Ver `docs/mudar-de-maquina.md`.
- **A configuração do nginx** está copiada em `servidor/nginx/` (mude nos dois sítios).

As regras de quem vê o quê vivem **no servidor**, nunca no ecrã (INVARIANTE #3 do `CLAUDE.md`).

## Correr em desenvolvimento

```bash
npm install
npx expo start          # i = iOS, a = Android, w = navegador
```

O `.env.local` (fora do git) tem `EXPO_PUBLIC_PB_URL=https://casa.anossacasa.app`: a app de
desenvolvimento fala com a casa a sério. Sem essa variável, corre local, com a família de
demonstração.

## Provar

```bash
npx jest                # as provas da app — 3546 em 215 ficheiros a 27/12/2026
```

As provas do **servidor** (`npm run db:provar`, 931 em 48 ficheiros a 23/12/2026, mais as 34 do `provar-criar-casa.mjs` a 27/12) e as histórias de aceitação
(`npm run aceitacao`, 10) criam e apagam casas. **Nunca contra a casa a sério**: correm contra um
PocketBase descartável — na VPS, noutra porta e noutra pasta, levantado com os hooks da casa e o
esquema do `criar-colecoes.mjs`, e alcançado por um túnel SSH. O `db/README.md` tem a receita.

⚠ Os scripts de base de dados só falam com `127.0.0.1`/`localhost` (onde também chega o túnel SSH
para a casa). Um endereço da internet é recusado, salvo `PB_REMOTO=1` — sem esta trava, o
`.env.local` mandava-os para a casa a sério.

## Publicar a app

```bash
EXPO_PUBLIC_PB_URL=https://casa.anossacasa.app npx expo export -p web --output-dir <pasta>
```

O `app.json` já tem o `baseUrl` na raiz (09/12/2026): a publicação no GitHub Pages, que pedia
`/nossa-casa`, saiu da CI — o GitHub só corre as provas.

Depois copia-se a pasta para `/var/www/anossacasa.novo` na VPS e troca-se com a actual. As páginas
`/privacidade` e `/termos` vêm de `public/` e entram em cada construção.
Também vêm de lá o leitor de PDF (`public/pdfjs/`, `npm run pdfjs:copiar`) e, desde a 1.60.0, o
leitor de letras dos talões (`public/tesseract/`, `npm run tesseract:copiar`). Os dois saem das
versões em `devDependencies`: depois de as subir, copia-se outra vez, e um guarda confere a cópia.

## Mudar o servidor da casa

- **Um campo, uma coleção ou uma regra nova nascem em TRÊS sítios:** o `criar-colecoes.mjs` (uma base
  do zero), o `acrescentar-campos.mjs` (uma casa a andar) e uma migração em `pb_migrations/` (o que a
  VPS aplica ao arrancar). Ver `CLAUDE.md`.
- **Antes de aplicar à casa:** a bateria inteira no descartável, e a migração ensaiada numa cópia
  da base da casa (`sqlite3` backup), com o esquema comparado regra a regra com o provado.
- **Aplicar:** cópia da base para `/root/antes-de-…`, os ficheiros para `/opt/nossa-casa/db/pocketbase`,
  e `systemctl restart nossa-casa` — as migrações só correm no arranque.
- **Administrar:** `ssh -N -L 8095:127.0.0.1:8095 root@<vps>` e o painel em `http://127.0.0.1:8095/_/`.

## Como está organizado

```
App.jsx                 casca de navegação — cabeçalho, scroll, rodapé
src/store.jsx           estado, persistência e todas as derivações — o ficheiro a ler primeiro
src/sync.js             a tradução entre a loja e o servidor
src/pocketbase.js       a ligação ao servidor (corre também no Node, nas provas)
src/agenda-google.js    o que vai para a Google Calendar, e o que fica cá
src/registo-app.js      a documentação da app: «Novidades» e «Como funciona»
src/theme.js            cores, escala, esquemas — nunca invente valores
src/screens/, sheets/   os ecrãs e as folhas
db/pocketbase/          esquema, hooks, migrações e provas do servidor
servidor/nginx/         a configuração do nginx da VPS
design/*.dc.html        os protótipos — o que se decidiu, antes de se construir
```

## O que está por fazer

Ver o topo do `TAREFAS.md`.
