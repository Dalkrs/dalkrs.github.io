// (lote 253) O resto dos geradores também sai em pixel: água (lago, praia, penhasco, desfiladeiro), castelo, cemitério,
// masmorra, catacumbas, arena, interior, furtividade (sob medida e por exemplo) e o lugar com arredores.
const { open } = require('./lib');
const fs = require('fs');
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  page.on('pageerror', e => console.log('PERR', e.message));
  const ids = ['lago', 'praia', 'penhasco', 'desfiladeiro', 'castelo', 'cemiterio', 'masmorra', 'catacumbas', 'arena', 'interior', 'sobmedida', 'exemplo'];
  const r = await ev(async ids => {
    const out = {};
    for (const id of ids) {
      const L = __tc.Gerador.LUGARES.find(l => l.id === id);
      if (!L) { out[id] = { erro: 'sem lugar' }; continue; }
      try {
        const pl = L.gerar(L.padrao(), { seed: 5, estilo: 'comum' });
        const sc = await L.criar(pl, 'Px ' + id, { pixel: true, hora: 'dia' });
        const px = sc && sc.px, cv = px && __tc.PixelMapa.canvasDe(sc);
        out[id] = { px: !!px, bg: sc && sc.bg.asset, objs: px ? px.o.length : 0, kb: px ? Math.round(JSON.stringify(px).length / 1024) : 0, cv: !!cv,
          mats: px ? [...new Set(__tc.PixelMapa.decodar(px))].map(c => String.fromCharCode(c)).join('') : '', img: (id === 'masmorra' || id === 'castelo' || id === 'lago') && cv ? cv.toDataURL() : null };
      } catch (e) { out[id] = { erro: e.message }; }
    }
    return out;
  }, ids);
  for (const id of ids) {
    const x = r[id]; const img = x.img; delete x.img; console.log(id, JSON.stringify(x));
    if (img && process.env.FOTOS) fs.writeFileSync(process.env.FOTOS + '/l253-' + id + '.png', Buffer.from(img.split(',')[1], 'base64'));
    chk(x && x.px && x.cv && !x.bg, id + ': sai em pixel, sem imagem de fundo');
  }
  // o vilarejo com arredores
  const ra = await ev(async () => { const L = __tc.Gerador.LUGARES.find(l => l.id === 'vila'); __tc.App.opt.genArr = 'medio'; const st = L.padrao(); const pl = L.gerar(st, { seed: 4, estilo: 'comum' }); const sc = await L.criar(pl, 'Vila arr', { pixel: true }); return { px: !!sc.px, arr: !!pl.arredores }; });
  console.log('arredores', JSON.stringify(ra));
  chk(ra.px, 'o vilarejo (com ou sem arredores) sai em pixel');
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
