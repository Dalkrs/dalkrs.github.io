// Lote 388: a costura do Continuar o mapa — na faixa junto da emenda o chão de antes entra no pedaço novo (sem corte seco).
const { open } = require('./lib');
const FIX = require('./fix387-estrada.json');
(async () => {
  const t = await open({ w: 1366, h: 820 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const roda = async (sem, nome) => {
    const r = await page.evaluate(async ([FIX, sem]) => {
      const T = __tc, G = T.Gerador, P = T.PixelMapa, S = T.Store, sc = S.scene();
      const orig = T.Emenda.costura; if (sem) T.Emenda.costura = () => 0;
      const ch = new Uint8Array(FIX.s.length); for (let i = 0; i < ch.length; i++) ch[i] = FIX.s.charCodeAt(i);
      sc.tokens = []; sc.cols = 32; sc.rows = 24; sc.px = { W: 32, H: 24, q: 2, v: 1, n: 7, c: P.encodar(ch), o: FIX.o.map(o => { const c = o.slice(); c[2] -= 19; return c; }) };
      await G.continuar(sc, 'n'); T.Emenda.costura = orig;
      const nov = sc.rows - 24, px = sc.px, W = px.W * 2, c2 = P.decodar(px);
      // diferença entre as duas fileiras de cada lado da emenda (quanto o chão muda de uma vez)
      let dif = 0; for (let x = 0; x < W; x++) if (c2[(nov * 2 - 1) * W + x] !== c2[(nov * 2) * W + x]) dif++;
      const A = T.App; A.view.z = 0.9; A.view.x = 0; A.view.y = (nov - 9) * sc.cell; T.Render.request();
      return { nov, dif, W };
    }, [FIX, sem]);
    await page.waitForTimeout(700); await page.screenshot({ path: '/tmp/scr/' + nome + '.png', clip: { x: 60, y: 150, width: 960, height: 560 } });
    return r;
  };
  const a = await roda(true, 'l388-antes'), b = await roda(false, 'l388-depois');
  console.log(JSON.stringify({ a, b }));
  ok(b.dif < a.dif, 'com a costura, menos pixels mudam de uma vez na emenda: ' + a.dif + ' → ' + b.dif);
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
