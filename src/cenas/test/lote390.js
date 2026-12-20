// Lote 390: o relevo da montanha em pixel — patamares, face de rocha, valas, neve, escadas; o pincel de Relevo;
// a montanha gerada; e as áreas de terreno que viram altura somem (sem tracejado).
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const w = ms => page.waitForTimeout(ms);
  // 1) gerar uma Região livre de montanha
  const r = await page.evaluate(async () => {
    const T = __tc, G = T.Gerador, L = G.LUGARES.find(l => l.id === 'regiao');
    const st = Object.assign(L.padrao(), { bioma: 'montanha', W: 36, H: 26, caminho: 'trilha' });
    const p = L.gerar(st, { seed: 4242, estilo: 'comum' });
    const sc = await L.criar(p, 'Montanha', { pixel: true, hora: 'dia', relevo: true, o: st });
    T.UI.switchScene(sc.id);
    const A = T.PixelMapa.altDe(sc.px), conta = {}; if (A) for (const v of A) conta[v] = (conta[v] || 0) + 1;
    return { alt: !!sc.px.alt, conta, escadas: sc.px.o.filter(o => o[0] === 'E').length, id: sc.id };
  });
  console.log(JSON.stringify(r));
  ok(r.alt && Object.keys(r.conta).length >= 4, 'a montanha gerada tem vários patamares');
  ok(r.conta['-1'] || r.conta['-2'], 'e valas');
  ok(r.escadas >= 1, 'e escadas: ' + r.escadas);
  await page.evaluate(() => { const A = __tc.App; A.view.z = 0.62; A.view.x = 0; A.view.y = 0; __tc.Render.request(); }); await w(1500);
  await page.screenshot({ path: '/tmp/scr/l390-montanha.png' });
  // 2) a cena com um morro desenhado: Relevo do pincel -> Montanha no mapa todo; o morro vira altura e o tracejado some
  const r2 = await page.evaluate(async () => {
    const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell;
    const m = T.Combate.newTerrain({ k: 'poly', pts: [4 * c, 4 * c, 12 * c, 4 * c, 12 * c, 10 * c, 4 * c, 10 * c] }, 'morro', 6); m.id = 'tr_m390';
    S.tx('morro', () => S.add('shapes', m));
    T.PixelPincel.abrir();
    return !!document.querySelector('.pxp');
  });
  await page.evaluate(() => { [...document.querySelectorAll('.pxp [data-v="relevo"]')][0].click(); }); await w(200);
  const tem = await page.evaluate(() => ({ b: !!document.getElementById('pxp-montanha'), modos: document.querySelectorAll('#pxp-rel ~ *, .pxp [data-v="vala"]').length }));
  ok(r2 && tem.b && tem.modos >= 1, 'o pincel tem a ferramenta Relevo, com Vala e "Montanha no mapa todo"');
  await page.evaluate(() => document.getElementById('pxp-montanha').click()); await w(800);
  await page.evaluate(() => { const b = [...document.querySelectorAll('.pxp button')].find(x => /^Salvar/.test(x.textContent)); b && b.click(); }); await w(800);
  const r3 = await page.evaluate(() => { const sc = __tc.Store.scene(), m = sc.shapes.find(s => s.id === 'tr_m390'), A = __tc.PixelMapa.altDe(sc.px), c = sc.cell, q = sc.px.q || 2, W = sc.px.W * q; return { rel: m && m.pxRel, alt: A ? A[Math.floor(7 * q) * W + Math.floor(8 * q)] : null }; });
  ok(r3.rel === 1 && r3.alt >= 1, 'o morro desenhado virou altura e não aparece mais por cima: ' + JSON.stringify(r3));
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
