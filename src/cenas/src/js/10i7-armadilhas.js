/* ---------------------------------------------------------------
   10i7. AS ARMADILHAS E AS AÇÕES (lote 432)
   Quem põe: uma invocação (as ações dela), um personagem (a habilidade com o efeito Armadilha) ou um monstro do mestre (as
   ações do token). A habilidade com sp.arm não acontece na hora: vira um objeto armado no quadrado clicado, com o resto da
   habilidade guardado dentro. Quando alguém pisa (ou passa por cima), ela dispara: todos veem, e o mestre confirma o dano e as
   condições na janela Resolver de sempre.
   · t.acoes = [{ g, h }] (TC.habilidades.normAcoes): o que o token sabe fazer, além de atacar;
   · t.armd (no objeto) = { de (quem pôs), dono (quem mais vê; sem ele, só o mestre), lj (o lado de quem pôs é o dos jogadores),
     q ('i' só inimigos, 't' qualquer um), jt (some junto com quem pôs), h (a habilidade) }.
   Quem põe e quem dispara é sempre o programa do mestre: o jogador pede, e vale na hora, sem janela.
   --------------------------------------------------------------- */
const Armadilhas = (() => {
  const Hb = () => (window.TC && window.TC.habilidades) || null;
  const toast = (x, o) => UI.toast(x, o);
  const ladoJ = t => typeof PainelBarras !== 'undefined' && PainelBarras.deJogador ? !!PainelBarras.deJogador(t) : !!(t && t.owner);
  const armada = t => !!(t && t.armd && Props.estado(t) === 'armada');
  // quem está olhando vê esta armadilha? (armada: o mestre e o dono; disparada: todos)
  const ve = t => !armada(t) || isGM() || t.armd.dono === '*' || (!!t.armd.dono && t.armd.dono === App.viewer);
  const limpa = a => {
    if (!a || typeof a !== 'object') return null;
    const s = v => (typeof v === 'string' && /^[A-Za-z0-9_*-]{1,60}$/.test(v) ? v : null), h0 = a.h && Hb() ? Hb().norm(a.h) : a.h || null;
    return Object.assign({ de: s(a.de), dono: s(a.dono), lj: a.lj ? 1 : 0, q: a.q === 't' ? 't' : 'i' }, a.jt ? { jt: 1 } : null, h0 ? { h: h0 } : null);
  };
  const nomeDe = t => (t ? tokName(t) : '?');
  const rodada = sc => (sc.turn && sc.turn.on ? sc.turn.round || 1 : 0);

  /* ---------------- pôr ---------------- */
  // dá para pôr agora? → '' ou o motivo
  function trava(de, sp, sc) {
    const a = sp.arm, r = rodada(sc), u = de.armU;
    if (a.pt > 0 && r && u && u.r === r && u.n >= a.pt) return `${nomeDe(de)} já pôs ${u.n === 1 ? 'uma armadilha' : u.n + ' armadilhas'} neste turno.`;
    return '';
  }
  function por(de, hab, sp, x, y, forca) {
    const sc = Store.scene(); de = Store.get('tokens', de.id) || de; if (!sc || !isGM()) return false;
    const c = sc.cell, cx = clamp(Math.floor(x / c), 0, sc.cols - 1), cy = clamp(Math.floor(y / c), 0, sc.rows - 1), a = sp.arm, D = (Hb().ARMADILHAS.find(k => k[0] === a.k) || Hb().ARMADILHAS[0]);
    if (sc.tokens.some(t => armada(t) && Math.floor(t.x / c + 0.01) === cx && Math.floor(t.y / c + 0.01) === cy)) { toast('Já há uma armadilha neste quadrado.', { key: 'arm' }); return false; }
    const tv = !forca && trava(de, sp, sc); if (tv) { toast(tv, { key: 'arm', long: true, action: 'Pôr mesmo assim', run: () => por(de, hab, sp, x, y, true) }); return false; }
    const dono = de.owner || null, vez = sc.turn && sc.turn.list ? sc.turn.list.find(e => e.token === de.id) : null, r = rodada(sc), jaT = a.mx > 0 ? sc.tokens.filter(t => armada(t) && t.armd.de === de.id) : [];
    const sp2 = JSON.parse(JSON.stringify(sp)); delete sp2.arm; delete sp2.inv;
    const h = Hb().norm(Object.assign({ id: String(hab.id || 'arm').replace(/^[a-z]+:/, ''), nome: hab.nome || D[1], desc: hab.texto || '', sp: sp2 }, hab.el ? { el: hab.el } : null, hab.td ? { td: hab.td } : null, hab.an ? { an: hab.an } : null, hab.mk ? { mk: hab.mk } : null));
    let saiu = 0;
    Store.tx('Armadilha: ' + (hab.nome || D[1]), () => {
      for (const t of jaT.slice(0, Math.max(0, jaT.length - a.mx + 1))) { Store.del('tokens', t.id); saiu++; }      // passou do máximo: a mais antiga sai
      const t = Props.novo(sc, D[2], cx * c, cy * c, 1, false);
      Object.assign(t, { name: hab.nome || D[1], est: 'armada', hidden: !dono, x: cx * c, y: cy * c, armd: limpa({ de: de.id, dono, lj: ladoJ(de), q: a.q, jt: a.jt, h }) });
      const atr = atributosDe(de); if (atr) t.atr = atr;      // no confronto, ela rola com os números de quem pôs
      if (a.t > 0) t.inv = { d: a.t, at: vez ? vez.id : null, de: de.id };
      Store.add('tokens', t);
      if (r) Store.upd('tokens', de.id, { armU: { r, n: (de.armU && de.armU.r === r ? de.armU.n : 0) + 1 } });
    });
    toast(`${nomeDe(de)} pôs: ${hab.nome || D[1]}.${saiu ? ' A mais antiga saiu do mapa.' : ''}`, { key: 'arm', action: 'Desfazer', run: Tools.undo });
    return true;
  }
  function atributosDe(de) {
    try { const l = Fichas.atributosDeDano(de) || [], o = {}; for (const x of l) if (['FOR', 'DES', 'VIT', 'CAN', 'AGI'].includes(x[0]) && x[2] > 0) o[x[0]] = x[2]; return Object.keys(o).length ? o : null; } catch (e) { return null; }
  }

  /* ---------------- pisar ---------------- */
  // as armadilhas que o token pisou (ou cruzou) neste passo: a primeira do caminho
  function pisada(t, antes, sc) {
    if (!t || t.prop || !antes || !('x' in antes || 'y' in antes) || (t.conds || []).includes('voando') || (t.conds || []).includes('banido') || Espiritual.longe(t)) return null;
    const [ax, ay] = centroTok(t, sc, antes.x, antes.y), [bx, by] = centroTok(t, sc), dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy; if (L2 < 1) return null;
    let melhor = null;
    for (const m of sc.tokens) {
      if (!armada(m) || m.armd.de === t.id || (m.armd.q !== 't' && ladoJ(t) === !!m.armd.lj)) continue;
      const [mx, my] = tokC(m, sc), R = sc.cell * (0.45 + Math.max(0, (t.size || 1) - 1) / 2), k = clamp(((mx - ax) * dx + (my - ay) * dy) / L2, 0, 1);
      if (Math.hypot(ax - mx, ay - my) <= R || Math.hypot(ax + dx * k - mx, ay + dy * k - my) > R) continue;      // já estava em cima, ou não passou por ela
      if (!melhor || k < melhor.k) melhor = { k, id: m.id, passou: Math.hypot(bx - mx, by - my) > R };
    }
    return melhor;
  }
  function depoisDoPasso(id, antes, sc) { if (!isGM()) return; const t = Store.get('tokens', id), p = pisada(t, antes, sc); if (p) setTimeout(() => disparar(p.id, id, p.passou), 0); }

  /* ---------------- disparar ---------------- */
  function disparar(armId, tokId, passou) {
    const sc = Store.scene(), m = Store.get('tokens', armId), t = tokId ? Store.get('tokens', tokId) : null;
    if (!sc || !m || !armada(m) || !m.armd.h) return false;
    const h = m.armd.h, sp = JSON.parse(JSON.stringify(h.sp || {})), [x, y] = tokC(m, sc), lj = !!m.armd.lj, c = sc.cell;
    sp.c = (sp.c || []).filter(z => z[3] !== 's'); if (sp.mv && sp.mv.k === 'salta') delete sp.mv; delete sp.inv; delete sp.al; delete sp.cad;
    const temArea = !!sp.f; sp.m = temArea ? 'ponto' : 'alvo';
    const lugar = passou && t ? [x - (t.size || 1) * c / 2, y - (t.size || 1) * c / 2] : null;
    Store.tx('Armadilha disparou: ' + m.name, () => {
      Store.upd('tokens', m.id, { est: 'disparada', hidden: false, inv: rodada(sc) ? { d: 2, at: null, de: m.armd.de || m.id } : undefined });
      if (t && lugar) Store.upd('tokens', t.id, { x: clamp(lugar[0], 0, sc.cols * c - c), y: clamp(lugar[1], 0, sc.rows * c - c) });      // quem passou por cima para nela
    });
    const area = temArea ? HabAcao.areaDe(sp, m, x, y, sc) : null;
    let alvos = area ? tokensIn(FX.geom(Object.assign({ token: null }, area), sc).path, sc).filter(z => !z.clone && !(z.conds || []).includes('banido') && (sp.q === 't' || (sp.q === 'a') === (ladoJ(z) === lj))) : [];
    if (t && !alvos.some(z => z.id === t.id)) alvos.unshift(Store.get('tokens', t.id));
    if (sp.mx > 0) alvos = alvos.slice(0, sp.mx);
    const quem = t ? nomeDe(t) : 'Alguém';
    // (lote 528) a mola; e, se ela veio de uma carta, a carta salta do chão
    { const d = m.armd.de && Store.get('tokens', m.armd.de), hid = String(h.id || '').replace(/^(ed|od):/, ''), l = d && d.char ? Fichas.get(d.char) : null, k = l && l.ficha && (l.ficha.habilidades || []).find(z => z && z.id === hid && z.ct), f = k && window.TC.cartas.face(k); if (f && !m.hidden) { CartaFx.salta(x, y, f); Nuvem.golpeEsp({ g: 'cartasai', nm: [f.sb, f.np, f.tp || ''].join('|'), pts: [[Math.round(x), Math.round(y)]] }); } else Sons.todos('mola'); }
    try { Som.aviso('urgente'); } catch (e) { /* sem som */ }
    try { if (typeof Chat !== 'undefined' && Chat.sistema) Chat.sistema(t ? `${quem} pisou numa armadilha: ${m.name}!` : `A armadilha disparou: ${m.name}!`); } catch (e) { /* sem chat */ }
    toast(t ? `${quem} pisou: ${m.name}!` : `${m.name} disparou!`, { key: 'arm-' + m.id, long: true });
    // (lote 462) a armadilha com uma combinação de elementos: o efeito dela sai no lugar da animação comum
    const cb = /^ef_/.test(h.id || '') ? Combos.TODOS.find(q => q.n === h.nome) : null; if (cb && h.mk !== 'nada') EfeitosMestre.lancar(cb.id, x, y, { r: sp.r || 1.2, f: 'circ', semUso: true }, null);
    HabAcao.resolver({ fxFeito: !!cb, de: m.id, hab: Object.assign({ id: 'arm:' + h.id, nome: m.name, grau: 1, texto: String(h.desc || '').split('\n')[0] }, HabAcao.extrasHab(h), cb ? { mk: 'nada' } : null), sp, x: Math.round(x), y: Math.round(y), area, alvos: alvos.map(z => z.id) });
    return true;
  }
  // quem pôs saiu do mapa: a armadilha marcada "some junto" sai também (dentro do mesmo passo)
  Store.aoFechar(tx => {
    if (!isGM()) return;
    const foram = new Set(tx.fwd.filter(op => op.t === 'del' && op.c === 'tokens').map(op => op.id)); if (!foram.size) return;
    for (const t of Store.scene().tokens.slice()) if (armada(t) && t.armd.jt && foram.has(t.armd.de)) Store.del('tokens', t.id);
  });

  /* ---------------- o pedido (de quem usa) ---------------- */
  // chamado por HabAcao.planejar: o mestre põe; o jogador pede (e já sabe se não pode)
  function usar(de, h, sp, x, y) {
    const hab = Object.assign({ id: h.id, nome: String(h.nome || '').replace(/ · .*$/, ''), texto: String(h.desc || '').split('\n')[0] }, h.el ? { el: h.el } : null, h.td ? { td: h.td } : null, h.an ? { an: h.an } : null, h.mk ? { mk: h.mk } : null);
    if (isGM()) return por(de, hab, sp, x, y);
    const tv = trava(de, sp, Store.scene()); if (tv) { toast(tv, { key: 'arm' }); return false; }
    const ok = typeof Nuvem !== 'undefined' && Nuvem.usarHab && Nuvem.usarHab({ t: 'hab', de: de.id, hab: Object.assign({ grau: h.grau || 1 }, hab), x: Math.round(x), y: Math.round(y), alvos: [] });
    toast(ok ? `${hab.nome}: armada. Só você e o mestre veem.` : 'A mesa precisa estar no ar para pôr a armadilha.', { key: 'arm' });
    return !!ok;
  }
  // uma ação do token (a habilidade dela, sem gastar barra)
  function usarAcao(t, y) {
    const h = y.h, hx = { id: 'ac:' + h.id, nome: h.nome, desc: h.desc, sp: h.sp, custo: 0, el: h.el, td: h.td, an: h.an, mk: h.mk, combo: h.combo, cor: h.cor };
    if (h.sp && h.sp.arm) { const tv = trava(t, h.sp, Store.scene()); if (tv && !isGM()) { toast(tv, { key: 'arm' }); return; } }
    if (h.sp && HabAcao.comecar(null, t, { v: 1e9 }, hx, () => {})) return;
    try { if (typeof Chat !== 'undefined' && Chat.sistema) Chat.sistema(`${nomeDe(t)} usa ${h.nome}.`); } catch (e) { /* sem chat */ }
    toast(`${nomeDe(t)} usa ${h.nome}. ${h.desc || ''}`.slice(0, 200), { key: 'arm', long: true });
  }
  const acaoDe = (t, id) => ((t && t.acoes) || []).find(y => 'ac:' + y.h.id === id) || null;
  // os blocos do menu do A: as armadilhas e as habilidades deste token
  function menu(t, fechar) {
    const l = Array.isArray(t.acoes) ? t.acoes : []; if (!l.length || !Hb()) return [];
    const sc = Store.scene(), cor = { armadilha: '#e0695f', habilidade: '#5aa8e6' }, bloco = (tipo, tit) => {
      const x = l.filter(y => Hb().tipoAcao(y.h) === tipo); if (!x.length) return null;
      return h('div', { class: 'atq-sec' }, h('h3', { class: 'atq-tit', text: tit }), h('div', { class: 'atq-armas' }, x.map(y => {
        const tv = tipo === 'armadilha' ? trava(t, y.h.sp, sc) : '';
        return h('button', { type: 'button', class: 'atq-arma atq-acao', 'data-acao': y.h.id, disabled: !!tv && !isGM() ? true : null, onclick: () => { fechar(); usarAcao(t, y); } },
          h('span', { class: 'atq-bola', style: `--ac:${cor[tipo]}`, 'aria-hidden': 'true' }), h('b', { text: y.h.nome }), h('small', { text: tv ? 'já usou neste turno' : String(y.h.desc || '').split('\n')[0].slice(0, 70) }));
      })));
    };
    return [bloco('armadilha', 'Armadilhas'), bloco('habilidade', 'Habilidades')].filter(Boolean);
  }

  /* ---------------- no painel do token (o mestre) ---------------- */
  function secao(t, K) {
    if (!isGM() || !Hb()) return null;
    if (t.prop) return t.armd ? K.sec('s-arm', 'Armadilha', true, K.note(`Posta por ${nomeDe(Store.get('tokens', t.armd.de))}. Dispara com ${t.armd.q === 't' ? 'qualquer um' : 'os inimigos'}.`), armada(t) ? h('div', { class: 'row' }, K.btn('Disparar agora', () => disparar(t.id, null, false), { kind: 'small', id: 'arm-ja' })) : K.note('Já disparou.')) : null;
    const l = Array.isArray(t.acoes) ? t.acoes : [], grava = (n, r) => Store.tx(r, () => Store.upd('tokens', t.id, { acoes: n.length ? Hb().normAcoes(n) : undefined }));
    const bib = (Fichas.bibHabs ? Fichas.bibHabs() : []).filter(b => b.tipo !== 'Passivo' && b.tipo !== 'Inativo' && !(b.sp && b.sp.inv && !b.sp.inv.clone) && !l.some(y => y.h.m === b.id)), mod = Hb().MODELOS.filter(m => m.sp && m.sp.arm);
    const op = b => h('option', { value: b.id, text: b.nome }), arm = bib.filter(b => Hb().tipoAcao(b) === 'armadilha'), out = bib.filter(b => Hb().tipoAcao(b) !== 'armadilha');
    const poe = v => { if (!v) return; const i = /^mod:(\d+)$/.exec(v), b = i ? mod[+i[1]] : bib.find(x => x.id === v); if (!b) return; const c = i ? Hb().norm(JSON.parse(JSON.stringify(b))) : Hb().copia(b); delete c.custo; grava(l.concat([{ g: 0, h: c }]), 'Dar uma ação'); };
    return K.sec('s-acoes', 'Armadilhas e habilidades' + (l.length ? ' (' + l.length + ')' : ''), l.length > 0,
      ...l.map((y, i) => h('div', { class: 'ac-l' }, h('span', { class: 'ac-n' }, h('b', { text: y.h.nome }), h('small', { text: Hb().tipoAcao(y.h) === 'armadilha' ? 'armadilha' : 'habilidade' })), K.btn('Usar', () => usarAcao(Store.get('tokens', t.id) || t, y), { kind: 'small' }), K.btn('×', () => grava(l.filter((z, j) => j !== i), 'Tirar uma ação'), { kind: 'small', title: 'Tirar ' + y.h.nome }))),
      l.length < Hb().LIM_ACOES ? h('select', { class: 'in', id: 'ac-mais', 'aria-label': 'Dar uma armadilha ou habilidade', onchange: e => poe(e.target.value) }, h('option', { value: '', text: '+ Dar armadilha ou habilidade…' }), h('optgroup', { label: 'Modelos prontos' }, ...mod.map((m, i) => h('option', { value: 'mod:' + i, text: m.nome }))), arm.length ? h('optgroup', { label: 'Armadilhas da Oficina' }, ...arm.map(op)) : null, out.length ? h('optgroup', { label: 'Habilidades da Oficina' }, ...out.map(op)) : null) : null,
      K.note('No mapa, selecione o token e aperte A para usar.'));
  }
  return { armada, ve, limpa, por, pisada, depoisDoPasso, disparar, usar, usarAcao, acaoDe, menu, secao, trava };
})();
