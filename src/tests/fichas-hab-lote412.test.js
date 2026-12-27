// Lote 412: no editor de habilidade, o efeito Sobrevida (número ou %, em quem, quanto dura) e, na invocação, os atributos
// (próprios ou herdados de quem invoca, com %) e os ataques; o que sai do editor (a habilidade guardada).
const R = require('../../tc/rules.js');
const { start, checker } = require('./lib');
const { ok, end } = checker();
const estado = JSON.stringify({ v: 1, cfg: R.cfgPadrao(), personagens: [Object.assign(R.personagemPadrao('Dain'), { id: 'pc_d' })], situacoes: [], tabelas: [], log: [], bib: { nome: 'Bib', arvores: [] }, sel: 'pc_d', aba: 'atributos' });
(async () => {
  const t = await start();
  const { page: P } = await t.device({ name: 'hab412', w: 1366, h: 768, seed: { urgm_calc_atributos_v1: estado } });
  const w = ms => P.waitForTimeout(ms);
  const errs = []; P.on('pageerror', e => errs.push(e.message));
  await P.goto(t.base + 'fichas/?habilidades', { waitUntil: 'load' }); await w(1200);
  await P.locator('button', { hasText: /Nova habilidade/ }).first().click(); await w(400);
  await P.fill('.wz-nome', 'Fios do Mestre'); await w(100);
  // até o passo "O que ela faz"
  for (let i = 0; i < 6 && !(await P.locator('[data-wz="ef"][data-v="sv"]').count()); i++) { await P.locator('[data-wzvai]').click(); await w(250); }
  ok(await P.locator('[data-wz="ef"][data-v="sv"]').count() === 1, 'o efeito Sobrevida aparece');
  await P.locator('[data-wz="ef"][data-v="sv"]').click(); await w(200);
  await P.locator('[data-wz="svk"][data-v="p"]').click(); await w(150);
  await P.fill('[data-numin="svv"]', '25'); await P.press('[data-numin="svv"]', 'Enter'); await w(100);
  await P.locator('[data-wz="svem"][data-v="ambos"]').click(); await w(150);
  await P.locator('[data-wz="svdur"][data-v="r"]').click(); await w(150);
  ok(await P.locator('[data-numin="svd"]').count() === 1, 'as rodadas aparecem');
  await P.locator('[data-wz="ef"][data-v="inv"]').click(); await w(200);
  await P.fill('[data-wzt="invnome"]', 'Arlequim');
  await P.locator('[data-wzvai]').click(); await w(200);      // (lote 506) a tela dos atributos
  await P.locator('[data-wz="iak"][data-v="jogador"]').click(); await w(200);
  await P.locator('[data-wz="iaf"][data-v="FOR:CAN"]').click(); await w(150);
  await P.fill('[data-numin="iajFOR"]', '20'); await P.press('[data-numin="iajFOR"]', 'Enter'); await w(100);
  await P.locator('[data-wz="iaf"][data-v="DES:"]').click(); await w(150);
  await P.locator('[data-wzvai]').click(); await w(200);
  await P.locator('[data-wz="ikadd"]').click(); await w(150);
  await P.fill('[data-wzt="ikn0"]', 'Lâmina');
  await P.locator('[data-wz="ikk"][data-v="0:magia"]').click(); await w(150);
  ok(await P.locator('[data-numin="ikal0"]').count() === 1, 'o ataque mágico tem alcance');
  if (process.env.TC_SCRATCH) await P.screenshot({ path: process.env.TC_SCRATCH + '/l412-ed.png', fullPage: false });
  const sp = await P.evaluate(() => { const f = window.__habEd && window.__habEd(); return f; });
  // salva e lê o que ficou na biblioteca
  for (let i = 0; i < 8 && !(await P.locator('button', { hasText: /^(Salvar|Criar)/ }).count()); i++) { await P.locator('[data-wzvai]').click(); await w(200); }
  await P.locator('button', { hasText: /^(Salvar|Criar)/ }).first().click(); await w(400);
  const bib = await P.evaluate(() => { try { return JSON.parse(localStorage.getItem('tc:habBib') || '[]'); } catch (e) { return []; } });
  const h = bib.find(x => x && x.nome === 'Fios do Mestre');
  console.log(JSON.stringify(h && h.sp));
  ok(h && h.sp.sv && h.sp.sv.k === 'p' && h.sp.sv.v === 25 && h.sp.sv.em === 'ambos' && h.sp.sv.dur === 3, 'a sobrevida guardada: 25%, nos dois, 3 rodadas');
  ok(h && h.sp.inv && h.sp.inv.atr && h.sp.inv.atr.k === 'jogador' && h.sp.inv.atr.m.FOR[0] === 'CAN' && h.sp.inv.atr.m.FOR[1] === 20 && !h.sp.inv.atr.m.DES, 'os atributos herdados: FOR da CAN +20%, DES sem');
  ok(h && h.sp.inv.atk && h.sp.inv.atk[0].n === 'Lâmina' && h.sp.inv.atk[0].k === 'magia' && h.sp.inv.atk[0].a === 'CAN', 'o ataque mágico (rola CAN)');
  ok(!errs.length, 'sem erros: ' + errs.join(' | '));
  await t.close(); end();
})();
