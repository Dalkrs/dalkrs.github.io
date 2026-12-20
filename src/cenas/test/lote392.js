// Lote 392: o Encontro na montanha (o do Mapa-múndi também) ganha o relevo em pixel.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  for (const sit of ['surpresa', 'desfiladeiro', 'encosta']) {
    const r = await page.evaluate(async sit => {
      const T = __tc, L = T.Gerador.LUGARES.find(l => l.id === 'encontro');
      const st = Object.assign(L.padrao(), { terreno: 'montanha', situacao: sit, chao: 2 });
      const p = L.gerar(st, { seed: 77, estilo: 'comum' });
      const sc = await L.criar(p, 'Enc ' + sit, { pixel: true, hora: 'dia', o: st });
      return { alt: !!(sc.px && sc.px.alt), ter: p.terreno, paredes: sc.walls.length };
    }, sit);
    ok(r.alt, 'o Encontro na montanha (' + sit + ') tem relevo: ' + JSON.stringify(r));
    ok(r.paredes === 0, 'e nenhuma parede de visão (' + sit + ')');
  }
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.slice(0, 5).join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
