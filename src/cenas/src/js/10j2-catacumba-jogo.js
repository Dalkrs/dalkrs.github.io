/* ---------------------------------------------------------------
   10j2. A CATACUMBA EM JOGO (lote 570) — o que o plano (10h7) faz na cena: põe as armadilhas, as chaves, os enigmas, os objetos e o
   perseguidor no mapa; avisa o mestre quando alguém entra, pisa ou chega perto; e faz acontecer quando ele manda.
   Nada dispara sozinho. Tudo mora em sc.cat, que só o mestre recebe; o que aparece no mapa (marcas, objetos, portas) é de todos.
   --------------------------------------------------------------- */
const CatacumbaJogo = (() => {
  const B = CatacumbaBase, sc0 = () => Store.scene(), T = id => (id ? Store.get('tokens', id) : null), toast = (x, o) => UI.toast(x, Object.assign({ long: true }, o)), cat = sc => (sc || sc0() || {}).cat || null, h1 = GolpeArte.h1, um = l => l[Math.floor(Math.random() * l.length)];
  const perna = l => (l.length < 3 ? l.join(' e ') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1]), nomes = l => perna(l.map(tokName)), rodada = () => { const t = sc0().turn; return t && t.on ? t.round || 1 : 0; };
  const heroi = t => !t.prop && !t.conds.includes('morto') && !(t.conds.includes('banido')) && (!!t.owner || t.lado === 'Aliado' || (typeof PainelBarras !== 'undefined' && PainelBarras.deJogador && !!PainelBarras.deJogador(t)));
  const em = t => { const sc = sc0(), [x, y] = tokC(t, sc); return [x / sc.cell, y / sc.cell]; }, salaEm = (C, x, y) => C.salas.findIndex(s => x >= s.x && y >= s.y && x < s.x + s.w && y < s.y + s.h), naSala = i => { const s = cat().salas[i]; return sc0().tokens.filter(t => !t.prop && !t.conds.includes('morto') && !(cat().per && cat().per.tk === t.id) && (([x, y]) => x >= s.x && y >= s.y && x < s.x + s.w && y < s.y + s.h)(em(t))); };
  // muda o plano da cena (dentro de uma gravação)
  const muda = fn => { const C = JSON.parse(JSON.stringify(cat())); fn(C); Store.scn({ cat: B.limpaCena(C) }); }, grava = (rot, fn) => Store.tx(rot, () => muda(fn));
  const efeito = (id, x, y, r) => { const c = sc0().cell; try { EfeitosMestre.lancar(id, x * c, y * c, { r: r || 1.2, f: 'circ', semUso: true }); } catch (e) { console.warn(e); } };
  // o pincel, sem abrir a barra dele
  function pincel(k, pts, w, o) { const c = sc0().cell, op = Pincel.op, g = Object.assign({}, op), antes = new Set(sc0().shapes.map(s => s.id)); Object.assign(op, { t: k, w, q: false, f: false, c: null, bo: false, du: 0, sp: false, vs: false }, o); try { Pincel.solta(pts.map(p => [p[0] * c, p[1] * c]), w * c); } finally { Object.assign(op, g); } return sc0().shapes.filter(s => !antes.has(s.id)).map(s => s.id); }
  const janela = (l, n, nota, d, c) => { l = l.map(t => T(t.id)).filter(Boolean); if (l.length) ChefeMec.janela([{ mec: { k: 'arremesso', n, dn: clamp(d, 1, 5), c: c || '', de: '', jv: 1, sd: 1 } }], null, l.map(t => ({ t, nota }))); };
  const poeCond = (l, c) => { if (!c || !COND_BY_ID[c]) return; Store.tx(COND_BY_ID[c].n, () => l.forEach(t => { const k = T(t.id); if (k && !k.conds.includes(c)) Store.upd('tokens', k.id, { conds: k.conds.concat(c) }); })); };
  const leva = (l, n, nota, d, c) => { if (!l.length) return; if (d > 0) return janela(l, n, nota, d, c); if (c && COND_BY_ID[c]) toast(`${n}: ${nomes(l)}.`, { key: 'cat-cond', action: 'Pôr ' + COND_BY_ID[c].n, run: () => poeCond(l, c) }); };
  const texto = t => { if (t) Store.scn(RegiaoEfeitos.passa({ k: 'texto', t: String(t).slice(0, 160) })); }, som = k => { try { Som.momento(k); } catch (e) { /* sem som */ } Store.scn({ momSom: { k, n: Date.now() } }); };

  /* ================= pôr tudo no mapa (quando a cena nasce) ================= */
  const GL = 4;
  // os símbolos do chão que escolhe: um caminho seguro entre as portas, e o resto sorteado
  function glifos(z, s) {
    const r = mulberry(z.sd || 1), g = Array.from({ length: s.w * s.h }, () => { const v = Math.floor(r() * (GL - 1)); return r() < 0.1 ? z.ce : v >= z.ce ? v + 1 : v; }), P = bocas(s), al = alvoLajes(s, P); P.push(al); let [x, y] = P[0]; g[y * s.w + x] = z.ce;
    for (const [a, b] of P.slice(1)) { let n = 0; while ((x !== a || y !== b) && n++ < 200) { const dx = Math.sign(a - x), dy = Math.sign(b - y); if (r() < 0.22 && n < 40) { const q = r() < 0.5 ? [r() < 0.5 ? 1 : -1, 0] : [0, r() < 0.5 ? 1 : -1]; x = clamp(x + q[0], 0, s.w - 1); y = clamp(y + q[1], 0, s.h - 1); } else if (dx && (!dy || r() < 0.5)) x += dx; else y += dy; g[y * s.w + x] = z.ce; } } return g;
  }
  // a casa de dentro de cada boca
  const bocas = s => (s.bo || []).map(b => { const v = b[0] === b[2], x = v ? (b[0] <= s.x ? 0 : s.w - 1) : Math.min(b[0], b[2]) - s.x, y = v ? Math.min(b[1], b[3]) - s.y : b[1] <= s.y ? 0 : s.h - 1; return [clamp(Math.round(x), 0, s.w - 1), clamp(Math.round(y), 0, s.h - 1)]; });
  const alvoLajes = (s, P) => { let m = null; for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) { const d = Math.min(...P.map(p => Math.abs(p[0] - i) + Math.abs(p[1] - j))); if (!m || d > m[0]) m = [d, i, j]; } return [m[1], m[2]]; };
  function monta(sc, P, V) {
    const C = JSON.parse(JSON.stringify(P)), c = sc.cell, at = (i, j) => (i >= 0 && j >= 0 && i < V.W && j < V.H ? +V.grade[j * V.W + i] : 0), chao = v => v === 1 || v === 2 || v === 5 || v === 6, oc = new Set(), casas = t => { const [w, hh] = tokWH(t), l = []; for (let b = 0; b < Math.ceil(hh - 0.01); b++) for (let a = 0; a < Math.ceil(w - 0.01); a++) l.push(Math.floor(t.x / c + 0.01 + a) + ',' + Math.floor(t.y / c + 0.01 + b)); return l; }; for (const t of sc.tokens) casas(t).forEach(k => oc.add(k));
    const livre = (x, y, n) => { for (let b = 0; b < (n || 1); b++) for (let a = 0; a < (n || 1); a++) if (!chao(at(x + a, y + b)) || oc.has((x + a) + ',' + (y + b))) return false; return true; }, perto = (x, y, n, D) => { for (let d = 0; d <= (D || 5); d++) for (let b = -d; b <= d; b++) for (let a = -d; a <= d; a++) if (Math.max(Math.abs(a), Math.abs(b)) === d && livre(x + a, y + b, n)) return [x + a, y + b]; return null; };
    const tira = (x, y) => { sc.tokens = sc.tokens.filter(t => { if (!t.prop || t.cena || t.gera || t.prop === 'saida' || t.prop === 'entrada') return true; return !casas(t).includes(x + ',' + y); }); oc.delete(x + ',' + y); };
    const poe = (id, x, y, n, ex, naMarra) => { if (!Props.P[id]) id = 'interesse'; n = n || Props.P[id].size || 1; if (naMarra) { for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) tira(x + a, y + b); } const q = naMarra ? [x, y] : perto(x, y, n) || (n > 1 ? perto(x, y, 1) : null); if (!q) return null; const t = Props.novo(sc, id, q[0] * c, q[1] * c, n, false); Object.assign(t, ex); sc.tokens.push(t); casas(t).forEach(k => oc.add(k)); return t; };
    C.salas.forEach((s, i) => { const v = (V.salas || []).find(q => q.mi === i); s.bo = v && v.bo ? v.bo : []; }); const meio = s => [Math.floor(s.x + s.w / 2), Math.floor(s.y + s.h / 2)], paredeDe = i => sc.walls.find(w => w.lg === i);
    // os enigmas (primeiro: eles limpam o chão da sala)
    C.salas.forEach((s, i) => {
      const z = s.pz; if (!z) return; z.tk = []; const [mx, my] = meio(s), cantos = [[s.x + 1, s.y + 1], [s.x + s.w - 2, s.y + 1], [s.x + s.w - 2, s.y + s.h - 2], [s.x + 1, s.y + s.h - 2]];
      if (z.k === 'lajes') { const g = glifos(z, s); for (let b = 0; b < s.h; b++) for (let a = 0; a < s.w; a++) tira(s.x + a, s.y + b); z.gr = [s.x, s.y, s.w, s.h]; sc.shapes.push({ id: uid('sh'), k: 'marca', m: 'lajes', x: s.x * c, y: s.y * c, w: s.w * c, h: s.h * c, s: '#000000', sw: 0, locked: true, seed: z.sd || 1, nt: Date.now(), gl: g.map((v, n) => (chao(at(s.x + n % s.w, s.y + Math.floor(n / s.w))) ? v : 9)).join(''), gw: s.w }); const al = alvoLajes(s, bocas(s)), t = poe('alavanca', s.x + al[0], s.y + al[1], 1, { est: 'baixo', name: 'Alavanca' }, true); z.tk = [t.id]; }
      if (z.k === 'tochas') z.tk = cantos.map(([x, y], n) => { const t = poe('braseiro', x, y, 1, { name: 'Braseiro ' + (n + 1) }, true); t.light = Object.assign({}, t.light || { bright: 1, dim: 3, c: '#ffb060' }, { on: false }); return t.id; });
      if (z.k === 'alavancas') z.tk = [-1, 0, 1].map((d, n) => poe('alavanca', clamp(mx + d * (s.w >= 5 ? 2 : 1), s.x, s.x + s.w - 1), s.y, 1, { est: 'baixo', name: 'Alavanca ' + (n + 1) }, true).id);
      if (z.k === 'estatuas' || z.k === 'placas') { const n = z.k === 'estatuas' ? 3 : z.n || 3, L = [[s.x + 1, my], [s.x + s.w - 2, my], [mx, s.y + 1], [mx, s.y + s.h - 2], [mx, my], [s.x + 1, s.y + 1]].slice(0, n); z.pl = L.map(([x, y]) => { poe('placaPressao', x, y, 1, { name: 'Placa', est: 'disparada', hidden: false }, true); return [x, y]; }); if (z.k === 'estatuas') z.tk = [[s.x, s.y], [s.x + s.w - 1, s.y], [s.x + s.w - 1, s.y + s.h - 1]].map(([x, y], k) => { const t = poe('estatua', x, y, 1, { name: 'Estátua ' + (k + 1) }); return t ? t.id : ''; }).filter(Boolean); }
      if (z.k === 'galeria' && z.ab != null) { const w = paredeDe(z.ab), pz = typeof EscudoCenas !== 'undefined' && EscudoCenas.criarPuzzle ? EscudoCenas.criarPuzzle(z.g || 'cadeado', (s.nm || 'Enigma') + ' (' + sc.name + ')') : null; if (w && pz) w.pz = pz; }
    });
    // as armadilhas
    C.arm = C.arm.map(a => { const A = B.ARM[a.k], q = poe(A[1], a.x, a.y, 0, { name: A[0], hidden: true, notes: `Quem repara vê: ${A[2]}. Para desarmar: ${A[3]}.` }); if (!q) return null; if (q.est !== undefined || (Props.P[q.prop] || {}).armadilha) q.est = (Props.P[q.prop] || {}).armadilha ? 'armada' : q.est; if (a.k === 'mimico') q.hidden = false; return Object.assign({}, a, { tk: q.id, x: Math.round(q.x / c), y: Math.round(q.y / c) }); }).filter(Boolean);
    // as portas: a chave de cada uma
    C.ch = []; C.ligas.forEach((l, i) => { const w = paredeDe(i); if (!w) return; if (l[2] === 'trancada') { w.locked = true; w.fech = 'dificil'; const s = C.salas[l[3]]; if (s) { const k = poe(Props.P.chave ? 'chave' : 'bau', meio(s)[0] + 1, meio(s)[1] + 1, 1, { name: 'Chave da porta: ' + B.nomeLiga(C, l), hidden: true, notes: 'Abre a porta entre ' + B.nomeLiga(C, l) + '.' }); if (k) C.ch.push([k.id, i]); } } if (l[2] === 'puzzle') { w.locked = true; w.fech = 'absoluto'; } });
    // as pistas
    for (const s of C.salas) { const z = s.pz; if (!z) continue;
      const sd = C.salas[z.di]; if (sd) { const [x, y] = meio(sd); poe(Props.P.diario ? 'diario' : 'interesse', x - 1, y, 1, { name: 'Pista do enigma', hidden: true, notes: B.pista(z) }); }
    }
    for (const t of sc.tokens) if (!t.prop && !t.owner) t.hidden = true;      // (o chefe nasce escondido: o mestre revela)
    // os eventos com objeto, e o perseguidor
    for (const s of C.salas) if (s.ev && B.EV[s.ev.k].g === 't') { const E = B.EV[s.ev.k], [x, y] = meio(s), t = poe(E.p, x, y, 0, { name: s.ev.nm || E.n, notes: E.d }); if (t) s.ev.tk = [t.id]; }
    if (C.per && C.salas[C.per.s]) { const s = C.salas[C.per.s], t = newToken(sc, (s.x + s.w / 2 - 0.5) * c, (s.y + s.h / 2 - 0.5) * c, { name: C.per.nm, color: '#3a2250' }); t.hidden = true; t.lado = 'Inimigo'; sc.tokens.push(t); C.per.tk = t.id; }
    sc.cat = B.limpaCena(C); return sc;
  }

  /* ================= fazer acontecer ================= */
  function efeitoArm(k, x, y, r, ids, sala) {
    const fx = B.ARM[k][7]; if (fx === 'teto') { pincel('teto', [[x, y]], r * 1.6); return 'teto'; } if (fx === 'acido') pincel('acido', [[x - r * 0.5, y], [x, y], [x + r * 0.5, y]], r * 1.3, { f: true }); else if (fx === 'gas') pincel('nveneno', [[x - r * 0.5, y], [x, y], [x + r * 0.5, y]], r * 1.4, { du: 3, f: true }); else if (fx === 'teia') pincel('teias', [[x - r * 0.4, y], [x + r * 0.4, y]], r * 1.4, { f: true }); else if (fx === 'rede') efeito('agulhas', x, y, r);
    else if (fx === 'buraco') { pincel('buraco', [[x, y]], 1.7); return 'buraco'; } else if (fx === 'escuro') { pincel('trevas', [[x - r * 0.5, y], [x, y], [x + r * 0.5, y]], r * 1.5, { du: 6 }); apagaLuzes(x, y, r + 2); } else if (fx === 'maldicao') efeito('sombra', x, y, 1.4); else if (fx === 'alarme') { som('sino'); if (cat().per) { andaPer(2); } }
    else if (fx === 'grade') { if (sala >= 0) Store.tx('As grades descem', () => fecha(sala)); som('tremor'); }
    else if (fx === 'troca') { const C = cat(), l = C.salas.map((s, i) => i).filter(i => i !== sala && !['entrada', 'descida', 'chefe'].includes(C.salas[i].pp)), i = um(l.length ? l : [0]), s = C.salas[i]; efeito('circulo', x, y, 1.2); efeito('circulo', s.x + s.w / 2, s.y + s.h / 2, 1.2); levaPara(ids.map(T).filter(Boolean), i, 'O círculo troca de lugar'); } else efeito(fx, x, y, r); return '';
  }
  const apagaLuzes = (x, y, r) => { const c = sc0().cell, l = sc0().tokens.filter(t => t.prop && t.light && t.light.on !== false && Math.hypot(em(t)[0] - x, em(t)[1] - y) < r); if (l.length) Store.tx('As luzes apagam', () => l.forEach(t => Store.upd('tokens', t.id, { light: Object.assign({}, t.light, { on: false }) }))); void c; return l.map(t => t.id); };
  function dispara(id, ids) {
    const C = cat(), a = C && C.arm.find(q => q.id === id); if (!a || !isGM()) return; const A = B.ARM[a.k], t = T(a.tk), x = t ? em(t)[0] : a.x + 0.5, y = t ? em(t)[1] : a.y + 0.5, r = A[6] === 'um' ? 1 : A[6], sala = (() => { const q = (ids || []).map(T).filter(Boolean)[0], p = q ? em(q) : [x, y], i = salaEm(C, ...p); return i >= 0 ? i : maisPerto(C, x, y); })();
    Store.tx(A[0], () => { muda(P => { P.arm.find(q => q.id === id).st = 1; }); if (t) Store.upd('tokens', t.id, Object.assign({ hidden: false }, (Props.P[t.prop] || {}).armadilha ? { est: 'disparada' } : null)); });
    let l = A[6] === 'um' ? (ids || []).map(T).filter(Boolean) : sc0().tokens.filter(q => !q.prop && !q.conds.includes('morto') && !q.conds.includes('voando') && Math.hypot(em(q)[0] - x, em(q)[1] - y) < r + 0.35); if (!l.length && A[6] === 'um') l = sc0().tokens.filter(q => !q.prop && Math.hypot(em(q)[0] - x, em(q)[1] - y) < 1.1).slice(0, 1);
    const q = efeitoArm(a.k, x, y, r, l.map(z => z.id), sala); if (q) return; if (A[4] || A[5]) setTimeout(() => leva(l, A[0], 'pego pela armadilha', A[4], A[5]), 750); else toast(`${A[0]}: disparou.`, { key: 'cat-arm', action: 'Desfazer', run: Tools.undo });
  }
  const maisPerto = (C, x, y) => C.salas.map((s, i) => [Math.hypot(s.x + s.w / 2 - x, s.y + s.h / 2 - y) - Math.max(s.w, s.h) / 2, i]).sort((a, b) => a[0] - b[0])[0][1];
  const rearma = id => { const a = cat().arm.find(q => q.id === id); if (!a) return; Store.tx('Armar de novo', () => { muda(P => { delete P.arm.find(q => q.id === id).st; }); const t = T(a.tk); if (t) Store.upd('tokens', t.id, Object.assign({ hidden: a.k !== 'mimico' }, (Props.P[t.prop] || {}).armadilha ? { est: 'armada' } : null)); }); passo.delete(id); };
  const desarma = id => { const a = cat().arm.find(q => q.id === id); if (!a) return; Store.tx('Desarmar: ' + B.ARM[a.k][0], () => { muda(P => { P.arm.find(q => q.id === id).st = 1; }); const t = T(a.tk); if (t) Store.upd('tokens', t.id, { hidden: false }); }); };

  // as portas de uma sala: fecham, e as passagens abertas ganham um portão. Guarda como estavam
  function fecha(i) {
    const sc = sc0(), c = sc.cell, s = cat().salas[i], perto = (w, b) => Math.hypot((w.x1 + w.x2) / 2 / c - (b[0] + b[2]) / 2, (w.y1 + w.y2) / 2 / c - (b[1] + b[3]) / 2) < 0.4, pd = [], pw = [];
    for (const b of s.bo || []) { const w = sc.walls.find(k => k.k === 'door' && perto(k, b)); if (w) { if (w.open || !w.locked) { pd.push([w.id, w.open ? 1 : 0, w.locked ? 1 : 0]); Store.upd('walls', w.id, { open: false, locked: true }); } } else { const v = b[0] === b[2], t = Props.novo(sc, 'portao', (v ? b[0] - 0.5 : Math.min(b[0], b[2])) * c, (v ? Math.min(b[1], b[3]) : b[1] - 0.5) * c, 1, false); if (v) t.rot = 90; t.name = 'Grade'; Store.add('tokens', t); const id = uid('w'); Store.add('walls', { id, k: 'mureta', inv: true, x1: b[0] * c, y1: b[1] * c, x2: b[2] * c, y2: b[3] * c }); pw.push(t.id, id); } } return { pd, pw };
  }
  const abreDeNovo = e => { for (const [id, open, locked] of e.pd || []) if (Store.get('walls', id)) Store.upd('walls', id, { open: !!open, locked: !!locked }); for (const id of e.pw || []) { if (T(id)) Store.del('tokens', id); if (Store.get('walls', id)) Store.del('walls', id); } };
  // a linha dela na iniciativa
  function naFila(n) { const t = sc0().turn; if (!t || !t.on || !Array.isArray(t.list)) return ''; const e = { id: uid('tn'), token: null, name: n, init: 20, roll: null, k: 1, bonus: 0, grp: null }, i = t.list.findIndex(q => (q.init == null ? -999 : q.init) < 20), l = t.list.slice(); l.splice(i < 0 ? l.length : i, 0, e); Store.scn({ turn: Object.assign({}, t, { list: l }) }); return e.id; }
  const foraDaFila = id => { const t = sc0().turn; if (!id || !t || !Array.isArray(t.list) || !t.list.some(e => e.id === id)) return; const i = t.list.findIndex(e => e.id === id), l = t.list.filter(e => e.id !== id); Store.scn({ turn: Object.assign({}, t, { list: l, cur: t.cur === id ? (l[i % Math.max(1, l.length)] || {}).id || null : t.cur }) }); };

  /* ---- os eventos ---- */
  function comeca(i) {
    const C = cat(), s = C && C.salas[i], e = s && s.ev; if (!e || e.st === 1 || !isGM()) return; const E = B.EV[e.k]; if (E.g === 't') return escolhas(i);
    Store.tx(B.nomeEv(e), () => { const q = E.porta ? fecha(i) : { pd: [], pw: [] }, tn = naFila(B.nomeEv(e)); muda(P => { Object.assign(P.salas[i].ev, { st: 1, g: 0, f: 0, r: rodada(), tn, pd: q.pd, pw: q.pw, mk: [] }); }); texto(e.tx || E.d); }); som(E.g === 'a' ? 'misterio' : 'tremor'); setTimeout(() => avanca(i), 900);
  }
  const noMeio = (s, n) => Array.from({ length: n }, () => [s.x + 0.8 + Math.random() * (s.w - 1.6), s.y + 0.8 + Math.random() * (s.h - 1.6)]);
  function avanca(i) {
    const C = cat(), s = C && C.salas[i], e = s && s.ev; if (!e || e.st !== 1 || !isGM()) return; const E = B.EV[e.k], g = Math.min((e.g || 0) + 1, E.g === 'p' ? 4 : 9), k = Math.min(g - 1, 3), gente = naSala(i), n = B.nomeEv(e); if (E.g === 'p' && (e.g || 0) >= 4) return toast(`${n}: já está no último nível.`, { key: 'cat-ev' });
    const sala = { x: s.x, y: s.y, w: s.w, h: s.h };
    if (E.g === 'p') { Store.tx(`${n}: nível ${g}`, () => { for (const id of e.mk || []) if (Store.get('shapes', id)) Store.del('shapes', id); const mk = enche(E.m, sala, g); muda(P => { Object.assign(P.salas[i].ev, { g, mk, r: rodada() }); }); }); if (E.m === 'trevas') apagaLuzes(s.x + s.w / 2, s.y + s.h / 2, Math.max(s.w, s.h) * 0.3 * g); if (g === 4 && E.m === 'ngas') efeito('explosao', s.x + s.w / 2, s.y + s.h / 2, 2.5); }
    else { grava(`${n}: rodada ${g}`, P => { Object.assign(P.salas[i].ev, { g, r: rodada() }); }); const onde = E.g === 'l' ? noMeio(s, k + 1) : gente.slice(0, k + 1).map(em).concat(noMeio(s, 1)).slice(0, k + 1); onde.forEach(([x, y], q) => setTimeout(() => { if (sc0().cat) efeito(E.g === 'l' ? E.fx : q % 2 ? 'psi' : 'sombra', x, y, 1.1); }, q * 260)); }
    toast(`${n}: ${E.r[k]}`, { key: 'cat-ev' }); const tier = E.g === 'l' ? Math.min(5, E.t + k) : E.g === 'a' ? (k >= 2 ? Math.min(5, E.t + k - 2) : 0) : g >= 4 ? E.t + 1 : 0, cond = E.g === 'p' ? E.cs[k] : E.g === 'a' && k < 1 ? '' : E.c; setTimeout(() => { const l = gente.map(t => T(t.id)).filter(Boolean); if (l.length && (tier || cond) && cat() && cat().salas[i].ev && cat().salas[i].ev.st === 1) leva(l, n, E.r[k], tier, cond); }, 1000);
  }
  // o nível da sala que pressiona, pintado no mapa (as marcas de verdade: dá para apagar, congelar, incendiar…)
  function enche(m, s, g) {
    const x0 = s.x + 0.6, x1 = s.x + s.w - 0.6, y0 = s.y + 0.6, y1 = s.y + s.h - 0.6, linhas = (a, b) => { const l = []; for (let y = a; y <= b + 0.01; y += 0.8) { const q = []; for (let x = x0; x <= x1 + 0.01; x += 0.7) q.push([Math.min(x, x1), Math.min(y, y1)]); l.push(l.length % 2 ? q.reverse() : q); } return [].concat(...l); }, ids = [], p = (k, pts, w) => { if (pts.length) ids.push(...pincel(k, pts, w)); }, quad = d => { const q = [], a = x0 + d, b = x1 - d, c = y0 + d, e = y1 - d; if (a >= b || c >= e) return q; for (let x = a; x < b; x += 0.6) q.push([x, c]); for (let y = c; y < e; y += 0.6) q.push([b, y]); for (let x = b; x > a; x -= 0.6) q.push([x, e]); for (let y = e; y >= c; y -= 0.6) q.push([a, y]); return q; };
    if (m === 'chao') { if (g === 1) p('trinca', quad(0.1), 1.3); else if (g === 2) { p('buraco', linhas(y0, y0), 1.1); p('buraco', linhas(y1, y1), 1.1); p('trinca', quad(0.9), 1.2); } else if (g === 3) p('buraco', quad(0), 1.3 + Math.max(0, Math.min(s.w, s.h) - 5) * 0.5); else p('buraco', linhas(y0, y1), 1.2); return ids; }
    if (m === 'paredes') { const v = s.w >= s.h, L = (v ? s.w : s.h) / 2, d = Math.min(L - 0.5, g / 4 * (L - 0.45)); for (const k of [-1, 1]) { const q = []; if (v) for (let y = s.y + 0.1; y <= s.y + s.h - 0.1; y += 0.5) q.push([s.x + s.w / 2 + k * (L - d), y]); else for (let x = s.x + 0.1; x <= s.x + s.w - 0.1; x += 0.5) q.push([x, s.y + s.h / 2 + k * (L - d)]); p('muro', q, 0.9); } return ids; }
    if (m === 'poca' && g === 1) { p(m, [[x0 + 0.3, y0 + 0.4], [x0 + 1, y0 + 0.5]], 1.1); p(m, [[x1 - 0.4, y1 - 0.5], [x1 - 1.1, y1 - 0.4]], 1.3); p(m, [[s.x + s.w / 2, s.y + s.h / 2]], 1); return ids; }
    p(m, linhas(y0, y0 + (y1 - y0) * [0, 0.12, 0.5, 0.82, 1][g]), 1.2); return ids;
  }
  function desfaz(i) { const e = cat().salas[i].ev, E = B.EV[e.k], n = Array.isArray(E.pa) ? E.pa.length : 1, f = (e.f || 0) + 1; if (f >= n) return para(i, true); grava(`${B.nomeEv(e)}: ${E.pa[f - 1]}`, P => { P.salas[i].ev.f = f; }); toast(`Conseguiram: ${E.pa[f - 1].toLowerCase()}. ${n - f === 1 ? 'Falta uma parte.' : `Faltam ${n - f} partes.`}`, { key: 'cat-ev' }); }
  function para(i, venceu) { const e = cat().salas[i].ev; if (!e) return; const n = B.nomeEv(e); Store.tx(venceu ? `${n}: venceram` : `${n}: parou`, () => { for (const id of e.mk || []) if (Store.get('shapes', id)) Store.del('shapes', id); abreDeNovo(e); foraDaFila(e.tn); muda(P => { const q = P.salas[i].ev; q.st = venceu ? 2 : 0; for (const k of ['g', 'f', 'r', 'tn', 'pd', 'pw', 'mk']) delete q[k]; }); }); toast(venceu ? `${n}: venceram!` : `${n}: parou.`, { key: 'cat-ev', action: 'Desfazer', run: Tools.undo }); }
  const deNovo = i => grava('Preparar de novo', P => { if (P.salas[i].ev) P.salas[i].ev.st = 0; });
  // o objeto tentador: as escolhas, com o resultado sorteado ou do jeito que o mestre quiser
  function escolhas(i, quem) {
    const s = cat().salas[i], e = s.ev, E = B.EV[e.k], t = T((e.tk || [])[0]), lista = quem && quem.length ? quem : t ? sc0().tokens.filter(q => heroi(q) && Math.hypot(em(q)[0] - em(t)[0], em(q)[1] - em(t)[1]) < 2.2).map(q => q.id) : []; let dono = lista[0] || '';
    const sai = (o, bom) => { UI.closeModal(); const q = T(dono), txt = bom ? o[2] : o[3]; grava(`${B.nomeEv(e)}: ${o[0]}`, P => { P.salas[i].ev.st = 2; }); if (t) efeito(bom ? 'cura' : 'sombra', em(t)[0], em(t)[1], 1); toast(`${o[0]}: ${bom ? 'deu certo' : 'deu errado'}. ${txt}`, { key: 'cat-ev', action: 'Mostrar para todos', run: () => Store.tx('Texto na tela', () => texto(txt)) }); if (!bom && q) setTimeout(() => leva([q], B.nomeEv(e), o[3], o[4], o[5]), 700); };
    UI.modal({ title: B.nomeEv(e), cls: 'cat-esc', body: h('div', { class: 'cat-ev' }, h('p', { text: e.tx || E.d }), lista.length > 1 ? h('label', { class: 'cdd-f' }, h('span', {}, 'Quem mexe'), h('select', { class: 'in', id: 'cat-dono', onchange: v => { dono = v.target.value; } }, lista.map(id => h('option', { value: id, text: tokName(T(id)) })))) : null,
      E.o.map((o, n) => h('div', { class: 'cat-op', 'data-op': n }, h('b', { text: o[0] }), h('p', { text: 'Bom: ' + o[2] }), h('p', { text: 'Ruim: ' + o[3] + (o[5] && COND_BY_ID[o[5]] ? ` (${[o[4] ? 'dano tier ' + o[4] : '', COND_BY_ID[o[5]].n].filter(Boolean).join(', ')})` : '') }), h('div', { class: 'cat-bts' }, h('button', { type: 'button', class: 'btn primary', onclick: () => sai(o, Math.random() * 100 < o[1]) }, `Sortear (${o[1]}% bom)`), h('button', { type: 'button', class: 'btn', onclick: () => sai(o, true) }, 'Deu certo'), h('button', { type: 'button', class: 'btn', onclick: () => sai(o, false) }, 'Deu errado'))))), actions: [{ label: 'Fechar' }] });
  }

  /* ---- o perseguidor ---- */
  function levaPara(l, i, rot) { const sc = sc0(), c = sc.cell, s = cat().salas[i]; Store.tx(rot || 'Levar o grupo', () => l.forEach((t, n) => { const a = n * 2.4, d = n ? 0.7 + n * 0.22 : 0, z = (t.size || 1) / 2, x = clamp(s.x + s.w / 2 + Math.cos(a) * d, s.x + z, s.x + s.w - z), y = clamp(s.y + s.h / 2 + Math.sin(a) * d, s.y + z, s.y + s.h - z); Store.upd('tokens', t.id, { x: Math.round((Math.floor(x - z + 0.5)) * c), y: Math.round((Math.floor(y - z + 0.5)) * c) }); })); }
  const grupo = () => sc0().tokens.filter(t => heroi(t) && !t.hidden), ondeGrupo = () => { const C = cat(), n = {}; for (const t of grupo()) { const i = salaEm(C, ...em(t)); if (i >= 0) n[i] = (n[i] || 0) + 1; } const k = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; return k == null ? -1 : +k; };
  const salaPer = () => { const C = cat(), t = C.per && T(C.per.tk); if (!t) return -1; const i = salaEm(C, ...em(t)); return i >= 0 ? i : maisPerto(C, ...em(t)); }, distPer = () => { const C = cat(), a = salaPer(), b = ondeGrupo(); return a < 0 || b < 0 ? 99 : B.passos(C, a)[b]; };
  function andaPer(n) {
    const C = cat(), t = C && C.per && T(C.per.tk); if (!t) return; let a = salaPer(); const alvo = ondeGrupo(), d = alvo >= 0 ? B.passos(C, alvo) : null; for (let k = 0; k < (n || 1); k++) { const viz = C.ligas.filter(l => l[0] === a || l[1] === a).map(l => (l[0] === a ? l[1] : l[0])); if (!viz.length || (d && d[a] === 0)) break; a = d ? viz.sort((p, q) => d[p] - d[q])[0] : um(viz); }
    levaPara([t], a, `${tokName(t)} anda`); const q = distPer(); toast(q === 0 ? `${tokName(t)} achou o grupo.` : q < 99 ? `${tokName(t)} está a ${q === 1 ? 'uma sala' : q + ' salas'} do grupo.` : `${tokName(t)} andou.`, { key: 'cat-per', action: q === 0 ? 'Revelar' : q === 1 ? 'Dar um sinal' : 'Ver', run: () => (q === 0 ? Store.tx('Revelar', () => { Store.upd('tokens', t.id, { hidden: false }); texto(C.per.nm + ' chegou.'); }) : q === 1 ? sinal() : Render.centerOn(...tokC(T(t.id), sc0()))) });
  }
  const SINAL = { sombra: ['A luz das tochas ficou mais fraca.', 'misterio'], carcereiro: ['Correntes arrastam no corredor.', 'tremor'], arauto: ['Um sino toca, muito perto.', 'sino'], faminto: ['Alguma coisa fareja atrás da porta.', 'misterio'], noiva: ['Uma voz chama um nome do grupo.', 'misterio'] };
  const sinal = () => { const p = cat().per, q = SINAL[p.k]; Store.tx('Um sinal', () => texto(q[0])); som(q[1]); };

  /* ---- as portas e os enigmas ---- */
  function abrePorta(i, rot) { const w = sc0().walls.find(k => k.lg === i); if (!w) return toast('Esta passagem não tem porta.'); Store.tx(rot || 'Abrir a porta', () => Store.upd('walls', w.id, { open: true, locked: false, secret: false })); Render.centerOn((w.x1 + w.x2) / 2, (w.y1 + w.y2) / 2); }
  function resolve(i) { const z = cat().salas[i].pz; if (!z) return; Store.tx('Enigma resolvido', () => { muda(P => { P.salas[i].pz.st = 1; }); }); som('gongo'); if (z.ab != null) abrePorta(z.ab, 'O enigma abre a passagem'); }
  const perto = (t, p) => { const [x, y] = em(t); return Math.hypot(x - p[0] - 0.5, y - p[1] - 0.5) < 0.62; };
  function enigmas(C) {
    C.salas.forEach((s, i) => {
      const z = s.pz; if (!z || z.st) return; let ok = false; const tk = (z.tk || []).map(T);
      if (z.k === 'lajes') ok = !!tk[0] && Props.estado(tk[0]) === 'cima'; else if (z.k === 'alavancas') ok = tk.length === 3 && tk.every((t, n) => t && (Props.estado(t) === 'cima' ? 1 : 0) === z.so[n]); else if (z.k === 'estatuas') ok = (z.pl || []).length > 0 && z.pl.every(p => tk.some(t => t && perto(t, p))); else if (z.k === 'placas') ok = (z.pl || []).length > 0 && z.pl.every(p => sc0().tokens.some(t => t.prop !== 'placaPressao' && !t.hidden && !(Props.P[t.prop] || {}).marca && perto(t, p)));
      if (z.k === 'tochas') { const on = tk.map(t => !!t && t.light && t.light.on !== false), fe = (z.fe || []).filter(v => on[v]), nv = on.map((v, n) => n).filter(n => on[n] && !fe.includes(n)), todos = fe.concat(nv); if (todos.join() !== (z.fe || []).join()) setTimeout(() => { if (cat() && cat().salas[i].pz && !Store.inTx()) muda2(i, todos); }, 0); const errou = todos.some((v, n) => v !== z.so[n]); ok = todos.length === 4 && !errou; if (errou) toast(`${B.nomeSala(C, i)}: a ordem das chamas está errada.`, { key: 'cat-pz' + i, action: 'Apagar todas', run: () => Store.tx('As chamas apagam', () => { tk.forEach(t => { const k = t && T(t.id); if (k && k.light) Store.upd('tokens', k.id, { light: Object.assign({}, k.light, { on: false }) }); }); muda(P => { P.salas[i].pz.fe = []; }); }) }); }
      if (ok && !avisados.has(s.x + ':' + i)) { avisados.add(s.x + ':' + i); toast(`Resolveram o enigma: ${B.PUZ[z.k][0]}.`, { key: 'cat-pz' + i, action: z.ab != null ? 'Abrir a passagem' : 'Marcar', run: () => resolve(i) }); } else if (!ok) avisados.delete(s.x + ':' + i);
    });
  }
  const muda2 = (i, fe) => { const C = JSON.parse(JSON.stringify(cat())); if ((C.salas[i].pz.fe || []).join() === fe.join()) return; C.salas[i].pz.fe = fe; Store.scn({ cat: B.limpaCena(C) }); };

  /* ================= olhar quem anda ================= */
  const passo = new Map(), sala = new Map(), casa = new Map(), avisados = new Set(), colado = new Set(); let cena = null, vez = '', tm = 0;
  const segm = (px, py, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], k = clamp(((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(a[0] + dx * k - px, a[1] + dy * k - py); };
  // cada passo é anotado na hora (a conferência vem um pouco depois): assim nem o passo rápido nem o caminho com curva escapam
  const trilha = new Map();
  function anota() {
    const sc = sc0(), C = cat(sc); if (!C || !isGM()) return;
    if (cena !== sc.id) { cena = sc.id; for (const m of [passo, sala, casa, avisados, colado, trilha]) m.clear(); vez = ''; }
    for (const t of sc.tokens) {
      if (!heroi(t) || t.hidden) continue; const p = em(t);
      if (!passo.has(t.id)) { passo.set(t.id, p); const i = salaEm(C, ...p); sala.set(t.id, i); for (const q of C.arm) { const k = T(q.tk); if (k && Math.hypot(em(k)[0] - p[0], em(k)[1] - p[1]) < 0.7) colado.add(t.id + q.id); } continue; }
      const L = trilha.get(t.id) || [passo.get(t.id)], u = L[L.length - 1]; if (Math.hypot(u[0] - p[0], u[1] - p[1]) > 0.05) { L.push(p); trilha.set(t.id, L.length > 60 ? L.slice(-60) : L); }
    }
  }
  function olha() {
    const sc = sc0(), C = cat(sc); if (!C || !isGM()) return; anota();
    const entrou = {}, pisou = {}, H = sc.tokens.filter(t => heroi(t) && !t.hidden);
    for (const t of H) {
      const p = em(t), a = passo.get(t.id) || p, i = salaEm(C, ...p), ar = t.conds.includes('voando') || !!t.flu, cam = trilha.get(t.id) || [a, p], andou = cam.length > 2 || Math.hypot(p[0] - a[0], p[1] - a[1]) > 0.05; trilha.delete(t.id); passo.set(t.id, p); const i0 = sala.get(t.id); if (i >= 0) { if (i0 !== undefined && i0 !== i) (entrou[i] = entrou[i] || []).push(t); sala.set(t.id, i); } else if (i0 === undefined) sala.set(t.id, -1);
      if (!ar && andou) for (const q of C.arm) { if (q.st) continue; const k = T(q.tk); if (!k) continue; const [x, y] = em(k), R = 0.55 + Math.max(0, (k.size || 1) - 1) / 2, d = Math.min(...cam.slice(1).map((q2, n) => segm(x, y, cam[n], q2))); if (d <= R && Math.hypot(a[0] - x, a[1] - y) > R) (pisou[q.id] = pisou[q.id] || []).push(t); }
      // a chave, o objeto tentador e a laje
      if (andou) for (const [id, l] of C.ch || []) { const k = T(id); if (k && Math.hypot(em(k)[0] - p[0], em(k)[1] - p[1]) < 1.1) toast(`${tokName(t)} está em cima da chave: ${B.nomeLiga(C, C.ligas[l])}.`, { key: 'cat-ch' + l, action: 'Pegar e destrancar', run: () => { Store.tx('A chave', () => { Store.del('tokens', id); const w = sc0().walls.find(z => z.lg === l); if (w) Store.upd('walls', w.id, { locked: false }); }); } }); }
      if (i >= 0) { const s = C.salas[i], e = s.ev, k = e && !e.st && B.EV[e.k].g === 't' ? T((e.tk || [])[0]) : null; if (k) { const d = Math.hypot(em(k)[0] - p[0], em(k)[1] - p[1]) < 1.9, ch = t.id + e.id; if (d && !colado.has(ch)) { colado.add(ch); toast(`${tokName(t)} chegou perto: ${B.nomeEv(e)}.`, { key: 'cat-t' + i, action: 'Ver as escolhas', run: () => escolhas(i, [t.id]) }); } else if (!d) colado.delete(ch); }
        const z = s.pz; if (z && z.k === 'lajes' && !z.st && !ar) { const a2 = Math.floor(p[0]) - s.x, b2 = Math.floor(p[1]) - s.y, ch = a2 + ',' + b2, m = sc.shapes.find(q => q.m === 'lajes' && Math.abs(q.x / sc.cell - s.x) < 0.1 && Math.abs(q.y / sc.cell - s.y) < 0.1), g = m ? +m.gl[b2 * s.w + a2] : 9; if (casa.get(t.id) !== ch) { casa.set(t.id, ch); if (g < 4 && g !== z.ce) { const x = p[0], y = p[1]; toast(`${tokName(t)} pisou na laje errada: ${B.GLIFO[g]}.`, { key: 'cat-la' + t.id, action: 'Disparar', run: () => { efeito('agulhas', x, y, 0.8); setTimeout(() => janela([t], 'O chão que escolhe', 'pisou na laje errada', 2, ''), 700); } }); } } } }
    }
    for (const id in pisou) { const q = C.arm.find(z => z.id === id), l = pisou[id].map(t => t.id); toast(`${nomes(pisou[id])} ${l.length > 1 ? 'pisaram' : 'pisou'} na armadilha: ${B.ARM[q.k][0]}.`, { key: 'cat-a' + id, action: 'Disparar', run: () => dispara(id, l) }); }
    for (const i in entrou) { const s = C.salas[i], e = s.ev; if (e && !e.st && B.EV[e.k].g !== 't') toast(`${nomes(entrou[i])} ${entrou[i].length > 1 ? 'entraram' : 'entrou'}: ${B.nomeSala(C, +i)}. Aqui tem: ${B.nomeEv(e)}.`, { key: 'cat-e' + i, action: 'Fazer acontecer', run: () => comeca(+i) }); }
    if (Object.keys(entrou).length && C.per && !C.per.off && T(C.per.tk) && T(C.per.tk).hidden) { const d = distPer(); toast(d === 0 ? `${C.per.nm} está nesta sala.` : `${C.per.nm} se mexe no escuro${d < 99 ? ` (a ${d === 1 ? 'uma sala' : d + ' salas'})` : ''}.`, { key: 'cat-per', action: d === 0 ? 'Revelar' : 'Andar até o grupo', run: () => (d === 0 ? Store.tx('Revelar', () => Store.upd('tokens', C.per.tk, { hidden: false })) : andaPer(1)) }); }
    enigmas(C);
    // a vez dela na iniciativa, ou a rodada que virou
    const tn = sc.turn, cur = tn && tn.on ? tn.cur : '', v = cur ? cur + ':' + tn.round : ''; if (v && v !== vez) { const i = C.salas.findIndex(s => s.ev && s.ev.st === 1 && s.ev.tn === cur); if (i >= 0 && vez) { const e = C.salas[i].ev; toast(`Vez de: ${B.nomeEv(e)}.`, { key: 'cat-vez', action: 'Agir', run: () => avanca(i) }); } } vez = v;
  }
  const agenda = ms => { if (tm) return; tm = setTimeout(() => { tm = 0; try { olha(); } catch (e) { console.error(e); } }, ms); }; Store.on('commit', () => { if (sc0() && sc0().cat) { try { anota(); } catch (e) { console.error(e); } agenda(220); } }); Store.on('scene', () => { try { anota(); } catch (e) { console.error(e); } agenda(700); });

  /* ---- a faixa de baixo: o que está acontecendo ---- */
  { const M = GolpeEsp.mais, l0 = M.linhas, e0 = M.estado, vivos = sc => (sc && sc.cat && isGM() ? sc.cat.salas.map((s, i) => [s.ev, i]).filter(z => z[0] && z[0].st === 1) : []); M.estado = sc => { const l = vivos(sc); return l.length ? [e0(sc), l.map(([e, i]) => [i, e.k, e.g, e.f])] : e0(sc); };
    M.linhas = (bt, gm) => { const out = l0(bt, gm); if (gm) for (const [e, i] of vivos(sc0()).slice(0, 3)) { const E = B.EV[e.k], n = E.g === 'p' ? 4 : E.pa.length, v = E.g === 'p' ? e.g || 0 : e.f || 0, cor = B.GRUPO_EV[E.g][1], fim = E.g === 'p' && (e.g || 0) >= 4; out.push(h('div', { class: 'ge-carga cat-vivo', 'data-evento': i }, h('b', { text: B.nomeEv(e) }), h('span', { class: 'ge-pip', role: 'img', 'aria-label': E.g === 'p' ? `Nível ${v} de ${n}` : `${v} de ${n} partes resolvidas`, style: { '--ge': cor } }, Array.from({ length: n }, (_, k) => h('i', { class: k < v ? 'on' : '' }))), fim ? null : bt('', E.g === 'p' ? 'Subir o nível' : E.g === 'a' ? 'Próxima cena' : 'Agir', () => avanca(i), 'prim'), bt('', E.g === 'p' ? 'Conseguiram sair' : (E.g === 'a' ? 'Acalmou: ' : 'Desmontou: ') + E.pa[e.f || 0].toLowerCase(), () => desfaz(i)), bt('', 'Parar', () => para(i, false), 'fraco'))); } return out; }; }
  GolpeEsp.painel && Store.on('commit', () => { if (sc0() && sc0().cat) GolpeEsp.painel(); });

  /* ---- o que só o mestre vê no mapa: o nome do que tem em cada sala ---- */
  function desenhar(ctx, px, sc) { const C = sc.cat; if (!C || !isGM() || App.opt.catNomes === false) return; const c = sc.cell; ctx.save(); ctx.font = `600 ${12 * px}px "Pixelify Sans", sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; for (const s of C.salas) { const l = []; if (s.ev && s.ev.st !== 2) l.push([B.GRUPO_EV[B.EV[s.ev.k].g][1], B.nomeEv(s.ev)]); if (s.pz && !s.pz.st) l.push(['#5fd4e6', B.PUZ[s.pz.k][0]]); l.forEach(([cor, t], n) => { const x = s.x * c + 4 * px, y = s.y * c + (10 + n * 17) * px; ctx.fillStyle = 'rgba(14,12,20,.78)'; ctx.fillRect(x - 2 * px, y - 8 * px, ctx.measureText(t).width + 18 * px, 16 * px); ctx.fillStyle = cor; ctx.fillRect(x + 1 * px, y - 4 * px, 8 * px, 8 * px); ctx.fillStyle = '#f4ede0'; ctx.fillText(t, x + 13 * px, y + 0.5 * px); }); } ctx.restore(); }
  const kit = { pincel, leva, texto, som, efeito, nomes };      // (lote 571) o encontro usa
  return { kit, monta, dispara, rearma, desarma, comeca, avanca, desfaz, para, deNovo, escolhas, andaPer, sinal, salaPer, distPer, abrePorta, resolve, levaPara, grupo, naSala, olha, desenhar, glifos, muda, grava, heroi, salaEm };
})();
