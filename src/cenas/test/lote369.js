// Lote 369: o Interior mais completo — os chãos de dentro em pixel, mais móveis, os prédios novos e os andares à vista.
const { open } = require('./lib.js');
(async () => {
  const { page, close, errs } = await open({ w: 1366, h: 900 });
  let ok = 0, falhou = 0;
  const conf = (c, m) => { if (c) ok++; else { falhou++; console.log('FALHOU:', m); } };
  const r = await page.evaluate(() => {
    const L = __tc.Gerador.LUGARES.find(l => l.id === 'interior'), out = {};
    for (const tipo of ['casa', 'biblioteca', 'magoTorre', 'cadeia', 'estabulo', 'banhos', 'enfermaria', 'guilda', 'templo']) {
      const st = Object.assign(L.padrao(), { tipo, tam: 'grande' });
      const p = L.gerar(st, { seed: 9, estilo: 'comum' });
      const px = __tc.Pixelizar.plano(p, (q, c) => L.pintarPx(q, c));
      const mats = new Set(px.c.replace(/[0-9]/g, '').split(''));
      out[tipo] = { salas: (p.salas || []).map(s => s.papel), moveis: (p.salas || []).reduce((a, s) => a + (s.moveis || []).length, 0), mats: [...mats].join('') };
    }
    return out;
  });
  for (const [t, v] of Object.entries(r)) conf(v.salas.length >= 2 && v.moveis >= 4, t + ' gera salas e móveis: ' + JSON.stringify(v));
  conf(/X/.test(r.casa.mats), 'a cozinha ou o banheiro em ladrilho: ' + r.casa.mats);
  conf(/H/.test(r.biblioteca.mats), 'a biblioteca em taco: ' + r.biblioteca.mats);
  conf(/C/.test(r.cadeia.mats), 'as celas em laje escura: ' + r.cadeia.mats);
  conf(/D/.test(r.templo.mats), 'o templo em mármore: ' + r.templo.mats);
  conf(r.estabulo.salas.includes('baia'), 'o estábulo tem baias');
  const mats = await page.evaluate(() => ['X', 'H', 'D', 'C'].every(k => __tc.PixelMapa.MATS.some(m => m[0] === k)));
  conf(mats, 'os chãos novos no pincel');
  await page.evaluate(() => { __tc.Gerador.abrir('interior'); });
  await page.waitForTimeout(1200);
  conf(await page.evaluate(() => { const d = document.getElementById('int-and-sec'); return !!d && d.open; }), 'Andares e porão aberto');
  conf(!errs.some(e => /pageerror/.test(e)), 'sem erros: ' + errs.join(' | '));
  console.log(`lote369: ${ok} ok, ${falhou} falhou`);
  await close(); process.exit(falhou ? 1 : 0);
})();
