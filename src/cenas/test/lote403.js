// lote 403: telhado por cima das casas abertas (some quando um token de jogador entra) e o fogo que derrete a neve
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t; let ok = 0; const falha = m => { console.error('FALHOU: ' + m); process.exitCode = 1; };
  const r = await page.evaluate(async () => {
    const T = __tc, L = T.Gerador.LUGARES.find(l => l.id === 'vila'); T.App.opt.genAlturas = 'nenhum';
    const st = L.padrao(); const p = L.gerar(st, { seed: 41, estilo: 'comum' });
    const sc = await L.criar(p, 'x', { pixel: true, hora: 'dia', o: st }); T.UI.switchScene(sc.id);
    await new Promise(r => setTimeout(r, 600));
    const cv = T.PixelMapa.canvasDe(T.Store.scene());
    const k = p.casas[0];
    return { casas: p.casas.length, tetos: (cv._tetos || []).length, k: { x: k.x, y: k.y, w: k.w, h: k.h } };
  });
  console.log(JSON.stringify(r));
  if (r.tetos >= r.casas) ok++; else falha('faltam telhados nas casas abertas');
  // o jogador, de fora: vê o telhado; um token dele entra: o telhado daquela casa some
  const cor = async () => page.evaluate(k => { const T = __tc, sc = T.Store.scene(), cv = document.getElementById('cv'), [sx, sy] = T.Render.toScreen((k.x + k.w / 2) * sc.cell, (k.y + 0.7) * sc.cell), d = cv.getContext('2d').getImageData(sx * devicePixelRatio | 0, sy * devicePixelRatio | 0, 1, 1).data; return [d[0], d[1], d[2]]; }, r.k);
  await page.evaluate(k => { const T = __tc, sc = T.Store.scene(); const tk = T.Props.novo(sc, 'barril', (k.x - 1) * sc.cell, (k.y + k.h + 1) * sc.cell, 1, false); delete tk.prop; tk.name = 'Dain'; tk.owner = '*'; tk.id = 'dain1'; tk.vis = { on: true, range: 0 };
    T.Store.tx('dain', () => T.Store.add('tokens', tk)); T.App.viewer = 'player'; T.App.view.z = 1.4; T.Render.centerOn((k.x + k.w / 2) * sc.cell, (k.y + k.h / 2) * sc.cell); T.Render.request(); }, r.k);
  await page.waitForTimeout(1200); const c1 = await cor(); await page.screenshot({ path: '/tmp/scr/l403-fora.png', clip: { x: 60, y: 60, width: 900, height: 600 } });
  await page.evaluate(k => { const T = __tc, sc = T.Store.scene(); T.Store.tx('entra', () => T.Store.upd('tokens', 'dain1', { x: (k.x + 1) * sc.cell, y: (k.y + 2) * sc.cell })); T.Render.request(); }, r.k);
  await page.waitForTimeout(1200); const c2 = await cor(); await page.screenshot({ path: '/tmp/scr/l403-dentro.png', clip: { x: 60, y: 60, width: 900, height: 600 } });
  console.log('cor', c1, c2);
  if (c1.join() !== c2.join()) ok++; else falha('o telhado não sumiu quando o token entrou');
  // neve e fogueira (o mestre)
  await page.evaluate(k => { const T = __tc, sc = T.Store.scene(); T.App.viewer = 'gm'; T.Store.tx('neve', () => { T.Store.scn({ weather: { k: 'neve' } }); T.Store.add('tokens', T.Props.novo(sc, 'fogueira', (k.x - 3) * sc.cell, (k.y + 5) * sc.cell, 1, false)); }); T.App.anim = true; T.Render.request(); }, r.k);
  await page.waitForTimeout(400); await page.evaluate(() => { const D = Date.now; Date.now = () => D() + 400000; __tc.Render.request(); });
  await page.waitForTimeout(2500); await page.screenshot({ path: '/tmp/scr/l403-neve.png', clip: { x: 60, y: 60, width: 900, height: 600 } }); ok++;
  const errs = t.errs.filter(e => !/willReadFrequently/.test(e)); if (errs.length) falha('erros: ' + errs.slice(0, 3).join(' | '));
  console.log(ok + ' verificações passaram'); await t.close();
})();
