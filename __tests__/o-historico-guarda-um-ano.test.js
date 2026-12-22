// O histórico das idas guarda o último ANO, e não as dez últimas (22/12/2026).
// Com idas semanais, dez eram dois meses e meio: um artigo comprado de três
// em três meses perdia a última compra.
import { idasQueFicam, IDAS_TETO, artigosDaCasa } from '../src/artigos-da-casa';
const fs = require('fs');
const path = require('path');

const AGORA = Date.UTC(2026, 11, 22);
const DIA = 86400000;
const semanais = (n) => Array.from({ length: n }, (_, k) => ({ at: AGORA - k * 7 * DIA, artigos: [{ rotulo: k === 12 ? 'Detergente da roupa' : 'Pão' }] }));

test('ficam todas as idas do último ano, da mais recente para a mais antiga', () => {
  const f = idasQueFicam(semanais(60), AGORA);
  expect(f).toHaveLength(53);                       // 52 semanas e a de hoje
  expect(f[0].at).toBe(AGORA);
  expect(f.every((h, i) => i === 0 || h.at < f[i - 1].at)).toBe(true);
  expect(idasQueFicam([{ at: AGORA - 400 * DIA }, { at: AGORA }], AGORA)).toHaveLength(1);
});

test('uma casa de muitas idas pequenas fica com um teto', () => {
  const muitas = Array.from({ length: 300 }, (_, k) => ({ at: AGORA - k * DIA }));
  expect(idasQueFicam(muitas, AGORA)).toHaveLength(IDAS_TETO);
});

test('a compra de há doze semanas continua a contar — com dez idas perdia-se', () => {
  const idas = idasQueFicam(semanais(20), AGORA);
  const cat = artigosDaCasa({ historico: idas, produtos: [{ nome: 'Detergente da roupa', ritmo: 'mensal', lidos: [] }], hoje: AGORA });
  const d = cat.find(a => a.nome === 'Detergente da roupa');
  expect(d.ultima).toBe(84);
  const soDez = artigosDaCasa({ historico: idas.slice(0, 10), produtos: [{ nome: 'Detergente da roupa', ritmo: 'mensal', lidos: [] }], hoje: AGORA });
  expect(soDez.find(a => a.nome === 'Detergente da roupa').ultima).toBeNull();
});

test('a leitura do servidor e o fecho da ida guardam o ano; o ecrã continua a mostrar dez', () => {
  const ler = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  const sync = ler('src/sync.js');
  const bloco = sync.slice(sync.indexOf('const shopHistory = '), sync.indexOf('const shopPlan = '));
  expect(bloco).toMatch(/idasQueFicam\(/);
  expect(bloco).not.toMatch(/\.slice\(0, 10\)/);
  const modo = ler('src/screens/ModoCompras.jsx');
  expect(modo).toMatch(/shopHistory: idasQueFicam\(\[\{/);
  expect(modo).not.toMatch(/\.\.\.x\.shopHistory\]\.slice\(0, 10\)/);
  expect(ler('src/screens/Compras.jsx')).toMatch(/s\.shopHistory\.slice\(0, 10\)\.map/);
});
