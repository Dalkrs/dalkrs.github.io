// Lote 385: o resíduo de quem se machuca (a marionete deixa Lascas e fios; Nada: nada) e as condições das marionetes.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const w = ms => page.waitForTimeout(ms);
  const ids = await page.evaluate(() => {
    const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell, bars = [{ n: 'Vida', on: true, v: 20, m: 20, c: '#c00' }];
    const pq = T.newToken(sc, c * 20, c * 12, { name: 'Mão' }); S.tx('q', () => S.add('tokens', pq));
    const pl = { de: pq.id, hab: { id: 'ed:col', nome: 'Colombina', mk: 'nada' }, sp: { m: 'ponto', inv: { nome: 'Colombina', cor: '#553388', vida: 20, tam: 1, n: 1, t: 3, res: 'lascas' } }, x: c * 22, y: c * 12, area: null, alvos: [] };
    T.HabAcao.aplicar(pl, T.HabAcao.padrao(pl));
    const col = S.scene().tokens.find(k => k.name === 'Colombina');
    const nada = T.newToken(sc, c * 8, c * 8, { name: 'Fantasma', res: 'nada' }); nada.bars = bars.map(b => Object.assign({}, b)); S.tx('n', () => S.add('tokens', nada));
    return { col: col && col.id, res: col && col.res, nada: nada.id };
  });
  ok(ids.res === 'lascas', 'a marionete invocada guarda o resíduo da habilidade: ' + ids.res);
  await page.evaluate(ids => { __tc.Marcas.sangueDoGolpe(ids.col, 12, 20); __tc.Marcas.sangueDoGolpe(ids.nada, 12, 20); }, ids); await w(300);
  const ms = await page.evaluate(() => __tc.Store.scene().shapes.filter(s => s.k === 'marca').map(s => s.m));
  ok(ms.length >= 1 && ms.every(m => m === 'lascas'), 'o golpe na marionete deixa Lascas e fios (e o "Nada" não deixa nada): ' + JSON.stringify(ms));
  await page.screenshot({ path: '/tmp/scr/l385.png' });
  ok(await page.evaluate(() => __tc.Marcas.limpar(__tc.Store.scene(), 'sangue')) >= 1 && await page.evaluate(() => __tc.Store.scene().shapes.filter(s => s.k === 'marca').length) === 0, '"Limpar o sangue" leva os resíduos junto');
  const cs = await page.evaluate(() => ['laminasNeon', 'tremor', 'membroDeslocado'].map(id => { const c = __tc.CONDS.find(x => x.id === id); return c && c.r === 'Marionetista' && !!__tc.ICONS[c.i]; }));
  ok(cs.every(Boolean), 'as 3 condições das marionetes existem, com ícone: ' + JSON.stringify(cs));
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
