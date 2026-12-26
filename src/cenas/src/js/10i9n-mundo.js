/* ---------------------------------------------------------------
   10i9n. O MUNDO ESPIRITUAL, POR DENTRO (lote 481). As seis ideias que o Dalmo aprovou, e o painel do Bruno (Shift+M).
   · Mora na cena: sc.me = { v: 'vulto' (quem está fora só vê vultos; o de sempre, lote 485) | 'tudo' (quem está fora vê os espíritos inteiros), pi: [as pistas { id, k, x, y, an, t }], c: { on, v, m, p, mj } (algo percebeu você) }.
   · Pistas: só aparecem dentro da zona, cortadas na beira. As que estão fora nem vão para os jogadores (publico).
   · Dois lados: t.esp (1 só lá, 2 só cá) e w.lado ('e', 'r'), em 10i9m. Aqui, o desenho das paredes de lá e do buraco nas de cá.
   · Véu fino: e.veu, em 10i9m. Puxar para cá: t.pux = { r }. Corpo e alma: o corpo t.alma = { s: id da alma }, a alma t.alma = { c: id do corpo }.
   --------------------------------------------------------------- */
const Mundo = (() => {
  const { h1, quad, disco, anel, risco, poli, elip, caixa } = PortalKit, sen = Math.sin, cos = Math.cos, FXK = 'espiritual', T = id => (id ? Store.get('tokens', id) : null), num = v => typeof v === 'number' && isFinite(v), toast = (t, o) => UI.toast(t, Object.assign({ key: 'mundo' }, o));
  const LADOS = [['', 'Os dois lados'], ['1', 'Só do outro lado'], ['2', 'Só do lado de cá']];
  const PISTAS = [['pegadas', 'Pegadas', '👣'], ['patas', 'Patas de raposa', '🦊'], ['mao', 'Marcas de mão', '✋'], ['simbolo', 'Símbolo', '🔯'], ['recado', 'Recado escrito', '📜'], ['velas', 'Velas acesas', '🕯️'], ['flores', 'Flores do além', '🌺'], ['olho', 'Olho no chão', '👁️']], PI = Object.fromEntries(PISTAS.map(p => [p[0], p]));
  const VEUS = [['sempre', 'Sempre aberto'], ['perto', 'Abre quando alguém chega perto'], ['rodada', 'Rodada sim, rodada não']];
  const PADRAO = () => ({ v: 'vulto', pi: [], c: null });
  function limpa(m) {
    if (!m || typeof m !== 'object') return null; const o = PADRAO(); if (m.v === 'tudo') o.v = 'tudo'; if (m.b) o.b = 1;
    o.pi = (Array.isArray(m.pi) ? m.pi : []).filter(p => p && num(p.x) && num(p.y) && PI[p.k]).slice(0, 60).map(p => Object.assign({ id: String(p.id || uid('pi')).slice(0, 30), k: p.k, x: Math.round(p.x), y: Math.round(p.y), an: Math.round((Number(p.an) || 0) * 100) / 100 }, p.t ? { t: String(p.t).slice(0, 90) } : null));
    if (m.c && typeof m.c === 'object') { const x = clamp(Math.round(Number(m.c.m) || 8), 2, 20); o.c = { on: m.c.on ? 1 : 0, v: clamp(Math.round(Number(m.c.v) || 0), 0, x), m: x, p: clamp(Math.round(Number(m.c.p) || 1), 1, 5), mj: m.c.mj === 0 ? 0 : 1 }; }
    return o.v === 'vulto' && !o.b && !o.pi.length && !o.c ? null : o;
  }
  const me = sc => ((sc || Store.scene()) || {}).me || PADRAO(), poe = (rot, o) => Store.tx(rot, () => Store.scn({ me: limpa(Object.assign({}, me(), o)) }));
  function publico(sc) { const m = sc.me; if (!m) return null; return limpa({ v: m.v, b: m.b, pi: m.pi.filter(p => Espiritual.noMeio(p.x, p.y, sc)), c: m.c && m.c.on && m.c.mj ? m.c : null }); }
  const jogadoresLa = sc => sc.tokens.filter(t => t.owner && !t.prop && !t.hidden && !Espiritual.espirito(t) && Espiritual.toca(t, sc));

  /* ---------------- o que muda na rodada (o mestre) ---------------- */
  function naRodada() {
    const sc = Store.scene(); if (!sc || !isGM()) return; const m = me(sc), pux = sc.tokens.filter(t => t.pux), la = m.c && m.c.on && m.c.v < m.c.m && jogadoresLa(sc).length; if (!pux.length && !la) return;
    const foi = []; Store.tx('O outro lado', () => { for (const t of pux) { if (t.pux.r > 1) Store.upd('tokens', t.id, { pux: { r: t.pux.r - 1 } }); else { Store.upd('tokens', t.id, { pux: undefined }); foi.push(tokName(t)); } } if (la) Store.scn({ me: limpa(Object.assign({}, m, { c: Object.assign({}, m.c, { v: m.c.v + m.c.p }) })) }); });
    if (foi.length) toast(foi.join(', ') + (foi.length > 1 ? ' voltaram' : ' voltou') + ' para o mundo espiritual.'); if (la && m.c.v + m.c.p >= m.c.m) { toast('Algo percebeu vocês. Abra o painel do mundo espiritual (Shift+M).', { long: true, action: 'Abrir', run: () => abrir('algo') }); try { Som.momento('misterio'); } catch (e) { /* sem som */ } }
  }

  /* ---------------- puxar para cá; corpo e alma ---------------- */
  function puxar(id, r) { const t = T(id); if (!t || !isGM()) return; if (t.esp !== 1) return toast('Só dá para puxar um token espiritual.'); Store.tx('Puxar para o mundo real', () => Store.upd('tokens', id, { pux: { r: r || 3 }, hidden: false, ch: { k: 'p:espirito', nt: Date.now() } })); toast(`${tokName(t)} foi puxado para o mundo real por ${r || 3} rodadas.`, { action: 'Desfazer', run: Tools.undo }); }
  const devolver = id => { const t = T(id); if (t && t.pux) Store.tx('Devolver ao mundo espiritual', () => Store.upd('tokens', id, { pux: undefined })); };
  const par = t => (t && t.alma ? T(t.alma.c || t.alma.s) : null);
  function alma(id) {
    const t = T(id); if (!t || t.prop || !isGM()) return; const p = par(t);
    if (p) {      // volta: a alma some, e o corpo acorda com a Vida que ela tinha
      const corpo = t.alma.s ? t : p, a = t.alma.s ? p : t; Store.tx('A alma volta ao corpo', () => { for (const e of Store.scene().effects.filter(e => e.token === a.id)) Store.del('effects', e.id); const v = {}; if (!corpo.char && a.bars) v.bars = a.bars; Store.del('tokens', a.id); Store.upd('tokens', corpo.id, Object.assign(v, { alma: undefined, conds: corpo.conds.filter(c => c !== 'inconsciente') })); }); toast(`A alma de ${tokName(corpo)} voltou.`); return;
    }
    if (t.esp === 1) return toast('Um espírito não tem corpo para deixar.');
    const sc = Store.scene(), c = sc.cell, n = JSON.parse(JSON.stringify(t)), nid = uid('tk'), dono = t.owner; for (const k of ['chefe', 'ronda', 'alerta', 'vo', 'ch', 'clone', 'gemeo', 'arena']) delete n[k];
    Object.assign(n, { id: nid, name: t.name + ' (alma)', x: clamp(t.x + c * Math.max(1, t.size || 1), 0, sc.cols * c - c * (t.size || 1)), esp: 1, hidden: false, owner: dono, alma: { c: t.id }, ch: { k: 'p:espirito', nt: Date.now() } }); if (n.x === t.x) n.x = Math.max(0, t.x - c);
    Store.tx('A alma sai do corpo', () => { Store.add('tokens', newToken(Store.scene(), n.x, n.y, n)); Store.upd('tokens', t.id, { alma: { s: nid }, conds: t.conds.includes('inconsciente') ? t.conds : t.conds.concat('inconsciente') }); Espiritual.abrirEm({ token: nid, x: 0, y: 0, r: 2 }); });
    try { Som.momento('estalo'); } catch (e) { /* sem som */ } toast(`A alma de ${tokName(t)} saiu do corpo. Para voltar, faça de novo.`, { action: 'Desfazer', run: Tools.undo });
  }

  /* ---------------- o desenho ---------------- */
  const AZ = '#bfeeff', ES = '#0a1840';
  const PISTA = {
    pegadas(x, p, c, t) { const ux = cos(p.an), uy = sen(p.an); for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, X = p.x + ux * (i - 2.5) * c * 0.42 - uy * s * c * 0.13, Y = p.y + uy * (i - 2.5) * c * 0.42 + ux * s * c * 0.13, a = 0.45 + 0.55 * Math.max(0, sen(t * 1.6 - i * 0.7)); x.globalAlpha = a; elip(x, X, Y, c * 0.11, c * 0.17, AZ, p.an + Math.PI / 2); x.globalAlpha = a; elip(x, X - ux * c * 0.2, Y - uy * c * 0.2, c * 0.08, c * 0.08, AZ); } },
    patas(x, p, c, t) { const ux = cos(p.an), uy = sen(p.an); for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, X = p.x + ux * (i - 2.5) * c * 0.42 - uy * s * c * 0.12, Y = p.y + uy * (i - 2.5) * c * 0.42 + ux * s * c * 0.12, co = sen(t * 1.6 - i * 0.7) > 0 ? '#ffffff' : '#ffb86a'; disco(x, X, Y, c * 0.09, co, 1); for (let k = -1; k < 3; k++) { const a = p.an + (k - 0.5) * 0.55; disco(x, X + cos(a) * c * 0.17, Y + sen(a) * c * 0.17, c * 0.045, co, 1); } } },
    mao(x, p, c, t) { for (let i = 0; i < 3; i++) { const X = p.x + (i - 1) * c * 0.6, Y = p.y + (h1(i, 3) - 0.5) * c * 0.4, a = (h1(i, 5) - 0.5) * 0.9 - Math.PI / 2, co = i % 2 ? '#ff8a9a' : AZ; disco(x, X, Y, c * 0.14, co, 1); for (let k = -2; k < 3; k++) { const b = a + k * 0.36, L = c * (k === -2 ? 0.22 : 0.32); risco(x, X, Y, X + cos(b) * L, Y + sen(b) * L, c * 0.075, co); } risco(x, X, Y, X, Y + c * (0.3 + 0.12 * sen(t + i)), c * 0.05, co); } },
    simbolo(x, p, c, t) { const R = c * 0.85, gi = t * 0.25; anel(x, p.x, p.y, R, c * 0.09, AZ, 1); anel(x, p.x, p.y, R * 0.72, c * 0.05, '#7ab8ff', 1); for (const s of [0, Math.PI]) for (let i = 0; i < 3; i++) { const a = gi + s + i / 3 * TAU, b = a + TAU / 3; risco(x, p.x + cos(a) * R * 0.7, p.y + sen(a) * R * 0.7, p.x + cos(b) * R * 0.7, p.y + sen(b) * R * 0.7, c * 0.06, '#ffffff'); } disco(x, p.x, p.y, c * (0.13 + 0.03 * sen(t * 3)), '#ffffff', 1); for (let i = 0; i < 8; i++) { const a = -gi * 1.4 + i / 8 * TAU; quad(x, p.x + cos(a) * R * 0.86, p.y + sen(a) * R * 0.86, c * 0.1, '#ffe08a', 1); } },
    recado(x, p, c, t) { const w = c * 0.5, y = p.y + sen(t * 1.4 + p.x) * c * 0.05; caixa(x, p.x - w - c * 0.05, y - c * 0.35, w * 2 + c * 0.1, c * 0.7, ES); caixa(x, p.x - w, y - c * 0.3, w * 2, c * 0.6, '#f4ecd8'); for (let i = 0; i < 4; i++) caixa(x, p.x - w * 0.8, y - c * 0.2 + i * c * 0.12, w * (1.6 - h1(i, 4) * 0.7), c * 0.05, '#5a4a6a'); },
    velas(x, p, c, t) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2, X = p.x + cos(a) * c * 0.6, Y = p.y + sen(a) * c * 0.42, H = c * (0.22 + h1(i, 2) * 0.16), f = Math.floor(t * 8 + i * 3) % 2 * c * 0.03; caixa(x, X - c * 0.08, Y - H, c * 0.16, H, '#f4f8ff'); caixa(x, X + c * 0.03, Y - H, c * 0.05, H, '#a8b8d8'); disco(x, X, Y - H - c * 0.1 - f, c * 0.1, '#3a8aff', 1); disco(x, X, Y - H - c * 0.08, c * 0.055, '#ffffff', 1); } },
    flores(x, p, c, t) { for (let i = 0; i < 6; i++) { const X = p.x + (h1(i, 1) - 0.5) * c * 1.7, Y = p.y + (h1(i, 2) - 0.5) * c * 1.1, H = c * (0.45 + h1(i, 3) * 0.25), v = sen(t * 1.2 + i) * c * 0.05; risco(x, X, Y, X + v, Y - H, c * 0.06, '#2f8a6a'); for (let k = 0; k < 7; k++) { const a = -Math.PI * k / 6; risco(x, X + v, Y - H, X + v + cos(a) * c * 0.24, Y - H + sen(a) * c * 0.2, c * 0.055, k % 2 ? '#ff4a5a' : '#ff9aa8'); } quad(x, X + v, Y - H, c * 0.09, '#ffe08a', 1); } },
    olho(x, p, c, t) { const ab = (t * 0.3 + h1(p.x, p.y)) % 3 < 0.12 ? 0.1 : 1, R = c * 0.62, m = sen(t * 0.6 + p.x) * R * 0.32; elip(x, p.x, p.y, R * 1.12, R * 0.6 * ab + c * 0.05, ES); elip(x, p.x, p.y, R, R * 0.5 * ab, '#f4fbff'); if (ab === 1) { disco(x, p.x + m, p.y, R * 0.38, '#3a7ae8', 1); disco(x, p.x + m, p.y, R * 0.17, '#05060f', 1); quad(x, p.x + m - R * 0.14, p.y - R * 0.14, c * 0.1, '#ffffff', 1); } },
  };
  // embaixo dos tokens, dentro da zona: as pistas, as paredes de lá, o buraco nas de cá, o fio da alma
  function noChao(sc, o, ab, t, corta) {
    const c = sc.cell, m = me(sc), gm = isGM(), ve = Espiritual.enxergo(sc), pi = ve ? m.pi : [], ws = sc.walls.filter(w => w.lado), fios = sc.tokens.filter(k => k.alma && k.alma.c && T(k.alma.c) && tokShown(k, sc) && !T(k.alma.c).hidden);
    if (gm && pi.length) o.emPixel(x => { for (const p of pi) if (!Espiritual.noMeio(p.x, p.y, sc)) { x.save(); x.globalAlpha = 1; anel(x, p.x, p.y, c * 0.75, c * 0.05, '#8fd8ff', 0.7); x.translate(p.x, p.y); x.scale(0.55, 0.55); x.translate(-p.x, -p.y); PISTA[p.k](x, p, c, 1.2); x.restore(); } });
    if (ab.length && (pi.length || ws.length)) o.emPixel(x => { x.save(); corta(x); for (const p of pi) if (gm || Espiritual.noMeio(p.x, p.y, sc)) { x.globalAlpha = 1; PISTA[p.k](x, p, c, t); }
      for (const w of ws) { const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1) || 1, n = Math.max(1, Math.round(L / (c * 0.34))), ux = (w.x2 - w.x1) / L, uy = (w.y2 - w.y1) / L; for (let i = 0; i < n; i++) { const X = w.x1 + ux * (i + 0.5) * L / n, Y = w.y1 + uy * (i + 0.5) * L / n; if (w.lado === 'e') { const s = c * 0.2, cl = sen(t * 2 + i * 0.8) > 0.6; caixa(x, X - s, Y - s * 1.5, s * 2, s * 2.3, ES); caixa(x, X - s * 0.82, Y - s * 1.32, s * 1.64, s * 0.95, cl ? '#ffffff' : AZ); caixa(x, X - s * 0.82, Y - s * 0.24, s * 1.64, s * 0.85, i % 2 ? '#6aa8e8' : '#8ac8f8'); } else { disco(x, X, Y, c * 0.24, '#0a0c1c', 1); if (h1(i, 7) > 0.35) quad(x, X + (h1(i, 1) - 0.5) * c * 0.5, Y + (h1(i, 2) - 0.5) * c * 0.5, c * (0.1 + h1(i, 3) * 0.12), i % 2 ? '#8a94b8' : '#5a6488', 1); } } } x.restore(); });
    if (fios.length) o.emPixel(x => { for (const k of fios) { const b = T(k.alma.c), [X, Y] = tokC(k, sc), [X2, Y2] = tokC(b, sc), L = Math.hypot(X2 - X, Y2 - Y) || 1, n = Math.max(4, Math.round(L / (c * 0.25))), nx = -(Y2 - Y) / L, ny = (X2 - X) / L; let px = X, py = Y; for (let i = 1; i <= n; i++) { const u = i / n, d = sen(u * 9 - t * 3) * c * 0.16 * sen(u * Math.PI), qx = X + (X2 - X) * u + nx * d, qy = Y + (Y2 - Y) * u + ny * d; risco(x, px, py, qx, qy, c * 0.13, ES); risco(x, px, py, qx, qy, c * 0.06, (i + Math.floor(t * 9)) % 7 ? '#c8d4e8' : '#ffffff'); px = qx; py = qy; } } });
  }
  // por cima dos tokens: o texto dos recados e os olhos de quem percebeu
  function porCima(x, sc, ab, t) {
    const m = me(sc), c = sc.cell, C = m.c; if (C && C.on && C.v > 0) { const n = Math.ceil(C.v / C.m * 16), cheio = C.v >= C.m; for (const [, g, u] of ab) if (u > 0.9) for (let i = 0; i < n; i++) { const a = i * 2.4 + 0.6, R = g.R * (0.86 - h1(i, 2) * 0.12), X = g.x + cos(a) * R, Y = g.y + sen(a) * R, s = c * (0.08 + h1(i, 3) * 0.1) * (cheio ? 1.2 : 1), pi = (t * 0.4 + h1(i, 5) * 4) % 4 < 0.16; for (const z of [-1, 1]) { elip(x, X + z * s * 1.3, Y, s * 1.15, pi ? s * 0.15 : s * 0.85, '#05060f'); if (!pi) { elip(x, X + z * s * 1.3, Y, s * 0.85, s * 0.6, cheio ? '#ff3a4a' : '#ffe08a'); quad(x, X + z * s * 1.3 - cos(a) * s * 0.3, Y - sen(a) * s * 0.25, s * 0.55, '#05060f', 1); } } } }
  }
  // os recados, em letra de verdade (fora do quadro de pontinhos)
  function textos(x, sc) {
    const m = me(sc), c = sc.cell; if (!Espiritual.enxergo(sc)) return; for (const p of m.pi) if (p.t && Espiritual.noMeio(p.x, p.y, sc)) texto(x, p.t, p.x, p.y - c * 0.55, c);
  }
  function texto(x, s, X, Y, c) {
    const f = Math.max(11, Math.round(c * 0.27)), pal = s.split(/\s+/), ls = ['']; for (const w of pal) { if ((ls[ls.length - 1] + ' ' + w).length > 24 && ls[ls.length - 1]) ls.push(w); else ls[ls.length - 1] = (ls[ls.length - 1] + ' ' + w).trim(); }
    x.save(); x.font = `700 ${f}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; const W = Math.max(...ls.map(l => x.measureText(l).width)) + f, H = ls.length * f * 1.2 + f * 0.5; x.globalAlpha = 0.94; x.fillStyle = ES; x.fillRect(X - W / 2, Y - H, W, H); x.strokeStyle = AZ; x.lineWidth = Math.max(1.5, c * 0.03); x.strokeRect(X - W / 2, Y - H, W, H); x.fillStyle = '#f4fbff'; x.globalAlpha = 1; ls.forEach((l, i) => x.fillText(l, X, Y - H + f * 0.85 + i * f * 1.2)); x.restore();
  }

  /* ---------------- a mira: pôr no mapa ---------------- */
  let mira = null;      // { k: 'pista' | 'veu', q: o tipo, t, r, p }
  const ativa = () => !!mira;
  function comecar(o) { GolpeEsp.cancelar(); EfeitosMestre.cancelar(); Portais.cancelar(); if (Arremesso.ativa()) Arremesso.cancelar(); mira = Object.assign({ p: null }, o); Passos.mostra('mundo', { tit: o.k === 'veu' ? 'Véu fino' : 'Pista: ' + PI[o.q][1], i: 0, passos: [{ n: 'Onde', d: 'Clique no mapa. Esc termina.' }], botoes: [], cancela: cancelar }); Render.request(); }
  function cancelar() { if (!mira) return false; mira = null; Passos.tira('mundo'); Render.request(); return true; }
  function clique(p) {
    if (!mira) return false; const m = mira;
    if (m.k === 'veu') { Store.tx('Véu fino', () => Espiritual.abrirEm({ x: p.x, y: p.y, r: m.r || 2, veu: m.q })); cancelar(); }
    else { const l = me().pi; if (l.length >= 60) { toast('Já são 60 pistas nesta cena. Tire uma.'); return true; } poe('Pista espiritual', { pi: l.concat({ id: uid('pi'), k: m.q, x: p.x, y: p.y, an: m.u ? Math.atan2(p.y - m.u.y, p.x - m.u.x) : 0, t: m.t }) }); m.u = p; if (m.t) cancelar(); }
    pintar(1); return true;
  }
  function mover(p) { if (mira) { mira.p = { x: p.x, y: p.y }; Render.request(); } }
  function desenharMira(ctx, px, sc) { if (!mira || !mira.p) return; const c = sc.cell, r = mira.k === 'veu' ? (mira.r || 2) * c : c * 0.75; ctx.save(); ctx.lineWidth = 3 * px; ctx.setLineDash([8 * px, 6 * px]); ctx.strokeStyle = '#8fd8ff'; ctx.fillStyle = 'rgba(143,216,255,0.2)'; ctx.beginPath(); ctx.arc(mira.p.x, mira.p.y, r, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); }
  document.addEventListener('keydown', e => { if (mira && e.key === 'Escape' && !UI.modalOpen()) { e.preventDefault(); e.stopPropagation(); cancelar(); } }, true);

  /* ---------------- o painel do mestre ---------------- */
  let el = null, aba = 'zonas', chAnt = '', recado = '', tamVeu = 2, rodPux = 3;
  const ABAS = [['zonas', 'Zonas'], ['gente', 'Espíritos'], ['pistas', 'Pistas'], ['lados', 'Dois lados'], ['algo', 'Perigo']];
  const bt = (cl, rot, run, o) => h('button', Object.assign({ type: 'button', class: 'chp-b ' + cl, onclick: run }, o), ...(Array.isArray(rot) ? rot : [h('span', { text: rot })]));
  const ic = (i, n, d) => [h('i', { 'aria-hidden': 'true', text: i }), h('span', {}, h('b', { text: n }), d ? h('small', { text: d }) : null)], ver = t => { const [x, y] = tokC(t, Store.scene()); Render.centerOn(x, y); }, h4 = t => h('h4', { text: t }), nota = t => h('p', { class: 'note', text: t }), linha = (...l) => h('div', { class: 'chp-linha' }, ...l.filter(Boolean));
  const muda = (id, o, rot) => Store.tx(rot || 'Mundo espiritual', () => Store.upd('effects', id, o)), escolhidos = () => selOf('tokens');
  function inteira(sc) { const c = sc.cell; return { x: sc.cols * c / 2, y: sc.rows * c / 2, r: Math.ceil(Math.hypot(sc.cols, sc.rows) / 2) + 2, veu: 'sempre', tudo: 1 }; }
  // (lote 482) quanto a zona cresce por cauda da Kitsune: o Bruno escolhe aqui
  function caudas(sc) {
    const P = Caudas.prefs(), põe = o => { Caudas.poePrefs(o); pintar(1); }, l = sc.tokens.map(t => [t, Caudas.de(t)]).filter(q => q[1]), num = v => String(v).replace('.', ',');
    return [h('div', { class: 'me-cau' }, bt('', '−', () => põe({ p: Math.max(0, P.p - 0.5) }), { 'aria-label': 'Menos por cauda', id: 'me-cau-menos' }), h('b', { id: 'me-cau-v', text: P.p ? `+${num(P.p)} por cauda` : 'As caudas não mudam a área' }), bt('', '+', () => põe({ p: Math.min(3, P.p + 0.5) }), { 'aria-label': 'Mais por cauda', id: 'me-cau-mais' })),
      P.p ? nota(`Habilidade com raio 3: 1 cauda dá ${num(3 + P.p)}, 3 caudas dão ${num(3 + P.p * 3)}, 9 caudas dão ${num(Math.min(24, 3 + P.p * 9))} quadrados.`) : null, UI.kit.seg('me-cau-so', String(P.so), [['0', 'Conta todas que tem'], ['1', 'Só as acesas']], v => põe({ so: Number(v) })),
      l.length ? h('div', { class: 'chp-lista' }, l.map(([t, c]) => h('div', { class: 'me-item' }, h('b', { text: tokName(t) }), h('span', { text: `${c.n} ${c.n === 1 ? 'cauda' : 'caudas'} (${c.v} ${c.v === 1 ? 'acesa' : 'acesas'}) · ${Caudas.NOME[c.k].replace('Kitsune ', '')}` }), bt('mini', t.semCau ? 'Mostrar' : 'Esconder', () => Store.tx('Caudas', () => Store.upd('tokens', t.id, { semCau: t.semCau ? undefined : 1 })), { title: 'Esconder as caudas no token (o disfarce)' })))) : null];
  }
  const CORPOS = {
    zonas(sc) {
      const zs = sc.effects.filter(e => e.fx === FXK), tudo = zs.find(e => e.tudo), gente = sc.tokens.filter(t => !t.prop && !t.hidden && t.owner && !Espiritual.doDono(t.id).length), m = me(sc);
      return [bt(tudo ? 'prox' : 'forte', ic('🌌', tudo ? 'Voltar a cena ao normal' : 'A cena inteira vira o outro lado', ''), () => Store.tx(tudo ? 'Voltar ao mundo real' : 'A cena no mundo espiritual', () => { if (tudo) Store.del('effects', tudo.id); else Espiritual.abrirEm(inteira(Store.scene())); }), { id: 'me-tudo' }),
        bt(m.b ? 'prox' : '', ic('🦊', m.b ? 'Batalha espiritual ligada. Apertar desliga' : 'Batalha espiritual', 'As caudas das Kitsunes aparecem, mesmo no mundo real.'), () => poe(m.b ? 'Fim da batalha espiritual' : 'Batalha espiritual', { b: m.b ? 0 : 1 }), { id: 'me-batalha' }),
        h4('Abertas agora'), zs.filter(e => e !== tudo).length ? h('div', { class: 'chp-lista' }, zs.filter(e => e !== tudo).map(e => { const t = T(e.token); return h('div', { class: 'me-item' }, h('b', { text: t ? tokName(t) : e.veu ? 'Véu fino' : 'Zona no mapa' }), h('span', { text: e.veu && !Espiritual.aberto(e, sc) ? 'fechado agora' : `${e.r} de raio` }), bt('mini', '−', () => muda(e.id, { r: Math.max(1, Math.round(e.r) - 1) }), { 'aria-label': 'Menor' }), bt('mini', '+', () => muda(e.id, { r: Math.min(24, e.r + 1) }), { 'aria-label': 'Maior' }), bt('mini', 'Ver', () => (t ? ver(t) : Render.centerOn(e.x, e.y))), bt('mini fraco', 'Fechar', () => Store.tx('Fechar a zona', () => Store.del('effects', e.id))), e.veu ? h('div', { class: 'me-modo' }, UI.kit.seg('me-veu-' + e.id, e.veu, VEUS.map(([k, n]) => [k, { sempre: 'Sempre', perto: 'Perto', rodada: 'Rodada' }[k], n]), v => muda(e.id, { veu: v }))) : null); })) : nota('Nenhuma.'),
        gente.length ? h4('Levar um jogador para lá') : null, gente.length ? h('div', { class: 'chp-grade' }, gente.map(t => bt('', ic('🫰', tokName(t)), () => Espiritual.abrir(t.id, 4), { 'data-me': 'ir-' + t.id }))) : null,
        h4('Véu fino: um lugar em que o outro lado vaza'), UI.kit.field('Tamanho', UI.kit.seg('me-tv', String(tamVeu), [['1', 'Pequeno'], ['2', 'Médio'], ['4', 'Grande']], v => { tamVeu = Number(v); pintar(1); })), h('div', { class: 'chp-lista' }, VEUS.map(([k, n]) => bt('', ic({ sempre: '🌀', perto: '🚶', rodada: '⏳' }[k], n), () => comecar({ k: 'veu', q: k, r: tamVeu }), { 'data-me': 'veu-' + k }))),
        h4('Caudas: quanto mais, maior a área'), ...caudas(sc),
        h4('Quem está fora da zona vê'), UI.kit.seg('me-v', m.v, [['vulto', 'Só vultos'], ['tudo', 'Os espíritos inteiros']], v => poe('Quem vê o outro lado', { v }))];
    },
    gente(sc) {
      const l = sc.tokens.filter(t => t.esp === 1 && !t.prop && !t.alma), sel = escolhidos().filter(t => !t.prop), esc = sc.tokens.filter(t => !t.prop && t.hidden && t.esp !== 1), al = sc.tokens.filter(t => t.alma && t.alma.s && T(t.alma.s)), gente = sc.tokens.filter(t => !t.prop && !t.hidden && t.owner && !t.alma && t.esp !== 1);
      return [bt('forte', ic('👻', sel.length ? 'Tornar espiritual: ' + sel.map(tokName).join(', ').slice(0, 40) : 'Escolha um token no mapa', sel.length ? '' : 'Depois aperte aqui para ele virar espírito.'), () => { if (!sel.length) return toast('Clique num token do mapa primeiro.'); Store.tx('Token espiritual', () => sel.forEach(t => Store.upd('tokens', t.id, { esp: 1, pux: undefined }))); }, { id: 'me-tornar' }),
        h4('Espíritos desta cena'), l.length ? h('div', { class: 'chp-lista' }, l.map(t => h('div', { class: 'me-item' }, h('b', { text: tokName(t) }), h('span', { text: t.pux ? `aqui por ${t.pux.r} ${t.pux.r === 1 ? 'rodada' : 'rodadas'}` : t.hidden ? 'escondido' : Espiritual.toca(t, sc) ? 'à vista' : 'do outro lado' }), bt('mini', 'Ver', () => ver(t)), t.pux ? bt('mini forte', 'Devolver', () => devolver(t.id)) : bt('mini forte', 'Puxar para cá', () => puxar(t.id, rodPux), { 'data-me': 'puxa-' + t.id }), bt('mini fraco', 'Virar comum', () => Store.tx('Token do mundo real', () => Store.upd('tokens', t.id, { esp: undefined, pux: undefined })))))) : nota('Nenhum ainda.'),
        UI.kit.field('Puxado fica por', UI.kit.seg('me-rp', String(rodPux), [['1', '1 rodada'], ['3', '3'], ['5', '5'], ['99', 'Até devolver']], v => { rodPux = Number(v); pintar(1); })),
        esc.length ? h4('Escondidos: pôr do outro lado') : null, esc.length ? h('div', { class: 'chp-grade' }, esc.slice(0, 12).map(t => bt('', ic('🌫️', tokName(t)), () => Store.tx('Pôr no mundo espiritual', () => Store.upd('tokens', t.id, { esp: 1, hidden: false })), { 'data-me': 'por-' + t.id }))) : null,
        h4('Corpo e alma'), nota('O corpo fica caído. A alma anda do outro lado, presa por um fio.'), h('div', { class: 'chp-grade' }, al.map(t => bt('prox', ic('🧵', 'Voltar: ' + tokName(t)), () => alma(t.id), { 'data-me': 'volta-' + t.id })).concat(gente.map(t => bt('', ic('🧘', tokName(t)), () => alma(t.id), { 'data-me': 'alma-' + t.id }))))];
    },
    pistas(sc) {
      const l = me(sc).pi, tx = h('input', { class: 'in', id: 'me-tx', maxlength: 90, value: recado, placeholder: 'O que está escrito? Ex.: Não olhe para a lua', oninput: e => { recado = e.target.value; }, onkeydown: e => e.stopPropagation() });
      return [nota('Escolha e clique no mapa. Só aparecem dentro da zona. As pegadas seguem o caminho dos seus cliques.'), h('div', { class: 'chp-grade' }, PISTAS.filter(p => p[0] !== 'recado').map(([k, n, i]) => bt(mira && mira.q === k ? 'prox' : '', ic(i, n), () => { comecar({ k: 'pista', q: k }); pintar(1); }, { 'data-me': 'p-' + k }))),
        h4('Recado'), h('div', { class: 'chp-falar' }, tx, bt('forte', 'Pôr', () => { const v = tx.value.trim(); if (!v) return toast('Escreva o recado primeiro.'); comecar({ k: 'pista', q: 'recado', t: v }); recado = ''; }, { id: 'me-recado' })),
        h4(`Nesta cena (${l.length})`), l.length ? h('div', { class: 'chp-lista' }, l.map(p => h('div', { class: 'me-item' }, h('b', { text: PI[p.k][2] + ' ' + (p.t || PI[p.k][1]) }), h('span', { text: Espiritual.noMeio(p.x, p.y, sc) ? 'à vista' : 'escondida' }), bt('mini', 'Ver', () => Render.centerOn(p.x, p.y)), bt('mini fraco', 'Tirar', () => poe('Tirar a pista', { pi: me().pi.filter(q => q.id !== p.id) }))))) : nota('Nenhuma.')];
    },
    lados(sc) {
      const toks = escolhidos(), ws = selOf('walls'), n = toks.length + ws.length, poeLado = v => Store.tx('De que lado existe', () => { toks.forEach(t => Store.upd('tokens', t.id, { esp: v === 'e' ? 1 : v === 'r' ? 2 : undefined, pux: undefined })); ws.forEach(w => Store.upd('walls', w.id, { lado: v || undefined })); }), l = sc.tokens.filter(t => t.prop && t.esp), lw = sc.walls.filter(w => w.lado);
      return [nota('O mesmo lugar, diferente do outro lado. Uma parede que só existe lá. Uma porta que some.'), h('div', { class: 'chp-agora ' + (n ? 'forte' : 'calmo') }, h('div', {}, h('b', { text: n ? `${n} ${n === 1 ? 'escolhido' : 'escolhidos'} no mapa` : 'Escolha no mapa' }), h('p', { text: n ? 'Onde existe?' : 'Clique num objeto, token ou parede. Shift junta mais.' }))),
        h('div', { class: 'chp-lista' }, [['e', '🌌', 'Só do outro lado', 'Aparece dentro da zona.'], ['r', '🌍', 'Só do lado de cá', 'Some dentro da zona. Parede: dá para passar.'], ['', '☯️', 'Dos dois lados', 'O normal.']].map(([k, i, a, d]) => bt('', ic(i, a, d), () => { if (!n) return toast('Escolha alguma coisa no mapa primeiro.'); poeLado(k); }, { 'data-me': 'lado-' + (k || 'dois') }))),
        l.length + lw.length ? h4('Com um lado só') : null, l.length ? h('div', { class: 'chp-lista' }, l.map(t => h('div', { class: 'me-item' }, h('b', { text: (Props.P[t.prop] || {}).n || tokName(t) }), h('span', { text: t.esp === 1 ? 'só lá' : 'só cá' }), bt('mini', 'Ver', () => ver(t))))) : null, lw.length ? nota(`${lw.length} ${lw.length === 1 ? 'parede' : 'paredes'} com um lado só. No mapa: azul só existe lá, rosa só existe cá.`) : null];
    },
    algo(sc) {
      const c = me(sc).c || { on: 0, v: 0, m: 8, p: 1, mj: 1 }, põe = (o, r) => poe(r || 'Algo percebeu você', { c: Object.assign({}, c, o) }), cheio = c.on && c.v >= c.m, la = jogadoresLa(sc), vem = sc.tokens.filter(t => !t.prop && !t.alma && !t.owner && (t.hidden || (t.esp === 1 && !Espiritual.toca(t, sc))));
      return [nota('Cada rodada com um jogador lá dentro enche a barra. Os olhos vão abrindo em volta deles.'), bt(c.on ? 'prox' : 'forte', ic('👁️', c.on ? 'Ligado. Apertar desliga' : 'Ligar'), () => põe({ on: c.on ? 0 : 1 }), { id: 'me-c-on' }),
        c.on ? h('div', { class: 'chp-barra' + (cheio ? ' on' : '') }, h('i', { style: { width: c.v / c.m * 100 + '%' } }), h('span', { text: cheio ? 'Percebeu vocês!' : `${c.v} de ${c.m}` })) : null, c.on ? linha(bt('', '−1', () => põe({ v: Math.max(0, c.v - 1) })), bt('', '+1', () => põe({ v: Math.min(c.m, c.v + 1) }), { id: 'me-c-mais' }), bt('fraco', 'Zerar', () => põe({ v: 0 }))) : null,
        c.on ? nota(la.length ? 'Lá dentro agora: ' + la.map(tokName).join(', ') + '.' : 'Ninguém lá dentro agora: a barra não anda.') : null,
        UI.kit.field('A barra enche em', UI.kit.seg('me-c-m', String(c.m), [['4', '4'], ['6', '6'], ['8', '8'], ['12', '12']], v => põe({ m: Number(v) }))), UI.kit.field('Os jogadores veem os olhos', UI.kit.seg('me-c-mj', String(c.mj), [['1', 'Sim'], ['0', 'Não']], v => põe({ mj: Number(v) }))),
        h4('Quem chega'), vem.length ? h('div', { class: 'chp-grade' }, vem.slice(0, 14).map(t => bt(cheio ? 'forte' : '', ic('👹', tokName(t)), () => chega(t.id), { 'data-me': 'vem-' + t.id }))) : nota('Esconda um token dos jogadores e ele aparece aqui.')];
    },
  };
  // alguém do outro lado chega: na beira de uma zona aberta, já como espírito
  function chega(id) {
    const sc = Store.scene(), t = T(id), z = Espiritual.zonas(sc)[0]; if (!t) return; if (!z) return toast('Abra uma zona primeiro: é nela que ele chega.'); const g = FX.geom(z, sc), c = sc.cell, s = (t.size || 1) * c, a = Math.random() * TAU, R = Math.min(g.R * 0.62, 7 * c), livre = Reforco.lugares({ cell: c, cols: sc.cols, rows: sc.rows, tokens: sc.tokens.filter(q => !q.hidden && q.id !== id) }, { x: clamp(g.x + cos(a) * R - s / 2, 0, sc.cols * c - s), y: clamp(g.y + sen(a) * R - s / 2, 0, sc.rows * c - s) }, 1, Math.max(1, Math.round(t.size || 1)))[0];
    Store.tx('Algo chegou', () => { Store.upd('tokens', id, { esp: 1, pux: undefined, hidden: false, x: livre[0], y: livre[1], ch: { k: 'p:espirito', nt: Date.now() } }); const m = me(); if (m.c) Store.scn({ me: limpa(Object.assign({}, m, { c: Object.assign({}, m.c, { v: 0 }) })) }); }); try { Som.momento('trovao'); } catch (e) { /* sem som */ } Marcas.tela('treme'); if (Nuvem.fxTela) Nuvem.fxTela('treme');
  }
  function pintar(forca) {
    if (!el) return; const sc = Store.scene(); if (!isGM() || !sc) return fechar(); const ch = JSON.stringify([aba, sc.id, sc.me, sc.effects.filter(e => e.fx === FXK).map(e => [e.id, e.r, e.veu, Espiritual.aberto(e, sc)]), sc.tokens.map(t => [t.id, t.name, t.esp, t.pux, t.hidden, t.alma, t.owner, Espiritual.toca(t, sc)]), sc.walls.filter(w => w.lado).length, App.sel.map(s => s.id), sc.tokens.map(t => t.semCau || 0).join(''), mira && mira.q, tamVeu, rodPux]);
    if (!forca && ch === chAnt) return; const fo = document.activeElement; if (!forca && fo && el.contains(fo) && fo.tagName === 'INPUT') return; chAnt = ch; const rol = el.querySelector('.chp-corpo'), topo = rol ? rol.scrollTop : 0, m = me(sc), n = Espiritual.zonas(sc).length;
    el.replaceChildren(h('header', {}, h('div', { class: 'chp-tt' }, h('b', { text: 'Mundo espiritual' }), h('small', { text: n ? `${n} ${n === 1 ? 'zona aberta' : 'zonas abertas'}` : 'fechado' })), bt('mini', '×', fechar, { 'aria-label': 'Fechar o painel', id: 'me-x' })),
      m.c && m.c.on && m.c.v >= m.c.m && aba !== 'algo' ? h('div', { class: 'chp-agora forte' }, h('div', {}, h('b', { text: 'Algo percebeu vocês!' })), bt('forte', 'Escolher quem chega', () => { aba = 'algo'; pintar(1); })) : '',
      h('nav', { class: 'chp-abas', role: 'tablist' }, ABAS.map(([k, r]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(aba === k), class: aba === k ? 'on' : '', id: 'me-a-' + k, onclick: () => { aba = k; pintar(1); el.querySelector('.chp-corpo').scrollTop = 0; } }, r))),
      h('div', { class: 'chp-corpo' }, CORPOS[aba](sc).filter(Boolean))); el.querySelector('.chp-corpo').scrollTop = topo;
  }
  function abrir(a) { if (!isGM()) return; ChefePainel.fechar(); if (a) aba = a; if (!el) { el = h('section', { class: 'chp me-p', id: 'mundoPainel', 'aria-label': 'Mundo espiritual' }); document.getElementById('stage').parentNode.append(el); document.body.classList.add('chp-on'); } chAnt = ''; pintar(1); }
  function fechar() { if (el) { el.remove(); el = null; document.body.classList.remove('chp-on'); cancelar(); } }
  const alterna = () => (el ? fechar() : abrir());
  let pend = 0; const logo = () => { if (el && !pend) pend = setTimeout(() => { pend = 0; try { pintar(); } catch (e) { console.warn('mundo espiritual', e); } }, 80); }; Store.on('commit', logo); Store.on('scene', logo); setInterval(logo, 500);
  return { LADOS, PISTAS, limpa, publico, naRodada, puxar, devolver, alma, par, noChao, porCima, textos, comecar, ativa, cancelar, clique, mover, desenharMira, abrir, fechar, alterna, aberto: () => !!el, chega, me };
})();
