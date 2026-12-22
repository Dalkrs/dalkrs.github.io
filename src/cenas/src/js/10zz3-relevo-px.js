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
  /* as escadas: onde o caminho passa de um patamar para outro; e umas poucas escavadas na rocha, longe do caminho,
     ligando dois patamares vizinhos. → as peças 'E' (em quadrados) */
  function escadas(px, A, seed, ANDA) {
    const VIA_ = ANDA || VIA;
    const q = px.q || 2, W = px.W * q, H = px.H * q, ch = PixelMapa.decodar(px), out = [], usado = new Uint8Array(W * H);
    const poe = (x, y, dir, tipo) => {
      const k = y * W + x; if (usado[k]) return;
      for (let j = -q * 5; j <= q * 5; j++) for (let i = -q * 5; i <= q * 5; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < W && Y < H) usado[Y * W + X] = 1; }
      const cx = (x + 0.5) / q, cy = (y + 0.5) / q, um = v => Math.round(v * 10) / 10;
      out.push(dir === 'h' ? ['E', um(cx - 0.5), um(cy - 0.6), um(cx + 0.5), um(cy + 0.6), 'h', tipo] : ['E', um(cx - 0.6), um(cy - 0.5), um(cx + 0.6), um(cy + 0.5), 'v', tipo]);
    };
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
      const i = y * W + x; if (!VIA_.has(ch[i])) continue;
      if (VIA_.has(ch[i + W]) && A[i + W] !== A[i] && Math.abs(A[i + W] - A[i]) <= 2) poe(x, y, 'h', ch[i] === 116 ? 'rampa' : 'escada');
      else if (VIA_.has(ch[i + 1]) && A[i + 1] !== A[i] && Math.abs(A[i + 1] - A[i]) <= 2) poe(x, y, 'v', ch[i] === 116 ? 'rampa' : 'escada');
    }
    // escavadas na rocha: até 4, em paredões de um nível só (para o sul), longe das outras
    let n = 0;
    for (let t = 0; t < 4000 && n < 4; t++) {
      const x = Math.floor(hz(t, 1, seed) * (W - 4)) + 2, y = Math.floor(hz(t, 2, seed) * (H - 4)) + 2, i = y * W + x;
      if (usado[i] || A[i] <= 0 || A[i + W] !== A[i] - 1 || !PEDRA.has(ch[i]) || AGUA.has(ch[i + W])) continue;
      if (A[i - 1] !== A[i] || A[i + 1] !== A[i]) continue;
      poe(x, y, 'h', 'escada'); n++;
    }
    return out;
  }
  /* (lote 394) o relevo de cada tipo de lugar, na força pedida (leve, médio, forte; "auto": a de cada tipo) */
  const FORCA = { leve: { nmax: 1, mult: 4 }, medio: { nmax: 2, mult: 6.5 }, forte: { nmax: 3, mult: 9 } };
  const AUTO = { montanha: 'forte', natureza: 'leve', cidade: 'leve', masmorra: 'medio', agua: 'medio' };
  const PISO = new Set([119, 112, 114, 72, 67, 68, 88, 80, 82]);       // o chão de andar da masmorra (assoalho, pátio, rua, taco, laje, mármore, ladrilho)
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
  function doTipo(px, tipo, forca, seed, bio) {
    if (!tipo || forca === 'nenhum') return px;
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
    const A = camadas(px, (seed >>> 0) || 1, null, o), alt = PixelMapa.altCod(A);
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
      return doTipo(px, tipoDe(p, lugar), forca, ((p && p.seed) || 1) + 991, p && (p.bioma || p.bioId || p.terreno));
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
  return { montanha, daCena, dasAreas, camadas, temRelevo, ehMontanha, PEDRA, doTipo, noPlano, tipoDe, com, TIPO_DO_LUGAR, escadas };
})();
