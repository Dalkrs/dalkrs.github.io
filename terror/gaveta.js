/* Fita Preta · revistar de perto (lote 447): a gaveta, o armário, a caixa ou o lençol aberto na tela, em pixel, com a
   bagunça por cima do que houver. Só o desenho e o arrastar; quem decide o que há dentro é o mestre (ver tc/terror.js, ABRE).
   TC_GAVETA.palco({ tipo, epoca, seed, itens, luz, aoPegar, aoCair, aoRevirar })  →  { el, itens(lista), revirar() }
   TC_GAVETA.icone(item, epoca)  →  um canvas pequeno, para a ficha */
(() => {
  'use strict';
  const T = window.TC.terror, W = 300, H = 170;
  const novo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const tom = (c, f) => { const n = parseInt(c.slice(1), 16); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, '0')).join(''); };
  // pinta num canvas e, no fim, põe o contorno escuro e um grão leve
  function peca(w, h, fn, seed) {
    const cv = novo(w + 2, h + 2), g = cv.getContext('2d'), r = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(Math.round(x) + 1, Math.round(y) + 1, Math.round(a), Math.round(b)); }, R = T.sorte(seed || 7);
    fn(r, R, (x, y, rx, ry, c) => { for (let j = -ry; j <= ry; j++) { const k = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry + 0.01))); r(x - k, y + j, k * 2 + 1, 1, c); } });
    const im = g.getImageData(0, 0, w + 2, h + 2), d = im.data, o = new Uint8ClampedArray(d), A = (x, y) => (x < 0 || y < 0 || x > w + 1 || y > h + 1 ? 0 : d[(y * (w + 2) + x) * 4 + 3]);
    for (let y = 0; y < h + 2; y++) for (let x = 0; x < w + 2; x++) { const i = (y * (w + 2) + x) * 4; if (d[i + 3]) { const n = (R() - 0.5) * 13; for (let c = 0; c < 3; c++) o[i + c] = d[i + c] + n; } else if (A(x - 1, y) || A(x + 1, y) || A(x, y - 1) || A(x, y + 1)) { o[i] = 11; o[i + 1] = 9; o[i + 2] = 8; o[i + 3] = 255; } }
    im.data.set(o); g.putImageData(im, 0, 0); return cv;
  }
  const linhas = (r, R, x, y, w, n, c) => { for (let i = 0; i < n; i++) r(x, y + i * 4, w - R.int(0, Math.max(1, w * 0.4 | 0)), 1, c); };
  /* ---------------- a bagunça ---------------- */
  const B = {
    papel: [40, 50, (r, R) => { r(0, 0, 40, 50, '#c9c3a8'); r(34, 0, 6, 6, '#a49d82'); r(0, 47, 40, 3, '#aaa388'); r(5, 5, 20, 2, '#5b564a'); linhas(r, R, 5, 12, 30, 8, '#8b8571'); if (R() < 0.35) { r(20, 26, 13, 11, '#7c2a22'); r(23, 24, 6, 15, '#8d3329'); } }],
    recibo: [20, 44, (r, R) => { r(0, 0, 20, 44, '#d4d0bf'); linhas(r, R, 3, 5, 14, 8, '#77736a'); r(3, 39, 14, 2, '#3f3c37'); }],
    foto: [34, 38, (r, R, e) => { r(0, 0, 34, 38, '#cfccbd'); r(3, 3, 28, 26, '#29302f'); r(3, 20, 28, 9, '#1b201f'); const n = R.int(1, 3); for (let i = 0; i < n; i++) { const x = 9 + i * 8; e(x, 14, 3, 3, '#8d8672'); r(x - 4, 18, 9, 11, '#474c47'); } if (R() < 0.5) { r(6, 12, 8, 1, '#0c0d0d'); r(7, 14, 7, 1, '#0c0d0d'); r(6, 16, 8, 1, '#0c0d0d'); } }],
    caderno: [42, 52, (r, R) => { const c = R.um(['#4d2a26', '#2d3a44', '#3d4330', '#51452c']); r(0, 0, 42, 52, c); r(0, 0, 6, 52, tom(c, 0.65)); r(39, 2, 3, 48, '#bdb79d'); r(13, 9, 21, 11, '#b8b29a'); r(16, 13, 13, 1, '#57534a'); r(16, 16, 9, 1, '#57534a'); }],
    caneta: [40, 5, (r, R) => { const c = R.um(['#24324f', '#6b2620', '#1f2222']); r(0, 1, 33, 3, c); r(33, 1, 5, 3, '#9c9b90'); r(38, 2, 2, 1, '#0f1010'); r(3, 0, 11, 1, '#9c9b90'); }],
    frasco: [18, 34, (r, R) => { r(2, 0, 14, 7, '#cfccc0'); r(2, 5, 14, 2, '#a5a297'); r(0, 7, 18, 27, '#97592a'); r(2, 8, 3, 25, '#c17c42'); r(0, 14, 18, 13, '#c9c6b6'); linhas(r, R, 3, 17, 12, 2, '#5f5c54'); }],
    garrafa: [18, 52, (r) => { r(6, 0, 6, 5, '#7d2a22'); r(6, 5, 6, 14, '#304a38'); r(1, 19, 16, 33, '#304a38'); r(3, 20, 3, 30, '#5a7a61'); r(1, 28, 16, 13, '#b3ab8b'); r(4, 32, 9, 2, '#5b2620'); }],
    pano: [58, 42, (r, R) => { const c = R.um(['#5d5648', '#474f52', '#6a4a42', '#6f6a5c']); for (let y = 0; y < 42; y++) { const a = Math.round(Math.sin(y / 5) * 2 + 2); r(a, y, 54, 1, y % 13 < 2 ? tom(c, 0.75) : c); } for (let i = 0; i < 6; i++) { const x = R.int(5, 48); r(x, R.int(0, 12), 2, R.int(12, 28), tom(c, i % 2 ? 0.7 : 1.22)); } }],
    k7: [42, 27, (r) => { r(0, 0, 42, 27, '#23272a'); r(3, 3, 36, 15, '#b7a97f'); r(3, 3, 36, 4, '#8d3227'); r(8, 9, 26, 7, '#15181a'); r(11, 10, 5, 5, '#c9c5b4'); r(26, 10, 5, 5, '#c9c5b4'); r(9, 21, 24, 6, '#171a1c'); }],
    vhs: [58, 34, (r) => { r(0, 0, 58, 34, '#1a1d1f'); r(6, 5, 46, 17, '#c0bba4'); r(9, 8, 28, 2, '#57534a'); r(9, 13, 20, 2, '#57534a'); r(6, 25, 13, 6, '#2f3538'); r(39, 25, 13, 6, '#2f3538'); r(0, 0, 58, 2, '#33393c'); }],
    celular: [23, 44, (r) => { r(0, 0, 23, 44, '#17191b'); r(2, 3, 19, 37, '#0a0d10'); r(4, 6, 8, 1, '#31404a'); r(5, 12, 13, 1, '#4d5d66'); r(8, 15, 7, 25, '#101519'); r(3, 28, 14, 1, '#4d5d66'); r(12, 20, 7, 12, '#1d272d'); }],
    oculos: [40, 17, (r, R, e) => { e(9, 9, 9, 7, '#2a2522'); e(9, 9, 6, 5, '#69787a'); e(30, 9, 9, 7, '#2a2522'); e(30, 9, 6, 5, '#69787a'); r(17, 7, 5, 2, '#2a2522'); r(6, 6, 3, 2, '#a9b6b4'); r(27, 7, 8, 1, '#d5dcd8'); r(29, 9, 1, 5, '#d5dcd8'); }],
    relogio: [16, 44, (r, R, e) => { r(4, 0, 8, 44, '#3f2d22'); e(8, 22, 8, 8, '#9d8a55'); e(8, 22, 6, 6, '#cfc9b2'); r(8, 17, 1, 6, '#171412'); r(8, 22, 4, 1, '#171412'); r(7, 4, 2, 2, '#1d1511'); r(7, 36, 2, 2, '#1d1511'); }],
    lata: [22, 32, (r, R) => { const c = R.um(['#7c342b', '#3f5560', '#79683a']); r(0, 0, 22, 32, c); r(0, 0, 22, 3, '#a6a69c'); r(0, 29, 22, 3, '#7f8078'); r(3, 3, 3, 26, tom(c, 1.4)); r(0, 11, 22, 10, '#c0b998'); r(6, 14, 10, 3, tom(c, 0.8)); }],
    seringa: [46, 9, (r) => { r(0, 1, 3, 7, '#b9bab0'); r(3, 4, 9, 1, '#b9bab0'); r(12, 1, 21, 7, '#a9b9b6'); r(20, 2, 12, 5, '#7c2a22'); r(33, 3, 4, 3, '#d2cfbf'); r(37, 4, 9, 1, '#c9ccc6'); r(12, 1, 1, 7, '#e0e4de'); }],
    camisa: [66, 52, (r, R) => { const c = R.um(['#54606a', '#7a7466', '#5e3a35', '#46503f']); r(12, 0, 42, 52, c); r(0, 3, 14, 23, tom(c, 0.88)); r(52, 3, 14, 23, tom(c, 0.88)); r(26, 0, 14, 5, tom(c, 0.5)); r(32, 5, 1, 45, tom(c, 0.65)); for (let y = 9; y < 48; y += 9) r(31, y, 3, 2, '#b8b29a'); r(17, 8, 2, 40, tom(c, 0.8)); r(46, 14, 2, 34, tom(c, 0.8)); }],
    travesseiro: [72, 44, (r, R) => { r(2, 2, 68, 40, '#aaa690'); r(0, 0, 9, 8, '#aaa690'); r(63, 0, 9, 8, '#aaa690'); r(0, 36, 9, 8, '#aaa690'); r(63, 36, 9, 8, '#aaa690'); r(6, 6, 58, 5, '#c1bda7'); r(9, 34, 54, 4, '#85816e'); if (R() < 0.5) { r(38, 17, 16, 12, '#735343'); r(42, 14, 8, 18, '#735343'); } }],
    lencol: [96, 58, (r, R) => { for (let y = 0; y < 58; y++) r(Math.round(Math.sin(y / 7) * 3 + 3), y, 90, 1, '#9b9884'); for (let i = 0; i < 11; i++) { const x = R.int(8, 86), y = R.int(0, 26); r(x, y, 2, R.int(14, 30), i % 2 ? '#7d7a68' : '#b7b39e'); } }],
    cabo: [46, 34, (r) => { let x = 3, y = 6; for (let i = 0; i < 108; i++) { x = 23 + Math.cos(i / 8) * (20 - i / 11); y = 16 + Math.sin(i / 8) * (14 - i / 13); r(x, y, 3, 3, i % 9 < 2 ? '#3f474a' : '#1d2224'); } r(39, 14, 7, 6, '#9c9b90'); }],
    disco: [34, 34, (r, R, e) => { e(17, 17, 16, 16, '#7e8b90'); e(17, 17, 13, 13, '#96a5a8'); r(9, 6, 5, 9, '#c1cccb'); r(20, 19, 6, 8, '#6d7a86'); e(17, 17, 5, 5, '#d0d2c8'); e(17, 17, 2, 2, '#15181a'); }],
    chave_inglesa: [54, 15, (r) => { r(10, 5, 34, 5, '#7f858a'); r(10, 5, 34, 1, '#a9afb1'); r(0, 1, 13, 13, '#7f858a'); r(0, 5, 7, 5, '#000'); r(41, 1, 13, 13, '#73797d'); r(46, 5, 5, 5, '#15181a'); }],
    prato: [44, 44, (r, R, e) => { e(22, 22, 21, 21, '#b9b7a8'); e(22, 22, 15, 15, '#a3a192'); e(22, 23, 13, 12, '#adab9c'); r(16, 18, 9, 6, '#5a4430'); r(21, 23, 6, 4, '#463324'); }],
    placa: [38, 30, (r, R) => { r(0, 0, 38, 30, '#1f3a30'); for (let i = 0; i < 7; i++) r(R.int(2, 28), R.int(2, 24), R.int(3, 8), R.int(2, 5), R.um(['#15181a', '#a39a5c', '#6f7a7c'])); r(0, 26, 38, 4, '#a39a5c'); }],
    luva: [34, 46, (r) => { const c = '#6f8a86'; r(5, 16, 23, 30, c); r(5, 2, 5, 16, c); r(11, 0, 5, 18, c); r(17, 1, 5, 17, c); r(23, 5, 5, 13, c); r(28, 19, 6, 12, c); r(5, 41, 23, 5, '#556e6a'); r(12, 20, 2, 16, '#8ba6a1'); }],
    caixinha: [46, 32, (r, R) => { const c = R.um(['#7b6846', '#5d5a52', '#6a4038']); r(0, 0, 46, 32, c); r(0, 0, 46, 6, tom(c, 1.25)); r(20, 0, 6, 32, tom(c, 1.4)); r(5, 12, 12, 9, '#bcb69c'); }],
    tela: [48, 36, (r) => { r(0, 0, 48, 36, '#222a2d'); r(3, 3, 42, 28, '#07110f'); r(6, 7, 20, 1, '#2c6b5a'); r(6, 11, 27, 1, '#2c6b5a'); r(6, 15, 14, 1, '#2c6b5a'); r(28, 3, 1, 28, '#4b5a5d'); r(20, 16, 22, 1, '#4b5a5d'); r(22, 32, 4, 2, '#6d2b22'); }] };
  const DE = {
    fita: { gaveta: ['papel', 'papel', 'foto', 'caderno', 'caneta', 'k7', 'oculos', 'relogio', 'recibo', 'vhs'], metal: ['papel', 'papel', 'caderno', 'recibo', 'seringa', 'frasco', 'luva', 'foto'], prateleira: ['frasco', 'frasco', 'garrafa', 'lata', 'caderno', 'caixinha', 'pano', 'vhs'], frio: ['garrafa', 'lata', 'lata', 'prato', 'pano', 'caixinha'], caixa: ['vhs', 'k7', 'pano', 'papel', 'caderno', 'lata', 'foto', 'camisa', 'cabo'], pano: ['lencol', 'travesseiro', 'pano', 'camisa', 'papel'] },
    hoje: { gaveta: ['papel', 'papel', 'caderno', 'caneta', 'celular', 'cabo', 'oculos', 'recibo', 'foto', 'disco'], metal: ['papel', 'recibo', 'seringa', 'frasco', 'luva', 'caderno', 'cabo'], prateleira: ['frasco', 'garrafa', 'lata', 'caixinha', 'caixinha', 'pano', 'caderno'], frio: ['garrafa', 'lata', 'lata', 'prato', 'pano', 'caixinha'], caixa: ['cabo', 'disco', 'pano', 'papel', 'camisa', 'celular', 'caixinha', 'chave_inglesa'], pano: ['lencol', 'travesseiro', 'pano', 'camisa', 'celular'] },
    futuro: { gaveta: ['tela', 'placa', 'cabo', 'luva', 'caneta', 'disco', 'recibo', 'foto'], metal: ['placa', 'cabo', 'tela', 'chave_inglesa', 'luva', 'seringa', 'frasco'], prateleira: ['caixinha', 'frasco', 'lata', 'tela', 'pano', 'luva'], frio: ['lata', 'lata', 'garrafa', 'caixinha', 'pano'], caixa: ['placa', 'cabo', 'chave_inglesa', 'luva', 'pano', 'tela', 'caixinha'], pano: ['lencol', 'travesseiro', 'pano', 'camisa', 'luva', 'tela'] } };
  /* ---------------- o que se acha ---------------- */
  const armaDe = (ep, k) => T.ARMAS[ep].concat(T.ARMAS.fita, T.ARMAS.hoje, T.ARMAS.futuro).find(a => a.k === k) || T.ARMAS[ep][0];
  const I = {
    mun: (ep, it) => { const v = armaDe(ep, it.k).v; if (v === 'celula') return peca(34, 34, r => { for (const x of [0, 18]) { r(x + 4, 0, 8, 4, '#59656a'); r(x, 4, 16, 30, '#1b2529'); r(x + 3, 8, 10, 22, '#6fd3e0'); r(x + 3, 8, 3, 22, '#b5ecf2'); r(x + 3, 15, 10, 1, '#1b2529'); r(x + 3, 22, 10, 1, '#1b2529'); } });
      const cor = v === 'cartuchos' ? '#8d2f25' : v === 'tambor' ? '#6a5a34' : '#3c4a44'; return peca(50, 36, r => { for (let i = 0; i < 6; i++) if (v === 'cartuchos') { r(3 + i * 8, 0, 6, 12, '#9a261d'); r(3 + i * 8, 0, 2, 12, '#c8503f'); } else { r(4 + i * 7.6, 2, 4, 10, '#c79a45'); r(5 + i * 7.6, 0, 2, 3, '#a8603a'); r(4 + i * 7.6, 3, 1, 9, '#e6c987'); } r(0, 11, 50, 25, cor); r(0, 11, 50, 3, tom(cor, 1.35)); r(0, 32, 50, 4, tom(cor, 0.7)); r(6, 17, 38, 12, '#c9c3a8'); r(9, 20, 18, 2, '#3b3832'); r(9, 24, 12, 2, '#3b3832'); r(33, 19, 7, 8, v === 'cartuchos' ? '#8d2f25' : '#c79a45'); }); },
    pilhas: () => peca(42, 26, r => { for (const y of [0, 14]) { r(2, y + 1, 34, 10, '#1f2325'); r(2, y + 1, 12, 10, '#b07a34'); r(36, y + 4, 4, 4, '#b9bab0'); r(0, y + 2, 2, 8, '#8d8f86'); r(2, y + 2, 34, 2, '#60676a'); r(19, y + 5, 5, 1, '#cfccbd'); r(27, y + 5, 5, 1, '#cfccbd'); r(29, y + 3, 1, 5, '#cfccbd'); } }),
    curativo: () => peca(36, 32, (r, R, e) => { e(15, 15, 15, 15, '#cfccbd'); e(15, 15, 11, 11, '#b5b19f'); e(15, 15, 8, 8, '#cbc7b6'); e(15, 15, 4, 4, '#57534a'); r(20, 22, 16, 8, '#c3bfad'); r(20, 25, 16, 1, '#a09c8a'); }),
    kit: () => peca(56, 42, r => { r(20, 0, 16, 7, '#26392e'); r(23, 3, 10, 4, '#0d1210'); r(0, 6, 56, 36, '#2f6b4a'); r(0, 6, 56, 4, '#4f8f6a'); r(0, 24, 56, 2, '#1c452f'); r(0, 38, 56, 4, '#214f36'); r(23, 12, 10, 22, '#d8d5c6'); r(17, 18, 22, 10, '#d8d5c6'); r(8, 22, 5, 6, '#a9a998'); r(43, 22, 5, 6, '#a9a998'); }),
    arma: (ep, it) => { const v = armaDe(ep, it.k); if (/esp|rifle|magn/.test(v.k)) return peca(96, 22, r => { r(30, 3, 66, 4, '#4a5053'); r(30, 8, 50, 4, '#33383a'); r(24, 3, 14, 12, '#2a2f31'); r(0, 6, 26, 11, '#6a4327'); r(0, 6, 26, 2, '#8d5d39'); r(50, 11, 22, 5, '#6a4327'); r(27, 14, 7, 6, '#33383a'); }); if (v.v === 'tambor') return peca(58, 40, r => { r(20, 6, 38, 7, '#4f5659'); r(20, 6, 38, 2, '#7a8285'); r(54, 3, 3, 3, '#33383a'); r(14, 5, 15, 13, '#3d4346'); r(16, 7, 2, 9, '#5f6669'); r(21, 7, 2, 9, '#5f6669'); r(8, 7, 7, 11, '#4f5659'); r(4, 16, 13, 24, '#5e3a22'); r(6, 18, 3, 19, '#87572f'); r(18, 18, 9, 8, '#33383a'); r(20, 18, 5, 6, '#000'); });
      return peca(56, 40, r => { const e = v.v === 'celula'; r(0, 4, 56, 12, e ? '#3c4a4f' : '#363c3f'); r(0, 4, 56, 2, '#6a7376'); for (let i = 0; i < 5; i++) r(5 + i * 3, 7, 1, 6, '#1c2021'); r(4, 16, 15, 24, '#25292b'); r(7, 20, 9, 15, '#33393b'); r(19, 16, 11, 9, '#25292b'); r(21, 16, 7, 6, '#000'); if (e) { r(28, 7, 22, 5, '#6fd3e0'); r(33, 7, 1, 5, '#17282c'); r(39, 7, 1, 5, '#17282c'); r(45, 7, 1, 5, '#17282c'); } }); },
    pista: () => peca(44, 30, r => { r(0, 0, 44, 30, '#c0b48c'); for (let i = 0; i < 22; i++) { r(i, Math.round(i * 0.72), 1, 1, '#83784f'); r(43 - i, Math.round(i * 0.72), 1, 1, '#83784f'); } r(18, 11, 8, 8, '#8f1d17'); r(20, 13, 3, 3, '#c4483d'); }),
    objeto: (ep, it) => peca(32, 26, (r, R) => { const c = R.um(['#8a7a45', '#6d7478', '#7a4a3c']); r(0, 4, 32, 22, c); r(0, 4, 32, 6, tom(c, 1.3)); r(0, 10, 32, 1, tom(c, 0.5)); r(13, 8, 6, 6, '#cfc48e'); r(15, 11, 2, 3, '#1a1712'); r(4, 13, 6, 8, tom(c, 0.8)); }, hash(it.txt || 'o')),
    susto: () => peca(...B.foto, 11) };
  const icone = (it, ep) => { const c = (I[it.t] || I.objeto)(ep, it); c.className = 'ic'; return c; };

  /* ---------------- o fundo ---------------- */
  function fundo(tipo, ep, seed) {
    const cv = novo(W, H), g = cv.getContext('2d'), R = T.sorte(seed), r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const frio = ep === 'futuro', cx = (cor, veio) => { r(0, 0, W, H, tom(cor, 0.42)); r(6, 5, W - 12, H - 22, cor); r(6, 5, W - 12, 2, tom(cor, 1.35)); r(14, 13, W - 28, H - 38, tom(cor, 0.5)); r(14, 13, W - 28, 7, tom(cor, 0.26)); r(14, 13, 5, H - 38, tom(cor, 0.34)); for (let i = 0; i < 70; i++) { const y = R.int(21, H - 28); if (veio) r(R.int(20, W - 70), y, R.int(14, 52), 1, tom(cor, R() < 0.5 ? 0.42 : 0.58)); else r(R.int(20, W - 26), y, R.int(1, 5), 1, tom(cor, 0.62)); } r(0, H - 17, W, 17, tom(cor, 0.82)); r(0, H - 17, W, 2, tom(cor, 1.5)); };
    if (tipo === 'gaveta') { cx(frio ? '#46545a' : '#6d482c', !frio); r(W / 2 - 24, H - 11, 48, 6, '#8d7a49'); r(W / 2 - 24, H - 11, 48, 2, '#c2ad6f'); }
    else if (tipo === 'metal') { cx(frio ? '#3d4a4f' : '#666d6b', false); r(W / 2 - 34, H - 12, 68, 7, '#2a2f30'); r(W / 2 - 34, H - 12, 68, 2, '#8f9693'); for (let i = 0; i < 9; i++) r(R.int(18, W - 40), R.int(22, H - 32), R.int(5, 16), R.int(3, 7), '#4b3a2b'); }
    else if (tipo === 'prateleira' || tipo === 'frio') { const c = tipo === 'frio' ? '#8d9a94' : frio ? '#46545a' : '#5a3b25'; r(0, 0, W, H, tom(c, 0.5)); r(9, 7, W - 18, H - 14, tom(c, 0.3)); if (tipo === 'frio') { r(9, 7, W - 18, 26, '#4e5c50'); r(W / 2 - 18, 9, 36, 5, '#d8dfae'); for (let i = 0; i < 9; i++) r(R.int(14, W - 30), R.int(60, H - 20), R.int(5, 14), R.int(2, 6), '#3d2a1f'); } for (const y of [H * 0.52, H - 12]) { r(9, y, W - 18, 6, c); r(9, y, W - 18, 2, tom(c, 1.4)); r(9, y + 6, W - 18, 5, tom(c, 0.2)); } r(0, 0, 9, H, tom(c, 0.8)); r(W - 9, 0, 9, H, tom(c, 0.65)); }
    else if (tipo === 'caixa') { const c = frio ? '#4c5a5e' : '#7d6340'; r(0, 0, W, H, '#17150f'); r(0, 0, W, 14, tom(c, 1.05)); r(0, H - 14, W, 14, tom(c, 0.85)); r(0, 0, 14, H, tom(c, 0.75)); r(W - 14, 0, 14, H, tom(c, 0.7)); r(14, 14, W - 28, H - 28, tom(c, 0.4)); r(14, 14, W - 28, 9, tom(c, 0.24)); for (let i = 0; i < 40; i++) r(R.int(16, W - 30), R.int(24, H - 18), R.int(3, 11), 1, tom(c, 0.5)); r(W / 2 - 14, 0, 28, 14, '#a7946b'); r(W / 2 - 14, H - 14, 28, 14, '#94825c'); }
    else { r(0, 0, W, H, '#5d594c'); for (let i = 0; i < 26; i++) { const y = R.int(0, H); for (let x = 0; x < W; x += 6) r(x, y + Math.sin((x + i * 31) / 23) * 5, 6, 2, i % 2 ? '#4c493e' : '#6c685a'); } r(W * 0.5, 62, 50, 34, '#4a3126'); r(W * 0.5 + 8, 54, 30, 50, '#4a3126'); }
    return cv;
  }

  /* ---------------- o palco ---------------- */
  function palco(o) {
    const R = T.sorte(hash(o.seed)), el = document.createElement('div'), pegos = new Set(); el.className = 'gav'; const f = fundo(o.tipo, o.epoca, hash(o.seed)); f.className = 'gf'; el.append(f);
    const camI = document.createElement('div'), camB = document.createElement('div'), luz = document.createElement('div'); camI.className = 'gi'; camB.className = 'gb'; luz.className = 'gl'; el.append(camI, camB, luz);
    const pct = (e, x, y, cv, a) => { e.style.left = x / W * 100 + '%'; e.style.top = y / H * 100 + '%'; e.style.width = cv.width / W * 100 + '%'; e.style.setProperty('--a', (a || 0) + 'deg'); };
    const prat = o.tipo === 'prateleira' || o.tipo === 'frio', lugar = (cv, i) => { const x = 18 + R() * (W - 40 - cv.width); if (prat) return [x, (i % 2 ? H * 0.52 : H - 12) - cv.height + 1]; return [x, 20 + R() * Math.max(4, H - 48 - cv.height)]; };
    // até 3 lugares onde pode haver algo: sempre cobertos, haja ou não haja
    const ninhos = [0, 1, 2].map(i => { const x = 34 + i * 82 + R() * 34; return prat ? [x, i % 2 ? H * 0.52 : H - 12] : [x, 40 + R() * 62]; }); const sorteio = R.mist([0, 1, 2]);
    const tem = [], DEP = DE[o.epoca] || DE.fita, L = DEP[o.tipo] || DEP.gaveta; let z = 1;
    const mira = (x, y) => { luz.style.setProperty('--x', x + '%'); luz.style.setProperty('--y', y + '%'); };
    const foca = e => { const a = el.getBoundingClientRect(), b = e.getBoundingClientRect(); mira((b.left + b.width / 2 - a.left) / a.width * 100, (b.top + b.height / 2 - a.top) / a.height * 100); };
    function longe(e) { const lado = R() < 0.5; e.classList.add('voa'); e.style.left = (lado ? -14 - R() * 6 : 90 + R() * 8) + '%'; e.style.top = R() * 70 + '%'; e.style.setProperty('--a', Math.round((R() - 0.5) * 140) + 'deg'); e.dataset.fora = '1'; }
    function bagunca(k, x, y, seed) {
      const cv = peca(...B[k], seed), e = document.createElement('button'); e.type = 'button'; e.className = 'gp'; e.setAttribute('aria-label', 'Tirar da frente'); e.append(cv); const a = prat && !/pano|caderno|vhs/.test(k) ? 0 : Math.round((R() - 0.5) * (o.tipo === 'pano' ? 26 : 70)); pct(e, Math.max(2, Math.min(W - cv.width - 2, x)), y, cv, a); e.style.zIndex = z++; camB.append(e); e.addEventListener('focus', () => { if (e.matches(':focus-visible')) foca(e); });
      let de = null; e.addEventListener('pointerdown', ev => { if (ev.button) return; const b = el.getBoundingClientRect(); de = { x: ev.clientX, y: ev.clientY, l: parseFloat(e.style.left), t: parseFloat(e.style.top), b, foi: false }; e.setPointerCapture(ev.pointerId); e.style.zIndex = ++z; });
      e.addEventListener('pointermove', ev => { if (!de) return; const dx = ev.clientX - de.x, dy = ev.clientY - de.y; if (Math.hypot(dx, dy) > 5) de.foi = true; if (de.foi) { e.style.left = de.l + dx / de.b.width * 100 + '%'; e.style.top = de.t + dy / de.b.height * 100 + '%'; } });
      const sol = () => { const foi = de && de.foi; de = null; e.dataset.arrastou = foi ? '1' : ''; }; e.addEventListener('pointerup', sol); e.addEventListener('pointercancel', sol);
      e.addEventListener('click', () => { if (e.dataset.arrastou === '1') { e.dataset.arrastou = ''; return; } if (e.dataset.fora) return; longe(e); if (R() < 0.2 && o.aoCair) o.aoCair(); }); return e;
    }
    for (let i = 0; i < (o.tipo === 'pano' ? 3 : 5); i++) { const k = R.um(L), cv = B[k], [x, y] = lugar({ width: cv[0], height: cv[1] }, i); bagunca(k, x, y, R.int(1, 1e6)); }
    ninhos.forEach(([x, y], i) => { const grandes = L.filter(k => B[k][0] * B[k][1] > 900), G = grandes.length ? grandes : L; for (let n = 0; n < 2; n++) { const k = R.um(G), w = B[k][0], h = B[k][1]; bagunca(k, x + 24 - w / 2 + (R() - 0.5) * 14 + n * 5, prat ? y - h + 1 : y + 16 - h / 2 + (R() - 0.5) * 12, R.int(1, 1e6)); } void i; });
    function itens(lista) {
      const ids = new Set((lista || []).map(x => x.id)); for (const t of tem.slice()) if (!ids.has(t.id)) { t.el.remove(); tem.splice(tem.indexOf(t), 1); }
      (lista || []).forEach(it => { if (pegos.has(it.id) || tem.some(t => t.id === it.id)) return; const livre = sorteio.find(n => !tem.some(t => t.n === n)); const n = livre == null ? sorteio[0] : livre, [x, y] = ninhos[n], cv = (I[it.t] || I.objeto)(o.epoca, it), e = document.createElement('button'); e.type = 'button'; e.className = 'gt'; e.dataset.item = it.t; e.setAttribute('aria-label', 'Pegar'); e.append(cv); pct(e, Math.max(4, Math.min(W - cv.width - 4, x + 24 - cv.width / 2)), prat ? y - cv.height + 1 : Math.min(H - 24 - cv.height, y + 16 - cv.height / 2), cv, 0); camI.append(e); tem.push({ id: it.id, el: e, n });
        e.addEventListener('focus', () => { if (e.matches(':focus-visible')) foca(e); }); e.addEventListener('click', () => { pegos.add(it.id); e.classList.add('pego'); setTimeout(() => e.remove(), 350); o.aoPegar(it); }); });
    }
    el.addEventListener('pointermove', ev => { const b = el.getBoundingClientRect(); mira((ev.clientX - b.left) / b.width * 100, (ev.clientY - b.top) / b.height * 100); });
    const poeLuz = v => { el.classList.toggle('escuro', !v); }; poeLuz(o.luz); mira(50, 45); itens(o.itens);
    return { el, itens, luz: poeLuz, revirar() { for (const e of camB.children) if (!e.dataset.fora) longe(e); } };
  }
  window.TC_GAVETA = { palco, icone };
})();
