/* ---------------------------------------------------------------
   10gcd. O QUE A RUÍNA FAZ NO JOGO (lote 497). Nada acontece sozinho: o mestre recebe um aviso curto e decide.
   sc.rui = { alto: [[x, y, r]] o entulho em que se sobe; piso: [[x, y, w, h]] o piso que cede; solta: [[x, y]] a parede solta;
              agua: { t: a cor, f: o que ela faz, d: o tier do dano }; off: { piso, alto, solta }; ver: 1 (mostra as marcas no mapa) }
   · o piso: alguém pisou → "O piso range" [Ceder];   · o entulho: alguém subiu → vê por cima das paredes de perto (t.alto);
   · a parede: cai com uma pancada, uma explosão ou o botão direito;   · a água: o mestre escolhe o que ela faz; antes disso, ela pergunta.
   --------------------------------------------------------------- */
const RuinaJogo = (() => {
  const EFEITO = [['', 'Não sei ainda'], ['nada', 'Não faz nada'], ['dano', 'Machuca'], ['veneno', 'Envenena'], ['corroido', 'Corrói'], ['fogo', 'Queima'], ['molhado', 'Só molha'], ['oleo', 'Deixa com óleo'], ['regen', 'Cura aos poucos']], COR = t => (PecasRuina.AGUAS[t] ? PecasRuina.AGUAS[t][0] : 'limpa');
  const dentroR = new Map(); let tm = 0; const toast = (x, o) => UI.toast(x, Object.assign({ long: true }, o)), de = sc => (sc && sc.rui && typeof sc.rui === 'object' ? sc.rui : null);
  const grava = (o, nome) => Store.tx(nome || 'Ruína', () => Store.scn({ rui: Object.assign({}, Store.scene().rui || {}, o) }));

  /* ---------------- a parede que cai ---------------- */
  // a peça da ruína que passa por ali (em quadrados) → ['Q', x, y, r] ou null
  function pecas(pl, x, y, r) { const q = ['Q', Math.round(x * 100) / 100, Math.round(y * 100) / 100, Math.round(Math.max(0.6, r) * 100) / 100]; for (const o of pl.o || []) if (Array.isArray(o) && (o[0] === 'rm' || o[0] === 'tr') && PecasRuina.quebrada(o, q)) return q; return null; }
  // tira do caminho os trechos de parede dentro dos discos; cen: o que o Restaurar devolve → quantas peças caíram
  function derruba(sc, pl, discos, cen) {
    const c = sc.cell; let n = 0; for (const [x, y, r0] of discos) {
      const r = Math.max(0.6, Math.min(4, r0 / c)), q = pecas(pl, x / c, y / c, r); if (!q || (cen.rem || []).concat(PixelMapa.remDe(sc)).some(z => z[0] === 'Q' && Math.hypot(z[1] - q[1], z[2] - q[2]) < 0.3 && z[3] >= q[3] - 0.1)) continue; cen.rem.push(q); n++; const R = r * c;
      for (const w of sc.walls.slice()) { if (!w.inv) continue; const dx = w.x2 - w.x1, dy = w.y2 - w.y1, A = dx * dx + dy * dy, B = 2 * ((w.x1 - x) * dx + (w.y1 - y) * dy), D = B * B - 4 * A * ((w.x1 - x) ** 2 + (w.y1 - y) ** 2 - R * R); if (A < 1 || D <= 0) continue; const s = Math.sqrt(D), a = Math.max(0, (-B - s) / (2 * A)), b = Math.min(1, (-B + s) / (2 * A)); if (b - a < 0.001) continue;
        const k = cen.vol.ids.indexOf(w.id); if (k >= 0) cen.vol.ids.splice(k, 1); else cen.vol.w.push(JSON.parse(JSON.stringify(w))); Store.del('walls', w.id); const L = Math.sqrt(A); for (const [u, v] of [[0, a], [b, 1]]) if ((v - u) * L > c * 0.15) { const nw = Object.assign(JSON.parse(JSON.stringify(w)), { id: uid('w'), x1: w.x1 + dx * u, y1: w.y1 + dy * u, x2: w.x1 + dx * v, y2: w.y1 + dy * v }); Store.add('walls', nw); cen.vol.ids.push(nw.id); } }
    } return n;
  }
  function cairParede(x, y, r) {
    const sc = Store.scene(), pl = sc && sc.px ? PixelMapa.planoVivo(sc) : null; if (!pl || !isGM()) return false; const c = sc.cell, cen = { rem: [], vol: { w: [], ids: [] } }; let n = 0;
    Store.tx('A parede cai', () => { n = derruba(sc, pl, [[x, y, (r || 1.6) * c]], cen); if (n) { Marcas.registrar(sc, x, y, cen); const ru = de(sc); if (ru && ru.solta) Store.scn({ rui: Object.assign({}, ru, { solta: ru.solta.filter(q => Math.hypot(q[0] * c - x, q[1] * c - y) > c * 1.5) }) }); } });
    if (n) { Arremesso.kit.poeira(x, y, 1.8, 'impacto'); Arremesso.kit.treme(); const gente = Arremesso.kit.noCirculo(sc, x, y + c * 0.8, c * 1.9, []); toast('A parede caiu.', { key: 'rui', action: gente.length ? 'Dar o dano' : 'Desfazer', run: gente.length ? () => janela(gente, 'A parede', 'estava embaixo') : Tools.undo }); } return !!n;
  }
  const janela = (l, n, nota, d) => ChefeMec.janela([{ mec: { k: 'arremesso', n, dn: d || 2, c: '', de: '', jv: 1, sd: 1 } }], null, l.map(t => ({ t: Store.get('tokens', t.id) || t, nota })));
  /* ---------------- o piso que cede ---------------- */
  function ceder(q, quem) {
    const sc = Store.scene(), c = sc.cell, x = (q[0] + q[2] / 2) * c, y = (q[1] + q[3] / 2) * c, ru = de(sc); if (!isGM()) return; EfeitosMestre.lancar('pancada', x, y, { r: Math.max(q[2], q[3]) * 0.62, f: 'circ', semUso: true });
    if (ru) grava({ piso: (ru.piso || []).filter(z => !(z[0] === q[0] && z[1] === q[1])) }, 'O piso cede'); const l = sc.tokens.filter(t => { const [a, b] = tokC(t, sc); return !t.prop && !t.conds.includes('voando') && a > q[0] * c && a < (q[0] + q[2]) * c && b > q[1] * c && b < (q[1] + q[3]) * c; }), g = l.length ? l : quem ? [quem] : [];
    if (g.length) setTimeout(() => janela(g, 'O piso cedeu', 'caiu no buraco'), 900);
  }

  /* ---------------- quem pisou onde ---------------- */
  const AG = 97, RAIO = (sc, x, y, l) => l.find(q => Math.hypot(q[0] * sc.cell - x, q[1] * sc.cell - y) <= q[2] * sc.cell);
  // a cor da água tingida embaixo do token (0: não está na água)
  function naAgua(sc, x, y) { const cv = sc.px ? PixelMapa.canvasDe(sc) : null, f = cv && cv._fx; if (!f || !f.lab || !sc.px.o) return 0; const k = cv.width / (sc.cols * sc.cell), i = Math.floor(x * k), j = Math.floor(y * k); if (i < 0 || j < 0 || i >= f.PW || f.lab[j * f.PW + i] !== AG) return 0; const c = sc.cell; let t = 0; for (const o of sc.px.o) if (o && o[0] === 'ag' && Math.hypot(o[1] - x / c, o[2] - y / c) <= o[3].r) t = o[3].t; return t; }
  function molha(sc, t, cor) {
    const ru = de(sc) || {}, a = ru.agua || {}, f = a.f; if (f === 'nada') return; const nome = `A água ${COR(cor)}`;
    if (!f) return toast(`${tokName(t)} entrou na água ${COR(cor)}.`, { key: 'rui-agua', action: 'Escolher o que ela faz', run: abrir });
    if (f === 'dano') return toast(`${tokName(t)} entrou na água ${COR(cor)}.`, { key: 'rui-agua', action: 'Dar o dano', run: () => janela([t], nome, 'está na água', a.d || 2) });
    const n = (EFEITO.find(e => e[0] === f) || [])[1] || f; if (t.conds.includes(f)) return; toast(`${tokName(t)} entrou na água ${COR(cor)}: ${n.toLowerCase()}.`, { key: 'rui-agua', action: 'Aplicar', run: () => { const k = Store.get('tokens', t.id); if (k && !k.conds.includes(f)) Store.tx(nome, () => Store.upd('tokens', k.id, { conds: k.conds.concat(f) })); } });
  }
  function olha() {
    const sc = Store.scene(); if (!sc || !isGM() || !sc.px) return; const ru = de(sc) || {}, off = ru.off || {}, temAg = (sc.px.o || []).some(o => o && o[0] === 'ag'); if (!sc.rui && !temAg) return; const primeira = dentroR.get('cena') !== sc.id; if (primeira) { dentroR.clear(); dentroR.set('cena', sc.id); }
    for (const t of sc.tokens) {
      if (t.prop || t.conds.includes('morto')) continue; const [x, y] = tokC(t, sc), voa = t.conds.includes('voando'), a = voa || off.alto ? null : RAIO(sc, x, y, ru.alto || []), p = voa || off.piso ? null : (ru.piso || []).find(q => x > q[0] * sc.cell && x < (q[0] + q[2]) * sc.cell && y > q[1] * sc.cell && y < (q[1] + q[3]) * sc.cell), g = voa || !temAg ? 0 : naAgua(sc, x, y), ant = dentroR.get(t.id) || {}, ag = { a: a ? 1 : 0, p: p ? p[0] + ':' + p[1] : '', g };
      dentroR.set(t.id, ag); if (!!a !== !!t.alto) { Store.remote({ t: 'upd', c: 'tokens', id: t.id, p: { alto: a ? 1 : undefined } }); if (a && !primeira) UI.toast(`${tokName(t)} subiu no entulho: vê por cima das paredes de perto.`, { key: 'rui-alto' }); }
      if (primeira) continue; if (ag.p && ag.p !== ant.p) { const q = p, id = t.id; toast(`O piso range embaixo de ${tokName(t)}.`, { key: 'rui-piso', action: 'O piso cede', run: () => ceder(q, Store.get('tokens', id)) }); } if (g && !ant.g) molha(sc, t, g);
    }
  }
  Store.on('commit', () => { clearTimeout(tm); tm = setTimeout(olha, 700); }); Store.on('scene', () => { dentroR.clear(); clearTimeout(tm); tm = setTimeout(olha, 1500); });

  /* ---------------- as marcas no mapa (só o mestre) e o botão direito ---------------- */
  function desenhar(ctx, px, sc) {
    const ru = de(sc); if (!ru || !ru.ver || !isGM()) return; const c = sc.cell; ctx.save(); ctx.lineWidth = 2 * px; ctx.setLineDash([6 * px, 4 * px]);
    for (const q of ru.piso || []) { ctx.strokeStyle = '#ffb24a'; ctx.fillStyle = 'rgba(255,178,74,0.18)'; ctx.fillRect(q[0] * c, q[1] * c, q[2] * c, q[3] * c); ctx.strokeRect(q[0] * c, q[1] * c, q[2] * c, q[3] * c); }
    for (const q of ru.alto || []) { ctx.strokeStyle = '#7df0e4'; ctx.fillStyle = 'rgba(125,240,228,0.16)'; ctx.beginPath(); ctx.arc(q[0] * c, q[1] * c, q[2] * c, 0, TAU); ctx.fill(); ctx.stroke(); }
    LugarJogo.marcas(ctx, px, sc, ru); ctx.setLineDash([]); ctx.strokeStyle = '#ff6a5a'; ctx.lineWidth = 3 * px; for (const q of ru.solta || []) { const x = q[0] * c, y = q[1] * c, k = c * 0.28; ctx.beginPath(); ctx.moveTo(x - k, y - k); ctx.lineTo(x + k, y + k); ctx.moveTo(x + k, y - k); ctx.lineTo(x - k, y + k); ctx.stroke(); } ctx.restore();
  }
  function menu(sc, x, y) {
    if (!isGM() || !sc || !sc.px || !Array.isArray(sc.px.o)) return []; const c = sc.cell, l = [], pl = PixelMapa.planoVivo(sc), ru = de(sc) || {}; let perto = null; for (const dy of [0, 0.6, 1.2, 1.8]) if (!perto && pl) { const q = pecas(pl, x / c, y / c + dy, 0.6); if (q) perto = q; }
    if (perto) l.push({ label: 'Derrubar esta parede', icon: 'area', run: () => cairParede(perto[1] * c, perto[2] * c, 1.6) }); const p = (ru.piso || []).find(q => x > q[0] * c && x < (q[0] + q[2]) * c && y > q[1] * c && y < (q[1] + q[3]) * c); if (p) l.push({ label: 'O piso cede aqui', icon: 'area', run: () => ceder(p) }); return LugarJogo.menu(sc, x, y).concat(l);
  }

  /* ---------------- a janela do mestre ---------------- */
  function abrir() {
    const sc = Store.scene(); if (!sc || !isGM()) return; const { field, toggle, note } = UI.kit, corpo = h('div', { class: 'rui-j' }), seg = (id, v, ops, f) => h('div', { class: 'seg', role: 'group', id }, ops.map(([x, n]) => h('button', { type: 'button', class: 'seg-b' + (v === x ? ' on' : ''), 'data-v': String(x), 'aria-pressed': String(v === x), onclick: () => { f(x); pinta(); } }, n)));
    function pinta() {
      const s = Store.scene(), ru = de(s) || {}, off = ru.off || {}, a = ru.agua || {}, n = k => (ru[k] || []).length, liga = k => v => { grava({ off: Object.assign({}, off, { [k]: v ? undefined : true }) }); pinta(); }, ag = (s.px && s.px.o || []).filter(o => o && o[0] === 'ag'), conta = (k, um, varios) => (n(k) ? `${n(k)} ${n(k) === 1 ? um : varios}` : 'nenhum nesta cena');
      const cs = LugarJogo.lista(s, pinta), lug = !!(ru.lugar || (cs && !(ru.piso || []).length)), temAg = ag.length || (s.px && PixelMapa.decodar(s.px).includes(AG) && !lug);
      corpo.replaceChildren(...(cs ? [cs] : []), ...(lug ? [toggle('rui-ver', !!ru.ver, v => { grava({ ver: v ? 1 : undefined }); pinta(); Render.request(); }, 'Mostrar no mapa onde fica cada coisa, só para você')] : []), ...(lug && !(ru.alto || []).length ? [] : [
        !temAg && !a.f && lug ? null : field('Quem cai na água', seg('rui-agua', a.f || '', EFEITO, v => grava({ agua: Object.assign({}, a, { f: v }) }, 'O que a água faz')), 'stack'), a.f === 'dano' ? field('Quanto machuca', seg('rui-tier', a.d || 2, [[1, 'Tier I'], [2, 'Tier II'], [3, 'Tier III'], [4, 'Tier IV'], [5, 'Tier V']], v => grava({ agua: Object.assign({}, a, { d: v }) }, 'O dano da água')), 'stack') : null,
        Pacotes.tem() && (ag.length || (s.px && PixelMapa.decodar(s.px).includes(AG))) ? field('A cor da água', seg('rui-cor', ag.length ? ag[ag.length - 1][3].t : 0, RuinasPx.LIQUIDOS, v => { const px2 = Object.assign({}, s.px, { o: s.px.o.filter(o => !(o && o[0] === 'ag')).concat(v ? [['ag', s.px.W / 2, s.px.H / 2, { r: Math.ceil(Math.hypot(s.px.W, s.px.H) / 2) + 2, t: v }]] : []), n: (s.px.n || 0) + 1 }); Store.tx('A cor da água', () => Store.scn({ px: px2 })); }), 'stack') : null,
        lug ? null : toggle('rui-piso', !off.piso, liga('piso'), `O piso que cede avisa quando alguém pisa (${conta('piso', 'lugar', 'lugares')})`), toggle('rui-alto', !off.alto, liga('alto'), `Em cima do entulho se vê mais longe (${conta('alto', 'monte', 'montes')})`), lug ? null : toggle('rui-ver', !!ru.ver, v => { grava({ ver: v ? 1 : undefined }); pinta(); Render.request(); }, `Mostrar no mapa, só para você: laranja, o piso; azul, o entulho; X, a parede solta (${conta('solta', 'parede', 'paredes')})`),
        lug ? null : note('A parede cai com uma pancada forte ou uma explosão. Ou clique nela com o botão direito: "Derrubar esta parede". Restaurar o cenário põe tudo de volta.')].filter(Boolean)));
    }
    pinta(); UI.modal({ title: LugarJogo.tem(sc) ? 'O que o lugar faz' : 'O que a ruína faz', body: corpo, actions: [{ label: 'Fechar' }] });
  }
  return { janela, grava, derruba, pecas, cairParede, ceder, naAgua, olha, desenhar, menu, abrir, EFEITO };
})();
