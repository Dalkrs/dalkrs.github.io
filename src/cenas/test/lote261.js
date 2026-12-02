// (lote 261) Interiores com móveis em pixel: na cena com o mapa em pixel, os objetos parados (mesa, cama, baú…) saem em
// pixel (pequenos, ampliados sem suavizar); numa cena comum, continuam como eram.
const { open } = require('./lib');
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  const erros = []; page.on('pageerror', e => erros.push(e.message));
  const r = await ev(async () => {
    const L = __tc.Gerador.LUGARES.find(l => l.id === 'interior'), pl = L.gerar(L.padrao(), { seed: 3, estilo: 'comum' });
    const sc = await L.criar(pl, 'Int px', { pixel: true, hora: 'dia' }); __tc.UI.switchScene(sc.id);
    const s2 = __tc.Store.scene(), props = (s2.tokens || []).filter(t => t.prop);
    // um objeto desenhado num canvas pequeno: em pixel, a borda não tem meio-transparente
    const cv = document.createElement('canvas'); cv.width = cv.height = 400; const g = cv.getContext('2d'); g.scale(4, 4);
    const tk = props.find(t => /mesa|cama|bau|armario|estante/.test(t.prop)) || props[0];
    __tc.Props.draw(g, Object.assign({}, tk, { x: 10, y: 10 }), s2, 0);
    const d = g.getImageData(0, 0, 400, 400).data; let meio = 0, cheio = 0; for (let i = 3; i < d.length; i += 4) { if (d[i] > 0 && d[i] < 180) meio++; if (d[i] === 255) cheio++; }
    return { px: !!s2.px, n: props.length, prop: tk && tk.prop, meio, cheio };
  });
  console.log(JSON.stringify(r));
  chk(r.px && r.n > 5, 'o interior em pixel tem os móveis');
  chk(r.cheio > 50 && r.meio < r.cheio * 0.2, 'o móvel sai em pixel (borda dura)');
  await w(500);
  chk(!erros.length, 'sem erro na página ' + erros.join(' | '));
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
