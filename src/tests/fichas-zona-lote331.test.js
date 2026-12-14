// Lote 331: o tamanho da zona no editor — o raio próprio, "Na vez de quem lançou, a zona…" (cresce, diminui, pulsa) e o
// +Zona dos graus. Salva sp.z { fx, t, r, cr: { k, d, ate } }.
const R = require('../../tc/rules.js');
const { start, checker } = require('./lib');
const { ok, end } = checker();
const estado = JSON.stringify({ v: 1, cfg: R.cfgPadrao(), personagens: [Object.assign(R.personagemPadrao('Dain'), { id: 'pc_d' })], situacoes: [], tabelas: [], log: [], bib: { nome: 'Bib', arvores: [] }, sel: 'pc_d', aba: 'fichas', grupos: [] });
(async () => {
  const t = await start();
  const { page: P } = await t.device({ name: 'hab331', w: 1300, h: 950, seed: { urgm_calc_atributos_v1: estado } });
  const w = ms => P.waitForTimeout(ms);
  P.on('pageerror', e => ok(false, 'erro na página: ' + e.message));
  const bibL = () => P.evaluate(() => { try { return JSON.parse(localStorage.getItem('tc:habBib') || '[]'); } catch (e) { return []; } });
  await P.goto(t.base + 'fichas/?habilidades', { waitUntil: 'load' }); await w(1200);
  await P.locator('button', { hasText: /Nova habilidade/ }).first().click(); await w(400);
  await P.locator('[data-wzmod="0"]').click(); await w(200);
  await P.fill('.wz-nome', 'Cúpula Elemental'); await w(50);
  for (let i = 0; i < 2; i++) { await P.locator('[data-wzvai]').click(); await w(200); }
  await P.locator('[data-wz="ef"][data-v="zona"]').click(); await w(250);
  ok(await P.locator('[data-numin="zr"]').count() === 1, 'o bloco da zona tem o raio');
  const zr = P.locator('[data-numin="zr"]'); await zr.fill('3'); await zr.press('Enter'); await w(200);
  await P.locator('[data-wz="zck"][data-v="pulsa"]').click(); await w(250);
  ok(await P.locator('[data-numin="za"]').count() === 1 && await P.locator('[data-numin="zd"]').count() === 1, 'pulsa: quanto por vez e até quanto');
  const za = P.locator('[data-numin="za"]'); await za.fill('6'); await za.press('Enter'); await w(200);
  if (process.env.TC_SCRATCH) await P.screenshot({ path: process.env.TC_SCRATCH + '/fotos/l331-zona.png' });
  for (let i = 0; i < 5; i++) { if (await P.locator('[data-wzvai]').count()) { await P.locator('[data-wzvai]').click(); await w(250); } }
  const x = (await bibL()).find(h => h.nome === 'Cúpula Elemental');
  const z = x && x.sp && x.sp.z;
  ok(z && z.r === 3 && z.cr && z.cr.k === 'pulsa' && z.cr.ate === 6, 'salva: ' + JSON.stringify(z));
  await t.close(); end();
})();
