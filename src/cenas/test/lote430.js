// (lote 429) A LÓGICA DOS CENÁRIOS, medida no mapa em pixel que sai (não na foto): as ruas ligadas à praça, a porta com rua, o rio de
// ponta a ponta, a ponte onde a rua cruza a água, a casa que não monta em outra nem na rua, a luz espalhada, o povoado plano; na
// natureza, a estrada inteira, a ponte em terra firme, o abismo e a ilha no lugar deles. SEMENTES=n aumenta a prova.
const { open } = require('./lib');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
(async () => {
  const t = await open({ arredores: true }); const { page } = t; const NS = +process.env.SEMENTES || 4;
  await page.evaluate(() => {
    window.__semPixelTeste = false;
    window.__mede = async (id, seed, op, arr) => {
      const T = __tc; T.App.opt.genArr = arr || 'nenhum'; const L = T.Gerador.LUGARES.find(l => l.id === id), st = Object.assign(L.padrao(), op || {});
      const p0 = L.gerar(st, { estilo: 'comum', seed, trava: null, base: null }), sc = await L.criar(p0, 'x', { pixel: true, hora: 'dia', op: st, o: L.opcoesDe(st) });
      const px = sc.px, q = px.q || 2, W = px.W * q, H = px.H * q, ch = T.PixelMapa.decodar(px), a = p0.arredores ? p0.a : 0, p = p0.arredores ? p0.lugar : p0;
      const C = s => new Set(s.split('').map(c => c.charCodeAt(0))), RUA = C(id === 'castelo' ? 'rRpeP' : id === 'cidade' ? 'rRpecl' : 'rRpec'), AG = C('aI');
      const V = new Uint8Array(W * H); for (let k = 0; k < V.length; k++) V[k] = RUA.has(ch[k]) ? 1 : 0;
      // (o terreiro da casa e o piso dela não são rua)
      const some = (x0, y0, x1, y1, so) => { for (let j = Math.max(0, Math.floor((y0 + a) * q)); j < Math.min(H, (y1 + a) * q); j++) for (let i = Math.max(0, Math.floor((x0 + a) * q)); i < Math.min(W, (x1 + a) * q); i++) if (!so || so.has(ch[j * W + i])) V[j * W + i] = 0; };
      for (const z of p.quintais || []) if (z.w > 0) some(z.x, z.y, z.x + z.w, z.y + z.h, C('eP')); for (const z of p.patios || []) if (z.w > 0) some(z.x, z.y, z.x + z.w, z.y + z.h);
      for (const z of (p.predios || []).concat(p.casas || [])) if (z.w > 0) { some(z.x, z.y, z.x + z.w, z.y + z.h); some(z.x - 0.8, z.y - 0.8, z.x + z.w + 0.8, z.y + z.h + 0.8, C('pP')); }
      // a ponte, a escada e as pedras do vau ligam
      const liga = (x0, y0, x1, y1, r) => { const L2 = Math.hypot(x1 - x0, y1 - y0) || 1; for (let s = 0; s <= L2; s += 0.2) { const x = x0 + (x1 - x0) * s / L2, y = y0 + (y1 - y0) * s / L2; for (let j = Math.floor((y - r) * q); j <= (y + r) * q; j++) for (let i = Math.floor((x - r) * q); i <= (x + r) * q; i++) if (i >= 0 && j >= 0 && i < W && j < H) V[j * W + i] = 1; } };
      const B = px.o.filter(o => o[0] === 'B');
      for (const o of B) { if (o[6]) liga(o[1], o[2], o[3], o[4], 0.8); else for (let y = Math.min(o[2], o[4]); y <= Math.max(o[2], o[4]); y += 0.5) liga(Math.min(o[1], o[3]) - 0.5, y, Math.max(o[1], o[3]) + 0.5, y, 0.5); }
      const PT = Uint8Array.from(ch, (v, k) => { if (AG.has(v)) return 0; const x = (k % W + 0.5) / q, y = (Math.floor(k / W) + 0.5) / q; for (const o of B) { const L2 = Math.hypot(o[3] - o[1], o[4] - o[2]) || 1, u = Math.max(0, Math.min(1, ((x - o[1]) * (o[3] - o[1]) + (y - o[2]) * (o[4] - o[2])) / L2 / L2)); if (o[6] ? Math.hypot(o[1] + (o[3] - o[1]) * u - x, o[2] + (o[4] - o[2]) * u - y) < o[6] / 2 + 0.6 : x > Math.min(o[1], o[3]) - 0.5 && x < Math.max(o[1], o[3]) + 0.5 && y > Math.min(o[2], o[4]) - 0.5 && y < Math.max(o[2], o[4]) + 0.5) return 1; } return 0; });      // (a água passa por baixo da ponte)
      for (const o of px.o) if (o[0] === 'E' && !(p.patios || []).some(z => (o[1] + o[3]) / 2 - a > z.x - 1 && (o[2] + o[4]) / 2 - a > z.y - 1 && (o[1] + o[3]) / 2 - a < z.x + z.w + 1 && (o[2] + o[4]) / 2 - a < z.y + z.h + 1)) liga((o[1] + o[3]) / 2, (o[2] + o[4]) / 2, (o[1] + o[3]) / 2, (o[2] + o[4]) / 2, 1.2);
      for (const d of p.pintados || []) if (d.k === 'pedras') for (const z of d.pts) liga(z[0] + a, z[1] + a, z[0] + a, z[1] + a, 0.8);
      const comp = (M, min) => { const id = new Int32Array(W * H).fill(-1), out = []; for (let k0 = 0; k0 < M.length; k0++) { if (!M[k0] || id[k0] >= 0) continue; const f = [k0], me = { n: 0, bordas: new Set() }; id[k0] = out.length; for (let u = 0; u < f.length; u++) { const k = f[u], x = k % W, y = (k / W) | 0; me.n++; if (!x) me.bordas.add('o'); if (!y) me.bordas.add('n'); if (x === W - 1) me.bordas.add('l'); if (y === H - 1) me.bordas.add('s'); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const z = Y * W + X; if (M[z] && id[z] < 0) { id[z] = out.length; f.push(z); } } } out.push(me); } return { id, c: out }; };
      const R = comp(V), A = comp(Uint8Array.from(ch, (v, k) => AG.has(v) || PT[k] ? 1 : 0)), maior = R.c.reduce((m, c, i) => c.n > (R.c[m] || { n: -1 }).n ? i : m, 0), tot = R.c.reduce((s, c) => s + c.n, 0);
      const ruaPerto = (x, y, r) => { for (let j = Math.floor((y - r) * q); j <= (y + r) * q; j++) for (let i = Math.floor((x - r) * q); i <= (x + r) * q; i++) if (i >= 0 && j >= 0 && i < W && j < H && R.id[j * W + i] === maior) return true; return false; };
      const casas = (p.predios || p.casas || []).filter(k => k.w > 0 && k.porta && !(p.patios || []).some(z => k.x >= z.x && k.y >= z.y && k.x + k.w <= z.x + z.w && k.y + k.h <= z.y + z.h)), semRua = casas.filter(k => !ruaPerto((k.porta.x1 + k.porta.x2) / 2 + a, (k.porta.y1 + k.porta.y2) / 2 + a, 2.2)).length;
      const cx = (p.predios || p.casas || []).filter(k => k.w > 0); let sobre = 0; for (let i = 0; i < cx.length; i++) for (let j = i + 1; j < cx.length; j++) { const u = cx[i], v = cx[j]; if (Math.min(u.x + u.w, v.x + v.w) - Math.max(u.x, v.x) > 0.6 && Math.min(u.y + u.h, v.y + v.h) - Math.max(u.y, v.y) > 0.6) sobre++; }
      let naRua = 0; for (const o of px.o) if (o[0] === 'T') { const x = Math.floor(o[1] * q), y = Math.floor(o[2] * q); if (x >= 0 && y >= 0 && x < W && y < H && C('rRe').has(ch[y * W + x])) naRua++; }
      const Alt = T.PixelMapa.altDe(px), firme = (x, y) => { const X = Math.max(0, Math.min(W - 1, Math.floor(x * q))), Y = Math.max(0, Math.min(H - 1, Math.floor(y * q))); return ch[Y * W + X] !== 86; };
      const noAr = B.filter(o => o[6]).filter(o => { const L2 = Math.hypot(o[3] - o[1], o[4] - o[2]) || 1, ux = (o[3] - o[1]) / L2, uy = (o[4] - o[2]) / L2; return !firme(o[1] - ux * 0.4, o[2] - uy * 0.4) || !firme(o[3] + ux * 0.4, o[4] + uy * 0.4); }).length;
      const postes = (sc.lights || []).map(l => [l.x / sc.cell, l.y / sc.cell]); let juntos = 0; for (let i = 0; i < postes.length; i++) for (let j = i + 1; j < postes.length; j++) if (Math.hypot(postes[i][0] - postes[j][0], postes[i][1] - postes[j][1]) < 1.2) juntos++;
      const r = { ruaLigada: tot ? R.c[maior].n / tot : 1, comps: R.c.filter(c => c.n > 12).length, soltas: R.c.filter((c, i) => c.n > 12 && !c.bordas.size && i !== maior).length, bordasRua: [...(R.c[maior] || { bordas: [] }).bordas].join(''), casas: casas.length, semRua, sobre, naRua, noAr, juntos, luzes: postes.length,
        rios: A.c.filter(c => c.n > 60).map(c => [...c.bordas].join('')), alto: Alt ? Alt.filter(v => v).length / Alt.length : 0, vazio: ch.filter(v => v === 86).length / ch.length, abismos: (p.abismos || []).length, temRio: !!(p.rio || (p.aguas || []).some(x => x && x.k === 'rio')), lago: (p.aguas || []).some(x => x && x.k === 'lago'), agua: A.c.reduce((s, c) => s + c.n, 0) / ch.length, sit: p.sit };
      if (window.__foto) { const cv = T.PixelMapa.canvasDe(sc), g = cv.getContext('2d'), e = cv.width / W; g.fillStyle = 'rgba(255,0,200,.75)'; for (let k = 0; k < V.length; k++) if (V[k] && R.id[k] !== maior) g.fillRect((k % W) * e, Math.floor(k / W) * e, e, e); g.fillStyle = 'yellow'; for (const k of casas) if (!ruaPerto((k.porta.x1 + k.porta.x2) / 2 + a, (k.porta.y1 + k.porta.y2) / 2 + a, 2.2)) g.fillRect((k.porta.x1 + a) * q * e - 6, (k.porta.y1 + a) * q * e - 6, 14, 14); r.foto = cv.toDataURL(); }
      T.Store.removeScene(sc.id); return r;
    };
  });
  const mede = (id, s, op, arr) => page.evaluate(([id, s, op, arr]) => window.__mede(id, s, op, arr), [id, s, op || null, arr || null]);
  if (process.env.FOTO) { await page.evaluate(() => { window.__foto = 1; }); let k = 0; for (const x of process.env.FOTO.split(' ')) { const [id, s, op, arr] = x.split('|'); const r = await mede(id, +s, op ? JSON.parse(op) : {}, arr); require('fs').writeFileSync('/tmp/s/t_' + (k++) + '.png', Buffer.from(r.foto.split(',')[1], 'base64')); delete r.foto; console.log(x, JSON.stringify(r)); } await t.close(); return; }
  const V = process.env.VERB, pct = v => Math.round(v * 1000) / 10 + '%';
  // 1) os povoados
  // (lote 508: o castelo e o cemitério foram refeitos, com o relevo próprio; ver test/lote508.js)
  const pov = [['cidade', {}], ['cidade', { tamanho: 'pequena' }], ['cidade', { tamanho: 'grande' }], ['cidade', { mar: true }], ['cidade', {}, 'medio'], ['vila', {}], ['vila', { tamanho: 'grande' }, 'medio'], ['tribo', {}], ['porto', {}, 'medio']];
  for (const [id, op, arr] of pov) for (let s = 1; s <= NS; s++) {
    const r = await mede(id, s * 13 + 2, op, arr), nome = id + ' ' + JSON.stringify(op) + (arr ? ' com arredores' : '') + ' semente ' + (s * 13 + 2) + ': '; if (V) console.log(nome, JSON.stringify(r));
    ok(r.ruaLigada > (id === 'castelo' || id === 'tribo' ? 0.8 : 0.94), nome + 'as ruas ligadas entre si: ' + pct(r.ruaLigada) + ', ' + r.comps + ' pedaços');
    ok(r.semRua <= Math.max(0, Math.floor(r.casas * 0.03)), nome + r.semRua + ' de ' + r.casas + ' casas sem rua na porta');
    ok(!r.sobre, nome + r.sobre + ' casas montadas uma na outra');
    ok(r.naRua <= 2, nome + r.naRua + ' árvores no meio da rua');
    ok(r.alto < 0.12, nome + 'barranco solto no povoado: ' + pct(r.alto));
    if (id === 'cidade') { ok(r.temRio ? r.rios.some(b => b.length >= 2) : true, nome + 'o rio vai de uma ponta à outra: ' + r.rios); ok(r.juntos <= 2, nome + r.juntos + ' luzes amontoadas'); ok(r.bordasRua.length >= 2, nome + 'as saídas chegam à borda: ' + r.bordasRua); }
  }
  // 2) a cidade grande, nos cinco traçados
  for (const m of ['velha', 'porto', 'terracos', 'canion', 'morro']) { const r = await mede('cidadeGrande', 5, { modelo: m }); if (V) console.log(m, JSON.stringify(r)); ok(r.ruaLigada > 0.93, 'cidade grande ' + m + ': ruas ligadas ' + pct(r.ruaLigada)); ok(!r.sobre, 'cidade grande ' + m + ': ' + r.sobre + ' casas montadas'); }
  // 3) a natureza
  const nat = [['regiao', { agua: 'rio' }], ['regiao', { bioma: 'montanha', agua: 'rio' }], ['regiao', { bioma: 'deserto', agua: 'rio' }], ['lago', {}], ['praia', {}], ['penhasco', {}], ['desfiladeiro', {}], ['encontro', { terreno: 'estrada' }], ['encontro', { terreno: 'montanha' }], ['encontro', { terreno: 'neve' }]];
  for (const [id, op] of nat) for (let s = 1; s <= NS + 1; s++) {
    const r = await mede(id, s * 7 + 1, op), nome = id + ' ' + JSON.stringify(op) + ' (' + r.sit + ') semente ' + (s * 7 + 1) + ': '; if (V) console.log(nome, JSON.stringify(r));
    ok(!r.soltas, nome + r.soltas + ' pedaços de estrada que não ligam nada');
    ok(!r.noAr, nome + r.noAr + ' pontes com a ponta no ar');
    if (r.abismos) ok(r.vazio > 0.03, nome + 'o abismo aparece: ' + pct(r.vazio));
    if (r.temRio && id === 'regiao') ok(r.rios.some(b => b.length >= 2) || r.rios.length > 0 && r.lago, nome + 'o rio de borda a borda: ' + r.rios);
    if (r.lago) ok(r.agua > 0.05, nome + 'o lago aparece');
  }
  ok(!t.errs.filter(x => !/\[warning\]/.test(x)).length, 'sem erros: ' + t.errs.join(' | ').slice(0, 200));
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
