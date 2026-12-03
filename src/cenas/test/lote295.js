// Bateria do lote 295 (as Cenas): o mapa que continua — o pedaço vizinho emendado na mesma cena.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const r = await page.evaluate(async () => {
    const T = __tc, G = T.Gerador, V = G.LUGARES.find(l => l.id === 'vila');
    const pl = V.gerar(V.padrao(), { seed: 5, estilo: 'comum' }), sc = await V.criar(pl, 'Vila teste', { pixel: true, hora: 'dia' });
    T.UI.switchScene(sc.id);
    const nAntes = T.Store.S.order.length, c0 = sc.cols, r0 = sc.rows, tk = sc.tokens[0], x0 = tk.x, y0 = tk.y, nTok = sc.tokens.length;
    const a = await G.continuar(sc, 'l');
    const c1 = sc.cols, nTok1 = sc.tokens.length, rL = sc.rows;
    const b = await G.continuar(sc, 'n');
    const tk2 = sc.tokens.find(k => k.id === tk.id), rN = sc.rows;
    return { novas: T.Store.S.order.length - nAntes, l: !!a && c1 > c0 && sc.px.W === sc.cols && sc.px.H === sc.rows, nTok: nTok1 > nTok, n: !!b && sc.rows > r0, moveu: tk2.y > y0 && tk2.x === x0, cols: sc.cols, rows: sc.rows, desfaz: G.desfazerContinuar(sc) && sc.rows === rL && rN > rL };
  });
  console.log(JSON.stringify(r));
  ok(r.novas === 0, 'nenhuma cena nova na lista');
  ok(r.l && r.nTok, 'para o leste: a cena cresceu, o chão em pixel junto, as árvores do pedaço entraram');
  ok(r.n && r.moveu, 'para o norte: a cena cresceu e o que já estava desceu para dar lugar');
  ok(r.desfaz, 'dá para desfazer');
  await page.waitForTimeout(1500); const salvo = await page.evaluate(() => document.body.innerText.includes('Não foi possível salvar'));
  ok(!salvo, 'a cena continua salvando no navegador');
  if (process.env.TC_SCRATCH) { await page.evaluate(() => { __tc.Render.fit(); __tc.Render.request(); }); await page.waitForTimeout(700); await page.screenshot({ path: process.env.TC_SCRATCH + '/l295.png' }); }
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
