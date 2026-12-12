// Lote 322: o Efeito especial no editor — o Portal (quem passa, tiros) e os do tempo; salva sp.ex no editor de habilidades — "Fixo" ou "Faixa (de … a …)"; salva { b, v, ate }.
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
  await P.fill('.wz-nome', 'Mão Mágica'); await w(50);
  for (let i = 0; i < 2; i++) { await P.locator('[data-wzvai]').click(); await w(200); }
  await P.locator('[data-wz="ef"][data-v="esp"]').click(); await w(200);
  ok(await P.locator('[data-wz="exk"]').count() >= 8, 'o Efeito especial mostra os cards (portal e os do tempo)');
  await P.locator('[data-wz="exk"][data-v="portal"]').click(); await w(150);
  await P.locator('[data-wz="exq"][data-v="aliados"]').click(); await w(120);
  await P.locator('[data-wz="extr"]').click(); await w(120);
  if (process.env.TC_SCRATCH) await P.screenshot({ path: process.env.TC_SCRATCH + '/fotos/l322-editor.png' });
  for (let i = 0; i < 6; i++) { const b = P.locator('[data-wzvai]'); if (!(await b.count())) break; await b.click(); await w(220); }
  const x = (await bibL()).find(h => h.nome === 'Mão Mágica');
  ok(x && x.sp && x.sp.ex && x.sp.ex.k === 'portal' && x.sp.ex.q === 'aliados' && x.sp.ex.tr === 1 && x.sp.m === 'ponto', 'salva o portal: ' + JSON.stringify(x && x.sp));
  await t.close(); end();
})();
