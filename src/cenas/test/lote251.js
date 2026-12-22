// (lote 251) O mapa em pixel: a cena com sc.px desenha o plano (no cache), lê o plano de um arquivo do site (px.src) e o
// pincel do mestre pinta o chão, põe casa e árvore, apaga peça, desfaz e salva tudo numa gravação só.
const { open } = require('./lib');
const fs = require('fs'), path = require('path');
(async () => {
  // o plano de Hemvria servido como arquivo do site (mapas/hemvria_px.json), só durante o teste
  const dirM = path.join(__dirname, 'mapas'), criou = !fs.existsSync(dirM);
  if (criou) fs.mkdirSync(dirM);
  fs.copyFileSync(path.join(__dirname, '../../../cenas/mapas/hemvria_px.json'), path.join(dirM, 'hemvria_px.json'));
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  page.on('pageerror', e => console.log('PERR', e.message));
  try {
    // 1) um plano pequeno, na própria cena
    const r1 = await ev(() => {
      const { Store, PixelMapa } = __tc, sc = Store.scene(), W = sc.cols, H = sc.rows, q = 2;
      const chao = new Uint8Array(W * q * H * q).fill(103);        // 'g' grama
      for (let i = 0; i < W * q; i++) chao[(H) * W * q + i] = 114;  // uma rua 'r' no meio
      const px = { v: 1, q, W, H, c: PixelMapa.encodar(chao), o: [['h', 4, 4, 90, 2.4, 2.8, 'barro'], ['T', 8, 3, 0.9, 0]], n: 1 };
      Store.tx('px', () => Store.scn({ px }));
      const cv = PixelMapa.canvasDe(Store.scene());
      return { ok: !!cv, w: cv && cv.width, W, H, valido: PixelMapa.valido(px) };
    });
    chk(r1.ok && (r1.w === r1.W * 16 || r1.w === r1.W * 8), 'a cena com sc.px desenha o plano (16 pixels por casa; 8 nos mapas grandes — lote 420)');
    chk(r1.valido, 'o plano pequeno é válido');
    // 2) o pincel
    const temBotao = await ev(() => { __tc.UI.refresh && __tc.UI.refresh(); return true; });
    chk(await ev(() => __tc.PixelPincel.abrir()), 'o pincel abre na cena com pixel');
    await w(200);
    chk(await page.locator('.pxp').count() === 1, 'a faixa do pincel aparece');
    if (process.env.FOTOS) await page.screenshot({ path: process.env.FOTOS + '/l251-pincel.png' });
    const antes = await ev(() => __tc.Store.scene().px.c);
    // pinta água arrastando
    await page.locator('.pxp-mat[data-m="a"]').click();
    const box = await page.locator('#stage canvas').first().boundingBox();
    const pt = await ev(() => { const sc = __tc.Store.scene(), App = __tc.App; return { c: sc.cell, z: App.view.z, x: App.view.x, y: App.view.y }; });
    const tela = (cx, cy) => ({ x: box.x + (cx * pt.c - pt.x) * pt.z, y: box.y + (cy * pt.c - pt.y) * pt.z });
    let a = tela(2.2, 2.2), b = tela(6.2, 2.2);
    await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(b.x, b.y, { steps: 8 }); await page.mouse.up(); await w(150);
    const ed1 = await ev(() => { const e = __tc.PixelPincel._ed(); return { agua: e.chao.filter(v => v === 97).length, mexeu: e.mexeu }; });
    chk(ed1.agua > 6 && ed1.mexeu, 'arrastar o pincel pinta a água no chão');
    chk(await ev(() => __tc.Store.scene().px.c) === antes, 'pintar não grava nada antes de Salvar');
    // casa
    await page.locator('.pxp .seg-b', { hasText: /^Casa pronta$/ }).click();
    await page.locator('.pxp .seg-b', { hasText: /^Ardósia$/ }).click();
    a = tela(10.5, 6.5); await page.mouse.click(a.x, a.y); await w(100);
    chk(await ev(() => { const o = __tc.PixelPincel._ed().objs; return o.length === 3 && o[2][0] === 'h' && o[2][6] === 'ardosia'; }), 'clicar com Casa põe uma casa com o telhado escolhido');
    // apagar a árvore
    await page.locator('.pxp .seg-b', { hasText: /^Apagar peça$/ }).click();
    a = tela(8, 3); await page.mouse.click(a.x, a.y); await w(100);
    chk(await ev(() => !__tc.PixelPincel._ed().objs.some(o => o[0] === 'T')), 'Apagar peça tira a árvore');
    // desfazer volta a árvore
    await page.locator('.pxp button', { hasText: /^Desfazer$/ }).click(); await w(100);
    chk(await ev(() => __tc.PixelPincel._ed().objs.some(o => o[0] === 'T')), 'Desfazer devolve a árvore');
    // salvar
    await page.locator('#pxp-salvar').click(); await w(200);
    const r2 = await ev(() => { const px = __tc.Store.scene().px, ch = __tc.PixelMapa.decodar(px); return { n: px.n, agua: ch.filter(v => v === 97).length, objs: px.o.length }; });
    chk(r2.n === 2 && r2.agua > 6 && r2.objs === 3, 'Salvar grava o plano novo de uma vez (versão 2)');
    chk(await page.locator('.pxp').count() === 0, 'a faixa fecha depois de salvar');
    // 3) o plano lido de um arquivo do site
    await ev(() => __tc.Store.tx('src', () => __tc.Store.scn({ px: { v: 1, src: 'mapas/hemvria_px.json', n: 1 } })));
    await w(1500);
    const r3 = await ev(() => { const cv = __tc.PixelMapa.canvasDe(__tc.Store.scene()); return cv ? cv.width + 'x' + cv.height : null; });
    chk(!!r3, 'px.src carrega o plano de Hemvria do arquivo do site (' + r3 + ')');
    chk(await ev(() => __tc.PixelMapa.planoDe({ id: 'x', px: { v: 1, src: '../segredo.json' } }) === null), 'um src fora de mapas/ é recusado');
  } finally {
    fs.rmSync(path.join(dirM, 'hemvria_px.json'), { force: true });
    if (criou) fs.rmdirSync(dirM);
  }
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
