/* ---------------------------------------------------------------
   10h5a3. OS EFEITOS DA REGIÃO (lote 492) — presos a uma parte do mapa. Quando um jogador entra nela, o site pergunta ao mestre:
   Ativar, Agora não ou Nunca. Nada liga sozinho. No plano: { t: 'e', k, b, al: 'parte' | 'cena', qm: 'um' | 'todos', rep, du (em
   tempos; 0: até desligar), tx, sm, jp, at: o que está ligado, para poder desligar }.
   sc.pas = { k, nt, x, y, a, t }: o que passa pela tela de todos por uns segundos (a sombra enorme, os pássaros, a manada, os
   vultos, o texto, o olhar da câmera).
   --------------------------------------------------------------- */
const RegiaoEfeitos = (() => {
  // [nome, ícone, o que pode: 'pc' (a parte ou a cena), 'p' (só a parte), 'c' (só a cena), o grupo, uma vez (não fica ligado)]
  const EFE = {
    neblina: ['Neblina que fecha', '🌫', 'pc', 'Clima'], tempestade: ['Tempestade', '🌧', 'pc', 'Clima'], nevasca: ['Nevasca', '❄', 'pc', 'Clima'], cinzas: ['Cinzas no ar', '🌋', 'pc', 'Clima'], sangue: ['Chuva de sangue', '🩸', 'pc', 'Clima'], escurece: ['Escurece de repente', '🌑', 'pc', 'Clima'],
    tremor: ['O chão treme', '💥', 'c', 'Perigo', 1], desaba: ['Desabamento', '🪨', 'p', 'Perigo', 1], incendio: ['Incêndio na mata', '🔥', 'p', 'Perigo'], avalanche: ['Avalanche', '⛰', 'p', 'Perigo', 1], enchente: ['Enchente', '🌊', 'p', 'Perigo'], gas: ['Gás venenoso', '☠', 'p', 'Perigo'],
    espirito: ['Zona espiritual', '👻', 'pc', 'Sobrenatural'], corrupcao: ['Corrupção que cresce', '😈', 'p', 'Sobrenatural'], sussurro: ['Sussurros', '🤫', 'p', 'Sobrenatural'], parado: ['Tempo parado', '⏳', 'p', 'Sobrenatural'], fenda: ['Uma fenda se abre', '🌀', 'p', 'Sobrenatural'],
    emboscada: ['Emboscada', '🗡', 'p', 'Gente e bicho', 1], revoada: ['Revoada', '🕊', 'c', 'Gente e bicho', 1], manada: ['Manada correndo', '🐗', 'p', 'Gente e bicho', 1], vultos: ['Vultos na mata', '👁', 'p', 'Gente e bicho', 1],
    texto: ['Texto na tela', '📜', 'c', 'Cena', 1], som: ['Som', '🎵', 'c', 'Cena', 1], camera: ['Todos olham para cá', '📷', 'p', 'Cena', 1], sombra: ['Sombra enorme passando', '🐉', 'c', 'Cena', 1],
  };
  const CLIMA = { neblina: ['neblina', 0.8], tempestade: ['tempestade', 0.9], nevasca: ['nevasca', 0.8], cinzas: ['cinzas', 0.8], sangue: ['sangue', 0.8] }, ZONA = { neblina: [['nevoa', 17]], tempestade: [['tempestade', 16]], nevasca: [['nevasca', 16]], cinzas: [['cinzas', 16]], sangue: [['nevoaRubra', 16]], escurece: [['escuridao', 15]], enchente: [['agua', 15]], gas: [['toxica', 13]], sussurro: [['pesadelo', 13]], parado: [['tempo', 12]] };
  const novo = (k, b) => ({ t: 'e', k, b, no: EFE[k][0], se: '', al: EFE[k][2] === 'p' ? 'parte' : EFE[k][2] === 'c' ? 'cena' : 'parte', qm: 'um', rep: 'uma', du: 0, qt: k === 'emboscada' ? 4 : undefined, sm: k === 'som' ? 'misterio' : undefined });
  const zona = (fx, x, y, r) => ({ id: uid('fx'), fx, k: 'circ', x: Math.round(x), y: Math.round(y), r, w: 1, rw: 3, rh: 2, ang: 60, dir: 0, pow: 0.85, token: null, gm: false, by: null, seed: Math.floor(Math.random() * 99998) + 1, dur: 0, dur0: 0, at: null, apply: null });
  const treme = n => { for (let i = 0; i < (n || 1); i++) setTimeout(() => { Marcas.tela('treme'); if (typeof Nuvem !== 'undefined' && Nuvem.fxTela) Nuvem.fxTela('treme'); }, i * 650); };
  const toca = k => { const p = { momSom: { k, n: Date.now() } }; try { Som.momento(k); } catch (e) { /* sem som neste aparelho */ } return p; };
  const passa = o => ({ pas: Object.assign({ nt: horaMesa(), a: Math.random() < 0.5 ? 0 : 1 }, o) });
  /* liga o efeito p (do plano P) na cena. js: os tokens dos jogadores. → muda p.at com o que precisa para desligar */
  function liga(sc, P, p, js) {
    const c = sc.cell, Q = RegiaoGen.Q, [cx, cy] = [((p.b % P.n) + 0.5) * Q + (P.ox || 0), (((p.b / P.n) | 0) + 0.5) * Q + (P.oy || 0)], X = clamp(cx, 1, sc.cols - 1) * c, Y = clamp(cy, 1, sc.rows - 1) * c, r = Math.random, at = { fx: [] }, cena = p.al === 'cena' && EFE[p.k][2] !== 'p', add = l => { for (const e of l) { Store.add('effects', FX.arruma ? FX.arruma(e) : e); at.fx.push(e.id); } }, scn = o => Store.scn(o), eu = js && js[0] ? tokC(js[0], sc) : [X, Y];
    const espalha = (n, R) => Array.from({ length: n }, (_, i) => { const a = i * 2.4 + r() * 0.6, d = R * Math.sqrt((i + 0.6) / n); return [clamp(cx + Math.cos(a) * d, 1, sc.cols - 1) * c, clamp(cy + Math.sin(a) * d, 1, sc.rows - 1) * c]; });
    Store.tx('Efeito: ' + (p.no || EFE[p.k][0]), () => {
      if (cena && CLIMA[p.k]) { at.w = sc.weather ? JSON.parse(JSON.stringify(sc.weather)) : null; scn({ weather: Object.assign({}, sc.weather, { k: CLIMA[p.k][0], pow: CLIMA[p.k][1] }) }); }
      else if (cena && p.k === 'escurece') { at.t = { tone: sc.tone, light: sc.light, sol: sc.sol == null ? null : sc.sol }; scn({ tone: 'breu', light: 'escuro' }); }
      else if (cena && p.k === 'espirito') { const m = Math.hypot(sc.cols, sc.rows) / 2 + 2, e = { x: sc.cols * c / 2, y: sc.rows * c / 2, r: Math.ceil(m), veu: 'sempre', tudo: 1 }, antes = new Set(sc.effects.map(q => q.id)); Espiritual.abrirEm(e); at.fx = Store.scene().effects.filter(q => !antes.has(q.id)).map(q => q.id); }
      else if (p.k === 'espirito') { const antes = new Set(sc.effects.map(q => q.id)); Espiritual.abrirEm({ x: X, y: Y, r: 15 }); at.fx = Store.scene().effects.filter(q => !antes.has(q.id)).map(q => q.id); }
      else if (p.k === 'incendio') add(espalha(6, 11).map(([x, y], i) => zona('fogo', x, y, 2.4 + (i % 3) * 0.8)).concat([zona('fumaca', X, Y, 9)]));
      else if (ZONA[p.k]) add(ZONA[p.k].map(([fx, R]) => zona(fx, X, Y, R)));
      if (p.k === 'desaba' || p.k === 'avalanche') { const neve = p.k === 'avalanche', pt = espalha(neve ? 9 : 7, 10); for (const [i, [x, y]] of pt.entries()) if (js.every(t => Math.hypot(tokC(t, sc)[0] - x, tokC(t, sc)[1] - y) > c * 1.6)) Store.add('tokens', Props.novo(sc, i % 3 ? 'pedraLancada' : 'entulho', x - c, y - c, 2, false)); }
      if (p.k === 'emboscada') { const falso = Object.assign({}, sc, { tokens: sc.tokens.slice() }), l = RegiaoViva.fazTokens(falso, P, { id: p.id, t: 'g', k: 'band', no: p.qn || 'Emboscador', b: p.b, qt: p.qt || 4, pe: 1, best: p.best }, null, { x: eu[0] / c - 6, y: eu[1] / c - 6, w: 12, h: 12 }); for (const t of l) { delete t.rg; t.id = uid('tk'); t.hidden = false; Store.add('tokens', t); } }
      const vai = { revoada: { k: 'revoada' }, manada: { k: 'manada', x: X, y: Y }, vultos: { k: 'vultos', x: eu[0], y: eu[1] }, sombra: { k: 'sombra' }, texto: { k: 'texto', t: String(p.tx || p.no || '').slice(0, 160) }, camera: { k: 'olhar', x: X, y: Y } }[p.k]; if (vai) scn(passa(vai));
      const som = { tempestade: 'trovao', tremor: 'tremor', desaba: 'tremor', avalanche: 'tremor', sussurro: 'misterio', espirito: 'misterio', corrupcao: 'misterio', fenda: 'gongo', emboscada: 'tambores', vultos: 'misterio', sombra: 'misterio', manada: 'tremor', som: p.sm || 'misterio' }[p.k]; if (som) scn(toca(som));
    });
    if (p.k === 'desaba' || p.k === 'avalanche') { Marcas.aplicar(Store.scene(), espalha(p.k === 'desaba' ? 5 : 4, 9).map(([x, y]) => [p.k === 'desaba' ? 'cratera' : 'gelo', x, y, c * (1.4 + r() * 1.4)]), EFE[p.k][0]); treme(3); }
    if (p.k === 'tremor') { treme(4); Marcas.aplicar(Store.scene(), js.slice(0, 5).map(t => { const [x, y] = tokC(t, sc); return ['cratera', x + (r() - 0.5) * c * 7, y + (r() - 0.5) * c * 7, c * 1.1]; }), EFE[p.k][0]); } if (p.k === 'manada') treme(3);
    if (p.k === 'fenda' || p.k === 'corrupcao') { const q = Portais.abrirEm(X, Y, p.k === 'fenda' ? 2.5 : 1.8, Object.assign({ mj: 1, j: p.jp || (p.k === 'fenda' ? 'dimensional' : 'vazio') }, p.k === 'fenda' ? { f: 'fenda', semCo: 1 } : { semCo: 1 })); if (q) { at.por = q.id; if (p.k === 'corrupcao') setTimeout(() => { try { Contagio.ligar(q.id); } catch (e) { console.error(e); } }, 1100); } }
    if (!EFE[p.k][4]) p.at = at; if (p.rep !== 'sempre') p.ja = 1; return at;
  }
  function desliga(sc, p) { const a = p.at; if (!a) return; Store.tx('Desligar: ' + (p.no || EFE[p.k][0]), () => { for (const id of a.fx || []) if (Store.get('effects', id)) Store.del('effects', id); if (a.w !== undefined) Store.scn({ weather: a.w || { k: '', pow: 0.6 } }); if (a.t) Store.scn(a.t); }); if (a.por) try { Portais.fechar(a.por); } catch (e) { /* já fechou */ } delete p.at; }

  /* ---------------- o que passa pela tela ---------------- */
  const DUR = { sombra: 7000, revoada: 6500, manada: 6000, vultos: 7000, texto: 7500, olhar: 400 };
  function limpa(v) { if (!v || typeof v !== 'object' || !DUR[v.k] || !Number.isFinite(v.nt)) return null; const o = { k: v.k, nt: v.nt, a: v.a ? 1 : 0 }; for (const k of ['x', 'y']) if (Number.isFinite(v[k])) o[k] = Math.round(v[k]); if (typeof v.t === 'string') o.t = v.t.slice(0, 160); return o; }
  let atual = null, vistoNt = 0, faixa = null;
  function olha(sc) {
    const v = sc && sc.pas; if (!v || v.nt === vistoNt) return; vistoNt = v.nt; if (Math.abs(horaMesa() - v.nt) > 9000) return; atual = { v, t0: performance.now(), c: sc.id };
    if (v.k === 'texto') { if (faixa) faixa.remove(); const st = document.getElementById('stage'); if (st) { faixa = h('div', { class: 'rgx-texto', id: 'rgx-texto', role: 'status', text: v.t }); st.append(faixa); const f = faixa; setTimeout(() => f.remove(), DUR.texto); } }
    if (v.k === 'olhar' && !isGM()) { Render.centerOn(v.x, v.y); Render.request(); }
  }
  const vivo = () => { olha(Store.scene()); return !!atual && atual.c === Store.S.current && performance.now() - atual.t0 < DUR[atual.v.k]; };
  const h1 = (i, k) => { const s = Math.sin(i * 91.7 + k * 47.3) * 43758.5453; return s - Math.floor(s); };
  // desenhos em pontos: '#' cheio
  const AVE = [['#.....#', '.##.##.', '...#...'], ['.......', '#######', '...#...']], FERA = [['......##', '#######.', '.######.', '.#....#.', '#......#'], ['......##', '#######.', '.######.', '..#..#..', '..#..#..']], GENTE = ['..##..', '..##..', '.####.', '######', '######', '.####.', '.#..#.', '.#..#.'];
  const DRAGAO = ['..........#..............#..........', '........###..............###........', '......#####..............#####......', '....#######......##......#######....', '...########.....####.....########...', '..##########....####....##########..', '.############..######..############.', '.##################################.', '##..############################..##', '#....##.#####.##########.#####.##....', '......#..###...########...###..#....', '..........#.....######.....#........', '.................####...............', '.................####...............', '..................##................', '..................##................', '...................##...............', '....................#...............'];
  const carimba = (c, d, x, y, u, espelho) => d.forEach((l, j) => { for (let i = 0; i < l.length; i++) if (l[i] === '#') c.fillRect(x + (espelho ? l.length - 1 - i : i) * u, y + j * u, u + 0.3, u + 0.3); });
  function desenhar(c, sc) {
    if (!vivo()) return; const { v, t0 } = atual, u = (performance.now() - t0) / DUR[v.k], cel = sc.cell, g = cel / 8, de = v.a; c.save(); c.beginPath(); c.rect(0, 0, sc.cols * cel, sc.rows * cel); c.clip();
    const [mx, my, mw, mh] = vista();
    if (v.k === 'sombra') { const U = cel * 0.42, L = 36 * U, x = de ? mx + mw + L * 0.2 - (mw + L * 1.4) * u : mx - L * 1.2 + (mw + L * 1.4) * u; c.fillStyle = '#05070c'; c.globalAlpha = 0.5 * Math.min(1, u * 6, (1 - u) * 6); c.translate(x, my + mh * 0.3 + Math.sin(u * 5) * cel); carimba(c, DRAGAO, 0, 0, U, de); }
    else if (v.k === 'revoada') for (let i = 0; i < 34; i++) { const e = u * 1.5 - h1(i, 1) * 0.42; if (e < 0 || e > 1.05) continue; const x = de ? mx + mw * (1.05 - e * 1.15) : mx + mw * (-0.05 + e * 1.15), y = my + mh * (0.15 + h1(i, 2) * 0.6 - e * 0.22) + Math.sin(e * 9 + i) * cel * 0.4, A = AVE[Math.floor(performance.now() / 130 + i) & 1]; c.fillStyle = 'rgba(0,0,0,.28)'; carimba(c, A, x + cel * 0.6, y + cel * 1.6, g * 1.3); c.fillStyle = i % 5 ? '#1c1e28' : '#3a3f52'; carimba(c, A, x, y, g * 1.3); }
    else if (v.k === 'manada') for (let i = 0; i < 18; i++) { const e = u * 1.45 - h1(i, 1) * 0.4; if (e < 0 || e > 1.05) continue; const L = Math.max(mw, cel * 30), x = de ? v.x + L * (0.55 - e * 1.1) : v.x + L * (-0.55 + e * 1.1), y = v.y + (h1(i, 2) - 0.5) * cel * 9, p = Math.abs(Math.sin(performance.now() / 90 + i)) * g * 1.5; for (let q = 1; q < 6; q++) { c.globalAlpha = 0.4 * (1 - q / 6); c.fillStyle = q % 2 ? '#b49a74' : '#8a7050'; const s = g * (1.5 + q); c.fillRect(x + (de ? 1 : -1) * q * cel * 0.35 + (de ? cel : 0), y + g * 4 - q * g * 0.6 * h1(i + q, 3), s, s); } c.globalAlpha = 1; c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x, y + g * 7.2, g * 11, g * 1.6); c.fillStyle = i % 3 ? '#4a3526' : '#6a4a32'; carimba(c, FERA[Math.floor(performance.now() / 110 + i) & 1], x, y - p, g * 1.4, de); }
    else if (v.k === 'vultos') for (let i = 0; i < 8; i++) { const a = h1(i, 1) * 6.283, d = cel * (6 + h1(i, 2) * 4.5), e = Math.max(0, Math.min(1, (u - h1(i, 3) * 0.4) * 3)), s = Math.max(0, Math.min(1, (0.98 - u) * 5)), x = v.x + Math.cos(a) * d - g * 6, y = v.y + Math.sin(a) * d - g * 8; c.globalAlpha = Math.min(e, s) * 0.86; c.fillStyle = '#0a0a12'; carimba(c, GENTE, x, y, g * 2); if (e > 0.8 && Math.sin(u * 40 + i * 5) > -0.8) { c.fillStyle = '#ffe9a0'; c.fillRect(x + g * 4.4, y + g * 1.6, g, g); c.fillRect(x + g * 6.8, y + g * 1.6, g, g); } }
    c.restore();      // (sem pedir quadro aqui: o animating() já pede; pedir dos dois lados dobra a cada quadro)
  }
  // o pedaço da cena que está na tela: [x, y, largura, altura]
  function vista() { const [w, hh] = Render.size(), z = App.view.z; return [App.view.x, App.view.y, w / z, hh / z]; }
  return { EFE, novo, liga, desliga, limpa, desenhar, vivo, olha, passa };
})();
