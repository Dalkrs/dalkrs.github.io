// Lote 321: o Círculo marca a área (e não escreve 'circ' na transformação) no editor de habilidades — "Fixo" ou "Faixa (de … a …)"; salva { b, v, ate }.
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
  for (let i = 0; i < 3; i++) { await P.locator('[data-wzvai]').click(); await w(200); }
  const circ = P.locator('[data-wz="forma"][data-v="circ"]');
  ok(await circ.count() === 1, 'no passo Onde pega: o Círculo');
  await circ.click(); await w(250);
  ok(await P.locator('[data-wz="forma"][data-v="circ"]').evaluate(e => /on|sel|ativo|✓/.test(e.className + e.textContent)), 'o Círculo fica marcado');
  const tf = await P.locator('[data-wzt="forma"]').count() ? await P.locator('[data-wzt="forma"]').inputValue() : '';
  ok(tf === '', 'a transformação continua vazia (estava: "' + tf + '")');
  await t.close(); end();
})();
