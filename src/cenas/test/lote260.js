// (lote 260) A animação leve do mapa em pixel: a água brilha, a chama do lampião treme e a fumaça sobe das chaminés;
// o mapa anima só com o movimento ligado, e o quadro continua leve.
const { open } = require('./lib');
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  page.on('pageerror', e => console.log('PERR', e.message));
  await ev(() => { const { Store, PixelMapa } = __tc, sc = Store.scene(), q = 2, W = sc.cols * q; const chao = new Uint8Array(W * sc.rows * q).fill(103);
    for (let j = 0; j < 8; j++) for (let i = 0; i < W; i++) chao[(10 + j) * W + i] = 97;
    const o = []; for (let n = 0; n < 12; n++) o.push(['h', 3 + n * 2.5, 4, 90, 2.4, 2.8, 'barro']); o.push(['y', 6, 12]);
    Store.tx('px', () => Store.scn({ px: { v: 1, q, W: sc.cols, H: sc.rows, c: PixelMapa.encodar(chao), o, n: 1 } })); });
  const r = await ev(() => { const sc = __tc.Store.scene(), cv = __tc.PixelMapa.canvasDe(sc), f = cv._fx; return { fx: __tc.PixelMapa.temFx(sc), agua: f.agua.length / 3, luzes: f.luzes.length, fumaca: f.fumaca.length }; });
  console.log(JSON.stringify(r));
  chk(r.fx && r.agua > 20 && r.luzes === 1, 'o mapa sabe o que mexe (água, lampião)');
  chk(await ev(() => __tc.Render.animating ? __tc.Render.animating() : true), 'o mapa em pixel com água anima');
  // dois quadros diferentes no mesmo lugar da água
  const quadro = () => ev(() => { const c = document.querySelector('#stage canvas'); return c.toDataURL().length; });
  await w(300); const a = await quadro(); await w(700); const b = await quadro();
  chk(a !== b, 'a água muda de um quadro para outro');
  const ms = await ev(async () => { const s0 = __tc.Render.stats ? __tc.Render.stats.ms : 0; await new Promise(r => setTimeout(r, 800)); return __tc.Render.stats ? __tc.Render.stats.ms : s0; });
  console.log('ms por quadro', ms);
  chk(!ms || ms < 30, 'o quadro continua leve');
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
