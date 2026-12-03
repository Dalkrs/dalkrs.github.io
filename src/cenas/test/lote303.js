// Bateria do lote 303 (as Cenas): o mapa vivo — capim, beira da água, correnteza; o token na água e o que anda deixa pegadas;
// desenha sem erro e rápido.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const r = await page.evaluate(async () => {
    const T = __tc, L = T.Gerador.LUGARES.find(l => l.id === 'regiao'), p = L.gerar(L.padrao(), { seed: 7, estilo: 'comum' });
    const sc = await L.criar(p, 'vida', { pixel: true, hora: 'dia' }); T.UI.switchScene(sc.id);
    const s2 = T.Store.S.scenes[sc.id], c = s2.cell, a = T.newToken(s2, c * 6, c * 6, { name: 'Dain' });
    T.Store.tx('t', () => T.Store.add('tokens', a));
    const v = T.App.view; v.z = 1.3; v.x = c; v.y = c * 2; T.Render.request();
    await new Promise(r => setTimeout(r, 300));
    for (let i = 1; i <= 4; i++) { T.Store.tx('m', () => T.Store.upd('tokens', a.id, { x: c * (6 + i), y: c * 6 })); await new Promise(r => setTimeout(r, 60)); }
    const f = T.PixelMapa.canvasDe(s2)._fx, st = T.Render.stats, ms = [];
    for (let i = 0; i < 15; i++) { await new Promise(r => requestAnimationFrame(r)); ms.push(st.ms); }
    return { tufos: f.tufos.length / 3, margem: f.margem.length / 4, fluxo: f.fluxo.length / 4, ms: ms.reduce((x, y) => x + y, 0) / ms.length };
  });
  console.log(JSON.stringify(r));
  ok(r.tufos > 500 && r.margem > 30 && r.fluxo > 20, 'capim, beira e correnteza');
  ok(r.ms < 40, 'o quadro desenha rápido (' + r.ms.toFixed(1) + ' ms)');
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
