// (lote 331) O tamanho da zona: o raio próprio (sp.z.r), o +Zona dos graus, e a zona que cresce, diminui ou pulsa na vez
// de quem lançou.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 820 }); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  page.on('pageerror', e => console.log('PERR', e.message));
  const ids = await ev(() => {
    const { Store, newToken } = __tc, sc = Store.scene();
    const A = newToken(sc, 3 * sc.cell, 6 * sc.cell, { name: 'Maga' }), B = newToken(sc, 12 * sc.cell, 6 * sc.cell, { name: 'Ogro' });
    Store.tx('Criar', () => { Store.add('tokens', A); Store.add('tokens', B); });
    return [A.id, B.id];
  });
  const usa = async (sp, x, y) => {
    await ev(([id, sp]) => { const T = __tc, t = T.Store.get('tokens', id); T.HabAcao.comecar({ tok: id, barras: [] }, t, { v: 99 }, { id: 'ed:x', nome: 'Cúpula', custo: 0, sp }, () => {}); }, [ids[0], sp]);
    await ev(([x, y]) => { const c = __tc.Store.scene().cell; __tc.HabAcao.clique({ x: x * c, y: y * c }); }, [x, y]); await w(200);
  };
  const zona = () => ev(() => { const e = __tc.Store.scene().effects.slice(-1)[0]; return e ? { r: e.r, dur: e.dur, zc: e.zc } : null; });
  // o modelo: o raio e o +Zona
  const m = await ev(() => { const H = window.TC.habilidades, h = H.normHab ? null : null; const x = { nome: 'Cúpula', tipo: 'Ativo', sp: { m: 'ponto', al: 8, z: { fx: 'fogo', t: 3, r: 2, cr: { k: 'pulsa', d: 1, ate: 4 } } }, graus: [{ mais: { zr: 2 } }] };
    const n = (H.norm || H.normalizar || H.limpar)(x); const e0 = H.efetiva(n, 0), e1 = H.efetiva(n, 1); return { z0: e0.sp.z, z1: e1.sp.z }; });
  console.log(JSON.stringify(m));
  chk(m.z0.r === 2 && m.z0.cr.k === 'pulsa' && m.z1.r === 4, 'o raio da zona (2) e o +Zona do grau (4)');
  await ev(ids => { const { Act, Store } = __tc; Act.turnPatch(x => { x.list = []; x.on = false; x.round = 1; x.cur = null; }, 'Limpar'); Act.turnAdd(ids.map(id => Store.get('tokens', id))); Act.turnStep(1); }, ids); await w(100);
  await usa({ m: 'ponto', al: 30, z: { fx: 'fogo', t: 6, r: 2, cr: { k: 'cresce', d: 1, ate: 4 } } }, 9, 9);
  let z = await zona(); chk(z && z.r === 2 && z.zc && z.zc.k === 'cresce', 'a zona nasce com o raio dela (2): ' + JSON.stringify(z));
  const passo = async () => { await ev(() => __tc.Act.turnStep(1)); await w(80); await ev(() => __tc.Act.turnStep(1)); await w(80); };
  await passo(); z = await zona(); chk(z.r === 3, 'na vez de quem lançou, cresce 1: ' + z.r);
  await passo(); await passo(); z = await zona(); chk(z.r === 4, 'e para no máximo (4): ' + z.r);
  // diminui até sumir
  await usa({ m: 'ponto', al: 30, z: { fx: 'gelo', t: 9, r: 2, cr: { k: 'diminui', d: 1, ate: 0 } } }, 14, 12);
  const n0 = await ev(() => __tc.Store.scene().effects.length);
  await passo(); z = await zona(); chk(z.r === 1, 'diminui 1: ' + z.r);
  await passo(); chk(await ev(() => __tc.Store.scene().effects.length) === n0 - 1, 'no 0, a zona some');
  // pulsa
  await usa({ m: 'ponto', al: 30, z: { fx: 'arcano', t: 9, r: 1, cr: { k: 'pulsa', d: 1, ate: 3 } } }, 6, 12);
  const rs = []; for (let k = 0; k < 4; k++) { await passo(); rs.push((await zona()).r); }
  chk(JSON.stringify(rs) === '[2,3,2,1]', 'pulsa: 1 → 2 → 3 → 2 → 1: ' + JSON.stringify(rs));
  console.log(`lote331: ${ok} ok, ${fail} falhou`);
  await t.close(); process.exit(fail ? 1 : 0);
})();
