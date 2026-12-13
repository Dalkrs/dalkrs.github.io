// (lote 327) O pincel do mapa: o pincel redondo e o natural, o balde, o conta-gotas, a linha, o retângulo e o círculo; o
// traço do rio e da estrada; o spray de árvores, juncos, flores, pedras e cogumelos (pôr e tirar).
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 820 }); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  page.on('pageerror', e => console.log('PERR', e.message));
  const F = process.env.FOTOS;
  await ev(() => {
    const { Store, PixelMapa } = __tc, sc = Store.scene(), W = sc.cols, H = sc.rows, q = 2;
    const chao = new Uint8Array(W * q * H * q).fill(103);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) chao[(20 + j) * W * q + 20 + i] = 65;     // uma mancha de areia
    Store.tx('px', () => Store.scn({ px: { v: 1, q, W, H, c: PixelMapa.encodar(chao), o: [['T', 3, 9, 0.9, 0]], n: 1 } }));
    const v = __tc.App.view; v.z = 0.7; v.x = 0; v.y = 0; __tc.Render.request();
  });
  chk(await ev(() => __tc.PixelPincel.abrir()), 'o pincel abre'); await w(200);
  const box = await page.locator('#stage canvas').first().boundingBox();
  const pt = await ev(() => { const sc = __tc.Store.scene(), A = __tc.App; return { c: sc.cell, z: A.view.z, x: A.view.x, y: A.view.y }; });
  const tela = (cx, cy) => ({ x: box.x + (cx * pt.c - pt.x) * pt.z, y: box.y + (cy * pt.c - pt.y) * pt.z });
  const mini = async on => { const m = await page.locator('.pxp.mini').count(); if (!!m !== on) { await page.locator('.pxp-mini').click(); await w(80); } };
  const arrasta = async (pts) => { await mini(true); const a = tela(...pts[0]); await page.mouse.move(a.x, a.y); await page.mouse.down(); for (const p of pts.slice(1)) { const b = tela(...p); await page.mouse.move(b.x, b.y, { steps: 6 }); } await page.mouse.up(); await w(150); await mini(false); };
  const clica = async (cx, cy) => { await mini(true); const a = tela(cx, cy); await page.mouse.click(a.x, a.y); await w(150); await mini(false); };
  const conta = v => ev(v => __tc.PixelPincel._ed().chao.filter(x => x === v).length, v);
  const cod = c => c.charCodeAt(0);
  // os modos aparecem
  if (F) await page.screenshot({ path: F + '/l327-faixa.png' });
  chk(await page.locator('[data-v="natural"]').count() === 1 && await page.locator('[data-v="balde"]').count() === 1, 'os modos do chão (Natural, Balde…) aparecem');
  // balde: enche a areia de lama
  await page.locator('.pxp-mat[data-m="l"]').click(); await page.locator('.pxp-seg [data-v="balde"]').click(); await w(100);
  await clica(11, 11);
  chk(await conta(cod('l')) === 64 && await conta(cod('A')) === 0, 'balde: a mancha de areia virou lama (só ela)');
  // conta-gotas: pega a lama de volta depois de trocar o material
  await page.locator('.pxp-mat[data-m="n"]').click(); await page.locator('.pxp-seg [data-v="gota"]').click(); await w(100);
  await clica(11, 11);
  chk(await ev(() => { const e = __tc.PixelPincel._ed(); return e.mat === 'l' && e.modo === 'pincel'; }), 'conta-gotas: pegou a lama e voltou ao pincel');
  // retângulo e círculo
  await page.locator('.pxp-mat[data-m="k"]').click(); await page.locator('.pxp-seg [data-v="ret"]').click(); await w(100);
  await arrasta([[2.1, 14.1], [5.9, 16.9]]);
  const nk = await conta(cod('k'));
  chk(nk >= 40, 'retângulo: rocha cheia (' + nk + ')');
  await page.locator('.pxp-mat[data-m="n"]').click(); await page.locator('.pxp-seg [data-v="circ"]').click(); await w(100);
  await arrasta([[16, 6], [18, 6]]);
  const nn = await conta(cod('n'));
  chk(nn > 40, 'círculo: neve cheia (' + nn + ')');
  // natural
  await page.locator('.pxp-mat[data-m="S"]').click(); await page.locator('.pxp-seg [data-v="natural"]').click(); await page.locator('[data-v="4"]').first().click(); await w(100);
  await arrasta([[8, 2], [14, 3]]);
  chk(await conta(cod('S')) > 20, 'natural: pintou capim seco com a borda irregular');
  // o traço do rio e da estrada
  await page.locator('.pxp-seg [data-v="tracar"]').click(); await w(150);
  const a0 = await conta(97);
  await arrasta([[1, 9], [4, 10], [8, 9], [12, 11]]);
  const a1 = await conta(97);
  chk(a1 > a0 + 40, 'rio: o traço virou água (' + a0 + ' → ' + a1 + ')');
  chk(await ev(() => !__tc.PixelPincel._ed().objs.some(o => o[0] === 'T' && Math.abs(o[1] - 3) < 0.2 && Math.abs(o[2] - 9) < 0.2)), 'a árvore em cima do rio saiu');
  await page.locator('.pxp-seg [data-v="estrada"]').click(); await w(100);
  const e0 = await conta(101);
  await arrasta([[6, 5], [6, 13]]);
  chk(await conta(101) > e0 + 20 && await conta(97) >= a1 - 2, 'estrada: o traço virou terra batida, sem entrar na água');
  // o spray
  await page.locator('.pxp-seg [data-v="spray"]').click(); await w(150);
  for (const it of ['juncos', 'flores', 'arvore']) {
    await page.locator(`.pxp-seg [data-v="${it}"]`).click(); await w(80);
    await arrasta([[12, 4], [15, 6]]);
  }
  const ob = await ev(() => { const o = __tc.PixelPincel._ed().objs, c = k => o.filter(x => x[0] === k).length; return { J: c('J'), Z: c('Z'), T: c('T') }; });
  chk(ob.J > 0 && ob.Z > 0 && ob.T > 0, 'spray: juncos, flores e árvores ' + JSON.stringify(ob));
  if (F) { await ev(() => { __tc.Render.request(); }); await w(300); await page.screenshot({ path: F + '/l327-pincel.png' }); }
  await page.locator('.pxp-seg button', { hasText: 'Tirar' }).click(); await w(80);
  await arrasta([[12, 4], [15, 6]]);
  chk(await ev(() => __tc.PixelPincel._ed().objs.filter(x => x[0] === 'T').length) < ob.T, 'spray em Tirar: tirou as árvores');
  await page.locator('#pxp-salvar').click(); await w(300);
  chk(await ev(() => __tc.Store.scene().px.o.some(o => o[0] === 'J')), 'salvou com os juncos');
  console.log(`lote327: ${ok} ok, ${fail} falhou`);
  await t.close(); process.exit(fail ? 1 : 0);
})();
