/* ---------------------------------------------------------------
   10i8x. O PASSO A PASSO (lote 463): a faixa no alto do mapa que diz o que clicar agora. Vale para tudo o que pede cliques no
   mapa: destruir o cenário (10i9), golpes especiais (10i9b), habilidades com mira (10i2) e efeitos do mestre (10i8).
   · Passos.mostra(dono, { tit, passos: [{ n, d, ok }], i, nota, botoes: [{ t, run, on }], volta, cancela }): um passo com ok já foi
     feito e mostra o que foi escolhido. A faixa fica até acabar (o aviso de antes sumia em 12 segundos). Passos.tira(dono).
   · No mapa: canto() marca o que dá para escolher (quatro cantos), escolhido() o que já foi, nome() a etiqueta.
   --------------------------------------------------------------- */
const Passos = (() => {
  let cx = null, de = null, baixo = false;      // baixo: o mestre mandou a faixa para o pé do mapa (vale até recarregar)
  function tira(dono) { if (!cx || (dono && dono !== de)) return; cx.remove(); cx = null; de = null; document.body.classList.remove('passos-aberto'); }
  function mostra(dono, o) {
    const b = (t, run, cls, on) => h('button', { type: 'button', class: 'pas-b' + (cls ? ' ' + cls : '') + (on ? ' on' : ''), text: t, 'aria-pressed': on == null ? null : on ? 'true' : 'false', onclick: ev => { ev.stopPropagation(); run(); } }), p = o.passos[o.i] || o.passos[o.passos.length - 1], varios = o.passos.length > 1;
    const nv = h('div', { class: 'passos' + (baixo ? ' baixo' : ''), id: 'passos', role: 'status', 'data-dono': dono, 'data-i': String(o.i + 1) },
      h('div', { class: 'pas-top' }, h('b', { class: 'pas-tit', text: o.tit }), varios ? h('ol', { class: 'pas-l' }, o.passos.map((q, i) => h('li', { class: i === o.i ? 'agora' : q.ok ? 'feito' : '' }, h('i', { 'aria-hidden': 'true', text: q.ok && i !== o.i ? '✓' : String(i + 1) }), h('span', { text: q.ok && i !== o.i ? q.ok : q.n })))) : null),
      h('div', { class: 'pas-d', id: 'pas-d', text: p.d }),
      h('div', { class: 'pas-bs' }, o.nota ? h('span', { class: 'pas-n', text: o.nota }) : null, (o.botoes || []).map(q => b(q.t, q.run, '', q.on)), o.volta ? b('← Voltar', o.volta, 'pas-volta') : null, b(o.fim || 'Cancelar', o.cancela, 'pas-x'), h('button', { type: 'button', class: 'pas-b pas-mv', id: 'pas-mv', text: baixo ? '⬆' : '⬇', title: baixo ? 'Pôr em cima' : 'Pôr embaixo', 'aria-label': baixo ? 'Pôr a faixa em cima' : 'Pôr a faixa embaixo', onclick: () => { baixo = !baixo; mostra(dono, o); } })));
    if (cx) cx.remove(); if (baixo) { nv.classList.add('na-dock'); Avisos.embaixo(nv); } else Avisos.emcima(nv); cx = nv; de = dono; document.body.classList.add('passos-aberto');
  }
  /* ---------------- no mapa ---------------- */
  const VERDE = '#7fe08a', OURO = '#ffcf6a';
  function cantos(c, px, x0, y0, x1, y1, cor, gr) { const L = Math.min((x1 - x0) * 0.3, 14 * px); for (const [w, q] of [[(gr || 3) + 3, 'rgba(0,0,0,0.75)'], [gr || 3, cor]]) { c.lineWidth = w * px; c.strokeStyle = q; c.beginPath(); for (const [x, y, a, b] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) { c.moveTo(x + a * L, y); c.lineTo(x, y); c.lineTo(x, y + b * L); } c.stroke(); } }
  function canto(c, px, x, y, r, cor, gr) { r += 3 * px; c.save(); c.setLineDash([]); c.lineCap = 'square'; c.lineJoin = 'miter'; cantos(c, px, x - r, y - r, x + r, y + r, cor || OURO, gr); c.restore(); }
  function caixa(c, px, q, cor, gr) { c.save(); c.setLineDash([]); c.lineCap = 'square'; c.lineJoin = 'miter'; cantos(c, px, q[0], q[1], q[2], q[3], cor || OURO, gr); c.restore(); }
  function nome(c, px, x, y, txt, cor) { c.save(); c.setLineDash([]); c.font = `800 ${Math.round(16 * px)}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(txt).width / 2 + 8 * px, H = 13 * px; c.fillStyle = 'rgba(14,12,18,0.92)'; c.fillRect(x - w, y - H, w * 2, H * 2); c.fillStyle = cor || OURO; c.fillRect(x - w, y + H - 3 * px, w * 2, 3 * px); c.fillStyle = '#fff'; c.fillText(txt, x, y); c.restore(); }
  const escolhido = (c, px, x, y, r, txt) => { canto(c, px, x, y, r, VERDE, 4); if (txt) nome(c, px, x, y - r - 22 * px, txt, VERDE); };
  // só o que está na tela, e só o que o jogador enxerga; os mais perto do cursor primeiro
  function naTela(l, p, n) { const v = App.view, [W, H] = Render.size(), X = v.x + W / v.z, Y = v.y + H / v.z, gm = isGM(); l = l.filter(q => q.x + q.r > v.x && q.y + q.r > v.y && q.x - q.r < X && q.y - q.r < Y && (gm || Vision.canSee(q.x, q.y))); if (l.length > (n || 70) && p) l.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)); return l.slice(0, n || 70); }
  // as pessoas que dá para escolher
  const pessoas = (sc, menos, so) => sc.tokens.filter(t => !t.prop && (isGM() || !t.hidden) && !(menos || []).includes(t.id) && (!so || so(t))).map(t => { const [x, y] = tokC(t, sc); return { x, y, r: (t.size || 1) * sc.cell / 2, nome: tokName(t), id: t.id }; });
  return { mostra, tira, canto, caixa, nome, escolhido, naTela, pessoas, VERDE, OURO, de: () => de };
})();
