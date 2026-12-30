/* (lote 528) O EFEITO DA CARTA NO MAPA — a carta sai da mão, voa até o token e vira; o TIPO dela diz o que acontece, a COR tinge e
   o ELEMENTO muda as partículas e o som. Depois disso é que a habilidade acontece (HabAcao espera ESPERA ms).
     Magia: vira papel aceso e se desfaz · Equipamento: cai como ferro quente · Invocação: cresce como uma porta, e algo sai dela ·
     Lugar: deita e se abre no chão · Armadilha: vira de costas e afunda (disparou: salta) · invertida: tudo ao contrário, em
     vermelho · combinação: as cartas giram em volta e se chocam · lendária: a cena escurece e algo antigo acorda.
   Tudo em pixels grandes, no mapa. Quem prefere menos movimento vê só a carta parada em cima do token, por um instante. */
const CartaFx = (() => {
  const Ca = () => window.TC && window.TC.cartas, VOO = 280, DUR = { '': 1250, equip: 1350, npc: 1700, lugar: 1700, arm: 1350, combo: 1900, salta: 900 }, ESPERA = 1000, l = [];
  const EL = { FOGO: ['#fff0a0', '#ff9a3a', '#e0482a'], AGUA: ['#e8fbff', '#6ab8f0', '#2f6ac0'], PEDRA: ['#e8dcc4', '#a89070', '#6a5640'], GELO: ['#ffffff', '#bfe8ff', '#6fb8e8'], TROVAO: ['#ffffff', '#fff27a', '#9fd8ff'], PLANTA: ['#d8f4a0', '#68c85a', '#2c7a40'], VENTO: ['#ffffff', '#cfe8e0', '#8ab8b0'], LUZ: ['#ffffff', '#fff2b8', '#ffd85a'], SOMBRAS: ['#b48cf0', '#5a3a8a', '#1a1028'], PSI: ['#ffd0f4', '#f07ad0', '#8a3ab0'] };
  const lim = v => Math.max(0, Math.min(1, v)), sai = u => 1 - Math.pow(1 - lim(u), 3), rn = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
  const ativo = () => { const n = performance.now(); for (let i = l.length - 1; i >= 0; i--) if (n > l[i].ate) l.splice(i, 1); return l.length > 0; };
  /* os sons de cada tipo: [som, ms depois do voo, volume] */
  const SOM = { '': [['papel', 60], ['magia', 330]], equip: [['bigorna', 220], ['bigorna', 470], ['ressoa', 500, .7]], npc: [['range', 60], ['vento', 420, .7], ['passo', 950]], lugar: [['pano', 60], ['terra', 330], ['tremor', 420, .5]], arm: [['baralho', 0, .8], ['trava', 430], ['terra', 560, .7]] };
  function sons(ca, tp) {
    const u = ca.u, rev = u.v ? { rev: true } : null, el = Sons.EL[u.el];
    if (u.l) { Sons.lista([['baralho', 0], ['voa', 250], ['voa', 560], ['voa', 820], ['pancada', 1130], ['explosaogrande', 1150, .8]]); if (el) Sons.tocar(el[1], { em: 1180 }); return; }
    // a lendária: uma trompa antiga chama, vozes graves respondem, o chão treme e alguém sussurra
    if ((u.g || 0) >= 3) Sons.lista([['tambor', 0], ['trompa', 80], ['tremor', 300, .7], ['canto', 900, .75], ['sussurro', 1500, .6], ['gongo', 1900, .45]]);
    Sons.tocar('voa'); Sons.lista(SOM[tp] || SOM[''], VOO, rev); if (el) Sons.tocar(el[0], Object.assign({ em: VOO + 380, vol: 0.8 }, rev));
  }
  // ca: o que o token mostra (t.ca, já limpo): u = a última jogada
  function abre(t, ca) {
    const C = Ca(), u = ca.u, sc = Store.scene(); if (!C || !u || !sc) return; const n = performance.now(), tp = u.l ? 'combo' : u.tp || '', len = (u.l ? 0 : VOO) + (DUR[tp] || DUR['']), [x, y] = tokC(t, sc); sons(ca, tp);
    l.push({ t: t.id, x, y, r: Math.max(0.5, t.size || 1) * sc.cell / 2, u, tp, t0: n, ate: n + len + ((u.g || 0) >= 3 ? 900 : 0), len, s: 1 + Math.random() * 9 }); while (l.length > 6) l.shift(); if (!u.l && (u.g || 0) >= 3) escurece(u, x, y); Render.request();
  }
  // a armadilha de uma carta disparou: a carta salta do chão
  function salta(x, y, ct) { const C = Ca(); if (!C) return; const n = performance.now(); Sons.tocar('mola'); Sons.tocar('papel', { em: 160, vol: 0.7 }); l.push({ t: '', x, y, r: Store.scene().cell / 2, u: C.rosto(ct || {}), tp: 'salta', t0: n - VOO, ate: n + DUR.salta, len: VOO + DUR.salta, s: 3 }); Render.request(); }
  function escurece(u, x, y) { const st = document.getElementById('stage'); if (!st || document.hidden) return; for (const e of st.querySelectorAll('.cta-breu')) e.remove(); const e = h('div', { class: 'cta-breu', 'aria-hidden': 'true', style: { '--cb': Ca().naipe(u.np)[3], '--cx': Math.round((x - App.view.x) * App.view.z) + 'px', '--cy': Math.round((y - App.view.y) * App.view.z) + 'px' } }); st.appendChild(e); setTimeout(() => e.remove(), 2700); }

  function desenhar(c, sc, now) {
    if (!l.length || !Ca()) return; const C = Ca(), K = sc.cell, q = Math.max(2, Math.round(K / 14)), parado = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sq = (x, y, s, cor, al) => { if (al <= 0) return; c.globalAlpha = al == null ? 1 : lim(al); c.fillStyle = cor; c.fillRect(Math.round((x - s / 2) / q) * q, Math.round((y - s / 2) / q) * q, Math.max(q, Math.round(s / q) * q), Math.max(q, Math.round(s / q) * q)); };
    const carta = (cv, x, y, h2, sx, sy, al) => { const w = h2 * 48 / 68; if (Math.abs(sx) < 0.03) return; c.globalAlpha = al == null ? 1 : lim(al); c.save(); c.translate(x, y); c.scale(sx, sy == null ? 1 : sy); c.drawImage(cv, -w / 2, -h2 / 2, w, h2); c.restore(); };
    c.save(); c.imageSmoothingEnabled = false;
    for (const f of l) {
      const m = now - f.t0; if (m < 0 || m > f.ate - f.t0) continue; const t = f.t && sc.tokens.find(k => k.id === f.t); if (f.t && (!t || (t.hidden && !isGM()))) continue; if (t) { const p = tokC(t, sc); f.x = p[0]; f.y = p[1]; }
      const u = f.u, N = C.naipe((u.l ? u.l[0] : u).np), P0 = u.v ? ['#ffb0a8', '#e4454e', '#8c1c34'] : [N[4], N[3], N[2]], E = EL[u.el], P = E && !u.v ? [E[0], E[1], P0[1]] : P0, X = f.x, Y = f.y, H = K * 1.75, forte = 1 + (u.g || 0) * 0.35;
      if (parado) { const rosto = C.rostoCv(u.l ? u.l[0] : u, u.g, () => Render.request(), !!u.v); if (m < 1100) carta(rosto, X, Y - f.r - H * 0.55, H, 1, u.v ? -1 : 1, 1); continue; }
      // o elemento solta as partículas dele em volta, na hora do efeito
      const parte = (k, a) => { if (!E || a <= 0) return; const n = Math.round(14 * forte); for (let i = 0; i < n; i++) { const r1 = rn(i, f.s), r2 = rn(i, f.s + 3), r3 = rn(i, f.s + 7), k2 = lim(k * (0.8 + r3 * 0.5)), an = r1 * TAU, d = K * (0.3 + r2 * 1.2); let x = X + Math.cos(an) * d, y = Y + Math.sin(an) * d * 0.7, s = q * (1 + Math.round(r3)), cor = E[i % 3];
        if (u.el === 'FOGO') y -= k2 * K * 1.5; else if (u.el === 'AGUA') y += (k2 * k2 * 2 - 1.2 * k2) * K; else if (u.el === 'PEDRA') y -= Math.sin(k2 * Math.PI) * K * 0.9; else if (u.el === 'VENTO') { const z = an + k2 * 6; x = X + Math.cos(z) * d; y = Y + Math.sin(z) * d * 0.5 - k2 * K * 0.6; } else if (u.el === 'PLANTA') { x += Math.sin(k2 * 7 + i) * K * 0.25; y -= k2 * K * 0.7; } else if (u.el === 'GELO') { x = X + Math.cos(an) * d * (0.5 + k2); y = Y + Math.sin(an) * d * 0.7 * (0.5 + k2); } else if (u.el === 'SOMBRAS') { x = X + Math.cos(an + k2) * d * (1.4 - k2); y = Y + Math.sin(an + k2) * d * (1.4 - k2) * 0.7; s = q * 2; } else if (u.el === 'PSI') { x = X + Math.cos(an) * K * (0.4 + k2 * 1.2); y = Y + Math.sin(an) * K * (0.4 + k2 * 1.2) * 0.6; } else if (u.el === 'LUZ') y -= k2 * K * 0.5;
        if (u.el === 'TROVAO') { if ((i + Math.floor(m / 60)) % 4) continue; let xa = x, ya = y; for (let j = 0; j < 5; j++) { sq(xa, ya, q, E[j % 2], a); xa += (rn(j + i, f.s) - 0.5) * K * 0.3; ya += K * 0.13; } continue; }
        if (u.el === 'LUZ' && Math.sin(m / 70 + i * 4) < 0) continue; sq(x, y, s, cor, a * (1 - k2 * 0.6)); } };
      if (f.tp === 'combo') { combo(f, m, { c, sq, carta, K, q, X, Y, H, C, P, parte }); continue; }
      const ro = C.rostoCv(u, u.g, () => Render.request(), !!u.v), dv = u.v ? -1 : 1, topo = Y - f.r - H * 0.45;
      if (m < VOO) { const k = sai(m / VOO), x = X + (1 - k) * K * 0.5, y = Y + K * 3 * (1 - k) + (topo - Y) * k - Math.sin(k * Math.PI) * K * 0.6, g = Math.cos(k * Math.PI * 2.5); carta(g < 0 ? C.rostoCv.verso() : ro, x, y, H * (0.55 + 0.45 * k), Math.abs(g), dv, 1); for (let i = 1; i < 5; i++) sq(x + (rn(i, f.s) - 0.5) * K * 0.5, y + i * K * 0.22, q, P[1], 1 - i / 5); continue; }
      const L = f.len - VOO, u0 = lim((m - VOO) / L), z = u.v ? 1 - u0 : u0, fim = lim((1 - u0) * 6);      // a invertida passa de trás para a frente
      if ((u.g || 0) >= 3) lendaria(m, f, { sq, K, q, X, Y, N });
      if (f.tp === 'equip') {      // cai como ferro quente e encaixa
        const k = lim(z / 0.2), y = topo - H * 0.9 * (1 - k * k), quente = 1 - lim((z - 0.2) / 0.5), some = lim((z - 0.62) / 0.3);
        if (z < 0.92) { carta(ro, X, k < 1 ? y : topo + (Y - topo) * some * 0.9, H * (1 - some * 0.75), k < 1 ? 1 : 1 + Math.max(0, 0.18 - (z - 0.2)) * 1.2, dv * (k < 1 ? 1 : 1 - Math.max(0, 0.22 - (z - 0.2)) * 1.1), 1); if (quente > 0.05 && z > 0.1) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = quente * 0.5; c.fillStyle = u.v ? '#ff3a4a' : '#ff8a2a'; const w = H * 48 / 68; c.fillRect(X - w / 2, (k < 1 ? y : topo) - H / 2, w, H); c.globalCompositeOperation = 'source-over'; } }
        for (const b of [0.2, 0.38]) { const e = (z - b) / 0.35; if (e > 0 && e < 1) for (let i = 0; i < 16 * forte; i++) { const a = rn(i, f.s + b) * TAU, d = K * (0.4 + rn(i, 5) * 1.5) * sai(e); sq(X + Math.cos(a) * d, topo + H * 0.3 + Math.sin(a) * d * 0.6 + e * e * K * 0.8, q, i % 3 ? '#ffd27a' : '#fff6d8', 1 - e); } }
        if (z > 0.8) { const e = (z - 0.8) / 0.2, n = 24, R = f.r * (1.5 - e * 0.5); for (let i = 0; i < n; i++) { const a = i / n * TAU; sq(X + Math.cos(a) * R, Y + Math.sin(a) * R, q * 2, i % 2 ? P[0] : P[1], 1 - e * 0.7); } } parte(lim((z - 0.2) / 0.8), fim);
      } else if (f.tp === 'npc') {      // a carta cresce como uma porta, abre, e alguém sai
        const a1 = sai(z / 0.28), ab = lim((z - 0.3) / 0.25), saiu = lim((z - 0.42) / 0.38), fe = lim((z - 0.85) / 0.15), h2 = H * (1 + a1 * 0.75) * (1 - fe), w = h2 * 48 / 68, yb = Y + f.r * 0.6, yc = yb - h2 / 2;
        if (ab > 0 && fe < 1) { c.globalAlpha = 1; c.fillStyle = '#0a0612'; c.fillRect(X - w / 2, yc - h2 / 2, w, h2); for (let i = 0; i < 9; i++) sq(X + (rn(i, f.s) - 0.5) * w * 0.8, yb - ((m / 900 + rn(i, 2)) % 1) * h2, q, P[1], 0.7); }
        const f2 = 1 - ab * 0.86; for (const s of [0, 1]) { if (fe >= 1) break; c.globalAlpha = 1; const wd = w / 2 * f2, x0 = s ? X + w / 2 - wd : X - w / 2; c.save(); if (u.v) { c.translate(0, 2 * yc); c.scale(1, -1); } c.drawImage(ro, s ? 24 : 0, 0, 24, 68, x0, yc - h2 / 2, wd, h2); c.restore(); }
        if (saiu > 0 && saiu < 1) { const g = sombra(C, u.sb, saiu < 0.45 ? P0[1] : P0[0]), s = K * (0.8 + saiu * 1.3), y = yb - s * 0.6 + saiu * K * 0.45; c.globalAlpha = saiu < 0.75 ? 0.95 : (1 - saiu) * 4; c.drawImage(g, X - s / 2, y - s / 2, s, s); for (let i = 0; i < 12; i++) sq(X + (rn(i, f.s) - 0.5) * K * 1.8 * saiu, yb + rn(i, 4) * K * 0.25, q * 2, '#8a7f96', (1 - saiu) * 0.8); } parte(lim((z - 0.3) / 0.7), fim);
      } else if (f.tp === 'lugar') {      // deita e se abre no chão
        const de = sai(z / 0.25), R = 3.4 * sai((z - 0.25) / 0.5), some = lim((z - 0.78) / 0.22); if (R > 0.2) { const n = Math.ceil(R); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const d = Math.hypot(i, j); if (d > R) continue; const bd = R - d < 0.9 && some <= 0, x = X + i * K, y = Y + j * K, p = q * 2; c.globalAlpha = (bd ? 0.75 : 0.34) * (1 - some); c.fillStyle = bd ? P[0] : (i + j) & 1 ? P[1] : P[2]; for (let b = -K / 2; b < K / 2 - 1; b += p * 2) for (let a = -K / 2; a < K / 2 - 1; a += p * 2) c.fillRect(Math.round(x + a + (Math.round((b + K / 2) / p) & 1 ? p : 0)), Math.round(y + b), p, p); } }
        if (z < 0.8) { const y = topo + (Y - topo) * de, a = 1 - lim((z - 0.45) / 0.3); carta(ro, X, y, H * (1 + de * 0.5 + R * 0.12), 1, dv * (1 - de * 0.45), a); } parte(lim((z - 0.25) / 0.75), fim);
      } else if (f.tp === 'arm') {      // de costas, e o chão engole
        const g = Math.cos(lim(z / 0.28) * Math.PI), y = topo + (Y - topo) * sai((z - 0.2) / 0.3), a = lim((z - 0.5) / 0.32), hh = H * 0.9; if (a < 1) { const base = Y + hh * 0.35; c.save(); c.beginPath(); c.rect(X - K * 2, Y - K * 6, K * 4, base - (Y - K * 6)); c.clip(); carta(g < 0 ? C.rostoCv.verso() : ro, X, y + a * hh, hh, Math.max(0.05, Math.abs(g)), g < 0 ? 1 : dv, 1); c.restore(); if (a > 0) for (let i = 0; i < 14; i++) sq(X + (rn(i, f.s + Math.floor(m / 90)) - 0.5) * hh * 0.9, base + (rn(i, 3) - 0.6) * K * 0.2, q * 2, i % 2 ? '#8a7050' : '#5a4632', 1); }
        else { const p = (Math.floor(m / 110) & 1), R = K * 0.5; for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let k = 0; k < 3; k++) { sq(X + i * (R - k * q * 2), Y + j * R, q * 2, p ? P[0] : P[1], fim); sq(X + i * R, Y + j * (R - k * q * 2), q * 2, p ? P[0] : P[1], fim); } } parte(lim((z - 0.5) / 0.5), fim);
      } else if (f.tp === 'salta') {      // a armadilha dispara
        const k = sai(z / 0.5); c.save(); if (z < 0.5) { c.beginPath(); c.rect(X - K * 2, Y - K * 6, K * 4, K * 6 + K * 0.4); c.clip(); } carta(ro, X, Y + K - k * K * 2.4, H, Math.abs(Math.cos(k * Math.PI * 3)), 1, 1 - lim((z - 0.7) / 0.3)); c.restore(); for (let i = 0; i < 20; i++) { const a = -Math.PI * rn(i, 2), d = K * (0.4 + rn(i, 6) * 1.6) * k; sq(X + Math.cos(a) * d, Y + Math.sin(a) * d + z * z * K, q * 2, i % 3 ? '#8a7050' : P0[0], 1 - z); }
      } else {      // magia: papel aceso que se desfaz e gira em volta do token
        const w = H * 48 / 68, nx = 8, ny = 11, bw = 48 / nx, bh = 68 / ny, tw = w / nx, th = H / ny;
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          const id = j * nx + i, r1 = rn(id, f.s), qd = 0.08 + (1 - j / ny) * 0.02 + (j / ny) * 0.34 + r1 * 0.14, e = (z - qd) / 0.5, x = X - w / 2 + (i + 0.5) * tw, y = topo - H / 2 + (j + 0.5) * th;
          if (e <= 0) { c.globalAlpha = 1; const jj = u.v ? ny - 1 - j : j; c.drawImage(ro, i * bw, jj * bh, bw, bh, Math.round(x - tw / 2), Math.round(y - th / 2), Math.ceil(tw) + 1, Math.ceil(th) + 1); if (e > -0.12) sq(x, y, tw * 0.8, e > -0.05 ? P[0] : P[1], 0.85); continue; }
          if (e >= 1) continue; const a0 = Math.atan2(y - Y, x - X), a = a0 + e * (3.5 + r1 * 2), d0 = Math.hypot(x - X, y - Y), d = d0 * (1 - e) + K * (0.75 + r1 * 0.5) * e; sq(X + Math.cos(a) * d, Y + Math.sin(a) * d * (1 - e * 0.25) - e * K * 0.15, q * (e < 0.5 ? 2 : 1), e < 0.25 ? P[0] : e < 0.65 ? P[1] : P[2], 1 - Math.max(0, e - 0.6) * 2.5);
        }
        parte(lim((z - 0.15) / 0.85), fim); if (z > 0.86) { const e = (z - 0.86) / 0.14; for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; sq(X + Math.cos(a) * K * (0.7 + e), Y + Math.sin(a) * K * (0.7 + e) * 0.8, q * 2, P[0], 1 - e); } }
      }
    }
    c.restore();
  }
  const sombras = new Map();      // o símbolo da carta, em silhueta
  function sombra(C, sb, cor) { const k = sb + cor; if (!sombras.has(k)) { const cv = document.createElement('canvas'); cv.width = cv.height = 32; const x = cv.getContext('2d'); x.drawImage(C.simboloEl(C.simbolo(sb) ? sb : 'estrela', 32), 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = cor; x.globalAlpha = 0.82; x.fillRect(0, 0, 32, 32); if (sombras.size > 60) sombras.clear(); sombras.set(k, cv); } return sombras.get(k); }
  // a lendária: um círculo antigo no chão, e figuras de outro tempo que se levantam em volta
  function lendaria(m, f, { sq, K, q, X, Y, N }) {
    const T = f.ate - f.t0, a = lim(m / 350) * lim((T - m) / 500), R = K * 2.1, gi = m / 2600; for (let i = 0; i < 64; i++) { const g = i / 64 * TAU + gi; if (i % 8 > 5) continue; sq(X + Math.cos(g) * R, Y + Math.sin(g) * R * 0.8, q * 2, i % 8 < 2 ? '#fff3b8' : '#d8a030', a); sq(X + Math.cos(-g) * R * 0.78, Y + Math.sin(-g) * R * 0.62, q, N[4], a * 0.8); }
    for (let i = 0; i < 6; i++) { const g = i / 6 * TAU + 0.5, k = lim((m - 200 - i * 90) / 700), bx = X + Math.cos(g) * R, by = Y + Math.sin(g) * R * 0.8, al = a * 0.85 * k, hh = K * 1.5 * k, tr = Math.sin(m / 160 + i) * q; if (k <= 0) continue; for (let y = 0; y < hh; y += q * 2) { const v = y / (K * 1.5), wd = v > 0.72 ? K * 0.17 : v > 0.62 ? K * 0.09 : K * (0.3 - Math.abs(v - 0.45) * 0.22); for (let x = -wd; x <= wd; x += q * 2) sq(bx + x + tr * v, by - y, q * 2, v > 0.72 && Math.abs(x) < K * 0.1 && v < 0.86 ? '#1a1028' : (Math.round((x + y) / (q * 2)) & 1) && v < 0.6 ? N[3] : N[4], al * (0.55 + v * 0.45)); } }
  }
  function combo(f, m, { c, sq, carta, K, q, X, Y, H, C, P, parte }) {
    const L = f.u.l, n = L.length, B = 1130, k = lim(m / B), e = (m - B) / (f.len - B);
    if (e < 0) { const R = K * (2.3 - 1.9 * k * k * k) * sai(m / 220), g = k * k * 13; L.map((x, i) => [x, g + i / n * TAU]).sort((a, b) => Math.sin(a[1]) - Math.sin(b[1])).forEach(([x, a]) => { const ro = C.rostoCv(x, x.g, () => Render.request()), y = Y - K * 0.4 + Math.sin(a) * R * 0.55; for (let j = 1; j < 5; j++) sq(X + Math.cos(a - j * 0.16) * R, Y - K * 0.4 + Math.sin(a - j * 0.16) * R * 0.55, q * 2, C.naipe(x.np)[3], (1 - j / 5) * k); carta(ro, X + Math.cos(a) * R, y, H * 0.85, 0.75 + Math.cos(a * 1) * 0.25, 1, 1); }); return; }
    const E = lim(e); if (E < 0.12) { c.globalAlpha = 0.9; c.fillStyle = '#ffffff'; const s = K * 1.6; c.fillRect(X - s / 2, Y - K * 0.4 - s / 2, s, s); }
    const R = K * (0.6 + sai(E) * 3); for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; sq(X + Math.cos(a) * R, Y + Math.sin(a) * R * 0.75, q * 3, i % 2 ? C.naipe(L[i % n].np)[4] : C.naipe(L[i % n].np)[3], 1 - E); }
    for (let i = 0; i < 44; i++) { const a = rn(i, f.s) * TAU, d = K * (0.4 + rn(i, 4) * 2.6) * sai(E); sq(X + Math.cos(a) * d, Y - K * 0.4 + Math.sin(a) * d * 0.8 + E * E * K * 0.7, q * (1 + i % 2), i % 3 ? C.naipe(L[i % n].np)[3] : '#fff6d8', 1 - E); } parte(E, 1 - E);
  }
  return { abre, salta, desenhar, ativo, ESPERA, lista: l };
})();
