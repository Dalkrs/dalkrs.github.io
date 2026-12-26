/* ---------------------------------------------------------------
   10i3c. O QUE CAI DE QUEM SE MACHUCA (lote 491): os 24 resíduos novos, e as Lascas, o Pó e o Ectoplasma refeitos em pixel.
   Entram na mesma arte das marcas (MarcasArte.PINTA) e no mesmo relógio (Marcas.TIPOS). A lista mora em TC.ferimentos.
   --------------------------------------------------------------- */
(() => {
  const { PINTA, VIDA, CARIMBO, kit } = MarcasArte, { h2, mancha, espalha, nPor, fbm, by } = kit;
  const um = (K, l) => l[Math.floor(K.rn() * l.length)];
  const poe = (o, f) => Object.assign({}, o, { depois(K) { if (o.depois) o.depois(K); f(K); } });
  const vivas = (n, m) => K => espalha(K, nPor(K, n, m || 24), 0, (x, y) => K.vivos.push([x, y]));
  // um caco (triângulo torto, com a luz de um lado) e um graveto
  function caco(K, x, y, r, c) { const g = K.rn() * 6.283, p = [0, 2.1 + K.rn() * 0.5, 4.2 + K.rn() * 0.5].map(a => [Math.cos(a + g) * r * (0.7 + K.rn() * 0.6), Math.sin(a + g) * r * (0.7 + K.rn() * 0.6)]), L = (a, b, i, j) => (b[0] - a[0]) * (j - a[1]) - (b[1] - a[1]) * (i - a[0]);
    for (let j = -r * 1.4; j <= r * 1.4; j++) for (let i = -r * 1.4; i <= r * 1.4; i++) { const d = [L(p[0], p[1], i, j), L(p[1], p[2], i, j), L(p[2], p[0], i, j)], m = Math.min(...d); if (m < 0) { if (m > -r * 0.9 && i + j > 0) K.put(x + i, y + j, c[3]); continue; } K.put(x + i, y + j, m < r * 0.8 ? c[0] : i + j < 0 ? c[1] : c[2]); } }
  function pau(K, x, y, l, c) { const a = K.rn() * 3.14, X = Math.cos(a), Y = Math.sin(a); for (let i = -l / 2; i < l / 2; i++) { K.put(x + X * i, y + Y * i + 1, c[2]); K.put(x + X * i, y + Y * i, i < 0 ? c[0] : c[1]); } }
  function fio(K, x, y, l, c) { let a = K.rn() * 6.283; for (let i = 0; i < l; i++) { a += (K.rn() - 0.5) * 0.9; x += Math.cos(a); y += Math.sin(a); if (K.livre(x, y)) K.put(x, y, c); } }
  // o pó: pontinhos que ficam mais ralos para fora
  const po = (cores, forca) => ({ p(d, nz, h, mat, i, j, K, gr, xx, yy) { const e = d + (nz - 0.45) * 0.7; if (e < -0.12) return null; return (e + 0.12) * (forca || 1.1) > h2(xx, yy, K.sd + 21) ? cores[Math.floor(h * cores.length)] : null; } });
  const F = {
    sazul: poe(mancha([[14, 34, 100], [36, 92, 210], [24, 62, 164]], [164, 226, 255]), vivas(4)),
    snegro: poe(mancha([[6, 4, 10], [22, 14, 30], [12, 8, 18]], [78, 56, 106], 1.1), vivas(3)),
    souro: poe(mancha([[150, 92, 16], [238, 180, 54], [206, 140, 30]], [255, 248, 204]), vivas(5)),
    sprata: poe(mancha([[78, 86, 106], [172, 182, 202], [130, 140, 164]], [252, 254, 255]), vivas(4)),
    sverde: poe(mancha([[26, 64, 12], [104, 186, 34], [68, 140, 22]], [230, 255, 150]), K => { espalha(K, nPor(K, 3, 14), 0, (x, y) => { for (const [a, b] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) K.put(x + a, y + b, [204, 250, 120]); K.put(x, y, [44, 96, 16]); }); vivas(4)(K); }),
    sfogo: { p(d, nz, h, mat, i, j, K, gr, xx, yy) { const e = d + (nz - 0.55) * 0.9; if (e < 0) return e > -0.2 && h < 0.18 ? [58, 40, 34] : null; if (e < 0.06) return [40, 18, 14]; const v = Math.abs(fbm(xx / K.U * 3.4, yy / K.U * 3.4, K.sd + 9) - 0.5); if (v < 0.05) { if (h < 0.3) K.vivos.push([i, j]); return v < 0.02 ? [255, 214, 92] : [250, 126, 30]; } return v < 0.09 ? [176, 48, 20] : nz > 0.55 ? [64, 28, 24] : [86, 34, 24]; } },
    sgelo: poe(po([[232, 246, 255], [196, 226, 244], [150, 200, 232]], 0.7), K => { espalha(K, nPor(K, 6, 20), 0.2, (x, y) => (K.rn() < 0.4 ? K.carimbo(K.rn() < 0.4 ? 'cristal' : 'cristalzinho', x, y) : caco(K, x, y, 2 + K.rn() * 1.6, [[246, 252, 255], [206, 234, 250], [150, 204, 236], [70, 122, 168]]))); vivas(3)(K); }),
    lascas: poe(po([[206, 170, 118], [176, 138, 90]], 0.4), K => { espalha(K, nPor(K, 7, 22), 0.15, (x, y) => pau(K, x, y, 4 + K.rn() * 6, [[206, 160, 100], [150, 102, 58], [74, 46, 28]])); for (let i = 0; i < 3; i++) espalha(K, 1, 0, (x, y) => fio(K, x, y, 9 + K.rn() * 8, [238, 228, 206])); }),
    serragem: poe(po([[222, 190, 134], [196, 160, 104], [170, 130, 80]], 1), K => { for (let i = 0; i < 5; i++) espalha(K, 1, 0, (x, y) => fio(K, x, y, 9 + K.rn() * 10, um(K, [[200, 50, 58], [238, 228, 206], [70, 110, 190]]))); }),
    pecas: poe(mancha([[10, 10, 14], [32, 30, 38], [20, 20, 26]], [92, 92, 108], 1.3), K => { espalha(K, nPor(K, 3, 10), 0.3, (x, y) => { const v = K.rn(); if (v < 0.35) K.carimbo('eng', x, y); else if (v < 0.7) K.carimbo('engP', x, y); else if (v < 0.85) K.carimbo('mola', x, y); else K.carimbo('parafuso', x, y); }); espalha(K, 3, 0.5, (x, y) => K.carimbo(K.rn() < 0.5 ? 'parafuso' : 'mola', x, y)); }),
    faiscas: poe(po([[40, 38, 44], [60, 56, 62], [26, 24, 30]], 0.6), K => { for (let i = 0; i < 4; i++) espalha(K, 1, 0, (x, y) => { fio(K, x, y, 10 + K.rn() * 8, um(K, [[196, 60, 40], [60, 120, 200], [230, 180, 60]])); K.vivos.push([x, y]); }); vivas(3)(K); }),
    vapor: poe(mancha([[8, 8, 12], [36, 32, 34], [22, 20, 24]], [128, 120, 116]), K => { espalha(K, 2, 0.4, (x, y) => K.carimbo('parafuso', x, y)); vivas(4)(K); }),
    vidro: { p: () => null, depois(K) { espalha(K, nPor(K, 9, 26), 0.2, (x, y) => { const b = um(K, [[110, 200, 226], [210, 90, 110], [240, 196, 90], [120, 200, 130], [190, 220, 236]]); caco(K, x, y, 1.6 + K.rn() * 2.4, [[250, 254, 255], b.map(v => Math.min(255, v + 36)), b, [30, 34, 44]]); if (K.rn() < 0.5) K.vivos.push([x, y]); }); espalha(K, nPor(K, 10, 40), 0.3, (x, y) => K.put(x, y, [236, 248, 252])); } },
    porcelana: { p: () => null, depois(K) { espalha(K, nPor(K, 8, 22), 0.2, (x, y) => caco(K, x, y, 1.8 + K.rn() * 2.4, [[255, 255, 252], [244, 238, 230], K.rn() < 0.3 ? [120, 150, 206] : [212, 204, 200], [56, 48, 54]])); espalha(K, nPor(K, 8, 30), 0.3, (x, y) => K.put(x, y, [240, 234, 228])); } },
    rocha: poe(po([[150, 140, 126], [122, 112, 100], [176, 166, 150]], 0.5), K => espalha(K, nPor(K, 7, 22), 0.2, (x, y) => (K.rn() < 0.6 ? K.carimbo(K.rn() < 0.45 ? 'pedra' : 'pedrinha', x, y) : caco(K, x, y, 2 + K.rn() * 2, [[190, 180, 164], [146, 136, 122], [100, 92, 84], [44, 38, 34]])))),
    cristais: { p: () => null, depois(K) { espalha(K, nPor(K, 6, 18), 0.15, (x, y) => { const c = um(K, [[178, 140, 255], [120, 200, 255], [255, 150, 220]]), e = c.map(v => Math.round(v * 0.45)), H = 3 + Math.floor(K.rn() * 4); for (let j = -H; j <= 1; j++) { const w = j < -H + 2 ? j + H : 2; for (let i = -w; i <= w; i++) K.put(x + i, y + j, Math.abs(i) === w || j === 1 ? e : i < 0 ? [250, 246, 255] : c); } K.vivos.push([x, y - H + 1]); }); espalha(K, nPor(K, 6, 20), 0.3, (x, y) => K.put(x, y, [226, 214, 255])); } },
    folhas: { p: () => null, depois(K) { espalha(K, 2, 0, (x, y) => pau(K, x, y, 8 + K.rn() * 5, [[150, 108, 64], [116, 80, 46], [60, 40, 26]])); espalha(K, nPor(K, 12, 34), 0.25, (x, y) => { const v = K.rn(); if (v < 0.35) K.carimbo('folha', x, y); else if (v < 0.6) K.carimbo('folhaS', x, y); else { const c = um(K, [[246, 170, 200], [252, 214, 228], [224, 112, 150]]); K.put(x, y, c); K.put(x + 1, y, c); K.put(x + 1, y + 1, c.map(z => z * 0.8)); K.vivos.push([x, y]); } }); } },
    cogumelo: poe(po([[176, 196, 92], [140, 122, 168], [214, 220, 150]], 0.7), K => { espalha(K, nPor(K, 3, 9), 0.1, (x, y) => K.carimbo(K.rn() < 0.5 ? 'cogu' : 'coguV', x, y)); vivas(5)(K); }),
    po: poe(po([[222, 214, 192], [196, 186, 160], [168, 158, 134]], 0.9), K => espalha(K, nPor(K, 3, 10), 0.1, (x, y) => { const v = K.rn(); if (v < 0.3) K.carimbo('osso', x, y); else if (v < 0.5) K.carimbo('ossoV', x, y); else caco(K, x, y, 1.6 + K.rn() * 1.4, [[250, 244, 226], [232, 222, 198], [196, 184, 156], [84, 74, 60]]); })),
    areia: { p(d, nz, h, mat, i, j, K, gr, xx, yy) { const e = d + (nz - 0.5) * 0.7; if (e < -0.25) return null; if (e < 0) return h < 0.3 + e ? [226, 194, 132] : null; if (e < 0.07) return [176, 134, 78]; const l = ((i - K.CX) + (j - K.CY)) / K.U + (nz - 0.5) * 0.8 + (by(xx, yy) - 0.5) * 0.3; return h < 0.05 ? [255, 240, 200] : l < -0.18 ? [244, 216, 156] : l > 0.24 ? [196, 154, 94] : [224, 190, 128]; }, depois: vivas(3) },
    tinta: { p: () => null, depois(K) { const c = [[36, 98, 216], [232, 64, 124], [248, 200, 50], [20, 18, 30], [60, 180, 120]]; for (let v = 0; v < 4; v++) espalha(K, 1, 0, (x, y) => { const k = c[Math.floor(K.rn() * 5)], r = K.U * K.R * (0.24 + K.rn() * 0.26), f = K.rn() * 9; for (let j = -r * 1.5; j <= r * 1.5; j++) for (let i = -r * 1.5; i <= r * 1.5; i++) { const a = Math.atan2(j, i), d = Math.hypot(i, j), m = r * (0.78 + 0.2 * Math.sin(a * 5 + f) + 0.14 * Math.sin(a * 9 + f * 2)); if (d < m) K.put(x + i, y + j, d > m - 1 ? k.map(z => z * 0.7) : i + j < -r * 0.7 && i + j > -r * 1.1 ? k.map(z => Math.min(255, z + 80)) : k); } for (let q = 0; q < 5; q++) { const a = K.rn() * 6.283, d = r * (1.3 + K.rn() * 0.8); K.put(x + Math.cos(a) * d, y + Math.sin(a) * d, k); K.put(x + Math.cos(a) * d + 1, y + Math.sin(a) * d, k); } }); } },
    papel: { p: () => null, depois(K) { espalha(K, nPor(K, 6, 16), 0.2, (x, y) => { const w = 3 + Math.floor(K.rn() * 5), hh = 2 + Math.floor(K.rn() * 3), s = K.rn() < 0.5 ? 0.35 : -0.35; for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) { const Y = y + j + Math.round(i * s); K.put(x + i, Y + 1, [92, 76, 60]); K.put(x + i, Y, i === 0 && j ? [150, 96, 54] : j === 1 && i % 2 && i < w - 1 ? [70, 58, 60] : [244, 234, 210]); } }); espalha(K, nPor(K, 5, 14), 0.3, (x, y) => K.carimbo('letra' + Math.floor(K.rn() * 3), x, y)); } },
    estrelas: { p(d, nz, h, mat, i, j, K, gr, xx, yy) { const e = d + (nz - 0.55) * 0.9; if (e < 0) return null; if (e < 0.06) return [120, 104, 226]; if ((e + 0.35) < by(xx, yy)) return null; return h > 0.985 ? [255, 255, 255] : nz > 0.56 ? [58, 40, 124] : [18, 20, 60]; }, depois(K) { espalha(K, nPor(K, 7, 30), 0.25, (x, y) => { K.put(x, y, [255, 255, 255]); if (K.rn() < 0.4) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) K.put(x + a, y + b, [170, 180, 255]); K.vivos.push([x, y]); }); } },
    fumaca: { p(d, nz, h, mat, i, j, K, gr, xx, yy) { const e = d + (nz - 0.5) * 1.1; if (e < -0.1) return null; return (e + 0.1) * 1.9 < by(xx, yy) ? null : nz > 0.58 ? [52, 40, 74] : nz > 0.45 ? [28, 20, 42] : [12, 8, 20]; }, depois: vivas(7) },
    ecto: { p(d, nz, h, mat, i, j, K, gr, xx, yy) { const e = d + (nz - 0.5) * 0.9; if (e < 0) return null; return e * 1.7 < by(xx, yy) ? null : nz > 0.56 ? [232, 255, 250] : nz > 0.44 ? [160, 240, 228] : [104, 206, 204]; }, depois: vivas(5) },
    insetos: { p: () => null, depois(K) { espalha(K, nPor(K, 5, 14), 0.1, (x, y) => { K.carimbo('bicho', x, y); K.vivos.push([x, y]); }); espalha(K, nPor(K, 5, 14), 0.3, (x, y) => K.put(x, y, [60, 38, 22])); } },
    pixels: { p(d, nz, h, mat, i, j, K, gr, xx, yy) { const a = xx >> 1, b = yy >> 1, q = h2(a, b, K.sd); if (d + (h2(a >> 1, b >> 1, K.sd + 3) - 0.5) * 0.5 < 0.05 || q > 0.5) return null; return q < 0.12 ? [0, 232, 224] : q < 0.22 ? [255, 44, 156] : q < 0.28 ? [255, 255, 255] : [10, 10, 16]; }, depois: vivas(6) },
  };
  Object.assign(CARIMBO, Object.fromEntries(Object.entries({
    mola: [['.kk.kk.', 'klmklmk', 'kmkkmkk', '.k..k..'], { k: [44, 42, 50], l: [222, 226, 236], m: [148, 154, 170] }], parafuso: [['kkk', 'klk', 'kmk', '.k.', '.m.', '.k.'], { k: [60, 60, 70], l: [226, 230, 238], m: [160, 164, 178] }],
    letra0: [['.k.', 'k.k', 'kkk', 'k.k'], { k: [40, 32, 40] }], letra1: [['kk.', 'k..', 'kk.', 'k..'], { k: [40, 32, 40] }], letra2: [['kkk', '.k.', '.k.', '.k.'], { k: [40, 32, 40] }], bicho: [['k.k.', '.bbk', 'bbbk', '.k.k'], { k: [16, 10, 8], b: [92, 56, 30] }],
  }).filter(([k]) => !CARIMBO[k])));
  for (const [k, v] of Object.entries(F)) PINTA[k] = v;
  // quantas rodadas fica (0: fica até limpar)
  const DUR = { souro: 3, ecto: 3, fumaca: 3, insetos: 2, estrelas: 3, pixels: 3, vapor: 0 };
  for (const [k, n] of TC.ferimentos.LISTA) if (F[k] && !Marcas.TIPOS[k]) Marcas.TIPOS[k] = { n, dur: DUR[k] || 0 };
  // o que se mexe, e de que jeito
  const MEXE = { sazul: 'brilho', souro: 'sobe', sprata: 'brilho', snegro: 'fumo', sverde: 'bolha', sfogo: 'brasa', sgelo: 'brilho', faiscas: 'choque', vapor: 'vapor', vidro: 'brilho', cristais: 'brilho', folhas: 'voa', cogumelo: 'esporo', areia: 'brilho', estrelas: 'pisca', fumaca: 'rasteja', ecto: 'sobe', insetos: 'corre', pixels: 'falha' };
  const COR = { brilho: ['#ffffff', '#dff0ff'], sobe: { souro: ['#fffbe0', '#ffd45c'], ecto: ['#ffffff', '#a0f0e4'] }, fumo: ['#3a2c48', '#1a1222'], rasteja: ['#120c1c', '#3a2a54'] };
  // quase todos param sozinhos: o que esfria, seca ou acaba (o tempo conta desde o golpe)
  const PARA = { sfogo: 40000, faiscas: 12000, vapor: 15000, sverde: 25000, snegro: 25000, folhas: 9000, cogumelo: 30000 };
  for (const k in MEXE) VIDA[k] = PARA[k] || 1e9;
  kit.jeito = (s, V, t, now, f, sd, U, pt, c) => {
    const j = MEXE[s.m]; if (!j) return false; const n = Math.min(V.length, 16), pa = Math.max(1, Math.floor(V.length / 16)), fr = Math.floor(now / 90), cr = Array.isArray(COR[j]) ? COR[j] : COR[j] ? COR[j][s.m] : null;
    for (let q = 0; q < n; q++) {
      const v = V[q * pa], h = h2(q, 3, sd), b = (t * (0.22 + h * 0.25) + h * 11) % 1; if (h > f + 0.15) continue;
      if (j === 'brilho' || j === 'pisca') { if (b < 0.22) { pt(v[0], v[1], cr ? cr[0] : '#ffffff'); if (b > 0.06 && b < 0.16) for (const [i, k] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) pt(v[0] + i, v[1] + k, cr ? cr[1] : '#aab4ff'); } }
      else if (j === 'brasa') { if (Math.sin(t * (1.6 + h * 2.4) + h * 20) > 0) pt(v[0], v[1], f > 0.5 ? '#ffe28a' : '#ff8a34'); c.globalAlpha = 1 - b; pt(v[0] + Math.sin(b * 6 + h * 9) * 2, v[1] - b * U * 0.9, b < 0.4 ? '#ffd25a' : '#e0561e'); }
      else if (j === 'choque') { if (h2(q, fr, sd) < 0.12) { let [X, Y] = v; for (let k = 0; k < 7; k++) { X += (h2(k, fr + q, sd) - 0.5) * 3; Y += (h2(k, fr + q, sd + 1) - 0.5) * 3; pt(X, Y, k % 3 ? '#8fdcff' : '#ffffff'); } } }
      else if (j === 'bolha') { const r = b < 0.7 ? 1 + Math.floor(b * 3) : 0; if (r) { pt(v[0], v[1], '#b4f048', r); pt(v[0], v[1], '#f2ffc0'); } else { c.globalAlpha = (1 - b) * 2; pt(v[0], v[1] - (b - 0.7) * U * 2, '#d8f0b0', 2); } }
      else if (j === 'voa') { c.globalAlpha = Math.min(1, 2 - b * 2); pt(v[0] + Math.sin(b * 7 + h * 9) * U * 0.3 + b * U * 0.6, v[1] - Math.sin(b * 3.14) * U * 0.5, q % 2 ? '#f6aac8' : '#fcd6e4', 2); }
      else if (j === 'corre') { const a = h * 6.283 + Math.sin(t * 1.4 + h * 20) * 0.7, d = b * U * 1.5, X = v[0] + Math.cos(a) * d, Y = v[1] + Math.sin(a) * d; c.globalAlpha = 1 - b; pt(X, Y, '#140a06', 2); pt(X + (fr & 1 ? 2 : -1), Y - 1, '#5a3a20'); }
      else if (j === 'falha') { const g = Math.floor(t * 5); if (h2(q, g, sd) < 0.4) pt(v[0], v[1], ['#00e8e0', '#ff2c9c', '#ffffff', '#0a0a10'][(q + g) & 3], 2); }
      else if (j === 'rasteja') { c.globalAlpha = Math.sin(b * 3.14) * 0.75; pt(v[0] + Math.cos(h * 20) * b * U * 0.7, v[1] + Math.sin(h * 20) * b * U * 0.4 - b * 3, cr[q & 1], 2 + Math.floor(b * 3)); }
      else { c.globalAlpha = Math.sin(b * 3.14) * (j === 'sobe' || j === 'esporo' ? 1 : 0.65); pt(v[0] + Math.sin(b * 6 + h * 9) * U * 0.15, v[1] - b * U * (j === 'vapor' ? 1.5 : 0.9), cr ? cr[q & 1] : j === 'vapor' ? '#e8eef0' : '#d8e890', j === 'sobe' || j === 'esporo' ? 1 : 1 + Math.floor(b * 3)); }
      c.globalAlpha = 1;
    }
    return true;
  };
})();
