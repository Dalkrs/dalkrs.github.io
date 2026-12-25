/* ---------------------------------------------------------------
   10i9f. CAIU NA LAVA (lote 461): a cratera que encheu de lava (10i3b, alagado) avisa o mestre quando alguém entra nela, e de novo
   quando essa pessoa começa a vez ali. O aviso traz o botão do dano. Quem voa não conta. Só no aparelho do mestre.
   --------------------------------------------------------------- */
const Lava = (() => {
  const dentro = new Set(), LV = 'L'.charCodeAt(0); let tm = 0, vez = null;
  function naLava(sc, t) { const e = sc.px ? MarcasArte.alagado(sc) : null; if (!e) return false; const [x, y] = tokC(t, sc), i = Math.floor(x * e.k0) - e.x0, j = Math.floor(y * e.k0) - e.y0; return i >= 0 && j >= 0 && i < e.W && j < e.H && e.liq[j * e.W + i] === LV; }
  function avisa(t, txt) { UI.toast(`${tokName(t)} ${txt}`, { key: 'lava-' + t.id, long: true, action: 'Dar o dano', run: () => { const k = Store.get('tokens', t.id); if (k) ChefeMec.janela([{ mec: { k: 'arremesso', n: 'Lava', dn: 3, c: 'fogo', de: '', jv: 1 } }], null, [{ t: k, nota: 'está na lava' }]); } }); }
  function olha() {
    const sc = Store.scene(); if (!sc || !isGM()) return; const tn = sc.turn, cur = tn && tn.on ? tn.list.find(x => x.id === tn.cur) : null, v = cur ? tn.round + ':' + cur.id : null, nova = v !== vez; vez = v;
    if (!sc.shapes.some(s => s.m === 'cratera' || s.m === 'raspao' || s.m === 'fenda')) { dentro.clear(); return; }
    for (const t of sc.tokens) {
      if (t.prop || t.conds.includes('voando') || t.conds.includes('morto') || t.conds.includes('banido') || !naLava(sc, t)) { dentro.delete(t.id); continue; }
      if (!dentro.has(t.id)) { dentro.add(t.id); avisa(t, 'caiu na lava.'); } else if (nova && cur && (cur.token === t.id || (cur.toks || []).includes(t.id))) avisa(t, 'começa a vez na lava.');
    }
  }
  Store.on('commit', () => { clearTimeout(tm); tm = setTimeout(olha, 900); }); Store.on('scene', () => { dentro.clear(); vez = null; clearTimeout(tm); tm = setTimeout(() => { const sc = Store.scene(); if (sc && isGM()) for (const t of sc.tokens) if (!t.prop && naLava(sc, t)) dentro.add(t.id); }, 1500); });
  return { olha, naLava };
})();
