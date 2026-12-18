// Lote 370: as moradias da tribo, cada uma com o seu desenho em pixel (tenda, cabana, iurte, palafita, iglu).
const { open } = require('./lib.js');
(async () => {
  const { page, close, errs } = await open({});
  let ok = 0, falhou = 0; const conf = (c, m) => { if (c) ok++; else { falhou++; console.log('FALHOU:', m); } };
  const r = await page.evaluate(() => {
    const L = __tc.Gerador.LUGARES.find(l => l.id === 'tribo'), out = {};
    for (const mor of ['tenda', 'cabana', 'iurte', 'palafita', 'iglu']) {
      const p = L.gerar(Object.assign(L.padrao(), { moradias: mor }), { seed: 3, estilo: 'comum' }), px = __tc.Pixelizar.plano(p);
      const ys = (px.o || []).filter(o => o[0] === 'Y'); __tc.PixelMapa.desenhar(px);
      out[mor] = { n: ys.length, tipos: [...new Set(ys.map(o => o[5]))].join(',') };
    }
    return out;
  });
  for (const [k, v] of Object.entries(r)) conf(v.n > 0 && v.tipos === k, k + ' com o desenho próprio: ' + JSON.stringify(v));
  conf(!errs.some(e => /pageerror/.test(e)), 'sem erros: ' + errs.join(' | '));
  console.log(`lote370: ${ok} ok, ${falhou} falhou`); await close(); process.exit(falhou ? 1 : 0);
})();
