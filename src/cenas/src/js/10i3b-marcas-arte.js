/* ---------------------------------------------------------------
   10i3b. A ARTE DAS MARCAS (lote 434) — o que a magia deixa no chão, em pixel de verdade.
   Cada marca é pintada ponto a ponto, no mesmo tamanho de ponto do mapa, a partir da distância até a beirada da área (o
   círculo, o cone, a linha… e o rastro do tiro). O chão de baixo conta: na grama o fogo se espalha em línguas, na neve ele
   derrete, na água o gelo congela em volta, e a copa da árvore fica por cima (com geada, no gelo). A pintura mora num
   cache; as brasas, a fumaça, as faíscas e os brilhos vêm por cima, só enquanto a marca é nova (viva()).
   s (a marca) = { m, x, y, w, h, seed, g: a forma ({ k, r (em quadrados), dir, ang, w, rw, rh, fs, furo, dx, dy }), tr: [dx, dy]
   de onde veio o tiro, c: a cor da habilidade, nt: quando nasceu }. Tudo relativo ao centro (a marca anda com o mapa).
   --------------------------------------------------------------- */
const MarcasArte = (() => {
  const C = c => c.charCodeAt(0), GRAMA = new Set('g.jSFz'.split('').map(C)), AGUA = C('a'), NEVE = C('n'), GELO = C('I'), VAZIO = C('V'), LAVA = C('L'), LIQ = new Set([AGUA, LAVA, C('b'), C('y')]), CAVA = new Set(['cratera', 'raspao', 'fenda']);
  const PADRAO = { [AGUA]: [[30, 62, 104], [36, 74, 120], [44, 88, 138], [56, 104, 154], [84, 134, 180]], [LAVA]: [[120, 34, 18], [176, 52, 20], [220, 84, 24], [244, 128, 36], [255, 190, 80]], [C('b')]: [[44, 52, 34], [54, 64, 40], [66, 78, 48], [80, 92, 56], [104, 116, 72]], [C('y')]: [[110, 104, 30], [136, 128, 40], [160, 150, 50], [182, 172, 64], [208, 198, 92]] };
  const FOLGA = { gelo: 2.6, raio: 3.4, queimado: 1.5, cenario: 1, erguido: 2.2 };
  const h2 = (x, y, s) => { let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const sua = t => t * t * (3 - 2 * t);
  const ruido = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = sua(x - i), v = sua(y - j); return (h2(i, j, s) * (1 - u) + h2(i + 1, j, s) * u) * (1 - v) + (h2(i, j + 1, s) * (1 - u) + h2(i + 1, j + 1, s) * u) * v; };
  const fbm = (x, y, s) => ruido(x, y, s) * 0.6 + ruido(x * 2.1, y * 2.1, s + 7) * 0.28 + ruido(x * 4.3, y * 4.3, s + 13) * 0.12;
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], by = (x, y) => (BAY[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
  const esc = l => (k, d) => l[Math.max(0, Math.min(l.length - 1, Math.floor(k * l.length + (d || 0))))];
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mist = (a, b, k) => [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * k));

  // a distância até o outro lado da máscara (em pontos), em duas passadas
  function distancia(m, w, h, alvo) {
    const d = new Float32Array(w * h); for (let i = 0; i < d.length; i++) d[i] = m[i] === alvo ? 0 : 1e6;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; let v = d[i]; if (!v) continue; if (x) v = Math.min(v, d[i - 1] + 1); if (y) { v = Math.min(v, d[i - w] + 1); if (x) v = Math.min(v, d[i - w - 1] + 1.4); if (x < w - 1) v = Math.min(v, d[i - w + 1] + 1.4); } d[i] = v; }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; let v = d[i]; if (!v) continue; if (x < w - 1) v = Math.min(v, d[i + 1] + 1); if (y < h - 1) { v = Math.min(v, d[i + w] + 1); if (x < w - 1) v = Math.min(v, d[i + w + 1] + 1.4); if (x) v = Math.min(v, d[i + w - 1] + 1.4); } d[i] = v; }
    return d;
  }
  const maskCv = document.createElement('canvas');
  function mascara(w, h, fn) { if (maskCv.width < w) maskCv.width = w; if (maskCv.height < h) maskCv.height = h; const g = maskCv.getContext('2d', { willReadFrequently: true }); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.fillStyle = g.strokeStyle = '#000'; fn(g); const D = g.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h); for (let i = 0; i < m.length; i++) m[i] = D[i * 4 + 3] > 127 ? 1 : 0; return m; }

  /* ---------------- os carimbos (desenhos pequenos, ponto a ponto) ---------------- */
  const CARIMBO = {
    pedra: [['.kkk.', 'klmmk', 'kmmdk', 'kmddk', '.kkk.'], { k: [44, 38, 34], l: [176, 164, 148], m: [128, 118, 106], d: [90, 82, 74] }],
    pedrinha: [['.kk', 'klm', 'kmd'], { k: [48, 42, 36], l: [170, 158, 140], m: [128, 116, 102], d: [92, 82, 72] }],
    cristal: [['..k..', '.kwk.', '.kwk.', 'kwbdk', 'kwbdk', 'kbbdk', '.kkk.'], { k: [70, 122, 168], w: [250, 254, 255], b: [170, 218, 244], d: [112, 172, 214] }],
    cristalzinho: [['.k.', 'kwk', 'kbk', 'kdk'], { k: [84, 138, 182], w: [246, 252, 255], b: [176, 220, 244], d: [120, 178, 218] }],
    osso: [['ww....ww', 'wwwwwwww', '.ssssss.', 'ww....ww'], { w: [236, 228, 206], s: [178, 166, 142] }],
    ossoV: [['w.w', 'www', '.ws', '.ws', '.ws', 'www', 'w.w'], { w: [236, 228, 206], s: [178, 166, 142] }],
    cranio: [['.kkkkk.', 'kwwwwwk', 'kwkwkwk', 'kwwkwwk', '.kwwwk.', '.kwkwk.', '..kkk..'], { k: [58, 50, 44], w: [240, 232, 212] }],
    eng: [['..k.kk.k..', '.kkmmmmkk.', 'kmmllllmmk', '.mlmkkmlm.', 'kmlk..kldk', 'kmlk..kldk', '.mlmkkmdm.', 'kmmdlddmmk', '.kkmmmmkk.', '..k.kk.k..'], { k: [52, 42, 34], m: [150, 112, 62], l: [212, 170, 98], d: [112, 80, 44] }],
    engP: [['.k.k.', 'kmlmk', '.lkd.', 'kmdmk', '.k.k.'], { k: [52, 42, 34], m: [168, 132, 78], l: [218, 180, 110], d: [118, 88, 50] }],
    cogu: [['.rrr.', 'rwrrr', 'rrrwd', '.kpk.', '..p..'], { r: [196, 70, 74], w: [248, 236, 214], d: [146, 44, 58], k: [120, 100, 84], p: [232, 220, 196] }],
    coguV: [['.rrr.', 'rwrrd', '.kpk.', '..p..'], { r: [134, 176, 74], w: [234, 246, 190], d: [92, 130, 50], k: [104, 96, 74], p: [226, 218, 190] }],
    folha: [['.ab', 'abc', 'bc.'], { a: [150, 200, 90], b: [102, 158, 62], c: [66, 112, 46] }],
    folhaS: [['.ab', 'abc'], { a: [214, 164, 74], b: [178, 122, 48], c: [128, 82, 34] }],
    flor: [['.p.', 'pyp', '.p.'], { p: [244, 214, 232], y: [246, 206, 90] }],
    lasca: [['ab....', '.abb..', '...abb'], { a: [206, 170, 118], b: [138, 98, 58] }],
  };

  /* ---------------- a pintura ---------------- */
  function pintar(s, sc, nivel) {
    const cell = sc.cell, pc = sc.px ? (() => { try { return PixelMapa.canvasDe(sc); } catch (e) { return null; } })() : null, fx = pc && pc._fx, U = pc ? Math.max(4, Math.round(pc.width / sc.cols)) : 16, k = U / cell;
    const sd = (s.seed || 7) | 0, cx = s.x + s.w / 2, cy = s.y + s.h / 2, TZ = Array.isArray(s.tz) && s.tz.length ? s.tz : null, R = (TZ ? Math.max(4, ...TZ.map(z => z[0] / 2)) : Math.max(4, Math.min(s.w, s.h) / 2)) / cell, folga = FOLGA[s.m] || 0.9;
    // a caixa: a área, o rastro e a folga em volta
    let x0 = Math.min(s.x, cx), y0 = Math.min(s.y, cy), x1 = s.x + s.w, y1 = s.y + s.h;
    if (s.tr) { x0 = Math.min(x0, cx + s.tr[0]); x1 = Math.max(x1, cx + s.tr[0]); y0 = Math.min(y0, cy + s.tr[1]); y1 = Math.max(y1, cy + s.tr[1]); }
    for (const a of s.arv || []) { x0 = Math.min(x0, cx + a[0] - a[2]); x1 = Math.max(x1, cx + a[0] + a[2]); y0 = Math.min(y0, cy + a[1] - a[2]); y1 = Math.max(y1, cy + a[1] + a[2]); }
    for (const a of s.ent || []) { x0 = Math.min(x0, cx + a[0], cx + a[2]); x1 = Math.max(x1, cx + a[0], cx + a[2]); y0 = Math.min(y0, cy + a[1], cy + a[3]); y1 = Math.max(y1, cy + a[1], cy + a[3]); }
    const f = folga * cell, X0 = Math.floor((x0 - f) * k), Y0 = Math.floor((y0 - f) * k), W = Math.min(1600, Math.ceil((x1 + f) * k) - X0), H = Math.min(1600, Math.ceil((y1 + f) * k) - Y0);
    if (W < 1 || H < 1) return null;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), im = g.createImageData(W, H), D = im.data, vivos = [];
    const CX = cx * k - X0, CY = cy * k - Y0, lab = fx && fx.lab, PW = fx ? fx.PW || pc.width : 0, PH = pc ? pc.height : 0;
    const matEm = (i, j) => { if (!lab) return 0; const a = X0 + i, b = Y0 + j; return a < 0 || b < 0 || a >= PW || b >= PH ? VAZIO : lab[b * PW + a]; };
    const put = (i, j, c, sobre) => { i = Math.round(i); j = Math.round(j); if (i < 0 || j < 0 || i >= W || j >= H || !c) return; const o = (j * W + i) * 4; if (sobre && !D[o + 3]) return; if (matEm(i, j) === VAZIO) return; if (nivel < 1 && h2(i, j, sd + 77) > nivel) return; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 255; };
    const carimbo = (nome, i, j) => { const q = CARIMBO[nome]; if (!q) return; const [L, P] = q; i = Math.round(i - L[0].length / 2); j = Math.round(j - L.length / 2); L.forEach((ln, b) => { for (let a = 0; a < ln.length; a++) if (P[ln[a]]) put(i + a, j + b, P[ln[a]]); }); };
    const linha = (xa, ya, xb, yb, fn) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(xb - xa), Math.abs(yb - ya)))); for (let i = 0; i <= n; i++) fn(xa + (xb - xa) * i / n, ya + (yb - ya) * i / n, i / n); };
    let sr = sd * 7919 + 13; const rn = () => h2(sr++, 5, sd);

    // a árvore queimada (vista de cima) e o entulho do muro: não têm área
    if (s.m === 'cenario') {
      for (const [ax, ay, ar, quebrada] of s.arv || []) {
        if (PixelMapa.saiu(sc, 'T', (cx + ax) / cell, (cy + ay) / cell)) continue;      // (lote 441) queimada e depois arrancada
        const x = CX + ax * k, y = CY + ay * k, r = ar * k + 1.5;
        for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) { const d = Math.hypot(i + 0.5 - x, j + 0.5 - y); if (d > r) continue; const n = fbm(i / U * 2, j / U * 2, sd), v = d / r, hh = h2(i, j, sd + 2); if (GRAMA.has(matEm(i, j)) && hh < (v - 0.42) * 1.35) { put(i, j, hh < 0.12 ? [134, 112, 48] : n > 0.55 ? [92, 148, 66] : n > 0.42 ? [70, 118, 58] : [54, 92, 50]); continue; } put(i, j, d > r - 1.6 && h2(i, j, 3) < 0.35 ? [66, 54, 40] : n < 0.4 ? [40, 34, 30] : n < 0.6 ? [54, 46, 38] : [70, 60, 48]); }
        const ng = 7 + Math.floor(rn() * 3), gir = rn() * 6.28;
        for (let q = 0; q < ng; q++) {
          let a = gir + q / ng * 6.283, X = x, Y = y; const L = r * (0.8 + rn() * 0.28);
          for (let u = 0; u < L; u++) { a += (rn() - 0.5) * 0.22; X += Math.cos(a); Y += Math.sin(a); const g2 = u < L * 0.45; put(X, Y, [22, 18, 18]); if (g2) put(X + 1, Y, [36, 30, 28]); if (u < L * 0.3) put(X, Y + 1, [22, 18, 18]); if (u > L * 0.35 && rn() < 0.22) { let b = a + (rn() < 0.5 ? 0.8 : -0.8), P = X, Q = Y; for (let v = 0; v < L * 0.3; v++) { P += Math.cos(b); Q += Math.sin(b); put(P, Q, [28, 24, 22]); } } }
        }
        const t = Math.max(1.5, r * 0.2); for (let j = -t; j <= t; j++) for (let i = -t; i <= t; i++) if (Math.hypot(i, j) <= t) put(x + i, y + j, Math.hypot(i, j) > t - 1.2 ? [16, 13, 13] : quebrada ? [206, 170, 110] : [58, 48, 42]);
        if (quebrada) linha(x - r * 0.5, y - r * 0.7, x + r * 0.35, y + r * 0.6, (i, j) => { put(i, j, [214, 184, 128]); put(i + 1, j, [120, 88, 54]); });
        else for (let i = 0; i < 4; i++) vivos.push([x + (rn() - 0.5) * r * 1.4, y + (rn() - 0.5) * r * 1.4]);
      }
      for (const [ax, ay, bx, by2, esp] of s.ent || []) {
        const w = Math.max(3, esp * k / 2 + 2);
        linha(CX + ax * k, CY + ay * k, CX + bx * k, CY + by2 * k, (x, y) => { for (let j = -w; j <= w; j++) for (let i = -w; i <= w; i++) { const d = Math.hypot(i, j), a = Math.round(x + i), b = Math.round(y + j); if (d > w - h2(a, b, sd) * 2.5) continue; const n = h2(a >> 1, b >> 1, sd + 1); put(a, b, n < 0.35 ? [92, 80, 66] : n < 0.7 ? [112, 98, 80] : [76, 66, 56]); } });
        const L = Math.hypot(bx - ax, by2 - ay) * k; for (let i = 0; i < Math.max(4, L / 3); i++) { const u = rn(), v = (rn() - 0.5) * w * 2.8; carimbo(rn() < 0.45 ? 'pedra' : 'pedrinha', CX + (ax + (bx - ax) * u) * k + v, CY + (ay + (by2 - ay) * u) * k + (rn() - 0.5) * w * 2.2); }
      }
      g.putImageData(im, 0, 0); return { cv, X0, Y0, U, k, vivos };
    }

    // a máscara da área e a do rastro; D(i) > 0 dentro (em quadrados até a beirada), < 0 fora
    // (lote 531) tz: os traços do pincel [[largura, x, y, x, y…]] e bo: o que a borracha tirou, contados do canto da marca
    const G = s.g, risca = (c, l) => { c.lineCap = c.lineJoin = 'round'; for (const z of l) { c.lineWidth = Math.max(1, z[0] * k); c.beginPath(); c.moveTo((s.x + z[1]) * k - X0, (s.y + z[2]) * k - Y0); for (let i = 3; i < z.length; i += 2) c.lineTo((s.x + z[i]) * k - X0, (s.y + z[i + 1]) * k - Y0); if (z.length < 5) c.lineTo((s.x + z[1]) * k - X0 + 0.01, (s.y + z[2]) * k - Y0); c.stroke(); } };
    const mk = mascara(W, H, c => {
      if (TZ) risca(c, TZ); else
      if (G && G.k && G.k !== 'circ') { const a = { k: G.k, r: G.r, dir: G.dir || 0, ang: G.ang || 60, w: G.w || 1, rw: G.rw, rh: G.rh, fs: G.fs, furo: G.furo, x: cx + (G.dx || 0), y: cy + (G.dy || 0), token: null }; c.setTransform(k, 0, 0, k, -X0, -Y0); c.fill(FX.geom(a, sc).path); } else { c.beginPath(); c.arc(CX, CY, R * U, 0, 7); c.fill(); }
      if (s.bo) { c.globalCompositeOperation = 'destination-out'; risca(c, s.bo); c.globalCompositeOperation = 'source-over'; }
    });
    const dIn = distancia(mk, W, H, 0), dOut = distancia(mk, W, H, 1);
    let rIn = null; if (s.tr) { const mr = mascara(W, H, c => { c.lineCap = 'round'; c.lineWidth = U * 0.42; c.beginPath(); c.moveTo(CX + s.tr[0] * k, CY + s.tr[1] * k); c.lineTo(CX, CY); c.stroke(); }); rIn = distancia(mr, W, H, 0); }
    let fundo = 0.2, area = 0; for (let i = 0; i < dIn.length; i++) if (mk[i]) { area++; if (dIn[i] / U > fundo) fundo = dIn[i] / U; } area /= U * U;
    // as copas das árvores do mapa: a marca passa por baixo delas (o gelo põe geada em cima)
    const copa = new Uint8Array(W * H), pl = sc.px ? PixelMapa.planoVivo(sc) : null, q0 = cell;
    if (pl) for (const o of pl.o) if (o[0] === 'T') { const x = o[1] * U - X0, y = o[2] * U - Y0, r = (o[3] || 0.9) * U + 1; if (x < -r || y < -r || x > W + r || y > H + r) continue; if (queimada(sc, o[1] * q0, o[2] * q0)) continue; for (let j = Math.max(0, Math.floor(y - r)); j < Math.min(H, y + r); j++) for (let i = Math.max(0, Math.floor(x - r)); i < Math.min(W, x + r); i++) { const d = Math.hypot(i + 0.5 - x, j + 0.5 - y); if (d < r) copa[j * W + i] = 1 + Math.max(0, Math.min(8, Math.round(4 - ((i - x) + (j - y)) / r * 4))); } }
    const F = s.m === 'erguido' ? ERGUIDO[s.e] || ERGUIDO.pedra : PINTA[s.m] || PINTA.sangue, ctx2 = { U, W, H, CX, CY, R, fundo, sd, s, traco: !!TZ, area, forma: !!TZ || !!(G && G.k && G.k !== 'circ'), dist: (i, j) => { i |= 0; j |= 0; const n = j * W + i; return i < 0 || j < 0 || i >= W || j >= H ? -99 : mk[n] ? dIn[n] / U : -dOut[n] / U; }, put, carimbo, linha, rn, matEm, cor: /^#[0-9a-f]{6}$/i.test(s.c || '') ? hex(s.c) : [150, 120, 230], vivos, nivel, tem: (i, j) => { i |= 0; j |= 0; return i >= 0 && j >= 0 && i < W && j < H && !!mk[j * W + i]; }, copa: (i, j) => { i |= 0; j |= 0; return i >= 0 && j >= 0 && i < W && j < H && copa[j * W + i]; }, livre: (i, j) => { i |= 0; j |= 0; const m = matEm(i, j); return i >= 0 && j >= 0 && i < W && j < H && !copa[j * W + i] && m !== AGUA && m !== VAZIO && m !== LAVA; } };
    const cava = CAVA.has(s.m) ? new Uint8Array(W * H) : null;      // (lote 459) o que ficou mais fundo que a borda: por aqui a água e a lava entram
    if (F.antes) F.antes(ctx2);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const n = j * W + i, xx = X0 + i, yy = Y0 + j;
      let d = mk[n] ? dIn[n] / U : -dOut[n] / U;
      const rastro = rIn && rIn[n] > 0 && !mk[n];
      if (rastro) { const L = Math.hypot(s.tr[0], s.tr[1]) * k || 1, u = Math.min(1, Math.hypot(i - CX, j - CY) / L), v = rIn[n] / U + (fbm(xx / U * 2.6, yy / U * 2.6, sd + 60) - 0.5 - u * 0.2) * 0.95 - 0.1; if (v > d) d = v; }
      if (d < -folga) continue; const nz = fbm(xx / U * 1.7, yy / U * 1.7, sd);
      const mat = matEm(i, j); if (cava && mat !== VAZIO && d + (nz - 0.5) * (s.m === 'cratera' ? 0.4 : 0.3) >= (s.m === 'cratera' ? 0.2 : 0.12)) cava[n] = copa[n] ? 2 : 1;
      if (mat === VAZIO || (mat === LAVA && s.m !== 'gelo')) continue;
      if (copa[n]) { if (F.copa) { const c = F.copa(d, copa[n] - 1, h2(xx, yy, sd + 5), nz); if (c) put(i, j, c); } continue; }
      if (mat === AGUA && !F.agua) continue;
      const c = F.p(d, nz, h2(xx, yy, sd + 3), mat, i, j, ctx2, GRAMA.has(mat) || !lab, xx, yy); if (c) put(i, j, c);
    }
    if (F.depois) F.depois(ctx2);
    g.putImageData(im, 0, 0);
    if (s.bo) {      // o que caiu fora da área (os respingos, as pedrinhas) a borracha também tira
      g.globalCompositeOperation = 'destination-out'; g.strokeStyle = '#000'; risca(g, s.bo); g.globalCompositeOperation = 'source-over'; const A2 = g.getImageData(0, 0, W, H).data, vv = vivos.filter(v => A2[(Math.round(v[1]) * W + Math.round(v[0])) * 4 + 3] > 0); vivos.length = 0; vivos.push(...vv); if (cava) for (let i = 0; i < cava.length; i++) if (!A2[i * 4 + 3]) cava[i] = 0;
    }
    return { cv, X0, Y0, U, k, vivos, cava };
  }
  function queimada(sc, x, y) { for (const s of sc.shapes) if (s.m === 'cenario' && s.arv) { const cx = s.x + s.w / 2, cy = s.y + s.h / 2; for (const a of s.arv) if (Math.abs(cx + a[0] - x) < 2 && Math.abs(cy + a[1] - y) < 2) return true; } return false; }

  // a rachadura que se abre em galhos, do meio para fora
  function galhos(K, n, L, fn) {
    if (K.forma) { n = Math.min(20, n * 2); L = K.U * 1.3; }      // (lote 435) no cone, na linha…: as rachaduras nascem espalhadas pela área
    for (let q = 0; q < n; q++) { let a = q / n * 6.283 + K.rn() * 0.8, x = K.CX, y = K.CY; if (K.forma) for (let v = 0; v < 60; v++) { const X = K.rn() * K.W, Y = K.rn() * K.H; if (K.tem(X, Y)) { x = X; y = Y; break; } } const l = L * (0.65 + K.rn() * 0.45);
      const anda = (x, y, a, l, nivel) => { for (let u = 0; u < l; u++) { if (K.rn() < 0.22) a += (K.rn() - 0.5) * 1.5; x += Math.cos(a); y += Math.sin(a); if (K.livre(x, y)) fn(x, y, u / l, nivel); if (nivel < 2 && u > l * 0.2 && K.rn() < 0.05) anda(x, y, a + (K.rn() < 0.5 ? 0.9 : -0.9), l * (0.25 + K.rn() * 0.3), nivel + 1); } };
      anda(x, y, a, l, 0); }
  }
  // espalha n carimbos dentro da área
  const espalha = (K, n, fora, fn) => { let feitos = 0; if (K.traco) { for (let v = 0; v < n * 40 && feitos < n; v++) { const x = K.rn() * K.W, y = K.rn() * K.H; if (!K.livre(x, y) || (fora ? K.dist(x, y) < -Math.min(0.45, fora) : !K.tem(x, y))) continue; fn(x, y); feitos++; } return;}  for (let v = 0; v < n * 8 && feitos < n; v++) { const x = K.CX + (K.rn() * 2 - 1) * K.R * K.U * (1 + fora), y = K.CY + (K.rn() * 2 - 1) * K.R * K.U * (1 + fora); if (!K.livre(x, y) || (!fora && !K.tem(x, y)) || (fora && Math.hypot(x - K.CX, y - K.CY) > K.R * K.U * (1 + fora))) continue; fn(x, y); feitos++; } };
  // (lote 435) os carimbos perto da beirada (d entre a e b, em quadrados), para as áreas que não são círculo
  const naBeira = (K, porQ, a, b, fn, max) => { let peri = 0; for (let j = 0; j < K.H; j += 2) for (let i = 0; i < K.W; i += 2) if (Math.abs(K.dist(i, j)) < 1.2 / K.U) peri++; const n = Math.min(max || 70, Math.round(porQ * peri / K.U)); let f = 0; for (let v = 0; v < n * 60 && f < n; v++) { const x = K.rn() * K.W, y = K.rn() * K.H, d = K.dist(x, y); if (d < a || d > b || !K.livre(x, y)) continue; fn(x, y); f++; } };
  // a rachadura que foge da beirada para fora
  const fogem = (K, porQ, L) => naBeira(K, porQ, -0.12, 0.05, (x, y) => { let a = Math.atan2(K.dist(x, y - 3) - K.dist(x, y + 3), K.dist(x - 3, y) - K.dist(x + 3, y)) + (K.rn() - 0.5) * 0.9; const l = L * K.U * (0.55 + K.rn() * 0.8); for (let u = 0; u < l; u++) { if (K.rn() < 0.25) a += (K.rn() - 0.5) * 1.3; x += Math.cos(a); y += Math.sin(a); if (!K.livre(x, y)) continue; K.put(x, y, [28, 21, 18]); if (u < l * 0.5) K.put(x + 1, y, [44, 33, 27]); if (K.rn() < 0.3) K.put(x - 1, y - 1, [158, 126, 86]); } }, 44);
  const nPor = (K, porQ, max) => K.traco ? Math.max(1, Math.min((max || 60) * 5, Math.round(porQ * K.area * 0.95))) : Math.max(1, Math.min(max || 60, Math.round(porQ * Math.max(0.6, K.R * K.R * 3))));

  const mancha = (cores, brilho, amp) => ({ p(d, nz, h, mat, i, j, K) { const e = d + (nz - 0.55) * (amp || 0.9); if (e < 0) return e > -0.35 && h < 0.03 ? cores[1] : null; if (e < 0.07) return cores[0]; const b = ruido(i / K.U * 3 + 9, j / K.U * 3, K.sd + 31); return b > 0.74 && e > 0.16 ? brilho : b < 0.32 ? cores[2] : cores[1]; },
    depois(K) { if (K.traco) { naBeira(K, 0.8, -0.5, -0.12, (x, y) => { const t = 0.6 + K.rn() * 1.3; for (let b = -t; b <= t; b++) for (let c = -t; c <= t; c++) if (Math.hypot(b, c) <= t) K.put(x + b, y + c, cores[1]); }, 60); return; } for (let v = 0; v < nPor(K, 5, 24); v++) { const a = K.rn() * 6.283, l = K.R * K.U * (0.8 + K.rn() * 0.9), t = 0.6 + K.rn() * 1.4, x = K.CX + Math.cos(a) * l, y = K.CY + Math.sin(a) * l; if (!K.livre(x, y)) continue; for (let b = -t; b <= t; b++) for (let c = -t; c <= t; c++) if (Math.hypot(b, c) <= t) K.put(x + b, y + c, cores[1]); K.put(x + Math.cos(a) * (t + 1), y + Math.sin(a) * (t + 1), cores[1]); } } });

  // (lote 435) o chão quebrado por quem saiu dele: o rasgo no meio, as placas levantadas em volta, as rachaduras e o entulho
  function placas(K, d, nz, h, mat, grama, xx, yy, amp) {
    const dur = 'krRGKEpPcEm'.includes(String.fromCharCode(mat || 32)), P = mat === NEVE ? [[236, 242, 248], [204, 216, 228], [160, 176, 194], [84, 92, 108]] : dur ? [[168, 162, 154], [132, 126, 120], [100, 95, 92], [48, 45, 46]] : mat === C('A') ? [[238, 214, 160], [212, 184, 126], [178, 148, 98], [96, 74, 50]] : [[176, 140, 96], [140, 106, 72], [106, 78, 54], [46, 34, 27]], e = d + (nz - 0.5) * 0.3;
    if (e > 0) { if (e < 0.1) return [24, 18, 16]; return nz > 0.6 ? P[2] : h < 0.12 ? P[1] : nz > 0.44 ? mist(P[2], P[3], 0.5) : P[3]; }
    const lim = (0.85 + (nz - 0.45) * 0.9) * amp, x = -e; if (x > lim) return x < lim + 0.35 && h < 0.07 ? P[1] : null;
    const qx = xx / K.U * 1.7, qy = yy / K.U * 1.7, a = Math.floor(qx), b = Math.floor(qy); let m1 = 9, m2 = 9, id = 0, vx = 0, vy = 0;
    for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const px = a + u + 0.1 + h2(a + u, b + v, K.sd) * 0.8, py = b + v + 0.1 + h2(a + u, b + v, K.sd + 9) * 0.8, z = Math.hypot(qx - px, qy - py); if (z < m1) { m2 = m1; m1 = z; id = h2(a + u, b + v, K.sd + 17); vx = qx - px; vy = qy - py; } else if (z < m2) m2 = z; }
    if (id * 0.75 < (x / lim - 0.45)) return null;                                              // longe, faltam placas: o chão de antes aparece
    if (m2 - m1 < 0.12) return P[3]; const luz = -(vx + vy); if (m2 - m1 < 0.24) return luz > 0.1 ? P[0] : luz < -0.25 ? mist(P[2], P[3], 0.4) : P[1];      // a quina levantada
    if (grama && !dur && mat !== NEVE && mat !== C('A') && x > lim * 0.3 && id > 0.35) return h < 0.18 ? [128, 176, 84] : id > 0.7 ? [92, 140, 66] : [72, 114, 56];      // a placa ainda com a grama em cima
    return id > 0.68 ? P[0] : id > 0.34 ? P[1] : P[2];
  }
  const ERGUIDO = {
    pedra: { p: (d, nz, h, mat, i, j, K, grama, xx, yy) => placas(K, d, nz, h, mat, grama, xx, yy, K.s.bur ? 0.75 : 1), depois(K) { fogem(K, K.s.bur ? 2.6 : 1.5, K.s.bur ? 1.25 : 1); naBeira(K, 2.6, -0.9, -0.1, (x, y) => K.carimbo(K.rn() < 0.3 ? 'pedra' : 'pedrinha', x, y)); if (K.s.ruiu) naBeira(K, 5.5, -0.35, 9, (x, y) => K.carimbo(K.rn() < 0.62 ? 'pedra' : 'pedrinha', x, y), 110); } },
    terra: { p: (d, nz, h, mat, i, j, K, grama, xx, yy) => placas(K, d, nz, h, mat, grama, xx, yy, 0.45), depois(K) { naBeira(K, 1.4, -0.5, 0, (x, y) => K.carimbo('pedrinha', x, y)); if (K.s.ruiu) naBeira(K, 3, -0.3, 9, (x, y) => K.carimbo('lasca', x, y)); } },
    ossos: { p: (d, nz, h, mat, i, j, K, grama, xx, yy) => placas(K, d, nz, h, mat, grama, xx, yy, 0.8), depois(K) { fogem(K, 1.1, 0.8); naBeira(K, K.s.ruiu ? 5 : 2, -0.8, K.s.ruiu ? 9 : -0.1, (x, y) => K.carimbo(K.rn() < 0.12 ? 'cranio' : K.rn() < 0.5 ? 'osso' : 'ossoV', x, y)); } },
    gelo: { agua: true, copa: (d, l, h, nz) => PINTA.gelo.copa(d + 0.3, l, h, nz), p: (d, nz, h, mat, i, j, K, grama, xx, yy) => PINTA.gelo.p(d + 0.65, nz, h, mat, i, j, K, grama, xx, yy), depois(K) { naBeira(K, 2.4, -0.75, -0.25, (x, y) => K.carimbo(K.rn() < 0.55 ? 'cristal' : 'cristalzinho', x, y)); if (K.s.ruiu) naBeira(K, 4, -0.3, 9, (x, y) => K.carimbo(K.rn() < 0.4 ? 'cristal' : 'cristalzinho', x, y)); naBeira(K, 1, -0.5, 0.4, (x, y) => K.vivos.push([x, y])); } },
    sombra: { agua: true, p: (d, nz, h, mat, i, j, K, grama, xx, yy) => { const e = d + 0.45 + (fbm(xx / K.U * 2.4, yy / K.U * 2.4, K.sd + 4) - 0.5) * 1.5; return e < 0 ? null : e < 0.07 ? [66, 38, 96] : e < 0.2 ? (by(xx, yy) < 0.5 ? [44, 24, 68] : [28, 16, 44]) : nz > 0.55 ? [12, 8, 20] : [20, 12, 32]; }, depois(K) { naBeira(K, 0.8, -0.3, 0.3, (x, y) => K.vivos.push([x, y])); } },
    domo: { p: (d, nz, h, mat, i, j, K, grama, xx, yy) => { const e = d + (nz - 0.5) * 0.25; if (e < -0.2) return null; if (e < 0) return h < 0.4 ? (grama ? [150, 178, 96] : [186, 176, 152]) : null; return h < 0.16 ? [190, 224, 255] : nz > 0.5 ? [64, 84, 116] : [48, 62, 90]; }, depois(K) { naBeira(K, 0.9, -0.1, 0.1, (x, y) => K.vivos.push([x, y])); } },
  };
  const PINTA = {
    queimado: { p(d, nz, h, mat, i, j, K, grama, xx, yy) {
      const gelada = mat === NEVE || mat === GELO, lingua = grama ? Math.max(0, fbm(xx / K.U * 0.9 + 40, yy / K.U * 0.9, K.sd + 21) - 0.42) * 2.4 : 0, e = d + (nz - 0.52) * (grama ? 0.95 : 0.55) + lingua * Math.min(1, 0.45 + K.fundo * 0.5);
      if (gelada) { if (e < -0.55) return null; if (e < -0.35) return h < 0.4 ? [214, 226, 236] : null; if (e < 0.05) return h < 0.25 ? [150, 160, 170] : [92, 78, 62]; }      // a neve derreteu: a terra molhada em volta
      if (e < -0.42) return null;
      if (e < -0.16) return grama ? (h < 0.3 ? [134, 112, 48] : h < 0.42 ? [98, 78, 38] : null) : h < 0.1 ? [58, 48, 40] : null;
      if (e < 0.02) return h < 0.62 ? (h < 0.24 ? [86, 60, 32] : [64, 44, 28]) : grama ? [104, 86, 42] : null;
      if (e < 0.22) return h < 0.3 ? [62, 44, 32] : [46, 34, 26];
      const v = Math.abs(ruido(xx / K.U * 2.6, yy / K.U * 2.6, K.sd + 50) - 0.5);
      if (v < 0.035 && e > 0.3) { if (h < 0.5) K.vivos.push([i, j]); return h < 0.45 ? [150, 52, 24] : [92, 34, 22]; }
      if (h < 0.02) return [150, 142, 136]; if (h < 0.07) return [98, 90, 86];
      return nz > 0.6 ? [20, 17, 18] : nz > 0.42 ? [29, 25, 25] : [39, 33, 31];
    }, depois(K) { espalha(K, nPor(K, 1.6, 26), 0, (x, y) => { K.vivos.push([x, y]); K.put(x, y, [120, 40, 22]); }); } },
    raio: { agua: false, p(d, nz, h, mat, i, j, K, grama) { const r = Math.hypot(i - K.CX, j - K.CY) / K.U, e = Math.min(0.55, K.R * 0.45) - r + (nz - 0.5) * 0.5; if (e < -0.1) return null; if (e < 0.06) return h < 0.5 ? [70, 58, 50] : null; return nz > 0.55 ? [24, 20, 28] : [40, 34, 42]; },
      depois(K) { galhos(K, 6 + Math.round(Math.min(6, K.R * 2)), K.R * K.U * 1.25, (x, y, u, n) => { K.put(x, y, n ? [48, 40, 52] : [18, 14, 24]); if (!n && u < 0.6) { K.put(x + 1, y, [34, 28, 40]); if (u < 0.3) K.put(x, y + 1, [18, 14, 24]); } if (K.rn() < 0.16) K.put(x - 1, y - 1, [128, 116, 108]); if (K.rn() < 0.1) K.vivos.push([x, y]); }); } },
    cratera: { p(d, nz, h, mat, i, j, K, grama, xx, yy) {
      const pedra = mat === C('k') || mat === C('r') || mat === C('R') || mat === C('G') || mat === C('K') || mat === C('E') || mat === C('p') || mat === C('P'), P = pedra ? [[150, 144, 136], [116, 110, 104], [84, 80, 78], [56, 53, 53], [38, 36, 38]] : [[176, 142, 100], [136, 104, 70], [96, 72, 50], [62, 46, 34], [40, 30, 25]];
      const e = d + (nz - 0.5) * 0.4, luz = -((i - K.CX) + (j - K.CY)) / (Math.max(1, K.R) * K.U);
      if (e < -0.5) return null; if (e < 0) return h < 0.5 + e ? P[h < 0.15 ? 0 : 1] : null;
      if (e < 0.13) return luz > 0.15 ? P[0] : luz < -0.5 ? P[2] : P[1];                             // a borda levantada
      const t = Math.min(1, (e - 0.13) / Math.max(0.25, K.fundo * 0.6)), k = t + luz * 0.42 * (1 - t) + (by(xx, yy) - 0.5) * 0.16 + (nz - 0.5) * 0.2;      // a parede: sombra em cima, luz embaixo
      return k < 0.02 ? P[1] : k < 0.3 ? P[2] : k < 0.66 ? P[3] : P[4];
    }, depois(K) { espalha(K, nPor(K, 1.5, 22), 0.45, (x, y) => K.carimbo(K.rn() < 0.4 ? 'pedra' : 'pedrinha', x, y)); if (K.R > 1.2) galhos(K, 5, K.R * K.U * 1.5, (x, y, u) => { if (u > 0.66) K.put(x, y, [40, 32, 28]); }); } },
    // (lote 460) a fenda (o corte que divide a cena), as veias acesas e as pétalas caídas
    fenda: { p(d, nz, h, mat, i, j, K, grama, xx, yy) { const e = d + (nz - 0.5) * 0.42, m = Math.max(0.12, K.fundo); if (e < -0.4) return null; if (e < 0) return h < 0.4 + e ? (h < 0.14 ? [184, 152, 108] : [112, 86, 60]) : null; if (e < 0.07) return h < 0.6 ? [196, 164, 118] : [146, 114, 78]; const t = Math.min(1, e / m) + (by(xx, yy) - 0.5) * 0.3; return t < 0.35 ? [74, 54, 40] : t < 0.62 ? [42, 30, 26] : [14, 10, 14]; }, depois(K) { espalha(K, nPor(K, 1.2, 60), 0.4, (x, y) => K.carimbo(K.rn() < 0.4 ? 'pedra' : 'pedrinha', x, y)); if (K.R > 1) galhos(K, 8, K.U * 1.6, (x, y) => K.put(x, y, [34, 25, 24])); } },
    veias: { p: () => null, depois(K) { galhos(K, 7 + Math.round(Math.min(5, K.R)), K.R * K.U, (x, y, u, n) => { const c = mist(K.cor, [255, 220, 190], n ? 0 : 0.35 * (1 - u)); K.put(x, y + 1, [30, 8, 12]); K.put(x + 1, y, mist(K.cor, [20, 4, 8], 0.45)); K.put(x, y, c); if (!n && u < 0.55) { K.put(x + 1, y + 1, [30, 8, 12]); K.put(x - 1, y, mist(K.cor, [20, 4, 8], 0.45)); } if (K.rn() < 0.12) K.vivos.push([x, y]); }); } },
    // (lote 462) a consciência: o chão perde a cor, em anéis, com a luz de um lado e a sombra do outro
    consciencia: { agua: true, p(d, nz, h, mat, i, j, K, grama, xx, yy) { const e = d + (nz - 0.5) * 0.7; if (e < 0 || Math.min(1, e * 2.2 + 0.2) < by(xx, yy)) return null; const r = Math.hypot(i - K.CX, j - K.CY) / K.U, a = Math.atan2(j - K.CY, i - K.CX) + r * 0.9, an = Math.abs((r * 1.6) % 1 - 0.5) < 0.09, v = Math.round((an ? 205 : 118 + (nz - 0.5) * 70 + (h - 0.5) * 22) + Math.sin(a) * 34 * Math.max(0, 1 - r / Math.max(1, K.R))); return [v, v, Math.min(255, v + 4)]; }, depois(K) { espalha(K, nPor(K, 1.6, 26), 0, (x, y) => K.vivos.push([x, y])); } },
    petalas: { p: () => null, depois(K) { espalha(K, nPor(K, 9, 160), 0, (x, y) => { const c = mist(K.cor, [255, 255, 255], K.rn() * 0.6), e = mist(K.cor, [60, 20, 40], 0.3); K.put(x, y, c); K.put(x + 1, y, c); if (K.rn() < 0.6) { K.put(x, y + 1, e); K.put(x + 1, y + 1, c); } }); } },
    // (lote 441) o chão raspado: o sulco no sentido do arrasto (terra revirada, ou a laje riscada e quebrada)
    raspao: { p(d, nz, h, mat, i, j, K, grama, xx, yy) {
      const G = K.s.g || {}, a = (G.dir || 0) * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a), n = xx * uy - yy * ux, t = xx * ux + yy * uy;
      const pedra = 'krRGKEpPcXHD'.split('').some(l => mat === C(l)), P = pedra ? [[196, 190, 182], [138, 132, 126], [92, 88, 86], [58, 55, 55]] : [[170, 134, 92], [128, 96, 64], [88, 65, 44], [56, 41, 30]];
      const f = h2(Math.round(n), Math.floor(t / (K.U * (0.8 + h2(Math.round(n), 1, K.sd)))), K.sd + 4), e = d + (nz - 0.5) * 0.3;
      if (e < -0.35) return null; if (e < 0) return h < 0.3 + e ? P[h < 0.12 ? 0 : 1] : null;
      if (pedra) return f < 0.2 ? P[3] : f < 0.36 ? P[0] : f < 0.5 ? P[2] : h < 0.07 ? P[1] : null;
      if (e < 0.1) return f < 0.5 ? P[0] : P[1];
      return f < 0.22 ? P[3] : f < 0.55 ? P[2] : f < 0.82 ? P[1] : h < 0.35 ? null : P[1];
    }, depois(K) { espalha(K, nPor(K, 1.1, 26), 0.35, (x, y) => K.carimbo(K.rn() < 0.25 ? 'pedra' : 'pedrinha', x, y)); } },
    gelo: { agua: true, copa: (d, l, h, nz) => (d + (nz - 0.5) * 0.6 > -0.5 && h < 0.22 + l * 0.085 ? (h < 0.1 + l * 0.05 ? [246, 251, 255] : [204, 224, 238]) : null),
      p(d, nz, h, mat, i, j, K, grama, xx, yy) {
        const naAgua = mat === AGUA, e = d + (nz - 0.5) * 0.7 + (naAgua ? 1.9 + (nz - 0.5) * 1.2 : 0);
        if (e < -0.6) return null; if (e < 0) return h < 0.42 + e * 0.7 ? (h < 0.2 ? [244, 250, 255] : [198, 222, 234]) : null;
        if (e < 0.07) return [238, 249, 255];
        // as placas: a célula mais perto e a segunda (a rachadura fica entre as duas)
        const qx = xx / K.U * 1.15, qy = yy / K.U * 1.15, a = Math.floor(qx), b = Math.floor(qy); let m1 = 9, m2 = 9, id = 0;
        for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const px = a + u + h2(a + u, b + v, K.sd), py = b + v + h2(a + u, b + v, K.sd + 9), z = Math.hypot(qx - px, qy - py); if (z < m1) { m2 = m1; m1 = z; id = h2(a + u, b + v, K.sd + 17); } else if (z < m2) m2 = z; }
        if (m2 - m1 < 0.055) return [236, 248, 255]; if (m2 - m1 < 0.11) return naAgua ? [86, 146, 194] : [126, 178, 214];
        const l = naAgua ? [[104, 164, 208], [124, 184, 222], [146, 202, 234]] : [[158, 204, 230], [176, 217, 238], [198, 230, 246]], r = ((xx + yy * 2) % 23) / 23;
        if (r < 0.06 && id > 0.45) return [232, 246, 254];      // o reflexo em risco
        return l[Math.min(2, Math.floor(id * 3))];
      }, depois(K) { if (K.forma) { naBeira(K, 1.8, -0.15, 0.15, (x, y) => K.carimbo(K.rn() < 0.5 ? 'cristal' : 'cristalzinho', x, y)); naBeira(K, 1, 0.1, 9, (x, y) => K.vivos.push([x, y])); return; } const n = Math.round(5 + K.R * 5); for (let v = 0; v < n; v++) { const a = v / n * 6.283 + K.rn() * 0.5, r = K.R * K.U * (0.82 + K.rn() * 0.3); if (K.livre(K.CX + Math.cos(a) * r, K.CY + Math.sin(a) * r)) K.carimbo(K.rn() < 0.5 ? 'cristal' : 'cristalzinho', K.CX + Math.cos(a) * r, K.CY + Math.sin(a) * r); } espalha(K, nPor(K, 1, 14), 0, (x, y) => K.vivos.push([x, y])); } },
    poca: { p(d, nz, h, mat, i, j, K, grama, xx, yy) {
      const e = d + (nz - 0.5) * 0.8 - (1 - K.nivel) * K.fundo * 0.6; if (e < -0.16) return null; if (e < 0) return h < 0.75 ? (grama ? [54, 72, 42] : [74, 62, 48]) : null;      // a terra molhada
      if (e < 0.06) return [150, 196, 220]; if (e < 0.14) return [64, 112, 156];
      const on = Math.sin(yy / K.U * 9 + ruido(xx / K.U * 1.5, yy / K.U * 3, K.sd) * 7);
      if (on > 0.93 && nz > 0.46) return [196, 226, 240]; if (on > 0.8 && nz > 0.4) return [112, 164, 202];
      return e > 0.55 ? [40, 82, 128] : [52, 98, 146];
    }, depois(K) { espalha(K, nPor(K, 0.9, 12), 0, (x, y) => K.vivos.push([x, y])); espalha(K, nPor(K, 2, 18), 0.4, (x, y) => { if (!K.tem(x, y)) { K.put(x, y, [78, 130, 174]); K.put(x + 1, y, [150, 196, 220]); } }); } },
    raizes: { p(d, nz, h, mat, i, j, K) { const e = d + (nz - 0.5) * 0.9; if (e < -0.05) return null; if (h < 0.34 + e * 0.35) return h < 0.1 ? [118, 164, 70] : h < 0.24 ? [62, 104, 44] : [46, 82, 38]; return e > 0.12 && h < 0.8 ? [70, 58, 38] : null; },
      depois(K) { galhos(K, 6 + Math.round(Math.min(5, K.R * 1.5)), K.R * K.U * 1.2, (x, y, u, n) => { const g = n ? 0 : u < 0.55 ? 2 : 1; for (let b = 0; b <= g; b++) for (let c = 0; c <= g; c++) K.put(x + b, y + c, b + c === 0 ? [156, 116, 70] : b + c >= g + 1 ? [62, 42, 26] : [108, 76, 44]); K.put(x + g, y + g + 1, [34, 26, 18]); });
        espalha(K, nPor(K, 4, 60), 0.1, (x, y) => K.carimbo(K.rn() < 0.86 ? 'folha' : 'flor', x, y)); } },
    vento: { p(d, nz, h, mat, i, j, K, grama) { if (d + (nz - 0.5) * 0.7 < 0) return null; const dx = (i - K.CX) / K.U, dy = (j - K.CY) / K.U, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), f = Math.sin(a * 3 + r * 5.2 - nz * 2), v = Math.sin((a + r * 0.9) * 15);      // o capim deitado em redemoinho
      if (f > 0.35 && v > 0.1) return grama ? (v > 0.75 ? [170, 196, 108] : [116, 150, 70]) : [198, 186, 152]; if (f < -0.55 && v < -0.45 && grama) return [48, 76, 38]; return null; },
      depois(K) { espalha(K, nPor(K, 3, 30), 0.35, (x, y) => K.carimbo(K.rn() < 0.6 ? 'folha' : 'folhaS', x, y)); } },
    luz: { p(d, nz, h, mat, i, j, K, grama, xx, yy) { if (d < 0) return null; const r = Math.hypot(i - K.CX, j - K.CY) / K.U, t = Math.min(1, d / Math.max(0.35, K.fundo)), a = Math.atan2(j - K.CY, i - K.CX), raio = Math.abs(Math.sin(a * 4 + K.sd)) < 0.1 + 0.05 / Math.max(0.2, r);
      if (d < 0.09) return h < 0.85 ? [255, 236, 160] : null; if (raio && t > 0.12) return [255, 246, 206]; if (t * 0.75 > by(xx, yy)) return t > 0.7 ? [255, 250, 222] : [250, 222, 130]; return null; },
      depois(K) { espalha(K, nPor(K, 3, 26), 0, (x, y) => K.vivos.push([x, y])); } },
    sombra: { agua: true, p(d, nz, h, mat, i, j, K, grama, xx, yy) { const a = Math.atan2(j - K.CY, i - K.CX), tent = Math.pow(Math.abs(Math.sin(a * 3.5 + nz * 3 + K.sd)), 5) * 0.75, e = d - 0.18 + tent + (nz - 0.5) * 0.5; if (e < 0) return null; if (e < 0.06) return [66, 38, 96]; if (e < 0.18) return by(xx, yy) < 0.5 ? [44, 24, 68] : [28, 16, 44]; const v = Math.abs(ruido(xx / K.U * 2, yy / K.U * 2, K.sd + 8) - 0.5); return v < 0.03 ? [98, 58, 140] : nz > 0.55 ? [12, 8, 20] : [20, 12, 32]; },
      depois(K) { espalha(K, nPor(K, 0.7, 9), 0, (x, y) => K.vivos.push([x, y])); } },
    psi: { agua: true, p(d, nz, h, mat, i, j, K, grama, xx, yy) { if (d < 0) return null; const r = Math.hypot(i - K.CX, j - K.CY) / K.U, a = Math.atan2(j - K.CY, i - K.CX), o = r * 1.9 + a / 6.283 + (nz - 0.5) * 0.8, f = o - Math.floor(o); if (f < 0.13) return [255, 176, 230]; if (f < 0.24) return [214, 92, 180]; return by(xx, yy) < 0.34 ? (nz > 0.5 ? [150, 52, 132] : [190, 84, 170]) : null; },
      depois(K) { espalha(K, nPor(K, 1.4, 14), 0, (x, y) => K.vivos.push([x, y])); } },
    sangue: mancha([[84, 8, 14], [134, 16, 22], [108, 10, 18]], [186, 44, 46]),
    oleo: mancha([[16, 14, 20], [30, 27, 36], [22, 20, 28]], [104, 84, 150]),
    seiva: mancha([[92, 104, 28], [156, 176, 58], [128, 148, 42]], [220, 234, 128]),
    gosma: mancha([[40, 96, 34], [96, 176, 66], [70, 142, 50]], [196, 244, 146]),
    corte: { p: () => null, depois(K) { const n = K.R > 1 ? 3 : 2, a = -0.75 + (K.rn() - 0.5) * 0.7, L = Math.min(2.2, K.R * 1.5) * K.U; for (let v = 0; v < n; v++) { const o = (v - (n - 1) / 2) * K.U * 0.36, x = K.CX - Math.sin(a) * o, y = K.CY + Math.cos(a) * o, l = L * (0.75 + K.rn() * 0.35); K.linha(x - Math.cos(a) * l, y - Math.sin(a) * l, x + Math.cos(a) * l, y + Math.sin(a) * l, (i, j, u) => { const g = Math.sin(u * Math.PI) * K.U * 0.1; for (let b = -g; b <= g + 0.5; b++) if (K.livre(i, j + b)) K.put(i, j + b, b > g - 0.8 ? [186, 158, 116] : b < 1 - g ? [26, 19, 17] : [44, 32, 26]); }); }
      espalha(K, nPor(K, 3, 14), 0.3, (x, y) => { K.put(x, y, [150, 122, 86]); K.put(x + 1, y, [96, 74, 50]); }); } },
    explosao: { p(d, nz, h, mat, i, j, K, grama, xx, yy) { const r = Math.hypot(i - K.CX, j - K.CY) / K.U, a = Math.atan2(j - K.CY, i - K.CX), rai = ruido((a + 3.15) * 5, 3, K.sd) * 0.75 + ruido((a + 3.15) * 14, 8, K.sd) * 0.25, e = d + (rai - 0.5) * Math.min(1.5, 0.6 + K.R * 0.5); if (e < -0.12) return null; const t = Math.min(1, (e + 0.12) / Math.max(0.4, K.fundo)); if (t < 0.75 && t * 1.5 < by(xx, yy)) return null; return t > 0.72 ? [22, 19, 20] : h < 0.12 ? [88, 78, 70] : nz > 0.5 ? [38, 33, 32] : [54, 46, 42]; },
      depois(K) { espalha(K, nPor(K, 1.3, 16), 0.5, (x, y) => K.carimbo('pedrinha', x, y)); } },
    fios: { p: (d, nz, h, mat, i, j, K) => (d > 0 && h < 0.03 ? [206, 172, 120] : null), depois(K) { const P = [], n = 9 + Math.round(Math.min(6, K.R * 2)); for (let v = 0; v < n; v++) { const a = v / n * 6.283 + K.rn() * 0.4, r = K.R * K.U * (0.8 + K.rn() * 0.3); P.push([K.CX + Math.cos(a) * r, K.CY + Math.sin(a) * r]); }
      const fio = (a, b, bar) => K.linha(a[0], a[1], b[0], b[1], (x, y, u) => { const c = Math.sin(u * Math.PI) * bar; K.put(x, y + c + 1, [70, 58, 52]); K.put(x, y + c, (Math.round(x + y) % 7) ? [236, 228, 208] : [196, 60, 66]); });
      for (let v = 0; v < n; v++) { fio(P[v], P[(v + 3 + Math.floor(K.rn() * 3)) % n], K.rn() * K.U * 0.3); if (v % 2) fio(P[v], [K.CX, K.CY], 0); } for (const p of P) { K.put(p[0], p[1], [120, 84, 50]); K.put(p[0] + 1, p[1], [84, 58, 36]); K.put(p[0], p[1] - 1, [186, 144, 92]); K.put(p[0] + 1, p[1] - 1, [120, 84, 50]); } espalha(K, nPor(K, 1.4, 10), 0, (x, y) => K.carimbo('lasca', x, y)); } },
    esporos: { p(d, nz, h, mat, i, j, K, grama, xx, yy) { const e = d + (nz - 0.5) * 1.1; if (e < 0) return null; return Math.min(0.62, e * 0.7) > by(xx, yy) ? (nz > 0.55 ? [176, 200, 96] : [128, 158, 72]) : h < 0.03 ? [232, 240, 160] : null; },
      depois(K) { espalha(K, nPor(K, 2.2, 18), 0.05, (x, y) => K.carimbo(K.rn() < 0.35 ? 'cogu' : 'coguV', x, y)); espalha(K, nPor(K, 2.5, 20), 0, (x, y) => K.vivos.push([x, y])); } },
    ossos: { p(d, nz, h) { const e = d + (nz - 0.5) * 0.8; return e < 0 ? null : e > 0.1 && nz > 0.5 && h < 0.5 ? [150, 140, 122] : h < 0.08 ? [206, 198, 176] : null; }, depois(K) { espalha(K, nPor(K, 2.4, 20), 0, (x, y) => K.carimbo(K.rn() < 0.5 ? 'osso' : 'ossoV', x, y)); K.carimbo('cranio', K.CX, K.CY); } },
    engrenagem: { p: (d, nz, h, mat, i, j, K) => { const e = d + (nz - 0.6) * 1.2; return e < 0 ? null : e < 0.07 ? [18, 16, 20] : ruido(i / K.U * 3, j / K.U * 3, K.sd) > 0.74 ? [92, 78, 128] : [32, 28, 34]; }, depois(K) { espalha(K, nPor(K, 1.3, 9), 0, (x, y) => K.carimbo('eng', x, y)); espalha(K, nPor(K, 2, 14), 0.15, (x, y) => K.carimbo('engP', x, y)); } },
    circulo: { agua: true, p(d, nz, h, mat, i, j, K, grama, xx, yy) { const r = Math.hypot(i + 0.5 - K.CX, j + 0.5 - K.CY) / K.U, a = Math.atan2(j - K.CY, i - K.CX), Rr = Math.max(0.5, K.R), cl = mist(K.cor, [255, 255, 255], 0.55), px = 1 / K.U; if (r > Rr) return null;
      if (r > Rr - px * 1.6) return cl; if (Math.abs(r - Rr * 0.78) < px * 0.8) return K.cor;
      if (r > Rr * 0.8 && r < Rr - px * 2) { const s = Math.floor((a + Math.PI) / 6.2832 * 14), u = ((a + Math.PI) / 6.2832 * 14) % 1; if (u > 0.25 && u < 0.75 && h2(Math.floor(u * 6), Math.floor((r - Rr * 0.8) * K.U / 1.5) + s * 31, K.sd) < 0.5) return cl; }
      const est = (dd) => { let m = 1e9; for (let v = 0; v < 4; v++) { const aa = v * 1.5708 + dd, nx = Math.cos(aa), ny = Math.sin(aa); m = Math.min(m, Math.abs((i + 0.5 - K.CX) * nx + (j + 0.5 - K.CY) * ny - Rr * 0.55 * K.U)); } return m; };
      if (r < Rr * 0.78 && (est(0) < 0.75 || est(0.7854) < 0.75)) return cl; if (Math.abs(r - Rr * 0.3) < px * 0.7) return K.cor; return by(xx, yy) < 0.2 ? mist(K.cor, [20, 14, 34], 0.45) : null; },
      depois(K) { for (let v = 0; v < 8; v++) { const a = v / 8 * 6.283; K.vivos.push([K.CX + Math.cos(a) * Math.max(0.5, K.R) * K.U * 0.9, K.CY + Math.sin(a) * Math.max(0.5, K.R) * K.U * 0.9]); } } },
    tempo: { p(d, nz, h, mat, i, j, K, grama, xx, yy) { const e = d + (nz - 0.5) * 0.3; if (e < 0) return null; const t = Math.min(1, e / Math.max(0.3, K.fundo)); return 0.35 + (1 - t) * 0.5 > by(xx, yy) ? (nz > 0.55 ? [200, 251, 255] : nz > 0.4 ? [34, 216, 238] : [16, 136, 160]) : null; },
      depois(K) { const Rr = Math.max(0.45, K.R * 0.8) * K.U, L = (a, r0, r1, c, g) => K.linha(K.CX + Math.cos(a) * r0, K.CY + Math.sin(a) * r0, K.CX + Math.cos(a) * r1, K.CY + Math.sin(a) * r1, (x, y) => { K.put(x, y, c); if (g) K.put(x + 1, y, c); }); for (let v = 0; v < 150; v++) { const a = v / 150 * 6.283; K.put(K.CX + Math.cos(a) * Rr, K.CY + Math.sin(a) * Rr, [116, 84, 44]); }
        for (let v = 0; v < 12; v++) L(v / 12 * 6.283, Rr * (v % 3 ? 0.86 : 0.76), Rr * 0.97, [96, 66, 34], v % 3 === 0); const a = K.rn() * 6.283; L(a, 0, Rr * 0.72, [66, 44, 26], 1); L(a + 2.1, 0, Rr * 0.46, [66, 44, 26], 1); K.put(K.CX, K.CY, [240, 206, 120]); espalha(K, nPor(K, 2, 16), 0, (x, y) => K.vivos.push([x, y])); } },
  };

  /* ---------------- o cache e o desenho ---------------- */
  const guarda = new Map();
  function pronta(s, sc) {
    const nv = s.ateR != null || s.ateT != null ? Math.max(0.2, Math.ceil(Marcas.resta(s) * 5) / 5) : 1, pc = sc.px ? (() => { try { return PixelMapa.canvasDe(sc); } catch (e) { return null; } })() : null;
    const nq = s.m === 'cenario' ? (s.arv ? PixelMapa.remDe(sc).length : 0) : sc.shapes.reduce((n, z) => n + (z.m === 'cenario' && z.arv ? z.arv.length : 0), 0), k = [s.m, s.e, s.ruiu, s.x, s.y, s.w, s.h, s.seed, nv, sc.cell, nq, s.tz ? s.tz.map(z => z.length + ':' + z[0]).join() : '', s.bo ? s.bo.map(z => z.length + ':' + z[0] + ':' + z[1]).join() : ''].join('|'); let c = guarda.get(s.id);
    if (!c || c.k !== k || c.pc !== pc) { let a = null; try { a = pintar(s, sc, nv); } catch (e) { console.error(e); } c = { k, pc, a }; guarda.set(s.id, c); if (guarda.size > 160) guarda.delete(guarda.keys().next().value); }
    return c.a;
  }
  const tem = m => m === 'cenario' || m === 'erguido' || !!PINTA[m];
  function desenhar(c, s, sc) {
    if (s.m === 'cenario' && !(s.arv && s.arv.length) && !(s.ent && s.ent.length)) return;
    if (s.m === 'teto' && idade(s) < 480) return;      // (lote 569) as pedras ainda estão caindo
    const a = pronta(s, sc); if (!a) return;
    const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.drawImage(a.cv, a.X0 / a.k, a.Y0 / a.k, a.cv.width / a.k, a.cv.height / a.k); c.imageSmoothingEnabled = sm;
  }
  /* (lote 459) A cratera (e o sulco do arrasto) que encosta na água, na lava, no brejo ou no lodo enche: o líquido entra pela
     beirada, se espalha pelo fundo e passa de uma cratera para a outra. Nada é gravado: cada aparelho calcula a partir das
     marcas e do mapa (tirou a cratera, ou restaurou o cenário, a água some). A cor sai do próprio líquido do mapa. */
  const cheias = new Map(), ENCHE = 1900;
  function alagado(sc) {
    const pc = sc.px ? (() => { try { return PixelMapa.canvasDe(sc); } catch (e) { return null; } })() : null, fx = pc && pc._fx, lab = fx && fx.lab, l = lab ? sc.shapes.filter(s => s.k === 'marca' && CAVA.has(s.m)).slice(-80) : [];
    if (!l.length) { cheias.delete(sc.id); return null; }
    const tapa = sc.shapes.filter(s => s.k === 'marca' && (s.m === 'gelo' || s.m === 'erguido')), k = l.map(s => [s.id, s.x, s.y, s.w].join()).join('|') + '#' + tapa.map(s => s.id + s.x + (s.ruiu || '')).join('|');
    let e = cheias.get(sc.id); if (e && e.k === k && e.pc === pc) return e.n ? e : null;
    const PW = fx.PW || pc.width, as = l.map(s => ({ s, a: pronta(s, sc) })).filter(z => z.a && z.a.cava); let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0;
    for (const { a } of as) { x0 = Math.min(x0, a.X0); y0 = Math.min(y0, a.Y0); x1 = Math.max(x1, a.X0 + a.cv.width); y1 = Math.max(y1, a.Y0 + a.cv.height); }
    x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(PW, x1 + 1); y1 = Math.min(pc.height, y1 + 1); const W = x1 - x0, H = y1 - y0; if (!as.length || W < 3 || H < 3) { cheias.set(sc.id, { k, pc, n: 0 }); return null; }
    const fundo = new Uint8Array(W * H), liq = new Uint8Array(W * H), ordem = new Uint16Array(W * H), fila = [];
    for (const { a } of as) for (let j = 0; j < a.cv.height; j++) for (let i = 0; i < a.cv.width; i++) if (a.cava[j * a.cv.width + i]) { const x = a.X0 + i - x0, y = a.Y0 + j - y0; if (x > 0 && y > 0 && x < W - 1 && y < H - 1) fundo[y * W + x] = Math.max(fundo[y * W + x], a.cava[j * a.cv.width + i]); }
    const mat = n => lab[(y0 + Math.floor(n / W)) * PW + x0 + n % W], viz = [1, -1, W, -W];
    // onde o líquido toca o fundo; o que já estava molhado antes desta cratera não se espalha de novo
    const era = e && e.pc === pc && e.n ? (n => { const x = x0 + n % W - e.x0, y = y0 + Math.floor(n / W) - e.y0; return x >= 0 && y >= 0 && x < e.W && y < e.H ? e.liq[y * e.W + x] : 0; }) : () => 0, toca = [];
    for (let n = W; n < W * H - W; n++) { if (!fundo[n]) continue; const m = mat(n); if (m === AGUA || m === LAVA) { fundo[n] = 0; continue; } if (LIQ.has(m)) toca.push([n, m]); else for (const d of viz) { const q = mat(n + d); if (q === AGUA || q === LAVA) { toca.push([n, q]); break; } } }
    if (toca.length >= 4) { for (const [n, m] of toca) if (fundo[n]) { liq[n] = m; ordem[n] = 1; fila.push(n); } for (let n = 0; n < W * H; n++) if (fundo[n] && !liq[n]) { const m = era(n); if (m) { liq[n] = m; ordem[n] = 1; } } }
    // (o que era molhado só vale se ainda está ligado ao líquido: por isso a volta inteira é feita de novo, a partir do toque)
    const visto = new Uint8Array(W * H), ligado = fila.slice(); for (const n of ligado) visto[n] = 1; let max = 1;
    const frente = []; for (let q = 0; q < ligado.length; q++) { const n = ligado[q]; let o = ordem[n]; for (const d of viz) { const v = n + d; if (!fundo[v] || visto[v]) continue; visto[v] = 1; if (!liq[v]) { liq[v] = liq[n]; ordem[v] = Math.min(65000, o + 1 + (h2(v, 1, 3) < 0.35 ? 1 : 0)); if (ordem[v] > max) max = ordem[v]; } ligado.push(v); } }
    for (let n = 0; n < W * H; n++) if (!visto[n]) liq[n] = 0;
    const nova = as.some(({ s }) => Math.abs(idade(s)) < 6000);
    e = { k, pc, x0, y0, W, H, liq, fundo, ordem, max, n: ligado.length, k0: as[0].a.k, U: as[0].a.U, t0: nova && max > 1 ? performance.now() : -1e9, pinta: null, feito: -1, vivos: [] }; cheias.set(sc.id, e); if (cheias.size > 6) cheias.delete(cheias.keys().next().value);
    if (!e.n) return null;
    // as cores do líquido, tiradas do mapa (do escuro para o claro)
    const D0 = pc.getContext('2d').getImageData(x0, y0, W, H).data, tons = {};
    for (let n = 0; n < W * H; n++) { const m = mat(n); if (LIQ.has(m) && !fundo[n] && ligado.length) { const t = tons[m] = tons[m] || []; if (t.length < 4000) t.push([D0[n * 4], D0[n * 4 + 1], D0[n * 4 + 2]]); } }
    const cor = m => { let t = (tons[m] || []).sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]); if (t.length < 12) return PADRAO[m]; return (m === LAVA ? [0.05, 0.2, 0.38, 0.58, 0.8] : [0.12, 0.3, 0.5, 0.7, 0.9]).map(q => t[Math.floor(t.length * q)]); }, pal = {};
    const beira = new Uint8Array(W * H); for (let n = W; n < W * H - W; n++) if (liq[n]) beira[n] = viz.some(d => !liq[n + d] && !LIQ.has(mat(n + d))) ? 1 : viz.some(d => !liq[n + d * 2] && !LIQ.has(mat(Math.max(0, Math.min(W * H - 1, n + d * 2))))) ? 2 : 3;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), im = g.createImageData(W, H), D = im.data;
    for (let n = 0; n < W * H; n++) {
      const m = liq[n]; if (!m || fundo[n] === 2) continue; const P = pal[m] = pal[m] || cor(m), xx = x0 + n % W, yy = y0 + Math.floor(n / W), h = h2(xx, yy, 21);
      let c = P[Math.max(0, Math.min(4, Math.floor(fbm(xx / e.U * 1.3, yy / e.U * 2.2, 17) * 5.4 - 0.4 + (by(xx, yy) - 0.5) * 0.9)))];
      if (beira[n] === 1) c = m === LAVA ? (h < 0.6 ? [255, 196, 84] : [240, 120, 40]) : mist(P[3], [226, 240, 246], h < 0.55 ? 0.42 : 0.18); else if (beira[n] === 2 && h < 0.5) c = P[3];
      D[n * 4] = c[0]; D[n * 4 + 1] = c[1]; D[n * 4 + 2] = c[2]; D[n * 4 + 3] = 255; if (beira[n] === 3 && h < 0.02 && e.vivos.length < 400) e.vivos.push([n % W, Math.floor(n / W), m]);
    }
    e.im = im; e.cv = cv; e.g = g; e.tapa = tapa.map(s => pronta(s, sc)).filter(Boolean);
    return e;
  }
  const alagada = sc => { try { return alagado(sc); } catch (e) { console.error(e); return null; } };
  // o líquido por cima das crateras: na hora do golpe, ele entra pela beirada e se espalha em uns 2 segundos
  function agua(c, sc, now, mexe) {
    const e = alagada(sc); if (!e) return;
    const u = mexe ? Math.min(1, (performance.now() - e.t0) / ENCHE) : 1, q = u >= 1 ? 1e6 : 1 + Math.floor((1 - (1 - u) * (1 - u)) * (e.max - 1));
    if (q !== e.feito) {
      if (q < 1e6) { const im = e.g.createImageData(e.W, e.H), A = new Uint32Array(im.data.buffer), B = new Uint32Array(e.im.data.buffer); for (let n = 0; n < A.length; n++) if (B[n] && e.ordem[n] <= q) A[n] = e.ordem[n] > q - 2 && e.ordem[n] > 1 ? (e.liq[n] === LAVA ? 0xff6ae0ff : 0xfff8f0e0) : B[n]; e.g.putImageData(im, 0, 0); }
      else e.g.putImageData(e.im, 0, 0);
      e.g.globalCompositeOperation = 'destination-out'; for (const a of e.tapa) e.g.drawImage(a.cv, a.X0 - e.x0, a.Y0 - e.y0); e.g.globalCompositeOperation = 'source-over'; e.feito = q;
    }
    const sm = c.imageSmoothingEnabled, p = 1 / e.k0; c.imageSmoothingEnabled = false; c.drawImage(e.cv, e.x0 / e.k0, e.y0 / e.k0, e.W / e.k0, e.H / e.k0); c.imageSmoothingEnabled = sm;
    if (!mexe || u < 1) return; const t = now / 1000, passo = Math.max(1, Math.ceil(e.vivos.length / 90));
    for (let i = 0; i < e.vivos.length; i += passo) { const [x, y, m] = e.vivos[i], h = h2(i, 3, 5), b = (t * (0.18 + h * 0.2) + h * 9) % 1; if (b > 0.3) continue; const w = b < 0.1 || b > 0.2 ? 2 : 4; c.fillStyle = m === LAVA ? (b < 0.15 ? '#ffe08a' : '#ff9a3c') : m === AGUA ? '#d8ecf8' : '#c8d49a'; c.globalAlpha = 0.75; for (let z = 0; z < w; z++) if (e.liq[y * e.W + x + z]) c.fillRect((e.x0 + x + z) * p, (e.y0 + y) * p, p, p); }
    c.globalAlpha = 1;
  }
  // o que se mexe: enquanto a marca é nova (as brasas esfriam, a fumaça acaba); os brilhos da luz, do círculo… enquanto durar
  const VIDA = { queimado: 45000, raio: 14000, cenario: 40000, poca: 1e9, gelo: 1e9, luz: 1e9, sombra: 1e9, psi: 1e9, esporos: 1e9, circulo: 1e9, tempo: 1e9, erguido: 1e9, veias: 1e9, consciencia: 1e9 };
  const idade = s => (s.nt ? horaMesa() - s.nt : 1e12);
  const viva1 = s => s.k === 'marca' && VIDA[s.m] && (s.m !== 'cenario' || (s.arv && s.arv.length)) && (s.m !== 'erguido' || /^(gelo|sombra|domo)$/.test(s.e) || idade(s) < 2600) && Math.max(0, idade(s)) < VIDA[s.m];
  const KIT_JEITO = (...a) => !!(MarcasArte.kit.jeito && MarcasArte.kit.jeito(...a));
  const temVida = sc => !!sc && (sc.shapes.some(viva1) || !!(sc.px && alagada(sc)));
  function vida(c, sc, now) {
    for (const s of sc.shapes) {
      if (!viva1(s)) continue; const a = pronta(s, sc); if (!a) continue;
      const p = 1 / a.k, X = i => (a.X0 + Math.round(i)) / a.k, Y = j => (a.Y0 + Math.round(j)) / a.k, V = a.vivos, sd = s.seed || 1, t = now / 1000, id = Math.max(0, idade(s)), f = VIDA[s.m] > 1e8 ? 1 : 1 - id / VIDA[s.m];
      const pt = (i, j, cor, g) => { c.fillStyle = cor; c.fillRect(X(i), Y(j), p * (g || 1), p * (g || 1)); }, n = Math.min(V.length, 90), passo = Math.max(1, Math.floor(V.length / 90));
      if (s.m === 'erguido' && idade(s) < 2600) {      // a poeira de quem acabou de subir (ou de cair)
        const u0 = Math.max(0, idade(s)) / 2600, w = a.cv.width, H = a.cv.height, gl = s.e === 'gelo', som = s.e === 'sombra'; for (let q = 0; q < 26; q++) { const h = h2(q, 5, sd), u = Math.min(1, u0 * (1 + h)), x = w * (0.2 + 0.6 * h2(q, 6, sd)), y = H * (0.2 + 0.6 * h2(q, 7, sd)); c.globalAlpha = (1 - u) * 0.6; pt(x + (x - w / 2) * u * 0.35, y - u * a.U * (0.4 + h), gl ? (q % 2 ? '#e8f6ff' : '#b8dcf0') : som ? (q % 2 ? '#2a1a3a' : '#5a3a7a') : q % 3 ? '#b49a74' : '#8a7050', 2 + Math.floor(h * 3 + u * 2)); } c.globalAlpha = 1; if (!gl && !som && s.e !== 'domo') continue;
      }
      if (KIT_JEITO(s, V, t, now, f, sd, a.U, pt, c)) continue;      // (lote 491) os resíduos novos
      if (s.m === 'queimado' || s.m === 'cenario') {
        for (let q = 0; q < n; q++) { const v = V[q * passo], h = h2(q, 3, sd); if (h > f + 0.1) continue; const b = Math.sin(t * (1.6 + h * 2.4) + h * 20); if (b > -0.1) pt(v[0], v[1], b > 0.75 && f > 0.4 ? '#ffd25a' : b > 0.3 ? '#ff8a34' : '#d84a20'); }
        if (V.length) for (let q = 0; q < Math.min(8, 2 + V.length / 8); q++) { const h = h2(q, 9, sd); if (h > f) continue; const v = V[Math.floor(h * (V.length - 0.01))], u = (t * (0.22 + h * 0.15) + h * 7) % 1, w = 1 + Math.floor(u * 3); c.globalAlpha = (1 - u) * 0.42; pt(v[0] + Math.sin(u * 5 + h * 9) * a.U * 0.18, v[1] - u * a.U * 1.7, u < 0.3 ? '#6a625e' : '#8c8682', w); c.globalAlpha = 1; }
      } else if (s.m === 'consciencia') { for (let q = 0; q < n; q++) { const v = V[q * passo], h = h2(q, 3, sd), u = (t * 0.16 + h * 7) % 1; c.globalAlpha = Math.sin(u * Math.PI); pt(v[0] + Math.sin(u * 5 + h * 9) * a.U * 0.12, v[1] - u * a.U * 1.2, q % 2 ? '#ffffff' : '#15151a', 2); c.globalAlpha = 1; }
      } else if (s.m === 'veias') { for (let q = 0; q < n; q++) { const v = V[q * passo], b = Math.sin(t * 2.2 - Math.hypot(v[0] - a.cv.width / 2, v[1] - a.cv.height / 2) / a.U * 1.4); if (b > 0.3) pt(v[0], v[1], b > 0.75 ? '#ffe0c8' : '#ff8a7a'); }
      } else if (s.m === 'raio') {
        // as faíscas nas rachaduras; perto da água, a corrente corre por ela
        const fr = Math.floor(now / 90); for (let q = 0; q < n; q++) { const v = V[q * passo]; if (h2(q, fr, sd) < 0.16 * f + 0.02) { pt(v[0], v[1], '#ffffff'); pt(v[0] + 1, v[1], '#9fd8ff'); pt(v[0], v[1] - 1, '#fff27a'); } }
        if (a.agua === undefined) { a.agua = []; const pc = sc.px ? PixelMapa.canvasDe(sc) : null, L = pc && pc._fx && pc._fx.lab, PW = pc && pc._fx && (pc._fx.PW || pc.width); if (L) for (let j = 0; j < a.cv.height; j += 3) for (let i = 0; i < a.cv.width; i += 3) { const xx = a.X0 + i, yy = a.Y0 + j; if (xx >= 0 && yy >= 0 && xx < PW && yy < pc.height && L[yy * PW + xx] === AGUA) a.agua.push([i, j]); } }
        if (a.agua.length > 6) for (let q = 0; q < Math.min(14, 2 + a.agua.length / 40); q++) { if (h2(q, fr, sd + 4) > 0.55 * f) continue; let [i, j] = a.agua[Math.floor(h2(q, fr >> 1, sd + 5) * (a.agua.length - 0.01))], g = h2(q, fr, sd + 6) * 6.28; for (let u = 0; u < a.U * 0.9; u++) { if (u % 3 === 0) g += (h2(u, q + fr, sd) - 0.5) * 2; i += Math.cos(g); j += Math.sin(g); pt(i, j, u % 4 ? '#bfe8ff' : '#ffffff'); if (u % 2) pt(i, j + 1, '#5aa8f0'); } }
      } else if (s.m === 'luz' || s.m === 'gelo' || s.m === 'poca' || s.m === 'tempo' || (s.m === 'erguido' && s.e !== 'sombra')) {
        const cor = { luz: ['#ffffff', '#ffe88a'], gelo: ['#ffffff', '#d8f2ff'], poca: ['#e8f8ff', '#a8d4ee'], tempo: ['#c8fbff', '#22d8ee'], erguido: ['#ffffff', '#bfe3ff'] }[s.m];
        for (let q = 0; q < n; q++) { const v = V[q * passo], h = h2(q, 3, sd), b = (t * (0.25 + h * 0.3) + h * 11) % 1; if (b > 0.22) continue; const y = s.m === 'luz' ? -b * a.U * 2 : 0; pt(v[0], v[1] + y, cor[0]); if (b > 0.06 && b < 0.16) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) pt(v[0] + i, v[1] + y + j, cor[1]); }
      } else if (s.m === 'sombra' || s.m === 'erguido') { for (let q = 0; q < n; q++) { const v = V[q * passo], h = h2(q, 3, sd), b = (t * 0.16 + h * 5) % 1; if (b > 0.35 || b < 0.04) continue; pt(v[0], v[1], '#c88aff'); pt(v[0] + 3, v[1], '#c88aff'); if (b > 0.1 && b < 0.3) { pt(v[0], v[1] + 1, '#7a3ab8'); pt(v[0] + 3, v[1] + 1, '#7a3ab8'); } }
      } else if (s.m === 'circulo') { const cor = /^#[0-9a-f]{6}$/i.test(s.c || '') ? s.c : '#9678e6'; for (let q = 0; q < n; q++) { const v = V[q], b = Math.sin(t * 3 - q * 0.785); if (b > 0) { pt(v[0], v[1], '#ffffff', b > 0.6 ? 2 : 1); const u = (t * 0.5 + q * 0.13) % 1; c.globalAlpha = 1 - u; pt(v[0], v[1] - u * a.U, cor); c.globalAlpha = 1; } }
      } else for (let q = 0; q < n; q++) { const v = V[q * passo], h = h2(q, 3, sd), u = (t * (0.12 + h * 0.12) + h * 9) % 1; c.globalAlpha = Math.sin(u * Math.PI); pt(v[0] + Math.sin(u * 6 + h * 9) * a.U * 0.25, v[1] - u * a.U * 1.1, s.m === 'psi' ? (q % 2 ? '#ffc0ea' : '#e070c8') : q % 2 ? '#e8f0a0' : '#b8d070'); c.globalAlpha = 1; }
    }
  }
  // a marca pintada: { cv, X0, Y0, U, k } (k: pontos por unidade do mapa)
  const arteDe = (s, sc) => { try { return pronta(s, sc); } catch (e) { return null; } };
  return { tem, arteDe, idade, desenhar, vida, temVida, agua, alagado: alagada, queimada, PINTA, VIDA, CARIMBO, pintar, kit: { h2, fbm, by, ruido, mist, mancha, espalha, naBeira, nPor, jeito: null } };
})();
