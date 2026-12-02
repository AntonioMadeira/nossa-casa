// A camada de sincronização tem de CARREGAR nas provas (02/12/2026).
//
// A loja importa o `./sync` por importação dinâmica e, se falhar, corre local
// e diz só um aviso na consola. Nas provas falhava sempre — o SDK do PocketBase
// é ESM e o Jest não o transformava —, e todas as provas que carregam a loja
// corriam sem a camada de sincronização, com o aviso
// «o módulo de sincronização não carregou: Unexpected token 'export'» a passar
// por ruído. A correção está no `jest.config.js` (o pocketbase entra na lista
// do que se transforma, na versão que a app usa); esta prova falha se se perder.
const fs = require('fs');
const path = require('path');

it('o `./sync` importa-se, com o SDK do PocketBase lá dentro', async () => {
  const sync = await import('../src/sync');
  expect(typeof sync.ligado).toBe('function');
  // As duas peças que o `src/pocketbase.js` importa — a versão CommonJS do
  // SDK só tem a primeira.
  const sdk = await import('pocketbase');
  expect(typeof sdk.default).toBe('function');
  expect(typeof sdk.AsyncAuthStore).toBe('function');
});

it('e o Jest usa a mesma versão do SDK que a app', () => {
  const cfg = require('../jest.config.js');
  expect(cfg.moduleNameMapper['^pocketbase$']).toMatch(/pocketbase\.es\.js$/);
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'node_modules', 'pocketbase', 'package.json'), 'utf8'));
  expect(cfg.moduleNameMapper['^pocketbase$'].endsWith(pkg['react-native'].replace('./', ''))).toBe(true);
});
