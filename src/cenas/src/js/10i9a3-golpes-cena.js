/* ---------------------------------------------------------------
   10i9a3. OS GOLPES ESPECIAIS, TERCEIRA LEVA (lote 460): os que mexem com a cena inteira (Dalmo e Bruno, 25/12). O GolpeEsp
   chama GolpeCena(k) com as ferramentas dele e junta fazer, linhas, cliques e rolar com os da segunda leva (10i9a).
   · Na cena (sc.gp): blaster (o raio que não para; com d, alguém segura e ele abre em V), roda (as esferas em volta do alvo),
     umcorte (os dois parados) e runas (o círculo no céu). As mãos infernais são as correntes com st: 'maos'.
   · No token: t.orb = { n, c } (as esferas em volta de quem fez), t.pet = { n, c } (as pétalas) e t.flu (a cor; com a condição Voando).
   · A lua de sangue é um domínio do tamanho da cena (t: 'lua', r: 99).
   --------------------------------------------------------------- */
// os elementos que se juntam: [nome, cor, a marca no chão]
const ELEMENTOS = { fogo: ['Fogo', '#ff7a2a', 'queimado'], agua: ['Água', '#3f8fe8', 'poca'], raio: ['Raio', '#ffe45c', 'raio'], vento: ['Vento', '#a8f0d0', 'vento'], gelo: ['Gelo', '#9fe0ff', 'gelo'], terra: ['Terra', '#c08a50', 'cratera'], luz: ['Luz', '#fff2b0', 'luz'], sombra: ['Sombra', '#8a5ad8', 'sombra'], planta: ['Planta', '#6fd06a', 'raizes'] };
// o que nasce de cada par (em ordem alfabética): [nome, o jeito do desenho]
const UNIOES = { 'agua+fogo': ['Explosão de vapor', 0], 'fogo+vento': ['Tornado de fogo', 1], 'agua+raio': ['Tempestade elétrica', 2], 'agua+gelo': ['Avalanche', 0], 'agua+vento': ['Tufão', 1], 'fogo+raio': ['Plasma', 2], 'fogo+terra': ['Erupção', 0], 'fogo+gelo': ['Choque térmico', 0], 'gelo+vento': ['Nevasca cortante', 1], 'raio+vento': ['Ciclone de raios', 1], 'gelo+raio': ['Cristal elétrico', 2], 'raio+terra': ['Terremoto elétrico', 2], 'luz+sombra': ['Eclipse', 0], 'terra+vento': ['Tempestade de areia', 1], 'agua+planta': ['Selva viva', 0], 'fogo+planta': ['Floresta em chamas', 0], 'luz+raio': ['Julgamento', 2], 'sombra+vento': ['Vendaval sombrio', 1], 'fogo+sombra': ['Chama negra', 0], 'fogo+luz': ['Sol nascente', 0] };
const GolpeCena = k => {
  const cen = t => k.cen(t).slice(0, 2), { T, raio, manda, poe, leva, anda, vo, marcas, toast, comecar, gp, encerrar, paredes, pecas, tomba, op } = k, K = () => Arremesso.kit, HEX = /^#[0-9a-f]{6}$/i, sc0 = () => Store.scene(), ABRE = 0.44, MAXO = 12;
  const daqui = (ms, fn) => { const c = Store.S.current; return setTimeout(() => { if (Store.S.current === c) fn(); }, ms); }, perna = (n, a, b) => `${n} ${n === 1 ? a : b}`, grossura = r => (r <= 2 ? 0.4 : r >= 5 ? 1.15 : 0.7);
  const limpaConta = v => (v && typeof v === 'object' && v.n > 0 ? { n: clamp(Math.round(v.n), 1, MAXO), c: HEX.test(v.c || '') ? v.c : '#5ab8ff' } : null);
  // de (x, y) naquela direção até a beira do mapa (ou até q quadrados)
  function borda(x, y, an, q) { const sc = sc0(), c = sc.cell, W = sc.cols * c, H = sc.rows * c, ux = Math.cos(an), uy = Math.sin(an); let u = (q || 999) * c; if (ux > 1e-6) u = Math.min(u, (W - x) / ux); if (ux < -1e-6) u = Math.min(u, -x / ux); if (uy > 1e-6) u = Math.min(u, (H - y) / uy); if (uy < -1e-6) u = Math.min(u, -y / uy); u = Math.max(0, u); return [x + ux * u, y + uy * u]; }
  const faixa = (m, x0, y0, x1, y1, w, ex) => { const r = K().raspao(sc0(), x0, y0, x1, y1, w); if (!r) return null; r[0] = m; if (ex) Object.assign(r[4], ex); return r; };
  // tudo o que está na linha quebra: as paredes, as árvores e os pilares → quantos
  function destroi(x0, y0, x1, y1, w) { const c = sc0().cell; if (Math.hypot(x1 - x0, y1 - y0) < c * 0.5) return 0; const us = paredes(sc0(), x0, y0, x1, y1).slice(0, 8), arv = pecas(sc0(), x0, y0, x1, y1, c * Math.max(0.8, w)); let n = 0; for (const u of us) if (K().abreParede(sc0(), x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, Math.max(1.4, w * 1.5) * c)) n++; tomba(sc0(), arv, K().grau(x0, y0, x1, y1)); return n + arv.length; }

  /* ---------------- o blaster contínuo e quem segura ---------------- */
  // por onde o raio passa agora → { ini, fim, w, an, bra: [[x, y], [x, y]] (os dois lados do V) }
  function raioGeo(g) {
    const sc = sc0(), c = sc.cell, a = T(g.a), d = T(g.d), [ax, ay] = cen(a), w = grossura(g.r) * c, alvo = d ? cen(d) : [g.x, g.y], an = Math.atan2(alvo[1] - ay, alvo[0] - ax), m = raio(a) * 0.9, ini = [ax + Math.cos(an) * (m + w * 0.9), ay + Math.sin(an) * (m + w * 0.9)]; if (!d) return { ini, fim: alvo, w, an, bra: null };
    const L = Math.max(m, Math.hypot(alvo[0] - ax, alvo[1] - ay) - raio(d) - c * 0.35), fim = [ax + Math.cos(an) * L, ay + Math.sin(an) * L]; return { ini, fim, w, an, bra: [-1, 1].map(s => borda(fim[0], fim[1], an + s * ABRE, 11)) };
  }
  // quem está no raio; quem está atrás de quem segura fica a salvo
  function noRaio(g) {
    const sc = sc0(), G = raioGeo(g), fora = [g.a, g.d].filter(Boolean), l = K().naLinha(sc, ...G.ini, ...G.fim, G.w * 0.7, fora); if (!G.bra) return l.concat(K().noCirculo(sc, ...G.fim, G.w * 1.4, fora.concat(l.map(t => t.id))));
    for (const b of G.bra) for (const t of K().naLinha(sc, ...G.fim, ...b, G.w * 0.6, fora.concat(l.map(q => q.id)))) { const [x, y] = cen(t); let q = Math.atan2(y - G.fim[1], x - G.fim[0]) - G.an; q = Math.atan2(Math.sin(q), Math.cos(q)); if (Math.abs(q) > ABRE * 0.62) l.push(t); } return l;
  }
  function queima(g) {      // o raio abre a vala no chão e quebra o caminho
    const G = raioGeo(g), w = G.w / sc0().cell, ms = []; if (G.bra) for (const b of G.bra) { destroi(...G.fim, ...b, w); ms.push(faixa('raspao', ...G.fim, ...b, w * 1.3), faixa('queimado', ...G.fim, ...b, w * 0.8)); }
    else { destroi(...G.ini, ...G.fim, w); ms.push(faixa('raspao', ...G.ini, ...G.fim, w * 1.5), faixa('queimado', ...G.ini, ...G.fim, w * 0.9), ['cratera', ...G.fim, G.w * 1.5]); } marcas(ms, 'O blaster rasga o chão'); K().treme();
  }
  const quemLeva = (g, dn) => { const l = noRaio(g); if (l.length) leva(g.nm || 'Blaster contínuo', g.a, dn || 4, l, null, undefined, { org: cen(T(g.a)) }); return l.length; };
  const meu = kk => { const g = gp(); return g && g.k === kk && isGM() ? g : null; };
  function ligaBlaster(o, v) { const id = uid('gp'); o.depois(0, () => { if (!T(o.a.id)) return; poe(o.nome, Object.assign({ id, k: 'blaster', a: o.a.id, b: '', n: 0, p: 0, e: 3, r: o.pl.r || 3, c: o.cor, c2: o.base.c2, nm: o.pl.nm }, v)); K().treme(); }); o.depois(750, () => { const g = meu('blaster'); if (g && g.id === id) { queima(g); quemLeva(g); } }); return o.D + 1500; }
  function segura(id) { const g = meu('blaster'), t = T(id); if (!g || !t || id === g.a) return; poe('Segurar o blaster', Object.assign({}, g, { d: id, n: 0, p: 0 })); manda({ g: 'pulso', a: id, c: g.c, n: 4, ms: 600, bat: [[0, 'treme']] }); daqui(350, () => { const q = meu('blaster'); if (q && q.id === g.id && q.d === id) { queima(q); quemLeva(q); } }); }
  function aguenta() { const g = meu('blaster'); if (!g || !g.d) return; const n = g.n + 1, d = T(g.d); if (n < g.e) { poe('Aguentou', Object.assign({}, g, { n })); manda({ g: 'pulso', a: g.d, c: '#ffffff', n: 3, ms: 500, bat: [[0, 'treme']] }); return; } Store.tx('Segurou o blaster', () => Store.scn({ gp: null })); manda({ g: 'raiofim', a: g.d, c: g.c, ms: 1300, pts: [cen(d)], bat: [[0, 'clarao'], [40, 'treme']] }); toast(`${tokName(d)} segurou tudo!`, { long: true }); }
  function recua() {
    const g = meu('blaster'); if (!g || !g.d) return; const d = T(g.d), c = sc0().cell, G = raioGeo(g), [x, y] = cen(d), s = raio(d), f = K().atePara(sc0(), x, y, clamp(x + Math.cos(G.an) * c, s, sc0().cols * c - s), clamp(y + Math.sin(G.an) * c, s, sc0().rows * c - s));
    Store.tx('O blaster empurra', () => { anda(d, f.x, f.y, vo(x, y, 'reto', 350)); Store.scn({ gp: k.limpaGp(Object.assign({}, g, { p: Math.min(3, g.p + 1), nt: Date.now() })) }); }); marcas([K().raspao(sc0(), x, y, f.x, f.y, Math.max(0.6, d.size * 0.7))], 'Os pés raspam o chão'); K().treme();
  }
  function quebra() { const g = meu('blaster'); if (!g || !g.d) return; const d = T(g.d), G = raioGeo(g), [x, y] = borda(...cen(d), G.an, 8), v = Object.assign({}, g, { d: '', x, y }); poe('A defesa quebra', v); manda({ g: 'impacto', a: g.a, b: g.d, c: g.c, r: 2.2, ms: 1000, pts: [cen(d)], bat: [[0, 'clarao'], [60, 'treme']] }); daqui(300, () => { const q = meu('blaster'); if (!q || q.id !== g.id) return; queima(q); quemLeva(q, 5); }); daqui(1300, () => { const q = meu('blaster'); if (q && q.id === g.id && !q.d) encerrar(true); }); }
  function mirar(x, y) { const g = meu('blaster'); if (!g) return; poe('Virar o blaster', Object.assign({}, g, { d: '', x, y })); daqui(250, () => { const q = meu('blaster'); if (q && q.id === g.id) { queima(q); quemLeva(q); } }); }

  /* ---------------- as esferas: em volta do alvo (roda) e em volta de quem fez (órbita) ---------------- */
  const quantas = pl => clamp(Math.round(Number(pl.n) || 5), 1, MAXO);
  function maisUma(d) { const g = meu('roda'); if (g) poe('Esferas', Object.assign({}, g, { n: clamp(g.n + d, 1, MAXO) })); }
  function fecha() { const g = meu('roda'); if (!g) return; const b = T(g.b), [x, y] = cen(b), c = sc0().cell; Store.tx('As esferas fecham', () => Store.scn({ gp: null })); manda({ g: 'rodafim', a: '', b: b.id, c: g.c, n: g.n, r: raio(b) / c + 1.1, ms: 1700, pts: [[x, y]], bat: [[600, 'clarao'], [640, 'treme'], [800, 'treme']] }); daqui(640, () => { marcas([['cratera', x, y, c * (0.9 + g.n * 0.09)]], 'As esferas marcam o chão'); leva(g.nm || 'Roda de esferas', g.a, 2 + g.n / 3, [b], { [b.id]: perna(g.n, 'esfera', 'esferas') }); }); }
  function uma() { const g = meu('roda'); if (!g) return; const b = T(g.b), [x, y] = cen(b); if (g.n <= 1) return fecha(); poe('Uma esfera acerta', Object.assign({}, g, { n: g.n - 1 })); manda({ g: 'impacto', a: '', b: b.id, c: g.c, r: 0.8, ms: 600, pts: [[x, y]], bat: [[0, 'treme']] }); leva(g.nm || 'Roda de esferas', g.a, 2, [b], { [b.id]: `${perna(g.n - 1, 'esfera continua', 'esferas continuam')} em volta` }, ''); }
  const conta = (id, ch, v, rot) => Store.tx(rot, () => Store.upd('tokens', id, { [ch]: v && v.n > 0 ? limpaConta(v) : undefined }));
  const acertos = new Map(); let tAc = 0;      // os disparos seguidos viram uma janela de dano só
  function orbe(id, x, y, todas) {
    const a = T(id), sc = sc0(); if (!a || !a.orb || !isGM()) return; const c = sc.cell, { n, c: cor } = a.orb, q = todas ? n : 1, [ax, ay] = cen(a); conta(id, 'orb', { n: n - q, c: cor }, todas ? 'Disparar todas as esferas' : 'Disparar uma esfera');
    manda({ g: 'orbe', a: id, c: cor, n: q, r: n, ms: 1300 + q * 60, pts: [[ax, ay], [x, y]], bat: todas ? [[420, 'treme'], [700, 'clarao'], [760, 'treme']] : [[380, 'treme']] });
    if (todas) { daqui(760, () => { const r = c * (0.8 + n * 0.12); marcas([['cratera', x, y, r]], 'As esferas marcam o chão'); leva('Esferas em órbita', id, 1 + n / 2, K().noCirculo(sc0(), x, y, r, [id]), null, undefined, { org: [ax, ay], g: 'orbita' }); }); return; }
    const p = K().noCirculo(sc, x, y, c * 0.35, [id])[0]; daqui(390, () => marcas([['cratera', x, y, c * 0.45]], 'A esfera marca o chão')); if (!p) return; const u = acertos.get(p.id) || { n: 0, de: id }; u.n++; acertos.set(p.id, u);
    clearTimeout(tAc); tAc = daqui(1500, () => { const l = [...acertos.keys()].map(T).filter(Boolean), v = Object.fromEntries(acertos), de = [...acertos.values()][0].de; acertos.clear(); if (l.length) leva('Esferas em órbita', de, 1 + Math.max(...l.map(t => v[t.id].n)), l, Object.fromEntries(l.map(t => [t.id, perna(v[t.id].n, 'esfera', 'esferas')])), '', { g: 'orbita' }); });
  }

  /* ---------------- as pétalas ---------------- */
  function soltaPet(id, x, y) {
    const a = T(id); if (!a || !a.pet || !isGM()) return; const c = sc0().cell, { n, c: cor } = a.pet, r = 1.2 + n * 0.35, [ax, ay] = cen(a); conta(id, 'pet', null, 'Soltar as pétalas');
    manda({ g: 'petalasfim', a: id, c: cor, n, r, ms: 2900, pts: [[ax, ay], [x, y]], bat: [[0, 'som'], [1000, 'som'], [1300, 'treme'], [1600, 'som'], [1900, 'clarao'], [1940, 'treme']] });
    daqui(1950, () => { marcas([['petalas', x, y, r * c, { c: cor }], ['corte', x - r * c * 0.35, y, c], ['corte', x + r * c * 0.4, y - r * c * 0.2, c]], 'As pétalas marcam o chão'); tomba(sc0(), pecas(sc0(), x - 1, y, x + 1, y, r * c * 0.8), K().grau(ax, ay, x, y)); leva('Tempestade de pétalas', id, 1 + n / 2, K().noCirculo(sc0(), x, y, r * c, [id]), null, '', { org: [ax, ay], g: 'petalas' }); });
  }

  /* ---------------- um só corte ---------------- */
  function fimCorte(ven) {
    const g = meu('umcorte'); if (!g) return; const a = T(g.a), b = T(g.b), v = ven === 'a' ? a : b, p = ven === 'a' ? b : a, [ax, ay] = cen(a), [bx, by] = cen(b), c = sc0().cell, L = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L, m = c * 0.9, fa = K().atePara(sc0(), ax, ay, bx + ux * m, by + uy * m), fb = K().atePara(sc0(), bx, by, ax - ux * m, ay - uy * m), an = Math.atan2(uy, ux), P = ven === 'a' ? fb : fa;
    manda({ g: 'umcortefim', a: v.id, b: p.id, c: ven === 'a' ? g.c : g.c2, ms: 3600, pts: [[ax, ay], [bx, by], [P.x, P.y]], bat: [[700, 'som'], [2100, 'clarao'], [2140, 'treme']] });
    Store.tx('Um só corte', () => { Store.scn({ gp: null }); anda(a, fa.x, fa.y, vo(ax, ay, 'reto', 820, { e: 700 })); anda(b, fb.x, fb.y, vo(bx, by, 'reto', 820, { e: 700 })); });
    daqui(2140, () => { const s = borda(P.x, P.y, an + 0.5, 7), t = borda(P.x, P.y, an + 0.5 + Math.PI, 7); marcas([faixa('fenda', ...t, ...s, 0.22)], 'O corte marca o chão'); tomba(sc0(), pecas(sc0(), ...t, ...s, c * 0.5), Math.round((an + 0.5) * 180 / Math.PI + 450) % 360); }); daqui(2900, () => leva(g.nm || 'Um só corte', v.id, 5, [p], { [p.id]: `${tokName(v)} foi mais rápido` }));
  }

  /* ---------------- o céu de runas ---------------- */
  function pilar(x, y) {
    const g = meu('runas'), sc = sc0(); if (!g || !(g.n > 0)) return; const c = sc.cell, l = K().noCirculo(sc, x, y, c * 0.9, [g.a]), hs = Object.assign({}, g.h); for (const t of l) hs[t.id] = (hs[t.id] || 0) + 1;
    manda({ g: 'pilar', a: '', c: g.c, ms: 1700, r: 1.1, pts: [[x, y]], bat: [[420, 'clarao'], [460, 'treme']] }); poe('Cai um pilar de luz', Object.assign({}, g, { n: g.n - 1, h: hs })); daqui(460, () => { marcas([['cratera', x, y, c * 1.1]], 'O pilar de luz marca o chão'); destroi(x - c, y, x + c, y, 0.9); }); if (g.n - 1 <= 0) daqui(1700, fimRunas);
  }
  function fimRunas() { const g = meu('runas'); if (!g) return; Store.tx('O céu se fecha', () => Store.scn({ gp: null })); const l = Object.keys(g.h || {}).map(T).filter(Boolean); if (l.length) leva(g.nm || 'Céu de runas', g.a, 3 + Math.max(...l.map(t => g.h[t.id])), l, Object.fromEntries(l.map(t => [t.id, perna(g.h[t.id], 'pilar', 'pilares')])), undefined, { org: [g.x, g.y] }); }

  /* ---------------- no palco (e em qualquer domínio com estes enfeites) ---------------- */
  const exDom = (v, rot) => { const d = sc0().dom; if (d && isGM()) Store.tx(rot, () => Store.scn({ dom: k.limpaDom(Object.assign({}, d, { ex: Object.assign({}, d.ex, v) })) })); };
  function marionete(x, y) { const d = sc0().dom, c = sc0().cell; if (!d || !isGM()) return; manda({ g: 'marionete', a: '', c: DOMINIOS[d.t][1], r: 1.7, ms: 2000, pts: [[x, y]], bat: [[620, 'treme'], [700, 'treme']] }); daqui(640, () => { marcas([['cratera', x, y, c * 1.7]], 'A marionete marca o chão'); destroi(x - c * 1.4, y, x + c * 1.4, y, 1.4); leva('Marionete gigante', d.a, 4, K().noCirculo(sc0(), x, y, c * 1.7, [d.a]), null, undefined, { org: [x, y] }); }); }

  /* ---------------- fazer ---------------- */
  const inicia = (o, v) => { if (o.pl.cin) manda(Object.assign({}, o.base, { g: 'cinema', cin: true })); o.depois(0, () => { if (T(o.a.id) && (!o.b || T(o.b.id))) poe(o.nome, Object.assign({ id: uid('gp'), k: o.pl.g, a: o.a.id, b: o.b ? o.b.id : '', n: 0, c: o.cor, c2: o.base.c2, nm: o.pl.nm }, v)); }); return o.D + 600; };
  const abreCin = o => { if (o.pl.cin) manda(Object.assign({}, o.base, { g: 'cinema', cin: true })); };
  const fazer = {
    blaster(o) { abreCin(o); return ligaBlaster(o, { x: o.pl.x, y: o.pl.y }); },
    segurar(o) { abreCin(o); const oo = Object.assign({}, o, { a: o.b, nome: o.nome }); return ligaBlaster(oo, { d: o.a.id, x: o.ax, y: o.ay }); },
    roda(o) { return inicia(o, { n: quantas(o.pl) }); },
    orbita(o) { abreCin(o); o.depois(0, () => { const t = T(o.a.id); if (!t) return; conta(t.id, 'orb', { n: (t.orb ? t.orb.n : 0) + quantas(o.pl), c: o.cor }, o.nome); manda({ g: 'pulso', a: t.id, c: o.cor, n: 3, ms: 600, bat: [[0, 'som']] }); }); return o.D + 600; },
    petalas(o) { abreCin(o); o.depois(0, () => { const t = T(o.a.id); if (t) conta(t.id, 'pet', { n: (t.pet ? t.pet.n : 0) + 1, c: t.pet ? t.pet.c : o.cor }, o.nome); }); return o.D + 600; },
    flutuar(o) { abreCin(o); o.depois(0, () => { const t = T(o.a.id); if (!t) return; const no = !!t.flu && t.conds.includes('voando'), info = Object.assign({}, t.cinfo); delete info.voando; Store.tx(no ? 'Pousar' : 'Flutuar', () => Store.upd('tokens', t.id, no ? { flu: undefined, cinfo: info, conds: t.conds.filter(q => q !== 'voando') } : { flu: o.cor, conds: t.conds.includes('voando') ? t.conds : t.conds.concat('voando') })); manda({ g: 'pulso', a: t.id, c: o.cor, n: 2, ms: 600 }); toast(no ? `${tokName(t)} pousou.` : `${tokName(t)} está no ar. Para pousar, faça o golpe Flutuar de novo ou tire a condição Voando.`, { long: !no, action: 'Desfazer', run: Tools.undo }); }); return o.D + 500; },
    umcorte(o) { return inicia(o, {}); },
    runas(o) { return inicia(o, { x: o.pl.x, y: o.pl.y, r: o.pl.r || 3, n: 7, h: {} }); },
    infernais(o) { const tem = o.b.conds.includes('preso'); const r = inicia(o, { k: 'correntes', st: 'maos', p: tem ? 0 : 1, l: [] }); o.depois(30, () => { const b = T(o.b.id); if (!tem && b) Store.tx('Preso pelas mãos', () => Store.upd('tokens', b.id, { conds: b.conds.concat('preso') })); K().treme(); marcas([['raio', ...cen(b), o.c * 1.3]], 'O chão racha'); }); return r; },
    divide(o) {
      const { a, ax, ay, c, pl } = o, an = Math.atan2(pl.y - ay, pl.x - ax), m = raio(a) + c * 0.35, f0 = [ax + Math.cos(an) * m, ay + Math.sin(an) * m], t0 = [ax - Math.cos(an) * m, ay - Math.sin(an) * m], f1 = borda(...f0, an), t1 = borda(...t0, an + Math.PI);
      manda(Object.assign(o.base, { ms: 3000, pts: [[ax, ay], f1, t1], bat: [[0, 'som'], [900, 'clarao'], [1500, 'treme'], [1700, 'treme']] })); o.depois(1500, () => { destroi(...f0, ...f1, 0.6); destroi(...t0, ...t1, 0.6); marcas([faixa('fenda', ...f0, ...f1, 0.8), faixa('fenda', ...t0, ...t1, 0.8)], 'O corte divide o chão'); });
      o.depois(2200, () => { const l = K().naLinha(sc0(), ...t1, ...f1, c * 0.7, [a.id]); if (l.length) leva(o.nome, a.id, 5, l, null, undefined, { org: [ax, ay] }); }); return o.D + 2200;
    },
    mao(o) {      // a mão sai do chão perto de quem faz e varre até o ponto, levando quem estiver na frente
      const { a, ax, ay, c, pl, sc, D } = o, an = Math.atan2(pl.y - ay, pl.x - ax), m = raio(a) + c * 1.3, s0 = [ax + Math.cos(an) * m, ay + Math.sin(an) * m], s1 = borda(...s0, an, Math.max(2, Math.hypot(pl.x - s0[0], pl.y - s0[1]) / c)), L = Math.hypot(s1[0] - s0[0], s1[1] - s0[1]) || 1, l = K().naLinha(sc, ...s0, ...s1, c * 1.3, [a.id]);
      const vai = emp => {
        manda(Object.assign(o.base, { ms: 2700, pts: [s0, s1], bat: [[100, 'treme'], [800, 'som'], [1050, 'treme'], [1500, 'treme']] })); const de = t => clamp(((cen(t)[0] - s0[0]) * Math.cos(an) + (cen(t)[1] - s0[1]) * Math.sin(an)) / L, 0, 1); let max = 0;
        Store.tx(o.nome, () => { for (const t of l) { if (emp.ids && !emp.ids.includes(t.id)) continue; const [x, y] = cen(t), f = Empurrao.destino(t, x, y, emp, s0), e = D + 850 + de(t) * 650, d = e + clamp(260 + Math.hypot(f.x - x, f.y - y) / c * 60, 300, 900); max = Math.max(max, d); anda(t, f.x, f.y, vo(x, y, emp.q === 0 ? 'reto' : 'rola', d, { e })); } });
        o.depois(300, () => marcas([['cratera', ...s0, c * 1.4], ['veias', ...s0, c * 2.6, { c: o.cor }]], 'A mão rasga o chão')); o.depois(1500, () => { destroi(...s0, ...s1, 1.3); marcas([faixa('raspao', ...s0, ...s1, 2.2)], 'A mão varre o chão'); }); daqui(Math.max(max, D + 1700), () => leva(o.nome, a.id, 4, l, null, undefined, { jv: 1 }));
      };
      if (!l.length) vai({ q: 0 }); else Empurrao.abrir({ ids: l.map(t => t.id), q: Math.min(8, Math.max(2, Math.round(L / c * 0.6))), dir: Math.round((an * 180 / Math.PI + 360) % 360 / 45) * 45 % 360, org: s0, bt: 'Fazer o golpe', cancela: () => toast('O golpe foi cancelado.'), ok: vai }); return 1;
    },
    lua(o) { k.telaDominio(o.a, o.pl.nm || 'Lua de sangue', null, v => { o.paga(); manda(Object.assign({}, o.base, { g: 'cinema', cin: true, nm: v.nm, c: '#e04848', bat: [[0, 'treme']] })); daqui(1500, () => { if (!T(o.a.id)) return; const [x, y] = cen(T(o.a.id)), c = sc0().cell, ms = []; Store.tx('A lua de sangue', () => Store.scn({ dom: k.limpaDom(Object.assign({ id: uid('do'), a: o.a.id, x: Math.round(x), y: Math.round(y), nt: Date.now() }, v)) })); ms.push(['veias', x, y, c * 4, { c: '#d02430' }]); for (let i = 0; i < 4; i++) { const a = i * 1.57 + Math.random(), [X, Y] = borda(x, y, a, 7 + Math.random() * 5); ms.push(['veias', X, Y, c * (2 + Math.random() * 1.5), { c: '#d02430' }]); } marcas(ms, 'O chão racha em veias'); K().treme(); }); }, 'lua', o.pl.dom); return 0; },
    uniao(o) { telaUniao(o, v => { o.paga(); const [A, B] = v.map(e => ELEMENTOS[e]), u = uniao(...v), r = clamp(Number(o.pl.r) || 3, 2, 5), { x, y } = o.pl, c = o.c, al = T(o.pl.al), E = k.CIN; if (!T(o.a.id) || !al) return;
      manda(Object.assign(o.base, { cin: true, al: al.id, nm: o.pl.nm || u[0], c: A[1], c2: B[1], n: u[1], r, ms: 3400, pts: [cen(T(o.a.id)), cen(al), [x, y]], bat: [[200, 'som'], [1100, 'clarao'], [1150, 'treme'], [1700, 'treme'], [2300, 'treme']] }));
      daqui(E + 1500, () => { marcas([A, B].map((q, i) => [q[2], x + (i ? c * 0.4 : 0), y, r * c * (i ? 0.75 : 1)]).concat(u[1] === 0 ? [['cratera', x, y, c * r * 0.6]] : []), 'Os dois poderes marcam o chão'); }); daqui(E + 2500, () => leva(o.pl.nm || u[0], o.a.id, 5, K().noCirculo(sc0(), x, y, r * c, [o.a.id, al.id]), null, undefined, { org: [x, y] })); }); return 0; },
  };
  const uniao = (a, b) => UNIOES[[a, b].sort().join('+')] || [a === b ? `${ELEMENTOS[a][0]} em dobro` : `${ELEMENTOS[a][0]} e ${ELEMENTOS[b][0]}`, a === 'vento' || b === 'vento' ? 1 : a === 'raio' || b === 'raio' ? 2 : 0];
  function telaUniao(o, ok) {
    const v = ['fogo', 'vento'], corpo = h('div', { class: 'arr-tela ge-tela' }), nomes = [tokName(o.a), tokName(T(o.pl.al))];
    const pinta = () => corpo.replaceChildren(...[0, 1].map(i => UI.kit.field(`O poder de ${nomes[i]}`, h('div', { class: 'gd-temas' }, Object.entries(ELEMENTOS).map(([id, e]) => h('button', { type: 'button', class: 'gd-t gu-e' + (v[i] === id ? ' on' : ''), 'data-el': i + id, 'aria-pressed': v[i] === id ? 'true' : 'false', style: { '--gd': e[1], '--ge': e[1] }, onclick: () => { v[i] = id; pinta(); } }, e[0]))), 'stack')), h('p', { class: 'gu-r', id: 'gu-r', text: `Vira: ${uniao(...v)[0]}` }));
    pinta(); UI.modal({ title: 'Combinar poderes', wide: true, cls: 'arr-modal ge-modal', body: corpo, actions: [{ label: 'Cancelar' }, { label: 'Fazer o golpe', kind: 'primary', run: () => ok(v.slice()) }] });
  }
  function rolar(g) {
    const vale = fn => r => { const q = gp(); if (q && q.id === g.id && q.n === g.n && q.p === g.p) fn(r.venceu); };
    if (g.k === 'umcorte') Ataque.disputar(T(g.a), T(g.b), { nome: g.nm || 'Um só corte', aoFim: vale(v => fimCorte(v ? 'a' : 'b')) }); if (g.k === 'blaster' && g.d) Ataque.disputar(T(g.d), T(g.a), { nome: 'Segurar o blaster', aoFim: vale(v => (v ? aguenta() : recua())) });
  }

  /* ---------------- o painel ---------------- */
  const estado = sc => sc.tokens.filter(t => t.orb || t.pet).map(t => [t.id, tokName(t), t.orb, t.pet, ownsTok(t)]);
  function linhas(bt, gm) {
    const sc = sc0(), g = gp(sc), out = [], bs = (...l) => h('div', { class: 'ge-bs' }, ...l), tit = (a, b) => h('div', { class: 'ge-tit' }, h('b', { text: a }), b ? h('span', { text: b }) : null);
    const pips = (n, de) => h('span', { class: 'ge-pip gp-e', role: 'img', 'aria-label': `${n} de ${de}` }, Array.from({ length: de }, (_, i) => h('i', { class: i < n ? 'on' : '' })));
    if (g) {
      const A = tokName(T(g.a)), B = g.b && T(g.b) ? tokName(T(g.b)) : '', D = g.d && T(g.d) ? tokName(T(g.d)) : '';
      if (g.k === 'blaster' && !D) out.push(tit(g.nm || `${A} não para de atirar`), gm ? bs(bt('gb-seg', 'Alguém segura…', () => comecar({ g: 'segurablaster', passos: ['a'], c: g.c }), 'prim'), bt('gb-leva', 'Quem está no raio leva', () => { if (!quemLeva(gp())) toast('Ninguém está no raio.'); }), bt('gb-vira', 'Virar o raio…', () => comecar({ g: 'mirablaster', a: g.a, passos: ['p'], c: g.c })), bt('ge-fim', 'Parar', () => encerrar(true), 'fraco')) : null);
      if (g.k === 'blaster' && D) out.push(h('div', { class: 'ge-placar' }, h('span', { text: `${D} segura o blaster` }), pips(g.n, g.e)), gm ? bs(bt('ge-rola', 'Rolar a disputa', () => rolar(g), 'prim'), bt('gb-ag', 'Aguentou', aguenta), bt('gb-re', 'Recuou', recua), bt('gb-qu', 'Quebrou a defesa', quebra), bt('ge-fim', 'Parar', () => encerrar(true), 'fraco')) : null, gm ? bs(h('span', { class: 'ge-rot', text: `Precisa aguentar ${perna(g.e, 'vez', 'vezes')}` }), bt('gb-e0', '−', () => poe('Quantas vezes', Object.assign({}, g, { e: Math.max(g.n + 1, g.e - 1) }))), bt('gb-e1', '+', () => poe('Quantas vezes', Object.assign({}, g, { e: Math.min(8, g.e + 1) })))) : null);
      if (g.k === 'roda') out.push(tit(`${perna(g.n, 'esfera', 'esferas')} em volta de ${B}`), gm ? bs(bt('gr-fecha', 'Fechar todas', fecha, 'prim'), bt('gr-uma', 'Uma acerta', uma), bt('gr-0', '−', () => maisUma(-1)), bt('gr-1', '+', () => maisUma(1)), bt('ge-fim', 'Parar', () => encerrar(true), 'fraco')) : null);
      if (g.k === 'umcorte') out.push(tit(g.nm || 'Um só corte', `${A} e ${B}, parados. Ninguém respira.`), gm ? bs(bt('ge-rola', 'Rolar a disputa', () => rolar(g), 'prim'), bt('ge-va', `${A} corta`, () => fimCorte('a')), bt('ge-vb', `${B} corta`, () => fimCorte('b')), bt('ge-fim', 'Parar', () => encerrar(), 'fraco')) : null);
      if (g.k === 'runas') out.push(tit(g.nm || 'Céu de runas', perna(g.n, 'pilar no céu', 'pilares no céu')), gm || ownsTok(T(g.a)) ? bs(gm ? bt('gu-cai', 'Derrubar um a um…', () => comecar({ g: 'pilar', a: g.a, passos: ['p'], c: g.c }), 'prim') : null, gm ? bt('ge-fim', 'Acabar', fimRunas) : null) : null);
    }
    for (const t of sc.tokens) {
      if (!(gm || ownsTok(t)) || !(t.orb || t.pet)) continue; const n = tokName(t);
      if (t.orb) out.push(h('div', { class: 'ge-carga', 'data-orb': t.id }, h('b', { text: `${n}: ${perna(t.orb.n, 'esfera', 'esferas')}` }), bt('', 'Disparar uma a uma…', () => comecar({ g: 'orbe', a: t.id, passos: ['p'], c: t.orb.c }), 'prim'), bt('', 'Disparar todas…', () => comecar({ g: 'orbes', a: t.id, passos: ['p'], c: t.orb.c })), gm ? bt('', '−', () => conta(t.id, 'orb', { n: t.orb.n - 1, c: t.orb.c }, 'Menos uma esfera')) : null, gm ? bt('', '+', () => conta(t.id, 'orb', { n: t.orb.n + 1, c: t.orb.c }, 'Mais uma esfera')) : null));
      if (t.pet) out.push(h('div', { class: 'ge-carga', 'data-pet': t.id }, h('b', { text: `${n}: ${perna(t.pet.n, 'pétala', 'pétalas')}` }), gm ? bt('', 'Aparou: +1', () => conta(t.id, 'pet', { n: t.pet.n + 1, c: t.pet.c }, 'Mais uma pétala')) : null, bt('', 'Soltar todas…', () => comecar({ g: 'soltapetalas', a: t.id, passos: ['p'], c: t.pet.c }), 'prim'), gm ? bt('', 'Tirar', () => conta(t.id, 'pet', null, 'Tirar as pétalas'), 'fraco') : null));
    }
    const d = sc.dom; if (d && gm && (d.ex || d.t === 'palco')) { const ex = d.ex || {}; out.push(bs(bt('gp-hol', ex.hol ? 'Apagar o holofote' : 'Holofote em alguém…', () => (ex.hol ? exDom({ hol: '' }, 'Apagar o holofote') : comecar({ g: 'holofote', passos: ['b'], c: '#fff2b0' }))), ex.gig ? bt('gp-gig', 'A marionete gigante ataca…', () => comecar({ g: 'marionete', a: d.a, passos: ['p'], c: '#e8b04a' })) : null)); }
    return out.filter(Boolean);
  }
  // os cliques; o jogador dono dispara as esferas e as pétalas dele sem pedir de novo
  const direto = new Set(['orbe', 'orbes', 'soltapetalas']);
  function dispara(g, id, x, y) { if (g === 'soltapetalas') soltaPet(id, x, y); else orbe(id, x, y, g === 'orbes'); }
  const cliques = { segurablaster: m => segura(m.a), mirablaster: m => mirar(m.x, m.y), holofote: m => exDom({ hol: m.b }, 'Holofote'), marionete: m => marionete(m.x, m.y), pilar: m => { const g = gp(), n = g && g.k === 'runas' ? g.n - 1 : 0; pilar(m.x, m.y); if (n > 0) comecar({ g: 'pilar', a: m.a, passos: ['p'], c: m.c }); } };
  for (const q of direto) cliques[q] = m => { const t = T(m.a), n = t && t.orb ? t.orb.n - 1 : 0; if (isGM()) dispara(q, m.a, m.x, m.y); else if (Nuvem.pedirArr) Nuvem.pedirArr({ t: 'gol', g: q, de: m.a, x: Math.round(m.x), y: Math.round(m.y) }); if (q === 'orbe' && n > 0) comecar({ g: 'orbe', a: m.a, passos: ['p'], c: m.c }); };
  void op;
  return { fazer, linhas, estado, cliques, rolar, direto, dispara, limpaConta, raioGeo, noRaio, segura, aguenta, recua, quebra, mirar, fecha, uma, maisUma, orbe, soltaPet, fimCorte, pilar, fimRunas, exDom, marionete };
};
