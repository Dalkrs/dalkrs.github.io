// (lote 352) Quem joga apaga os próprios rabiscos: o botão "Apagar os meus desenhos (N)", destacado, nas opções do lápis.
const { open } = require('./lib');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms || 150);
  await ev(() => { localStorage.removeItem('tinycats:cenas:rabiscos'); localStorage.removeItem('tinycats:cenas:lapis'); __tc.UI.setViewer('p1'); }); await w(300);
  const cv = await page.locator('canvas#cv, #stage canvas, canvas').first().boundingBox(); const meio = { x: cv.x + cv.width / 2, y: cv.y + cv.height / 2 };
  await page.mouse.move(meio.x, meio.y); await page.keyboard.press('s'); await w(200);
  ok(await ev(() => __tc.App.tool) === 'lapis', 'o jogador tem o lápis');
  ok(await page.locator('#o-lp-meus').count() === 1 && await page.locator('#o-lp-meus').isDisabled(), 'o botão aparece (apagado, sem desenho)');
  await page.locator('#o-lpm .seg-b', { hasText: 'Fica até limpar' }).click(); await w();
  for (const dx of [-150, 50]) { await page.mouse.move(meio.x + dx, meio.y); await page.mouse.down(); for (let i = 1; i <= 8; i++) await page.mouse.move(meio.x + dx + i * 12, meio.y + (i % 2) * 10); await page.mouse.up(); await w(); }
  const txt = await page.locator('#o-lp-meus').innerText();
  ok(/Apagar os meus desenhos \(2\)/.test(txt) && !(await page.locator('#o-lp-meus').isDisabled()), 'o botão mostra quantos: ' + txt);
  ok(await page.locator('#o-lp-todos').count() === 0, 'o "de todos" não aparece para o jogador');
  await page.locator('#o-lp-meus').click(); await w(250);
  ok(await ev(() => __tc.Lapis.quantosMeus(__tc.Store.scene().id)) === 0, 'apagou os rabiscos do jogador');
  console.log(fails ? fails + ' de ' + n + ' falharam' : n + ' verificações passaram');
  await t.close(); process.exit(fails ? 1 : 0);
})();
