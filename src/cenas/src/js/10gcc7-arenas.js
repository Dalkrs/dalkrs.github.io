/* ---------------------------------------------------------------
   10gcc7. OS MODELOS DE ARENA (lote 581, pedido do Dalmo): 15 famílias de 10 (10gcc7a, b e c). Cada um tem o desenho dele, em pixel, e UMA regra
   que só ele tem (o motor: 10i9x). Os nomes, as frases e os chefes são começo; o mestre troca tudo.
   mod(id, família, nome, a regra numa frase, { t: terreno, cor: a hora, b: [o chefe, tamanho, tema, x, y], f: (A, K) => desenha, p: [passos], pr: [presentes],
     pl: [o chão que anda], ps: ao pisar, fa: [o que a fase 2 e a 3 mudam no mapa], sq })
   Medidas em quadrados: 44 × 34; o grupo entra por baixo, no meio.
   --------------------------------------------------------------- */
const ArenaModelos = (() => {
  const RK = RuinasPx.kit, { TK, r2, ruido, distLinha, TAU } = RK, W = 44, H = 34, L = [], POR = new Map();
  const FAM = [['esgoto', 'Esgotos e subterrâneos', '#7f9a5a'], ['mina', 'Cavernas e minas', '#a8845a'], ['cidade', 'Cidades', '#8a9ab8'], ['castelo', 'Castelos e palácios', '#c89a4a'], ['templo', 'Templos e lugares sagrados', '#e0d090'], ['mata', 'Natureza e mata', '#5aa85a'], ['gelo', 'Gelo e neve', '#8fd8ff'], ['fogo', 'Fogo e lava', '#ff7a2a'], ['mar', 'Água e mar', '#4a90c8'], ['areia', 'Deserto e areia', '#e0b060'], ['ruina', 'Ruínas e Iroma', '#e0484a'], ['ceu', 'Céu e alturas', '#a8c8f0'], ['outro', 'Outros planos', '#b070e0'], ['corpo', 'O boss é o lugar', '#c05a7a'], ['meta', 'Lutas com outro objetivo', '#d8d8d8']];
  // as áreas, curtas: c(írculo), r(etângulo), l(inha), a(nel), s(orteadas), tudo
  const z = { c: (x, y, r) => ['c', x, y, r], r: (x, y, w, h) => ['r', x, y, w, h], l: (a, b, c, d, w) => ['l', a, b, c, d, w], a: (x, y, r0, r1) => ['a', x, y, r0, r1], s: (n, r) => ['s', n, r], t: () => ['t'] };
  // um passo: o nome, as áreas, o efeito, o dano e o resto
  const P = (t, Z, el, dn, ex) => Object.assign({ t, z: Z }, el ? { el } : null, dn ? { dn } : null, ex), vira = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, i / n * TAU));
  // (lote 587) LW, LH: a medida do mapa (os frontes de guerra são maiores)
  function caixa(K, LW, LH) {
    const W = LW || 44, H = LH || 34, MX = W / 2, A = { W, H, K, r: K.r, n: (x, y, s, k) => ruido(x, y, s, K.sd + (k || 0)) };
    A.tudo = (a, b, k, s) => K.chao((x, y) => (b && A.n(x, y, s || 5, 11) > (k || 0.6) ? b : a));
    A.d = (x, y, rx, ry, ch, t) => K.chao((a, b) => (Math.hypot((a - x) / rx, (b - y) / (ry || rx)) < 1 + (t ? (A.n(a, b, 3, 13) - 0.5) * t : 0) ? ch : null));
    A.q = (x, y, w, h, ch, t) => K.chao((a, b) => (a >= x && a < x + w && b >= y && b < y + h && (!t || A.n(a, b, 2.4, 15) < t) ? ch : null));
    A.f = (pts, l, ch, t) => K.chao((a, b) => (distLinha(pts, a, b) < l / 2 + (t ? (A.n(a, b, 2.5, 17) - 0.5) * t : 0) ? ch : null));
    A.an = (x, y, r0, r1, ch) => K.chao((a, b) => { const d = Math.hypot(a - x, b - y); return d >= r0 && d < r1 ? ch : null; });
    A.mix = (ch, em, k, s) => K.chao((a, b) => (em.includes(String.fromCharCode(K.em(a, b))) && A.n(a, b, s || 3, 19) > k ? ch : null));
    A.vz = nuvem => { K.chao(() => 'V'); K.vazio = 1; K.mais.cine = 1; if (nuvem) K.O.unshift(['bg', 0, 0, { w: W, h: H, k: 'nuvens', s: 3, ch: 1 }]); };
    A.furo = (x, y, rx, ry, k, c) => { K.furo(K.torto(x, y, rx, ry || rx, 22), k || 5, c); };
    // o chão de cima é o do mapa (ch): assim ele muda, cai e anda. Quem tem id (o chão que anda) já pôs o chão dele
    const CHD = { madeira: 'w', palco: 'w', marmore: 'D', pedra: 'f', velha: 'E', rocha: 'G' }, DK = (x, y, w, h, c) => { const C0 = c.id ? K.C.slice() : null; K.deck(x, y, w, h, c); if (C0) { K.C.set(C0); return; } const ch = CHD[c.k] || 'w'; K.chaoR(x, y, w, h, (a, b) => (!c.r || ((a - x - w / 2) / (w / 2)) ** 2 + ((b - y - h / 2) / (h / 2)) ** 2 <= 0.98 ? ch : null)); };
    A.il = (x, y, rx, ry, k, zz, id) => DK(x - rx, y - ry, rx * 2, ry * 2, Object.assign({ r: 1, k: k || 'rocha', z: zz || 1.6, ch: 1 }, id ? { id } : null));
    A.dk = (x, y, w, h, k, zz, id) => DK(x, y, w, h, Object.assign({ k: k || 'madeira', z: zz || 1, ch: 1 }, id ? { id } : null));
    A.pt = (a, b, c, d, l, k) => K.passa(a, b, c, d, l || 2, { k: k || 'corda', ch: 1 });
    // o salão: o chão e as paredes, com a porta embaixo
    A.sala = (x, y, w, h, ch, o) => { o = o || {}; A.q(x, y, w, h, ch); K.muroR(x, y, w, h, [[x + w / 2, y + h, o.v || 1.6]].concat(o.vaos || []), { alt: o.alt || 2, larg: o.larg || 0.9, e: o.e || 'velha', arco: 1, jan: o.jan }); K.livraCaminho([[x + w / 2, H], [x + w / 2, y + h - 3]], 1.4); };
    A.co = (x, y, zz, r, e) => { K.peca('co', x, y, K.at(Object.assign({ r: r || 0.6, z: zz || 2.4 }, e ? { e } : null))); K.tapa(x, y, 0.9); K.muda(x - 0.5, y, x + 0.5, y, 2); };
    A.caida = (x, y, a, b) => { K.peca('co', x, y, K.at({ r: 0.55, d: [a, b] })); K.tapa(x, y, 1); };
    A.p = s => { for (const q of s.split(';')) { const [id, x, y, t, rot] = q.trim().split(' '); if (id && Props.P[id]) K.pros([[id, Number(x), Number(y), Number(t) || 1, Number(rot) || 0]]); } };
    A.g = (n, x, y, c) => K.fig(n, x, y, c); A.luz = (x, y, r, c) => K.luz(x, y, r, c); A.run = (x, y, r, c, d) => K.O.push(['run', r2(x), r2(y), r, c, d || 3]); A.tap = (a, b, c, d, cor) => K.O.push(['G', a, b, c, d, cor || '#7a1c26']);
    A.mt = (x, y, rx, ry, zz, n, ex) => RK.monte(K, x, y, rx, ry || rx, zz || 0.6, n || 14, ex); A.to = (x, y, r, zz, ang) => RK.torre(K, x, y, r, zz || 2.6, ang == null ? null : ang, { porta: 1.5 }); A.casa = (x, y, w, h, o) => K.quarto(x, y, w, h, o || {});
    A.canal = (pts, l, o) => { RK.canal(K, pts, l, Object.assign({ z: 1.4 }, o)); }; A.tri = (x, y, dx, dy, l) => K.peca('tq', x, y, { d: [dx, dy], l: l || 1.4, s: 3 }); A.carro = (x, y, k) => { K.peca('vh', x, y, K.at({ q: 0, k })); K.tapa(x, y, 1.6); K.muda(x - 1.5, y, x + 1.5, y, 0.6); };
    A.ar = (n, fn, t) => { for (let k = 0, i = 0; k < n * 20 && i < n; k++) { const x = K.ent(1.5, W - 1.5), y = K.ent(2, H - 1.5); if (fn && !fn(x, y)) continue; if (Math.abs(x - MX) < 2.4 && y > H - 14) continue; if (!K.livreR(Math.floor(x), Math.floor(y), 1, 1) || 'aVL'.includes(String.fromCharCode(K.em(x, y)))) continue; K.O.push(['T', r2(x), r2(y), r2(K.ent(0.9, 1.6)), t == null ? 0 : t]); K.tapa(x, y, 1); i++; } };
    A.pd = (n, fn) => TK.mata(K, n, (x, y) => (!fn || fn(x, y)) && !(Math.abs(x - MX) < 2.4 && y > H - 16), 'rocha'); A.esp = (n, l, fn) => TK.espalha(K, n, l, fn || (() => true)); A.roda = (n, R, fn, x, y, ry) => { for (let i = 0; i < n; i++) { const a = i / n * TAU - Math.PI / 2; fn((x == null ? 22 : x) + Math.cos(a) * R, (y == null ? 15 : y) + Math.sin(a) * (ry || R), i, a); } };
    A.fora = (x, y, R) => (a, b) => Math.hypot(a - x, b - y) > R; A.muro = (pts, al, o) => RK.parede(K, pts, al || 1.8, Object.assign({ larg: 0.8, inteira: 1 }, o)); return A;
  }
  function mod(id, fam, nome, regra, o) { const m = Object.assign({ id, fam, nome, regra }, o); L.push(m); POR.set(id, m); }
  const LP = LugaresPx, ids = () => L.map(m => m.id);
  function gerar(id, seed) {
    const m = POR.get(id); if (!m) return null; const K = LP.novo(W, H, { tipo: 'arena', tamanho: 'medio', terreno: m.t || 'campo', epoca: 'guerra', causa: 'tempo', uso: 'ninguem', agua: m.ag || 0, seed: (seed >>> 0) || 1 }); K.est_ = 0; const A = caixa(K); m.f(A, K); if (m.ag) RK.tinge(K, m.ag); const p = K.p;
    for (const [x, y, r, cor] of K.lu) (p.luzRuina = p.luzRuina || []).push({ x, y, r, cor }); p.ruina = { alto: [], piso: [], solta: [], agua: m.ag ? { t: m.ag } : null, vazio: K.vazio ? 1 : undefined }; if (Object.keys(K.mais).length) p.pxMais = K.mais; p.bioma = K.ter.bio; p.povo = 'coroa'; p.chave = 0; p.nivel = 0; p.origem = [0, 0]; p.nomeForte = nome1(m.nome); p.chegada = entrada(K); p.zonasRuina = []; TK.fechaPx(K, p.bioma); p.andares = []; p.opRuina = null; return p;
  }
  // por onde o grupo chega: o lugar do modelo ou o pé do mapa, sempre em chão firme
  function entrada(K) { const q = K.p.chegada || [22, H - 1], f = (x, y) => x >= 1 && y >= 1 && x < W - 1 && y < H && !'VaLK'.includes(String.fromCharCode(K.em(x + 0.5, y + 0.5))); let m = null; for (let y = 1; y < H; y++) for (let x = 1; x < W - 1; x++) if (f(x, y) && f(x + 1, y) && f(x - 1, y)) { const d = Math.hypot(x - q[0], y - q[1]); if (!m || d < m[0]) m = [d, x, y]; } return m ? [m[1], m[2]] : [22, H - 1]; }
  const nome1 = n => n, chefeEm = m => { const b = m.b || ['O chefe', 3, '']; return [b[3] == null ? 22 : b[3], b[4] == null ? 9 : b[4]]; };
  // a regra pronta para a cena
  const regraDe = m => ArenaRegra.monta({ m: m.id, n: m.nome, f: m.regra, p: m.p || [], pr: m.pr || [], pl: m.pl || [], ps: m.ps, fa: m.fa || [], sq: m.sq });
  async function cena(id, seed, nome, hora) { const m = POR.get(id), p = gerar(id, seed), sc = await RuinasPx.cena(p, nome || m.nome); sc.tone = hora || m.cor || sc.tone; if (m.clima) sc.weather = m.clima; sc.arg = regraDe(m); return sc; }
  return { caixa, L, FAM, POR, mod, z, P, vira, gerar, cena, regraDe, chefeEm, ids, W, H };
})();
