/* ---------------------------------------------------------------
   10i9q. OS GOLPES DO LOTE 484 (Dalmo, 26/12): entram no GolpeEsp (10i9b) pelas mesmas portas dos outros.
   · trocasombra  os dois trocam de lugar.
   · rasgo        uma fenda que corta: fica 2 rodadas (p.cr = { a, nm, ate }), e quem passa por ela leva dano. Quem fez passa ileso.
   · guardado     um golpe guardado num portalzinho (p.gu = { a, nm, c }), solto depois, de lá.
   · domínio contra domínio: com dois abertos, os botões aparecem na faixa de baixo. Quem vence cresce, quem perde encolhe até quebrar.
   · aomeio       parte o token em dois: t.cort = { d: 'h' | 'v' | 'd' | 'e', nt }. O que sai do corte é o resíduo do token (t.res).
   --------------------------------------------------------------- */
const Metade = (() => {
  // o lado da linha do corte: deitado, em pé, descendo e subindo
  const LADOS = { h: ['Horizontal', '➖', 0], v: ['Vertical', '｜', Math.PI / 2], d: ['Diagonal ↘', '╲', Math.PI / 4], e: ['Diagonal ↗', '╱', -Math.PI / 4] };
  // [a pele escura, a carne, o claro, o miolo]: por resíduo
  const COR = { sangue: ['#3a060c', '#a01426', '#e04a52', '#f2e4cc'], lascas: ['#3a2212', '#8a5a2c', '#d8a868', '#f4dcae'], oleo: ['#0a0a0e', '#24242e', '#5a5a6a', '#b8c0cc'], seiva: ['#1c3a10', '#4a8a24', '#a8d850', '#f0f0b0'], po: ['#4a4436', '#9a9076', '#d8d0b4', '#fffaea'], gosma: ['#0e3a24', '#2aa85a', '#8af0a0', '#e8ffe0'], ecto: ['#1a3a5a', '#5ab0e0', '#c0ecff', '#ffffff'], nada: ['#1a1a24', '#4a4a5c', '#8a8aa0', '#d0d0e0'] };
  // (lote 491) os resíduos novos
  const COR_NOVA = { sazul: ['#0a1c52', '#2460d6', '#6cb4ff', '#dff4ff'], snegro: ['#050308', '#1b1026', '#4c3566', '#8a6ab0'], souro: ['#7a4a08', '#f0b434', '#ffe58a', '#fffbe0'], sprata: ['#3c4456', '#a4b0c6', '#e4eaf4', '#ffffff'], sverde: ['#17380a', '#5fae1c', '#b4f048', '#f2ffc0'], sfogo: ['#2a0a06', '#ff6a1c', '#ffc04a', '#fff2b0'], sgelo: ['#2c6496', '#9ad4f4', '#dcf2ff', '#ffffff'], serragem: ['#24150c', '#a07a4c', '#e4c48c', '#c8323a'], pecas: ['#14161c', '#7c6a4a', '#d4a85c', '#f4dc9c'], faiscas: ['#0c1018', '#38506c', '#8fd4ff', '#ffffff'], vapor: ['#0a0a10', '#3a3630', '#8c8478', '#e0d8c8'], vidro: ['#24506a', '#a8dcec', '#e8fbff', '#ffffff'], porcelana: ['#120e14', '#d8d0cc', '#f4f0ec', '#3a3038'], rocha: ['#1a1614', '#5c544c', '#a89c8c', '#d8ccb8'], cristais: ['#2a1c5c', '#8a6ae0', '#d0bcff', '#ffffff'], folhas: ['#22140a', '#6a4424', '#a8763c', '#8ab050'], cogumelo: ['#2c2438', '#8a7aa0', '#d8c8a8', '#e05a5a'], areia: ['#5c4220', '#b88c4c', '#e4c484', '#fff0c4'], tinta: ['#14121e', '#2c62d8', '#e8407c', '#f8c832'], papel: ['#24140a', '#b89c74', '#f0e4c8', '#fffaf0'], estrelas: ['#080a24', '#282c78', '#8a78f0', '#ffffff'], fumaca: ['#060409', '#1c1428', '#40305c', '#7a5ab0'], insetos: ['#0a0604', '#3c2414', '#7c5230', '#b88c4c'], pixels: ['#08080c', '#00e8e0', '#ff2c9c', '#ffffff'] };
  const cores = t => { const m = Marcas.resDe(t); if (COR[m]) return COR[m]; const q = COR_NOVA[m]; return q || COR.sangue; }, h1 = (a, b) => { const s = Math.sin(a * 91.7 + b * 47.3) * 43758.5453; return s - Math.floor(s); }, limpa = v => (v && typeof v === 'object' && LADOS[v.d] ? { d: v.d, nt: Number(v.nt) || 0 } : null);
  const nasceu = new Map(), RISCO = 380;
  function idade(t) { const k = t.id + ':' + t.cort.nt; if (!nasceu.has(k)) { if (nasceu.size > 60) nasceu.clear(); nasceu.set(k, performance.now() - (jaVi.has(t.id) ? 0 : 9999)); } return performance.now() - nasceu.get(k); }
  // quem já estava cortado quando a cena abriu aparece cortado, sem repetir o golpe
  const jaVi = new Set(); let cenaVista = ''; const anota = sc => { if (sc.id !== cenaVista) { cenaVista = sc.id; jaVi.clear(); nasceu.clear(); } for (const t of sc.tokens) if (!t.cort) jaVi.add(t.id); };
  function corpo(c, t, sc, px, desenha) {
    const s = (t.size || 1) * sc.cell, r = s / 2, X = t.x + r, Y = t.y + r, id = GolpeArte.calmo() ? 9999 : idade(t), u = Math.max(0, Math.min(1, (id - RISCO) / 520)), q = 1 - Math.pow(1 - u, 3); if (id < 1400) Render.request(); if (u <= 0) return desenha(c);
    const an = LADOS[t.cort.d][2], ca = Math.cos(an), sa = Math.sin(an), C = cores(t), g = r / 8, B = r * 2.2;
    for (const l of [1, -1]) {      // l: de que lado da linha está esta parte
      const dx = -sa * l * r * 0.27 * q + ca * l * r * 0.36 * q, dy = ca * l * r * 0.27 * q + sa * l * r * 0.36 * q; c.save(); c.translate(X + dx, Y + dy); c.rotate(l * 0.1 * q);
      c.save(); c.rotate(an); c.beginPath(); c.rect(-B, l > 0 ? 0 : -B, B * 2, B); c.clip(); c.rotate(-an); c.translate(-X, -Y); desenha(c); c.restore();
      c.rotate(an); for (let i = -8; i < 8; i++) { const z = Math.abs(i + 0.5) / 8, alto = Math.sqrt(1 - z * z); if (alto < 0.2) continue; const x0 = i * g, y = k => (l > 0 ? k * g : -(k + 1) * g); c.fillStyle = C[0]; c.fillRect(x0, l > 0 ? -g * 0.5 : -g * 1.5, g + 0.5, g * 2); c.fillStyle = Math.abs(i + 0.5) < 2 ? C[3] : h1(i, 3) > 0.45 ? C[1] : C[2]; c.fillRect(x0, l > 0 ? 0 : -g, g + 0.5, g); if (Math.abs(i + 0.5) >= 2 && h1(i, 9) > 0.6) { c.fillStyle = C[1]; c.fillRect(x0, y(1), g, g * (1 + Math.floor(h1(i, 5) * 2)) * 1); } }
      c.restore();
    }
  }
  const marca = t => { const m = Marcas.resDe(t); return m === 'nada' ? null : m; };
  function corta(id, d, morre) { const t = Store.get('tokens', id); if (!t || !isGM()) return; Store.tx('Cortar ao meio', () => Store.upd('tokens', id, Object.assign({ cort: { d, nt: Date.now() } }, morre && !t.conds.includes('morto') ? { conds: t.conds.concat('morto') } : null))); }
  const junta = id => { const t = Store.get('tokens', id); if (t && t.cort) Store.tx('Juntar as partes', () => Store.upd('tokens', id, { cort: undefined, conds: t.conds.filter(c => c !== 'morto') })); };
  // a pergunta: o lado do corte e o que acontece depois
  function tela(t, ok) {
    const v = { d: 'h', f: 'morre' }, corpoT = h('div', { class: 'arr-tela' }), card = (on, ic, n, d, run, k) => h('button', { type: 'button', class: 'cm-card arr-m' + (on ? ' on' : ''), 'data-mt': k, 'aria-pressed': on ? 'true' : 'false', onclick: run }, h('span', { class: 'cm-ic', 'aria-hidden': 'true', text: ic }), h('b', { text: n }), d ? h('small', { text: d }) : null);
    const pinta = () => corpoT.replaceChildren(h('b', { class: 'ge-rot', text: '1. De que lado?' }), h('div', { class: 'arr-modos mt-lados' }, Object.entries(LADOS).map(([k, l]) => card(v.d === k, l[1], l[0], '', () => { v.d = k; pinta(); }, k))), h('b', { class: 'ge-rot', text: '2. E depois?' }), h('div', { class: 'arr-modos' }, card(v.f === 'morre', '💀', 'Morre', 'Fica no chão, em duas partes.', () => { v.f = 'morre'; pinta(); }, 'morre'), card(v.f === 'dano', '🩸', 'Leva o dano', 'As duas partes se juntam de novo.', () => { v.f = 'dano'; pinta(); }, 'dano'), card(v.f === 'fica', '🧩', 'Continua vivo', 'Partido em dois, até você juntar.', () => { v.f = 'fica'; pinta(); }, 'fica')));
    pinta(); UI.modal({ title: `Cortar ${tokName(t)} ao meio`, wide: true, cls: 'pm-modal', body: corpoT, actions: [{ label: 'Cancelar' }, { label: 'Cortar', kind: 'primary', run: () => ok(v) }] });
  }
  function golpe(b, a, nome, base, v) {
    const c0 = Store.S.current, sc = Store.scene(), [x, y] = tokC(b, sc), r = (b.size || 1), D = base && base.cin ? GolpeEsp.CIN : 0, dep = (ms, fn) => setTimeout(() => { if (Store.S.current === c0 && Store.get('tokens', b.id)) fn(Store.get('tokens', b.id)); }, D + ms);
    GolpeEsp.manda(Object.assign({}, base || {}, { g: 'aomeio', a: a ? a.id : '', b: b.id, al: v.d, c: cores(b)[1], c2: cores(b)[2], r, ms: 1700, pts: [[x, y]], bat: [[0, 'som'], [RISCO - 20, 'clarao'], [RISCO + 40, 'treme']] }));
    dep(0, () => corta(b.id, v.d, false)); dep(RISCO + 250, t => { const m = marca(t), an = LADOS[v.d][2], c = sc.cell; if (m) GolpeEsp.kit.marcas([[m, x, y, c * r * 0.95], [m, x + Math.cos(an) * c * r, y + Math.sin(an) * c * r, c * r * 0.55], [m, x - Math.cos(an) * c * r, y - Math.sin(an) * c * r, c * r * 0.5]], 'O corte marca o chão'); });
    if (v.f === 'morre') dep(1500, t => { if (!t.conds.includes('morto')) Store.tx('Cortado ao meio', () => Store.upd('tokens', t.id, { conds: t.conds.concat('morto') })); UI.toast(`${tokName(t)} foi partido ao meio.`, { key: 'gesp', action: 'Juntar as partes', run: () => junta(t.id) }); });
    if (v.f === 'dano') { dep(1500, t => GolpeEsp.kit.leva(nome || 'Cortado ao meio', a ? a.id : '', 5, [t], null, 'sangue', { org: a ? tokC(a, sc) : null })); dep(2600, t => { if (t.cort) Store.tx('As partes se juntam', () => Store.upd('tokens', t.id, { cort: undefined })); }); }
  }
  return { LADOS, COR, limpa, anota, corpo, corta, junta, tela, golpe, RISCO, idade };
})();

(() => {
  const setTimeout = (fn, ms) => window.setTimeout(Previa.prende(fn), ms), M = GolpeEsp.mais, k = GolpeEsp.kit, { T, cen, raio, manda, leva, anda, vo, toast, comecar } = k, sc0 = () => Store.scene(), daqui = (ms, fn) => { const c = Store.S.current; setTimeout(() => { if (Store.S.current === c) fn(); }, ms); };
  const DIM = { fogo: 'infernal', gelo: 'glacial', raio: 'tempestade', sombra: 'vazio', luz: 'celestial', agua: 'abissal', terra: 'dunas', planta: 'selva', psi: 'pesadelo', vento: 'dimensional' }, dimDe = pl => DIM[pl.el] || DIM[pl.hab && Combos.DO_SITE[pl.hab.el]] || 'dimensional';
  const escapou = o => !!(o.pl.disp && o.b && o.pl.disp.fora.includes(o.b.id)), abertos = () => (sc0().por || []).filter(p => !p.ci).length, cin = o => { if (o.pl.cin) manda(Object.assign({}, o.base, { g: 'cinema' })); }, poePor = (rot, p) => Store.tx(rot, () => Store.scn({ por: Portais.limpa((sc0().por || []).concat(p)) }));
  Object.assign(M.fazer, {
    trocasombra(o) {
      const { a, b } = o; cin(o); if (escapou(o)) { toast(`${tokName(b)} escapou: ninguém trocou de lugar.`); return o.D + 400; }
      manda({ g: 'trocasombra', a: '', c: o.cor, c2: '#ffffff', r: Math.max(a.size || 1, b.size || 1), ms: o.D + 1300, n: o.D, pts: [[o.ax, o.ay], [o.bx, o.by]], bat: [[o.D, 'som'], [o.D + 520, 'clarao']] });
      o.depois(520, () => { const A = T(a.id), B = T(b.id); if (!A || !B) return; const [ax, ay] = cen(A), [bx, by] = cen(B); Store.tx(o.nome, () => { anda(A, bx, by, vo(bx, by, 'sai', 380)); anda(B, ax, ay, vo(ax, ay, 'sai', 380)); }); toast('Trocaram de lugar.', { action: 'Desfazer', run: Tools.undo }); }); return o.D + 1300;
    },
    rasgo(o) {
      const { a, pl, c } = o, x0 = pl.x0 != null ? pl.x0 : o.ax, y0 = pl.y0 != null ? pl.y0 : o.ay, L = Math.hypot(pl.x - x0, pl.y - y0); if (abertos() >= 6) { toast('Já são 6 portais abertos. Feche um.'); return 0; } cin(o);
      o.depois(0, () => { const tn = sc0().turn, p = { id: uid('po'), j: dimDe(pl), f: 'fenda', x: (x0 + pl.x) / 2, y: (y0 + pl.y) / 2, r: clamp(L / 2 / c, 0.8, 12), an: Math.atan2(pl.y - y0, pl.x - x0), mj: 1, nt: Date.now(), cr: { a: a.id, nm: o.nome, ate: tn.on ? (tn.round || 1) + 2 : 0 } }; poePor(o.nome, p); manda({ g: 'porabre', a: '', al: p.j, c: PORTAIS[p.j][1], c2: PORTAIS[p.j][3], r: p.r * 0.6, ms: 1100, pts: [[p.x, p.y]], bat: [[0, 'som'], [420, 'clarao'], [460, 'treme']] }); });
      o.depois(900, () => { const l = Arremesso.kit.naLinha(sc0(), x0, y0, pl.x, pl.y, c * 0.6, [a.id]).filter(t => !(pl.disp && pl.disp.fora.includes(t.id))); if (l.length) leva(o.nome, a.id, 3, l, null, 'sangue', { org: [x0, y0] }); }); return o.D + 1100;
    },
    guardado(o) {
      const { a, pl } = o; if (abertos() >= 6) { toast('Já são 6 portais abertos. Feche um.'); return 0; } cin(o);
      o.depois(0, () => { const p = { id: uid('po'), j: dimDe(pl), f: 'chao', x: pl.x, y: pl.y, r: 0.8, an: 0, mj: 1, nt: Date.now(), gu: { a: a.id, nm: o.nome, c: o.cor } }; poePor(o.nome, p); manda({ g: 'guardado', a: '', c: o.cor, c2: '#ffffff', r: 1, ms: 900, pts: [[o.ax, o.ay], [pl.x, pl.y]], bat: [[0, 'som'], [420, 'treme']] }); toast('Golpe guardado. Solte pela faixa de baixo.'); }); return o.D + 900;
    },
    aomeio(o) {
      const { a, b } = o; if (escapou(o)) { cin(o); o.paga(); manda({ g: 'desviou', a: '', c: '#7fe08a', ms: 1500, pts: [cen(b).slice(0, 2)] }); toast(`${tokName(b)} escapou do corte.`); return o.D + 400; }
      setTimeout(() => Metade.tela(b, v => { o.paga(); Metade.golpe(b, a, o.nome, o.pl.cin ? Object.assign({}, o.base, { cin: true }) : { nm: o.nome }, v); }), 60); return 400;
    },
  });
  function solta(m) {
    const p = (sc0().por || []).find(q => q.id === m.por), b = T(m.b); if (!p || !p.gu || !b) return; const g = p.gu, [bx, by] = cen(b);
    Previa.pede({ nome: g.nm, de: T(g.a) ? g.a : '', ids: [b.id], cancela: () => {}, ok: r => {
      Previa.desvia(r.fora, [p.x, p.y], 300); manda({ g: 'guardado', a: '', c: g.c, c2: '#ffffff', r: 1.4, ms: 900, pts: [[p.x, p.y], [bx, by]], bat: [[0, 'som'], [420, 'clarao'], [440, 'treme']] }); daqui(480, () => { if (!r.fora.length && T(b.id)) leva(g.nm, T(g.a) ? g.a : '', 4, [T(b.id)], null, undefined, { org: [p.x, p.y] }); }); daqui(700, () => Portais.fechar(p.id));
    } });
  }
  M.cliques.soltaguardado = solta;

  /* ---- quem passa pelo rasgo ---- */
  const onde = new Map(); let cena = '';
  const cruzou = (p, c, a, b) => { const ca = Math.cos(p.an) * p.r * c, sa = Math.sin(p.an) * p.r * c, x1 = p.x - ca, y1 = p.y - sa, x2 = p.x + ca, y2 = p.y + sa, d = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]), P = [x1, y1], Q = [x2, y2]; return d(a, b, P) * d(a, b, Q) < 0 && d(P, Q, a) * d(P, Q, b) <= 0; };
  function vigia(e) {
    const sc = sc0(); if (!sc) return; Metade.anota(sc); if (!isGM()) return; const nova = sc.id !== cena; if (nova) { onde.clear(); cena = sc.id; } const ras = (sc.por || []).filter(p => p.cr && !p.fe), feridos = new Map();
    for (const t of sc.tokens) { if (t.prop) continue; const q = tokC(t, sc).slice(0, 2), a = onde.get(t.id); onde.set(t.id, q); if (!a || nova || (e && e.undo) || t.hidden || t.clone || (a[0] === q[0] && a[1] === q[1])) continue; for (const p of ras) if (p.cr.a !== t.id && cruzou(p, sc.cell, a, q)) { if (!feridos.has(p)) feridos.set(p, []); feridos.get(p).push(t.id); } }
    for (const [p, l] of feridos) daqui(250, () => { const v = l.map(T).filter(Boolean); if (!v.length) return; manda({ g: 'impacto', a: '', b: '', c: PORTAIS[p.j][1], r: 1.1, ms: 800, pts: [cen(v[0]).slice(0, 2)], bat: [[0, 'treme']] }); leva(p.cr.nm, T(p.cr.a) ? p.cr.a : '', 3, v, Object.fromEntries(v.map(t => [t.id, 'atravessou o rasgo'])), 'sangue', { org: [p.x, p.y] }); });
  }
  Store.on('commit', vigia); Store.on('scene', () => vigia(null));

  /* ---- domínio contra domínio ---- */
  const lado = d => (d.w && d.h ? Math.min(d.w, d.h) / 2 : Math.min(d.r, 14)), cresce = (d, q) => (d.w && d.h ? { w: Math.max(2, d.w + q * 2), h: Math.max(2, d.h + q * 2) } : { r: clamp(Math.min(d.r, 14) + q, 2, 14) });
  function pares(sc) { const l = sc.doms || [], c = sc.cell, out = []; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (l[i].a !== l[j].a && Math.hypot(l[i].x - l[j].x, l[i].y - l[j].y) < (lado(l[i]) + lado(l[j]) + 1.5) * c) out.push([l[i], l[j]]); return out; }
  function empurra(gid, pid) {
    const l = sc0().doms || [], g = l.find(d => d.id === gid), p = l.find(d => d.id === pid); if (!g || !p || !isGM()) return; const quebra = lado(p) <= 2, L = Math.hypot(p.x - g.x, p.y - g.y) || 1, m = (lado(g) + (L / sc0().cell - lado(p))) / 2 * sc0().cell, x = g.x + (p.x - g.x) / L * m, y = g.y + (p.y - g.y) / L * m;
    manda({ g: 'impacto', a: '', b: '', c: DOMINIOS[quebra ? p.t : g.t][1], r: quebra ? 5 : 2.4, ms: 1100, pts: [quebra ? [p.x, p.y] : [x, y]], bat: [[0, 'som'], [60, 'clarao'], [100, 'treme']] });
    Store.tx(quebra ? 'O domínio quebrou' : 'O domínio avança', () => { Store.scn(M.poeDom(Object.assign({}, g, cresce(g, 1)))); const d2 = sc0().doms.filter(d => d.id !== p.id); if (quebra) Store.scn({ doms: M.limpaDoms(d2) }); else Store.scn(M.poeDom(Object.assign({}, p, cresce(p, -1)))); });
    toast(quebra ? `${p.nm} se quebrou!` : `${g.nm} avançou.`, { action: 'Desfazer', run: Tools.undo });
  }
  { const l0 = M.linhas; M.linhas = (bt, gm) => { const r = l0(bt, gm), sc = sc0(); if (!gm || !sc) return r;
    for (const [d, f] of pares(sc)) { const A = T(d.a), B = T(f.a), nA = A ? tokName(A) : d.nm, nB = B ? tokName(B) : f.nm; r.push(h('div', { class: 'ge-carga dm-vs' }, h('b', { text: 'Domínio contra domínio' }), A && B ? bt('dm-rola', '🎲 Rolar a disputa', () => Ataque.disputar(A, B, { nome: 'Domínio contra domínio', aoFim: q => (q.venceu ? empurra(d.id, f.id) : empurra(f.id, d.id)) }), 'prim') : null, bt('dm-a', `${nA} avança`, () => empurra(d.id, f.id)), bt('dm-b', `${nB} avança`, () => empurra(f.id, d.id)))); }
    for (const p of sc.por || []) if (p.gu && !p.fe) r.push(h('div', { class: 'ge-carga gu-l' }, h('b', { text: 'Guardado: ' + p.gu.nm }), bt('gu-solta', 'Soltar o golpe…', () => comecar({ g: 'soltaguardado', por: p.id, passos: ['b'], c: p.gu.c }), 'prim'))); return r; }; }

  /* ---- o desenho ---- */
  const A = GolpeArte, { h1, quad, anel, disco } = A, P0 = GolpeArteMais.passa, linha = (x, a, b, c, d, w, cor, al) => { x.globalAlpha = al == null ? 1 : Math.max(0, Math.min(1, al)); x.strokeStyle = cor; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); };
  P0.trocasombra = (x, { s, T0, P, c }) => { const T1 = T0 - (s.n || 0); if (T1 < 0) return; const r = s.r * c * 0.6; P.forEach(([X, Y], i) => { const [X2, Y2] = P[1 - i], u = Math.min(1, T1 / 520), q = T1 > 520 ? Math.max(0, 1 - (T1 - 520) / 600) : u; disco(x, X, Y, r * 1.5 * q, '#0a0812', 0.92); anel(x, X, Y, r * 1.55 * q, c * 0.1, s.c, 1); for (let k = 0; k < 16; k++) { const z = Math.min(1, u * 1.25 - k * 0.016); if (z <= 0 || T1 > 640) continue; const w = Math.sin(z * Math.PI) * c * (i ? 0.7 : -0.7), L = Math.hypot(X2 - X, Y2 - Y) || 1; quad(x, X + (X2 - X) * z - (Y2 - Y) / L * w, Y + (Y2 - Y) * z + (X2 - X) / L * w, c * (0.42 - k * 0.02), k % 4 ? '#0a0812' : s.c, 1); } for (let k = 0; k < 12; k++) { const a = h1(k, s.seed) * TAU, d = r * (1 + (T1 > 520 ? (T1 - 520) / 400 : 0)); quad(x, X + Math.cos(a) * d * 1.2, Y + Math.sin(a) * d * 1.2, c * 0.14 * q, k % 3 ? '#1a1428' : s.c, 1); } }); };
  P0.guardado = (x, { s, T0, P, c }) => { const [p, q] = P, u = Math.min(1, T0 / 420), an = Math.atan2(q[1] - p[1], q[0] - p[0]), L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (T0 < 560) for (const [w, cor] of [[0.5, '#0c0a14'], [0.34, s.c], [0.14, '#ffffff']]) { const a = Math.max(0, u - 0.45) * L, b = u * L; linha(x, p[0] + Math.cos(an) * a, p[1] + Math.sin(an) * a, p[0] + Math.cos(an) * b, p[1] + Math.sin(an) * b, c * w * s.r, cor); } if (T0 > 400) A.estouro(x, q[0], q[1], c * 1.3 * s.r, (T0 - 400) / 480, s.c, c, s.seed); };
  P0.aomeio = (x, { s, T0, P, c }) => {
    const T1 = T0, [X, Y] = P[0], an = Metade.LADOS[s.al] ? Metade.LADOS[s.al][2] : 0, ca = Math.cos(an), sa = Math.sin(an), r = s.r * c, R = Metade.RISCO; if (T1 < 0) return;
    if (T1 < R + 160) { const u = Math.min(1, T1 / 150), al = T1 > R ? 1 - (T1 - R) / 160 : 1, L = r * 2.3; for (const [w, cor] of [[0.3, '#0c0a14'], [0.17, s.c2], [0.08, '#ffffff']]) linha(x, X - ca * L, Y - sa * L, X - ca * L + ca * L * 2 * u, Y - sa * L + sa * L * 2 * u, c * w * (T1 > 150 ? 0.7 : 1.2), cor, al); }
    if (T1 > R) { const u = (T1 - R) / 1100; for (let i = 0; i < 90; i++) { const l = i % 2 ? 1 : -1, a = an + l * (Math.PI / 2) + (h1(i, s.seed) - 0.5) * 2.1, v = r * (0.7 + h1(i, 3) * 2.4), z = Math.min(1, u * (1.1 + h1(i, 6))), o = (h1(i, 8) - 0.5) * r * 1.5; if (z >= 1) continue; const e = 1 - Math.pow(1 - z, 2); quad(x, X + ca * o + Math.cos(a) * v * e, Y + sa * o + Math.sin(a) * v * e + z * z * c * 0.7, c * (0.09 + h1(i, 5) * 0.17) * (1.15 - z), i % 5 ? s.c : s.c2, 1); } }
  };
  // a faísca na fronteira dos dois domínios; o brilho do golpe guardado e do rasgo que corta
  const ch0 = GolpeArteMais.chaoExtra; GolpeArteMais.chaoExtra = (x, sc, c, t) => {
    if (ch0) ch0(x, sc, c, t); if (sc.doms && sc.doms.length > 1) for (const [d, f] of pares(sc)) { const L = Math.hypot(f.x - d.x, f.y - d.y) || 1, ux = (f.x - d.x) / L, uy = (f.y - d.y) / L, m = (lado(d) + (L / c - lado(f))) / 2 * c, H = Math.min(lado(d), lado(f)) * c * 0.85, n = Math.floor(t * 9), X = d.x + ux * m, Y = d.y + uy * m, N = 14; for (const [w, cor, k] of [[0.42, '#0c0a14', 0], [0.26, DOMINIOS[d.t][1], 1], [0.2, DOMINIOS[f.t][1], 2], [0.08, '#ffffff', 0]]) { let a = null; for (let i = 0; i <= N; i++) { const v = (i / N * 2 - 1) * H, z = (h1(i + k * 31, n) - 0.5) * c * 1.1, q = [X - uy * v + ux * z, Y + ux * v + uy * z]; if (a) linha(x, a[0], a[1], q[0], q[1], c * w, cor); a = q; } } for (let i = 0; i < 16; i++) { const v = (h1(i, n) * 2 - 1) * H, z = (h1(n, i) - 0.5) * c * 3; quad(x, X - uy * v + ux * z, Y + ux * v + uy * z, c * 0.14, i % 2 ? DOMINIOS[d.t][1] : DOMINIOS[f.t][1], 1); } }
    for (const p of sc.por || []) { if (p.fe) continue; if (p.gu) for (let i = 0; i < 3; i++) { const a = t * 2.2 + i * TAU / 3, d = p.r * c * 1.35; quad(x, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, c * 0.26, '#0c0a14', 1); quad(x, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, c * 0.15, p.gu.c, 1); } if (p.cr) { const u = (t * 0.9) % 1, L = p.r * c; for (const o of [-0.35, 0.35]) { const v = (u * 2 - 1) * L, X = p.x + Math.cos(p.an) * v - Math.sin(p.an) * o * c, Y = p.y + Math.sin(p.an) * v + Math.cos(p.an) * o * c; linha(x, X - Math.cos(p.an) * c * 0.5, Y - Math.sin(p.an) * c * 0.5, X + Math.cos(p.an) * c * 0.5, Y + Math.sin(p.an) * c * 0.5, c * 0.1, '#ffffff', 1 - u * 0.4); } } }
  };
})();
