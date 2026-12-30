/* ---------------------------------------------------------------
   10i9a3. OS GOLPES ESPECIAIS, TERCEIRA LEVA (lote 460): os que mexem com a cena inteira (Dalmo e Bruno, 25/12). O GolpeEsp
   chama GolpeCena(k) com as ferramentas dele e junta fazer, linhas, cliques e rolar com os da segunda leva (10i9a).
   · Na cena (sc.gp): blaster (o raio que não para; com d, alguém segura e ele abre em V), umcorte (os dois parados) e runas (o círculo no céu). As mãos infernais são as correntes com st: 'maos'.
   · No token: t.orb = { n, c } (as esferas em volta de quem fez), t.pet = { n, c } (as pétalas) e t.flu (a cor; com a condição Voando).
   · A lua de sangue é um domínio do tamanho da cena (t: 'lua', r: 99).
   --------------------------------------------------------------- */
const GolpeCena = k => {
  const setTimeout = (fn, ms) => window.setTimeout(Previa.prende(fn), ms);      // (lote 467) cada relógio lembra de qual golpe ele é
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
  // os dois lados do V: crescem 2 quadrados a cada recuo
  const bracos = (fim, an, g) => [-1, 1].map(s => borda(fim[0], fim[1], an + s * ABRE, 11 + (g.p || 0) * 2));
  function raioGeo(g, em) {      // em: onde quem segura aparece agora (o desenho, enquanto ele é arrastado)
    const sc = sc0(), c = sc.cell, a = T(g.a), d = T(g.d), [ax, ay] = cen(a), w = grossura(g.r) * c, alvo = d ? em || cen(d) : [g.x, g.y], an = Math.atan2(alvo[1] - ay, alvo[0] - ax), m = raio(a) * 0.9, ini = [ax + Math.cos(an) * (m + w * 0.9), ay + Math.sin(an) * (m + w * 0.9)]; const esc = Escudos.entre([ax, ay], d ? [alvo[0] - Math.cos(an) * raio(d), alvo[1] - Math.sin(an) * raio(d)] : alvo, g.at ? [g.at] : null); if (esc) return { ini, fim: [esc.x, esc.y], w, an, bra: null, esc }; if (!d) return { ini, fim: alvo, w, an, bra: null };      // (lote 510) o escudo no caminho segura o raio na borda
    const L = Math.max(m, Math.hypot(alvo[0] - ax, alvo[1] - ay) - raio(d) - c * 0.35), fim = [ax + Math.cos(an) * L, ay + Math.sin(an) * L]; return { ini, fim, w, an, bra: bracos(fim, an, g) };
  }
  // quem está no raio; quem está atrás de quem segura fica a salvo
  function noRaio(g) {
    const sc = sc0(), G = raioGeo(g), fora = [g.a, g.d].filter(Boolean), l = K().naLinha(sc, ...G.ini, ...G.fim, G.w * 0.7, fora).filter(t => !G.esc || !Escudos.entre(cen(T(g.a)), cen(t), g.at ? [g.at] : null)); if (G.esc) return l; if (!G.bra) return l.concat(K().noCirculo(sc, ...G.fim, G.w * 1.4, fora.concat(l.map(t => t.id))));
    for (const b of G.bra) for (const t of K().naLinha(sc, ...G.fim, ...b, G.w * 0.6, fora.concat(l.map(q => q.id)))) { const [x, y] = cen(t); let q = Math.atan2(y - G.fim[1], x - G.fim[0]) - G.an; q = Math.atan2(Math.sin(q), Math.cos(q)); if (Math.abs(q) > ABRE * 0.62) l.push(t); } return l;
  }
  function queima(g) {      // o raio abre a vala no chão e quebra o caminho
    const G = raioGeo(g), w = G.w / sc0().cell, ms = []; if (G.bra) for (const b of G.bra) { destroi(...G.fim, ...b, w); ms.push(faixa('raspao', ...G.fim, ...b, w * 1.3), faixa('queimado', ...G.fim, ...b, w * 0.8)); }
    else { destroi(...G.ini, ...G.fim, w); ms.push(faixa('raspao', ...G.ini, ...G.fim, w * 1.5), faixa('queimado', ...G.ini, ...G.fim, w * 0.9), ['cratera', ...G.fim, G.w * 1.5]); } marcas(ms, 'O blaster rasga o chão'); K().treme(); if (G.esc) daqui(350, () => bateEscudo(g.id));
  }
  // (lote 510) o blaster contra o escudo: o painel do mestre; quebrou ou passou, o raio segue
  function bateEscudo(id) { const g = k.gps().find(q => q.id === id); if (!g || !isGM()) return; const G = raioGeo(g); if (!G.esc) return; Escudos.bateu({ e: G.esc.e.id, x: G.esc.x, y: G.esc.y, an: G.an, tp: 0, c: g.c, el: g.ea || '', nome: g.nm || 'O blaster', de: g.a, gp: g.id, dn: 4 }); }
  function passouEscudo(id, at) { Previa.com(id, () => { const g = k.gps().find(q => q.id === id); if (!g || !isGM()) return; if (at) poe('Atravessa o escudo', Object.assign({}, g, { at })); daqui(at ? 200 : 400, () => { const q = k.gps().find(z => z.id === id); if (q) { queima(q); quemLeva(q, at ? 4 : 2); } }); }); }
  const semEscudo = id => Previa.com(id, () => encerrar(true));
  const quemLeva = (g, dn) => { const l = noRaio(g); if (l.length) leva(g.nm || 'Blaster contínuo', g.a, dn || 4, l, null, undefined, { org: cen(T(g.a)) }); return l.length; };
  const meu = kk => { const g = gp(); return g && g.k === kk && isGM() ? g : null; };
  function ligaBlaster(o, v) { const id = uid('gp'); Previa.foca(id); o.depois(0, () => { if (!T(o.a.id)) return; poe(o.nome, Object.assign({ id, k: 'blaster', a: o.a.id, b: '', n: 0, p: 0, e: 3, r: o.pl.r || 3, c: o.cor, c2: o.base.c2, nm: o.pl.nm, ea: elDe(o.pl) }, v)); K().treme(); }); o.depois(750, () => { const g = meu('blaster'); if (g && g.id === id) { queima(g); quemLeva(g); } }); return o.D + 1500; }
  function segura(id) { const g = meu('blaster'), t = T(id); if (!g || !t || id === g.a) return; poe('Segurar o blaster', Object.assign({}, g, { d: id, n: 0, p: 0 })); manda({ g: 'pulso', a: id, c: g.c, n: 4, ms: 600, bat: [[0, 'treme']] }); daqui(350, () => { const q = meu('blaster'); if (q && q.id === g.id && q.d === id) { queima(q); quemLeva(q); } }); }
  function aguenta() { const g = meu('blaster'); if (!g || !g.d) return; const n = g.n + 1, d = T(g.d); if (n < g.e) { poe('Aguentou', Object.assign({}, g, { n })); manda({ g: 'pulso', a: g.d, c: '#ffffff', n: 3, ms: 500, bat: [[0, 'treme']] }); return; } Store.tx('Segurou o blaster', () => Store.scn(k.semGp())); manda({ g: 'raiofim', a: g.d, c: g.c, ms: 1300, pts: [cen(d)], bat: [[0, 'clarao'], [40, 'treme']] }); toast(`${tokName(d)} segurou tudo!`, { long: true }); }
  /* recuou: os pés raspam e o V vem junto, rasgando o chão. A cada recuo os braços ficam mais compridos: um V gigante (lote 462) */
  function recua(q) {
    const g = meu('blaster'); if (!g || !g.d) return; q = clamp(Math.round(Number(q) || 1), 1, 6); const d = T(g.d), c = sc0().cell, G = raioGeo(g), [x, y] = cen(d), s = raio(d), f = K().atePara(sc0(), x, y, clamp(x + Math.cos(G.an) * c * q, s, sc0().cols * c - s), clamp(y + Math.sin(G.an) * c * q, s, sc0().rows * c - s)), ms = 260 + q * 190, pas = q + 1, g2 = Object.assign({}, g, { p: Math.min(12, g.p + q) }), dx = f.x - x, dy = f.y - y;
    Store.tx('O blaster arrasta', () => { anda(d, f.x, f.y, vo(x, y, 'reto', ms)); Store.scn(k.comGp(Object.assign({}, g2, { nt: Date.now() }))); }); K().treme(); if (Math.hypot(dx, dy) < c * 0.2) return;
    const w = G.w / c; for (let i = 1; i <= pas; i++) daqui(ms * i / pas, () => {
      const u = i / pas, v = (i - 1) / pas, ap = [G.fim[0] + dx * u, G.fim[1] + dy * u], bra = bracos(ap, G.an, g2), ms2 = [K().raspao(sc0(), x + dx * v, y + dy * v, x + dx * u, y + dy * u, Math.max(0.7, d.size * 0.8))];
      for (const b of bra) { ms2.push(faixa('raspao', ...ap, ...b, w * 1.5)); if (i === pas) { destroi(...ap, ...b, w); ms2.push(faixa('queimado', ...ap, ...b, w * 0.8)); } } marcas(ms2, 'O V rasga o chão'); K().treme();
    }); daqui(ms + 120, () => { const z = meu('blaster'); if (z && z.id === g.id && z.d) quemLeva(z); });
  }
  function quebra() { const g = meu('blaster'); if (!g || !g.d) return; const d = T(g.d), G = raioGeo(g), [x, y] = borda(...cen(d), G.an, 8), v = Object.assign({}, g, { d: '', x, y }); poe('A defesa quebra', v); manda({ g: 'impacto', a: g.a, b: g.d, c: g.c, r: 2.2, ms: 1000, pts: [cen(d)], bat: [[0, 'clarao'], [60, 'treme']] }); daqui(300, () => { const q = meu('blaster'); if (!q || q.id !== g.id) return; queima(q); quemLeva(q, 5); }); daqui(1300, () => { const q = meu('blaster'); if (q && q.id === g.id && !q.d) encerrar(true); }); }
  function mirar(x, y) { const g = meu('blaster'); if (!g) return; poe('Virar o blaster', Object.assign({}, g, { d: '', x, y })); daqui(250, () => { const q = meu('blaster'); if (q && q.id === g.id) { queima(q); quemLeva(q); } }); }

  /* ---------------- as esferas: em volta do alvo (roda) e em volta de quem fez (órbita) ---------------- */
  const quantas = pl => clamp(Math.round(Number(pl.n) || 5), 1, MAXO);
  const conta = (id, ch, v, rot) => Store.tx(rot, () => Store.upd('tokens', id, { [ch]: v && v.n > 0 ? limpaConta(v) : undefined }));
  const acertos = new Map(); let tAc = 0;      // os disparos seguidos viram uma janela de dano só
  function orbe(id, x, y, todas) {
    const a = T(id), sc = sc0(); if (!a || !a.orb || !isGM()) return; const c = sc.cell, { n, c: cor } = a.orb, q = todas ? n : 1, [ax, ay] = cen(a); conta(id, 'orb', { n: n - q, c: cor }, todas ? 'Disparar todas as esferas' : 'Disparar uma esfera');
    const se = Escudos.entre([ax, ay], [x, y]); if (se) { x = se.x; y = se.y; daqui(todas ? 760 : 390, () => Escudos.bateu({ e: se.e.id, x, y, an: se.an, tp: 1, c: cor, nome: 'Esferas em órbita', de: id, dn: todas ? 1 + n / 2 : 2 })); }      // (lote 510)
    manda({ g: 'orbe', a: id, c: cor, n: q, r: n, ms: 1300 + q * 60, pts: [[ax, ay], [x, y]], bat: todas ? [[420, 'treme'], [700, 'clarao'], [760, 'treme']] : [[380, 'treme']] });
    if (todas) { daqui(760, () => { const r = c * (0.8 + n * 0.12); marcas([['cratera', x, y, r]], 'As esferas marcam o chão'); leva('Esferas em órbita', id, 1 + n / 2, K().noCirculo(sc0(), x, y, r, [id]), null, undefined, { org: [ax, ay], g: 'orbita' }); }); return; }
    const p = K().noCirculo(sc, x, y, c * 0.35, [id])[0]; daqui(390, () => marcas([['cratera', x, y, c * 0.45]], 'A esfera marca o chão')); if (!p) return; const u = acertos.get(p.id) || { n: 0, de: id }; u.n++; acertos.set(p.id, u);
    clearTimeout(tAc); tAc = daqui(1500, () => { const l = [...acertos.keys()].map(T).filter(Boolean), v = Object.fromEntries(acertos), de = [...acertos.values()][0].de; acertos.clear(); if (l.length) leva('Esferas em órbita', de, 1 + Math.max(...l.map(t => v[t.id].n)), l, Object.fromEntries(l.map(t => [t.id, perna(v[t.id].n, 'esfera', 'esferas')])), '', { g: 'orbita', sd: 1 }); });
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
    Store.tx('Um só corte', () => { Store.scn(k.semGp()); anda(a, fa.x, fa.y, vo(ax, ay, 'reto', 820, { e: 700 })); anda(b, fb.x, fb.y, vo(bx, by, 'reto', 820, { e: 700 })); });
    daqui(2140, () => { const s = borda(P.x, P.y, an + 0.5, 7), t = borda(P.x, P.y, an + 0.5 + Math.PI, 7); marcas([faixa('fenda', ...t, ...s, 0.22)], 'O corte marca o chão'); tomba(sc0(), pecas(sc0(), ...t, ...s, c * 0.5), Math.round((an + 0.5) * 180 / Math.PI + 450) % 360); }); daqui(2900, () => leva(g.nm || 'Um só corte', v.id, 5, [p], { [p.id]: `${tokName(v)} foi mais rápido` }, undefined, { sd: 1 }));
  }

  /* ---------------- o céu de runas ---------------- */
  function pilar(x, y) {
    const g = meu('runas'), sc = sc0(); if (!g || !(g.n > 0)) return; const c = sc.cell, l = K().noCirculo(sc, x, y, c * 0.9, [g.a]), hs = Object.assign({}, g.h); for (const t of l) hs[t.id] = (hs[t.id] || 0) + 1;
    manda({ g: 'pilar', a: '', c: g.c, ms: 1700, r: 1.1, pts: [[x, y]], bat: [[420, 'clarao'], [460, 'treme']] }); poe('Cai um pilar de luz', Object.assign({}, g, { n: g.n - 1, h: hs })); daqui(460, () => { marcas([['cratera', x, y, c * 1.1]], 'O pilar de luz marca o chão'); destroi(x - c, y, x + c, y, 0.9); }); if (g.n - 1 <= 0) daqui(1700, fimRunas);
  }
  function fimRunas() { const g = meu('runas'); if (!g) return; Store.tx('O céu se fecha', () => Store.scn(k.semGp())); const l = Object.keys(g.h || {}).map(T).filter(Boolean); if (l.length) leva(g.nm || 'Céu de runas', g.a, 3 + Math.max(...l.map(t => g.h[t.id])), l, Object.fromEntries(l.map(t => [t.id, perna(g.h[t.id], 'pilar', 'pilares')])), undefined, { org: [g.x, g.y], sd: 1 }); }

  /* ---------------- no palco (e em qualquer domínio com estes enfeites) ---------------- */
  const qualDom = id => { const l = sc0().doms || []; return l.find(q => q.id === id) || l[l.length - 1]; }, exDom = (v, rot, id) => { const d = qualDom(id); if (d && isGM()) Store.tx(rot, () => Store.scn(k.poeDom(Object.assign({}, d, { ex: Object.assign({}, d.ex, v) })))); };
  function marionete(x, y, id) { const d = qualDom(id), c = sc0().cell; if (!d || !isGM()) return; manda({ g: 'marionete', a: '', c: DOMINIOS[d.t][1], r: 1.7, ms: 2000, pts: [[x, y]], bat: [[620, 'treme'], [700, 'treme']] }); daqui(640, () => { marcas([['cratera', x, y, c * 1.7]], 'A marionete marca o chão'); destroi(x - c * 1.4, y, x + c * 1.4, y, 1.4); leva('Marionete gigante', d.a, 4, K().noCirculo(sc0(), x, y, c * 1.7, [d.a]), null, undefined, { org: [x, y] }); }); }

  /* ---------------- fazer ---------------- */
  const inicia = (o, v) => { const id = uid('gp'); Previa.foca(id); if (o.pl.cin) manda(Object.assign({}, o.base, { g: 'cinema', cin: true })); o.depois(0, () => { if (T(o.a.id) && (!o.b || T(o.b.id))) poe(o.nome, Object.assign({ id, k: o.pl.g, a: o.a.id, b: o.b ? o.b.id : '', n: 0, c: o.cor, c2: o.base.c2, nm: o.pl.nm }, v)); }); return o.D + 600; };
  const abreCin = o => { if (o.pl.cin) manda(Object.assign({}, o.base, { g: 'cinema', cin: true })); };
  /* (lote 463) por onde passa o corte que divide a cena → [[de, até], …]. x0, y0: de onde ele vem (sem eles, sai de quem faz);
     fim: vai até o fim do mapa ou para no clique */
  function linhaDivide(pl, a) {
    const c = sc0().cell, [ax, ay] = cen(a), solto = pl.x0 != null, fim = pl.fim != null ? pl.fim : !solto, [ox, oy] = solto ? [pl.x0, pl.y0] : [ax, ay], an = Math.atan2(pl.y - oy, pl.x - ox), q = fim ? 0 : Math.max(1, Math.hypot(pl.x - ox, pl.y - oy) / c);
    if (solto) return [[[ox, oy], borda(ox, oy, an, q)]]; const m = raio(a) + c * 0.35, f0 = [ax + Math.cos(an) * m, ay + Math.sin(an) * m]; return [[f0, fim ? borda(...f0, an) : borda(...f0, an, Math.max(0.8, q - m / c))]];      // (nasce na frente de quem faz: o chão embaixo dele fica inteiro)
  }
  // a área da pancada: um V na frente de quem bate, de 2 a 14 quadrados
  function leque(a, x, y) { const c = sc0().cell, [ax, ay] = cen(a), an = Math.atan2(y - ay, x - ax), m = raio(a) * 0.8; return { x: ax + Math.cos(an) * m, y: ay + Math.sin(an) * m, an, A: 0.55, R: clamp(Math.hypot(x - ax, y - ay) - m, c * 2, c * 14) }; }
  const noLeque = (a, G) => sc0().tokens.filter(t => { if (t.prop || t.id === a.id || Previa.escapou(t.id) || (t.conds || []).includes('banido') || Espiritual.longe(t) || Espiritual.naoAlcanca(a, t)) return false; const [x, y] = cen(t), s = raio(t) * 0.8, d = Math.hypot(x - G.x, y - G.y); if (d > G.R + s) return false; let q = Math.atan2(y - G.y, x - G.x) - G.an; q = Math.abs(Math.atan2(Math.sin(q), Math.cos(q))); return q <= G.A || d * Math.sin(Math.min(Math.PI / 2, q - G.A)) <= s; });
  // (lote 467) por onde a mão do pacto varre
  const daMao = (pl, a) => { const c = sc0().cell, [ax, ay] = cen(a), an = Math.atan2(pl.y - ay, pl.x - ax), m = raio(a) + c * 1.3, s0 = [ax + Math.cos(an) * m, ay + Math.sin(an) * m]; return { an, s0, s1: borda(...s0, an, Math.max(2, Math.hypot(pl.x - s0[0], pl.y - s0[1]) / c)) }; };
  const naMao = (pl, a) => { const q = daMao(pl, a); return K().naLinha(sc0(), ...q.s0, ...q.s1, sc0().cell * 1.3, [a.id]); }, raioStomp = (pl, a) => clamp(Number(pl.r) || 3, 2, 6) + 0.5 + (a.size || 1) / 2;
  const fazer = {
    /* (lote 467) a pancada no chão: ergue os braços, bate com as duas mãos e o chão racha em volta, em 7 direções */
    stomp(o) {
      const { a, ax, ay, c, pl, D } = o, r = raioStomp(pl, a), l = K().noCirculo(sc0(), ax, ay, r * c, [a.id]), emp = pl.emp || {}, ini = Math.random() * TAU, B = 620, fendas = Array.from({ length: 7 }, (_, i) => { const an = ini + i / 7 * TAU + (Math.random() - 0.5) * 0.4, m = raio(a) + c * 0.2; return [[ax + Math.cos(an) * m, ay + Math.sin(an) * m], borda(ax, ay, an, r * (0.85 + Math.random() * 0.35))]; }); let max = 0;
      manda(Object.assign(o.base, { r, n: a.size || 1, ms: 2900, pts: [[ax, ay]].concat(fendas.map(q => q[1])), bat: [[0, 'som'], [B, 'clarao'], [B + 10, 'treme'], [B + 260, 'treme'], [B + 520, 'treme']] }));
      Store.tx(o.nome, () => { anda(a, ax, ay, vo(ax, ay, 'pula', D + B, { e: D })); for (const t of l) { if (emp.ids && !emp.ids.includes(t.id)) continue; const [x, y] = cen(t), d = Math.hypot(x - ax, y - ay), f = k.joga(t, d < 1 ? ax - 1 : ax, ay, 2, D + B + Math.round(d / (r * c) * 320), emp.q != null ? emp : null); max = Math.max(max, f.ms); } });
      o.depois(B + 60, () => marcas([['cratera', ax, ay, c * (0.9 + (a.size || 1) * 0.6)], ['raio', ax, ay, r * c * 0.95]], 'O chão racha')); o.depois(B + 260, () => { for (const q of fendas) destroi(...q[0], ...q[1], 0.7); marcas(fendas.map((q, i) => faixa('fenda', ...q[0], ...q[1], i % 2 ? 0.28 : 0.42)), 'O chão se abre em volta'); });
      if (l.length) daqui(Math.max(max, D + B + 900), () => leva(o.nome, a.id, 4, l, null, undefined, { jv: 1 })); return Math.max(max, D + B + 900);
    },
    blaster(o) { abreCin(o); const cr = cruzaBlaster(o.pl); if (cr) { o.depois(0, () => Previa.com(cr.id, () => viraChoque(o.a.id, o.cor, elDe(o.pl)))); return o.D + 600; } return ligaBlaster(o, { x: o.pl.x, y: o.pl.y }); },
    segurar(o) { abreCin(o); const oo = Object.assign({}, o, { a: o.b, nome: o.nome }); return ligaBlaster(oo, { d: o.a.id, x: o.ax, y: o.ay }); },
// (lote 462) cada esfera sai de quem faz, dá a volta e chega por um lado: a frente, por cima, por trás, por baixo, as diagonais
    roda(o) {
      const n = quantas(o.pl), { a, b, c, ax, ay, bx, by } = o, T0 = 950, P = 210, fim = T0 + (n - 1) * P + 170; manda(Object.assign(o.base, { n, r: raio(b) / c, ms: fim + 900, pts: [[ax, ay], [bx, by]], bat: Array.from({ length: Math.min(7, n) }, (_, i) => [T0 + 170 + Math.round(i * (n - 1) / Math.max(1, Math.min(7, n) - 1)) * P, i % 2 ? 'som' : 'treme']).concat([[fim, 'clarao']]) }));
      o.depois(fim, () => { K().treme(); marcas([['cratera', bx, by, c * (0.8 + n * 0.09)]], 'As esferas marcam o chão'); leva(o.nome, a.id, 2 + n / 3, [b], { [b.id]: perna(n, 'esfera, uma de cada lado', 'esferas, uma de cada lado') }); }); return o.D + fim;
    },
    orbita(o) { abreCin(o); o.depois(0, () => { const t = T(o.a.id); if (!t) return; conta(t.id, 'orb', { n: (t.orb ? t.orb.n : 0) + quantas(o.pl), c: o.cor }, o.nome); manda({ g: 'pulso', a: t.id, c: o.cor, n: 3, ms: 600, bat: [[0, 'som']] }); }); return o.D + 600; },
    petalas(o) { abreCin(o); o.depois(0, () => { const t = T(o.a.id); if (t) conta(t.id, 'pet', { n: (t.pet ? t.pet.n : 0) + 1, c: t.pet ? t.pet.c : o.cor }, o.nome); }); return o.D + 600; },
    flutuar(o) { abreCin(o); o.depois(0, () => { const t = T(o.a.id); if (!t) return; const no = !!t.flu && t.conds.includes('voando'), info = Object.assign({}, t.cinfo); delete info.voando; Store.tx(no ? 'Pousar' : 'Flutuar', () => Store.upd('tokens', t.id, no ? { flu: undefined, cinfo: info, conds: t.conds.filter(q => q !== 'voando') } : { flu: o.cor, conds: t.conds.includes('voando') ? t.conds : t.conds.concat('voando') })); manda({ g: 'pulso', a: t.id, c: o.cor, n: 2, ms: 600 }); toast(no ? `${tokName(t)} pousou.` : `${tokName(t)} está no ar. Para pousar, faça o golpe Flutuar de novo ou tire a condição Voando.`, { long: !no, action: 'Desfazer', run: Tools.undo }); }); return o.D + 500; },
    umcorte(o) { return inicia(o, {}); },
    runas(o) { return inicia(o, { x: o.pl.x, y: o.pl.y, r: o.pl.r || 3, n: 7, h: {} }); },
    infernais(o) { const tem = o.b.conds.includes('preso'); const r = inicia(o, { k: 'correntes', st: 'maos', p: tem ? 0 : 1, l: [] }); o.depois(30, () => { const b = T(o.b.id); if (!tem && b) Store.tx('Preso pelas mãos', () => Store.upd('tokens', b.id, { conds: b.conds.concat('preso') })); K().treme(); marcas([['raio', ...cen(b), o.c * 1.3]], 'O chão racha'); }); return r; },
    divide(o) {
      const { a, ax, ay, c, pl } = o, l0 = linhaDivide(pl, a), f1 = l0[0][1], t1 = l0[0][0];
      manda(Object.assign(o.base, { ms: 3000, pts: [[ax, ay], f1, t1], bat: [[0, 'som'], [900, 'clarao'], [1500, 'treme'], [1700, 'treme']] })); o.depois(1500, () => { for (const q of l0) destroi(...q[0], ...q[1], 0.6); marcas(l0.map(q => faixa('fenda', ...q[0], ...q[1], 0.8)), 'O corte divide o chão'); });
      o.depois(2200, () => { const l = K().naLinha(sc0(), ...t1, ...f1, c * 0.7, [a.id]); if (l.length) leva(o.nome, a.id, 5, l, null, undefined, { org: pl.x0 != null ? t1 : [ax, ay] }); }); return o.D + 2200;
    },
    // (lote 463) o soco que estoura na frente: a onda abre em V, quebra o que estiver ali e joga todos para trás
    soco(o) {
      const { a, ax, ay, c, pl, D } = o, G = leque(a, pl.x, pl.y), l = noLeque(a, G), emp = pl.emp || {}, ponta = s => borda(G.x, G.y, G.an + s, G.R / c); let max = 0;
      manda(Object.assign(o.base, { ms: 2100, r: G.A, pts: [[G.x, G.y], ponta(0)], bat: [[0, 'som'], [380, 'clarao'], [420, 'treme'], [700, 'treme']] }));
      Store.tx(o.nome, () => { for (const t of l) { if (emp.ids && !emp.ids.includes(t.id)) continue; const f = k.joga(t, ax, ay, 4, D + 400 + Math.round(Math.hypot(cen(t)[0] - ax, cen(t)[1] - ay) / G.R * 260), emp.q != null ? emp : null); max = Math.max(max, f.ms); } });
      o.depois(620, () => { for (const s of [-0.8, 0, 0.8]) destroi(G.x, G.y, ...ponta(G.A * s), 0.8); const mx = Math.cos(G.an) * G.R / 2, my = Math.sin(G.an) * G.R / 2; marcas([['cratera', G.x + mx, G.y + my, G.R * 0.62, { g: { k: 'cone', r: G.R / c, dir: G.an * 180 / Math.PI, ang: G.A * 360 / Math.PI, dx: -mx, dy: -my } }]], 'A pancada abre o chão em V'); });
      if (l.length) daqui(Math.max(max, D + 1100) + 100, () => leva(o.nome, a.id, 4, l, null, undefined, { jv: 1 })); return Math.max(max, D + 1100);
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
    lua(o) { k.telaDominio(o.a, o.pl.nm || 'Lua de sangue', null, v => { o.paga(); manda(Object.assign({}, o.base, { g: 'cinema', cin: true, nm: v.nm, c: '#e04848', bat: [[0, 'treme']] })); daqui(1500, () => { if (!T(o.a.id)) return; const [x, y] = cen(T(o.a.id)), c = sc0().cell, ms = []; Store.tx('A lua de sangue', () => Store.scn(k.poeDom(Object.assign({ id: uid('do'), a: o.a.id, x: Math.round(x), y: Math.round(y), nt: Date.now() }, v)))); ms.push(['veias', x, y, c * 4, { c: '#d02430' }]); for (let i = 0; i < 4; i++) { const a = i * 1.57 + Math.random(), [X, Y] = borda(x, y, a, 7 + Math.random() * 5); ms.push(['veias', X, Y, c * (2 + Math.random() * 1.5), { c: '#d02430' }]); } marcas(ms, 'O chão racha em veias'); K().treme(); }); }, 'lua', o.pl.dom); return 0; },
    uniao(o) { telaElementos({ nomes: [tokName(o.a), tokName(T(o.pl.al))], v: [elDe(o.pl) || 'fogo', 'vento'], ok: (v, i) => { o.paga(); const q = Combos.um(v[0], v[1], i), r = clamp(Number(o.pl.r) || 3, 2, 5), { x, y } = o.pl, al = T(o.pl.al), E = k.CIN; if (!T(o.a.id) || !al || !q) return;
      manda(Object.assign(o.base, { cin: true, al: al.id, nm: o.pl.nm || q.n, c: q.c, c2: q.c2, n: q.k, r, ms: 3400, pts: [cen(T(o.a.id)), cen(al), [x, y]], bat: [[200, 'som'], [1100, 'clarao'], [1150, 'treme'], [1700, 'treme'], [2300, 'treme']] }));
      daqui(E + 1500, () => marcas(q.mks.map((m, z) => [m, x + z * o.c * 0.4, y, r * o.c * (z ? 0.8 : 1)]), 'Os dois poderes marcam o chão')); daqui(E + 2500, () => leva(o.pl.nm || q.n, o.a.id, 5, K().noCirculo(sc0(), x, y, r * o.c, [o.a.id, al.id]), null, undefined, { org: [x, y] })); } }); return 0; },
  };
  /* a janela dos dois elementos: { nomes, v: [a, b], i, nenhum (dá para ficar sem), tit, bt, ok(v, i) } */
  function telaElementos(o) {
    o = Object.assign({}, o, { ok: Previa.prende(o.ok) });
    const v = o.v.slice(), corpo = h('div', { class: 'arr-tela ge-tela' }); let i = o.i || 0; const ops = (o.nenhum ? [['', ['Sem elemento', '#6a7080']]] : []).concat(Object.entries(ELEMENTOS));
    const pinta = () => { const l = v[0] && v[1] ? Combos.de(...v) : []; if (i >= l.length) i = 0; corpo.replaceChildren(...[0, 1].map(z => UI.kit.field(`O poder de ${o.nomes[z]}`, h('div', { class: 'gd-temas gu-els' }, ops.map(([id, e]) => h('button', { type: 'button', class: 'gd-t gu-e' + (v[z] === id ? ' on' : ''), 'data-el': z + id, 'aria-pressed': v[z] === id ? 'true' : 'false', style: { '--gd': e[1], '--ge': e[1] }, onclick: () => { v[z] = id; i = 0; pinta(); } }, e[0]))), 'stack')),
      h('p', { class: 'gu-r', id: 'gu-r', text: l.length ? `Vira: ${l[i].n}` : 'Escolha os dois elementos.' }), l.length > 1 ? h('div', { class: 'ge-bs', id: 'gu-v' }, h('span', { class: 'ge-rot', text: 'Este par tem mais de um efeito:' }), l.map((q, z) => h('button', { type: 'button', class: 'emp-p' + (z === i ? ' on' : ''), 'aria-pressed': z === i ? 'true' : 'false', text: (z === i ? '✓ ' : '') + q.n, onclick: () => { i = z; pinta(); } }))) : ''); };
    pinta(); UI.modal({ title: o.tit || 'Combinar poderes', wide: true, cls: 'arr-modal ge-modal', body: corpo, actions: [{ label: 'Cancelar' }, { label: o.bt || 'Fazer o golpe', kind: 'primary', run: () => o.ok(v.slice(), i) }] });
  }
  /* ---------------- (lote 462) os elementos do blaster e do choque ---------------- */
  // o elemento de um golpe: o escolhido na tela, ou o da habilidade
  const elDe = pl => (ELEMENTOS[pl.el] ? pl.el : pl.hab && Combos.DO_SITE[pl.hab.el]) || '';
  const comEl = (g, ea, eb, ev) => Object.assign({}, g, { ea, eb, ev: ev || 0, c: ea ? ELEMENTOS[ea][1] : g.c, c2: eb ? (ea === eb ? Combos.um(ea, eb).c2 : ELEMENTOS[eb][1]) : g.c2 });
  function mudaEl() { const g = gp(); if (!g || g.k !== 'choque' || !isGM()) return; telaElementos({ tit: 'Os elementos dos dois raios', bt: 'Guardar', nenhum: true, nomes: [tokName(T(g.a)), tokName(T(g.b))], v: [g.ea || '', g.eb || ''], i: g.ev, ok: (v, i) => { const q = gp(); if (q && q.id === g.id) poe('Os elementos do choque', comEl(q, v[0], v[1], i)); } }); }
  // onde os dois raios se encontram
  function encontro(g) { const [ax, ay] = cen(T(g.a)), [bx, by] = cen(T(g.b)), u = 0.5 + g.p * 0.14; return [ax + (bx - ax) * u, ay + (by - ay) * u]; }
  const doChoque = g => (g && g.ea && g.eb ? Combos.um(g.ea, g.eb, g.ev) : null);
  // o choque estoura no meio: quem estiver perto leva, dos dois lados
  function estouraMeio() {
    const g = gp(); if (!g || g.k !== 'choque' || !isGM()) return; const q = doChoque(g), [x, y] = encontro(g), c = sc0().cell, r = 2.5; Store.tx('O choque estoura', () => Store.scn(k.semGp()));
    if (q) Combos.solta(x, y, g.ea, g.eb, g.ev, r); else { manda({ g: 'impacto', a: '', b: '', c: g.c, r: 2.4, ms: 1100, pts: [[x, y]], bat: [[0, 'clarao'], [120, 'treme']] }); marcas([['cratera', x, y, c * 1.4]], 'O choque marca o chão'); }
    daqui(1100, () => leva(q ? q.n : g.nm || 'Choque de poderes', '', 4, K().noCirculo(sc0(), x, y, r * c, []), null, undefined, { org: [x, y] }));
  }
  function viraChoque(b, cor, el) { const g = gp(), t = T(b); if (!g || g.k !== 'blaster' || !t || b === g.a) return; const c2 = cor && cor !== g.c ? cor : g.c === '#ff8a3a' ? '#5ab8ff' : '#ff8a3a'; Store.tx('Os dois raios se batem', () => { Store.scn(k.semGp()); poe('Os dois raios se batem', comEl({ id: uid('gp'), k: 'choque', a: g.a, b, p: 0, n: 0, lado: 'b', c: g.c, c2, nm: '' }, g.ea || '', el || '', 0)); }); K().treme(); Marcas.tela('clarao'); toast('Os dois raios se bateram!'); }
  /* um blaster novo contra o que já está ligado vira choque: só quando os dois atiram um na direção do outro e um raio entra no do outro. (lote 467) Dois do mesmo lado
     acertando o mesmo alvo, ou raios que só se cruzam, ficam os dois ligados. → o golpe que vai bater, ou null */
  function cruzaBlaster(pl) {
    if (!T(pl.a)) return null; const c = sc0().cell, p = cen(T(pl.a)), q = [pl.x, pl.y];
    return k.gps().find(g => { if (g.k !== 'blaster' || g.d || g.a === pl.a) return false; const o = T(g.a), G = raioGeo(g), z = cen(o), D = Math.hypot(z[0] - p[0], z[1] - p[1]) || 1, reta = (b, fim) => { const [u, v] = b === p ? [z[0] - p[0], z[1] - p[1]] : [p[0] - z[0], p[1] - z[1]], dx = fim[0] - b[0], dy = fim[1] - b[1], L = Math.hypot(dx, dy) || 1; return (dx * u + dy * v) / L / D > 0 && Math.abs(dx * v - dy * u) / L <= c * 1.5 ? L : 0; }, l1 = reta(p, q), l2 = reta(z, G.fim); return l1 && l2 && l1 + l2 > D + c * 3; }) || null;
  }
  function rolar(g) {
    const vale = fn => r => { const q = gp(); if (q && q.id === g.id && q.n === g.n && q.p === g.p) fn(r.venceu); };
    if (g.k === 'umcorte') Ataque.disputar(T(g.a), T(g.b), { nome: g.nm || 'Um só corte', aoFim: vale(v => fimCorte(v ? 'a' : 'b')) }); if (g.k === 'blaster' && g.d) Ataque.disputar(T(g.d), T(g.a), { nome: 'Segurar o blaster', aoFim: vale(v => (v ? aguenta() : recua(1))) });
  }

  /* ---------------- o painel ---------------- */
  const estado = sc => sc.tokens.filter(t => t.orb || t.pet).map(t => [t.id, tokName(t), t.orb, t.pet, ownsTok(t)]);
  function linhas(bt, gm) {
    const sc = sc0(), g = gp(sc), out = [], bs = (...l) => h('div', { class: 'ge-bs' }, ...l), tit = (a, b) => h('div', { class: 'ge-tit' }, h('b', { text: a }), b ? h('span', { text: b }) : null);
    const pips = (n, de) => h('span', { class: 'ge-pip gp-e', role: 'img', 'aria-label': `${n} de ${de}` }, Array.from({ length: de }, (_, i) => h('i', { class: i < n ? 'on' : '' })));
    if (g) {
      const A = tokName(T(g.a)), B = g.b && T(g.b) ? tokName(T(g.b)) : '', D = g.d && T(g.d) ? tokName(T(g.d)) : '';
      if (g.k === 'blaster' && !D) out.push(tit(g.nm || `${A} não para de atirar`), gm ? bs(raioGeo(g).esc ? bt('gb-esc', 'Bate no escudo…', () => bateEscudo(g.id), 'prim') : null, bt('gb-seg', 'Alguém segura…', () => comecar({ g: 'segurablaster', passos: ['a'], c: g.c }), 'prim'), bt('gb-leva', 'Quem está no raio leva', () => { const q = gp(), l = q ? noRaio(q) : []; if (!l.length) return toast('Ninguém está no raio.'); Previa.pede({ nome: q.nm || 'Blaster contínuo', de: q.a, ids: l.map(t => t.id), cancela: () => {}, ok: r => { Previa.desvia(r.fora, cen(T(q.a)), 0); quemLeva(gp() || q); } }); }), bt('gb-outro', 'Outro raio contra…', () => comecar({ g: 'contrablaster', passos: ['a'], c: g.c2 })), bt('gb-vira', 'Virar o raio…', () => comecar({ g: 'mirablaster', a: g.a, passos: ['p'], c: g.c })), bt('ge-fim', 'Parar', () => encerrar(true), 'fraco')) : null);
      if (g.k === 'blaster' && D) out.push(h('div', { class: 'ge-placar' }, h('span', { text: `${D} segura o blaster` }), pips(g.n, g.e)), gm ? bs(bt('ge-rola', 'Rolar a disputa', () => rolar(g), 'prim'), bt('gb-ag', 'Aguentou', aguenta), bt('gb-re', 'Recuou 1', () => recua(1)), bt('gb-re3', 'Arrastado 3', () => recua(3)), bt('gb-qu', 'Quebrou a defesa', quebra), bt('ge-fim', 'Parar', () => encerrar(true), 'fraco')) : null, gm ? bs(h('span', { class: 'ge-rot', text: `Precisa aguentar ${perna(g.e, 'vez', 'vezes')}` }), bt('gb-e0', '−', () => poe('Quantas vezes', Object.assign({}, g, { e: Math.max(g.n + 1, g.e - 1) }))), bt('gb-e1', '+', () => poe('Quantas vezes', Object.assign({}, g, { e: Math.min(8, g.e + 1) })))) : null);
      if (g.k === 'choque' && gm) { const q = doChoque(g); out.push(bs(q ? h('span', { class: 'ge-rot', id: 'gc-vira', text: `Vira: ${q.n}` }) : null, bt('gc-el', q ? 'Trocar os elementos…' : 'Elementos dos raios…', mudaEl), bt('gc-meio', 'Estoura no meio', () => { const [x, y] = encontro(gp()); previa('Choque de poderes', '', K().noCirculo(sc0(), x, y, 2.5 * sc0().cell, []), [x, y], estouraMeio); }))); }
      if (g.k === 'umcorte') out.push(tit(g.nm || 'Um só corte', `${A} e ${B}, parados. Ninguém respira.`), gm ? bs(bt('ge-rola', 'Rolar a disputa', () => rolar(g), 'prim'), bt('ge-va', `${A} corta`, () => fimCorte('a')), bt('ge-vb', `${B} corta`, () => fimCorte('b')), bt('ge-fim', 'Parar', () => encerrar(), 'fraco')) : null);
      if (g.k === 'runas') out.push(tit(g.nm || 'Céu de runas', perna(g.n, 'pilar no céu', 'pilares no céu')), gm || ownsTok(T(g.a)) ? bs(gm ? bt('gu-cai', 'Derrubar um a um…', () => comecar({ g: 'pilar', a: g.a, passos: ['p'], c: g.c }), 'prim') : null, gm ? bt('ge-fim', 'Acabar', fimRunas) : null) : null);
    }
    for (const t of sc.tokens) {
      if (!(gm || ownsTok(t)) || !(t.orb || t.pet)) continue; const n = tokName(t);
      if (t.orb) out.push(h('div', { class: 'ge-carga', 'data-orb': t.id }, h('b', { text: `${n}: ${perna(t.orb.n, 'esfera', 'esferas')}` }), bt('', 'Disparar uma a uma…', () => comecar({ g: 'orbe', a: t.id, passos: ['p'], c: t.orb.c }), 'prim'), bt('', 'Disparar todas…', () => comecar({ g: 'orbes', a: t.id, passos: ['p'], c: t.orb.c })), gm ? bt('', '−', () => conta(t.id, 'orb', { n: t.orb.n - 1, c: t.orb.c }, 'Menos uma esfera')) : null, gm ? bt('', '+', () => conta(t.id, 'orb', { n: t.orb.n + 1, c: t.orb.c }, 'Mais uma esfera')) : null));
      if (t.pet) out.push(h('div', { class: 'ge-carga', 'data-pet': t.id }, h('b', { text: `${n}: ${perna(t.pet.n, 'pétala', 'pétalas')}` }), gm ? bt('', 'Aparou: +1', () => conta(t.id, 'pet', { n: t.pet.n + 1, c: t.pet.c }, 'Mais uma pétala')) : null, bt('', 'Soltar todas…', () => comecar({ g: 'soltapetalas', a: t.id, passos: ['p'], c: t.pet.c }), 'prim'), gm ? bt('', 'Tirar', () => conta(t.id, 'pet', null, 'Tirar as pétalas'), 'fraco') : null));
    }
    if (gm) for (const d of sc.doms || []) if ((d.ex || d.t === 'palco')) { const ex = d.ex || {}; out.push(bs(bt('gp-hol', ex.hol ? 'Apagar o holofote' : 'Holofote em alguém…', () => (ex.hol ? exDom({ hol: '' }, 'Apagar o holofote', d.id) : comecar({ g: 'holofote', did: d.id, passos: ['b'], c: '#fff2b0' }))), ex.gig ? bt('gp-gig', 'A marionete gigante ataca…', () => comecar({ g: 'marionete', did: d.id, a: d.a, passos: ['p'], c: '#e8b04a' })) : null)); }
    return out.filter(Boolean);
  }
  // os cliques; o jogador dono dispara as esferas e as pétalas dele sem pedir de novo
  const direto = new Set(['orbe', 'orbes', 'soltapetalas']);
  function dispara(g, id, x, y) { if (g === 'soltapetalas') soltaPet(id, x, y); else orbe(id, x, y, g === 'orbes'); }
  const previa = (nome, de, l, org, fn) => Previa.pede({ nome, de: de || '', ids: l.map(t => t.id), cancela: () => toast('Cancelado.'), ok: r => { Previa.desvia(r.fora, org, 450); fn(); } });
  function decideDispara(g, id, x, y) {
    const t = T(id), c = sc0().cell; if (!t) return; const pet = g === 'soltapetalas', v = pet ? t.pet : t.orb; if (!v) return; const R = pet ? (1.2 + v.n * 0.35) * c : g === 'orbes' ? c * (0.8 + v.n * 0.12) : c * 0.35, l = K().noCirculo(sc0(), x, y, R, [id]), fn = () => dispara(g, id, x, y);
    if (g !== 'orbe') return previa(pet ? 'Pétalas' : 'Esferas em órbita', id, l, [x, y], fn); Previa.umaVez(id + ':orb', { nome: 'Esferas em órbita', de: id, ids: l.slice(0, 1).map(q => q.id), ok: (r, f) => { Previa.desvia(f, cen(t), 380); fn(); } });
  }
  const cliques = { contrablaster: m => viraChoque(m.a, '', ''), segurablaster: m => segura(m.a), mirablaster: m => { const g = gp(); if (g && g.k === 'blaster') previa(g.nm || 'Blaster contínuo', g.a, noRaio(Object.assign({}, g, { d: '', x: m.x, y: m.y })), cen(T(g.a)), () => mirar(m.x, m.y)); }, holofote: m => exDom({ hol: m.b }, 'Holofote', m.did), marionete: m => previa('Marionete gigante', m.a, K().noCirculo(sc0(), m.x, m.y, sc0().cell * 1.7, [m.a]), [m.x, m.y], () => marionete(m.x, m.y, m.did)), pilar: m => { const g = gp(), n = g && g.k === 'runas' ? g.n - 1 : 0; if (g) Previa.umaVez(g.id, { nome: g.nm || 'Céu de runas', de: g.a, ids: K().noCirculo(sc0(), m.x, m.y, sc0().cell * 0.9, [g.a]).map(t => t.id), ok: (r, f) => { Previa.desvia(f, [m.x, m.y], 420); pilar(m.x, m.y); } }); if (n > 0) comecar({ g: 'pilar', a: m.a, passos: ['p'], c: m.c }); } };
  for (const q of direto) cliques[q] = m => { const t = T(m.a), n = t && t.orb ? t.orb.n - 1 : 0; if (isGM()) decideDispara(q, m.a, m.x, m.y); else if (Nuvem.pedirArr) Nuvem.pedirArr({ t: 'gol', g: q, de: m.a, x: Math.round(m.x), y: Math.round(m.y) }); if (q === 'orbe' && n > 0) comecar({ g: 'orbe', a: m.a, passos: ['p'], c: m.c }); };
  void op;
  return { destroi, passouEscudo, semEscudo, bateEscudo, linhaDivide, leque, noLeque, fazer, linhas, estado, cliques, rolar, direto, dispara, decideDispara, naMao, raioStomp, limpaConta, raioGeo, noRaio, segura, aguenta, recua, quebra, mirar, orbe, soltaPet, fimCorte, pilar, fimRunas, exDom, marionete, elDe, comEl, encontro, doChoque, estouraMeio, cruzaBlaster, viraChoque };
};
