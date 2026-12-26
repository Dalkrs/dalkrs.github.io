/* ---------------------------------------------------------------
   10i9i. A CORRUPÇÃO CRESCENTE DOS PORTAIS (lote 467). O mestre liga no portal, e o cenário em volta vai se corrompendo aos poucos
   enquanto o portal estiver aberto. Cada portal tem a sua:
     infernal     tudo queima: basalto, veias de lava, a água vira lava, espinhos de osso e labaredas
     dimensional  o mapa se quebra em pedaços fora do lugar, com falhas, grade e blocos que flutuam
     vazio        a cor some, o chão vira buraco, abrem-se olhos e saem tentáculos
     espirito     tudo fica pálido, com ondas de luz, lírios vermelhos e fogos-fátuos
     arcano       circuitos dourados, runas e cristais que brotam
   · Mora no portal: p.co = { n (o raio, em quadrados), v ('0' parada, '1' devagar, '2' normal, '3' rápido, 'x' curando), k (troca a cada gravação), re (lote 476: 1 = regressando, na mesma velocidade) }.
   · Em combate cresce por rodada; fora dele, pelo relógio. O mestre grava o raio de 20 em 20 segundos (uma gravação pequena); entre
     uma e outra, cada aparelho faz crescer sozinho, sem comparar relógios.
   · O desenho: um quadro guardado por portal, do tamanho da cena; a cada passo só o anel novo é pintado, trocando as cores do próprio mapa.
   --------------------------------------------------------------- */
const Contagio = (() => {
  const POR_SEG = { 1: 0.05, 2: 0.13, 3: 0.4 }, POR_ROD = { 1: 1, 2: 2, 3: 4 }, VEL = [['1', 'Devagar'], ['2', 'Normal'], ['3', 'Rápido'], ['0', 'Parada']], PASSO = 20000;
  const NOME = { infernal: 'Tudo queima', dimensional: 'O espaço se quebra', vazio: 'O vazio engole', espirito: 'O outro mundo invade', arcano: 'A magia toma conta' }, COND = { infernal: 'fogo', dimensional: 'confuso', vazio: 'medo', espirito: 'enfeiticado', arcano: 'silencio' };
  const limpa = v => (v && typeof v === 'object' && isFinite(v.n) ? { n: Math.round(clamp(Number(v.n) || 0, 0, 200) * 100) / 100, v: /^[0123x]$/.test(String(v.v)) ? String(v.v) : '2', k: String(v.k || '').slice(0, 12), ...(v.re ? { re: 1 } : {}) } : null);
  const luta = sc => !!(sc.turn && sc.turn.on), chave = () => uid('k').slice(-8);
  // até onde ela pode ir: o canto mais longe
  const maximo = (p, sc) => { const c = sc.cell, W = sc.cols * c, H = sc.rows * c; return Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(q => Math.hypot(q[0] - p.x, q[1] - p.y))) / c + 4; };
  const vistos = new Map();      // de cada gravação, quando este aparelho a viu
  function desde(p) { const k = p.id + ':' + p.co.k; if (!vistos.has(k)) { if (vistos.size > 120) vistos.clear(); vistos.set(k, performance.now()); } return performance.now() - vistos.get(k); }
  // onde ela está agora
  function alvo(p, sc) { const co = p.co, d = desde(p); if (co.v === 'x') return Math.max(0, co.n * (1 - d / 5000)); return clamp(co.n + (co.re ? -1 : 1) * (luta(sc) || !POR_SEG[co.v] ? 0 : POR_SEG[co.v] * Math.min(d, PASSO * 1.3) / 1000), 0, maximo(p, sc)); }

  /* ---------------- o mestre ---------------- */
  const grava = (rot, id, co, mudo) => { const l = (Store.scene().por || []).map(p => (p.id === id ? Object.assign({}, p, { co: co ? limpa(Object.assign({}, p.co, co, { k: chave() })) : undefined }) : p)), v = { por: Portais.limpa(l) }; if (mudo) Store.remote({ t: 'scn', p: v }); else Store.tx(rot, () => Store.scn(v)); };
  const de = id => (Store.scene().por || []).find(p => p.id === id);
  function ligar(id, v) { const p = de(id); if (!p || !isGM()) return; grava('Corrupção crescente', id, { n: p.co ? alvo(p, Store.scene()) : p.r * 0.8, v: v || '2' }); if (!p.co && p.mj !== 0) { GolpeEsp.manda({ g: 'porpuxa', a: '', al: p.j, c: PORTAIS[p.j][1], c2: PORTAIS[p.j][3], r: p.r, ms: 1000, pts: [[p.x, p.y]], bat: [[0, 'som'], [500, 'treme']] }); } }
  // regressou até o portal: a terra está limpa. O portal continua (se já tinha fechado, sai da cena)
  function acabou(p, mudo) { if (p.fe) { const v = { por: Portais.limpa(Store.scene().por.filter(z => z.id !== p.id)) }; if (mudo) Store.remote({ t: 'scn', p: v }); else Store.tx('A terra está limpa', () => Store.scn(v)); } else grava('A terra está limpa', p.id, null, mudo); }
  function regressar(id) { const p = de(id); if (!p || !p.co || !isGM()) return; const re = p.co.re ? 0 : 1; grava(re ? 'A corrupção regressa' : 'A corrupção volta a avançar', id, { n: alvo(p, Store.scene()), re, v: /^[123]$/.test(p.co.v) ? p.co.v : '2' }); }
  const cresce = (id, q) => { const p = de(id), sc = Store.scene(); if (p && p.co && alvo(p, sc) + q <= 0) return acabou(p); if (p && p.co) grava(q < 0 ? 'A corrupção recua' : 'A corrupção avança', id, { n: Math.min(maximo(p, sc), alvo(p, sc) + q), v: p.co.v === 'x' ? '0' : p.co.v }); };
  function curar(id) { const p = de(id); if (!p || !p.co) return; grava('Curar a terra', id, { n: alvo(p, Store.scene()), v: 'x' }); const c = Store.S.current; setTimeout(() => { if (Store.S.current !== c) return; const q = de(id); if (!q || !q.co || q.co.v !== 'x') return; if (q.fe) Store.remote({ t: 'scn', p: { por: Portais.limpa(Store.scene().por.filter(z => z.id !== id)) } }); else grava('', id, null, true); }, 5200); }
  function naRodada() { const sc = Store.scene(); if (!isGM() || !sc.por) return; for (const p of sc.por) if (p.co && POR_ROD[p.co.v]) { const n = p.co.n + (p.co.re ? -1 : 1) * POR_ROD[p.co.v]; if (n <= 0) acabou(p, true); else grava('A corrupção avança', p.id, { n: Math.min(maximo(p, sc), n) }, true); } }
  // fora do combate: de 20 em 20 segundos o raio fica gravado (quem entrar agora vê no tamanho certo)
  setInterval(() => { try { const sc = Store.scene(); if (!isGM() || !sc || !sc.por || luta(sc) || Store.inTx()) return; const M = p => maximo(p, sc); for (const p of sc.por) if (p.co && p.co.re && POR_SEG[p.co.v] && alvo(p, sc) <= 0) acabou(p, true); else if (p.co && POR_SEG[p.co.v] && (p.co.re || p.co.n < M(p) - 0.01) && desde(p) >= PASSO) grava('', p.id, { n: alvo(p, sc) }, true); } catch (e) { /* segue */ } }, 1000);
  // quem está em cima dela
  const nela = id => { const p = de(id), sc = Store.scene(); if (!p || !p.co) return []; const R = alvo(p, sc) - 0.6; return sc.tokens.filter(t => { if (t.prop || t.hidden) return false; const [x, y] = tokC(t, sc); return dist(p, x / sc.cell, y / sc.cell, sc.cell) <= R; }); };
  function pega(id) { const p = de(id), l = nela(id); if (!p) return; if (!l.length) return UI.toast('Ninguém está na corrupção.', { key: 'por' }); const n = 'Corrupção: ' + NOME[p.j].toLowerCase(); Previa.pede({ nome: n, de: '', ids: l.map(t => t.id), cancela: () => {}, ok: r => { Previa.desvia(r.fora, [p.x, p.y], 0); GolpeEsp.kit.leva(n, '', 2, l.filter(t => !r.fora.includes(t.id)), null, COND[p.j], { org: [p.x, p.y], jv: 1 }); } }); }
  function linha(p, bt) {
    if (!p.co) return null; const x = p.co.v === 'x', sg = (v, n) => h('button', { type: 'button', class: 'emp-p' + (p.co.v === v ? ' on' : ''), 'data-cv': v, 'aria-pressed': p.co.v === v ? 'true' : 'false', text: n, onclick: () => ligar(p.id, v) });
    return h('div', { class: 'ge-bs', id: 'co-linha' }, h('span', { class: 'ge-rot', text: x ? 'A terra está se curando…' : p.co.re ? 'Regressando' : NOME[p.j] }), ...(x ? [] : [...VEL.map(([v, n]) => sg(v, n)), bt('co-volta', p.co.re ? 'Avançar' : 'Regressar', () => regressar(p.id), 'prim'), bt('co-menos', '−3', () => cresce(p.id, -3)), bt('co-mais', '+3', () => cresce(p.id, 3)), bt('co-pega', 'Quem está nela', () => pega(p.id)), bt('co-cura', 'Curar', () => curar(p.id), 'fraco')]));
  }

  /* ---------------- a forma: a distância com braços e reentrâncias, igual em todos os aparelhos ---------------- */
  const h2 = (x, y, s) => { let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const ruido = (x, y, s) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), p = h2(X, Y, s), q = h2(X + 1, Y, s), r = h2(X, Y + 1, s), t = h2(X + 1, Y + 1, s); return p + (q - p) * a + (r - p) * b + (p - q - r + t) * a * b; };
  const sem = p => { const c = p.ox || p.oy ? Store.scene().cell : 0; return (Math.round(p.x - (p.ox || 0) * c) * 7 + Math.round(p.y - (p.oy || 0) * c) * 13) % 9973; };      // (lote 477) ox, oy: quantos quadrados o mapa andou ao ser expandido
  // x, y em quadrados; o resultado também: ela chega ali quando o raio passa disto
  function dist(p, x, y, c) { const dx = x - p.x / c, dy = y - p.y / c, s = sem(p); let d = Math.hypot(dx, dy); if (p.f === 'fenda') { const ca = Math.cos(p.an), sa = Math.sin(p.an), u = clamp(dx * ca + dy * sa, -p.r, p.r); d = Math.hypot(dx - ca * u, dy - sa * u); } x -= p.ox || 0; y -= p.oy || 0; const m = Math.min(1, d / 4), v = Math.abs(ruido(x * 0.42, y * 0.42, s) - 0.5) * 2; return d + m * ((v - 0.42) * 4.4 + (ruido(x * 1.3, y * 1.3, s + 5) - 0.5) * 1.3); }

  /* ---------------- o quadro ---------------- */
  const hx = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)], R = l => l.map(hx), BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const T = {
    infernal: { ramp: R(['#0b0506', '#1a0a0b', '#2c1112', '#421a18', '#5e2620', '#7e3a2a', '#a05a3a']), beira: R(['#ff6a1a', '#ffd35a', '#c8300c']), liq: R(['#8a1a08', '#c8300c', '#ff6a1a', '#ffb03a']) },
    dimensional: { ramp: R(['#070518', '#110d30', '#1e1750', '#302578', '#4a3aa6', '#6f5cd0', '#a896f0']), beira: R(['#3ae8ff', '#ffffff', '#ff3ad8']), liq: R(['#0c3a6a', '#1a6aa8', '#3ae8ff', '#c8fbff']) },
    vazio: { ramp: R(['#020204', '#07070b', '#0e0e14', '#18181f', '#25252e', '#383842', '#54545f']), beira: R(['#5a2ab0', '#000004', '#a06aff']), liq: R(['#000002', '#04030a', '#0a0716', '#1c1030']) },
    espirito: { ramp: R(['#1c3a56', '#2f5878', '#4d7f9c', '#74a6be', '#a0c8d8', '#cbe4ee', '#f0fafd']), beira: R(['#ffffff', '#a8dcff', '#6ab4e8']), liq: R(['#7ac0e8', '#a8dcff', '#d8f2ff', '#ffffff']) },
    arcano: { ramp: R(['#100a24', '#1d1440', '#302260', '#4a3684', '#6c52a4', '#9678c0', '#ccb4dc']), beira: R(['#ffc23a', '#fff0b0', '#a8741a']), liq: R(['#5a2a9a', '#8a4ad8', '#c89aff', '#fff0b0']) },
  };
  const quadros = new Map();
  function base(sc, k) {      // o mapa, no tamanho do quadro (sem mapa em pixel: só o ruído)
    const W = sc.cols * k, H = sc.rows * k; let cv = null; try { cv = sc.px ? PixelMapa.canvasDe(sc) : null; } catch (e) { cv = null; } if (!cv) return null;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; x.drawImage(cv, 0, 0, cv.width, cv.height, 0, 0, W, H); try { return x.getImageData(0, 0, W, H).data; } catch (e) { return null; }
  }
  function quadro(p, sc) {
    const k = sc.cols * sc.rows > 2600 ? 8 : 16, ch = [sc.id, p.j, p.x, p.y, p.r, p.an, sc.cols, sc.rows, sc.px && sc.px.n].join('|'); let q = quadros.get(p.id); if (q && q.ch === ch) return q;
    const cv = document.createElement('canvas'); cv.width = sc.cols * k; cv.height = sc.rows * k; q = { ch, k, cv, x: cv.getContext('2d'), base: base(sc, k), r: 0, bro: brotos(p, sc), visto: 0 }; if (quadros.size > 8) quadros.clear(); quadros.set(p.id, q); return q;
  }
  // um pedaço: os pontos com a distância entre r0 e r1
  const BR = 0.45;
  function pinta(q, p, sc, r0, r1) {
    const { k, x: g, base: bs } = q, c = sc.cell, W = q.cv.width, H = q.cv.height, cx = p.x / c * k, cy = p.y / c * k, fora = (r1 + 3.2 + (p.f === 'fenda' ? p.r : 0)) * k, X0 = clamp(Math.floor(cx - fora), 0, W), Y0 = clamp(Math.floor(cy - fora), 0, H), X1 = clamp(Math.ceil(cx + fora), 0, W), Y1 = clamp(Math.ceil(cy + fora), 0, H), w = X1 - X0, hh = Y1 - Y0; if (w < 1 || hh < 1) return;
    const im = g.getImageData(X0, Y0, w, hh), o = im.data, t = T[p.j], s = sem(p), fenda = p.f === 'fenda', a2 = Math.max(0, r0 - 3.4 - BR), P2 = 16 / k, vaz = p.j, E = { s, k, bs, W, p, c, px: p.x / c - (p.ox || 0), py: p.y / c - (p.oy || 0) }, oX = p.ox || 0, oY = p.oy || 0;
    for (let yy = 0; yy < hh; yy++) for (let xx = 0; xx < w; xx++) {
      const X = X0 + xx, Y = Y0 + yy, i = (yy * w + xx) * 4, dq = Math.hypot(X - cx, Y - cy) / k; if (!fenda && (dq < a2 || dq > r1 + 3.2)) continue;
      let sx = (X + 0.5) / k, sy = (Y + 0.5) / k; const d = dist(p, sx, sy, c); if (d > r1 || d < r0 - BR - 0.02) continue;
      if (q.out && q.out.some(u => dist(u[0], sx, sy, c) < u[1] - (r1 - d))) { o[i + 3] = 0; continue; }      // (lote 469) ali a outra corrupção chegou antes
      sx -= oX; sy -= oY; const by = BAY[(Y * P2 & 3) * 4 + (X * P2 & 3)] / 16, borda = r1 - d < BR; if (borda) { const z = t.beira[by < 0.4 ? 0 : by < 0.62 ? 1 : 2]; if (vaz === 'vazio' ? r1 - d < BR * by * 1.6 : r1 - d < BR * by) { if (o[i + 3] && r1 - d < BR * 0.3) continue; } o[i] = z[0]; o[i + 1] = z[1]; o[i + 2] = z[2]; o[i + 3] = 255; continue; }
      let bx = X, by2 = Y; const qx = Math.floor(sx / 2), qy = Math.floor(sy / 2), hb = h2(qx, qy, s + 3);
      if (t.fonte) { const f = t.fonte(X, Y, sx, sy, s, k); bx = clamp(f[0], 0, W - 1); by2 = clamp(f[1], 0, H - 1); }
      if (vaz === 'dimensional' && hb > 0.45) { bx = clamp(X + Math.round((h2(qx, qy, s + 7) - 0.5) * 3 * k), 0, W - 1); by2 = clamp(Y + Math.round((h2(qx, qy, s + 8) - 0.5) * 3 * k), 0, H - 1); }
      const j = (by2 * W + bx) * 4, r = bs ? bs[j] : 90 + ruido(sx * 2, sy * 2, s) * 70, v = bs ? bs[j + 1] : r, b = bs ? bs[j + 2] : r, L = (r * 0.3 + v * 0.59 + b * 0.11) / 255, liq = bs && b > r + 26 && b > v + 6; let z;
      if (liq) { const n = ruido(sx * 1.1 + 40, sy * 2.2, s + 11) * 4 + by * 0.9; z = t.liq[clamp(Math.floor(n), 0, 3)]; }
      else z = t.ramp[clamp(Math.floor(Math.pow(L, 0.85) * 7.6 + (by - 0.5) * 0.95), 0, 6)];
      const n1 = ruido(sx * 0.62, sy * 0.62, s + 21), n2 = ruido(sx * 1.7, sy * 1.7, s + 23), veia = Math.abs(n1 + (n2 - 0.5) * 0.18 - 0.5);
      if (vaz === 'infernal' && !liq) { if (veia < 0.012) z = [255, 224, 138]; else if (veia < 0.03) z = [255, 122, 26]; else if (veia < 0.05) z = [160, 34, 12]; else if (veia < 0.066) z = [8, 3, 4]; else if (Math.abs(n2 - 0.5) < 0.022) z = [10, 4, 5]; }
      else if (vaz === 'dimensional') { const fx = sx - qx * 2, fy = sy - qy * 2, e = 1.01 / 16; if (hb > 0.45 && (fx < e || fy < e)) z = by < 0.5 ? [58, 232, 255] : [255, 58, 216]; else if (hb > 0.45 && (fx < e * 2.4 || fy < e * 2.4)) z = [6, 4, 20]; else if (h2(Math.floor(sy * 16), qx, s + 9) > 0.975 && h2(qx, qy, s + 2) > 0.5) z = [184, 250, 255]; else if (hb > 0.9) z = h2(X, Y, s) > 0.985 ? [255, 255, 255] : [5, 3, 16]; }
      else if (vaz === 'vazio') { const bu = n1 * 0.75 + n2 * 0.25; if (bu > 0.66) { z = h2(X, Y, s) > 0.991 ? [244, 236, 255] : [0, 0, 3]; } else if (bu > 0.645) z = [122, 74, 216]; else if (bu > 0.62) z = [30, 16, 56]; else if (veia < 0.018) z = [0, 0, 3]; }
      else if (vaz === 'espirito') { const on = (Math.hypot(sx - E.px, sy - E.py) + (n2 - 0.5) * 0.5) % 3; if (on < 0.09) z = [255, 255, 255]; else if (on < 0.2 && by > 0.5) z = [168, 220, 255]; else if (h2(Math.floor(sx * 8), Math.floor(sy * 8), s) > 0.985) z = [255, 196, 222]; }
      else if (vaz === 'arcano') { const gx = Math.floor(sx + 0.5), gy = Math.floor(sy + 0.5), ax = Math.abs(sx - gx), ay = Math.abs(sy - gy), li = 1.01 / 16, m = (ax < li / 1.9 && h2(gx, Math.floor(sy), s) > 0.62) || (ay < li / 1.9 && h2(Math.floor(sx), gy, s + 1) > 0.62), no = ax < li * 2 && ay < li * 2 && h2(gx, gy, s + 4) > 0.7; if (no) z = ax < li && ay < li ? [255, 246, 208] : [255, 194, 58]; else if (m) z = by > 0.3 ? [255, 194, 58] : [168, 116, 26]; }
      if (t.px) { E.X = X; E.Y = Y; E.sx = sx; E.sy = sy; E.L = L; E.by = by; E.n1 = n1; E.n2 = n2; E.veia = veia; E.liq = liq; E.r = r; E.v = v; E.b = b; E.hb = hb; E.z = z; E.j = j; E.d = d; z = t.px(E) || z; }
      o[i] = z[0]; o[i + 1] = z[1]; o[i + 2] = z[2]; o[i + 3] = 255;
    }
    g.putImageData(im, X0, Y0);
  }
  // o recuo: apaga o que ficou para fora do raio
  function apaga(q, p, sc, r) { const { k, x: g } = q, W = q.cv.width, H = q.cv.height, im = g.getImageData(0, 0, W, H), o = im.data, c = sc.cell, s2 = k === 16 ? 2 : 1; for (let Y = 0; Y < H; Y += s2) for (let X = 0; X < W; X += s2) { const i = (Y * W + X) * 4; if (!o[i + 3] || dist(p, (X + s2 / 2) / k, (Y + s2 / 2) / k, c) <= r) continue; for (let a = 0; a < s2; a++) for (let b = 0; b < s2; b++) if (X + b < W && Y + a < H) o[((Y + a) * W + X + b) * 4 + 3] = 0; } g.putImageData(im, 0, 0); }

  /* ---------------- o que brota em cima dela ---------------- */
  function brotos(p, sc) { const out = [], s = sem(p), c = sc.cell, den = { infernal: 0.13, dimensional: 0.1, vazio: 0.09, espirito: 0.2, arcano: 0.11 }[p.j] || T[p.j].den; for (let y = 0; y < sc.rows; y++) for (let x = 0; x < sc.cols; x++) { const xo = x - (p.ox || 0), yo = y - (p.oy || 0); if (h2(xo, yo, s + 31) >= den) continue; const X = x + 0.25 + h2(xo, yo, s + 32) * 0.5, Y = y + 0.4 + h2(xo, yo, s + 33) * 0.5, d = dist(p, X, Y, c); if (d > p.r + 0.6) out.push([X * c, Y * c, d, h2(xo, yo, s + 34), h2(xo, yo, s + 35)]); } return out.sort((a, b) => a[1] - b[1]).slice(0, 900); }
  const G = GolpeArte, { h1, quad, disco, anel } = G;
  const poli = (x, l, cor) => { x.globalAlpha = 1; x.fillStyle = cor; x.beginPath(); l.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill(); }, risco = (x, a, b, c, d, w, cor) => { x.globalAlpha = 1; x.strokeStyle = cor; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); };
  // (X, Y) o pé; g de 0 a 1 o quanto já nasceu; a e b, o acaso de cada um
  const BROTO = {
    infernal(x, X, Y, c, g, a, b, t) {
      if (a < 0.55) { const n = 2 + Math.floor(b * 3); for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * c * 0.2, H = c * (0.5 + h1(i, b * 40) * 0.75) * g, w = c * 0.12, k = u * 0.55; poli(x, [[X + u - w - c * 0.04, Y + c * 0.03], [X + u + k, Y - H - c * 0.07], [X + u + w + c * 0.04, Y + c * 0.03]], '#140608'); poli(x, [[X + u - w, Y], [X + u + k, Y - H], [X + u, Y]], b > 0.5 ? '#e8d8c0' : '#5a3034'); poli(x, [[X + u, Y], [X + u + k, Y - H], [X + u + w, Y]], b > 0.5 ? '#a08a70' : '#2a1418'); } return; }
      for (let i = 0; i < 9; i++) { const z = (t * (0.9 + h1(i, 3) * 0.6) + h1(i, a * 30)) % 1; quad(x, X + (h1(i, b * 20) - 0.5) * c * 0.4 * (1 - z), Y - z * c * (0.6 + b * 0.5) * g, c * 0.2 * (1.15 - z) * g, z < 0.3 ? '#ffe08a' : z < 0.65 ? '#ff7a1a' : '#a01c0a', 1); }
    },
    dimensional(x, X, Y, c, g, a, b, t) { const s = c * (0.22 + a * 0.3) * g, al = c * (0.35 + b * 0.8) * g + Math.sin(t * 1.4 + a * 9) * c * 0.1, y = Y - al; quad(x, X, Y, s * 1.3, 'rgba(4,2,16,0.6)', 1); poli(x, [[X, y - s], [X + s, y - s * 0.5], [X, y], [X - s, y - s * 0.5]], '#a8f0ff'); poli(x, [[X - s, y - s * 0.5], [X, y], [X, y + s * 0.9], [X - s, y + s * 0.4]], '#3a2c8c'); poli(x, [[X + s, y - s * 0.5], [X, y], [X, y + s * 0.9], [X + s, y + s * 0.4]], '#1c1450'); if (Math.floor(t * 5 + a * 20) % 9 === 0) { quad(x, X + c * 0.18, y, s * 0.9, '#ff3ad8', 0.8); quad(x, X - c * 0.18, y, s * 0.9, '#3ae8ff', 0.8); } },
    vazio(x, X, Y, c, g, a, b, t) {
      if (a < 0.45) { const ab = Math.sin(t * 0.8 + b * 30) > -0.86 ? 1 : 0.12, r = c * (0.2 + b * 0.17) * g; x.globalAlpha = 1; for (const [k, cor] of [[1.35, '#000004'], [1, '#f4ecff']]) { x.fillStyle = cor; x.beginPath(); x.ellipse(X, Y - c * 0.1, r * 1.5 * (k > 1 ? 1.15 : 1), Math.max(c * 0.02, r * k * ab), 0, 0, TAU); x.fill(); } if (ab === 1) { const m = Math.sin(t * 0.5 + a * 40) * r * 0.45; disco(x, X + m, Y - c * 0.1, r * 0.62, '#8a4ae8', 1); disco(x, X + m, Y - c * 0.1, r * 0.3, '#000004', 1); } return; }
      const N = 7; let px = X, py = Y, an = -Math.PI / 2; for (let i = 0; i < N; i++) { an += Math.sin(t * 1.3 + i * 0.8 + a * 20) * 0.2 + (b - 0.5) * 0.22; const L = c * 0.17 * g, qx = px + Math.cos(an) * L, qy = py + Math.sin(an) * L, w = c * 0.24 * (1 - i / N * 0.85) * g; risco(x, px, py, qx, qy, w * 1.35, '#3a1c70'); risco(x, px, py, qx, qy, w, '#06030e'); px = qx; py = qy; } quad(x, px, py, c * 0.08, '#c8a0ff', g);
    },
    espirito(x, X, Y, c, g, a, b, t) {
      if (a < 0.72) { const v = Math.sin(t * 1.2 + b * 20) * c * 0.04, H = c * (0.4 + b * 0.25) * g, y = Y - H; risco(x, X, Y, X + v, y, c * 0.06, '#2f6a5a'); for (let i = 0; i < 7; i++) { const q = -Math.PI * (i / 6), r = c * 0.24 * g; risco(x, X + v, y, X + v + Math.cos(q) * r, y + Math.sin(q) * r * 0.8, c * 0.055, i % 2 ? '#ff4a5a' : '#c8182c'); quad(x, X + v + Math.cos(q) * r, y + Math.sin(q) * r * 0.8 - c * 0.03, c * 0.06, '#ffb0b8', 1); } quad(x, X + v, y, c * 0.08, '#ffe08a', 1); return; }
      const y = Y - c * (0.4 + Math.sin(t * 1.1 + a * 30) * 0.14) * g, X2 = X + Math.sin(t * 0.7 + b * 20) * c * 0.2; quad(x, X2, Y, c * 0.2, 'rgba(255,255,255,0.35)', 1); for (let i = 0; i < 5; i++) quad(x, X2 + Math.sin(t * 6 + i) * c * 0.04, y - i * c * 0.1, c * (0.28 - i * 0.05) * g, i < 1 ? '#3a8ad8' : i < 3 ? '#8cd0ff' : '#ffffff', 1);
    },
    arcano(x, X, Y, c, g, a, b, t) {
      if (a < 0.68) { const n = 2 + Math.floor(b * 3), br = Math.sin(t * 2 + a * 20); for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * c * 0.2, H = c * (0.45 + h1(i, a * 40) * 0.7) * g, w = c * 0.11, k = u * 0.5, q = H * 0.72; poli(x, [[X + u - w * 1.4, Y + c * 0.03], [X + u + k - w * 1.4, Y - q], [X + u + k, Y - H - c * 0.06], [X + u + k + w * 1.4, Y - q], [X + u + w * 1.4, Y + c * 0.03]], '#140a28'); poli(x, [[X + u - w, Y], [X + u + k - w, Y - q], [X + u + k, Y - H], [X + u, Y]], i % 2 ? '#fff0b0' : '#d8a8ff'); poli(x, [[X + u, Y], [X + u + k, Y - H], [X + u + k + w, Y - q], [X + u + w, Y]], i % 2 ? '#c8902a' : '#7a3ac8'); } if (br > 0.9) { quad(x, X, Y - c * 0.6 * g, c * 0.09, '#ffffff', 1); quad(x, X, Y - c * 0.6 * g, c * 0.24, '#ffffff', 0.3); } return; }
      const r = c * 0.36 * g, y = Y - c * 0.1; anel(x, X, y, r, c * 0.06, '#ffc23a', 1); for (let i = 0; i < 3; i++) { const q = i / 3 * TAU + t * 0.6, q2 = q + TAU / 3; risco(x, X + Math.cos(q) * r, y + Math.sin(q) * r, X + Math.cos(q2) * r, y + Math.sin(q2) * r, c * 0.05, '#fff0b0'); }
    },
  };
  // o que sobe da terra corrompida, na tela
  const AR = { infernal: ['#ffe08a', '#ff6a1a', '#6a1a0c', -1.7], dimensional: ['#ffffff', '#3ae8ff', '#ff3ad8', -0.8], vazio: ['#8a5ad8', '#2c1650', '#000004', -0.7], espirito: ['#ffffff', '#a8dcff', '#ffc4de', -0.6], arcano: ['#fff0b0', '#ffc23a', '#c89aff', -1.1] };

  function desenhar(x, sc, c, t) {
    const calmo = G.calmo(); for (const p of sc.por) {
      if (!p.co) { quadros.delete(p.id); continue; } const q = quadro(p, sc), al = alvo(p, sc), n = performance.now(), dt = q.visto ? Math.min(0.2, (n - q.visto) / 1000) : 0; q.visto = n;
      // chega macio no raio de agora (o primeiro quadro já nasce no tamanho certo)
      if (q.m == null) q.m = desde(p) < 400 && al < p.r + 1 ? 0 : al; else q.m += (al - q.m) * Math.min(1, dt * (al < q.m ? 6 : 1.6)); const alvoM = Math.abs(al - q.m) < 0.02 ? al : q.m;
      { const l = sc.por.filter(o => o !== p && o.co).map(o => [o, (quadros.get(o.id) || {}).m || alvo(o, sc)]).filter(o => Math.hypot(o[0].x - p.x, o[0].y - p.y) < (o[1] + alvoM + 6 + (p.f === 'fenda' ? p.r : 0) + (o[0].f === 'fenda' ? o[0].r : 0)) * c); q.out = l.length ? l : null; }
      if (alvoM - q.r >= (sc.cols * sc.rows > 2600 ? 0.3 : 0.18) || (alvoM > q.r && alvoM === al && al - q.r > 0.01 && p.co.v === '0')) { pinta(q, p, sc, q.r, alvoM); q.r = alvoM; } else if (q.r - alvoM > 0.35 || (alvoM <= 0.02 && q.r > 0)) { apaga(q, p, sc, alvoM); q.r = alvoM; }
      if (q.r <= 0) continue; x.globalAlpha = 1; x.imageSmoothingEnabled = false; x.drawImage(q.cv, 0, 0, sc.cols * c, sc.rows * c);
      const v = App.view, st = document.getElementById('stage'), vw = (st ? st.clientWidth : 1400) / v.z, vh = (st ? st.clientHeight : 800) / v.z, tb = calmo ? 1 : t, V = T[p.j]; let k = 0;
      const env = { p, q, sc, c, t: tb, calmo, v, vw, vh, toks: sc.tokens.filter(z => !z.prop && tokShown(z, sc) && dentro(p, q, ...tokC(z, sc).slice(0, 2), c, 0.3)) }; if (V.baixo) try { V.baixo(x, env); } catch (e) { console.warn(e); }
      for (const [X, Y, d, a, b] of q.bro) { if (d > q.r - 0.7 || X < v.x - c || Y < v.y - c || X > v.x + vw + c || Y > v.y + vh + c * 2) continue; if (q.out && q.out.some(o => dist(o[0], X / c, Y / c, c) < o[1] - (q.r - d))) continue; if (++k > (V.max || 260)) break; const g = Math.min(1, (q.r - 0.7 - d) / 1.4), g2 = g < 0.8 ? g * 1.35 : 1.08 - (g - 0.8) * 0.4; BROTO[p.j](x, X, Y, c, g2, a, b, tb, env); }
      if (V.vivo) try { V.vivo(x, env); } catch (e) { console.warn(e); }
      const [c1, c2, c3, sobe] = AR[p.j]; if (!calmo) for (let i = 0; i < 46; i++) { const z = (t * (0.18 + h1(i, 2) * 0.22) + h1(i, 4)) % 1, f = Math.floor(t * (0.18 + h1(i, 2) * 0.22) + h1(i, 4)), X = v.x + h1(i + f * 3, 6) * vw, Y = v.y + h1(i, 8 + f) * vh; if (Math.hypot(X - p.x, Y - p.y) > (q.r - 0.5) * c) continue; quad(x, X + Math.sin(z * 6 + i) * c * 0.2 + z * (V.lado || 0) * c, Y + z * sobe * c, c * 0.13 * (1.15 - z), z < 0.35 ? c1 : z < 0.7 ? c2 : c3, 1); }
    }
  }
  // (lote 469) onde (x, y), em pontos do mapa, já é desta corrupção
  function dentro(p, q, x, y, c, f) { const d = dist(p, x / c, y / c, c); return d < q.r - (f || 0) && !(q.out && q.out.some(o => dist(o[0], x / c, y / c, c) < o[1] - (q.r - d))); }
  const esperando = sc => !!(sc && sc.por && sc.por.some(p => p.co));
  return { NOME, limpa, regressar, ligar, cresce, curar, naRodada, nela, pega, linha, alvo, maximo, desenhar, esperando, dist, dentro, quadros, reg: { T, NOME, COND, AR, BROTO, R, hx, h2, ruido, poli, risco } };
})();
