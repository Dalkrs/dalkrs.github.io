// Lote 317: o custo em faixa no editor de habilidades — "Fixo" ou "Faixa (de … a …)"; salva { b, v, ate }.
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
  for (let i = 0; i < 4; i++) { await P.locator('[data-wzvai]').click(); await w(200); }
  ok(await P.locator('[data-wz="cfx"]').count() === 2, 'no passo Custo: Fixo e Faixa');
  await P.locator('[data-wz="cfx"][data-v="faixa"]').click(); await w(200);
  ok(await P.locator('[data-numv="cva"]').count() === 1, 'a faixa mostra o "até (o máximo)"');
  if (process.env.TC_SCRATCH) await P.screenshot({ path: process.env.TC_SCRATCH + '/fotos/l317-faixa.png' });
  const de = Number(await P.locator('[data-numv="cv"]').inputValue()), ate = Number(await P.locator('[data-numv="cva"]').inputValue());
  ok(ate > de, 'o máximo começa acima do mínimo: ' + de + ' a ' + ate);
  for (let i = 0; i < 3; i++) { await P.locator('[data-wzvai]').click(); await w(250); }
  const x = (await bibL()).find(h => h.nome === 'Mão Mágica');
  ok(x && x.custo && x.custo.v === de && x.custo.ate === ate, 'salva a faixa: ' + JSON.stringify(x && x.custo));
  await t.close(); end();
})();
