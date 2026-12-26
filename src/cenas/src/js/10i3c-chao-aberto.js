/* ---------------------------------------------------------------
   10i3c. O CHÃO QUE SE ABRE (lote 435)
   · A construção que sobe do chão (a muralha de pedra, a de gelo, a de ossos, o pilar, a gaiola…) quebra o chão em volta: a
     marca 'erguido' nasce com ela (seja pela habilidade, pela aba Efeitos ou pelo pedido de um jogador), fica embaixo e,
     quando a construção cai, vira o entulho dela. A de gelo e a de sombra somem em 2 rodadas depois de cair.
   · A invocação guarda como chegou (t.ch = { k, m, c, nt }): sai do chão, cai do céu, vem de um círculo, das sombras ou das
     raízes. Cada aparelho mostra a chegada do boneco uma vez; a marca no chão é do mestre.
   Só o programa do mestre grava as marcas (o que ele faz e o que chega dos jogadores).
   --------------------------------------------------------------- */
const ChaoAberto = (() => {
  // a construção (o efeito) → como fica o chão
  const OBRA = { muralhaNatu: 'pedra', pilarPedra: 'pedra', cristais: 'gelo', muralhaOssos: 'ossos', muralhaSombras: 'sombra', barricada: 'terra', torreVigia: 'terra', gaiola: 'terra', totem: 'terra', domo: 'domo' };
  const PASSA = { gelo: 1, sombra: 1, domo: 1 };
  const CHEGA = { chao: ['Sai do chão', 'o chão racha e a terra voa'], ceu: ['Cai do céu', 'abre uma cratera, a tela treme'], circulo: ['Círculo mágico', 'aparece num círculo no chão'], sombra: ['Das sombras', 'sai de uma mancha escura'], raizes: ['Das raízes', 'brota do mato'] };
  const obraDe = sp => (sp && sp.z && OBRA[sp.z.fx] ? OBRA[sp.z.fx] : sp && sp.ex && sp.ex.k === 'muralha' ? 'pedra' : '');
  const novo = (x, y, r, ex) => Object.assign({ id: uid('sh'), k: 'marca', x: Math.round(x - r), y: Math.round(y - r), w: Math.round(r * 2), h: Math.round(r * 2), s: '#000000', sw: 0, locked: true, seed: Math.floor(Math.random() * 99999) + 1, nt: Date.now() }, ex);

  function daObra(sc, o, parede) {
    const c = sc.cell; let g, x, y, r, e;
    if (parede) { const L = Math.hypot(o.x2 - o.x1, o.y2 - o.y1); e = 'pedra'; x = (o.x1 + o.x2) / 2; y = (o.y1 + o.y2) / 2; r = L / 2; g = { k: 'line', r: L / c, w: 0.6, dir: Math.atan2(o.y2 - o.y1, o.x2 - o.x1) * 180 / Math.PI, dx: Math.round(o.x1 - x), dy: Math.round(o.y1 - y) }; }
    else {
      e = OBRA[o.fx]; r = Math.max(0.5, Number(o.r) || 1) * c; x = o.x; y = o.y;
      if (o.token) { const t = Store.get('tokens', o.token); if (t) [x, y] = tokC(t, sc); }
      if (e === 'domo') g = { k: 'anel', r: r / c + 0.12, dir: 0, ang: 60, w: 1, furo: 0.86 };
      else if (o.k === 'line') { const d = (o.dir || 0) * Math.PI / 180; x = o.x + Math.cos(d) * r / 2; y = o.y + Math.sin(d) * r / 2; g = { k: 'line', r: r / c, w: o.w || 1, dir: o.dir || 0, dx: Math.round(o.x - x), dy: Math.round(o.y - y) }; }
      else g = o.k && o.k !== 'circ' ? { k: o.k, r: o.r, dir: o.dir || 0, ang: o.ang || 60, w: o.w || 1, rw: o.rw, rh: o.rh, fs: o.fs, furo: o.furo } : null;
    }
    return novo(x, y, r, Object.assign({ m: 'erguido', e, ef: o.id }, g ? { g } : null));
  }
  function daChegada(sc, t) {
    const [x, y] = tokC(t, sc), z = Math.max(0.25, t.size || 1), c = sc.cell, m = t.ch.m; if (!m) return null;
    if (m === 'erguido') return novo(x, y, c * (z * 0.42 + 0.08), { m, e: 'pedra', bur: 1 });
    return [m, x, y, c * (z / 2 + (m === 'cratera' ? 0.35 : 0.45)), Object.assign(t.ch.c ? { c: t.ch.c } : {}, Entradas.ehP(t.ch.k) ? Entradas.prazo(sc) : null)];
  }
  // o que entrou e o que saiu neste passo → grava as marcas (dentro de um Store.tx)
  function acertar(ops, inv) {
    const sc = Store.scene(); if (!sc || !isGM() || App.marcasAuto === false) return 0;
    let n = 0; const outras = [];
    for (const op of ops) {
      if (op.t === 'add' && op.v) {
        const v = op.v;
        if ((op.c === 'effects' && OBRA[v.fx]) || (op.c === 'walls' && v.exm)) { if (!Store.get(op.c, v.id) || sc.shapes.some(s => s.ef === v.id)) continue; Store.add('shapes', daObra(sc, Store.get(op.c, v.id), op.c === 'walls')); n++; }
        else if (op.c === 'tokens' && v.ch && v.ch.m && Math.abs(Date.now() - v.ch.nt) < 60000) { const t = Store.get('tokens', v.id), o = t && daChegada(sc, t); if (!o) continue; if (Array.isArray(o)) outras.push(o); else { Store.add('shapes', o); n++; } if ((t.ch.k === 'chao' || t.ch.k === 'ceu') && t.size >= 2) treme(); }
      } else if (op.t === 'del' && (op.c === 'effects' || op.c === 'walls')) {
        const s = sc.shapes.find(z => z.ef === op.id); if (!s) continue;
        const rd = sc.turn && sc.turn.on ? sc.turn.round || 1 : null;
        Store.upd('shapes', s.id, Object.assign({ ef: undefined, ruiu: 1, nt: Date.now() }, PASSA[s.e] ? (rd != null ? { ateR: rd + 2 } : { ateT: Date.now() + 24000 }) : null)); n++;
      }
    }
    if (outras.length) setTimeout(() => Marcas.aplicar(Store.scene(), outras, 'A chegada marca o chão'), 0);
    return n;
  }
  function treme() { setTimeout(() => { Marcas.tela('treme'); if (typeof Nuvem !== 'undefined' && Nuvem.fxTela) Nuvem.fxTela('treme'); }, 320); }
  const importa = ops => (ops || []).some(op => (op.t === 'add' && op.v && ((op.c === 'effects' && OBRA[op.v.fx]) || (op.c === 'walls' && op.v.exm) || (op.c === 'tokens' && op.v.ch))) || (op.t === 'del' && (op.c === 'effects' || op.c === 'walls')));
  Store.aoFechar(tx => { if (importa(tx.fwd)) acertar(tx.fwd.slice()); });
  Store.on('commit', e => { if (e.remote && e.sceneId === Store.S.current && isGM() && importa(e.ops)) { const ops = e.ops.slice(); setTimeout(() => Store.tx('O chão se abre', () => acertar(ops)), 0); } });

  /* ---------------- a chegada do boneco (em cada aparelho) ---------------- */
  const vistos = new Set(), chega = new Map(); let cenaVista = null;
  const ativo = () => { const n = performance.now(); for (const [id, a] of chega) if (n - (a.t0 || a.em + 5000) > a.d + (a.s ? 4000 : 0)) chega.delete(id); return chega.size > 0 || Entradas.ativo(); };
  // (lote 470) em que ponto está a chegada deste token: { u: 0 a 1 } (indo embora, de 1 a 0)
  const fase = t => { const a = t.ch && chega.get(t.id); if (!a) return null; if (!a.t0) a.t0 = performance.now(); const u = Math.max(0, Math.min(1, (performance.now() - a.t0) / a.d)); return { u: a.s ? 1 - u : u, s: a.s }; };
  let vivas = new Map();      // as invocações da cena, para saber quem acabou
  // (lote 452) sem comparar os relógios dos aparelhos: conta o que chegou com a cena já aberta
  function olha(sc) {
    if (!sc) return; const nova = sc.id !== cenaVista; cenaVista = sc.id;
    for (const t of sc.tokens) if (t.ch) { const kv = t.id + ':' + t.ch.nt; if (vistos.has(kv)) continue; vistos.add(kv); if (!nova && CHEGA[t.ch.k] && App.anim && !document.hidden) chega.set(t.id, { em: performance.now(), t0: 0, d: Entradas.dur(t), s: t.ch.s }); }
    const ag = new Map(); for (const t of sc.tokens) if (t.inv && t.ch && t.ch.k) ag.set(t.id, t); if (!nova) for (const [id, t] of vivas) if (!ag.has(id) && !sc.tokens.some(k => k.id === id)) Entradas.foi(t, sc); vivas = ag;
  }
  function noToken(c, t, cx, cy, r) {
    if (!t.ch) return;
    const a = chega.get(t.id); if (!a) return; if (!a.t0) a.t0 = performance.now();
    const u = fase(t).u, f = 1 - Math.pow(1 - u, 3); if (u >= 1) return; if (a.s && u <= 0) { c.translate(cx, cy); c.scale(0.0001, 0.0001); c.translate(-cx, -cy); return; } if (Entradas.ehP(t.ch.k)) return Entradas.noToken(c, t, cx, cy, r, u, t.ch.k);
    if (t.ch.k === 'chao') { const tr = Math.sin(performance.now() / 22) * r * 0.05 * (1 - u); c.beginPath(); c.rect(cx - r * 2, cy - r * 4, r * 4, r * 5.05); c.clip(); c.translate(tr, (1 - f) * r * 2.1); }
    else if (t.ch.k === 'ceu') { const q = Math.min(1, u / 0.6); c.translate(0, -(1 - q * q) * r * 14); if (u > 0.6) { const k = Math.sin((u - 0.6) / 0.4 * Math.PI) * 0.16; c.translate(cx, cy + r); c.scale(1 + k, 1 - k); c.translate(-cx, -cy - r); } }
    else { c.globalAlpha *= Math.min(1, u * 1.4); const k = 0.35 + 0.65 * f; c.translate(cx, cy + r); c.scale(t.ch.k === 'raizes' ? k : 1, k); c.translate(-cx, -cy - r); }
  }
  const limpa = v => (v && typeof v === 'object' && Number.isFinite(v.nt) ? Object.assign({ nt: v.nt }, CHEGA[v.k] ? { k: v.k } : null, typeof v.m === 'string' && (v.m === 'erguido' || Marcas.TIPOS[v.m]) && v.m !== 'cenario' ? { m: v.m } : null, /^#[0-9a-f]{6}$/i.test(v.c || '') ? { c: v.c } : null, v.s ? { s: 1 } : null) : null);
  // o que o token da invocação guarda: como chega e a marca que deixa
  function chegada(hab, sp) {
    const k = sp.inv.ch || '', cor = /^#[0-9a-f]{6}$/i.test(hab.cor || '') ? hab.cor : '', m = hab.mk === 'nada' ? '' : hab.mk || { chao: 'erguido', ceu: 'cratera', circulo: 'circulo', sombra: 'sombra', raizes: 'raizes' }[k] || (Entradas.ehP(k) && PORTAIS[k.slice(2)][4][0]) || Marcas.toqueDe(hab, false, sp) || '';
    return k || m ? Object.assign({ nt: Date.now() }, k ? { k } : null, m ? { m } : null, m === 'circulo' && (cor || Entradas.ehP(k)) ? { c: Entradas.ehP(k) ? PORTAIS[k.slice(2)][1] : cor } : null) : undefined;
  }
  return { OBRA, CHEGA, obraDe, noToken, ativo, fase, olha, limpa, chegada, ANIM: { chao: 'erguer', ceu: 'queda', circulo: 'selo', sombra: 'selo', raizes: 'brotar' } };
})();
