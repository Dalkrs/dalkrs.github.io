/* ---------------------------------------------------------------
   10g4k. O PODER DO CHEFE (lote 509) — o golpe cobre a área inteira, até a beira do lugar seguro, e destrói o que está nela.
   · regiao: onde o golpe pega (as áreas da mecânica; no "Esconda-se", o mapa todo menos a sombra de cada cobertura);
   · varre: uma onda de explosões que sai do chefe e enche a região (um sinal só para a mesa toda; cada aparelho abre o resto);
   · arrasa: árvores, casas, objetos, portas e ruínas dentro da região. Vai tudo para uma marca 'cenario': "Restaurar o cenário" devolve;
   · abrir: a janela "Soltar um poder" — qual poder, o efeito, a cor, o tamanho, quanto destrói, e cair agora ou avisar antes.
   O que vale: o da mecânica (m.fxi, m.cor, m.ds) → o do chefe (chefe.fxp, chefe.cor, chefe.ds) → o automático.
   --------------------------------------------------------------- */
const ChefePoder = (() => {
  const DS = [['nada', 'Nada', 'Só o efeito aparece'], ['marca', 'Marca o chão', 'Crateras e queimado'], ['tudo', 'Destrói tudo', 'Árvores, casas, objetos, portas e ruínas']], T = id => (id ? Store.get('tokens', id) : null), HEX = /^#[0-9a-f]{6}$/i;
  const nivel = (t, m) => (DS.some(q => q[0] === m.ds) ? m.ds : DS.some(q => q[0] === (t && t.chefe && t.chefe.ds)) ? t.chefe.ds : 'tudo'), corDe = (t, m) => (HEX.test(m.cor || '') ? m.cor : t && t.chefe && HEX.test(t.chefe.cor || '') ? t.chefe.cor : '');
  const FORA = /^(entrada|saida|chegada|emboscada|interesse|achado|reforco|missao|escudo|pista|escada|escadaMao|escadaFerro|alcapao|portal|portalPedra|portalArcano|circuloTeleporte)$/, cx = document.createElement('canvas').getContext('2d');

  /* ---------------- onde o golpe pega ---------------- */
  function regiao(m, es) {
    const sc = Store.scene(), c = sc.cell, W = sc.cols * c, H = sc.rows * c, b = T(m.de), org = b ? tokC(b, sc) : [es[0].x, es[0].y]; let x0 = 0, y0 = 0, x1 = W, y1 = H, em;
    if (m.k === 'esconda' && b) { const cob = ChefeMais.cobertas(sc); em = (x, y) => !ChefeMais.coberto(sc, b, x, y, cob) && !cob.some(q => Math.hypot(q[0] - x, q[1] - y) < q[2] + c * 0.2); }
    else {
      const gs = es.filter(e => !e.token || T(e.token)).map(e => [FX.geom(e, sc), e]); if (!gs.length) return null; x0 = W; y0 = H; x1 = 0; y1 = 0;
      for (const [g, e] of gs) { if (e.k === 'cels') { for (let i = 0; i < e.cels.length; i += 2) { x0 = Math.min(x0, e.cels[i] * c); y0 = Math.min(y0, e.cels[i + 1] * c); x1 = Math.max(x1, (e.cels[i] + 1) * c); y1 = Math.max(y1, (e.cels[i + 1] + 1) * c); } continue; } const R = Math.max(g.R || 0, (Number(e.r) || 1) * c) + c; x0 = Math.min(x0, g.x - R); y0 = Math.min(y0, g.y - R); x1 = Math.max(x1, g.x + R); y1 = Math.max(y1, g.y + R); }
      em = (x, y) => gs.some(([g]) => cx.isPointInPath(g.path, x, y)); x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W, x1); y1 = Math.min(H, y1);
    }
    { const em0 = em, esc = sc.effects.filter(e => Escudos.eh(e)).map(e => FX.geom(e, sc).path).filter(p => !cx.isPointInPath(p, org[0], org[1])); if (esc.length) em = (x, y) => em0(x, y) && !esc.some(p => cx.isPointInPath(p, x, y)); }      // (lote 510) dentro do escudo, o golpe não entra
    // quantos quadrados a região tem (meio quadrado de passo)
    let n = 0; const l = []; for (let y = y0 + c / 4; y < y1; y += c / 2) for (let x = x0 + c / 4; x < x1; x += c / 2) if (em(x, y)) { n++; l.push([x, y]); }
    return { em, x0, y0, x1, y1, org, area: n / 4, l };
  }
  // os pontos da onda: espaçados por igual, mais perto do chefe primeiro. A beira também ganha ponto: o golpe chega até o lugar seguro
  function pontos(R, max) {
    const c = Store.scene().cell, s = Math.max(1.25, Math.sqrt(R.area / max) * 1.02) * c, out = [], d = (x, y) => Math.hypot(x - R.org[0], y - R.org[1]);
    for (let j = 0, y = R.y0 + s / 2; y < R.y1 + s / 2; j++, y += s * 0.88) for (let x = R.x0 + (j % 2 ? s : s / 2); x < R.x1 + s / 2; x += s) { let p = R.em(x, y) ? [x, y] : null; if (!p) for (let k = 0; k < 8 && !p; k++) { const a = k / 8 * TAU, X = x + Math.cos(a) * s * 0.36, Y = y + Math.sin(a) * s * 0.36; if (R.em(X, Y)) p = [X, Y]; } if (p) out.push(p); }
    if (!out.length && R.l.length) out.push(R.l[Math.floor(R.l.length / 2)]); out.sort((a, b) => d(...a) - d(...b)); const D = Math.max(1, d(...(out[out.length - 1] || R.org))); return out.slice(0, 60).map(p => [Math.round(p[0]), Math.round(p[1]), Math.round(d(...p) / D * 560)]).concat().map((p, i, l) => Object.assign(p, { s: s / c, n: l.length }));
  }

  /* ---------------- a onda ---------------- */
  // abre o sinal: cada ponto vira um efeito com a hora dele
  function abre(f) {
    if (!Array.isArray(f.vr)) return; const t0 = performance.now(), sc = Store.scene(), voa = /^(bola|pedra|agulhas|caveira|lanca|feixe|tiro|flecha|faca)$/.test(f.an); if (!App.habFx) App.habFx = [];
    for (const [x, y, ms] of f.vr.slice(0, 60)) App.habFx.push({ x0: x, y0: voa && sc ? y - sc.cell * 5 : y, x1: x, y1: y, r: f.r || 1, c: f.c, an: f.an, el: f.el, t0: t0 + (Number(ms) || 0), seed: ((x * 7 + y * 13) % 97) / 16 }); while (App.habFx.length > 110) App.habFx.shift(); Render.request();
  }
  function varre(e, R, cor) {
    const pts = pontos(R, 26); if (!pts.length) return 0; const f = { x0: R.org[0], y0: R.org[1], x1: pts[0][0], y1: pts[0][1], r: Math.round(Math.max(0.8, Math.min(6, pts[0].s * 0.8)) * 10) / 10, c: cor || e.cor, an: e.cb || e.an === 'nada' ? 'explosao' : e.an, el: cor ? undefined : e.el || undefined, vr: pts.map(p => [p[0], p[1], p[2]]) };
    UI.tiraFaixa(); abre(f); if (Nuvem.fxHab) Nuvem.fxHab(f, null); const treme = () => { Marcas.tela('treme'); if (Nuvem.fxTela) Nuvem.fxTela('treme'); try { Ataque.som('impacto'); } catch (er) { /* sem som */ } }; setTimeout(treme, 160); if (R.area > 30) setTimeout(treme, 480); return pts;
  }

  /* ---------------- a destruição ---------------- */
  const caixaCasa = o => { if (o[0] === 'h' || o[0] === 'Y') { const v = Math.abs((o[3] || 0) % 180) > 45 && Math.abs((o[3] || 0) % 180) < 135, a = (o[0] === 'Y' ? o[3] : v ? o[4] : o[5]) / 2, b = (o[0] === 'Y' ? o[4] : v ? o[5] : o[4]) / 2; return [o[1] - a, o[2] - b, o[1] + a, o[2] + b]; } if (o[0] === 's') { const r = (o[3] || 2) / 2; return [o[1] - r, o[2] - r, o[1] + r, o[2] + r]; } if (o[0] === 'b' || o[0] === 'q') return [Math.min(o[1], o[3]), Math.min(o[2], o[4]), Math.max(o[1], o[3]), Math.max(o[2], o[4])]; return null; };
  function arrasa(m, R, pts) {
    const sc = Store.scene(), c = sc.cell, pl = sc.px ? PixelMapa.planoVivo(sc) : null, cen = { rem: [], vol: { w: [], ids: [], t: [], q: [], d: [], n: [], tk: [] } }, q = { arv: 0, casa: 0, obj: 0, porta: 0, muro: 0 };
    const usaCob = q => q.k === 'esconda' || q.k === 'investida', dono = T(m.de), cob = usaCob(m) || ((dono && dono.chefe && dono.chefe.mec) || []).some(usaCob) || sc.effects.some(e => e.mec && usaCob(e.mec)) ? ChefeMais.cobertas(sc) : null;      // (o chefe que tem o Esconda-se ou a Investida precisa das colunas: elas continuam em pé)
    Store.tx('O golpe destrói o cenário', () => {
      if (pl) for (const o of pl.o) {
        if (!Array.isArray(o)) continue; if ((o[0] === 'T' || o[0] === 'R') && q.arv < 60) { if ((cob && cob.some(z => Math.hypot(z[0] - o[1] * c, z[1] - o[2] * c) < c * 0.3)) || !R.em(o[1] * c, o[2] * c)) continue; cen.rem.push(o.slice(0, 4)); q.arv++; if (o[0] === 'T' || (o[3] || 0) > 0.5) for (const w of sc.walls.slice()) if (w.k === 'wall' && !w.inv && Math.hypot(w.x1 - o[1] * c, w.y1 - o[2] * c) <= ((o[3] || 0.9) + 0.5) * c && Math.hypot(w.x2 - o[1] * c, w.y2 - o[2] * c) <= ((o[3] || 0.9) + 0.5) * c) { cen.vol.w.push(JSON.parse(JSON.stringify(w))); Store.del('walls', w.id); } continue; }
        const k = q.casa < 6 ? caixaCasa(o) : null; if (!k) continue; let n = 0, tot = 0; for (let y = k[1] + 0.5; y < k[3]; y++) for (let x = k[0] + 0.5; x < k[2]; x++) { tot++; if (R.em(x * c, y * c)) n++; } if (!tot || n / tot < 0.4) continue;      // (a casa cai quando quase metade dela foi pega)
        cen.rem.push(o.slice(0, 6).map(v => (typeof v === 'string' && v.length > 12 ? '' : v))); q.casa++; const f = c * 0.4, em = (x, y) => x >= k[0] * c - f && x <= k[2] * c + f && y >= k[1] * c - f && y <= k[3] * c + f; for (const w of sc.walls.slice()) if (em(w.x1, w.y1) && em(w.x2, w.y2)) { cen.vol.w.push(JSON.parse(JSON.stringify(w))); Store.del('walls', w.id); }
      }
      for (const t of sc.tokens.slice()) { if (!t.prop || t.hidden || t.arena || t.armd || t.gera || t.leva || t.owner || FORA.test(t.prop) || q.obj >= 40) continue; const [x, y] = tokC(t, sc); if (!R.em(x, y) || (cob && cob.some(z => Math.hypot(z[0] - x, z[1] - y) < c * 0.3))) continue; cen.vol.tk.push(JSON.parse(JSON.stringify(t))); Store.del('tokens', t.id); q.obj++; if (q.obj <= 12 && (t.size || 1) >= 1) { const e = Props.novo(sc, 'escombros', x - c / 2, y - c / 2, 1, false); if (e) { Store.add('tokens', e); cen.vol.n.push(e.id); } } }
      for (const w of sc.walls) if ((w.k === 'door' || w.k === 'window') && !w.inv && !w.quebrada && R.em((w.x1 + w.x2) / 2, (w.y1 + w.y2) / 2) && q.porta < 20) { cen.vol.d.push([w.id, !!w.open, !!w.locked]); Store.upd('walls', w.id, { open: true, locked: false, quebrada: true }); q.porta++; }
      if (pl) q.muro = RuinaJogo.derruba(sc, pl, pts.slice(0, 26).map(p => [p[0], p[1], p.s * c * 0.62]), cen);
      if (cen.rem.length || Object.values(cen.vol).some(l => l.length)) Marcas.registrar(sc, R.org[0], R.org[1], { rem: cen.rem, vol: cen.vol });
    });
    const s = (n, a, b) => (n ? `${n} ${n === 1 ? a : b}` : ''), txt = [s(q.casa, 'casa', 'casas'), s(q.arv, 'árvore ou pedra', 'árvores e pedras'), s(q.obj, 'objeto', 'objetos'), s(q.porta, 'porta', 'portas'), s(q.muro, 'parede de ruína', 'paredes de ruína')].filter(Boolean).join(', '); if (txt) UI.toast(`Destruído: ${txt}.`, { key: 'chp-des', action: 'Desfazer', run: Tools.undo, long: true }); return q;
  }
  /* o golpe caiu: e, o efeito; es, as áreas → quanto esperar antes da janela. marca(op): as marcas na forma exata (as do ChefeFx) */
  function cai(m, es, id, marca) {
    if (m.id === 'mortefinal') setTimeout(() => Mortes.explodiu(m.de), 500);      // (lote 511) a Autodestruição caiu
    const t = T(m.de), e = EfeitosMestre.de(id), R = regiao(m, es); if (!e || !R || !R.l.length) return 0; const cor = corDe(t, m), nv = nivel(t, m), cena = Store.S.current, pts = varre(e, R, cor); if (!pts) return 0;
    setTimeout(() => { if (Store.S.current !== cena) return; if (nv === 'tudo') arrasa(m, R, pts); if (nv !== 'nada' && e.mk !== 'nada') { if (marca) marca(); else { const k = e.mk === 'cratera' || e.mk === 'explosao' || e.mk === 'queimado' ? e.mk : 'cratera', l = pts.filter((_, i) => i % Math.max(1, Math.ceil(pts.length / 12)) === 0); Marcas.aplicar(Store.scene(), l.map(p => [k, p[0], p[1], Math.min(3, p.s * 0.5) * Store.scene().cell]), 'O golpe marca o chão', { semRevelar: true, soDesenho: nv === 'marca' }); } } }, 420);
    return 750;
  }

  /* ---------------- os campos ---------------- */
  // a cor: a do efeito, as prontas e uma livre
  function campoCor(id, v, aoMudar, rot) {
    const cxa = h('div', { class: 'ge-cores', role: 'group', id, 'aria-label': 'Cor do efeito' }), pinta = () => cxa.replaceChildren(h('button', { type: 'button', class: 'seg-b' + (v ? '' : ' on'), 'data-cor': '', 'aria-pressed': String(!v), onclick: () => poe('') }, 'A do efeito'), ...GolpeEsp.CORES.map(([c, n]) => h('button', { type: 'button', class: 'ge-cor' + (c === v ? ' on' : ''), 'data-cor': c, title: n, 'aria-label': n, 'aria-pressed': String(c === v), style: { background: c }, onclick: () => poe(c) })), h('label', { class: 'ge-cor ge-outra' + (v && !GolpeEsp.CORES.some(q => q[0] === v) ? ' on' : ''), title: 'Outra cor', style: v && !GolpeEsp.CORES.some(q => q[0] === v) ? { background: v } : null }, h('input', { type: 'color', value: v || '#ff5a4a', 'aria-label': 'Outra cor', onchange: ev => poe(ev.target.value) })));
    const poe = c => { v = c; pinta(); aoMudar(c); }; pinta(); return UI.kit.field(rot || 'Cor do efeito', cxa, 'stack');
  }
  const segD = (id, v, l, f) => { const b = h('div', { class: 'seg', role: 'group', id }), p = () => b.replaceChildren(...l.map(([k, n, d]) => h('button', { type: 'button', class: 'seg-b' + (v === k ? ' on' : ''), 'data-v': String(k), title: d || '', 'aria-pressed': String(v === k), onclick: () => { v = k; p(); f(k); } }, n))); p(); return b; };
  const campoDs = (id, v, aoMudar, auto) => UI.kit.field('Quanto destrói', segD(id, v || '', (auto ? [['', 'O do chefe']] : []).concat(DS), aoMudar), 'stack');

  /* ---------------- soltar um poder, na hora ---------------- */
  const FACEIS = [['Áreas', ['circulo', 'linha', 'cone', 'rosca', 'perto', 'esconda', 'tabuleiro', 'giro']], ['Alguém', ['juntar', 'espalhar', 'bomba', 'corrente', 'engolir', 'investida']], ['O chão', ['teto', 'pilar', 'despenca', 'mare', 'vento', 'encolhe']]], TAM = [['p', 'Pequeno', 0.6], ['m', 'Normal', 1], ['g', 'Grande', 1.7], ['e', 'Enorme', 2.6]];
  function abrir(bid, mid) {
    const t = T(bid); if (!isGM() || !t || !t.chefe) return; const u = App.opt.chPoder || {}, st = { k: ChefeMec.TIPOS[u.k] ? u.k : 'circulo', fxi: u.fxi || '', cor: u.cor || '', ds: u.ds || '', tam: u.tam || 'm', dn: u.dn == null ? 3 : u.dn, n: '' }, K = UI.kit, corpo = h('div', { class: 'chp-solta' }), l0 = t.chefe.mec || [], ini = l0.find(m => m.id === mid); let meu = null, passo = ini ? 2 : 1;
    const usa = m => { meu = m; Object.assign(st, { k: m.k, fxi: m.fxi || '', cor: m.cor || '', ds: m.ds || '', tam: 'm', dn: m.dn, n: m.n }); }; if (ini) usa(ini);
    const monta = () => { const T0 = ChefeMec.TIPOS[st.k], f = (TAM.find(q => q[0] === st.tam) || TAM[1])[2], b = meu || {}, r = (meu ? meu.r : T0.r || 2) * f, m = ChefeMec.limpaMec(Object.assign({}, b, { id: uid('mc'), k: st.k, n: st.n || T0.n, dn: st.dn, r: Math.round(Math.max(0.5, r) * 2) / 2, fxi: st.fxi || undefined, cor: st.cor || undefined, ds: st.ds || undefined }, (T0.w || b.w) && !meu ? { w: Math.max(1, Math.round((b.w || T0.w) * Math.min(2, f))) } : null, st.k === 'rosca' && !meu ? { rin: T0.rin } : null)); return m; };
    const lembra = () => { App.opt.chPoder = { k: st.k, fxi: st.fxi, cor: st.cor, ds: st.ds, tam: st.tam, dn: st.dn }; }, vai = ja => { lembra(); const m = monta(); ChefeMec.soltar(T(bid), m, ja); };
    function pinta() {
      const T0 = ChefeMec.TIPOS[st.k], bt = (k, n, ic, d, on, f) => h('button', { type: 'button', class: 'chp-b' + (on ? ' prox' : ''), 'data-k': k, 'aria-pressed': String(on), title: d, onclick: f }, h('i', { 'aria-hidden': 'true', text: ic }), h('span', { text: n }));
      corpo.dataset.passo = passo; corpo.replaceChildren(...(passo === 1 ? [h('h4', { text: '1. Qual poder?' }), l0.length ? h('div', {}, h('small', { class: 'chp-sub', text: 'Os deste chefe' }), h('div', { class: 'chp-grade tres' }, l0.map(m => bt('m-' + m.id, m.n, ChefeMec.TIPOS[m.k].ic, ChefeMec.TIPOS[m.k].d, meu === m, () => { usa(m); passo = 2; pinta(); })))) : null,
        ...FACEIS.map(([g, l]) => h('div', {}, h('small', { class: 'chp-sub', text: g }), h('div', { class: 'chp-grade tres' }, l.filter(k => ChefeMec.TIPOS[k]).map(k => bt(k, ChefeMec.TIPOS[k].n, ChefeMec.TIPOS[k].ic, ChefeMec.TIPOS[k].d, !meu && st.k === k, () => { meu = null; st.k = k; st.n = ''; passo = 2; pinta(); })))))] : [
        h('div', { class: 'chp-mec' }, h('div', { class: 'chp-b prox', id: 'chp-s-qual' }, h('i', { 'aria-hidden': 'true', text: T0.ic }), h('span', {}, h('b', { text: st.n || T0.n }), h('small', { id: 'chp-s-d', text: T0.d }))), h('button', { type: 'button', class: 'chp-b', id: 'chp-s-troca', onclick: () => { passo = 1; pinta(); } }, 'Trocar')),
        h('h4', { text: '2. Como ele é?' }), ChefeFx.campo('chp-s-ef', 'Efeito', st.fxi, t.chefe.fxp || ChefeFx.AUTO[st.k] || 'pancada', x => { st.fxi = x; }), campoCor('chp-s-cor', st.cor, x => { st.cor = x; }), K.field('Tamanho', segD('chp-s-tam', st.tam, TAM.map(q => [q[0], q[1]]), x => { st.tam = x; }), 'stack'),
        campoDs('chp-s-ds', st.ds || (t.chefe.ds || 'tudo'), x => { st.ds = x; }), K.field('Dano (tier)', segD('chp-s-dn', st.dn, [[0, 'Nenhum'], [1, 'I'], [2, 'II'], [3, 'III'], [4, 'IV'], [5, 'V']], x => { st.dn = x; }), 'stack')]).filter(Boolean)); const cx0 = corpo.closest('.modal') || corpo; cx0.scrollTop = 0; for (const e of cx0.querySelectorAll('*')) if (e.scrollTop) e.scrollTop = 0;
      for (const b of cx0.querySelectorAll('.btn')) if (/^(Cair AGORA|Avisar antes|Guardar no chefe)$/.test(b.textContent.trim())) b.hidden = passo === 1;
    }
    UI.modal({ title: `${tokName(t)}: soltar um poder`, wide: true, cls: 'chp-modal', body: corpo, actions: [{ label: 'Cancelar' }, meu ? null : { label: 'Guardar no chefe', run: () => { lembra(); const m = monta(); Store.tx('Guardar o poder', () => { const k = T(bid); Store.upd('tokens', bid, { chefe: Object.assign({}, k.chefe, { mec: (k.chefe.mec || []).concat(m).slice(0, 24) }) }); }); UI.toast(`${m.n}: guardado nas mecânicas do chefe.`, { action: 'Desfazer', run: Tools.undo }); } }, { label: 'Avisar antes', run: () => vai(false) }, { label: 'Cair AGORA', kind: 'primary', run: () => vai(true) }].filter(Boolean) }); pinta(); setTimeout(() => { const b = corpo.querySelector(passo === 1 ? '.chp-b' : '#chp-s-troca'); if (b) b.focus({ preventScroll: true }); }, 60);
  }
  return { DS, nivel, corDe, regiao, pontos, abre, varre, arrasa, cai, campoCor, campoDs, abrir };
})();
