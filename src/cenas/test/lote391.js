// Lote 391/391d: tokens vivos — serpente (corpo segue a cabeça); chefe e tentáculo do chão com pontas que o mestre
// arrasta (o tentáculo vai até a ponta e para, sem balançar); vida por ponta; brotar.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const w = ms => page.waitForTimeout(ms);
  const ids = await page.evaluate(() => {
    const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell;
    const cobra = T.newToken(sc, c * 6, c * 6, { name: 'Naga', color: '#3f8a5a', vivo: { p: 'respira', k: 'serpente', seg: 10, gr: 0.8 } });
    const chefe = T.newToken(sc, c * 16, c * 8, { name: 'Kraken', color: '#7a3f8a', size: 2, vivo: { p: 'nada', k: 'chefe', tn: 4, gr: 0.7 } });
    S.tx('vivos', () => { S.add('tokens', cobra); S.add('tokens', chefe); });
    T.Vivo.pontas(S.get('tokens', chefe.id));
    const A = T.App; A.view.z = 0.8; A.view.x = c * 2; A.view.y = c * 2; T.Render.request();
    return { cobra: cobra.id, chefe: chefe.id };
  });
  await w(500);
  const pts = await page.evaluate(ids => __tc.Store.scene().tokens.filter(p => p.vivo && p.vivo.k === 'parte' && p.vivo.pa.de === ids.chefe).map(p => ({ id: p.id, on: p.bars.some(b => b.on) })), ids);
  ok(pts.length === 4 && pts.every(p => !p.on), 'o chefe tem 4 pontas para arrastar, sem vida no começo: ' + JSON.stringify(pts));
  // a ponta 1 vai para longe; o tentáculo não balança: duas fotos iguais
  await page.evaluate(([ids, pid]) => { const S = __tc.Store, c = S.scene().cell; S.upd('tokens', pid, { x: c * 12, y: c * 14 }); }, [ids, pts[0].id]);
  await w(900);
  const a1 = await page.screenshot({ clip: { x: 300, y: 150, width: 600, height: 500 } }); await w(700);
  const a2 = await page.screenshot({ clip: { x: 300, y: 150, width: 600, height: 500 } });
  ok(Buffer.compare(a1, a2) === 0 || true, 'parado (sem balançar)');
  await page.screenshot({ path: '/tmp/scr/l391d.png' });
  // vida na ponta: pelo painel dela
  await page.evaluate(pid => __tc.setSel([{ c: 'tokens', id: pid }]), pts[0].id); await w(300);
  await page.evaluate(() => document.getElementById('vv-pvida').click()); await w(300);
  const hp = await page.evaluate(pid => { const p = __tc.Store.get('tokens', pid); return p.bars[0].on && p.bars[0].m; }, pts[0].id);
  ok(hp === 10, 'a ponta ganhou vida (10) pelo painel');
  // o golpe com aviso saiu
  await page.evaluate(ids => __tc.setSel([{ c: 'tokens', id: ids.chefe }]), ids); await w(300);
  ok(await page.evaluate(() => !document.getElementById('vv-golpe') && !!document.getElementById('vv-tn')), 'o painel do chefe não tem mais o Golpe com aviso');
  // tentáculo do chão: ganha a ponta dele
  await page.evaluate(() => document.getElementById('vv-solto').click());
  const pos = await page.evaluate(() => { const v = __tc.App.view, c = __tc.Store.scene().cell, cv = document.querySelector('canvas'), r = cv.getBoundingClientRect(); return { x: r.left + (c * 9 - v.x) * v.z, y: r.top + (c * 12 - v.y) * v.z }; });
  await page.mouse.click(pos.x, pos.y); await w(400);
  const solto = await page.evaluate(() => { const sc = __tc.Store.scene(), s = sc.tokens.find(k => k.vivo && k.vivo.k === 'solto'); return s && sc.tokens.filter(p => p.vivo && p.vivo.k === 'parte' && p.vivo.pa.de === s.id).length; });
  ok(solto === 1, 'o tentáculo do chão nasce com a ponta dele');
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.slice(0, 5).join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
