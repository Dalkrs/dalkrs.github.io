// (lote 328) A troca de biomas certa: o mapa guarda o bioma (px.bios), o Continuar lê o guardado (e o escolhido à mão,
// px.bio); Lava, Terra corrompida, Tundra e Cristais têm chão próprio em pixel; na transição, as árvores mudam aos poucos.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 820 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const r = await page.evaluate(async () => {
    const T = __tc, G = T.Gerador, L = G.LUGARES.find(l => l.id === 'regiao'), out = { det: {}, chao: {} };
    const mk = async (bio, seed) => { const st = Object.assign(L.padrao(), { bioma: bio, W: 30, H: 24, mistura: 'pouca' }); return L.criar(L.gerar(st, { seed: seed || 3, estilo: 'comum' }), 'T ' + bio, { pixel: true, hora: 'dia', o: st }); };
    for (const b of ['floresta', 'selva', 'lava', 'tundra', 'corrompida', 'costa']) {
      const sc = await mk(b); out.det[b] = [G.biomaDaBorda(sc, 'l').id, (sc.px.bios || [])[0] && sc.px.bios[0][0]];
      const ch = T.PixelMapa.decodar(sc.px), c = {}; for (const v of ch) { const s = String.fromCharCode(v); c[s] = (c[s] || 0) + 1; }
      out.chao[b] = Object.entries(c).sort((a, b2) => b2[1] - a[1])[0][0];
    }
    // floresta → deserto: as árvores perto da emenda e longe
    const f = await mk('floresta', 7); T.UI.switchScene(f.id);
    const c0 = f.cols; await G.continuar(f, 'l', 'deserto');
    const arv = (x0, x1) => f.px.o.filter(o => o[0] === 'T' && o[1] >= x0 && o[1] < x1).length;
    const w = f.cols - c0; out.perto = arv(c0, c0 + Math.round(w * 0.2)); out.longe = arv(f.cols - Math.round(w * 0.2), f.cols);
    out.bios = f.px.bios; out.dir = G.biomaDaBorda(f, 'l').id; out.esq = G.biomaDaBorda(f, 'o').id;
    // o escolhido à mão vale
    const px = Object.assign({}, f.px, { bio: 'neve' }); T.Store.tx('x', () => T.Store.scn({ px }));
    out.mao = G.biomaDaBorda(T.Store.scene(), 'l').id;
    out.campo = !!document.getElementById('sc-bio-mapa') || null;
    return out;
  });
  console.log(JSON.stringify(r));
  for (const [b, [d, g]] of Object.entries(r.det)) ok(d === b && g === b, b + ': guardado ' + g + ', lido ' + d);
  ok(r.chao.lava === 'x' && r.chao.tundra === 'z' && r.chao.corrompida === 'u', 'chão próprio: lava basalto, tundra, corrompida — ' + JSON.stringify(r.chao));
  ok(r.perto > r.longe, `floresta → deserto: mais árvores perto da emenda (${r.perto}) que longe (${r.longe})`);
  ok(Array.isArray(r.bios) && r.bios.length === 2 && r.dir === 'deserto' && r.esq === 'floresta', 'depois de juntar: cada pedaço com o seu bioma — ' + JSON.stringify(r.bios));
  ok(r.mao === 'neve', 'o bioma escolhido à mão vale');
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
