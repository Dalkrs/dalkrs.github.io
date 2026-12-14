// Mapa-múndi, lote 335: as estações pela lógica do clima. Com dias de neve seguidos, a neve cobre o mapa e o lago congela;
// com sol e calor, ela derrete; no outono, a floresta avermelha; na primavera, as flores; no verão seco, o capim amarela.
const path = require('path');
const { start, checker } = require('./lib');
const { ok, end } = checker();
const espera = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const t = await start();
  const dv = await t.device({ name: 'mundo-est', w: 1366, h: 768 });
  const P = dv.page, F = P.mainFrame(), A = (fn, arg) => F.evaluate(fn, arg);
  const erros = []; P.on('pageerror', e => erros.push(e.message));
  const foto = async nome => { if (process.env.TC_SCRATCH) { require('fs').mkdirSync(path.join(process.env.TC_SCRATCH, 'fotos'), { recursive: true }); await P.screenshot({ path: path.join(process.env.TC_SCRATCH, 'fotos', nome + '.png') }); } };
  try {
    await P.goto(t.base + 'mundo/?debug', { waitUntil: 'load' });
    await F.waitForFunction(() => window.__mundo && window.__mundo.App.pronto, null, { timeout: 15000 }); await espera(250);
    await F.fill('#vazio [data-k="vz:nome"]', 'Estações'); await F.click('#vazio [data-k="vz:papel"]'); await espera(400);
    await A(() => __mundo.App.mudar('pintar', m => {
      m.grade.tam = 40; m.larg = 1400; m.alt = 1000;
      for (const [id, nome, tex] of [['fl', 'Floresta', 'arvores'], ['lg', 'Lago', 'lago']]) if (!m.terrenos.some(x => x.id === id)) m.terrenos.push({ id, nome, cor: '#888888', tex, custo: 10 });
      const hx = {}; for (let r = 0; r < 24; r++) for (let c = 0; c < 34; c++) hx[(c - Math.floor(r / 2)) + ',' + r] = c < 12 ? 'fl' : c > 26 && r > 8 && r < 16 ? 'lg' : 'pl'; m.hexes = hx;
      m.cal.tempo = 3;
    }));
    await F.waitForFunction(() => { const c = document.querySelector('canvas.hex-desenho'); return c && c.dataset.pixel; }, null, { timeout: 20000 });
    // o clima: escolhido pelo teste (a mesma conta de sempre, com um clima fixo)
    const clima = (k, est) => A(([k, est]) => { const N = window.MundoNucleo; N.climaDoDia = () => ({ k }); N.estacaoDe = () => est; __mundo.App.mudar('clima ' + k, m => { m.cal.dia = (m.cal.dia || 0) + 1; }); }, [k, est]);
    const branco = () => A(() => { const c = document.querySelector('canvas.fx-mundo'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 16) if (d[i + 3] > 200 && d[i] > 225 && d[i + 1] > 225 && d[i + 2] > 225) n++; return n; });
    const cor = (r0, g0, b0) => A(([r0, g0, b0]) => { const c = document.querySelector('canvas.fx-mundo'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 16) if (d[i + 3] > 200 && Math.abs(d[i] - r0) < 12 && Math.abs(d[i + 1] - g0) < 12 && Math.abs(d[i + 2] - b0) < 12) n++; return n; }, [r0, g0, b0]);
    await clima('sol', 'verao'); await espera(1200); const b0 = await branco();
    await clima('neve', 'inverno'); await espera(1500); const b1 = await branco(); await foto('l335-neve');
    const E = await A(() => { const e = window.__mundoFx.estacoes(); const h = e && [...e.porReg.values()][0]; return h; });
    ok(E && E.neve > 0.9 && E.gelo, 'neve seguida: a neve acumula e o lago congela ' + JSON.stringify(E));
    ok(b1 > b0 * 3 + 50, 'o mapa fica branco (' + b0 + ' → ' + b1 + ')');
    await clima('calor', 'verao'); await espera(1500); const b2 = await branco();
    ok(b2 < b1 / 3, 'com calor, a neve derrete (' + b1 + ' → ' + b2 + ')');
    ok(await cor(201, 178, 90) + await cor(184, 156, 72) > 50, 'verão quente e seco: o capim amarela');
    await clima('nublado', 'outono'); await espera(1500); await foto('l335-outono');
    ok(await cor(217, 114, 42) + await cor(224, 160, 42) > 50, 'outono: a floresta avermelha');
    await clima('chuva', 'primavera'); await espera(1500); await foto('l335-primavera');
    ok(await cor(240, 122, 176) + await cor(242, 210, 74) > 10, 'primavera: aparecem as flores');
    ok(!erros.length, 'sem erros: ' + erros.join(' | '));
  } catch (e) { ok(false, 'erro: ' + e.message); }
  await t.close(); end();
})();
