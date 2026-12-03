// Lote 305: a análise do gerador das Cenas (bordas, água, estradas, árvores, pedras) em 15 cenas. FOTO=1 guarda as fotos.
const { open } = require('./lib');
const fs = require('fs');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  const out = [];
  for (const [id, seeds] of [['regiao', [3, 7, 11, 19]], ['lago', [2, 5]], ['praia', [2, 5]], ['penhasco', [2, 5]], ['desfiladeiro', [2]], ['encontro', [2, 5, 9]], ['vila', [4]]]) for (const seed of seeds) {
    const r = await page.evaluate(async ([id, seed]) => {
      const T = __tc, L = T.Gerador.LUGARES.find(l => l.id === id), st = L.padrao ? L.padrao() : {};
      if (id === 'regiao' && st) { const B = ['floresta', 'campo', 'pantano', 'deserto', 'neve', 'montanha'], b = B[seed % B.length]; if ('bioma' in st) st.bioma = b; }
      let p; try { p = L.gerar(st, { seed, estilo: 'comum' }); } catch (e) { return { erro: 'gerar: ' + e.message }; }
      let sc; try { sc = await L.criar(p, id + ' ' + seed, { pixel: true, hora: 'dia' }); } catch (e) { return { erro: 'criar: ' + e.message }; }
      sc = T.Store.S.scenes[sc.id]; T.UI.switchScene(sc.id); T.Render.fit(); T.Render.request();
      await new Promise(r => setTimeout(r, 500));
      const px = sc.px; if (!px || !T.PixelMapa.valido(px)) return { semPx: true, bioma: st.bioma };
      const q = px.q || 2, W = px.W * q, H = px.H * q, d = T.PixelMapa.decodar(px), ch = k => String.fromCharCode(d[k]);
      const AG = new Set(['a']), VIA = new Set(['e', 'r', 'R']);
      // 1) bordas retas: pares de materiais de chão diferentes (fora água/via), quanto da borda corre reto por >= 3 quadrados
      let borda = 0, reta = 0; const L3 = 3 * q;
      const isLand = c => !AG.has(c) && !VIA.has(c) && c !== 'V' && c !== '_';
      for (let y = 0; y < H; y++) { let run = 0; for (let x = 0; x < W - 1; x++) { const a = ch(y * W + x), b = ch(y * W + x + 1); if (a !== b && isLand(a) && isLand(b)) { borda++; } }
      }
      // linhas verticais retas: a fronteira (x|x+1) igual em várias linhas seguidas
      for (let x = 0; x < W - 1; x++) { let run = 0; for (let y = 0; y < H; y++) { const a = ch(y * W + x), b = ch(y * W + x + 1); if (a !== b && isLand(a) && isLand(b)) run++; else { if (run >= L3) reta += run; run = 0; } } if (run >= L3) reta += run; }
      let bordaH = 0, retaH = 0;
      for (let y = 0; y < H - 1; y++) { let run = 0; for (let x = 0; x < W; x++) { const a = ch(y * W + x), b = ch((y + 1) * W + x); if (a !== b && isLand(a) && isLand(b)) { bordaH++; run++; } else { if (run >= L3) retaH += run; run = 0; } } if (run >= L3) retaH += run; }
      // 2) água: componentes; tocam a beira?
      const vis = new Uint8Array(W * H), comps = [];
      for (let k = 0; k < W * H; k++) if (!vis[k] && d[k] === 97) { let n = 0, beiras = new Set(); const st2 = [k]; vis[k] = 1; while (st2.length) { const c = st2.pop(); n++; const x = c % W, y = (c / W) | 0; if (x === 0) beiras.add('O'); if (x === W - 1) beiras.add('L'); if (y === 0) beiras.add('N'); if (y === H - 1) beiras.add('S'); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const nk = ny * W + nx; if (!vis[nk] && d[nk] === 97) { vis[nk] = 1; st2.push(nk); } } } comps.push([n, beiras.size]); }
      const aguaMiuda = comps.filter(c => c[0] < q * q * 3).length, aguas = comps.length, rioSoUmaBeira = comps.filter(c => c[0] > 200 && c[1] === 1).length;
      // 3) estradas: componentes; cruzam água sem ponte?
      let viaNaAgua = 0; for (let k = 0; k < W * H; k++) if (VIA.has(ch(k))) { const x = k % W, y = (k / W) | 0; if ((x + 1 < W && d[k + 1] === 97) || (y + 1 < H && d[k + W] === 97)) viaNaAgua++; }
      const vis2 = new Uint8Array(W * H), vias = []; for (let k = 0; k < W * H; k++) if (!vis2[k] && VIA.has(ch(k))) { let n = 0, b = new Set(); const s2 = [k]; vis2[k] = 1; while (s2.length) { const c = s2.pop(); n++; const x = c % W, y = (c / W) | 0; if (x === 0 || y === 0 || x === W - 1 || y === H - 1) b.add(1); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const nk = ny * W + nx; if (!vis2[nk] && VIA.has(String.fromCharCode(d[nk]))) { vis2[nk] = 1; s2.push(nk); } } } vias.push([n, b.size]); }
      const viaSolta = vias.filter(v => v[0] > q * q * 2 && !v[1]).length, viaMiuda = vias.filter(v => v[0] <= q * q * 2).length;
      // 4) árvores: em água / estrada / pedra; densidade no meio x nas bordas
      const ar = px.o.filter(o => o[0] === 'T'), mat = o => { const x = Math.floor(o[1] * q), y = Math.floor(o[2] * q); return x >= 0 && y >= 0 && x < W && y < H ? ch(y * W + x) : '?'; };
      const arErr = ar.filter(o => AG.has(mat(o)) || VIA.has(mat(o)) || mat(o) === 'k').length;
      const pedras = px.o.filter(o => o[0] === 'R'); const pedErr = pedras.filter(o => AG.has(mat(o)) || VIA.has(mat(o))).length;
      // árvores sozinhas (sem vizinha a 2 quadrados) — salpicado
      const soz = ar.filter(o => !ar.some(b => b !== o && Math.hypot(b[1] - o[1], b[2] - o[2]) < 2)).length;
      const mats = {}; for (let k = 0; k < W * H; k++) { const c = ch(k); mats[c] = (mats[c] || 0) + 1; }
      return { bioma: st.bioma, W: px.W, H: px.H, mats: Object.entries(mats).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([a, b]) => a + ':' + Math.round(b * 100 / (W * H)) + '%').join(' '), borda: borda + bordaH, retaPct: Math.round((reta + retaH) * 100 / Math.max(1, borda + bordaH)), aguas, aguaMiuda, rioSoUmaBeira, viaNaAgua, vias: vias.length, viaSolta, viaMiuda, arvores: ar.length, arErr, arSozinhas: soz, pedras: pedras.length, pedErr };
    }, [id, seed]);
    if (process.env.FOTO) await page.screenshot({ path: `${process.env.TC_SCRATCH || '/tmp'}/c_${id}_${seed}.png` });
    out.push(id + ' ' + seed + ' ' + JSON.stringify(r));
  }
  console.log(out.join('\n'));
  const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) console.log('ERROS', er.slice(0, 5).join('\n'));
  await t.close();
})();
