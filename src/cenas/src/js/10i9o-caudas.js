/* ---------------------------------------------------------------
   10i9o. AS CAUDAS DA KITSUNE NO TOKEN (lote 482). Pedido do Dalmo; o Bruno aceitou que a área do mundo espiritual cresce com as caudas.
   · Quantas: a barra Caudas da ficha (ou, no NPC, a barra de raça que o mestre pôs). O máximo é quantas ela tem; o valor, quantas estão acesas.
   · Três jeitos: lunar (branca, com a ponta de luar), ayto (de sombra, com a ponta roxa) e nirus (verde, de mata).
   · Só o aparelho que lê a ficha faz a conta; os outros recebem pronto em t.cau (07c). t.semCau = 1: as caudas escondidas (o disfarce).
   · Store.S.prefs.caudas = { p: quadrados por cauda, so: 1 (só as acesas) }: quanto a zona cresce. O Bruno muda no painel (Shift+M).
   --------------------------------------------------------------- */
const Caudas = (() => {
  const JEITO = { kitsune: 'lunar', ayto: 'ayto', nirus: 'nirus' }, NOME = { lunar: 'Kitsune lunar', ayto: 'Kitsune Ayto', nirus: 'Kitsune Nirus' }, guarda = new Map(), sen = Math.sin, cos = Math.cos;
  const limpa = c => (c && typeof c === 'object' && NOME[c.k] && c.n > 0 ? { k: c.k, n: clamp(Math.round(c.n), 1, 9), v: clamp(Math.round(Number(c.v) || 0), 0, 9) } : null);
  function conta(t) {
    if (!t || t.prop) return null; const P0 = window.TC && window.TC.barras;
    if (t.char && typeof Fichas !== 'undefined' && Fichas.barrasDeArvore && Fichas.get(t.char)) { let l = []; try { l = Fichas.barrasDeArvore(t) || []; } catch (e) { l = []; } for (const x of l) for (const aid of x.arvs || []) { const a = Fichas.arvore ? Fichas.arvore(aid) : null, n = String((a && a.nome) || aid).toLowerCase(); if (!/kitsune/.test(n)) continue; return limpa({ k: /ayto/.test(n) ? 'ayto' : /nirus/.test(n) ? 'nirus' : 'lunar', n: x.max, v: x.v }); } return null; }
    if (t.pb && typeof t.pb === 'object') for (const id of Object.keys(JEITO)) if (t.pb[id]) { const b = (t.bars || []).find(x => x && x.on !== false && String(x.ref || '').endsWith(id)); if (b) return limpa({ k: JEITO[id], n: b.m, v: b.v }); }
    void P0; return limpa(t.cau);
  }
  function de(t) { const g = guarda.get(t.id), n = performance.now(); if (g && n - g.t < 700 && g.r === t) return g.c; if (guarda.size > 300) guarda.clear(); const c = conta(t); guarda.set(t.id, { t: n, c, r: t }); return c; }
  const prefs = () => { const p = (Store.S.prefs && Store.S.prefs.caudas) || {}; return { p: Number.isFinite(p.p) ? clamp(p.p, 0, 3) : 1, so: p.so ? 1 : 0 }; }, poePrefs = o => { Store.S.prefs.caudas = Object.assign(prefs(), o); Persist.meta({ pub: true }); };
  // o raio da zona de quem abre: o da habilidade mais o que as caudas dão
  function raio(t, r) { const c = de(t), P = prefs(); return c ? Math.min(24, r + (P.so ? c.v : c.n) * P.p) : r; }

  /* ---------------- o desenho: um quadro de pontinhos por jeito, quantidade e balanço ---------------- */
  const COR = { lunar: { e: '#22304e', b: ['#8fa4cc', '#c8d8f0', '#ffffff'], p: ['#7fc8ff', '#e0f6ff'], x: ['#2c3448', '#4e5a74', '#6a7690'] }, ayto: { e: '#07040e', b: ['#150c24', '#2a1848', '#4a2a78'], p: ['#a040ff', '#ff7ae8'], x: ['#0c0a12', '#1c1824', '#2e2838'] }, nirus: { e: '#0e2414', b: ['#2f6a3a', '#5aa858', '#a8dc88'], p: ['#d8f0a0', '#ffffff'], x: ['#1c2a1e', '#36483a', '#4c5e4e'] } };
  const quadros = new Map(), F = 24, MS = 55, W = 64;      // (lote 595) o dobro de quadros, no mesmo tempo de balanço: o movimento sai macio
  function quadro(k, n, v, f) {
    const ch = [k, n, v, f].join(), q = quadros.get(ch); if (q) return q; if (quadros.size > 620) quadros.clear(); const cv = document.createElement('canvas'); cv.width = cv.height = W; const x = cv.getContext('2d'), P = COR[k], T = f / F * TAU, px = (X, Y, r, co) => { x.fillStyle = co; const R = Math.max(0.5, r); for (let j = Math.ceil(-R); j <= R; j++) for (let i = Math.ceil(-R); i <= R; i++) if (i * i + j * j <= R * R + 0.2) x.fillRect(Math.round(X + i), Math.round(Y + j), 1, 1); };
    const abre = n === 1 ? 0 : Math.min(3.3, 0.55 * (n - 1)), ordem = Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2));
    for (const i of ordem) {
      const viva = i < v, a0 = -Math.PI / 2 + (n === 1 ? 0.7 : (i / (n - 1) - 0.5) * abre), bal = sen(T + i * 1.1) * (viva ? 0.3 : 0.08), L = viva ? 22 : 16, pts = []; let X = W / 2, Y = W / 2, a = a0; const N = 14;
      for (let s = 0; s <= N; s++) { const u = s / N; pts.push([X, Y, (viva ? 1.5 + 3 * Math.pow(sen(Math.min(1, 0.12 + u * 0.88) * Math.PI), 0.7) : 1.1 + 1.6 * sen(u * Math.PI * 0.9)), u]); a = a0 + bal * u * 1.6 + (viva ? 0.34 * sen(u * 3 + i) * (i % 2 ? 1 : -1) : (cos(a0) >= 0 ? 0.9 : -0.9) * u); X += cos(a) * L / N * 1.25; Y += sen(a) * L / N * 1.25; }
      const c3 = viva ? P.b : P.x; for (const [qx, qy, r] of pts) px(qx, qy, r + 1, P.e); for (const [qx, qy, r] of pts) px(qx, qy, r, c3[0]); for (const [qx, qy, r] of pts) px(qx - 0.6, qy - 0.6, r * 0.72, c3[1]); for (const [qx, qy, r, u] of pts) if (u > 0.2 && u < 0.95) px(qx - 1, qy - 1, r * 0.34, c3[2]);
      if (viva) { for (const [qx, qy, r, u] of pts) if (u > 0.72) { px(qx, qy, r * 0.95, P.p[0]); } for (const [qx, qy, r, u] of pts) if (u > 0.84) px(qx, qy, r * 0.5, P.p[1]);
        const [tx, ty] = pts[N]; if (k === 'ayto') for (let q2 = 0; q2 < 4; q2++) { const z = ((f / F) + q2 * 0.25 + i * 0.13) % 1; px(tx + sen(z * 6 + i + q2) * 2.4, ty - z * 8, 1.6 * (1 - z), q2 % 2 ? '#2a1848' : P.p[0]); } else if (k === 'lunar') { if ((f + i * 10) % F < 6) { x.fillStyle = '#ffffff'; x.fillRect(Math.round(tx) - 2, Math.round(ty) - 2, 5, 1); x.fillRect(Math.round(tx), Math.round(ty) - 4, 1, 5); } } else { const z = ((f / F) + i * 0.21) % 1; px(tx + sen(z * 7 + i) * 4, ty + z * 7, 1, '#a8dc88'); } }
    }
    quadros.set(ch, cv); return cv;
  }
  // (Dalmo, 26/12) só no mundo espiritual ou na batalha espiritual, que o mestre liga no painel (Shift+M)
  const aparece = (t, sc) => !!((sc.me && sc.me.b) || Espiritual.toca(t, sc));
  // (lote 595) há cauda balançando? Na batalha espiritual, sem zona nenhuma, o mapa também precisa andar
  const viva = sc => !!sc && ((sc.me && sc.me.b) || Espiritual.tem(sc)) && sc.tokens.some(t => !t.prop && !t.semCau && !t.hidden && aparece(t, sc) && de(t));
  function atras(c, t, sc) {
    if (!aparece(t, sc)) return;
    if (t.prop || t.semCau) return; const q = de(t); if (!q) return; const s = (t.size || 1) * sc.cell, X = t.x + s / 2, Y = t.y + s / 2, f = App.anim ? Math.floor(performance.now() / MS + (hashStr(t.id) % F)) % F : 2, cv = quadro(q.k, q.n, q.v, f), D = s * 3.1;
    c.save(); c.imageSmoothingEnabled = false; if (t.hidden || Espiritual.apagado(t)) c.globalAlpha = 0.5; else if (t.conds.includes('morto')) c.globalAlpha = 0.35; c.drawImage(cv, X - D / 2, Y - D / 2, D, D); c.restore();
  }
  return { NOME, limpa, conta, de, prefs, poePrefs, raio, aparece, atras, viva, quadro };
})();
