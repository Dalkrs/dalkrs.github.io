/* A Cidade do Progresso (lotes 342-343) — em pixel, do zero. Lote 343: seis vezes maior (624 × 416 quadrados).
   Uma cidade magitec steampunk que sobe a encosta da Cordilheira da Forja em três níveis (as três castas):
     · embaixo, perto do Rio Turvo: o Baixio das Caldeiras (a parte industrial pobre) — fuligem, fábricas, chaminés,
       cortiços apertados e as ruelas onde as gangues se escondem;
     · no meio: o Distrito do Engenho (a tecnologia e os pensadores) — placas de metal, academia, observatório, torres;
     · em cima: o Alto do Cobre (quem tem dinheiro) — jardins, mansões, o Palácio do Conselho.
   Entre as castas: o muro, o paredão de rocha e o fosso (de esgoto embaixo, de água limpa em cima). Só se passa pelas
   pontes levadiças, cada uma com um posto de guarda nas duas pontas. Os trilhos: o funicular sobe pelo meio (por um
   viaduto sobre os fossos), duas linhas ligam o Baixio ao Engenho, cada casta tem a sua linha, e a linha de carga sai
   da cidade pelos dois lados (para as outras regiões).
   Uso: no navegador das Cenas, gerarProgresso(__tc.PixelMapa) → { px, muros, pontos }. Medidas em quadrados. */
function gerarProgresso(PM) {
  const W = 624, H = 416, Q = 2, CW = W * Q, CH = H * Q;
  const chao = new Uint8Array(CW * CH), o = [], muros = [], pontos = [];
  let sem = 20261214;
  const rnd = () => { sem = (sem * 1664525 + 1013904223) >>> 0; return sem / 4294967296; };
  const rr = (a, b) => a + (b - a) * rnd(), pick = a => a[Math.floor(rnd() * a.length)];
  const hz = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const sm = t => t * t * (3 - 2 * t);
  const ruido = (x, y, G, s) => { const gx = x / G, gy = y / G, i = Math.floor(gx), j = Math.floor(gy), fx = sm(gx - i), fy = sm(gy - j); return (hz(i, j, s) * (1 - fx) + hz(i + 1, j, s) * fx) * (1 - fy) + (hz(i, j + 1, s) * (1 - fx) + hz(i + 1, j + 1, s) * fx) * fy; };
  const um = v => Math.round(v * 10) / 10;
  const M = c => c.charCodeAt(0);
  const set = (i, j, m) => { if (i >= 0 && j >= 0 && i < CW && j < CH) chao[j * CW + i] = m; };
  const get = (x, y) => { const i = Math.floor(x * Q), j = Math.floor(y * Q); return i >= 0 && j >= 0 && i < CW && j < CH ? chao[j * CW + i] : 0; };
  const rect = (x0, y0, x1, y1, m) => { const v = M(m); for (let j = Math.floor(y0 * Q); j < Math.ceil(y1 * Q); j++) for (let i = Math.floor(x0 * Q); i < Math.ceil(x1 * Q); i++) set(i, j, v); };
  const disco = (cx, cy, r, m) => { const v = M(m); for (let j = Math.floor((cy - r) * Q); j < Math.ceil((cy + r) * Q); j++) for (let i = Math.floor((cx - r) * Q); i < Math.ceil((cx + r) * Q); i++) if (Math.hypot((i + 0.5) / Q - cx, (j + 0.5) / Q - cy) <= r) set(i, j, v); };
  const faixa = (pts, larg, m, so) => {
    const v = M(m), r = larg / 2, soV = so ? new Set(so.split('').map(M)) : null;
    for (let n = 0; n + 1 < pts.length; n++) {
      const [x1, y1] = pts[n], [x2, y2] = pts[n + 1], L = Math.hypot(x2 - x1, y2 - y1) || 1;
      for (let j = Math.floor((Math.min(y1, y2) - r) * Q); j < Math.ceil((Math.max(y1, y2) + r) * Q); j++)
        for (let i = Math.floor((Math.min(x1, x2) - r) * Q); i < Math.ceil((Math.max(x1, x2) + r) * Q); i++) {
          const px = (i + 0.5) / Q, py = (j + 0.5) / Q, t = Math.max(0, Math.min(1, ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / (L * L)));
          if (Math.hypot(px - x1 - t * (x2 - x1), py - y1 - t * (y2 - y1)) <= r && (!soV || (i >= 0 && j >= 0 && i < CW && j < CH && soV.has(chao[j * CW + i])))) set(i, j, v);
        }
    }
  };
  const dentro = (pts, x, y) => { let d = false; for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) { const [xa, ya] = pts[a], [xb, yb] = pts[b]; if ((ya > y) !== (yb > y) && x < (xb - xa) * (y - ya) / (yb - ya) + xa) d = !d; } return d; };
  const ponto = (x, y, n) => pontos.push({ x: um(x), y: um(y), n });

  /* ---- o contorno: a cidade é um trapézio que afina subindo a montanha ---- */
  const Y_BAIXO = 388, Y_M1 = 268, Y_M2 = 146, Y_TOPO = 36, MX = W / 2;
  const ladoE = y => y >= Y_M1 ? 34 + (Y_BAIXO - y) * 0.28 : y >= Y_M2 ? 67.6 + (Y_M1 - y) * 0.3 : 104.2 + (Y_M2 - y) * 0.45;
  const ladoD = y => W - ladoE(y);
  const linhaMuro = y0 => { const pts = [], a = ladoE(y0), b = ladoD(y0), n = 28; for (let k = 0; k <= n; k++) { const x = a + (b - a) * k / n; pts.push([x, y0 + Math.sin(x * 0.045) * 1.6]); } return pts; };
  const m1 = linhaMuro(Y_M1), m2 = linhaMuro(Y_M2);
  const yMuro = (pts, x) => { for (let n = 0; n + 1 < pts.length; n++) if (x >= pts[n][0] && x <= pts[n + 1][0]) { const t = (x - pts[n][0]) / (pts[n + 1][0] - pts[n][0] || 1); return pts[n][1] + (pts[n + 1][1] - pts[n][1]) * t; } return pts[x < pts[0][0] ? 0 : pts.length - 1][1]; };
  const Y_TREM_FORA = 352;
  const anelM = [[ladoE(Y_BAIXO), Y_BAIXO], [ladoE(Y_TREM_FORA), Y_TREM_FORA], [ladoE(Y_M1), Y_M1], [ladoE(Y_M2), Y_M2], [ladoE(Y_TOPO), Y_TOPO], [ladoD(Y_TOPO), Y_TOPO], [ladoD(Y_M2), Y_M2], [ladoD(Y_M1), Y_M1], [ladoD(Y_TREM_FORA), Y_TREM_FORA], [ladoD(Y_BAIXO), Y_BAIXO]];
  const nivel = (x, y) => !dentro(anelM, x, y) ? 0 : y > yMuro(m1, x) ? 1 : y > yMuro(m2, x) ? 2 : 3;

  /* ---- o chão ---- */
  for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) {
    const x = (i + 0.5) / Q, y = (j + 0.5) / Q, nv = nivel(x, y), n1 = ruido(x, y, 9, 1), n2 = ruido(x, y, 3.5, 2);
    let m;
    if (nv === 0) {
      if (y < 18 + n1 * 26) m = ruido(x, y, 6, 5) > 0.3 ? 'n' : 'k';
      else if (y > Y_BAIXO + 1) m = n1 > 0.62 ? 'x' : n2 > 0.58 ? 'S' : 'G';
      else m = n1 > 0.58 ? 'k' : n1 < 0.16 && n2 > 0.6 ? 'n' : 'G';
    } else if (nv === 1) m = n1 > 0.7 ? 'l' : n2 > 0.82 ? 't' : 'e';
    else if (nv === 2) m = 'O';
    else m = n1 > 0.72 ? 'g' : 'j';
    chao[j * CW + i] = M(m);
  }
  // o Rio Turvo, embaixo
  const rio = []; for (let x = -4; x <= W + 4; x += 6) rio.push([x, 404 + Math.sin(x * 0.02) * 3]);
  faixa(rio, 15, 'm'); faixa(rio, 11, 'a');
  // os paredões (a rocha embaixo de cada muro) e os fossos (o de baixo é de esgoto; o de cima, de água limpa)
  const sob = (ln, d) => ln.map(([x, y]) => [x, y + d]);
  faixa(sob(m1, 1.8), 3, 'k'); faixa(sob(m2, 1.8), 3, 'k');
  faixa(sob(m1, 6.2), 5.6, 'm'); faixa(sob(m1, 6.2), 4.2, 'b');
  faixa(sob(m2, 6.2), 5.6, 'm'); faixa(sob(m2, 6.2), 4.2, 'a');
  ponto(140, yMuro(m1, 140) + 6, 'O Fosso Preto (o esgoto, entre o Baixio e o Engenho)');
  ponto(470, yMuro(m2, 470) + 6, 'O Fosso Claro (água limpa, entre o Engenho e o Alto)');

  /* ---- as pontes levadiças, os postos de guarda e os portões ---- */
  const G1 = [168, MX, 456], G2 = [236, MX, 388];
  const gaps1 = G1.map(x => [x, yMuro(m1, x), 6]), gaps2 = G2.map(x => [x, yMuro(m2, x), 6]);
  const pontesLev = (gs, ln, nomes) => gs.forEach((g, k) => {
    const x = g[0], y = yMuro(ln, x);
    rect(x - 2.6, y - 1, x + 2.6, y + 10.4, 'P');
    o.push(['D', um(x - 2.3), um(y + 3), um(x + 2.3), um(y + 9.4)]);
    for (const s of [-1, 1]) o.push(['P', um(x + s * 4.6), um(y + 11.4), 2.6, 2.2], ['P', um(x + s * 4.6), um(y - 3.4), 2.6, 2.2]);
    ponto(x, y + 6, nomes[k]);
  });
  pontesLev(gaps1.filter(g => g[0] !== MX), m1, ['A Ponte do Carvão (levadiça, com postos de guarda)', 'A Ponte das Oficinas (levadiça, com postos de guarda)']);
  pontesLev(gaps1.filter(g => g[0] === MX), m1, ['A Ponte Grande do Engenho (levadiça, ao lado do viaduto)']);
  pontesLev(gaps2, m2, ['A Ponte dos Jardins (levadiça, guarda pesada)', 'A Ponte do Cobre (levadiça, guarda pesada)', 'A Ponte do Observatório (levadiça, guarda pesada)']);

  /* ---- as ruas ---- */
  rect(MX - 4, Y_TOPO, MX + 4, Y_BAIXO + 8, 'R');
  for (const ln of [m1, m2]) { const y = yMuro(ln, MX); rect(MX - 7, y - 1, MX + 4, y + 10.4, 'P'); }
  for (const x of [168, 456]) { const pts = []; for (let y = Y_BAIXO; y >= yMuro(m1, x) + 10; y -= 4) pts.push([x + Math.sin(y * 0.05) * 1.5, y]); faixa(pts, 4, 'R'); }
  for (const x of [168, 456]) { const pts = []; for (let y = yMuro(m1, x) - 1; y >= yMuro(m2, x) + 2; y -= 4) pts.push([x + (x < MX ? 1 : -1) * (yMuro(m1, x) - y) * 0.6, y]); faixa(pts, 3, 'R'); }
  for (const x of [236, 388]) { const pts = []; for (let y = yMuro(m2, x) - 1; y >= Y_TOPO + 4; y -= 4) pts.push([x, y]); faixa(pts, 3.2, 'P'); }
  // -- o Baixio: ruas de pedra suja em grade torta; dentro das quadras, as ruelas (cascalho, estreitas, tortas)
  for (let y = 280; y < Y_BAIXO - 3; y += rr(12, 15)) { const pts = []; for (let x = ladoE(y) + 1; x <= ladoD(y) - 1; x += 4) pts.push([x, y + Math.sin(x * 0.07 + y) * 1.4]); faixa(pts, 2.4, 'r'); }
  for (let x = 56; x < W - 56; x += rr(22, 30)) { if (Math.abs(x - MX) < 10 || Math.abs(x - 168) < 8 || Math.abs(x - 456) < 8) continue; const pts = []; for (let y = yMuro(m1, x) + 11; y < Y_BAIXO; y += 4) pts.push([x + Math.sin(y * 0.11 + x) * 1.2, y]); faixa(pts, 2, 'r'); }
  const becos = [];
  for (let n = 0; n < 240; n++) {
    let x = rr(44, W - 44), y = rr(282, Y_BAIXO - 4); if (nivel(x, y) !== 1) continue;
    const pts = [[x, y]]; let ang = rnd() * Math.PI * 2; const L = rr(8, 22);
    for (let s = 0; s < L; s += 1.5) { ang += rr(-0.9, 0.9); x += Math.cos(ang) * 1.5; y += Math.sin(ang) * 1.5; if (nivel(x, y) !== 1) break; pts.push([x, y]); }
    if (pts.length > 3) { faixa(pts, 1.1, 'G', 'etxl'); becos.push(pts[pts.length - 1]); }
  }
  // -- o Engenho: o anel de metal em volta da praça; as ruas de serviço
  disco(MX, 206, 24, 'O'); disco(MX, 206, 17, 'Q');
  for (let y = 162; y < 262; y += rr(16, 20)) { const pts = []; for (let x = ladoE(y) + 2; x <= ladoD(y) - 2; x += 5) pts.push([x, y]); faixa(pts, 2.4, 'R'); }
  // -- o Alto do Cobre: as avenidas de pátio, a praça do palácio, o parque do lago
  for (const y of [62, 98, 128]) faixa([[ladoE(y) + 4, y], [ladoD(y) - 4, y]], 3.2, 'P');
  rect(MX - 46, 66, MX + 46, 94, 'P');
  disco(200, 82, 13, 'g'); disco(200, 82, 11, 'a');
  // o canal das fábricas, do rio até a Fundição Grande
  faixa([[150, 412], [150, 372], [162, 362]], 3, 'a');

  /* ---- as peças ---- */
  const GR = 8, grade = new Map(), chave = (i, j) => i * 100000 + j;
  const ocupa = (x0, y0, x1, y1) => { for (let i = Math.floor(x0 / GR); i <= Math.floor(x1 / GR); i++) for (let j = Math.floor(y0 / GR); j <= Math.floor(y1 / GR); j++) { const l = grade.get(chave(i, j)); if (l) for (const b of l) if (x0 < b[2] && x1 > b[0] && y0 < b[3] && y1 > b[1]) return true; } return false; };
  const marca = (x0, y0, x1, y1) => { const b = [x0, y0, x1, y1]; for (let i = Math.floor(x0 / GR); i <= Math.floor(x1 / GR); i++) for (let j = Math.floor(y0 / GR); j <= Math.floor(y1 / GR); j++) { const k = chave(i, j); if (!grade.has(k)) grade.set(k, []); grade.get(k).push(b); } };
  const bloqueado = new Set('rRPaQkbmG'.split('').map(M));
  const cabe = (x0, y0, x1, y1, nv, folga = 0.4) => {
    if (ocupa(x0 - folga, y0 - folga, x1 + folga, y1 + folga)) return false;
    for (let y = y0; y <= y1 + 1e-6; y += 0.5) for (let x = x0; x <= x1 + 1e-6; x += 0.5) { if (nivel(x, y) !== nv || bloqueado.has(get(x, y))) return false; }
    return true;
  };
  const pinta = (x0, y0, x1, y1, m) => rect(x0, y0, x1, y1, m);
  // as guaritas e as pontes não deixam casa em cima
  for (const g of gaps1.concat(gaps2)) marca(g[0] - 8, g[1] - 5, g[0] + 8, g[1] + 13);
  marca(MX - 8, Y_TOPO, MX + 5, Y_BAIXO + 8);

  /* ---- os trilhos e os bondes ---- */
  const trilho = pts => { for (let n = 0; n + 1 < pts.length; n++) o.push(['U', um(pts[n][0]), um(pts[n][1]), um(pts[n + 1][0]), um(pts[n + 1][1])]); };
  const bonde = (x, y, a) => o.push(['u', um(x), um(y), a]);
  const estacao = (x, y, w, nome) => { pinta(x - w / 2 - 1, y - 8, x + w / 2 + 1, y + 3, 'P'); o.push(['b', um(x - w / 2), um(y - 7.4), um(x + w / 2), um(y - 3.6), 'chumbo', 1]); o.push(['y', um(x - w / 2), um(y - 3)], ['y', um(x + w / 2), um(y - 3)]); marca(x - w / 2 - 1, y - 8, x + w / 2 + 1, y + 3); ponto(x, y - 5, nome); };
  // o funicular: sobe reto pela avenida; nos fossos, o viaduto de pedra
  trilho([[MX, Y_BAIXO + 10], [MX, Y_TOPO + 6]]);
  for (const ln of [m1, m2]) { const y = yMuro(ln, MX); o.push(['B', MX - 1.6, um(y + 2.4), MX + 1.6, um(y + 10), 'pedra']); }
  bonde(MX, 330, 90); bonde(MX, 220, 90); bonde(MX, 110, 90);
  ponto(MX, 290, 'O Funicular (sobe os três níveis, pelo viaduto dos fossos)');
  // a linha de carga do Baixio: atravessa a cidade de um lado ao outro e sai pelos dois lados (para as outras regiões)
  const yC = Y_TREM_FORA; rect(0, yC - 2, W, yC + 2, 'r'); trilho([[-2, yC], [W + 2, yC]]);
  bonde(80, yC, 0); bonde(250, yC, 0); bonde(540, yC, 0);
  marca(0, yC - 2.4, W, yC + 2.4);
  // as duas linhas que sobem do Baixio para o Engenho (pelas pontes de pedra ao lado das levadiças)
  for (const x of [168, 456]) {
    const y1 = yMuro(m1, x), xs = x + (x < MX ? 9 : -9);
    rect(xs - 1.6, y1 - 14, xs + 1.6, yC, 'r'); marca(xs - 2, y1 - 14, xs + 2, yC);
    o.push(['B', um(xs - 1.8), um(y1 + 2.4), um(xs + 1.8), um(y1 + 10), 'pedra']);
    trilho([[xs, yC], [xs, y1 - 14]]); bonde(xs, y1 + 30, 90);
  }
  // a linha do Engenho (o anel da praça e a linha atravessada) e a do Alto
  { const pts = []; for (let a = 0; a <= 36; a++) pts.push([MX + Math.cos(a / 36 * Math.PI * 2) * 21, 206 + Math.sin(a / 36 * Math.PI * 2) * 21]); faixa(pts, 3, 'O'); trilho(pts); bonde(MX + 21, 206, 90); }
  const yE = 244; rect(ladoE(yE) + 6, yE - 1.6, ladoD(yE) - 6, yE + 1.6, 'R'); trilho([[ladoE(yE) + 6, yE], [ladoD(yE) - 6, yE]]); bonde(150, yE, 0); bonde(470, yE, 0); marca(ladoE(yE) + 6, yE - 2, ladoD(yE) - 6, yE + 2);
  const yA = 128; trilho([[ladoE(yA) + 8, yA], [ladoD(yA) - 8, yA]]); bonde(260, yA, 0);
  estacao(MX - 22, yC + 9, 22, 'A Estação Central do Carvão (o trem de carga)');
  estacao(62, yC - 3, 14, 'A Estação do Oeste (o trem sai para as outras regiões)');
  estacao(W - 62, yC - 3, 14, 'A Estação do Leste (o trem sai para as outras regiões)');
  estacao(MX + 24, yE + 8, 18, 'A Estação do Engenho');
  estacao(MX + 22, yA + 8, 16, 'A Estação do Cobre (só entra quem tem passe)');

  // -- o Engenho: a Torre do Progresso, no meio da praça de cristal
  o.push(['q', MX - 9, 197, MX + 9, 215, 'chumbo']); o.push(['C', MX, 206, 5.5, 1]); marca(MX - 26, 182, MX + 26, 230);
  for (const [dx, dy] of [[-14, -14], [14, -14], [-14, 14], [14, 14]]) o.push(['C', MX + dx, 206 + dy, 1.4, 1]);
  ponto(MX, 206, 'A Torre do Progresso (o coração da cidade)');
  const quadra = (x0, y0, x1, y1, tel, nome, pat = 'j') => {
    pinta(x0 - 1.5, y0 - 1.5, x1 + 1.5, y1 + 1.5, 'P');
    o.push(['b', x0, y0, x1, y0 + 7, tel, 1], ['b', x0, y1 - 7, x1, y1, tel, 1], ['b', x0, y0 + 7, x0 + 7, y1 - 7, tel, 0], ['b', x1 - 7, y0 + 7, x1, y1 - 7, tel, 0]);
    pinta(x0 + 7, y0 + 7, x1 - 7, y1 - 7, pat); o.push(['C', (x0 + x1) / 2, (y0 + y1) / 2, 2, 1]);
    for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) o.push(['q', x - 2.6, y - 2.6, x + 2.6, y + 2.6, tel]);
    marca(x0 - 4, y0 - 4, x1 + 4, y1 + 4); ponto((x0 + x1) / 2, (y0 + y1) / 2, nome);
  };
  quadra(150, 172, 208, 214, 'cobre', 'A Academia dos Pensadores (o pátio dos debates)');
  quadra(404, 210, 446, 238, 'ardosia', 'A Escola de Engenharia Arcana');
  { const cx = 470, cy = 180; disco(cx, cy, 13, 'P'); o.push(['c', cx, cy, 9, 'cobre']); o.push(['C', cx + 10, cy - 9, 1.1, 0], ['C', cx - 10, cy + 9, 1.1, 0]); marca(cx - 14, cy - 14, cx + 14, cy + 14); ponto(cx, cy, 'O Observatório das Engrenagens'); }
  const predio = (x0, y0, x1, y1, tel, nome, cham = 0, cano = false) => { o.push(['b', x0, y0, x1, y1, tel, (x1 - x0) >= (y1 - y0) ? 1 : 0]); for (let k = 0; k < cham; k++) o.push(['H', um(x0 + 2 + (x1 - x0 - 4) * (cham > 1 ? k / (cham - 1) : 0.5)), um(y0 + 1.6), um(rr(0.9, 1.4))]); if (cano) o.push(['N', x0, um(y1 + 0.7), x1, um(y1 + 0.7), 0.5]); marca(x0 - 1, y0 - 1, x1 + 1, y1 + 2); if (nome) ponto((x0 + x1) / 2, (y0 + y1) / 2, nome); };
  predio(372, 250, 400, 262, 'chumbo', 'A Casa das Patentes (os laboratórios)', 1, true);
  predio(352, 160, 374, 176, 'ardosia', 'A Biblioteca de Vidro'); o.push(['C', 363, 168, 1.6, 1]);
  predio(232, 226, 258, 240, 'cobre', 'O Instituto dos Autômatos', 2, true);
  predio(100, 226, 126, 240, 'chumbo', 'A Oficina Clandestina dos Faíscas (gangue do Engenho)', 1);
  predio(500, 224, 528, 238, 'cobre', 'A Guilda dos Relojoeiros', 1, true);
  const torres = [[250, 166, 'chumbo', 'A Torre dos Relógios'], [114, 200, 'cobre'], [372, 200, 'cobre', 'A Torre das Antenas de Cristal'], [524, 204, 'chumbo'], [230, 196, 'ardosia'], [420, 168, 'cobre'], [96, 254, 'chumbo'], [536, 164, 'cobre', 'A Torre do Para-raios'], [288, 254, 'ardosia'], [340, 256, 'cobre']];
  for (const [x, y, t, nome] of torres) { if (nivel(x, y) !== 2) continue; o.push(['q', x - 3.5, y - 3.5, x + 3.5, y + 3.5, t]); o.push(['C', x, y, 1.1, 0]); marca(x - 5, y - 5, x + 5, y + 5); if (nome) ponto(x, y, nome); }
  for (let pass = 0; pass < 3; pass++) for (let y = 152 + rr(0, 3); y < 264; y += rr(4, 5)) for (let x = 66 + rr(0, 3); x < W - 66; x += rr(3.8, 5)) {
    const w = rr(2.8, 4.2), h = rr(2.4, 3.4);
    if (!cabe(x, y, x + w, y + h, 2)) continue;
    marca(x, y, x + w, y + h);
    if (rnd() < 0.2) o.push(['b', um(x), um(y), um(x + w + 1.4), um(y + h), pick(['chumbo', 'cobre', 'ardosia'])]);
    else o.push(['h', um(x + w / 2), um(y + h / 2), 90, um(w), um(h), pick(['cobre', 'cobre', 'ardosia', 'chumbo'])]);
    if (rnd() < 0.3) o.push(['N', um(x), um(y + h + 0.35), um(x + w), um(y + h + 0.35), 0.25]);
    if (rnd() < 0.06) o.push(['H', um(x + w - 0.6), um(y + 0.6), 0.6]);
  }
  ponto(130, 160, 'As Oficinas dos Artífices (ruas estreitas de metal)');
  for (let y = 152; y < 266; y += 6) for (let x = 64; x < W - 64; x += 7) { const px = x + hz(x, y, 3) * 2.5, py = y + hz(y, x, 4) * 2.5; if (nivel(px, py) === 2 && !ocupa(px - 0.6, py - 0.6, px + 0.6, py + 0.6)) o.push(['C', um(px), um(py), 0.3, 0]); }

  // -- o Alto do Cobre
  o.push(['b', MX - 32, 70, MX + 32, 84, 'cobre', 1]); o.push(['C', MX, 77, 3.2, 1]); o.push(['q', MX - 38, 66, MX - 30, 74, 'cobre'], ['q', MX + 30, 66, MX + 38, 74, 'cobre']); marca(MX - 48, 62, MX + 48, 96);
  for (const x of [MX - 22, MX + 22]) o.push(['f', x, 90, 2, 1]);
  ponto(MX, 77, 'O Palácio do Conselho do Progresso');
  ponto(200, 82, 'O Lago dos Espelhos (o parque dos ricos)'); marca(186, 68, 214, 96);
  for (let a = 0; a < 14; a++) o.push(['T', um(200 + Math.cos(a / 14 * 6.283) * 13.5), um(82 + Math.sin(a / 14 * 6.283) * 13.5), 1.4, 0]);
  { const cx = 432, cy = 82; disco(cx, cy, 12, 'P'); o.push(['c', cx, cy, 8, 'ardosia2']); marca(cx - 12, cy - 12, cx + 12, cy + 12); ponto(cx, cy, 'O Teatro da Ópera a Vapor'); }
  predio(356, 104, 384, 120, 'cobre', 'O Banco do Cobre'); o.push(['f', 370, 123.5, 1, 0]);
  predio(240, 104, 262, 120, 'verde', 'A Casa das Guildas Ricas');
  { const x0 = 140, y0 = 104, x1 = 176, y1 = 124; pinta(x0, y0, x1, y1, 'g'); for (let n = 0; n < 24; n++) o.push(['T', um(rr(x0 + 1, x1 - 1)), um(rr(y0 + 1, y1 - 1)), um(rr(0.8, 1.5)), 0]); o.push(['f', (x0 + x1) / 2, (y0 + y1) / 2, 1.6, 1]); marca(x0, y0, x1, y1); ponto((x0 + x1) / 2, (y0 + y1) / 2, 'O Jardim Suspenso'); }
  for (const y of [40, 49, 67, 76, 85, 102, 111, 118.5, 132, 139]) for (let x = 104; x < W - 104; x += rr(11, 14)) {
    const w = rr(5.5, 8), h = 4.2, lx0 = x - 1.5, ly0 = y - 1.2, lx1 = x + w + 1.5, ly1 = y + h + 2;
    if (!cabe(lx0, ly0, lx1, ly1, 3)) continue;
    marca(lx0, ly0, lx1, ly1); pinta(lx0, ly0, lx1, ly1, 'g'); pinta(x + w / 2 - 0.7, y + h, x + w / 2 + 0.7, ly1, 'P');
    o.push(['b', um(x), um(y), um(x + w), um(y + h), pick(['cobre', 'ardosia2', 'verde', 'cobre'])]);
    o.push(['x', um(lx0), um(ly0), um(lx1), um(ly0)], ['x', um(lx0), um(ly0), um(lx0), um(ly1)], ['x', um(lx1), um(ly0), um(lx1), um(ly1)], ['x', um(lx0), um(ly1), um(x + w / 2 - 0.8), um(ly1)], ['x', um(x + w / 2 + 0.8), um(ly1), um(lx1), um(ly1)]);
    if (rnd() < 0.7) o.push(['T', um(lx0 + 1), um(ly1 - 1), 0.9, 0]); if (rnd() < 0.7) o.push(['T', um(lx1 - 1), um(ly1 - 1), 0.9, 0]);
    if (rnd() < 0.25) o.push(['f', um(x + w / 2), um(ly1 - 0.9), 0.5, 0]);
  }
  ponto(160, 44, 'As Mansões da Rua do Cobre'); ponto(470, 112, 'As Mansões do Mirante');
  for (let n = 0; n < 1600; n++) { const x = rr(100, W - 100), y = rr(38, 144); if (nivel(x, y) === 3 && 'jg'.includes(String.fromCharCode(get(x, y))) && !ocupa(x - 1, y - 1, x + 1, y + 1)) { o.push(['T', um(x), um(y), um(rr(0.7, 1.4)), 0]); marca(x - 0.8, y - 0.8, x + 0.8, y + 0.8); } }
  for (let x = 108; x < W - 108; x += 8) for (const y of [60.2, 63.8, 96.2, 99.8, 126.2, 129.8]) if (nivel(x, y) === 3 && !ocupa(x - 0.5, y - 0.5, x + 0.5, y + 0.5)) o.push(['C', x, y, 0.3, 0]);

  // -- o Baixio das Caldeiras: as fábricas, os mercados, o cais, os cortiços e as ruelas
  const fabrica = (x0, y0, x1, y1, nome, cham) => {
    pinta(x0 - 1.5, y0 - 1.5, x1 + 1.5, y1 + 2.4, 'x');
    o.push(['b', x0, y0, x1, y1, pick(['chumbo', 'ardosia', 'chumbo']), (x1 - x0) >= (y1 - y0) ? 1 : 0]); marca(x0 - 1.5, y0 - 1.5, x1 + 1.5, y1 + 2.4);
    for (let k = 0; k < cham; k++) o.push(['H', um(x0 + 2 + (x1 - x0 - 4) * (cham > 1 ? k / (cham - 1) : 0.5)), um(y0 + 1.8), um(rr(1, 1.6))]);
    o.push(['N', x0, um(y1 + 0.9), x1, um(y1 + 0.9), 0.55]);
    if (nome) ponto((x0 + x1) / 2, (y0 + y1) / 2, nome);
  };
  fabrica(150, 316, 196, 338, 'A Fundição Grande', 6);
  fabrica(380, 290, 420, 310, 'A Fábrica de Engrenagens', 4);
  fabrica(480, 326, 516, 342, 'A Tecelagem a Vapor', 3);
  fabrica(84, 362, 116, 376, 'A Caldeiraria (onde os mais pobres trabalham)', 3);
  fabrica(330, 362, 362, 378, 'A Usina de Vapor', 5);
  fabrica(236, 288, 266, 304, 'A Destilaria de Óleo de Cristal', 2);
  fabrica(520, 290, 548, 304, null, 2); fabrica(92, 294, 118, 308, null, 2); fabrica(420, 364, 446, 378, null, 3);
  const mercado = (cx, cy, nome) => { disco(cx, cy, 8, 'e'); for (let k = 0; k < 14; k++) o.push(['s', um(cx - 7 + (k % 5) * 2.9), um(cy - 4 + Math.floor(k / 5) * 3.2), 2, 1.4, k % 5]); marca(cx - 8, cy - 8, cx + 8, cy + 8); ponto(cx, cy, nome); };
  mercado(440, 334, 'O Mercado de Sucata'); mercado(214, 372, 'O Mercado da Fuligem');
  { rect(250, 393, 380, 397, 'c'); for (let k = 0; k < 6; k++) o.push(['v', 262 + k * 20, 402, 6]); ponto(315, 395, 'O Cais do Rio Turvo (fora do muro)'); }
  for (let pass = 0; pass < 7; pass++) for (let y = 272.5 + rr(0, 2); y < Y_BAIXO - 1; y += rr(1.8, 2.6)) for (let x = 38 + rr(0, 2); x < W - 38; x += rr(1.8, 2.6)) {
    const k = pass < 4 ? 1 : 0.8, w = rr(1.8, 2.7) * k, h = rr(1.7, 2.3) * k;
    if (!cabe(x, y, x + w, y + h, 1, 0.22)) continue;
    marca(x, y, x + w, y + h);
    o.push(['h', um(x + w / 2), um(y + h / 2), pick([0, 90]), um(Math.max(w, h)), um(Math.min(w, h)), pick(['tabua', 'chumbo', 'barro2', 'tabua', 'sape'])]);
    if (rnd() < 0.05) o.push(['H', um(x + w - 0.5), um(y + 0.5), 0.5]);
  }
  ponto(70, 300, 'Os Cortiços da Fuligem'); ponto(560, 318, 'O Beco dos Ferros-Velhos'); ponto(300, 326, 'O Labirinto das Ruelas');
  const gangues = ['O Esconderijo dos Ratos de Cobre', 'A Toca dos Engrenados', 'O Porão da Fumaça Preta', 'O Covil dos Sem-Vapor', 'O Galpão das Lâminas Enferrujadas', 'O Ninho das Corujas de Lata'];
  let g = 0;
  for (const [x, y] of becos.slice().sort((a, b) => hz(a[0], a[1], 7) - hz(b[0], b[1], 7))) {
    if (g >= gangues.length) break;
    if (pontos.some(p => Math.hypot(p.x - x, p.y - y) < 36)) continue;
    o.push(['R', um(x + 0.8), um(y + 0.6), 0.5], ['R', um(x - 0.7), um(y - 0.5), 0.4], ['y', um(x), um(y)]);
    ponto(x, y, gangues[g++] + ' (gangue, no fundo de uma ruela)');
  }
  for (let n = 0; n < 160; n++) { const x = rr(0, W), y = rr(392, H); if (nivel(x, y) === 0 && !'amc'.includes(String.fromCharCode(get(x, y)))) o.push(['R', um(x), um(y), um(rr(0.5, 1.3))]); }
  for (let n = 0; n < 1400; n++) { const x = rr(0, W), y = rr(20, 390); if (nivel(x, y) === 0 && 'Gk'.includes(String.fromCharCode(get(x, y))) && hz(x, y, 9) < 0.7) o.push(['T', um(x), um(y), um(rr(0.6, 1.3)), 1]); }
  o.push(['N', 110, 262, 110, 292, 0.8], ['N', 514, 262, 514, 288, 0.8], ['N', 150, 274, 150, 314, 0.6], ['N', 400, 266, 400, 288, 0.6]);

  /* ---- os muros (por cima do chão) e as paredes ---- */
  const muralha = (pts, fechada, gaps) => {
    o.push(['W', 1.5, fechada ? 1 : 0, [].concat(...pts.map(q => [um(q[0]), um(q[1])])), gaps.map(g => [um(g[0]), um(g[1]), g[2]])]);
    const lista = fechada ? pts.concat([pts[0]]) : pts;
    for (let n = 0; n < pts.length; n++) { const [x, y] = pts[n]; if (!gaps.some(g => Math.hypot(g[0] - x, g[1] - y) < 8) && (fechada || n % 3 === 0)) o.push(['o', um(x), um(y), 1.8]); }
    for (let n = 0; n + 1 < lista.length; n++) {
      const [a, b] = [lista[n], lista[n + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let cortes = [[0, 1]];
      for (const g of gaps) {
        const t = ((g[0] - a[0]) * (b[0] - a[0]) + (g[1] - a[1]) * (b[1] - a[1])) / (L * L), px = a[0] + t * (b[0] - a[0]), py = a[1] + t * (b[1] - a[1]);
        const h = (g[2] / 2) / L; if (t > -h && t < 1 + h && Math.hypot(px - g[0], py - g[1]) < 2) { const c0 = t - h, c1 = t + h; cortes = cortes.flatMap(([s, e]) => c1 <= s || c0 >= e ? [[s, e]] : [[s, Math.max(s, c0)], [Math.min(e, c1), e]].filter(([u, v]) => v - u > 1e-3)); }
      }
      for (const [s, e] of cortes) muros.push([a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e]);
    }
  };
  const gBaixo = [MX, Y_BAIXO, 9], gTremO = [ladoE(Y_TREM_FORA), Y_TREM_FORA, 6], gTremL = [ladoD(Y_TREM_FORA), Y_TREM_FORA, 6];
  ponto(MX, Y_BAIXO + 3, 'O Portão do Rio (a entrada principal)');
  ponto(gTremO[0] + 3, Y_TREM_FORA - 4, 'O Portão do Trem Oeste (e das carroças)');
  ponto(gTremL[0] - 3, Y_TREM_FORA - 4, 'O Portão do Trem Leste (e das carroças)');
  for (const gx of [gTremO[0], gTremL[0]]) o.push(['P', um(gx + (gx < MX ? 5 : -5)), Y_TREM_FORA - 5, 2.6, 2.2]);
  o.push(['P', MX - 8, Y_BAIXO - 3, 2.6, 2.2], ['P', MX + 8, Y_BAIXO - 3, 2.6, 2.2]);
  muralha(anelM, true, [gBaixo, gTremO, gTremL]);
  muralha(m1, false, gaps1.map(g => g[0] === MX ? [g[0] - 1.5, g[1], 13] : g));
  muralha(m2, false, gaps2.map(g => g[0] === MX ? [g[0] - 1.5, g[1], 13] : g));

  const px = { v: 1, q: Q, W, H, c: PM.encodar(chao), o, n: 1 };
  return { px, muros, pontos };
}
if (typeof module !== 'undefined') module.exports = { gerarProgresso };
