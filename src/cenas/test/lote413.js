// Bateria do lote 413 (as Cenas): o chefe — a barra grande em gomos, a entrada de cinema, as fases pela Vida (sozinha e
// com aviso), a fúria na rodada marcada, o golpe avisado e o roteiro.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const id = await page.evaluate(() => {
    const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell;
    S.tx('limpa', () => { for (const k of S.scene().tokens.slice()) S.del('tokens', k.id); S.scn({ turn: { on: false, round: 1, cur: null, list: [] }, fases: [{ n: 2, nome: 'O céu racha', m: [], gat: { pct: 50, modo: 'auto' }, rot: ['Chuva de meteoros'] }, { n: 3, nome: 'O fim', m: [], gat: { pct: 20, modo: 'aviso' } }] }); });
    const b = T.newToken(sc, c * 12, c * 6, { name: 'Devorador', size: 2 });
    S.tx('a', () => S.add('tokens', b));
    const k = S.get('tokens', b.id), i = Math.max(0, k.bars.findIndex(x => /vida|hp/i.test(x.n || '')));
    S.tx('v', () => S.upd('tokens', b.id, { bars: k.bars.map((x, j) => (j === i ? Object.assign({}, x, { v: 200, m: 200, on: true }) : x)), chefe: { seg: 10, tit: 'O fim das estrelas', fu: { r: 2, txt: '+1 tier de dano' }, rot: ['Mordida', 'Rugido'] } }));
    return b.id;
  });
  const vida = v => page.evaluate(([id, v]) => { const T = __tc, S = T.Store, k = S.get('tokens', id), i = Math.max(0, k.bars.findIndex(x => /vida|hp/i.test(x.n || ''))); S.tx('golpe', () => S.upd('tokens', id, { bars: k.bars.map((x, j) => (j === i ? Object.assign({}, x, { v }) : x)) })); }, [id, v]);
  // a entrada de cinema
  await page.evaluate(id => { const T = __tc; T.Act.turnAdd([T.Store.get('tokens', id)]); T.Act.turnStep(1); }, id);
  await page.evaluate(id => { const T = __tc, S = T.Store, k = S.get('tokens', id); S.tx('ent', () => S.upd('tokens', id, { chefe: Object.assign({}, k.chefe, { ent: Date.now(), av: { n: Date.now(), k: 'ent', t: '', s: '' } }) })); }, id);
  await page.waitForTimeout(1600);
  ok(await page.locator('#chefeAviso.ent').count() === 1, 'a entrada de cinema aparece');
  ok(/Devorador/i.test(await page.locator('#chefeAviso .co-big').innerText()), 'com o nome grande');
  await page.screenshot({ path: '/tmp/scr/chefe-ent.png' });
  await page.waitForTimeout(5800);
  ok(await page.locator('#chefeAviso').count() === 0, 'o aviso some sozinho');
  ok(await page.locator('#chefeBarras .chefe-barra .cb-g').count() === 10, 'a barra grande com 10 gomos');
  ok(await page.locator('#chefeBarras .cb-tick').count() === 2, 'as marcas das duas fases na barra');
  // a Vida cai para 45%: a fase 2 entra sozinha
  await vida(90); await page.waitForTimeout(900);
  const f1c = await page.locator('#chefeAviso.fase').count(); await page.waitForTimeout(2600);
  const f1 = await page.evaluate(() => __tc.Store.scene().fases.map(f => !!f.feita));
  ok(f1[0] === true && f1[1] === false, 'a fase de 50% entrou sozinha: ' + f1);
  ok(f1c === 1, 'o aviso FASE 2');
  ok(await page.locator('#chefeBarras .cb-g.cheio').count() === 4 && await page.locator('#chefeBarras .cb-g.meio').count() === 1, 'a barra: 4 gomos cheios e meio');
  await page.screenshot({ path: '/tmp/scr/chefe-fase.png' });
  // a Vida a 15%: a fase 3 só avisa
  await vida(30); await page.waitForTimeout(900);
  const f2 = await page.evaluate(() => __tc.Store.scene().fases.map(f => !!f.feita));
  ok(f2[1] === false && await page.locator('.toast:has-text("Passar de fase")').count() >= 1, 'a fase de 20% avisa (com Acionar)');
  // o roteiro: o golpe da fase de agora
  await page.evaluate(id => __tc.Chefe.proximoGolpe(__tc.Store.get('tokens', id)), id);
  ok(await page.locator('.toast:has-text("Chuva de meteoros")').count() >= 1, 'o próximo golpe é o da fase 2');
  // a fúria na rodada 2
  await page.evaluate(() => { __tc.Act.turnStep(1); }); await page.waitForTimeout(900);
  const fu = await page.evaluate(id => { const k = __tc.Store.get('tokens', id); return { on: !!(k.chefe.fu && k.chefe.fu.on), cond: k.conds.includes('furia') }; }, id);
  ok(fu.on && fu.cond, 'a fúria na rodada 2, com a condição: ' + JSON.stringify(fu));
  // o golpe avisado
  await page.evaluate(id => { const T = __tc; T.Chefe.marcar(T.Store.get('tokens', id), 2); T.Chefe.clique({ x: 400, y: 300 }); }, id);
  ok(await page.evaluate(() => __tc.Store.scene().effects.some(e => e.fx === 'perigo' && e.dur === 1)), 'o golpe avisado no mapa');
  // o jogador recebe só os gomos
  const pub = await page.evaluate(id => __tc.Chefe.publico(__tc.Store.get('tokens', id)), id);
  ok(pub.p === 0.2 && pub.v === undefined && !pub.rot, 'o jogador recebe os gomos, sem números nem roteiro: ' + JSON.stringify(pub));
  // a seção do token abre
  await page.evaluate(id => { __tc.App.select && __tc.App.select('tokens', [id]); }, id);
  { const er = t.errs.filter(x => !/\[warning\]|willReadFrequently/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
