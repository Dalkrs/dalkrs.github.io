/* ---------------------------------------------------------------
   10i9r. A LUZ NO AR (lote 487, Dalmo 26/12) e a POEIRA dos golpes.
   A luz só ganha corpo quando há algo no ar para ela acender: neblina, poeira, fumaça ou escuro. De dia, com o ar limpo, nada muda.
   · Numa tela pequena (8 pontos por quadrado, só do pedaço que está à vista) entram as fontes: as luzes (cortadas pelas paredes e pelos
     tokens: é o corte que faz o feixe), o sol e a lua (janelas e copas), a lanterna de facho e a magia (portais, domínios, golpes, efeitos).
   · Depois, essa luz é multiplicada pelo que há no ar (o clima, o escuro, as nuvens de fumaça e a poeira dos golpes), que anda devagar.
   · O resultado vira poucos tons em pontilhado e cai no mapa sem suavizar. Fica por baixo da névoa: não conta nada que o jogador não veja.
   · Cada aparelho escolhe a força (menu ⋯): 0 desligado, 1 discreto, 2 dramático; a poeira tem a chave dela. A cena pode mandar (sc.ar).
   --------------------------------------------------------------- */
// a lanterna de facho: light.cone (o ângulo) e light.dir (o lado de começo). O facho vira para onde o token anda.
const Facho = (() => {
  const mem = new Map();
  function dir(t) { const L = t.light, d0 = rad(L.dir || 0), m = mem.get(t.id); if (!m) { if (mem.size > 300) mem.clear(); mem.set(t.id, { x: t.x, y: t.y, d: d0, ld: L.dir || 0 }); return d0; } if (m.ld !== (L.dir || 0)) { m.ld = L.dir || 0; m.d = d0; } const dx = t.x - m.x, dy = t.y - m.y; if (Math.hypot(dx, dy) > 4) { m.d = Math.atan2(dy, dx); m.x = t.x; m.y = t.y; } return m.d; }
  const de = t => (t.light && t.light.cone ? { a: rad(t.light.cone), d: dir(t) } : null);
  // o caminho da fatia, para recortar; e se um ponto está nela
  const fatia = (g, x, y, r, f) => { g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, f.d - f.a / 2, f.d + f.a / 2); g.closePath(); };
  const tem = (f, dx, dy) => { let k = Math.atan2(dy, dx) - f.d; k = Math.atan2(Math.sin(k), Math.cos(k)); return Math.abs(k) <= f.a / 2; };
  return { de, fatia, tem };
})();

const Poeira = (() => {
  const CHAVE = 'tinycats:poeira', nuvens = [], VIDA = 9000, h1 = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  let ligada = true; try { ligada = localStorage.getItem(CHAVE) !== '0'; } catch (e) { /* sem armazenamento */ }
  const liga = v => { ligada = !!v; if (!v) nuvens.length = 0; try { localStorage.setItem(CHAVE, v ? '1' : '0'); } catch (e) { /* segue */ } Render.request(); };
  // a cor do que sobe: a do chão daquele lugar
  const COR = { n: ['#f4f8ff', '#c8d6e8'], I: ['#eaf6ff', '#b0d0e8'], d: ['#ecd49a', '#c09c5c'], a: ['#d8ecf8', '#88b4d0'] }, TERRA = ['#c8b48e', '#8a7452'], PEDRA = ['#c4c0b8', '#827e78'];
  function corEm(sc, x, y) { try { const cv = sc.px && PixelMapa.canvasDe(sc), f = cv && cv._fx; if (f && f.lab) { const i = Math.floor(x / (sc.cols * sc.cell) * f.PW), j = Math.floor(y / (sc.rows * sc.cell) * f.PH), c = String.fromCharCode(f.lab[j * f.PW + i] || 0); return COR[c] || (/[pPkKcCrR]/.test(c) ? PEDRA : TERRA); } } catch (e) { /* o chão de sempre */ } return TERRA; }
  function sobe(x, y, r, cor) { const sc = Store.scene(); if (!ligada || !App.anim || !sc) return; if (nuvens.length >= 14) nuvens.shift(); nuvens.push({ cena: sc.id, x, y, r: clamp(r, sc.cell * 0.6, sc.cell * 9), t0: performance.now(), c: cor || corEm(sc, x, y), sd: Math.random() * 90 }); Render.request(); }
  const vivas = sc => { const n = performance.now(); for (let i = nuvens.length - 1; i >= 0; i--) if (n - nuvens[i].t0 > VIDA || nuvens[i].cena !== sc.id) nuvens.splice(i, 1); return nuvens; };
  // [força, raio] de uma nuvem agora: sobe depressa, fica no ar, some devagar
  const agora = q => { const u = clamp((performance.now() - q.t0) / VIDA, 0, 1); return [Math.min(1, u * 14) * Math.pow(1 - u, 1.3), q.r * (0.7 + 0.9 * (1 - Math.pow(1 - Math.min(1, u * 2.2), 3)))]; };
  /* quem levanta poeira: a marca nova de cratera e parentes, e o que caiu do cenário (casa, árvore, ponte). Cada aparelho faz a sua: nada é mandado. */
  const LEVANTA = { cratera: 1, explosao: 1, erguido: 0.9, fenda: 0.8, raspao: 0.7, raio: 0.6, corte: 0.45 };
  function vigia(e) {
    const sc = Store.scene(); if (!sc || !e || e.undo || !Array.isArray(e.ops)) return; const c = sc.cell;
    for (const op of e.ops) {
      const novo = op.t === 'add' && op.c === 'shapes' ? op.v : op.t === 'upd' && op.c === 'shapes' ? op.p : null; if (!novo) continue; const s = op.t === 'add' ? novo : Store.get('shapes', op.id); if (!s || s.k !== 'marca' || s.pin) continue;
      if (op.t === 'add' && LEVANTA[s.m]) sobe(s.x + s.w / 2, s.y + s.h / 2, Math.max(s.w, s.h) / 2 * LEVANTA[s.m]);
      if (s.m === 'cenario' && Array.isArray(novo.rem)) { const inv = (e.inv || []).find(q => q && q.id === s.id && q.p && q.p.rem), ja = inv ? inv.p.rem.length : 0; for (const o of novo.rem.slice(ja, ja + 5)) if (o[0] === 'T') sobe(o[1] * c, o[2] * c, (o[3] || 1) * c * 1.1); else if (num(o[1]) && num(o[3])) sobe((o[1] + o[3]) / 2 * c, (o[2] + (num(o[4]) ? o[4] : o[2])) / 2 * c, Math.max(1.5, Math.hypot(o[3] - o[1], (num(o[4]) ? o[4] : o[2]) - o[2]) / 2) * c, PEDRA); }
    }
  }
  const num = v => typeof v === 'number' && isFinite(v);
  Store.on('commit', vigia); Store.on('scene', (id, a) => { if (a) vigia(a); });
  return { sobe, liga, ligada: () => ligada, vivas, agora, h1, VIDA, ativo: () => { const sc = Store.scene(); return !!sc && vivas(sc).length > 0; } };
})();

const Volume = (() => {
  const CHAVE = 'tinycats:luz-no-ar', TN = 128; let nivel = 1, dens = 8, lento = 0; try { const v = localStorage.getItem(CHAVE); if (v != null) nivel = clamp(Number(v) || 0, 0, 2); } catch (e) { /* sem armazenamento */ }
  const poe = v => { nivel = clamp(v, 0, 2); dens = 8; lento = 0; try { localStorage.setItem(CHAVE, String(nivel)); } catch (e) { /* segue */ } Render.request(); };
  const FUMACA = /n[ée]voa|neblina|fuma|poeira|g[áa]s\b|nuvem|vapor|esporos|cinza/i, ARES = { neblina: 1, nevoaRasteira: 0.85, poeira: 0.8, areia: 1, cinzas: 0.75, nevasca: 0.6, tempestade: 0.45 };
  // quanto há no ar da cena inteira, de 0 a 1
  function noAr(sc) { if (sc.ar === 'nunca') return 0; const w = sc.weather || {}, a = (ARES[w.k] || 0) * (0.55 + 0.45 * clamp(w.pow || 0.6, 0.2, 1)), b = sc.light === 'escuro' ? 0.5 : sc.light === 'penumbra' || sc.tone === 'noite' || sc.tone === 'breu' ? 0.38 : 0; return Math.max(a, b, sc.ar === 'sempre' ? 0.6 : 0); }
  const fumacas = sc => (sc.ar === 'nunca' ? [] : sc.effects.filter(e => FX.P[e.fx] && FUMACA.test(FX.P[e.fx].n) && !e.gm));
  const tem = sc => nivel > 0 && !!sc && App.anim && (noAr(sc) > 0 || fumacas(sc).length > 0 || (sc.ar !== 'nunca' && Poeira.vivas(sc).length > 0));

  /* o ar: manchas que se repetem sem emenda (uma vez só) */
  let ruido = null; function manchas() {
    if (ruido) return ruido; ruido = document.createElement('canvas'); ruido.width = ruido.height = TN; const g = ruido.getContext('2d'), im = g.createImageData(TN, TN), h = (x, y, k) => { const s = Math.sin(((x % k) + k) % k * 12.9898 + ((y % k) + k) % k * 78.233 + k) * 43758.5453; return s - Math.floor(s); }, s = u => u * u * (3 - 2 * u);
    const oit = (x, y, k) => { const X = x / TN * k, Y = y / TN * k, i = Math.floor(X), j = Math.floor(Y), u = s(X - i), v = s(Y - j); return (h(i, j, k) * (1 - u) + h(i + 1, j, k) * u) * (1 - v) + (h(i, j + 1, k) * (1 - u) + h(i + 1, j + 1, k) * u) * v; };
    for (let y = 0; y < TN; y++) for (let x = 0; x < TN; x++) { const v = oit(x, y, 6) * 0.55 + oit(x, y, 13) * 0.3 + oit(x, y, 29) * 0.15; im.data[(y * TN + x) * 4 + 3] = Math.round(255 * clamp((v - 0.22) * 1.75, 0.18, 1)); } g.putImageData(im, 0, 0); return ruido;
  }
  /* o alcance de uma luz, cortado pelas paredes e por quem está na frente (guardado até algo mudar) */
  const cache = new Map();
  function alcance(sc, k, x, y, r, semTokens) {
    const segs = Walls.of(sc).sightAll, corta = []; let sig = Math.round(x) + ',' + Math.round(y) + ',' + Math.round(r);
    if (!semTokens) for (const t of sc.tokens) { if (t.id === k || t.prop || t.hidden || t.esp === 1) continue; const [X, Y, R] = tokC(t, sc), d = Math.hypot(X - x, Y - y); if (d < R * 0.9 || d > r) continue; const nx = -(Y - y) / d * R * 0.72, ny = (X - x) / d * R * 0.72; corta.push(X + nx, Y + ny, X - nx, Y - ny); sig += ';' + Math.round(X) + ',' + Math.round(Y); if (corta.length >= 64) break; }
    const a = cache.get(k); if (a && a.sig === sig && a.segs === segs) return a.p; if (cache.size > 200) cache.clear(); const p = Geo.visPoly(x + 0.31, y + 0.17, corta.length ? Array.from(segs).concat(corta) : segs, x - r, y - r, x + r, y + r); cache.set(k, { sig, segs, p }); return p;
  }
  const caminho = (g, p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) (i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1])); g.closePath(); };
  function bola(g, x, y, r, cor, a, meio) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, hexA(cor, a)); q.addColorStop(0.35, hexA(cor, a * (meio || 0.5))); q.addColorStop(0.75, hexA(cor, a * 0.13)); q.addColorStop(1, hexA(cor, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  // um feixe que nasce em (x, y), com largura w, e vai para o lado d, abrindo e sumindo
  function feixe(g, x, y, d, comp, w, cor, a, abre, macio) { const c = Math.cos(d), s = Math.sin(d), q = g.createLinearGradient(x, y, x + c * comp, y + s * comp), w2 = w * (abre || 1.5); q.addColorStop(0, hexA(cor, macio ? 0 : a)); if (macio) q.addColorStop(0.2, hexA(cor, a)); q.addColorStop(0.5, hexA(cor, a * 0.6)); q.addColorStop(1, hexA(cor, 0)); g.fillStyle = q; g.beginPath(); g.moveTo(x - s * w / 2, y + c * w / 2); g.lineTo(x + s * w / 2, y - c * w / 2); g.lineTo(x + c * comp + s * w2 / 2, y + s * comp - c * w2 / 2); g.lineTo(x + c * comp - s * w2 / 2, y + s * comp + c * w2 / 2); g.closePath(); g.fill(); }
  // raios de magia: fatias que giram devagar em volta do ponto
  function roda(g, x, y, r, cor, cor2, a, t, sd) { const n = 9; for (let i = 0; i < n; i++) { const d = i / n * TAU + t * (i % 2 ? 0.11 : -0.07) + sd, l = 0.09 + 0.07 * Math.sin(t * 0.9 + i * 2.1 + sd), q = g.createRadialGradient(x, y, r * 0.12, x, y, r), k = a * (0.55 + 0.45 * Math.sin(t * 1.3 + i * 1.7)); q.addColorStop(0, hexA(i % 3 ? cor : cor2, k)); q.addColorStop(1, hexA(cor, 0)); g.fillStyle = q; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, d - l, d + l); g.closePath(); g.fill(); } }
  let A = null, B = null, ult = {}; const tela = (cv, w, hh) => { if (!cv) cv = document.createElement('canvas'); if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; } const g = cv.getContext('2d', { willReadFrequently: true }); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, hh); return [cv, g]; };
  const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  /* (lote 493, Dalmo 26/12) a luz PULA os tokens: a imagem fica com a cor dela. O recorte é o contorno do token, na tela de verdade.
     Só quem este aparelho mostra (tokShown): um buraco na luz contaria onde está quem o jogador não vê.
     Tokens um por cima do outro vão em recortes separados (juntos, o "evenodd" acenderia o pedaço em comum). */
  function pulaTokens(ctx, sc, naVista, W, H) {
    const camadas = [];
    for (const q of sc.tokens) { if (q.prop || !tokShown(q, sc)) continue; const [X, Y, R] = tokC(q, sc); if (!naVista(X, Y, R)) continue; let l = camadas.find(z => !z.some(p => Math.abs(p[0] - X) < p[2] + R && Math.abs(p[1] - Y) < p[2] + R)); if (!l) { if (camadas.length >= 12) l = camadas[11]; else camadas.push(l = []); } l.push([X, Y, R, q.shape]); }
    for (const l of camadas) { ctx.beginPath(); ctx.rect(0, 0, W, H); for (const [X, Y, R, f] of l) { if (f === 'quad') ctx.rect(X - R, Y - R, R * 2, R * 2); else { ctx.moveTo(X + R, Y); ctx.arc(X, Y, R, 0, TAU); } } ctx.clip('evenodd'); }
  }
  /* k: { fontes, naVista, t, abrigo } — vem do Render */
  function desenhar(ctx, sc, k) {
    if (!tem(sc)) return; const ini = performance.now(), cell = sc.cell, W = sc.cols * cell, H = sc.rows * cell, v = App.view, [cw, ch] = Render.size(), forte = nivel === 2, t = k.t, geral = noAr(sc), locais = fumacas(sc), pos = Poeira.vivas(sc);
    const cai = (a, b, c2, w2, h2) => { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); pulaTokens(ctx, sc, k.naVista, W, H); ctx.imageSmoothingEnabled = false; ctx.globalCompositeOperation = 'screen'; ctx.drawImage(A, a / c2, b / c2, w2 / c2, h2 / c2); ctx.restore(); };
    // a luz anda a uns 20 quadros por segundo (em pixel não se nota); entre um e outro, a mesma tela serve
    // (lote 593) arrastando o mapa também: a luz está presa no mapa e acompanha; a beira nova aparece na próxima. No aparelho lento, o intervalo cresce
    const sig = [sc.id, nivel, dens, cw, ch].join(); if (ult.sig === sig && ini - ult.t0 < clamp(est.ms * 6, 48, 320)) { if (ult.algo) cai(...ult.q); return; }
    let d = dens; const x0 = clamp(v.x, 0, W), y0 = clamp(v.y, 0, H), x1 = clamp(v.x + cw / v.z, 0, W), y1 = clamp(v.y + ch / v.z, 0, H); if (x1 - x0 < 4 || y1 - y0 < 4) return; while (d > 2 && (x1 - x0) * (y1 - y0) * d * d / cell / cell > 130000) d--;
    const e = d / cell, ox = Math.floor(x0 * e), oy = Math.floor(y0 * e), w = Math.ceil(x1 * e) - ox + 1, hh = Math.ceil(y1 * e) - oy + 1; let g, m; [A, g] = tela(A, w, hh); [B, m] = tela(B, w, hh); const mundo = q => q.setTransform(e, 0, 0, e, -ox, -oy);
    /* ---- a luz ---- */
    mundo(g); g.globalCompositeOperation = 'lighter'; const F = forte ? 1 : 0.62, treme = (q, s) => 1 + Math.sin(t * 6.3 + s) * Math.sin(t * 2.9 + s * 0.7) * (q ? 0.09 : 0.02);
    const perto = k.fontes.filter(l => k.naVista(l.x, l.y, Math.min(l.dim, cell * 9) * 1.3)), nas = perto.slice(0, 46); let n = 0;
    for (const l of nas) {
      const s = hashStr(String(l.k)) % 97, px = String(l.k).startsWith('px'), tk = px ? null : Store.get('tokens', l.k), f = tk ? Facho.de(tk) : null, r = (f ? l.dim * 1.05 : Math.min(l.dim * (forte ? 1.15 : 0.9), cell * 9)) * treme(l.fl, s);
      const junto = nas.reduce((q, z) => q + (z !== l && Math.hypot(z.x - l.x, z.y - l.y) < r * 0.9 ? 1 : 0), 0), J = 1 / (1 + junto * 0.32);      // muitas luzes juntas não estouram
      g.save(); if (!px && n++ < 24) { caminho(g, alcance(sc, l.k, l.x, l.y, r, false)); g.clip(); }
      if (f) { const L = [[1, 0.5], [0.62, 0.55], [0.26, 0.6]]; for (const [u, a] of L) { g.save(); Facho.fatia(g, l.x, l.y, r, { d: f.d, a: f.a * u }); g.clip(); bola(g, l.x, l.y, r, l.c, a * F, 0.75); g.restore(); } }
      else { bola(g, l.x, l.y, r, l.c, (px ? 0.6 : 0.85) * F * J, 0.45); if (!px && (forte || l.fogo)) roda(g, l.x, l.y, r * 0.95, l.c, '#fff4d8', (forte ? 0.36 : 0.26) * (l.fogo ? 1 : 0.75) * J, t * (l.fogo ? 1.5 : 0.6), s); }
      g.restore();
    }
    /* o sol e a lua: pelas janelas e pelas copas */
    const sol = Sol.de(sc); if (sol && geral > 0) {
      const cor = sol.cor, q = sol.forca, d0 = sol.ang, dx = Math.cos(d0), dy = Math.sin(d0), a = q * F * (forte ? 0.95 : 0.8), segs = Walls.of(sc).sightAll;
      for (const j of sc.walls) { if (!(j.k === 'window' || (j.k === 'veil' && j.open))) continue; const X = (j.x1 + j.x2) / 2, Y = (j.y1 + j.y2) / 2, comp = cell * (forte ? 7 : 5); if (!k.naVista(X, Y, comp)) continue; const L = Math.hypot(j.x2 - j.x1, j.y2 - j.y1) || 1, nx = -(j.y2 - j.y1) / L, ny = (j.x2 - j.x1) / L, pr = nx * dx + ny * dy, dn = s => !!(k.abrigado && k.abrigado(X + nx * s * cell * 0.7, Y + ny * s * cell * 0.7)), d1 = dn(1), d2 = dn(-1), lado = d1 !== d2 ? (d1 ? 1 : -1) : pr >= 0 ? 1 : -1; if (d1 && d2) continue; const bate = clamp(0.62 + pr * lado * 0.55, 0.3, 1.15);
        g.save(); caminho(g, alcance(sc, 'jan' + j.id, X + nx * lado * 3, Y + ny * lado * 3, comp, false)); g.clip(); const nb = Math.max(1, Math.round(L / cell)); for (let i = 0; i < nb; i++) { const u = (i + 0.5) / nb; feixe(g, j.x1 + (j.x2 - j.x1) * u, j.y1 + (j.y2 - j.y1) * u, Math.atan2(ny * lado + dy * 0.45, nx * lado + dx * 0.45), comp, L / nb * 0.72, cor, Math.min(1, a * 1.5 * bate), 1.35); } g.restore(); }
      const o = sc.px ? (PixelMapa.planoVivo(sc) || sc.px).o : null; if (Array.isArray(o) && geral > 0.3 && !(sc.light !== 'claro' && sc.tone !== 'noite')) { let c = 0; for (const p of o) { if (p[0] !== 'T' || c > 44) continue; const s = hashStr(p[1] + ',' + p[2]) % 100; if (s > (forte ? 62 : 44)) continue; const r = (p[3] || 1) * cell, X = p[1] * cell + dx * r * 0.55, Y = p[2] * cell + dy * r * 0.55; if (!k.naVista(X, Y, cell * 7)) continue; c++; const vai = 0.55 + 0.45 * Math.sin(t * 0.35 + s); for (let i = -1; i < 2; i++) feixe(g, X - dy * r * 0.55 * i, Y + dx * r * 0.55 * i, d0, cell * (3.4 + s % 4 * 0.7) * (forte ? 1.35 : 1), r * (0.24 + (s + i * 7) % 5 * 0.07), cor, Math.min(1, a * 1.5 * vai * (i ? 0.8 : 1)), 1.7, true); } }
    }
    /* (lote 490) o próprio sol: a luz entra na tela pelo lado em que ele está (o leste, à direita, de manhã; o oeste, de tarde) */
    if (sol && geral > 0) { const vw = x1 - x0, vh = y1 - y0, R = Math.hypot(vw, vh), X = (x0 + x1) / 2 + sol.x * vw * 0.56, Y = (y0 + y1) / 2 + sol.y * vh * 0.56, f = (forte ? 0.8 : 0.62) * (0.75 + 0.45 * (1 - sol.alt)) * sol.forca * clamp(geral * 1.3, 0.3, 1) * (sol.lua ? 0.6 : 1); bola(g, X, Y, R * (0.62 + 0.25 * (1 - sol.alt)), sol.cor, f, 0.42); bola(g, X, Y, R * 0.2, sol.lua ? '#e6efff' : '#fff6da', f * 0.9, 0.6);
      if (!sol.lua || forte) for (let i = -3; i <= 3; i++) { const vai = 0.45 + 0.4 * Math.sin(t * 0.22 + i * 1.9), d1 = sol.ang + i * 0.17 + Math.sin(t * 0.07 + i) * 0.03; feixe(g, X, Y, d1, R * (0.85 + (i * i % 3) * 0.12), cell * 0.7, sol.cor, f * vai * (0.5 + 0.4 * (1 - sol.alt)), 5, true); } }
    // a luz de dentro das casas do mapa, saindo pelas janelas de noite
    const cvp = sc.px ? PixelMapa.canvasDe(sc) : null, jan = cvp && cvp._fx && cvp._fx.janelas, aj = { entardecer: 0.4, noite: 0.8, breu: 0.9 }[sc.tone] || 0; if (jan && aj) { const kk = W / cvp.width; let c = 0; for (const [x, y, ax, ay] of jan) { if (c > 90 || !k.naVista(x * kk, y * kk, cell * 3)) continue; c++; feixe(g, x * kk, y * kk, Math.atan2(ay, ax), cell * (forte ? 3 : 2.1), cell * 0.3, '#ffc870', aj * F * 0.8, 3); } }
    /* a magia */
    const mag = (id, x, y, r, c1, c2, a, sd, gira) => { if (!k.naVista(x, y, r)) return; g.save(); caminho(g, alcance(sc, id, x, y, r, false)); g.clip(); bola(g, x, y, r, c1, Math.min(1, a * 1.15 * F), 0.6); if (gira) roda(g, x, y, r, c1, c2, a * (forte ? 1 : 0.75), t, sd); g.restore(); };
    for (const p of sc.por || []) if (!p.fe && (p.mj || isGM())) mag('por' + p.id, p.x, p.y, (Math.min(p.r, 6) + (forte ? 6 : 4)) * cell, PORTAIS[p.j][1], PORTAIS[p.j][3], 0.9, hashStr(p.id) % 9, true);
    for (const q of sc.doms || []) if (DOMINIOS[q.t]) mag('dom' + q.id, q.x, q.y, (Math.min(q.r || 4, 10) + 3) * cell, DOMINIOS[q.t][1], '#ffffff', 0.6, hashStr(q.id) % 9, true);
    let ne = 0; for (const q of sc.effects) { const P = FX.P[q.fx]; if (!P || !P.glow || ne > 12 || (q.gm && !isGM()) || q.fx === 'espiritual') continue; const G = FX.geom(q, sc), R = (G.R || G.r || cell * 2) + cell * 2; ne++; mag('fx' + q.id, G.cx != null ? G.cx : G.x, G.cy != null ? G.cy : G.y, Math.min(R, cell * 9), /^#[0-9a-f]{6}$/i.test(P.tint || '') ? P.tint : '#ffd98a', '#ffffff', 0.55, 1, forte); }
    { const agora = performance.now(); for (const s of GolpeEsp.cenas) { const u = (agora - s.t0) / Math.max(1, s.ate - s.t0); if (u < 0 || u > 1) continue; const a = Math.sin(Math.min(1, u * 1.15) * Math.PI) * 1.1; for (const p of (s.pts || []).slice(0, 4)) if (k.naVista(p[0], p[1], cell * 8)) { const r = (Math.min(s.r || 2, 6) + 3.5) * cell; bola(g, p[0], p[1], r, s.c, a * 0.75 * F, 0.5); roda(g, p[0], p[1], r * 1.15, s.c, '#ffffff', a * (forte ? 0.8 : 0.45), t * 3, s.seed || 1); } } }
    /* ---- o que há no ar ---- */
    if (geral) { m.globalAlpha = Math.min(1, geral * 1.25); m.fillStyle = '#fff'; m.fillRect(0, 0, w, hh); m.globalAlpha = 1; } mundo(m);
    for (const q of locais) { const G = FX.geom(q, sc), X = G.cx != null ? G.cx : G.x, Y = G.cy != null ? G.cy : G.y, R = (G.R || G.r || cell * 2) * 1.15; if (k.naVista(X, Y, R)) bola(m, X, Y, R, '#ffffff', 0.95, 0.85); }
    for (const q of pos) { const [a, R] = Poeira.agora(q); bola(m, q.x, q.y, R * 1.5, '#ffffff', Math.min(1, a * 1.3), 0.8); }
    { const vv = k.vento || 0, esc = d / 8 * 1.15; m.globalCompositeOperation = 'destination-in'; const pat = m.createPattern(manchas(), 'repeat'), sx = (t * (0.5 + Math.abs(vv) * 5) * (vv < 0 ? -1 : 1)) * d * 0.35, sy = t * d * 0.09; pat.setTransform(new DOMMatrix([esc, 0, 0, esc, (-ox + sx) % (TN * esc), (-oy + sy) % (TN * esc)])); m.setTransform(1, 0, 0, 1, 0, 0); m.fillStyle = pat; m.fillRect(0, 0, w, hh); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(B, 0, 0);
    /* poucos tons, em pontilhado */
    const im = g.getImageData(0, 0, w, hh), D = im.data, P = forte ? 6 : 5, G2 = (forte ? 1.4 : 1.25) * P / 255; let algo = false;
    for (let i = 3, q = 0; i < D.length; i += 4, q++) { const al = D[i]; if (!al) continue; const lim = (BY[(((q / w) | 0) + oy & 3) * 4 + ((q % w) + ox & 3)] + 0.5) / 16, nv = Math.min(P, Math.floor(al * G2 + lim * 0.85)); D[i] = nv ? (algo = true, Math.round(nv / P * (forte ? 200 : 150))) : 0; }
    ult = { sig, t0: ini, algo, q: [ox, oy, e, w, hh] }; if (algo) { g.putImageData(im, 0, 0); cai(ox, oy, e, w, hh); }
    // o aparelho não dá conta: a tela pequena fica menor (o desenho continua o mesmo, com pontos maiores)
    const ms = performance.now() - ini; est.ms = est.ms * 0.9 + ms * 0.1; est.n++; if (ms > 14) { if (++lento > 25 && dens > 4) { dens -= 2; lento = 0; } } else if (lento) lento--;
  }
  /* a poeira que se vê, mesmo de dia: rolos macios que se abrem e sobem, comidos pelas manchas do ar, em poucos tons */
  let C = null; function poeira(ctx, sc, k) {
    const l = Poeira.vivas(sc).filter(q => k.naVista(q.x, q.y, q.r * 3)), c = sc.cell, h1 = Poeira.h1; if (!l.length) return; const d = 9, e = d / c;
    for (const q of l) {
      const u = clamp((performance.now() - q.t0) / Poeira.VIDA, 0, 1), sai = 1 - Math.pow(1 - Math.min(1, u * 4.5), 3), R = q.r * 2.5 + c * 3, x0 = Math.floor((q.x - R) * e), y0 = Math.floor((q.y - R) * e), w = Math.ceil(R * 2 * e); let g; [C, g] = tela(C, w, w); g.setTransform(e, 0, 0, e, -x0, -y0);
      const n = Math.round(clamp(q.r / c * 8, 10, 34)), some = Math.min(1, u * 26) * Math.pow(1 - u, 1.25);
      for (let i = 0; i < n; i++) { const a = h1(i, q.sd) * TAU, f = Math.sqrt(h1(i, q.sd + 3)), D = q.r * f * (0.5 + 1.15 * sai) + u * c * 0.9, r = (c * 0.55 + q.r * 0.34 * (1 - f * 0.35)) * (0.6 + sai * 0.5 + u * 0.4), X = q.x + Math.cos(a) * D + k.vento * u * c * 5, Y = q.y + Math.sin(a) * D * 0.9 - u * c * (0.5 + h1(i, 8) * 1.3); bola(g, X, Y, r, q.c[i % 3 ? 1 : 0], 0.85 * some, 0.75); bola(g, X - r * 0.25, Y - r * 0.3, r * 0.6, q.c[0], 0.5 * some, 0.6); }
      g.globalCompositeOperation = 'destination-in'; const pat = g.createPattern(manchas(), 'repeat'), es = 0.55 + sai * 0.35; pat.setTransform(new DOMMatrix([es, 0, 0, es, w / 2 + q.sd, w / 2 + q.sd * 2 - u * 30])); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = pat; g.fillRect(0, 0, w, w);
      const im = g.getImageData(0, 0, w, w), D = im.data; for (let i = 3, z = 0; i < D.length; i += 4, z++) { const al = D[i]; if (!al) continue; const li = (BY[((((z / w) | 0) + y0) & 3) * 4 + (((z % w) + x0) & 3)] + 0.5) / 16, nv = Math.min(4, Math.floor(al / 255 * 5.2 + li * 0.8)); D[i] = [0, 90, 150, 195, 225][nv]; for (let b = 1; b < 4; b++) D[i - b] = Math.min(255, Math.round((D[i - b] + (li - 0.5) * 14) / 18) * 18); } g.putImageData(im, 0, 0);
      ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(C, x0 / e, y0 / e, w / e, w / e);
      if (u < 0.08) for (let i = 0; i < 22; i++) { const z = u / 0.08, a = h1(i, q.sd + 7) * TAU, D2 = q.r * (0.3 + z * (0.8 + h1(i, 9))), s2 = c * (0.07 + 0.1 * h1(i, 4)); ctx.fillStyle = i % 3 ? q.c[1] : '#3a2c22'; ctx.fillRect(q.x + Math.cos(a) * D2 - s2 / 2, q.y + Math.sin(a) * D2 * 0.8 - Math.sin(z * Math.PI) * c * 1.4 - s2 / 2, s2, s2); }
      ctx.restore();
    }
  }
  const est = { ms: 0, n: 0 };
  const NOMES = [['0', 'Desligado'], ['1', 'Discreto'], ['2', 'Dramático']];
  return { tem, noAr, desenhar, poeira, poe, nivel: () => nivel, NOMES, est };
})();
