/* ---------------------------------------------------------------
   06z9f. A PAREDE DE OSSOS (lote 562) — a peça das catacumbas de pedreira: [ 'oss', x, y, { d: [dx, dy] o comprido, l: grossura, z: altura, s: semente } ]
   ou { r: raio, z, s } (o pilar redondo). De frente, as pontas dos ossos compridos em fiadas, com faixas de crânios; em cima, os ossos soltos.
   --------------------------------------------------------------- */
PecasRuina.mais(k0 => {
  const { P8, U, h32, vnoise, campo, cx, R, tom } = k0, C = R.ossada, r1 = Math.round;
  // de frente: u ao longo, v a altura a partir do pé (em pontos). Uma faixa de crânios a cada quatro fiadas de pontas de osso
  function frente(u, v, sd, X, Y) {
    const p = Math.max(2, r1(2 * U / 1.6)), cr = p * 2 + 1, per = p * 3 + cr, b = ((v % per) + per) % per;
    if (b >= p * 3) { const f = Math.floor(v / per), o = u + 4000 + (f % 2) * (cr >> 1), a = o % cr - (cr - 1) / 2, e = b - p * 3 - (cr - 1) / 2, d = Math.hypot(a, e * 1.05) / (cr / 2); if (d > 1.04) return tom(C, 0.05, X, Y); if (e < 0.6 && e > -1.4 && Math.abs(Math.abs(a) - cr * 0.22) < 0.75) return C[0]; return tom(C, 0.9 - 0.34 * d - (e < -cr * 0.2 ? 0.2 : 0), X, Y); }
    const f = Math.floor(v / p), o = u + 4000 + (f % 2) * (p >> 1), a = o % p, e = b % p; return !a || !e ? tom(C, 0.16, X, Y) : tom(C, 0.56 + 0.34 * (h32(Math.floor(o / p), f, sd) - 0.4), X, Y);
  }
  const cima = (X, Y, sd) => { const a = vnoise(X * 1.3 + Y, Y * 0.5 - X * 0.3, 2.4 * U, sd + 3), b = h32(X >> 1, Y >> 1, sd + 5); return b < 0.05 ? C[0] : tom(C, 0.34 + 0.5 * a + (b > 0.9 ? 0.2 : 0), X, Y); };
  function ossos(o) {
    const [, x, y, c] = o, sd = c.s || 1, z = P8(c.z || 0.9), X0 = P8(x), Y0 = P8(y);
    if (c.r) { const r = P8(c.r), bx = cx(X0 - r - 1, Y0 - r - 1, X0 + r + 2, Y0 + r + 2), Z = new Float32Array(bx.w * bx.h); for (let j = 0; j < bx.h; j++) for (let i = 0; i < bx.w; i++) if (Math.hypot(bx.x0 + i + 0.5 - X0, bx.y0 + j + 0.5 - Y0) <= r) Z[j * bx.w + i] = z; return campo(bx, Z, (X, Y, q, face) => { if (!face) return cima(X, Y, sd); const a = Math.asin(Math.max(-1, Math.min(1, (X + 0.5 - X0) / r))), k = frente(r1(a * r), q, sd, X, Y), f = 1 - 0.45 * Math.abs(a) / 1.57; return [k[0] * f, k[1] * f, k[2] * f]; }, z); }
    const dx = P8(c.d[0]), dy = P8(c.d[1]), l = P8(c.l || 0.4), hz = Math.abs(dx) >= Math.abs(dy), bx = hz ? cx(Math.min(X0, X0 + dx), Y0 - l / 2, Math.max(X0, X0 + dx), Y0 + l / 2) : cx(X0 - l / 2, Math.min(Y0, Y0 + dy), X0 + l / 2, Math.max(Y0, Y0 + dy)), Z = new Float32Array(bx.w * bx.h).fill(z);
    return campo(bx, Z, (X, Y, q, face) => (face ? frente(X, q, sd, X, Y) : cima(X, Y, sd)), z);
  }
  return { oss: ossos };
}, [['oss', [1, 2, 0.6], true]]);
PecasRuina.R.ossada = ['#241c14', '#4d3f2d', '#7d6a4c', '#a8926c', '#cbb78f', '#e6d8b6', '#f6eed8'].map(s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)));
