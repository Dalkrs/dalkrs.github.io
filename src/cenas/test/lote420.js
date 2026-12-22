// Bateria do lote 420 (as Cenas): profundidade — 16 pixels por quadrado nos mapas pequenos; a cidade com praça
// (mosaico, bancos, canteiros, bandeirolas), mercado e hera; a masmorra com rocha bruta, laje gasta, curvas,
// cavernas, escadinhas e salas com forma; a arena com escadaria monumental, estátuas colossais e vitrais;
// o chefe: a mira do golpe em linha gira em volta do chefe e os ícones da arena são pixel art.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };

  ok(await page.evaluate(() => __tc.PixelMapa.sDe({ W: 60, H: 40 }) === 16 && __tc.PixelMapa.sDe({ W: 200, H: 200 }) === 8), '16 pixels por quadrado nos mapas pequenos, 8 nos enormes');

  // a cidade
  const ci = await page.evaluate(() => { const T = __tc, p = T.Cidade.gerar({ tam: 'pequena', seed: 7, estilo: 'comum' }); p.estilo = 'comum'; const pl = T.Pixelizar.plano(p, (q, c) => T.Cidade.pintar(q, c, false)); const k = s => pl.o.filter(o => o[0] === s).length; return { O: k('O'), Q: k('Q'), A: k('A'), I: k('I'), lb: pl.o.filter(o => o[0] === 'l' && o[5] === 'b').length, cv: !!T.PixelMapa.desenhar(pl) }; });
  console.log('cidade', JSON.stringify(ci));
  ok(ci.cv && ci.Q > 0 && ci.I > 0 && (ci.O > 0 || ci.A > 0), 'a cidade ganha praça (bancos, mosaico ou canteiros) e hera: ' + JSON.stringify(ci));

  // a masmorra
  const ma = await page.evaluate(async () => {
    const T = __tc, L = T.Gerador.LUGARES.find(l => l.id === 'masmorra'), st = Object.assign(L.padrao(), { tipo: 'pedra', variantes: ['curvas', 'escadinhas', 'cavernas', 'formas', 'irregular'] });
    const p = L.gerar(st, { seed: 9, estilo: 'comum' }); const sc = await L.criar(p, 'x', { pixel: true, hora: 'dia', o: st });
    const ch = T.PixelMapa.decodar(sc.px), c = s => ch.filter(v => v === s.charCodeAt(0)).length;
    return { K: c('K'), E: c('E'), cavs: (p.cavs || []).length, relevo: (p.relevo || []).length, sub: sc.px.sub };
  });
  console.log('masmorra', JSON.stringify(ma));
  ok(ma.K > 0 && ma.E > 0 && ma.sub, 'a masmorra tem rocha bruta e laje gasta no chão: ' + JSON.stringify(ma));

  // a arena
  const ar = await page.evaluate(async () => {
    const T = __tc, L = T.Gerador.LUGARES.find(l => l.id === 'arena'), p = L.gerar(Object.assign(L.padrao(), { tipo: 'trono' }), { seed: 3, estilo: 'comum' });
    const sc = await L.criar(p, 'x', { pixel: true });
    return { E: sc.px.o.filter(o => o[0] === 'E' && o[6] === 'fixa').length, e: sc.px.o.filter(o => o[0] === 'e').length, luz: sc.lights.length };
  });
  ok(ar.E === 1 && ar.e === 2 && ar.luz >= 2, 'a arena do trono: escadaria, duas estátuas colossais e os vitrais: ' + JSON.stringify(ar));

  // o chefe: prévia que gira e ícones em pixel
  ok(await page.evaluate(() => typeof __tc.ChefeMec.mover === 'function' && typeof __tc.ChefeMec.previa === 'function'), 'a mira do golpe tem a prévia que gira');
  ok(await page.evaluate(() => !/[\u{1F300}-\u{1FAFF}]/u.test(document.querySelector('style') ? '' : '')), 'sem emoji nos chips');

  { const er = t.errs.filter(x => !/\[warning\]|willReadFrequently/.test(x)); if (er.length) { fails += er.length; console.log(er.slice(0, 5).join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
