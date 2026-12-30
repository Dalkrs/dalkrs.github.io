/* ---------------------------------------------------------------
   10i9w2. O TORNADO QUE PUXA TUDO (lote 531, pedido do Dalmo). Shift+E → "Tornado que puxa", ou o golpe "Tornado" (Shift+S, habilidade, carta).
   · Suga quem está perto: gente (com a disputa antes), árvores, pilares, pedras e objetos. Tudo gira em volta dele, na tela de todos.
   · O mestre arrasta o tornado pelo mapa com o mouse; quem ele encontra no caminho também é puxado.
   · Passou por lava ou fogo: tornado de fogo. Água, gelo, eletricidade e veneno também. O chão não muda.
   · A cada rodada, o mestre dá o dano de quem está girando. No fim: arremessar tudo, ou cair ali mesmo.
   Mora em sc.tors = [{ id, a (quem fez), x, y, r (quadrados), el, nm, dn, rd (a rodada do último dano), nt, pres: [ids] }].
   Quem está preso fica de verdade no lugar do tornado; o giro é só desenho, igual em todos os aparelhos.
   --------------------------------------------------------------- */
const Tornado = (() => {
  const M = GolpeEsp.mais, kit = GolpeEsp.kit, { T, cen, raio, toast } = kit, KA = () => Arremesso.kit, sc0 = () => Store.scene(), MAXP = 24, num = v => typeof v === 'number' && isFinite(v);
  // o elemento: [o nome, as cores (do claro ao escuro), a condição, o que ele puxou]
  const EL = { '': ['Tornado', ['#f4f0e4', '#cfc8b4', '#a09880', '#6a6452'], '', ''], fogo: ['Tornado de fogo', ['#fff0a0', '#ffb83a', '#f0641e', '#8e2410'], 'fogo', 'fogo'], agua: ['Tornado de água', ['#eafaff', '#8fd0f4', '#3f8fd0', '#1f4f94'], 'molhado', 'água'], gelo: ['Tornado de gelo', ['#ffffff', '#d2efff', '#8cc8ec', '#4a86b8'], 'enregelado', 'gelo'], raio: ['Tornado elétrico', ['#ffffff', '#c8e4ff', '#6a94f0', '#30408c'], 'eletrizado', 'eletricidade'], veneno: ['Tornado venenoso', ['#eeffb0', '#b4e040', '#6c9a2a', '#3c5418'], 'veneno', 'veneno'] };
  const h1 = GolpeArte.h1, quad = GolpeArte.quad, rodada = () => { const t = sc0().turn; return t && t.on ? t.round || 1 : 0; }, daqui = (ms, fn) => { const c = Store.S.current; setTimeout(() => { if (Store.S.current === c) fn(); }, ms); };
  const limpa1 = v => (v && typeof v === 'object' && num(v.x) && num(v.y) ? Object.assign({ id: String(v.id || 't').slice(0, 30), a: String(v.a || '').slice(0, 60), x: Math.round(v.x), y: Math.round(v.y), r: clamp(Number(v.r) || 2, 1, 6), el: EL[v.el] ? v.el : '', nm: String(v.nm || '').slice(0, 40), dn: clamp(Math.round(Number(v.dn) || 2), 1, 5), rd: Math.max(0, Math.round(Number(v.rd) || 0)), nt: Number(v.nt) || 0, pres: [...new Set((Array.isArray(v.pres) ? v.pres : []).filter(i => typeof i === 'string'))].slice(0, MAXP) }) : null);
  const limpa = l => { l = [].concat(l || []).map(limpa1).filter(Boolean).slice(-4); return l.length ? l : null; }, publico = (l, fora) => (l && l.length ? l.map(v => Object.assign({}, v, { pres: v.pres.filter(i => !fora.has(i)) })) : null);
  const lista = sc => ((sc || sc0() || {}).tors || []), acha = id => lista().find(v => v.id === id), nome = v => v.nm || EL[v.el][0], poe = l => Store.scn({ tors: limpa(l) }), muda = (id, o) => poe(lista().map(v => (v.id === id ? Object.assign({}, v, o) : v))), presos = v => v.pres.map(T).filter(Boolean), gente = v => presos(v).filter(t => !t.prop), alc = v => (v.r + 1.2) * sc0().cell, altura = v => sc0().cell * (2.4 + v.r * 1.1);
  const dono = new Map(); let donoDe = null; const deQuem = id => { const sc = sc0(), l = sc && sc.tors; if (donoDe !== l) { dono.clear(); donoDe = l; for (const v of l || []) v.pres.forEach((p, i) => dono.set(p, [v, i])); } return dono.get(id); };

  /* ---------------- o elemento que ele encontra ---------------- */
  const DA_MARCA = { chamas: 'fogo', lavap: 'fogo', poca: 'agua', gelo: 'gelo', geada: 'gelo', sgelo: 'gelo', eletrica: 'raio', acido: 'veneno', fel: 'veneno', gosma: 'veneno' }, DA_ZONA = [[/fogo|lava|brasa|chama|infern/i, 'fogo'], [/raio|eletric|tempestade/i, 'raio'], [/gel[ao]|nevasca/i, 'gelo'], [/venen|toxic|acida/i, 'veneno'], [/agua|correnteza/i, 'agua']], DO_MAPA = { L: 'fogo', a: 'agua', I: 'gelo', n: 'gelo' };
  function elemento(x, y, r) {
    const sc = sc0(), R = r * sc.cell * 0.75, P = [[0, 0]]; for (let k = 0; k < 8; k++) for (const u of [0.5, 0.95]) P.push([Math.cos(k * 0.785) * R * u, Math.sin(k * 0.785) * R * u]);
    for (const s of sc.shapes.slice().reverse()) if (s.k === 'marca' && DA_MARCA[s.m] && s.x < x + R && s.y < y + R && s.x + s.w > x - R && s.y + s.h > y - R && P.some(([a, b]) => Pincel.dentro(s, x + a, y + b))) return s.ele ? 'raio' : DA_MARCA[s.m];
    for (const e of sc.effects) if (Math.hypot((e.x || 0) - x, (e.y || 0) - y) < R + (e.r || 1) * sc.cell * 0.8) { const z = DA_ZONA.find(q => q[0].test(e.fx || '')); if (z) return z[1]; }
    for (const t of sc.tokens) if (t.prop && (Props.P[t.prop] || {}).fogo && !(t.light && t.light.on === false) && Math.hypot(cen(t)[0] - x, cen(t)[1] - y) < R) return 'fogo';
    const cv = sc.px ? (() => { try { return PixelMapa.canvasDe(sc); } catch (e) { return null; } })() : null, f = cv && cv._fx; if (!f || !f.lab) return ''; const k = cv.width / (sc.cols * sc.cell), PW = f.PW || cv.width, n = {}; for (const [a, b] of P) { const i = Math.floor((x + a) * k), j = Math.floor((y + b) * k); if (i < 0 || j < 0 || i >= PW || j >= cv.height) continue; const e = DO_MAPA[String.fromCharCode(f.lab[j * PW + i])]; if (e) n[e] = (n[e] || 0) + 1; } const m = Object.entries(n).sort((a, b) => b[1] - a[1])[0]; return m && m[1] >= 3 ? m[0] : '';
  }

  /* ---------------- sugar ---------------- */
  const doSeg = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, k = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(ax + dx * k - px, ay + dy * k - py); };
  function coisas(v, x0, y0) {      // o que dá para arrancar perto do caminho
    const sc = sc0(), c = sc.cell, R = v.r * c + c * 0.4, l = [], pl = sc.px ? PixelMapa.planoVivo(sc) : null, d = (x, y) => doSeg(x, y, x0, y0, v.x, v.y); for (const o of pl ? pl.o : []) if ((o[0] === 'T' || o[0] === 'e' || (o[0] === 'R' && (o[3] || 1) < 1.4)) && d(o[1] * c, o[2] * c) < R) l.push([d(o[1] * c, o[2] * c), o[1] * c, o[2] * c]);
    for (const t of sc.tokens) if (t.prop && !t.hidden && !t.locked && !deQuem(t.id)) { const [x, y] = cen(t); if (d(x, y) < R) l.push([d(x, y), x, y, t.id]); }
    const ja = new Set(), out = []; for (const [, x, y, id] of l.sort((a, b) => a[0] - b[0])) { const p = KA().pecaEm(sc, { x, y }, 'arremessar'); if (!p || (id && p.id !== id) || (p.id && deQuem(p.id))) continue; const k = p.id || p.t + p.x + ':' + p.y; if (ja.has(k)) continue; ja.add(k); out.push(p); if (out.length >= 9) break; } return out;
  }
  const vai = (t, x, y, k, d) => { const [a, b] = cen(t), [w, hh] = tokWH(t), c = sc0().cell; Store.upd('tokens', t.id, { x: Math.round(x - w * c / 2), y: Math.round(y - hh * c / 2), vo: { x: Math.round(a), y: Math.round(b), nt: Date.now(), k, d } }); };
  function prende(id, ids, x0, y0) {
    const v = acha(id); if (!v) return; const cs = coisas(v, x0, y0), novos = []; Store.tx(nome(v) + ' puxa', () => {
      for (const i of ids) { const t = T(i); if (t && !deQuem(i)) { vai(t, v.x, v.y, 'reto', 650); novos.push(i); } }
      for (const p of cs) { if (v.pres.length + novos.length >= MAXP) break; const q = KA().muda(sc0(), p, v.x, v.y, Math.round(Math.random() * 359), { x: Math.round(p.x), y: Math.round(p.y), nt: Date.now(), k: 'reto', d: 650 }); if (q) novos.push(q); }
      if (novos.length) muda(id, { pres: v.pres.concat(novos) });
    }); if (novos.length) { Marcas.tela('treme'); if (Nuvem.fxTela) Nuvem.fxTela('treme'); }
  }
  function puxar(id, x0, y0, so) {
    const v = acha(id); if (!v || !isGM()) return; if (x0 == null) { x0 = v.x; y0 = v.y; } const l = KA().naLinha(sc0(), x0, y0, v.x, v.y, alc(v), [v.a].filter(Boolean)).filter(t => !deQuem(t.id) && !t.locked && (!so || so(t)));
    if (!l.length) return prende(id, [], x0, y0);
    Previa.pede({ nome: nome(v), de: T(v.a) ? v.a : '', ids: l.map(t => t.id), cancela: () => prende(id, [], x0, y0), ok: r => { prende(id, l.map(t => t.id).filter(i => !r.fora.includes(i)), x0, y0); if (r.fora.length) toast(`${r.fora.map(i => tokName(T(i))).join(' e ')} resistiu ao vento.`); } });
  }
  function nasce(o) {
    if (!isGM()) return false; const sc = sc0(), c = sc.cell, id = uid('to'), x = clamp(o.x, c, (sc.cols - 1) * c), y = clamp(o.y, c, (sc.rows - 1) * c), r = clamp(Number(o.r) || 2, 1, 6), H = GolpeEsp.habs && GolpeEsp.habs.get((o.a || '') + '|'), el = o.el || elemento(x, y, r);
    Store.tx('Tornado', () => poe(lista().concat({ id, a: o.a || '', x, y, r, el, nm: o.nm || '', dn: (H && H.sp && H.sp.d) || 2, rd: rodada(), nt: Date.now(), pres: [] }))); GolpeEsp.manda({ g: 'tornado', a: '', c: EL[el][1][1], ms: 100, pts: [[x, y]], bat: [[0, 'treme']] });
    if (el) toast(`Puxou ${EL[el][3]}: virou ${EL[el][0].toLowerCase()}.`); daqui(900, () => puxar(id)); return true;
  }
  function anda(id, x, y) {
    const v = acha(id), sc = sc0(), c = sc.cell; if (!v) return; x = Math.round(clamp(x, c * 0.5, (sc.cols - 0.5) * c)); y = Math.round(clamp(y, c * 0.5, (sc.rows - 0.5) * c)); const L = Math.hypot(x - v.x, y - v.y), n = Math.max(1, Math.ceil(L / (c * v.r * 0.6))), x0 = v.x, y0 = v.y; let el = ''; for (let i = n; i > 0 && !el; i--) { const e = elemento(x0 + (x - x0) * i / n, y0 + (y - y0) * i / n, v.r); if (e && e !== v.el) el = e; }
    Store.tx('O tornado anda', () => { muda(id, Object.assign({ x, y }, el ? { el } : null)); for (const t of presos(v)) { const [w, hh] = tokWH(t); Store.upd('tokens', t.id, { x: Math.round(x - w * c / 2), y: Math.round(y - hh * c / 2), vo: undefined }); } });
    if (el) toast(`Puxou ${EL[el][3]}: virou ${EL[el][0].toLowerCase()}.`, { action: 'Desfazer', run: Tools.undo }); daqui(Math.min(1300, 350 + L / c * 90), () => puxar(id, x0, y0));
  }

  /* ---------------- a rodada, quem tenta sair e o fim ---------------- */
  const janela = (l, v, n, nota, dn, cond) => { l = l.map(t => T(t.id)).filter(Boolean); if (l.length) Previa.livre(() => ChefeMec.janela([{ mec: { k: 'arremesso', n, dn, c: cond, de: T(v.a) ? v.a : '', jv: 1, sd: 1, esc: 1 } }], null, l.map(t => ({ t, nota })))); };
  function dano(id) { const v = acha(id); if (!v) return; const l = gente(v); if (!l.length) return toast('Ninguém está girando.'); Store.tx('O tornado gira', () => muda(id, { rd: rodada() })); janela(l, v, nome(v), v.el === 'gelo' ? 'girando entre pedaços de gelo' : 'girando no tornado', v.dn, EL[v.el][2]); }
  // para onde cai: em volta, sem atravessar parede
  function lugar(v, i, n, q0, q1) { const sc = sc0(), c = sc.cell, g0 = i / Math.max(1, n) * TAU + h1(i, v.nt % 97) * 0.7, d = (q0 + h1(i, 5) * (q1 - q0)) * c; let m = null; for (let k = 0; k < 9; k++) { const g = g0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.7, x = clamp(v.x + Math.cos(g) * d, c * 0.5, (sc.cols - 0.5) * c), y = clamp(v.y + Math.sin(g) * d, c * 0.5, (sc.rows - 0.5) * c), f = KA().atePara(sc, v.x, v.y, x, y), L = Math.hypot(f.x - v.x, f.y - v.y); if (!m || L > m[2] + c * 0.5) m = [f.x, f.y, L]; if (L > d * 0.8) break; } return m; }      // (uma parede no caminho: tenta outro lado)
  function sai(id, tokId) { const v = acha(id), t = T(tokId); if (!v || !t) return; const p = lugar(v, v.pres.indexOf(tokId), v.pres.length, v.r + 1.5, v.r + 2.2); Store.tx(`${tokName(t)} sai do tornado`, () => { muda(id, { pres: v.pres.filter(i => i !== tokId) }); vai(t, p[0], p[1], 'voa', 700); }); }
  function tenta(id, tokId) { const v = acha(id); if (!v || !T(tokId)) return; Previa.pede({ nome: 'Sair do tornado', de: T(v.a) ? v.a : '', ids: [tokId], cancela: () => {}, ok: r => { if (r.fora.includes(tokId)) sai(id, tokId); else toast(`${tokName(T(tokId))} continua girando.`); } }); }
  function acaba(id, joga) {
    const v = acha(id); if (!v) return; const l = presos(v), g = l.filter(t => !t.prop), n = l.length, cena = Store.S.current; GolpeEsp.manda({ g: 'impacto', a: '', b: '', c: EL[v.el][1][1], r: joga ? v.r + 0.6 : 1.2, ms: 900, pts: [[v.x, v.y]], bat: [[0, 'treme']] });
    Store.tx(joga ? 'O tornado arremessa tudo' : 'O tornado acaba', () => { poe(lista().filter(q => q.id !== id)); l.forEach((t, i) => { const p = joga ? lugar(v, i, n, v.r + 2.5, v.r + 5.5) : lugar(v, i, n, n > 1 ? 0.8 : 0, Math.max(1.2, v.r)); vai(t, p[0], p[1], 'voa', joga ? 900 : 650); }); });
    if (n) setTimeout(() => { if (Store.S.current !== cena) return; const c = sc0().cell; if (joga) Marcas.aplicar(sc0(), l.slice(0, 10).map(t => T(t.id)).filter(Boolean).map(t => ['cratera', ...cen(t).slice(0, 2), c * 0.4 * Math.max(1, t.size || 1)]), 'A queda marca o chão', { soDesenho: true }); KA().treme(); janela(g, v, joga ? 'Arremessado pelo tornado' : 'Queda do tornado', joga ? 'arremessado longe' : 'caiu ali mesmo', joga ? Math.min(5, v.dn + 1) : 1, 'caido'); }, joga ? 950 : 700);
  }
  let vista = null; const avisou = new Map();
  function vigia(e) {
    const sc = sc0(); if (!sc) return; if (vista !== sc.id) { vista = sc.id; avisou.clear(); } if (!isGM() || !sc.tors || (e && e.undo)) return; const r = rodada();
    for (const v of sc.tors) { if (r && r > v.rd && avisou.get(v.id) !== r && gente(v).length) { avisou.set(v.id, r); toast(`${nome(v)}: mais uma rodada girando.`, { key: 'tor-' + v.id, long: true, action: 'Dar o dano', run: () => dano(v.id) }); }
      // alguém tirou o boneco dali com a mão: ele está solto
      const foi = v.pres.filter(i => { const t = T(i); return !t || Math.hypot(cen(t)[0] - v.x, cen(t)[1] - v.y) > sc.cell * 1.6; }); if (foi.length && !arr) daqui(60, () => { const q = acha(v.id); if (q && !Store.inTx()) { const f = q.pres.filter(i => { const t = T(i); return !t || Math.hypot(cen(t)[0] - q.x, cen(t)[1] - q.y) > sc0().cell * 1.6; }); if (f.length) Store.tx('Saiu do tornado', () => muda(q.id, { pres: q.pres.filter(i => !f.includes(i)) })); } }); }
  }
  Store.on('commit', vigia); Store.on('scene', () => vigia(null));

  /* ---------------- o golpe, a faixa de baixo e o arrastar ---------------- */
  M.fazer.tornado = o => { if (o.pl.cin) kit.manda(Object.assign({}, o.base, { g: 'cinema' })); o.depois(0, () => nasce({ a: o.a.id, x: o.pl.x, y: o.pl.y, r: { 2: 1.5, 3: 2.2, 5: 3.4 }[o.pl.r] || Number(o.pl.r) || 2.2, nm: o.pl.nm })); return o.D + 700; };
  { const l0 = M.linhas, e0 = M.estado; M.estado = sc => (sc && sc.tors ? [e0(sc), sc.tors.map(v => [v.id, v.el, v.r, v.rd, v.pres.map(i => (T(i) ? tokName(T(i)) : ''))]), rodada()] : e0(sc));
    M.linhas = (bt, gm) => { const out = l0(bt, gm); for (const v of lista()) { const g = gente(v), n = v.pres.length - g.length, r = rodada(), deve = g.length && (!r || r > v.rd);
      out.push(h('div', { class: 'ge-carga ge-tor', 'data-tornado': v.el || 'vento' }, h('b', { text: nome(v) }), h('span', { class: 'ge-rot', text: [g.length ? (g.length === 1 ? '1 pessoa girando' : g.length + ' pessoas girando') : '', n ? (n === 1 ? '1 coisa' : n + ' coisas') : ''].filter(Boolean).join(' e ') || (gm ? 'Arraste pelo mapa' : '') }),
        ...(gm ? [bt('', 'Puxar quem está perto', () => puxar(v.id), deve ? '' : 'prim'), g.length ? bt('', 'Dano da rodada', () => dano(v.id), deve ? 'prim' : '') : null, v.pres.length ? bt('', 'Arremessar tudo', () => acaba(v.id, true)) : null, bt('', v.pres.length ? 'Cair aqui mesmo' : 'Acabar', () => acaba(v.id, false), 'fraco'), v.r > 1 ? bt('', 'Menor', () => Store.tx('Tornado menor', () => muda(v.id, { r: v.r - 0.7 })), 'fraco') : null, v.r < 6 ? bt('', 'Maior', () => Store.tx('Tornado maior', () => muda(v.id, { r: v.r + 0.7 })), 'fraco') : null] : [])));
      if (gm && g.length) out.push(h('div', { class: 'ge-bs' }, h('span', { class: 'ge-rot', text: 'Tentar sair:' }), g.slice(0, 8).map(t => bt('', tokName(t), () => tenta(v.id, t.id))))); } return out; }; }
  let arr = null; const pos = new Map();
  // onde ele aparece agora: segue o mouse de quem arrasta e desliza na tela dos outros
  function onde(v) { const n = performance.now(); if (arr && arr.id === v.id) { pos.set(v.id, { x: arr.x, y: arr.y, x0: arr.x, y0: arr.y, X: arr.x, Y: arr.y, t: 0, d: 1 }); return [arr.x, arr.y]; } let p = pos.get(v.id); if (!p) { if (pos.size > 30) pos.clear(); p = { x: v.x, y: v.y, x0: v.x, y0: v.y, X: v.x, Y: v.y, t: 0, d: 1 }; pos.set(v.id, p); } if (p.X !== v.x || p.Y !== v.y) { p.x0 = p.x; p.y0 = p.y; p.X = v.x; p.Y = v.y; p.t = n; p.d = clamp(Math.hypot(v.x - p.x, v.y - p.y) * 4, 120, 1600); } const u = Math.min(1, (n - p.t) / p.d), e = u * (2 - u); p.x = p.x0 + (p.X - p.x0) * e; p.y = p.y0 + (p.Y - p.y0) * e; return [p.x, p.y]; }
  function down(p) { if (!isGM() || App.tool !== 'select' || !sc0().tors) return false; const v = lista().slice().reverse().find(q => { const [x, y] = onde(q); return Math.hypot(p.x - x, (p.y - y) * 1.2) < Math.max(sc0().cell * 0.8, q.r * sc0().cell * 0.5) || (Math.abs(p.x - x) < q.r * sc0().cell * 0.5 && p.y < y && p.y > y - altura(q) * 0.8); }); if (!v) return false; const [x, y] = onde(v); arr = { id: v.id, x, y, dx: x - p.x, dy: y - p.y, px: p.x, py: p.y, foi: false }; return true; }
  function move(p) { if (!arr) return false; if (Math.hypot(p.x - arr.px, p.y - arr.py) > sc0().cell * 0.15) arr.foi = true; if (arr.foi) { arr.x = p.x + arr.dx; arr.y = p.y + arr.dy; Render.request(); } return true; }
  function up() { if (!arr) return false; const a = arr; arr = null; if (a.foi) anda(a.id, a.x, a.y); Render.request(); return true; }

  /* ---------------- o desenho ---------------- */
  // o giro de quem está preso: [dx, dy, giro, frente?]
  function giro(v, i, t) { const c = sc0().cell, al = 0.12 + h1(i, 3) * 0.72, R = v.r * c * (0.42 + al * 0.55), a = t * (2.5 - al * 0.7) + i * 2.399, sobe = Math.min(1, 0.25 + al), y = Math.sin(a); return [Math.cos(a) * R, y * R * 0.36 - al * altura(v) * sobe, t * (i % 2 ? 2.2 : -1.8) + i, y > 0]; }
  const T0 = () => (App.anim === false ? 0 : performance.now() / 1000), entrou = new Map();
  function noToken(c, t, cx, cy) { const d = deQuem(t.id); if (!d) { if (entrou.size) entrou.delete(t.id); return; } const [v, i] = d, n = performance.now(); if (!entrou.has(t.id)) entrou.set(t.id, n); const u = Math.min(1, Math.max(0, (n - entrou.get(t.id) - 250) / 700)), [x, y] = onde(v), [dx, dy, g] = giro(v, i, T0()), s = 1 - 0.22 * u, q = Math.hypot(cx - v.x, cy - v.y) < sc0().cell * 2 ? u : 0; c.translate(cx + (x - cx + dx) * q, cy + (y - cy + dy) * q); c.rotate((t.prop ? g : Math.sin(g) * 0.7) * q); c.scale(s, s); c.translate(-cx, -cy); }
  const naFrente = sc => { const o = new Set(); for (const v of sc.tors || []) v.pres.forEach((id, i) => { if (giro(v, i, T0())[3]) o.add(id); }); return o; };
  function funil(x, v, c, t) {
    const [X, Y] = onde(v), P = EL[v.el][1], H = altura(v), n = 17, q = Math.max(3, c * 0.13), nasc = Math.min(1, Math.max(0.15, (horaMesa() - v.nt) / 900)), D = (px, py, s, cor, al) => quad(x, Math.round(px / q) * q, Math.round(py / q) * q, s, cor, al);
    // o chão: a sombra, o anel de poeira e o que é sugado
    for (let i = 0; i < 40; i++) { const f = (t * 0.7 + h1(i, 7)) % 1, a = h1(i, 9) * TAU + f * 3.4, R = (v.r + 1.2) * c * (1 - f * 0.85) * nasc; D(X + Math.cos(a) * R, Y + Math.sin(a) * R * 0.5, q * (0.8 + f), i % 4 ? P[2] : P[0], f * 0.8); }
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + t * 3, R = v.r * c * 0.42 * nasc; D(X + Math.cos(a) * R, Y + Math.sin(a) * R * 0.45, q * 1.5, '#000000', 0.22); }
    for (let k = 0; k < n; k++) {
      const u = k / (n - 1), R = v.r * c * (0.24 + 0.78 * Math.pow(u, 1.25)) * nasc, sx = Math.sin(t * 1.7 + u * 3.2) * c * 0.28 * u, y = Y - u * H * nasc, m = Math.round(16 + R / q * 1.7);
      for (let i = 0; i < m; i++) { const a = i / m * TAU, g = a - t * (5.5 - u * 2.2) - u * 5, f = Math.sin(g * 2) * 0.5 + Math.sin(g * 5 + k) * 0.3 + h1(i % 7, k) * 0.4; if (f < -0.12) continue; const fr = Math.sin(a); D(X + sx + Math.cos(a) * R, y + fr * R * 0.3, q * (fr > 0 ? 1.25 : 1), f > 0.62 ? P[0] : f > 0.3 ? P[1] : f > 0.05 ? P[2] : P[3], (fr > 0 ? 0.74 : 0.42) * (u > 0.85 ? 0.75 : 1)); }
    }
    const roda = (i, vel, ex) => { const al = h1(i, 11), a = t * vel + i * 2.399, R = v.r * c * (0.4 + al * 0.72) * (ex || 1); return [X + Math.cos(a) * R + Math.sin(t * 1.7 + al * 3.2) * c * 0.28 * al, Y - al * H + Math.sin(a) * R * 0.32, Math.sin(a), al]; };
    if (v.el === 'fogo') { for (let i = 0; i < 60; i++) { const f = (t * (0.7 + h1(i, 2) * 0.5) + h1(i, 4)) % 1, a = h1(i, 6) * TAU + t * 4 + f * 4, R = v.r * c * (0.25 + f * 0.9); D(X + Math.cos(a) * R, Y - f * H * 1.15 + Math.sin(a) * R * 0.3, q * (1.6 - f), f < 0.35 ? '#fff0a0' : f < 0.65 ? '#ff9a2a' : '#c8381a', 1 - f * 0.7); } for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, h2 = c * (0.3 + 0.3 * Math.sin(t * 9 + i * 2.1)); for (let j = 0; j < h2; j += q) D(X + Math.cos(a) * v.r * c * 0.5, Y + Math.sin(a) * v.r * c * 0.22 - j, q * 1.2, j < h2 * 0.4 ? '#ffd25a' : '#f0641e', 0.9); } }
    if (v.el === 'agua') for (let i = 0; i < 60; i++) { const f = (t * 1.1 + h1(i, 2)) % 1, a = h1(i, 6) * TAU, R = v.r * c * (0.7 + f * 0.9); D(X + Math.cos(a) * R, Y - Math.sin(f * Math.PI) * H * (0.25 + h1(i, 3) * 0.5) + Math.sin(a) * R * 0.35, q * (i % 3 ? 0.8 : 1.3), i % 3 ? '#8fd0f4' : '#ffffff', 1 - f * 0.6); }
    if (v.el === 'gelo') for (let i = 0; i < 16; i++) { const [px, py, fr] = roda(i, 3.6, 1.12), s = q * (1.4 + h1(i, 8) * 1.6), g = t * 6 + i; for (let j = -2; j <= 2; j++) { const w = (3 - Math.abs(j)) * 0.5; D(px + Math.cos(g) * j * s * 0.8, py + Math.sin(g) * j * s * 0.8, s * w * 0.75, j < 0 ? '#ffffff' : '#a8dcf6', fr > 0 ? 1 : 0.6); } }
    if (v.el === 'raio') { const fr = Math.floor(t * 13); for (let i = 0; i < 6; i++) { if (h1(i, fr) < 0.35) continue; const a0 = h1(i, fr + 1) * TAU, al0 = h1(i, fr + 2); let px = X + Math.cos(a0) * v.r * c * (0.3 + al0 * 0.7), py = Y - al0 * H; for (let j = 0; j < 12; j++) { px += (h1(i * 13 + j, fr) - 0.5) * q * 5; py += q * (1.2 + h1(j, fr + i)); D(px, py, q * 2, '#4a7cff', 0.4); D(px, py, q * 0.9, '#ffffff', 1); } } }
    if (v.el === 'veneno') for (let i = 0; i < 26; i++) { const f = (t * 0.4 + h1(i, 2)) % 1, [px, py] = roda(i, 2.2, 1.2); D(px, py - f * c, q * (1 + f * 2), i % 2 ? '#b4e040' : '#6c9a2a', (1 - f) * 0.6); }
    // folhas, terra e lascas rodando
    for (let i = 0; i < 22; i++) { const [px, py, fr] = roda(i + 40, 3.1); if (fr > -0.2) D(px, py, q * (0.8 + h1(i, 1) * 0.8), ['#5c7a3a', '#6a5238', '#9a8a68', '#3c3428'][i % 4], 0.95); }
    if (arr && arr.id === v.id) { x.save(); x.globalAlpha = 0.9; x.strokeStyle = '#ffcf6a'; x.lineWidth = c * 0.06; x.setLineDash([c * 0.2, c * 0.14]); x.beginPath(); x.ellipse(X, Y, (v.r + 1.2) * c, (v.r + 1.2) * c, 0, 0, TAU); x.stroke(); x.restore(); }
  }
  { const f0 = GolpeArteMais.frenteExtra; GolpeArteMais.frenteExtra = (x, sc, c, t, gm) => { if (f0) f0(x, sc, c, t, gm); for (const v of sc.tors || []) funil(x, v, c, App.anim === false ? 0 : t); }; }
  { const p0 = GolpeArteCena.porCima; GolpeArteCena.porCima = sc => { const a = p0(sc); if (!sc.tors) return a; const o = new Set(a || []); for (const id of naFrente(sc)) o.add(id); return o; }; }
  return { EL, limpa, publico, nasce, puxar, anda, dano, acaba, tenta, sai, lista, elemento, down, move, up, noToken, onde, preso: id => !!deQuem(id), tem: sc => !!(sc && sc.tors && sc.tors.length) };
})();
