// (lote 323) Os efeitos especiais, etapas 2 a 4: a mente (loucura, alucinação, paredes falsas, medo, confusão, controle,
// sussurros, cegueira), o espaço e o corpo (piscar, fenda, banimento, âncora, espelho, buraco negro, encolher, crescer,
// fantasma, invisível, petrificar, polimorfo) e o campo de batalha (muralha, levitar, elo de alma, marca de caça).
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 820 }); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  page.on('pageerror', e => console.log('PERR', e.message));
  const F = process.env.FOTOS;
  const ids = await ev(() => {
    const { Store, newToken } = __tc, sc = Store.scene();
    const mk = (n, x, y, lado, dono) => { const a = newToken(sc, x * sc.cell, y * sc.cell, { name: n }); a.lado = lado; a.owner = dono || null; a.bars = [{ n: 'Vida', v: 30, m: 30, c: '#d9534f', k: 'bar', on: true, vis: '' }]; return a; };
    const A = mk('Maga', 3, 6, 'Aliado', 'jog1'), B = mk('Ogro', 12, 6, 'Inimigo'), C = mk('Ladino', 5, 10, 'Aliado');
    Store.tx('Criar', () => { Store.add('tokens', A); Store.add('tokens', B); Store.add('tokens', C); });
    const v = __tc.App.view; v.z = 0.8; v.x = 0; v.y = 2 * sc.cell; __tc.Render.request();
    return [A.id, B.id, C.id];
  });
  const T = id => ev(id => __tc.Store.get('tokens', id), id);
  const usa = async (sp, cliques, alvo) => {
    await ev(([id, sp]) => { const T = __tc, t = T.Store.get('tokens', id); T.HabAcao.comecar({ tok: id, barras: [] }, t, { v: 99 }, { id: 'ed:x', nome: 'Teste', custo: 0, sp }, () => {}); }, [ids[0], sp]);
    for (const [x, y] of cliques) await ev(([x, y]) => { const c = __tc.Store.scene().cell; __tc.HabAcao.clique({ x: x * c, y: y * c }); }, [x, y]);
    if (alvo) await ev(id => { const T = __tc, t = T.Store.get('tokens', id), c = T.Store.scene().cell; T.HabAcao.clique({ x: t.x + t.size * c / 2, y: t.y + t.size * c / 2 }); }, alvo);
    await w(160);
  };
  const tem = async (id, c) => (await T(id)).conds.includes(c);
  const limpa = id => ev(id => { const S = __tc.Store; S.tx('x', () => S.upd('tokens', id, { conds: [], cinfo: {} })); }, id);

  // ---- a mente ----
  await usa({ m: 'alvo', al: 30, ex: { k: 'cegueira', t: 2 } }, [], ids[1]);
  chk(await tem(ids[1], 'cego'), 'cegueira: Cego');
  await usa({ m: 'alvo', al: 30, ex: { k: 'sussurros', t: 2, txt: 'ele sabe' } }, [], ids[1]);
  chk(await tem(ids[1], 'sussurros') && (await T(ids[1])).cinfo.sussurros.txt === 'ele sabe', 'sussurros: a condição e a frase do mestre');
  const il0 = await ev(() => __tc.Store.scene().tokens.filter(t => t.il).length);
  await usa({ m: 'alvo', al: 30, ex: { k: 'alucinacao', t: 2 } }, [], ids[1]);
  chk(await ev(() => __tc.Store.scene().tokens.filter(t => t.il).length) === il0 + 2 && await tem(ids[1], 'alucinando'), 'alucinação: dois inimigos falsos, só para o alvo');
  await usa({ m: 'alvo', al: 30, ex: { k: 'paredes', t: 2 } }, [], ids[2]);
  chk((await T(ids[2])).cinfo.alucinando.k === 'paredes', 'paredes falsas: guardadas no alvo');
  await usa({ m: 'alvo', al: 30, ex: { k: 'controle', t: 1 } }, [], ids[1]);
  const ctl = await T(ids[1]);
  chk(ctl.owner === 'jog1' && ctl.ctl && ctl.ctl.o === null && ctl.conds.includes('enfeiticado'), 'controle mental: o dono vira o de quem lançou');
  await ev(id => { const S = __tc.Store, t = S.get('tokens', id), i = Object.assign({}, t.cinfo); delete i.enfeiticado; S.tx('tirar', () => S.upd('tokens', id, { conds: t.conds.filter(c => c !== 'enfeiticado'), cinfo: i })); }, ids[1]); await w(80);
  const ctl2 = await T(ids[1]);
  chk(ctl2.owner === null && !ctl2.ctl, 'o Enfeitiçado saiu: o dono volta (' + ctl2.owner + ')');
  // medo e confusão: na vez do alvo
  await limpa(ids[1]);
  await ev(ids => { const { Act, Store } = __tc; Act.turnPatch(x => { x.list = []; x.on = false; x.round = 1; x.cur = null; }, 'Limpar'); Act.turnAdd(ids.map(id => Store.get('tokens', id))); }, ids);
  await ev(() => __tc.Act.turnStep(1)); await w(80);
  await usa({ m: 'alvo', al: 30, ex: { k: 'medo', t: 3 } }, [], ids[1]);
  const x0 = (await T(ids[1])).x;
  for (let i = 0; i < 3; i++) { const vez = await ev(() => { const sc = __tc.Store.scene(); return sc.turn.list.find(e => e.id === sc.turn.cur).token; }); if (vez === ids[1]) break; await ev(() => __tc.Act.turnStep(1)); await w(120); }
  await page.click('#emp-ok'); await w(500);      // (lote 459) o mestre confirma quem vai, quanto e para onde
  chk((await T(ids[1])).x > x0, 'medo: na vez dele, o Ogro foi empurrado para longe da Maga');
  await limpa(ids[1]);
  // ---- o espaço ----
  await usa({ m: 'ponto', al: 30, r: 2, ex: { k: 'ancora', t: 3 } }, [[3, 15]]);
  chk(await ev(() => __tc.Store.scene().effects.some(e => e.exk === 'ancora')), 'âncora: a zona');
  const pA = await T(ids[0]);
  await usa({ m: 'ponto', al: 30, ex: { k: 'piscar' } }, [[3, 15]]);
  const pA2 = await T(ids[0]);
  chk(pA2.x === pA.x && pA2.y === pA.y, 'piscar para dentro da âncora: não vai');
  await usa({ m: 'ponto', al: 30, ex: { k: 'piscar' } }, [[8, 4]]);
  const pA3 = await T(ids[0]), c = await ev(() => __tc.Store.scene().cell);
  chk(Math.abs(pA3.x + c / 2 - 8 * c) <= c && Math.abs(pA3.y + c / 2 - 4 * c) <= c, 'piscar: a Maga reaparece no lugar clicado');
  await usa({ m: 'ponto', al: 30, r: 4, ex: { k: "fenda", t: 3 } }, [[13, 10]]);
  const d0 = await ev(id => { const S = __tc.Store, t = S.get('tokens', id), c = S.scene().cell; return Math.hypot(t.x + c / 2 - 13 * c, t.y + c / 2 - 10 * c); }, ids[1]);
  for (let i = 0; i < 3; i++) { await ev(() => __tc.Act.turnStep(1)); await w(120); }
  await w(600); while (await page.locator('#emp-ok').count()) { await page.click('#emp-ok'); await w(400); }
  const d1 = await ev(id => { const S = __tc.Store, t = S.get('tokens', id), c = S.scene().cell; return Math.hypot(t.x + c / 2 - 13 * c, t.y + c / 2 - 10 * c); }, ids[1]);
  chk(d1 < d0, `fenda: puxou o Ogro para o centro (${Math.round(d0)} → ${Math.round(d1)})`);
  await usa({ m: 'alvo', al: 30, ex: { k: 'banimento', t: 1 } }, [], ids[2]);
  chk(await tem(ids[2], 'banido'), 'banimento: Banido');
  const sq = []; for (let i = 0; i < 4; i++) { sq.push(await ev(() => { const sc = __tc.Store.scene(); return sc.turn.list.find(e => e.id === sc.turn.cur).token; })); await ev(() => __tc.Act.turnStep(1)); await w(90); }
  chk(!sq.slice(1, 3).includes(ids[2]) || !(await tem(ids[2], 'banido')), 'banido perde a vez');
  await limpa(ids[2]);
  // espelho: o próximo dano volta para quem está na vez
  await usa({ m: 'si', ex: { k: 'espelho', t: 1 } }, []);
  chk(await tem(ids[0], 'espelho'), 'espelho: na Maga');
  await ev(ids => { const { Act } = __tc; Act.turnPatch(x => { x.cur = x.list.find(e => e.token === ids[1]).id; }, 'vez do Ogro'); }, ids);
  const vOgro = (await T(ids[1])).bars[0].v;
  await ev(id => { const S = __tc.Store, t = S.get('tokens', id); S.tx('golpe', () => S.upd('tokens', id, { bars: [Object.assign({}, t.bars[0], { v: t.bars[0].v - 6 })] })); }, ids[0]); await w(80);
  chk((await T(ids[0])).bars[0].v === 30 && (await T(ids[1])).bars[0].v === vOgro - 6 && !(await tem(ids[0], 'espelho')), 'espelho: a Maga não perde nada; o Ogro leva os 6');
  // ---- o corpo ----
  await usa({ m: 'alvo', al: 30, ex: { k: 'crescer', t: 2 } }, [], ids[2]);
  chk((await T(ids[2])).size === 2, 'crescer: tamanho 2');
  await limpa(ids[2]); await w(60);
  await usa({ m: 'alvo', al: 30, ex: { k: 'polimorfo', t: 2, nome: 'Sapo' } }, [], ids[1]);
  const pm = await T(ids[1]);
  chk(pm.name === 'Sapo' && pm.pm && pm.pm.name === 'Ogro', 'polimorfo: virou Sapo');
  await limpa(ids[1]); await w(80);
  chk((await T(ids[1])).name === 'Ogro' && !(await T(ids[1])).pm, 'polimorfo acabou: volta a ser o Ogro');
  await usa({ m: 'alvo', al: 30, ex: { k: 'petrificar', t: 1 } }, [], ids[1]);
  chk(await tem(ids[1], 'petrificado'), 'petrificar');
  await usa({ m: 'si', ex: { k: 'fantasma', t: 2 } }, []);
  chk(await tem(ids[0], 'etereo'), 'fantasma: Etéreo');
  await usa({ m: 'si', ex: { k: 'invisivel', t: 2 } }, []);
  chk(await tem(ids[0], 'invisReal'), 'invisível de verdade');
  // ---- o campo de batalha ----
  const w0 = await ev(() => __tc.Store.scene().walls.length);
  await usa({ m: 'ponto', al: 30, ex: { k: 'muralha', t: 1 } }, [[4, 8], [9, 8]]);
  const mu = await ev(() => __tc.Store.scene().walls.filter(w => w.exm));
  chk(mu.length === 1 && await ev(() => __tc.Store.scene().walls.length) === w0 + 1, 'muralha: uma parede de verdade');
  if (F) await page.screenshot({ path: F + '/l323-campo.png' });
  for (let i = 0; i < 4; i++) { await ev(() => __tc.Act.turnStep(1)); await w(100); }
  chk(!(await ev(() => __tc.Store.scene().walls.some(w => w.exm))), 'muralha: cai quando os turnos acabam');
  await usa({ m: 'alvo', al: 30, ex: { k: 'elo', t: 3 } }, [], ids[2]);
  chk(await tem(ids[0], 'eloAlma') && await tem(ids[2], 'eloAlma'), 'elo de alma: nos dois');
  const vM = (await T(ids[0])).bars[0].v, vL = (await T(ids[2])).bars[0].v;
  await ev(id => { const S = __tc.Store, t = S.get('tokens', id); S.tx('golpe', () => S.upd('tokens', id, { bars: [Object.assign({}, t.bars[0], { v: t.bars[0].v - 10 })] })); }, ids[2]); await w(80);
  chk((await T(ids[2])).bars[0].v === vL - 5 && (await T(ids[0])).bars[0].v === vM - 5, 'elo de alma: o dano de 10 se divide em 5 e 5');
  await usa({ m: 'alvo', al: 30, ex: { k: 'marca', t: 2 } }, [], ids[1]);
  chk(await tem(ids[1], 'cacado'), 'marca de caça');
  await usa({ m: 'alvo', al: 30, ex: { k: 'levitar', t: 2 } }, [], ids[2]);
  chk(await tem(ids[2], 'voando'), 'levitar: Voando');
  // a loucura: a zona e a tela
  await usa({ m: 'ponto', al: 30, r: 2, ex: { k: 'loucura', t: 3 } }, [[10, 12]]);
  chk(await ev(() => __tc.Store.scene().effects.some(e => e.exk === 'loucura' && e.fx === 'esporos')), 'reino da loucura: a zona');
  await ev(() => __tc.Especial.sussurro('teste')); await w(200);
  chk(await ev(() => !!document.querySelector('.tc-sussurro')), 'o sussurro aparece na tela');
  if (F) await page.screenshot({ path: F + '/l323-loucura.png' });
  console.log(`lote323: ${ok} ok, ${fail} falhou`);
  await t.close(); process.exit(fail ? 1 : 0);
})();
