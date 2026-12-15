/* A Cidade do Progresso (lote 342) — em pixel, do zero.
   Uma cidade magitec steampunk que sobe a encosta da Cordilheira da Forja em três níveis, cada um murado:
     · embaixo, perto do rio: o Baixio das Caldeiras (a parte industrial pobre) — terra, fuligem, fábricas, chaminés, cortiços;
     · no meio: o Distrito do Engenho (a tecnologia e os pensadores) — placas de metal, academia, observatório, torres;
     · em cima: o Alto do Cobre (quem tem dinheiro) — jardins, mansões, o Palácio do Conselho.
   Um funicular (trilho e bonde) sobe pelo meio, pelos portões dos muros. A Torre do Progresso fica no centro do Engenho.
   Uso: no navegador das Cenas, gerarProgresso(__tc.PixelMapa) → { px, muros, pontos }. Medidas em quadrados (256 × 170). */
function gerarProgresso(PM) {
  const W = 256, H = 170, Q = 2, CW = W * Q, CH = H * Q;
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
  const faixa = (pts, larg, m) => {
    const v = M(m), r = larg / 2;
    for (let n = 0; n + 1 < pts.length; n++) {
      const [x1, y1] = pts[n], [x2, y2] = pts[n + 1], L = Math.hypot(x2 - x1, y2 - y1) || 1;
      for (let j = Math.floor((Math.min(y1, y2) - r) * Q); j < Math.ceil((Math.max(y1, y2) + r) * Q); j++)
        for (let i = Math.floor((Math.min(x1, x2) - r) * Q); i < Math.ceil((Math.max(x1, x2) + r) * Q); i++) {
          const px = (i + 0.5) / Q, py = (j + 0.5) / Q, t = Math.max(0, Math.min(1, ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / (L * L)));
          if (Math.hypot(px - x1 - t * (x2 - x1), py - y1 - t * (y2 - y1)) <= r) set(i, j, v);
        }
    }
  };
  const dentro = (pts, x, y) => { let d = false; for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) { const [xa, ya] = pts[a], [xb, yb] = pts[b]; if ((ya > y) !== (yb > y) && x < (xb - xa) * (y - ya) / (yb - ya) + xa) d = !d; } return d; };

  /* ---- o contorno: a cidade é um trapézio que afina subindo a montanha ---- */
  const Y_BAIXO = 157, Y_M1 = 110, Y_M2 = 58, Y_TOPO = 15;
  const ladoE = y => y >= Y_M1 ? 16 + (Y_BAIXO - y) * 0.28 : y >= Y_M2 ? 29 + (Y_M1 - y) * 0.28 : 43.5 + (Y_M2 - y) * 0.42;
  const ladoD = y => W - ladoE(y);
  const anel = [[ladoE(Y_BAIXO), Y_BAIXO], [ladoE(Y_M1), Y_M1], [ladoE(Y_M2), Y_M2], [ladoE(Y_TOPO), Y_TOPO], [ladoD(Y_TOPO), Y_TOPO], [ladoD(Y_M2), Y_M2], [ladoD(Y_M1), Y_M1], [ladoD(Y_BAIXO), Y_BAIXO]];
  const linhaMuro = y0 => { const pts = []; for (let x = ladoE(y0); x <= ladoD(y0) + 0.01; x += (ladoD(y0) - ladoE(y0)) / 12) pts.push([x, y0 + Math.sin(x * 0.07) * 1.2]); return pts; };
  const m1 = linhaMuro(Y_M1), m2 = linhaMuro(Y_M2);
  const yMuro = (pts, x) => { for (let n = 0; n + 1 < pts.length; n++) if (x >= pts[n][0] && x <= pts[n + 1][0]) { const t = (x - pts[n][0]) / (pts[n + 1][0] - pts[n][0] || 1); return pts[n][1] + (pts[n + 1][1] - pts[n][1]) * t; } return pts[0][1]; };
  const nivel = (x, y) => !dentro(anel, x, y) ? 0 : y > yMuro(m1, x) ? 1 : y > yMuro(m2, x) ? 2 : 3;

  /* ---- o chão ---- */
  for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) {
    const x = (i + 0.5) / Q, y = (j + 0.5) / Q, nv = nivel(x, y), n1 = ruido(x, y, 7, 1), n2 = ruido(x, y, 3, 2);
    let m;
    if (nv === 0) {
      // a montanha: neve no alto, rocha e cascalho nas encostas, a fuligem e o capim seco lá embaixo
      if (y < 9 + n1 * 10) m = n2 > 0.35 ? 'n' : 'k';
      else if (y > Y_BAIXO + 1) m = n1 > 0.62 ? 'x' : n2 > 0.55 ? 'S' : 'G';
      else m = n1 > 0.6 ? 'k' : n1 < 0.18 && n2 > 0.6 ? 'n' : 'G';
    } else if (nv === 1) m = n1 > 0.68 ? 'G' : n2 > 0.8 ? 'l' : 'e';
    else if (nv === 2) m = 'O';
    else m = n1 > 0.7 ? 'g' : 'j';
    chao[j * CW + i] = M(m);
  }
  // o rio de baixo (o Rio Turvo) e a margem de pedra
  const rio = []; for (let x = -2; x <= W + 2; x += 4) rio.push([x, 164 + Math.sin(x * 0.05) * 1.6]);
  faixa(rio, 8.5, 'm'); faixa(rio, 6, 'a');
  // os paredões entre os níveis (a rocha da encosta, abaixo de cada muro) e as escarpas dos lados
  for (const ln of [m1, m2]) faixa(ln.map(([x, y]) => [x, y + 1.6]), 2.6, 'k');

  /* ---- os muros e as torres ---- */
  const gateX = [128];
  const muralha = (pts, fechada, gaps) => {
    o.push(['W', 1.3, fechada ? 1 : 0, [].concat(...pts.map(q => [um(q[0]), um(q[1])])), gaps.map(g => [um(g[0]), um(g[1]), g[2]])]);
    for (const [x, y] of pts) if (!gaps.some(g => Math.hypot(g[0] - x, g[1] - y) < 4)) o.push(['o', um(x), um(y), 1.5]);
    // as paredes de verdade (bloqueiam a visão), com o vão dos portões
    const lista = fechada ? pts.concat([pts[0]]) : pts;
    for (let n = 0; n + 1 < lista.length; n++) {
      const [a, b] = [lista[n], lista[n + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let cortes = [[0, 1]];
      for (const g of gaps) {
        const t = ((g[0] - a[0]) * (b[0] - a[0]) + (g[1] - a[1]) * (b[1] - a[1])) / (L * L), px = a[0] + t * (b[0] - a[0]), py = a[1] + t * (b[1] - a[1]);
        const h = (g[2] / 2) / L; if (t > -h && t < 1 + h && Math.hypot(px - g[0], py - g[1]) < 1.5) { const c0 = t - h, c1 = t + h; cortes = cortes.flatMap(([s, e]) => c1 <= s || c0 >= e ? [[s, e]] : [[s, Math.max(s, c0)], [Math.min(e, c1), e]].filter(([u, v]) => v - u > 1e-3)); }
      }
      for (const [s, e] of cortes) muros.push([a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e]);
    }
  };
  const gBaixo = [128, Y_BAIXO, 5], gOeste = [ladoE(134), 134, 4], gLeste = [ladoD(134), 134, 4];
  // o anel de fora, com um vértice a mais em cada lado (no portão de cada lado)
  const anelM = [[ladoE(Y_BAIXO), Y_BAIXO], [ladoE(134), 134], [ladoE(Y_M1), Y_M1], [ladoE(Y_M2), Y_M2], [ladoE(Y_TOPO), Y_TOPO], [ladoD(Y_TOPO), Y_TOPO], [ladoD(Y_M2), Y_M2], [ladoD(Y_M1), Y_M1], [ladoD(134), 134], [ladoD(Y_BAIXO), Y_BAIXO]];
  // as entradas: o portão de baixo (da estrada do rio) e os dois dos lados do Baixio
  pontos.push({ x: 128, y: Y_BAIXO + 2, n: 'O Portão do Rio (a entrada principal)' }, { x: gOeste[0] + 2, y: 134, n: 'O Portão do Carvão (oeste)' }, { x: gLeste[0] - 2, y: 134, n: 'O Portão das Carroças (leste)' });
  const muroDeFora = anelM;
  const g1 = [[128, yMuro(m1, 128), 5], [78, yMuro(m1, 78), 3]], g2 = [[128, yMuro(m2, 128), 5]];
  pontos.push({ x: 128, y: yMuro(m1, 128), n: 'O Portão do Engenho (muro de baixo)' }, { x: 78, y: yMuro(m1, 78), n: 'A Escada dos Operários (portinha do muro de baixo)' }, { x: 128, y: yMuro(m2, 128), n: 'O Portão do Cobre (muro de cima, com guarda)' });

  /* ---- as ruas (o desenho do chão) ---- */
  // a Grande Avenida, que sobe reta, com o funicular no meio
  rect(125, Y_TOPO, 131, Y_BAIXO + 6, 'R');
  for (const g of [g1[1]]) { rect(g[0] - 1.2, g[1] - 4, g[0] + 1.2, g[1] + 6, 'P'); }
  // o Baixio: ruas tortas de pedra suja, a avenida do trilho de carga
  const ruasBaixo = [];
  for (let y = 117; y < Y_BAIXO - 2; y += rr(8, 10)) { const pts = []; for (let x = ladoE(y) + 1; x <= ladoD(y) - 1; x += 3) pts.push([x, y + Math.sin(x * 0.11 + y) * 0.9]); ruasBaixo.push(pts); faixa(pts, 2, 'r'); }
  for (let x = 40; x < 220; x += rr(16, 22)) { if (Math.abs(x - 128) < 8) continue; const pts = []; for (let y = yMuro(m1, x) + 4; y < Y_BAIXO; y += 3) pts.push([x + Math.sin(y * 0.15 + x) * 0.8, y]); faixa(pts, 1.6, 'r'); }
  const yTrem = 149; faixa([[ladoE(yTrem), yTrem], [ladoD(yTrem), yTrem]], 3.4, 'r');
  // o Engenho: o anel de metal com as linhas de luz já é a rua; a Praça do Progresso é de cristal
  disco(128, 84, 11, 'O'); disco(128, 84, 8, 'Q');
  // o Alto do Cobre: avenidas de pátio, a praça do palácio, o parque com o lago
  faixa([[ladoE(44) + 3, 44], [ladoD(44) - 3, 44]], 3, 'P');
  faixa([[ladoE(24) + 3, 24], [ladoD(24) - 3, 24]], 2.4, 'P');
  rect(108, 27, 148, 41, 'P');
  disco(86, 32, 5.5, 'a'); disco(86, 32, 6.4, 'g'); disco(86, 32, 5.5, 'a');
  // o canal das fábricas: do rio até a Fundição Grande
  faixa([[66, 166], [66, 140], [74, 132]], 2.6, 'a');

  /* ---- as peças ---- */
  const livre = []; // caixas ocupadas
  const ocupa = (x0, y0, x1, y1) => livre.some(b => x0 < b[2] && x1 > b[0] && y0 < b[3] && y1 > b[1]);
  const marca = (x0, y0, x1, y1) => livre.push([x0, y0, x1, y1]);
  const pavimentado = new Set('rRPaQk'.split('').map(M));
  const cabe = (x0, y0, x1, y1, nv) => {
    if (ocupa(x0 - 0.4, y0 - 0.4, x1 + 0.4, y1 + 0.4)) return false;
    for (let y = y0; y <= y1; y += 0.5) for (let x = x0; x <= x1; x += 0.5) { if (nivel(x, y) !== nv || pavimentado.has(get(x, y))) return false; }
    return true;
  };
  const pinta = (x0, y0, x1, y1, m) => rect(x0, y0, x1, y1, m);

  // -- o Engenho: a Torre do Progresso, no meio da praça de cristal
  o.push(['q', 123, 79, 133, 89, 'chumbo']); o.push(['C', 128, 84, 3.4, 1]); marca(116, 72, 140, 96);
  pontos.push({ x: 128, y: 84, n: 'A Torre do Progresso (o coração da cidade)' });
  for (const [x, y] of [[117, 75], [139, 75], [117, 93], [139, 93]]) o.push(['C', x, y, 0.9, 1]);
  // a Academia dos Pensadores (oeste do Engenho): um quadrado de prédios com o pátio no meio
  { const x0 = 58, y0 = 66, x1 = 96, y1 = 92; pinta(x0 - 1, y0 - 1, x1 + 1, y1 + 1, 'P'); o.push(['b', x0, y0, x1, y0 + 6, 'cobre', 1], ['b', x0, y1 - 6, x1, y1, 'cobre', 1], ['b', x0, y0 + 6, x0 + 6, y1 - 6, 'cobre', 0], ['b', x1 - 6, y0 + 6, x1, y1 - 6, 'cobre', 0]); pinta(x0 + 6, y0 + 6, x1 - 6, y1 - 6, 'j'); o.push(['C', (x0 + x1) / 2, (y0 + y1) / 2, 1.6, 1]); for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) o.push(['q', x - 2, y - 2, x + 2, y + 2, 'cobre']); marca(x0 - 3, y0 - 3, x1 + 3, y1 + 3); pontos.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, n: 'A Academia dos Pensadores (o pátio dos debates)' }); }
  // o Observatório (leste): a cúpula grande e os telescópios
  { const cx = 186, cy = 72; disco(cx, cy, 9, 'P'); o.push(['c', cx, cy, 6, 'cobre']); o.push(['C', cx + 7, cy - 6, 0.8, 0], ['C', cx - 7, cy + 6, 0.8, 0]); marca(cx - 9, cy - 9, cx + 9, cy + 9); pontos.push({ x: cx, y: cy, n: 'O Observatório das Engrenagens' }); }
  // a Casa das Patentes e os laboratórios (leste-baixo)
  { o.push(['b', 160, 88, 182, 100, 'chumbo', 1]); o.push(['N', 160, 101, 182, 101, 0.4], ['H', 179, 91, 0.9]); marca(158, 86, 184, 103); pontos.push({ x: 171, y: 94, n: 'A Casa das Patentes (os laboratórios)' }); }
  { o.push(['b', 146, 62, 160, 72, 'ardosia', 1]); o.push(['C', 153, 67, 1.1, 1]); marca(144, 60, 162, 74); pontos.push({ x: 153, y: 67, n: 'A Biblioteca de Vidro' }); }
  // as torres altas do Engenho, espalhadas
  for (const [x, y, t] of [[44, 98, 'cobre'], [104, 64, 'chumbo'], [150, 104, 'cobre'], [204, 96, 'chumbo'], [100, 100, 'ardosia'], [208, 64, 'cobre']]) { if (nivel(x, y) !== 2) continue; o.push(['q', x - 2.5, y - 2.5, x + 2.5, y + 2.5, t]); o.push(['C', x, y, 0.8, 0]); marca(x - 3.5, y - 3.5, x + 3.5, y + 3.5); }
  pontos.push({ x: 104, y: 64, n: 'A Torre dos Relógios' });
  // as casas dos pensadores e oficinas (o resto do Engenho), em fileiras
  for (let y = 63; y < 106; y += 5.5) for (let x = 36; x < 222; x += rr(4.6, 6)) {
    const w = rr(3, 4.2), h = rr(2.6, 3.4);
    if (!cabe(x, y, x + w, y + h, 2)) continue;
    marca(x, y, x + w, y + h);
    if (rnd() < 0.18) o.push(['b', um(x), um(y), um(x + w + 1.2), um(y + h), pick(['chumbo', 'cobre', 'ardosia'])]);
    else o.push(['h', um(x + w / 2), um(y + h / 2), 90, um(w), um(h), pick(['cobre', 'cobre', 'ardosia', 'chumbo'])]);
    if (rnd() < 0.3) o.push(['N', um(x), um(y + h + 0.35), um(x + w), um(y + h + 0.35), 0.25]);
  }
  // os postes de cristal pelo metal
  for (let y = 62; y < 108; y += 5) for (let x = 34; x < 224; x += 6) { const px = x + hz(x, y, 3) * 2, py = y + hz(y, x, 4) * 2; if (nivel(px, py) === 2 && !ocupa(px - 0.6, py - 0.6, px + 0.6, py + 0.6)) o.push(['C', um(px), um(py), 0.3, 0]); }

  // -- o Alto do Cobre: o Palácio do Conselho e a praça das fontes
  o.push(['b', 112, 28, 144, 36, 'cobre', 1]); o.push(['c', 128, 32, 4, 'cobre']); o.push(['q', 109, 26, 114, 31, 'cobre'], ['q', 142, 26, 147, 31, 'cobre']); marca(106, 24, 150, 42);
  for (const x of [116, 140]) o.push(['f', x, 39.5, 1.2, 1]);
  pontos.push({ x: 128, y: 32, n: 'O Palácio do Conselho do Progresso' }, { x: 86, y: 32, n: 'O Lago dos Espelhos (o parque dos ricos)' });
  marca(78, 24, 94, 40);
  for (const [x, y] of [[80, 24], [92, 25], [78, 39], [94, 40], [86, 23]]) o.push(['T', x, y, 1.3, 0]);
  // as mansões, cada uma no seu lote com cerca e árvores
  for (const y of [16.8, 27, 35, 47.5]) for (let x = 44; x < 214; x += rr(11, 13.5)) {
    const w = rr(5.5, 8), h = 4.2, lx0 = x - 1.5, ly0 = y - 1.2, lx1 = x + w + 1.5, ly1 = y + h + 2;
    if (!cabe(lx0, ly0, lx1, ly1, 3)) continue;
    marca(lx0, ly0, lx1, ly1); pinta(lx0, ly0, lx1, ly1, 'g'); pinta(x + w / 2 - 0.7, y + h, x + w / 2 + 0.7, ly1, 'P');
    o.push(['b', um(x), um(y), um(x + w), um(y + h), pick(['cobre', 'ardosia2', 'verde', 'cobre'])]);
    o.push(['x', um(lx0), um(ly0), um(lx1), um(ly0)], ['x', um(lx0), um(ly0), um(lx0), um(ly1)], ['x', um(lx1), um(ly0), um(lx1), um(ly1)], ['x', um(lx0), um(ly1), um(x + w / 2 - 0.8), um(ly1)], ['x', um(x + w / 2 + 0.8), um(ly1), um(lx1), um(ly1)]);
    if (rnd() < 0.7) o.push(['T', um(lx0 + 1), um(ly1 - 1), 0.9, 0]); if (rnd() < 0.7) o.push(['T', um(lx1 - 1), um(ly1 - 1), 0.9, 0]);
    if (rnd() < 0.3) o.push(['f', um(x + w / 2), um(ly1 - 0.9), 0.5, 0]);
  }
  pontos.push({ x: 60, y: 48, n: 'As Mansões da Rua do Cobre' });
  // árvores soltas no jardim e os postes de cristal nas avenidas
  for (let n = 0; n < 160; n++) { const x = rr(40, 216), y = rr(16, 55); if (nivel(x, y) === 3 && 'jg'.includes(String.fromCharCode(get(x, y))) && !ocupa(x - 1, y - 1, x + 1, y + 1)) { o.push(['T', um(x), um(y), um(rr(0.7, 1.3)), 0]); marca(x - 0.8, y - 0.8, x + 0.8, y + 0.8); } }
  for (let x = 50; x < 210; x += 7) for (const y of [42.2, 45.8, 22.6, 25.4]) if (nivel(x, y) === 3 && !ocupa(x - 0.5, y - 0.5, x + 0.5, y + 0.5)) o.push(['C', x, y, 0.3, 0]);

  // -- o Baixio das Caldeiras: a Fundição Grande, as fábricas, a estação e os cortiços
  const fabrica = (x0, y0, x1, y1, nome, cham) => {
    o.push(['b', x0, y0, x1, y1, pick(['chumbo', 'ardosia', 'chumbo']), (x1 - x0) >= (y1 - y0) ? 1 : 0]); marca(x0 - 1, y0 - 1, x1 + 1, y1 + 1.6); pinta(x0 - 1, y0 - 1, x1 + 1, y1 + 1.6, 'x');
    for (let k = 0; k < cham; k++) o.push(['H', um(x0 + 1.5 + (x1 - x0 - 3) * (cham > 1 ? k / (cham - 1) : 0.5)), um(y0 + 1.4), um(rr(0.8, 1.3))]);
    o.push(['N', x0, y1 + 0.6, x1, y1 + 0.6, 0.45]);
    if (nome) pontos.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, n: nome });
  };
  fabrica(70, 126, 96, 140, 'A Fundição Grande', 4);
  fabrica(158, 120, 182, 132, 'A Fábrica de Engrenagens', 3);
  fabrica(194, 138, 214, 146, 'A Tecelagem a Vapor', 2);
  fabrica(36, 140, 54, 148, 'A Caldeiraria (os mais pobres trabalham aqui)', 2);
  fabrica(140, 136, 156, 145, null, 2);
  // a estação do trem de carga, ao lado da avenida
  { pinta(102, 145, 122, 153, 'P'); o.push(['b', 104, 152.2, 120, 156, 'chumbo', 1]); marca(101, 144, 123, 157); pontos.push({ x: 112, y: 150, n: 'A Estação do Carvão (o trem de carga)' }); }
  // o mercado de sucata
  { const cx = 178, cy = 152; disco(cx, cy, 5, 'e'); for (let k = 0; k < 7; k++) o.push(['s', um(cx - 4 + (k % 4) * 2.4), um(cy - 2 + Math.floor(k / 4) * 3), 1.8, 1.3, k % 5]); marca(cx - 5, cy - 5, cx + 5, cy + 5); pontos.push({ x: cx, y: cy, n: 'O Mercado de Sucata' }); }
  // os cortiços: casas pequenas, apertadas, telhado de tábua e chumbo
  for (let y = 113.2; y < Y_BAIXO - 1; y += 2.9) for (let x = 20; x < 238; x += rr(2.5, 3.1)) {
    const w = rr(2.2, 2.9), h = rr(2, 2.5);
    if (!cabe(x, y, x + w, y + h, 1)) continue;
    marca(x, y, x + w, y + h);
    o.push(['h', um(x + w / 2), um(y + h / 2), pick([0, 90]), um(Math.max(w, h)), um(Math.min(w, h)), pick(['tabua', 'chumbo', 'barro2', 'tabua', 'sape'])]);
    if (rnd() < 0.06) o.push(['H', um(x + w - 0.5), um(y + 0.5), 0.5]);
  }
  pontos.push({ x: 50, y: 124, n: 'Os Cortiços da Fuligem' }, { x: 206, y: 122, n: 'O Beco dos Ferros-Velhos' });
  // a fumaça dos montes de escória: rochas soltas
  for (let n = 0; n < 40; n++) { const x = rr(20, 236), y = rr(159, 170); if (nivel(x, y) === 0 && get(x, y) !== M('a') && get(x, y) !== M('m')) o.push(['R', um(x), um(y), um(rr(0.5, 1.1))]); }

  // -- o funicular e o trem: os trilhos e os bondes
  o.push(['U', 128, Y_BAIXO + 5, 128, 104], ['U', 128, 64, 128, Y_TOPO + 4]);
  o.push(['U', 128, 104, 128, 96], ['U', 128, 72, 128, 64]);
  o.push(['u', 128, 132, 90], ['u', 128, 50, 90], ['u', 128, 99, 90]);
  pontos.push({ x: 128, y: 104, n: 'O Funicular (sobe os três níveis)' });
  o.push(['U', ladoE(yTrem) + 1, yTrem, ladoD(yTrem) - 1, yTrem]); o.push(['u', 60, yTrem, 0], ['u', 196, yTrem, 0]);
  // os trilhos dos bondes do Engenho (o anel em volta da praça)
  { const pts = []; for (let a = 0; a <= 24; a++) pts.push([128 + Math.cos(a / 24 * Math.PI * 2) * 13, 84 + Math.sin(a / 24 * Math.PI * 2) * 13]); for (let n = 0; n + 1 < pts.length; n++) o.push(['U', um(pts[n][0]), um(pts[n][1]), um(pts[n + 1][0]), um(pts[n + 1][1])]); o.push(['u', 141, 84, 90]); faixa(pts, 2.2, 'O'); }
  faixa([[ladoE(96) + 2, 96], [ladoD(96) - 2, 96]], 0.1, 'O');
  // os canos grandes que descem do Engenho para o Baixio (o vapor)
  o.push(['N', 46, 100, 46, 128, 0.7], ['N', 210, 100, 210, 126, 0.7], ['N', 66, 112, 66, 125, 0.55]);
  // pinheiros na montanha
  for (let n = 0; n < 220; n++) { const x = rr(0, W), y = rr(10, 160); if (nivel(x, y) === 0 && 'Gk'.includes(String.fromCharCode(get(x, y))) && hz(x, y, 9) < 0.7) o.push(['T', um(x), um(y), um(rr(0.6, 1.2)), 1]); }

  // os muros por último (por cima do chão), e as paredes
  muralha(muroDeFora, true, [gBaixo, gOeste, gLeste]);
  muralha(m1, false, g1);
  muralha(m2, false, g2);

  const px = { v: 1, q: Q, W, H, c: PM.encodar(chao), o, n: 1 };
  return { px, muros, pontos };
}
if (typeof module !== 'undefined') module.exports = { gerarProgresso };
