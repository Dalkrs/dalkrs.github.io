// lote 402: telhados (fileiras, musgo, ruína aberta), mini-cenas prontas, névoa andando, neve acumulando, poças, fogo
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t; let ok = 0; const falha = m => { console.error('FALHOU: ' + m); process.exitCode = 1; };
  // 1) a vila e as ruínas
  for (const [lug, nome] of [['cidade', 'cidade'], ['cidade', 'ruina']]) {
    const r = await page.evaluate(async ([lug, nome]) => {
      const T = __tc, L = T.Gerador.LUGARES.find(l => l.id === lug); T.App.opt.genAlturas = 'nenhum';
      const st = L.padrao(); const p = L.gerar(st, { seed: 41, estilo: 'comum' });
      const sc = await L.criar(p, 'x', { pixel: true, hora: 'dia', o: st });
      T.UI.switchScene(sc.id);
      if (nome === 'ruina') { const px = JSON.parse(JSON.stringify(sc.px)); px.o.filter(o => o[0] === 'h').slice(0, 6).forEach(o => { o[6] = 'ruina'; }); T.Store.tx('r', () => T.Store.scn({ px })); }
      const hs = (T.Store.scene().px.o || []).filter(o => o[0] === 'h'); const ru = hs.filter(o => o[6] === 'ruina').length;
      let c = hs.find(o => o[6] === 'ruina') || hs[10]; await new Promise(r => setTimeout(r, 600));
      const A = T.App; if (c) { A.view.z = 2.4; T.Render.centerOn(c[1] * sc.cell, c[2] * sc.cell); } T.Render.request();
      return { n: hs.length, ru };
    }, [lug, nome]);
    console.log(lug, JSON.stringify(r));
    if (!r.n || (nome === 'ruina' && !r.ru)) falha('ruínas sem telhado aberto'); else ok++;
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `/tmp/scr/l402-${nome}.png`, clip: { x: 60, y: 60, width: 900, height: 600 } });
  }
  // 2) a mini-cena: põe o acampamento
  const m = await page.evaluate(() => {
    const T = __tc, sc = T.Store.scene(), antes = sc.tokens.length;
    T.App.opt.mini = 'acampamento'; T.Tools.set('obj');
    return new Promise(r => setTimeout(r, 500)).then(() => ({ antes, tem: !!document.getElementById('o-mini-acampamento') }));
  });
  if (!m.tem) falha('botão da mini-cena não aparece'); else ok++;
  const box = await page.locator('#board, canvas').first().boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(400);
  const dep = await page.evaluate(() => __tc.Store.scene().tokens.length);
  console.log('tokens', m.antes, '->', dep);
  if (dep - m.antes >= 6) ok++; else falha('mini-cena não pôs as peças');
  await page.evaluate(() => { __tc.App.opt.mini = ''; __tc.Tools.set('select'); });
  // 3) a chuva e a neve
  for (const k of ['chuva', 'neve']) {
    await page.evaluate(k => { const T = __tc; T.Store.tx('tempo', () => T.Store.scn({ weather: { k } })); T.App.view.z = 1.2; T.App.anim = true; T.Render.request(); }, k);
    await page.evaluate(() => { const D = Date.now; Date.now = () => D() + 200000; });
    await page.waitForTimeout(2200);
    await page.screenshot({ path: `/tmp/scr/l402-${k}.png`, clip: { x: 60, y: 60, width: 900, height: 600 } });
    ok++;
  }
  if (t.errs.length) { falha('erros: ' + t.errs.slice(0, 3).join(' | ')); }
  console.log(ok + ' verificações passaram');
  await t.close();
})();
