/* ---------------------------------------------------------------
   10zz2. O QUE NÃO CABE NO MORRO (lote 315)
   Quando o mestre pinta um Morro ou uma Montanha numa cena com o mapa em pixel, o que "em tese" não existiria em cima
   dele sai do mapa em pixel: a água, o gelo, a lama, as estradas, as ruas e o assoalho viram o chão que domina ali
   (grama, terra, neve…), e as casas, prédios, barracas, pontes, barcos, torres, fontes e lampiões de cima somem. As
   árvores e as pedras ficam (dá árvore em morro). Uma gravação só, junto com o terreno (o Desfazer volta tudo).
   O gerador usa a mesma regra no relevo dele (Pixelizar).
   --------------------------------------------------------------- */
const RelevoLimpa = (() => {
  const ALTOS = new Set(['morro', 'montanha']);
  const FORA_MAT = new Set(['a', 'I', 'l', 'e', 'r', 'R', 'p', 'c', 'P', 'L'].map(c => c.charCodeAt(0)));
  const FORA_OBJ = new Set(['h', 'b', 's', 'B', 'v', 'c', 'q', 'o', 'f', 'y']);
  const vale = s => !!(s && s.ter && ALTOS.has(s.ter.t));
  // dentro da forma (em quadrados): o retângulo, a elipse, o polígono ou perto da linha do pincel
  function dentroDe(s, c) {
    const C = c || 1;
    if (s.k === 'rect') { const x0 = Math.min(s.x, s.x + s.w) / C, x1 = Math.max(s.x, s.x + s.w) / C, y0 = Math.min(s.y, s.y + s.h) / C, y1 = Math.max(s.y, s.y + s.h) / C; return (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1; }
    if (s.k === 'ell') { const rx = Math.abs(s.w / 2) / C, ry = Math.abs(s.h / 2) / C, cx = (s.x + s.w / 2) / C, cy = (s.y + s.h / 2) / C; return (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1; }
    const p = (s.pts || []).map(v => v / C);
    if (s.k === 'free') {
      const r2 = (Math.max(4, s.sw || 0) / C / 2) ** 2;
      return (x, y) => { for (let i = 0; i + 3 < p.length; i += 2) { const ax = p[i], ay = p[i + 1], bx = p[i + 2], by = p[i + 3], L = (bx - ax) ** 2 + (by - ay) ** 2 || 1, u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L)); if ((x - ax - u * (bx - ax)) ** 2 + (y - ay - u * (by - ay)) ** 2 <= r2) return true; } return false; };
    }
    return (x, y) => { let d = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const xi = p[i], yi = p[i + 1], xj = p[j], yj = p[j + 1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) d = !d; } return d; };
  }
  /* limpa um plano (chao: os códigos dos subquadrados; objs: as peças) por uma regra "dentro(x, y)" em quadrados;
     devolve quantos subquadrados e peças mudaram */
  function limpar(chao, objs, W, H, q, dentro, fica) {
    const PW = W * q, PH = H * q, conta = new Map(), dentroK = [];
    for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++) {
      if (!dentro((i + 0.5) / q, (j + 0.5) / q)) continue;
      const k = j * PW + i, v = chao[k]; dentroK.push(k);
      if (!FORA_MAT.has(v) && v !== 46) conta.set(v, (conta.get(v) || 0) + 1);
    }
    // o chão que domina: o de dentro que fica; se não sobrou nada, o de volta (a borda), e por fim a grama
    let chaoBom = 0, n0 = 0; for (const [v, n] of conta) if (n > n0) { n0 = n; chaoBom = v; }
    if (!chaoBom) { const viz = new Map(); for (const k of dentroK) { const i = k % PW, j = (k - i) / PW; for (const [a, b] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= PW || y >= PH) continue; const v = chao[y * PW + x]; if (!FORA_MAT.has(v) && v !== 46) viz.set(v, (viz.get(v) || 0) + 1); } } for (const [v, n] of viz) if (n > n0) { n0 = n; chaoBom = v; } }
    if (!chaoBom) chaoBom = 'g'.charCodeAt(0);
    let mat = 0;
    for (const k of dentroK) if (FORA_MAT.has(chao[k])) { chao[k] = chaoBom; mat++; }
    const centro = o => {
      if (o[0] === 'b' || o[0] === 'q' || o[0] === 'B') return [(o[1] + o[3]) / 2, (o[2] + o[4]) / 2];
      if (o[0] === 's') return [o[1] + o[3] / 2, o[2] + o[4] / 2];
      return [o[1], o[2]];
    };
    let pecas = 0, presas = 0;
    for (let n = objs.length - 1; n >= 0; n--) { const o = objs[n]; if (!FORA_OBJ.has(o[0])) continue; const [x, y] = centro(o); if (dentro(x, y)) { if (fica && fica(o)) { presas++; continue; } objs.splice(n, 1); pecas++; } }
    return { mat, pecas, presas };
  }
  // o plano novo da cena depois do terreno s (ou null, se nada muda)
  function plano(sc, s) {
    if (!vale(s) || !sc || !sc.px || typeof PixelMapa === 'undefined') return null;
    const px = PixelMapa.planoDe(sc); if (!px) return null;
    const q = px.q || 2, chao = PixelMapa.decodar(px), objs = JSON.parse(JSON.stringify(px.o || []));
    // (a construção com paredes de verdade na cena fica: o assoalho, as paredes e a Entrada dela são da cena, não do desenho)
    const c = sc.cell, mw = (sc.walls || []).map(w => [(w.x1 + w.x2) / 2 / c, (w.y1 + w.y2) / 2 / c]);
    const caixa = o => o[0] === 'h' ? [o[1] - Math.max(o[4], o[5]) / 2, o[2] - Math.max(o[4], o[5]) / 2, o[1] + Math.max(o[4], o[5]) / 2, o[2] + Math.max(o[4], o[5]) / 2]
      : (o[0] === 'b' || o[0] === 'q') ? [o[1], o[2], o[3], o[4]] : null;
    const fica = o => { const b = caixa(o); return !!b && mw.some(([x, y]) => x >= b[0] - 0.2 && x <= b[2] + 0.2 && y >= b[1] - 0.2 && y <= b[3] + 0.2); };
    const r = limpar(chao, objs, px.W, px.H, q, dentroDe(s, sc.cell), fica);
    if (!r.mat && !r.pecas) return r.presas ? { px: null, r } : null;
    const novo = Object.assign({}, px, { c: PixelMapa.encodar(chao), o: objs, n: ((sc.px && sc.px.n) || 0) + 1 });
    delete novo.src;
    return { px: novo, r };
  }
  return { vale, dentroDe, limpar, plano };
})();
