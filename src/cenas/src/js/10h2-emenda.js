/* ---------------------------------------------------------------
   10h2. A EMENDA DO MAPA QUE CONTINUA (lote 316)
   O pedaço novo (Continuar o mapa) nascia sem saber o que chegava na borda: o rio e a estrada paravam na emenda.
   Agora, antes de gerar, olha a borda do mapa de antes: onde a água e os caminhos tocam a borda. O pedaço novo é
   gerado sem rio e sem caminho próprios que cheguem na emenda (só um lago, às vezes), e depois cada rio e cada
   caminho que chegava na borda continua dentro dele: até a água ou o caminho mais perto do pedaço, ou até o outro
   lado, em curva, com a mesma largura. As árvores e as pedras do caminho saem; a água ganha a área de terreno dela.
   --------------------------------------------------------------- */
const Emenda = (() => {
  const AGUA = new Set([97, 73]), VIA = new Set([101, 114, 82]);
  const cls = v => (AGUA.has(v) ? 1 : VIA.has(v) ? 2 : 0);
  // a borda do mapa de antes, do lado pedido: as faixas de água e de caminho que tocam nela
  function bordaDe(px, lado) {
    const q = px.q || 2, W = px.W * q, H = px.H * q, ch = PixelMapa.decodar(px), vert = lado === 'l' || lado === 'o';
    const L = vert ? H : W, em = t => (lado === 'l' ? ch[t * W + W - 1] : lado === 'o' ? ch[t * W] : lado === 's' ? ch[(H - 1) * W + t] : ch[t]);
    const faixas = [];
    for (let t = 0; t < L;) {
      const c = cls(em(t)); if (!c) { t++; continue; }
      const t0 = t, conta = new Map(); while (t < L && cls(em(t)) === c) { const v = em(t); conta.set(v, (conta.get(v) || 0) + 1); t++; }
      let mat = 0, n0 = 0; for (const [v, n] of conta) if (n > n0) { n0 = n; mat = v; }
      faixas.push({ c, t0, t1: t, mat });
    }
    return faixas.filter(f => f.t1 - f.t0 >= (f.c === 1 ? 2 : 1));
  }
  const temAgua = fs => fs.some(f => f.c === 1);
  /* depois de juntar: continua as faixas dentro do pedaço novo. g: { lado, q, cols, rows, novo: [x0, y0, w, h] em
     quadrados } → quantas continuou */
  function continuar(sc, faixas, g) {
    if (!faixas.length) return 0;
    const px = sc.px, q = px.q || 2, PW = px.W * q, PH = px.H * q, ch = PixelMapa.decodar(px), c = sc.cell;
    const [nx, ny, nw, nh] = g.novo.map(v => v * q), lado = g.lado, vert = lado === 'l' || lado === 'o';
    const d = { l: [1, 0], o: [-1, 0], s: [0, 1], n: [0, -1] }[lado], perp = vert ? [0, 1] : [1, 0];
    const dentroNovo = (i, j) => i >= nx && j >= ny && i < nx + nw && j < ny + nh;
    const prof = vert ? nw : nh, largo = vert ? nh : nw;
    // a primeira fileira do pedaço novo, na emenda
    const borda0 = lado === 'l' ? nx : lado === 'o' ? nx + nw - 1 : lado === 's' ? ny : ny + nh - 1;
    const naEmenda = t => (vert ? [borda0, t] : [t, borda0]);
    const rnd = (() => { let s = (px.n || 1) * 2654435761 >>> 0; return () => { s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0; return s / 4294967296; }; })();
    const tiraObj = [], formas = [];
    let feitas = 0;
    for (const f of faixas) {
      const tc = (f.t0 + f.t1) / 2, larg = f.t1 - f.t0;
      if (tc >= largo) continue;
      const [sx, sy] = naEmenda(Math.floor(tc));
      if (cls(ch[sy * PW + sx]) === f.c) continue;            // já liga
      const S = vert ? [sx + 0.5 - d[0] * 0.5, tc] : [tc, sy + 0.5 - d[1] * 0.5];
      // o alvo: a mesma coisa mais perto dentro do pedaço (não colada na emenda); se não há, o outro lado
      let E = null, m = 1e9;
      for (let j = ny; j < ny + nh; j++) for (let i = nx; i < nx + nw; i++) {
        if (cls(ch[j * PW + i]) !== f.c) continue;
        const fundo = Math.abs(vert ? i - borda0 : j - borda0); if (fundo < q * 3) continue;
        const e = Math.hypot(i + 0.5 - S[0], j + 0.5 - S[1]); if (e < m) { m = e; E = [i + 0.5, j + 0.5]; }
      }
      if (!E || m > prof * 0.8) {
        const lat = Math.max(q * 2, Math.min(largo - q * 2, tc + (rnd() - 0.5) * largo * 0.4)), longe = prof + q;
        E = vert ? [S[0] + d[0] * longe, lat] : [lat, S[1] + d[1] * longe];
      }
      const dist = Math.hypot(E[0] - S[0], E[1] - S[1]), k = dist * 0.38, w = (rnd() - 0.5) * dist * 0.35;
      const P1 = [S[0] + d[0] * k + perp[0] * w, S[1] + d[1] * k + perp[1] * w], P2 = [E[0] - d[0] * k * 0.6 - perp[0] * w * 0.6, E[1] - d[1] * k * 0.6 - perp[1] * w * 0.6];
      const r = Math.max(f.c === 1 ? q * 0.7 : q * 0.45, larg / 2), r2 = r * r, pts = [];
      for (let u = 0; u <= 1.0001; u += Math.min(0.02, 0.5 / Math.max(1, dist))) {
        const a = 1 - u, x = a * a * a * S[0] + 3 * a * a * u * P1[0] + 3 * a * u * u * P2[0] + u * u * u * E[0], y = a * a * a * S[1] + 3 * a * a * u * P1[1] + 3 * a * u * u * P2[1] + u * u * u * E[1];
        pts.push([x, y]);
        for (let j = Math.floor(y - r); j <= Math.ceil(y + r); j++) for (let i = Math.floor(x - r); i <= Math.ceil(x + r); i++) {
          if (!dentroNovo(i, j) || (i + 0.5 - x) ** 2 + (j + 0.5 - y) ** 2 > r2) continue;
          if (f.c === 2 && AGUA.has(ch[j * PW + i])) continue;      // o caminho não aterra a água
          ch[j * PW + i] = f.mat;
        }
      }
      tiraObj.push({ pts, r: r / q });
      if (f.c === 1) { const pq = pts.filter((_, n) => n % 4 === 0).concat([pts[pts.length - 1]]).map(([x, y]) => [Math.min(px.W, Math.max(0, x / q)) * c, Math.min(px.H, Math.max(0, y / q)) * c]); formas.push({ pts: [].concat(...pq), sw: (r * 2 / q) * c }); }
      feitas++;
    }
    if (!feitas) return 0;
    // as árvores, as pedras e os tocos no caminho saem
    const perto = (x, y, folga) => tiraObj.some(({ pts, r }) => pts.some(([a, b]) => (a / q - x) ** 2 + (b / q - y) ** 2 < (r + folga) ** 2));
    const o = (px.o || []).filter(ob => !((ob[0] === 'T' || ob[0] === 'R' || ob[0] === 't') && perto(ob[1], ob[2], ob[0] === 'T' ? (ob[3] || 0.9) * 0.6 : 0.3)));
    sc.px = Object.assign({}, px, { c: PixelMapa.encodar(ch), o });
    // a água continuada é terreno de água (para andar e nadar), sem desenho (o chão em pixel já mostra)
    for (const fm of formas) { const sh = Combate.newTerrain({ k: 'free', pts: fm.pts, sw: fm.sw }, 'agua', -1.2); sh.gera = 1; sc.shapes.push(sh); }
    return feitas;
  }
  return { bordaDe, temAgua, continuar };
})();
