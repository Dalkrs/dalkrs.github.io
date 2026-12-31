// Lote 542: o tiro é só o tiro: nada de baque ou tambor depois, nem quando a pessoa cai.
const { start, checker } = require('./lib'), { ok, end } = checker();
(async () => {
  const t = await start(), d = await t.device({ name: 'tiro', w: 1366, h: 768, seed: { 'tinycats-tour': '1' } }), P = d.page;
  await P.goto(t.base + 'cenas/?debug&fora', { waitUntil: 'load' }); await P.waitForFunction(() => window.__tc && __tc.Store.scene()); await P.mouse.click(600, 400);
  const sons = (an, cai) => P.evaluate(async ([an, cai]) => { const n = Sons.log.length, tk = Store.scene().tokens.find(x => !x.prop); Render.fxHab ? 0 : 0; Sons.fx({ x0: 100, y0: 100, x1: 300, y1: 100, r: 0, c: '#fff', an, cr: 0, tk: tk.id, t0: performance.now() }, 160); if (cai) Ataque.abatido(tk.id); await new Promise(r => setTimeout(r, 300)); return Sons.log.slice(n).map(x => x[0]); }, [an, cai]);
  let s = await sons('corte', true); ok(s.includes('lamina') && s.includes('tambor'), 'a espada continua como era: ' + s); s = await sons('bala', false); ok(s.join() === 'tiro', 'o tiro sozinho: ' + s); s = await sons('bala', true); ok(s.join() === 'tiro', 'o tiro que derruba: ' + s);
  end(); process.exit(process.exitCode || 0);
})().catch(e => { console.error(e); process.exit(1); });
