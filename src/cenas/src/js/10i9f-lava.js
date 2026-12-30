/* ---------------------------------------------------------------
   10i9f. CAIU NA LAVA (lote 461): a cratera que encheu de lava (10i3b, alagado) avisa o mestre quando alguém entra nela, e de novo
   quando essa pessoa começa a vez ali. O aviso traz o botão do dano. Quem voa não conta. Só no aparelho do mestre.
   (lote 463) Vale também para a lava que já é do mapa (o rio, o lago, a poça). Em cima da ponte, do gelo e da pedra erguida, não.
   Quem o mestre já deixou na lava quando a cena abriu mora ali: só avisa se sair e voltar.
   --------------------------------------------------------------- */
const Lava = (() => {
  const dentro = new Set(), LV = 'L'.charCodeAt(0); let tm = 0, vez = null;
  const mora = new Set();
  function noMapa(sc, x, y) {
    const cv = sc.px ? (() => { try { return PixelMapa.canvasDe(sc); } catch (e) { return null; } })() : null, lab = cv && cv._fx && cv._fx.lab; if (!lab) return false;
    const PW = cv._fx.PW || cv.width, k = cv.width / (sc.cols * sc.cell), i = Math.floor(x * k), j = Math.floor(y * k); if (i < 0 || j < 0 || i >= PW || lab[j * PW + i] !== LV) return false;
    const c = sc.cell, vao = PixelMapa.remDe(sc).some(o => { if (o[0] !== 'V') return false; const [, x0, y0, x1, y1, w] = o, L = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / L, uy = (y1 - y0) / L, dx = x / c - x0, dy = y / c - y0, t = dx * ux + dy * uy; return t > 0 && t < L && Math.abs(dy * ux - dx * uy) < w / 2; });      // (o vão da ponte quebrada é lava de novo)
    return (vao || !Arremesso.ponteEm(sc, { x, y })) && !sc.shapes.some(s => (s.m === 'gelo' || s.m === 'erguido') && !s.ruiu && Math.hypot(s.x + s.w / 2 - x, s.y + s.h / 2 - y) < s.w / 2);
  }
  function naLava(sc, t) { { const [x, y] = tokC(t, sc); if (noMapa(sc, x, y) || (!sc.px && sc.effects.some(e => e.fx === 'lava' && e.leve && !e.token && tokensIn(FX.geom(e, sc).path, sc).some(k => k.id === t.id)))) return true; }
    const e = sc.px ? MarcasArte.alagado(sc) : null; if (!e) return false; const [x, y] = tokC(t, sc), i = Math.floor(x * e.k0) - e.x0, j = Math.floor(y * e.k0) - e.y0; return i >= 0 && j >= 0 && i < e.W && j < e.H && e.liq[j * e.W + i] === LV; }
  function avisa(t, txt) { UI.toast(`${tokName(t)} ${txt}`, { key: 'lava-' + t.id, long: true, action: 'Dar o dano', run: () => { const k = Store.get('tokens', t.id); if (k) ChefeMec.janela([{ mec: { k: 'arremesso', n: 'Lava', dn: 3, c: 'fogo', de: '', jv: 1, sd: 1 } }], null, [{ t: k, nota: 'está na lava' }]); } }); }
  function olha() {
    const sc = Store.scene(); if (!sc || !isGM()) return; const tn = sc.turn, cur = tn && tn.on ? tn.list.find(x => x.id === tn.cur) : null, v = cur ? tn.round + ':' + cur.id : null, nova = v !== vez; vez = v;
    for (const t of sc.tokens) {
      if (t.prop || t.conds.includes('voando') || t.conds.includes('morto') || t.conds.includes('banido') || Tornado.preso(t.id) || !naLava(sc, t)) { dentro.delete(t.id); mora.delete(t.id); continue; }
      if (!dentro.has(t.id)) { dentro.add(t.id); avisa(t, 'caiu na lava.'); } else if (nova && cur && !mora.has(t.id) && (cur.token === t.id || (cur.toks || []).includes(t.id))) avisa(t, 'começa a vez na lava.');
    }
  }
  Store.on('commit', () => { clearTimeout(tm); tm = setTimeout(olha, 900); }); Store.on('scene', () => { dentro.clear(); mora.clear(); vez = null; clearTimeout(tm); tm = setTimeout(() => { const sc = Store.scene(); if (sc && isGM()) for (const t of sc.tokens) if (!t.prop && naLava(sc, t)) { dentro.add(t.id); mora.add(t.id); } }, 1500); });
  return { olha, naLava };
})();
