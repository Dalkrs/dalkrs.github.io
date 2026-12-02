// (lote 259) Estações e noite no mapa em pixel: o pincel escolhe a estação e Dia/Noite e salva no plano; o desenho muda.
const { open } = require('./lib');
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  page.on('pageerror', e => console.log('PERR', e.message));
  await ev(() => { const { Store, PixelMapa } = __tc, sc = Store.scene(), q = 2; const chao = new Uint8Array(sc.cols * q * sc.rows * q).fill(103); Store.tx('px', () => Store.scn({ px: { v: 1, q, W: sc.cols, H: sc.rows, c: PixelMapa.encodar(chao), o: [['h', 5, 5, 90, 2.6, 3.2, 'barro'], ['y', 8, 8]], n: 1 } })); });
  const cor = () => ev(() => { const cv = __tc.PixelMapa.canvasDe(__tc.Store.scene()), d = cv.getContext('2d').getImageData(8, 8, 1, 1).data; return [d[0], d[1], d[2]]; });
  const verao = await cor();
  chk(await ev(() => __tc.PixelPincel.abrir()), 'o pincel abre');
  await page.locator('.pxp .seg-b', { hasText: /^Inverno$/ }).click(); await w(100);
  await page.locator('.pxp .seg-b', { hasText: /^Noite$/ }).click(); await w(100);
  await page.locator('#pxp-salvar').click(); await w(150);
  const px = await ev(() => __tc.Store.scene().px);
  chk(px.est === 'inverno' && px.noite === 1, 'salva a estação e a noite no plano');
  const inv = await cor();
  chk(inv[0] > verao[0] + 30, 'no inverno a grama fica branca (' + verao + ' → ' + inv + ')');
  // o gerador: a estação do lugar vai para o plano
  const r = await ev(async () => { const L = __tc.Gerador.LUGARES.find(l => l.id === 'tribo'), st = L.padrao(); st.estacao = 'outono'; const pl = L.gerar(st, { seed: 2, estilo: 'comum' }); const sc = await L.criar(pl, 'Tribo outono', { pixel: true, hora: 'noite' }); return { est: sc.px && sc.px.est, noite: sc.px && sc.px.noite, pe: pl.estacao }; });
  console.log(JSON.stringify(r));
  chk(r.noite === 1, 'gerar à noite acende o mapa em pixel');
  chk(!r.pe || r.est === String(r.pe).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase() || String(r.pe).toLowerCase().startsWith('ver'), 'a estação do gerador vai para o plano');
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
