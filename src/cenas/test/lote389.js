// Lote 389: Continuar o mapa com prévia — janela, saída da estrada clicada, ponte na água, cerca/parede/morro que
// continuam, névoa, conteúdo (caverna) e as diagonais.
const { open } = require('./lib');
const FIX = require('./fix387-estrada.json');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const w = ms => page.waitForTimeout(ms);
  // a cena de base: o mapa do Bruno, com uma cerca, uma parede e um morro chegando na borda norte
  const base = () => page.evaluate(FIX => {
    const T = __tc, P = T.PixelMapa, S = T.Store, sc = S.scene(), c = sc.cell;
    const ch = new Uint8Array(FIX.s.length); for (let i = 0; i < ch.length; i++) ch[i] = FIX.s.charCodeAt(i);
    sc.tokens = []; sc.walls = []; sc.fogOps = []; sc.shapes = sc.shapes.filter(s => !s.ter);
    sc.cols = 32; sc.rows = 24; sc.px = { W: 32, H: 24, q: 2, v: 1, n: 3, c: P.encodar(ch), o: FIX.o.map(o => { const k = o.slice(); k[2] -= 19; return k; }).concat([['x', 5, 6, 5, 0, 0]]) };
    sc.walls.push({ id: 'w_t', k: 'wall', x1: 25 * c, y1: 5 * c, x2: 25 * c, y2: 0 });
    const m = T.Combate.newTerrain({ k: 'poly', pts: [8 * c, 0, 14 * c, 0, 14 * c, 6 * c, 8 * c, 6 * c] }, 'morro', 3); m.id = 'tr_morro'; sc.shapes.push(m);
    T.Render.request();
  }, FIX);
  await base();
  // a janela
  await page.evaluate(() => __tc.ContinuarUI.abrir()); await w(2500);
  const jan = await page.evaluate(() => ({ titulo: (document.querySelector('.modal-t') || {}).textContent, rosa: document.querySelectorAll('.cont-rosa [data-lado]').length, aviso: (document.querySelector('.cont-aviso') || {}).textContent }));
  ok(jan.titulo === 'Continuar o mapa' && jan.rosa === 8 && /quadrados/.test(jan.aviso), 'a janela abre com as 8 direções e a prévia pronta: ' + JSON.stringify(jan));
  await page.screenshot({ path: '/tmp/scr/l389-janela.png' });
  // clicar na prévia: uma saída no canto de cima à esquerda do pedaço novo
  await page.evaluate(() => { const cv = document.querySelector('.cont-cv'), r = cv.getBoundingClientRect(), e = cv._esc * r.width / cv.width; cv.dispatchEvent(new MouseEvent('click', { clientX: r.left + (cv._ox + 4 * cv._esc) * r.width / cv.width, clientY: r.top + (cv._oy + 1 * cv._esc) * r.height / cv.height, bubbles: true })); }); await w(1500);
  ok(await page.evaluate(() => __tc.ContinuarUI.st.saidas.length === 1), 'o clique marcou uma saída');
  await page.evaluate(() => { [...document.querySelectorAll('.modal .btn')].find(b => b.textContent === 'Aplicar').click(); }); await w(400);
  const r = await page.evaluate(() => {
    const T = __tc, sc = T.Store.scene(), P = T.PixelMapa, W = sc.px.W * 2, ch = P.decodar(sc.px), c = sc.cell, dH = sc.rows - 24;
    // a estrada: tem terra perto da saída (canto de cima à esquerda)?
    let terra = 0; for (let y = 0; y < 6; y++) for (let x = 0; x < 20; x++) if (ch[y * W + x] === 116) terra++;
    const cercas = sc.px.o.filter(o => o[0] === 'x' && Math.min(o[2], o[4]) < dH - 0.5).length;
    const paredes = sc.walls.filter(x => x.id !== 'w_t' && Math.min(x.y1, x.y2) < dH * c - 1).length;
    const morros = sc.shapes.filter(s => s.ter && s.id !== 'tr_morro' && s.ter.t === 'morro' && Number(s.ter.h) === 3 && Array.isArray(s.pts) && s.pts.some((v, i) => i % 2 && v < dH * c && v > (dH - 5) * c)).length;
    return { rows: sc.rows, terra, cercas, paredes, morros };
  });
  console.log(JSON.stringify(r));
  ok(r.rows > 24 && r.terra > 4, 'aplicou, e a estrada foi para a saída clicada (canto de cima à esquerda)');
  ok(r.cercas >= 1, 'a cerca que chegava na borda continua');
  ok(r.paredes >= 1, 'a parede de verdade continua');
  ok(r.morros >= 1, 'o morro continua do outro lado da emenda');
  // névoa, caverna e diagonal (direto pelo Gerador)
  await base();
  const d = await page.evaluate(async () => {
    const T = __tc, G = T.Gerador, sc = T.Store.scene();
    const cp = await G.preparar(sc, 'ne', { tam: 'p', nevoa: true, conteudo: 'gruta', seed: 77 });
    return cp && { cols: cp.cols, rows: cp.rows, nevoa: cp.fogOps.filter(f => f.k === 'rect' && f.m === 'h').length, manual: cp.fog.manual, orig: sc.cols + 'x' + sc.rows };
  });
  console.log(JSON.stringify(d));
  ok(d && d.cols > 32 && d.rows > 24 && d.orig === '32x24', 'a diagonal (nordeste) cresce para cima e para o lado, sem mexer na cena antes de aplicar');
  ok(d && d.nevoa === 2 && d.manual, 'com névoa, cada pedaço novo nasce coberto');
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
