// Lote 496 (o Bruno): arrastar o Mapa-múndi com o botão do meio enquanto a rodinha gira não dá zoom nem joga o mapa longe.
const { start, checker } = require('./lib');
const { ok, end } = checker(); const espera = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const t = await start(), dl = await t.device({ name: 'meio', w: 1400, h: 900 }), P = dl.page; P.setDefaultTimeout(8000);
  await P.goto(t.base + 'mundo/?debug', { waitUntil: 'load' }); await P.waitForFunction(() => window.__mundo && window.__mundo.App.pronto, null, { timeout: 15000 }); await espera(250);
  await P.fill('#vazio [data-k="vz:nome"]', 'Teste'); await P.click('#vazio [data-k="vz:papel"]'); await espera(600);
  const V = () => P.evaluate(() => { const m = document.getElementById('mundo').style.transform.match(/translate\((-?[\d.]+)px, (-?[\d.]+)px\) scale\(([\d.]+)/); return m.slice(1).map(Number); });
  for (const roda of [false, true]) {
    const a = await V(); await P.mouse.move(600, 450); await P.mouse.down({ button: 'middle' }); await P.mouse.move(650, 470, { steps: 4 }); if (roda) for (let i = 0; i < 3; i++) { await P.mouse.wheel(0, 240); await P.mouse.move(670 + i * 15, 475 + i * 5, { steps: 3 }); } await P.mouse.move(700, 490, { steps: 3 }); await P.mouse.up({ button: 'middle' }); if (roda) await P.mouse.wheel(0, 240); await espera(300);
    const b = await V(); ok(Math.abs(b[0] - a[0] - 100) < 3 && Math.abs(b[1] - a[1] - 40) < 3 && Math.abs(a[2] - b[2]) < 1e-6, (roda ? 'com a rodinha girando' : 'sem a rodinha') + ': andou junto com o mouse: ' + JSON.stringify([a, b])); await espera(300);
  }
  const c = await V(); await P.mouse.wheel(0, -240); await espera(400); ok((await V())[2] > c[2], 'solto, a rodinha volta a dar zoom');
  await t.close(); end();
})().catch(e => { console.error(e); process.exit(1); });
