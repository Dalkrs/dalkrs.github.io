// Mapa-múndi, lote 370: o Vale do Crepúsculo oriental — o bosque de sakura, o prado das pétalas e o lago das carpas em
// pixel, sem o laranja do entardecer; o hexágono do bosque manda a cena com as pétalas ao vento.
const path = require('path');
const { start, checker } = require('./lib');
const { ok, end } = checker();
const espera = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const t = await start();
  const dv = await t.device({ name: 'mundo-vale', w: 1366, h: 768 });
  const P = dv.page, F = P.mainFrame(), A = (fn, arg) => F.evaluate(fn, arg);
  const erros = []; P.on('pageerror', e => erros.push(e.message));
  try {
    await P.goto(t.base + 'mundo/?debug', { waitUntil: 'load' });
    await F.waitForFunction(() => window.__mundo && window.__mundo.App.pronto, null, { timeout: 15000 }); await espera(250);
    await F.fill('#vazio [data-k="vz:nome"]', 'Vale'); await F.click('#vazio [data-k="vz:papel"]'); await espera(400);
    await A(() => __mundo.App.mudar('pintar', m => {
      m.grade.tam = 40; m.larg = 1400; m.alt = 1000;
      for (const [id, nome, tex] of [['sk', 'Bosque de sakura', 'sakura'], ['pe', 'Prado das pétalas', 'petalas'], ['lc', 'Lago das carpas', 'carpas']]) if (!m.terrenos.some(x => x.id === id)) m.terrenos.push({ id, nome, cor: id === 'sk' ? '#5f8f55' : id === 'pe' ? '#83ac68' : '#5aa9b3', tex, custo: 10 });
      const hx = {}; for (let r = 0; r < 24; r++) for (let c = 0; c < 34; c++) hx[(c - Math.floor(r / 2)) + ',' + r] = c < 12 ? 'sk' : c > 24 && r > 6 && r < 16 ? 'lc' : 'pe'; m.hexes = hx;
      m.objs.push({ k: 'r', id: 'rg_v', nome: 'Vale do Crepúsculo', estilo: 'oriental', pts: [[0, 0], [1400, 0], [1400, 1000], [0, 1000]] });
    }));
    await F.waitForFunction(() => { const c = document.querySelector('canvas.hex-desenho'); return c && c.dataset.pixel; }, null, { timeout: 20000 });
    await A(() => { const N = window.MundoNucleo; N.climaDoDia = () => ({ k: 'sol' }); N.estacaoDe = () => 'verao'; __mundo.App.mudar('clima', m => { m.cal.dia = (m.cal.dia || 0) + 1; }); });
    await espera(1500);
    if (process.env.TC_SCRATCH) { await P.screenshot({ path: path.join(process.env.TC_SCRATCH, 'l370-vale0.png') }); for (let i = 0; i < 4; i++) { await P.mouse.move(300, 400); await P.mouse.wheel(0, -300); await espera(300); } await espera(1500); }
    if (process.env.TC_SCRATCH) await P.screenshot({ path: path.join(process.env.TC_SCRATCH, 'l370-vale.png') });
    const rosa = await A(() => { const c = document.querySelector('canvas.hex-desenho'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] < 200 && d[i + 2] > 150 && d[i] - d[i + 1] > 40) n++; return n; });
    ok(rosa > 200, 'as sakuras e as pétalas cor-de-rosa no mapa: ' + rosa);
    const N = await A(() => { const N = window.MundoNucleo; return { bio: [N.BIOMA_DA_TEX ? N.BIOMA_DA_TEX.sakura : 'x'], agua: !!(N.TEX_AGUA && N.TEX_AGUA.carpas) }; });
    ok(N.agua, 'o lago das carpas é água');
    ok(!erros.length, 'sem erros: ' + erros.join(' | '));
  } catch (e) { ok(false, 'erro: ' + e.message); }
  await t.close(); end();
})();
