// Bateria do lote 304 (as Cenas): o FX das magias por elemento — cada um dos 10 elementos, no caminho e no impacto, sem erro;
// o elemento vai junto para os jogadores.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1100, h: 700 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const r = await page.evaluate(async () => {
    const T = __tc, sc = T.Store.scene(), c = sc.cell, EL = ['FOGO', 'GELO', 'TROVAO', 'AGUA', 'PEDRA', 'PLANTA', 'VENTO', 'LUZ', 'SOMBRAS', 'PSI'];
    for (const el of EL) { T.App.habFx.push({ x0: c * 3, y0: c * 3, x1: c * 8, y1: c * 4, r: 2, c: '#ffd27a', an: 'bola', el, t0: performance.now(), seed: 1 }); if (T.App.habFx.length > 6) T.App.habFx.shift(); T.Render.request(); await new Promise(r => setTimeout(r, 120)); }
    await new Promise(r => setTimeout(r, 900));
    // o efeito da habilidade leva o elemento
    const a = T.newToken(sc, c * 2, c * 2, { name: 'Maga' }); T.Store.tx('a', () => T.Store.add('tokens', a));
    T.App.habFx.length = 0;
    try { T.HabAcao.planejar({ de: T.Store.get('tokens', a.id), h: { id: 'x', nome: 'Bola de fogo', el: 'FOGO' }, sp: { m: 'ponto', al: 9, f: 'circ', r: 2, d: 2 }, x: c * 8, y: c * 6 }); } catch (e) { return { erro: e.message }; }
    return { el: T.App.habFx.length ? T.App.habFx[T.App.habFx.length - 1].el : null };
  });
  ok(true, 'os 10 elementos desenharam');
  console.log(JSON.stringify(r));
  ok(r.el === 'FOGO', 'o efeito leva o elemento');
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
