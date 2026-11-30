// Ler o `.env.local` a partir de um script do Node.
//
// ── Porquê ───────────────────────────────────────────────────────────────────
//
// O Expo carrega o `.env.local` sozinho; o Node não. Os scripts daqui liam
// `process.env` e caíam no valor por omissão — `casa-de-testes-123` — que está
// escrito no código e **este repositório é público**.
//
// Enquanto o servidor só respondia em `127.0.0.1` isso era inofensivo: para usar
// aquela palavra-passe era preciso já estar dentro da máquina. Deixou de ser no
// dia em que o servidor passou a responder na rede de casa, para o telemóvel lhe
// chegar — aí qualquer aparelho na mesma Wi-Fi podia entrar como
// superutilizador com uma credencial publicada no GitHub.
//
// Com isto, `PB_ADMIN_PASS` vive no `.env.local`, que o `.gitignore` exclui, e
// os scripts continuam a correr sem preparação nenhuma.
//
// ⚠ O AMBIENTE ganha ao ficheiro: quem exporta a variável na consola está a ser
// explícito, e um ficheiro no disco não deve calar uma decisão dessas.
//
// O leitor já existia duas vezes — no `configurar-google.mjs` e no
// `diagnosticar-google.mjs` —, escrito à mão nas duas. É a mesma coisa em três
// sítios; passa a ser num.
import fs from 'node:fs';
import path from 'node:path';

const RAIZ = path.join(import.meta.dirname, '..', '..');

const doFicheiro = (() => {
  try {
    return Object.fromEntries(fs.readFileSync(path.join(RAIZ, '.env.local'), 'utf8')
      .split(/\r?\n/)
      .filter(l => /^\s*[A-Z_][A-Z0-9_]*\s*=/.test(l))
      .map((l) => {
        const i = l.indexOf('=');
        return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')];
      }));
  } catch (e) {
    return {};                       // sem ficheiro: só o ambiente
  }
})();

export const doAmbiente = (chave) => process.env[chave] || doFicheiro[chave] || '';

// As credenciais do superutilizador, na ordem certa: ambiente, ficheiro, e por
// fim o valor de desenvolvimento — que só serve numa base acabada de criar.
export const SUPERUTILIZADOR = doAmbiente('PB_ADMIN') || 'admin@nossacasa.local';
export const SUPER_PALAVRA = doAmbiente('PB_ADMIN_PASS') || 'casa-de-testes-123';

// O endereço do servidor, para os scripts. `PB_URL` primeiro porque é o nome
// que eles já usavam; o `EXPO_PUBLIC_PB_URL` é o da app e serve de reserva, para
// não haver dois endereços a divergir no mesmo `.env.local`.
const ENDERECO_PEDIDO = doAmbiente('PB_URL')
  || doAmbiente('EXPO_PUBLIC_PB_URL')
  || 'http://127.0.0.1:8095';

// ⚠ Só endereços LOCAIS, salvo pedido explícito (30/11/2026).
//
// Desde a mudança para a VPS, o `.env.local` diz
// `EXPO_PUBLIC_PB_URL=https://casa.anossacasa.app` — é o da app, e está certo.
// Mas sem `PB_URL` os scripts caíam nele: as provas, que criam e apagam casas, e
// o `criar-colecoes.mjs`, que numa reconstrução apaga TUDO, iam falar com a
// casa a sério pela internet. O que os travava era só o túnel tapar o
// `_superusers` — uma regra de outro sítio, que ninguém lê ao correr uma prova.
// Achado no exame de segurança de 30/11/2026.
//
// Local inclui o túnel de SSH para a casa (`127.0.0.1:8095`), que é o caminho
// de administração documentado. Um endereço da internet pede `PB_REMOTO=1`.
const eLocal = (u) => /^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?(\/|$)/i.test(u);
if (!eLocal(ENDERECO_PEDIDO) && doAmbiente('PB_REMOTO') !== '1') {
  console.error(`RECUSADO: ${ENDERECO_PEDIDO} não é um servidor local.`);
  console.error('Os scripts de base de dados só falam com 127.0.0.1/localhost — onde também');
  console.error('chega o túnel de SSH para a casa. Para outro servidor, diga-o:');
  console.error(`  PB_URL=<endereço> PB_REMOTO=1 node ...`);
  process.exit(2);
}

export const URL_DO_SERVIDOR = ENDERECO_PEDIDO;
