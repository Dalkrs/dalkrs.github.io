// (lote 240) As construções: as habilidades levantam estacas, domo, barricada, muralhas, gaiola, torre, pontes e espelho.
const { open } = require('./lib');
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  const IDS = ['estacas', 'domo', 'barricada', 'muralhaFogo', 'gaiola', 'muralhaOssos', 'muralhaSombras', 'torreVigia', 'ponteGelo', 'pontePedra', 'espelho'];
  chk(await ev(ids => ids.every(id => !!__tc.FX.P[id] && __tc.FX.P[id].g === 'obras') && window.TC.habilidades.ZONAS.filter(z => ids.includes(z[0])).length === ids.length, IDS), 'as 11 construções existem nas Cenas e no editor');
  const ids = await ev(() => {
    const { Store, newToken } = __tc, sc = Store.scene();
    const a = newToken(sc, 6 * sc.cell, 6 * sc.cell, { name: 'Maga' }), b = newToken(sc, 12 * sc.cell, 6 * sc.cell, { name: 'Ogro' });
    Store.tx('Criar', () => { Store.add('tokens', a); Store.add('tokens', b); });
    return { a: a.id, b: b.id };
  });
  const centro = id => ev(id => { const { Store } = __tc, sc = Store.scene(), t = Store.get('tokens', id); return { x: t.x + t.size * sc.cell / 2, y: t.y + t.size * sc.cell / 2 }; }, id);
  const usar = (sp, nome) => ev(([ids, sp, nome]) => { const { Store, HabAcao } = __tc; return HabAcao.comecar({}, Store.get('tokens', ids.a), { v: 1e9 }, { id: 'ed:' + nome, nome, sp, custo: 0, desc: nome }, () => {}); }, [ids, sp, nome]);
  // o domo, em volta de quem usa: com vida e barrando a passagem
  await usar({ m: 'volta', r: 2, q: 't', z: { fx: 'domo', t: 3 } }, 'Domo'); await w(250);
  const d = await ev(() => { const e = __tc.Store.scene().effects.find(x => x.fx === 'domo'); return e ? { k: e.k, pv: e.pv, barra: !!__tc.FX.P.domo.barra } : null; });
  chk(d && d.k === 'circ' && d.pv === 40 && d.barra, 'o Domo em volta de quem usa, com 40 de vida, barra a passagem: ' + JSON.stringify(d));
  // a gaiola no alvo: uma cédula, com vida
  await usar({ m: 'alvo', al: 8, q: 'i', z: { fx: 'gaiola', t: 3 } }, 'Gaiola');
  const pb = await centro(ids.b); await ev(p => __tc.HabAcao.clique(p), pb); await w(300);
  const g = await ev(() => { const e = __tc.Store.scene().effects.find(x => x.fx === 'gaiola'); return e ? { k: e.k, r: e.r, pv: e.pv } : null; });
  chk(g && g.k === 'quad' && g.r === 0.5 && g.pv === 20, 'a Gaiola em volta do alvo, numa cédula, com 20 de vida: ' + JSON.stringify(g));
  // todas desenhadas (a foto)
  await ev(ids => { const { Store } = __tc, sc = Store.scene(), c = sc.cell; Store.tx('Todas', () => ids.forEach((fx, i) => { const P = __tc.FX.P[fx], k = P.k || 'circ';
    Store.add('effects', { id: 'o' + i, fx, k, x: (3 + (i % 4) * 5) * c, y: (12 + Math.floor(i / 4) * 4) * c, r: k === 'line' ? 3 : k === 'quad' ? 0.5 : 1.5, w: 1, rw: 3, rh: 2, ang: 60, dir: 0, pow: 0.8, token: null, gm: false, seed: 7 + i, dur: 0, dur0: 0, at: null, apply: null }); })); }, IDS);
  await w(500);
  if (process.env.FOTOS) await page.screenshot({ path: process.env.FOTOS + '/l240-obras.png' });
  chk(await ev(() => __tc.Render.stats ? !__tc.Render.stats.fail : true), 'o mapa desenha todas sem erro');
  console.log(fail ? `${ok} verificações passaram, ${fail} falharam` : `${ok} verificações passaram`);
  await t.close(); process.exit(fail ? 1 : 0);
})();
