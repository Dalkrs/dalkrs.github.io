// Bateria do lote 298 (as Cenas): o token novo do mestre — lado, RP ou Mob, Vida e Mana. RP nasce com a Mana do painel
// (começa no que o mestre pôs; +2 no começo do turno); Mob só com a Vida e a barrinha criada na hora.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const cria = async (rp) => {
    await page.evaluate(() => { const T = __tc, sc = T.Store.scene(); window.__nt = null; const k = T.newToken(sc, sc.cell * 2, sc.cell * 2); T.UI.novoTokenBox(k, tk => { T.Store.tx('c', () => T.Store.add('tokens', tk)); window.__nt = tk.id; }); });
    await page.waitForSelector('#nt-hp');
    await page.fill('#nt-nome', rp ? 'Capitão' : 'Bandido');
    await page.fill('#nt-hp', rp ? '30' : '12');
    await page.click(`#nt-tipo [data-v="${rp ? 'rp' : 'mob'}"], #nt-tipo button:has-text("${rp ? 'RP' : 'Mob'}")`);
    if (rp) await page.fill('#nt-mana', '6'); else { await page.click('#nt-xadd'); await page.fill('#nt-x0-n', 'Fúria'); await page.fill('#nt-x0-m', '5'); }
    await page.click('.modal button:has-text("Criar token"), button:has-text("Criar token")');
    await page.waitForFunction(() => window.__nt);
    return page.evaluate(() => { const k = __tc.Store.get('tokens', window.__nt); return { lado: k.lado, bars: k.bars.map(b => b.n + ':' + b.v + '/' + b.m), pb: k.pb ? Object.keys(k.pb) : [] }; });
  };
  const a = await cria(true); const idRp = await page.evaluate(() => window.__nt); const b = await cria(false);
  console.log(JSON.stringify({ a, b }));
  ok(a.lado === 'Inimigo' && b.lado === 'Inimigo', 'nasce Inimigo');
  ok(a.bars[0] === 'Vida:30/30' && a.bars.includes('Mana:6/20') && a.pb.includes('mana'), 'RP: Vida 30 e Mana 6 (do painel)');
  ok(b.bars.length === 2 && b.bars[0] === 'Vida:12/12' && b.bars[1] === 'Fúria:5/5' && !b.pb.length, 'Mob: só Vida e a barrinha criada');
  // o começo do turno: +2 de Mana no RP
  const m = await page.evaluate((idRp) => { const T = __tc, S = T.Store, sc = S.scene(), id = window.__nt;
    const rp = sc.tokens.find(k => k.id === idRp);
    S.tx('t', () => { sc.turn.on = true; sc.turn.list = [{ id: 'e1', token: rp.id, ini: 10 }]; sc.turn.cur = null; });
    T.PainelBarras.depoisDaVez({ on: true, round: 1, cur: 'x' }); const antes = (S.get('tokens', rp.id).bars.find(b => b.n === 'Mana') || {}).v;
    S.tx('t2', () => { S.scene().turn.cur = 'e1'; }); T.PainelBarras.depoisDaVez({ on: true, round: 1, cur: 'x' });
    return [antes, (S.get('tokens', rp.id).bars.find(b => b.n === 'Mana') || {}).v, JSON.stringify(S.get('tokens', rp.id).bars), T.PainelBarras.ligado()]; }, idRp);
  console.log('mana', m);
  ok(m[1] === 8, 'RP ganhou +2 de Mana no começo do turno');
  if (process.env.TC_SCRATCH) { await page.evaluate(() => { const T = __tc, sc = T.Store.scene(), k = T.newToken(sc, 0, 0); T.UI.novoTokenBox(k, () => {}); }); await page.waitForSelector('#nt-hp'); await page.click('#nt-tipo button:has-text("RP")'); await page.screenshot({ path: process.env.TC_SCRATCH + '/l298.png' }); }
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
