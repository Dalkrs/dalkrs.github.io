// Bateria do lote 419 (as Cenas): o atalho do chefe (Shift+C) — no vazio, cria o token do chefe (grande, 200 de Vida,
// escondido) e abre o Montar o chefe; sobre um token, ele vira o chefe.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  await page.evaluate(() => { const S = __tc.Store; S.tx('limpa', () => { for (const k of S.scene().tokens.filter(x => !x.prop)) S.del('tokens', k.id); }); });
  await page.mouse.move(500, 400); await page.waitForTimeout(150);
  await page.keyboard.press('Shift+C'); await page.waitForTimeout(500);
  const c1 = await page.evaluate(() => { const k = __tc.Store.scene().tokens.find(x => x.chefe); return k && { name: k.name, size: k.size, hidden: k.hidden, vida: __tc.barraDaVida(k.bars).m, sel: __tc.App.sel.some(s => s.id === k.id) }; });
  ok(c1 && c1.size === 2 && c1.hidden && c1.vida === 200 && c1.sel, 'Shift+C no vazio: o chefe nasce (tamanho 2, 200 de Vida, escondido, selecionado): ' + JSON.stringify(c1));
  ok(await page.locator('#cmEd').count() === 1, 'o Montar o chefe abre');
  await page.screenshot({ path: '/tmp/scr/chefe-atalho.png' });
  await page.locator('#cme-vida input, [id^="cme-vida"] input').first().fill('350').catch(() => {});
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  // sobre um token: ele vira chefe
  const box = await page.evaluate(() => { const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell, k = T.newToken(sc, c * 4, c * 4, { name: 'Ogro' }); S.tx('a', () => S.add('tokens', k)); return k.id; });
  const pos = await page.evaluate(id => { const T = __tc, k = T.Store.get('tokens', id), sc = T.Store.scene(), v = T.App.view, cv = document.getElementById('cv').getBoundingClientRect(); return [cv.left + (k.x + sc.cell / 2) * v.z + v.x, cv.top + (k.y + sc.cell / 2) * v.z + v.y]; }, box);
  await page.evaluate(id => { const T = __tc, k = T.Store.get('tokens', id), c = T.Store.scene().cell; Object.assign(T.App.mouse, { x: k.x + c / 2, y: k.y + c / 2, inside: true }); }, box);
  console.log(await page.evaluate(id => { const T = __tc, k = T.Store.get('tokens', id); return JSON.stringify({ m: T.App.mouse, k: [k.x, k.y], modal: !!document.querySelector('.modal') }); }, box));
  await page.keyboard.press('Shift+C'); await page.waitForTimeout(500);
  ok(await page.evaluate(id => !!__tc.Store.get('tokens', id).chefe, box), 'Shift+C em cima do Ogro: ele vira chefe');
  ok(await page.evaluate(() => __tc.Store.scene().tokens.filter(x => x.chefe).length === 2), 'sem token novo');
  { const er = t.errs.filter(x => !/\[warning\]|willReadFrequently/.test(x)); if (er.length) { fails += er.length; console.log(er.slice(0, 5).join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
