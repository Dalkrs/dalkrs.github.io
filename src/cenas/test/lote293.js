// Bateria do lote 293 (as Cenas): os andares na mesma cena, lado a lado.
//   · a taverna de 2 andares (com porão) vira UMA cena, com os andares lado a lado e o nome de cada um;
//   · a escada leva ao mesmo lugar no outro andar (t.leva), sem cena nova; a barra "Andares" aparece;
//   · cada andar tem a linha invisível em volta (a visão limitada não passa de um andar para outro);
//   · o token que para na escada ganha o aviso "Subir para o 1º andar", e o botão leva o token para lá.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const r = await page.evaluate(async () => {
    const T = __tc, antes = T.Store.S.order.length;
    const p = T.Interior.gerar({ tipo: 'taverna', w: 6, h: 5, p: 's', seed: 7, andares: { cima: 1, porao: 1 } });
    const sc = await T.Interior.criar(p, 'Taverna teste', null, { pixel: true, hora: 'dia' });
    T.UI.switchScene(sc.id);
    const esc = sc.tokens.filter(k => k.prop && k.leva);
    return { novas: T.Store.S.order.length - antes, andares: (sc.andaresJ || []).map(a => a.nome), esc: esc.map(e => e.leva.nome), inv: sc.walls.filter(w => w.inv).length, px: !!sc.px, cols: sc.cols, textos: sc.shapes.filter(s => s.k === 'text').map(s => s.txt), barra: (T.UI.refresh && T.UI.refresh(), !!document.getElementById('andaresJ')), id: sc.id, e0: esc[0] && esc[0].id };
  });
  console.log(JSON.stringify(r));
  ok(r.novas === 1, 'uma cena só (' + r.novas + ')');
  ok(r.andares.length === 3 && r.textos.length === 3, 'três andares lado a lado, com o nome de cada um: ' + JSON.stringify(r.textos));
  ok(r.esc.length >= 2 && r.esc.some(x => /andar/.test(x)), 'as escadas levam a outro andar da mesma cena: ' + JSON.stringify(r.esc));
  ok(r.inv === 12 && r.px, 'a linha invisível em volta de cada andar e o chão em pixel');
  await page.waitForTimeout(700); const barra = await page.evaluate(() => !!document.getElementById('andaresJ'));
  ok(barra, 'a barra Andares aparece no alto');
  // o token na escada
  const m = await page.evaluate(async e0 => {
    const T = __tc, sc = T.Store.scene(), e = sc.tokens.find(k => k.id === e0);
    const tk = T.newToken(sc, e.x, e.y, { name: 'Rui' }); tk.id = 'tk_teste';
    T.Store.tx('teste', () => T.Store.add('tokens', tk));
    return { ex: e.leva.x, ey: e.leva.y, nome: e.leva.nome };
  }, r.e0);
  await page.evaluate(() => { const T = __tc; T.App.sel = [{ c: 'tokens', id: 'tk_teste' }]; });
  await page.keyboard.press('ArrowRight'); await page.waitForTimeout(80); await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(200);
  const bt = await page.evaluate(() => [...document.querySelectorAll('.toast-a')].map(b => b.textContent));
  ok(bt.some(x => /Subir|Descer/.test(x)), 'o aviso da escada aparece: ' + JSON.stringify(bt));
  await page.evaluate(() => { const b = [...document.querySelectorAll('.toast-a')].find(b => /Subir|Descer/.test(b.textContent)); if (b) b.click(); });
  const fim = await page.evaluate(() => { const t2 = __tc.Store.get('tokens', 'tk_teste'); return { x: t2.x, y: t2.y }; });
  ok(Math.abs(fim.x - m.ex) < 1 && Math.abs(fim.y - m.ey) < 1, 'o token foi para o mesmo lugar no outro andar: ' + JSON.stringify(fim) + ' ' + JSON.stringify(m));
  if (process.env.TC_SCRATCH) { await page.evaluate(() => { __tc.Render.fit(); __tc.Render.request(); }); await page.waitForTimeout(600); await page.screenshot({ path: process.env.TC_SCRATCH + '/l293.png' }); }
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
