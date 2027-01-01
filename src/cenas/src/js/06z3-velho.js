/* ---------------------------------------------------------------
   06z3. O LUGAR VELHO, EM PIXEL ART (lote 576): o desgaste que o tempo deixa no desenho do mapa. O plano não muda: o desenho
   pronto ganha poeira, rachaduras, musgo, mato nas frestas, teias nos cantos, piso faltando e entulho (e a marca do que houve ali:
   o fogo, a água, a luta). Mora em sc.px.vel = { n: 1 usado | 2 abandonado | 3 em ruínas, e: o que houve, s: a semente }.
   Os telhados envelhecem juntos. Abandonado e em ruínas: as janelas e as chaminés apagam.
   --------------------------------------------------------------- */
const Velho = (() => {
  const EV = ['nada', 'incendio', 'saque', 'batalha', 'inundacao'], limpa = v => (v && typeof v === 'object' && (v.n > 0 || (v.e && v.e !== 'nada')) ? { n: Math.max(0, Math.min(3, Math.round(Number(v.n) || 0))), e: EV.includes(v.e) ? v.e : 'nada', s: (Number(v.s) >>> 0) % 100000 } : null);
  const h32 = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const ruido = (x, y, c, s) => { const X = x / c, Y = y / c, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (h32(i, j, s) * (1 - a) + h32(i + 1, j, s) * a) * (1 - b) + (h32(i, j + 1, s) * (1 - a) + h32(i + 1, j + 1, s) * a) * b; };
  const PISO = new Uint8Array(256), PULA = new Uint8Array(256); for (const c of 'rRpcPmwXHDCEfqe') PISO[c.charCodeAt(0)] = 1; for (const c of 'aVL') PULA[c.charCodeAt(0)] = 1;
  const MUSGO = [[52, 74, 42], [68, 96, 48], [88, 120, 58]], TERRA = [[58, 46, 35], [76, 61, 45], [94, 77, 56]], MATO = [[62, 92, 44], [88, 124, 54], [122, 152, 72]], PEDRA = [[74, 72, 78], [104, 101, 106], [138, 134, 138]];
  /* D: os pontos; alto(i): parede, telhado, coisa em pé; chao(i): piso feito por gente; U: pontos por quadrado */
  function gasta(D, W, H, U, v, alto, chao, pula, teto) {
    const n = v.n, e = v.e, s = v.s + 7, put = (x, y, c, k) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; if (pula(i) || !D[i * 4 + 3]) return; const p = i * 4; if (k == null) { D[p] = c[0]; D[p + 1] = c[1]; D[p + 2] = c[2]; } else { D[p] += (c[0] - D[p]) * k; D[p + 1] += (c[1] - D[p + 1]) * k; D[p + 2] += (c[2] - D[p + 2]) * k; } };
    const A = (x, y) => x >= 0 && y >= 0 && x < W && y < H && alto(y * W + x), lim = n === 3 ? 0.56 : 0.66, m2 = Math.max(2, U >> 1);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (!D[i * 4 + 3] || pula(i)) continue; const a = alto(i), c = chao(i); if (!a && !c && e !== 'incendio' && e !== 'inundacao') continue; const g = ruido(x, y, U * 2.7, s), f = ruido(x, y, U * 0.7, s + 1), xadrez = (x + y) & 1;
      if (n && (c || a)) {      // a poeira e as manchas: um tom mais escuro e mais cinza, em manchas
        const p = g * 0.7 + f * 0.3; if (p > 0.6 - n * 0.06 || (p > 0.55 - n * 0.06 && xadrez)) { const q = i * 4, m = (D[q] + D[q + 1] + D[q + 2]) / 3, k = 0.1 + n * 0.07; D[q] = (D[q] * (1 - k) + m * k) * (0.96 - n * 0.045); D[q + 1] = (D[q + 1] * (1 - k) + m * k) * (0.955 - n * 0.045); D[q + 2] = (D[q + 2] * (1 - k) + m * k) * (0.93 - n * 0.05); }
      }
      if (n === 3 && c && !a) { const b = ruido(x, y, U * 1.5, s + 9) * 0.75 + f * 0.25; if (b > 0.73) { put(x, y, TERRA[Math.floor(h32(x >> 1, y >> 1, s + 4) * 3)]); continue; } if (b > 0.708) { put(x, y, [34, 27, 24], 0.75); continue; } }      // o piso que falta
      if (n >= 2 && (c || a)) {      // o musgo: nasce encostado nas paredes e se espalha
        const perto = !a && (A(x - m2, y) || A(x + m2, y) || A(x, y - m2) || A(x, y + m2)) ? 0.13 : 0, b = ruido(x, y, U * 2, s + 5) * 0.62 + f * 0.38 + perto - (teto ? 0.03 : 0); if (b > lim + 0.035 || (b > lim && xadrez)) put(x, y, MUSGO[h32(x, y, s + 6) < 0.25 ? 2 : f > 0.5 ? 1 : 0], n === 3 ? 0.9 : 0.78);
      }
      if (e === 'incendio') { const b = ruido(x, y, U * 3.4, s + 21) * 0.7 + f * 0.3; if (b > 0.5 || (b > 0.45 && xadrez)) put(x, y, f > 0.72 ? [62, 56, 54] : [22, 18, 18], b > 0.6 ? 0.82 : 0.6); }
      else if (e === 'inundacao' && !a) { const b = ruido(x, y, U * 2.6, s + 22) * 0.75 + f * 0.25; if (b > 0.63) put(x, y, b < 0.645 ? [126, 152, 158] : h32(x >> 2, y, s + 3) > 0.93 ? [132, 168, 180] : [46, 70, 84], 0.8); else if (b > 0.42 && (xadrez || b > 0.5)) put(x, y, [88, 70, 48], 0.42); }
      else if (e === 'batalha' && !a && c) { const b = ruido(x, y, U * 1.3, s + 23) * 0.7 + f * 0.3; if (b > 0.755) put(x, y, f > 0.5 ? [84, 24, 22] : [62, 16, 18], 0.86); }
    }
    const area = W * H / (U * U), muitos = (q, fn) => { const N = Math.min(6000, Math.round(area * q)); for (let k = 0; k < N; k++) fn(h32(k, s, 51) * W | 0, h32(k, s, 52) * H | 0, k); }, pisa = (x, y) => x >= 0 && y >= 0 && x < W && y < H && chao(y * W + x) && !alto(y * W + x);
    // as rachaduras
    if (n) muitos([0, 0.05, 0.11, 0.2][n], (x, y, k) => { const i = y * W + x; if (!chao(i) && !alto(i)) return; let a = h32(k, s, 53) * 6.28, X = x, Y = y; const L = U * (0.7 + h32(k, s, 54) * 2); for (let q = 0; q < L; q++) { if (q % 3 === 0) a += (h32(k, q, s + 55) - 0.5) * 1.5; X += Math.cos(a); Y += Math.sin(a); const j = (Y | 0) * W + (X | 0); if (X < 0 || Y < 0 || X >= W || Y >= H || (!chao(j) && !alto(j))) break; put(X, Y, [26, 22, 24], 0.72); put(X, Y + 1, [255, 246, 226], 0.13); } });
    if (teto) return;
    // o mato nas frestas
    if (n >= 2) muitos(n === 3 ? 0.34 : 0.13, (x, y, k) => { if (!pisa(x, y)) return; const N = 3 + Math.floor(h32(k, s, 61) * 4); put(x - 1, y + 1, [28, 34, 24], 0.5); put(x + 1, y + 1, [28, 34, 24], 0.5); put(x, y + 1, [28, 34, 24], 0.5); for (let b = 0; b < N; b++) { const L = Math.max(2, Math.round(U * (0.16 + h32(k, b, s + 62) * 0.28))), d = (b - (N - 1) / 2) * 0.5; for (let q = 0; q < L; q++) put(x + (b - (N >> 1)) + d * q * 0.35, y - q, MATO[q > L * 0.6 ? 2 : q > L * 0.25 ? 1 : 0]); } if (h32(k, s, 63) > 0.9) put(x, y - (U * 0.4 | 0), [226, 206, 118]); });
    // o entulho, junto das paredes
    if (n === 3) muitos(0.5, (x, y, k) => { if (!pisa(x, y)) return; const r = U | 0; if (!(A(x - r, y) || A(x + r, y) || A(x, y - r) || A(x, y + r)) && h32(k, s, 71) > 0.25) return; const a = Math.max(2, Math.round(U * (0.1 + h32(k, s, 72) * 0.2))), b = Math.max(1, Math.round(a * 0.75)); for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) put(x + i, y + j, PEDRA[j === 0 ? 2 : j === b - 1 && b > 2 ? 0 : 1]); for (let i = 0; i < a; i++) put(x + i, y + b, [18, 16, 18], 0.5); });
    // as teias, nos cantos de parede
    if (n >= 2) { const R = Math.round(U * 0.75); for (let y = U; y < H - U; y += U) for (let x = U; x < W - U; x += U) for (const [a, b] of [[1, 1], [-1, 1]]) { const X = a > 0 ? x + 1 : x + U - 2, Y = y + 1; if (h32(x + a, y, s + 81) > 0.5 || !pisa(X + a * 2, Y + 2) || !A(X - a * 3, Y + R) || !A(X + a * R, Y - 3)) continue; for (let q = 0; q < R; q++) { put(X + a * q, Y + b * (R - q), [214, 216, 226], 0.5); if (q < R * 0.55) { put(X + a * q, Y + b * (R * 0.55 - q), [214, 216, 226], 0.45); put(X + a * q, Y + b * q, [214, 216, 226], 0.5); } } } }
  }
  const feitos = new Map();
  function aplica(base, sc, px) {
    const v = limpa(sc && sc.px && sc.px.vel); if (!v || !base || !base._fx || px.W * px.H > 60000) return base; const sig = v.n + v.e + v.s, a = feitos.get(sc.id); if (a && a.base === base && a.sig === sig) return a.cv; let cv = base;
    try {
      const W = base.width, H = base.height, U = W / px.W, fx = base._fx, lab = fx.lab, al = fx.alto; cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(base, 0, 0); const im = g.getImageData(0, 0, W, H);
      const nat = i => !PISO[lab[i]] && !PULA[lab[i]]; gasta(im.data, W, H, U, v, i => !!(al && al[i]), i => !!PISO[lab[i]], i => !!PULA[lab[i]] && !(al && al[i])); void nat; g.putImageData(im, 0, 0);
      cv._fx = v.n >= 2 ? Object.assign({}, fx, { luzes: [], fumaca: [], janelas: Array.isArray(fx.janelas) ? [] : fx.janelas }) : fx;
      cv._tetos = (base._tetos || []).length > 400 ? base._tetos : (base._tetos || []).map(t => { const c = document.createElement('canvas'); c.width = t.cv.width; c.height = t.cv.height; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(t.cv, 0, 0); if (!c.width || !c.height) return t; const d = q.getImageData(0, 0, c.width, c.height); gasta(d.data, c.width, c.height, U, Object.assign({}, v, { s: v.s + (t.ax | 0) * 7 + (t.ay | 0) }), () => true, () => false, () => false, true); q.putImageData(d, 0, 0); return Object.assign({}, t, { cv: c, neve: null }); });
    } catch (e) { console.error(e); cv = base; }
    feitos.set(sc.id, { base, sig, cv }); if (feitos.size > 3) feitos.delete(feitos.keys().next().value); return cv;
  }
  return { limpa, aplica, EV, _gasta: gasta };
})();
