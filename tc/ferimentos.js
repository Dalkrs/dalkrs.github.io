/* =======================================================================
   TC.ferimentos — o tipo de sangue ou ferimento de cada personagem (lote 491). Sem dependências (Node e navegador).

   Cada tipo diz duas coisas: o que cai no chão quando ele se machuca (a marca, pintada nas Cenas) e como o token dele
   fica ferido (o desenho por cima da imagem, em pixel, feito aqui para a ficha poder mostrar a prévia).
     LISTA      [chave, nome, o que cai, como o token fica]
     PRONTOS    os tipos prontos da janela Token novo: [chave, nome, tipo]
     sugere(s)  o tipo que combina com um texto (a raça, o nome, as tags), ou '' (sangue comum)
     arte(k, est, n, sd)  o desenho: est 1 arranhado, 2 ferido, 3 muito ferido; n pontos de lado → { cv, vivos } ou null
     previa(k, img, cor, lado)  os 4 estados lado a lado, num <div>
   O ferimento cresce sempre do mesmo lugar (sd vem do id do token): o corte de antes continua lá, maior.
   ======================================================================= */
(function (root) {
  'use strict';
  const LISTA = [
    ['sangue', 'Sangue', 'manchas vermelhas', 'cortes'],
    ['sazul', 'Sangue azul', 'gotas que brilham', 'cortes azuis'],
    ['snegro', 'Sangue negro', 'mancha grossa, com fumaça', 'veias escuras que se espalham'],
    ['souro', 'Sangue dourado', 'gotas de luz (somem em 3 rodadas)', 'rachaduras douradas'],
    ['sprata', 'Sangue prateado', 'poças que refletem', 'cortes prateados'],
    ['sverde', 'Sangue verde', 'ácido que chia no chão', 'feridas verdes borbulhando'],
    ['sfogo', 'Sangue de fogo', 'brasas e lava que esfriam', 'fendas acesas'],
    ['sgelo', 'Sangue de gelo', 'cristais que se quebram', 'trincas e geada'],
    ['lascas', 'Lascas e fios', 'madeira e fios cortados', 'madeira rachada'],
    ['serragem', 'Fios e serragem', 'fios e pó de madeira', 'costuras abrindo, fios para fora'],
    ['pecas', 'Engrenagens', 'molas, parafusos e engrenagens', 'placas tortas, peças à mostra'],
    ['faiscas', 'Faíscas', 'curto-circuito e fio queimado', 'rachaduras com faísca'],
    ['oleo', 'Óleo', 'poça de óleo', 'amassados e óleo escorrendo'],
    ['vapor', 'Óleo e vapor', 'poça e jato de vapor', 'amassados e vazamento'],
    ['vidro', 'Vidro', 'cacos coloridos', 'trincas que crescem'],
    ['porcelana', 'Porcelana', 'cascas brancas', 'rachaduras com o oco escuro'],
    ['rocha', 'Pedra', 'lascas e poeira', 'rachaduras e pedaço faltando'],
    ['cristais', 'Cristal', 'pontas que brilham', 'facetas quebradas'],
    ['seiva', 'Seiva', 'seiva grossa', 'casca aberta, com seiva'],
    ['folhas', 'Folhas e pétalas', 'pétalas que voam', 'galhos partidos e folhas secas'],
    ['cogumelo', 'Cogumelo', 'esporos', 'manchas de fungo'],
    ['po', 'Pó e ossos', 'pó e lascas de osso', 'osso rachado'],
    ['areia', 'Areia', 'grãos escorrendo', 'partes se desfazendo'],
    ['gosma', 'Gosma', 'gosma verde', 'buracos moles, pingando'],
    ['tinta', 'Tinta', 'borrões coloridos', 'traços borrados'],
    ['papel', 'Papel', 'tiras e letras soltas', 'rasgos e bordas queimadas'],
    ['estrelas', 'Estrelas', 'pontinhos de luz', 'buracos com céu estrelado'],
    ['fumaca', 'Sombra', 'fumaça preta que rasteja', 'pedaços virando fumaça'],
    ['ecto', 'Ectoplasma', 'névoa clara (some em 3 rodadas)', 'partes transparentes'],
    ['insetos', 'Insetos', 'bichinhos que correm e somem', 'buracos por onde eles saem'],
    ['pixels', 'Pixels', 'quadradinhos que piscam', 'falhas na imagem'],
    ['nada', 'Nada', 'não deixa marca', 'não fica ferido'],
  ];
  const CH = new Set(LISTA.map(x => x[0])), ok = k => typeof k === 'string' && CH.has(k), de = k => LISTA.find(x => x[0] === k) || LISTA[0];
  // para guardar: o sangue comum é o de sempre, não ocupa campo
  const limpo = k => (ok(k) && k !== 'sangue' ? k : undefined);
  const PRONTOS = [['pessoa', 'Pessoa', 'sangue'], ['fera', 'Fera', 'sangue'], ['mecanoide', 'Mecanoide', 'pecas'], ['robo', 'Robô elétrico', 'faiscas'], ['vaporm', 'Máquina a vapor', 'vapor'], ['marionete', 'Marionete', 'lascas'], ['espantalho', 'Espantalho ou boneco de pano', 'serragem'],
    ['golem', 'Golem de pedra', 'rocha'], ['morto', 'Morto-vivo', 'po'], ['fantasma', 'Fantasma', 'ecto'], ['planta', 'Planta', 'folhas'], ['fungo', 'Fungo', 'cogumelo'], ['lodo', 'Gosma ou lodo', 'gosma'], ['inseto', 'Inseto gigante', 'sverde'], ['enxame', 'Enxame', 'insetos'],
    ['demonio', 'Demônio ou corrompido', 'snegro'], ['divino', 'Ser divino', 'souro'], ['efogo', 'Elemental de fogo', 'sfogo'], ['egelo', 'Elemental de gelo', 'sgelo'], ['sombra', 'Ser de sombra', 'fumaca'], ['estelar', 'Ser estelar', 'estrelas']];
  const REGRAS = [['pecas', 'mecanoides?|mecanic[oa]|automat|autom[ao]ton|constructo|engrenage|ciborgue|golem de (ferro|aco|metal)'], ['faiscas', 'robo|androide|drone|torreta'], ['serragem', 'espantalho|boneco de pano|pelucia'], ['lascas', 'marionete|fantoche|titere|boneco de madeira'], ['porcelana', 'porcelana|boneca'],
    ['sgelo', 'gelo|glacia\\w*|neve|gelid[oa]'], ['sfogo', 'fogo|magma|lava|chamas?|brasa|salamandra|infernal'], ['cristais', 'cristal|cristalin[oa]'], ['vidro', 'vidro|espelho'], ['rocha', 'golem|gargula|pedra|rocha|estatua'],
    ['po', 'esqueletos?|zumbis?|mort[oa] viv[oa]|mort[oa]s vivos|mumia|lich|cadaver|caveira|carnical'], ['ecto', 'fantasmas?|espectros?|assombracao|alma penada|poltergeist'], ['cogumelo', 'cogumelo|fungo|miconide'], ['folhas', 'plantas?|treant|ent|arvore|driade|flor|vegetal'],
    ['gosma', 'slime|gosma|lodo|limo|gelatinos[oa]'], ['insetos', 'enxame'], ['sverde', 'inset\\w*|aranhas?|escorpi\\w*|besouros?|vespas?|formigas?|louva a deus|centopeia'], ['snegro', 'demoni\\w*|corrompid[oa]|abissal|vampir\\w*'], ['souro', 'anj[oa]|celestial|divin[oa]|serafim'],
    ['estrelas', 'estelar|cosmic[oa]|astral'], ['areia', 'areia'], ['tinta', 'tinta'], ['papel', 'papel|origami'], ['fumaca', 'sombra|sombrio|vulto']].map(([k, r]) => [k, new RegExp('(^|[^a-z])(' + r + ')([^a-z]|$)')]);
  const sugere = s => { const x = String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/-/g, ' '); const r = x.trim() && REGRAS.find(q => q[1].test(x)); return r ? r[0] : ''; };

  /* ---------------- o desenho no token ---------------- */
  // [escuro, meio, claro, brilho] e o jeito de se ferir
  const T = {
    sangue: ['corte', '#3a0509', '#a5141f', '#e0454a', '#ff9a8c'], sazul: ['corte', '#0a1c52', '#2460d6', '#6cb4ff', '#dff4ff', 'brilho'], snegro: ['veias', '#050308', '#1b1026', '#4c3566', '#8a6ab0', 'fumaca'], souro: ['racha', '#7a4a08', '#f0b434', '#ffe58a', '#fffbe0', 'brilho'],
    sprata: ['corte', '#3c4456', '#a4b0c6', '#e4eaf4', '#ffffff', 'brilho'], sverde: ['bolha', '#17380a', '#5fae1c', '#b4f048', '#f2ffc0', 'bolha'], sfogo: ['racha', '#2a0a06', '#ff6a1c', '#ffc04a', '#fff2b0', 'brasa'], sgelo: ['geada', '#2c6496', '#9ad4f4', '#dcf2ff', '#ffffff'],
    lascas: ['madeira', '#2a170b', '#8a5a2c', '#d8a868', '#f4dcae'], serragem: ['costura', '#24150c', '#a07a4c', '#e4c48c', '#c8323a'], pecas: ['placa', '#14161c', '#7c6a4a', '#d4a85c', '#f4dc9c'], faiscas: ['racha', '#0c1018', '#38506c', '#8fd4ff', '#ffffff', 'faisca'],
    oleo: ['amasso', '#08080c', '#24242e', '#6a6a7c', '#b8c0cc'], vapor: ['amasso', '#0a0a10', '#3a3630', '#8c8478', '#e0d8c8', 'vapor'], vidro: ['trinca', '#24506a', '#a8dcec', '#e8fbff', '#ffffff', 'brilho'], porcelana: ['casca', '#120e14', '#8c8490', '#f4f0ec', '#ffffff'],
    rocha: ['pedra', '#1a1614', '#5c544c', '#a89c8c', '#d8ccb8'], cristais: ['faceta', '#2a1c5c', '#8a6ae0', '#d0bcff', '#ffffff', 'brilho'], seiva: ['corte', '#1e1408', '#7a5a1c', '#d8a030', '#ffe48a'], folhas: ['galho', '#22140a', '#6a4424', '#a8763c', '#c89c4a'],
    cogumelo: ['fungo', '#2c2438', '#8a7aa0', '#d8c8a8', '#e05a5a'], po: ['pedra', '#1c1812', '#8c8068', '#d8ceb0', '#fffaea'], areia: ['desfaz', '#5c4220', '#b88c4c', '#e4c484', '#fff0c4', 'grao'], gosma: ['bolha', '#0c3420', '#28a058', '#84ec9c', '#e8ffe4'],
    tinta: ['borrao', '#14121e', '#2c62d8', '#e8407c', '#f8c832'], papel: ['rasgo', '#24140a', '#8a5428', '#f0e4c8', '#fffaf0'], estrelas: ['espaco', '#080a24', '#282c78', '#8a78f0', '#ffffff', 'estrela'], fumaca: ['desfaz', '#060409', '#1c1428', '#40305c', '#7a5ab0', 'fumaca'],
    ecto: ['desfaz', '#2c7480', '#7ce0dc', '#d0fff8', '#ffffff', 'vapor'], insetos: ['furo', '#0a0604', '#3c2414', '#7c5230', '#b88c4c', 'inseto'], pixels: ['falha', '#08080c', '#00e8e0', '#ff2c9c', '#ffffff', 'falha'],
  };
  const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const h3 = (a, b, s) => { let n = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0; n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const GUARDA = new Map();
  /* Os lugares das feridas: 3 na beirada (arranhado), 6 (ferido) e, no muito ferido, 8 e mais 2 no meio, por cima do rosto. */
  function lugares(est, sd) {
    const l = []; const gira = h3(1, 1, sd) * 6.283;
    for (let i = 0; i < (est === 1 ? 3 : est === 2 ? 6 : 8); i++) { const a = gira + i * 2.399 + (h3(i, 2, sd) - 0.5) * 0.5; l.push([a, 0.84 - h3(i, 3, sd) * 0.14, (0.86 + est * 0.16) * (i < 3 ? 1.12 : i < 6 ? 0.92 : 0.72), i]); }
    if (est === 3) for (let i = 0; i < 2; i++) l.push([gira + 0.7 + i * 2.6 + h3(i, 5, sd) * 0.6, 0.3 + h3(i, 6, sd) * 0.18, 0.72, 20 + i]);
    return l;
  }
  function arte(k, est, n, sd) {
    const t = T[k]; if (!t || !(est >= 1) || typeof document === 'undefined') return null; est = Math.min(3, est); n = Math.max(16, Math.min(144, Math.round(n || 48))); sd = (sd | 0) & 15;
    const ch = k + '|' + est + '|' + n + '|' + sd; if (GUARDA.has(ch)) return GUARDA.get(ch); if (GUARDA.size > 240) GUARDA.clear();
    const cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'), im = g.createImageData(n, n), D = im.data, vivos = [], [jeito, ...cs] = t, P = cs.slice(0, 4).map(hx), viv = cs[4] || '';
    const u = n / 46, R = n / 2, dentro = (x, y) => Math.hypot(x + 0.5 - R, y + 0.5 - R) < R + 1;
    const put = (x, y, c, a) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= n || y >= n) return; const o = (y * n + x) * 4; a = a == null ? 255 : a; if (a < D[o + 3]) return; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = a; };
    const bloco = (x, y, w, c, a) => { w = Math.max(1, Math.round(w)); for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) put(x - (w >> 1) + i, y - (w >> 1) + j, c, a); };
    const viva = (x, y) => { if (dentro(x, y) && vivos.length < 40) vivos.push([Math.round(x), Math.round(y)]); };
    let q = sd * 977 + 11; const rn = () => h3(q++, 7, 3);
    // o corpo escurece na beirada, para dar para ler de longe
    if (est >= 2) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const d = Math.hypot(i + 0.5 - R, j + 0.5 - R) / R, v = (d - (est === 3 ? 0.66 : 0.8)) * (est === 3 ? 2.1 : 1.9) + (h3(i >> 1, j >> 1, sd) - 0.5) * 0.16; if (v > (BAY[(j & 3) * 4 + (i & 3)] + 0.5) / 16) put(i, j, P[0], est === 3 ? 150 : 110); }
    const rachar = (x, y, a, L, fn, gal) => { const anda = (x, y, a, l, nv) => { for (let i = 0; i < l; i++) { if (rn() < 0.3) a += (rn() - 0.5) * 1.5; x += Math.cos(a); y += Math.sin(a); fn(x, y, i / l, nv); if (nv < 2 && i > l * 0.2 && rn() < (gal || 0.09)) anda(x, y, a + (rn() < 0.5 ? 0.9 : -0.9), l * 0.45, nv + 1); } }; anda(x, y, a, L, 0); };
    const talho = (x, y, a, L, W, pinga) => { const ca = Math.cos(a), sa = Math.sin(a); for (let i = -L; i <= L; i += 0.5) { const w = W * Math.sqrt(Math.max(0, 1 - (i / L) ** 2)) + 0.4; for (let b = -w - 1; b <= w + 1; b += 0.5) { const e = Math.abs(b) - w; put(x + ca * i - sa * b, y + sa * i + ca * b, e > 0 ? P[0] : b < -w * 0.35 ? P[0] : b > w * 0.4 ? P[2] : P[1], e > 0 ? 200 : 255); } } if (pinga) for (let v = 0; v < pinga; v++) { const i = (rn() - 0.3) * L, X = x + ca * i, Y = y + sa * i, l = (2 + rn() * 5) * u; for (let b = 0; b < l; b++) put(X, Y + b, b > l - 2 ? P[2] : P[1]); } };
    const buraco = (x, y, r, fn) => { for (let j = -r - 1; j <= r + 1; j++) for (let i = -r - 1; i <= r + 1; i++) { const a = Math.atan2(j, i), rr = r * (0.72 + 0.38 * h3(Math.round(a * 2.4) + 9, Math.round(x + y), sd + 5)), d = Math.hypot(i, j); if (d <= rr) fn(x + i, y + j, d / rr, i, j, rr - d); } };
    const J = {
      corte(x, y, a, s) { const b = (rn() < 0.7 ? -0.85 : 0.7) + (rn() - 0.5) * 0.6; talho(x, y, b, 5.4 * u * s, 1.05 * u * s, est); if (est > 1) talho(x + Math.sin(b) * 3 * u, y - Math.cos(b) * 3 * u, b + 0.12, 3.4 * u * s, 0.55 * u, 0); viva(x, y); },
      veias(x, y, a, s) { rachar(x + Math.cos(a) * 5 * u, y + Math.sin(a) * 5 * u, a + Math.PI, 11 * u * s, (X, Y, v, nv) => { bloco(X, Y, (nv ? 1 : 2.2 - v) * u, P[nv ? 1 : 0]); if (rn() < 0.35) put(X + u, Y + u, P[2], 210); if (rn() < 0.06) viva(X, Y); }, 0.16); },
      racha(x, y, a, s) { rachar(x + Math.cos(a) * 5 * u, y + Math.sin(a) * 5 * u, a + Math.PI, 10 * u * s, (X, Y, v, nv) => { const w = Math.max(1, (nv ? 0.9 : 1.9 - v) * u); bloco(X, Y, w + 2, P[0], 215); bloco(X, Y, w, nv ? P[1] : v < 0.6 ? P[3] : P[2]); if (!nv) put(X + w, Y, P[1]); if (rn() < 0.14) viva(X, Y); }, 0.08); },
      bolha(x, y, a, s) { buraco(x, y, 3.8 * u * s, (X, Y, d, i, j, b) => put(X, Y, b < 1 ? P[0] : j < -d && b < 2.2 ? P[0] : h3(X >> 1, Y >> 1, sd) > 0.72 ? P[2] : P[1])); put(x - u, y - u, P[3]); bloco(x + u, y + u * 0.5, 1.4 * u, P[2]); for (let v = 0; v < est; v++) { const X = x + (rn() - 0.5) * 5 * u, l = (4 + rn() * 6) * u; for (let b = 0; b < l; b++) put(X, y + 2 * u + b, b > l - 2 ? P[2] : P[1]); } viva(x, y); viva(x + 2 * u, y - u); },
      geada(x, y, a, s) { for (let i = 0; i < 46 * s * u; i++) { const b = rn() * 6.283, r = Math.sqrt(rn()) * 5.6 * u * s, X = x + Math.cos(b) * r, Y = y + Math.sin(b) * r; put(X, Y, rn() < 0.5 ? P[2] : P[1], 225); } rachar(x + Math.cos(a) * 4 * u, y + Math.sin(a) * 4 * u, a + Math.PI, 8 * u * s, (X, Y) => { put(X, Y, P[0]); put(X + 1, Y, P[3]); }, 0.12); if (est > 1) for (let v = 0; v < est; v++) { const X = x + (rn() - 0.5) * 6 * u, Y = y + (rn() - 0.5) * 6 * u; for (let b = -2 * u; b <= 2 * u; b++) { put(X, Y + b, P[3]); if (Math.abs(b) < u) { put(X + 1, Y + b, P[1]); put(X - 1, Y + b, P[2]); } } } },
      madeira(x, y, a, s) { J.pedra(x, y, a, s * 0.9); for (let v = 0; v < 1 + est; v++) { const b = a + (rn() - 0.5) * 2, X = x + Math.cos(b) * 3 * u, Y = y + Math.sin(b) * 3 * u; for (let i = 0; i < (3 + rn() * 3) * u; i++) { put(X + Math.cos(b) * i, Y + Math.sin(b) * i, P[3]); put(X + Math.cos(b) * i, Y + Math.sin(b) * i + 1, P[1]); } } },
      costura(x, y, a, s) { const b = a + 1.4, L = 5.4 * u * s; talho(x, y, b, L, 1.1 * u * s, 0); for (let i = -L; i <= L; i += 2.6 * u) { const X = x + Math.cos(b) * i, Y = y + Math.sin(b) * i; for (let e = -2.4 * u; e <= 2.4 * u; e++) { if (est === 3 && Math.abs(i) < 2 * u) continue; put(X - Math.sin(b) * e, Y + Math.cos(b) * e, P[3]); } } for (let v = 0; v < est; v++) { let c = rn() * 6.283, X = x, Y = y; for (let i = 0; i < (5 + rn() * 4) * u; i++) { c += (rn() - 0.5) * 0.9; X += Math.cos(c); Y += Math.sin(c); put(X, Y, v % 2 ? P[2] : P[3]); } } },
      placa(x, y, a, s) { s *= 1.3; buraco(x, y, 4.2 * u * s, (X, Y, d, i, j, b) => put(X, Y, b < 1.1 ? (i + j < 0 ? P[2] : P[1]) : P[0])); const r = 2.7 * u * s; for (let j = -r * 1.4; j <= r * 1.4; j++) for (let i = -r * 1.4; i <= r * 1.4; i++) { const d = Math.hypot(i, j) / r, dente = Math.cos(Math.atan2(j, i) * 6) > 0; if (d < 0.36) continue; if (d <= 0.92 || (d <= 1.3 && dente)) put(x + i, y + j, d < 0.55 ? P[1] : i + j < 0 ? P[3] : P[2]); } if (est > 1) rachar(x, y, a + Math.PI + 0.6, 6 * u * s, (X, Y) => { put(X, Y, P[0]); put(X + 1, Y + 1, P[2]); }); for (const e of [-1, 1]) bloco(x + Math.cos(a + e) * 5.4 * u * s, y + Math.sin(a + e) * 5.4 * u * s, 1.4 * u, P[1]); },
      amasso(x, y, a, s) { buraco(x, y, 4 * u * s, (X, Y, d, i, j, b) => { const l = i + j; put(X, Y, b < 1.1 ? (l < 0 ? P[0] : P[3]) : l < -u ? P[0] : l > 2 * u ? P[2] : P[1], 225); }); for (let v = 0; v < est; v++) { const X = x + (rn() - 0.5) * 5 * u, l = (4 + rn() * 7) * u; for (let b = 0; b < l; b++) { put(X, y + u + b, P[0]); if (u > 1 || b > l - 2) put(X + 1, y + u + b, b === 2 ? P[2] : P[0]); } } viva(x, y); },
      trinca(x, y, a, s) { const m = 3 + est; for (let i = 0; i < m; i++) rachar(x, y, i / m * 6.283 + rn() * 0.5, (4 + rn() * 5) * u * s, (X, Y) => { put(X, Y, P[3]); put(X + 1, Y + 1, P[0], 200); }, 0.04); for (const r of [2.4, 4.6]) for (let b = 0; b < 6.283; b += 0.16 / u) if (h3(Math.round(b * 1.3), r * 10, sd + x) > 0.42) put(x + Math.cos(b) * r * u * s, y + Math.sin(b) * r * u * s, P[2], 230); if (est === 3) buraco(x, y, 1.6 * u, (X, Y) => put(X, Y, P[0])); viva(x, y); },
      casca(x, y, a, s) { buraco(x, y, 3.6 * u * s, (X, Y, d, i, j, b) => put(X, Y, b < 1.1 ? P[2] : b < 2 && i + j < 0 ? P[1] : P[0])); for (const e of [-0.8, 0.9]) rachar(x, y, a + Math.PI + e, 7 * u * s, (X, Y) => { put(X, Y, P[0]); put(X + 1, Y, P[3], 200); }, 0.07); },
      pedra(x, y, a, s) { buraco(x + Math.cos(a) * 1.6 * u, y + Math.sin(a) * 1.6 * u, 3.4 * u * s, (X, Y, d, i, j, b) => put(X, Y, b < 1 ? (i + j > 0 ? P[2] : P[1]) : i + j < 0 ? P[0] : P[1])); rachar(x, y, a + Math.PI, 8.5 * u * s, (X, Y, v, nv) => { bloco(X, Y, (nv ? 1 : 1.8 - v) * u, P[0]); put(X + u, Y + u, P[2]); }, 0.1); },
      faceta(x, y, a, s) { for (let v = 0; v < 2 + est; v++) { const X = x + (rn() - 0.5) * 6 * u, Y = y + (rn() - 0.5) * 6 * u, r = (1.8 + rn() * 1.8) * u * s; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const m = Math.abs(i) * 1.3 + Math.abs(j); if (m > r) continue; put(X + i, Y + j, m > r - 1 ? P[0] : i < 0 ? (j < 0 ? P[3] : P[2]) : P[1]); } } rachar(x, y, a + Math.PI, 7 * u * s, (X, Y) => { put(X, Y, P[0]); put(X + 1, Y, P[3]); }); viva(x, y); },
      galho(x, y, a, s) { rachar(x + Math.cos(a) * 5 * u, y + Math.sin(a) * 5 * u, a + Math.PI, 9 * u * s, (X, Y, v, nv) => { bloco(X, Y, (nv ? 1 : 2 - v) * u, P[nv ? 1 : 0]); put(X - 1, Y - 1, P[2]); }, 0.16); const F = [[200, 150, 60], [168, 104, 40], [120, 70, 32], [104, 140, 58]]; for (let v = 0; v < 1 + est * 1.5; v++) { const X = x + (rn() - 0.5) * 9 * u, Y = y + (rn() - 0.5) * 9 * u, c = F[Math.floor(rn() * 4)]; for (let j = -u; j <= u; j++) for (let i = -1.8 * u; i <= 1.8 * u; i++) if (Math.abs(i) / 1.8 + Math.abs(j) <= u) put(X + i, Y + j + i * 0.4, Math.abs(j) < 0.5 ? P[0] : c); } },
      fungo(x, y, a, s) { buraco(x, y, 4 * u * s, (X, Y, d, i, j, b) => { if (b < 1.4 && rn() < 0.4) return; put(X, Y, h3(X >> 1, Y >> 1, sd) > 0.62 ? P[2] : h3(X, Y, sd) > 0.4 ? P[1] : P[0], 235); }); for (let v = 0; v < est; v++) { const X = x + (rn() - 0.5) * 5 * u, Y = y + (rn() - 0.5) * 4 * u, r = 1.9 * u; for (let j = -r; j <= 0; j++) for (let i = -r; i <= r; i++) if (Math.hypot(i, j * 1.2) <= r) put(X + i, Y + j, h3(X + i, j, 3) > 0.8 ? P[2] : P[3]); for (let j = 1; j <= 1.6 * u; j++) for (let i = -0.5 * u; i <= 0.5 * u; i++) put(X + i, Y + j, P[2]); } viva(x, y); },
      desfaz(x, y, a, s) { const X0 = x + Math.cos(a) * 3 * u, Y0 = y + Math.sin(a) * 3 * u, r = 7 * u * s; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j) / r; if (d > 1) continue; const v = 1 - d + (h3((X0 + i) >> 1, (Y0 + j) >> 1, sd) - 0.5) * 0.5, X = Math.round(X0 + i), Y = Math.round(Y0 + j); if (v < (BAY[(Y & 3) * 4 + (X & 3)] + 0.5) / 16) continue; put(X, Y, v > 0.75 ? P[0] : v > 0.45 ? P[1] : P[2], k === 'ecto' ? 170 : 250); } for (let v = 0; v < 6 * est; v++) { const X = x + (rn() - 0.5) * 12 * u, Y = y + rn() * 8 * u; put(X, Y, P[rn() < 0.4 ? 3 : 2]); } viva(x, y); viva(x + 2 * u, y + 2 * u); },
      borrao(x, y, a, s) { const c = [P[1], P[2], P[3], P[0]][Math.floor(rn() * 4)], L = (6 + rn() * 5) * u * s, w = 1.7 * u * s, b = a + 1.5 + (rn() - 0.5) * 0.6; for (let e = -w; e <= w; e++) { const l = L * (0.6 + rn() * 0.5); for (let i = -l * 0.5; i < l; i++) if (i < l * 0.6 || rn() < 0.55) put(x + Math.cos(b) * i - Math.sin(b) * e, y + Math.sin(b) * i + Math.cos(b) * e, c, 245); } buraco(x, y, 2.6 * u * s, (X, Y) => put(X, Y, c)); for (let v = 0; v < est; v++) { const X = x + (rn() - 0.5) * 4 * u, l = (3 + rn() * 7) * u; for (let i = 0; i < l; i++) put(X, y + i, c); } put(x - u, y - u, [255, 255, 255]); },
      rasgo(x, y, a, s) { const b = a + Math.PI, L = 8 * u * Math.min(1.05, s); for (let i = -4 * u; i < L; i++) { const m = (1 - (i + 4 * u) / (L + 4 * u)) * 2.5 * u * Math.min(1.1, s) + 0.5; for (let e = -m - 2.2 * u; e <= m + 2.2 * u; e += 0.5) { const z = (h3(Math.round(i / 1.6), e < 0 ? 1 : 2, sd + x) - 0.5) * 2 * u, d = Math.abs(e) - m - z; if (d > 1.6 * u) continue; put(x + Math.cos(b) * i - Math.sin(b) * e, y + Math.sin(b) * i + Math.cos(b) * e, d > 0.6 * u ? P[2] : d > -0.4 * u ? P[1] : P[0]); } } },
      espaco(x, y, a, s) { buraco(x, y, 4.6 * u * s, (X, Y, d, i, j, b) => put(X, Y, b < 1.2 ? P[2] : h3(X, Y, sd) > 0.93 ? P[3] : h3(X >> 2, Y >> 2, sd) > 0.6 ? P[1] : P[0])); viva(x - u, y); viva(x + 2 * u, y + u); viva(x, y - 2 * u); },
      furo(x, y, a, s) { for (let v = 0; v < 1 + est; v++) { const X = x + (v ? (rn() - 0.5) * 8 * u : 0), Y = y + (v ? (rn() - 0.5) * 8 * u : 0); buraco(X, Y, (v ? 1.8 : 2.8) * u * s, (p, w, d, i, j, b) => put(p, w, b < 1 ? (i + j > 0 ? P[3] : P[2]) : P[0])); viva(X, Y); } },
      falha(x, y, a, s) { for (let v = 0; v < 2 + est * 2; v++) { const w = (3 + rn() * 8) * u * s, hh = Math.max(1, Math.round((0.6 + rn() * 1.3) * u)), X = x + (rn() - 0.6) * 7 * u, Y = y + (rn() - 0.5) * 8 * u, c = P[Math.floor(rn() * 4)]; for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) put(X + i, Y + j, c); viva(X, Y); } },
    };
    for (const [a, r, s, i] of lugares(est, sd)) { if (jeito === 'placa' && (i === 4 || i === 6 || i === 7)) continue; q = sd * 977 + i * 131 + 11; J[jeito](R + Math.cos(a) * R * r, R + Math.sin(a) * R * r, a, s); }
    g.putImageData(im, 0, 0); const o = { cv, vivos, viv, P, n }; GUARDA.set(ch, o); return o;
  }
  /* O que se mexe por cima do ferimento: poucos pontos, no quadro `t` (segundos). pt(x, y, cor, alfa, tamanho) em pontos do desenho. */
  function mexe(o, est, t, sd, pt) {
    const V = o.vivos, n = Math.min(V.length, est * 4), u = Math.max(1, o.n / 46), cor = c => `rgb(${c.join()})`, fr = Math.floor(t * 9); if (!n) return;
    for (let i = 0; i < n; i++) {
      const v = V[Math.floor(i * V.length / n)], h = h3(i, 4, sd), f = (t * (0.35 + h * 0.3) + h * 9) % 1, w = Math.max(1, Math.round(u));
      switch (o.viv) {
        case 'brilho': case 'estrela': if (f < 0.25) { pt(v[0], v[1], '#fff', 1, w); if (f > 0.07 && f < 0.18) for (const [a, b] of [[w, 0], [-w, 0], [0, w], [0, -w]]) pt(v[0] + a, v[1] + b, cor(o.P[2]), 0.9, w); } break;
        case 'brasa': pt(v[0] + Math.sin(f * 6 + h * 9) * u * 1.5, v[1] - f * u * 9, f < 0.4 ? '#fff0a0' : f < 0.7 ? '#ff9a34' : '#c8401c', 1 - f, w); break;
        case 'faisca': if (h3(i, fr, sd) < 0.2) { let X = v[0], Y = v[1]; for (let k = 0; k < 6 * u; k++) { X += (h3(k, fr + i, sd) - 0.5) * 3; Y += (h3(k, fr + i, sd + 1) - 0.5) * 3; pt(X, Y, k % 3 ? '#8fdcff' : '#fff', 1, w); } } break;
        case 'bolha': { const r = Math.sin(f * 3.14); if (f < 0.85) { pt(v[0], v[1] - f * u * 3, cor(o.P[2]), 1, Math.max(1, Math.round(u * 2 * r))); pt(v[0], v[1] - f * u * 3, cor(o.P[3]), 1, 1); } } break;
        case 'vapor': pt(v[0] + Math.sin(f * 5 + h * 9) * u * 2, v[1] - f * u * 11, f < 0.5 ? '#ffffff' : '#cfd8dc', (1 - f) * 0.65, Math.round(w * (1 + f * 2.4))); break;
        case 'fumaca': pt(v[0] + Math.sin(f * 5 + h * 9) * u * 2.4, v[1] - f * u * 10, f < 0.5 ? cor(o.P[1]) : cor(o.P[2]), (1 - f) * 0.8, Math.round(w * (1 + f * 2.2))); break;
        case 'grao': pt(v[0] + Math.sin(h * 20) * u * 2, v[1] + f * u * 10, cor(o.P[f < 0.5 ? 3 : 2]), 1 - f * 0.7, w); break;
        case 'inseto': { const a = h * 6.28 + Math.sin(t * 2 + h * 9) * 0.8, d = Math.sin(f * 3.14) * 8 * u, X = v[0] + Math.cos(a) * d, Y = v[1] + Math.sin(a) * d; pt(X, Y, '#140a06', 1, w + 1); pt(X + (fr & 1 ? w : -w), Y - w, '#5a3a20', 1, w); } break;
        case 'falha': if (h3(i, Math.floor(t * 6), sd) < 0.35) pt(v[0] + (h3(i, fr, 2) - 0.5) * 8 * u, v[1], ['#00e8e0', '#ff2c9c', '#fff', '#08080c'][i & 3], 1, Math.max(2, Math.round(u * 2))); break;
        default:
      }
    }
  }
  const ESTADOS = ['Inteiro', 'Arranhado', 'Ferido', 'Muito ferido'];
  function previa(k, img, cor, lado) {
    lado = lado || 56; const d = document.createElement('div'); d.className = 'fer-pv'; d.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap';
    for (let e = 0; e < 4; e++) {
      const f = document.createElement('figure'), c = document.createElement('canvas'), l = document.createElement('figcaption'); f.style.cssText = 'margin:0;text-align:center;font-size:12px;line-height:1.3'; c.width = c.height = 96; c.style.cssText = `width:${lado}px;height:${lado}px;display:block;margin:0 auto 3px;image-rendering:pixelated`; l.textContent = ESTADOS[e]; f.append(c, l); d.appendChild(f);
      const g = c.getContext('2d'), pinta = i => { g.clearRect(0, 0, 96, 96); g.save(); g.beginPath(); g.arc(48, 48, 47, 0, 7); g.clip(); g.fillStyle = cor || '#8a7a6a'; g.fillRect(0, 0, 96, 96); if (i) { const z = Math.max(96 / i.naturalWidth, 96 / i.naturalHeight); g.drawImage(i, 48 - i.naturalWidth * z / 2, 48 - i.naturalHeight * z / 2, i.naturalWidth * z, i.naturalHeight * z); } else { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(36, 22, 24, 24); g.fillRect(24, 54, 48, 42); } const a = e ? arte(k, e, 48, 5) : null; g.imageSmoothingEnabled = false; if (a) g.drawImage(a.cv, 0, 0, 96, 96); g.restore(); };
      pinta(null); if (img) { const i = new Image(); i.onload = () => pinta(i); i.src = img; }
    }
    return d;
  }
  const API = { LISTA, PRONTOS, ESTADOS, ok, de, limpo, sugere, arte, mexe, previa };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else { root.TC = root.TC || {}; root.TC.ferimentos = API; }
})(typeof window !== 'undefined' ? window : globalThis);
