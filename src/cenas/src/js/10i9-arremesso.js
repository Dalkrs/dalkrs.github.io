/* ---------------------------------------------------------------
   10i9. DESTRUIR O CENÁRIO (lote 441): arrancar e arremessar (árvore, pilar, pedra, objeto), derrubar no lugar, arremessar
   um personagem (e a parede racha ou quebra), derrubar uma casa ou o teto, quebrar a ponte.
   Quem usa: o mestre (Shift+X, ou o botão direito), o chefe (a mecânica "Arremessar algo"), a habilidade com sp.arr, e
   qualquer jogador (Shift+X), com o pedido ao mestre. Quem muda o mapa é sempre o programa do mestre.
   · A peça do mapa em pixel sai pela marca 'cenario' (rem) e vira um objeto caído de verdade (06cm); o objeto da cena vai ele mesmo.
   · t.vo = { x, y (de onde), nt, k: 'voa' | 'rola' | 'tomba', d }: cada aparelho anima o boneco (ou o objeto) até onde ele já está.
   · O chão fica raspado; quem leva, o mestre confirma na janela. "Restaurar o cenário" devolve tudo.
   --------------------------------------------------------------- */
const Arremesso = (() => {
  const setTimeout = (fn, ms) => window.setTimeout(Previa.prende(fn), ms);      // (lote 467) cada relógio lembra de qual golpe ele é
  const MODOS = [['arremessar', 'Arremessar', 'Uma árvore, um pilar, um objeto ou um personagem', '🪵'], ['derrubar', 'Derrubar no lugar', 'A árvore ou o pilar tomba para um lado', '🌲'], ['pessoa', 'Arremessar alguém', 'Um aliado, um inimigo ou você mesmo', '🤾'], ['ruir', 'Derrubar casa ou teto', 'A casa vira entulho; no resto, o teto cai', '🏚'], ['ponte', 'Quebrar a ponte', 'Abre um vão: quem está em cima cai', '🌉']];
  const DO_NADA = { arvore: ['Árvore', 'arvoreTombada', 3], tronco: ['Tronco', 'troncoLancado', 2], pilar: ['Pilar', 'pilarTombado', 3], pedra: ['Pedra', 'pedraLancada', 1] };
  const PILAR = /^(coluna|pilar|estatua|obelisco|totem|menir)/i, NAO = /^(armadilha|entrada|chegada|emboscada|sangue|corpo|flechas|armasCaidas|flores|cogumelos|tapete|runa|bombaChao|marca|circulo|lago|mosaico)/i;
  const op = { modo: 'arremessar', md: 'v', nada: 'tronco', par: 'r', r: 3 };
  const pode = () => isGM() || (Nuvem.modo && Nuvem.modo() === 'jogador');
  const toast = (x, o) => UI.toast(x, Object.assign({ key: 'arr' }, o));
  const plano = sc => (sc.px && typeof PixelMapa !== 'undefined' ? PixelMapa.planoVivo(sc) : null);

  /* ---------------- achar no mapa ---------------- */
  // a peça que dá para arrancar no ponto → { t: 'T' | 'R' | 'e' | 'prop' | 'tok', tipo: arvore | pilar | pedra | objeto | pessoa, nome, x, y, r, o | id }
  function pecaEm(sc, p, modo) {
    const c = sc.cell, l = sc.tokens;
    if (modo === 'pessoa') { for (let i = l.length - 1; i >= 0; i--) { const t = l[i], s = (t.size || 1) * c; if (!t.prop && (isGM() || !t.hidden) && Math.hypot(p.x - t.x - s / 2, p.y - t.y - s / 2) <= s / 2) return { t: 'tok', tipo: 'pessoa', nome: tokName(t), x: t.x + s / 2, y: t.y + s / 2, r: s / 2, id: t.id }; } return null; }
    for (let i = l.length - 1; i >= 0; i--) {
      const t = l[i], d = t.prop ? Props.P[t.prop] : null; if (!d || t.armd || d.armadilha || d.passagem || d.marca || (d.parede && !d.cob) || NAO.test(t.prop) || (t.hidden && !isGM())) continue;
      const [w, hh] = tokWH(t), x = t.x + w * c / 2, y = t.y + hh * c / 2, r = Math.max(w, hh) * c / 2; if (d.cob ? Math.hypot(p.x - x, p.y - y) > r : p.x < t.x || p.y < t.y || p.x > t.x + w * c || p.y > t.y + hh * c) continue;
      const tipo = PILAR.test(t.prop) ? 'pilar' : /^(arvore|pinheiro|palmeira|tronco|toco)/i.test(t.prop) ? 'arvore' : /^(pedra|rocha)/i.test(t.prop) ? 'pedra' : 'objeto'; if (modo === 'derrubar' && tipo === 'objeto') continue;
      return { t: 'prop', tipo, nome: t.name || d.n, x, y, r, id: t.id };
    }
    const pl = plano(sc); let m = null;
    if (pl) for (const o of pl.o) if (o[0] === 'T' || o[0] === 'e' || (o[0] === 'R' && modo !== 'derrubar')) { const r = (o[3] || 0.9) * c, d = Math.hypot(o[1] * c - p.x, o[2] * c - p.y); if (d <= r + c * 0.15 && (!m || d / r < m.k)) m = { k: d / r, o, r }; }
    return m ? { t: m.o[0], tipo: { T: 'arvore', R: 'pedra', e: 'pilar' }[m.o[0]], nome: { T: 'Árvore', R: 'Pedra', e: 'Estátua' }[m.o[0]], x: m.o[1] * c, y: m.o[2] * c, r: m.r, o: m.o } : null;
  }
  const caixaDe = o => { if (o[0] === 'h') { const v = Math.abs((o[3] || 0) % 180) > 45 && Math.abs((o[3] || 0) % 180) < 135, a = (v ? o[4] : o[5]) / 2, b = (v ? o[5] : o[4]) / 2; return [o[1] - a, o[2] - b, o[1] + a, o[2] + b]; } if (o[0] === 'Y') return [o[1] - o[3] / 2, o[2] - o[4] / 2, o[1] + o[3] / 2, o[2] + o[4] / 2]; if (o[0] === 'o' || o[0] === 'c') return [o[1] - o[3], o[2] - o[3], o[1] + o[3], o[2] + o[3]]; if (o[0] === 's') return [o[1] - (o[3] || 2) / 2, o[2] - (o[4] || 2) / 2, o[1] + (o[3] || 2) / 2, o[2] + (o[4] || 2) / 2]; return [Math.min(o[1], o[3]), Math.min(o[2], o[4]), Math.max(o[1], o[3]), Math.max(o[2], o[4])]; };
  function casaEm(sc, p) { const pl = plano(sc), c = sc.cell, x = p.x / c, y = p.y / c; if (!pl) return null; for (let i = pl.o.length - 1; i >= 0; i--) { const o = pl.o[i]; if (!Array.isArray(o) || !/^[hbqocYs]$/.test(o[0])) continue; const q = caixaDe(o); if (x >= q[0] && x <= q[2] && y >= q[1] && y <= q[3]) return { o, q }; } return null; }
  // o vão: 2 quadrados do tabuleiro no lugar do clique → [x0, y0, x1, y1, largura], em quadrados
  function ponteEm(sc, p) {
    const pl = plano(sc), c = sc.cell; if (!pl) return null;
    for (const o of pl.o) if (o[0] === 'B') {
      let [, x0, y0, x1, y1, , w] = o; if (!(w > 0)) { const a = Math.min(x0, x1), b = Math.max(x0, x1), d = Math.min(y0, y1), e = Math.max(y0, y1); if (b - a >= e - d) { w = e - d; x0 = a; x1 = b; y0 = y1 = (d + e) / 2; } else { w = b - a; y0 = d; y1 = e; x0 = x1 = (a + b) / 2; } }
      const L = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / L, uy = (y1 - y0) / L, dx = p.x / c - x0, dy = p.y / c - y0, t = dx * ux + dy * uy, n = Math.abs(dy * ux - dx * uy); if (t < -0.3 || t > L + 0.3 || n > w / 2 + 0.3) continue;
      const m = Math.min(1.1, L * 0.4), k = clamp(t, m + 0.2, Math.max(m + 0.2, L - m - 0.2)); return [x0 + ux * (k - m), y0 + uy * (k - m), x0 + ux * (k + m), y0 + uy * (k + m), w].map(v => Math.round(v * 100) / 100);
    }
    return null;
  }
  // até onde vai sem bater na parede → { x, y, bate, w (a parede) }
  function atePara(sc, x0, y0, x1, y1) {
    const L = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(L / (sc.cell * 0.2)); if (!n || !Walls.blocksMove(sc, x0, y0, x1, y1)) return { x: x1, y: y1 };
    let u = 1; for (let i = 1; i <= n; i++) if (Walls.blocksMove(sc, x0, y0, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) { u = i / n; break; }
    const bx = x0 + (x1 - x0) * u, by = y0 + (y1 - y0) * u, a = Math.max(0, u - sc.cell * 0.55 / L); return { x: x0 + (x1 - x0) * a, y: y0 + (y1 - y0) * a, bate: [bx, by] };
  }
  const naLinha = (sc, x0, y0, x1, y1, w, fora) => { const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1; return sc.tokens.filter(t => { if (t.prop || fora.includes(t.id) || Previa.escapou(t.id) || (t.conds || []).includes('banido') || Espiritual.longe(t, sc) || fora.some(id => Espiritual.naoAlcanca(sc.tokens.find(z => z.id === id), t, sc))) return false; const s = (t.size || 1) * sc.cell / 2, X = t.x + s, Y = t.y + s, k = clamp(((X - x0) * dx + (Y - y0) * dy) / L2, 0, 1); return Math.hypot(x0 + dx * k - X, y0 + dy * k - Y) <= w + s * 0.8; }); };
  const noCirculo = (sc, x, y, r, fora) => naLinha(sc, x, y, x, y, r, fora);

  /* ---------------- fazer (o mestre) ---------------- */
  const treme = () => { Marcas.tela('treme'); if (Nuvem.fxTela) Nuvem.fxTela('treme'); try { Ataque.som('acerto'); } catch (e) { /* sem som */ } };
  function poeira(x, y, r, an) { const f = { x0: Math.round(x), y0: Math.round(y), x1: Math.round(x), y1: Math.round(y), r: r || 1, c: '#b8a488', an: an || 'onda' }; App.habFx.push(Object.assign({ t0: performance.now(), seed: Math.random() * 6 }, f)); while (App.habFx.length > 48) App.habFx.shift(); if (Nuvem.fxHab) Nuvem.fxHab(f, null); Render.request(); }
  // tira a peça do lugar e põe o objeto caído em (x, y), virado para g. Dentro de um tx. → o id do objeto
  function muda(sc, pc, x, y, g, vo) {
    const c = sc.cell, vol = { n: [], p: [], w: [] }, rem = [], tipo = pc.tipo; let id = null;
    const forma = tipo === 'arvore' ? [pc.t === 'nada' ? DO_NADA[pc.nada][1] : 'arvoreTombada', pc.t === 'nada' ? DO_NADA[pc.nada][2] : clamp(Math.round(pc.r / c * 2 + 1), 2, 5)] : tipo === 'pilar' ? ['pilarTombado', pc.t === 'nada' ? 3 : clamp(Math.round(pc.r / c * 2 + 1), 2, 4)] : tipo === 'pedra' ? ['pedraLancada', pc.t === 'nada' ? 1 : clamp(Math.round(pc.r / c * 2), 1, 4)] : null;
    if (pc.t === 'prop') {
      const t = Store.get('tokens', pc.id); if (!t) return null; const d = Props.P[t.prop] || {}; id = t.id;
      vol.p.push([t.id, { x: t.x, y: t.y, rot: t.rot || 0, size: t.size, prop: t.prop, name: t.name, fw: t.fw, fh: t.fh, locked: t.locked }]);
      if (forma && !d.cob && !/^tronco/.test(t.prop)) Store.upd('tokens', id, { prop: forma[0], size: forma[1], fw: undefined, fh: undefined, name: Props.P[forma[0]].n, rot: g, x: Math.round(x - forma[1] * c / 2), y: Math.round(y - forma[1] * c / 2), vo });
      else { const [w, hh] = tokWH(t); Store.upd('tokens', id, { rot: d.fw ? t.rot || 0 : g, x: Math.round(x - w * c / 2), y: Math.round(y - hh * c / 2), vo }); }
    } else {
      const [pr, s] = forma, t = Props.novo(sc, pr, x - s * c / 2, y - s * c / 2, s, false); Object.assign(t, { x: Math.round(x - s * c / 2), y: Math.round(y - s * c / 2), rot: g, vo }); id = t.id; Store.add('tokens', t); vol.n.push(id);
      if (pc.o) { rem.push(pc.o.slice(0, 4)); const R = pc.r + c * 0.6, px = pc.x, py = pc.y; for (const w of sc.walls.slice()) if (w.k === 'wall' && Math.hypot(w.x1 - px, w.y1 - py) <= R && Math.hypot(w.x2 - px, w.y2 - py) <= R) { vol.w.push(JSON.parse(JSON.stringify(w))); Store.del('walls', w.id); } }
    }
    Marcas.registrar(sc, pc.x, pc.y, Object.assign({ vol }, rem.length ? { rem } : null)); return id;
  }
  const grau = (x0, y0, x1, y1) => ((Math.round(Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI) % 360) + 360) % 360;
  // a marca do arrasto, de (x0, y0) até (x1, y1)
  const raspao = (sc, x0, y0, x1, y1, w) => { const c = sc.cell, L = Math.hypot(x1 - x0, y1 - y0); if (L < c * 0.4) return null; const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; return ['raspao', cx, cy, L / 2, { g: { k: 'line', r: L / c, w, dir: grau(x0, y0, x1, y1), dx: Math.round(x0 - cx), dy: Math.round(y0 - cy), ang: 60 } }]; };
  /* pl: { modo, pc (a peça), x, y, md: 'v' | 'r', de, r, par, fim(alvos, ponto) } → quanto demora (ms), ou 0 se não deu */
  function fazer(pl) {
    const sc = Store.scene(); if (!isGM() || !sc) return 0; const c = sc.cell, W = sc.cols * c, H = sc.rows * c, cena = Store.S.current;
    const depois = (ms, fn) => setTimeout(() => { if (Store.S.current === cena) fn(Store.scene()); }, ms), fim = (l, x, y) => (pl.fim ? pl.fim(l, x, y) : quemLeva(pl, l)), marcas = (l, n) => Marcas.aplicar(Store.scene(), l.filter(Boolean), n, { semRevelar: true });
    UI.tiraFaixa();
    if (pl.modo === 'ponte') {
      const v = pl.vao; if (!v) return 0; const x0 = v[0] * c, y0 = v[1] * c, x1 = v[2] * c, y1 = v[3] * c, l = naLinha(sc, x0, y0, x1, y1, v[4] * c / 2, pl.de ? [pl.de] : []);
      poeira((x0 + x1) / 2, (y0 + y1) / 2, 2, 'explosao'); treme(); Store.tx('Quebrar a ponte', () => Marcas.registrar(sc, (x0 + x1) / 2, (y0 + y1) / 2, { rem: [['V'].concat(v)] })); depois(600, () => fim(l, (x0 + x1) / 2, (y0 + y1) / 2)); toast('A ponte quebrou.', { action: 'Desfazer', run: Tools.undo }); return 600;
    }
    if (pl.modo === 'ruir') {
      const k = casaEm(sc, pl); if (!k) { EfeitosMestre.lancar('queda', pl.x, pl.y, { r: pl.r || 3, f: 'circ', semUso: true, semRevelar: true }, null); const l = noCirculo(sc, pl.x, pl.y, (pl.r || 3) * c, pl.de ? [pl.de] : []); depois(900, () => fim(l, pl.x, pl.y)); return 900; }
      const q = k.q.map(v => v * c), cx = (q[0] + q[2]) / 2, cy = (q[1] + q[3]) / 2, f = c * 0.4, em = (x, y) => x >= q[0] - f && x <= q[2] + f && y >= q[1] - f && y <= q[3] + f, l = sc.tokens.filter(t => { const s = (t.size || 1) * c / 2; return !t.prop && t.id !== pl.de && !Previa.escapou(t.id) && t.x + s >= q[0] - c * 0.9 && t.x + s <= q[2] + c * 0.9 && t.y + s >= q[1] - c * 0.9 && t.y + s <= q[3] + c * 0.9; });
      poeira(cx, cy, Math.min(5, (q[2] - q[0]) / c / 1.6), 'explosao'); poeira(cx, cy, Math.min(6, (q[2] - q[0]) / c / 1.3), 'onda'); treme(); setTimeout(treme, 260);
      const nome = k.o[0] === 's' ? 'A barraca' : k.o[0] === 'q' || k.o[0] === 'o' ? 'A torre' : 'A casa';
      Store.tx('Derrubar: ' + nome, () => { const w = []; for (const x of sc.walls.slice()) if (em(x.x1, x.y1) && em(x.x2, x.y2)) { w.push(JSON.parse(JSON.stringify(x))); Store.del('walls', x.id); } Marcas.registrar(sc, cx, cy, { rem: [k.o.slice(0, 6).map(v => (typeof v === 'string' && v.length > 12 ? '' : v))], vol: { w } }); });
      depois(800, () => fim(l, cx, cy)); toast(nome + ' veio abaixo.', { action: 'Desfazer', run: Tools.undo }); return 800;
    }
    const pc = pl.pc; if (!pc) return 0;
    const x = clamp(pl.x, c * 0.3, W - c * 0.3), y = clamp(pl.y, c * 0.3, H - c * 0.3), ox = pc.x, oy = pc.y, g = grau(ox, oy, x, y), fora = [pl.de, pc.id].filter(Boolean);
    if (pl.modo === 'pessoa') {
      const t = Store.get('tokens', pc.id); if (!t) return 0; const s = (t.size || 1) * c / 2, a = atePara(sc, ox, oy, x, y), L = Math.hypot(a.x - ox, a.y - oy), ms = clamp(260 + L / c * 45, 300, 900);
      Store.tx('Arremessar: ' + tokName(t), () => Store.upd('tokens', t.id, { x: Math.round(clamp(a.x - s, 0, W - s * 2)), y: Math.round(clamp(a.y - s, 0, H - s * 2)), vo: { x: Math.round(ox), y: Math.round(oy), nt: Date.now(), k: 'rola', d: Math.round(ms) } }));
      depois(ms, s2 => {
        const u = Math.min(1, c * 3 / (L || 1)), l = [t].concat(noCirculo(s2, a.x, a.y, c * 0.5, fora)); treme(); marcas([raspao(s2, a.x + (ox - a.x) * u, a.y + (oy - a.y) * u, a.x, a.y, Math.max(0.6, (t.size || 1) * 0.6)), a.bate ? null : ['cratera', a.x, a.y, c * 0.45 * Math.max(1, t.size || 1)]], 'Arremessar alguém');
        if (a.bate) { poeira(a.bate[0], a.bate[1], 1.2, 'impacto'); const q = pl.par === 'q'; if (!q || !abreParede(s2, a.bate[0], a.bate[1], Math.max(1.2, (t.size || 1) * 1.1) * c)) marcas([['raio', a.bate[0], a.bate[1], c * 0.75]], 'A parede racha'); }
        fim(l, a.x, a.y);
      });
      return ms;
    }
    if (pl.modo === 'derrubar') {
      const Lq = pc.tipo === 'arvore' ? clamp(Math.round(pc.r / c * 2 + 1), 2, 5) : clamp(Math.round(pc.r / c * 2 + 1), 2, 4), a = g * Math.PI / 180, fx = ox + Math.cos(a) * Lq * c * 0.5, fy = oy + Math.sin(a) * Lq * c * 0.5, ex = ox + Math.cos(a) * Lq * c, ey = oy + Math.sin(a) * Lq * c, l = naLinha(sc, ox, oy, ex, ey, c * 0.5, fora);
      Store.tx('Derrubar: ' + pc.nome, () => muda(sc, pc, fx, fy, g, { x: Math.round(ox), y: Math.round(oy), nt: Date.now(), k: 'tomba', d: 700 }));
      depois(700, s2 => { treme(); poeira(ex, ey, 1.5); marcas([['cratera', ox + (ex - ox) * 0.75, oy + (ey - oy) * 0.75, c * 0.7]], 'A queda marca o chão'); fim(l, ex, ey); }); return 700;
    }
    // arremessar: voando cai no alvo e ainda desliza; rolando, raspa o caminho inteiro e para na parede
    const rola = pl.md === 'r', a = rola ? atePara(sc, ox, oy, x, y) : { x, y }, L = Math.hypot(a.x - ox, a.y - oy), ms = clamp(rola ? 350 + L / c * 60 : 380 + L / c * 38, 420, 1200), lar = pc.tipo === 'pedra' || pc.tipo === 'objeto' ? 0.9 : rola ? 1.6 : 1, giro = rola && (pc.tipo === 'arvore' || pc.tipo === 'pilar') ? (g + 90) % 360 : g;
    const l = rola ? naLinha(sc, ox, oy, a.x, a.y, c * (pc.tipo === 'arvore' || pc.tipo === 'pilar' ? 0.9 : 0.5), fora) : noCirculo(sc, a.x, a.y, c * (pl.raio || 1), fora);
    Store.tx('Arremessar: ' + pc.nome, () => muda(sc, pc, a.x, a.y, giro, { x: Math.round(ox), y: Math.round(oy), nt: Date.now(), k: rola ? 'rola' : 'voa', d: Math.round(ms) }));
    if (pc.t !== 'nada') { poeira(ox, oy, 1, 'erguer'); }
    depois(ms, s2 => { treme(); poeira(a.x, a.y, 1.6); const u = rola ? 1 : Math.min(1, c * 2.6 / (L || 1)); marcas([raspao(s2, a.x + (ox - a.x) * u, a.y + (oy - a.y) * u, a.x, a.y, lar), ['cratera', a.bate ? a.bate[0] : a.x, a.bate ? a.bate[1] : a.y, c * (pc.tipo === 'objeto' ? 0.5 : 0.9)]], 'O arremesso marca o chão'); fim(l, a.x, a.y); });
    return ms;
  }
  /* (lote 467) quem o arremesso vai pegar, antes de acontecer; e a disputa primeiro, o arremesso depois */
  function quemPega(pl) {
    const sc = Store.scene(), c = sc.cell, W = sc.cols * c, H = sc.rows * c, x = clamp(pl.x, c * 0.3, W - c * 0.3), y = clamp(pl.y, c * 0.3, H - c * 0.3), pc = pl.pc, fora = [pl.de, pc && pc.id].filter(Boolean);
    if (pl.modo === 'ponte') { const v = pl.vao; return v ? naLinha(sc, v[0] * c, v[1] * c, v[2] * c, v[3] * c, v[4] * c / 2, pl.de ? [pl.de] : []) : []; }
    if (pl.modo === 'ruir') { const k = casaEm(sc, pl); if (!k) return noCirculo(sc, pl.x, pl.y, (pl.r || 3) * c, pl.de ? [pl.de] : []); const q = k.q.map(v => v * c), m = c * 0.9; return sc.tokens.filter(t => { const s = (t.size || 1) * c / 2; return !t.prop && t.id !== pl.de && t.x + s >= q[0] - m && t.x + s <= q[2] + m && t.y + s >= q[1] - m && t.y + s <= q[3] + m; }); }
    if (!pc) return []; if (pl.modo === 'pessoa') { const t = Store.get('tokens', pc.id), a = atePara(sc, pc.x, pc.y, x, y); return (t && t.id !== pl.de ? [t] : []).concat(noCirculo(sc, a.x, a.y, c * 0.5, fora)); }
    if (pl.modo === 'derrubar') { const L = clamp(Math.round(pc.r / c * 2 + 1), 2, pc.tipo === 'arvore' ? 5 : 4) * c, d = grau(pc.x, pc.y, x, y) * Math.PI / 180; return naLinha(sc, pc.x, pc.y, pc.x + Math.cos(d) * L, pc.y + Math.sin(d) * L, c * 0.5, fora); }
    if (pl.md === 'r') { const a = atePara(sc, pc.x, pc.y, x, y); return naLinha(sc, pc.x, pc.y, a.x, a.y, c * (pc.tipo === 'arvore' || pc.tipo === 'pilar' ? 0.9 : 0.5), fora); } return noCirculo(sc, x, y, c * (pl.raio || 1), fora);
  }
  function decide(pl) {
    const org = pl.pc && pl.pc.x != null ? [pl.pc.x, pl.pc.y] : [pl.x, pl.y], M = MODOS.find(m => m[0] === pl.modo);
    Previa.pede({ nome: pl.nome || (M || [])[1] || 'Arremesso', de: pl.de || '', ids: quemPega(pl).map(t => t.id), cancela: () => toast('Cancelado.'), ok: r => {
      if (pl.modo === 'pessoa' && r.fora.includes(pl.pc.id)) { Previa.desvia([pl.pc.id], org, 0); return toast(`${pl.pc.nome} não deixou ninguém pegar.`); }
      Previa.desvia(r.fora, org, fazer(pl) * 0.6); } });
  }
  // um buraco na parede (de casa também), com o entulho. → abriu?
  function abreParede(sc, x, y, larg) {
    const c = sc.cell; let m = null; for (const w of sc.walls) { if (w.k !== 'wall' && w.k !== 'mureta' && w.k !== 'door' && w.k !== 'window') continue; const dx = w.x2 - w.x1, dy = w.y2 - w.y1, L2 = dx * dx + dy * dy || 1, k = clamp(((x - w.x1) * dx + (y - w.y1) * dy) / L2, 0, 1), d = Math.hypot(w.x1 + dx * k - x, w.y1 + dy * k - y); if (d < c * 0.45 && (!m || d < m.d)) m = { w, k, d, L: Math.sqrt(L2) }; } if (!m) return false;
    const w = m.w, at = u => [w.x1 + (w.x2 - w.x1) * u, w.y1 + (w.y2 - w.y1) * u], h2 = larg / 2 / m.L, a = Math.max(0, m.k - h2), b = Math.min(1, m.k + h2), A = at(a), B = at(b);
    Store.tx('A parede quebra', () => {
      const vol = { w: [], ids: [], d: [] };
      if (w.k === 'door' || w.k === 'window') { vol.d.push([w.id, !!w.open, !!w.locked]); Store.upd('walls', w.id, { open: true, locked: false, quebrada: true }); }
      else { vol.w.push(JSON.parse(JSON.stringify(w))); Store.del('walls', w.id); for (const [u, v] of [[0, a], [b, 1]]) if ((v - u) * m.L > c * 0.1) { const P = at(u), Q = at(v), nw = Object.assign(JSON.parse(JSON.stringify(w)), { id: uid('w'), x1: P[0], y1: P[1], x2: Q[0], y2: Q[1] }); Store.add('walls', nw); vol.ids.push(nw.id); } }
      const pr = plano(sc), Qr = pr ? RuinaJogo.pecas(pr, x / c, y / c, larg / 2 / c) : null;      // (lote 497) a parede da ruína também cai no desenho
      Marcas.registrar(sc, x, y, Qr ? { rem: [Qr], vol } : { ent: [[Math.round(A[0] - x), Math.round(A[1] - y), Math.round(B[0] - x), Math.round(B[1] - y), 0.5]], vol });
    });
    return true;
  }
  // a janela de quem leva: a mesma das mecânicas do chefe
  function quemLeva(pl, l) {
    if (!l.length) return; const c = { ponte: 'molhado', pessoa: 'caido', arremessar: 'caido', derrubar: 'caido', ruir: 'caido' }[pl.modo], n = pl.nome || (MODOS.find(m => m[0] === pl.modo) || [])[1];
    ChefeMec.janela([{ mec: { k: 'arremesso', n, dn: pl.dn == null ? 2 : pl.dn, c: pl.c || c, de: pl.de || '', sd: Previa.recente() ? 1 : 0, jv: pl.modo === 'pessoa' ? 1 : 0, org: pl.pc && pl.pc.x != null ? [pl.pc.x, pl.pc.y] : pl.x != null ? [pl.x, pl.y] : null } }], null, l.map(t => ({ t: Store.get('tokens', t.id) || t, nota: pl.modo === 'pessoa' && pl.pc && t.id === pl.pc.id ? (t.id === pl.de ? 'se jogou' : 'foi arremessado') : Previa.nota(t.id) })).filter(x => x.t));
  }

  /* ---------------- a mira ---------------- */
  let mira = null;      // { modo, pc, p, de, hab, sp, pega, fazer, o (as opções) }
  const ativa = () => !!mira, doisPassos = m => m === 'arremessar' || m === 'derrubar' || m === 'pessoa';
  // (lote 463) o passo a passo na tela: o que pegar, depois onde cai
  const QUE = { arvore: 'uma árvore', pilar: 'um pilar', pedra: 'uma pedra', pessoa: 'um personagem' };
  function passosDe(m) {
    const o = m.sp && m.sp.arr ? m.sp.arr.o : 'q', q = QUE[o], pc = m.pc, nm = pc ? pc.nome : '', k = m.modo === 'pessoa' && m.ini === 'arremessar' ? 'arremessar' : m.modo;
    if (k === 'ruir') return [{ n: 'A casa', d: 'Clique na casa que vai cair. Fora das casas, cai o teto naquele lugar.' }];
    if (k === 'ponte') return [{ n: 'A ponte', d: 'Clique na ponte, no lugar onde ela quebra.' }];
    if (k === 'derrubar') return [{ n: 'O que cai', d: 'Clique na árvore ou no pilar que vai cair.', ok: nm }, { n: 'Para que lado', d: `Agora clique para que lado cai: ${nm}.` }];
    if (k === 'pessoa') return [{ n: 'Quem voa', d: 'Clique em quem vai ser arremessado (pode ser você).', ok: nm }, { n: 'Onde cai', d: `Agora clique onde ${nm} vai cair.` }];
    return [{ n: 'O que arremessar', d: `Clique ${q ? 'n' + q : 'no que você vai arremessar: árvore, pilar, pedra, objeto ou personagem'}.`, ok: nm }, { n: 'O alvo', d: m.md === 'r' ? `${nm}: agora clique até onde vai rolando.` : `${nm}: agora clique no alvo. É ali que cai.` }];
  }
  function aviso() {
    const m = mira, l = passosDe(m), i = m.pc ? 1 : 0, nada = !m.pc && m.modo === 'arremessar' && podeNada(), so = m.sp && m.sp.arr.o !== 'q' ? m.sp.arr.o : null;
    Passos.mostra('arr', { tit: m.hab ? m.hab.nome : (MODOS.find(q => q[0] === (m.ini || m.modo)) || [])[1], passos: l, i,
      nota: nada ? 'Não tem nada por perto? Crie um na hora:' : !m.pc && m.pega ? `Dá para pegar até ${m.pega} quadrados de distância.` : m.pc && m.sp && m.sp.al > 0 && m.modo !== 'derrubar' ? `Alcança até ${m.sp.al} quadrados.` : '',
      botoes: nada ? Object.keys(DO_NADA).filter(k => !so || k === (DO_NADA[so] ? so : 'tronco')).map(k => ({ t: DO_NADA[k][0], run: () => { doNada(k); } })) : [],
      volta: i ? () => { m.pc = null; m.modo = m.ini || m.modo; aviso(); Render.request(); } : null, cancela: cancelar });
  }
  // o que vem do nada: sai da mão de quem faz (ou do lugar clicado) e segue para o segundo passo
  function doNada(k, p) { const m = mira, sc = Store.scene(), t = m.de ? Store.get('tokens', m.de) : null, v = App.view, [W, H] = Render.size(), q = t ? tokC(t, sc) : p ? [p.x, p.y] : [v.x + W / v.z / 2, v.y + H / v.z / 2]; if (!DO_NADA[k]) k = 'tronco'; m.pc = { t: 'nada', nada: k, tipo: k === 'tronco' ? 'arvore' : k, nome: DO_NADA[k][0], x: q[0], y: q[1], r: sc.cell * 0.6 }; aviso(); Render.request(); }
  const podeNada = () => (mira.sp ? !!mira.sp.arr.v : isGM());
  function comecar(o) { if (EfeitosMestre.ativa()) EfeitosMestre.cancelar(); if (GolpeEsp.ativa()) GolpeEsp.cancelar(); mira = Object.assign({ ini: o.modo, pc: null, p: null, md: op.md, nada: op.nada, par: op.par, r: op.r }, o); if (App.mouse && App.mouse.inside) mira.p = { x: App.mouse.x, y: App.mouse.y }; aviso(); Render.request(); }
  function cancelar() { if (!mira) return false; mira = null; Passos.tira('arr'); Render.request(); for (const x of document.querySelectorAll('.toast[data-k="arr"]')) x.remove(); return true; }
  const perto = (sc, x, y, q) => { const t = mira.de ? Store.get('tokens', mira.de) : null; if (!t || !(q > 0)) return true; const [a, b] = tokC(t, sc); return Math.hypot(x - a, y - b) <= (q + 0.75 + ((t.size || 1) - 1) / 2) * sc.cell; };
  // (lote 459, 463) no modo Arremessar, clicar num personagem pega o personagem (até o próprio): o primeiro clique é sempre o que voa
  function pegaEm(sc, p) { if (mira.modo === 'arremessar' && !mira.sp) { const q = pecaEm(sc, p, 'pessoa'); if (q) return q; } return pecaEm(sc, p, mira.modo); }
  const serve = pc => !mira.sp || !mira.sp.arr || mira.sp.arr.o === 'q' ? true : mira.sp.arr.o === pc.tipo;
  function clique(p) {
    if (!mira) return false; const sc = Store.scene(), m = mira;
    if (doisPassos(m.modo) && !m.pc) {
      const pc = pegaEm(sc, p), T = { arvore: 'uma árvore', pilar: 'um pilar', pedra: 'uma pedra', pessoa: 'alguém' };
      if (pc && serve(pc)) { if (!perto(sc, pc.x, pc.y, m.pega ? m.pega + pc.r / sc.cell : 0)) { toast(`Longe demais para pegar (até ${m.pega} quadrados).`); return true; } m.pc = pc; if (pc.t === 'tok') m.modo = 'pessoa'; }
else if (m.modo === 'arremessar' && podeNada()) return doNada(m.sp && m.sp.arr.o !== 'q' ? m.sp.arr.o : m.nada, p), true;
      else { toast(pc ? `A habilidade só pega ${T[m.sp.arr.o]}.` : m.modo === 'pessoa' ? 'Clique num personagem.' : 'Aqui não há nada para arrancar. (Nos mapas que são só uma imagem, dá para arrancar os objetos.)'); return true; }
      aviso(); Render.request(); return true;
    }
    if (doisPassos(m.modo) && Math.hypot(p.x - m.pc.x, p.y - m.pc.y) < sc.cell * 0.3) { toast('Clique um pouco mais longe.'); return true; }
    if (m.sp && m.modo !== 'derrubar' && !perto(sc, p.x, p.y, m.sp.al)) { toast(`Longe demais (até ${m.sp.al} quadrados).`); return true; }
    const pl = { modo: m.modo, pc: m.pc, x: p.x, y: p.y, md: m.md, de: m.de || null, r: m.r, par: m.par }; if (m.modo === 'ponte') { pl.vao = ponteEm(sc, p); if (!pl.vao) { toast('Aqui não há ponte.'); return true; } }
    cancelar();
    if (m.fazer) m.fazer();
    if (isGM()) { if (m.sp) return daHab(pl, m.hab, m.sp), true; decide(pl); } else pedir(pl, m.hab);
    return true;
  }
  function mover(p) { if (mira) { mira.p = { x: p.x, y: p.y }; Render.request(); } }
  // (lote 463) o que dá para escolher neste passo, na tela
  function opcoes(sc) {
    const m = mira, c = sc.cell, l = []; if (m.modo === 'pessoa') return Passos.pessoas(sc); const pl = plano(sc);
    if (m.modo === 'ruir' || m.modo === 'ponte') { for (const o of (pl && pl.o) || []) if (Array.isArray(o) && (m.modo === 'ruir' ? /^[hbqocYs]$/ : /^B$/).test(o[0])) { const q = (m.modo === 'ruir' ? caixaDe(o) : [Math.min(o[1], o[3]) - (o[6] || 0) / 2, Math.min(o[2], o[4]) - (o[6] || 0) / 2, Math.max(o[1], o[3]) + (o[6] || 0) / 2, Math.max(o[2], o[4]) + (o[6] || 0) / 2]).map(v => v * c); if (q.every(Number.isFinite)) l.push({ x: (q[0] + q[2]) / 2, y: (q[1] + q[3]) / 2, r: Math.max(q[2] - q[0], q[3] - q[1]) / 2, q }); } return l; }
    for (const o of (pl && pl.o) || []) if (o[0] === 'T' || o[0] === 'e' || (o[0] === 'R' && m.modo !== 'derrubar')) l.push({ x: o[1] * c, y: o[2] * c, r: (o[3] || 0.9) * c, tipo: { T: 'arvore', R: 'pedra', e: 'pilar' }[o[0]] });
    for (const t of sc.tokens) if (t.prop) { const [w, hh] = tokWH(t), x = t.x + w * c / 2, y = t.y + hh * c / 2, q = pecaEm(sc, { x, y }, m.modo); if (q && q.id === t.id) l.push(q); }
    return l.filter(q => serve(q) && perto(sc, q.x, q.y, m.pega ? m.pega + q.r / c : 0)).concat(m.modo === 'arremessar' && !m.sp ? Passos.pessoas(sc) : []);
  }
  function desenhar(ctx, px, sc) {
    if (!mira) return; const p = mira.p, c = sc.cell, m = mira; ctx.save(); ctx.lineWidth = 2.5 * px; ctx.setLineDash([7 * px, 5 * px]); ctx.strokeStyle = '#ffcf6a'; ctx.fillStyle = 'rgba(255,190,80,0.2)';
    const bola = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke(); };
    if (!m.pc) for (const q of Passos.naTela(opcoes(sc), p)) { if (q.q) Passos.caixa(ctx, px, q.q); else Passos.canto(ctx, px, q.x, q.y, q.r, null, 2); }
    if (m.pc) Passos.escolhido(ctx, px, m.pc.x, m.pc.y, m.pc.r, m.pc.nome);
    if (!p) { ctx.restore(); return; }
    if (m.modo === 'ruir') { const k = casaEm(sc, p); if (k) { const q = k.q.map(v => v * c); ctx.fillRect(q[0], q[1], q[2] - q[0], q[3] - q[1]); ctx.strokeRect(q[0], q[1], q[2] - q[0], q[3] - q[1]); } else bola(p.x, p.y, m.r * c); Passos.nome(ctx, px, p.x, p.y - 30 * px, k ? 'Esta casa' : 'O teto cai aqui'); }
    else if (m.modo === 'ponte') { const v = ponteEm(sc, p); if (v) { ctx.save(); const a = Math.atan2(v[3] - v[1], v[2] - v[0]); ctx.translate(v[0] * c, v[1] * c); ctx.rotate(a); const L = Math.hypot(v[2] - v[0], v[3] - v[1]) * c; ctx.fillRect(0, -v[4] * c / 2, L, v[4] * c); ctx.strokeRect(0, -v[4] * c / 2, L, v[4] * c); ctx.restore(); Passos.nome(ctx, px, p.x, p.y - 30 * px, 'Quebra aqui'); } else bola(p.x, p.y, c * 0.3); }
    else if (!m.pc) { const q = pegaEm(sc, p); if (q && serve(q)) { const lg = !perto(sc, q.x, q.y, m.pega ? m.pega + q.r / c : 0); bola(q.x, q.y, q.r + 3 * px); Passos.nome(ctx, px, q.x, q.y - q.r - 22 * px, lg ? q.nome + ': longe demais' : q.nome, lg ? '#ff6b5b' : null); } else bola(p.x, p.y, c * 0.25); }
    else { const q = m.pc; let f = p; if (m.modo === 'pessoa' || (m.modo === 'arremessar' && m.md === 'r')) f = atePara(sc, q.x, q.y, p.x, p.y); ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(f.x, f.y); ctx.stroke(); if (m.modo === 'arremessar' && m.md === 'r') { ctx.lineWidth = c * 1.4; ctx.setLineDash([]); ctx.strokeStyle = 'rgba(255,190,80,0.18)'; ctx.stroke(); } else bola(f.x, f.y, m.modo === 'arremessar' ? c : c * 0.5); if (m.modo !== 'derrubar') Empurrao.rotulo(ctx, px, sc, q.x, q.y, f.x, f.y); Passos.nome(ctx, px, f.x, f.y + (m.modo === 'arremessar' && m.md !== 'r' ? c : c * 0.5) + 20 * px, m.modo === 'derrubar' ? 'Cai para cá' : m.md === 'r' && m.modo === 'arremessar' ? 'Rola até aqui' : 'Cai aqui'); }
    ctx.restore();
  }
  document.addEventListener('keydown', e => { if (mira && e.key === 'Escape' && !UI.modalOpen()) { e.preventDefault(); e.stopPropagation(); cancelar(); } }, true);

  /* ---------------- a habilidade (sp.arr) e o chefe ---------------- */
  // chamada por HabAcao.comecar: pega, mira e só então gasta a barra
  function daFicha(t, h, sp, gasta) { comecar({ modo: sp.arr.o === 'pessoa' ? 'pessoa' : 'arremessar', de: t.id, hab: h, sp, pega: sp.arr.pg, md: sp.arr.md === 'r' ? 'r' : 'v', par: 'r', nada: sp.arr.o === 'q' ? 'tronco' : sp.arr.o, fazer: gasta }); return true; }
  // na hora de cair, a habilidade segue o caminho de sempre: o confronto, o dano e as condições dela em quem levou
  function daHab(pl, hab, sp) {
    const vai = () => decide(Object.assign({}, pl, { nome: hab.nome, raio: sp.r || 1, fim: (l, x, y) => {
      const sp2 = JSON.parse(JSON.stringify(sp)); delete sp2.arr; delete sp2.f; delete sp2.r; sp2.m = 'alvo'; const mvOff = !sp2.mv; if (mvOff) sp2.mv = { k: 'empurra', d: 2 }; const a = l.filter(t => !(pl.modo === 'pessoa' && t.id === pl.de)).slice(0, 12);      // (um tronco não escolhe lado: quem estiver ali leva, e o mestre desmarca)
       if (!a.length) return;
      if (!(sp2.d || sp2.cu || (sp2.c || []).length)) return quemLeva(Object.assign({}, pl, { nome: hab.nome }), a);
      HabAcao.resolver({ de: pl.de, hab: Object.assign({ id: hab.id, nome: hab.nome, grau: hab.grau || 1, texto: String(hab.desc || hab.texto || '').split('\n')[0] }, HabAcao.extrasHab(hab), { mk: 'nada' }), sp: sp2, mvOff, semConf: Previa.recente(), org: [pl.pc.x, pl.pc.y], x: Math.round(x), y: Math.round(y), area: null, alvos: a.map(z => z.id) });
    } }));
    if (sp.arr.md === 'e' && pl.modo === 'arremessar') return perguntaMd(hab.nome, v => { pl.md = v; vai(); });
    vai();
  }
  function perguntaMd(tit, fn) { UI.modal({ title: tit, text: 'Como vai? Voando, só quem está onde cai leva. Rolando, leva todo mundo no caminho.', actions: [{ label: 'Cancelar' }, { label: 'Rolando', run: () => fn('r') }, { label: 'Voando', kind: 'primary', run: () => fn('v') }] }); }
  // o chefe: pega o que estiver mais perto dele (até 6 quadrados); sem nada, vem do nada
  function doChefe(m, es) {
    const t = Store.get('tokens', m.de), sc = Store.scene(); if (!t || !es.length) return 0; const [cx, cy] = tokC(t, sc), c = sc.cell, e = es[0], quer = m.ob || 'q', d = (e.dir || 0) * Math.PI / 180, x = e.k === 'line' ? cx + Math.cos(d) * e.r * c : e.x, y = e.k === 'line' ? cy + Math.sin(d) * e.r * c : e.y;
    const l = [], pl = plano(sc); if (pl) for (const o of pl.o) if (o[0] === 'T' || o[0] === 'R' || o[0] === 'e') l.push([o[1] * c, o[2] * c]); for (const k of sc.tokens) if (k.prop) { const [w, hh] = tokWH(k); l.push([k.x + w * c / 2, k.y + hh * c / 2]); }
    let pc = null; for (const [a, b] of l.map(q => [q, Math.hypot(q[0] - cx, q[1] - cy)]).filter(q => q[1] <= (6 + (t.size || 1) / 2) * c).sort((a, b) => a[1] - b[1])) { void b; const q = pecaEm(sc, { x: a[0], y: a[1] }, 'arremessar'); if (q && (quer === 'q' || q.tipo === quer) && !(q.t === 'prop' && /^corpo|^pocao/.test((Store.get('tokens', q.id) || {}).prop || ''))) { pc = q; break; } }
    const k = DO_NADA[quer] ? quer : 'pedra'; if (!pc) pc = { t: 'nada', nada: k, tipo: k, nome: DO_NADA[k][0], x: cx, y: cy, r: c * 0.6 };
    return fazer({ modo: 'arremessar', pc, x, y, md: e.k === 'line' ? 'r' : 'v', de: t.id, fim: () => {} });
  }

  /* ---------------- o pedido do jogador ---------------- */
  function pedir(pl, hab) {
    const de = pl.de || (Store.scene().tokens.find(t => ownsTok(t) && !t.prop) || {}).id; if (!de) { toast('Você precisa de um token seu nesta cena.'); return; }
    const ok = Nuvem.pedirArr && Nuvem.pedirArr({ t: 'arr', de, modo: pl.modo, ox: Math.round(pl.pc ? pl.pc.x : pl.x), oy: Math.round(pl.pc ? pl.pc.y : pl.y), nada: pl.pc && pl.pc.t === 'nada' ? pl.pc.nada : '', x: Math.round(pl.x), y: Math.round(pl.y), md: pl.md, hab: hab ? { id: hab.id, nome: hab.nome, grau: hab.grau || 1 } : null, fx: hab && hab.faixa ? hab.faixa : undefined });
    toast(ok ? 'O pedido foi para o mestre.' : 'A mesa precisa estar no ar para pedir ao mestre.');
  }
  function pedidoDe(quem, o, sc) {
    const de = sc.tokens.find(t => t.id === o.de); if (!de || !(de.owner === quem || de.owner === '*') || !MODOS.some(m => m[0] === o.modo)) return false;
    const N = v => (typeof v === 'number' && isFinite(v) ? v : null), x = N(o.x), y = N(o.y), ox = N(o.ox), oy = N(o.oy); if (x == null || y == null || ox == null || oy == null) return false;
    let hab = null, sp = null; if (o.hab && typeof o.hab.id === 'string') { const g = HabAcao.daFicha(de, o.hab.id, o.hab.grau); if (!g || !g.sp || !g.sp.arr) return false; sp = g.sp; hab = Object.assign({}, g.h, { id: o.hab.id, nome: String(o.hab.nome || g.h.nome).slice(0, 60) }); }
    const pl = { modo: o.modo, x, y, md: o.md === 'r' ? 'r' : 'v', de: de.id, par: 'r', r: 3 };
    if (doisPassos(o.modo)) { pl.pc = pecaEm(sc, { x: ox, y: oy }, o.modo); if (!pl.pc && sp && sp.arr.v && DO_NADA[o.nada]) pl.pc = { t: 'nada', nada: o.nada, tipo: o.nada === 'tronco' ? 'arvore' : o.nada, nome: DO_NADA[o.nada][0], x: ox, y: oy, r: sc.cell * 0.6 }; if (!pl.pc) return false; if (sp && sp.arr.o !== 'q' && sp.arr.o !== pl.pc.tipo) return false; }
    if (o.modo === 'ponte') { pl.vao = ponteEm(sc, { x, y }); if (!pl.vao) return false; }
    const M = MODOS.find(m => m[0] === o.modo), nome = hab ? hab.nome : (pl.pc && pl.pc.id === de.id ? 'Se jogar' : M[1]) + (pl.pc ? ': ' + pl.pc.nome : ''), esc = (o.modo === 'arremessar' && (!sp || sp.arr.md === 'e')) || o.modo === 'pessoa';
    const seg = esc ? UI.kit.field(o.modo === 'pessoa' ? 'Se bater na parede' : 'Como vai', UI.kit.seg('arr-ped', o.modo === 'pessoa' ? pl.par : pl.md, o.modo === 'pessoa' ? [['r', 'Racha'], ['q', 'Quebra']] : [['v', 'Voando'], ['r', 'Rolando']], v => { if (o.modo === 'pessoa') pl.par = v; else pl.md = v; }), 'stack') : null;
    // a prévia no mapa do mestre: de onde e para onde
    HabAcao.pedidoGrande({ de: de.id, hab: { nome, texto: hab ? String(hab.desc || '').split('\n')[0] : M[2] + '.' }, alvos: [], sp: {}, soTexto: true, extra: seg, ver: [ox, oy, x, y], fx: hab ? HabAcao.faixaDe(o) || undefined : undefined, aoAceitar: () => { if (sp) daHab(pl, hab, Object.assign({}, sp, { arr: Object.assign({}, sp.arr, { md: pl.md }) })); else decide(pl); } }, quem);
    return true;
  }

  /* ---------------- o voo, em cada aparelho ---------------- */
  /* (lote 452) Quem assiste não compara o relógio dele com o do mestre (dois aparelhos podem estar minutos fora um do outro, e o
     voo sumia): o que vale é ter chegado agora, com a cena já aberta. O que já estava na cena quando ela abriu não se mexe.
     a = { em (quando chegou), t0 (o primeiro quadro), ul (o último), d }: um quadro que demora (o mapa redesenhado) não come o voo. */
  const vistos = new Set(), voa = new Map(); let cenaVista = null;
  const acabou = (a, n) => (n - a.em > a.d + 5000) || (!!a.t0 && n - a.t0 > a.d && n - a.ul < 150);
  const ativo = () => { const n = performance.now(); for (const [id, a] of voa) if (acabou(a, n)) voa.delete(id); return voa.size > 0; };
  function olha(sc) {
    if (!sc) return; const nova = sc.id !== cenaVista; cenaVista = sc.id;
    for (const t of sc.tokens) if (t.vo) { const kv = t.id + ':' + t.vo.nt; if (vistos.has(kv)) continue; vistos.add(kv); if (!nova && App.anim && !document.hidden) voa.set(t.id, { em: performance.now(), t0: 0, ul: 0, d: t.vo.d, kv }); }
  }
  const falta = () => { if (!ativo()) return 0; const n = performance.now(); let m = 0; for (const a of voa.values()) m = Math.max(m, a.t0 ? a.d - (n - a.t0) : a.d); return Math.max(30, m + 40); };
  // o que a queda causa (a cratera, o risco, a parede que quebra) espera o objeto cair; a peça que saiu do mapa, não
  const daQueda = op => op.c === 'walls' || (op.c === 'shapes' && op.t === 'add' && !!op.v && op.v.k === 'marca' && !(op.v.rem && op.v.rem.length));
  function noToken(c, t, cx, cy, r) {
    const kv = t.id + ':' + t.vo.nt, a = voa.get(t.id); if (!a || a.kv !== kv) return; const n = performance.now(); if (!a.t0) a.t0 = n; else if (n - a.ul > 120) a.t0 += n - a.ul - 60; a.ul = n;
    const es = t.vo.e || 0, u = clamp((n - a.t0 - es) / Math.max(1, a.d - es), 0, 1); if (n - a.t0 >= a.d) return; const k = t.vo.k;
    // (lote 454) os golpes especiais: reto (a corrida; m é um ponto no meio do caminho), cai (de cima) e pula (o arco, sem girar). e: a espera antes de sair
    if (k === 'cai') { c.save(); c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(cx, cy + r * 0.7, r * (0.4 + 0.4 * u), r * (0.2 + 0.2 * u), 0, 0, TAU); c.fill(); c.restore(); c.translate(0, -(1 - u * u) * r * 5); return; }
    if (k === 'reto' || k === 'pula') { const m = t.vo.m; let x, y; if (m && u < m[2]) { const q = u / m[2]; x = t.vo.x + (m[0] - t.vo.x) * q; y = t.vo.y + (m[1] - t.vo.y) * q; } else { const ini = m ? m[3] || m[2] : 0, q = m ? Math.max(0, u - ini) / (1 - ini) : u, x0 = m ? m[0] : t.vo.x, y0 = m ? m[1] : t.vo.y; x = x0 + (cx - x0) * q; y = y0 + (cy - y0) * q; } c.translate(x - cx, y - cy - (k === 'pula' ? Math.sin(u * Math.PI) * r * 5 : 0)); return; }
    // (lote 466) sai de um portal (cresce de dentro dele e anda até o lugar) e entra (encolhe até sumir)
    if (k === 'sai') { if (n - a.t0 < es) { c.translate(t.vo.x, t.vo.y); c.scale(0.001, 0.001); c.translate(-cx, -cy); return; } const q = 1 - Math.pow(1 - u, 2), s = Math.max(0.05, Math.min(1, u * 1.7)), x = t.vo.x + (cx - t.vo.x) * q, y = t.vo.y + (cy - t.vo.y) * q - Math.sin(u * Math.PI) * r * 0.9; c.translate(x, y); c.scale(s, s); c.translate(-cx, -cy); return; }
    if (k === 'entra') { const q = u * u, s = Math.max(0.03, 1 - q); c.translate(t.vo.x + (cx - t.vo.x) * q, t.vo.y + (cy - t.vo.y) * q); c.rotate(q * 7); c.scale(s, s); c.translate(-cx, -cy); return; }
    if (k === 'tomba') { const q = u * u * u, s = 0.25 + 0.75 * q; c.translate(t.vo.x, t.vo.y - (1 - q) * r * 0.5); c.scale(s, 1 + (1 - q) * 0.5); c.translate(-t.vo.x, -t.vo.y); c.globalAlpha *= Math.min(1, 0.4 + u * 1.5); return; }
    const q = k === 'rola' ? 1 - Math.pow(1 - u, 1.7) : u, x = t.vo.x + (cx - t.vo.x) * q, y = t.vo.y + (cy - t.vo.y) * q, alto = k === 'voa' ? Math.sin(u * Math.PI) * Math.min(r * 5, Math.hypot(cx - t.vo.x, cy - t.vo.y) * 0.35) : 0;
    if (alto > 1) { c.save(); c.fillStyle = 'rgba(0,0,0,0.28)'; c.beginPath(); c.ellipse(x, y + r * 0.2, r * 0.8, r * 0.4, 0, 0, TAU); c.fill(); c.restore(); }
    c.translate(x, y - alto); c.rotate((1 - q) * (k === 'rola' ? -9 : -6.283 * 1.5) * (cx < t.vo.x ? -1 : 1)); if (k === 'voa') { const z = 1 + Math.sin(u * Math.PI) * 0.35; c.scale(z, z); } c.translate(-cx, -cy);
  }
  const limpa = v => (v && typeof v === 'object' && [v.x, v.y, v.nt].every(Number.isFinite) && /^(voa|rola|tomba|reto|cai|pula|sai|entra)$/.test(v.k) ? Object.assign({ x: v.x, y: v.y, nt: v.nt, k: v.k, d: clamp(Number(v.d) || 600, 100, 5000) }, v.e > 0 ? { e: Math.min(4000, Number(v.e)) } : null, Array.isArray(v.m) && (v.m.length === 3 || (v.m.length === 4 && v.m[3] >= v.m[2] && v.m[3] < 1)) && v.m.every(Number.isFinite) && v.m[2] > 0 && v.m[2] < 1 ? { m: v.m.slice() } : null) : null);
  // a cobertura: o que está caído (ou de pé) entre os dois → o nome, ou ''
  function cobre(sc, a, b) { const [x0, y0] = tokC(a, sc), [x1, y1] = tokC(b, sc), L = Math.hypot(x1 - x0, y1 - y0); if (L < sc.cell * 1.6) return ''; for (const t of sc.tokens) { const d = t.prop && !t.hidden ? Props.P[t.prop] : null; if (!d || !d.cob) continue; const s = t.size * sc.cell / 2, g = (t.rot || 0) * Math.PI / 180, cx = t.x + s, cy = t.y + s, ux = Math.cos(g) * s, uy = Math.sin(g) * s, o = (ax, ay, bx, by, px, py) => (bx - ax) * (py - ay) - (by - ay) * (px - ax), A = [cx - ux, cy - uy], B = [cx + ux, cy + uy]; if (Math.hypot(cx - x1, cy - y1) - s > sc.cell * 2) continue; if (o(x0, y0, x1, y1, ...A) * o(x0, y0, x1, y1, ...B) < 0 && o(...A, ...B, x0, y0) * o(...A, ...B, x1, y1) < 0) return t.name || d.n; } return ''; }

  /* ---------------- a tela (Shift+X) ---------------- */
  function abrir(deId) {
    if (!pode()) { toast('A mesa precisa estar no ar.'); return; } cancelar(); const gm = isGM(), K = UI.kit, sel = selOf('tokens').filter(t => !t.prop && (gm || ownsTok(t))), de = deId ? Store.get('tokens', deId) : sel.length === 1 ? sel[0] : gm ? null : Store.scene().tokens.find(t => ownsTok(t) && !t.prop) || null, corpo = h('div', { class: 'arr-tela' });
    const pinta = () => corpo.replaceChildren(...[
      h('p', { class: 'cm-ajuda', text: (de ? `Quem faz: ${tokName(de)}. ` : '') + (gm ? 'Escolha e depois clique no mapa.' : 'Escolha, clique no mapa e o mestre decide.') }),
      K.field('Como vai o que você arremessa', K.seg('arr-md', op.md, [['v', 'Voando'], ['r', 'Rolando']], v => { op.md = v; pinta(); }), 'stack'), K.note(op.md === 'v' ? 'Voando: cai no lugar do clique. Só quem está ali leva.' : 'Rolando: raspa o caminho todo e para na parede. Todos na linha levam.'),
      gm ? K.field('No chão vazio, vem', K.seg('arr-nada', op.nada, [['tronco', 'Tronco'], ['arvore', 'Árvore'], ['pilar', 'Pilar'], ['pedra', 'Pedra']], v => { op.nada = v; }), 'stack') : null,
      gm ? K.field('Quando alguém bate na parede', K.seg('arr-par', op.par, [['r', 'Racha'], ['q', 'Quebra']], v => { op.par = v; }), 'stack') : null,
      gm ? K.field('Tamanho do teto que cai (quadrados)', K.seg('arr-r', String(op.r), [['2', '4 × 4'], ['3', '6 × 6'], ['5', '10 × 10']], v => { op.r = Number(v); }), 'stack') : null,
      h('div', { class: 'arr-modos' }, MODOS.map(([k, n, d, ic]) => h('button', { type: 'button', class: 'cm-card arr-m', 'data-arr': k, onclick: () => { op.modo = k; UI.closeModal(); comecar({ modo: k, de: de && de.id }); } }, h('span', { class: 'cm-ic', 'aria-hidden': 'true', text: ic }), h('b', { text: n }), h('small', { text: d })))),
    ].filter(Boolean));
    pinta(); UI.modal({ title: 'Destruir o cenário', wide: true, cls: 'arr-modal', body: corpo, actions: [{ label: 'Fechar' }] });
  }
  const kit = { pecaEm, atePara, naLinha, noCirculo, raspao, abreParede, poeira, muda, treme, grau };      // (lote 454) para os golpes especiais
  return { kit, MODOS, op, pecaEm, casaEm, ponteEm, fazer, comecar, ativa, cancelar, clique, mover, desenhar, daFicha, doChefe, pedidoDe, noToken, ativo, olha, falta, daQueda, limpa, cobre, abrir, pode };
})();
