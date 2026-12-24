/* ---------------------------------------------------------------
   10f7a. A CONSTRUÇÃO SOZINHA (lote 314)
   Na Região livre e no Encontro, o mestre escolhe uma construção solta no lugar: a casa (cabana aberta, com os móveis),
   o moinho e o celeiro (fechados, com a Entrada que gera o interior), a torre (ou uma ruína pequena) ou um acampamento.
   Se o lugar tem água (rio, lago, mar), ela fica na margem, a uns 2 quadrados da água, com a porta virada para ela e
   uma trilha curta até a beira; sem água, perto do meio. Entra antes da vegetação: as árvores nascem em volta.
   --------------------------------------------------------------- */
const Sozinha = (() => {
  const TIPOS = [['nada', 'Nenhuma'], ['casa', 'Casa / cabana'], ['moinho', 'Moinho e celeiro'], ['torre', 'Torre ou ruína'], ['acampamento', 'Acampamento']];
  const TAM = { casa: [6, 5], moinho: [12, 6], torre: [4, 4], acampamento: [7, 6] };
  const valido = t => TIPOS.some(x => x[0] === t) ? t : 'nada';
  // a água mais perto de cada quadrado (busca em largura a partir das casas de água)
  function distAgua(K) {
    const { W, H } = K, d = new Float32Array(W * H).fill(1e9), fila = [];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (K.at(i, j) === 2) { d[j * W + i] = 0; fila.push(j * W + i); }
    if (!fila.length) return null;
    for (let q = 0; q < fila.length; q++) {
      const k = fila[q], i = k % W, j = (k - i) / W;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= W || y >= H) continue; const n = y * W + x; if (d[n] > d[k] + 1) { d[n] = d[k] + 1; fila.push(n); } }
    }
    return d;
  }
  const livre = v => v === 0 || v === 4 || v === 5 || v === 6;
  // o lugar (o canto de cima à esquerda) de um retângulo w × h: na margem (a 1,5–3 da água) ou perto do meio
  function lugar(K, w, h, d) {
    const { W, H } = K; let melhor = null, nota = -1e9;
    // (lote 315) nada em cima de morro ou montanha
    const altos = (K.P.relevo || []).filter(r => (r.t === 'morro' || r.t === 'montanha') && Array.isArray(r.pts) && r.pts.length > 2)
      .map(r => RelevoLimpa.dentroDe({ k: r.k === 'free' ? 'free' : 'poly', sw: r.sw, pts: Array.isArray(r.pts[0]) ? [].concat(...r.pts) : r.pts }, 1));
    const noAlto = (i, j) => altos.some(f => f(i + 0.5, j + 0.5));
    for (let y = 2; y + h <= H - 2; y++) for (let x = 2; x + w <= W - 2; x++) {
      let ok = true, dm = 1e9;
      for (let j = y - 1; j <= y + h && ok; j++) for (let i = x - 1; i <= x + w; i++) { const v = K.at(i, j), borda = j < y || j >= y + h || i < x || i >= x + w; if (!(livre(v) || (borda && v === 1)) || (!borda && altos.length && noAlto(i, j))) { ok = false; break; } if (d) dm = Math.min(dm, d[j * W + i]); }
      if (!ok) continue;
      const cx = x + w / 2, cy = y + h / 2;
      let s = -Math.hypot(cx - W / 2, cy - H / 2) * 0.15 + K.rT() * 0.8;
      if (d) s += dm < 1 ? -20 : 10 - Math.abs(dm - 2) * 1.6;
      if (s > nota) { nota = s; melhor = [x, y]; }
    }
    return melhor;
  }
  // o lado da construção que olha para a água (ou para o meio do mapa)
  function ladoPara(K, x, y, w, h, d) {
    const { W, H } = K, cx = x + w / 2, cy = y + h / 2;
    let tx = W / 2, ty = H / 2;
    if (d) { let m = 1e9; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (d[j * W + i] === 0) { const e = Math.hypot(i + 0.5 - cx, j + 0.5 - cy); if (e < m) { m = e; tx = i + 0.5; ty = j + 0.5; } } }
    const dx = tx - cx, dy = ty - cy;
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'l' : 'o') : (dy > 0 ? 's' : 'n');
  }
  const passo = { n: [0, -1], s: [0, 1], o: [-1, 0], l: [1, 0] };
  // a trilha da porta até a beira da água
  function trilha(K, x0, y0, lado, d) {
    if (!d || (K.caminho === 'nenhum' && K.sit !== 'regiao')) return;      // (lote 443: "Sem caminho", sem trilha)
    const [dx, dy] = passo[lado], pts = [[x0, y0]];
    let x = x0, y = y0;
    for (let k = 0; k < 8; k++) { x += dx; y += dy; const v = K.at(Math.floor(x), Math.floor(y)); if (v === 2 || v === 9) break; pts.push([x, y]); }
    if (pts.length > 1) K.poeCaminho(pts, 'trilha');
  }
  function poe(K, tipo) {
    tipo = valido(tipo); if (tipo === 'nada') return null;
    const { P, ri, sorte } = K, d = distAgua(K), [W0, H0] = TAM[tipo];
    const L = lugar(K, W0, H0, d); if (!L) return null;
    const x = L[0], y = L[1], lado = ladoPara(K, x, y, W0, H0, d), cx = x + W0 / 2, cy = y + H0 / 2;
    const porta = k => { const pt = k.porta; return [(pt.x1 + pt.x2) / 2 + passo[lado][0] * 0.6, (pt.y1 + pt.y2) / 2 + passo[lado][1] * 0.6]; };
    let n = '';
    if (tipo === 'casa') {
      const w = ri(5, 6), h = ri(4, 5), k = K.predio({ tipo: 'casa', x, y, w, h, lado, aberto: true });
      trilha(K, ...porta(k), lado, d);
      for (const id of ['lenha', 'barril', d ? 'balde' : 'cesto', d ? 'canoa' : 'carroca']) K.objetoPerto(id, cx, cy, 4.5);
      if (sorte(0.6)) K.objetoPerto('varal', cx, cy, 4);
      n = d ? 'A casa da margem' : 'A casa sozinha';
    } else if (tipo === 'moinho') {
      const horiz = lado === 'n' || lado === 's', m = K.predio({ tipo: 'armazem', x, y, w: 5, h: 5, forma: 'oct', lado, interior: 'armazem' });
      K.pinta(3, 'pas', { x: x + 2.5, y: y + 2.5, r: 3.4, ang: K.r(0, Math.PI / 2) });
      const c = K.predio({ tipo: 'armazem', x: horiz ? x + 6 : x, y: horiz ? y : y + 6, w: horiz ? 6 : 5, h: horiz ? 5 : 6, forma: 'ret', lado, interior: 'armazem' });
      trilha(K, ...porta(m), lado, d);
      for (let k = 0; k < 3; k++) K.objetoPerto('feno', cx, cy, 5);
      K.objetoPerto('carroca', cx, cy, 5);
      n = 'O moinho e o celeiro';
      void c;
    } else if (tipo === 'torre') {
      const ruina = sorte(0.45), k = K.predio({ tipo: 'torre', x, y, w: ruina ? 4 : 3, h: ruina ? 4 : 3, lado, aberto: true });
      if (ruina) { for (let q = 0; q < 4; q++) K.objetoPerto(q % 2 ? 'escombros' : 'entulho', cx, cy, 3.5); K.objetoPerto('coluna', cx, cy, 4); }
      else { K.objetoPerto('fogueira', cx, cy, 3); K.objetoPerto('barril', cx, cy, 3); }
      trilha(K, ...porta(k), lado, d);
      n = ruina ? 'A torre em ruínas' : 'A torre de vigia';
    } else {
      K.marcaCirc(cx, cy, 3.2, 5, true);
      K.objeto('fogueira', Math.floor(cx), Math.floor(cy), 0); K.luz(cx + 0.5, cy + 0.5, 5, '#ffb35c', 1.5);
      const nt = ri(2, 3), a0 = K.r(0, Math.PI * 2);
      K.pinta(0, 'piso', { tipo: 'terra', x: Math.round(cx - 3), y: Math.round(cy - 2.5), w: 6, h: 5 });
      for (let k = 0; k < nt; k++) {      // as tendas: no mapa em pixel, cada uma vira o objeto Barraca (lote 431: saía também desenhada no chão, em dobro)
        const a = a0 + k / nt * Math.PI * 2, tx = cx + Math.cos(a) * 2.8, ty = cy + Math.sin(a) * 2.3;
        K.pinta(2, 'tenda', { x: tx, y: ty, w: 1.8, l: 2.4, ang: a + Math.PI / 2, cor: ['#b8a27a', '#8a9a6a', '#a87a5a'][k % 3], rasgada: false });
        K.marcaCirc(tx, ty, 1, 3, true);
      }
      for (const id of ['sacoDormir', 'mochila', 'lenha', 'caixote', 'tronco']) K.objetoPerto(id, cx, cy, 3.5, v => v === 0 || v === 5 || v === 6);
      trilha(K, cx + passo[lado][0] * 3.2, cy + passo[lado][1] * 3.2, lado, d);
      n = 'O acampamento';
    }
    // nada de árvore em cima: um terreiro em volta
    K.marcaCirc(cx, cy, Math.max(W0, H0) * 0.75, 5);
    (P.pontos = P.pontos || []).push({ x: cx, y: cy, cx, cy, n });
    return { tipo, x: cx, y: cy, n };
  }
  return { TIPOS, valido, poe };
})();
