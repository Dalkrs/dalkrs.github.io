// Lote 324: o guia dos efeitos especiais no editor — abre, mostra todos, "Usar este" escolhe e fecha.
const R = require('../../tc/rules.js');
const { start, checker } = require('./lib');
const { ok, end } = checker();
const estado = JSON.stringify({ v: 1, cfg: R.cfgPadrao(), personagens: [Object.assign(R.personagemPadrao('Dain'), { id: 'pc_d' })], situacoes: [], tabelas: [], log: [], bib: { nome: 'Bib', arvores: [] }, sel: 'pc_d', aba: 'fichas', grupos: [] });
(async () => {
  const t = await start();
  const { page: P } = await t.device({ name: 'hab317', w: 1300, h: 950, seed: { urgm_calc_atributos_v1: estado } });
  const w = ms => P.waitForTimeout(ms);
  P.on('pageerror', e => ok(false, 'erro na página: ' + e.message));
  const bibL = () => P.evaluate(() => { try { return JSON.parse(localStorage.getItem('tc:habBib') || '[]'); } catch (e) { return []; } });
  await P.goto(t.base + 'fichas/?habilidades', { waitUntil: 'load' }); await w(1200);
  await P.locator('button', { hasText: /Nova habilidade/ }).first().click(); await w(400);
  await P.locator('[data-wzmod="0"]').click(); await w(200);
  await P.fill('.wz-nome', 'Guia Teste'); await w(50);
  for (let i = 0; i < 2; i++) { await P.locator('[data-wzvai]').click(); await w(200); }
  await P.locator('[data-wz="ef"][data-v="esp"]').click(); await w(200);
  await P.locator('.wz-guia-abre').click(); await w(250);
  ok(await P.locator('.wz-guia-i').count() === 32, 'o guia mostra os 32 efeitos: ' + await P.locator('.wz-guia-i').count());
  ok(await P.locator('.wz-guia-i', { hasText: 'Muralha' }).locator('text=Nas Cenas').count() === 1, 'cada efeito diz o que acontece nas Cenas');
  if (process.env.TC_SCRATCH) await P.screenshot({ path: process.env.TC_SCRATCH + '/fotos/l324-guia.png' });
  await P.locator('.wz-guia-i', { hasText: 'Muralha que se ergue' }).locator('.wz-guia-usa').click(); await w(250);
  ok(await P.locator('.wz-guia').count() === 0 && await P.locator('[data-wz="exk"][data-v="muralha"].on').count() === 1, '"Usar este" escolhe a Muralha e fecha o guia');
  if (process.env.TC_SCRATCH) await P.screenshot({ path: process.env.TC_SCRATCH + '/fotos/l324-editor.png' });
  for (let i = 0; i < 6; i++) { const b = P.locator('[data-wzvai]'); if (!(await b.count())) break; await b.click(); await w(220); }
  const x = (await bibL()).find(h => h.nome === 'Guia Teste');
  ok(x && x.sp && x.sp.ex && x.sp.ex.k === 'muralha' && x.sp.m === 'ponto', 'salva a muralha: ' + JSON.stringify(x && x.sp && x.sp.ex));
  await t.close(); end();
})();
