// Lote 426: no editor de habilidade, a cor, a saturação, o brilho e a forma da zona, a aura no personagem, a cor da
// animação e as animações novas. E o conserto: abrir uma habilidade e salvar guarda o elemento, o tipo de dano, a marca
// de proibida e o custo de manter (sumiam desde o lote 381).
const R = require('../../tc/rules.js');
const { start, checker } = require('./lib');
const { ok, end } = checker();
const estado = JSON.stringify({ v: 1, cfg: R.cfgPadrao(), personagens: [Object.assign(R.personagemPadrao('Dain'), { id: 'pc_d' })], situacoes: [], tabelas: [], log: [], bib: { nome: 'Bib', arvores: [] }, sel: 'pc_d', aba: 'fichas' });
const velha = { id: 'hb_velha01', nome: 'Bola de Fogo', desc: 'Explode.', tipo: 'Ativo', cat: 'classe', vin: 'Mago', el: 'FOGO', td: 'canal', proib: true, man: 2, custo: { b: 'Mana', v: 8 }, sp: { m: 'ponto', al: 8, f: 'circ', r: 2, q: 'i', d: 2, z: { fx: 'fogo', t: 3 } } };
(async () => {
  const t = await start();
  const { page: P } = await t.device({ name: 'hab426', w: 1366, h: 768, seed: { urgm_calc_atributos_v1: estado, 'tc:habBib': JSON.stringify([velha]) } });
  const w = ms => P.waitForTimeout(ms), errs = []; P.on('pageerror', e => errs.push(e.message));
  const bib = n => P.evaluate(n => { try { return JSON.parse(localStorage.getItem('tc:habBib') || '[]').find(x => x && x.nome === n); } catch (e) { return null; } }, n);
  const salvar = async () => { for (let i = 0; i < 9 && !(await P.locator('button:visible', { hasText: /^(Salvar|Criar)/ }).count()); i++) { await P.locator('[data-wzvai]').click(); await w(200); } await P.locator('button:visible', { hasText: /^(Salvar|Criar)/ }).first().click(); await w(400); };
  await P.goto(t.base + 'fichas/?habilidades', { waitUntil: 'load' }); await w(1200);
  // ---- a de antes: abrir e salvar não perde nada
  await P.locator('button:visible', { hasText: /^Editar/ }).first().click(); await w(400);
  await salvar(); let h = await bib('Bola de Fogo');
  ok(h && h.el === 'FOGO' && h.td === 'canal' && h.proib && h.man === 2, 'abrir e salvar guarda o elemento, o tipo, a proibida e o manter: ' + JSON.stringify(h && [h.el, h.td, h.proib, h.man]));
  // ---- a cor e a forma da zona
  await P.locator('button:visible', { hasText: /^Editar/ }).first().click(); await w(400);
  for (let i = 0; i < 6 && !(await P.locator('[data-zfx]').count()); i++) { await P.locator('[data-wzvai]').click(); await w(200); }
  ok(await P.locator('[data-zfx] optgroup').count() === 7, 'as zonas em grupos: ' + await P.locator('[data-zfx] optgroup').count());
  await P.locator('[data-wz="zcor"][data-v^="#4a8aff"]').click(); await w(150);
  await P.locator('[data-wz="zf"][data-v="anel"]').click(); await w(150);
  await P.locator('[data-zregua="sat"]').evaluate(i => { i.value = 150; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }); await w(100);
  await P.locator('[data-zfx]').scrollIntoViewIfNeeded(); await P.screenshot({ path: '/tmp/l426-ed-zona.png' });
  for (let i = 0; i < 3 && !(await P.locator('[data-wz="forma"]').count()); i++) { await P.locator('[data-wzvai]').click(); await w(200); }
  ok(await P.locator('[data-wz="forma"]').count() === 13, 'as formas da área: ' + await P.locator('[data-wz="forma"]').count());
  for (const f of ['anel', 'cruz', 'lua', 'estrela', 'mancha', 'quad']) { await P.locator(`[data-wz="forma"][data-v="${f}"]`).click(); await w(120); const n = await P.locator('[data-hex] polygon').evaluateAll(l => l.filter(p => !/rgba\(255,255,255,.05\)|e8c27a/.test(p.getAttribute('fill'))).length); ok(n >= 4, 'o desenho da área ' + f + ': ' + n + ' hexágonos'); }
  await P.locator('[data-wz="forma"][data-v="estrela"]').click(); await w(150); await P.screenshot({ path: '/tmp/l426-ed-onde.png' });
  // ---- a animação nova e a cor dela
  for (let i = 0; i < 6 && !(await P.locator('[data-wz="an"]').count()); i++) { await P.locator('[data-wzvai]').click(); await w(200); }
  if (!(await P.locator('[data-wz="an"][data-v="espadas"]').isVisible())) await P.locator('summary', { hasText: 'Animação no mapa' }).click();
  await w(100); await P.locator('[data-wz="an"][data-v="espadas"]').click(); await w(150); await P.locator('[data-wz="ancor"][data-v^="#a05aff"]').click(); await w(150); await P.screenshot({ path: '/tmp/l426-ed-anim.png' });
  await salvar(); h = await bib('Bola de Fogo');
  ok(h && h.sp.f === 'estrela' && h.sp.z.f === 'anel' && h.sp.z.cor === '#4a8aff' && h.sp.z.sat === 150 && h.an === 'espadas' && h.cor === '#a05aff' && h.el === 'FOGO', 'tudo guardado: ' + JSON.stringify(h && [h.sp.f, h.sp.z, h.an, h.cor, h.el]));
  // ---- a aura
  await P.locator('button:visible', { hasText: /^Editar/ }).first().click(); await w(400);
  for (let i = 0; i < 6 && !(await P.locator('[data-zfx]').count()); i++) { await P.locator('[data-wzvai]').click(); await w(200); }
  await P.selectOption('[data-zfx]', 'aChamas'); await w(200);
  ok(await P.locator('[data-wz="zf"]').count() === 0 && /vai junto com o personagem/.test(await P.locator('[data-wzcorpo]').innerText()), 'a aura avisa que anda com o personagem, e não tem forma');
  ok(!errs.length, 'sem erros: ' + errs.join(' | '));
  await t.close(); end();
})();
