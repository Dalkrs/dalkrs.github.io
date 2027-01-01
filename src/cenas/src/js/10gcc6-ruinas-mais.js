/* ---------------------------------------------------------------
   10gcc6. MAIS RUÍNAS (lote 580): a casa, a rua, a igreja, a fábrica e a ponte, para o "Planejar uma ruína" (10j8).
   As peças, a causa e o entulho são os do 10gcc. Cada planta põe os cômodos em K.p.salas: são eles que o mestre pode mandar cair.
   --------------------------------------------------------------- */
(() => {
  const { TK, novo, monte, parede, torre, casaAberta, predio, canal, desce, GERA, r2, cl, ruido, tinge } = RuinasPx.kit;
  const MOV = { quarto: [['cama', 2], ['comoda', 1], ['tapete', 2], ['cadeira', 1], ['bau', 1]], sala: [['mesa', 2], ['cadeira', 1], ['cadeira', 1], ['estante', 2], ['tapete', 2], ['escombros', 1]], cozinha: [['mesa', 1], ['barril', 1], ['caixote', 1], ['tonel', 1], ['cadeira', 1]] };
  // a planta com paredes de dentro: as linhas [x1, y1, x2, y2, [os vãos]] em quadrados, a partir do canto
  function dentro(K, x, y, l, alt, e) { for (const [a, b, c, d, v] of l) parede(K, [[x + a, y + b], [x + c, y + d]], alt, { vaos: (v || []).map(q => [x + q[0], y + q[1], 0.85]), arco: 1, larg: 0.5, e }); }
  const sala = (K, x, y, w, h, papel, mv) => { K.p.salas.push({ x, y, w, h, papel }); for (const [id, s] of mv || []) if (Props.P[id] && K.r() < 0.62) TK.objeto(K, id, x + 0.8 + K.r() * Math.max(1, w - 2.6), y + 1.8 + K.r() * Math.max(0.6, h - 3.4), s, K.pick([0, 90, 180, 270])); };

  GERA.casa = o => {
    const K = novo(40, 34, o), { W, H } = K, w = 20, h = 15, x = Math.round(W / 2 - w / 2), y = Math.round(H * 0.24), a1 = x + w * 0.5; K.via([[0, H - 4], [W * 0.5, H - 4.4], [W, H - 4]], 3, K.rua, 'gtjGASnb'); K.livraCaminho([[a1, y + h], [a1, H - 4]], 1.2); K.chao((a, b) => (Math.abs(a - a1) < 1.3 && b > y + h && b < H - 4 && ruido(a, b, 2, K.sd + 71) > 0.25 ? K.rua : null));
    casaAberta(K, x, y, w, h, { sozinha: 1, alt: 2.1, larg: 0.75, piso: 'w', px: w / 2, semDiv: 1, moveis: [], est: 0.24 }); K.p.salas.pop(); dentro(K, x, y, [[0.4, 8, w - 0.4, 8, [[4, 8], [10, 8], [16, 8]]], [6.6, 0.4, 6.6, 8, []], [13.4, 0.4, 13.4, 8, []], [7, 8, 7, h - 0.4, [[7, 11.6]]], [13, 8, 13, h - 0.4, [[13, 11.6]]]], 1.9);
    for (const [a, b, c, d, t] of [[0, 0, 6.6, 8, 'quarto'], [6.6, 0, 6.8, 8, 'quarto'], [13.4, 0, 6.6, 8, 'quarto'], [0, 8, 7, 7, 'cozinha'], [7, 8, 6, 7, 'sala'], [13, 8, 7, 7, 'sala']]) sala(K, x + a, y + b, c, d, 'casa', MOV[t]); TK.objeto(K, 'lareira', x + 16, y + 1, 1); desce(K, x + 2, y + h - 3, 'adega', 'O porão da casa (desce)');
    casaAberta(K, W - 9, H - 14, 6, 5, { alt: 1.4, porta: 'o', px: 2.5 }); TK.objeto(K, 'poco', x - 4, y + h - 3, 1); monte(K, x + w + 1.4, y + 3, 1.8, 1.2, 0.6, 16); monte(K, x - 1.4, y + 5, 1.2, 1, 0.4, 9); K.p.nomeForte = 'A casa em ruínas'; K.p.chegada = [1, H - 4]; K.centro = [a1, y + h + 3]; return K;
  };
  GERA.rua = o => {
    const K = novo(72, 40, o), { W, H } = K, cy = Math.round(H * 0.5); K.via([[0, cy], [W * 0.5, cy + 0.8], [W, cy]], 5, K.rua); K.livraCaminho([[0, cy], [W, cy]], 1.6); let t = 0;
    for (const s of [-1, 1]) { let x = 2 + K.ri(0, 2); while (x < W - 9) { const w = K.ri(8, 12), h = K.ri(8, 11), y = s < 0 ? cy - 4 - h : cy + 4; if (x + w > W - 1) break; if (K.r() < 0.13) { monte(K, x + w / 2, y + h / 2, w * 0.36, h * 0.3, 0.9, 46); x += w + 1; continue; } const P = casaAberta(K, x, Math.max(1, y), w, Math.min(h, H - y - 1), { porta: s < 0 ? 's' : 'n', px: Math.round(w * 0.5) + 0.5, alt: K.ent(1.7, 2.5), sozinha: 1 }); if (P && !t++) desce(K, x + 2, y + 3, 'esgoto', 'O porão que dá no esgoto (desce)'); x += w + K.ri(0, 2); } }
    for (const [id, n] of [['barricada', 3], ['carroca', 1], ['caixote', 4], ['escombros', 5], ['placaRua', 2]]) for (let k = 0; k < n; k++) if (Props.P[id]) TK.objeto(K, id, K.ent(4, W - 6), cy + K.ent(-2, 2), 1, 0);
    K.p.nomeForte = 'A rua em ruínas'; K.p.chegada = [1, cy]; K.centro = [W * 0.3, cy]; return K;
  };
  GERA.igreja = o => {
    const K = novo(46, 52, o), { W, H } = K, cx = Math.round(W / 2), w = 14, h = 30, x = cx - 7, y = 6; K.via([[cx, H], [cx, y + h]], 4, K.rua, 'gtjGASnb'); K.livraCaminho([[cx, H], [cx, y + 4]], 1.2);
    casaAberta(K, x, y, w, h, { sozinha: 1, alt: 2.9, larg: 0.95, piso: 'D', px: w / 2, semDiv: 1, moveis: [], est: 0.16 }); K.p.salas.pop(); for (const z of [-1, 1]) { const ax = z < 0 ? x - 7 : x + w; casaAberta(K, ax, y + 8, 7, 8, { sozinha: 1, alt: 2.5, larg: 0.8, piso: 'D', porta: z < 0 ? 'o' : 'l', px: 4, semDiv: 1, papel: 'capela', moveis: [['estatuaSemCabeca', 1], ['vela', 1]] }); }
    for (const [a, b] of [[0, 8], [8, 8], [16, 7], [23, 7]]) sala(K, x, y + a, w, b, 'capela'); for (let i = 0; i < 6; i++) for (const z of [-1, 1]) { const X = cx + z * 4.4, Y = y + 5 + i * 4.2, q = K.sobra(X, Y); if (q > 0.3) { K.peca('co', X, Y, K.at({ r: 0.5, z: r2(1.2 + q * 1.8) })); K.tapa(X, Y, 0.7); } else K.peca('co', X, Y, K.at({ r: 0.46, d: [r2(z * K.ent(1, 3)), r2(K.ent(-1, 1.6))] })); }
    for (let i = 0; i < 5; i++) for (const z of [-1, 1]) if (K.r() < 0.72) TK.objeto(K, 'bancoIgreja', cx + (z < 0 ? -3.2 : 1.2), y + 13 + i * 3, 2, K.r() < 0.3 ? 90 : 0); TK.objeto(K, 'altarMusgo', cx - 1, y + 3, 1); desce(K, cx + 2.5, y + 3.5, 'cripta', 'A cripta atrás do altar (desce)'); torre(K, x - 3.4, y + h - 2, 3.1, 3.4, K.sobra(x, y + h) < 0.5 ? K.ent(0, 6) : null, { porta: 0 });
    for (let k = 0; k < 9; k++) TK.objeto(K, K.pick(['lapide', 'lapide', 'tumulo']), K.pick([K.ent(1, x - 8), K.ent(x + w + 2, W - 3)]), K.ent(y + 20, H - 4), 1, 0); K.p.nomeForte = 'A igreja em ruínas'; K.p.chegada = [cx, H - 1]; K.centro = [cx, y + h + 4]; return K;
  };
  GERA.fabrica = o => {
    const K = novo(64, 44, o), { W, H } = K, cy = H - 7; K.rua = o.epoca === 'iroma' ? 'q' : 'f'; K.via([[0, cy], [W, cy]], 5, K.rua); K.chao((x, y) => (y > 3 && ruido(x, y, 4, K.sd + 71) > 0.4 + K.m * 0.3 ? K.rua : null)); K.livraCaminho([[0, cy], [W, cy]], 1.6);
    const x = 5, y = 5, w = 34, h = 22; if (o.epoca === 'iroma') { predio(K, x, y, 16, 13, 2, K.ent(0.2, 0.5), { pl: 1 }); predio(K, x + 19, y, 15, 13, 3, K.ent(0.1, 0.4), {}); predio(K, x, y + 17, 15, 9, 1, K.ent(0.2, 0.5), {}); predio(K, x + 19, y + 17, 14, 9, 1, 0.1, { pl: 1 }); }
    else { casaAberta(K, x, y, w, h, { sozinha: 1, alt: 2.8, larg: 0.9, piso: 'C', px: w / 2, semDiv: 1, moveis: [], est: 0.12 }); K.p.salas.pop(); dentro(K, x, y, [[0.5, 12, w - 0.5, 12, [[6, 12], [17, 12], [28, 12]]], [11.5, 0.5, 11.5, 12, [[11.5, 8]]], [23, 0.5, 23, 12, [[23, 8]]]], 2.1); for (const [a, b, c, d] of [[0, 0, 11.5, 12], [11.5, 0, 11.5, 12], [23, 0, 11, 12], [0, 12, 17, 10], [17, 12, 17, 10]]) sala(K, x + a, y + b, c, d, 'fabrica', [['bancada', 2], ['caixote', 1], ['barril', 1], ['engrenagens', 1], ['tonel', 1], ['escombros', 1]]); for (const a of [3, 15, 27]) TK.objeto(K, 'fornalha', x + a, y + 1.4, 1); TK.objeto(K, 'bigorna', x + 9, y + 15, 1); }
    for (const [a, r] of [[W - 17, 2.7], [W - 9, 2.3]]) torre(K, a, 15, r, 3.4, K.sobra(a, 15) < 0.55 ? K.ent(0, 6) : null, { porta: 1.6 }); casaAberta(K, W - 19, 22, 13, 9, { porta: 's', alt: 2 }); desce(K, x + 30, y + 19, 'esgoto', 'O túnel do carvão (desce)'); K.p.nomeForte = 'A fábrica em ruínas'; K.p.chegada = [1, cy]; K.centro = [W * 0.4, cy]; return K;
  };
  GERA.ponte = o => {
    const K = novo(62, 40, o), { W, H } = K, cy = Math.round(H * 0.5), cx = W / 2, L = 12; K.via([[0, cy], [cx - L / 2, cy]], 4.4, K.rua); K.via([[cx + L / 2, cy], [W, cy]], 4.4, K.rua); K.livraCaminho([[0, cy], [W, cy]], 1.6);
    const ra = [cx - 3.4, H * 0.86, 3.6]; canal(K, [[cx + 1, -1], [cx, H * 0.3], [cx - 0.6, H * 0.7], [cx, H + 1]], L, { z: 1.9, rampas: [ra], canos: [] }); tinge(K, K.liq); const meio = K.sobra(cx, cy), cai = cl(0.6 - meio * 0.4, 0.16, 0.5), a = L * (1 - cai) / 2 + 1; K.ponte_ = [];
    // dois pedaços, com o meio que já foi embora; sobra um parapeito estreito de um lado
    for (const [X, d] of [[cx - L / 2 - 1, a], [cx + L / 2 + 1 - a, a]]) { K.peca('lj', X, cy, K.at({ d: [r2(d), 0], l: 4.6, e: 'coroa' })); K.ponte_.push([X, cy, X + d, cy, 4.6]); } K.peca('lj', cx - L / 2, cy - 1.9, K.at({ d: [L, 0], l: 0.9, e: 'coroa' })); K.ponte_.push([cx - L / 2, cy - 1.9, cx + L / 2, cy - 1.9, 0.9]);
    for (const x of [cx - L / 2 - 2.6, cx + L / 2 + 2.6]) for (const s of [-1, 1]) torre(K, x, cy + s * 4.6, 2.2, 2.6, K.sobra(x, cy + s * 4) < 0.45 ? K.ent(0, 6) : null, { porta: s > 0 ? -1.57 : 1.57 }); casaAberta(K, 4, cy - 12, 9, 7, { porta: 's' }); casaAberta(K, W - 14, cy + 6, 10, 7, { porta: 'n' });
    K.p.salas.push({ x: cx - L / 2, y: cy - 2.3, w: a - 1, h: 4.6, papel: 'ponte' }, { x: cx + L / 2 + 1 - a, y: cy - 2.3, w: a - 1, h: 4.6, papel: 'ponte' }); K.p.nomeForte = 'A ponte partida'; K.p.chegada = [1, cy]; K.centro = [W * 0.22, cy]; return K;
  };
  RuinasPx.TIPOS.unshift(['casa', 'Casa', 'Três quartos, a sala, a cozinha e o porão'], ['rua', 'Rua', 'Casas dos dois lados, com buracos entre elas'], ['igreja', 'Igreja', 'A nave, as capelas, o sino e a cripta'], ['fabrica', 'Fábrica', 'O galpão, as fornalhas e as chaminés'], ['ponte', 'Ponte partida', 'O meio caiu. Sobrou a beirada de um lado']);
  Object.assign(RuinasPx.EP_DE, { casa: 'guerra', rua: 'guerra', igreja: 'guerra', fabrica: 'guerra', ponte: 'guerra' });
})();
