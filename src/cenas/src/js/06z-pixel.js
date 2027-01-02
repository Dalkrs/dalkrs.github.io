/* ---------------------------------------------------------------
   06z. PIXEL — o mapa em pixel art (lote 251)
   Uma cena pode ter, em vez de (ou por cima de) uma imagem de fundo, o "plano em pixel" (sc.px): o chão numa grade
   (q subquadrados por quadrado, cada um com um material) e as peças (casas, muralhas, torres, árvores, barracas, barcos,
   pontes, fontes, lampiões, prédios). O site desenha o plano em pixel art de 16 bits: 8 pixels de arte por quadrado,
   paleta fixa, pontilhado 4x4, contorno de 1 pixel e sombra dura (a luz vem do noroeste). O plano pesa pouco, é igual
   para todos (o mesmo desenho em qualquer aparelho) e o mestre pode pintar por cima.

   sc.px = { v: 1, q: 2, W, H (quadrados), c: o chão (RLE: o material e quantas vezes, linha por linha, da grade de
   W*q x H*q), o: [as peças], n: o número da versão (muda a cada edição) }.
   As peças (tudo em quadrados, com uma casa decimal):
     ['h', cx, cy, ang (graus: para onde a casa olha, da rua para dentro), larg, fundo, telhado]   a casa
     ['b', x0, y0, x1, y1, telhado, h (1: a cumeeira de leste a oeste; 0: de norte a sul; -1: a maior)]  o prédio
     ['q', x0, y0, x1, y1, telhado ('' = o topo de pedra, com ameias)]   a torre quadrada
     ['o', x, y, r]   a torre redonda
     ['c', x, y, r, telhado]   a cúpula/abside (um disco de telhado)
     ['Y', cx, cy, larg, fundo, tipo]   a moradia da tribo (tenda, iurte, iglu, palafita, cabana) (lote 370)
     ['W', larg, fechada (0/1), [x, y, …], [[x, y, r], …] (os portões: os buracos)]   a muralha
     ['B', x0, y0, x1, y1, material ('pedra'|'madeira')]   a ponte (ou o píer: 'pier')
     ['T', x, y, r, fora (0/1)]   a árvore
     ['s', x, y, larg, alt, cor]   a barraca
     ['v', x, y, comp]   o barco
     ['f', x, y, r, estatua (0/1)]   a fonte
     ['y', x, y]   o lampião
     ['R', x, y, r]   a pedra grande (lote 287)
   --------------------------------------------------------------- */
const PixelMapa = (() => {
  /* pixels de arte por quadrado (lote 420: 16 nos mapas de até 8000 quadrados — o dobro de detalhe; 8 nos maiores, para não
     pesar no notebook). Escolhido a cada desenho, no começo do desenhar0. */
  let S = 8;
  const sDe = px => (px && !px.pv && px.W * px.H <= 8000 ? 16 : 8);      // (pv: a prévia da janela, mais leve)
  const hx = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  const PAL = {};
  Object.entries({
    G0: '#2f4d33', G1: '#3e6640', G2: '#4f7d4a', G3: '#6c9a57', G4: '#8bb86a',
    F0: '#263d2c', F1: '#30503a', F2: '#3d6444',
    D0: '#5c4a35', D1: '#735d40', D2: '#8a704d', D3: '#a3885d',
    C0: '#33323a', C1: '#5b5a64', C2: '#6f6e79', C3: '#84838d', C4: '#9b9aa3',
    P0: '#46454e', P1: '#8a8790', P2: '#a19fa6', P3: '#b9b6ba',
    Q0: '#4a433d', Q1: '#7d7268', Q2: '#93877b', Q3: '#a89b8d',
    M0: '#4d3f33', M1: '#65523f', M2: '#7a644b',
    W0: '#173450', W1: '#21496b', W2: '#2c5e86', W3: '#4f8db3', W4: '#9fd3e6',
    K0: '#1c1b22', K1: '#45444f', K2: '#62616d', K3: '#7f7e8a', K4: '#a2a1ab',
    T0: '#1b2e20', T1: '#28472c', T2: '#36613a', T3: '#4c7f47', T4: '#6fa35c',
    O0: '#17161b', Y0: '#ffd98a',
    B0: '#3e2b1d', B1: '#5a3f29', B2: '#7a5838', B3: '#98734b',
    A0: '#a8915e', A1: '#c2aa72', A2: '#d6c088', A3: '#e6d4a2',
    N0: '#b9c6cf', N1: '#d2dde3', N2: '#e7eef1', N3: '#f7fafb',
    R0: '#3a3833', R1: '#55524a', R2: '#6e6a60', R3: '#8a857a',
    L0: '#5a1c10', L1: '#a8321a', L2: '#e0622a', L3: '#ffb347',
    // (lote 325) o brejo (o pântano de sempre) e o enxofre (o Pântano Amarelo): o chão e a água de cada um
    J0: '#262d1c', J1: '#323a22', J2: '#3f4729', J3: '#4d5631', J4: '#68743d', J5: '#1a2420', J6: '#33473b',
    E0: '#5e4b1e', E1: '#7a6326', E2: '#93782e', E3: '#ad8f38', E4: '#c4ae46', E5: '#ddca72', E6: '#3e3016',
    WY0: '#3e3c16', WY1: '#5e5a1e', WY2: '#7c7626', WY3: '#b8ad40', WY4: '#ece27e',
    WB0: '#172219', WB1: '#203126', WB2: '#2b4030', WB3: '#56704a', WB4: '#9fb884',
    // (lote 328) o basalto e a cinza; a terra corrompida; a tundra; o chão de cristal
    X0: '#18161a', X1: '#26232a', X2: '#35313a', X3: '#57525c', X4: '#ff7a2a', X5: '#ffc24a',
    U0: '#2a2030', U1: '#3a2c44', U2: '#4a3a56', U3: '#5e4a6c', U4: '#c04ad8', U5: '#140e18',
    Z0: '#55604e', Z1: '#68745e', Z2: '#7c8770', Z3: '#d9e4ea', Z4: '#eef5f8',
    QZ0: '#5e6878', QZ1: '#76808f', QZ2: '#8e98a6', QZ3: '#cfe4f2', QZ4: '#9ad8ff',      // (lote 429: usavam os nomes Q0 a Q3, os da pedra do cais, e o cais ficava azul)
  }).forEach(([k, v]) => { PAL[k] = hx(v); });
  const ROOF = {};
  Object.entries({
    ardosia: ['#353b4a', '#475064', '#5b667d', '#76829a'], ardosia2: ['#3a3f4a', '#4e5462', '#646b7b', '#808797'],
    barro: ['#6e2f24', '#8f4130', '#ad573d', '#c9775a'], barro2: ['#7a3a26', '#9c4f33', '#b9683f', '#d18a5e'],
    tabua: ['#4f3626', '#684732', '#80593e', '#9c7150'], sape: ['#6a5a32', '#85723f', '#9f894c', '#b9a262'],
    cobre: ['#2e5a56', '#3d7470', '#4f8f87', '#73afa4'], chumbo: ['#2f3340', '#3e4353', '#525869', '#6c7386'],
    pedra: ['#4a4954', '#62616d', '#7b7a86', '#9897a2'], laca: ['#5c1a1a', '#7d2420', '#a3342a', '#c9584a'],
    verde: ['#2a4a2e', '#365e3a', '#467a4a', '#5f9862'], areia: ['#7d6a48', '#9a8458', '#b39c68', '#cbb680'],
    ruina: ['#4e2c24', '#64392c', '#7a4a38', '#8e5c48'],
  }).forEach(([k, v]) => { ROOF[k] = v.map(hx); });
  const TOLDOS = [['#a8402f', '#e8dcc0'], ['#2f5f86', '#e8dcc0'], ['#c69432', '#7a2c26'], ['#4f7a38', '#e8dcc0'], ['#7a2f45', '#e0c27a']].map(p => p.map(hx));
  // (lote 259) as estações: trocam as cores da grama, do mato e das árvores (e a neve nos telhados) só enquanto desenha
  const ESTACOES = {
    primavera: { G2: '#55894c', G3: '#74a65c', G4: '#9cc777', T3: '#5d9150', T4: '#e8a6c0' },
    outono: { G0: '#3f4429', G1: '#545530', G2: '#6d6936', G3: '#8a7f3e', G4: '#a6964a', F0: '#2c3024', F1: '#3a3e2a', F2: '#4a4d31',
      T0: '#3a1e12', T1: '#6e2f14', T2: '#a84a18', T3: '#d0722a', T4: '#e8a040' },
    inverno: { G0: '#9aa8b3', G1: '#b9c6cf', G2: '#d2dde3', G3: '#e7eef1', G4: '#f7fafb', F0: '#7d8a95', F1: '#93a1ac', F2: '#aab7c1',
      T0: '#13241a', T1: '#1f3a26', T2: '#2c4f33', T3: '#c9d6dd', T4: '#eef4f7', W0: '#2a4a63', W1: '#3f6683', W2: '#5d86a3', W3: '#8fb3cc', W4: '#d6e8f2',
      D1: '#8a7a66', D2: '#a1937f', M1: '#7e7265' },
  };
  const ESTACAO_NOMES = [['verao', 'Verão'], ['primavera', 'Primavera'], ['outono', 'Outono'], ['inverno', 'Inverno']];
  function comEstacao(est, fn) {
    const t = ESTACOES[est]; if (!t) return fn();
    const guarda = [];
    for (const [k, v] of Object.entries(t)) { const a = PAL[k], n = hx(v); guarda.push([a, a.slice()]); a[0] = n[0]; a[1] = n[1]; a[2] = n[2]; }
    if (est === 'inverno') for (const pal of Object.values(ROOF)) for (const i of [2, 3]) { const a = pal[i], n = hx(i === 3 ? '#f2f6f8' : '#d3dde4'); guarda.push([a, a.slice()]); a[0] = n[0]; a[1] = n[1]; a[2] = n[2]; }
    try { return fn(); } finally { for (const [a, v] of guarda) { a[0] = v[0]; a[1] = v[1]; a[2] = v[2]; } }
  }
  // os materiais do chão: [nome, o que mostra no pincel]
  const MATS = [['.', 'Campo de fora'], ['g', 'Grama'], ['t', 'Terra'], ['e', 'Estrada de terra'], ['j', 'Jardim'], ['r', 'Rua'], ['R', 'Rua larga'], ['p', 'Praça'], ['c', 'Cais'], ['l', 'Lama'],
    ['P', 'Pátio'], ['a', 'Água'], ['m', 'Margem de pedra'], ['A', 'Areia'], ['n', 'Neve'], ['k', 'Rocha'], ['w', 'Assoalho'], ['L', 'Lava'], ['F', 'Plantação'], ['S', 'Capim seco'], ['G', 'Cascalho'], ['I', 'Gelo'], ['_', 'Como era (a imagem)'], ['V', 'Vazio (escuro)'], ['b', 'Brejo'], ['y', 'Lodo de enxofre'], ['x', 'Basalto'], ['u', 'Terra corrompida'], ['z', 'Tundra'], ['Q', 'Chão de cristal'], ['O', 'Placas de metal (magitec)'],
    // (lote 369) os chãos de dentro: o ladrilho em xadrez, o taco em espinha, o mármore e a laje escura do porão
    ['X', 'Ladrilho (xadrez)'], ['H', 'Taco (espinha)'], ['D', 'Mármore'], ['C', 'Laje escura (porão)'],
    // (lote 420) a rocha bruta (a massa de pedra em volta da masmorra) e a laje gasta do corredor
    ['K', 'Rocha bruta'], ['E', 'Laje gasta (corredor)'], ['Y', 'Sal (crosta)'],
    // (lote 497) o chão das ruínas
    ['f', 'Rua antiga (lajes rachadas)'], ['q', 'Rua de Iroma (placas)'], ['d', 'Cinza e entulho']];
  const MAT_OK = new Set(MATS.map(m => m[0]));
  const PAV = new Set(['r', 'R', 'p', 'c', 'P']), PAV8 = new Uint8Array(256); for (const c of PAV) PAV8[c.charCodeAt(0)] = 1;

  /* ---------------- o plano: ler e escrever o chão ---------------- */
  function decodar(px) {
    const q = px.q || 2, w = px.W * q, h = px.H * q, out = new Uint8Array(w * h);
    const s = String(px.c || ''); let i = 0, k = 0;
    while (i < s.length && k < out.length) {
      const ch = s[i++]; let num = 0, tem = false;
      while (i < s.length && s.charCodeAt(i) >= 48 && s.charCodeAt(i) <= 57) { num = num * 10 + (s.charCodeAt(i++) - 48); tem = true; }
      const n = tem ? num : 1, v = MAT_OK.has(ch) ? ch.charCodeAt(0) : 46;
      out.fill(v, k, Math.min(out.length, k + n)); k += n;
    }
    if (k < out.length) out.fill(46, k);
    return out;
  }
  function encodar(arr) {
    let s = '', i = 0;
    while (i < arr.length) { let j = i + 1; while (j < arr.length && arr[j] === arr[i]) j++; s += String.fromCharCode(arr[i]) + (j - i > 1 ? j - i : ''); i = j; }
    return s;
  }
  function valido(px) {
    return !!(px && typeof px === 'object' && px.v === 1 && Number.isInteger(px.W) && Number.isInteger(px.H) && px.W > 0 && px.H > 0 && px.W <= 640 && px.H <= 640 && px.W * px.H <= 640 * 420 && typeof px.c === 'string' && Array.isArray(px.o));
  }
  /* O plano grande pode morar num arquivo do site (px.src = 'mapas/<nome>.json', ao lado das Cenas): a cena só aponta
     para ele, e o documento da cena fica leve. Quando o mestre pinta por cima, o plano passa a morar na cena. */
  const SRC_OK = /^mapas\/[a-z0-9_-]{1,60}\.json$/;
  const arquivos = new Map();          // src -> { px } | { esperando } | { erro }
  function planoDe(sc) {
    const px = sc && sc.px;
    if (valido(px)) return px;
    if (!px || px.v !== 1 || typeof px.src !== 'string' || !SRC_OK.test(px.src)) return null;
    const a = arquivos.get(px.src);
    if (a) return a.px || null;
    arquivos.set(px.src, { esperando: true });
    fetch(new URL(px.src, location.href).href, { cache: 'force-cache' }).then(r => (r.ok ? r.json() : Promise.reject(new Error(r.status)))).then(j => {
      arquivos.set(px.src, valido(j) ? { px: j } : { erro: true });
      if (typeof Render !== 'undefined') Render.request();
    }).catch(() => arquivos.set(px.src, { erro: true }));
    return null;
  }

  /* ---------------- o ruído e o pontilhado (sempre o mesmo, em qualquer aparelho) ---------------- */
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16);
  const by = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
  function h32(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  /* (lote 535) no mundo grande, a janela anda e o chão é redesenhado: o ruído conta a partir do canto do mundo (px.ox, px.oy, em
     quadrados), para a grama e as pedras não mudarem de lugar debaixo de quem está parado */
  let OX = 0, OY = 0, QX = 0, QY = 0; const hp = (x, y, s) => h32(x + OX, y + OY, s), vnoise = (x, y, cel, s) => vn0(x + OX, y + OY, cel, s), corDoChao = (m, x, y) => corCh(m, x + OX, y + OY);
  function vn0(x, y, cel, s) {
    const gx = x / cel, gy = y / cel, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
    const a = h32(x0, y0, s), b = h32(x0 + 1, y0, s), c = h32(x0, y0 + 1, s), d = h32(x0 + 1, y0 + 1, s);
    return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy;
  }
  const dith = (n, x, y, cores) => { const k = cores.length; let v = Math.floor(n * k + (by(x, y) - 0.5) * 0.9); return cores[v < 0 ? 0 : v >= k ? k - 1 : v]; };
  function pedra(x, y, bw, bh, cores, junta, seed, desl) {
    const fil = Math.floor(y / bh), off = desl ? (fil & 1) * (bw >> 1) : 0, col = Math.floor((x + off) / bw);
    if (y % bh === 0 || (x + off) % bw === 0) return junta;
    const c = cores[Math.floor(h32(col, fil, seed) * cores.length)];
    return (y % bh === 1 || (x + off) % bw === 1) ? [Math.min(255, c[0] * 1.12), Math.min(255, c[1] * 1.12), Math.min(255, c[2] * 1.12)] : c;
  }
  const P_ = k => PAL[k];
  const CG = ['G0', 'G1', 'G2', 'G3'].map(P_), CF = ['F0', 'F1', 'F2'].map(P_), CD = ['D0', 'D1', 'D2'].map(P_), CL = ['M0', 'M1', 'M2'].map(P_), CJ = ['G1', 'G2', 'G3', 'G4'].map(P_);
  const CW = ['W0', 'W1', 'W2'].map(P_), CA = ['A0', 'A1', 'A2', 'A3'].map(P_), CN = ['N0', 'N1', 'N2', 'N3'].map(P_), CR = ['R0', 'R1', 'R2', 'R3'].map(P_), CLV = ['L0', 'L1', 'L2', 'L3'].map(P_);
  const RUA = ['C1', 'C2', 'C2', 'C3'].map(P_), RUAG = ['C2', 'C3', 'C3', 'C4'].map(P_), PRA = ['P1', 'P2', 'P2', 'P3'].map(P_), CAI = ['Q1', 'Q2', 'Q2', 'Q3'].map(P_);
  const CS = ['G3', 'A1', 'G4', 'A0'].map(P_);
  const CG2 = ['R1', 'R2', 'R3', 'Q2'].map(P_);
  const CJB = ['J1', 'J2', 'J3', 'J2'].map(P_), CEY = ['E1', 'E2', 'E3', 'E2'].map(P_);
  const CBX = ['X1', 'X2', 'X1', 'X3'].map(P_), CCU = ['U1', 'U2', 'U3', 'U2'].map(P_), CTZ = ['Z0', 'Z1', 'Z2', 'Z1'].map(P_), CQZ = ['QZ0', 'QZ1', 'QZ2', 'QZ1'].map(P_);
  const CWY = ['WY0', 'WY1', 'WY2'].map(P_), CWB = ['WB0', 'WB1', 'WB2'].map(P_);
  const ROCHA_B = [[38, 36, 42], [50, 47, 54], [62, 59, 64], [76, 72, 76], [90, 86, 88]];      // (lote 420) a rocha bruta
  const CMR = ['#24402f', '#2f5236', '#3c663c'].map(hx), RUAV = ['#23262c', '#343942', '#474e58', '#5d6570', '#78818b', '#969ea5'].map(hx), RUAI = ['#141a22', '#26303c', '#374553', '#4a5b6b', '#667a89', '#8ea1ad'].map(hx), FERR = ['#4a2418', '#6e3820', '#8c4a28'].map(hx), CINZ = ['#3a3634', '#4a4541', '#59534d', '#474240'].map(hx);
  const MURO = ['K2', 'K2', 'K3'].map(P_), PAT = ['P1', 'P1', 'P2'].map(P_), MAD = ['B2', 'B3', 'B2', 'B1'].map(P_);
  function corCh(m, x, y) {
    const n1 = vn0(x, y, 14, 1), n2 = vn0(x, y, 5, 2);
    switch (m) {
      // (lote 497) as lajes grandes e rachadas, as placas da rua de Iroma e a cinza com cacos (uma laje tem um quadrado, mais ou menos)
      case 102: case 113: { const ir = m === 113, L = Math.max(7, Math.round(S * (ir ? 1.5 : 1.06))), Lh = Math.max(7, Math.round(S * (ir ? 1.5 : 0.98))), f = Math.floor(y / Lh), o = x + (f % 2) * (L >> 1), c = Math.floor(o / L), e = o - c * L, g = y - f * Lh, h = h32(c, f, 301), ra = vn0(x, y, S / 4, 303), n3 = vn0(x, y, S, 305); let v = (ir ? 0.42 : 0.44) + h * 0.26 + (ra - 0.5) * 0.1;
        if (!e || !g) { if (n3 > 0.52) return dith(ra, x, y, CMR); v = 0.06; } else if (e === 1 || g === 1) v += 0.13; else if (e === L - 1 || g === Lh - 1) v -= 0.1; if (h > 0.74 && Math.abs(e - L / 2 + (ra - 0.5) * L * 0.8) < 0.8) v = 0.08; if (ir && h32(c, f, 307) < 0.2 && Math.abs(g - (Lh >> 1)) < 1) return n1 > 0.5 ? [34, 179, 184] : [19, 82, 90];
        const r = ir ? RUAI : RUAV, k = Math.max(0, Math.min(0.999, v)) * (r.length - 1), i = Math.floor(k); if (ir && vn0(x, y, S * 0.7, 309) > 0.76) return dith(ra, x, y, FERR); return r[Math.min(r.length - 1, i + (k - i > by(x, y) * 0.6 + 0.2 ? 1 : 0))]; }
      case 100: { const h = h32(x >> 1, y >> 1, 311); return h < 0.05 ? [128, 120, 108] : h < 0.08 ? [30, 28, 28] : dith(0.5 * n1 + 0.5 * n2, x, y, CINZ); }
      case 103: { if (h32(x, y, 3) < 0.012) return PAL.G4; return dith(0.65 * n1 + 0.35 * n2, x, y, CG); }         // g
      case 116: return vn0(x, y, 20, 41) > 0.5 ? dith(0.65 * n1 + 0.35 * n2, x, y, CG) : dith(0.5 * n1 + 0.5 * n2, x, y, CD);   // t (terra com grama)
      case 71: return dith(0.5 * n1 + 0.5 * n2, x, y, CG2);                                                       // G (lote 268: o cascalho, a pedra solta clara)
      case 83: return dith(0.45 * n1 + 0.55 * n2, x, y, CS);                                                       // S (lote 266: o capim seco da savana)
      case 70: return (y >> 1) % 2 ? dith(0.4 + 0.5 * n1, x, y, CD) : dith(0.5 + 0.4 * n2, x, y, CJ);                // F (lote 258: a plantação, em fileiras)
      case 101: return dith(0.55 * n1 + 0.45 * n2, x, y, CD);                                                     // e (lote 252: a estrada de terra, sem grama)
      case 106: return dith(0.6 * n2 + 0.4 * n1, x, y, CJ);                                                       // j
      case 114: return pedra(x, y, 3, 2, RUA, PAL.C0, 4, true);                                                    // r
      case 82: return pedra(x, y, 4, 3, RUAG, PAL.C0, 5, true);                                                    // R
      case 112: return pedra(x, y, 5, 5, PRA, PAL.P0, 6, false);                                                   // p
      case 99: return pedra(x, y, 6, 3, CAI, PAL.Q0, 7, true);                                                     // c
      case 108: return dith(0.4 * n1 + 0.6 * n2, x, y, CL);                                                        // l
      case 80: return pedra(x, y, 4, 4, PAT, PAL.P0, 9, false);                                                    // P
      case 109: return pedra(x, y, 4, 2, MURO, PAL.K1, 8, true);                                                   // m
      case 65: return dith(0.5 * n1 + 0.5 * n2, x, y, CA);                                                         // A
      case 110: return dith(0.5 * n1 + 0.5 * n2, x, y, CN);
      case 89: {                                                                                                   // Y (lote 423: o sal — a crosta branca em placas, com as rachaduras finas e tortas)
        const v1 = vn0(x, y, 9, 471), v2 = vn0(x, y, 13, 473);
        if (Math.abs(v1 - 0.5) < 0.018 || Math.abs(v2 - 0.5) < 0.014) return [176, 164, 154];
        const t = 0.95 + 0.06 * v2 + (n2 - 0.5) * 0.05; return [238 * t, 232 * t, 226 * t];
      }                                                        // n
      case 107: return pedra(x, y, 7, 5, CR, PAL.R0, 11, true);                                                    // k
      case 75: {                                                                                                   // K (lote 420: a rocha bruta — natural, com as rachaduras e os veios)
        const n3 = vn0(x, y, 9, 401), rac = Math.abs(vn0(x, y, 11, 403) - 0.5) < 0.022 || Math.abs(vn0(x, y, 7, 407) - 0.5) < 0.014;
        if (rac) return [24, 22, 26];
        const v = 0.5 * n1 + 0.3 * n3 + 0.2 * n2, c = dith(v, x, y, ROCHA_B);
        return h32(x, y, 409) < 0.012 ? [118, 112, 104] : c;
      }
      case 69: {                                                                                                   // E (lote 420: a laje gasta do corredor — pedras irregulares, juntas escuras)
        const r = pedra(x, y, Math.round(9 * S / 8), Math.round(6 * S / 8), [[78, 74, 72], [70, 66, 66], [86, 82, 78], [64, 60, 62]], [30, 28, 30], 411, true);
        return h32(x, y, 413) < 0.03 ? [52, 64, 44] : h32(x, y, 417) < 0.02 ? [96, 92, 86] : r;      // o musgo e o brilho do gasto
      }
      case 119: { const pl = (x / 3) | 0, off = (h32(pl, 0, 21) * 12) | 0, jy = (y + off) % 12; if (x % 3 === 0) return PAL.B1; if (jy === 0) return PAL.B0; return MAD[(h32(pl, (y + off) >> 4, 22) * 4) | 0]; }   // w (lote 261: tábuas com emendas)                                                                                 // w
      case 76: return dith(0.5 * n1 + 0.5 * vn0(x, y, 4, 12), x, y, CLV);                                       // L
      case 98: {                                                                                                   // b (lote 325: o brejo)
        const p = vn0(x, y, 6, 91), m2 = vn0(x, y, 11, 93);
        if (p > 0.72) return p > 0.78 && h32(x, y, 95) < 0.3 ? PAL.J6 : PAL.J5;                                      // as poças escuras
        if (p > 0.7) return PAL.J0;                                                                                // a beira da poça
        if (h32(x, y, 97) < 0.02) return PAL.J4;                                                                   // os fiapos de junco
        return m2 > 0.8 ? dith(0.5 * n1 + 0.5 * n2, x, y, CL) : dith(0.55 * n1 + 0.45 * n2, x, y, CJB);           // o lodo e o musgo
      }
      case 120: {                                                                                                  // x (lote 328: o basalto)
        const r_ = Math.abs(vn0(x, y, 9, 121) - 0.5), cz = vn0(x, y, 13, 123);
        if (r_ < 0.012 && h32(x, y, 125) < 0.8) return h32(x, y, 127) < 0.35 ? PAL.X5 : PAL.X4;                     // a rachadura que brilha
        if (r_ < 0.03) return PAL.X0;
        if (cz > 0.7) return dith(0.5 + 0.5 * n2, x, y, ['X2', 'X3', 'X3'].map(P_));                                  // a cinza
        return dith(0.55 * n1 + 0.45 * n2, x, y, CBX);
      }
      case 117: {                                                                                                  // u (lote 328: a terra corrompida)
        const r_ = Math.abs(vn0(x, y, 8, 131) - 0.5);
        if (r_ < 0.018) return PAL.U5;                                                                             // as rachaduras
        if (h32(x, y, 133) < 0.006) return PAL.U4;                                                                 // os pontinhos que brilham
        return dith(0.5 * n1 + 0.5 * n2, x, y, CCU);
      }
      case 122: {                                                                                                  // z (lote 328: a tundra)
        const nv_ = vn0(x, y, 10, 141);
        if (nv_ > 0.7) return nv_ > 0.78 ? PAL.Z4 : PAL.Z3;                                                        // as manchas de neve
        if (h32(x, y, 143) < 0.01) return PAL.Z3;
        return dith(0.55 * n1 + 0.45 * n2, x, y, CTZ);
      }
      case 79: {                                                                                                   // O (lote 342: as placas de metal do magitec)
        const cy = y >> 3, xs = x + (cy & 1) * 8, bx = xs & 15, bq = y & 7, cx = xs >> 4;                          // placas de 16×8, desencontradas
        if (bx === 0 || bq === 0) {                                                                                // a junta: escura, e às vezes a linha de luz
          const luz = bx === 0 ? h32(cx, cy, 161) < 0.22 && bq > 1 && bq < 7 : h32(cx, cy, 167) < 0.14 && bx > 1 && bx < 15;
          return luz ? (h32(x, y, 163) < 0.4 ? [160, 240, 250] : [95, 212, 230]) : [34, 40, 48];
        }
        if ((bx === 2 || bx === 14) && (bq === 2 || bq === 6)) return [138, 150, 164];                             // os rebites
        const t = h32(cx, cy, 165), sh = bq === 1 || bx === 1 ? 1.1 : bq === 7 || bx === 15 ? 0.86 : 1;
        const c = t < 0.33 ? [72, 82, 94] : t < 0.66 ? [80, 91, 104] : [66, 75, 86], d = (by(x, y) - 0.5) * 6 * n2;
        return [c[0] * sh + d, c[1] * sh + d, c[2] * sh + d];
      }
      case 88: {                                                                                                   // X (lote 369: o ladrilho em xadrez — a cozinha, o banheiro)
        const qx = x >> 2, qy = y >> 2, cl = (qx + qy) & 1, bx = x & 3, bq = y & 3, d = (by(x, y) - 0.5) * 10 * n2;
        if (bx === 0 || bq === 0) return cl ? [150, 146, 136] : [44, 60, 66];
        const c = cl ? [222, 216, 202] : [70, 104, 114], sh = bx === 1 || bq === 1 ? 1.08 : 1;
        return [c[0] * sh + d, c[1] * sh + d, c[2] * sh + d];
      }
      case 72: {                                                                                                   // H (lote 369: o taco em espinha de peixe — a casa nobre, a biblioteca)
        const u = (x + y) & 7, v = (x - y) & 7, lado = ((x >> 2) + (y >> 2)) & 1, k = lado ? u : v, faixa = lado ? (x - y) >> 2 : (x + y) >> 2;
        if (k === 0) return [58, 36, 20];
        const t = h32(faixa, lado, 171), c = t < 0.33 ? [150, 96, 54] : t < 0.66 ? [136, 86, 48] : [160, 106, 60], sh = k === 1 ? 1.1 : k === 7 ? 0.86 : 1;
        return [c[0] * sh, c[1] * sh, c[2] * sh];
      }
      case 68: {                                                                                                   // D (lote 369: o mármore — o templo, o salão nobre)
        const bx = x % 8, bq = y % 8;
        if (bx === 0 || bq === 0) return [150, 144, 132];
        const veio = Math.abs(vn0(x, y, 7, 181) - 0.5) < 0.035 + 0.02 * n2;
        const cl = ((x >> 3) + (y >> 3)) & 1, c = cl ? [228, 222, 210] : [206, 200, 188];
        if (veio) return [c[0] - 46, c[1] - 46, c[2] - 40];
        const d = (by(x, y) - 0.5) * 8 * n1; return [c[0] + d, c[1] + d, c[2] + d];
      }
      case 67: {                                                                                                   // C (lote 369: a laje escura do porão, da adega e das celas)
        const r = pedra(x, y, Math.round(6 * S / 8) + (S > 8 ? 2 : 0), Math.round(4 * S / 8) + (S > 8 ? 1 : 0), [[64, 62, 66], [58, 56, 60], [70, 68, 72], [54, 52, 58]], [26, 24, 28], 191, true);      // (lote 420: as lajes na escala do detalhe)
        return h32(x, y, 193) < 0.02 ? [44, 58, 40] : r;                                                           // o musgo nas frestas
      }
      case 81: {                                                                                                   // Q (lote 328: o chão de cristal)
        if (h32(x, y, 151) < 0.008) return h32(x, y, 153) < 0.5 ? PAL.QZ3 : PAL.QZ4;                               // o brilho
        const fa = ((x + y * 2) >> 2) + ((x * 2 - y) >> 3);
        return (fa & 3) === 0 && n2 > 0.55 ? PAL.QZ2 : dith(0.5 * n1 + 0.5 * n2, x, y, CQZ);                        // as faces
      }
      case 121: {                                                                                                  // y (lote 325: o lodo de enxofre)
        const c = vn0(x, y, 7, 101), r2 = vn0(x, y, 3, 103);
        if (c > 0.8) return r2 > 0.7 ? PAL.E5 : PAL.E4;                                                           // a crosta amarela
        if (c < 0.2 && r2 < 0.35) return PAL.E6;                                                                   // o lodo escuro
        if (h32(x, y, 105) < 0.015) return PAL.E0;
        return dith(0.55 * n1 + 0.45 * n2, x, y, CEY);
      }
      case 97: return null;                                                                                        // a (à parte)
      default: return dith(0.65 * n1 + 0.35 * n2, x, y, CF);                                                       // . (fora)
    }
  }

  /* ---------------- as máscaras pequenas (na caixa da peça) ---------------- */
  function caixa(x0, y0, x1, y1, PW, PH) { x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(PW, Math.ceil(x1)); y1 = Math.min(PH, Math.ceil(y1)); return x1 > x0 && y1 > y0 ? { x0, y0, w: x1 - x0, h: y1 - y0, d: new Uint8Array((x1 - x0) * (y1 - y0)) } : null; }
  function poli(m, pts) {        // preenche um polígono (pixels, par-ímpar) na máscara
    if (!m) return m;
    for (let j = 0; j < m.h; j++) {
      const yc = m.y0 + j + 0.5, xs = [];
      for (let i = 0, k = pts.length - 1; i < pts.length; k = i++) {
        const [xa, ya] = pts[i], [xb, yb] = pts[k];
        if ((ya > yc) !== (yb > yc)) xs.push(xa + (yc - ya) * (xb - xa) / (yb - ya));
      }
      xs.sort((a, b) => a - b);
      for (let t = 0; t + 1 < xs.length; t += 2) {
        let a = Math.max(0, Math.round(xs[t] - m.x0)), b = Math.min(m.w, Math.round(xs[t + 1] - m.x0));
        for (let i = a; i < b; i++) m.d[j * m.w + i] = 1;
      }
    }
    return m;
  }
  function circ(m, cx, cy, r, v) {
    if (!m) return m;
    v = v === undefined ? 1 : v;
    for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) { const dx = m.x0 + i + 0.5 - cx, dy = m.y0 + j + 0.5 - cy; if (dx * dx + dy * dy <= r * r) m.d[j * m.w + i] = v; }
    return m;
  }
  function linha(m, pts, w, fechada) {       // a linha grossa: um quadrilátero por trecho e um disco em cada junta
    if (!m) return m;
    const seq = fechada ? pts.concat([pts[0]]) : pts, hw = w / 2;
    for (let i = 0; i + 1 < seq.length; i++) {
      const [ax, ay] = seq[i], [bx, by_] = seq[i + 1], dx = bx - ax, dy = by_ - ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L * hw, ny = dx / L * hw;
      poli(m, [[ax + nx, ay + ny], [bx + nx, by_ + ny], [bx - nx, by_ - ny], [ax - nx, ay - ny]]);
    }
    for (const [x, y] of seq) circ(m, x, y, hw);
    return m;
  }
  const dentroCaixa = (m, x, y) => x >= m.x0 && y >= m.y0 && x < m.x0 + m.w && y < m.y0 + m.h;      // (lote 327)
  const dentro = (m, x, y) => x >= m.x0 && y >= m.y0 && x < m.x0 + m.w && y < m.y0 + m.h && m.d[(y - m.y0) * m.w + (x - m.x0)] === 1;
  const borda = (m, i, j) => { const x = m.x0 + i, y = m.y0 + j; return !dentro(m, x - 1, y) || !dentro(m, x + 1, y) || !dentro(m, x, y - 1) || !dentro(m, x, y + 1); };

  /* ---------------- o desenho ---------------- */
  function desenhar(px) { return comEstacao(px.est, () => desenhar0(px)); }
  /* (lote 488) A ÁGUA COM VOLUME: o rio fica num rego. A margem de cima mostra a parede de terra (ou de pedra), com a linha molhada no pé e
     a sombra dela na água; junto da beira a água é rasa e clara, deixa ver o fundo; no meio, funda e escura, em tons pontilhados. */
  function aguaFunda(D, lab, dist, PW, PH, px, tinta) {
    const AG = 97, BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], PB = Math.max(2, Math.round(S * 0.3)), SB = Math.max(2, Math.round(S * 0.42)), PED = new Set('rRpPcwDXHCmkKQxu'.split('').map(c => c.charCodeAt(0))), src = new Uint8ClampedArray(D);
    const set = (i, c) => { D[i * 4] = c[0]; D[i * 4 + 1] = c[1]; D[i * 4 + 2] = c[2]; }, mix = (i, c, u) => { for (let b = 0; b < 3; b++) D[i * 4 + b] = D[i * 4 + b] * (1 - u) + c[b] * u; };
    for (let x = 0; x < PW; x++) { let terra = 0, n = 0; for (let y = 0; y < PH; y++) {
      const i = y * PW + x, v = lab[i]; if (v !== AG) { terra = v === 73 || v === 95 || v === 86 || v === 76 || v === 109 ? 0 : v; n = 0; continue; } n++;
      const d = dist[i] / S, lim = (BAY[(y & 3) * 4 + (x & 3)] + 0.5) / 16, ti = tinta(x, y);
      // o fundo do rio aparece no raso; o meio escurece em degraus
      if (d < 0.75 && ti === 0) { const u = (0.75 - d) / 0.75; if (u > lim * 0.9) mix(i, vnoise(x, y, 4, 621) > 0.56 ? [150, 152, 124] : [104, 146, 150], 0.34); }
      const f = d > 0.9 ? Math.min(2, Math.floor((d - 0.9) / 0.95 + lim * 0.9)) : 0; if (f) { const m = f === 1 ? 0.82 : 0.66; D[i * 4] *= m * 0.94; D[i * 4 + 1] *= m; D[i * 4 + 2] *= m * 1.07; }
      if (!terra) continue; const pw = PB + (vnoise(x, 0, 6, 623) > 0.6 ? 1 : 0);
      if (n <= pw) {      // a parede da margem
        const p = PED.has(terra), t = n / pw, j = 0.9 + 0.2 * hp(x, y, 625); let c = p ? (n === 1 ? [150, 146, 140] : (x + (n > pw / 2 ? 4 : 0)) % 7 === 0 ? [62, 58, 58] : t < 0.6 ? [112, 108, 104] : [84, 80, 80]) : n === 1 ? [128, 98, 62] : t < 0.6 ? [98, 70, 44] : [70, 50, 34];
        if (terra === 110) c = n === 1 ? [226, 238, 246] : [150, 176, 198]; if (terra === 65) c = n === 1 ? [220, 196, 140] : [180, 148, 96]; if (n === pw) c = [40, 46, 54]; set(i, [c[0] * j, c[1] * j, c[2] * j]);
      } else if (n <= pw + SB && (n - pw) / SB < 0.5 + lim * 0.6) { const m = 0.7; D[i * 4] *= m; D[i * 4 + 1] *= m; D[i * 4 + 2] *= m * 1.08; }
    } }
    // a luz na beira de baixo e dos lados: um fio claro onde a água encosta
    for (let y = 0; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) { const i = y * PW + x; if (lab[i] !== AG) continue; if (lab[i + PW] !== AG && lab[i + PW] !== 73) { if (hp(x, y, 627) < 0.7) mix(i, tinta(x, y) ? [200, 200, 150] : [176, 222, 236], 0.5); } }
  }
  /* (lote 390) A altura do chão (px.alt, um nível por subquadrado: −2 a vala funda, 0 o chão, 5 o pico)
     vira desenho: cada patamar mais alto fica um pouco mais claro; onde ele cai para o sul aparece a face de rocha (3
     pontos por nível, em camadas), com a beira de cima clara; a leste do paredão cai a sombra; as valas escurecem; do
     nível 4 para cima, neve. As bordas são irregulares (o mesmo "entortar" do chão). */
  // a altura vai num texto curto: uma letra por nível ('@' −3, 'A' −2 … 'C' o chão … 'H' 5) e quantas vezes ela se repete
  function altDe(px) {
    if (!px || typeof px.alt !== 'string') return null;
    const q = px.q || 2, o = new Int8Array(px.W * q * px.H * q), s = px.alt; let i = 0, k = 0;
    while (i < s.length && k < o.length) { const v = s.charCodeAt(i++) - 67; let n = 0, tem = false; while (i < s.length && s.charCodeAt(i) >= 48 && s.charCodeAt(i) <= 57) { n = n * 10 + s.charCodeAt(i++) - 48; tem = true; } n = tem ? n : 1; const vv = v >= -2 && v <= 5 ? v : 0; for (let t = 0; t < n && k < o.length; t++) o[k++] = vv; }
    return o;
  }
  function altCod(arr) {
    let out = '', tem = false;
    for (let i = 0; i < arr.length;) { const v = Math.max(-3, Math.min(5, arr[i] | 0)); if (v) tem = true; let n = 1; while (i + n < arr.length && Math.max(-3, Math.min(5, arr[i + n] | 0)) === v) n++; out += String.fromCharCode(67 + v) + (n > 1 ? n : ''); i += n; }
    return tem ? out : null;
  }
  /* (lote 401) O chão detalhado, depois do chão pintado:
     · a franja: onde dois chãos naturais se encontram, uns pontos de um entram no outro (tufos de grama na terra, terra
       na grama), em xadrez quebrado — a borda fica viva;
     · a estrada de terra gasta: o meio mais claro, dois sulcos de roda mais escuros e grama brotando na beira;
     · os pedregulhos na terra, na estrada e na areia; as folhas caídas no outono, na grama;
     · na água: pedras na correnteza (perto da margem) e vitórias-régias na água parada e larga. */
  /* (lote 406) A MASMORRA EM PIXEL (px.sub). Vista de cima um pouco inclinada: onde a rocha (k) fica em cima do chão, a
     parede mostra a face (5 pontos de altura) — os blocos de pedra, a junta, mais escura embaixo, às vezes o musgo no pé, a
     rachadura, a corrente pendurada ou a mancha de água escorrendo. No chão: as rachaduras finas, a sujeira junto da
     parede e, nos cantos (rocha em cima e de um lado), a teia de aranha. */
  /* (lote 468) AS ILHAS TÊM FUNDO. O que flutua no vazio (a ilha, a plataforma, o asteroide) mostra a rocha embaixo: a terra na beira, a
     pedra em cone que afina e racha, cipós, cristais, pedras soltas e a sombra nas nuvens lá embaixo. Só pinta o vazio (86). As
     pontes (119) não entram na conta: cada ilha tem o fundo dela. */
  function ilhasFundas(D, lab, PW, PH, S, put, espaco) {
    const V = 86, MAD = 119, N = PW * PH, solido = i => lab[i] !== V && lab[i] !== MAD, id = new Int32Array(N), ils = [null], hx = l => l.map(q => [parseInt(q.slice(1, 3), 16), parseInt(q.slice(3, 5), 16), parseInt(q.slice(5, 7), 16)]);
    const ROCHA = hx(espaco ? ['#0a0a14', '#161826', '#262a3c', '#3a4056', '#555e78', '#7c88a4'] : ['#15121a', '#29222c', '#43373f', '#625050', '#866c5c', '#ae9276']), TERRA = hx(espaco ? ['#1c2030', '#343a50', '#4c5670'] : ['#38241a', '#5a3a24', '#7c5534']), VERDE = hx(['#1e4420', '#2f6a2a', '#4c9438']);
    for (let i0 = 0; i0 < N; i0++) {
      if (id[i0] || !solido(i0)) continue; const n = ils.length, q = { n: 0, x0: PW, x1: 0, y1: 0, verde: 0 }, f = [i0]; ils.push(q); id[i0] = n;
      while (f.length) { const i = f.pop(), x = i % PW, y = (i / PW) | 0; q.n++; if (x < q.x0) q.x0 = x; if (x > q.x1) q.x1 = x; if (y > q.y1) q.y1 = y; if (lab[i] === 103 || lab[i] === 46 || lab[i] === 106) q.verde++; for (const [k, ok] of [[i - 1, x > 0], [i + 1, x < PW - 1], [i - PW, y > 0], [i + PW, y < PH - 1]]) if (ok && !id[k] && solido(k)) { id[k] = n; f.push(k); } }
    }
    // a sombra de tudo, nas nuvens: longe, para dar altura
    if (!espaco) { const ox = Math.round(S * 0.9), oy = Math.round(S * 3.6); for (let y = oy; y < PH; y++) for (let x = ox; x < PW; x++) { const i = y * PW + x; if (lab[i] !== V) continue; const w = Math.round((vnoise(x, y, 7, 471) - 0.5) * 6), k = (y - oy) * PW + clamp(x - ox + w, 0, PW - 1); if (lab[k] !== V) { D[i * 4] *= 0.6; D[i * 4 + 1] *= 0.64; D[i * 4 + 2] *= 0.76; } } }
    // o quanto a rocha desce em cada coluna: o meio desce mais, e as pontas são de estalactite
    const dente = (x, p, s) => { const u = x / p, k = Math.floor(u), c = 0.5 + (h32(k, s, 473) - 0.5) * 0.5, f = u - k, t = f < c ? f / c : (1 - f) / (1 - c); return t * (0.45 + 0.55 * h32(k, s, 475)); };
    const desce = (q, n, x) => { const w = q.x1 - q.x0 + 1, u = Math.abs((x - (q.x0 + q.x1) / 2) / (w / 2)), M = clamp(w * 0.5, S * 0.7, S * 4.6); return Math.max(S * 0.3, M * (0.14 + 0.86 * Math.pow(Math.max(0, 1 - u), 0.8)) * (0.42 + dente(x + n * 31, S * 1.7, n) * 0.55 + dente(x + n * 17, S * 0.55, n + 9) * 0.24)); };
    const PR = new Map(), prof = (n, x) => { const k = n * 8192 + x; let v = PR.get(k); if (v == null) PR.set(k, v = desce(ils[n], n, x)); return v; };
    for (let x = 0; x < PW; x++) for (let y = 0; y < PH - 1; y++) {
      const i0 = y * PW + x; if (lab[i0] === V || lab[i0 + PW] !== V) continue;
      if (lab[i0] === MAD) { for (let k = 1; k <= 3 && y + k < PH && lab[i0 + k * PW] === V; k++) put(i0 + k * PW, k === 1 ? [92, 62, 38] : k === 2 ? [58, 38, 26] : [26, 18, 18]); continue; }
      const n = id[i0], q = ils[n]; if (!q || q.n < S * S * 0.3) continue; const d = prof(n, x), grama = q.verde && (lab[i0] === 103 || lab[i0] === 46 || lab[i0] === 106), meio = (q.x0 + q.x1) / 2, u = (x - meio) / ((q.x1 - q.x0 + 1) / 2), incl = (prof(n, Math.min(PW - 1, x + 2)) - prof(n, Math.max(0, x - 2))) / 4;
      const terra = S * (0.16 + vnoise(x, y, 5, 477) * 0.24), pinga = grama ? 1 + Math.floor(h32(x, n, 479) * 3) + (h32((x / 2) | 0, n, 481) < 0.14 ? Math.round(S * (0.3 + h32((x / 2) | 0, n, 483) * 0.9)) : 0) : 0;
      for (let k = 1; k <= d && y + k < PH; k++) {
        const i = i0 + k * PW; if (lab[i] !== V) break; const Y = y + k, t = k / d; let c;
        if (k <= pinga) c = VERDE[k === pinga ? 0 : hp(x, Y, 485) < 0.4 ? 2 : 1];
        else if (d - k < 1.2) c = ROCHA[0];
        else if (k <= terra) c = TERRA[k > terra - 1.5 ? 0 : hp(x, Y, 487) < 0.3 ? 2 : 1];
        else {
          // a luz vem do noroeste: a face que desce para a direita (o lado de lá) fica escura; placas, camadas e rachaduras
          const pl = vnoise(x + Y * 0.35, Y * 0.7, Math.max(3, S * 0.4), 489), cam = (Y + ((vnoise(x, Y, 9, 491) * 5) | 0)) % 6 === 0, ra = Math.abs(vnoise(x, Y * 0.3, 5, 493) - 0.5) < 0.035; let v = 3.3 - t * 1.7 - u * 0.95 + clamp(incl, -1.4, 1.4) * 0.75 + (pl - 0.5) * 2.4 - (cam ? 1 : 0) - (ra ? 1.4 : 0) - (k < terra + 3 ? 1 : 0); v += ((x + Y) & 1) * 0.35;
          c = ROCHA[clamp(Math.round(v), 0, 5)]; if (!espaco && t > 0.5) { const z = (t - 0.5) * 0.5; c = [c[0] + (70 - c[0]) * z, c[1] + (92 - c[1]) * z, c[2] + (138 - c[2]) * z]; }
        }
        put(i, c);
      }
    }
    // os cristais presos na rocha e as pedras que se soltaram
    const ponto = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= PW || y >= PH) return; const i = y * PW + x; if (lab[i] === V) put(i, c); };
    ils.forEach((q, n) => {
      if (!q || q.n < S * S * 3) return; const w = q.x1 - q.x0 + 1, m = (q.x0 + q.x1) / 2, nC = Math.min(4, Math.round(w / S / 3)), nP = Math.min(9, 3 + Math.round(w / S / 3)), chaoEm = x => { for (let y = Math.min(PH - 2, q.y1); y > 0; y--) { const i = y * PW + x; if (id[i] === n) return lab[i + PW] === V ? y : -1; } return -1; };
      for (let k = 0; k < nC; k++) { const x = Math.round(q.x0 + w * (0.18 + 0.64 * (k + h32(n, k, 495)) / nC)), y0 = chaoEm(x); if (y0 < 0) continue; const y = y0 + prof(n, x) * (0.4 + h32(k, n, 497) * 0.25), cor = h32(n, k, 499) < 0.5 ? [[190, 250, 255], [90, 200, 240], [36, 110, 170]] : [[240, 210, 255], [186, 120, 240], [104, 52, 160]], H = Math.max(3, S * 0.26); for (let b = -H; b <= H; b++) { const a = Math.max(0, (1 - Math.abs(b) / H) * S * 0.13 + 0.4); for (let e = -Math.ceil(a); e <= a; e++) ponto(x + e + b * 0.25, y + b, e < -a * 0.3 ? cor[0] : e < a * 0.4 ? cor[1] : cor[2]); } }
      for (let k = 0; k < nP; k++) { const x = m + (h32(k, n, 501) - 0.5) * w * 0.8, xi = clamp(Math.round(x), 0, PW - 1), y0 = chaoEm(xi); if (y0 < 0) continue; const r = S * (0.07 + h32(n, k, 503) * 0.15), y = y0 + prof(n, xi) + r + S * (0.15 + h32(k, n, 505) * 0.9); for (let b = -Math.ceil(r); b <= r; b++) for (let e = -Math.ceil(r); e <= r; e++) if (Math.abs(e) + Math.abs(b) * 0.9 <= r * 1.25) ponto(x + e, y + b, ROCHA[clamp(Math.round(3.4 - (e + b) / r * 1.3), 0, 5)]); }
    });
    // a beira de cima: a luz no norte e no oeste, a sombra no leste
    for (let y = 1; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) { const i = y * PW + x; if (!id[i]) continue; const f = lab[i - PW] === V || lab[i - 1] === V ? 1.35 : lab[i + 1] === V ? 0.66 : lab[i + PW] === V ? 0.8 : 0; if (f) for (let k = 0; k < 3; k++) D[i * 4 + k] = Math.min(255, D[i * 4 + k] * f); }
  }
  function masmorraArte(D, lab, PW, PH, put, alto) {
    const ROCHA = 107, eRocha = (x, y) => x < 0 || y < 0 || x >= PW || y >= PH || lab[y * PW + x] === ROCHA || lab[y * PW + x] === 75 || !!(alto && alto[y * PW + x]);
    const mul = (i, f) => { D[i * 4] *= f; D[i * 4 + 1] *= f; D[i * 4 + 2] *= f; };
    const FH = Math.round(7 * S / 8), F4 = Math.round(FH * 4 / 7), F3 = Math.round(FH * 3 / 7), BL = Math.round(6 * S / 8);      // (lote 420: a face na escala do detalhe)
    const chaoQ = (x, y) => x >= 0 && y >= 0 && x < PW && y < PH && !eRocha(x, y) && lab[y * PW + x] !== 97;
    // (lote 422) a beira de pedra (o alto do muro) na rocha em volta do chão: o chão "engordado" CAP pontos para os lados e
    // para cima, e FH + CAP para baixo (por cima da face)
    const CAP = Math.max(3, Math.round(S * 0.38)), N = PW * PH, fl = new Uint8Array(N), hz = new Uint8Array(N), cap = new Uint8Array(N);
    for (let k = 0; k < N; k++) fl[k] = chaoQ(k % PW, (k / PW) | 0) ? 1 : 0;
    for (let y = 0; y < PH; y++) { let ult = -1e9; for (let x = 0; x < PW; x++) { if (fl[y * PW + x]) ult = x; if (x - ult <= CAP) hz[y * PW + x] = 1; } ult = 1e9; for (let x = PW - 1; x >= 0; x--) { if (fl[y * PW + x]) ult = x; if (ult - x <= CAP) hz[y * PW + x] = 1; } }
    for (let x = 0; x < PW; x++) { let ult = -1e9; for (let y = 0; y < PH; y++) { if (hz[y * PW + x]) ult = y; if (y - ult <= CAP) cap[y * PW + x] = 1; } ult = 1e9; for (let y = PH - 1; y >= 0; y--) { if (hz[y * PW + x]) ult = y; if (ult - y <= FH + CAP) cap[y * PW + x] = 1; } }
    const ehCap = (x, y) => x >= 0 && y >= 0 && x < PW && y < PH && cap[y * PW + x] && eRocha(x, y) && !(alto && alto[y * PW + x]);
    for (let y = 1; y < PH; y++) for (let x = 0; x < PW; x++) {
      const i = y * PW + x, v = lab[i];
      /* (lote 422) a face da parede de cima fica na rocha, logo acima do chão (antes ela cobria o chão, e o corredor de um
         quadrado ficava fininho): d = 0 no alto da face, FH − 1 no pé, junto do chão */
      if ((v === ROCHA || v === 75) && !(alto && alto[i])) {
        let e = 1; while (e <= FH && y + e < PH && eRocha(x, y + e)) e++;
        if (e > FH || !chaoQ(x, y + e)) {
          if (!ehCap(x, y)) continue;
          const borda = !ehCap(x - 1, y) || !ehCap(x + 1, y) || !ehCap(x, y - 1) || !ehCap(x, y + 1);
          const fi = (y / 3) | 0, junta = y % 3 === 0 || (x + (fi % 2) * 3) % 6 === 0, jt = 0.9 + 0.16 * h32(((x + (fi % 2) * 3) / 6) | 0, fi, 471);
          put(i, borda ? [38, 36, 44] : junta ? [86, 84, 98] : [128 * jt, 126 * jt, 142 * jt]); continue;
        }
        const d = FH - e;
        const fil = d < F4 ? 0 : 1, bloco = Math.floor((x + fil * (BL >> 1)) / BL), junta = (x + fil * (BL >> 1)) % BL === 0 || d === F3;
        const h = 0.9 + 0.12 * h32(bloco, Math.floor(y / 5) + fil, 301) - d * 0.075 * 7 / FH;
        let c = junta ? [62, 56, 54] : [Math.round(156 * h), Math.round(146 * h), Math.round(138 * h)];
        if (d === 0) c = [204, 196, 188];
        if (d === FH - 1) c = [c[0] * 0.55, c[1] * 0.55, c[2] * 0.55];
        if (d >= FH - 2 && hp(x, y, 303) < 0.3) c = [64, 92, 52];
        if (h32(Math.floor(x / 2), y + e, 305) < 0.02) c = [30, 26, 28];
        if (h32(Math.floor(x / 7), y + e, 309) < 0.08 && x % 7 < 2) c = [c[0] * 0.8, c[1] * 0.85, c[2] * 0.9];
        put(i, c); continue;
      }
      if (v === ROCHA || v === 75 || v === 97 || (alto && alto[i])) continue;
      // o chão: escuro junto da parede, as rachaduras e a teia dos cantos
      let perto = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2]]) if (eRocha(x + dx, y + dy)) perto++;
      if (perto) mul(i, 1 - perto * 0.05);
      if (h32((x + OX) >> 1, (y + OY) >> 1, 311) < 0.006) { put(i, [36, 32, 30]); if (x + 1 < PW && lab[i + 1] === v) mul(i + 1, 0.7); }
    }
    // as teias: nos cantos de baixo (rocha em cima e de um lado), em leque de linhas claras
    for (let y = FH + 1; y < PH - 6; y++) for (let x = 1; x < PW - 1; x++) {
      const i = y * PW + x; if (lab[i] === ROCHA || lab[i] === 75 || (alto && alto[i]) || hp(x, y, 313) > 0.5) continue;
      const cimaR = eRocha(x, y - 1) && !eRocha(x, y), esq = eRocha(x - 1, y), dir = eRocha(x + 1, y);      // (lote 422: a face agora fica na rocha)
      if (!cimaR || !(esq || dir) || hp(x, y, 315) > 0.35) continue;
      const sx = esq ? 1 : -1;
      for (let k = 0; k < 7; k++) for (const [ax, ay] of [[1, 0], [1, 1], [0, 1], [2, 1], [1, 2]]) { const X = x + sx * ax * k / 1.6, Y = y + ay * k / 1.6; const xi = Math.round(X), yi = Math.round(Y); if (xi >= 0 && yi >= 0 && xi < PW && yi < PH && lab[yi * PW + xi] !== ROCHA && h32(xi, yi, 317) < 0.75) put(yi * PW + xi, [196, 196, 200]); }
      for (const k of [3, 5]) for (let t = 0; t <= k; t++) { const xi = x + sx * (k - t), yi = y + t; if (xi >= 0 && yi >= 0 && xi < PW && yi < PH && lab[yi * PW + xi] !== ROCHA) put(yi * PW + xi, [170, 170, 176]); }
    }
  }
  function chaoDetalhado(D, lab, dist, PW, PH, px, put) {
    const NAT = new Set('g.tjlAnSFbz'.split('').map(c => c.charCodeAt(0))), at = (x, y) => lab[y * PW + x];
    const mul = (i, f) => { D[i * 4] *= f; D[i * 4 + 1] *= f; D[i * 4 + 2] *= f; };
    const src = new Uint8ClampedArray(D);
    // a franja
    for (let y = 1; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) {
      const i = y * PW + x, m = lab[i]; if (!NAT.has(m)) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [0, 2], [-2, 0], [0, -2]]) {
        const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= PW || Y >= PH) continue;
        const v = at(X, Y); if (v === m || !NAT.has(v)) continue;
        const longe = Math.abs(dx) + Math.abs(dy) > 1;
        if (hp(x, y, 181) < (longe ? 0.16 : 0.34)) { const k = (Y * PW + X) * 4, f = 0.92 + 0.14 * hp(x, y, 183); D[i * 4] = src[k] * f; D[i * 4 + 1] = src[k + 1] * f; D[i * 4 + 2] = src[k + 2] * f; }
        break;
      }
    }
    // (lote 423) a transição entre dois chãos naturais: uma faixa larga em que um vai virando o outro, em manchinhas
    // (o ruído decide: perto da divisa, quase metade; mais longe, só uns pontos), no lugar da beira recortada
    { const DD = Math.max(3, Math.round(S * 0.45)), src2 = new Uint8ClampedArray(D);
      for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
        const i = y * PW + x, m = lab[i]; if (!NAT.has(m)) continue;
        const nz = vnoise(x, y, 4, 491);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          let d = 3; while (d <= DD) { const X = x + dx * d, Y = y + dy * d; if (X < 0 || Y < 0 || X >= PW || Y >= PH) { d = DD + 1; break; } const v = lab[Y * PW + X]; if (v !== m) { if (!NAT.has(v)) d = DD + 1; break; } d++; }
          if (d > DD) continue;
          if (nz > 0.42 + (d / DD) * 0.5) { const k = ((y + dy * d) * PW + x + dx * d) * 4, f = 0.94 + 0.1 * hp(x, y, 493); D[i * 4] = src2[k] * f; D[i * 4 + 1] = src2[k + 1] * f; D[i * 4 + 2] = src2[k + 2] * f; }
          break;
        }
      }
    }
    // a estrada de terra: a distância até a beira (por dentro da estrada)
    const ESTR = 101, dE = new Uint8Array(PW * PH);
    let temE = false; for (let i = 0; i < lab.length; i++) if (lab[i] === ESTR) { dE[i] = 255; temE = true; }
    if (temE) {
      for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const i = y * PW + x; if (!dE[i]) continue; let v = dE[i]; if (x) v = Math.min(v, dE[i - 1] + 1); if (y) v = Math.min(v, dE[i - PW] + 1); dE[i] = x && y ? v : 1; }
      for (let y = PH - 1; y >= 0; y--) for (let x = PW - 1; x >= 0; x--) { const i = y * PW + x; if (!dE[i]) continue; let v = dE[i]; if (x < PW - 1) v = Math.min(v, dE[i + 1] + 1); if (y < PH - 1) v = Math.min(v, dE[i + PW] + 1); dE[i] = x < PW - 1 && y < PH - 1 ? v : 1; }
      for (let i = 0; i < lab.length; i++) {
        const d = dE[i]; if (!d) continue;
        const x = i % PW, y = (i / PW) | 0;
        if (d === 1 && hp(x, y, 187) < 0.3) { const c = corDoChao(103, x, y); put(i, c); continue; }       // a grama que brota na beira
        if (d === 3 && hp(x, y, 189) < 0.85) { mul(i, 0.84); continue; }                                     // o sulco da roda
        if (d >= 5) mul(i, 1.07);                                                                              // o meio, gasto e claro
      }
    }
    // os pedregulhos e as folhas
    const outono = px.est === 'outono';
    for (let i = 0; i < lab.length; i++) {
      const m = lab[i], x = i % PW, y = (i / PW) | 0, r = hp(x, y, 191);
      if ((m === 116 || m === 101 || m === 65) && r < 0.012) { put(i, r < 0.006 ? [120, 112, 104] : [150, 142, 130]); if (y + 1 < PH && lab[i + PW] === m) mul(i + PW, 0.82); continue; }
      if (outono && (m === 103 || m === 46) && r < 0.03) put(i, r < 0.012 ? [196, 92, 40] : r < 0.022 ? [222, 150, 52] : [170, 60, 36]);
    }
    // na água
    for (let k = 0; k < 4000; k++) {
      const x = Math.floor(h32(k, 7, 193) * PW), y = Math.floor(h32(k, 8, 193) * PH), i = y * PW + x;
      if (lab[i] !== 97) continue;
      const d = dist[i];
      if (d >= 2 && d <= 5 && h32(k, 9, 193) < 0.05) {      // a pedra na correnteza, com a espuma de um lado
        for (const [dx, dy, c] of [[0, 0, [118, 112, 106]], [1, 0, [140, 134, 126]], [0, 1, [96, 92, 88]], [1, 1, [110, 104, 98]], [-1, 0, [222, 236, 242]]]) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < PW && Y < PH && lab[Y * PW + X] === 97) put(Y * PW + X, c); }
      } else if (d > 7 && h32(k, 10, 193) < 0.06) {           // a vitória-régia: um disco verde com o cortezinho, às vezes a flor
        for (let j = -1; j <= 1; j++) for (let ii = -1; ii <= 1; ii++) { if (Math.abs(ii) + Math.abs(j) > 1 && h32(x + ii, y + j, 195) < 0.5) continue; const X = x + ii, Y = y + j; if (X < 0 || Y < 0 || X >= PW || Y >= PH || lab[Y * PW + X] !== 97) continue; put(Y * PW + X, ii === 1 && j === 0 ? [40, 90, 60] : [72, 140, 70]); }
        if (h32(k, 11, 193) < 0.25) put(i, [240, 170, 200]);
      }
    }
  }
  /* (lote 423) a estação em todos os chãos (depois do chão detalhado): a savana seca (outono e inverno) ou verde da chuva
     (primavera e verão); as flores raras do deserto e da tundra na primavera e no verão; no inverno, a neve nas ruas, nas
     praças e na terra, e o gelo na beira da água; no outono, as folhas nas ruas; na primavera, a beira do rio cheio
     (a terra molhada); no verão, a beira seca (a lama à mostra) */
  function estacaoArte(D, lab, PW, PH, est) {
    if (!est || est === 'x') return;
    const mul = (i, r, g, b) => { D[i * 4] = Math.min(255, D[i * 4] * r); D[i * 4 + 1] = Math.min(255, D[i * 4 + 1] * g); D[i * 4 + 2] = Math.min(255, D[i * 4 + 2] * b); };
    const set = (i, c) => { D[i * 4] = c[0]; D[i * 4 + 1] = c[1]; D[i * 4 + 2] = c[2]; };
    const RUA = new Set([114, 82, 112, 80, 101, 116, 99]), AG = 97, FL = [[240, 220, 80], [236, 120, 160], [250, 250, 250], [190, 140, 240], [250, 150, 70]];
    const beira = (x, y, r, fn) => { for (let d = 1; d <= r; d++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx * d, Y = y + dy * d; if (X >= 0 && Y >= 0 && X < PW && Y < PH && fn(lab[Y * PW + X])) return d; } return 0; };
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const i = y * PW + x, v = lab[i], h = hp(x, y, 511);
      if (v === 83) { if (est === 'outono' || est === 'inverno') mul(i, 1.12, 1.02, 0.82); else mul(i, 0.86, 1.1, 0.86); continue; }
      if ((v === 65 || v === 122) && (est === 'primavera' || (v === 122 && est === 'verao')) && h < (v === 65 ? 0.003 : 0.012)) { set(i, FL[Math.floor(h * 1e6) % FL.length]); continue; }
      if (v === 122 && (est === 'verao' || est === 'primavera')) { mul(i, 0.92, 1.08, 0.9); continue; }
      if (est === 'inverno') {
        if (RUA.has(v) && vnoise(x, y, 10, 513) > 0.52) { const n = 0.94 + 0.06 * h; set(i, [232 * n, 238 * n, 242 * n]); continue; }
        if (v === AG) { const d = beira(x, y, 3, w => w !== AG && w !== 73); if (d) { set(i, d === 1 ? [200, 220, 232] : [222, 236, 244]); continue; } }
      }
      if (est === 'outono' && (RUA.has(v) || v === 103) && h < 0.025) { set(i, [[200, 110, 40], [220, 160, 50], [170, 60, 30]][Math.floor(h * 1e5) % 3]); continue; }
      if (est === 'primavera' && v !== AG && (v === 103 || v === 116 || v === 101 || v === 65) && beira(x, y, 2, w => w === AG)) { mul(i, 0.7, 0.78, 0.86); continue; }
      if (est === 'verao' && v === AG && beira(x, y, 2, w => w !== AG && w !== 73 && w !== 76)) { const n = 0.92 + 0.08 * h; set(i, [128 * n, 104 * n, 72 * n]); continue; }
    }
  }
  /* (lote 488) O RIO QUE DESCE O RELEVO. O relevo sempre deixou a água no nível 0, num vale; aqui, só no desenho, o rio comprido ganha
     degraus: o nível dele acompanha o terreno em volta, da ponta alta para a baixa, e as margens sobem junto. O degrau que cai para
     o sul vira cachoeira (tem face para ver); os outros, corredeira. O mapa com casas, os muros de arrimo e a água com altura feita
     à mão ficam como são. → a altura nova, ou a mesma */
  /* (lote 492) mao: o relevo da região planejada, feito à mão. O rio que já tem altura desce pela dele, da ponta alta para a baixa
     (o resto segue a conta de sempre), e o resultado fica guardado: px.ra diz que o desenho não precisa mais mexer na água */
  function rioDesce(px, A, mao) {
    if (px.ra && !mao) return A;
    const q = px.q || 2, W = px.W * q, H = px.H * q; if (!mao && (px.arrimo || px.sub || (px.o || []).some(o => o && (o[0] === 'h' || o[0] === 'b')))) return A;
    const ch = decodar(px); if (!mao) { let n = 0; for (const v of ch) if (v === 119 || v === 72 || v === 88) n++; if (n > 40 * q) return A; }      // (onde mora gente, o rio fica como está)
    const ag = k => ch[k] === 97, vist = new Uint8Array(W * H), V4 = [[1, 0], [-1, 0], [0, 1], [0, -1]]; let out = null; const cq = (px.o || []).filter(o => o && o[0] === 'cq').map(o => [o[1] * q, o[2] * q]);
    const anda = (de, so) => { const d = new Map([[de, 0]]), f = [de]; for (let n = 0; n < f.length; n++) { const k = f[n], x = k % W, y = (k / W) | 0, v = d.get(k) + 1; for (const [a, b] of V4) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const z = Y * W + X; if (!d.has(z) && so.has(z)) { d.set(z, v); f.push(z); } } } return [d, f[f.length - 1]]; };
    for (let k0 = 0; k0 < ch.length; k0++) {
      if (!ag(k0) || vist[k0]) continue; const cel = [k0]; vist[k0] = 1; let feito = A[k0] !== 0 ? 1 : 0;
      for (let n = 0; n < cel.length; n++) { const k = cel[n], x = k % W, y = (k / W) | 0; if (n && A[k]) feito++; for (const [a, b] of V4) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const z = Y * W + X; if (ag(z) && !vist[z]) { vist[z] = 1; cel.push(z); } } }
      const meu = !!mao && feito > cel.length * 0.02; if (!meu && feito > cel.length * 0.2) continue; if (feito && !meu) { out = out || Int8Array.from(A); for (const k of cel) out[k] = 0; }      // (as pontas que sobraram do relevo na beira da água)
      if (meu && cel.length < 40 * q) { const ct = {}; for (const k of cel) ct[A[k]] = (ct[A[k]] || 0) + 1; const v = +Object.entries(ct).sort((a, b) => b[1] - a[1])[0][0]; out = out || Int8Array.from(A); for (const k of cel) out[k] = v; continue; }
      if (!meu) { const so2 = cq.length ? new Set(cel) : null, c1 = so2 && cq.find(([x, y]) => { for (let b = -2; b <= 2; b++) if (so2.has(Math.round(y + b) * W + Math.floor(x))) return true; return false; }); if (c1) { out = out || Int8Array.from(A); const yy = Math.round(c1[1]); for (const k of cel) out[k] = ((k / W) | 0) < yy ? 0 : -2; continue; } }      // a queda que o lugar desenhou
      if (cel.length < 40 * q) continue; const so = new Set(cel), p1 = anda(k0, so)[1], [d, p2] = anda(p1, so), comp = d.get(p2), larg = cel.length / Math.max(1, comp); if (comp < 14 * q || comp < larg * 4.5) { if (meu) { const l = cel.map(k => A[k]).sort((a, b) => a - b), v = l[l.length >> 1]; out = out || Int8Array.from(A); for (const k of cel) out[k] = v; } continue; }
      // o terreno em volta, por trecho do rio
      const passo = Math.max(3 * q, Math.round(larg)), N = Math.ceil((comp + 1) / passo), s = new Float32Array(N), c = new Float32Array(N), rE = new Float32Array(N), rD = new Float32Array(N), cen = Array.from({ length: N }, () => [0, 0, 0]);
      for (const k of cel) { const x = k % W, y = (k / W) | 0, t = Math.floor(d.get(k) / passo); cen[t][0] += x; cen[t][1] += y; cen[t][2]++; if (meu) { s[t] += A[k]; c[t]++; continue; } if ((x + y) % 2) continue; for (let i = 0; i < 12; i++) { const an = i / 12 * Math.PI * 2; for (const r of [larg / 2 + 3 * q, larg / 2 + 5 * q]) { const X = Math.round(x + Math.cos(an) * r), Y = Math.round(y + Math.sin(an) * r); if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const z = Y * W + X; if (ag(z)) continue; s[t] += Math.max(0, A[z]); c[t]++; if (ch[z] === 107 || A[z] >= 3) { if (X < x) rE[t]++; else rD[t]++; } } } }
      let m = Array.from(s, (v, i) => (c[i] ? v / c[i] : 0)); const te = Math.max(1, Math.round(N / 3)), md = l => l.reduce((a, b) => a + b, 0) / l.length, topo = Math.round(Math.max(...m)), a0 = m.findIndex(v => Math.round(v) === topo), a1 = N - 1 - m.slice().reverse().findIndex(v => Math.round(v) === topo), inv = meu && topo > 0 ? a0 > N - 1 - a1 : md(m.slice(0, te)) < md(m.slice(-te)); if (inv) m.reverse(); if (meu && topo > 0) { let i = m.findIndex(v => Math.round(v) === topo); while (i > 0) m[--i] = topo; }      // (o rio à mão nasce no alto: antes da parte alta, ele já corre lá em cima)
      
      const niv = []; let at = 0; if (meu) { at = Math.round(m[0]); for (let i = 0; i < N; i++) { const z = Math.round(m[i]); if (z < at) at = z; niv.push(at); } } else at = Math.min(3, Math.round(md(m.slice(0, Math.max(1, te))) + 0.1)); if (!meu) for (let i = 0; i < N; i++) { const z = Math.max(0, Math.round(md(m.slice(Math.max(0, i - 1), i + 2)) - 0.1)); if (z < at && i > 0) at = z; niv.push(at); }
      // o paredão de rocha dos dois lados do rio: a queda é ali, e o rio de baixo corre num rego fundo
      const e2 = Array.from(rE, (v, i) => (c[i] ? Math.min(v, rD[i]) / c[i] : 0)), md2 = md(e2); let par = -1; for (let i = 0; i < N; i++) if (e2[i] > 0.09 && e2[i] > md2 * 1.8 && (par < 0 || e2[i] > e2[par])) par = i; if (par === N - 1) par = inv ? N - 1 : N - 2; if (par === 0 && !inv) par = 0;
      if (par >= 0 && !meu) { const P = i => (inv ? N - 1 - i : i), p = P(par); const sul = cen[N - 1][1] / Math.max(1, cen[N - 1][2]) > cen[0][1] / Math.max(1, cen[0][2]); for (let i = 0; i < N; i++) niv[i] = (inv ? sul !== (i > p) : sul === (i > p)) ? -2 : 0; }
      if (Math.abs(niv[0] - niv[N - 1]) < 1 && !meu) continue;
      const NV = t => niv[inv ? N - 1 - t : t], C = t => { const q2 = cen[Math.max(0, Math.min(N - 1, t))]; return [q2[0] / Math.max(1, q2[2]), q2[1] / Math.max(1, q2[2])]; };
      // o degrau é uma linha reta que atravessa o rio (deitada quando ele desce no mapa, em pé quando corre de lado)
      const degrau = new Map(); for (let t = 1; t < N; t++) if (NV(t) !== NV(t - 1)) { const a = C(t - 1), b = C(t), dx = b[0] - a[0], dy = b[1] - a[1]; degrau.set(t, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(dy) >= Math.abs(dx) * 0.55 ? 0 : Math.sign(dx), Math.abs(dy) >= Math.abs(dx) * 0.55 ? Math.sign(dy) : 0]); }
      const nivel = k => { const t = Math.floor(d.get(k) / passo), x = k % W, y = (k / W) | 0; for (const u of [t, t + 1]) { const g = degrau.get(u); if (g) return (x + 0.5 - g[0]) * g[2] + (y + 0.5 - g[1]) * g[3] > 0 ? NV(u) : NV(u - 1); } return NV(t); };
      out = out || Int8Array.from(A); const f = []; for (const k of cel) { out[k] = nivel(k); f.push([k, 0, out[k]]); }
      const ja = new Set(cel); for (let n = 0; n < f.length; n++) { const [k, r, v] = f[n]; if (r >= 3 * q) continue; const x = k % W, y = (k / W) | 0; for (const [a, b] of V4) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const z = Y * W + X; if (ja.has(z) || ag(z)) continue; ja.add(z); if (v > 0) out[z] = Math.max(A[z], v); f.push([z, r + 1, v]); } }
    }
    return out || A;
  }
  let caiu = [];      // as cachoeiras e corredeiras do último desenho: [x, y do topo, altura, tipo (0 cai para o sul, 1 de lado, 2 para o norte), lado]
  function relevoArte(D, PW, PH, px, B, lab) {
    let A = altDe(px); if (!A) return; try { A = rioDesce(px, A); } catch (e) { console.error(e); }
    const q = px.q || 2, CW = px.W * q, CH = px.H * q, muros = !!px.arrimo, amp = muros ? 0 : B * 0.9, FA = 1.75;      // FA: a cachoeira aparece mais alta que o barranco      // (lote 421: os muros de arrimo são retos)
    // (lote 488) a água desenhada passa um pouco da célula dela (a beira é torta): ali vale o nível da água mais perto, não o do barranco
    const NA = Int8Array.from(A); { const ch = decodar(px), f = [], r = new Uint8Array(CW * CH); for (let k = 0; k < ch.length; k++) if (ch[k] === 97) { f.push(k); r[k] = 1; } for (let n = 0; n < f.length; n++) { const k = f[n]; if (r[k] > 2 * q + 1) continue; const x = k % CW, y = (k / CW) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= CW || Y >= CH) continue; const z = Y * CW + X; if (!r[z]) { r[z] = r[k] + 1; NA[z] = NA[k]; f.push(z); } } } }
    const L = new Int8Array(PW * PH);
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const wx = Math.round((vnoise(x, y, 7, 131) - 0.5) * 2 * amp), wy = Math.round((vnoise(x, y, 7, 137) - 0.5) * 2 * amp);
      const cx = Math.min(CW - 1, Math.max(0, ((x + wx) / B) | 0)), cy = Math.min(CH - 1, Math.max(0, ((y + wy) / B) | 0));
      const re = lab[y * PW + x] === 97; L[y * PW + x] = re ? NA[Math.min(CH - 1, (y / B) | 0) * CW + Math.min(CW - 1, (x / B) | 0)] : A[cy * CW + cx];      // (lote 488: na água, sem o torto da beira)
    }
    const FH = Math.max(4, Math.round(S * (px.fa > 0 && px.fa <= 1 ? px.fa : 0.5))), src = new Uint8ClampedArray(D);      // (lote 421: a face na escala do detalhe)
    const mul = (i, f, cor) => { const k = i * 4; if (cor) { D[k] = cor[0]; D[k + 1] = cor[1]; D[k + 2] = cor[2]; return; } D[k] = src[k] * f; D[k + 1] = src[k + 1] * f; D[k + 2] = src[k + 2] * f; };
    const FACE = [[64, 56, 52], [84, 74, 66], [104, 92, 80], [124, 112, 98]];
    // (lote 394) a face pega o jeito do chão de cima: terra no barranco, areia na duna, gelo na neve, tijolo na cidade
    const TERRA_F = [[66, 44, 28], [92, 62, 38], [118, 82, 50], [142, 104, 64]], AREIA_F = [[146, 112, 68], [176, 140, 88], [200, 168, 110], [220, 194, 136]];
    const NEVE_F = [[112, 128, 150], [144, 162, 184], [178, 196, 214], [210, 224, 238]], TIJ_F = [[78, 46, 40], [116, 68, 54], [146, 92, 70], [168, 118, 92]];
    const TIPO_F = new Map();
    for (const c of 'g.tejSFlbyjK') TIPO_F.set(c.charCodeAt(0), TERRA_F);
    for (const c of 'A') TIPO_F.set(c.charCodeAt(0), AREIA_F);
    for (const c of 'nIz') TIPO_F.set(c.charCodeAt(0), NEVE_F);
    for (const c of 'rRpPcwDXHCm') TIPO_F.set(c.charCodeAt(0), TIJ_F);
    // (lote 428) os cacos: onde o desnível corre de norte a sul não há face para ver, e a beira ondulada deixava uns triângulos
    // de barranco soltos no chão. Cada pedaço de face mais estreito que dois quadrados e meio sai; fica só a sombra da beira.
    let caco = null;
    if (!muros) {
      const fc = new Uint8Array(PW * PH);
      for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const i = y * PW + x, h = L[i]; for (let k = 1; k <= FH * 7 && y - k >= 0; k++) { const hk = L[i - k * PW]; if (hk > h && (hk - h) * FH >= k) { fc[i] = 1; break; } if (hk < h) break; } }
      caco = new Uint8Array(PW * PH); const pilha = [];
      for (let i0 = 0; i0 < fc.length; i0++) {
        if (fc[i0] !== 1) continue; pilha.length = 0; pilha.push(i0); fc[i0] = 2; const cel = []; let x0 = 1e9, x1 = -1;
        while (pilha.length) { const k = pilha.pop(), x = k % PW, y = (k / PW) | 0; cel.push(k); if (x < x0) x0 = x; if (x > x1) x1 = x; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < PW && Y < PH && fc[Y * PW + X] === 1) { fc[Y * PW + X] = 2; pilha.push(Y * PW + X); } } }
        if (x1 - x0 < S * 2.5) for (const k of cel) caco[k] = 1;
      }
    }
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const i = y * PW + x, h = L[i];
      if (lab[i] === 95 || lab[i] === 86) continue;      // o vão e o "como era" ficam (lote 394: na água, só a face do que está acima dela: o cais, a falésia)
      const naAgua = lab[i] === 97 || lab[i] === 73;
      // a face do paredão: alguém mais alto logo ao norte, perto o bastante para a queda cobrir este ponto
      let face = 0, topo = 0;
      for (let k = 1; k <= FH * 7 && y - k >= 0; k++) { const hk = L[i - k * PW]; if (hk > h && (hk - h) * FH >= k) { face = k; topo = hk; break; } if (hk < h) break; }
      if (caco && caco[i]) face = 0;
      if (lab[i] === 97) { face = 0; for (let k = 1; k <= FH * 9 && y - k >= 0; k++) { const z = i - k * PW, hk = L[z]; if (lab[z] !== 97) { if (hk > h && (hk - h) * FH >= k) { face = k; topo = hk; } break; } if (hk > h) { if ((hk - h) * FH * FA >= k) { face = k; topo = hk; } break; } if (hk < h) break; } }
      if (face && lab[i] === 97 && lab[i - face * PW] === 97) {      // (lote 488) a cachoeira: fios claros e escuros descendo; o topo brilha e o pé ferve
        const alto = Math.min(PH, Math.round((topo - h) * FH * FA)), t = face / alto, fio = vnoise(x * 3, 7, 5, 611) * 0.6 + h32(x, 3, 613) * 0.4, c = t < 0.14 ? [226, 244, 252] : t > 0.88 ? [236, 248, 255] : fio > 0.62 ? [198, 230, 246] : fio > 0.4 ? [130, 186, 220] : [78, 134, 180], j = 1 - t * 0.12;
        mul(i, 1, [c[0] * j, c[1] * j, c[2] * j]); if (face === 1) caiu.push(x, y, alto, 0, 0); continue;
      }
      if (face) {
        const alto = (topo - h) * FH, t = face / alto;              // 0 em cima (perto do topo), 1 embaixo
        const mTop = lab[i - face * PW], PF = TIPO_F.get(mTop) || FACE, tij = PF === TIJ_F;
        if (muros) {      // (lote 421) o muro de arrimo: blocos de pedra em fiadas desencontradas, a linha escura no pé
          const fi = ((face - 1) / 4) | 0, junta = (face - 1) % 4 === 3 || (x + fi * 4) % 9 === 0, jit2 = 0.92 + 0.16 * h32(((x + fi * 4) / 9) | 0, fi + y, 457);
          const c2 = face === 1 ? [40, 36, 34] : junta ? [78, 74, 70] : t < 0.3 ? [150, 144, 136] : [124, 118, 110];
          mul(i, 1, [c2[0] * jit2, c2[1] * jit2, c2[2] * jit2]); continue;
        }
        const camada = tij ? (y % 3 === 0 || ((x + (((y / 3) | 0) % 2) * 3) % 6 === 0)) : ((y + ((vnoise(x, y, 5, 141) * 3) | 0)) % 3 === 0);
        let c = PF[Math.min(3, Math.max(0, Math.round((1 - t) * 3) - (camada ? 1 : 0)))];
        if (tij && camada) c = [92, 84, 78];                         // a argamassa entre os tijolos
        if (topo >= 4 && !px.semNeve && t < 0.35 && vnoise(x, y, 4, 143) > 0.5) c = [214, 222, 232];      // a neve escorre na face alta
        if (face === 1) c = [46, 40, 38];                            // o pé do paredão, a linha escura
        const jit = 0.92 + 0.16 * hp(x, y, 149);
        mul(i, 1, [c[0] * jit, c[1] * jit, c[2] * jit]);
        continue;
      }
      if (naAgua) {      // (lote 488) o degrau que não tem face para ver: a corredeira, uma linha de espuma na quebra
        if (lab[i] === 97) for (const [a, b, tp] of [[-1, 0, 1], [1, 0, 1], [0, 1, 2]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= PW || Y >= PH) continue; const z = Y * PW + X; if (lab[z] === 97 && L[z] > h && !(tp === 2 && L[z] <= h)) { mul(i, 1, [240, 250, 255]); caiu.push(x, y, Math.round(S * 0.5 * (L[z] - h)), tp, tp === 1 ? -a : -1); break; } }
        continue;
      }
      // (lote 421) o muro de arrimo dos dois lados: a beira de cima (lajes claras) onde o chão cai, e a sombra no pé dele
      let somb = 1;
      if (muros) {
        let lip = 0; for (let k = 1; k <= 3 && !lip; k++) if ((y - k >= 0 && L[i - k * PW] < h) || (x - k >= 0 && L[i - k] < h) || (x + k < PW && L[i + k] < h) || (k <= 2 && y + k < PH && L[i + k * PW] < h)) lip = k;
        if (lip) { const jj = 0.92 + 0.14 * h32(((x + OX) / 6) | 0, ((y + OY) / 3) | 0, 459); mul(i, 1, lip === 1 ? [64, 60, 56] : [168 * jj, 162 * jj, 152 * jj]); continue; }
        for (let k = 1; k <= 4; k++) if ((y + k < PH && L[i + k * PW] > h) || (x - k >= 0 && L[i - k] > h) || (x + k < PW && L[i + k] > h)) { somb = 0.62 + k * 0.06; break; }
      }
      let f = h > 0 ? 1 + 0.07 * h : h === -1 ? 0.86 : h < 0 ? Math.pow(px.ra ? 0.84 : 0.68, -h) : 1;      // (lote 421: um nível abaixo, só um pouco mais escuro)
      // a beira de cima do paredão (o sul dele cai): clara; a borda do lado (oeste ou leste mais baixo): escura
      f *= somb;
      if (y + 1 < PH && L[i + PW] < h) f *= 1.28;
      else if ((x > 0 && L[i - 1] < h) || (x + 1 < PW && L[i + 1] < h) || (y > 0 && L[i - PW] < h)) f *= 0.8;
      // a sombra: alguém mais alto a oeste (a luz vem do noroeste)
      for (let k = 1; k <= 6 && x - k >= 0; k++) { const hk = L[i - k]; if (hk > h && k <= (hk - h) * 3) { f *= 0.78; break; } }
      if (h >= 4 && !muros && !px.semNeve) {      // (lote 429: no terraço da cidade, neve não)
        const n = vnoise(x, y, 6, 151) + (h - 4) * 0.25;
        if (n > 0.52) { const b = n > 0.7 || (x + y) % 2 ? [236, 242, 248] : [206, 220, 234]; mul(i, 1, b); continue; }
      }
      if (h < 0) { const k = i * 4; mul(i, f); D[k + 2] = Math.min(255, D[k + 2] + 8 * -h); continue; }
      if (f !== 1) mul(i, f);
    }
  }
  /* (lote 513) A arrumação do plano, antes de desenhar (o que está salvo não muda; o gerador novo já entrega arrumado):
     · debaixo da ponte que cruza o precipício, o gerador deixava uma faixa de chão, e o precipício fazia parede nela: ali volta a ser vão;
     · a sombra azulada da neve era lida como água: o retalho pequeno de água partido entre alturas diferentes (ou de um ponto só) vira o
       chão em volta. A poça num chão plano, o rio e a cachoeira de verdade ficam. O mapa pintado à mão (px.ar) não é tocado na água. */
  function arruma(px) {
    const q = px.q || 2, W = px.W * q, H = px.H * q, ch = decodar(px); let n = 0;
    if (!px.ceu && !px.jn && ch.indexOf(86) >= 0) {
      const vao = ch.slice(), V = (x, y) => { const i = Math.floor(x), j = Math.floor(y); return i >= 0 && j >= 0 && i < W && j < H && vao[j * W + i] === 86; };
      for (const o of px.o || []) {
        if (!Array.isArray(o) || o[0] !== 'B' || o[5] === 'pier') continue; let [, x0, y0, x1, y1] = o, hw = (o[6] || 0) / 2; if (!(hw > 0)) { const w = Math.abs(x1 - x0), h = Math.abs(y1 - y0); hw = Math.min(w, h) / 2; if (w >= h) y0 = y1 = (y0 + y1) / 2; else x0 = x1 = (x0 + x1) / 2; }
        x0 *= q; y0 *= q; x1 *= q; y1 *= q; hw *= q; const L = Math.hypot(x1 - x0, y1 - y0); if (!(L > 0.5)) continue; const ux = (x1 - x0) / L, uy = (y1 - y0) / L, f = hw + 1.2, lado = (t, s) => [0.9, 1.7, 2.5].some(k => V(x0 + ux * t - uy * s * (hw + k), y0 + uy * t + ux * s * (hw + k)));
        for (let j = Math.max(0, Math.floor(Math.min(y0, y1) - f)); j <= Math.min(H - 1, Math.max(y0, y1) + f); j++) for (let i = Math.max(0, Math.floor(Math.min(x0, x1) - f)); i <= Math.min(W - 1, Math.max(x0, x1) + f); i++) { const k = j * W + i, rx = i + 0.5 - x0, ry = j + 0.5 - y0, t = rx * ux + ry * uy; if (ch[k] === 86 || t < 0 || t > L || Math.abs(rx * uy - ry * ux) > f) continue; if (lado(t, 1) && lado(t, -1)) { ch[k] = 86; n++; } }
      }
    }
    const A = px.ar || px.sub || px.arrimo || px.cine ? null : altDe(px);      // (na masmorra, na arena e nos terraços, a queda pequena é de propósito)
    if (A && ch.indexOf(97) >= 0) {
      const vis = new Uint8Array(ch.length), D = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (let k0 = 0; k0 < ch.length; k0++) {
        if (ch[k0] !== 97 || vis[k0]) continue; const f = [k0], viz = {}; vis[k0] = 1; let torto = false, molhado = false, beira = false;
        for (let m = 0; m < f.length; m++) { const k = f[m], x = k % W, y = (k / W) | 0; for (const [a, b] of D) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) { beira = true; continue; } const z = Y * W + X, v = ch[z]; if (A[z] !== A[k0]) torto = true; if (v === 97) { if (!vis[z]) { vis[z] = 1; f.push(z); } } else { if (v === 109 || v === 98 || v === 108 || v === 73 || v === 99) molhado = true; else if (v !== 86 && v !== 95) viz[v] = (viz[v] || 0) + 1; } } }
        if (molhado || (beira && f.length > 4) || f.length > 20 || !(torto || f.length < 3)) continue; const v = Object.keys(viz).sort((a, b) => viz[b] - viz[a])[0]; if (v) { for (const k of f) ch[k] = +v; n += f.length; }
      }
    }
    return n ? Object.assign({}, px, { c: encodar(ch) }) : px;
  }
  function desenhar0(px) {
    px = arruma(px); S = sDe(px); OX = (px.ox || 0) * S; OY = (px.oy || 0) * S; QX = px.ox || 0; QY = px.oy || 0;
    const q = px.q || 2, W = px.W, H = px.H, PW = W * S, PH = H * S, B = S / q;
    const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH;
    const g = cv.getContext('2d'), im = g.createImageData(PW, PH), D = im.data;
    const chao = decodar(px), CW_ = W * q;
    // (lote 512) o vão vira precipício (menos no céu, no espaço e entre mapas juntados); e nada nasce no ar: a árvore, a pedra, a flor e o bicho em cima do vão não saem
    const abis = !px.ceu && !px.jn && chao.indexOf(86) >= 0 && !(px.o || []).some(o => Array.isArray(o) && (o[0] === 'ab' || o[0] === 'bg'));
    if (abis) { const NO_AR = new Set(['T', 'R', 'flora', 'bicho', 'm', 'r', 'j', 'y']), vao = (x, y) => { const i = Math.floor(x * q), j = Math.floor(y * q); return i >= 0 && j >= 0 && i < CW_ && j < H * q && chao[j * CW_ + i] === 86; }; px = Object.assign({}, px, { o: (px.o || []).filter(o => !(Array.isArray(o) && NO_AR.has(o[0]) && [[0, 0], [-0.7, 0], [0.7, 0], [0, -0.7], [0, 0.7]].some(k => vao(o[1] + k[0], o[2] + k[1])))) }); }
    // 1) os materiais por pixel, com os cantos arredondados (o filtro da maioria, 2 vezes)
    let lab = new Uint8Array(PW * PH);
    for (let y = 0; y < PH; y++) { const r = Math.floor(y / B) * CW_; for (let x = 0; x < PW; x++) lab[y * PW + x] = chao[r + Math.floor(x / B)]; }
    /* (lote 429) as ruas, as estradas e a água na diagonal, sem escadinha: a mancha é borrada (3 x 3 subquadrados) e cortada no
       meio. Uma beira reta continua reta, no mesmo lugar; a de lado vira uma linha limpa; o canto arredonda um pouco. */
    if (B >= 4) {
      const CHN = H * q, cor3 = new Set('gt.jlAnkGSFLmbyxuzQ'.split('').map(c => c.charCodeAt(0)));
      for (const [grupo, muda] of [['rRepPcE', 'rRePcE'], ['a', 'a']]) {
        const G_ = new Set(grupo.split('').map(c => c.charCodeAt(0))), M_ = new Set(muda.split('').map(c => c.charCodeAt(0)));
        const f = new Float32Array(CW_ * CHN), g0 = new Uint8Array(CW_ * CHN); let tem = false;
        for (let k = 0; k < g0.length; k++) if (G_.has(chao[k])) { g0[k] = 1; tem = true; } if (!tem) continue;
        const em = (x, y) => g0[Math.max(0, Math.min(CHN - 1, y)) * CW_ + Math.max(0, Math.min(CW_ - 1, x))];
        for (let y = 0; y < CHN; y++) for (let x = 0; x < CW_; x++) f[y * CW_ + x] = (4 * em(x, y) + 2 * (em(x - 1, y) + em(x + 1, y) + em(x, y - 1) + em(x, y + 1)) + em(x - 1, y - 1) + em(x + 1, y - 1) + em(x - 1, y + 1) + em(x + 1, y + 1)) / 16;
        const fE = (x, y) => f[Math.max(0, Math.min(CHN - 1, y)) * CW_ + Math.max(0, Math.min(CW_ - 1, x))];
        for (let cy = 0; cy < CHN; cy++) for (let cx = 0; cx < CW_; cx++) {
          const k = cy * CW_ + cx, d = g0[k], v = chao[k]; if (d ? !M_.has(v) : !cor3.has(v)) continue;
          // só onde a beira faz canto (nas beiras retas não há o que alisar)
          const n = em(cx, cy - 1), s2 = em(cx, cy + 1), o2 = em(cx - 1, cy), l = em(cx + 1, cy); if ((n === d ? 0 : 1) + (s2 === d ? 0 : 1) + (o2 === d ? 0 : 1) + (l === d ? 0 : 1) < 1) { if (em(cx - 1, cy - 1) === d && em(cx + 1, cy - 1) === d && em(cx - 1, cy + 1) === d && em(cx + 1, cy + 1) === d) continue; }
          if (d && ((n !== d && s2 !== d) || (o2 !== d && l !== d))) continue;      // (a linha fina fica)
          // o que entra no lugar: o vizinho do outro lado que mais aparece
          const ct = new Map(); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = cx + a, Y = cy + b; if (X < 0 || Y < 0 || X >= CW_ || Y >= CHN) continue; const w = chao[Y * CW_ + X]; if (!!g0[Y * CW_ + X] === !!d || (d ? !cor3.has(w) : !M_.has(w))) continue; ct.set(w, (ct.get(w) || 0) + 1); }
          let nv = 0, bn = 0; for (const [w, c] of ct) if (c > bn) { bn = c; nv = w; } if (!nv) continue;
          for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) {
            const u = (i + 0.5) / B - 0.5, t = (j + 0.5) / B - 0.5, x0 = u < 0 ? cx - 1 : cx, y0 = t < 0 ? cy - 1 : cy, fx = u < 0 ? u + 1 : u, fy = t < 0 ? t + 1 : t;
            const val = (fE(x0, y0) * (1 - fx) + fE(x0 + 1, y0) * fx) * (1 - fy) + (fE(x0, y0 + 1) * (1 - fx) + fE(x0 + 1, y0 + 1) * fx) * fy;
            if (d ? val < 0.49 : val > 0.51) lab[(cy * B + j) * PW + cx * B + i] = nv;
          }
        }
      }
    }
    /* (lote 305) as bordas da natureza sem degrau: cada ponto do chão natural pega o material de um vizinho um pouco
       deslocado por um ruído suave (o "entortar" do domínio) — grama, terra, areia, neve, rocha, lama e água se encontram em
       curvas e dentes miúdos, não em escada. Ruas, pisos, pátios e o que é construído ficam retos. */
    if (B >= 2) {
      const NAT = new Set(('g.tjlAnkKSGFaLmbyxuzQfqd' + (px.ceu || abis ? 'V' : '')).split('').map(c => c.charCodeAt(0))), amp = B * 1.15, src = lab.slice();
      for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
        const i = y * PW + x; if (!NAT.has(src[i])) continue;
        const wx = Math.round((vnoise(x, y, 9, 61) - 0.5) * 2 * amp + (vnoise(x, y, 3, 71) - 0.5) * amp * 0.6), wy = Math.round((vnoise(x, y, 9, 67) - 0.5) * 2 * amp + (vnoise(x, y, 3, 73) - 0.5) * amp * 0.6);
        let xx = Math.min(PW - 1, Math.max(0, x + wx)), yy = Math.min(PH - 1, Math.max(0, y + wy)), v = src[yy * PW + xx];
        // (lote 429) a beira da água ondula menos: a margem do rio saía serrilhada
        if (v !== src[i] && (v === 97 || src[i] === 97)) { xx = Math.min(PW - 1, Math.max(0, x + Math.round(wx * 0.45))); yy = Math.min(PH - 1, Math.max(0, y + Math.round(wy * 0.45))); v = src[yy * PW + xx]; }
        if (v !== src[i] && NAT.has(v)) lab[i] = v;
      }
    }
    const viz8 = new Uint8Array(8);
    for (let it = 0; it < 2; it++) {
      const nv = lab.slice();
      for (let y = 1; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) {
        const i = y * PW + x, c = lab[i];
        if (lab[i - 1] === c && lab[i + 1] === c && lab[i - PW] === c && lab[i + PW] === c) continue;
        // a cor que mais aparece nos 8 vizinhos (precisa de 5)
        let best = c, bn = 0;
        viz8[0] = lab[i - PW - 1]; viz8[1] = lab[i - PW]; viz8[2] = lab[i - PW + 1]; viz8[3] = lab[i - 1]; viz8[4] = lab[i + 1]; viz8[5] = lab[i + PW - 1]; viz8[6] = lab[i + PW]; viz8[7] = lab[i + PW + 1]; const viz = viz8;
        for (let a = 0; a < 8; a++) { let n = 0; for (let b = 0; b < 8; b++) if (viz[b] === viz[a]) n++; if (n > bn) { bn = n; best = viz[a]; if (n > 3) break; } }
        if (bn >= 5) nv[i] = best;
      }
      lab = nv;
    }
    // 2) a distância até a margem (na água), para escurecer a beira
    const dist = new Float32Array(PW * PH); const INF = 1e9;
    for (let i = 0; i < lab.length; i++) dist[i] = lab[i] === 97 ? INF : 0;
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const i = y * PW + x; if (!dist[i]) continue; let v = dist[i]; if (x) v = Math.min(v, dist[i - 1] + 1); if (y) v = Math.min(v, dist[i - PW] + 1); dist[i] = v; }
    for (let y = PH - 1; y >= 0; y--) for (let x = PW - 1; x >= 0; x--) { const i = y * PW + x; if (!dist[i]) continue; let v = dist[i]; if (x < PW - 1) v = Math.min(v, dist[i + 1] + 1); if (y < PH - 1) v = Math.min(v, dist[i + PW] + 1); dist[i] = v; }
    /* (lote 325) a água perto do enxofre fica amarela; perto do brejo, verde-escura (pela distância, em subquadrados, até o
       chão de cada um: muda aos poucos, então o mapa que continua noutro bioma não fica todo amarelo) */
    const CH_ = H * q, dYg = new Float32Array(CW_ * CH_), dBg = new Float32Array(CW_ * CH_);
    { const temY = chao.includes(121), temB = chao.includes(98);
      for (const [dd, v, tem] of [[dYg, 121, temY], [dBg, 98, temB]]) {
        if (!tem) { dd.fill(1e9); continue; }
        for (let i = 0; i < dd.length; i++) dd[i] = chao[i] === v ? 0 : 1e9;
        for (let y = 0; y < CH_; y++) for (let x = 0; x < CW_; x++) { const i = y * CW_ + x; if (!dd[i]) continue; let w = dd[i]; if (x) w = Math.min(w, dd[i - 1] + 1); if (y) w = Math.min(w, dd[i - CW_] + 1); dd[i] = w; }
        for (let y = CH_ - 1; y >= 0; y--) for (let x = CW_ - 1; x >= 0; x--) { const i = y * CW_ + x; if (!dd[i]) continue; let w = dd[i]; if (x < CW_ - 1) w = Math.min(w, dd[i + 1] + 1); if (y < CH_ - 1) w = Math.min(w, dd[i + CW_] + 1); dd[i] = w; }
      } }
    const RT = 26;      // até quantos subquadrados a cor chega
    // (lote 429) o lago fechado tem uma cor só (a da maior parte dele)
    const LAGO = new Int8Array(CW_ * CH_).fill(-1);
    if (chao.includes(97) && (chao.includes(121) || chao.includes(98))) for (let k0 = 0; k0 < LAGO.length; k0++) {
      if (LAGO[k0] !== -1 || chao[k0] !== 97) continue; const f = [k0]; LAGO[k0] = -2; let borda = false, nY = 0, nB = 0;
      for (let n = 0; n < f.length; n++) { const k = f[n], x = k % CW_, y = (k / CW_) | 0; if (!x || !y || x === CW_ - 1 || y === CH_ - 1) borda = true; if (dYg[k] < RT - 4 && dYg[k] <= dBg[k]) nY++; else if (dBg[k] < RT - 4) nB++; for (const d of [x > 0 ? -1 : 0, x < CW_ - 1 ? 1 : 0, -CW_, CW_]) { const k2 = k + d; if (d && k2 >= 0 && k2 < LAGO.length && LAGO[k2] === -1 && chao[k2] === 97) { LAGO[k2] = -2; f.push(k2); } } }
      if (!borda) { const v = nY * 2 > f.length ? 2 : nB * 2 > f.length ? 3 : 0; for (const k of f) LAGO[k] = v; }
    }
    // (lote 497) a água tingida das ruínas: ['ag', x, y, { r, t }] muda a cor da água em volta, num pontilhado na beira
    let TING = null; for (const o of px.o || []) if (o && o[0] === 'ag' && o[3]) { TING = TING || new Uint8Array(CW_ * CH_); const R0 = o[3].r * q, X0 = o[1] * q, Y0 = o[2] * q; for (let y = Math.max(0, Math.floor(Y0 - R0)); y <= Math.min(CH_ - 1, Y0 + R0); y++) for (let x = Math.max(0, Math.floor(X0 - R0)); x <= Math.min(CW_ - 1, X0 + R0); x++) if (Math.hypot(x + 0.5 - X0, y + 0.5 - Y0) <= R0) TING[y * CW_ + x] = o[3].t; }
    const tingeA = (x, y) => (TING ? TING[Math.min(CH_ - 1, (y / B) | 0) * CW_ + Math.min(CW_ - 1, (x / B) | 0)] : 0);
    const tintaAgua = (x, y) => {      // 0 a de sempre, 2 amarela, 3 do brejo, 4 em diante as das ruínas
      const tg = tingeA(x, y); if (tg && PALAG[tg]) return tg;
      const gi = Math.min(CH_ - 1, (y / B) | 0) * CW_ + Math.min(CW_ - 1, (x / B) | 0), a = dYg[gi], b = dBg[gi];
      if (LAGO[gi] >= 0) return LAGO[gi];
      const lim = RT - 4 * vnoise(x, y, 9, 107);
      // (lote 429) a troca de cor é em pontilhado, ao longo de uns oito quadrados: o rio não muda de cor de repente
      const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], passa = d => (lim - d) / 16 > (BAY[((y >> 1) & 3) * 4 + ((x >> 1) & 3)] + 0.5) / 16;
      if (a <= b && a < lim) return passa(a) ? 2 : 0;
      if (b < lim) return passa(b) ? 3 : 0;
      return 0;
    };
    // (lote 488) na faixa em que a cor da água troca, ela muda em cinco tons (o pontilhado forte, no fundo escuro, virava um xadrez) → [cor, quanto (0: a cor inteira)]
    const misturaAgua = (x, y) => { const tg = tingeA(x, y); if (tg && PALAG[tg]) return [tg, 0]; const gi = Math.min(CH_ - 1, (y / B) | 0) * CW_ + Math.min(CW_ - 1, (x / B) | 0); if (LAGO[gi] >= 0) return [LAGO[gi], 0]; const a = dYg[gi], b = dBg[gi], d = Math.min(a, b), lim = RT - 4 * vnoise(x, y, 9, 107); if (d >= lim) return [0, 0]; const t = a <= b ? 2 : 3, u = Math.min(1, (lim - d) / 16), v = Math.min(5, Math.floor(u * 5 + (((x + y) & 1) ? 0.3 : 0.7))) / 5; return v >= 1 ? [t, 0] : v <= 0 ? [0, 0] : [t, v]; };
    const PALAG = { 0: [PAL.W0, CW, PAL.W3, PAL.W4], 2: [PAL.WY0, CWY, PAL.WY3, PAL.WY4], 3: [PAL.WB0, CWB, PAL.WB3, PAL.WB4] };
    for (const k in PecasRuina.AGUAS) { const c = PecasRuina.AGUAS[k][1].split(' ').map(hx); PALAG[k] = [c[0], [c[0], c[1], c[2], c[1]], c[3], c[4]]; }
    // 3) o chão
    const put = (i, c) => { D[i * 4] = c[0]; D[i * 4 + 1] = c[1]; D[i * 4 + 2] = c[2]; D[i * 4 + 3] = 255; };
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const i = y * PW + x, m = lab[i];
      if (m === 97) { const n = 0.55 * vnoise(x, y, 10, 51) + 0.45 * Math.min(1, dist[i] / (2.5 * S)), ra = dist[i] <= 1.5, [t2, u2] = misturaAgua(x, y), cr = t => (ra ? PALAG[t][0] : dith(n, x, y, PALAG[t][1])); let co = cr(u2 > 0 ? 0 : t2); if (u2 > 0) { const c2 = cr(t2); co = [0, 1, 2].map(b => co[b] * (1 - u2) + c2[b] * u2); } put(i, co); continue; }
      if (m === 95) { D[i * 4 + 3] = 0; continue; }                 // (lote 263) '_': deixa ver a imagem de baixo
      if (m === 86) { put(i, [13, 11, 9]); continue; }               // (lote 294) 'V': o vão escuro entre os mapas
      if (m === 73) {                                                // (lote 305) 'I': o gelo (o lago congelado), com as rachaduras
        const n = vnoise(x, y, 14, 81), rr = Math.abs(vnoise(x, y, 7, 83) - 0.5), borda = [x > 0 ? lab[i - 1] : m, x < PW - 1 ? lab[i + 1] : m, y > 0 ? lab[i - PW] : m, y < PH - 1 ? lab[i + PW] : m].some(v => v !== 73);
        put(i, borda ? [150, 186, 208] : rr < 0.018 ? [138, 176, 204] : n > 0.62 ? [236, 246, 252] : ((x + y) % 2 && n > 0.45) ? [214, 234, 246] : [196, 224, 240]); continue;
      }
      put(i, corDoChao(m, x, y));
      // o meio-fio: a beira da rua contra a terra fica 1 pixel mais escura
      if (!PAV8[m] && m !== 109) {
        if ((x > 0 && PAV8[lab[i - 1]]) || (x < PW - 1 && PAV8[lab[i + 1]]) || (y > 0 && PAV8[lab[i - PW]]) || (y < PH - 1 && PAV8[lab[i + PW]])) { D[i * 4] *= 0.78; D[i * 4 + 1] *= 0.78; D[i * 4 + 2] *= 0.78; }
      }
      if (m === 109) { const viz = [x > 0 ? lab[i - 1] : m, x < PW - 1 ? lab[i + 1] : m, y > 0 ? lab[i - PW] : m, y < PH - 1 ? lab[i + PW] : m]; if (viz.some(v => v !== 109 && v !== 97)) put(i, PAL.K1); }
    }
    // as ondinhas e os brilhos da água
    const nAg = Math.round(lab.reduce((s, v) => s + (v === 97 ? 1 : 0), 0) / 90);
    for (let k = 0; k < nAg; k++) {
      const x = Math.floor(h32(k, 1, 77) * PW), y = Math.floor(h32(k, 2, 77) * PH), ln = 2 + Math.floor(h32(k, 3, 77) * 3);
      for (let t = -(ln >> 1); t <= (ln >> 1); t++) { const xx = x + t; if (xx < 0 || xx >= PW) continue; const i = y * PW + xx; if (lab[i] !== 97 || dist[i] <= 2) continue; const pa = PALAG[tintaAgua(xx, y)]; put(i, pa[2]); if (y + 1 < PH && lab[i + PW + 1] === 97) put(i + PW + 1, pa[0]); }
    }
    for (let k = 0; k < nAg / 3; k++) { const x = Math.floor(h32(k, 5, 78) * PW), y = Math.floor(h32(k, 6, 78) * PH), i = y * PW + x; if (lab[i] === 97 && dist[i] > 2) put(i, PALAG[tintaAgua(x, y)][3]); }

    // (lote 401) o chão detalhado: a franja entre os chãos, a estrada gasta, os pedregulhos, as folhas do outono, as pedras
    // no rio e as vitórias-régias no lago
    try { chaoDetalhado(D, lab, dist, PW, PH, px, put); } catch (e) { console.error(e); }
    try { estacaoArte(D, lab, PW, PH, px.est); } catch (e) { console.error(e); }      // (lote 423) a estação em todos os chãos
    // (lote 390) o relevo em pixel: patamares, paredões com face de rocha, sombra, valas e neve nos picos (só o visual)
    caiu = []; try { aguaFunda(D, lab, dist, PW, PH, px, tintaAgua); } catch (e) { console.error(e); }      // (lote 488) a profundidade da água
    if (px.alt) { try { relevoArte(D, PW, PH, px, B, lab); } catch (e) { console.error(e); } }
    if (abis) try { const mv = new Uint8Array(PW * PH); for (let i = 0; i < mv.length; i++) mv[i] = lab[i] === 86 ? 1 : 0; Abismo.pintar(mv, PW, PH, S, put, { rocha: px.sub ? 'pedra' : Abismo.rochaDe(lab, PW), beira: i => lab[i] !== 97 && lab[i] !== 95 && lab[i] !== 119 });
      // (lote 513) a sombra da ponte cai longe, lá embaixo: é ela que diz que a ponte está no alto
      for (const o of px.o) if (Array.isArray(o) && o[0] === 'B' && o[6] > 0) { const r = [o[1] * S, o[2] * S, o[3] * S, o[4] * S, o[6] * S / 2], dx = Math.round(S * 0.7), dy = Math.round(S * 1.7), L = Math.hypot(r[2] - r[0], r[3] - r[1]) || 1, ux = (r[2] - r[0]) / L, uy = (r[3] - r[1]) / L; for (let y = Math.max(0, Math.floor(Math.min(r[1], r[3]) - r[4] + dy)); y < Math.min(PH, Math.max(r[1], r[3]) + r[4] + dy); y++) for (let x = Math.max(0, Math.floor(Math.min(r[0], r[2]) - r[4] + dx)); x < Math.min(PW, Math.max(r[0], r[2]) + r[4] + dx); x++) { const a = x - dx - r[0], b = y - dy - r[1], t = a * ux + b * uy; if (t < 0 || t > L || Math.abs(a * uy - b * ux) > r[4] * 0.85) continue; const k = y * PW + x; if (mv[k]) { D[k * 4] *= 0.62; D[k * 4 + 1] *= 0.62; D[k * 4 + 2] *= 0.7; } } }
    } catch (e) { console.error(e); }

    // 4) as peças: a sombra dura, depois a peça; "cobre" marca o que já foi desenhado por cima do chão
    const cobre = new Uint8Array(PW * PH), somb = new Uint8Array(PW * PH);
    const escurece = (i, f) => { if (D[i * 4 + 3] === 0) { D[i * 4 + 3] = Math.round((1 - f) * 255); return; } D[i * 4] *= f; D[i * 4 + 1] *= f; D[i * 4 + 2] *= f; };
    function sombra(m, dx, dy, f) {
      if (!m) return;
      f = f || 0.62;
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) {
        if (!m.d[j * m.w + i]) continue;
        const x = m.x0 + i + dx, y = m.y0 + j + dy;
        if (x < 0 || y < 0 || x >= PW || y >= PH || dentro(m, x, y)) continue;
        const k = y * PW + x; if (cobre[k] || somb[k]) continue;
        somb[k] = 1; escurece(k, f);
      }
    }
    function pinta(m, cor, contorno) {      // cor: [r,g,b] ou (x, y, i, j) => [r,g,b]
      if (!m) return;
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) {
        if (!m.d[j * m.w + i]) continue;
        const x = m.x0 + i, y = m.y0 + j, k = y * PW + x;
        const c = contorno && borda(m, i, j) ? contorno : typeof cor === 'function' ? cor(x, y, i, j) : cor;
        if (c) { put(k, c); cobre[k] = 1; }
      }
    }
    const P8 = v => v * S;
    const muroCor = (x, y) => pedra(x, y, 4, 2, MURO, PAL.K1, 8, true);
    const ameia = (x, y) => (((x + y) >> 1) & 1 ? PAL.K0 : PAL.K4);
    function telhado(pal, s, face, linhas) { const c = pal[face]; return linhas ? [c[0] * 0.88, c[1] * 0.88, c[2] * 0.88] : c; }
    /* (lote 402) o telhado de verdade: as fileiras de telha (a beira de baixo de cada fileira mais escura), as juntas
       desencontradas entre as fileiras (menos no sapé, que é palha), e o desgaste de cada casa: as velhas ganham manchas de
       musgo e umas telhas faltando. s: a distância da cumeeira; t: ao longo dela; sd: a semente da casa. */
    function telha(pal, tel, s, t, face, sd, x, y) {
      if (face === 3) return pal[3];
      const c = pal[face].slice(), as = Math.abs(s) + 1e-6, fil = Math.floor(as / 2), dentro = as - fil * 2;
      let f = 1;
      if (dentro >= 1.4) f = 0.8;                                                             // a beira da fileira
      else if (tel !== 'sape' && ((Math.floor(t + 1e-6) + fil * 2) % 4 + 4) % 4 === 0) f = 0.88;      // a junta desencontrada
      if (tel === 'sape' && hp(x, y, 201) < 0.18) f *= 1.1;                                   // os fiapos de palha
      let r = [c[0] * f, c[1] * f, c[2] * f];
      const velho = h32(sd, 7, 203);                                                           // 0..1: as de baixo são velhas
      if (velho < 0.28 && tel !== 'cobre' && tel !== 'chumbo') {
        if (vnoise(x, y, 5, 205 + sd % 13) > 0.74 - velho * 0.3) r = [r[0] * 0.55 + 88 * 0.45, r[1] * 0.55 + 112 * 0.45, r[2] * 0.55 + 58 * 0.45];       // o musgo
        if (h32((x + OX) >> 1, (y + OY) >> 1, 207 + sd % 7) < (0.28 - velho) * 0.12) r = [r[0] * 0.45, r[1] * 0.42, r[2] * 0.42];     // a telha faltando
      }
      return r;
    }
    function casa(o) {
      const [, cx, cy, ang, larg, fundo, tel0] = o; if (tel0 === 'ruina' && Math.min(larg, fundo) >= 2.6) return RUI._aberta(cx, cy, ang, larg, fundo);      // (lote 497)
      const ruina = tel0 === 'ruina', tel = ruina ? 'barro' : tel0, pal = ruina ? ROOF.ruina : ROOF[tel] || ROOF.barro;
      const sd = Math.round((cx + QX) * 10) * 31 + Math.round((cy + QY) * 10);
      const a = ang * Math.PI / 180, nx = Math.cos(a), ny = Math.sin(a), tx = -ny, ty = nx, hw = P8(larg) / 2, hd = P8(fundo) / 2, X = P8(cx), Y = P8(cy);
      const cant = [[X + tx * hw + nx * hd, Y + ty * hw + ny * hd], [X - tx * hw + nx * hd, Y - ty * hw + ny * hd], [X - tx * hw - nx * hd, Y - ty * hw - ny * hd], [X + tx * hw - nx * hd, Y + ty * hw - ny * hd]];
      const xs = cant.map(p => p[0]), ys = cant.map(p => p[1]);
      const m = poli(caixa(Math.min(...xs), Math.min(...ys), Math.max(...xs) + 1, Math.max(...ys) + 1, PW, PH), cant);
      // (lote 279) o telhado de quatro águas (em parte das casas mais largas que fundas): as pontas viram triângulos
      const quatro = larg >= fundo * 0.9 && larg >= 3 && h32(Math.round((cx + QX) * 10), Math.round((cy + QY) * 10), 21) < 0.42;
      return { m, cor: (x, y) => {
        const s = (x + 0.5 - X) * nx + (y + 0.5 - Y) * ny, t = (x + 0.5 - X) * tx + (y + 0.5 - Y) * ty;
        if (quatro && hw - Math.abs(t) < hd - Math.abs(s)) {
          const e = hw - Math.abs(t), luzT = -(tx * -0.7071 + ty * -0.7071) * Math.sign(t);
          return telha(pal, tel, e, s, luzT > 0 ? 2 : 0, sd, x, y);
        }
        const lado = Math.sign(s), luzN = -(nx * -0.7071 + ny * -0.7071) * lado;
        const face = Math.abs(s) < 0.75 ? 3 : luzN > 0 ? 2 : 1;
        if (ruina) {        // (lote 402) a ruína aberta: o buraco no telhado mostra o assoalho de dentro, com as vigas e o entulho
          const bx = (h32(sd, 1, 211) - 0.5) * hw * 0.6, rb = Math.min(hw, hd) * (0.55 + 0.25 * h32(sd, 2, 211));
          const d = Math.hypot(t - bx, s * 1.2) + (vnoise(x, y, 3, 213) - 0.5) * 4;
          if (d < rb) {
            if (Math.abs(((Math.floor(t) % 5) + 5) % 5) === 0 && d < rb - 1) return [70, 46, 30];              // a viga que sobrou
            if (hp(x, y, 215) < 0.12) return hp(x, y, 216) < 0.5 ? [120, 108, 98] : [96, 62, 46];         // o entulho
            const tb = Math.floor(s + 40) % 3 === 0 ? 0.78 : 1; return [118 * tb, 86 * tb, 58 * tb];          // o assoalho
          }
          if (d < rb + 1.2) return [52, 34, 26];                                                         // a beira quebrada
        }
        return telha(pal, tel, s, t, face, sd, x, y);
      } };
    }
    function predio(o) {
      const [, x0, y0, x1, y1, tel, hz] = o, pal = ROOF[tel] || ROOF.ardosia;
      const m = caixa(P8(x0), P8(y0), P8(x1), P8(y1), PW, PH); if (!m) return { m };
      m.d.fill(1);
      const horiz = hz === 1 || (hz !== 0 && m.w >= m.h), cx = m.x0 + m.w / 2, cy = m.y0 + m.h / 2;
      return { m, cor: (x, y) => {
        const s = horiz ? y + 0.5 - cy : x + 0.5 - cx, face = Math.abs(s) < 0.75 ? 3 : s < 0 ? 2 : 1;
        return telha(pal, tel, s, horiz ? x : y, face, Math.round((x0 + QX) * 10) * 31 + Math.round((y0 + QY) * 10), x, y);
      } };
    }
    function torreQ(o) {
      const [, x0, y0, x1, y1, tel] = o;
      const m = caixa(P8(x0), P8(y0), P8(x1), P8(y1), PW, PH); if (!m) return { m };
      m.d.fill(1);
      if (tel && ROOF[tel]) {
        const pal = ROOF[tel];
        return { m, cor: (x, y, i, j) => { const u = i - (m.w - 1) / 2, v = j - (m.h - 1) / 2; return Math.abs(u) * m.h > Math.abs(v) * m.w ? (u < 0 ? pal[2] : pal[0]) : (v < 0 ? pal[3] : pal[1]); } };
      }
      return { m, cor: (x, y, i, j) => (i === 1 || j === 1 || i === m.w - 2 || j === m.h - 2 ? ameia(x, y) : (i > 1 && j > 1 && i < m.w - 2 && j < m.h - 2 && (m.w > 48) ? pedra(x, y, 4, 4, PAT, PAL.P0, 9, false) : muroCor(x, y))) };
    }
    function torreR(o) {
      const [, x, y, r] = o, X = P8(x), Y = P8(y), R = P8(r);
      const m = circ(caixa(X - R - 1, Y - R - 1, X + R + 2, Y + R + 2, PW, PH), X, Y, R);
      return { m, cor: (xx, yy, i, j) => {
        const d = Math.hypot(xx + 0.5 - X, yy + 0.5 - Y);
        if (d > R - 1.6) return ameia(xx, yy);
        if (Math.hypot(xx + 0.5 - (X - R * 0.2), yy + 0.5 - (Y - R * 0.2)) < Math.max(1, R * 0.16)) return PAL.B1;
        return d < R * 0.62 ? PAL.K1 : muroCor(xx, yy);
      } };
    }
    function cupula(o) {
      const [, x, y, r, tel] = o, X = P8(x), Y = P8(y), R = P8(r), pal = ROOF[tel] || ROOF.chumbo;
      const m = circ(caixa(X - R - 1, Y - R - 1, X + R + 2, Y + R + 2, PW, PH), X, Y, R);
      return { m, cor: (xx, yy) => (xx + 0.5 > X && yy + 0.5 > Y ? pal[0] : xx + 0.5 < X && yy + 0.5 < Y ? pal[3] : pal[1]) };
    }
    /* (lote 370) as moradias da tribo, cada uma com o seu desenho: ['Y', cx, cy, larg, fundo, tipo]
       · tenda: o couro em gomos (claro e escuro, como o cone visto de cima) e as varas que se cruzam no meio;
       · iurte: o feltro claro, a faixa colorida em volta e a roda de madeira do topo (a coroa);
       · iglu: os blocos de neve em anéis e o túnel da entrada;
       · palafita: o deck de tábuas nas estacas e a cabana de sapé no meio;
       · cabana: a cabana redonda de sapé, com as camadas de palha. */
    function moradia(o) {
      const [, x, y, w, h, tipo] = o, X = P8(x), Y = P8(y), RX = P8(w) / 2, RY = P8(h) / 2, R = Math.min(RX, RY);
      if (tipo === 'palafita') {
        const m = caixa(X - RX, Y - RY, X + RX, Y + RY, PW, PH); if (!m) return { m }; m.d.fill(1);
        const iw = RX * 0.62, ih = RY * 0.62, sape = ROOF.sape;
        return { m, contorno: [40, 26, 16], cor: (xx, yy) => {
          const dx = xx + 0.5 - X, dy = yy + 0.5 - Y;
          if (Math.abs(dx) < iw && Math.abs(dy) < ih) {                                   // a cabana: o telhado de sapé em duas águas
            const fx = Math.abs(dx) / iw, fy = Math.abs(dy) / ih, cume = fy < 0.12;
            if (cume) return sape[3];
            const lado = dy < 0 ? sape[2] : sape[1];
            return ((yy + (xx >> 2)) % 3 === 0) ? [lado[0] * 0.85, lado[1] * 0.85, lado[2] * 0.85] : fx > 0.9 ? sape[0] : lado;
          }
          const canto = (Math.abs(Math.abs(dx) - RX + 1.5) < 1.5) && (Math.abs(Math.abs(dy) - RY + 1.5) < 1.5);
          if (canto) return [58, 40, 24];                                                  // as estacas nos cantos
          return (yy % 3 === 0) ? [92, 62, 38] : (h32(xx >> 3, yy / 3 | 0, 201) < 0.5 ? [138, 96, 58] : [124, 86, 52]);   // as tábuas do deck
        } };
      }
      const m = circ(caixa(X - R - 1, Y - R - 1, X + R + 2, Y + R + 2, PW, PH), X, Y, R);
      if (!m) return { m };
      if (tipo === 'iglu') {
        // o túnel da entrada (para baixo)
        const t = caixa(X - R * 0.32, Y + R * 0.6, X + R * 0.32, Y + R * 1.35, PW, PH);
        if (t) { for (let j = 0; j < t.h; j++) for (let i = 0; i < t.w; i++) { const xx = t.x0 + i, yy = t.y0 + j; if (dentroCaixa(m, xx, yy)) m.d[(yy - m.y0) * m.w + (xx - m.x0)] = 1; } }
        return { m, contorno: [92, 122, 146], cor: (xx, yy) => {
          const dx = xx + 0.5 - X, dy = yy + 0.5 - Y, d = Math.hypot(dx, dy);
          if (d > R && dy > 0) return Math.abs(dx) < R * 0.14 ? [44, 58, 74] : [214, 232, 244];          // o túnel e a boca escura
          const anel = Math.floor(d / 3), ang = Math.atan2(dy, dx), bloco = Math.floor((ang + Math.PI) / (Math.PI * 2) * (6 + anel * 3) + anel * 0.5);
          if (d % 3 < 0.9 || Math.abs(((ang + Math.PI) / (Math.PI * 2) * (6 + anel * 3) + anel * 0.5) - bloco) < 0.08) return [160, 190, 212];   // as juntas
          const luz = dx + dy < 0 ? 1.04 : 0.9, c = h32(bloco, anel, 203) < 0.5 ? [236, 244, 250] : [220, 234, 244];
          return [c[0] * luz, c[1] * luz, c[2] * luz];
        } };
      }
      if (tipo === 'iurte') {
        return { m, contorno: [70, 52, 40], cor: (xx, yy) => {
          const dx = xx + 0.5 - X, dy = yy + 0.5 - Y, d = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
          if (d < R * 0.22) return d < R * 0.12 ? [44, 34, 26] : (Math.round(ang / (Math.PI / 4)) & 1 ? [150, 100, 56] : [120, 78, 42]);   // a coroa de madeira
          if (d > R * 0.72 && d < R * 0.84) return (Math.floor((ang + Math.PI) * 6) & 1) ? [170, 46, 40] : [36, 80, 140];            // a faixa colorida
          const luz = dx + dy < 0 ? 1.05 : 0.88, raio = (Math.floor((ang + Math.PI) / (Math.PI / 8)) & 1) ? 1 : 0.95;
          return [222 * luz * raio, 210 * luz * raio, 186 * luz * raio];
        } };
      }
      if (tipo === 'cabana') {
        const sape = ROOF.sape;
        return { m, cor: (xx, yy) => {
          const dx = xx + 0.5 - X, dy = yy + 0.5 - Y, d = Math.hypot(dx, dy);
          if (d < R * 0.16) return sape[3];
          const camada = Math.floor(d / 2.2) & 1, luz = dx + dy < 0 ? 1.06 : 0.86, c = camada ? sape[2] : sape[1];
          return hp(xx, yy, 205) < 0.12 ? sape[0] : [c[0] * luz, c[1] * luz, c[2] * luz];
        } };
      }
      // a tenda (o padrão): o couro em gomos e as varas no meio
      const n = 8;
      return { m, contorno: [52, 34, 20], cor: (xx, yy) => {
        const dx = xx + 0.5 - X, dy = yy + 0.5 - Y, d = Math.hypot(dx, dy), ang = Math.atan2(dy, dx) + Math.PI;
        if (d < R * 0.18) return hp(xx, yy, 207) < 0.5 ? [70, 50, 30] : [96, 70, 42];                    // as pontas das varas
        const gomo = Math.floor(ang / (Math.PI * 2) * n), meio = Math.abs(ang / (Math.PI * 2) * n - gomo - 0.5);
        if (meio > 0.44) return [92, 64, 38];                                                               // a costura
        const luz = Math.cos(ang - Math.PI * 1.25) * 0.12 + 1, c = gomo & 1 ? [196, 160, 112] : [178, 140, 94];
        return [c[0] * luz, c[1] * luz, c[2] * luz];
      } };
    }
    function muralha(o) {
      const [, w, fech, flat, gaps] = o, pts = []; for (let i = 0; i + 1 < flat.length; i += 2) pts.push([P8(flat[i]), P8(flat[i + 1])]);
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), hw = P8(w) / 2 + 2;
      const m = linha(caixa(Math.min(...xs) - hw, Math.min(...ys) - hw, Math.max(...xs) + hw, Math.max(...ys) + hw, PW, PH), pts, P8(w), !!fech);
      if (!m) return { m };
      for (const [gx, gy, gr] of gaps || []) circ(m, P8(gx), P8(gy), P8(gr), 0);
      const anda = linha(caixa(m.x0, m.y0, m.x0 + m.w, m.y0 + m.h, PW, PH), pts, Math.max(2.4, P8(w) * 0.4), !!fech);
      return { m, cor: (x, y, i, j) => (borda(m, i, j) ? ameia(x, y) : anda && dentro(anda, x, y) ? PAL.K1 : muroCor(x, y)) };
    }
    /* (lote 464) AS PEÇAS DOS FORTES, com altura: o topo sobe na tela e a face da frente aparece embaixo dele (a mesma luz do resto).
       · ['mf', largura, fechada, [x, y, …], [[x, y, raio] dos portões], altura, estilo] a muralha, com o caminho da ronda em cima;
       · ['tf', x, y, raio, forma, altura, estilo, telhado, ângulo] a torre: 'r' redonda, 'q' quadrada, 'o' oitavada, 't' em trevo,
         'g' em gota (a quina contra o inimigo), 'l' em losango, 'm' meia-lua aberta para dentro;
       · ['fac', x0, y0, x1, y1, estilo, meia largura do portão, cor da marca] a fachada talhada na rocha, com o portão;
       · ['run', x, y, raio, cor, desenho] o círculo de runas no chão; ['fal', x0, y0, x1, y1, 'L'|'a'] a queda de lava ou de água;
       · ['pal', larg, [x, y, …], [[x, y, raio]], altura] a paliçada de estacas; ['disco', x, y, raio, cor] a marca que flutua. */
    const FPAL = {      // [junta, face escura, face, face clara, topo, ameia, faixa]
      coroa: ['#4a4c58', '#6d7080', '#878b9b', '#a3a7b5', '#8f93a1', '#c6cad4', '#2f5f9e'], anao: ['#24262e', '#3d404b', '#535763', '#6d727e', '#5a5e69', '#8f949f', '#c9862f'],
      ruina: ['#4c463a', '#6f6857', '#8b8370', '#a89f89', '#958d79', '#c0b8a0', '#6f8a4a'], sal: ['#8e8e96', '#bcbdc4', '#d9dadd', '#eeeff0', '#dcdde0', '#ffffff', '#b3202a'],
      orc: ['#2e2018', '#523a28', '#6e5036', '#8e6b48', '#7c5c3e', '#d9cba6', '#b8351f'], kitsune: ['#8f8a86', '#d2ccc4', '#e9e4dc', '#f6f3ee', '#4a4f5e', '#6a7184', '#a3222e'],
      areia: ['#7a5f3c', '#a98755', '#c4a16b', '#dcbd86', '#cba972', '#ecd5a4', '#2f7a86'], vampiro: ['#1d1b26', '#343044', '#474259', '#5f5976', '#4c4760', '#7f789a', '#8c1730'], madeira: ['#3a2616', '#5b3c22', '#7a5230', '#98693f', '#8a5e38', '#b98753', '#8c1f1f'],
      // (lote 465) os outros povos
      silk: ['#3a4256', '#66728c', '#8794ae', '#a9b5cb', '#919db6', '#d3dcec', '#7a4fc0'], antro: ['#2c2a1a', '#4a4228', '#655a36', '#837648', '#736640', '#9c9058', '#4f8a3c'], kobold: ['#3c3416', '#5e5224', '#7e6e32', '#9c8a44', '#8a7a3a', '#bcab5c', '#c7b62e'],
      konaito: ['#5e3420', '#8a5030', '#a86842', '#c4865a', '#b27650', '#dca678', '#3b2a5e'], mercador: ['#5a4a42', '#8a6f5e', '#a98a74', '#c6a78c', '#b4957c', '#e2cdb4', '#2f7a86'], ordens: ['#2c3036', '#4a5058', '#646b74', '#808892', '#6d747e', '#a9b0b8', '#8a2c26'] };
    const LOG = new Set(['madeira', 'orc', 'antro', 'kobold']);      // (feitos de troncos)
    const fpal = {}; const FP = e => fpal[e] || (fpal[e] = (FPAL[e] || FPAL.coroa).map(hx));
    // a máscara do topo ganha a face de fh pontos por baixo → { m, dep } (dep: 0 no topo, 1… na face)
    function comFace(t, fh) {
      if (!t) return null; const y1 = Math.min(PH, t.y0 + t.h + fh), m = caixa(t.x0, t.y0, t.x0 + t.w, y1, PW, PH); if (!m) return null; const dep = new Uint8Array(m.w * m.h);
      for (let i = 0; i < m.w; i++) { let d = -1; for (let j = 0; j < m.h; j++) { const k = j * m.w + i, x = m.x0 + i, y = m.y0 + j; if (dentro(t, x, y)) { m.d[k] = 1; d = 0; } else if (d >= 0 && d < fh) { d++; m.d[k] = 1; dep[k] = d; } else d = -1; } }
      return { m, dep };
    }
    const vezes = (c, f) => [Math.min(255, c[0] * f), Math.min(255, c[1] * f), Math.min(255, c[2] * f)];
    // a pedra da face: as fiadas desencontradas, a faixa da cor do povo, as seteiras e a sombra no pé
    function faceF(P, est, x, y, d, fh, sd) {
      const U = S / 8, fi = Math.max(2, Math.round(3 * U)), bl = Math.max(4, Math.round(6 * U)), l = Math.floor((d - 1) / fi), X = x + (l % 2) * (bl >> 1), h = 0.93 + 0.13 * h32(Math.floor(X / bl), l + sd, 611), t = d / fh;
      if (d === fh) return [30, 28, 32]; if (d === 1) return vezes(P[0], 0.8);
      if (LOG.has(est)) { if (est !== 'madeira' && fh > 6 * U && Math.abs(d - fh * 0.42) < 1.1 * U) return vezes(P[6], ((x + d) & 3) === 0 ? 1.2 : 0.95); if (est === 'antro' && vnoise(x, y, 5, 613) > 0.62) return hp(x, y, 615) < 0.5 ? [70, 104, 48] : [94, 134, 62]; const k = x % Math.max(3, Math.round(3 * U)); return vezes(k === 0 ? P[0] : k === 1 ? P[3] : P[2], (1.05 - 0.4 * t) * h); }
      if (fh > 7 * U && d > 1.5 * U && d <= 3 * U && est !== 'ruina') return vezes(P[6], ((x + d) & 3) === 0 ? 1.25 : 1);
      if (fh > 8 * U && d > 4 * U && d < 7.4 * U && (x + sd * 7) % Math.round(14 * U) < Math.max(1, U)) return [18, 16, 22];
      if ((d - 1) % fi === 0 || X % bl === 0) return vezes(P[0], 1.05 - 0.25 * t);
      if (est === 'ruina' && vnoise(x, y, 5, 613) > 0.62) return hp(x, y, 615) < 0.5 ? [86, 112, 58] : [104, 130, 70];
      return vezes(t < 0.3 ? P[3] : t < 0.7 ? P[2] : P[1], h);
    }
    function muroF(o) {
      const [, w, fech, flat, gaps, alt, est] = o, P = FP(est), fh = Math.max(2, Math.round(P8(alt || 1))), pts = []; for (let i = 0; i + 1 < flat.length; i += 2) pts.push([P8(flat[i]), P8(flat[i + 1]) - fh]);
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), hw = P8(w) / 2 + 2, t = linha(caixa(Math.min(...xs) - hw, Math.min(...ys) - hw, Math.max(...xs) + hw, Math.max(...ys) + hw, PW, PH), pts, P8(w), !!fech); if (!t) return { m: null };
      for (const [gx, gy, gr] of gaps || []) circ(t, P8(gx), P8(gy) - fh, P8(gr), 0);
      const anda = linha(caixa(t.x0, t.y0, t.x0 + t.w, t.y0 + t.h, PW, PH), pts, Math.max(3, P8(w) - Math.max(4, P8(0.5))), !!fech), r = comFace(t, fh); if (!r) return { m: null }; const U = S / 8, am = Math.max(2, Math.round(3 * U)), tj = est === 'kitsune';
      return { m: r.m, contorno: null, cor: (x, y, i, j) => {
        const d = r.dep[j * r.m.w + i]; if (d) return faceF(P, est, x, y, d, fh, 3);
        if (tj) return anda && dentro(anda, x, y) ? vezes(P[4], ((x + y) % Math.round(3 * U)) ? 1 : 0.75) : vezes(P[5], 0.9);
        if (LOG.has(est) && anda && dentro(anda, x, y)) return vezes(P[4], (x + y) % Math.max(3, Math.round(3 * U)) === 0 ? 0.72 : 0.92 + 0.14 * h32((x + OX) >> 1, (y + OY) >> 1, 641)); if (anda && dentro(anda, x, y)) { const g = pedra(x, y, 5, 4, [P[2], P[4], P[3]], P[0], 21, true); if (est === 'ruina' && vnoise(x, y, 6, 617) > 0.66) return [92, 118, 62]; return vezes(g, 0.86); }
        const borda = !dentro(t, x - 1, y) || !dentro(t, x + 1, y) || !dentro(t, x, y - 1) || !dentro(t, x, y + 1); if (borda) return vezes(P[0], 0.75);
        return ((Math.floor(x / am) + Math.floor(y / am)) & 1) ? P[5] : vezes(P[1], 0.8);
      } };
    }
    function formaF(f, dx, dy, R, a) {      // a distância até a beira, em partes do raio (menos que 1: dentro)
      const c = Math.cos(a || 0), s = Math.sin(a || 0), x = dx * c + dy * s, y = -dx * s + dy * c, d = Math.hypot(x, y) / R;
      if (f === 'q') return Math.max(Math.abs(x), Math.abs(y)) / R; if (f === 'l') return (Math.abs(x) + Math.abs(y)) / (R * 1.25);
      if (f === 'o') return Math.max(Math.abs(x), Math.abs(y), (Math.abs(x) + Math.abs(y)) * 0.7071) / (R * 0.96);
      if (f === 't') return Math.min(...[0, 1, 2, 3].map(k => Math.hypot(x - Math.cos(k * 1.5708 + 0.7854) * R * 0.46, y - Math.sin(k * 1.5708 + 0.7854) * R * 0.46) / (R * 0.58)), Math.max(Math.abs(x), Math.abs(y)) / (R * 0.5));
      if (f === 'g') return x > 0 ? Math.max(Math.abs(y) / R + (x / R) * 0.62, x / (R * 1.6)) : d; if (f === 'm') return x < -R * 0.15 ? 2 : d; return d;
    }
    function torreF(o) {
      const [, x, y, r, fm, alt, est, tel, ang] = o, P = FP(est), fh = Math.max(2, Math.round(P8(alt || 2))), X = P8(x), Y = P8(y) - fh, R = P8(r), a = (ang || 0) * Math.PI / 180, M = R * 1.7 + 2, t = caixa(X - M, Y - M, X + M, Y + M, PW, PH); if (!t) return { m: null };
      const F = (xx, yy) => formaF(fm, xx + 0.5 - X, yy + 0.5 - Y, R, a); for (let j = 0; j < t.h; j++) for (let i = 0; i < t.w; i++) if (F(t.x0 + i, t.y0 + j) <= 1) t.d[j * t.w + i] = 1;
      const q = comFace(t, fh); if (!q) return { m: null }; const U = S / 8, am = Math.max(2, Math.round(3 * U)), pal = tel && ROOF[tel], ld = fm === 'r' || fm === 'g' || fm === 't' ? 12 : fm === 'o' ? 8 : 4, sd = Math.round(x * 3 + y);
      return { m: q.m, contorno: null, cor: (xx, yy, i, j) => {
        const d = q.dep[j * q.m.w + i], dx = xx + 0.5 - X, dy = yy + 0.5 - Y;
        if (d) { const cv = fm === 'q' || fm === 'l' ? 1 : Math.max(0.55, 1.06 - 0.42 * Math.pow(clamp(dx / R, -0.4, 1), 2) - (dx > 0 ? 0.12 * dx / R : 0)); return vezes(faceF(P, est, xx, yy, d, fh, sd), cv); }      // (a face redonda escurece para os lados)
        const k = F(xx, yy), e = 1 - 1.4 / R; if (k > e) return vezes(P[0], 0.7);
        if (tel === 'cruz') {      // (lote 465) o telhado branco da Ordem, com a cruz vermelha de pontas largas
          const u = Math.abs(dx), v = Math.abs(dy), a1 = Math.max(u, v), b1 = Math.min(u, v); if (a1 < R * 0.72 && b1 < R * (0.09 + 0.2 * Math.pow(a1 / (R * 0.72), 2))) return vezes(P[6], dx + dy < 0 ? 1.1 : 0.9); if (Math.abs(k - 0.84) < 0.03) return [201, 162, 60]; return vezes(P[3], (dx + dy < 0 ? 1.02 : 0.9) * (Math.floor(Math.hypot(dx, dy)) % Math.max(2, Math.round(4 * U)) === 0 ? 0.94 : 1));
        }
        if (pal) {      // o telhado em gomos, com a ponta clara e as fileiras de telha
          const g = Math.atan2(dy, dx) + Math.PI, s = Math.floor(g / (6.2832 / ld)), luz = Math.cos((s + 0.5) * 6.2832 / ld - Math.PI + 2.36), dd = Math.hypot(dx, dy), q2 = (g / (6.2832 / ld)) % 1; if (dd < 1.6 * U) return [236, 206, 120];
          const c = pal[luz > 0.55 ? 3 : luz > 0 ? 2 : luz > -0.55 ? 1 : 0]; return vezes(c, (q2 < 0.06 && dd > 3 * U ? 0.8 : 1) * (Math.floor(dd) % Math.max(2, Math.round(3 * U)) === 0 ? 0.84 : 1));
        }
        const bei = 1 - Math.max(3.4 * U, 3) / R; if (k > bei) return ((Math.floor((Math.atan2(dy, dx) + 4) * R / am)) & 1) ? P[5] : vezes(P[1], 0.75);
        if (k > bei - 1.2 / R) return vezes(P[0], 0.8);
        if (R > 9 * U && Math.abs(dx) < 2.6 * U && Math.abs(dy + R * 0.12) < 2.6 * U) return Math.max(Math.abs(dx), Math.abs(dy + R * 0.12)) > 1.7 * U ? [84, 56, 32] : [138, 96, 54];      // o alçapão
        if (est === 'ruina' && vnoise(xx, yy, 5, 619) > 0.62) return [92, 118, 62]; return vezes(pedra(xx, yy, 5, 4, [P[2], P[4], P[3]], P[0], 23 + sd, true), 0.88);
      } };
    }
    function fachadaF(o) {
      const [, x0, y0, x1, y1, est, gw, marca] = o, P = FP(est), m = caixa(P8(x0), P8(y0), P8(x1), P8(y1), PW, PH); if (!m) return { m }; const U = S / 8, cx = P8((x0 + x1) / 2), G = P8(gw || 1.5), H = m.h, cm = hx(marca || '#ffb24a');
      m.d.fill(1); const L = m.w / 2; for (let j = 0; j < H; j++) for (let i = 0; i < m.w; i++) { const dx = Math.abs(m.x0 + i + 0.5 - cx), alto = H * (1 - Math.min(1, dx / L) * 0.42) + (Math.floor(dx / (P8(1.1))) % 2 ? 0 : 2 * U); if (H - j > alto) m.d[j * m.w + i] = 0; }      // o alto em degraus, mais alto no meio
      return { m, contorno: vezes(P[0], 0.6), cor: (x, y, i, j) => {
        const dx = x + 0.5 - cx, ad = Math.abs(dx), b = H - j, arco = G + 3.5 * U, topo = H * 0.62;      // b: a altura desde o chão
        const noArco = ad < G && b < topo * (1 - 0.32 * Math.pow(ad / G, 2)), moldura = ad < arco && b < (topo + 3.5 * U) * (1 - 0.3 * Math.pow(ad / arco, 2));
        if (noArco) { if (b > topo * 0.62 && (Math.floor(ad / (2 * U)) % 2 === 0 || Math.floor(b / (2.4 * U)) % 2 === 0)) return [92, 94, 104]; return b < 2 * U ? [58, 50, 46] : [22, 17, 18]; }      // a boca do salão, com a grade levantada
        if (moldura) { const g = Math.floor((Math.atan2(b, dx) + 9) * 5); return Math.abs(ad - arco) < 1.2 * U ? vezes(P[0], 0.8) : g % 2 ? P[6] : vezes(P[6], 0.78); }
        if (ad > arco + 4 * U && ad < arco + 11 * U) {      // o guardião de pedra, em pé num pedestal
          const u = ad - arco - 7.5 * U, v = b / (H * 0.6); if (v < 0.16) return Math.abs(u) < 3.4 * U ? P[3] : P[1]; const larg = v < 0.62 ? 2.6 : v < 0.74 ? 3 : v < 1 ? 1.7 : 0; if (Math.abs(u) < larg * U) { if (v > 0.8 && v < 0.88 && Math.abs(Math.abs(u) - 0.8 * U) < 0.5 * U) return cm; return u * Math.sign(dx) < -0.6 * U ? P[5] : u * Math.sign(dx) < 1 * U ? P[4] : P[1]; } return vezes(P[0], 0.85);
        }
        const pil = P8(1.7), pr = (ad - arco - 12 * U) % pil; if (ad > arco + 11 * U && pr >= 0 && pr < 3 * U) return pr < U ? P[5] : pr < 2 * U ? P[3] : P[1];
        const alto = H * (1 - Math.min(1, ad / L) * 0.42); if (b > alto - 3 * U) return P[5]; if (b > alto - 4.2 * U) return P[0]; if (b > alto - 6 * U) return ((x >> 1) + (b >> 1)) % 3 === 0 ? cm : P[6];
        if (ad > arco + 11 * U && b > H * 0.24 && b < H * 0.42 && pr > 6 * U && pr < 8.4 * U) return [250, 190, 92];      // as janelas acesas
        return faceF(P, est, x, y, Math.max(2, H - Math.round(b * 0.98)), H + 6, 5);
      } };
    }
    function runasF(o) {
      const [, x, y, r, cor, des] = o, X = P8(x), Y = P8(y), R = P8(r), U = S / 8, C1 = hx(cor || '#ffb24a'), m = circ(caixa(X - R - 1, Y - R - 1, X + R + 2, Y + R + 2, PW, PH), X, Y, R); if (!m) return { m }; const n = des || 6;
      const em = (xx, yy) => { const dx = xx + 0.5 - X, dy = yy + 0.5 - Y, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx); if (Math.abs(d - R * 0.95) < U * 0.8 || Math.abs(d - R * 0.72) < U * 0.6 || Math.abs(d - R * 0.3) < U * 0.6) return 1;
        if (d > R * 0.76 && d < R * 0.91) { const g = Math.floor((a + 3.1416) / 6.2832 * n * 4), u = ((a + 3.1416) / 6.2832 * n * 4) % 1, v = (d / R - 0.76) / 0.15; return h32(g, Math.floor(u * 3) + Math.floor(v * 3) * 5, 623) < 0.5 && u > 0.15 && u < 0.85 ? 2 : 0; }
        if (d < R * 0.72 && d > R * 0.3) for (let k = 0; k < n; k++) { const b = k / n * 6.2832 - 1.5708, c = b + 6.2832 * 2 / n, ax = Math.cos(b) * R * 0.72, ay = Math.sin(b) * R * 0.72, bx = Math.cos(c) * R * 0.72, by2 = Math.sin(c) * R * 0.72, L = Math.hypot(bx - ax, by2 - ay) || 1; if (Math.abs((dx - ax) * (by2 - ay) - (dy - ay) * (bx - ax)) / L < U * 0.55) return 1; } return 0; };
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) if (m.d[j * m.w + i] && !em(m.x0 + i, m.y0 + j)) m.d[j * m.w + i] = 0;
      return { m, contorno: null, cor: (xx, yy) => (em(xx, yy) === 2 ? vezes(C1, 1.35) : hp(xx, yy, 625) < 0.2 ? vezes(C1, 1.3) : C1) };
    }
    function quedaF(o) {
      const [, x0, y0, x1, y1, k] = o, m = caixa(P8(x0), P8(y0), P8(x1), P8(y1), PW, PH); if (!m) return { m }; m.d.fill(1); const lv = k === 'L', c = (lv ? ['#8c2410', '#d4461a', '#ff8a2a', '#ffd86a'] : ['#2f5f8a', '#4a86b4', '#8cc0de', '#eef8ff']).map(hx), U = S / 8;
      return { m, contorno: null, cor: (x, y, i, j) => { if (i < U || i >= m.w - U) return c[0]; if (j >= m.h - 2 * U) return (x + y) & 1 ? c[3] : c[2]; const n = vnoise(x * 2.4, y * 0.45, 5, 627); return n > 0.7 ? c[3] : n > 0.48 ? c[2] : n > 0.25 ? c[1] : c[0]; } };
    }
    function palicadaF(o) {
      const [, w, flat, gaps, alt] = o, P = FP('madeira'), fh = Math.max(2, Math.round(P8(alt || 0.8))), pts = []; for (let i = 0; i + 1 < flat.length; i += 2) pts.push([P8(flat[i]), P8(flat[i + 1]) - fh]);
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), hw = P8(w) / 2 + 2, t = linha(caixa(Math.min(...xs) - hw, Math.min(...ys) - hw, Math.max(...xs) + hw, Math.max(...ys) + hw, PW, PH), pts, P8(w), false); if (!t) return { m: null };
      for (const [gx, gy, gr] of gaps || []) circ(t, P8(gx), P8(gy) - fh, P8(gr), 0); const U = S / 8, e = Math.max(3, Math.round(3.4 * U));
      for (let i = 0; i < t.w; i++) { const k = (t.x0 + i) % e, falta = Math.abs(k - (e - 1) / 2) > e * 0.28 ? Math.round(1.6 * U) : 0; if (falta) for (let j = 0, n = 0; j < t.h && n < falta; j++) if (t.d[j * t.w + i]) { t.d[j * t.w + i] = 0; n++; } }      // as pontas
      const q = comFace(t, fh); if (!q) return { m: null };
      return { m: q.m, contorno: [36, 22, 12], cor: (x, y, i, j) => { const d = q.dep[j * q.m.w + i], k = x % e, v = 0.88 + 0.22 * h32(Math.floor(x / e), Math.floor(y / P8(2)), 629); if (!d) return vezes(k === 0 ? P[1] : k < e / 2 ? P[5] : P[4], v); if (Math.abs(d - fh * 0.45) < U * 0.8) return [92, 78, 58]; return vezes(k === 0 ? P[0] : k < e / 2 ? P[3] : P[2], v * (1.02 - 0.35 * d / fh)); } };
    }
    /* (lote 465) ['pag', x, y, raio, altura, telhado, andares] o pagode: telhados quadrados empilhados, cada um menor e mais alto, com a parede branca
       e as colunas vermelhas aparecendo embaixo de cada um; ['chi', x, y, raio, altura, estilo, lado] a torre em chifre, com os anéis;
       ['arc', x0, y0, x1, y1, estilo, arcos] os arcos da ponte, embaixo dela. */
    function pagodeF(o) {
      const [, x, y, r, alt, tel, nA] = o, X = P8(x), Y = P8(y), R = P8(r), n = nA || 3, ha = P8(alt || 3) / n, U = S / 8, T = ROOF[tel] || ROOF.ardosia, m = caixa(X - R * 1.3 - 2, Y - ha * n - R * 1.2 - 2, X + R * 1.3 + 2, Y + R + 2, PW, PH); if (!m) return { m };
      const N = new Uint8Array(m.w * m.h), sub = new Uint8Array(m.w * m.h);      // N: o andar (de 1 em diante); sub: 1 telhado, 2 parede
      for (let k = 0; k < n; k++) { const q = R * (1 - 0.23 * k), cy = Y - ha * (k + 1), pz = q * 0.78; for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) { const dx = m.x0 + i + 0.5 - X, dy = m.y0 + j + 0.5 - cy, a = Math.abs(dx), b = Math.abs(dy), aba = q * (1.02 + 0.2 * Math.pow(Math.min(a, b) / q, 3)), c = j * m.w + i; if (dy > 0 && dy < q * 0.8 + ha && a < pz && dy > q * 0.6) { N[c] = k + 1; sub[c] = 2; m.d[c] = 1; } if (Math.max(a, b) < aba) { N[c] = k + 1; sub[c] = 1; m.d[c] = 1; } } }
      return { m, contorno: vezes(T[0], 0.55), cor: (xx, yy, i, j) => {
        const c = j * m.w + i, k = N[c] - 1, q = R * (1 - 0.23 * k), dx = xx + 0.5 - X, dy = yy + 0.5 - (Y - ha * (k + 1)), a = Math.abs(dx), b = Math.abs(dy);
        if (sub[c] === 2) { const p = Math.max(4, Math.round(q * 0.52)), v = (Math.floor(a + p / 2)) % p; return dy < q + 1.5 * U ? [70, 60, 60] : v < 1.5 * U ? [168, 44, 40] : v > p * 0.4 && v < p * 0.75 && dy > q + 2.4 * U ? [255, 214, 130] : [232, 226, 214]; }
        if (k === n - 1 && Math.max(a, b) < 1.8 * U) return [240, 206, 110]; if (Math.max(a, b) > q * 0.97) return a > q * 1.08 && b > q * 1.08 ? [226, 180, 84] : vezes(T[0], 0.8); if (Math.abs(a - b) < 1.1 * U) return T[3];
        const lado = b > a ? (dy < 0 ? 2 : 1) : dx < 0 ? 2 : 0, l = b > a ? b : a, w2 = b > a ? xx : yy; return vezes(T[lado], (Math.floor(l) % Math.max(3, Math.round(3 * U)) === 0 ? 0.8 : 1) * (w2 % Math.max(2, Math.round(2 * U)) === 0 ? 0.92 : 1.05));
      } };
    }
    function chifreF(o) {
      const [, x, y, r, alt, est, ld] = o, P = FP(est || 'konaito'), X = P8(x), Y = P8(y), R = P8(r), H = P8(alt || 4), U = S / 8, L = ld < 0 ? -1 : 1, m = caixa(X - R * 2.3, Y - H - R * 1.4, X + R * 2.3, Y + R + 2, PW, PH); if (!m) return { m };
      const z = new Uint8Array(m.w * m.h), lz = new Int8Array(m.w * m.h), np = Math.ceil(H / 0.8); for (let k = 0; k <= np; k++) { const t = k / np, cx = X + L * R * 1.5 * Math.pow(t, 2.4), cy = Y - H * t, q = Math.max(0.8, R * (1 - 0.93 * Math.pow(t, 1.25))); for (let j = Math.max(0, Math.floor(cy - q - m.y0)); j <= Math.min(m.h - 1, cy + q - m.y0); j++) for (let i = Math.max(0, Math.floor(cx - q - m.x0)); i <= Math.min(m.w - 1, cx + q - m.x0); i++) { const dx = m.x0 + i + 0.5 - cx, dy = m.y0 + j + 0.5 - cy; if (dx * dx + dy * dy <= q * q) { const c = j * m.w + i; m.d[c] = 1; z[c] = Math.round(t * 250) + 1; lz[c] = Math.round(dx / q * 100); } } }
      const anel = Math.max(10, Math.round(250 / Math.max(5, alt * 2.4)));
      return { m, contorno: vezes(P[0], 0.6), cor: (xx, yy, i, j) => { const c = j * m.w + i, v = lz[c] / 100, t = z[c], b = t % anel, f = t > 228 ? P[6] : b < anel * 0.16 ? P[0] : v < -0.45 ? P[5] : v < 0.1 ? P[3] : v < 0.6 ? P[2] : P[1]; if (t > 26 && t < 46 && Math.abs(v) < 0.2) return [26, 16, 20]; return vezes(f, 0.93 + 0.13 * hp(xx, yy, 643)); } };
    }
    function arcosF(o) {
      const [, x0, y0, x1, y1, est, nA] = o, P = FP(est), m = caixa(P8(x0), P8(y0), P8(x1), P8(y1), PW, PH); if (!m) return { m }; const n = Math.max(1, nA || 3), v = m.w / n, U = S / 8, H = m.h;
      const boca = (i, j) => { const u = Math.abs(((i % v) + v) % v - v / 2) / (v * 0.36), b = (H - j) / H; return u < 1 && b < 0.8 * Math.sqrt(1 - u * u); }; for (let j = 0; j < H; j++) for (let i = 0; i < m.w; i++) if (!boca(i, j)) m.d[j * m.w + i] = 1; else if (j < H * 0.5) m.d[j * m.w + i] = 2;
      return { m, contorno: null, cor: (x, y, i, j) => (m.d[j * m.w + i] === 2 ? [20, 20, 30] : boca(i, j + Math.round(1.6 * U)) || boca(i + Math.round(1.4 * U), j) || boca(i - Math.round(1.4 * U), j) ? P[5] : faceF(P, est, x, y, j + 1, H + 2, 5)) };
    }
    // a marca que flutua por cima do forte: um disco partido, com o brilho e a sombra embaixo
    function discoF(o) {
      const [, x, y, r, cor] = o, X = P8(x), Y = P8(y), R = P8(r), U = S / 8, C1 = hx(cor || '#bfe6ff'), m = circ(caixa(X - R - 1, Y - R - 1, X + R + 2, Y + R + 2, PW, PH), X, Y, R); if (!m) return { m };
      const fen = (dx, dy) => { const u = dx * 0.8 + dy * 0.6, v = -dx * 0.6 + dy * 0.8 + (Math.abs(((u / (5 * U)) % 2 + 2) % 2 - 1) - 0.5) * 4 * U - R * 0.12; return Math.abs(v) < 1.3 * U || (u > R * 0.2 && Math.abs(v - (u - R * 0.2) * 0.8) < 1.1 * U); }, crat = (dx, dy) => [[-0.4, -0.34, 0.2], [0.3, -0.5, 0.13], [-0.2, 0.5, 0.16], [0.52, 0.12, 0.11], [0.02, -0.12, 0.1]].some(c => Math.hypot(dx - c[0] * R, dy - c[1] * R) < c[2] * R);
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) { const dx = m.x0 + i + 0.5 - X, dy = m.y0 + j + 0.5 - Y; if (fen(dx, dy)) m.d[j * m.w + i] = 0; }
      return { m, contorno: vezes(C1, 0.45), cor: (xx, yy) => { const dx = xx + 0.5 - X, dy = yy + 0.5 - Y, d = Math.hypot(dx, dy); const luz = 1.12 - 0.22 * (dx + dy) / R; if (d > R * 0.9) return vezes(C1, 0.78); return vezes(C1, crat(dx, dy) ? luz * 0.78 : luz + 0.05 * h32(xx >> 1, yy >> 1, 631)); } };
    }
    // (lote 390) a escada escavada na rocha (ou a rampa): degraus de pedra, com as laterais escuras. o[5]: 'h' (degraus
    // deitados, sobe para o norte ou o sul) ou 'v'; o[6]: 'rampa' (lisa, de terra batida)
    /* (lote 422) a escada com profundidade: cada degrau com o piso (claro, mais claro quanto mais alto) e o espelho (a
       frente escura, à vista quando a escada sobe para o norte), a luz na borda de cima e a sombra no pé; o desgaste no
       meio dos degraus, as lascas e o musgo nos cantos. A rampa de terra: o declive em tons e os sulcos das rodas.
       o[5] 'h' (sobe para o norte ou o sul) ou 'v' (para o oeste ou o leste); o[6] 'rampa'; o[7] o lado alto: 'n', 's',
       'o' ou 'l' (sem ele, sai da altura do chão) */
    let altEsc;
    function escada(o) {
      const [, x0, y0, x1, y1, dir, tipo] = o, m = caixa(P8(Math.min(x0, x1)), P8(Math.min(y0, y1)), P8(Math.max(x0, x1)), P8(Math.max(y0, y1)), PW, PH); if (!m) return { m };
      m.d.fill(1);
      const deitado = dir ? dir === 'h' : m.w >= m.h ? false : true, rampa = tipo === 'rampa';
      let alto = o[7];
      if (!'nsol'.includes(alto || 'x')) {
        if (altEsc === undefined) altEsc = px.alt ? altDe(px) : null;
        alto = deitado ? 'n' : 'o';
        if (altEsc) {
          const q = px.q || 2, Wq = px.W * q, Hq = px.H * q, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, em = (x, y) => altEsc[Math.max(0, Math.min(Hq - 1, Math.floor(y * q))) * Wq + Math.max(0, Math.min(Wq - 1, Math.floor(x * q)))];
          if (deitado) alto = em(cx, Math.min(y0, y1) - 0.3) >= em(cx, Math.max(y0, y1) + 0.3) ? 'n' : 's';
          else alto = em(Math.min(x0, x1) - 0.3, cy) >= em(Math.max(x0, x1) + 0.3, cy) ? 'o' : 'l';
        }
      }
      const U = S / 8, Ld = deitado ? m.h : m.w, Lw = deitado ? m.w : m.h, passo = Math.max(3, Math.round(3 * U)), esp = Math.max(1, Math.round(U));
      const vista = alto === 'n';      // o espelho só aparece quando o degrau olha para o sul (a câmera)
      return { m, contorno: [40, 34, 30], cor: (x, y, i, j) => {
        const a = deitado ? j : i, b = deitado ? i : j;               // a: ao longo da subida; b: de um lado ao outro
        const up = (alto === 'n' || alto === 'o') ? 1 - a / Math.max(1, Ld - 1) : a / Math.max(1, Ld - 1);      // 1 no alto, 0 no pé
        const borda = b < 1 || b >= Lw - 1, meio = Math.abs(b - Lw / 2) < Lw * 0.22;
        if (rampa) {
          const sulco = Math.abs(b - Lw * 0.3) < 0.8 * U || Math.abs(b - Lw * 0.7) < 0.8 * U, n = 0.88 + 0.12 * hp(x, y, 161), f = (0.74 + 0.32 * up) * n;
          if (borda) return [96 * f, 72 * f, 48 * f];
          return sulco ? [118 * f, 90 * f, 60 * f] : [160 * f, 128 * f, 90 * f];
        }
        // a posição dentro do degrau: 0 na quina (a beira do degrau, do lado de baixo), passo − 1 no fundo (junto do de cima)
        const k = (alto === 'n' || alto === 'o') ? (passo - 1) - (a % passo) : (Ld - 1 - a) % passo;
        const f = 0.62 + 0.44 * up;
        if (borda) return [64 * f, 58 * f, 54 * f];
        if (up > 0.985) return [214, 206, 194];                                                        // a luz na borda de cima
        if (up < 0.03) return [40, 36, 34];                                                            // a sombra no pé
        if (vista && k < esp + 1) return [86 * f, 78 * f, 72 * f];                                     // o espelho (a frente do degrau, à vista)
        if (k === (vista ? esp + 1 : 0)) return [222 * f, 214 * f, 200 * f];                           // a quina clara do degrau
        if (!vista && k === 1) return [84 * f, 78 * f, 72 * f];                                        // a sombra logo atrás da quina
        const h = hp(x, y, 163);
        if (h < 0.012) return [96 * f, 90 * f, 84 * f];                                                // a lasca
        if ((b < 2 || b >= Lw - 2) && up < 0.5 && h > 0.88) return [72, 104, 58];                      // o musgo nos cantos de baixo
        const fundo = 1 - 0.1 * (k / passo);                                                           // o piso escurece para o fundo
        const g = (meio ? 1.06 : 0.94 + 0.06 * h) * fundo;                                             // o meio do degrau, gasto e mais liso
        return [176 * f * g, 168 * f * g, 156 * f * g];
      } };
    }
    /* (lote 428) a ponte de verdade: ['B', ax, ay, bx, by, 'madeira'|'pedra', largura], do meio de uma ponta ao meio da outra,
       em qualquer ângulo. As tábuas atravessadas, as vigas dos lados, o corrimão com os postes e a beira reta (antes era só
       uma mancha de assoalho, com a beira comida). */
    function ponteReta(o) {
      const [, x0, y0, x1, y1, mat, larg] = o, r = segMask(x0, y0, x1, y1, P8(larg) / 2); if (!r) return { m: null };
      const U = S / 8, hw = P8(larg) / 2, rail = Math.max(1.5, 2 * U), pd = mat === 'pedra', tab = Math.max(3, Math.round(3 * U)), posto = Math.max(8, Math.round(r.L / Math.max(2, Math.round(r.L / (S * 1.4)))));
      return { m: r.m, contorno: pd ? [38, 36, 40] : [34, 22, 14], cor: (xx, yy) => {
        const [t, n] = r.st(xx, yy), an = Math.abs(n), T = t + 0.5;
        if (an > hw - rail - 0.5) {      // o corrimão (e os postes, nas pontas e a cada pedaço)
          const f = n < 0 ? 1.08 : 0.86, dp = Math.abs(((T + posto / 2) % posto) - posto / 2);
          if (pd) return dp < 1.2 * U ? [150 * f, 148 * f, 154 * f] : [116 * f, 114 * f, 122 * f];
          return dp < 1.2 * U ? [168 * f, 126 * f, 78 * f] : [112 * f, 76 * f, 46 * f];
        }
        if (an > hw - rail - 1.5 - U * 0.5) return pd ? [66, 64, 70] : [58, 38, 24];      // a sombra do corrimão
        if (pd) { const fi = Math.floor(T / (3 * U)), jt = Math.floor(T) % Math.round(3 * U) === 0 || Math.floor(n + 400 + (fi % 2) * 3 * U) % Math.round(6 * U) === 0, h = 0.92 + 0.14 * h32(fi, Math.floor((n + 400 + (fi % 2) * 3 * U) / (6 * U)), 471); return jt ? [92, 90, 98] : [140 * h, 138 * h, 146 * h]; }
        const q0 = Math.floor(T / tab), jt = Math.floor(T) % tab === 0, h = h32(q0, 7, 473), f = 0.9 + 0.2 * h, veio = h32(Math.floor(n / (2 * U)), q0, 475) < 0.12 ? 0.86 : 1;
        if (jt) return [70, 46, 28];
        if (Math.abs(an - (hw - rail - 3 * U)) < 0.6 && Math.floor(T) % tab === Math.floor(tab / 2)) return [60, 52, 48];      // o prego
        return [146 * f * veio, 104 * f * veio, 64 * f * veio];
      } };
    }
    /* (lote 429) a margem de pedra: ['cm', x, y, largura, [x, y, …], lado da água (1, -1 ou 0)] — a fileira de blocos da beira
       do cais ou do canal, com a face molhada do lado da água */
    function margem(o) {
      const [, , , larg, fl] = o; if (!Array.isArray(fl) || fl.length < 4) return { m: null };
      const pts = []; for (let n = 0; n + 1 < fl.length; n += 2) pts.push([P8(fl[n]), P8(fl[n + 1])]);
      const hw = P8(larg) / 2, xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), m = caixa(Math.min(...xs) - hw - 1, Math.min(...ys) - hw - 1, Math.max(...xs) + hw + 2, Math.max(...ys) + hw + 2, PW, PH); if (!m) return { m };
      const T = new Float32Array(m.w * m.h), Nn = new Float32Array(m.w * m.h), U = S / 8; let s0 = 0;
      for (let n = 0; n + 1 < pts.length; n++) {
        const [ax, ay] = pts[n], [bx, by2] = pts[n + 1], L = Math.hypot(bx - ax, by2 - ay) || 1, ux = (bx - ax) / L, uy = (by2 - ay) / L;
        for (let y = Math.max(m.y0, Math.floor(Math.min(ay, by2) - hw - 1)); y < Math.min(m.y0 + m.h, Math.max(ay, by2) + hw + 2); y++) for (let x = Math.max(m.x0, Math.floor(Math.min(ax, bx) - hw - 1)); x < Math.min(m.x0 + m.w, Math.max(ax, bx) + hw + 2); x++) {
          const rx = x + 0.5 - ax, ry = y + 0.5 - ay, t = Math.max(0, Math.min(L, rx * ux + ry * uy)), d = Math.hypot(rx - t * ux, ry - t * uy); if (d > hw) continue;
          const k = (y - m.y0) * m.w + x - m.x0; if (m.d[k] && Math.abs(Nn[k]) <= d) continue; m.d[k] = 1; T[k] = s0 + t; Nn[k] = (-rx * uy + ry * ux) < 0 ? -d : d;
        }
        s0 += L;
      }
      const blo = Math.max(4, Math.round(5 * U)), lado = o[5] || 0;
      return { m, contorno: null, cor: (xx, yy, i, j) => {
        const k = j * m.w + i, n = lado ? Nn[k] * lado : Nn[k], b = Math.floor(T[k] / blo), f = 0.9 + 0.2 * h32(b, 5, 491);
        if (lado && n > hw - 1.6 * U) return [44, 52, 62];                               // a face, junto da água
        if (Math.abs(n) > hw - 0.8 * U) return [84, 82, 90];
        if (Math.floor(T[k]) % blo === 0) return [98, 96, 104];
        return n > hw - 2.8 * U && lado ? [176 * f, 174 * f, 178 * f] : [150 * f, 148 * f, 154 * f];
      } };
    }
    // (lote 429) a comporta: onde o rio passa por baixo da muralha, o arco escuro com a grade de ferro. ['cp', x, y, ang, larg]
    function comporta(o) {
      const [, x, y, ang, larg] = o, a = (ang || 0) * Math.PI / 180, l = larg / 2, r = segMask(x - Math.cos(a) * l, y - Math.sin(a) * l, x + Math.cos(a) * l, y + Math.sin(a) * l, P8(0.62)); if (!r) return { m: null };
      const U = S / 8, hw = P8(0.62);
      return { m: r.m, contorno: null, cor: (xx, yy) => { const [t, n] = r.st(xx, yy), an = Math.abs(n); if (an < hw * 0.5) return an < 0.8 * U ? [70, 68, 80] : [98, 96, 108]; if (an < hw * 0.62) return [140, 138, 148]; return Math.floor(t + 200) % Math.max(3, Math.round(3 * U)) < U ? [96, 98, 108] : [16, 26, 38]; } };
    }
    function ponte(o) {
      if (o[6] > 0) return ponteReta(o);
      const [, x0, y0, x1, y1, mat] = o, m = caixa(P8(x0), P8(y0), P8(x1), P8(y1), PW, PH); if (!m) return { m };
      m.d.fill(1);
      const horiz = m.w >= m.h;
      if (mat === 'pedra') return { m, cor: (x, y, i, j) => ((horiz ? (j < 3 || j >= m.h - 3) : (i < 3 || i >= m.w - 3)) ? muroCor(x, y) : pedra(x, y, 4, 3, RUAG, PAL.C0, 5, true)) };
      return { m, cor: (x, y, i, j) => ((horiz ? (j < 2 || j >= m.h - 2) : (i < 2 || i >= m.w - 2)) ? PAL.B0 : MAD[(horiz ? x : y) & 3]) };
    }
    function arvore(o) {
      const [, x, y, r, fora] = o, X = P8(x), Y = P8(y), R = P8(r);
      if (fora === 3) {                                                                                             // (lote 344) a palmeira: as folhas em estrela
        const m = caixa(X - R - 1, Y - R - 1, X + R + 2, Y + R + 2, PW, PH); if (!m) return { m };
        const nf = 7, gir = h32(Math.round((x + QX) * 7), Math.round((y + QY) * 7), 301) * 6.283;
        for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) { const dx = m.x0 + i + 0.5 - X, dy = m.y0 + j + 0.5 - Y, d = Math.hypot(dx, dy); if (d > R) continue; const a = Math.atan2(dy, dx) + gir, k = Math.abs(((a / (6.283 / nf)) % 1 + 1) % 1 - 0.5); if (d < 2 || k > 0.24 + 0.1 * (d / R)) m.d[j * m.w + i] = 1; }
        return { m, contorno: [34, 70, 30], cor: (xx, yy) => { const d = Math.hypot(xx + 0.5 - X, yy + 0.5 - Y); return d < 2 ? [126, 92, 50] : d < R * 0.45 ? [120, 184, 72] : d < R * 0.75 ? [92, 160, 60] : [70, 134, 48]; } };
      }
      if (fora === 4 || fora === 5) {                                                                               // (lote 344) a cerejeira (rosa) e a árvore élfica (gigante, com brilhos)
        const m = circ(caixa(X - R - 1, Y - R - 1, X + R + 2, Y + R + 2, PW, PH), X, Y, R);
        const cs = fora === 4 ? [[176, 84, 120], [214, 120, 158], [240, 164, 196], [252, 206, 226]] : [[30, 82, 78], [44, 116, 100], [70, 156, 124], [120, 196, 150]];
        return { m, contorno: fora === 4 ? [92, 40, 64] : [16, 44, 40], cor: (xx, yy) => {
          const dx = xx - X, dy = yy - Y, luz = -(dx + dy) / (R * 1.4), lump = Math.sin(dx * 0.9 + y + QY) * Math.cos(dy * 0.8 + x + QX) * 0.28;
          if (fora === 5 && hp(xx, yy, 307) < 0.012) return [214, 255, 236];
          let v = 0.5 + 0.45 * luz + lump + (by(xx, yy) - 0.5) * 0.35; v = v < 0 ? 0 : v > 0.999 ? 0.999 : v;
          return cs[Math.floor(v * 4)];
        } };
      }
      const m = circ(caixa(X - R - 1, Y - R - 1, X + R + 2, Y + R + 2, PW, PH), X, Y, R);
      const cores = fora === 2 ? [[52, 42, 28], [78, 62, 38], [104, 86, 50], [128, 110, 64]] : (fora ? ['T0', 'T1', 'T2', 'T3'] : ['T1', 'T2', 'T3', 'T4']).map(P_);      // (lote 327: 2 = a árvore seca)
      return { m, contorno: fora === 2 ? [30, 24, 16] : fora ? PAL.T0 : PAL.O0, cor: (xx, yy) => {
        const dx = xx - X, dy = yy - Y, luz = -(dx + dy) / (R * 1.4), lump = Math.sin(dx * 1.3 + y + QY) * Math.cos(dy * 1.1 + x + QX) * 0.25;
        let v = 0.5 + 0.45 * luz + lump + (by(xx, yy) - 0.5) * 0.35; v = v < 0 ? 0 : v > 0.999 ? 0.999 : v;
        return cores[Math.floor(v * 4)];
      } };
    }
    /* (lote 420) a barraca do mercado: o toldo listrado em cima (com a franja) e, na frente, o balcão com a mercadoria —
       frutas, peixe, panos, potes ou pães, pela cor da barraca */
    const MERC = [[[214, 60, 50], [240, 180, 40], [120, 170, 60]], [[170, 196, 214], [120, 150, 176], [230, 230, 236]], [[180, 70, 140], [70, 110, 190], [230, 200, 90]], [[166, 110, 70], [200, 150, 96], [120, 80, 50]], [[220, 180, 110], [190, 140, 80], [240, 220, 170]]];
    function barraca(o) {
      const [, x, y, w, hh, ci] = o, c = TOLDOS[(ci | 0) % TOLDOS.length], g = MERC[(ci | 0) % MERC.length], U = S / 8;
      const m = caixa(P8(x), P8(y), P8(x) + Math.max(4, Math.round(P8(w))), P8(y) + Math.max(3, Math.round(P8(hh))), PW, PH); if (!m) return { m };
      m.d.fill(1);
      const faixa = Math.max(2, Math.round(2 * U)), balcao = Math.round(m.h * 0.62);
      return { m, contorno: [40, 28, 22], cor: (xx, yy, i, j) => {
        if (j < balcao) { const k = Math.floor(i / faixa) & 1 ? c[1] : c[0]; const sombra = j > balcao - U * 1.2 ? 0.78 : j < U ? 1.08 : 1; return [Math.min(255, k[0] * sombra), Math.min(255, k[1] * sombra), Math.min(255, k[2] * sombra)]; }
        if (j === balcao || i < U * 0.6 || i >= m.w - U * 0.6) return [92, 62, 36];                                     // o balcão de madeira
        const h = hp(xx, yy, 431); return h < 0.33 ? g[0] : h < 0.66 ? g[1] : h < 0.9 ? g[2] : [70, 48, 30];           // a mercadoria
      } };
    }
    function barco(o) {
      const [, x, y, comp] = o, X = P8(x), Y = P8(y), a = P8(comp) / 2, b = P8(0.55);
      const m = caixa(X - a - 1, Y - b - 1, X + a + 2, Y + b + 2, PW, PH); if (!m) return { m };
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) { const dx = (m.x0 + i + 0.5 - X) / a, dy = (m.y0 + j + 0.5 - Y) / b; if (dx * dx + dy * dy <= 1) m.d[j * m.w + i] = 1; }
      return { m, cor: (xx, yy) => { const dx = (xx + 0.5 - X) / (a - P8(0.3)), dy = (yy + 0.5 - Y) / P8(0.33); if (dx * dx + dy * dy > 1) return PAL.B1; const t = (xx + 0.5 - X) / a; return Math.abs(t + 0.2) < 0.05 || Math.abs(t - 0.15) < 0.05 ? PAL.B1 : PAL.B3; } };
    }
    /* (lote 420) a fonte: a bacia de pedra com a borda clara, a água com os anéis, o pedestal no meio (de dois andares na
       grande), o jato de água em cima; com estátua, a figura no pedestal */
    function fonte(o) {
      const [, x, y, r, est] = o, X = P8(x), Y = P8(y), R = P8(r), U = S / 8;
      const m = circ(caixa(X - R - 1, Y - R - 1, X + R + 2, Y + R + 2, PW, PH), X, Y, R);
      const borda = Math.max(2, 1.6 * U), grande = R > 9 * U;
      return { m, contorno: [30, 28, 34], cor: (xx, yy) => {
        const dx = xx + 0.5 - X, dy = yy + 0.5 - Y, d = Math.hypot(dx, dy);
        if (d > R - borda) return (dx + dy < 0) ? [214, 208, 200] : d > R - 1 ? [96, 92, 98] : [176, 170, 164];         // a borda (clara do lado da luz)
        if (est && d < R * 0.32) { const dd = Math.hypot(dx, dy * 1.2); return dd < R * 0.16 ? (dx + dy < 0 ? [214, 214, 220] : [150, 150, 158]) : d > R * 0.27 ? [120, 116, 120] : [168, 164, 160]; }
        if (grande && d < R * 0.5 && d > R * 0.42) return dx + dy < 0 ? [206, 200, 192] : [140, 136, 132];             // a bacia de cima
        if (d < R * 0.14 + U * 0.6) return d < R * 0.07 + U * 0.4 ? [244, 250, 252] : [176, 224, 240];                  // o jato
        if (d < R * 0.24) return [120, 116, 120];                                                                       // o pedestal
        const anel = Math.sin(d / (1.6 * U) * Math.PI) > 0.82, perto = d > R - borda - 1.2 * U;
        return perto && dy < 0 ? PAL.W1 : anel ? PAL.W3 : hp(xx, yy, 421) < 0.04 ? PAL.W4 : PAL.W2;
      } };
    }
    /* (lote 420) o calçamento em roda da praça: anéis de pedra alternando o tom, as juntas que saem do meio e a rosa dos
       ventos clara no centro */
    function mosaico(o) {
      const [, x, y, r] = o, X = P8(x), Y = P8(y), R = P8(r), U = S / 8;
      const m = circ(caixa(X - R - 1, Y - R - 1, X + R + 2, Y + R + 2, PW, PH), X, Y, R);
      return { m, contorno: null, cor: (xx, yy) => {
        const dx = xx + 0.5 - X, dy = yy + 0.5 - Y, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), anel = Math.floor(d / (3 * U));
        // a rosa: 8 pontas
        const pont = R * 0.42 * (0.45 + 0.55 * Math.pow(Math.abs(Math.cos(a * 4)), 6));
        if (d < pont) return Math.cos(a * 4) > 0 ? (dx * Math.sin(a * 4) > 0 ? [222, 204, 150] : [190, 168, 110]) : [168, 150, 104];
        if (d % (3 * U) < 0.9) return [70, 66, 70];                                                                     // a junta do anel
        const nSeg = 6 + anel * 4, seg = Math.floor((a + Math.PI) / (2 * Math.PI) * nSeg);
        if (((a + Math.PI) / (2 * Math.PI) * nSeg) % 1 < 0.9 / Math.max(1, d / (4 * U)) * 0.5) return [78, 74, 78];     // as juntas do meio para fora
        const c = anel % 2 ? [176, 172, 170] : [150, 146, 148], k = 0.94 + 0.12 * h32(seg, anel, 423);
        return d > R - 2 * U ? [120, 116, 118] : [c[0] * k, c[1] * k, c[2] * k];
      } };
    }
    // (lote 420) o banco de praça: o assento de tábuas e os pés de ferro. o[3]: 0 deitado (de leste a oeste) ou 90
    function banco(o) {
      const [, x, y, ang] = o, v = (ang | 0) === 90, U = S / 8, L = P8(0.55), Wd = Math.max(2, 1.8 * U), X = P8(x), Y = P8(y);
      const [hw, hh] = v ? [Wd, L] : [L, Wd], m = caixa(X - hw, Y - hh, X + hw + 1, Y + hh + 1, PW, PH); if (!m) return { m }; m.d.fill(1);
      return { m, contorno: [36, 24, 14], cor: (xx, yy) => { const a = v ? yy - (Y - hh) : xx - (X - hw), b = v ? xx - (X - hw) : yy - (Y - hh), A = 2 * (v ? hh : hw); if (a < U || a > A - U - 1) return [52, 50, 56]; return (b | 0) % 2 ? [150, 104, 58] : [178, 128, 74]; } };
    }
    // (lote 420) o canteiro: a borda de pedra, a terra e as flores (ou as folhagens). [x0, y0, x1, y1, semente]
    function canteiro(o) {
      const [, x0, y0, x1, y1, sd0] = o, U = S / 8, m = caixa(P8(x0), P8(y0), P8(x1), P8(y1), PW, PH); if (!m) return { m }; m.d.fill(1);
      const sd = sd0 || Math.round((x0 + QX) * 7 + (y0 + QY) * 13), c0 = FLOR_COR[sd % FLOR_COR.length], c1 = FLOR_COR[(sd + 2) % FLOR_COR.length];
      return { m, contorno: [50, 46, 44], cor: (xx, yy, i, j) => {
        if (i < U || j < U || i >= m.w - U || j >= m.h - U) return (i + j) & 1 ? [150, 144, 136] : [176, 170, 160];
        const h = hp(xx, yy, 425 + sd);
        if (h < 0.1) return h < 0.05 ? c0 : c1;
        return h < 0.55 ? [74, 120, 56] : h < 0.85 ? [58, 98, 46] : [92, 64, 40];
      } };
    }
    // (lote 420) a hera: as folhas subindo por uma beira do telhado (uma faixa irregular)
    /* (lote 428) o navio: ['navio', x, y, [casco x, y, …], [castelo x0, y0, x1, y1] | 0, [escotilha] | 0, [[mastro x, y, r], …], danificado].
       O casco escuro em volta, a amurada, o convés de tábuas compridas, o castelo de popa mais alto, a escotilha gradeada e os
       mastros com a verga e a vela enrolada. */
    function navio(o) {
      const [, , , fl, cas, esc, mas, dan] = o; if (!Array.isArray(fl) || fl.length < 6) return { m: null };
      const xs = [], ys = []; for (let n = 0; n + 1 < fl.length; n += 2) { xs.push(P8(fl[n])); ys.push(P8(fl[n + 1])); }
      const m = caixa(Math.min(...xs) - 2, Math.min(...ys) - 2, Math.max(...xs) + 3, Math.max(...ys) + 3, PW, PH); if (!m) return { m };
      const U = S / 8, horiz = Math.max(...xs) - Math.min(...xs) >= Math.max(...ys) - Math.min(...ys), dist = new Float32Array(m.w * m.h);
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) {
        const X = m.x0 + i + 0.5, Y = m.y0 + j + 0.5; let den = false, d = 1e9;
        for (let a = 0, b = xs.length - 1; a < xs.length; b = a++) {
          if ((ys[a] > Y) !== (ys[b] > Y) && X < (xs[b] - xs[a]) * (Y - ys[a]) / (ys[b] - ys[a]) + xs[a]) den = !den;
          const dx = xs[b] - xs[a], dy = ys[b] - ys[a], t = Math.max(0, Math.min(1, ((X - xs[a]) * dx + (Y - ys[a]) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(X - xs[a] - t * dx, Y - ys[a] - t * dy));
        }
        if (den) { m.d[j * m.w + i] = 1; dist[j * m.w + i] = d; }
      }
      const R = q => (Array.isArray(q) ? q.map(P8) : null), C = R(cas), E = R(esc), tab = Math.max(3, Math.round(3 * U)), hv = P8(1.5);
      return { m, contorno: [26, 16, 10], cor: (xx, yy, i, j) => {
        for (const q of mas || []) { const mx = P8(q[0]), my = P8(q[1]), d = Math.hypot(xx + 0.5 - mx, yy + 0.5 - my), r = P8(q[2] || 0.35) * 0.8; if (d < r) return d < r * 0.45 ? [196, 156, 104] : [120, 82, 48]; const a = horiz ? xx + 0.5 - mx : yy + 0.5 - my, b = horiz ? yy + 0.5 - my : xx + 0.5 - mx; if (Math.abs(b) < hv && Math.abs(a) < 1.8 * U) return Math.abs(a) < 0.7 * U ? [92, 62, 38] : (Math.floor(b / (4 * U)) & 1 ? [214, 204, 180] : [232, 224, 202]); }
        const d = dist[j * m.w + i];
        if (d < 1.6 * U) return [84, 54, 32]; if (d < 3 * U) return [150, 104, 62]; if (d < 3.8 * U) return [66, 42, 26];      // o casco, a amurada, a sombra dela
        const den = (q, f) => q && xx >= q[0] - f && xx < q[2] + f && yy >= q[1] - f && yy < q[3] + f;
        if (den(E, 0)) return !den(E, -1.5 * U) ? [86, 56, 34] : (Math.floor(xx / (2 * U)) + Math.floor(yy / (2 * U))) & 1 ? [30, 22, 18] : [92, 66, 44];
        const alto2 = den(C, 0); if (alto2 && !den(C, -1.4 * U)) return [104, 70, 42]; if (!alto2 && den(C, 2 * U)) return [78, 52, 34];
        const t = horiz ? yy : xx, l = horiz ? xx : yy, f0 = Math.floor(t / tab), jt = t % tab === 0, topo2 = (l + Math.round(h32(f0, 3, 477) * 60)) % Math.round(26 * U) === 0;
        if (dan && h32(Math.floor(xx / (4 * U)), Math.floor(yy / (4 * U)), 479) < 0.07) return [28, 20, 16];
        const f = (alto2 ? 1.12 : 0.96) * (0.92 + 0.16 * h32(f0, Math.floor((l + h32(f0, 3, 477) * 60) / (26 * U)), 481)); return jt || topo2 ? [92 * f, 64 * f, 40 * f] : [168 * f, 124 * f, 78 * f];
      } };
    }
    let heraCasas;
    function hera(o) {
      const [, x0, y0, x1, y1] = o, m = caixa(P8(x0), P8(y0), P8(x1), P8(y1), PW, PH); if (!m) return { m };
      // (lote 428) só em cima de uma casa (as cenas antigas têm hera solta na rua: não aparece mais)
      if (heraCasas === undefined) heraCasas = px.o.filter(c => c && (c[0] === 'h' || c[0] === 'b')).map(c => { if (c[0] === 'b') return [c[1], c[2], c[3], c[4]]; const v = Math.abs((c[3] || 0) % 180) > 45 && Math.abs((c[3] || 0) % 180) < 135, a = (v ? c[4] : c[5]) / 2, b = (v ? c[5] : c[4]) / 2; return [c[1] - a, c[2] - b, c[1] + a, c[2] + b]; });
      const perto = heraCasas.filter(c => c[0] < x1 + 1 && c[2] > x0 - 1 && c[1] < y1 + 1 && c[3] > y0 - 1).map(c => [P8(c[0]), P8(c[1]), P8(c[2]), P8(c[3]) + S * 0.35]);
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) { const xx = m.x0 + i, yy = m.y0 + j; if (vnoise(xx, yy, 3, 427) > 0.42 && perto.some(c => xx >= c[0] && xx < c[2] && yy >= c[1] && yy < c[3])) m.d[j * m.w + i] = 1; }
      return { m, contorno: null, cor: (xx, yy) => { const h = hp(xx, yy, 429); return h < 0.15 ? [128, 176, 88] : h < 0.6 ? [70, 120, 56] : [48, 90, 42]; } };
    }
    // (lote 287) a pedra grande (o matacão): um bloco arredondado e irregular, claro em cima e à esquerda, com o contorno
    // escuro e umas rachaduras — e não uma mancha de calçamento no chão
    /* (lote 327) as plantinhas do spray: o junco (as hastes com a ponta marrom), as flores (os pontinhos de cor) e os
       cogumelos (o chapéu vermelho de pintas). [k, x, y, r, semente] */
    function juncos(o) {
      const [, x, y, r, sd0] = o, X = Math.round(P8(x)), Y = Math.round(P8(y)), R = Math.max(2, Math.round(P8(r || 0.35))), sd = sd0 || Math.round((x + QX) * 13 + (y + QY) * 7), hh = Math.round(R * 1.7);
      const m = caixa(X - R - 1, Y - hh - 1, X + R + 2, Y + 2, PW, PH); if (!m) return { m };
      const hastes = []; for (let k = 0; k < 5 + (sd % 3); k++) { const dx = Math.round((h32(k, sd, 201) - 0.5) * 2 * R), alt = Math.round(hh * (0.55 + 0.45 * h32(k, sd, 203))); hastes.push([X + dx, alt]); }
      const ponta = new Set(), hasteDe = new Map();
      for (const [hx_, alt] of hastes) for (let t = 0; t <= alt; t++) { const xx = hx_ + (t > alt * 0.6 && (hx_ & 1) ? 1 : 0), yy = Y - t; if (dentroCaixa(m, xx, yy)) { m.d[(yy - m.y0) * m.w + (xx - m.x0)] = 1; hasteDe.set(yy * PW + xx, t); if (t >= alt - 1 && h32(hx_, alt, 205) < 0.6) ponta.add(yy * PW + xx); } }
      return { m, contorno: null, cor: (xx, yy) => ponta.has(yy * PW + xx) ? [107, 74, 42] : (hasteDe.get(yy * PW + xx) || 0) < 2 ? PAL.T1 : ((xx + yy) & 1 ? PAL.T3 : PAL.T4) };
    }
    const FLOR_COR = [[230, 90, 110], [240, 200, 70], [240, 240, 235], [170, 120, 220], [250, 150, 60]];
    function flores(o) {
      const [, x, y, r, sd0] = o, X = Math.round(P8(x)), Y = Math.round(P8(y)), R = Math.max(2, Math.round(P8(r || 0.3))), sd = sd0 || Math.round((x + QX) * 11 + (y + QY) * 5);
      const m = caixa(X - R - 1, Y - R - 1, X + R + 2, Y + R + 2, PW, PH); if (!m) return { m };
      const cor = new Map(), c0 = FLOR_COR[sd % FLOR_COR.length];
      for (let k = 0; k < 6; k++) { const xx = X + Math.round((h32(k, sd, 211) - 0.5) * 2 * R), yy = Y + Math.round((h32(k, sd, 213) - 0.5) * 2 * R); if (!dentroCaixa(m, xx, yy)) continue; m.d[(yy - m.y0) * m.w + (xx - m.x0)] = 1; cor.set(yy * PW + xx, k % 3 ? c0 : PAL.T3); if (dentroCaixa(m, xx, yy + 1)) { m.d[(yy + 1 - m.y0) * m.w + (xx - m.x0)] = 1; cor.set((yy + 1) * PW + xx, PAL.T2); } }
      return { m, contorno: null, cor: (xx, yy) => cor.get(yy * PW + xx) || PAL.T2 };
    }
    function cogumelos(o) {
      const [, x, y, r, sd0] = o, X = Math.round(P8(x)), Y = Math.round(P8(y)), sd = sd0 || Math.round((x + QX) * 17 + (y + QY) * 3);
      const m = caixa(X - 4, Y - 4, X + 5, Y + 3, PW, PH); if (!m) return { m };
      const cor = new Map(), um_ = (xx, yy, c) => { if (!dentroCaixa(m, xx, yy)) return; m.d[(yy - m.y0) * m.w + (xx - m.x0)] = 1; cor.set(yy * PW + xx, c); };
      for (let k = 0; k < 2 + (sd % 2); k++) { const cx = X + (k - 1) * 2 + (sd % 2), cy = Y - (k % 2); um_(cx, cy + 1, [236, 226, 206]); um_(cx - 1, cy, [196, 52, 44]); um_(cx, cy, (k + sd) % 3 ? [196, 52, 44] : [250, 240, 230]); um_(cx + 1, cy, [160, 40, 36]); um_(cx, cy - 1, [222, 80, 64]); }
      return { m, cor: (xx, yy) => cor.get(yy * PW + xx) || [196, 52, 44] };
    }
    function matacao(o) {
      const [, x, y, r] = o, X = P8(x), Y = P8(y), R = Math.max(2, P8(r)), sd = Math.round((x + QX) * 31 + (y + QY) * 17);
      const raio = a => R * (0.82 + 0.18 * Math.sin(a * 3 + sd) * Math.cos(a * 2 - sd * 0.7));
      const dentro = (xx, yy) => { const dx = xx + 0.5 - X, dy = (yy + 0.5 - Y) * 1.15; return Math.hypot(dx, dy) < raio(Math.atan2(dy, dx)); };
      const m = caixa(X - R - 1, Y - R - 1, X + R + 2, Y + R + 2, PW, PH); if (!m) return { m };
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) m.d[j * m.w + i] = dentro(m.x0 + i, m.y0 + j) ? 1 : 0;
      return { m, cor: (xx, yy) => {
        if (!dentro(xx - 1, yy) || !dentro(xx + 1, yy) || !dentro(xx, yy - 1) || !dentro(xx, yy + 1)) return PAL.K0;          // o contorno
        const l = ((X - xx) + (Y - yy)) / R;                                                                              // a luz de cima e da esquerda
        if (((xx * 7 + yy * 13 + sd) % 23) === 0) return PAL.K0;                                                          // a rachadura
        return l > 0.55 ? PAL.K3 : l > -0.1 ? PAL.K2 : PAL.K1;
      } };
    }
    // (lote 258) a cerca: postes a cada 4 pontos e a travessa de madeira entre eles
    function cerca(o) {
      const [, x0, y0, x1, y1, grossa] = o, X0 = P8(x0), Y0 = P8(y0), X1 = P8(x1), Y1 = P8(y1);
      const m = caixa(Math.min(X0, X1) - 3, Math.min(Y0, Y1) - 3, Math.max(X0, X1) + 4, Math.max(Y0, Y1) + 4, PW, PH); if (!m) return { m };
      if (grossa) {                                       // (lote 266; lote 429: as estacas são toras, uma ao lado da outra, com a ponta clara) a paliçada
        const n = Math.max(1, Math.round(Math.hypot(X1 - X0, Y1 - Y0) / 4)), tom = new Int8Array(m.w * m.h).fill(-1);
        for (let t = 0; t <= n; t++) { const x = Math.round(X0 + (X1 - X0) * t / n) - m.x0, y = Math.round(Y0 + (Y1 - Y0) * t / n) - m.y0;
          for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { if (Math.abs(a) === 2 && Math.abs(b) === 2) continue; const xx = x + a, yy = y + b; if (xx < 0 || yy < 0 || xx >= m.w || yy >= m.h) continue; const k = yy * m.w + xx, v = a * a + b * b <= 1 ? (a + b < 0 ? 3 : 2) : a + b <= -2 ? 1 : 0; m.d[k] = 1; if (v > tom[k]) tom[k] = v; } }
        const C4 = [hx('#4a3020'), hx('#7a5434'), hx('#a87c4c'), hx('#d4ac72')];
        return { m, cor: (xx, yy, i, j) => C4[Math.max(0, tom[j * m.w + i])] };
      }
      const n = Math.max(1, Math.round(Math.max(Math.abs(X1 - X0), Math.abs(Y1 - Y0)))), poste = new Set();
      for (let t = 0; t <= n; t++) {
        const x = Math.round(X0 + (X1 - X0) * t / n) - m.x0, y = Math.round(Y0 + (Y1 - Y0) * t / n) - m.y0;
        if (x < 0 || y < 0 || x >= m.w || y >= m.h) continue;
        m.d[y * m.w + x] = 1; if (t % 4 === 0) poste.add(y * m.w + x);
      }
      return { m, contorno: null, cor: (xx, yy, i, j) => poste.has(j * m.w + i) ? hx('#4a3020') : hx('#8a6238') };
    }
    // (lote 264) o muro grosso de pedra (as paredes de verdade da cena, quando px.muros): tijolos ao longo do muro,
    // a beira de cima clara e o contorno escuro
    function muro(o) {
      const [, x1, y1, x2, y2, lg] = o, hw = Math.max(1.5, P8(lg || 0.4) / 2);
      let A = [P8(x1), P8(y1)], Bp = [P8(x2), P8(y2)];
      /* (lote 422) na masmorra, o muro que dá para a rocha não é desenhado aqui: a beira de pedra é pintada na própria
         rocha (masmorraArte), e o chão do corredor fica inteiro */
      if (px.sub) {
        const L0 = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]) || 1, nx = -(Bp[1] - A[1]) / L0, ny = (Bp[0] - A[0]) / L0, mx = (A[0] + Bp[0]) / 2, my = (A[1] + Bp[1]) / 2;
        const ehR = (x, y) => { const X = Math.round(x), Y = Math.round(y); if (X < 0 || Y < 0 || X >= PW || Y >= PH) return true; const v = lab[Y * PW + X]; return v === 107 || v === 75; };
        const d0 = S * 0.45; if (ehR(mx + nx * d0, my + ny * d0) !== ehR(mx - nx * d0, my - ny * d0)) return { m: null };
      }
      const m = caixa(Math.min(A[0], Bp[0]) - hw - 1, Math.min(A[1], Bp[1]) - hw - 1, Math.max(A[0], Bp[0]) + hw + 1, Math.max(A[1], Bp[1]) + hw + 1, PW, PH); if (!m) return { m };
      const dx = Bp[0] - A[0], dy = Bp[1] - A[1], L2 = dx * dx + dy * dy || 1, hor = Math.abs(dx) >= Math.abs(dy);
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) {
        const px_ = m.x0 + i + 0.5, py_ = m.y0 + j + 0.5, t = Math.max(0, Math.min(1, ((px_ - A[0]) * dx + (py_ - A[1]) * dy) / L2));
        const ex = A[0] + t * dx - px_, ey = A[1] + t * dy - py_;
        if (Math.max(Math.abs(ex), Math.abs(ey)) <= hw) m.d[j * m.w + i] = 1;
      }
      return { m, cor: (xx, yy) => {
        const c = hor ? pedra(xx, yy, 5, 3, MURO, PAL.K1, 31, true) : pedra(yy, xx, 5, 3, MURO, PAL.K1, 31, true);
        return c;
      } };
    }
    /* (lote 342) o magitec steampunk: o trilho do bonde, o bonde, o cristal (poste ou torre), o cano e a chaminé */
    function segMask(x1, y1, x2, y2, hw) {
      const A = [P8(x1), P8(y1)], Bp = [P8(x2), P8(y2)];
      const m = caixa(Math.min(A[0], Bp[0]) - hw - 1, Math.min(A[1], Bp[1]) - hw - 1, Math.max(A[0], Bp[0]) + hw + 2, Math.max(A[1], Bp[1]) + hw + 2, PW, PH); if (!m) return null;
      const dx = Bp[0] - A[0], dy = Bp[1] - A[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
      const st = (xx, yy) => { const rx = xx + 0.5 - A[0], ry = yy + 0.5 - A[1]; return [rx * ux + ry * uy, -rx * uy + ry * ux]; };
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) { const [t, n] = st(m.x0 + i, m.y0 + j); if (t >= -0.5 && t <= L + 0.5 && Math.abs(n) <= hw) m.d[j * m.w + i] = 1; }
      return { m, st, L };
    }
    function trilho(o) {
      const [, x1, y1, x2, y2] = o, r = segMask(x1, y1, x2, y2, 3.2); if (!r) return { m: null };
      return { m: r.m, contorno: null, cor: (xx, yy) => { const [t, n] = r.st(xx, yy), an = Math.abs(n); if (an >= 1.6 && an <= 2.6) return an < 2.1 ? [196, 204, 214] : [120, 128, 138]; return (Math.floor(t) % 4 === 0) ? [70, 52, 36] : [52, 58, 66]; } };
    }
    function bonde(o) {
      const [, x, y, ang] = o, a = (ang || 0) * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a), L = P8(1.4), Wd = P8(0.5), X = P8(x), Y = P8(y);
      const m = caixa(X - L - 2, Y - L - 2, X + L + 3, Y + L + 3, PW, PH); if (!m) return { m };
      const st = (xx, yy) => { const rx = xx + 0.5 - X, ry = yy + 0.5 - Y; return [rx * ux + ry * uy, -rx * uy + ry * ux]; };
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) { const [t, n] = st(m.x0 + i, m.y0 + j); if (Math.abs(t) <= L && Math.abs(n) <= Wd) m.d[j * m.w + i] = 1; }
      return { m, cor: (xx, yy) => { const [t, n] = st(xx, yy); if (Math.abs(n) > Wd - 1 || Math.abs(t) > L - 1) return [92, 58, 30]; if (Math.abs(n) < 1.2 && Math.floor(t + L) % 4 < 2 && Math.abs(t) < L - 2) return [150, 220, 236]; return Math.abs(t) > L - 3 ? [200, 150, 60] : [176, 116, 46]; } };
    }
    function cristal(o) {
      const [, x, y, r, grande] = o, X = P8(x), Y = P8(y), R = Math.max(2.5, P8(r || 0.4));
      const m = circ(caixa(X - R - 2, Y - R - 2, X + R + 3, Y + R + 3, PW, PH), X, Y, R + 1);
      return { m, cor: (xx, yy) => {
        const dx = xx + 0.5 - X, dy = yy + 0.5 - Y, d = Math.hypot(dx, dy), dm = Math.abs(dx) + Math.abs(dy);
        if (d > R) return [44, 52, 62];                                                                          // a base de metal
        if (grande && d > R * 0.72) return d > R * 0.86 ? [70, 80, 92] : [181, 150, 74];                         // o anel de latão
        if (dm > R * (grande ? 0.72 : 0.95)) return [40, 96, 120];
        return dx + dy < -R * 0.3 ? [235, 252, 255] : dx < 0 ? [140, 232, 246] : dy < 0 ? [95, 212, 230] : [56, 160, 190];
      } };
    }
    function cano(o) {
      const [, x1, y1, x2, y2, larg] = o, r = segMask(x1, y1, x2, y2, Math.max(1, P8(larg || 0.3) / 2)); if (!r) return { m: null };
      const hw = Math.max(1, P8(larg || 0.3) / 2);
      return { m: r.m, cor: (xx, yy) => { const [t, n] = r.st(xx, yy); if (Math.floor(t) % 10 < 1) return [120, 86, 40]; return n < -hw * 0.3 ? [222, 158, 96] : n > hw * 0.4 ? [130, 76, 40] : [184, 112, 58]; } };
    }
    function chamine(o) {
      const [, x, y, r] = o, X = P8(x), Y = P8(y), R = Math.max(2.5, P8(r || 0.6));
      const m = circ(caixa(X - R - 1, Y - R - 1, X + R + 2, Y + R + 2, PW, PH), X, Y, R);
      return { m, cor: (xx, yy) => { const d = Math.hypot(xx + 0.5 - X, yy + 0.5 - Y); if (d < R * 0.5) return [22, 20, 22]; if (d < R * 0.62) return [60, 52, 48]; return ((xx + (yy >> 1)) & 3) === 0 ? [96, 52, 40] : yy < Y ? [168, 92, 64] : [138, 72, 52]; } };
    }
    /* (lote 343) a ponte levadiça (sobre o fosso): tábuas grossas com faixas de ferro, as correntes dos dois lados e o
       batente de ferro nas pontas; e o posto de guarda: a guarita de telhado de chapa, a faixa vermelha e branca e a luz */
    function levadica(o) {
      const [, x0, y0, x1, y1] = o, m = caixa(P8(x0), P8(y0), P8(x1), P8(y1), PW, PH); if (!m) return { m };
      m.d.fill(1);
      const horiz = m.w >= m.h, Lg = horiz ? m.w : m.h, Cl = horiz ? m.h : m.w;
      return { m, contorno: [24, 18, 14], cor: (x, y, i, j) => {
        const a = horiz ? i : j, b = horiz ? j : i;
        if (b < 2 || b >= Cl - 2) return (a & 3) < 2 ? [64, 66, 72] : [110, 112, 120];                           // as correntes
        if (a < 3 || a >= Lg - 3) return [70, 74, 82];                                                             // o batente
        if (a % 10 === 5) return [54, 50, 48];                                                                     // a faixa de ferro
        const t = (a >> 1) & 1;
        return b === 2 || b === Cl - 3 ? [92, 62, 36] : t ? [138, 96, 56] : [122, 84, 48];
      } };
    }
    function posto(o) {
      const [, x, y, w, hh] = o, X0 = P8(x - w / 2), Y0 = P8(y - hh / 2), X1 = P8(x + w / 2), Y1 = P8(y + hh / 2);
      const m = caixa(X0, Y0, X1, Y1, PW, PH); if (!m) return { m };
      m.d.fill(1);
      const cx = (X0 + X1) / 2, cy = (Y0 + Y1) / 2;
      return { m, contorno: [20, 18, 22], cor: (xx, yy, i, j) => {
        if (i < 2 || j < 2 || i >= m.w - 2 || j >= m.h - 2) return ((xx + yy) >> 1) & 1 ? [214, 54, 44] : [236, 232, 220];   // a faixa
        if (Math.hypot(xx + 0.5 - cx, yy + 0.5 - cy) < 1.6) return [255, 214, 120];                               // a lanterna
        return (yy - Y0) % 4 === 0 ? [44, 50, 62] : j < m.h / 2 ? [86, 96, 112] : [66, 74, 88];
      } };
    }
    /* (lote 344) mais peças de cidade: o poço, a carroça, a estátua, as caixas e barris, o varal, a forca, o portão
       oriental (torii) e a lanterna de papel */
    function poco(o) {
      const [, x, y, r] = o, X = P8(x), Y = P8(y), R = Math.max(4, P8(r || 0.6));
      const m = circ(caixa(X - R - 1, Y - R - 1, X + R + 2, Y + R + 2, PW, PH), X, Y, R);
      return { m, contorno: [26, 24, 22], cor: (xx, yy) => { const dx = xx + 0.5 - X, dy = yy + 0.5 - Y, d = Math.hypot(dx, dy); if (Math.abs(dy) < 0.8 && Math.abs(dx) < R) return [110, 74, 40]; if (d < R * 0.55) return d < R * 0.3 ? [16, 30, 44] : [28, 52, 72]; return muroCor(xx, yy); } };
    }
    function carroca(o) {
      const [, x, y, ang] = o, v = Math.abs(((ang || 0) % 180)) > 45 && Math.abs(((ang || 0) % 180)) < 135, L = P8(1.2), Wd = P8(0.55), X = P8(x), Y = P8(y);
      const [hw, hh] = v ? [Wd, L] : [L, Wd], m = caixa(X - hw - 2, Y - hh - 2, X + hw + 3, Y + hh + 3, PW, PH); if (!m) return { m };
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) { const dx = m.x0 + i + 0.5 - X, dy = m.y0 + j + 0.5 - Y, a = v ? dy : dx, b = v ? dx : dy; if ((Math.abs(a) <= L && Math.abs(b) <= Wd) || (Math.abs(b) <= Wd + 1.6 && Math.abs(Math.abs(a) - L * 0.45) < 1.6) || (a > L && a < L + P8(0.5) && Math.abs(Math.abs(b) - 1.5) < 0.8)) m.d[j * m.w + i] = 1; }
      return { m, contorno: [30, 20, 12], cor: (xx, yy) => { const dx = xx + 0.5 - X, dy = yy + 0.5 - Y, a = v ? dy : dx, b = v ? dx : dy; if (Math.abs(b) > Wd) return [40, 36, 34]; if (a > L) return [120, 84, 48]; return ((v ? yy : xx) & 3) === 0 ? [104, 70, 38] : Math.abs(b) > Wd - 1.2 ? [118, 80, 44] : [150, 108, 62]; } };
    }
    function estatua(o) {
      const [, x, y, r, bronze] = o, X = P8(x), Y = P8(y), R = Math.max(4, P8(r || 0.7));
      const m = caixa(X - R, Y - R, X + R, Y + R, PW, PH); if (!m) return { m }; m.d.fill(1);
      const c = bronze ? [[86, 70, 40], [150, 118, 62], [196, 162, 94]] : [[110, 110, 116], [168, 168, 176], [214, 214, 220]];
      return { m, contorno: [24, 22, 24], cor: (xx, yy) => { const dx = xx + 0.5 - X, dy = yy + 0.5 - Y, d = Math.hypot(dx, dy * 1.2); if (d < R * 0.55) return dx + dy < -1 ? c[2] : dx + dy < 1.5 ? c[1] : c[0]; return Math.max(Math.abs(dx), Math.abs(dy)) > R - 1.2 ? PAL.K1 || [88, 86, 84] : muroCor(xx, yy); } };
    }
    function caixas(o) {
      const [, x, y, sd0] = o, X = Math.round(P8(x)), Y = Math.round(P8(y)), sd = sd0 || Math.round((x + QX) * 17 + (y + QY) * 5), n = 2 + (sd % 3);
      const U = S / 8, pecas = []; for (let k = 0; k < n; k++) pecas.push({ x: X + Math.round((h32(k, sd, 311) - 0.5) * 10 * U), y: Y + Math.round((h32(k, sd, 313) - 0.5) * 8 * U), barril: h32(k, sd, 317) < 0.45, s: Math.round((3 + h32(k, sd, 319) * 2) * U) });      // (lote 420: na escala)
      const m = caixa(X - 9 * U, Y - 8 * U, X + 10 * U, Y + 9 * U, PW, PH); if (!m) return { m };
      const de = (xx, yy) => pecas.find(p => p.barril ? Math.hypot(xx + 0.5 - p.x, yy + 0.5 - p.y) <= p.s * 0.75 : Math.abs(xx + 0.5 - p.x) <= p.s / 2 + 0.5 && Math.abs(yy + 0.5 - p.y) <= p.s / 2 + 0.5);
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) if (de(m.x0 + i, m.y0 + j)) m.d[j * m.w + i] = 1;
      return { m, contorno: [34, 22, 12], cor: (xx, yy) => { const p = de(xx, yy); if (!p) return [120, 84, 48]; if (p.barril) { const d = Math.hypot(xx + 0.5 - p.x, yy + 0.5 - p.y); return Math.abs(d - p.s * 0.45) < 0.6 ? [70, 66, 62] : d < 1 ? [92, 58, 30] : [138, 92, 50]; } return xx === p.x || yy === p.y ? [104, 70, 38] : [168, 124, 72]; } };
    }
    function varal(o) {
      const [, x1, y1, x2, y2] = o, A = [P8(x1), P8(y1)], Bq = [P8(x2), P8(y2)], L = Math.hypot(Bq[0] - A[0], Bq[1] - A[1]) || 1;
      const m = caixa(Math.min(A[0], Bq[0]) - 3, Math.min(A[1], Bq[1]) - 3, Math.max(A[0], Bq[0]) + 4, Math.max(A[1], Bq[1]) + 5, PW, PH); if (!m) return { m };
      const ux = (Bq[0] - A[0]) / L, uy = (Bq[1] - A[1]) / L, panos = o[5] === 'v' ? [[220, 30, 70], [250, 120, 160], [180, 20, 50], [240, 80, 120]] : o[5] === 'b' ? [[220, 60, 50], [240, 200, 60], [60, 120, 200], [80, 170, 90], [230, 120, 180]] : [[196, 64, 52], [232, 224, 200], [70, 110, 170], [214, 176, 70], [110, 150, 90]];      // (lote 420: 'b' as bandeirolas)
      const em = (xx, yy) => { const rx = xx + 0.5 - A[0], ry = yy + 0.5 - A[1], t = rx * ux + ry * uy, n = -rx * uy + ry * ux; if (t < 0 || t > L) return null; if (Math.abs(n) < 0.6) return 'c'; const k = Math.floor(t / 4); if (n > 0.6 && n < 3.2 && (t % 4) < 3 && h32(k, Math.round(x1 * 3), 321) < 0.7) return panos[k % panos.length]; return null; };
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) if (em(m.x0 + i, m.y0 + j)) m.d[j * m.w + i] = 1;
      const pst = Math.max(1, Math.round(S / 8)), noPoste = (xx, yy) => [A, Bq].some(q => Math.abs(xx + 0.5 - q[0]) <= pst && yy + 0.5 >= q[1] - pst && yy + 0.5 <= q[1] + pst * 2.5);
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) if (noPoste(m.x0 + i, m.y0 + j)) m.d[j * m.w + i] = 1;      // (lote 428) o poste em cada ponta
      return { m, contorno: null, cor: (xx, yy) => { if (noPoste(xx, yy)) return [74, 50, 32]; const c = em(xx, yy); return c === 'c' ? [60, 50, 40] : c; } };
    }
    function forca(o) {
      const [, x, y] = o, X = P8(x), Y = P8(y), S2 = P8(1.1);
      const m = caixa(X - S2, Y - S2, X + S2, Y + S2, PW, PH); if (!m) return { m }; m.d.fill(1);
      return { m, contorno: [24, 16, 10], cor: (xx, yy, i, j) => { if (Math.abs(xx + 0.5 - (X + S2 * 0.4)) < 1.2 && yy < Y) return [64, 42, 22]; if (Math.abs(yy + 0.5 - (Y - S2 * 0.6)) < 1 ) return [76, 50, 26]; if (Math.hypot(xx + 0.5 - X, yy + 0.5 - (Y - S2 * 0.2)) < 1.4) return [20, 16, 14]; return (j & 3) === 0 ? [92, 62, 34] : [124, 86, 48]; } };
    }
    function torii(o) {
      const [, x, y, ang, w] = o, v = Math.abs(((ang || 0) % 180)) > 45 && Math.abs(((ang || 0) % 180)) < 135, X = P8(x), Y = P8(y), L = P8((w || 2.4) / 2), E = P8(0.32);
      const [hw, hh] = v ? [E + 2, L + 2] : [L + 2, E + 2], m = caixa(X - hw, Y - hh, X + hw, Y + hh, PW, PH); if (!m) return { m };
      const em = (xx, yy) => { const dx = xx + 0.5 - X, dy = yy + 0.5 - Y, a = v ? dy : dx, b = v ? dx : dy; if (Math.abs(b) <= E && Math.abs(a) <= L + 1.5) return Math.abs(b) < E * 0.4 ? 'p' : 'v'; if (Math.abs(Math.abs(a) - L * 0.72) < 1.8 && Math.abs(b) <= E + 1.4) return 'c'; return null; };
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) if (em(m.x0 + i, m.y0 + j)) m.d[j * m.w + i] = 1;
      return { m, contorno: [40, 12, 10], cor: (xx, yy) => { const t = em(xx, yy); return t === 'p' ? [36, 30, 30] : t === 'c' ? [150, 30, 24] : [204, 52, 38]; } };
    }
    // (lote 408) o tapete comprido (o da sala do trono, da cripta): ['G', x0, y0, x1, y1, cor] — a barra dourada na beira,
    // o miolo da cor com o losango repetido
    function tapete(o) {
      const [, x0, y0, x1, y1, cor] = o, m = caixa(P8(x0), P8(y0), P8(x1), P8(y1), PW, PH); if (!m) return { m };
      m.d.fill(1);
      const base = (() => { const c = String(cor || '#7a1c26').replace('#', ''), n = parseInt(c.length === 3 ? c.split('').map(z => z + z).join('') : c, 16) || 0x7a1c26; return [n >> 16 & 255, n >> 8 & 255, n & 255]; })();
      return { m, contorno: [40, 20, 16], cor: (x, y, i, j) => {
        if (i < 1 || j < 1 || i >= m.w - 1 || j >= m.h - 1) return [196, 150, 62];
        if (i < 2 || i >= m.w - 2) return [base[0] * 0.7, base[1] * 0.7, base[2] * 0.7];
        const cx = Math.floor(m.w / 2), dd = Math.abs(i - cx) + Math.abs((j % 8) - 4);
        if (dd === 3) return [210, 170, 80];
        const n = 0.92 + 0.08 * hp(x, y, 421); return [base[0] * n, base[1] * n, base[2] * n];
      } };
    }
    function lanterna(o) {
      const [, x, y] = o, X = P8(x), Y = P8(y), U = S / 8, R = 2.4 * U;      // (lote 420: na escala do detalhe)
      const m = circ(caixa(X - R - 1, Y - R - 1, X + R + 2, Y + R + 2, PW, PH), X, Y, R);
      const ver = o[3] === 'v';      // (lote 421) a lanterna da luz vermelha
      return { m, contorno: [60, 14, 10], cor: (xx, yy) => { const d = Math.hypot(xx + 0.5 - X, yy + 0.5 - Y); return d < 1 ? (ver ? [255, 150, 170] : [255, 214, 140]) : ver ? ((yy & 1) ? [196, 20, 60] : [232, 40, 84]) : (yy & 1) ? [214, 60, 40] : [236, 92, 56]; } };
    }
    /* (lote 421) as peças novas: a prisão, o boneco de treino (e o alvo e o cavalete das armas), o guindaste do porto,
       a placa pendurada, a tocha de parede, a teia, as raízes, a grade do chão, a porta com ferragem, a corrente e o portão */
    function prisao(o) {
      const [, x0, y0, x1, y1] = o, U = S / 8, m = caixa(P8(x0), P8(y0), P8(x1), P8(y1), PW, PH); if (!m) return { m }; m.d.fill(1);
      const MU = Math.max(2, Math.round(2 * U)), celH = Math.round(m.h * 0.55), nCel = Math.max(2, Math.round(m.w / (S * 1.1))), cw = m.w / nCel;
      return { m, contorno: [30, 28, 30], cor: (xx, yy, i, j) => {
        if (i < MU || j < MU || i >= m.w - MU || j >= m.h - MU) return ((i >> 1) + (j >> 1)) & 1 ? [96, 92, 96] : [116, 112, 116];      // o muro
        if (j < celH) {
          const ci = (i - MU) % cw;
          if (ci < MU * 0.75) return [104, 100, 104];                                         // a parede entre as celas
          if (j >= celH - MU) return (i % Math.max(2, Math.round(2 * U))) === 0 ? [150, 156, 170] : [28, 26, 30];      // as grades
          if (hp(xx, yy, 431) < 0.04) return [150, 130, 70];                                  // a palha no chão da cela
          return [44, 40, 44];
        }
        if (Math.abs(i - m.w / 2) < U * 1.5 && j > m.h - MU * 2) return [86, 60, 34];        // o portão do pátio
        return hp(xx, yy, 433) < 0.08 ? [120, 104, 80] : [142, 124, 96];                    // o pátio de terra batida
      } };
    }
    function boneco(o) {
      const [, x, y, tipo] = o, U = S / 8, X = P8(x), Y = P8(y), R = 3.2 * U;
      if (tipo === 'alvo') { const m = circ(caixa(X - R - 1, Y - R - 1, X + R + 2, Y + R + 2, PW, PH), X, Y, R); return { m, contorno: [50, 30, 20], cor: (xx, yy) => { const d = Math.hypot(xx + 0.5 - X, yy + 0.5 - Y), b = Math.floor(d / (R / 4)); return b === 0 ? [220, 190, 60] : b % 2 ? [236, 230, 214] : [200, 50, 44]; } }; }
      if (tipo === 'armas') {
        const m = caixa(X - 5 * U, Y - 2 * U, X + 5 * U + 1, Y + 2 * U + 1, PW, PH); if (!m) return { m }; m.d.fill(1);
        return { m, contorno: [36, 24, 14], cor: (xx, yy, i, j) => { if (j < U || j >= m.h - U) return [110, 74, 40]; const k = Math.floor(i / (2 * U)); return (i % (2 * U)) < U ? (k % 3 === 0 ? [180, 186, 196] : k % 3 === 1 ? [140, 96, 52] : [200, 200, 210]) : [70, 48, 28]; } };
      }
      const m = caixa(X - R, Y - R, X + R + 1, Y + R + 1, PW, PH); if (!m) return { m };
      const em = (xx, yy) => { const dx = xx + 0.5 - X, dy = yy + 0.5 - Y; if (Math.abs(dy + R * 0.25) < U * 0.8 && Math.abs(dx) < R) return 'b'; if (Math.hypot(dx, dy + R * 0.55) < 1.3 * U) return 'c'; if (Math.hypot(dx, dy * 0.8) < 1.8 * U) return 'p'; if (Math.abs(dx) < U * 0.6 && dy > 0) return 'b'; return null; };
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) if (em(m.x0 + i, m.y0 + j)) m.d[j * m.w + i] = 1;
      return { m, contorno: [50, 36, 18], cor: (xx, yy) => { const e = em(xx, yy); return e === 'b' ? [110, 74, 40] : e === 'c' ? [196, 164, 96] : hp(xx, yy, 437) < 0.3 ? [170, 140, 70] : [214, 184, 104]; } };
    }
    function guindaste(o) {
      const [, x, y, ang] = o, U = S / 8, X = P8(x), Y = P8(y), a = (ang || 0) * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a), L = P8(2.6), B2 = 3 * U;
      const m = caixa(X - B2 - L - 2, Y - B2 - L - 2, X + B2 + L + 3, Y + B2 + L + 3, PW, PH); if (!m) return { m };
      const em = (xx, yy) => {
        const dx = xx + 0.5 - X, dy = yy + 0.5 - Y;
        if (Math.abs(dx) <= B2 && Math.abs(dy) <= B2) return Math.abs(dx) > B2 - U || Math.abs(dy) > B2 - U ? 'v' : 'b';
        const t = dx * ux + dy * uy, n = -dx * uy + dy * ux;
        if (t > 0 && t < L && Math.abs(n) < U * 0.9) return 'v';
        if (Math.hypot(dx - ux * L, dy - uy * L) < 1.4 * U) return 'g';
        return null;
      };
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) if (em(m.x0 + i, m.y0 + j)) m.d[j * m.w + i] = 1;
      return { m, contorno: [36, 22, 12], cor: (xx, yy) => { const e = em(xx, yy); return e === 'v' ? ((xx + yy) % 3 ? [126, 84, 44] : [98, 64, 32]) : e === 'g' ? [60, 60, 66] : (yy % 2 ? [150, 104, 58] : [168, 120, 70]); } };
    }
    const PLACA_COR = { taverna: [214, 150, 50], ferraria: [150, 156, 170], loja: [90, 170, 90], armazem: [160, 110, 60], vermelha: [230, 70, 120] };
    function placa(o) {
      const [, x, y, tipo] = o, U = S / 8, X = Math.round(P8(x)), Y = Math.round(P8(y)), c = PLACA_COR[tipo] || PLACA_COR.loja;
      const m = caixa(X - 3 * U, Y - 3 * U, X + 3 * U + 1, Y + 3 * U + 1, PW, PH); if (!m) return { m }; m.d.fill(1);
      return { m, contorno: [30, 20, 12], cor: (xx, yy, i, j) => { if (j < U) return [50, 46, 46]; const cx = m.w / 2, cy = (m.h + U) / 2; if (Math.hypot(i + 0.5 - cx, j + 0.5 - cy) < 1.5 * U) return c; return (j & 1) ? [120, 82, 44] : [140, 96, 52]; } };
    }
    function tocha(o) {
      const [, x, y] = o, U = S / 8, X = P8(x), Y = P8(y);
      const m = caixa(X - 2 * U, Y - 4 * U, X + 2 * U + 1, Y + 3 * U + 1, PW, PH); if (!m) return { m };
      const em = (xx, yy) => { const dx = xx + 0.5 - X, dy = yy + 0.5 - Y; if (Math.abs(dx) < U * 0.8 && dy > 0 && dy < 3 * U) return 'p'; if (Math.hypot(dx, (dy + U) * 0.7) < 1.7 * U) return dy < -1.5 * U ? 'a' : Math.hypot(dx, dy + U) < U ? 'b' : 'f'; return null; };
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) if (em(m.x0 + i, m.y0 + j)) m.d[j * m.w + i] = 1;
      return { m, contorno: [40, 20, 10], cor: (xx, yy) => { const e = em(xx, yy); return e === 'p' ? [70, 50, 34] : e === 'b' ? [255, 240, 170] : e === 'a' ? [240, 120, 40] : [255, 180, 60]; } };
    }
    function teia(o) {
      const [, x, y, quad] = o, X = P8(x), Y = P8(y), R = P8(0.9), sx = quad === 1 || quad === 2 ? -1 : 1, sy = quad >= 2 ? -1 : 1;
      const m = caixa(Math.min(X, X + sx * R), Math.min(Y, Y + sy * R), Math.max(X, X + sx * R) + 1, Math.max(Y, Y + sy * R) + 1, PW, PH); if (!m) return { m };
      const em = (xx, yy) => { const dx = (xx + 0.5 - X) * sx, dy = (yy + 0.5 - Y) * sy; if (dx < 0 || dy < 0) return false; const d = Math.hypot(dx, dy); if (d > R) return false; const an = Math.atan2(dy, dx) / (Math.PI / 2) * 5; if (Math.abs(an - Math.round(an)) * d < 0.5) return true; return Math.abs((d % (R / 4)) - R / 8) < 0.45 && hp(xx, yy, 441) < 0.85; };
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) if (em(m.x0 + i, m.y0 + j)) m.d[j * m.w + i] = 1;
      return { m, contorno: null, cor: () => [208, 212, 220] };
    }
    function raizes(o) {
      const [, x, y, ang, sd0] = o, U = S / 8, X = P8(x), Y = P8(y), L = P8(1.3), a = (ang || 90) * Math.PI / 180, sd = sd0 || 1, fios = [];
      for (let k = 0; k < 4; k++) fios.push({ a: a + (h32(k, sd, 443) - 0.5) * 1.2, l: L * (0.5 + h32(k, sd, 445) * 0.5), w: (h32(k, sd, 447) - 0.5) * 0.6 });
      const m = caixa(X - L - 2, Y - L - 2, X + L + 3, Y + L + 3, PW, PH); if (!m) return { m };
      const em = (xx, yy) => { const dx = xx + 0.5 - X, dy = yy + 0.5 - Y, d = Math.hypot(dx, dy); for (const f of fios) { if (d > f.l) continue; const aa = f.a + f.w * Math.sin(d / U * 0.7), n = -dx * Math.sin(aa) + dy * Math.cos(aa), t = dx * Math.cos(aa) + dy * Math.sin(aa); if (t > 0 && Math.abs(n) < Math.max(0.5, U * (1.2 - d / f.l))) return true; } return false; };
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) if (em(m.x0 + i, m.y0 + j)) m.d[j * m.w + i] = 1;
      return { m, contorno: [30, 20, 12], cor: (xx, yy) => (hp(xx, yy, 449) < 0.3 ? [96, 66, 40] : [120, 86, 52]) };
    }
    function gradeChao(o) {
      const [, x, y] = o, U = S / 8, X = P8(x), Y = P8(y), R = 3 * U;
      const m = caixa(X - R, Y - R, X + R + 1, Y + R + 1, PW, PH); if (!m) return { m }; m.d.fill(1);
      return { m, contorno: [24, 22, 24], cor: (xx, yy, i, j) => (i % Math.max(2, Math.round(2 * U)) === 0 || j % Math.max(2, Math.round(2 * U)) === 0 || i === m.w - 1 || j === m.h - 1 ? [110, 114, 124] : [16, 14, 16]) };
    }
    function porta(o) {
      const [, x1, y1, x2, y2] = o, U = S / 8, horiz = Math.abs(y2 - y1) < Math.abs(x2 - x1), A0 = P8(Math.min(x1, x2)), A1 = P8(Math.max(x1, x2)), B0 = P8(Math.min(y1, y2)), B1 = P8(Math.max(y1, y2)), T = 2 * U;
      const m = horiz ? caixa(A0, B0 - T, A1, B0 + T + 1, PW, PH) : caixa(A0 - T, B0, A0 + T + 1, B1, PW, PH); if (!m) return { m }; m.d.fill(1);
      const L = horiz ? m.w : m.h;
      return { m, contorno: [30, 18, 8], cor: (xx, yy, i, j) => { const t = horiz ? i : j; if (t < U || t >= L - U) return [96, 92, 96]; if (Math.abs(t - L * 0.25) < U * 0.6 || Math.abs(t - L * 0.75) < U * 0.6) return [58, 58, 64]; if (Math.abs(t - L / 2) < 0.6) return [60, 40, 22]; return ((horiz ? j : i) & 1) ? [128, 86, 46] : [146, 100, 56]; } };
    }
    function corrente(o) {
      const [, x, y, l] = o, U = S / 8, X = Math.round(P8(x)), Y = P8(y), L = P8(l || 1.5);
      const m = caixa(X - 2 * U, Y, X + 2 * U + 1, Y + L + 2 * U, PW, PH); if (!m) return { m };
      const em = (xx, yy) => { const dy = yy + 0.5 - Y, dx = xx + 0.5 - X; if (dy > L) return Math.hypot(dx, dy - L - U) < 1.6 * U && Math.hypot(dx, dy - L - U) > 0.7 * U; const k = Math.floor(dy / (2 * U)); return k % 2 ? Math.abs(dx) < 0.6 : Math.abs(Math.abs(dx) - U * 0.8) < 0.6 || (dy % (2 * U)) < 0.7; };
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) if (em(m.x0 + i, m.y0 + j)) m.d[j * m.w + i] = 1;
      return { m, contorno: [20, 20, 24], cor: (xx, yy) => (hp(xx, yy, 451) < 0.3 ? [150, 154, 166] : [110, 112, 122]) };
    }
    function portao(o) {
      const [, x0, y0, x1, y1] = o, U = S / 8, m = caixa(P8(x0), P8(y0), P8(x1), P8(y1), PW, PH); if (!m) return { m }; m.d.fill(1);
      const T = Math.max(3 * U, Math.round(m.w * 0.16));
      return { m, contorno: [24, 20, 20], cor: (xx, yy, i, j) => {
        if (i < T || i >= m.w - T) { if (j < U * 1.5) return [150, 140, 128]; return ((j >> 2) + (i >> 2)) & 1 ? [108, 100, 94] : [126, 118, 110]; }      // as torres de pedra
        if (j < 2 * U) return [70, 70, 78];                                                                                                          // o alto da grade levantada
        return (i - T) % Math.max(2, Math.round(2 * U)) === 0 || j % Math.max(3, Math.round(3 * U)) === 0 ? [88, 90, 100] : [40, 36, 34];
      } };
    }
    /* (lote 423) as peças de cada bioma: ['flora', x, y, tipo, semente] — o cacto, a ossada, o cupinzeiro, o líquen, o
       tronco caído, a samambaia, a fumarola, a concha, a alga, o galho retorcido, a flor grande, o cipó, a raiz do mangue,
       o cogumelo gigante, os cristais e o pico de gelo */
    function flora(o) {
      const [, x, y, tipo, sd0] = o, U = S / 8, X = P8(x), Y = P8(y), sd = sd0 || Math.round((x + QX) * 13 + (y + QY) * 7);
      const R = { cogumeloG: 9, cristais: 6, gelo: 6, tronco: 8, cupinzeiro: 5, samambaia: 5, raizMangue: 7, cipo: 6 }[tipo] || 4;
      const m = caixa(X - R * U - 1, Y - R * U - 1, X + R * U + 2, Y + R * U + 2, PW, PH); if (!m) return { m };
      const r = R * U, hh = (a, b) => h32(a, b, 481 + sd);
      let em;
      switch (tipo) {
        case 'cacto': em = (dx, dy) => (Math.abs(dx) < 1.1 * U && Math.abs(dy) < 3.6 * U) ? (Math.abs(dx) < 0.4 * U ? 'l' : 'v') : ((Math.abs(dy + 0.6 * U) < 0.7 * U && Math.abs(dx) < 2.6 * U) || (Math.abs(Math.abs(dx) - 2.2 * U) < 0.7 * U && dy < -0.2 * U && dy > -2.4 * U)) ? 'v' : null; break;
        case 'ossada': em = (dx, dy) => (Math.abs(dy) < 0.5 * U && Math.abs(dx) < 3 * U) || (Math.abs(dy - 1.2 * U) < 0.4 * U && Math.abs(dx) < 2.2 * U) || (Math.abs(dy + 1.2 * U) < 0.4 * U && Math.abs(dx) < 2.2 * U) || Math.hypot(dx - 3 * U, dy) < 1.3 * U ? 'o' : null; break;
        case 'cupinzeiro': em = (dx, dy) => { const d = Math.hypot(dx, dy * 1.3); return d < r * 0.75 ? (d < r * 0.25 ? 'l' : hh(Math.round(dx), Math.round(dy)) < 0.2 ? 'e' : 'c') : null; }; break;
        case 'liquen': em = (dx, dy) => { const d = Math.hypot(dx, dy); return d < r * 0.9 && hh(Math.round(dx / U), Math.round(dy / U)) < 0.7 ? (d < r * 0.4 ? 'L' : 'q') : null; }; break;
        case 'tronco': em = (dx, dy) => { const a = 0.4 + (sd % 5) * 0.5, t = dx * Math.cos(a) + dy * Math.sin(a), n = -dx * Math.sin(a) + dy * Math.cos(a); if (Math.abs(t) > r || Math.abs(n) > 1.6 * U) return null; if (Math.abs(Math.abs(t) - r) < 1.2 * U) return 'e'; return Math.abs(n) < 0.5 * U ? 'l' : 'c'; }; break;
        case 'samambaia': em = (dx, dy) => { for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + sd, t = dx * Math.cos(a) + dy * Math.sin(a), n = -dx * Math.sin(a) + dy * Math.cos(a); if (t > 0 && t < r && Math.abs(n) < (r - t) * 0.35 + 0.4) return (Math.abs(n) < 0.5 ? 'L' : 'v'); } return null; }; break;
        case 'fumarola': em = (dx, dy) => { const d = Math.hypot(dx, dy); return d < r * 0.9 ? (d < r * 0.35 ? 'f' : d < r * 0.55 ? 'b' : 'k') : null; }; break;
        case 'concha': em = (dx, dy) => { const d = Math.hypot(dx, dy * 1.2); return d < 2 * U && dy < 1 * U ? (Math.round(Math.atan2(dy, dx) * 3) % 2 ? 's' : 'S') : null; }; break;
        case 'alga': em = (dx, dy) => { for (let k = 0; k < 3; k++) { const ox = (k - 1) * 1.6 * U + Math.sin(dy / (1.5 * U) + k) * U; if (Math.abs(dx - ox) < 0.6 * U && Math.abs(dy) < r * 0.9) return 'a'; } return null; }; break;
        case 'galho': em = (dx, dy) => { for (let k = 0; k < 4; k++) { const a = k * 1.6 + sd, aa = a + Math.sin(Math.hypot(dx, dy) / (2 * U)) * 0.6, t = dx * Math.cos(aa) + dy * Math.sin(aa), n = -dx * Math.sin(aa) + dy * Math.cos(aa); if (t > 0 && t < r && Math.abs(n) < 0.6 * U) return 'g'; } return Math.hypot(dx, dy) < 1.2 * U ? 'g' : null; }; break;
        case 'florGrande': em = (dx, dy) => { const d = Math.hypot(dx, dy), a = Math.atan2(dy, dx); if (d < 1.1 * U) return 'y'; return d < r * (0.65 + 0.3 * Math.cos(a * 5)) ? 'p' : null; }; break;
        case 'cipo': em = (dx, dy) => { const ox = Math.sin(dy / (2 * U) + sd) * 2 * U; if (Math.abs(dx - ox) < 0.6 * U && Math.abs(dy) < r) return 'v'; if (Math.abs(dx - ox - 1.2 * U) < 0.9 * U && Math.abs((dy + r) % (3 * U)) < 1 * U && Math.abs(dy) < r) return 'L'; return null; }; break;
        case 'raizMangue': em = (dx, dy) => { const d = Math.hypot(dx, dy); if (d < 1.6 * U) return 'c'; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + sd * 0.3, t = dx * Math.cos(a) + dy * Math.sin(a), n = -dx * Math.sin(a) + dy * Math.cos(a); if (t > 0 && t < r && Math.abs(n - Math.sin(t / (2 * U)) * U) < 0.55 * U) return 'c'; } return null; }; break;
        case 'cogumeloG': em = (dx, dy) => { const d = Math.hypot(dx, dy); if (d < r * 0.95) { const sp = hh(Math.round((dx + 50) / (2.5 * U)), Math.round((dy + 50) / (2.5 * U))) < 0.3 && ((Math.round(dx) + Math.round(dy)) % 3 === 0); return sp ? 'S' : d > r * 0.8 ? 'M' : 'm'; } return null; }; break;
        case 'cristais': em = (dx, dy) => { for (let k = 0; k < 4; k++) { const a = -Math.PI / 2 + (k - 1.5) * 0.45, L = r * (0.6 + hh(k, 1) * 0.4), t = dx * Math.cos(a) + dy * Math.sin(a), n = -dx * Math.sin(a) + dy * Math.cos(a); if (t > -0.5 * U && t < L && Math.abs(n) < (L - t) * 0.28 + 0.5) return n < 0 ? 'Q' : 'q2'; } return null; }; break;
        case 'gelo': em = (dx, dy) => { for (let k = 0; k < 3; k++) { const ox = (k - 1) * 2.4 * U, L = r * (0.7 + hh(k, 2) * 0.3), t = -(dy) + r * 0.4, n = dx - ox; if (t > 0 && t < L && Math.abs(n) < (L - t) * 0.3 + 0.5) return n < 0 ? 'I' : 'i'; } return null; }; break;
        default: em = (dx, dy) => (Math.hypot(dx, dy) < 2.5 * U ? 'v' : null);
      }
      const COR = { l: [120, 170, 90], v: [62, 120, 56], o: [226, 218, 196], c: [150, 104, 60], e: [92, 62, 36], L: [150, 190, 110], q: [178, 188, 150], f: [255, 196, 90], b: [220, 90, 40], k: [60, 52, 50],
        s: [240, 206, 186], S: [250, 236, 226], a: [56, 110, 70], g: [70, 56, 74], y: [250, 220, 80], p: [230, 80, 120], m: [150, 70, 170], M: [96, 44, 112], Q: [190, 230, 250], q2: [120, 170, 220], I: [220, 240, 250], i: [150, 196, 230] };
      if (tipo === 'florGrande') COR.p = [[230, 80, 120], [250, 150, 60], [170, 100, 230], [240, 230, 90]][sd % 4];
      if (tipo === 'cogumeloG' && sd % 2) { COR.m = [210, 60, 50]; COR.M = [150, 40, 36]; }
      const pega = (xx, yy) => em(xx + 0.5 - X, yy + 0.5 - Y);
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) if (pega(m.x0 + i, m.y0 + j)) m.d[j * m.w + i] = 1;
      return { m, contorno: tipo === 'liquen' || tipo === 'alga' ? null : [30, 24, 22], cor: (xx, yy) => { const c = COR[pega(xx, yy)] || [128, 128, 128], f = 0.92 + 0.14 * hp(xx, yy, 487); return [c[0] * f, c[1] * f, c[2] * f]; } };
    }
    const FAZ = { mf: muroF, tf: torreF, fac: fachadaF, run: runasF, fal: quedaF, pal: palicadaF, disco: discoF, pag: pagodeF, chi: chifreF, arc: arcosF, cm: margem, cp: comporta, navio, flora, X: prisao, F: boneco, V: guindaste, S: placa, d: tocha, i: teia, r: raizes, j: gradeChao, w: porta, z: corrente, m: portao, O: mosaico, Q: banco, A: canteiro, I: hera, Y: moradia, M: muro, x: cerca, h: casa, b: predio, q: torreQ, o: torreR, c: cupula, W: muralha, B: ponte, E: escada, T: arvore, s: barraca, v: barco, f: fonte, R: matacao, J: juncos, Z: flores, K: cogumelos, U: trilho, u: bonde, C: cristal, N: cano, H: chamine, D: levadica, P: posto, p: poco, k: carroca, e: estatua, a: caixas, l: varal, g: forca, t: torii, n: lanterna, G: tapete };
    const tetosR = [], RUI = PecasRuina.fazer({ S, PW, PH, caixa, h32, vnoise, q, tetos: tetosR, vazioAt: (x, y) => x >= 0 && y >= 0 && x < PW && y < PH && lab[y * PW + x] === 86, chaoAt: (x, y) => { const k = (y * PW + x) * 4; return [D[k], D[k + 1], D[k + 2]]; } }); Object.assign(FAZ, RUI);
    const SOMBRA = { ...PecasRuina.SOMBRA, mf: [4, 2, 0.6], tf: [7, 3, 0.55], fac: [2, 4, 0.6], run: [0, 0, 1], fal: [0, 0, 1], pal: [3, 2, 0.6], disco: [4, 9, 0.5], pag: [7, 3, 0.55], chi: [7, 3, 0.55], arc: [0, 3, 0.6], cm: [0, 1, 0.75], cp: [0, 0, 1], navio: [3, 4, 0.6], flora: [1, 1, 0.7], X: [2, 3, 0.6], F: [1, 1, 0.65], V: [1, 2, 0.6], S: [1, 1, 0.7], d: [0, 0, 1], i: [0, 0, 1], r: [0, 0, 1], j: [0, 0, 1], w: [0, 1, 0.7], z: [1, 1, 0.75], m: [2, 3, 0.6], O: [0, 0, 1], A: [0, 0, 1], I: [0, 0, 1], Q: [1, 1, 0.7], G: [0, 0, 1], E: [0, 0, 1], Y: [2, 3, 0.6], R: [1, 2, 0.6], M: [1, 2, 0.55], x: [1, 1, 0.7], h: [2, 3, 0.62], b: [3, 4, 0.62], q: [4, 5, 0.55], o: [3, 4, 0.55], c: [3, 4, 0.6], W: [3, 4, 0.6], B: [0, 3, 0.55], T: [2, 3, 0.55], s: [1, 2, 0.6], v: [1, 2, 0.6], f: [1, 2, 0.6], J: [1, 1, 0.8], Z: [0, 1, 0.85], K: [1, 1, 0.7], U: [0, 0, 1], u: [1, 2, 0.6], C: [2, 3, 0.55], N: [1, 2, 0.65], H: [2, 3, 0.55], D: [0, 2, 0.6], P: [2, 3, 0.55], p: [1, 1, 0.6], k: [1, 2, 0.6], e: [2, 3, 0.6], a: [1, 2, 0.6], l: [0, 1, 0.35], g: [2, 2, 0.6], t: [1, 2, 0.6], n: [1, 1, 0.5] };
    const ORDEM = { mf: 5, tf: 6, fac: 4.5, run: 0.14, fal: 1.2, pal: 4.9, disco: 8.6, pag: 6, chi: 6.05, arc: 0.04, cm: -0.5, cp: 1.05, navio: 0.9, flora: 7.55, X: 2.9, F: 3.3, V: 3.4, S: 7.3, d: 7.4, i: 7.45, r: 0.3, j: 0.13, w: 4.2, z: 7.35, m: 4.3, O: 0.12, A: 0.15, Q: 6.8, I: 3.6, G: 0.1, E: 0.05, Y: 2.5, M: 4, x: 0.5, B: 0, W: 1, h: 2, c: 2.5, b: 3, q: 5, o: 6, s: 7, v: 7, f: 7, R: 7.5, Z: 7.6, K: 7.7, J: 7.8, T: 8, y: 9, U: 0.2, u: 0.3, N: 3.5, H: 5.5, C: 6.5, D: 0.1, P: 4.5, p: 2.8, k: 3.2, e: 3.3, a: 3.1, l: 1.5, g: 3.4, t: 6.6, n: 7.2 };
    // (lote 428) a escadinha solta: no relevo baixo do campo, a beira de lado (ou a que cai para o norte) não tem face para ver,
    // e a escada ficava parada no meio da rua, sem barranco nenhum. Ela só aparece onde há um muro ou um barranco à vista.
    let baixo = false; if (px.alt && !px.arrimo) { const A = altDe(px); if (A) { baixo = true; for (let k = 0; k < A.length && baixo; k++) if (A[k] > 2 || A[k] < -2) baixo = false; } }
    const solta = o => baixo && o[0] === 'E' && (o[6] === 'escada' || o[6] === 'rampa') && 'ols'.includes(o[7] || 'x');
    const lista = px.o.filter(o => Array.isArray(o) && !solta(o) && (FAZ[o[0]] || o[0] === 'y')).slice(0, 40000).sort((a, b) => (PecasRuina.tem(a[0]) ? PecasRuina.ordem(a) : ORDEM[a[0]]) - (PecasRuina.tem(b[0]) ? PecasRuina.ordem(b) : ORDEM[b[0]]));
    const chamines = [];
    // (lote 279) a chaminé fica numa ponta da cumeeira (não mais na frente do telhado)
    const chamPos = o => { const a = o[3] * Math.PI / 180, tx = -Math.sin(a), ty = Math.cos(a), lado = h32(Math.round((o[1] + QX) * 10), Math.round((o[2] + QY) * 10), 13) < 0.5 ? -1 : 1, l = P8(o[4]) * 0.3 * lado; return [Math.round(P8(o[1]) + tx * l + Math.cos(a) * 1.5), Math.round(P8(o[2]) + ty * l + Math.sin(a) * 1.5)]; };
    // (lote 400) a sombra pela hora: de manhã cai comprida para o oeste, à tarde para o leste; ao meio-dia, curta; de noite, quase nada
    const HS = { dia: [1, 1], amanhecer: [-2.4, 0.8], entardecer: [2.4, 0.8], noite: [0.45, 0.45], breu: [0.3, 0.3] }[px.hora || (px.noite ? 'noite' : 'dia')] || [1, 1];
    const ALTO = new Set('YRMhbqocWTsvfZKHCDNj'.split('').concat(['mf', 'tf', 'fac', 'pal', 'pag', 'chi', ...PecasRuina.EM_PE])), alto = new Uint8Array(PW * PH);
    for (const o of lista) {
      if (o[0] === 'y') continue;
      let r; try { r = FAZ[o[0]](o); } catch (e) { continue; }
      if (!r || !r.m) continue;
      const [dx0, dy0, f] = SOMBRA[o[0]], dx = dx0 * HS[0], dy = dy0 * HS[1], passos = Math.max(1, Math.round(Math.max(Math.abs(dx), Math.abs(dy))));
      for (let st = 1; st <= passos; st++) sombra(r.m, Math.round(dx * st / passos), Math.round(dy * st / passos), f);      // a sombra comprida: a peça arrastada
      if (ALTO.has(o[0])) { const m = r.m; for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) if (m.d[j * m.w + i]) { const x = m.x0 + i, y = m.y0 + j; if (x >= 0 && y >= 0 && x < PW && y < PH) alto[y * PW + x] = 1; } }
      pinta(r.m, r.cor, r.contorno !== undefined ? r.contorno : (o[0] === 'W' || o[0] === 'o' || o[0] === 'E' ? null : PAL.O0));
      if (PecasRuina.tem(o[0])) { const m = r.m; for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) { const n = j * m.w + i; if (!m.d[n] || (r.agua && r.agua[n])) continue; const k = (m.y0 + j) * PW + m.x0 + i; if (lab[k] === 97) lab[k] = 102; } }      // (lote 497) o que a ruína cobre não é mais água
      if (o[0] === 'h' && o[6] !== 'ruina' && h32(Math.round((o[1] + QX) * 10), Math.round((o[2] + QY) * 10), 9) < 0.42) chamines.push(o);
    }
    // as chaminés (3x3, a boca escura)
    for (const o of chamines) {
      const [X, Y] = chamPos(o);
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const x = X + i - 1, y = Y + j - 1; if (x >= 0 && y >= 0 && x < PW && y < PH) put(y * PW + x, i === 1 && j === 1 ? PAL.O0 : PAL.K2); }
      for (let i = 0; i < 3; i++) { const x = X + i - 1, y = Y + 2; if (x >= 0 && y < PH) put(y * PW + x, PAL.K0); }
    }
    /* (lote 279) A fachada vista de cima: a porta na beira da frente (a da rua), com o degrau de pedra do lado de fora;
       em parte das casas, um toldo listrado sobre a porta ou uma água-furtada (a janelinha no telhado da frente). */
    const naCasa = (o, t0, t1, s0, s1, cor) => {
      const a = o[3] * Math.PI / 180, nx = Math.cos(a), ny = Math.sin(a), tx = -ny, ty = nx, X = P8(o[1]), Y = P8(o[2]);
      const cs = [[t0, s0], [t1, s0], [t0, s1], [t1, s1]].map(([t, s2]) => [X + tx * t + nx * s2, Y + ty * t + ny * s2]);
      const xa = Math.floor(Math.min(...cs.map(c => c[0]))), xb = Math.ceil(Math.max(...cs.map(c => c[0]))), ya = Math.floor(Math.min(...cs.map(c => c[1]))), yb = Math.ceil(Math.max(...cs.map(c => c[1])));
      for (let y = Math.max(0, ya); y <= Math.min(PH - 1, yb); y++) for (let x = Math.max(0, xa); x <= Math.min(PW - 1, xb); x++) {
        const dx = x + 0.5 - X, dy = y + 0.5 - Y, t = dx * tx + dy * ty, s2 = dx * nx + dy * ny;
        if (t >= t0 && t < t1 && s2 >= s0 && s2 < s1) { const c = typeof cor === 'function' ? cor(t - t0, s2 - s0) : cor; if (c) put(y * PW + x, c); }
      }
    };
    for (const o of lista) {
      if (o[0] !== 'h') continue;
      const hd = P8(o[5]) / 2, hw = P8(o[4]) / 2, hs = k => h32(Math.round((o[1] + QX) * 10), Math.round((o[2] + QY) * 10), k);
      const dp = Math.round((hs(31) - 0.5) * hw * 0.5);                                   // a porta, perto do meio da frente
      naCasa(o, dp - 1.5, dp + 1.5, -hd - 2, -hd, PAL.Q2);                                 // o degrau
      naCasa(o, dp - 1, dp + 1, -hd - 0.6, -hd + 0.6, PAL.M0);                             // a porta
      if (hs(33) < 0.3) {                                                                  // o toldo listrado
        const tc = TOLDOS[Math.floor(hs(34) * TOLDOS.length) % TOLDOS.length];
        naCasa(o, dp - hw * 0.45 - 1, dp + hw * 0.45 + 1, -hd - 3, -hd - 1, (t) => (Math.floor(t / 2) % 2 ? tc[1] : tc[0]));
      } else if (o[5] >= 4 && hs(35) < 0.55) {                                             // a água-furtada no telhado da frente
        const dt = Math.round((hs(36) - 0.5) * hw);
        naCasa(o, dt - 2, dt + 2, -hd * 0.62, -hd * 0.62 + 3, (t, s2) => (s2 < 1 ? PAL.K1 : t >= 1 && t < 3 ? (px.noite ? PAL.Y0 : PAL.W1) : PAL.K2));
      }
    }
    // (lote 400) a sombra de contato: o chão escurece um pouco junto do pé das árvores, pedras, casas e muros (cola no chão)
    // (lote 502: a conta por linhas — o mesmo resultado, muito mais rápido nas cidades grandes)
    const L3 = new Uint8Array(PW * PH), L5 = new Uint8Array(PW * PH); for (let y = 0; y < PH; y++) for (let x = 0, k = y * PW; x < PW; x++, k++) if (alto[k]) { for (let i = Math.max(0, x - 2); i <= Math.min(PW - 1, x + 2); i++) { const n = y * PW + i; L5[n]++; if (i >= x - 1 && i <= x + 1) L3[n]++; } }
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const k = y * PW + x; if (alto[k] || lab[k] === 97 || lab[k] === 73) continue;
      let n1 = L3[k], n2 = L5[k]; if (y > 0) { n1 += L3[k - PW]; n2 += L5[k - PW]; } if (y > 1) n2 += L5[k - 2 * PW]; if (y < PH - 1) { n1 += L3[k + PW]; n2 += L5[k + PW]; } if (y < PH - 2) n2 += L5[k + 2 * PW]; n2 -= n1;
      if (n1 || n2) escurece(k, 1 - Math.min(0.24, n1 * 0.03 + n2 * 0.008));
    }
    // (lote 400) o tom de cada bioma: o deserto mais quente, a neve mais fria, o pântano esverdeado, o vulcão avermelhado
    const TOM = { deserto: [1.06, 1.0, 0.9], neve: [0.94, 0.99, 1.08], tundra: [0.96, 0.99, 1.05], pantano: [0.95, 1.03, 0.92], vulcao: [1.08, 0.94, 0.9], cinzas: [1.03, 0.96, 0.94], selva: [0.96, 1.04, 0.95], outono: [1.05, 0.99, 0.9] };
    for (const b of Array.isArray(px.bios) ? px.bios : []) {
      const t = TOM[b[0]]; if (!t) continue;
      const x0 = Math.max(0, Math.round(b[1] * S)), y0 = Math.max(0, Math.round(b[2] * S)), x1 = Math.min(PW, Math.round((b[1] + b[3]) * S)), y1 = Math.min(PH, Math.round((b[2] + b[4]) * S));
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const k = (y * PW + x) * 4; D[k] = Math.min(255, D[k] * t[0]); D[k + 1] = Math.min(255, D[k + 1] * t[1]); D[k + 2] = Math.min(255, D[k + 2] * t[2]); }
    }
    if (px.est === 'outono') for (let k = 0; k < D.length; k += 4) { D[k] = Math.min(255, D[k] * 1.04); D[k + 2] = D[k + 2] * 0.93; }
    // (lote 400) a névoa baixa: nas valas, nos brejos e no pântano, um véu claro em manchas (parado; com a animação, ele anda)
    const altN = px.alt ? altDe(px) : null, qN = px.q || 2, BN = S / qN;
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const k = y * PW + x, v = lab[k];
      const baixo = altN ? altN[Math.min(px.H * qN - 1, (y / BN) | 0) * px.W * qN + Math.min(px.W * qN - 1, (x / BN) | 0)] < 0 : false;
      if (!((baixo && !px.arrimo && !px.ra) || v === 98 || v === 108 || v === 121)) continue;
      const nv = vnoise(x, y, 14, 171) * 0.7 + vnoise(x, y, 5, 173) * 0.3;
      if (nv < 0.45) continue;
      const a = Math.min(0.32, (nv - 0.45) * 0.9) * (baixo ? 1.2 : 0.8), i4 = k * 4;
      D[i4] = D[i4] + (226 - D[i4]) * a; D[i4 + 1] = D[i4 + 1] + (232 - D[i4 + 1]) * a; D[i4 + 2] = D[i4 + 2] + (240 - D[i4 + 2]) * a;
    }
    // (lote 259) a noite: tudo escurece e azula; as janelas das casas e os lampiões acendem
    if (px.noite) {
      for (let k = 0; k < D.length; k += 4) { D[k] = D[k] * 0.72; D[k + 1] = D[k + 1] * 0.76; D[k + 2] = Math.min(255, D[k + 2] * 0.9 + 6); }
      const acende = (x, y) => { if (x < 0 || y < 0 || x >= PW || y >= PH) return; put(y * PW + x, hp(x, y, 3) < 0.5 ? PAL.Y0 : [255, 190, 90]); };
      for (const o of lista) {
        if (o[0] !== 'h' && o[0] !== 'b') continue;
        if (h32(Math.round((o[1] + QX) * 10), Math.round((o[2] + QY) * 10), 5) < 0.3) continue;              // umas casas dormem
        if (o[0] === 'h') {
          const a = o[3] * Math.PI / 180, fx = Math.cos(a), fy = Math.sin(a), X = P8(o[1]) - fx * P8(o[5]) * 0.5, Y = P8(o[2]) - fy * P8(o[5]) * 0.5;
          const ox = -fy, oy = fx, l = P8(o[4]) * 0.25;
          acende(Math.round(X + ox * l), Math.round(Y + oy * l)); acende(Math.round(X - ox * l), Math.round(Y - oy * l));
        } else { const X0 = P8(o[1]), X1 = P8(o[3]), Y1 = Math.round(P8(o[4])) - 1; for (let x = X0 + 3; x < X1 - 2; x += 5) acende(Math.round(x), Y1); }
      }
    }
    // os lampiões: o halo em losango e a luz
    for (const o of lista) {
      if (o[0] !== 'y') continue;
      const X = Math.round(P8(o[1])), Y = Math.round(P8(o[2]));
      for (const [rr, f] of px.noite ? [[9, 1.5], [6, 1.6], [3, 1.5]] : [[5, 1.10], [3, 1.18]]) for (let j = -rr; j <= rr; j++) for (let i = -rr; i <= rr; i++) {
        if (Math.abs(i) + Math.abs(j) > rr) continue; const x = X + i, y = Y + j; if (x < 0 || y < 0 || x >= PW || y >= PH) continue;
        const k = (y * PW + x) * 4; D[k] = Math.min(255, D[k] * f + 10); D[k + 1] = Math.min(255, D[k + 1] * f + 6); D[k + 2] = Math.min(255, D[k + 2] * f);
      }
      for (const [i, j] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { const x = X + i, y = Y + j; if (x >= 0 && y >= 0 && x < PW && y < PH) put(y * PW + x, PAL.O0); }
      if (X >= 0 && Y >= 0 && X < PW && Y < PH) put(Y * PW + X, PAL.Y0);
    }
    // (lote 408) o vazio das arenas do céu e do espaço: no espaço, o fundo preto-azulado com as estrelas; no céu aberto
    // (as ilhas, as plataformas suspensas, a ponte, o topo da torre), o azul lá embaixo com as nuvens
    // (lote 468) o pedacinho de chão que sobrava em cada canto do mapa vira céu
    if (px.ceu) for (const i0 of [0, PW - 1, (PH - 1) * PW, PH * PW - 1]) { if (lab[i0] === 86) continue; const f = [i0], ja = new Set(f); while (f.length && ja.size <= S * S * 1.6) { const i = f.pop(), x = i % PW; for (const k of [x ? i - 1 : -1, x < PW - 1 ? i + 1 : -1, i - PW, i + PW]) if (k >= 0 && k < lab.length && lab[k] !== 86 && !ja.has(k)) { ja.add(k); f.push(k); } } if (ja.size <= S * S * 1.6) for (const i of ja) lab[i] = 86; }
    if (px.ceu) for (let i = 0; i < lab.length; i++) {
      if (lab[i] !== 86) continue;
      const x = i % PW, y = (i / PW) | 0;
      if (px.ceu === 'espaco') {
        const neb = vnoise(x, y, 22, 401), r = hp(x, y, 403);
        let c = [8 + neb * 18, 10 + neb * 8, 22 + neb * 30];
        if (r < 0.004) c = [255, 255, 255]; else if (r < 0.009) c = [170, 190, 255]; else if (r < 0.011) c = [255, 220, 170];
        put(i, c);
      } else {
        // (lote 468) as nuvens têm volume: a beira de cima clara, a de baixo na sombra
        const nv = Y => vnoise(x, Y, 18, 405) * 0.7 + vnoise(x + 7, Y, 6, 407) * 0.3, nuvem = nv(y), f = vnoise(x, y, 60, 409);
        put(i, nuvem > 0.6 ? (nv(y - 3) <= 0.6 ? [226, 234, 246] : nv(y + 3) <= 0.6 ? [122, 142, 182] : nuvem > 0.7 ? [204, 215, 234] : [168, 184, 212]) : [34 + f * 26 + nuvem * 22, 56 + f * 30 + nuvem * 24, 98 + f * 34 + nuvem * 30]);
      }
    }
    if (px.ceu) try { ilhasFundas(D, lab, PW, PH, S, put, px.ceu === 'espaco'); } catch (e) { console.error(e); }
    // (lote 406) debaixo da terra: as faces das paredes (da rocha e dos muros), as rachaduras, o musgo, as correntes e as teias
    // (lote 423) na primavera, as floreiras com flores na frente (o lado de baixo) das casas e dos prédios
    if (px.est === 'primavera') for (const o of lista) {
      if (o[0] !== 'b' && o[0] !== 'h') continue;
      const box = o[0] === 'b' ? [P8(o[1]), P8(o[2]), P8(o[3]), P8(o[4])] : (() => { const a = (o[3] || 0) % 180 !== 0, l = P8(a ? o[5] : o[4]) / 2, f = P8(a ? o[4] : o[5]) / 2; return [P8(o[1]) - l, P8(o[2]) - f, P8(o[1]) + l, P8(o[2]) + f]; })();
      const yb = Math.round(box[3]), hb = Math.max(2, Math.round(S / 6)), passo = Math.max(6, Math.round(S * 0.8));
      for (let x = Math.round(box[0]) + 3; x + 4 < box[2] - 2; x += passo) {
        if (hp(x, yb, 517) < 0.4) continue;
        for (let dy = 0; dy < hb; dy++) for (let dx = 0; dx < Math.max(4, Math.round(S / 3)); dx++) { const X = x + dx, Y = yb + dy; if (X >= 0 && Y >= 0 && X < PW && Y < PH) put(Y * PW + X, dy === 0 ? [[240, 90, 120], [250, 210, 70], [250, 250, 250], [190, 130, 240]][(x + dx) % 4] : [110, 70, 40]); }
      }
    }
    if (px.sub) { try { masmorraArte(D, lab, PW, PH, put, alto); } catch (e) { console.error(e); } }
    // (lote 404) onde a lava encontra a água: a beira da água vira pedra escura (com fendas acesas) e ali sai vapor
    const vaporL = [];
    if (lab.includes(76)) for (let y = 1; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) {
      const i = y * PW + x; if (lab[i] !== 97) continue;
      let lv = false; for (let dy = -2; dy <= 2 && !lv; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < PW && Y < PH && lab[Y * PW + X] === 76) { lv = true; break; } }
      if (!lv) continue;
      put(i, hp(x, y, 251) < 0.12 ? [222, 96, 34] : hp(x, y, 252) < 0.5 ? [52, 46, 46] : [68, 60, 58]);
      if (vaporL.length < 400 && hp(x, y, 253) < 0.12) vaporL.push(x, y);
    }
    g.putImageData(im, 0, 0);
    // (lote 260) o que mexe: uns pontos da água (os brilhos), os lampiões (a chama) e as chaminés (a fumaça)
    const agua = [];
    for (let k = 0, n = 0; k < lab.length; k++) if (lab[k] === 97 || lab[k] === 76) { if (hp(k % PW, (k / PW) | 0, 11) < 0.035 && n++ < 6000) { const x = k % PW, y = (k / PW) | 0; agua.push(x, y, lab[k] === 76 ? 1 : tintaAgua(x, y)); } }
    // (lote 325) o enxofre: as bolhas na água amarela e no lodo, e a névoa amarela que passa por cima
    const bolhas = [], nevoaY = [];
    for (let k = 0, n = 0; k < lab.length && n < 900; k++) { const v = lab[k]; if (v !== 121 && !(v === 97 && agua.length && hp(k % PW, (k / PW) | 0, 109) < 0.5)) continue; const x = k % PW, y = (k / PW) | 0; if (hp(x, y, 111) >= 0.006) continue; if (v === 97 && tintaAgua(x, y) !== 2) continue; bolhas.push(x, y); n++; }
    for (let gy = 0; gy < CH_; gy += 3) for (let gx = 0; gx < CW_; gx += 3) { const gi = gy * CW_ + gx; if (dYg[gi] <= 2 && nevoaY.length < 600 && h32(gx, gy, 113) < 0.45) nevoaY.push(gx * B + B / 2, gy * B + B / 2); }
    // (lote 271) o vento e a vida: as copas das árvores, uns pontos de grama e se é noite
    const grama = [];
    for (let k = 0, n = 0; k < lab.length; k++) { const v = lab[k]; if ((v === 103 || v === 106 || v === 46 || v === 83) && hp(k % PW, (k / PW) | 0, 13) < 0.012 && n++ < 4000) grama.push(k % PW, (k / PW) | 0); }
    const copas = lista.filter(o => o[0] === 'T').slice(0, 1500).map(o => [P8(o[1]), P8(o[2]), P8(o[3] || 0.9)]);
    const beirais = [];
    // (lote 404) os beirais dos telhados (a beira de baixo), de onde pinga a chuva
    for (let y = 1; y < PH - 2; y++) for (let x = 0; x < PW; x++) { const i = y * PW + x; if (beirais.length < 900 && alto[i] && !alto[i + PW] && lab[i + PW] !== 97 && hp(x, y, 255) < 0.18) beirais.push(x, y + 1); }
    // (lote 402) a névoa que anda (sobre as valas e os brejos) e os pontos onde a chuva faz poça (terra, estrada, lama)
    const nevoaB = [], pocas = [];
    for (let y = 6; y < PH; y += 12) for (let x = 6; x < PW; x += 12) {
      const k = y * PW + x, v = lab[k];
      const baixo = altN ? altN[Math.min(px.H * qN - 1, (y / BN) | 0) * px.W * qN + Math.min(px.W * qN - 1, (x / BN) | 0)] < 0 : false;
      if (!((px.ceu === 'espaco' || abis) && v === 86) && (baixo || v === 98 || v === 108 || (px.sub && v !== 107 && v !== 75 && v !== 97 && hp(x, y, 224) < 0.3)) && nevoaB.length < 800 && hp(x, y, 223) < 0.55) nevoaB.push(x, y);      // (lote 406: e o chão da masmorra)
    }
    for (let y = 4; y < PH; y += 9) for (let x = 4; x < PW; x += 9) {
      const k = y * PW + x, v = lab[k]; if (pocas.length >= 360 || cobre[k] || !(v === 116 || v === 101 || v === 108 || v === 109)) continue;
      if (hp(x, y, 225) < (v === 101 ? 0.16 : 0.08)) pocas.push(x + Math.round((hp(x, y, 226) - 0.5) * 6), y + Math.round((hp(x, y, 227) - 0.5) * 6), 2 + Math.floor(hp(x, y, 228) * 3));
    }
    // (lote 403) os telhados por cima das casas abertas: cada pedaço de assoalho fechado (que não encosta na beira do mapa)
    // é uma casa; o telhado dela fica pronto numa tela própria e o desenho da cena põe por cima dos tokens, até alguém entrar.
    const tetos = [];
    try {
      const CH_ = H * q, vist = new Uint8Array(chao.length), WW = 119;
      for (let i0 = 0; i0 < chao.length && tetos.length < 60; i0++) {
        if (chao[i0] !== WW || vist[i0]) continue;
        const pilha = [i0], cel = []; vist[i0] = 1; let beira = false, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
        while (pilha.length) {
          const k2 = pilha.pop(), cx = k2 % CW_, cy = (k2 / CW_) | 0; cel.push(k2);
          if (cx === 0 || cy === 0 || cx === CW_ - 1 || cy === CH_ - 1) beira = true;
          x0 = Math.min(x0, cx); y0 = Math.min(y0, cy); x1 = Math.max(x1, cx); y1 = Math.max(y1, cy);
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = cx + dx, Y = cy + dy; if (X < 0 || Y < 0 || X >= CW_ || Y >= CH_) continue; const k3 = Y * CW_ + X; if (!vist[k3] && chao[k3] === WW) { vist[k3] = 1; pilha.push(k3); } }
        }
        if (beira || cel.length < 8 || cel.length > 2500 || cel.length > chao.length * 0.3) continue;
        // (lote 406) só é casa o assoalho no meio do lado de fora: se em volta dele (2 subcélulas) tem vazio, rocha ou chão
        // de masmorra, é uma sala de masmorra ou de caverna — sem telhado
        { let fora = 0, sub = 0; const SUB = new Set([107, 75, 68, 67, 69]);
          for (const k2 of cel) { const cx = k2 % CW_, cy = (k2 / CW_) | 0; for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) { const X = cx + dx, Y = cy + dy; if (X < 0 || Y < 0 || X >= CW_ || Y >= CH_) continue; const v = chao[Y * CW_ + X]; if (v === WW) continue; fora++; if (SUB.has(v)) sub++; } }
          if (px.sub || (fora && sub / fora > 0.25)) continue; }
        // (lote 430) o cômodo de madeira no meio de outros cômodos (a sala encostada na cozinha de ladrilho) não é uma casa: ele
        // ganhava um telhado só dele, e o jogador via a casa com um quarto tapado
        { let volta = 0, dentroDeCasa = 0; const PISOS = new Set([88, 72, 68, 67]);
          for (const k2 of cel) { const cx = k2 % CW_, cy = (k2 / CW_) | 0; for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) { const X = cx + dx, Y = cy + dy; if (X < 0 || Y < 0 || X >= CW_ || Y >= CH_) continue; const v = chao[Y * CW_ + X]; if (v === WW) continue; volta++; if (PISOS.has(v)) dentroDeCasa++; } }
          const lama = chao[0] === 108 && chao[CW_ - 1] === 108 && chao[chao.length - 1] === 108;      // (a casa por dentro feita antes desta versão)
          if (px.semTeto || (px.semTetoX != null && x0 / q >= px.semTetoX) || lama || (volta && dentroDeCasa / volta > 0.1)) continue; }
        // (lote 428) a ponte e o píer: o tablado que encosta na água não é casa (ganhavam um telhado por cima)
        { let agua = 0, volta = 0; const AG_ = new Set([97, 98, 109, 73, 76]);
          for (const k2 of cel) { const cx = k2 % CW_, cy = (k2 / CW_) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = cx + dx, Y = cy + dy; if (X < 0 || Y < 0 || X >= CW_ || Y >= CH_) continue; const v = chao[Y * CW_ + X]; if (v === WW) continue; volta++; if (AG_.has(v)) agua++; } }
          if (volta && agua / volta > 0.12) continue; }
        const dentro = new Uint8Array((x1 - x0 + 1) * (y1 - y0 + 1)), gw = x1 - x0 + 1, gh = y1 - y0 + 1;
        for (const k2 of cel) dentro[((k2 / CW_ | 0) - y0) * gw + (k2 % CW_ - x0)] = 1;
        const SB = 1, AW = gw * B + SB * 2, AH = gh * B + SB * 2, ccv = document.createElement('canvas'); ccv.width = AW; ccv.height = AH;
        const g2 = ccv.getContext('2d'), im = g2.createImageData(AW, AH), d = im.data;
        const sd = x0 * 131 + y0 * 71, opc = ['barro', 'ardosia', 'sape', 'madeira'].filter(k3 => ROOF[k3]), tel = opc[sd % opc.length] || 'barro', pal = ROOF[tel] || ROOF.barro;
        const horiz = gw >= gh, cxm = AW / 2, cym = AH / 2;
        const cobreA = (X, Y) => { const gx = Math.floor((X - SB) / B), gy = Math.floor((Y - SB) / B); return gx >= 0 && gy >= 0 && gx < gw && gy < gh && dentro[gy * gw + gx]; };
        const perto = (X, Y) => { for (let dy = -SB; dy <= SB; dy++) for (let dx = -SB; dx <= SB; dx++) if (cobreA(X + dx, Y + dy)) return true; return false; };
        for (let Y = 0; Y < AH; Y++) for (let X = 0; X < AW; X++) {
          if (!perto(X, Y)) continue;
          const ss = horiz ? Y + 0.5 - cym : X + 0.5 - cxm, tt = horiz ? X : Y, face = Math.abs(ss) < 0.75 ? 3 : ss < 0 ? 2 : 1;
          let c = telha(pal, tel, ss, tt, face, sd, X + x0 * B, Y + y0 * B);
          if (!cobreA(X, Y) || !cobreA(X + 1, Y) || !cobreA(X - 1, Y) || !cobreA(X, Y + 1) || !cobreA(X, Y - 1)) c = [c[0] * 0.6, c[1] * 0.6, c[2] * 0.6];      // o beiral
          const o2 = (Y * AW + X) * 4; d[o2] = c[0]; d[o2 + 1] = c[1]; d[o2 + 2] = c[2]; d[o2 + 3] = 255;
        }
        if (h32(sd, 3, 241) < 0.45 && AW > 10 && AH > 10) {      // a chaminé (só em parte das casas)
          const chx = Math.round(AW * (0.25 + 0.5 * h32(sd, 4, 241))), chy = Math.round(AH * (horiz ? 0.3 : 0.5));
          for (let Y = chy - 2; Y <= chy + 2; Y++) for (let X = chx - 2; X <= chx + 2; X++) { if (X < 0 || Y < 0 || X >= AW || Y >= AH) continue; const o2 = (Y * AW + X) * 4, br = Math.abs(X - chx) === 2 || Math.abs(Y - chy) === 2; const c = br ? [70, 60, 56] : Math.abs(X - chx) + Math.abs(Y - chy) <= 1 ? [30, 26, 24] : [124, 110, 100]; d[o2] = c[0]; d[o2 + 1] = c[1]; d[o2 + 2] = c[2]; d[o2 + 3] = 255; }
        }
        g2.putImageData(im, 0, 0);
        tetos.push({ cv: ccv, ax: x0 * B - SB, ay: y0 * B - SB, q, x0, y0, gw, gh, dentro });
      }
    } catch (e) { console.error(e); }
    // (lote 501) a cobertura das ruínas ganha o mesmo tom do chão (o bioma, o outono, a noite)
    for (const te of tetosR) {
      const bs = (Array.isArray(px.bios) ? px.bios : []).filter(b => TOM[b[0]]); if (!bs.length && px.est !== 'outono' && !px.noite) break;
      const g2 = te.cv.getContext('2d'), im2 = g2.getImageData(0, 0, te.cv.width, te.cv.height), E = im2.data;
      for (let j = 0; j < te.cv.height; j++) for (let i = 0; i < te.cv.width; i++) { const k = (j * te.cv.width + i) * 4; if (!E[k + 3]) continue; const X = (te.ax + i) / S, Y = (te.ay + j) / S; for (const b of bs) if (X >= b[1] && Y >= b[2] && X < b[1] + b[3] && Y < b[2] + b[4]) { const t = TOM[b[0]]; E[k] *= t[0]; E[k + 1] *= t[1]; E[k + 2] *= t[2]; } if (px.est === 'outono') { E[k] *= 1.04; E[k + 2] *= 0.93; } if (px.noite) { E[k] *= 0.72; E[k + 1] *= 0.76; E[k + 2] = E[k + 2] * 0.9 + 6; } }
      g2.putImageData(im2, 0, 0);
    }
    cv._tetos = tetos.concat(tetosR);
    // (lote 405) as janelas (para a luz que sai delas de noite): o ponto e o lado de fora
    const janelas = [];
    for (const o of lista) {
      if ((o[0] !== 'h' && o[0] !== 'b') || o[6] === 'ruina') continue;
      if (h32(Math.round((o[1] + QX) * 10), Math.round((o[2] + QY) * 10), 5) < 0.3) continue;
      if (o[0] === 'h') {
        const a = o[3] * Math.PI / 180, fx = Math.cos(a), fy = Math.sin(a), X = P8(o[1]) - fx * P8(o[5]) * 0.5, Y = P8(o[2]) - fy * P8(o[5]) * 0.5, ox = -fy, oy = fx, l = P8(o[4]) * 0.25;
        janelas.push([X + ox * l, Y + oy * l, -fx, -fy], [X - ox * l, Y - oy * l, -fx, -fy]);
      } else { const X0 = P8(o[1]), X1 = P8(o[3]), Y1 = Math.round(P8(o[4])) - 1; for (let x = X0 + 3; x < X1 - 2; x += 5) janelas.push([x, Y1 + 1, 0, 1]); }
      if (janelas.length > 600) break;
    }
    // (lote 406) debaixo da terra: onde pinga (perto das paredes) e os abismos (em pontos de arte)
    const gotas = [], abismos = (px.abismos || []).map(([x, y, w, h]) => [x * S, y * S, w * S, h * S]);
    if (px.sub) for (let y = 3; y < PH - 3; y += 5) for (let x = 3; x < PW - 3; x += 5) { const i = y * PW + x; if (lab[i] !== 107 && lab[i] !== 75 && lab[i] !== 97 && (lab[i - 3 * PW] === 107 || lab[i - 6 * PW] === 107 || lab[i - 3 * PW] === 75 || lab[i - 6 * PW] === 75) && gotas.length < 400 && hp(x, y, 319) < 0.25) gotas.push(x, y); }
    const sub = !!px.sub;
    // (lote 408) as estrelas que piscam no espaço
    const estrelas = []; if (px.ceu === 'espaco') for (let y = 2; y < PH; y += 4) for (let x = 2; x < PW; x += 4) { if (estrelas.length < 900 && lab[y * PW + x] === 86 && hp(x, y, 409) < 0.18) estrelas.push(x + Math.floor(hp(x, y, 411) * 3), y + Math.floor(hp(x, y, 413) * 3)); }
    // (lote 421) as bordas de cinema das arenas: a névoa que sobe do abismo e as cachoeiras (de lava ou de água) que
    // descem pela rocha até a poça
    const nevoaV = [], quedas = [];
    if (abis && !px.cine) for (let y = 4; y < PH; y += 9) for (let x = 4; x < PW; x += 9) { const R0 = Math.round(S * 1.5), fd = (a, b) => { const X = x + a, Y = y + b; return X < 0 || Y < 0 || X >= PW || Y >= PH || lab[Y * PW + X] === 86; }; if (nevoaV.length < 500 && hp(x, y, 461) < 0.3 && !cobre[y * PW + x] && !cobre[Math.max(0, y - 16) * PW + x] && !cobre[Math.max(0, y - 9) * PW + x] && !cobre[Math.min(PH - 1, y + 5) * PW + x] && fd(0, 0) && fd(-R0, 0) && fd(R0, 0) && fd(0, -R0 * 2) && fd(0, R0)) nevoaV.push(x, y); }      // (lote 512) só no fundo, longe da parede
    if (px.cine) {
      if (px.ceu !== 'espaco') for (let y = 4; y < PH; y += 10) for (let x = 4; x < PW; x += 10) if (lab[y * PW + x] === 86 && nevoaV.length < 800 && hp(x, y, 461) < 0.6) nevoaV.push(x, y);
      for (let x = 3; x < PW - 3; x += Math.max(6, S)) for (let y = S; y < PH - 1; y++) {
        const v = lab[y * PW + x], cima = lab[(y - 1) * PW + x];
        if ((v === 76 || v === 97) && (cima === 75 || cima === 107) && lab[(y - S) * PW + x] !== v) { if (hp(x, y, 463) < 0.5 && quedas.length < 360) quedas.push(x, y, v === 76 ? 1 : 0); y += 2 * S; }
      }
    }
    // (lote 423) a vida de cada bioma: a areia que corre com o vento, as cinzas e brasas que sobem da lava, o brilho que
    // pisca nos cristais e o pólen que flutua no mato
    const areiaP = [], cinzaP = [], brilhoP = [], polenP = [];
    for (let y = 6; y < PH; y += 14) for (let x = 6; x < PW; x += 14) {
      const v = lab[y * PW + x], hh = hp(x, y, 495);
      if (v === 65 && hh < 0.35 && areiaP.length < 1000) areiaP.push(x, y);
      else if (v === 76 && hh < 0.3 && cinzaP.length < 600) cinzaP.push(x, y);
      else if (v === 81 && hh < 0.4 && brilhoP.length < 800) brilhoP.push(x, y);
      else if ((v === 46 || v === 106) && hh < 0.1 && polenP.length < 600) polenP.push(x, y);
    }
    // (lote 488) a queda que se mexe vai só até onde a água aparece (nem na margem, nem em cima da copa da árvore)
    for (let i = 0; i < caiu.length; i += 5) if (caiu[i + 3] === 0) { const x = caiu[i], y = caiu[i + 1], h = caiu[i + 2]; let n = 0; while (n < h && y + n < PH) { const z = (y + n) * PW + x; if (lab[z] !== 97 || D[z * 4 + 2] < D[z * 4 + 1] * 0.72 || D[z * 4 + 1] < 66) break; n++; } if (n < h) { caiu[i + 2] = n; caiu[i + 4] = 1; } }
    cv._fx = { mov: px.mov || null, areiaP, cinzaP, brilhoP, polenP, bichos: (px.o || []).filter(o => Array.isArray(o) && o[0] === 'bicho').slice(0, 400).map(o => [P8(o[1]), P8(o[2]), o]), Hq: Math.round(S * 1.3), nevoaV, abis: abis && !px.cine, quedas, caiu, ondas: TING ? [] : ondasDe(lab, PW, PH), estrelas, sub, gotas, abismos, janelas, vaporL, beirais, lab, alto, nevoaB, pocas, est: px.est, grama, copas, PW, PH, agua, luzes: lista.filter(o => o[0] === 'y' || o[0] === 'd' || o[0] === 'C' || o[0] === 'P' || o[0] === 'n').slice(0, 900).map(o => [P8(o[1]), P8(o[2])]),
      fumaca: chamines.filter(o => o[6] !== 'ruina' && h32(Math.round((o[1] + QX) * 10), Math.round((o[2] + QY) * 10), 217) < 0.6).slice(0, 300).map(chamPos).concat(lista.filter(o => o[0] === 'H').slice(0, 200).map(o => [Math.round(P8(o[1])), Math.round(P8(o[2]))])), noite: !!px.noite, bolhas, nevoaY };
    /* (lote 303) O mapa vivo: os tufos de capim e as flores (que dobram com o vento), a beira da água (a espuma que vai e
       volta), a correnteza dos rios (o sentido pelo comprido da água) e a água larga (os círculos e os peixes). O rótulo de
       cada ponto fica guardado para saber o chão debaixo de um token (pegadas, a grama que abre, o respingo). */
    {
      const tufos = [], margem = [], fluxo = [], largo = [];
      // (lote 430) no mapa grande, os tufos ralam por igual (antes, o limite acabava no meio do mapa e a metade de baixo ficava lisa)
      let verde = 0; for (let k = 0; k < lab.length; k++) { const v = lab[k]; if (v === 103 || v === 46 || v === 83 || v === 106 || v === 70) verde++; }
      const lim = Math.min(0.07, 14000 / Math.max(1, verde));
      for (let k = 0, n = 0; k < lab.length && n < 16000; k++) {
        const v = lab[k], x = k % PW, y = (k / PW) | 0;
        if (v === 103 || v === 46 || v === 83 || v === 106 || v === 70) {
          const hh = hp(x, y, 29); if (hh >= lim) continue;
          if (cobre[k] || (y > 1 && cobre[k - PW]) || (y > 2 && cobre[k - 2 * PW])) continue;      // (lote 309) nada de capim por cima da árvore, da casa ou da pedra
          tufos.push(x, y, v === 83 ? 1 : (v === 106 && hh < 0.02) || hh < 0.003 ? 2 : v === 70 ? 3 : 0); n++;
        }
      }
      const ehAgua = k => lab[k] === 97;
      const corre = (x, y, dx, dy) => { let n = 0; for (let i = 1; i < 48; i++) { const xx = x + dx * i, yy = y + dy * i; if (xx < 0 || yy < 0 || xx >= PW || yy >= PH || !ehAgua(yy * PW + xx)) break; n++; } return n; };
      for (let k = 0, nm = 0, nf = 0, nl = 0; k < lab.length; k++) {
        if (lab[k] !== 97) continue;
        const x = k % PW, y = (k / PW) | 0;
        let tx = 0, ty = 0;
        if (x > 0 && !ehAgua(k - 1)) tx--; if (x < PW - 1 && !ehAgua(k + 1)) tx++; if (y > 0 && !ehAgua(k - PW)) ty--; if (y < PH - 1 && !ehAgua(k + PW)) ty++;
        if ((tx || ty) && nm < 5000 && hp(x, y, 31) < 0.16) { margem.push(x, y, tx, ty); nm++; continue; }
        if (hp(x, y, 37) >= 0.012) continue;
        // o sentido da água: a direção em que ela corre mais longe (o comprido do rio); a largura, pelo lado
        const D4 = [[1, 0], [0, 1], [1, 1], [1, -1]].map(([dx, dy]) => [dx, dy, corre(x, y, dx, dy) + corre(x, y, -dx, -dy)]);
        D4.sort((a, b) => b[2] - a[2]);
        const largura = D4[3][2];
        if (largura < 30 && D4[0][2] > largura * 1.6 && nf < 3000) { const l = Math.hypot(D4[0][0], D4[0][1]); fluxo.push(x, y, D4[0][0] / l, D4[0][1] / l); nf++; }
        else if (nl < 2000) { largo.push(x, y); nl++; }
      }
      Object.assign(cv._fx, { tufos, margem, fluxo, largo, lab, S, est: px.est || '' });
    }
    return cv;
  }

  /* ---------------- o cache (um desenho por plano e versão) ---------------- */
  const cache = new Map();
  // (lote 251) a prévia do pincel: enquanto o mestre pinta, a cena mostra este canvas no lugar do salvo
  let prev = null;
  function previa(v) { if (v !== undefined) prev = v; return prev; }
  function murosDe(sc) {
    const ms = [], c = sc.cell;
    for (const w of sc.walls || []) {
      if (w.inv || !(w.k === 'wall' || w.k === 'mureta' || (w.k === 'door' && w.secret))) continue;
      ms.push(['M', w.x1 / c, w.y1 / c, w.x2 / c, w.y2 / c, w.k === 'mureta' ? 0.3 : 0.62]);
      if (ms.length > 4000) break;
    }
    return ms;
  }
  /* (lote 428) O conserto das cidades já criadas, só no desenho (a cena guardada não muda):
     · o desnível solto atravessando a rua (uns cacos de barranco no calçamento) vira o muro de arrimo, reto;
     · a ponte que era uma mancha de tábuas por cima do rio vira a ponte de verdade, com a beira reta e o corrimão. */
  function cidadeAntiga(px) {
    const casas = (px.o || []).filter(o => o && (o[0] === 'h' || o[0] === 'b')).length; if (casas < 6 || px.reg) return px;      // (lote 489: a região planejada não é uma cidade)
    let out = px; if (px.alt && !px.arrimo) out = Object.assign({}, out, { arrimo: 1 });
    if (!/w/.test(px.c) || !/a/.test(px.c)) return out;
    const q = px.q || 2, W = px.W * q, H = px.H * q, ch = decodar(px), vist = new Uint8Array(W * H), novas = []; let ch2 = null;
    for (let i0 = 0; i0 < ch.length; i0++) {
      if (ch[i0] !== 119 || vist[i0]) continue;
      const pilha = [i0], cel = []; vist[i0] = 1; let agua = 0, volta = 0, rua = 0;
      while (pilha.length) { const k = pilha.pop(), x = k % W, y = (k / W) | 0; cel.push(k); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const k2 = Y * W + X, v = ch[k2]; if (v === 119) { if (!vist[k2]) { vist[k2] = 1; pilha.push(k2); } } else { volta++; if (v === 97) agua++; else if ('rRpPcet'.includes(String.fromCharCode(v))) rua++; } } }
      if (cel.length < 12 || cel.length > 900 || agua / volta < 0.15 || rua / volta < 0.12) continue;
      // a caixa virada que melhor cerca a mancha: o eixo com o menor retângulo
      let best = null;
      for (let g = 0; g < 180; g += 3) { const c = Math.cos(g * Math.PI / 180), s = Math.sin(g * Math.PI / 180); let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const k of cel) { const x = k % W + 0.5, y = ((k / W) | 0) + 0.5, a = x * c + y * s, b = -x * s + y * c; if (a < a0) a0 = a; if (a > a1) a1 = a; if (b < b0) b0 = b; if (b > b1) b1 = b; } const ar = (a1 - a0 + 0.7) * (b1 - b0 + 0.7); if (!best || ar < best.ar - 0.01) best = { ar, c, s, a0, a1, b0, b1 }; }
      if (cel.length / best.ar < 0.6) continue;
      let { c, s, a0, a1, b0, b1 } = best;
      // o sentido de andar: as pontas encostam na rua, os lados na água
      const conta = eixo => { let n = 0; for (const k of cel) { const x = k % W + 0.5, y = ((k / W) | 0) + 0.5, a = x * c + y * s, b = -x * s + y * c, naPonta = eixo ? b < b0 + 1 || b > b1 - 1 : a < a0 + 1 || a > a1 - 1; if (!naPonta) continue; const [dx, dy] = eixo ? [-s * (b > (b0 + b1) / 2 ? 2 : -2), c * (b > (b0 + b1) / 2 ? 2 : -2)] : [c * (a > (a0 + a1) / 2 ? 2 : -2), s * (a > (a0 + a1) / 2 ? 2 : -2)]; const X = Math.floor(x + dx), Y = Math.floor(y + dy); if (X >= 0 && Y >= 0 && X < W && Y < H && ch[Y * W + X] === 97) n++; } return n; };
      const trav = conta(0) > conta(1); if (trav) { [c, s] = [-s, c]; [a0, a1, b0, b1] = [b0, b1, -a1, -a0]; }
      const bm = (b0 + b1) / 2, P = a => [(a * c - bm * s) / q, (a * s + bm * c) / q], A = P(a0 - 0.6), Bq = P(a1 + 0.6);
      novas.push(['B', A[0], A[1], Bq[0], Bq[1], 'madeira', (b1 - b0 + 1.2) / q]);
      ch2 = ch2 || ch.slice(); for (const k of cel) ch2[k] = 114;
    }
    if (!novas.length) return out;
    let rle = ''; for (let i = 0; i < ch2.length;) { const v = ch2[i]; let n = 1; while (i + n < ch2.length && ch2[i + n] === v) n++; rle += String.fromCharCode(v) + (n > 1 ? n : ''); i += n; }
    return Object.assign({}, out, { c: rle, o: novas.concat(out.o) });
  }
  /* ---- (lote 441) As peças que saíram do mapa (a árvore arrancada, a casa que ruiu, o vão da ponte) ----
     Quem diz é a marca 'cenario' (rem: [['T', x, y, r], ['b', x0, y0, x1, y1], ['V', x0, y0, x1, y1, larg], …], em quadrados, como no plano).
     O plano não muda: redesenhar uma cidade leva segundos. O desenho pronto ganha um remendo: o chão de volta é copiado do
     mesmo tipo de chão ali perto, e por cima vai o buraco, o entulho ou a madeira partida. */
  function remDe(sc) { const out = []; if (sc && sc.shapes) for (const z of sc.shapes) if (z.m === 'cenario' && Array.isArray(z.rem)) for (const o of z.rem) out.push(o); if (sc && sc.px) try { for (const o of Abismo.arvores(sc, sc.px)) if (!out.some(q => mesma(o, q))) out.push(o); } catch (e) { console.error(e); } return out; }
  const mesma = (o, r2) => o[0] === r2[0] && Math.abs(o[1] - r2[1]) < 0.02 && Math.abs(o[2] - r2[2]) < 0.02;
  const saiu = (sc, tipo, x, y) => remDe(sc).some(q => mesma([tipo, x, y], q));
  let vivaC = { px: null };
  // o plano sem o que saiu
  function planoVivo(sc) {
    const px = planoDe(sc), rem = px ? remDe(sc) : []; if (!rem.length) return px;
    const sig = JSON.stringify(rem); if (vivaC.px === px && vivaC.sig === sig) return vivaC.v;
    vivaC = { px, sig, v: Object.assign({}, px, { o: px.o.filter(o => !(Array.isArray(o) && rem.some(q => q[0] !== 'V' && q[0] !== 'Q' && mesma(o, q)))) }) }; return vivaC.v;
  }
  const remendos = new Map();
  function remendado(base, sc, px) {
    const rem = remDe(sc); if (!rem.length || !base._fx) return base;
    const sig = JSON.stringify(rem), a = remendos.get(sc.id); if (a && a.base === base && a.sig === sig) return a.cv;
    let cv = base; try { cv = remendar(base, rem, px); } catch (e) { console.error(e); }
    remendos.set(sc.id, { base, sig, cv }); if (remendos.size > 3) remendos.delete(remendos.keys().next().value); return cv;
  }
  function remendar(base, rem, px) {
    const W = base.width, H = base.height, U = W / px.W, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g2 = cv.getContext('2d', { willReadFrequently: true }); g2.drawImage(base, 0, 0);
    const im = g2.getImageData(0, 0, W, H), D = im.data, B0 = D.slice(), fx = base._fx, lab = fx.lab, alto = fx.alto ? fx.alto.slice() : new Uint8Array(W * H), lab2 = lab.slice(), rr = (a, b, n) => h32(a | 0, b | 0, n);
    // (lote 497) a parede e a torre em ruínas que um golpe quebrou: apaga o desenho dela ali e põe a peça mais baixa, com o entulho
    const QS = rem.filter(o => o[0] === 'Q'), PR = QS.length ? PecasRuina.fazer({ S: U, PW: W, PH: H, caixa, h32, vnoise, q: px.q || 2, tetos: [], chaoAt: (x, y) => { const k = (y * W + x) * 4; return [D[k], D[k + 1], D[k + 2]]; } }) : null, RQ = [];
    if (PR) for (const o of px.o) if (Array.isArray(o) && (o[0] === 'rm' || o[0] === 'tr')) { let n = o, t = []; for (const q of QS) { const v = PecasRuina.quebrada(n, q); if (v) { n = v; t.push(q); } } if (t.length) { const a = PR[o[0]](o), b = PR[o[0]](n); if (a.m) RQ.push({ a, b, t, o }); } }
    const pega = (m, x, y) => { const i = x - m.x0, j = y - m.y0; return i >= 0 && j >= 0 && i < m.w && j < m.h && m.d[j * m.w + i] === 1; }, dentroQ = (r, x, y) => r.t.some(q => Math.abs(x - q[1] * U) < (q[3] + 1.6) * U && y < (q[2] + q[3] + 1.6) * U && y > (q[2] - q[3] - 5) * U);
    const Z = rem.filter(o => o[0] !== 'Q').concat(RQ.map(r => ['Q', r])).map(o => {
      if (o[0] === 'Q') { const r = o[1], m = r.a.m, em = (x, y) => { x = Math.floor(x); y = Math.floor(y); return pega(m, x, y) && dentroQ(r, x, y); }; return { o: [0, r.o[1], r.o[2]], t: 'Q', r, x0: m.x0, y0: m.y0, x1: m.x0 + m.w, y1: m.y0 + m.h, em, dentro: em }; }
      if (o[0] === 'T' || o[0] === 'R' || o[0] === 'e' || o[0] === 'o' || o[0] === 'c') { const X = o[1] * U, Y = o[2] * U, R = (o[3] || 0.9) * U, M = R + U * 0.36; return { o, t: o[0], X, Y, R, x0: X - M, y0: Y - M, x1: X + M, y1: Y + M, em: (x, y) => Math.hypot(x - X, y - Y) <= M, dentro: (x, y) => Math.hypot(x - X, y - Y) <= R + 1 }; }
      if (o[0] === 'V') { const X0 = o[1] * U, Y0 = o[2] * U, dx = o[3] * U - X0, dy = o[4] * U - Y0, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, hw = o[5] * U / 2 + 3, k = Math.max(L, hw) + 4, mx = X0 + dx / 2, my = Y0 + dy / 2, em = (x, y) => { const t = (x - X0) * ux + (y - Y0) * uy, n = Math.abs((y - Y0) * ux - (x - X0) * uy), d = (rr(n / 2, 3, 41) - 0.5) * U * 0.5; return n <= hw && t >= d && t <= L - (rr(n / 2, 9, 43) - 0.5) * U * 0.5; }; return { o, t: 'V', x0: mx - k, y0: my - k, x1: mx + k, y1: my + k, em, dentro: em, ux, uy, X0, Y0, L, hw }; }
      let q; if (o[0] === 'h' || o[0] === 'Y') { const v = Math.abs((o[3] || 0) % 180) > 45 && Math.abs((o[3] || 0) % 180) < 135, a = (o[0] === 'Y' ? o[3] : v ? o[4] : o[5]) / 2, b = (o[0] === 'Y' ? o[4] : v ? o[5] : o[4]) / 2; q = [o[1] - a, o[2] - b, o[1] + a, o[2] + b]; } else if (o[0] === 's') q = [o[1] - (o[3] || 2) / 2, o[2] - (o[4] || 2) / 2, o[1] + (o[3] || 2) / 2, o[2] + (o[4] || 2) / 2]; else q = [Math.min(o[1], o[3]), Math.min(o[2], o[4]), Math.max(o[1], o[3]), Math.max(o[2], o[4])];
      q = q.map(v => v * U); const M = U * 0.4; return { o, t: 'casa', q, x0: q[0] - M, y0: q[1] - M, x1: q[2] + M, y1: q[3] + M, em: () => true, dentro: (x, y) => x >= q[0] - 1 && x <= q[2] + 1 && y >= q[1] - 1 && y <= q[3] + 1 };
    });
    const cada = (z, fn) => { for (let y = Math.max(0, Math.floor(z.y0)); y < Math.min(H, z.y1); y++) for (let x = Math.max(0, Math.floor(z.x0)); x < Math.min(W, z.x1); x++) if (z.em(x + 0.5, y + 0.5)) fn(x, y, y * W + x); };
    const some = (x, y) => Z.some(z => x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1 && z.em(x + 0.5, y + 0.5));
    const vizinhas = px.o.filter(o => Array.isArray(o) && o[0] === 'T' && !rem.some(q => mesma(o, q))).map(o => [o[1] * U, o[2] * U, (o[3] || 0.9) * U]).filter(v => Z.some(z => v[0] + v[2] > z.x0 && v[0] - v[2] < z.x1 && v[1] + v[2] > z.y0 && v[1] - v[2] < z.y1));
    const pontes = px.o.filter(o => Array.isArray(o) && o[0] === 'B').map(o => { if (!(o[6] > 0)) return (x, y) => x >= Math.min(o[1], o[3]) * U - 6 && x <= Math.max(o[1], o[3]) * U + 6 && y >= Math.min(o[2], o[4]) * U - 6 && y <= Math.max(o[2], o[4]) * U + 6; const X = o[1] * U, Y = o[2] * U, dx = o[3] * U - X, dy = o[4] * U - Y, L = Math.hypot(dx, dy) || 1; return (x, y) => { const t = ((x - X) * dx + (y - Y) * dy) / L; return t >= -6 && t <= L + 6 && Math.abs((y - Y) * dx - (x - X) * dy) / L <= o[6] * U / 2 + 6; }; }), naPonte = (x, y) => pontes.some(f => f(x, y));      // (a tábua não serve de chão)
    const passos = []; for (const d of [1, 1.5, 2, 3, 4, 5, 6.5, 8, 11, 15, 20]) for (let k = 0; k < 12; k++) { const a = k * 2.399 + d; passos.push([Math.round(Math.cos(a) * d * U), Math.round(Math.sin(a) * d * U)]); }
    const put = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const k = (y * W + x) * 4; if (!D[k + 3]) return; D[k] = c[0]; D[k + 1] = c[1]; D[k + 2] = c[2]; };
    const risco = (x, y, a, n, c, esp) => { for (let i = 0; i < n; i++) for (let e = 0; e < (esp || 1); e++) put(x + Math.cos(a) * i - Math.sin(a) * e, y + Math.sin(a) * i + Math.cos(a) * e, c); };
    // 1) o chão de volta
    for (const z of Z) cada(z, (x, y, k) => {
      if (!B0[k * 4 + 3]) return;
      const d = z.dentro(x + 0.5, y + 0.5); if (alto[k] && !d) return;      // (outra peça, ao lado)
      const v = z.t !== 'V' && vizinhas.find(q => Math.hypot(x - q[0], y - q[1]) < q[2]);
      if (v) { const a = Math.round(2 * v[0] - x), b = Math.round(2 * v[1] - y); if (a >= 0 && b >= 0 && a < W && b < H && !some(a, b)) { const j = (b * W + a) * 4; for (let c = 0; c < 3; c++) D[k * 4 + c] = B0[j + c]; } return; }
      const L = lab[k]; let j = -1;
      for (const so of [1, 0]) { for (const [a, b] of passos) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const n = Y * W + X; if (alto[n] || !B0[n * 4 + 3] || (so && lab[n] !== L) || some(X, Y) || naPonte(X, Y)) continue; j = n * 4; break; } if (j >= 0) break; }
      if (j >= 0) { for (let c = 0; c < 3; c++) D[k * 4 + c] = B0[j + c]; }
    });
    for (const z of Z) cada(z, (x, y, k) => { if (z.dentro(x + 0.5, y + 0.5) && !vizinhas.some(q => Math.hypot(x - q[0], y - q[1]) < q[2])) alto[k] = 0; });
    // 2) o que ficou no lugar
    const TER = [[158, 122, 82], [118, 88, 58], [84, 62, 42], [52, 38, 28], [34, 25, 19]], PEDR = [[176, 172, 166], [140, 136, 130], [104, 100, 96], [70, 67, 66]];
    for (const z of Z) {
      const sd = Math.round(z.o[1] * 37 + z.o[2] * 91);
      if (z.t === 'Q') { const { b } = z.r; if (b.m) { const m = b.m; for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) { const x = m.x0 + i, y = m.y0 + j; if (m.d[j * m.w + i] !== 1 || !dentroQ(z.r, x, y)) continue; const c = b.cor(x, y, i, j), k = y * W + x; D[k * 4] = c[0]; D[k * 4 + 1] = c[1]; D[k * 4 + 2] = c[2]; alto[k] = 1; } }
        const cr = z.r.o[3]; for (const q of z.r.t) { const e = PR.en(['en', q[1], q[2] + 0.5, { rx: q[3] + 0.7, ry: q[3] * 0.6 + 0.5, z: 0.4, n: Math.round(12 + q[3] * 14), e: cr.e, s: Math.round(q[1] * 7 + q[2] * 3) % 900 + 1, q: cr.q }]); if (e.m) for (let j = 0; j < e.m.h; j++) for (let i = 0; i < e.m.w; i++) if (e.m.d[j * e.m.w + i] === 1) { const c = e.cor(0, 0, i, j), k = (e.m.y0 + j) * W + e.m.x0 + i; D[k * 4] = c[0]; D[k * 4 + 1] = c[1]; D[k * 4 + 2] = c[2]; alto[k] = 1; } } continue; }
      if (z.t === 'T' || z.t === 'R') {
        const R = Math.max(3, Math.min(z.R * (z.t === 'T' ? 0.5 : 0.62), U * 0.85)), n = z.t === 'T' ? 9 : 0;
        for (let q = 0; q < n; q++) { let a = q / n * 6.283 + rr(q, sd, 1), x = z.X + Math.cos(a) * R * 0.7, y = z.Y + Math.sin(a) * R * 0.7; const l = R * (0.7 + rr(q, sd, 2) * 1.1); for (let i = 0; i < l; i++) { a += (rr(q, i, 3) - 0.5) * 0.5; x += Math.cos(a); y += Math.sin(a); put(x, y + 1, [40, 28, 20]); put(x, y, i < l * 0.5 ? [126, 88, 54] : [98, 68, 42]); } }      // as raízes partidas
        for (let y = -Math.ceil(R * 1.4); y <= R * 1.4; y++) for (let x = -Math.ceil(R * 1.4); x <= R * 1.4; x++) { const d = Math.hypot(x, y) / R, e = d + (rr((z.X + x) / 2, (z.Y + y) / 2, sd) - 0.5) * 0.34, luz = -(x + y) / R; if (e > 1.25) continue; if (e > 1) { if (rr(z.X + x, z.Y + y, 5) < 0.6) put(z.X + x, z.Y + y, luz > 0 ? TER[1] : TER[0]); continue; } if (z.t === 'R') put(z.X + x, z.Y + y, e > 0.8 ? TER[1] : TER[2]); else put(z.X + x, z.Y + y, e > 0.84 ? (luz > 0 ? TER[2] : TER[0]) : e > 0.55 ? (luz > 0.1 ? TER[4] : TER[2]) : luz > 0.35 ? TER[4] : TER[3]); }
        for (let q = 0; q < 16; q++) { const a = rr(q, sd, 7) * 6.283, d = R * (1.1 + rr(q, sd, 8) * 1.1), x = z.X + Math.cos(a) * d, y = z.Y + Math.sin(a) * d; put(x, y, TER[1]); put(x + 1, y, TER[2]); put(x, y + 1, TER[3]); }
      } else if (z.t === 'e' || z.t === 'o' || z.t === 'c') {
        const R = z.R * (z.t === 'e' ? 0.75 : 0.95); for (let y = -Math.ceil(R); y <= R; y++) for (let x = -Math.ceil(R); x <= R; x++) { const m = z.t === 'e' ? Math.max(Math.abs(x), Math.abs(y)) / R : Math.hypot(x, y) / R, e = m + (rr((z.X + x) / 2, (z.Y + y) / 2, sd) - 0.5) * 0.4; if (e > 1) continue; put(z.X + x, z.Y + y, m > 0.82 ? PEDR[(x + y) < 0 ? 0 : 2] : PEDR[1 + Math.floor(rr((z.X + x) / 3, (z.Y + y) / 3, sd + 1) * 2.99)]); }
        entulho(z.X - R * 1.3, z.Y - R * 1.3, z.X + R * 1.3, z.Y + R * 1.3, sd, [], 0.5);
      } else if (z.t === 'V') {
        for (let q = 0; q < 14; q++) { const t = rr(q, sd, 11) * z.L, n = (rr(q, sd, 12) - 0.5) * z.hw * 1.8, x = z.X0 + z.ux * t - z.uy * n, y = z.Y0 + z.uy * t + z.ux * n; risco(x, y, rr(q, sd, 13) * 6.283, U * (0.2 + rr(q, sd, 14) * 0.35), q % 3 ? [112, 76, 46] : [146, 104, 64], 2); }      // as tábuas boiando
        for (let n = -z.hw + 2; n < z.hw - 2; n += 3) for (const lado of [0, 1]) { const t = lado ? z.L : 0, x = z.X0 + z.ux * t - z.uy * n, y = z.Y0 + z.uy * t + z.ux * n, a = Math.atan2(z.uy, z.ux) + (lado ? Math.PI : 0) + (rr(n, sd, 15) - 0.5) * 0.7; risco(x, y, a, U * (0.08 + rr(n, sd + lado, 16) * 0.32), rr(n, 1, 17) < 0.5 ? [96, 64, 38] : [150, 108, 66], 2); }      // as pontas lascadas
      } else {
        const cores = []; for (let q = 0; q < 24; q++) { const x = Math.round(z.q[0] + (z.q[2] - z.q[0]) * (0.1 + 0.8 * rr(q, sd, 21))), y = Math.round(z.q[1] + (z.q[3] - z.q[1]) * (0.1 + 0.8 * rr(q, sd, 22))), k = (Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))) * 4; cores.push([B0[k], B0[k + 1], B0[k + 2]]); }
        entulho(z.q[0], z.q[1], z.q[2], z.q[3], sd, cores, 1);
      }
    }
    // o entulho: o piso sujo, os restos de parede em volta, telhas (as cores do telhado que caiu), pedras e vigas
    function entulho(x0, y0, x1, y1, sd, cores, forca) {
      const w = x1 - x0, h1 = y1 - y0;
      if (forca === 1) for (let y = Math.floor(y0); y < y1; y++) for (let x = Math.floor(x0); x < x1; x++) { const b = Math.min(x - x0, y - y0, x1 - x, y1 - y), n = vnoise(x, y, U * 0.5, sd); if (b < U * 0.3 * n) continue; if (b < U * 0.42 && n > 0.36) { put(x, y, PEDR[(x + y) % 5 === 0 ? 3 : y - y0 < U * 0.5 ? 0 : n > 0.6 ? 1 : 2]); continue; } put(x, y, n < 0.35 ? [74, 64, 54] : n < 0.62 ? [98, 86, 72] : [122, 108, 90]); }
      const N = Math.min(900, Math.round(w * h1 / (U * U) * 9 * forca)) + 4;
      for (let q = 0; q < N; q++) { const x = x0 + rr(q, sd, 31) * w, y = y0 + rr(q, sd, 32) * h1, t = rr(q, sd, 33), c = cores.length && t < 0.6 ? cores[Math.floor(rr(q, sd, 34) * cores.length)] : PEDR[Math.floor(rr(q, sd, 35) * 3)], l = 1 + Math.floor(rr(q, sd, 36) * U * 0.2); for (let b = 0; b < Math.max(1, l * 0.7); b++) for (let a = 0; a < l + 1; a++) put(x + a, y + b, b === 0 ? c.map(v => Math.min(255, v * 1.12)) : c); for (let a = 0; a < l + 1; a++) put(x + a, y + Math.max(1, Math.ceil(l * 0.7)), [40, 34, 30]); }
      if (forca === 1) for (let q = 0; q < Math.max(2, w * h1 / (U * U) / 3); q++) { const x = x0 + rr(q, sd, 41) * w, y = y0 + rr(q, sd, 42) * h1, a = rr(q, sd, 43) * 3.1416, l = U * (0.7 + rr(q, sd, 44) * 1.1); risco(x - Math.cos(a) * l / 2, y - Math.sin(a) * l / 2 + 1, a, l, [34, 24, 16], 3); risco(x - Math.cos(a) * l / 2, y - Math.sin(a) * l / 2, a, l, [118, 82, 50], 2); }
    }
    g2.putImageData(im, 0, 0);
    // 3) o que se mexia ali para de se mexer (a copa no vento, a fumaça da chaminé, a luz da janela)
    const fica = p => !Z.some(z => p[0] >= z.x0 && p[0] <= z.x1 && p[1] >= z.y0 && p[1] <= z.y1 && (z.t === 'casa' || z.dentro(p[0], p[1])) && z.t !== 'V'), nf = Object.assign({}, fx, { alto, lab: lab2 });
    nf.copas = (fx.copas || []).filter(c => !Z.some(z => z.t === 'T' && Math.abs(c[0] - z.X) < 1.5 && Math.abs(c[1] - z.Y) < 1.5));
    for (const k of ['fumaca', 'luzes', 'janelas']) if (Array.isArray(fx[k])) nf[k] = fx[k].filter(fica);
    if (Array.isArray(fx.beirais)) { const l = []; for (let n = 0; n + 1 < fx.beirais.length; n += 2) if (fica([fx.beirais[n], fx.beirais[n + 1]])) l.push(fx.beirais[n], fx.beirais[n + 1]); nf.beirais = l; }
    cv._fx = nf; cv._tetos = base._tetos; return cv;
  }
  const falhos = new Set(), origem = sc => (sc.gm ? [sc.gm.x0 * sc.gm.P, sc.gm.y0 * sc.gm.Q, sc.cols, sc.rows].join(',') : '');
  // (lote 535) o mundo deslizou: o desenho anterior anda junto, para a parte que continua à vista não sumir enquanto o novo não vem
  function desliza(c, sc) {
    const o = origem(sc); if (!c || !o || !c.o || c.o === o) return c; const [a, b] = c.o.split(',').map(Number), [x, y] = o.split(',').map(Number), U = c.cv.width / Number(c.o.split(',')[2]), n = document.createElement('canvas'); n.width = sc.cols * U; n.height = sc.rows * U;
    n.getContext('2d').drawImage(c.cv, Math.round((a - x) * U), Math.round((b - y) * U)); const z = { k: 'andou', cv: n, o }; cache.set(sc.id, z); return z;
  }
  function canvasDe(sc) {
    if (prev && prev.scId === sc.id) return prev.cv;
    const px = planoDe(sc);
    if (!px) return null;
    // (lote 264) os muros: as paredes de verdade (parede e porta secreta; a mureta mais fina), em quadrados
    // (lote 422) as cenas geradas no lote 421 marcaram os terraços com "muros" (o nome dos muros grossos): numa cidade
    // (com casas), "muros" é o muro de arrimo, não as paredes grossas
    const velho421 = (sc.px.muros || px.muros) && !px.arrimo && (px.o || []).some(o => o[0] === 'h' || o[0] === 'b');
    const ms = (sc.px.muros || px.muros) && !velho421 ? murosDe(sc) : [];
    let sig = ms.length; for (const m of ms) sig = (sig * 31 + Math.round((m[1] + m[2] * 7 + m[3] * 13 + m[4] * 17) * 10)) % 1000000007;
    const k = 'm' + sig + ':' + sc.id + ':' + (sc.px.src || '') + ':' + (sc.px.n || 0) + ':' + px.W + 'x' + px.H + ':' + px.c.length + ':' + px.o.length + ':' + (sc.px.est || px.est || '') + ':' + (sc.px.noite || px.noite ? 1 : 0) + ':' + (sc.tone || '') + ':' + (px.alt ? px.alt.length + px.alt.slice(-12) : '');
    let c = cache.get(sc.id);
    // (lote 577) por cima do desenho pronto: o desgaste, o que desabou e o que saiu do mapa
    const camadas = cv => remendado(RuirArte.aplica(Velho.aplica(cv, sc, px), sc, px), sc, px);
    if (c && c.k === k) return camadas(c.cv);
    c = desliza(c, sc);
    let alvo = px.src || sc.px.src ? Object.assign({}, px, { est: sc.px.est || px.est, noite: sc.px.noite || px.noite }) : px;
    if (sc.tone && sc.tone !== (alvo.hora || 'dia')) alvo = Object.assign({}, alvo, { hora: sc.tone });      // (lote 400) a hora: as sombras compridas de manhã e de tarde
    if (sc.gm) alvo = Object.assign({}, alvo, { ox: sc.gm.x0 * sc.gm.P, oy: sc.gm.y0 * sc.gm.Q });      // (lote 535)
    if (ms.length) alvo = Object.assign({}, alvo, { o: alvo.o.concat(ms) });
    if (velho421) alvo = Object.assign({}, alvo, { arrimo: 1 });
    try { alvo = cidadeAntiga(alvo); } catch (e) { console.error(e); }      // (lote 428)
    // (lote 535) a cena aberta é desenhada fora da tela; enquanto isso, fica o desenho anterior (ou nada, na primeira vez)
    if (typeof Desenhista !== 'undefined' && Desenhista.vale(sc, alvo)) {
      const id = sc.id, o = origem(sc); if (falhos.has(k)) falhos.delete(k); else {
        Desenhista.pede(k, alvo, cv => { if (cv === undefined) return; if (cv) { cache.set(id, { k, cv, o }); if (cache.size > 4) cache.delete(cache.keys().next().value); } else falhos.add(k); if (typeof Render !== 'undefined') Render.request(); });
        return c && c.cv.width === px.W * sDe(px) && c.cv.height === px.H * sDe(px) ? camadas(c.cv) : null; }
    }
    try { c = { k, cv: desenhar(alvo), o: origem(sc) }; } catch (e) { console.error(e); return null; }
    cache.set(sc.id, c);
    if (cache.size > 4) cache.delete(cache.keys().next().value);
    return camadas(c.cv);
  }
  // (lote 260) a animação leve, por cima do desenho: em coordenadas da arte (1 = um ponto), com a escala k para o mundo
  // (lote 488) as cristas que andam no sentido da água: [x, y, fase, tom]. No rio, o sentido do comprido; no lago, de noroeste para sudeste
  function ondasDe(lab, PW, PH) {
    const out = [], ag = (x, y) => x >= 0 && y >= 0 && x < PW && y < PH && lab[y * PW + x] === 97, vai = (x, y, a, b) => { let n = 0; for (let i = 4; i < 88; i += 4) { if (!ag(Math.round(x + a * i), Math.round(y + b * i))) break; n++; } return n; }, R = Math.SQRT1_2, campo = new Map(), Z = Math.max(8, S * 2);
    const sent = (cx, cy) => { const k = cy * 4096 + cx; if (campo.has(k)) return campo.get(k); let x = cx * Z + Z / 2, y = cy * Z + Z / 2, r = [0.8, 0.6]; if (!ag(x | 0, y | 0)) { r = null; } else { const l = [[1, 0], [0, 1], [R, R], [R, -R]].map(([a, b]) => [a, b, vai(x, y, a, b) + vai(x, y, -a, -b)]).sort((p, q) => q[2] - p[2]); if (l[0][2] > l[3][2] * 1.8) r = l[0][1] < -0.1 || (l[0][1] === 0 && l[0][0] < 0) ? [-l[0][0], -l[0][1]] : [l[0][0], l[0][1]]; } campo.set(k, r); return r; };
    for (let y = 2; y < PH - 2; y += 3) for (let x = 2 + (y % 2) * 2; x < PW - 3; x += 4) { if (out.length > 48000) return out; if (!ag(x, y) || !ag(x + 2, y) || !ag(x, y - 3) || h32(x, y, 631) < 0.35) continue; const s = sent((x / Z) | 0, (y / Z) | 0) || [0.8, 0.6]; out.push(x, y, (x * s[0] + y * s[1]) * 0.42 + vnoise(x, y, 14, 633) * 7, h32(x, y, 635) < 0.5 ? 0 : 1); }
    return out;
  }
  const PUFF = new Map();
  function puffDe(rx, ry, cor) {
    const id = rx + '|' + ry + '|' + cor; let q = PUFF.get(id); if (q) return q; q = document.createElement('canvas'); q.width = rx * 2 + 1; q.height = ry * 2 + 1; const g = q.getContext('2d'); g.fillStyle = cor;
    for (let y = 0; y < q.height; y++) for (let x = 0; x < q.width; x++) { const d = ((x - rx) / (rx + 0.5)) ** 2 + ((y - ry) / (ry + 0.5)) ** 2; if (d > 1) continue; if (d < 0.5 || (x + y) % 2 === 0) g.fillRect(x, y, 1, 1); }
    if (PUFF.size > 80) PUFF.clear(); PUFF.set(id, q); return q;
  }
  function temFx(sc) { const cv = sc && sc.px ? canvasDe(sc) : null; const f = cv && cv._fx; return !!(f && (f.mov || f.agua.length || f.luzes.length || f.fumaca.length || (f.bolhas && f.bolhas.length) || (f.nevoaY && f.nevoaY.length) || (f.bichos && f.bichos.length) || tempDe(sc) !== 2 || (f.areiaP && (f.areiaP.length || f.cinzaP.length || f.brilhoP.length || f.polenP.length)) || (f.nevoaV && f.nevoaV.length) || (f.quedas && f.quedas.length) || (f.copas && f.copas.length) || (f.grama && f.grama.length) || (f.tufos && f.tufos.length) || (f.margem && f.margem.length))); }
  const ACUM = new Map();
  // (lote 404) a neve nos telhados das casas abertas: o nível (0..10) e a neve de cada telhado (do tamanho do telhado)
  function neveNivel(sc) { const c = sc && sc.id && ACUM.get(sc.id + ':n'); return c ? Math.min(10, Math.floor(Math.min(1, (Date.now() - c) / 150000) * 10)) : 0; }
  function neveDoTeto(te, st) {
    te.neve = te.neve || {}; if (te.neve[st]) return te.neve[st];
    const W = te.cv.width, H = te.cv.height, src = te.cv.getContext('2d').getImageData(0, 0, W, H).data, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data, lim = st / 10 * 0.62 * 1.5;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = Y * W + X; if (!src[i * 4 + 3]) continue; const x = te.ax + X, y = te.ay + Y, hh = vnoise(x, y, 9, 229) * 0.75 + vnoise(x, y, 3, 233) * 0.17 + h32(x, y, 231) * 0.08;
      if (hh < 1 - lim) continue; const mio = hh > 1 - lim * 0.75; d[i * 4] = mio ? 238 : 214; d[i * 4 + 1] = mio ? 243 : 224; d[i * 4 + 2] = mio ? 250 : 238; d[i * 4 + 3] = mio ? 245 : 200;
    }
    g.putImageData(im, 0, 0); return (te.neve[st] = c);
  }      // (lote 402) quando a chuva ou a neve começou em cada cena (neste aparelho)
  const FOGO_DESDE = new Map();      // (lote 403) desde quando cada fogo grande está aceso (neste aparelho): o derretido cresce
  function derretido(fogos, k) {      // os círculos (em pixels de arte) em volta de cada fogo grande, crescendo em ~40 s
    const agora = Date.now(), vivos = new Set(), out = [];
    for (const f of fogos || []) { if (f.g === false) continue; vivos.add(f.id); if (!FOGO_DESDE.has(f.id)) FOGO_DESDE.set(f.id, agora); const u = Math.min(1, (agora - FOGO_DESDE.get(f.id)) / 40000); if (u > 0.02) out.push([f.x / k, f.y / k, f.r / k * (0.15 + 0.85 * u), f.id]); }
    for (const id of [...FOGO_DESDE.keys()]) if (!vivos.has(id)) FOGO_DESDE.delete(id);
    return out;
  }
  /* (lote 423) a temperatura da cena: o que o mestre escolheu (sc.temp) ou, no Automático, a do bioma, da estação e da
     hora (a madrugada e a noite mais frias; o meio do dia, do jeito do bioma) → 0 gelado, 1 frio, 2 ameno, 3 quente, 4 escaldante */
  const TEMPS = [['gelado', 'Gelado'], ['frio', 'Frio'], ['ameno', 'Ameno'], ['quente', 'Quente'], ['escaldante', 'Escaldante']];
  function tempDe(sc) {
    if (!sc) return 2;
    const fixo = TEMPS.findIndex(t => t[0] === sc.temp); if (fixo >= 0) return fixo;
    const px = sc.px || {}, bio = String(px.bio || px.pal || '').toLowerCase(), est = px.est || 'verao';
    let n = 2;
    if (/geleira|neve/.test(bio)) n = 0; else if (/tundra/.test(bio)) n = 1; else if (/deserto|areia|sal|lava|basalto|vulc/.test(bio)) n = 4; else if (/savana|selva/.test(bio)) n = 3;
    if (est === 'inverno') n -= 1;      // (o verão é o de sempre: o calor vem do bioma)
    const h = sc.tone || 'dia'; if (h === 'noite' || h === 'madrugada') n -= 1; else if (h === 'amanhecer' && n > 1) n -= 1;
    const wk = sc.weather && sc.weather.k ? String(sc.weather.k) : ''; if (/neve|nevasc|granizo/.test(wk)) n = Math.min(n, 1);
    return Math.max(0, Math.min(4, n));
  }
  // o véu da temperatura sobre o chão (feito uma vez por desenho e nível): no calor, o chão rachado e as plantas murchas;
  // no frio, a geada nas plantas e na terra (mais no gelado) e o gelo nas poças
  function veuTemp(f, n) {
    f.veus = f.veus || {}; if (f.veus[n] !== undefined) return f.veus[n];
    if (n === 2 || !f.lab) return (f.veus[n] = null);
    const cv = document.createElement('canvas'); cv.width = f.PW; cv.height = f.PH; const g = cv.getContext('2d'), im = g.createImageData(f.PW, f.PH), d = im.data;
    const PLANTA = new Set([103, 46, 106, 83, 70]), CHAO = new Set([116, 101, 65, 83, 71, 108]);
    for (let y = 0; y < f.PH; y++) for (let x = 0; x < f.PW; x++) {
      const i = y * f.PW + x, v = f.lab[i]; let c = null, a = 0;
      if (n >= 3) {
        if (CHAO.has(v) && (Math.abs(vnoise(x, y, 8, 521) - 0.5) < 0.02 || Math.abs(vnoise(x, y, 5, 523) - 0.5) < (n === 4 ? 0.02 : 0.01))) { c = [90, 62, 38]; a = 170; }
        else if (PLANTA.has(v)) { c = [190, 160, 70]; a = n === 4 ? 90 : 50; }
      } else {
        if ((PLANTA.has(v) || CHAO.has(v)) && h32(x, y, 525) < (n === 0 ? 0.35 : 0.14)) { c = [232, 240, 248]; a = n === 0 ? 200 : 140; }
        else if (v === 97 && n === 0) { c = [214, 232, 244]; a = 120; }
      }
      if (c) { d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = a; }
    }
    g.putImageData(im, 0, 0);
    return (f.veus[n] = cv);
  }
  function temperaturaFx(ctx, f, k, t, vis, sc, toks) {
    const n = tempDe(sc); if (n === 2 || !f.PW) return;
    const T = t / 1000, sq = Math.max(k, 0.5), cel = sc.cell || 50, S2 = f.S || S;
    // (o véu é o do dia: a noite só traz o vapor)
    const nDia = sc.temp ? n : tempDe(Object.assign({}, sc, { tone: 'dia' })), v = veuTemp(f, nDia); if (v) { const pv = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(v, 0, 0, f.PW * k, f.PH * k); ctx.imageSmoothingEnabled = pv; }
    if (n >= 3) {      // o ar tremendo: faixas claras que sobem devagar, onduladas
      ctx.fillStyle = n === 4 ? 'rgba(255,240,210,0.06)' : 'rgba(255,240,210,0.035)';
      for (let y = 0; y < f.PH; y += 18) { const yy = (y - (T * 6) % 18 + f.PH) % f.PH; for (let x = 0; x < f.PW; x += 6) { const w = Math.sin(x * 0.08 + T * 2 + y) * 2; if (!vis(x * k, (yy + w) * k)) continue; ctx.fillRect(x * k, (yy + w) * k, 6 * k, sq); } }
      if (n === 4) { ctx.fillStyle = 'rgba(255,150,60,0.05)'; ctx.fillRect(0, 0, f.PW * k, f.PH * k); }
    } else {
      // o vapor da respiração: de tempos em tempos, uma nuvenzinha branca na frente de cada token
      for (const tk of toks || []) {
        if (tk.hidden || tk.prop) continue;
        const sz = tk.size || 1, ph = (tk.x * 0.013 + tk.y * 0.007) % 3, u = ((T + ph) % 3) / 1.2; if (u > 1) continue;
        const x = (tk.x + sz * cel * 0.5) / cel * S2 + u * 3, y = (tk.y + sz * cel * 0.15) / cel * S2 - u * 6;
        if (!vis(x * k, y * k)) continue;
        ctx.globalAlpha = (1 - u) * 0.55; ctx.fillStyle = '#ffffff'; const r = 1.5 + u * 3;
        ctx.fillRect((x - r) * k, (y - r * 0.6) * k, r * 2 * k, r * 1.2 * k);
      }
      ctx.globalAlpha = 1;
      if (n === 0) { ctx.fillStyle = 'rgba(200,225,255,0.07)'; ctx.fillRect(0, 0, f.PW * k, f.PH * k); }
    }
    // o orvalho (ou a geada) da manhã: pontinhos que brilham no mato
    if (sc.tone === 'amanhecer' && f.tufos) {
      ctx.fillStyle = n <= 1 ? '#f4fbff' : '#dff4ff';
      for (let i = 0; i < f.tufos.length; i += 9) { const a = Math.sin(T * 2 + i); if (a < 0.7) continue; const x = f.tufos[i], y = f.tufos[i + 1]; if (!vis(x * k, y * k)) continue; ctx.globalAlpha = (a - 0.7) / 0.3; ctx.fillRect(x * k, y * k, sq, sq); }
      ctx.globalAlpha = 1;
    }
  }
  function desenharFx(ctx, cv, k, t, vis, rico, sc, toks, fogos) {
    const f = cv && cv._fx; if (!f) return;
    if (f.mov) try { LugarJogo.corre(ctx, f, k, t, vis, sc); } catch (e) { f.mov = null; console.error(e); }      // (lote 508) o trem e o navio
    if (rico !== false) try { vida(ctx, cv, k, t, vis, sc, toks); } catch (e) { if (!desenharFx._err) { desenharFx._err = 1; console.error(e); } }
    // (lote 423) a temperatura (o véu, o ar tremendo, o vapor, o orvalho)
    try { temperaturaFx(ctx, f, k, t, vis, sc, toks); } catch (e) { if (!desenharFx._errT) { desenharFx._errT = 1; console.error(e); } }
    // (lote 423) os bichos (os enfeites que respiram, pastam e, se o mestre ligar, passeiam)
    try { if (typeof Bichos !== 'undefined' && f.bichos && f.bichos.length) Bichos.desenhar(ctx, Object.assign({ S: f.S || S }, f), k, t, vis, sc, toks); } catch (e) { if (!desenharFx._errB) { desenharFx._errB = 1; console.error(e); } }
    const T = t / 1000, sq = Math.max(k, 0.5);
    // (lote 271) o vento: uma onda que atravessa o mapa; as copas balançam (uns pontos claros e escuros que andam 1 ponto)
    // e a grama se curva onde a onda passa; de dia, uns pássaros cruzam o céu (com a sombra); de noite, vagalumes
    const vento = (x, y) => Math.sin(x * 0.045 + y * 0.02 - T * 1.8);
    for (const [x, y, r] of f.copas || []) {
      if (!vis(x * k, y * k)) continue;
      const w = vento(x, y), d = w > 0.35 ? 1 : w < -0.35 ? -1 : 0;
      if (!d) continue;
      ctx.fillStyle = 'rgba(190,230,140,0.55)';
      for (let i = 0; i < 3; i++) { const a = i * 2.1 + x, xx = Math.round(x + Math.cos(a) * r * 0.5) + d, yy = Math.round(y + Math.sin(a) * r * 0.45 - r * 0.2); ctx.fillRect(xx * k, yy * k, sq, sq); }
      ctx.fillStyle = 'rgba(10,30,14,0.45)'; ctx.fillRect((Math.round(x + r * 0.6) - d) * k, Math.round(y + r * 0.3) * k, sq, sq);
    }
    if (rico !== false) {
      // (lote 303: o capim agora é desenhado em vida(), fiapo a fiapo)
      if (!f.noite) {
        // os pássaros: um bando pequeno que cruza o mapa a cada uns segundos, em V, com a sombra no chão
        for (let b = 0; b < 3; b++) {
          const ciclo = 26 + b * 7, u = ((T + b * 9.3) % ciclo) / ciclo, y0 = f.PH * (0.2 + 0.3 * b), x = -20 + u * (f.PW + 40), y = y0 + Math.sin(u * 9 + b) * 6;
          const bate = Math.sin(T * 9 + b) > 0 ? 1 : 0;
          for (let n = 0; n < 3; n++) {
            const px_ = x - n * 6, py_ = y + (n % 2) * 4 + n * 2;
            if (!vis(px_ * k, py_ * k)) continue;
            ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect((px_ + 6) * k, (py_ + 14) * k, sq * 3, sq);
            ctx.fillStyle = '#2a2a30'; ctx.fillRect(px_ * k, py_ * k, sq, sq); ctx.fillRect((px_ - 1) * k, (py_ - bate) * k, sq, sq); ctx.fillRect((px_ + 1) * k, (py_ - bate) * k, sq, sq);
          }
        }
      } else {
        for (let i = 0; i < Math.min(60, (f.grama || []).length / 2); i++) {
          const x0 = f.grama[i * 2], y0 = f.grama[i * 2 + 1], x = x0 + Math.sin(T * 0.7 + i) * 4, y = y0 - 3 + Math.cos(T * 0.5 + i * 2) * 3;
          if (!vis(x * k, y * k)) continue;
          const tw = Math.sin(T * 2.3 + i * 1.7); if (tw < 0.3) continue;
          ctx.fillStyle = tw > 0.8 ? '#f4ff9a' : '#c8f060'; ctx.fillRect(Math.round(x) * k, Math.round(y) * k, sq, sq);
        }
      }
    }
    // a água: um ponto claro que acende e apaga em ondas (cada um no seu tempo)
    for (let i = 0; i < f.agua.length; i += 3) {
      const x = f.agua[i], y = f.agua[i + 1]; if (!vis(x * k, y * k) || (f.bloq && f.bloq[y * f.PW + x])) continue;
      const ph = Math.sin(T * 2.2 + x * 0.37 + y * 0.23 + (x * 13 + y * 7) % 6);
      if (ph < 0.55) continue;
      const ti = f.agua[i + 2];
      ctx.fillStyle = ti === 1 ? (ph > 0.85 ? '#ffd24a' : '#ff9a3a') : ti === 2 ? (ph > 0.85 ? '#fff4a8' : '#e2d462') : ti === 3 ? (ph > 0.85 ? '#c6dca6' : '#86a070') : ti >= 4 && PecasRuina.AGUAS[ti] ? PecasRuina.AGUAS[ti][1].split(' ')[ph > 0.85 ? 4 : 3] : (ph > 0.85 ? '#e8f6ff' : '#9fd3e6');
      ctx.fillRect(x * k, y * k, sq * (ph > 0.85 ? 2 : 1), sq);
    }
    // (lote 488) a água com volume: as cristas andam (claras em cima, escuras logo atrás), e as cachoeiras caem
    if (f.ondas) { const o = f.ondas, cl = f.noite ? '#8fb8d8' : '#d6eefa'; for (let i = 0; i < o.length; i += 4) { const x = o[i], y = o[i + 1]; if (!vis(x * k, y * k) || (f.bloq && f.bloq[y * f.PW + x])) continue; const s = Math.sin(o[i + 2] - T * 2.1); if (s > 0.72) { ctx.globalAlpha = s > 0.93 ? 0.75 : 0.36; ctx.fillStyle = cl; ctx.fillRect(x * k, y * k, sq * (s > 0.93 ? 3 : 2), sq); } else if (s < -0.86 && o[i + 3]) { ctx.globalAlpha = 0.3; ctx.fillStyle = '#10304e'; ctx.fillRect(x * k, y * k, sq * 3, sq); } } ctx.globalAlpha = 1; }
    if (f.caiu && f.caiu.length) quedaDagua(ctx, f, k, T, vis, sq);
    // (lote 325) o enxofre: as bolhas que sobem e estouram; a névoa amarela que vai e vem devagar
    const bl = f.bolhas || [];
    for (let i = 0; i < bl.length; i += 2) {
      const x = bl[i], y = bl[i + 1]; if (!vis(x * k, y * k)) continue;
      const u = (T * 0.6 + ((x * 7 + y * 13) % 17) / 17) % 1; if (u > 0.55) continue;
      ctx.fillStyle = u > 0.45 ? '#fff6b0' : '#d8c94e';
      const r = u > 0.45 ? 2 : 1; ctx.fillRect((x - (r >> 1)) * k, (y - (r >> 1)) * k, sq * r, sq * r);
      if (u > 0.45) { ctx.fillStyle = 'rgba(255,246,176,0.5)'; ctx.fillRect((x - 2) * k, y * k, sq, sq); ctx.fillRect((x + 2) * k, y * k, sq, sq); }
    }
    // (lote 513) a nuvem de névoa em pixel: uma figurinha oval no ponto do mapa, com a beira em pontilhado
    const puff = (x, y, rx, ry, cor, al) => { rx = Math.round(rx); ry = Math.max(1, Math.round(ry)); ctx.globalAlpha = al; const c0 = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(puffDe(rx, ry, cor), (Math.round(x) - rx) * k, (Math.round(y) - ry) * k, (rx * 2 + 1) * k, (ry * 2 + 1) * k); ctx.imageSmoothingEnabled = c0; ctx.globalAlpha = 1; };
    const nv = f.nevoaY || [];
    if (nv.length) {
      for (let i = 0; i < nv.length; i += 2) {
        const x0 = nv[i], y0 = nv[i + 1], x = x0 + Math.sin(T * 0.12 + i * 0.7) * 10, y = y0 + Math.cos(T * 0.09 + i) * 5; if (!vis(x * k, y * k)) continue;
        const a = 0.06 + 0.05 * (0.5 + 0.5 * Math.sin(T * 0.4 + i * 1.3)), r = 9 + (i % 5) * 2;
        puff(x, y, r * 1.1, r * 0.65, '#e2d660', a * 1.3);
      }
    }
    // (lote 402) a névoa baixa anda devagar
    const nb = f.nevoaB || [];
    for (let i = 0; i < nb.length; i += 2) {
      const x = nb[i] + Math.sin(T * 0.08 + i * 0.9) * 14 + ((T * 1.5 + i * 3) % 30) - 15, y = nb[i + 1] + Math.cos(T * 0.07 + i) * 4; if (!vis(x * k, y * k)) continue;
      const a = 0.05 + 0.05 * (0.5 + 0.5 * Math.sin(T * 0.3 + i * 1.1)), r = 10 + (i % 7) * 1.5;
      puff(x, y, r * 1.1, r * 0.6, '#e8eef6', a * 1.3);
    }
    // (lote 402) a chuva e a neve que ficam no chão (vão chegando aos poucos desde que o tempo mudou, só neste aparelho)
    const wk = sc && sc.weather && sc.weather.k ? String(sc.weather.k) : '', chove = /chuva|garoa|tempest|furac/.test(wk), neva = /neve|nevasc/.test(wk);
    if (sc && sc.id) { if (!neva) ACUM.delete(sc.id + ':n'); if (!chove) ACUM.delete(sc.id + ':c'); }
    if (chove || neva) {
      const chave = (sc.id || '') + (neva ? ':n' : ':c'); if (!ACUM.has(chave)) ACUM.set(chave, Date.now());
      const fr = Math.min(1, (Date.now() - ACUM.get(chave)) / (neva ? 150000 : 60000));
      if (neva && f.lab) {
        const st = Math.min(10, Math.floor(fr * 10)); f.neveCv = f.neveCv || {};
        if (st > 0) {
          let cn = f.neveCv[st];
          if (!cn) {
            cn = document.createElement('canvas'); cn.width = f.PW; cn.height = f.PH; const g2 = cn.getContext('2d'), im = g2.createImageData(f.PW, f.PH), d = im.data, lim = st / 10 * 0.62;
            for (let i = 0; i < f.lab.length; i++) {
              const v = f.lab[i]; if (v === 97 || v === 76 || v === 95 || v === 119) continue;
              const x = i % f.PW, y = (i / f.PW) | 0, hh = vnoise(x, y, 9, 229) * 0.75 + vnoise(x, y, 3, 233) * 0.17 + h32(x, y, 231) * 0.08;
              if (hh < 1 - lim * (f.alto && f.alto[i] ? 1.5 : 1)) continue;
              const mio = hh > 1 - lim * 0.75; d[i * 4] = mio ? 238 : 214; d[i * 4 + 1] = mio ? 243 : 224; d[i * 4 + 2] = mio ? 250 : 238; d[i * 4 + 3] = mio ? 245 : 200;
            }
            g2.putImageData(im, 0, 0); f.neveCv[st] = cn;
          }
          const dr = derretido(fogos, k); let src = cn;
          if (dr.length) {      // (lote 403) o fogo derrete a neve em volta: círculos de borda irregular apagados numa cópia
            const sc2 = f.neveTmp || (f.neveTmp = document.createElement('canvas')); if (sc2.width !== f.PW || sc2.height !== f.PH) { sc2.width = f.PW; sc2.height = f.PH; }
            const g3 = sc2.getContext('2d'); g3.globalCompositeOperation = 'copy'; g3.drawImage(cn, 0, 0); g3.globalCompositeOperation = 'destination-out'; g3.fillStyle = '#000';
            for (const [x, y, r, id] of dr) { const sdd = hashStr(String(id)) % 997; for (let a2 = 0; a2 < 14; a2++) { const an = a2 / 14 * Math.PI * 2, rr = r * (0.78 + 0.22 * h32(a2, sdd, 243)); g3.beginPath(); g3.arc(x + Math.cos(an) * rr * 0.45, y + Math.sin(an) * rr * 0.45, rr * 0.6, 0, Math.PI * 2); g3.fill(); } }
            g3.globalCompositeOperation = 'source-over'; src = sc2;
          }
          const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(src, 0, 0, f.PW * k, f.PH * k); ctx.imageSmoothingEnabled = sm;
        }
      }
      if (chove) {
        const pc = f.pocas || [], secos = derretido(fogos, k);
        for (let i = 0; i < pc.length; i += 3) {
          const x = pc[i], y = pc[i + 1], r = pc[i + 2] * (0.4 + 0.6 * fr); if (!vis(x * k, y * k) || r < 1) continue;
          if (secos.some(([fx, fy, fr2]) => Math.hypot(x - fx, y - fy) < fr2)) continue;      // (lote 403) perto do fogo, seca
          ctx.fillStyle = 'rgba(40,60,86,0.42)'; ctx.fillRect((x - r) * k, (y - r * 0.5) * k, r * 2 * k, r * k); ctx.fillRect((x - r * 0.6) * k, (y - r * 0.8) * k, r * 1.2 * k, r * 1.6 * k);
          ctx.fillStyle = 'rgba(170,196,220,0.35)'; ctx.fillRect((x - r * 0.5) * k, (y - r * 0.5) * k, sq, sq);
          const u = (T * 0.9 + i * 0.37) % 1;          // o anel da gota
          if (u < 0.6) { const rr = 0.5 + u * r * 1.2; ctx.strokeStyle = `rgba(200,220,240,${(0.6 - u).toFixed(2)})`; ctx.lineWidth = sq * 0.8; ctx.strokeRect((x - rr) * k, (y - rr * 0.5) * k, rr * 2 * k, rr * k); }
        }
      }
    }
    // (lote 404) o vapor onde a lava encontra a água
    const vl = f.vaporL || [];
    for (let i = 0; i < vl.length; i += 2) {
      const u = (T * 0.35 + h32(i, 3, 257)) % 1, x = vl[i] + Math.sin(T + i) * 2, y = vl[i + 1] - u * 14; if (!vis(x * k, y * k)) continue;
      ctx.globalAlpha = (1 - u) * 0.28; ctx.fillStyle = '#eef2f6'; const r = (1.5 + u * 4) * k; ctx.fillRect(x * k - r, y * k - r * 0.7, r * 2, r * 1.4);
    }
    ctx.globalAlpha = 1;
    // (lote 405) a luz na água: cada luz (fogo, lampião, vela, cristal…) desenha embaixo dela uma coluna de luz tremida e
    // quebrada na água, da cor da luz; a força muda com a hora (discreta de dia, forte de noite). Na chuva, o chão molhado
    // também reflete (mais fraco). O vapor continua saindo quando o fogo está quase na beira.
    const tom = sc && sc.tone || 'dia', FT = { dia: 0.35, amanhecer: 0.5, entardecer: 0.7, noite: 1, breu: 1 }[tom] || 0.5;
    const wkR = sc && sc.weather && sc.weather.k ? String(sc.weather.k) : '', chR = /chuva|garoa|tempest|granizo/.test(wkR);
    const frR = chR && sc.id && ACUM.has(sc.id + ':c') ? Math.min(1, (Date.now() - ACUM.get(sc.id + ':c')) / 60000) : 0;
    const fontes = (fogos || []).map(o => [o.x / k, o.y / k, o.c || '#ff9d4d', o.cel / k, o.fogo !== false, o.x, o.y]);
    for (const [x, y] of f.luzes) fontes.push([x, y, '#ffd98a', 8 / 1, false, x * k, y * k]);
    ctx.globalCompositeOperation = 'lighter';
    if (f.lab) for (const [fx, fy, cor, CEL, ehFogo, sx, sy] of fontes.slice(0, 80)) {
      if (!vis(sx, sy + CEL * k * 2)) continue;
      const L = Math.round(CEL * (ehFogo ? 3.2 : 2.6)), R = Math.round(CEL * 3.4);
      let perto = 1e9;
      // a coluna: linhas curtas, uma sim outra não, cada vez mais estreitas e fracas
      for (let dy = 1; dy <= L; dy++) {
        const Y = Math.round(fy + dy), u = dy / L; if (Y < 0 || Y >= f.PH) continue;
        if (((dy + Math.floor(T * 6)) % 3) === 0) continue;
        const ond = Math.sin(T * 3.1 + Y * 0.8) * (1 + u * 2), w = Math.max(1, Math.round((1 - u) * 3 + 1 + Math.sin(T * 5 + Y) * 0.8));
        for (let ix = -w; ix <= w; ix++) {
          const X = Math.round(fx + ond + ix); if (X < 0 || X >= f.PW) continue;
          const v = f.lab[Y * f.PW + X], agua = v === 97; if (!agua && !(frR > 0.1 && v !== 119 && !(f.alto && f.alto[Y * f.PW + X]))) continue;
          if (agua) perto = Math.min(perto, dy);
          const a = (1 - u) * (1 - Math.abs(ix) / (w + 1)) * FT * (agua ? 0.85 : 0.35 * frR) * (0.65 + 0.35 * Math.sin(T * 7 + Y * 1.3 + ix));
          if (a < 0.03) continue;
          ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = ix === 0 && u < 0.4 && FT > 0.6 ? '#fff4d0' : cor; ctx.fillRect(X * k, Y * k, sq, sq);
        }
      }
      // o brilho espalhado na água em volta (mais fraco)
      for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i += 2) {
        const X = Math.round(fx + i), Y = Math.round(fy + j); if (X < 0 || Y < 0 || X >= f.PW || Y >= f.PH || f.lab[Y * f.PW + X] !== 97) continue;
        const d = Math.hypot(i, j); perto = Math.min(perto, d); if (d > R) continue;
        if ((Y + Math.floor(T * 5)) % 2) continue;
        const tr = 0.5 + 0.5 * Math.sin(T * 6 + Y * 0.9 + X * 0.2), a = Math.pow(1 - d / R, 1.3) * 0.75 * tr * FT;
        if (a < 0.04) continue;
        ctx.globalAlpha = a; ctx.fillStyle = tr > 0.75 ? '#fff0c0' : cor; ctx.fillRect((X + Math.sin(T * 3 + Y) * 0.8) * k, Y * k, sq * 2, sq);
      }
      if (ehFogo && perto < CEL * 1.5) for (let i = 0; i < 3; i++) {      // o vapor na beira
        const u = (T * 0.45 + i / 3 + CEL * 0.001) % 1, r = (2 + u * 5) * k; ctx.globalAlpha = (1 - u) * 0.22; ctx.fillStyle = '#f2f5f8'; ctx.fillRect(sx - r + Math.sin(T + i * 2) * 4 * k, sy - u * 18 * k - r * 0.6, r * 2, r * 1.2);
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    // (lote 408) as estrelas do espaço piscando (e uma estrela cadente de vez em quando)
    if (f.estrelas && f.estrelas.length) {
      const es = f.estrelas;
      for (let i = 0; i < es.length; i += 2) { const x = es[i], y = es[i + 1]; if (!vis(x * k, y * k)) continue; const b = 0.5 + 0.5 * Math.sin(T * (1 + h32(i, 1, 415) * 3) + i); ctx.globalAlpha = 0.25 + 0.75 * b; ctx.fillStyle = i % 7 ? '#ffffff' : '#bcd0ff'; ctx.fillRect(x * k, y * k, sq, sq); }
      const per = 6, u = (T % per) / per;
      if (u < 0.2) { const kk = Math.floor(T / per), x0 = h32(kk, 1, 417) * f.PW, y0 = h32(kk, 2, 417) * f.PH * 0.6, v = u / 0.2; ctx.globalAlpha = (1 - v); ctx.fillStyle = '#ffffff'; for (let s2 = 0; s2 < 8; s2++) ctx.fillRect((x0 + v * 60 - s2 * 2) * k, (y0 + v * 30 - s2) * k, sq, sq); }
      ctx.globalAlpha = 1;
    }
    // (lote 423) a vida de cada bioma
    if (f.areiaP) {
      const V2 = forcaDoVento(sc);
      ctx.fillStyle = '#ecd8a4';
      for (let i = 0; i < f.areiaP.length; i += 2) { for (let g2 = 0; g2 < 2; g2++) { const u = ((T * 9 * V2 + i * 3.7 + g2 * 13) % 40) / 40, x = f.areiaP[i] - 20 + u * 40, y = f.areiaP[i + 1] + Math.sin(u * 6 + i) * 2 + g2 * 3; if (!vis(x * k, y * k)) continue; ctx.globalAlpha = Math.sin(u * Math.PI) * 0.55 * Math.min(1, V2 / 1.2); ctx.fillRect(x * k, y * k, sq * 2, sq); } }
      for (let i = 0; i < f.cinzaP.length; i += 2) { const u = (T * 0.25 + h32(i, 1, 497)) % 1, x = f.cinzaP[i] + Math.sin(T + i) * 4, y = f.cinzaP[i + 1] - u * 30; if (!vis(x * k, y * k)) continue; ctx.globalAlpha = Math.sin(u * Math.PI) * 0.8; ctx.fillStyle = u < 0.35 ? '#ffb040' : '#8a8480'; ctx.fillRect(x * k, y * k, sq, sq); }
      for (let i = 0; i < f.brilhoP.length; i += 2) { const a = Math.sin(T * 2.4 + i * 1.7); if (a < 0.85) continue; const x = f.brilhoP[i], y = f.brilhoP[i + 1]; if (!vis(x * k, y * k)) continue; ctx.globalAlpha = (a - 0.85) / 0.15; ctx.fillStyle = '#ffffff'; ctx.fillRect(x * k, (y - 1) * k, sq, sq * 3); ctx.fillRect((x - 1) * k, y * k, sq * 3, sq); }
      for (let i = 0; i < f.polenP.length; i += 2) { const x = f.polenP[i] + Math.sin(T * 0.3 + i) * 8, y = f.polenP[i + 1] + Math.cos(T * 0.23 + i * 0.7) * 6; if (!vis(x * k, y * k)) continue; ctx.globalAlpha = 0.35 + 0.3 * Math.sin(T + i); ctx.fillStyle = '#f4e88a'; ctx.fillRect(x * k, y * k, sq, sq); }
      ctx.globalAlpha = 1;
    }
    // (lote 421) as bordas de cinema: a névoa que sobe do abismo, e as cachoeiras descendo pela rocha
    if (f.nevoaV && f.nevoaV.length) {
      const nv = f.nevoaV;
      for (let i = 0; i < nv.length; i += 2) {
        const u = (T * 0.05 + h32(i, 1, 465)) % 1, x = nv[i] + Math.sin(T * 0.2 + i) * 6, y = nv[i + 1] - u * 18; if (!vis(x * k, y * k)) continue;
        puff(x, y, (7 + (i % 5) * 1.5) * (f.abis ? 0.9 : 1.1), (7 + (i % 5) * 1.5) * 0.6, f.abis ? '#7c88a8' : '#b4b0c8', Math.sin(u * Math.PI) * (f.abis ? 0.09 : 0.2));
      }
      ctx.globalAlpha = 1;
    }
    if (f.quedas && f.quedas.length) {
      const qd = f.quedas, Hq = f.Hq || 14;
      for (let i = 0; i < qd.length; i += 3) {
        const x0 = qd[i], yb = qd[i + 1], lava = qd[i + 2] === 1; if (!vis(x0 * k, yb * k)) continue;
        for (let dx = -2; dx <= 2; dx++) for (let dy = Hq; dy >= 1; dy--) {
          const fase = (T * (lava ? 1.6 : 4) + dy * 0.35 + h32(dx, i, 467) * 3) % 3, c = lava ? (fase < 1 ? '#ffd24a' : fase < 2 ? '#ff8a24' : '#d4421c') : (fase < 1 ? '#ffffff' : fase < 2 ? '#9cc8f0' : '#5a96d8');
          ctx.fillStyle = c; ctx.fillRect((x0 + dx) * k, (yb - dy) * k, sq, sq);
        }
        const sp = (T * 3 + i) % 1; ctx.globalAlpha = 0.5 * (1 - sp); ctx.fillStyle = lava ? '#ffb040' : '#e8f4ff';
        ctx.fillRect((x0 - 3 - sp * 4) * k, (yb + 1) * k, (6 + sp * 8) * k, sq * 2); ctx.globalAlpha = 1;
      }
    }
    // (lote 406) debaixo da terra: o fundo escuro do abismo (com a névoa subindo), as gotas pingando do teto e a poeira caindo
    if (f.sub) {
      for (const [x0, y0, w, h] of f.abismos || []) {
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x0 * k, y0 * k, w * k, h * k);
        for (let i = 0; i < 8; i++) { const u = (T * 0.08 + i / 8) % 1, x = x0 + w * h32(i, 1, 321), y = y0 + h * (1 - u); ctx.globalAlpha = Math.sin(u * Math.PI) * 0.12; ctx.fillStyle = '#9aa0b0'; ctx.fillRect((x - 6) * k, (y - 2) * k, 12 * k, 4 * k); }
        ctx.globalAlpha = 1;
      }
      const gt = f.gotas || [];
      for (let i = 0; i < gt.length; i += 2) {
        const per = 2.5 + h32(i, 3, 323) * 4, u = ((T + h32(i, 4, 325) * per) % per) / per, x = gt[i], y = gt[i + 1]; if (!vis(x * k, y * k)) continue;
        if (u < 0.12) { ctx.globalAlpha = 0.8; ctx.fillStyle = '#b8d0e8'; ctx.fillRect(x * k, (y - 6 + u / 0.12 * 6) * k, sq, sq * 1.5); }
        else if (u < 0.4) { const r = 0.5 + (u - 0.12) * 8; ctx.globalAlpha = (0.4 - u) * 2; ctx.strokeStyle = '#a8c0d8'; ctx.lineWidth = sq * 0.6; ctx.strokeRect((x - r) * k, (y - r * 0.5) * k, r * 2 * k, r * k); }
      }
      ctx.fillStyle = '#c8bca8';
      for (let i = 0; i < 70; i++) { const fase = T * 0.12 + h32(i, 5, 327), slot = Math.floor(fase), u = fase - slot, x = h32(i, slot, 329) * f.PW, y = h32(i, slot, 331) * f.PH + u * 20; if (!vis(x * k, y * k)) continue; ctx.globalAlpha = Math.sin(u * Math.PI) * 0.35; ctx.fillRect(x * k, y * k, sq, sq); }
      ctx.globalAlpha = 1;
    }
    // (lote 405) a lua na água: de noite, sem nuvem de chuva nem neblina, brilhos prateados piscando, mais juntos numa faixa
    if (tom === 'noite' && f.lab && !chR && !/neblina|nevoa|tempest/.test(wkR)) {
      const cx = f.PW * 0.66;
      for (let i = 0; i < 260; i++) {
        const fase = T * 0.7 + h32(i, 2, 271), slot = Math.floor(fase), u = fase - slot, faixa = h32(i, slot, 273) < 0.7;
        const x = Math.floor(faixa ? cx + (h32(i, slot, 275) - 0.5) * f.PW * 0.16 + Math.sin(T * 2 + i) * 2 : h32(i, slot, 275) * f.PW), y = Math.floor(h32(i, slot, 277) * f.PH);
        if (x < 0 || x >= f.PW || f.lab[y * f.PW + x] !== 97 || !vis(x * k, y * k)) continue;
        ctx.globalAlpha = Math.sin(u * Math.PI) * (faixa ? 0.8 : 0.45); ctx.fillStyle = faixa && u > 0.4 && u < 0.6 ? '#ffffff' : '#cfdcff';
        ctx.fillRect(x * k, y * k, sq * (faixa ? 2 : 1), sq);
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalAlpha = 1;
    { const wk2 = sc && sc.weather && sc.weather.k ? String(sc.weather.k) : '', chv = /chuva|garoa|tempest|granizo/.test(wk2), umido = chv || /neblina|nevoa/.test(wk2);
      if (chv) {
        const chave = (sc.id || '') + ':c', fr = ACUM.has(chave) ? Math.min(1, (Date.now() - ACUM.get(chave)) / 60000) : 0;
        // o chão molhado: mais escuro e as pedras brilhando (seco em volta do fogo)
        if (fr > 0.02 && f.lab) {
          if (!f.molhaCv) {
            const cm = document.createElement('canvas'); cm.width = f.PW; cm.height = f.PH; const gm2 = cm.getContext('2d'), im = gm2.createImageData(f.PW, f.PH), d = im.data;
            for (let i = 0; i < f.lab.length; i++) {
              const v = f.lab[i]; if (v === 97 || v === 76 || v === 119 || (f.alto && f.alto[i])) continue;
              const x = i % f.PW, y = (i / f.PW) | 0, pedra = v === 80 || v === 71 || v === 109 || v === 112 || v === 107 || v === 75 || v === 69 || v === 101;
              if (pedra && h32(x, y, 259) < 0.035) { d[i * 4] = 210; d[i * 4 + 1] = 228; d[i * 4 + 2] = 248; d[i * 4 + 3] = 120; }
              else { d[i * 4] = 14; d[i * 4 + 1] = 22; d[i * 4 + 2] = 40; d[i * 4 + 3] = 58; }
            }
            gm2.putImageData(im, 0, 0); f.molhaCv = cm;
          }
          const dr = derretido((fogos || []).filter(o => o.g), k); let src = f.molhaCv;
          if (dr.length) {
            const c2 = f.molhaTmp || (f.molhaTmp = document.createElement('canvas')); if (c2.width !== f.PW || c2.height !== f.PH) { c2.width = f.PW; c2.height = f.PH; }
            const g3 = c2.getContext('2d'); g3.globalCompositeOperation = 'copy'; g3.drawImage(f.molhaCv, 0, 0); g3.globalCompositeOperation = 'destination-out';
            for (const [x, y, r] of dr) { const gr = g3.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.7, 'rgba(0,0,0,0.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g3.fillStyle = gr; g3.beginPath(); g3.arc(x, y, r, 0, Math.PI * 2); g3.fill(); }
            g3.globalCompositeOperation = 'source-over'; src = c2;
          }
          const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.globalAlpha = fr; ctx.drawImage(src, 0, 0, f.PW * k, f.PH * k); ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = sm;
        }
        // os pingos na água: anéis que abrem e somem
        if (f.lab) for (let i = 0; i < 90; i++) {
          const fase = T * 1.6 + h32(i, 1, 261), slot = Math.floor(fase), u = fase - slot;
          const x = Math.floor(h32(i, slot, 263) * f.PW), y = Math.floor(h32(i, slot, 265) * f.PH);
          if (f.lab[y * f.PW + x] !== 97 || !vis(x * k, y * k)) continue;
          const r = 0.6 + u * 3; ctx.globalAlpha = (1 - u) * 0.55; ctx.strokeStyle = '#d6e6f4'; ctx.lineWidth = sq * 0.7; ctx.strokeRect((x - r) * k, (y - r * 0.5) * k, r * 2 * k, r * k);
        }
        // a goteira: gotas caindo da beira dos telhados, com o respingo no chão
        const bb = f.beirais || [];
        ctx.fillStyle = '#cfe0f0';
        for (let i = 0; i < bb.length; i += 2) {
          const u = (T * 1.1 + h32(i, 5, 267)) % 1, x = bb[i], y = bb[i + 1]; if (!vis(x * k, y * k)) continue;
          if (u < 0.7) { ctx.globalAlpha = 0.75; ctx.fillRect(x * k, (y + u / 0.7 * 5) * k, sq, sq * 1.6); }
          else { ctx.globalAlpha = (1 - u) * 2; ctx.fillRect((x - 1) * k, (y + 5) * k, sq, sq); ctx.fillRect((x + 1) * k, (y + 5) * k, sq, sq); }
        }
        ctx.globalAlpha = 1;
      }
      // o lampião com halo na chuva e na neblina
      if (umido) for (const [x, y] of f.luzes) {
        if (!vis(x * k, y * k)) continue;
        const fl = 0.8 + 0.2 * Math.sin(T * 2 + x);
        for (const [rr, a] of [[16, 0.05], [11, 0.06], [7, 0.08]]) { ctx.globalAlpha = a * fl; ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(x * k, y * k, rr * k, 0, Math.PI * 2); ctx.fill(); }
        ctx.globalAlpha = 1;
      }
    }
    // os lampiões: a chama treme
    for (const [x, y] of f.luzes) {
      if (!vis(x * k, y * k)) continue;
      const fl = 0.55 + 0.45 * Math.abs(Math.sin(T * 9 + x) * Math.sin(T * 5.3 + y));
      ctx.globalAlpha = (f.noite ? 0.35 : 0.18) * fl; ctx.fillStyle = '#ffcc66';
      const r = (f.noite ? 6 : 4) * k; ctx.fillRect(x * k - r, y * k - r * 0.5, r * 2, r); ctx.fillRect(x * k - r * 0.5, y * k - r, r, r * 2);
      ctx.globalAlpha = 1; ctx.fillStyle = fl > 0.7 ? '#fff2b0' : '#ffb347'; ctx.fillRect(x * k - sq / 2, y * k - sq / 2, sq, sq);
    }
    // as chaminés: três bolinhas de fumaça subindo e sumindo
    for (const [x, y] of f.fumaca) {
      if (!vis(x * k, y * k)) continue;
      for (let n = 0; n < 3; n++) {
        const u = (T * 0.45 + n / 3 + (x * 0.013 + y * 0.007)) % 1, sx = x + Math.sin(u * 5 + x) * 2 + u * 4, sy = y - u * 14, s2 = (1 + u * 2) * k;
        ctx.globalAlpha = 0.55 * (1 - u); ctx.fillStyle = f.noite ? '#6a7088' : '#c9c9cf'; ctx.fillRect(sx * k - s2 / 2, sy * k - s2 / 2, s2, s2);
      }
      ctx.globalAlpha = 1;
    }
  }
  /* (lote 303) O mapa vivo, por cima do chão: o capim e as flores ao vento (mais forte com vento, chuva ou tempestade), as
     borboletas de dia, as folhas que caem das copas, a correnteza dos rios, a espuma da beira, os círculos e os peixes da
     água larga; e os tokens: a grama abre em volta de quem está no capim, a água faz círculos em volta de quem está nela, e
     quem anda na neve, na areia, na lama ou na terra deixa pegadas (que somem em ~1 minuto). Só neste aparelho. */
  const pegadas = [], ondeEstava = new Map();
  function forcaDoVento(sc) {
    const w = sc && sc.weather && sc.weather.k ? String(sc.weather.k) : '';
    return /tempest|furac|venda/.test(w) ? 2.6 : /vento/.test(w) ? 2.1 : /chuva|garoa/.test(w) ? 1.5 : /neve|nevasc/.test(w) ? 1.2 : 1;
  }
  /* (lote 593) o capim inteiro numa folha só, um ponto por ponto da arte, só do pedaço que está na tela: antes, cada fiapo eram
     três retângulos por quadro (milhares). O vento anda ~10 vezes por segundo; arrastar o mapa não espera por ele */
  const CAPIM = { cv: null, k: '' }, rgb32 = s => { const n = parseInt(s.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; };
  function capim(ctx, f, k, T, V, sopro, inverno, COR, FLOR) {
    const m = ctx.getTransform(); if (m.b || m.c || !(m.a > 0) || !(k >= 0.5)) return false;
    const e = m.a * k, q = 48, x0 = Math.max(0, Math.floor((-m.e / e - 3) / q) * q), y0 = Math.max(0, Math.floor((-m.f / e - 3) / q) * q), x1 = Math.min(f.PW, Math.ceil(((ctx.canvas.width - m.e) / e + 3) / q) * q), y1 = Math.min(f.PH, Math.ceil(((ctx.canvas.height - m.f) / e + 3) / q) * q), w = x1 - x0, h = y1 - y0;
    if (w < 1 || h < 1) return true; if (w * h > 4e6) return false;
    if (!CAPIM.cv) CAPIM.cv = document.createElement('canvas'); const cv = CAPIM.cv, ch = [x0, y0, w, h, Math.floor(T * 10), V, f.tufos.length, f.bloq ? 1 : 0].join();
    if (CAPIM.k !== ch || CAPIM.f !== f || CAPIM.b !== f.bloq) {
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const g = cv.getContext('2d'), im = g.createImageData(w, h), D = new Uint32Array(im.data.buffer), L = f.tufos, C = COR.map(([a, b]) => [rgb32(inverno ? '#c9d3d8' : a), b ? rgb32(inverno ? '#eef3f5' : b) : 0]), F = FLOR.map(rgb32);
      const p = (x, y, c) => { x -= x0; y -= y0; if (x >= 0 && y >= 0 && x < w && y < h) D[y * w + x] = c; };
      for (let i = 0; i < L.length; i += 3) { const x = L[i], y = L[i + 1]; if (x < x0 - 3 || y < y0 - 3 || x > x1 + 3 || y > y1 + 3 || (f.bloq && f.bloq[y * f.PW + x])) continue; const tp = L[i + 2], v = sopro(x, y) * V, d = v > 1.1 ? 2 : v > 0.35 ? 1 : v < -0.9 ? -1 : 0, [a, b] = C[tp]; p(x, y, a); p(x + (d > 1 ? 1 : 0), y - 1, a); if (tp === 2) p(x + d, y - 2, F[(x * 7 + y * 3) % F.length]); else if (b) p(x + d, y - 2, b); }
      g.putImageData(im, 0, 0); CAPIM.k = ch; CAPIM.f = f; CAPIM.b = f.bloq;
    }
    const s = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(cv, x0 * k, y0 * k, w * k, h * k); ctx.imageSmoothingEnabled = s; return true;
  }
  function vida(ctx, cv, k, t, vis, sc, toks) {
    const f = cv._fx; if (!f || !f.tufos) return;
    const T = t / 1000, sq = Math.max(k, 0.5), V = forcaDoVento(sc), outono = f.est === 'outono', inverno = f.est === 'inverno';
    const livre = (x, y) => !f.bloq || !f.bloq[Math.round(y) * f.PW + Math.round(x)];   // (lote 312) nada da água passa por cima da ponte
    const sopro = (x, y) => Math.sin(x * 0.045 + y * 0.02 - T * 1.8 * V) * 0.7 + Math.sin(x * 0.11 - T * 3.1 * V + y * 0.05) * 0.3;
    // 1) o capim: um fiapo de 2 a 3 pontos; a ponta dobra para o lado do vento
    const COR = [['#5f9a3c', '#8fc85a'], ['#a58a45', '#d4bb6a'], ['#5f9a3c', null], ['#8a8a30', '#c9c060']];
    const FLOR = ['#f2e14c', '#f07aa8', '#ffffff', '#b48cf0', '#ff9a4a'];
    if (k * (window.devicePixelRatio || 1) >= 0.9 && !capim(ctx, f, k, T, V, sopro, inverno, COR, FLOR)) for (let i = 0; i < f.tufos.length; i += 3) {
      const x = f.tufos[i], y = f.tufos[i + 1], tp = f.tufos[i + 2];
      if (f.bloq && f.bloq[y * f.PW + x]) continue;
      if (!vis(x * k, y * k)) continue;
      const w = sopro(x, y) * V, d = w > 1.1 ? 2 : w > 0.35 ? 1 : w < -0.9 ? -1 : 0;
      const [c0, c1] = COR[tp];
      ctx.fillStyle = inverno ? '#c9d3d8' : c0; ctx.fillRect(x * k, y * k, sq, sq);
      ctx.fillRect((x + (d > 1 ? 1 : 0)) * k, (y - 1) * k, sq, sq);
      if (tp === 2) { ctx.fillStyle = FLOR[(x * 7 + y * 3) % FLOR.length]; ctx.fillRect((x + d) * k, (y - 2) * k, sq, sq); }
      else if (c1) { ctx.fillStyle = inverno ? '#eef3f5' : c1; ctx.fillRect((x + d) * k, (y - 2) * k, sq, sq); }
    }
    if (!f.noite) {
      // 2) as borboletas: perto das flores, voo em oito com a asa batendo
      const flores = []; for (let i = 0; i < f.tufos.length && flores.length < 40; i += 3) if (f.tufos[i + 2] === 2) flores.push(f.tufos[i], f.tufos[i + 1]);
      if (!inverno) for (let b = 0; b < Math.min(8, flores.length / 2); b++) {
        const fx0 = flores[(b * 5 % (flores.length / 2)) * 2], fy0 = flores[(b * 5 % (flores.length / 2)) * 2 + 1];
        const x = fx0 + Math.sin(T * 0.9 + b) * 14 + Math.sin(T * 2.3 + b * 2) * 3, y = fy0 - 8 + Math.sin(T * 1.8 + b * 3) * 6;
        if (!vis(x * k, y * k)) continue;
        const aberta = Math.sin(T * 14 + b) > 0, cor = ['#f2e14c', '#f07aa8', '#7ab8ff', '#ffffff'][b % 4];
        ctx.fillStyle = cor; ctx.fillRect(Math.round(x - (aberta ? 1 : 0)) * k, Math.round(y) * k, sq, sq); ctx.fillRect(Math.round(x + (aberta ? 1 : 0)) * k, Math.round(y) * k, sq, sq);
        ctx.fillStyle = '#2a2230'; ctx.fillRect(Math.round(x) * k, Math.round(y) * k, sq * 0.6, sq);
      }
    }
    // 3) as folhas que caem das copas (mais no outono e com vento)
    const nFolhas = Math.min((f.copas || []).length, Math.round((outono ? 22 : 8) * V));
    for (let i = 0; i < nFolhas; i++) {
      const [cx0, cy0, r] = f.copas[(i * 7) % f.copas.length], ciclo = 5 + (i % 4), u = ((T + i * 1.37) % ciclo) / ciclo;
      const x = cx0 + (h32(i, 3, 41) - 0.5) * r + u * 26 * V + Math.sin(u * 12 + i) * 3, y = cy0 - r * 0.3 + u * 22;
      if (!vis(x * k, y * k)) continue;
      ctx.globalAlpha = u < 0.85 ? 1 : (1 - u) / 0.15; ctx.fillStyle = outono ? (i % 2 ? '#d9822b' : '#b8562a') : inverno ? '#e8eef2' : (i % 2 ? '#7fb24a' : '#5a8a35');
      ctx.fillRect(Math.round(x) * k, Math.round(y) * k, sq, sq); ctx.globalAlpha = 1;
    }
    // 4) a correnteza: tracinhos claros que andam no sentido do rio
    for (let i = 0; i < f.fluxo.length; i += 4) {
      const x0 = f.fluxo[i], y0 = f.fluxo[i + 1], dx = f.fluxo[i + 2], dy = f.fluxo[i + 3];
      const u = ((T * 0.9 + h32(x0, y0, 43) * 3) % 3) / 3, x = x0 + dx * (u * 18 - 9), y = y0 + dy * (u * 18 - 9);
      if (!vis(x * k, y * k) || !livre(x, y)) continue;
      ctx.globalAlpha = Math.sin(u * Math.PI) * 0.8; ctx.fillStyle = '#d8f0ff';
      ctx.fillRect(Math.round(x) * k, Math.round(y) * k, sq, sq); ctx.fillRect(Math.round(x - dx) * k, Math.round(y - dy) * k, sq, sq);
      ctx.globalAlpha = 1;
    }
    // 5) a beira: a espuma vai e volta
    for (let i = 0; i < f.margem.length; i += 4) {
      const x = f.margem[i], y = f.margem[i + 1]; if (!vis(x * k, y * k) || !livre(x, y)) continue;
      const w = Math.sin(T * 1.6 + x * 0.21 + y * 0.17); if (w < 0.2) continue;
      const o = w > 0.75 ? 0 : 1;
      ctx.fillStyle = w > 0.75 ? 'rgba(255,255,255,0.85)' : 'rgba(220,240,255,0.55)';
      ctx.fillRect((x - f.margem[i + 2] * o) * k, (y - f.margem[i + 3] * o) * k, sq, sq);
    }
    // 6) a água larga: um círculo que abre aqui e ali, e um peixe que pula de vez em quando
    if (f.largo.length) {
      for (let r = 0; r < 4; r++) {
        const ciclo = 3.5 + r, j = Math.floor((T + r * 1.7) / ciclo), u = ((T + r * 1.7) % ciclo) / ciclo, idx = (Math.floor(h32(j, r, 47) * f.largo.length / 2)) * 2;
        const x = f.largo[idx], y = f.largo[idx + 1]; if (!vis(x * k, y * k) || !livre(x, y)) continue;
        anel(ctx, x, y, 1 + u * 6, k, sq, `rgba(220,240,255,${(0.7 * (1 - u)).toFixed(2)})`);
      }
      if (!inverno) { const ciclo = 7, j = Math.floor(T / ciclo), u = (T % ciclo) / ciclo, idx = (Math.floor(h32(j, 9, 53) * f.largo.length / 2)) * 2, x0 = f.largo[idx], y0 = f.largo[idx + 1];
        if (!livre(x0, y0)) {} else if (u < 0.14 && vis(x0 * k, y0 * k)) { const v = u / 0.14, x = x0 - 4 + v * 8, y = y0 - Math.sin(v * Math.PI) * 7; ctx.fillStyle = '#c8d6e0'; ctx.fillRect(Math.round(x) * k, Math.round(y) * k, sq * 2, sq); ctx.fillStyle = '#7a8a96'; ctx.fillRect(Math.round(x + 2) * k, Math.round(y) * k, sq, sq); }
        else if (u < 0.3 && vis(x0 * k, y0 * k)) anel(ctx, x0 + 4, y0, 1 + (u - 0.14) * 40, k, sq, `rgba(235,248,255,${(0.8 * (1 - (u - 0.14) / 0.16)).toFixed(2)})`); }
    }
    // 7) os tokens no chão
    if (toks && toks.length && f.lab) {
      const agora = performance.now();
      for (const tk of toks) {
        const x = Math.round(tk.x / k), y = Math.round(tk.y / k), r = Math.max(4, tk.r / k);
        if (x < 0 || y < 0 || x >= f.PW || y >= f.PH) continue;
        const sob = f.lab[y * f.PW + x];
        // as pegadas: andou mais de meio quadrado, ficam marcas no caminho
        const ant = ondeEstava.get(tk.id);
        if (ant && (ant[0] !== x || ant[1] !== y)) {
          const dist = Math.hypot(x - ant[0], y - ant[1]), passo = f.S * 0.45;
          if (dist > f.S * 0.4 && dist < f.S * 40) for (let s2 = passo; s2 < dist; s2 += passo) {
            const px_ = ant[0] + (x - ant[0]) * s2 / dist, py_ = ant[1] + (y - ant[1]) * s2 / dist, chao = f.lab[Math.round(py_) * f.PW + Math.round(px_)];
            if (chao === 110 || chao === 65 || chao === 108 || chao === 116 || chao === 101) { const lado = (pegadas.length % 2 ? 1 : -1) * 2; pegadas.push([px_ - (y - ant[1]) / dist * lado, py_ + (x - ant[0]) / dist * lado, agora, chao]); }
          }
          if (pegadas.length > 600) pegadas.splice(0, pegadas.length - 600);
        }
        ondeEstava.set(tk.id, [x, y]);
        if (sob === 97) { for (let n = 0; n < 2; n++) { const u = ((T * 0.8 + n / 2) % 1); anel(ctx, x, y, r * 1.1 + u * r * 1.1, k, sq, `rgba(230,246,255,${(0.75 * (1 - u)).toFixed(2)})`); } }
        else if (sob === 103 || sob === 83 || sob === 106 || sob === 46 || sob === 70) {
          // o capim abre em volta: fiapos deitados para fora
          ctx.fillStyle = sob === 83 ? '#c2a85a' : '#7fb24a';
          for (let a = 0; a < 10; a++) { const ang = a / 10 * Math.PI * 2 + 0.3, bx = x + Math.cos(ang) * (r + 1), by = y + Math.sin(ang) * (r * 0.8 + 1); ctx.fillRect(Math.round(bx) * k, Math.round(by) * k, sq, sq); ctx.fillRect(Math.round(bx + Math.cos(ang) * 2) * k, Math.round(by + Math.sin(ang) * 1.5) * k, sq, sq); }
        }
      }
    }
    if (pegadas.length) {
      const agora = performance.now();
      for (let i = pegadas.length - 1; i >= 0; i--) {
        const [x, y, t0, chao] = pegadas[i], idade = (agora - t0) / 60000; if (idade >= 1) { pegadas.splice(i, 1); continue; }
        if (!vis(x * k, y * k)) continue;
        ctx.globalAlpha = (1 - idade) * 0.7; ctx.fillStyle = chao === 110 ? '#8fa6b8' : chao === 65 ? '#a8864e' : '#3e2c1c';
        ctx.fillRect(Math.round(x) * k, Math.round(y) * k, sq * 2, sq); ctx.fillRect(Math.round(x) * k, Math.round(y + 1) * k, sq, sq);
      }
      ctx.globalAlpha = 1;
    }
  }
  /* (lote 488) A cachoeira que se mexe: em cada coluna, riscos brancos descem cada um no seu tempo; embaixo, a espuma ferve, abre em
     ondas e solta o borrifo. A corredeira é só a espuma na quebra, correndo para o lado de baixo. */
  function quedaDagua(ctx, f, k, T, vis, sq) {
    const c = f.caiu, S2 = f.S || S;
    for (let i = 0; i < c.length; i += 5) {
      const x = c[i], y = c[i + 1], h = c[i + 2], tp = c[i + 3], ld = c[i + 4], r = h32(x, y, 641); if (!vis(x * k, y * k)) continue;
      if (tp === 0) {
        if (h < 2) continue;
        for (let n = 0; n < 2; n++) { const l = 3 + r * 4, u = ((T * (1.5 + r * 0.7) + r * 7 + n * 0.5) % 1) * (h + l) - l, a = Math.max(0, u), b = Math.min(h, u + l); if (b > a) { ctx.fillStyle = n ? '#ffffff' : '#c4e6f6'; ctx.fillRect(x * k, (y + a) * k, sq, (b - a) * k); } }
        if (ld) { ctx.globalAlpha = 1; continue; }      // (cortada pela margem: sem espuma no pé)
        const p = Math.sin(T * 7 + x * 1.7) * 1.2, e = 2 + ((r * 3) | 0); ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.95; ctx.fillRect(x * k, (y + h - 1 + p) * k, sq, sq * e);
        if (x % 3 === 0) { const u = (T * 0.55 + r) % 1; ctx.globalAlpha = (1 - u) * 0.7; ctx.fillStyle = '#e4f4fc'; ctx.fillRect((x + Math.sin(r * 9) * u * 5) * k, (y + h + 2 + u * S2 * 1.1) * k, sq * 3, sq); ctx.globalAlpha = (1 - u) * 0.34; const m = 2 + u * 5; ctx.fillStyle = '#f4fbff'; ctx.fillRect((x + (r - 0.5) * 8 - m / 2) * k, (y + h - 2 - u * S2 * 0.9 - m / 2) * k, m * k, m * k); }
        ctx.globalAlpha = 1;
      } else {
        const u = (T * 1.1 + r) % 1, d = u * S2 * 0.8; ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.9; if (Math.sin(T * 8 + r * 9) > -0.3) ctx.fillRect(x * k, y * k, sq, sq); ctx.globalAlpha = (1 - u) * 0.8; ctx.fillStyle = '#dcf0fa';
        if (tp === 1) ctx.fillRect((x + ld * d) * k, y * k, sq * 2, sq); else ctx.fillRect(x * k, (y - d) * k, sq, sq * 2); ctx.globalAlpha = 1;
      }
    }
  }
  function anel(ctx, x, y, r, k, sq, cor) {
    ctx.fillStyle = cor; const n = Math.max(8, Math.round(r * 5));
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; ctx.fillRect(Math.round(x + Math.cos(a) * r) * k, Math.round(y + Math.sin(a) * r * 0.6) * k, sq, sq); }
  }
  /* (lote 293) Vários planos numa cena só (os andares lado a lado): cada um deslocado ox quadrados para a direita; o resto
     do chão fica vazio (o vão escuro). → o plano junto (W × H quadrados) */
  // (lote 295) o deslocamento de cada plano: ox (só para a direita) ou [ox, oy]
  /* (lote 430) uma peça do mapa andando (dx, dy) quadrados, de qualquer tipo: antes, ao juntar os andares, só alguns tipos andavam
     (o tapete, o poço, o canteiro e as lanternas dos outros andares caíam todos em cima do primeiro) */
  const DOIS = new Set(['fac', 'arc', 'fal', 'b', 'q', 'B', 'M', 'x', 'E', 'X', 'w', 'm', 'A', 'I', 'U', 'N', 'D', 'l', 'G']);
  function andaPeca(n, dx, dy) {
    const f1 = v => +v.toFixed(2), par = l => (l || []).map((v, i) => f1(v + (i % 2 ? dy : dx)));
    if (n[0] === 'pal') { n[2] = par(n[2]); n[3] = (n[3] || []).map(g => [f1(g[0] + dx), f1(g[1] + dy), g[2]]); return n; }
    if (n[0] === 'W' || n[0] === 'mf') { n[3] = par(n[3]); n[4] = (n[4] || []).map(g => [f1(g[0] + dx), f1(g[1] + dy), g[2]]); return n; }
    if (typeof n[1] === 'number') { n[1] = f1(n[1] + dx); n[2] = f1(n[2] + dy); }
    if (DOIS.has(n[0])) { n[3] = f1(n[3] + dx); n[4] = f1(n[4] + dy); }
    if (n[0] === 'cm') n[4] = par(n[4]);
    return n;
  }
  function juntar(planos, oxs, W, H) {
    const q = planos[0].q || 2, CW = W * q, CH = H * q, chao = new Uint8Array(CW * CH).fill(86);      // 'V': o vão escuro
    const o = [], f1 = v => +v.toFixed(1);
    planos.forEach((px, k) => {
      const dx = Array.isArray(oxs[k]) ? oxs[k][0] : oxs[k], dy = Array.isArray(oxs[k]) ? oxs[k][1] : 0;
      const d = decodar(px), pw = px.W * q, ph = px.H * q, ox = Math.round(dx * q), oy = Math.round(dy * q);
      for (let j = 0; j < ph && oy + j < CH; j++) { if (oy + j < 0) continue; for (let i = 0; i < pw && ox + i < CW; i++) if (ox + i >= 0) chao[(oy + j) * CW + ox + i] = d[j * pw + i]; }
      for (const pc of px.o || []) {
        const n = pc.slice();
        andaPeca(n, dx, dy);
        o.push(n);
      }
    });
    const out = { v: 1, q, W, H, c: encodar(chao), o, n: 1, jn: 1 };
    // (lote 390) a altura de cada pedaço (sem altura: o chão, nível 0)
    if (planos.some(p => p.alt)) {
      const alt = new Int8Array(CW * CH);
      planos.forEach((px, k) => {
        const A = altDe(px); if (!A) return;
        const dx = Array.isArray(oxs[k]) ? oxs[k][0] : oxs[k], dy = Array.isArray(oxs[k]) ? oxs[k][1] : 0, pw = px.W * q, ph = px.H * q, ox = Math.round(dx * q), oy = Math.round(dy * q);
        for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) { const X = ox + i, Y = oy + j; if (X >= 0 && Y >= 0 && X < CW && Y < CH) alt[Y * CW + X] = A[j * pw + i]; }
      });
      const c = altCod(alt); if (c) out.alt = c;
    }
    for (const k of ['est', 'noite', 'muros', 'fa', 'semNeve', 'semTetoX']) if (planos[0][k] != null) out[k] = planos[0][k];
    // (lote 557) o interior não tem telhado: com andares, ou ao lado do mapa de fora, a sala de tábua junto do pátio ganhava um
    if (planos.some(p => p.arrimo && p.alt)) out.arrimo = 1;      // (lote 558) a rua com degraus ao lado dos andares da casa
    if (planos.every(p => p.semTeto)) out.semTeto = 1; else planos.forEach((p, k) => { if (p.semTeto && k) out.semTetoX = Math.min(out.semTetoX == null ? 1e9 : out.semTetoX, Array.isArray(oxs[k]) ? oxs[k][0] : oxs[k]); });
    // (lote 328) os biomas de cada pedaço (o escolhido à mão vale para o pedaço inteiro dele)
    const bios = [];
    planos.forEach((px, k) => {
      const dx = Array.isArray(oxs[k]) ? oxs[k][0] : oxs[k], dy = Array.isArray(oxs[k]) ? oxs[k][1] : 0;
      const l = px.bio ? [[px.bio, 0, 0, px.W, px.H]] : Array.isArray(px.bios) ? px.bios : [];
      for (const b of l) if (Array.isArray(b) && b.length === 5) bios.push([b[0], b[1] + dx, b[2] + dy, b[3], b[4]]);
    });
    if (bios.length) out.bios = bios.slice(-40);
    return out;
  }
  /* (lote 354) o plano em branco de uma cena nova: o chão todo de um material só, sem peças (o pincel faz o resto) */
  function vazio(W, H, mat) {
    W = Math.max(4, Math.min(640, Math.round(W) || 30)); H = Math.max(4, Math.min(420, Math.round(H) || 20));
    const m = MAT_OK.has(mat) ? mat : 'g', q = 2;
    return { v: 1, q, W, H, c: m + (W * q * H * q > 1 ? W * q * H * q : ''), o: [], n: 1 };
  }
  // põe o plano em branco numa cena (do tamanho dela) e acerta a cor de fundo (o que aparece fora do mapa)
  const COR_FUNDO = { g: '#3d4a3a', t: '#4a3d2e', A: '#8a7a52', n: '#9aa3ad', k: '#4a4a4f', w: '#5a4330', V: '#0d0f14', a: '#1f3a52', l: '#3a3226', S: '#6e6434' };
  function emBranco(sc, mat) { sc.px = vazio(sc.cols, sc.rows, mat); if (COR_FUNDO[sc.px.c[0]]) sc.bgColor = COR_FUNDO[sc.px.c[0]]; return sc; }
  return { arruma, planoVivo, remDe, saiu, TEMPS, tempDe, neveNivel, neveDoTeto, altDe, altCod, rioDesce, vazio, emBranco, andaPeca, juntar, temFx, desenharFx, get S() { return S; }, sDe, MATS, ROOF: Object.keys(ROOF), decodar, encodar, valido, planoDe, desenhar, canvasDe, previa, murosDe, ESTACAO_NOMES };
})();
