/* ---------------------------------------------------------------
   10h5a. AS OBRAS DA REGIÃO (lote 492) — o que o mestre constrói no Planejar a região, além dos lugares:
     · o relevo (P.al): o pincel Subir e Descer, 3 níveis para cima e 3 para baixo, e as peças prontas (morro, platô…). O rio que
       cruza um desnível desce por ele (a cachoeira); a estrada que cruza ganha uma rampa;
     · a natureza (P.ar): mata fechada, clareira, lago, brejo… e a borracha;
     · as linhas (P.ri com outros tipos): muralha, paliçada, cerca, trilho, ponte, desfiladeiro, túnel, rio de lava, rio congelado;
     · mexe(sc, P): as mesmas obras num mapa que já existe, que também cresce em volta (as partes P.nv), sem apagar o que estava lá.
   As medidas são em quadrados, contadas do canto do plano (P.ox e P.oy dizem onde ele começa na cena).
   --------------------------------------------------------------- */
const RegiaoObras = (() => {
  const AG = 97, LV = 76, GELO = 73, V = c => c.charCodeAt(0), NAT = new Set('g.tjlAnkSGFbyxuzQOYIa'.split('').map(V)), PLANTA = 'TRJZKFst', MIUDO = /pedra|toco|tronco|arbusto|cogum|flor/;
  const Q = RegiaoGen.Q, lim3 = v => Math.max(-3, Math.min(3, v));
  // [nome, ícone, raio de começo]
  const PECAS = { morro: ['Morro', 9], plato: ['Platô', 9], penhasco: ['Penhasco', 10], vale: ['Vale', 10], canion: ['Cânion', 12], cratera: ['Cratera', 7], escadaria: ['Escadaria na rocha', 7], ilha: ['Ilha alta', 9] };
  const AREAS = { mata: ['Mata fechada', '#2c5a34'], clareira: ['Clareira', '#8fbf68'], flores: ['Campo de flores', '#d889b0'], plantacao: ['Plantação', '#c9a94a'], lago: ['Lago', '#4f8db3'], brejo: ['Brejo', '#4d5631'], fonte: ['Fonte quente', '#8fd0d8'], areia: ['Areia', '#d6c088'], neve: ['Neve', '#e7eef1'], pedra: ['Rocha', '#8a877f'], queimada: ['Área queimada', '#3a322e'], borracha: ['Borracha', '#ffffff'] };
  const LINHAS = [['trilha', 'Trilha'], ['estrada', 'Estrada'], ['rio', 'Rio'], ['riacho', 'Riacho'], ['lava', 'Rio de lava'], ['gelo', 'Rio congelado'], ['ponte', 'Ponte'], ['muralha', 'Muralha'], ['palicada', 'Paliçada'], ['cerca', 'Cerca'], ['trilho', 'Trilho'], ['canion', 'Desfiladeiro'], ['tunel', 'Túnel']];
  const COR = { rio: '#6cb7ea', riacho: '#6cb7ea', lava: '#ff7a34', gelo: '#dff2ff', estrada: '#e8c178', trilha: '#e8c178', ponte: '#b98753', muralha: '#c6cad4', palicada: '#b98753', cerca: '#b98753', trilho: '#c4ccd6', canion: '#7a6a9a', tunel: '#9a86c8' };
  const CORRE = new Set(['rio', 'riacho', 'lava', 'gelo']), CAMINHO = new Set(['trilha', 'estrada']);
  const f2 = v => Math.round(v * 100) / 100, som = (P, p) => [p[0] + (P.ox || 0), p[1] + (P.oy || 0)];
  const perto = (pts, x, y) => { let m = 1e9; for (let i = 0; i + 1 < pts.length || i === 0; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1] || pts[i], L = (c - a) ** 2 + (d - b) ** 2, t = L ? Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / L)) : 0, e = Math.hypot(x - a - (c - a) * t, y - b - (d - b) * t); if (e < m) m = e; } return m; };
  const caixaDe = (pts, r) => [Math.min(...pts.map(p => p[0])) - r, Math.min(...pts.map(p => p[1])) - r, Math.max(...pts.map(p => p[0])) + r, Math.max(...pts.map(p => p[1])) + r];
  // passa por cada ponto do chão de uma caixa (em quadrados): fn(x, y, k)
  function cada(M, [x0, y0, x1, y1], fn) { const { q, W, H } = M; for (let j = Math.max(0, Math.floor(y0 * q)); j < Math.min(H, Math.ceil(y1 * q)); j++) for (let i = Math.max(0, Math.floor(x0 * q)); i < Math.min(W, Math.ceil(x1 * q)); i++) fn((i + 0.5) / q, (j + 0.5) / q, j * W + i); }
  const altura = sc => (sc.grid && Number(sc.grid.unit) > 0 ? Number(sc.grid.unit) : 1.5);
  // a área de terreno que leva a regra (subir custa passo, a queda, a vista de cima): o desenho é o do chão
  function regra(M, geo, nivel) { if (!nivel) return; const sh = Combate.newTerrain(geo, nivel > 0 ? 'morro' : 'fosso', nivel * altura(M.sc)); sh.gera = 1; M.sc.shapes.push(sh); }

  /* ---------------- o relevo ---------------- */
  function sobe(M, cx, fn, seed) { M.um = M.um || new Int8Array(M.W * M.H); cada(M, cx, (x, y, k) => { const v = fn(x, y); if (!v) return; const u = lim3(M.um[k] + v), d = u - M.um[k]; M.um[k] = u; M.alt[k] = lim3(M.alt[k] + d); }); }
  function relevo(M, P) {
    const l = (P.al || []).concat((P.ri || []).filter(r => r.t === 'canion').map(r => ({ t: 'l', v: -3, r: 2.6, pts: r.pts }))); if (!l.length) return; M.mao = true;
    for (const [i, a] of l.entries()) {
      const nz = RegiaoGen.ruido(P.seed + 900 + i * 17), c = M.c, onda = (x, y) => (nz(x / 3.2, y / 3.2) - 0.5) * 0.42 + (nz(x / 1.3 + 40, y / 1.3) - 0.5) * 0.12;
      if (a.t === 'l') { const pts = a.pts.map(p => som(P, p)), r = a.r || 4; sobe(M, caixaDe(pts, r * 1.4), (x, y) => (perto(pts, x, y) / r + onda(x, y) < 1 ? a.v : 0)); regra(M, { k: 'free', pts: [].concat(...pts.filter((_, n) => n % 3 === 0 || n === pts.length - 1).map(p => p.map(v => v * c))), sw: r * 2 * c * 0.92 }, a.v); continue; }
      const [X, Y] = som(P, [a.x, a.y]), r = a.r || 8, cx = [X - r * 1.6, Y - r * 1.6, X + r * 1.6, Y + r * 1.6], el = (rx, ry, n) => regra(M, { k: 'ell', x: (X - rx) * c, y: (Y - ry) * c, w: rx * 2 * c, h: ry * 2 * c }, n), d = (x, y, ax, ay) => Math.hypot((x - X) / (r * ax), (y - Y) / (r * ay)) + onda(x, y);
      if (a.k === 'morro') { sobe(M, cx, (x, y) => { const e = d(x, y, 1, 0.92); return e < 0.36 ? 3 : e < 0.68 ? 2 : e < 1 ? 1 : 0; }); el(r, r * 0.92, 1); el(r * 0.68, r * 0.62, 2); el(r * 0.36, r * 0.33, 3); }
      else if (a.k === 'plato') { sobe(M, cx, (x, y) => (d(x, y, 1.1, 0.85) < 1 ? 2 : 0)); el(r * 1.1, r * 0.85, 2); }
      else if (a.k === 'vale') { sobe(M, cx, (x, y) => { const e = d(x, y, 1.3, 0.8); return e < 0.6 ? -2 : e < 1 ? -1 : 0; }); el(r * 1.3, r * 0.8, -1); el(r * 0.78, r * 0.48, -2); }
      else if (a.k === 'cratera') { sobe(M, cx, (x, y) => { const e = d(x, y, 1, 0.94); return e < 0.48 ? -2 : e < 0.74 ? -1 : e < 1 ? 1 : 0; }); el(r, r * 0.94, 1); el(r * 0.74, r * 0.7, -1); el(r * 0.48, r * 0.45, -2); }
      else if (a.k === 'canion') { sobe(M, cx, (x, y) => { const u = (x - X) / (r * 1.3), v = Math.abs(y - Y - Math.sin(u * 3) * r * 0.16) / (r * 0.3) + onda(x, y); return Math.abs(u) > 1 ? 0 : v < 1 - Math.max(0, Math.abs(u) - 0.8) * 4 ? -3 : 0; }); el(r * 1.25, r * 0.3, -3); }
      else if (a.k === 'penhasco' || a.k === 'escadaria') {
        sobe(M, cx, (x, y) => { const u = Math.abs(x - X) / (r * 1.25) + onda(x, y) * 0.6, v = (Y - y) / r; if (v < 0 + onda(x, 3) * 0.16 || u > 1) return 0; const e = Math.max(v, u * u); return e < 0.62 ? 3 : e < 0.82 ? 2 : e < 1 ? 1 : 0; }); regra(M, { k: 'rect', x: (X - r * 1.05) * c, y: (Y - r * 0.62) * c, w: r * 2.1 * c, h: r * 0.6 * c }, 3);
        if (a.k === 'escadaria') { limpa(M, X, Y, 2.2); M.o.push(['E', f2(X - 1.1), f2(Y - 0.4), f2(X + 1.1), f2(Y + 2), 'h', 'escada', 'n']); }
      } else if (a.k === 'ilha') {
        cada(M, cx, (x, y, k) => { const e = d(x, y, 1, 0.94); if (e < 1.36 && e >= 0.94 && M.prot[k] !== 2) { M.ch[k] = AG; M.alt[k] = 0; M.prot[k] = 3; } else if (e < 0.94 && (M.ch[k] === AG || !NAT.has(M.ch[k]))) M.ch[k] = 103; }); limpa(M, X, Y, r * 1.36, r * 0.94);
        sobe(M, cx, (x, y) => { const e = d(x, y, 1, 0.94); return e < 0.62 ? 2 : e < 0.86 ? 1 : 0; }); el(r * 0.86, r * 0.8, 1); el(r * 0.62, r * 0.58, 2);
      }
    }
  }
  // tira as plantas (e as pedras soltas) de um círculo; dentro: só fora deste raio
  function limpa(M, X, Y, r, dentro) { const em = (x, y) => { const d = Math.hypot(x - X, y - Y); return d < r && !(dentro && d < dentro); }; M.o = M.o.filter(o => !(PLANTA.includes(o[0]) || o[0] === 'flora') || !em(o[1], o[2])); M.sc.tokens = M.sc.tokens.filter(t => !(t.prop && MIUDO.test(t.prop) && em(t.x / M.c + 0.5, t.y / M.c + 0.5))); }
  // as ondas do relevo sobem e descem num caminho: onde ele muda de nível, uma rampa
  function rampas(M, pts, L) {
    if (!M.um) return; const em = p => { const i = Math.floor(p[0] * M.q), j = Math.floor(p[1] * M.q); return i < 0 || j < 0 || i >= M.W || j >= M.H ? null : j * M.W + i; }, ns = pts.map(em); let ult = -9;
    for (let n = 1; n < pts.length; n++) {
      if (ns[n] == null || ns[n - 1] == null || M.ch[ns[n]] === AG) continue; const a = M.um[ns[n - 1]], b = M.um[ns[n]]; if (a === b || n - ult < 6) continue; const f = Math.min(pts.length - 1, n + 4), z = ns[f] == null ? b : M.um[ns[f]], dif = Math.abs(z - a); if (!dif) continue; ult = n;
      const [x, y] = pts[n], p0 = pts[Math.max(0, n - 4)], dx = pts[f][0] - p0[0], dy = pts[f][1] - p0[1], hor = Math.abs(dx) > Math.abs(dy), w = Math.max(0.7, L / 2 + 0.05), alto = z > a ? (hor ? (dx > 0 ? 'l' : 'o') : dy > 0 ? 's' : 'n') : hor ? (dx > 0 ? 'o' : 'l') : dy > 0 ? 'n' : 's', cp = 0.7 + dif * 0.55;
      M.o.push(['E', f2(x - (hor ? cp : w)), f2(y - (hor ? w : cp * 0.6)), f2(x + (hor ? cp : w)), f2(y + (hor ? w : cp * 1.4)), hor ? 'v' : 'h', 'rampa', alto]);
    }
  }

  /* ---------------- a natureza ---------------- */
  function areas(M, P) {
    for (const [i, a] of (P.ar || []).entries()) {
      const pts = a.pts.map(p => som(P, p)), r = a.r || 4, sd = P.seed + 1700 + i * 29, nz = RegiaoGen.ruido(sd), rn = RegiaoGen.rng(sd), cx = caixaDe(pts, r * 1.3), den = (x, y) => perto(pts, x, y) / r + (nz(x / 2.6, y / 2.6) - 0.5) * 0.4, borr = a.k === 'borracha';
      const tira = todos => { M.o = M.o.filter(o => { if (!todos && !(PLANTA.includes(o[0]) || o[0] === 'flora')) return true; const m = RegiaoGen.meioPeca(o); return !m || den(m[0], m[1]) >= 1; }); for (const k of todos ? ['tokens', 'walls', 'lights', 'shapes'] : ['tokens']) M.sc[k] = M.sc[k].filter(o => { if (k === 'tokens' && (!o.prop || (!todos && !MIUDO.test(o.prop)))) return true; if (k === 'shapes' && !(isTer(o) || o.k === 'marca')) return true; const m = RegiaoGen.meioDe(k, o, M.c); return den(m[0] / M.c, m[1] / M.c) >= 1; }); };
      if (borr) {      // volta ao chão natural de quem está em volta
        const ct = {}; cada(M, caixaDe(pts, r * 1.6 + 2), (x, y, k) => { if (den(x, y) >= 1 && NAT.has(M.ch[k]) && M.ch[k] !== AG) ct[M.ch[k]] = (ct[M.ch[k]] || 0) + 1; }); const l = Object.entries(ct).sort((p, q) => q[1] - p[1]).slice(0, 2).map(p => +p[0]), a0 = l[0] || 103, b0 = l[1] || a0; tira(true);
        cada(M, cx, (x, y, k) => { if (den(x, y) >= 1) return; M.ch[k] = nz(x / 3 + 9, y / 3) > 0.66 ? b0 : a0; M.prot[k] = 0; if (M.um) M.um[k] = 0; M.alt[k] = 0; }); M.sc.tokens = M.sc.tokens.filter(t => t.prop || !t.gera || den(t.x / M.c + 0.5, t.y / M.c + 0.5) >= 1); continue;
      }
      const chao = { lago: AG, brejo: V('b'), areia: V('A'), neve: V('n'), pedra: V('k'), queimada: V('t'), plantacao: V('F'), flores: V('j') }[a.k];
      if (a.k !== 'flores' && a.k !== 'mata') tira(false);
      cada(M, cx, (x, y, k) => {
        const d = den(x, y); if (d >= 1 || M.prot[k] >= 2) return; const v = M.ch[k]; if (!NAT.has(v) && !borr) return;
        if (a.k === 'lago') { M.ch[k] = AG; M.prot[k] = 3; } else if (a.k === 'fonte') { M.ch[k] = d < 0.62 ? AG : V('m'); M.prot[k] = 2; }
        else if (v === AG) return; else if (a.k === 'queimada') M.ch[k] = nz(x * 1.3, y * 1.3) > 0.55 ? V('x') : chao; else if (a.k === 'brejo') M.ch[k] = nz(x / 1.8, y / 1.8) > 0.72 ? AG : nz(x / 2 + 7, y / 2) > 0.6 ? V('l') : chao; else if (a.k === 'mata') { if (v !== V('n') && v !== V('A')) M.ch[k] = 46; } else if (a.k === 'clareira') { if (v === 46) M.ch[k] = 103; } else if (chao) M.ch[k] = chao;
      });
      const area = Math.PI * r * r + pts.slice(1).reduce((s, p, n) => s + Math.hypot(p[0] - pts[n][0], p[1] - pts[n][1]) * r * 2, 0), poe = (n, sep, fn) => { const ja = []; for (let v = 0; v < n * 7 && ja.length < n; v++) { const x = cx[0] + rn() * (cx[2] - cx[0]), y = cx[1] + rn() * (cx[3] - cx[1]), k = Math.floor(y * M.q) * M.W + Math.floor(x * M.q); if (x < 0.5 || y < 0.5 || x > M.W / M.q - 0.5 || y > M.H / M.q - 0.5 || den(x, y) > 0.94 || M.prot[k] === 2 || (M.ch[k] === AG && a.k !== 'brejo') || ja.some(q => Math.hypot(q[0] - x, q[1] - y) < sep)) continue; ja.push([x, y]); fn(f2(x), f2(y), ja.length); } };
     
      if (a.k === 'mata') poe(Math.min(400, area * 0.26), 1.25, (x, y) => M.o.push(['T', x, y, f2(0.8 + rn() * 0.55)])); if (a.k === 'flores') poe(Math.min(160, area * 0.22), 0.8, (x, y) => M.o.push(['Z', x, y, 0.4])); if (a.k === 'brejo') poe(Math.min(90, area * 0.12), 1.1, (x, y) => M.o.push(['J', x, y, 0.45]));
      if (a.k === 'pedra') poe(Math.min(90, area * 0.07), 1.7, (x, y) => M.o.push(['R', x, y, f2(0.45 + rn() * 0.7)])); if (a.k === 'queimada') poe(Math.min(40, area * 0.05), 1.8, (x, y, n) => M.sc.tokens.push(Props.novo(M.sc, n % 4 ? 'toco' : 'tronco', (x - 0.5) * M.c, (y - 0.5) * M.c, 1, false))); if (a.k === 'fonte') poe(Math.min(20, 4 + r * 2), 1.4, (x, y) => { const k = Math.floor(y * M.q) * M.W + Math.floor(x * M.q); if (M.ch[k] !== AG) M.o.push(['R', x, y, 0.5]); });
      if (a.k === 'lago' || a.k === 'fonte') { const sh = Combate.newTerrain({ k: 'free', pts: [].concat(...pts.filter((_, n) => n % 3 === 0 || n === pts.length - 1).map(p => p.map(v => v * M.c))), sw: r * 1.8 * M.c }, 'agua', -1.2); sh.gera = 1; M.sc.shapes.push(sh); }
    }
  }

  /* ---------------- as linhas construídas ---------------- */
  const reta = (pts, passo) => { const o = [pts[0]]; for (const p of pts) { const u = o[o.length - 1]; if (Math.hypot(p[0] - u[0], p[1] - u[1]) >= passo) o.push(p); } const f = pts[pts.length - 1], u = o[o.length - 1]; if (Math.hypot(f[0] - u[0], f[1] - u[1]) > 0.6) o.push(f); return o; };
  function linha(M, P, r, sd) {
    const c = M.c, fim = [M.W / M.q, M.H / M.q], pts = r.pts.map(p => som(P, p)).map(p => [clamp(p[0], 0.2, fim[0] - 0.2), clamp(p[1], 0.2, fim[1] - 0.2)]), mat = p => M.ch[Math.floor(p[1] * M.q) * M.W + Math.floor(p[0] * M.q)], anda = (l, d) => l.forEach(p => limpa(M, p[0], p[1], d));
    if (r.t === 'ponte') { const a = pts[0], b = pts[pts.length - 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1) return; M.o.push(['B', ...a.map(f2), ...b.map(f2), Math.hypot(a[0] - b[0], a[1] - b[1]) > 12 ? 'pedra' : 'madeira', 2.2]); return; }
    if (r.t === 'tunel') { (P.tn = P.tn || []).push([r.pts[0], r.pts[r.pts.length - 1]].map(p => p.map(f2))); for (const p of [pts[0], pts[pts.length - 1]]) { limpa(M, p[0], p[1], 2); const t = Props.novo(M.sc, Props.P.toca ? 'toca' : 'tunel', (p[0] - 1) * c, (p[1] - 1) * c, 2, false); t.name = 'Boca do túnel'; M.sc.tokens.push(t); M.o.push(['R', f2(p[0] - 1.3), f2(p[1] - 0.6), 0.7], ['R', f2(p[0] + 1.3), f2(p[1] - 0.5), 0.75], ['R', f2(p[0]), f2(p[1] - 1.3), 0.9]); } return; }
    const l = reta(RegiaoGen.alisa(pts), r.t === 'cerca' ? 2 : r.t === 'trilho' ? 1.5 : 2.6); if (l.length < 2) return; anda(l, 1.6); if (l.length > 160) l.length = 160;
    const vaos = []; if (r.t !== 'trilho') for (let i = 0; i + 1 < l.length; i++) for (let u = 0; u < 1; u += 0.12) { const p = [l[i][0] + (l[i + 1][0] - l[i][0]) * u, l[i][1] + (l[i + 1][1] - l[i][1]) * u], m = mat(p); if ((m === 101 || m === 114 || m === 82 || m === AG) && !vaos.some(v => Math.hypot(v[0] - p[0], v[1] - p[1]) < 2.4)) vaos.push([f2(p[0]), f2(p[1]), m === AG ? 2.4 : 1.6]); }
    const par = (k) => { for (let i = 0; i + 1 < l.length; i++) { const [a, b] = [l[i], l[i + 1]], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (vaos.some(v => Math.hypot(v[0] - m[0], v[1] - m[1]) < v[2] + 0.4)) continue; M.sc.walls.push({ id: uid('wl'), x1: a[0] * c, y1: a[1] * c, x2: b[0] * c, y2: b[1] * c, open: false, locked: false, k, secret: false }); } }, flat = [].concat(...l.map(p => p.map(f2)));
    if (r.t === 'muralha') { M.o.push(['mf', 1.2, 0, flat, vaos, 1.4, 'coroa']); par('wall'); for (const p of [l[0], l[l.length - 1]]) M.o.push(['tf', f2(p[0]), f2(p[1]), 1.3, 'r', 2, 'coroa', 0, 0]); }
    else if (r.t === 'palicada') { M.o.push(['pal', 0.55, flat, vaos, 0.9]); par('wall'); }
    else if (r.t === 'cerca') { for (let i = 0; i + 1 < l.length; i++) { const m = [(l[i][0] + l[i + 1][0]) / 2, (l[i][1] + l[i + 1][1]) / 2]; if (!vaos.some(v => Math.hypot(v[0] - m[0], v[1] - m[1]) < 1.3)) M.o.push(['x', ...l[i].map(f2), ...l[i + 1].map(f2)]); } }
    else if (r.t === 'trilho') { for (let i = 0; i + 1 < l.length; i++) M.o.push(['U', ...l[i].map(f2), ...l[i + 1].map(f2)]); const m = l[l.length >> 1]; M.o.push(['u', f2(m[0]), f2(m[1]), Math.round(Math.atan2(l[(l.length >> 1) - 1][1] - m[1], l[(l.length >> 1) - 1][0] - m[0]) * 180 / Math.PI)]); }
  }
  const ehLinha = t => !CORRE.has(t) && !CAMINHO.has(t) && t !== 'canion';

  // o rio que cruza o relevo feito à mão desce por ele, da ponta alta para a baixa: onde o chão cai, a cachoeira
  function rios(M) { if (!M.mao && !M.sc.px.ra) return; const px = Object.assign({}, M.sc.px, { c: PixelMapa.encodar(M.ch), o: M.o }), a = PixelMapa.altCod(M.alt); if (a) px.alt = a; else delete px.alt; const A = PixelMapa.rioDesce(px, Int8Array.from(M.alt), true); M.alt = Int8Array.from(A); M.sc.px.ra = 1; }

  /* ---------------- a natureza que entra em volta (ou no lugar) do que já existe ---------------- */
  /* em: Uint8Array por ponto do chão — 1 onde a natureza do plano entra. so: nos pontos já feitos, só troca o chão natural */
  async function natureza(M, P, em, so, hora, diz) {
    const { q, W, H, c } = M, D = RegiaoGen.dono(P), bios = [...new Set(P.bio)], dn = new Uint8Array(W * H).fill(255), ox = P.ox || 0, oy = P.oy || 0;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (em[j * W + i]) dn[j * W + i] = bios.indexOf(P.bio[D((i + 0.5) / q - ox, (j + 0.5) / q - oy)]);
    for (const [bi, b] of bios.entries()) {
      let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let k = 0; k < dn.length; k++) if (dn[k] === bi) { const x = k % W, y = (k / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 < 0) continue; await diz('A natureza: ' + (Biomas.BIO[b] ? Biomas.BIO[b].n : b), 0.1 + 0.4 * bi / bios.length);
      x0 = Math.floor(x0 / q); y0 = Math.floor(y0 / q);
      for (let yy = y0; yy * q <= y1; yy += 96) for (let xx = x0; xx * q <= x1; xx += 96) {
        const ww = clamp(Math.ceil((x1 + 1) / q) - xx, 16, 96), hh = clamp(Math.ceil((y1 + 1) / q) - yy, 12, 96); let tem = false; for (let j = yy * q; j < Math.min(H, (yy + hh) * q) && !tem; j += 2) for (let i = xx * q; i < Math.min(W, (xx + ww) * q); i += 2) if (dn[j * W + i] === bi) { tem = true; break; } if (!tem) continue;
        const nv = await RegiaoGen.avulsa('regiao', { bioma: b, mistura: P.pura ? 'pouca' : 'media', agua: 'nenhuma', caminho: 'nenhum', pontos: [], sozinha: 'nada', W: ww, H: hh }, 1 + (P.seed + bi * 97 + xx * 3 + yy * 5) % 2147483000, hora); if (!nv) continue; RegiaoGen.escala(nv, c);
        const C2 = PixelMapa.decodar(nv.px), A2 = PixelMapa.altDe(nv.px), W2 = nv.px.W * q, H2 = nv.px.H * q, meu = (x, y) => { const i = Math.floor(x * q), j = Math.floor(y * q); return i >= 0 && j >= 0 && i < W && j < H && dn[j * W + i] === bi; };
        for (let j = 0; j < H2; j++) for (let i = 0; i < W2; i++) { const I = i + xx * q, J = j + yy * q; if (I >= W || J >= H) continue; const k = J * W + I; if (dn[k] !== bi || (so && (!NAT.has(M.ch[k]) || M.ch[k] === AG))) continue; M.ch[k] = C2[j * W2 + i]; if (A2 && !so) M.alt[k] = A2[j * W2 + i]; }
        for (const o of nv.px.o || []) { const m = RegiaoGen.meioPeca(o); if (!m || !meu(m[0] + xx, m[1] + yy)) continue; if (so) { const k = Math.floor((m[1] + yy) * q) * W + Math.floor((m[0] + xx) * q); if (!NAT.has(M.ch[k]) || M.ch[k] === AG) continue; } const n = o.slice(); PixelMapa.andaPeca(n, xx, yy); M.o.push(n); }
        for (const key of ['tokens', 'walls', 'lights', 'shapes']) for (const o of nv[key] || []) { if (so && key !== 'tokens') continue; const m = RegiaoGen.meioDe(key, o, c); if (o.prop === 'chegada' || (o.prop && Props.P[o.prop] && Props.P[o.prop].marca) || !meu(m[0] / c + xx, m[1] / c + yy)) continue; Gerador.deslocar(o, xx * c, yy * c); o.id = uid('rn'); M.sc[key].push(o); }
        await new Promise(r => setTimeout(r, 0));
      }
    }
  }
  const cel = (P, b) => [(b % P.n) * Q + (P.ox || 0), ((b / P.n) | 0) * Q + (P.oy || 0)];
  // a parte do plano já existe no mapa? (metade dela, ou mais, está dentro da cena)
  function existe(P, sc, b) { const [x, y] = cel(P, b), w = Math.min(sc.cols, x + Q) - Math.max(0, x), h2 = Math.min(sc.rows, y + Q) - Math.max(0, y); return w > 0 && h2 > 0 && w * h2 >= Q * Q * 0.5; }
  // o que o plano pede de novo, e se isso mexe no que já existe → { algo, velho: [frases] }
  function pedidos(P, sc) {
    const novos = P.ps.filter(p => p.t === 'l' && !(P.fo && P.fo[p.id])), dentro = pts => pts.some(p => { const [x, y] = som(P, p); return x > 0 && y > 0 && x < sc.cols && y < sc.rows; }), velho = [], n = (l, um, varios) => { if (l.length) velho.push(l.length === 1 ? um : l.length + ' ' + varios); };
    n(novos.filter(p => existe(P, sc, p.b)), 'um lugar novo', 'lugares novos'); n((P.bi || []).filter(b => existe(P, sc, b)), 'uma troca de bioma', 'trocas de bioma'); n((P.al || []).filter(a => dentro(a.pts || [[a.x, a.y]])), 'uma mudança de relevo', 'mudanças de relevo'); n((P.ar || []).filter(a => dentro(a.pts)), 'uma área pintada', 'áreas pintadas'); n((P.ri || []).filter(a => dentro(a.pts)), 'um caminho ou construção', 'caminhos ou construções'); n((P.li || []), 'uma ligação entre lugares', 'ligações entre lugares');
    return { algo: !!(novos.length || (P.nv || []).length || (P.bi || []).length || (P.al || []).length || (P.ar || []).length || (P.ri || []).length || (P.li || []).length), novos, velho };
  }
  /* põe tudo num mapa que já existe → a cena mudada (uma cópia), com o plano dentro. diz(texto, 0 a 1): o andamento */
  async function mexe(sc, P0, diz) {
    const passo = async (t, u) => { if (diz) diz(t, u); await new Promise(r => setTimeout(r, 0)); await new Promise(r => setTimeout(r, 0)); }, cp = JSON.parse(JSON.stringify(sc)), P = JSON.parse(JSON.stringify(P0)), hora = cp.tone; P.fo = P.fo || {}; const { novos } = pedidos(P, sc); cp.plano = P;
    // 1. até onde o mapa vai
    let x0 = 0, y0 = 0, x1 = sc.cols, y1 = sc.rows; for (const b of P.nv || []) { const [x, y] = cel(P, b); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + Q); y1 = Math.max(y1, y + Q); }
    x0 = Math.max(x0, sc.cols - 400); y0 = Math.max(y0, sc.rows - 400); x1 = Math.min(x1, x0 + 400); y1 = Math.min(y1, y0 + 400); const W = x1 - x0, H = y1 - y0, dx = -x0, dy = -y0, cresce = W !== sc.cols || H !== sc.rows, velhoPx = cp.px, c = cp.cell; let M;
    if (cresce) { await passo('O mapa cresce', 0.05); Gerador.moverTudo(cp, dx * c, dy * c); cp.cols = W; cp.rows = H; const px = PixelMapa.juntar([velhoPx], [[dx, dy]], W, H); for (const k of ['arrimo', 'ra', 'reg', 'sub']) if (velhoPx[k] != null) px[k] = velhoPx[k]; px.n = (velhoPx.n || 0) + 1; cp.px = px; if (Array.isArray(cp.andaresJ)) for (const a of cp.andaresJ) { a.x0 += dx; a.x1 += dx; if (a.y1 != null) { a.y0 += dy; a.y1 += dy; } } }
    M = RegiaoGen.abre(cp); const q = M.q, VX = [dx, dy, dx + sc.cols, dy + sc.rows], dentro = (x, y) => x >= VX[0] && y >= VX[1] && x < VX[2] && y < VX[3];
    if (cresce) {
      const em = new Uint8Array(M.W * M.H); for (let j = 0; j < M.H; j++) for (let i = 0; i < M.W; i++) if (!dentro((i + 0.5) / q, (j + 0.5) / q)) em[j * M.W + i] = 1;
      await natureza(M, P, em, false, hora, passo);
      // a franja: o chão (e a altura) da beira de antes entra em manchas na parte nova
      const nz = RegiaoGen.ruido(P.seed + 41), F = 3.2; cada(M, [VX[0] - F - 1, VX[1] - F - 1, VX[2] + F + 1, VX[3] + F + 1], (x, y, k) => { if (dentro(x, y)) return; const X = clamp(x, VX[0] + 0.3, VX[2] - 0.3), Y = clamp(y, VX[1] + 0.3, VX[3] - 0.3), d = Math.hypot(x - X, y - Y) / F, z = Math.floor(Y * q) * M.W + Math.floor(X * q), v = M.ch[z]; if (d > 1 || nz(x / 1.9, y / 1.9) < d * 0.95) return; if (NAT.has(v) && v !== AG) M.ch[k] = v; M.alt[k] = Math.sign(M.alt[z]) * Math.max(0, Math.abs(M.alt[z]) - Math.floor(d * 3)); });
    }
    // 2. o bioma trocado no que já existe
    const bi = (P.bi || []).filter(b => existe(P, cp, b)); if (bi.length) { const s = new Set(bi), em = new Uint8Array(M.W * M.H), D = RegiaoGen.dono(P); for (let j = 0; j < M.H; j++) for (let i = 0; i < M.W; i++) { const x = (i + 0.5) / q, y = (j + 0.5) / q; if (dentro(x, y) && s.has(D(x - (P.ox || 0), y - (P.oy || 0)))) em[j * M.W + i] = 1; } const no = (x, y) => em[Math.floor(y * q) * M.W + Math.floor(x * q)]; M.o = M.o.filter(o => !((PLANTA.includes(o[0]) || o[0] === 'flora') && no(o[1], o[2]))); M.sc.tokens = M.sc.tokens.filter(t => !(t.prop && MIUDO.test(t.prop) && no(t.x / c + 0.5, t.y / c + 0.5))); await natureza(M, P, em, true, hora, passo); }
    await passo('O relevo', 0.55); if ((P.al || []).length || (P.ri || []).some(r => r.t === 'canion')) { const px = Object.assign({}, cp.px, { c: PixelMapa.encodar(M.ch), o: M.o }); if (!cp.px.ra) M.alt = Int8Array.from(PixelMapa.rioDesce(px, Int8Array.from(M.alt))); } relevo(M, P); areas(M, Object.assign({}, P, { ar: (P.ar || []).filter(a => a.k !== 'borracha') }));
    // 3. os rios e as estradas que chegavam na beira seguem pela parte nova
    const saem = []; if (cresce) { const r = RegiaoGen.rng(P.seed + 77); for (const [l, tem] of [['n', dy > 0], ['s', y1 > sc.rows], ['l', x1 > sc.cols], ['o', dx > 0]]) if (tem) for (const f of Emenda.bordaDe(velhoPx, l)) { const lg = (f.t1 - f.t0) / (velhoPx.q || 2); if (lg > 12) continue; const t = (f.t0 + f.t1) / 2 / (velhoPx.q || 2), v = (r() - 0.5) * 20, A = l === 'n' ? [VX[0] + t, VX[1] + 0.5] : l === 's' ? [VX[0] + t, VX[3] - 0.5] : l === 'o' ? [VX[0] + 0.5, VX[1] + t] : [VX[2] - 0.5, VX[1] + t], B = l === 'n' ? [A[0] + v, -1] : l === 's' ? [A[0] + v, H + 1] : l === 'o' ? [-1, A[1] + v] : [W + 1, A[1] + v]; saem.push([f.c === 1 ? (lg > 2.4 ? 'rio' : 'riacho') : lg > 1.4 ? 'estrada' : 'trilha', RegiaoGen.curva(A, B, P.seed + Math.round(t * 31))]); } }
    for (const [t, pts] of saem) if (CORRE.has(t)) RegiaoGen.via(M, t, pts, P.seed); const riscos = (P.ri || []).map((r, i) => [r.t, () => RegiaoGen.miudo(RegiaoGen.alisa(r.pts.map(p => som(P, p)))), P.seed + 40 + i, r]);
    for (const [t, pts, s] of riscos) if (CORRE.has(t)) RegiaoGen.via(M, t, pts(), s);
    // 4. os lugares novos
    for (const [i, p] of novos.entries()) { await passo('Os lugares: ' + p.no, 0.6 + 0.25 * i / novos.length); M.evita = existe(P, { cols: 1e9, rows: 1e9 }, p.b) && (() => { const [x, y] = cel(P, p.b), w = Math.min(VX[2], x + Q) - Math.max(VX[0], x), h2 = Math.min(VX[3], y + Q) - Math.max(VX[1], y); return w > 0 && h2 > 0 && w * h2 >= Q * Q * 0.5; })() ? null : VX; const F = await RegiaoGen.lugar(M, P, p, hora); if (F) P.fo[p.id] = F.map(v => Math.round(v * 10) / 10); }
    await passo('Os caminhos', 0.88); for (const [t, pts, s] of saem) if (CAMINHO.has(t)) { RegiaoGen.via(M, t, pts, P.seed + 3); rampas(M, pts, 2); void s; } for (const [t, pts, s] of riscos) if (CAMINHO.has(t)) { const l = pts(); RegiaoGen.via(M, t, l, s); rampas(M, l, t === 'estrada' ? 2 : 1.1); }
    for (const [i, [a, b, t]] of (P.li || []).entries()) { const pt = id => P.fo[id] || (id === 'ini' && P.ini != null ? som(P, RegiaoGen.centro(P, P.ini)) : null), A = pt(a), B = pt(b); if (A && B) { const l = RegiaoGen.curva(RegiaoGen.ponta(A, B), RegiaoGen.ponta(B, A), P.seed + 60 + i); RegiaoGen.via(M, t || 'trilha', l, P.seed + 60 + i); rampas(M, l, 2); } }
    for (const [t, , s, r] of riscos) if (ehLinha(t)) linha(M, P, r, s); areas(M, Object.assign({}, P, { ar: (P.ar || []).filter(a => a.k === 'borracha') })); rios(M); RegiaoGen.fecha(M);
    // 5. a parte nova nasce coberta: os jogadores descobrem andando
    if (cresce) { const tx = cp.fogOps.some(o => o.k === 'all') && cp.fog && cp.fog.manual; cp.fog = Object.assign({}, cp.fog, { manual: true }); if (!tx) for (const [a, b, w, h2] of [[0, 0, W, VX[1]], [0, VX[3], W, H - VX[3]], [0, VX[1], VX[0], sc.rows], [VX[2], VX[1], W - VX[2], sc.rows]]) if (w > 0 && h2 > 0) cp.fogOps.push({ id: uid('fg'), m: 'h', k: 'rect', x: a * c, y: b * c, w: w * c, h: h2 * c }); P.nevoa = true; }
    if (cp.px.bio) { cp.px.bios = [[cp.px.bio, dx, dy, sc.cols, sc.rows]]; delete cp.px.bio; } if (cresce || bi.length) cp.px.bios = (cp.px.bios || []).concat((P.nv || []).concat(bi).map(b => [P.bio[b], ...cel(P, b), Q, Q])).slice(-40);
    Pixelizar.barracasEmObjeto(cp); delete cp.gerado; for (const k of ['nv', 'bi', 'al', 'ar', 'ri', 'li']) P[k] = []; P.nv = undefined; P.bi = undefined; if (diz) diz('Pronto', 1); return normalizeScene(cp) || cp;
  }
  return { PECAS, AREAS, LINHAS, COR, CORRE, CAMINHO, ehLinha, relevo, rampas, areas, linha, rios, existe, cel, pedidos, mexe, limpa, som };
})();
