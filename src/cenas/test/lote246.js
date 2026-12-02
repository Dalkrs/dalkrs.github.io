// (lote 246) As animações das habilidades: todas desenham sem erro (e ficam um tempo na tela).
const { open } = require('./lib');
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  const erros = []; page.on('pageerror', e => erros.push(e.message));
  const ans = ['tiro', 'flecha', 'faca', 'bola', 'pedra', 'raio', 'corte', 'estocada', 'impacto', 'garra', 'explosao', 'onda', 'chuva', 'nevoa', 'raioceu', 'cura', 'escudo', 'aura'];
  for (const [i, an] of ans.entries()) {
    await ev(([an, i]) => { const { App, Store, Render } = __tc, sc = Store.scene(), c = sc.cell, x0 = c * (2 + (i % 6) * 3), y0 = c * (2 + Math.floor(i / 6) * 4);
      App.habFx.push({ x0, y0, x1: x0 + c * 2, y1: y0 + c, r: 2, c: '#f08a3c', an, t0: performance.now(), seed: 1 }); Render.request(); }, [an, i]);
  }
  await w(350);
  if (process.env.FOTOS) await page.screenshot({ path: process.env.FOTOS + '/l246-anims.png' });
  await w(1400);
  chk(!erros.length, 'as 18 animações desenham sem erro: ' + erros.slice(0, 3).join(' | '));
  chk((await ev(() => __tc.App.habFx.length)) === 0, 'e saem sozinhas');
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
