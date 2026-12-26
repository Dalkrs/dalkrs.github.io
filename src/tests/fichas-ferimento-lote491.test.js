// Lote 491: na ficha (Quem é), o tipo de sangue ou ferimento, com a sugestão pela raça e a prévia; e no editor de habilidade e no Bestiário.
const R = require('../../tc/rules.js'), F = require('../../tc/ferimentos.js'), H = require('../../tc/habilidades.js');
const { start, checker } = require('./lib');
const { ok, end } = checker();
for (const [s, k] of [['Mecanoide', 'pecas'], ['Morto-vivo', 'po'], ['Golem de pedra', 'rocha'], ['Kitsune Nirus - Druida', ''], ['Antro Esquilo - Inventora', ''], ['Dente', ''], ['Humana/Sacerdote', '']]) ok(F.sugere(s) === k, `${s}: ${F.sugere(s) || 'sangue'}`);
ok(F.LISTA.every(([k]) => { const x = H.normSp ? 1 : 1, s = require('fs').readFileSync(__dirname + '/../../tc/habilidades.js', 'utf8'); return k === 'sangue' || new RegExp('[(|]' + k + '[|)]').test(s); }), 'o editor de habilidade aceita todos os tipos');
const estado = JSON.stringify({ v: 1, cfg: R.cfgPadrao(), personagens: [Object.assign(R.personagemPadrao('Dain'), { id: 'pc_d', raca: 'Mecanoide' })], situacoes: [], tabelas: [], log: [], bib: { nome: 'Bib', arvores: [] }, sel: 'pc_d', aba: 'fichas', abaFicha: 'atributos' });
(async () => {
  const t = await start(), { page: P } = await t.device({ name: 'fer491', w: 1366, h: 768, seed: { urgm_calc_atributos_v1: estado } }), w = ms => P.waitForTimeout(ms), errs = []; P.on('pageerror', e => errs.push(e.message));
  await P.goto(t.base + 'fichas/', { waitUntil: 'load' }); await w(1200);
  if (!(await P.locator('#f_residuo').isVisible().catch(() => false))) { const b = P.locator('button', { hasText: /^\s*(Editar|Construir|Preparar)/ }).first(); if (await b.count()) await b.click(); await w(400); }
  ok(await P.locator('#f_residuo').count() === 1, 'o campo está em Quem é'); ok(/Automático, pela raça: Engrenagens/.test(await P.locator('#f_residuo option').first().innerText().catch(() => '') || await P.evaluate(() => document.querySelector('#f_residuo').options[0].textContent)), 'sugere pela raça'); ok(await P.locator('#f_residuo_pv canvas').count() === 4, 'a prévia com os 4 estados');
  await P.selectOption('#f_residuo', 'sazul'); await w(300); await P.locator('#f_residuo').scrollIntoViewIfNeeded(); if (process.env.TC_SCRATCH) await P.screenshot({ path: process.env.TC_SCRATCH + '/l491-ficha.png' });
  const g = () => P.evaluate(() => JSON.parse(localStorage.getItem('urgm_calc_atributos_v1')).personagens[0].residuo); await w(600); ok(await g() === 'sazul', 'guardou: ' + await g()); await P.selectOption('#f_residuo', ''); await w(900); ok(await g() === undefined, 'voltou ao automático');
  await P.goto(t.base + 'bestiario/', { waitUntil: 'load' }); await w(900); { const b = P.locator('button', { hasText: /Novo inimigo|Criar inimigo|Nova criatura/ }).first(); if (await b.count()) { await b.click(); await w(400); ok(await P.locator('#ed-res').count() === 1, 'o Bestiário tem o campo'); if (await P.locator('#ed-res').count()) { await P.selectOption('#ed-res', 'sfogo'); await w(200); ok(await P.locator('.fer-pv canvas').count() === 4, 'com a prévia'); if (process.env.TC_SCRATCH) { await P.locator('#ed-res').scrollIntoViewIfNeeded(); await P.screenshot({ path: process.env.TC_SCRATCH + '/l491-best.png' }); } } } else console.log('(Bestiário: sem botão de criar neste modo)'); }
  ok(!errs.length, 'sem erros: ' + errs.join(' | ')); await t.close(); end();
})();
