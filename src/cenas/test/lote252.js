// (lote 252) Os geradores saem em pixel: vila, cidade, cidade grande, tribo, porto, encontro, região, ruínas e lugares
// do mundo criam a cena com o sc.px (sem subir imagem de fundo); com "Desenho em pixel" desligado, fica como antes.
const { open } = require('./lib');
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  page.on('pageerror', e => console.log('PERR', e.message));
  const ids = ['vila', 'cidade', 'cidadeGrande', 'tribo', 'porto', 'encontro', 'regiao', 'ruinas', 'mundo116'];
  const r = await ev(async ids => {
    const out = {};
    for (const id of ids) {
      const L = __tc.Gerador.LUGARES.find(l => l.id === id);
      if (!L) { out[id] = { erro: 'sem lugar' }; continue; }
      try {
        const pl = L.gerar(L.padrao(), { seed: 7, estilo: 'comum' });
        const t0 = performance.now();
        const sc = await L.criar(pl, 'Px ' + id, { pixel: true });
        const ms = performance.now() - t0, px = sc.px, cv = px && __tc.PixelMapa.canvasDe(sc);
        const mats = px ? [...new Set(__tc.PixelMapa.decodar(px))].map(c => String.fromCharCode(c)).join('') : '';
        out[id] = { px: !!px, valido: px && __tc.PixelMapa.valido(px), bg: sc.bg.asset, objs: px ? px.o.length : 0, casas: px ? px.o.filter(o => o[0] === 'h' || o[0] === 'b').length : 0, kb: px ? Math.round(JSON.stringify(px).length / 1024) : 0, cv: !!cv, mats, ms: Math.round(ms), walls: sc.walls.length };
      } catch (e) { out[id] = { erro: e.message }; }
    }
    return out;
  }, ids);
  for (const id of ids) {
    const x = r[id]; console.log(id, JSON.stringify(x));
    chk(x && x.px && x.valido && x.cv, id + ': a cena sai com o mapa em pixel e desenha');
    chk(x && !x.bg, id + ': sem imagem de fundo subida');
  }
  chk(r.cidadeGrande.casas > 40, 'a cidade grande tem as casas como peças');
  chk(r.vila.mats.includes('w') || r.vila.casas > 0, 'as casas da vila viram assoalho ou casas');
  // desligado: como antes
  const r2 = await ev(async () => { const L = __tc.Gerador.LUGARES.find(l => l.id === 'tribo'), pl = L.gerar(L.padrao(), { seed: 3, estilo: 'comum' }); const sc = await L.criar(pl, 'Sem px', {}); return { px: !!sc.px, bg: !!sc.bg.asset }; });
  chk(!r2.px && r2.bg, 'sem "Desenho em pixel", a cena sobe a imagem como antes');
  if (process.env.FOTOS) {
    await ev(() => { const s = Object.values(__tc.Store.S.scenes).find(s => s.name === 'Px cidadeGrande'); __tc.Store.switchScene ? __tc.Store.switchScene(s.id) : null; });
  }
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
