// (lote 468) As ilhas flutuantes têm fundo: a rocha embaixo de cada uma, e nenhum canto de chão sobrando no céu.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t; let n = 0, f = 0; const ok = (c, m) => { n++; if (!c) { f++; console.log('FALHOU:', m); } };
  for (const tipo of ['ilhas', 'suspensa', 'topo', 'ponte', 'espaco']) for (const seed of [3, 8]) {
    const r = await page.evaluate(async ([tipo, seed]) => {
      const T = __tc, L = T.Gerador.LUGARES.find(l => l.id === 'arena'), sc = await L.criar(L.gerar(Object.assign(L.padrao(), { tipo }), { seed, estilo: 'comum' }), 'x', { pixel: true }), t0 = performance.now(), cv = T.PixelMapa.canvasDe(sc), ms = performance.now() - t0, d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, lab = cv._fx.lab, W = cv.width, H = cv.height, S = W / sc.cols;
      // embaixo de cada beira sul: quantas têm rocha (nem azul de céu, nem preto de espaço com estrela)
      let beira = 0, rocha = 0; const ceu = i => { const [a, b, c] = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]; return c > a + 14; }; for (let x = 0; x < W; x++) for (let y = 1; y < H - S; y++) { const i = y * W + x; if (lab[i] !== 86 && lab[i] !== 119 && lab[i + W] === 86) { beira++; if (!ceu(i + W * 3)) rocha++; } }
      return { ms: Math.round(ms), beira, rocha, cantos: [0, W - 1, (H - 1) * W, H * W - 1].filter(i => lab[i] !== 86).length };
    }, [tipo, seed]);
    ok(r.beira > 40 && (tipo === 'espaco' || r.rocha / r.beira > 0.8), `${tipo} ${seed}: a rocha embaixo ${JSON.stringify(r)}`); if (tipo === 'ilhas') ok(r.cantos <= 1, 'os cantos são céu ' + r.cantos); if (r.ms > 2500) console.log('demorou', tipo, r.ms);
  }
  const er = (t.errs || []).filter(x => !/willReadFrequently/.test(x)); ok(!er.length, 'sem erros ' + er.slice(0, 2)); console.log(f ? f + ' falha(s) de ' + n : `tudo certo (${n})`); await t.close(); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
