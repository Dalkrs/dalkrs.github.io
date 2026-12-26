/* ---------------------------------------------------------------
   10i9m. O MUNDO ESPIRITUAL (lote 475). Pedido do Dalmo para os Kitsunes e os Mushishis: um estalar de dedos e, em volta de quem usa, o
   mundo aparece com as cores invertidas. Só o cenário vira o avesso: os tokens ficam com as cores certas.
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
  /* (lote 479) O TOKEN ESPIRITUAL (t.esp = 1): não existe no mundo real. Os jogadores só o veem dentro de uma zona, cortado na beira dela;
     o mestre (e o dono) o vê sempre, apagado e com o anel tracejado. A projeção (07c) nem manda para os jogadores o que está fora. */
  const zonas = sc => sc.effects.filter(e => e.fx === FXK && !e.gm && !(e.token && (sc.tokens.find(t => t.id === e.token) || { hidden: 1 }).hidden));
  function toca(t, sc) { const s = (t.size || 1) * sc.cell / 2; return zonas(sc).some(e => { const g = FX.geom(e, sc); return Math.hypot(t.x + s - g.x, t.y + s - g.y) < g.R + s * 0.9; }); }
  const longe = (t, sc) => !!(t && t.esp) && !toca(t, sc || Store.scene());
  /* (lote 480) O mundo espiritual só alcança quem está dentro de uma zona (regra do Dalmo). Um espírito contra alguém de fora: nas áreas, essa
     pessoa não é pega; num alvo só, o jogador é avisado e o mestre pode fazer mesmo assim (os casos específicos). Entre espíritos, vale sempre. */
  const naoAlcanca = (de, alvo, sc) => !!(de && de.esp && alvo && !alvo.esp && de.id !== alvo.id) && !toca(alvo, sc || Store.scene());
  function segura(de, alvo, faz) {
    if (!naoAlcanca(de, alvo)) return false; const n = tokName(alvo);
    if (!isGM()) { UI.toast(`${n} está no mundo real. Um espírito só alcança quem está dentro da zona.`, { key: 'esp-fora' }); return true; }
    UI.modal({ title: `${n} está no mundo real`, text: 'Um espírito só alcança quem está dentro da zona do mundo espiritual.', actions: [{ label: 'Cancelar' }, { label: 'Atacar mesmo assim', kind: 'primary', run: () => { setTimeout(faz, 0); } }] }); return true;
  }
  let dentroJa = false;      // o desenho de agora é o de dentro da zona
  const apagado = t => !!t.esp && !dentroJa;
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
    const c = sc.cell, t = App.anim ? performance.now() / 1000 : 1.4, esp = sc.tokens.filter(k => k.esp && !k.prop && tokShown(k, sc)), ls = tem(sc) ? lista(sc) : []; if (!ls.length && !esp.length) return;
    for (const [, g, u] of ls) {
      if (u <= 0) continue; const l = volta(g, c, u, t), cam = () => { ctx.beginPath(); l.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.closePath(); };
      ctx.save(); cam(); ctx.clip(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'difference'; ctx.fillStyle = '#ffffff'; ctx.fillRect(g.x - g.R * 1.2, g.y - g.R * 1.2, g.R * 2.4, g.R * 2.4); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#d4dcff'; ctx.fillRect(g.x - g.R * 1.2, g.y - g.R * 1.2, g.R * 2.4, g.R * 2.4); ctx.restore();
    }
    if (ls.length) o.emPixel(x => { for (const [, g, u] of ls) beira(x, g, c, u, t); });      // a beira por baixo dos tokens
    // (lote 479) os tokens ficam sempre com as cores deles: só o cenário vira o avesso. Os espirituais aparecem cortados na beira da zona
    const ab = ls.filter(q => q[2] > 0), cen = k => { const s = (k.size || 1) * c / 2; return [k.x + s, k.y + s, s]; }, pega = k => ab.some(([, g, u]) => { const [X, Y, s] = cen(k); return Math.hypot(X - g.x, Y - g.y) < g.R * (1 - Math.pow(1 - u, 3)) + s; });
    const todos = ab.length ? sc.tokens.filter(k => !k.prop && tokShown(k, sc) && pega(k)) : [], reais = todos.filter(k => !k.esp), alma = todos.filter(k => k.esp);
    if (reais.length) o.layer(x => { for (const k of reais) o.corpo(x, k); for (const k of reais) o.topo(x, k); });
    if (alma.length) {
      const corta = x => { x.beginPath(); for (const [, g, u] of ab) { volta(g, c, u, t).forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); } x.clip(); };
      o.layer(x => { x.save(); corta(x); for (const k of alma) { const [X, Y, s] = cen(k), p = c / 16; for (let i = 0; i < 3; i++) { const r = s * (1.16 + i * 0.13 + 0.04 * sen(t * 2.4 + i + X)); x.globalAlpha = [0.85, 0.5, 0.28][i]; x.fillStyle = ['#e8fbff', '#7ad8ff', '#3a7ae8'][i]; for (let q = 0; q < 40; q++) { const a = q / 40 * TAU + t * (i % 2 ? -0.5 : 0.5); if ((q + i) % 4 === 3) continue; x.fillRect(Math.round((X + cos(a) * r) / p) * p - p, Math.round((Y + sen(a) * r) / p) * p - p, p * 2, p * 2); } } }
        x.globalAlpha = 1; dentroJa = true; try { for (const k of alma) o.corpo(x, k); for (const k of alma) o.topo(x, k); } finally { dentroJa = false; } x.restore(); });
    }
    const fora = esp.filter(k => !pega(k)); if (fora.length) o.layer(x => { x.save(); x.strokeStyle = '#7ad8ff'; x.lineWidth = c * 0.05; x.setLineDash([c * 0.16, c * 0.12]); x.lineDashOffset = -t * c * 0.2; for (const k of fora) { const [X, Y, s] = cen(k); x.globalAlpha = 0.9; x.beginPath(); x.arc(X, Y, s * 1.12, 0, TAU); x.stroke(); } x.restore(); });
    o.emPixel(x => { for (const [e, g, u, id] of ls) if (id >= 0 && id < 2100) estalo(x, e, g, c, id); });
  }
  function beira(x, g, c, u, t) {
    if (u > 0) { const l = volta(g, c, u, t); for (const [w, co] of [[0.2, '#0a1840'], [0.09, '#e8fbff']]) { x.globalAlpha = 1; x.strokeStyle = co; x.lineWidth = c * w; x.beginPath(); l.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); x.stroke(); } }
  }
  // o estalar: a mão em cima da cabeça, os dedos batem, a onda sai
  const MAO = [['...##....', '..#oo#...', '..#oo#.#.', '..#oo##o#', '..#ooooo#', '.##oooo#.', '#oooooo#.', '#ooooo#..', '.#####...'], ['.........', '.........', '.####..#.', '#oooo##o#', '#oooooo#.', '.##oooo#.', '#oooooo#.', '#ooooo#..', '.#####...']];
  function estalo(x, e, g, c, id) { const k = e.token && T(e.token), s = (k ? k.size || 1 : 1) * c, X = g.x, Y = g.y - s * 0.5 - c * 0.75, p = c / 11, m = MAO[id < 230 ? 0 : 1], some = id > 700 ? (id - 700) / 200 : 0; if (some < 1) for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const h2 = m[j][i]; if (h2 === '.' || h1(i, j) < some) continue; x.globalAlpha = 1; x.fillStyle = h2 === '#' ? '#0a1840' : '#fff0dc'; x.fillRect(X + (i - 4.5) * p, Y + (j - 4.5) * p, p + 0.4, p + 0.4); }
    if (id > 210) { const u = (id - 210) / 690, bx = X + p * 1.5, by = Y - p * 2; if (u < 0.5) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2, d = c * (0.25 + u * 1.5); risco(x, bx + cos(a) * d, by + sen(a) * d, bx + cos(a) * d * 1.45, by + sen(a) * d * 1.45, c * 0.12 * (1 - u), i % 2 ? '#7affd8' : '#ffffff'); } } for (let i = 0; i < 5; i++) { const z = (id - 210 - i * 290) / 620; if (z > 0 && z < 1) anel(x, g.x, g.y, g.R * z * (1.15 - i * 0.05), c * 0.18 * (1 - z) * (1 - i * 0.15), i % 2 ? '#3aa8ff' : '#ffffff', 1); } }
  return { FXK, naoAlcanca, segura, toca, longe, apagado, abrir, voltar, doDono, lista, tem, desenhar };
})();
