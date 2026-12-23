/* ---------------------------------------------------------------
   10zz3. O RELEVO DA MONTANHA EM PIXEL (lote 390)
   Só o visual (não muda as regras): a altura de cada subquadrado (px.alt, de −2 a 5) que o PixelMapa desenha como
   patamares com face de rocha, sombra, valas escuras e neve nos picos; e as escadas escavadas (a peça 'E').
   · montanha(px, seed): sobre o chão de pedra (cascalho, rocha, tundra, neve), patamares irregulares em camadas, picos
     e valas que cortam o terreno; a água fica embaixo; onde o caminho sobe ou desce um patamar, escada.
   · daCena(sc): o mesmo para a cena que já existe, e os morros, montanhas e fossos desenhados nela (as áreas de
     terreno) entram como altura e deixam de aparecer por cima (o tracejado some).
   --------------------------------------------------------------- */
const RelevoPx = (() => {
  const PEDRA = new Set([71, 107, 122, 110, 120, 117, 81, 88]);      // G cascalho, k rocha, z tundra, n neve, x basalto, u, Q, X
  const MEIA = new Set([103, 46, 83, 116, 65, 108, 98]);           // grama, mata, capim, terra, areia, lama, brejo: um pouco
  const AGUA = new Set([97, 73]), VIA = new Set([101, 114, 82, 112, 99, 80, 116]);
  const FEITO = new Set([119, 88, 72, 68, 67, 86, 95]);             // assoalho, pisos, o vão, "como era": não sobe
  const RELEVO_TER = { morro: 1, montanha: 3, fosso: -1, plataforma: 0 };
  const hz = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return (h >>> 8) / 16777216; };
  function vn(x, y, cel, s) {
    const fx = x / cel, fy = y / cel, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const a = hz(x0, y0, s), b = hz(x0 + 1, y0, s), c = hz(x0, y0 + 1, s), d = hz(x0 + 1, y0 + 1, s);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }
  const fbm = (x, y, cel, s) => vn(x, y, cel, s) * 0.55 + vn(x, y, cel / 2, s + 7) * 0.3 + vn(x, y, cel / 4, s + 13) * 0.15;

  /* as camadas → Int8Array (um nível por subquadrado). o (lote 394): { peso(código) 0 a 1 — onde o relevo sobe —,
     nmax (o nível mais alto), mult (quanto sobe), cel (o tamanho dos morros), ravina (as valas), banco (o barranco
     junto da água), along (estica o ruído na horizontal: as dunas), rocha (o nível fixo da rocha: a masmorra) } */
  const PESO_MONTANHA = c => (PEDRA.has(c) ? 1 : MEIA.has(c) ? 0.45 : 0);
  function camadas(px, seed, base, o) {
    o = Object.assign({ peso: PESO_MONTANHA, nmax: 5, mult: 9, cel: 0, ravina: true, banco: false, along: 1, rocha: null }, o);
    const q = px.q || 2, W = px.W * q, H = px.H * q, ch = PixelMapa.decodar(px), A = base ? Int8Array.from(base) : new Int8Array(W * H);
    const peso = new Float32Array(W * H);
    for (let i = 0; i < ch.length; i++) peso[i] = o.peso(ch[i]);
    // o peso alisado (o relevo não para de repente onde o chão muda)
    const R = Math.max(2, q * 2), pz = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, n = 0; for (let j = -R; j <= R; j += 2) for (let i = -R; i <= R; i += 2) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; s += peso[Y * W + X]; n++; } pz[y * W + x] = n ? s / n : 0; }
    const cel = o.cel || Math.max(10, Math.min(W, H) * 0.6);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (o.rocha != null && ch[i] === 107) { A[i] = o.rocha; continue; }
      if (AGUA.has(ch[i])) { A[i] = Math.min(A[i], 0); continue; }
      const alto = (fbm(x / o.along, y, cel, seed) - 0.3) * pz[i];
      let nv = Math.max(0, Math.min(o.nmax, Math.floor(alto * o.mult)));
      // as valas: linhas finas que cortam o terreno (onde o ruído cruza o meio)
      if (o.ravina) { const r = Math.abs(vn(x, y, cel * 0.7, seed + 31) - 0.5); if (pz[i] > 0.5 && r < 0.03 && nv <= 2) nv = r < 0.013 ? -2 : -1; }
      A[i] = base ? Math.max(A[i], nv) : nv;
    }
    // perto da água, desce aos poucos (a água fica embaixo); com o barranco, a margem sobe um degrau logo depois
    for (let pass = 0; pass < 3; pass++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (!AGUA.has(ch[i])) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx * (pass + 1), Y = y + dy * (pass + 1); if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const k = Y * W + X; if (AGUA.has(ch[k])) continue; if (A[k] > pass) A[k] = pass; if (o.banco && pass >= 1 && A[k] < 1 && !VIA.has(ch[k]) && peso[k] > 0) A[k] = 1; }
    }
    // o que é construído (o piso da casa, a laje) fica inteiro num nível só: o que mais aparece nele
    const visto = new Uint8Array(W * H);
    for (let i0 = 0; i0 < W * H; i0++) {
      if (visto[i0] || !FEITO.has(ch[i0])) continue;
      const pilha = [i0], grupo = []; visto[i0] = 1;
      while (pilha.length) { const k = pilha.pop(); grupo.push(k); const x = k % W, y = (k / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const n = Y * W + X; if (!visto[n] && FEITO.has(ch[n])) { visto[n] = 1; pilha.push(n); } } }
      const conta = new Map(); for (const k of grupo) conta.set(A[k], (conta.get(A[k]) || 0) + 1);
      let m = 0, nm = -1; for (const [v, c] of conta) if (c > nm) { nm = c; m = v; }
      for (const k of grupo) A[k] = Math.max(0, m);
    }
    limpar(A, W, H);
    return A;
  }
  // os pontos soltos (um subquadrado de outra altura no meio) somem: pega a altura dos vizinhos
  function limpar(A, W, H) {
    for (let it = 0; it < 3; it++) {
      const B = A.slice();
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        const i = y * W + x, v = B[i]; let igual = 0; const conta = new Map();
        for (const k of [i - 1, i + 1, i - W, i + W, i - W - 1, i - W + 1, i + W - 1, i + W + 1]) { if (B[k] === v) igual++; conta.set(B[k], (conta.get(B[k]) || 0) + 1); }
        if (igual <= 2) { let m = v, n = 0; for (const [a, c] of conta) if (c > n) { n = c; m = a; } A[i] = m; }
      }
    }
  }
  // (lote 429) as manchas altas pequenas demais (um pedaço de barranco sozinho no canto) voltam ao chão
  function pedacinhos(A, W, H, min) {
    const vis = new Uint8Array(W * H);
    for (let k0 = 0; k0 < A.length; k0++) { if (vis[k0] || !A[k0]) continue; const f = [k0]; vis[k0] = 1; for (let n = 0; n < f.length; n++) { const k = f[n], x = k % W; for (const d of [x > 0 ? -1 : 0, x < W - 1 ? 1 : 0, -W, W]) { const k2 = k + d; if (!d || k2 < 0 || k2 >= A.length || vis[k2] || !A[k2]) continue; vis[k2] = 1; f.push(k2); } } if (f.length < min) for (const k of f) A[k] = 0; }
  }
  /* (lote 422) as escadas, com lógica:
     · onde a rua (ou o caminho) cruza o desnível: uma escada da largura da rua, no sentido da rua, em cima da face do
       muro; na rua de terra, rampa. Só onde a rua segue dos dois lados (a rua que corre ao longo do desnível não ganha);
     · os atalhos: umas poucas escadinhas estreitas fora da rua, no meio de um muro comprido, ligando dois patamares
       de chão de andar (longe das outras);
     · as escadas que já estão no plano (as fixas: a do templo, a da arena) ficam, e nenhuma nasce perto delas.
     → as peças 'E' (em quadrados): [E, x0, y0, x1, y1, 'h'|'v', 'escada'|'rampa', lado alto 'n'|'s'|'o'|'l'] */
  function escadas(px, A, seed, ANDA, soRua) {
    const VIA_ = ANDA || VIA;
    const q = px.q || 2, W = px.W * q, H = px.H * q, ch = PixelMapa.decodar(px), out = [], usado = new Uint8Array(W * H);
    const um = v => Math.round(v * 10) / 10, FH = 0.5;                 // a face do muro: meio quadrado por nível (relevoArte)
    const marca = (x0, y0, x1, y1, r) => { for (let j = Math.max(0, Math.floor((y0 - r) * q)); j < Math.min(H, Math.ceil((y1 + r) * q)); j++) for (let i = Math.max(0, Math.floor((x0 - r) * q)); i < Math.min(W, Math.ceil((x1 + r) * q)); i++) usado[j * W + i] = 1; };
    const livreEm = (x0, y0, x1, y1) => { for (let j = Math.max(0, Math.floor(y0 * q)); j < Math.min(H, Math.ceil(y1 * q)); j++) for (let i = Math.max(0, Math.floor(x0 * q)); i < Math.min(W, Math.ceil(x1 * q)); i++) if (usado[j * W + i] || tapa[j * W + i]) return false; return true; };
    for (const e of px.o || []) if (e[0] === 'E' && e[6] === 'fixa') marca(Math.min(e[1], e[3]), Math.min(e[2], e[4]), Math.max(e[1], e[3]), Math.max(e[2], e[4]), 2);
    const terra = c => c === 116 || c === 101;
    // o que está por cima do chão (as casas, os prédios, a muralha, as torres, a prisão): a escada não nasce embaixo
    const tapa = new Uint8Array(W * H);
    const tapaRet = (x0, y0, x1, y1) => { for (let j = Math.max(0, Math.floor(y0 * q)); j < Math.min(H, Math.ceil(y1 * q)); j++) for (let i = Math.max(0, Math.floor(x0 * q)); i < Math.min(W, Math.ceil(x1 * q)); i++) tapa[j * W + i] = 1; };
    for (const e of px.o || []) {
      if (e[0] === 'b' || e[0] === 'X' || e[0] === 'q') tapaRet(Math.min(e[1], e[3]), Math.min(e[2], e[4]), Math.max(e[1], e[3]), Math.max(e[2], e[4]));
      else if (e[0] === 'h') { const r = Math.max(e[4], e[5]) / 2; tapaRet(e[1] - r, e[2] - r, e[1] + r, e[2] + r); }
      else if (e[0] === 'B' && e[6] > 0) { const L = Math.hypot(e[3] - e[1], e[4] - e[2]) || 1, r2 = e[6] / 2; for (let t = -1; t <= L + 1; t += 0.5) { const x = e[1] + (e[3] - e[1]) * t / L, y = e[2] + (e[4] - e[2]) * t / L; tapaRet(x - r2, y - r2, x + r2, y + r2); } }      // (lote 428: nem em cima da ponte)
      else if (e[0] === 'o') tapaRet(e[1] - e[3], e[2] - e[3], e[1] + e[3], e[2] + e[3]);
      else if (e[0] === 'W' && Array.isArray(e[3])) { const fl = e[3], hw = (e[1] || 1) / 2 + 0.6; for (let n = 0; n + 3 < fl.length; n += 2) { const ax = fl[n], ay = fl[n + 1], bx = fl[n + 2], by = fl[n + 3], L = Math.hypot(bx - ax, by - ay) || 1; for (let t = 0; t <= L; t += 0.25) { const x = ax + (bx - ax) * t / L, y = ay + (by - ay) * t / L; tapaRet(x - hw, y - hw, x + hw, y + hw); } } }
    }
    const via = (x, y) => x >= 0 && y >= 0 && x < W && y < H && VIA_.has(ch[y * W + x]) && !tapa[y * W + x];
    const poeH = (xa, xb, y, a, b, rampa) => {      // o desnível entre a linha y e a y+1, de xa a xb (subquadrados)
      const len = xb - xa, xc = (xa + xb) / 2 / q, larg = Math.max(1, Math.min(4, len / q + 0.2)), yb = (y + 1) / q, d = Math.abs(a - b);
      const norte = a > b, y0 = norte ? yb - 0.3 : yb - 0.55 - 0.25 * (d - 1), y1 = norte ? yb + FH * d + 0.25 : yb + 0.55;
      if (!livreEm(xc - larg / 2, y0, xc + larg / 2, y1)) return;
      out.push(['E', um(xc - larg / 2), um(y0), um(xc + larg / 2), um(y1), 'h', rampa ? 'rampa' : 'escada', norte ? 'n' : 's']);
      marca(xc - larg / 2, y0, xc + larg / 2, y1, 1.5);
    };
    const poeV = (ya, yb_, x, a, b, rampa) => {
      const len = yb_ - ya, yc = (ya + yb_) / 2 / q, larg = Math.max(1, Math.min(4, len / q + 0.2)), xb = (x + 1) / q, d = Math.abs(a - b);
      const x0 = xb - 0.5 - 0.2 * (d - 1), x1 = xb + 0.5 + 0.2 * (d - 1);
      if (!livreEm(x0, yc - larg / 2, x1, yc + larg / 2)) return;
      out.push(['E', um(x0), um(yc - larg / 2), um(x1), um(yc + larg / 2), 'v', rampa ? 'rampa' : 'escada', a > b ? 'o' : 'l']);
      marca(x0, yc - larg / 2, x1, yc + larg / 2, 1.5);
    };
    // 1) a rua cruzando o desnível de norte a sul (o muro de lado)
    for (let y = 0; y < H - 1; y++) {
      let x = 0;
      while (x < W) {
        const i = y * W + x, ok = via(x, y) && via(x, y + 1) && A[i] !== A[i + W] && Math.abs(A[i] - A[i + W]) <= 2;
        if (!ok) { x++; continue; }
        const a = A[i], b = A[i + W], xa = x; let nT = 0;
        while (x < W && via(x, y) && via(x, y + 1) && A[y * W + x] === a && A[y * W + x + W] === b) { if (terra(ch[y * W + x])) nT++; x++; }
        const xc = Math.floor((xa + x) / 2);
        // a rua segue (não é a rua que corre ao longo do muro): o trecho é curto e ela continua pelo menos de um lado
        if (x - xa > 5 * q || !(via(xc, y - q) || via(xc, y + 1 + q))) continue;
        // (debaixo da terra, só na passagem estreita, entre paredes: a porta, o corredor; no chão aberto da caverna, não)
        if (ANDA && !((!via(xa - 1, y) && !via(x, y)) || (!via(xa - 1, y + 1) && !via(x, y + 1)))) continue;
        poeH(xa, x, y, a, b, nT * 2 > x - xa);
      }
    }
    // 2) de leste a oeste
    for (let x = 0; x < W - 1; x++) {
      let y = 0;
      while (y < H) {
        const i = y * W + x, ok = via(x, y) && via(x + 1, y) && A[i] !== A[i + 1] && Math.abs(A[i] - A[i + 1]) <= 2;
        if (!ok) { y++; continue; }
        const a = A[i], b = A[i + 1], ya = y; let nT = 0;
        while (y < H && via(x, y) && via(x + 1, y) && A[y * W + x] === a && A[y * W + x + 1] === b) { if (terra(ch[y * W + x])) nT++; y++; }
        const yc = Math.floor((ya + y) / 2);
        if (y - ya > 5 * q || !(via(x - q, yc) || via(x + 1 + q, yc))) continue;
        if (ANDA && !((!via(x, ya - 1) && !via(x, y)) || (!via(x + 1, ya - 1) && !via(x + 1, y)))) continue;
        poeV(ya, y, x, a, b, nT * 2 > y - ya);
      }
    }
    if (soRua) return out;      // (lote 429: na natureza, escada só onde a estrada passa; nada de degrau no meio do mato)
    // 3) os atalhos: no meio de um muro comprido (de norte a sul, um nível), com chão de andar dos dois lados
    const ANDA_ = ANDA || new Set([...VIA, 103, 46, 106, 83, 107, 71]);
    const anda = (x, y) => x >= 0 && y >= 0 && x < W && y < H && ANDA_.has(ch[y * W + x]) && !AGUA.has(ch[y * W + x]);
    const cand = [];
    const casas = (px.o || []).filter(e => e[0] === 'b' || e[0] === 'h' || e[0] === 'X').map(e => e[0] === 'h' ? [e[1] - Math.max(e[4], e[5]) / 2 - 0.6, e[2] - Math.max(e[4], e[5]) / 2 - 0.6, e[1] + Math.max(e[4], e[5]) / 2 + 0.6, e[2] + Math.max(e[4], e[5]) / 2 + 0.6] : [e[1] - 0.6, e[2] - 0.6, e[3] + 0.6, e[4] + 0.6]);
    for (let y = 1; y < H - 2; y++) {
      let x = 0;
      while (x < W) {
        const i = y * W + x; if (!(Math.abs(A[i] - A[i + W]) === 1 && anda(x, y) && anda(x, y + 1))) { x++; continue; }
        const a = A[i], b = A[i + W], xa = x;
        while (x < W && A[y * W + x] === a && A[y * W + x + W] === b && anda(x, y) && anda(x, y + 1)) x++;
        if (x - xa >= 3 * q) cand.push([xa, x, y, a, b]);
      }
    }
    const nMax = Math.min(6, 1 + Math.floor(px.W * px.H / 900));
    cand.sort((p1, p2) => hz(p1[0], p1[2], seed) - hz(p2[0], p2[2], seed));
    let n = 0;
    for (const [xa, xb, y, a, b] of cand) {
      if (n >= nMax) break;
      const xc = Math.floor((xa + xb) / 2), larg = 1, x0 = xc / q - larg / 2, x1 = xc / q + larg / 2, yb = (y + 1) / q, norte = a > b;
      if (casas.some(c => xc / q > c[0] && xc / q < c[2] && yb > c[1] && yb < c[3])) continue;
      const y0 = norte ? yb - 0.3 : yb - 0.55, y1 = norte ? yb + FH + 0.25 : yb + 0.55;
      if (!livreEm(x0 - 4, y0 - 4, x1 + 4, y1 + 4)) continue;
      out.push(['E', um(x0), um(y0), um(x1), um(y1), 'h', 'escada', norte ? 'n' : 's']); marca(x0, y0, x1, y1, 3); n++;
    }
    return out;
  }
  /* (lote 394) o relevo de cada tipo de lugar, na força pedida (leve, médio, forte; "auto": a de cada tipo) */
  const FORCA = { leve: { nmax: 1, mult: 4 }, medio: { nmax: 2, mult: 6.5 }, forte: { nmax: 3, mult: 9 } };
  const AUTO = { montanha: 'forte', natureza: 'leve', cidade: 'leve', masmorra: 'medio', agua: 'medio' };
  const PISO = new Set([119, 112, 114, 72, 67, 68, 88, 80, 82, 69, 71]);      // (lote 422: e a laje gasta e o cascalho dos corredores)       // o chão de andar da masmorra (assoalho, pátio, rua, taco, laje, mármore, ladrilho)
  const TIPO_DO_LUGAR = { vila: 'cidade', cidade: 'cidade', cidadeGrande: 'cidade', tribo: 'cidade', porto: 'cidade', castelo: 'natureza', cemiterio: 'natureza', ruinas: 'natureza',
    encontro: 'natureza', regiao: 'natureza', lago: 'agua', praia: 'agua', penhasco: 'agua', desfiladeiro: 'montanha', masmorra: 'masmorra', catacumba: 'masmorra', crime: 'cidade', interior: null, mundo116: 'natureza', arredores: 'natureza' };
  let lugarForcado = null;
  const com = (lugar, fn) => { const a = lugarForcado; lugarForcado = lugar; try { return fn(); } finally { lugarForcado = a; } };
  function tipoDe(p, lugar) {
    if (ehMontanha(p)) return 'montanha';
    const L = lugarForcado || lugar || (p && (p.terrenoLugar || p.lugar)) || (typeof App !== 'undefined' && App.opt && App.opt.genLugar);
    if (L && L in TIPO_DO_LUGAR) return TIPO_DO_LUGAR[L];
    if (p && (p.ruas || p.quadras)) return 'cidade';
    return p && (p.terreno || p.bioma) ? 'natureza' : null;
  }
  /* (lote 429) o que é construído fica no plano: as casas, as ruas e as praças de um povoado, com uma folga em volta, e tudo o que
     está dentro de uma muralha ou de uma paliçada. O barranco solto atravessava a praça, a rua e o pátio do castelo sem razão
     (e ainda punha uma escada no meio do nada). O relevo fica para o mato em volta. */
  const POVOADO = new Set(['vila', 'cidade', 'cidadeGrande', 'tribo', 'porto', 'castelo', 'cemiterio', 'ruinas', 'mundo116', 'crime']);
  function construido(px, folga) {
    const q = px.q || 2, W = px.W * q, H = px.H * q, ch = PixelMapa.decodar(px), M = new Uint8Array(W * H), F = new Set('rRpPcewXHDCm'.split('').map(c => c.charCodeAt(0)));
    const ret = (x0, y0, x1, y1) => { for (let j = Math.max(0, Math.floor(y0 * q)); j < Math.min(H, Math.ceil(y1 * q)); j++) for (let i = Math.max(0, Math.floor(x0 * q)); i < Math.min(W, Math.ceil(x1 * q)); i++) M[j * W + i] = 1; };
    for (let k = 0; k < ch.length; k++) if (F.has(ch[k])) M[k] = 1;
    const cerca = [];
    for (const o of px.o || []) {
      if (o[0] === 'b' || o[0] === 'q') ret(Math.min(o[1], o[3]), Math.min(o[2], o[4]), Math.max(o[1], o[3]), Math.max(o[2], o[4]));
      else if (o[0] === 'h') { const r = Math.max(o[4], o[5]) / 2; ret(o[1] - r, o[2] - r, o[1] + r, o[2] + r); }
      else if (o[0] === 'Y') ret(o[1] - o[3] / 2, o[2] - o[4] / 2, o[1] + o[3] / 2, o[2] + o[4] / 2);
      else if (o[0] === 'c' || o[0] === 'o') ret(o[1] - o[3], o[2] - o[3], o[1] + o[3], o[2] + o[3]);
      else if (o[0] === 'W' && Array.isArray(o[3]) && o[3].length > 5) { const p = o[3]; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (let n = 0; n < p.length; n += 2) { x0 = Math.min(x0, p[n]); x1 = Math.max(x1, p[n]); y0 = Math.min(y0, p[n + 1]); y1 = Math.max(y1, p[n + 1]); }
        for (let j = Math.max(0, Math.floor(y0 * q)); j < Math.min(H, Math.ceil(y1 * q)); j++) for (let i = Math.max(0, Math.floor(x0 * q)); i < Math.min(W, Math.ceil(x1 * q)); i++) { const x = (i + 0.5) / q, y = (j + 0.5) / q; let d = false; for (let a = 0, b = p.length - 2; a < p.length; b = a, a += 2) if ((p[a + 1] > y) !== (p[b + 1] > y) && x < (p[b] - p[a]) * (y - p[a + 1]) / (p[b + 1] - p[a + 1]) + p[a]) d = !d; if (d) M[j * W + i] = 1; } }
      else if (o[0] === 'x' && o[5]) cerca.push([o[1], o[2]], [o[3], o[4]]);
    }
    if (cerca.length > 12) { const cx = cerca.reduce((s, c) => s + c[0], 0) / cerca.length, cy = cerca.reduce((s, c) => s + c[1], 0) / cerca.length; let a = 0, b = 0; for (const [x, y] of cerca) { a = Math.max(a, Math.abs(x - cx)); b = Math.max(b, Math.abs(y - cy)); } for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if ((((i + 0.5) / q - cx) / (a + 1)) ** 2 + (((j + 0.5) / q - cy) / (b + 1)) ** 2 < 1) M[j * W + i] = 1; }
    // a folga: três quadrados em volta
    const R = Math.round((folga || 3) * q), D = new Uint8Array(W * H);
    for (let j = 0; j < H; j++) { let ult = -1e9; for (let i = 0; i < W; i++) { if (M[j * W + i]) ult = i; if (i - ult <= R) D[j * W + i] = 1; } ult = 1e9; for (let i = W - 1; i >= 0; i--) { if (M[j * W + i]) ult = i; if (ult - i <= R) D[j * W + i] = 1; } }
    const E = D.slice(); for (let i = 0; i < W; i++) { let ult = -1e9; for (let j = 0; j < H; j++) { if (D[j * W + i]) ult = j; if (j - ult <= R) E[j * W + i] = 1; } ult = 1e9; for (let j = H - 1; j >= 0; j--) { if (D[j * W + i]) ult = j; if (ult - j <= R) E[j * W + i] = 1; } }
    return E;
  }
  // → '' (natureza), 'mato' (o relevo entra em volta: a ruína, o lugar com arredores) ou 'plano'
  function ondeMora(p) {
    if (!p) return ''; if (p.doLugar) return 'plano';
    const L = typeof p.lugar === 'string' ? p.lugar : ''; if (L === 'ruinas' || L === 'mundo116') return 'plano'; if (['encontro', 'regiao', 'masmorra', 'catacumba'].includes(L)) return '';
    return POVOADO.has(L) || (p.casas || []).length > 1 || (p.predios || []).length > 3 ? 'plano' : '';
  }
  /* (lote 429) O relevo da natureza sai do próprio plano: os morros, os paredões, a falésia, a fenda e o abismo que o gerador fez
     (os mesmos que valem como terreno e que tapam a visão). Antes, um ruído solto punha barrancos sem razão por cima deles,
     atravessando a estrada, e o abismo virava campo. O ruído só entra quando o mestre pede a força do relevo (ou na montanha),
     e sempre baixando até a beira da estrada, da ponte e da casa: a estrada passa pelo vale. */
  function daNatureza(px, p, tipo, forca, seed, bio) {
    const q = px.q || 2, W = px.W * q, H = px.H * q, ch = PixelMapa.decodar(px), auto = !forca || forca === 'auto', N = W * H, mn = Math.min(W, H);
    const cada = (pts, fn) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      for (let j = Math.max(0, Math.floor(y0 * q)); j < Math.min(H, Math.ceil(y1 * q)); j++) for (let i = Math.max(0, Math.floor(x0 * q)); i < Math.min(W, Math.ceil(x1 * q)); i++) { const x = (i + 0.5) / q, y = (j + 0.5) / q; let d = false; for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) { const [xa, ya] = pts[a], [xb, yb] = pts[b]; if ((ya > y) !== (yb > y) && x < (xb - xa) * (y - ya) / (yb - ya) + xa) d = !d; } if (d) fn(j * W + i); } };
    // quanto falta até a estrada, a ponte e a casa (em subquadrados)
    const D = new Float32Array(N).fill(1e6), rua = new Uint8Array(N);
    const semente = (x, y, r2) => { for (let j = Math.max(0, Math.floor((y - r2) * q)); j < Math.min(H, Math.ceil((y + r2) * q)); j++) for (let i = Math.max(0, Math.floor((x - r2) * q)); i < Math.min(W, Math.ceil((x + r2) * q)); i++) { rua[j * W + i] = 1; D[j * W + i] = 0; } };
    for (const c of p.caminhos || []) if (Array.isArray(c.pts)) for (const [x, y] of c.pts) semente(x, y, c.hw || 0.8);
    for (const o of px.o || []) { if (o[0] === 'B') { const L = Math.hypot(o[3] - o[1], o[4] - o[2]) || 1; for (let t = 0; t <= L; t += 0.4) semente(o[1] + (o[3] - o[1]) * t / L, o[2] + (o[4] - o[2]) * t / L, 0.8); } else if (o[0] === 'h') semente(o[1], o[2], Math.max(o[4], o[5]) / 2); else if (o[0] === 'b' || o[0] === 'q') for (let x = Math.min(o[1], o[3]); x <= Math.max(o[1], o[3]); x += 0.5) for (let y = Math.min(o[2], o[4]); y <= Math.max(o[2], o[4]); y += 0.5) semente(x, y, 0.4); }
    for (let k = 0; k < N; k++) if (FEITO.has(ch[k]) && ch[k] !== 86) D[k] = 0;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; if (i) D[k] = Math.min(D[k], D[k - 1] + 1); if (j) { D[k] = Math.min(D[k], D[k - W] + 1); if (i) D[k] = Math.min(D[k], D[k - W - 1] + 1.4); if (i < W - 1) D[k] = Math.min(D[k], D[k - W + 1] + 1.4); } }
    for (let j = H - 1; j >= 0; j--) for (let i = W - 1; i >= 0; i--) { const k = j * W + i; if (i < W - 1) D[k] = Math.min(D[k], D[k + 1] + 1); if (j < H - 1) { D[k] = Math.min(D[k], D[k + W] + 1); if (i) D[k] = Math.min(D[k], D[k + W - 1] + 1.4); if (i < W - 1) D[k] = Math.min(D[k], D[k + W + 1] + 1.4); } }
    // 1) a base: o lado de cima e o de baixo da falésia; a fenda; o abismo
    const B = new Int8Array(N), rel = (p.relevo || []).filter(x => x && x.k === 'poly' && Array.isArray(x.pts) && x.pts.length > 2 && Number.isFinite(x.alt));
    const ab = new Uint8Array(N); for (const a of p.abismos || []) if (a && Array.isArray(a.pts)) cada(a.pts, k => { ab[k] = 1; });
    const fossos = rel.filter(x => x.t === 'fosso').map(x => { const c = []; cada(x.pts, k => c.push(k)); return { alt: x.alt, c, ab: c.length > 0 && c.filter(k => ab[k]).length > c.length / 2 }; }).filter(x => x.c.length && !x.ab);
    const U = fossos.some(f => f.alt <= -3 && f.c.length > N * 0.12) ? 2 : 0; if (U) B.fill(U);
    for (const f of fossos) for (const k of f.c) B[k] = U ? (ch[k] === 65 ? 0 : Math.max(0, U + Math.round(f.alt / 4))) : f.alt <= -6 ? -2 : -1;
    if (U) for (let k = 0; k < N; k++) if (ch[k] === 65) B[k] = 0;      // (a praia fica na altura do mar)
    // 2) o que sobe: os morros e os paredões
    const M = new Int8Array(N), P = new Uint8Array(N);
    for (const x of rel) { const nv = x.t === 'morro' ? (x.alt < 1 ? 0 : Math.max(1, Math.min(3, Math.round(x.alt / 3)))) : x.t === 'montanha' ? Math.max(1, Math.min(2, Math.round(x.alt / 2.7))) : 0; if (nv) cada(x.pts, k => { if (nv > M[k]) M[k] = nv; if (x.t === 'montanha') P[k] = 1; }); }
    // 3) o ruído: na montanha (em cima dos paredões e, leve, em volta) ou na força pedida
    let R = null;
    if (!auto) { const F = FORCA[forca] || FORCA.leve; R = camadas(px, seed, null, tipo === 'montanha' ? Object.assign({ peso: PESO_MONTANHA, ravina: forca !== 'leve' }, forca === 'forte' ? { nmax: 5, mult: 9 } : F) : Object.assign({ peso: c => (AGUA.has(c) || FEITO.has(c) ? 0 : 1), cel: mn * 0.75, ravina: tipo !== 'agua' && forca === 'forte', banco: false, along: bio === 'deserto' ? 2.4 : 1 }, F)); }
    const vale = U > 0 || P.reduce((a, b) => a + b, 0) > N * 0.25;      // (o desfiladeiro, a falésia: o desenho do lugar já é o relevo; o ruído só no alto do paredão)
    if (auto && tipo === 'montanha') R = camadas(px, seed, null, { peso: PESO_MONTANHA, ravina: true, nmax: 3, mult: 8 });
    /* na montanha (e no relevo forte) a estrada sobe e desce com o terreno: cada trecho dela num patamar inteiro (o da maior
       parte da estrada em volta), nunca dentro de uma vala; onde o patamar muda, a escada atravessada */
    if (auto && vale && R) for (let k = 0; k < N; k++) if (!P[k]) R[k] = 0;
    const sobe = !!R && !(auto && vale) && (tipo === 'montanha' || forca === 'forte');
    if (sobe) {
      for (let v = 0; v < 3; v++) { const C = R.slice(), r3 = 3 * q; for (let k = 0; k < N; k++) { if (D[k] > 1.2 * q || AGUA.has(ch[k])) continue; const x = k % W, y = (k / W) | 0, conta = [0, 0, 0, 0, 0, 0]; for (let j = -r3; j <= r3; j++) for (let i = -r3; i <= r3; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < W && Y < H && D[Y * W + X] < q * 0.6) conta[Math.max(0, C[Y * W + X])]++; } let m = Math.max(0, C[k]), n = conta[m]; for (let a = 0; a < 6; a++) if (conta[a] > n) { n = conta[a]; m = a; } R[k] = m; } }
      for (const o of px.o || []) if (o[0] === 'B' || o[0] === 'h' || o[0] === 'b') { const x0 = Math.min(o[1], o[0] === 'h' ? o[1] - o[4] / 2 : o[3]) - 0.8, x1 = Math.max(o[1], o[0] === 'h' ? o[1] + o[4] / 2 : o[3]) + 0.8, y0 = Math.min(o[2], o[0] === 'h' ? o[2] - o[5] / 2 : o[4]) - 0.8, y1 = Math.max(o[2], o[0] === 'h' ? o[2] + o[5] / 2 : o[4]) + 0.8; for (let j = Math.max(0, Math.floor(y0 * q)); j < Math.min(H, y1 * q); j++) for (let i = Math.max(0, Math.floor(x0 * q)); i < Math.min(W, x1 * q); i++) R[j * W + i] = 0; }
    }
    const A = new Int8Array(N);
    for (let k = 0; k < N; k++) {
      if (ab[k]) { A[k] = ch[k] === 86 ? -2 : B[k]; continue; }
      if (AGUA.has(ch[k])) { A[k] = B[k] > 0 && !M[k] ? B[k] : 0; continue; }
      const d = D[k] / q, folga = Math.max(0, Math.floor((d - 0.6) / 1.3));
      let m = P[k] ? M[k] : Math.min(M[k], folga), n = R ? (R[k] > 0 ? (sobe ? R[k] : Math.min(R[k], folga)) : d > 2.2 ? R[k] : 0) : 0;
      if (P[k] && d < 0.4) m = 0;
      A[k] = Math.max(-2, Math.min(auto ? 3 : 5, B[k] + (P[k] ? m + Math.min(2, Math.max(0, n)) : m > 0 ? Math.max(m, n) : n)));
    }
    limpar(A, W, H);
    { const C = A.slice(); for (let k = 0; k < N; k++) C[k] = A[k] - B[k] > 0 ? 1 : 0; const antes = C.slice(); pedacinhos(C, W, H, 14 * q); for (let k = 0; k < N; k++) if (antes[k] && !C[k]) A[k] = B[k]; }
    // a escada de pedra que o gerador pôs na falésia
    const esc = [];
    for (const d of p.pintados || []) if (d.k === 'escadaPedra' && Array.isArray(d.pts) && d.pts.length > 1) { const a = d.pts[0], b = d.pts[d.pts.length - 1], cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, l2 = Math.max(0.6, (d.larg || 1.4) / 2 + 0.1), v = Math.abs(b[1] - a[1]) >= Math.abs(b[0] - a[0]), L = Math.max(1.4, Math.hypot(b[0] - a[0], b[1] - a[1])) / 2, um = z => Math.round(z * 10) / 10;
      esc.push(v ? ['E', um(cx - l2), um(cy - L), um(cx + l2), um(cy + L), 'h', 'escada', a[1] < b[1] ? 'n' : 's'] : ['E', um(cx - L), um(cy - l2), um(cx + L), um(cy + l2), 'v', 'escada', a[0] < b[0] ? 'o' : 'l']); }
    const alt = PixelMapa.altCod(A), base = (px.o || []).filter(x => x[0] !== 'E' || x[6] === 'fixa');
    const ruas = alt ? escadas(px, A, seed, null, true).filter(e => { const x = Math.floor((e[1] + e[3]) / 2 * q), y = Math.floor((e[2] + e[4]) / 2 * q); return D[Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))] < 2 && !esc.some(f => Math.hypot((f[1] + f[3] - e[1] - e[3]) / 2, (f[2] + f[4] - e[2] - e[4]) / 2) < 3); }) : [];
    const novo = Object.assign({}, px, { o: base.concat(esc, ruas) }); if (alt) novo.alt = alt; else delete novo.alt;
    return novo;
  }
  function doTipo(px, tipo, forca, seed, bio, povoado) {
    if (!tipo || forca === 'nenhum') return px;
    // (no automático, o povoado é plano: o relevo só entra quando o mestre pede — e aí, em volta do que é construído)
    if (povoado && (!forca || forca === 'auto') && tipo !== 'montanha' && povoado !== 'mato') { const novo = Object.assign({}, px, { o: (px.o || []).filter(x => x[0] !== 'E' || x[6] === 'fixa') }); delete novo.alt; return novo; }
    const f = forca && forca !== 'auto' ? forca : AUTO[tipo];
    if (tipo === 'montanha' && f === 'forte') return montanha(px, seed);
    const F = FORCA[f] || FORCA.leve, q = px.q || 2, mn = Math.min(px.W, px.H) * q;
    let o, anda = null;
    if (tipo === 'montanha') o = Object.assign({ peso: PESO_MONTANHA, ravina: f !== 'leve' }, F);
    else if (tipo === 'natureza') o = Object.assign({ peso: c => (AGUA.has(c) || FEITO.has(c) ? 0 : VIA.has(c) ? 0.6 : 1), cel: mn * 0.8, ravina: f === 'forte', banco: f !== 'leve', along: bio === 'deserto' ? 2.4 : 1 }, F);
    else if (tipo === 'agua') o = Object.assign({ peso: c => (AGUA.has(c) ? 0 : c === 107 ? 1.4 : VIA.has(c) ? 0.6 : 1), cel: mn * 0.7, ravina: false, banco: true }, F);
    else if (tipo === 'cidade') o = Object.assign({ peso: c => (AGUA.has(c) ? 0 : 1), cel: Math.max(px.W, px.H) * q * 1.1, ravina: false, banco: f !== 'leve' }, F);
    else if (tipo === 'masmorra') { o = Object.assign({ peso: c => (PISO.has(c) ? 1 : 0), cel: Math.max(8, mn * 0.35), ravina: f !== 'leve', rocha: F.nmax }, F); anda = PISO; }
    else return px;
    const A = camadas(px, (seed >>> 0) || 1, null, o);
    if (povoado) { const M = construido(px, 1.5); for (let k = 0; k < A.length; k++) if (M[k]) A[k] = 0; pedacinhos(A, px.W * q, px.H * q, 16 * q); }
    const alt = PixelMapa.altCod(A);
    const novo = Object.assign({}, px, { o: (px.o || []).filter(x => x[0] !== 'E' || x[6] === 'fixa').concat(alt ? escadas(px, A, seed || 1, anda) : []) });
    if (alt) novo.alt = alt; else delete novo.alt;
    return novo;
  }
  // o gancho dos geradores: o plano em pixel que acabou de nascer ganha o relevo do tipo dele, na força escolhida na janela
  // (lote 396) a força que o hexágono do Mapa-múndi pede no Automático: colinas, médio; montes, pedras e desfiladeiro, forte
  const FORCA_DA_TEX = { colinas: 'medio', montes: 'forte', pedras: 'forte', desfiladeiro: 'forte', geleira: 'medio', areia: 'leve' };
  function noPlano(px, p, lugar) {
    try {
      let forca = (typeof App !== 'undefined' && App.opt && App.opt.genAlturas) || 'auto';
      const tex = p && p.hex && p.hex.tex;
      if (forca === 'auto' && tex && FORCA_DA_TEX[tex]) forca = FORCA_DA_TEX[tex];
      { const t = tipoDe(p, lugar); if (forca !== 'nenhum' && ['natureza', 'agua', 'montanha'].includes(t) && p && ['encontro', 'regiao'].includes(p.lugar) && !ondeMora(p)) return daNatureza(px, p, t, forca, (((p.seed || 1) + 991) >>> 0) || 1, p.bioma || p.bioId || p.terreno); }
      return doTipo(px, tipoDe(p, lugar), forca, ((p && p.seed) || 1) + 991, p && (p.bioma || p.bioId || p.terreno), ondeMora(p));
    } catch (e) { console.error(e); return px; }
  }
  // a montanha num plano (devolve um plano novo, com px.alt e as escadas)
  function montanha(px, seed, base) {
    const A = camadas(px, (seed >>> 0) || 1, base), alt = PixelMapa.altCod(A);
    const o = (px.o || []).filter(x => x[0] !== 'E' || x[6] === 'fixa').concat(alt ? escadas(px, A, seed || 1) : []);
    const novo = Object.assign({}, px, { o });
    if (alt) novo.alt = alt; else delete novo.alt;
    return novo;
  }
  // as áreas de terreno da cena (morro, montanha, fosso) como altura: → { A: Int8Array, ids: as áreas usadas } (ou null)
  function dasAreas(sc, px) {
    const q = px.q || 2, W = px.W * q, H = px.H * q, c = sc.cell, sub = c / q, A = new Int8Array(W * H);
    const ids = [];
    for (const s of sc.shapes || []) {
      if (!s.ter || !(s.ter.t in RELEVO_TER) || !RELEVO_TER[s.ter.t]) continue;
      const h = Number(s.ter.h) || 0, nv = s.ter.t === 'fosso' ? (h < -3 ? -2 : -1) : Math.max(1, Math.min(5, Math.round(Math.abs(h) / 3) || RELEVO_TER[s.ter.t]));
      const dentro = (x, y) => {
        if (s.k === 'rect') return x >= Math.min(s.x, s.x + s.w) && x <= Math.max(s.x, s.x + s.w) && y >= Math.min(s.y, s.y + s.h) && y <= Math.max(s.y, s.y + s.h);
        if (s.k === 'ell') { const rx = Math.abs(s.w / 2) || 1, ry = Math.abs(s.h / 2) || 1; return ((x - s.x - s.w / 2) / rx) ** 2 + ((y - s.y - s.h / 2) / ry) ** 2 <= 1; }
        const p = Array.isArray(s.pts) ? (Array.isArray(s.pts[0]) ? [].concat(...s.pts) : s.pts) : [];
        if (s.k === 'free') { const r2 = (Math.max(4, s.sw || 0) / 2) ** 2; for (let i = 0; i + 3 < p.length; i += 2) { const ax = p[i], ay = p[i + 1], bx = p[i + 2], by = p[i + 3], L = (bx - ax) ** 2 + (by - ay) ** 2 || 1, u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L)); if ((ax + u * (bx - ax) - x) ** 2 + (ay + u * (by - ay) - y) ** 2 <= r2) return true; } return false; }
        let d = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const xi = p[i], yi = p[i + 1], xj = p[j], yj = p[j + 1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) d = !d; } return d;
      };
      let pegou = false;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (dentro((i + 0.5) * sub, (j + 0.5) * sub)) { const k = j * W + i; A[k] = nv < 0 ? Math.min(A[k], nv) : Math.max(A[k], nv); pegou = true; }
      if (pegou) ids.push(s.id);
    }
    return ids.length ? { A, ids } : null;
  }
  /* a cena que já existe: as áreas de terreno viram altura; com "montanha", o chão de pedra ganha os patamares.
     → quantos subquadrados ficaram fora do chão (0: nada mudou) */
  function daCena(sc, comMontanha, seed) {
    const px = PixelMapa.planoDe(sc); if (!px || !PixelMapa.valido(sc.px)) return 0;
    const ar = dasAreas(sc, px), base = ar && ar.A;
    if (ar) for (const s of sc.shapes) if (ar.ids.includes(s.id)) s.pxRel = 1;
    const novo = comMontanha ? montanha(px, seed || 1 + Math.floor(Math.random() * 1e9), base) : Object.assign({}, px, base ? { alt: PixelMapa.altCod(base) } : null);
    if (!comMontanha && base) novo.o = (px.o || []).filter(x => x[0] !== 'E' || x[6] === 'fixa').concat(escadas(px, base, seed || 7));
    const A = PixelMapa.altDe(novo); let n = 0; if (A) for (const v of A) if (v) n++;
    sc.px = Object.assign(novo, { n: (sc.px.n || 0) + 1 });
    return n;
  }
  const temRelevo = sc => !!(sc && sc.px && sc.px.alt);
  // (lote 392) é montanha? a Região livre guarda o bioma; o Encontro, o terreno (o do Mapa-múndi também chega assim)
  const ehMontanha = p => !!p && ([p.bioma, p.terreno, p.bioId, p.terrenoNome].includes('montanha') || !!(p.hex && p.hex.ter === 'montanha'));
  return { montanha, daCena, dasAreas, camadas, temRelevo, ehMontanha, PEDRA, doTipo, noPlano, tipoDe, com, TIPO_DO_LUGAR, escadas, PISO };
})();
