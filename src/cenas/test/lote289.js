// Bateria do lote 289 (as Cenas): os prédios de infiltração com caminho livre (nenhuma sala fechada pelos móveis,
// nenhuma sala abarrotada, nada na frente das portas além das placas de pressão).
const { open } = require('./lib');
(async () => { const t = await open({ w: 800, h: 600 }); const r = await t.page.evaluate(() => {
  const R = {}, ex = {}; let tot = 0, salas = 0; const add = (k, tag) => { R[k] = (R[k] || 0) + 1; (ex[k] = ex[k] || []).length < 4 && ex[k].push(tag); };
  function analisa(p, tag, terreo) {
    const W = Math.ceil(p.W), H = Math.ceil(p.H), bloq = new Set(), oc = new Map();
    for (const w of p.paredes) { if (w.k === 'door' || w.k === 'secret' || w.k === 'veil') continue; const v = w.x1 === w.x2;
      if (v) for (let s = Math.min(w.y1, w.y2); s < Math.max(w.y1, w.y2); s++) bloq.add((w.x1 - 1) + ',' + s + '|' + w.x1 + ',' + s);
      else for (let s = Math.min(w.x1, w.x2); s < Math.max(w.x1, w.x2); s++) bloq.add(s + ',' + (w.y1 - 1) + '|' + s + ',' + w.y1); }
    for (const o of p.objetos || []) { if (/tapete|portao|grade|pisa|marca|vela|candel|tocha|luz|folha|flor|planta|grama|escada|lustre|hera|espelho|estandarte|toalheiro|quadro/.test(o.id)) continue; const r4 = ((Math.round((o.rot || 0) / 90) % 4) + 4) % 2, sw = o.fw ? (r4 ? o.fh : o.fw) : (o.s || 1), sh = o.fw ? (r4 ? o.fw : o.fh) : (o.s || 1); for (let y = Math.floor(o.y + 1e-6); y < Math.ceil(o.y + sh - 1e-6); y++) for (let x = Math.floor(o.x + 1e-6); x < Math.ceil(o.x + sw - 1e-6); x++) oc.set(x + ',' + y, o.id); }
    const passa = (a, b, c, d) => !bloq.has(Math.min(a, c) + ',' + Math.min(b, d) + '|' + Math.max(a, c) + ',' + Math.max(b, d));
    const S = p.salas || []; salas += S.length;
    const bfs = (comMoveis) => { const vis = new Set(), fila = [];
      const ini = []; const ch = p.chegada; if (ch && (Number.isFinite(ch.x) || Array.isArray(ch))) ini.push(Array.isArray(ch) ? [Math.floor(ch[0]), Math.floor(ch[1])] : [Math.floor(ch.x), Math.floor(ch.y)]); for (const k2 of ['sobe', 'desce', 'descida']) { const v = p[k2]; if (v && Number.isFinite(v.x)) ini.push([Math.floor(v.x), Math.floor(v.y)]); else if (Array.isArray(v) && Number.isFinite(v[0])) ini.push([Math.floor(v[0]), Math.floor(v[1])]); } for (const o of p.objetos || []) if (/^(escada|alcapao)/.test(o.id)) ini.push([Math.floor(o.x), Math.floor(o.y)]); if (terreo) { for (let x = 0; x < W; x++) ini.push([x, 0], [x, H - 1]); for (let y = 0; y < H; y++) ini.push([0, y], [W - 1, y]); }
      else for (const a of p.marcas || []) if (a && Number.isFinite(a.x)) ini.push([Math.floor(a.x), Math.floor(a.y)]);
      if (!terreo && !ini.length && S[0]) ini.push([S[0].x, S[0].y]);
      for (const [x, y] of ini) if (!(comMoveis && oc.has(x + ',' + y))) { vis.add(x + ',' + y); fila.push([x, y]); }
      while (fila.length) { const [x, y] = fila.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x2 = x + dx, y2 = y + dy, k = x2 + ',' + y2; if (x2 < 0 || y2 < 0 || x2 >= W || y2 >= H || vis.has(k) || (comMoveis && oc.has(k)) || !passa(x, y, x2, y2)) continue; vis.add(k); fila.push([x2, y2]); } }
      return vis; };
    for (const w of p.paredes) if (w.k === 'door' || w.k === 'secret') { const v = w.x1 === w.x2, a = v ? [w.x1 - 1, Math.min(w.y1, w.y2)] : [Math.min(w.x1, w.x2), w.y1 - 1], b = v ? [w.x1, Math.min(w.y1, w.y2)] : [Math.min(w.x1, w.x2), w.y1]; const m = oc.get(a.join(',')) || oc.get(b.join(',')); if (m) add('móvel na frente de uma porta', tag + ' ' + m); }
    const v0 = bfs(false), v1 = bfs(true);
    for (const q of S) { let a = false, b = false, livres = 0; for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) { if (v0.has(x + ',' + y)) a = true; if (v1.has(x + ',' + y)) b = true; if (!oc.has(x + ',' + y)) livres++; }
      if (!a) add('sala sem porta (fechada por paredes)', tag + ' ' + q.papel); else if (!b && terreo) { add('sala onde não se chega a pé (móveis fecham o caminho)', tag + ' ' + q.papel); window.__d = window.__d || []; if (window.__d.length < 6) { const ds = p.paredes.filter(w => (w.k === 'door' || w.k === 'secret' || w.k === 'veil') && ((w.x1 === w.x2 && (w.x1 === q.x || w.x1 === q.x + q.w) && w.y1 >= q.y && w.y1 < q.y + q.h) || (w.y1 === w.y2 && (w.y1 === q.y || w.y1 === q.y + q.h) && w.x1 >= q.x && w.x1 < q.x + q.w))); window.__d.push(tag + ' ' + q.papel + ' ' + q.w + 'x' + q.h + ': ' + (ds.length ? ds.map(w => { const v = w.x1 === w.x2, a = v ? [w.x1 - 1, Math.min(w.y1, w.y2)] : [Math.min(w.x1, w.x2), w.y1 - 1], b = v ? [w.x1, Math.min(w.y1, w.y2)] : [Math.min(w.x1, w.x2), w.y1]; return w.k + ' [' + (oc.get(a.join(',')) || 'livre') + ' | ' + (oc.get(b.join(',')) || 'livre') + ']' + (v1.has(a.join(',')) || v1.has(b.join(',')) ? ' lado alcançado' : ' nenhum lado alcançado'); }).join('; ') : 'sem porta na beira')); } if (terreo && !window.__g) { const g = []; for (let y = 0; y < H; y++) { let row = ''; for (let x = 0; x < W; x++) { const k = x + ',' + y; row += oc.has(k) ? oc.get(k)[0] : v1.has(k) ? '.' : S.some(q2 => x >= q2.x && x < q2.x + q2.w && y >= q2.y && y < q2.y + q2.h) ? (x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h ? 'X' : ',') : ' '; } g.push(row); } window.__g = { tag, papel: q.papel, g, ids: [...new Set([...oc.values()])] }; } }
      if (livres / (q.w * q.h) < 0.35 && q.w * q.h > 2) add('sala abarrotada', tag + ' ' + q.papel);
      if ((q.w < 2 || q.h < 2) && q.papel !== 'corredor') add('sala com 1 quadrado de largura', tag + ' ' + q.papel); }
  }
  for (const id of ['mansao', 'casarao', 'guilda', 'fortaleza', 'torre', 'acampamento', 'ruas', 'masmorra', 'catacumbas', 'castelo', 'ruinas', 'arena']) for (let seed = 1; seed <= 8; seed++) { const L = __tc.Gerador.LUGARES.find(l => l.id === id); let p; try { p = L.gerar(L.padrao(), { seed, estilo: 'comum' }); } catch (e) { add('erro', id + ' ' + e.message); continue; } tot++; analisa(p, id + ' s' + seed, true); for (const a of p.andares || []) analisa(a, id + ' s' + seed + ' ' + (a.nomeAndar || a.nivel), false); }
  return { R, ex, tot, salas, d: window.__d };
});
  console.log(JSON.stringify(r.R)); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FALHOU:', m); } };
  ok(!r.R['sala onde não se chega a pé (móveis fecham o caminho)'], 'salas fechadas: ' + JSON.stringify(r.ex['sala onde não se chega a pé (móveis fecham o caminho)'] || []));
  ok(!r.R['sala abarrotada'], 'abarrotadas: ' + JSON.stringify(r.ex['sala abarrotada'] || []));
  ok(!(r.ex['móvel na frente de uma porta'] || []).some(x => !/placaPressao/.test(x)), 'móvel na porta: ' + JSON.stringify(r.ex['móvel na frente de uma porta'] || []));
  await t.close(); console.log(fails ? fails + ' FALHARAM' : 'tudo certo'); process.exit(fails ? 1 : 0); })();
