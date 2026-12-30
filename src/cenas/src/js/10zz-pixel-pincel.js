/* ---------------------------------------------------------------
   10zz. O PINCEL DO MAPA EM PIXEL (lote 251)
   Só o mestre, numa cena com o plano em pixel (sc.px). Abre uma faixa embaixo, com:
   · o que fazer: Chão (pinta o material nos subquadrados), Casa (põe uma casa onde clicar), Árvore, Apagar peça;
   · o material do chão, o tamanho do pincel e o telhado da casa;
   · Desfazer, Cancelar e Salvar.
   O que se pinta fica só neste aparelho até "Salvar": aí o plano novo vai de uma vez para a cena (uma gravação só —
   para economizar o Supabase). Enquanto pinta, o mapa mostra a mudança em blocos de cor; ao soltar o botão, desenha
   de novo em pixel.
   --------------------------------------------------------------- */
const PixelPincel = (() => {
  let ed = null;            // { scId, q, W, H, chao, objs, hist: [], ferr, mat, tam, tel, pintando, mexeu }
  let faixa = null;
  const COR_MAT = { X: '#4a6e78', H: '#966036', D: '#dcd6ca', C: '#423f45', '.': '#30503a', g: '#4f7d4a', t: '#735d40', e: '#8a6a45', j: '#6c9a57', r: '#6f6e79', R: '#84838d', p: '#a19fa6', c: '#93877b', l: '#65523f', P: '#8a8790', a: '#2c5e86', m: '#62616d', A: '#c2aa72', n: '#d2dde3', k: '#6e6a60', w: '#7a5838', L: '#e0622a', F: '#7d8a3c', S: '#a89a5a', G: '#857f74', b: '#3f4729', y: '#ad8f38', x: '#26232a', u: '#4a3a56', z: '#68745e', Q: '#8e98a6', _: 'transparent' };
  const TELHADOS = [['barro', 'Barro'], ['ardosia', 'Ardósia'], ['tabua', 'Tábua'], ['sape', 'Sapé'], ['cobre', 'Cobre'], ['chumbo', 'Chumbo'], ['laca', 'Laca'], ['verde', 'Verde'], ['ruina', 'Ruína aberta']];
  // (lote 258) as peças avulsas e os tamanhos e viradas da casa
  const PECAS = [['arvore', 'Árvore'], ['torreR', 'Torre redonda'], ['torreQ', 'Torre quadrada'], ['barraca', 'Barraca'], ['lampiao', 'Lampião'], ['fonte', 'Fonte'], ['poco', 'Poço'], ['barco', 'Barco'], ['ponte', 'Ponte'], ['cerca', 'Cerca (arraste)'], ['bicho', 'Bicho']];
  const TAM = { P: [2, 2.4], M: [2.6, 3.2], G: [3.4, 4.2] };
  const VIRADA = { N: 270, L: 0, S: 90, O: 180 };
  let corBarraca = 0;
  const ativo = () => !!ed;

  function abrir() {
    const sc = Store.scene();
    if (!isGM() || !sc) return false;
    let px = PixelMapa.planoDe(sc);
    // (lote 362) a cena sem pixel (as antigas): começa uma pintura apagada por cima, do tamanho da cena; o que já estava
    // (a imagem de fundo, a cor) continua aparecendo por baixo. Dá para desfazer.
    if (!px && !sc.px) {
      const W = Math.max(4, Math.min(640, sc.cols || 30)), H = Math.max(4, Math.min(420, sc.rows || 20));
      Store.tx('Começar a pintar em pixel', () => Store.scn({ px: PixelMapa.vazio(W, H, '_') }));
      UI.toast('Esta cena agora tem a pintura em pixel (apagada). O que estava nela continua por baixo.');
      px = PixelMapa.planoDe(Store.scene());
    }
    if (!px) { UI.toast('O mapa em pixel ainda está carregando. Tente de novo em um instante.'); return false; }
    const sp = Store.scene().px || {};
    ed = { muros: !!(sp.muros || px.muros), est: sp.est || px.est || 'verao', noite: !!(sp.noite || px.noite), scId: sc.id, q: px.q || 2, W: px.W, H: px.H, chao: PixelMapa.decodar(PixelMapa.arruma(px)), alt: PixelMapa.altDe(px) || new Int8Array(px.W * (px.q || 2) * px.H * (px.q || 2)), objs: JSON.parse(JSON.stringify(px.o)), hist: [], ferr: 'chao', mat: 'r', tam: 2, tel: 'barro', peca: 'arvore', casaTam: 'M', virada: 'S', mexeu: false, pintando: false };
    desenharPrevia();
    montarFaixa();
    return true;
  }
  function fechar() { ed = null; if (faixa) { faixa.remove(); faixa = null; } if (typeof UI !== 'undefined' && UI.painelLado) UI.painelLado(null); PixelMapa.previa(null); Render.request(); if (typeof UI !== 'undefined' && UI.refresh) UI.refresh(); }
  function guardar() { ed.hist.push({ alt: ed.alt.slice(), chao: ed.chao.slice(), objs: JSON.stringify(ed.objs), abertas: JSON.stringify(ed.abertas || []) }); if (ed.hist.length > 15) ed.hist.shift(); }
  function desfazer() { const h_ = ed && ed.hist.pop(); if (!h_) return; ed.chao = h_.chao; if (h_.alt) ed.alt = h_.alt; ed.objs = JSON.parse(h_.objs); ed.abertas = JSON.parse(h_.abertas || '[]'); desenharPrevia(); }
  function planoAtual() { const p = { v: 1, q: ed.q, W: ed.W, H: ed.H, c: PixelMapa.encodar(ed.chao), o: ed.objs, ar: 1 }; const al = PixelMapa.altCod(ed.alt); if (al) p.alt = al; if (ed.est !== 'verao') p.est = ed.est; if (ed.noite) p.noite = 1; if (ed.muros) p.muros = 1; return p; }
  function desenharPrevia() {
    if (!ed) return;
    const pl = planoAtual(), sc = Store.scene();
    if (ed.muros && sc && sc.id === ed.scId) pl.o = pl.o.concat(PixelMapa.murosDe(sc));
    const cv = PixelMapa.desenhar(pl);
    paredesNaPrevia(cv);
    PixelMapa.previa({ scId: ed.scId, cv });
    Render.request();
  }
  function salvar() {
    if (!ed) return;
    const sc = Store.scene(); if (!sc || sc.id !== ed.scId) { fechar(); return; }
    if ((ed.abertas || []).length && !Pacotes.tem()) { Pacotes.ger(salvar); return; }
    const n = ((sc.px && sc.px.n) || 0) + 1, px = Object.assign(planoAtual(), { n });
    const kb = Math.round(JSON.stringify(px).length / 1024);
    const casas = (ed.abertas || []).length;
    Store.tx('Pintar o mapa', () => { Store.scn({ px }); montarAbertas(sc); if (px.alt) for (const id of ed.relIds || []) if (Store.get('shapes', id)) Store.upd('shapes', id, { pxRel: 1 }); });
    UI.toast(`Mapa salvo (${kb} KB)${casas ? ' · ' + (casas === 1 ? 'a casa aberta ganhou paredes, porta e móveis' : casas + ' casas abertas ganharam paredes, porta e móveis') : ''}.`, { key: 'pxsalvo' });
    fechar();
  }
  // ---------------- o que o clique faz ----------------
  /* (lote 327) o pincel redondo; o Natural tem a borda irregular, que se mistura com o chão vizinho */
  const hz = (i, j, s) => { let h_ = (i * 374761393 + j * 668265263 + s * 2246822519) >>> 0; h_ = Math.imul(h_ ^ (h_ >>> 13), 1274126177) >>> 0; return (h_ >>> 8) / 16777216; };
  const suave = (i, j) => (Math.sin(i * 0.45 + j * 0.13) + Math.sin(i * 0.17 - j * 0.41) + 2) / 4;
  const gDe = p => { const sub = Store.scene().cell / ed.q; return [Math.floor(p.x / sub), Math.floor(p.y / sub)]; };
  function poe(i, j, v) { const W = ed.W * ed.q, H = ed.H * ed.q; if (i < 0 || j < 0 || i >= W || j >= H || ed.chao[j * W + i] === v) return false; ed.chao[j * W + i] = v; (ed.blocos || (ed.blocos = [])).push([i, j]); return true; }
  function pintaEm(p) {
    const [gi, gj] = gDe(p), r = ed.tam, v = ed.mat.charCodeAt(0), nat = ed.modo === 'natural';
    let mudou = false;
    if (r <= 1 && !nat) mudou = poe(gi, gj, v);
    else {
      const R = nat ? Math.max(1.6, r * 0.75) : r / 2, lim = Math.ceil(R * 1.5) + 1;
      for (let dj = -lim; dj <= lim; dj++) for (let di = -lim; di <= lim; di++) {
        const d = Math.hypot(di + (r % 2 ? 0 : 0.5), dj + (r % 2 ? 0 : 0.5)), i = gi + di, j = gj + dj;
        const ok = nat ? d < R * (0.65 + 0.7 * suave(i, j)) && (d < R * 0.7 || hz(i, j, 7) < 0.75) : d <= R;
        if (ok && poe(i, j, v)) mudou = true;
      }
    }
    if (mudou) { ed.mexeu = true; blocosNaPrevia(); }
  }
  // o balde: enche o pedaço do mesmo chão (só o que se toca pelos lados)
  function balde(p) {
    const [gi, gj] = gDe(p), W = ed.W * ed.q, H = ed.H * ed.q; if (gi < 0 || gj < 0 || gi >= W || gj >= H) return 0;
    const de = ed.chao[gj * W + gi], v = ed.mat.charCodeAt(0); if (de === v) return 0;
    const fila = [gj * W + gi]; ed.chao[fila[0]] = v; let n = 1;
    while (fila.length && n < 120000) {
      const k = fila.pop(), i = k % W, j = (k / W) | 0;
      for (const [a, b] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) { if (a < 0 || b < 0 || a >= W || b >= H) continue; const kk = b * W + a; if (ed.chao[kk] === de) { ed.chao[kk] = v; fila.push(kk); n++; } }
    }
    return n;
  }
  // as formas: a linha (da grossura do pincel), o retângulo e o círculo cheios
  function formaFeita(f) {
    const v = ed.mat.charCodeAt(0), [a0, a1] = f.a, [b0, b1] = f.b;
    if (f.k === 'ret') { for (let j = Math.min(a1, b1); j <= Math.max(a1, b1); j++) for (let i = Math.min(a0, b0); i <= Math.max(a0, b0); i++) poe(i, j, v); }
    else if (f.k === 'circ') { const R = Math.hypot(b0 - a0, b1 - a1), L = Math.ceil(R); for (let dj = -L; dj <= L; dj++) for (let di = -L; di <= L; di++) if (Math.hypot(di, dj) <= R + 0.3) poe(a0 + di, a1 + dj, v); }
    else { const n = Math.max(1, Math.ceil(Math.hypot(b0 - a0, b1 - a1) * 2)), R = Math.max(0.5, ed.tam / 2); for (let t = 0; t <= n; t++) { const x = a0 + (b0 - a0) * t / n, y = a1 + (b1 - a1) * t / n, L = Math.ceil(R); for (let dj = -L; dj <= L; dj++) for (let di = -L; di <= L; di++) if (Math.hypot(di, dj) <= R) poe(Math.round(x) + di, Math.round(y) + dj, v); } }
    ed.blocos = []; ed.mexeu = true; desenharPrevia();
  }
  /* (lote 327) o traço: o rio, o riacho, a estrada e a trilha, pelo caminho que o mouse fez (alisado). O que estava
     embaixo (árvores, pedras, plantinhas) sai; a estrada e a trilha não entram na água. */
  const TRACOS = [['rio', 'Rio'], ['riacho', 'Riacho'], ['estrada', 'Estrada'], ['trilha', 'Trilha']];
  const LARG = { rio: 3, riacho: 1.4, estrada: 2, trilha: 1 };
  function alisar(pts) {
    let q = pts; for (let it = 0; it < 3 && q.length > 2; it++) { const o = [q[0]]; for (let k = 0; k + 1 < q.length; k++) { const [ax, ay] = q[k], [bx, by] = q[k + 1]; o.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]); } o.push(q[q.length - 1]); q = o; }
    return q;
  }
  function tracoFeito(pts) {
    if (pts.length < 2) return false;
    const c = Store.scene().cell, Q = ed.q, W = ed.W * Q, tipo = ed.traco || 'rio', larg = LARG[tipo] * Q, agua = 97, v = tipo === 'rio' || tipo === 'riacho' ? agua : 101;
    const lis = alisar(pts.map(p => [p.x / c * Q, p.y / c * Q]));
    let n = 0;
    for (let k = 0; k + 1 < lis.length; k++) {
      const [ax, ay] = lis[k], [bx, by] = lis[k + 1], passos = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 2));
      for (let t = 0; t <= passos; t++) {
        const x = ax + (bx - ax) * t / passos, y = ay + (by - ay) * t / passos, R = larg / 2 * (tipo === 'trilha' ? 0.8 + 0.4 * suave(Math.round(x), Math.round(y)) : 1), L = Math.ceil(R) + 1;
        for (let dj = -L; dj <= L; dj++) for (let di = -L; di <= L; di++) {
          const i = Math.floor(x) + di, j = Math.floor(y) + dj; if (Math.hypot(i + 0.5 - x, j + 0.5 - y) > R) continue;
          if (v !== agua && ed.chao[j * W + i] === agua) continue;
          if (poe(i, j, v)) n++;
        }
      }
    }
    // o que estava em cima do traço sai
    const perto = (x, y, m) => lis.some(([px_, py_]) => Math.hypot(x * Q - px_, y * Q - py_) < larg / 2 + m * Q);
    ed.objs = ed.objs.filter(o => !('TRJZK'.includes(o[0]) && perto(o[1], o[2], o[0] === 'T' ? (o[3] || 0.9) * 0.6 : 0.2)));
    ed.blocos = []; ed.mexeu = true; desenharPrevia();
    return n > 0;
  }
  /* (lote 327) o spray: espalha árvores, pedras, juncos, flores ou cogumelos no círculo do mouse (ou tira) */
  const SPRAY = [['arvore', 'Árvores'], ['seca', 'Árvores secas'], ['pedra', 'Pedras'], ['juncos', 'Juncos'], ['flores', 'Flores'], ['cogumelos', 'Cogumelos']];
  const SPRAY_K = { arvore: 'T', seca: 'T', pedra: 'R', juncos: 'J', flores: 'Z', cogumelos: 'K' }, SPRAY_DIST = { T: 1.3, R: 0.9, J: 0.5, Z: 0.45, K: 0.5 };
  const SPRAY_RAIO = { P: 1.5, M: 3, G: 5 }, SPRAY_DENS = { pouca: 0.35, media: 0.8, muita: 1.6 };
  let sprayT = 0;
  function sprayEm(p, forcar) {
    const agora = performance.now(); if (!forcar && agora - sprayT < 90) return; sprayT = agora;
    const c = Store.scene().cell, cx = p.x / c, cy = p.y / c, R = SPRAY_RAIO[ed.sprayTam || 'M'], it = ed.spray || 'arvore', K = SPRAY_K[it], dmin = SPRAY_DIST[K];
    if (ed.sprayTirar) { const antes = ed.objs.length; ed.objs = ed.objs.filter(o => !(o[0] === K && Math.hypot(o[1] - cx, o[2] - cy) < R)); if (ed.objs.length !== antes) { ed.mexeu = true; desenharPrevia(); } return; }
    const W = ed.W * ed.q, n = Math.max(1, Math.round(R * R * SPRAY_DENS[ed.sprayDens || 'media'] * (K === 'T' ? 0.25 : 0.6)));
    let poe_ = 0;
    for (let t = 0; t < n * 3 && poe_ < n; t++) {
      const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * R, x = Math.round((cx + Math.cos(a) * d) * 10) / 10, y = Math.round((cy + Math.sin(a) * d) * 10) / 10;
      if (x < 0.3 || y < 0.3 || x > ed.W - 0.3 || y > ed.H - 0.3) continue;
      const m = ed.chao[Math.floor(y * ed.q) * W + Math.floor(x * ed.q)];
      if (m === 97 && K !== 'J') continue;                                   // na água, só o junco
      if ([114, 82, 112, 80, 119, 99, 109].includes(m)) continue;            // nada na rua, na praça, no pátio, no assoalho, no cais, no muro
      if (ed.objs.some(o => SPRAY_DIST[o[0]] && Math.hypot(o[1] - x, o[2] - y) < Math.max(dmin, SPRAY_DIST[o[0]]) * (o[0] === 'T' && K === 'T' ? 1 : 0.7))) continue;
      const sd = 1 + Math.floor(Math.random() * 9999);
      ed.objs.push(K === 'T' ? ['T', x, y, Math.round((0.65 + Math.random() * 0.55) * 10) / 10, it === 'seca' ? 2 : 0] : K === 'R' ? ['R', x, y, Math.round((0.25 + Math.random() * 0.3) * 100) / 100] : [K, x, y, K === 'J' ? 0.35 : 0.3, sd]);
      poe_++;
    }
    if (poe_) { ed.mexeu = true; desenharPrevia(); }
  }
  function blocosNaPrevia() {
    const pv = PixelMapa.previa(); if (!pv || !ed.blocos.length) return;
    const g = pv.cv.getContext('2d'), b = PixelMapa.sDe(ed) / ed.q;
    g.fillStyle = COR_MAT[ed.mat] || '#888';
    for (const [i, j] of ed.blocos) g.fillRect(i * b, j * b, b, b);
    ed.blocos = [];
    Render.request();
  }
  const um = v => Math.round(v * 10) / 10;
  function acertaPeca(p) {
    const c = Store.scene().cell, x = p.x / c, y = p.y / c;
    const dentroRet = (x0, y0, x1, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
    for (let k = ed.objs.length - 1; k >= 0; k--) {
      const o = ed.objs[k];
      let ok = false;
      switch (o[0]) {
        case 'h': ok = Math.hypot(x - o[1], y - o[2]) < Math.max(o[4], o[5]) / 2; break;
        case 'b': case 'q': case 'B': ok = dentroRet(o[1], o[2], o[3], o[4]); break;
        case 's': ok = dentroRet(o[1], o[2], o[1] + o[3], o[2] + o[4]); break;
        case 'o': case 'c': case 'T': case 'f': ok = Math.hypot(x - o[1], y - o[2]) < o[3]; break;
        case 'v': ok = Math.abs(x - o[1]) < o[3] / 2 && Math.abs(y - o[2]) < 0.6; break;
        case 'y': ok = Math.hypot(x - o[1], y - o[2]) < 0.5; break;
        case 'bicho': ok = Math.hypot(x - o[1], y - o[2]) < 0.6; break;      // (lote 423)
        case 'R': case 'J': case 'Z': case 'K': ok = Math.hypot(x - o[1], y - o[2]) < Math.max(0.45, o[3] || 0); break;      // (lote 327)
        case 'x': { const L2 = (o[3] - o[1]) ** 2 + (o[4] - o[2]) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - o[1]) * (o[3] - o[1]) + (y - o[2]) * (o[4] - o[2])) / L2)); ok = Math.hypot(x - o[1] - t * (o[3] - o[1]), y - o[2] - t * (o[4] - o[2])) < 0.5; break; }
        default: ok = false;           // (a muralha não sai pelo pincel: ela é parede de verdade na cena)
      }
      if (ok) return k;
    }
    return -1;
  }
  function down(p, e) {
    if (!ed) return false;
    const sc = Store.scene(); if (!sc || sc.id !== ed.scId) { fechar(); return false; }
    const c = sc.cell;
    guardar();
    if (ed.ferr === 'chao') {
      const md = ed.modo || 'pincel';
      if (md === 'balde') { const n = balde(p); if (n) { ed.mexeu = true; desenharPrevia(); } else ed.hist.pop(); return true; }
      if (md === 'gota') { const [gi, gj] = gDe(p), v = ed.chao[gj * ed.W * ed.q + gi]; ed.hist.pop(); if (v) { ed.mat = String.fromCharCode(v); ed.modo = 'pincel'; const nm = (PixelMapa.MATS.find(m => m[0] === ed.mat) || [])[1]; UI.toast('Conta-gotas: ' + (nm || ed.mat) + '. Voltou para o Pincel.', { key: 'pxgota' }); montarFaixa(); } return true; }
      if (md === 'linha' || md === 'ret' || md === 'circ') { const g0 = gDe(p); ed.forma = { k: md, a: g0, b: g0 }; Render.request(); return true; }
      ed.pintando = true; ed.blocos = []; pintaEm(p); return true;
    }
    if (ed.ferr === 'tracar') { ed.traco0 = [p]; Render.request(); return true; }
    if (ed.ferr === 'relevo') return relevoDown(p);
    if (ed.ferr === 'spray') { ed.sprayando = true; sprayEm(p, true); return true; }
    if (ed.ferr === 'desenhar') { const q0 = [Math.round(p.x / c), Math.round(p.y / c)]; ed.ret = { a: q0, b: q0 }; Render.request(); return true; }      // (lote 314) arrasta o tamanho
    if (ed.ferr === 'casa') { const [l, f] = TAM[ed.casaTam]; ed.objs.push(['h', um(p.x / c), um(p.y / c), VIRADA[ed.virada], l, f, ed.tel]); ed.mexeu = true; desenharPrevia(); return true; }
    if (ed.ferr === 'peca') {
      const x = um(p.x / c), y = um(p.y / c);
      if (ed.peca === 'cerca') { ed.cerca = [x, y]; return true; }       // a cerca vai de onde apertou até onde soltar
      // (lote 423) o bicho: a espécie escolhida (ou o do Criador), virado para um lado e com a pelagem sorteada
      if (ed.peca === 'bicho') { const ficha = ed.bichoFicha || null; ed.objs.push(['bicho', x, y, ficha ? 'criado' : (ed.bichoEsp || 'cavalo'), Math.floor(Math.random() * 4), ed.bichoCor != null ? ed.bichoCor : Math.floor(Math.random() * 5), ficha, 1]); ed.mexeu = true; desenharPrevia(); UI.toast('Bicho posto. Ele aparece no mapa (mexendo) quando você salvar.', { key: 'pxbicho' }); return true; }
      const nova = { arvore: ['T', x, y, 0.9, 0], torreR: ['o', x, y, 1.2], torreQ: ['q', um(x - 1), um(y - 1), um(x + 1), um(y + 1), ''], barraca: ['s', um(x - 1), um(y - 0.7), 2, 1.4, (corBarraca++) % 6],
        lampiao: ['y', x, y], fonte: ['f', x, y, 0.9, 0], poco: ['f', x, y, 0.5, 0], barco: ['v', x, y, 3], ponte: ['B', um(x - 1.5), um(y - 0.6), um(x + 1.5), um(y + 0.6), 'madeira'] }[ed.peca];
      if (nova) { ed.objs.push(nova); ed.mexeu = true; desenharPrevia(); }
      return true;
    }
    if (ed.ferr === 'girar') {
      const k = acertaPeca(p), o = k >= 0 ? ed.objs[k] : null;
      if (o && o[0] === 'h') { o[3] = (o[3] + 90) % 360; ed.mexeu = true; desenharPrevia(); }
      else if (o && (o[0] === 'b' || o[0] === 'B' || o[0] === 'q')) { const cx = (o[1] + o[3]) / 2, cy = (o[2] + o[4]) / 2, hw = (o[4] - o[2]) / 2, hh = (o[3] - o[1]) / 2; o[1] = um(cx - hw); o[3] = um(cx + hw); o[2] = um(cy - hh); o[4] = um(cy + hh); ed.mexeu = true; desenharPrevia(); }
      else { ed.hist.pop(); UI.toast('Clique numa casa, prédio, torre quadrada ou ponte para girar.', { key: 'pxgir' }); }
      return true;
    }
    if (ed.ferr === 'apagar' && (ed.abertas || []).length) { const x = p.x / c, y = p.y / c, n = ed.abertas.findIndex(a => x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h); if (n >= 0) { ed.abertas.splice(n, 1); ed.mexeu = true; desenharPrevia(); return true; } }
    if (ed.ferr === 'apagar') { const k = acertaPeca(p); if (k >= 0) { ed.objs.splice(k, 1); ed.mexeu = true; desenharPrevia(); } else { ed.hist.pop(); UI.toast('Nenhuma peça aqui (casa, árvore, torre, barraca…). A muralha sai pelas Paredes.', { key: 'pxap' }); } return true; }
    return true;
  }
  function move(p) {
    if (!ed) return false;
    ed.mira = p;
    if (ed.forma) ed.forma.b = gDe(p);
    if (ed.traco0) { const u = ed.traco0[ed.traco0.length - 1], c = Store.scene().cell; if (Math.hypot(p.x - u.x, p.y - u.y) > c * 0.35) ed.traco0.push(p); }
    if (ed.sprayando) sprayEm(p);
    if (ed.ferr === 'chao' || ed.ferr === 'spray' || ed.ferr === 'tracar') Render.request();
    if (ed.relevando) relevoEm(p);
    if (ed.pintando) pintaEm(p); if (ed.ret) { const c = Store.scene().cell; ed.ret.b = [Math.round(p.x / c), Math.round(p.y / c)]; Render.request(); } return true; }
  function up(p) {
    if (!ed) return false;
    if (ed.forma) { const f = ed.forma; ed.forma = null; f.b = gDe(p); formaFeita(f); return true; }
    if (ed.traco0) { const pts = ed.traco0.concat([p]); ed.traco0 = null; if (!tracoFeito(pts)) { ed.hist.pop(); UI.toast('Arraste no mapa o caminho do rio ou da estrada.', { key: 'pxtr' }); } Render.request(); return true; }
    if (ed.sprayando) { ed.sprayando = false; return true; }
    if (ed.ret) { const c = Store.scene().cell; ed.ret.b = [Math.round(p.x / c), Math.round(p.y / c)]; fazCasa(); return true; }
    if (ed.cerca) { const c = Store.scene().cell, a = ed.cerca, b = [um(p.x / c), um(p.y / c)]; ed.cerca = null; if (Math.hypot(b[0] - a[0], b[1] - a[1]) >= 0.8) { ed.objs.push(['x', a[0], a[1], b[0], b[1]]); ed.mexeu = true; desenharPrevia(); } else { ed.hist.pop(); UI.toast('Arraste para desenhar a cerca.', { key: 'pxcer' }); } return true; }
    if (ed.relevando) { ed.relevando = null; ed.mexeu = true; setTimeout(desenharPrevia, 10); return true; }
    if (ed.pintando) { ed.pintando = false; setTimeout(desenharPrevia, 10); } return true; }

  // ---------------- (lote 390) o relevo: subir, descer, vala, plano, escada e rampa ----------------
  const REL_MODOS = [['subir', 'Subir'], ['descer', 'Descer'], ['vala', 'Vala'], ['plano', 'Aplainar'], ['escada', 'Escada'], ['rampa', 'Rampa']];
  const REL_DICA = { subir: 'Arraste: o chão sobe um patamar (a partir de onde você começou).', descer: 'Arraste: o chão desce um patamar.', vala: 'Arraste: uma vala funda e escura.', plano: 'Arraste: volta ao chão (sem altura).', escada: 'Clique: uma escada de pedra (vire em "Degraus").', rampa: 'Clique: uma rampa de terra batida.' };
  function relevoDown(p) {
    const md = ed.relModo || 'subir', c = Store.scene().cell, um = v => Math.round(v * 10) / 10;
    if (md === 'escada' || md === 'rampa') {
      const x = p.x / c, y = p.y / c, deit = (ed.relDir || 'h') === 'h', L = ed.tam >= 3 ? 1.6 : 0.9;
      ed.objs.push(deit ? ['E', um(x - 0.6), um(y - L), um(x + 0.6), um(y + L), 'h', md] : ['E', um(x - L), um(y - 0.6), um(x + L), um(y + 0.6), 'v', md]);
      ed.mexeu = true; desenharPrevia(); return true;
    }
    const [gi, gj] = gDe(p), W = ed.W * ed.q, v0 = ed.alt[gj * W + gi] || 0;
    const alvo = md === 'subir' ? Math.min(5, v0 + 1) : md === 'descer' ? Math.max(-2, v0 - 1) : md === 'vala' ? Math.min(-1, v0 - 1) : 0;
    ed.relevando = { alvo }; relevoEm(p); return true;
  }
  function relevoEm(p) {
    const [gi, gj] = gDe(p), W = ed.W * ed.q, H = ed.H * ed.q, r = Math.max(1, ed.tam), alvo = ed.relevando.alvo;
    let mudou = false;
    for (let j = gj - r - 1; j <= gj + r + 1; j++) for (let i = gi - r - 1; i <= gi + r + 1; i++) {
      if (i < 0 || j < 0 || i >= W || j >= H) continue;
      const d = Math.hypot(i - gi, j - gj), lim = r * (0.75 + 0.5 * suave(i, j));      // a borda irregular
      if (d > lim) continue;
      const k = j * W + i; if (ed.alt[k] !== alvo) { ed.alt[k] = alvo; mudou = true; }
    }
    if (mudou) { const agora = Date.now(); if (!ed.relT || agora - ed.relT > 250) { ed.relT = agora; desenharPrevia(); } }
  }
  function montanhaToda() {
    guardar();
    // os morros, montanhas e fossos desenhados na cena entram como altura (e o tracejado deles some ao Salvar)
    const ar = RelevoPx.dasAreas(Store.scene(), planoAtual()); ed.relIds = ar ? ar.ids : [];
    const pl = RelevoPx.montanha(planoAtual(), 1 + Math.floor(Math.random() * 1e9), ar ? ar.A : null);
    ed.alt = PixelMapa.altDe(pl) || new Int8Array(ed.alt.length); ed.objs = pl.o; ed.mexeu = true; desenharPrevia();
    UI.toast('A montanha ganhou patamares, valas, picos e escadas. Use Subir, Descer e Vala para ajustar.', { key: 'pxrel' });
  }
  function tirarRelevo() { guardar(); ed.alt = new Int8Array(ed.alt.length); ed.objs = ed.objs.filter(o => o[0] !== 'E'); ed.mexeu = true; desenharPrevia(); }

  // ---------------- (lote 314) desenhar uma casa: arrastar o tamanho ----------------
  const ANG = { N: 90, S: 270, O: 0, L: 180 }, LADO = { N: 'n', S: 's', O: 'o', L: 'l' };
  const retDe = r => { const x = Math.min(r.a[0], r.b[0]), y = Math.min(r.a[1], r.b[1]); return { x, y, w: Math.abs(r.b[0] - r.a[0]), h: Math.abs(r.b[1] - r.a[1]) }; };
  function fazCasa() {
    const R = retDe(ed.ret); ed.ret = null; Render.request();
    if (R.w < 2 || R.h < 2) { ed.hist.pop(); UI.toast('Arraste um retângulo de pelo menos 2 × 2 quadrados.', { key: 'pxdes' }); return; }
    if (R.w > 30 || R.h > 30) { ed.hist.pop(); UI.toast('Grande demais: até 30 × 30 quadrados.', { key: 'pxdes' }); return; }
    const um2 = v => Math.round(v * 10) / 10, cx = um2(R.x + R.w / 2), cy = um2(R.y + R.h / 2), v = ed.virada;
    // as árvores, pedras e tocos que ficariam dentro da casa saem
    ed.objs = ed.objs.filter(o => !((o[0] === 'T' || o[0] === 'R' || o[0] === 't') && (m => o[1] > R.x - m && o[1] < R.x + R.w + m && o[2] > R.y - m && o[2] < R.y + R.h + m)((o[0] === 'T' ? (o[3] || 0.9) * 0.7 : 0.3))));
    if (ed.dentro === 'aberta') {
      // o assoalho no chão em pixel; as paredes, a porta, as janelas e os móveis entram de verdade ao Salvar
      const Q = ed.q, W = ed.W * Q, piso = 'w'.charCodeAt(0);
      for (let j = R.y * Q; j < (R.y + R.h) * Q; j++) for (let i = R.x * Q; i < (R.x + R.w) * Q; i++) if (i >= 0 && j >= 0 && i < W && j < ed.H * Q) ed.chao[j * W + i] = piso;
      (ed.abertas = ed.abertas || []).push({ x: R.x, y: R.y, w: R.w, h: R.h, lado: LADO[v] });
      if (!Pacotes.tem()) Pacotes.ger(() => { if (ed) desenharPrevia(); });
    } else if (R.w * R.h >= 30) ed.objs.push(['b', R.x, R.y, R.x + R.w, R.y + R.h, ed.tel]);
    else ed.objs.push(v === 'N' || v === 'S' ? ['h', cx, cy, ANG[v], R.w, R.h, ed.tel] : ['h', cx, cy, ANG[v], R.h, R.w, ed.tel]);
    ed.mexeu = true; desenharPrevia();
  }
  function portaDe(k) {
    const len = k.lado === 'n' || k.lado === 's' ? k.w : k.h, d = Math.max(1, Math.min(Math.floor(len / 2), Math.max(1, len - 2)));
    if (k.lado === 'n') return { lado: 'n', x1: k.x + d, y1: k.y, x2: k.x + d + 1, y2: k.y };
    if (k.lado === 's') return { lado: 's', x1: k.x + d, y1: k.y + k.h, x2: k.x + d + 1, y2: k.y + k.h };
    if (k.lado === 'o') return { lado: 'o', x1: k.x, y1: k.y + d, x2: k.x, y2: k.y + d + 1 };
    return { lado: 'l', x1: k.x + k.w, y1: k.y + d, x2: k.x + k.w, y2: k.y + d + 1 };
  }
  function casaAberta(a, n) {
    const est = 'comum', def = Estilos.tipos(est).casa;
    let sd = (a.x * 73856093) ^ (a.y * 19349663) ^ (n * 83492791); const rnd = () => { sd = (Math.imul(sd, 1103515245) + 12345) | 0; return ((sd >>> 8) & 0xffff) / 65536; };
    const k = { tipo: 'casa', x: a.x, y: a.y, w: a.w, h: a.h, forma: 'ret', porta: portaDe(a), aberto: true };
    k.janelas = Vila.janelasDe(k, def, rnd); k.moveis = Vila.mobiliar(k, def, rnd);
    return k;
  }
  function paredesNaPrevia(cv) {
    if (!(ed.abertas || []).length || !Pacotes.tem()) return;      // (lote 532) os móveis da casa vêm do gerador
    const g = cv.getContext('2d'), S = PixelMapa.sDe(ed);
    g.save(); g.lineCap = 'square';
    ed.abertas.forEach((a, n) => { for (const w of Estilos.paredesDaCasa(casaAberta(a, n))) { if (w.k === 'door') continue; g.strokeStyle = w.k === 'window' ? '#9fd3e6' : '#f0dcb0'; g.lineWidth = Math.max(2, S * 0.14); g.beginPath(); g.moveTo(w.x1 * S, w.y1 * S); g.lineTo(w.x2 * S, w.y2 * S); g.stroke(); } });
    g.restore();
  }
  function montarAbertas(sc) {
    const c = sc.cell;
    (ed.abertas || []).forEach((a, n) => {
      const k = casaAberta(a, n);
      for (const w of Estilos.paredesDaCasa(k)) Store.add('walls', { id: uid('wl'), k: w.k || 'wall', x1: w.x1 * c, y1: w.y1 * c, x2: w.x2 * c, y2: w.y2 * c, open: false, locked: false });
      const ms = k.moveis.slice().sort((p, q) => (p.id === 'tapete' ? 0 : 1) - (q.id === 'tapete' ? 0 : 1));
      for (const mv of ms) if (Props.P[mv.id]) Store.add('tokens', Props.novo(sc, mv.id, mv.x * c, mv.y * c, mv.s, false));
    });
  }
  // o retângulo que está sendo arrastado (no mapa, por cima)
  function desenhar(ctx, sc) {
    if (ed && sc.id === ed.scId) desenharMira(ctx, sc);
    if (!ed || !ed.ret || sc.id !== ed.scId) return;
    const R = retDe(ed.ret), c = sc.cell;
    ctx.save(); ctx.lineWidth = Math.max(2, c * 0.06); ctx.setLineDash([c * 0.2, c * 0.12]); ctx.strokeStyle = '#ffd35a'; ctx.fillStyle = 'rgba(255,211,90,0.15)';
    ctx.fillRect(R.x * c, R.y * c, R.w * c, R.h * c); ctx.strokeRect(R.x * c, R.y * c, R.w * c, R.h * c);
    ctx.setLineDash([]); ctx.fillStyle = '#ffd35a'; ctx.font = `600 ${Math.round(c * 0.4)}px system-ui`; ctx.fillText(R.w + ' × ' + R.h, R.x * c + 4, R.y * c - 6);
    ctx.restore();
  }
  // (lote 327) o que aparece por cima enquanto pinta: o círculo do pincel ou do spray, a forma e o traço
  function desenharMira(ctx, sc) {
    const c = sc.cell, sub = c / ed.q;
    ctx.save(); ctx.lineWidth = Math.max(1.5, c * 0.04); ctx.strokeStyle = '#ffd35a'; ctx.fillStyle = 'rgba(255,211,90,0.12)';
    if (ed.forma) {
      const [a0, a1] = ed.forma.a, [b0, b1] = ed.forma.b; ctx.setLineDash([c * 0.18, c * 0.1]); ctx.beginPath();
      if (ed.forma.k === 'ret') ctx.rect(Math.min(a0, b0) * sub, Math.min(a1, b1) * sub, (Math.abs(b0 - a0) + 1) * sub, (Math.abs(b1 - a1) + 1) * sub);
      else if (ed.forma.k === 'circ') ctx.arc((a0 + 0.5) * sub, (a1 + 0.5) * sub, Math.max(sub / 2, Math.hypot(b0 - a0, b1 - a1) * sub), 0, Math.PI * 2);
      else { ctx.lineWidth = Math.max(2, ed.tam * sub); ctx.lineCap = 'round'; ctx.moveTo((a0 + 0.5) * sub, (a1 + 0.5) * sub); ctx.lineTo((b0 + 0.5) * sub, (b1 + 0.5) * sub); }
      if (ed.forma.k !== 'linha') ctx.fill(); ctx.stroke();
    } else if (ed.traco0 && ed.traco0.length) {
      const tipo = ed.traco || 'rio'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = LARG[tipo] * c; ctx.strokeStyle = tipo === 'rio' || tipo === 'riacho' ? 'rgba(79,141,179,0.6)' : 'rgba(163,136,93,0.65)';
      ctx.beginPath(); ed.traco0.forEach((p, k) => (k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); if (ed.mira) ctx.lineTo(ed.mira.x, ed.mira.y); ctx.stroke();
    } else if (ed.mira && (ed.ferr === 'spray' || (ed.ferr === 'chao' && ['pincel', 'natural'].includes(ed.modo || 'pincel')))) {
      const R = ed.ferr === 'spray' ? SPRAY_RAIO[ed.sprayTam || 'M'] * c : Math.max(sub / 2, (ed.modo === 'natural' ? Math.max(1.6, ed.tam * 0.75) : ed.tam / 2) * sub);
      ctx.setLineDash([c * 0.12, c * 0.08]); ctx.strokeStyle = ed.sprayTirar && ed.ferr === 'spray' ? '#f0786e' : '#ffd35a';
      ctx.beginPath(); ctx.arc(ed.mira.x, ed.mira.y, R, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
  // ---------------- a faixa de baixo ----------------
  function montarFaixa() {
    if (faixa) faixa.remove();
    const seg = (id, val, ops, fn) => h('div', { class: 'seg pxp-seg', role: 'group' }, ops.map(([v, n]) => h('button', { type: 'button', class: 'seg-b' + (v === val ? ' on' : ''), 'data-v': v, 'aria-pressed': String(v === val), onclick: () => { fn(v); montarFaixa(); } }, n)));
    faixa = h('div', { class: 'pxp lado' + (ed.mini ? ' mini' : ''), role: 'toolbar', 'aria-label': 'Pintar o mapa em pixel' },
      h('div', { class: 'pxp-l pxp-topo' },
        h('b', { class: 'pxp-t', text: 'Pintar o mapa' }),
        h('button', { type: 'button', class: 'btn pxp-mini', title: ed.mini ? 'Mostrar as opções' : 'Esconder as opções (para ver mais do mapa)', onclick: () => { ed.mini = !ed.mini; montarFaixa(); } }, ed.mini ? '▴ Opções' : '▾ Esconder'),
        seg('pxp-f', ed.ferr, [['chao', 'Chão'], ['tracar', 'Rio e estrada'], ['spray', 'Spray'], ['desenhar', 'Desenhar casa'], ['casa', 'Casa pronta'], ['peca', 'Peça'], ['relevo', 'Relevo'], ['girar', 'Girar'], ['apagar', 'Apagar peça']], v => { ed.ferr = v; })),
      ed.ferr === 'relevo' ? h('div', { class: 'pxp-l' }, h('span', { text: 'O quê:' }), seg('pxp-rel', ed.relModo || 'subir', REL_MODOS, v => { ed.relModo = v; }), h('span', { class: 'pxp-dica', text: REL_DICA[ed.relModo || 'subir'] })) : null,
      ed.ferr === 'relevo' ? h('div', { class: 'pxp-l' }, ['escada', 'rampa'].includes(ed.relModo) ? [h('span', { text: 'Degraus:' }), seg('pxp-reldir', ed.relDir || 'h', [['h', 'Sobe para norte/sul'], ['v', 'Sobe para leste/oeste']], v => { ed.relDir = v; })] : null, h('span', { text: 'Tamanho:' }), seg('pxp-reltam', String(ed.tam), [['1', 'Fino'], ['2', 'Médio'], ['4', 'Grosso'], ['8', 'Enorme']], v => { ed.tam = Number(v); }), h('button', { type: 'button', class: 'btn', id: 'pxp-montanha', title: 'Patamares em camadas, valas, picos com neve e escadas sobre o chão de pedra do mapa todo', onclick: montanhaToda }, 'Montanha no mapa todo'), h('button', { type: 'button', class: 'btn', id: 'pxp-semrel', onclick: tirarRelevo }, 'Tirar o relevo')) : null,
      ed.ferr === 'chao' ? h('div', { class: 'pxp-l' }, h('span', { text: 'Como:' }), seg('pxp-modo', ed.modo || 'pincel', [['pincel', 'Pincel'], ['natural', 'Natural'], ['balde', 'Balde'], ['gota', 'Conta-gotas'], ['linha', 'Linha'], ['ret', 'Retângulo'], ['circ', 'Círculo']], v => { ed.modo = v; }),
        h('span', { class: 'pxp-dica', text: { pincel: 'Pinta redondo.', natural: 'A borda sai irregular e se mistura com o chão vizinho.', balde: 'Clique: enche o pedaço do mesmo chão.', gota: 'Clique no mapa para pegar o chão dele.', linha: 'Arraste: uma linha reta.', ret: 'Arraste: um retângulo cheio.', circ: 'Arraste do meio para fora: um círculo cheio.' }[ed.modo || 'pincel'] })) : null,
      ed.ferr === 'tracar' ? h('div', { class: 'pxp-l' }, h('span', { text: 'O quê:' }), seg('pxp-tr', ed.traco || 'rio', TRACOS, v => { ed.traco = v; }), h('span', { class: 'pxp-dica', text: 'Arraste o caminho no mapa. Ao soltar, ele vira rio ou estrada, com a curva alisada. As árvores de cima saem.' })) : null,
      ed.ferr === 'spray' ? h('div', { class: 'pxp-l' }, seg('pxp-sp', ed.spray || 'arvore', SPRAY, v => { ed.spray = v; }),
        h('span', { text: 'Tamanho:' }), seg('pxp-spt', ed.sprayTam || 'M', [['P', 'Pequeno'], ['M', 'Médio'], ['G', 'Grande']], v => { ed.sprayTam = v; }),
        h('span', { text: 'Quanto:' }), seg('pxp-spd', ed.sprayDens || 'media', [['pouca', 'Pouco'], ['media', 'Médio'], ['muita', 'Muito']], v => { ed.sprayDens = v; }),
        seg('pxp-spx', ed.sprayTirar ? '1' : '0', [['0', 'Pôr'], ['1', 'Tirar']], v => { ed.sprayTirar = v === '1'; })) : null,
      ed.ferr === 'chao' ? h('div', { class: 'pxp-l pxp-mats' },
        PixelMapa.MATS.map(([k, n]) => h('button', { type: 'button', class: 'pxp-mat' + (k === ed.mat ? ' on' : ''), 'data-m': k, title: n, onclick: () => { ed.mat = k; montarFaixa(); } }, h('i', { style: { background: COR_MAT[k] } }), n)),
        seg('pxp-tam', String(ed.tam), [['1', 'Fino'], ['2', 'Médio'], ['4', 'Grosso'], ['8', 'Enorme']], v => { ed.tam = Number(v); })) : null,
      ed.ferr === 'desenhar' ? h('div', { class: 'pxp-l' }, h('span', { text: 'Arraste no mapa o tamanho da casa. Por dentro:' }),
        seg('pxp-dentro', ed.dentro || 'fechada', [['fechada', 'Fechada (telhado)'], ['aberta', 'Aberta (paredes e móveis)']], v => { ed.dentro = v; }),
        h('span', { text: 'Porta para:' }), seg('pxp-vir2', ed.virada, [['N', 'Norte'], ['L', 'Leste'], ['S', 'Sul'], ['O', 'Oeste']], v => { ed.virada = v; })) : null,
      ed.ferr === 'desenhar' && (ed.dentro || 'fechada') === 'fechada' ? h('div', { class: 'pxp-l' }, h('span', { text: 'Telhado:' }), seg('pxp-tel2', ed.tel, TELHADOS, v => { ed.tel = v; })) : null,
      ed.ferr === 'casa' ? h('div', { class: 'pxp-l' }, h('span', { text: 'Telhado:' }), seg('pxp-tel', ed.tel, TELHADOS, v => { ed.tel = v; })) : null,
      ed.ferr === 'casa' ? h('div', { class: 'pxp-l' }, h('span', { text: 'Tamanho:' }), seg('pxp-ct', ed.casaTam, [['P', 'Pequena'], ['M', 'Média'], ['G', 'Grande']], v => { ed.casaTam = v; }),
        h('span', { text: 'Porta para:' }), seg('pxp-vir', ed.virada, [['N', 'Norte'], ['L', 'Leste'], ['S', 'Sul'], ['O', 'Oeste']], v => { ed.virada = v; })) : null,
      ed.ferr === 'peca' ? h('div', { class: 'pxp-l' }, seg('pxp-pc', ed.peca, PECAS, v => { ed.peca = v; })) : null,
      // (lote 423) os bichos: a espécie, a pelagem e o Criador de bichos
      ed.ferr === 'peca' && ed.peca === 'bicho' && typeof Bichos !== 'undefined' ? h('div', { class: 'pxp-l' }, h('span', { text: 'Bicho:' }),
        h('select', { class: 'in', id: 'pxp-bicho', onchange: e => { const v = e.target.value; if (v.startsWith('c:')) { ed.bichoFicha = Bichos.criados()[Number(v.slice(2))] || null; } else { ed.bichoFicha = null; ed.bichoEsp = v; } } },
          Bichos.LISTA.map(([k, n]) => h('option', { value: k, text: n, selected: !ed.bichoFicha && (ed.bichoEsp || 'cavalo') === k })).concat(Bichos.criados().map((b, i) => h('option', { value: 'c:' + i, text: '★ ' + (b.n || 'Bicho'), selected: ed.bichoFicha && ed.bichoFicha.n === b.n })))),
        h('span', { text: 'Pelagem:' }), h('select', { class: 'in', id: 'pxp-bcor', onchange: e => { ed.bichoCor = e.target.value === '' ? null : Number(e.target.value); } }, [['', 'Sorteada'], [0, '1'], [1, '2'], [2, '3'], [3, '4'], [4, '5']].map(([k, n]) => h('option', { value: k, text: n, selected: String(ed.bichoCor == null ? '' : ed.bichoCor) === String(k) }))),
        h('button', { type: 'button', class: 'btn', id: 'pxp-criador', onclick: () => Bichos.criador(b => { ed.bichoFicha = b; UI.toast('"' + (b.n || 'Bicho') + '" escolhido. Clique no mapa para pôr.', { key: 'pxbicho' }); }) }, 'Criador de bichos…')) : null,
      ed.ferr === 'girar' ? h('div', { class: 'pxp-l' }, h('span', { text: 'Clique numa casa (gira 90°), num prédio, numa torre quadrada ou numa ponte.' })) : null,
      h('div', { class: 'pxp-l' }, h('span', { text: 'Estação:' }), seg('pxp-est', ed.est, PixelMapa.ESTACAO_NOMES, v => { ed.est = v; ed.mexeu = true; desenharPrevia(); }),
        seg('pxp-noite', ed.noite ? '1' : '0', [['0', 'Dia'], ['1', 'Noite']], v => { ed.noite = v === '1'; ed.mexeu = true; desenharPrevia(); }),
        seg('pxp-muros', ed.muros ? '1' : '0', [['0', 'Sem muros'], ['1', 'Muros de pedra']], v => { ed.muros = v === '1'; ed.mexeu = true; desenharPrevia(); })),
      h('div', { class: 'pxp-l pxp-b' },
        h('button', { type: 'button', class: 'btn', onclick: desfazer, disabled: !ed.hist.length }, 'Desfazer'),
        h('button', { type: 'button', class: 'btn', onclick: () => { if (!ed.mexeu) return fechar(); UI.confirm('Sair sem salvar?', 'O que você pintou agora some.', 'Sair sem salvar').then(ok => { if (ok) fechar(); }); } }, 'Cancelar'),
        h('button', { type: 'button', class: 'btn primary', id: 'pxp-salvar', onclick: salvar }, 'Salvar')));
    // (lote 395) no painel da direita (no lugar de Seleção, Turnos…) enquanto pinta; ao Salvar ou Cancelar, volta o de sempre
    if (typeof UI !== 'undefined' && UI.painelLado) UI.painelLado(faixa); else (document.querySelector('#stage') || document.body).appendChild(faixa);
  }
  // (lote 314) fechar pelo botão da barra: pergunta se tem algo sem salvar
  function sair() { if (!ed) return; if (!ed.mexeu) return fechar(); UI.confirm('Sair sem salvar?', 'O que você pintou agora some.', 'Sair sem salvar').then(ok => { if (ok) fechar(); }); }
  return { abrir, fechar, sair, desenhar, ativo, down, move, up, salvar, _ed: () => ed };
})();
