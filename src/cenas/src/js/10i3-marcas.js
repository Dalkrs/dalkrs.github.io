/* =====================================================================
   (lote 299) O toque de cada magia e de cada ataque no mundo.
   ---------------------------------------------------------------------
   Toda habilidade deixa a marca do elemento dela no chão e mexe no que está em volta:
     Fogo ....... chão queimado (fica); acende tochas e fogueiras; queima barris, caixas e móveis; clareia por 2 rodadas
     Trovão ..... chão rachado (fica); clarão na tela de todos
     Gelo ....... gelo no chão (4 rodadas); a água vira gelo enquanto durar
     Água ....... poça (3 rodadas); apaga o fogo
     Planta ..... raízes e mato (fica)
     Vento ...... folhas e poeira varridas (1 rodada); apaga o fogo
     Luz ........ chão brilhando (2 rodadas); clareia e revela o que está escondido
     Sombras .... mancha escura (3 rodadas)
     Psicológico  névoa rosa (2 rodadas)
     Pedra ...... cratera (fica); quebra portas e janelas; a tela treme
   O golpe de Força sem elemento, em área, abre cratera; o dano de Força ou Híbrido deixa sangue embaixo do alvo.
   No editor de habilidades, o mestre troca o toque (campo mk) ou desliga ('nada'). O ataque com defesa também deixa
   sangue e, se o mestre escolher o elemento da arma, a marca dele.
   Duração: em combate, por rodadas; fora dele, ~12 segundos por rodada. As que ficam saem no "Limpar as marcas".
   ===================================================================== */
const Marcas = (() => {
  const TIPOS = {
    queimado: { n: 'Queimado', dur: 0 }, raio: { n: 'Chão rachado', dur: 0 }, cratera: { n: 'Cratera', dur: 0 },
    sangue: { n: 'Sangue', dur: 0 }, raizes: { n: 'Raízes e mato', dur: 0 }, gelo: { n: 'Gelo', dur: 4 },
    poca: { n: 'Poça', dur: 3 }, vento: { n: 'Folhas e poeira', dur: 1 }, luz: { n: 'Chão brilhando', dur: 2 },
    sombra: { n: 'Sombra', dur: 3 }, psi: { n: 'Névoa rosa', dur: 2 },
    // (lote 385) o que sai de quem se machuca, no lugar do sangue (o resíduo do token: t.res)
    lascas: { n: 'Lascas e fios', dur: 0 }, oleo: { n: 'Óleo', dur: 0 }, seiva: { n: 'Seiva', dur: 0 }, po: { n: 'Pó e ossos', dur: 0 }, gosma: { n: 'Gosma', dur: 0 }, ecto: { n: 'Ectoplasma', dur: 3 },
  };
  /* (lote 385) O resíduo de quem se machuca: o sangue (o de sempre), nada, ou um destes. As marionetes deixam Lascas e fios
     (a madeira que lasca, os fios cortados e o pó de serragem). Fica no token (t.res) — a invocação traz da habilidade. */
  const RESIDUOS = [['sangue', 'Sangue'], ['lascas', 'Lascas e fios'], ['oleo', 'Óleo'], ['seiva', 'Seiva'], ['po', 'Pó e ossos'], ['gosma', 'Gosma'], ['ecto', 'Ectoplasma'], ['nada', 'Nada']];
  const RES_OK = new Set(RESIDUOS.map(x => x[0]));
  const resDe = t => (t && RES_OK.has(t.res) ? t.res : 'sangue');
  const ehResiduo = m => m !== 'nada' && RES_OK.has(m);
  const ORDEM = ['queimado', 'raio', 'gelo', 'poca', 'raizes', 'vento', 'luz', 'sombra', 'psi', 'cratera', 'sangue', 'lascas', 'oleo', 'seiva', 'po', 'gosma', 'ecto'];
  const DO_EL = { FOGO: 'queimado', TROVAO: 'raio', GELO: 'gelo', AGUA: 'poca', PLANTA: 'raizes', VENTO: 'vento', LUZ: 'luz', SOMBRAS: 'sombra', PSI: 'psi', PEDRA: 'cratera' };
  // o que pega fogo (madeira, pano, palha)
  const QUEIMA = new Set(('mesa cadeira cama barril caixote estante feno banco balcao carroca cerca barraca lenha sacos tonel pilhaLenha armario comoda ' +
    'escrivaninha sofa poltrona cortina mesaLonga camaCasal mesaBanquete tapete almofada bancoIgreja beliche catre barricada barrisPolvora palicada ' +
    'ponteTabuas portaoMadeira biomboPano cestoRoupa banquinho estandarte bandeiras cadeirasPlateia sacoDormir carrinho carrinhoMao bancada').split(' '));
  const SEG = 12000;
  const EL_OK = el => typeof el === 'string' && !!DO_EL[el];
  // (lote 309) o sangue só escorre do golpe que tira pelo menos esta parte da Vida máxima (o mestre muda na aba Cena; começa em 15%)
  const limiar = sc => { const v = Number(sc && sc.sangue); return (Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : 15) / 100; };
  const passa = (sc, perda, max) => perda / Math.max(1, max || 10) >= limiar(sc) - 1e-9;
  /* (lote 308, pedido do Dalmo) O sangue de todo golpe: a Vida de um token caiu (por qualquer caminho — o número na barra,
     o Descontar, o ataque, a habilidade), sai sangue embaixo dele, maior quanto maior o golpe. Não sangra: o objeto de
     cenário, e o golpe de uma magia de elemento (ela já deixa a marca dela). Só no aparelho de quem mestra (é ele quem
     grava), juntando os golpes de um mesmo instante numa vez só. */
  const semSangue = new Map(); let filaS = [], tS = 0;
  function sangueDoGolpe(tokId, perda, max) {
    if (App.marcasAuto === false || !isGM() || !(perda > 0) || !passa(Store.scene(), perda, max)) return;
    filaS.push([tokId, perda, max]);
    if (!tS) tS = setTimeout(() => {
      tS = 0; const sc = Store.scene(), l = filaS; filaS = []; if (!sc) return;
      const cell = sc.cell, novas = [];
      for (const [id, pd, mx] of l) {
        const ate = semSangue.get(id); if (ate && ate > Date.now()) continue;      // (a magia de elemento: só a marca dela)
        const t = sc.tokens.find(k => k.id === id); if (!t || t.prop) continue;
        const m = resDe(t); if (m === 'nada') continue;      // (lote 385) o resíduo do token
        const [w, hh] = tokWH(t), cx = t.x + w * cell / 2, cy = t.y + hh * cell / 2, f = Math.min(1, pd / Math.max(1, mx || 10));
        novas.push([m, cx + (Math.random() - 0.5) * cell * 0.3, cy + (Math.random() - 0.5) * cell * 0.3, cell * (0.3 + f * 0.5)]);
        if (f >= 0.3) novas.push([m, cx + (Math.random() - 0.5) * cell, cy + (Math.random() - 0.5) * cell, cell * 0.28]);
      }
      if (novas.length) aplicar(sc, novas, novas.every(x => x[0] === 'sangue') ? 'Sangue do golpe' : 'Resíduo do golpe');
    }, 80);
  }                                              // fora de combate: uma "rodada" de marca
  const toqueDe = (hab, area) => {
    if (!hab || hab.mk === 'nada') return null;
    if (hab.mk && TIPOS[hab.mk]) return hab.mk;
    return DO_EL[hab.el] || (hab.td === 'forca' && area ? 'cratera' : null);
  };
  const rodada = sc => (sc.turn && sc.turn.on ? sc.turn.round || 1 : null);
  function nova(sc, m, x, y, r) {
    const d = (TIPOS[m] || {}).dur || 0, rd = rodada(sc);
    return Object.assign({ id: uid('sh'), k: 'marca', m, x: x - r, y: y - r, w: r * 2, h: r * 2, s: '#000000', sw: 0, locked: true, seed: Math.floor(Math.random() * 99999) + 1 },
      d ? (rd != null ? { ateR: rd + d } : { ateT: Date.now() + d * SEG }) : null);
  }
  const perto = (t, sc, x, y, r) => { const [w, hh] = tokWH(t), cx = t.x + w * sc.cell / 2, cy = t.y + hh * sc.cell / 2; return Math.hypot(cx - x, cy - y) <= r + Math.min(w, hh) * sc.cell * 0.35; };
  const meioDe = w => [(w.x1 + w.x2) / 2, (w.y1 + w.y2) / 2];
  /* O mundo em volta (dentro de Store.tx). → o que mudou, para o aviso */
  function mundo(sc, m, x, y, r) {
    const c = sc.cell, feito = [], P = Props.P;
    const comLuz = (nome, cor, bright, dim, dur) => { const rd = rodada(sc); Store.add('lights', Object.assign({ id: uid('lz'), name: nome, x, y, bright, dim, c: cor, on: true, fl: true, marca: true }, rd != null ? { ateR: rd + dur } : { ateT: Date.now() + dur * SEG })); };
    if (m === 'queimado') {
      let ac = 0, qm = 0;
      for (const t of sc.tokens) if (t.prop && perto(t, sc, x, y, r)) {
        const def = P[t.prop] || {};
        if (def.fogo && t.light && t.light.on === false) { Store.upd('tokens', t.id, { light: Object.assign({}, t.light, { on: true }) }); ac++; }
        else if (QUEIMA.has(t.prop) && !t.queimado) { Store.upd('tokens', t.id, { queimado: true }); qm++; }
      }
      comLuz('Fogo da magia', '#ff9a40', Math.max(1, r / c), r / c + 2, 2);
      if (ac) feito.push(ac + (ac === 1 ? ' fogo aceso' : ' fogos acesos'));
      if (qm) feito.push(qm + (qm === 1 ? ' objeto queimado' : ' objetos queimados'));
    } else if (m === 'poca' || m === 'vento') {
      let ap = 0;
      for (const t of sc.tokens) if (t.prop && perto(t, sc, x, y, r) && (P[t.prop] || {}).fogo && t.light && t.light.on !== false) { Store.upd('tokens', t.id, { light: Object.assign({}, t.light, { on: false }) }); ap++; }
      for (const e of sc.effects.slice()) if (/fogo|chama|incend|brasa/i.test(e.fx || '') && Math.hypot(e.x - x, e.y - y) <= r + (e.r || 1) * c * 0.5) { Store.del('effects', e.id); ap++; }
      if (ap) feito.push(ap + (ap === 1 ? ' fogo apagado' : ' fogos apagados'));
    } else if (m === 'cratera') {
      let q = 0;
      for (const w of sc.walls) if ((w.k === 'door' || w.k === 'window') && !w.inv) { const [mx, my] = meioDe(w); if (Math.hypot(mx - x, my - y) <= r + c * 0.5 && !(w.open && w.quebrada)) { Store.upd('walls', w.id, { open: true, locked: false, quebrada: true }); q++; } }
      if (q) feito.push(q + (q === 1 ? ' porta quebrada' : ' portas quebradas'));
    } else if (m === 'luz') {
      let rv = 0;
      for (const t of sc.tokens) if (t.hidden && perto(t, sc, x, y, r) && !(t.owner && t.owner !== '*')) { Store.upd('tokens', t.id, { hidden: false }); rv++; }
      comLuz('Luz da magia', '#fff2c4', Math.max(1, r / c), r / c + 3, 2);
      if (rv) feito.push(rv + (rv === 1 ? ' coisa revelada' : ' coisas reveladas'));
    }
    return feito;
  }
  // o gelo na água do chão em pixel: a água ('a') vira neve enquanto a marca durar; os pontos ficam guardados nela
  function congelar(sc, s, x, y, r) {
    if (!sc.px || sc.px.src || typeof PixelMapa === 'undefined' || !PixelMapa.valido(sc.px)) return;
    const q = sc.px.q || 2, W = sc.px.W * q, H = sc.px.H * q, d = PixelMapa.decodar(sc.px), A = 'a'.charCodeAt(0), N = 'I'.charCodeAt(0);   // (lote 305: vira gelo de verdade)
    const cx = x / sc.cell * q, cy = y / sc.cell * q, rr = r / sc.cell * q, idx = [];
    for (let j = Math.max(0, Math.floor(cy - rr)); j < Math.min(H, Math.ceil(cy + rr)); j++) for (let i = Math.max(0, Math.floor(cx - rr)); i < Math.min(W, Math.ceil(cx + rr)); i++) {
      const k = j * W + i; if (d[k] === A && Math.hypot(i + 0.5 - cx, j + 0.5 - cy) <= rr) { d[k] = N; idx.push(k); if (idx.length >= 4000) break; }
    }
    if (!idx.length) return;
    s.agua = idx;
    Store.scn({ px: Object.assign({}, sc.px, { c: PixelMapa.encodar(d) }) });
    return true;
  }
  function degelar(sc, s) {
    if (!Array.isArray(s.agua) || !sc.px || !PixelMapa.valido(sc.px)) return;
    const d = PixelMapa.decodar(sc.px), A = 'a'.charCodeAt(0), N = 'I'.charCodeAt(0);
    for (const k of s.agua) if (d[k] === N) d[k] = A;
    Store.scn({ px: Object.assign({}, sc.px, { c: PixelMapa.encodar(d) }) });
  }
  // o clarão e o tremor: na tela de quem está aqui e, pelo mestre, na dos jogadores
  function tela(k) { App.tela = { k, t0: performance.now() }; Render.request(); }
  /* A habilidade usada (pl: o plano da HabAcao). */
  function daHab(sc, pl) {
    if (App.marcasAuto === false) return;
    const hab = pl.hab || {}, a = pl.area, cell = sc.cell, novas = [];
    if (hab.mk === 'nada') return;
    const m = toqueDe(hab, !!a);
    const x = a ? a.x : pl.x, y = a ? a.y : pl.y, r = a && a.r ? Math.min(6, a.r) * cell : cell * 0.7;
    if (m && Number.isFinite(x) && Number.isFinite(y)) novas.push([m, x, y, r]);
    // (lote 308) o sangue agora sai sozinho de toda Vida que cai (sangueDoGolpe); a magia de elemento não sangra
    if (EL_OK(hab.el)) for (const id of pl.alvos || []) semSangue.set(id, Date.now() + 2500);
    aplicar(sc, novas, 'Marcas: ' + (hab.nome || 'habilidade'));
  }
  /* O ataque com defesa: sangue em quem tomou dano e, com o elemento escolhido, a marca dele (pequena, no alvo). */
  function doAtaque(sc, toks, el) {
    if (App.marcasAuto === false) return;
    const cell = sc.cell, novas = [], m = DO_EL[el] || null;
    for (const t of toks) { const [w, hh] = tokWH(t), cx = t.x + w * cell / 2, cy = t.y + hh * cell / 2; if (m) { novas.push([m, cx, cy, cell * 0.8]); semSangue.set(t.id, Date.now() + 2500); } }      // (o sangue: sangueDoGolpe)
    aplicar(sc, novas, 'Marcas do ataque');
  }
  function aplicar(sc, novas, rotulo) {
    if (!novas.length) return;
    let feito = [], te = null;
    Store.tx(rotulo, () => {
      for (const [m, x, y, r] of novas.slice(0, 10)) {
        const s = nova(sc, m, x, y, r);
        if (m === 'gelo') congelar(sc, s, x, y, r);
        Store.add('shapes', s);
        feito = feito.concat(mundo(sc, m, x, y, r));
        if (m === 'raio') te = 'clarao'; else if (m === 'cratera' && !te) te = 'treme';
      }
    });
    if (te) { tela(te); if (isGM() && typeof Nuvem !== 'undefined' && Nuvem.fxTela) Nuvem.fxTela(te); }
    if (feito.length) UI.toast(feito.join(' · ') + '.', { key: 'marcas', action: 'Desfazer', run: Tools.undo });
  }
  /* O tempo passa (o mestre): as marcas e as luzes que acabaram saem; o gelo devolve a água. */
  function passar(sc) {
    sc = sc || Store.scene();
    if (!sc || !isGM()) return 0;
    const rd = rodada(sc), agora = Date.now();
    const acabou = o => (o.ateR != null && (rd == null || rd >= o.ateR)) || (o.ateT != null && agora >= o.ateT);
    // (a feita em combate sai quando o combate acaba; a de fora de combate, pelo relógio)
    const sh = sc.shapes.filter(s => s.k === 'marca' && acabou(s)), lz = sc.lights.filter(l => l.marca && acabou(l));
    if (!sh.length && !lz.length) return 0;
    Store.tx('As marcas passam', () => { for (const s of sh) { if (s.m === 'gelo') degelar(sc, s); Store.del('shapes', s.id); } for (const l of lz) Store.del('lights', l.id); });
    return sh.length + lz.length;
  }
  // quanto da marca ainda resta (0..1), para ela ir sumindo
  function resta(s) {
    const sc = Store.scene(); if (!sc) return 1;
    const d = (TIPOS[s.m] || {}).dur || 0; if (!d) return 1;
    if (s.ateR != null) { const rd = rodada(sc); return rd == null ? 1 : Math.max(0.25, Math.min(1, (s.ateR - rd) / d)); }
    if (s.ateT != null) return Math.max(0.25, Math.min(1, (s.ateT - Date.now()) / (d * SEG)));
    return 1;
  }
  function limpar(sc, so) {
    // (lote 316) so === 'sangue': só o sangue (e o que o sangue deixa: nada de luz)
    const sh = sc.shapes.filter(s => s.k === 'marca' && (!so || s.m === so || (so === 'sangue' && ehResiduo(s.m)))), lz = so ? [] : sc.lights.filter(l => l.marca);      // (lote 385: o "sangue" leva os resíduos junto)
    Store.tx('Limpar as marcas', () => { for (const s of sh) { if (s.m === 'gelo') degelar(sc, s); Store.del('shapes', s.id); } for (const l of lz) Store.del('lights', l.id); });
    return sh.length;
  }
  // a marca à mão (o mestre, pelo botão direito)
  function aMao(sc, m, x, y) { aplicar(sc, [[m, x, y, sc.cell * (m === 'sangue' ? 0.5 : 1)]], 'Marca no chão'); }
  // fora de combate, o relógio: a cada 3 s, o mestre tira o que acabou
  setInterval(() => { try { const sc = Store.scene(); if (sc && isGM() && sc.shapes.some(s => s.k === 'marca' && (s.ateT != null || s.ateR != null))) passar(sc); } catch (e) { /* segue */ } }, 3000);
  /* (lote 309) No aparelho do jogador: o golpe no token aparece na hora (o sangue local, só deste aparelho), enquanto o
     pedido vai para o mestre, que grava o sangue de verdade quando receber (na hora, se estiver com a mesa aberta; depois,
     quando abrir). O local some quando o de verdade chega perto dele, ou em 2 minutos. */
  const locais0 = [];
  function sangueLocal(tokId, perda, max) {
    if (App.marcasAuto === false || isGM() || !(perda > 0)) return;
    const sc = Store.scene(), t = sc && sc.tokens.find(k => k.id === tokId); if (!t || t.prop || !passa(sc, perda, max) || resDe(t) === 'nada') return;
    const cell = sc.cell, [w, hh] = tokWH(t), f = Math.min(1, perda / Math.max(1, max || 10)), r = cell * (0.3 + f * 0.5);
    locais0.push({ cena: sc.id, t0: Date.now(), ja: new Set(sc.shapes.filter(s => s.k === 'marca' && ehResiduo(s.m)).map(s => s.id)), s: { id: 'loc' + Math.random(), k: 'marca', m: resDe(t), x: t.x + w * cell / 2 - r, y: t.y + hh * cell / 2 - r, w: r * 2, h: r * 2, seed: Math.floor(Math.random() * 99999) + 1 } });
    if (locais0.length > 40) locais0.shift();
    Render.request();
  }
  function locais(sc) {
    if (!locais0.length || !sc) return [];
    const agora = Date.now(), reais = sc.shapes.filter(s => s.k === 'marca' && ehResiduo(s.m));
    for (let i = locais0.length - 1; i >= 0; i--) {
      const l = locais0[i], cx = l.s.x + l.s.w / 2, cy = l.s.y + l.s.h / 2;
      if (agora - l.t0 > 120000 || (l.cena === sc.id && reais.some(s => !l.ja.has(s.id) && Math.hypot(s.x + s.w / 2 - cx, s.y + s.h / 2 - cy) < sc.cell * 1.2))) locais0.splice(i, 1);
    }
    return locais0.filter(l => l.cena === sc.id).map(l => l.s);
  }
  // (lote 309) o golpe que chegou ao mestre numa cena que não é a aberta: o sangue vai direto para aquela cena
  function sangueEm(sceneId, tokId, perda, max) {
    if (App.marcasAuto === false || !isGM() || !(perda > 0)) return;
    const sc = Store.S.scenes[sceneId], t = sc && sc.tokens.find(k => k.id === tokId); if (!t || t.prop || !passa(sc, perda, max) || resDe(t) === 'nada') return;
    const cell = sc.cell, [w, hh] = tokWH(t), f = Math.min(1, perda / Math.max(1, max || 10)), r = cell * (0.3 + f * 0.5);
    Store.remoteIn(sceneId, [{ t: 'add', c: 'shapes', v: { id: uid('sh'), k: 'marca', m: resDe(t), x: t.x + w * cell / 2 - r, y: t.y + hh * cell / 2 - r, w: r * 2, h: r * 2, s: '#000000', sw: 0, locked: true, seed: Math.floor(Math.random() * 99999) + 1 } }]);
    if (typeof Persist !== 'undefined') try { Persist.scene(sceneId); } catch (e) { /* segue */ }
  }
  return { RESIDUOS, RES_OK, resDe, sangueDoGolpe, sangueLocal, locais, sangueEm, TIPOS, ORDEM, DO_EL, QUEIMA, toqueDe, daHab, doAtaque, aMao, passar, resta, limpar, tela };
})();
