// (lote 428) Os bugs das cidades: a ponte de verdade (sem telhado por cima), a hera só no telhado, nenhuma peça em cima da
// outra, o varal que não cruza barraca; as cidades antigas consertadas no desenho; e o jogador vê os telhados por fora.
const { open } = require('./lib');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
(async () => {
  const t = await open({ arredores: true, w: 1366, h: 768 }); const { page } = t; const errs = []; page.on('pageerror', e => errs.push(e.message));
  const ev = (f, a) => page.evaluate(f, a), w = ms => page.waitForTimeout(ms);
  await ev(() => { window.__semPixelTeste = false; __tc.App.opt.genArr = 'nenhum';
    window.__cid = async (seed, hora) => { const L = __tc.Gerador.LUGARES.find(l => l.id === 'cidade'), st = L.padrao(); st.rio = true; st.muralha = true; st.detalhe = 'rico'; const p = L.gerar(st, { estilo: 'comum', seed, trava: null, base: null }); const sc = await L.criar(p, 'C' + seed, { pixel: true, hora: hora || 'dia', op: st, o: L.opcoesDe(st) }); return { p, sc }; }; });
  for (const seed of [2, 3, 4, 5, 9, 14]) {
    const r = await ev(async seed => {
      const { p, sc } = await window.__cid(seed), o = sc.px.o, q = sc.px.q || 2, ch = __tc.PixelMapa.decodar(sc.px), W = sc.px.W * q, em = (x, y) => String.fromCharCode(ch[Math.floor(y * q) * W + Math.floor(x * q)] || 95);
      const casas = o.filter(c => c[0] === 'h' || c[0] === 'b').map(c => { if (c[0] === 'b') return c.slice(1, 5); const v = c[3] % 180 !== 0, a = (v ? c[4] : c[5]) / 2, b = (v ? c[5] : c[4]) / 2; return [c[1] - a, c[2] - b, c[1] + a, c[2] + b]; });
      const B = o.filter(x => x[0] === 'B' && x[6] > 0), pontas = B.flatMap(b => [[b[1], b[2]], [b[3], b[4]]]);
      const hera = o.filter(x => x[0] === 'I').filter(x => !casas.some(c => x[1] >= c[0] - 0.2 && x[3] <= c[2] + 0.2 && x[2] >= c[1] - 0.2 && x[4] <= c[3] + 0.5)).length;
      const bar = o.filter(x => x[0] === 's').map(x => [x[1], x[2], x[1] + x[3], x[2] + x[4]]), car = o.filter(x => x[0] === 'k').map(x => { const v = Math.abs((x[3] || 0) % 180) > 45 && Math.abs((x[3] || 0) % 180) < 135; return v ? [x[1] - 0.55, x[2] - 1.2, x[1] + 0.55, x[2] + 1.2] : [x[1] - 1.2, x[2] - 0.55, x[1] + 1.2, x[2] + 0.55]; }), poco = o.filter(x => x[0] === 'p').map(x => [x[1] - 0.5, x[2] - 0.5, x[1] + 0.5, x[2] + 0.5]);
      const bate = (a, b) => a[0] < b[2] - 0.15 && a[2] > b[0] + 0.15 && a[1] < b[3] - 0.15 && a[3] > b[1] + 0.15; let cima = 0;
      for (const a of car.concat(poco)) for (const b of bar.concat(casas)) if (bate(a, b)) cima++;
      let var_ = 0; for (const l of o.filter(x => x[0] === 'l')) for (let k = 0.1; k < 0.95; k += 0.05) { const x = l[1] + (l[3] - l[1]) * k, y = l[2] + (l[4] - l[2]) * k; if (bar.some(r2 => x > r2[0] && x < r2[2] && y > r2[1] && y < r2[3])) { var_++; break; } }
      const cv = __tc.PixelMapa.canvasDe(sc);
      return { pontes: B.length, plano: p.pontes.length, molhada: pontas.filter(([x, y]) => em(x, y) === 'a').length, madeira: (sc.px.c.match(/w/g) || []).length, tetos: (cv._tetos || []).length, hera, cima, var_, carNaAgua: o.filter(x => 'kap'.includes(x[0]) && em(x[1], x[2]) === 'a').length };
    }, seed);
    ok(r.pontes === r.plano && r.pontes > 0, seed + ': cada ponte é uma peça ' + JSON.stringify(r)); ok(!r.molhada, seed + ': as pontas da ponte no seco: ' + r.molhada); ok(!r.tetos, seed + ': nenhuma ponte com telhado: ' + r.tetos);
    ok(!r.hera, seed + ': a hera só no telhado: ' + r.hera); ok(!r.cima && !r.carNaAgua, seed + ': nada em cima de nada: ' + r.cima + '/' + r.carNaAgua); ok(!r.var_, seed + ': o varal não cruza barraca: ' + r.var_);
  }
  // a cidade antiga: a ponte como mancha de tábuas e o desnível solto na rua — consertada só no desenho
  const v = await ev(async () => {
    const { p, sc } = await window.__cid(2), q = 2, W = sc.px.W * q, H = sc.px.H * q, ch = __tc.PixelMapa.decodar(sc.px), o = sc.px.o;
    for (const b of p.pontes) { const c = Math.cos(b.ang || 0), s = Math.sin(b.ang || 0); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = (i + 0.5) / q - b.x, y = (j + 0.5) / q - b.y; if (Math.abs(x * c + y * s) < b.comp / 2 + 1 && Math.abs(-x * s + y * c) < b.larg / 2) ch[j * W + i] = 119; } }
    let c = ''; for (let i = 0; i < ch.length;) { let k = 1; while (ch[i + k] === ch[i]) k++; c += String.fromCharCode(ch[i]) + (k > 1 ? k : ''); i += k; }
    const A = new Int8Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) A[j * W + i] = i < W * 0.45 + Math.sin(j / 20) * 12 ? 0 : 1;
    const px = Object.assign({}, sc.px, { c, o: o.filter(x => x[0] !== 'B').concat([['I', 30, 20, 31, 24]]), alt: __tc.PixelMapa.altCod(A), n: 99 }); delete px.arrimo;
    __tc.Store.setCurrent(sc.id); __tc.Store.scene().px = px; const guarda = JSON.stringify(px), cv = __tc.PixelMapa.canvasDe(__tc.Store.scene()), S = cv.width / px.W, g = cv.getContext('2d');
    const b = p.pontes[0], d = g.getImageData(Math.round(b.x * S), Math.round((b.y - b.larg / 2 - 0.1) * S), 1, 1).data;
    window.__velha = cv; return { tetos: cv._tetos.length, igual: JSON.stringify(__tc.Store.scene().px) === guarda, d: [...d] };
  });
  ok(!v.tetos, 'a cidade antiga: a ponte sem telhado'); ok(v.igual, 'a cena guardada não muda');
  if (process.env.FOTOS) require('fs').writeFileSync(process.env.FOTOS + '/velha.png', Buffer.from((await ev(() => window.__velha.toDataURL())).split(',')[1], 'base64'));
  // o jogador do lado de fora vê o telhado; o NPC lá dentro continua escondido
  const casa = await ev(async () => {
    const { sc } = await window.__cid(3), T = __tc; T.Store.setCurrent(sc.id); const s = T.Store.scene(), q = s.px.q, ch = T.PixelMapa.decodar(s.px), W = s.px.W * q, caixas = s.px.o.filter(o => o[0] === 'h').map(c => { const v = c[3] % 180 !== 0, a = (v ? c[4] : c[5]) / 2, b = (v ? c[5] : c[4]) / 2; return { x0: c[1] - a, y0: c[2] - b, x1: c[1] + a, y1: c[2] + b }; }), k = caixas.find(k => 'rR'.includes(String.fromCharCode(ch[Math.floor((k.y1 + 2.5) * q) * W + Math.floor((k.x0 + k.x1) / 2 * q)])));
    const cx = (k.x0 + k.x1) / 2, cy = k.y1 + 2;
    const pc = T.Props.novo(s, 'barril', Math.floor(cx) * s.cell, Math.floor(cy) * s.cell, 1, false); delete pc.prop; pc.name = 'Dain'; pc.owner = '*'; pc.vis = { on: true, range: 0 };
    T.Store.tx('d', () => T.Store.add('tokens', pc)); T.UI.renderAll(); T.App.viewer = 'player'; T.App.view.z = 0.7; T.Render.centerOn(cx * s.cell, ((k.y0 + k.y1) / 2) * s.cell); T.Vision.invalidate(); T.Render.request(); return k;
  });
  await w(3500);
  const cor = k => ev(k => { const s = __tc.Store.scene(), c = document.querySelector('#cv'), r = c.getBoundingClientRect(); const out = []; const g = c.getContext('2d'); for (const [fx, fy] of [[0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7]]) { const p = __tc.Render.toScreen((k.x0 + (k.x1 - k.x0) * fx) * s.cell, (k.y0 + (k.y1 - k.y0) * fy) * s.cell), x = p[0] * c.width / r.width, y = p[1] * c.height / r.height; const d = g.getImageData(x, y, 1, 1).data; out.push(d[0] + d[1] + d[2]); } return out; }, k);
  await cor(casa); await w(500); const a = await cor(casa); ok(a.every(x => x > 120), 'o telhado aparece para quem está fora: ' + a);
  const antes = await page.locator('#stage').screenshot();
  await ev(k => { const T = __tc, s = T.Store.scene(), np = T.Props.novo(s, 'barril', Math.floor((k.x0 + k.x1) / 2) * s.cell, Math.floor((k.y0 + k.y1) / 2) * s.cell, 1, false); delete np.prop; np.name = 'Espião'; window.__v0 = [T.App.view.x, T.App.view.y, T.App.view.z]; T.Store.tx('n', () => T.Store.add('tokens', np)); T.Render.request(); }, casa); await w(600); console.log(JSON.stringify(await ev(() => [window.__v0, [__tc.App.view.x, __tc.App.view.y, __tc.App.view.z]])));
  const b = await cor(casa); const depois = await page.locator('#stage').screenshot(); if (process.env.FOTOS) { require('fs').writeFileSync(process.env.FOTOS + '/d1.png', antes); require('fs').writeFileSync(process.env.FOTOS + '/d2.png', depois); } ok(JSON.stringify(a) === JSON.stringify(b), 'o NPC dentro da casa não aparece: ' + a + ' / ' + b);
  if (process.env.FOTOS) await page.screenshot({ path: process.env.FOTOS + '/jogador.png' });
  await ev(() => { __tc.Store.scene().tetos = false; __tc.Render.request(); }); await w(500);
  const c2 = await cor(casa); ok(c2.every(x => x < 90), 'com os telhados desligados na cena, volta a névoa: ' + c2);
  console.log((fails ? fails + ' de ' + n + ' falharam' : n + ' verificações passaram') + (errs.length ? ' · ERROS: ' + errs.slice(0, 3).join(' | ') : ''));
  await t.close(); process.exit(fails || errs.length ? 1 : 0);
})();
