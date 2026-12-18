// (lote 354) Só pixel art: a cena nova em branco nasce em pixel (nome, tamanho, chão) e o pincel abre; J e Q saíram do trilho.
const { open } = require('./lib');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms || 200);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  ok(await page.locator('[data-tool="obj"], #tool-obj').count() === 0 && await page.locator('[data-tool="terrain"], #tool-terrain').count() === 0, 'J e Q fora do trilho');
  ok(!(await ev(() => __tc.Tools.KEYS ? ('j' in __tc.Tools.KEYS || 'q' in __tc.Tools.KEYS) : false)), 'as teclas J e Q não escolhem mais nada');
  await page.locator('#sceneBtn').click(); await w(); await page.locator('.menu [role=menuitem], .menu button', { hasText: /^Nova cena$/ }).first().click(); await w();
  ok(await page.locator('#nc-nome').count() === 1, 'a janela da cena nova abre');
  ok(await page.locator('#nc-chao [data-k="_"].on').count() === 1, '(lote 361) a cena nova vem marcada como Sem fundo (apagada)');
  await page.locator('#nc-nome').fill('Teste pixel');
  await page.locator('#nc-tam [data-k="g"]').click(); await page.locator('#nc-chao [data-k="A"]').click(); 
  await page.locator('.modal .btn.primary').click(); await w(700);
  const sc = await ev(() => { const s = __tc.Store.scene(); return { nome: s.name, cols: s.cols, rows: s.rows, px: s.px ? { W: s.px.W, H: s.px.H, c: s.px.c.slice(0, 1), ok: __tc.PixelMapa.valido(s.px) } : null }; });
  ok(sc.nome === 'Teste pixel' && sc.cols === 50 && sc.rows === 35, 'nome e tamanho grande: ' + JSON.stringify(sc));
  ok(sc.px && sc.px.ok && sc.px.W === 50 && sc.px.H === 35 && sc.px.c === 'A', 'nasce em pixel, com o chão de areia');
  ok(await ev(() => !!(__tc.PixelPincel && __tc.PixelPincel.ativo && __tc.PixelPincel.ativo())), 'o pincel de pixel abriu');
  // (lote 361) sem escolher o chão: a cena nasce apagada (o chão transparente), e o pincel de pixel está lá
  await page.locator('#sceneBtn').click(); await w(); await page.locator('.menu [role=menuitem], .menu button', { hasText: /^Nova cena$/ }).first().click(); await w();
  await page.locator('.modal .btn.primary').click(); await w(700);
  const ap = await ev(() => { const s = __tc.Store.scene(); return { c: s.px && s.px.c.slice(0, 1), ok: !!(s.px && __tc.PixelMapa.valido(s.px)) }; });
  ok(ap.c === '_' && ap.ok, 'sem escolher: nasce apagada');
  console.log((fails ? fails + ' de ' + n + ' falharam' : n + ' verificações passaram') + (errs.length ? ' · ERROS: ' + errs.join(' | ') : ''));
  await t.close(); process.exit(fails ? 1 : 0);
})();
