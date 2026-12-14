// Lote 329: o custo no editor de habilidades — o número que se digita à mão; o custo em % (do máximo ou do que tem agora);
// e com mais barras ("ou": quem usa escolhe; "e": todas descem). Salva { b, v, p, pb, k, mais }.
const R = require('../../tc/rules.js');
const { start, checker } = require('./lib');
const { ok, end } = checker();
const estado = JSON.stringify({ v: 1, cfg: R.cfgPadrao(), personagens: [Object.assign(R.personagemPadrao('Dain'), { id: 'pc_d' })], situacoes: [], tabelas: [], log: [], bib: { nome: 'Bib', arvores: [] }, sel: 'pc_d', aba: 'fichas', grupos: [] });
(async () => {
  const t = await start();
  const { page: P } = await t.device({ name: 'hab329', w: 1300, h: 950, seed: { urgm_calc_atributos_v1: estado } });
  const w = ms => P.waitForTimeout(ms);
  P.on('pageerror', e => ok(false, 'erro na página: ' + e.message));
  const bibL = () => P.evaluate(() => { try { return JSON.parse(localStorage.getItem('tc:habBib') || '[]'); } catch (e) { return []; } });
  await P.goto(t.base + 'fichas/?habilidades', { waitUntil: 'load' }); await w(1200);
  await P.locator('button', { hasText: /Nova habilidade/ }).first().click(); await w(400);
  await P.locator('[data-wzmod="0"]').click(); await w(200);
  await P.fill('.wz-nome', 'Pacto de Sangue'); await w(50);
  for (let i = 0; i < 4; i++) { await P.locator('[data-wzvai]').click(); await w(200); }
  // digitar à mão
  const cv = P.locator('[data-numin="cv"]');
  ok(await cv.count() === 1, 'o número do custo é uma caixinha');
  await cv.fill('37'); await cv.press('Enter'); await w(250);
  ok(await P.locator('[data-numin="cv"]').inputValue() === '37', 'digitou 37');
  await P.locator('[data-num="cv"][data-d="1"]').click(); await w(150);
  ok(await P.locator('[data-numin="cv"]').inputValue() === '38', 'o + continua: 38');
  // em %
  await P.locator('[data-wz="cun"][data-v="p"]').click(); await w(200);
  ok(await P.locator('[data-wz="cpb"]').count() === 2, 'em %: escolher do máximo ou do que tem agora');
  await P.locator('[data-wz="cpb"][data-v="atual"]').click(); await w(150);
  const c2 = P.locator('[data-numin="cv"]'); await c2.fill('250'); await c2.press('Enter'); await w(200);
  ok(await P.locator('[data-numin="cv"]').inputValue() === '100', 'em %, no máximo 100');
  await c2.fill('15'); await c2.press('Enter'); await w(200);
  // ou: a outra barra
  await P.locator('[data-wz="ck"][data-v="ou"]').click(); await w(250);
  ok(await P.locator('.wz-cmais').count() === 1, '"Uma OU outra": aparece a outra barra');
  const m0 = P.locator('[data-numin="cm0"]'); await m0.fill('6'); await m0.press('Enter'); await w(200);
  await P.locator('[data-wz="cmf0"][data-v="faixa"]').click(); await w(200);
  const n0 = P.locator('[data-numin="cn0"]'); await n0.fill('12'); await n0.press('Enter'); await w(200);
  if (process.env.TC_SCRATCH) await P.screenshot({ path: process.env.TC_SCRATCH + '/fotos/l329-custo.png', fullPage: false });
  const frase = await P.locator('.wz-cmais ~ .hint').first().innerText().catch(() => '');
  ok(/15%/.test(frase) && / ou /.test(frase), 'a frase do custo: ' + frase);
  for (let i = 0; i < 3; i++) { await P.locator('[data-wzvai]').click(); await w(250); }
  const x = (await bibL()).find(h => h.nome === 'Pacto de Sangue');
  ok(x && x.custo && x.custo.p === 1 && x.custo.pb === 'atual' && x.custo.v === 15 && x.custo.k === 'ou' && x.custo.mais && x.custo.mais[0].v === 6 && x.custo.mais[0].ate === 12, 'salva: ' + JSON.stringify(x && x.custo));
  await t.close(); end();
})();
