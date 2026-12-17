// (lote 360) A transformação que diminui: a forma de tamanho ½ (a cobra) e a que não muda o tamanho; volta ao tamanho de antes.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const r = await page.evaluate(async () => {
    const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell;
    const a = T.newToken(sc, c * 20, c * 12, { name: 'Âmia' }); S.tx('a', () => S.add('tokens', a));
    const pl = { de: a.id, hab: { id: 'ed:cobra', nome: 'Forma de Cobra' }, sp: { m: 'si', tf: { t: 3, tam: 0.5, vida: 10 } }, x: a.x, y: a.y, area: null, alvos: [] };
    T.HabAcao.aplicar(pl, T.HabAcao.padrao(pl));
    const cobra = S.get('tokens', a.id).size;
    const u = S.get('tokens', a.id);
    S.tx('golpe', () => S.upd('tokens', a.id, { bars: u.bars.map(b => (b.ref === 'forma' ? Object.assign({}, b, { v: 0 }) : b)) }));
    await new Promise(r => setTimeout(r, 100));
    const voltou = S.get('tokens', a.id).size;
    const b = T.newToken(sc, c * 26, c * 12, { name: 'Grande', size: 2 }); S.tx('b', () => S.add('tokens', b));
    const pl2 = { de: b.id, hab: { id: 'ed:sombra', nome: 'Forma de Sombra' }, sp: { m: 'si', tf: { t: 3, tam: 0, vida: 0 } }, x: b.x, y: b.y, area: null, alvos: [] };
    T.HabAcao.aplicar(pl2, T.HabAcao.padrao(pl2));
    const g = S.get('tokens', b.id);
    return { cobra, voltou, naoMuda: g.size, transf: g.conds.includes('transformado') };
  });
  console.log(JSON.stringify(r));
  ok(r.cobra === 0.5, 'a forma de cobra deixa o token tamanho ½');
  ok(r.voltou === 1, 'acabou a forma: volta ao tamanho de antes');
  ok(r.naoMuda === 2 && r.transf, '"Não muda": transforma sem mexer no tamanho');
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
