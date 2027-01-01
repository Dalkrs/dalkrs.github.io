/* ---------------------------------------------------------------
   10i2a. "FICA MELHOR SE…" (lote 550) — quem confere, no mapa, as condições de TC.condicoes.
   Serve às cartas (ct.se), às habilidades (se) e aos efeitos dos itens (ef[i].se).
     · vale(t, y, o): a condição y vale agora para o token t? o: { alvos (os tokens), custo: { b, v } ou sobra (o que resta na barra) }
     · pergunta(): a condição escrita à mão ("livre") o site não sabe conferir: uma janela pergunta, antes da mira
     · aplica(): depois da mira e antes de pagar: quais valem (pend, que o uso da ficha lê em seguida) e a habilidade já mudada
     · tiers(): a força que vem do alvo, alvo por alvo (na janela Resolver, o mestre vê)
   O que o mapa não guarda sozinho — quem andou neste turno, quem apanhou nesta rodada, que invocação caiu nesta luta — cada
   aparelho anota olhando as mudanças da cena (Store 'live'), e zera quando a luta começa ou acaba.
   --------------------------------------------------------------- */
const Condic = (() => {
  const D = () => (window.TC && window.TC.condicoes) || null, KS = id => 'tinycats:cond:' + id, nota0 = cb => ({ cb, vez: null, an: [], ap: {}, ca: [] });
  let cena = null, N = nota0(null), pend = null;
  const luta = sc => (sc && sc.turn && sc.turn.on ? sc.turn.cid || 'cb' : null), rod = sc => (sc.turn && sc.turn.round) || 1;
  function guarda() { try { sessionStorage.setItem(KS(cena), JSON.stringify(N)); } catch (e) { /* fica só nesta página */ } }
  // a nota desta cena, desta luta; a vez passou: quem começa agora ainda não andou
  function nota() {
    const sc = Store.scene(); if (!sc) return N; const cb = luta(sc);
    if (cena !== sc.id) { cena = sc.id; N = nota0(cb); try { const v = JSON.parse(sessionStorage.getItem(KS(cena))); if (v && v.cb === cb && cb && Array.isArray(v.an) && Array.isArray(v.ca)) N = Object.assign(nota0(cb), v); } catch (e) { /* começa vazia */ } }
    if (N.cb !== cb) { N = nota0(cb); guarda(); }
    if (cb) { const vez = rod(sc) + '|' + sc.turn.cur; if (N.vez !== vez) { N.vez = vez; N.r = rod(sc); const x = (sc.turn.list || []).find(y => y.id === sc.turn.cur); if (x) N.an = N.an.filter(id => id !== x.token); guarda(); } }
    return N;
  }
  const donoDe = (t, sc) => { if (!t.inv) return null; if (t.inv.pc) return t.inv.pc; const d = t.inv.de && sc.tokens.find(x => x.id === t.inv.de); return d ? d.char || d.id : null; };
  // (o que chega de outro aparelho vem num pacote só, a rodada antes dos movimentos: aqui vale a rodada de antes; a nova entra no 'commit')
  function aoLive(op, inv) {
    if (!inv || op.t !== 'upd' || op.c !== 'tokens' || !op.p || !inv.p) return; const sc = Store.scene(); if (!luta(sc)) return; const t = Store.get('tokens', op.id); if (!t) return; let m = false; if (cena !== sc.id || N.cb !== luta(sc)) return; const n = N;
    if (('x' in op.p && op.p.x !== inv.p.x) || ('y' in op.p && op.p.y !== inv.p.y)) { if (!n.an.includes(t.id)) { n.an.push(t.id); m = true; } }
    if (op.p.bars && inv.p.bars) { const a = barraDaVida(inv.p.bars), b = barraDaVida(op.p.bars); if (a && b && a.n === b.n && (b.v < a.v || barX(b) < barX(a))) { n.ap[t.id] = n.r || 1; m = true; if (a.v > 0 && b.v <= 0) { const d = donoDe(t, sc); if (d && !n.ca.includes(d)) n.ca.push(d); } } }
    if (m) guarda();
  }
  Store.on('live', aoLive); for (const e of ['commit', 'scene']) Store.on(e, () => { nota(); });

  /* ---------- conferir ---------- */
  const lado = t => PainelBarras.deJogador(t), tam = t => Math.max(1, t.size || 1);
  const vivo = t => { const v = barraDaVida(t.bars); return !v || v.v > 0; };
  const gente = (sc, t) => sc.tokens.filter(x => x.id !== t.id && !x.prop && !x.clone && (!x.hidden || isGM()) && vivo(x) && !Espiritual.longe(x, sc));
  const ate = (sc, a, b, d) => { const [ax, ay] = tokC(a, sc), [bx, by] = tokC(b, sc); return Math.max(Math.abs(ax - bx), Math.abs(ay - by)) <= ((tam(a) + tam(b)) / 2 + d - 0.5) * sc.cell; };      // d: 1 = colado
  const pct = t => { const v = barraDaVida(t.bars); return v ? Math.max(0, v.v) / v.m * 100 : null; };
  const noAlvo = {
    alvob: (a, y) => { const p = pct(a); return p != null && p <= y.p; }, alvoc: (a, y) => (y.c ? (a.conds || []).includes(y.c) : (a.conds || []).length > 0),
    alvoso: (a, y, sc) => !gente(sc, a).some(x => lado(x) === lado(a) && ate(sc, a, x, 2)), alvoja: (a, y, sc) => !!luta(sc) && nota().ap[a.id] === rod(sc),
  };
  noAlvo.alvoini = (a, y) => D().ehDaLista(y.nm, a.name);      // (lote 567)
  let medindo = false;      // perguntar a barra monta o painel, que pergunta de novo pelas habilidades: uma volta só
  const fimDaBarra = (t, c) => { if (medindo || !c || !(c.v > 0)) return false; medindo = true; try { return PainelBarras.temMana(t.id, c) && !PainelBarras.temMana(t.id, { b: c.b, v: c.v + 1 }); } finally { medindo = false; } };
  function vale(t, y, o) {
    const sc = Store.scene(); if (!sc || !t || !y || !D()) return false; t = Store.get('tokens', t.id) || t; o = o || {};
    if (noAlvo[y.s]) return (o.alvos || []).some(a => a && a.id !== t.id && noAlvo[y.s](a, y, sc));
    switch (y.s) {
      case 'vidab': { const p = pct(t); return p != null && p <= y.p; }
      case 'vidach': { const p = pct(t); return p != null && p >= 100; }
      case 'mana0': return o.sobra != null ? o.sobra <= 0 : fimDaBarra(t, o.custo);
      case 'parado': return !!luta(sc) && !nota().an.includes(t.id);
      case 'colado': return gente(sc, t).some(x => lado(x) === lado(t) && ate(sc, t, x, 1));
      case 'perto': return gente(sc, t).filter(x => lado(x) !== lado(t) && ate(sc, t, x, 2)).length >= (y.m || 3);
      case 'inv': return sc.tokens.some(x => x.inv && vivo(x) && donoDe(x, sc) === (t.char || t.id));
      case 'caiu': return !!luta(sc) && (nota().ca.includes(t.char || t.id) || (!!t.char && Fichas.caidas(t.char).length > 0));
      // (lote 567) velhos amigos e inimigos: qualquer um de pé no mapa, pelo nome (o escondido só conta para o mestre)
      case 'amigo': case 'inimigo': return gente(sc, t).some(x => D().ehDaLista(y.nm, x.name));
      case 'noite': return /^(noite|breu)$/.test(sc.tone || '');
      case 'chuva': return /chuva|garoa|tempestade|furac/i.test((sc.weather && sc.weather.k) || '');
    }
    return false;
  }
  const limpo = id => String(id || '').replace(/^(ed|od):/, '');
  const quais = (t, l, o) => (l || []).map((y, i) => (y.s === 'livre' ? (o && o.lv && o.lv.includes(i)) : vale(t, y, o)) ? i : -1).filter(i => i >= 0);
  // o que custa a menos (nas habilidades; na carta quem soma é TC.cartas)
  const desconto = (t, l) => (l || []).reduce((s, y) => s + (y.k === 'custo' && vale(t, y) ? y.n : 0), 0);

  /* ---------- usar ---------- */
  // → true: abriu a pergunta (quem chamou para aqui; segue(h) continua, com as respostas em h.lv)
  function pergunta(t, h0, segue) {
    const l = (h0.se || []).map((y, i) => [y, i]).filter(([y]) => y.s === 'livre'); if (!l.length || h0.lv || !D()) return false; const on = new Set(), nm = String(h0.nome || '').replace(/ · .*$/, '');
    UI.modal({ title: nm + ': isto está acontecendo?', body: h('div', { class: 'ctr' }, h('p', { style: { fontSize: '17px' }, text: 'O site não sabe conferir. Marque o que for verdade agora.' }), l.map(([y, i]) => { const b = h('button', { type: 'button', class: 'ctr-l esc', 'data-lv': i, 'aria-pressed': 'false', onclick: () => { if (on.has(i)) on.delete(i); else on.add(i); b.setAttribute('aria-pressed', String(on.has(i))); } }, h('span', { class: 'ctr-t' }, h('b', { text: y.q }), h('small', { text: 'Se for: ' + D().ganho(y) + '.' }))); return b; })),
      actions: [{ label: 'Cancelar' }, { label: 'Continuar', kind: 'primary', run: () => { setTimeout(() => segue(Object.assign({}, h0, { lv: [...on] })), 0); } }] });
    return true;
  }
  /* (lote 564) as condições que são da carta (última da mão, mesma região, outra carta caiu…) quem confere é TC.cartas. Antes, nelas, só a força,
     o custo e puxar valiam: pôr condição, durar mais e acertar mais alguém não saíam */
  const daCarta = (t, h0) => { const id = limpo(h0.hid || h0.id); if (!t.char || !h0.se.some(y => D().deCarta(y.s))) return []; const m = Fichas.cartas(t.char, PainelBarras.ctxRec()), x = m && Fichas.habilidades(t.char).find(y => y.id === id); return x && x.ct ? Fichas.ganhosDe(t.char, m.s, x, MaoCartas.invDe(t.char, m.s, id)).on.filter(i => D().deCarta((h0.se[i] || {}).s)) : []; };
  const poe = (t, h0, o) => { const on = [...new Set(quais(t, h0.se, Object.assign({ lv: h0.lv }, o)).concat(daCarta(t, h0)))].sort(); pend = { id: limpo(h0.hid || h0.id), tok: t.id, on, t: Date.now() }; return on; };
  // a que não tem mira: as condições de quem usa, antes de a barra descer
  function prepara(t, h0, b) { pend = null; if (h0 && h0.se && h0.se.length) poe(t, h0, { sobra: b && h0.custo > 0 && b.v < 1e8 ? b.v - h0.custo : null }); }
  // o uso (Fichas.usoHab, a arma da carta) lê e gasta; null: ninguém preparou
  function tira(id) { const p = pend; if (!p || p.id !== limpo(id) || Date.now() - p.t > 120000) return null; pend = null; return p; }
  const soma = (n, k, t) => Math.min(t, n + k);
  /* a habilidade com os ganhos de "on". carta: a força e o custo das condições dela já vieram contados na carta. A força que vem do alvo fica
     para a janela (cada alvo tem a sua) */
  function mudar(sp0, l, on, carta) {
    if (!sp0 || !l || !on || !on.length || !D()) return sp0; const sp = JSON.parse(JSON.stringify(sp0)), hostil = !!sp.d || (sp.c || []).some(c => c[3] === 'a');
    for (const i of on) {
      const y = l[i]; if (!y) continue;
      if (y.k === 'tier' && !D().doAlvo(y.s) && (!carta || y.s === 'livre')) { if (sp.d) sp.d = soma(sp.d, y.n, 5); else if (sp.cu) sp.cu = soma(sp.cu, y.n, 5); if (window.TC.cartas) window.TC.cartas.forte(sp, y.n); }
      if (y.k === 'alvo') { if (sp.mx > 0) sp.mx += y.n; else if (sp.cad) sp.cad.n = soma(sp.cad.n, y.n, 12); else if (sp.m === 'alvo' && !sp.f && (hostil || sp.cu)) sp.cad = { n: y.n, d: 3, p: 0, q: hostil ? 'i' : 'a' }; }
      if (y.k === 'cond' && COND_BY_ID[y.g] && sp.inv && !sp.inv.clone) { sp.inv.cd = (sp.inv.cd || []).filter(z => z[0] !== y.g).concat([[y.g, y.r || 0]]); continue; }      // (lote 564) a invocação já chega com ela
      if (y.k === 'cond' && COND_BY_ID[y.g]) { const em = sp.m === 'si' ? 's' : 'a', c = (sp.c = sp.c || []).find(z => z[0] === y.g && z[3] === em); if (c) { if (c[1] && y.r) c[1] = Math.max(c[1], y.r); } else sp.c.push([y.g, y.r, null, em]); }
      if (y.k === 'dura') { const m = n => (n > 0 ? soma(n, y.n, 20) : n); for (const c of sp.c || []) c[1] = m(c[1]); for (const k of ['z', 'inv', 'ex', 'tf']) if (sp[k] && sp[k].t) sp[k].t = m(sp[k].t); if (sp.sv && sp.sv.dur > 0) sp.sv.dur = m(sp.sv.dur); }
    }
    return sp;
  }
  // depois da mira, antes de pagar → { h, sp } já com os ganhos
  function aplica(t, h0, sp, alvos, b) {
    if (!h0.se || !h0.se.length || !D()) return { h: h0, sp }; const on = poe(t, h0, { alvos, sobra: b && h0.custo > 0 && b.v < 1e8 ? b.v - h0.custo : null }); return { h: Object.assign({}, h0, { on }), sp: mudar(sp, h0.se, on, !!h0.ctt) };
  }
  // o pedido do jogador, no aparelho do mestre: o que depende do alvo, o mestre confere (ele vê a Vida de todos); o resto veio de lá
  function doPedido(de, l, on, alvos) { if (!l || !l.length || !D()) return null; const v = (Array.isArray(on) ? on : []).map(Number); return l.map((y, i) => (D().doAlvo(y.s) ? vale(de, y, { alvos }) : v.includes(i)) ? i : -1).filter(i => i >= 0); }
  // quantos tiers a mais neste alvo
  const tiers = (de, l, a) => (l || []).reduce((s, y) => s + (y.k === 'tier' && D() && D().doAlvo(y.s) && vale(de, y, { alvos: [a] }) ? y.n : 0), 0);
  const textos = (l, on) => (on || []).map(i => l && l[i]).filter(Boolean).map(y => D().texto(y));
  return { vale, quais, desconto, pergunta, prepara, aplica, mudar, tira, doPedido, tiers, textos, _nota: nota };
})();
