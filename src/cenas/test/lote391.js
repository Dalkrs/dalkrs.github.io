// Lote 391: tokens vivos — serpente (corpo segue a cabeça), chefe com tentáculos (com vida), tentáculo do chão,
// brotar, golpe com aviso, tremer ao apanhar.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const w = ms => page.waitForTimeout(ms);
  const ids = await page.evaluate(() => {
    const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell;
    const cobra = T.newToken(sc, c * 6, c * 6, { name: 'Naga', color: '#3f8a5a', vivo: { p: 'respira', k: 'serpente', seg: 10, gr: 0.8 } });
    const chefe = T.newToken(sc, c * 16, c * 8, { name: 'Kraken', color: '#7a3f8a', size: 2, vivo: { p: 'balanca', k: 'chefe', tn: 5, tl: 3, gr: 0.7 } });
    chefe.bars = chefe.bars.map((b, j) => j === 0 ? Object.assign({}, b, { v: 100, m: 100, on: true }) : b);
    S.tx('vivos', () => { S.add('tokens', cobra); S.add('tokens', chefe); });
    const A = T.App; A.view.z = 0.8; A.view.x = c * 2; A.view.y = c * 2; T.Render.request();
    return { cobra: cobra.id, chefe: chefe.id };
  });
  await w(600);
  const norm = await page.evaluate(ids => { const k = __tc.Store.get('tokens', ids.chefe); return k.vivo; }, ids);
  ok(norm && norm.k === 'chefe' && norm.tn === 5, 'o token vivo guarda o tipo e os tentáculos: ' + JSON.stringify(norm));
  // a cobra anda: o corpo segue
  await page.evaluate(ids => { const S = __tc.Store, c = S.scene().cell; for (let i = 1; i <= 6; i++) setTimeout(() => { S.upd('tokens', ids.cobra, { x: c * (6 + i), y: c * (6 - i * 0.5) }); __tc.Render.request(); }, i * 120); }, ids);
  await w(1100);
  // tentáculos com vida
  await page.evaluate(ids => { const S = __tc.Store, t = S.get('tokens', ids.chefe); S.upd('tokens', t.id, { vivo: Object.assign({}, t.vivo, { tv: true }) }); __tc.Vivo.partes(S.get('tokens', ids.chefe), 12); }, ids);
  await w(200);
  const partes = await page.evaluate(ids => __tc.Store.scene().tokens.filter(p => p.vivo && p.vivo.k === 'parte' && p.vivo.pa.de === ids.chefe).length, ids);
  ok(partes === 5, 'com vida, cada tentáculo virou uma ponta com barra: ' + partes);
  // golpe com aviso: pelo painel do chefe, mirando no mapa
  await page.evaluate(ids => { __tc.setSel([{ c: 'tokens', id: ids.chefe }]); }, ids); await w(300);
  const temSec = await page.evaluate(() => !!document.getElementById('vv-golpe'));
  ok(temSec, 'o painel do chefe tem o "Golpe com aviso…"');
  await page.evaluate(() => document.getElementById('vv-golpe').click()); await w(100);
  const pos = await page.evaluate(() => { const v = __tc.App.view, c = __tc.Store.scene().cell, cv = document.querySelector('canvas'), r = cv.getBoundingClientRect(); return { x: r.left + (c * 12 - v.x) * v.z, y: r.top + (c * 13 - v.y) * v.z }; });
  await page.mouse.click(pos.x, pos.y); await w(700);
  const gp = await page.evaluate(ids => __tc.Store.get('tokens', ids.chefe).vivo.gp, ids);
  ok(gp && gp.x > 0, 'o clique no mapa marcou o golpe: ' + JSON.stringify(gp));
  await page.screenshot({ path: '/tmp/scr/l391-aviso.png' });
  await w(1100);
  await page.screenshot({ path: '/tmp/scr/l391-golpe.png' });
  // tremer ao apanhar e brotar
  await page.evaluate(ids => { const S = __tc.Store, t = S.get('tokens', ids.chefe); S.upd('tokens', t.id, { bars: t.bars.map((b, j) => j === 0 ? Object.assign({}, b, { v: 80 }) : b) }); __tc.Vivo.brotar(S.get('tokens', ids.cobra), 'racha'); }, ids);
  await w(1300);
  await page.screenshot({ path: '/tmp/scr/l391-brotar.png' });
  ok(await page.evaluate(() => __tc.Vivo.animando(__tc.Store.scene())), 'a cena fica animando com os tokens vivos');
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.slice(0, 5).join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
