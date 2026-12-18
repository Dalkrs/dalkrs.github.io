// (lote 364) Com os Arredores ligados, a vila, a cidade, a tribo e o porto saem com as casas em pixel (antes sumiam).
const { open } = require('./lib');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
(async () => {
  const t = await open({ w: 1366, h: 900 }); const { page } = t;
  for (const [id, tipos] of [['cidade', /[bh]/], ['tribo', /[cY]/], ['porto', /[bh]/], ['vila', /[bhw]/]]) {
    await page.evaluate(() => { window.__semPixelTeste = false; __tc.App.opt.genEstilo = 'comum'; __tc.App.opt.genArr = 'medio'; __tc.Gerador.abrir(); }); await page.waitForTimeout(500);
    await page.locator(`#ger-lugar [data-lugar="${id}"]`).click(); await page.waitForTimeout(1500);
    await page.locator('.modal button', { hasText: 'Criar a cena' }).click(); await page.waitForTimeout(5000);
    const r = await page.evaluate(() => { const s = __tc.Store.scene(), px = __tc.PixelMapa.planoDe(s); return px ? { t: [...new Set(px.o.map(o => o[0]))].join(''), c: px.c } : null; });
    ok(r && (tipos.test(r.t) || (id === 'vila' && /w/.test(r.c))), id + ' com arredores tem as casas: ' + (r && r.t));
  }
  console.log(fails ? fails + ' de ' + n + ' falharam' : n + ' verificações passaram');
  await t.close(); process.exit(fails ? 1 : 0);
})();
