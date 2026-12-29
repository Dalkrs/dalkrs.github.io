/* (lote 526) A MÃO DA CARTOMANTE — as cartas que ela tem na mão, no pé da tela, e a tiragem (as que já jogou).
   Vê a mão quem joga com ela, e o mestre (com o token selecionado, ou na vez dele). A mesa vê a carta jogada aparecer grande e
   a tiragem em cima do token (t.ca). As contas são de TC.cartas; o estado fica na ficha (estado.ct) até o fim da luta. */
const MaoCartas = (() => {
  const Ca = () => window.TC && window.TC.cartas, ctx = () => PainelBarras.ctxRec();
  let el = null, ass = '', aberta = true, modo = false, foco = -1;
  const escolha = new Map();      // personagem → [carta, invertida]: qual cópia foi clicada
  function falar(t, titulo, resumo) { try { const T = window.TC && window.TC.ponte; if (T && T.estado && T.estado.mesa && typeof T.publicar === 'function') T.publicar('cena', { kind: 'uso', titulo: String(titulo).slice(0, 120), resumo: String(resumo || '').slice(0, 300), total: null, char: t.char || null, oculto: !!(t.hidden || t.showName === false), dd: [] }); } catch (e) { /* sem a mesa */ } }
  const tem = t => { if (!t || !t.char || !Ca() || !Fichas.cartas) return null; const m = Fichas.cartas(t.char, ctx()); return m && m.pode && (m.eh || m.item) ? m : null; };
  function quem(sc) {
    if (!Ca() || !sc) return null;
    const vez = PainelBarras.daVez(sc);
    if (!isGM()) { const l = PainelBarras.meus(sc).filter(tem); return l.find(t => vez.some(x => x.id === t.id)) || l[0] || null; }
    const sel = selOf('tokens'), a = sel.length === 1 && tem(sel[0]) ? sel[0] : null; return a || vez.find(t => !t.owner && tem(t)) || null;
  }
  function naVez(t) { const sc = Store.scene(), tn = sc.turn; return isGM() || !tn || !tn.on || !inTurn(tn, t.id) || PainelBarras.daVez(sc).some(x => x.id === t.id); }
  // invertida agora? a cópia clicada; sem clique, a primeira da mão. (Fichas.habilidades pergunta, para mudar o efeito)
  function invDe(char, s, id) { const e = escolha.get(char); if (e && e[0] === id && s.m.some(x => x[0] === id && x[1] === e[1])) return !!e[1]; const x = s.m.find(y => y[0] === id); return !!(x && x[1]); }
  function grava(t, s) { modo = false; if (!Fichas.gravarCartas(t.char, s)) { UI.toast('Não deu para gravar: esta ficha não é sua.', { key: 'cartas' }); return; } PainelBarras.render(); render(Store.scene(), true); }
  function lanca(t, id, nome, inv) {
    if (inv != null) escolha.set(t.char, [id, inv ? 1 : 0]);
    if (!PainelBarras.lancarHab(t.id, id)) UI.toast(`${nome}: este personagem precisa da classe Cartomante (com a Mana) na ficha.`, { key: 'cartas' }); setTimeout(() => render(Store.scene(), true), 80);
  }
  // o espaço da mão muda quando a mesa ou a lateral abrem: refaz (com pouco espaço, as cartas se sobrepõem numa linha só)
  let larg = 0; const mede = st => innerWidth <= 760 ? innerWidth - 12 : Math.min(640, st.clientWidth - (parseFloat(getComputedStyle(st).getPropertyValue('--pb-w')) || 0) - 26);
  setTimeout(() => { const st = document.getElementById('stage'); if (st && window.ResizeObserver) new ResizeObserver(() => { if (el && Math.abs(mede(st) - larg) > 4) render(Store.scene(), true); }).observe(st); }, 0);
  const txtCusto = c => (c && c.v ? window.TC.habilidades.custoTxt(c) : '');
  function render(sc, ja) {
    const t = quem(sc), m = t && tem(t), st = document.getElementById('stage');
    if (!t || !m || !st) { if (el) { el.remove(); el = null; ass = ''; } return; }
    const C = Ca(), cx = ctx(), s = m.s, vez = naVez(t), L = Fichas.habilidades(t.char), por = new Map(L.map(h => [h.id, h])), combos = L.filter(h => h.cj && h.tipo !== 'Passivo');
    const na = JSON.stringify([t.id, tokName(t), s, m.item, m.n, vez, aberta, modo, foco, cx.cb, cx.r, larg = mede(st), L.filter(h => h.ct || h.cj).map(h => [h.id, h.nome, h.grau, h.custo, h.ct, h.cj, h.u]), document.body.dataset.pcta]);
    if (!ja && na === ass && el && el.isConnected) return; ass = na;
    const kf = el && el.contains(document.activeElement) ? document.activeElement.getAttribute('data-cta') : null, bar = m.bar || C.PADRAO, pe = C.podeEspecial(m.f, s);
    const bt = (id, cls, on, fn, tit, ...f) => h('button', { type: 'button', class: 'ptt-b ' + cls, 'data-cta': id, disabled: on ? null : true, title: tit || null, onclick: fn }, ...f);
    if (!el || !el.isConnected) { el = h('section', { class: 'cta', 'aria-label': 'Mão de cartas' }); st.appendChild(el); }
    el.classList.toggle('fechada', !aberta); const ap = larg < 470, util = Math.max(226, larg) - 30, cw = ap ? 66 : 88, sob = ap && s.m.length > 1 ? Math.min(6, Math.floor((util - s.m.length * cw) / (s.m.length - 1))) : null; el.classList.toggle('ap', ap);
    const pilha = (n, rot, cv) => h('span', { class: 'cta-pilha', title: rot + ': ' + n }, cv, h('b', { text: String(n) }), h('small', { text: rot })), topo = s.mt[0] && por.get(s.mt[0]);
    const cab = h('div', { class: 'cta-cab' }, h('b', { text: tokName(t) }), pilha(s.mt.length, 'monte', bar.e === 've' && topo ? C.el(topo.ct, { g: topo.grau, px: 24, nome: 'Próxima: ' + topo.nome }) : C.el(null, { verso: true, px: 24 })), pilha(s.ds.length, 'descarte', s.ds.length && por.get(s.ds[s.ds.length - 1]) ? C.el(por.get(s.ds[s.ds.length - 1]).ct, { px: 24 }) : C.el(null, { verso: true, px: 24 })),
      h('div', { class: 'cta-tir', role: 'img', 'aria-label': 'Tiragem: ' + (s.tr.map(i => (por.get(i) || {}).nome).join(', ') || 'vazia') }, h('small', { text: 'Tiragem' }), Array.from({ length: Math.max(3, s.tr.length) }, (_, i) => { const x = por.get(s.tr[i]); return h('span', { class: 'cta-lug' + (x ? '' : ' vazio'), title: x ? x.nome : null }, x ? C.el(x.ct, { g: x.grau, px: ap ? 22 : 28 }) : null); })),
      cx.cb ? h('span', { class: 'cta-jog', title: `Jogou ${s.j} de ${bar.j} neste turno`, text: `Jogou ${s.j}${ap ? '/' : ' de '}${bar.j}` }) : null, bt('abre', 'ptt-x', true, () => { aberta = !aberta; render(Store.scene(), true); }, aberta ? 'Recolher' : 'Abrir', aberta ? '▾' : '▴'));
    const corpo = [];
    if (aberta) {
      const cheia = s.cb && s.j >= bar.j, diz = h('p', { class: 'cta-diz', role: 'status' });
      const conta = i => { const x = s.m[i] && por.get(s.m[i][0]); diz.replaceChildren(...(x ? [h('b', { text: x.ct.inv && s.m[i][1] ? x.nome.replace(/ \(invertida\)$/, '') + ' (invertida)' : x.nome.replace(/ \(invertida\)$/, '') }), ' · ' + C.RAR[x.grau || 0] + (txtCusto(x.custo) ? ' · ' + txtCusto(x.custo) : '') + '. ' + (s.m[i][1] && x.ct.inv.txt ? x.ct.inv.txt : (x.desc0 || x.desc || window.TC.habilidades.resumo(Object.assign({}, x, { graus: null }), 0) || '').slice(0, 220))] : [!m.n ? (isGM() ? 'Ela ainda não tem cartas. Crie e dê em Preparar, Habilidades, aba Cartas.' : 'Você ainda não tem cartas. Peça ao mestre.') : modo ? (bar.e === 'virar' ? 'Clique na carta que vai virar.' : 'Clique na carta que vai trocar.') : !vez ? 'Espere o seu turno para jogar.' : cheia ? 'Já jogou o que podia neste turno.' : !s.m.length ? 'A mão está vazia.' : 'Passe o mouse para ler. Clique para jogar.'])); };
      const mao = h('div', { class: 'cta-mao' }, s.m.map(([id, inv], i) => { const x = por.get(id); if (!x) return null; const nome = x.nome.replace(/ \(invertida\)$/, '').replace(/ · .*$/, ''), ok = vez && (modo ? C.podeEspecial(m.f, s, i).ok : !cheia);
        const b = bt('c' + i, 'cta-c r' + (x.grau || 0) + (modo ? ' troca' : ''), true, () => { if (!ok) { UI.toast(modo ? C.podeEspecial(m.f, s, i).falta : !vez ? 'Espere o seu turno.' : C.trava(m.f, s, id), { key: 'cartas' }); return; }
          if (modo) { const r = C.especial(m.f, s, i, t.char); if (r.ok) { falar(t, `${tokName(t)} ${bar.e === 'virar' ? 'virou uma carta da mão' : 'trocou uma carta da mão'}.`); grava(t, r.s); } return; } lanca(t, id, nome, inv); }, null, C.el(x.ct, { g: x.grau, inv: !!inv, px: ap ? 54 : 74 }), h('span', { class: 'cta-n', text: nome }), inv ? h('em', { text: 'invertida' }) : null, txtCusto(x.custo) ? h('small', { text: txtCusto(x.custo) }) : null);
        b.setAttribute('aria-disabled', String(!ok)); if (sob != null && i) b.style.marginLeft = sob + 'px'; if (ap) b.setAttribute('aria-label', nome + (inv ? ' (invertida)' : '')); b.onmouseenter = b.onfocus = () => { conta(i); }; b.onmouseleave = () => conta(-1); return b; }));
      const acoes = h('div', { class: 'cta-ac' }, ['troca', 'virar'].includes(bar.e) ? bt('esp', 'ptt-esp', vez && (pe.ok || modo), () => { modo = !modo; render(Store.scene(), true); }, pe.falta || C.ESPECIAIS.find(x => x[0] === bar.e)[2], modo ? 'Cancelar' : C.ESPECIAIS.find(x => x[0] === bar.e)[1]) : null,
        !cx.cb || isGM() ? bt('puxa', '', s.mt.length + s.ds.length > 0 && s.m.length < bar.m, () => { const r = C.maisUma(m.f, s, t.char); if (r.n) grava(t, r.s); }, cx.cb ? 'Só o mestre: uma carta a mais' : 'Fora da luta, puxe à vontade', 'Puxar 1') : null,
        !cx.cb ? bt('novo', '', m.n > 0, () => grava(t, C.recomecar(m.f, cx, t.char)), 'Junta tudo e puxa uma mão nova', 'Embaralhar') : null,
        isGM() && !m.item ? h('span', { class: 'cta-dar' }, h('span', { text: 'Dar um baralho:' }), C.PRONTOS.map(([nm, x]) => bt('dar-' + nm, 'ptt-pr', true, () => { const r = Fichas.darBaralho(t.char, nm, x); if (!r) return UI.toast('Não deu para gravar na ficha.', { key: 'cartas' }); UI.toast(`${tokName(t)} ganhou: ${nm}.`, { key: 'cartas', long: true, action: 'Desfazer', run: r.desfazer }); }, C.textoBar(x), nm))) : null);
      corpo.push(mao, diz, acoes); conta(-1);
      const LC = combos.map(q => [q, C.situacao(q.cj, s.tr, m.f)]).filter(([q, z]) => z.bate || isGM() || !C.secreta(q, q.u)).sort((a, b) => b[1].bate - a[1].bate || b[1].tem - a[1].tem);
      if (LC.length) corpo.push(h('div', { class: 'cta-combos' }, LC.map(([q, z]) => bt('k' + q.id, 'cta-k' + (z.bate ? ' bate' : z.tem ? ' quase' : ''), z.bate && vez, () => lanca(t, q.id, q.nome, null), z.bate ? 'Pronta! Clique para usar' : C.travaCombo(q.cj, s, m.f), h('span', { class: 'cta-kl' }, q.cj.l.map((c, i) => { const v = C.el(c, { px: 24, nome: c.n }); if (z.ja[i]) v.classList.add('ja'); return v; })), h('span', { class: 'cta-n', text: q.nome }), txtCusto(q.custo) ? h('small', { text: txtCusto(q.custo) }) : null))));
    }
    el.replaceChildren(cab, ...corpo);
    if (kf) { const n = el.querySelector(`[data-cta="${CSS.escape(kf)}"]`); if (n && !n.disabled) n.focus({ preventScroll: true }); }
  }

  /* a carta jogada aparece grande para a mesa (o token diz qual foi a última: t.ca.i) */
  const vistas = new Map(); let cena = null, rev = null;
  function revela(ca, nome) {
    const st = document.getElementById('stage'); if (!st || document.hidden || !Ca()) return; if (rev) rev.remove();
    rev = h('div', { class: 'cta-rev', role: 'status' }, h('div', { class: 'cta-revc' }, ca.u.l ? ca.u.l.map(x => Ca().el(x, { px: 92 })) : Ca().el(ca.u, { g: ca.u.g, inv: !!ca.u.v, px: 132 })), h('b', { text: ca.u.n + (ca.u.v ? ' (invertida)' : '') }), h('small', { text: nome }));
    st.appendChild(rev); const r0 = rev; try { const S0 = window.TinySom || (window.top && window.top.TinySom); if (S0) S0.tocar(ca.u.l ? 'critico' : 'revela'); } catch (e) { /* sem som */ } setTimeout(() => { r0.remove(); if (rev === r0) rev = null; }, ca.u.l ? 2400 : 1900);
  }
  function vigia() {
    const sc = Store.scene(); if (!sc) return; const nova = sc.id !== cena; cena = sc.id;
    for (const t of sc.tokens) { const i = t.ca && t.ca.i; if (!i || vistas.get(t.id) === i) continue; const primeira = !vistas.has(t.id) && (nova || Date.now() - ini < 4000); vistas.set(t.id, i); if (!primeira && !nova && t.ca.u && (isGM() || !t.hidden)) revela(t.ca, t.showName === false && !isGM() ? '' : tokName(t)); }
  }
  const ini = Date.now(); Store.on('commit', vigia); Store.on('scene', vigia);

  /* em cima do token: a tiragem, pequena (todos veem) */
  function desenhar(c, t, sc, px) {
    const tn = sc.turn, cb = tn && tn.on ? tn.cid || 'cb' : null, l = t.ca && t.ca.l; if (!l || !l.length || (t.ca.cb || null) !== cb || !Ca()) return;
    const s = t.size * sc.cell, a = clamp(s * 0.42, 20 * px, 32 * px), w = a * 48 / 68, tot = l.length * (w + 2 * px), x0 = t.x + s / 2 - tot / 2, y0 = t.y - a - (t.barVis !== 'none' && (t.bars || []).some(b => b.on) ? 30 : 9) * px;
    c.save(); c.imageSmoothingEnabled = a < 68 * px; l.forEach((x, i) => { c.drawImage(Ca().rostoCv(x, x.g, () => Render.request()), x0 + i * (w + 2 * px), y0, w, a); }); c.restore();
  }
  return { render, desenhar, invDe, quem, escolha, vigia };
})();
