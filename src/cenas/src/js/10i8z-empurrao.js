/* ---------------------------------------------------------------
   10i8z. QUEM, QUANTO E PARA ONDE (lote 459): com várias pessoas, o mestre marca quem vai; escolhe quantos quadrados e em que direção alguém é arremessado, ou desvia.
   Um painel embaixo do mapa (− N +, as oito setas, "Para longe") e o mapa: um clique nele escolhe os dois e já vai.
   abrir({ ids, k: 'voa' | 'desvia', q, dir, org: [x, y], ini: { id: [x, y] }, tit, bt, ok(emp), nao(), cancela() })
     emp = { q, dir, puxa, ids } — dir em graus, ou null: para longe de org (com puxa: para perto, e para antes de encostar). Sem ok, o próprio painel move (mover).
   destino(t, x, y, emp, org): onde a pessoa para (a parede segura). esquivou(ids, org): o aviso "Fulano desviou", com o botão.
   --------------------------------------------------------------- */
const Empurrao = (() => {
  let ab = null, pnl = null; const fila = [], SETAS = [['↖', 225], ['↑', 270], ['↗', 315], ['←', 180], null, ['→', 0], ['↙', 135], ['↓', 90], ['↘', 45]], MAX = 30;
  const T = id => Store.get('tokens', id), cen = t => tokC(t, Store.scene()), raio = t => (t.size || 1) * Store.scene().cell / 2, K = () => Arremesso.kit;
  // os quadrados andados (a diagonal conta como um) → [dx, dy] em quadrados inteiros
  function passo(x, y, emp, org) {
    let a; if (emp.dir != null) a = emp.dir * Math.PI / 180; else { const dx = x - (org ? org[0] : x - 1), dy = y - (org ? org[1] : y); a = Math.hypot(dx, dy) < 2 ? 0 : Math.atan2(dy, dx) + (emp.puxa ? Math.PI : 0); if (emp.puxa && org) { const c = Store.scene().cell; emp = { q: Math.max(0, Math.min(emp.q, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / c - 1))) }; } }
    const u = Math.cos(a), v = Math.sin(a), m = Math.max(Math.abs(u), Math.abs(v)); return [Math.round(u / m * emp.q), Math.round(v / m * emp.q)];
  }
  function destino(t, x, y, emp, org) {
    const sc = Store.scene(), c = sc.cell, s = raio(t), [i, j] = passo(x, y, emp, org); if (!i && !j) return { x, y };
    return K().atePara(sc, x, y, clamp(x + i * c, s, sc.cols * c - s), clamp(y + j * c, s, sc.rows * c - s));
  }
  function mover(ids, emp, org, k) {
    const sc = Store.scene(), c = sc.cell, cena = Store.S.current, l = []; if (!(emp.q > 0)) return 0; let max = 0;
    Store.tx(k === 'desvia' ? 'Desviar' : emp.puxa ? 'Puxar' : 'Arremessar', () => { for (const id of ids) { const t = T(id); if (!t) continue; const [x, y] = cen(t), f = destino(t, x, y, emp, org), L = Math.hypot(f.x - x, f.y - y); if (L < 2) continue; const s = raio(t), d = Math.round(k === 'desvia' ? 240 : clamp(260 + L / c * 45, 300, 900)); max = Math.max(max, d); l.push({ t, f, x, y, L }); Store.upd('tokens', id, { x: Math.round(f.x - s), y: Math.round(f.y - s), vo: { x: Math.round(x), y: Math.round(y), nt: Date.now(), k: k === 'desvia' || k === 'anda' || emp.puxa ? 'reto' : 'rola', d } }); } });
    if (!l.length) return 0;
    if (k !== 'desvia' && k !== 'anda' && !emp.puxa) setTimeout(() => {
      if (Store.S.current !== cena) return; K().treme(); const ms = [];
      for (const { t, f, x, y, L } of l.slice(0, 6)) { const u = Math.min(1, c * 3 / L); ms.push(K().raspao(sc, f.x + (x - f.x) * u, f.y + (y - f.y) * u, f.x, f.y, Math.max(0.6, (t.size || 1) * 0.6)), f.bate ? ['raio', f.bate[0], f.bate[1], c * 0.7] : ['cratera', f.x, f.y, c * 0.4 * Math.max(1, t.size || 1)]); }
      Marcas.aplicar(Store.scene(), ms.filter(Boolean), 'A queda marca o chão', { semRevelar: true });
    }, max);
    UI.toast(`${l.map(z => tokName(z.t)).join(', ')}: ${emp.q} ${emp.q === 1 ? 'quadrado' : 'quadrados'}.`, { key: 'emp', action: 'Desfazer', run: Tools.undo }); return max;
  }

  /* ---------------- o painel ---------------- */
  const ativa = () => !!ab;
  function abrir(o) {
    if (!isGM()) return false; const ids = (o.ids || []).filter(T); if (!ids.length) { if (o.ok) o.ok({ q: 0, dir: null }); return false; }
    if (ab) { fila.push(o); return true; } ab = Object.assign({ k: 'voa', q: 3, dir: null, org: null, ini: {} }, o, { ids, vao: new Set(ids), p: null, cena: Store.S.current }); ab.q = clamp(Math.round(ab.q) || 0, 0, MAX); pinta(); Render.request(); return true;
  }
  function fecha() { ab = null; if (pnl) { pnl.remove(); pnl = null; } document.body.classList.remove('emp-aberto'); Render.request(); const p = fila.shift(); if (p) setTimeout(() => abrir(p), 60); }
  function vai() { const o = ab; if (!o) return; const ids = o.ids.filter(id => o.vao.has(id)), emp = { q: ids.length ? o.q : 0, dir: o.dir, ids }; if (o.puxa) emp.puxa = 1; fecha(); if (o.ok) o.ok(emp); else mover(ids, emp, o.org, o.k); }
  function cancelar() { const o = ab; if (!o) return false; fecha(); if (o.cancela) o.cancela(); return true; }
  function nao() { const o = ab; if (!o) return; fecha(); if (o.ok) o.ok({ q: 0, dir: null }); }
  function pinta() {
    const o = ab; if (!o) return; const indo = o.ids.filter(id => o.vao.has(id)), nomes = indo.map(id => tokName(T(id))), quem = !nomes.length ? 'ninguém' : nomes.length > 3 ? nomes.length + ' pessoas' : nomes.join(' e '), um = nomes.length <= 1, bt = (id, t, run, k, l) => h('button', { type: 'button', class: 'ge-b' + (k ? ' ' + k : ''), id, text: t, 'aria-label': l || null, onclick: run }), foco = document.activeElement && document.activeElement.id;
    const mudaQ = d => { o.q = clamp(o.q + d, 0, MAX); pinta(); }, dirDe = v => { o.dir = v; pinta(); };
    const cx = h('div', { class: 'ge-painel emp-painel', id: 'empPainel', role: 'dialog', 'aria-label': 'Quanto e para onde' },
      h('div', { class: 'ge-tit' }, h('b', { text: o.tit || (o.k === 'desvia' ? `Para onde ${quem} ${um ? 'desvia' : 'desviam'}?` : o.puxa ? `Puxar ${quem}` : `Para onde ${quem} ${um ? 'voa' : 'voam'}?`) })),
      o.ids.length > 1 ? h('div', { class: 'emp-quem', role: 'group', 'aria-label': 'Quem vai' }, h('span', { class: 'ge-rot', text: '1. Quem vai?' }), o.ids.map((id, i) => h('button', { type: 'button', class: 'emp-p' + (o.vao.has(id) ? ' on' : ''), id: 'emp-p-' + i, 'aria-pressed': o.vao.has(id) ? 'true' : 'false', text: (o.vao.has(id) ? '✓ ' : '') + tokName(T(id)), onclick: () => { if (o.vao.has(id)) o.vao.delete(id); else o.vao.add(id); pinta(); } }))) : null,
      h('div', { class: 'emp-linha' },
        h('div', { class: 'emp-bl' }, h('span', { class: 'ge-rot', text: o.ids.length > 1 ? '2. Quantos quadrados?' : '1. Quantos quadrados?' }), h('div', { class: 'emp-q' }, bt('emp-menos', '−', () => mudaQ(-1), '', 'Menos um quadrado'), h('div', { class: 'emp-n' }, h('b', { id: 'emp-n', text: String(o.q) }), h('span', { text: o.q === 1 ? 'quadrado' : 'quadrados' })), bt('emp-mais', '+', () => mudaQ(1), '', 'Mais um quadrado'))),
        h('div', { class: 'emp-bl' }, h('span', { class: 'ge-rot', text: o.ids.length > 1 ? '3. Para que lado?' : '2. Para que lado?' }), h('div', { class: 'emp-rosa', role: 'group', 'aria-label': 'Direção' }, SETAS.map(s => { const v = s ? s[1] : null, on = o.dir === v; return h('button', { type: 'button', class: 'emp-s' + (on ? ' on' : '') + (s ? '' : ' meio'), id: 'emp-d-' + (s ? s[1] : 'auto'), 'aria-pressed': on ? 'true' : 'false', title: s ? null : o.puxa ? 'Para perto do centro' : 'Para longe de onde veio o golpe', text: s ? s[0] : o.puxa ? 'Perto' : 'Longe', onclick: () => dirDe(v) }); }))),
        h('div', { class: 'emp-bs' }, bt('emp-ok', o.bt || (o.k === 'desvia' ? 'Desviar' : o.k === 'anda' ? 'Mover' : o.puxa ? 'Puxar' : 'Arremessar'), vai, 'prim'), bt('emp-nao', o.ok ? 'Sem arremessar' : 'Deixar no lugar', nao, ''), o.cancela ? bt('emp-cancela', 'Cancelar', cancelar, 'fraco') : null)),
      h('div', { class: 'emp-dica' }, h('b', { text: 'Clique no mapa' }), ` onde ${quem} ${um ? 'vai' : 'vão'} ${o.k === 'desvia' || o.k === 'anda' ? 'parar' : 'cair'}. Ou escolha a distância e o lado acima.`));
    if (pnl) pnl.replaceWith(cx); else (document.getElementById('stage') || document.body).append(cx); pnl = cx; document.body.classList.add('emp-aberto'); lugar(o); const f = document.getElementById(foco && /^emp-/.test(foco) ? foco : 'emp-ok'); if (f) f.focus({ preventScroll: true }); Render.request();
  }
  // o painel não tapa quem vai voar: com a pessoa na metade de baixo da tela, ele vai para cima
  function lugar(o) {
    if (o.alto == null) { const v = App.view, st = document.getElementById('stage'), H = st ? st.clientHeight : 700, l = o.ids.map(id => (cen(T(id))[1] - v.y) * v.z); o.alto = l.reduce((a, b) => a + b, 0) / l.length > H * 0.5; }
    pnl.style.bottom = o.alto ? 'auto' : '44px'; pnl.style.top = o.alto ? '84px' : 'auto'; document.body.style.setProperty('--sobe', o.alto ? '0px' : Math.round(pnl.offsetHeight + 10) + 'px');
  }
  // de onde a pessoa sai: onde ela está, ou onde o golpe a leva antes (ini)
  const saida = id => ab.ini[id] || cen(T(id));
  function doClique(p) { const l = ab.ids.filter(id => ab.vao.has(id) || !ab.vao.size).map(saida), x = l.reduce((a, q) => a + q[0], 0) / l.length, y = l.reduce((a, q) => a + q[1], 0) / l.length, c = Store.scene().cell, dx = p.x - x, dy = p.y - y; return { q: clamp(Math.round(Math.max(Math.abs(dx), Math.abs(dy)) / c), 0, MAX), dir: Math.atan2(dy, dx) * 180 / Math.PI }; }
  function clique(p) { if (!ab) return false; const e = doClique(p); if (e.q < 1) { UI.toast('Clique um pouco mais longe.', { key: 'emp' }); return true; } ab.q = e.q; ab.dir = e.dir; vai(); return true; }
  function mira(p) { if (ab) { ab.p = { x: p.x, y: p.y }; Render.request(); } }
  function rotulo(ctx, px, sc, x0, y0, x1, y1) { const n = Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / sc.cell); ctx.save(); ctx.setLineDash([]); ctx.font = `800 ${Math.round(17 * px)}px system-ui`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 5 * px; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.fillStyle = '#fff'; const t = `${n} ${n === 1 ? 'quadrado' : 'quadrados'}`, y = y1 - sc.cell * 0.7; ctx.strokeText(t, x1, y); ctx.fillText(t, x1, y); ctx.restore(); }
  function desenhar(ctx, px, sc) {
    if (!ab) return; if (ab.cena !== sc.id) { fila.length = 0; fecha(); return; } ctx.save(); ctx.lineWidth = 3 * px;
    const traco = (emp, cor, al, rot) => { ctx.strokeStyle = cor; ctx.fillStyle = cor; for (const id of ab.ids) { const t = T(id); if (!t || !ab.vao.has(id)) continue; const [x, y] = saida(id), f = destino(t, x, y, ab.puxa ? Object.assign({ puxa: 1 }, emp) : emp, ab.org); ctx.globalAlpha = al; ctx.setLineDash([8 * px, 6 * px]); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(f.x, f.y); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.arc(f.x, f.y, raio(t), 0, TAU); ctx.stroke(); ctx.globalAlpha = al * 0.25; ctx.fill(); ctx.globalAlpha = 1; if (rot) { rotulo(ctx, px, sc, x, y, f.x, f.y); Passos.nome(ctx, px, f.x, f.y + raio(t) + 20 * px, ab.k === 'desvia' || ab.k === 'anda' ? 'Para aqui' : 'Cai aqui'); } } };
    traco(ab, '#ffcf6a', 1, !ab.p); if (ab.p) { const e = doClique(ab.p); if (e.q > 0) traco(e, '#ffffff', 0.75, true); } ctx.restore();
  }
  document.addEventListener('keydown', e => { if (!ab || UI.modalOpen()) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (ab.cancela) cancelar(); else nao(); } }, true);

  /* ---------------- a esquiva: o aviso, que some sozinho se o mestre não quiser ---------------- */
  let pend = null;
  function esquivou(ids, org) {
    if (!isGM()) return; ids = ids.filter(id => T(id) && !T(id).prop); if (!ids.length) return; const n = Date.now(); if (pend && n - pend.t < 9000) ids = [...new Set(pend.ids.concat(ids))]; const vez = pend = { ids, t: n }, nomes = ids.map(id => tokName(T(id)));
    UI.toast(`${nomes.join(' e ')} ${ids.length === 1 ? 'desviou' : 'desviaram'}.`, { key: 'emp-esq', long: true, action: 'Escolher para onde', run: () => {
      if (pend === vez) pend = null; const [x, y] = cen(T(ids[0]) || { x: 0, y: 0 }), a = org ? Math.atan2(y - org[1], x - org[0]) * 180 / Math.PI + 90 : 0; abrir({ ids, k: 'desvia', q: 1, dir: ((Math.round(a / 45) * 45) % 360 + 360) % 360, org });
    } });
  }
  return { abrir, ativa, cancelar, clique, mira, desenhar, destino, mover, esquivou, rotulo, vai };
})();
