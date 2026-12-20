// Lote 394: o relevo em pixel em todos os tipos de lugar (natureza, cidade, masmorra, água, montanha), na força da
// janela (Automático, Nenhum, Leve, Médio, Forte); sem paredes novas.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const w = ms => page.waitForTimeout(ms);
  const FOTO = process.env.FOTOS;
  const gera = (id, forca, op) => page.evaluate(async ([id, forca, op]) => {
    const T = __tc, L = T.Gerador.LUGARES.find(l => l.id === id); T.App.opt.genAlturas = forca; T.App.opt.genLugar = id;
    const st = Object.assign(L.padrao(), op || {}); const p = L.gerar(st, { seed: 9, estilo: 'comum' });
    const sc = await L.criar(p, id, { pixel: true, hora: 'dia', o: st });
    const A = T.PixelMapa.altDe(sc.px), niv = new Set(); if (A) for (const v of A) niv.add(v);
    T.UI.switchScene(sc.id); const Ap = T.App; Ap.view.z = 0.55; Ap.view.x = 0; Ap.view.y = 0; T.Render.request();
    return { alt: !!sc.px.alt, niveis: [...niv].sort((a, b) => a - b), escadas: sc.px.o.filter(o => o[0] === 'E').length, tipo: T.RelevoPx.tipoDe(p, id) };
  }, [id, forca, op]);
  for (const [id, op] of [['regiao', { bioma: 'floresta' }], ['regiao', { bioma: 'deserto' }], ['vila'], ['cidade'], ['masmorra'], ['praia'], ['porto']]) {
    const r = await gera(id, 'medio', op);
    console.log(id, JSON.stringify(op || {}), JSON.stringify(r));
    ok(r.alt && r.niveis.length >= 2, id + ' (médio) tem relevo: ' + JSON.stringify(r.niveis));
    if (FOTO) { await w(1200); await page.screenshot({ path: '/tmp/scr/l394-' + id + (op && op.bioma ? '-' + op.bioma : '') + '.png' }); }
  }
  const nada = await gera('vila', 'nenhum');
  ok(!nada.alt, 'com "Nenhum", sem relevo');
  // a janela tem a escolha
  await page.evaluate(() => __tc.Gerador.abrir('regiao')); await w(1200);
  ok(await page.evaluate(() => document.querySelectorAll('#ger-alturas .seg-b').length === 5), 'a janela "Gerar um lugar" tem o "Relevo em pixel" com 5 escolhas');
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.slice(0, 5).join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
