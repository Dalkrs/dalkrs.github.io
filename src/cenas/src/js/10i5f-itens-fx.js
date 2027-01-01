/* ---------------------------------------------------------------
   10i5f. OS ITENS QUE FAZEM ALGUMA COISA NA LUTA (lote 532) — só no aparelho do mestre.
   O que cada peça faz (it.ef) foi montado na Forja; quem decide se disparou é TC.arsenal.avaliar (o motor). Aqui:
     · os acontecimentos: acertou um golpe (Ataque e habilidade com dano), perdeu Vida, cruzou uma marca da Vida, caiu a
       zero, a luta começou, chegou a vez, um inimigo usou uma habilidade;
     · o aviso, grande e no meio, com "Aplicar" e "Agora não" em cada um. Nada acontece sozinho; vários de uma vez vêm juntos;
     · o que ainda precisa de sorte ou de teste (e.te) pede a rolagem antes: o dado, o teste de quem usa, ou a disputa na
       tela do confronto (em que o jogador rola o lado dele). Não deu certo: o mestre ainda pode aplicar assim mesmo;
     · o que aplica: o dano (gasta a sobrevida antes, como sempre), a cura, a sobrevida e a condição, num passo do Desfazer.
   A contagem ("a cada 3 acertos") e os limites ("1 vez por luta") ficam por cena, neste aparelho, e zeram quando a luta
   começa ou acaba. O que um efeito de item causa não conta como golpe: um item não dispara o outro em roda.
   --------------------------------------------------------------- */
const ItensFx = (() => {
  const Ar = () => (window.TC && window.TC.arsenal) || null, Ru = () => (window.TC && window.TC.rules) || null;
  const CH = id => 'tinycats:ifx:' + id;
  let mems = {}, fila = [], el = null, aplicando = false, tm = 0, golpe = [0, 0, null, new Set()]; const SES = Math.random().toString(36).slice(2, 6); const ultimo = new Map(), vezes = new Map(), feitos = new WeakSet();
  const mem = id => { if (!mems[id]) { try { mems[id] = JSON.parse(localStorage.getItem(CH(id)) || '{}') || {}; } catch (e) { mems[id] = {}; } } return mems[id]; };
  function porMem(id, m) { mems[id] = m; try { if (Object.keys(m).length) localStorage.setItem(CH(id), JSON.stringify(m)); else localStorage.removeItem(CH(id)); } catch (e) { /* fica só nesta página */ } }
  const rodada = sc => (sc.turn && sc.turn.on ? sc.turn.round || 1 : null);
  const tokDe = id => Store.get('tokens', id), nome = t => (t ? tokName(t) : '?');
  // as peças equipadas que valem agora e têm efeito
  function itens(t) {
    const l = t && t.char && !t.prop && typeof Fichas !== 'undefined' && Fichas.get ? Fichas.get(t.char) : null, li = l && l.ficha && Array.isArray(l.ficha.itens) ? l.ficha.itens : [];
    return li.filter(it => it && it.id != null && Array.isArray(it.ef) && it.ef.length && it.equipado !== false && Ru().itemAtivo(it, li));
  }
  function evento(t, ev, alvo, quais) {
    try {
      const sc = Store.scene(); if (!isGM() || !sc || !t || !Ar() || aplicando) return;
      const l = (quais || (x => x))(itens(t)); if (!l.length) return;
      const r = Ar().avaliar(Object.assign({ rodada: rodada(sc), se: y => y.s === 'livre' || Condic.vale(t, y, { alvos: [alvo && tokDe(alvo)].filter(Boolean) }) }, ev), l, mem(sc.id)); porMem(sc.id, r.mem);
      for (const x of r.sai) { if (fila.some(f => f.sc === sc.id && f.tok === t.id && f.k === x.k)) continue; fila.push({ sc: sc.id, tok: t.id, k: x.k, it: x.it, e: x.e, se: x.se, on: x.on, alvo: alvo && alvo !== t.id ? alvo : null }); }
      if (ev.q === 'acertar') for (const it of l) for (const e of Ar().efeitos(it.ef)) { const n = Ar().contagem(r.mem, it, e, ev.alvo); if (n) floatDelta(e.q === 'mesmo' ? tokDe(ev.alvo) || t : t, 0, String(it.nome || 'Item').slice(0, 24) + ' ' + n + '/' + e.n, '#ffd24a', true); }
      if (r.sai.length) depois();
    } catch (e) { console.error(e); /* o item é um extra: nunca atrapalha o golpe */ }
  }
  // de: quem acertou; alvo: em quem; arma: o id da arma da ficha (null: foi uma habilidade)
  function acertou(de, alvo, arma) {
    if (aplicando || !de) return; ultimo.set(alvo, de.id);
    // (lote 534) o golpe em área chega aqui uma vez por alvo, no mesmo instante: é um golpe só
    const g = Date.now(); if (g - golpe[1] > 500 || golpe[2] !== de.id || golpe[3].has(alvo)) { golpe = [golpe[0] + 1, g, de.id, new Set()]; } golpe[3].add(alvo);
    evento(de, { q: 'acertar', alvo, golpe: SES + golpe[0] }, alvo, l => l.filter(it => { const eh = Ru().pecaDoItem(it) === 'arma'; return !eh || (arma != null && String(it.id) === String(arma)); }));      // cada arma conta os golpes dela; o resto conta todos
  }
  function aoLive(op, inv) {
    if (!isGM() || aplicando || !inv || op.t !== 'upd' || op.c !== 'tokens' || !op.p.bars || !inv.p || !inv.p.bars) return;
    const t = tokDe(op.id); if (!t || !t.char) return; const a = barraDaVida(inv.p.bars), b = barraDaVida(op.p.bars);
    if (!a || !b || a.n !== b.n || !(b.m > 0)) return; const caiuX = barX(b) < barX(a);
    if (!(b.v < a.v) && !caiuX) return; const pc = x => Math.max(0, Number(x) || 0) / b.m * 100, id = t.id, de = a.v, para = b.v;
    // (o golpe diz quem bateu logo depois de a Vida descer)
    setTimeout(() => { const t2 = tokDe(id), q = ultimo.get(id); ultimo.delete(id); if (!t2) return; if (para > 0) evento(t2, { q: 'atingido' }, q); if (para < de) evento(t2, { q: 'vida', de: pc(de), para: pc(para) }, q); }, 200);
  }
  // a luta começou, acabou, ou a vez passou
  function turnos() {
    const sc = Store.scene(); if (!isGM() || !sc) return; const tn = sc.turn || {}, agora = { on: !!tn.on, cur: tn.on ? tn.cur : null }, antes = vezes.get(sc.id); vezes.set(sc.id, agora);
    if (!antes) return;                                            // a primeira olhada (a página abriu no meio da luta)
    if (antes.on !== agora.on) { porMem(sc.id, {}); fila = fila.filter(f => f.sc !== sc.id); pintar(); if (agora.on) for (const t of naLuta(sc)) evento(t, { q: 'luta' }); }
    if (agora.on && agora.cur && antes.cur !== agora.cur) for (const t of daVez(sc)) evento(t, { q: 'turno' });
  }
  const naLuta = sc => { const ids = new Set((sc.turn.list || []).map(x => x.token).filter(Boolean)); return sc.tokens.filter(t => ids.has(t.id)); };
  const daVez = sc => { const x = (sc.turn.list || []).find(y => y.id === sc.turn.cur); return x && x.token ? sc.tokens.filter(t => t.id === x.token) : []; };
  // uma habilidade aconteceu: quem está do outro lado e tem um item que responde a ela
  function habilidade(pl) {
    const sc = Store.scene(), de = pl && tokDe(pl.de); if (!isGM() || !sc || !de || aplicando || feitos.has(pl)) return; feitos.add(pl);
    let hb = pl.hab || {}; const m = /^(?:ed|od):(.+)$/.exec(String(hb.id || '')); if (m && de.char && Fichas.habilidades) hb = Object.assign({}, hb, (Fichas.habilidades(de.char) || []).find(y => y && y.id === m[1]) || {});
    const tipos = [hb.el, hb.td].filter(Boolean), jog = PainelBarras.deJogador(de);
    for (const t of sc.tokens) if (t.id !== de.id && t.char && !t.prop && PainelBarras.deJogador(t) !== jog) evento(t, { q: 'inimigo', tipos }, de.id);
  }

  /* ---------- o aviso ---------- */
  function depois() { clearTimeout(tm); tm = setTimeout(() => { if (document.querySelector('.scrim .modal') || Ataque.conf()) return depois(); pintar(); }, 350); }
  function pintar() {
    const sc = Store.scene(), l = sc ? fila.filter(f => f.sc === sc.id && tokDe(f.tok)) : [];
    if (!l.length) { if (el) { el.remove(); el = null; } return; }
    if (!el) { el = h('section', { class: 'ifx', role: 'dialog', 'aria-label': 'Efeitos dos itens' }); document.getElementById('stage').append(el); try { const s = window.TinySom || (window.top && window.top.TinySom); if (s) s.tocar('revela'); } catch (e) { /* sem som */ } }
    el.replaceChildren(h('header', {}, h('b', { text: l.length === 1 ? 'Um item quer agir' : l.length + ' itens querem agir' }), l.length > 1 ? h('button', { type: 'button', class: 'btn', 'data-ifx': 'nada', onclick: () => { fila = fila.filter(f => !l.includes(f)); pintar(); } }, 'Agora não, nenhum') : null), h('div', { class: 'ifx-l' }, ...l.map(linha)));
  }
  // (lote 567) as condições do efeito que o site conferiu e valem
  const valem = f => Ar().sesDe(f.e).filter((y, i) => y.s !== 'livre' && f.on && f.on[i]);
  function linha(f) {
    const t = tokDe(f.tok), x = f.e.f, sc = Store.scene(), noAlvo = x.em === 'alvo', num = ['dano', 'cura', 'sob'].includes(x.k); if (num && f.n == null) f.n = Ar().rolar(x.v) + valem(f).filter(y => y.k === 'mais').reduce((s, y) => s + Ar().rolar(y.v), 0);
    const meu = PainelBarras.deJogador(t), outros = sc.tokens.filter(o => !o.prop && o.id !== t.id && barraDaVida(o.bars)).sort((a, b) => (PainelBarras.deJogador(a) === meu) - (PainelBarras.deJogador(b) === meu));
    const falta = () => noAlvo && x.k !== 'texto' && !tokDe(f.alvo), te = f.e.te, rola = te && f.deu == null, sim = rola ? h('button', { type: 'button', class: 'btn primary ifx-rola', disabled: te.k === 'disputa' && !tokDe(f.alvo), onclick: () => rolar(f) }, te.k === 'dado' ? 'Rolar 1d' + te.d : te.k === 'teste' ? 'Rolar ' + te.a : 'Rolar a disputa')
      : h('button', { type: 'button', class: 'btn ' + (f.deu === false ? '' : 'primary ') + 'ifx-sim', disabled: falta(), onclick: () => aplicar(f) }, f.deu === false ? 'Aplicar assim mesmo' : 'Aplicar');
    return h('article', { class: 'ifx-i', 'data-ifxk': f.k }, h('div', { class: 'ifx-t' }, h('b', { text: String(f.it.nome || 'Item') }), h('span', { text: nome(t) }), h('p', { text: Ar().texto(f.e) }), ...Ar().sesDe(f.e).map((y, i) => (y.s === 'livre' ? h('p', { class: 'ifx-se' }, 'Confira: ' + y.q + '.') : f.on && f.on[i] ? h('p', { class: 'ifx-se' }, (Ar().sesDe(f.e).length > 1 ? 'Vale agora: ' + window.TC.condicoes.quando(y) : 'A condição vale agora') + (y.k === 'mais' ? ': já somei ' + y.v : '') + '.') : null))),
      h('div', { class: 'ifx-c' },
        noAlvo && x.k !== 'texto' ? h('label', {}, 'Em quem? ', h('select', { class: 'in', onchange: e => { f.alvo = e.target.value || null; sim.disabled = rola ? te.k === 'disputa' && !tokDe(f.alvo) : falta(); } }, h('option', { value: '' }, 'Escolha…'), ...outros.map(o => h('option', { value: o.id, selected: o.id === f.alvo }, nome(o))))) : null,
        f.res ? h('p', { class: 'ifx-res ' + (f.deu ? 'sim' : 'nao') }, f.res) : null,
        num && !rola ? h('label', {}, x.k === 'dano' ? 'Dano ' : 'Quanto ', h('input', { class: 'in', type: 'number', min: 0, max: 9999, value: f.n, oninput: e => { f.n = Math.max(0, Math.round(Number(e.target.value) || 0)); } }), /d/.test(x.v) ? h('small', { text: 'rolado: ' + x.v }) : null) : null,
        h('div', { class: 'ifx-b' }, h('button', { type: 'button', class: 'btn', onclick: () => { fila = fila.filter(y => y !== f); pintar(); } }, 'Agora não'), sim)));
  }
  // a rolagem que decide se o efeito acontece; tentar já gasta o "1 vez por luta"
  function rolar(f) {
    const t = tokDe(f.tok), te = f.e.te, sc = Store.scene(), item = String(f.it.nome || 'Item'); if (!t) return;
    const fim = (deu, res) => { if (!fila.includes(f)) return; f.deu = deu; f.res = res + (deu ? ' Deu certo.' : ' Não deu.'); porMem(f.sc, Ar().usou(mem(f.sc), f.k, rodada(sc))); try { if (Ext.roll) Ext.roll({ kind: 'aviso', titulo: item, resumo: nome(t) + ': ' + f.res, tokenId: t.id }); } catch (e) { console.error(e); } pintar(); };
    if (te.k === 'dado') { const n = 1 + Math.floor(Math.random() * te.d); return fim(n >= te.n, `1d${te.d}: tirou ${n}, precisava de ${te.n}.`); }
    if (te.k === 'teste') { const a = (typeof Fichas !== 'undefined' && Fichas.rolaveis ? Fichas.rolaveis(t) : []).find(x => x[0] === te.a); if (!a) return UI.toast(nome(t) + ' não tem ' + te.a + ' na ficha.'); const r = Combate.rolarFixa(a[2], Math.min(Fichas.fixaPadrao(t) || 0, a[2])); if (!r.ok) return UI.toast(r.error); return fim(r.total >= te.n, `${a[1]}: tirou ${r.total}, precisava de ${te.n}.`); }
    const o = tokDe(f.alvo); if (!o) return; const esconde = v => { if (el) el.hidden = v; }; esconde(true);
    if (!Ataque.disputar(t, o, { nome: item, atr: te.a, aoCancelar: () => esconde(false), aoFim: r => { esconde(false); fim(!!r.venceu, `${nome(r.venceu ? t : o)} venceu a disputa (${r.a} × ${r.b}).`); } })) esconde(false);
  }
  function aplicar(f) {
    const t = tokDe(f.tok), x = f.e.f, em = x.em === 'eu' ? t : tokDe(f.alvo), sc = Store.scene(); fila = fila.filter(y => y !== f);
    if (!t || (!em && x.k !== 'texto')) { pintar(); return; }
    const item = String(f.it.nome || 'Item'), n = Math.max(0, Math.round(Number(f.n) || 0)); let res = Ar().textoFaz(f.e);
    const fazer = () => { aplicando = true; try { Store.tx(item, () => {
      const v = em && barraDaVida(em.bars), poe = p => Store.upd('tokens', em.id, { bars: em.bars.map(b => (b === v ? barWith(b, p) : b)) });
      if (x.k === 'dano' && v && n) { poe(barAfter(v, -n)); res = 'causou ' + n + ' em ' + nome(em); }
      if (x.k === 'cura' && v && n) { poe(barAfter(v, n)); res = 'curou ' + n + ' de ' + nome(em); }
      if (x.k === 'sob' && v && n) { poe({ x: barX(v) + n }); res = 'deu ' + n + ' de sobrevida a ' + nome(em); }
      if (x.k === 'cond' && COND_BY_ID[x.c]) { const a = tokDe(em.id), info = Object.assign({}, a.cinfo), c = Object.assign({}, condInicio(x.c), info[x.c]); const xr = x.r > 0 ? x.r + valem(f).filter(y => y.k === 'dura').reduce((s, y) => s + y.n, 0) : 0; if (xr > 0) { c.d = xr; c.d0 = xr; } else { delete c.d; delete c.d0; } if (Object.keys(c).length) info[x.c] = c; else delete info[x.c]; Store.upd('tokens', a.id, { conds: a.conds.includes(x.c) ? a.conds : a.conds.concat(x.c), cinfo: info }); res = nome(em) + ' ficou ' + COND_BY_ID[x.c].n; }
    }); } finally { setTimeout(() => { aplicando = false; }, 0); } porMem(sc.id, Ar().usou(mem(sc.id), f.k, rodada(sc)));
      try { if (Ext.roll) Ext.roll({ kind: 'aviso', titulo: item, resumo: nome(t) + ': ' + res + '.', tokenId: t.id }); } catch (e) { console.error(e); }
      UI.toast(item + ': ' + res + '.', { action: 'Desfazer', run: Tools.undo }); UI.refresh(); pintar(); };
    if (x.k === 'dano' && em && barX(barraDaVida(em.bars) || {}) > 0) pedirSobrevida([{ nome: nome(em), x: barX(barraDaVida(em.bars)), d: n }], fazer, item + ': descontar onde?'); else fazer();
  }
  Store.on('commit', turnos); Store.on('scene', () => { turnos(); pintar(); }); Store.on('live', turnos);
  return { acertou, aoLive, habilidade, evento, pintar, _fila: () => fila, _mem: mem, _turnos: turnos };
})();
