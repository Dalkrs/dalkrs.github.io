/* ---------------------------------------------------------------
   6z2. OS BICHOS EM PIXEL (lote 423)
   Os animais e os monstrinhos são enfeites do mapa em pixel (peças 'bicho' no plano), não tokens:
   [ 'bicho', x, y, espécie, direção (0 norte, 1 leste, 2 sul, 3 oeste), cor (o número da pelagem), ficha? ]
   A ficha (o bicho do Criador de bichos) vai dentro da peça: o desenho sai igual para todos, sem depender da máquina.
   · o desenho: de cima, com a luz do noroeste, o contorno escuro e três quadros (parado; o rabo ou as asas; pastando,
     bicando ou amassando); cada bicho tem o tempo dele, então não mexem todos juntos;
   · a sombra no chão, embaixo;
   · "Os bichos andam" (a aba Cena, do mestre): cada um passeia em volta de onde está e foge quando um token chega perto
     (sem entrar na água, na rocha nem em cima de casa).
   --------------------------------------------------------------- */
const Bichos = (() => {
  /* as fichas: forma ('quad' quatro patas, 'ave', 'gota', 'aranha', 'voador', 'bipede', 'cogumelo'), L (o comprimento,
     em quadrados), Wd (a largura, parte do comprimento), cab (a cabeça), pesc (o pescoço), focinho (a cabeça comprida),
     rabo, orelha, as cores (c1 o corpo, c2 a barriga e as manchas, c3 o detalhe), manchas, lã, olhos, corOlho, pasta */
  const ESPECIES = {
    cavalo: { n: 'Cavalo', forma: 'quad', L: 1.7, Wd: 0.3, cab: 0.17, pesc: 0.16, focinho: 1, rabo: 'tufo', orelha: 'pontuda', c3: '#2a1a10', pasta: 1,
      cores: [['#8a5a32', '#6a4224'], ['#2c2624', '#1c1816'], ['#e8e2d6', '#c9c0b0'], ['#b0703a', '#e8e2d6', 1], ['#9a9490', '#7a7470']] },
    porco: { n: 'Porco', forma: 'quad', L: 0.95, Wd: 0.56, cab: 0.3, pesc: 0, rabo: 'enrolado', orelha: 'caida', c3: '#c66a7a', focinhoPorco: 1, pasta: 1,
      cores: [['#eaa4a8', '#d08a90'], ['#5a4a48', '#3e3230'], ['#eaa4a8', '#3e3230', 1]] },
    cachorro: { n: 'Cachorro', forma: 'quad', L: 0.85, Wd: 0.36, cab: 0.28, pesc: 0.06, rabo: 'fino', orelha: 'caida', c3: '#3a2a20',
      cores: [['#b07a40', '#8a5a2c'], ['#2c2624', '#e8e2d6', 1], ['#e8e2d6', '#b07a40', 1], ['#d8b070', '#b08c50']] },
    galinha: { n: 'Galinha', forma: 'ave', L: 0.45, Wd: 0.6, cab: 0.32, rabo: 'leque', orelha: 'crista', c3: '#d83a2a', pasta: 1,
      cores: [['#f2eee4', '#d8d0c0'], ['#b0662c', '#8a4a1e'], ['#2c2624', '#4a3e38']] },
    vaca: { n: 'Vaca', forma: 'quad', L: 1.6, Wd: 0.42, cab: 0.22, pesc: 0.08, focinho: 1, rabo: 'tufo', orelha: 'chifre', c3: '#e8dcc0', pasta: 1,
      cores: [['#f2eee4', '#2c2624', 1], ['#8a5a32', '#f2eee4', 1], ['#5a3a22', '#4a2e1a']] },
    ovelha: { n: 'Ovelha', forma: 'quad', L: 0.95, Wd: 0.56, cab: 0.2, pesc: 0.04, rabo: 'curto', orelha: 'caida', la: 1, c3: '#3a3030', pasta: 1,
      cores: [['#ece6da', '#d2cab8'], ['#4a4240', '#3a3230']] },
    cabra: { n: 'Cabra', forma: 'quad', L: 0.85, Wd: 0.36, cab: 0.2, pesc: 0.1, focinho: 1, rabo: 'curto', orelha: 'chifre', c3: '#d8ccb0', pasta: 1,
      cores: [['#cfc2a8', '#a89a80'], ['#f2eee4', '#d8d0c0'], ['#5a4a3a', '#3e3228']] },
    gato: { n: 'Gato', forma: 'quad', L: 0.55, Wd: 0.36, cab: 0.36, pesc: 0, rabo: 'longo', orelha: 'pontuda', c3: '#3a2a20',
      cores: [['#d8a050', '#b07a30'], ['#3a3438', '#2a2428'], ['#9a9490', '#e8e2d6', 1], ['#f2eee4', '#d8a050', 1]] },
    slime: { n: 'Slime', forma: 'gota', L: 0.7, Wd: 1, olhos: 2, corOlho: '#1a1a1a', cores: [['#6ad85a', '#3a9a3a'], ['#5aa8e8', '#3a6ac0'], ['#e86a8a', '#b0405a']] },
    rato: { n: 'Rato gigante', forma: 'quad', L: 0.95, Wd: 0.36, cab: 0.28, pesc: 0.04, rabo: 'longo', orelha: 'redonda', c3: '#d8909a', corOlho: '#e8303a',
      cores: [['#6a625e', '#4a4440'], ['#4a3e34', '#342a22']] },
    morcego: { n: 'Morcego', forma: 'voador', L: 0.45, Wd: 0.5, cab: 0.4, orelha: 'pontuda', corOlho: '#f0d040', cores: [['#3a2a3a', '#22182a'], ['#5a4a3a', '#3a2e22']] },
    aranha: { n: 'Aranha', forma: 'aranha', L: 0.8, Wd: 0.6, olhos: 4, corOlho: '#e8303a', cores: [['#2a2226', '#4a3a40'], ['#5a3a1a', '#c09030', 1]] },
    cogumelo: { n: 'Cogumelo andante', forma: 'cogumelo', L: 0.6, Wd: 1, olhos: 2, corOlho: '#1a1a1a', cores: [['#d8302a', '#f2eee4'], ['#8a5ad8', '#f2e070'], ['#c09050', '#f2eee4']] },
    lobo: { n: 'Lobo', forma: 'quad', L: 1.1, Wd: 0.32, cab: 0.26, pesc: 0.08, focinho: 1, rabo: 'tufo', orelha: 'pontuda', c3: '#2a2a2e', corOlho: '#f0d040',
      cores: [['#6e6e74', '#4e4e54'], ['#3a3634', '#2a2624'], ['#d8d4cc', '#b0aca4']] },
    goblin: { n: 'Goblin', forma: 'bipede', L: 0.6, Wd: 0.6, olhos: 2, corOlho: '#f0d040', orelha: 'pontuda', c3: '#6a4a2a', cores: [['#6aa84a', '#4a8a34'], ['#8ab04a', '#6a903a']] },
  };
  const LISTA = Object.keys(ESPECIES).map(k => [k, ESPECIES[k].n]);
  const FORMAS = [['quad', 'Quatro patas'], ['ave', 'Ave'], ['gota', 'Gota (slime)'], ['aranha', 'Aranha'], ['voador', 'Voador'], ['bipede', 'Bípede'], ['cogumelo', 'Cogumelo']];
  const hx = s => { const v = parseInt(String(s || '#888888').slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
  const h32 = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // a ficha de uma peça: a espécie com a pelagem escolhida, ou a ficha do Criador
  function fichaDe(o) {
    const esp = ESPECIES[o[3]], custom = o[6] && typeof o[6] === 'object' ? o[6] : null;
    const base = custom ? Object.assign({ forma: 'quad', L: 0.9, Wd: 0.4, cab: 0.26, pesc: 0.06, rabo: 'fino', orelha: 'pontuda' }, custom) : Object.assign({}, esp || ESPECIES.cachorro);
    if (!custom) { const cs = base.cores || [['#888888', '#666666']], c = cs[Math.abs(o[5] | 0) % cs.length]; base.c1 = c[0]; base.c2 = c[1]; base.manchas = !!c[2]; }
    return base;
  }
  /* o desenho de frente para o norte, num quadro: 0 parado, 1 o rabo (ou as asas, ou as patas), 2 pastando (a cabeça
     baixa e mais para a frente) → um canvas */
  function quadroNorte(F, S, fr) {
    const Lp = Math.max(4, F.L * S), tam = Math.ceil(Lp * (F.forma === 'voador' ? 2.2 : F.forma === 'aranha' ? 1.9 : 1.5)) + 6, cv = document.createElement('canvas');
    cv.width = cv.height = tam;
    const g = cv.getContext('2d'), im = g.createImageData(tam, tam), D = im.data, M = new Uint8Array(tam * tam), C = new Array(tam * tam);
    const cx = tam / 2, cy = tam / 2, c1 = hx(F.c1), c2 = hx(F.c2), c3 = hx(F.c3 || F.c2), cO = hx(F.corOlho || '#141414');
    const put = (x, y, c, prio) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= tam || y >= tam) return; const k = y * tam + x; if (prio === undefined || !M[k] || prio) { M[k] = 1; C[k] = c; } };
    const elipse = (ex, ey, rx, ry, cor, fn) => { for (let y = Math.floor(ey - ry - 1); y <= ey + ry + 1; y++) for (let x = Math.floor(ex - rx - 1); x <= ex + rx + 1; x++) { const d = ((x + 0.5 - ex) / Math.max(0.5, rx)) ** 2 + ((y + 0.5 - ey) / Math.max(0.5, ry)) ** 2; if (d <= 1) put(x, y, fn ? fn(x, y, d) : cor, true); } };
    const linha = (x0, y0, x1, y1, cor, w) => { const L = Math.max(1, Math.hypot(x1 - x0, y1 - y0)); for (let t = 0; t <= L; t += 0.5) { const x = x0 + (x1 - x0) * t / L, y = y0 + (y1 - y0) * t / L; for (let a = 0; a < (w || 1); a++) put(x + a - ((w || 1) - 1) / 2, y, cor, true); } };
    // a luz: o corpo mais claro em cima à esquerda; as manchas; a lã
    const sombreia = (ex, ey, rx, ry, base, alt) => (x, y) => {
      const nx = (x + 0.5 - ex) / rx, ny = (y + 0.5 - ey) / ry, l = 1.08 - 0.22 * (nx + ny) * 0.7;
      let c = base;
      if (F.manchas && alt && Math.sin(x * 0.7 + F.L * 3) + Math.cos(y * 0.6) + (h32(x >> 2, y >> 2, 5) - 0.5) * 1.6 > 0.9) c = alt;
      if (F.la) { const b = h32(x >> 1, y >> 1, 7); return [c[0] * (b > 0.5 ? 1.08 : 0.92), c[1] * (b > 0.5 ? 1.08 : 0.92), c[2] * (b > 0.5 ? 1.08 : 0.92)]; }
      return [c[0] * l, c[1] * l, c[2] * l];
    };
    const f = F.forma;
    if (f === 'quad') {
      const rx = Math.max(1.5, F.Wd * Lp / 2), ry = Lp * 0.3, by = cy + Lp * 0.08;
      // as patas (os cascos ou as patas, aparecendo dos lados) e o rabo
      for (const sy of [-0.6, 0.6]) for (const sx of [-1, 1]) { const px = cx + sx * (rx + 0.2), py = by + sy * ry; put(px, py, c2); put(px, py + 1, c2); }
      const ry0 = by + ry, rb = F.rabo, w = fr === 1 ? 1.5 : 0;
      if (rb === 'tufo') { linha(cx, ry0, cx + w, ry0 + Lp * 0.22, c3, 2); linha(cx + w, ry0 + Lp * 0.22, cx + w * 1.6, ry0 + Lp * 0.3, c3, 1); }
      else if (rb === 'fino' || rb === 'longo') { const L2 = rb === 'longo' ? Lp * 0.45 : Lp * 0.28; linha(cx, ry0, cx + w * 1.5 + 1, ry0 + L2 * 0.6, F.rabo === 'longo' && F.c3 ? c3 : c2, 1); linha(cx + w * 1.5 + 1, ry0 + L2 * 0.6, cx + w * 2.5 - 1, ry0 + L2, F.rabo === 'longo' && F.c3 ? c3 : c2, 1); }
      else if (rb === 'enrolado') { const tx = cx + w * 0.5, ty = ry0 + 1.5; put(tx, ty, c3); put(tx + 1, ty, c3); put(tx + 1, ty + 1, c3); put(tx, ty + 1, c3); put(tx - 1, ty, c3); }
      else if (rb === 'curto') { put(cx, ry0 + 0.5, c2); put(cx, ry0 + 1.2, c2); }
      elipse(cx, by, rx, ry, null, sombreia(cx, by, rx, ry, c1, c2));
      // o pescoço e a cabeça (pastando: mais para a frente e um pouco menor)
      const pasta = fr === 2 && F.pasta, hr = Math.max(1.2, F.cab * Lp / 2) * (pasta ? 0.9 : 1), hy = by - ry - F.pesc * Lp - hr * (F.focinho ? 1.1 : 0.7) - (pasta ? 1.5 : 0);
      if (F.pesc) linha(cx, by - ry + 1, cx, hy + hr * 0.6, c1, Math.max(2, Math.round(hr * 1.2)));
      const hry = F.focinho ? hr * 1.45 : hr;
      elipse(cx, hy, hr, hry, null, sombreia(cx, hy, hr, hry, c1, null));
      if (F.focinho) elipse(cx, hy - hry * 0.55, hr * 0.7, hry * 0.45, null, () => [c1[0] * 0.82, c1[1] * 0.82, c1[2] * 0.82]);
      if (F.focinhoPorco) elipse(cx, hy - hr * 0.85, hr * 0.55, hr * 0.35, c3);
      if (F.la) elipse(cx, hy + hr * 0.2, hr * 0.8, hr * 0.8, null, () => c3);
      // a crina (do cavalo) no meio do pescoço
      if (F.c3 && F.rabo === 'tufo' && F.focinho && F.orelha === 'pontuda') linha(cx, by - ry + 1, cx, hy + 1, c3, 1);
      orelhas(hy, hr, hry);
      olhos(hy, hr, hry);
    } else if (f === 'ave') {
      const rx = F.Wd * Lp / 2, ry = Lp * 0.42, by = cy + Lp * 0.1;
      if (F.rabo === 'leque') for (let a = -2; a <= 2; a++) linha(cx, by + ry * 0.6, cx + a * 1.2 + (fr === 1 ? 1 : 0), by + ry + 2.5, c2, 1);
      elipse(cx, by, rx, ry, null, sombreia(cx, by, rx, ry, c1, c2));
      const bic = fr === 2 && F.pasta, hr = Math.max(1.2, F.cab * Lp / 2), hy = by - ry - hr * 0.4 - (bic ? 1.5 : 0);
      elipse(cx, hy, hr, hr, null, sombreia(cx, hy, hr, hr, c1, null));
      put(cx, hy - hr - 0.5, [230, 180, 40]); put(cx, hy - hr - 1.5, [230, 180, 40]);                       // o bico
      if (F.orelha === 'crista') { put(cx, hy - hr * 0.3, c3); put(cx, hy + 0.4, c3); put(cx, hy + 1.2, c3); }
      olhos(hy, hr, hr);
    } else if (f === 'gota') {
      const sq = fr === 2 ? 1 : 0, rx = Lp * 0.48 + sq, ry = Lp * 0.42 - sq, by = cy + sq;
      elipse(cx, by, rx, ry, null, (x, y) => { const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - by) / ry, l = 1.1 - 0.3 * (nx + ny) * 0.6; return nx < -0.2 && ny < -0.3 && nx > -0.6 && ny > -0.7 ? [240, 250, 240] : [c1[0] * l, c1[1] * l, c1[2] * l]; });
      olhos(by - ry * 0.15, rx * 0.6, ry * 0.6);
    } else if (f === 'aranha') {
      const r = Lp * 0.2, by = cy + r * 0.4;
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const a = (-0.9 + k * 0.6 + (fr === 1 && k % 2 ? 0.15 : 0)) , dx = Math.cos(a) * s, dy = Math.sin(a); const jx = cx + dx * r * 2.2, jy = by + dy * r * 1.6 - r * 0.6; linha(cx + dx * r * 0.6, by + dy * r * 0.5, jx, jy, c1, 1); linha(jx, jy, jx + dx * r * 0.9, jy + r * 0.9, c1, 1); }
      elipse(cx, by + r * 0.9, r * 1.15, r * 1.35, null, sombreia(cx, by + r * 0.9, r * 1.15, r * 1.35, c1, c2));
      elipse(cx, by - r * 0.7, r * 0.7, r * 0.65, null, sombreia(cx, by - r * 0.7, r * 0.7, r * 0.65, c1, null));
      olhos(by - r * 0.95, r * 0.7, r * 0.4);
    } else if (f === 'voador') {
      const r = Lp * 0.18, by = cy, aberta = fr === 1 ? 0.65 : 1;
      for (const s of [-1, 1]) for (let y = -r * 1.4; y <= r * 1.6; y++) { const larg = (r * 3.4 * aberta) * (1 - Math.abs(y) / (r * 2)); for (let x = 0; x < larg; x++) { const ondulado = y > r * 0.6 && (x % Math.max(2, Math.round(r))) < 1; if (!ondulado) put(cx + s * (r * 0.6 + x), by + y + x * 0.25, [c2[0], c2[1], c2[2]]); } }
      elipse(cx, by, r * 0.8, r * 1.3, null, sombreia(cx, by, r * 0.8, r * 1.3, c1, null));
      orelhas(by - r * 1.1, r * 0.8, r * 0.8); olhos(by - r * 0.9, r * 0.6, r * 0.6);
    } else if (f === 'cogumelo') {
      const r = Lp * 0.45, by = cy + (fr === 2 ? 1 : 0);
      put(cx - r * 0.4, by + r * 0.95, c2); put(cx + r * 0.4 - (fr === 1 ? 1 : 0), by + r * 0.95, c2);
      elipse(cx, by, r, r * 0.9, null, (x, y) => { const p = h32((x / 3) | 0, (y / 3) | 0, 11) < 0.22 && ((x + y) % 3 === 0); const nx = (x + 0.5 - cx) / r, ny = (y + 0.5 - by) / r, l = 1.08 - 0.25 * (nx + ny) * 0.6; return p ? c2 : [c1[0] * l, c1[1] * l, c1[2] * l]; });
      olhos(by + r * 0.45, r * 0.5, r * 0.4);
    } else {      // bípede (o goblin): a cabeça grande, os ombros, os braços e as orelhas
      const r = Lp * 0.26, by = cy + r * 0.5;
      elipse(cx, by + r * 0.6, r * 1.3, r * 0.7, null, sombreia(cx, by + r * 0.6, r * 1.3, r * 0.7, c3, null));
      put(cx - r * 1.4, by + r * (fr === 1 ? 0.2 : 0.8), c1); put(cx + r * 1.4, by + r * (fr === 1 ? 0.8 : 0.2), c1);
      elipse(cx, by - r * 0.5, r, r, null, sombreia(cx, by - r * 0.5, r, r, c1, null));
      orelhas(by - r * 0.5, r, r, 1); olhos(by - r * 0.9, r * 0.8, r * 0.5);
    }
    function orelhas(hy, hr, hry, lado) {
      const o = F.orelha;
      if (o === 'pontuda') for (const s of [-1, 1]) { if (lado) { linha(cx + s * hr * 0.8, hy, cx + s * hr * 1.9, hy - hr * 0.4, c1, 1); continue; } put(cx + s * hr * 0.6, hy + hry * 0.1, c1); put(cx + s * hr * 0.7, hy + hry * 0.1 + 1, [c1[0] * 0.7, c1[1] * 0.7, c1[2] * 0.7]); put(cx + s * hr * 0.75, hy + hry * 0.1 - 1, [c1[0] * 0.8, c1[1] * 0.8, c1[2] * 0.8]); }
      else if (o === 'caida') for (const s of [-1, 1]) elipse(cx + s * hr * 0.9, hy + hry * 0.15, Math.max(0.8, hr * 0.32), Math.max(1, hr * 0.5), [c2[0] * 0.85, c2[1] * 0.85, c2[2] * 0.85]);
      else if (o === 'redonda') for (const s of [-1, 1]) elipse(cx + s * hr * 0.75, hy + hry * 0.3, Math.max(0.8, hr * 0.38), Math.max(0.8, hr * 0.38), c3);
      else if (o === 'chifre') for (const s of [-1, 1]) { linha(cx + s * hr * 0.4, hy + hry * 0.2, cx + s * hr * 1.2, hy - hry * 0.1, c3, 1); put(cx + s * hr * 1.3, hy - hry * 0.3, c3); }
    }
    function olhos(hy, hr, hry) {
      const n = F.olhos || 2, cor = cO;
      if (n === 1) { put(cx, hy - hry * 0.2, cor); return; }
      const fila = n > 2 ? 2 : 1, porFila = Math.ceil(n / fila);
      for (let a = 0; a < fila; a++) for (let b = 0; b < porFila; b++) { const t = porFila === 1 ? 0 : b / (porFila - 1) - 0.5; put(cx + t * hr * 1.3, hy - hry * (0.35 - a * 0.35), cor); }
    }
    // o contorno escuro em volta (de cada parte pintada, por fora)
    for (let y = 0; y < tam; y++) for (let x = 0; x < tam; x++) {
      const k = y * tam + x;
      if (M[k]) { const c = C[k]; D[k * 4] = c[0]; D[k * 4 + 1] = c[1]; D[k * 4 + 2] = c[2]; D[k * 4 + 3] = f === 'gota' ? 225 : 255; continue; }
      let viz = null; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < tam && Y < tam && M[Y * tam + X]) { viz = C[Y * tam + X]; break; } }
      if (viz) { D[k * 4] = viz[0] * 0.3; D[k * 4 + 1] = viz[1] * 0.3; D[k * 4 + 2] = viz[2] * 0.3; D[k * 4 + 3] = 235; }
    }
    g.putImageData(im, 0, 0);
    return cv;
  }
  // o quadro virado para a direção (0 norte, 1 leste, 2 sul, 3 oeste), guardado
  const cache = new Map();
  function quadro(o, S, fr) {
    const F = fichaDe(o), dir = ((o[4] | 0) % 4 + 4) % 4, k = JSON.stringify([F.forma, F.L, F.Wd, F.cab, F.pesc, F.rabo, F.orelha, F.c1, F.c2, F.c3, F.manchas, F.la, F.olhos, F.corOlho, F.focinho, F.focinhoPorco, F.pasta]) + ':' + dir + ':' + fr + ':' + S;
    let cv = cache.get(k); if (cv) return cv;
    const n = quadroNorte(F, S, fr);
    if (!dir) cv = n;
    else { cv = document.createElement('canvas'); cv.width = n.width; cv.height = n.height; const g = cv.getContext('2d'); g.translate(n.width / 2, n.height / 2); g.rotate(dir * Math.PI / 2); g.drawImage(n, -n.width / 2, -n.height / 2); }
    if (cache.size > 600) cache.delete(cache.keys().next().value);
    cache.set(k, cv); return cv;
  }
  // o quadro da vez: quase sempre parado; de vez em quando o rabo (ou as asas, ou as patas); às vezes pastando
  function quadroDaVez(o, T) {
    const ph = h32(Math.round(o[1] * 10), Math.round(o[2] * 10), 13) * 20, F = ESPECIES[o[3]] || {};
    const u = (T + ph) % 9;
    if (F.forma === 'voador') return Math.floor((T * 6 + ph) % 2);
    if (u > 6.2 && F.pasta) return 2;
    if (u > 4.8 && u < 5.4) return 1;
    if (F.forma === 'gota' && u % 2 < 0.4) return 2;
    return 0;
  }
  /* desenha os bichos (no desenharFx do mapa): f._fx.bichos = [[x, y, o], …] em pontos da arte; k a escala; toks os
     tokens (para fugir deles); anda: o "Os bichos andam" da cena */
  function desenhar(ctx, f, k, t, vis, sc, toks) {
    const lista = f.bichos; if (!lista || !lista.length) return;
    const T = t / 1000, S = f.S || 8, anda = !!(sc && sc.bichosAndam), cel = sc && sc.cell || 50;
    const pode = (x, y) => { if (!f.lab) return true; const X = Math.round(x), Y = Math.round(y); if (X < 0 || Y < 0 || X >= f.PW || Y >= f.PH) return false; const v = f.lab[Y * f.PW + X]; return v !== 97 && v !== 107 && v !== 75 && v !== 76 && !(f.alto && f.alto[Y * f.PW + X]); };
    /* (lote 431) quantos aparecem (sc.px.bic: 'nenhum' ou 'poucos'; sem ele, todos) e nenhum bicho de pasto debaixo de barraca ou no
       piso de dentro de uma casa. O bicho posto à mão no pincel (o[7]) aparece sempre, onde estiver. */
    const bic = sc && sc.px && sc.px.bic || '', tendas = ((sc && sc.tokens) || []).filter(q => /^(barraca|tendaComando|carroca)/.test(q.prop || '')).map(q => [(q.x / cel + (q.fw || q.size || 2) / 2) * S, (q.y / cel + (q.fh || q.size || 2) / 2) * S, (q.size || 2) / 2 * S + S * 0.5]);
    const some = (x, y, o) => { if (tendas.some(q => Math.abs(x - q[0]) < q[2] && Math.abs(y - q[1]) < q[2])) return true; if (!f.lab || !/^(cavalo|vaca|porco|ovelha|cabra|galinha|lobo)$/.test(o[3])) return false; const v = f.lab[Math.round(y) * f.PW + Math.round(x)]; return v === 119 || v === 88 || v === 72 || v === 68; };
    const prev = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; let ordem = 0;
    for (const [x0, y0, o] of lista) {
      if (!o[7]) { ordem++; if (bic === 'nenhum' || (bic === 'poucos' && ordem % 4 !== 1) || some(x0, y0, o)) continue; }
      let x = x0, y = y0, o2 = o;
      if (anda) {
        const ph = h32(Math.round(x0), Math.round(y0), 17) * 50, R = S * 1.2, vx = Math.cos(T * 0.09 + ph), vy = -Math.sin(T * 0.07 + ph * 1.3);
        let nx = x0 + Math.sin(T * 0.09 + ph) * R, ny = y0 + Math.cos(T * 0.07 + ph * 1.3) * R;
        // foge do token mais perto (até dois quadrados e meio)
        for (const tk of toks || []) { const tx = (tk.x + (tk.size || 1) * cel / 2) / cel * S, ty = (tk.y + (tk.size || 1) * cel / 2) / cel * S, d = Math.hypot(nx - tx, ny - ty); if (d < S * 2.5 && d > 0.1) { const p = (S * 2.5 - d); nx += (nx - tx) / d * p; ny += (ny - ty) / d * p; } }
        if (pode(nx, ny) && (o[7] || !some(nx, ny, o))) { x = nx; y = ny; const dx = nx - x0 - (Math.sin(T * 0.09 + ph - 0.05) * R), dy = ny - y0 - (Math.cos(T * 0.07 + ph * 1.3 - 0.05) * R); const d4 = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 1 : 3) : (vy > 0 ? 2 : 0); o2 = o.slice(); o2[4] = Math.abs(dx) + Math.abs(dy) > 0 ? d4 : o[4]; }
      }
      if (!vis(x * k, y * k)) continue;
      const cv = quadro(o2, S, quadroDaVez(o2, T)), w = cv.width;
      const F = fichaDe(o2), voa = F.forma === 'voador';
      ctx.globalAlpha = voa ? 0.18 : 0.28; ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.ellipse((x + (voa ? 3 : 1)) * k, (y + (voa ? 5 : 1.5)) * k, F.L * S * 0.32 * k, F.L * S * 0.22 * k, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.drawImage(cv, (x - w / 2) * k, (y - w / 2 - (voa ? 3 + Math.sin(T * 3 + x) * 1.2 : 0)) * k, w * k, w * k);
    }
    ctx.imageSmoothingEnabled = prev;
  }
  /* ---------------- o Criador de bichos ---------------- */
  const GUARDA = 'tc-bichos-criados';
  const criados = () => { try { const v = JSON.parse(localStorage.getItem(GUARDA) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const guardar = l => { try { localStorage.setItem(GUARDA, JSON.stringify(l.slice(0, 60))); } catch (e) { } };
  function criador(aoEscolher) {
    const F = { n: 'Meu bicho', forma: 'quad', L: 0.9, Wd: 0.4, cab: 0.28, pesc: 0.06, rabo: 'fino', orelha: 'pontuda', c1: '#8a6a4a', c2: '#5a4430', c3: '#2a1a10', olhos: 2, corOlho: '#141414', manchas: false, la: false, focinho: 0 };
    const pv = h('canvas', { width: 160, height: 160, class: 'bc-prev', 'aria-label': 'Como o bicho fica' });
    let raf = 0;
    const desenha = () => { if (raf && !pv.isConnected) return; const g = pv.getContext('2d'); g.clearRect(0, 0, 160, 160); g.imageSmoothingEnabled = false; const T = performance.now() / 1000, o = ['bicho', 0, 0, '', 2, 0, F]; const fr = Math.floor(T * 1.2) % 3, cv = quadro(o, 16, fr); const z = Math.min(5, 140 / cv.width); g.drawImage(cv, 80 - cv.width * z / 2, 80 - cv.height * z / 2, cv.width * z, cv.height * z); raf = requestAnimationFrame(desenha); };
    const campo = (rot, el) => h('label', { class: 'bc-c' }, h('span', { text: rot }), el);
    const sel = (id, v, ops, fn) => h('select', { class: 'in', id, onchange: e => fn(e.target.value) }, ops.map(([k, n]) => h('option', { value: k, text: n, selected: String(k) === String(v) })));
    const cor = (id, v, fn) => h('input', { type: 'color', id, value: v, oninput: e => fn(e.target.value) });
    const num = (id, v, min, max, st, fn) => h('input', { type: 'range', id, min, max, step: st, value: v, oninput: e => fn(Number(e.target.value)) });
    const lista = h('div', { class: 'bc-lista' });
    const refazLista = () => { lista.innerHTML = ''; for (const b of criados()) lista.appendChild(h('button', { type: 'button', class: 'btn', text: b.n || 'Bicho', onclick: () => { if (aoEscolher) aoEscolher(b); UI.closeModal && UI.closeModal(); } })); };
    refazLista();
    const corpo = h('div', { class: 'bc-janela' },
      h('p', { class: 'note', text: 'Monte o bicho. Ele aparece no mapa em pixel como enfeite (não é token). Salve para usar de novo.' }),
      h('div', { class: 'bc-grade' }, pv,
        h('div', { class: 'bc-campos' },
          campo('Nome', h('input', { class: 'in', id: 'bc-nome', value: F.n, oninput: e => { F.n = e.target.value; } })),
          campo('Corpo', sel('bc-forma', F.forma, FORMAS, v => { F.forma = v; })),
          campo('Tamanho', num('bc-L', F.L, 0.3, 2.4, 0.05, v => { F.L = v; })),
          campo('Largura', num('bc-Wd', F.Wd, 0.2, 0.8, 0.02, v => { F.Wd = v; })),
          campo('Cabeça', num('bc-cab', F.cab, 0.12, 0.45, 0.01, v => { F.cab = v; })),
          campo('Pescoço', num('bc-pesc', F.pesc, 0, 0.3, 0.01, v => { F.pesc = v; })),
          campo('Focinho comprido', sel('bc-foc', F.focinho, [[0, 'Não'], [1, 'Sim']], v => { F.focinho = Number(v); })),
          campo('Orelhas', sel('bc-or', F.orelha, [['pontuda', 'Pontudas'], ['caida', 'Caídas'], ['redonda', 'Redondas'], ['chifre', 'Chifres'], ['crista', 'Crista'], ['nenhuma', 'Nenhuma']], v => { F.orelha = v; })),
          campo('Rabo', sel('bc-rabo', F.rabo, [['fino', 'Fino'], ['longo', 'Longo'], ['tufo', 'Tufo'], ['enrolado', 'Enrolado'], ['curto', 'Curto'], ['leque', 'Leque (ave)'], ['nenhum', 'Nenhum']], v => { F.rabo = v; })),
          campo('Olhos', sel('bc-olhos', F.olhos, [[1, 'Um'], [2, 'Dois'], [3, 'Três'], [4, 'Quatro'], [6, 'Seis']], v => { F.olhos = Number(v); })),
          campo('Cor do corpo', cor('bc-c1', F.c1, v => { F.c1 = v; })),
          campo('Cor da barriga e manchas', cor('bc-c2', F.c2, v => { F.c2 = v; })),
          campo('Cor do detalhe (rabo, chifres, crina)', cor('bc-c3', F.c3, v => { F.c3 = v; })),
          campo('Cor dos olhos', cor('bc-co', F.corOlho, v => { F.corOlho = v; })),
          campo('Pelagem', sel('bc-pel', F.la ? 'la' : F.manchas ? 'manchas' : 'lisa', [['lisa', 'Lisa'], ['manchas', 'Com manchas'], ['la', 'Lã']], v => { F.manchas = v === 'manchas'; F.la = v === 'la'; })),
          campo('Pasta (abaixa a cabeça)', sel('bc-pasta', F.pasta ? 1 : 0, [[0, 'Não'], [1, 'Sim']], v => { F.pasta = Number(v); })))),
      h('div', { class: 'bc-salvos' }, h('b', { text: 'Bichos salvos (clique para usar):' }), lista));
    UI.modal({ title: 'Criador de bichos', cls: 'bc-modal', body: corpo, actions: [
      { label: 'Salvar e usar', kind: 'primary', run: () => { const b = Object.assign({}, F); const l = criados().filter(x => x.n !== b.n); l.unshift(b); guardar(l); if (aoEscolher) aoEscolher(b); cancelAnimationFrame(raf); } },
      { label: 'Fechar', run: () => cancelAnimationFrame(raf) }] });
    desenha();
  }
  return { ESPECIES, LISTA, FORMAS, quadro, fichaDe, desenhar, criador, criados };
})();
