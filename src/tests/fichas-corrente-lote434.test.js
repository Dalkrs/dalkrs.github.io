// Lote 434: no editor, "Pula para outros alvos?" (a corrente), os graus com + Pulos, e as marcas novas.
const R = require('../../tc/rules.js'), H = require('../../tc/habilidades.js');
const { start, checker } = require('./lib'); const { ok, end } = checker();
ok(H.norm({ nome: 'x', sp: { m: 'ponto', cad: { n: 2 } } }).sp.cad === undefined && H.norm({ nome: 'x', sp: { m: 'alvo', f: 'circ', cad: { n: 2 } } }).sp.cad === undefined && H.norm({ nome: 'x', sp: { m: 'alvo', cad: { n: 99, d: 0 } } }).sp.cad.n === 12, 'a corrente só vale num alvo, sem área');
const estado = JSON.stringify({ v: 1, cfg: R.cfgPadrao(), personagens: [Object.assign(R.personagemPadrao('Dain'), { id: 'pc_d' })], situacoes: [], tabelas: [], log: [], bib: { nome: 'Bib', arvores: [] }, sel: 'pc_d', aba: 'atributos' });
const bibIni = JSON.stringify([H.molde({ id: 'hm_cor', nome: 'Corrente elétrica', tipo: 'Ativo', el: 'TROVAO', an: 'raio', autor: 'mestre', custo: { b: 'Mana', v: 3 }, sp: { m: 'alvo', al: 9, d: 2 }, graus: [{ pts: 20, txt: 'Salta para mais um' }] })]);
(async () => {
  const t = await start(); const { page: P } = await t.device({ name: 'cor434', w: 1366, h: 768, seed: { urgm_calc_atributos_v1: estado, 'tc:habBib': bibIni } });
  const w = ms => P.waitForTimeout(ms), errs = []; P.on('pageerror', e => errs.push(e.message)); const foto = n => (process.env.TC_SCRATCH ? P.screenshot({ path: process.env.TC_SCRATCH + '/l434e-' + n + '.png' }) : 0);
  const vai = async sel => { for (let i = 0; i < 7 && !(await P.locator('.modal.itjanela ' + sel).count()); i++) { await P.locator('[data-wzvai]').click(); await w(200); } };
  await P.goto(t.base + 'fichas/?habilidades', { waitUntil: 'load' }); await w(1200); await P.locator('[data-bed="hm_cor"]').click(); await w(400);
  await vai('[data-wz="cad"]'); await P.locator('[data-wz="cad"][data-v="1"]').click(); await w(150);
  await P.locator('[data-num="cadn"][data-d="1"]').click(); await w(100); await P.locator('[data-num="cadch"][data-d="1"]').click(); await w(100); await P.locator('[data-wz="cadpa"][data-v="1"]').click(); await w(150);
  await P.locator('[data-wz="cadpa"]').first().scrollIntoViewIfNeeded(); await foto('corrente');
  ok(await P.locator('[data-wz="mk"]').count() === 2 + H.TOQUES.length && H.TOQUES.length === 20, 'as marcas novas estão na lista');
  await vai('.wz-mais, details summary:has-text("pulos")'); ok(await P.locator('summary', { hasText: 'pulos' }).count() > 0, 'o grau oferece + Pulos'); await foto('graus');
  await P.locator('[data-hok2]').click(); await w(500);
  const h = (await P.evaluate(() => JSON.parse(localStorage.getItem('tc:habBib') || '[]'))).find(x => x.id === 'hm_cor');
  ok(h && JSON.stringify(h.sp.cad) === JSON.stringify({ n: 2, d: 1, p: 1, q: 'i', ch: 1, pa: 1 }), 'guardou a corrente — ' + JSON.stringify(h && h.sp));
  ok(!errs.length, 'sem erros: ' + errs.join(' | ')); await t.close(); end();
})();
