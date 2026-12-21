// Bateria do lote 409 (as Cenas): o token fantasma — a linha "Rodada" na ordem, para o combate dinâmico. Na vez dela,
// quem não está na ordem ganha o começo do turno (+2 de Mana); as condições contam a rodada; ela fica no fim e não rola.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const cria = async (nome, x) => {
    await page.evaluate((x) => { const T = __tc, sc = T.Store.scene(); window.__nt = null; const k = T.newToken(sc, sc.cell * x, sc.cell * 2); T.UI.novoTokenBox(k, tk => { T.Store.tx('c', () => T.Store.add('tokens', tk)); window.__nt = tk.id; }); }, x);
    await page.waitForSelector('#nt-hp');
    await page.fill('#nt-nome', nome); await page.fill('#nt-hp', '30');
    await page.click('#nt-tipo [data-v="rp"], #nt-tipo button:has-text("RP")');
    await page.fill('#nt-mana', '4');
    await page.click('.modal button:has-text("Criar token"), button:has-text("Criar token")');
    await page.waitForFunction(() => window.__nt);
    return page.evaluate(() => window.__nt);
  };
  await page.evaluate(() => { const S = __tc.Store; S.tx('limpa', () => { for (const k of S.scene().tokens.slice()) S.del('tokens', k.id); S.scn({ turn: { on: false, round: 1, cur: null, list: [] } }); }); });
  const a = await cria('Capitão', 2), b = await cria('Feiticeira', 5);
  const mana = () => page.evaluate(([a, b]) => [a, b].map(id => (__tc.Store.get('tokens', id).bars.find(x => x.n === 'Mana') || {}).v), [a, b]);
  const fecha = async () => { for (let i = 0; i < 4; i++) { if (!(await page.locator('.modal').count())) break; await page.keyboard.press('Escape'); await page.waitForTimeout(150); } };
  // a Queimando por 2 rodadas na Feiticeira
  await page.evaluate((b) => { const S = __tc.Store; S.tx('c', () => S.upd('tokens', b, { conds: ['queimando'], cinfo: { queimando: { d: 2 } } })); }, b);
  await page.evaluate(() => { __tc.App.selectNone && __tc.App.selectNone(); __tc.UI.openTab('turn'); });
  await page.waitForSelector('#turnFantasma');
  await page.click('#turnFantasma');
  const l0 = await page.evaluate(() => __tc.Store.scene().turn.list.map(e => e.name + (e.fantasma ? '*' : '')));
  ok(l0.length === 1 && l0[0] === 'Rodada*', 'o fantasma entra na ordem vazia: ' + l0);
  const m0 = await mana();
  await page.click('#turnNext'); await page.waitForTimeout(300); await fecha();          // começa o combate
  const m1 = await mana();
  await page.click('#turnNext'); await page.waitForTimeout(300); await fecha();          // 2ª rodada
  const m2 = await mana(), r2 = await page.evaluate(() => __tc.Store.scene().turn.round);
  await page.click('#turnNext'); await page.waitForTimeout(300); await fecha();          // 3ª rodada
  const m3 = await mana(), q3 = await page.evaluate((b) => __tc.Store.get('tokens', b).conds.slice(), b);
  console.log(JSON.stringify({ m0, m1, m2, m3, r2, q3 }));
  ok(m1[0] === m0[0] + 2 && m1[1] === m0[1] + 2, 'o começo do combate dá +2 de Mana a todos');
  ok(r2 === 2 && m2[0] === m1[0] + 2 && m3[0] === m2[0] + 2 && m3[1] === m2[1] + 2, 'cada Rodada que passa dá +2 de Mana a todos');
  ok(!q3.includes('queimando'), 'a condição de 2 rodadas acabou com as rodadas do fantasma');
  // com o Capitão na ordem: ele joga na vez dele; o fantasma fica no fim, sem rolar iniciativa
  const r = await page.evaluate((a) => { const T = __tc; T.Act.turnAdd([T.Store.get('tokens', a)]); T.Act.turnRoll(T.Store.scene().turn.list.map(e => e.id)); const l = T.Store.scene().turn.list; return { nomes: l.map(e => e.name), ini: l.map(e => e.init) }; }, a);
  ok(r.nomes[r.nomes.length - 1] === 'Rodada' && r.ini[r.ini.length - 1] == null, 'o fantasma fica no fim e não rola: ' + JSON.stringify(r));
  const quem = await page.evaluate(() => { const T = __tc, sc = T.Store.scene(), f = sc.turn.list.find(e => e.fantasma); return T.UI.mestreKit.tokensDoCombate(sc).map(k => k.name).sort(); });
  ok(quem.join() === 'Capitão,Feiticeira', 'o combate conta todos da cena: ' + quem);
  // tirar o fantasma
  await page.click('#turnFantasma');
  ok(await page.evaluate(() => !__tc.Store.scene().turn.list.some(e => e.fantasma)), 'o botão tira o fantasma');
  { const er = t.errs.filter(x => !/\[warning\]|willReadFrequently/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
