// (lote 433) O Continuar o mapa pergunta do rio e da estrada: ter ou não, de onde vem e para onde vai; e o traço à mão.
const { open } = require('./lib');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t, ev = (f, a) => page.evaluate(f, a), errs = []; page.on('pageerror', e => errs.push(e.message));
  const foto = x => (process.env.FOTOS ? page.screenshot({ path: process.env.FOTOS + '/l435-' + x + '.png' }) : 0);
  await ev(() => {
    const T = __tc, P = T.PixelMapa, sc = T.Store.scene(); sc.tokens = []; sc.walls = []; sc.shapes = []; sc.effects = []; sc.lights = [];
    window.base = (rio, est) => { const s = JSON.parse(JSON.stringify(sc)), W = 30, H = 22, ch = new Uint8Array(W * 2 * H * 2).fill(103); if (rio) for (let y = 16; y < 22; y++) for (let x = 0; x < W * 2; x++) ch[y * W * 2 + x] = 97; if (est) for (let y = 30; y < 33; y++) for (let x = 0; x < W * 2; x++) ch[y * W * 2 + x] = 101; s.cols = W; s.rows = H; s.px = { W, H, q: 2, v: 1, n: 7, c: P.encodar(ch), o: [], bio: 'floresta' }; return s; };
    // que materiais tocam cada borda do pedaço novo, e se o caminho de água/estrada liga tudo
    window.ver = (cp, lado, mats) => { const W = cp.px.W * 2, H = cp.px.H * 2, ch = P.decodar(cp.px), S = new Set(mats), r = { n: 0, s: 0, l: 0, o: 0 }; const x0 = lado === 'l' ? 60 : 0, y1 = H; for (let x = x0; x < W; x++) { if (S.has(ch[x])) r.n++; if (S.has(ch[(y1 - 1) * W + x])) r.s++; } for (let y = 0; y < H; y++) { if (S.has(ch[y * W + W - 1])) r.l++; if (S.has(ch[y * W + x0])) r.o++; } let tot = 0; for (let y = 0; y < H; y++) for (let x = x0; x < W; x++) if (S.has(ch[y * W + x])) tot++; r.tot = tot; r.pontes = (cp.px.o || []).filter(o => o[0] === 'B').length; return r; };
  });
  const faz = (rio, est, lado, op) => ev(async ([rio, est, lado, op]) => { const cp = await __tc.Gerador.preparar(base(rio, est), lado, Object.assign({ tam: 'm', conteudo: 'nada' }, op)); return { a: ver(cp, lado, [97]), e: ver(cp, lado, [101, 114, 82]) }; }, [rio, est, lado, op]);
  for (const seed of [11, 22, 33]) {
    let r = await faz(0, 0, 'l', { seed, rio: { k: 'sim', de: 'n', para: 's' }, estrada: { k: 'nao' } }); ok(r.a.n > 3 && r.a.s > 3 && !r.a.l && !r.a.o && !r.e.tot, `rio novo do norte ao sul (${seed}) ` + JSON.stringify(r));
    r = await faz(1, 0, 'l', { seed, rio: { k: 'sim', para: 's' } }); ok(r.a.o > 3 && r.a.s > 3 && !r.a.l && !r.a.n, `o rio que chega vira para o sul (${seed}) ` + JSON.stringify(r.a));
    r = await faz(1, 0, 'l', { seed, rio: { k: 'nao' } }); ok(r.a.o > 3 && !r.a.s && !r.a.l && !r.a.n && r.a.tot > 60, `sem rio: acaba num lago (${seed}) ` + JSON.stringify(r.a));
    r = await faz(1, 1, 'l', { seed, rio: { k: 'sim', para: 's' }, estrada: { k: 'sim', para: 'l' } }); ok(r.e.l > 0 && r.a.s > 3 && r.e.o > 0 && r.pontes !== 0 && r.e.pontes >= 1, `a estrada cruza o rio com ponte (${seed}) ` + JSON.stringify(r));
    r = await faz(0, 1, 'l', { seed, estrada: { k: 'nao' } }); ok(r.e.o > 0 && !r.e.l && !r.e.n && !r.e.s, `a estrada some (${seed}) ` + JSON.stringify(r.e));
    r = await faz(0, 0, 'l', { seed, estrada: { k: 'sim', larg: 'g', pts: [[33, 0.5], [36, 8], [44, 10]] } }); ok(r.e.n > 1 && r.e.l > 1 && !r.e.s, `a estrada riscada à mão (${seed}) ` + JSON.stringify(r.e));
  }
  const casa = await ev(async () => { let ruim = 0; for (const seed of [1, 2, 3, 4, 5, 6]) { const cp = await __tc.Gerador.preparar(base(0, 0), 'l', { tam: 'g', conteudo: 'casa', seed, rio: { k: 'sim', de: 'n', para: 's' } }), W = cp.px.W * 2, ch = __tc.PixelMapa.decodar(cp.px); if (cp.walls.some(w => ch[Math.floor((w.y1 + w.y2) / cp.cell) * W + Math.floor((w.x1 + w.x2) / cp.cell)] === 97)) ruim++; } return ruim; }); ok(casa === 0, 'o rio desvia da casa: ' + casa);
  // a janela
  await ev(() => { const { Store, ContinuarUI } = __tc, s = base(1, 0), sc = Store.scene(); for (const k of ['cols', 'rows', 'px']) sc[k] = s[k]; ContinuarUI.abrir(); }); const pronto = () => page.waitForFunction(() => !document.querySelector('.cont-prev').classList.contains('gerando'), null, { timeout: 60000 }); await pronto();
  await page.locator('.cont-rosa [data-lado="l"]').click(); await pronto();
  ok(/já chega/.test(await page.locator('#cont-vias').innerText()), 'a janela avisa que o rio já chega');
  await page.locator('#cont-rio [data-v="sim"]').click(); await pronto(); ok(await page.locator('#cont-vias [data-campo="de"]').count() === 0 && await page.locator('#cont-vias [data-campo="para"] button').count() === 3, 'rio que chega: só pergunta para onde vai');
  await page.locator('#cont-vias [data-campo="para"] [data-v="s"]').click(); await pronto();
  await page.locator('#cont-estrada [data-v="sim"]').click(); await pronto(); ok(await page.locator('#cont-vias [data-campo="de"]').count() === 1, 'estrada nova: pergunta de onde vem'); await foto('janela');
  await page.locator('#cont-estrada-lapis').click(); const b = await page.locator('.cont-cv').boundingBox(), P = await ev(() => { const c = document.querySelector('.cont-cv'); return [c._ox, c._oy, c._esc, c.width, c.height]; }), z = Math.min(b.width / P[3], b.height / P[4]), pt = (x, y) => [b.x + (b.width - P[3] * z) / 2 + (P[0] + x * P[2]) * z, b.y + (b.height - P[4] * z) / 2 + (P[1] + y * P[2]) * z];
  await page.mouse.move(...pt(34, 1)); await page.mouse.down(); for (const p of [[35, 3], [38, 4], [41, 3], [45, 4]]) await page.mouse.move(...pt(...p), { steps: 4 }); await page.mouse.up(); await pronto();
  ok(await ev(() => __tc.ContinuarUI.st.estrada.pts && __tc.ContinuarUI.st.estrada.pts.length > 5 && !__tc.ContinuarUI.st.saidas.length), 'o risco na prévia virou a estrada'); await foto('risco');
  await page.locator('.cont-modal button', { hasText: 'Aplicar' }).click(); await page.waitForTimeout(900); ok(await ev(() => __tc.Store.scene().cols) === 46, 'aplicou'); await ev(() => { const { App, Render, Store } = __tc; App.view.z = 0.55; Render.centerOn(32 * Store.scene().cell, 11 * Store.scene().cell); }); await page.waitForTimeout(700); await foto('mapa');
  ok(!errs.length, 'sem erros: ' + errs.slice(0, 3).join(' | ')); console.log(fails ? `${fails} de ${n} falharam` : `tudo certo (${n})`); await t.close(); process.exit(fails ? 1 : 0);
})();
