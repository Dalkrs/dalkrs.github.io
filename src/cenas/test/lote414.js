// Bateria do lote 414 (as Cenas): as mecânicas do chefe (soltar com 1 clique, o aviso vermelho, cair na próxima vez do
// chefe, a janela de quem foi pego com o Aplicar) e o editor "Montar o chefe".
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const ids = await page.evaluate(() => {
    const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell;
    S.tx('limpa', () => { for (const k of S.scene().tokens.slice()) S.del('tokens', k.id); for (const e of S.scene().effects.slice()) S.del('effects', e.id); S.scn({ turn: { on: false, round: 1, cur: null, list: [] } }); });
    const mk = (nome, x, y, o) => { const k = T.newToken(sc, c * x, c * y, Object.assign({ name: nome }, o)); S.tx('a', () => S.add('tokens', k)); const k2 = S.get('tokens', k.id), i = Math.max(0, k2.bars.findIndex(b => /vida|hp/i.test(b.n || ''))); S.tx('v', () => S.upd('tokens', k.id, { bars: k2.bars.map((b, j) => (j === i ? Object.assign({}, b, { v: 50, m: 50, on: true }) : b)) })); return k.id; };
    const boss = mk('Rei Golem', 10, 10, { size: 2 }), a = mk('Dain', 16, 10, { owner: 'u1' }), b = mk('Astie', 17, 10, { owner: 'u2' }), d = mk('Kairo', 4, 4, { owner: 'u3' });
    S.tx('c', () => S.upd('tokens', boss, { chefe: { seg: 10, mec: [{ id: 'm1', k: 'circulo', n: 'Pedrada', dn: 2, r: 2, av: 1 }, { id: 'm2', k: 'juntar', n: 'Esmagar', dn: 3, r: 2, av: 1 }, { id: 'm3', k: 'corrente', n: 'Corrente', dn: 1, r: 4, av: 1 }, { id: 'm4', k: 'rosca', n: 'Onda', dn: 2, r: 8, rin: 2, av: 1 }] } }));
    T.Act.turnAdd([S.get('tokens', boss), S.get('tokens', a), S.get('tokens', b), S.get('tokens', d)]); T.Act.turnStep(1);
    return { boss, a, b, d };
  });
  const vidaDe = id => page.evaluate(id => { const k = __tc.Store.get('tokens', id); return __tc.barraDaVida(k.bars).v; }, id);
  const rodaAteChefe = () => page.evaluate(boss => { const T = __tc; for (let i = 0; i < 6; i++) { T.Act.turnStep(1); if (T.Store.scene().turn.list.find(e => e.id === T.Store.scene().turn.cur).token === boss) break; } }, ids.boss);
  // 1. a área redonda em cima de Dain e Astie
  const cur0 = await page.evaluate(() => { const sc = __tc.Store.scene(); return sc.turn.list.find(e => e.id === sc.turn.cur).token; });
  ok(cur0 === ids.boss, 'a vez é do chefe');
  await page.evaluate(ids => { const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell, k = S.get('tokens', ids.boss); T.ChefeMec.soltar(k, k.chefe.mec[0]); T.Chefe.clique({ x: c * 17, y: c * 10.5 }); }, ids);
  ok(await page.evaluate(() => __tc.Store.scene().effects.filter(e => e.mec && e.mec.k === 'circulo').length === 1), 'o aviso vermelho no mapa');
  await rodaAteChefe(); await page.waitForTimeout(2200);
  ok(await page.locator('.modal .cm-pegos').count() === 1, 'a janela de quem foi pego aparece na vez do chefe');
  const nomes = await page.locator('.modal .ha-alvo b').allInnerTexts();
  ok(nomes.includes('Dain') && nomes.includes('Astie') && !nomes.includes('Kairo'), 'pegou Dain e Astie (Kairo longe): ' + nomes);
  await page.fill('#cm-n-0', '12'); await page.fill('#cm-n-1', '12');
  await page.screenshot({ path: '/tmp/scr/cm-pegos.png' });
  await page.click('.modal button:has-text("Aplicar")'); await page.waitForTimeout(300);
  ok(await vidaDe(ids.a) === 38 && await vidaDe(ids.b) === 38, 'o dano entrou');
  ok(await page.evaluate(() => !__tc.Store.scene().effects.some(e => e.mec)), 'o aviso saiu do mapa');
  // 2. juntar em Dain: Dain e Astie dividem
  await page.evaluate(ids => { const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell, k = S.get('tokens', ids.boss); T.ChefeMec.soltar(k, k.chefe.mec[1]); T.Chefe.clique({ x: c * 16.5, y: c * 10.5 }); }, ids);
  await rodaAteChefe(); await page.waitForTimeout(2200);
  const notas = await page.locator('.modal .ha-res').allInnerTexts();
  ok(notas.length === 2 && notas.every(s => /dividido entre 2/.test(s)), 'juntar: dividido entre 2 — ' + notas);
  await page.click('.modal button:has-text("Ninguém leva")'); await page.waitForTimeout(300);
  // 3. corrente entre Dain e Kairo (longe): os dois levam
  await page.evaluate(ids => { const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell, k = S.get('tokens', ids.boss); T.ChefeMec.soltar(k, k.chefe.mec[2]); T.Chefe.clique({ x: c * 16.5, y: c * 10.5 }); T.Chefe.clique({ x: c * 4.5, y: c * 4.5 }); }, ids);
  await rodaAteChefe(); await page.waitForTimeout(2200);
  const n3 = await page.locator('.modal .ha-alvo b').allInnerTexts();
  ok(n3.length === 2 && n3.includes('Kairo') && n3.includes('Dain'), 'a corrente arrebentou nos dois: ' + n3);
  await page.click('.modal button:has-text("Ninguém leva")'); await page.waitForTimeout(300);
  // 4. a rosca: Dain e Astie longe do chefe (no anel) levam; quem estiver colado, não
  await page.evaluate(ids => { const T = __tc, S = T.Store, k = S.get('tokens', ids.boss); T.ChefeMec.soltar(k, k.chefe.mec[3]); }, ids);
  ok(await page.evaluate(() => __tc.Store.scene().effects.some(e => e.mec && e.mec.k === 'rosca' && e.furo > 0)), 'a rosca tem o furo');
  await rodaAteChefe(); await page.waitForTimeout(2200);
  const n4 = await page.locator('.modal .ha-alvo b').allInnerTexts();
  ok(n4.includes('Dain') && n4.includes('Astie') && !n4.includes('Kairo'), 'a rosca pegou quem estava no anel: ' + n4);
  await page.click('.modal button:has-text("Ninguém leva")'); await page.waitForTimeout(300);
  // 5. o editor
  await page.evaluate(id => __tc.ChefeMec.editor(__tc.Store.get('tokens', id)), ids.boss);
  await page.waitForTimeout(300);
  ok(await page.locator('#cmEd').count() === 1, 'o editor abre');
  await page.click('#cmp-mec'); await page.waitForTimeout(200);
  ok(await page.locator('.cm-card').count() === 31, 'trinta e uma mecânicas no catálogo');
  await page.click('#cmc-bomba'); await page.waitForTimeout(200);
  ok(await page.evaluate(id => __tc.Store.get('tokens', id).chefe.mec.some(m => m.k === 'bomba' && m.av === 2), ids.boss), 'a bomba entrou no chefe (2 vezes de contagem)');
  await page.screenshot({ path: '/tmp/scr/cm-editor.png' });
  { const er = t.errs.filter(x => !/\[warning\]|willReadFrequently/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
