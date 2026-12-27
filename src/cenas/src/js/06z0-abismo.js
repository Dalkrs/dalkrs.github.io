/* (lote 512) O PRECIPÍCIO DE VERDADE. Onde o chão falta, a parede de rocha desce em patamares, com camadas, blocos e
   rachaduras, até a névoa e os picos lá embaixo. A beira é quebrada, com lascas de pedra e fendas que entram no chão.
   A câmera olha do sul: a parede do norte aparece inteira, as dos lados aparecem estreitas e a do sul quase some.
   A luz vem do noroeste: a parede do leste (virada para o oeste) é a clara, e a do oeste é a escura.
   Serve ao vão do mapa em pixel ('V'), ao fosso pintado pelo mestre e ao "Chão que despenca" do chefe. */
const Abismo = (() => {
  const h32 = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y, c, s) => { const u = x / c, v = y / c, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), p = h32(i, j, s), q = h32(i + 1, j, s), r = h32(i, j + 1, s), t = h32(i + 1, j + 1, s); return (p + (q - p) * a) * (1 - b) + (r + (t - r) * a) * b; };
  const hx = l => l.split(' ').map(q => [parseInt(q.slice(0, 2), 16), parseInt(q.slice(2, 4), 16), parseInt(q.slice(4, 6), 16)]);
  const ROCHA = {
    pedra: hx('0b0a12 191721 2a2631 3e3842 564e55 716769 908581 b3a89c'), terra: hx('0d0a10 1e151a 332324 4b342e 674a3a 85634a a78261 cba883'),
    neve: hx('0a0d18 172033 26344c 3a4c68 546a86 7690a8 a3bccc dcebf2'), areia: hx('120c10 2a1a1a 472e24 694632 8e6444 b0855a cda878 e8cd9c'),
  };
  const FUNDO = hx('07070f 0b0c18 121526 1c2236 2a334b 3d4963 56637e');
  // m: 1 onde é vazio. põe(i, cor) pinta. S: pontos por quadrado
  function pintar(m, PW, PH, S, poe, o) {
    o = o || {}; const N = PW * PH, R = ROCHA[o.rocha] || ROCHA.pedra, INF = 32000, dx = new Int16Array(N).fill(INF), dy = new Int16Array(N).fill(INF), sd = o.sd || 0;
    const ZN = S * 3.4, ZL = S * 1.15, ZS = S * 0.42, cu = (a, b) => (a === INF ? 1e9 : Math.sqrt((a / ZL) ** 2 + (b > 0 ? b / ZN : b / ZS) ** 2));
    let tem = 0; for (let i = 0; i < N; i++) { if (m[i]) tem++; else { dx[i] = 0; dy[i] = 0; } } if (!tem) return 0;
    const ve = (i, j, a, b) => { if (dx[j] === INF) return; const X = dx[j] + a, Y = dy[j] + b; if (cu(X, Y) < cu(dx[i], dy[i])) { dx[i] = X; dy[i] = Y; } };
    for (let v = 0; v < 2; v++) {
      for (let y = 0; y < PH; y++) { for (let x = 0; x < PW; x++) { const i = y * PW + x; if (!m[i]) continue; if (x) ve(i, i - 1, 1, 0); if (y) { ve(i, i - PW, 0, 1); if (x) ve(i, i - PW - 1, 1, 1); if (x < PW - 1) ve(i, i - PW + 1, -1, 1); } } for (let x = PW - 2; x >= 0; x--) { const i = y * PW + x; if (m[i]) ve(i, i + 1, -1, 0); } }
      for (let y = PH - 1; y >= 0; y--) { for (let x = PW - 1; x >= 0; x--) { const i = y * PW + x; if (!m[i]) continue; if (x < PW - 1) ve(i, i + 1, -1, 0); if (y < PH - 1) { ve(i, i + PW, 0, -1); if (x) ve(i, i + PW - 1, 1, -1); if (x < PW - 1) ve(i, i + PW + 1, -1, -1); } } for (let x = 1; x < PW; x++) { const i = y * PW + x; if (m[i]) ve(i, i - 1, 1, 0); } }
    }
    // o buraco pequeno também chega ao escuro: a parede encurta
    let mx = 0; for (let i = 0; i < N; i++) if (m[i]) { const c = cu(dx[i], dy[i]); if (c < 1e8 && c > mx) mx = c; } const F = mx ? Math.min(3.2, Math.max(1, 1.75 / mx)) : 1;
    // os picos que saem da névoa lá embaixo
    const G = Math.round(S * 4.2), pico = (x, y) => { let r = 0; for (let b = 0; b <= 1; b++) for (let a = -1; a <= 1; a++) { const A = Math.floor(x / G) + a, B = Math.floor(y / G) + b; if (h32(A, B, sd + 21) > 0.6) continue; const cx = (A + 0.2 + 0.6 * h32(A, B, sd + 23)) * G, topo = (B + 0.1 + 0.5 * h32(A, B, sd + 25)) * G, al = S * (1.6 + 1.8 * h32(A, B, sd + 27)), k = (y - topo) / al; if (k < 0 || k > 1) continue; const larg = S * (0.12 + 0.75 * k) + (vn(x, y, 4, 29) - 0.5) * S * 0.35, d = (x - cx) / larg; if (Math.abs(d) < 1) { const v = (1 - k) * (d < 0 ? 1 : 0.55); if (v > r) r = v; } } return r; };
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const i = y * PW + x; if (!m[i]) continue; const a = dx[i], b = dy[i], c0 = cu(a, b); let t = c0 > 1e8 ? 9 : c0 * F;
      const L = Math.hypot(a, b) || 1, nx = a / L, ny = b / L, u = Math.abs(nx) > Math.abs(ny) ? y - b : x - a;      // u: a posição ao longo da beira
      const t2 = t + (vn(x, y, S * 0.9, sd + 3) - 0.5) * 0.3 * Math.min(1, t * 3) + (vn(u, 5, S * 0.55, sd + 5) - 0.5) * 0.16;
      if (t2 < 1.12) {
        const q = Math.max(0, t2) * 5.2, n = Math.floor(q), f = q - n, bl = Math.floor(u / (S * 0.42) + h32(n, 1, sd + 7) * 9), fr = u / (S * 0.42) + h32(n, 1, sd + 7) * 9 - bl;
        let v = 6.3 - t2 * 5.6 + nx * -1.15 - (ny < -0.4 ? 1.6 : 0) + (h32(bl, n, sd + 9) - 0.5) * 1.5 + (vn(x, y, 3, sd + 11) - 0.5) * 1.1;
        if (f < 0.17) v += 1.25; else if (f > 0.84) v -= 1.5; if (fr < 0.13) v -= 1.2; if (t * F < 0.06 || L < 1.6) v = ny < -0.4 ? 2 : 7;
        v += (((x + y) & 1) - 0.5) * 0.35; const k = Math.max(0, Math.min(7, Math.round(v))); if (!(k === 0 && t2 > 0.8)) { const z = Math.max(0, t2 - 0.55) * 0.75, c = R[k], w = FUNDO[3]; poe(i, [c[0] + (w[0] - c[0]) * z, c[1] + (w[1] - c[1]) * z, c[2] + (w[2] - c[2]) * z]); continue; }
      }
      // lá embaixo: a névoa em bancos, em poucas cores, e os picos
      const nv = vn(x, y * 2.1, S * 3.2, sd + 13) * 0.62 + vn(x + 9, y * 2.4, S * 1.1, sd + 15) * 0.38, p = t2 > 1.3 ? pico(x, y) : 0; let v = (nv - 0.41) * 8.5 + (((x + y) & 1) - 0.5) * 0.5; if (p > 0.12) v = Math.max(v * 0.6, 1 + p * 4.2); v *= Math.min(1, 0.35 + (t2 - 1) * 1.3);
      poe(i, FUNDO[Math.max(0, Math.min(6, Math.round(v)))]);
    }
    // a beira: a quina clara, as lascas soltas e as fendas que entram no chão
    const livre = o.beira || (() => true), poeB = (x, y, c) => { if (x < 0 || y < 0 || x >= PW || y >= PH) return; const i = y * PW + x; if (!m[i] && livre(i)) poe(i, c); };
    for (let y = 1; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) {
      const i = y * PW + x; if (m[i]) continue; const S1 = m[i + PW], N1 = m[i - PW], E1 = m[i + 1], O1 = m[i - 1]; if (!(S1 || N1 || E1 || O1)) continue; if (!livre(i)) continue;
      poe(i, R[S1 ? 7 : O1 ? 6 : E1 ? 5 : 4]); const g = vn(x, y, S * 0.7, sd + 17), ux = E1 ? -1 : O1 ? 1 : 0, uy = S1 ? -1 : N1 ? 1 : 0, gr = Math.round(g * S * 0.34); for (let k = 1; k <= gr; k++) poeB(x + ux * k, y + uy * k, R[k === gr ? 3 : h32(x, y + k, sd + 19) < 0.5 ? 5 : 6]);
      if (h32(x, y, sd + 31) < 0.6 / S) { let X = x, Y = y; const n = S * (0.6 + h32(x, y, sd + 33) * 1.3); for (let k = 0; k < n; k++) { poeB(Math.round(X), Math.round(Y), k < n * 0.45 ? R[0] : R[2]); if (k < n * 0.35) poeB(Math.round(X) + (ux ? 0 : 1), Math.round(Y) + (ux ? 1 : 0), R[1]); const d = (h32(x + k, y, sd + 35) - 0.5) * 1.9; X += ux ? ux : d; Y += ux ? d : uy; } }
      else if (h32(x, y, sd + 37) < 0.9 / S) { const k = Math.round(S * (0.35 + 0.5 * h32(x, y, sd + 39))), X = x + ux * k, Y = y + uy * k; poeB(X, Y, R[7]); poeB(X + 1, Y, R[5]); poeB(X, Y + 1, R[3]); poeB(X + 1, Y + 1, R[2]); }
    }
    return tem;
  }
  /* ---- a área pintada à mão (o fosso) e o buraco do chefe ---- */
  const guarda = new Map(), D8 = 16;
  function folha(s, cel, caminho, larg) {
    const p = s.pts || [s.x, s.y, s.x + s.w, s.y + s.h]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i + 1 < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); }
    const k = [s.id, s.k, cel, larg, p.length, p.map(v => Math.round(v)).join(',')].join('|'); let a = guarda.get(k); if (a) return a;
    const S = (x1 - x0) * (y1 - y0) > (20 * cel) ** 2 ? 8 : D8, e = S / cel, mg = (larg || 0) / 2 + cel * 1.5; x0 = Math.floor((x0 - mg) / cel) * cel; y0 = Math.floor((y0 - mg) / cel) * cel; x1 += mg; y1 += mg; const W = Math.min(2400, Math.ceil((x1 - x0) * e)), H = Math.min(2400, Math.ceil((y1 - y0) * e)); if (W < 2 || H < 2) return null;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true }); g.setTransform(e, 0, 0, e, -x0 * e, -y0 * e); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; caminho(g, s); if (larg) { g.lineWidth = larg; g.stroke(); } else g.fill();
    // a beira quebrada: cada ponto olha um vizinho deslocado por um ruído de três tamanhos; os cantos retos somem
    const A = g.getImageData(0, 0, W, H).data, m = new Uint8Array(W * H), X0 = Math.round(x0 * e), Y0 = Math.round(y0 * e), am = Math.min(S * 0.95, Math.min(x1 - x0 - mg, y1 - y0 - mg) * e * 0.16 + 2), reto = s.k === 'rect', cx = s.x != null ? (s.x + s.w / 2 - x0) * e : 0, cy = s.y != null ? (s.y + s.h / 2 - y0) * e : 0, rx = Math.abs(s.w || 0) * e / 2, ry = Math.abs(s.h || 0) * e / 2;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const X = x + X0, Y = y + Y0, a2 = (vn(X, Y, S * 1.5, 41) - 0.5) * 2 + (vn(X, Y, S * 0.5, 43) - 0.5) + (vn(X, Y, S * 0.2, 45) - 0.5) * 0.35, b2 = (vn(X, Y, S * 1.5, 47) - 0.5) * 2 + (vn(X, Y, S * 0.5, 49) - 0.5) + (vn(X, Y, S * 0.2, 51) - 0.5) * 0.35, xx = Math.round(x + a2 * am), yy = Math.round(y + b2 * am); if (xx < 0 || yy < 0 || xx >= W || yy >= H || A[(yy * W + xx) * 4 + 3] < 128) continue;
      if (reto && rx > 2 && ry > 2) { const dx2 = Math.abs(xx - cx) / rx, dy2 = Math.abs(yy - cy) / ry; if (dx2 ** 5 + dy2 ** 5 > 1) continue; } m[y * W + x] = 1;
    }
    const im = g.createImageData(W, H), D = im.data; pintar(m, W, H, S, (i, c) => { i *= 4; D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = 255; }, { sd: 0 }); g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(im, 0, 0);
    a = { cv, x: x0, y: y0, w: W / e, h: H / e, dentro: (x, y) => !!m[(y | 0) * W + (x | 0)] }; guarda.set(k, a); if (guarda.size > 24) guarda.delete(guarda.keys().next().value); return a;
  }
  /* o buraco novo não aparece pronto: o chão cai em blocos, do meio para a beira (cada aparelho vê sozinho; o que já estava na cena ao abrir não anima) */
  let cenaV = null; const visto = new Map(), DUR = 1500;
  const nasce = (sid, l) => { const novo = cenaV !== sid; if (novo) { cenaV = sid; visto.clear(); } for (const s of l) if (!visto.has(s.id)) visto.set(s.id, novo ? 0 : performance.now()); };
  const vivo = () => { const n = performance.now(); for (const v of visto.values()) if (v && n - v < DUR + 100) return true; return false; };
  function desenhar(c, s, cel, caminho, larg, anima) {
    const f = folha(s, cel, caminho, larg); if (!f) return; const a = c.imageSmoothingEnabled, t = performance.now() - (visto.get(s.id) || 0); c.imageSmoothingEnabled = false;
    if (!anima || !visto.get(s.id) || t > DUR) { c.drawImage(f.cv, f.x, f.y, f.w, f.h); c.imageSmoothingEnabled = a; return; }
    const e = f.cv.width / f.w, L = Math.max(4, Math.round(cel * 0.5 * e)), mx = f.cv.width / 2, my = f.cv.height / 2, R = Math.hypot(mx, my), cai = [];
    for (let y = 0; y < f.cv.height; y += L) for (let x = 0; x < f.cv.width; x += L) {
      const d = Math.hypot(x + L / 2 - mx, y + L / 2 - my) / R, u = (t - d * 850 - h32(x, y, 61) * 160) / 420; if (u < 0) continue; const w = Math.min(L, f.cv.width - x), h = Math.min(L, f.cv.height - y); c.drawImage(f.cv, x, y, w, h, f.x + x / e, f.y + y / e, w / e, h / e); if (u < 1 && f.dentro(x + L / 2, y + L / 2)) cai.push([x + L / 2, y + L / 2, u]);
    }
    for (const [x, y, u] of cai) { const l = L * (1.05 - u * 0.75) / e, X = f.x + x / e, Y = f.y + y / e + u * u * cel * 0.5, z = Math.max(0, 5 - Math.floor(u * 5)), q = ROCHA.pedra; c.fillStyle = `rgb(${q[Math.max(0, z - 2)]})`; c.fillRect(X - l / 2, Y - l / 2, l, l * 1.25); c.fillStyle = `rgb(${q[z]})`; c.fillRect(X - l / 2, Y - l / 2, l, l * 0.8); }
    c.imageSmoothingEnabled = a;
  }
  // a rocha combina com o chão que mais aparece em volta do vão
  function rochaDe(lab, PW) { const n = {}; for (let i = PW; i < lab.length - PW; i++) if (lab[i] === 86) for (const k of [i - 1, i + 1, i - PW, i + PW]) if (lab[k] !== 86) n[lab[k]] = (n[lab[k]] || 0) + 1; const s = q => q.split('').reduce((a, c) => a + (n[c.charCodeAt(0)] || 0), 0), l = [['neve', s('nI')], ['areia', s('AF')], ['terra', s('g.jtlSz')], ['pedra', s('GkKPcmrRwu')]].sort((a, b) => b[1] - a[1]); return l[0][1] ? l[0][0] : 'pedra'; }
  // as árvores do mapa em pixel que ficam no buraco pintado, ou penduradas na beira dele, saem do desenho (sem mexer no que está salvo)
  let arvC = { k: '', v: [] };
  function arvores(sc, px) {
    const l = (sc.shapes || []).filter(s => s.ter && s.ter.t === 'fosso' && !s.gera); if (!l.length || !px || !Array.isArray(px.o)) return [];
    const k = sc.id + l.map(s => [s.id, s.x, s.y, s.w, s.h, s.sw, s.pts ? s.pts.length + ':' + s.pts.reduce((a, b) => a + b, 0) : ''].join(',')).join('|') + px.o.length; if (arvC.k === k) return arvC.v;
    const c = sc.cell, perto = (s, x, y) => {
      if (s.k === 'rect') return Math.hypot(Math.max(s.x - x, 0, x - s.x - s.w), Math.max(s.y - y, 0, y - s.y - s.h));
      if (s.k === 'ell') { const rx = Math.abs(s.w / 2) || 1, ry = Math.abs(s.h / 2) || 1, d = Math.hypot((x - s.x - s.w / 2) / rx, (y - s.y - s.h / 2) / ry); return Math.max(0, d - 1) * Math.min(rx, ry); }
      const p = s.pts || [], n = p.length; let d = 1e9, dn = false; for (let i = 0, j = s.k === 'free' ? 0 : n - 2; i < n; j = i, i += 2) { const ax = p[j], ay = p[j + 1], bx = p[i], by = p[i + 1], L = (bx - ax) ** 2 + (by - ay) ** 2 || 1, u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L)); d = Math.min(d, Math.hypot(x - ax - u * (bx - ax), y - ay - u * (by - ay))); if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) dn = !dn; }
      return s.k === 'free' ? Math.max(0, d - (s.sw || 0) / 2) : dn ? 0 : d;
    };
    const v = []; for (const o of px.o) if (Array.isArray(o) && o[0] === 'T' && v.length < 60 && l.some(s => perto(s, o[1] * c, o[2] * c) < (o[3] || 0.7) * c * 0.75)) v.push(['T', o[1], o[2], o[3] || 0.7]);
    arvC = { k, v }; return v;
  }
  return { pintar, arvores, desenhar, rochaDe, nasce, vivo };
})();
