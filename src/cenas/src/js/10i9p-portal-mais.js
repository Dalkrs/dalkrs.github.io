/* ---------------------------------------------------------------
   10i9p. O QUE CADA PORTAL PODE TER (lote 483). O botão "Mais…" do portal aberto; tudo mora no próprio portal (sc.por):
   · ja { c, im }  a janela: um retrato pequeno (76 pontos) de outra cena, visto por dentro do portal. O id da cena não sai do mestre (07c).
   · cs { v, m }   costurar: cada teste que passa dá um ponto; no último, fecha. Quem falha abre mais.
   · ins           instável: a cada rodada vira outra dimensão.
   · rg            a regra da dimensão: o que ela faz com quem está perto. A ordem embaralha sozinha; o resto o mestre aplica no botão.
   · cr, gu        o rasgo que corta e o golpe guardado (10i9q).
   · cz            ao fechar, deixa cicatriz.
   · ci            a cicatriz: o portal que já fechou (fe) e deixou a marca. Fica guardada na cena e não conta no limite de portais.
   --------------------------------------------------------------- */
const PortalMais = (() => {
  const TX = 76, h1 = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, toast = (t, o) => UI.toast(t, Object.assign({ key: 'por' }, o));
  // [o que o mestre lê, o que acontece]
  const REGRA = {
    infernal: ['O ar queima quem está perto.', 'leva'], dimensional: ['O espaço dobra: duas pessoas trocam de lugar.', 'troca'], vazio: ['O vazio puxa todo mundo.', 'puxa'], espirito: ['Vozes chamam quem está perto.', 'leva'], arcano: ['A magia falha perto dele.', 'leva'],
    glacial: ['O chão escorrega: todos deslizam 2 quadrados.', 'desliza'], tempestade: ['Um raio escolhe uma pessoa.', 'um'], abissal: ['A onda empurra todo mundo para longe.', 'empurra'], selva: ['As raízes agarram quem está perto.', 'leva'], micelio: ['Os esporos fazem ver coisas.', 'leva'],
    dunas: ['O vento de areia empurra todo mundo.', 'empurra'], necrotico: ['As forças vão embora.', 'leva'], carne: ['A carne puxa quem está perto.', 'puxa'], enxame: ['O enxame escolhe uma pessoa.', 'um'], teia: ['A teia prende quem está perto.', 'leva'], pesadelo: ['O medo toma conta de quem está perto.', 'leva'],
    celestial: ['A luz afasta todo mundo.', 'empurra'], estelar: ['Sem peso: todos flutuam 2 quadrados.', 'desliza'], espelho: ['O reflexo troca duas pessoas de lugar.', 'troca'], tinta: ['A tinta escorrega: todos deslizam 2 quadrados.', 'desliza'], relogio: ['O tempo se perde: a ordem dos turnos embaralha.', 'ordem'],
    tecnologico: ['O ímã puxa todo mundo.', 'puxa'], residuo: ['Os gritos assustam quem está perto.', 'leva'], luaolho: ['A lua olha para uma pessoa.', 'um'], fios: ['Os fios puxam todo mundo.', 'puxa'], karvevas: ['A risada troca duas pessoas de lugar.', 'troca'],
    iroma: ['A garganta engole: puxa todo mundo para dentro.', 'puxa'], paranoia: ['Ele escolhe uma pessoa e não tira os olhos dela.', 'um'],
    velorio: ['A cova puxa todo mundo para dentro.', 'puxa'], papel: ['A casa troca duas pessoas de lugar.', 'troca'], sussurro: ['As bocas chamam quem está perto.', 'leva'], poco: ['O cabelo puxa todo mundo para o poço.', 'puxa'], procissao: ['A procissão leva uma pessoa junto.', 'um'], pescoco: ['A cabeça escolhe uma pessoa e se aproxima dela.', 'um'],
  };
  const regra = p => REGRA[p.j] || ['Algo estranho acontece com quem está perto.', 'leva'], num = v => typeof v === 'number' && isFinite(v);
  const limpa = p => { const o = {}; if (p.ja && typeof p.ja.im === 'string' && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(p.ja.im) && p.ja.im.length < 40000) o.ja = Object.assign({ im: p.ja.im }, p.ja.c ? { c: String(p.ja.c).slice(0, 40) } : null); if (p.cs && num(p.cs.m)) { const m = clamp(Math.round(p.cs.m), 2, 8); o.cs = { v: clamp(Math.round(p.cs.v) || 0, 0, m), m }; } if (p.ins) o.ins = 1; if (p.rg) o.rg = 1; if (p.cz) o.cz = 1; if (p.cr && typeof p.cr === 'object') o.cr = { a: String(p.cr.a || '').slice(0, 40), nm: String(p.cr.nm || 'Rasgo').slice(0, 40), ate: Math.max(0, Math.round(Number(p.cr.ate) || 0)) }; if (p.gu && typeof p.gu === 'object') o.gu = { a: String(p.gu.a || '').slice(0, 40), nm: String(p.gu.nm || 'Golpe').slice(0, 40), c: /^#[0-9a-f]{6}$/i.test(p.gu.c || '') ? p.gu.c : '#5ab8ff' }; return o; };
  const publico = l => { const o = l.filter(p => p.mj).map(p => (p.ja && p.ja.c ? Object.assign({}, p, { ja: { im: p.ja.im } }) : p)); return o.length ? o : null; };
  const de = id => (Store.scene().por || []).find(p => p.id === id), muda = (rot, id, o) => Store.tx(rot, () => Store.scn({ por: Portais.limpa(Store.scene().por.map(p => (p.id === id ? Object.assign({}, p, o) : p))) }));
  const sinal = (g, p, o) => { const s = Object.assign({ g, a: '', al: p.j, c: PORTAIS[p.j][1], c2: PORTAIS[p.j][3], r: p.r, ms: 1000, pts: [[p.x, p.y]] }, o); if (p.mj === 0) GolpeEsp.toca(s); else GolpeEsp.manda(s); };

  /* ---------------- costurar ---------------- */
  function ponto(id, ok) {
    const p = de(id); if (!p || !p.cs || p.fe || !isGM()) return; const v = p.cs.v + (ok ? 1 : -1);
    if (ok && v >= p.cs.m) { toast('Costurado! O rasgo fechou.'); Portais.fechar(id, false, !!p.cz); return; }
    muda(ok ? 'Mais um ponto na costura' : 'A costura arrebentou', id, { cs: { v: Math.max(0, v), m: p.cs.m }, r: ok ? p.r : Math.min(12, Math.round(p.r * 12.5) / 10) });
    const q = de(id); if (ok) sinal('porsai', q, { n: 1, ms: 700, bat: [[0, 'som']] }); else { sinal('porpuxa', q, { ms: 1100, bat: [[0, 'som'], [300, 'treme'], [500, 'treme']] }); toast('Falhou: a abertura cresceu.'); }
  }

  /* ---------------- a rodada: instável e a regra ---------------- */
  const pertos = p => { const sc = Store.scene(), c = sc.cell, R = (p.co ? Contagio.alvo(p, sc) : p.r + 3); return sc.tokens.filter(t => { if (t.prop || t.hidden || t.clone) return false; const [x, y] = tokC(t, sc); return p.co ? Contagio.dist(p, x / c, y / c, c) <= R : Contagio.dist({ f: p.f, an: p.an, r: p.r, x: p.x, y: p.y }, x / c, y / c, c) <= (p.f === 'fenda' ? 3 : R); }); };
  function outra(id) { const p = de(id); if (!p) return; const l = Object.keys(PORTAIS).filter(j => j !== p.j && !(Store.scene().por || []).some(q => q.j === j)), j = l[Math.floor(Math.random() * l.length)]; muda('O portal muda de dimensão', id, { j, nt: Date.now() }); sinal('porabre', de(id), { ms: 1100, bat: [[0, 'som'], [420, 'clarao'], [460, 'treme']] }); }
  function embaralha(p) {
    const tn = Store.scene().turn; if (tn.list.length < 2) return toast('Sem ordem de turnos para embaralhar.'); const l = tn.list.slice(), antes = l.map(e => e.id).join(); for (let k = 0; k < 5; k++) { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } if (l.map(e => e.id).join() !== antes) break; }
    Store.tx('O tempo embaralha a ordem', () => Store.scn({ turn: Object.assign({}, tn, { list: l, cur: tn.on ? l[0].id : tn.cur }) })); sinal('porpuxa', p, { ms: 900, bat: [[0, 'som']] }); toast('A ordem dos turnos embaralhou.', { action: 'Desfazer', run: Tools.undo });
  }
  function aplica(id) {
    const p = de(id); if (!p || p.fe || !isGM()) return; const [nome, k] = regra(p); if (k === 'ordem') return embaralha(p); let l = pertos(p); if (!l.length) return toast('Ninguém está perto do portal.'); if (k === 'um') l = [l[Math.floor(Math.random() * l.length)]]; if (k === 'troca') { if (l.length < 2) return toast('Precisa de duas pessoas perto para trocar.'); l = l.map(t => [Math.random(), t]).sort((a, b) => a[0] - b[0]).slice(0, 2).map(q => q[1]); }
    Previa.pede({ nome, de: '', ids: l.map(t => t.id), cancela: () => {}, ok: r => { Previa.desvia(r.fora, [p.x, p.y], 300); efeito(p, k, nome, l.filter(t => !r.fora.includes(t.id))); } });
  }
  function efeito(p, k, nome, l) {
    if (!l.length) return; const sc = Store.scene(), c = sc.cell, K = GolpeEsp.kit; sinal('porpuxa', p, { ms: 1100, bat: [[0, 'som'], [500, 'treme']] });
    if (k === 'leva' || k === 'um') { K.leva(nome, '', 2, l, null, Contagio.reg.COND[p.j], { org: [p.x, p.y] }); return; }
    if (k === 'troca' && l.length < 2) return toast('Uma delas escapou: ninguém trocou.');
    Store.tx(nome, () => l.forEach((t, i) => {
      const [x, y] = tokC(t, sc); if (k === 'troca') { const [X, Y] = tokC(l[1 - i], sc); K.anda(t, X, Y, K.vo(x, y, 'sai', 700)); return; }
      const g = k === 'desliza' ? Math.random() * TAU : Math.atan2(y - p.y, x - p.x) + (k === 'puxa' ? Math.PI : 0), d = k === 'puxa' ? Math.min(2 * c, Math.max(0, Math.hypot(x - p.x, y - p.y) - p.r * c * 0.4)) : 2 * c, f = Arremesso.kit.atePara(sc, x, y, x + Math.cos(g) * d, y + Math.sin(g) * d); K.anda(t, f.x, f.y, K.vo(x, y, 'reto', 650));
    })); toast(nome, { action: 'Desfazer', run: Tools.undo });
  }
  function naRodada() {
    if (!isGM()) return; for (const p of (Store.scene().por || []).slice()) { if (p.fe) continue; if (p.cr && p.cr.ate && (Store.scene().turn.round || 1) >= p.cr.ate) { Portais.fechar(p.id); continue; } if (p.ins) outra(p.id); const q = de(p.id); if (q && q.rg) { if (regra(q)[1] === 'ordem') embaralha(q); else toast('Portal: ' + regra(q)[0], { key: 'por-rg', long: true, action: 'Aplicar', run: () => aplica(q.id) }); } }
  }

  /* ---------------- a janela: o retrato de outra cena ---------------- */
  // a cena desenhada num quadro de N pontos, de um quadrado do mapa até outro. gente: com quem está à vista lá
  function retrato(sc, x0, y0, lado, N, gente) {
    const cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), c = sc.cell, W = sc.cols * c, H = sc.rows * c, k = N / (lado * c); x.imageSmoothingEnabled = false; x.fillStyle = '#0c0a14'; x.fillRect(0, 0, N, N); x.setTransform(k, 0, 0, k, -x0 * c * k, -y0 * c * k);
    let cp = null; try { cp = sc.px ? PixelMapa.canvasDe(sc) : null; } catch (e) { cp = null; } if (cp) x.drawImage(cp, 0, 0, W, H); else { x.fillStyle = (sc.bg && sc.bg.color) || '#2a3040'; x.fillRect(0, 0, W, H); }
    const im = sc.bg && sc.bg.asset ? Assets.img(sc.bg.asset) : null; if (im && im.naturalWidth) { if (sc.bg.stretch) x.drawImage(im, 0, 0, W, H); else { const dw = W * (sc.bg.scale || 1); x.drawImage(im, sc.bg.dx || 0, sc.bg.dy || 0, dw, dw * im.naturalHeight / im.naturalWidth); } }
    if (gente) for (const t of sc.tokens) { if (t.hidden || t.prop || t.esp === 1) continue; const s = (t.size || 1) * c / 2, X = t.x + s, Y = t.y + s, a = t.img ? Assets.img(t.img) : null; x.fillStyle = '#0c0a14'; x.beginPath(); x.arc(X, Y, s * 1.12, 0, TAU); x.fill(); x.save(); x.beginPath(); x.arc(X, Y, s * 0.92, 0, TAU); x.fillStyle = t.color || '#8a8aa0'; x.fill(); if (a && a.naturalWidth) { x.clip(); x.drawImage(a, X - s, Y - s, s * 2, s * 2); } x.restore(); }
    x.setTransform(1, 0, 0, 1, 0, 0); return cv;
  }
  function telaJanela(id) {
    const p = de(id); if (!p) return; const l = Store.S.order.map(i => Store.S.scenes[i]).filter(s => s && s.id !== Store.S.current); if (!l.length) return toast('Crie outra cena primeiro: a janela mostra uma cena sua.');
    const K = UI.kit, st = { c: p.ja && p.ja.c && l.some(s => s.id === p.ja.c) ? p.ja.c : l[0].id, z: '14', g: 'n', x: null, y: null }, corpo = h('div', { class: 'arr-tela pm-ja' }), NN = 460;
    const vis = () => { const sc = Store.S.scenes[st.c], L = Math.min(Number(st.z), Math.max(sc.cols, sc.rows)), x = st.x == null ? sc.cols / 2 : st.x, y = st.y == null ? sc.rows / 2 : st.y; return { sc, L, x0: clamp(x - L / 2, 0, Math.max(0, sc.cols - L)), y0: clamp(y - L / 2, 0, Math.max(0, sc.rows - L)) }; };
    const pinta = () => {
      const { sc, L, x0, y0 } = vis(), M = Math.max(sc.cols, sc.rows), cv = retrato(sc, 0, 0, M, NN, true), g = cv.getContext('2d'), k = NN / M; g.lineWidth = 3; g.strokeStyle = '#0c0a14'; g.strokeRect(x0 * k - 2, y0 * k - 2, L * k + 4, L * k + 4); g.strokeStyle = '#ffd35a'; g.strokeRect(x0 * k, y0 * k, L * k, L * k); const cv2 = document.createElement('canvas'); cv2.width = Math.round(sc.cols * k); cv2.height = Math.round(sc.rows * k); cv2.getContext('2d').drawImage(cv, 0, 0); cv2.id = 'pm-mapa';
      cv2.addEventListener('click', e => { const r = cv2.getBoundingClientRect(); st.x = (e.clientX - r.left) / r.width * sc.cols; st.y = (e.clientY - r.top) / r.height * sc.rows; pinta(); }); const pe = retrato(sc, x0, y0, L, TX, st.g === 's'); pe.className = 'pm-ver';
      corpo.replaceChildren(K.field('1. Que cena aparece?', K.inSelect('pm-cena', st.c, l.map(s => [s.id, s.name]), v => { st.c = v; st.x = st.y = null; pinta(); }), 'stack'), h('b', { class: 'ge-rot', text: '2. Clique no lugar que eles vão ver' }), h('div', { class: 'pm-dois' }, cv2, h('div', {}, pe, h('small', { text: 'Assim fica dentro do portal.' }))),
        h('div', { class: 'por-ops' }, K.field('Distância', K.seg('pm-z', st.z, [['8', 'Perto'], ['14', 'Médio'], ['24', 'Longe']], v => { st.z = v; pinta(); }), 'stack'), K.field('Mostrar quem está lá', K.seg('pm-g', st.g, [['n', 'Não'], ['s', 'Sim']], v => { st.g = v; pinta(); }), 'stack')));
    };
    pinta(); UI.modal({ title: 'Janela para outro lugar', wide: true, cls: 'pm-modal', body: corpo, actions: [p.ja ? { label: 'Tirar a janela', run: () => muda('Tirar a janela', id, { ja: undefined }) } : { label: 'Cancelar' }, { label: 'Mostrar no portal', kind: 'primary', run: () => { const { sc, L, x0, y0 } = vis(); let im = ''; try { im = retrato(sc, x0, y0, L, TX, st.g === 's').toDataURL('image/png'); } catch (e) { toast('A imagem desta cena não deixa tirar o retrato.'); return; } muda('Janela no portal', id, { ja: { c: st.c, im } }); } }] });
  }

  /* ---------------- a tela "Mais…" ---------------- */
  function abrir(id) {
    if (!isGM()) return; const corpo = h('div', { class: 'arr-tela' });
    const card = (ic, n, d, on, run, k) => h('button', { type: 'button', class: 'cm-card arr-m' + (on ? ' on' : ''), 'data-pm': k, 'aria-pressed': on ? 'true' : 'false', onclick: run }, h('span', { class: 'cm-ic', 'aria-hidden': 'true', text: ic }), h('b', { text: n + (on ? ' ✓' : '') }), h('small', { text: d }));
    const pinta = () => { const p = de(id); if (!p) return UI.closeModal(); const liga = (rot, o) => { muda(rot, id, o); pinta(); };
      corpo.replaceChildren(h('div', { class: 'arr-modos' },
        card('🪟', 'Janela para outro lugar', 'Dentro do portal aparece um pedaço de outra cena sua.', !!p.ja, () => { UI.closeModal(); setTimeout(() => telaJanela(id), 60); }, 'janela'),
        card('🪡', 'Costurar para fechar', p.cs ? 'Ligado. Os botões estão na faixa de baixo.' : 'Cada teste que passa dá um ponto. Quem falha abre mais.', !!p.cs, () => liga(p.cs ? 'Tirar a costura' : 'Costurar o portal', { cs: p.cs ? undefined : { v: 0, m: 4 } }), 'costura'),
        card('🎲', 'Instável', 'A cada rodada vira outra dimensão.', !!p.ins, () => liga('Portal instável', { ins: p.ins ? undefined : 1 }), 'instavel'),
        card('📜', 'Regra desta dimensão', regra(p)[0], !!p.rg, () => liga('A regra da dimensão', { rg: p.rg ? undefined : 1 }), 'regra'),
        card('🩹', 'Deixar cicatriz', 'Quando fechar, a marca fica nesta cena para sempre. Dá para reabrir.', !!p.cz, () => liga('Cicatriz ao fechar', { cz: p.cz ? undefined : 1 }), 'cicatriz')),
      ...(p.cs ? [UI.kit.field('Quantos pontos fecham?', UI.kit.seg('pm-m', String(p.cs.m), [['3', '3'], ['4', '4'], ['6', '6'], ['8', '8']], v => liga('Pontos da costura', { cs: { v: Math.min(p.cs.v, Number(v) - 1), m: Number(v) } })), 'stack')] : []), ...(p.ins ? [h('button', { type: 'button', class: 'btn', id: 'pm-agora', text: '🎲 Mudar de dimensão agora', onclick: () => { outra(id); pinta(); } })] : [])); };
    pinta(); const p = de(id); if (p) UI.modal({ title: 'O que este portal tem', wide: true, cls: 'pm-modal', body: corpo, actions: [{ label: 'Pronto', kind: 'primary' }] });
  }
  // na faixa de baixo
  const botoes = (p, bt) => [p.rg ? bt('pm-regra', '📜 Aplicar a regra', () => aplica(p.id)) : null, bt('pm-mais', 'Mais…', () => abrir(p.id))];
  const linha = (p, bt) => (p.cs && !p.fe ? [h('div', { class: 'ge-bs', id: 'pm-costura' }, h('span', { class: 'ge-rot', text: 'Costura' }), h('span', { class: 'pm-pts', role: 'img', 'aria-label': `${p.cs.v} de ${p.cs.m} pontos` }, Array.from({ length: p.cs.m }, (_, i) => h('i', { class: i < p.cs.v ? 'on' : '' }))), bt('pm-ok', '🪡 Passou', () => ponto(p.id, true), 'prim'), bt('pm-nao', 'Falhou', () => ponto(p.id, false)))] : []);

  /* ---------------- as cicatrizes ---------------- */
  const cicatriz = p => ({ id: uid('po'), j: p.j, f: p.f, x: p.x, y: p.y, r: p.r, an: p.an, mj: p.mj, nt: 0, fe: 1, ci: 1 }), cicatrizes = () => (Store.scene().por || []).filter(p => p.ci);
  function secCicatriz(repinta) {
    const l = cicatrizes(); if (!l.length) return null;
    return h('div', { class: 'pm-cis' }, h('b', { class: 'ge-rot', text: 'Cicatrizes nesta cena' }), l.map(p => h('div', { class: 'me-item' }, h('b', { text: (p.f === 'fenda' ? 'Fenda ' : 'Portal ') + PORTAIS[p.j][5][p.f === 'fenda' ? 1 : 0] }), h('span', { class: 'me-esp' }), h('button', { type: 'button', class: 'btn', text: 'Ver', onclick: () => { UI.closeModal(); Render.centerOn(p.x, p.y); } }),
      h('button', { type: 'button', class: 'btn', 'data-pm-reabre': p.id, text: 'Reabrir', onclick: () => { UI.closeModal(); muda('A cicatriz reabre', p.id, { fe: undefined, ci: undefined, nt: Date.now(), mj: 1 }); const q = de(p.id); if (q) sinal('porabre', q, { ms: 1100, bat: [[0, 'som'], [420, 'clarao'], [460, 'treme']] }); } }), h('button', { type: 'button', class: 'btn', text: 'Tirar', onclick: () => { Store.tx('Tirar a cicatriz', () => Store.scn({ por: Portais.limpa(Store.scene().por.filter(q => q.id !== p.id)) })); repinta(); } }))));
  }

  /* ---------------- o desenho ---------------- */
  const imgs = new Map(); function img(s) { let i = imgs.get(s); if (!i) { if (imgs.size > 12) imgs.clear(); i = new Image(); i.onload = () => Render.request(); i.src = s; imgs.set(s, i); } return i.complete && i.naturalWidth ? i : null; }
  const quad = (x, X, Y, s, cor, al) => { x.globalAlpha = al == null ? 1 : al; x.fillStyle = cor; x.fillRect(X - s / 2, Y - s / 2, s, s); };
  function risco(x, p, c, k) { const l = [], N = Math.max(5, Math.round(p.r * 2.4)), L = p.r * c * (p.f === 'fenda' ? 1 : 0.85), a = p.f === 'fenda' ? p.an : h1(p.x, p.y) * 3; for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, d = (h1(i, p.x + p.y) - 0.5) * c * 0.7 * (1 - Math.abs(u)) * k; l.push([p.x + Math.cos(a) * L * u - Math.sin(a) * d, p.y + Math.sin(a) * L * u + Math.cos(a) * d]); } return l; }
  function marca(x, p, c) {      // parada: não gasta desenho
    const P = PORTAIS[p.j], l = risco(x, p, c, 1), tr = (w, cor, al, q) => { x.globalAlpha = al; x.strokeStyle = cor; x.lineWidth = w; x.lineJoin = 'miter'; x.beginPath(); (q || l).forEach((z, i) => (i ? x.lineTo(...z) : x.moveTo(...z))); x.stroke(); };
    if (p.f !== 'fenda') { const n = Math.round(p.r * 30); for (let i = 0; i < n; i++) { const a = i / n * TAU, d = p.r * c * (0.94 + h1(i, 3) * 0.1); if (h1(i, 7) > 0.35) quad(x, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, c * (0.08 + h1(i, 9) * 0.1), i % 5 ? '#120e18' : P[1], i % 5 ? 0.6 : 0.75); } }
    for (let i = 1; i < l.length - 1; i++) { const a = h1(i, 4) * TAU, d = c * (0.4 + h1(i, 5) * 0.7), m = [l[i][0] + Math.cos(a) * d * 0.5 + c * 0.08, l[i][1] + Math.sin(a) * d * 0.5]; tr(c * 0.1, '#120e18', 0.7, [l[i], m, [l[i][0] + Math.cos(a) * d, l[i][1] + Math.sin(a) * d]]); }
    tr(c * 0.34, '#120e18', 0.8); tr(c * 0.16, P[1], 0.75); tr(c * 0.06, P[3], 0.9);
  }
  function porCima(x, p, c, t) {
    const P = PORTAIS[p.j], fen = p.f === 'fenda', im = p.ja && img(p.ja.im);
    if (im) {      // a cena do outro lado, tremendo como água
      const R = p.r * c * 0.8, H = fen ? c * Math.min(1.05, 0.4 + p.r * 0.1) : R; x.save(); x.translate(p.x, p.y); if (fen) x.rotate(p.an); x.beginPath(); if (fen) { x.moveTo(-R, 0); x.lineTo(-R * 0.5, -H); x.lineTo(R * 0.5, -H * 0.9); x.lineTo(R, 0); x.lineTo(R * 0.5, H); x.lineTo(-R * 0.5, H * 0.9); x.closePath(); } else x.arc(0, 0, R, 0, TAU); x.clip(); if (fen) x.rotate(-p.an); x.globalAlpha = 1; x.imageSmoothingEnabled = false;
      const N = TX, S = R * 2.06, f = S / N; for (let i = 0; i < N; i += 2) { const d = Math.round(Math.sin(t * 1.7 + i * 0.32) * 1.1) * f; x.drawImage(im, 0, i, N, 2, -S / 2 + d, -S / 2 + i * f, S, 2 * f + 0.5); } x.globalAlpha = 0.16; x.fillStyle = P[1]; x.fillRect(-S, -S, S * 2, S * 2); x.restore();
      if (!fen) { x.globalAlpha = 1; for (const [r, w, cor] of [[R, c * 0.14, '#0c0a14'], [R * 1.02, c * 0.07, P[3]]]) { x.strokeStyle = cor; x.lineWidth = w; x.beginPath(); x.arc(p.x, p.y, r, 0, TAU); x.stroke(); } }
    }
    if (p.cs) {      // os pontos da linha, atravessando a abertura
      const a = fen ? p.an : 0, L = p.r * c * 0.86, W = fen ? c * Math.min(1.6, 0.6 + p.r * 0.16) : 0, ca = Math.cos(a), sa = Math.sin(a), at = (u, v) => [p.x + ca * u - sa * v, p.y + sa * u + ca * v]; let ant = null;
      for (let i = 0; i < p.cs.v; i++) { const u = L * ((i + 0.5) / p.cs.m * 2 - 1), w = W || Math.sqrt(Math.max(0, p.r * c * p.r * c - u * u)) * 0.97, A = at(u - c * 0.14, -w), B = at(u + c * 0.14, w); for (const [cor, g] of [['#120e18', 0.24], ['#fff4d8', 0.12]]) { x.globalAlpha = 1; x.strokeStyle = cor; x.lineWidth = c * g; x.beginPath(); if (ant) { x.moveTo(...ant); x.lineTo(...A); } else x.moveTo(...A); x.lineTo(...B); x.stroke(); } for (const q of [A, B]) { quad(x, q[0], q[1], c * 0.26, '#120e18'); quad(x, q[0], q[1], c * 0.14, '#d83a4a'); } ant = B; }
    }
    if (p.ins) { const n = Math.floor(t * 3), js = Object.keys(PORTAIS); for (let i = 0; i < 14; i++) { const a = h1(i, n) * TAU, d = p.r * c * (0.9 + h1(n, i) * 0.55), cor = PORTAIS[js[Math.floor(h1(i, n + 7) * js.length)]][1]; quad(x, p.x + Math.cos(a) * d * (fen ? Math.abs(Math.cos(p.an)) + 0.2 : 1), p.y + Math.sin(a) * d * (fen ? Math.abs(Math.sin(p.an)) + 0.2 : 1), c * (0.1 + h1(i, 3) * 0.14), cor); } }
    x.globalAlpha = 1;
  }
  return { REGRA, limpa, publico, naRodada, ponto, outra, aplica, embaralha, pertos, telaJanela, retrato, abrir, botoes, linha, cicatriz, cicatrizes, secCicatriz, marca, porCima, muda };
})();
