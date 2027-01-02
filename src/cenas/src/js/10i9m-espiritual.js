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
  const abrirEm = o => Store.add('effects', Object.assign({ id: uid('fx'), fx: FXK, k: 'circ', w: 1, rw: 3, rh: 2, ang: 60, dir: 0, pow: 0.9, token: null, gm: false, by: null, seed: Math.floor(Math.random() * 99998) + 1, dur: 0, dur0: 0, at: null, apply: null }, o, { x: Math.round(o.x), y: Math.round(o.y) }));      // (dentro de um Store.tx)
  function abrir(id, r) {
    const t = T(id); if (!t || !isGM()) return; const ja = doDono(id); if (ja.length) { Store.tx('Voltar do mundo espiritual', () => ja.forEach(e => Store.del('effects', e.id))); return; }
    Store.tx('Mundo espiritual', () => abrirEm({ token: id, x: 0, y: 0, r: Caudas.raio(t, clamp(Number(r) || 4, 1, 14)) }));
  }
  // (lote 478) voltar é de graça e na hora: o mestre tira a zona; o jogador avisa o aparelho do mestre (pedidoDe confere o dono)
  function voltar(id) { if (!doDono(id).length) return false; if (isGM()) abrir(id); else if (!(Nuvem.pedirArr && Nuvem.pedirArr({ t: 'gol', g: 'espirito', de: id, b: '', al: '' }))) UI.toast('A mesa precisa estar no ar.', { key: 'hab-ped' }); return true; }
  const vis = (e, sc) => { if (e.fx !== FXK || (e.gm && !isGM()) || !aberto(e, Store.scene())) return false; const t = e.token && T(e.token); return !t || tokShown(t, sc); };
  /* (lote 479) O TOKEN ESPIRITUAL (t.esp = 1): não existe no mundo real. Os jogadores só o veem dentro de uma zona, cortado na beira dela;
     o mestre (e o dono) o vê sempre, apagado e com o anel tracejado. A projeção (07c) nem manda para os jogadores o que está fora. */
  /* (lote 481) O VÉU FINO (e.veu): uma zona sem dono, num lugar do mapa. 'sempre' fica aberta; 'perto' abre quando alguém dos jogadores chega a 2
     quadrados dela; 'rodada' abre nas rodadas ímpares (fora do combate, aberta). É conta feita na hora, igual em todos os aparelhos: nada grava. */
  function aberto(e, sc) {
    if (!e.veu || e.veu === 'sempre') return true; if (e.veu === 'rodada') return !(sc.turn && sc.turn.on) || (sc.turn.round || 1) % 2 === 1;
    const R = ((e.r || 1) + 2) * sc.cell; return sc.tokens.some(t => t.owner && !t.prop && !t.hidden && Math.hypot(t.x + (t.size || 1) * sc.cell / 2 - e.x, t.y + (t.size || 1) * sc.cell / 2 - e.y) < R);
  }
  /* (lote 481) De que lado cada coisa existe: 'e' só do outro lado (t.esp = 1, sem estar puxado para cá), 'r' só do lado de cá (t.esp = 2), '' os dois */
  const lado = t => (!t ? '' : t.esp === 2 ? 'r' : t.esp === 1 && !t.pux ? 'e' : ''), espirito = t => lado(t) === 'e';
  const zonas = sc => sc.effects.filter(e => e.fx === FXK && !e.gm && aberto(e, sc) && !(e.token && (sc.tokens.find(t => t.id === e.token) || { hidden: 1 }).hidden));
  function toca(t, sc) { const s = (t.size || 1) * sc.cell / 2; return zonas(sc).some(e => { const g = FX.geom(e, sc); return Math.hypot(t.x + s - g.x, t.y + s - g.y) < g.R + s * 0.9; }); }
  const noMeio = (x, y, sc) => zonas(sc).some(e => { const g = FX.geom(e, sc); return Math.hypot(x - g.x, y - g.y) < g.R; });
  const dentro = (t, sc) => { const s = (t.size || 1) * sc.cell / 2; return noMeio(t.x + s, t.y + s, sc); };
  // longe: não existe agora, neste lado
  const longe = (t, sc) => { const l = lado(t); return l === 'e' ? !toca(t, sc || Store.scene()) : l === 'r' ? dentro(t, sc || Store.scene()) : false; };
  // as paredes também têm lado (w.lado: 'e' ou 'r'): vale a do meio dela
  const semParede = (w, sc) => !!w.lado && noMeio((w.x1 + w.x2) / 2, (w.y1 + w.y2) / 2, sc) !== (w.lado === 'e');
  let assin = ''; const temLado = sc => sc.walls.some(w => w.lado) || sc.tokens.some(t => t.prop && t.esp);
  // a cada quadro: se uma zona abriu, fechou ou andou e há parede com lado, a passagem e a visão são refeitas
  function olha(sc) { const a = sc && temLado(sc) ? sc.id + zonas(sc).map(e => { const g = FX.geom(e, sc); return [Math.round(g.x), Math.round(g.y), Math.round(g.R)].join(); }).join(';') : ''; if (a === assin) return; assin = a; Walls.invalidate(); Vision.onOp({ c: 'walls', t: 'upd', id: '', p: {} }); Render.request(); }
  // quem enxerga o outro lado: só quem tem um personagem lá dentro (sc.me.v = 'tudo': todos). De fora, os espíritos são vultos (lote 485, Dalmo)
  let vultando = false;
  const enxergo = sc => vultando || isGM() || !!(sc.me && sc.me.v === 'tudo') || sc.tokens.some(t => !t.prop && ownsTok(t) && toca(t, sc));
  /* (lote 480) O mundo espiritual só alcança quem está dentro de uma zona (regra do Dalmo). Um espírito contra alguém de fora: nas áreas, essa
     pessoa não é pega; num alvo só, o jogador é avisado e o mestre pode fazer mesmo assim (os casos específicos). Entre espíritos, vale sempre. */
  const naoAlcanca = (de, alvo, sc) => !!(espirito(de) && alvo && !espirito(alvo) && de.id !== alvo.id) && !toca(alvo, sc || Store.scene());
  function segura(de, alvo, faz) {
    if (!naoAlcanca(de, alvo)) return false; const n = tokName(alvo);
    if (!isGM()) { UI.toast(`${n} está no mundo real. Um espírito só alcança quem está dentro da zona.`, { key: 'esp-fora' }); return true; }
    UI.modal({ title: `${n} está no mundo real`, text: 'Um espírito só alcança quem está dentro da zona do mundo espiritual.', actions: [{ label: 'Cancelar' }, { label: 'Atacar mesmo assim', kind: 'primary', run: () => { setTimeout(faz, 0); } }] }); return true;
  }
  const vulto = t => !!(t && t.esp === 1 && !t.pux && !isGM() && !ownsTok(t) && !enxergo(Store.scene()));
  // sem rosto, sem nome e sem cor: uma sombra em pé, que treme e se desfaz embaixo
  function sombra(x, X, Y, s, t, sd) {
    const p = s / 9, f = Math.floor(t * 7); for (let j = -11; j <= 9; j++) { const w = j < -4 ? Math.sqrt(Math.max(0, 14 - (j + 7.5) * (j + 7.5))) : j < 0 ? 3 + (j + 5) * 0.9 : 7 - j * 0.12, dx = Math.round(sen(t * 1.8 + j * 0.45 + sd) * (0.5 + (j + 11) * 0.05)); for (let i = -Math.round(w); i <= Math.round(w); i++) { const b = Math.abs(i) >= Math.round(w); if (j > 3 && h1(i + 20, j + f * 0.13 + sd) < (j - 3) / 7) continue; if (b && h1(i + 9, j + f + sd) < 0.35) continue; x.globalAlpha = b ? 0.45 : 0.78; x.fillStyle = b ? '#5a86c8' : '#0a1030'; x.fillRect(X + (i + dx) * p - p / 2, Y + j * p - p / 2, p + 0.4, p + 0.4); } } x.globalAlpha = 1;
  }
  let dentroJa = false;      // o desenho de agora é o de dentro da zona
  const apagado = t => (lado(t) === 'e' && !dentroJa) || (lado(t) === 'r' && dentro(t, Store.scene()));
  // as que estão na tela agora: [efeito, geometria, abertura 0 a 1, idade em ms]
  function lista(sc) {
    const n = performance.now(), nova = sc.id !== cena; if (nova) { cena = sc.id; nasceu.clear(); fecha.length = 0; } const l = [], on = new Set();
    for (const e of sc.effects) { if (e.fx !== FXK || !aberto(e, sc)) continue; on.add(e.id); if (!vis(e, sc)) continue; const g = FX.geom(e, sc); let q = nasceu.get(e.id); if (!q) nasceu.set(e.id, q = { t0: nova || !App.anim ? -1e6 : n }); q.g = { x: g.x, y: g.y, R: g.R }; q.e = e; const id = n - q.t0; if (!q.som && e.token && id > 170 && id < 2000) { q.som = 1; try { Som.momento('estalo'); } catch (x) { /* sem som */ } } l.push([e, q.g, id < 260 ? 0 : Math.min(1, (id - 260) / 620), id]); }
    for (const [k, q] of nasceu) if (!on.has(k)) { nasceu.delete(k); if (q.g && App.anim) fecha.push({ t0: n, g: q.g, e: q.e }); }
    for (let i = fecha.length - 1; i >= 0; i--) { const u = (n - fecha[i].t0) / 520; if (u >= 1) fecha.splice(i, 1); else l.push([fecha[i].e, fecha[i].g, 1 - u, -1]); } return l;
  }
  const tem = sc => fecha.length > 0 || nasceu.size > 0 || sc.effects.some(e => e.fx === FXK);
  // a beira ondula como água; em degraus, para combinar com o pixel
  function volta(g, c, u, t) { const f = 1 - Math.pow(1 - u, 3), p = c / 16, l = []; for (let i = 0; i < 120; i++) { const a = i / 120 * TAU, r = g.R * f * (1 + 0.025 * sen(a * 7 + t * 1.6) + 0.02 * sen(a * 11 - t * 2.3)); l.push([Math.round((g.x + cos(a) * r) / p) * p, Math.round((g.y + sen(a) * r) / p) * p]); } return l; }
  function desenhar(ctx, sc, o) {      // { layer, emPixel, corpo, topo, px }
    if (sc.id !== cena && !sc.effects.some(e => e.fx === FXK)) { cena = sc.id; nasceu.clear(); fecha.length = 0; }
    const c = sc.cell, t = App.anim ? performance.now() / 1000 : 1.4, esp = sc.tokens.filter(k => k.esp && tokShown(k, sc)), ls = tem(sc) ? lista(sc) : []; if (!ls.length && !esp.length) return;
    const viva = ls.filter(q => q[2] > 0);
    if (viva.length) {      // (lote 481) todas numa forma só: onde duas zonas se cruzam, o avesso não se desfaz
      const X0 = Math.min(...viva.map(q => q[1].x - q[1].R * 1.2)), Y0 = Math.min(...viva.map(q => q[1].y - q[1].R * 1.2)), X1 = Math.max(...viva.map(q => q[1].x + q[1].R * 1.2)), Y1 = Math.max(...viva.map(q => q[1].y + q[1].R * 1.2));
      ctx.save(); corta0(viva, c, t)(ctx); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'difference'; ctx.fillStyle = '#ffffff'; ctx.fillRect(X0, Y0, X1 - X0, Y1 - Y0); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#d4dcff'; ctx.fillRect(X0, Y0, X1 - X0, Y1 - Y0); ctx.restore();
    }
    if (ls.length) o.layer(x => { for (const [, g, u] of ls) beira(x, g, c, u, t); });      // a beira por baixo dos tokens
    // (lote 479) os tokens ficam sempre com as cores deles: só o cenário vira o avesso. Os espirituais aparecem cortados na beira da zona
    const ab = ls.filter(q => q[2] > 0), cen = k => { const s = (k.size || 1) * c / 2; return [k.x + s, k.y + s, s]; }, pega = k => ab.some(([, g, u]) => { const [X, Y, s] = cen(k); return Math.hypot(X - g.x, Y - g.y) < g.R * (1 - Math.pow(1 - u, 3)) + s; });
    const todos = ab.length ? sc.tokens.filter(k => (!k.prop || lado(k) === 'e') && tokShown(k, sc) && pega(k)) : [], reais = todos.filter(k => !espirito(k) && !(lado(k) === 'r' && dentro(k, sc))), alma = todos.filter(espirito);
    Mundo.noChao(sc, o, ab, t, corta0(ab, c, t));
    if (reais.length) o.layer(x => { for (const k of reais) o.corpo(x, k); for (const k of reais) o.topo(x, k); });
    if (alma.length) {
      o.layer(x => { x.save(); corta0(ab, c, t)(x); for (const k of alma) { if (k.prop) continue; const [X, Y, s] = cen(k), p = c / 16; for (let i = 0; i < 3; i++) { const r = s * (1.16 + i * 0.13 + 0.04 * sen(t * 2.4 + i + X)); x.globalAlpha = [0.85, 0.5, 0.28][i]; x.fillStyle = ['#e8fbff', '#7ad8ff', '#3a7ae8'][i]; for (let q = 0; q < 40; q++) { const a = q / 40 * TAU + t * (i % 2 ? -0.5 : 0.5); if ((q + i) % 4 === 3) continue; x.fillRect(Math.round((X + cos(a) * r) / p) * p - p, Math.round((Y + sen(a) * r) / p) * p - p, p * 2, p * 2); } } }
        x.globalAlpha = 1; dentroJa = true; try { for (const k of alma) o.corpo(x, k); for (const k of alma) o.topo(x, k); } finally { dentroJa = false; } x.restore(); });
    }
    if (ab.length && !enxergo(sc)) { let l; vultando = true; try { l = sc.tokens.filter(k => !k.prop && espirito(k) && tokShown(k, sc) && pega(k)); } finally { vultando = false; } if (l.length) o.layer(x => { x.save(); corta0(ab, c, t)(x); l.forEach(k => { const [X, Y, s] = cen(k); sombra(x, X, Y, s, t, hashStr(k.id) % 50); }); x.restore(); }); }
    if (isGM()) { const f = sc.effects.filter(e => e.fx === FXK && e.veu && !aberto(e, sc)); if (f.length) o.emPixel(x => { for (const e of f) for (let i = 0; i < 40; i++) if (i % 3) { const a = i / 40 * TAU + t * 0.1; quad(x, e.x + cos(a) * e.r * c, e.y + sen(a) * e.r * c, c * 0.12, '#8fd8ff', 0.8); } }); }      // o véu fechado: só o mestre vê
    const fora = esp.filter(k => (espirito(k) ? !pega(k) : lado(k) === 'r' && dentro(k, sc))); if (fora.length) o.layer(x => { x.save(); x.strokeStyle = '#7ad8ff'; x.lineWidth = c * 0.05; x.setLineDash([c * 0.16, c * 0.12]); x.lineDashOffset = -t * c * 0.2; for (const k of fora) { const [X, Y, s] = cen(k); x.globalAlpha = 0.9; x.beginPath(); x.arc(X, Y, s * 1.12, 0, TAU); x.stroke(); } x.restore(); });
    const perc = sc.me && sc.me.c && sc.me.c.on && sc.me.c.v > 0; if (perc || ls.some(q => q[0].token && q[3] >= 0 && q[3] < 2100)) o.emPixel(x => { for (const [e, g, u, id] of ls) if (e.token && id >= 0 && id < 2100) estalo(x, e, g, c, id); if (ab.length) Mundo.porCima(x, sc, ab, t); });
    if (ab.length) o.layer(x => { Mundo.textos(x, sc); });
  }
  const corta0 = (ab, c, t) => x => { x.beginPath(); for (const [, g, u] of ab) { volta(g, c, u, t).forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); } x.clip(); };
  function beira(x, g, c, u, t) {
    if (!(u > 0)) return; const l = volta(g, c, u, t), p = c / 16, pts = [];      // (lote 595) já em pontinhos, direto na tela: sem a folha do mapa inteiro a cada quadro
    for (let i = 0; i < l.length; i++) { const [xa, ya] = l[i], [xb, yb] = l[(i + 1) % l.length], n = Math.max(1, Math.round(Math.max(Math.abs(xb - xa), Math.abs(yb - ya)) / p)); for (let j = 0; j < n; j++) pts.push(Math.round((xa + (xb - xa) * j / n) / p) * p, Math.round((ya + (yb - ya) * j / n) / p) * p); }
    x.globalAlpha = 1; for (const [s, co] of [[3, '#0a1840'], [1, '#e8fbff']]) { x.fillStyle = co; const z = p * (s + 0.4); for (let i = 0; i < pts.length; i += 2) x.fillRect(pts[i] - z / 2, pts[i + 1] - z / 2, z, z); }
  }
  // o estalar: a mão em cima da cabeça, os dedos batem, a onda sai
  const MAO = [['...##....', '..#oo#...', '..#oo#.#.', '..#oo##o#', '..#ooooo#', '.##oooo#.', '#oooooo#.', '#ooooo#..', '.#####...'], ['.........', '.........', '.####..#.', '#oooo##o#', '#oooooo#.', '.##oooo#.', '#oooooo#.', '#ooooo#..', '.#####...']];
  function estalo(x, e, g, c, id) { const k = e.token && T(e.token), s = (k ? k.size || 1 : 1) * c, X = g.x, Y = g.y - s * 0.5 - c * 0.75, p = c / 11, m = MAO[id < 230 ? 0 : 1], some = id > 700 ? (id - 700) / 200 : 0; if (some < 1) for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const h2 = m[j][i]; if (h2 === '.' || h1(i, j) < some) continue; x.globalAlpha = 1; x.fillStyle = h2 === '#' ? '#0a1840' : '#fff0dc'; x.fillRect(X + (i - 4.5) * p, Y + (j - 4.5) * p, p + 0.4, p + 0.4); }
    if (id > 210) { const u = (id - 210) / 690, bx = X + p * 1.5, by = Y - p * 2; if (u < 0.5) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2, d = c * (0.25 + u * 1.5); risco(x, bx + cos(a) * d, by + sen(a) * d, bx + cos(a) * d * 1.45, by + sen(a) * d * 1.45, c * 0.12 * (1 - u), i % 2 ? '#7affd8' : '#ffffff'); } } for (let i = 0; i < 5; i++) { const z = (id - 210 - i * 290) / 620; if (z > 0 && z < 1) anel(x, g.x, g.y, g.R * z * (1.15 - i * 0.05), c * 0.18 * (1 - z) * (1 - i * 0.15), i % 2 ? '#3aa8ff' : '#ffffff', 1); } }
  return { FXK, aberto, lado, espirito, dentro, noMeio, semParede, olha, enxergo, vulto, zonas, naoAlcanca, segura, toca, longe, apagado, abrir, abrirEm, voltar, doDono, lista, tem, desenhar };
})();
