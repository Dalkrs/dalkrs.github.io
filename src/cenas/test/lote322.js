// (lote 322) Os efeitos especiais das habilidades (sp.ex), etapa 1: o portal (entrada e saída em dois cliques; só os
// aliados; tiros pelo portal), parar o tempo (a vez passa), acelerar (joga de novo), lentidão (fim da fila), rebobinar
// (o lugar e a Vida da rodada de antes), premonição (o próximo dado já sabido), envelhecer e o eco.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 820 }); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  page.on('pageerror', e => console.log('PERR', e.message));
  const F = process.env.FOTOS;
  const ids = await ev(() => {
    const { Store, newToken } = __tc, sc = Store.scene();
    const mk = (n, x, lado) => { const a = newToken(sc, x * sc.cell, 6 * sc.cell, { name: n }); a.lado = lado; a.bars = [{ n: 'Vida', v: 30, m: 30, c: '#d9534f', k: 'bar', on: true, vis: '' }]; return a; };
    const A = mk('Maga', 3, 'Aliado'), B = mk('Ogro', 12, 'Inimigo'), C = mk('Ladino', 5, 'Aliado');
    Store.tx('Criar', () => { Store.add('tokens', A); Store.add('tokens', B); Store.add('tokens', C); });
    const v = __tc.App.view; v.z = 0.8; v.x = 0; v.y = 2 * sc.cell; __tc.Render.request();
    return [A.id, B.id, C.id];
  });
  const usa = async (sp, cliques) => {
    await ev(([id, sp]) => { const T = __tc, t = T.Store.get('tokens', id); T.HabAcao.comecar({ tok: id, barras: [] }, t, { v: 99 }, { id: 'ed:x', nome: 'Teste', custo: 0, sp }, () => {}); }, [ids[0], sp]);
    for (const [x, y] of cliques) await ev(([x, y]) => { const c = __tc.Store.scene().cell; __tc.HabAcao.clique({ x: x * c, y: y * c }); }, [x, y]);
    await w(150);
  };
  // 1) o portal: dois cliques; só os aliados passam
  await ev(() => { const c = __tc.Store.scene().cell; __tc.HabAcao.mover({ x: 6 * c, y: 9 * c }); });
  await usa({ m: 'ponto', al: 30, r: 1, ex: { k: 'portal', t: 3, q: 'aliados', tr: 1 } }, [[6, 10]]);
  chk(await ev(() => __tc.HabAcao.ativa()), 'depois do 1º clique, a mira espera a saída');
  await ev(() => { const c = __tc.Store.scene().cell; __tc.HabAcao.mover({ x: 16 * c, y: 10 * c }); }); await w(100);
  if (F) await page.screenshot({ path: F + '/l322-portal-mira.png' });
  await ev(() => { const c = __tc.Store.scene().cell; __tc.HabAcao.clique({ x: 16 * c, y: 10 * c }); }); await w(200);
  const pt = await ev(() => __tc.Store.scene().effects.find(e => e.fx === 'portal'));
  chk(pt && pt.pq === 'aliados' && pt.ptr === 1, 'o portal tem entrada, saída, quem passa e os tiros');
  const anda = async (id, x, y) => { await ev(([id, x, y]) => { const S = __tc.Store, c = S.scene().cell, t = S.get('tokens', id); S.tx('mover', () => S.upd('tokens', id, { x: x * c - t.size * c / 2, y: y * c - t.size * c / 2 })); }, [id, x, y]); await w(150); return ev(id => { const t = __tc.Store.get('tokens', id), c = __tc.Store.scene().cell; return [Math.round((t.x + c / 2) / c), Math.round((t.y + c / 2) / c)]; }, id); };
  const pC = await anda(ids[2], 6, 10);
  chk(Math.abs(pC[0] - 16) <= 1, 'o aliado atravessa (foi para ' + pC + ')');
  const pB = await anda(ids[1], 6, 10);
  chk(Math.abs(pB[0] - 6) <= 1, 'o inimigo não passa (ficou em ' + pB + ')');
  // 2) o tempo: combate com os três (cada um no seu canto)
  await ev(ids => { const S = __tc.Store, c = S.scene().cell; S.tx('separar', () => { S.upd('tokens', ids[0], { x: 2 * c, y: 3 * c }); S.upd('tokens', ids[1], { x: 9 * c, y: 3 * c }); S.upd('tokens', ids[2], { x: 2 * c, y: 13 * c }); }); }, ids); await w(150);
  await ev(ids => { const { Act, Store } = __tc; Act.turnPatch(x => { x.list = []; x.on = false; x.round = 1; x.cur = null; }, 'Limpar'); Act.turnAdd(ids.map(id => Store.get('tokens', id))); }, ids);
  await ev(() => __tc.Act.turnStep(1)); await w(100);
  const vez = () => ev(() => { const sc = __tc.Store.scene(), e = sc.turn.list.find(x => x.id === sc.turn.cur); return (sc.tokens.find(t => t.id === e.token) || {}).name + '@' + sc.turn.round; });
  const ordem = await ev(() => __tc.Store.scene().turn.list.map(e => __tc.Store.get('tokens', e.token).name));
  // parar o tempo no Ogro
  await usa({ m: 'alvo', al: 30, ex: { k: 'parar', t: 2 } }, []);
  await ev(id => { const T = __tc, t = T.Store.get('tokens', id), c = T.Store.scene().cell; T.HabAcao.clique({ x: t.x + c / 2, y: t.y + c / 2 }); }, ids[1]); await w(200);
  chk(await ev(id => __tc.Store.get('tokens', id).conds.includes('tempoParado'), ids[1]), 'Parar o tempo: o Ogro fica "Parado no tempo"');
  const seq = []; for (let i = 0; i < 4; i++) { seq.push(await vez()); await ev(() => __tc.Act.turnStep(1)); await w(80); }
  chk(!seq.slice(1).some(s => s.startsWith('Ogro')), 'a vez passa por cima do parado: ' + seq.join(' → ') + ' (ordem ' + ordem.join(',') + ')');
  if (F) await page.screenshot({ path: F + '/l322-tempo.png' });
  // acelerar o Ladino: joga de novo
  await ev(id => { const S = __tc.Store, t = S.get('tokens', id); S.tx('x', () => S.upd('tokens', id, { conds: t.conds.filter(c => c !== 'tempoParado'), cinfo: {} })); }, ids[1]);
  await usa({ m: 'alvo', al: 30, ex: { k: 'acelerar', t: 3 } }, []);
  await ev(id => { const T = __tc, t = T.Store.get('tokens', id), c = T.Store.scene().cell; T.HabAcao.clique({ x: t.x + c / 2, y: t.y + c / 2 }); }, ids[2]); await w(150);
  let s2 = []; for (let i = 0; i < 5; i++) { s2.push(await vez()); await ev(() => __tc.Act.turnStep(1)); await w(60); }
  chk(s2.filter(x => x.startsWith('Ladino')).length >= 2 && /Ladino@(\d+) → Ladino@\1/.test(s2.join(' → ')), 'acelerado: o Ladino joga duas vezes — ' + s2.join(' → '));
  // lentidão no Ogro: vai para o fim da fila
  await usa({ m: 'alvo', al: 30, ex: { k: 'lentidao', t: 3 } }, []);
  await ev(id => { const T = __tc, t = T.Store.get('tokens', id), c = T.Store.scene().cell; T.HabAcao.clique({ x: t.x + c / 2, y: t.y + c / 2 }); }, ids[1]); await w(150);
  let s3 = []; for (let i = 0; i < 6; i++) { s3.push(await vez()); await ev(() => __tc.Act.turnStep(1)); await w(60); }
  const r3 = s3.map(x => x.split('@')), umaRodada = r3.filter(x => x[1] === r3[r3.length - 1][1]).map(x => x[0]);
  chk(await ev(() => { const sc = __tc.Store.scene(); return sc.turn.list.some(e => e.lento); }), 'lento: o Ogro foi para o fim da fila — ' + s3.join(' → '));
  // rebobinar: a Vida e o lugar da rodada de antes
  await ev(id => { const S = __tc.Store, t = S.get('tokens', id); S.tx('golpe', () => S.upd('tokens', id, { bars: [Object.assign({}, t.bars[0], { v: 5 })], x: t.x + S.scene().cell * 3 })); }, ids[1]);
  await usa({ m: 'alvo', al: 30, ex: { k: 'rebobinar', t: 1 } }, []);
  await ev(id => { const T = __tc, t = T.Store.get('tokens', id), c = T.Store.scene().cell; T.HabAcao.clique({ x: t.x + c / 2, y: t.y + c / 2 }); }, ids[1]); await w(150);
  chk(await ev(id => __tc.Store.get('tokens', id).bars[0].v, ids[1]) > 5, 'rebobinar: a Vida volta');
  // premonição: o próximo dado sai no % guardado
  await usa({ m: 'alvo', al: 30, ex: { k: 'premonicao', t: 1 } }, []);
  await ev(id => { const T = __tc, t = T.Store.get('tokens', id), c = T.Store.scene().cell; T.HabAcao.clique({ x: t.x + c / 2, y: t.y + c / 2 }); }, ids[1]); await w(150);
  const p = await ev(id => (__tc.Store.get('tokens', id).cinfo.premonicao || {}).p, ids[1]);
  const r = await ev(id => __tc.Especial.noDado(id, __tc.Combate.rolarFixa(50, 10)), ids[1]);
  chk(p > 0 && r.dieValue === Math.max(1, Math.ceil(p / 100 * r.die)) && !(await ev(id => __tc.Store.get('tokens', id).conds.includes('premonicao'), ids[1])), `premonição: ${p}% → ${r.dieValue} no d${r.die}, e acaba`);
  // envelhecer
  await usa({ m: 'alvo', al: 30, ex: { k: 'envelhecer', t: 2 } }, []);
  await ev(id => { const T = __tc, t = T.Store.get('tokens', id), c = T.Store.scene().cell; T.HabAcao.clique({ x: t.x + c / 2, y: t.y + c / 2 }); }, ids[1]); await w(150);
  chk(await ev(id => __tc.Store.get('tokens', id).conds.includes('envelhecido'), ids[1]), 'envelhecer: "Envelhecido"');
  // o eco: uma zona que volta na rodada seguinte
  const z0 = await ev(() => __tc.Store.scene().effects.filter(e => e.fx === 'fogo').length);
  await usa({ m: 'ponto', al: 30, f: 'circ', r: 1, q: 'i', z: { fx: 'fogo', t: 1 }, ex: { k: 'eco', t: 1 } }, [[9, 4]]);
  for (let i = 0; i < 4; i++) { await ev(() => __tc.Act.turnStep(1)); await w(400); }
  const z1 = await ev(() => __tc.Store.scene().effects.filter(e => e.fx === 'fogo').length);
  chk(await ev(() => __tc.Especial._ecos.length) === 0, 'o eco aconteceu e saiu da fila (fogo: ' + z0 + ' → ' + z1 + ')');
  if (F) await page.screenshot({ path: F + '/l322-fim.png' });
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
