// (lote 496, o Bruno) Arrastar o mapa com o botão do meio enquanto a rodinha gira: o mapa não voa nem dá zoom.
const { open } = require('./lib');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t, w = ms => page.waitForTimeout(ms), V = () => page.evaluate(() => Object.assign({}, __tc.App.view)), P = (v, x, y) => [v.x + x / v.z, v.y + y / v.z];
  const cv = await page.locator('#stage canvas').first().boundingBox(), X = cv.x + 480, Y = cv.y + 400; await page.evaluate(() => { __tc.setSel([]); }); await w(300);
  // o ponto do mapa que estava sob o mouse tem de continuar sob o mouse
  const longe = (a, b, dx, dy) => Math.hypot(...[0, 1].map(i => (P(a, X - cv.x, Y - cv.y)[i] - P(b, X + dx - cv.x, Y + dy - cv.y)[i]) * b.z));
  for (const [bt, zoom] of [['middle', false], ['right', true]]) {
    await w(350); const a = await V(); await page.mouse.move(X, Y); await page.mouse.down({ button: bt }); await page.mouse.move(X + 60, Y + 30, { steps: 4 }); for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, i % 2 ? 100 : 240); await page.mouse.move(X + 80 + i * 20, Y + 40 + i * 5, { steps: 3 }); } await page.mouse.wheel(0, 120); await page.mouse.up({ button: bt }); if (bt === 'middle') await page.mouse.wheel(0, 120); await w(120);
    const b = await V(); ok(longe(a, b, 140, 55) < 3, bt + ': o mapa seguiu o mouse (' + longe(a, b, 140, 55).toFixed(1) + ' px)'); ok((Math.abs(a.z - b.z) > 0.01) === zoom, bt + ': zoom ' + a.z.toFixed(2) + ' → ' + b.z.toFixed(2)); await page.keyboard.press('Escape');
  }
  // solto, a rodinha volta a dar zoom
  await w(400); const c = await V(); await page.mouse.move(X, Y); await page.mouse.wheel(0, -300); await w(150); ok((await V()).z > c.z, 'a rodinha sozinha dá zoom');
  ok(!t.errs.length, 'erros: ' + [...new Set(t.errs)].slice(0, 3).join(' | ')); console.log(fails ? `${fails} de ${n} falharam` : `lote496: ${n} ok`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
