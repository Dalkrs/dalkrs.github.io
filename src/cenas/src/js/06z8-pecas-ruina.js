/* ---------------------------------------------------------------
   06z8. AS PEÇAS DAS RUÍNAS (lote 497) — cada peça é um campo de altura: para cada ponto do chão, quanto a construção sobe ali. O mesmo
   motor (campo) desenha o topo e a face de tudo, de norte para sul, então o que está na frente cobre o que está atrás.
   Todas têm a mesma forma: [tipo, x, y, { … }], em quadrados, com o resto medido a partir de (x, y) — a peça anda sem conta nenhuma.
   · rm: a parede quebrada      { p: [[dx, dy, altura], …], l: largura, f: fechada, a: [[dx, dy, meia largura, altura]] arcos e janelas, c: ameias }
   · tr: a torre aberta         { r, h: [a altura em volta, começando no leste], es: [ang0, ang1, altura] a escada, pi: [ang0, ang1, altura] o andar que sobrou }
   · tc: o pedaço de torre caído{ d: [dx, dy] até a outra ponta, r, pi: [onde ficam os andares, 0 a 1], ja: [janelas] } — por fora, o telhado que some quando alguém entra
   · en: o monte de entulho     { rx, ry, z, n }
   · ib: o prédio de Iroma      { w, h, n: andares, c: quanto o canto caiu, pl: letreiro } — também com o lado de fora que some
   · va: a vala (o esgoto, a trincheira) { p: [[dx, dy], …], l, z: fundura, r: [[dx, dy, raio]] rampas, c: [[dx, raio, cor]] canos, es: [dx] escadas }
   · lj: a laje caída (ponte)   { d: [dx, dy], l }        · vh: a carcaça { a: deitada ou em pé, k }     · pt: o poste torto { a, on }
   · fi: a fenda do terremoto   { p: [[dx, dy], …], l }   · co: a coluna { r, z, d: [dx, dy] se caiu }  · ag: a cor da água em volta { r, t }
   · cr: a cratera de bomba     { r, z }
   Em todas: e (o material: velha, coroa, areia, iroma, terra), s (a semente), m (mato e limo, 0 a 1), q (queimado, 0 a 1), g (a linha da água).
   --------------------------------------------------------------- */
const PecasRuina = (() => {
  const hx = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), ramp = s => s.split(' ').map(hx);
  const R = {
    velha: ramp('#2a2622 #443d36 #5f564b #7c7162 #9a8d79 #b9ab92 #d6c9ad'), coroa: ramp('#22252d #393e49 #535967 #707787 #8d94a3 #aeb4c0 #d0d5dd'), areia: ramp('#3f2d1c #6b4d30 #8f6c44 #b08a5a #cca974 #e2c691 #f3deb2'),
    iroma: ramp('#141a22 #222c37 #344250 #4a5b6b #677b8b #8ea1ad #bccad1'), terra: ramp('#1f1610 #35271b #4d3927 #674e36 #826548 #9d7f5e #b99a76'),
    ferrugem: ramp('#3a1c14 #5c2c1a #844224 #ab5f2e #c98343'), luz: ramp('#0c3a44 #13707c #22b3b8 #7df0e4 #e2fffa'), mato: ramp('#1d3326 #27452d #345a35 #477440 #63904c'), madeira: ramp('#24170d #3d2917 #5b3f25 #7a5735 #997149'), osso: ramp('#0a0a0d #0d0d12 #121218') };
  const TIPOS = ['rm', 'tr', 'tc', 'en', 'ib', 'va', 'lj', 'vh', 'pt', 'fi', 'co', 'cr', 'ag'], EM_PE = new Set(['rm', 'tr', 'tc', 'en', 'ib', 'vh', 'pt', 'co', 'lj']);
  // as cores da água: [fundo, meio, claro, ondinha, brilho]
  const AGUAS = { 4: ['verde', '#1b2614 #2b3b1a #435a22 #6d8a30 #a6bf4a'], 5: ['roxa', '#1f1230 #35204f #4f2f74 #8656b4 #c99af0'], 6: ['turquesa', '#0c3a44 #0f5560 #13707c #22b3b8 #7df0e4'], 7: ['ferrugem', '#3a1c14 #5c2c1a #7a3b1e #ab5f2e #d99a55'], 8: ['preta', '#08090c #0f1116 #171a21 #2d3340 #5a6680'], 9: ['vermelha', '#2c0a0e #4a1016 #6e1a20 #a5323a #e0706c'], 10: ['de esgoto', '#12130d #1d1e14 #2a2a1a #45432a #6b6743'] };
  const MAT = c => R[c] || R.velha;

  function fazer(T) {
    const { S, PW, PH, caixa, h32, vnoise, tetos, q } = T, P8 = v => v * S, U = S / 8, B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16);
    const vz = (c, f) => [Math.min(255, c[0] * f), Math.min(255, c[1] * f), Math.min(255, c[2] * f)], lim = (v, a, b) => Math.max(a, Math.min(b, v));
    // o tom de uma rampa, com o pontilhado entre um degrau e o outro
    const tom = (r, v, x, y) => { const f = lim(v, 0, 0.999) * (r.length - 1), i = Math.floor(f); return r[Math.min(r.length - 1, i + (f - i > B4[(y & 3) * 4 + (x & 3)] * 0.6 + 0.2 ? 1 : 0))]; };
    // (a fuligem também escurece as molduras)
    // a pedra em fiadas: u ao longo, v a altura
    const tijolo = (r, u, v, base, bw, bh, sd, x, y) => { u = Math.round(u) + 4000; v = Math.round(v) + 4000; const f = Math.floor(v / bh), o = u + (f % 2) * (bw >> 1), c = Math.floor(o / bw), e = o % bw, g = v % bh; let t = base + (h32(c, f, sd + 31) - 0.5) * 0.17; if (!g || !e) t = base - 0.26; else if (g === bh - 1) t += 0.09; else if (g === 1) t -= 0.06; return tom(r, t, x, y); };
    const laje = (r, x, y, s, base, sd) => { const f = Math.floor(y / s), o = x + (f % 2) * (s >> 1), c = Math.floor(o / s), e = o - c * s, g = y - f * s; let t = base + (h32(c, f, sd + 7) - 0.5) * 0.24; if (!e || !g) t = base - 0.26; else if (e === 1 || g === 1) t += 0.1; return tom(r, t, x, y); };
    const TJ = Math.max(4, Math.round(9 * U / 1.6)), TH = Math.max(3, Math.round(5 * U / 1.6));
    // o tempo e a causa por cima da pedra: o mato, a fuligem e a linha que a água deixou. z: a altura, em pontos; face: 1 na parede
    function gasto(c, o, x, y, z, face) {
      if (o.g && z < P8(o.g) + 2 * vnoise(x, y, 5, 41)) { const n = vnoise(x, y, 6, 43); c = n > 0.4 ? tom(MAT('mato'), 0.1 + n * 0.4, x, y) : vz(c, 0.62); }
      if (o.q) { const n = vnoise(x, y, 11 * U, 47) * 0.7 + vnoise(x, y, 4, 49) * 0.3; if (n < o.q * 0.85) c = vz([c[0] * 0.9 + 6, c[1] * 0.88, c[2] * 0.9], n < o.q * 0.45 ? 0.32 : 0.52); }
      if (o.m) { const n = vnoise(x, y, 8 * U, 53 + (o.s || 0) % 17) * 0.6 + vnoise(x, y, 3 * U, 59) * 0.4; if (n > 1 - o.m * (face ? 0.42 : 0.56)) c = tom(MAT('mato'), 0.25 + 0.6 * h32(x, y, 61) + (face ? -0.1 : 0.12), x, y); }
      return c;
    }
    /* o motor: Z (a altura de cada ponto da caixa bx), cor(x, y, z, face, i) → a cor (ou nada: deixa ver o que está atrás). alvo: 'chao' (vai no mapa) */
    function campo(bx, Z, cor, zMax) {
      const { x0, y0, w, h } = bx, up = Math.ceil(zMax || 0) + 1, m = caixa(x0, y0 - up, x0 + w, y0 + h, PW, PH); if (!m) return { m: null }; const C = new Uint8Array(m.w * m.h * 3);
      const por = (X, Y, c) => { if (!c) return; const i = X - m.x0, j = Y - m.y0; if (i < 0 || j < 0 || i >= m.w || j >= m.h) return; const k = j * m.w + i; m.d[k] = 1; C[k * 3] = c[0]; C[k * 3 + 1] = c[1]; C[k * 3 + 2] = c[2]; };
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i, z = Math.round(Z[k]); if (!(Z[k] > 0)) continue; const X = x0 + i, Y = y0 + j; por(X, Y - z, cor(X, Y, z, 0, k)); const n = j + 1 < h && Z[k + w] > 0 ? Math.round(Z[k + w]) : 0; for (let d = 1; d <= z - n; d++) por(X, Y - z + d, cor(X, Y, z - d, 1, k, z)); }
      return { m, contorno: null, cor: (x, y, i, j) => { const k = (j * m.w + i) * 3; return [C[k], C[k + 1], C[k + 2]]; } };
    }
    const cx = (a, b, c, d) => { const x0 = Math.floor(a), y0 = Math.floor(b), w = Math.max(1, Math.ceil(c) - x0), h = Math.max(1, Math.ceil(d) - y0); return { x0, y0, w, h }; };
    // o ponto mais perto numa linha → [distância, quanto andou, o trecho, a fração, o lado]
    const naLinha = (pts, x, y, fech) => { let b = [1e9, 0, 0, 0, 0], L0 = 0; for (let i = 0; i + 1 < pts.length + (fech ? 1 : 0); i++) { const A = pts[i], B = pts[(i + 1) % pts.length], dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1e-6, t = lim(((x - A[0]) * dx + (y - A[1]) * dy) / (L * L), 0, 1), px = x - A[0] - dx * t, py = y - A[1] - dy * t, d = Math.hypot(px, py); if (d < b[0]) b = [d, L0 + t * L, i, t, dx * py - dy * px > 0 ? 1 : -1]; L0 += L; } return b; };

    // o mesmo, para uma caixa inteira de uma vez (só olha perto de cada trecho): { d, s, k, t, l }
    function varre(x0, y0, w, h, pts, fech, lm) {
      const n = w * h, d = new Float32Array(n).fill(1e9), s = new Float32Array(n), kk = new Int16Array(n), tt = new Float32Array(n), l = new Int8Array(n); let L0 = 0;
      for (let i = 0; i + 1 < pts.length + (fech ? 1 : 0); i++) { const A = pts[i], B = pts[(i + 1) % pts.length], dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1e-6, a0 = Math.max(0, Math.floor(Math.min(A[0], B[0]) - lm - x0)), a1 = Math.min(w - 1, Math.ceil(Math.max(A[0], B[0]) + lm - x0)), b0 = Math.max(0, Math.floor(Math.min(A[1], B[1]) - lm - y0)), b1 = Math.min(h - 1, Math.ceil(Math.max(A[1], B[1]) + lm - y0));
        for (let j = b0; j <= b1; j++) for (let q1 = a0; q1 <= a1; q1++) { const x = x0 + q1 + 0.5, y = y0 + j + 0.5, t = lim(((x - A[0]) * dx + (y - A[1]) * dy) / (L * L), 0, 1), px = x - A[0] - dx * t, py = y - A[1] - dy * t, e = Math.sqrt(px * px + py * py), k = j * w + q1; if (e < d[k]) { d[k] = e; s[k] = L0 + t * L; kk[k] = i; tt[k] = t; l[k] = dx * py - dy * px > 0 ? 1 : -1; } } L0 += L; }
      return { d, s, k: kk, t: tt, l };
    }

    /* ---------------- a parede quebrada ---------------- */
    function parede(o) {
      const [, x, y, c] = o, r = MAT(c.e), sd = c.s || 1, pts = c.p.map(p => [P8(x + p[0]), P8(y + p[1])]), hs = c.p.map(p => P8(p[2])), lw = P8(c.l || 0.8) / 2, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), bx = cx(Math.min(...xs) - lw, Math.min(...ys) - lw, Math.max(...xs) + lw + 1, Math.max(...ys) + lw + 1), Z = new Float32Array(bx.w * bx.h), A = new Float32Array(Z.length), E = new Uint8Array(Z.length); let zM = 0; const cheio = Math.max(...hs), n = pts.length, metal = c.e === 'iroma';
      const arcos = (c.a || []).map(a => { const q1 = naLinha(pts, P8(x + a[0]), P8(y + a[1]), c.f); return [q1[1], P8(a[2]), P8(a[3]), P8(a[4] || 0)]; });
      const vr = varre(bx.x0, bx.y0, bx.w, bx.h, pts, c.f, lw + 1); for (let kk = 0; kk < Z.length; kk++) {
        const d = vr.d[kk]; if (d > lw) continue; const s = vr.s[kk], k = vr.k[kk], t = vr.t[kk], lado = vr.l[kk]; let z = hs[k] + (hs[(k + 1) % n] - hs[k]) * t; if (z < 1) continue;
        const inteiro = z > cheio * 0.93; if (!inteiro) z += (h32(Math.floor((s + lado * 2) / TJ), sd, 71) - 0.5) * P8(0.5); z = Math.round(z / TH) * TH; if (z < TH) { if (h32(Math.floor(s / TJ), sd, 73) < 0.5) continue; z = TH; }
        if (c.c && inteiro && Math.floor(s / P8(0.55)) % 2 === 0 && d > lw * 0.42) z += P8(0.42);
        Z[kk] = z; A[kk] = s; E[kk] = d > lw - 1.3 ? 1 : 0; zM = Math.max(zM, z);
      }
      const furo = (s, z) => { for (const [a, w, h, b] of arcos) { const u = Math.abs(s - a); if (u < w && z >= b && z < b + (h - b) * (0.72 + 0.28 * Math.sqrt(1 - (u / w) * (u / w)))) return 2; if (u < w + 2.2 * U && z >= b - 1.5 * U && z < h + 2 * U && (z < b || u >= w || z > (b + (h - b) * 0.72))) return 1; } return 0; };
      return campo(bx, Z, (X, Y, z, face, k, zt) => {
        const s = A[k]; if (!face) { let v = E[k] ? 0.93 : 0.66 + 0.16 * (h32(X >> 1, Y >> 1, 77) - 0.5); if (!E[k] && Math.floor(s) % TJ === 0) v = 0.4; return gasto(tom(r, v, X, Y), c, X, Y, z + P8(1), 0); }
        const fu = furo(s, z); if (fu === 2) return null; if (fu === 1) return gasto(tom(r, Math.floor(s / 2 + z / 2) % 3 ? 0.94 : 0.7, X, Y), c.q ? { q: c.q * 0.8 } : c, X, Y, z + P8(1), 1);
        const t = 1 - z / Math.max(1, zt); let co;
        if (metal) { const pl = P8(1.1), e = Math.floor(s) % pl, g = Math.floor(z) % pl; co = tom(r, !e || !g ? 0.14 : e === 1 ? 0.8 : 0.58 - 0.18 * t, X, Y); if (vnoise(s, z, 7 * U, sd) * 0.6 + vnoise(s, z, 3, 81) * 0.4 > 0.56) co = tom(R.ferrugem, 0.3 + 0.6 * h32(X, Y, 83), X, Y); }
        else co = tijolo(r, s, z, 0.62 - 0.24 * t + 0.1 * (vnoise(s, z, 14 * U, 87) - 0.5), TJ, TH, sd, X, Y);
        if (z < 1.5) co = vz(co, 0.55); if (c.m > 0.25 && zt - z < P8(0.25 + 1.5 * c.m * Math.pow(h32(X, sd, 89), 2)) && h32(X, sd, 91) < 0.55 * c.m + 0.1) return tom(R.mato, 0.3 + 0.55 * h32(X, z, 93), X, Y);      // a hera
        return gasto(co, c, X, Y, z, 1);
      }, zM);
    }

    /* ---------------- a torre aberta ---------------- */
    function torre(o) {
      const [, x, y, c] = o, r = MAT(c.e), sd = c.s || 1, X0 = P8(x), Y0 = P8(y), RR = P8(c.r), esp = P8(c.l || 0.75), n = c.h.length, bx = cx(X0 - RR - 1, Y0 - RR - 1, X0 + RR + 2, Y0 + RR + 2), Z = new Float32Array(bx.w * bx.h), K = new Uint8Array(Z.length), A = new Float32Array(Z.length), V = new Float32Array(Z.length); let zM = 0;
      const alto = a => { const f = ((a / 6.2832) % 1 + 1) % 1 * n, i = Math.floor(f), u = f - i; return P8(c.h[i % n] * (1 - u) + c.h[(i + 1) % n] * u); }, cheio = P8(Math.max(...c.h)), noArco = (a, l) => { if (!l) return -1; const d = ((a - l[0]) % 6.2832 + 6.2832) % 6.2832, t = ((l[1] - l[0]) % 6.2832 + 6.2832) % 6.2832; return d <= t ? d / t : -1; }, ri = RR - esp, le = P8(1.25), portas = (c.a || []).map(a => [a[0], P8(a[1]), P8(a[2]), P8(a[3] || 0)]);
      for (let j = 0; j < bx.h; j++) for (let i = 0; i < bx.w; i++) {
        const dx = bx.x0 + i + 0.5 - X0, dy = bx.y0 + j + 0.5 - Y0, d = Math.hypot(dx, dy); if (d > RR) continue; const k = j * bx.w + i, a = Math.atan2(dy, dx); let z = 0.001, q1 = 3; A[k] = a * RR;
        if (d > ri) { z = alto(a); if (z < cheio * 0.93) z += (h32(Math.floor((a + 4) * RR / (TJ * 2)), sd, 71) - 0.5) * P8(0.36); z = Math.round(z / TH) * TH; q1 = d > RR - 1.4 || d < ri + 1.2 ? 2 : 1; if (z < TH) { z = 0.6; q1 = 3; } }
        else { const e = noArco(a, c.es), pi = noArco(a, c.pi); if (e >= 0 && d > ri - le) { const st = Math.max(3, Math.round(P8(c.es[2]) / Math.max(2, 2.2 * U))), g = Math.floor(e * st); z = (g + 1) / st * P8(c.es[2]); q1 = 4; V[k] = e * st - g; } else if (pi >= 0 && d > ri * (0.42 + 0.3 * vnoise(dx + 90, dy + 90, 5 * U, sd + 3))) { z = P8(c.pi[2]); q1 = 5; } else z = 0.6; }
        Z[k] = z; K[k] = q1; zM = Math.max(zM, z);
      }
      return campo(bx, Z, (X, Y, z, face, k, zt) => {
        const q1 = K[k], a = A[k] / RR, dx = X + 0.5 - X0, dy = Y + 0.5 - Y0, d = Math.hypot(dx, dy);
        if (!face) {
          if (q1 === 3) { let v = 0.4 - 0.16 * lim(-dy / ri, 0, 1); if (d > ri - 2 * U) v -= 0.14; return gasto(laje(r, Math.round(dx + 400), Math.round(dy + 400), Math.round(7 * U / 1.4), v, sd), Object.assign({}, c, { q: (c.q || 0) * 0.6 }), X, Y, 0, 0); }
          if (q1 === 4) return tom(r, V[k] < 0.2 ? 0.3 : 0.5 + 0.32 * z / Math.max(1, P8(c.es[2])) + (V[k] > 0.8 ? 0.12 : 0), X, Y);
          if (q1 === 5) { const g = ((X % Math.round(5 * U / 1.4)) === 0); return gasto(tom(R.madeira, g ? 0.12 : 0.55 + 0.3 * (h32(Math.floor(X / (5 * U / 1.4)), sd, 95) - 0.5), X, Y), c, X, Y, z, 1); }
          return gasto(tom(r, q1 === 2 ? 0.95 : 0.64 + 0.2 * (h32(X >> 1, Y >> 1, 97) - 0.5), X, Y), c, X, Y, z + P8(1), 0);
        }
        if (q1 === 5) return zt - z < 2 * U ? tom(R.madeira, zt - z < 1.2 ? 0.75 : 0.3, X, Y) : null;      // (o assoalho é fino: embaixo dele, o que já estava lá)
        for (const [pa, w, h, b] of portas) { const da = Math.abs(Math.atan2(Math.sin(a - pa), Math.cos(a - pa))) * RR; if (da < w && z >= b && z < b + (h - b) * (0.72 + 0.28 * Math.sqrt(1 - (da / w) * (da / w)))) return b > 0 && dy < 0 ? [150, 178, 190] : dy > 0 && !b ? tom(r, 0.12, X, Y) : [16, 15, 19]; if (da < w + 2.2 * U && z < h + 2 * U && z >= b - U) return gasto(tom(r, 0.92, X, Y), c.q ? { q: c.q * 0.8 } : {}, X, Y, z, 1); }
        const fora = dy > 0, lz = fora ? 0.6 + 0.2 * -dx / RR : 0.42 + 0.16 * dx / RR; let co = tijolo(r, a * RR, z, lz - 0.14 * (1 - z / Math.max(1, zt)), TJ, TH, sd, X, Y); if (z < 1.5) co = vz(co, 0.6);
        if (c.m > 0.25 && q1 < 3 && zt - z < P8(0.2 + 1.6 * c.m * Math.pow(h32(X, sd, 89), 2)) && h32(X, sd, 91) < 0.55 * c.m) return tom(R.mato, 0.3 + 0.55 * h32(X, z, 93), X, Y);
        return gasto(co, c, X, Y, z, 1);
      }, zM);
    }

    /* ---------------- o pedaço de torre deitado: por dentro se anda na parede ---------------- */
    // por fora vira um telhado (some quando alguém entra); por dentro: o chão é a parede curva, os andares viram divisórias de pé, a escada em
    // caracol atravessa o chão em diagonal e as janelas são buracos com a terra embaixo
    function deitada(o) {
      const [, x, y, c] = o, r = MAT(c.e), sd = c.s || 1, L = Math.hypot(P8(c.d[0]), P8(c.d[1])) || 1, ux = P8(c.d[0]) / L, uy = P8(c.d[1]) / L, X0 = P8(x), Y0 = P8(y), RR = P8(c.r), esp = Math.max(3, P8(0.5)), X1 = X0 + ux * L, Y1 = Y0 + uy * L, e0 = P8(0.7);
      const bx = cx(Math.min(X0, X1) - RR - e0, Math.min(Y0, Y1) - RR - e0, Math.max(X0, X1) + RR + e0, Math.max(Y0, Y1) + RR + e0), Z = new Float32Array(bx.w * bx.h), K = new Uint8Array(Z.length), TT = new Float32Array(Z.length), N = new Float32Array(Z.length), ny = Math.abs(ux); let zM = 0;
      const zN = P8(1.15) * (ny > 0.4 ? ny : 0), RN = RR - zN, quebra = (v, k) => (vnoise(v + 500, k * 40, 4 * U, sd + k) - 0.35) * P8(1.3), pis = (c.pi || []).map(t => t * L), jan = (c.ja || []).map(j => [j[0] * L, j[1] * RR]), esps = Math.max(2, P8(0.32)), pe = P8(0.95);
      const local = (X, Y) => { const dx = X + 0.5 - X0, dy = Y + 0.5 - Y0; return [dx * ux + dy * uy, -dx * uy + dy * ux]; }, noCorpo = (t, v) => t > quebra(v, 1) * 0.9 - 1 && t < L - quebra(v, 2);
      const sul = ux >= 0 ? 1 : -1;      // (que lado de v fica para o sul)
      const vao = (t, v, k) => { const m = (h32(k, sd, 101) - 0.5) * RR * 0.7; return Math.abs(v - m) < P8(0.85) + 2 * vnoise(v + 60, t, 3, 103); };
      for (let j = 0; j < bx.h; j++) for (let i = 0; i < bx.w; i++) {
        const [t, v] = local(bx.x0 + i, bx.y0 + j), k = j * bx.w + i, nt = v * sul < 0, av = nt ? Math.abs(v) + zN : Math.abs(v); if (av > RR || (nt && Math.abs(v) > RN) || !noCorpo(t, v)) continue; TT[k] = t; N[k] = v; let z, q1 = 1;
        if (av > RR - esp) { z = (!nt && ny > 0.4 ? P8(0.55) : nt && ny > 0.4 ? zN / ny : P8(0.7)) * (nt ? 0.8 + 0.2 * vnoise(t, 7, 6 * U, sd + 9) : 0.8 + 0.3 * vnoise(t, 7, 6 * U, sd + 9)); q1 = 2; if (z < TH) z = TH; }      // a casca, cortada
        else { const u = av / (RR - esp), nor = v * sul < 0 || ny <= 0.4; z = 0.6 + (u > 0.55 ? Math.pow((u - 0.55) / 0.45, 2) * P8(nor ? 0.9 : 0.35) : 0); q1 = 1; }
        for (let g = 0; g < jan.length; g++) if (q1 === 1 && Math.abs(t - jan[g][0]) < P8(0.75) && Math.abs(v - jan[g][1]) < P8(0.4)) { z = 0.6; q1 = Math.abs(t - jan[g][0]) > P8(0.6) || Math.abs(v - jan[g][1]) > P8(0.27) ? 6 : 5; }
        if (c.es && q1 === 1) { const f = v / (RR - esp), alvo = L * (c.es[0] + (c.es[1] - c.es[0]) * (f + 1) / 2), dg = P8(0.42), a = Math.abs(t - alvo); if (a < P8(0.8)) { const st = Math.floor((v + RR) / dg); z += P8(0.16) + (st % 2) * P8(0.1); q1 = 4; } }      // os degraus, de lado
        for (let g = 0; g < pis.length; g++) if (q1 !== 2 && Math.abs(t - pis[g]) < esps && !vao(t, v, g)) { z = pe * (0.72 + 0.4 * vnoise(v + 80, g * 9, 4 * U, sd + 21)); q1 = 3; }
        Z[k] = z; K[k] = q1; zM = Math.max(zM, z);
      }
      const dentro = campo(bx, Z, (X, Y, z, face, k, zt) => {
        const q1 = K[k], t = TT[k], v = N[k], u = Math.abs(v) / RR;
        if (face) { if (q1 === 3) { const e = zt - z < 1.6 * U ? 0.85 : 0.42; return gasto(z > zt * 0.55 ? tom(R.madeira, e, X, Y) : tijolo(r, Math.abs(uy) > 0.5 ? X : v, z, 0.45, TJ, TH, sd, X, Y), c, X, Y, z, 1); } if (q1 === 4) return tom(r, 0.3, X, Y); return gasto(tijolo(r, t, z, v * sul > 0 ? 0.6 : 0.4, TJ, TH, sd, X, Y), c, X, Y, z, 1); }
        if (q1 === 2) return gasto(tom(r, 0.9 - 0.3 * h32(X >> 1, Y >> 1, 97), X, Y), c, X, Y, z + P8(1), 0); if (q1 === 3) return tom(R.madeira, 0.9, X, Y);
        if (q1 === 5) { const n = vnoise(X, Y, 4, 105); return n > 0.55 ? tom(R.mato, 0.2 + n * 0.3, X, Y) : tom(R.terra, 0.12 + n * 0.3, X, Y); } if (q1 === 6) return tom(r, 0.95, X, Y); if (q1 === 4) return tom(r, 0.72 + 0.2 * h32(X, Y, 107), X, Y);
        // a parede que virou chão: as fiadas correm atravessadas, mais escura no fundo da curva do sul e clara no lado do norte
        const arc = Math.asin(lim(v / (RR - esp), -1, 1)) * RR; let base = 0.5 - 0.2 * Math.pow(u, 2) + (v * sul < 0 ? 0.08 : -0.1) * u; base += 0.08 * Math.sin(t / P8(3) + sd);
        return gasto(tijolo(r, arc, t, base, TJ, TH, sd, X, Y), Object.assign({}, c, { m: (c.m || 0) * 0.7 }), X, Y, z, 0);
      }, zM);
      // por fora: o cilindro, com a luz de cima
      const cv = document.createElement('canvas'), gw = Math.ceil(bx.w / (S / q)) + 1, gx = Math.floor(bx.x0 / (S / q)), gy = Math.floor(bx.y0 / (S / q)), gh = Math.ceil(bx.h / (S / q)) + 1, dn = new Uint8Array(gw * gh); cv.width = bx.w; cv.height = bx.h; const g = cv.getContext('2d'), im = g.createImageData(bx.w, bx.h), D = im.data, B = S / q;
      for (let j = 0; j < bx.h; j++) for (let i = 0; i < bx.w; i++) {
        const X = bx.x0 + i, Y = bx.y0 + j, [t, v] = local(X, Y); if (Math.abs(v) > RR || !noCorpo(t, v)) continue; const u = v / RR, lz = Math.sqrt(1 - u * u), arc = Math.asin(u) * RR; let l = 0.26 + 0.6 * Math.max(0, -u * sul * (ny > 0.4 ? 0.62 : 0.2) + lz * 0.62), co = tijolo(r, arc, t, l, TJ, TH, sd, X, Y);
        for (const j2 of jan) { const a = Math.abs(t - (L - j2[0])), b = Math.abs(v + j2[1] * 0.6); if (a < P8(0.75) && b < P8(0.4)) co = a > P8(0.6) || b > P8(0.27) ? tom(r, 0.95, X, Y) : [14, 13, 17]; }
        if (t < quebra(v, 1) * 0.9 + 1.5 || t > L - quebra(v, 2) - 2.5) co = tom(r, 0.92, X, Y); else for (const p of pis) if (Math.abs(t - p) < 1.6 * U) co = tom(r, 0.9 - 0.3 * Math.abs(u), X, Y);      // a faixa de cada andar
        co = gasto(co, c, X, Y, P8(1), v * sul < 0 ? 0 : 1); if (Math.abs(v) > RR - 1.2) co = vz(co, 0.5); const k = (j * bx.w + i) * 4; D[k] = co[0]; D[k + 1] = co[1]; D[k + 2] = co[2]; D[k + 3] = 255; const a = Math.floor(X / B) - gx, b = Math.floor(Y / B) - gy; if (a >= 0 && b >= 0 && a < gw && b < gh) dn[b * gw + a] = 1;
      }
      g.putImageData(im, 0, 0); tetos.push({ cv, ax: bx.x0, ay: bx.y0, q, x0: gx, y0: gy, gw, gh, dentro: dn, solto: 1 });
      return dentro;
    }

    /* ---------------- o monte de entulho ---------------- */
    function entulho(o) {
      const [, x, y, c] = o, r = MAT(c.e), sd = c.s || 1, X0 = P8(x), Y0 = P8(y), rx = P8(c.rx), ry = P8(c.ry), bx = cx(X0 - rx * 1.25, Y0 - ry * 1.25, X0 + rx * 1.25, Y0 + ry * 1.25), Z = new Float32Array(bx.w * bx.h), I = new Int16Array(Z.length).fill(-1), F = new Uint8Array(Z.length), zt = P8(c.z || 0.8); let zM = 0;
      const monte = (X, Y) => { const d = Math.hypot((X - X0) / rx, (Y - Y0) / ry) * (0.92 + 0.5 * vnoise(X, Y, 9 * U, sd + 13)); return d < 1 ? zt * (1 - d * d) : 0; };
      if (c.z > 0.5) for (let j = 0; j < bx.h; j++) for (let i = 0; i < bx.w; i++) { const X = bx.x0 + i, Y = bx.y0 + j, z = monte(X, Y) * (0.75 + 0.4 * vnoise(X, Y, 5 * U, sd)) - 1; if (z > 0.6) { Z[j * bx.w + i] = z; zM = Math.max(zM, z); } }
      const n = Math.round((c.n || 20) * 1.7); for (let k = 0; k < n; k++) {      // os blocos, cada um virado para um lado
        const a = h32(k, sd, 111) * 6.2832, d = Math.pow(h32(k, sd, 113), 0.7), px = X0 + Math.cos(a) * rx * d, py = Y0 + Math.sin(a) * ry * d, b = Math.round((1.2 + 2.6 * Math.pow(h32(k, sd, 115), 2) * (1.2 - d * 0.6)) * U * (c.g || 1)), h = Math.max(1, Math.round(b * (0.5 + 0.7 * h32(k, sd, 117)))), ag = h32(k, sd, 119) * 1.57, ca = Math.cos(ag), sa = Math.sin(ag), z0 = monte(px, py) * 0.85;
        for (let j = Math.floor(py - b * 1.7); j <= py + b * 1.7; j++) for (let i = Math.floor(px - b * 1.7); i <= px + b * 1.7; i++) { const u = (i + 0.5 - px) * ca + (j + 0.5 - py) * sa, v = -(i + 0.5 - px) * sa + (j + 0.5 - py) * ca; if (Math.abs(u) > b * 1.25 || Math.abs(v) > b * 0.85) continue; const ii = i - bx.x0, jj = j - bx.y0; if (ii < 0 || jj < 0 || ii >= bx.w || jj >= bx.h) continue; const q1 = jj * bx.w + ii, z = z0 + h; if (z > Z[q1]) { Z[q1] = z; I[q1] = k; F[q1] = Math.abs(u) > b * 1.25 - 1 || Math.abs(v) > b * 0.85 - 1 ? 1 : 0; zM = Math.max(zM, z); } }
      }
      return campo(bx, Z, (X, Y, z, face, k) => { const b = I[k]; if (b < 0) { const v = 0.3 + 0.22 * vnoise(X, Y, 3, 121) - (face ? 0.12 : 0); return gasto(tom(r, v, X, Y), c, X, Y, z, face); } const fer = (c.e === 'iroma' || c.fe) && h32(b, sd, 123) < 0.3, h = (h32(b, sd, 125) - 0.5) * 0.18, rr = fer ? R.ferrugem : r; return gasto(tom(rr, (face ? 0.36 : F[k] ? 0.88 : 0.7) + h, X, Y), Object.assign({}, c, { m: (c.m || 0) * 0.6 }), X, Y, z, face); }, zM);
    }

    /* ---------------- o prédio de Iroma ---------------- */
    // por dentro: o piso de placas, as paredes baixas, os cabos e os painéis ainda acesos; por fora: o teto e a fachada (some quando alguém entra)
    function iroma(o) {
      const [, x, y, c] = o, sd = c.s || 1, bx = cx(P8(x), P8(y), P8(x + c.w), P8(y + c.h)), Z = new Float32Array(bx.w * bx.h), K = new Uint8Array(Z.length), W = bx.w, H = bx.h, esp = Math.max(3, P8(0.42)), r = R.iroma, n = c.n || 2, cq = c.c || 0, ld = c.cl || 1; let zM = 0;
      const falta = (i, j) => { const a = ld > 0 ? W - i : i; return cq > 0 && a / W + (H - j) / H * 0.75 < cq + (vnoise(i, j, 7 * U, sd + 5) - 0.5) * 0.22; };      // o canto que caiu
      const zN = Math.round(P8(1.35)), portas = (c.po || []).map(p => [p[0], P8(p[1]), P8(p[2] || 0.9)]), divs = (c.pa || []).map(l => l.map(P8)), mov = (c.mo || []).map(l => [P8(l[0]), P8(l[1]), P8(l[2]), P8(l[3]), l[4]]);      // mo: os móveis [x, y, w, h, tipo] — 0 armário de luzes, 1 mesa com tela, 2 maca, 3 tanque, 4 caixa
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const k = j * W + i; if (falta(i, j) && (i < esp || j < esp || i >= W - esp || j >= H - esp || falta(i + (ld > 0 ? -4 : 4), j - 3))) { if (falta(i, j)) { Z[k] = 0.6; K[k] = 1; } continue; } let z = 0.6, q1 = 1; if (j < zN) { continue; } const N0 = j < zN + esp, S0 = j >= H - esp, O0 = i < esp, L0 = i >= W - esp;
        if (N0 || S0 || O0 || L0) { const vao = portas.some(([l, p, w]) => (l === 'n' && N0 && Math.abs(i - p) < w) || (l === 's' && S0 && Math.abs(i - p) < w) || (l === 'o' && O0 && Math.abs(j - p) < w) || (l === 'l' && L0 && Math.abs(j - p) < w)); if (!vao) { z = S0 ? P8(0.55) * (0.86 + 0.2 * vnoise(i, j, 9 * U, sd)) : zN * (0.84 + 0.16 * vnoise(i, j, 9 * U, sd)); q1 = 2; } }
        else for (const [a, b, d, e] of divs) { const hor = Math.abs(d - a) > Math.abs(e - b); if (hor ? Math.abs(j - b) < esp * 0.5 && i > a && i < d : Math.abs(i - a) < esp * 0.5 && j > b && j < e) { const f = vnoise(i + j, 5, 8 * U, sd + 31); if (f > 0.24) { z = P8(1.1) * (0.55 + 0.6 * f); q1 = 3; } } }
        if (q1 === 1 && falta(i, j)) z = 0.6; else if (q1 === 1) for (let g = 0; g < mov.length; g++) { const [a, b, d, e, t] = mov[g]; if (i >= a && j >= b && i < a + d && j < b + e) { if (t === 3) { const u = Math.hypot((i - a - d / 2) / (d / 2), (j - b - e / 2) / (e / 2)); if (u > 1) continue; } z = P8([1.05, 0.5, 0.38, 1.1, 0.7][t]); q1 = 10 + g; break; } }
        Z[k] = z; K[k] = q1; zM = Math.max(zM, z);
      }
      const pin = (c.lu || []).map(p => [P8(p[0]), P8(p[1])]);
      const dentro = campo(bx, Z, (X, Y, z, face, k, zt) => {
        const i = X - bx.x0, j = Y - bx.y0, q1 = K[k], pl = Math.round(P8(1.5)), n1 = vnoise(X, Y, 9 * U, sd + 7) * 0.6 + vnoise(X, Y, 3, 131) * 0.4;
        if (q1 >= 10) { const [a, b, d, e, t] = mov[q1 - 10], u = i - a, w = j - b, bd = u < 1 || w < 1 || u >= d - 1 || w >= e - 1, fe = vnoise(X, Y, 4 * U, 225) > 0.62;
          if (t === 0) return !face ? tom(fe ? R.ferrugem : r, bd ? 0.9 : 0.6, X, Y) : u < 1 || u >= d - 1 ? tom(r, 0.2, X, Y) : z % Math.round(2.4 * U) < 1 ? tom(r, 0.12, X, Y) : h32(Math.floor(u / (1.6 * U)), Math.floor(z / (2.4 * U)), sd + q1) < 0.3 ? R.luz[2 + (h32(u | 0, z, 227) < 0.5 ? 1 : 0)] : tom(fe ? R.ferrugem : r, 0.4, X, Y);
          if (t === 1) return !face ? (w < e * 0.55 && Math.abs(u - d / 2) < d * 0.3 ? (Math.abs(u - d / 2) > d * 0.3 - 1.2 ? tom(r, 0.95, X, Y) : R.luz[(X + Y * 3) % 5 < 2 ? 3 : 1]) : tom(fe ? R.ferrugem : r, bd ? 0.9 : 0.62, X, Y)) : tom(r, 0.24, X, Y);
          if (t === 2) return !face ? (w < e * 0.24 && !bd ? [196, 204, 208] : tom(bd ? r : R.iroma, bd ? 0.85 : 0.5, X, Y)) : tom(r, 0.26, X, Y);
          if (t === 3) return !face ? tom(R.luz, 0.5 + 0.4 * vnoise(X, Y, 3, 229), X, Y) : z > zt * 0.86 || z < zt * 0.2 ? tom(r, 0.8 - 0.4 * u / d, X, Y) : Math.abs(u / d - 0.3) < 0.06 ? R.luz[4] : tom(R.luz, 0.62 - 0.4 * Math.abs(u / d - 0.45) + 0.2 * (vnoise(X, z * 2, 3, 231) - 0.5), X, Y);
          return tom(fe ? R.ferrugem : r, (face ? 0.34 : bd ? 0.88 : 0.62) - (Math.abs(u - w) < 1 && !face ? 0.3 : 0), X, Y); }
        if (!face) {
          if (q1 > 1) return n1 > 0.66 ? tom(R.ferrugem, 0.6, X, Y) : tom(r, 0.88 - 0.2 * h32(X >> 1, Y >> 1, 133), X, Y);
          const e = i % pl, g = j % pl; let v = 0.36 + 0.1 * (h32(Math.floor(i / pl), Math.floor(j / pl), sd) - 0.5) - (j < P8(3) ? 0.08 : 0); if (!e || !g) v = 0.14; else if (e === 1 || g === 1) v += 0.09; if (e === 2 && g === 2 && (Math.floor(i / pl) + Math.floor(j / pl)) % 3 === 0) v = 0.66;
          let co = tom(r, v, X, Y); if (n1 > 0.63) co = tom(R.ferrugem, 0.1 + 0.6 * vnoise(X, Y, 3, 135), X, Y); if (falta(i, j)) { if (vnoise(X, Y, 5 * U, 137) > 0.45) co = tom(R.mato, 0.2 + 0.5 * h32(X, Y, 139), X, Y); else co = vz(co, 0.8); }
          const f = Math.floor(H * 0.55); if (Math.abs(j - f - Math.round(Math.sin(i / (6 * U)) * 1.5)) < 1 && i > esp && i < W - esp && vnoise(i, 3, 12 * U, sd + 41) > 0.35) co = tom(R.luz, 0.3 + 0.4 * vnoise(i, 9, 5, 143), X, Y);      // o veio de magia que ainda corre no piso
          return co;
        }
        if (q1 === 2 && j < zN + esp) { for (const [a] of pin) { const u = Math.abs(i - a); if (u < P8(0.5) && z > P8(0.4) && z < P8(1)) return u > P8(0.42) || z > P8(0.92) || z < P8(0.48) ? tom(r, 0.9, X, Y) : ((X * 7 + z * 13) % 11 < 3 ? R.luz[3] : R.luz[1 + (z & 1)]); } }
        const e = i % Math.round(P8(1.5)); let co = tom(r, !e ? 0.1 : 0.34 + (j > H - esp - 2 ? 0.22 : 0) - 0.12 * (1 - z / Math.max(1, zt)), X, Y); if (n1 > 0.62) co = tom(R.ferrugem, 0.2 + 0.4 * h32(X, Y, 145), X, Y); if (Math.abs(z - zt * 0.55) < 0.8 && q1 === 2 && j < zN + esp) co = R.luz[vnoise(X, 2, 7 * U, sd + 9) > 0.5 ? 2 : 0]; return z < 1.5 ? vz(co, 0.6) : co;
      }, zM);
      // o lado de fora
      const B = S / q, cv = document.createElement('canvas'), gw = Math.round(W / B), gh = Math.round(H / B), dn = new Uint8Array(gw * gh); cv.width = W; cv.height = H; const g = cv.getContext('2d'), im = g.createImageData(W, H), D = im.data, andar = Math.round(Math.min(P8(2.1), H * 0.66 / n)), jT = H - andar * n, jw = Math.round(P8(1.55)), pw = P8(0.62), piso = Math.max(3, Math.round(3.4 * U / 1.4));
      const caixasT = [0, 1, 2].map(k => [Math.round((0.08 + 0.32 * k + 0.12 * h32(k, sd, 141)) * W), Math.round((0.12 + 0.45 * h32(k, sd, 143)) * jT), Math.round(P8(1 + 1.2 * h32(k, sd, 145))), Math.round(P8(0.7 + 0.6 * h32(k, sd, 147)))]);      // as máquinas do teto
      const bot = c.pl ? [Math.round(W * 0.5 - P8(1.5)), Math.round(jT + andar * (n - 1) - P8(0.42)), Math.round(P8(3)), Math.round(P8(1))] : null;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const X = bx.x0 + i, Y = bx.y0 + j; if (falta(i, j)) continue; const k = (j * W + i) * 4, n1 = vnoise(X, Y, 10 * U, sd + 7) * 0.55 + vnoise(X, Y, 3 * U, 131) * 0.45, bei = falta(i + ld * 2, j) || falta(i, j + 2); let co;
        if (j < jT) { const pl = Math.round(P8(1.6)), ph = Math.round(P8(1.1)), e = i % pl, f = j % ph; let v = 0.54 + 0.1 * ((Math.floor(i / pl) + Math.floor(j / ph)) % 2) + 0.16 * (vnoise(X, Y, 12 * U, 147) - 0.5); if (!e || !f) v = 0.16; if (!j || !i || i === W - 1) v = 0.92; co = tom(r, v, X, Y); if (n1 > 0.55) co = tom(R.ferrugem, 0.3 + 0.55 * vnoise(X, Y, 4, 149), X, Y); for (const [a, b, d, e] of caixasT) if (i >= a && i < a + d + 3 * U && j >= b && j < b + e + 4 * U) { const u = i - a, w = j - b; co = u < d && w < e ? tom(r, u < 1 || w < 1 ? 0.95 : w % Math.round(3 * U) < 1.2 && u > 2 && u < d - 3 ? 0.12 : 0.72, X, Y) : u < d && w < e + 3 * U ? tom(r, 0.3, X, Y) : u > 2 * U && w > 2 * U ? vz(co, 0.55) : co; } if (c.m && vnoise(X, Y, 9 * U, 151) > 1 - c.m * 0.45) co = tom(R.mato, 0.3 + 0.5 * h32(X, Y, 153), X, Y); }
        else { const a = Math.floor((j - jT) / andar), f = (j - jT) % andar, e = i % jw, col = Math.floor(i / jw);
          if (f < piso) co = tom(r, 0.96 - 0.8 * f / piso, X, Y); else { let v = 0.58 - 0.12 * f / andar; if (!e) v = 0.12; else if (e === 1) v = 0.8; if ((e === 3 || e === jw - 3) && (f === piso + 2)) v = 0.95; co = tom(r, v, X, Y); if (n1 + (e < 4 ? 0.1 : 0) > 0.6) co = tom(R.ferrugem, 0.25 + 0.55 * vnoise(X, Y, 3, 155), X, Y);
            const wy = f - piso - P8(0.32), wh = andar - piso - P8(0.85), wx = e - (jw - pw * 1.5) / 2; if (wx >= 0 && wx < pw * 1.5 && wy >= 0 && wy < wh) { const ac = h32(col, a, sd + 157) < 0.26; co = wx < 1 || wy < 1 ? tom(r, 0.2, X, Y) : wy > wh - 1.5 ? tom(r, 0.95, X, Y) : ac ? tom(R.luz, 0.75 - 0.45 * wy / wh, X, Y) : vnoise(X, Y, 3 * U, 159) > 0.66 ? tom(r, 0.75, X, Y) : [11, 16, 22]; } }
          if (c.m && f - piso < P8(1.4) * Math.pow(h32(i, a, sd + 161), 2) * 1.4 && h32(i, a, 163) < c.m * 0.6) co = tom(R.mato, 0.3 + 0.55 * h32(X, Y, 165), X, Y); if (j > H - 3) co = vz(co, 0.6);
          const pt = portas.find(p => p[0] === 's'); if (pt && Math.abs(i - pt[1]) < pt[2] && j > H - P8(1.5)) co = Math.abs(i - pt[1]) > pt[2] - 1.5 || j < H - P8(1.5) + 2 ? tom(r, 0.95, X, Y) : [10, 13, 17]; }
        if (bot) { const a = i - bot[0], b = j - bot[1]; if (a >= 0 && b >= 0 && a < bot[2] && b < bot[3]) { const bd = a < 1 || b < 1 || a >= bot[2] - 1 || b >= bot[3] - 1, gl = Math.floor(a / (bot[2] / 5)), ga = Math.floor((a % (bot[2] / 5)) / (bot[2] / 5) * 5), gb = Math.floor(b / bot[3] * 6); co = bd ? tom(r, 0.85, X, Y) : gb > 0 && gb < 5 && ga > 0 && ga < 4 && (h32(ga * 3 + gb, gl, sd + 167) < 0.5) ? R.luz[h32(X, Y, 169) < 0.85 ? 3 : 1] : tom(r, 0.14, X, Y); } }
        if (bei) co = tom(j < jT ? r : R.ferrugem, 0.9, X, Y); if (c.q) co = gasto(co, { q: c.q }, X, Y, 9, 1); D[k] = co[0]; D[k + 1] = co[1]; D[k + 2] = co[2]; D[k + 3] = 255; const a = Math.floor(i / B), b = Math.floor(j / B); if (a < gw && b < gh) dn[b * gw + a] = 1;
      }
      g.putImageData(im, 0, 0); if (!c.semTeto) tetos.push({ cv, ax: bx.x0, ay: bx.y0, q, x0: Math.round(bx.x0 / B), y0: Math.round(bx.y0 / B), gw, gh, dentro: dn, solto: 1 }); return dentro;
    }

    /* ---------------- a vala: o esgoto a céu aberto e a trincheira ---------------- */
    function vala(o) {
      const [, x, y, c] = o, sd = c.s || 1, r = MAT(c.e), pts = c.p.map(p => [P8(x + p[0]), P8(y + p[1])]), lw = P8(c.l) / 2, fz = P8(c.z || 1), be = P8(0.32), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), m = caixa(Math.min(...xs) - lw - be * 2, Math.min(...ys) - lw - be * 2, Math.max(...xs) + lw + be * 2, Math.max(...ys) + lw + be * 2, PW, PH); if (!m) return { m }; const C = new Uint8Array(m.w * m.h * 3), AG = new Uint8Array(m.w * m.h), terra = c.e === 'terra', D0 = new Float32Array(m.w * m.h), SS = new Float32Array(D0.length), HB = new Int16Array(D0.length);
      const ra = (c.r || []).map(q1 => [P8(x + q1[0]), P8(y + q1[1]), P8(q1[2])]), rampa = (X, Y) => { let v = 0; for (const [a, b, d] of ra) v = Math.max(v, 1 - Math.hypot((X - a) * (0.82 + 0.3 * lim((Y - b) / d, -1, 1)), (Y - b) * 0.9) / d + (vnoise(X, Y, 6 * U, 171) - 0.5) * 0.75 + (vnoise(X, Y, 2.5 * U, 173) - 0.5) * 0.3); return v; }, desceR = Y => { let m2 = 0; for (const [, b, d] of ra) m2 = Math.max(m2, lim((Y - b + d) / (2 * d), 0, 1)); return m2; };
      const vr = varre(m.x0, m.y0, m.w, m.h, pts, 0, lw + be * 3); for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) { const k = j * m.w + i; D0[k] = vr.d[k] + (terra ? (vnoise(m.x0 + i, m.y0 + j, 5 * U, sd) - 0.5) * P8(0.5) : 0); SS[k] = vr.s[k]; HB[k] = D0[k] < lw ? (j ? HB[k - m.w] : 999) + 1 : 0; }
      const bocas = (c.b || []).map(q1 => [P8(x + q1[0]), P8(y + q1[1]), P8(q1[2])]), totV = pts.slice(1).reduce((a, q1, i) => a + Math.hypot(q1[0] - pts[i][0], q1[1] - pts[i][1]), 0), naBoca = (X, Y) => bocas.some(b => Math.abs(X - b[0]) < b[2] && Math.abs(Y - b[1]) < b[2] * 1.6);      // (c.b: onde outra vala entra; c.ab: as pontas abertas)
      const canos = (c.c || []).map(q1 => [P8(x + q1[0]), P8(q1[1]), AGUAS[q1[2]] ? ramp(AGUAS[q1[2]][1]) : ramp(AGUAS[4][1])]), esc = (c.es || []).map(v => P8(x + v));
      const p = (k, co) => { m.d[k] = 1; C[k * 3] = co[0]; C[k * 3 + 1] = co[1]; C[k * 3 + 2] = co[2]; };
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) {
        const k = j * m.w + i, X = m.x0 + i, Y = m.y0 + j, d = D0[k], s = SS[k], h = HB[k], v = rampa(X, Y); if (bocas.length && naBoca(X, Y) || c.ab && (s < 0.02 || s > totV - 0.02)) continue;
        if (d >= lw) { if (d < lw + be) { if (v > 0.1) { if (v > 0.25) p(k, tom(R.terra, 0.5 + 0.3 * vnoise(X, Y, 4, 173), X, Y)); continue; } if (terra) { const sc = (Math.floor(s / P8(0.55)) + Math.floor(sd)) % 5 < 3 && vnoise(s, 3, 20 * U, sd + 3) > 0.4; if (sc) { const e = Math.floor(s) % Math.round(P8(0.55)); p(k, e < 1 ? tom(R.areia, 0.1, X, Y) : tom(R.areia, 0.62 - 0.3 * Math.abs((d - lw) / be - 0.4), X, Y)); } else if (d < lw + be * 0.6) p(k, tom(R.terra, 0.62 + 0.25 * h32(X, Y, 175), X, Y)); } else { const bl = Math.round(P8(1.3)), e = Math.floor(s + 4000) % bl; if (h32(Math.floor((s + 4000) / bl), sd, 177) < 0.08) continue; p(k, gasto(tom(R.coroa, !e ? 0.12 : d < lw + 1.3 || d > lw + be - 1.2 ? 0.55 : 0.8, X, Y), c, X, Y, P8(1), 0)); } } continue; }
        if (v > 0.12) { const t = v + 0.12 * (h32(X >> 1, Y >> 1, 179) - 0.5); if (v > 0.18 || h32(X, Y, 181) < 0.6) p(k, h32(X >> 1, Y >> 1, sd + 183) < 0.035 ? tom(r, 0.75, X, Y) : tom(R.terra, 0.74 - 0.46 * desceR(Y) + 0.1 * lim(t, 0, 0.6) + 0.16 * (vnoise(X, Y * 2.2, 5 * U, 175) - 0.5) - (v < 0.24 ? 0.16 : 0), X, Y)); continue; }      // a rampa de terra
        if (h < fz && h < 900) {      // a face do norte
          const z = fz - h; let co = terra ? ((Math.floor(s + 4000) % Math.round(P8(1.5))) < 2 * U ? tom(R.madeira, 0.7 - 0.3 * h / fz, X, Y) : h % Math.round(P8(0.42)) < 1 ? tom(R.madeira, 0.15, X, Y) : vnoise(s, 5, 24 * U, sd + 5) > 0.4 ? tom(R.madeira, 0.5 - 0.2 * h / fz + 0.14 * (h32(Math.floor(h / P8(0.42)), Math.floor(s / P8(3)), 185) - 0.5), X, Y) : tom(R.terra, 0.42 - 0.25 * h / fz + 0.16 * vnoise(X, Y, 3, 187), X, Y)) : tijolo(r, s, z, 0.5 - 0.28 * h / fz + 0.12 * (vnoise(X, Y, 14 * U, 189) - 0.5), TJ, TH, sd, X, Y);
          if (!terra && h / fz > 0.58 && vnoise(X, Y, 4 * U, 191) > 0.42) co = tom(c.lim ? ramp(AGUAS[c.lim][1]) : ramp(AGUAS[4][1]), 0.55 - 0.3 * h / fz + 0.3 * vnoise(X, Y, 9, 193), X, Y); if (h <= 2) co = vz(co, 0.45); if (h > fz - 2) co = vz(co, 0.6); p(k, co); continue; }
        if (h < fz + 3 * U && !terra) { /* a sombra da parede em cima da água */ const w = T.chaoAt(X, Y); if (w) { p(k, vz(w, 0.55)); AG[k] = 1; } }
        else if (D0[k] > lw - 2.2 * U) { const w = T.chaoAt(X, Y); if (w) { p(k, vz(w, 0.72)); AG[k] = 1; } }
      }
      const pon = (X, Y, co) => { const i = X - m.x0, j = Y - m.y0; if (i >= 0 && j >= 0 && i < m.w && j < m.h) p(j * m.w + i, co); }, topo = X => { const i = Math.round(X) - m.x0; if (i < 0 || i >= m.w) return null; for (let j = 0; j < m.h; j++) if (HB[j * m.w + i] > 0 && HB[j * m.w + i] < 900) return m.y0 + j; return null; };
      for (const [a, rr, cor] of canos) { const t = topo(a); if (t == null) continue; const cy = Math.round(t + fz * 0.45), XX = Math.round(a), fe = h32(XX, sd, 195) < 0.7 ? R.ferrugem : r === R.iroma ? R.coroa : R.iroma; for (let j = Math.ceil(-rr - 2); j <= rr + 2; j++) for (let i = Math.ceil(-rr - 2); i <= rr + 2; i++) { const d = Math.hypot(i, j); if (d <= rr + 1.6) pon(XX + i, cy + j, d > rr - 0.8 ? tom(fe, 0.6 - j / rr * 0.35, XX + i, cy + j) : [7, 9, 10]); }
        for (let k = 1; k < fz * 0.75; k++) for (let i = -Math.round(rr * 0.6); i <= rr * 0.6; i++) pon(XX + i + Math.round(Math.sin(k * 0.4) * 0.7), Math.round(cy + rr * 0.5 + k), cor[((i + k * 2) % 3 + 3) % 3 + 1 + (i === 0 ? 1 : 0)] || cor[3]); }
      for (const a of esc) { const t = topo(a); if (t == null) continue; const X = Math.round(a), w = Math.round(P8(0.45)); for (let k = -3; k < fz + 2; k++) { pon(X, t + k, tom(R.ferrugem, 0.75, X, k)); pon(X + 1, t + k, R.ferrugem[0]); pon(X + w, t + k, tom(R.ferrugem, 0.75, X, k)); pon(X + w + 1, t + k, R.ferrugem[0]); if (k % Math.round(3 * U) === 0) for (let i = 0; i < w; i++) pon(X + i, t + k, R.ferrugem[4]); } }
      return { m, agua: AG, contorno: null, cor: (X, Y, i, j) => { const k = (j * m.w + i) * 3; return [C[k], C[k + 1], C[k + 2]]; } };
    }
    /* ---------------- a laje caída, a carcaça, o poste, a fenda e a coluna ---------------- */
    function lajeC(o) {
      const [, x, y, c] = o, sd = c.s || 1, r = MAT(c.e || 'coroa'), L = Math.hypot(P8(c.d[0]), P8(c.d[1])), ux = P8(c.d[0]) / L, uy = P8(c.d[1]) / L, lw = P8(c.l) / 2, X0 = P8(x), Y0 = P8(y), bx = cx(Math.min(X0, X0 + ux * L) - lw - 2, Math.min(Y0, Y0 + uy * L) - lw - 2, Math.max(X0, X0 + ux * L) + lw + 2, Math.max(Y0, Y0 + uy * L) + lw + 2), Z = new Float32Array(bx.w * bx.h), V = new Float32Array(Z.length), Q1 = new Float32Array(Z.length);
      for (let j = 0; j < bx.h; j++) for (let i = 0; i < bx.w; i++) { const dx = bx.x0 + i + 0.5 - X0, dy = bx.y0 + j + 0.5 - Y0, t = dx * ux + dy * uy, v = -dx * uy + dy * ux; if (t < vnoise(v + 90, 1, 4 * U, sd) * 5 * U || t > L - vnoise(v + 90, 9, 4 * U, sd) * 5 * U || Math.abs(v) > lw - vnoise(t, v > 0 ? 3 : 7, 5 * U, sd) * 4 * U) continue; Z[j * bx.w + i] = 3 * U; V[j * bx.w + i] = v; Q1[j * bx.w + i] = t; }
      return campo(bx, Z, (X, Y, z, face, k) => { if (face) return h32(X >> 1, 3, sd) < 0.12 ? R.ferrugem[3] : tom(r, 0.2, X, Y); const t = Q1[k], v = V[k], f = Math.sin(Math.PI * lim(t / L, 0, 1)), ra = Math.abs(v - Math.sin(t / (5 * U) + sd) * 3 * U) < 0.8 || Math.floor(t) % Math.round(P8(1.6)) === 0; return gasto(tom(r, ra ? 0.16 : 0.68 - 0.26 * f + (Math.abs(v) > lw - 4 * U ? 0.1 : 0), X, Y), c, X, Y, z + P8(1), 0); }, 3 * U);
    }
    function carcaca(o) {      // o carro de magia, enferrujado
      const [, x, y, c] = o, sd = c.s || 1, dt = !!c.a, w = P8(dt ? 1.7 : c.k === 'trem' ? 6.4 : 3.2), h = P8(dt ? (c.k === 'trem' ? 6.4 : 3.2) : 1.7), bx = cx(P8(x) - w / 2, P8(y) - h / 2, P8(x) + w / 2, P8(y) + h / 2), Z = new Float32Array(bx.w * bx.h), W = bx.w, H = bx.h, zt = P8(0.85), cp = P8(0.28), can = 3 * U;
      const comp = (i, j) => (dt ? j : i), larg = (i, j) => (dt ? i : j), CL = dt ? H : W, LL = dt ? W : H;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = Math.min(i, W - 1 - i), b = Math.min(j, H - 1 - j); if (a + b < can) continue; const t = comp(i, j) / CL; Z[j * W + i] = c.k === 'trem' ? zt * 1.2 : t < 0.2 || t > 0.86 ? zt - cp : zt; if (vnoise(i, j, 6 * U, sd) > 0.86) Z[j * W + i] = zt * 0.4; }
      return campo(bx, Z, (X, Y, z, face, k, zt2) => { const i = k % W, j = (k / W) | 0, t = comp(i, j) / CL, l = larg(i, j) / LL, n1 = vnoise(X, Y, 6 * U, sd + 3) * 0.55 + vnoise(X, Y, 3, 197) * 0.45; let co = tom(R.iroma, face ? 0.42 : 0.66 - 0.14 * l, X, Y); if (n1 > 0.42) co = tom(R.ferrugem, (face ? 0.2 : 0.38) + 0.4 * vnoise(X, Y, 3, 199), X, Y);
        if (!face) { const jan = c.k === 'trem' ? (t * 6) % 1 > 0.2 && (t * 6) % 1 < 0.8 && l > 0.2 && l < 0.8 && h32(Math.floor(t * 6), sd, 201) < 0.45 : l > 0.16 && l < 0.84 && ((t > 0.24 && t < 0.34) || (t > 0.72 && t < 0.8)); if (jan) return (X + Y) % 7 ? [13, 17, 22] : tom(R.iroma, 0.9, X, Y); if (i < 1 || j < 1) co = tom(R.ferrugem, 0.95, X, Y); if (Math.abs(l - 0.5) < 0.04 && t > 0.36 && t < 0.7) co = R.luz[vnoise(X, Y, 5, 203) > 0.5 ? 2 : 0]; if (c.m && vnoise(X, Y, 5 * U, 205) > 1 - c.m * 0.45) co = tom(R.mato, 0.5, X, Y); return co; }
        if (!dt && z < zt * 0.36) { const u = Math.min(Math.abs(t - 0.22), Math.abs(t - 0.78)) * CL; if (u < P8(0.34)) return [14, 14, 17]; } if (z < 1) return vz(co, 0.5); return co; }, zt * 1.2);
    }
    function poste(o) {
      const [, x, y, c] = o, a = (c.a == null ? 12 : c.a) * Math.PI / 180, X0 = P8(x), Y0 = P8(y), L = P8(c.z || 2.4), dx = Math.sin(a), dy = -Math.cos(a), m = caixa(X0 - L - 4, Y0 - L - 6, X0 + L + 6, Y0 + L + 4, PW, PH); if (!m) return { m }; const C = new Map(), pon = (X, Y, co) => { X = Math.round(X); Y = Math.round(Y); const i = X - m.x0, j = Y - m.y0; if (i >= 0 && j >= 0 && i < m.w && j < m.h) { m.d[j * m.w + i] = 1; C.set(j * m.w + i, co); } };
      for (let k = 0; k < L; k++) { const px = X0 + dx * k, py = Y0 + dy * k; pon(px, py, tom(h32(k >> 2, 3, c.s || 1) < 0.3 ? R.ferrugem : R.iroma, 0.85, k, 0)); pon(px + 1, py, R.iroma[2]); if (k < 3 * U) { pon(px - 1, py, R.iroma[3]); pon(px + 2, py, R.iroma[1]); } } const tx = X0 + dx * L, ty = Y0 + dy * L; for (let i = -4 * U; i <= 4 * U; i++) { pon(tx + i, ty, R.iroma[5]); if (Math.abs(i) < 3 * U) pon(tx + i, ty + 1, c.on ? R.luz[4] : R.iroma[1]); if (c.on && Math.abs(i) < 2 * U) pon(tx + i, ty + 2, R.luz[3]); }
      return { m, contorno: null, cor: (X, Y, i, j) => C.get(j * m.w + i) };
    }
    function fenda(o) {
      const [, x, y, c] = o, sd = c.s || 1, pts = c.p.map(p => [P8(x + p[0]), P8(y + p[1])]), lw = P8(c.l || 1) / 2, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), m = caixa(Math.min(...xs) - lw * 2, Math.min(...ys) - lw * 2, Math.max(...xs) + lw * 2, Math.max(...ys) + lw * 2, PW, PH); if (!m) return { m }; const C = new Uint8Array(m.w * m.h), tot = naLinha(pts, pts[pts.length - 1][0], pts[pts.length - 1][1])[1];
      const vr = varre(m.x0, m.y0, m.w, m.h, pts, 0, lw * 3 + 4 * U); for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) { const X = m.x0 + i, Y = m.y0 + j, d = vr.d[j * m.w + i], s = vr.s[j * m.w + i]; if (d > 1e8) continue; const f = Math.min(1, s / P8(3), (tot - s) / P8(3)), w = lw * (0.35 + 0.65 * f) * (0.7 + 0.7 * vnoise(s, 3, 9 * U, sd)) + (vnoise(X, Y, 3 * U, sd + 5) - 0.5) * 3 * U, k = j * m.w + i; if (d < w) { m.d[k] = 1; C[k] = (j ? C[k - m.w] : 0) + 1 > 250 ? 250 : (j ? C[k - m.w] : 0) + 1; } }
      const f = P8(0.8); return { m, contorno: null, cor: (X, Y, i, j) => { const h = C[j * m.w + i]; return h === 1 ? tom(R.terra, 0.85, X, Y) : h < f ? tom(R.terra, 0.55 - 0.5 * h / f + 0.12 * vnoise(X, Y, 3, 207) - (h % Math.round(4 * U) === 0 ? 0.12 : 0), X, Y) : c.on ? tom(R.luz, 0.12 * vnoise(X, Y, 5, 209), X, Y) : [9, 8, 11]; } };
    }
    function cratera(o) {
      const [, x, y, c] = o, sd = c.s || 1, X0 = P8(x), Y0 = P8(y), RR = P8(c.r), fz = P8(c.z || c.r * 0.35), m = caixa(X0 - RR * 1.9, Y0 - RR * 1.7, X0 + RR * 1.9, Y0 + RR * 1.7, PW, PH); if (!m) return { m }; const C = new Uint8Array(m.w * m.h * 3), H = new Int16Array(m.w * m.h);
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) { const X = m.x0 + i, Y = m.y0 + j, dx = X + 0.5 - X0, dy = (Y + 0.5 - Y0) * 1.15, a = Math.atan2(dy, dx), d = Math.hypot(dx, dy) / RR + (vnoise(X, Y, 5 * U, sd) - 0.5) * 0.28, k = j * m.w + i; let co = null; H[k] = d < 1 ? (j ? H[k - m.w] : 0) + 1 : 0;
        if (d < 1) { const h = H[k]; co = h < 2 ? tom(R.terra, 0.8, X, Y) : h < fz ? tom(R.terra, 0.55 - 0.32 * h / fz + 0.18 * vnoise(X, Y, 3, 213), X, Y) : tom(R.terra, 0.14 + 0.3 * d * (dy > 0 ? 1 : 0.6) + 0.14 * vnoise(X, Y, 4, 215), X, Y); if (d < 0.5 && vnoise(X, Y, 4 * U, 217) > 0.45) co = vz(co, 0.5); }
        else { const rai = 1.18 + 0.62 * Math.pow(vnoise(a * 7 + 60, 3, 1, sd + 7), 2); if (d < 1.13) co = tom(R.terra, 0.66 + 0.25 * h32(X >> 1, Y >> 1, 219), X, Y); else if (d < rai && h32(X, Y, 221) < 1.5 - d * 0.7) { const w = T.chaoAt(X, Y); co = w && vz(w, 0.45 + 0.25 * (d - 1)); } else if (d < 1.8 && h32(X >> 1, Y >> 1, 223) < 0.02) co = tom(R.terra, 0.7, X, Y); }
        if (co) { m.d[k] = 1; C[k * 3] = co[0]; C[k * 3 + 1] = co[1]; C[k * 3 + 2] = co[2]; } }
      return { m, contorno: null, cor: (X, Y, i, j) => { const k = (j * m.w + i) * 3; return [C[k], C[k + 1], C[k + 2]]; } };
    }
    function coluna(o) {
      const [, x, y, c] = o, sd = c.s || 1, r = MAT(c.e), rr = P8(c.r || 0.5), X0 = P8(x), Y0 = P8(y);
      if (c.d) {      // caída, em gomos
        const L = Math.hypot(P8(c.d[0]), P8(c.d[1])), ux = P8(c.d[0]) / L, uy = P8(c.d[1]) / L, bx = cx(Math.min(X0, X0 + ux * L) - rr, Math.min(Y0, Y0 + uy * L) - rr, Math.max(X0, X0 + ux * L) + rr, Math.max(Y0, Y0 + uy * L) + rr), Z = new Float32Array(bx.w * bx.h), V = new Float32Array(Z.length), Q1 = new Float32Array(Z.length), g = P8(1.15); for (let j = 0; j < bx.h; j++) for (let i = 0; i < bx.w; i++) { const dx = bx.x0 + i + 0.5 - X0, dy = bx.y0 + j + 0.5 - Y0, t = dx * ux + dy * uy, k = Math.floor(t / g), v = -dx * uy + dy * ux + (h32(k, sd, 211) - 0.5) * rr * 0.5; if (t < 0 || t > L || Math.abs(v) > rr || t % g < 1.4 * U) continue; Z[j * bx.w + i] = Math.sqrt(rr * rr - v * v) + 1; V[j * bx.w + i] = v; Q1[j * bx.w + i] = t; }
        return campo(bx, Z, (X, Y, z, face, k) => { const u = V[k] / rr, est = Math.floor((Math.asin(lim(u, -1, 1)) + 2) * rr / (2 * U)) % 2; return gasto(tom(r, 0.72 - 0.4 * u * (ux >= 0 ? 1 : -1) - (est ? 0.14 : 0), X, Y), c, X, Y, z + P8(1), 0); }, rr);
      }
      const bx = cx(X0 - rr * 1.4, Y0 - rr * 1.4, X0 + rr * 1.4 + 1, Y0 + rr * 1.4 + 1), Z = new Float32Array(bx.w * bx.h), zt = P8(c.z || 2); for (let j = 0; j < bx.h; j++) for (let i = 0; i < bx.w; i++) { const dx = bx.x0 + i + 0.5 - X0, dy = bx.y0 + j + 0.5 - Y0, d = Math.hypot(dx, dy); if (d <= rr) Z[j * bx.w + i] = zt + (vnoise(dx + 50, dy + 50, 3 * U, sd) - 0.5) * P8(0.5); else if (Math.max(Math.abs(dx), Math.abs(dy)) < rr * 1.35) Z[j * bx.w + i] = 2 * U; }
      return campo(bx, Z, (X, Y, z, face, k, zt2) => { const u = (X + 0.5 - X0) / rr; if (Math.abs(Z[k] - 2 * U) < 0.1) return tom(r, face ? 0.4 : 0.8, X, Y); if (!face) return gasto(tom(r, 0.86, X, Y), c, X, Y, 99, 0); const est = Math.floor((Math.asin(lim(u, -1, 1)) + 2) * rr / (1.6 * U)) % 2; return gasto(tom(r, 0.68 - 0.34 * u - (est ? 0.16 : 0) - (z % Math.round(P8(0.9)) < 1 ? 0.15 : 0), X, Y), c, X, Y, z, 1); }, zt + P8(0.3));
    }
    // a casa em ruínas das vilas e cidades (['h', …, 'ruina']): sem telhado, com o que sobrou das paredes e do assoalho
    function aberta(cxQ, cyQ, ang, larg, fundo) {
      const sd = Math.round(cxQ * 31 + cyQ * 17) % 900 + 1, a = ang * Math.PI / 180, nx = Math.cos(a), ny = Math.sin(a), tx = -ny, ty = nx, l = 0.45, hw = larg / 2 - l / 2, hd = fundo / 2 - l / 2, cs = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]], alt = Math.min(1.5, fundo * 0.36), p = [];
      for (let k = 0; k < 4; k++) { const A = cs[k], B = cs[(k + 1) % 4], L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(2, Math.round(L / 0.6)); for (let i = 0; i < n; i++) { const t = A[0] + (B[0] - A[0]) * i / n, s = A[1] + (B[1] - A[1]) * i / n, x = tx * t + nx * s, y = ty * t + ny * s, q1 = vnoise((cxQ + x) * 9 + 400, (cyQ + y) * 9 + 400, 13, sd); p.push([x, y, k === 0 && Math.abs(t) < 0.6 ? 0 : q1 < 0.3 ? 0 : q1 < 0.55 ? alt * 0.45 : alt * (y > 0.2 ? 0.7 : 1)]); } }
      const w = parede(['rm', cxQ, cyQ, { p, f: 1, l, e: 'velha', s: sd, m: 0.35 }]), R1 = Math.hypot(larg, fundo) / 2, m = caixa(P8(cxQ - R1), P8(cyQ - R1 - alt - 0.6), P8(cxQ + R1), P8(cyQ + R1), PW, PH); if (!m) return { m }; const C = new Uint8Array(m.w * m.h * 3), wp = Math.max(3, Math.round(3.4 * U));
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) { const X = m.x0 + i, Y = m.y0 + j, dx = X + 0.5 - P8(cxQ), dy = Y + 0.5 - P8(cyQ), s = dx * nx + dy * ny, t = dx * tx + dy * ty, k = j * m.w + i; let co = null; if (Math.abs(s) < P8(hd) && Math.abs(t) < P8(hw)) { const v = vnoise(X, Y, 7 * U, sd + 3), g = Math.floor(s + 4000), b = Math.floor(g / wp); co = v > 0.62 ? tom(R.mato, 0.3 + 0.4 * h32(X, Y, 233), X, Y) : v > 0.54 ? tom(R.terra, 0.45, X, Y) : tom(R.madeira, g % wp === 0 ? 0.12 : 0.5 + 0.3 * (h32(b, Math.floor((t + 4000 + b * 7) / P8(1.4)), sd) - 0.5), X, Y); if (h32(X >> 1, Y >> 1, sd + 5) < 0.05) co = tom(R.velha, 0.75, X, Y); }
        if (w.m) { const a1 = X - w.m.x0, b1 = Y - w.m.y0; if (a1 >= 0 && b1 >= 0 && a1 < w.m.w && b1 < w.m.h && w.m.d[b1 * w.m.w + a1] === 1) co = w.cor(X, Y, a1, b1); } if (co) { m.d[k] = 1; C[k * 3] = co[0]; C[k * 3 + 1] = co[1]; C[k * 3 + 2] = co[2]; } }
      return { m, contorno: null, cor: (X, Y, i, j) => { const k = (j * m.w + i) * 3; return [C[k], C[k + 1], C[k + 2]]; } };
    }
    const base = { _aberta: aberta, rm: parede, tr: torre, tc: deitada, en: entulho, ib: iroma, va: vala, lj: lajeC, vh: carcaca, pt: poste, fi: fenda, co: coluna, cr: cratera }, kit = { S, U, P8, PW, PH, caixa, h32, vnoise, q, tetos, chaoAt: T.chaoAt, vazioAt: T.vazioAt || (() => true), vz, lim, tom, tijolo, laje, gasto, campo, cx, varre, MAT, TJ, TH, R };
    for (const f of MAIS) Object.assign(base, f(kit)); return base;      // (lote 501) as peças do 06z9
  }
  const MAIS = [], mais = (f, l) => { MAIS.push(f); for (const [id, s, pe, or] of l) { TIPOS.push(id); SOMBRA[id] = s; if (pe) EM_PE.add(id); if (or != null) ORD[id] = or; } }, ORD = {};
  const SOMBRA = { rm: [5, 2, 0.6], tr: [8, 4, 0.55], tc: [4, 4, 0.6], en: [2, 1, 0.65], ib: [6, 3, 0.55], va: [0, 0, 1], lj: [1, 2, 0.6], vh: [2, 2, 0.6], pt: [1, 0, 0.75], fi: [0, 0, 1], cr: [0, 0, 1], co: [4, 2, 0.6] };
  // a ordem: o que é do chão primeiro; o que está em pé, pelo sul de cada um
  const ordem = o => { const c = o[3] || {}; if (ORD[o[0]] != null) return ORD[o[0]] + (o[2] + (c.h || 0)) / 100000; if (o[0] === 'bk') return -0.24; if (o[0] === 'ar') return -0.22 + o[2] / 100000; if (o[0] === 'mv') return 5.19; if (o[0] === 'tp' || o[0] === 'tl') return 5.9 + (o[2] + (c.h || 0)) / 10000; if (o[0] === 'fi' || o[0] === 'cr') return -0.3; if (o[0] === 'va') return -0.25; if (o[0] === 'tr') return 5.62 + o[2] / 10000; if (o[0] === 'lj') return 0.2; const s = o[0] === 'rm' ? Math.max(...c.p.map(p => p[1])) : o[0] === 'ib' ? c.h : o[0] === 'tc' ? Math.max(0, c.d[1]) + c.r * 0.5 : o[0] === 'tr' ? c.r * 0.7 : 0; return 5.2 + (o[2] + s) / 10000; };
  // onde fica o vão da divisória k do pedaço de torre (em quadrados, a partir do eixo), para as paredes baterem com o desenho
  const h32 = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }, vaoDe = (sd, k, r) => (h32(k, sd, 101) - 0.5) * r * 0.7;
  // o meio da peça, em quadrados (o que decide se ela entra num recorte)
  function meio(o) { const c = o[3] || {}, x = o[1], y = o[2]; if (Array.isArray(c.p)) { const m = c.p[Math.floor(c.p.length / 2)]; if (c.p.length === 2) return [x + (c.p[0][0] + m[0]) / 2, y + (c.p[0][1] + m[1]) / 2]; return [x + m[0], y + m[1]]; } if (o[0] === 'ib' || o[0] === 'bk' || o[0] === 'tp' || o[0] === 'mv') return [x + c.w / 2, y + c.h / 2]; if (c.d) return [x + c.d[0] / 2, y + c.d[1] / 2]; return [x, y]; }
  /* (o golpe que derruba) ['Q', x, y, r]: em volta desse ponto, a parede e a torre ficam só com o pé. → a peça quebrada, ou null se nada mudou */
  function quebrada(o, q) {
    const [, x, y, r] = q, c = o[3]; if (!c) return null; const cai = (px, py, h) => { const d = Math.hypot(px - x, py - y); return d < r ? Math.min(h, 0.28) : d < r + 0.9 ? Math.min(h, h * (0.35 + 0.65 * (d - r) / 0.9)) : h; }; let mudou = false;
    if (o[0] === 'rm') { const p = []; for (let i = 0; i < c.p.length; i++) { const a = c.p[i], b = c.p[i + 1]; p.push(a); if (!b) break; const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = L > 0.9 ? Math.ceil(L / 0.6) : 1; for (let k = 1; k < n; k++) p.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, a[2] + (b[2] - a[2]) * k / n]); }
      const l = p.map(v => { const h = cai(o[1] + v[0], o[2] + v[1], v[2]); if (h < v[2] - 0.1) mudou = true; return [v[0], v[1], h]; }); return mudou ? [o[0], o[1], o[2], Object.assign({}, c, { p: l, a: (c.a || []).filter(a => Math.hypot(o[1] + a[0] - x, o[2] + a[1] - y) > r + 1) })] : null; }
    if (o[0] === 'tr') { const n = c.h.length, l = c.h.map((h, k) => { const a = k / n * 6.2832, v = cai(o[1] + Math.cos(a) * (c.r - 0.3), o[2] + Math.sin(a) * (c.r - 0.3), h); if (v < h - 0.1) mudou = true; return v; }); return mudou ? [o[0], o[1], o[2], Object.assign({}, c, { h: l })] : null; }
    return null;
  }
  return { mais, quebrada, meio, vaoDe, fazer, SOMBRA, TIPOS, EM_PE, AGUAS, R, ordem, tem: t => TIPOS.includes(t) };
})();
