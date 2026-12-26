/* ---------------------------------------------------------------
   10i9m. O MUNDO ESPIRITUAL (lote 475). Pedido do Dalmo para os Kitsunes e os Mushishis: um estalar de dedos e, em volta de quem usa, o
   mundo aparece com as cores invertidas. Quem entrou fica com as cores certas; o resto vira o avesso.
   · É uma zona comum (e.fx 'espiritual'), presa em quem usou: anda com ele. Pelo Shift+S ("Mundo espiritual") ou por uma habilidade; feito
     de novo, ele volta. Também está na lista de zonas, para pôr em qualquer lugar.
   · O avesso é pintado na tela já pronta, antes da névoa (08): o que o jogador não vê continua escondido.
   --------------------------------------------------------------- */
const Espiritual = (() => {
  const { h1, quad, disco, anel, risco, poli } = PortalKit, sen = Math.sin, cos = Math.cos, FXK = 'espiritual';
  FX.P[FXK] = { n: 'Mundo espiritual', tint: '#8fd8ff', edge: '#d8f4ff', base: 0, glow: true, g: 'mente', regra: 'as cores se invertem: quem abriu está no mundo espiritual', draw() { /* o desenho é o de baixo */ } }; FX.ORDER.push(FXK);
  const T = id => (id ? Store.get('tokens', id) : null), nasceu = new Map(), fecha = []; let cena = null;
  const doDono = id => Store.scene().effects.filter(e => e.fx === FXK && e.token === id);
  function abrir(id, r) {
    const t = T(id); if (!t || !isGM()) return; const ja = doDono(id); if (ja.length) { Store.tx('Voltar do mundo espiritual', () => ja.forEach(e => Store.del('effects', e.id))); return; }
    Store.tx('Mundo espiritual', () => Store.add('effects', { id: uid('fx'), fx: FXK, k: 'circ', x: 0, y: 0, r: clamp(Number(r) || 4, 1, 14), w: 1, rw: 3, rh: 2, ang: 60, dir: 0, pow: 0.9, token: id, gm: false, by: null, seed: Math.floor(Math.random() * 99998) + 1, dur: 0, dur0: 0, at: null, apply: null }));
  }
  // (lote 478) voltar é de graça e na hora: o mestre tira a zona; o jogador avisa o aparelho do mestre (pedidoDe confere o dono)
  function voltar(id) { if (!doDono(id).length) return false; if (isGM()) abrir(id); else if (!(Nuvem.pedirArr && Nuvem.pedirArr({ t: 'gol', g: 'espirito', de: id, b: '', al: '' }))) UI.toast('A mesa precisa estar no ar.', { key: 'hab-ped' }); return true; }
  const vis = (e, sc) => { if (e.fx !== FXK || (e.gm && !isGM())) return false; const t = e.token && T(e.token); return !t || tokShown(t, sc); };
  // as que estão na tela agora: [efeito, geometria, abertura 0 a 1, idade em ms]
  function lista(sc) {
    const n = performance.now(), nova = sc.id !== cena; if (nova) { cena = sc.id; nasceu.clear(); fecha.length = 0; } const l = [], on = new Set();
    for (const e of sc.effects) { if (e.fx !== FXK) continue; on.add(e.id); if (!vis(e, sc)) continue; const g = FX.geom(e, sc); let q = nasceu.get(e.id); if (!q) nasceu.set(e.id, q = { t0: nova || !App.anim ? -1e6 : n }); q.g = { x: g.x, y: g.y, R: g.R }; q.e = e; const id = n - q.t0; if (!q.som && id > 170 && id < 2000) { q.som = 1; try { Som.momento('estalo'); } catch (x) { /* sem som */ } } l.push([e, q.g, id < 260 ? 0 : Math.min(1, (id - 260) / 620), id]); }
    for (const [k, q] of nasceu) if (!on.has(k)) { nasceu.delete(k); if (q.g && App.anim) fecha.push({ t0: n, g: q.g, e: q.e }); }
    for (let i = fecha.length - 1; i >= 0; i--) { const u = (n - fecha[i].t0) / 520; if (u >= 1) fecha.splice(i, 1); else l.push([fecha[i].e, fecha[i].g, 1 - u, -1]); } return l;
  }
  const tem = sc => fecha.length > 0 || nasceu.size > 0 || sc.effects.some(e => e.fx === FXK);
  // a beira ondula como água; em degraus, para combinar com o pixel
  function volta(g, c, u, t) { const f = 1 - Math.pow(1 - u, 3), p = c / 8, l = []; for (let i = 0; i < 120; i++) { const a = i / 120 * TAU, r = g.R * f * (1 + 0.025 * sen(a * 7 + t * 1.6) + 0.02 * sen(a * 11 - t * 2.3)); l.push([Math.round((g.x + cos(a) * r) / p) * p, Math.round((g.y + sen(a) * r) / p) * p]); } return l; }
  function desenhar(ctx, sc, o) {      // { layer, emPixel, corpo, topo, px }
    if (sc.id !== cena && !sc.effects.some(e => e.fx === FXK)) { cena = sc.id; nasceu.clear(); fecha.length = 0; }
    if (!tem(sc)) return; const c = sc.cell, t = App.anim ? performance.now() / 1000 : 1.4, ls = lista(sc); if (!ls.length) return;
    for (const [, g, u] of ls) {
      if (u <= 0) continue; const l = volta(g, c, u, t), cam = () => { ctx.beginPath(); l.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.closePath(); };
      ctx.save(); cam(); ctx.clip(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'difference'; ctx.fillStyle = '#ffffff'; ctx.fillRect(g.x - g.R * 1.2, g.y - g.R * 1.2, g.R * 2.4, g.R * 2.4); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#d4dcff'; ctx.fillRect(g.x - g.R * 1.2, g.y - g.R * 1.2, g.R * 2.4, g.R * 2.4); ctx.restore();
    }
    // quem entrou no mundo espiritual fica com as cores dele
    const eu = ls.filter(q => q[2] > 0 && q[0].token).map(q => T(q[0].token)).filter(k => k && tokShown(k, sc)); if (eu.length) o.layer(x => { for (const k of eu) { o.corpo(x, k); o.topo(x, k); } });
    o.emPixel(x => { for (const [e, g, u, id] of ls) enfeite(x, e, g, c, u, id, t); });
  }
  function enfeite(x, e, g, c, u, id, t) {
    if (u > 0) { const l = volta(g, c, u, t); for (const [w, co] of [[0.2, '#0a1840'], [0.09, '#e8fbff']]) { x.globalAlpha = 1; x.strokeStyle = co; x.lineWidth = c * w; x.beginPath(); l.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); x.stroke(); } }
    if (id >= 0 && id < 2100) estalo(x, e, g, c, id);
  }
  // o estalar: a mão em cima da cabeça, os dedos batem, a onda sai
  const MAO = [['...##....', '..#oo#...', '..#oo#.#.', '..#oo##o#', '..#ooooo#', '.##oooo#.', '#oooooo#.', '#ooooo#..', '.#####...'], ['.........', '.........', '.####..#.', '#oooo##o#', '#oooooo#.', '.##oooo#.', '#oooooo#.', '#ooooo#..', '.#####...']];
  function estalo(x, e, g, c, id) { const k = e.token && T(e.token), s = (k ? k.size || 1 : 1) * c, X = g.x, Y = g.y - s * 0.5 - c * 0.75, p = c / 11, m = MAO[id < 230 ? 0 : 1], some = id > 700 ? (id - 700) / 200 : 0; if (some < 1) for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const h2 = m[j][i]; if (h2 === '.' || h1(i, j) < some) continue; x.globalAlpha = 1; x.fillStyle = h2 === '#' ? '#0a1840' : '#fff0dc'; x.fillRect(X + (i - 4.5) * p, Y + (j - 4.5) * p, p + 0.4, p + 0.4); }
    if (id > 210) { const u = (id - 210) / 690, bx = X + p * 1.5, by = Y - p * 2; if (u < 0.5) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2, d = c * (0.25 + u * 1.5); risco(x, bx + cos(a) * d, by + sen(a) * d, bx + cos(a) * d * 1.45, by + sen(a) * d * 1.45, c * 0.12 * (1 - u), i % 2 ? '#7affd8' : '#ffffff'); } } for (let i = 0; i < 5; i++) { const z = (id - 210 - i * 290) / 620; if (z > 0 && z < 1) anel(x, g.x, g.y, g.R * z * (1.15 - i * 0.05), c * 0.18 * (1 - z) * (1 - i * 0.15), i % 2 ? '#3aa8ff' : '#ffffff', 1); } }
  return { FXK, abrir, voltar, doDono, lista, tem, desenhar };
})();
