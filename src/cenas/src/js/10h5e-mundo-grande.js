/* ---------------------------------------------------------------
   10h5e. O MUNDO GRANDE (lote 535) — um mapa contínuo, sem limite de tamanho, em que só existe o que está em volta do grupo.
   O mundo é uma grade de pedaços de P × Q quadrados. A cena é uma JANELA de w × h pedaços: uma cena comum, do tamanho de sempre,
   e por isso a visão, a luz, os telhados, a névoa e os golpes funcionam nela sem saber de nada. Quando o grupo chega perto da
   beira, a janela anda um pedaço: o que ficou para trás vai para o cofre, o que está na frente entra, e tudo o que continua à
   vista (os tokens, as paredes, os efeitos, a câmera, o que já foi explorado) anda junto. Para quem joga, nada se mexe.
     sc.gm (só do mestre inteiro; ao jogador vai o publico()): { v, m: o id do mundo, P, Q, NX, NY (quantos pedaços tem), x0, y0 (o
       primeiro pedaço da janela), w, h, ix, iy (onde ela começou), s: a semente, f: { k: a fonte, … } }
     a FONTE faz um pedaço que ninguém viu ainda (MundoGrande.FONTES[k](gm, cx, cy)); o COFRE guarda os que já existiram, inteiros:
       o mesmo lugar volta igual, com a porta que ficou aberta e o corpo no chão.
     o PEDAÇO: { px, walls, lights, shapes, tokens, effects }, com as posições a partir do canto dele.
   A janela cresce quando o grupo se espalha (até 5 × 5 pedaços) e encolhe quando ele se junta. Mais longe que isso, quem se afastou
     ganha uma SEGUNDA JANELA: outra cena do mesmo mundo (o mesmo gm.m), no ar junto com a primeira, e cada jogador vê a sua. Duas
     janelas nunca têm o mesmo pedaço: quando se encontram, viram uma só (junta()).
   Quem anda a janela é só o aparelho que transmite. Os outros recebem a cena pronta e acertam a câmera e o explorado (olha()).
   --------------------------------------------------------------- */
const MundoGrande = (() => {
  const CH = ['tokens', 'walls', 'lights', 'shapes', 'effects'], FONTES = {}, quente = new Map(), vindo = new Map();
  const num = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, idx = (g, cx, cy) => cy * g.NX + cx, tem = (g, cx, cy) => cx >= 0 && cy >= 0 && cx < g.NX && cy < g.NY;
  const origem = g => [g.x0 * g.P, g.y0 * g.Q], copia = o => JSON.parse(JSON.stringify(o)), chave = (g, cx, cy) => g.m + ':' + idx(g, cx, cy);
  function limpa(g) { return g && typeof g === 'object' && g.v === 1 && num(g.P, 16, 160) && num(g.Q, 16, 160) && num(g.x0, -999, 999) && num(g.y0, -999, 999) && num(g.w, 1, 5) && num(g.h, 1, 5) && (g.pub || (num(g.NX, 1, 200) && num(g.NY, 1, 200) && typeof g.m === 'string' && (!g.f || g.f.k !== 'cidade' || CidadeBase.limpa(g.f.p)))) ? g : undefined; }
  const eCidade = g => !!g && !g.pub && !!g.f && g.f.k === 'cidade';
  // o jogador recebe o tamanho do pedaço e quanto a janela já andou, contado de onde ela começou: nem o tamanho do mundo, nem onde está
  const publico = g => ({ v: 1, pub: 1, m: g.m, P: g.P, Q: g.Q, w: g.w, h: g.h, x0: g.x0 - (g.ix || 0), y0: g.y0 - (g.iy || 0) });

  /* ---- mover as coisas ---- */
  function anda(o, dx, dy) {
    if (!o || typeof o !== 'object') return o; for (const k of ['x', 'x1', 'x2']) if (Number.isFinite(o[k])) o[k] += dx; for (const k of ['y', 'y1', 'y2']) if (Number.isFinite(o[k])) o[k] += dy;
    if (Array.isArray(o.pts)) o.pts = o.pts.map((v, i) => (Array.isArray(v) ? [v[0] + dx, v[1] + dy].concat(v.slice(2)) : Number.isFinite(v) ? v + (i % 2 ? dy : dx) : v)); return o;
  }
  const andaDe = (k, o, dx, dy) => { if (k !== 'effects') return anda(o, dx, dy); const p = o.pts; delete o.pts; anda(o, dx, dy); if (p) o.pts = p; return o; };      // (o contorno à mão de um efeito é relativo a ele)
  /* o pedido de um jogador foi feito com a janela em outro lugar: as posições dele andam para a janela de agora (o: a origem de quando
     ele pediu, em quadrados, na conta do jogador) */
  function ajusta(ops, o, sc) {
    if (!Array.isArray(ops) || !sc || !sc.gm || !Array.isArray(o)) return ops; const a = origem(sc.gm.pub ? sc.gm : publico(sc.gm)), dx = (o[0] - a[0]) * sc.cell, dy = (o[1] - a[1]) * sc.cell; if (!dx && !dy) return ops;
    return ops.map(op => { if (!op || typeof op !== 'object') return op; const n = copia(op); if (n.t === 'upd') { if (n.c) andaDe(n.c, n.p, dx, dy); } else if (n.t === 'add') { if (n.c) andaDe(n.c, n.v, dx, dy); } else if (n.t !== 'del' && n.t !== 'ord' && n.t !== 'scn') { anda(n, dx, dy); if (n.p && typeof n.p === 'object') anda(n.p, dx, dy); } return n; });
  }
  const daqui = sc => (sc && sc.gm ? origem(sc.gm.pub ? sc.gm : publico(sc.gm)) : null);

  /* ---- o pedaço ---- */
  const meio = (k, o, c) => RegiaoGen.meioDe(k === 'effects' ? 'tokens' : k, k === 'effects' ? { x: o.x || 0, y: o.y || 0, size: 0.001 } : o, c);
  // quem não fica guardado num pedaço: o token de um jogador e quem está na iniciativa (e os efeitos presos a eles)
  function comOGrupo(sc) { const s = new Set(); for (const t of sc.tokens) if (!t.prop && (t.owner || (sc.turn && sc.turn.on && inTurn(sc.turn, t.id)))) s.add(t.id); if (levando && levando.id === sc.id) for (const k of levando.pos.keys()) s.add(k); return s; }
  let levando = null;      // (quem está sendo levado vai junto, mesmo sem dono)
  // corta a janela em pedaços: um por um, com o chão, a altura, as peças e tudo o que está em cima
  function corta(sc) {
    const g = sc.gm, px = sc.px, q = px.q || 2, D = PixelMapa.decodar(px), A = PixelMapa.altDe(px), LW = px.W * q, W = g.P * q, H = g.Q * q, c = sc.cell, vai = comOGrupo(sc), out = new Map();
    const em = (x, y) => clamp(Math.floor(y / g.Q), 0, g.h - 1) * g.w + clamp(Math.floor(x / g.P), 0, g.w - 1), resto = {}; for (const k in px) if (!['c', 'o', 'alt', 'W', 'H', 'n', 'jn', 'bios'].includes(k)) resto[k] = px[k];
    for (let n = 0; n < g.w * g.h; n++) {
      const i0 = (n % g.w) * W, j0 = ((n / g.w) | 0) * H, d = new Uint8Array(W * H), a = A ? new Int8Array(W * H) : null; for (let j = 0; j < H; j++) { d.set(D.subarray((j0 + j) * LW + i0, (j0 + j) * LW + i0 + W), j * W); if (a) a.set(A.subarray((j0 + j) * LW + i0, (j0 + j) * LW + i0 + W), j * W); }
      const p = Object.assign({}, resto, { v: 1, q, W: g.P, H: g.Q, c: PixelMapa.encodar(d), o: [], n: 1 }), al = a && a.some(v => v) ? PixelMapa.altCod(a) : null; if (al) p.alt = al; out.set(n, { px: p, tokens: [], walls: [], lights: [], shapes: [], effects: [] });
    }
    for (const o of px.o) { const m = RegiaoGen.meioPeca(o); if (!m) continue; const n = em(m[0], m[1]); out.get(n).px.o.push(PixelMapa.andaPeca(copia(o), -(n % g.w) * g.P, -((n / g.w) | 0) * g.Q)); }
    for (const k of CH) for (const o of sc[k] || []) { if ((k === 'tokens' && vai.has(o.id)) || (k === 'effects' && o.token)) continue; const m = meio(k, o, c), n = em(m[0] / c, m[1] / c); out.get(n)[k].push(andaDe(k, copia(o), -(n % g.w) * g.P * c, -((n / g.w) | 0) * g.Q * c)); }
    return out;
  }
  // monta a janela: ps = os pedaços, na ordem (linha por linha). O que é da cena toda (a hora, o clima, a vez) não muda
  function monta(sc, ps, levam) {
    const g = sc.gm, c = sc.cell, px = PixelMapa.juntar(ps.map(p => p.px), ps.map((p, n) => [(n % g.w) * g.P, ((n / g.w) | 0) * g.Q]), g.w * g.P, g.h * g.Q); delete px.jn; const de = sc.px || {}; for (const k in de) if (!(k in px) && !['c', 'o', 'alt', 'bios', 'src', 'jn'].includes(k)) px[k] = de[k]; px.n = (de.n || 0) + 1; sc.px = px;
    for (const k of CH) { sc[k] = (levam && levam[k]) || []; ps.forEach((p, n) => { for (const o of p[k] || []) sc[k].push(andaDe(k, copia(o), (n % g.w) * g.P * c, ((n / g.w) | 0) * g.Q * c)); }); }
    sc.cols = g.w * g.P; sc.rows = g.h * g.Q; return sc;
  }

  /* ---- o cofre: um pedaço por documento, compactado; sem mesa, na própria cena ---- */
  const lerFluxo = async (bytes, F) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(F)).arrayBuffer());
  async function aperta(o) { const b = await lerFluxo(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream('gzip')); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); }
  async function solta(z) { const s = atob(z), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return JSON.parse(new TextDecoder().decode(await lerFluxo(b, new DecompressionStream('gzip')))); }
  const gravando = new Map();
  // (na memória fica também o z do cofre de onde ele veio: se o outro mestre gravou depois, o daqui está velho)
  const lembra = (k, p, z) => { quente.delete(k); quente.set(k, { p, z }); if (quente.size > 60) quente.delete(quente.keys().next().value); };
  function guarda(sc, cx, cy, p) {
    const g = sc.gm, k = chave(g, cx, cy), n = idx(g, cx, cy); lembra(k, p, undefined); const vez = (gravando.get(k) || 0) + 1; gravando.set(k, vez);
    return aperta(p).then(z => { if (gravando.get(k) !== vez) return true; const q = quente.get(k); if (q) q.z = z; if (Nuvem.on()) Nuvem.gravarPedaco(g.m, n, z); else for (const q of Object.keys(Store.S.scenes)) { const s = Store.S.scenes[q]; if (s.gm && s.gm.m === g.m) { (s.gmz = s.gmz || {})[n] = z; Persist.scene(s.id); } } return true; }).catch(e => { console.error('o cofre', e); return false; });
  }
  const noCofre = (sc, cx, cy) => (Nuvem.on() && Nuvem.pedaco(sc.gm.m, idx(sc.gm, cx, cy))) || (sc.gmz || {})[idx(sc.gm, cx, cy)] || null;
  // o pedaço, de onde estiver: da memória, do cofre ou da fonte (a primeira vez que alguém chega perto)
  const pronto = (sc, cx, cy) => { const q = quente.get(chave(sc.gm, cx, cy)); return q && (q.z === undefined || q.z === noCofre(sc, cx, cy)) ? q : null; };
  function traz(sc, cx, cy) {
    const g = sc.gm, k = chave(g, cx, cy), q = pronto(sc, cx, cy); if (q) return Promise.resolve(copia(q.p)); if (vindo.has(k)) return vindo.get(k).then(copia);
    const z = noCofre(sc, cx, cy), pr = (async () => { let p = null; if (z) p = await solta(z); else { await Pacotes.ger(); p = await FONTES[g.f.k](g, cx, cy); } lembra(k, p, z); return p; })().finally(() => vindo.delete(k)); vindo.set(k, pr); return pr.then(copia);
  }

  /* ---- a janela anda ---- */
  let andando = null;
  const trocaCena = (id, novo) => { Store.S.scenes[id] = novo; Store.limpaPassos(id); if (Store.S.current === id) { pruneSel(); Vision.invalidate(); Store.emit('scene', id, { ops: [], inv: [] }); } else Store.meta(); Persist.scene(id); };
  const LISTAS = ['tokens', 'effects', 'fogOps', 'por', 'doms', 'quedas', 'bbs', 'tors', 'gps', 'me', 'rv', 'rui'];
  const irmas = sc => Object.keys(Store.S.scenes).filter(k => k !== sc.id && Store.S.scenes[k].gm && Store.S.scenes[k].gm.m === sc.gm.m).map(k => Store.S.scenes[k]);
  const cruza = (g, x, y, w, h) => g.x0 < x + w && x < g.x0 + g.w && g.y0 < y + h && y < g.y0 + g.h;
  // só o que anda com o grupo (e as coisas da cena), já no lugar certo para a janela que começa no pedaço (nx, ny)
  async function soOGrupo(sc, nx, ny) {
    const g = sc.gm, vai = comOGrupo(sc), cp = Object.assign({}, sc); for (const k of LISTAS) if (sc[k]) cp[k] = copia(sc[k]);
    cp.tokens = cp.tokens.filter(t => vai.has(t.id)); cp.effects = cp.effects.filter(e => e.token && vai.has(e.token)); cp.walls = []; cp.lights = []; cp.shapes = []; delete cp.plano; Gerador.moverTudo(cp, (g.x0 - nx) * g.P * sc.cell, (g.y0 - ny) * g.Q * sc.cell); return cp;
  }
  /* leva a janela da cena `id` para o retângulo de pedaços (nx, ny, nw, nh). Os pedaços novos chegam antes; a troca é de uma vez só,
     com a cena como ela está nesse instante. o: { pos: Map do token → [x, y] em quadrados do mundo, com: a janela que vem se juntar } */
  async function vaiPara(id, nx, ny, nw, nh, o) {
    const s0 = Store.S.scenes[id]; if (!s0 || !s0.gm || s0.gm.pub || andando) return false; const g0 = s0.gm; o = o || {}; nw = Math.min(g0.NX, nw || g0.w); nh = Math.min(g0.NY, nh || g0.h); nx = clamp(nx, 0, g0.NX - nw); ny = clamp(ny, 0, g0.NY - nh);
    if (nx === g0.x0 && ny === g0.y0 && nw === g0.w && nh === g0.h && !o.pos && !o.com && !o.novo) return false;
    if (irmas(s0).some(s => s.id !== o.com && cruza(s.gm, nx, ny, nw, nh))) return false;      // (o mesmo pedaço nunca fica em duas janelas)
    andando = id; if (o.pos) levando = { id, pos: o.pos }; const ONDE = g => (x, y) => x >= g.x0 && y >= g.y0 && x < g.x0 + g.w && y < g.y0 + g.h;
    try {
      await Pacotes.ger(); const b0 = o.com ? Store.S.scenes[o.com] : null, dA = ONDE(g0), dB = b0 ? ONDE(b0.gm) : () => false, novos = new Map(), espera = [];
      for (let y = ny; y < ny + nh; y++) for (let x = nx; x < nx + nw; x++) if (x + ',' + y === o.novo) { quente.delete(chave(g0, x, y)); novos.set(o.novo, copia(await FONTES[g0.f.k](g0, x, y))); } else if (!dA(x, y) && !dB(x, y)) novos.set(x + ',' + y, await traz(s0, x, y));
      for (let v = 0; v < 100 && (Store.inTx() || (typeof Tools !== 'undefined' && Tools.busy())); v++) await new Promise(r => setTimeout(r, 100));      // (no meio de um gesto: espera soltar)
      const mesma = (g, h) => g && g.x0 === h.x0 && g.y0 === h.y0 && g.w === h.w && g.h === h.h, sc = Store.S.scenes[id], B = b0 ? Store.S.scenes[o.com] : null; if (!sc || !mesma(sc.gm, g0) || (b0 && (!B || !mesma(B.gm, b0.gm)))) return false;
      for (const s of B ? [sc, B] : [sc]) for (const [n, p] of corta(s)) { const x = s.gm.x0 + n % s.gm.w, y = s.gm.y0 + ((n / s.gm.w) | 0); if (x < nx || y < ny || x >= nx + nw || y >= ny + nh) espera.push(guarda(s, x, y, p)); else if (x + ',' + y !== o.novo) novos.set(x + ',' + y, p); }
      const cp = await soOGrupo(sc, nx, ny); if (B) { const cb = await soOGrupo(B, nx, ny); for (const k of ['tokens', 'effects', 'fogOps']) if (cb[k] && cb[k].length) cp[k] = (cp[k] || []).concat(cb[k]); if (B.turn && B.turn.on) cp.turn = copia(B.turn); }
      if (o.pos) for (const t of cp.tokens) { const q = o.pos.get(t.id); if (q) { t.x = (q[0] - nx * g0.P) * sc.cell; t.y = (q[1] - ny * g0.Q) * sc.cell; } }
      const levam = { tokens: cp.tokens, effects: cp.effects }; cp.explored = sc.explored; cp.gm = Object.assign({}, g0, { x0: nx, y0: ny, w: nw, h: nh }); if (sc.gmz) cp.gmz = sc.gmz; if (B && B.gmz) cp.gmz = Object.assign({}, B.gmz, cp.gmz);
      const lista = []; for (let y = ny; y < ny + nh; y++) for (let x = nx; x < nx + nw; x++) lista.push(novos.get(x + ',' + y)); monta(cp, lista, levam); normalizeScene(cp); trocaCena(id, cp);
      if (B) {      // a outra janela só sai quando tudo o que era dela já está na primeira ou no cofre
        B.tokens = []; const ok = (await Promise.all(espera)).every(Boolean); if (Store.S.current === B.id) { Store.setCurrent(id); Vision.invalidate(); } if (ok) { if (Nuvem.on() && Nuvem.noArJunto(B.id)) Nuvem.definirAndares(Nuvem.andaresNoAr().slice(1).filter(x => x !== B.id)); Store.removeScene(B.id); Persist.removeScene(B.id); Persist.meta(); }
      }
      return true;
    } catch (e) { console.error('o mundo não andou', e); UI.toast('O mapa não conseguiu continuar agora. Tente andar de novo.', { key: 'mundo' }); return false; } finally { andando = null; levando = null; }
  }
  /* a segunda janela: os tokens `ids` (que estão na cena `id`) passam para uma janela só deles. pos: para onde cada um vai, em quadrados
     do mundo (sem ele: ficam onde estão) */
  async function separa(id, ids, pos) {
    const s0 = Store.S.scenes[id]; if (!s0 || !s0.gm || andando) return false; const g = s0.gm, vai = new Set(ids), onde = t => (pos && pos.get(t.id)) || [t.x / s0.cell + g.x0 * g.P, t.y / s0.cell + g.y0 * g.Q], T = s0.tokens.filter(t => vai.has(t.id)); if (!T.length) return false;
    const r = precisa(g, T.map(onde), BEIRA), w = Math.min(g.NX, Math.max(3, r.w)), h = Math.min(g.NY, Math.max(3, r.h)); if (w > MAX || h > MAX) return false; let nx = clamp(r.x - ((w - r.w) >> 1), 0, g.NX - w), ny = clamp(r.y - ((h - r.h) >> 1), 0, g.NY - h);
    const todas = irmas(s0).concat(s0), bate = (x, y) => x < 0 || y < 0 || x + w > g.NX || y + h > g.NY || x > r.x || y > r.y || x + w < r.x + r.w || y + h < r.y + r.h || todas.some(s => cruza(s.gm, x, y, w, h));
    if (bate(nx, ny)) { let a = null; for (let y = r.y + r.h - h; y <= r.y && !a; y++) for (let x = r.x + r.w - w; x <= r.x && !a; x++) if (!bate(x, y)) a = [x, y]; if (!a) return false; [nx, ny] = a; }
    andando = id;
    try {
      const ps = []; for (let y = ny; y < ny + h; y++) for (let x = nx; x < nx + w; x++) ps.push(await traz(s0, x, y)); const sc = Store.S.scenes[id]; if (!sc || !sc.gm || sc.gm.x0 !== g.x0 || sc.gm.y0 !== g.y0 || sc.gm.w !== g.w || sc.gm.h !== g.h) return false;
      const nv = copia(Object.assign({}, sc, { tokens: [], walls: [], lights: [], shapes: [], effects: [], fogOps: [], explored: {}, px: { v: 1 }, gmz: undefined, plano: undefined })); for (const k of ['por', 'doms', 'quedas', 'bbs', 'tors', 'gps', 'me', 'rv', 'rui', 'turn']) delete nv[k];
      nv.id = uid('s'); nv.name = (sc.name.replace(/ · outro grupo( \d+)?$/, '') + ' · outro grupo' + (todas.length > 1 ? ' ' + todas.length : '')).slice(0, 60); nv.gm = Object.assign({}, g, { x0: nx, y0: ny, w, h, filha: 1 }); if (sc.gmz) nv.gmz = Object.assign({}, sc.gmz);
      const toks = copia(sc.tokens.filter(t => vai.has(t.id))), fx = copia(sc.effects.filter(e => e.token && vai.has(e.token))); for (const t of toks) { const q = (pos && pos.get(t.id)) || [t.x / sc.cell + g.x0 * g.P, t.y / sc.cell + g.y0 * g.Q]; t.x = (q[0] - nx * g.P) * sc.cell; t.y = (q[1] - ny * g.Q) * sc.cell; }
      monta(nv, ps, { tokens: toks, effects: fx }); normalizeScene(nv); const noAr = Nuvem.on() && Nuvem.noArJunto(id); Store.addScene(nv); Persist.scene(nv.id); if (noAr) Nuvem.definirAndares(Nuvem.andaresNoAr().slice(1).concat(nv.id));
      const cp = Object.assign({}, sc, { tokens: sc.tokens.filter(t => !vai.has(t.id)), effects: sc.effects.filter(e => !(e.token && vai.has(e.token))) }); trocaCena(id, cp); Persist.meta();
      UI.toast('O grupo se separou. Cada um vê o lugar onde está.', { key: 'mundo', long: true, action: 'Ver o outro lado', run: () => UI.switchScene(nv.id) }); return nv.id;
    } catch (e) { console.error('a segunda janela', e); return false; } finally { andando = null; }
  }
  /* leva tokens direto para um lugar do mundo (wx, wy: em quadrados do mundo), em formação. Todo o grupo: a janela vai junto. Uma parte:
     vão para a janela que já mostra o lugar, a janela cresce, ou nasce outra */
  async function leva(id, ids, wx, wy) {
    const sc = Store.S.scenes[id]; if (!sc || !sc.gm || sc.gm.pub || andando) return false; const g = sc.gm, vai = new Set(ids), T = sc.tokens.filter(t => vai.has(t.id)); if (!T.length) return false;
    const cx = T.reduce((n, t) => n + t.x, 0) / T.length / sc.cell, cy = T.reduce((n, t) => n + t.y, 0) / T.length / sc.cell, W = g.NX * g.P, H = g.NY * g.Q, l = Math.max(1, Math.ceil(Math.sqrt(T.length))), perto = T.every(t => Math.hypot(t.x / sc.cell - cx, t.y / sc.cell - cy) < 8);
    const pos = new Map(T.map((t, i) => { const [a, b] = perto ? [t.x / sc.cell - cx, t.y / sc.cell - cy] : [i % l, (i / l) | 0], s = t.size || 1; return [t.id, [clamp(Math.round(wx + a), 0, W - Math.ceil(s)), clamp(Math.round(wy + b), 0, H - Math.ceil(s))]]; }));
    const fica = grupo(sc, vai), P = [...pos.values()], a = precisa(g, P, BEIRA), quer = fica.length ? precisa(g, fica.map(p => [p[0] + g.x0 * g.P, p[1] + g.y0 * g.Q]).concat(P), BEIRA) : a;
    if (quer.w <= MAX && quer.h <= MAX) { const w = Math.min(g.NX, Math.max(3, quer.w)), h = Math.min(g.NY, Math.max(3, quer.h)), nx = clamp(quer.x - ((w - quer.w) >> 1), 0, g.NX - w), ny = clamp(quer.y - ((h - quer.h) >> 1), 0, g.NY - h), o = irmas(sc).filter(s => cruza(s.gm, nx, ny, w, h));
      if (!o.length) return vaiPara(id, nx, ny, w, h, { pos }); }
    const alvoS = irmas(sc).find(s => cruza(s.gm, a.x, a.y, a.w, a.h)); if (!alvoS) return separa(id, ids, pos);
    // já tem uma janela lá: entram nela
    const B = Store.S.scenes[alvoS.id], q = B.gm, toks = copia(T), fx = copia(sc.effects.filter(e => e.token && vai.has(e.token))); for (const t of toks) { const z = pos.get(t.id); t.x = clamp(z[0] - q.x0 * q.P, 0, q.w * q.P - 1) * B.cell; t.y = clamp(z[1] - q.y0 * q.Q, 0, q.h * q.Q - 1) * B.cell; }
    trocaCena(B.id, Object.assign({}, B, { tokens: B.tokens.concat(toks), effects: B.effects.concat(fx) })); trocaCena(id, Object.assign({}, sc, { tokens: sc.tokens.filter(t => !vai.has(t.id)), effects: sc.effects.filter(e => !(e.token && vai.has(e.token))) })); return B.id;
  }
  // cria o mundo: a janela em volta do pedaço (cx, cy). o: { nome, NX, NY, P, Q, w, h, s, f, base: o que mais a cena leva }
  async function cria(o) {
    await Pacotes.ger(); const g = { v: 1, m: uid('mu'), P: o.P || 78, Q: o.Q || 64, NX: o.NX, NY: o.NY, w: Math.min(o.NX, o.w || 3), h: Math.min(o.NY, o.h || 3), s: o.s || 1 + Math.floor(Math.random() * 2147480000), f: o.f }; g.x0 = g.ix = clamp((o.cx || 0) - (g.w >> 1), 0, g.NX - g.w); g.y0 = g.iy = clamp((o.cy || 0) - (g.h >> 1), 0, g.NY - g.h);
    const sc = newScene(o.nome || 'Mundo'); if (typeof o.id === 'string' && /^[A-Za-z0-9_-]{1,60}$/.test(o.id) && !Store.S.scenes[o.id]) sc.id = o.id; Object.assign(sc, o.base || {}); sc.gm = g; const ps = []; for (let y = g.y0; y < g.y0 + g.h; y++) for (let x = g.x0; x < g.x0 + g.w; x++) { if (o.passo) o.passo(ps.length / (g.w * g.h)); ps.push(await traz(sc, x, y)); await new Promise(r => setTimeout(r, 0)); }
    monta(sc, ps); normalizeScene(sc); Store.addScene(sc); Persist.scene(sc.id); Persist.meta(); return sc;
  }

  /* ---- o vigia: o grupo perto da beira ---- */
  const BEIRA = 27, CEDO = 46, MAX = 5; let tm = 0, mexido = null;
  // o grupo: os tokens dos jogadores; sem nenhum, os que têm ficha; sem nenhum, o último que alguém arrastou
  const grupoT = (sc, sem) => { const l = sc.tokens.filter(t => !t.prop && !t.armd && !(sem && sem.has(t.id))), f = [l.filter(t => t.owner), l.filter(t => t.char && !t.best), l.filter(t => t.id === mexido)]; return f.find(z => z.length) || []; };
  const grupo = (sc, sem) => grupoT(sc, sem).map(t => [t.x / sc.cell + (t.size || 1) / 2, t.y / sc.cell + (t.size || 1) / 2]);
  // os pedaços que precisam existir em volta destes pontos (em quadrados do mundo), com esta folga
  function precisa(g, l, f) {
    const xs = l.map(p => p[0]), ys = l.map(p => p[1]), k = (v, T, N) => clamp(Math.floor(v / T), 0, N - 1), x = k(Math.min(...xs) - f, g.P, g.NX), y = k(Math.min(...ys) - f, g.Q, g.NY);
    return { x, y, w: k(Math.max(...xs) + f, g.P, g.NX) - x + 1, h: k(Math.max(...ys) + f, g.Q, g.NY) - y + 1 };
  }
  // para onde a janela deveria ir: { x, y, w, h } ou null; { longe: 1 } quando o grupo não cabe mais numa janela só
  function alvo(sc, f) {
    const g = sc.gm, l = grupo(sc).map(p => [p[0] + g.x0 * g.P, p[1] + g.y0 * g.Q]); if (!l.length) return null; const r = precisa(g, l, f), folga = precisa(g, l, CEDO); if (r.w > MAX || r.h > MAX) return { longe: 1 };
    const eixo = (a, n, b, o, w, N) => { const m = Math.min(3, N); let q = Math.max(n, w); if (w > m && Math.max(b, m) < w) q = Math.max(b, m); let p = o; if (a < p) p = a; if (a + n > p + q) p = a + n - q; return [clamp(p, 0, N - q), q]; };      // (só encolhe com folga, para não ficar indo e voltando)
    const [x, w] = eixo(r.x, r.w, folga.w, g.x0, g.w, g.NX), [y, h] = eixo(r.y, r.h, folga.h, g.y0, g.h, g.NY); return x === g.x0 && y === g.y0 && w === g.w && h === g.h ? null : { x, y, w, h };
  }
  // quem se afastou: a maior distância vazia entre dois tokens vizinhos, num dos sentidos, divide o grupo; sai o lado menor
  function quemSeAfastou(sc) {
    const T = grupoT(sc), g = sc.gm; let m = null; for (const [e, P] of [['x', g.P], ['y', g.Q]]) { const l = T.slice().sort((a, b) => a[e] - b[e]); for (let i = 1; i < l.length; i++) { const d = (l[i][e] - l[i - 1][e]) / P; if (!m || d > m.d) m = { d, a: l.slice(0, i), b: l.slice(i) }; } }
    return m ? (m.b.length <= m.a.length ? m.b : m.a).map(t => t.id) : [];
  }
  /* ---- a cidade planejada: por onde o grupo passou, o plano e o que já existe ---- */
  const mundoDe = sc => [sc].concat(irmas(sc)), troca = (sc, gm) => { for (const s of mundoDe(sc)) Store.remoteIn(s.id, [{ t: 'scn', p: { gm: Object.assign({}, s.gm, gm(s.gm)) } }]); };
  const plano = (sc, p) => troca(sc, g => ({ f: Object.assign({}, g.f, { p }) }));
  function passou(sc) {
    if (!eCidade(sc.gm)) return; const g = sc.gm, p = g.f.p, vs = p.vs.slice(); let novo = false; for (const [x, y] of grupoNoMundo(sc)) { const i = clamp(Math.floor(y / g.Q), 0, g.NY - 1) * g.NX + clamp(Math.floor(x / g.P), 0, g.NX - 1); if (!vs.includes(i)) { vs.push(i); novo = true; } }
    if (novo) plano(sc, Object.assign({}, p, { vs }));
  }
  const grupoNoMundo = sc => grupo(sc).map(p => [p[0] + sc.gm.x0 * sc.gm.P, p[1] + sc.gm.y0 * sc.gm.Q]), idsDoGrupo = sc => grupoT(sc).map(t => t.id);
  const nasceu = (sc, x, y) => mundoDe(sc).some(s => cruza(s.gm, x, y, 1, 1)) || !!noCofre(sc, x, y);
  // faz de novo um pedaço que já existia (o que mudou nele se perde; os personagens dos jogadores ficam)
  async function refaz(id, x, y) {
    const sc = Store.S.scenes[id]; if (!sc || !sc.gm || andando) return false; const s = mundoDe(sc).find(z => cruza(z.gm, x, y, 1, 1)); if (s) return vaiPara(s.id, s.gm.x0, s.gm.y0, s.gm.w, s.gm.h, { novo: x + ',' + y });
    await Pacotes.ger(); return guarda(sc, x, y, await FONTES[sc.gm.f.k](sc.gm, x, y));
  }
  // onde o grupo chega num pedaço: na esquina das avenidas; sem ruas, no meio
  async function chegada(sc, x, y) { const g = sc.gm; if (!eCidade(g)) return [(x + 0.5) * g.P, (y + 0.5) * g.Q]; const P = g.f.p; let a = y * g.Q + 17, b = 0; for (let n = 0; n < 5; n++) { b = CidadeBase.ruaV(P, x, 0, a); a = CidadeBase.ruaH(P, y, 0, b); } return [Math.round(b), Math.round(a)]; }
  const emLuta = sc => !!(sc.turn && sc.turn.on);
  // duas janelas que se encontraram: { id, com, x, y, w, h } — ou null
  function encontro(sc, quer) {
    const g = sc.gm, mundo = s => grupo(s).map(p => [p[0] + s.gm.x0 * g.P, p[1] + s.gm.y0 * g.Q]);
    for (const s of irmas(sc)) { if ((!sc.gm.filha === !s.gm.filha && sc.id > s.id) || (sc.gm.filha && !s.gm.filha)) continue; if (emLuta(sc) && emLuta(s)) continue; const l = mundo(sc).concat(mundo(s)); if (!l.length) continue;
      const r = precisa(g, l, BEIRA), junto = precisa(g, l, CEDO), bate = (quer && cruza(s.gm, quer.x, quer.y, quer.w, quer.h)) || (z => z && !z.longe && cruza(g, z.x, z.y, z.w, z.h))(alvo(s, BEIRA)); if (!(bate && r.w <= MAX && r.h <= MAX) && !(junto.w <= 3 && junto.h <= 3)) continue;
      const w = Math.min(g.NX, Math.max(3, r.w)), h = Math.min(g.NY, Math.max(3, r.h)); return { id: sc.id, com: s.id, x: clamp(r.x, 0, g.NX - w), y: clamp(r.y, 0, g.NY - h), w, h }; }
    return null;
  }
  const manda = sc => !!sc && !!sc.gm && !sc.gm.pub && isGM() && (!Nuvem.on() || !Nuvem.noArJunto(sc.id) || Nuvem.transmite());
  function vigia() {
    clearTimeout(tm); tm = 0; for (const id of Object.keys(Store.S.scenes)) { const sc = Store.S.scenes[id]; if (!sc.gm || !manda(sc) || (id !== Store.S.current && !(Nuvem.on() && Nuvem.noArJunto(id)))) continue;
      passou(sc); if ((sc.gps || []).length || andando) { logo(700); continue; } const a = alvo(sc, BEIRA), de = ok => { if (ok) logo(250); }, e = encontro(sc, a && !a.longe ? a : null);
      if (e) { vaiPara(e.id, e.x, e.y, e.w, e.h, { com: e.com }).then(de); return; }
      if (a && a.longe) { if (!emLuta(sc)) { const l = quemSeAfastou(sc); if (l.length) { separa(id, l).then(de); return; } } }
      else if (a && !irmas(sc).some(s => cruza(s.gm, a.x, a.y, a.w, a.h))) { vaiPara(id, a.x, a.y, a.w, a.h).then(de); return; }
      // já vai buscando o que está logo adiante, um de cada vez
      const b = alvo(sc, CEDO), g = sc.gm; if (b && !b.longe) { for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) if (!(x >= g.x0 && y >= g.y0 && x < g.x0 + g.w && y < g.y0 + g.h) && !pronto(sc, x, y) && !vindo.has(chave(g, x, y))) { const faz = () => traz(sc, x, y).then(() => logo(200)).catch(e => console.warn('o pedaço', e)); if (window.requestIdleCallback) requestIdleCallback(faz, { timeout: 1500 }); else setTimeout(faz, 60); return; } }
    }
  }
  const logo = ms => { if (!tm) tm = setTimeout(vigia, ms || 180); };

  /* ---- em todo aparelho: a janela andou, a câmera anda junto ---- */
  let visto = null;
  const meuCentro = (sc, o) => { const l = isGM() ? grupo(sc) : sc.tokens.filter(t => !t.prop && (t.owner === App.viewer || (Nuvem.on() && t.owner === Nuvem.eu()))).map(t => [t.x / sc.cell, t.y / sc.cell]); return l.length ? [l.reduce((n, p) => n + p[0], 0) / l.length + o[0], l.reduce((n, p) => n + p[1], 0) / l.length + o[1]] : null; };
  let zMundo = null;      // (o zoom em que a pessoa estava neste mundo)
  function enquadra(sc) {
    const o = origem(sc.gm), c = meuCentro(sc, o); App.view.z = zMundo && zMundo.m === sc.gm.m ? zMundo.z : 0.6; Render.centerOn(c ? (c[0] - o[0]) * sc.cell : sc.cols * sc.cell / 2, c ? (c[1] - o[1]) * sc.cell : sc.rows * sc.cell / 2); return true;
  }
  function olha() {
    const sc = Store.scene(), g = sc && sc.gm, o = g ? origem(g) : null, a = visto, eu = g ? meuCentro(sc, o) : null; if (g && a && a.m === g.m) zMundo = { m: g.m, z: App.view.z }; visto = g ? { m: g.m, o, eu } : null; if (!g || !a || a.m !== g.m || (a.o[0] === o[0] && a.o[1] === o[1])) return;
    App.view.x += (a.o[0] - o[0]) * sc.cell; App.view.y += (a.o[1] - o[1]) * sc.cell;
    if (eu && (!a.eu || Math.hypot(eu[0] - a.eu[0], eu[1] - a.eu[1]) > 30)) Render.centerOn((eu[0] - o[0]) * sc.cell, (eu[1] - o[1]) * sc.cell); Render.request();      // (foi levado para longe: a câmera vai atrás)
  }
  Store.on('scene', () => { olha(); logo(); }); Store.on('commit', e => { for (const q of (e && e.ops) || []) if (q.t === 'upd' && q.c === 'tokens' && q.p && Number.isFinite(q.p.x)) mexido = q.id; olha(); const s = e && Store.S.scenes[e.sceneId]; if (s && s.gm) logo(); });

  /* ---- a fonte mais simples: a natureza de um bioma (cada pedaço com a sua semente) ---- */
  const deCena = nv => { const p = { px: Object.assign({}, nv.px) }; for (const k of CH) p[k] = (nv[k] || []).filter(o => !(o.prop && Props.P[o.prop] && Props.P[o.prop].marca) && o.prop !== 'chegada'); return p; };
  FONTES.natureza = async (g, cx, cy) => { const nv = await RegiaoGen.avulsa('regiao', { bioma: g.f.bio || 'campo', mistura: 'pouca', agua: 'nenhuma', caminho: 'nenhum', pontos: [], sozinha: 'nada', W: g.P, H: g.Q }, (g.s + cx * 7919 + cy * 104729) % 2147480000 + 1); RegiaoGen.escala(nv, 64); return deCena(nv); };
  return { FONTES, limpa, publico, ajusta, daqui, enquadra, corta, monta, cria, vaiPara, separa, leva, refaz, plano, nasceu, chegada, grupoNoMundo, idsDoGrupo, irmas, precisa, vigia, alvo, traz, deCena, noCofre, _st: () => ({ andando, quente: [...quente.keys()], vindo: vindo.size }) };
})();
