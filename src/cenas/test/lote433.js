// (lote 432) O botão Manter desconta a Mana de verdade: no NPC sem ficha e no personagem com ficha; sem Mana, não deixa.
const { open } = require('./lib');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t, ev = (f, a) => page.evaluate(f, a), w = ms => page.waitForTimeout(ms || 250);
  const ids = await ev(() => { const { Store, newToken, Fichas } = __tc, sc = Store.scene();
    window.__m = 8; Fichas.arvore = () => ({ id: 'aMago', nome: 'Mago', categoria: 'classe', barraDef: { simples: true, nome: 'Mana', max: 20 } }); const get0 = Fichas.get; Fichas.get = c => (c === 'c1' ? { id: 'c1', ficha: { habilidades: [] }, skills: { arvores: [] }, estado: {} } : get0(c)); Fichas.barrasDeArvore = () => [{ ref: 'r_mana', v: window.__m, min: 0, max: 20, inicio: 0, arvs: ['aMago'] }]; Fichas.gravarPainel = (c, rec) => { window.__m = rec.r_mana; return true; }; Fichas.usoHab = () => null; Fichas.habilidades = () => [];
    const a = newToken(sc, 8 * sc.cell, 6 * sc.cell, { name: 'Homem' }), b = newToken(sc, 10 * sc.cell, 6 * sc.cell, { name: 'Mulher' }), c = newToken(sc, 12 * sc.cell, 6 * sc.cell, { name: 'Mago', char: 'c1' });
    Store.tx('Criar', () => { for (const x of [a, b, c]) Store.add('tokens', x); const e = de => ({ enc: 'def', encDe: de, encR: 0, encC: 1, encN: 'Definhar' }); Store.upd('tokens', b.id, { conds: ['fraco', 'lento'], cinfo: { fraco: e(a.id), lento: e(c.id) } }); });
    return { a: a.id, b: b.id, c: c.id }; });
  await ev(id => { __tc.setSel([{ c: 'tokens', id }]); __tc.UI.openTab('sel'); }, ids.a); await w(); await page.locator('#pb-escolher').selectOption('mana'); await w();
  const mana = () => ev(id => { const b = __tc.Store.get('tokens', id).bars.find(x => x && x.ref); return b && b.v; }, ids.a);
  await ev(id => { const { Store } = __tc, t = Store.get('tokens', id); Store.tx('Mana', () => Store.upd('tokens', id, { bars: t.bars.map(b => (b.ref ? Object.assign({}, b, { v: 5 }) : b)) })); __tc.PainelBarras.abrirNpc(id); }, ids.a); await w();
  const r0 = await ev(() => { const q = document.querySelector('.pb-enc'), s = q.querySelector('b'), a = q.getBoundingClientRect(), b = s.getBoundingClientRect(); return [b.left - a.left, b.top - a.top]; });
  ok(r0[0] >= 10 && r0[1] >= 8, 'o texto do quadro não encosta na borda — ' + r0);
  if (process.env.FOTOS) await page.locator('.pb-encs').first().screenshot({ path: process.env.FOTOS + '/l433.png' });
  await page.locator('[data-a="__manter"]').first().click(); await w();
  ok(await mana() === 4, 'NPC: Manter desceu a Mana de 5 para 4 — ' + await mana());
  ok(await ev(id => __tc.PainelBarras._encsDe(__tc.Store.get('tokens', id))[0].pago, ids.a), 'e o encantamento ficou pago');
  await ev(id => { const { Store } = __tc, t = Store.get('tokens', id); __tc.Tools.undo && 0; Store.tx('Mana', () => Store.upd('tokens', id, { bars: t.bars.map(b => (b.ref ? Object.assign({}, b, { v: 0 }) : b)) })); const tn = JSON.parse(JSON.stringify(Store.scene().turn)); tn.on = true; tn.round = (tn.round || 1) + 1; Store.tx('R', () => Store.scn({ turn: tn })); }, ids.a); await w(); await ev(id => __tc.PainelBarras.abrirNpc(id), ids.a); await w(); if (!(await page.locator('[data-a="__manter"]').count())) { await ev(id => __tc.PainelBarras.abrirNpc(id), ids.a); await w(); }
  if (process.env.DBG) { console.log(await ev(id => JSON.stringify([__tc.Store.scene().turn.round, __tc.PainelBarras._encsDe(__tc.Store.get('tokens', id)), __tc.Store.get('tokens', id).bars.filter(b => b.ref), document.querySelector('#pbHost').innerText.slice(0, 300)]), ids.a)); process.exit(); }
  ok(await page.locator('[data-a="__manter"]').first().isDisabled(), 'sem Mana, o Manter fica apagado');
  await ev(id => __tc.PainelBarras.abrirNpc(id), ids.c); await w();
  await page.locator('[data-a="__manter"]:not([disabled])').first().click(); await w();
  ok(await ev(() => window.__m) === 7, 'com ficha: a Mana gravada desceu de 8 para 7 — ' + await ev(() => window.__m));
  console.log(fails ? `${fails} de ${n} falharam` : `tudo certo (${n})`); await t.close(); process.exit(fails ? 1 : 0);
})();
