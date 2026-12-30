/* ---------------------------------------------------------------
   10i3d. OS LÍQUIDOS NOVOS E O CHÃO VIVO (lote 531, pedido do Dalmo e do Bruno).
   Líquidos: ácido, lava, veneno (fel) e Iroma. Elementos que ficam o tempo inteiro no chão: a corrente elétrica, as chamas, a
   geada, a ventania e as trevas. Tudo na arte das marcas (MarcasArte), ponto a ponto; quem pinta é o Pincel (10i8p).
   s.ele = 1: a poça eletrificada — a corrente passa por ela inteira.
   --------------------------------------------------------------- */
(() => {
  const { PINTA, VIDA, kit } = MarcasArte, { h2, fbm, by, ruido, mancha, espalha, naBeira, nPor } = kit;
  const poe = (o, f) => Object.assign({}, o, { depois(K) { if (o.depois) o.depois(K); f(K); } }), vivas = n => K => espalha(K, nPor(K, n, 30), 0, (x, y) => K.vivos.push([x, y]));
  const veia = (xx, yy, U, z, sd) => Math.abs(ruido(xx / U * z, yy / U * z, sd) - 0.5);
  Object.assign(PINTA, {
    acido: poe(mancha([[52, 74, 10], [150, 206, 34], [112, 168, 22]], [236, 255, 150], 0.7), K => { vivas(3)(K); naBeira(K, 1.2, -0.3, 0.02, (x, y) => { K.put(x, y, [70, 60, 34]); K.put(x + 1, y, [44, 38, 24]); }, 60); }),
    fel: poe(mancha([[40, 14, 56], [112, 44, 150], [78, 28, 112]], [206, 150, 240], 0.7), vivas(3)),
    lavap: { p(d, nz, h, mat, i, j, K, gr, xx, yy) {
      const e = d + (nz - 0.55) * 0.7; if (e < -0.22) return null; if (e < 0) return h < 0.7 + e * 2 ? (h < 0.3 ? [30, 22, 20] : [52, 38, 32]) : null; if (e < 0.08) return h < 0.6 ? [70, 30, 20] : [38, 22, 18];
      const v = veia(xx, yy, K.U, 1.5, K.sd + 5) + veia(xx, yy, K.U, 3.4, K.sd + 9) * 0.35, q = v + (by(xx, yy) - 0.5) * 0.05; if (q < 0.055) return [255, 236, 130]; if (q < 0.11) return [255, 172, 52]; if (q < 0.18) return [240, 104, 30]; if (q < 0.25) return [180, 52, 22]; return nz > 0.56 ? [58, 30, 28] : [84, 36, 28];
    }, depois(K) { espalha(K, nPor(K, 4, 40), 0, (x, y) => K.vivos.push([x, y])); naBeira(K, 1, -0.2, 0.05, (x, y) => K.carimbo('pedrinha', x, y), 40); } },
    iroma: { agua: true, p(d, nz, h, mat, i, j, K, gr, xx, yy) {
      const e = d + (fbm(xx / K.U * 2.3, yy / K.U * 2.3, K.sd + 4) - 0.55) * 1.1; if (e < 0) return null; if (e < 0.07) return [122, 18, 40]; const v = veia(xx, yy, K.U, 2, K.sd + 8); if (v < 0.03) return [192, 96, 255]; if (v < 0.06) return [96, 34, 138]; return nz > 0.6 ? [104, 16, 34] : nz > 0.46 ? [62, 8, 24] : by(xx, yy) < 0.5 ? [36, 4, 16] : [22, 2, 12];
    }, depois(K) { espalha(K, nPor(K, 2, 26), 0, (x, y) => K.vivos.push([x, y])); espalha(K, nPor(K, 0.5, 10), 0, (x, y) => { for (const [a, b, c] of [[-2, 0, 0], [-1, -1, 0], [0, -1, 0], [1, -1, 0], [2, 0, 0], [1, 1, 0], [0, 1, 0], [-1, 1, 0], [-1, 0, 1], [1, 0, 1], [0, 0, 2]]) K.put(x + a, y + b, [[122, 12, 38], [240, 214, 190], [10, 2, 6]][c]); }); } },
    // o chão de baixo aparece: só a marca da corrente, um chamuscado e pontinhos acesos
    eletrica: { agua: true, p(d, nz, h, mat, i, j, K, gr, xx, yy) { if (d < 0) return null; const v = veia(xx, yy, K.U, 1.9, K.sd + 3); if (v < 0.022) return h < 0.6 ? [150, 214, 255] : [86, 140, 220]; if (v < 0.05) return by(xx, yy) < 0.55 ? [38, 60, 128] : null; return by(xx, yy) < 0.1 + Math.min(0.16, d * 0.3) ? [44, 62, 120] : null; }, depois: vivas(3) },
    chamas: { p(d, nz, h, mat, i, j, K, gr, xx, yy) { const e = d + (nz - 0.55) * 0.8; if (e < -0.12) return null; if (e < 0) return h < 0.4 ? [64, 44, 28] : null; const v = veia(xx, yy, K.U, 2.6, K.sd + 7); if (v < 0.04) return h < 0.5 ? [255, 170, 60] : [214, 78, 28]; return nz > 0.58 ? [22, 17, 17] : nz > 0.42 ? [34, 26, 24] : [52, 34, 26]; }, depois: vivas(5) },
    geada: { agua: true, p(d, nz, h, mat, i, j, K, gr, xx, yy) { const e = d + (nz - 0.5) * 0.8; if (e < 0) return null; return Math.min(0.7, 0.2 + e * 0.8) > by(xx, yy) ? (h < 0.2 ? [255, 255, 255] : nz > 0.55 ? [206, 232, 246] : [176, 214, 236]) : null; }, depois(K) { espalha(K, nPor(K, 1.6, 22), 0.05, (x, y) => K.carimbo(K.rn() < 0.4 ? 'cristal' : 'cristalzinho', x, y)); vivas(3)(K); } },
    ventania: { agua: true, p(d, nz, h, mat, i, j, K, gr, xx, yy) { if (d + (nz - 0.5) * 0.6 < 0) return null; const f = Math.sin(yy / K.U * 5 + Math.sin(xx / K.U * 1.3 + K.sd) * 1.6); return f > 0.9 ? (h < 0.5 ? [222, 236, 226] : null) : h < 0.02 ? [196, 180, 136] : null; }, depois(K) { espalha(K, nPor(K, 1, 16), 0.1, (x, y) => K.carimbo(K.rn() < 0.6 ? 'folha' : 'folhaS', x, y)); vivas(3)(K); } },
    trevas: { agua: true, p(d, nz, h, mat, i, j, K, gr, xx, yy) { const e = d + (fbm(xx / K.U * 2.4, yy / K.U * 2.4, K.sd + 4) - 0.5) * 1.3; if (e < 0) return null; if (e < 0.06) return [74, 44, 108]; if (e < 0.18) return by(xx, yy) < 0.5 ? [44, 24, 68] : [28, 16, 44]; return nz > 0.55 ? [8, 5, 14] : [18, 11, 30]; }, depois: vivas(2) },
  });
  const LIQ = { acido: ['#d8ff6a', '#f4ffc8', 'rgba(216,255,150,.5)'], fel: ['#c07af0', '#f0d0ff', 'rgba(176,110,220,.45)'], lavap: ['#ffd24a', '#fff2b0', 'rgba(120,110,104,.4)'] };
  for (const k of ['acido', 'fel', 'lavap', 'iroma', 'eletrica', 'chamas', 'geada', 'ventania', 'trevas']) VIDA[k] = 1e9;

  /* os pontos da marca que estão mesmo pintados (até 500), e se um ponto está dentro. Uma vez por pintura */
  function chao(a) {
    if (a.gr) return a; const W = a.cv.width, H = a.cv.height, D = a.cv.getContext('2d').getImageData(0, 0, W, H).data, cheio = a.cheio = new Uint8Array(W * H), l = []; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (D[(j * W + i) * 4 + 3]) for (let b = -2; b <= 2; b++) for (let c = -2; c <= 2; c++) { const x = i + c, y = j + b; if (x >= 0 && y >= 0 && x < W && y < H) cheio[y * W + x] = 1; }
    let n = 0; for (let i = 0; i < cheio.length; i++) n += cheio[i]; const passo = Math.max(1, Math.floor(n / 500)); let q = 0; for (let i = 0; i < cheio.length; i++) if (cheio[i] && q++ % passo === (i % 3) % passo) l.push([i % W, Math.floor(i / W)]); a.gr = l; a.area = n / (a.U * a.U); return a;
  }
  const pega = (a, h) => a.gr[Math.floor(h * (a.gr.length - 0.01))], limN = (v, m, x) => Math.max(m, Math.min(x, Math.round(v)));
  // a corrente: raios que andam só por dentro da marca, e pulsos que correm sem parar pelos traços
  function corrente(s, a, t, now, sd, pt, c) {
    const W = a.cv.width, H = a.cv.height, U = a.U, fr = Math.floor(now / 75), n = limN(a.area * 0.55, 2, 26), dentro = (i, j) => { i = Math.round(i); j = Math.round(j); return i >= 0 && j >= 0 && i < W && j < H && a.cheio[j * W + i]; };
    for (let q = 0; q < n; q++) {
      if (h2(q, fr >> 1, sd) < 0.35) continue; let [i, j] = pega(a, h2(q, fr >> 1, sd + 1)), g = h2(q, fr >> 1, sd + 2) * 6.283; const L = U * (0.7 + h2(q, 4, sd) * 1.1);
      for (let u = 0; u < L; u++) { if (u % 4 === 0) g += (h2(u, q + fr, sd) - 0.5) * 2.1; const x = i + Math.cos(g), y = j + Math.sin(g); if (!dentro(x, y)) { g += 2.2; continue; } i = x; j = y; c.globalAlpha = 0.55; pt(i - 1, j, '#3f7cff', 3); c.globalAlpha = 1; pt(i, j, u % 5 ? '#c8ecff' : '#ffffff', 1); }
      if (h2(q, fr, sd + 9) > 0.7) { pt(i - 1, j, '#ffffff', 2); pt(i, j - 2, '#fff27a'); pt(i, j + 2, '#fff27a'); }
    }
    for (const [zi, z] of (s.tz || []).entries()) {
      let L = 0; const S = []; for (let i = 3; i < z.length; i += 2) { const l = Math.hypot(z[i] - z[i - 2], z[i + 1] - z[i - 1]); S.push([L, l, i]); L += l; } if (L < 8) continue; const k = a.k, tot = L * k, np = limN(tot / (U * 4), 1, 5);
      for (let p = 0; p < np; p++) { const ini = ((t * U * 5 + p * tot / np + zi * 17) % tot); for (let u = 0; u < U * 0.9; u++) { const v = (ini - u) / k; if (v < 0) break; const q = S.find(y => v <= y[0] + y[1]) || S[S.length - 1], f = (v - q[0]) / (q[1] || 1), i = q[2], w = Math.sin(v * k * 0.9 + p) * 2 + (h2(Math.round(v * k), fr, sd) - 0.5) * 3, x = (s.x + z[i - 2] + (z[i] - z[i - 2]) * f) * k - a.X0 + w, y = (s.y + z[i - 1] + (z[i + 1] - z[i - 1]) * f) * k - a.Y0 + w; if (!dentro(x, y)) continue; c.globalAlpha = 0.6; pt(x - 1, y - 1, '#4a8cff', 3); c.globalAlpha = 1; pt(x, y, u < 3 ? '#ffffff' : '#bfe8ff', u < 5 ? 2 : 1); } }
    }
    c.globalAlpha = 1;
  }
  function chamas(a, t, sd, pt, c) {
    const U = a.U, n = limN(a.area * 5, 4, 130), l = []; for (let q = 0; q < n; q++) l.push(pega(a, h2(q, 2, sd)).concat(q)); l.sort((p, q) => p[1] - q[1]);
    for (const [x, y, q] of l) { const h = h2(q, 3, sd), f = 0.6 + 0.4 * Math.sin(t * (5 + h * 5) + h * 30), H = U * (0.36 + h * 0.62) * f; for (let u = 0; u < H; u++) { const r = u / H, w = Math.max(1, Math.round((1 - r * 0.8) * U * 0.09)), dx = Math.sin(t * 7 + u * 0.5 + h * 20) * r * 2.2; pt(x + dx - w / 2, y - u, r < 0.12 ? '#ffe27a' : r < 0.42 ? '#ffb02e' : r < 0.78 ? '#f0641e' : '#b8301a', w); } const b = (t * (0.5 + h * 0.4) + h * 9) % 1; if (q % 3 === 0) { c.globalAlpha = 1 - b; pt(x + Math.sin(b * 7 + h * 9) * U * 0.25, y - H - b * U * 1.1, b < 0.5 ? '#ffd25a' : '#8c8682', b < 0.5 ? 1 : 2); c.globalAlpha = 1; } }
  }
  const antes = kit.jeito;
  kit.jeito = (s, V, t, now, f, sd, U, pt, c) => {
    if (s.ele || s.m === 'eletrica') { const a = MarcasArte.arteDe(s, Store.scene()); if (a && a.cv.width) { chao(a); if (a.gr.length) corrente(s, a, t, now, sd, pt, c); } if (s.m === 'eletrica') return true; }
    const L = LIQ[s.m], n = Math.min(V.length, 70);
    if (L) { for (let q = 0; q < n; q++) { const v = V[q], h = h2(q, 3, sd), b = (t * (0.2 + h * 0.25) + h * 11) % 1; if (b < 0.6) { const r = 1 + Math.floor(b * 5); if (b > 0.2) { pt(v[0] - r / 2, v[1] - r / 2, L[0], r); pt(v[0] - r / 2, v[1] - r / 2, L[1]); } } else if (b < 0.7) for (const [i, j] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) pt(v[0] + i, v[1] + j, L[0]); else if (q % 2) { c.fillStyle = L[2]; c.globalAlpha = (1 - b) * 2.6; pt(v[0] + Math.sin(b * 9 + h * 9) * 2, v[1] - (b - 0.7) * U * 3, L[2], 2 + Math.floor(b * 2)); c.globalAlpha = 1; } } return true; }
    if (s.m === 'iroma') { for (let q = 0; q < n; q++) { const v = V[q], h = h2(q, 3, sd), b = Math.sin(t * 2.4 - (v[0] + v[1]) / U * 0.8); if (b > 0.5) pt(v[0], v[1], b > 0.85 ? '#f0c8ff' : '#c060ff', b > 0.85 ? 2 : 1); const u = (t * 0.14 + h * 7) % 1; if (q % 4 === 0) { c.globalAlpha = Math.sin(u * Math.PI) * 0.8; pt(v[0] + Math.sin(u * 6 + h * 9) * U * 0.2, v[1] - u * U * 1.2, q % 8 ? '#3a0a1c' : '#c060ff', 2); c.globalAlpha = 1; } } return true; }
    if (s.m === 'chamas') { const a = MarcasArte.arteDe(s, Store.scene()); if (a) { chao(a); if (a.gr.length) chamas(a, t, sd, pt, c); } return true; }
    if (s.m === 'geada') { for (let q = 0; q < n; q++) { const v = V[q], h = h2(q, 3, sd), u = (t * 0.09 + h * 7) % 1; c.globalAlpha = Math.sin(u * Math.PI) * 0.34; pt(v[0] + (u - 0.5) * U * 1.6, v[1] + Math.sin(u * 5 + h * 9) * U * 0.2, '#eaf6ff', 5 + Math.floor(h * 5)); c.globalAlpha = 1; const b = (t * (0.25 + h * 0.3) + h * 11) % 1; if (b < 0.16) { pt(v[0], v[1], '#ffffff'); if (b > 0.05 && b < 0.12) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) pt(v[0] + i, v[1] + j, '#bfe8ff'); } } return true; }
    if (s.m === 'ventania') { for (let q = 0; q < n; q++) { const v = V[q], h = h2(q, 3, sd), u = (t * (0.5 + h * 0.5) + h * 7) % 1, x = v[0] + (u - 0.5) * U * 3; c.globalAlpha = Math.sin(u * Math.PI) * 0.85; for (let i = 0; i < 9; i++) pt(x - i, v[1] + Math.sin((x - i) / U * 2.4 + h * 9) * U * 0.14, i < 4 ? '#ffffff' : '#cfe8dc'); if (q % 4 === 0) pt(x + 3, v[1] - 2 + Math.sin(t * 9 + h * 9) * 2, '#9ac05a', 2); c.globalAlpha = 1; } return true; }
    if (s.m === 'trevas') { for (let q = 0; q < n; q++) { const v = V[q], h = h2(q, 3, sd), H = U * (0.35 + h * 0.6) * (0.6 + 0.4 * Math.sin(t * 1.6 + h * 20)); for (let u = 0; u < H; u++) { const r = u / H; pt(v[0] + Math.sin(t * 2 + u * 0.3 + h * 9) * r * 4, v[1] - u, r > 0.8 ? '#6a3aa0' : '#120a20', r < 0.5 ? 2 : 1); } const b = (t * 0.13 + h * 5) % 1; if (b < 0.3 && b > 0.03 && q % 2) { pt(v[0] + 3, v[1], '#d8a0ff'); pt(v[0] + 6, v[1], '#d8a0ff'); } } return true; }
    return !s.ele && antes ? antes(s, V, t, now, f, sd, U, pt, c) : false;
  };
})();
