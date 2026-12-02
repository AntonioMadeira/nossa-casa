// O SDK do PocketBase publica-se como ESM, e o Jest não transforma o que está
// em `node_modules` salvo uma lista do `jest-expo`. Sem o pocketbase nela, o
// `import('./sync')` da loja rebentava com «Unexpected token 'export'», a loja
// corria sem servidor, e as provas que a carregam nunca exercitavam a camada de
// sincronização — com um aviso na consola a cada uma (02/12/2026).
//
// Usa-se a MESMA versão do pacote que o Metro dá à app (a do campo
// `react-native`, `pocketbase.es.js`). A CommonJS não serve: só exporta o
// `Client`, e o `src/pocketbase.js` importa também o `AsyncAuthStore`.
const preset = require('jest-expo/jest-preset');
const [primeiro, ...resto] = preset.transformIgnorePatterns;
if (!primeiro.includes('(?!(')) {
  throw new Error('jest.config.js: o padrão do jest-expo mudou de forma — reveja o pocketbase.');
}

module.exports = {
  preset: 'jest-expo',
  testEnvironment: 'jsdom',
  // ⚠ O `/.claude/` é a pasta das worktrees das sessões — cópias INTEIRAS deste
  // repositório, com um `__tests__` cada uma. Sem esta linha, `npx jest` corria
  // 364 suites em vez de 134 e dava 71 «falhadas» que eram só cópias antigas
  // sem `node_modules` a resolver — e a contagem que se diz antes de gravar
  // deixava de querer dizer nada. As provas desta casa vivem na raiz.
  testPathIgnorePatterns: ['/node_modules/', '/design2/', '/nossa-casa-rn/', '/.claude/'],
  modulePathIgnorePatterns: ['/design2/', '/nossa-casa-rn/', '/.claude/'],
  collectCoverageFrom: [
    'src/**/*.{js,jsx}',
    '!src/**/*.test.{js,jsx}',
  ],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  transformIgnorePatterns: [primeiro.replace('(?!(', '(?!(pocketbase|'), ...resto],
  moduleNameMapper: {
    '^pocketbase$': '<rootDir>/node_modules/pocketbase/dist/pocketbase.es.js',
  },
};
