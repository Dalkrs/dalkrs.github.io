// Lote 391c: o tentáculo do chão (e a ponta de um chefe) também dão o Golpe com aviso: esticam até o alvo e batem.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const w = ms => page.waitForTimeout(ms);
  const id = await page.evaluate(() => {
    const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell;
    const k = T.newToken(sc, c * 12, c * 10, { name: 'Tentáculo', color: '#7a3f8a', vivo: { p: 'nada', k: 'solto', tn: 1, tl: 2.5, gr: 0.7 } });
    S.tx('a', () => S.add('tokens', k)); T.setSel([{ c: 'tokens', id: k.id }]);
    const A = T.App; A.view.z = 0.9; A.view.x = c * 5; A.view.y = c * 4; T.Render.request();
    return k.id;
  });
  await w(300);
  ok(await page.evaluate(() => !!document.getElementById('vv-golpe')), 'o tentáculo do chão tem o "Golpe com aviso…"');
  await page.evaluate(() => document.getElementById('vv-golpe').click());
  const pos = await page.evaluate(() => { const v = __tc.App.view, c = __tc.Store.scene().cell, cv = document.querySelector('canvas'), r = cv.getBoundingClientRect(); return { x: r.left + (c * 17 - v.x) * v.z, y: r.top + (c * 12 - v.y) * v.z }; });
  await page.mouse.click(pos.x, pos.y); await w(1700);
  await page.screenshot({ path: '/tmp/scr/l391c.png' });
  const gp = await page.evaluate(id => __tc.Store.get('tokens', id).vivo.gp, id);
  ok(gp && gp.x > 0, 'o golpe ficou marcado');
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.slice(0, 5).join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
