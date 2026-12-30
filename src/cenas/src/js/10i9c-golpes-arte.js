/* ---------------------------------------------------------------
   10i9c. O DESENHO DOS GOLPES ESPECIAIS (lote 454). Tudo passa pelo emPixel (08): aqui se desenha em formas simples e sai em pixel.
   frente: por cima da cena (o choque, a bola, os rastros, o corte). atras: a aura de quem carrega, por baixo dos bonecos.
   --------------------------------------------------------------- */
const GolpeArte = (() => {
  const h1 = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const calmo = () => !App.anim || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const mostra = t => t && (isGM() || !t.hidden);
  // quando este aparelho viu cada estado pela primeira vez (sem comparar relógios: lote 452). O que já estava na cena não anima.
  const visto = new Map(); let cena = null;
  function idade(g) { const n = performance.now(), sc = Store.scene(), k = g.id + ':' + g.nt; if (!visto.has(k)) { if (visto.size > 240) visto.clear(); visto.set(k, cena === sc.id ? n : n - 1e5); } cena = sc.id; return n - visto.get(k); }
  const antes = new Map();      // onde a bola e o choque estavam, para andar macio
  function macio(k, v, dt) { const a = antes.get(k), n = performance.now(); if (!a) { antes.set(k, { v, t: n }); return v; } const q = Math.min(1, (n - a.t) / dt); a.v += (v - a.v) * Math.min(1, q); a.t = n; if (antes.size > 160) antes.clear(); return a.v; }
  const quad = (x, X, Y, s, cor, al) => { x.globalAlpha = al == null ? 1 : Math.max(0, Math.min(1, al)); x.fillStyle = cor; x.fillRect(X - s / 2, Y - s / 2, s, s); };
  const disco = (x, X, Y, r, cor, al) => { x.globalAlpha = al == null ? 1 : Math.max(0, Math.min(1, al)); x.fillStyle = cor; x.beginPath(); x.arc(X, Y, Math.max(0.1, r), 0, TAU); x.fill(); };
  const anel = (x, X, Y, r, w, cor, al) => { x.globalAlpha = al == null ? 1 : Math.max(0, Math.min(1, al)); x.strokeStyle = cor; x.lineWidth = Math.max(0.5, w); x.beginPath(); x.arc(X, Y, Math.max(0.1, r), 0, TAU); x.stroke(); };
  // o raio grosso: três camadas que tremem
  function feixe(x, ax, ay, bx, by, w, cor, t, sd) {
    const L = Math.hypot(bx - ax, by - ay); if (L < 1) return; const ux = (bx - ax) / L, uy = (by - ay) / L, N = Math.max(4, Math.round(L / (w * 0.9))); x.lineJoin = 'round'; x.lineCap = 'round';
    for (const [k, c, tr] of [[1, cor, 0.22], [0.62, clareia(cor, 0.5), 0.16], [0.28, '#ffffff', 0.08]]) { x.globalAlpha = 1; x.strokeStyle = c; x.lineWidth = w * k * (1 + Math.sin(t * 22 + sd) * 0.1); x.beginPath(); for (let i = 0; i <= N; i++) { const q = i / N, d = i && i < N ? (h1(i + sd, Math.floor(t * 18)) - 0.5) * w * tr * 2 : 0, X = ax + ux * L * q - uy * d, Y = ay + uy * L * q + ux * d; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); }
    for (let i = 0; i < 10; i++) { const q = (h1(i, sd) + t * (1.2 + h1(sd, i))) % 1, d = (h1(i, 9 + sd) - 0.5) * w * 1.9; quad(x, ax + ux * L * q - uy * d, ay + uy * L * q + ux * d, w * 0.14, i % 2 ? '#ffffff' : cor, 1); }
  }
  function clareia(c, k) { const n = parseInt(c.slice(1), 16), f = v => Math.round(v + (255 - v) * k); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
  function raios(x, X, Y, r, n, cor, t, w) { x.strokeStyle = cor; x.lineWidth = w; x.globalAlpha = 1; for (let i = 0; i < n; i++) { const s = Math.floor(t * 14) + i * 7, a = h1(s, i) * TAU, R = r * (0.6 + h1(i, s) * 0.7); x.beginPath(); x.moveTo(X, Y); for (let k = 1; k <= 4; k++) { const q = k / 4, d = (h1(s + k, i) - 0.5) * r * 0.4; x.lineTo(X + Math.cos(a) * R * q - Math.sin(a) * d, Y + Math.sin(a) * R * q + Math.cos(a) * d); } x.stroke(); } }
  function estouro(x, X, Y, R, u, cor, c, sd) {
    if (u < 0 || u > 1) return; const q = 1 - Math.pow(1 - u, 3); if (u < 0.35) { disco(x, X, Y, R * (0.35 + q * 0.6), cor, 1); disco(x, X, Y, R * (0.25 + q * 0.35) * (1 - u), '#ffffff', 1); }
    anel(x, X, Y, R * q * 1.25, c * 0.28 * (1 - u), clareia(cor, 0.45), 1 - u * 0.6); if (u > 0.12) anel(x, X, Y, R * q * 0.85, c * 0.16 * (1 - u), '#ffffff', 1 - u);
    for (let i = 0; i < 18; i++) { const a = h1(i, sd) * TAU, d = R * q * (0.6 + h1(sd, i)); quad(x, X + Math.cos(a) * d, Y + Math.sin(a) * d - Math.sin(u * Math.PI) * c * 0.5 * h1(i, 3), c * (0.2 - u * 0.12), i % 3 ? '#8a7560' : cor, 1 - u * 0.5); }
  }
  // riscos de velocidade ao longo do caminho
  function riscos(x, ax, ay, bx, by, u, c, cor, sd) { const L = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L; for (let i = 0; i < 9; i++) { const d = (h1(i, sd) - 0.5) * c * 1.3, q1 = Math.min(1, u * 1.15 - h1(sd, i) * 0.12), q0 = Math.max(0, q1 - 0.35); if (q1 <= q0) continue; x.globalAlpha = 1; x.strokeStyle = i % 3 ? '#ffffff' : cor; x.lineWidth = c * (i % 2 ? 0.07 : 0.12); x.beginPath(); x.moveTo(ax + ux * L * q0 - uy * d, ay + uy * L * q0 + ux * d); x.lineTo(ax + ux * L * q1 - uy * d, ay + uy * L * q1 + ux * d); x.stroke(); } }
  function poeira(x, X, Y, u, c, sd) { if (u < 0 || u > 1) return; for (let i = 0; i < 12; i++) { const a = h1(i, sd) * TAU, d = c * (0.2 + u * (0.6 + h1(sd, i) * 0.9)); quad(x, X + Math.cos(a) * d, Y + Math.sin(a) * d - u * c * 0.3, c * (0.3 - u * 0.2), ['#b8a488', '#8f7f6a', '#d8cbb4'][i % 3], 1 - u * 0.7); } }
  function bola(x, X, Y, r, cor, t, ang) { for (let i = 4; i > 0; i--) disco(x, X - Math.cos(ang) * r * 0.55 * i, Y - Math.sin(ang) * r * 0.55 * i, r * (1 - i * 0.16), cor, 0.32 - i * 0.05); disco(x, X, Y, r * (1.12 + Math.sin(t * 20) * 0.06), cor, 1); disco(x, X, Y, r * 0.78, clareia(cor, 0.5), 1); disco(x, X - r * 0.15, Y - r * 0.15, r * 0.42, '#ffffff', 1); raios(x, X, Y, r * 1.5, 3, clareia(cor, 0.6), t, r * 0.1); }

  /* ---- o que dura: o choque, a bola, o alvo no ar ---- */
  function dura(x, sc, g) {
    const c = sc.cell, a = GolpeEsp.T(g.a), b = GolpeEsp.T(g.b); if (!mostra(a) || (b && !mostra(b))) return; const [ax, ay] = tokC(a, sc), [bx, by] = tokC(b || a, sc), L = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L, ra = GolpeEsp.raio(a), rb = GolpeEsp.raio(b || a), id = idade(g), t = calmo() ? 1 : performance.now() / 1000;
    if (GolpeArteMais.dura[g.k]) return GolpeArteMais.dura[g.k](x, { sc, g, c, a, b, ax, ay, bx, by, L, ux, uy, ra, rb, id, t });
    if (g.k === 'choque') {
      const novo = g.n === 0 && id < 350 ? id / 350 : 1, p = macio(g.id, 0.5 + g.p * 0.14, 260), A = ra * 0.9, B = L - rb * 0.9, m = A + (B - A) * p, w = c * 0.55, X = ax + ux * m, Y = ay + uy * m, tr = calmo() ? 0 : Math.sin(t * 40) * c * 0.05;
      feixe(x, ax + ux * A, ay + uy * A, ax + ux * (A + (m - A) * novo), ay + uy * (A + (m - A) * novo), w * (1 + Math.max(0, g.p) * 0.2), g.c, t, 1); feixe(x, ax + ux * B, ay + uy * B, ax + ux * (B - (B - m) * novo), ay + uy * (B - (B - m) * novo), w * (1 + Math.max(0, -g.p) * 0.2), g.c2, t, 5);
      disco(x, ax + ux * A, ay + uy * A, w * 0.75, g.c, 1); disco(x, bx - ux * rb * 0.9, by - uy * rb * 0.9, w * 0.75, g.c2, 1);
      if (novo >= 1) { const R = c * (0.75 + g.n * 0.07 + Math.sin(t * 9) * 0.08); raios(x, X, Y, R * 2, 6, '#ffffff', t, c * 0.08); disco(x, X - ux * R * 0.3 + tr, Y - uy * R * 0.3, R, g.c, 1); disco(x, X + ux * R * 0.3 + tr, Y + uy * R * 0.3, R, g.c2, 1); disco(x, X + tr, Y, R * 0.72, '#ffffff', 1); const q = (t * 1.6) % 1; anel(x, X, Y, R * (1 + q * 1.4), c * 0.12 * (1 - q), '#ffffff', 1 - q); for (let i = 0; i < 12; i++) { const k = (t * 1.3 + h1(i, 2)) % 1, an = h1(i, 5) * TAU; quad(x, X + Math.cos(an) * R * (1 + k * 1.8), Y + Math.sin(an) * R * (1 + k * 1.8) - k * c * 0.5, c * 0.14 * (1.2 - k), i % 2 ? g.c : g.c2, 1); } const q2 = GolpeEsp.cena.doChoque(g); if (q2) GolpeArteCena.noChoque(x, X, Y, c * (1.35 + g.n * 0.08), c, q2, t); }      // (lote 462)
    } else if (g.k === 'rebate') {
      // vai devagar até a cara de quem tem de rebater, e fica ali girando até o mestre resolver
      const vai = g.lado === 'b', s0 = g.n ? 0.22 : 0, u = Math.min(1, id / 620), q = 1 - Math.pow(1 - u, 2.4), k0 = vai ? s0 : 1 - s0, k1 = vai ? 0.74 : 0.26, k = k0 + (k1 - k0) * q, r = c * (0.42 + g.n * 0.12), ang = vai ? Math.atan2(uy, ux) : Math.atan2(-uy, -ux), X = ax + ux * L * k, Y = ay + uy * L * k + (u >= 1 ? Math.sin(t * 30) * c * 0.03 : 0), cor = vai ? g.c : g.c2;
      if (u < 1) riscos(x, ax + ux * L * k0, ay + uy * L * k0, X, Y, 1, c * (0.8 + g.n * 0.2), cor, 3 + g.n); bola(x, X, Y, r, cor, t, ang); if (u >= 1) { const z = (t * 1.2) % 1; anel(x, X, Y, r * (1.2 + z * 1.2), c * 0.08 * (1 - z), '#ffffff', 1 - z); }
    }
  }
  // o alvo no ar: o boneco sobe, a sombra fica no chão
  function noToken(c, t, cx, cy, r) {
    const g = (Store.scene().gps || []).find(q => (q.k === 'punho' || q.k === 'alto') && q.b === t.id); if (g && g.k === 'punho') { c.save(); c.fillStyle = 'rgba(0,0,0,0.32)'; c.beginPath(); c.ellipse(cx, cy + r * 0.8, r * 0.8, r * 0.35, 0, 0, TAU); c.fill(); c.restore(); c.translate(0, -r * (1.3 + (calmo() ? 0 : Math.sin(performance.now() / 300) * 0.1))); return; }
    if (t.flu && t.conds.includes('voando') && !(g && g.k === 'alto' && g.b === t.id)) {      // (lote 460) quem flutua: a sombra fica, o vento gira embaixo
      const n = calmo() ? 0 : performance.now() / 1000, b = Math.sin(n * 2.2) * r * 0.1; c.save(); c.fillStyle = 'rgba(0,0,0,0.34)'; c.beginPath(); c.ellipse(cx, cy + r * 0.85, r * 0.75, r * 0.3, 0, 0, TAU); c.fill(); c.strokeStyle = t.flu; c.lineWidth = r * 0.09; for (let i = 0; i < 3; i++) { const q = (n * 0.5 + i / 3) % 1; c.globalAlpha = 1 - q; c.beginPath(); c.ellipse(cx, cy + r * (0.85 - q * 0.9), r * (0.95 - q * 0.35), r * (0.32 - q * 0.12), 0, n * 3 + i * 2, n * 3 + i * 2 + 4.4); c.stroke(); } c.restore(); c.translate(0, -r * 1.05 + b); return;
    }
    if (!g || g.k !== 'alto' || g.b !== t.id) return; const id = g.n ? 1e5 : idade(g), u = Math.min(1, id / 420), q = 1 - Math.pow(1 - u, 3), al = r * 5 * q + (calmo() ? 0 : Math.sin(performance.now() / 260) * r * 0.18), k = g.n && idade(g) < 260 ? Math.sin(idade(g) / 260 * Math.PI) : 0;
    c.save(); c.fillStyle = 'rgba(0,0,0,0.32)'; c.beginPath(); c.ellipse(cx, cy + r * 0.7, r * 0.6, r * 0.28, 0, 0, TAU); c.fill(); c.restore();
    c.translate(k * r * 0.5, -al - k * r); c.translate(cx, cy); c.rotate(calmo() ? 0.4 : Math.sin(performance.now() / 700) * 0.25 + k * 0.8); c.translate(-cx, -cy);
  }

  /* ---- a aura de quem carrega ---- */
  function atras(x, sc, gm) {
    const c = sc.cell, t = calmo() ? 1.3 : performance.now() / 1000; x.save();
    try { GolpeArteMais.chao(x, sc, c, t, idade); } catch (e) { console.warn(e); }
    for (const k of sc.tokens) {
      const forma = !k.carga && k.brilho && k.conds.includes('transformado'); if (!(k.carga || forma) || (k.hidden && !gm)) continue; const [cx, cy] = tokC(k, sc), r = GolpeEsp.raio(k), n = forma ? 2 : k.carga.n, cor = forma ? k.brilho : k.carga.c, sd = h1(k.id.length, k.id.charCodeAt(k.id.length - 1)) * 50;
      // o chão que racha, mais comprido a cada carga
      x.globalAlpha = 1; x.strokeStyle = 'rgba(24,18,14,0.85)'; x.lineWidth = c * 0.08; if (!forma) for (let i = 0; i < 2 + n; i++) { const a = h1(i, sd) * TAU; let X = cx + Math.cos(a) * r * 0.8, Y = cy + r * 0.5 + Math.sin(a) * r * 0.6, b = a; x.beginPath(); x.moveTo(X, Y); for (let j = 0; j < 3; j++) { b += (h1(i * 3 + j, sd) - 0.5) * 1.1; X += Math.cos(b) * r * (0.2 + n * 0.11); Y += Math.sin(b) * r * (0.2 + n * 0.11) * 0.8; x.lineTo(X, Y); } x.stroke(); }
      // as labaredas em volta, que sobem
      const N = 14 + n * 6; for (let i = 0; i < N; i++) { const q = (t * (0.9 + h1(i, sd) * 0.7) + h1(sd, i)) % 1, a = h1(i, 7 + sd) * TAU, R = r * (0.75 + n * 0.09), X = cx + Math.cos(a) * R * (1 - q * 0.35), Y = cy + r * 0.45 + Math.sin(a) * R * 0.55 - q * r * (1.1 + n * 0.45), s = c * (0.1 + n * 0.03) * (1.4 - q); quad(x, X, Y, s, q < 0.3 ? '#ffffff' : q < 0.65 ? clareia(cor, 0.45) : cor, 1); }
      anel(x, cx, cy + r * 0.4, r * (0.95 + n * 0.08 + Math.sin(t * 7) * 0.04), c * 0.07, cor, 0.9);
      if (n >= 2 && !forma) for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU + sd, R = r * (1.25 + h1(i, 4) * 0.35), al = (0.35 + 0.4 * h1(i, 8)) * n * 0.3 * r + Math.sin(t * 2.4 + i) * r * 0.12, X = cx + Math.cos(a) * R, Y = cy + r * 0.5 + Math.sin(a) * R * 0.55; quad(x, X, Y + c * 0.03, c * 0.14, '#000000', 0.3); quad(x, X, Y - al, c * (0.13 + h1(i, 1) * 0.1), i % 2 ? '#8b7a66' : '#6b5c4c', 1); }      // as pedras que flutuam
      if (n >= 4) raios(x, cx, cy, r * 1.9, n - 2, clareia(cor, 0.6), t, c * 0.06);
    }
    x.restore();
  }

  /* ---- o que passa ---- */
  function frente(x, sc) {
    const c = sc.cell, n = performance.now(); x.save(); x.imageSmoothingEnabled = false;
    try { GolpeArteCena.cima(x, sc, calmo() ? 1.3 : n / 1000, isGM()); } catch (e) { /* enfeite */ }
    for (const g of GolpeEsp.gps(sc)) try { dura(x, sc, g); } catch (e) { console.warn(e); }
    if (GolpeArteMais.frenteExtra) try { GolpeArteMais.frenteExtra(x, sc, c, calmo() ? 1.3 : n / 1000, isGM()); } catch (e) { console.warn(e); }      // (lote 503) as bombas
    for (const s of GolpeEsp.cenas) {
      const T0 = n - s.t0; if (T0 < 0) continue; const P = s.pts || [], a = GolpeEsp.T(s.a), b = GolpeEsp.T(s.b); if ((a && !mostra(a)) || (b && !mostra(b))) continue;
      try {
        if (s.g === 'pulso' && a) { const [X, Y] = tokC(a, sc), r = GolpeEsp.raio(a), u = T0 / s.ms; anel(x, X, Y, r * (0.8 + u * (1 + s.n * 0.35)), c * 0.22 * (1 - u), s.c, 1 - u * 0.5); anel(x, X, Y, r * (0.6 + u * (0.8 + s.n * 0.25)), c * 0.12 * (1 - u), '#ffffff', 1 - u); }
        else if (GolpeArteMais.passa[s.g]) GolpeArteMais.passa[s.g](x, { s, T0, P, c, a, b, sc, t: n / 1000 });
        else if (s.g === 'impacto') estouro(x, P[0][0], P[0][1], c * s.r, (T0 - (s.n ? 320 : 0)) / (s.ms - (s.n ? 320 : 0)), s.c, c, s.seed);
        else if (s.g === 'alto') { estouro(x, P[0][0], P[0][1] - (s.n ? GolpeEsp.raio(b || a) * 5 : 0), c * 1.1, (T0 - (s.n ? 350 : 220)) / 450, s.c, c, s.seed); if (!s.n && T0 > 220) for (let i = 0; i < 6; i++) { const u = (T0 - 220) / 480, X = P[0][0] + (h1(i, s.seed) - 0.5) * c; x.globalAlpha = 1; x.strokeStyle = i % 2 ? '#ffffff' : s.c; x.lineWidth = c * 0.08; x.beginPath(); x.moveTo(X, P[0][1] - u * c * 1.2); x.lineTo(X, P[0][1] - Math.min(1, u * 1.6) * c * 3); x.stroke(); } }
        else if (s.g === 'atravessar' || s.g === 'arrastar' || s.g === 'investida') {
          const [p, q] = P, ini = p[2], fim = q[2]; estouro(x, p[0], p[1], c * 1.2, (T0 - ini) / 420, s.c, c, s.seed); const u = Math.max(0, Math.min(1, (T0 - ini) / (fim - ini))), k = s.g === 'atravessar' ? 1 - Math.pow(1 - u, 1.7) : u; if (u > 0 && u < 1) riscos(x, p[0], p[1], q[0], q[1], k, c, s.c, s.seed);
          if (s.g !== 'atravessar' && u > 0) for (let i = 0; i < 10; i++) { const z = i / 10; if (z < k) poeira(x, p[0] + (q[0] - p[0]) * z, p[1] + (q[1] - p[1]) * z, (T0 - ini - z * (fim - ini)) / 600, c * 0.7, i + s.seed); }
          P.slice(2).forEach((w, i) => { estouro(x, w[0], w[1], c * 1.3, (T0 - w[2]) / 520, '#c9b28e', c, i + s.seed); poeira(x, w[0], w[1], (T0 - w[2]) / 800, c * 1.4, i + 9); }); estouro(x, q[0], q[1], c * 1.5, (T0 - fim) / 600, s.c, c, s.seed + 4);
        }
        else if (s.g === 'corte') {
          const [p, q] = P, L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L; if (T0 < 260) riscos(x, p[0], p[1], q[0], q[1], T0 / 200, c, s.c, s.seed);
          if (T0 > 170 && T0 < 1300) { const e = Math.min(1, (T0 - 170) / 250); x.globalAlpha = 1; x.fillStyle = `rgba(6,8,16,${(0.34 * e).toFixed(2)})`; const v = App.view; x.fillRect(v.x - c, v.y - c, 9000 / v.z, 9000 / v.z); quad(x, q[0] + ux * c * 0.3, q[1] - c * 0.35, c * 0.12 * (1 + Math.sin(T0 / 60)), '#ffffff', 1); x.strokeStyle = '#ffffff'; x.lineWidth = c * 0.05; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.globalAlpha = 0.35 * e; x.stroke(); }
          if (T0 >= 1300) { const u = (T0 - 1300) / 1000, w = c * 0.7 * Math.pow(1 - u, 2.2), ex = Math.min(1, u * 9), x0 = p[0] - ux * c, y0 = p[1] - uy * c, x1 = x0 + ux * (L + c * 2) * ex, y1 = y0 + uy * (L + c * 2) * ex; for (const [k, cor] of [[1, s.c], [0.5, '#ffffff']]) { x.globalAlpha = 1; x.fillStyle = cor; const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; x.beginPath(); x.moveTo(x0, y0); x.lineTo(mx - uy * w * k, my + ux * w * k); x.lineTo(x1, y1); x.lineTo(mx + uy * w * k, my - ux * w * k); x.fill(); } P.slice(2).forEach((o, i) => { const k = (T0 - 1360 - i * 90) / 420; if (k > 0 && k < 1) { x.strokeStyle = '#ffffff'; x.lineWidth = c * 0.14 * (1 - k); x.globalAlpha = 1; const a2 = Math.atan2(uy, ux) + (i % 2 ? 0.7 : -0.7), R = c * (0.5 + k * 0.6); x.beginPath(); x.moveTo(o[0] - Math.cos(a2) * R, o[1] - Math.sin(a2) * R); x.lineTo(o[0] + Math.cos(a2) * R, o[1] + Math.sin(a2) * R); x.stroke(); } }); }
        }
        else if (s.g === 'aura') { const [X, Y] = P[0], R = c * s.r; if (T0 < 380) { const u = T0 / 380; for (let i = 0; i < 20; i++) { const an = h1(i, s.seed) * TAU, d = R * (1 - u) * (0.5 + h1(s.seed, i) * 0.7); quad(x, X + Math.cos(an) * d, Y + Math.sin(an) * d, c * 0.14, i % 2 ? '#ffffff' : s.c, 1); } } else { const u = (T0 - 380) / 900; estouro(x, X, Y, R, u, s.c, c, s.seed); if (u < 1) { x.globalAlpha = 1; for (let i = 0; i < 9; i++) { const X2 = X + (h1(i, 1) - 0.5) * c * 1.4; x.fillStyle = i % 2 ? '#ffffff' : s.c; const H = c * (2.4 + h1(i, 2) * 2) * Math.sin(Math.min(1, u * 1.5) * Math.PI); if (H > 0) x.fillRect(X2, Y - H, c * 0.13, H); } } } }
        else if (s.g === 'dupla') {
          const [p1, q1, p2, q2, m] = P; riscos(x, p1[0], p1[1], q1[0], q1[1], Math.min(1.2, T0 / 300), c, s.c, 2); if (T0 > 140 && T0 < 700) riscos(x, p2[0], p2[1], q2[0], q2[1], Math.min(1.2, (T0 - 140) / 300), c, s.c2, 7);
          const u = (T0 - 420) / 700; if (u > 0 && u < 1) { estouro(x, m[0], m[1], c * 1.9, u, s.c, c, s.seed); for (const [p, q, cor] of [[p1, q1, s.c], [p2, q2, s.c2]]) { const an = Math.atan2(q[1] - p[1], q[0] - p[0]), R = c * 2.3 * Math.min(1, u * 5), w = c * 0.35 * (1 - u); for (const [k, z] of [[1, cor], [0.45, '#ffffff']]) { x.globalAlpha = 1; x.fillStyle = z; x.beginPath(); x.moveTo(m[0] - Math.cos(an) * R, m[1] - Math.sin(an) * R); x.lineTo(m[0] - Math.sin(an) * w * k, m[1] + Math.cos(an) * w * k); x.lineTo(m[0] + Math.cos(an) * R, m[1] + Math.sin(an) * R); x.lineTo(m[0] + Math.sin(an) * w * k, m[1] - Math.cos(an) * w * k); x.fill(); } } }
        }
        else if (s.g === 'feixe') {
          const [p, q] = P, t = n / 1000, w = c * (0.35 + s.n * 0.16); if (T0 < 420) { const u = T0 / 420; for (let i = 0; i < 14; i++) { const an = h1(i, s.seed) * TAU, d = c * 1.6 * (1 - u); quad(x, p[0] + Math.cos(an) * d, p[1] + Math.sin(an) * d, c * 0.13, i % 2 ? '#ffffff' : s.c, 1); } disco(x, p[0], p[1], w * u, s.c, 1); disco(x, p[0], p[1], w * u * 0.5, '#ffffff', 1); }
          else if (T0 < 1100) { const u = Math.min(1, (T0 - 420) / 180), f = T0 > 950 ? 1 - (T0 - 950) / 150 : 1; feixe(x, p[0], p[1], p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, w * 1.5 * f, s.c, t, 3); } estouro(x, q[0], q[1], c * s.r, (T0 - 600) / 850, s.c, c, s.seed);
        }
      } catch (e) { console.warn(e); }
    }
    x.restore();
  }
  return { frente, atras, noToken, h1, quad, disco, anel, feixe, clareia, raios, estouro, riscos, poeira, bola, calmo };
})();
