/* ---------------------------------------------------------------
   10h2. A EMENDA DO MAPA QUE CONTINUA (lote 316)
   O pedaço novo (Continuar o mapa) nascia sem saber o que chegava na borda: o rio e a estrada paravam na emenda.
   Agora, antes de gerar, olha a borda do mapa de antes: onde a água e os caminhos tocam a borda. O pedaço novo é
   gerado sem rio e sem caminho próprios que cheguem na emenda (só um lago, às vezes), e depois cada rio e cada
   caminho que chegava na borda continua dentro dele: até a água ou o caminho mais perto do pedaço, ou até o outro
   lado, em curva, com a mesma largura. As árvores e as pedras do caminho saem; a água ganha a área de terreno dela.
   --------------------------------------------------------------- */
const Emenda = (() => {
  const AGUA = new Set([97, 73]), VIA = new Set([101, 114, 82]);
  const cls = v => (AGUA.has(v) ? 1 : VIA.has(v) ? 2 : 0);
  /* (lote 387) A estrada de terra pintada à mão (o 't', Terra), às vezes entre paredes de Rocha ('k'): também é caminho
     quando é uma faixa estreita ou tem a rocha dos lados. Na emenda ela continua com a rocha junto. */
  const TERRA = 116, ROCHA = 107;
  const clsT = v => (v === TERRA ? 3 : cls(v));
  // a borda do mapa de antes, do lado pedido: as faixas de água e de caminho que tocam nela
  function bordaDe(px, lado) {
    const q = px.q || 2, W = px.W * q, H = px.H * q, ch = PixelMapa.decodar(px), vert = lado === 'l' || lado === 'o';
    const L = vert ? H : W, em = t => (lado === 'l' ? ch[t * W + W - 1] : lado === 'o' ? ch[t * W] : lado === 's' ? ch[(H - 1) * W + t] : ch[t]);
    const faixas = [];
    for (let t = 0; t < L;) {
      const c = clsT(em(t)); if (!c) { t++; continue; }
      const t0 = t, conta = new Map(); while (t < L && clsT(em(t)) === c) { const v = em(t); conta.set(v, (conta.get(v) || 0) + 1); t++; }
      let mat = 0, n0 = 0; for (const [v, n] of conta) if (n > n0) { n0 = n; mat = v; }
      // a rocha dos lados (a estrada cavada): quantos pixels de cada lado, até 3
      let ra = 0, rb = 0; while (ra < 3 && t0 - 1 - ra >= 0 && em(t0 - 1 - ra) === ROCHA) ra++; while (rb < 3 && t + rb < L && em(t + rb) === ROCHA) rb++;
      const borda = ra || rb ? Math.max(ra, rb) : 0;
      if (c === 3) { if (!borda && t - t0 > 4 * q) continue; faixas.push({ c: 2, t0, t1: t, mat, terra: true, borda }); continue; }      // terra larga sem rocha: é chão, não caminho
      faixas.push({ c, t0, t1: t, mat, borda: c === 2 ? borda : 0 });
    }
    return faixas.filter(f => f.t1 - f.t0 >= (f.c === 1 ? 2 : 1));
  }
  const temAgua = fs => fs.some(f => f.c === 1);
  /* (lote 326) O chão que chega na borda: o bioma do mapa de antes, pelo que se pisa numa faixa junto do lado pedido (a
     água, os caminhos e o que é construído não contam). → { id (o bioma), mat (o código do chão mais comum) } */
  const BIO_DO_MAT = { 120: 'lava', 117: 'corrompida', 122: 'tundra', 81: 'cristais', 121: 'enxofre', 98: 'pantano', 108: 'pantano', 65: 'deserto', 110: 'neve', 73: 'neve', 83: 'savana', 107: 'montanha', 71: 'montanha', 76: 'lava', 46: 'floresta', 103: 'campo', 106: 'campo', 116: 'campo', 70: 'campo' };
  /* (lote 328) Primeiro o que o mapa guarda: o bioma escolhido à mão (px.bio) e os biomas de cada pedaço gerado (px.bios:
     o que encosta mais naquele lado). Só os mapas de antes, sem nada guardado, são adivinhados pelo chão. Um vizinho com
     chão próprio (o deserto, a neve, o pântano…) que cobre mais da metade da borda ganha do bioma guardado: é ele que
     chega na emenda. */
  const PROPRIO = new Set([121, 98, 65, 110, 83, 71, 107, 120, 117, 122, 81]);
  const MAT_DO_BIO = { enxofre: 121, pantano: 98, deserto: 65, neve: 110, savana: 83, montanha: 71, lava: 120, corrompida: 117, tundra: 122, cristais: 81, floresta: 46, selva: 46, campo: 103, costa: 103 };
  function biomaGuardado(px, lado) {
    if (px.bio && typeof Biomas !== 'undefined' && Biomas.BIO[px.bio]) return px.bio;
    if (!Array.isArray(px.bios)) return null;
    const W = px.W, H = px.H, conta = new Map();
    for (const b of px.bios) {
      if (!Array.isArray(b) || typeof Biomas === 'undefined' || !Biomas.BIO[b[0]]) continue;
      const [id, x, y, w, h] = b;
      const toca = lado === 'l' ? (x + w >= W - 0.01 ? Math.min(H, y + h) - Math.max(0, y) : 0) : lado === 'o' ? (x <= 0.01 ? Math.min(H, y + h) - Math.max(0, y) : 0)
        : lado === 's' ? (y + h >= H - 0.01 ? Math.min(W, x + w) - Math.max(0, x) : 0) : (y <= 0.01 ? Math.min(W, x + w) - Math.max(0, x) : 0);
      if (toca > 0) conta.set(id, (conta.get(id) || 0) + toca);
    }
    let id = null, n = 0; for (const [k, v] of conta) if (v > n) { n = v; id = k; }
    return id;
  }
  function biomaDaBorda(px, lado) {
    const guard = biomaGuardado(px, lado), chao = biomaPeloChao(px, lado);
    if (px.bio && guard) return { id: guard, mat: MAT_DO_BIO[guard] || chao.mat, como: 'escolhido' };
    if (guard) {
      // (o cascalho e a rocha não contam: os biomas de pedra fazem planaltos assim; a areia da costa é a praia dela)
      const viz = (Biomas.BIO[guard] && Biomas.BIO[guard].viz) || [];
      if (chao.id !== guard && PROPRIO.has(chao.mat) && chao.mat !== 71 && chao.mat !== 107 && viz.includes(chao.id) && !(guard === 'costa' && chao.mat === 65) && chao.parte > 0.5) return Object.assign(chao, { como: 'vizinho' });
      return { id: guard, mat: chao.id === guard ? chao.mat : (MAT_DO_BIO[guard] || chao.mat), como: 'guardado' };
    }
    return Object.assign(chao, { como: 'adivinhado' });
  }
  function biomaPeloChao(px, lado) {
    const q = px.q || 2, W = px.W * q, H = px.H * q, ch = PixelMapa.decodar(px), fx = Math.min(W, 8 * q), fy = Math.min(H, 8 * q);
    const [x0, x1, y0, y1] = lado === 'l' ? [W - fx, W, 0, H] : lado === 'o' ? [0, fx, 0, H] : lado === 's' ? [0, W, H - fy, H] : [0, W, 0, fy];
    const conta = new Map();
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const v = ch[y * W + x]; if (BIO_DO_MAT[v]) conta.set(v, (conta.get(v) || 0) + 1); }
    let mat = 103, n = -1; for (const [v, c] of conta) if (c > n) { n = c; mat = v; }
    // a mata (o '.') com a grama: floresta; o lodo de enxofre e o brejo ganham mesmo em minoria grande (o pântano tem muita água)
    const tem = v => conta.get(v) || 0, tot = [...conta.values()].reduce((a, b) => a + b, 0) || 1;
    if (tem(121) / tot > 0.25) mat = 121; else if ((tem(98) + tem(108)) / tot > 0.3 && mat !== 121) mat = tem(98) >= tem(108) ? 98 : 108;
    // (lote 328) a mata: com um quarto do chão, é floresta; com mais da metade, selva
    let id = BIO_DO_MAT[mat] || 'campo';
    if (!PROPRIO.has(mat) || mat === 107) { const m = tem(46) / tot; if (m > 0.55) id = 'selva'; else if (m > 0.25) id = 'floresta'; }
    return { id, mat, parte: tem(mat) / tot };
  }
  /* (lote 326) A transição: o pedaço novo é de outro bioma; perto da emenda, o chão de antes entra nele e vai sumindo aos
     poucos (em manchas, não em degrau). g: { lado, novo: [x0, y0, w, h] em quadrados, mat (o chão de antes) } */
  const NATURAL = new Set('g.tjlAnkSGFbyxuzQ'.split('').map(c => c.charCodeAt(0)));
  function transicao(sc, g) {
    const px = sc.px, q = px.q || 2, PW = px.W * q, ch = PixelMapa.decodar(px), [nx, ny, nw, nh] = g.novo.map(v => v * q), lado = g.lado;
    const prof = lado === 'l' || lado === 'o' ? nw : nh, D = Math.max(4, Math.round(prof * 0.55)), mat = g.mat;
    if (!mat) return 0;
    const ruido = (x, y) => { const a = Math.sin(x * 0.37 + y * 0.11) * 0.5 + Math.sin(x * 0.13 - y * 0.29) * 0.5; return (a + 1) / 2; };
    let n = 0;
    for (let j = ny; j < ny + nh; j++) for (let i = nx; i < nx + nw; i++) {
      const k = j * PW + i; if (!NATURAL.has(ch[k]) || ch[k] === mat) continue;
      const d = lado === 'l' ? i - nx : lado === 'o' ? nx + nw - 1 - i : lado === 's' ? j - ny : ny + nh - 1 - j;
      if (d >= D) continue;
      const p = Math.pow(1 - d / D, 1.2);
      if (ruido(i, j) * 0.7 + 0.3 * ((i * 7919 + j * 104729) % 97) / 97 < p) { ch[k] = mat; n++; }
    }
    if (n) px.c = PixelMapa.encodar(ch);
    n += transicaoDasPlantas(sc, g, D / q, ch, PW);
    return n;
  }
  /* (lote 388) A costura: o corte seco some. Numa faixa curta (3,5 quadrados) do lado novo da emenda, o chão de antes
     entra espelhado (cada pixel copia o do outro lado, à mesma distância), em manchas que vão rareando; as plantas de
     junto da emenda também atravessam. Só o chão natural: caminho, água e construção ficam como estão. */
  const FAIXA_COSTURA = 3.5;
  function costura(sc, g) {
    const px = sc.px, q = px.q || 2, PW = px.W * q, PH = px.H * q, ch = PixelMapa.decodar(px), [nx, ny, nw, nh] = g.novo.map(v => v * q), lado = g.lado;
    const D = Math.round(FAIXA_COSTURA * q), vert = lado === 'l' || lado === 'o';
    const ruido = (x, y) => { const a = Math.sin(x * 0.53 + y * 0.17) * 0.45 + Math.sin(x * 0.19 - y * 0.41) * 0.35 + Math.sin((x + y) * 0.9) * 0.2; return (a + 1) / 2; };
    let n = 0;
    for (let j = ny; j < ny + nh; j++) for (let i = nx; i < nx + nw; i++) {
      const d = lado === 'l' ? i - nx : lado === 'o' ? nx + nw - 1 - i : lado === 's' ? j - ny : ny + nh - 1 - j;
      if (d >= D) continue;
      // o pixel espelhado do lado de antes
      const si = lado === 'l' ? nx - 1 - d : lado === 'o' ? nx + nw + d : i, sj = lado === 's' ? ny - 1 - d : lado === 'n' ? ny + nh + d : j;
      if (si < 0 || sj < 0 || si >= PW || sj >= PH) continue;
      const k = j * PW + i, src = ch[sj * PW + si];
      if (src === ch[k] || !NATURAL.has(ch[k]) || !NATURAL.has(src)) continue;
      const p = Math.pow(1 - d / D, 0.9);
      if (ruido(i, j) * 0.75 + 0.25 * ((i * 7919 + j * 104729) % 97) / 97 < p) { ch[k] = src; n++; }
    }
    if (n) px.c = PixelMapa.encodar(ch);
    // (lote 390) a altura também se espelha na faixa (o patamar de antes entra um pouco e some em degraus)
    const A = PixelMapa.altDe(px);
    if (A) {
      let mudou = false;
      for (let j = ny; j < ny + nh; j++) for (let i = nx; i < nx + nw; i++) {
        const d = lado === 'l' ? i - nx : lado === 'o' ? nx + nw - 1 - i : lado === 's' ? j - ny : ny + nh - 1 - j;
        if (d >= D) continue;
        const si = lado === 'l' ? nx - 1 - d : lado === 'o' ? nx + nw + d : i, sj = lado === 's' ? ny - 1 - d : lado === 'n' ? ny + nh + d : j;
        if (si < 0 || sj < 0 || si >= PW || sj >= PH) continue;
        const k = j * PW + i, v = A[sj * PW + si]; if (v === A[k] || AGUA.has(ch[k])) continue;
        const p = Math.pow(1 - d / D, 0.9);
        if (ruido(i + 3, j) * 0.75 + 0.25 * ((i * 7919 + j * 104729) % 97) / 97 < p) { A[k] = v; mudou = true; }
      }
      if (mudou) { const c = PixelMapa.altCod(A); if (c) px.alt = c; }
    }
    n += transicaoDasPlantas(sc, g, FAIXA_COSTURA, ch, PW);
    return n;
  }
  /* (lote 328) As árvores e as plantas na transição: perto da emenda, o pedaço novo fica com as do lado de antes (como num
     espelho da emenda) e as dele vão aparecendo aos poucos, com a mesma conta do chão. */
  function transicaoDasPlantas(sc, g, Dq, ch, PW) {
    const px = sc.px, q = px.q || 2, [nx, ny, nw, nh] = g.novo, lado = g.lado, PL = 'TRJZK';
    const seam = lado === 'l' ? nx : lado === 'o' ? nx + nw : lado === 's' ? ny : ny + nh;
    const vert = lado === 'l' || lado === 'o', dentroNovo = o => o[1] >= nx && o[1] < nx + nw && o[2] >= ny && o[2] < ny + nh;
    const prof = o => Math.abs((vert ? o[1] : o[2]) - seam), pDe = d => (d >= Dq ? 0 : Math.pow(1 - d / Dq, 1.2));
    const h_ = (a, b) => { let x = (Math.round(a * 10) * 374761393 + Math.round(b * 10) * 668265263) >>> 0; x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0; return (x >>> 8) / 16777216; };
    const chaoEm = (x, y) => ch[Math.floor(y * q) * PW + Math.floor(x * q)];
    let n = 0;
    // as do pedaço novo, perto da emenda, saem com a chance da transição
    const fica = px.o.filter(o => !(PL.includes(o[0]) && dentroNovo(o) && h_(o[1], o[2]) < pDe(prof(o))));
    n += px.o.length - fica.length;
    // as do lado de antes, junto da emenda, entram espelhadas
    const velhas = px.o.filter(o => PL.includes(o[0]) && !dentroNovo(o) && prof(o) < Dq);
    for (const o of velhas) {
      const d = prof(o), c = o.slice();
      if (vert) c[1] = Math.round((2 * seam - o[1]) * 10) / 10; else c[2] = Math.round((2 * seam - o[2]) * 10) / 10;
      if (!dentroNovo(c) || h_(c[1] + 0.3, c[2]) >= pDe(d)) continue;
      const m = chaoEm(c[1], c[2]);
      if ((m === 97 && c[0] !== 'J') || m === 101 || m === 114 || m === 82) continue;          // nada na água (fora o junco) nem no caminho
      fica.push(c); n++;
    }
    px.o = fica;
    return n;
  }
  /* depois de juntar: continua as faixas dentro do pedaço novo. g: { lado, q, cols, rows, novo: [x0, y0, w, h] em
     quadrados } → quantas continuou */
  function continuar(sc, faixas, g) {
    const pede = { 1: g.rio || null, 2: g.estrada || null }, querNovo = c => pede[c] && pede[c].k === 'sim';
    if (!faixas.length && !querNovo(1) && !querNovo(2)) return 0;
    const px = sc.px, q = px.q || 2, PW = px.W * q, PH = px.H * q, ch = PixelMapa.decodar(px), c = sc.cell;
    const [nx, ny, nw, nh] = g.novo.map(v => v * q), lado = g.lado, vert = lado === 'l' || lado === 'o';
    const d = { l: [1, 0], o: [-1, 0], s: [0, 1], n: [0, -1] }[lado], perp = vert ? [0, 1] : [1, 0];
    const dentroNovo = (i, j) => i >= nx && j >= ny && i < nx + nw && j < ny + nh;
    const prof = vert ? nw : nh, largo = vert ? nh : nw;
    // a primeira fileira do pedaço novo, na emenda
    const borda0 = lado === 'l' ? nx : lado === 'o' ? nx + nw - 1 : lado === 's' ? ny : ny + nh - 1;
    const naEmenda = t => (vert ? [borda0, t] : [t, borda0]);
    const rnd = (() => { let s = (px.n || 1) * 2654435761 >>> 0; return () => { s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0; return s / 4294967296; }; })();
    const tiraObj = [], formas = [], pontes = [];
    // (lote 389) as saídas que o mestre clicou na prévia: cada uma vai para a borda do pedaço novo mais perto dela (fora a emenda)
    const saidas = (g.saidas || []).map(([x, y]) => {
      let X = x * q, Y = y * q;
      X = Math.max(nx + 0.5, Math.min(nx + nw - 0.5, X)); Y = Math.max(ny + 0.5, Math.min(ny + nh - 0.5, Y));
      const op = [[X - nx, [nx + 0.5, Y], 'o'], [nx + nw - X, [nx + nw - 0.5, Y], 'l'], [Y - ny, [X, ny + 0.5], 'n'], [ny + nh - Y, [X, ny + nh - 0.5], 's']]
        .filter(o => o[2] !== { l: 'o', o: 'l', s: 'n', n: 's' }[lado]).sort((a, b) => a[0] - b[0]);
      return op[0][1];
    });
    const vias = faixas.filter(f => f.c === 2);
    let feitas = 0;
    /* (lote 433) O rio e a estrada pedidos pelo mestre (g.rio, g.estrada = { k: 'auto' | 'sim' | 'nao', de, para, larg, pts }):
       o que chega da borda vai para o lado pedido; se nada chega, nasce um novo, de um lado ao outro; o traço à mão (pts, em
       quadrados do mapa final) manda em tudo; no "sem", o rio acaba num lago e a estrada some logo depois da emenda. */
    const paraDentro = { n: [0, 1], s: [0, -1], o: [1, 0], l: [-1, 0] };
    const pontoDoLado = (k, u) => (k === 'n' ? [nx + nw * u, ny - q] : k === 's' ? [nx + nw * u, ny + nh + q] : k === 'o' ? [nx - q, ny + nh * u] : [nx + nw + q, ny + nh * u]);
    // o que não pode ficar debaixo do rio nem da estrada: as construções do pedaço novo (em quadrados)
    const cheio = new Set(), ocupa = (x, y) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) cheio.add(Math.floor(x + a) + ',' + Math.floor(y + b)); };
    const emNovo = (x, y) => x * q >= nx && y * q >= ny && x * q < nx + nw && y * q < ny + nh;
    if (pede[1] || pede[2]) {
      for (const wl of sc.walls || []) { const L = Math.hypot(wl.x2 - wl.x1, wl.y2 - wl.y1) / c, m = Math.max(1, Math.ceil(L)); for (let i = 0; i <= m; i++) { const x = (wl.x1 + (wl.x2 - wl.x1) * i / m) / c, y = (wl.y1 + (wl.y2 - wl.y1) * i / m) / c; if (emNovo(x, y)) ocupa(x, y); } }
      const CONSTR = new Set('wPp'.split('').map(z => z.charCodeAt(0)));
      for (let j = ny; j < ny + nh; j += q) for (let i = nx; i < nx + nw; i += q) if (CONSTR.has(ch[j * PW + i])) ocupa(i / q, j / q);
    }
    const curva = (S, dS, E, dE, w) => {
      const dist = Math.hypot(E[0] - S[0], E[1] - S[1]), k = dist * 0.42, pts = [], P1 = [S[0] + dS[0] * k - dS[1] * w, S[1] + dS[1] * k + dS[0] * w], P2 = [E[0] + dE[0] * k - dE[1] * w, E[1] + dE[1] * k + dE[0] * w];
      for (let u = 0; u <= 1.0001; u += Math.min(0.02, 0.5 / Math.max(1, dist))) { const a = 1 - u; pts.push([a * a * a * S[0] + 3 * a * a * u * P1[0] + 3 * a * u * u * P2[0] + u * u * u * E[0], a * a * a * S[1] + 3 * a * a * u * P1[1] + 3 * a * u * u * P2[1] + u * u * u * E[1]]); }
      return pts;
    };
    // entre várias curvas, a que menos passa por cima de construção
    const melhorCurva = (faz, r) => { let m = null, n0 = 1e9; for (let v = 0; v < 24 && n0 > 0; v++) { const pts = faz(v); let n = 0; for (const [x, y] of pts) { const e = r / q; if (cheio.has(Math.floor(x / q) + ',' + Math.floor(y / q)) || cheio.has(Math.floor(x / q + e) + ',' + Math.floor(y / q)) || cheio.has(Math.floor(x / q - e) + ',' + Math.floor(y / q)) || cheio.has(Math.floor(x / q) + ',' + Math.floor(y / q + e)) || cheio.has(Math.floor(x / q) + ',' + Math.floor(y / q - e))) n++; } if (n < n0) { n0 = n; m = pts; } } return m; };
    const uDe = v => 0.5 + (rnd() - 0.5) * Math.min(0.7, 0.24 + v * 0.03), torto = (S, E, v) => (rnd() - 0.5) * Math.hypot(E[0] - S[0], E[1] - S[1]) * (0.35 + v * 0.03);
    // o traço à mão: os cantos arredondados e as pontas esticadas até a borda, quando param quase nela
    const aMao = (pts0, S) => {
      let l = pts0.map(([x, y]) => [x * q, y * q]);
      const estica = p => { const m = 2.4 * q, z = p.slice(); if (p[0] - nx < m) z[0] = nx - q; else if (nx + nw - p[0] < m) z[0] = nx + nw + q; if (p[1] - ny < m) z[1] = ny - q; else if (ny + nh - p[1] < m) z[1] = ny + nh + q; return z; };
      if (S) { const n = l.length - 1, d0 = Math.hypot(l[0][0] - S[0], l[0][1] - S[1]), d1 = Math.hypot(l[n][0] - S[0], l[n][1] - S[1]); if (d1 < d0) l.reverse(); l = [S].concat(l, [estica(l[n])]); } else l = [estica(l[0])].concat(l, [estica(l[l.length - 1])]);
      for (let v = 0; v < 2; v++) { const o = [l[0]]; for (let i = 0; i < l.length - 1; i++) { const [a, b] = [l[i], l[i + 1]]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(l[l.length - 1]); l = o; }
      const d = []; for (let i = 0; i < l.length - 1; i++) { const [a, b] = [l[i], l[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2)); for (let u = 0; u < n; u++) d.push([a[0] + (b[0] - a[0]) * u / n, a[1] + (b[1] - a[1]) * u / n]); } d.push(l[l.length - 1]); return d;
    };
    // na ordem: os rios antes das estradas (a ponte precisa da água pronta), e o maior de cada um primeiro (é ele que obedece)
    const lista = pede[1] || pede[2] ? faixas.slice().sort((a, b) => a.c - b.c || (b.t1 - b.t0) - (a.t1 - a.t0)) : faixas, usou = { 1: false, 2: false };
    for (const k of [1, 2]) if (querNovo(k) && !lista.some(f => f.c === k && (f.t0 + f.t1) / 2 < largo)) lista.splice(k === 1 ? 0 : lista.length, 0, { c: k, novo: true, t0: 0, t1: Math.round(({ p: k === 1 ? 2 : 1, m: k === 1 ? 3.5 : 1.8, g: k === 1 ? 6 : 3 }[pede[k].larg] || (k === 1 ? 3.5 : 1.8)) * q), mat: k === 1 ? 97 : 101, borda: 0 });
    for (const f of lista) {
      const P = pede[f.c], manda = P && !usou[f.c] && P.k === 'sim', nega = P && P.k === 'nao';
      const tc = (f.t0 + f.t1) / 2, larg = f.t1 - f.t0;
      if (tc >= largo && !f.novo) continue;
      const [sx, sy] = naEmenda(Math.floor(tc));
      const clsF = v => (f.terra ? (v === TERRA || VIA.has(v) ? 2 : cls(v)) : cls(v));
      if (!manda && !nega && clsF(ch[sy * PW + sx]) === f.c) continue;            // já liga
      if (manda) usou[f.c] = true;
      const S = vert ? [sx + 0.5 - d[0] * 0.5, tc] : [tc, sy + 0.5 - d[1] * 0.5];
      // o alvo: a mesma coisa mais perto dentro do pedaço (não colada na emenda); se não há, o outro lado
      let E = null, m = 1e9;
      if (!manda && !nega) for (let j = ny; j < ny + nh; j++) for (let i = nx; i < nx + nw; i++) {
        if (clsF(ch[j * PW + i]) !== f.c) continue;
        const fundo = Math.abs(vert ? i - borda0 : j - borda0); if (fundo < q * 3) continue;
        const e = Math.hypot(i + 0.5 - S[0], j + 0.5 - S[1]); if (e < m) { m = e; E = [i + 0.5, j + 0.5]; }
      }
      const iv = f.c === 2 ? vias.indexOf(f) : -1;
      if (iv >= 0 && iv < saidas.length && !nega) E = saidas[iv];
      else if (!E || m > prof * 0.8) {
        const lat = Math.max(q * 2, Math.min(largo - q * 2, tc + (rnd() - 0.5) * largo * 0.4)), longe = prof + q;
        E = vert ? [S[0] + d[0] * longe, lat] : [lat, S[1] + d[1] * longe];
      }
      const dist = Math.hypot(E[0] - S[0], E[1] - S[1]), k = dist * 0.38, w = (rnd() - 0.5) * dist * 0.35;
      const P1 = [S[0] + d[0] * k + perp[0] * w, S[1] + d[1] * k + perp[1] * w], P2 = [E[0] - d[0] * k * 0.6 - perp[0] * w * 0.6, E[1] - d[1] * k * 0.6 - perp[1] * w * 0.6];
      const r = Math.max(f.c === 1 ? q * 0.7 : q * 0.45, larg / 2), r2 = r * r; let pts = [];
      if (nega) {      // acaba logo: o rio num lago pequeno, a estrada some afinando
        const L = Math.min(prof * 0.45, 4.5 * q + r); for (let u = 0; u <= L; u += 0.5) pts.push([S[0] + d[0] * u, S[1] + d[1] * u]);
      } else if (manda && !(iv >= 0 && iv < saidas.length)) {
        const dd = paraDentro;
        if (Array.isArray(P.pts) && P.pts.length > 1) pts = aMao(P.pts, f.novo ? null : S);
        else if (f.novo) { const de = P.de || 'n', para = P.para && P.para !== de ? P.para : { n: 's', s: 'n', l: 'o', o: 'l' }[de]; pts = melhorCurva(v => { const A = pontoDoLado(de, uDe(v)), B = pontoDoLado(para, uDe(v)); return curva(A, dd[de], B, dd[para], torto(A, B, v)); }, r); }
        else { const para = P.para && P.para !== { l: 'o', o: 'l', s: 'n', n: 's' }[lado] ? P.para : lado; pts = melhorCurva(v => { const B = pontoDoLado(para, uDe(v)); return curva(S, d, B, dd[para], torto(S, B, v)); }, r); }
      } else for (let u = 0; u <= 1.0001; u += Math.min(0.02, 0.5 / Math.max(1, dist))) {
        const a = 1 - u;
        pts.push([a * a * a * S[0] + 3 * a * a * u * P1[0] + 3 * a * u * u * P2[0] + u * u * u * E[0], a * a * a * S[1] + 3 * a * a * u * P1[1] + 3 * a * u * u * P2[1] + u * u * u * E[1]]);
      }
      // (lote 387) primeiro a rocha dos lados (a estrada cavada), depois o caminho por cima: a parede acompanha a curva
      const fim = pts.length, pinta = (rr0, mat, so) => pts.forEach(([x, y], np) => { const rr = nega && f.c === 2 ? Math.max(0.4, rr0 * (1 - np / fim)) : rr0, q2 = rr * rr; for (let j = Math.floor(y - rr); j <= Math.ceil(y + rr); j++) for (let i = Math.floor(x - rr); i <= Math.ceil(x + rr); i++) {
        if (!dentroNovo(i, j) || (i + 0.5 - x) ** 2 + (j + 0.5 - y) ** 2 > q2) continue;
        const v = ch[j * PW + i];
        if (f.c === 2 && AGUA.has(v)) continue;      // o caminho não aterra a água
        if (so && (v === f.mat || VIA.has(v))) continue;   // a rocha não cobre caminho
        ch[j * PW + i] = mat;
      } });
      if (nega && f.c === 1) { const [X, Y] = pts[fim - 1], R = Math.max(r * 1.7, 1.8 * q); for (let j = Math.floor(Y - R); j <= Y + R; j++) for (let i = Math.floor(X - R); i <= X + R; i++) if (dentroNovo(i, j) && Math.hypot((i + 0.5 - X) * (vert ? 1 : 0.8), (j + 0.5 - Y) * (vert ? 0.8 : 1)) < R * (0.92 + 0.08 * Math.sin(Math.atan2(j - Y, i - X) * 5))) ch[j * PW + i] = f.mat; tiraObj.push({ pts: [[X, Y]], r: R / q }); }
      if (f.borda) pinta(r + f.borda, ROCHA, true);
      // (lote 389) onde o caminho atravessa água, uma ponte de madeira (o caminho não aterra a água)
      if (f.c === 2) {
        let ini = -1;
        const fecha = (a, b) => { const P = pts.slice(a, b + 1); const xs = P.map(p => p[0]), ys = P.map(p => p[1]); const hor = Math.max(...xs) - Math.min(...xs) >= Math.max(...ys) - Math.min(...ys), w = Math.max(q, r);
          pontes.push(['B', +((Math.min(...xs) - (hor ? q * 0.6 : w)) / q).toFixed(2), +((Math.min(...ys) - (hor ? w : q * 0.6)) / q).toFixed(2), +((Math.max(...xs) + (hor ? q * 0.6 : w)) / q).toFixed(2), +((Math.max(...ys) + (hor ? w : q * 0.6)) / q).toFixed(2), 'madeira']); };
        pts.forEach(([x, y], n) => { const i = Math.floor(x), j = Math.floor(y), agua = dentroNovo(i, j) && AGUA.has(ch[j * PW + i]); if (agua && ini < 0) ini = n; if (!agua && ini >= 0) { fecha(ini, n); ini = -1; } });
        if (ini >= 0) fecha(ini, pts.length - 1);
      }
      pinta(r, f.mat, false);
      // (lote 433) o rio pedido corta o patamar: a água fica toda no nível do chão (sem degrau no meio dela)
      if (f.c === 1 && P && P.k !== 'auto') { const A = PixelMapa.altDe(px); if (A) { let mudou = false; for (let j = ny; j < ny + nh; j++) for (let i = nx; i < nx + nw; i++) { const k = j * PW + i; if (A[k] && ch[k] === f.mat) { A[k] = 0; mudou = true; } } if (mudou) { const cod = PixelMapa.altCod(A); if (cod) px.alt = cod; else delete px.alt; } } }
      tiraObj.push({ pts, r: r / q });
      if (f.c === 1) { const pq = pts.filter((_, n) => n % 4 === 0).concat([pts[pts.length - 1]]).map(([x, y]) => [Math.min(px.W, Math.max(0, x / q)) * c, Math.min(px.H, Math.max(0, y / q)) * c]); formas.push({ pts: [].concat(...pq), sw: (r * 2 / q) * c }); }
      feitas++;
    }
    if (!feitas) return 0;
    // as árvores, as pedras e os tocos no caminho saem
    const perto = (x, y, folga) => tiraObj.some(({ pts, r }) => pts.some(([a, b]) => (a / q - x) ** 2 + (b / q - y) ** 2 < (r + folga) ** 2));
    // (lote 433) no rio e na estrada pedidos, os objetos soltos do pedaço novo que ficaram em cima saem também
    if (usou[1] || usou[2]) sc.tokens = sc.tokens.filter(t => !(t.prop && emNovo(t.x / c, t.y / c) && perto(t.x / c + (t.size || 1) / 2, t.y / c + (t.size || 1) / 2, 0.2)));
    const o = (px.o || []).filter(ob => !((ob[0] === 'T' || ob[0] === 'R' || ob[0] === 't') && perto(ob[1], ob[2], ob[0] === 'T' ? (ob[3] || 0.9) * 0.6 : 0.3)));
    sc.px = Object.assign({}, px, { c: PixelMapa.encodar(ch), o: o.concat(pontes) });
    // a água continuada é terreno de água (para andar e nadar), sem desenho (o chão em pixel já mostra)
    for (const fm of formas) { const sh = Combate.newTerrain({ k: 'free', pts: fm.pts, sw: fm.sw }, 'agua', -1.2); sh.gera = 1; sc.shapes.push(sh); }
    return feitas;
  }
  /* (lote 389) Os muros, as cercas e as paredes que chegam na emenda continuam no pedaço novo, retos, por até metade da
     fundura dele (até 8 quadrados), e terminam ali. g.velho: [x0, y0, w, h] do mapa de antes, em quadrados. */
  function linhas(sc, g, velhos, oDeAntes) {
    const px = sc.px, c = sc.cell, [vx, vy, vw, vh] = g.velho, [nx, ny, nw, nh] = g.novo, lado = g.lado, vert = lado === 'l' || lado === 'o';
    const seam = lado === 'l' ? vx + vw : lado === 'o' ? vx : lado === 's' ? vy + vh : vy;
    const dir = { l: [1, 0], o: [-1, 0], s: [0, 1], n: [0, -1] }[lado];
    const L = Math.min(8, (vert ? nw : nh) * 0.5);
    const naEmenda = (x, y) => Math.abs((vert ? x : y) - seam) < 0.35;
    const estica = (x1, y1, x2, y2) => {           // a ponta (x2, y2) está na emenda; → a ponta nova, seguindo a direção
      const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
      if (ux * dir[0] + uy * dir[1] < 0.3) return null;       // não vai para o lado do pedaço novo
      const t = L / (ux * dir[0] + uy * dir[1]);
      return [x2 + ux * Math.min(t, L * 1.6), y2 + uy * Math.min(t, L * 1.6)];
    };
    let n = 0;
    // no chão em pixel: a cerca (x), o muro (M) e a muralha (W) de antes
    const novos = [];
    (px.o || []).slice(0, oDeAntes).forEach(o => {
      if (!['x', 'M'].includes(o[0])) return;
      for (const [a, b] of [[1, 3], [3, 1]]) {
        if (!naEmenda(o[b], o[b + 1])) continue;
        const e = estica(o[a], o[a + 1], o[b], o[b + 1]); if (!e) continue;
        const nv = o.slice(); nv[1] = o[b]; nv[2] = o[b + 1]; nv[3] = +e[0].toFixed(2); nv[4] = +e[1].toFixed(2); novos.push(nv); n++;
      }
    });
    if (novos.length) sc.px = Object.assign({}, px, { o: px.o.concat(novos) });
    // as paredes de verdade (as que barram a visão e o passo)
    for (const w of velhos.walls) {
      for (const [a, b] of [['1', '2'], ['2', '1']]) {
        const xb = w['x' + b] / c, yb = w['y' + b] / c;
        if (!naEmenda(xb, yb)) continue;
        const e = estica(w['x' + a] / c, w['y' + a] / c, xb, yb); if (!e) continue;
        sc.walls.push(Object.assign({}, w, { id: uid('w'), x1: xb * c, y1: yb * c, x2: e[0] * c, y2: e[1] * c })); n++;
      }
    }
    return n;
  }
  /* (lote 389) Os morros, os penhascos e os fossos (as áreas de terreno com altura) que chegam na emenda continuam no
     pedaço novo: o desenho deles se espelha na emenda e se achata até 4 quadrados de fundura, como a encosta descendo. */
  function relevo(sc, g, velhasFormas) {
    const c = sc.cell, [vx, vy, vw, vh] = g.velho, lado = g.lado, vert = lado === 'l' || lado === 'o';
    const seam = (lado === 'l' ? vx + vw : lado === 'o' ? vx : lado === 's' ? vy + vh : vy) * c;
    const MAX = 4 * c;
    let n = 0;
    for (const s of velhasFormas) {
      if (!s.ter || !(Number(s.ter.h) || s.ter.t === 'agua')) continue;
      let pts = null;
      if (Array.isArray(s.pts)) pts = Array.isArray(s.pts[0]) ? s.pts.map(p => [p[0], p[1]]) : s.pts.reduce((a, v, i) => (i % 2 ? (a[a.length - 1].push(v), a) : (a.push([v]), a)), []);
      else if (Number.isFinite(s.w)) pts = [[s.x, s.y], [s.x + s.w, s.y], [s.x + s.w, s.y + s.h], [s.x, s.y + s.h]];
      if (!pts || pts.length < 2) continue;
      const coord = p => (vert ? p[0] : p[1]);
      const perto = pts.some(p => Math.abs(coord(p) - seam) < c * 0.6);
      if (!perto) continue;
      const fundo = Math.max(...pts.map(p => Math.abs(coord(p) - seam))) || 1, k = Math.min(1, MAX / fundo);
      const esp = pts.map(p => { const v = seam + (seam - coord(p)) * k; return vert ? [v, p[1]] : [p[0], v]; });
      const flat = [].concat(...esp.map(p => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]));
      const nova = Object.assign(JSON.parse(JSON.stringify(s)), { id: uid('tr'), pts: Array.isArray(s.pts) && Array.isArray(s.pts[0]) ? esp : flat, gera: 1 });
      if (!Array.isArray(s.pts)) { delete nova.x; delete nova.y; delete nova.w; delete nova.h; nova.k = 'poly'; }
      sc.shapes.push(nova); n++;
    }
    return n;
  }
  return { bordaDe, temAgua, continuar, biomaDaBorda, transicao, costura, linhas, relevo };
})();
