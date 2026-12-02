// (lote 263) As cidades grandes editáveis: o plano com o chão "Como era" ('_') deixa ver a imagem de baixo; o pincel pinta
// por cima, põe peças e pode voltar ao "Como era".
const { open } = require('./lib');
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  page.on('pageerror', e => console.log('PERR', e.message));
  await ev(() => { const { Store } = __tc, sc = Store.scene(), q = 2; Store.tx('px', () => Store.scn({ px: { v: 1, q, W: sc.cols, H: sc.rows, c: '_' + (sc.cols * q * sc.rows * q), o: [['h', 5, 5, 90, 2.6, 3.2, 'barro']], n: 1 } })); });
  const alfa = (x, y) => ev(([x, y]) => { const cv = __tc.PixelMapa.canvasDe(__tc.Store.scene()); return cv.getContext('2d').getImageData(x, y, 1, 1).data[3]; }, [x, y]);
  chk(await ev(() => __tc.PixelMapa.valido(__tc.Store.scene().px)), 'o plano "Como era" é válido');
  chk(await alfa(28, 76) === 0, 'o chão "Como era" fica transparente (a imagem aparece)');
  chk(await alfa(40, 40) === 255, 'a casa por cima aparece');
  chk(await ev(() => __tc.PixelPincel.abrir()), 'o pincel abre');
  chk(await page.locator('.pxp-mat[data-m="_"]').count() === 1, 'o pincel tem o "Como era"');
  await page.locator('.pxp-mat[data-m="a"]').click();
  const box = await page.locator('#stage canvas').first().boundingBox();
  const pt = await ev(() => { const sc = __tc.Store.scene(), V = __tc.App.view; return { c: sc.cell, z: V.z, x: V.x, y: V.y }; });
  const a = { x: box.x + (3.5 * pt.c - pt.x) * pt.z, y: box.y + (9.5 * pt.c - pt.y) * pt.z };
  await page.mouse.click(a.x, a.y); await w(150);
  await page.locator('#pxp-salvar').click(); await w(150);
  const na = await ev(() => __tc.PixelMapa.decodar(__tc.Store.scene().px).filter(v => v === 97).length); console.log('agua', na, await alfa(28, 76), await alfa(27, 75));
  chk(na > 0 && (await alfa(28, 76) === 255 || await alfa(27, 75) === 255), 'pintar água por cima cobre a imagem');
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
