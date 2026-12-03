// Bateria do lote 294 (as Cenas): entrar na casa da vila em pixel — o interior entra na MESMA cena, à direita.
//   · a cena de fora cresce; os andares da casa ficam lado a lado; a barra Andares tem "Lado de fora" e a casa;
//   · a Entrada da casa leva para dentro (botão Entrar) e a Saída de volta (botão Sair).
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const r = await page.evaluate(async () => {
    const T = __tc, G = T.Gerador, V = G.LUGARES.find(l => l.id === 'vila'), I = G.LUGARES.find(l => l.id === 'interior');
    const pl = V.gerar(V.padrao(), { seed: 5, estilo: 'comum' }), sc = await V.criar(pl, 'Vila teste', { pixel: true, hora: 'dia' });
    T.UI.switchScene(sc.id);
    const casa = pl.casas[0], ent = T.Props.novo(sc, 'entrada', (casa.porta.x1) * sc.cell, (casa.porta.y1) * sc.cell, 1, false); sc.tokens.push(ent);
    const antesCols = sc.cols, antesN = T.Store.S.order.length;
    const p = T.Interior.gerar({ tipo: 'taverna', w: 5, h: 6, p: 's', seed: 3, andares: { cima: 1 } });
    const out = await I.criar(p, 'Taverna', { op: { fora: sc.id, tok: ent.id }, pixel: true, relevo: true, hora: 'dia' });
    const sc2 = T.Store.S.scenes[sc.id], ent2 = sc2.tokens.find(k => k.id === ent.id), sai = sc2.tokens.filter(k => k.prop === 'saida' && k.leva);
    return { mesma: out.id === sc.id, novas: T.Store.S.order.length - antesN, cresceu: sc2.cols > antesCols, andares: (sc2.andaresJ || []).map(a => a.nome), entra: !!(ent2 && ent2.leva && ent2.leva.entrar), sai: sai.length, px: T.PixelMapa.valido(sc2.px) && sc2.px.W === sc2.cols };
  });
  console.log(JSON.stringify(r));
  ok(!r.semEntrada, 'a vila tem uma Entrada');
  ok(r.mesma && r.novas === 0 && r.cresceu && r.px, 'o interior entrou na mesma cena, que cresceu (o chão em pixel junto)');
  ok(r.andares && r.andares[0] === 'Lado de fora' && r.andares.length === 3, 'a barra Andares: lado de fora e os 2 andares da taverna — ' + JSON.stringify(r.andares));
  ok(r.entra && r.sai === 1, 'a Entrada leva para dentro e a Saída de volta');
  if (process.env.TC_SCRATCH) { await page.evaluate(() => { __tc.Render.fit(); __tc.Render.request(); }); await page.waitForTimeout(700); await page.screenshot({ path: process.env.TC_SCRATCH + '/l294.png' }); }
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
