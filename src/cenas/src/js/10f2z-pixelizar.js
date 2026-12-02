/* ---------------------------------------------------------------
   10f2z. O PLANO DO GERADOR VIRA MAPA EM PIXEL (lote 252)
   Todo gerador que cria a cena pelo MO.criarPlano (vila, cidade, cidade grande, porto, tribo, ruínas, natureza,
   região, lugares do mundo) passa por aqui quando "Desenho em pixel" está ligado:
   · o chão: o desenho pintado do gerador, num tamanho pequeno (8 pontos por casa), é lido subquadrado por
     subquadrado e cada cor vira o material mais parecido (água, grama, terra, rua, areia, neve, rocha, lava…);
   · as peças: as casas do plano viram casas em pixel (telhado pelo estilo), as árvores viram árvores, os navios e as
     casas abertas viram assoalho;
   O resultado é o sc.px (o plano editável pelo pincel). As paredes, portas, luzes e entradas continuam as de sempre.
   --------------------------------------------------------------- */
const Pixelizar = (() => {
  const Q = 2, PTS = 12, SUB = PTS / Q;
  const TEL = {
    comum: ['barro', 'barro', 'barro2', 'ardosia', 'tabua'], oriental: ['laca', 'chumbo', 'laca', 'verde'], nordico: ['tabua', 'sape', 'tabua', 'ardosia'],
    desertico: ['areia', 'areia', 'barro2'], elfico: ['verde', 'cobre', 'verde'], anao: ['pedra', 'ardosia', 'chumbo'], orc: ['sape', 'tabua', 'sape'],
    konaito: ['laca', 'verde', 'tabua'], kobold: ['pedra', 'sape', 'tabua'], antro: ['sape', 'tabua', 'barro'], silk: ['ardosia', 'cobre', 'ardosia2'],
    vampiro: ['ardosia2', 'chumbo', 'ardosia2'], magitec: ['cobre', 'chumbo', 'ardosia'],
  };
  // as linhas finas (rua, muro, praça, cais) ganham do fundo: um subquadrado com um pouco de rua é rua
  const PESO = { e: 2.6, r: 3, p: 3, t: 2.2, k: 2.5, w: 3, a: 1.6, A: 1.4, P: 3 };
  const ok = r => PixelMapa.ROOF.includes(r) ? r : 'barro';
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) >>> 0; h = (h ^ (h >>> 13)) * 1274126177 >>> 0; return h; };
  // a cor de um ponto → o material (os códigos das letras de PixelMapa.MATS)
  function material(r, g, b, pal) {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), v = mx, s = mx ? (mx - mn) / mx : 0;
    let h = 0;
    if (mx !== mn) { const d = mx - mn; h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
    if (r > 190 && g > 50 && g < 150 && b < 70 && s > 0.6) return 'L';                         // lava
    if (v > 205 && s < 0.13) return 'n';                                                        // neve
    if (b > r + 12 && b >= g - 6 && s > 0.15) return 'a';                                       // água
    if (h >= 165 && h < 215 && s > 0.2 && v > 60) return 'a';
    if (s < 0.16) return v < 55 ? 'k' : v < 150 ? (pal === 'masmorra' ? 'P' : 'r') : 'p';      // os cinzas: rocha, rua, praça
    if (h >= 65 && h < 170) return v < 62 ? '.' : (v > 150 && s < 0.55 ? 'j' : 'g');            // os verdes
    if (h >= 22 && h < 50 && s >= 0.2 && s < 0.58 && v >= 105 && v < 205) return 'e';           // a terra batida das ruas
    if (h >= 33 && h < 65) return v > 185 && s < 0.5 ? 'A' : v < 80 ? 'l' : 't';                // amarelados: areia, lama, terra
    if (h < 33 || h >= 330) return v < 70 ? 'l' : 't';                                          // os marrons e avermelhados
    return v < 70 ? 'k' : 'r';
  }
  function chaoDe(p, pint) {
    const cv = pint ? pint(p, PTS) : Encontro.motor.pintar(p, PTS), g = cv.getContext('2d'), W = p.W * Q, H = p.H * Q;
    const d = g.getImageData(0, 0, cv.width, cv.height).data, cw = cv.width;
    const out = new Uint8Array(W * H), conta = new Map();
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      conta.clear();
      for (let y = j * SUB; y < (j + 1) * SUB; y++) for (let x = i * SUB; x < (i + 1) * SUB; x++) {
        const k = (y * cw + x) * 4, m = material(d[k], d[k + 1], d[k + 2], p.pal);
        conta.set(m, (conta.get(m) || 0) + (PESO[m] || 1));
      }
      let best = 'g', n = -1; for (const [m, c] of conta) if (c > n) { n = c; best = m; }
      out[j * W + i] = best.charCodeAt(0);
    }
    return out;
  }
  // o ruído: um subquadrado que discorda de quase todos os vizinhos vira o que eles são (o pátio de pedras misturadas
  // fica um pátio só); a água e o assoalho não mudam
  function alisar(ch, W, H) {
    const src = ch.slice(), FIXO = new Set([97, 119]), cnt = new Map();
    for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
      const k = j * W + i; if (FIXO.has(src[k])) continue;
      cnt.clear();
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const v = src[k + b * W + a]; cnt.set(v, (cnt.get(v) || 0) + 1); }
      let best = src[k], n = cnt.get(best);
      for (const [v, c] of cnt) if (c > n && !FIXO.has(v)) { best = v; n = c; }
      if (n >= 5) ch[k] = best;
    }
  }
  // as linhas de um subquadrado só somem no filtro de cantos do desenho: a rua, o muro e a praça engordam um pouco
  // por cima do campo (a terra batida, só onde há casas — no mato ela ficaria grande demais)
  function engordar(ch, W, H, comTerra) {
    const FUNDO = new Set(['g', '.', 'j', 'l'].map(c => c.charCodeAt(0)));
    const LINHA = new Set(['r', 'p', 'k', 'P', 'R'].concat(comTerra ? ['e'] : []).map(c => c.charCodeAt(0)));
    const src = ch.slice();
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i; if (!FUNDO.has(src[k])) continue;
      const viz = [i > 0 ? src[k - 1] : 0, i < W - 1 ? src[k + 1] : 0, j > 0 ? src[k - W] : 0, j < H - 1 ? src[k + W] : 0];
      // só engorda para o lado direito e para baixo (a linha fica com 2, sem dobrar a largura dos dois lados)
      const a = viz[0], b = viz[2];
      if (LINHA.has(a)) ch[k] = a; else if (LINHA.has(b)) ch[k] = b;
    }
  }
  const um = v => Math.round(v * 10) / 10;
  function plano(p, pint) {
    const W = p.W * Q, H = p.H * Q, chao = chaoDe(p, pint), o = [];
    alisar(chao, W, H);
    engordar(chao, W, H, (p.predios || p.casas || []).length > 0);
    const pinta = (x0, y0, x1, y1, m) => { const v = m.charCodeAt(0); for (let j = Math.max(0, Math.floor(y0 * Q)); j < Math.min(H, Math.ceil(y1 * Q)); j++) for (let i = Math.max(0, Math.floor(x0 * Q)); i < Math.min(W, Math.ceil(x1 * Q)); i++) chao[j * W + i] = v; };
    const tels = TEL[p.estilo] || TEL.comum;
    (p.predios || p.casas || []).forEach((k, n) => {
      if (!(k.w > 0 && k.h > 0)) return;
      if (k.aberto || (k.moveis && !p.predios)) { pinta(k.x, k.y, k.x + k.w, k.y + k.h, 'w'); return; }      // a casa aberta: o assoalho (as paredes são as de verdade)
      pinta(k.x - 0.25, k.y - 0.25, k.x + k.w + 0.25, k.y + k.h + 0.25, 'p');      // a calçada em volta
      const tel = ok(tels[hash(n, Math.round(k.x * 7 + k.y)) % tels.length]);
      if (k.w * k.h >= 30) o.push(['b', um(k.x), um(k.y), um(k.x + k.w), um(k.y + k.h), tel]);
      else o.push(k.w >= k.h ? ['h', um(k.x + k.w / 2), um(k.y + k.h / 2), 90, um(k.w), um(k.h), tel] : ['h', um(k.x + k.w / 2), um(k.y + k.h / 2), 0, um(k.h), um(k.w), tel]);
    });
    // o que o gerador desenhou por cima: píeres, molhes e pontes (caixa, faixa ou polígono) e os barcos
    const faixa = (pts, larg, m) => {
      const v = m.charCodeAt(0), r = (larg || 1) / 2;
      for (let n = 0; n + 1 < pts.length; n++) {
        const [x1, y1] = pts[n], [x2, y2] = pts[n + 1], L = Math.hypot(x2 - x1, y2 - y1) || 1;
        for (let j = Math.max(0, Math.floor((Math.min(y1, y2) - r) * Q)); j < Math.min(H, Math.ceil((Math.max(y1, y2) + r) * Q)); j++)
          for (let i = Math.max(0, Math.floor((Math.min(x1, x2) - r) * Q)); i < Math.min(W, Math.ceil((Math.max(x1, x2) + r) * Q)); i++) {
            const px = (i + 0.5) / Q, py = (j + 0.5) / Q, t = Math.max(0, Math.min(1, ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / (L * L)));
            if (Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1))) <= r) chao[j * W + i] = v;
          }
      }
    };
    const poli = (pts, m) => {
      const v = m.charCodeAt(0), xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
      for (let j = Math.max(0, Math.floor(Math.min(...ys) * Q)); j < Math.min(H, Math.ceil(Math.max(...ys) * Q)); j++)
        for (let i = Math.max(0, Math.floor(Math.min(...xs) * Q)); i < Math.min(W, Math.ceil(Math.max(...xs) * Q)); i++) {
          const px = (i + 0.5) / Q, py = (j + 0.5) / Q; let dentro = false;
          for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) { const [xa, ya] = pts[a], [xb, yb] = pts[b]; if ((ya > py) !== (yb > py) && px < (xb - xa) * (py - ya) / (yb - ya) + xa) dentro = !dentro; }
          if (dentro) chao[j * W + i] = v;
        }
    };
    const MAT_D = { pier: ['pier', 'w'], passarela: ['madeira', 'w'], ponte: ['pedra', 'c'], ponteTroncos: ['madeira', 'w'], molhe: ['pedra', 'c'], caisPorto: ['pedra', 'c'], quebraMar: ['pedra', 'm'], plataformaPedra: ['pedra', 'P'] };
    for (const d of p.pintados || []) {
      const md = MAT_D[d.k];
      if (md && d.w > 0 && d.h > 0 && d.x != null) o.push(['B', um(d.x), um(d.y), um(d.x + d.w), um(d.y + d.h), md[0]]);
      else if (md && Array.isArray(d.pts) && d.pts.length > 1) { if (d.larg) faixa(d.pts, d.larg, md[1]); else if (d.pts.length > 2) poli(d.pts, md[1]); }
      else if ((d.k === 'barco' || d.k === 'canoa') && d.x != null) o.push(['v', um(d.x), um(d.y), um(Math.max(1.6, Math.min(4, d.L || 2.4)))]);
    }
    for (const nv of p.navios || []) pinta(nv.x, nv.y, nv.x + (nv.L || 4), nv.y + (nv.B || 2), 'w');
    for (const a of p.arvores || []) if (a.x >= -1 && a.y >= -1 && a.x <= p.W + 1 && a.y <= p.H + 1) o.push(['T', um(a.x), um(a.y), um(Math.max(0.5, Math.min(2.6, a.r || 1))), 0]);
    for (const r of p.rochas || []) if (r.r) pinta(r.x - r.r * 0.6, r.y - r.r * 0.6, r.x + r.r * 0.6, r.y + r.r * 0.6, 'k');
    // a ordem do desenho já cuida de quem fica por cima; a árvore muito em cima de uma casa sai
    const casas = o.filter(x => x[0] === 'h' || x[0] === 'b');
    const fora = t => casas.some(c => c[0] === 'b' ? (t[1] > c[1] && t[1] < c[3] && t[2] > c[2] && t[2] < c[4]) : Math.hypot(t[1] - c[1], t[2] - c[2]) < Math.max(c[4], c[5]) / 2);
    const objs = o.filter(x => x[0] !== 'T' || !fora(x)).slice(0, 6000);
    return { v: 1, q: Q, W: p.W, H: p.H, c: PixelMapa.encodar(chao), o: objs, n: 1 };
  }
  // os lugares que passam pelo MO.criarPlano (a masmorra, a arena e os arredores juntos ficam de fora, por ora)
  const DENTRO = new Set(['vila', 'cidade', 'cidadeGrande', 'tribo', 'porto', 'encontro', 'regiao', 'ruinas', 'mundo116', 'lago', 'praia', 'penhasco', 'desfiladeiro', 'castelo', 'cemiterio', 'crime', 'masmorra', 'catacumbas', 'arena', 'interior', 'sobmedida', 'exemplo']);
  const vale = (L, p) => !!(L && p && DENTRO.has(L.id) && p.modo !== 'bairros' && p.W && p.H);
  // (lote 253) o fundo da cena criada: em pixel quando pedido e o plano coube; se não, devolve false e quem chamou
  // sobe a imagem pintada de sempre
  function aplicar(sc, p, pint, pedido) {
    if (!pedido || !p || !p.W || !p.H) return false;
    try { const px = plano(p, pint); if (!PixelMapa.valido(px)) return false; sc.px = px; return true; } catch (e) { console.error(e); return false; }
  }
  return { plano, material, vale, aplicar };
})();
