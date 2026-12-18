// (lote 362) O pincel de pixel sempre à mão: o botão no trilho (nos dois modos, em qualquer cena), a tecla Q,
// e na cena antiga (sem pixel) ele começa uma pintura apagada por cima, sem perder o que estava.
const { open } = require('./lib');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms || 250);
  const antes = await ev(() => { const s = __tc.Store.scene(); return { px: !!s.px, bg: JSON.stringify(s.bg), toks: s.tokens.length }; });
  ok(!antes.px, 'a cena de exemplo é antiga (sem pixel)');
  ok(await page.locator('#tool-pxpincel').count() === 1, 'o botão Pincel aparece na cena antiga');
  await page.locator('#modoMestrando, button:has-text("Mestrando")').first().click().catch(() => {}); await w();
  ok(await page.locator('#tool-pxpincel').count() === 1, 'o botão Pincel continua no modo Mestrando');
  await page.mouse.move(600, 400); await page.keyboard.press('q'); await w(600);
  const dep = await ev(() => { const s = __tc.Store.scene(); return { px: s.px ? s.px.c.slice(0, 1) : null, ativo: __tc.PixelPincel.ativo(), bg: JSON.stringify(s.bg), toks: s.tokens.length }; });
  ok(dep.px === '_' && dep.ativo, 'a tecla Q abre o pincel e a cena ganha a pintura apagada');
  ok(dep.bg === antes.bg && dep.toks === antes.toks, 'o que estava na cena continua');
  await page.keyboard.press('Escape'); await w(300);
  await ev(() => { if (__tc.PixelPincel.ativo()) __tc.PixelPincel.sair(); }); await w(200);
  await page.keyboard.press('q'); await w(400);
  ok(await ev(() => __tc.PixelPincel.ativo()), 'Q abre de novo');
  console.log(fails ? fails + ' de ' + n + ' falharam' : n + ' verificações passaram'); { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) console.log('ERROS:', er.join(' | ')); }
  await t.close(); process.exit(fails ? 1 : 0);
})();
