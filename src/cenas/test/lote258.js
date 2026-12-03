// (lote 258) O pincel ganhou peças (torres, barraca, lampião, fonte, poço, barco, ponte, cerca), a casa com tamanho e
// porta, o Girar e o chão de Plantação.
const { open } = require('./lib');
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  page.on('pageerror', e => console.log('PERR', e.message));
  await ev(() => { const { Store, PixelMapa } = __tc, sc = Store.scene(), q = 2; const chao = new Uint8Array(sc.cols * q * sc.rows * q).fill(103); Store.tx('px', () => Store.scn({ px: { v: 1, q, W: sc.cols, H: sc.rows, c: PixelMapa.encodar(chao), o: [], n: 1 } })); });
  chk(await ev(() => __tc.PixelPincel.abrir()), 'o pincel abre');
  await w(150);
  const box = await page.locator('#stage canvas').first().boundingBox();
  const pt = await ev(() => { const sc = __tc.Store.scene(), V = __tc.App.view; return { c: sc.cell, z: V.z, x: V.x, y: V.y }; });
  const tela = (cx, cy) => ({ x: box.x + (cx * pt.c - pt.x) * pt.z, y: box.y + (cy * pt.c - pt.y) * pt.z });
  const clica = async (cx, cy) => { const a = tela(cx, cy); await page.mouse.click(a.x, a.y); await w(60); };
  const ed = () => ev(() => __tc.PixelPincel._ed().objs.map(o => o[0]).join(''));
  await page.locator('.pxp .seg-b', { hasText: /^Peça$/ }).click();
  const pecas = [['Torre redonda', 'o'], ['Torre quadrada', 'q'], ['Barraca', 's'], ['Lampião', 'y'], ['Fonte', 'f'], ['Poço', 'f'], ['Barco', 'v'], ['Ponte', 'B'], ['Árvore', 'T']];
  let x = 2;
  for (const [n, k] of pecas) { await page.locator('.pxp .seg-b', { hasText: new RegExp('^' + n + '$') }).click(); await clica(x, 3); x += 2.5; chk((await ed()).endsWith(k), 'a peça ' + n + ' entra'); }
  await page.locator('.pxp .seg-b', { hasText: /^Cerca \(arraste\)$/ }).click();
  let a = tela(2, 7), b = tela(9, 7); await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(b.x, b.y, { steps: 5 }); await page.mouse.up(); await w(80);
  chk((await ed()).endsWith('x'), 'arrastar com Cerca põe a cerca');
  // casa grande virada para o leste
  await page.locator('.pxp .seg-b', { hasText: /^Casa pronta$/ }).click();
  await page.locator('.pxp .seg-b', { hasText: /^Grande$/ }).click();
  await page.locator('.pxp .seg-b', { hasText: /^Leste$/ }).click();
  await clica(6, 11);
  const casa = await ev(() => __tc.PixelPincel._ed().objs.slice(-1)[0]);
  chk(casa[0] === 'h' && casa[3] === 0 && casa[4] === 3.4, 'a casa sai grande e virada para o leste');
  await page.locator('.pxp .seg-b', { hasText: /^Girar$/ }).click();
  await clica(6, 11);
  chk(await ev(() => __tc.PixelPincel._ed().objs.slice(-1)[0][3]) === 90, 'Girar vira a casa 90°');
  // plantação
  await page.locator('.pxp .seg-b', { hasText: /^Chão$/ }).click();
  chk(await page.locator('.pxp-mat[data-m="F"]').count() === 1, 'o chão de Plantação está na lista');
  if (process.env.FOTOS) await page.screenshot({ path: process.env.FOTOS + '/l258.png' });
  await page.locator('#pxp-salvar').click(); await w(150);
  const r = await ev(() => { const px = __tc.Store.scene().px; return { n: px.o.length, cv: !!__tc.PixelMapa.canvasDe(__tc.Store.scene()) }; });
  chk(r.n === 11 && r.cv, 'salva as peças e desenha (' + r.n + ')');
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
