// Mapa-múndi, lote 336: o mar pintado à mão (uma pincelada de Mar profundo que cobre o mapa) volta a aparecer — o desenho
// das estações tinha uma função com o mesmo nome da que faz a textura da pintura. E nenhum arquivo do Mapa-múndi tem
// duas funções com o mesmo nome.
const fs = require('fs'), path = require('path');
const { start, checker } = require('./lib');
const { ok, end } = checker();
const espera = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  for (const f of fs.readdirSync(path.join(__dirname, '../../mundo')).filter(f => f.endsWith('.js'))) {
    const src = fs.readFileSync(path.join(__dirname, '../../mundo', f), 'utf8'), nomes = [...src.matchAll(/^ {2}function\*? ?([A-Za-z0-9_$]+)\s*\(/gm)].map(m => m[1]);
    const rep = nomes.filter((n, i) => nomes.indexOf(n) !== i);
    ok(!rep.length, f + ': sem funções repetidas ' + (rep.length ? JSON.stringify([...new Set(rep)]) : ''));
  }
  const t = await start();
  const dv = await t.device({ name: 'mundo-mar', w: 1366, h: 768 });
  const P = dv.page, F = P.mainFrame(), A = (fn, arg) => F.evaluate(fn, arg);
  const erros = []; P.on('pageerror', e => erros.push(e.message));
  try {
    await P.goto(t.base + 'mundo/?debug', { waitUntil: 'load' });
    await F.waitForFunction(() => window.__mundo && window.__mundo.App.pronto, null, { timeout: 15000 }); await espera(250);
    await F.fill('#vazio [data-k="vz:nome"]', 'Mar'); await F.click('#vazio [data-k="vz:papel"]'); await espera(400);
    await A(() => __mundo.App.mudar('pintar', m => {
      m.grade.tam = 20; m.larg = 2000; m.alt = 1600;
      if (!m.terrenos.some(x => x.id === 'md')) m.terrenos.push({ id: 'md', nome: 'Mar profundo', cor: '#1d4f7a', tex: 'fundo', custo: 10 });
      m.pintura = { alfa: 1, ops: [{ r: 2000, t: 'md', pts: [[0, 800], [2000, 800]] }] };
      const hx = {}; for (let r = 20; r < 60; r++) for (let c = 20; c < 70; c++) hx[(c - Math.floor(r / 2)) + ',' + r] = 'pl'; m.hexes = hx;
    }));
    await espera(2500);
    const azul = await A(() => { const c = document.querySelector('canvas.pintura'); if (!c || c.hidden) return 0; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 64) if (d[i + 3] > 200 && d[i + 2] > d[i] + 20) n++; return n; });
    ok(azul > 1000, 'a pintura do mar aparece (' + azul + ' pontos azuis)');
    ok(!erros.length, 'sem erros: ' + erros.join(' | '));
  } catch (e) { ok(false, 'erro: ' + e.message); }
  await t.close(); end();
})();
