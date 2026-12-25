// (lote 459) A cratera que encosta na água (ou na lava) enche: passa de uma para a outra, a longe fica seca, e o Restaurar tira.
const { open } = require('./lib');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t, ev = (f, a) => page.evaluate(f, a), w = ms => page.waitForTimeout(ms || 250);
  const foto = x => (process.env.FOTOS ? page.screenshot({ path: process.env.FOTOS + '/l459b-' + x + '.png' }) : 0), errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await ev(() => { const T = __tc, sc = T.Store.scene(), c = sc.cell, W = 28, H = 16, ch = new Uint8Array(W * H * 4).fill(103); for (let y = 0; y < H * 2; y++) { for (let x = 16; x < 20; x++) ch[y * 56 + x] = 97; for (let x = 44; x < 48; x++) ch[y * 56 + x] = 76; }
    for (const k of ['tokens', 'walls', 'shapes', 'effects', 'lights']) sc[k] = []; sc.turn = { on: false, round: 1, cur: null, list: [] }; sc.cols = W; sc.rows = H; sc.px = { W, H, q: 2, v: 1, n: 7, c: T.PixelMapa.encodar(ch), o: [['T', 11, 3.4, 1.1, 0]], bio: 'campo' };
    T.Tools.set('select'); T.App.view.z = 0.62; T.Render.centerOn(13 * c, 8 * c); T.Render.request(); }); await w(900);
  const abre = l => ev(l => { const T = __tc, sc = T.Store.scene(), c = sc.cell; T.Marcas.aplicar(sc, l.map(([m, x, y, r]) => [m, x * c, y * c, r * c]), 'x'); }, l);
  const em = (x, y) => ev(([x, y]) => { const T = __tc, sc = T.Store.scene(), e = T.MarcasArte.alagado(sc); if (!e) return ''; const i = Math.floor(x * e.U) - e.x0, j = Math.floor(y * e.U) - e.y0; return i < 0 || j < 0 || i >= e.W || j >= e.H ? '' : e.liq[j * e.W + i] ? String.fromCharCode(e.liq[j * e.W + i]) : ''; }, [x, y]);
  ok(await em(9, 8) === '', 'nada antes'); await abre([['cratera', 5.5, 13, 1.2]]); await w(300); ok(await em(5.5, 13) === '', 'a cratera longe fica seca');
  await abre([['cratera', 9.5, 8, 2]]); await w(500); await foto('enchendo'); await w(2200); await foto('cheia'); ok(await em(10.5, 8) === 'a' && await em(9.2, 8) === '', 'a cratera no rio enche: ' + await em(10.5, 8));
  await abre([['cratera', 12.6, 8.4, 1.6]]); await w(2600); ok(await em(13, 8.4) === 'a', 'passa para a cratera vizinha'); ok(await em(5.5, 13) === '', 'a de longe segue seca');
  await abre([['cratera', 21.4, 6, 1.6]]); await w(2600); ok(await em(20.8, 6) === 'L', 'a lava também: ' + await em(20.8, 6)); await foto('lava');
  await abre([['gelo', 12.6, 8.4, 1]]); await w(400); ok(await ev(() => __tc.MarcasArte.alagado(__tc.Store.scene()).feito) === 1e6, 'outra marca não faz a água sumir'); await foto('gelo');
  const ms = await ev(() => { const T = __tc, t0 = performance.now(); T.MarcasArte.alagado(T.Store.scene()); return performance.now() - t0; }); ok(ms < 3, 'guardado: ' + ms);
  await ev(() => __tc.Marcas.restaurar(__tc.Store.scene())); await w(500); ok(await em(10.5, 8) === '', 'o restaurar esvazia');
  ok(!errs.length, 'erros: ' + errs.slice(0, 3).join(' | ')); console.log(fails ? fails + ' falharam de ' + n : 'tudo certo (' + n + ')'); await t.close?.(); process.exit(fails ? 1 : 0);
})();
