/* ---------------------------------------------------------------
   10gca. OS FORTES (lote 464) — cada planta nasce de um motivo: o terreno decide o contorno, a defesa decide as torres, o povo decide
   o material, e uma marca mágica é só daquele forte. O chão, as alturas e as peças são escritos direto no plano em pixel (p.pxPronto);
   as salas, os móveis e os andares usam as peças da furtividade (10gc). O relevo é só pintura: quem calcula a altura é o mestre.
   · montanha: a fortaleza talhada na rocha, com o pátio e o acampamento do lado de fora, entre dois braços da montanha;
   · morro: a muralha segue a borda do morro; um muro dentro do outro, e o caminho até a porta passa por baixo das flechas;
   · ruina: o templo caído que alguém ocupou, remendado com madeira, com a brecha no fundo.
   Medidas: até 8.000 quadrados com os andares, para o desenho sair no detalhe fino (16 pontos por quadrado).
   --------------------------------------------------------------- */
const Fortes = (() => {
  const F = () => Furtividade, KIT = () => LugaresFora.kit, Q = 2, FA = 0.9, TAU = Math.PI * 2, cod = s => s.charCodeAt(0);
  const PLANTAS = [['montanha', 'Dentro da montanha', 'Salões talhados na rocha e o acampamento do lado de fora'], ['morro', 'Segue o morro', 'Um muro dentro do outro, na borda do morro'], ['ruina', 'Ruína ocupada', 'Um templo caído, remendado com madeira']];
  const POVO_DA = { montanha: 'anao', morro: 'coroa', ruina: 'saque' };
  /* (lote 465) o jeito de cada povo: est (a pedra ou a madeira), tel (o telhado), forma (troca a forma das torres), pag / chi (a torre vira
     pagode ou chifre), mat (o chão de fora), arv (as árvores), bioma, tap (o tapete), pl (a planta de casa), nome (o da cena) */
  const POVOS = {
    coroa: { n: 'Coroa', est: 'coroa', tel: 'ardosia', bioma: 'campo', tap: '#1f3f66', pl: 'morro', nome: 'Castelo da Coroa' }, anao: { n: 'Anões', est: 'anao', tel: 'cobre', bioma: 'montanha', tap: '#7a3a14', pl: 'montanha', nome: 'Fortaleza dos Anões' }, saque: { n: 'Saqueadores', est: 'ruina', tel: 'tabua', bioma: 'floresta', tap: '#5a2a22', pl: 'ruina', nome: 'Forte dos saqueadores' } };

  /* ---------------- a geometria ---------------- */
  const dentroPoli = (pts, x, y) => { let d = false; for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) { const [xa, ya] = pts[a], [xb, yb] = pts[b]; if ((ya > y) !== (yb > y) && x < (xb - xa) * (y - ya) / (yb - ya) + xa) d = !d; } return d; };
  const distSeg = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - ax - dx * t, y - ay - dy * t); };
  const distLinha = (pts, x, y, fech) => { let m = 1e9; for (let i = 0; i + 1 < pts.length + (fech ? 1 : 0); i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; m = Math.min(m, distSeg(x, y, a[0], a[1], b[0], b[1])); } return m; };
  // o ruído liso, de 0 a 1
  const ruido = (x, y, cel, s) => { const h = (a, b) => { let v = (a * 374761393 + b * 668265263 + s * 974634777) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; }, X = x / cel, Y = y / cel, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v); return (h(i, j) * (1 - su) + h(i + 1, j) * su) * (1 - sv) + (h(i, j + 1) * (1 - su) + h(i + 1, j + 1) * su) * sv; };

  /* ---------------- o plano com o chão, a altura e as peças ---------------- */
  function novo(W, H, seed, o, mat) {
    const K = F().plano('forte', W, H, seed, Object.assign({ guardas: 'normal' }, o)); K.p.guardas_ = 'normal';
    K.S = POVOS[o.povo] || POVOS.coroa; K.W = W; K.H = H; K.C = new Uint8Array(W * Q * H * Q).fill(cod(mat)); K.A = new Int8Array(W * Q * H * Q); K.O = []; K.sd = seed % 9973;
    // para cada pedacinho do chão: fn(x, y) → a letra do material (ou nada)
    K.chao = fn => { for (let j = 0; j < H * Q; j++) for (let i = 0; i < W * Q; i++) { const m = fn((i + 0.5) / Q, (j + 0.5) / Q); if (m) K.C[j * W * Q + i] = cod(m); } };
    K.alt = fn => { for (let j = 0; j < H * Q; j++) for (let i = 0; i < W * Q; i++) { const v = fn((i + 0.5) / Q, (j + 0.5) / Q, K.A[j * W * Q + i]); if (v != null) K.A[j * W * Q + i] = v; } };
    K.ret = (x, y, w, h, m, a) => { for (let j = Math.max(0, Math.round(y * Q)); j < Math.min(H * Q, Math.round((y + h) * Q)); j++) for (let i = Math.max(0, Math.round(x * Q)); i < Math.min(W * Q, Math.round((x + w) * Q)); i++) { if (m) K.C[j * W * Q + i] = cod(m); if (a != null) K.A[j * W * Q + i] = a; } };
    K.em = (x, y) => K.C[clamp(Math.floor(y * Q), 0, H * Q - 1) * W * Q + clamp(Math.floor(x * Q), 0, W * Q - 1)]; K.altEm = (x, y) => K.A[clamp(Math.floor(y * Q), 0, H * Q - 1) * W * Q + clamp(Math.floor(x * Q), 0, W * Q - 1)];
    // a estrada: a beira treme um pouco
    K.via = (pts, w, m, so) => K.chao((x, y) => (distLinha(pts, x, y) < w / 2 + (ruido(x, y, 1.6, K.sd + 3) - 0.5) * 0.5 && (!so || so.includes(String.fromCharCode(K.em(x, y)))) ? m : null));
    K.tapa = (x, y, r) => { for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) if (Math.hypot(i + 0.5 - x, j + 0.5 - y) <= r + 0.35) K.ocupa(i, j, 1, 1); };
    K.livraCaminho = (pts, r) => { for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (distLinha(pts, i + 0.5, j + 0.5) < r) K.reserva.add(i + ',' + j); };
    K.inv = (x1, y1, x2, y2) => K.parede(x1, y1, x2, y2, 'wall', { inv: true });
    K.escada = (x, y, w, h, lado) => { K.O.push(['E', x, y, x + w, y + h, lado === 'n' || lado === 's' ? 'h' : 'v', 'fixa', lado]); for (let j = Math.floor(y) - 1; j < y + h + 1; j++) for (let i = Math.floor(x); i < x + w; i++) K.reserva.add(i + ',' + j); };
    return K;
  }
  // a parede invisível de uma linha, com o vão dos portões
  function paredes(K, pts, fech, vaos) {
    for (let i = 0; i + 1 < pts.length + (fech ? 1 : 0); i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length], L = Math.hypot(bx - ax, by - ay); let de = null; const N = Math.max(2, Math.ceil(L * 4));
      for (let k = 0; k <= N; k++) { const x = ax + (bx - ax) * k / N, y = ay + (by - ay) * k / N, vao = (vaos || []).some(g => Math.hypot(g[0] - x, g[1] - y) < g[2]); if (!vao && de == null) de = [x, y]; if (de && (vao || k === N)) { if (Math.hypot(x - de[0], y - de[1]) > 0.2) K.inv(de[0], de[1], x, y); de = null; } }
    }
  }
  function muralha(K, pts, o) {
    const r2 = v => Math.round(v * 100) / 100; K.O.push(['mf', o.larg || 1.5, o.fech ? 1 : 0, [].concat(...pts.map(q => q.map(r2))), (o.vaos || []).map(g => g.map(r2)), o.alt || 1, o.est]); paredes(K, pts, o.fech, o.vaos);
    for (let j = 0; j < K.H; j++) for (let i = 0; i < K.W; i++) if (distLinha(pts, i + 0.5, j + 0.5, o.fech) < (o.larg || 1.5) / 2 + 0.45 || distLinha(pts, i + 0.5, j + 0.5 + (o.alt || 1), o.fech) < (o.larg || 1.5) / 2) K.ocupa(i, j, 1, 1);
  }
  function torre(K, x, y, r, forma, alt, est, tel, ang, semParede) {
    const S = K.S; if (est === S.est && r >= 1.4) {      // (lote 465) a torre do jeito do povo
      if (S.pag || (S.chi && (tel || forma === 'r'))) { if (S.pag) K.O.push(['pag', Math.round(x * 100) / 100, Math.round(y * 100) / 100, r * 0.92, alt, S.tel, r > 1.9 ? 3 : 2]); else K.O.push(['chi', Math.round(x * 100) / 100, Math.round(y * 100) / 100, r * 0.95, alt * 1.7, est, x < K.W / 2 ? 1 : -1]); for (let a = 0; a <= alt; a += 0.8) K.tapa(x, y - a, r); if (!semParede) for (let k = 0; k < 8; k++) K.inv(x + Math.cos(k / 8 * TAU) * r, y + Math.sin(k / 8 * TAU) * r, x + Math.cos((k + 1) / 8 * TAU) * r, y + Math.sin((k + 1) / 8 * TAU) * r); return; }
      if (S.forma && S.forma[forma]) forma = S.forma[forma]; if (S.esguia) { r *= 0.86; alt *= 1.15 + 0.7 * ruido(x, y, 1, K.sd + 77); } if (tel) tel = S.tel; else if (S.telTudo) tel = S.tel;
    }
    K.O.push(['tf', Math.round(x * 100) / 100, Math.round(y * 100) / 100, r, forma, alt, est, tel || 0, Math.round(ang || 0)]); for (let a = 0; a <= alt; a += 0.8) K.tapa(x, y - a, r * (forma === 'g' ? 1.25 : 1)); if (semParede) return;
    const n = forma === 'q' || forma === 'l' ? 4 : 8, g0 = forma === 'q' ? Math.PI / 4 : forma === 'l' ? 0 : Math.PI / 8, R = forma === 'q' ? r * 1.41 : r, a0 = g0 + (ang || 0) * Math.PI / 180; for (let k = 0; k < n; k++) K.inv(x + Math.cos(a0 + k / n * TAU) * R, y + Math.sin(a0 + k / n * TAU) * R, x + Math.cos(a0 + (k + 1) / n * TAU) * R, y + Math.sin(a0 + (k + 1) / n * TAU) * R);
  }
  // o prédio com as salas mobiliadas; n: quantos andares em cima; porao: a lista das salas de baixo
  function casa(K, x, y, w, h, cfg, o2) {
    o2 = o2 || {}; const B = F().predio(K, x, y, w, h, Object.assign({ corredor: h >= 9, larg: 2, min: 4, max: 7, extra: 0.2, fundosPorta: false, pisoBase: 'laje' }, cfg)), rect = { x, y, w, h }, E = F().escadas(K, B, rect, { cima: o2.cima ? 1 : 0, porao: !!o2.porao });
    if (o2.alt != null) { K.ret(x - 0.5, y - 0.5, w + 1, h + 1, null, o2.alt); } for (const q of B.salas) F().mobiliar(K, q);
    if (o2.cima || o2.porao) K.andares_.push({ nome: o2.nome || 'Casa', rect, B, E, cima: o2.cima || [], porao: o2.porao || null }); return B;
  }
  // onde o caminho muda de altura: a escada (ou a rampa de terra), do tamanho do paredão
  function degraus(K, pts, larg, rampa) {
    let ant = null, ult = null; const g = v => Math.round(v * 10) / 10;
    for (let i = 0; i + 1 < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], L = Math.hypot(bx - ax, by - ay) || 1, vert = Math.abs(by - ay) >= Math.abs(bx - ax) * 0.8; for (let t = 0; t <= L; t += 0.25) {
      const x = ax + (bx - ax) * t / L, y = ay + (by - ay) * t / L, h2 = K.altEm(x, y); if (ant && ant.h !== h2 && !(ult && Math.hypot(ult[0] - x, ult[1] - y) < 2)) { const d = Math.abs(h2 - ant.h), w = larg / 2, sobeN = vert ? (h2 > ant.h) === (by < ay) : null, my = (y + ant.y) / 2, mx = (x + ant.x) / 2, alto = d * FA;
        K.O.push(vert ? ['E', g(mx - w), g(sobeN ? my - 0.6 : my - 0.7), g(mx + w), g(sobeN ? my + alto + 0.6 : my + 0.8), 'h', rampa ? 'rampa' : 'fixa', sobeN ? 'n' : 's'] : ['E', g(mx - 1 - d * 0.2), g(my - w), g(mx + 1 + d * 0.2), g(my + w), 'v', rampa ? 'rampa' : 'fixa', (h2 > ant.h) === (bx < ax) ? 'o' : 'l']); ult = [x, y]; }
      ant = { h: h2, x, y }; } }
  }
  const objeto = (K, id, x, y, s, rot, ex) => { if (!Props.P[id]) return false; const P = Props.P[id]; return P.fw ? K.poeR(id, x, y, P.fw, P.fh, rot || 0, ex) : K.poeR(id, x, y, s || 1, s || 1, rot || 0, ex); };
  // o que se espalha numa área: [id, tamanho]; onde: fn(x, y)
  function espalha(K, n, lista, onde) { for (let t = 0, f = 0; t < n * 30 && f < n; t++) { const x = K.ri(1, K.W - 3), y = K.ri(1, K.H - 3); if (!onde(x + 0.5, y + 0.5) || emSala(K, x + 0.5, y + 0.5, 0.6)) continue; const [id, s, rot] = K.pick(lista); if (objeto(K, id, x, y, s, rot === 'r' ? K.pick([0, 90, 180, 270]) : 0)) f++; } }
  const emSala = (K, x, y, f) => K.p.salas.some(q => x > q.x - f && x < q.x + q.w + f && y > q.y - f && y < q.y + q.h + f);
  // a mata (as árvores e as pedras do próprio mapa)
  function mata(K, n, onde, tipo) { const l = []; for (let t = 0; t < n * 14 && l.length < n; t++) { const x = K.ent(0.5, K.W - 0.5), y = K.ent(0.5, K.H - 0.5), pd = K.r() < (tipo === 'rocha' ? 1 : tipo === 'pedra' ? 0.75 : 0.12), r = pd ? K.ent(0.45, 0.95) : K.ent(0.8, 1.35); if (!onde(x, y) || l.some(q => Math.hypot(q[0] - x, q[1] - y) < (q[2] + r) * 0.78) || emSala(K, x, y, r + 0.4) || !K.livreR(Math.floor(x - r * 0.6), Math.floor(y - r * 0.6), Math.max(1, Math.round(r)), Math.max(1, Math.round(r)))) continue; l.push([x, y, r]); K.O.push([pd ? 'R' : 'T', Math.round(x * 10) / 10, Math.round(y * 10) / 10, Math.round(r * 100) / 100].concat(pd ? [] : [0])); K.tapa(x, y, r * 0.7); } }

  /* ================= 1. dentro da montanha ================= */
  function montanha(o) {
    const W = 82, H = 70, seed = o.seed, K = novo(W, H, seed, o, 'k'), { p, r } = K, s = K.sd, est = K.S.est, cx = 40; K.andares_ = []; const V = k => ruido(k * 7.3 + 0.5, 3.1, 1, s + 900), D = (k, a, b) => a + Math.floor(V(k) * 0.999 * (b - a + 1)), mex = (k, l) => l.map((x, i) => [V(k * 10 + i), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    // a beira da rocha: o paredão da fachada no fundo e os dois braços que abraçam o pátio
    const yF = 37, bE = D(1, 14, 18), bD = D(2, 14, 17), beira = x => { const d = Math.abs(x - cx), braco = clamp((d - (x < cx ? bE : bD)) / 9, 0, 1); return yF + braco * braco * (3 - 2 * braco) * 24 + (d > 13 ? (ruido(x, 7, 4, s + 11) - 0.5) * 4 : 0); }, fora = (x, y) => y > beira(x);
    const lavaX = 60, lava = [[cx + 0.5, 11], [52, 9], [lavaX, 13], [lavaX + D(5, -2, 2), 26], [lavaX - 1, 33], [55, 36.4]], lavaF = [[55, 41], [56, 46], [D(6, 57, 61), 51], [60, 57], [D(7, 55, 61), 62], [D(8, 54, 66), 70]];
    const salao = { x: 34, y: 19, w: 12, h: 14 }, forja = { x: 40, y: 10.5, r: 7.6 }, dO = D(3, -5, 0), dL = D(4, -5, 3), oeste = { x: 11, y: 14 + dO, w: 21, h: 21 }, leste = { x: 65, y: 11 + dL, w: 14, h: 22 };
    const noSalao = (x, y) => x > salao.x && x < salao.x + salao.w && y > salao.y - 1.5 && y < salao.y + salao.h + 0.6, passa = (x, y) => Math.abs(x - cx) < 2 && y > 32.5 && y < 39.2, naForja = (x, y) => Math.hypot(x - forja.x, y - forja.y) < forja.r, galO = (x, y) => x > 31.5 && x < 34.5 && y > 26 && y < 29, galL = (x, y) => x > 45.5 && x < leste.x + 0.4 && y > 20 && y < 23.4;
    const em = (q, x, y, f) => x > q.x - f && x < q.x + q.w + f && y > q.y - f && y < q.y + q.h + f, cavado = (x, y) => noSalao(x, y) || passa(x, y) || naForja(x, y) || galO(x, y) || galL(x, y) || em(oeste, x, y, 0) || em(leste, x, y, 0);
    // o chão de fora: a neve nas bordas, o cascalho, o pátio de pedra diante da fachada e a estrada
    K.chao((x, y) => { if (cavado(x, y)) return 'C'; if (!fora(x, y)) return ruido(x, y, 5, s + 5) > 0.72 ? 'K' : 'G'; const pt = Math.hypot((x - cx) / 13.5, (y - 43) / 7.5) + (ruido(x, y, 3, s + 9) - 0.5) * 0.16; return pt < 1 ? 'P' : ruido(x, y, 7, s + 21) > 0.58 ? 't' : ruido(x, y, 5, s + 23) > 0.6 ? 'G' : 'g'; });
    K.via([[cx, 46], [cx, 58], [cx - 2, 64], [cx - 1, 70]], 3.4, 'r'); K.via([[cx, 52], [30, 54], [24.5, 53]], 1.8, 'e', 'gtG'); K.via([[cx, 53], [48, 54], [53, 51.5]], 1.8, 'e', 'gtG');
    K.chao((x, y) => (distLinha(lava, x, y) < 1.15 + (ruido(x, y, 2, s + 31) - 0.5) * 0.7 && !fora(x, y) || distLinha(lavaF, x, y) < 1.05 + (ruido(x, y, 2, s + 33) - 0.5) * 0.7 && fora(x, y) || Math.abs(Math.hypot(x - forja.x, y - forja.y) - 6.1) < 0.75 && y < 15.6 ? 'L' : distLinha(lavaF, x, y) < 1.9 && fora(x, y) ? 'x' : null));
    // a altura: a rocha sobe longe dos salões; o terraço da fachada fica um nível acima do pátio
    K.alt((x, y) => {
      if (cavado(x, y) || (distLinha(lava, x, y) < 1.6 && !fora(x, y))) return 1; if (fora(x, y)) return y < 40.6 && Math.abs(x - cx) < 14.5 ? 1 : 0;
      let d = 99; for (const q of [oeste, leste, { x: salao.x, y: salao.y, w: salao.w, h: salao.h }]) d = Math.min(d, Math.hypot(Math.max(q.x - x, 0, x - q.x - q.w), Math.max(q.y - y, 0, y - q.y - q.h))); d = Math.min(d, Math.max(0, Math.hypot(x - forja.x, y - forja.y) - forja.r), distLinha(lava, x, y) - 1.6, beira(x) - y);
      const n = d / 4.4 + (ruido(x, y, 6, s + 41) - 0.5) * 1.5; return n < 0.55 ? 2 : n < 1.6 ? 3 : n < 2.7 ? 4 : 5; });
    // o salão: o eixo, as colunas, o trono no pé da forja
    K.ret(salao.x, salao.y - 1.5, salao.w, salao.h + 1.5, 'P'); K.ret(38, 17, 4, 22.4, 'D'); K.chao((x, y) => (naForja(x, y) && Math.hypot(x - forja.x, y - forja.y) < 5.3 ? 'C' : null)); K.O.push(['run', forja.x, forja.y, 4.5, K.S.luz || '#ffb24a', 6], ['G', 39, 20, 41, 33, '#7a3a14']);
    const sx = salao.x, sX = salao.x + salao.w, sy = salao.y - 1.2, sY = 33;
    K.parede(sx, sy, sx, 26); K.parede(sx, 29, sx, sY); K.parede(sX, sy, sX, 20); K.parede(sX, 23, sX, sY); K.parede(sx, sY, cx - 2, sY); K.parede(cx + 2, sY, sX, sY); K.parede(32, 26, 34, 26); K.parede(32, 29, 34, 29); K.parede(cx - 2, sY, cx - 2, 39); K.parede(cx + 2, sY, cx + 2, 39); K.parede(sX, 20, leste.x, 20); K.parede(sX, 23, leste.x, 23);
    { const n = 20, vao = a => Math.sin(a) > 0.7; let ant = null; for (let k = 0; k <= n; k++) { const a = k / n * TAU, q = [forja.x + Math.cos(a) * forja.r, forja.y + Math.sin(a) * forja.r]; if (ant && !vao((k - 0.5) / n * TAU)) K.parede(ant[0], ant[1], q[0], q[1]); ant = q; } K.parede(sx, sy, forja.x - Math.cos(0.77) * forja.r, sy); K.parede(sX, sy, forja.x + Math.cos(0.77) * forja.r, sy); }
    for (let y = 21.4; y < 32; y += 3.6) for (const x of [36, 44]) torre(K, x, y + 0.6, 0.62, 'o', 0.9, est);
    K.p.salas.push({ x: sx, y: 20, w: salao.w, h: 13, papel: 'menagem' }, { x: 35, y: 7, w: 10, h: 8, papel: 'forja' }); K.livraCaminho([[cx, 16], [cx, 60]], 1.4); K.livraCaminho([[33, 27.5], [47, 27.5]], 1); K.livraCaminho([[44, 21.5], [66, 21.5]], 1.2);
    for (const [id, x, y, t, rot] of [['bigorna', 40, 10, 1], ['fornalha', 38, 5, 2], ['fornalha', 41, 5, 2], ['caldeirao', 37, 12, 1], ['rebolo', 43, 12, 1], ['lingotes', 36, 9, 1], ['lingotes', 43, 9, 1], ['carvao', 37, 7, 1], ['braseiro', 38, 20, 1], ['braseiro', 41, 20, 1], ['estandarte', 35, 24, 1], ['estandarte', 44, 24, 1], ['estandarte', 35, 31, 1], ['estandarte', 44, 31, 1], ['braseiro', 37, 28, 1], ['braseiro', 42, 28, 1], ['braseiro', 37, 31, 1], ['braseiro', 42, 31, 1]]) { K.reserva.delete(x + ',' + y); K.oc[y * W + x] = 0; objeto(K, id, x, y, t, rot); }
    // as duas alas: o quartel a oeste; o comando e o tesouro a leste, do outro lado da lava
    const alaO = mex(5, ['dormitorio', 'dormitorio', 'arsenal', 'treino', 'oficina', 'capela', 'guarda']), alaL = mex(6, ['reuniao', 'comandante', 'biblioteca', 'escritorio', 'capela']);
    const A1 = casa(K, oeste.x, oeste.y, oeste.w, oeste.h, { frente: 'l', manual: [{ x: 0, y: 0, w: 7, h: 7, papel: alaO[0] }, { x: 7, y: 0, w: 7, h: 7, papel: alaO[1] }, { x: 14, y: 0, w: 7, h: 7, papel: alaO[2] }, { x: 0, y: 7, w: 6, h: 5, papel: 'banheiro' }, { x: 0, y: 12, w: 6, h: 9, papel: 'cozinha' }, { x: 8, y: 9, w: 11, h: 3, papel: 'deposito' }, { x: 6, y: 15, w: 9, h: 6, papel: 'tavernaSalao' }, { x: 15, y: 15, w: 6, h: 6, papel: alaO[3] }], janelas: false, extra: 0.35 }, { nome: 'Ala do quartel' });
    const A2 = casa(K, leste.x, leste.y, leste.w, leste.h, { frente: 'o', manual: [{ x: 0, y: 0, w: 7, h: 8, papel: alaL[0] }, { x: 7, y: 0, w: 7, h: 8, papel: alaL[1] }, { x: 5, y: 8, w: 9, h: 5, papel: alaL[2] }, { x: 0, y: 14, w: 6, h: 8, papel: 'adega' }, { x: 8, y: 15, w: 6, h: 7, papel: 'cofreForte' }], janelas: false, extra: 0.35, trancar: ['cofreForte'], nivelSala: 'dificil' }, { nome: 'Ala do comando', porao: ['guarda', 'cela', 'cela', 'cofreForte'] });
    // a passagem da galeria do oeste: abre a parede da ala diante dela
    const abre = (x, y0, y1) => { const novas = []; p.paredes = p.paredes.filter(q => { if (q.x1 !== x || q.x2 !== x) return true; const a = Math.min(q.y1, q.y2), b = Math.max(q.y1, q.y2); if (b <= y0 || a >= y1) return true; if (a < y0) novas.push(Object.assign({}, q, { k: 'wall', y1: a, y2: y0 })); if (b > y1) novas.push(Object.assign({}, q, { k: 'wall', y1, y2: b })); return false; }); p.paredes.push(...novas, { x1: x, y1: y0, x2: x, y2: y0 + 1, k: 'wall' }, { x1: x, y1: y0 + 1, x2: x, y2: y1 - 0.5 > y0 + 2 ? y1 - 0.5 : y1, k: 'door' }); if (y1 - 0.5 > y0 + 2) p.paredes.push({ x1: x, y1: y1 - 0.5, x2: x, y2: y1, k: 'wall' }); }; abre(32, 26, 28); abre(leste.x, 20, 22); void A1; void A2;
    K.O.push(['B', 57.4, 21.6, 64.4, 21.6, 'pedra', 2.8]); objeto(K, 'escada', 45, 6, 1); if (o.entradas > 1) p.entradas.push({ x: 34, y: 14, n: 'O poço da mina (desce)', gera: { t: 'masmorra', m: 'mina', n: 1, tam: 'medio', e: 'anao', s: (KIT().sub(seed, 41) % 2147483000) + 1 } });
    // a fachada, as torres presas na rocha e a queda de lava
    K.O.push(['fac', cx - 13.5, 33.2, cx + 13.5, 40, est, 1.9, '#ffb24a'], ['fal', 53.7, 34.4, 56.4, 41.6, 'L']); for (let x = cx - 14; x < cx + 14; x++) if (Math.abs(x + 0.5 - cx) > 2.2) K.ocupa(x, 37, 1, 3); K.inv(cx - 14, 39, cx - 2, 39); K.inv(cx + 2, 39, cx + 14, 39);
    K.escada(cx - 3.5, 39.9, 7, 2.1, 'n');
    // o muro de fora, de um braço ao outro, com o portão entre duas torres em gota
    const yM = 60, tE = D(9, 23, 29), tD = D(10, 48, 52), yE = D(11, 57, 63), yD = D(12, 58, 63), fT = ['o', 'g', 'q', 'r', 'l'][D(13, 0, 4)], fP = ['g', 'l', 'o', 'q'][D(14, 0, 3)], tel = fP === 'q' || fP === 'r' ? 'cobre' : 0, ml = [[17, 57.6], [tE, yE], [cx - 3.4, 61.4], [cx + 3.4, 61.4], [tD, yD], [64, 57]]; const vL = (() => { let m = [58, 58.8], b = 1e9; for (let u = 0; u <= 1; u += 0.02) { const x = tD + (64 - tD) * u, y = yD + (57 - yD) * u, d = distLinha(lavaF, x, y); if (d < b) { b = d; m = [x, y]; } } return m; })(); muralha(K, ml, { est, alt: 1.3, larg: 1.7, vaos: [[cx - 1, 61.4, 2.1], [vL[0], vL[1], 1.5]] }); torre(K, cx - 4.7, 61.6, 1.9, fP, 2.3, est, tel, fP === 'g' ? 90 : 0); torre(K, cx + 2.8, 61.6, 1.9, fP, 2.3, est, tel, fP === 'g' ? 90 : 0); torre(K, tE, yE, 1.8, fT, 2, est, 0, fT === 'g' ? 90 : 0); torre(K, tD, yD, 1.8, fT, 2, est, 0, fT === 'g' ? 90 : 0); torre(K, 17, 56.6, 2.4, 'q', 2.6, est, 'cobre'); torre(K, 64.4, 56, 2.4, 'q', 2.6, est, 'cobre'); void yM;
    p.objetos.push({ id: 'grade', x: cx - 2, y: 60.5, s: 2 }); K.O.push(['cp', vL[0], vL[1] - 0.4, Math.round(Math.atan2(57 - yD, 64 - tD) * 180 / Math.PI), 2.6]);
    // o pátio: as barracas, a oficina, o estábulo, o treino, as balistas nos braços
    const patio = (x, y) => fora(x, y) && y > 41 && y < 57.5 && distLinha(lavaF, x, y) > 2.2;
    casa(K, 21, 46, 7, 6, { corredor: false, entrada: 'estabulo', min: 7, max: 7, frente: 'l', janelas: false, pisoBase: 'terra' }, {}); casa(K, 47, 44, 6, 6, { corredor: false, entrada: 'oficina', min: 6, max: 6, frente: 'o', janelas: false, pisoBase: 'laje' }, {});
    for (const [id, x, y, t, rot] of [['tendaComando', 30, 47, 2], ['tendaComando', 28, 51, 2], ['barraca', 29, 55, 2], ['barraca', 37, 57, 2], ['bandeiras', 35, 45, 1], ['bandeiras', 44, 45, 1], ['fornoBarro', 46, 53, 1], ['forno', 1, 1, 1], ['canhao', 33, 42, 1], ['canhao', 46, 42, 1], ['barraca', 33, 56, 2], ['barraca', 45, 56, 2], ['barraca', 49, 55, 2], ['fogueira', 36, 55, 1], ['fogueira', 44, 53, 1], ['boneco', 34, 50, 1], ['boneco', 34, 52, 1], ['alvo', 32, 51, 1], ['cavaleteArmas', 35, 47, 2], ['carrinhoMao', 47, 51, 1], ['lingotes', 50, 51, 1], ['barrisPolvora', 45, 47, 1], ['poco', 45, 49, 1], ['estandarte', 36, 41, 1], ['estandarte', 43, 41, 1], ['braseiro', 37, 43, 1], ['braseiro', 42, 43, 1], ['balista', 27, 44, 2, 180], ['carroca', 25, 54, 2], ['tamborGuerra', 34, 44, 1], ['posteLampiao', 37, 50, 1], ['posteLampiao', 42, 56, 1]]) objeto(K, id, x, y, t, rot);
    espalha(K, 12, [['caixote', 1], ['barril', 1], ['pilhaLenha', 1, 'r'], ['sacos', 1], ['pilhaPedras', 1]], patio);
    mata(K, 26, (x, y) => (fora(x, y) && y > 62.5 && Math.abs(x - cx + 1) > 3 && distLinha(lavaF, x, y) > 2), 'mata'); mata(K, 26, (x, y) => !fora(x, y) && y > 4 && !em(oeste, x, y, 2) && !em(leste, x, y, 2) && Math.hypot(x - 40, y - 12) > 10 && !em(salao, x, y, 2) && distLinha(lava, x, y) > 2.4 && !(y > 29 && Math.abs(x - cx) < 15), 'rocha');
    p.chegada = [cx - 2, H - 1]; p.bioma = 'montanha'; p.nomeForte = 'Fortaleza na montanha'; return K;
  }

  /* ================= 2. segue o morro ================= */
  function morro(o) {
    const W = 80, H = 72, seed = o.seed, K = novo(W, H, seed, o, 'g'), { p } = K, s = K.sd, est = K.S.est, cx = 39, cy = 34; K.andares_ = [];
    // o contorno do morro: uma mancha torta; a muralha segue a borda
    const raioM = a => 1 + (ruido(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + 9, 1.7, s + 1) - 0.5) * 0.3, RX = 35, RY = 30, rel = (x, y) => { const dx = (x - cx) / RX, dy = (y - cy) / RY; return Math.hypot(dx, dy) / raioM(Math.atan2(dy, dx)); }, borda = (a, k) => { const q = raioM(a) * k; return [cx + Math.cos(a) * RX * q, cy + Math.sin(a) * RY * q]; };
    const gE = 2.02, gI = 0.55;      // o portão de fora (sul, para a esquerda) e o de dentro (do outro lado): quem entra dá a volta embaixo do muro
    const nE = [-2.75, -2.2, -1.5, -0.85, -0.25, 0.3, 0.8, 1.3, 1.72, 2.32, 2.85], ext = nE.map(a => borda(a, 0.92)), nI = [-2.6, -1.95, -1.15, -0.5, 0.1, 0.9, 1.6, 2.35, 3.0], int = nI.map(a => borda(a, 0.56));
    const pE = borda(gE, 0.92), meio = (l, a) => { let m = null; for (let i = 0; i < l.length; i++) { const A = l[i], B = l[(i + 1) % l.length]; for (let u = 0; u <= 1; u += 0.02) { const q = [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u], d = Math.abs(Math.atan2(Math.sin(Math.atan2((q[1] - cy) / RY, (q[0] - cx) / RX) - a), Math.cos(Math.atan2((q[1] - cy) / RY, (q[0] - cx) / RX) - a))); if (!m || d < m.d) m = { d, q, ang: Math.atan2(B[1] - A[1], B[0] - A[0]) }; } } return m; }, GE = meio(ext, gE), GI = meio(int, gI); void pE;
    const noExt = (x, y) => dentroPoli(ext, x, y), noInt = (x, y) => dentroPoli(int, x, y);
    K.alt((x, y) => { if (noInt(x, y)) return 3; const q = rel(x, y) + (ruido(x, y, 4, s + 51) - 0.5) * 0.05, sul = clamp((y - cy) / 28, -1, 1); if (q < 1) return 3; return q < 1.14 + sul * 0.05 ? 1 : q > 1.42 && ruido(x, y, 9, s + 53) > 0.72 ? 1 : 0; });
    K.chao((x, y) => { const q = rel(x, y); if (noInt(x, y)) return 'P'; if (noExt(x, y)) return ruido(x, y, 5, s + 13) > 0.62 ? 'j' : ruido(x, y, 4, s + 15) > 0.66 ? 't' : 'g'; if (q < 1.13) return ruido(x, y, 3, s + 17) > 0.5 ? 'G' : ruido(x, y, 3, s + 18) > 0.6 ? 't' : 'g'; return ruido(x, y, 9, s + 19) > 0.68 ? '.' : ruido(x, y, 7, s + 25) > 0.72 ? 'j' : 'g'; });
    // o caminho: sobe em curva pelo sul, passa o portão, corre entre os dois muros e entra pelo outro lado
    const fE = [GE.q[0] + Math.cos(GE.ang + Math.PI / 2) * 0, GE.q[1]], volta = []; for (let k = 0; k <= 10; k++) volta.push(borda(gE + (gI - gE) * k / 10, 0.74)); const sobe = [[W * 0.62, H], [W * 0.55, H - 5], [fE[0] + 4, H - 7], [fE[0] - 1, fE[1] + 5], fE], entra = [volta[10], GI.q, [cx + 7, cy + 5], [cx + 1.5, cy + 3.5]];
    K.via(sobe, 3, 'e'); K.via([fE].concat(volta), 2.8, 'r'); K.via(entra, 2.6, 'R'); degraus(K, sobe, 3.2); degraus(K, [volta[10], GI.q, [cx + 7, cy + 5]], 3); K.livraCaminho(sobe, 1.8); K.livraCaminho([fE].concat(volta), 1.6); K.livraCaminho(entra, 1.5);
    // as escadas onde o caminho muda de nível: o pé do morro e o portão de dentro
    const vao = (g, r) => [[g.q[0], g.q[1], r]], pos = o.entradas > 1 ? meio(ext, -1.18) : null; if (pos) { K.marca('interesse', pos.q[0], pos.q[1], 'A porta de trás', 'Uma passagem estreita na muralha, do lado do penhasco: longe do portão, mas é preciso subir a pedra.'); K.via([[pos.q[0] + 9, 0], [pos.q[0] + 5, pos.q[1] - 5], pos.q, [pos.q[0] - 2, pos.q[1] + 4]], 1.2, 't'); K.livraCaminho([[pos.q[0] + 5, pos.q[1] - 5], pos.q, [pos.q[0] - 2, pos.q[1] + 4]], 1.2); }
    muralha(K, ext, { fech: 1, est, alt: 1.3, larg: 1.6, vaos: vao(GE, 1.9).concat(pos ? [[pos.q[0], pos.q[1], 0.8]] : []) }); muralha(K, int, { fech: 1, est, alt: 1.8, larg: 1.7, vaos: vao(GI, 1.8) });
    // as torres: as em gota olham para o sul, por onde se sobe; no penhasco do norte, só as de vigia
    ext.forEach((q, i) => { const a = nE[i] * 180 / Math.PI, sul = Math.sin(nE[i]); if (sul > -0.3) torre(K, q[0], q[1], 2.2, 'g', 2.3, est, 0, a); else if (i % 2) torre(K, q[0], q[1], 1.6, 'r', 2.1, est, 'ardosia'); });
    int.forEach((q, i) => torre(K, q[0], q[1], i % 3 === 0 ? 2.3 : 1.8, i % 3 === 0 ? 'o' : 'r', i % 3 === 0 ? 3.2 : 2.7, est, i % 3 === 0 ? 0 : 'ardosia'));
    for (const [g, r, alt] of [[GE, 1.5, 2.6], [GI, 1.5, 3]]) for (const z of [-1, 1]) torre(K, g.q[0] + Math.cos(g.ang) * z * 3, g.q[1] + Math.sin(g.ang) * z * 3, r, 'q', alt, est, 'ardosia2', g.ang * 180 / Math.PI);
    p.objetos.push({ id: 'grade', x: Math.round(GE.q[0] - 1), y: Math.round(GE.q[1] - 1), s: 2, rot: Math.round(GE.ang * 180 / Math.PI) }, { id: 'grade', x: Math.round(GI.q[0] - 1), y: Math.round(GI.q[1] - 1), s: 2, rot: Math.round(GI.ang * 180 / Math.PI) });
    // a menagem: colada no lado do penhasco, com quatro torres nas quinas e três andares
    const kw = 17, kh = 13, kx = Math.round(cx - kw / 2) - 1, ky = Math.round(cy - 13); K.ret(kx - 1.5, ky - 1.5, kw + 3, kh + 3, 'p', 3);
    casa(K, kx, ky, kw, kh, { frente: 's', entrada: 'salao', corredor: true, min: 5, max: 7, papeis: ['cozinha', 'reuniao', 'guarda', 'capela', 'biblioteca'], resto: ['deposito'], janelas: true }, { nome: 'Menagem', alt: 3, cima: [['sala', 'quartoSenhor', 'escritorio', 'banheiro', 'quarto'], ['vigia', 'arsenal', 'dormitorio']], porao: ['guarda', 'cela', 'cela', 'adega', 'cofreForte'] });
    for (const [x, y, f] of [[kx - 0.6, ky - 0.4, 'o'], [kx + kw + 0.6, ky - 0.4, 'o'], [kx - 0.6, ky + kh + 0.3, 'o'], [kx + kw + 0.6, ky + kh + 0.3, 'o']]) if (!int.some(q => Math.hypot(q[0] - x, q[1] - y) < 4.6)) torre(K, x, y, 1.75, f, 3, est, 'ardosia', 0);
    // o pátio de dentro: a marca da Coroa, o quartel e a capela
    const mx = cx + 1.5, my = cy + 5.5; if (K.S.marca) K.S.marca(K, mx, my); else { K.O.push(['O', mx, my, 3.4, 1]); K.O.push(['run', mx, my, 3, '#6fc4ff', 5]); K.tapa(mx, my, 1.4); K.O.push(['C', mx, my - 0.6, 1.15, 1]); p.objetos.push({ id: 'orbe', x: Math.floor(mx), y: Math.floor(my), s: 1, n: 'O Farol do Juramento', notas: 'A marca deste castelo (proposta): o cristal acende quando alguém jura em falso dentro dos muros.' }); }
    const cabe = (x, y, w, h, on) => { for (let j = y - 1; j <= y + h; j++) for (let i = x - 1; i <= x + w; i++) if (!on(i + 0.5, j + 0.5) || !K.livreR(i, j, 1, 1)) return false; return true; }, acha = (w, h, on, ax, ay) => { let m = null; for (let y = 2; y < H - h - 2; y++) for (let x = 2; x < W - w - 2; x++) { const d = Math.hypot(x + w / 2 - ax, y + h / 2 - ay); if ((!m || d < m[2]) && cabe(x, y, w, h, on)) m = [x, y, d]; } return m; };
    const poe = (w, h, on, ax, ay, cfg, ex, alt) => { const q = acha(w, h, on, ax, ay); if (!q) return null; const mx2 = q[0] + w / 2 > ax ? 'o' : 'l'; return casa(K, q[0], q[1], w, h, Object.assign({ corredor: false, frente: mx2 }, cfg), Object.assign({ alt }, ex)); }, noAnel = (x, y) => noExt(x, y) && !noInt(x, y);
    poe(7, 9, noInt, cx - 13, cy + 5, { frente: 'l', entrada: 'guarda', min: 7, max: 7, corredor: false, pisoBase: 'madeira' }, { nome: 'Quartel', cima: [['dormitorio']] }, 3);
    poe(8, 6, noAnel, cx - 27, cy - 2, { frente: 'l', entrada: 'estabulo', min: 8, max: 8, janelas: false, pisoBase: 'terra' }, {}, 3); poe(6, 6, noAnel, cx - 24, cy + 12, { frente: 'l', entrada: 'oficina', min: 6, max: 6, janelas: false }, {}, 3); poe(8, 6, noAnel, cx + 27, cy - 5, { frente: 'o', entrada: 'capela', min: 8, max: 8 }, {}, 3); poe(7, 7, noAnel, cx + 25, cy + 6, { frente: 'o', entrada: 'tavernaSalao', min: 7, max: 7, pisoBase: 'madeira' }, {}, 3); poe(6, 5, noAnel, cx - 14, cy - 21, { frente: 's', entrada: 'deposito', min: 6, max: 6, pisoBase: 'madeira' }, {}, 3); poe(6, 5, noAnel, cx + 14, cy - 21, { frente: 's', entrada: 'criados', min: 6, max: 6, pisoBase: 'madeira' }, {}, 3);
    // a vida entre os muros: o treino, a horta, o pomar, os lampiões
    { const q = acha(9, 4, noAnel, cx - 2, cy + 20); if (q) { K.ret(q[0], q[1], 9, 4, 'A'); for (const [id, a, b] of [['boneco', 1, 1], ['boneco', 3, 1], ['boneco', 5, 1], ['alvo', 7, 0], ['posteEscudos', 8, 2], ['cavaleteArmas', 2, 3]]) objeto(K, id, q[0] + a, q[1] + b, 1); } const h2 = acha(8, 4, noAnel, cx + 20, cy - 16); if (h2) { K.ret(h2[0], h2[1], 8, 4, 'F'); K.ocupa(h2[0], h2[1], 8, 4); } }
    for (let k = 1; k < 10; k += 2) { const q = borda(gE + (gI - gE) * k / 10, 0.8); K.reserva.delete(Math.floor(q[0]) + ',' + Math.floor(q[1])); objeto(K, 'posteLampiao', q[0], q[1], 1); } for (const z of [-1, 1]) { objeto(K, 'estandarte', kx + kw / 2 + z * 3, ky + kh + 1, 1); objeto(K, 'braseiro', kx + kw / 2 + z * 2, ky + kh + 1, 1); }
    espalha(K, 9, [['caixote', 1], ['barril', 1], ['banco', 1], ['vasoGrande', 1], ['floreira', 1, 'r']], noInt); espalha(K, 16, [['feno', 1], ['carroca', 2], ['caixote', 1], ['pilhaLenha', 1, 'r'], ['barril', 1], ['poco', 1], ['galinheiro', 1]], noAnel);
    mata(K, 14, noAnel); mata(K, 95, (x, y) => rel(x, y) > 1.2 && distLinha(sobe, x, y) > 3); mata(K, 26, (x, y) => rel(x, y) > 1.03 && rel(x, y) < 1.18 && distLinha(sobe, x, y) > 3, 'pedra');
    p.chegada = [Math.round(W * 0.62), H - 1]; p.bioma = 'campo'; p.nomeForte = 'Castelo no morro'; return K;
  }

  /* ================= 3. a ruína ocupada ================= */
  function ruina(o) {
    const W = 80, H = 70, seed = o.seed, K = novo(W, H, seed, o, 'g'), { p, r } = K, s = K.sd, est = K.S.est, cx = 40, cy = 27; K.andares_ = []; const V = k => ruido(k * 7.3 + 0.5, 3.1, 1, s + 900), D = (k, a, b) => a + Math.floor(V(k) * 0.999 * (b - a + 1));
    // o templo: a rotunda, a nave que vai para o sul e os dois braços; em volta, o platô e o barranco com o rio seco
    const R = D(1, 20, 24) / 2, nave = { x: 35, y: 36, w: 10, h: 17 }, yO = D(2, 18, 25), yL = D(3, 18, 25), xO = D(4, 11, 15), wL = D(5, 15, 19), bO = { x: xO, y: yO, w: 30 - xO, h: 10 }, bL = { x: 50, y: yL, w: wL, h: 10 }, em = (q, x, y, f) => x > q.x - f && x < q.x + q.w + f && y > q.y - f && y < q.y + q.h + f, rot = (x, y) => Math.hypot(x - cx, y - cy);
    const noTemplo = (x, y, f) => rot(x, y) < R + (f || 0) || em(nave, x, y, f || 0) || em(bO, x, y, f || 0) || em(bL, x, y, f || 0), plato = (x, y) => Math.hypot((x - 40) / 33, (y - 31) / 25.5) + (ruido(x, y, 7, s + 1) - 0.5) * 0.3, vala = [[0, 61], [12, 59.5], [24, 61.5], [38, 60.6], [52, 61.8], [66, 59.4], [80, 61]], dV = (x, y) => distLinha(vala, x, y) + (ruido(x, y, 3, s + 7) - 0.5) * 1.4;
    K.alt((x, y) => { if (dV(x, y) < 2.6) return -2; if (dV(x, y) < 3.8) return -1; if (rot(x, y) < R + 0.6) return 3; if (noTemplo(x, y, 0.6)) return 2; const q = plato(x, y); return q < 0.98 ? 1 : y < 14 && ruido(x, y, 9, s + 9) > 0.45 ? 2 : 0; });
    // o mármore rachado, com o mato entrando pelas falhas
    K.chao((x, y) => { const v = ruido(x, y, 3.4, s + 13) * 0.6 + ruido(x, y, 1.3, s + 17) * 0.4; if (dV(x, y) < 2.4) return ruido(x, y, 4, s + 19) > 0.6 ? 'l' : 'G'; if (dV(x, y) < 3.9) return 'G'; if (rot(x, y) < R) return v > 0.66 ? 'g' : v > 0.58 ? 'p' : 'D'; if (em(nave, x, y, 0) || em(bO, x, y, 0) || em(bL, x, y, 0)) return v > 0.63 ? 'g' : v > 0.55 ? 't' : 'p'; if (plato(x, y) < 0.9) return ruido(x, y, 5, s + 23) > 0.5 ? 't' : ruido(x, y, 4, s + 25) > 0.55 ? 'l' : 'g'; return ruido(x, y, 8, s + 27) > 0.56 ? '.' : 'g'; });
    const via = [[42, H], [40.5, 65], [cx, 58], [cx, 50], [cx, 38]]; K.via(via, 2.6, 'e', 'gtlj.p'); K.via([[cx, 55], [25, 52], [18, 44]], 1.7, 'e', 'gtl.'); K.via([[cx, 55], [55, 52], [62, 43]], 1.7, 'e', 'gtl.'); K.livraCaminho(via, 1.6); degraus(K, [[cx, 58], [cx, 20]], 5);
    // as paredes do templo: pedaços de pé, pedaços caídos
    const cai = (x, y) => ruido(x, y, 5, s + 31) > 0.66, ent = (x, y) => K.O.push(['R', Math.round(x * 10) / 10, Math.round(y * 10) / 10, 0.35 + r() * 0.35]);
    const trecho = (pts, alt) => { let cur = []; const fecha = () => { if (cur.length > 1) muralha(K, cur, { est, alt: alt * (0.7 + r() * 0.45), larg: 1.05 }); cur = []; }; for (let i = 0; i + 1 < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / 1.5)); for (let k = i ? 1 : 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, y = ay + (by - ay) * k / n; if (cai(x, y)) { fecha(); if (r() < 0.8) ent(x + (r() - 0.5) * 1.6, y + (r() - 0.5) * 1.6); } else cur.push([x, y]); } } fecha(); };
    const arco = (a, b) => { const l = [], n = Math.ceil(Math.abs(b - a) * 4); for (let k = 0; k <= n; k++) { const t = a + (b - a) * k / n; l.push([cx + Math.cos(t) * R, cy + Math.sin(t) * R]); } return l; }; const brecha = -1.25, dois = o.entradas > 1;      // (a brecha do fundo)
    if (dois) { trecho(arco(-Math.PI + 0.48, brecha - 0.2), 2); trecho(arco(brecha + 0.2, -0.48), 2); } else trecho(arco(-Math.PI + 0.48, -0.48), 2); trecho(arco(0.48, 1.08), 1.7); trecho(arco(Math.PI - 1.08, Math.PI - 0.48), 1.7);
    trecho([[nave.x, 37], [nave.x, 53]], 1.4); trecho([[nave.x + nave.w, 37], [nave.x + nave.w, 53]], 1.4); trecho([[30, yO], [xO, yO], [xO, yO + 10], [30, yO + 10]], 1.5); trecho([[50, yL], [50 + wL, yL], [50 + wL, yL + 10], [50, yL + 10]], 1.5);
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + 0.26, x = cx + Math.cos(a) * 7.4, y = cy + Math.sin(a) * 7.4; if (Math.abs(x - cx) < 1.6 && y > cy) continue; if (r() < 0.7) torre(K, x, y, 0.6, 'r', 0.5 + r() * 1.7, est); else ent(x, y); }
    for (let y = 39; y < 53; y += 3.4) for (const x of [36.9, 43.1]) if (r() < 0.75) torre(K, x, y, 0.5, 'r', 0.4 + r() * 1.3, est); else ent(x, y);
    // a brecha: o entulho e a trilha por trás
    const bx = cx + Math.cos(brecha) * R, by = cy + Math.sin(brecha) * R; if (dois) { for (let k = 0; k < 7; k++) ent(bx + (r() - 0.5) * 4, by + (r() - 0.5) * 2.6); K.via([[bx, by + 2], [bx + 2, by - 4], [bx + 9, by - 8], [bx + 14, 0]], 1.2, 't', 'g.p'); K.marca('interesse', bx, by, 'A brecha no fundo', 'A parede caiu aqui: dá para entrar pelo entulho, longe do portão.'); }
    // a marca: o disco da lua, partido, que ainda flutua no meio da rotunda
    if (K.S.marca) K.S.marca(K, cx, cy); else { K.O.push(['O', cx, cy, 5.2, 1], ['run', cx, cy, 3.6, '#bfe6ff', 8], ['disco', cx, cy - 2, 2.3, '#cfe6f6']); K.tapa(cx, cy, 2.2); } p.entradas.push({ x: cx - 9, y: cy - 1, n: 'A escada da cripta (desce)', gera: { t: 'masmorra', m: 'cripta', n: 1, tam: 'medio', e: 'comum', s: (KIT().sub(seed, 57) % 2147483000) + 1 } });
    // quem ocupou: a paliçada que fecha o que caiu, as torres de madeira, a ponte e as salas remendadas
    const pal = (pts, vaos) => { K.O.push(['pal', 0.7, [].concat(...pts.map(q => q.map(v => Math.round(v * 10) / 10))), vaos || [], 1.1]); paredes(K, pts, false, vaos); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (distLinha(pts, i + 0.5, j + 0.5) < 0.8) K.ocupa(i, j, 1, 1); };
    const p1 = D(6, 6, 12), p2 = D(7, 67, 74), p3 = D(8, 50, 54), p4 = D(9, 49, 54); pal([[xO, yO + 11], [p1 + 0.5, 38], [p1, 46], [p1 + 4, p3], [24, 56.4], [cx - 3, 56.8]]); pal([[cx + 3, 56.8], [55, 56.4], [p2 - 4, p4], [p2, 45], [p2 - 1.5, 37], [50 + wL, yL + 10.8]]);
    const torreMad = (x, y) => torre(K, x, y, 1.5, 'q', 2.5, 'madeira', 'tabua'); torreMad(cx - 4, 56.6); torreMad(cx + 4, 56.6); torreMad(p1 + 0.3, 42); torreMad(p2 - 0.6, 42); if (V(10) < 0.6) torreMad(50 + wL + 1.5, yL - 1); else torreMad(xO - 1.5, yO - 1); p.objetos.push({ id: 'portaoMadeira', x: cx - 1, y: 56, s: 2 }); K.O.push(['B', cx, 57.6, cx + 0.3, 64.6, 'madeira', 2.6]);
    casa(K, xO + 2, yO + 2, 12, 7, { frente: 's', corredor: false, entrada: 'comandante', min: 6, max: 6, papeis: ['cofreForte'], janelas: false, pisoBase: 'madeira' }, { alt: 2, nome: 'O covil do chefe', porao: ['adega', 'cela', 'tunel'] }); casa(K, 52, yL + 2, 11, 7, { frente: 's', corredor: false, entrada: 'refeitorio', min: 5, max: 6, papeis: ['cozinha'], janelas: false, pisoBase: 'madeira' }, { alt: 2 });
    for (const [id, x, y, t, rot2] of [['fogueira', 39, 45, 2], ['tronoOssos', 38, 19, 2], ['totem', 35, 20, 1], ['totem', 44, 20, 1], ['tamborGuerra', 34, 31, 1], ['tamborGuerra', 45, 31, 1], ['estandarte', 36, 37, 1], ['estandarte', 43, 37, 1], ['jaula', 58, 38, 2], ['jaula', 61, 38, 2], ['jaula', 58, 41, 2], ['troncoCastigo', 64, 41, 1], ['caldeirao', 41, 48, 1], ['barraca', 17, 40, 2], ['barraca', 21, 38, 2], ['barraca', 14, 45, 2], ['barraca', 19, 47, 2], ['barraca', 25, 43, 2], ['barracaRasgada', 28, 47, 2], ['fogueira', 21, 43, 1], ['barraca', 60, 47, 2], ['barraca', 55, 49, 2], ['barraca', 65, 46, 2], ['fogueira', 60, 45, 1], ['bandeirolas', 25, 49, 2], ['cavalosFrisa', 30, 53, 2], ['cavalosFrisa', 48, 53, 2], ['cavalosFrisa', 35, 65, 2], ['cavalosFrisa', 45, 65, 2], ['barrisPolvora', 50, 41, 1], ['mesaJogo', 24, 41, 1], ['carrocaQuebrada', 49, 45, 2], ['estatuaSemCabeca', 32, 40, 2], ['estatuaSemCabeca', 47, 38, 2], ['braseiro', 37, 54, 1], ['braseiro', 42, 54, 1], ['ossosChao', 57, 36, 1], ['bauAberto', 41, 19, 1]]) { const bar = /^barraca|jaula|fogueira|caldeirao|carroca/.test(id) && y > 36 && !(x > 34 && x < 46), dx = bar ? K.ri(-3, 3) : 0, dy = bar ? K.ri(-2, 3) : 0; if (!objeto(K, id, x + dx, y + dy, t, rot2)) objeto(K, id, x, y, t, rot2); }
    const campo = (x, y) => plato(x, y) < 0.95 && !noTemplo(x, y, 1.5) && dV(x, y) > 5 && y > 33 && y < 55; espalha(K, 34, [['caixote', 1], ['barril', 1], ['ossada', 1], ['cranios', 1], ['pilhaLenha', 1, 'r'], ['pele', 1, 'r'], ['armasCaidas', 1], ['garrafasChao', 1]], campo); espalha(K, 14, [['colunaQuebrada', 1, 'r'], ['escombros', 1], ['cogumelos', 1], ['ossosChao', 1, 'r'], ['arbusto', 1]], (x, y) => noTemplo(x, y, 0));
    mata(K, 10, (x, y) => rot(x, y) > 9 && noTemplo(x, y, 3) && !noTemplo(x, y, 0.8)); mata(K, 130, (x, y) => (plato(x, y) > 1.02 || y < 13) && dV(x, y) > 4.6 && distLinha(via, x, y) > 3 && Math.hypot(x - bx - 6, y - by + 6) > 5); mata(K, 16, (x, y) => dV(x, y) > 0.6 && dV(x, y) < 3 && Math.abs(x - cx) > 3, 'pedra');
    p.chegada = [42, H - 1]; p.bioma = 'floresta'; p.nomeForte = 'Templo ocupado'; return K;
  }

  /* ---------------- fechar o plano: o pixel do térreo e os andares ---------------- */
  const PISO = { calcada: 'P', pedra: 'P', lajes: 'P', laje: 'C', madeira: 'w', terra: 'e', grama: 'g', horta: 'F', ladrilho: 'X' }, PISO_SALA = [[/cozinha|banheiro/, 'X'], [/biblioteca|escritorio|reuniao|quartoSenhor|comandante/, 'H'], [/capela|salao$|menagem/, 'D'], [/tavernaSalao|dormitorio|criados|quarto$|^sala$|deposito|refeitorio/, 'w'], [/estabulo/, 'e'], [/treino/, 'A']];
  function fechaPx(K, bio) {
    const { p } = K; const O = K.O; for (const d of p.pintados) if (d.k === 'piso' && d.w > 0) K.ret(d.x, d.y, d.w, d.h, PISO[d.tipo] || 'C'); for (const q of p.salas) { const m = PISO_SALA.find(z => z[0].test(q.papel || '')); if (m && q.papel !== 'menagem') K.ret(q.x, q.y, q.w, q.h, m[1]); }
    for (const d of p.pintados) if (d.k === 'tapete' && d.w >= 0.8 && d.h >= 0.8) O.push(['G', d.x, d.y, d.x + d.w, d.y + d.h, d.cor || (POVOS[p.povo] || {}).tap || '#7a1c26']);
    const px = { v: 1, q: Q, W: K.W, H: K.H, c: PixelMapa.encodar(K.C), o: O.filter(o => o[0] !== 'O'), n: 1, muros: 1, semTeto: 1, fa: FA }; if (K.semNeve) px.semNeve = 1; for (const o of O) if (o[0] === 'O') px.o.push(['O', o[1], o[2], o[3]]);
    const a = PixelMapa.altCod(K.A); if (a) px.alt = a; if (bio) px.bios = [[bio, 0, 0, K.W, K.H]]; if (['primavera', 'outono', 'inverno'].includes(p.estacao)) px.est = p.estacao; p.pxPronto = px;
  }
  function andar(K0, o, a, nivel, chave, salas, escs) {
    const m = 2, { rect } = a, W = rect.w + m * 2, H = rect.h + m * 2, K = F().plano('forte', W, H, KIT().sub(o.seed, 300 + chave), Object.assign({ guardas: 'normal' }, o)); K.p.guardas_ = 'normal'; K.W = W; K.H = H; K.sd = 1; K.C = new Uint8Array(W * Q * H * Q).fill(cod(nivel < 0 ? 'K' : 'k')); K.A = new Int8Array(W * Q * H * Q); K.O = []; K.S = K0.S; K.p.povo = K0.p.povo;
    K.ret = (x, y, w, h, mt) => { for (let j = Math.max(0, Math.round(y * Q)); j < Math.min(H * Q, Math.round((y + h) * Q)); j++) for (let i = Math.max(0, Math.round(x * Q)); i < Math.min(W * Q, Math.round((x + w) * Q)); i++) if (mt) K.C[j * W * Q + i] = cod(mt); };
    const loc = ([x, y]) => [x - rect.x + m, y - rect.y + m]; for (const e of escs) { e.l = loc(e.em); K.reserva.add(e.l.join(',')); }
    const B = F().predio(K, m, m, rect.w, rect.h, { portaFrente: false, fundosPorta: false, janelas: nivel > 0, corredor: rect.h >= 9, larg: 2, min: 4, max: 6, extra: 0.25, pisoBase: nivel < 0 ? 'laje' : 'madeira', entrada: salas[0], papeis: salas.slice(1), resto: [nivel < 0 ? 'deposito' : salas.includes('dormitorio') ? 'dormitorio' : 'quarto'], trancar: ['cofreForte', 'cela'], nivelSala: 'dificil' });
    for (const q of B.salas) F().mobiliar(K, q); for (const e of escs) K.p.objetos.push({ id: 'escada', x: e.l[0], y: e.l[1], s: 1, para: e.para, n: e.n, rot: e.sobe ? 180 : 0 });
    K.p.nivel = nivel; K.p.chave = chave; K.p.origem = [rect.x - m, rect.y - m]; K.p.nomeAndar = `${a.nome}: ${nivel < 0 ? 'porão' : nivel + 'º andar'}`; K.p.fundo = nivel < 0 ? 'rocha' : 'telhado'; fechaPx(K); if (nivel < 0) K.p.pxPronto.sub = 1; return F().fim(K.p, 'forte', o);
  }
  // o forte espelhado: a mesma lógica, o outro lado do mapa
  function espelha(K) {
    const { p, W, H } = K, L = { o: 'l', l: 'o' }, par = l => l.map((v, i) => (i % 2 ? v : W - v)), n2 = W * Q; for (const G of [K.C, K.A]) for (let j = 0; j < H * Q; j++) G.subarray(j * n2, (j + 1) * n2).reverse();
    for (const o of K.O) { if (o[0] === 'mf') { o[3] = par(o[3]); o[4] = o[4].map(g => [W - g[0], g[1], g[2]]); } else if (o[0] === 'pal') { o[2] = par(o[2]); o[3] = o[3].map(g => [W - g[0], g[1], g[2]]); } else if (['E', 'B', 'G', 'fac', 'fal', 'arc'].includes(o[0])) { const a = W - o[1], b = W - o[3]; if (o[0] === 'B') { o[1] = a; o[3] = b; } else { o[1] = Math.min(a, b); o[3] = Math.max(a, b); } if (o[0] === 'E' && L[o[7]]) o[7] = L[o[7]]; } else { o[1] = W - o[1]; if (o[0] === 'tf') o[8] = 180 - o[8]; if (o[0] === 'cp') o[3] = -o[3]; if (o[0] === 'chi') o[6] = -o[6]; } }
    for (const w of p.paredes) { const a = w.x1; w.x1 = W - w.x2; w.x2 = W - a; const b = w.y1; if (w.x1 !== w.x2) { w.y1 = w.y2; w.y2 = b; } } for (const o of p.objetos) { const r0 = (((o.rot || 0) % 360) + 360) % 360, dt = r0 === 90 || r0 === 270, w = o.fw ? (dt ? o.fh : o.fw) : o.s || 1; o.x = W - o.x - w; if (r0 && r0 !== 180) o.rot = 360 - r0; }
    for (const q of p.salas) q.x = W - q.x - q.w; for (const d of p.pintados) if (d.w > 0) d.x = W - d.x - d.w; for (const e of p.entradas.concat(p.marcas)) e.x = W - e.x - 1; p.chegada[0] = W - p.chegada[0];
    for (const a of K.andares_) { a.rect.x = W - a.rect.x - a.rect.w; for (const k in a.E) a.E[k] = [W - a.E[k][0] - 1, a.E[k][1]]; }
  }
  const GERA = { montanha, morro, ruina };
  // o chão e as árvores do lugar onde o povo mora
  function veste(K, planta) {
    const S = K.S; if (S.mat) { const m = new Uint8Array(256).map((_, i) => i); for (const k in S.mat) m[cod(k)] = cod(S.mat[k]); for (let i = 0; i < K.C.length; i++) K.C[i] = m[K.C[i]]; }
    if (S.arv) { let n = 0; K.O = K.O.filter(q => q[0] !== 'T' || q[5] || (S.poucas ? n++ % S.poucas === 0 : true)); for (const q of K.O) if (q[0] === 'T' && !q[5]) { const v = S.arv[Math.floor(ruido(q[1], q[2], 1, K.sd + 5) * 0.999 * S.arv.length)]; q[4] = v; if (v === 5) q[3] = Math.round(q[3] * 150) / 100; } }
    for (const q of K.O) if (q[0] === 'T') q.length = 5; if (planta !== 'montanha') { K.p.bioma = S.bioma; K.semNeve = 1; } if (K.depois) K.depois();
  }
  function gerar(o) {
    o = Object.assign({ planta: 'montanha' }, o); o.seed = (Math.round(Number(o.seed)) >>> 0) || 1; if (!GERA[o.planta]) o.planta = 'montanha'; if (!POVOS[o.povo]) o.povo = POVO_DA[o.planta]; const K = GERA[o.planta](o), p = K.p; p.povo = o.povo; if (o.povo !== POVO_DA[o.planta] || !p.nomeForte) p.nomeForte = K.S.nome; veste(K, o.planta); if (o.espelho != null ? o.espelho : Math.imul(o.seed, 2654435761) >>> 31) espelha(K); p.chave = 0; p.nivel = 0; p.origem = [0, 0]; p.planta = o.planta;
    const lista = []; let base = 1;
    for (const a of K.andares_) {
      const n = a.cima.length, ch = i => (i === 0 ? 0 : i < 0 ? base + 9 : base + i - 1), pos = i => (i % 2 ? a.E.sobe : a.E.sobe2);
      if (n) p.objetos.push({ id: 'escada', x: a.E.sobe[0], y: a.E.sobe[1], s: 1, para: ch(1), n: 'Escada que sobe', rot: 180 }); if (a.porao) p.objetos.push({ id: 'escada', x: a.E.desce[0], y: a.E.desce[1], s: 1, para: ch(-1), n: 'Escada que desce' });
      for (let i = 1; i <= n; i++) lista.push(andar(K, o, a, i, ch(i), a.cima[i - 1], [{ em: pos(i), para: ch(i - 1), n: 'Escada que desce', sobe: false }].concat(i < n ? [{ em: pos(i + 1), para: ch(i + 1), n: 'Escada que sobe', sobe: true }] : [])));
      if (a.porao) lista.push(andar(K, o, a, -1, ch(-1), a.porao, [{ em: a.E.desce, para: 0, n: 'Escada que sobe', sobe: true }])); base += 10;
    }
    fechaPx(K, p.bioma); F().fim(p, 'forte', o); p.andares = lista; return p;
  }

  /* ---------------- a cena: o térreo e, ao lado, os andares ---------------- */
  // onde cada plano fica: os andares em colunas, à direita do térreo
  function arruma(p) { const pos = new Map([[0, [0, 0]]]); let x = p.W + 3, y = 0, larg = 0, H = p.H; for (const q of p.andares || []) { if (y && y + q.H > p.H) { x += larg + 2; y = 0; larg = 0; } pos.set(q.chave, [x, y]); y += q.H + 3; larg = Math.max(larg, q.W); H = Math.max(H, y - 3); } return { pos, W: (p.andares || []).length ? x + larg + 1 : p.W, H }; }
  async function criar(p, nome, ex) {
    ex = Object.assign({}, ex, { _semFundo: true, pixel: true }); const tom = TONES.find(t => t.id === ex.hora) || TONES[0], sc = newScene(String(nome || '').trim().slice(0, 60) || p.nomeForte), c = sc.cell, { pos, W, H } = arruma(p); if (typeof ex.id === 'string' && /^[A-Za-z0-9_-]{1,60}$/.test(ex.id) && !Store.S.scenes[ex.id]) sc.id = ex.id;
    const planos = [p].concat(p.andares || []), ids = {}, porId = {}, rasc = planos.map(q => { const r = newScene('rascunho'); r.cell = c; ids[q.chave] = r.id; porId[r.id] = q; return [q, r]; }); for (const [q, r] of rasc) await F().montar(r, q, ex, tom, ids);
    sc.cols = W; sc.rows = H; for (const k of ['tone', 'light', 'weather', 'bgColor']) sc[k] = JSON.parse(JSON.stringify(rasc[0][1][k])); sc.fog.dynamic = true; sc.fog.explored = true; const salas = [];
    for (const [q, r] of rasc) {
      const [dx, dy] = pos.get(q.chave);
      for (const k of ['tokens', 'walls', 'lights', 'shapes', 'effects']) for (const o of r[k] || []) {
        if (o.cena && porId[o.cena]) { const d = porId[o.cena], [ex2, ey2] = pos.get(d.chave), gx = o.x / c + q.origem[0], gy = o.y / c + q.origem[1]; o.leva = { x: (gx - d.origem[0] + ex2) * c, y: (gy - d.origem[1] + ey2) * c, nome: d.nomeAndar || 'térreo', sobe: (d.nivel || 0) > (q.nivel || 0) }; delete o.cena; }
        for (const z of ['x', 'x1', 'x2']) if (Number.isFinite(o[z])) o[z] += dx * c; for (const z of ['y', 'y1', 'y2']) if (Number.isFinite(o[z])) o[z] += dy * c; sc[k].push(o); }
      for (const s2 of (r.comodos && r.comodos.salas) || []) salas.push(Object.assign({}, s2, { x: s2.x + dx, y: s2.y + dy })); if (q !== p) beiraDoAndar(sc, dx, q.W, q.H, q.nomeAndar, q.nivel, true, dy);
    }
    sc.comodos = Object.assign({}, rasc[0][1].comodos, { salas }); sc.px = PixelMapa.juntar(planos.map(q => q.pxPronto), planos.map(q => pos.get(q.chave)), W, H); if (ex.hora === 'noite' || ex.hora === 'breu') sc.px.noite = 1; sc.px.semTeto = 1; sc.px.fa = FA; if (p.pxPronto.semNeve) sc.px.semNeve = 1; sc.bgColor = '#16151a'; normalizeScene(sc); Store.addScene(sc); Persist.scene(sc.id); Persist.meta(); return sc;
  }
  function resumo(p) { const n = (p.andares || []).length, sal = [p].concat(p.andares || []).reduce((m, q) => m + q.salas.filter(z => z.papel !== 'corredor').length, 0); return [(PLANTAS.find(z => z[0] === p.planta) || [])[1], (POVOS[p.povo] || {}).n, `${p.W} × ${p.H} quadrados`, `${sal} salas mobiliadas`, n ? `${n} ${n === 1 ? 'andar' : 'andares'} além do térreo` : ''].filter(Boolean).join(' · '); }
  /* ---------------- a aba da janela "Gerar um lugar…" ---------------- */
  // o terreno escolhe a planta (sem terreno, a casa do povo); o mestre pode trocar tudo
  const TERRENOS = [['auto', 'O do povo', ''], ['montanha', 'Montanha', 'montanha'], ['encosta', 'Encosta', 'degraus'], ['morro', 'Morro', 'morro'], ['campo', 'Campo aberto', 'estrela'], ['pradaria', 'Pradaria', 'roda'], ['mata', 'Mata', 'ruina'], ['agua', 'Lago ou mar', 'triangulo'], ['desfiladeiro', 'Desfiladeiro', 'ponte']], ENTRADAS = [[1, 'Só o portão'], [2, 'Portão e outra']];
  const plantaDe = st => (st.planta !== 'auto' ? st.planta : (TERRENOS.find(t => t[0] === st.terreno) || [])[2] || POVOS[st.povo].pl), DO_HEX = [[/montanha|neve|geleira|lava|tundra|cristais/, 'montanha'], [/floresta|selva|pantano|cogumelos|enxofre|corrompida/, 'mata'], [/savana/, 'pradaria'], [/costa|manguezal/, 'agua'], [/deserto|sal/, 'campo']], doHex = t => (DO_HEX.find(x => x[0].test(t)) || [0, 'morro'])[1];
  const valido = (l, v, d) => (l.some(x => x[0] === v) ? v : d), PL = () => [['auto', 'O terreno escolhe']].concat(PLANTAS), PV = () => Object.keys(POVOS).map(k => [k, POVOS[k].n]);
  function previa(cv, p, maxW, maxH) {
    const cell = Math.max(5, Math.floor(Math.min((maxW || 640) / p.W, (maxH || 460) / p.H))), f = Desenhista.pega(Object.assign({}, p.pxPronto, { pv: 1 })); if (!f) { cv.width = p.W * cell; cv.height = p.H * cell; const g1 = cv.getContext('2d'); g1.fillStyle = '#1b2029'; g1.fillRect(0, 0, cv.width, cv.height); return { cell }; } const k = f.width / p.W, o = document.createElement('canvas'); o.width = f.width; o.height = f.height; const g0 = o.getContext('2d'); g0.drawImage(f, 0, 0);
    for (const q of p.objetos) if (Props.P[q.id]) { try { Props.desenhar(g0, q.id, q.x, q.y, q.fw || q.s || 1, q.fh || q.s || 1, q.rot || 0, k); } catch (e) { /* um objeto estranho não para a prévia */ } }
    if (!p.semTampa) for (const te of f._tetos || []) if (te.solto) g0.drawImage(te.cv, te.ax, te.ay);      // (lote 497) os prédios da ruína, por fora
    cv.width = p.W * cell; cv.height = p.H * cell; const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(o, 0, 0, cv.width, cv.height); return { cell };
  }
  const LUGAR = { id: 'forte', n: 'Forte', aceitaEstacao: true, previaPx: true,      // (previaPx: a prévia já sai em pixel)
    padrao: () => { const o = App.opt; return { povo: valido(PV(), o.forPovo, 'coroa'), terreno: valido(TERRENOS, o.forTer, 'auto'), planta: valido(PL(), o.forPlanta, 'auto'), entradas: o.forEnt === 1 ? 1 : 2 }; },
    controles(st, K, mudou) {
      const muda = (k, v) => { st[k] = v; if (k === 'povo' || k === 'terreno') st.planta = 'auto'; App.opt.forPovo = st.povo; App.opt.forTer = st.terreno; App.opt.forPlanta = st.planta; App.opt.forEnt = st.entradas; mudou(true); };
      return h('div', { class: 'ger-c' }, K.field('De quem é o forte', K.seg('for-povo', st.povo, PV(), v => muda('povo', v)), 'stack'), K.field('Onde o forte fica', K.seg('for-ter', st.terreno, TERRENOS.map(t => [t[0], t[1]]), v => muda('terreno', v)), 'stack'),
        K.field('A planta', K.seg('for-planta', st.planta, PL().map(t => [t[0], t[1], null, t[2]]), v => muda('planta', v)), 'stack'), K.field('Entradas', K.seg('for-ent', st.entradas, ENTRADAS, v => muda('entradas', v)), 'stack'));
    },
    opcoesDe: st => ({ povo: st.povo, terreno: st.terreno, planta: st.planta, entradas: st.entradas }), aplicarOpcoes(st, o) { st.povo = valido(PV(), o.povo, st.povo); st.terreno = valido(TERRENOS, o.terreno, st.terreno); st.planta = valido(PL(), o.planta, st.planta); if (o.entradas === 1 || o.entradas === 2) st.entradas = o.entradas; },
    preencherHex(st, hex) { if (hex && hex.ter) st.terreno = doHex(String(hex.ter)); },
    gerar: (st, comum) => gerar({ planta: plantaDe(st), povo: st.povo, entradas: st.entradas, seed: comum && comum.seed, estacao: comum && comum.estacao }), previa, resumo: p => resumo(p) + '.', nomePadrao: p => p.nomeForte, criar,
    partes: () => [], parteEm: () => null, nomeDaParte: () => '', formaDaParte: () => [], travada: () => false, alternar: (p, parte, trava) => trava, quantasTravadas: () => 0, baseDe: () => null, travaDe: () => null,
    relevoTxt: 'Com relevo', dica: '"Gerar outro" sorteia outro forte com a mesma planta: muda o contorno, as torres e as salas.', nota: 'Sai uma cena nova, já mobiliada. Os andares e o porão ficam à direita, na mesma cena: a escada leva de um ao outro. O relevo é só desenho: a altura você calcula nos dados. O jeito do forte vem do povo, não do Estilo do bloco Ambiente.',
    feito: sc => `"${sc.name}" criada: os portões abrem com dois cliques, e os andares estão à direita do mapa.` };
  // (lote 465) as outras plantas e os outros povos entram por aqui (10gcb)
  const kit = { fechaPx, andar, espelha, criar, previa, ruido, dentroPoli, distSeg, distLinha, novo, paredes, muralha, torre, casa, degraus, objeto, espalha, emSala, mata }, junta = (id, n, tx, povo, fn) => { PLANTAS.push([id, n, tx]); POVO_DA[id] = povo; GERA[id] = fn; };
  return { kit, junta, PLANTAS, POVOS, POVO_DA, TERRENOS, LUGAR, gerar, criar, resumo, arruma };
})();
