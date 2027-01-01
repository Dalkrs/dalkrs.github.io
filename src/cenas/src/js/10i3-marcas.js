/* =====================================================================
   (lote 299) O toque de cada magia e de cada ataque no mundo.
   ---------------------------------------------------------------------
   Toda habilidade deixa a marca do elemento dela no chão e mexe no que está em volta:
     Fogo ....... chão queimado (fica); acende tochas e fogueiras; queima barris, caixas e móveis; clareia por 2 rodadas
     Trovão ..... chão rachado (fica); clarão na tela de todos
     Gelo ....... gelo no chão (4 rodadas); a água vira gelo enquanto durar
     Água ....... poça (3 rodadas); apaga o fogo
     Planta ..... raízes e mato (fica)
     Vento ...... folhas e poeira varridas (1 rodada); apaga o fogo
     Luz ........ chão brilhando (2 rodadas); clareia e revela o que está escondido
     Sombras .... mancha escura (3 rodadas)
     Psicológico  névoa rosa (2 rodadas)
     Pedra ...... cratera (fica); quebra portas e janelas; a tela treme
   O golpe de Força sem elemento, em área, abre cratera; o dano de Força ou Híbrido deixa sangue embaixo do alvo.
   No editor de habilidades, o mestre troca o toque (campo mk) ou desliga ('nada'). O ataque com defesa também deixa
   sangue e, se o mestre escolher o elemento da arma, a marca dele.
   Duração: em combate, por rodadas; fora dele, ~12 segundos por rodada. As que ficam saem no "Limpar as marcas".
   ===================================================================== */
const Marcas = (() => {
  const TIPOS = {
    queimado: { n: 'Queimado', dur: 0 }, raio: { n: 'Chão rachado', dur: 0 }, cratera: { n: 'Cratera', dur: 0 },
    sangue: { n: 'Sangue', dur: 0 }, raizes: { n: 'Raízes e mato', dur: 0 }, gelo: { n: 'Gelo', dur: 4 },
    poca: { n: 'Poça', dur: 3 }, vento: { n: 'Folhas e poeira', dur: 1 }, luz: { n: 'Chão brilhando', dur: 2 },
    sombra: { n: 'Sombra', dur: 3 }, psi: { n: 'Névoa rosa', dur: 2 },
    // (lote 434) as das habilidades sem elemento
    corte: { n: 'Cortes no chão', dur: 0 }, explosao: { n: 'Marca de explosão', dur: 0 }, fios: { n: 'Fios', dur: 4 }, esporos: { n: 'Esporos', dur: 3 }, ossos: { n: 'Ossos', dur: 0 },
    engrenagem: { n: 'Engrenagens e óleo', dur: 0 }, circulo: { n: 'Círculo mágico', dur: 2 }, tempo: { n: 'Areia do tempo', dur: 3 },
    erguido: { n: 'Chão rachado para cima', dur: 0 },      // (lote 435) o de quem saiu do chão
    // (lote 385) o que sai de quem se machuca, no lugar do sangue (o resíduo do token: t.res)
    raspao: { n: 'Chão raspado', dur: 0 },      // (lote 441) por onde a coisa arremessada se arrastou
    fenda: { n: 'Fenda no chão', dur: 0 }, veias: { n: 'Veias no chão', dur: 0 }, petalas: { n: 'Pétalas no chão', dur: 0 }, consciencia: { n: 'Chão sem cor', dur: 0 },
    // (lote 531) os líquidos e os elementos que ficam vivos no chão (o pincel: Shift+D)
    acido: { n: 'Ácido', dur: 0 }, lavap: { n: 'Lava', dur: 0 }, fel: { n: 'Veneno', dur: 0 }, iroma: { n: 'Iroma', dur: 0 }, eletrica: { n: 'Corrente elétrica', dur: 0 }, chamas: { n: 'Chamas', dur: 0 }, geada: { n: 'Geada', dur: 0 }, ventania: { n: 'Ventania', dur: 0 }, trevas: { n: 'Trevas', dur: 0 },      // (lote 460)
    lascas: { n: 'Lascas e fios', dur: 0 }, oleo: { n: 'Óleo', dur: 0 }, seiva: { n: 'Seiva', dur: 0 }, po: { n: 'Pó e ossos', dur: 0 }, gosma: { n: 'Gosma', dur: 0 }, ecto: { n: 'Ectoplasma', dur: 3 },
  };
  /* (lote 385) O resíduo de quem se machuca: o sangue (o de sempre), nada, ou um destes. As marionetes deixam Lascas e fios
     (a madeira que lasca, os fios cortados e o pó de serragem). Fica no token (t.res) — a invocação traz da habilidade. */
  const RESIDUOS = TC.ferimentos.LISTA.map(x => [x[0], x[1]]);      // (lote 491) a lista é a mesma da ficha
  const RES_OK = new Set(RESIDUOS.map(x => x[0]));
  const resDe = t => (t && RES_OK.has(t.res) ? t.res : 'sangue');
  const ehResiduo = m => m !== 'nada' && RES_OK.has(m);
  const ORDEM = ['queimado', 'raio', 'gelo', 'poca', 'raizes', 'vento', 'luz', 'sombra', 'psi', 'cratera', 'corte', 'explosao', 'fios', 'esporos', 'ossos', 'engrenagem', 'circulo', 'tempo', 'erguido', 'raspao', 'fenda', 'veias', 'petalas', 'consciencia', 'sangue', 'lascas', 'oleo', 'seiva', 'po', 'gosma', 'ecto'];
  const DO_EL = { FOGO: 'queimado', TROVAO: 'raio', GELO: 'gelo', AGUA: 'poca', PLANTA: 'raizes', VENTO: 'vento', LUZ: 'luz', SOMBRAS: 'sombra', PSI: 'psi', PEDRA: 'cratera' };
  // o que pega fogo (madeira, pano, palha)
  const QUEIMA = new Set(('mesa cadeira cama barril caixote estante feno banco balcao carroca cerca barraca lenha sacos tonel pilhaLenha armario comoda ' +
    'escrivaninha sofa poltrona cortina mesaLonga camaCasal mesaBanquete tapete almofada bancoIgreja beliche catre barricada barrisPolvora palicada ' +
    'ponteTabuas portaoMadeira biomboPano cestoRoupa banquinho estandarte bandeiras cadeirasPlateia sacoDormir carrinho carrinhoMao bancada').split(' '));
  const SEG = 12000;
  const EL_OK = el => typeof el === 'string' && !!DO_EL[el];
  // (lote 309) o sangue só escorre do golpe que tira pelo menos esta parte da Vida máxima (o mestre muda na aba Cena; começa em 15%)
  const limiar = sc => { const v = Number(sc && sc.sangue); return (Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : 15) / 100; };
  const passa = (sc, perda, max) => perda / Math.max(1, max || 10) >= limiar(sc) - 1e-9;
  /* (lote 308, pedido do Dalmo) O sangue de todo golpe: a Vida de um token caiu (por qualquer caminho — o número na barra,
     o Descontar, o ataque, a habilidade), sai sangue embaixo dele, maior quanto maior o golpe. Não sangra: o objeto de
     cenário, e o golpe de uma magia de elemento (ela já deixa a marca dela). Só no aparelho de quem mestra (é ele quem
     grava), juntando os golpes de um mesmo instante numa vez só. */
  const semSangue = new Map(); let filaS = [], tS = 0;
  function sangueDoGolpe(tokId, perda, max) {
    if (App.marcasAuto === false || !isGM() || !(perda > 0) || !passa(Store.scene(), perda, max)) return;
    filaS.push([tokId, perda, max]);
    if (!tS) tS = setTimeout(() => {
      tS = 0; const sc = Store.scene(), l = filaS; filaS = []; if (!sc) return;
      const cell = sc.cell, novas = [];
      for (const [id, pd, mx] of l) {
        const ate = semSangue.get(id); if (ate && ate > Date.now()) continue;      // (a magia de elemento: só a marca dela)
        const t = sc.tokens.find(k => k.id === id); if (!t || t.prop) continue;
        const m = resDe(t); if (m === 'nada') continue;      // (lote 385) o resíduo do token
        const [w, hh] = tokWH(t), cx = t.x + w * cell / 2, cy = t.y + hh * cell / 2, f = Math.min(1, pd / Math.max(1, mx || 10));
        novas.push([m, cx + (Math.random() - 0.5) * cell * 0.3, cy + (Math.random() - 0.5) * cell * 0.3, cell * (0.3 + f * 0.5)]);
        if (f >= 0.3) novas.push([m, cx + (Math.random() - 0.5) * cell, cy + (Math.random() - 0.5) * cell, cell * 0.28]);
      }
      if (novas.length) aplicar(sc, novas, novas.every(x => x[0] === 'sangue') ? 'Sangue do golpe' : 'Resíduo do golpe');
    }, 80);
  }                                              // fora de combate: uma "rodada" de marca
  // (lote 434) sem elemento, a marca vem do que a habilidade é (a mesma conta do editor: TC.habilidades.toqueAuto)
  const toqueDe = (hab, area, sp) => {
    if (!hab || hab.mk === 'nada') return null;
    if (hab.mk && TIPOS[hab.mk]) return hab.mk;
    if (Explosoes.tem(hab.an)) { const k = Explosoes.L[hab.an][2]; return TIPOS[k] ? k : null; }      // (lote 500) a bomba traz a marca dela
    const Hb = window.TC && window.TC.habilidades, a = Hb && Hb.toqueAuto ? Hb.toqueAuto({ el: hab.el, td: hab.td, an: hab.an, sp: Object.assign({}, sp || {}, area && !(sp && (sp.f || sp.m === 'volta')) ? { f: 'circ' } : null) }) : '';
    return a && TIPOS[a] ? a : DO_EL[hab.el] || (hab.td === 'forca' && area ? 'cratera' : null);
  };
  const rodada = sc => (sc.turn && sc.turn.on ? sc.turn.round || 1 : null);
  function nova(sc, m, x, y, r, ex) {
    const d = (TIPOS[m] || {}).dur || 0, rd = rodada(sc);
    return Object.assign({ id: uid('sh'), k: 'marca', m, x: x - r, y: y - r, w: r * 2, h: r * 2, s: '#000000', sw: 0, locked: true, seed: Math.floor(Math.random() * 99999) + 1, nt: Date.now() }, ex || null,
      d ? (rd != null ? { ateR: rd + d } : { ateT: Date.now() + d * SEG }) : null);
  }
  const perto = (t, sc, x, y, r) => { const [w, hh] = tokWH(t), cx = t.x + w * sc.cell / 2, cy = t.y + hh * sc.cell / 2; return Math.hypot(cx - x, cy - y) <= r + Math.min(w, hh) * sc.cell * 0.35; };
  const meioDe = w => [(w.x1 + w.x2) / 2, (w.y1 + w.y2) / 2];
  /* O mundo em volta (dentro de Store.tx). → o que mudou, para o aviso */
  /* (lote 434) O cenário reage. O que muda de verdade fica escrito numa marca 'cenario' ({ arv, ent, vol }), que não some com as
     outras: a árvore queimada ou rachada (arv: [dx, dy, raio, rachada]), o entulho do muro (ent) e, em vol, o que devolver no
     "Restaurar o cenário" (as paredes, os objetos caídos ou queimados, as portas). */
  const LEVE = new Set('banquinho cadeira barril caixote cestoRoupa sacos tonel vaso placa estandarte carrinhoMao feno lenha cone bandeiras balde lampiao cesta livros panela biomboPano sacoDormir'.split(' '));
  /* (lote 437) A forma da área (linha, cone, anel) também vale para o cenário: só reage o que está dentro dela.
     discos: os círculos que cobrem a forma (para abrir os muros) */
  function formaDe(sc, g, x, y) {
    if (!g || !/^(line|cone|anel)$/.test(g.k)) return null;
    const c = sc.cell, ox = x + (g.dx || 0), oy = y + (g.dy || 0), L = (g.r || 1) * c, d = (g.dir || 0) * Math.PI / 180, ux = Math.cos(d), uy = Math.sin(d), W = (g.w || 1) * c / 2, A = (g.ang || 60) * Math.PI / 360, F = L * (g.furo || 0.55), f = c * 0.5, discos = [];
    if (g.k === 'line') for (let k = 0, n = Math.max(1, Math.min(8, Math.round(L / Math.max(c, W * 1.6)))); k < n; k++) { const u = (k + 0.5) / n * L; discos.push([ox + ux * u, oy + uy * u, Math.max(W, c * 0.45)]); }
    if (g.k === 'cone') for (const u of [0.35, 0.72]) discos.push([ox + ux * L * u, oy + uy * L * u, Math.max(c * 0.45, L * u * Math.min(0.6, Math.tan(Math.min(A, 0.7))))]);
    if (g.k === 'anel') for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, m = (L + F) / 2; discos.push([ox + Math.cos(a) * m, oy + Math.sin(a) * m, Math.max(c * 0.45, (L - F) / 2)]); }
    const dentro = (px, py) => { const a = px - ox, b = py - oy, D = Math.hypot(a, b); if (g.k === 'anel') return D <= L + f && D >= F - f * 0.4; const q = a * ux + b * uy, s = Math.abs(b * ux - a * uy); if (g.k === 'line') return q >= -f && q <= L + f && s <= W + f; return D <= L + f && (D < f || s <= Math.max(0, q) * Math.tan(Math.min(A, 1.5)) + f); };
    return { dentro, discos };
  }
  function mundo(sc, m, x, y, r, g, op) {
    const forma = formaDe(sc, g, x, y), dentro = forma ? forma.dentro : () => true, pertoF = (t, ...z) => { if (!perto(t, ...z)) return false; const [w, hh] = tokWH(t); return dentro(t.x + w * sc.cell / 2, t.y + hh * sc.cell / 2); };
    const c = sc.cell, feito = [], P = Props.P, cen = { arv: [], ent: [], vol: { w: [], ids: [], t: [], q: [], d: [], l: [], fx: [] }, rem: [] }, alc = r + c * 0.35;
    const pl = sc.px && typeof PixelMapa !== 'undefined' ? PixelMapa.planoVivo(sc) : null;
    const arvores = rachada => { if (!pl) return; let n = 0; for (const o of pl.o) if (o[0] === 'T' && n < 30) { const ax = o[1] * c, ay = o[2] * c, ar = (o[3] || 0.9) * c; if (Math.hypot(ax - x, ay - y) > alc + ar * 0.55 || !dentro(ax, ay) || MarcasArte.queimada(sc, ax, ay)) continue; cen.arv.push([Math.round(ax - x), Math.round(ay - y), Math.round(ar)].concat(rachada ? [1] : [])); n++; } if (n) feito.push(n + (rachada ? (n === 1 ? ' árvore rachada' : ' árvores rachadas') : n === 1 ? ' árvore queimada' : ' árvores queimadas')); };
    const fim = () => {
      if (cen.arv.length || cen.ent.length || cen.rem.length || Object.values(cen.vol).some(l => l.length)) { const o = { id: uid('sh'), k: 'marca', m: 'cenario', x: Math.round(x - c / 2), y: Math.round(y - c / 2), w: c, h: c, s: '#000000', sw: 0, locked: true, seed: Math.floor(Math.random() * 99999) + 1, nt: Date.now(), vol: cen.vol }; if (cen.arv.length) o.arv = cen.arv; if (cen.ent.length) o.ent = cen.ent; if (cen.rem.length) o.rem = cen.rem; Store.add('shapes', o); }
      return feito;
    };
    const comLuz = (nome, cor, bright, dim, dur) => { const rd = rodada(sc); Store.add('lights', Object.assign({ id: uid('lz'), name: nome, x, y, bright, dim, c: cor, on: true, fl: true, marca: true }, rd != null ? { ateR: rd + dur } : { ateT: Date.now() + dur * SEG })); };
    // (lote 497) o golpe pesado e a explosão derrubam a parede das ruínas
    if ((m === 'cratera' || m === 'explosao') && pl) { const n = RuinaJogo.derruba(sc, pl, forma ? forma.discos : [[x, y, r]], cen); if (n) feito.push(n === 1 ? 'parede da ruína derrubada' : n + ' trechos de parede da ruína derrubados'); }
    if (m === 'queimado') {
      let ac = 0, qm = 0;
      for (const t of sc.tokens) if (t.prop && pertoF(t, sc, x, y, r)) {
        const def = P[t.prop] || {};
        if (def.fogo && t.light && t.light.on === false) { cen.vol.l.push([t.id, false]); Store.upd('tokens', t.id, { light: Object.assign({}, t.light, { on: true }) }); ac++; }
        else if (QUEIMA.has(t.prop) && !t.queimado) { Store.upd('tokens', t.id, { queimado: true }); cen.vol.q.push(t.id); qm++; }
      }
      arvores(false);
      comLuz('Fogo da magia', '#ff9a40', Math.max(1, r / c), r / c + 2, 2);
      if (ac) feito.push(ac + (ac === 1 ? ' fogo aceso' : ' fogos acesos'));
      if (qm) feito.push(qm + (qm === 1 ? ' objeto queimado' : ' objetos queimados'));
    } else if (m === 'poca' || m === 'vento') {
      let ap = 0;
      for (const t of sc.tokens) if (t.prop && pertoF(t, sc, x, y, r) && (P[t.prop] || {}).fogo && t.light && t.light.on !== false) { cen.vol.l.push([t.id, true]); Store.upd('tokens', t.id, { light: Object.assign({}, t.light, { on: false }) }); ap++; }
      for (const e of sc.effects.slice()) if (/fogo|chama|incend|brasa/i.test(e.fx || '') && Math.hypot(e.x - x, e.y - y) <= r + (e.r || 1) * c * 0.5) { cen.vol.fx.push(JSON.parse(JSON.stringify(e))); Store.del('effects', e.id); ap++; }
      if (ap) feito.push(ap + (ap === 1 ? ' fogo apagado' : ' fogos apagados'));
      if (m === 'vento') {      // os objetos leves tombam e rolam para longe do vento
        let n = 0;
        for (const t of sc.tokens) if (t.prop && LEVE.has(t.prop) && !t.locked && !t.armd && pertoF(t, sc, x, y, r) && n < 20) {
          const [w, hh] = tokWH(t), tx = t.x + w * c / 2, ty = t.y + hh * c / 2, a = Math.hypot(tx - x, ty - y) > 4 ? Math.atan2(ty - y, tx - x) : 0.7, nx = tx + Math.cos(a) * c * 0.6, ny = ty + Math.sin(a) * c * 0.6, bate = nx < c / 2 || ny < c / 2 || nx > sc.cols * c - c / 2 || ny > sc.rows * c - c / 2 || Walls.blocksMove(sc, tx, ty, nx, ny);
          cen.vol.t.push([t.id, t.x, t.y, t.rot || 0]); Store.upd('tokens', t.id, Object.assign({ rot: Math.round(((t.rot || 0) + 70 + (n * 37) % 50) % 360) }, bate ? null : { x: Math.round(t.x + Math.cos(a) * c * 0.6), y: Math.round(t.y + Math.sin(a) * c * 0.6) })); n++;
        }
        if (n) feito.push(n + (n === 1 ? ' objeto derrubado' : ' objetos derrubados'));
      }
    } else if (m === 'raio') {
      arvores(true);
    } else if (m === 'cratera') {
      let q = 0;
      for (const w of sc.walls) if ((w.k === 'door' || w.k === 'window') && !w.inv) { const [mx, my] = meioDe(w); if (Math.hypot(mx - x, my - y) <= r + c * 0.5 && dentro(mx, my) && !(w.open && w.quebrada)) { cen.vol.d.push([w.id, !!w.open, !!w.locked]); Store.upd('walls', w.id, { open: true, locked: false, quebrada: true }); q++; } }
      if (forma) { const ant = feito.length; for (const [px, py, pr] of forma.discos) quebraMuros(sc, px, py, pr, pl, cen, feito, x, y); if (feito.length > ant + 1) feito.splice(ant, feito.length - ant, 'muros ou cercas quebrados'); }
      else quebraMuros(sc, x, y, r, pl, cen, feito, x, y);
      if (q) feito.push(q + (q === 1 ? ' porta quebrada' : ' portas quebradas'));
    } else if (m === 'luz') {
      let rv = 0;
      if (!(op && op.semRevelar)) for (const t of sc.tokens) if (t.hidden && pertoF(t, sc, x, y, r) && !(t.owner && t.owner !== '*')) { Store.upd('tokens', t.id, { hidden: false }); rv++; }
      comLuz('Luz da magia', '#fff2c4', Math.max(1, r / c), r / c + 3, 2);
      if (rv) feito.push(rv + (rv === 1 ? ' coisa revelada' : ' coisas reveladas'));
    }
    return fim();
  }
  /* (lote 434) A pedra (ou o golpe pesado em área) abre um buraco no muro e na cerca do mapa. Só nos muros e cercas soltos:
     a parede de casa e a da masmorra ficam (elas seguram o telhado e os cômodos). */
  function quebraMuros(sc, x, y, r, pl, cen, feito, mx, my) {      // mx, my: o meio da marca (os trechos são contados dali)
    const c = sc.cell; if (!pl || sc.px.muros || pl.muros) return;
    const R = r + c * 0.15, corta = (x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, A = dx * dx + dy * dy, B = 2 * ((x1 - x) * dx + (y1 - y) * dy), D = B * B - 4 * A * ((x1 - x) ** 2 + (y1 - y) ** 2 - R * R); if (A < 1 || D <= 0) return null; const s = Math.sqrt(D), a = Math.max(0, (-B - s) / (2 * A)), b = Math.min(1, (-B + s) / (2 * A)); return b - a > 0.001 ? [a, b] : null; };
    let n = 0; const linhas = [];
    for (const o of pl.o) if ((o[0] === 'M' || o[0] === 'x') && n < 12) { const L = [o[1] * c, o[2] * c, o[3] * c, o[4] * c], k = corta(...L); if (!k) continue; const p = u => [L[0] + (L[2] - L[0]) * u, L[1] + (L[3] - L[1]) * u], a = p(k[0]), b = p(k[1]); if (Math.hypot(a[0] - b[0], a[1] - b[1]) < c * 0.25) continue; cen.ent.push([Math.round(a[0] - mx), Math.round(a[1] - my), Math.round(b[0] - mx), Math.round(b[1] - my), +(o[5] > 0 && o[5] < 1.5 ? o[5] : o[0] === 'x' ? 0.25 : 0.5)]); linhas.push(L); n++; }
    if (!n) return;
    const naLinha = (w, L) => { const dx = L[2] - L[0], dy = L[3] - L[1], l = Math.hypot(dx, dy) || 1; return [[w.x1, w.y1], [w.x2, w.y2]].every(p => Math.abs((p[0] - L[0]) * dy - (p[1] - L[1]) * dx) / l < c * 0.35 && ((p[0] - L[0]) * dx + (p[1] - L[1]) * dy) / l > -c * 0.4 && ((p[0] - L[0]) * dx + (p[1] - L[1]) * dy) / l < l + c * 0.4); };
    for (const w of sc.walls.slice()) {
      if (w.k === 'door' || w.k === 'window' || w.inv || !linhas.some(L => naLinha(w, L))) continue; const k = corta(w.x1, w.y1, w.x2, w.y2); if (!k) continue;
      if (cen.vol.ids.includes(w.id)) cen.vol.ids.splice(cen.vol.ids.indexOf(w.id), 1); else cen.vol.w.push(JSON.parse(JSON.stringify(w))); Store.del('walls', w.id);
      const p = u => [w.x1 + (w.x2 - w.x1) * u, w.y1 + (w.y2 - w.y1) * u], L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1);
      for (const [a, b] of [[0, k[0]], [k[1], 1]]) if ((b - a) * L > c * 0.15) { const A = p(a), B = p(b), nw = Object.assign(JSON.parse(JSON.stringify(w)), { id: uid('w'), x1: A[0], y1: A[1], x2: B[0], y2: B[1] }); Store.add('walls', nw); cen.vol.ids.push(nw.id); }
    }
    feito.push(n === 1 ? 'muro ou cerca quebrada' : n + ' trechos de muro ou cerca quebrados');
  }
  /* (lote 441) A marca do que mudou, para o Restaurar: rem (as peças que saíram do mapa), ent (o entulho), vol. Dentro de um Store.tx. */
  function registrar(sc, x, y, o) { const c = sc.cell, s = Object.assign({ id: uid('sh'), k: 'marca', m: 'cenario', x: Math.round(x - c / 2), y: Math.round(y - c / 2), w: c, h: c, s: '#000000', sw: 0, locked: true, seed: Math.floor(Math.random() * 99999) + 1, nt: Date.now() }, o, { vol: Object.assign({ w: [], ids: [], t: [], q: [], d: [] }, o.vol) }); Store.add('shapes', s); return s; }
  /* o mestre desfaz tudo o que a luta fez no cenário (a mais nova primeiro) → quantas coisas voltaram. (lote 459) Tudo mesmo: além
     do que quebrou, as marcas do chão (cratera, risco, sangue…), as luzes delas, os fogos apagados e o golpe especial que ainda
     está no mapa (o domínio, a sombra do céu). Os personagens ficam onde estão. */
  const mudou = sc => (sc ? sc.shapes.filter(s => s.k === 'marca').length + sc.lights.filter(l => l.marca).length + (sc.doms ? sc.doms.length : 0) + (sc.quedas ? sc.quedas.length : 0) + (sc.por ? sc.por.filter(p => !p.ci).length : 0) + (sc.gps ? sc.gps.length : 0) + (sc.bbs ? sc.bbs.length : 0) + (sc.bmd ? sc.bmd.length : 0) + (sc.dsb ? sc.dsb.filter(v => v.q.some(q => q.e) || (v.tor && v.tor.e)).length : 0) + (sc.tors ? sc.tors.length : 0) : 0);
  function restaurar(sc) {
    const l = sc.shapes.filter(s => s.k === 'marca' && s.m === 'cenario'), tudo = mudou(sc); if (!tudo) return 0;
    Store.tx('Restaurar o cenário', () => {
      for (const g of sc.gps || []) if (g.k === 'correntes' && g.p) { const b = Store.get('tokens', g.b); if (b) Store.upd('tokens', b.id, { conds: b.conds.filter(q => q !== 'preso') }); }
      for (const v of (sc.dsb || []).slice()) Ruir.inteiro(v.id);
      if (sc.gps || sc.bbs || sc.bmd || sc.tors || sc.doms || sc.quedas || (sc.por && sc.por.some(p => !p.ci))) Store.scn({ gps: null, bbs: null, bmd: null, tors: null, doms: null, quedas: null, por: sc.por ? Portais.limpa(sc.por.filter(p => p.ci)) : null });
      limpar(sc);
      for (const s of l.reverse()) {
      const v = s.vol || {};
      for (const id of v.ids || []) if (Store.get('walls', id)) Store.del('walls', id);
      for (const w of v.w || []) if (!Store.get('walls', w.id)) Store.add('walls', w);
      for (const [id, open, locked] of v.d || []) if (Store.get('walls', id)) Store.upd('walls', id, { open, locked, quebrada: undefined });
      for (const [id, x, y, rot] of v.t || []) if (Store.get('tokens', id)) Store.upd('tokens', id, { x, y, rot });
      for (const id of v.q || []) if (Store.get('tokens', id)) Store.upd('tokens', id, { queimado: undefined });
      // (lote 441) o que caiu do nada (ou veio do mapa) sai; o objeto arremessado volta a ser o que era
      for (const id of v.n || []) if (Store.get('tokens', id)) Store.del('tokens', id);
      for (const t of v.tk || []) if (!Store.get('tokens', t.id)) Store.add('tokens', t);      // (lote 509) o que o golpe destruiu
      for (const [id, p] of v.p || []) if (Store.get('tokens', id)) Store.upd('tokens', id, Object.assign({}, p, { vo: undefined }));
      for (const [id, on] of v.l || []) { const t = Store.get('tokens', id); if (t && t.light) Store.upd('tokens', id, { light: Object.assign({}, t.light, { on }) }); }
      for (const e of v.fx || []) if (!Store.get('effects', e.id)) Store.add('effects', e);
      Store.del('shapes', s.id);
    } });
    return tudo;
  }
  // (o gelo de antes do lote 434 trocava a água do mapa: a marca antiga ainda devolve)
  function degelar(sc, s) {
    if (!Array.isArray(s.agua) || !sc.px || !PixelMapa.valido(sc.px)) return;
    const d = PixelMapa.decodar(sc.px), A = 'a'.charCodeAt(0), N = 'I'.charCodeAt(0);
    for (const k of s.agua) if (d[k] === N) d[k] = A;
    Store.scn({ px: Object.assign({}, sc.px, { c: PixelMapa.encodar(d) }) });
  }
  // o clarão e o tremor: na tela de quem está aqui e, pelo mestre, na dos jogadores
  function tela(k) { App.tela = { k, t0: performance.now() }; Render.request(); }
  /* A habilidade usada (pl: o plano da HabAcao). */
  const RASTRO = new Set(['queimado', 'gelo', 'poca', 'raizes', 'luz', 'sombra', 'psi', 'explosao', 'esporos']), VOA = /^(tiro|flecha|faca|bola|pedra|raio|lanca|caveira|feixe|agulhas)$/;
  function daHab(sc, pl, esc) {
    if (App.marcasAuto === false) return;
    const hab = pl.hab || {}, a = pl.area, cell = sc.cell, novas = [];
    if (hab.mk === 'nada') return;
    const m = toqueDe(hab, !!a, pl.sp), pr = window.TC && window.TC.habilidades, an = hab.an || (pr && pr.animAuto ? pr.animAuto({ sp: pl.sp }) : ''), de = sc.tokens.find(t => t.id === pl.de);
    const cor = m === 'circulo' && /^#[0-9a-f]{6}$/i.test(hab.cor || '') ? { c: hab.cor } : null;
    // (lote 434) o tiro marca o caminho, de perto de quem usou até onde caiu
    const rastro = (x, y) => { if (!de || !RASTRO.has(m) || !VOA.test(an)) return null; const [ox, oy] = tokC(de, sc), L = Math.hypot(ox - x, oy - y), k = L > cell * 2.2 ? (L - cell * 1.1) / L : 0; return k ? { tr: [Math.round((ox - x) * k), Math.round((oy - y) * k)] } : null; };
    if (!hab.mk && pl.sp && (ChaoAberto.obraDe(pl.sp) || (pl.sp.inv && !pl.sp.inv.clone))) { /* (lote 435) a construção e a invocação abrem o chão sozinhas */ }
    else if (m && a) {      // na área: a marca tem a forma e o tamanho dela
      if (!pl.marcou) { pl.marcou = true; const r = Math.max(0.5, Math.min(10, Number(a.r) || 1)) * cell, g = a.k && a.k !== 'circ' ? { k: a.k, r: a.r, dir: a.dir || 0, ang: a.ang || 60, w: a.w || 1, rw: a.rw, rh: a.rh, fs: a.fs, furo: a.furo } : null;
        let cx = a.x, cy = a.y; if (g && (a.k === 'cone' || a.k === 'line')) { const d = (a.dir || 0) * Math.PI / 180; cx += Math.cos(d) * r / 2; cy += Math.sin(d) * r / 2; g.dx = Math.round(a.x - cx); g.dy = Math.round(a.y - cy); }
        novas.push([m, cx, cy, r, Object.assign({}, g ? { g } : null, cor, a.k === 'circ' && pl.sp && pl.sp.m === 'ponto' ? rastro(a.x, a.y) : null)]); }
    } else if (m) {      // num alvo só: um quadrado (na grama, o fogo ainda se espalha um pouco); na corrente, um em cada alvo
      const vez = pl.marcados = pl.marcados || new Set(), lugares = pl.sp && pl.sp.cad && (pl.alvos || []).length ? pl.alvos.filter(id => { const e = esc && esc.alvos && esc.alvos[id]; return !esc || (e && e.on); }).map(id => [id, sc.tokens.find(t => t.id === id)]).filter(z => z[1]).map(([id, t]) => [id].concat(tokC(t, sc))) : Number.isFinite(pl.x) && Number.isFinite(pl.y) ? [['x', pl.x, pl.y]] : [];
      for (const [id, x, y] of lugares) { if (vez.has(id)) continue; vez.add(id); novas.push([m, x, y, cell * 0.55, Object.assign({}, cor, id === 'x' || id === pl.alvos[0] ? rastro(x, y) : null)]); }
    }
    // (lote 308) o sangue agora sai sozinho de toda Vida que cai (sangueDoGolpe); a magia de elemento não sangra
    if (EL_OK(hab.el)) for (const id of pl.alvos || []) semSangue.set(id, Date.now() + 2500);
    aplicar(sc, novas, 'Marcas: ' + (hab.nome || 'habilidade'), pl.op);
  }
  /* O ataque com defesa: sangue em quem tomou dano e, com o elemento escolhido, a marca dele (pequena, no alvo). */
  function doAtaque(sc, toks, el) {
    if (App.marcasAuto === false) return;
    const cell = sc.cell, novas = [], m = DO_EL[el] || null;
    for (const t of toks) { const [w, hh] = tokWH(t), cx = t.x + w * cell / 2, cy = t.y + hh * cell / 2; if (m) { novas.push([m, cx, cy, cell * 0.8]); semSangue.set(t.id, Date.now() + 2500); } }      // (o sangue: sangueDoGolpe)
    aplicar(sc, novas, 'Marcas do ataque');
  }
  function aplicar(sc, novas, rotulo, op) {
    if (!novas.length) return;
    let feito = [], te = null;
    Store.tx(rotulo, () => {
      for (const [m, x, y, r, ex] of novas.slice(0, 14)) {
        const s = nova(sc, m, x, y, r, ex);      // (lote 434) o gelo congela a água em volta no desenho dele (sem regravar o mapa)
        Store.add('shapes', s);
        if (!(op && op.soDesenho)) feito = feito.concat(mundo(sc, m, x, y, r, ex && ex.g, op));      // (lote 509) soDesenho: marca o chão e não quebra nada
        if (m === 'raio') te = 'clarao'; else if (m === 'cratera' && !te) te = 'treme';
      }
    });
    if (te) { tela(te); if (isGM() && typeof Nuvem !== 'undefined' && Nuvem.fxTela) Nuvem.fxTela(te); }
    if (feito.length) UI.toast(feito.join(' · ') + '.', { key: 'marcas', action: 'Desfazer', run: Tools.undo });
  }
  /* O tempo passa (o mestre): as marcas e as luzes que acabaram saem; o gelo devolve a água. */
  function passar(sc) {
    sc = sc || Store.scene();
    if (!sc || !isGM()) return 0;
    const rd = rodada(sc), agora = Date.now();
    const acabou = o => (o.ateR != null && (rd == null || rd >= o.ateR)) || (o.ateT != null && agora >= o.ateT);
    // (a feita em combate sai quando o combate acaba; a de fora de combate, pelo relógio)
    const sh = sc.shapes.filter(s => s.k === 'marca' && acabou(s)), lz = sc.lights.filter(l => l.marca && acabou(l));
    if (!sh.length && !lz.length) return 0;
    Store.tx('As marcas passam', () => { for (const s of sh) { if (s.m === 'gelo') degelar(sc, s); Store.del('shapes', s.id); } for (const l of lz) Store.del('lights', l.id); });
    return sh.length + lz.length;
  }
  // quanto da marca ainda resta (0..1), para ela ir sumindo
  function resta(s) {
    const sc = Store.scene(); if (!sc) return 1;
    const d = (TIPOS[s.m] || {}).dur || (s.ateR != null || s.ateT != null ? 2 : 0); if (!d) return 1;
    if (s.ateR != null) { const rd = rodada(sc); return rd == null ? 1 : Math.max(0.25, Math.min(1, (s.ateR - rd) / d)); }
    if (s.ateT != null) return Math.max(0.25, Math.min(1, (s.ateT - horaMesa()) / (d * SEG)));
    return 1;
  }
  function limpar(sc, so) {
    // (lote 316) so === 'sangue': só o sangue (e o que o sangue deixa: nada de luz)
    const sh = sc.shapes.filter(s => s.k === 'marca' && s.m !== 'cenario' && s.m !== 'lajes' && (!so || s.m === so || (so === 'sangue' && ehResiduo(s.m)))), lz = so ? [] : sc.lights.filter(l => l.marca);      // (lote 385: o "sangue" leva os resíduos junto)
    Store.tx('Limpar as marcas', () => { for (const s of sh) { if (s.m === 'gelo') degelar(sc, s); Store.del('shapes', s.id); } for (const l of lz) Store.del('lights', l.id); });
    return sh.length;
  }
  // a marca à mão (o mestre, pelo botão direito)
  function aMao(sc, m, x, y) { aplicar(sc, [[m, x, y, sc.cell * (m === 'sangue' ? 0.5 : ehResiduo(m) ? 0.7 : 1.2)]], 'Marca no chão'); }
  // fora de combate, o relógio: a cada 3 s, o mestre tira o que acabou
  setInterval(() => { try { const sc = Store.scene(); if (sc && isGM() && sc.shapes.some(s => s.k === 'marca' && (s.ateT != null || s.ateR != null))) passar(sc); } catch (e) { /* segue */ } }, 3000);
  /* (lote 309) No aparelho do jogador: o golpe no token aparece na hora (o sangue local, só deste aparelho), enquanto o
     pedido vai para o mestre, que grava o sangue de verdade quando receber (na hora, se estiver com a mesa aberta; depois,
     quando abrir). O local some quando o de verdade chega perto dele, ou em 2 minutos. */
  const locais0 = [];
  function sangueLocal(tokId, perda, max) {
    if (App.marcasAuto === false || isGM() || !(perda > 0)) return;
    const sc = Store.scene(), t = sc && sc.tokens.find(k => k.id === tokId); if (!t || t.prop || !passa(sc, perda, max) || resDe(t) === 'nada') return;
    const cell = sc.cell, [w, hh] = tokWH(t), f = Math.min(1, perda / Math.max(1, max || 10)), r = cell * (0.3 + f * 0.5);
    locais0.push({ cena: sc.id, t0: Date.now(), ja: new Set(sc.shapes.filter(s => s.k === 'marca' && ehResiduo(s.m)).map(s => s.id)), s: { id: 'loc' + Math.random(), k: 'marca', m: resDe(t), x: t.x + w * cell / 2 - r, y: t.y + hh * cell / 2 - r, w: r * 2, h: r * 2, seed: Math.floor(Math.random() * 99999) + 1 } });
    if (locais0.length > 40) locais0.shift();
    Render.request();
  }
  function locais(sc) {
    if (!locais0.length || !sc) return [];
    const agora = Date.now(), reais = sc.shapes.filter(s => s.k === 'marca' && ehResiduo(s.m));
    for (let i = locais0.length - 1; i >= 0; i--) {
      const l = locais0[i], cx = l.s.x + l.s.w / 2, cy = l.s.y + l.s.h / 2;
      if (agora - l.t0 > 120000 || (l.cena === sc.id && reais.some(s => !l.ja.has(s.id) && Math.hypot(s.x + s.w / 2 - cx, s.y + s.h / 2 - cy) < sc.cell * 1.2))) locais0.splice(i, 1);
    }
    return locais0.filter(l => l.cena === sc.id).map(l => l.s);
  }
  // (lote 309) o golpe que chegou ao mestre numa cena que não é a aberta: o sangue vai direto para aquela cena
  function sangueEm(sceneId, tokId, perda, max) {
    if (App.marcasAuto === false || !isGM() || !(perda > 0)) return;
    const sc = Store.S.scenes[sceneId], t = sc && sc.tokens.find(k => k.id === tokId); if (!t || t.prop || !passa(sc, perda, max) || resDe(t) === 'nada') return;
    const cell = sc.cell, [w, hh] = tokWH(t), f = Math.min(1, perda / Math.max(1, max || 10)), r = cell * (0.3 + f * 0.5);
    Store.remoteIn(sceneId, [{ t: 'add', c: 'shapes', v: { id: uid('sh'), k: 'marca', m: resDe(t), x: t.x + w * cell / 2 - r, y: t.y + hh * cell / 2 - r, w: r * 2, h: r * 2, s: '#000000', sw: 0, locked: true, seed: Math.floor(Math.random() * 99999) + 1 } }]);
    if (typeof Persist !== 'undefined') try { Persist.scene(sceneId); } catch (e) { /* segue */ }
  }
  return { LEVE, RESIDUOS, RES_OK, resDe, ehResiduo, sangueDoGolpe, sangueLocal, locais, sangueEm, TIPOS, ORDEM, DO_EL, QUEIMA, toqueDe, daHab, registrar, mudou, restaurar, aplicar, doAtaque, aMao, passar, resta, limpar, tela, mundo };
})();
