// (lote 431 · a atualização 430) A LÓGICA DOS LUGARES FECHADOS, medida no que sai: a casa por dentro, a mansão, a guilda, a rua, a
// masmorra e a arena. Toda sala se alcança e tem móvel, o banheiro não é a maior sala, a árvore não nasce no quarto, o tapete cai
// no andar dele, a luz não atravessa a rocha, a piscina tem água, o navio é um navio. SEMENTES=n aumenta a prova.
const { open } = require('./lib');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
const S = Array.from({ length: +process.env.SEMENTES || 4 }, (_, i) => i + 1);
(async () => {
  const t = await open({ arredores: true, w: 1366, h: 768 }); const { page } = t; const errs = []; page.on('pageerror', e => errs.push(e.message));
  const ev = (f, a) => page.evaluate(f, a);
  await ev(() => { window.__semPixelTeste = false; __tc.App.opt.genArr = 'nenhum';
    window.__pl = (id, seed, op) => { const L = __tc.Gerador.LUGARES.find(l => l.id === id), st = Object.assign(L.padrao(), op || {}); return { L, st, p: L.gerar(st, { estilo: 'comum', seed, trava: null, base: null }) }; };
    window.__ce = async (id, seed, op, hora) => { const { L, st, p } = window.__pl(id, seed, op), sc = await L.criar(p, 'C', { pixel: true, hora: hora || 'dia', op: st, o: L.opcoesDe(st) }), W = sc.px.W * 2, H = sc.px.H * 2, ch = __tc.PixelMapa.decodar(sc.px);
      return { p, sc, em: (x, y) => { const i = Math.floor(x * 2), j = Math.floor(y * 2); return i < 0 || j < 0 || i >= W || j >= H ? '!' : String.fromCharCode(ch[j * W + i]); } }; };
    // dá para ir a pé de uma sala a todas as outras (pelas portas, abertas ou não)
    window.__alcance = p => { const W = p.W, H = p.H, muro = new Set(), k = (a, b, c, d) => [a, b, c, d].join();
      for (const w of p.paredes) { if (w.k === 'door' || w.k === 'window' || w.k === 'grade') continue; if (w.x1 === w.x2) for (let y = Math.min(w.y1, w.y2); y < Math.max(w.y1, w.y2); y++) muro.add(k(w.x1 - 1, y, w.x1, y)); else if (w.y1 === w.y2) for (let x = Math.min(w.x1, w.x2); x < Math.max(w.x1, w.x2); x++) muro.add(k(x, w.y1 - 1, x, w.y1)); }
      const q0 = p.salas[0], vis = new Set([q0.x + ',' + q0.y]), f = [[q0.x, q0.y]];
      while (f.length) { const [x, y] = f.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, c = X + ',' + Y; if (X < 0 || Y < 0 || X >= W || Y >= H || vis.has(c)) continue; if (muro.has(k(Math.min(x, X), Math.min(y, Y), Math.max(x, X), Math.max(y, Y)))) continue; vis.add(c); f.push([X, Y]); } }
      return p.salas.filter(q => !vis.has((q.x + (q.w >> 1)) + ',' + (q.y + (q.h >> 1)))).map(q => q.papel); };
  });

  /* 1. as peças andam todas juntas quando os andares se juntam */
  const and = await ev(() => { const A = __tc.PixelMapa.andaPeca, G = A(['G', 1, 2, 3, 4, '#123456'], 10, 1), p = A(['p', 1, 2, 0.5], 10, 1), W = A(['W', 1, 0, [0, 0, 1, 1], [[1, 1, 2]]], 5, 5), f = A(['flora', 1, 2, 'x', 7], 10, 1); return JSON.stringify([G, p, W, f]); });
  ok(and === JSON.stringify([['G', 11, 3, 13, 5, '#123456'], ['p', 11, 3, 0.5], ['W', 1, 0, [5, 5, 6, 6], [[6, 6, 2]]], ['flora', 11, 3, 'x', 7]]), 'a peça anda inteira, de qualquer tipo — ' + and);
  for (const id of ['mansao', 'guilda', 'casarao']) for (const seed of S.slice(0, 2)) {
    const r = await ev(async ([id, seed]) => { const { sc, em } = await window.__ce(id, seed), G = sc.px.o.filter(o => o[0] === 'G'); const PISO = 'wXHDCPp'; return { n: G.length, fora: G.filter(g => ![[g[1] + 0.3, g[2] + 0.3], [g[3] - 0.3, g[4] - 0.3], [(g[1] + g[3]) / 2, (g[2] + g[4]) / 2]].every(q => PISO.includes(em(...q)))).map(g => g.join() + em((g[1] + g[3]) / 2, (g[2] + g[4]) / 2)) }; }, [id, seed]);
    ok(r.n >= 2 && !r.fora.length, `${id} ${seed}: os tapetes dentro das salas — ` + JSON.stringify(r).slice(0, 200));
  }

  /* 2. as sedes, a rua, o crime: as salas têm lógica */
  for (const id of ['mansao', 'casarao', 'torre', 'guilda', 'fortaleza', 'ruas', 'crime', 'sobmedida']) {
    const maus = await ev(([id, S]) => { const maus = []; for (const seed of S) for (const p0 of [window.__pl(id, seed).p]) for (const p of [p0].concat(p0.andares || [])) {
      const tag = id + ' ' + seed + ' n' + (p.nivel || 0) + ': ', area = q => q.w * q.h, com = p.salas.filter(q => q.papel !== 'corredor');
      const fora = window.__alcance(p); if (fora.length) maus.push(tag + 'não se alcança ' + fora.join());
      for (const f of new Set(com.map(q => q.faixa || ''))) { const l = com.filter(q => (q.faixa || '') === f); }
      const ban = com.filter(q => q.papel === 'banheiro'); if (ban.length && com.length > 3 && ban.some(b => area(b) >= Math.max(...com.map(area)))) maus.push(tag + 'o banheiro é a maior sala');
      const ob = p.objetos.map(o => [o.id, o.x + (o.fw || o.s || 1) / 2, o.y + (o.fh || o.s || 1) / 2]), em = (q, o) => o[1] > q.x && o[1] < q.x + q.w && o[2] > q.y && o[2] < q.y + q.h;
      for (const q of com) { const d = ob.filter(o => em(q, o)); if (!d.length && area(q) >= 9) maus.push(tag + q.papel + ' vazia'); const mato = d.filter(o => /^(arvore|moita|arbusto|pinheiro|flores|toco)$/.test(o[0])); if (mato.length && !/jardim|estufa|patio|quintal|terraco/.test(q.papel)) maus.push(tag + mato[0][0] + ' dentro de ' + q.papel); } }
      return maus; }, [id, S]);
    ok(!maus.length, id + ': ' + maus.slice(0, 5).join(' | '));
  }

  /* 3. a casa por dentro: o chão de fora é gramado com a trilha, sem telhado; o templo, a biblioteca, o quartel, os banhos */
  const inte = await ev(async () => { const o = {}; for (const tipo of ['casa', 'taverna', 'templo', 'biblioteca', 'quartel', 'banhos', 'enfermaria', 'ferraria', 'senhor']) for (const seed of [1, 2, 3, 4, 5, 6]) {
      const { p, sc, em } = await window.__ce('interior', seed, { tipo }); const ms = p.salas.flatMap(q => q.moveis.map(m => Object.assign({ papel: q.papel }, m)));
      const d = p.porta, r = { fora: em(0.5, 0.5), trilha: em(2 + (d.x1 + d.x2) / 2, 2 + p.H + 1), teto: sc.px.semTeto === 1 && !sc.px.o.some(x => 'hb'.includes(x[0]) && x[0].length === 1),
        beliches: ms.filter(m => m.emFila).length, bancos: ms.filter(m => m.papel === 'nave' && m.id === 'banco').map(m => m.x - p.entra[0]), estantes: ms.filter(m => m.papel === 'biblioteca' && m.id === 'estante' && m.arranjo).length,
        agua: p.relevo.filter(q => q.t === 'agua' && q.k === 'rect').map(q => em(2 + q.x + q.w / 2, 2 + q.y + q.h / 2)).join(''), pis: p.relevo.some(q => q.t === 'agua' && q.w >= 3),
        tap: p.salas.every(q => q.moveis.filter(m => m.id === 'tapete').every(a => { const w = a.fw || a.s, h = a.fh || a.s; return a.x >= q.x && a.y >= q.y && a.x + w <= q.x + q.w && a.y + h <= q.y + q.h && q.moveis.filter(m => m.id === 'mesa').every(m => { const s = m.s || 2; const bate = a.x < m.x + s && a.x + w > m.x && a.y < m.y + s && a.y + h > m.y; return !bate || (w > s - 0.01 && a.x <= m.x + 0.01 && a.x + w >= m.x + s - 0.01) || q.w < 4 || q.h < 4; }); })) };
      (o[tipo] = o[tipo] || []).push(r); } return o; });
  const todos = Object.values(inte).flat();
  ok(todos.every(r => r.fora === 'g'), 'em volta da casa, gramado — ' + todos.map(r => r.fora).join(''));
  ok(todos.every(r => r.trilha === 'r'), 'a trilha de pedra chega na porta — ' + todos.map(r => r.trilha).join(''));
  ok(todos.every(r => r.teto), 'a casa por dentro nunca ganha telhado');
  ok(todos.every(r => /^a*$/.test(r.agua)), 'a tina e a piscina têm água — ' + todos.map(r => r.agua).join(','));
  ok(inte.banhos.filter(r => r.pis).length >= 4, 'a casa de banhos tem a piscina — ' + inte.banhos.map(r => r.pis).join());
  ok(inte.quartel.filter(r => r.beliches >= 3).length >= 5 && inte.enfermaria.filter(r => r.beliches >= 4).length >= 5, 'as camas em fila — ' + inte.quartel.concat(inte.enfermaria).map(r => r.beliches).join());
  ok(inte.biblioteca.filter(r => r.estantes >= 2).length >= 4, 'as fileiras de estantes — ' + inte.biblioteca.map(r => r.estantes).join());
  ok(inte.templo.every(r => r.bancos.length >= 6 && r.bancos.some(v => v < -1) && r.bancos.some(v => v > 1)), 'os bancos do templo dos dois lados do corredor — ' + JSON.stringify(inte.templo.map(r => r.bancos.length)));
  ok(todos.every(r => r.tap), 'o tapete fica dentro da sala e, debaixo da mesa, é maior que ela');

  // o interior que entra na cena de fora: cada móvel na casa dele, nenhum preso na beira do mapa de fora
  const anx = await ev(async () => { const T = __tc, G = T.Gerador, V = G.LUGARES.find(l => l.id === 'vila'), I = G.LUGARES.find(l => l.id === 'interior'), pl = V.gerar(V.padrao(), { seed: 5, estilo: 'comum' }), sc = await V.criar(pl, 'V', { pixel: true, hora: 'dia' }); T.UI.switchScene(sc.id);
    const d = pl.casas[0].porta, ent = T.Props.novo(sc, 'entrada', d.x1 * sc.cell, d.y1 * sc.cell, 1, false); sc.tokens.push(ent); const W0 = sc.cols, n0 = sc.tokens.length, p = T.Interior.gerar({ tipo: 'taverna', w: 5, h: 6, p: 's', seed: 3, andares: { cima: 1 } });
    await I.criar(p, 'T', { op: { fora: sc.id, tok: ent.id }, pixel: true, relevo: true, hora: 'dia' }); const s2 = T.Store.S.scenes[sc.id]; return { novos: s2.tokens.length - n0, presos: s2.tokens.slice(n0).filter(k => k.prop && k.x / s2.cell < W0).map(k => k.prop) }; });
  ok(anx.novos > 10 && !anx.presos.length, 'os móveis do interior anexado dentro dele — ' + JSON.stringify(anx));
  // a lareira, o fogão e o armário com as costas na parede
  const cst = await ev(S => { const maus = []; for (const tipo of ['casa', 'taverna', 'senhor']) for (const s of S) { const { p } = window.__pl('interior', s, { tipo }); for (const q of p.salas) for (const m of q.moveis) if (/^(lareira|fogao|armario|estante|cama)$/.test(m.id) && !m.arranjo) { const r = Math.round((m.rot || 0) / 90) % 2, w = m.fw ? (r ? m.fh : m.fw) : m.s, h = m.fw ? (r ? m.fw : m.fh) : m.s; if (Math.min(m.x - q.x, m.y - q.y, q.x + q.w - m.x - w, q.y + q.h - m.y - h) > 0.01) maus.push(tipo + s + ':' + m.id); } } return maus; }, S);
  ok(cst.length <= 1, 'o móvel de costas fica na parede — ' + cst.join());

  /* 4. a masmorra: a luz não atravessa a rocha, e nada fica enterrado nela */
  const TIPOS = [['masmorra', 'pedra'], ['masmorra', 'caverna'], ['masmorra', 'cripta'], ['masmorra', 'esgoto'], ['masmorra', 'fortaleza'], ['catacumbas', null]];
  for (const [id, tipo] of TIPOS) for (const seed of S.slice(0, 2)) {
    const r = await ev(async ([id, tipo, seed]) => { const { sc, em } = await window.__ce(id, seed, tipo ? { tipo } : {}), c = sc.cell, ws = sc.walls.map(w => [w.x1 / c, w.y1 / c, w.x2 / c, w.y2 / c]);
      const cruza = (ax, ay, bx, by) => ws.some(([x1, y1, x2, y2]) => { const d = (bx - ax) * (y2 - y1) - (by - ay) * (x2 - x1); if (Math.abs(d) < 1e-9) return false; const u = ((x1 - ax) * (y2 - y1) - (y1 - ay) * (x2 - x1)) / d, v = ((x1 - ax) * (by - ay) - (y1 - ay) * (bx - ax)) / d; return u > 0 && u < 1 && v >= -1e-6 && v <= 1 + 1e-6; });
      let vaza = 0, rocha = 0, n = 0; for (const k of sc.tokens) { if (!k.prop) continue; n++; const rr = Math.round((k.rot || 0) / 90) % 2, x = k.x / c + ((rr ? k.fh : k.fw) || k.size || 1) / 2, y = k.y / c + ((rr ? k.fw : k.fh) || k.size || 1) / 2;
        if (em(x, y) === 'K') { if (!/grilhoes|estandarte|tocha/.test(k.prop)) rocha++; continue; } const lz = k.light && k.light.on !== false && (k.light.bright || k.light.dim || k.light.r); if (!lz) continue;
        for (let a = 0; a < 24; a++) { const A = a / 24 * 6.283, ux = Math.cos(A), uy = Math.sin(A); let rk = 0, D = 0; for (let d = 0.5; d < 9; d += 0.5) { if (em(x + ux * d, y + uy * d) === 'K') rk += 0.5; else rk = 0; if (rk >= 2.5) { D = d; break; } } if (D && !cruza(x, y, x + ux * D, y + uy * D)) { vaza++; break; } } }
      return { n, vaza, rocha }; }, [id, tipo, seed]);
    ok(!r.vaza && r.rocha <= 2, `${id} ${tipo || ''} ${seed}: a luz para na rocha, nada enterrado — ` + JSON.stringify(r));
  }

  /* 5. as arenas: a trilha na clareira e no círculo, o navio com casco e mastros */
  const ar = await ev(async () => { const o = {}; for (const tipo of ['clareira', 'circulo', 'fantasma']) { const { p, sc, em } = await window.__ce('arena', 4, { tipo }); let tr = 0; for (let y = p.H / 2; y < p.H; y += 0.5) for (let x = p.W / 2 - 3; x < p.W / 2 + 3; x += 0.5) if (em(x, y) === 'e') { tr++; break; } o[tipo] = { tr, falta: p.H - tr, navio: sc.px.o.filter(q => q[0] === 'navio').map(q => [q[3].length, q[6].length])[0] || null }; } return o; });
  ok(ar.clareira.tr >= 20 && ar.circulo.tr >= 20, 'a trilha da borda até o meio — ' + JSON.stringify(ar));
  ok(ar.fantasma.navio && ar.fantasma.navio[0] >= 20 && ar.fantasma.navio[1] === 2, 'o navio fantasma: o casco e os dois mastros — ' + JSON.stringify(ar.fantasma));

  ok(!errs.length, 'sem erros na página: ' + errs.slice(0, 3).join(' | '));
  console.log(fails ? `${fails} de ${n} falharam` : `tudo certo (${n})`); await t.close(); process.exit(fails ? 1 : 0);
})();
