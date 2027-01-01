/* ---------------------------------------------------------------
   10i8p. O PINCEL DA DESTRUIÇÃO (lote 531, Shift+D). O mestre escolhe uma vez e pinta segurando o botão do mouse, até o Esc.
   · Destruição (só a marca, sem animação e sem som), Líquidos, Vivos (o elemento que não para) e a Borracha.
   · Uma pincelada = uma gravação e um Ctrl+Z. Os traços do mesmo tipo que se tocam viram uma mancha só (s.tz).
   · "Quebra também": o que estiver no caminho cai (parede, árvore, pilar). · "Quem pisa": só visual, ou o mestre é avisado
     quando alguém entra (ou começa a vez) ali, e resolve na janela de sempre. Fica na marca: s.f = { c: a condição, d: o tier }.
   · A corrente elétrica passa para toda poça que ela toca, de uma para a outra (s.ele).
   --------------------------------------------------------------- */
const Pincel = (() => {
  // [id, nome, 't' traço | 's' carimbos ao longo do caminho, a cor da prévia, a condição de quem pisa]
  const TIPOS = { d: ['Destruição', [['explosao', 'Explosão', 's', '#4a423e', ''], ['cratera', 'Cratera', 's', '#7a5c40', 'caido'], ['queimado', 'Queimado', 't', '#3a2c26', ''], ['raio', 'Rachado', 's', '#4a4450', ''], ['fenda', 'Fenda', 't', '#5a3f2c', 'caido'], ['rocha', 'Entulho', 't', '#8a7f72', 'lento'], ['gelo', 'Gelo', 't', '#b8def0', 'resfriado'], ['raizes', 'Raízes', 't', '#5c7a3a', 'emaranhado'], ['lascas', 'Lascas', 't', '#a07844', '']]],
    l: ['Líquidos', [['sangue', 'Sangue', 't', '#8a1018', ''], ['poca', 'Água', 't', '#4a90c8', 'molhado'], ['acido', 'Ácido', 't', '#9ed024', 'corroido'], ['lavap', 'Lava', 't', '#f0701e', 'fogo'], ['fel', 'Veneno', 't', '#8038a8', 'veneno'], ['iroma', 'Iroma', 't', '#7a0c26', ''], ['oleo', 'Óleo', 't', '#26222e', 'oleo'], ['gosma', 'Gosma', 't', '#60b042', 'lento'], ['seiva', 'Seiva', 't', '#9cb03a', 'lento'], ['snegro', 'Sangue negro', 't', '#1c1226', ''], ['sazul', 'Sangue azul', 't', '#245cd2', ''], ['souro', 'Sangue dourado', 't', '#e0a830', ''], ['tinta', 'Tinta', 't', '#e8407c', '']]],
    e: ['Dos golpes', [['blaster', 'Vala do blaster', 't', '#5a4028', '', { p: [['raspao', 1.25], ['queimado', 0.75]] }], ['raspao', 'Arrasto', 't', '#8a6844', ''], ['pancada', 'Pancada no chão', 's', '#6a5038', 'caido', { p: [['raio', 1.5], ['cratera', 1]] }], ['corte', 'Cortes', 's', '#2c2420', ''], ['pacto', 'Mão do pacto', 's', '#a02038', '', { p: [['veias', 1.5, '#e03048'], ['cratera', 0.85]] }], ['veias', 'Veias acesas', 't', '#e03048', '', { c: '#e03048' }], ['petalas', 'Pétalas', 't', '#f0a0c8', '', { c: '#f08cc0' }], ['erguido', 'Chão erguido', 't', '#9a8468', 'lento', { ex: { e: 'pedra', ruiu: 1 } }], ['consciencia', 'Chão sem cor', 's', '#a8a8b0', ''], ['circulo', 'Círculo mágico', 's', '#9678e6', '', { c: '#9678e6', so: 1 }], ['fios', 'Fios', 's', '#e8dcc0', 'preso'], ['sombra', 'Sombra', 't', '#241436', ''], ['tempo', 'Areia do tempo', 's', '#22d8ee', 'lento']]],
    v: ['Vivos', [['eletrica', 'Corrente elétrica', 't', '#7ac8ff', 'eletrizado'], ['chamas', 'Chamas', 't', '#ff8a2a', 'fogo'], ['geada', 'Geada', 't', '#d8f0ff', 'resfriado'], ['ventania', 'Ventania', 't', '#dcece4', 'ventania'], ['trevas', 'Trevas', 't', '#3a2458', 'cego']]],
    // (lote 569) o cenário que muda: o que cada um faz está em 10i9x2
    b: ['Desabar', [['teto', 'Teto que cai', 's', '#8a7f72', 'lento'], ['buraco', 'Buraco', 't', '#120c0c', ''], ['trinca', 'Chão trincado', 't', '#8a7a68', '']]],
    m: ['Terreno', [['muro', 'Muro de pedra', 't', '#a89c8a', ''], ['murogelo', 'Muro de gelo', 't', '#b4daf0', 'resfriado'], ['pilares', 'Pilares', 's', '#968874', '', { so: 1 }], ['espinhos', 'Espinhos', 't', '#7c6a58', 'lento'], ['elevado', 'Plataforma', 't', '#c8b48e', ''], ['fosso', 'Chão afundado', 't', '#4a3c34', ''], ['lama', 'Lama', 't', '#624a34', 'lento'], ['obsidiana', 'Pedra negra', 't', '#2a2438', '']]],
    n: ['Natureza', [['mata', 'Mata fechada', 't', '#4c8a3c', 'emaranhado'], ['flores', 'Flores', 't', '#e890b8', ''], ['neve', 'Neve', 't', '#e4eef8', 'lento'], ['areia', 'Areia', 't', '#e0be80', 'lento'], ['cristais', 'Cristais', 't', '#b28cff', ''], ['cogumelo', 'Cogumelos', 't', '#8c7aa8', 'veneno'], ['teias', 'Teias', 't', '#d8dae2', 'emaranhado'], ['podridao', 'Podridão', 't', '#5c6a30', 'veneno'], ['carne', 'Carne viva', 't', '#b04a54', '']]],
    u: ['Nuvens', [['nfumaca', 'Fumaça', 't', '#54515c', 'cego'], ['nnevoa', 'Névoa', 't', '#bcc6ce', ''], ['nvapor', 'Vapor', 't', '#d4e2ec', 'cego'], ['ngas', 'Gás que explode', 't', '#a0b436', 'sufocando'], ['nveneno', 'Veneno', 't', '#7436a0', 'veneno'], ['ntrovao', 'Trovão', 't', '#3a4266', 'eletrizado']]] };
  const ABAS = ['d', 'b', 'm', 'n', 'l', 'v', 'u', 'e'], SO_UM = /^(raspao|muro|murogelo)$/;      // (o que não se junta: o arrasto tem direção; o muro tem as paredes dele)
  const DE = Object.fromEntries(Object.entries(TIPOS).flatMap(([g, [, l]]) => l.map(x => [x[0], Object.assign({ id: x[0], n: x[1], j: x[2], c: x[3], cond: x[4], g }, x[5] ? { o: x[5] } : null)]))), TAMS = [[0.35, 'Fino'], [0.8, 'Pequeno'], [1.5, 'Médio'], [2.6, 'Grande'], [4.5, 'Enorme']], CONDS_P = ['', 'fogo', 'eletrizado', 'corroido', 'veneno', 'resfriado', 'gelo', 'molhado', 'oleo', 'lento', 'emaranhado', 'ventania', 'cego', 'sufocando', 'caido', 'atordoado'], MAXC = 40, MAXP = 700;
  let on = false, op = { t: 'sangue', aba: 'l', w: 0.8, q: false, f: false, c: null, bo: false, du: 0, sp: false, vs: false }, tr = null, el = null, ptr = null;
  try { const v = JSON.parse(localStorage.getItem('tinycats:pincel') || 'null'); if (v && DE[v.t]) op = Object.assign(op, { t: v.t, aba: TIPOS[v.aba] ? v.aba : DE[v.t].g, w: TAMS.some(x => x[0] === v.w) ? v.w : 0.8 }); } catch (e) { /* sem guardar */ }
  const guarda = () => { try { localStorage.setItem('tinycats:pincel', JSON.stringify({ t: op.t, aba: op.aba, w: op.w })); } catch (e) { /* sem guardar */ } };
  const sc0 = () => Store.scene(), toast = (x, o) => UI.toast(x, Object.assign({ key: 'pincel' }, o)), condAgora = () => (op.c == null ? DE[op.t].cond : op.c), efeito = () => (op.f ? { c: condAgora(), d: 2 } : null);

  /* ---------------- a geometria dos traços ---------------- */
  // os discos que cobrem a marca: [x, y, raio]
  function discos(s) { if (!Array.isArray(s.tz)) return [[s.x + s.w / 2, s.y + s.h / 2, Math.min(s.w, s.h) / 2]]; const l = []; for (const z of s.tz) for (let i = 1; i < z.length; i += 2) l.push([s.x + z[i], s.y + z[i + 1], z[0] / 2]); return l; }
  const doSeg = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, k = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(ax + dx * k - px, ay + dy * k - py); };
  const noTraco = (s, l, x, y, ex) => l.some(z => { const r = z[0] / 2 + (ex || 0); if (z.length < 5) return Math.hypot(s.x + z[1] - x, s.y + z[2] - y) <= r; for (let i = 3; i < z.length; i += 2) if (doSeg(x, y, s.x + z[i - 2], s.y + z[i - 1], s.x + z[i], s.y + z[i + 1]) <= r) return true; return false; });
  const dentro = (s, x, y) => (s.tz ? noTraco(s, s.tz, x, y) : Math.hypot(s.x + s.w / 2 - x, s.y + s.h / 2 - y) <= Math.min(s.w, s.h) / 2) && !(s.bo && noTraco(s, s.bo, x, y));
  const tocam = (a, b) => { if (a.x > b.x + b.w || b.x > a.x + a.w || a.y > b.y + b.h || b.y > a.y + a.h) return false; const B = discos(b); return discos(a).some(p => B.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < p[2] + q[2])); };
  // os pontos guardados: longe o bastante um do outro para a forma ficar igual
  function enxuga(p, w) { const m = Math.max(sc0().cell * 0.16, w * 0.22), l = [p[0]]; for (let i = 1; i < p.length; i++) if (i === p.length - 1 || Math.hypot(p[i][0] - l[l.length - 1][0], p[i][1] - l[l.length - 1][1]) >= m) l.push(p[i]); return l; }
  function monta(m, traços, ex) {      // traços em pontos do mapa: [[w, x, y…]]
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, w = 0; for (const z of traços) { w = z[0] / 2; for (let i = 1; i < z.length; i += 2) { x0 = Math.min(x0, z[i] - w); y0 = Math.min(y0, z[i + 1] - w); x1 = Math.max(x1, z[i] + w); y1 = Math.max(y1, z[i + 1] + w); } }
    x0 = Math.floor(x0); y0 = Math.floor(y0); return Object.assign({ id: uid('sh'), k: 'marca', m, x: x0, y: y0, w: Math.ceil(x1) - x0, h: Math.ceil(y1) - y0, s: '#000000', sw: 0, locked: true, seed: Math.floor(Math.random() * 99999) + 1, nt: Date.now(), tz: traços.map(z => z.map((v, i) => (i ? Math.round(v - (i % 2 ? x0 : y0)) : Math.round(v)))) }, ex);
  }
  const soltos = (s, l) => l.map(z => z.map((v, i) => (i ? v + (i % 2 ? s.x : s.y) : v))), conta = l => l.reduce((n, z) => n + z.length, 0);
  // corta em pedaços que cabem numa pintura
  function pedacos(p, w) { const L = MAXC * sc0().cell - w, out = [[]]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of p) { const a = Math.min(x0, q[0]), b = Math.min(y0, q[1]), c = Math.max(x1, q[0]), d = Math.max(y1, q[1]), u = out[out.length - 1]; if (u.length && (c - a > L || d - b > L || u.length > MAXP / 3)) { out.push([u[u.length - 1], q]); x0 = Math.min(u[u.length - 1][0], q[0]); x1 = Math.max(u[u.length - 1][0], q[0]); y0 = Math.min(u[u.length - 1][1], q[1]); y1 = Math.max(u[u.length - 1][1], q[1]); } else { u.push(q); x0 = a; y0 = b; x1 = c; y1 = d; } } return out; }

  /* ---------------- soltar o traço ---------------- */
  function quebra(p, w) {
    const c = sc0().cell, l = [p[0]]; for (const q of p) if (Math.hypot(q[0] - l[l.length - 1][0], q[1] - l[l.length - 1][1]) > c * 2.4) l.push(q); if (l.length < 2 || l[l.length - 1] !== p[p.length - 1]) l.push(p[p.length - 1]); if (l.length === 2 && Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]) < c * 0.7) { l[0] = [l[0][0] - c * 0.4, l[0][1]]; l[1] = [l[0][0] + c * 0.8, l[0][1]]; }
    let n = 0; for (let i = 1; i < l.length && i < 24; i++) n += GolpeEsp.cena.destroi(l[i - 1][0], l[i - 1][1], l[i][0], l[i][1], Math.max(0.5, w / c * 0.8)); if (/^(queimado|chamas|lavap)$/.test(op.t)) { const pa = Math.max(1, Math.ceil(l.length / 4)); for (let i = 0; i < l.length; i += pa) Marcas.mundo(sc0(), 'queimado', l[i][0], l[i][1], Math.max(w / 2, c * 0.6)); } return n;
  }
  const temAgua = s => s.m === 'poca';
  // a corrente corre por todas as poças que se tocam
  function eletrifica(f) { const l = sc0().shapes.filter(s => s.k === 'marca' && (temAgua(s) || s.m === 'eletrica')), fila = l.filter(s => s.m === 'eletrica' || s.ele), ja = new Set(fila.map(s => s.id)); let n = 0; while (fila.length) { const a = fila.pop(); for (const b of l) if (!ja.has(b.id) && tocam(a, b)) { ja.add(b.id); fila.push(b); if (temAgua(b)) { Store.upd('shapes', b.id, Object.assign({ ele: 1 }, f ? { f: Object.assign({}, f, { c: 'eletrizado' }) } : null)); n++; } } } return n; }
  function solta(p, w) {
    const T = DE[op.t], c = sc0().cell, f = efeito(), rd = sc0().turn && sc0().turn.on ? sc0().turn.round || 1 : 0, du = op.du ? (rd ? { ateR: rd + op.du } : { ateT: Date.now() + op.du * 12000 }) : null, antes = new Set(sc0().shapes.map(s => s.id)); let n = 0, ele = 0, novas = []; if (op.bo) return apaga(p, w);
    Store.tx('Pincel: ' + T.n, () => {
      if (op.q) n = quebra(p, w);
      const O = T.o || {}, partes = O.p || [[T.id, 1, O.c]], base = (cor, m) => Object.assign({ pin: 1 }, du, op.sp && Destruicao.PODE.has(T.id) ? { sp: 1 } : null, op.vs && Destruicao.MURO.test(T.id) ? { vs: 1 } : null, f && m === partes.length - 1 ? { f } : null, cor ? { c: cor } : null, O.ex), grau = Math.round(Math.atan2(p[p.length - 1][1] - p[0][1], p[p.length - 1][0] - p[0][0]) * 180 / Math.PI);
      if (T.j === 's') { let u = null, k = 0; const pa = Math.max(c * 0.5, w * (O.so ? 1.1 : 0.8)); for (const q of p) if (!u || Math.hypot(q[0] - u[0], q[1] - u[1]) >= pa) { if (k++ > 40) break; u = q; partes.forEach(([m, z, cor], mi) => { const r = w / 2 * z * (O.so ? 1 : 0.95 + Math.random() * 0.3); Store.add('shapes', Object.assign({ id: uid('sh'), k: 'marca', m, x: Math.round(q[0] - r), y: Math.round(q[1] - r), w: Math.round(r * 2), h: Math.round(r * 2), s: '#000000', sw: 0, locked: true, seed: Math.floor(Math.random() * 99999) + 1, nt: Date.now() }, base(cor, mi))); }); } }
      else partes.forEach(([m, z, cor], mi) => { const W = w * z, ex = Object.assign(base(cor, mi), m === 'raspao' ? { g: { dir: grau } } : null); for (const q of pedacos(enxuga(p, W), W)) {
        let traços = [[W].concat(...q)], s = monta(m, traços, ex); const igual = JSON.stringify(ex.f || null);
        // o que é igual e encosta vira uma mancha só (a que a borracha já cortou fica como está; o arrasto tem direção, e fica à parte)
        if (!SO_UM.test(m)) for (const v of sc0().shapes.slice()) if (v.k === 'marca' && v.m === m && v.tz && !v.bo && JSON.stringify(v.f || null) === igual && !v.ateR === !ex.ateR && !v.ateT === !ex.ateT && !v.sp === !ex.sp && conta(v.tz) + conta(traços) < MAXP && Math.max(s.x + s.w, v.x + v.w) - Math.min(s.x, v.x) <= MAXC * c && Math.max(s.y + s.h, v.y + v.h) - Math.min(s.y, v.y) <= MAXC * c && tocam(s, v)) { traços = soltos(v, v.tz).concat(traços); s = monta(m, traços, Object.assign({}, ex, { seed: v.seed }, v.ele || s.ele ? { ele: 1 } : null)); Store.del('shapes', v.id); }
        Store.add('shapes', s);
      } });
      if (T.id === 'eletrica' || T.id === 'poca') ele = eletrifica(T.id === 'eletrica' ? f : null);
      novas = sc0().shapes.filter(s => !antes.has(s.id)); Destruicao.pintou(novas, enxuga(p, w));
    });
    Destruicao.depois(novas);
    if (T.id === 'eletrica' && ele) toast(ele === 1 ? 'A corrente passou para a poça.' : `A corrente passou para ${ele} poças.`, { action: 'Desfazer', run: Tools.undo });
  }
  // a borracha: vale para tudo o que é marca no chão, menos o que saiu do cenário. Sobrou nada: a marca sai
  function apaga(p, w) {
    const sc = sc0(), e = monta('sangue', [[w].concat(...enxuga(p, w))], null), alvo = sc.shapes.filter(s => s.k === 'marca' && s.m !== 'cenario' && s.m !== 'lajes' && tocam(s, e)); if (!alvo.length) return;
    Store.tx('Borracha', () => { for (const s of alvo) { const bo = (s.bo || []).concat(soltos(e, e.tz).map(z => z.map((v, i) => (i ? Math.round(v - (i % 2 ? s.x : s.y)) : v)))), n = Object.assign({}, s, { bo, id: s.id + '?' }), D = discos(s), some = D.every(([x, y, r]) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]].every(([a, b]) => !dentro(n, x + a * r * 0.85, y + b * r * 0.85))); if (some || bo.length > 60) Store.del('shapes', s.id); else Store.upd('shapes', s.id, { bo }); } });
  }

  /* ---------------- o mouse ---------------- */
  const ativa = () => on;
  function down(p) { if (!on) return false; tr = { p: [[p.x, p.y]], cena: Store.S.current }; ptr = p; Render.request(); return true; }
  function move(p) { if (!on) return false; ptr = { x: p.x, y: p.y }; if (tr) { const u = tr.p[tr.p.length - 1]; if (Math.hypot(p.x - u[0], p.y - u[1]) > sc0().cell * 0.08) tr.p.push([p.x, p.y]); } Render.request(); return true; }
  function up() { if (!on || !tr) return false; const t = tr; tr = null; if (t.cena === Store.S.current) { try { solta(t.p, op.w * sc0().cell); pinta(); } catch (e) { console.error(e); } } Render.request(); return true; }
  function desenhar(ctx, px, sc) {
    if (!on) return; const w = op.w * sc.cell, cor = op.bo ? '#ffffff' : DE[op.t].c; ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
    if (tr) { ctx.globalAlpha = op.bo ? 0.35 : 0.72; ctx.strokeStyle = cor; ctx.lineWidth = w; ctx.beginPath(); tr.p.forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q))); if (tr.p.length < 2) ctx.lineTo(tr.p[0][0] + 0.01, tr.p[0][1]); ctx.stroke(); }
    if (ptr) { ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(ptr.x, ptr.y, w / 2, 0, TAU); ctx.lineWidth = 3.5 * px; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.stroke(); ctx.lineWidth = 1.8 * px; ctx.strokeStyle = op.bo ? '#ffffff' : '#ffcf6a'; if (op.bo) ctx.setLineDash([6 * px, 5 * px]); ctx.stroke(); } ctx.restore();
  }

  /* ---------------- a barra ---------------- */
  const amostras = new Map();
  function amostra(id) {      // um pedacinho pintado de verdade
    if (!amostras.has(id)) { const T = DE[id], cv = document.createElement('canvas'); cv.width = 46; cv.height = 30; const g = cv.getContext('2d'); g.fillStyle = '#6f8a4c'; g.fillRect(0, 0, 46, 30); if (T.g === 'u') Destruicao.figura(g, id, 46, 30); else try { for (const [m, z, cor] of (T.o && T.o.p) || [[id, 1, T.o && T.o.c]]) { const s = Object.assign(T.j === 's' ? { m, x: 89 - 41 * z, y: 89 - 41 * z, w: 82 * z, h: 82 * z, seed: 11 } : { m, x: 20, y: 40, w: 150, h: 80, seed: 11, tz: [[58 * z, 30, 46, 74, 34, 118, 46]], g: { dir: 0 } }, cor ? { c: cor } : null, T.o && T.o.ex), a = MarcasArte.pintar(s, { cell: 64, cols: 9, rows: 9, shapes: [], tokens: [] }, 1); g.drawImage(a.cv, 23 - ((s.x + s.w / 2) * a.k - a.X0), 15 - ((s.y + s.h / 2) * a.k - a.Y0)); } } catch (e) { g.fillStyle = T.c; g.fillRect(10, 8, 26, 14); } amostras.set(id, cv.toDataURL()); } return amostras.get(id);
  }
  function pinta() {
    if (!on) { if (el) el.remove(); el = null; return; } const st = document.getElementById('stage') || document.body, T = DE[op.t];
    if (!el) { el = h('div', { class: 'pin', id: 'pincel', role: 'toolbar', 'aria-label': 'Pincel da destruição', 'data-sem-tags': '' }); el.addEventListener('pointerdown', e => e.stopPropagation()); st.append(el); }
    const bt = (t, v, run, cls, id) => h('button', { type: 'button', class: 'emp-p' + (v ? ' on' : '') + (cls ? ' ' + cls : ''), 'aria-pressed': v ? 'true' : 'false', id, text: t, onclick: () => { run(); guarda(); pinta(); Render.request(); } });
    el.replaceChildren(
      h('div', { class: 'pin-l' }, ABAS.map(k => [k, TIPOS[k]]).map(([k, [n]]) => bt(n, !op.bo && op.aba === k, () => { op.aba = k; op.bo = false; if (DE[op.t].g !== k) { op.t = TIPOS[k][1][0][0]; op.c = null; } }, '', 'pin-aba-' + k)), bt('Borracha', op.bo, () => { op.bo = !op.bo; }, '', 'pin-borracha'), h('span', { class: 'pin-vao' }), h('button', { type: 'button', class: 'ge-b', id: 'pin-volta', text: 'Desfazer', onclick: () => Tools.undo() }), h('button', { type: 'button', class: 'ge-b prim', id: 'pin-pronto', text: 'Pronto', onclick: fechar })),
      op.bo ? h('p', { class: 'pin-n', text: 'Passe por cima do que quer apagar. Vale para qualquer marca no chão.' }) : h('div', { class: 'pin-ts' }, TIPOS[op.aba][1].map(x => h('button', { type: 'button', class: 'pin-t' + (op.t === x[0] ? ' on' : ''), 'data-pin': x[0], 'aria-pressed': op.t === x[0] ? 'true' : 'false', onclick: () => { op.t = x[0]; op.c = null; guarda(); pinta(); } }, h('img', { src: amostra(x[0]), alt: '', width: 46, height: 30 }), h('span', { text: x[1] })))),
      h('div', { class: 'pin-l' }, h('span', { class: 'pin-r', text: 'Tamanho' }), TAMS.map(([w, n]) => h('button', { type: 'button', class: 'pin-w' + (op.w === w ? ' on' : ''), 'data-w': w, title: n, 'aria-label': n, 'aria-pressed': op.w === w ? 'true' : 'false', onclick: () => { op.w = w; guarda(); pinta(); Render.request(); } }, h('i', { style: { width: 6 + w * 5 + 'px', height: 6 + w * 5 + 'px' } }))),
        ...(op.bo ? [] : [h('span', { class: 'pin-vao' }),  h('span', { class: 'pin-r', text: 'Quem pisa:' }), bt('Só visual', !op.f, () => { op.f = false; }, '', 'pin-visual'), bt('Leva efeito', op.f, () => { op.f = true; }, '', 'pin-efeito'),
          op.f ? h('select', { class: 'in', id: 'pin-cond', 'aria-label': 'O que acontece com quem pisa', onchange: e => { op.c = e.target.value; } }, CONDS_P.map(c => h('option', { value: c, selected: condAgora() === c, text: c ? (COND_BY_ID[c] || { n: c }).n : 'Só dano' }))) : null].filter(Boolean))),
      ...(op.bo ? [] : [h('div', { class: 'pin-l', id: 'pin-mais' }, h('span', { class: 'pin-r', text: 'Dura' }), [[0, 'Até apagar'], [3, '3 rodadas'], [6, '6 rodadas']].map(([d, n]) => bt(n, op.du === d, () => { op.du = d; }, '', 'pin-du' + d)), ...(Destruicao.PODE.has(op.t) ? [bt(op.sp ? 'Se espalha a cada rodada' : 'Fica do tamanho que pintar', op.sp, () => { op.sp = !op.sp; }, '', 'pin-espalha')] : []), h('span', { class: 'pin-vao' }), bt(op.q ? 'Quebra o caminho' : 'Não quebra nada', op.q, () => { op.q = !op.q; }, '', 'pin-quebra'), ...(Destruicao.MURO.test(op.t) ? [bt(op.vs ? 'Tapa a visão' : 'Dá para ver por cima', op.vs, () => { op.vs = !op.vs; }, '', 'pin-visao')] : []), Destruicao.trincas().length ? h('button', { type: 'button', class: 'ge-b', id: 'pin-cede', text: 'O chão trincado cede', onclick: () => { Destruicao.cede(); pinta(); } }) : null, Destruicao.quem().length ? h('button', { type: 'button', class: 'ge-b', id: 'pin-cresce', text: 'Espalhar agora', onclick: () => Destruicao.espalha(Destruicao.quem().map(s => s.id)) }) : null)]));
  }
  function abrir() { if (!isGM()) return; if (on) return fechar(); for (const M of [EfeitosMestre, Arremesso, GolpeEsp, Portais]) if (M.ativa && M.ativa()) M.cancelar(); on = true; document.body.classList.add('pin-aberto'); pinta(); Render.request(); }
  function fechar() { if (!on) return false; on = false; tr = null; ptr = null; document.body.classList.remove('pin-aberto'); pinta(); Render.request(); return true; }
  document.addEventListener('keydown', e => { if (on && e.key === 'Escape' && !UI.modalOpen()) { e.preventDefault(); e.stopPropagation(); if (tr) { tr = null; Render.request(); } else fechar(); } }, true);

  /* ---------------- quem pisa (o mestre é avisado e resolve) ---------------- */
  const antes = new Map(); let cena = null, vez = '', tm = 0;
  const janela = (t, s) => { const T = Marcas.TIPOS[s.ele ? 'eletrica' : s.m] || { n: 'O chão' }; ChefeMec.janela([{ mec: { k: 'arremesso', n: s.ele ? 'Poça eletrificada' : T.n, dn: s.f.d || 2, c: s.f.c || '', de: '', jv: 1, sd: 1 } }], null, [{ t: Store.get('tokens', t.id) || t, nota: 'está no chão' }]); };
  function olha() {
    const sc = sc0(); if (!sc || !isGM()) return; const nova = cena !== sc.id; if (nova) { antes.clear(); cena = sc.id; } const l = sc.shapes.filter(s => s.k === 'marca' && s.f), tn = sc.turn, cur = tn && tn.on ? tn.list.find(x => x.id === tn.cur) : null, v = cur ? tn.round + ':' + cur.id : '', virou = !nova && v && v !== vez; vez = v; if (!l.length) { antes.clear(); return; }
    for (const t of sc.tokens) { if (t.prop || t.hidden || t.conds.includes('morto') || t.conds.includes('voando') || t.flu || Tornado.preso(t.id)) continue; const [x, y] = tokC(t, sc), s = l.slice().reverse().find(q => dentro(q, x, y)), id = s ? (s.ele ? 'eletrica' : s.m) : '', ant = antes.get(t.id); antes.set(t.id, id); if (nova || ant === undefined || !s) continue; const suaVez = virou && (cur.token === t.id || (cur.toks || []).includes(t.id)); if (id === ant && !suaVez) continue;
      const nm = s.ele ? 'poça eletrificada' : (Marcas.TIPOS[s.m] || {}).n; UI.toast(`${tokName(t)} ${id === ant ? 'começa a vez em cima de' : 'pisou em'}: ${nm}.`, { key: 'pin-' + t.id, long: true, action: 'Resolver', run: () => janela(t, s) }); }
  }
  Store.on('commit', () => { clearTimeout(tm); tm = setTimeout(olha, 500); }); Store.on('scene', () => { clearTimeout(tm); tm = setTimeout(olha, 900); });
  return { abrir, fechar, ativa, down, move, up, desenhar, dentro, discos, tocam, monta, solta, DE, op, get tr() { return tr; } };
})();
