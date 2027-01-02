/* ---------------------------------------------------------------
   5. VISION — paredes, luz, escuridão e névoa
   Trabalha com máscaras (canvases fora da tela, em resolução reduzida):
     reveal/hide . névoa manual pintada pelo mestre
     lit/glow .... onde a luz alcança (e a cor dela)
     vis ......... o que quem está olhando enxerga agora
     explored .... o que cada jogador (ou o grupo) já explorou
     dark/fog .... as camadas finais desenhadas por cima do mapa
     veil ........ só para o mestre: escurece o que nenhum jogador vê agora
   --------------------------------------------------------------- */
const Vision = (() => {
  // (lote 270) a luz em pixel: o canvas da escuridão (ou do brilho) reduzido para 8 pontos por quadrado; a escuridão em
  // 4 degraus com o pontilhado de Bayer entre eles; o brilho em faixas de cor. Volta um canvas pequeno (ampliado sem
  // suavizar no desenho).
  const LUZPX = { d: null, g: null }, BY4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const LUTPX = (() => { const d = new Uint8Array(4096), g = new Uint8Array(4096); for (let b = 0; b < 16; b++) for (let v = 0; v < 256; v++) { const lim = (BY4[b] + 0.5) / 16, p = v / 255 * 4, q = Math.floor(p), r = v / 255 * 5, s = Math.floor(r); d[b * 256 + v] = Math.round(Math.min(4, q + (p - q > lim ? 1 : 0)) * 255 / 4); g[b * 256 + v] = Math.min(255, Math.round((s + (r - s > lim ? 1 : 0)) * 51)); } return { d, g }; })();
  function luzPixel(src, sc, qual) {
    const W = Math.max(1, Math.round(sc.cols * 8)), H = Math.max(1, Math.round(sc.rows * 8));
    let c = LUZPX[qual];
    if (!c) { c = LUZPX[qual] = document.createElement('canvas'); c.g = c.getContext('2d', { willReadFrequently: true }); }
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const g = c.g, lut = LUTPX[qual]; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'copy'; g.imageSmoothingEnabled = true; g.drawImage(src, 0, 0, W, H); g.globalCompositeOperation = 'source-over';
    const im = g.getImageData(0, 0, W, H), D = im.data;
    // (lote 593) a mesma conta, tirada de uma tabela pronta (16 lugares do pontilhado × 256 tons)
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { const o = ((y & 3) * 4 + (x & 3)) << 8; if (qual === 'd') D[i + 3] = lut[o + D[i + 3]]; else if (D[i + 3]) { D[i] = lut[o + D[i]]; D[i + 1] = lut[o + D[i + 1]]; D[i + 2] = lut[o + D[i + 2]]; } }
    g.putImageData(im, 0, 0);
    c.pxW = W; c.pxH = H;
    return c;
  }
  const FOG = 'rgb(6,8,14)';
  const mk = (w, hh, opt) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; c.g = c.getContext('2d', opt); return c; };
  const clear = c => { c.g.setTransform(1, 0, 0, 1, 0, 0); c.g.globalCompositeOperation = 'source-over'; c.g.globalAlpha = 1; c.g.clearRect(0, 0, c.width, c.height); };

  let sid = null, M = 1, mw = 0, mh = 0;
  let cReveal, cHide, cLit, cGlow, cLitS, cGlowS, cVis, cSample, cTmp, cTmp2, cDark, cFog;
  let cVeil = null, veilColor = 'rgba(6,9,20,0.52)';      // o véu só ganha canvas quando o mestre liga; a cor vem do tema
  const expl = new Map();
  let dirty = true, manualStale = true, staticStale = true;
  const stats = { ms: 0 };                // tempo do último recálculo, para acompanhar desempenho
  let viewerSrc = [];
  // veil: a camada do véu do mestre (ou null); veilOf: de quem é a visão que ele mostra ('*' = todos os jogadores, ou o id de um token)
  // flick: as luzes que tremulam (chamas), com o polígono do que cada uma alcança, para o mapa animar o brilho delas
  const out = { dark: null, glow: null, fog: null, vis: null, w: 0, h: 0, noSource: false, veil: null, veilOf: null, flick: [] };
  let flickU = [], litMudou = true, sigP = null, sigT = null, sigD = null;      // (lote 593) o que já está pintado
  let flickS = [];                         // as das luzes fixas (refeitas só quando paredes ou luzes mudam)

  function ensure(sc) {
    const W = sc.cols * sc.cell, H = sc.rows * sc.cell;
    const m = Math.min(1, 1536 / Math.max(W, H));
    const w = Math.max(2, Math.ceil(W * m)), hh = Math.max(2, Math.ceil(H * m));
    const andou = sid === sc.id && !!sc.gm && deslizaExpl(sc, w, hh, m);
    if (sid === sc.id && w === mw && hh === mh && m === M) return;
    const same = sid === sc.id, oldM = M;
    const doMundo = !same && !!sid && !!gmO && !!sc.gm && gmO.m === sc.gm.m; if (!same && sid) { if (doMundo) guardaJanela(); flushExplored(); }      // (lote 535) outra janela do mesmo mundo: a memória do lugar vai junto
    sid = sc.id; M = m; mw = w; mh = hh;
    cReveal = mk(w, hh); cHide = mk(w, hh); cLit = mk(w, hh); cGlow = mk(w, hh); cLitS = mk(w, hh); cGlowS = mk(w, hh);
    cVis = mk(w, hh);
    // Cópia pequena da máscara de visão, só para consultar pontos (canSee) sem custo.
    cSample = mk(Math.max(2, Math.ceil(w / 2)), Math.max(2, Math.ceil(hh / 2)), { willReadFrequently: true });
    cTmp = mk(w, hh); cTmp2 = mk(w, hh); cDark = mk(w, hh); cFog = mk(w, hh);
    cVeil = null;
    manualStale = true; staticStale = true; dirty = true; sigP = sigT = sigD = null; out.dark = null;
    if (same) {
      if (!andou) for (const [k, c] of expl) {
        const n = mk(w, hh);
        n.g.drawImage(c, 0, 0, c.width * m / oldM, c.height * m / oldM);
        n.touched = true; expl.set(k, n);
      }
    } else {
      const quem = doMundo ? [...expl.keys()] : []; expl.clear(); if (!doMundo) mundo.clear(); gmO = gmDe(sc); const o0 = String((sc.explored || {})['@o'] || '').split(',').map(Number), dO = gmO && o0.length === 2 && o0.every(Number.isFinite) ? [(o0[0] - gmO.x) * sc.cell * m, (o0[1] - gmO.y) * sc.cell * m] : [0, 0];
      for (const k of quem) { const c = mk(w, hh); poeJanela(c, k, sc.cell * m); c.touched = true; expl.set(k, c); }
      for (const k in sc.explored || {}) {
        if (k[0] === '@') { if (!mundo.has(k)) guardaMundo(k, sc.explored[k]); continue; }
        const c = expl.get(k) || mk(w, hh); expl.set(k, c);
        const im = new Image();
        im.onload = () => { if (expl.get(k) === c) { c.g.drawImage(im, dO[0], dO[1], c.width, c.height); dirty = true; Render.request(); } };
        im.src = sc.explored[k];
      }
    }
  }

  /* (lote 535) no mundo grande, o que foi explorado anda com a janela; o que ficou para trás é guardado por pedaço ('@quem@cx,cy'),
     em 2 pontos por quadrado, e volta quando a janela volta */
  const mundo = new Map(); let gmO = null;
  const gmDe = sc => (sc.gm ? { m: sc.gm.m, x: sc.gm.x0 * sc.gm.P, y: sc.gm.y0 * sc.gm.Q, x0: sc.gm.x0, y0: sc.gm.y0, w: sc.gm.w, h: sc.gm.h, P: sc.gm.P, Q: sc.gm.Q, c: sc.cell } : null);
  function guardaMundo(k, url) { if (k === '@o' || typeof url !== 'string') return; const t = mk(1, 1); mundo.set(k, t); const im = new Image(); im.onload = () => { if (mundo.get(k) !== t) return; t.width = im.width; t.height = im.height; t.g.drawImage(im, 0, 0); }; im.src = url; }
  const chaveP = (k, x, y) => '@' + k + '@' + x + ',' + y;
  function guardaJanela() {
    const g = gmO, u = g.c * M; for (const [k, c] of expl) for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const t = mk(g.P * 2, g.Q * 2); t.g.drawImage(c, x * g.P * u, y * g.Q * u, g.P * u, g.Q * u, 0, 0, t.width, t.height); t.touched = true; mundo.set(chaveP(k, g.x0 + x, g.y0 + y), t); }
  }
  function poeJanela(n, k, u) { const g = gmO; for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const t = mundo.get(chaveP(k, g.x0 + x, g.y0 + y)); if (t && t.width > 1) n.g.drawImage(t, 0, 0, t.width, t.height, x * g.P * u, y * g.Q * u, g.P * u, g.Q * u); } }
  function deslizaExpl(sc, w, hh, m) {
    const o = gmDe(sc), a = gmO; if (!a) { gmO = o; return false; } if (o.x === a.x && o.y === a.y && o.w === a.w && o.h === a.h) return false;
    guardaJanela(); gmO = o; manualStale = staticStale = dirty = true; const u = o.c * m;
    for (const [k, c] of expl) { const n = mk(w, hh); n.touched = true; poeJanela(n, k, u); n.g.drawImage(c, (a.x - o.x) * u, (a.y - o.y) * u, c.width * m / M, c.height * m / M); expl.set(k, n); }
    return true;
  }
  function flushExplored() {
    const sc = Store.S.scenes[sid];
    if (!sc) return;
    let any = false;
    for (const [k, c] of expl) {
      if (!c.touched) continue;
      c.touched = false;
      let url = '';
      try { url = c.toDataURL('image/webp', 0.7); if (!url.startsWith('data:image/webp')) url = c.toDataURL('image/png'); } catch (e) { url = ''; }
      if (url) { sc.explored[k] = url; any = true; }
    }
    if (sc.gm && gmO) { if (any) sc.explored['@o'] = gmO.x + ',' + gmO.y; for (const [k, t] of mundo) if (t.touched && t.width) { t.touched = false; try { sc.explored[k] = t.toDataURL('image/webp', 0.6); any = true; } catch (e) { /* sem guardar */ } } }
    if (any) Persist.explored(sc.id);
  }
  const saveExplored = debounce(flushExplored, 1500);

  function polyPath(g, poly) {
    g.beginPath();
    g.moveTo(poly[0], poly[1]);
    for (let i = 2; i < poly.length; i += 2) g.lineTo(poly[i], poly[i + 1]);
    g.closePath();
  }

  /* ---- Névoa manual: cada pincelada é uma operação guardada na cena ---- */
  function drawOp(c, op, comp) {
    const g = c.g;
    g.save();
    g.setTransform(M, 0, 0, M, 0, 0);
    g.globalCompositeOperation = comp;
    g.fillStyle = g.strokeStyle = FOG;
    if (op.k === 'all') g.fillRect(-10, -10, mw / M + 20, mh / M + 20);
    else if (op.k === 'rect') g.fillRect(op.x, op.y, op.w, op.h);
    else if (op.pts && op.pts.length >= 2) {
      g.lineCap = g.lineJoin = 'round'; g.lineWidth = op.s;
      g.beginPath(); g.arc(op.pts[0], op.pts[1], op.s / 2, 0, TAU); g.fill();
      if (op.pts.length > 2) {
        g.beginPath(); g.moveTo(op.pts[0], op.pts[1]);
        for (let i = 2; i < op.pts.length; i += 2) g.lineTo(op.pts[i], op.pts[i + 1]);
        g.stroke();
      }
    }
    g.restore();
  }
  function paintOp(op) {
    const a = op.m === 'r' ? cReveal : cHide, b = op.m === 'r' ? cHide : cReveal;
    drawOp(a, op, 'source-over');
    drawOp(b, op, 'destination-out');
  }
  function rebuildManual(sc) {
    clear(cReveal); clear(cHide);
    // (lote 489) o que a região revelou sozinha entra logo depois do último "tudo": o que o mestre pintar à mão vale por cima
    const rv = sc.rv && Array.isArray(sc.rv.p) ? sc.rv : null, u = rv ? sc.fogOps.reduce((a, o, i) => (o.k === 'all' ? i : a), -1) : 0, abre = () => { if (rv) for (let i = 0; i + 1 < rv.p.length; i += 2) paintOp({ m: 'r', k: 'free', s: rv.s * sc.cell, pts: [rv.p[i] * sc.cell, rv.p[i + 1] * sc.cell] }); };
    if (u < 0) abre(); sc.fogOps.forEach((op, i) => { paintOp(op); if (rv && i === u) abre(); });
  }

  // O que barra a luz: as paredes efetivas (uma abertura sobre uma parede tira aquele trecho dela), com as
  // cortinas fechadas. Para a VISÃO de um token vale Walls.sightFor, que deixa passar pela cortina de quem
  // está encostado nela.
  const segsOf = sc => Walls.of(sc).sightAll;

  function fixedLights(sc) {
    const L = [], cell = sc.cell;
    for (const l of sc.lights) if (l.on && l.dim > 0) L.push({ x: l.x, y: l.y, bright: l.bright * cell, dim: l.dim * cell, c: l.c, fl: !!l.fl, k: l.id });
    return L;
  }
  function tokenLights(sc) {
    const L = [], cell = sc.cell;
    for (const t of sc.tokens) {
      if (!t.light || !t.light.on || t.hidden || !(t.light.dim > 0)) continue;
      const [lx, ly, half] = tokC(t, sc);                       // (lote 121: o objeto comprido, pelo meio dele)
      L.push({ x: lx, y: ly, bright: t.light.bright * cell + half, dim: t.light.dim * cell + half, c: t.light.c, fl: !!t.light.fl, k: t.id, f: Facho.de(t), prop: !!t.prop });
    }
    return L;
  }
  // Pinta uma luz (bloqueada pelas paredes) na máscara de alcance e na de cor. A que tremula fica anotada em `flick`.
  function paintLight(L, segs, lit, glow, flick) {
    const poly = Geo.visPoly(L.x + 0.31, L.y + 0.17, segs, L.x - L.dim, L.y - L.dim, L.x + L.dim, L.y + L.dim);
    if (L.fl && flick) flick.push({ poly, x: L.x, y: L.y, r: L.dim, c: L.c, k: L.k });
    const mid = clamp(L.bright / L.dim, 0.05, 0.95);
    for (const c of [lit, glow]) {
      const g = c.g;
      g.save();
      g.setTransform(M, 0, 0, M, 0, 0);
      polyPath(g, poly); g.clip(); if (L.f) { g.beginPath(); g.moveTo(L.x, L.y); g.arc(L.x, L.y, L.dim, L.f.d - L.f.a / 2, L.f.d + L.f.a / 2); g.closePath(); g.moveTo(L.x, L.y); g.arc(L.x, L.y, L.dim * 0.11, 0, TAU); g.clip(); }      // (lote 487) a lanterna: o facho, e um pouco em volta de quem segura
      const gr = g.createRadialGradient(L.x, L.y, 0, L.x, L.y, L.dim);
      if (c === glow) { gr.addColorStop(0, hexA(L.c, 0.34)); gr.addColorStop(mid * 0.6, hexA(L.c, 0.16)); gr.addColorStop(mid, hexA(L.c, 0.07)); gr.addColorStop(1, hexA(L.c, 0)); }      // (lote 405: a cor fica perto da luz; a borda some)
      else { gr.addColorStop(0, 'rgba(6,8,14,1)'); gr.addColorStop(mid, 'rgba(6,8,14,0.9)'); gr.addColorStop(1, 'rgba(6,8,14,0)'); }
      g.fillStyle = gr;
      g.fillRect(L.x - L.dim, L.y - L.dim, L.dim * 2, L.dim * 2);
      g.restore();
    }
  }

  const ownedBy = (t, key) => !!t.owner && (key === '*' || t.owner === key || t.owner === '*');

  // Desenha em `target` tudo o que enxergam os tokens escolhidos por `who` (uma função token → sim/não).
  function computeVis(sc, who, target, B, mode, isViewer) {
    const g = target.g, cell = sc.cell;
    clear(target);
    let n = 0;
    for (const t of sc.tokens) {
      if (!t.vis || !t.vis.on || !who(t)) continue;
      n++;
      const half = t.size * cell / 2, cx = t.x + half, cy = t.y + half;
      // (lote 18) de cima se vê mais longe: com a visão pelo relevo, o alcance cresce com a altura
      const cego = Array.isArray(t.conds) && t.conds.includes('cego');      // (lote 323) cego: enxerga só 1 quadrado
      const range = cego ? cell + half : t.vis.range > 0 ? (t.vis.range + (typeof Relevo !== 'undefined' ? Relevo.alcanceExtra(sc, t) : 0) + (t.alto ? 6 : 0)) * cell + half : 0;
      const bx = range ? [cx - range, cy - range, cx + range, cy + range] : B;
      const poly = Geo.visPoly(cx + 0.31, cy + 0.17, Walls.sightFor(sc, t), bx[0], bx[1], bx[2], bx[3]);
      const self = half + cell * 0.6;
      const dr = t.vis.dark > 0 && !cego ? t.vis.dark * cell + half : 0;
      // Desenha direto no alvo, recortado pela linha de visão (e pelo alcance, se houver).
      g.save();
      g.setTransform(M, 0, 0, M, 0, 0);
      polyPath(g, poly); g.clip();
      if (range) { g.beginPath(); g.arc(cx, cy, range, 0, TAU); g.clip(); }
      g.fillStyle = FOG;
      if (mode === 'escuro') {
        g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(cLit, 0, 0); g.restore();
        g.beginPath(); g.arc(cx, cy, Math.max(dr, self), 0, TAU); g.fill();
      } else {
        g.fillRect(bx[0] - 2, bx[1] - 2, bx[2] - bx[0] + 4, bx[3] - bx[1] + 4);
      }
      g.restore();
      if (isViewer) viewerSrc.push({ poly, cx, cy, dr });
    }
    if (sc.fog.manual) {
      g.drawImage(cReveal, 0, 0);
      g.globalCompositeOperation = 'destination-out';
      g.drawImage(cHide, 0, 0);
      g.globalCompositeOperation = 'source-over';
    }
    return n;
  }

  // Se o cálculo falhar no meio, as máscaras podem ter ficado pela metade: a visão continua marcada como
  // pendente, para o quadro seguinte tentar de novo (e a rede de segurança do desenho cobrir o mapa enquanto isso).
  function update(sc, viewer) {
    try { return compute(sc, viewer); }
    catch (err) { dirty = true; throw err; }
  }

  function compute(sc, viewer) {
    const t0 = performance.now();
    ensure(sc);
    if (manualStale) { rebuildManual(sc); manualStale = false; }
    dirty = false;
    const cell = sc.cell, W = sc.cols * cell, H = sc.rows * cell;
    const gm = viewer === 'gm';
    const mode = sc.light, fog = sc.fog;
    const fogOn = fog.dynamic || fog.manual;
    const lit = mode !== 'claro';
    const segs = segsOf(sc);
    const B = [-cell, -cell, W + cell, H + cell];
    out.w = mw / M; out.h = mh / M;
    out.noSource = false;
    viewerSrc = [];
    const veil = gm ? veilState(sc) : null;
    let groupReady = false;                // a visão de todos os jogadores já está em cTmp2?

    // 1) Onde a luz chega. As luzes fixas só são refeitas quando paredes ou luzes mudam;
    //    as que os tokens carregam são refeitas a cada movimento.
    if (lit) {
      /* (lote 593) a casa de vários andares tem dezenas de luzes (velas, tochas, lareiras). As dos objetos entram no grupo das
         paradas: só são refeitas quando uma delas ou uma parede muda. As dos tokens, só quando uma delas muda */
      const TL = tokenLights(sc), cara = L => L.k + ',' + L.x + ',' + L.y + ',' + L.bright + ',' + L.dim + ',' + L.c + ',' + (L.fl ? 1 : 0) + (L.f ? ',' + L.f.d + ',' + L.f.a : ''), sP = TL.filter(L => L.prop).map(cara).join(';'), sT = TL.filter(L => !L.prop).map(cara).join(';');
      const paradas = staticStale || sP !== sigP; litMudou = paradas || sT !== sigT;
      if (paradas) {
        clear(cLitS); clear(cGlowS);
        flickS = [];
        for (const L of fixedLights(sc)) paintLight(L, segs, cLitS, cGlowS, flickS);
        for (const L of TL) if (L.prop) paintLight(L, segs, cLitS, cGlowS, flickS);
        staticStale = false; sigP = sP;
      }
      if (litMudou) {
        clear(cLit); clear(cGlow);
        cLit.g.drawImage(cLitS, 0, 0); cGlow.g.drawImage(cGlowS, 0, 0);
        const flickT = [];
        for (const L of TL) if (!L.prop) paintLight(L, segs, cLit, cGlow, flickT);
        flickU = flickS.concat(flickT); sigT = sT;
      }
      out.flick = flickU;
    } else { out.flick = []; sigP = sigT = sigD = null; }

    // 2) O que cada jogador (ou o grupo) enxerga
    const vkey = gm ? null : (fog.shared ? '*' : viewer);
    let nViewer = 0;
    if (fog.dynamic) {
      // (o jogador de verdade, na mesa, só precisa da própria visão; o mestre calcula a de todos, para o "Vendo como")
      const keys = fog.shared ? ['*'] : Nuvem.jogador() ? [viewer] : Store.S.players.map(p => p.id);
      for (const key of keys) {
        const isViewer = key === vkey;
        if (!isViewer && !fog.explored) continue;
        const target = isViewer ? cVis : cTmp2;
        const n = computeVis(sc, t => ownedBy(t, key), target, B, mode, isViewer);
        if (isViewer) nViewer = n;
        groupReady = !isViewer && key === '*';
        if (fog.explored) {
          let e = expl.get(key);
          if (!e) { e = mk(mw, mh); expl.set(key, e); }
          e.g.drawImage(target, 0, 0);
          e.touched = true;
        }
      }
      if (fog.explored) saveExplored();
    } else if (!gm) {
      if (fog.manual) { clear(cVis); cVis.g.drawImage(cReveal, 0, 0); }
      for (const t of sc.tokens) {
        if (!t.vis || !t.vis.on || !ownedBy(t, vkey) || !(t.vis.dark > 0)) continue;
        const half = t.size * cell / 2;
        viewerSrc.push({ poly: null, cx: t.x + half, cy: t.y + half, dr: t.vis.dark * cell + half });
      }
    }

    // 3) Escuridão (com os buracos de luz)
    const emPx = !!(sc.px && App.fxPixel !== false), sD = lit ? mode + '|' + gm + '|' + emPx + '|' + viewerSrc.filter(s => s.dr).map(s => s.cx + ',' + s.cy + ',' + s.dr).join(';') : null;
    if (lit && !litMudou && sD === sigD && out.dark && !viewerSrc.some(s => s.dr)) { /* (lote 593) nada mudou na luz: a escuridão de antes serve */ }
    else if (lit) {
      const g = cDark.g; sigD = sD;
      clear(cDark);
      const a = mode === 'penumbra' ? 0.46 : (gm ? 0.68 : 0.9);
      g.fillStyle = `rgba(6,8,16,${a})`;
      g.fillRect(0, 0, mw, mh);
      g.globalCompositeOperation = 'destination-out';
      g.drawImage(cLit, 0, 0);
      g.setTransform(M, 0, 0, M, 0, 0);
      for (const s of viewerSrc) {
        if (!s.dr) continue;
        g.save();
        if (s.poly) { polyPath(g, s.poly); g.clip(); }
        const gr = g.createRadialGradient(s.cx, s.cy, 0, s.cx, s.cy, s.dr);
        gr.addColorStop(0, 'rgba(0,0,0,0.72)'); gr.addColorStop(0.8, 'rgba(0,0,0,0.62)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.fillRect(s.cx - s.dr, s.cy - s.dr, s.dr * 2, s.dr * 2);
        g.restore();
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'source-over';
      out.dark = cDark; out.glow = cGlow; out.lit = cLit; out.M = M;
      // (lote 270) na cena com o mapa em pixel: a escuridão em degraus pontilhados e a luz em faixas, no ponto do mapa
      if (sc.px && App.fxPixel !== false) { try { out.dark = luzPixel(cDark, sc, 'd'); out.glow = luzPixel(cGlow, sc, 'g'); out.px = true; } catch (e) { out.px = false; } }
      else out.px = false;
    } else { out.dark = null; out.glow = null; out.lit = null; }

    // 4) Névoa
    if (!fogOn) { out.fog = null; out.vis = null; }
    else if (gm) {
      out.vis = null;
      if (fog.manual) {
        const g = cFog.g;
        clear(cFog);
        if (fog.dynamic) {
          // revelado à força aparece num tom claro; escondido à força, num tom escuro
          const tg = cTmp.g;
          clear(cTmp);
          tg.fillStyle = 'rgba(150,235,180,0.16)'; tg.fillRect(0, 0, mw, mh);
          tg.globalCompositeOperation = 'destination-in'; tg.drawImage(cReveal, 0, 0);
          tg.globalCompositeOperation = 'source-over';
          g.drawImage(cTmp, 0, 0);
          g.globalAlpha = 0.5; g.drawImage(cHide, 0, 0); g.globalAlpha = 1;
        }
        else {
          g.fillStyle = 'rgba(6,8,14,0.5)'; g.fillRect(0, 0, mw, mh);
          g.globalCompositeOperation = 'destination-out'; g.drawImage(cReveal, 0, 0);
          g.globalCompositeOperation = 'source-over';
        }
        out.fog = cFog;
      } else out.fog = null;
    } else {
      const g = cFog.g;
      clear(cFog);
      g.fillStyle = FOG; g.fillRect(0, 0, mw, mh);
      g.globalCompositeOperation = 'destination-out';
      if (fog.dynamic && fog.explored) {
        const e = expl.get(vkey);
        if (e) { g.globalAlpha = 0.45; g.drawImage(e, 0, 0); g.globalAlpha = 1; }
      }
      g.drawImage(cVis, 0, 0);
      g.globalCompositeOperation = 'source-over';
      if (fog.manual && fog.dynamic) g.drawImage(cHide, 0, 0);
      out.fog = cFog; out.vis = cVis; out.exp = fog.dynamic && fog.explored ? expl.get(vkey) || null : null;      // (lote 428: o já explorado, para os telhados)
      out.noSource = fog.dynamic && nViewer === 0;
      const sg = cSample.g;
      sg.clearRect(0, 0, cSample.width, cSample.height);
      sg.drawImage(cVis, 0, 0, cSample.width, cSample.height);
    }
    // 5) Véu do mestre (quando ele pede): tudo o que nenhum jogador enxerga agora fica coberto por uma camada
    //    escura e translúcida; o que eles enxergam continua com o brilho normal. Vale a mesma conta da visão dos
    //    jogadores (paredes, portas, cortinas, escuridão, luzes, visão no escuro). Com um token selecionado
    //    sozinho, a conta é só a dele, tenha dono ou não.
    out.veil = null; out.veilOf = null;
    if (veil) {
      if (veil.tok) computeVis(sc, t => t === veil.tok, cTmp2, B, mode, false);
      else if (!groupReady) computeVis(sc, t => ownedBy(t, '*'), cTmp2, B, mode, false);
      if (!cVeil) cVeil = mk(mw, mh);
      const g = cVeil.g;
      clear(cVeil);
      g.fillStyle = veilColor; g.fillRect(0, 0, mw, mh);
      g.globalCompositeOperation = 'destination-out';
      g.drawImage(cTmp2, 0, 0);
      g.globalCompositeOperation = 'source-over';
      out.veil = cVeil; out.veilOf = veil.tok ? veil.tok.id : '*';
    }
    stats.ms = performance.now() - t0;
    return out;
  }

  // Quem está olhando enxerga este ponto do mapa?
  function canSee(x, y) {
    if (!out.vis) return true;
    const kx = cSample.width / mw, ky = cSample.height / mh;
    const px = Math.floor(x * M * kx), py = Math.floor(y * M * ky);
    if (px < 0 || py < 0 || px >= cSample.width || py >= cSample.height) return false;
    return cSample.g.getImageData(px, py, 1, 1).data[3] > 60;
  }

  // Para o jogador: este ponto do mapa está coberto pela névoa (nunca visto, ou escondido pelo mestre)? O que
  // ele já explorou e não vê agora aparece esmaecido: não conta como coberto.
  // (o ponto da névoa é copiado para uma folha de um pixel, feita para leitura: ler direto da névoa inteira é lento)
  let cPonto = null;
  function covered(x, y) {
    if (isGM() || !out.fog) return false;
    const px = Math.floor(x * M), py = Math.floor(y * M);
    if (px < 0 || py < 0 || px >= mw || py >= mh) return true;
    try {
      if (!cPonto) cPonto = mk(1, 1, { willReadFrequently: true });
      cPonto.g.clearRect(0, 0, 1, 1);
      cPonto.g.drawImage(out.fog, px, py, 1, 1, 0, 0, 1, 1);
      return cPonto.g.getImageData(0, 0, 1, 1).data[3] > 200;
    } catch (e) { return false; }
  }

  function resetExplored(sc) {
    for (const c of expl.values()) clear(c);
    expl.clear(); mundo.clear();
    sc.explored = {};
    Persist.explored(sc.id);
    dirty = true;
  }

  // Decide, a partir de uma operação do Store, o que precisa ser refeito.
  function onOp(op, inv) {
    // (lote 7) a Fumaça e a Muralha de cristais barram a visão e a luz, como as paredes
    if (FX.mexeNaBarreira && FX.mexeNaBarreira(op, inv)) { dirty = true; staticStale = true; return; }
    if (op.t === 'scn') {
      // Só o que muda luz, névoa ou o tamanho da cena pede recálculo; turnos, miras e clima, não.
      const p = op.p || {};
      if ('light' in p || 'fog' in p || 'cols' in p || 'rows' in p || 'cell' in p) { dirty = true; staticStale = true; }
      if ('rv' in p) { manualStale = true; dirty = true; }
      if ('relevoVisao' in p || 'grid' in p) dirty = true;                 // (lote 18) a visão pelo relevo
      return;
    }
    // (lote 18) com a visão pelo relevo, as áreas de terreno barram: mudar uma refaz a visão
    if (op.c === 'shapes') { const sc = Store.scene(); if (sc && sc.relevoVisao) dirty = true; return; }
    if (op.c === 'fogOps') { manualStale = true; dirty = true; return; }
    if (op.c === 'walls' || op.c === 'lights') { dirty = true; staticStale = true; return; }
    if (op.c === 'tokens') {
      if (op.t !== 'upd') { dirty = true; return; }
      const p = op.p;
      // (lote 593) andou quem não enxerga, não ilumina e não barra (um guarda, um objeto): a visão de todos continua a mesma
      { const t = Store.get('tokens', op.id); if (t && !(t.vis && t.vis.on) && !(t.light && t.light.on && t.light.dim > 0) && !('vis' in p) && !('light' in p) && !(t.prop && Props.P[t.prop] && Props.P[t.prop].parede)) { if ('owner' in p || 'hidden' in p) dirty = true; return; } }
      if ('x' in p || 'y' in p || 'size' in p || 'vis' in p || 'light' in p || 'owner' in p || 'hidden' in p) dirty = true;
      // (lote 48) o portão, a grade e a cortina que são objetos: mexer neles muda as paredes da cena
      if ('est' in p || 'rot' in p || 'x' in p || 'y' in p || 'size' in p) { const t = Store.get('tokens', op.id), d = t && t.prop ? Props.P[t.prop] : null; if (d && d.parede) { dirty = true; staticStale = true; } }
    }
  }

  return {
    update, canSee, covered, onOp, out, stats, resetExplored, flushExplored,
    isDirty: () => dirty,
    invalidate() { dirty = true; },
    // A seleção mudou: o véu do mestre pode passar a valer para outro token (ou voltar ao grupo). Só então refaz.
    selChanged() { const v = veilState(Store.scene()); if ((v ? (v.tok ? v.tok.id : '*') : null) !== out.veilOf) dirty = true; },
    setVeilColor(c) { if (c && c !== veilColor) { veilColor = c; dirty = true; } },
    previewOp(op) { if (cReveal) { paintOp(op); dirty = true; } },
    restoreManual() { manualStale = true; dirty = true; },
  };
})();
