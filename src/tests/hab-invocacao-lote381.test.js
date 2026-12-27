// Lote 381: as imagens dos bonecos na invocação (uma para cada um que sai) e o editor sem o "Especial" em "De quem é".
const R = require('../../tc/rules.js');
const { start, checker } = require('./lib');
const { ok, end } = checker();
const estado = JSON.stringify({ v: 1, cfg: R.cfgPadrao(), personagens: [Object.assign(R.personagemPadrao('Dain'), { id: 'pc_d' })], situacoes: [], tabelas: [], log: [], bib: { nome: 'Bib', arvores: [] }, sel: 'pc_d', aba: 'fichas', grupos: [] });
(async () => {
  const t = await start();
  const { page: P } = await t.device({ name: 'hab381', w: 1366, h: 900, seed: { urgm_calc_atributos_v1: estado } });
  const w = ms => P.waitForTimeout(ms);
  const erros = []; P.on('pageerror', e => erros.push(e.message));
  const bibL = () => P.evaluate(() => { try { return JSON.parse(localStorage.getItem('tc:habBib') || '[]'); } catch (e) { return []; } });
  try {
    await P.goto(t.base + 'fichas/?habilidades', { waitUntil: 'load' }); await w(1200);
    await P.locator('button', { hasText: /Nova habilidade/ }).first().click(); await w(400);
    await P.locator('[data-wzmod="0"]').click(); await w(200);
    await P.fill('.wz-nome', 'Mil Bonecos'); await w(50);
    await P.locator('[data-wzvai]').click(); await w(200);
    const cats = await P.locator('[data-wz="cat"]').evaluateAll(l => l.map(b => b.dataset.v));
    ok(JSON.stringify(cats) === '["classe","raca"]', 'em "De quem é", só Classe e Raça: ' + JSON.stringify(cats));
    await P.locator('[data-wzvai]').click(); await w(200);
    await P.locator('[data-wz="ef"][data-v="inv"]').click(); await w(200);
    await P.fill('[data-wzt="invnome"]', 'Boneco'); await w(50);
    await P.locator('[data-wzimg]').setInputFiles(['/tmp/boneco1.png', '/tmp/boneco2.png']); await w(1200);
    ok(await P.locator('.wz-img img').count() === 2, 'as duas imagens aparecem, numeradas');
    if (process.env.TC_SCRATCH) { await P.locator('.wz-imgs').scrollIntoViewIfNeeded(); await P.screenshot({ path: process.env.TC_SCRATCH + '/l381-editor.png' }); }
    await P.locator('[data-wzvai]').click(); await w(200);
    await P.locator('[data-wz="invtam"][data-v="0.25"]').click(); await w(150);      // (lote 384) ¼
    for (let i = 0; i < 8; i++) { const b = P.locator('[data-wzvai]'); if (!(await b.count())) break; await b.click(); await w(220); }
    const x = (await bibL()).find(h => h.nome === 'Mil Bonecos');
    ok(x && x.cat === 'classe' && x.sp && x.sp.inv && Array.isArray(x.sp.inv.imgs) && x.sp.inv.imgs.length === 2 && x.sp.inv.imgs.every(u => /^data:image\//.test(u)) && x.sp.inv.tam === 0.25, 'salva as imagens na invocação: ' + JSON.stringify(x && x.sp && x.sp.inv && { n: x.sp.inv.n, tam: x.sp.inv.tam, imgs: (x.sp.inv.imgs || []).length }));
    ok(!erros.length, 'sem erros: ' + erros.join(' | '));
  } catch (e) { ok(false, 'parou: ' + String(e.message).split('\n')[0]); }
  await t.close(); end();
})();
