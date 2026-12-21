// lote 404: fogo com chuva e vento, brasas, reflexo e vapor na água, chão molhado, pingos, goteira, halo, neve no telhado
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t; let ok = 0; const falha = m => { console.error('FALHOU: ' + m); process.exitCode = 1; };
  const r = await page.evaluate(async () => {
    const T = __tc, L = T.Gerador.LUGARES.find(l => l.id === 'vila'); T.App.opt.genAlturas = 'nenhum';
    const st = L.padrao(); const p = L.gerar(st, { seed: 41, estilo: 'comum' });
    const sc = await L.criar(p, 'x', { pixel: true, hora: 'entardecer', o: st }); T.UI.switchScene(sc.id);
    await new Promise(r => setTimeout(r, 500));
    // um quadrado de terra/grama ao lado da água
    const ch = T.PixelMapa.decodar(sc.px), q = sc.px.q || 2, W = sc.px.W * q; let alvo = null;
    for (let j = 4; j < sc.rows - 4 && !alvo; j++) for (let i = 2; i < sc.cols - 2; i++) { const a = ch[(j * q) * W + i * q], b = ch[(j * q) * W + (i + 1) * q]; if (a !== 97 && a !== 119 && b === 97) { alvo = [i, j]; break; } }
    const s2 = T.Store.scene();
    T.Store.tx('fogo', () => { T.Store.add('tokens', Object.assign(T.Props.novo(s2, 'fogueira', alvo[0] * s2.cell, alvo[1] * s2.cell, 1, false), { id: 'fog1' })); T.Store.add('tokens', Object.assign(T.Props.novo(s2, 'posteLampiao', (alvo[0] - 2) * s2.cell, (alvo[1] - 1) * s2.cell, 1, false), { id: 'lamp1' })); T.Store.scn({ weather: { k: 'chuva', pow: 0.8 } }); });
    T.App.anim = true; T.App.view.z = 1.3; T.Render.centerOn((alvo[0] + 1) * sc.cell, alvo[1] * sc.cell); T.Render.request();
    const cl = T.Props.clima(T.Store.get('tokens', 'fog1'), T.Store.scene());
    return { alvo, cl };
  });
  console.log(JSON.stringify(r));
  if (r.alvo && r.cl && r.cl.f < 1) ok++; else falha('a chuva não enfraqueceu o fogo');
  await page.waitForTimeout(500); await page.evaluate(() => { const D = Date.now; Date.now = () => D() + 120000; });
  await page.waitForTimeout(1800); await page.screenshot({ path: '/tmp/scr/l404-chuva.png', clip: { x: 60, y: 60, width: 900, height: 600 } }); ok++;
  // o vento (tempestade): a chama tomba
  const v = await page.evaluate(() => { const T = __tc; T.Store.tx('t', () => T.Store.scn({ weather: { k: 'tempestade', pow: 0.8, clarao: false } })); return T.Props.clima(T.Store.get('tokens', 'fog1'), T.Store.scene()); });
  if (v.v < 0) ok++; else falha('sem vento na tempestade');
  await page.waitForTimeout(1500); await page.screenshot({ path: '/tmp/scr/l404-vento.png', clip: { x: 60, y: 60, width: 900, height: 600 } });
  // apaga: as brasas
  await page.evaluate(() => { const T = __tc, tk = T.Store.get('tokens', 'fog1'); T.Store.tx('apaga', () => T.Store.upd('tokens', 'fog1', { light: Object.assign({}, tk.light, { on: false }) })); T.Store.tx('t', () => T.Store.scn({ weather: { k: '' } })); });
  await page.waitForTimeout(1200); await page.screenshot({ path: '/tmp/scr/l404-brasas.png', clip: { x: 60, y: 60, width: 900, height: 600 } }); ok++;
  // a neve nos telhados das casas abertas
  await page.evaluate(() => { const T = __tc; T.Store.tx('n', () => T.Store.scn({ weather: { k: 'neve' } })); T.App.view.z = 0.6; T.Render.request(); });
  await page.waitForTimeout(400); await page.evaluate(() => { const D = Date.now; Date.now = () => D() + 400000; });
  await page.waitForTimeout(1500); await page.screenshot({ path: '/tmp/scr/l404-neve.png', clip: { x: 60, y: 60, width: 900, height: 600 } }); ok++;
  // o botão de tirar os telhados
  const tem = await page.evaluate(() => { const T = __tc; T.Store.tx('x', () => T.Store.scn({ tetos: false })); return T.Store.scene().tetos === false; }); if (tem) ok++;
  const errs = t.errs.filter(e => !/willReadFrequently/.test(e)); if (errs.length) falha('erros: ' + errs.slice(0, 3).join(' | '));
  console.log(ok + ' verificações passaram'); await t.close();
})();
