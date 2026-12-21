// lote 405: a luz viva — poças de luz por hora e clima, janelas, sombras, reflexo na água, lua, poeira e contorno
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t; let ok = 0; const falha = m => { console.error('FALHOU: ' + m); process.exitCode = 1; };
  const prep = async tone => page.evaluate(async tone => {
    const T = __tc, L = T.Gerador.LUGARES.find(l => l.id === 'vila'); T.App.opt.genAlturas = 'nenhum';
    const st = L.padrao(); const p = L.gerar(st, { seed: 41, estilo: 'comum' });
    const sc = await L.criar(p, 'x', { pixel: true, hora: tone, o: st }); T.UI.switchScene(sc.id);
    await new Promise(r => setTimeout(r, 400));
    const s2 = T.Store.scene(), alvo = [3, 4];
    T.Store.tx('luz', () => {
      T.Store.add('tokens', Object.assign(T.Props.novo(s2, 'fogueira', alvo[0] * s2.cell, alvo[1] * s2.cell, 1, false), { id: 'fog1' }));
      T.Store.add('tokens', Object.assign(T.Props.novo(s2, 'posteLampiao', (alvo[0] - 2) * s2.cell, (alvo[1] + 3) * s2.cell, 1, false), { id: 'lamp1' }));
      const tk = T.Props.novo(s2, 'barril', (alvo[0] - 1) * s2.cell, (alvo[1] + 1) * s2.cell, 1, false); delete tk.prop; tk.name = 'Dain'; tk.id = 'dain'; tk.color = '#7a5cff'; T.Store.add('tokens', tk);
      T.Store.add('tokens', Object.assign(T.Props.novo(s2, 'caixote', (alvo[0] + 1.5) * s2.cell, (alvo[1] + 0.5) * s2.cell, 1, false), { id: 'cx1' }));
    });
    T.App.anim = true; T.App.view.z = 1.1; T.Render.centerOn((alvo[0] + 3) * sc.cell, (alvo[1] + 2) * sc.cell); T.Render.request();
    return true;
  }, tone);
  for (const tone of ['dia', 'entardecer', 'noite', 'breu']) {
    await prep(tone); await page.waitForTimeout(1500);
    await page.screenshot({ path: `/tmp/scr/l405-${tone}.png`, clip: { x: 60, y: 60, width: 900, height: 600 } }); ok++;
  }
  for (const k of ['chuva', 'neve']) {
    await page.evaluate(k => { const T = __tc; T.Store.tx('c', () => T.Store.scn({ weather: { k, pow: 0.7 } })); }, k);
    await page.waitForTimeout(400); await page.evaluate(() => { const D = Date.now; Date.now = () => D() + 200000; });
    await page.waitForTimeout(1500); await page.screenshot({ path: `/tmp/scr/l405-noite-${k}.png`, clip: { x: 60, y: 60, width: 900, height: 600 } }); ok++;
  }
  const errs = t.errs.filter(e => !/willReadFrequently/.test(e)); if (errs.length) falha('erros: ' + errs.slice(0, 3).join(' | '));
  console.log(ok + ' verificações passaram'); await t.close();
})();
