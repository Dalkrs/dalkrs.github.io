/* ---------------------------------------------------------------
   10i9b1. A MÃO (lote 512; pedido do Dalmo, 27/12): uma mão de verdade em pixel, para todos os golpes, portais, mortes e escudos.
   É um modelo: a palma com os volumes, cinco dedos de três juntas (o polegar, duas), as unhas e as linhas. Cada pose vira um quadro pequeno de
   pontos, com 6 tons da cor pedida e contorno escuro, e fica guardada. Nada é imagem de fora.
   desenhar(x, X, Y, R, o): a palma em (X, Y); R: do meio da palma até a ponta dos dedos é mais ou menos 1,35 R. o = { cor, fecha (0 aberta a 1 punho), abre (0 junto a 1
   dedos abertos), an (para onde os dedos apontam; sem ele, para cima), dorso (1: as costas, com as unhas), vira (1: a outra mão), braco (o comprimento, em R),
   so ('dedos': só os dedos, por cima de quem ela segura), al, garra (1: unhas compridas), dedo ([i, fecha]: um dedo diferente dos outros) }.
   --------------------------------------------------------------- */
const Mao = (() => {
  // x da base, y da base, comprimento, grossura, ângulo de abertura
  const DEDOS = [[0.36, -0.42, 0.85, 0.142, 0.13], [0.12, -0.5, 0.96, 0.148, 0.015], [-0.125, -0.475, 0.89, 0.142, -0.1], [-0.35, -0.37, 0.7, 0.122, -0.26]], JUNTA = [0.45, 0.3, 0.25], P = 44, guardadas = new Map();      // P: pontos por unidade (a palma tem 1 de largura)
  const hx = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }, mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  const tons = cor => { const c = hx(/^#[0-9a-f]{6}$/i.test(cor || '') ? cor : '#e2502a'), E = [18, 8, 22], L = [255, 250, 236]; return [mix(c, E, 0.86), mix(c, E, 0.62), mix(c, E, 0.38), mix(c, E, 0.12), mix(c, L, 0.22), mix(c, L, 0.52), mix(c, L, 0.8)]; };
  // as peças: cápsulas [x0, y0, z0, r0, x1, y1, z1, r1, parte, achata]
  function pecas(o) {
    const l = [], f = o.fecha, ab = o.abre, d = o.dorso ? -1 : 1, B = o.braco;
    // o punho e o braço
    l.push([0, 0.52, -0.06, 0.4, 0, 0.72 + B * 0.5, -0.06, 0.37, 0, 0.6], [0, 0.72 + B * 0.5, -0.06, 0.37, 0, 0.72 + B, -0.06, 0.42, 0, 0.6]);
    // a palma: a base do polegar, o lado de fora, a faixa dos nós e o miolo
    l.push([0.27, 0.36, 0.04 * d, 0.25, 0.35, 0.0, 0.04 * d, 0.2, 1, 0.8], [-0.29, 0.4, 0.02 * d, 0.21, -0.33, -0.16, 0, 0.185, 1, 0.8], [-0.31, -0.27, 0, 0.165, -0.1, -0.35, 0, 0.18, 1, 0.8], [-0.1, -0.35, 0, 0.18, 0.33, -0.28, 0, 0.18, 1, 0.8], [0, 0.42, -0.05, 0.3, 0, -0.16, -0.05, 0.33, 1, 0.5]);
    DEDOS.forEach(([bx, by, L, r, a0], i) => {
      const q = o.dedo && o.dedo[0] === i ? o.dedo[1] : f, a = (a0 * (0.35 + ab * 1.5)) * (1 - q * 0.75), ps = [q * 1.24, q * 2.8, q * 3.95]; let x = bx, y = by, z = 0;
      for (let k = 0; k < 3; k++) { const c = Math.cos(ps[k]), s = Math.sin(ps[k]), len = L * JUNTA[k], x1 = x + Math.sin(a) * len * c, y1 = y - Math.cos(a) * len * c, z1 = z + len * s * d * 0.8, r0 = r * (1 - k * 0.075), r1 = r * (1 - (k + 1) * 0.085); l.push([x, y, z, r0, x1, y1, z1, r1, 2 + i, 0.95, k]); x = x1; y = y1; z = z1; }
    });
    // o polegar: aberto para o lado; fechando, cruza por cima dos dedos
    const T = (a, b) => a + (b - a) * f, tx = T(0.6 + ab * 0.08, 0.44), ty = T(0.02 - ab * 0.02, -0.02), ux = T(0.78 + ab * 0.16, 0.2), uy = T(-0.3 + ab * 0.06, -0.2), vx = T(0.85 + ab * 0.24, -0.04), vy = T(-0.55 + ab * 0.12, -0.16), z = f * 0.42 * d;
    l.push([0.32, 0.26, 0.05 * d, 0.2, tx, ty, z * 0.6 + 0.04 * d, 0.155, 6, 0.95, 0], [tx, ty, z * 0.6 + 0.04 * d, 0.155, ux, uy, z + 0.05 * d, 0.14, 6, 0.95, 1], [ux, uy, z + 0.05 * d, 0.14, vx, vy, z + 0.05 * d, 0.112, 6, 0.95, 2]); return l;
  }
  function quadro(o) {
    const ch = [o.cor, o.fecha.toFixed(2), o.abre.toFixed(2), o.dorso, o.braco.toFixed(1), o.so || '', o.garra, o.dedo || ''].join('|'); const g0 = guardadas.get(ch); if (g0) return g0; if (guardadas.size > 260) guardadas.delete(guardadas.keys().next().value);
    const X0 = -1.0, Y0 = -1.62, W = Math.ceil(2.3 * P), H = Math.ceil((2.62 + o.braco) * P), n = W * H, Z = new Float32Array(n).fill(-9), Q = new Int8Array(n).fill(-1), J = new Int8Array(n), NX = new Float32Array(n), NY = new Float32Array(n), l = pecas(o), T = tons(o.cor);
    for (const [x0, y0, z0, r0, x1, y1, z1, r1, q, ach, k] of l) {
      const R = Math.max(r0, r1), dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy, a = Math.max(0, Math.floor((Math.min(x0, x1) - R - X0) * P)), b = Math.min(W - 1, Math.ceil((Math.max(x0, x1) + R - X0) * P)), c = Math.max(0, Math.floor((Math.min(y0, y1) - R - Y0) * P)), e = Math.min(H - 1, Math.ceil((Math.max(y0, y1) + R - Y0) * P));
      for (let j = c; j <= e; j++) for (let i = a; i <= b; i++) { const x = X0 + (i + 0.5) / P, y = Y0 + (j + 0.5) / P, u = L2 < 1e-6 ? 0 : Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / L2)), px = x - x0 - dx * u, py = y - y0 - dy * u, r = r0 + (r1 - r0) * u, d2 = px * px + py * py; if (d2 > r * r) continue; const hh = Math.sqrt(r * r - d2), z = z0 + (z1 - z0) * u + hh * ach, m = j * W + i; if (z > Z[m]) { Z[m] = z; Q[m] = q; J[m] = k || 0; NX[m] = px / r; NY[m] = py / r; } }
    }
    // as costas da mão: os nós e os tendões; a palma: as linhas. Já nas contas da luz
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), im = g.createImageData(W, H), D = im.data, dedo = q => q >= 2, ve = m => Q[m] >= 0 && (o.so !== 'dedos' || dedo(Q[m]));
    const linhas = o.dorso || o.fecha > 0.45 ? [] : [[[0.4, -0.12], [0.18, -0.02], [-0.02, -0.06], [-0.22, -0.18]], [[0.44, -0.02], [0.2, 0.12], [-0.05, 0.16], [-0.3, 0.3]], [[0.42, -0.06], [0.16, 0.1], [0.1, 0.32], [0.14, 0.54]], [[-0.46, -0.06], [-0.2, -0.1], [0.02, -0.16], [0.2, -0.26]]], perto = (x, y) => { for (const c of linhas) for (let k = 0; k < 3; k++) { const [a, b] = c[k], [p, q] = c[k + 1], dx = p - a, dy = q - b, u = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy))); if (Math.hypot(x - a - dx * u, y - b - dy * u) < 0.019) return true; } return false; };
    const pontas = l.filter(s => s[8] >= 2 && s[10] === 2);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const m = j * W + i; if (!ve(m)) continue; const x = X0 + (i + 0.5) / P, y = Y0 + (j + 0.5) / P, q = Q[m];
      let borda = false, fundo = false; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b, w = v * W + u; if (u < 0 || v < 0 || u >= W || (v < H && !ve(w))) borda = true; else if (v < H && Q[w] !== q && (dedo(q) || dedo(Q[w])) && Z[w] - Z[m] > (dedo(q) && dedo(Q[w]) ? 0.01 : 0.055)) fundo = true; }
      // a luz vem do alto, à esquerda
      let v = 0.56 - NX[m] * 0.34 - NY[m] * 0.36; if (q <= 1) v = 0.6 - NX[m] * 0.24 - NY[m] * 0.18 - (y > 0.55 ? (y - 0.55) * 0.08 : 0); if (o.dorso && q === 1) for (const [bx, by] of DEDOS) { const d1 = Math.hypot(x - bx * 0.95, (y - by - 0.12)); if (d1 < 0.12) v += (0.12 - d1) * 2.4 * (y < by + 0.12 ? 1 : -1); if (Math.abs(x - bx * (0.55 + 0.4 * (0.5 - y))) < 0.022 && y > by + 0.24 && y < 0.36) v += 0.16; }
      // as juntas dos dedos: um vinco
      if (dedo(q)) { for (const s of l) if (s[8] === q && s[10] > 0 && Math.hypot(x - s[0], y - s[1]) < s[3] * 1.02) { const dx = s[4] - s[0], dy = s[5] - s[1], L = Math.hypot(dx, dy); if (L > 0.05 && Math.abs(((x - s[0]) * dx + (y - s[1]) * dy) / L) < 0.016) v -= 0.26; } }
      if (q === 1 && perto(x, y)) v -= 0.34; let t = v < 0.2 ? 1 : v < 0.4 ? 2 : v < 0.62 ? 3 : v < 0.8 ? 4 : 5; if (fundo) t = 1; if (borda) t = 0; let co = T[t];
      // as unhas
      if (dedo(q) && (o.dorso ? o.fecha < 0.55 : o.fecha > 0.5)) for (const s of pontas) if (s[8] === q) { const dx = s[4] - s[0], dy = s[5] - s[1], L = Math.hypot(dx, dy) || 1, ex = s[4] - dx / L * 0.02, ey = s[5] - dy / L * 0.02, a = ((x - ex) * dx + (y - ey) * dy) / L, b = ((x - ex) * -dy + (y - ey) * dx) / L; if ((a / 0.088) ** 2 + (b / (s[7] * 0.66)) ** 2 < 1 && !borda && J[m] === 2) co = (a / 0.06) ** 2 + (b / (s[7] * 0.45)) ** 2 < 1 ? T[6] : T[2]; }
      D[m * 4] = co[0]; D[m * 4 + 1] = co[1]; D[m * 4 + 2] = co[2]; D[m * 4 + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    if (o.garra) { if (o.dorso && o.fecha > 0.2) g.globalCompositeOperation = 'destination-over'; for (const s of pontas) { const dx = s[4] - s[0], dy = s[5] - s[1], L = Math.hypot(dx, dy) || 1, ux = L < 0.03 ? 0 : dx / L, uy = L < 0.03 ? 1 : dy / L, X = (s[4] + ux * s[7] * 0.55 - X0) * P, Y = (s[5] + uy * s[7] * 0.55 - Y0) * P, G = (0.26 + s[3] * 0.5) * P, w = s[7] * 0.72 * P; for (const [k, c] of [[1.3, T[0]], [0.85, [244, 232, 208]]]) { g.fillStyle = `rgb(${c})`; g.beginPath(); g.moveTo(X - uy * w * k, Y + ux * w * k); g.lineTo(X + ux * G * (k > 1 ? 1.12 : 1), Y + uy * G * (k > 1 ? 1.12 : 1)); g.lineTo(X + uy * w * k, Y - ux * w * k); g.fill(); } } }
    const v = { cv, X0, Y0, W: W / P, H: H / P }; guardadas.set(ch, v); return v;
  }
  function desenhar(x, X, Y, R, o) {
    if (!(R > 0.5)) return; o = o || {}; const pas = (v, n) => Math.round(Math.max(0, Math.min(1, v || 0)) * n) / n, q = quadro({ cor: o.cor || '#e2502a', fecha: pas(o.fecha, 12), abre: pas(o.abre == null ? 0.5 : o.abre, 4), dorso: o.dorso ? 1 : 0, braco: Math.round(Math.max(0, Math.min(4, o.braco || 0)) * 2) / 2, so: o.so, garra: o.garra ? 1 : 0, dedo: o.dedo ? [o.dedo[0], pas(o.dedo[1], 8)] : null }), s = R * 1.06;
    x.save(); x.globalAlpha = o.al == null ? 1 : Math.max(0, Math.min(1, o.al)); x.imageSmoothingEnabled = false; x.translate(X, Y); if (o.an != null) x.rotate(o.an + Math.PI / 2); if (!!o.vira !== !!o.dorso) x.scale(-1, 1); x.drawImage(q.cv, q.X0 * s, q.Y0 * s, q.W * s, q.H * s); x.restore();
  }
  return { desenhar, quadro };
})();
