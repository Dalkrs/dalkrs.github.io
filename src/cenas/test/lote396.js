// Lote 396: o hexágono do Mapa-múndi leva a textura; nas Cenas, no Automático, as colinas pedem relevo médio.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const r = await page.evaluate(() => {
    const T = __tc; T.App.opt.genAlturas = 'auto';
    const px = { v: 1, q: 2, W: 20, H: 16, c: 'g640', o: [] };
    const A = p => { const n2 = T.RelevoPx.noPlano(px, p, 'regiao'); const a = T.PixelMapa.altDe(n2); let m = 0; if (a) for (const v of a) m = Math.max(m, v); return m; };
    return { leve: A({ bioma: 'campo', seed: 3 }), colinas: A({ bioma: 'campo', seed: 3, hex: { tex: 'colinas' } }), tex: (T.HexCena.valida({ q: 1, r: 2, ter: 'campo', tex: 'colinas' }) || {}).tex };
  });
  console.log(JSON.stringify(r));
  ok(r.tex === 'colinas', 'a textura do hexágono passa pela validação');
  ok(r.colinas > r.leve, 'as colinas sobem mais que o campo liso');
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.slice(0, 5).join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
