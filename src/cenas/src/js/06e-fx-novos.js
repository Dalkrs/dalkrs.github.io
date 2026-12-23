/* ---------------------------------------------------------------
   6e. AS ZONAS E AS AURAS DO LOTE 426
   Mente e sonho, Sangue e morte, Magitec, Céu e natureza: 21 zonas de chão, com a condição sugerida (sug) — quem aplica
   é o mestre. E as auras no personagem (corpo: true): o mesmo efeito, preso a um token, sem pintar o chão e sem borda;
   duram, mudam de cor e crescem como qualquer zona. Tudo sai em pontos (o quadro de pixel da cena).
   --------------------------------------------------------------- */
(() => {
  const { hsh, blob } = FX;
  const cnt = (g, per, min, max, pow) => clamp(Math.round(g.area * per * pow), min, max);
  const lw = (g, k) => Math.max(0.8, g.cell * k);
  const pt = (g, i, k = 0) => g.sample(hsh(i, 1 + k, g.seed), hsh(i, 2 + k, g.seed));
  // o mesmo, bem espalhado (para poucas peças: os nós, os canos, as mãos): i de n
  const pe = (g, i, n) => g.sample((i + 0.5) / n, (i * 0.618034 + hsh(1, 2, g.seed)) % 1);
  const TAU2 = Math.PI * 2;
  // um quadradinho (o ponto do pixel), e um risco
  const q = (c, x, y, s, cor, a) => { if (a <= 0.02) return; c.globalAlpha = Math.min(1, a); c.fillStyle = cor; c.fillRect(x - s / 2, y - s / 2, s, s); };
  const risco = (c, pts, cor, w, a) => { c.globalAlpha = Math.min(1, Math.max(0, a)); c.strokeStyle = cor; c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
  const raioQuebrado = (x0, y0, x1, y1, n, amp, sem) => { const o = []; for (let i = 0; i <= n; i++) { const k = i / n, d = i && i < n ? (hsh(i, 7, sem) - 0.5) * 2 * amp : 0, L = Math.hypot(x1 - x0, y1 - y0) || 1; o.push([x0 + (x1 - x0) * k - (y1 - y0) / L * d, y0 + (y1 - y0) * k + (x1 - x0) / L * d]); } return o; };
  // uma roda dentada
  const roda = (c, x, y, r, dentes, rot, cor, a) => { c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha = a; c.fillStyle = cor; c.beginPath(); for (let i = 0; i < dentes * 2; i++) { const a0 = i / dentes / 2 * TAU2, a1 = (i + 1) / dentes / 2 * TAU2, rr = i % 2 ? r * 0.78 : r; c.lineTo(Math.cos(a0) * rr, Math.sin(a0) * rr); c.lineTo(Math.cos(a1) * rr, Math.sin(a1) * rr); } c.closePath(); c.moveTo(r * 0.34, 0); c.arc(0, 0, r * 0.34, 0, TAU2, true); c.fill(); c.restore(); };
  // um olho que abre, olha e pisca
  const olho = (c, x, y, s, ab, dx, dy, iris, a) => { if (ab < 0.06) { q(c, x, y, s * 0.3, iris, a * 0.5); return; } c.globalAlpha = a; c.fillStyle = '#f4ecdc'; c.beginPath(); c.ellipse(x, y, s, s * 0.6 * ab, 0, 0, TAU2); c.fill(); c.fillStyle = iris; c.beginPath(); c.ellipse(x + dx * s * 0.35, y + dy * s * 0.15, s * 0.42, s * 0.42 * Math.min(1, ab * 1.2), 0, 0, TAU2); c.fill(); c.fillStyle = '#0a0610'; c.beginPath(); c.ellipse(x + dx * s * 0.4, y + dy * s * 0.18, s * 0.17, s * 0.3 * ab, 0, 0, TAU2); c.fill(); };
  const ave = (c, x, y, s, bate, vira, cor, a) => { c.save(); c.translate(x, y); c.scale(vira, 1); c.globalAlpha = a; c.fillStyle = cor; c.beginPath(); c.moveTo(-s, -s * bate); c.lineTo(-s * 0.15, -s * 0.05); c.lineTo(0, -s * 0.22); c.lineTo(s * 0.25, -s * 0.05); c.lineTo(s, -s * bate); c.lineTo(s * 0.2, s * 0.25); c.lineTo(-s * 0.2, s * 0.25); c.closePath(); c.fill(); c.restore(); };
  const caveira = (c, x, y, s, a, osso = '#e8dcc0') => { c.globalAlpha = a; c.fillStyle = osso; c.beginPath(); c.arc(x, y - s * 0.1, s * 0.5, 0, TAU2); c.fill(); c.fillRect(x - s * 0.26, y + s * 0.2, s * 0.52, s * 0.32); c.fillStyle = '#1a1210'; c.fillRect(x - s * 0.3, y - s * 0.16, s * 0.22, s * 0.24); c.fillRect(x + s * 0.08, y - s * 0.16, s * 0.22, s * 0.24); c.fillRect(x - s * 0.04, y + s * 0.14, s * 0.08, s * 0.1); };

  const zonas = {
    /* ---------- Mente e sonho ---------- */
    sonho: {
      n: 'Sonho', tint: '#2a2560', base: 0.36, edge: '#b8a8ff', glow: true, g: 'mente', sug: 'sonolento',
      draw(c, g, t, pow) {
        const n = cnt(g, 0.9, 3, 26, pow);
        for (let i = 0; i < n; i++) { const [x, y] = pt(g, i), dx = Math.sin(t * 0.2 + i) * g.cell * 0.4, s = g.cell * (0.45 + hsh(i, 3, g.seed) * 0.4); for (const [a, b, k] of [[-0.5, 0.05, 0.6], [0, -0.12, 0.8], [0.5, 0.05, 0.6]]) blob(c, x + dx + a * s, y + b * s, s * k, '#cfc4ff', 0.3 * pow); }
        const m = cnt(g, 2.6, 5, 50, pow);
        for (let i = 0; i < m; i++) { const [x, y] = pt(g, i, 4), p = 0.5 + 0.5 * Math.sin(t * (0.8 + hsh(i, 9, g.seed)) + i * 2), s = g.cell * 0.09; q(c, x, y, s, '#fff6c8', p * pow); if (i % 3 === 0) { q(c, x - s, y, s * 0.7, '#fff6c8', p * 0.6 * pow); q(c, x + s, y, s * 0.7, '#fff6c8', p * 0.6 * pow); q(c, x, y - s, s * 0.7, '#fff6c8', p * 0.6 * pow); q(c, x, y + s, s * 0.7, '#fff6c8', p * 0.6 * pow); } }
        // os "Z" que sobem
        const z = cnt(g, 0.35, 2, 10, pow);
        for (let i = 0; i < z; i++) { const ph = (t * 0.18 + hsh(i, 5, g.seed)) % 1, ci = Math.floor(t * 0.18 + hsh(i, 5, g.seed)), [x, y] = g.sample(hsh(i + ci * 7, 6, g.seed), hsh(i + ci * 7, 8, g.seed)), s = g.cell * (0.14 + ph * 0.16), X = x + Math.sin(ph * 6 + i) * g.cell * 0.15, Y = y - ph * g.cell; risco(c, [[X - s, Y - s], [X + s, Y - s], [X - s, Y + s], [X + s, Y + s]], '#e8e0ff', lw(g, 0.09), Math.sin(ph * Math.PI) * pow); }
      },
    },
    pesadelo: {
      n: 'Pesadelo', tint: '#14060f', base: 0.6, edge: '#a8203a', g: 'mente', sug: 'medo',
      draw(c, g, t, pow) {
        const n = cnt(g, 1.6, 5, 40, pow);
        for (let i = 0; i < n; i++) { const [x, y] = pt(g, i), a = t * 0.3 + i; blob(c, x + Math.cos(a) * g.cell * 0.3, y + Math.sin(a * 1.3) * g.cell * 0.2, g.cell * 0.9, i % 3 ? '#050208' : '#3a0a1c', 0.5 * pow); }
        // as mãos compridas que se esticam da borda para o meio
        const m = clamp(Math.round(g.area * 0.35), 4, 14);
        for (let i = 0; i < m; i++) {
          const [x, y] = pe(g, i, m), a = Math.atan2(g.cy - y, g.cx - x), L = g.cell * (0.5 + 0.5 * (0.5 + 0.5 * Math.sin(t * 0.9 + i * 1.7)));
          const px = x + Math.cos(a) * L, py = y + Math.sin(a) * L; risco(c, [[x, y], [x + Math.cos(a + 0.3) * L * 0.5, y + Math.sin(a + 0.3) * L * 0.5], [px, py]], '#0a0408', lw(g, 0.15), 0.95 * pow);
          for (const d of [-0.7, -0.25, 0.25, 0.7]) risco(c, [[px, py], [px + Math.cos(a + d) * g.cell * 0.26, py + Math.sin(a + d) * g.cell * 0.26]], '#0a0408', lw(g, 0.06), 0.95 * pow);
        }
        // olhos vermelhos aos pares
        const o = clamp(Math.round(g.area * 0.4), 2, 14);
        for (let i = 0; i < o; i++) { const [x, y] = pt(g, i, 11), p = Math.max(0, Math.sin(t * 0.7 + i * 2.3)); for (const d of [-1, 1]) { q(c, x + d * g.cell * 0.11, y, g.cell * 0.12, '#ff2a3a', p * pow); q(c, x + d * g.cell * 0.11, y, g.cell * 0.05, '#ffd0a0', p * pow); } }
      },
    },
    hipnose: {
      n: 'Hipnose', tint: '#3a1450', base: 0.34, edge: '#f08ae8', glow: true, g: 'mente', sug: 'enfeiticado',
      draw(c, g, t, pow) {
        const R = Math.max(g.R, g.hw || 0, g.hh || 0) * 1.25;
        c.save(); c.translate(g.cx, g.cy); c.rotate(-t * 0.9);
        for (let b = 0; b < 2; b++) {
          c.fillStyle = b ? '#7a2a9a' : '#f4c8f0'; c.globalAlpha = (b ? 0.6 : 0.7) * pow; c.beginPath();
          const n = 60, vol = 2.6, esp = 0.9;
          for (let i = 0; i <= n; i++) { const k = i / n, a = k * vol * TAU2 + b * Math.PI; c.lineTo(Math.cos(a) * R * k, Math.sin(a) * R * k); }
          for (let i = n; i >= 0; i--) { const k = i / n, a = k * vol * TAU2 + b * Math.PI + esp; c.lineTo(Math.cos(a) * R * k, Math.sin(a) * R * k); }
          c.closePath(); c.fill();
        }
        c.restore();
        const p = 0.5 + 0.5 * Math.sin(t * 2); blob(c, g.cx, g.cy, g.cell * (0.5 + p * 0.2), '#ffffff', 0.7 * pow);
      },
    },
    ilusao: {
      n: 'Ilusão', tint: '#1c4a58', base: 0.3, edge: '#7ff0e0', glow: true, g: 'mente', sug: 'confuso',
      draw(c, g, t, pow) {
        // o chão ondula: linhas que tremem, cada uma de uma cor
        const H = Math.max(g.R, g.hh || 0) * 1.3, passo = g.cell * 0.36, cores = ['#7ff0e0', '#f0a8e8', '#a8c8ff'];
        let i = 0;
        for (let y = -H; y <= H; y += passo, i++) { const l = []; for (let x = -H; x <= H; x += g.cell * 0.25) l.push([g.cx + x, g.cy + y + Math.sin(x / g.cell * 1.7 + t * 1.8 + i * 0.7) * g.cell * 0.17]); risco(c, l, cores[i % 3], lw(g, 0.07), (0.35 + 0.25 * Math.sin(t * 1.3 + i)) * pow); }
        // espelhos partidos que aparecem e somem
        const n = cnt(g, 0.9, 3, 22, pow);
        for (let k = 0; k < n; k++) { const f = t * 0.35 + hsh(k, 5, g.seed), ph = f % 1, ci = Math.floor(f), [x, y] = g.sample(hsh(k + ci * 5, 1, g.seed), hsh(k + ci * 5, 2, g.seed)), s = g.cell * (0.18 + hsh(k, 3, g.seed) * 0.2), a = hsh(k + ci, 4, g.seed) * 3; c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha = Math.sin(ph * Math.PI) * 0.8 * pow; c.fillStyle = '#e0fff8'; c.beginPath(); c.moveTo(-s, -s * 0.4); c.lineTo(s * 0.5, -s); c.lineTo(s, s * 0.5); c.lineTo(-s * 0.3, s); c.closePath(); c.fill(); c.fillStyle = '#4a9aa8'; c.fillRect(-s * 0.3, -s * 0.5, s * 0.25, s); c.restore(); }
      },
    },
    olhos: {
      n: 'Olhos que observam', tint: '#1a0c26', base: 0.55, edge: '#c88ae8', g: 'mente', sug: 'medo',
      draw(c, g, t, pow) {
        const n = cnt(g, 1.3, 4, 34, pow), iris = ['#d83a4a', '#e8b83a', '#8a4ad8', '#3aa88a'];
        for (let i = 0; i < n; i++) blob(c, ...pe(g, i, n), g.cell * 0.6, '#0c0414', 0.6 * pow);
        const olhar = [Math.sin(t * 0.5), Math.cos(t * 0.37)];
        for (let i = 0; i < n; i++) { const [x, y] = pe(g, i, n), f = t * 0.25 + hsh(i, 4, g.seed) * 5, k = f % 1, ab = Math.min(1, Math.min(k, 1 - k) * 7) * (Math.sin(f * 11) > 0.96 ? 0.1 : 1); olho(c, x, y, g.cell * (0.18 + hsh(i, 5, g.seed) * 0.2), ab, olhar[0], olhar[1], iris[i % 4], pow); }
      },
    },
    /* ---------- Sangue e morte ---------- */
    pocaSangue: {
      n: 'Poça de sangue', tint: '#5a0a12', base: 0.62, edge: '#c8283a', g: 'morte', sug: 'sangria',
      draw(c, g, t, pow) {
        const n = cnt(g, 1.4, 4, 36, pow);
        for (let i = 0; i < n; i++) blob(c, ...pt(g, i), g.cell * (0.5 + hsh(i, 3, g.seed) * 0.4), i % 2 ? '#8a0f1c' : '#3a0408', 0.55 * pow);
        // os círculos na superfície e o brilho
        const m = cnt(g, 0.5, 2, 14, pow);
        for (let i = 0; i < m; i++) { const f = t * 0.4 + hsh(i, 4, g.seed), ph = f % 1, ci = Math.floor(f), [x, y] = g.sample(hsh(i + ci * 3, 5, g.seed), hsh(i + ci * 3, 6, g.seed)); c.globalAlpha = (1 - ph) * 0.8 * pow; c.strokeStyle = '#ff6a78'; c.lineWidth = lw(g, 0.05); c.beginPath(); c.ellipse(x, y, g.cell * ph * 0.6, g.cell * ph * 0.34, 0, 0, TAU2); c.stroke(); if (ph < 0.25) q(c, x, y - (0.25 - ph) * g.cell * 3, g.cell * 0.1, '#ff3a4a', pow); }
        for (let i = 0; i < n; i++) { const [x, y] = pt(g, i, 8); c.globalAlpha = (0.35 + 0.25 * Math.sin(t + i)) * pow; c.fillStyle = '#ff9aa4'; c.fillRect(x, y, g.cell * 0.22, g.cell * 0.05); }
      },
    },
    carneViva: {
      n: 'Carne viva', tint: '#6a2028', base: 0.7, edge: '#e87a7a', g: 'morte', sug: 'agarrado',
      draw(c, g, t, pow) {
        const bate = Math.pow(Math.max(0, Math.sin(t * 2.4)), 6), n = cnt(g, 2, 6, 48, pow);
        for (let i = 0; i < n; i++) blob(c, ...pt(g, i), g.cell * (0.38 + hsh(i, 3, g.seed) * 0.3 + bate * 0.08), ['#a83a44', '#c85a5a', '#7a1c28'][i % 3], 0.75 * pow);
        // as veias que pulsam a partir do meio
        const v = clamp(Math.round(4 + g.area * 0.25), 5, 16);
        for (let i = 0; i < v; i++) { const a = i / v * TAU2 + hsh(i, 5, g.seed), L = Math.max(g.R, g.cell); risco(c, raioQuebrado(g.cx, g.cy, g.cx + Math.cos(a) * L, g.cy + Math.sin(a) * L, 7, g.cell * 0.22, g.seed + i), i % 2 ? '#5a0f3a' : '#4a0a18', lw(g, 0.08 + bate * 0.07), 0.9 * pow); }
        // bocas com dentes
        const b = cnt(g, 0.3, 1, 9, pow);
        for (let i = 0; i < b; i++) { const [x, y] = pt(g, i, 9), ab = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.1 + i * 2)), s = g.cell * 0.32; c.globalAlpha = pow; c.fillStyle = '#1c0408'; c.beginPath(); c.ellipse(x, y, s, s * 0.6 * ab, 0, 0, TAU2); c.fill(); c.fillStyle = '#f4e8d0'; for (let k = -2; k <= 2; k++) { const xx = x + k * s * 0.34, h = s * 0.6 * ab * Math.sqrt(Math.max(0, 1 - (k * 0.34) ** 2)); c.fillRect(xx - s * 0.1, y - h, s * 0.2, h * 0.5); c.fillRect(xx - s * 0.1, y + h * 0.5, s * 0.2, h * 0.5); } }
      },
    },
    ossario: {
      n: 'Ossário', tint: '#2a241c', base: 0.55, edge: '#d8ccaa', g: 'morte', sug: 'lento',
      draw(c, g, t, pow) {
        const n = cnt(g, 3.4, 8, 90, pow);
        for (let i = 0; i < n; i++) {
          const [x, y] = pt(g, i), s = g.cell * (0.2 + hsh(i, 3, g.seed) * 0.12), a = hsh(i, 4, g.seed) * TAU2, treme = Math.sin(t * 9 + i * 5) > 0.97 ? g.cell * 0.04 : 0;
          if (i % 4 === 0) { caveira(c, x + treme, y, s * 1.7, 0.95 * pow, i % 8 ? '#e8dcc0' : '#cfc09a'); const p = Math.max(0, Math.sin(t * 0.8 + i)); q(c, x - s * 0.32, y - s * 0.07, s * 0.2, '#7aff9a', p * 0.9 * pow); q(c, x + s * 0.32, y - s * 0.07, s * 0.2, '#7aff9a', p * 0.9 * pow); continue; }
          c.save(); c.translate(x + treme, y); c.rotate(a); c.globalAlpha = 0.95 * pow; c.fillStyle = i % 3 ? '#d8ccaa' : '#b8a884'; c.fillRect(-s, -s * 0.17, s * 2, s * 0.34); for (const d of [-1, 1]) { c.fillRect(d * s - s * 0.2, -s * 0.36, s * 0.4, s * 0.32); c.fillRect(d * s - s * 0.2, s * 0.04, s * 0.4, s * 0.32); } c.restore();
        }
      },
    },
    maosTumulo: {
      n: 'Mãos do túmulo', tint: '#1e2418', base: 0.5, edge: '#8ab07a', g: 'morte', sug: 'agarrado',
      draw(c, g, t, pow) {
        const n = cnt(g, 1.5, 4, 38, pow);
        for (let i = 0; i < n; i++) blob(c, ...pt(g, i, 5), g.cell * 0.5, i % 2 ? '#3a3020' : '#141a10', 0.55 * pow);
        const l = []; for (let i = 0; i < n; i++) l.push([...pe(g, i, n), i]); l.sort((a, b) => a[1] - b[1]);
        for (const [x, y, i] of l) {
          const sobe = Math.min(1, Math.max(0, 0.5 + 0.9 * Math.sin(t * 0.8 + i * 1.9))), h = g.cell * (0.35 + 0.35 * hsh(i, 4, g.seed)) * sobe, inc = Math.sin(t * 1.6 + i) * 0.25, pele = i % 3 ? '#8aa07a' : '#b8c0a0', w = g.cell * 0.15;
          c.globalAlpha = 0.9 * pow; c.fillStyle = '#0c0f08'; c.beginPath(); c.ellipse(x, y, w * 1.9, w * 0.9, 0, 0, TAU2); c.fill();
          if (sobe < 0.08) continue;
          c.save(); c.translate(x, y); c.rotate(inc); c.fillStyle = pele; c.fillRect(-w / 2, -h, w, h); c.fillRect(-w * 0.8, -h - w * 0.8, w * 1.6, w);
          const f = 0.6 + 0.4 * Math.sin(t * 3 + i * 2); for (let k = -1.5; k <= 1.5; k++) { c.fillRect(k * w * 0.5 - w * 0.16, -h - w * (1 + f * (1.1 - Math.abs(k) * 0.18)), w * 0.32, w * f * 1.2); } c.fillStyle = '#4a5a3e'; c.fillRect(-w / 2, -h, w * 0.3, h); c.restore();
        }
      },
    },
    corvos: {
      n: 'Enxame de corvos', tint: '#12141c', base: 0.38, edge: '#6a7494', g: 'morte', sug: 'cego',
      draw(c, g, t, pow) {
        const n = cnt(g, 1.9, 7, 46, pow), W = g.hw || g.R, H = g.hh || g.R;
        for (let i = 0; i < n; i++) { const [x, y] = pt(g, i), ph = (t * 0.25 + hsh(i, 4, g.seed)) % 1; c.save(); c.translate(x, y + ph * g.cell); c.rotate(t + i); c.globalAlpha = Math.sin(ph * Math.PI) * 0.8 * pow; c.fillStyle = '#05060a'; c.fillRect(-g.cell * 0.12, -g.cell * 0.03, g.cell * 0.24, g.cell * 0.06); c.restore(); }
        for (let i = 0; i < n; i++) { const v = 0.6 + hsh(i, 5, g.seed) * 0.7, a = t * v * (i % 2 ? 1 : -1) + hsh(i, 6, g.seed) * TAU2, rr = 0.25 + 0.7 * hsh(i, 7, g.seed), x = g.cx + Math.cos(a) * W * rr, y = g.cy + Math.sin(a) * H * rr + Math.sin(t * 2 + i) * g.cell * 0.12, s = g.cell * (0.34 + hsh(i, 8, g.seed) * 0.2); ave(c, x, y, s, 0.2 + 0.6 * Math.sin(t * 11 + i * 3), i % 2 ? -1 : 1, i % 4 ? '#0b0d16' : '#39415e', 0.96 * pow); q(c, x + (i % 2 ? -1 : 1) * s * 0.06, y - s * 0.08, s * 0.14, '#ff4a3a', 0.9 * pow); }
      },
    },
    /* ---------- Magitec ---------- */
    campoEletrico: {
      n: 'Campo elétrico', tint: '#0c2a3a', base: 0.4, edge: '#5ae8ff', glow: true, g: 'magitec', sug: 'eletrizado',
      draw(c, g, t, pow) {
        // os nós de metal e os arcos entre eles
        const n = clamp(Math.round(4 + g.area * 0.5), 5, 20), nos = []; for (let i = 0; i < n; i++) nos.push(pe(g, i, n));
        const tick = Math.floor(t * 9);
        for (let i = 0; i < n; i++) { let m = null, d = 1e9; for (let j = 0; j < n; j++) { if (j === i) continue; const k = Math.hypot(nos[i][0] - nos[j][0], nos[i][1] - nos[j][1]) * (0.7 + hsh(j, tick + i, g.seed)); if (k < d) { d = k; m = nos[j]; } } if (!m || hsh(i, tick, g.seed) < 0.15) continue; const l = raioQuebrado(...nos[i], ...m, 6, g.cell * 0.2, tick + i * 3); risco(c, l, '#2a9ae8', lw(g, 0.14), 0.55 * pow); risco(c, l, '#e0fbff', lw(g, 0.05), pow); }
        for (const [x, y] of nos) { c.globalAlpha = pow; c.fillStyle = '#3a4450'; c.fillRect(x - g.cell * 0.13, y - g.cell * 0.13, g.cell * 0.26, g.cell * 0.26); q(c, x, y, g.cell * 0.13, '#8af4ff', pow); blob(c, x, y, g.cell * 0.4, '#5ae8ff', (0.3 + 0.2 * Math.sin(t * 7 + x)) * pow); }
      },
    },
    vapor: {
      n: 'Vapor', tint: '#8a8078', base: 0.3, edge: '#e8dcc8', g: 'magitec', sug: 'cego',
      draw(c, g, t, pow) {
        const n = clamp(Math.round(2 + g.area * 0.4), 3, 16);
        for (let i = 0; i < n; i++) { const [x, y] = pe(g, i, n), s = g.cell * 0.2; c.globalAlpha = pow; c.fillStyle = '#5a4a38'; c.fillRect(x - s, y - s * 0.6, s * 2, s * 1.2); c.fillStyle = '#b8874a'; c.fillRect(x - s * 0.8, y - s * 0.45, s * 1.6, s * 0.3); c.fillStyle = '#14100c'; c.fillRect(x - s * 0.6, y, s * 1.2, s * 0.3); }
        for (let i = 0; i < n; i++) { const [x, y] = pe(g, i, n), jato = 0.55 + 0.45 * Math.sin(t * 0.9 + i * 2); for (let k = 0; k < 9; k++) { const ph = (t * 0.7 + k / 9) % 1; blob(c, x + Math.sin(ph * 5 + i + k) * g.cell * 0.3 * ph, y - ph * g.cell * 1.5 * jato, g.cell * (0.24 + ph * 0.7), k % 2 ? '#ffffff' : '#d8d0c8', (1 - ph) * 0.85 * jato * pow); } }
      },
    },
    engrenagens: {
      n: 'Engrenagens', tint: '#2e2418', base: 0.62, edge: '#e0a850', g: 'magitec', sug: 'preso',
      draw(c, g, t, pow) {
        const passo = g.cell * 1.02, W = Math.max(g.R, g.hw || 0, g.hh || 0) * 1.1, cor = ['#b8803a', '#8a8a92', '#7a5a34', '#c8a860'];
        let i = 0;
        for (let y = -W; y <= W; y += passo * 0.9) for (let x = -W; x <= W; x += passo, i++) { const X = g.cx + x + (Math.round(y / passo) % 2 ? passo / 2 : 0), Y = g.cy + y, r = g.cell * (0.42 + hsh(i, 3, 5) * 0.2); roda(c, X + g.cell * 0.05, Y + g.cell * 0.07, r, 8, t * 0.7 * (i % 2 ? 1 : -1), '#120c06', 0.6 * pow); roda(c, X, Y, r, 8, t * 0.7 * (i % 2 ? 1 : -1), cor[i % 4], 0.96 * pow); q(c, X, Y, r * 0.3, '#3a2c1a', pow); }
        const n = cnt(g, 0.8, 2, 16, pow); for (let k = 0; k < n; k++) { const f = t * 1.3 + hsh(k, 4, g.seed), ph = f % 1, [x, y] = g.sample(hsh(k + Math.floor(f) * 3, 1, g.seed), hsh(k + Math.floor(f) * 3, 2, g.seed)); q(c, x + ph * g.cell * 0.4, y - Math.sin(ph * 3) * g.cell * 0.4, g.cell * 0.08, '#ffe08a', (1 - ph) * pow); }
      },
    },
    laser: {
      n: 'Grade de laser', tint: '#1a0a10', base: 0.34, edge: '#ff3a4a', glow: true, g: 'magitec', sug: 'fogo',
      draw(c, g, t, pow) {
        const W = Math.max(g.R, g.hw || 0, g.hh || 0) * 1.3, passo = g.cell * 0.9;
        c.save(); c.translate(g.cx, g.cy); c.rotate(g.dir || 0);
        for (const eixo of [0, 1]) { const anda = Math.sin(t * 0.5 + eixo * 1.6) * passo * 0.5; for (let k = -Math.ceil(W / passo); k <= Math.ceil(W / passo); k++) { const v = k * passo + anda, l = eixo ? [[-W, v], [W, v]] : [[v, -W], [v, W]], p = 0.75 + 0.25 * Math.sin(t * 14 + k * 2); risco(c, l, '#ff2a3a', lw(g, 0.17), 0.35 * p * pow); risco(c, l, '#ffd0d0', lw(g, 0.05), p * pow); } }
        c.restore();
        const n = cnt(g, 0.7, 2, 14, pow); for (let i = 0; i < n; i++) { const [x, y] = pt(g, i), ph = (t * 0.6 + hsh(i, 3, g.seed)) % 1; blob(c, x, y - ph * g.cell * 0.5, g.cell * 0.2 * (1 + ph), '#8a5a5a', (1 - ph) * 0.35 * pow); }
      },
    },
    magnetico: {
      n: 'Campo magnético', tint: '#1a2040', base: 0.38, edge: '#8aa0ff', glow: true, g: 'magitec', sug: 'lento',
      draw(c, g, t, pow) {
        const R = Math.max(g.R, g.hw || 0, g.hh || 0), a0 = g.dir || 0;
        c.save(); c.translate(g.cx, g.cy); c.rotate(a0);
        // as linhas de força, de um polo ao outro
        for (let k = 1; k <= 5; k++) for (const s of [-1, 1]) { const l = []; for (let i = 0; i <= 18; i++) { const u = i / 18 * Math.PI; l.push([-Math.cos(u) * R * 0.34 * (1 + k * 0.11), s * Math.sin(u) * R * 0.2 * k]); } risco(c, l, k % 2 ? '#8aa0ff' : '#5a70d8', lw(g, 0.05), 0.6 * pow); const u = ((t * 0.45 + k * 0.19) % 1) * Math.PI; blob(c, -Math.cos(u) * R * 0.34 * (1 + k * 0.11), s * Math.sin(u) * R * 0.2 * k, g.cell * 0.16, '#e0e8ff', 0.9 * pow); }
        const s = Math.min(g.cell * 0.45, R * 0.3); for (const [d, cor] of [[-1, '#e0404a'], [1, '#4a70f0']]) { c.globalAlpha = pow; c.fillStyle = cor; c.fillRect(d * R * 0.34 - s / 2, -s / 2, s, s); c.fillStyle = '#ffffff'; c.fillRect(d * R * 0.34 - s * 0.25, -s * 0.07, s * 0.5, s * 0.14); if (d < 0) c.fillRect(d * R * 0.34 - s * 0.07, -s * 0.25, s * 0.14, s * 0.5); }
        c.restore();
        const n = cnt(g, 2.4, 6, 50, pow); for (let i = 0; i < n; i++) { const [x, y] = pt(g, i, 4), a = Math.atan2(y - g.cy, x - g.cx) * 2 - a0 + Math.sin(t * 5 + i) * 0.12; c.save(); c.translate(x, y - Math.abs(Math.sin(t + i)) * g.cell * 0.12); c.rotate(a); c.globalAlpha = 0.9 * pow; c.fillStyle = i % 2 ? '#a8b0c0' : '#6a7488'; c.fillRect(-g.cell * 0.11, -g.cell * 0.03, g.cell * 0.22, g.cell * 0.06); c.restore(); }
      },
    },
    /* ---------- Céu e natureza ---------- */
    aurora: {
      n: 'Aurora', tint: '#0c2438', base: 0.36, edge: '#7affc0', glow: true, g: 'ceu', sug: 'regen',
      draw(c, g, t, pow) {
        const W = Math.max(g.R, g.hw || 0) * 1.1, H = Math.max(g.R, g.hh || 0), cor = ['#4affa8', '#5ad0ff', '#c07aff', '#7affc0'];
        for (let f = 0; f < 4; f++) { const y0 = g.cy - H * 0.55 + f * H * 0.42, n = Math.max(12, Math.round(W * 2 / (g.cell * 0.17))); for (let i = 0; i <= n; i++) { const x = g.cx - W + i / n * W * 2, on = Math.sin(i * 0.22 + t * 0.7 + f * 2) + 0.6 * Math.sin(i * 0.09 - t * 0.4 + f), y = y0 + on * g.cell * 0.3, h = g.cell * (0.75 + 0.35 * Math.sin(i * 0.5 + t * 1.2 + f)), br = 0.5 + 0.5 * Math.sin(i * 0.31 - t * 0.9 + f * 1.4); for (let k = 0; k < 4; k++) { c.globalAlpha = (0.55 - k * 0.12) * br * pow; c.fillStyle = cor[(f + (k > 1 ? 1 : 0)) % 4]; c.fillRect(x, y - h * (k + 1) / 4, g.cell * 0.16, h / 4 + 1); } } }
        const n = cnt(g, 1.6, 4, 34, pow); for (let i = 0; i < n; i++) q(c, ...pt(g, i, 7), g.cell * 0.06, '#ffffff', (0.4 + 0.6 * Math.sin(t * 2 + i)) * pow);
      },
    },
    eclipse: {
      n: 'Eclipse', tint: '#0a0610', base: 0.66, edge: '#ffb04a', glow: true, g: 'ceu', sug: 'medo',
      draw(c, g, t, pow) {
        const r = clamp(g.inR * 0.42, g.cell * 0.3, g.cell * 3), p = 0.5 + 0.5 * Math.sin(t * 1.1);
        for (let i = 0; i < 5; i++) blob(c, g.cx, g.cy, r * (3.2 - i * 0.45), ['#3a1420', '#7a2a1a', '#c8501a', '#ff9a2a', '#ffe08a'][i], (0.35 + 0.1 * p) * pow);
        c.save(); c.translate(g.cx, g.cy); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU2 + t * 0.12, L = r * (1.5 + 0.55 * Math.sin(t * 1.6 + i * 2.1)); c.globalAlpha = 0.85 * pow; c.fillStyle = i % 2 ? '#ffd070' : '#ff8a2a'; c.beginPath(); c.moveTo(Math.cos(a - 0.12) * r, Math.sin(a - 0.12) * r); c.lineTo(Math.cos(a) * L, Math.sin(a) * L); c.lineTo(Math.cos(a + 0.12) * r, Math.sin(a + 0.12) * r); c.fill(); }
        c.globalAlpha = pow; c.fillStyle = '#ffe8b0'; c.beginPath(); c.arc(0, 0, r * 1.05, 0, TAU2); c.fill(); c.fillStyle = '#060308'; c.beginPath(); c.arc(r * 0.04, 0, r, 0, TAU2); c.fill(); c.restore();
        const n = cnt(g, 2, 5, 44, pow); for (let i = 0; i < n; i++) { const [x, y] = pt(g, i, 5), ph = (t * 0.2 + hsh(i, 8, g.seed)) % 1; q(c, x, y - ph * g.cell * 0.7, g.cell * 0.07, i % 3 ? '#ff9a3a' : '#2a1020', Math.sin(ph * Math.PI) * pow); }
      },
    },
    meteoros: {
      n: 'Chuva de meteoros', tint: '#2a1420', base: 0.4, edge: '#ff9a5a', glow: true, g: 'ceu', sug: 'fogo',
      draw(c, g, t, pow) {
        const n = cnt(g, 0.75, 3, 20, pow);
        for (let i = 0; i < n; i++) { const [x, y] = pe(g, i, n); blob(c, x, y, g.cell * 0.4, '#140a08', 0.7 * pow); blob(c, x, y, g.cell * 0.18, '#ff6a2a', (0.4 + 0.3 * Math.sin(t * 3 + i)) * pow); }
        for (let i = 0; i < n; i++) {
          const f = t * 0.55 + hsh(i, 3, g.seed), ph = f % 1, ci = Math.floor(f), [x, y] = g.sample(hsh(i + ci * 7, 1, g.seed), hsh(i + ci * 7, 2, g.seed));
          if (ph < 0.45) { const k = 1 - ph / 0.45, X = x + k * g.cell * 2.2, Y = y - k * g.cell * 3.4; c.globalAlpha = 0.35 * (1 - k) * pow; c.fillStyle = '#000000'; c.beginPath(); c.ellipse(x, y, g.cell * 0.24, g.cell * 0.13, 0, 0, TAU2); c.fill(); for (let j = 7; j >= 0; j--) blob(c, X + j * g.cell * 0.11, Y - j * g.cell * 0.17, g.cell * (0.26 - j * 0.022), j ? (j < 3 ? '#ffd070' : j < 5 ? '#ff7a2a' : '#8a3a4a') : '#ffffff', (0.95 - j * 0.09) * pow); q(c, X, Y, g.cell * 0.2, '#5a3a30', pow); q(c, X - g.cell * 0.03, Y - g.cell * 0.03, g.cell * 0.1, '#ffe8c0', pow); }
          else { const k = (ph - 0.45) / 0.55; blob(c, x, y, g.cell * (0.4 + k * 0.6), '#ffb04a', (1 - k) * 0.85 * pow); for (let j = 0; j < 7; j++) { const a = j / 7 * TAU2 + i; q(c, x + Math.cos(a) * g.cell * k * 0.8, y + Math.sin(a) * g.cell * k * 0.5 - Math.sin(k * 3.1) * g.cell * 0.25, g.cell * 0.1, j % 2 ? '#ffe08a' : '#6a4a40', (1 - k) * pow); } }
        }
      },
    },
    geiser: {
      n: 'Gêiser', tint: '#2a5a6a', base: 0.44, edge: '#b8f0ff', g: 'ceu', sug: 'molhado',
      draw(c, g, t, pow) {
        const n = clamp(Math.round(1 + g.area * 0.22), 2, 12);
        for (let i = 0; i < n * 2; i++) blob(c, ...pt(g, i, 5), g.cell * 0.55, i % 2 ? '#4aa8b8' : '#d8c49a', 0.45 * pow);
        const l = []; for (let i = 0; i < n; i++) l.push([...pe(g, i, n), i]); l.sort((a, b) => a[1] - b[1]);
        for (const [x, y, i] of l) {
          const f = (t * 0.4 + hsh(i, 4, g.seed)) % 1, sobe = f < 0.2 ? 0.12 : f < 0.32 ? (f - 0.2) / 0.12 : f < 0.7 ? 1 : Math.max(0, 1 - (f - 0.7) / 0.3), h = g.cell * 1.7 * sobe;
          c.globalAlpha = pow; c.fillStyle = '#8a7a5a'; c.beginPath(); c.ellipse(x, y, g.cell * 0.34, g.cell * 0.2, 0, 0, TAU2); c.fill(); c.fillStyle = '#0e2a34'; c.beginPath(); c.ellipse(x, y, g.cell * 0.2, g.cell * 0.11, 0, 0, TAU2); c.fill();
          for (let k = 0; k < 9; k++) { const u = k / 9; blob(c, x + Math.sin(t * 9 + k * 2) * g.cell * 0.05, y - h * u, g.cell * (0.17 + u * 0.17), k % 2 ? '#e8fbff' : '#8ad8f0', 0.9 * pow * (sobe > 0.05 ? 1 : 0)); }
          for (let k = 0; k < 8; k++) { const ph = (t * 1.1 + k / 8) % 1, d = (k % 2 ? 1 : -1) * (0.3 + hsh(k, i, 3) * 0.5); q(c, x + d * ph * g.cell, y - h + ph * ph * h, g.cell * 0.09, '#d8f6ff', (1 - ph) * sobe * pow); }
          blob(c, x, y - h - g.cell * 0.1, g.cell * 0.45 * sobe, '#ffffff', 0.5 * sobe * pow);
        }
      },
    },
    petalas: {
      n: 'Pétalas', tint: '#4a2038', base: 0.24, edge: '#ffb0d0', g: 'ceu', sug: 'enfeiticado',
      draw(c, g, t, pow) {
        const cor = ['#ffb0d0', '#ff8ab8', '#ffe0ec', '#f06a9a'], n = cnt(g, 5, 12, 120, pow), W = g.hw || g.R, H = g.hh || g.R;
        for (let i = 0; i < n; i++) {
          let x, y, a = 1;
          if (i % 3 === 0) { [x, y] = pt(g, i); a = 0.75; }                                            // as que já caíram
          else if (i % 3 === 1) { const ang = t * (0.5 + hsh(i, 3, g.seed) * 0.6) + hsh(i, 4, g.seed) * TAU2, rr = 0.2 + 0.75 * hsh(i, 5, g.seed); x = g.cx + Math.cos(ang) * W * rr; y = g.cy + Math.sin(ang) * H * rr - Math.abs(Math.sin(t + i)) * g.cell * 0.25; }
          else { const f = t * 0.22 + hsh(i, 6, g.seed), ph = f % 1; [x, y] = g.sample(hsh(i + Math.floor(f) * 5, 1, g.seed), hsh(i + Math.floor(f) * 5, 2, g.seed)); x += Math.sin(ph * 7 + i) * g.cell * 0.3; y -= (1 - ph) * g.cell; a = Math.sin(ph * Math.PI); }
          const s = g.cell * 0.17, gira = i + (i % 3 ? t * 2 : 0); c.save(); c.translate(x, y); c.rotate(gira); c.scale(1, i % 3 ? 0.45 + 0.5 * Math.abs(Math.sin(t * 2.4 + i)) : 0.7); c.globalAlpha = a * pow; c.fillStyle = cor[i % 4]; c.beginPath(); c.ellipse(0, 0, s, s * 0.6, 0, 0, TAU2); c.fill(); c.fillStyle = '#ffffff'; c.fillRect(-s * 0.5, -s * 0.15, s * 0.5, s * 0.25); c.restore();
        }
      },
    },
    redemoinho: {
      n: 'Redemoinho de água', tint: '#0c3458', base: 0.62, edge: '#7ad0ff', g: 'ceu', sug: 'preso',
      draw(c, g, t, pow) {
        const R = Math.max(g.R, g.hw || 0, g.hh || 0) * 1.05;
        c.save(); c.translate(g.cx, g.cy); c.rotate(t * 1.1);
        for (let b = 0; b < 5; b++) for (const [cor, w, d] of [['#1a6aa8', 0.26, 0], ['#7ad0ff', 0.12, 0.12], ['#ffffff', 0.05, 0.2]]) { const l = []; for (let i = 0; i <= 26; i++) { const k = i / 26, a = b / 5 * TAU2 + d + k * 3.6; l.push([Math.cos(a) * R * (1 - k * 0.92), Math.sin(a) * R * (1 - k * 0.92)]); } risco(c, l, cor, lw(g, w), 0.8 * pow); }
        c.restore();
        blob(c, g.cx, g.cy, Math.min(R * 0.4, g.cell * 1.3), '#020c18', 0.95 * pow);
        const n = cnt(g, 2, 6, 44, pow); for (let i = 0; i < n; i++) { const ph = (t * 0.3 + hsh(i, 2, g.seed)) % 1, a = hsh(i, 1, g.seed) * TAU2 + t * 1.1 + ph * 5, rr = R * (1 - ph) * 0.95; q(c, g.cx + Math.cos(a) * rr, g.cy + Math.sin(a) * rr, g.cell * 0.09, '#e8f8ff', Math.sin(ph * Math.PI) * pow); }
      },
    },
  };

  /* ---------- As auras no personagem ----------
     g.x, g.y é o meio do token; B, a metade do corpo dele; tudo sai em volta. As asas ficam atrás (a camada das auras é
     desenhada antes dos tokens). */
  const B = g => Math.max(g.half || 0, g.cell * 0.4), E = g => Math.max(g.R, B(g) * 1.1);
  const auras = {
    aChamas: { n: 'Corpo em chamas', tint: '#ff7a1a', edge: '#ffb14d', rr: 0.35,
      draw(c, g, t, pow) { const r = E(g), n = 2 * Math.round(9 + r / g.cell * 5); c.globalCompositeOperation = 'lighter'; blob(c, g.x, g.y, r * 1.5, '#c03a0a', 0.4 * pow); c.globalCompositeOperation = 'source-over'; for (const [k, cor, f] of [[1.16, '#c8300a', 1], [1.04, '#ff8a1a', 0.72], [0.94, '#ffe07a', 0.42]]) { c.globalAlpha = 0.92 * pow; c.fillStyle = cor; c.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU2, h = i % 2 ? 0 : r * f * (0.35 + 0.45 * hsh(i, Math.floor(t * 8 + hsh(i, 1, 2) * 3), 3)) * (0.75 - 0.45 * Math.sin(a)); c.lineTo(g.x + Math.cos(a) * r * k, g.y + Math.sin(a) * r * k * 0.98 - h); } c.closePath(); c.fill(); } for (let i = 0; i < 10; i++) { const ph = (t * 0.9 + hsh(i, 2, 3)) % 1; q(c, g.x + (hsh(i, 4, 3) - 0.5) * r * 2, g.y - r * 0.8 - ph * r * 1.4, g.cell * 0.09, ph < 0.5 ? '#ffe07a' : '#ff7a1a', (1 - ph) * pow); } } },
    aAsas: { n: 'Asas de energia', tint: '#8ac8ff', edge: '#c8e8ff', rr: 0.4,
      draw(c, g, t, pow) { const r = E(g) * 1.12, bate = Math.sin(t * 2.2) * 0.13; for (const s of [-1, 1]) { c.save(); c.translate(g.x + s * r * 0.3, g.y - r * 0.05); c.scale(s, 1); c.rotate(-0.28 + bate); for (let k = 6; k >= 0; k--) { const a = -0.95 + k * 0.25, L = r * (1.7 - k * 0.17); c.save(); c.rotate(a); c.globalAlpha = 0.9 * pow; c.fillStyle = k % 2 ? '#7ab8f8' : '#c8e8ff'; c.beginPath(); c.moveTo(0, -r * 0.09); c.quadraticCurveTo(L * 0.6, -r * 0.2, L, 0); c.quadraticCurveTo(L * 0.6, r * 0.13, 0, r * 0.1); c.fill(); c.fillStyle = '#ffffff'; c.fillRect(r * 0.15, -r * 0.04, L * 0.6, r * 0.05); c.restore(); } c.restore(); } for (let i = 0; i < 9; i++) { const ph = (t * 0.4 + i / 9) % 1; q(c, g.x + (i % 2 ? 1 : -1) * r * (0.7 + hsh(i, 1, 2) * 0.8), g.y - r * 0.5 + ph * r * 1.4, g.cell * 0.08, '#ffffff', Math.sin(ph * Math.PI) * pow); } } },
    aRunas: { n: 'Runas girando', tint: '#b07aff', edge: '#d8b8ff', rr: 0.45,
      draw(c, g, t, pow) { const r = E(g) * 1.12; c.globalAlpha = 0.75 * pow; c.strokeStyle = '#8a4ae8'; c.lineWidth = lw(g, 0.06); c.beginPath(); c.arc(g.x, g.y, r, 0, TAU2); c.stroke(); c.globalAlpha = 0.45 * pow; c.beginPath(); c.arc(g.x, g.y, r * 0.86, 0, TAU2); c.stroke(); const L = [[[0, -1], [0, 1], [0.7, 0.3]], [[-0.6, 1], [0, -1], [0.6, 1]], [[-0.6, -1], [0.6, -0.2], [-0.6, 0.3], [0.6, 1]], [[-0.6, 0], [0, -1], [0.6, 0], [0, 1], [-0.6, 0]]]; const n = 8; for (let i = 0; i < n; i++) { const a = i / n * TAU2 + t * 0.7, x = g.x + Math.cos(a) * r, y = g.y + Math.sin(a) * r, s = g.cell * 0.17; blob(c, x, y, s * 2, '#a060ff', 0.65 * pow); risco(c, L[i % 4].map(([u, v]) => [x + u * s, y + v * s]), '#fbf0ff', lw(g, 0.075), pow); } } },
    aSombra: { n: 'Sombra viva', tint: '#3a2060', edge: '#9a6ad8', rr: 0.4,
      draw(c, g, t, pow) { const r = E(g); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU2; blob(c, g.x + Math.cos(a) * r * 0.85, g.y + Math.sin(a) * r * 0.85, r * 0.45, i % 2 ? '#0a0410' : '#2a1244', 0.85 * pow); } for (let i = 0; i < 9; i++) { const a = i / 9 * TAU2 + Math.sin(t * 0.7 + i) * 0.3, l = []; for (let k = 0; k <= 7; k++) { const u = k / 7, aa = a + Math.sin(t * 2.1 + i + u * 4) * 0.42 * u; l.push([g.x + Math.cos(aa) * r * (0.8 + u * 0.75), g.y + Math.sin(aa) * r * (0.8 + u * 0.75)]); } risco(c, l.slice(0, 5), '#12061e', lw(g, 0.18), 0.95 * pow); risco(c, l.slice(4), '#2a1244', lw(g, 0.09), 0.95 * pow); } for (const d of [-1, 1]) { const y = g.y - r * 1.02 + Math.sin(t) * g.cell * 0.05; q(c, g.x + d * r * 0.24, y, g.cell * 0.13, '#e04aff', (Math.sin(t * 0.9) > -0.85 ? 1 : 0) * pow); } } },
    aRaios: { n: 'Corpo elétrico', tint: '#4ad8ff', edge: '#a8f0ff', rr: 0.35,
      draw(c, g, t, pow) { const r = E(g), tk = Math.floor(t * 11); blob(c, g.x, g.y, r * 1.4, '#1a6ac8', 0.4 * pow); for (let i = 0; i < 7; i++) { if (hsh(i, tk, 4) < 0.25) continue; const a = hsh(i, Math.floor(tk / 3), 5) * TAU2, b = a + 0.7 + hsh(i, tk, 6) * 0.7, l = raioQuebrado(g.x + Math.cos(a) * r * 0.9, g.y + Math.sin(a) * r * 0.9, g.x + Math.cos(b) * r * (1.05 + hsh(i, tk, 8) * 0.4), g.y + Math.sin(b) * r * (1.05 + hsh(i, tk, 8) * 0.4), 5, g.cell * 0.17, tk + i); risco(c, l, '#2a9ae8', lw(g, 0.16), 0.8 * pow); risco(c, l, '#ffffff', lw(g, 0.06), pow); } } },
    aGelo: { n: 'Manto de gelo', tint: '#8adcff', edge: '#d8f6ff', rr: 0.35,
      draw(c, g, t, pow) { const r = E(g); blob(c, g.x, g.y, r * 1.45, '#6ac0e8', 0.45 * pow); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU2 + t * 0.15, L = r * (0.38 + 0.16 * Math.sin(i * 2.3)), w = r * 0.13; c.save(); c.translate(g.x + Math.cos(a) * r * 0.88, g.y + Math.sin(a) * r * 0.88); c.rotate(a); c.globalAlpha = 0.95 * pow; c.fillStyle = i % 2 ? '#a8e4fa' : '#e8fbff'; c.beginPath(); c.moveTo(0, -w); c.lineTo(L, 0); c.lineTo(0, w); c.fill(); c.fillStyle = '#5ab0dc'; c.beginPath(); c.moveTo(0, 0); c.lineTo(L, 0); c.lineTo(0, w); c.fill(); c.restore(); } for (let i = 0; i < 12; i++) { const ph = (t * 0.35 + i / 12) % 1; q(c, g.x + Math.sin(i * 2.7 + ph * 3) * r * 1.3, g.y - r * 1.1 + ph * r * 2.2, g.cell * 0.08, '#ffffff', Math.sin(ph * Math.PI) * pow); } } },
    aVento: { n: 'Ventania', tint: '#b8f0d8', edge: '#e0fff0', rr: 0.45,
      draw(c, g, t, pow) { const r = E(g) * 1.08; for (let k = 0; k < 5; k++) { const y = g.y + r * (0.8 - k * 0.42), rx = r * (0.95 + 0.18 * Math.sin(k * 1.7 + t)), a0 = t * (3 + k * 0.4) + k * 1.4; for (const [d, cor, w] of [[0, '#8ad8b8', 0.13], [0.12, '#ffffff', 0.06]]) { const l = []; for (let i = 0; i <= 14; i++) { const a = a0 + d + i / 14 * 3.4; l.push([g.x + Math.cos(a) * rx, y + Math.sin(a) * r * 0.24]); } risco(c, l, cor, lw(g, w), 0.9 * pow); } } for (let i = 0; i < 8; i++) { const ph = (t * 0.5 + i / 8) % 1, a = t * 3 + i * 2; q(c, g.x + Math.cos(a) * r * 1.1, g.y + r * (0.9 - ph * 1.9), g.cell * 0.09, i % 2 ? '#7ab86a' : '#d8c08a', Math.sin(ph * Math.PI) * pow); } } },
    aFlores: { n: 'Flores em volta', tint: '#ff9ac8', edge: '#ffd0e4', rr: 0.4,
      draw(c, g, t, pow) { const r = E(g) * 1.08, cor = ['#ff9ac8', '#ffd86a', '#ffffff', '#c89aff']; c.globalAlpha = 0.8 * pow; c.strokeStyle = '#4a8a3a'; c.lineWidth = lw(g, 0.09); c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU2 + t * 0.3, rr = r * (1 + 0.06 * Math.sin(i * 1.3)); c.lineTo(g.x + Math.cos(a) * rr, g.y + Math.sin(a) * rr); } c.stroke(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU2 + t * 0.3, x = g.x + Math.cos(a) * r, y = g.y + Math.sin(a) * r, s = g.cell * (i % 2 ? 0.12 : 0.16); q(c, x + s, y + s, s, '#6ab04a', pow); for (let k = 0; k < 5; k++) { const b = k / 5 * TAU2 + i; c.globalAlpha = pow; c.fillStyle = cor[i % 4]; c.beginPath(); c.arc(x + Math.cos(b) * s, y + Math.sin(b) * s, s * 0.7, 0, TAU2); c.fill(); } q(c, x, y, s * 0.9, i % 4 === 1 ? '#c86a2a' : '#ffc83a', pow); } } },
    aEstrelas: { n: 'Estrelas em órbita', tint: '#8a9aff', edge: '#e0e8ff', rr: 0.5,
      draw(c, g, t, pow) { const r = E(g) * 1.12; blob(c, g.x, g.y, r * 1.4, '#2a2a7a', 0.45 * pow); for (let o = 0; o < 2; o++) for (let i = 0; i < 4; i++) { const a = t * (o ? -1.1 : 1.4) + i / 4 * TAU2, inc = o ? 0.7 : -0.7, X = Math.cos(a) * r * 1.15, Y = Math.sin(a) * r * 0.5, x = g.x + X * Math.cos(inc) - Y * Math.sin(inc), y = g.y + X * Math.sin(inc) + Y * Math.cos(inc); for (let k = 1; k < 6; k++) { const aa = a - k * 0.1 * (o ? -1 : 1), XX = Math.cos(aa) * r * 1.15, YY = Math.sin(aa) * r * 0.5; q(c, g.x + XX * Math.cos(inc) - YY * Math.sin(inc), g.y + XX * Math.sin(inc) + YY * Math.cos(inc), g.cell * 0.09, '#8a9aff', (0.6 - k * 0.1) * pow); } const s = g.cell * 0.13; blob(c, x, y, s * 2, '#c8d4ff', 0.7 * pow); c.globalAlpha = pow; c.fillStyle = i % 2 ? '#fff0a8' : '#ffffff'; c.fillRect(x - s * 1.2, y - s * 0.35, s * 2.4, s * 0.7); c.fillRect(x - s * 0.35, y - s * 1.2, s * 0.7, s * 2.4); } } },
    aSangue: { n: 'Aura de sangue', tint: '#c81a2a', edge: '#ff6a78', rr: 0.4,
      draw(c, g, t, pow) { const r = E(g); blob(c, g.x, g.y, r * 1.45, '#5a040c', 0.6 * pow); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU2 + t * 0.8, l = []; for (let k = 0; k <= 8; k++) { const u = k / 8; l.push([g.x + Math.cos(a + u * 1.5) * r * (0.95 + u * 0.38), g.y + Math.sin(a + u * 1.5) * r * (0.95 + u * 0.38)]); } risco(c, l, '#7a0a16', lw(g, 0.18), 0.95 * pow); risco(c, l.slice(0, 6), '#e82a3a', lw(g, 0.08), pow); const [x, y] = l[8]; blob(c, x, y, g.cell * 0.14, '#ff4a5a', pow); } for (let i = 0; i < 8; i++) { const ph = (t * 0.6 + i / 8) % 1; q(c, g.x + Math.sin(i * 2.6) * r * 1.1, g.y + r * 0.6 - ph * r * 1.7, g.cell * 0.1, '#ff3a4a', Math.sin(ph * Math.PI) * pow); } } },
    aLuz: { n: 'Halo de luz', tint: '#ffe08a', edge: '#fff6d0', rr: 0.4,
      draw(c, g, t, pow) { const r = E(g); c.save(); c.translate(g.x, g.y); c.rotate(t * 0.2); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU2, L = r * (i % 2 ? 1.75 : 1.4) * (1 + 0.06 * Math.sin(t * 2 + i)); c.globalAlpha = 0.65 * pow; c.fillStyle = i % 2 ? '#ffe08a' : '#fff6d0'; c.beginPath(); c.moveTo(Math.cos(a - 0.1) * r * 0.9, Math.sin(a - 0.1) * r * 0.9); c.lineTo(Math.cos(a) * L, Math.sin(a) * L); c.lineTo(Math.cos(a + 0.1) * r * 0.9, Math.sin(a + 0.1) * r * 0.9); c.fill(); } c.restore(); blob(c, g.x, g.y, r * 1.35, '#ffe8a0', 0.65 * pow); c.globalAlpha = pow; c.strokeStyle = '#ffd24a'; c.lineWidth = lw(g, 0.1); c.beginPath(); c.ellipse(g.x, g.y - r * 1.18, r * 0.5, r * 0.17, 0, 0, TAU2); c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = lw(g, 0.04); c.stroke(); } },
    aPoder: { n: 'Poder liberado', tint: '#ffe04a', edge: '#fff2a0', rr: 0.45,
      draw(c, g, t, pow) { const r = E(g), p = Math.sin(t * 16) * 0.05; for (const [k, cor, a] of [[1.5, '#c88a0a', 0.6], [1.3, '#ffd02a', 0.8], [1.12, '#fff6b0', 0.85]]) { c.globalAlpha = a * pow; c.fillStyle = cor; c.beginPath(); const n = 22; for (let i = 0; i < n; i++) { const a2 = i / n * TAU2, alto = Math.max(0, -Math.sin(a2)), s = i % 2 ? 0.84 : 1 + alto * (0.55 + 0.22 * Math.sin(t * 9 + i * 3)); c.lineTo(g.x + Math.cos(a2) * r * k * (i % 2 ? 0.9 : 1), g.y + Math.sin(a2) * r * k * (s + p)); } c.closePath(); c.fill(); } for (let i = 0; i < 12; i++) { const ph = (t * 1.2 + hsh(i, 1, 9)) % 1; c.globalAlpha = (1 - ph) * pow; c.fillStyle = '#ffffff'; c.fillRect(g.x + (hsh(i, 2, 9) - 0.5) * r * 3, g.y + r * 1.1 - ph * r * 3, g.cell * 0.05, g.cell * 0.3); } } },
  };
  for (const [id, d] of Object.entries(auras)) zonas[id] = Object.assign({ base: 0, glow: true, g: 'corpo', corpo: true, presa: true, k: 'circ' }, d);
  for (const [id, d] of Object.entries(zonas)) { FX.P[id] = d; FX.ORDER.push(id); }
  FX.TAGS.splice(4, 0, { id: 'mente', n: 'Mente e sonho' }, { id: 'morte', n: 'Sangue e morte' }, { id: 'magitec', n: 'Magitec' }, { id: 'ceu', n: 'Céu e natureza' }, { id: 'corpo', n: 'Auras no corpo' });
})();
