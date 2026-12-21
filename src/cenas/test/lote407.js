// lote 407: a pergunta da sobrevida, a vantagem na janela Preparar, o número a vencer que o mestre muda, e as zonas
// Estelar e Infernal
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t; let ok = 0; const falha = m => { console.error('FALHOU: ' + m); process.exitCode = 1; };
  const w = (ms = 250) => page.waitForTimeout(ms);
  const ids = await page.evaluate(() => {
    const T = __tc, sc = T.Store.scene(); const a = T.newToken(sc, 0, 0, { name: 'Dain' }), b = T.newToken(sc, sc.cell * 3, 0, { name: 'Ogro' });
    T.Store.tx('t', () => { T.Store.add('tokens', a); T.Store.add('tokens', b); });
    T.Act.barExtra(T.Store.get('tokens', a.id), 0, 6);
    return { a: a.id, b: b.id, v0: T.Store.get('tokens', a.id).bars[0].v };
  });
  // 1) a barra: -4 → pergunta; "Na Vida" desconta da Vida e a sobrevida fica
  await page.evaluate(i => { const T = __tc; T.Act.barSet(T.Store.get('tokens', i), 0, '-4'); }, ids.a); await w();
  const temQ = await page.locator('.sobre-q').count(); if (temQ) ok++; else falha('não perguntou');
  await page.getByRole('button', { name: 'Na Vida', exact: true }).click(); await w();
  let b0 = await page.evaluate(i => __tc.Store.get('tokens', i).bars[0], ids.a);
  if (b0.v === ids.v0 - 4 && b0.x === 6) ok++; else falha('na vida: ' + JSON.stringify(b0));
  // "Na sobrevida": gasta a sobrevida primeiro
  await page.evaluate(i => { const T = __tc; T.Act.barSet(T.Store.get('tokens', i), 0, '-4'); }, ids.a); await w();
  await page.getByRole('button', { name: 'Na sobrevida', exact: true }).click(); await w();
  b0 = await page.evaluate(i => __tc.Store.get('tokens', i).bars[0], ids.a);
  if (b0.v === ids.v0 - 4 && b0.x === 2) ok++; else falha('na sobrevida: ' + JSON.stringify(b0));
  // em área: uma pergunta só
  await page.evaluate(i => { const T = __tc; T.Act.areaApply([{ t: T.Store.get('tokens', i), half: false }], T.Store.get('tokens', i).bars[0].n, '5', null); }, ids.a); await w();
  if (await page.locator('.sobre-q').count()) ok++; else falha('área não perguntou');
  await page.getByRole('button', { name: 'Na sobrevida', exact: true }).click(); await w();
  b0 = await page.evaluate(i => __tc.Store.get('tokens', i).bars[0], ids.a);
  if (b0.v === ids.v0 - 7 && !b0.x) ok++; else falha('área: ' + JSON.stringify(b0));
  // 2) a vantagem na janela Preparar → chega marcada na rolagem
  await page.evaluate(([a, b]) => { const T = __tc; T.App.opt.atqContra = 'num'; T.Ataque.disputar(T.Store.get('tokens', a), T.Store.get('tokens', b)); }, [ids.a, ids.b]); await w(400);
  await page.screenshot({ path: '/tmp/scr/l407-prep.png' }); console.log(await page.evaluate(() => [...document.querySelectorAll('.modal h2, .modal .title, [role=dialog] h2')].map(e => e.textContent).join(' / ')));
  const temVt = await page.locator('#atq-p-vta-vant').count(); if (temVt) ok++; else falha('sem vantagem no Preparar');
  await page.locator('#atq-p-vta-vant').check(); await w();
  await page.locator('#atq-p-num').fill('21');
  await page.getByRole('button', { name: 'Abrir a disputa' }).click(); await w(600);
  const vant = await page.evaluate(() => { const c = __tc.Ataque.conf(); return c ? c.a.vant : null; });
  if (vant === 1) ok++; else falha('a vantagem não chegou: ' + vant);
  // 3) o número: o mestre muda de 21 para 19
  await page.locator('#atq-num-in').fill('19'); await page.locator('#atq-num-in').press('Enter'); await w();
  const num = await page.evaluate(() => { const c = __tc.Ataque.conf(); return c ? [c.b.num, c.numAntes] : null; });
  if (num && num[0] === 19 && num[1] === 21) ok++; else falha('número: ' + JSON.stringify(num));
  // 4) as zonas
  const z = await page.evaluate(() => ['estelar', 'infernal'].every(k => __tc.FX.P[k] && __tc.FX.ORDER.includes(k)));
  if (z) ok++; else falha('zonas');
  const errs = t.errs.filter(e => !/willReadFrequently/.test(e)); if (errs.length) falha('erros: ' + errs.slice(0, 3).join(' | '));
  console.log(ok + ' verificações passaram'); await t.close();
})();
