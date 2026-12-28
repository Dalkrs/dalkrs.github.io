/* ---------------------------------------------------------------
   6f. OS GOLPES DO LOTE 426
   As animações novas de uma habilidade (a lista é a do editor: TC.habilidades.ANIMS). Cada uma sai na cor da habilidade,
   com um tom claro e um escuro tirados dela. Quem chama é o drawHabFx (08-render), que passa o relógio (idade, 0 a 1), o
   lugar de quem usa (x0, y0) e o do alvo (tx, ty), e desenha tudo no quadro de pixel.
   --------------------------------------------------------------- */
const Golpes = (() => {
  const T2 = Math.PI * 2, rnd = (i, s) => { const v = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); };
  const mix = (a, b, k) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const pol = (c, pts, cor, a) => { c.globalAlpha = Math.max(0, Math.min(1, a)); c.fillStyle = cor; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
  const lin = (c, pts, cor, w, a) => { c.globalAlpha = Math.max(0, Math.min(1, a)); c.strokeStyle = cor; c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
  const giro = (c, x, y, a, fn) => { c.save(); c.translate(x, y); c.rotate(a); fn(); c.restore(); };
  // quanto dura, e a fração do tempo em que o que voa ainda está no ar
  const DUR = { erguer: 1300, queda: 1700, lanca: 1100, corrente: 1500, caveira: 1300, feixe: 1200, agulhas: 1100, garrasom: 1100, mordida: 1000, cortex: 900, milcortes: 1300, punho: 1100, espadas: 1600, pilar: 1500, brotar: 1400, tornado: 1700, implosao: 1300, florada: 1500, selo: 1700, asas: 1500, nota: 1300, musica: 4800, ondas: 1900 };
  const VOO = { lanca: 0.36, corrente: 0.3, caveira: 0.45, agulhas: 0.4, feixe: 0.12, ondas: 0.42 };
  const estouro = (K, n, r) => { for (let i = 0; i < n; i++) { const a = i / n * T2 + K.seed, d = r * (0.4 + 0.6 * rnd(i, K.seed)) * K.b; K.sq(K.tx + Math.cos(a) * d, K.ty + Math.sin(a) * d, K.q * 0.9, i % 2 ? K.clara : K.cor, 1 - K.b); } };
  /* (lote 518) A MÚSICA DO BARDO: as ondas sonoras. Cada nota tem a onda do estilo dela: a branca (calma) é lisa, a amarela (alegre)
     pula, a azul (ópera) treme como a voz, a verde (reggae) sai cortada no contratempo, a vermelha (rock) é dente de serra, a roxa (punk)
     é espinho torto que muda o tempo todo, a cinza (melancólica) é fina e escorre para baixo. */
  const CNOTA = { b: ['#e9e4d6', '#ffffff'], z: ['#4a8fe0', '#a9d0ff'], a: ['#e8b830', '#fff0a0'], v: ['#d6463f', '#ffa89c'], r: ['#9a5ad8', '#dcb8ff'], g: ['#4fae5a', '#b4f0b0'], c: ['#8a919e', '#d3d8e0'], x: ['#3fd0c8', '#ffffff'], d: ['#f5b21a', '#fff7c8'] };
  const ONDA = { b: [0.075, () => 0], a: [0.085, (u, s) => 0.09 * Math.abs(Math.sin(u * 5)) + 0.05 * Math.sin(s * 22)], z: [0.08, (u, s) => 0.075 * Math.sin(u * 12 + s * 16)], g: [0.13, u => 0.03 * Math.sin(u * 6)], v: [0.13, u => 0.13 * (Math.abs(((u / T2 * 14) % 1 + 1) % 1 - 0.5) * 4 - 1)], r: [0.11, (u, s, i) => 0.32 * (rnd(i, Math.floor(s * 14)) - 0.4)], c: [0.05, () => 0], x: [0.08, (u, s) => 0.05 * Math.sin(u * 8 - s * 10)], d: [0.12, (u, s) => 0.07 * Math.abs(Math.sin(u * 6 + s * 1.5))] };
  // (lote 522) a nota dourada: raios de luz que giram, uma auréola e o pó de ouro que sobe
  function gloria(c, K, x, y, u) {
    if (u <= 0 || u >= 1) return; const C = K.C, al = Math.sin(u * Math.PI), s = K.now / 1000; for (let i = 0; i < 14; i++) { const a = i / 14 * T2 + s * 0.35, L = C * (2.1 + (i % 2) * 1) * (0.5 + al * 0.5), w = 0.1; pol(c, [[x, y], [x + Math.cos(a - w) * L, y + Math.sin(a - w) * L], [x + Math.cos(a + w) * L, y + Math.sin(a + w) * L]], i % 2 ? '#f5b21a' : '#fff7c8', al * (i % 2 ? 0.62 : 0.8)); }
    c.save(); for (const [w, q] of [[0.2, '#7a4a08'], [0.12, '#f5b21a'], [0.05, '#fff7c8']]) { c.globalAlpha = al; c.strokeStyle = q; c.lineWidth = C * w; c.beginPath(); c.ellipse(x, y - C * 0.85, C * 0.6, C * 0.2, 0, 0, T2); c.stroke(); } c.restore();
    for (let i = 0; i < 18; i++) { const z = (u * 1.4 + rnd(i, 3)) % 1; K.sq(x + (rnd(i, 5) - 0.5) * C * 2.6, y + C * 0.7 - z * C * 2.6, K.q * 0.8, i % 3 ? '#f5b21a' : '#ffffff', al * (1 - z)); }
  }
  // um arco da onda da nota k, de a0 a a1; esc: o tamanho da ondulação
  function onda(c, K, k, x, y, R, al, a0, a1, esc) {
    if (R <= 0 || al <= 0) return; const [w, f] = ONDA[k] || ONDA.b, [cor, clara] = K.nt ? CNOTA[k] : [K.cor, K.clara], cheia = a1 - a0 >= T2 - 0.01, n = k === 'v' ? Math.max(8, Math.round(56 * (a1 - a0) / T2)) : Math.max(8, Math.round(40 * (a1 - a0) / T2)), s = K.now / 1000, pts = [], C = K.C;
    for (let i = 0; i <= n; i++) { const u = a0 + (a1 - a0) * i / n, r = R + f(u, s, cheia ? i % n : i) * (esc || Math.min(R, C * 2)); pts.push([x + Math.cos(u) * r, y + Math.sin(u) * r * (k === 'c' && cheia ? 0.8 : 1)]); }
    c.save(); if (k === 'g') c.setLineDash([C * 0.42, C * 0.24]); lin(c, pts, '#0e1016', C * (w + 0.07), al * 0.55); lin(c, pts, cor, C * w, al); lin(c, pts, clara, C * w * 0.4, al); c.restore();
  }
  // a notinha em pixel, a mesma da partitura
  function notinha(c, k, x, y, lado, al) {
    const M = window.TC && window.TC.musica, F = M && M.FORMAS[k]; if (!F || al <= 0) return; const p = lado / 10, q = { k: '#14171f', w: CNOTA[k][1], a: CNOTA[k][0] }; c.globalAlpha = Math.min(1, al);
    F.forEach((l, j) => { for (let i = 0; i < 10; i++) if (q[l[i]]) { c.fillStyle = q[l[i]]; c.fillRect(x - lado / 2 + i * p, y - lado / 2 + j * p, p * 1.06, p * 1.06); } });
  }
  const D = {
    nota(c, K) {      // uma nota tocada: três ondas saem do bardo e a nota sobe
      const C = K.C, k = (K.nt || 'b')[0]; if (k === 'd') gloria(c, K, K.tx, K.ty, K.age); for (const d of [0, 0.17, 0.34]) { const u = (K.age - d) / 0.66; if (u > 0 && u < 1) onda(c, K, k, K.tx, K.ty + (k === 'c' ? u * C * 0.4 : 0), C * (0.5 + u * 1.5), 1 - u * u, 0, T2); }
      notinha(c, k, K.tx + Math.sin(K.age * 7) * C * 0.22, K.ty - C * (0.85 + K.age * 1.1), C, (1 - K.age) * 2);
    },
    musica(c, K) {      // a música lançada: cada nota, na hora em que toca, abre a onda dela; as notas giram para fora
      const C = K.C, M = window.TC && window.TC.musica, P = ((M && M.PASSO) || 0.55) * 1000, ms = K.age * DUR.musica, l = [...(K.nt || 'b')];
      l.forEach((k, i) => { if (k === 'd') gloria(c, K, K.tx, K.ty, (ms - i * P) / 1700); for (const d of [0, 190, 380]) { const u = (ms - i * P - d) / 1150; if (u > 0 && u < 1) onda(c, K, k, K.tx, K.ty + (k === 'c' ? u * C * 0.5 : 0), C * (0.5 + u * 3), (1 - u) * 1.3, 0, T2); } });
      l.forEach((k, i) => { const u = (ms - i * P) / 1500; if (u <= 0 || u >= 1) return; for (let j = 0; j < 3; j++) { const a = -1.57 + i * 1.1 + j * T2 / 3 + u * 1.5, r = C * (0.7 + u * 2.4); notinha(c, k, K.tx + Math.cos(a) * r, K.ty + Math.sin(a) * r - Math.sin(u * 9) * C * 0.12, C * 0.95, (1 - u) * 2); } });
    },
    ondas(c, K) {      // as ondas vão de quem toca até o alvo, uma de cada nota, e se abrem nele
      const C = K.C, l = [...(K.nt || 'bbb')], n = l.length;
      if (K.voa) { const ang = Math.atan2(K.ty - K.y0, K.tx - K.x0), L = Math.hypot(K.tx - K.x0, K.ty - K.y0); l.forEach((k, i) => { const u = K.k * (1 + (n - 1) * 0.13) - i * 0.13; if (u <= 0.03 || u > 1) return; const R = L * u, m = Math.min(0.75, C * (0.55 + u * 0.55) / Math.max(1, R)); onda(c, K, k, K.x0, K.y0, R, 1, ang - m, ang + m, C * 1.1); if (K.nt) notinha(c, k, K.x0 + Math.cos(ang) * R, K.y0 + Math.sin(ang) * R - C * 0.35 - Math.abs(Math.sin(u * 9)) * C * 0.25, C * 0.85, 1); }); return; }
      if (K.nt && K.nt.includes('d')) gloria(c, K, K.tx, K.ty, K.b); l.forEach((k, i) => { const u = (K.b - i * 0.09) / 0.5; if (u > 0 && u < 1) onda(c, K, k, K.tx, K.ty, Math.max(C * 1.2, K.R0) * (0.25 + u * 0.85), (1 - u) * 1.4, 0, T2); if (K.nt && K.b < 0.9) { const a = i / n * T2 + K.seed + K.b * 2, r = C * (0.3 + K.b * 1.3); notinha(c, k, K.tx + Math.cos(a) * r, K.ty + Math.sin(a) * r - K.b * C * 0.4, C * 0.85, (1 - K.b) * 1.6); } });
    },
    lanca(c, K) {
      const { C, q, cor, clara, escura } = K, ang = Math.atan2(K.ty - K.y0, K.tx - K.x0);
      const ponta = (x, y, a, k) => giro(c, x, y, ang, () => { pol(c, [[C * 0.55 * k, 0], [C * 0.1, -C * 0.17], [-C * 1.5 * k, -C * 0.05], [-C * 1.5 * k, C * 0.05], [C * 0.1, C * 0.17]], cor, a); pol(c, [[C * 0.45 * k, 0], [0, -C * 0.07], [-C * 1.3 * k, 0], [0, C * 0.07]], '#ffffff', a); pol(c, [[-C * 0.05, -C * 0.28], [C * 0.08, 0], [-C * 0.05, C * 0.28], [-C * 0.2, 0]], escura, a); });
      if (K.voa) { const x = K.x0 + (K.tx - K.x0) * K.k, y = K.y0 + (K.ty - K.y0) * K.k; for (let i = 1; i < 8; i++) K.sq(x - Math.cos(ang) * C * (0.6 + i * 0.25), y - Math.sin(ang) * C * (0.6 + i * 0.25) + (rnd(i, K.seed) - 0.5) * C * 0.3, q * 0.8, i % 2 ? clara : cor, 1 - i / 8); ponta(x, y, 1, 1); return; }
      ponta(K.tx - Math.cos(ang) * C * 0.2, K.ty - Math.sin(ang) * C * 0.2, 1 - K.b, 1); for (let i = 0; i < 8; i++) { const a = i / 8 * T2, r = C * (0.3 + K.b * 1.1); pol(c, [[K.tx + Math.cos(a) * r * 1.4, K.ty + Math.sin(a) * r * 1.4], [K.tx + Math.cos(a - 0.12) * r * 0.5, K.ty + Math.sin(a - 0.12) * r * 0.5], [K.tx + Math.cos(a + 0.12) * r * 0.5, K.ty + Math.sin(a + 0.12) * r * 0.5]], i % 2 ? '#ffffff' : cor, 1 - K.b); }
    },
    corrente(c, K) {
      const { C, cor, clara, escura } = K, dx = K.tx - K.x0, dy = K.ty - K.y0, L = Math.hypot(dx, dy) || 1, ang = Math.atan2(dy, dx), a = K.voa ? 1 : 1 - Math.max(0, K.b - 0.6) / 0.4;
      const elo = (x, y, an, i) => giro(c, x, y, an, () => { c.globalAlpha = a; c.lineWidth = C * 0.1; c.strokeStyle = escura; c.strokeRect(-C * 0.13, i % 2 ? -C * 0.03 : -C * 0.08, C * 0.26, i % 2 ? C * 0.06 : C * 0.16); c.lineWidth = C * 0.045; c.strokeStyle = i % 2 ? clara : cor; c.strokeRect(-C * 0.13, i % 2 ? -C * 0.03 : -C * 0.08, C * 0.26, i % 2 ? C * 0.06 : C * 0.16); });
      const ate = K.voa ? K.k : 1, n = Math.max(2, Math.round(L * ate / (C * 0.27)));
      for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const u = i / n * ate, o = Math.sin(u * Math.PI) * C * 0.45 * s * (K.voa ? 1 : Math.max(0.15, 1 - K.b * 3)); elo(K.x0 + dx * u - Math.sin(ang) * o, K.y0 + dy * u + Math.cos(ang) * o, ang + Math.cos(u * Math.PI) * 0.4 * s, i); }
      if (!K.voa) { const r = C * (0.85 - Math.min(1, K.b * 4) * 0.25); for (let v = 0; v < 3; v++) for (let i = 0; i < 14; i++) { const an = i / 14 * T2 + K.b * 1.5 * (v % 2 ? 1 : -1); elo(K.tx + Math.cos(an) * r, K.ty + (v - 1) * C * 0.3 + Math.sin(an) * r * 0.35, an + 1.57, i); } }
    },
    caveira(c, K) {
      const { C, cor, clara, escura } = K;
      const cab = (x, y, s, ab, a) => { c.globalAlpha = a; c.fillStyle = escura; c.beginPath(); c.arc(x, y, s * 1.12, 0, T2); c.fill(); c.fillStyle = clara; c.beginPath(); c.arc(x, y - s * 0.1, s, 0, T2); c.fill(); c.fillRect(x - s * 0.55, y + s * 0.5, s * 1.1, s * 0.45); c.fillRect(x - s * 0.5, y + s * (1 + ab), s, s * 0.35); c.fillStyle = '#140a18'; c.fillRect(x - s * 0.62, y - s * 0.3, s * 0.45, s * 0.5); c.fillRect(x + s * 0.17, y - s * 0.3, s * 0.45, s * 0.5); c.fillRect(x - s * 0.1, y + s * 0.3, s * 0.2, s * 0.2); if (ab > 0.05) c.fillRect(x - s * 0.45, y + s * 0.95, s * 0.9, s * ab); c.fillStyle = cor; c.fillRect(x - s * 0.48, y - s * 0.14, s * 0.2, s * 0.22); c.fillRect(x + s * 0.3, y - s * 0.14, s * 0.2, s * 0.22); };
      if (K.voa) { for (let i = 6; i > 0; i--) { const kk = Math.max(0, K.k - i * 0.05); c.globalAlpha = 0.5 - i * 0.07; c.fillStyle = i % 2 ? cor : escura; c.beginPath(); c.arc(K.x0 + (K.tx - K.x0) * kk, K.y0 + (K.ty - K.y0) * kk + Math.sin(kk * 14) * C * 0.25, C * (0.42 - i * 0.04), 0, T2); c.fill(); } cab(K.x0 + (K.tx - K.x0) * K.k, K.y0 + (K.ty - K.y0) * K.k + Math.sin(K.k * 14) * C * 0.25, C * 0.36, 0.25 + 0.25 * Math.sin(K.now / 50), 1); return; }
      cab(K.tx, K.ty, C * (0.4 + K.b * 0.9), 0.5 * (1 - K.b), (1 - K.b) * 0.85); estouro(K, 14, C * 1.4);
    },
    feixe(c, K) {
      const { C, q, cor, clara } = K, a = K.age < 0.75 ? 1 : (1 - K.age) / 0.25, w = C * 0.34 * Math.min(1, K.age * 9) * (0.85 + 0.15 * Math.sin(K.now / 22)) * a, ang = Math.atan2(K.ty - K.y0, K.tx - K.x0), L = Math.hypot(K.tx - K.x0, K.ty - K.y0) * Math.min(1, K.age * 9);
      giro(c, K.x0, K.y0, ang, () => { c.globalAlpha = 0.4 * a; c.fillStyle = cor; c.fillRect(0, -w * 1.1, L, w * 2.2); c.globalAlpha = 0.9 * a; c.fillRect(0, -w * 0.65, L, w * 1.3); c.fillStyle = clara; c.fillRect(0, -w * 0.38, L, w * 0.76); c.fillStyle = '#ffffff'; c.fillRect(0, -w * 0.18, L, w * 0.36); for (let i = 0; i < 9; i++) { const u = (K.now / 260 + i / 9) % 1; c.fillStyle = clara; c.fillRect(u * L, (rnd(i, 3) - 0.5) * w * 3.2, C * 0.2, q * 0.5); } });
      for (const [x, y, r] of [[K.x0, K.y0, 0.32], [K.tx, K.ty, 0.5 + 0.12 * Math.sin(K.now / 30)]]) { c.globalAlpha = 0.8 * a; c.fillStyle = cor; c.beginPath(); c.arc(x, y, C * r, 0, T2); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, C * r * 0.55, 0, T2); c.fill(); }
      for (let i = 0; i < 10; i++) { const p = (K.now / 380 + rnd(i, 5)) % 1, an = ang + Math.PI + (rnd(i, 6) - 0.5) * 2.4; K.sq(K.tx + Math.cos(an) * C * p * 1.3, K.ty + Math.sin(an) * C * p * 1.3, q * 0.7, i % 2 ? '#ffffff' : cor, (1 - p) * a); }
    },
    agulhas(c, K) {
      const { C, cor, clara } = K, ang = Math.atan2(K.ty - K.y0, K.tx - K.x0);
      for (let i = 0; i < 11; i++) { const at = i * 0.028, u = Math.min(1, Math.max(0, (K.age - at) / 0.34)), ox = (rnd(i, K.seed) - 0.5) * C * 0.9, oy = (rnd(i + 20, K.seed) - 0.5) * C * 0.9; if (!u) continue; const x = K.x0 + (K.tx + ox - K.x0) * u, y = K.y0 + (K.ty + oy - K.y0) * u, a = u < 1 ? 1 : 1 - Math.max(0, (K.age - 0.6) / 0.4); giro(c, x, y, ang + (ox / C) * 0.3, () => { pol(c, [[C * 0.1, 0], [-C * 0.5, -C * 0.045], [-C * 0.5, C * 0.045]], u < 1 ? clara : cor, a); c.fillStyle = '#ffffff'; c.fillRect(-C * 0.3, -C * 0.02, C * 0.36, C * 0.04); }); }
    },
    garrasom(c, K) {
      const { C, cor, escura } = K, s = Math.min(1, K.age * 2.6), a = K.age < 0.6 ? 1 : (1 - K.age) / 0.4;
      for (let j = 0; j < 4; j++) { const ox = (j - 1.5) * C * 0.42, d = Math.max(0, Math.min(1, s * 1.35 - j * 0.1)), p = u => [K.tx + ox + (0.75 - u * 1.5) * C * 0.7, K.ty - C * 1.05 + u * C * 2.1]; if (d <= 0) continue; const l = [], r = []; for (let i = 0; i <= 10; i++) { const u = i / 10 * d, [x, y] = p(u), w = Math.sin(Math.min(1, u * 1.02) * Math.PI) * C * 0.15; l.push([x - w, y]); r.unshift([x + w, y]); } pol(c, l.concat(r), '#0c0612', a); pol(c, l.map(([x, y]) => [x + C * 0.05, y]).concat(r.map(([x, y]) => [x - C * 0.05, y])), j % 2 ? escura : cor, a * 0.95); }
      for (let i = 0; i < 10; i++) K.sq(K.tx + (rnd(i, K.seed) - 0.5) * C * 2, K.ty + (rnd(i + 9, K.seed) - 0.5) * C * 1.6 - K.age * C * 0.6, K.q, i % 2 ? '#0c0612' : escura, a * 0.9);
    },
    mordida(c, K) {
      const { C, cor, escura } = K, f = K.age < 0.35 ? 1 - Math.pow(K.age / 0.35, 2) : 0, a = K.age < 0.6 ? 1 : (1 - K.age) / 0.4, W = C * 1.15;
      for (const s of [-1, 1]) { const y = K.ty + s * (C * 0.16 + f * C * 1.05); pol(c, [[K.tx - W, y + s * C * 0.1], [K.tx - W * 0.7, y + s * C * 0.62], [K.tx + W * 0.7, y + s * C * 0.62], [K.tx + W, y + s * C * 0.1]], escura, a); for (let i = 0; i < 7; i++) { const x = K.tx - W + (i + 0.5) * W * 2 / 7, h = C * (i % 6 === 0 ? 0.2 : i === 1 || i === 5 ? 0.52 : 0.34); pol(c, [[x - W / 7, y + s * C * 0.16], [x, y - s * h], [x + W / 7, y + s * C * 0.16]], '#fff6e4', a); } }
      if (!f) for (let i = 0; i < 12; i++) { const an = rnd(i, K.seed) * T2, d = C * (0.4 + K.age) * rnd(i + 5, K.seed) * 1.5; K.sq(K.tx + Math.cos(an) * d, K.ty + Math.sin(an) * d, K.q, i % 3 ? cor : '#ffffff', a); }
    },
    cortex(c, K) {
      const { C, cor, clara } = K, a = K.age < 0.5 ? 1 : (1 - K.age) / 0.5;
      [[-1, -1], [1, -1]].forEach(([sx, sy], j) => { const u = Math.min(1, Math.max(0, (K.age - j * 0.16) / 0.16)); if (!u) return; const A = [K.tx + sx * C * 1.15, K.ty + sy * C * 1.15], B = [K.tx - sx * C * 1.15 * (2 * u - 1), K.ty - sy * C * 1.15 * (2 * u - 1)], an = Math.atan2(B[1] - A[1], B[0] - A[0]), nx = -Math.sin(an), ny = Math.cos(an), m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; for (const [w, k] of [[0.3, cor], [0.18, clara], [0.08, '#ffffff']]) pol(c, [A, [m[0] + nx * C * w, m[1] + ny * C * w], B, [m[0] - nx * C * w, m[1] - ny * C * w]], k, a); });
      if (K.age > 0.32) { K.b = (K.age - 0.32) / 0.68; estouro(K, 12, C * 1.3); }
    },
    milcortes(c, K) {
      const { C, cor, clara } = K;
      for (let i = 0; i < 16; i++) { const t0 = i * 0.045, u = (K.age - t0) / 0.2; if (u < 0 || u > 1) continue; const an = rnd(i, K.seed) * T2, x = K.tx + (rnd(i + 7, K.seed) - 0.5) * C * 0.9, y = K.ty + (rnd(i + 13, K.seed) - 0.5) * C * 0.9, L = C * (0.8 + rnd(i, 4) * 0.5); giro(c, x, y, an, () => { pol(c, [[-L, 0], [0, -C * 0.09 * (1 - u)], [L, 0], [0, C * 0.09 * (1 - u)]], i % 3 ? cor : clara, 1 - u * 0.6); pol(c, [[-L * 0.8, 0], [0, -C * 0.03], [L * 0.8, 0], [0, C * 0.03]], '#ffffff', 1 - u); }); }
      if (K.age > 0.8) { c.globalAlpha = (1 - K.age) * 4; lin(c, [[K.tx - C * 1.3, K.ty + C * 0.3], [K.tx + C * 1.3, K.ty - C * 0.3]], '#ffffff', C * 0.12, (1 - K.age) * 5); }
    },
    punho(c, K) {
      const { C, cor, clara, escura } = K, u = Math.min(1, K.age / 0.28), a = K.age < 0.55 ? 1 : (1 - K.age) / 0.45, y = K.ty - (1 - u * u) * C * 3.2, s = C * 0.72;
      if (u >= 1) { const b = (K.age - 0.28) / 0.72; for (let i = 0; i < 10; i++) { const an = i / 10 * T2 + 0.2, r = s * (1 + b * 1.6); pol(c, [[K.tx + Math.cos(an) * r * 1.35, K.ty + Math.sin(an) * r * 0.8], [K.tx + Math.cos(an - 0.14) * r * 0.7, K.ty + Math.sin(an - 0.14) * r * 0.42], [K.tx + Math.cos(an + 0.14) * r * 0.7, K.ty + Math.sin(an + 0.14) * r * 0.42]], i % 2 ? '#ffffff' : clara, (1 - b) * 0.95); } }
      c.globalAlpha = a; c.fillStyle = escura; c.fillRect(K.tx - s * 0.62, y - s * 2.6, s * 1.24, s * 1.9); c.fillRect(K.tx - s * 1.05, y - s * 0.95, s * 2.1, s * 1.35); c.fillStyle = cor; c.fillRect(K.tx - s * 0.5, y - s * 2.6, s, s * 1.8); c.fillRect(K.tx - s * 0.93, y - s * 0.85, s * 1.86, s * 1.12); c.fillStyle = clara; for (let i = 0; i < 4; i++) c.fillRect(K.tx - s * 0.88 + i * s * 0.46, y - s * 0.28, s * 0.38, s * 0.5); c.fillStyle = escura; c.fillRect(K.tx - s * 0.2, y - s * 0.55, s * 0.95, s * 0.12);
    },
    espadas(c, K) {
      const { C, cor, clara, escura } = K, R = Math.max(K.R0, C), l = [];
      const n = Math.min(16, Math.round(6 + R / C * 3)); for (let i = 0; i < n; i++) { const an = i * 2.39996 + K.seed, d = R * Math.sqrt((i + 0.4) / n) * 0.92; l.push([K.tx + Math.cos(an) * d, K.ty + Math.sin(an) * d * 0.85, i]); } l.sort((p, r) => p[1] - r[1]);
      for (const [x, y, i] of l) { const t0 = (i * 7 % n) / n * 0.42, u = (K.age - t0) / 0.14; if (u < 0) continue; const h = u < 1 ? (1 - u) * C * 4 : 0, a = K.age > 0.78 ? (1 - K.age) / 0.22 : 1, Y = y - h, s = C * 0.5; c.globalAlpha = 0.35 * a; c.fillStyle = '#000000'; c.beginPath(); c.ellipse(x, y, s * 0.3, s * 0.13, 0, 0, T2); c.fill(); pol(c, [[x, Y], [x - s * 0.17, Y - s * 0.4], [x - s * 0.17, Y - s * 1.5], [x + s * 0.17, Y - s * 1.5], [x + s * 0.17, Y - s * 0.4]], cor, a); pol(c, [[x, Y - s * 0.08], [x - s * 0.06, Y - s * 0.4], [x - s * 0.06, Y - s * 1.45], [x + s * 0.06, Y - s * 1.45], [x + s * 0.06, Y - s * 0.4]], '#ffffff', a); c.globalAlpha = a; c.fillStyle = escura; c.fillRect(x - s * 0.38, Y - s * 1.62, s * 0.76, s * 0.16); c.fillRect(x - s * 0.07, Y - s * 1.98, s * 0.14, s * 0.4); if (u >= 1 && u < 3) for (let k = 0; k < 5; k++) K.sq(x + (k - 2) * C * 0.13 * u, y - Math.sin(u * 1.05) * C * 0.2, K.q * 0.7, k % 2 ? clara : '#cbb58e', 1 - u / 3); }
    },
    pilar(c, K) {
      const { C, cor, clara } = K, R = Math.max(K.R0 * 0.8, C * 0.6), ab = Math.min(1, K.age / 0.18), a = K.age < 0.7 ? 1 : (1 - K.age) / 0.3, w = R * ab * (0.92 + 0.08 * Math.sin(K.now / 28)), H = C * 9;
      c.globalAlpha = 0.55 * a; c.fillStyle = cor; c.beginPath(); c.ellipse(K.tx, K.ty, w * 1.25, w * 0.62, 0, 0, T2); c.fill();
      for (const [k, co, al] of [[1, cor, 0.5], [0.72, clara, 0.7], [0.36, '#ffffff', 0.95]]) { c.globalAlpha = al * a; c.fillStyle = co; c.fillRect(K.tx - w * k, K.ty - H, w * 2 * k, H); c.beginPath(); c.ellipse(K.tx, K.ty, w * k, w * k * 0.42, 0, 0, Math.PI); c.fill(); }
      for (let i = 0; i < 16; i++) { const p = (K.now / 520 + rnd(i, 3)) % 1, x = K.tx + (rnd(i, 7) - 0.5) * w * 3; c.globalAlpha = (1 - p) * a; c.fillStyle = i % 2 ? '#ffffff' : clara; c.fillRect(x, K.ty - p * C * 3.5, K.q * 0.6, C * 0.35); }
      for (let v = 0; v < 2; v++) { const u = (K.age * 2.4 + v * 0.5) % 1; c.globalAlpha = (1 - u) * a; c.strokeStyle = clara; c.lineWidth = C * 0.09; c.beginPath(); c.ellipse(K.tx, K.ty, R * (0.8 + u), R * (0.8 + u) * 0.45, 0, 0, T2); c.stroke(); }
    },
    // (lote 435) o chão que se abre: as placas saltam e giram, a terra espirra e a poeira se espalha
    erguer(c, K) {
      const { C, cor } = K, R = Math.max(K.R0, C * 0.75), T = [mix(cor, '#8a6a48', 0.7), mix(cor, '#6a4e36', 0.8), mix(cor, '#c8a878', 0.6), '#2a1e18'], n = Math.min(18, Math.round(8 + R / C * 4)), q = K.age;
      for (let i = 0; i < 9; i++) { const a = i / 9 * T2 + K.seed, u = Math.min(1, q / 0.25), L = R * (0.7 + rnd(i, 1) * 0.6) * u, p = []; for (let k = 0; k < 5; k++) { const z = R * 0.72 + L * 0.62 * k / 4, aa = a + (rnd(i, k) - 0.5) * 0.35; p.push([K.tx + Math.cos(aa) * z, K.ty + Math.sin(aa) * z]); }      // (da beirada para fora: não risca o boneco)
        lin(c, p, T[3], C * 0.07, 1 - Math.max(0, q - 0.7) / 0.3); }
      for (let i = 0; i < n; i++) { const t = (q - rnd(i, 4) * 0.12) / 0.62; if (t < 0 || t > 1) continue; const a = rnd(i, 5) * T2, d = R * (0.35 + rnd(i, 6) * 0.85), x = K.tx + Math.cos(a) * d * (0.4 + t * 0.8), y = K.ty + Math.sin(a) * d * (0.4 + t * 0.8) * 0.8 - Math.sin(t * Math.PI) * C * (0.9 + rnd(i, 7) * 1.1), s = C * (0.13 + rnd(i, 8) * 0.17), al = t > 0.85 ? (1 - t) / 0.15 : 1; giro(c, x, y, t * 7 * (i % 2 ? 1 : -1) + i, () => { pol(c, [[-s, -s * 0.6], [s * 0.7, -s], [s, s * 0.5], [-s * 0.5, s]], T[3], al); pol(c, [[-s * 0.7, -s * 0.4], [s * 0.5, -s * 0.7], [s * 0.7, s * 0.3], [-s * 0.3, s * 0.6]], T[i % 3], al); }); }
      for (let i = 0; i < 26; i++) { const t = Math.min(1, q * 1.5), a = rnd(i, 11) * T2, v = R * (0.5 + rnd(i, 12)); K.sq(K.tx + Math.cos(a) * v * t, K.ty + Math.sin(a) * v * t * 0.8 - Math.sin(t * Math.PI) * C * rnd(i, 13) * 1.5, K.q * (0.4 + rnd(i, 14) * 0.5), T[i % 3], 1 - t); }
      for (let i = 0; i < 12; i++) { const t = Math.min(1, q * 1.15), a = i / 12 * T2 + K.seed, r = R * (0.45 + t * 0.95); K.sq(K.tx + Math.cos(a) * r, K.ty + Math.sin(a) * r * 0.75 - t * C * 0.25, C * (0.22 + t * 0.32), i % 2 ? T[2] : T[0], (1 - t) * 0.5); }
    },
    // (lote 435) a queda do céu: o risco que desce, o baque, o anel de poeira e os pedaços
    queda(c, K) {
      const { C, cor, clara } = K, R = Math.max(K.R0, C * 0.8), t = K.age / 0.28;
      if (t < 1) { const y = K.ty - (1 - t * t) * C * 8; for (let i = 0; i < 9; i++) K.sq(K.tx + (rnd(i, 3) - 0.5) * C * 0.6, y - i * C * 0.42, C * (0.5 - i * 0.045), i % 2 ? cor : clara, 0.75 - i * 0.075); c.globalAlpha = 0.25 + t * 0.4; c.fillStyle = '#120c0a'; c.beginPath(); c.ellipse(K.tx, K.ty + C * 0.2, R * (0.25 + t * 0.6), R * (0.12 + t * 0.3), 0, 0, T2); c.fill(); return; }
      const b = (K.age - 0.28) / 0.72; if (b < 0.15) { c.globalAlpha = 1 - b / 0.15; c.fillStyle = '#fff6dc'; c.beginPath(); c.arc(K.tx, K.ty, R * 1.1, 0, T2); c.fill(); }
      for (let v = 0; v < 2; v++) { const u = Math.min(1, b * (1.7 - v * 0.5)); for (let i = 0; i < 24; i++) { const a = i / 24 * T2 + v * 0.13; K.sq(K.tx + Math.cos(a) * R * (0.4 + u * 1.5), K.ty + Math.sin(a) * R * (0.4 + u * 1.5) * 0.7, C * (0.17 + u * 0.2), i % 2 ? '#c8ae88' : '#8a7258', (1 - u) * 0.75); } }
      const age = K.age; K.age = Math.min(1, b * 1.05); D.erguer(c, K); K.age = age;
    },
    brotar(c, K) {
      const { C, cor, clara, escura } = K, R = Math.max(K.R0, C * 0.8), n = Math.min(26, Math.round(7 + (R / C) * 6)), l = [];
      for (let i = 0; i < n; i++) { const an = i * 2.39996 + K.seed, d = R * Math.sqrt((i + 0.3) / n); l.push([K.tx + Math.cos(an) * d, K.ty + Math.sin(an) * d * 0.8, i, d / R, an]); } l.sort((p, r) => p[1] - r[1]);
      for (const [x, y, i, dd, an] of l) { const u = Math.min(1, Math.max(0, (K.age - dd * 0.22) / 0.1)), des = K.age > 0.72 ? (K.age - 0.72) / 0.28 : 0, h = C * (0.8 + rnd(i, 2) * 0.7) * u * (1 - des), w = C * 0.19, inc = Math.cos(an) * dd * C * 0.4; if (h < 2) continue; c.globalAlpha = 0.6; c.fillStyle = '#1a120c'; c.beginPath(); c.ellipse(x, y, w * 1.5, w * 0.6, 0, 0, T2); c.fill(); pol(c, [[x - w, y], [x + inc, y - h], [x + w, y]], escura, 1); pol(c, [[x - w * 0.6, y], [x + inc, y - h], [x + w * 0.25, y]], cor, 1); pol(c, [[x - w * 0.45, y - h * 0.1], [x + inc, y - h], [x - w * 0.12, y - h * 0.1]], clara, 1); }
    },
    tornado(c, K) {
      const { C, cor, clara, escura } = K, R = Math.max(K.R0 * 0.75, C * 0.7), a = Math.min(1, K.age * 6) * (K.age < 0.75 ? 1 : (1 - K.age) / 0.25), H = C * 3.2, t = K.now / 1000;
      for (let k = 0; k < 15; k++) { const u = k / 14, r = R * (0.22 + u * 0.95), x = K.tx + Math.sin(t * 5 + u * 4) * C * 0.22 * (1 + u), y = K.ty - u * H; for (const [d, co, w] of [[0, escura, 0.2], [0.4, cor, 0.15], [0.9, clara, 0.07]]) { c.globalAlpha = a * 0.85; c.strokeStyle = co; c.lineWidth = C * w; c.beginPath(); c.ellipse(x, y, r, r * 0.3, 0, t * 13 + d + k * 0.7, t * 13 + d + k * 0.7 + 3.6); c.stroke(); } }
      for (let i = 0; i < 16; i++) { const p = (t * 0.9 + rnd(i, 3)) % 1, an = t * 9 + i * 1.7, r = R * (0.4 + p); K.sq(K.tx + Math.cos(an) * r, K.ty - p * H + Math.sin(an) * r * 0.3, K.q * (0.7 + rnd(i, 5) * 0.7), i % 3 ? '#a8906a' : clara, a * (1 - p * 0.5)); }
    },
    implosao(c, K) {
      const { C, cor, clara, escura } = K, R = Math.max(K.R0, C) * 1.2;
      if (K.age < 0.55) { const u = K.age / 0.55; for (let i = 0; i < 34; i++) { const an = rnd(i, K.seed) * T2 + u * 2.4, r = R * (0.5 + rnd(i + 3, K.seed) * 0.8) * Math.pow(1 - u, 0.8); lin(c, [[K.tx + Math.cos(an) * r, K.ty + Math.sin(an) * r], [K.tx + Math.cos(an - 0.2) * (r + C * 0.35), K.ty + Math.sin(an - 0.2) * (r + C * 0.35)]], i % 3 ? cor : clara, K.q * 0.6, 0.4 + u * 0.6); } c.globalAlpha = 1; c.fillStyle = cor; c.beginPath(); c.arc(K.tx, K.ty, C * (0.18 + u * 0.42), 0, T2); c.fill(); c.fillStyle = '#07040c'; c.beginPath(); c.arc(K.tx, K.ty, C * (0.1 + u * 0.36), 0, T2); c.fill(); }
      else { const b = (K.age - 0.55) / 0.45; c.globalAlpha = (1 - b) * 0.8; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(K.tx, K.ty, R * Math.min(1, b * 2.4) * 0.8, 0, T2); c.fill(); for (const [k, co] of [[1.25, escura], [1.1, cor], [0.95, clara]]) { c.globalAlpha = 1 - b; c.strokeStyle = co; c.lineWidth = C * 0.17 * (1 - b) + 1; c.beginPath(); c.arc(K.tx, K.ty, R * b * k, 0, T2); c.stroke(); } }
    },
    florada(c, K) {
      const { C, cor, clara, escura } = K, R = Math.max(K.R0, C) * 1.15, n = 54;
      for (let i = 0; i < n; i++) { const an = i * 2.39996 + K.seed + K.age * 1.6, u = 1 - Math.pow(1 - K.age, 2.4), r = R * (0.25 + rnd(i, K.seed) * 0.95) * u, x = K.tx + Math.cos(an) * r, y = K.ty + Math.sin(an) * r * 0.85 + K.age * K.age * C * 0.5, s = C * (0.13 + rnd(i, 4) * 0.09); giro(c, x, y, an + K.age * 9 + i, () => { c.scale(1, 0.4 + 0.6 * Math.abs(Math.sin(K.age * 14 + i))); c.globalAlpha = K.age < 0.6 ? 1 : (1 - K.age) / 0.4; c.fillStyle = [cor, clara, '#ffffff', escura][i % 4]; c.beginPath(); c.ellipse(0, 0, s, s * 0.6, 0, 0, T2); c.fill(); }); }
      if (K.age < 0.3) { c.globalAlpha = 0.8 - K.age * 2.6; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(K.tx, K.ty, C * (0.4 + K.age * 2), 0, T2); c.fill(); }
    },
    selo(c, K) {
      const { C, cor, clara } = K, R = Math.max(K.R0, C * 0.95) * Math.min(1, K.age * 5), a = K.age < 0.75 ? 1 : (1 - K.age) / 0.25, g = K.age * 2.2;
      c.save(); c.translate(K.tx, K.ty); c.globalAlpha = 0.22 * a; c.fillStyle = cor; c.beginPath(); c.arc(0, 0, R, 0, T2); c.fill();
      for (const [k, w, co] of [[1, 0.1, cor], [0.86, 0.045, clara], [0.5, 0.06, cor]]) { c.globalAlpha = a; c.strokeStyle = co; c.lineWidth = C * w; c.beginPath(); c.arc(0, 0, R * k, 0, T2); c.stroke(); }
      for (const s of [0, Math.PI / 3]) lin(c, [0, 1, 2, 0].map(i => [Math.cos(g + s + i / 3 * T2) * R * 0.84, Math.sin(g + s + i / 3 * T2) * R * 0.84]), clara, C * 0.06, a);
      for (let i = 0; i < 12; i++) { const an = -g * 0.8 + i / 12 * T2; c.save(); c.rotate(an); c.translate(R * 0.93, 0); c.globalAlpha = a; c.fillStyle = '#ffffff'; c.fillRect(-C * 0.03, -C * 0.09, C * 0.06, C * 0.18); if (i % 2) c.fillRect(-C * 0.07, -C * 0.03, C * 0.14, C * 0.05); c.restore(); } c.restore();
      for (let i = 0; i < 14; i++) { const p = (K.age * 1.8 + rnd(i, 2)) % 1, an = i / 14 * T2; c.globalAlpha = (1 - p) * a; c.fillStyle = i % 2 ? clara : '#ffffff'; c.fillRect(K.tx + Math.cos(an) * R, K.ty + Math.sin(an) * R - p * C * 1.5, K.q * 0.6, C * 0.28); }
    },
    asas(c, K) {
      const { C, cor, clara, escura } = K, ab = Math.min(1, K.age / 0.25), a = K.age < 0.7 ? 1 : (1 - K.age) / 0.3, bate = Math.sin(K.age * 16) * 0.12 * ab;
      for (const s of [-1, 1]) { c.save(); c.translate(K.tx + s * C * 0.15, K.ty); c.scale(s, 1); c.rotate(-0.2 - (1 - ab) * 0.9 + bate); for (let k = 7; k >= 0; k--) { const an = -1.15 + k * 0.24, L = C * (2 - k * 0.17) * (0.3 + 0.7 * ab); c.save(); c.rotate(an); pol(c, [[0, -C * 0.08], [L * 0.6, -C * 0.19], [L, 0], [L * 0.6, C * 0.13], [0, C * 0.09]], k % 2 ? cor : clara, a); pol(c, [[0, 0], [L * 0.75, -C * 0.03], [L * 0.75, C * 0.03]], k % 2 ? escura : '#ffffff', a); c.restore(); } c.restore(); }
      for (let i = 0; i < 16; i++) { const p = Math.max(0, K.age - 0.2) / 0.8, x = K.tx + (rnd(i, 3) - 0.5) * C * 3.4 + Math.sin(p * 7 + i) * C * 0.2; K.sq(x, K.ty - C * 0.9 + p * C * 1.8 * (0.5 + rnd(i, 8)), K.q * 0.8, i % 2 ? '#ffffff' : clara, K.age > 0.2 ? a : 0); }
    },
  };
  // → true se a animação é daqui. K: { now, age, C, q, sq, x0, y0, tx, ty, R0, seed, cor, er, np, parado }
  function desenhar(c, an, K) {
    const d = D[an]; if (!d) return false;
    const voo = VOO[an] || 0, longe = K.x1 != null;
    if (K.parado) K.age = 0.5;
    K.cor = /^#[0-9a-f]{6}$/i.test(K.cor || '') ? K.cor : '#ffd27a'; K.clara = mix(K.cor, '#ffffff', 0.55); K.escura = mix(K.cor, '#0a0410', 0.6);
    K.voa = !!voo && longe && K.age < voo; K.k = voo ? Math.min(1, K.age / voo) : 1; K.b = voo ? Math.max(0, Math.min(1, (K.age - voo) / (1 - voo))) : K.age;
    if (!longe && an === 'ondas') { K.voa = false; K.b = K.age; } else if (!longe && voo) { K.x0 = K.tx - K.C * 2; K.y0 = K.ty; K.voa = K.age < voo; }      // (sem distância: vem do lado)
    if (voo && !K.voa && K.np) return true;                                                // entrou no portal: sem impacto
    if (voo && !K.voa && K.er) { for (let i = 0; i < 5; i++) K.sq(K.tx + Math.cos(i * 1.26 + K.seed) * K.C * 0.3 * K.b, K.ty + Math.sin(i * 1.26 + K.seed) * K.C * 0.3 * K.b, K.q * 0.8, '#b8a890', (1 - K.b) * 0.8); return true; }
    c.save(); c.lineJoin = 'round'; c.lineCap = 'butt'; d(c, K); c.restore(); return true;
  }
  return { D, DUR, VOO, tem: an => !!D[an], desenhar };
})();
