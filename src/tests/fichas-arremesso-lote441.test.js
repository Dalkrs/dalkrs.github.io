// Lote 441: no editor, o efeito Arremessar.
const R = require('../../tc/rules.js'), H = require('../../tc/habilidades.js');
const { start, checker } = require('./lib');
const { ok, end } = checker();
const estado = JSON.stringify({ v: 1, cfg: R.cfgPadrao(), personagens: [Object.assign(R.personagemPadrao('Dain'), { id: 'pc_d' })], situacoes: [], tabelas: [], log: [], bib: { nome: 'Bib', arvores: [] }, sel: 'pc_d', aba: 'atributos' });
const bibIni = JSON.stringify([H.molde(Object.assign({ id: 'hm_caixa', autor: 'mestre' }, JSON.parse(JSON.stringify(H.MODELOS.find(m => m.nome === 'Caixa Mágica')))))]);
(async () => {
  const t = await start(); const { page: P } = await t.device({ name: 'arr441', w: 1366, h: 768, seed: { urgm_calc_atributos_v1: estado, 'tc:habBib': bibIni } });
  const w = ms => P.waitForTimeout(ms), errs = []; P.on('pageerror', e => errs.push(e.message)); const foto = n => (process.env.TC_SCRATCH ? P.screenshot({ path: process.env.TC_SCRATCH + '/l432-' + n + '.png' }) : 0);
  const top = () => P.locator('.modal.itjanela').last(), vai = async sel => { for (let i = 0; i < 7 && !(await top().locator(sel).count()); i++) { await top().locator('[data-wzvai]').click(); await w(200); } };
  await P.goto(t.base + 'fichas/?habilidades', { waitUntil: 'load' }); await w(1200);
  await P.locator('button', { hasText: /Nova habilidade/ }).first().click(); await w(400); await P.fill('.wz-nome', 'Lança-Tronco');
  await vai('[data-wz="ef"][data-v="arr"]'); await top().locator('[data-wz="ef"][data-v="arr"]').click(); await w(200); await top().locator('[data-wz="ef"][data-v="dano"]').click(); await w(150);
  await top().locator('[data-wz="arro"][data-v="arvore"]').click(); await w(100); await top().locator('[data-wz="arrmd"][data-v="r"]').click(); await w(100); await top().locator('[data-wz="arrv"]').click(); await w(150); await top().locator('[data-wz="arro"]').first().scrollIntoViewIfNeeded(); await foto('arr');
  await top().locator('[data-wzvai]').click(); await w(200); ok(/Até onde ele joga/.test(await top().innerText()) && !/Pega uma área/.test(await top().innerText()), 'o passo Onde pega só pergunta a distância');
  await vai('.wz-final'); await top().locator('[data-wzvai]').click(); await w(500);
  const z = await P.evaluate(() => JSON.parse(localStorage.getItem('tc:habBib') || '[]').find(x => x.nome === 'Lança-Tronco')); ok(z && z.sp.arr && z.sp.arr.o === 'arvore' && z.sp.arr.md === 'r' && z.sp.arr.v === 1 && z.sp.m === 'ponto' && z.sp.d > 0, 'guardada — ' + JSON.stringify(z && z.sp));
  ok(!errs.length, 'sem erros: ' + errs.join(' | ')); await t.close(); end();
})();
