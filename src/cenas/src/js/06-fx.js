/* ---------------------------------------------------------------
   6. FX — biblioteca de efeitos de magia
   Cada efeito é uma área (círculo, quadrado, retângulo, cone ou linha)
   com uma animação procedural. A animação não guarda estado: tudo é calculado
   a partir do tempo e de uma semente, então qualquer computador que
   receba o mesmo efeito desenha a mesma coisa.
   --------------------------------------------------------------- */
const FX = (() => {
  const sprites = new Map();
  function sprite(color) {
    let s = sprites.get(color);
    if (!s) {
      s = document.createElement('canvas'); s.width = s.height = 64;
      const g = s.getContext('2d');
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, hexA(color, 1)); gr.addColorStop(0.35, hexA(color, 0.55)); gr.addColorStop(1, hexA(color, 0));
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      sprites.set(color, s);
    }
    return s;
  }
  function blob(c, x, y, r, color, a) {
    if (a <= 0.01 || r <= 0.2) return;
    c.globalAlpha = a > 1 ? 1 : a;
    const f = c.__cor;                                   // (lote 426) o lápis que traduz as cores
    c.drawImage(sprite(f ? f(color) : color), x - r, y - r, r * 2, r * 2);
  }
  // Ruído determinístico em [0,1).
  function hsh(i, k, seed) {
    const v = Math.sin(i * 127.1 + k * 311.7 + seed * 74.7) * 43758.5453;
    return v - Math.floor(v);
  }
  const cnt = (g, per, min, max, pow) => clamp(Math.round(g.area * per * pow), min, max);

  /* ---- (lote 426) As formas novas ----
     Todas viram um polígono em volta do centro, com o raio 1 (o "Raio" do efeito é o tamanho): triângulo, hexágono,
     estrela, cruz, meia-lua, a mancha (borda natural, pela semente e.fs) e o contorno riscado à mão (e.pts, dx, dy, dx,
     dy…). Os quadrados pintados (e.cels, i, j, i, j…) contam a partir do canto (e.x, e.y). O anel é um círculo furado
     (e.furo) e o oval usa a largura e a altura, como o retângulo. */
  const FORMAS = [['circ', 'Círculo'], ['quad', 'Quadrado'], ['rect', 'Retângulo'], ['cone', 'Cone'], ['line', 'Linha'],
    ['anel', 'Anel'], ['oval', 'Oval'], ['tri', 'Triângulo'], ['hex', 'Hexágono'], ['estrela', 'Estrela'], ['cruz', 'Cruz'], ['lua', 'Meia-lua'],
    ['mancha', 'Mancha'], ['livre', 'À mão'], ['cels', 'Quadrados']];
  const volta = (n, a0, f) => { const o = []; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, q = f ? f(i) : 1; o.push([Math.cos(a) * q, Math.sin(a) * q]); } return o; };
  const UNIT = {
    tri: volta(3, 0), hex: volta(6, 0), estrela: volta(10, 0, i => (i % 2 ? 0.46 : 1)),
    cruz: [[1, -0.33], [1, 0.33], [0.33, 0.33], [0.33, 1], [-0.33, 1], [-0.33, 0.33], [-1, 0.33], [-1, -0.33], [-0.33, -0.33], [-0.33, -1], [0.33, -1], [0.33, -0.33]],
    // a boca da lua abre para a direção do efeito
    lua: (() => { const o = [], a0 = 0.62; for (let i = 0; i <= 20; i++) { const a = a0 + (TAU - 2 * a0) * i / 20; o.push([Math.cos(a), Math.sin(a)]); } const cx = 0.52, r = Math.hypot(Math.cos(a0) - cx, Math.sin(a0)), b0 = Math.atan2(-Math.sin(a0), Math.cos(a0) - cx), b1 = Math.atan2(Math.sin(a0), Math.cos(a0) - cx) - TAU; for (let i = 1; i < 14; i++) { const b = b0 + (b1 - b0) * i / 14; o.push([cx + Math.cos(b) * r, Math.sin(b) * r]); } return o; })(),
  };
  const manchas = new Map();
  function manchaDe(sem) {
    let m = manchas.get(sem);
    if (!m) {
      const f = [2, 3, 5, 8].map((n, i) => [n, hsh(i, 1, sem) * TAU, [0.16, 0.13, 0.08, 0.05][i] * (0.6 + hsh(i, 2, sem) * 0.8)]);
      m = volta(48, 0, i => { const a = i / 48 * TAU; let q = 1; for (const [n, fa, am] of f) q += Math.sin(a * n + fa) * am; return q; });
      const mx = Math.max(...m.map(q => Math.hypot(q[0], q[1]))); m = m.map(q => [q[0] / mx, q[1] / mx]);
      manchas.set(sem, m); if (manchas.size > 60) manchas.delete(manchas.keys().next().value);
    }
    return m;
  }
  const paresDe = l => { const o = []; for (let i = 0; i + 1 < l.length; i += 2) o.push([l[i], l[i + 1]]); return o; };
  const mem = new WeakMap();                 // o que se calcula uma vez só por contorno (a lista de pontos, ou a de quadrados)
  const memo = (k, f) => { let v = mem.get(k); if (!v) { v = f(); mem.set(k, v); } return v; };
  const areaPol = p => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i], w = p[(i + 1) % p.length]; a += q[0] * w[1] - w[0] * q[1]; } return a / 2; };
  const noPol = (p, x, y) => { let d = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) d = !d; return d; };
  const distSeg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1e-9, u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / L, 0, 1); return Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u); };
  const distPol = (p, x, y) => { let m = Infinity; for (let i = 0; i < p.length; i++) m = Math.min(m, distSeg(x, y, p[i], p[(i + 1) % p.length])); return m; };
  // o ponto mais "de dentro" (onde os desenhos do meio ficam) e a folga até a borda; e os triângulos, para sortear pontos
  function analisa(p) {
    let xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), melhor = [p[0][0], p[0][1], 0.05];
    const poe = (x, y, bonus) => { if (!noPol(p, x, y)) return; const d = distPol(p, x, y); if (d * (bonus || 1) > melhor[2]) melhor = [x, y, d]; };
    poe(0, 0, 1.15);
    for (let i = 1; i < 14; i++) for (let j = 1; j < 14; j++) poe(x0 + (x1 - x0) * i / 14, y0 + (y1 - y0) * j / 14);
    // orelhas
    const ids = p.map((_, i) => i), tri = [], s = Math.sign(areaPol(p)) || 1;
    const cruz = (a, b, c) => ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * s;
    for (let g = 0; ids.length > 3 && g < 4000; g++) {
      let achou = false;
      for (let i = 0; i < ids.length; i++) {
        const a = p[ids[(i + ids.length - 1) % ids.length]], b = p[ids[i]], c = p[ids[(i + 1) % ids.length]];
        if (cruz(a, b, c) <= 0) continue;
        if (ids.some(k => { const q = p[k]; return q !== a && q !== b && q !== c && cruz(a, b, q) >= 0 && cruz(b, c, q) >= 0 && cruz(c, a, q) >= 0; })) continue;
        tri.push([a, b, c]); ids.splice(i, 1); achou = true; break;
      }
      if (!achou) { ids.splice(0, 1); }             // (o risco que se cruza: segue com o que der)
    }
    if (ids.length === 3) tri.push(ids.map(i => p[i]));
    let soma = 0; const ac = tri.map(([a, b, c]) => (soma += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2));
    return { px: melhor[0], py: melhor[1], folga: melhor[2], tri, ac, soma: soma || 1e-6, area: Math.abs(areaPol(p)) };
  }
  // os quadrados pintados: as voltas do contorno (as de fora num sentido, os buracos no outro), em quadrados
  function analisaCels(l) {
    const cs = paresDe(l), tem = new Set(cs.map(q => q[0] + ',' + q[1])), sai = new Map();
    const poe = (x0, y0, x1, y1) => { const k = x0 + ',' + y0; if (!sai.has(k)) sai.set(k, []); sai.get(k).push([x1, y1]); };
    for (const [i, j] of cs) {
      if (!tem.has(i + ',' + (j - 1))) poe(i, j, i + 1, j);
      if (!tem.has((i + 1) + ',' + j)) poe(i + 1, j, i + 1, j + 1);
      if (!tem.has(i + ',' + (j + 1))) poe(i + 1, j + 1, i, j + 1);
      if (!tem.has((i - 1) + ',' + j)) poe(i, j + 1, i, j);
    }
    const voltas = [];
    while (sai.size) {
      const k0 = sai.keys().next().value; let [x, y] = k0.split(',').map(Number); const v = []; let dx = 0, dy = 0;
      for (let g = 0; g < 9000; g++) {
        const k = x + ',' + y, ops = sai.get(k); if (!ops) break;
        // num canto que se toca, vira para o lado de dentro (as duas partes ficam cada uma com a sua volta)
        let n = 0; if (ops.length > 1) { let mx = -2; ops.forEach((o, i) => { const c = dx * (o[1] - y) - dy * (o[0] - x); if (c > mx) { mx = c; n = i; } }); }
        const o = ops.splice(n, 1)[0]; if (!ops.length) sai.delete(k);
        const nx = o[0] - x, ny = o[1] - y;
        if (nx !== dx || ny !== dy) v.push([x, y]);
        dx = nx; dy = ny; x = o[0]; y = o[1];
      }
      if (v.length > 2) voltas.push(v);
    }
    // o meio: o quadrado com mais folga até um que falta
    let m = cs[0] || [0, 0], f = -1;
    const mi = cs.reduce((s, q) => s + q[0], 0) / (cs.length || 1), mj = cs.reduce((s, q) => s + q[1], 0) / (cs.length || 1);
    for (const [i, j] of cs) { let d = 1; while (d < 12 && [[d, 0], [-d, 0], [0, d], [0, -d], [d, d], [-d, d], [d, -d], [-d, -d]].every(([a, b]) => tem.has((i + a) + ',' + (j + b)))) d++; const q = d - Math.hypot(i - mi, j - mj) * 0.01; if (q > f) { f = q; m = [i, j, d]; } }
    return { cs, voltas, px: m[0] + 0.5, py: m[1] + 0.5, folga: (m[2] || 1) - 0.5, R: cs.reduce((s, q) => Math.max(s, Math.hypot(q[0] - m[0], q[1] - m[1])), 0) + 0.7 };
  }
  const semCels = [0, 0];
  const polDe = e => (UNIT[e.k] || (e.k === 'mancha' ? manchaDe(e.fs || 1) : e.k === 'livre' && Array.isArray(e.pts) && e.pts.length >= 6 ? memo(e.pts, () => ({ p: paresDe(e.pts) })).p : null));

  /* Geometria de um efeito na cena. */
  function geom(e, sc) {
    const cell = sc.cell;
    let x = e.x, y = e.y, half = 0;
    if (e.token) {
      const t = sc.tokens.find(o => o.id === e.token);
      if (t) { half = t.size * cell / 2; x = t.x + half; y = t.y + half; }
    }
    let R = Math.max(cell * 0.25, (e.r || 0) * cell + half);
    const dir = rad(e.dir || 0);
    const cs = Math.cos(dir), sn = Math.sin(dir);
    const p = new Path2D();
    let cx = x, cy = y, inR = R, area, sample, hw = 0, hh = 0, hx = null, hy = null, lab = null;
    const k = e.fx === 'portal' ? 'circ' : e.k;          // (o portal é sempre de círculos)
    if (k === 'rect') {
      // Retângulo: largura (rw) e altura (rh) em quadrados, centrado em (x, y) e girado por dir. Preso a um
      // token, fica centrado nele; as medidas são as do próprio retângulo (não somam o tamanho do token).
      hw = Math.max(cell * 0.25, (e.rw > 0 ? e.rw : 1) * cell) / 2;
      hh = Math.max(cell * 0.25, (e.rh > 0 ? e.rh : 1) * cell) / 2;
      const pts = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([a, b]) => [x + cs * a - sn * b, y + sn * a + cs * b]);
      p.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < 4; i++) p.lineTo(pts[i][0], pts[i][1]); p.closePath();
      area = 4 * hw * hh;
      R = Math.max(hw, hh); inR = Math.min(hw, hh);
      hx = x + cs * hw; hy = y + sn * hw;                 // a alça fica no meio do lado "da frente"
      sample = (u, v) => { const a = (u * 2 - 1) * hw, b = (v * 2 - 1) * hh; return [x + cs * a - sn * b, y + sn * a + cs * b]; };
      // onde vai o rótulo de duração: no meio do lado que fica mais alto na tela, e o sentido "para dentro" a partir dali
      let top = null;
      for (const m of [[cs * hw, sn * hw], [-cs * hw, -sn * hw], [-sn * hh, cs * hh], [sn * hh, -cs * hh]]) if (!top || m[1] < top[1] - 1e-9) top = m;
      const tl = Math.hypot(top[0], top[1]) || 1;
      lab = { x: x + top[0], y: y + top[1], nx: -top[0] / tl, ny: -top[1] / tl };
    } else if (k === 'quad') {
      const pts = [[-R, -R], [R, -R], [R, R], [-R, R]].map(([a, b]) => [x + cs * a - sn * b, y + sn * a + cs * b]);
      p.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < 4; i++) p.lineTo(pts[i][0], pts[i][1]); p.closePath();
      area = 4 * R * R;
      sample = (u, v) => { const a = (u * 2 - 1) * R, b = (v * 2 - 1) * R; return [x + cs * a - sn * b, y + sn * a + cs * b]; };
    } else if (k === 'cone') {
      const ang = rad(clamp(e.ang || 60, 10, 340));
      p.moveTo(x, y); p.arc(x, y, R, dir - ang / 2, dir + ang / 2); p.closePath();
      area = R * R * ang / 2;
      const s2 = Math.sin(Math.min(ang, Math.PI) / 2);
      inR = R * s2 / (1 + s2);
      cx = x + cs * (R - inR); cy = y + sn * (R - inR);
      sample = (u, v) => { const rr = R * Math.sqrt(u), a = dir + (v - 0.5) * ang; return [x + Math.cos(a) * rr, y + Math.sin(a) * rr]; };
    } else if (k === 'line') {
      const wd = Math.max(cell * 0.25, (e.w || 1) * cell), hw = wd / 2;
      p.moveTo(x + sn * hw, y - cs * hw); p.lineTo(x + cs * R + sn * hw, y + sn * R - cs * hw);
      p.lineTo(x + cs * R - sn * hw, y + sn * R + cs * hw); p.lineTo(x - sn * hw, y + cs * hw); p.closePath();
      area = R * wd;
      cx = x + cs * R / 2; cy = y + sn * R / 2; inR = Math.min(R, wd) / 2;
      sample = (u, v) => { const a = u * R, b = (v - 0.5) * wd; return [x + cs * a - sn * b, y + sn * a + cs * b]; };
    } else if (k === 'oval') {
      hw = Math.max(cell * 0.25, (e.rw > 0 ? e.rw : 1) * cell) / 2; hh = Math.max(cell * 0.25, (e.rh > 0 ? e.rh : 1) * cell) / 2;
      p.ellipse(x, y, hw, hh, dir, 0, TAU);
      area = Math.PI * hw * hh; R = Math.max(hw, hh); inR = Math.min(hw, hh); hx = x + cs * hw; hy = y + sn * hw;
      sample = (u, v) => { const rr = Math.sqrt(u), a = Math.cos(v * TAU) * rr * hw, b = Math.sin(v * TAU) * rr * hh; return [x + cs * a - sn * b, y + sn * a + cs * b]; };
      const top = Math.hypot(sn * hw, cs * hh); lab = { x, y: y - top, nx: 0, ny: 1 };
    } else if (k === 'cels') {
      const q = memo(Array.isArray(e.cels) && e.cels.length > 1 ? e.cels : semCels, () => analisaCels(Array.isArray(e.cels) && e.cels.length > 1 ? e.cels : semCels));
      for (const v of q.voltas) { v.forEach(([a, b], i) => (i ? p.lineTo(x + a * cell, y + b * cell) : p.moveTo(x + a * cell, y + b * cell))); p.closePath(); }
      area = q.cs.length * cell * cell; cx = x + q.px * cell; cy = y + q.py * cell; R = q.R * cell; inR = q.folga * cell;
      const n = q.cs.length;
      sample = (u, v) => { const f = clamp(u, 0, 0.99999) * n, i = Math.floor(f), c = q.cs[i]; return [x + (c[0] + (f - i)) * cell, y + (c[1] + clamp(v, 0, 1)) * cell]; };
      hx = null; hy = null;
    } else if (polDe({ k, fs: e.fs, pts: e.pts })) {
      const u0 = polDe({ k, fs: e.fs, pts: e.pts }), q = memo(u0, () => analisa(u0));
      const px = (a, b) => [x + (cs * a - sn * b) * R, y + (sn * a + cs * b) * R];
      u0.forEach((w, i) => { const [a, b] = px(w[0], w[1]); if (i) p.lineTo(a, b); else p.moveTo(a, b); }); p.closePath();
      area = q.area * R * R; [cx, cy] = px(q.px, q.py); inR = q.folga * R;
      sample = (u, v) => {
        const alvo = clamp(u, 0, 0.99999) * q.soma; let i = 0; while (i < q.ac.length - 1 && q.ac[i] < alvo) i++;
        const t0 = q.tri[i]; if (!t0) return [cx, cy];
        const a0 = i ? q.ac[i - 1] : 0, w = Math.sqrt((alvo - a0) / Math.max(1e-9, q.ac[i] - a0)), z = clamp(v, 0, 1), [a, b, c] = t0;
        return px(a[0] * (1 - w) + b[0] * w * (1 - z) + c[0] * w * z, a[1] * (1 - w) + b[1] * w * (1 - z) + c[1] * w * z);
      };
    } else {
      p.arc(x, y, R, 0, TAU);
      // (lote 414) o anel (a rosquinha do chefe): o meio é furado e seguro
      const furo = e.furo > 0 && e.furo < 1 ? e.furo : k === 'anel' ? 0.55 : 0;
      if (furo) { const ri = R * furo; p.moveTo(x + ri, y); p.arc(x, y, ri, 0, TAU, true); inR = R; }
      area = Math.PI * R * R * (1 - furo * furo);
      sample = (u, v) => { const rr = R * Math.sqrt(furo * furo + u * (1 - furo * furo)), a = v * TAU; return [x + Math.cos(a) * rr, y + Math.sin(a) * rr]; };
    }
    // (lote 7) o Portal: o segundo círculo, a saída, do mesmo tamanho, onde o mestre o deixou (x2, y2)
    let x2 = null, y2 = null;
    if (e.fx === 'portal' && Number.isFinite(e.x2) && Number.isFinite(e.y2)) {
      x2 = e.x2; y2 = e.y2;
      p.moveTo(x2 + R, y2); p.arc(x2, y2, R, 0, TAU);
      area *= 2;
    }
    // hw/hh: meia largura e meia altura; lab: âncora do rótulo de duração (os dois só existem no retângulo)
    return {
      path: p, x, y, cx, cy, R, inR, half, cell, dir, cs, sn, area: area / (cell * cell), sample,
      hx: hx == null ? x + cs * R : hx, hy: hy == null ? y + sn * R : hy, hw, hh, lab, seed: 1, x2, y2,
    };
  }

  // Anel de runas usado por arcano, antimagia e luz sagrada.
  function runeRing(c, g, rot, color, alpha, sides, skip) {
    const r = g.inR * 0.86;
    if (r < g.cell * 0.2) return;
    c.save();
    c.translate(g.cx, g.cy); c.rotate(rot);
    c.globalAlpha = alpha; c.strokeStyle = color; c.lineWidth = Math.max(1, g.cell * 0.03);
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
    c.beginPath(); c.arc(0, 0, r * 0.8, 0, TAU); c.stroke();
    c.beginPath();
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; c.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); c.lineTo(Math.cos(a) * r * (i % 3 ? 0.87 : 0.94), Math.sin(a) * r * (i % 3 ? 0.87 : 0.94)); }
    c.stroke();
    c.beginPath();
    for (let i = 0; i <= sides; i++) { const a = (i * skip / sides) * TAU - Math.PI / 2; const px = Math.cos(a) * r * 0.78, py = Math.sin(a) * r * 0.78; if (i) c.lineTo(px, py); else c.moveTo(px, py); }
    c.stroke();
    c.restore();
  }

  const P = {
    fogo: {
      n: 'Fogo', tint: '#ff6a1a', base: 0.22, edge: '#ffb14d', glow: true,
      draw(c, g, t, pow) {
        c.globalCompositeOperation = 'lighter';
        const n = cnt(g, 7, 10, 90, pow);
        for (let i = 0; i < n; i++) {
          const sp = 0.5 + hsh(i, 3, g.seed) * 0.6, ph = t * sp + hsh(i, 4, g.seed);
          const life = ph % 1, cyc = Math.floor(ph);
          const [x, y] = g.sample(hsh(i + cyc * 17, 1, g.seed), hsh(i + cyc * 17, 2, g.seed));
          const r = g.cell * (0.2 + hsh(i, 5, g.seed) * 0.3) * (1 - life * 0.55);
          blob(c, x + Math.sin(t * 3 + i) * g.cell * 0.05, y - life * g.cell * 0.3, r,
            life < 0.35 ? '#ffd98a' : life < 0.7 ? '#ff8a24' : '#d6330f', Math.sin(life * Math.PI) * 0.5 * pow);
        }
      },
    },
    gelo: {
      n: 'Gelo', tint: '#8fd4ff', base: 0.2, edge: '#d9f1ff',
      draw(c, g, t, pow) {
        const m = cnt(g, 1.2, 3, 16, pow);
        for (let i = 0; i < m; i++) {
          const [x, y] = g.sample(hsh(i, 11, g.seed), hsh(i, 12, g.seed));
          blob(c, x + Math.sin(t * 0.3 + i * 2) * g.cell * 0.3, y + Math.cos(t * 0.24 + i) * g.cell * 0.3, g.cell * (0.7 + hsh(i, 13, g.seed) * 0.6), '#e8f7ff', 0.16 * pow);
        }
        c.globalCompositeOperation = 'lighter';
        c.strokeStyle = '#ffffff'; c.lineCap = 'round';
        const n = cnt(g, 5, 8, 70, pow);
        for (let i = 0; i < n; i++) {
          const tw = Math.sin(t * (1.1 + hsh(i, 3, g.seed) * 1.6) + hsh(i, 4, g.seed) * TAU);
          const a = tw * tw * 0.8 * pow;
          if (a < 0.05) continue;
          const [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed));
          const s = g.cell * (0.05 + hsh(i, 5, g.seed) * 0.09);
          c.globalAlpha = a; c.lineWidth = Math.max(0.6, g.cell * 0.022);
          c.beginPath(); c.moveTo(x - s, y); c.lineTo(x + s, y); c.moveTo(x, y - s); c.lineTo(x, y + s);
          c.moveTo(x - s * 0.5, y - s * 0.5); c.lineTo(x + s * 0.5, y + s * 0.5); c.moveTo(x + s * 0.5, y - s * 0.5); c.lineTo(x - s * 0.5, y + s * 0.5);
          c.stroke();
        }
      },
    },
    raio: {
      n: 'Raio', tint: '#6f8dff', base: 0.14, edge: '#b9cbff', glow: true,
      draw(c, g, t, pow) {
        c.globalCompositeOperation = 'lighter';
        c.lineCap = c.lineJoin = 'round';
        const fr = Math.floor(t * 7), k = clamp(Math.round(Math.sqrt(g.area) * 1.3 * pow) + 1, 2, 9);
        const fade = 1 - (t * 7 - fr) * 0.6;
        for (let i = 0; i < k; i++) {
          if (hsh(i, fr, g.seed) < 0.3) continue;
          const a = g.sample(hsh(i, fr + 1, g.seed), hsh(i, fr + 2, g.seed));
          const b = g.sample(hsh(i, fr + 3, g.seed), hsh(i, fr + 4, g.seed));
          c.beginPath(); c.moveTo(a[0], a[1]);
          for (let s = 1; s < 6; s++) {
            const f = s / 6, j = g.cell * 0.45;
            c.lineTo(a[0] + (b[0] - a[0]) * f + (hsh(i * 7 + s, fr, g.seed) - 0.5) * j, a[1] + (b[1] - a[1]) * f + (hsh(i * 7 + s, fr + 9, g.seed) - 0.5) * j);
          }
          c.lineTo(b[0], b[1]);
          c.globalAlpha = 0.3 * pow * fade; c.strokeStyle = '#7aa2ff'; c.lineWidth = g.cell * 0.13; c.stroke();
          c.globalAlpha = 0.85 * pow * fade; c.strokeStyle = '#f0f5ff'; c.lineWidth = Math.max(0.8, g.cell * 0.035); c.stroke();
        }
      },
    },
    agua: {
      n: 'Água', tint: '#2f8fd6', base: 0.26, edge: '#9bd4ff',
      draw(c, g, t, pow) {
        const n = cnt(g, 0.9, 3, 14, pow);
        c.strokeStyle = '#d6efff';
        for (let i = 0; i < n; i++) {
          const sp = 0.22 + hsh(i, 3, g.seed) * 0.2, ph = t * sp + hsh(i, 4, g.seed);
          const life = ph % 1, cyc = Math.floor(ph);
          const [x, y] = g.sample(hsh(i + cyc * 13, 1, g.seed), hsh(i + cyc * 13, 2, g.seed));
          for (let k = 0; k < 2; k++) {
            const l = life - k * 0.18;
            if (l <= 0) continue;
            c.globalAlpha = (1 - l) * 0.5 * pow; c.lineWidth = Math.max(0.8, g.cell * 0.035);
            c.beginPath(); c.arc(x, y, l * g.cell * 1.1, 0, TAU); c.stroke();
          }
        }
      },
    },
    vento: {
      n: 'Vento', tint: '#cfe3e8', base: 0.1, edge: '#e8f4f6',
      draw(c, g, t, pow) {
        c.strokeStyle = '#ffffff'; c.lineCap = 'round';
        const n = cnt(g, 3, 6, 46, pow);
        const span = g.R * 2.2;
        for (let i = 0; i < n; i++) {
          const sp = 0.35 + hsh(i, 3, g.seed) * 0.4, ph = (t * sp + hsh(i, 4, g.seed)) % 1;
          const off = (hsh(i, 1, g.seed) - 0.5) * span;
          const along = (ph - 0.5) * span;
          const bx = g.cx + g.cs * along - g.sn * off;
          const by = g.cy + g.sn * along + g.cs * off;
          const len = g.cell * (0.5 + hsh(i, 5, g.seed) * 0.8);
          const sway = Math.sin(t * 2 + i) * g.cell * 0.08;
          c.globalAlpha = Math.sin(ph * Math.PI) * 0.5 * pow; c.lineWidth = Math.max(0.8, g.cell * 0.03);
          c.beginPath();
          c.moveTo(bx, by);
          c.quadraticCurveTo(bx + g.cs * len * 0.5 - g.sn * sway, by + g.sn * len * 0.5 + g.cs * sway, bx + g.cs * len, by + g.sn * len);
          c.stroke();
        }
      },
    },
    terra: {
      n: 'Terra', tint: '#7a5a3a', base: 0.3, edge: '#b08a5c',
      draw(c, g, t, pow) {
        const n = cnt(g, 4, 6, 60, pow);
        for (let i = 0; i < n; i++) {
          const [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed));
          const sh = Math.sin(t * (5 + hsh(i, 3, g.seed) * 4) + i) * g.cell * 0.02;
          const s = g.cell * (0.05 + hsh(i, 5, g.seed) * 0.1);
          c.globalAlpha = 0.75 * pow; c.fillStyle = hsh(i, 6, g.seed) > 0.5 ? '#4f3a26' : '#9a7b55';
          c.beginPath();
          c.moveTo(x - s + sh, y - s * 0.4); c.lineTo(x + s * 0.3 + sh, y - s); c.lineTo(x + s + sh, y + s * 0.2); c.lineTo(x + sh, y + s); c.closePath();
          c.fill();
        }
        const d = cnt(g, 1.2, 2, 14, pow);
        for (let i = 0; i < d; i++) {
          const ph = (t * 0.3 + hsh(i, 8, g.seed)) % 1;
          const [x, y] = g.sample(hsh(i + Math.floor(t * 0.3 + hsh(i, 8, g.seed)) * 5, 9, g.seed), hsh(i, 10, g.seed));
          blob(c, x, y, g.cell * (0.3 + ph * 0.5), '#c9ad85', Math.sin(ph * Math.PI) * 0.22 * pow);
        }
      },
    },
    veneno: {
      n: 'Veneno', tint: '#5fae2e', base: 0.24, edge: '#b6e36a',
      draw(c, g, t, pow) {
        const m = cnt(g, 1.2, 3, 14, pow);
        for (let i = 0; i < m; i++) {
          const [x, y] = g.sample(hsh(i, 11, g.seed), hsh(i, 12, g.seed));
          blob(c, x + Math.sin(t * 0.4 + i) * g.cell * 0.25, y + Math.cos(t * 0.33 + i * 2) * g.cell * 0.25, g.cell * (0.6 + hsh(i, 13, g.seed) * 0.5), '#9fe04a', 0.16 * pow);
        }
        const n = cnt(g, 3.5, 6, 50, pow);
        c.strokeStyle = '#d9ff9c'; c.fillStyle = 'rgba(190,255,120,0.18)';
        for (let i = 0; i < n; i++) {
          const sp = 0.3 + hsh(i, 3, g.seed) * 0.5, ph = t * sp + hsh(i, 4, g.seed);
          const life = ph % 1, cyc = Math.floor(ph);
          const [x, y] = g.sample(hsh(i + cyc * 19, 1, g.seed), hsh(i + cyc * 19, 2, g.seed));
          const r = g.cell * (0.04 + hsh(i, 5, g.seed) * 0.09) * (0.4 + life * 0.8);
          c.globalAlpha = (life < 0.85 ? 0.7 : (1 - life) / 0.15 * 0.7) * pow; c.lineWidth = Math.max(0.6, g.cell * 0.02);
          c.beginPath(); c.arc(x, y - life * g.cell * 0.12, r, 0, TAU); c.fill(); c.stroke();
        }
      },
    },
    nevoa: {
      n: 'Névoa', tint: '#c9d0d8', base: 0.2, edge: '#e3e8ee',
      draw(c, g, t, pow) {
        const n = cnt(g, 2.2, 5, 34, pow);
        for (let i = 0; i < n; i++) {
          const [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed));
          const dx = Math.sin(t * (0.12 + hsh(i, 3, g.seed) * 0.15) + i) * g.cell * 0.7;
          const dy = Math.cos(t * (0.1 + hsh(i, 4, g.seed) * 0.13) + i * 1.7) * g.cell * 0.5;
          blob(c, x + dx, y + dy, g.cell * (0.8 + hsh(i, 5, g.seed) * 0.9), '#eef2f6', (0.2 + 0.08 * Math.sin(t * 0.5 + i)) * pow);
        }
      },
    },
    sombra: {
      n: 'Sombra', tint: '#0c0714', base: 0.5, edge: '#7a4fb0',
      draw(c, g, t, pow) {
        const n = cnt(g, 2.4, 5, 36, pow);
        for (let i = 0; i < n; i++) {
          const [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed));
          const sp = (0.18 + hsh(i, 3, g.seed) * 0.22) * (i % 2 ? 1 : -1);
          const dx = Math.cos(t * sp + i * 2.1) * g.cell * 0.6, dy = Math.sin(t * sp + i * 2.1) * g.cell * 0.6;
          blob(c, x + dx, y + dy, g.cell * (0.6 + hsh(i, 5, g.seed) * 0.8), i % 3 ? '#05030a' : '#3a1f5c', (0.3 + 0.1 * Math.sin(t + i)) * pow);
        }
      },
    },
    cura: {
      n: 'Cura', tint: '#3ddc84', base: 0.16, edge: '#a9f5c8', glow: true,
      draw(c, g, t, pow) {
        c.globalCompositeOperation = 'lighter';
        const ph = (t * 0.35) % 1;
        blob(c, g.cx, g.cy, g.inR * (0.4 + ph * 0.9), '#6dffa8', (1 - ph) * 0.22 * pow);
        c.strokeStyle = '#d9ffe9'; c.lineCap = 'round';
        const n = cnt(g, 3.5, 6, 54, pow);
        for (let i = 0; i < n; i++) {
          const sp = 0.3 + hsh(i, 3, g.seed) * 0.35, p2 = t * sp + hsh(i, 4, g.seed);
          const life = p2 % 1, cyc = Math.floor(p2);
          const [x, y0] = g.sample(hsh(i + cyc * 23, 1, g.seed), hsh(i + cyc * 23, 2, g.seed));
          const y = y0 - life * g.cell * 0.5;
          const s = g.cell * (0.05 + hsh(i, 5, g.seed) * 0.06);
          const a = Math.sin(life * Math.PI) * 0.85 * pow;
          blob(c, x, y, s * 2.4, '#55f09a', a * 0.5);
          c.globalAlpha = a; c.lineWidth = Math.max(0.8, g.cell * 0.03);
          c.beginPath(); c.moveTo(x - s, y); c.lineTo(x + s, y); c.moveTo(x, y - s); c.lineTo(x, y + s); c.stroke();
        }
      },
    },
    sagrado: {
      n: 'Luz sagrada', tint: '#ffd45a', base: 0.16, edge: '#fff0b8', glow: true,
      draw(c, g, t, pow) {
        c.globalCompositeOperation = 'lighter';
        blob(c, g.cx, g.cy, g.inR * 1.25, '#ffe9a3', (0.2 + 0.06 * Math.sin(t * 1.4)) * pow);
        c.save();
        c.translate(g.cx, g.cy); c.rotate(t * 0.12);
        c.fillStyle = '#fff3c4';
        const rays = 12, r = g.inR * 0.98;
        for (let i = 0; i < rays; i++) {
          const a = i / rays * TAU, w = 0.07 + (i % 2) * 0.05;
          c.globalAlpha = (0.1 + 0.05 * Math.sin(t * 1.7 + i * 1.3)) * pow;
          c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a - w) * r, Math.sin(a - w) * r); c.lineTo(Math.cos(a + w) * r, Math.sin(a + w) * r); c.closePath(); c.fill();
        }
        c.restore();
        runeRing(c, g, -t * 0.1, '#fff3c4', 0.5 * pow, 4, 1);
        const n = cnt(g, 2.5, 5, 40, pow);
        for (let i = 0; i < n; i++) {
          const sp = 0.2 + hsh(i, 3, g.seed) * 0.3, p2 = t * sp + hsh(i, 4, g.seed);
          const life = p2 % 1, cyc = Math.floor(p2);
          const [x, y] = g.sample(hsh(i + cyc * 29, 1, g.seed), hsh(i + cyc * 29, 2, g.seed));
          blob(c, x, y - life * g.cell * 0.45, g.cell * 0.09, '#fff6d6', Math.sin(life * Math.PI) * 0.9 * pow);
        }
      },
    },
    arcano: {
      n: 'Magia arcana', tint: '#3f7dff', base: 0.16, edge: '#a9c6ff', glow: true,
      draw(c, g, t, pow) {
        c.globalCompositeOperation = 'lighter';
        runeRing(c, g, t * 0.25, '#cfe0ff', 0.75 * pow, 6, 2);
        runeRing(c, { cx: g.cx, cy: g.cy, inR: g.inR * 0.56, cell: g.cell }, -t * 0.4, '#8fb4ff', 0.6 * pow, 3, 1);
        const n = cnt(g, 3, 6, 46, pow);
        for (let i = 0; i < n; i++) {
          const a0 = (hsh(i, 1, g.seed) + t * (0.03 + hsh(i, 3, g.seed) * 0.05)) % 1;
          const [x, y] = g.sample(hsh(i, 2, g.seed), a0);
          const tw = (0.5 + 0.5 * Math.sin(t * (1.5 + hsh(i, 4, g.seed) * 2) + i)) * Math.min(1, Math.sin(a0 * Math.PI) * 4);
          blob(c, x, y, g.cell * (0.07 + hsh(i, 5, g.seed) * 0.07), i % 4 ? '#7fa8ff' : '#e6eeff', tw * 0.8 * pow);
        }
      },
    },
    antimagia: {
      n: 'Antimagia', tint: '#8a3fd6', base: 0.2, edge: '#d3a6ff', glow: true,
      draw(c, g, t, pow) {
        blob(c, g.cx, g.cy, g.inR * 0.75, '#12061f', 0.5 * pow);
        c.globalCompositeOperation = 'lighter';
        runeRing(c, g, -t * 0.3, '#e2c4ff', 0.7 * pow, 5, 2);
        const n = cnt(g, 3.2, 6, 50, pow);
        for (let i = 0; i < n; i++) {
          const sp = 0.25 + hsh(i, 3, g.seed) * 0.35, p2 = t * sp + hsh(i, 4, g.seed);
          const life = p2 % 1, cyc = Math.floor(p2);
          const [x0, y0] = g.sample(0.55 + hsh(i + cyc * 31, 1, g.seed) * 0.45, hsh(i + cyc * 31, 2, g.seed));
          const k = life * life;                       // acelera em direção ao centro
          const x = x0 + (g.cx - x0) * k, y = y0 + (g.cy - y0) * k;
          blob(c, x, y, g.cell * (0.1 - life * 0.05), '#c58bff', Math.sin(life * Math.PI) * 0.8 * pow);
        }
      },
    },
    tinta: {
      n: 'Tinta', tint: '#07080c', base: 0.34, edge: '#2a2d3a',
      draw(c, g, t, pow) {
        const n = cnt(g, 3, 5, 40, pow);
        c.fillStyle = '#05060a';
        for (let i = 0; i < n; i++) {
          const [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed));
          const br = 0.75 + 0.25 * Math.sin(t * (0.4 + hsh(i, 3, g.seed) * 0.5) + hsh(i, 4, g.seed) * TAU);
          const r = g.cell * (0.16 + hsh(i, 5, g.seed) * 0.3) * br;
          c.globalAlpha = 0.82 * pow;
          c.beginPath();
          for (let k = 0; k <= 10; k++) {
            const a = k / 10 * TAU;
            const rr = r * (0.75 + 0.35 * hsh(i * 13 + (k % 10), 6, g.seed) + 0.08 * Math.sin(t * 0.9 + k + i));
            const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
            if (k) c.lineTo(px, py); else c.moveTo(px, py);
          }
          c.closePath(); c.fill();
          for (let k = 0; k < 3; k++) {
            const a = hsh(i * 5 + k, 7, g.seed) * TAU, d = r * (1.3 + hsh(i * 5 + k, 8, g.seed) * 0.9);
            c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.08 + hsh(i * 5 + k, 9, g.seed) * 0.14), 0, TAU); c.fill();
          }
        }
        c.globalCompositeOperation = 'lighter';
        const m = cnt(g, 0.7, 2, 10, pow);
        for (let i = 0; i < m; i++) {
          const [x, y] = g.sample(hsh(i, 21, g.seed), hsh(i, 22, g.seed));
          blob(c, x, y, g.cell * 0.5, '#3b4a8a', (0.1 + 0.06 * Math.sin(t * 0.8 + i)) * pow);
        }
      },
    },

    /* ---------- Lote 5: zonas novas ---------- */
    lava: {
      n: 'Lava', tint: '#ff4a10', base: 0.55, edge: '#ffb347', glow: true, g: 'elem', sug: 'fogo',
      draw(c, g, t, pow) {
        // a crosta escura em placas, com o brilho da lava pelas rachaduras
        c.globalCompositeOperation = 'lighter';
        const m = cnt(g, 1, 3, 16, pow);
        for (let i = 0; i < m; i++) {
          const [x, y] = g.sample(hsh(i, 41, g.seed), hsh(i, 42, g.seed));
          blob(c, x, y, g.cell * (0.6 + 0.2 * Math.sin(t * 0.9 + i)), '#ffb04a', (0.18 + 0.08 * Math.sin(t * 1.3 + i * 2)) * pow);
        }
        c.globalCompositeOperation = 'source-over';
        const n = cnt(g, 3, 5, 60, pow);
        for (let i = 0; i < n; i++) {
          const [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed));
          const r = g.cell * (0.18 + hsh(i, 3, g.seed) * 0.16);
          c.globalAlpha = 0.82 * pow; c.fillStyle = hsh(i, 4, g.seed) > 0.5 ? '#2a0d06' : '#3a1408';
          c.beginPath();
          for (let k = 0; k <= 6; k++) { const a = k / 6 * TAU + hsh(i, 5, g.seed), rr = r * (0.7 + 0.3 * hsh(i * 7 + (k % 6), 6, g.seed)); if (k) c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
          c.closePath(); c.fill();
        }
        // bolhas que estouram
        c.globalCompositeOperation = 'lighter';
        const b = cnt(g, 0.8, 2, 12, pow);
        for (let i = 0; i < b; i++) {
          const sp = 0.25 + hsh(i, 7, g.seed) * 0.3, ph = t * sp + hsh(i, 8, g.seed), life = ph % 1, cyc = Math.floor(ph);
          const [x, y] = g.sample(hsh(i + cyc * 11, 9, g.seed), hsh(i + cyc * 11, 10, g.seed));
          c.globalAlpha = (1 - life) * 0.8 * pow; c.strokeStyle = '#ffd27a'; c.lineWidth = Math.max(0.8, g.cell * 0.03);
          c.beginPath(); c.arc(x, y, g.cell * 0.12 * (0.3 + life), 0, TAU); c.stroke();
        }
      },
    },
    areia: {
      n: 'Areia movediça', tint: '#c9a15a', base: 0.42, edge: '#e8cf98', g: 'elem', sug: 'agarrado',
      draw(c, g, t, pow) {
        // o funil: escuro no meio, e a areia descendo em espiral para lá
        blob(c, g.cx, g.cy, g.inR * 0.6, '#4a3210', 0.55 * pow);
        c.strokeStyle = '#6b4a1a'; c.lineCap = 'round';
        for (let k = 0; k < 6; k++) {
          const f = ((k / 6) + t * 0.06) % 1, r = g.inR * (1 - f) * 0.95, a0 = t * 0.5 + k * 1.1 + f * 4;
          c.globalAlpha = (0.2 + 0.45 * f) * pow; c.lineWidth = Math.max(1, g.cell * 0.06 * (1 - f * 0.5));
          c.beginPath(); c.arc(g.cx, g.cy, Math.max(1, r), a0, a0 + Math.PI * 1.1); c.stroke();
        }
        const n = cnt(g, 6, 10, 90, pow);
        c.fillStyle = '#f6e2b0';
        for (let i = 0; i < n; i++) {
          const f = (((hsh(i, 2, g.seed) - t * 0.04) % 1) + 1) % 1, a0 = hsh(i, 1, g.seed) * TAU + t * 0.5 + f * 4, d = g.inR * 0.95 * f;
          c.globalAlpha = (0.3 + 0.5 * f) * pow;
          c.beginPath(); c.arc(g.cx + Math.cos(a0) * d, g.cy + Math.sin(a0) * d, Math.max(0.7, g.cell * 0.035), 0, TAU); c.fill();
        }
      },
    },
    tempestade: {
      n: 'Tempestade de raios', tint: '#2e3a66', base: 0.32, edge: '#a8b8ff', glow: true, g: 'elem', sug: 'atordoado',
      draw(c, g, t, pow) {
        const m = cnt(g, 1.2, 3, 14, pow);
        for (let i = 0; i < m; i++) {
          const [x, y] = g.sample(hsh(i, 11, g.seed), hsh(i, 12, g.seed));
          blob(c, x + Math.sin(t * 0.3 + i) * g.cell * 0.4, y, g.cell * (0.9 + hsh(i, 13, g.seed) * 0.6), '#1a2040', 0.3 * pow);
        }
        // chuva em diagonal
        c.strokeStyle = '#c9d6ff'; c.lineCap = 'round'; c.lineWidth = Math.max(0.6, g.cell * 0.018);
        const n = cnt(g, 7, 12, 110, pow);
        for (let i = 0; i < n; i++) {
          const ph = (t * (1.6 + hsh(i, 3, g.seed)) + hsh(i, 4, g.seed)) % 1;
          const [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed));
          const dy = (ph - 0.5) * g.cell * 1.2;
          c.globalAlpha = Math.sin(ph * Math.PI) * 0.45 * pow;
          c.beginPath(); c.moveTo(x + dy * 0.3, y + dy); c.lineTo(x + dy * 0.3 - g.cell * 0.08, y + dy - g.cell * 0.22); c.stroke();
        }
        // o raio, de vez em quando, com o clarão
        c.globalCompositeOperation = 'lighter';
        const fr = Math.floor(t * 1.6), on = hsh(fr, 5, g.seed) > 0.45, fase = t * 1.6 - fr;
        if (on && fase < 0.22) {
          const a = g.sample(hsh(fr, 6, g.seed), hsh(fr, 7, g.seed)), b = g.sample(hsh(fr, 8, g.seed), hsh(fr, 9, g.seed));
          const k = 1 - fase / 0.22;
          blob(c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, g.inR * 1.2, '#9fb4ff', 0.25 * k * pow);
          c.beginPath(); c.moveTo(a[0], a[1]);
          for (let s2 = 1; s2 < 7; s2++) { const f = s2 / 7; c.lineTo(a[0] + (b[0] - a[0]) * f + (hsh(s2, fr, g.seed) - 0.5) * g.cell * 0.6, a[1] + (b[1] - a[1]) * f + (hsh(s2, fr + 3, g.seed) - 0.5) * g.cell * 0.6); }
          c.lineTo(b[0], b[1]);
          c.globalAlpha = 0.35 * k * pow; c.strokeStyle = '#7aa2ff'; c.lineWidth = g.cell * 0.16; c.stroke();
          c.globalAlpha = 0.95 * k * pow; c.strokeStyle = '#f4f7ff'; c.lineWidth = Math.max(1, g.cell * 0.04); c.stroke();
        }
      },
    },
    nevasca: {
      n: 'Nevasca', tint: '#dcecff', base: 0.26, edge: '#ffffff', g: 'elem', sug: 'resfriado',
      draw(c, g, t, pow) {
        const m = cnt(g, 1.3, 3, 16, pow);
        for (let i = 0; i < m; i++) {
          const [x, y] = g.sample(hsh(i, 11, g.seed), hsh(i, 12, g.seed));
          blob(c, x + Math.sin(t * 0.8 + i) * g.cell * 0.6, y + Math.cos(t * 0.6 + i) * g.cell * 0.3, g.cell * (0.8 + hsh(i, 13, g.seed) * 0.6), '#ffffff', (0.16 + 0.06 * Math.sin(t + i)) * pow);
        }
        // flocos levados pelo vento
        c.fillStyle = '#ffffff';
        const n = cnt(g, 9, 14, 140, pow), span = g.R * 2.2;
        for (let i = 0; i < n; i++) {
          const sp = 0.25 + hsh(i, 3, g.seed) * 0.35, ph = (t * sp + hsh(i, 4, g.seed)) % 1;
          const off = (hsh(i, 1, g.seed) - 0.5) * span, along = (ph - 0.5) * span;
          const x = g.cx + along + Math.sin(t * 2 + i) * g.cell * 0.1, y = g.cy + off + along * 0.35;
          c.globalAlpha = Math.sin(ph * Math.PI) * 0.85 * pow;
          c.beginPath(); c.arc(x, y, Math.max(0.6, g.cell * (0.02 + hsh(i, 5, g.seed) * 0.03)), 0, TAU); c.fill();
        }
      },
    },
    acida: {
      n: 'Chuva ácida', tint: '#9acd32', base: 0.18, edge: '#d4ff6a', g: 'elem', sug: 'veneno',
      draw(c, g, t, pow) {
        c.strokeStyle = '#d9ff8a'; c.lineCap = 'round'; c.lineWidth = Math.max(0.6, g.cell * 0.02);
        const n = cnt(g, 6, 10, 90, pow);
        for (let i = 0; i < n; i++) {
          const ph = (t * (1.3 + hsh(i, 3, g.seed) * 0.8) + hsh(i, 4, g.seed)) % 1;
          const [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed));
          const dy = (ph - 0.6) * g.cell * 1.1;
          c.globalAlpha = Math.sin(ph * Math.PI) * 0.6 * pow;
          c.beginPath(); c.moveTo(x, y + dy); c.lineTo(x, y + dy - g.cell * 0.2); c.stroke();
        }
        // respingos que chiam no chão
        const b = cnt(g, 1.6, 3, 24, pow);
        for (let i = 0; i < b; i++) {
          const ph = t * (0.7 + hsh(i, 7, g.seed) * 0.5) + hsh(i, 8, g.seed), life = ph % 1, cyc = Math.floor(ph);
          const [x, y] = g.sample(hsh(i + cyc * 7, 9, g.seed), hsh(i + cyc * 7, 10, g.seed));
          c.globalAlpha = (1 - life) * 0.7 * pow; c.strokeStyle = '#eaff9a';
          c.beginPath(); c.ellipse(x, y, g.cell * 0.18 * life + 0.5, g.cell * 0.08 * life + 0.5, 0, 0, TAU); c.stroke();
          blob(c, x, y - life * g.cell * 0.15, g.cell * 0.06, '#c6f06a', (1 - life) * 0.5 * pow);
        }
      },
    },
    escuridao: {
      n: 'Escuridão mágica', tint: '#020104', base: 0.8, edge: '#4a2f7a', g: 'magia', sug: 'cego',
      draw(c, g, t, pow) {
        const n = cnt(g, 2, 4, 30, pow);
        for (let i = 0; i < n; i++) {
          const [x, y] = g.sample(0.6 + hsh(i, 1, g.seed) * 0.4, hsh(i, 2, g.seed) + t * 0.02);
          blob(c, x, y, g.cell * (0.5 + hsh(i, 5, g.seed) * 0.6), i % 3 ? '#000000' : '#2a1648', (0.4 + 0.15 * Math.sin(t * 0.7 + i)) * pow);
        }
        // fiapos roxos girando na borda
        c.strokeStyle = '#6a45a8'; c.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * TAU + t * 0.25;
          c.globalAlpha = (0.2 + 0.15 * Math.sin(t + i)) * pow; c.lineWidth = Math.max(0.8, g.cell * 0.03);
          c.beginPath(); c.arc(g.cx, g.cy, g.inR * (0.75 + 0.15 * Math.sin(t * 0.6 + i)), a, a + 0.7); c.stroke();
        }
      },
    },
    teia: {
      n: 'Teia', tint: '#d8d8d8', base: 0.07, edge: '#f4f4f4', g: 'magia', sug: 'emaranhado',
      draw(c, g, t, pow) {
        // a teia: raios saindo do meio e voltas ligando os raios, que brilham de leve
        const raios = 12, r = g.R * 1.05, brilho = 0.5 + 0.5 * Math.sin(t * 1.4 + g.seed);
        c.strokeStyle = '#f2f2f2'; c.lineCap = 'round';
        c.globalAlpha = (0.45 + 0.15 * brilho) * pow; c.lineWidth = Math.max(0.6, g.cell * 0.018);
        const ang = k => k / raios * TAU + hsh(k, 1, g.seed) * 0.2;
        c.beginPath();
        for (let k = 0; k < raios; k++) { c.moveTo(g.cx, g.cy); c.lineTo(g.cx + Math.cos(ang(k)) * r, g.cy + Math.sin(ang(k)) * r); }
        c.stroke();
        for (let v = 1; v <= 7; v++) {
          const rv = r * v / 7.5;
          c.globalAlpha = (0.3 + 0.2 * brilho) * pow;
          c.beginPath();
          for (let k = 0; k <= raios; k++) {
            const a0 = ang(k % raios), a1 = ang((k + 1) % raios) + (k + 1 === raios ? TAU : 0);
            const p0 = [g.cx + Math.cos(a0) * rv, g.cy + Math.sin(a0) * rv];
            if (!k) c.moveTo(p0[0], p0[1]);
            if (k < raios) { const am = (a0 + a1) / 2, p1 = [g.cx + Math.cos(a1) * rv, g.cy + Math.sin(a1) * rv]; c.quadraticCurveTo(g.cx + Math.cos(am) * rv * 0.9, g.cy + Math.sin(am) * rv * 0.9, p1[0], p1[1]); }
          }
          c.stroke();
        }
        // gotas de orvalho
        const n = cnt(g, 2, 4, 30, pow);
        for (let i = 0; i < n; i++) { const [x, y] = g.sample(hsh(i, 3, g.seed), hsh(i, 4, g.seed)); blob(c, x, y, g.cell * 0.05, '#ffffff', (0.3 + 0.5 * Math.max(0, Math.sin(t * 1.2 + i * 2.3))) * pow); }
      },
    },
    barreira: {
      n: 'Barreira de força', tint: '#5fd0ff', base: 0.1, edge: '#bff0ff', glow: true, g: 'magia', sug: 'escudo',
      draw(c, g, t, pow) {
        c.globalCompositeOperation = 'lighter';
        // grade de hexágonos, com uma onda de brilho que passa
        const s0 = g.cell * 0.42, w = s0 * Math.sqrt(3), hh = s0 * 1.5, x0 = g.cx - g.R - w, y0 = g.cy - g.R - hh;
        const cols = Math.ceil((g.R * 2 + w * 2) / w) + 1, rows = Math.ceil((g.R * 2 + hh * 2) / hh) + 1;
        c.strokeStyle = '#bff0ff'; c.lineWidth = Math.max(0.6, g.cell * 0.02);
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
          const x = x0 + i * w + (j % 2) * w / 2, y = y0 + j * hh;
          const d = Math.hypot(x - g.cx, y - g.cy) / Math.max(1, g.R), onda = Math.max(0, Math.sin((d - t * 0.5) * TAU * 1.2));
          c.globalAlpha = (0.12 + 0.45 * onda * onda) * pow;
          c.beginPath();
          for (let k = 0; k <= 6; k++) { const a = k / 6 * TAU + Math.PI / 6, px = x + Math.cos(a) * s0 * 0.92, py = y + Math.sin(a) * s0 * 0.92; if (k) c.lineTo(px, py); else c.moveTo(px, py); }
          c.stroke();
        }
        blob(c, g.cx, g.cy, g.inR * 1.1, '#7fdcff', (0.08 + 0.04 * Math.sin(t * 2)) * pow);
      },
    },
    circulo: {
      n: 'Círculo arcano', tint: '#9a4fff', base: 0.1, edge: '#e6c6ff', glow: true, g: 'magia', sug: 'foco',
      draw(c, g, t, pow) {
        c.globalCompositeOperation = 'lighter';
        blob(c, g.cx, g.cy, g.inR * 0.9, '#b27aff', (0.12 + 0.08 * Math.sin(t * 1.5)) * pow);
        runeRing(c, g, t * 0.15, '#e6c6ff', 0.8 * pow, 5, 2);
        runeRing(c, { cx: g.cx, cy: g.cy, inR: g.inR * 0.62, cell: g.cell }, -t * 0.3, '#c99bff', 0.7 * pow, 6, 1);
        runeRing(c, { cx: g.cx, cy: g.cy, inR: g.inR * 0.3, cell: g.cell }, t * 0.5, '#f2e4ff', 0.6 * pow, 3, 1);
        // glifos que piscam na volta de fora
        const r = g.inR * 0.93;
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * TAU + t * 0.15, tw = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.7);
          blob(c, g.cx + Math.cos(a) * r, g.cy + Math.sin(a) * r, g.cell * 0.12, '#f0dcff', tw * 0.7 * pow);
        }
      },
    },
    silencio: {
      n: 'Silêncio', tint: '#6c7a96', base: 0.16, edge: '#c9d3e6', g: 'magia', sug: 'silencio',
      draw(c, g, t, pow) {
        // anéis que encolhem para o meio: o som sumindo
        c.strokeStyle = '#dfe6f2';
        for (let k = 0; k < 4; k++) {
          const f = ((k / 4) + t * 0.12) % 1, r = g.inR * (1 - f);
          c.globalAlpha = f * 0.35 * pow; c.lineWidth = Math.max(0.8, g.cell * 0.03);
          c.beginPath(); c.arc(g.cx, g.cy, Math.max(1, r), 0, TAU); c.stroke();
        }
        const m = cnt(g, 1, 2, 10, pow);
        for (let i = 0; i < m; i++) { const [x, y] = g.sample(hsh(i, 11, g.seed), hsh(i, 12, g.seed)); blob(c, x, y, g.cell * 0.9, '#aab6cc', 0.12 * pow); }
      },
    },
    toxica: {
      n: 'Nuvem tóxica', tint: '#7fbf2a', base: 0.3, edge: '#c6f06a', g: 'natureza', sug: 'veneno',
      draw(c, g, t, pow) {
        const n = cnt(g, 2.6, 5, 40, pow);
        for (let i = 0; i < n; i++) {
          const [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed));
          const dx = Math.sin(t * (0.15 + hsh(i, 3, g.seed) * 0.15) + i) * g.cell * 0.6, dy = Math.cos(t * (0.12 + hsh(i, 4, g.seed) * 0.1) + i * 1.3) * g.cell * 0.4;
          blob(c, x + dx, y + dy, g.cell * (0.7 + hsh(i, 5, g.seed) * 0.8), i % 3 ? '#cdf274' : '#3e6a12', (0.34 + 0.1 * Math.sin(t * 0.5 + i)) * pow);
        }
        c.fillStyle = '#e6ff9a';
        const b = cnt(g, 2, 3, 24, pow);
        for (let i = 0; i < b; i++) {
          const ph = (t * 0.2 + hsh(i, 7, g.seed)) % 1, [x, y] = g.sample(hsh(i, 8, g.seed), hsh(i, 9, g.seed));
          c.globalAlpha = Math.sin(ph * Math.PI) * 0.5 * pow;
          c.beginPath(); c.arc(x, y - ph * g.cell * 0.4, Math.max(0.6, g.cell * 0.03), 0, TAU); c.fill();
        }
      },
    },
    espinhos: {
      n: 'Espinhos e raízes', tint: '#3d5a2a', base: 0.24, edge: '#8aa85a', g: 'natureza', sug: 'emaranhado',
      draw(c, g, t, pow) {
        const n = cnt(g, 1.6, 3, 22, pow);
        c.lineCap = 'round';
        for (let i = 0; i < n; i++) {
          const [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed));
          const a = hsh(i, 3, g.seed) * TAU, L = g.cell * (0.8 + hsh(i, 4, g.seed) * 0.9), bal = Math.sin(t * 0.8 + i) * 0.12;
          const ex = x + Math.cos(a + bal) * L, ey = y + Math.sin(a + bal) * L, mx = (x + ex) / 2 + Math.cos(a + 1.6) * L * 0.25, my = (y + ey) / 2 + Math.sin(a + 1.6) * L * 0.25;
          c.globalAlpha = 0.85 * pow; c.strokeStyle = '#4a3218'; c.lineWidth = Math.max(1, g.cell * 0.07);
          c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
          c.strokeStyle = '#6b8f3a'; c.lineWidth = Math.max(0.6, g.cell * 0.025); c.stroke();
          // os espinhos ao longo da raiz
          c.fillStyle = '#d8c79a';
          for (let k = 1; k < 5; k++) {
            const f = k / 5, px = (1 - f) * (1 - f) * x + 2 * (1 - f) * f * mx + f * f * ex, py = (1 - f) * (1 - f) * y + 2 * (1 - f) * f * my + f * f * ey;
            const sa = a + (k % 2 ? 1.57 : -1.57), sz = g.cell * 0.07;
            c.beginPath(); c.moveTo(px + Math.cos(sa + 1.4) * sz * 0.4, py + Math.sin(sa + 1.4) * sz * 0.4); c.lineTo(px + Math.cos(sa) * sz * 1.6, py + Math.sin(sa) * sz * 1.6); c.lineTo(px + Math.cos(sa - 1.4) * sz * 0.4, py + Math.sin(sa - 1.4) * sz * 0.4); c.closePath(); c.fill();
          }
        }
      },
    },
    esporos: {
      n: 'Esporos', tint: '#9a6ac0', base: 0.14, edge: '#e2c2f2', glow: true, g: 'natureza', sug: 'confuso',
      draw(c, g, t, pow) {
        c.globalCompositeOperation = 'lighter';
        const n = cnt(g, 5, 8, 80, pow);
        for (let i = 0; i < n; i++) {
          const sp = 0.08 + hsh(i, 3, g.seed) * 0.12, ph = t * sp + hsh(i, 4, g.seed), life = ph % 1, cyc = Math.floor(ph);
          const [x, y] = g.sample(hsh(i + cyc * 13, 1, g.seed), hsh(i + cyc * 13, 2, g.seed));
          const dx = Math.sin(t * 0.9 + i) * g.cell * 0.15;
          blob(c, x + dx, y - life * g.cell * 0.6, g.cell * (0.05 + hsh(i, 5, g.seed) * 0.07), i % 3 ? '#e9b8ff' : '#b8ffdf', Math.sin(life * Math.PI) * 0.75 * pow);
        }
      },
    },
    pantano: {
      n: 'Pântano', tint: '#3f4a22', base: 0.46, edge: '#7a8a4a', g: 'natureza', sug: 'lento',
      draw(c, g, t, pow) {
        const m = cnt(g, 1.4, 3, 18, pow);
        for (let i = 0; i < m; i++) {
          const [x, y] = g.sample(hsh(i, 11, g.seed), hsh(i, 12, g.seed));
          blob(c, x, y, g.cell * (0.6 + hsh(i, 13, g.seed) * 0.6), i % 2 ? '#2a3418' : '#5a6a2a', 0.3 * pow);
        }
        // folhas e lodo boiando
        const f = cnt(g, 1, 2, 14, pow);
        for (let i = 0; i < f; i++) {
          const [x, y] = g.sample(hsh(i, 21, g.seed), hsh(i, 22, g.seed));
          c.globalAlpha = 0.7 * pow; c.fillStyle = '#5f8a3a';
          c.beginPath(); c.arc(x + Math.sin(t * 0.2 + i) * g.cell * 0.05, y, g.cell * 0.13, 0.4, TAU - 0.4); c.lineTo(x, y); c.closePath(); c.fill();
        }
        // bolhas de gás
        const b = cnt(g, 1.2, 3, 18, pow);
        c.strokeStyle = '#b8c98a';
        for (let i = 0; i < b; i++) {
          const ph = t * (0.3 + hsh(i, 7, g.seed) * 0.3) + hsh(i, 8, g.seed), life = ph % 1, cyc = Math.floor(ph);
          const [x, y] = g.sample(hsh(i + cyc * 9, 9, g.seed), hsh(i + cyc * 9, 10, g.seed));
          c.globalAlpha = (life < 0.85 ? 0.6 : (1 - life) / 0.15 * 0.6) * pow; c.lineWidth = Math.max(0.6, g.cell * 0.02);
          c.beginPath(); c.arc(x, y, g.cell * 0.09 * (0.3 + life * 0.7), 0, TAU); c.stroke();
        }
      },
    },
    aura: {
      n: 'Aura sagrada', tint: '#ffe9a0', base: 0.12, edge: '#fff4c8', glow: true, g: 'sagrado', sug: 'bencao',
      draw(c, g, t, pow) {
        c.globalCompositeOperation = 'lighter';
        const p = 0.5 + 0.5 * Math.sin(t * 1.1);
        blob(c, g.cx, g.cy, g.inR * (1.05 + 0.1 * p), '#ffe7a0', (0.22 + 0.1 * p) * pow);
        blob(c, g.cx, g.cy, g.inR * 0.5, '#fff6d6', 0.2 * pow);
        const n = cnt(g, 2, 4, 30, pow);
        for (let i = 0; i < n; i++) {
          const ph = (t * (0.15 + hsh(i, 3, g.seed) * 0.15) + hsh(i, 4, g.seed)) % 1;
          const [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed));
          blob(c, x, y - ph * g.cell * 0.5, g.cell * 0.07, '#fff8de', Math.sin(ph * Math.PI) * 0.8 * pow);
        }
      },
    },
    consagrado: {
      n: 'Chão consagrado', tint: '#f5d98a', base: 0.13, edge: '#fff1c2', glow: true, g: 'sagrado', sug: 'bencao',
      draw(c, g, t, pow) {
        c.globalCompositeOperation = 'lighter';
        // marcas sagradas no chão, em grade, acendendo uma de cada vez
        const passo = g.cell * 0.9, i0 = Math.floor((g.cx - g.R) / passo), i1 = Math.ceil((g.cx + g.R) / passo), j0 = Math.floor((g.cy - g.R) / passo), j1 = Math.ceil((g.cy + g.R) / passo);
        c.strokeStyle = '#fff1c2'; c.lineCap = 'round'; c.lineWidth = Math.max(0.8, g.cell * 0.03);
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const x = (i + 0.5) * passo, y = (j + 0.5) * passo, k = hsh(i, j, g.seed);
          const a = (0.15 + 0.55 * Math.max(0, Math.sin(t * 0.9 + k * TAU))) * pow, s = g.cell * 0.12;
          c.globalAlpha = a;
          c.beginPath(); c.moveTo(x, y - s * 1.3); c.lineTo(x, y + s * 1.3); c.moveTo(x - s, y - s * 0.4); c.lineTo(x + s, y - s * 0.4); c.stroke();
        }
        blob(c, g.cx, g.cy, g.inR, '#ffe6a0', (0.1 + 0.05 * Math.sin(t)) * pow);
      },
    },
    chamasNegras: {
      n: 'Chamas negras', tint: '#1a0626', base: 0.32, edge: '#a35cff', glow: true, g: 'sagrado', sug: 'fogo',
      draw(c, g, t, pow) {
        const n = cnt(g, 6, 10, 80, pow);
        // primeiro o escuro das chamas; depois a borda roxa que brilha
        for (let pass = 0; pass < 2; pass++) {
          c.globalCompositeOperation = pass ? 'lighter' : 'source-over';
          for (let i = 0; i < n; i++) {
            const sp = 0.5 + hsh(i, 3, g.seed) * 0.6, ph = t * sp + hsh(i, 4, g.seed), life = ph % 1, cyc = Math.floor(ph);
            const [x, y] = g.sample(hsh(i + cyc * 17, 1, g.seed), hsh(i + cyc * 17, 2, g.seed));
            const r = g.cell * (0.2 + hsh(i, 5, g.seed) * 0.28) * (1 - life * 0.55);
            if (pass) blob(c, x, y - life * g.cell * 0.3, r * 0.7, life < 0.5 ? '#c78bff' : '#7a2fd6', Math.sin(life * Math.PI) * 0.35 * pow);
            else blob(c, x + Math.sin(t * 3 + i) * g.cell * 0.05, y - life * g.cell * 0.3, r, '#08020e', Math.sin(life * Math.PI) * 0.7 * pow);
          }
        }
      },
    },
    maldicao: {
      n: 'Maldição', tint: '#3a0f2c', base: 0.3, edge: '#d0407a', g: 'sagrado', sug: 'maldicao',
      draw(c, g, t, pow) {
        const n = cnt(g, 2, 4, 30, pow);
        for (let i = 0; i < n; i++) {
          const ang = hsh(i, 1, g.seed) * TAU + t * (0.2 + hsh(i, 3, g.seed) * 0.2) * (i % 2 ? 1 : -1), d = g.inR * (0.3 + hsh(i, 2, g.seed) * 0.7);
          blob(c, g.cx + Math.cos(ang) * d, g.cy + Math.sin(ang) * d, g.cell * (0.5 + hsh(i, 5, g.seed) * 0.5), i % 3 ? '#1a0410' : '#6a1838', (0.3 + 0.1 * Math.sin(t + i)) * pow);
        }
        c.globalCompositeOperation = 'lighter';
        runeRing(c, g, -t * 0.12, '#e0506a', (0.45 + 0.15 * Math.sin(t * 1.7)) * pow, 7, 3);
      },
    },

    /* ---------- Lote 7: zonas novas ----------
       Além do desenho, cada uma diz a regra (regra: o texto do painel). As que são só lembrete (lembra) avisam o mestre
       quando alguém começa a vez dentro delas; as de condição (cond) já nascem com ela guardada, para a pergunta do
       começo da vez; bloqueia e barra viram parede de visão e de passagem; pv são os pontos de vida da muralha. */
    gelado: {
      n: 'Chão congelado', tint: '#bfe6ff', base: 0.3, edge: '#f0faff', g: 'elem', sug: 'caido', lembra: true,
      regra: 'o chão escorrega: quem corre pode cair',
      draw(c, g, t, pow) {
        const m = cnt(g, 0.8, 2, 10, pow);
        for (let i = 0; i < m; i++) {
          const [x, y] = g.sample(hsh(i, 11, g.seed), hsh(i, 12, g.seed));
          blob(c, x + Math.sin(t * 0.25 + i) * g.cell * 0.4, y, g.cell * (0.9 + hsh(i, 13, g.seed) * 0.7), '#ffffff', (0.14 + 0.06 * Math.sin(t * 0.6 + i)) * pow);
        }
        // as rachaduras no gelo (fixas, pela semente)
        c.strokeStyle = '#ffffff'; c.lineCap = 'round'; c.lineJoin = 'round';
        const n = cnt(g, 1.4, 3, 18, pow);
        for (let i = 0; i < n; i++) {
          let [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed)), a = hsh(i, 3, g.seed) * TAU;
          c.globalAlpha = 0.55 * pow; c.lineWidth = Math.max(0.6, g.cell * 0.018);
          c.beginPath(); c.moveTo(x, y);
          for (let s = 0; s < 5; s++) { a += (hsh(i * 7 + s, 4, g.seed) - 0.5) * 1.2; const L = g.cell * (0.15 + hsh(i * 7 + s, 5, g.seed) * 0.25); x += Math.cos(a) * L; y += Math.sin(a) * L; c.lineTo(x, y); }
          c.stroke();
        }
        // brilhos que piscam
        c.globalCompositeOperation = 'lighter';
        const b = cnt(g, 2, 3, 26, pow);
        for (let i = 0; i < b; i++) {
          const tw = Math.max(0, Math.sin(t * (1.3 + hsh(i, 7, g.seed)) + hsh(i, 8, g.seed) * TAU));
          if (tw < 0.2) continue;
          const [x, y] = g.sample(hsh(i, 9, g.seed), hsh(i, 10, g.seed)), s = g.cell * 0.08 * tw;
          c.globalAlpha = tw * 0.9 * pow; c.lineWidth = Math.max(0.6, g.cell * 0.02);
          c.beginPath(); c.moveTo(x - s, y); c.lineTo(x + s, y); c.moveTo(x, y - s); c.lineTo(x, y + s); c.stroke();
        }
      },
    },
    fumaca: {
      n: 'Fumaça', tint: '#4d5258', base: 0.62, edge: '#a3aab3', g: 'elem', bloqueia: true,
      regra: 'tapa a visão de todos: ninguém enxerga através dela',
      draw(c, g, t, pow) {
        // rolos de fumaça, em dois tons, girando devagar e subindo
        const n = cnt(g, 2.6, 6, 44, pow);
        for (let i = 0; i < n; i++) {
          const [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed));
          const sp = (0.1 + hsh(i, 3, g.seed) * 0.12) * (i % 2 ? 1 : -1);
          const dx = Math.cos(t * sp + i * 1.9) * g.cell * 0.55, dy = Math.sin(t * sp + i * 1.9) * g.cell * 0.4 - ((t * 0.05 + hsh(i, 4, g.seed)) % 1) * g.cell * 0.2;
          blob(c, x + dx, y + dy, g.cell * (0.8 + hsh(i, 5, g.seed) * 0.9), i % 3 ? '#8a9098' : '#3c4046', (0.32 + 0.1 * Math.sin(t * 0.4 + i)) * pow);
        }
      },
    },
    brasas: {
      n: 'Brasas', tint: '#2a1208', base: 0.5, edge: '#ff8a3a', glow: true, g: 'elem', sug: 'fogo', lembra: true,
      regra: 'queimam quem pisa',
      draw(c, g, t, pow) {
        // carvão em pedaços
        const m = cnt(g, 2.5, 4, 40, pow);
        for (let i = 0; i < m; i++) {
          const [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed)), r = g.cell * (0.1 + hsh(i, 3, g.seed) * 0.12);
          c.globalAlpha = 0.8 * pow; c.fillStyle = hsh(i, 4, g.seed) > 0.5 ? '#1a0a05' : '#2e1408';
          c.beginPath();
          for (let k = 0; k <= 5; k++) { const a = k / 5 * TAU + hsh(i, 5, g.seed), rr = r * (0.7 + 0.3 * hsh(i * 5 + (k % 5), 6, g.seed)); if (k) c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
          c.closePath(); c.fill();
        }
        // o brilho das brasas, pulsando
        c.globalCompositeOperation = 'lighter';
        const n = cnt(g, 4, 6, 60, pow);
        for (let i = 0; i < n; i++) {
          const [x, y] = g.sample(hsh(i, 7, g.seed), hsh(i, 8, g.seed)), p = 0.5 + 0.5 * Math.sin(t * (1.2 + hsh(i, 9, g.seed) * 1.8) + i);
          blob(c, x, y, g.cell * (0.1 + 0.08 * p), p > 0.6 ? '#ffb347' : '#ff5a1a', (0.35 + 0.5 * p) * pow);
        }
        // fagulhas subindo
        const f = cnt(g, 1.6, 2, 24, pow);
        for (let i = 0; i < f; i++) {
          const ph = t * (0.5 + hsh(i, 11, g.seed) * 0.5) + hsh(i, 12, g.seed), life = ph % 1, cyc = Math.floor(ph);
          const [x, y] = g.sample(hsh(i + cyc * 7, 13, g.seed), hsh(i + cyc * 7, 14, g.seed));
          blob(c, x + Math.sin(t * 4 + i) * g.cell * 0.05, y - life * g.cell * 0.6, g.cell * 0.04, '#ffd27a', Math.sin(life * Math.PI) * 0.9 * pow);
        }
      },
    },
    cristais: {
      n: 'Muralha de cristais de gelo', tint: '#8fd4ff', base: 0.42, edge: '#effaff', glow: true, g: 'elem', bloqueia: true, barra: true, pv: 30,
      regra: 'barra a passagem e a visão até quebrar',
      draw(c, g, t, pow) {
        // prismas compridos, apertados, com a luz correndo neles
        const n = cnt(g, 3.2, 5, 70, pow);
        c.lineJoin = 'round';
        for (let i = 0; i < n; i++) {
          const [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed));
          const a = -Math.PI / 2 + (hsh(i, 3, g.seed) - 0.5) * 1.1, L = g.cell * (0.35 + hsh(i, 4, g.seed) * 0.4), w = L * (0.22 + hsh(i, 5, g.seed) * 0.12);
          const ux = Math.cos(a), uy = Math.sin(a), vx = -uy, vy = ux;
          const pts = [[x - vx * w, y - vy * w], [x + ux * L * 0.75 - vx * w * 0.8, y + uy * L * 0.75 - vy * w * 0.8], [x + ux * L, y + uy * L], [x + ux * L * 0.75 + vx * w * 0.8, y + uy * L * 0.75 + vy * w * 0.8], [x + vx * w, y + vy * w]];
          c.globalAlpha = 0.75 * pow; c.fillStyle = hsh(i, 6, g.seed) > 0.5 ? '#bfe8ff' : '#7fc4ee';
          c.beginPath(); pts.forEach((q, k) => (k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.fill();
          c.globalAlpha = 0.6 * pow; c.strokeStyle = '#ffffff'; c.lineWidth = Math.max(0.6, g.cell * 0.018); c.stroke();
          c.globalAlpha = (0.3 + 0.4 * Math.max(0, Math.sin(t * 1.2 + i * 0.7))) * pow;
          c.beginPath(); c.moveTo(x, y); c.lineTo(x + ux * L, y + uy * L); c.stroke();
        }
        c.globalCompositeOperation = 'lighter';
        const b = cnt(g, 1.5, 3, 20, pow);
        for (let i = 0; i < b; i++) { const tw = Math.max(0, Math.sin(t * (1.1 + hsh(i, 7, g.seed)) + i * 2)), [x, y] = g.sample(hsh(i, 8, g.seed), hsh(i, 9, g.seed)); blob(c, x, y, g.cell * 0.12 * tw, '#ffffff', tw * 0.8 * pow); }
      },
    },
    cinzas: {
      n: 'Cinzas vulcânicas', tint: '#302a26', base: 0.42, edge: '#a39282', g: 'elem', sug: 'ofuscado', lembra: true,
      regra: 'o ar arde: difícil de ver e de respirar',
      draw(c, g, t, pow) {
        const m = cnt(g, 1.6, 3, 20, pow);
        for (let i = 0; i < m; i++) { const [x, y] = g.sample(hsh(i, 11, g.seed), hsh(i, 12, g.seed)); blob(c, x + Math.sin(t * 0.2 + i) * g.cell * 0.4, y, g.cell * (0.8 + hsh(i, 13, g.seed) * 0.6), i % 2 ? '#1e1a17' : '#5a524a', 0.3 * pow); }
        // flocos de cinza caindo, levados de leve
        const n = cnt(g, 7, 10, 100, pow);
        for (let i = 0; i < n; i++) {
          const ph = (t * (0.18 + hsh(i, 3, g.seed) * 0.2) + hsh(i, 4, g.seed)) % 1, [x0, y0] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed));
          c.globalAlpha = Math.sin(ph * Math.PI) * 0.7 * pow; c.fillStyle = hsh(i, 5, g.seed) > 0.7 ? '#e8e0d8' : '#8a8078';
          c.beginPath(); c.arc(x0 + Math.sin(t * 0.8 + i) * g.cell * 0.15, y0 + (ph - 0.5) * g.cell * 1.2, Math.max(0.6, g.cell * (0.015 + hsh(i, 6, g.seed) * 0.025)), 0, TAU); c.fill();
        }
        // uma brasa ou outra
        c.globalCompositeOperation = 'lighter';
        const b = cnt(g, 0.6, 1, 8, pow);
        for (let i = 0; i < b; i++) { const ph = (t * 0.35 + hsh(i, 7, g.seed)) % 1, [x, y] = g.sample(hsh(i, 8, g.seed), hsh(i, 9, g.seed)); blob(c, x, y + (ph - 0.5) * g.cell, g.cell * 0.05, '#ff8a3a', Math.sin(ph * Math.PI) * 0.8 * pow); }
      },
    },
    correnteza: {
      n: 'Correnteza', tint: '#1c5f92', base: 0.34, edge: '#8fd0ff', g: 'elem', lembra: true,
      regra: 'empurra para o lado da seta (a bolinha da borda gira a seta)',
      draw(c, g, t, pow) {
        // a água correndo na direção do efeito
        c.strokeStyle = '#cfeaff'; c.lineCap = 'round';
        const n = cnt(g, 4, 8, 60, pow), span = g.R * 2.2;
        for (let i = 0; i < n; i++) {
          const sp = 0.4 + hsh(i, 3, g.seed) * 0.4, ph = (t * sp + hsh(i, 4, g.seed)) % 1;
          const off = (hsh(i, 1, g.seed) - 0.5) * span, along = (ph - 0.5) * span;
          const bx = g.cx + g.cs * along - g.sn * off, by = g.cy + g.sn * along + g.cs * off;
          const len = g.cell * (0.4 + hsh(i, 5, g.seed) * 0.6), wv = Math.sin(t * 3 + i) * g.cell * 0.05;
          c.globalAlpha = Math.sin(ph * Math.PI) * 0.55 * pow; c.lineWidth = Math.max(0.8, g.cell * 0.035);
          c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx + g.cs * len * 0.5 - g.sn * wv, by + g.sn * len * 0.5 + g.cs * wv, bx + g.cs * len, by + g.sn * len); c.stroke();
        }
        // a seta, de leve, no meio
        const L = Math.min(g.inR * 1.2, g.cell * 2.2), ax = g.cx + g.cs * L * 0.5, ay = g.cy + g.sn * L * 0.5, bx = g.cx - g.cs * L * 0.5, by = g.cy - g.sn * L * 0.5, s = L * 0.25;
        c.globalAlpha = (0.3 + 0.1 * Math.sin(t * 2)) * pow; c.strokeStyle = '#e8f6ff'; c.lineWidth = Math.max(1.2, g.cell * 0.07); c.lineJoin = 'round';
        c.beginPath(); c.moveTo(bx, by); c.lineTo(ax, ay);
        c.moveTo(ax - g.cs * s - g.sn * s * 0.7, ay - g.sn * s + g.cs * s * 0.7); c.lineTo(ax, ay); c.lineTo(ax - g.cs * s + g.sn * s * 0.7, ay - g.sn * s - g.cs * s * 0.7); c.stroke();
      },
    },
    aguaEletrica: {
      n: 'Água eletrificada', tint: '#1c4f8a', base: 0.32, edge: '#cfe0ff', glow: true, g: 'elem', sug: 'eletrizado', lembra: true,
      regra: 'dá choque em quem está dentro',
      draw(c, g, t, pow) {
        // as ondas da água
        const n = cnt(g, 0.8, 2, 12, pow);
        c.strokeStyle = '#bfe2ff';
        for (let i = 0; i < n; i++) {
          const ph = t * (0.25 + hsh(i, 3, g.seed) * 0.2) + hsh(i, 4, g.seed), life = ph % 1, cyc = Math.floor(ph);
          const [x, y] = g.sample(hsh(i + cyc * 13, 1, g.seed), hsh(i + cyc * 13, 2, g.seed));
          c.globalAlpha = (1 - life) * 0.45 * pow; c.lineWidth = Math.max(0.8, g.cell * 0.03);
          c.beginPath(); c.arc(x, y, life * g.cell, 0, TAU); c.stroke();
        }
        // faíscas correndo pela água
        c.globalCompositeOperation = 'lighter'; c.lineCap = c.lineJoin = 'round';
        const fr = Math.floor(t * 9), k = cnt(g, 1.2, 2, 14, pow);
        for (let i = 0; i < k; i++) {
          if (hsh(i, fr, g.seed) < 0.4) continue;
          const a = g.sample(hsh(i, fr + 1, g.seed), hsh(i, fr + 2, g.seed)), L = g.cell * (0.4 + hsh(i, fr + 3, g.seed) * 0.5), ang = hsh(i, fr + 4, g.seed) * TAU;
          c.beginPath(); c.moveTo(a[0], a[1]);
          for (let s = 1; s <= 4; s++) { const f = s / 4; c.lineTo(a[0] + Math.cos(ang) * L * f + (hsh(i * 5 + s, fr, g.seed) - 0.5) * g.cell * 0.25, a[1] + Math.sin(ang) * L * f + (hsh(i * 5 + s, fr + 7, g.seed) - 0.5) * g.cell * 0.25); }
          c.globalAlpha = 0.3 * pow; c.strokeStyle = '#7aa2ff'; c.lineWidth = g.cell * 0.09; c.stroke();
          c.globalAlpha = 0.9 * pow; c.strokeStyle = '#f0f5ff'; c.lineWidth = Math.max(0.8, g.cell * 0.025); c.stroke();
        }
      },
    },
    vortice: {
      n: 'Vórtice', tint: '#1e2a48', base: 0.32, edge: '#9ab8ff', glow: true, g: 'magia', lembra: true,
      regra: 'puxa para o centro',
      draw(c, g, t, pow) {
        blob(c, g.cx, g.cy, g.inR * 0.45, '#05070f', 0.6 * pow);
        c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
        // os braços da espiral, girando
        for (let k = 0; k < 5; k++) {
          c.globalAlpha = 0.5 * pow; c.strokeStyle = k % 2 ? '#7fa2ff' : '#c9d8ff'; c.lineWidth = Math.max(0.8, g.cell * 0.04);
          c.beginPath();
          for (let s = 0; s <= 24; s++) { const f = s / 24, r = g.inR * (0.12 + 0.88 * f), a = t * 1.1 + k / 5 * TAU + (1 - f) * 3.2; if (s) c.lineTo(g.cx + Math.cos(a) * r, g.cy + Math.sin(a) * r); else c.moveTo(g.cx + Math.cos(a) * r, g.cy + Math.sin(a) * r); }
          c.stroke();
        }
        // o que está sendo puxado
        const n = cnt(g, 3.5, 6, 56, pow);
        for (let i = 0; i < n; i++) {
          const life = (t * (0.25 + hsh(i, 3, g.seed) * 0.3) + hsh(i, 4, g.seed)) % 1, d = g.inR * (1 - life * life), a = hsh(i, 1, g.seed) * TAU + life * 4 + t * 0.6;
          blob(c, g.cx + Math.cos(a) * d, g.cy + Math.sin(a) * d, g.cell * (0.06 + 0.04 * (1 - life)), '#dfe8ff', Math.sin(life * Math.PI) * 0.8 * pow);
        }
      },
    },
    gravidade: {
      n: 'Gravidade pesada', tint: '#241a36', base: 0.38, edge: '#b08aff', g: 'magia', sug: 'lento', lembra: true,
      regra: 'tudo pesa: anda-se a metade, sem pular nem voar',
      draw(c, g, t, pow) {
        // anéis que afundam para o meio
        c.strokeStyle = '#c9a8ff';
        for (let k = 0; k < 5; k++) {
          const f = ((k / 5) + t * 0.18) % 1, r = g.inR * (1 - f);
          c.globalAlpha = (0.15 + f * 0.35) * pow; c.lineWidth = Math.max(1, g.cell * 0.05 * (1 - f * 0.6));
          c.beginPath(); c.arc(g.cx, g.cy, Math.max(1, r), 0, TAU); c.stroke();
        }
        blob(c, g.cx, g.cy, g.inR * 0.5, '#0e0818', 0.35 * pow);
        // pedrinhas caindo depressa
        c.fillStyle = '#e2d4ff';
        const n = cnt(g, 3, 5, 44, pow);
        for (let i = 0; i < n; i++) {
          const ph = (t * (1.4 + hsh(i, 3, g.seed)) + hsh(i, 4, g.seed)) % 1, [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed));
          c.globalAlpha = Math.sin(ph * Math.PI) * 0.6 * pow;
          c.fillRect(x - g.cell * 0.015, y + (ph - 0.5) * g.cell * 0.8, Math.max(0.8, g.cell * 0.03), g.cell * 0.12);
        }
      },
    },
    tempo: {
      n: 'Distorção do tempo', tint: '#1f3340', base: 0.24, edge: '#8ff2ff', glow: true, g: 'magia', cond: 'lento', conds: ['lento', 'acelerado'],
      regra: 'quem começa a vez dentro fica Lento ou Acelerado (o mestre confirma)',
      draw(c, g, t, pow) {
        const a0 = g.fxe && g.fxe.apply && g.fxe.apply.cond, v = a0 && a0.id === 'acelerado' ? 2.4 : -0.35;     // acelerado: os ponteiros correm; lento: andam para trás
        c.globalCompositeOperation = 'lighter';
        blob(c, g.cx, g.cy, g.inR * 0.9, '#22d8ee', (0.1 + 0.05 * Math.sin(t)) * pow);
        // o mostrador: a volta, as doze marcas e os ponteiros com o rastro
        const r = g.inR * 0.86;
        c.strokeStyle = '#c8fbff'; c.lineCap = 'round';
        c.globalAlpha = 0.55 * pow; c.lineWidth = Math.max(1, g.cell * 0.035);
        c.beginPath(); c.arc(g.cx, g.cy, r, 0, TAU); c.stroke();
        for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.globalAlpha = (i % 3 ? 0.35 : 0.7) * pow; c.beginPath(); c.moveTo(g.cx + Math.cos(a) * r * 0.86, g.cy + Math.sin(a) * r * 0.86); c.lineTo(g.cx + Math.cos(a) * r * 0.97, g.cy + Math.sin(a) * r * 0.97); c.stroke(); }
        const pont = (a, L, w, al) => { c.globalAlpha = al * pow; c.lineWidth = Math.max(1, g.cell * w); c.beginPath(); c.moveTo(g.cx, g.cy); c.lineTo(g.cx + Math.cos(a) * L, g.cy + Math.sin(a) * L); c.stroke(); };
        for (let k = 3; k >= 0; k--) { const tt = t - k * 0.12; pont(tt * v - Math.PI / 2, r * 0.75, 0.05, k ? 0.12 : 0.8); pont(tt * v / 12 - Math.PI / 2, r * 0.5, 0.07, k ? 0.1 : 0.7); }
        // grãos de areia flutuando
        const n = cnt(g, 2, 4, 30, pow);
        for (let i = 0; i < n; i++) {
          const a = hsh(i, 1, g.seed) * TAU + t * v * 0.2 * (0.5 + hsh(i, 3, g.seed)), d = g.inR * (0.2 + hsh(i, 2, g.seed) * 0.75);
          blob(c, g.cx + Math.cos(a) * d, g.cy + Math.sin(a) * d, g.cell * 0.05, '#e8fdff', (0.4 + 0.4 * Math.sin(t * 2 + i)) * pow);
        }
      },
    },
    portal: {
      n: 'Portal', tint: '#2a1648', base: 0.3, edge: '#d7a6ff', glow: true, g: 'magia', portal: true,
      regra: 'o token solto num círculo sai no outro',
      draw(c, g, t, pow) {
        const anel = (x, y, cor, cor2, sent) => {
          blob(c, x, y, g.R * 0.95, '#0a0414', 0.5 * pow);
          c.globalCompositeOperation = 'lighter';
          blob(c, x, y, g.R * 1.05, cor, (0.18 + 0.06 * Math.sin(t * 2)) * pow);
          c.lineCap = 'round';
          for (let k = 0; k < 4; k++) {
            c.globalAlpha = 0.55 * pow; c.strokeStyle = k % 2 ? cor : cor2; c.lineWidth = Math.max(0.8, g.cell * 0.05);
            c.beginPath();
            for (let s = 0; s <= 20; s++) { const f = s / 20, r = g.R * (0.15 + 0.8 * f), a = sent * t * 1.6 + k / 4 * TAU + (1 - f) * 2.6; if (s) c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
            c.stroke();
          }
          c.globalAlpha = (0.6 + 0.2 * Math.sin(t * 3)) * pow; c.strokeStyle = cor2; c.lineWidth = Math.max(1, g.cell * 0.06);
          c.beginPath(); c.arc(x, y, g.R * 0.95, 0, TAU); c.stroke();
          c.globalCompositeOperation = 'source-over';
        };
        anel(g.x, g.y, '#b27aff', '#f0dcff', 1);                    // a entrada, roxa
        if (g.x2 != null) anel(g.x2, g.y2, '#5fd0ff', '#d6f6ff', -1);   // a saída, azul
      },
    },
    runas: {
      n: 'Runas-armadilha', tint: '#1a1006', base: 0.14, edge: '#ffb347', glow: true, g: 'magia', oculta: true,
      regra: 'escondidas dos jogadores até você revelar; quem pisa nelas avisa você',
      draw(c, g, t, pow) {
        c.globalCompositeOperation = 'lighter';
        const p = 0.5 + 0.5 * Math.sin(t * 1.6);
        blob(c, g.cx, g.cy, g.inR * 0.8, '#ff9a3a', (0.08 + 0.08 * p) * pow);
        runeRing(c, g, t * 0.08, '#ffc77a', (0.45 + 0.3 * p) * pow, 7, 3);
        // os glifos riscados no chão, acendendo um de cada vez
        c.strokeStyle = '#ffd59a'; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = Math.max(0.8, g.cell * 0.035);
        const n = cnt(g, 1.5, 3, 16, pow);
        for (let i = 0; i < n; i++) {
          const [x, y] = g.sample(hsh(i, 1, g.seed) * 0.8, hsh(i, 2, g.seed)), s = g.cell * 0.16, tipo = Math.floor(hsh(i, 4, g.seed) * 4);
          c.globalAlpha = (0.2 + 0.7 * Math.max(0, Math.sin(t * 1.3 + hsh(i, 3, g.seed) * TAU))) * pow;
          c.beginPath();
          if (tipo === 0) { c.moveTo(x, y - s); c.lineTo(x, y + s); c.moveTo(x, y - s * 0.3); c.lineTo(x + s * 0.7, y - s); }
          else if (tipo === 1) { c.moveTo(x - s * 0.6, y + s); c.lineTo(x, y - s); c.lineTo(x + s * 0.6, y + s); c.moveTo(x - s * 0.3, y + s * 0.2); c.lineTo(x + s * 0.3, y + s * 0.2); }
          else if (tipo === 2) { c.moveTo(x - s * 0.6, y - s); c.lineTo(x + s * 0.6, y + s); c.moveTo(x + s * 0.6, y - s); c.lineTo(x - s * 0.6, y + s); }
          else { c.moveTo(x, y - s); c.lineTo(x + s * 0.6, y); c.lineTo(x, y + s); c.lineTo(x - s * 0.6, y); c.closePath(); }
          c.stroke();
        }
      },
    },
    selos: {
      n: 'Formação de selos', tint: '#2a0a0a', base: 0.16, edge: '#ff6a5a', glow: true, g: 'magia', sug: 'agarrado', lembra: true,
      regra: 'prende ou protege quem está dentro',
      draw(c, g, t, pow) {
        c.globalCompositeOperation = 'lighter';
        blob(c, g.cx, g.cy, g.inR * 0.9, '#ff4a3a', (0.08 + 0.05 * Math.sin(t * 1.4)) * pow);
        // o octógono e a estrela por dentro
        c.strokeStyle = '#ff8a7a'; c.lineCap = 'round'; c.lineJoin = 'round';
        const r = g.inR * 0.8, rot = t * 0.1;
        c.globalAlpha = 0.6 * pow; c.lineWidth = Math.max(1, g.cell * 0.035);
        c.beginPath(); for (let k = 0; k <= 8; k++) { const a = rot + k / 8 * TAU; if (k) c.lineTo(g.cx + Math.cos(a) * r, g.cy + Math.sin(a) * r); else c.moveTo(g.cx + Math.cos(a) * r, g.cy + Math.sin(a) * r); } c.stroke();
        c.globalAlpha = 0.4 * pow;
        c.beginPath(); for (let k = 0; k <= 8; k++) { const a = rot + (k * 3) / 8 * TAU; if (k) c.lineTo(g.cx + Math.cos(a) * r * 0.95, g.cy + Math.sin(a) * r * 0.95); else c.moveTo(g.cx + Math.cos(a) * r * 0.95, g.cy + Math.sin(a) * r * 0.95); } c.stroke();
        // os talismãs, girando na volta de fora
        c.globalCompositeOperation = 'source-over';
        const rt = g.inR * 0.9, w = g.cell * 0.14, h2 = g.cell * 0.3;
        for (let k = 0; k < 8; k++) {
          const a = -rot * 2 + k / 8 * TAU;
          c.save(); c.translate(g.cx + Math.cos(a) * rt, g.cy + Math.sin(a) * rt); c.rotate(a + Math.PI / 2);
          c.globalAlpha = 0.85 * pow; c.fillStyle = '#f2dca0'; c.fillRect(-w / 2, -h2 / 2, w, h2);
          c.strokeStyle = '#b8261a'; c.lineWidth = Math.max(0.6, g.cell * 0.02);
          c.beginPath(); c.moveTo(0, -h2 * 0.35); c.lineTo(0, h2 * 0.35); c.moveTo(-w * 0.3, -h2 * 0.1); c.lineTo(w * 0.3, -h2 * 0.1); c.moveTo(-w * 0.3, h2 * 0.15); c.lineTo(w * 0.3, h2 * 0.15); c.stroke();
          c.restore();
        }
      },
    },
    oleo: {
      n: 'Óleo derramado', tint: '#15140f', base: 0.55, edge: '#6b6250', g: 'natureza', sug: 'oleo', lembra: true,
      regra: 'escorrega, e pega fogo com uma faísca',
      draw(c, g, t, pow) {
        // poças escuras e lisas
        const n = cnt(g, 1.2, 3, 16, pow);
        c.fillStyle = '#0a0906';
        for (let i = 0; i < n; i++) {
          const [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed)), r = g.cell * (0.35 + hsh(i, 3, g.seed) * 0.4);
          c.globalAlpha = 0.6 * pow;
          c.beginPath();
          for (let k = 0; k <= 12; k++) { const a = k / 12 * TAU, rr = r * (0.8 + 0.25 * hsh(i * 13 + (k % 12), 4, g.seed)); if (k) c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.7); else c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.7); }
          c.closePath(); c.fill();
        }
        // o furta-cor escorrendo devagar por cima
        c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
        const cores = ['#7a3f9a', '#2f7f8a', '#8a7a2a'], m = cnt(g, 1.5, 3, 20, pow);
        for (let i = 0; i < m; i++) {
          const [x, y] = g.sample(hsh(i, 5, g.seed), hsh(i, 6, g.seed)), r = g.cell * (0.2 + hsh(i, 7, g.seed) * 0.3), a0 = t * (0.1 + hsh(i, 8, g.seed) * 0.15) + i;
          c.globalAlpha = (0.18 + 0.1 * Math.sin(t * 0.7 + i)) * pow; c.strokeStyle = cores[i % 3]; c.lineWidth = Math.max(0.8, g.cell * 0.05);
          c.beginPath(); c.ellipse(x, y, r, r * 0.55, 0, a0, a0 + 2.2); c.stroke();
        }
      },
    },
    lama: {
      n: 'Lama', tint: '#4f3720', base: 0.58, edge: '#8a6a42', g: 'natureza', sug: 'lento', lembra: true,
      regra: 'só se anda a metade',
      draw(c, g, t, pow) {
        const m = cnt(g, 1.6, 3, 20, pow);
        for (let i = 0; i < m; i++) { const [x, y] = g.sample(hsh(i, 11, g.seed), hsh(i, 12, g.seed)); blob(c, x, y, g.cell * (0.6 + hsh(i, 13, g.seed) * 0.6), i % 2 ? '#3a2814' : '#6a4a2a', 0.35 * pow); }
        // sulcos
        c.strokeStyle = '#2a1c0e'; c.lineCap = 'round';
        const s = cnt(g, 1.2, 2, 14, pow);
        for (let i = 0; i < s; i++) {
          const [x, y] = g.sample(hsh(i, 21, g.seed), hsh(i, 22, g.seed)), a = hsh(i, 23, g.seed) * TAU, L = g.cell * (0.3 + hsh(i, 24, g.seed) * 0.4);
          c.globalAlpha = 0.45 * pow; c.lineWidth = Math.max(0.8, g.cell * 0.04);
          c.beginPath(); c.moveTo(x - Math.cos(a) * L, y - Math.sin(a) * L); c.quadraticCurveTo(x + Math.cos(a + 1.5) * L * 0.2, y + Math.sin(a + 1.5) * L * 0.2, x + Math.cos(a) * L, y + Math.sin(a) * L); c.stroke();
        }
        // bolhas que estouram devagar
        c.strokeStyle = '#a8865a';
        const b = cnt(g, 1, 2, 14, pow);
        for (let i = 0; i < b; i++) {
          const ph = t * (0.2 + hsh(i, 7, g.seed) * 0.2) + hsh(i, 8, g.seed), life = ph % 1, cyc = Math.floor(ph);
          const [x, y] = g.sample(hsh(i + cyc * 9, 9, g.seed), hsh(i + cyc * 9, 10, g.seed));
          c.globalAlpha = (life < 0.8 ? 0.6 : (1 - life) / 0.2 * 0.6) * pow; c.lineWidth = Math.max(0.6, g.cell * 0.025);
          c.beginPath(); c.arc(x, y, g.cell * 0.1 * (0.3 + life * 0.7), Math.PI, TAU); c.stroke();
        }
      },
    },
    jardim: {
      n: 'Jardim florescendo', tint: '#2a5226', base: 0.26, edge: '#a8e890', g: 'natureza', sug: 'regen', lembra: true,
      regra: 'cura quem está dentro',
      draw(c, g, t, pow) {
        const m = cnt(g, 1.2, 3, 16, pow);
        for (let i = 0; i < m; i++) { const [x, y] = g.sample(hsh(i, 11, g.seed), hsh(i, 12, g.seed)); blob(c, x, y, g.cell * (0.6 + hsh(i, 13, g.seed) * 0.5), '#5fa84a', 0.25 * pow); }
        // as flores abrindo e fechando, cada uma no seu tempo
        const cores = ['#ff8fc0', '#ffe27a', '#ffffff', '#c9a0ff'], n = cnt(g, 2.4, 4, 36, pow);
        for (let i = 0; i < n; i++) {
          const [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed));
          const ab = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (0.5 + hsh(i, 3, g.seed) * 0.5) + hsh(i, 4, g.seed) * TAU));
          const r = g.cell * (0.08 + hsh(i, 5, g.seed) * 0.07) * ab, rot = hsh(i, 6, g.seed) * TAU + t * 0.1;
          c.globalAlpha = 0.85 * pow; c.fillStyle = cores[i % 4];
          for (let k = 0; k < 5; k++) { const a = rot + k / 5 * TAU; c.beginPath(); c.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.9, r * 0.5, a, 0, TAU); c.fill(); }
          c.fillStyle = '#f2b02a'; c.beginPath(); c.arc(x, y, r * 0.45, 0, TAU); c.fill();
        }
        // brilhos verdes subindo
        c.globalCompositeOperation = 'lighter';
        const p = cnt(g, 1.5, 2, 20, pow);
        for (let i = 0; i < p; i++) {
          const ph = t * (0.2 + hsh(i, 7, g.seed) * 0.2) + hsh(i, 8, g.seed), life = ph % 1, cyc = Math.floor(ph);
          const [x, y] = g.sample(hsh(i + cyc * 5, 9, g.seed), hsh(i + cyc * 5, 10, g.seed));
          blob(c, x + Math.sin(t + i) * g.cell * 0.1, y - life * g.cell * 0.5, g.cell * 0.06, '#9fffb0', Math.sin(life * Math.PI) * 0.6 * pow);
        }
      },
    },
    espiritos: {
      n: 'Névoa de espíritos', tint: '#16262e', base: 0.32, edge: '#9ff0ff', glow: true, g: 'sagrado', cond: 'medo',
      regra: 'quem começa a vez dentro fica Amedrontado (o mestre confirma)',
      draw(c, g, t, pow) {
        const m = cnt(g, 1.6, 3, 20, pow);
        for (let i = 0; i < m; i++) {
          const [x, y] = g.sample(hsh(i, 11, g.seed), hsh(i, 12, g.seed));
          blob(c, x + Math.sin(t * 0.2 + i) * g.cell * 0.5, y + Math.cos(t * 0.17 + i) * g.cell * 0.3, g.cell * (0.8 + hsh(i, 13, g.seed) * 0.6), '#bfefff', (0.1 + 0.05 * Math.sin(t * 0.5 + i)) * pow);
        }
        // os espíritos: rostos pálidos com um rastro, rodando
        const n = cnt(g, 0.9, 2, 12, pow);
        for (let i = 0; i < n; i++) {
          const sp = (0.15 + hsh(i, 3, g.seed) * 0.2) * (i % 2 ? 1 : -1), a = hsh(i, 1, g.seed) * TAU + t * sp, d = g.inR * (0.25 + hsh(i, 2, g.seed) * 0.6);
          const x = g.cx + Math.cos(a) * d, y = g.cy + Math.sin(a) * d + Math.sin(t * 1.3 + i) * g.cell * 0.08, s = g.cell * (0.16 + hsh(i, 4, g.seed) * 0.08);
          const fade = 0.45 + 0.35 * Math.sin(t * 0.9 + i * 1.7);
          c.globalCompositeOperation = 'lighter';
          for (let k = 1; k <= 4; k++) { const ak = a - sp * k * 0.35; blob(c, g.cx + Math.cos(ak) * d, g.cy + Math.sin(ak) * d, s * (1 - k * 0.15), '#a8f0ff', fade * 0.15 * pow); }
          blob(c, x, y, s * 1.5, '#dffaff', fade * 0.8 * pow);
          blob(c, x, y, s * 0.9, '#ffffff', fade * 0.5 * pow);
          c.globalCompositeOperation = 'source-over';
          c.globalAlpha = fade * 0.85 * pow; c.fillStyle = '#0a1a22';
          c.beginPath(); c.arc(x - s * 0.3, y - s * 0.1, s * 0.13, 0, TAU); c.arc(x + s * 0.3, y - s * 0.1, s * 0.13, 0, TAU); c.fill();
          c.beginPath(); c.ellipse(x, y + s * 0.35, s * 0.14, s * 0.22, 0, 0, TAU); c.fill();
        }
      },
    },
    santuario: {
      n: 'Santuário', tint: '#fff0c0', base: 0.12, edge: '#fff8de', glow: true, g: 'sagrado', lembra: true,
      regra: 'ninguém ataca dentro',
      draw(c, g, t, pow) {
        c.globalCompositeOperation = 'lighter';
        const p = 0.5 + 0.5 * Math.sin(t * 0.8);
        blob(c, g.cx, g.cy, g.inR * 1.1, '#fff2c8', (0.14 + 0.06 * p) * pow);
        // a cúpula: a borda clara, por dentro
        c.strokeStyle = '#fff8e0';
        for (let k = 0; k < 3; k++) { c.globalAlpha = (0.18 + 0.1 * Math.sin(t * 1.2 + k)) * pow; c.lineWidth = Math.max(1, g.cell * (0.08 - k * 0.02)); c.beginPath(); c.arc(g.cx, g.cy, g.inR * (0.97 - k * 0.05), 0, TAU); c.stroke(); }
        // a flor de lótus no meio
        c.fillStyle = '#fffbe8';
        const r = g.inR * 0.22;
        for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + t * 0.05; c.globalAlpha = (0.25 + 0.15 * p) * pow; c.beginPath(); c.ellipse(g.cx + Math.cos(a) * r * 0.6, g.cy + Math.sin(a) * r * 0.6, r * 0.6, r * 0.25, a, 0, TAU); c.fill(); }
        // poeira de luz subindo devagar
        const n = cnt(g, 2, 4, 30, pow);
        for (let i = 0; i < n; i++) {
          const ph = (t * (0.1 + hsh(i, 3, g.seed) * 0.12) + hsh(i, 4, g.seed)) % 1, [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed));
          blob(c, x, y - ph * g.cell * 0.4, g.cell * 0.06, '#fffaf0', Math.sin(ph * Math.PI) * 0.7 * pow);
        }
      },
    },
    // (lote 407) a zona Estelar: o céu da noite no chão — o fundo azul-escuro, as estrelas piscando, as constelações
    // ligadas por linhas finas que giram devagar e, de vez em quando, uma estrela cadente
    estelar: {
      n: 'Estelar', tint: '#0c1238', base: 0.34, edge: '#9fb8ff', glow: true, g: 'magia',
      draw(c, g, t, pow) {
        c.globalCompositeOperation = 'lighter';
        const p = 0.5 + 0.5 * Math.sin(t * 0.6);
        blob(c, g.cx, g.cy, g.inR * 1.1, '#3a4cc8', (0.12 + 0.05 * p) * pow);
        blob(c, g.cx + g.inR * 0.3, g.cy - g.inR * 0.2, g.inR * 0.6, '#8a5cd8', 0.05 * pow);      // a nebulosa
        // as constelações: pontos ligados, girando devagar em volta do meio
        c.save(); c.translate(g.cx, g.cy); c.rotate(t * 0.03);
        const nc = 3;
        for (let k = 0; k < nc; k++) {
          const pts = []; for (let i = 0; i < 5; i++) { const a = hsh(i, k, g.seed) * TAU, r = g.inR * (0.2 + 0.7 * hsh(i, k + 9, g.seed)); pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
          c.strokeStyle = '#c8d8ff'; c.lineWidth = Math.max(1, g.cell * 0.02); c.globalAlpha = 0.22 * pow;
          c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
          for (const [x, y] of pts) blob(c, x, y, g.cell * 0.07, '#e8f0ff', 0.8 * pow);
        }
        c.restore();
        // as estrelas soltas, piscando
        const n = cnt(g, 3, 6, 60, pow);
        for (let i = 0; i < n; i++) {
          const [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed)), pi = 0.5 + 0.5 * Math.sin(t * (1.5 + hsh(i, 3, g.seed) * 3) + i);
          blob(c, x, y, g.cell * (0.03 + 0.04 * hsh(i, 4, g.seed)), i % 5 ? '#ffffff' : '#ffe8a0', (0.3 + 0.7 * pi) * pow);
        }
        // a estrela cadente (uma a cada poucos segundos)
        const per = 4, u = (t % per) / per;
        if (u < 0.25) {
          const k = Math.floor(t / per), a0 = hsh(k, 5, g.seed) * TAU, x0 = g.cx + Math.cos(a0) * g.inR * 0.7, y0 = g.cy + Math.sin(a0) * g.inR * 0.7, v = u / 0.25;
          const x = x0 + (g.cx - x0) * v * 1.2, y = y0 + (g.cy - y0) * v * 1.2;
          c.strokeStyle = '#ffffff'; c.globalAlpha = (1 - v) * 0.8 * pow; c.lineWidth = Math.max(1, g.cell * 0.04);
          c.beginPath(); c.moveTo(x, y); c.lineTo(x - (g.cx - x0) * 0.25, y - (g.cy - y0) * 0.25); c.stroke();
          blob(c, x, y, g.cell * 0.1, '#ffffff', (1 - v) * pow);
        }
      },
    },
    // (lote 407) a zona Infernal: o chão rachado em brasa — as fendas de lava que pulsam, o círculo de runas vermelhas
    // girando, as labaredas que sobem das fendas e as cinzas no ar
    infernal: {
      n: 'Infernal', tint: '#3a0806', base: 0.3, edge: '#ff5a1a', glow: true, g: 'sagrado',
      draw(c, g, t, pow) {
        c.globalCompositeOperation = 'lighter';
        const p = 0.5 + 0.5 * Math.sin(t * 1.4);
        blob(c, g.cx, g.cy, g.inR * 1.1, '#ff3a10', (0.12 + 0.07 * p) * pow);
        // as fendas: linhas quebradas saindo do meio, que pulsam
        c.lineCap = 'round';
        for (let k = 0; k < 7; k++) {
          const a = hsh(k, 1, g.seed) * TAU; let x = g.cx + Math.cos(a) * g.inR * 0.1, y = g.cy + Math.sin(a) * g.inR * 0.1;
          const pul = 0.5 + 0.5 * Math.sin(t * 2.2 + k * 1.3);
          const pts = [[x, y]]; for (let s2 = 1; s2 <= 5; s2++) { const aa = a + (hsh(k, s2 + 3, g.seed) - 0.5) * 0.8, r = g.inR * (0.1 + s2 * 0.17); pts.push([g.cx + Math.cos(aa) * r, g.cy + Math.sin(aa) * r]); }
          const linha = () => { c.beginPath(); pts.forEach(([px2, py2], i) => (i ? c.lineTo(px2, py2) : c.moveTo(px2, py2))); c.stroke(); };
          c.strokeStyle = '#ff3a0a'; c.globalAlpha = (0.25 + 0.2 * pul) * pow; c.lineWidth = Math.max(2, g.cell * 0.2); linha();      // o brilho em volta da fenda
          c.strokeStyle = pul > 0.5 ? '#ffe070' : '#ff8a2a'; c.globalAlpha = (0.7 + 0.3 * pul) * pow; c.lineWidth = Math.max(1, g.cell * 0.08); linha();
        }
        // o círculo de runas
        runeRing(c, g, t * 0.12, '#ff4a2a', (0.3 + 0.15 * p) * pow, 9, 0);
        // as labaredas que sobem e as cinzas
        const n = cnt(g, 2.6, 5, 44, pow);
        for (let i = 0; i < n; i++) {
          const ph = (t * (0.5 + hsh(i, 3, g.seed) * 0.5) + hsh(i, 4, g.seed)) % 1, [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed));
          if (i % 3) blob(c, x + Math.sin(ph * 6 + i) * g.cell * 0.05, y - ph * g.cell * 0.7, g.cell * (0.09 - ph * 0.06), ph < 0.4 ? '#ffd060' : '#ff4a10', Math.sin(ph * Math.PI) * 0.8 * pow);
          else blob(c, x + ph * g.cell * 0.3, y - ph * g.cell * 1.1, g.cell * 0.03, '#ff9a6a', (1 - ph) * 0.6 * pow);
        }
      },
    },
    // (lote 413) o golpe avisado do chefe: a área vermelha que pulsa, os anéis que fecham para o meio e o sinal de perigo
    perigo: {
      n: 'Perigo (golpe avisado)', tint: '#4a0408', base: 0.28, edge: '#ff3a3a', glow: true, g: 'magia',
      regra: 'o próximo golpe do chefe cai aqui: saia da área',
      draw(c, g, t, pow) {
        c.globalCompositeOperation = 'lighter';
        const p = 0.5 + 0.5 * Math.sin(t * 5);
        blob(c, g.cx, g.cy, g.inR * 1.05, '#ff1a1a', (0.16 + 0.14 * p) * pow);
        c.lineWidth = Math.max(2, g.cell * 0.09);
        for (let k = 0; k < 3; k++) {
          const f = 1 - ((t * 0.6 + k / 3) % 1), r = g.inR * (0.15 + 0.85 * f);
          c.strokeStyle = '#ff4a4a'; c.globalAlpha = (0.15 + 0.6 * (1 - f)) * pow;
          c.beginPath(); c.arc(g.cx, g.cy, Math.max(1, r), 0, TAU); c.stroke();
        }
        c.globalCompositeOperation = 'source-over';
        const s = Math.max(g.cell * 0.5, g.inR * 0.28);
        c.globalAlpha = (0.75 + 0.25 * p) * pow; c.fillStyle = '#ffd23a'; c.strokeStyle = '#5a0000'; c.lineWidth = Math.max(1.5, s * 0.08);
        c.beginPath(); c.moveTo(g.cx, g.cy - s * 0.6); c.lineTo(g.cx + s * 0.55, g.cy + s * 0.4); c.lineTo(g.cx - s * 0.55, g.cy + s * 0.4); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#5a0000'; c.fillRect(g.cx - s * 0.05, g.cy - s * 0.3, s * 0.1, s * 0.4); c.fillRect(g.cx - s * 0.05, g.cy + s * 0.18, s * 0.1, s * 0.1);
        c.globalAlpha = 1;
      },
    },
    luaSangue: {
      n: 'Lua de sangue', tint: '#3a060c', base: 0.34, edge: '#ff4a5a', glow: true, g: 'sagrado', cond: 'furia',
      regra: 'quem começa a vez dentro entra em Fúria (o mestre confirma)',
      draw(c, g, t, pow) {
        c.globalCompositeOperation = 'lighter';
        // a luz vermelha da lua, de cima
        const p = 0.5 + 0.5 * Math.sin(t * 0.7), my = g.cy - g.inR * 0.25;
        blob(c, g.cx, my, g.inR * 1.2, '#ff2a3a', (0.14 + 0.06 * p) * pow);
        blob(c, g.cx, my, g.inR * 0.35, '#ff8a8a', (0.35 + 0.1 * p) * pow);
        c.save(); c.translate(g.cx, my); c.rotate(t * 0.05);
        c.fillStyle = '#ff6a6a';
        for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, w = 0.06; c.globalAlpha = (0.06 + 0.04 * Math.sin(t * 1.3 + i)) * pow; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a - w) * g.inR * 1.3, Math.sin(a - w) * g.inR * 1.3); c.lineTo(Math.cos(a + w) * g.inR * 1.3, Math.sin(a + w) * g.inR * 1.3); c.closePath(); c.fill(); }
        c.restore();
        // gotas de luz caindo
        const n = cnt(g, 2.4, 4, 36, pow);
        for (let i = 0; i < n; i++) {
          const ph = (t * (0.3 + hsh(i, 3, g.seed) * 0.3) + hsh(i, 4, g.seed)) % 1, [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed));
          blob(c, x, y + (ph - 0.5) * g.cell * 0.6, g.cell * 0.05, '#ff9a9a', Math.sin(ph * Math.PI) * 0.7 * pow);
        }
      },
    },
  };
  /* As categorias da biblioteca (para as abas), e cada efeito antigo na dele */
  const TAGS = [{ id: 'elem', n: 'Elementos' }, { id: 'magia', n: 'Magia' }, { id: 'natureza', n: 'Natureza' }, { id: 'sagrado', n: 'Sagrado e sombrio' }];
  for (const [id, gr] of [['fogo', 'elem'], ['gelo', 'elem'], ['raio', 'elem'], ['agua', 'elem'], ['vento', 'elem'], ['terra', 'elem'], ['veneno', 'natureza'], ['nevoa', 'natureza'],
    ['sombra', 'sagrado'], ['cura', 'sagrado'], ['sagrado', 'sagrado'], ['arcano', 'magia'], ['antimagia', 'magia'], ['tinta', 'magia']]) P[id].g = gr;
  P.fogo.sug = 'fogo'; P.gelo.sug = 'gelo'; P.raio.sug = 'atordoado'; P.agua.sug = 'molhado'; P.veneno.sug = 'veneno'; P.cura.sug = 'regen'; P.sagrado.sug = 'bencao'; P.sombra.sug = 'medo'; P.tinta.sug = 'cego';
  const ORDER = ['fogo', 'gelo', 'raio', 'agua', 'vento', 'terra', 'lava', 'areia', 'tempestade', 'nevasca', 'acida',
    'gelado', 'fumaca', 'brasas', 'cristais', 'cinzas', 'correnteza', 'aguaEletrica',
    'arcano', 'antimagia', 'tinta', 'escuridao', 'teia', 'barreira', 'circulo', 'silencio',
    'vortice', 'gravidade', 'tempo', 'portal', 'runas', 'selos',
    'veneno', 'nevoa', 'toxica', 'espinhos', 'esporos', 'pantano', 'oleo', 'lama', 'jardim',
    'cura', 'sagrado', 'aura', 'consagrado', 'sombra', 'chamasNegras', 'maldicao', 'espiritos', 'santuario', 'luaSangue', 'estelar', 'infernal'];

  /* ---- (lote 426) A cor do efeito ----
     e.cor (#rrggbb: a cor nova; sem ela, a do efeito), e.sat (saturação, 0 a 200; 100 é a de sempre) e e.bri (brilho, 40
     a 160). Cada cor do desenho gira para a cor nova guardando a diferença que tinha para a cor principal do efeito, e
     assim o fogo azul continua tendo miolo claro e ponta escura. O desenho não sabe disso: ele pinta num "lápis" que
     traduz as cores no caminho. */
  const paraHsl = hex => { const n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2; let h = 0; if (d) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
  const deHsl = (h, s, l) => { const f = n => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
  const HEX6 = /^#[0-9a-f]{6}$/i, tradutores = new Map();
  const temCor = e => !!(e && (HEX6.test(e.cor || '') || (Number.isFinite(e.sat) && e.sat !== 100) || (Number.isFinite(e.bri) && e.bri !== 100)));
  function tradutor(e) {
    if (!temCor(e)) return null;
    const pr = P[e.fx] || P.fogo, sat = Number.isFinite(e.sat) ? e.sat / 100 : 1, bri = Number.isFinite(e.bri) ? e.bri / 100 : 1, ch = [e.fx, e.cor || '', sat, bri].join('|');
    let f = tradutores.get(ch);
    if (f) return f;
    const ref = paraHsl(HEX6.test(pr.edge) ? pr.edge : '#ffb14d'), novo = HEX6.test(e.cor || '') ? paraHsl(e.cor) : null, feitas = new Map();
    const umaCor = hex => {
      let [h, s, l] = paraHsl(hex);
      if (novo) {
        const dif = ((h - ref[0] + 540) % 360) - 180;
        h = s < 0.08 ? novo[0] : (novo[0] + clamp(dif, -40, 40) * 0.6 + 360) % 360;       // (as cores de longe chegam perto: tudo fica da família da nova)
        if (s < 0.35 && l > 0.45 && l < 0.97) l += (novo[2] - l) * 0.45;                      // (a névoa cinza e o vapor pegam a cor de verdade)
        s = l > 0.97 || l < 0.03 ? s * novo[1] : Math.min(1, Math.max(s, 0.68) * (0.2 + novo[1] * 0.9));
        l = clamp(l + (novo[2] - 0.6) * 0.35 * (1 - Math.abs(2 * l - 1)), 0, 1);
      }
      s = clamp(s * sat, 0, 1); l = bri <= 1 ? l * bri : l + (1 - l) * (bri - 1) * 0.9;
      return deHsl(h, s, clamp(l, 0, 1));
    };
    f = c => {
      if (typeof c !== 'string') return c;
      let o = feitas.get(c); if (o) return o;
      let m;
      if (HEX6.test(c)) o = umaCor(c);
      else if (/^#[0-9a-f]{3}$/i.test(c)) o = umaCor('#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]);
      else if ((m = /^rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)(?:[ ,/]+([\d.]+))?\s*\)$/.exec(c))) { const x = umaCor('#' + [m[1], m[2], m[3]].map(v => (+v).toString(16).padStart(2, '0')).join('')); o = m[4] == null ? x : hexA(x, +m[4]); }
      else o = c;
      feitas.set(c, o); if (feitas.size > 600) feitas.clear();
      return o;
    };
    tradutores.set(ch, f); if (tradutores.size > 80) tradutores.delete(tradutores.keys().next().value);
    return f;
  }
  /* (lote 426) A limpeza dos campos novos, para a cena que abre, para o que o jogador manda e para os "Meus efeitos":
     a cor, a saturação e o brilho; a semente da mancha; o contorno à mão (até 64 pontos) e os quadrados (até 600). */
  const MAX_PTS = 64, MAX_CELS = 600;
  function arruma(e) {
    if (HEX6.test(e.cor || '')) e.cor = e.cor.toLowerCase(); else delete e.cor;
    for (const [k, a, b] of [['sat', 0, 200], ['bri', 40, 160]]) { const v = Number(e[k]); if (e[k] != null && Number.isFinite(v) && Math.round(v) !== 100) e[k] = clamp(Math.round(v), a, b); else delete e[k]; }
    if (e.k === 'mancha') e.fs = clamp(Math.round(Number(e.fs)) || 1, 1, 99999); else delete e.fs;
    if (e.k === 'livre') {
      const l = Array.isArray(e.pts) ? e.pts : [], bom = l.length >= 6 && l.length <= MAX_PTS * 2 && l.length % 2 === 0 && l.every(v => typeof v === 'number' && Math.abs(v) <= 1.01);
      if (!bom) { e.k = 'circ'; delete e.pts; }
    } else delete e.pts;
    if (e.k === 'cels') {
      const l = Array.isArray(e.cels) ? e.cels : [], vis = new Set(), o = [];
      for (let i = 0; i + 1 < l.length && o.length < MAX_CELS * 2; i += 2) { const a = l[i], b = l[i + 1]; if (!Number.isInteger(a) || !Number.isInteger(b) || Math.abs(a) > 400 || Math.abs(b) > 400 || vis.has(a + ',' + b)) continue; vis.add(a + ',' + b); o.push(a, b); }
      if (o.length) { if (o.length !== l.length) e.cels = o; e.token = null; } else { e.k = 'quad'; delete e.cels; }
    } else delete e.cels;
    return e;
  }
  /* ---- (lote 426) Mudar a forma, puxar a borda e riscar ---- */
  const r3 = v => Math.round(v * 1000) / 1000;
  // um contorno solto (em pixels da cena) → { x, y, r, pts } com até 48 pontos; null se for pequeno demais
  function doRisco(l, cell) {
    const rdp = (q, tol) => { if (q.length < 3) return q; let m = 0, k = 0; for (let i = 1; i < q.length - 1; i++) { const d = distSeg(q[i][0], q[i][1], q[0], q[q.length - 1]); if (d > m) { m = d; k = i; } } return m <= tol ? [q[0], q[q.length - 1]] : rdp(q.slice(0, k + 1), tol).slice(0, -1).concat(rdp(q.slice(k), tol)); };
    if (l.length < 3) return null;
    // (abre a volta em duas metades: do primeiro ponto ao mais longe dele, e de volta)
    let k = 0, m = 0; l.forEach((q, i) => { const d = Math.hypot(q[0] - l[0][0], q[1] - l[0][1]); if (d > m) { m = d; k = i; } });
    if (!k) return null;
    let q = l, tol = cell * 0.04;
    do { q = rdp(l.slice(0, k + 1), tol).slice(0, -1).concat(rdp(l.slice(k).concat([l[0]]), tol).slice(0, -1)); tol *= 1.4; } while (q.length > 48);
    if (q.length < 3 || Math.abs(areaPol(q)) < cell * cell * 0.2) return null;
    const a = analisa(q), xs = q.map(v => v[0]), ys = q.map(v => v[1]); let cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    if (!noPol(q, cx, cy)) { cx = a.px; cy = a.py; }
    const R = Math.max(...q.map(v => Math.hypot(v[0] - cx, v[1] - cy)));
    return { x: cx, y: cy, r: Math.round(R / cell * 100) / 100, pts: q.flatMap(v => [r3((v[0] - cx) / R), r3((v[1] - cy) / R)]) };
  }
  // o que muda no efeito para ele ficar com a forma k, no mesmo lugar e com o mesmo tamanho
  function virar(e, k, sc) {
    const g = geom(e, sc), c = sc.cell, o = { k }, bb = contornos(e, sc).flat(), xs = bb.map(v => v[0]), ys = bb.map(v => v[1]);
    const L = Math.max(...xs) - Math.min(...xs), A = Math.max(...ys) - Math.min(...ys), mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2, meio = v => Math.max(0.5, Math.round(v * 2) / 2);
    if (e.k === 'cels' && k !== 'cels') Object.assign(o, { x: mx, y: my, r: meio(Math.max(L, A) / 2 / c), cels: null });
    if ((e.k === 'rect' || e.k === 'oval') && !['rect', 'oval', 'cels', 'livre'].includes(k)) o.r = meio(Math.max(e.rw || 1, e.rh || 1) / 2);
    // (volta ao retângulo que ele era, se o tamanho não mudou no caminho)
    if ((k === 'rect' || k === 'oval') && !['rect', 'oval', 'cels', 'livre'].includes(e.k) && e.rw > 0 && e.rh > 0 && meio(Math.max(e.rw, e.rh) / 2) === e.r) { /* largura e altura como estavam */ }
    else if ((k === 'rect' || k === 'oval') && e.k !== 'rect' && e.k !== 'oval') Object.assign(o, { rw: meio((e.k === 'cels' ? L : g.R * 2) / c), rh: meio((e.k === 'cels' ? A : g.R * 2) / c) });
    if (e.k === 'livre' && k !== 'cels' && k !== 'rect' && k !== 'oval') o.r = meio(e.r);
    if (k === 'mancha') o.fs = 1 + Math.floor(Math.random() * 99998);
    if (k === 'livre') { const q = doRisco(contornos(e, sc)[0], c); if (!q) return null; Object.assign(o, q, { dir: 0, cels: null }); if (e.token) { o.token = null; } }
    if (k === 'cels') {
      const i0 = Math.floor(g.cx / c), j0 = Math.floor(g.cy / c), l = [];
      for (let j = Math.floor(Math.min(...ys) / c); j <= Math.floor(Math.max(...ys) / c) && l.length < MAX_CELS * 2; j++) for (let i = Math.floor(Math.min(...xs) / c); i <= Math.floor(Math.max(...xs) / c) && l.length < MAX_CELS * 2; i++) if (pontoEm(g.path, (i + 0.5) * c, (j + 0.5) * c)) l.push(i - i0, j - j0);
      Object.assign(o, { x: i0 * c, y: j0 * c, token: null, dir: 0, cels: l.length ? l : [0, 0] });
    }
    if (k !== 'livre' && e.pts) o.pts = null;
    if (k !== 'mancha' && e.fs) o.fs = null;
    return o;
  }
  // os quadrados crescem (n > 0) ou encolhem (n < 0) uma volta inteira de cada vez
  function crescerCels(l, n) {
    let s = new Set(paresDe(l).map(q => q.join())); const viz = k => { const [i, j] = k.split(',').map(Number), o = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (a || b) o.push((i + a) + ',' + (j + b)); return o; };
    for (let v = 0; v < Math.min(30, Math.abs(n)); v++) {
      const t = n > 0 ? new Set(s) : new Set([...s].filter(k => viz(k).every(x => s.has(x))));
      if (n > 0) for (const k of s) for (const x of viz(k)) t.add(x);
      if (!t.size || t.size > MAX_CELS) break;
      s = t;
    }
    return [...s].flatMap(k => k.split(',').map(Number));
  }
  /* Puxar a borda: do ponto p0 (em cima da borda) até p. e0: o efeito como estava. → o que muda (r, w, ang, rw, rh, os
     quadrados…) e o tamanho por extenso. No retângulo e no oval, só o lado puxado anda (preso a um token, os dois). */
  function puxar(e0, sc, p0, p, livre) {
    const g = geom(e0, sc), c = sc.cell, k = e0.fx === 'portal' ? 'circ' : e0.k, passo = v => (livre ? Math.round(v * 100) / 100 : snapTo(v, 0.5)), lim = v => clamp(v, 0.5, 60);
    const loc = (q, ox = g.x, oy = g.y) => { const dx = q.x - ox, dy = q.y - oy; return [dx * g.cs + dy * g.sn, dy * g.cs - dx * g.sn]; };
    const [a0, b0] = loc(p0), [a, b] = loc(p), d0 = Math.hypot(a0, b0) || 1, d = Math.hypot(a, b), q = v => fmt(v) + ' q', raio = v => { const n = lim(passo((v - g.half) / c)); return { p: { r: n }, txt: q(n) + ' de raio' }; };
    if (k === 'rect' || k === 'oval') {
      const larg = Math.abs(a0) / g.hw >= Math.abs(b0) / g.hh, s = Math.sign(larg ? a0 : b0) || 1, m = larg ? g.hw : g.hh, v = (larg ? a : b) * s, n = e0.token ? lim(passo(Math.abs(v) * 2 / c)) : lim(passo((v + m) / c)), an = e0.token ? 0 : (n * c - 2 * m) / 2 * s, o = larg ? { rw: n } : { rh: n };
      if (!e0.token) { o.x = e0.x + (larg ? g.cs * an : -g.sn * an); o.y = e0.y + (larg ? g.sn * an : g.cs * an); }
      return { p: o, txt: `${fmt(larg ? n : e0.rw)} × ${fmt(larg ? e0.rh : n)} q` };
    }
    if (k === 'quad') return raio(Math.max(Math.abs(a), Math.abs(b)));
    if (k === 'cone' && d0 < g.R * 0.9) { let v = Math.abs(deg(Math.atan2(b, a))) * 2; v = clamp(livre ? Math.round(v) : snapTo(v, 15), 10, 340); return { p: { ang: v }, txt: v + '° de abertura' }; }
    if (k === 'line') { if (a0 < g.R - c * 0.2) { const n = clamp(passo(Math.abs(b) * 2 / c), 0.5, 20); return { p: { w: n }, txt: q(n) + ' de largura' }; } const n = lim(passo((a - g.half) / c)); return { p: { r: n }, txt: q(n) + ' de comprimento' }; }
    if (k === 'cels') { const l = crescerCels(e0.cels, Math.round((Math.hypot(p.x - g.cx, p.y - g.cy) - Math.hypot(p0.x - g.cx, p0.y - g.cy)) / c)); return { p: { cels: l }, txt: l.length / 2 + ' quadrados' }; }
    if (e0.fx === 'portal' && g.x2 != null && Math.hypot(p0.x - g.x2, p0.y - g.y2) < d0) return raio(Math.hypot(p.x - g.x2, p.y - g.y2));
    if (k === 'circ' || k === 'anel' || k === 'cone') { const furo = e0.furo > 0 ? e0.furo : k === 'anel' ? 0.55 : 0; if (furo && d0 < g.R * (1 + furo) / 2) { const f = clamp(Math.round(d / g.R * 20) / 20, 0.1, 0.9); return { p: { furo: f }, txt: 'buraco: ' + q(Math.round(f * g.R / c * 10) / 10) }; } return raio(d); }
    return raio(g.R * d / d0);
  }
  // o lápis: o mesmo contexto, com as cores traduzidas
  function lapisDe(ctx, f) {
    const fn = new Map(), grad = g => { const a = g.addColorStop.bind(g); g.addColorStop = (p, c) => a(p, f(c)); return g; };
    return new Proxy(ctx, {
      get(o, k) {
        if (k === '__cor') return f;
        const v = o[k]; if (typeof v !== 'function') return v;
        let b = fn.get(k); if (!b) { b = /^create(Radial|Linear|Conic)Gradient$/.test(k) ? (...a) => grad(v.apply(o, a)) : v.bind(o); fn.set(k, b); }
        return b;
      },
      set(o, k, v) { o[k] = k === 'fillStyle' || k === 'strokeStyle' || k === 'shadowColor' ? f(v) : v; return true; },
    });
  }
  // a cor principal do efeito, já traduzida (a lista, a prévia, a bolinha dos avisos)
  const corDe = (e, k) => { const pr = P[e.fx] || P.fogo, f = tradutor(e), c = pr[k || 'edge']; return f ? f(c) : c; };

  function draw(ctx0, e, g, t, px) {
    const pr = P[e.fx] || P.fogo, trad = tradutor(e), ctx = trad ? lapisDe(ctx0, trad) : ctx0;
    const pow = clamp(e.pow == null ? 0.8 : e.pow, 0.2, 1);
    /* (lote 7, parte 4b) A zona "leve" (a dos lugares gerados, por cima de um fundo que já desenha a lava, a lama, o
       gelo): só um véu fraco da cor dela, o movimento mais discreto e o contorno tracejado. */
    const leve = !!e.leve;
    g.seed = e.seed || 1;
    g.fxe = e;                                       // (o efeito inteiro, para o desenho que depende dele: a Distorção do tempo)
    // (lote 426) a aura no personagem: sem o chão pintado, sem a borda e sem o corte — só o desenho em volta de quem a tem
    if (pr.corpo) { ctx.save(); pr.draw(ctx, g, t, pow); ctx.restore(); return; }
    if (pr.semBorda) { ctx0.save(); pr.draw(ctx0, g, t, pow); ctx0.restore(); return; }      // (lote 512) os escudos: a arte cuida da borda e da cor
    ctx.save();
    ctx.clip(g.path);
    ctx.fillStyle = hexA(pr.tint, pr.base * (0.5 + pow * 0.6) * (leve ? 0.3 : 1) * (0.88 + 0.12 * Math.sin(t * 1.2 + g.seed)));
    ctx.fill(g.path);
    pr.draw(ctx, g, t, leve ? Math.max(0.2, pow * 0.5) : pow);
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = pr.edge; ctx.lineJoin = 'round';
    if (leve) { ctx.globalAlpha = 0.55; ctx.lineWidth = 1.5 * px; ctx.setLineDash([7 * px, 5 * px]); ctx.stroke(g.path); }
    else {
      ctx.globalAlpha = 0.2 + 0.2 * pow; ctx.lineWidth = 5 * px; ctx.stroke(g.path);
      ctx.globalAlpha = 0.8; ctx.lineWidth = 1.5 * px; ctx.stroke(g.path);
    }
    ctx.restore();
  }

  /* ---- (lote 7) o que as zonas fazem na cena ---- */
  // O contorno de uma área em pontos (o círculo em 28 lados): é o que vira parede de visão e de passagem.
  function contorno(e, sc) {
    const g = geom(e, sc), out = [], k = e.fx === 'portal' ? 'circ' : e.k, pol = polDe({ k, fs: e.fs, pts: e.pts });
    if (pol) return pol.map(([a, b]) => [g.x + (g.cs * a - g.sn * b) * g.R, g.y + (g.sn * a + g.cs * b) * g.R]);
    if (k === 'oval') { for (let i = 0; i < 28; i++) { const a = Math.cos(i / 28 * TAU) * g.hw, b = Math.sin(i / 28 * TAU) * g.hh; out.push([g.x + g.cs * a - g.sn * b, g.y + g.sn * a + g.cs * b]); } return out; }
    const gira = (a, b) => [g.x + g.cs * a - g.sn * b, g.y + g.sn * a + g.cs * b];
    if (k === 'rect') for (const [a, b] of [[-g.hw, -g.hh], [g.hw, -g.hh], [g.hw, g.hh], [-g.hw, g.hh]]) out.push(gira(a, b));
    else if (k === 'quad') for (const [a, b] of [[-g.R, -g.R], [g.R, -g.R], [g.R, g.R], [-g.R, g.R]]) out.push(gira(a, b));
    else if (k === 'cone') {
      const ang = rad(clamp(e.ang || 60, 10, 340));
      out.push([g.x, g.y]);
      for (let i = 0; i <= 16; i++) { const a = g.dir - ang / 2 + ang * i / 16; out.push([g.x + Math.cos(a) * g.R, g.y + Math.sin(a) * g.R]); }
    } else if (k === 'line') {
      const hw = Math.max(sc.cell * 0.25, (e.w || 1) * sc.cell) / 2;
      out.push([g.x + g.sn * hw, g.y - g.cs * hw], [g.x + g.cs * g.R + g.sn * hw, g.y + g.sn * g.R - g.cs * hw], [g.x + g.cs * g.R - g.sn * hw, g.y + g.sn * g.R + g.cs * hw], [g.x - g.sn * hw, g.y + g.cs * hw]);
    } else for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; out.push([g.x + Math.cos(a) * g.R, g.y + Math.sin(a) * g.R]); }
    return out;
  }
  // (lote 426) todas as voltas do contorno: o buraco do anel e os dos quadrados pintados também contam
  function contornos(e, sc) {
    const k = e.fx === 'portal' ? 'circ' : e.k;
    if (k === 'cels') { const l = Array.isArray(e.cels) && e.cels.length > 1 ? e.cels : semCels, g = geom(e, sc); return memo(l, () => analisaCels(l)).voltas.map(v => v.map(([a, b]) => [g.x + a * sc.cell, g.y + b * sc.cell])); }
    const furo = e.furo > 0 && e.furo < 1 ? e.furo : k === 'anel' ? 0.55 : 0, fora = contorno(e, sc);
    if (!furo || (k !== 'circ' && k !== 'anel')) return [fora];
    const g = geom(e, sc); return [fora, fora.map(([x, y]) => [g.x + (x - g.x) * furo, g.y + (y - g.y) * furo])];
  }
  const ehBarreira = e => !!e && !!P[e.fx] && !!(P[e.fx].bloqueia || P[e.fx].barra);
  /* As zonas que tapam a visão (Fumaça, Muralha de cristais) e as que barram a passagem (a Muralha), como trechos de
     parede: { vista: [x1, y1, x2, y2, …], passo: […] }. A zona só do mestre não barra nada (os jogadores nem a veem). */
  function barreiras(sc) {
    const vista = [], passo = [];
    for (const e of sc.effects || []) {
      const pr = P[e.fx];
      if (!pr || e.gm || !(pr.bloqueia || pr.barra)) continue;
      for (const pts of contornos(e, sc)) for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if (pr.bloqueia) vista.push(a[0], a[1], b[0], b[1]);
        if (pr.barra) passo.push(a[0], a[1], b[0], b[1]);
      }
    }
    return { vista, passo };
  }
  // Esta operação do Store mexe em alguma barreira? (para as paredes e a visão serem refeitas só quando precisa)
  function mexeNaBarreira(op, inv) {
    if (!op) return false;
    if (op.c === 'effects') {
      if (op.t === 'add') return ehBarreira(op.v);
      if (op.t === 'del') return ehBarreira(inv && inv.v);
      if (op.t === 'upd') return ehBarreira(Store.get('effects', op.id)) || (!!inv && !!inv.p && 'fx' in inv.p && ehBarreira({ fx: inv.p.fx }));
      return false;
    }
    if (op.c === 'tokens' && op.t === 'upd' && op.p && ('x' in op.p || 'y' in op.p || 'size' in op.p)) return (Store.scene().effects || []).some(e => e.token === op.id && ehBarreira(e));
    return false;
  }
  /* As combinações: uma zona que dispara (o fogo) em cima de outra que muda (o óleo). O site sugere; o mestre confirma,
     e a zona que muda vira o resultado (a que disparou sai). sug: a condição sugerida para quem estava dentro. */
  const COMBOS = [
    { gat: ['fogo', 'lava', 'chamasNegras', 'brasas'], base: ['oleo'], res: 'fogo', titulo: 'Fogo no óleo: explosão?', feito: 'O óleo explodiu em fogo', sug: 'fogo' },
    { gat: ['raio', 'tempestade'], base: ['agua', 'pantano', 'correnteza'], res: 'aguaEletrica', titulo: 'Raio na água: eletrificar?', feito: 'A água ficou eletrificada', sug: 'eletrizado' },
    { gat: ['gelo', 'nevasca'], base: ['agua', 'correnteza'], res: 'gelado', titulo: 'Gelo na água: congelar o chão?', feito: 'A água congelou', sug: 'gelo' },
  ];
  let riscador = null;
  const pontoEm = (path, x, y) => { if (!riscador) riscador = document.createElement('canvas').getContext('2d'); return riscador.isPointInPath(path, x, y); };
  // As duas áreas se tocam? (pontos de cada uma, numa grade, caindo dentro da outra)
  function seTocam(a, b, sc) {
    const ga = geom(a, sc), gb = geom(b, sc);
    for (const [g1, g2] of [[ga, gb], [gb, ga]]) {
      if (pontoEm(g2.path, g1.cx, g1.cy)) return true;
      for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) { const [x, y] = g1.sample(i / 6, j / 6); if (pontoEm(g2.path, x, y)) return true; }
    }
    return false;
  }
  // As combinações que envolvem as zonas de `ids` (as que acabaram de mudar): [{ gat, base, regra }]
  function combinacoes(sc, ids) {
    const out = [], quer = new Set(ids || []);
    for (const r of COMBOS) {
      for (const a of sc.effects || []) {
        if (!r.gat.includes(a.fx)) continue;
        for (const b of sc.effects || []) {
          if (b === a || !r.base.includes(b.fx) || !(quer.has(a.id) || quer.has(b.id))) continue;
          if (seTocam(a, b, sc)) out.push({ gat: a, base: b, regra: r });
        }
      }
    }
    return out;
  }

  // Miniatura para a biblioteca.
  function thumb(cv, id, t, ef) {
    const g2 = cv.getContext('2d');
    const w = cv.width, hh = cv.height;
    g2.setTransform(1, 0, 0, 1, 0, 0);
    g2.clearRect(0, 0, w, hh);
    const cell = w / 3.2;
    let e = { fx: id, k: 'circ', x: w / 2, y: hh / 2, r: (P[id] || {}).corpo ? 0.75 : 1.35, dir: 0, pow: 1, seed: 3 }, cel = cell;
    if (ef) {      // (lote 426) a miniatura do "Meu efeito": a forma e a cor dele, encolhido até caber
      e = Object.assign({ pow: 1, seed: 3, dir: 0 }, ef, { x: 0, y: 0, token: null });
      const pts = contornos(e, { cell: 1, tokens: [] }).flat(), xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), L = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 0.5);
      cel = Math.min(cell, w * 0.86 / L); e.x = w / 2 - (Math.max(...xs) + Math.min(...xs)) / 2 * cel; e.y = hh / 2 - (Math.max(...ys) + Math.min(...ys)) / 2 * cel;
    }
    const g = geom(e, { cell: cel, tokens: [] });
    draw(g2, e, g, t, w / 56);
    // (lote 365) a miniatura em pixel, como no mapa: encolhe (10 pontos por quadrado) e volta sem suavizar
    const k = 10 / cell, sw = Math.max(8, Math.round(w * k)), sh = Math.max(8, Math.round(hh * k));
    if (!thumbPx) thumbPx = document.createElement('canvas');
    if (thumbPx.width !== sw || thumbPx.height !== sh) { thumbPx.width = sw; thumbPx.height = sh; }
    const p2 = thumbPx.getContext('2d'); p2.clearRect(0, 0, sw, sh); p2.drawImage(cv, 0, 0, sw, sh);
    g2.clearRect(0, 0, w, hh); g2.imageSmoothingEnabled = false; g2.drawImage(thumbPx, 0, 0, w, hh); g2.imageSmoothingEnabled = true;
  }
  let thumbPx = null;

  return { P, ORDER, TAGS, FORMAS, geom, draw, thumb, hsh, blob, sprite, contorno, contornos, arruma, virar, doRisco, puxar, MAX_CELS, polDe, noPol, distPol, temCor, corDe, barreiras, mexeNaBarreira, ehBarreira, COMBOS, combinacoes, seTocam, pontoEm };
})();
