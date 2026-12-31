/* (lote 526) A MÃO DA CARTOMANTE — as cartas que ela tem na mão, no pé da tela, e a tiragem (as que já jogou).
   (lote 527) Nada sai sozinho: quem joga puxa a mão, puxa, descarta e embaralha quando quiser, também fora da vez. Passar do limite
   do baralho só pergunta se tem certeza. A janela se arrasta pela barra de cima, e o lugar fica guardado neste aparelho.
   Vê a mão quem joga com ela, e o mestre (com o token selecionado, ou na vez dele). A mesa vê a carta jogada aparecer grande e
   a tiragem em cima do token (t.ca). As contas são de TC.cartas; o estado fica na ficha (estado.ct) até o fim da luta. */
const MaoCartas = (() => {
  const Ca = () => window.TC && window.TC.cartas, ctx = () => PainelBarras.ctxRec();
  let el = null, ass = '', aberta = true, modo = null, sac = null;      // modo: null | 'esp' (o especial do baralho) | 'desc' (descartar) | 'sac' (escolher o sacrifício)
  let menu = false; const leques = new Set();      // (lote 547) os três pontos abertos, e os leques de combinação que a pessoa escondeu
  window.addEventListener('pointerdown', ev => { if (menu && !(ev.target.closest && ev.target.closest('.cta-menu, [data-cta="menu"]'))) { menu = false; setTimeout(refaz, 0); } }, true);
  const escolha = new Map();      // personagem → [carta, invertida, as sacrificadas]: qual cópia foi clicada
  function falar(t, titulo, resumo) { try { const T = window.TC && window.TC.ponte; if (T && T.estado && T.estado.mesa && typeof T.publicar === 'function') T.publicar('cena', { kind: 'uso', titulo: String(titulo).slice(0, 120), resumo: String(resumo || '').slice(0, 300), total: null, char: t.char || null, oculto: !!(t.hidden || t.showName === false), dd: [] }); } catch (e) { /* sem a mesa */ } }
  const tem = t => { if (!t || !t.char || !Ca() || !Fichas.cartas) return null; const m = Fichas.cartas(t.char, ctx()); return m && m.pode && (m.eh || m.item) ? m : null; };
  function quem(sc) {
    if (!Ca() || !sc) return null;
    const vez = PainelBarras.daVez(sc);
    if (!isGM()) { const l = PainelBarras.meus(sc).filter(tem); return l.find(t => vez.some(x => x.id === t.id)) || l[0] || null; }
    const sel = selOf('tokens'), a = sel.length === 1 && tem(sel[0]) ? sel[0] : null; return a || vez.find(t => !t.owner && tem(t)) || null;
  }
  // invertida agora? a cópia clicada; sem clique, a primeira da mão. (Fichas.habilidades pergunta, para mudar o efeito)
  function invDe(char, s, id) { const e = escolha.get(char); if (e && e[0] === id && s.m.some(x => x[0] === id && x[1] === e[1])) return !!e[1]; const x = s.m.find(y => y[0] === id); return !!(x && x[1]); }
  const refaz = () => render(Store.scene(), true), cs = n => n + (n === 1 ? ' carta' : ' cartas');
  function grava(t, s, fica) { if (!fica) modo = null; if (!Fichas.gravarCartas(t.char, s)) { UI.toast('Não deu para gravar: esta ficha não é sua.', { key: 'cartas' }); return false; } PainelBarras.render(); refaz(); return true; }
  // passou do limite: só pergunta
  const certeza = (tit, txt, sim, fn) => (txt ? UI.modal({ title: tit, body: h('p', { style: { fontSize: '17px' }, text: txt }), actions: [{ label: 'Não' }, { label: sim, kind: 'primary', run: fn }] }) : fn());
  const agora = t => tem(Store.get('tokens', t.id));      // a mão de agora (a janela de certeza pode ter ficado aberta)
  function puxar(t, so) { const m0 = tem(t), C = Ca(), n = Math.min(so || 99, C.quantasPuxa(m0.f, m0.s)); if (!n) return UI.toast(`A sua mão está cheia (${(m0.bar || C.PADRAO).m}). Jogue ou descarte uma carta antes de puxar.`, { key: 'cartas' }); certeza('Puxar carta', C.avisoPuxar(m0.f, m0.s, n), 'Puxar', () => { const m = agora(t); if (!m) return; const r = C.puxar(m.f, m.s, n, t.char); if (!r.n) return UI.toast('O monte e o descarte estão vazios.', { key: 'cartas' }); if (grava(t, r.s)) falar(t, `${tokName(t)} puxou ${cs(r.n)}.`); }); }
  // (lote 534) com a mão vazia dá para puxar a mão inteira de novo; no meio da luta, pergunta antes
  function outraMao(t) { const m = tem(t); certeza('Puxar a mão', m.s.cb && m.s.a ? 'Você já puxou a sua mão nesta luta. Puxar outra mão inteira?' : '', 'Puxar', () => puxarMao(t)); }
  function puxarMao(t) { const m = tem(t), r = Ca().puxarMao(m.f, m.s, t.char); if (!r.n) return UI.toast('O deck está vazio. Monte o deck na página Baralho.', { key: 'cartas' }); if (grava(t, r.s)) falar(t, `${tokName(t)} puxou a mão: ${cs(r.n)}.`); }
  function embaralhar(t) {
    const vai = (q, diz) => () => { const m = agora(t); if (m && grava(t, Ca().misturar(m.f, m.s, q, t.char))) falar(t, `${tokName(t)} ${diz}.`); };
    UI.modal({ title: 'Embaralhar o quê?', body: h('p', { text: 'O monte é o que ainda não saiu. Juntando tudo, a mão também volta para o monte, e você puxa outra.' }), actions: [{ label: 'Tudo, e puxar a mão de novo', run: () => { const m = agora(t); if (!m) return; const r = Ca().puxarMao(m.f, Ca().misturar(m.f, m.s, 'tudo', t.char), t.char); if (grava(t, r.s)) falar(t, `${tokName(t)} juntou tudo, embaralhou e puxou a mão: ${cs(r.n)}.`); } }, { label: 'Só o monte', run: vai('monte', 'embaralhou o monte') }, { label: 'O monte e o descarte', kind: 'primary', run: vai('descarte', 'juntou o descarte no monte e embaralhou') }, { label: 'Tudo, com a mão', run: vai('tudo', 'juntou tudo e embaralhou') }] });
  }
  function descartar(t, i, x, nome) {
    const vai = ef => () => { const m = agora(t); if (!m || !m.s.m[i] || m.s.m[i][0] !== x.id) return; const r = Ca().descartar(m.f, m.s, i, ef, t.char), dz = r.dz; if (!grava(t, r.s, true)) return; if (dz && dz.mn) PainelBarras.devolveMana(t.id, dz.mn); falar(t, `${tokName(t)} descartou ${nome}.`, dz ? Ca().textoDz(dz) : ''); if (dz) UI.toast(`${nome}: ${Ca().textoDz(dz)}.`, { key: 'cartas', long: true }); };
    if (!x.ct.dz) return vai(false)(); UI.modal({ title: 'Descartar ' + nome, body: h('p', { style: { fontSize: '17px' }, text: 'Com o efeito: ' + Ca().textoDz(x.ct.dz) + '.' }), actions: [{ label: 'Só abrir espaço', run: vai(false) }, { label: 'Descartar com o efeito', kind: 'primary', run: vai(true) }] });
  }
  function vaiLancar(t, id, nome, inv, l) {
    modo = null; sac = null; if (inv != null) escolha.set(t.char, [id, inv ? 1 : 0, l || []]);
    if (!PainelBarras.lancarHab(t.id, id)) UI.toast(`${nome}: este personagem precisa da classe Cartomante (com a Mana) na ficha.`, { key: 'cartas' }); setTimeout(refaz, 80);
  }
  /* (lote 544) o cemitério: a carta do descarte que volta para a mão, ou para o topo do monte */
  function cemiterio(t) {
    const m = tem(t), C = Ca(); if (!m) return; const por = new Map(Fichas.habilidades(t.char).map(h => [h.id, h])), cabe = C.cabem(m.f, m.s) > 0, vistas0 = new Set(), l = m.s.ds.map((id, i) => [id, i]).reverse().filter(([id]) => por.has(id) && !vistas0.has(id) && vistas0.add(id)), q = id => m.s.ds.filter(x => x === id).length;
    const volta = (id, monte) => { const a = agora(t), i = a ? a.s.ds.lastIndexOf(id) : -1, z = i >= 0 && C.resgatar(a.f, a.s, i, monte), nome = limpo(por.get(id).nome); if (!z) return UI.toast('Não deu: a carta não está mais no descarte, ou a mão encheu.', { key: 'cartas' }); UI.closeModal(); if (grava(t, z)) { UI.toast(monte ? `${nome} voltou para o topo do monte.` : `${nome} voltou para a mão.`, { key: 'cartas' }); falar(t, `${tokName(t)} resgatou uma carta do descarte${monte ? ' para o monte' : ''}.`); } };
    UI.modal({ title: 'Resgatar do descarte', body: h('div', { class: 'ctr' }, cabe ? null : h('p', { style: { fontSize: '17px' }, text: 'A mão está cheia. A carta só pode ir para o topo do monte.' }), l.map(([id]) => { const x = por.get(id), n = limpo(x.nome); return h('div', { class: 'ctr-l' }, C.el(x.ct, { g: x.grau, px: 46 }), h('b', { text: n + (q(id) > 1 ? ' (' + q(id) + ')' : '') }), h('button', { type: 'button', class: 'btn primary', 'data-rg': 'm', disabled: cabe ? null : true, 'aria-label': n + ': para a mão', onclick: () => volta(id, false) }, 'Para a mão'), h('button', { type: 'button', class: 'btn', 'data-rg': 't', 'aria-label': n + ': topo do monte', onclick: () => volta(id, true) }, 'Topo do monte')); })), actions: [{ label: 'Fechar' }] });
  }
  /* (lote 544) equipar uma invocação que segura equipamentos: a carta sai da mão, custa menos e (se a invocação diz) não sacrifica nada */
  const custoEm = (x, sq) => (x.custo && x.custo.v ? Object.assign({}, x.custo, { v: Math.max(0, x.custo.v - sq.d) }) : null);
  const doToken = charId => { const sc = Store.scene(); return sc && sc.tokens.find(t => t.char === charId && !t.inv); };
  function poeEm(t, alvo, id, inv) {
    const m = agora(t), x = m && Fichas.habilidades(t.char).find(y => y.id === id), sq = Fichas.noPosto(Store.get('tokens', alvo), t.char, x); if (!sq || !x || !m.s.m.some(y => y[0] === id)) return false; const c = custoEm(x, sq), nome = limpo(x.nome);
    if (!PainelBarras.temMana(t.id, c)) { UI.toast(`${nome}: falta ${c.b} (custa ${c.v}).`, { key: 'cartas' }); return false; }
    if (!Fichas.equiparEm(alvo, t.char, id)) { UI.toast(`${nome}: a mesa precisa estar no ar para equipar.`, { key: 'cartas' }); return false; }
    PainelBarras.pagar(t.id, c); escolha.set(t.char, [id, inv ? 1 : 0, [], 1]); Fichas.usoHab(t.char, id, false, ctx()); falar(t, `${tokName(t)} equipou ${nome} em ${tokName(Store.get('tokens', alvo))}.`); PainelBarras.render(); setTimeout(refaz, 80); return true;
  }
  const equipsDaMao = t => { const m = tem(t), por = m && new Map(Fichas.habilidades(t.char).map(h => [h.id, h])); return m ? m.s.m.map(([id, inv]) => ({ id, inv, x: por.get(id) })).filter(y => y.x && y.x.ct && y.x.ct.eq) : []; };
  function equipar(t, alvo) {
    const a = Store.get('tokens', alvo), l = equipsDaMao(t).map(y => Object.assign(y, { p: Fichas.noPosto(a, t.char, y.x) })).filter(y => y.p); if (!l.length) return false; const on = new Set(), tot = h('p', { class: 'ctr-tot', role: 'status' }), serve = y => y.p.ss || !y.x.ct.sc, soma = () => { const v = [...on].reduce((s, i) => s + ((custoEm(l[i].x, l[i].p) || {}).v || 0), 0); tot.textContent = on.size ? `${cs(on.size)}: ${v ? v + ' de Mana' : 'sem custo'}.` : 'Escolha uma ou mais cartas.'; };
    const lin = l.map((y, i) => { const c = custoEm(y.x, y.p), b = h('button', { type: 'button', class: 'ctr-l esc', 'data-eqm': i, 'aria-pressed': 'false', disabled: serve(y) ? null : true, onclick: () => { if (on.has(i)) on.delete(i); else on.add(i); b.setAttribute('aria-pressed', String(on.has(i))); soma(); } }, Ca().el(y.x.ct, { g: y.x.grau, px: 46 }), h('span', { class: 'ctr-t' }, h('b', { text: limpo(y.x.nome) }), h('small', { text: (c && c.v ? 'Custa ' + c.v + ' de ' + c.b : 'Não custa nada') + (y.x.ct.sc ? (y.p.ss ? ', sem sacrificar carta' : '. Ela sacrifica carta: jogue pela mão') : '') + '. ' + Ca().textoEq(y.x.ct.eq) + '.' }))); return b; });
    soma(); UI.modal({ title: `Equipar ${tokName(a)}?`, body: h('div', { class: 'ctr' }, lin, tot), actions: [{ label: 'Agora não' }, { label: 'Equipar', kind: 'primary', run: () => { if (!on.size) return false; for (const i of [...on].sort((p, q) => p - q)) poeEm(t, alvo, l[i].id, l[i].inv); } }] }); return true;
  }
  // a invocação acabou de chegar: pergunta, a quem joga com ela, o que ela segura. Com outra janela aberta, espera
  const chegaram = new Map(); let cenaEq = null;
  function novoSegurador() {
    const sc = Store.scene(); if (!sc || !Ca()) return; const nova = sc.id !== cenaEq, eu = Fichas.eu && Fichas.eu(); cenaEq = sc.id;
    for (const a of sc.tokens) { if (!a.inv || !a.inv.pc || !a.inv.h || chegaram.has(a.id)) continue; const l = Fichas.get(a.inv.pc); if (!l) continue; chegaram.set(a.id, 1); if (nova || !(l.dono_id ? l.dono_id === eu : isGM())) continue;
      const t0 = Date.now(), v = () => { if (Store.S.current !== sc.id || !Store.get('tokens', a.id) || Date.now() - t0 > 20000) return; if (UI.modalOpen() || (HabAcao.ocupada && HabAcao.ocupada())) return setTimeout(v, 500); const t = doToken(a.inv.pc); if (t && tem(t)) equipar(t, a.id); }; setTimeout(v, 900); }
  }
  Store.on('commit', novoSegurador); Store.on('scene', novoSegurador);
  // jogar a carta: o limite avisa, a que sacrifica pede qual vai, e só então ela sai
  function lanca(t, id, nome, inv, x, ja) {
    // (lote 544) há quem segure equipamentos: em quem vai?
    if (!ja && inv != null && x && x.ct.eq) { const l = Fichas.seguradores(t.char, x).filter(a => !x.ct.sc || Fichas.noPosto(a, t.char, x).ss); if (l.length) return UI.modal({ title: nome + ': em quem?', body: h('p', { style: { fontSize: '17px' }, text: Ca().textoEq(x.ct.eq) + '.' }), actions: [{ label: 'Cancelar' }, { label: 'Outra pessoa', run: () => { setTimeout(() => lanca(t, id, nome, inv, x, true), 0); } }].concat(l.slice(0, 3).map(a => { const c = custoEm(x, Fichas.noPosto(a, t.char, x)); return { label: tokName(a) + (c && c.v ? ` (${c.v} de ${c.b})` : ' (de graça)'), kind: 'primary', run: () => { setTimeout(() => certeza(nome, Ca().avisoJogar(tem(t).f, tem(t).s), 'Equipar', () => poeEm(t, a.id, id, inv)), 0); } }; })) }); }
    const m = tem(t), C = Ca(), tr = inv != null ? C.trava(m.f, m.s, id) : ''; if (tr) return UI.toast(tr, { key: 'cartas' });
    certeza(nome, inv != null ? C.avisoJogar(m.f, m.s) : '', 'Lançar', () => {
      const n = inv != null && x && x.ct.sc && !C.ganhos(m.f, m.s, x, { inv: m.inv }).ns ? x.ct.sc : 0, resta = m.s.m.length - 1; if (!n) return vaiLancar(t, id, nome, inv);
      if (resta < n) return certeza(nome, `Ela sacrifica ${cs(n)} da mão, e você ${resta ? 'só tem mais ' + cs(resta) : 'não tem outra'}. Lançar mesmo assim?`, 'Lançar', () => vaiLancar(t, id, nome, inv, m.s.m.filter(y => y[0] !== id || !!y[1] !== !!inv)));
      modo = 'sac'; sac = { id, nome, inv, n, i: m.s.m.findIndex(y => y[0] === id && !!y[1] === !!inv), l: [] }; refaz();
    });
  }
  // (lote 547) todas as combinações, com o que já saiu
  function verCombos(t, LC, s, m) { const C = Ca(); UI.modal({ title: 'Combinações', body: h('div', { class: 'ctr' }, LC.map(([q, z]) => h('div', { class: 'ctr-l' }, h('span', { class: 'cta-kl' }, q.cj.l.map((c, i) => { const v = C.el(c, { px: 34, nome: c.n }); if (z.ja[i]) v.classList.add('ja'); return v; })), h('span', { class: 'ctr-t' }, h('b', { text: q.nome }), h('small', { text: (z.bate ? 'Pronta!' : C.travaCombo(q.cj, s, m.f)) + (txtCusto(q.custo) ? ' Custa ' + txtCusto(q.custo) + '.' : '') })), z.bate ? h('button', { type: 'button', class: 'btn primary', onclick: () => { UI.closeModal(); setTimeout(() => lanca(t, q.id, q.nome, null), 0); } }, 'Usar') : null))), actions: [{ label: 'Fechar' }] }); }
  /* o lugar da janela: o meio dela (0 a 1) e a distância do pé, guardados neste aparelho */
  const KL = 'tinycats:cenas:mao-cartas'; let lugar = (() => { try { const v = JSON.parse(localStorage.getItem(KL)); return v && Number.isFinite(v.x) && Number.isFinite(v.y) ? v : null; } catch (e) { return null; } })();
  // com o botão do mouse apertado em cima dela, nada se refaz nem sai do lugar (senão o clique se perde)
  let aperta = false, pend = false; for (const n of ['pointerup', 'pointercancel']) window.addEventListener(n, () => { if (!aperta) return; aperta = false; setTimeout(() => { if (pend) { pend = false; refaz(); } }, 0); }, true);
  function assenta() { const st = el && el.parentElement; if (!st) return; const W = st.clientWidth, H = st.clientHeight, w = el.offsetWidth, q = lugar || { x: (W - doPainel(st)) / 2 / W, y: 108 / Math.max(1, H) }; el.style.left = Math.round(clamp(q.x * W - w / 2, 6, Math.max(6, W - w - 6))) + 'px'; el.style.bottom = Math.round(clamp(q.y * H, 6, Math.max(6, H - el.offsetHeight - 6))) + 'px'; }
  function pega(ev) {
    if (ev.button || ev.target.closest('button') || !el) return; ev.preventDefault(); const st = el.parentElement, x0 = ev.clientX, y0 = ev.clientY, l0 = el.offsetLeft, b0 = st.clientHeight - el.offsetTop - el.offsetHeight, cab = ev.currentTarget; let foi = false; try { cab.setPointerCapture(ev.pointerId); } catch (e) { /* sem captura */ }
    const anda = e => { if (!foi && Math.hypot(e.clientX - x0, e.clientY - y0) < 4) return; foi = true; lugar = { x: (l0 + e.clientX - x0 + el.offsetWidth / 2) / st.clientWidth, y: (b0 - (e.clientY - y0)) / st.clientHeight }; assenta(); };
    const solta = () => { cab.removeEventListener('pointermove', anda); cab.removeEventListener('pointerup', solta); cab.removeEventListener('pointercancel', solta); if (foi) { lugar = { x: (el.offsetLeft + el.offsetWidth / 2) / st.clientWidth, y: (st.clientHeight - el.offsetTop - el.offsetHeight) / st.clientHeight }; try { localStorage.setItem(KL, JSON.stringify(lugar)); } catch (e) { /* sem guardar */ } setTimeout(refaz, 0); } };
    cab.addEventListener('pointermove', anda); cab.addEventListener('pointerup', solta); cab.addEventListener('pointercancel', solta);
  }
  // o espaço da mão muda quando a mesa ou a lateral abrem: refaz
  let larg = 0; const doPainel = st => (innerWidth <= 760 ? 0 : parseFloat(getComputedStyle(st).getPropertyValue('--pb-w')) || 0);      // sem lugar escolhido, ela não cobre o painel das barras
  const mede = st => Math.min(520, st.clientWidth - 12, lugar ? 9e3 : Math.max(330, st.clientWidth - doPainel(st) - 20));
  setTimeout(() => { const st = document.getElementById('stage'); if (st && window.ResizeObserver) new ResizeObserver(() => { if (!el) return; if (aperta) { pend = true; return; } if (Math.abs(mede(st) - larg) > 4) refaz(); else assenta(); }).observe(st); }, 0);
  const txtCusto = c => (c && c.v ? window.TC.habilidades.custoTxt(c) : ''), limpo = n => n.replace(/ \(invertida\)$/, '').replace(/ · .*$/, '');
  function render(sc, ja) {
    if (aperta && el && el.isConnected) { pend = true; return; }
    const t = quem(sc), m = t && tem(t), st = document.getElementById('stage');
    if (!t || !m || !st) { if (el) { el.remove(); el = null; ass = ''; } return; }
    const C = Ca(), cx = ctx(), s = m.s, L = Fichas.habilidades(t.char), por = new Map(L.map(h => [h.id, h])), combos = L.filter(h => h.cj && h.tipo !== 'Passivo');
    const na = JSON.stringify([t.id, tokName(t), s, m.item, m.n, m.inv, aberta, modo, sac, menu, leques.size, Fichas.armasDe(t), cx.cb, cx.r, Fichas.quantasEq(), Fichas.seguradores(t.char).map(a => a.id + tokName(a)).join(), larg = mede(st), L.filter(h => h.ct || h.cj).map(h => [h.id, h.nome, h.grau, h.custo, h.ct, h.cj, h.u])]);
    if (!ja && na === ass && el && el.isConnected) return; ass = na;
    if (modo === 'sac' && (!sac || !s.m[sac.i] || s.m[sac.i][0] !== sac.id)) { modo = null; sac = null; }
    const kf = el && el.contains(document.activeElement) ? document.activeElement.getAttribute('data-cta') : null, bar = m.bar || C.PADRAO, pe = C.podeEspecial(m.f, s), espera = !s.a && !s.m.length, falta = C.faltaPuxar(m.f, s), traz = C.quantasPuxa(m.f, s);
    const bt = (id, cls, on, fn, tit, ...f) => h('button', { type: 'button', class: 'cta-b ' + cls, 'data-cta': id, disabled: on ? null : true, title: tit || null, onclick: fn }, ...f);
    if (!el || !el.isConnected) { el = h('section', { class: 'cta', 'aria-label': 'Mão de cartas' }); el.addEventListener('pointerdown', () => { aperta = true; }, true); st.appendChild(el); }
    const ap = larg < 470; el.classList.toggle('fechada', !aberta); el.classList.toggle('ap', ap); el.style.maxWidth = larg + 'px'; el.style.width = aberta ? larg + 'px' : '';      // (largura fixa: o texto que muda não mexe a janela debaixo do cursor)
    const conta2 = (rot, a, b) => h('span', { class: 'cta-ct' + (a > b ? ' passou' : ''), title: `${rot} ${a} de ${b} nesta rodada` }, h('small', { text: rot }), h('b', { text: a + '/' + b }));
    const cab = h('div', { class: 'cta-cab', title: 'Arraste para mudar de lugar', onpointerdown: pega }, h('i', { class: 'cta-pega', 'aria-hidden': 'true' }), h('b', { class: 'cta-nome', text: tokName(t) }), !aberta ? h('span', { class: 'cta-ct' }, h('small', { text: 'na mão' }), h('b', { text: String(s.m.length) })) : null, cx.cb ? conta2('Jogou', s.j, bar.j) : null,
      aberta ? bt('menu', 'cta-x' + (menu ? ' on' : ''), true, () => { menu = !menu; refaz(); }, 'Mais opções', '⋯') : null,
      bt('abre', 'cta-x', true, () => { aberta = !aberta; refaz(); }, aberta ? 'Recolher' : 'Abrir', aberta ? '▾' : '▴'));
    const corpo = [];
    if (aberta) {
      const diz = h('p', { class: 'cta-diz', role: 'status' }), W = ap ? 54 : 66, vazia = !s.m.length, n = s.m.length;
      const pede = !m.n ? (isGM() ? 'Ela ainda não tem cartas. Crie e dê em Preparar, Habilidades, aba Cartas.' : 'Você ainda não tem cartas. Peça ao mestre.') : modo === 'sac' ? `${sac.nome}: escolha ${sac.n - sac.l.length === 1 ? 'a carta que vai ser sacrificada' : 'mais ' + cs(sac.n - sac.l.length) + ' para sacrificar'}.` : modo === 'desc' ? 'Clique na carta que você quer descartar.' : modo === 'esp' ? (bar.e === 'virar' ? 'Clique na carta que vai virar.' : 'Clique na carta que vai trocar.') : '';
      /* (lote 547) o que a carta faz aparece num balão em cima do painel, só com o mouse nela; o aviso do modo fica até acabar */
      const conta = i => {
        const x = s.m[i] && por.get(s.m[i][0]); cima.classList.toggle('lendo', !!(x || pede)); diz.hidden = !(x || pede);
        if (!x || modo) { diz.replaceChildren(pede, x ? h('span', { class: 'cta-se', text: limpo(x.nome) + (modo === 'desc' && x.ct.dz ? ': se for descartada, ' + C.textoDz(x.ct.dz) : '') }) : ''); diz.classList.toggle('pede', !!pede); return; } diz.classList.remove('pede'); const inv = s.m[i][1] && x.ct.inv, gan = C.ganhos(m.f, s, x, { inv: m.inv });
        const txt = inv && x.ct.inv.ef && x.ct.inv.ef.desc ? x.ct.inv.ef.desc : inv && x.ct.inv.txt ? x.ct.inv.txt : (x.desc0 || x.desc || window.TC.habilidades.resumo(Object.assign({}, x, { graus: null }), 0) || '');
        diz.replaceChildren(h('b', { text: limpo(x.nome) + (inv ? ' (invertida)' : '') }), h('small', { text: ' ' + C.RAR[x.grau || 0] + ', ' + C.naipe(x.ct.np)[1] + (x.ct.tp ? ', ' + C.nomeTipo(x.ct.tp).toLowerCase() : '') + (txtCusto(x.custo) ? ', ' + txtCusto(x.custo) : '') }), h('br'), txt.slice(0, 230), ...(x.ct.se || []).map((y, k) => h('span', { class: 'cta-se' + (gan.on.includes(k) ? ' vale' : ''), text: (gan.on.includes(k) ? 'Vale agora. ' : '') + C.textoSe(y) })), ...C.regras(Object.assign({}, x.ct, { se: null, px: 0 })).map(r => h('span', { class: 'cta-se', text: r })));
      };
      // as combinações: a pronta e a que falta uma só abrem o leque; as outras ficam nos três pontos
      const LC = combos.map(q => [q, C.situacao(q.cj, s.tr, m.f)]).filter(([q, z]) => z.bate || isGM() || !C.secreta(q, q.u)).sort((a, b) => b[1].bate - a[1].bate || b[1].tem - a[1].tem), chL = ([q, z]) => t.id + q.id + s.tr.length + z.bate;
      const perto = modo ? [] : LC.filter(([q, z]) => z.bate || (z.tem && z.tem === q.cj.l.length - 1)).filter(y => !leques.has(chL(y))).slice(0, 2), serveNa = (c, id) => C.situacao({ l: [c, c] }, [id], m.f).tem > 0, falta1 = new Set();
      const leque = perto.map(([q, z]) => {
        const N = q.cj.l.length, k0 = z.ja.indexOf(false), na = k0 >= 0 ? s.m.findIndex(y => serveNa(q.cj.l[k0], y[0])) : -1; if (na >= 0) falta1.add(na);
        const cartas = h('span', { class: 'cta-lq', style: { height: '66px', width: 40 + (N - 1) * 30 + 'px' } }, q.cj.l.map((c, i) => { const v = C.el(c, { px: 40, nome: c.n }), g = i - (N - 1) / 2; v.classList.add(z.ja[i] ? 'ja' : 'fa'); v.style.left = i * 30 + 'px'; v.style.top = 4 + g * g * 2.5 + 'px'; v.style.transform = `rotate(${g * 9}deg)`; return v; }));
        const txt = h('span', { class: 'cta-lt' }, h('b', { text: q.nome }), h('small', { text: z.bate ? 'Pronta! Clique para usar' + (txtCusto(q.custo) ? ' (' + txtCusto(q.custo) + ')' : '') : 'Falta ' + q.cj.l[k0].n + (na >= 0 ? ', e está na sua mão' : '') }));
        return h('div', { class: 'cta-lc' + (z.bate ? ' bate' : '') }, z.bate ? bt('k' + q.id, 'cta-k bate', true, () => lanca(t, q.id, q.nome, null), 'Pronta! Clique para usar', cartas, txt) : h('div', { class: 'cta-k quase' }, cartas, txt), h('button', { type: 'button', class: 'cta-fx', 'data-cta': 'fx' + q.id, 'aria-label': 'Esconder ' + q.nome, title: 'Esconder', onclick: () => { leques.add(chL([q, z])); refaz(); } }, '×')); });
      const cima = h('div', { class: 'cta-cima' }, leque.length ? h('div', { class: 'cta-leque' }, leque) : null, m.n ? diz : null);
      // a carta se arrasta até o descarte
      const arrasta = (b, i, x, nome) => { b.onpointerdown = ev => {
        if (ev.button || modo) return; const x0 = ev.clientX, y0 = ev.clientY; let foi = false; const alvo = e => { const r = el.querySelector('.cta-pilha.ds').getBoundingClientRect(); return e.clientX > r.left - 14 && e.clientX < r.right + 14 && e.clientY > r.top - 14 && e.clientY < r.bottom + 14; };
        const anda = e => { if (!foi) { if (Math.hypot(e.clientX - x0, e.clientY - y0) < 7) return; foi = true; b.classList.add('arr'); try { b.setPointerCapture(ev.pointerId); } catch (er) { /* sem captura */ } conta(-1); } b.style.translate = (e.clientX - x0) + 'px ' + (e.clientY - y0) + 'px'; el.querySelector('.cta-pilha.ds').classList.toggle('alvo', alvo(e)); };
        const solta = e => { window.removeEventListener('pointermove', anda); window.removeEventListener('pointerup', solta); window.removeEventListener('pointercancel', solta); if (!foi) return; b.classList.remove('arr'); b.style.translate = ''; el.querySelector('.cta-pilha.ds').classList.remove('alvo'); b.dataset.foi = '1'; setTimeout(() => { delete b.dataset.foi; }, 60); if (e.type === 'pointerup' && alvo(e)) setTimeout(() => descartar(t, i, x, nome), 0); };
        window.addEventListener('pointermove', anda); window.addEventListener('pointerup', solta); window.addEventListener('pointercancel', solta); }; };
      const util = larg - 24 - 2 * (ap ? 56 : 76) - 20, passo = n > 1 ? Math.min(W + 8, Math.floor((util - W) / (n - 1))) : W, temPilha = s.mt.length + s.ds.length > 0;
      const mao = h('div', { class: 'cta-mao' }, !m.n ? h('p', { class: 'cta-nada', text: pede }) : espera ? h('div', { class: 'cta-esp' }, bt('mao', 'forte', true, () => puxarMao(t), `O seu baralho começa com ${cs(bar.i)}`, `Puxar a mão (${bar.i})`)) : vazia ? h('div', { class: 'cta-esp' }, bt('mao2', 'forte', temPilha, () => outraMao(t), `O seu baralho começa com ${cs(bar.i)}`, `Puxar a mão (${bar.i})`)) : s.m.map(([id, inv], i) => {
        const x = por.get(id); if (!x) return null; const nome = limpo(x.nome), marc = modo === 'sac' && (sac.i === i ? 'joga' : sac.l.includes(i) ? 'vai' : ''), nao = !modo && C.trava(m.f, s, id), vale = !modo && (falta1.has(i) || C.ganhos(m.f, s, x, { inv: m.inv }).on.length);
        const b = h('button', { type: 'button', class: 'cta-c' + (modo ? ' m-' + modo : '') + (marc ? ' ' + marc : '') + (nao ? ' nao' : '') + (vale ? ' vale' : ''), style: { width: W + 'px' }, 'data-cta': 'c' + i, 'aria-label': nome + (inv ? ' (invertida)' : '') + (txtCusto(x.custo) ? ', custa ' + txtCusto(x.custo) : ''), onclick: () => {
          if (b.dataset.foi) return;
          if (modo === 'desc') return descartar(t, i, x, nome);
          if (modo === 'esp') { const p = C.podeEspecial(m.f, s, i); if (!p.ok) return UI.toast(p.falta, { key: 'cartas' }); return certeza(C.ESPECIAIS.find(y => y[0] === bar.e)[1], p.aviso, 'Usar', () => { const a = agora(t), r = a && C.especial(a.f, a.s, i, t.char); if (r && r.ok && grava(t, r.s)) falar(t, `${tokName(t)} ${bar.e === 'virar' ? 'virou uma carta da mão' : 'trocou uma carta da mão'}.`); }); }
          if (modo === 'sac') { if (i === sac.i) return; const k = sac.l.indexOf(i); if (k >= 0) sac.l.splice(k, 1); else sac.l.push(i); if (sac.l.length >= sac.n) return vaiLancar(t, sac.id, sac.nome, sac.inv, sac.l.map(j => s.m[j].slice())); return refaz(); }
          lanca(t, id, nome, inv, x); } }, C.el(x.ct, { g: x.grau, inv: !!inv, px: W, custo: x.custo }));
        if (i) b.style.marginLeft = (passo - W) + 'px'; b.onmouseenter = () => conta(i); b.onfocus = () => { if (b.matches(':focus-visible')) conta(i); }; b.onmouseleave = b.onblur = () => conta(-1); arrasta(b, i, x, nome); return b; }));
      /* as pilhas são os botões: o monte puxa uma por clique (o número amarelo: quantas ainda dá para puxar na rodada), e o descarte resgata */
      const topo = s.mt[0] && por.get(s.mt[0]), ult = s.ds.length && por.get(s.ds[s.ds.length - 1]), pw = ap ? 40 : 50, deve = cx.cb && !espera ? Math.min(falta, C.cabem(m.f, s)) : 0, cheia = !espera && !C.cabem(m.f, s), vaga = () => h('span', { class: 'cta-vaga', style: { width: pw + 'px' } });
      const pilha = (k, cls, rot, cv, on, fn, tit, num) => h('div', { class: 'cta-pilha ' + cls }, h('button', { type: 'button', class: 'cta-pb', 'data-cta': k, title: tit, 'aria-label': tit, disabled: on ? null : true, onclick: fn }, cv, num ? h('b', { class: 'cta-num', text: String(num) }) : null), h('small', { text: rot }));
      const monte = pilha('monte', 'mt' + (deve ? ' deve' : ''), deve ? 'Puxar' : cheia ? 'Mão cheia' : 'Monte ' + s.mt.length, bar.e === 've' && topo ? C.el(topo.ct, { g: topo.grau, px: pw, nome: 'Próxima: ' + topo.nome }) : s.mt.length ? C.el(null, { verso: true, px: pw }) : vaga(), !modo && m.n && temPilha, () => (espera ? puxarMao(t) : puxar(t, 1)), espera ? 'Puxar a mão' : cheia ? `A mão está cheia (${bar.m}). Monte com ${cs(s.mt.length)}` : `Puxar uma carta. Monte com ${cs(s.mt.length)}` + (deve ? `. Nesta rodada, ainda ${deve}` : ''), deve);
      corpo.push(cima, h('div', { class: 'cta-mesa' }, monte, mao, pilha('ds', 'ds', 'Descarte ' + s.ds.length, ult ? C.el(ult.ct, { g: ult.grau, px: pw, nome: 'A última descartada: ' + ult.nome }) : vaga(), s.ds.length && !modo, () => cemiterio(t), s.ds.length ? 'Resgatar uma carta do descarte' : 'Descarte vazio. Arraste uma carta até aqui para descartar')));
      // embaixo, só o que serve agora
      const armas = modo ? [] : Fichas.armasDe(t).slice(0, 4), linha = (modo ? [bt('sai', 'forte', true, () => { modo = null; sac = null; refaz(); }, null, modo === 'desc' ? 'Pronto' : 'Cancelar')] : [
        ...Fichas.seguradores(t.char).slice(0, 2).map(a => (equipsDaMao(t).some(y => Fichas.noPosto(a, t.char, y.x)) ? bt('eqm-' + a.id, '', true, () => equipar(t, a.id), 'Dar equipamentos da sua mão', 'Equipar ' + tokName(a)) : null)),
        ...armas.map(a => bt('arma-' + a.k + '-' + a.i, 'arma', true, () => Fichas.usarArma(a.tok, a.k, a.i), a.d || null, a.v ? C.el(a.v, { g: a.v.g, px: 18 }) : null, a.n + (a.em ? ' (' + a.em + ')' : ''))),
        isGM() && !m.item ? h('span', { class: 'cta-dar' }, h('span', { text: 'Dar um baralho:' }), C.PRONTOS.map(([nm, x]) => bt('dar-' + nm, '', true, () => { const r = Fichas.darBaralho(t.char, nm, x); if (!r) return UI.toast('Não deu para gravar na ficha.', { key: 'cartas' }); UI.toast(`${tokName(t)} ganhou: ${nm}.`, { key: 'cartas', long: true, action: 'Desfazer', run: r.desfazer }); }, C.textoBar(x), nm))) : null]).filter(Boolean);
      const gd = s.g.map(([id], i) => { const x = por.get(id); return x ? h('button', { type: 'button', class: 'cta-pb', 'data-cta': 'pg' + i, title: 'Pegar de volta: ' + x.nome, 'aria-label': 'Pegar de volta: ' + x.nome, onclick: () => (C.cabem(m.f, s) ? grava(t, C.pegarGuardada(s, i)) : UI.toast(`A sua mão está cheia (${bar.m}).`, { key: 'cartas' })) }, C.el(x.ct, { g: x.grau, px: 26 })) : null; }).filter(Boolean);
      if (linha.length || gd.length) corpo.push(h('div', { class: 'cta-ac' }, ...linha, gd.length ? h('span', { class: 'cta-tir' }, h('small', { text: 'Guardada' }), ...gd) : null));
      // os três pontos: o que se usa pouco
      if (menu) { const vai = fn => () => { menu = false; refaz(); fn(); }, it = (id, on, fn, txt, tit) => bt(id, 'cta-mi', on, vai(fn), tit, txt), eqs = Fichas.quantasEq(), esp = ['troca', 'virar'].includes(bar.e) && C.ESPECIAIS.find(x => x[0] === bar.e);
        corpo.push(h('div', { class: 'cta-menu', role: 'group', 'aria-label': 'Mais opções das cartas' }, esp ? it('esp', pe.ok, () => { modo = 'esp'; refaz(); }, esp[1], pe.falta || esp[2]) : null, it('desc', n > 0, () => { modo = 'desc'; refaz(); }, 'Descartar uma carta', 'Ou arraste a carta até o descarte'), ...s.m.map(([id], i) => { const x = por.get(id); return x && x.ct.gu ? it('gu' + i, true, () => grava(t, C.guardar(m.f, s, i)), 'Guardar ' + limpo(x.nome), 'Fica fora da mão até a rodada seguinte') : null; }), eqs ? it('equip', true, () => Fichas.janelaEq(), `Equipadas (${eqs})`) : null, LC.length ? it('combos', true, () => verCombos(t, LC, s, m), `Combinações (${LC.length})`) : null, m.n ? it('mist', temPilha || n > 0, () => embaralhar(t), 'Embaralhar') : null)); }
      conta(-1);
    }
    el.replaceChildren(cab, ...corpo); assenta(); el.classList.toggle('baixo', el.offsetTop < 170);
    if (kf) { const n = el.querySelector(`[data-cta="${CSS.escape(kf)}"]`); if (n && !n.disabled) n.focus({ preventScroll: true }); }
  }

  /* (lote 528: só a lendária e a combinação; as outras têm o efeito no mapa, CartaFx) a carta jogada aparece grande para a mesa (o token diz qual foi a última: t.ca.i) */
  const vistas = new Map(), chegou = new Map(); let cena = null, rev = null;
  function revela(ca, nome) {
    const st = document.getElementById('stage'); if (!st || document.hidden || !Ca()) return; if (rev) rev.remove();
    rev = h('div', { class: 'cta-rev', role: 'status' }, h('div', { class: 'cta-revc' }, ca.u.l ? ca.u.l.map(x => Ca().el(x, { px: 92 })) : Ca().el(ca.u, { g: ca.u.g, inv: !!ca.u.v, px: 132 })), h('b', { text: ca.u.n + (ca.u.v ? ' (invertida)' : '') }), h('small', { text: nome }));
    st.appendChild(rev); const r0 = rev; setTimeout(() => { r0.remove(); if (rev === r0) rev = null; }, ca.u.l ? 2400 : 1900);
  }
  function mostra(t, ca) { CartaFx.abre(t, ca); if (ca.u.l || ca.u.g >= 3) revela(ca, t.showName === false && !isGM() ? '' : tokName(t)); }
  /* (lote 540) já viu esta jogada neste token? Guarda as últimas, não só a última: quem joga vê a carta na hora, e a cena ainda traz a
     anterior até o mestre responder (ela aparecia de novo antes da nova) */
  function viu(id, i) { let l = vistas.get(id); if (!l) vistas.set(id, l = []); if (l.includes(i)) return true; l.push(i); if (l.length > 40) l.shift(); return false; }
  function jogou(t, ca) { if (!ca || !ca.i || !ca.u || viu(t.id, ca.i)) return; mostra(t, ca); }
  function vigia() {
    const sc = Store.scene(); if (!sc) return; const nova = sc.id !== cena; cena = sc.id;
    for (const t of sc.tokens) { const i = (t.ca && t.ca.i) || '', agora = Date.now(); if (!vistas.has(t.id)) chegou.set(t.id, agora); const primeira = agora - (chegou.get(t.id) || 0) < 3000; if (viu(t.id, i)) continue;      // (lote 530) o token que acabou de chegar (puxado, de outra cena) traz a última carta dele, na hora ou logo depois (a ficha a põe nele): já foi vista
      if (i && !primeira && !nova && t.ca.u && (isGM() || !t.hidden)) mostra(t, t.ca); }
  }
  let luta = '';
  // (lote 527) mudou a rodada ou a luta: o equipamento que uma carta deu pode ter acabado
  const passou = () => { const c = ctx(), k = c.cb + '|' + c.r; if (k === luta || !Store.scene()) return; luta = k; if (isGM() && Fichas.vencerCartas) setTimeout(() => { try { Fichas.vencerCartas(); } catch (e) { console.error(e); } }, 60); };
  Store.on('commit', passou); Store.on('scene', passou); Store.on('commit', vigia); Store.on('scene', vigia);

  /* em cima do token: a tiragem e as cartas equipadas, pequenas (todos veem) */
  function desenhar(c, t, sc, px) {
    if (!Ca()) return; const tn = sc.turn, cb = tn && tn.on ? tn.cid || 'cb' : null, l = t.ca && t.ca.l && (t.ca.cb || null) === cb ? t.ca.l : [], eq = (t.eqc || []).filter(q => q && q.v).map(q => q.v).concat(t.eqv || []).slice(-6); if (!l.length && !eq.length) return;
    const s = t.size * sc.cell, a = clamp(s * 0.42, 20 * px, 32 * px), w = a * 48 / 68, y0 = t.y - a - (t.barVis !== 'none' && (t.bars || []).some(b => b.on) ? 30 : 9) * px;
    const fila = (L, y, ouro) => { const x0 = t.x + s / 2 - L.length * (w + 2 * px) / 2; L.forEach((x, i) => { const X = x0 + i * (w + 2 * px); if (ouro) { c.fillStyle = '#ffd85a'; c.fillRect(X - 2 * px, y - 2 * px, w + 4 * px, a + 4 * px); } c.drawImage(Ca().rostoCv(x, x.g, () => Render.request()), X, y, w, a); }); };
    c.save(); c.imageSmoothingEnabled = a < 68 * px; fila(l, y0); fila(eq, l.length ? y0 - a - 6 * px : y0, true); c.restore();      // (lote 547) com a borda dourada, o que ele está usando
  }
  return { equipar, cemiterio, jogou, render, desenhar, invDe, quem, escolha, vigia };
})();
