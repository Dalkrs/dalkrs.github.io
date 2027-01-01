/* ---------------------------------------------------------------
   10g2c. O ESGOTO DE VERDADE E A PEDREIRA DE OSSOS (lote 562) — em vez de salas ligadas por corredores, a planta é a da água. 1 quadrado = 1,5 m.
   Os jeitos do esgoto:
   · galeria   a galeria grande: o canal fundo no meio e a passarela dos dois lados; os ramais menores chegam dos lados; um poço de areia, mais largo
   · rede      a rede embaixo da cidade: um túnel principal e os ramais na grade das ruas de cima, com as ligações das casas
   · romano    o esgoto antigo de pedra: o canal alarga rio abaixo, desvia de um alicerce e recebe os canais estreitos dos lados
   · medieval  o dreno de mosteiro: uma galeria de pedra baixa e torta, sem passarela (a água rasa corre no chão), que alarga perto do rio; os canos das latrinas
   · camaras   as câmaras de água: o salão de pilares, a câmara da represa (a crista é o caminho) e o poço da cheia
   · ossos     o esgoto que dá, por uma parede quebrada, nas catacumbas de pedreira
   A pedreira de ossos (tipo 'pedreira', na aba Catacumbas): a oficina larga com os pilares deixados na rocha, as galerias compridas e estreitas, os
   corredores com paredes de ossos, a cripta com o pilar de ossos e a fonte redonda.
   A água funda fecha o caminho: a conta do fim põe pontes até se chegar a pé a tudo.
   --------------------------------------------------------------- */
const EsgotoReal = (() => {
  const ROCHA = 0, SALA = 1, CORREDOR = 2, AGUA = 3, PONTE = 6, D4 = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const JEITOS = [['galeria', 'Galeria grande', 'O canal fundo no meio, com passarela dos dois lados, e os ramais que chegam nele'], ['rede', 'Rede embaixo da cidade', 'Um túnel principal e os ramais, na grade das ruas de cima'], ['romano', 'Antigo de pedra', 'O canal coberto por abóbada, que alarga rio abaixo'],
    ['medieval', 'Dreno medieval', 'Baixo, estreito e torto, sem passarela: a água é rasa e corre no chão'], ['camaras', 'Câmaras de água', 'Salões com pilares, a represa com a comporta e o poço da cheia'], ['ossos', 'Com catacumbas', 'Uma parede quebrada liga o esgoto às catacumbas de ossos']];
  const valido = v => (JEITOS.some(x => x[0] === v) ? v : '');
  const jeitoDe = (seed, v) => valido(v) || JEITOS[(Math.imul((seed >>> 0) ^ 0x2f6e2b1, 2654435761) >>> 8) % JEITOS.length][0];

  function nivel(C, K) {
    const { G, W, H, r, p, ri, pick, embaralha } = C, osso = p.tipo === 'pedreira', jeito = osso ? 'pedreira' : jeitoDe(p.seed, p.jeito);
    p.planta = jeito; p.clima406 = 1; delete p.variantes; delete p.especiais; p.raso = []; p.pontesPx = []; p.ossosPx = []; p.pilaresPx = [];
    const N = W * H, chao = new Uint8Array(N), agua = new Uint8Array(N), raso = new Uint8Array(N), ped = new Uint8Array(N), id = (x, y) => y * W + x, den = (x, y) => x > 0 && y > 0 && x < W - 1 && y < H - 1;
    const fx = r() < 0.5, fy = r() < 0.5, X = x => (fx ? W - 1 - x : x), Y = y => (fy ? H - 1 - y : y);      // (o desenho sai espelhado metade das vezes)
    const ret = (M, x0, y0, x1, y1, v) => { for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) { const a = X(x), b = Y(y); if (den(a, b)) M[id(a, b)] = v == null ? 1 : v; } };
    /* um canal: a linha (só trechos retos), a largura da água, a passarela de um lado e do outro; seco: 0 água funda, 1 rasa */
    function canal(pts, w, a, b, seco) { const m = (w - 1) >> 1, n = w - 1 - m; for (let i = 0; i + 1 < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], ax = Math.min(x0, x1), bx = Math.max(x0, x1), ay = Math.min(y0, y1), by = Math.max(y0, y1); ret(chao, ax - m - a, ay - m - a, bx + n + b, by + n + b); if (w) ret(seco ? raso : agua, ax - m, ay - m, bx + n, by + n); } }
    const corredor = (pts, l) => { for (let i = 0; i + 1 < pts.length; i++) ret(chao, pts[i][0], pts[i][1], pts[i + 1][0] + (pts[i][0] === pts[i + 1][0] ? l - 1 : 0), pts[i + 1][1] + (pts[i][1] === pts[i + 1][1] ? l - 1 : 0)); };
    const P = p.tamanho === 'pequeno', GR = p.tamanho === 'grande', marcos = [], extra = [];
    const sangradouro = (x, y) => marcos.push({ k: 'saida', x: X(x), y: Y(y) });

    /* ---------------- os desenhos ---------------- */
    function galeria(x0, x1, cheio) {
      const w = GR ? 3 : 2, L = x1 - x0, ya = Math.round(H * (0.36 + r() * 0.28)), q = clamp(ya + pick([-1, 1]) * ri(4, P ? 5 : 8), 9, H - 10), xa = x0 + Math.round(L * (0.28 + r() * 0.12)), xb = x0 + Math.round(L * (0.64 + r() * 0.12)), dobra = r() < 0.72;
      const pts = dobra ? [[x0, ya], [xa, ya], [xa, q], [xb, q], ...(cheio && r() < 0.6 ? [[xb, ya], [x1, ya]] : [[x1, q]])] : [[x0, ya], [x1, ya]]; canal(pts, w, 1, 1); sangradouro(x1, pts[pts.length - 1][1]);
      const yEm = x => { for (let i = 0; i + 1 < pts.length; i++) if (pts[i][1] === pts[i + 1][1] && x >= pts[i][0] + 3 && x <= pts[i + 1][0] - 3) return pts[i][1]; return null; };
      // o poço de areia: um pedaço mais largo, onde a areia assenta
      for (let t = 0; t < 12; t++) { const x = x0 + 4 + ri(0, Math.max(1, L - 14)), y = yEm(x), y2 = yEm(x + 5); if (y == null || y !== y2) continue; canal([[x, y], [x + 5, y]], w + 2, 1, 1); marcos.push({ k: 'areia', x: X(x + 2), y: Y(y) }); break; }
      const ra = []; for (let x = x0 + ri(3, 6); x < x1 - 3; x += ri(7, P ? 9 : 11)) { const y = yEm(x); if (y == null) continue; for (const v of r() < 0.45 ? [-1, 1] : [pick([-1, 1])]) { const f = v < 0 ? ri(3, 5) : H - 1 - ri(3, 5); if (Math.abs(f - y) > 6) { canal([[x, y], [x, f]], 1, 1, 1); ra.push([x, f, v]); } } }
      for (const v of [-1, 1]) { const l = ra.filter(z => z[2] === v).sort((a, b) => a[0] - b[0]); for (let i = 0; i + 1 < l.length; i++) if (r() < 0.55) { canal([[l[i][0], l[i][1]], [l[i + 1][0], l[i][1]], [l[i + 1][0], l[i + 1][1]]], 1, v > 0 ? 1 : 0, v > 0 ? 0 : 1); } }
    }
    function rede(x0, x1) {
      const nc = P ? 3 : GR ? 5 : 4, nl = P ? 2 : 3, xs = Array.from({ length: nc }, (_, k) => Math.round(x0 + 2 + (x1 - x0 - 4) * k / (nc - 1)) + (k && k < nc - 1 ? ri(-2, 2) : 0)), ys = Array.from({ length: nl }, (_, k) => Math.round(5 + (H - 11) * k / (nl - 1)) + (k && k < nl - 1 ? ri(-2, 2) : 0)), m = nl === 3 ? 1 : ri(0, 1);
      const as = []; for (let j = 0; j < nl; j++) for (let i = 0; i + 1 < nc; i++) if (j !== m) as.push([i, j, i + 1, j]); for (let i = 0; i < nc; i++) for (let j = 0; j + 1 < nl; j++) as.push([i, j, i, j + 1]);
      // a rua principal inteira; das outras, as que ligam tudo e mais algumas: sobram quarteirões de tamanhos diferentes
      const pai = Array.from({ length: nc * nl }, (_, k) => (Math.floor(k / nc) === m ? m * nc : k)), raiz = a => (pai[a] === a ? a : raiz(pai[a])); for (const [a, b, c, d] of embaralha(as)) { const u = raiz(b * nc + a), v = raiz(d * nc + c); if (u === v && r() < 0.5) continue; pai[u] = v; const l = r() < 0.5; canal([[xs[a], ys[b]], [xs[c], ys[d]]], 1, l ? 1 : 0, l ? 0 : 1); }
      canal([[x0, ys[m]], [x1, ys[m]]], GR ? 3 : 2, 1, 1); sangradouro(x1, ys[m]);
    }
    function romano() {
      const y0 = Math.round(H * (0.3 + r() * 0.15)), y1 = clamp(y0 + ri(6, P ? 8 : 12), 8, H - 8), a = 3, b = Math.round(W * 0.3), c = Math.round(W * 0.62), f = W - 4, s = ri(4, 5);
      canal([[a, y0], [b, y0], [b, y1]], 1, 1, 1); canal([[b, y1], [c, y1]], 2, 1, 1);
      // o desvio: o canal contorna o alicerce de um prédio
      const v = y1 > H / 2 ? -1 : 1, y2 = clamp(y1 + v * s, 7, H - 8); canal([[c, y1], [c, y2], [c + 6, y2], [c + 6, y1], [f, y1]], 3, 1, 1); marcos.push({ k: 'alicerce', x: X(c + 3), y: Y(y1) }); sangradouro(f, y1);
      // os canais estreitos dos lados: um quadrado, com a água rasa
      for (let x = a + 3, n = 0; x < f - 4 && n < (P ? 5 : 8); x += ri(5, 8), n++) { const y = x < b - 2 ? y0 : x > b + 2 && x < c - 3 ? y1 : x > c + 9 ? y1 : null; if (y == null) continue; const d = pick([-1, 1]), fm = d < 0 ? ri(3, 4) : H - 1 - ri(3, 4), me = Math.round((y + fm) / 2), x2 = clamp(x + ri(-3, 3), 3, W - 4); canal([[x, y + d * 2], [x, me], [x2, me], [x2, fm]], 1, 0, 0, 1); }
    }
    function medieval() {
      // o tronco: torto, estreito no começo, com dois quadrados perto do rio
      const pts = [[3, Math.round(H * (0.25 + r() * 0.5))]]; let x = 3; while (x < W - 14) { x = Math.min(W - 12, x + ri(5, 9)); const y = pts[pts.length - 1][1], n = clamp(y + pick([-1, 1]) * ri(3, 6), 5, H - 7); pts.push([x, y], [x, n]); } const fy2 = pts[pts.length - 1][1];
      canal(pts, 1, 0, 0, 1); const meio = pts.length >> 1; canal(pts.slice(meio), 2, 0, 0, 1); canal([[x, fy2], [W - 8, fy2]], 2, 0, 0, 1); canal([[W - 7, fy2 - 1], [W - 5, fy2 - 1]], 4, 1, 1); sangradouro(W - 4, fy2); p.grades = []; for (const k of [1, meio]) { const [a, b] = pts[k]; p.grades.push([X(a), Y(b)]); }
      // os drenos da cozinha, das latrinas, do lavatório: curtos, cada um com a sua curva
      for (let i = 1; i < pts.length - 1; i += 1) { const [a, b] = pts[i], d = pts[i + 1] && pts[i + 1][1] > b ? -1 : pts[i - 1][1] < b ? 1 : pick([-1, 1]); if (r() < 0.25) continue; const f = clamp(b + d * ri(5, 11), 3, H - 4), a2 = clamp(a + pick([-1, 1]) * ri(2, 4), 3, W - 11), m2 = Math.round((b + f) / 2); canal([[a, b], [a, m2], [a2, m2], [a2, f]], 1, 0, 0, 1); extra.push([X(a2), Y(f)]); }
    }
    function camaras() {
      const aw = P ? 11 : GR ? 20 : 17, ah = P ? 10 : 13, ax = 3, ay = clamp(ri(3, H - ah - 4), 3, H - ah - 3), bw = P ? 9 : 12, bh = P ? 8 : 10, bx = W - bw - 4, by = ay > H / 2 - ah / 2 ? 3 + ri(0, 2) : H - bh - 4 - ri(0, 2), cw = P ? 7 : 9, cx = clamp(Math.round(W * 0.55) - 3, ax + aw + 3, bx - cw + 2), cy = by < H / 2 ? H - cw - 3 : 3;
      const ya = ay + (ah >> 1), yb = by + (bh >> 1); canal([[ax + aw - 2, ya], [Math.round((ax + aw + bx) / 2), ya], [Math.round((ax + aw + bx) / 2), yb], [bx + 1, yb]], 2, 1, 1); const xc = cx + (cw >> 1); canal([[Math.round((ax + aw + bx) / 2), ya], [xc, ya], [xc, cy + (cy < H / 2 ? cw - 2 : 1)]], 1, 1, 1);
      // o salão de pilares: a passarela em volta, a água no meio, um pilar a cada três quadrados
      ret(chao, ax, ay, ax + aw - 1, ay + ah - 1); ret(agua, ax + 1, ay + 1, ax + aw - 2, ay + ah - 2); for (let y = ay + 3; y < ay + ah - 2; y += 3) for (let x = ax + 3; x < ax + aw - 2; x += 3) { ret(agua, x, y, x, y, 0); ret(chao, x, y, x, y, 0); p.pilaresPx.push([X(x), Y(y), 1, 1]); }
      const pm = ay + 3 + 3 * Math.floor((ah - 4) / 6) + 1; for (let x = ax + 1; x < ax + aw - 1; x++) { ret(agua, x, pm, x, pm, 0); ret(ped, x, pm, x, pm, 2); }      // (a passarela que corta o salão)
      // a câmara da represa: a água dos dois lados da crista, com a comporta
      ret(chao, bx, by, bx + bw - 1, by + bh - 1); ret(agua, bx + 1, by + 1, bx + bw - 2, by + bh - 2); const xr = bx + Math.round(bw * 0.55); ret(agua, xr, by, xr, by + bh - 1, 0); marcos.push({ k: 'represa', x: X(xr), y: Y(yb) }); sangradouro(bx + bw - 1, yb);
      // o poço da cheia
      ret(chao, cx, cy, cx + cw - 1, cy + cw - 1); ret(agua, cx + 2, cy + 2, cx + cw - 3, cy + cw - 3); marcos.push({ k: 'queda', x: X(xc), y: Y(cy + (cw >> 1)) });
    }
    /* a pedreira, na faixa de x0 a x1 */
    function pedreira(x0, x1, liga) {
      const pil = [], L = x1 - x0, M = (x, y) => ret(ped, x, y, x, y), sd = (p.seed % 997) + 3, ru = Fortes.kit.ruido, oes = r() < 0.5 && !liga;
      const lo = Math.round(L * (L < 26 ? 0.44 : 0.4)), ox0 = oes ? x1 - lo : x0, ox1 = oes ? x1 : x0 + lo, qx0 = oes ? x0 : x0 + lo + 3, qx1 = oes ? x1 - lo - 3 : x1;
      // a oficina: o vazio largo e baixo, com a beira irregular e os pilares que os pedreiros deixaram
      const mx = (ox0 + ox1) / 2, hy0 = 3, hy1 = H - 4, my = (hy0 + hy1) / 2, rx = (ox1 - ox0) / 2, ry = (hy1 - hy0) / 2 * (0.62 + r() * 0.2); for (let y = hy0; y <= hy1; y++) for (let x = Math.ceil(ox0); x <= ox1; x++) { const e = Math.hypot((x - mx) / rx, (y - my) / ry) + (ru(x, y, 4, sd) - 0.5) * 0.5; if (e < 0.92) { ret(chao, x, y, x, y); M(x, y); } }
      for (let y = Math.round(my - ry) + 2; y < my + ry - 1; y += 4) for (let x = Math.round(ox0) + 2 + ((y / 4) & 1) * 2; x < ox1 - 1; x += 4) { const a = x + ri(0, 1), b = y + ri(0, 1), w = r() < 0.4 ? 1 : 0, v = r() < 0.3 ? 1 : 0; ret(chao, a, b, a + w, b + v, 0); pil.push([a, b, w, v]); }
      // (o pilar só conta se ficou inteiro no meio do vazio)
      for (const [a, b, w, v] of pil) { let n = 0; for (let y = b - 1; y <= b + v + 1; y++) for (let x = a - 1; x <= a + w + 1; x++) if (chao[id(X(x), Y(y))]) n++; if (n === (w + 3) * (v + 3) - (w + 1) * (v + 1)) p.pilaresPx.push([Math.min(X(a), X(a + w)), Math.min(Y(b), Y(b + v)), w + 1, v + 1]); }
      // o ossuário: os corredores em volta dos blocos de rocha, com as paredes de ossos
      const nx = Math.max(1, Math.round((qx1 - qx0) / 8)), ny = Math.max(2, Math.round((H - 8) / 8)), xs = Array.from({ length: nx + 1 }, (_, k) => Math.round(qx0 + (qx1 - 1 - qx0) * k / nx) + (k && k < nx ? ri(-1, 1) : 0)), ys = Array.from({ length: ny + 1 }, (_, k) => Math.round(4 + (H - 10) * k / ny) + (k && k < ny ? ri(-1, 1) : 0)), cor = (a, b, c, d) => { ret(chao, a, b, c, d); ret(ped, a, b, c, d, 3); };
      for (let j = 0; j <= ny; j++) for (let i = 0; i < nx; i++) if (j === 0 || j === ny || r() < 0.72) cor(xs[i], ys[j], xs[i + 1] + 1, ys[j] + 1); for (let i = 0; i <= nx; i++) for (let j = 0; j < ny; j++) if (i === 0 || i === nx || r() < 0.72) cor(xs[i], ys[j], xs[i] + 1, ys[j + 1] + 1);
      // a cripta redonda com o pilar de ossos, e a fonte
      const redondo = (ccx, ccy, rr, k) => { for (let y = Math.floor(ccy - rr); y <= ccy + rr; y++) for (let x = Math.floor(ccx - rr); x <= ccx + rr; x++) if (Math.hypot(x + 0.5 - ccx, y + 0.5 - ccy) <= rr) { ret(chao, x, y, x, y); ret(ped, x, y, x, y, 4); } marcos.push({ k, x: X(Math.floor(ccx)), y: Y(Math.floor(ccy)), r: rr }); };
      const cs = embaralha([].concat(...xs.slice(0, nx).map((a, i) => ys.slice(0, ny).map((b, j) => [(a + xs[i + 1]) / 2 + 1, (b + ys[j + 1]) / 2 + 1])))); if (cs[0]) redondo(Math.round(cs[0][0]) + 0.5, Math.round(cs[0][1]) + 0.5, 3.6, 'cripta'); if (cs[1]) redondo(Math.round(cs[1][0]) + 0.5, Math.round(cs[1][1]) + 0.5, 2.6, 'fonte');
      // as galerias compridas e estreitas, da oficina ao ossuário, uma em cima e outra embaixo
      for (const k of [1, ny - 1].filter((v, i, a) => a.indexOf(v) === i)) { const y = clamp(Math.round(my + (k === 1 ? -1 : 1) * ry * 0.45), 5, H - 6), xo = oes ? Math.round(ox0 + 3) : Math.round(ox1 - 3), xq = oes ? xs[nx] : xs[0], g = Math.round((xo + xq) / 2); corredor([[xo, y], [g, y], [g, ys[k]], [xq, ys[k]]].map(z => z), 1); }
      if (liga) { const y = liga[1]; let x = liga[0]; const cheg = []; while (x < W - 3 && !(chao[id(X(x), Y(y))] && ped[id(X(x), Y(y))])) { cheg.push(x); x++; } if (x < W - 3) { ret(chao, liga[0], y, x, y); marcos.push({ k: 'buraco', x: X(liga[0] + Math.max(1, cheg.length >> 1)), y: Y(y) }); } }
    }
    const pedra = () => { let a = [1e9, 0, 0]; const m = Math.round(W * 0.46); galeria(3, m, false); // a casa da passarela mais a leste, no meio da altura, é onde a parede quebrou
      for (let y = 6; y < H - 6; y++) for (let x = m + 4; x > m - 4; x--) if (chao[id(X(x), Y(y))] && !agua[id(X(x), Y(y))]) { const d = Math.abs(y - H / 2) - x * 3; if (d < a[0]) a = [d, x + 1, y]; break; } pedreira(m + 5, W - 3, [a[1], a[2]]); };
    if (jeito === 'pedreira') pedreira(3, W - 3, null); else if (jeito === 'ossos') pedra(); else if (jeito === 'galeria') galeria(3, W - 4, true); else if (jeito === 'rede') rede(3, W - 4); else if (jeito === 'romano') romano(); else if (jeito === 'medieval') medieval(); else camaras();

    for (let k = 0; k < N; k++) G.g[k] = chao[k] ? (agua[k] ? AGUA : CORREDOR) : ROCHA;
    const at = (x, y) => G.at(x, y), seco = (x, y) => { const v = at(x, y); return v === CORREDOR || v === SALA || v === PONTE; };

    /* ---------------- as pontes: até tudo se alcançar a pé ---------------- */
    function partes() { const L = new Int32Array(N), ts = [0]; let n = 0; for (let k = 0; k < N; k++) if (!L[k] && seco(k % W, (k / W) | 0)) { n++; const f = [k]; L[k] = n; for (let i = 0; i < f.length; i++) { const x = f[i] % W, y = (f[i] / W) | 0; for (const [a, b] of D4) { const q = id(x + a, y + b); if (den(x + a, y + b) && !L[q] && seco(x + a, y + b)) { L[q] = n; f.push(q); } } } ts.push(f.length); } return { L, n, ts }; }
    function ponte(x, y, dx, dy, n) { for (let i = 0; i < n; i++) G.pos(x + dx * i, y + dy * i, PONTE); p.pontesPx.push([x, y, dx, dy, n]); }
    // de cada casa seca na beira da água, olha reto até a outra margem
    function vaos(L, max) { const out = []; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (seco(x, y)) for (const [dx, dy] of [[1, 0], [0, 1]]) { let n = 0; while (at(x + dx * (n + 1), y + dy * (n + 1)) === AGUA) n++; if (!n || n > max) continue; const fx2 = x + dx * (n + 1), fy2 = y + dy * (n + 1); if (seco(fx2, fy2)) out.push([x + dx, y + dy, dx, dy, n, L[id(x, y)], L[id(fx2, fy2)]]); } return out; }
    for (let t = 0; t < 40; t++) { const { L, n } = partes(); if (n < 2) break; const v = vaos(L, 30).filter(z => z[5] !== z[6]); if (!v.length) break; const mn = Math.min(...v.map(z => z[4])), b = pick(v.filter(z => z[4] === mn)); ponte(...b.slice(0, 5)); }
    { const { L, n, ts } = partes(); if (n > 1) { const m = ts.indexOf(Math.max(...ts.slice(1))); for (let k = 0; k < N; k++) if (L[k] && L[k] !== m) G.g[k] = ROCHA; } }      // (o pedacinho solto volta a ser rocha)
    // e mais algumas, onde a volta a pé fica comprida
    const passos = (x, y) => { const d = new Int32Array(N).fill(-1), f = [id(x, y)]; d[f[0]] = 0; for (let i = 0; i < f.length; i++) { const a = f[i] % W, b = (f[i] / W) | 0; for (const [u, v] of D4) { const q = id(a + u, b + v); if (d[q] < 0 && seco(a + u, b + v)) { d[q] = d[f[i]] + 1; f.push(q); } } } return d; };
    for (let t = 0, feitas = 0; t < 14 && feitas < (P ? 3 : GR ? 8 : 5); t++) { const v = vaos(partes().L, 4); if (!v.length) break; const b = pick(v), d = passos(b[0] - b[2], b[1] - b[3]); if (d[id(b[0] + b[2] * b[4], b[1] + b[3] * b[4])] > 16) { ponte(...b.slice(0, 5)); feitas++; } }

    /* ---------------- as salas do lado ---------------- */
    const salas = [];
    const cabe = (x, y, w, h2, bx, by) => { if (x < 2 || y < 2 || x + w > W - 2 || y + h2 > H - 2) return false; for (let j = y - 1; j <= y + h2; j++) for (let i = x - 1; i <= x + w; i++) if (at(i, j) !== ROCHA && !(i === bx && j === by)) return false; return true; };
    function lugares(w, h2) { const out = []; for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) if (at(x, y) === CORREDOR) for (const [l, dx, dy] of [['n', 0, 1], ['s', 0, -1], ['o', 1, 0], ['l', -1, 0]]) { const bx = x + dx, by = y + dy; if (at(bx, by) !== ROCHA) continue; const vert = dy !== 0, a = vert ? w : h2; for (const o of [a >> 1, 1, a - 2]) { const sx = vert ? bx - o : dx > 0 ? bx + 1 : bx - w, sy = vert ? (dy > 0 ? by + 1 : by - h2) : by - o; if (cabe(sx, sy, w, h2, bx, by)) { if (at(bx + (vert ? 1 : 0), by + (vert ? 0 : 1)) !== ROCHA || at(bx - (vert ? 1 : 0), by - (vert ? 0 : 1)) !== ROCHA) break; out.push([sx, sy, bx, by, l]); break; } } } return out; }
    function sala(w, h2, papel, nota) {
      let l = lugares(w, h2); if (!l.length && (w > 3 || h2 > 3)) { w = Math.max(3, w - 1); h2 = Math.max(3, h2 - 1); l = lugares(w, h2); } if (!l.length) return null; if (!nota) nota = () => r(); const [x, y, bx, by, lado] = l.map(z => [nota(z[2], z[3]), z]).sort((a, b) => b[0] - a[0])[0][1];
      for (let j = y; j < y + h2; j++) for (let i = x; i < x + w; i++) G.pos(i, j, SALA); G.pos(bx, by, CORREDOR);
      const s = { i: salas.length, x, y, w, h: h2, papel, liga: [], portas: [Object.assign({ lado, fx: bx, fy: by }, lado === 'n' ? { x1: bx, y1: y, x2: bx + 1, y2: y } : lado === 's' ? { x1: bx, y1: y + h2, x2: bx + 1, y2: y + h2 } : lado === 'o' ? { x1: x, y1: by, x2: x, y2: by + 1 } : { x1: x + w, y1: by, x2: x + w, y2: by + 1 })] }; salas.push(s); return s;
    }
    const sai = marcos.find(m => m.k === 'saida'), longe = sai ? (x, y) => Math.hypot(x - sai.x, y - sai.y) + r() * 5 : (x, y) => Math.abs(x - X(0)) + r() * 5, e = sala(4, 4, 'entrada', longe); if (!e) return;
    const pe = e.portas[0], dE = passos(pe.fx, pe.fy), d2 = p.descida ? sala(4, 4, 'descida', (x, y) => { let m = 0; for (const [a, b] of D4) m = Math.max(m, dE[id(x + a, y + b)]); return m + r() * 4; }) : null;
    const PAPEIS = osso || jeito === 'ossos' ? ['tesouro', 'ossario', 'nichos', 'altar', 'deposito', 'ossario', 'esconderijo'] : jeito === 'medieval' ? ['tesouro', 'latrina', 'deposito', 'latrina', 'ratos', 'altar', 'latrina'] : ['tesouro', 'esconderijo', 'ratos', 'bomba', 'deposito', 'guarda', 'ratos', 'vazia'];
    PAPEIS.slice(0, P ? 4 : GR ? 8 : 6).forEach(pp => sala(pp === 'tesouro' ? 3 : ri(3, 5), pp === 'tesouro' ? 3 : ri(3, 4), pp));
    // as ligações das casas: o túnel de um quadrado que sobe até um porão e para
    if (!osso) for (let n = 0, t = 0; t < 260 && n < (P ? 4 : GR ? 10 : 7); t++) { const x = ri(2, W - 3), y = ri(2, H - 3); if (at(x, y) !== CORREDOR) continue; const [dx, dy] = pick(D4), L = ri(2, 5); let ok = true; for (let i = 1; i <= L + 1 && ok; i++) for (const s of [-1, 0, 1]) { const a = x + dx * i + dy * s, b = y + dy * i + dx * s; if (!den(a, b) || (at(a, b) !== ROCHA)) { ok = false; break; } } if (!ok) continue; for (let i = 1; i <= L; i++) G.pos(x + dx * i, y + dy * i, CORREDOR); extra.push([x + dx * L, y + dy * L]); n++; }
    p.salas = salas.map(s => ({ x: s.x, y: s.y, w: s.w, h: s.h, papel: s.papel }));
    p.sobe = K.escada(C, e, true); p.desce = d2 ? K.escada(C, d2, false) : null; if (d2 && !p.desce) return;

    /* ---------------- as paredes, as portas e o que há em cada lugar ---------------- */
    p.paredes = K.paredesDaGrade(G).map(s => Object.assign(s, { k: 'wall' }));
    const tes = salas.find(s => s.papel === 'tesouro'); for (const s of salas) { const pt = s.portas[0], sec = s === tes && p.segredos; if (s !== tes && (s === e || r() < (jeito === 'medieval' || osso ? 0.6 : 0.35))) continue; p.paredes.push(Object.assign({ x1: pt.x1, y1: pt.y1, x2: pt.x2, y2: pt.y2, k: 'door' }, sec ? { secret: true } : null, s === tes && !sec ? { locked: true } : null)); }
    // (a boca de cada sala fica livre)
    for (const s of salas) { const q = s.portas[0]; C.ocupa(q.fx, q.fy, 1, 2); C.ocupa(q.fx + (q.lado === 'o' ? 1 : q.lado === 'l' ? -1 : 0), q.fy + (q.lado === 'n' ? 1 : q.lado === 's' ? -1 : 0), 1, 2); }
    const MOB = Object.assign({}, K.MOBILIA, {
      bomba(c, s) { K.noCanto(c, s, 'canos', 2); K.noCanto(c, s, 'barril'); K.noCanto(c, s, 'ferramentas'); K.encosta(c, s, 'lampiao', 1); },
      latrina(c, s) { for (let i = 0; i < s.w; i++) if (c.livre(s.x + i, s.y) && i % 2 === 0) c.poe('gradeEsgoto', s.x + i, s.y); K.noCanto(c, s, 'lixo'); },
    }); MOB.ratos = (c, s) => { c.poe('ninhoRatos', s.x + (s.w >> 1), s.y + (s.h >> 1)); K.noCanto(c, s, 'lixo'); c.pinta('ossos', { x: s.x + 0.8, y: s.y + s.h - 0.8, n: 2 }); };
    for (const s of salas) if (MOB[s.papel]) MOB[s.papel](C, s);
    // (o que fica no chão não fecha a passagem: em volta dele, as casas livres continuam ligadas entre si)
    const VOLTA = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]], folga = (x, y) => { if (VOLTA.some(([a, b]) => p.objetos.some(q => /^(lixo|ninhoRatos|barril)$/.test(q.id) && Math.floor(q.x) === x + a && Math.floor(q.y) === y + b))) return false; const v = VOLTA.map(([a, b]) => seco(x + a, y + b)); let n = 0; for (let i = 0; i < 8; i += 2) if (v[i] && !(v[(i + 1) % 8] && v[(i + 2) % 8])) n++; return n <= 1; };
    const beiraRocha = (x, y) => D4.find(([a, b]) => at(x + a, y + b) === ROCHA), ROT = ([a, b]) => (b < 0 ? 0 : b > 0 ? 180 : a > 0 ? 90 : 270);
    const poeBeira = (id2, x, y, n) => { const d = beiraRocha(x, y); if (!d || !C.livre(x, y)) return false; if (!C.poe(id2, x, y, 1, ROT(d))) return false; if (n) p.objetos[p.objetos.length - 1].n = n; return true; };
    // as bocas da rua: a escada de ferro e a luz que desce, mais ou menos a cada 50 m (uns 33 quadrados)
    const bocas = []; for (let t = 0, mx2 = osso ? 2 : Math.max(2, Math.round((W + H) / 24)); t < 900 && bocas.length < mx2; t++) { const x = ri(2, W - 3), y = ri(2, H - 3); if (at(x, y) !== CORREDOR || ped[id(x, y)] || !beiraRocha(x, y) || bocas.some(b => Math.hypot(b[0] - x, b[1] - y) < 15)) continue; if (poeBeira('escadaFerro', x, y, osso ? 'O poço da pedreira' : 'A boca da rua (sobe)')) { bocas.push([x, y]); K.luz(C, x + 0.5, y + 0.5, 4, '#c9d8e8', 1.5); } }
    for (const [x, y] of extra) if (at(x, y) === CORREDOR) { if (C.livre(x, y)) C.poe(r() < 0.6 || !folga(x, y) ? 'gradeEsgoto' : 'lixo', x, y); }
    for (const m of marcos) {
      if (m.k === 'saida') { const a = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0, 2], [0, -2], [1, 1], [-1, 1]].map(([i, j]) => [m.x + i, m.y + j]).find(([i, j]) => at(i, j) === AGUA); if (a) { p.objetos.push({ id: 'comporta', x: clamp(a[0] - 0.5, 1, W - 3), y: a[1], s: 2, rot: m.x < 4 || m.x > W - 5 ? (m.x < W / 2 ? 270 : 90) : 0, n: 'A saída para o rio (a grade)' }); } }
      if (m.k === 'represa') { p.objetos.push({ id: 'comporta', x: m.x - 1, y: m.y, s: 2, rot: 90, n: 'A comporta da represa' }); }
      if (m.k === 'buraco') C.pinta('entulho', { x: m.x + 0.5, y: m.y + 0.5, r: 0.8 });
      if (m.k === 'cripta' && at(m.x, m.y) === CORREDOR) { p.ossosPx.push([m.x + 0.5, m.y + 0.5, 0, 0, 1]); C.ocupa(m.x, m.y, 1, 1); G.pos(m.x, m.y, ROCHA); K.luz(C, m.x + 0.5, m.y + 2, 4, '#ffcf8a', 1.5); for (const [a, b] of [[-2, 0], [2, 0]]) C.poe('vela', m.x + a, m.y + b); }
      if (m.k === 'fonte' && at(m.x, m.y) === CORREDOR && C.livre(m.x, m.y)) { C.poe('poco', m.x, m.y); p.objetos[p.objetos.length - 1].n = 'A fonte dos pedreiros'; }
    }
    if (marcos.some(m => m.k === 'cripta')) p.paredes = K.paredesDaGrade(G).map(s => Object.assign(s, { k: 'wall' })).concat(p.paredes.filter(w => w.k === 'door'));
    // as grades do dreno medieval: a passagem inteira fechada por uma porta de ferro
    for (const [x, y] of p.grades || []) if (at(x, y) === CORREDOR) { const h2 = at(x - 1, y) === CORREDOR && at(x + 1, y) === CORREDOR, v = at(x, y - 1) === CORREDOR && at(x, y + 1) === CORREDOR; if (h2 && !v && at(x, y - 1) === ROCHA && at(x, y + 1) === ROCHA) p.paredes.push({ x1: x, y1: y, x2: x, y2: y + 1, k: 'door' }); else if (v && !h2 && at(x - 1, y) === ROCHA && at(x + 1, y) === ROCHA) p.paredes.push({ x1: x, y1: y, x2: x + 1, y2: y, k: 'door' }); }
    // o lixo, os ratos e os ossos pelo caminho; nas paredes, os canos
    for (let k = 0, n = 0; k < 500 && n < Math.round(N / 190); k++) { const x = ri(2, W - 3), y = ri(2, H - 3); if (at(x, y) !== CORREDOR || !C.livre(x, y)) continue; const larga = D4.filter(([a, b]) => seco(x + a, y + b)).length; if (ped[id(x, y)]) { if (larga >= 3) { C.pinta(r() < 0.5 ? 'entulho' : 'ossos', { x: x + 0.5, y: y + 0.5, n: 2, r: 0.7 }); n++; } } else if (larga >= 3 && folga(x, y) && r() < 0.5) { if (C.poe(pick(['lixo', 'ninhoRatos', 'barril']), x, y)) n++; } else { C.pinta('ossos', { x: x + 0.5, y: y + 0.5, n: 2 }); n++; } }
    // as paredes de ossos: dos dois lados dos corredores do ossuário, em trechos
    if (osso || jeito === 'ossos') {
      const PS = [[0, -1], [0, 1], [-1, 0], [1, 0]]; for (const [dx, dy] of PS) { const hz = dy !== 0, A = hz ? H : W, B = hz ? W : H; for (let a = 1; a < A - 1; a++) { let i0 = -1; for (let b = 1; b <= B - 1; b++) { const x = hz ? b : a, y = hz ? a : b, ok = b < B - 1 && ped[id(x, y)] === 3 && at(x, y) === CORREDOR && at(x + dx, y + dy) === ROCHA && !C.oc[id(x, y)]; if (ok && i0 < 0) i0 = b; if (!ok && i0 >= 0) { if (b - i0 >= 2) { const g = 0.21; p.ossosPx.push(hz ? [i0, a + (dy < 0 ? g : 1 - g), b - i0, 0, 0] : [a + (dx < 0 ? g : 1 - g), i0, 0, b - i0, 0]); } i0 = -1; } } } }
      for (let k = 0, n = 0; k < 400 && n < 7; k++) { const x = ri(2, W - 3), y = ri(2, H - 3); if (ped[id(x, y)] === 3 && at(x, y) === CORREDOR && C.livre(x, y) && beiraRocha(x, y) && !p.luzes.some(l => Math.hypot(l.x - x, l.y - y) < 8) && C.poe('vela', x, y)) { K.luz(C, x + 0.5, y + 0.5, 3, '#ffcf8a', 1); n++; } }
    }
    if (p.segredos && K.runas) K.runas(C, tes || null, null); if (p.armadilhas && K.armadilhas) K.armadilhas(C);
    for (let k = 0; k < N; k++) { if (raso[k] && G.g[k] === CORREDOR) p.raso.push(k); } p.pedreiraPx = ped.some(Boolean) ? Array.from(ped).join('') : '';
  }
  const resumo = p => { const a = JEITOS.find(x => x[0] === p.planta); return a ? a[1].toLowerCase() : ''; };
  return { JEITOS, valido, jeitoDe, nivel, resumo };
})();
