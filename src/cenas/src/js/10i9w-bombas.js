/* ---------------------------------------------------------------
   10i9w. OS GOLPES ESPECIAIS COM BOMBA (lote 503): oito, na aba "Bombas" do Shift+S, com qualquer uma das 20 explosões do 06h.
   · bombagruda gruda no alvo e explode em 2 rodadas; dá para passar para outro.   · minado: várias bombas escondidas (só o mestre vê).
   · detonar: planta, planta, planta; um estalar de dedos explode todas.           · tapete: as explosões correm por uma linha.
   · rebatebomba: a bola do Rebater, mas é uma bomba.                              · autobomba: na rodada seguinte, explode com tudo em volta.
   · bombapuxa: suga todos para o meio e só então estoura.                         · toquebomba: o que a pessoa toca vira bomba (gente, objeto ou o chão).
   O que fica no mapa mora em sc.bbs = [{ id, a, k, bm: a explosão, r, t: o token em que está, x, y, ate: a rodada, oc: 1 escondida, nm, nt }].
   Uma explosão acende as bombas que estão perto (a reação em cadeia). Quem leva e quanto, o mestre confirma, como em todo golpe.
   --------------------------------------------------------------- */
const Bombas = (() => {
  const setTimeout = (fn, ms) => window.setTimeout(Previa.prende(fn), ms), M = GolpeEsp.mais, kit = GolpeEsp.kit, { T, cen, raio, manda, leva, anda, vo, toast, comecar } = kit, sc0 = () => Store.scene(), KA = () => Arremesso.kit, num = v => typeof v === 'number' && isFinite(v), MAXB = 30;
  const TIPOS = { gruda: 'grudada', mina: 'mina', planta: 'plantada', auto: 'autodestruição', toque: 'toque explosivo' }, DANO = { gruda: 4, mina: 3, planta: 3, auto: 5, toque: 4 }, NOME = { gruda: 'Bomba grudada', mina: 'Campo minado', planta: 'Bombas plantadas', auto: 'Autodestruição', toque: 'Toque explosivo' };
  const daqui = (ms, fn) => { const c = Store.S.current; setTimeout(() => { if (Store.S.current === c) fn(); }, ms); }, bmDe = v => (Explosoes.tem(v) ? v : 'bmbpolvora');
  const limpa1 = b => (b && typeof b === 'object' && TIPOS[b.k] ? Object.assign({ id: String(b.id || 'b').slice(0, 30), a: String(b.a || '').slice(0, 60), k: b.k, bm: bmDe(b.bm), r: clamp(Number(b.r) || 1.5, 0.8, 6), x: Math.round(Number(b.x) || 0), y: Math.round(Number(b.y) || 0), nm: String(b.nm || '').slice(0, 40), nt: Number(b.nt) || 0 }, typeof b.t === 'string' && b.t ? { t: b.t.slice(0, 60) } : null, b.ate > 0 ? { ate: Math.round(b.ate) } : null, b.oc ? { oc: 1 } : null) : null);
  const limpa = l => { l = [].concat(l || []).map(limpa1).filter(Boolean).slice(-MAXB); return l.length ? l : null; };
  // o que o jogador recebe: as minas e a bomba em quem está escondido ficam de fora
  const publico = (l, sc) => { const v = (l || []).filter(b => !b.oc && !(b.t && (sc.tokens.find(t => t.id === b.t) || { hidden: true }).hidden)); return v.length ? v : null; };
  const lista = sc => ((sc || sc0() || {}).bbs || []).filter(b => !b.t || T(b.t)), acha = id => lista().find(b => b.id === id), onde = b => (b.t && T(b.t) ? cen(T(b.t)).slice(0, 2) : [b.x, b.y]), rodada = () => { const t = sc0().turn; return t && t.on ? t.round || 1 : 0; };
  const grava = (rot, l) => Store.tx(rot, () => Store.scn({ bbs: limpa(l) })), poe = (rot, novas) => grava(rot, (sc0().bbs || []).concat(novas)), tira = ids => grava('Tirar a bomba', (sc0().bbs || []).filter(b => !ids.includes(b.id)));
  const novaB = (o, k, x, y, ex) => Object.assign({ id: uid('bb'), a: o.a.id, k, bm: bmDe(o.pl.bm), r: raioDe(o.pl), x, y, nm: o.pl.nm || '', nt: Date.now() }, ex), raioDe = pl => ({ 2: 1.5, 3: 2, 5: 3 }[pl.r] || clamp(Number(pl.r) || 2, 1, 5));
  const noRaio = (b, fora) => { const [x, y] = onde(b); return KA().noCirculo(sc0(), x, y, b.r * sc0().cell, fora || []); };

  /* explode estas e, em cadeia, as que elas alcançam. A ordem é a da distância; quem leva mais de uma leva mais dano */
  function cadeia(ids) { const l = lista(), out = [], fila = ids.map(id => [id, 0]), ja = new Set(ids); while (fila.length) { const [id, n] = fila.shift(), b = l.find(q => q.id === id); if (!b) continue; out.push([b, n]); const [x, y] = onde(b); for (const q of l) if (!ja.has(q.id)) { const [u, v] = onde(q); if (Math.hypot(u - x, v - y) <= b.r * sc0().cell) { ja.add(q.id); fila.push([q.id, n + 1]); } } } return out; }
  function explodir(ids, gap) {
    if (!isGM()) return; const bs = cadeia(ids).slice(0, 16); if (!bs.length) return; const a = bs[0][0].a, b0 = bs[0][0], conta = new Map(); for (const [b] of bs) for (const t of noRaio(b, b.k === 'auto' ? [] : [b.a])) conta.set(t.id, (conta.get(t.id) || 0) + 1);
    const nome = b0.nm || NOME[b0.k], vai = fora => {
      const t0 = i => (gap != null ? i * gap : bs[i][1] * 380 + (i ? 60 : 0)); bs.forEach(([b], i) => daqui(t0(i), () => { const k = acha(b.id); if (!k) return; const [x, y] = onde(k); tira([k.id]); EfeitosMestre.lancar(k.bm, x, y, { r: k.r, f: 'circ', semUso: true }); }));
      const fim = t0(bs.length - 1) + 1500, lv = [...conta.keys()].filter(id => !fora.includes(id)); if (lv.length) daqui(fim, () => { const v = lv.map(T).filter(Boolean); if (v.length) leva(nome, T(a) ? a : '', Math.min(5, DANO[b0.k] + (bs.length > 3 ? 1 : 0)), v, Object.fromEntries(v.map(t => [t.id, conta.get(t.id) > 1 ? `${conta.get(t.id)} bombas` : b0.k === 'auto' && t.id === a ? 'se explodiu' : ''])), undefined, { org: onde(b0) }); });
    };
    if (!conta.size) return vai([]); Previa.pede({ nome, de: T(a) ? a : '', ids: [...conta.keys()].filter(id => id !== a), cancela: () => toast('A bomba não explodiu.'), ok: r => { Previa.desvia(r.fora, onde(b0), 300); vai(r.fora); } });
  }
  const voa = (o, x, y, ms) => manda({ g: 'bombavoa', a: '', c: o.cor, c2: Explosoes.L[bmDe(o.pl.bm)][1], ms: ms || 620, pts: [[o.ax, o.ay], [Math.round(x), Math.round(y)]], bat: [[0, 'som']] }), cin = o => { if (o.pl.cin) manda(Object.assign({}, o.base, { g: 'cinema' })); }, escapou = o => !!(o.pl.disp && o.b && o.pl.disp.fora.includes(o.b.id));

  Object.assign(M.fazer, {
    bombagruda(o) {
      const { b } = o; cin(o); if (escapou(o)) { toast(`${tokName(b)} escapou da bomba.`); return o.D + 400; } o.depois(0, () => voa(o, o.bx, o.by)); o.depois(620, () => { if (!T(b.id)) return; const n = rodada(); poe('Bomba grudada', novaB(o, 'gruda', o.bx, o.by, { t: b.id, ate: n ? n + 2 : 0 })); toast(n ? `Explode na rodada ${n + 2}, ou quando você mandar.` : 'Explode quando você mandar.'); }); return o.D + 700;
    },
    minado(o) {
      const { pl, sc, c } = o, R = clamp(Number(pl.r) || 3, 2, 5) + 1, n = { 2: 4, 3: 6, 5: 10 }[pl.r] || 6, l = []; for (let k = 0; k < 400 && l.length < n; k++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * R * c, x = pl.x + Math.cos(a) * d, y = pl.y + Math.sin(a) * d; if (x < c * 0.5 || y < c * 0.5 || x > (sc.cols - 0.5) * c || y > (sc.rows - 0.5) * c || l.some(q => Math.hypot(q[0] - x, q[1] - y) < c * 1.5) || KA().noCirculo(sc, x, y, c * 0.8, []).length) continue; l.push([x, y]); }
      cin(o); o.depois(0, () => { l.slice(0, 8).forEach(([x, y], i) => daqui(i * 70, () => voa(o, x, y, 520))); daqui(700, () => poe('Campo minado', l.map(([x, y]) => novaB(o, 'mina', x, y, { r: 1.3, oc: 1 })))); toast(`${l.length} minas no chão. Só você vê onde.`); }); return o.D + 900;
    },
    detonar(o) { const { pl } = o; cin(o); o.depois(0, () => voa(o, pl.x, pl.y, 480)); o.depois(480, () => { poe('Plantar a bomba', novaB(o, 'planta', pl.x, pl.y)); toast('Bomba plantada. Na faixa de baixo: plantar mais uma, ou explodir todas.'); }); return o.D + 500; },
    toquebomba(o) { const { pl, a } = o, p = KA().noCirculo(o.sc, pl.x, pl.y, o.c * 0.2, [a.id])[0] || o.sc.tokens.find(t => t.prop && !t.armd && Math.hypot(cen(t)[0] - pl.x, cen(t)[1] - pl.y) < Math.max(o.c * 0.5, raio(t))); cin(o); o.depois(0, () => { manda({ g: 'pulso', a: a.id, c: o.cor, n: 1, ms: 600, bat: [[0, 'som']] }); poe('Toque explosivo', novaB(o, 'toque', pl.x, pl.y, p ? { t: p.id } : null)); toast(p ? `${tokName(p)} virou uma bomba.` : 'O chão ali virou uma bomba.'); }); return o.D + 500; },
    autobomba(o) { const { a } = o, n = rodada(); cin(o); o.depois(0, () => { if (lista().some(b => b.k === 'auto' && b.t === a.id)) return; manda({ g: 'pulso', a: a.id, c: o.cor, n: 5, ms: 900, bat: [[0, 'treme']] }); poe('Autodestruição', novaB(o, 'auto', o.ax, o.ay, { t: a.id, r: raioDe(o.pl) + 1.5, ate: n ? n + 1 : 0 })); toast(n ? `${tokName(a)} explode na rodada ${n + 1}, ou quando você mandar.` : 'Explode quando você mandar.'); }); return o.D + 900; },
    tapete(o) {
      const { pl, a, c, sc } = o, x0 = pl.x0 != null ? pl.x0 : o.ax, y0 = pl.y0 != null ? pl.y0 : o.ay, L = Math.hypot(pl.x - x0, pl.y - y0) || 1, r = raioDe(pl) * 0.8, n = clamp(Math.round(L / (r * 1.35 * c)) + 1, 2, 10), l = KA().naLinha(sc, x0, y0, pl.x, pl.y, r * c, [a.id]), bm = bmDe(pl.bm); cin(o);
      for (let i = 0; i < n; i++) o.depois(i * 260, () => EfeitosMestre.lancar(bm, x0 + (pl.x - x0) * i / (n - 1), y0 + (pl.y - y0) * i / (n - 1), { r, f: 'circ', semUso: true })); o.depois(n * 260 + 1300, () => { const v = l.map(t => T(t.id)).filter(t => t && !(pl.disp && pl.disp.fora.includes(t.id))); if (v.length) leva(o.nome, a.id, 4, v, null, undefined, { org: [x0, y0] }); }); return o.D + n * 260 + 1300;
    },
    bombapuxa(o) {
      const { pl, a, c, sc } = o, r = raioDe(pl), R = r + 2, bm = bmDe(pl.bm), fora = (pl.disp && pl.disp.fora) || [], l = KA().noCirculo(sc, pl.x, pl.y, R * c, [a.id]).filter(t => !fora.includes(t.id)); cin(o); o.depois(0, () => voa(o, pl.x, pl.y, 420));
      o.depois(420, () => { manda({ g: 'bombasuga', a: '', c: o.cor, c2: Explosoes.L[bm][1], r: R, ms: 1000, pts: [[pl.x, pl.y]], bat: [[0, 'som']] }); Store.tx(o.nome, () => l.forEach((t, i) => { const k = T(t.id); if (!k) return; const [x, y] = cen(k), g = i / Math.max(1, l.length) * 6.283, d = l.length > 1 ? c * 0.8 : 0, f = KA().atePara(sc0(), x, y, pl.x + Math.cos(g) * d, pl.y + Math.sin(g) * d); anda(k, f.x, f.y, vo(x, y, 'reto', 800)); })); });
      o.depois(1300, () => EfeitosMestre.lancar(bm, pl.x, pl.y, { r, f: 'circ', semUso: true })); o.depois(1300 + Math.min(2200, 900 + Explosoes.espera(bm)), () => { const v = l.map(t => T(t.id)).filter(Boolean); if (v.length) leva(o.nome, a.id, 4, v, Object.fromEntries(v.map(t => [t.id, 'puxado para o meio'])), undefined, { org: [pl.x, pl.y] }); }); return o.D + 2600;
    },
    rebatebomba(o) { cin(o); o.depois(0, () => { if (!T(o.a.id) || !T(o.b.id)) return; kit.poe(o.nome, { id: uid('gp'), k: 'rebate', a: o.a.id, b: o.b.id, p: 0, n: 0, lado: 'b', c: o.cor, c2: o.base.c2, nm: o.pl.nm || 'Rebater a bomba', bm: bmDe(o.pl.bm) }); }); return o.D + 600; },
  });
  // o Rebater avisa quando a bola acerta (ou passa): se é uma bomba, estoura
  function rebateu(g, x, y) { if (g && g.bm && isGM()) EfeitosMestre.lancar(bmDe(g.bm), x, y, { r: Math.min(4, 1.5 + g.n * 0.35), f: 'circ', semUso: true }); }
  // quem o golpe pega, para a pergunta da disputa antes (null: não pergunta agora)
  function quemPega(pl, a, b) { const c = sc0().cell, [ax, ay] = cen(a); if (pl.g === 'bombagruda') return b ? [b] : null; if (pl.g === 'tapete') return KA().naLinha(sc0(), pl.x0 != null ? pl.x0 : ax, pl.y0 != null ? pl.y0 : ay, pl.x, pl.y, raioDe(pl) * 0.8 * c, [a.id]); if (pl.g === 'bombapuxa') return KA().noCirculo(sc0(), pl.x, pl.y, (raioDe(pl) + 2) * c, [a.id]); return null; }

  M.cliques.passabomba = m => { const b = acha(m.bb), t = T(m.b); if (!b || !t || !isGM()) return; const [x, y] = onde(b), [u, v] = cen(t); manda({ g: 'bombavoa', a: '', c: '#ffcf6a', c2: Explosoes.L[b.bm][1], ms: 520, pts: [[x, y], [u, v]], bat: [[0, 'som']] }); daqui(520, () => { if (acha(b.id)) grava('A bomba passou', (sc0().bbs || []).map(q => (q.id === b.id ? Object.assign({}, q, { t: t.id, x: Math.round(u), y: Math.round(v) }) : q))); toast(`A bomba está em ${tokName(t)}.`); }); };

  /* ---- a hora e a mina: conferidas a cada mudança ---- */
  const lugar = new Map(), indo = new Set(); let cena = '';
  function vigia(e) {
    const sc = sc0(); if (!sc || !isGM()) return; const nova = sc.id !== cena; if (nova) { lugar.clear(); indo.clear(); cena = sc.id; } const minas = lista(sc).filter(b => b.oc), pisou = new Set();
    for (const t of sc.tokens) { if (t.prop || !minas.length && !lugar.has(t.id)) continue; const q = cen(t).slice(0, 2), p = lugar.get(t.id); lugar.set(t.id, q); if (!p || nova || (e && e.undo) || t.clone || t.conds.includes('voando') || (p[0] === q[0] && p[1] === q[1])) continue; for (const b of minas) { if (b.a === t.id || indo.has(b.id)) continue; const dx = q[0] - p[0], dy = q[1] - p[1], k = clamp(((b.x - p[0]) * dx + (b.y - p[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); if (Math.hypot(p[0] + dx * k - b.x, p[1] + dy * k - b.y) < sc.cell * 0.75) { pisou.add(b.id); indo.add(b.id); } } }
    if (pisou.size) daqui(420, () => explodir([...pisou])); if (e && e.undo) return; const r = rodada(); if (r) { const l = lista(sc).filter(b => b.ate && r >= b.ate && !indo.has(b.id)); if (l.length) { l.forEach(b => indo.add(b.id)); daqui(900, () => explodir(l.map(b => b.id))); } }
  }
  Store.on('commit', vigia); Store.on('scene', () => vigia(null));

  /* ---- a faixa de baixo ---- */
  { const l0 = M.linhas, e0 = M.estado; M.estado = sc => (sc && sc.bbs ? [e0(sc), sc.bbs.map(b => [b.id, b.t && T(b.t) ? tokName(T(b.t)) : '']), rodada()] : e0(sc));
    M.linhas = (bt, gm) => { const out = l0(bt, gm), l = lista(), q = [], por = {}; for (const b of l) if (b.k === 'gruda' || b.k === 'auto') q.push([b]); else (por[b.a + b.k] = por[b.a + b.k] || []).push(b); for (const v of Object.values(por)) q.push(v);
      for (const g of q.slice(0, 6)) { const b = g[0], n = g.length, r = rodada(), quem = b.t && T(b.t) ? tokName(T(b.t)) : '', dono = T(b.a) ? tokName(T(b.a)) : '', falta = b.ate && r ? b.ate - r : 0, tx = b.k === 'gruda' ? `Bomba em ${quem}` : b.k === 'auto' ? `${quem} vai explodir` : b.k === 'mina' ? `${n} ${n === 1 ? 'mina escondida' : 'minas escondidas'}` : `${n} ${n === 1 ? 'bomba pronta' : 'bombas prontas'}${dono ? ' de ' + dono : ''}`; if (b.oc && !gm) continue;
        out.push(h('div', { class: 'ge-carga', 'data-bomba': b.k }, h('b', { text: tx }), falta > 0 ? h('span', { class: 'ge-rot', text: falta === 1 ? 'explode na próxima rodada' : `faltam ${falta} rodadas` }) : null, gm ? bt('', b.k === 'mina' || n === 1 ? 'Explodir agora' : 'Estalar os dedos: explodir todas', () => explodir(g.map(z => z.id), n > 1 ? 170 : null), 'prim') : null,
          gm && b.k === 'gruda' ? bt('', 'Passar para…', () => comecar({ g: 'passabomba', a: b.t, bb: b.id, passos: ['b'], c: '#ffcf6a' })) : null, gm && (b.k === 'planta' || b.k === 'toque') && T(b.a) ? bt('', b.k === 'planta' ? 'Plantar mais uma…' : 'Tocar em mais uma coisa…', () => comecar({ g: b.k === 'planta' ? 'detonar' : 'toquebomba', a: b.a, bm: b.bm, nm: b.nm, r: b.r > 2.5 ? 5 : b.r < 1.8 ? 2 : 3, c: '#ffcf6a' })) : null, gm ? bt('', b.k === 'auto' ? 'Desistiu' : 'Tirar', () => tira(g.map(z => z.id)), 'fraco') : null)); } return out; }; }

  /* ---- o desenho: uma bomba em pixel, com a cor da explosão e o pavio aceso ---- */
  const { h1, quad, disco, anel } = GolpeArte;
  function bomba(x, X, Y, s, cor, t, sd) { const q = s / 5; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (Math.abs(i) + Math.abs(j) < 4) quad(x, X + i * q, Y + j * q, q * 1.04, i === -1 && j === -1 ? '#8a90a0' : i < 0 && j < 0 ? '#3c4050' : '#1a1a22', 1); quad(x, X, Y, q * 1.6, cor, 1); quad(x, X + q * 1.6, Y - q * 2.8, q, '#8a6a44', 1); quad(x, X + q * 2.4, Y - q * 3.5, q, '#b08a58', 1); const n = Math.floor(t * 12) + sd; quad(x, X + q * 3.1 + (h1(n, 1) - 0.5) * q, Y - q * 4.3, q * (1.1 + h1(n, 2)), n % 2 ? '#fff6d0' : '#ff9a3a', 1); quad(x, X + q * (3 + h1(n, 3) * 2), Y - q * (4.6 + h1(n, 4) * 1.6), q * 0.6, '#ffd24a', 1); }
  const P = GolpeArteMais.passa; P.bombavoa = (x, { s, T0, P: L, c, t }) => { const u = Math.min(1, T0 / s.ms), [p, q] = L; if (u >= 1) return; const X = p[0] + (q[0] - p[0]) * u, Y = p[1] + (q[1] - p[1]) * u; quad(x, X, Y, c * 0.3, '#000000', 0.3); bomba(x, X, Y - Math.sin(u * Math.PI) * c * 1.8, c * 0.62, s.c2, t, 1); };
  P.bombasuga = (x, { s, T0, P: L, c, t }) => { const [X, Y] = L[0], u = Math.min(1, T0 / s.ms); for (let i = 0; i < 60; i++) { const f = (u * 1.6 + h1(i, 3)) % 1, a = h1(i, 5) * 6.283 + f * 3, d = s.r * c * (1 - f); quad(x, X + Math.cos(a) * d, Y + Math.sin(a) * d * 0.85, c * (0.08 + f * 0.14), i % 3 ? s.c2 : '#ffffff', f); } anel(x, X, Y, s.r * c * (1 - u) + c * 0.3, c * 0.1, s.c2, 0.8); bomba(x, X + Math.sin(t * 50) * c * 0.04, Y, c * (0.62 + u * 0.3), s.c2, t, 2); };
  function frente(x, sc, c, t, gm) {
    for (const g of sc.gps || []) if (g.bm) { const a = T(g.a), b = T(g.b); if (!a || !b) continue; const [ax, ay] = cen(a), [bx, by] = cen(b), f = g.lado === 'b' ? 0.74 : 0.26; bomba(x, ax + (bx - ax) * f, ay + (by - ay) * f, c * (0.6 + g.n * 0.1), Explosoes.L[bmDe(g.bm)][1], t, 3); }
    for (const b of sc.bbs || []) { const k = b.t ? T(b.t) : null; if ((b.t && !k) || (b.oc && !gm) || (k && k.hidden && !gm)) continue; const [X, Y] = onde(b), cor = Explosoes.L[b.bm][1], sd = b.id.length + b.id.charCodeAt(b.id.length - 1), r = k ? raio(k) : 0, r0 = rodada(), falta = b.ate && r0 ? Math.max(1, b.ate - r0) : 0, pisca = Math.floor(t * (falta === 1 || b.k === 'auto' ? 6 : 2)) % 2;
      if (b.k === 'auto') { for (let i = 0; i < 26; i++) { const f = (t * 1.3 + h1(i, sd)) % 1, a = h1(i, sd + 2) * 6.283, d = r * (1.9 - f * 1.2); quad(x, X + Math.cos(a) * d, Y + Math.sin(a) * d, c * 0.13 * (0.5 + f), i % 3 ? cor : '#ffffff', f); } if (pisca) anel(x, X, Y, r * 1.15, c * 0.12, '#ff5a4a', 1); if (pisca && gm) anel(x, X, Y, b.r * c, c * 0.05, '#ff5a4a', 0.6); continue; }
      const px = k ? X + r * 0.55 : X, py = k ? Y - r * 0.45 : Y; if (b.oc) { disco(x, X, Y, c * 0.34, '#3a2c20', 0.85); disco(x, X, Y, c * 0.2, pisca ? '#ff5a4a' : '#6a2a22', 1); anel(x, X, Y, c * 0.42, c * 0.06, '#ffcf6a', 0.9); continue; }
      if (b.k === 'toque') { anel(x, X, Y, (k ? r : c * 0.45) * (1.02 + 0.05 * Math.sin(t * 6)), c * 0.09, cor, 0.9); for (let i = 0; i < 5; i++) { const a = t * 1.6 + i * 1.257; quad(x, X + Math.cos(a) * (k ? r : c * 0.45), Y + Math.sin(a) * (k ? r : c * 0.45), c * 0.12, '#ffffff', 1); } }
      quad(x, px, py + c * 0.24, c * 0.4, '#000000', 0.28); bomba(x, px, py, c * (k ? 0.5 : 0.62), cor, t, sd); if (falta) for (let i = 0; i < Math.min(5, falta); i++) quad(x, px - c * 0.1 * (falta - 1) + i * c * 0.2, py + c * 0.42, c * 0.14, pisca ? '#ff5a4a' : '#ffcf6a', 1); }
  }
  GolpeArteMais.frenteExtra = frente;
  return { limpa, publico, lista, explodir, cadeia, rebateu, quemPega, tira, poe, bmDe, vigia, tem: sc => !!(sc && sc.bbs && sc.bbs.length) };
})();
