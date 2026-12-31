/* (lote 542) A DANÇA DA KARÊ'MÃ — ela desenha o caminho no mapa, e a forma dele é o golpe (as contas são de TC.vento).
   Quem tem a classe Karê'mã (jogador ou NPC) vê a tira no pé da tela: "Desenhar o caminho", arrasta a partir do token e solta. O
   desenho já diz a forma e quem ela pega; "Dançar" confirma. A forma sozinha tem um efeito simples; a habilidade que pede aquela
   forma (h.kv) acende e pode sair no lugar. O golpe segue o caminho de qualquer habilidade: o mestre resolve na janela de sempre.
   O rastro fica na ficha (estado.kv) e no token (t.kv), para todos verem, até o próximo turno dela; é por ele que cada aparelho
   mostra o token correndo pelo caminho. */
const Vento = (() => {
  const V = () => window.TC && window.TC.vento, ctx = () => PainelBarras.ctxRec(), ANDA = 85;      // ms por quadrado
  let el = null, ass = '', d = null, aberta = true;      // d: o desenho em curso { tok, p (os quadrados), on (o dedo está nele), pronto }
  let pend = null;                                        // o caminho dançado, esperando a habilidade escolhida
  const corre = new Map(), vistos = new Map(); let cena = null;

  /* ---- de quem é ---- */
  const tem = t => !!(t && t.char && !t.inv && V() && Fichas.vento) && Fichas.vento(t.char, ctx());
  function quem(sc) {
    if (!V() || !sc) return null; const vez = PainelBarras.daVez(sc);
    if (!isGM()) { const l = PainelBarras.meus(sc).filter(tem); return l.find(t => vez.some(x => x.id === t.id)) || l[0] || null; }
    const sel = selOf('tokens'), a = sel.length === 1 && tem(sel[0]) ? sel[0] : null; return a || (d && Store.get('tokens', d.tok)) || vez.find(t => !t.owner && tem(t)) || null;
  }
  const naVez = t => { const sc = Store.scene(), tn = sc.turn; return isGM() || !tn || !tn.on || !inTurn(tn, t.id) || PainelBarras.daVez(sc).some(x => x.id === t.id); };
  const chao = sc => sc.id + (sc.gm ? ':' + sc.gm.x0 + ',' + sc.gm.y0 : '');      // (a cidade grande: quando a janela anda, o rastro antigo não vale)
  // o rastro que ainda está no chão: desta luta, da rodada passada ou desta (fora da luta, por um minuto)
  function rastroVivo(kv, sc) { if (!kv || kv.s !== chao(sc)) return false; const c = ctx(); return (kv.cb || null) === (c.cb || null) && (c.cb ? (c.r || 0) - (kv.r || 0) <= 1 : Date.now() - (kv.nt || 0) < 60000); }
  const habsDe = t => { try { return (Fichas.habilidades(t.char) || []).filter(h => h.kv && h.tipo !== 'Passivo'); } catch (e) { return []; } };
  const kvDaHab = (t, h) => { if (!t || !t.char || !h) return null; const id = String(h.hid || h.id || '').replace(/^(ed|od):/, ''), x = habsDe(t).find(y => y.id === id); return x ? x.kv : null; };

  /* ---- o desenho ---- */
  const tam = t => Math.max(1, Math.round(t.size || 1)), canto = (t, sc) => [Math.round(t.x / sc.cell), Math.round(t.y / sc.cell)];
  const barra = (t, sc) => (isGM() || !sc.blockMove ? null : (a, b) => { const c = sc.cell, m = (t.size || 1) / 2; return Tools.blockedPath(sc, (a[0] + m) * c, (a[1] + m) * c, (b[0] + m) * c, (b[1] + m) * c, t.id); });
  const lado = t => PainelBarras.deJogador(t);
  function alvosDe(t, sc) { return sc.tokens.filter(x => x.id !== t.id && !x.prop && !x.inv0 && x.lado !== 'Neutro' && lado(x) !== lado(t) && !(x.conds || []).includes('morto') && !(x.hidden && !isGM())).map(x => ({ id: x.id, x: x.x / sc.cell + (x.size || 1) / 2, y: x.y / sc.cell + (x.size || 1) / 2, s: x.size || 1 })); }
  // o que o desenho de agora vale: { r (a forma), forte, l (quem pega), livre (o fim está vazio), c (o centro) }
  function conta(t, sc) {
    const p = d.p, m = (t.size || 1) / 2, r = V().ler(p), f = p[p.length - 1], n = tam(t), kv = tem(t) && tem(t).kv;
    const livre = !sc.tokens.some(x => x.id !== t.id && !x.prop && !(x.hidden && !isGM()) && !(x.conds || []).includes('morto') && x.x / sc.cell < f[0] + n - 0.05 && x.x / sc.cell + (x.size || 1) > f[0] + 0.05 && x.y / sc.cell < f[1] + n - 0.05 && x.y / sc.cell + (x.size || 1) > f[1] + 0.05);
    const l = r ? V().pega(p, r, alvosDe(t, sc), m) : []; let c = f; if (r && r.volta) c = V().meio(r.volta);
    return { r, forte: !!(r && rastroVivo(kv, sc) && V().cruza(p, V().abre(kv.p))), l, livre, c: [(c[0] + m) * sc.cell, (c[1] + m) * sc.cell] };
  }
  function comeca(t) { const sc = Store.scene(); HabAcao.cancelar(true); d = { tok: t.id, p: [canto(t, sc)], on: false, pronto: false }; Render.request(); render(sc, true); }
  function larga(quieto) { if (!d) return false; d = null; classes(); Render.request(); if (!quieto) render(Store.scene(), true); return true; }
  const doDesenho = () => { const t = d && Store.get('tokens', d.tok); if (d && !t) d = null; return t; };
  function ate(p) { const t = doDesenho(); if (!t) return; const sc = Store.scene(), m = tam(t), k = tem(t); d.p = V().estica(d.p, Math.floor(p.x / sc.cell - (m - 1) / 2), Math.floor(p.y / sc.cell - (m - 1) / 2), k ? k.passos : V().PASSOS, barra(t, sc)); Render.request(); render(sc); }
  // o dedo (ou o mouse) no mapa, com o desenho ligado
  function down(p) {
    const t = doDesenho(); if (!t) return false; const sc = Store.scene(), f = d.p[d.p.length - 1], m = (t.size || 1) / 2;
    // perto do fim: continua dali; em outro lugar, começa de novo do token
    if (d.p.length > 1 && Math.hypot(p.x / sc.cell - f[0] - m, p.y / sc.cell - f[1] - m) > 1.2) d.p = [canto(t, sc)];
    d.on = true; classes(); ate(p); return true;
  }
  function move(p) { if (!d || !d.on) return false; ate(p); return true; }
  function up() { if (!d || !d.on) return false; d.on = false; render(Store.scene(), true); Render.request(); return true; }
  addEventListener('keydown', e => { if (!d || e.target.closest && e.target.closest('input,textarea,select')) return; if (e.key === 'Escape') { e.stopPropagation(); larga(); } }, true);

  // desenhando, os painéis saem da frente do mapa; com o dedo apertado, a tira também deixa o traço passar por baixo dela
  function classes() { const st = document.getElementById('stage'); if (!st) return; st.classList.toggle('vnt-modo', !!d); st.classList.toggle('vnt-traco', !!(d && d.on)); }
  /* ---- dançar ---- hid: a habilidade no lugar do golpe da forma */
  function danca(hid) {
    const t = doDesenho(); if (!t) return; const sc = Store.scene(), q = conta(t, sc), cx = ctx(), k = tem(t); if (!q.r || !q.livre || !k) return;
    const p = d.p, f = p[p.length - 1], kv = { p: V().guarda(p), f: q.r.f, i: uid('kv'), s: chao(sc), cb: cx.cb || null, r: cx.r || 0, nt: Date.now() }; if (q.forte) kv.fo = 1;
    if (!Fichas.gravarVento(t.char, kv)) { UI.toast('Não deu para gravar: esta ficha não é sua.', { key: 'vento' }); return; }
    d = null; anda(t, kv, true); render(sc, true);
    // o token corre pelo caminho; no fim, muda de lugar, e o golpe sai
    setTimeout(() => {
      const t2 = Store.get('tokens', t.id); if (!t2 || Store.S.current !== sc.id) return;
      Store.tx('Dança do vento', () => Store.upd('tokens', t2.id, { x: f[0] * sc.cell, y: f[1] * sc.cell }));
      const de = Store.get('tokens', t2.id), fixo = { alvos: q.l.map(a => a.id), x: q.c[0], y: q.c[1], kf: (q.forte ? 1 : 0) + (q.r.f === 'circulo' ? 2 : 0) };
      if (hid) { pend = Object.assign({ tok: t.id, hid, nt: Date.now() }, fixo); if (!PainelBarras.lancarHab(t.id, hid)) { pend = null; UI.toast('Esta habilidade precisa da barra dela na ficha.', { key: 'vento' }); } return; }
      const g = V().golpe('kv:' + q.r.f + (q.forte ? '2' : '')), cortes = q.r.f === 'zigue' ? q.l.map(a => a.n).filter(n => n > 1) : [];
      if (cortes.length) g.h.desc += ' Cortes: ' + q.l.map(a => `${tokName(Store.get('tokens', a.id))} ${a.n}`).join(', ') + '.';
      if (q.r.f !== 'curva' && !fixo.alvos.length) return;      // não pegou ninguém: foi só o passo
      HabAcao.planejar({ de, h: g.h, sp: g.sp, x: fixo.x, y: fixo.y, alvo: null, fixo });
    }, tempo(p));
  }
  /* uma habilidade com forma foi usada (HabAcao.comecar). → null: não é daqui; 'falta': desenhe primeiro; ou { alvos, x, y, kf } */
  function daHab(t, h) {
    const kv = kvDaHab(t, h); if (!kv) return null; const id = String(h.hid || h.id || '').replace(/^(ed|od):/, '');
    if (pend && pend.tok === t.id && pend.hid === id && Date.now() - pend.nt < 60000) { const x = pend; pend = null; return x; }
    UI.toast(`${h.nome}: desenhe ${kv === 'circulo' ? 'um' : kv === 'zigue' ? 'um' : 'uma'} ${V().nome(kv).toLowerCase()} no mapa. Depois, clique nela na tira.`, { key: 'vento', long: true }); aberta = true; comeca(t); return 'falta';
  }

  /* ---- a corrida: cada aparelho mostra o token pelo caminho ---- */
  const tempo = p => Math.max(260, (p.length - 1) * ANDA);
  const SOM = { reta: [['vento', 0, .7], ['lamina', 180], ['carne', 330, .4]], curva: [['vento', 0], ['folhas', 120, .7]], circulo: [['vento', 0], ['suga', 260, .8], ['vento', 480, .7]], zigue: [['vento', 0, .6], ['lamina', 120, .7], ['lamina', 260, .7], ['lamina', 400, .7]] };
  function anda(t, kv, ja) { const p = V().abre(kv.p); if (p.length < 2) return; vistos.set(t.id, kv.i); if (!App.anim) return; corre.set(t.id, { i: kv.i, p, f: kv.f, t0: performance.now(), T: tempo(p), ja }); Sons.lista(SOM[kv.f] || SOM.reta); Render.request(); }
  function percebe(t) { if (isGM()) return true; if (t.hidden) return false; const [x, y] = tokC(t, Store.scene()); return PainelBarras.meus(Store.scene()).some(q => q.id === t.id) || Vision.canSee(x, y); }
  function vigia(e) {
    const sc = Store.scene(); if (!sc || !V()) return; const nova = sc.id !== cena; cena = sc.id;
    for (const t of sc.tokens) { const i = t.kv && t.kv.i; if (!i || vistos.get(t.id) === i) continue; const chegou = nova || !vistos.has(t.id) && Date.now() - (t.kv.nt || 0) > 8000; if (chegou || (e && e.undo) || document.hidden || t.kv.s !== chao(sc) || !percebe(t)) { vistos.set(t.id, i); continue; } anda(t, t.kv); }
    if (d && (!doDesenho() || nova)) larga(true);
  }
  Store.on('commit', vigia); Store.on('scene', vigia);
  // onde o token aparece agora (no meio da corrida) → [dx, dy] ou null. Espera um pouco no fim se o lugar novo ainda não chegou
  function desvio(t, sc) {
    const a = corre.get(t.id); if (!a) return null; const n = performance.now() - a.t0, f = a.p[a.p.length - 1], c = sc.cell, chegou = Math.hypot(t.x / c - f[0], t.y / c - f[1]) < 0.6;
    if (n > a.T && (chegou || n > a.T + 2500)) { corre.delete(t.id); return null; }
    const u = clamp(n / a.T, 0, 1), k = (u * u * (3 - 2 * u)) * (a.p.length - 1), i = Math.min(a.p.length - 2, Math.floor(k)), z = k - i, x = a.p[i][0] + (a.p[i + 1][0] - a.p[i][0]) * z, y = a.p[i][1] + (a.p[i + 1][1] - a.p[i][1]) * z;
    Render.request(); return [x * c - t.x, y * c - t.y];
  }
  function noToken(c, t) { if (!corre.size) return; const v = corre.has(t.id) && desvio(t, Store.scene()); if (v) c.translate(v[0], v[1]); }

  /* ---- no mapa ---- */
  const rn = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
  // a fita de vento ao longo do caminho, em quadradinhos: ate (0 a 1), quanto do caminho já foi feito
  function fita(c, p, m, cell, cor, o) {
    const q = Math.max(2, Math.round(cell / 14)), now = App.anim ? performance.now() : 0, N = Math.max(1, (p.length - 1) * 7), fim = (o.ate == null ? 1 : o.ate) * N; c.fillStyle = cor;
    for (let i = 0; i <= fim; i++) {
      const k = i / 7, j = Math.min(p.length - 2, Math.floor(k)), z = k - j, a = p[j], b = p[j + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, x = (a[0] + dx * z + m) * cell, y = (a[1] + dy * z + m) * cell;
      for (let w = -1; w <= 1; w++) { const on = Math.sin(i * 0.55 - now / 110 + w * 2.1); c.globalAlpha = o.al * (w ? 0.35 + 0.4 * Math.max(0, on) : 0.85); const g = w * cell * (0.17 + 0.05 * on), s = w ? q : q * 1.6; c.fillRect(Math.round((x - dy / L * g) / q) * q - s / 2, Math.round((y + dx / L * g) / q) * q - s / 2, s, s); }
    }
    c.globalAlpha = 1;
  }
  function desenhar(c, px, sc) {
    if (!V()) return; c.save(); c.imageSmoothingEnabled = false; let vivo = false;
    for (const t of sc.tokens) {
      if (!t.kv || !rastroVivo(t.kv, sc) || !percebe(t)) continue; const p = V().abre(t.kv.p), a = corre.get(t.id), f = V().info(t.kv.f); if (p.length < 2 || !f) continue; vivo = true;
      const u = a && a.i === t.kv.i ? clamp((performance.now() - a.t0) / a.T, 0, 1) : 1; fita(c, p, (t.size || 1) / 2, sc.cell, f[4], { al: 0.6, ate: u });
      if (t.kv.f === 'circulo' && u >= 1 && a) roda(c, t, p, sc, f[4], 0.8);
    }
    const t = doDesenho();
    if (t) {
      vivo = true; const q = conta(t, sc), m = (t.size || 1) / 2, f = q.r && V().info(q.r.f), cor = f ? f[4] : '#ffffff', k = sc.cell, e = d.p[d.p.length - 1], n = tam(t), G = Math.max(2, 2 * px);
      if (d.p.length > 1) fita(c, d.p, m, k, cor, { al: 1 }); if (q.r && q.r.volta) roda(c, t, d.p, sc, cor, 0.5, q.c);
      c.lineWidth = G; c.strokeStyle = q.livre || d.p.length < 2 ? cor : '#ff5a5a'; c.setLineDash([k * 0.16, k * 0.1]); c.strokeRect(e[0] * k + G, e[1] * k + G, n * k - 2 * G, n * k - 2 * G); c.setLineDash([]);
      for (const a of q.l) { const x = Store.get('tokens', a.id); if (!x) continue; const s = x.size * k; c.strokeStyle = '#ffd76a'; c.lineWidth = G * 1.4; c.strokeRect(x.x - G, x.y - G, s + 2 * G, s + 2 * G); if (a.n > 1) { c.font = `700 ${Math.round(15 * px)}px sans-serif`; c.textAlign = 'center'; c.fillStyle = '#16191f'; c.fillRect(x.x + s - 11 * px, x.y - 11 * px, 24 * px, 20 * px); c.fillStyle = '#ffd76a'; c.fillText('×' + a.n, x.x + s + px, x.y + 4 * px); } }
    }
    c.restore(); if (vivo && App.anim) Render.request();
  }
  // o redemoinho no meio do círculo
  function roda(c, t, p, sc, cor, al, em) {
    const r = V().ler(p), m = (t.size || 1) / 2; if (!r || !r.volta) return; const g = V().meio(r.volta), k = sc.cell, x = em ? em[0] : (g[0] + m) * k, y = em ? em[1] : (g[1] + m) * k, q = Math.max(2, Math.round(k / 14)), now = App.anim ? performance.now() : 0, R = Math.max(1, Math.max(...r.volta.map(v => Math.hypot(v[0] - g[0], v[1] - g[1])))) * k * 0.8; c.fillStyle = cor;
    for (let i = 0; i < 40; i++) { const u = ((now / 900 + rn(i, 3)) % 1), a = rn(i, 1) * TAU + u * 5, d2 = R * (1 - u); c.globalAlpha = al * (0.2 + u * 0.8); c.fillRect(Math.round((x + Math.cos(a) * d2) / q) * q, Math.round((y + Math.sin(a) * d2 * 0.85) / q) * q, q * (u > 0.6 ? 2 : 1), q); } c.globalAlpha = 1;
  }

  /* ---- a tira ---- */
  const ic = (k, px) => { const s = h('span', { class: 'vnt-ic' }); s.innerHTML = V().icone(k, px || 26); return s; };
  function render(sc, ja) {
    classes(); const t = quem(sc), k = t && tem(t), st = document.getElementById('stage'); if (!t || !k || !st) { if (el) { el.remove(); el = null; ass = ''; } if (d) larga(true); if (st) st.classList.remove('vnt-on'); return; }
    const cx = ctx(), vez = naVez(t), meu = d && d.tok === t.id, q = meu ? conta(t, sc) : null, L = habsDe(t), dancou = !!(cx.cb && k.kv && k.kv.cb === cx.cb && k.kv.r === cx.r), n = meu ? V().passos(d.p) : 0;
    const na = JSON.stringify([t.id, tokName(t), k.passos, vez, dancou, aberta, meu, n, q && [q.r && q.r.f, q.forte, q.l, q.livre], meu && d.on, L.map(x => [x.id, x.nome, x.kv, x.custo]), isGM()]); if (!ja && na === ass && el && el.isConnected) return; ass = na;
    const bt = (id, cls, on, fn, tit, ...f) => h('button', { type: 'button', class: 'ptt-b ' + cls, 'data-vnt': id, disabled: on ? null : true, title: tit || null, onclick: fn }, ...f), foco = el && el.contains(document.activeElement) ? document.activeElement.getAttribute('data-vnt') : null;
    if (!el || !el.isConnected) { el = h('section', { class: 'ptt vnt', 'aria-label': 'Dança do vento' }); st.appendChild(el); } st.classList.add('vnt-on');
    const F = q && q.r && V().info(q.r.f), nomes = q ? q.l.map(a => tokName(Store.get('tokens', a.id)) + (a.n > 1 ? ' ×' + a.n : '')) : [], corpo = [];
    const cab = h('div', { class: 'ptt-cab' }, h('b', { text: tokName(t) }), h('span', { class: 'vnt-pas', role: 'img', 'aria-label': `${n} de ${k.passos} passos` }, k.passos <= 14 ? Array.from({ length: k.passos }, (_, i) => h('i', { class: i < n ? 'on' : null })) : null, h('span', { text: `${n} de ${k.passos} passos` })),
      isGM() ? h('span', { class: 'vnt-mp' }, bt('menos', '', k.passos > 2, () => { Fichas.passosVento(t.char, k.passos - 1); render(Store.scene(), true); }, 'Um passo a menos por turno', '−'), bt('mais', '', k.passos < V().MAX, () => { Fichas.passosVento(t.char, k.passos + 1); render(Store.scene(), true); }, 'Um passo a mais por turno', '+')) : null,
      bt('abre', 'ptt-x', true, () => { aberta = !aberta; render(Store.scene(), true); }, aberta ? 'Recolher' : 'Abrir', aberta ? '▾' : '▴'));
    if (aberta) {
      if (!meu) corpo.push(h('div', { class: 'ptt-lin' }, bt('des', 'vnt-ir', vez && (!dancou || isGM()), () => comeca(t), null, 'Desenhar o caminho'), h('span', { class: 'ptt-av', role: 'status', text: !vez ? 'Espere o seu turno.' : dancou ? 'Você já dançou neste turno.' : 'A forma do desenho é o golpe.' })),
        h('div', { class: 'vnt-fs' }, V().FORMAS.map(f => h('div', { class: 'vnt-f', title: `Cruzando o seu rastro: ${f[3]}` }, ic(f[0]), h('span', {}, h('b', { text: f[1] }), h('small', { text: f[2] }))))));
      else {
        const diz = d.on || n < 2 ? (n < 2 ? 'Arraste a partir do token, no mapa.' : '') : !q.livre ? 'Termine num lugar vazio.' : '';
        corpo.push(h('div', { class: 'vnt-r' + (F ? ' tem' : '') }, F ? ic(F[0], 38) : h('span', { class: 'vnt-ic vazia' }), h('span', { role: 'status' }, h('b', { text: F ? F[1] : 'Desenhando' }), h('small', { text: F ? (F[2][0].toUpperCase() + F[2].slice(1) + (F[0] === 'curva' ? '.' : nomes.length ? ': ' + nomes.join(', ') + '.' : '. Ninguém por perto.')) : 'Arraste a partir do token, no mapa.' }), q.forte ? h('small', { class: 'vnt-fo', text: 'Cruzou o seu rastro: ' + F[3] + '.' }) : null)));
        const pode = !!(F && q.livre && !d.on); corpo.push(h('div', { class: 'ptt-lin' }, bt('vai', 'vnt-ir', pode, () => danca(), null, F ? V().golpe('kv:' + F[0]).h.nome : 'Dançar'), bt('refaz', '', n > 0, () => { d.p = [canto(t, sc)]; Render.request(); render(Store.scene(), true); }, null, 'Apagar'), bt('sai', '', true, () => larga(), null, 'Cancelar'), F && diz ? h('span', { class: 'ptt-av', text: diz }) : null));
        const M = F ? L.filter(x => x.kv === F[0]) : []; if (M.length) corpo.push(h('div', { class: 'ptt-mus' }, M.map(x => bt('h' + x.id, 'ptt-m bate', pode, () => danca(x.id), 'No lugar do golpe da forma', h('span', { class: 'ptt-mn', text: x.nome }), h('small', { text: x.custo && x.custo.v ? window.TC.habilidades.custoTxt(x.custo) : 'Sem custo' })))));
      }
      if (!meu && L.length) corpo.push(h('div', { class: 'ptt-mus' }, L.map(x => h('span', { class: 'vnt-h' }, ic(x.kv, 18), h('span', { text: x.nome })))));
    }
    el.replaceChildren(cab, ...corpo); if (foco) { const x = el.querySelector(`[data-vnt="${foco}"]`); if (x && !x.disabled) x.focus({ preventScroll: true }); }
  }
  return { render, desenhar, noToken, down, move, up, larga, daHab, vigia, danca, comeca, ativa: () => !!d, _d: () => d, _corre: corre };
})();
