// Lote 323: o Efeito especial no editor — os novos (mente, espaço, corpo, campo de batalha); o Polimorfo salva o bicho.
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
  await P.fill('.wz-nome', 'Sapo Já'); await w(50);
  for (let i = 0; i < 2; i++) { await P.locator('[data-wzvai]').click(); await w(200); }
  await P.locator('[data-wz="ef"][data-v="esp"]').click(); await w(200);
  ok(await P.locator('[data-wz="exk"]').count() >= 32, "o Efeito especial mostra os 32 cards: " + await P.locator('[data-wz="exk"]').count());
  for (const g of ['Loucura e mente', 'Corpo', 'Campo de batalha']) ok(await P.locator('text=' + g).count() > 0, 'o grupo ' + g);
  await P.locator('[data-wz="exk"][data-v="polimorfo"]').click(); await w(150);
  await P.fill('[data-wzt="exnome"]', 'Galinha'); await w(80);
  if (process.env.TC_SCRATCH) await P.screenshot({ path: process.env.TC_SCRATCH + '/fotos/l323-editor.png' });
  for (let i = 0; i < 6; i++) { const b = P.locator('[data-wzvai]'); if (!(await b.count())) break; await b.click(); await w(220); }
  const x = (await bibL()).find(h => h.nome === 'Sapo Já');
  ok(x && x.sp && x.sp.ex && x.sp.ex.k === 'polimorfo' && x.sp.ex.nome === 'Galinha', 'salva o polimorfo com o bicho: ' + JSON.stringify(x && x.sp && x.sp.ex));
  await t.close(); end();
})();
