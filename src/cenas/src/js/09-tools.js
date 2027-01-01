/* ---------------------------------------------------------------
   9. TOOLS — ferramentas e gestos de mouse e teclado
   --------------------------------------------------------------- */
const Tools = (() => {
  const cv = Render.cv;
  const T = {};
  const scratch = document.createElement('canvas').getContext('2d');
  let g = null;              // gesto em andamento
  let pan = null, rdown = null, soltouMeio = -1e9;
  let chain = null;          // parede sendo desenhada
  let poly = null;           // polígono sendo desenhado
  let ruler = null;          // medição na tela
  let ghost = null;          // posição do cursor para pré-visualizações
  let lastUp = null;         // último clique, para reconhecer clique duplo

  // (lote 6: E passou a ser os equipamentos do token e N, passar o turno; a Névoa foi para U e os Efeitos, para Y)
  const KEYS = { v: 'select', h: 'pan', t: 'token', b: 'free', l: 'line', r: 'rect', o: 'ell', p: 'poly', x: 'text', w: 'wall', d: 'wall', i: 'light', u: 'fog', y: 'fx', m: 'ruler', s: 'lapis' };
  /* (lote 26) Os grupos do trilho, com nome: o que se usa jogando, as peças, o desenho (recolhido num botão só, que
     abre a lista) e o mapa. Os atalhos de teclado são os de sempre. */
  const GRUPOS = [{ n: 'Jogo' }, { n: 'Peças' }, { n: 'Desenho', rot: 'Montar', junto: true, i: 'pen' }, { n: 'Mapa', rot: 'Montar', junto: true, i: 'wall' }];      // (lote 138) Desenho e Mapa: um botão cada, sob "Montar"
  const LIST = [
    { id: 'select', n: 'Selecionar', k: 'V', i: 'select', grp: 0 },
    { id: 'pan', n: 'Mover a câmera', k: 'H', i: 'pan', grp: 0 },
    { id: 'ruler', n: 'Régua', k: 'M', i: 'ruler', grp: 0, perm: 'ruler' },
    { id: 'ping', n: 'Ping (ou tecla G sobre o mapa)', k: 'G', i: 'ping', grp: 0, perm: 'ping' },
    { id: 'lapis', n: 'Lápis: rabiscar para todos verem', k: 'S', i: 'pen', grp: 0 },      // (lote 65) de todos, como a caneta do Mapa-múndi
    { id: 'token', n: 'Novo token', k: 'T', i: 'token', grp: 1, gm: true },
    { id: 'obj', n: 'Objetos do mapa (barris, camas, baús…)', k: 'J', i: 'obj', grp: 1, gm: true },      // (lote 395) de volta ao trilho: o catálogo abre no painel da direita
    { id: 'fx', n: 'Efeito de magia', k: 'Y', i: 'fx', grp: 1, perm: 'fx' },
    { id: 'free', n: 'Desenho livre', k: 'B', i: 'pen', grp: 2, perm: 'draw' },
    { id: 'line', n: 'Linha', k: 'L', i: 'line', grp: 2, perm: 'draw' },
    { id: 'rect', n: 'Retângulo', k: 'R', i: 'rect', grp: 2, perm: 'draw' },
    { id: 'ell', n: 'Elipse', k: 'O', i: 'ell', grp: 2, perm: 'draw' },
    { id: 'poly', n: 'Polígono', k: 'P', i: 'poly', grp: 2, perm: 'draw' },
    { id: 'text', n: 'Texto', k: 'X', i: 'text', grp: 2, perm: 'draw' },
    { id: 'wall', n: 'Paredes e portas', k: 'W', i: 'wall', grp: 3, gm: true },
    { id: 'light', n: 'Luz', k: 'I', i: 'light', grp: 3, gm: true },
    { id: 'fog', n: 'Névoa manual', k: 'U', i: 'fog', grp: 3, gm: true },
    { id: 'terrain', n: 'Terreno', i: 'terrain', grp: -1, gm: true },      // (lote 354) fora do trilho: o chão é pintado pelo pincel de pixel
    { id: 'ronda', n: 'Rota do guarda', i: 'ronda', grp: -1, gm: true },      // (lote 121) fora do trilho: vem do bloco "Guarda"
    { id: 'gradeImg', n: 'Ajustar a grade à imagem', i: 'gradeImg', grp: -1, gm: true },      // (lote 130) fora do trilho: vem do painel da cena
    { id: 'olhar', n: 'Os guardas olham para um ponto', i: 'ronda', grp: -1, gm: true },      // (lote 145) fora do trilho: vem do bloco "Guardas" e do painel do Mestre
  ];
  /* (lote 83) A visão do mestre: "Construção" (mexe em tudo, como sempre) ou "Mestrando" (só os tokens andam; portas,
     luzes, baús e passagens se usam, mas nada do mapa sai do lugar). Cada cena lembra a última, neste aparelho; uma
     cena que nunca foi escolhida abre em Mestrando se está no ar e em Construção se não está. */
  const CONSTRUCAO = new Set(['obj', 'free', 'line', 'rect', 'ell', 'poly', 'text', 'wall', 'light', 'terrain']);
  const VISAO_K = 'tinycats:cenas:visao';
  const visoes = (() => { try { const o = JSON.parse(localStorage.getItem(VISAO_K) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } })();
  const mestrando = () => isGM() && App.visao === 'mestrando';
  /* (lote 130) A chave da grade do mestre: "Na grade" (paredes, portas, janelas, objetos, luzes e a régua encaixam) ou
     "Livre" (ficam onde o mouse soltar; bom para o mapa de imagem). Vale em todas as cenas, neste aparelho; Alt inverte
     enquanto segura. Os tokens de personagem continuam na grade. */
  const GRADE_K = 'tinycats:cenas:grade';
  let naGrade = (() => { try { return localStorage.getItem(GRADE_K) !== 'livre'; } catch (e) { return true; } })();
  const solto = e => (isGM() && !naGrade ? !(e && e.altKey) : !!(e && e.altKey));
  function trocarGrade(v) {
    naGrade = v === undefined ? !naGrade : !!v;
    try { localStorage.setItem(GRADE_K, naGrade ? 'grade' : 'livre'); } catch (e) { /* sem armazenamento */ }
    Store.emit('tool'); Render.request();
    UI.toast(naGrade ? 'Na grade: paredes, objetos, luzes e a régua encaixam nos quadrados.' : 'Livre: paredes, objetos, luzes e a régua ficam onde você soltar.', { key: 'grade' });
  }
  const noArAgora = id => typeof Nuvem !== 'undefined' && Nuvem.mestre() && (Nuvem.noAr() === id || Nuvem.noArJunto(id));
  function visaoDaCena(id) {
    App.visao = visoes[id] === 'mestrando' || visoes[id] === 'construcao' ? visoes[id] : noArAgora(id) ? 'mestrando' : 'construcao';
    if (mestrando() && CONSTRUCAO.has(App.tool)) set('select');
  }
  function trocarVisao(v) {
    if (v !== 'mestrando' && v !== 'construcao') return;
    const sc = Store.scene();
    App.visao = v;
    if (sc) { visoes[sc.id] = v; try { localStorage.setItem(VISAO_K, JSON.stringify(visoes)); } catch (e) { /* vale só nesta visita */ } }
    if (v === 'mestrando') {
      if (CONSTRUCAO.has(App.tool)) set('select');
      const fica = App.sel.filter(x => x.c === 'tokens' || x.c === 'effects');
      if (fica.length !== App.sel.length) setSel(fica);
    }
    Store.emit('tool'); Store.emit('visao', v);
    cursor(); Render.request();
  }
  // um objeto do mapa (não um token de personagem)? é o que fica parado em Mestrando
  const ehDoMapa = s => s.c === 'shapes' || s.c === 'walls' || s.c === 'lights' || (s.c === 'tokens' && !!(Store.get('tokens', s.id) || {}).prop);
  const AVISO_MESTRANDO = 'Em Mestrando, só os tokens andam. Para mexer no mapa, troque para Construção.';
  const avisoMestrando = () => UI.toast(AVISO_MESTRANDO, { key: 'visao', action: 'Ir para Construção', run: () => trocarVisao('construcao') });
  const allowed = id => {
    const d = LIST.find(x => x.id === id);
    if (!d) return false;
    if (CONSTRUCAO.has(id) && mestrando()) return false;
    if (d.gm) return isGM();
    return d.perm ? can(d.perm) : true;
  };

  function world(e) {
    const r = cv.getBoundingClientRect(), v = App.view;
    const sx = e.clientX - r.left, sy = e.clientY - r.top;
    return { sx, sy, x: v.x + sx / v.z, y: v.y + sy / v.z };
  }
  const r1 = v => Math.round(v * 10) / 10;
  const snapCenter = (sc, p, free) => (free ? [p.x, p.y] : [(Math.floor(p.x / sc.cell) + 0.5) * sc.cell, (Math.floor(p.y / sc.cell) + 0.5) * sc.cell]);

  /* ---- O que está debaixo do cursor ---- */
  function hitTest(p, opt) {
    const o = opt || {}, sc = Store.scene(), tol = 6 / App.view.z, gm = isGM();
    // os tokens primeiro e os objetos de cenário depois (é a ordem em que aparecem, de cima para baixo);
    // com `noProps`, os objetos ficam de fora (mirar, rolar, atacar)
    for (const props of o.noProps ? [false] : [false, true]) {
      for (let i = sc.tokens.length - 1; i >= 0; i--) {
        const t = sc.tokens[i];
        if (!!t.prop !== props || !tokShown(t, sc)) continue;
        const [cx, cy, half] = tokC(t, sc), [tw, th] = tokWH(t);
        const inside = t.shape === 'quad' ? Math.abs(p.x - cx) <= tw * sc.cell / 2 && Math.abs(p.y - cy) <= th * sc.cell / 2 : Math.hypot(p.x - cx, p.y - cy) <= half;
        if (inside) return { c: 'tokens', id: t.id };
      }
    }
    if (o.tokensOnly) return null;
    if (gm) {
      for (let i = sc.lights.length - 1; i >= 0; i--) {
        const l = sc.lights[i];
        if (Math.hypot(p.x - l.x, p.y - l.y) <= 12 / App.view.z) return { c: 'lights', id: l.id };
      }
    }
    for (let i = sc.effects.length - 1; i >= 0; i--) {
      const e = sc.effects[i];
      if (!fxVisible(e) || !(gm || can('editFx', e))) continue;
      if (scratch.isPointInPath(FX.geom(e, sc).path, p.x, p.y)) return { c: 'effects', id: e.id };
    }
    if (mestrando() && App.tool === 'select') return null;          // (lote 83) em Mestrando, os desenhos do mapa não se pegam
    for (const top of [true, false]) {
      for (let i = sc.shapes.length - 1; i >= 0; i--) {
        const s = sc.shapes[i];
        if (!!s.top !== top || !shapeShown(s) || isTer(s)) continue;
        if (s.lock && !o.locked) continue;
        if (!(gm || can('editShape', s))) continue;
        if (hitShape(s, p.x, p.y, tol)) return { c: 'shapes', id: s.id };
      }
    }
    return null;
  }
  // A abertura (porta, janela, cortina) cujo ícone está sob o cursor: o mais próximo, entre os que quem olha alcança.
  function hitDoor(p) {
    let best = null, bd = 12 / App.view.z;
    for (const s of doorSpots(Store.scene())) {
      const d = Math.hypot(p.x - s.x, p.y - s.y);
      if (d <= bd) { bd = d; best = s.w; }
    }
    return best;
  }
  // A parede sob o cursor. Numa parede comum só conta o trecho que sobrou dela (o que uma abertura cobre
  // é da abertura). Com duas empilhadas no mesmo lugar (cortina sobre janela), vale a de cima; clicar de
  // novo com ela selecionada passa para a de baixo.
  function hitWall(p) {
    const sc = Store.scene(), z = App.view.z, near = [];
    let best = 7 / z;
    for (const w of sc.walls) {
      const d = Walls.dist(sc, w, p.x, p.y);
      if (d < 7 / z) { near.push({ w, d }); if (d < best) best = d; }
    }
    const tie = near.filter(n => n.d <= best + 1.5 / z).map(n => n.w);
    if (tie.length < 2) return tie[0] || null;
    const i = App.sel.length === 1 ? tie.findIndex(w => selHas('walls', w.id)) : -1;
    return i < 0 ? tie[tie.length - 1] : tie[(i + tie.length - 1) % tie.length];
  }
  function snapWall(p, free, skipId) {
    const sc = Store.scene();
    let best = null, bd = 9 / App.view.z;
    for (const w of sc.walls) {
      if (w.id === skipId) continue;
      for (const [x, y] of [[w.x1, w.y1], [w.x2, w.y2]]) {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bd) { bd = d; best = [x, y]; }
      }
    }
    if (best) return best;
    // (lote 280) perto do meio de uma parede: o ponto cai em cima dela (a parede nova sai encostada, em T, sem fresta)
    let melhor = null, md = 9 / App.view.z;
    for (const w of sc.walls) {
      if (w.id === skipId) continue;
      const dx = w.x2 - w.x1, dy = w.y2 - w.y1, L2 = dx * dx + dy * dy; if (L2 < 1) continue;
      const t = Math.max(0, Math.min(1, ((p.x - w.x1) * dx + (p.y - w.y1) * dy) / L2)), qx = w.x1 + dx * t, qy = w.y1 + dy * t, d = Math.hypot(p.x - qx, p.y - qy);
      if (d < md) { md = d; melhor = { w, qx, qy, dx, dy, L2 }; }
    }
    if (melhor) {
      const { w, qx, qy, dx, dy, L2 } = melhor, g2 = snapPt(sc, qx, qy, free, 0.5);
      const t = ((g2[0] - w.x1) * dx + (g2[1] - w.y1) * dy) / L2, lx = w.x1 + dx * t, ly = w.y1 + dy * t;
      return t >= 0 && t <= 1 && Math.hypot(g2[0] - lx, g2[1] - ly) < 0.5 ? g2 : [qx, qy];
    }
    return snapPt(sc, p.x, p.y, free, 0.5);
  }
  // (lote 130) Shift ao levantar a parede: ela fica reta (de pé ou deitada) ou a 45°, a partir do canto anterior
  function travar(q, e) {
    if (!e || !e.shiftKey || !chain) return q;
    const dx = q[0] - chain.x, dy = q[1] - chain.y, ax = Math.abs(dx), ay = Math.abs(dy);
    if (ax > ay * 2.414) return [q[0], chain.y];
    if (ay > ax * 2.414) return [chain.x, q[1]];
    const d = (ax + ay) / 2;
    return [chain.x + Math.sign(dx) * d, chain.y + Math.sign(dy) * d];
  }
  const blockedPath = (sc, ax, ay, bx, by, id) => { if (id) { const t = Store.get('tokens', id); if (t && t.conds && t.conds.includes('etereo')) return false; } return Walls.blocksMove(sc, ax, ay, bx, by); };      // (lote 323) o fantasma atravessa

  /* ---- Alças do objeto selecionado ---- */
  function handles() {
    if (g && g.type !== 'handle') return [];
    if (App.sel.length !== 1) return [];
    const s = App.sel[0], o = Store.get(s.c, s.id), sc = Store.scene();
    if (!o) return [];
    const out = [], gm = isGM(), selTool = App.tool === 'select';
    if (mestrando() && ehDoMapa(s)) return out;                    // (lote 83) em Mestrando, o mapa não se ajusta
    if (s.c === 'shapes' && (selTool || (App.tool === 'terrain' && gm && isTer(o)))) {
      if (!(gm || can('editShape', o)) || o.lock) return out;
      if (o.k === 'line') out.push({ kind: 'end', i: 0, x: o.pts[0], y: o.pts[1] }, { kind: 'end', i: 1, x: o.pts[2], y: o.pts[3] });
      else if (o.k !== 'text') {
        const b = shapeBBox(o), xs = [b.x, b.x + b.w / 2, b.x + b.w], ys = [b.y, b.y + b.h / 2, b.y + b.h];
        for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) if (i !== 1 || j !== 1) out.push({ kind: 'box', hx: i, hy: j, x: xs[i], y: ys[j] });
      }
    } else if (s.c === 'effects' && selTool) {
      if (!(gm || can('editFx', o))) return out;
      const ge = FX.geom(o, sc);
      if (o.k !== 'cels') out.push({ kind: 'fx', x: ge.hx, y: ge.hy, round: true });
      // retângulo: a bolinha gira e muda a largura; o quadradinho do canto muda largura e altura
      if (o.k === 'rect' || o.k === 'oval') out.push({ kind: 'fxbox', x: ge.x + ge.cs * ge.hw - ge.sn * ge.hh, y: ge.y + ge.sn * ge.hw + ge.cs * ge.hh });
    } else if (s.c === 'tokens' && selTool) {
      if (!(gm || can('auras', o))) return out;
      const [cx, cy, half] = tokC(o, sc);
      o.auras.forEach((a, i) => {
        if (a.k !== 'cone') return;
        const R = a.r * sc.cell + half, d = rad(a.dir || 0);
        out.push({ kind: 'aura', i, x: cx + Math.cos(d) * R, y: cy + Math.sin(d) * R, round: true });
      });
    } else if (s.c === 'lights' && gm && (selTool || App.tool === 'light')) {
      out.push({ kind: 'light', x: o.x + o.dim * sc.cell, y: o.y, round: true });
    } else if (s.c === 'walls' && gm && App.tool === 'wall') {
      out.push({ kind: 'wall', i: 0, x: o.x1, y: o.y1 }, { kind: 'wall', i: 1, x: o.x2, y: o.y2 });
    }
    return out;
  }
  function hitHandle(p) {
    const r = 8 / App.view.z;
    for (const hd of handles()) if (Math.abs(p.x - hd.x) <= r && Math.abs(p.y - hd.y) <= r) return hd;
    return null;
  }
  /* (lote 426) A borda do efeito selecionado: puxar qualquer ponto dela muda o tamanho. bordaP: { x, y, txt }, o tamanho
     escrito ao lado do cursor enquanto se puxa. */
  let bordaP = null;
  function hitBorda(p) {
    if (App.tool !== 'select' || App.sel.length !== 1 || App.sel[0].c !== 'effects') return null;
    const e = Store.get('effects', App.sel[0].id); if (!e || !(isGM() || can('editFx', e))) return null;
    scratch.lineWidth = 18 / App.view.z;
    return scratch.isPointInStroke(FX.geom(e, Store.scene()).path, p.x, p.y) ? e : null;
  }
  // a seta do cursor, no sentido em que a borda anda
  function setaDaBorda(e, p) { const ge = FX.geom(e, Store.scene()), a = ((deg(Math.atan2(p.y - ge.cy, p.x - ge.cx)) % 180) + 180) % 180; return a < 22.5 || a >= 157.5 ? 'ew-resize' : a < 67.5 ? 'nwse-resize' : a < 112.5 ? 'ns-resize' : 'nesw-resize'; }
  function moveBorda(p, e) {
    if (!g.started) { if (Math.hypot(p.x - g.p0.x, p.y - g.p0.y) * App.view.z < 3) return; Store.begin('Puxar a borda do efeito'); g.started = true; }
    const r = FX.puxar(g.o0, Store.scene(), g.p0, p, e.altKey);
    bordaP = { x: p.x, y: p.y, txt: r.txt };
    Store.upd('effects', g.id, r.p);
  }
  function startHandle(hd) {
    const s = App.sel[0], o = Store.get(s.c, s.id);
    g = { type: 'handle', hd, c: s.c, id: s.id, o0: clone(o), b0: hd.kind === 'box' ? shapeBBox(o) : null, started: false };
  }
  function moveHandle(p, e) {
    const sc = Store.scene(), free = e.altKey, hd = g.hd, o0 = g.o0;
    if (!g.started) { Store.begin('Ajustar'); g.started = true; }
    const snapShape = App.tool === 'terrain' ? !free : App.opt.snap !== free;
    if (hd.kind === 'box') {
      const b0 = g.b0;
      let x0 = b0.x, y0 = b0.y, x1 = b0.x + b0.w, y1 = b0.y + b0.h;
      const [qx, qy] = snapPt(sc, p.x, p.y, !snapShape);
      if (hd.hx === 0) x0 = Math.min(qx, x1 - 2); else if (hd.hx === 2) x1 = Math.max(qx, x0 + 2);
      if (hd.hy === 0) y0 = Math.min(qy, y1 - 2); else if (hd.hy === 2) y1 = Math.max(qy, y0 + 2);
      Store.upd('shapes', g.id, shapeScaled(o0, b0, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }));
    } else if (hd.kind === 'end') {
      const [qx, qy] = snapPt(sc, p.x, p.y, !snapShape);
      const pts = o0.pts.slice();
      pts[hd.i * 2] = qx; pts[hd.i * 2 + 1] = qy;
      Store.upd('shapes', g.id, { pts });
    } else if (hd.kind === 'fxbox') {
      // canto do retângulo: largura e altura, com o centro parado
      const ge = FX.geom(o0, sc), dx = p.x - ge.x, dy = p.y - ge.y;
      const fit = v => clamp(free ? Math.round(v * 100) / 100 : snapTo(v, 0.5), 0.5, 60);
      Store.upd('effects', g.id, { rw: fit(Math.abs(dx * ge.cs + dy * ge.sn) * 2 / sc.cell), rh: fit(Math.abs(dy * ge.cs - dx * ge.sn) * 2 / sc.cell) });
    } else if (hd.kind === 'fx' || hd.kind === 'aura') {
      let ox, oy, half;
      if (hd.kind === 'fx') { const ge = FX.geom(o0, sc); ox = ge.x; oy = ge.y; half = ge.half; }
      else { [ox, oy, half] = tokC(o0, sc); }
      let dir = deg(Math.atan2(p.y - oy, p.x - ox));
      const rect = hd.kind === 'fx' && (o0.k === 'rect' || o0.k === 'oval');       // no retângulo a bolinha fica no meio do lado: a distância é meia largura
      let r = rect ? Math.hypot(p.x - ox, p.y - oy) * 2 / sc.cell : (Math.hypot(p.x - ox, p.y - oy) - half) / sc.cell;
      if (!free) { dir = snapTo(dir, 15); r = snapTo(r, 0.5); }
      r = clamp(r, 0.5, 60); dir = ((dir % 360) + 360) % 360;
      if (rect) Store.upd('effects', g.id, { rw: r, dir });
      else if (hd.kind === 'fx') Store.upd('effects', g.id, { r, dir });
      else Store.upd('tokens', g.id, { auras: o0.auras.map((a, i) => (i === hd.i ? Object.assign({}, a, { r, dir }) : a)) });
    } else if (hd.kind === 'light') {
      let dim = Math.hypot(p.x - o0.x, p.y - o0.y) / sc.cell;
      if (!solto(e)) dim = snapTo(dim, 0.5);
      dim = clamp(dim, 0.5, 60);
      const ratio = o0.dim > 0 ? o0.bright / o0.dim : 0.5;
      Store.upd('lights', g.id, { dim, bright: Math.round(dim * ratio * 2) / 2 });
    } else if (hd.kind === 'wall') {
      const [qx, qy] = snapWall(p, solto(e), g.id);
      Store.upd('walls', g.id, hd.i === 0 ? { x1: qx, y1: qy } : { x2: qx, y2: qy });
    }
  }
  function endHandle() { if (g.started) Store.commit(); g = null; }

  /* ---- Arrastar a seleção ---- */
  function startMove(p) {
    const items = [], gm = isGM(), mt = mestrando();
    for (const s of App.sel) {
      const o = Store.get(s.c, s.id);
      if (!o) continue;
      if (mt && ehDoMapa(s)) continue;                              // (lote 83) em Mestrando, o mapa fica parado
      if (s.c === 'tokens') { if (can('moveToken', o)) items.push({ c: s.c, id: o.id, x: o.x, y: o.y, size: tokWH(o) }); }     // (lote 121: [largura, altura])
      else if (s.c === 'shapes') { if ((gm || can('editShape', o)) && !o.lock) items.push({ c: s.c, id: o.id, o0: o.pts ? { pts: o.pts.slice() } : { x: o.x, y: o.y } }); }
      else if (s.c === 'effects') {
        if (!((gm || can('editFx', o)) && !o.token)) continue;
        // (lote 7) no portal, arrastar dentro do círculo da saída leva só a saída
        const ge = o.fx === 'portal' ? FX.geom(o, Store.scene()) : null;
        if (ge && ge.x2 != null && App.sel.length === 1 && Math.hypot(p.x - ge.x2, p.y - ge.y2) <= ge.R && Math.hypot(p.x - ge.x, p.y - ge.y) > ge.R) items.push({ c: s.c, id: o.id, x: o.x2, y: o.y2, saida: true });
        else items.push({ c: s.c, id: o.id, x: o.x, y: o.y });
      }
      else if (s.c === 'lights') { if (gm) items.push({ c: s.c, id: o.id, x: o.x, y: o.y }); }
    }
    if (!items.length) return null;
    // (lote 391) o chefe com tentáculos (e o tentáculo do chão): as pontas vão junto
    for (const it of items.slice()) { const o = it.c === 'tokens' && Store.get('tokens', it.id); if (o && o.vivo && (o.vivo.k === 'chefe' || o.vivo.k === 'solto')) for (const q of Store.scene().tokens) if (q.vivo && q.vivo.k === 'parte' && q.vivo.pa && q.vivo.pa.de === o.id && !items.some(x => x.id === q.id)) items.push({ c: 'tokens', id: q.id, x: q.x, y: q.y, size: tokWH(q) }); }
    return { type: 'move', p0: p, items, moved: false, lead: items.find(i => i.c === 'tokens') || items[0] };
  }
  function doMove(p, e) {
    const sc = Store.scene();
    let dx = p.x - g.p0.x, dy = p.y - g.p0.y;
    if (!g.moved) {
      if (Math.hypot(dx, dy) * App.view.z < 4) return;
      g.moved = true; Store.begin('Mover');
    }
    const L = g.lead, free = L.c === 'lights' || (L.c === 'tokens' && (Store.get('tokens', L.id) || {}).prop) ? solto(e) : e.altKey;
    if (L.c === 'tokens') { const [nx, ny] = snapTok(sc, L.x + dx, L.y + dy, L.size, free); dx = nx - L.x; dy = ny - L.y; }
    else if (L.c === 'shapes') {
      if (App.tool === 'terrain' ? !free : App.opt.snap !== free) {
        const ax = L.o0.pts ? L.o0.pts[0] : L.o0.x, ay = L.o0.pts ? L.o0.pts[1] : L.o0.y;
        const [nx, ny] = snapPt(sc, ax + dx, ay + dy);
        dx = nx - ax; dy = ny - ay;
      }
    } else { const [nx, ny] = snapPt(sc, L.x + dx, L.y + dy, free); dx = nx - L.x; dy = ny - L.y; }
    // O jogador, com "as paredes barram o movimento": o token PARA na parede enquanto arrasta. Ele só vai até onde o
    // caminho reto desde a última posição boa não cruza nada — então a visão (e o mapa explorado) nunca é calculada
    // do outro lado, nem por um instante. Contornar a parede (ou passar pela porta aberta) continua valendo.
    if (g.barrar === undefined) g.barrar = !isGM() && !!sc.blockMove && g.items.some(it => it.c === 'tokens');
    if (g.barrar) [dx, dy] = ateAParede(sc, L, dx, dy, free);
    for (const it of g.items) {
      if (it.c === 'tokens') { const [nx, ny] = snapTok(sc, it.x + dx, it.y + dy, it.size, true); Store.upd('tokens', it.id, { x: nx, y: ny }); }
      else if (it.c === 'shapes') Store.upd('shapes', it.id, shapeMoved(it.o0, dx, dy));
      else if (it.saida) Store.upd(it.c, it.id, { x2: it.x + dx, y2: it.y + dy });
      else Store.upd(it.c, it.id, { x: it.x + dx, y: it.y + dy });
    }
  }
  // Até onde a seleção pode ir, de (vdx, vdy) — a última posição boa — rumo a (dx, dy), sem nenhum token cruzar parede.
  function ateAParede(sc, L, dx, dy, free) {
    const vdx = g.vdx || 0, vdy = g.vdy || 0;
    const livre = (ax, ay) => g.items.every(it => {
      if (it.c !== 'tokens') return true;
      const hf = it.size[0] * sc.cell / 2, hg = it.size[1] * sc.cell / 2;
      return !blockedPath(sc, it.x + vdx + hf, it.y + vdy + hg, it.x + ax + hf, it.y + ay + hg, it.id);
    });
    if (livre(dx, dy)) { g.vdx = dx; g.vdy = dy; return [dx, dy]; }
    // o mais longe que dá no caminho reto (busca binária), encaixado na grade — e conferido de novo depois de encaixar
    let lo = 0, hi = 1;
    for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (livre(vdx + (dx - vdx) * m, vdy + (dy - vdy) * m)) lo = m; else hi = m; }
    const [nx, ny] = snapTok(sc, L.x + vdx + (dx - vdx) * lo, L.y + vdy + (dy - vdy) * lo, L.size || 1, free);
    const cx = nx - L.x, cy = ny - L.y;
    if ((cx !== vdx || cy !== vdy) && livre(cx, cy)) { g.vdx = cx; g.vdy = cy; return [cx, cy]; }
    return [vdx, vdy];
  }
  function endMove() {
    if (!g.moved) return;
    const sc = Store.scene();
    // (com o token parando na parede durante o arrasto, toda posição já foi conferida no caminho)
    if (!isGM() && sc.blockMove && !g.barrar) {
      for (const it of g.items) {
        if (it.c !== 'tokens') continue;
        const t = Store.get('tokens', it.id), hf = it.size[0] * sc.cell / 2, hg = it.size[1] * sc.cell / 2;
        if (t && blockedPath(sc, it.x + hf, it.y + hg, t.x + hf, t.y + hg, t.id)) {
          Store.cancel();
          UI.toast('Há uma parede no caminho.');
          return;
        }
      }
    }
    Store.commit();
    escadaLocal(g.items.filter(it => it.c === 'tokens').map(it => it.id));      // (lote 293)
    // (lote 22) o token que terminou em cima de um ponto de reforço é guardado nele (o mestre; com o Desfazer)
    if (typeof Reforco !== 'undefined') Reforco.soltouEm(g.items.filter(it => it.c === 'tokens').map(it => it.id));
  }
  /* (lote 293) A escada de dentro da cena (os andares lado a lado): o token que para em cima dela (ou a 1 quadrado)
     ganha o aviso com o botão "Subir para o 1º andar" — leva ao mesmo lugar no outro andar, e a câmera vai junto. */
  function escadaLocal(ids) {
    const sc = Store.scene(); if (!sc) return;
    for (const id of ids) {
      const t = Store.get('tokens', id); if (!t || t.prop) continue;
      const e = sc.tokens.find(o => o.prop && o.leva && Math.abs(o.x - t.x) <= sc.cell * 1.05 && Math.abs(o.y - t.y) <= sc.cell * 1.05);
      if (!e) continue;
      const L = e.leva, rot = L.entrar ? 'Entrar' : L.sair ? 'Sair' : (L.sobe ? 'Subir para o ' : 'Descer para o ') + L.nome;
      UI.toast(tokName(t) + (L.entrar ? ' está na porta: ' + L.nome + '.' : L.sair ? ' está na saída.' : ' está na escada.'), { key: 'escada', action: rot.replace('o térreo', 'térreo'), dur: 9000, run: () => irPelaEscada(t.id, e.id) });
      return;
    }
  }
  function irPelaEscada(tid, eid) {
    const sc = Store.scene(), t = Store.get('tokens', tid), e = Store.get('tokens', eid); if (!sc || !t || !e || !e.leva) return;
    const nx = e.leva.x + (t.x - e.x), ny = e.leva.y + (t.y - e.y);
    Store.tx('Mudar de andar', () => Store.upd('tokens', t.id, { x: nx, y: ny }));
    if (Render.centerOn) Render.centerOn(nx + sc.cell / 2, ny + sc.cell / 2);
    UI.toast(tokName(t) + (e.leva.entrar ? ' entrou: ' + e.leva.nome : e.leva.sair ? ' saiu para o lado de fora' : ' foi para o ' + e.leva.nome) + '.', { key: 'escada' });
  }
  function nudge(dx, dy) {
    const sc = Store.scene(), toks = selOf('tokens').filter(t => can('moveToken', t) && !(mestrando() && t.prop));
    if (!toks.length) return false;
    const moves = toks.map(t => ({ t, to: snapTok(sc, t.x + dx * sc.cell, t.y + dy * sc.cell, tokWH(t), !!t.prop && solto(null)) }));      // (lote 130) o objeto, no Livre, anda um quadrado sem encaixar
    if (!isGM() && sc.blockMove) {
      for (const m of moves) {
        const [hw, hh] = tokWH(m.t).map(v => v * sc.cell / 2);
        if (blockedPath(sc, m.t.x + hw, m.t.y + hh, m.to[0] + hw, m.to[1] + hh, m.t.id)) { UI.toast('Há uma parede no caminho.'); return true; }
      }
    }
    Store.tx('Mover', () => { for (const m of moves) Store.upd('tokens', m.t.id, { x: m.to[0], y: m.to[1] }); });
    escadaLocal(moves.map(m => m.t.id));      // (lote 293)
    return true;
  }

  function endMarquee() {
    const sc = Store.scene(), gm = isGM();
    const x0 = Math.min(g.x0, g.x1), x1 = Math.max(g.x0, g.x1), y0 = Math.min(g.y0, g.y1), y1 = Math.max(g.y0, g.y1);
    if ((x1 - x0) * App.view.z < 4 && (y1 - y0) * App.view.z < 4) return;
    const inR = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
    const picked = [];
    const mt = mestrando();
    for (const t of sc.tokens) {
      if (!tokShown(t, sc) || (mt && t.prop)) continue;             // (lote 83) em Mestrando, a caixa pega só os tokens
      const [cx, cy] = tokC(t, sc);
      if (inR(cx, cy)) picked.push({ c: 'tokens', id: t.id });
    }
    if (!picked.length && mt) {
      for (const e of sc.effects) { if (!fxVisible(e)) continue; const ge = FX.geom(e, sc); if (inR(ge.cx, ge.cy)) picked.push({ c: 'effects', id: e.id }); }
    } else if (!picked.length) {
      for (const s of sc.shapes) {
        if (!shapeShown(s) || s.lock || isTer(s) || !(gm || can('editShape', s))) continue;
        const b = shapeBBox(s);
        if (inR(b.x, b.y) && inR(b.x + b.w, b.y + b.h)) picked.push({ c: 'shapes', id: s.id });
      }
      for (const e of sc.effects) {
        if (!fxVisible(e) || !(gm || can('editFx', e))) continue;
        const ge = FX.geom(e, sc);
        if (inR(ge.cx, ge.cy)) picked.push({ c: 'effects', id: e.id });
      }
      if (gm) for (const l of sc.lights) if (inR(l.x, l.y)) picked.push({ c: 'lights', id: l.id });
    }
    const base = g.add.filter(a => !picked.some(b => b.c === a.c && b.id === a.id));
    setSel(base.concat(picked));
  }

  // Desenho travado sob o cursor. O clique simples passa direto por ele (é para isso que se trava a arte
  // de fundo), então só é procurado quando nada mais foi acertado ali.
  const LOCK_HINT = 'Item travado · dois cliques para selecionar', LOCK_STUCK = 'Travado: destrave para mover';
  function lockedAt(p) {
    const hit = hitTest(p, { locked: true });
    if (!hit || hit.c !== 'shapes') return null;
    const s = Store.get('shapes', hit.id);
    return s && s.lock ? s : null;
  }

  // Cursor e dica conforme o que está sob o mouse (só na ferramenta Selecionar, uma vez por quadro).
  let hoverRaf = 0, hoverCur = '', hoverHint = '';
  function setHoverHint(t) { if (t !== hoverHint) { hoverHint = t; UI.hint(); } }
  // o token sob o cursor: o mapa mostra os números dele ao lado do nome
  function setHoverTok(id) { if (App.hoverTok !== id) { App.hoverTok = id; Render.request(); } }
  function hover() {
    if (hoverRaf) return;
    hoverRaf = requestAnimationFrame(() => {
      hoverRaf = 0;
      if (g || App.tool !== 'select' || !App.mouse.inside) { if (!g) setHoverTok(null); return; }
      const q = App.mouse;
      const ht = hitTest(q, { tokensOnly: true, noProps: true });
      setHoverTok(ht ? ht.id : null);
      let c = '', hint = '';
      let eb = null;
      if (hitHandle(q)) c = 'crosshair';
      else if (!ht && (eb = hitBorda(q))) { c = setaDaBorda(eb, q); hint = 'Puxe a borda para aumentar ou diminuir. Alt: sem encaixar.'; }
      else if (hitDoor(q)) c = 'pointer';
      else {
        const hit = hitTest(q);
        if (hit) {
          const o = Store.get(hit.c, hit.id);
          c = (hit.c === 'tokens' ? can('moveToken', o) : hit.c === 'effects' ? !o.token : true) ? 'grab' : 'pointer';
        } else {
          const lk = lockedAt(q);
          if (lk) hint = selHas('shapes', lk.id) ? LOCK_STUCK : LOCK_HINT;
        }
      }
      if (c !== hoverCur) { hoverCur = c; cursor(); }
      setHoverHint(hint);
    });
  }

  /* ---- Selecionar ---- */
  let segundo = null, tFech = 0, balaoMq = null;            // (lote 122) o clique num objeto que tranca, já selecionado: { hit, p0 }
  // (espera um instante: se vier o segundo clique de um "dois cliques" — que troca o estado do baú —, não é a fechadura)
  const adiarFechadura = alvo => { clearTimeout(tFech); tFech = setTimeout(() => EscudoCenas.fechadura(alvo), 330); };
  T.select = {
    hint: 'Clique para selecionar e arraste para mover. Arraste no vazio para selecionar vários. Botão direito abre o menu.',
    down(p, e) {
      const hd = hitHandle(p);
      if (hd) { startHandle(hd); return; }
      // (lote 426) a borda do efeito selecionado (um token em cima dela tem a vez)
      { const eb = !e.shiftKey && hitBorda(p); if (eb && !hitTest(p, { tokensOnly: true, noProps: true })) { g = { type: 'borda', id: eb.id, o0: clone(eb), p0: p, started: false }; return; } }
      const door = hitDoor(p);
      // (lote 122) a porta trancada, para o mestre: o primeiro clique seleciona; o segundo cria a fechadura com gazuas
      if (door && isGM() && door.locked && !door.secret && (door.k === 'door' || door.k === 'window') && !e.shiftKey) {
        if (App.sel.length === 1 && selHas('walls', door.id)) { adiarFechadura({ c: 'walls', id: door.id }); return; }
        setSel([{ c: 'walls', id: door.id }]);
        UI.toast((door.k === 'window' ? 'Janela trancada' : 'Porta trancada') + '. Clique de novo nela para ' + (door.pz ? 'entregar a fechadura com gazuas' : 'criar a fechadura com gazuas (no Escudo)') + '.', { key: 'fechadura', action: 'Abrir assim mesmo', run: () => Act.toggleDoor(Store.get('walls', door.id)) });
        return;
      }
      if (door) { Act.toggleDoor(door); return; }
      const hit = hitTest(p);
      // (lote 129) quem joga: um clique no marcador de missão abre o balão (ao soltar, sem arrastar)
      balaoMq = hit && hit.c === 'tokens' && !isGM() && MissaoCenas.eh(Store.get('tokens', hit.id)) ? { id: hit.id, p0: p, x: e.clientX, y: e.clientY } : null;
      // (lote 122) o segundo clique (sem arrastar) num objeto que tranca, já selecionado sozinho: a fechadura com gazuas
      segundo = hit && isGM() && !e.shiftKey && hit.c === 'tokens' && App.sel.length === 1 && selHas('tokens', hit.id) && EscudoCenas.trancavel(Store.get('tokens', hit.id)) ? { hit, p0: p } : null;
      if (hit) {
        if (e.shiftKey) {
          if (selHas(hit.c, hit.id)) { setSel(App.sel.filter(s => !(s.c === hit.c && s.id === hit.id))); return; }
          setSel(App.sel.concat(hit));
        } else if (!selHas(hit.c, hit.id)) setSel([hit]);
        g = startMove(p);
        if (!g && mestrando() && ehDoMapa(hit)) g = { type: 'stuck', p0: p, why: AVISO_MESTRANDO, mestrando: true };
        else if (!g && hit.c === 'tokens') {
          // Não dá para mover: guarda o motivo para avisar se a pessoa tentar arrastar.
          const tk = Store.get('tokens', hit.id), sc = Store.scene();
          const why = isGM() ? (tk.locked ? 'Este token está com a posição travada. Destrave pelo botão direito.' : '')
            : !ownsTok(tk) ? '' : tk.locked ? 'O mestre travou a posição deste token.' : !sc.perms.mover ? 'O mestre não liberou mover tokens nesta cena.' : '';
          if (why) g = { type: 'stuck', p0: p, why };
        }
      } else {
        // Desenho travado que já está selecionado (por dois cliques): o clique não o solta, e arrastar
        // não move; quem tentar arrastar recebe o motivo. Travado e não selecionado: o clique passa direto.
        const lk = lockedAt(p);
        if (lk && selHas('shapes', lk.id)) {
          if (e.shiftKey) setSel(App.sel.filter(s => !(s.c === 'shapes' && s.id === lk.id)));
          else g = { type: 'stuck', p0: p, why: LOCK_STUCK };
          return;
        }
        const keep = e.shiftKey ? App.sel.slice() : [];
        if (!e.shiftKey && App.sel.length) setSel([]);
        g = { type: 'marquee', x0: p.x, y0: p.y, x1: p.x, y1: p.y, add: keep };
      }
    },
    move(p, e) {
      if (!g) { hover(); return; }
      if (g.type === 'handle') moveHandle(p, e);
      else if (g.type === 'borda') moveBorda(p, e);
      else if (g.type === 'move') { doMove(p, e); if (g.moved) cv.style.cursor = 'grabbing'; }
      else if (g.type === 'marquee') { g.x1 = p.x; g.y1 = p.y; }
      else if (g.type === 'stuck') { if (Math.hypot(p.x - g.p0.x, p.y - g.p0.y) * App.view.z > 8) { if (g.mestrando) avisoMestrando(); else UI.toast(g.why); g = null; } return; }
      Render.request();
    },
    up(p) {
      const sg = segundo; segundo = null;
      const bm = balaoMq; balaoMq = null;
      if (bm && (!g || !g.moved) && (!p || Math.hypot(p.x - bm.p0.x, p.y - bm.p0.y) * App.view.z < 6)) { const tk = Store.get('tokens', bm.id); if (tk) setTimeout(() => MissaoCenas.balao(tk, bm.x, bm.y), 0); }
      if (sg && (!g || !g.moved) && (!p || Math.hypot(p.x - sg.p0.x, p.y - sg.p0.y) * App.view.z < 6)) { if (g && g.type === 'move') endMove(); g = null; cursor(); adiarFechadura(sg.hit); return; }
      if (!g) return;
      if (g.type === 'handle') { endHandle(); cursor(); return; }
      if (g.type === 'borda') { if (g.started) Store.commit(); g = null; bordaP = null; cursor(); Render.request(); return; }
      if (g.type === 'move') endMove();
      else if (g.type === 'marquee') endMarquee();
      g = null;
      cursor();
      Render.request();
    },
    dbl(p, e) {
      clearTimeout(tFech);
      const hit = hitTest(p, { locked: true });
      if (!hit) return;
      // (lote 78) o jogador: dois cliques na passagem para outro andar levam o token dele (ou perguntam qual)
      if (hit.c === 'tokens' && !isGM() && Nuvem.jogador()) {
        const t = Store.get('tokens', hit.id);
        if (t && t.vai) { UI.andarPelaPassagem(t, e ? e.clientX : null, e ? e.clientY : null); return; }
      }
      // (lote 7) objeto que leva a outra cena (a entrada de uma casa, a saída): dois cliques abrem o menu da passagem
      if (hit.c === 'tokens' && isGM()) {
        const t = Store.get('tokens', hit.id), def = t && t.prop ? Props.P[t.prop] : null;
        if (t && (t.cena || (def && def.passagem))) { setSel([hit]); UI.passagem(t, e ? e.clientX : null, e ? e.clientY : null); return; }
        // (lote 53) dois cliques numa marca de pista: revelar e entregar a pista à mesa
        if (t && Misterio.ehPista(t)) { setSel([hit]); Misterio.revelar(t); return; }
        // (lote 129) dois cliques no marcador de missão: o balão (a missão, revelar, trocar)
        if (t && MissaoCenas.eh(t)) { setSel([hit]); MissaoCenas.balao(t, e ? e.clientX : null, e ? e.clientY : null); return; }
        // (lote 48) dois cliques num objeto com estado trocam o estado; num objeto de luz, acendem ou apagam
        if (t && def && (Props.estados(t.prop) || (def.luz && t.light))) { setSel([hit]); UI.alternarObjeto(t); return; }
      }
      // Texto solto: dois cliques editam. Texto travado: dois cliques selecionam, como qualquer desenho travado
      // (é o caminho para destravar ou apagar; editar continua no painel e no botão direito).
      if (hit.c === 'shapes') { const s = Store.get('shapes', hit.id); if (s.k === 'text' && !s.lock && (isGM() || can('editShape', s))) { UI.editText(s); return; } }
      // Token ligado a uma ficha: dois cliques abrem a ficha dele (na aba Fichas do site).
      if (hit.c === 'tokens' && Fichas.abrir(Store.get('tokens', hit.id))) { setSel([hit]); return; }
      setSel([hit]);
      UI.openTab('sel', hit.c === 'tokens' && isGM() ? 'tk-name' : null);
      hover();                               // a dica acompanha: de "dois cliques para selecionar" para "destrave para mover"
    },
    preview(ctx, px, sc) {
      if (!g) return;
      if (g.type === 'marquee') {
        const x = Math.min(g.x0, g.x1), y = Math.min(g.y0, g.y1), w = Math.abs(g.x1 - g.x0), hh = Math.abs(g.y1 - g.y0);
        ctx.fillStyle = 'rgba(230,171,79,0.12)'; ctx.fillRect(x, y, w, hh);
        ctx.strokeStyle = 'rgba(230,171,79,0.9)'; ctx.lineWidth = 1.2 * px; ctx.strokeRect(x, y, w, hh);
      } else if (g.type === 'move' && g.moved && g.lead.c === 'tokens') {
        const t = Store.get('tokens', g.lead.id);
        if (!t) return;
        const hf = g.lead.size[0] * sc.cell / 2, hg = g.lead.size[1] * sc.cell / 2;
        ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.ellipse(g.lead.x + hf, g.lead.y + hg, hf * 0.9, hg * 0.9, 0, 0, TAU); ctx.fill(); ctx.restore();
        Render.drawMeasure([g.lead.x + hf, g.lead.y + hg, t.x + hf, t.y + hg], sc, px, viewerColor());
      }
    },
  };

  /* ---- Token ---- */
  T.token = {
    hint: 'Clique no mapa para criar um token. Arrastar um arquivo de imagem para o mapa cria o token já com ela.',
    down(p) {
      const sc = Store.scene(), size = App.opt.tokSize || 1;
      const [x, y] = snapTok(sc, p.x - size * sc.cell / 2, p.y - size * sc.cell / 2, size, false);
      const t = newToken(sc, x, y, { size, owner: App.opt.tokOwner || null });
      if (t.owner) t.barVis = 'num';
      // (lote 118) antes de entrar na cena: o nome, a iniciativa e as barras (cancelar não cria nada)
      UI.novoTokenBox(t, tk => {
        if (Store.scene() !== sc) return;                  // (trocou de cena com a janela aberta)
        Store.tx('Criar token', () => Store.add('tokens', tk));
        setSel([{ c: 'tokens', id: tk.id }]);
        set('select');
        UI.openTab('sel');
      });
    },
    move(p) { ghost = p; Render.request(); },
    preview(ctx, px, sc) {
      if (!ghost) return;
      const size = App.opt.tokSize || 1, s = size * sc.cell;
      const [x, y] = snapTok(sc, ghost.x - s / 2, ghost.y - s / 2, size, false);
      ctx.save(); ctx.setLineDash([6 * px, 5 * px]); ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.6 * px;
      ctx.beginPath(); ctx.arc(x + s / 2, y + s / 2, s / 2 - s * 0.05, 0, TAU); ctx.stroke(); ctx.restore();
    },
  };

  /* ---- (lote 121) A rota do guarda: cada clique põe um ponto (ver 07i. RONDAS) ---- */
  T.ronda = {
    hint: 'Clique para pôr os pontos da rota, na ordem. Enter ou dois cliques terminam; Backspace tira o último; Esc sai.',
    cursor: 'crosshair',
    down(p) { Rondas.porPonto(p); },
    dbl() { Rondas.terminar(); },
    move(p) { ghost = p; Render.request(); },
    key(e) {
      if (e.key === 'Enter' || e.key === 'Escape') { Rondas.terminar(); return true; }
      if (e.key === 'Backspace' || e.key === 'Delete') { Rondas.tirarPonto(); return true; }
      return false;
    },
    preview(ctx, px, sc) { Rondas.previaRota(ctx, px, sc, ghost); },
  };

  /* ---- Objetos de cenário: escolha o objeto na barra de cima e clique no mapa ---- */
  const objSize = () => { const d = Props.P[App.opt.obj] || Props.P.fogueira; return App.opt.objSize || d.size || 1; };
  /* (lote 402) as mini-cenas prontas: um clique põe um grupo de objetos já arrumado em volta do clique (em quadrados,
     do meio). Tudo numa gravação só; depois cada peça anda, gira e se apaga como qualquer objeto. */
  const MINI = {
    acampamento: { n: 'Acampamento', p: [['fogueira', 0, 0], ['barraca', -2.6, -1.6], ['barraca', 2.6, -1.6], ['tronco', 0, 1.6], ['tronco', -1.7, 0.4], ['sacoDormir', 1.7, 0.9], ['mochila', -1.2, 1.8], ['pilhaLenha', 2.6, 1.6]] },
    feira: { n: 'Feira', p: [['barracaFeira', -2, -1.2], ['barracaFeira', 1.2, -1.2], ['caixote', -3.2, 0.9], ['frutas', -1.6, 1], ['sacos', 0, 1.2], ['cesto', 1.4, 1], ['caixote', 3, 0.6], ['frutas', 2.6, 1.8]] },
    praca: { n: 'Poço e praça', p: [['poco', 0, 0], ['banco', -2.2, 0], ['banco', 2.2, 0], ['posteLampiao', 0, -2.2], ['canteiro', -2, 2], ['canteiro', 2, 2]] },
    carroca: { n: 'Carroça na estrada', p: [['carroca', 0, 0], ['cavalo', 2.4, 0], ['caixote', -1.6, 1.4], ['caixote', -2.4, 0.6], ['sacos', -0.6, 1.8], ['rodaCarroca', 1, 1.9]] },
  };
  const miniPecas = (sc, cx, cy) => {
    const M = MINI[App.opt.mini]; if (!M) return [];
    return M.p.filter(([id]) => Props.P[id]).map(([id, dx, dy]) => {
      const d = Props.P[id], sz = d.size || 1, wh = d.fw ? [d.fw, d.fh] : [sz, sz];
      return { id, d, sz, wh, x: Math.round((cx + dx * sc.cell - wh[0] * sc.cell / 2) / (sc.cell / 2)) * (sc.cell / 2), y: Math.round((cy + dy * sc.cell - wh[1] * sc.cell / 2) / (sc.cell / 2)) * (sc.cell / 2) };
    });
  };
  T.obj = {
    hint: 'Escolha o objeto no painel da direita e clique no mapa para pô-lo. Depois ele anda, gira e se esconde como um token.',
    cursor: 'crosshair',
    down(p, e) {
      if (App.opt.mini && MINI[App.opt.mini]) {
        const sc = Store.scene(), pc = miniPecas(sc, p.x, p.y), M = MINI[App.opt.mini];
        Store.tx('Pôr ' + M.n.toLowerCase(), () => { for (const q of pc) { const t = Props.novo(sc, q.id, q.x, q.y, q.sz, !!App.opt.objHidden); if (q.d.fw) { t.fw = q.d.fw; t.fh = q.d.fh; t.size = Math.max(q.d.fw, q.d.fh); t.x = q.x; t.y = q.y; delete t.q0; } Store.add('tokens', t); } });
        UI.toast(M.n + ' no mapa.', { key: 'obj', action: 'Desfazer', run: undo });
        return;
      }
      const sc = Store.scene(), id = Props.P[App.opt.obj] ? App.opt.obj : 'fogueira', size = objSize(), d = Props.P[id];
      // (lote 121) o comprido: nas medidas dele (fw × fh), de pé, com o meio no clique
      const wh = d.fw ? [d.fw, d.fh] : [size, size];
      const [x, y] = snapTok(sc, p.x - wh[0] * sc.cell / 2, p.y - wh[1] * sc.cell / 2, wh, solto(e));
      const t = Props.novo(sc, id, x, y, size, !!App.opt.objHidden);
      // (lote 187) a caixa "Oculto dos jogadores" manda: a armadilha não nasce mais escondida à força (os marcadores do mestre, sim)
      if (d.armadilha) t.hidden = !!App.opt.objHidden;
      if (d.fw) { t.fw = d.fw; t.fh = d.fh; t.size = Math.max(d.fw, d.fh); t.x = x; t.y = y; delete t.q0; }
      Store.tx('Pôr ' + Props.P[id].n.toLowerCase(), () => Store.add('tokens', t));
      try { ObjPainel.usou(id); } catch (e) { /* sem o painel */ }      // (lote 179) os usados por último
      if (Props.P[id].luz && sc.light === 'claro') UI.toast('A cena está clara, então a luz do objeto ainda não aparece.', { action: 'Pôr em penumbra', run: () => Store.tx('Luz ambiente', () => Store.scn({ light: 'penumbra' })) });
      else UI.toast(Props.P[id].n + ' no mapa.', { key: 'obj', action: 'Desfazer', run: undo });       // (um aviso só: o novo troca o anterior)
    },
    move(p, e) { ghost = { x: p.x, y: p.y, alt: !!(e && e.altKey) }; Render.request(); },
    preview(ctx, px, sc) {
      if (!ghost) return;
      if (App.opt.mini && MINI[App.opt.mini]) {
        ctx.save(); ctx.globalAlpha = 0.6;
        for (const q of miniPecas(sc, ghost.x, ghost.y)) Props.draw(ctx, Object.assign({ id: 'previa', prop: q.id, x: q.x, y: q.y, size: q.sz, rot: 0 }, q.d.fw ? { fw: q.d.fw, fh: q.d.fh } : null), sc, 1.3);
        ctx.restore(); return;
      }
      const size = objSize(), id = Props.P[App.opt.obj] ? App.opt.obj : 'fogueira', d = Props.P[id], wh = d.fw ? [d.fw, d.fh] : [size, size];
      const [x, y] = snapTok(sc, ghost.x - wh[0] * sc.cell / 2, ghost.y - wh[1] * sc.cell / 2, wh, solto({ altKey: ghost.alt }));
      ctx.save(); ctx.globalAlpha = 0.6;
      Props.draw(ctx, Object.assign({ id: 'previa', prop: id, x, y, size, rot: 0 }, d.fw ? { fw: d.fw, fh: d.fh } : null), sc, 1.3);
      ctx.restore();
      ctx.save(); ctx.setLineDash([6 * px, 5 * px]); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.4 * px; ctx.strokeRect(x + 2 * px, y + 2 * px, wh[0] * sc.cell - 4 * px, wh[1] * sc.cell - 4 * px); ctx.restore();
    },
  };

  /* ---- Desenho e formas ---- */
  function shapeBase(k) {
    const o = App.opt;
    return { id: uid('sh'), k, s: o.stroke, sw: o.sw, f: o.fillOn ? o.fill : null, a: o.alpha, top: !!o.top, gm: isGM() && !!o.gmOnly, lock: false, by: authorId() };
  }
  function buildShape(d, preview) {
    const b = shapeBase(d.k), z = App.view.z;
    if (d.k === 'free') {
      b.f = null;
      b.pts = preview ? d.pts : Geo.simplify(d.pts, 1.2 / z);
      if (b.pts.length < 4) b.pts = [d.pts[0], d.pts[1], d.pts[0] + 0.1, d.pts[1]];
    } else if (d.k === 'line') {
      if (!preview && Math.hypot(d.x1 - d.x0, d.y1 - d.y0) * z < 4) return null;
      b.f = null; b.pts = [d.x0, d.y0, d.x1, d.y1]; b.arrow = !!App.opt.arrow;
    } else {
      const x = Math.min(d.x0, d.x1), y = Math.min(d.y0, d.y1), w = Math.abs(d.x1 - d.x0), hh = Math.abs(d.y1 - d.y0);
      if (!preview && (w * z < 4 || hh * z < 4)) return null;
      b.x = x; b.y = y; b.w = w; b.h = hh;
    }
    return b;
  }
  function dragTool(k, hint) {
    return {
      hint, cursor: 'crosshair',
      down(p, e) {
        const sc = Store.scene();
        const q = k === 'free' ? [p.x, p.y] : snapPt(sc, p.x, p.y, App.opt.snap === e.altKey);
        g = { type: 'draw', k, x0: q[0], y0: q[1], x1: q[0], y1: q[1], pts: [r1(q[0]), r1(q[1])] };
      },
      move(p, e) {
        if (!g || g.type !== 'draw') return;
        const sc = Store.scene();
        if (k === 'free') {
          const n = g.pts.length;
          if (Math.hypot(p.x - g.pts[n - 2], p.y - g.pts[n - 1]) * App.view.z > 2.5) g.pts.push(r1(p.x), r1(p.y));
        } else {
          let [x, y] = snapPt(sc, p.x, p.y, App.opt.snap === e.altKey);
          if (e.shiftKey) {
            const dx = x - g.x0, dy = y - g.y0;
            if (k === 'line') { const a = snapTo(Math.atan2(dy, dx), Math.PI / 4), L = Math.hypot(dx, dy); x = g.x0 + Math.cos(a) * L; y = g.y0 + Math.sin(a) * L; }
            else { const m = Math.max(Math.abs(dx), Math.abs(dy)); x = g.x0 + Math.sign(dx || 1) * m; y = g.y0 + Math.sign(dy || 1) * m; }
          }
          g.x1 = x; g.y1 = y;
        }
        Render.request();
      },
      up() {
        if (!g || g.type !== 'draw') return;
        const s = buildShape(g, false);
        g = null;
        if (s) Store.tx('Desenhar', () => Store.add('shapes', s));
        Render.request();
      },
      preview(ctx) { if (g && g.type === 'draw') { const s = buildShape(g, true); if (s) Render.drawShape(ctx, s); } },
    };
  }
  T.free = dragTool('free', 'Arraste para desenhar à mão livre.');
  T.line = dragTool('line', 'Arraste para traçar uma linha. Shift trava em ângulos de 45°.');
  T.rect = dragTool('rect', 'Arraste para criar um retângulo. Shift faz um quadrado.');
  T.ell = dragTool('ell', 'Arraste para criar uma elipse. Shift faz um círculo.');

  function finishPoly() {
    const d = poly;
    poly = null;
    if (!d) return;
    const z = App.view.z, pts = [];
    for (let i = 0; i < d.pts.length; i += 2) {
      const n = pts.length;
      if (n && Math.hypot(d.pts[i] - pts[n - 2], d.pts[i + 1] - pts[n - 1]) * z < 3) continue;
      pts.push(d.pts[i], d.pts[i + 1]);
    }
    if (pts.length >= 6) {
      const b = shapeBase('poly');
      b.pts = pts;
      Store.tx('Desenhar', () => Store.add('shapes', b));
    } else UI.toast('Um polígono precisa de pelo menos três cantos.');
    Render.request();
  }
  T.poly = {
    hint: 'Clique para marcar cada canto. Clique duplo ou Enter fecha; Backspace desfaz o último canto; Esc cancela.',
    cursor: 'crosshair',
    down(p, e) {
      const sc = Store.scene(), q = snapPt(sc, p.x, p.y, App.opt.snap === e.altKey);
      if (!poly) poly = { pts: [], x: q[0], y: q[1] };
      if (poly.pts.length >= 6 && Math.hypot(q[0] - poly.pts[0], q[1] - poly.pts[1]) * App.view.z < 9) { finishPoly(); return; }
      poly.pts.push(q[0], q[1]);
      Render.request();
    },
    move(p, e) {
      if (!poly) return;
      [poly.x, poly.y] = snapPt(Store.scene(), p.x, p.y, App.opt.snap === e.altKey);
      Render.request();
    },
    dbl() { finishPoly(); },
    key(e) {
      if (!poly) return false;
      if (e.key === 'Enter') { finishPoly(); return true; }
      if (e.key === 'Escape') { poly = null; Render.request(); return true; }
      if (e.key === 'Backspace') { poly.pts.length = Math.max(0, poly.pts.length - 2); if (!poly.pts.length) poly = null; Render.request(); return true; }
      return false;
    },
    preview(ctx, px) {
      if (!poly || !poly.pts.length) return;
      const o = App.opt, p = poly.pts;
      ctx.save();
      ctx.globalAlpha = o.alpha; ctx.lineJoin = ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
      ctx.lineTo(poly.x, poly.y);
      if (o.fillOn) { ctx.fillStyle = hexA(o.fill, 0.5); ctx.fill(); }
      ctx.strokeStyle = o.stroke; ctx.lineWidth = Math.max(o.sw, 1.5 * px); ctx.stroke();
      ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 1 * px;
      ctx.beginPath(); ctx.arc(p[0], p[1], 4.5 * px, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.restore();
    },
  };
  T.text = {
    hint: 'Clique onde o texto deve começar.',
    cursor: 'text',
    down(p) {
      const base = shapeBase('text');
      UI.prompt('Texto no mapa', 'Texto', '', { multiline: true, ok: 'Colocar' }).then(txt => {
        if (!txt || !txt.trim()) return;
        Object.assign(base, { x: p.x, y: p.y, txt: txt.trim(), fs: App.opt.fs, f: null, sw: 0 });
        Store.tx('Texto', () => Store.add('shapes', base));
        setSel([{ c: 'shapes', id: base.id }]);
        set('select');
      });
    },
  };

  /* ---- Paredes, portas, janelas e cortinas ---- */
  const WALL_COLORS = { wall: '#f0c26a', door: '#7fd1ff', secret: '#e39bff', window: '#8fe9ff', veil: '#b79bff', mureta: '#a8e08a' };
  const WALL_LABELS = { wall: 'Parede', door: 'Porta', secret: 'Porta secreta', window: 'Janela', veil: 'Cortina', mureta: 'Mureta' };
  function wallProps(kind) {
    if (kind === 'door' || kind === 'secret') return { k: 'door', secret: kind === 'secret' };
    return { k: kind === 'window' || kind === 'veil' || kind === 'mureta' ? kind : 'wall', secret: false };
  }
  function newWall(x1, y1, x2, y2, kind) {
    return Object.assign({ id: uid('wl'), x1, y1, x2, y2, open: false, locked: false }, wallProps(kind));
  }
  function addWall(x1, y1, x2, y2) {
    if (Math.hypot(x2 - x1, y2 - y1) < 2) return;
    const kind = App.opt.wallKind, w = newWall(x1, y1, x2, y2, kind);
    Store.tx(WALL_LABELS[kind] || 'Parede', () => Store.add('walls', w));
    chain = w.k === 'door' ? null : { x: x2, y: y2, cx: x2, cy: y2 };
  }
  /* (lote 280) A porta (ou janela, cortina, porta secreta) num clique: clicar numa parede põe a abertura em cima dela,
     do tamanho de um quadrado, encaixada na grade e certinha na linha da parede (sem precisar acertar os dois pontos).
     Shift+clique continua selecionando a parede. */
  const ABRE = { door: 1, secret: 1, window: 1, veil: 1 };
  function abrirNaParede(w, p, e) {
    const sc = Store.scene(), kind = App.opt.wallKind, dx = w.x2 - w.x1, dy = w.y2 - w.y1, L = Math.hypot(dx, dy);
    if (!ABRE[kind] || w.k !== 'wall' || L < sc.cell * 0.9) return false;
    const ux = dx / L, uy = dy / L, tam = Math.min(L, sc.cell * ABRE[kind]);
    let a = (p.x - w.x1) * ux + (p.y - w.y1) * uy - tam / 2;
    if (!solto(e)) a = Math.round(a / (sc.cell * 0.5)) * sc.cell * 0.5;
    a = Math.max(0, Math.min(L - tam, a));
    const nw = newWall(w.x1 + ux * a, w.y1 + uy * a, w.x1 + ux * (a + tam), w.y1 + uy * (a + tam), kind);
    Store.tx(WALL_LABELS[kind], () => Store.add('walls', nw));
    setSel([{ c: 'walls', id: nw.id }]);
    UI.toast((WALL_LABELS[kind] || 'Abertura') + ' posta na parede. Puxe as pontas para aumentar.', { key: 'abre' });
    return true;
  }
  function selectWall(hit, e) {
    if (e.shiftKey) setSel(selHas('walls', hit.id) ? App.sel.filter(s => s.id !== hit.id) : App.sel.filter(s => s.c === 'walls').concat({ c: 'walls', id: hit.id }));
    else setSel([{ c: 'walls', id: hit.id }]);
  }
  T.wall = {
    get hint() {
      return App.opt.wallMode === 'room'
        ? 'Arraste um retângulo para levantar as quatro paredes de uma sala. Clique numa parede para selecioná-la. Alt inverte a grade (Shift+G troca Na grade / Livre).'
        : ABRE[App.opt.wallKind] ? 'Clique numa parede para pôr a ' + (WALL_LABELS[App.opt.wallKind] || '').toLowerCase() + ' nela (Shift+clique seleciona a parede). Ou desenhe com dois cliques, como a parede.'
        : 'Clique para começar e a cada canto; Enter, Esc ou clique duplo termina. Para sair do meio de outra parede, arraste a partir dela (encosta sem fresta). Shift deixa a parede reta ou a 45°. Alt inverte a grade (Shift+G troca Na grade / Livre).';
    },
    cursor: 'crosshair',
    down(p, e) {
      const hd = hitHandle(p);
      if (hd && hd.kind === 'wall') { startHandle(hd); return; }
      const start = snapWall(p, solto(e));
      if (App.opt.wallMode === 'room') { chain = null; g = { type: 'room', p0: p, x0: start[0], y0: start[1], x1: start[0], y1: start[1], moved: false }; return; }
      g = { type: 'wallDown', p0: p, moved: false, start };
    },
    move(p, e) {
      if (g && g.type === 'handle') { moveHandle(p, e); Render.request(); return; }
      const q = travar(snapWall(p, solto(e)), e);
      if (g && g.type === 'room') {
        g.x1 = q[0]; g.y1 = q[1];
        if (Math.hypot(p.x - g.p0.x, p.y - g.p0.y) * App.view.z > 5) g.moved = true;
      } else if (g && g.type === 'wallDown' && !g.moved && Math.hypot(p.x - g.p0.x, p.y - g.p0.y) * App.view.z > 5) {
        g.moved = true;
        if (!chain) chain = { x: g.start[0], y: g.start[1], cx: g.start[0], cy: g.start[1] };
      }
      if (chain) { chain.cx = q[0]; chain.cy = q[1]; }
      ghost = { x: q[0], y: q[1] };
      Render.request();
    },
    up(p, e) {
      if (g && g.type === 'handle') { endHandle(); Render.request(); return; }
      if (g && g.type === 'room') {
        const d = g;
        g = null;
        const x0 = Math.min(d.x0, d.x1), x1 = Math.max(d.x0, d.x1), y0 = Math.min(d.y0, d.y1), y1 = Math.max(d.y0, d.y1);
        if (d.moved && x1 - x0 > 2 && y1 - y0 > 2) {
          // sala: as quatro paredes de uma vez (porta não fecha sala, então vira parede)
          const kind = App.opt.wallKind === 'door' || App.opt.wallKind === 'secret' ? 'wall' : App.opt.wallKind;
          Store.tx('Sala', () => { for (const [a, b2, c, d2] of [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]]) Store.add('walls', newWall(a, b2, c, d2, kind)); });
        } else { const hit = hitWall(p); if (hit) selectWall(hit, e); else if (App.sel.length) setSel([]); }
        Render.request();
        return;
      }
      if (!g || g.type !== 'wallDown') return;
      g = null;
      const q = travar(snapWall(p, solto(e)), e);
      if (chain) { addWall(chain.x, chain.y, q[0], q[1]); Render.request(); return; }
      const hit = hitWall(p);
      if (hit && !e.shiftKey && abrirNaParede(hit, p, e)) { Render.request(); return; }
      if (hit) { selectWall(hit, e); return; }
      if (App.sel.length) setSel([]);
      chain = { x: q[0], y: q[1], cx: q[0], cy: q[1] };
      Render.request();
    },
    dbl() { chain = null; Render.request(); },
    key(e) {
      if (chain && (e.key === 'Enter' || e.key === 'Escape')) { chain = null; Render.request(); return true; }
      return false;
    },
    preview(ctx, px) {
      const col = WALL_COLORS[App.opt.wallKind] || WALL_COLORS.wall;
      ctx.save();
      ctx.lineCap = 'round';
      if (g && g.type === 'room' && g.moved) {
        const x = Math.min(g.x0, g.x1), y = Math.min(g.y0, g.y1), w = Math.abs(g.x1 - g.x0), hh = Math.abs(g.y1 - g.y0);
        ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 5.5 * px; ctx.strokeRect(x, y, w, hh);
        ctx.strokeStyle = col; ctx.lineWidth = 2.6 * px; ctx.setLineDash([8 * px, 5 * px]); ctx.strokeRect(x, y, w, hh);
      }
      if (chain) {
        ctx.beginPath(); ctx.moveTo(chain.x, chain.y); ctx.lineTo(chain.cx, chain.cy);
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 5.5 * px; ctx.stroke();
        ctx.strokeStyle = col; ctx.lineWidth = 2.6 * px; ctx.setLineDash([8 * px, 5 * px]); ctx.stroke();
      }
      if (ghost && !(g && g.type === 'handle')) {
        ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(ghost.x, ghost.y, 5 * px, 0, TAU);
        ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 3.5 * px; ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5 * px; ctx.stroke();
      }
      ctx.restore();
    },
  };

  /* ---- Luz ---- */
  T.light = {
    hint: 'Clique para colocar uma fonte de luz. Ela só aparece quando a cena está em penumbra ou no escuro.',
    cursor: 'crosshair',
    down(p, e) {
      const hd = hitHandle(p);
      if (hd && hd.kind === 'light') { startHandle(hd); return; }
      const sc = Store.scene(), pr = LIGHT_PRESETS.find(x => x.id === App.opt.lightPreset) || LIGHT_PRESETS[1];
      const [x, y] = snapPt(sc, p.x, p.y, solto(e), 0.5);
      const l = Object.assign({ id: uid('lz'), name: pr.n, x, y, bright: pr.bright, dim: pr.dim, c: pr.c, on: true }, pr.fl ? { fl: true } : {});
      Store.tx('Colocar luz', () => Store.add('lights', l));
      setSel([{ c: 'lights', id: l.id }]);
      if (sc.light === 'claro') UI.toast('A cena está clara, então a luz não muda nada ainda.', { action: 'Pôr em penumbra', run: () => Store.tx('Luz ambiente', () => Store.scn({ light: 'penumbra' })) });
      set('select');
      UI.openTab('sel');
    },
    move(p, e) { if (g && g.type === 'handle') { moveHandle(p, e); Render.request(); } },
    up() { if (g && g.type === 'handle') { endHandle(); Render.request(); } },
  };

  /* ---- Névoa manual ---- */
  T.fog = {
    hint: 'Pinte para revelar ou esconder áreas dos jogadores. No modo retângulo, arraste a área.',
    cursor: 'crosshair',
    down(p, e) {
      const o = App.opt, sc = Store.scene();
      if (!sc.fog.manual) {
        UI.toast('A névoa manual está desligada nesta cena.', { action: 'Ligar', run: () => Store.tx('Ligar névoa manual', () => Store.scn({ fog: Object.assign({}, sc.fog, { manual: true }) })) });
        return;
      }
      if (o.fogShape === 'rect') {
        const q = snapPt(sc, p.x, p.y, e.altKey, 1);
        g = { type: 'fogRect', x0: q[0], y0: q[1], x1: q[0], y1: q[1] };
      } else {
        g = { type: 'fog', op: { id: uid('fg'), m: o.fogMode, k: 'brush', s: Math.round(o.fogSize * sc.cell), pts: [r1(p.x), r1(p.y)] } };
        Vision.previewOp(g.op);
      }
      Render.request();
    },
    move(p, e) {
      ghost = p;
      if (g && g.type === 'fog') {
        const pts = g.op.pts, n = pts.length;
        if (Math.hypot(p.x - pts[n - 2], p.y - pts[n - 1]) > g.op.s * 0.1) {
          pts.push(r1(p.x), r1(p.y));
          Vision.previewOp(Object.assign({}, g.op, { pts: pts.slice(-4) }));
        }
      } else if (g && g.type === 'fogRect') {
        const q = snapPt(Store.scene(), p.x, p.y, e.altKey, 1);
        g.x1 = q[0]; g.y1 = q[1];
      }
      Render.request();
    },
    up() {
      if (!g) return;
      const d = g;
      g = null;
      if (d.type === 'fog') {
        const op = d.op;
        if (op.pts.length > 6) op.pts = Geo.simplify(op.pts, op.s * 0.04);
        Store.tx(op.m === 'r' ? 'Revelar área' : 'Esconder área', () => Store.add('fogOps', op));
      } else if (d.type === 'fogRect') {
        const x = Math.min(d.x0, d.x1), y = Math.min(d.y0, d.y1), w = Math.abs(d.x1 - d.x0), hh = Math.abs(d.y1 - d.y0);
        if (w > 1 && hh > 1) {
          const op = { id: uid('fg'), m: App.opt.fogMode, k: 'rect', x, y, w, h: hh };
          Store.tx(op.m === 'r' ? 'Revelar área' : 'Esconder área', () => Store.add('fogOps', op));
        }
      }
      Render.request();
    },
    preview(ctx, px, sc) {
      const o = App.opt, col = o.fogMode === 'r' ? '#8fe0a8' : '#ff8c7e';
      ctx.save();
      ctx.strokeStyle = col; ctx.lineWidth = 1.6 * px; ctx.setLineDash([6 * px, 4 * px]);
      if (g && g.type === 'fogRect') {
        const x = Math.min(g.x0, g.x1), y = Math.min(g.y0, g.y1), w = Math.abs(g.x1 - g.x0), hh = Math.abs(g.y1 - g.y0);
        ctx.fillStyle = hexA(col, 0.18); ctx.fillRect(x, y, w, hh); ctx.strokeRect(x, y, w, hh);
      } else if (ghost && o.fogShape === 'brush') {
        ctx.beginPath(); ctx.arc(ghost.x, ghost.y, o.fogSize * sc.cell / 2, 0, TAU); ctx.stroke();
      }
      ctx.restore();
    },
  };

  /* ---- Terreno ----
     Áreas do mapa com tipo e altura (morro, montanha, plataforma, fosso, água, mata). "Pintar" cria: com o pincel
     (uma faixa), com retângulo ou elipse (arrastando) ou com polígono (canto a canto). "Ajustar" seleciona uma
     área para mover, esticar, trocar o tipo e a altura ou apagar. Só o mestre mexe; todos veem. */
  const TER_HINTS = {
    brush: 'Arraste para pintar uma faixa de terreno. A largura do pincel está na barra acima.',
    rect: 'Arraste para marcar um retângulo de terreno. Alt solta da grade.',
    ell: 'Arraste para marcar uma elipse de terreno. Alt solta da grade.',
    poly: 'Clique para marcar cada canto da área. Clique duplo ou Enter fecha; Backspace desfaz o último canto; Esc cancela.',
  };
  // A altura das áreas novas: a que o mestre digitou; sem isso, a de fábrica do tipo (em quadrados × a unidade da cena).
  function terAlt(sc) {
    const o = App.opt;
    if (o.terH == null || !isFinite(o.terH)) return Math.round((TERRENO_POR_ID[o.terType] || TERRENOS[0]).hq * (sc.grid.unit || 1) * 100) / 100;
    return o.terH;
  }
  function addTerrain(geo) {
    const sc = Store.scene(), s = Combate.newTerrain(geo, App.opt.terType, terAlt(sc));
    // (lote 315) o morro e a montanha tiram do mapa em pixel o que não cabe em cima deles (a água, a estrada, a casa…)
    const lp = typeof RelevoLimpa !== 'undefined' && isGM() ? RelevoLimpa.plano(sc, s) : null;
    Store.tx('Terreno', () => { Store.add('shapes', s); if (lp && lp.px) Store.scn({ px: lp.px }); });
    if (lp) {
      const o = [];
      if (lp.r.mat) o.push('a água e a estrada de cima viraram chão');
      if (lp.r.pecas) o.push(lp.r.pecas === 1 ? '1 peça (casa, ponte, barraca…) saiu' : lp.r.pecas + ' peças (casas, pontes, barracas…) saíram');
      if (lp.r.presas) o.push((lp.r.presas === 1 ? 'a casa com paredes ficou' : lp.r.presas + ' casas com paredes ficaram') + ' (tire pelas Paredes, se quiser)');
      UI.toast('Morro: ' + o.join('; ') + '. Desfazer volta.', { key: 'morrolimpa' });
    }
    return s;
  }
  function hitTerrain(p) {
    const s = Combate.terrainAt(Store.scene(), p.x, p.y);
    return s ? { c: 'shapes', id: s.id } : null;
  }
  function finishTerPoly() {
    const d = poly;
    poly = null;
    if (!d) return;
    const z = App.view.z, pts = [];
    for (let i = 0; i < d.pts.length; i += 2) {
      const n = pts.length;
      if (n && Math.hypot(d.pts[i] - pts[n - 2], d.pts[i + 1] - pts[n - 1]) * z < 3) continue;
      pts.push(d.pts[i], d.pts[i + 1]);
    }
    if (pts.length >= 6) addTerrain({ k: 'poly', pts });
    else UI.toast('Uma área precisa de pelo menos três cantos.');
    Render.request();
  }
  T.terrain = {
    get hint() { return App.opt.terMode === 'edit' ? 'Clique numa área de terreno para selecionar; arraste para mover e puxe as alças para esticar. Delete apaga.' : TER_HINTS[App.opt.terShape] || TER_HINTS.brush; },
    cursor: 'crosshair',
    down(p, e) {
      const o = App.opt, sc = Store.scene();
      if (o.terMode === 'edit') {
        const hd = hitHandle(p);
        if (hd) { startHandle(hd); return; }
        const hit = hitTerrain(p);
        if (!hit) { if (App.sel.length) setSel([]); return; }
        if (e.shiftKey) {
          if (selHas(hit.c, hit.id)) { setSel(App.sel.filter(x => !(x.c === hit.c && x.id === hit.id))); return; }
          setSel(App.sel.filter(x => x.c === 'shapes' && isTer(Store.get('shapes', x.id))).concat(hit));
        } else if (!selHas(hit.c, hit.id)) setSel([hit]);
        g = startMove(p);
        return;
      }
      if (o.terShape === 'poly') {
        const q = snapPt(sc, p.x, p.y, e.altKey, 0.5);
        if (!poly) poly = { pts: [], x: q[0], y: q[1] };
        if (poly.pts.length >= 6 && Math.hypot(q[0] - poly.pts[0], q[1] - poly.pts[1]) * App.view.z < 9) { finishTerPoly(); return; }
        poly.pts.push(q[0], q[1]);
      } else if (o.terShape === 'rect' || o.terShape === 'ell') {
        const q = snapPt(sc, p.x, p.y, e.altKey, 1);
        g = { type: 'ter', k: o.terShape, x0: q[0], y0: q[1], x1: q[0], y1: q[1] };
      } else g = { type: 'ter', k: 'free', pts: [r1(p.x), r1(p.y)], sw: Math.max(0.25, Number(o.terSize) || 1) * sc.cell };
      Render.request();
    },
    move(p, e) {
      ghost = p;
      const sc = Store.scene();
      if (g && g.type === 'handle') moveHandle(p, e);
      else if (g && g.type === 'move') { doMove(p, e); if (g.moved) cv.style.cursor = 'grabbing'; }
      else if (g && g.type === 'ter') {
        if (g.k === 'free') {
          const n = g.pts.length;
          if (Math.hypot(p.x - g.pts[n - 2], p.y - g.pts[n - 1]) > Math.max(2 / App.view.z, g.sw * 0.08)) g.pts.push(r1(p.x), r1(p.y));
        } else { const q = snapPt(sc, p.x, p.y, e.altKey, 1); g.x1 = q[0]; g.y1 = q[1]; }
      } else if (poly) [poly.x, poly.y] = snapPt(sc, p.x, p.y, e.altKey, 0.5);
      else if (App.opt.terMode === 'edit') cv.style.cursor = hitHandle(p) ? 'crosshair' : hitTerrain(p) ? 'grab' : 'default';
      Render.request();
    },
    up() {
      if (!g) return;
      if (g.type === 'handle') { endHandle(); cursor(); Render.request(); return; }
      if (g.type === 'move') { endMove(); g = null; cursor(); Render.request(); return; }
      if (g.type !== 'ter') return;
      const d = g;
      g = null;
      if (d.k === 'free') {
        let pts = d.pts;
        if (pts.length > 6) pts = Geo.simplify(pts, d.sw * 0.04);
        if (pts.length < 4) pts = [pts[0], pts[1], pts[0] + 0.1, pts[1]];
        addTerrain({ k: 'free', pts, sw: d.sw });
      } else {
        const x = Math.min(d.x0, d.x1), y = Math.min(d.y0, d.y1), w = Math.abs(d.x1 - d.x0), hh = Math.abs(d.y1 - d.y0);
        if (w > 1 && hh > 1) addTerrain({ k: d.k, x, y, w, h: hh });
      }
      Render.request();
    },
    dbl() { if (poly) finishTerPoly(); },
    key(e) {
      if (!poly) return false;
      if (e.key === 'Enter') { finishTerPoly(); return true; }
      if (e.key === 'Escape') { poly = null; Render.request(); return true; }
      if (e.key === 'Backspace') { poly.pts.length = Math.max(0, poly.pts.length - 2); if (!poly.pts.length) poly = null; Render.request(); return true; }
      return false;
    },
    preview(ctx, px, sc) {
      const o = App.opt, d = TERRENO_POR_ID[o.terType] || TERRENOS[0];
      // o que cada área é, por extenso, enquanto a ferramenta está na mão
      for (const s of sc.shapes) {
        if (!isTer(s)) continue;
        let cx, cy;
        if (s.k === 'free') { const i = Math.floor(s.pts.length / 4) * 2; cx = s.pts[i]; cy = s.pts[i + 1]; }
        else { const b = shapeBBox(s); cx = b.x + b.w / 2; cy = b.y + b.h / 2; }
        Render.label(ctx, Combate.terText(s, sc), cx, cy, px, { size: 11.5, stroke: selHas('shapes', s.id) ? '#ffffff' : null });
      }
      ctx.save();
      if (g && g.type === 'ter') {
        const tmp = g.k === 'free' ? Combate.newTerrain({ k: 'free', pts: g.pts.length >= 4 ? g.pts : [g.pts[0], g.pts[1], g.pts[0] + 0.1, g.pts[1]], sw: g.sw }, o.terType, terAlt(sc))
          : Combate.newTerrain({ k: g.k, x: Math.min(g.x0, g.x1), y: Math.min(g.y0, g.y1), w: Math.abs(g.x1 - g.x0), h: Math.abs(g.y1 - g.y0) }, o.terType, terAlt(sc));
        ctx.globalAlpha = 0.6;
        Render.drawTer(ctx, tmp, sc, px);
      } else if (poly && poly.pts.length) {
        const p = poly.pts;
        ctx.lineJoin = ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p[0], p[1]);
        for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
        ctx.lineTo(poly.x, poly.y);
        ctx.fillStyle = hexA(d.c, 0.4); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 4 * px; ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8 * px; ctx.setLineDash([7 * px, 5 * px]); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 1 * px;
        ctx.beginPath(); ctx.arc(p[0], p[1], 4.5 * px, 0, TAU); ctx.fill(); ctx.stroke();
      } else if (ghost && o.terMode !== 'edit' && o.terShape === 'brush') {
        ctx.beginPath(); ctx.arc(ghost.x, ghost.y, Math.max(0.25, Number(o.terSize) || 1) * sc.cell / 2, 0, TAU);
        ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 3 * px; ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4 * px; ctx.setLineDash([6 * px, 4 * px]); ctx.stroke();
      }
      ctx.restore();
    },
  };

  /* ---- Efeitos de magia ---- */
  function fxFromOpt(x, y, tok) {
    const o = App.opt, sc = Store.scene(), pr = FX.P[o.fx] || {}, meu = UI.meuFx && UI.meuFx();
    const dur = o.fxDur > 0 ? Math.round(o.fxDur) : 0;        // duração em rodadas; 0 = até alguém remover
    const e = {
      id: uid('fx'), fx: o.fx, k: o.fxShape, x, y, r: o.fxR, w: o.fxW, rw: o.fxRW, rh: o.fxRH, ang: o.fxAng, dir: o.fxShape === 'rect' ? o.fxDir : 0,
      pow: 0.8, token: tok ? tok.id : null, gm: false, by: authorId(),
      seed: 1 + Math.floor(Math.random() * 999), dur, dur0: dur, at: dur && sc.turn.on ? sc.turn.cur : null, apply: null,
    };
    // (lote 426) a cor, a mancha e o anel escolhidos; ou o "Meu efeito", inteiro (a forma e o tamanho dele)
    for (const [de, k] of [['fxCor', 'cor'], ['fxSat', 'sat'], ['fxBri', 'bri']]) if (o[de] != null && o[de] !== 100) e[k] = o[de];
    if (e.k === 'mancha') e.fs = o.fxFs || (o.fxFs = 1 + Math.floor(Math.random() * 99998));
    if (e.k === 'anel') e.furo = o.fxFuro || 0.55;
    if (e.k === 'livre' || e.k === 'cels') e.k = 'circ';                                      // (sem o risco ainda: a prévia)
    if (meu) { Object.assign(e, clone(meu.e), { dur, dur0: dur }); if (e.k === 'cels') { e.token = null; if (!tok) { e.x = Math.floor(x / sc.cell) * sc.cell; e.y = Math.floor(y / sc.cell) * sc.cell; } } }
    // (lote 7) o que cada zona nova já traz ao nascer
    if (pr.portal) { e.k = 'circ'; e.token = null; }                                       // o portal: dois círculos soltos no mapa
    if (pr.oculta && isGM()) e.gm = true;                                                    // as runas: escondidas até revelar
    if (pr.cond) e.apply = { bar: '', amt: '', cond: { id: pr.cond, n: 0, d: 0 }, skip: [] };  // a condição, para a pergunta do começo da vez
    if (pr.pv > 0) { e.pv = pr.pv; e.pvm = pr.pv; }                                          // a muralha: os pontos de vida
    return e;
  }

  // Retângulo: arrasta-se a diagonal, de um canto ao outro (onde o botão desceu é um canto). Os dois cantos
  // encaixam na grade, de meio em meio quadrado; Alt solta. Preso a um token, cresce a partir do centro dele.
  // Com rotação nas opções, a diagonal é lida nos eixos do retângulo girado.
  function dragRect(p, e, sc) {
    if (!g.moved && Math.hypot(p.x - g.x0, p.y - g.y0) * App.view.z < 6) return;
    g.moved = true;
    const cell = sc.cell, [qx, qy] = snapPt(sc, p.x, p.y, e.altKey, 0.5);
    const d = rad(g.e.dir || 0), cs = Math.cos(d), sn = Math.sin(d);
    const dx = qx - g.x0, dy = qy - g.y0;
    let a = dx * cs + dy * sn, b = dy * cs - dx * sn;
    const size = v => clamp(e.altKey ? Math.round(Math.abs(v) / cell * 100) / 100 : snapTo(Math.abs(v) / cell, 0.5), 0.5, 60);
    if (g.tok) { g.e.rw = size(a * 2); g.e.rh = size(b * 2); return; }
    g.e.rw = size(a); g.e.rh = size(b);
    a = (a < 0 ? -1 : 1) * g.e.rw * cell; b = (b < 0 ? -1 : 1) * g.e.rh * cell;
    g.e.x = g.x0 + (cs * a - sn * b) / 2; g.e.y = g.y0 + (sn * a + cs * b) / 2;
  }
  function fxOrigin(p, e) {
    const sc = Store.scene();
    let tok = null;
    if (App.opt.fxAttach && !(FX.P[App.opt.fx] || {}).portal) { const hit = hitTest(p, { tokensOnly: true, noProps: true }); if (hit) tok = Store.get('tokens', hit.id); }
    if (tok && !isGM() && !ownsTok(tok)) tok = null;
    const [x, y] = tok ? tokC(tok, sc) : snapPt(sc, p.x, p.y, e.altKey, 0.5);
    return { x, y, tok };
  }
  /* (lote 426) Riscar o contorno e pintar os quadrados. O risco: arrasta em volta do lugar e solta. Os quadrados: cada
     arrasto põe (começando num vazio) ou tira (começando num pintado), sempre no mesmo efeito, até "Pronto" ou Esc. */
  const modoFx = () => (UI.meuFx && UI.meuFx() ? '' : App.opt.fxShape === 'livre' || App.opt.fxShape === 'cels' ? App.opt.fxShape : '');
  const efPintado = () => { const e = App.fxPintar && Store.get('effects', App.fxPintar); return e && e.k === 'cels' ? e : null; };
  function pintaCel(p) {
    const sc = Store.scene(), c = sc.cell; let e = efPintado();
    const de = g.ult || p, n = Math.max(1, Math.ceil(Math.hypot(p.x - de.x, p.y - de.y) / (c * 0.45))); g.ult = { x: p.x, y: p.y };
    if (!g.started) { Store.begin(e ? 'Pintar os quadrados do efeito' : 'Soltar efeito'); g.started = true; }
    if (!e) {
      const q = fxFromOpt(Math.floor(p.x / c) * c, Math.floor(p.y / c) * c, null); q.k = 'cels'; q.cels = [0, 0]; q.token = null; delete q.fs; delete q.furo;
      Store.add('effects', q); App.fxPintar = q.id; g.poe = true; e = efPintado(); if (!e) return;
    }
    const m = new Set(); for (let i = 0; i < e.cels.length; i += 2) m.add(e.cels[i] + ',' + e.cels[i + 1]);
    const t0 = m.size, antes = [...m].join(';');
    for (let i = 0; i <= n; i++) {
      const x = de.x + (p.x - de.x) * i / n, y = de.y + (p.y - de.y) * i / n, k = Math.floor((x - e.x) / c + 1e-6) + ',' + Math.floor((y - e.y) / c + 1e-6);
      if (g.poe == null) g.poe = !m.has(k);
      if (g.poe) { if (m.size < FX.MAX_CELS) m.add(k); } else m.delete(k);
    }
    if (m.size === t0 && [...m].join(';') === antes) return;
    if (m.size) Store.upd('effects', e.id, { cels: [...m].flatMap(k => k.split(',').map(Number)) }); else { Store.del('effects', e.id); App.fxPintar = null; g.vazio = true; }
    Render.request();
  }
  function prontoFx() { const e = efPintado(); App.fxPintar = null; set('select'); if (e) setSel([{ c: 'effects', id: e.id }]); }
  function pintarFx(id) { set('fx'); App.fxPintar = id; UI.semMeuFx(); App.opt.fxShape = 'cels'; Store.emit('tool'); Render.request(); }
  T.fx = {
    key(e) { if (efPintado() && (e.key === 'Escape' || e.key === 'Enter')) { prontoFx(); return true; } return false; },
    get hint() {
      if (modoFx() === 'livre') return 'Risque o contorno no mapa, em volta do lugar, e solte: o efeito preenche o desenho.';
      if (modoFx() === 'cels') return efPintado() ? 'Arraste nos quadrados: num vazio, põe; num pintado, tira. "Pronto" (ou Esc) termina.' : 'Clique ou arraste nos quadrados do mapa para pintar o efeito.';
      return App.opt.fxShape === 'rect' || App.opt.fxShape === 'oval'
        ? 'Arraste de um canto ao outro para desenhar; um clique solta no tamanho das opções. Com "prender ao token" ligado, clicar num token faz o efeito acompanhá-lo.'
        : 'Clique para soltar o efeito; arraste para dar direção e tamanho. Com "prender ao token" ligado, clicar num token faz o efeito acompanhá-lo.';
    },
    cursor: 'crosshair',
    down(p, e) {
      if (modoFx() === 'livre') { g = { type: 'risco', pts: [[p.x, p.y]] }; return; }
      if (modoFx() === 'cels') { g = { type: 'cels', started: false, poe: null }; pintaCel(p); return; }
      const o = fxOrigin(p, e), sc = Store.scene();
      g = { type: 'fx', fixo: !!(UI.meuFx && UI.meuFx()), e: fxFromOpt(o.x, o.y, o.tok), half: o.tok ? o.tok.size * sc.cell / 2 : 0, moved: false, x0: o.x, y0: o.y, tok: !!o.tok };
      Render.request();
    },
    move(p, e) {
      ghost = { p, alt: e.altKey };
      if (g && g.type === 'risco') { const u = g.pts[g.pts.length - 1]; if (Math.hypot(p.x - u[0], p.y - u[1]) * App.view.z > 3 && g.pts.length < 1500) g.pts.push([p.x, p.y]); }
      else if (g && g.type === 'cels') { if (!g.vazio) pintaCel(p); }
      else if (g && g.fixo) { const o = fxOrigin(p, e); g.e = Object.assign(fxFromOpt(o.x, o.y, o.tok), { id: g.e.id }); }
      else if (g && g.type === 'fx' && (g.e.k === 'rect' || g.e.k === 'oval')) dragRect(p, e, Store.scene());
      else if (g && g.type === 'fx') {
        const sc = Store.scene(), dx = p.x - g.e.x, dy = p.y - g.e.y, dist = Math.hypot(dx, dy);
        if (g.moved || dist * App.view.z >= 6) {
          g.moved = true;
          let dir = deg(Math.atan2(dy, dx)), r = (dist - g.half) / sc.cell;
          if (!e.altKey) { dir = snapTo(dir, 15); r = snapTo(r, 0.5); }
          g.e.dir = ((dir % 360) + 360) % 360;
          g.e.r = clamp(r, 0.5, 60);
        }
      }
      Render.request();
    },
    up() {
      if (g && g.type === 'cels') { if (g.started) Store.commit(); g = null; Store.emit('tool'); Render.request(); return; }
      let e;
      if (g && g.type === 'risco') {
        const q = FX.doRisco(g.pts, Store.scene().cell); g = null;
        if (!q) { UI.toast('Arraste em volta do lugar para riscar o contorno, e solte.', { key: 'fx-risco' }); Render.request(); return; }
        e = Object.assign(fxFromOpt(q.x, q.y, null), q, { k: 'livre', dir: 0 });
      } else {
        if (!g || g.type !== 'fx') return;
        e = g.e; g = null;
      }
      if (e.k === 'mancha') App.opt.fxFs = 0;                  // a próxima mancha sai diferente
      if ((FX.P[e.fx] || {}).portal) Object.assign(e, saidaDoPortal(e, Store.scene()));
      Store.tx('Soltar efeito', () => Store.add('effects', e));
      setSel([{ c: 'effects', id: e.id }]);
      set('select');
    },
    preview(ctx, px, sc) {
      let e = null;
      if (g && g.type === 'risco') {
        ctx.save(); ctx.beginPath(); g.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        const cor = FX.corDe({ fx: App.opt.fx, cor: App.opt.fxCor, sat: App.opt.fxSat, bri: App.opt.fxBri }); ctx.fillStyle = hexA(cor, 0.25); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 5 * px; ctx.stroke(); ctx.strokeStyle = cor; ctx.lineWidth = 2.6 * px; ctx.stroke(); ctx.restore(); return;
      }
      if (modoFx()) {
        if (modoFx() === 'cels' && ghost && ghost.p) { const c = sc.cell, a = efPintado(), ox = a ? a.x : 0, oy = a ? a.y : 0; ctx.save(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2 * px; ctx.strokeRect(ox + Math.floor((ghost.p.x - ox) / c) * c, oy + Math.floor((ghost.p.y - oy) / c) * c, c, c); ctx.restore(); }
        return;
      }
      if (g && g.type === 'fx') e = g.e;
      else if (ghost && ghost.p) { const o = fxOrigin(ghost.p, { altKey: ghost.alt }); e = fxFromOpt(o.x, o.y, o.tok); }
      if (!e) return;
      const ge = FX.geom(e, sc);
      ctx.save();
      ctx.fillStyle = hexA(FX.corDe(e, 'tint'), 0.22); ctx.fill(ge.path);
      ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 3.5 * px; ctx.stroke(ge.path);
      ctx.strokeStyle = FX.corDe(e); ctx.lineWidth = 1.8 * px; ctx.setLineDash([7 * px, 5 * px]); ctx.stroke(ge.path);
      ctx.restore();
      if (g && !g.fixo) Render.label(ctx, e.k === 'rect' || e.k === 'oval' ? `${fmt(e.rw)} × ${fmt(e.rh)} q` : e.k === 'line' ? `${fmt(e.r)} q de comprimento` : `${fmt(e.r)} q`, ge.hx, ge.hy - 18 * px, px);
    },
  };

  /* ---- (lote 145) Os guardas olham para um ponto (um barulho): o mestre clica no mapa e os guardas escolhidos
     (App.olharIds: os selecionados, ou todos da cena) viram o cone para lá. Esc cancela. ---- */
  let olharP = null;
  T.olhar = {
    hint: 'Clique no ponto para onde os guardas vão olhar (um barulho, uma pedra jogada). Esc cancela.',
    cursor: 'crosshair',
    move(p) { olharP = p; Render.request(); },
    down(p) {
      const sc = Store.scene(), ids = App.olharIds && App.olharIds.length ? App.olharIds : Rondas.guardas(sc).map(t => t.id);
      olharP = null; App.olharIds = null;
      Rondas.olharPara(ids.map(id => Store.get('tokens', id)).filter(Boolean), p.x, p.y);
      set('select'); Render.request();
    },
    key(e) { if (e.key === 'Escape') { olharP = null; App.olharIds = null; set('select'); Render.request(); return true; } return false; },
    preview(ctx, px, sc) {
      if (!olharP) return;
      const ids = App.olharIds && App.olharIds.length ? App.olharIds : Rondas.guardas(sc).map(t => t.id);
      ctx.save(); ctx.setLineDash([6 * px, 5 * px]); ctx.strokeStyle = 'rgba(240,196,72,0.85)'; ctx.lineWidth = 1.6 * px;
      for (const id of ids) { const t = Store.get('tokens', id); if (!t || !Rondas.ehGuarda(t)) continue; const [w, hh] = tokWH(t); ctx.beginPath(); ctx.moveTo(t.x + w * sc.cell / 2, t.y + hh * sc.cell / 2); ctx.lineTo(olharP.x, olharP.y); ctx.stroke(); }
      ctx.setLineDash([]); ctx.fillStyle = 'rgba(240,196,72,0.9)'; ctx.beginPath(); ctx.arc(olharP.x, olharP.y, 6 * px, 0, TAU); ctx.fill();
      ctx.restore();
    },
  };

  /* ---- (lote 130) Ajustar a grade à imagem: o mestre arrasta um quadrado em cima de UMA casa desenhada na imagem de
     fundo; a imagem cresce ou encolhe para essa casa ficar do tamanho de um quadrado da cena, desliza para as linhas
     caírem em cima das do desenho, e a cena muda de tamanho para cobrir a imagem inteira. Paredes, tokens e o resto
     ficam onde estão. ---- */
  function gradeDaImagem(sc, r) {
    const im = Assets.img(sc.bg.asset);
    if (!im || !im.naturalWidth) return null;
    const nw = im.naturalWidth, nh = im.naturalHeight, W = sceneW(sc), H = sceneH(sc), cell = sc.cell;
    const dwx = sc.bg.stretch ? W : W * (sc.bg.scale || 1), dwy = sc.bg.stretch ? H : dwx * nh / nw;
    const ox = sc.bg.stretch ? 0 : sc.bg.dx || 0, oy = sc.bg.stretch ? 0 : sc.bg.dy || 0;
    const kx = nw / dwx, ky = nh / dwy;                                  // pixels da imagem por pixel da cena
    const lado = (r.w * kx + r.h * ky) / 2;                              // a casa desenhada, em pixels da imagem
    if (!(lado > 2)) return null;
    const k = cell / lado, ix = (r.x - ox) * kx, iy = (r.y - oy) * ky;
    const mod = v => ((v % cell) + cell) % cell;
    const dx = -mod(ix * k), dy = -mod(iy * k);
    const cols = Math.ceil((nw * k + dx) / cell - 0.05), rows = Math.ceil((nh * k + dy) / cell - 0.05);
    return { cols, rows, bg: Object.assign({}, sc.bg, { stretch: false, dx: Math.round(dx * 100) / 100, dy: Math.round(dy * 100) / 100, scale: nw * k / (cols * cell) }) };
  }
  let gradeR = null;
  T.gradeImg = {
    hint: 'Arraste um quadrado em cima de UMA casa desenhada na imagem (de uma linha à outra). A grade se ajusta a ela. Esc cancela.',
    cursor: 'crosshair',
    down(p) { gradeR = { x0: p.x, y0: p.y, x1: p.x, y1: p.y }; Render.request(); },
    move(p) { if (gradeR) { gradeR.x1 = p.x; gradeR.y1 = p.y; Render.request(); } },
    up() {
      if (!gradeR) return;
      const sc = Store.scene(), r = { x: Math.min(gradeR.x0, gradeR.x1), y: Math.min(gradeR.y0, gradeR.y1), w: Math.abs(gradeR.x1 - gradeR.x0), h: Math.abs(gradeR.y1 - gradeR.y0) };
      gradeR = null; Render.request();
      if (!sc.bg.asset) { UI.toast('Esta cena não tem imagem de fundo.'); set('select'); return; }
      if (Math.min(r.w, r.h) * App.view.z < 6) { UI.toast('Arraste um quadrado em cima de uma casa da imagem (aproxime o zoom, se ela for pequena).'); return; }
      const n = gradeDaImagem(sc, r);
      if (!n) { UI.toast('A imagem ainda não carregou. Tente de novo.'); return; }
      if (n.cols > 300 || n.rows > 300 || n.cols < 2 || n.rows < 2) { UI.toast(`Com essa casa, a cena ficaria com ${n.cols} × ${n.rows} quadrados (o limite é de 2 a 300). Marque uma casa só, de uma linha à outra.`); return; }
      Store.tx('Ajustar a grade à imagem', () => Store.scn(n));
      set('select');
      setTimeout(Render.fit, 30);
      UI.toast(`Grade ajustada: a cena ficou com ${n.cols} × ${n.rows} quadrados.`, { action: 'Desfazer', run: undo });
    },
    key(e) { if (e.key === 'Escape') { gradeR = null; set('select'); Render.request(); return true; } return false; },
    preview(ctx, px, sc) {
      if (!gradeR) return;
      const x = Math.min(gradeR.x0, gradeR.x1), y = Math.min(gradeR.y0, gradeR.y1), w = Math.abs(gradeR.x1 - gradeR.x0), hh = Math.abs(gradeR.y1 - gradeR.y0);
      ctx.save();
      ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.lineWidth = 4 * px; ctx.strokeRect(x, y, w, hh);
      ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 1.6 * px; ctx.strokeRect(x, y, w, hh);
      ctx.restore();
      Render.label(ctx, '1 quadrado', x + w / 2, y - 14 * px, px);
    },
  };

  /* ---- Régua ---- */
  T.ruler = {
    hint: 'Arraste para medir. Para medir um caminho, clique ponto a ponto e termine com clique duplo. Esc limpa.',
    cursor: 'crosshair',
    down(p, e) {
      const q = snapCenter(Store.scene(), p, solto(e));
      if (ruler && ruler.live) ruler.pts.push(q[0], q[1]);
      else ruler = { pts: [q[0], q[1], q[0], q[1]], live: true };
      g = { type: 'ruler', p0: p, moved: false };
      Render.request();
    },
    move(p, e) {
      if (!ruler || !ruler.live) return;
      const q = snapCenter(Store.scene(), p, solto(e)), n = ruler.pts.length;
      ruler.pts[n - 2] = q[0]; ruler.pts[n - 1] = q[1];
      if (g && g.type === 'ruler' && Math.hypot(p.x - g.p0.x, p.y - g.p0.y) * App.view.z > 5) g.moved = true;
      Render.request();
    },
    up() {
      if (g && g.type === 'ruler') { if (g.moved && ruler) ruler.live = false; g = null; }
    },
    dbl() { if (ruler) { ruler.live = false; Render.request(); } },
    key(e) {
      if (e.key === 'Escape' && ruler) { ruler = null; Render.request(); return true; }
      return false;
    },
    preview(ctx, px, sc) { if (ruler) Render.drawMeasure(ruler.pts, sc, px, viewerColor()); },
  };

  /* (lote 65) O lápis: o traço vai para a mesa enquanto é desenhado (de pouco em pouco) e no fim. */
  let lapisR = null, lapisT = 0;
  T.lapis = {
    hint: 'Arraste para rabiscar: todos na cena veem. O traço some sozinho em segundos (ou fica até limpar, nas opções).',
    cursor: 'crosshair',
    down(p) {
      if (typeof Lapis === 'undefined' || !Lapis.pode()) return;
      lapisR = { id: uid('rb'), c: Lapis.cor(), s: Lapis.modo() === 'some' ? 1 : 0, p: [[r1(p.x), r1(p.y)]] };
      g = { type: 'lapis' };
      Render.request();
    },
    move(p) {
      if (!lapisR || !g || g.type !== 'lapis') return;
      const u = lapisR.p[lapisR.p.length - 1];
      if (Math.hypot(p.x - u[0], p.y - u[1]) * App.view.z < 3 || lapisR.p.length >= 600) return;
      lapisR.p.push([r1(p.x), r1(p.y)]);
      const agora = performance.now();
      if (agora - lapisT > 160) { lapisT = agora; Lapis.rabiscar(Store.scene().id, lapisR, true); }
      Render.request();
    },
    up() {
      if (!lapisR || !g || g.type !== 'lapis') return;
      Lapis.rabiscar(Store.scene().id, lapisR, false);
      lapisR = null; g = null;
      Render.request(); UI.refresh && UI.refresh();
    },
  };

  T.ping = {
    hint: 'Clique para chamar a atenção de todos para um ponto. A tecla G faz o mesmo em qualquer ferramenta.',
    cursor: 'crosshair',
    down(p) { Act.ping(p.x, p.y); },
  };
  T.pan = { hint: 'Arraste para mover a câmera. Em qualquer ferramenta: espaço + arrastar, botão do meio ou botão direito.', cursor: 'grab' };

  /* ---- Troca de ferramenta ---- */
  function resetState() {
    if (g && (g.type === 'handle' || g.type === 'borda' || g.type === 'cels') && g.started) Store.cancel();
    else if (g && g.type === 'move' && g.moved) Store.cancel();
    else if (g && g.type === 'fog') Vision.restoreManual();
    g = null; chain = null; poly = null; ghost = null; bordaP = null; hoverCur = '';
    setHoverHint('');
  }
  function set(id, opt) {
    if (!T[id] || !allowed(id)) id = 'select';
    resetState();
    if (id !== 'ruler') ruler = null;
    if (id !== 'fx') App.fxPintar = null;
    App.tool = id;
    if (id !== 'select') App.hoverTok = null;
    if (opt && opt.wallKind) { App.opt.wallKind = opt.wallKind; if (opt.wallKind === 'door') App.opt.wallMode = 'line'; }   // porta não fecha sala
    if (id !== 'wall' && App.sel.some(s => s.c === 'walls')) setSel(App.sel.filter(s => s.c !== 'walls'));
    if (id !== 'terrain' && App.sel.some(s => s.c === 'shapes' && isTer(Store.get('shapes', s.id)))) setSel(App.sel.filter(s => !(s.c === 'shapes' && isTer(Store.get('shapes', s.id)))));
    cursor();
    Store.emit('tool');
    Render.request();
  }
  function cursor() {
    cv.style.cursor = pan ? 'grabbing' : App.keys.space ? 'grab' : App.tool === 'select' && hoverCur ? hoverCur : (T[App.tool].cursor || 'default');
  }

  /* ---- Eventos do mouse ---- */
  /* (lote 496, o Bruno) A câmera anda o pouco que o mouse andou desde a última vez, no zoom DE AGORA. Antes a conta partia da posição
     do começo do arrasto: se a rodinha girasse no meio (quem arrasta com o botão do meio está com o dedo nela), o mapa voava longe. */
  function andaVista(q, e) { App.view.x -= (e.clientX - q.sx) / App.view.z; App.view.y -= (e.clientY - q.sy) / App.view.z; q.sx = e.clientX; q.sy = e.clientY; Render.request(); }
  function trackMouse(p) {
    const m = App.mouse;
    m.sx = p.sx; m.sy = p.sy; m.x = p.x; m.y = p.y; m.inside = true;
  }
  /* O clique no mapa não move o foco sozinho (o preventDefault abaixo): sem isto, quem acabou de escrever num campo da
     casca — a conversa da mesa ao vivo — continuava com o teclado lá, e os atalhos da cena não chegavam (só voltavam
     depois de um ping pelo botão direito). O foco vem para a cena aqui. */
  function tomarFoco() {
    try { const pa = window.parent !== window ? window.parent.document.activeElement : null; if (pa && pa !== window.frameElement && pa.blur) pa.blur(); } catch (err) { /* página de outra origem: nada a fazer */ }
    if (!document.hasFocus()) try { window.focus(); } catch (err) { /* sem foco */ }
  }
  cv.addEventListener('pointerdown', e => {
    if (document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur();
    tomarFoco();
    if (Store.inTx() && !g) Store.commit();   // fecha edição ao vivo que tenha ficado aberta num campo
    UI.closeMenus();
    e.preventDefault();                      // o clique no mapa não rouba o foco nem seleciona texto
    const p = world(e);
    trackMouse(p);
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* sem captura, segue normal */ }
    if (e.button === 1 || (e.button === 0 && (App.keys.space || App.tool === 'pan'))) {
      e.preventDefault();
      pan = { sx: e.clientX, sy: e.clientY, meio: e.button === 1 };
      cursor();
      return;
    }
    if (e.button === 2 && typeof HabAcao !== 'undefined' && HabAcao.ativa()) { HabAcao.cancelar(); return; }      // (lote 185) o botão direito cancela a mira
    if (e.button === 2 && GolpeEsp.ativa()) { GolpeEsp.cancelar(); return; }      // (lote 454)
    if (e.button === 2 && Arremesso.ativa()) { Arremesso.cancelar(); return; }      // (lote 441)
    if (e.button === 2 && Mundo.ativa()) { Mundo.cancelar(); return; }      // (lote 481)
    if (e.button === 2 && Portais.ativa()) { Portais.cancelar(); return; }      // (lote 466)
    if (e.button === 2 && EfeitosMestre.ativa()) { EfeitosMestre.cancelar(); return; }      // (lote 436)
    if (e.button === 2 && typeof Vivo !== 'undefined' && Vivo.mirando()) { Vivo.cancelar(); return; }
    if (e.button === 2 && EncontroJogo.mirando()) { EncontroJogo.cancelar(); return; }      // (lote 571)
    if (e.button === 2 && typeof Chefe !== 'undefined' && Chefe.mirando()) { Chefe.cancelar(); return; }      // (lote 413)
    if (e.button === 2 && typeof Ataque !== 'undefined' && Ataque.ativa()) { Ataque.cancelar(); return; }        // (lote 318) a mira do ataque
    if (e.button === 2) { rdown = { sx: e.clientX, sy: e.clientY, moved: false }; return; }
    if (e.button !== 0) return;
    // (lote 8) escolhendo o real de um Clone: o clique escolhe (não seleciona nem arrasta)
    if (UI.escolhendoReal()) { const ht = hitTest(p, { tokensOnly: true, noProps: true }); UI.escolherReal(ht && ht.id); return; }
    if (typeof Vivo !== 'undefined' && Vivo.clique(p)) return;                            // (lote 391) o golpe e o tentáculo do chão
    if (EncontroJogo.clique(p)) return;      // (lote 571) onde o encontro acontece
    if (typeof Chefe !== 'undefined' && Chefe.clique(p)) return;                          // (lote 413) o golpe avisado do chefe
    if (Vento.down(p)) return;      // (lote 542)
    if (Ruir.down(p) || RuinaPlano.down(p) || Bombardeio.clique(p)) return;      // (lote 577)
    if (Pincel.down(p) || (!GolpeEsp.ativa() && !Arremesso.ativa() && !EfeitosMestre.ativa() && !HabAcao.ativa() && !Ataque.ativa() && !Portais.ativa() && Tornado.down(p))) return;      // (lote 531)
    if (Empurrao.clique(p)) return;                                                       // (lote 459)
    if (GolpeEsp.clique(p)) return;                                                       // (lote 454)
    if (Arremesso.clique(p)) return;                                                      // (lote 441)
    if (Mundo.clique(p)) return;      // (lote 481)
    if (Portais.clique(p)) return;                                                        // (lote 466)
    if (EfeitosMestre.clique(p)) return;                                                  // (lote 436) o efeito do mestre
    if (typeof HabAcao !== 'undefined' && HabAcao.clique(p)) return;                      // (lote 185) a mira de uma habilidade
    if (typeof Ataque !== 'undefined' && Ataque.clique(p)) return;                        // (lote 318) a mira do ataque
    if (typeof PainelBarras !== 'undefined' && PainelBarras.cliqueNoSelo(p)) return;      // (lote 44) o selo do painel de barras
    if (typeof PixelPincel !== 'undefined' && PixelPincel.down(p, e)) return;              // (lote 251) o pincel do mapa em pixel
    const t = T[App.tool];
    if (t.down) t.down(p, e);
  });
  cv.addEventListener('pointermove', e => {
    const p = world(e);
    trackMouse(p);
    if ((pan || rdown) && e.pointerType === 'mouse' && e.buttons === 0) { if (pan && pan.meio) soltouMeio = performance.now(); pan = rdown = null; cursor(); }      // soltou o botão fora da janela
    if (pan) { andaVista(pan, e); return; }
    if (rdown) {
      if (!rdown.moved && Math.hypot(e.clientX - rdown.sx, e.clientY - rdown.sy) > 5) { rdown.moved = true; cv.style.cursor = 'grabbing'; }
      if (rdown.moved) andaVista(rdown, e);
      return;
    }
    if (Vento.move(p)) return;      // (lote 542)
    Bombardeio.move(p); if (Ruir.move(p) || RuinaPlano.move(p)) return;
    if (Pincel.move(p) || Tornado.move(p)) return;      // (lote 531)
    EfeitosMestre.mover(p); Portais.mover(p); Mundo.mover(p); Arremesso.mover(p); GolpeEsp.mover(p); Empurrao.mira(p);
    if (typeof HabAcao !== 'undefined') HabAcao.mover(p);                                 // (lote 185) a mira segue o cursor
    if (typeof Vivo !== 'undefined') Vivo.mover(p);                                     // (lote 391) a mira do golpe
    if (typeof ChefeMec !== 'undefined' && ChefeMec.mirando()) ChefeMec.mover(p);      // (lote 420) o golpe em linha ou em cone gira em volta do chefe
    if (typeof Ataque !== 'undefined') Ataque.mover(p);                                   // (lote 318)
    if (typeof PixelPincel !== 'undefined' && PixelPincel.move(p, e)) return;
    const t = T[App.tool];
    if (t.move) t.move(p, e);
    UI.status();
  });
  function pointerEnd(e) {
    const p = world(e);
    if (pan) { if (pan.meio) soltouMeio = performance.now(); pan = null; cursor(); return; }
    if (Vento.up()) return;      // (lote 542)
    if (Ruir.up() || RuinaPlano.up()) return;
    if (Pincel.up() || Tornado.up()) return;      // (lote 531)
    if (rdown) {
      const moved = rdown.moved;
      rdown = null; cursor();
      if (!moved && e.type === 'pointerup') UI.contextMenu(p, e.clientX, e.clientY);
      return;
    }
    if (typeof PixelPincel !== 'undefined' && PixelPincel.up(world(e), e)) return;
    const t = T[App.tool];
    if (e.type !== 'pointerup') { resetState(); Render.request(); return; }
    if (t.up) t.up(p, e);
    if (e.button !== 0) return;
    const now = performance.now();
    if (lastUp && now - lastUp.t < 380 && Math.hypot(e.clientX - lastUp.x, e.clientY - lastUp.y) < 7) {
      lastUp = null;
      const t2 = T[App.tool];
      if (t2.dbl) t2.dbl(p, e);
    } else lastUp = { t: now, x: e.clientX, y: e.clientY };
  }
  cv.addEventListener('pointerup', pointerEnd);
  cv.addEventListener('pointercancel', pointerEnd);
  cv.addEventListener('pointerleave', () => { App.mouse.inside = false; if (!g) { ghost = null; setHoverTok(null); Render.request(); } setHoverHint(''); UI.status(); });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('mousedown', e => e.preventDefault());
  cv.addEventListener('wheel', e => {
    e.preventDefault();
    if ((e.buttons & 4) || (pan && pan.meio) || performance.now() - soltouMeio < 250) return;      // (lote 496) arrastando com o botão do meio: o giro sem querer não dá zoom
    const p = world(e);
    const dy = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
    Render.zoomAt(p.sx, p.sy, App.view.z * Math.exp(-dy * (e.ctrlKey ? 0.008 : 0.0016)));
    UI.status();
  }, { passive: false });

  /* ---- Teclado ---- */
  function undo() { const e = Store.undo(); if (e) { pruneSel(); UI.toast('Desfeito' + (e.label ? ': ' + e.label.toLowerCase() : '') + '.'); } }
  function redo() { const e = Store.redo(); if (e) { pruneSel(); UI.toast('Refeito' + (e.label ? ': ' + e.label.toLowerCase() : '') + '.'); } }

  /* (lote 177) As setas apertadas agora (para a diagonal do Shift+setas dos guardas) e os guardas do atalho: o guarda sob
     o mouse que não está na seleção, ou os guardas selecionados, ou o que está sob o mouse. */
  const setas = new Set();
  window.addEventListener('keydown', e => { if (e.key && e.key.startsWith('Arrow')) setas.add(e.key); }, true);
  window.addEventListener('keyup', e => { if (e.key) setas.delete(e.key); }, true);
  window.addEventListener('blur', () => setas.clear());
  function guardasDoAtalho() {
    const hit = App.mouse.inside ? hitTest(App.mouse, { tokensOnly: true, noProps: true }) : null, sob = hit ? Store.get('tokens', hit.id) : null;
    if (sob && Rondas.ehGuarda(sob) && !selHas('tokens', sob.id)) return [sob];
    const sel = selOf('tokens').filter(Rondas.ehGuarda);
    return sel.length ? sel : sob && Rondas.ehGuarda(sob) ? [sob] : [];
  }
  window.addEventListener('keydown', e => {
    if (UI.modalOpen()) return;
    const fk = focusKind(e.target);
    if (fk === 'text') return;                                   // digitando num campo: nenhum atalho
    const k = e.key, lk = k.length === 1 ? k.toLowerCase() : k, mod = e.ctrlKey || e.metaKey;
    // Espaço e Enter num botão ou caixa de marcar acionam o próprio controle; setas num deslizante ajustam o valor.
    if ((e.code === 'Space' || k === 'Enter') && fk !== 'none') return;
    if (fk === 'range' && k.startsWith('Arrow')) return;
    if (e.code === 'Space') { e.preventDefault(); if (!App.keys.space) { App.keys.space = true; cursor(); } return; }
    const t = T[App.tool];
    if (!mod && t.key && t.key(e)) { e.preventDefault(); return; }
    if (mod) {
      if (lk === 'z' && !e.shiftKey && App.tool === 'lapis' && typeof Lapis !== 'undefined') { e.preventDefault(); Lapis.desfazer(Store.scene().id); }     // (lote 65) com o lápis, o Ctrl+Z desfaz o rabisco
      else if (lk === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      else if (lk === 'y') { e.preventDefault(); redo(); }
      else if (lk === 'c') { const n = Act.copySel(); if (n) UI.toast(n === 1 ? 'Copiado. Ctrl+V cola onde o cursor estiver.' : `${n} itens copiados. Ctrl+V cola onde o cursor estiver.`); }
      else if (lk === 'd') { e.preventDefault(); Act.duplicateSel(); }
      else if (lk === 'a' && isGM()) { e.preventDefault(); setSel(Store.scene().tokens.filter(x => !(mestrando() && x.prop)).map(x => ({ c: 'tokens', id: x.id }))); }
      return;
    }
    if (k === 'Delete' || k === 'Backspace') {
      // (lote 83) em Mestrando, o Delete não apaga peças do mapa (só tokens e efeitos)
      if (mestrando() && App.sel.some(ehDoMapa)) { const fica = App.sel.filter(x => !ehDoMapa(x)); if (!fica.length) { avisoMestrando(); return; } setSel(fica); }
      const n = Act.deleteSel();
      if (n) { e.preventDefault(); UI.toast(n === 1 ? 'Item apagado.' : `${n} itens apagados.`, { action: 'Desfazer', run: undo }); }
      return;
    }
    if (k === 'PageUp' || k === 'PageDown') {                    // (lote 82) sobe ou desce um andar, pela passagem mais perto
      if (UI.andarVertical(k === 'PageUp' ? 1 : -1)) e.preventDefault();
      return;
    }
    if (k === 'Escape') {
      if (UI.escolhendoReal()) { UI.fimEscolhaReal(); UI.toast('O real fica onde está (a coroa).'); return; }      // (lote 8)
      if (g) { resetState(); Render.request(); }
      else if (App.sel.length) setSel([]);
      else if (App.tool !== 'select') set('select');
      return;
    }
    /* (lote 177, pedido do Bruno) Os guardas, só o mestre: Shift+1, 2, 3 trocam o estado (Calmo, Desconfiado, Alerta);
       Shift+setas viram para onde ele olha, sem andar (duas setas juntas: a diagonal). Vale o guarda sob o mouse ou, sem
       nenhum embaixo, os guardas selecionados. Sem guarda, as setas com Shift andam como sempre. */
    if (e.shiftKey && isGM() && /^(Digit|Numpad)[123]$/.test(e.code)) {
      e.preventDefault();
      if (e.repeat) return;
      const gs = guardasDoAtalho(), est = Rondas.ESTADOS[+e.code.slice(-1) - 1];
      if (!gs.length) { UI.toast('Passe o mouse sobre um guarda (ou selecione os guardas) e aperte Shift+1, 2 ou 3.'); return; }
      Rondas.mudarEstado(gs, est[0]);
      if (gs.length === 1) UI.toast(gs[0].name + ': ' + est[1] + '.', { key: 'rondas', action: 'Desfazer', run: undo });
      return;
    }
    if (e.shiftKey && isGM() && setas.size && k.startsWith('Arrow')) {
      const gs = guardasDoAtalho();
      if (gs.length) {
        e.preventDefault();
        const dx = (setas.has('ArrowRight') ? 1 : 0) - (setas.has('ArrowLeft') ? 1 : 0), dy = (setas.has('ArrowDown') ? 1 : 0) - (setas.has('ArrowUp') ? 1 : 0);
        if ((dx || dy) && !e.repeat) Rondas.virarPara(gs, Math.round(Math.atan2(dy, dx) * 180 / Math.PI));
        return;
      }
    }
    if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') {
      if (nudge(k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0, k === 'ArrowUp' ? -1 : k === 'ArrowDown' ? 1 : 0)) e.preventDefault();
      return;
    }
    /* (lote 23) As letras são atalhos: a tecla não segue adiante. Senão, quando o atalho abre uma janela que já põe o
       cursor num campo (o N com a tela das barrinhas, o K com o ataque, o F…), a própria letra cai escrita no campo. */
    if (k.length === 1 && /\p{L}/u.test(k)) e.preventDefault();
    if (k === '+' || k === '=') { const [w, hh] = Render.size(); Render.zoomAt(w / 2, hh / 2, App.view.z * 1.25); UI.status(); return; }
    if (k === '-') { const [w, hh] = Render.size(); Render.zoomAt(w / 2, hh / 2, App.view.z / 1.25); UI.status(); return; }
    if (k === '0' || k === 'Home') { Render.fit(); UI.status(); return; }
    if (/^[1-9]$/.test(k)) { UI.abaPorNumero(+k); return; }                 // (lote 26) as abas do painel
    // (lote 127) Shift+W: os guardas andam um passo da ronda (só o mestre; segurar não repete). O W sozinho continua a parede.
    if (lk === 'w' && e.shiftKey) { if (!e.repeat && isGM()) Rondas.avancar(); return; }
    if (lk === 'g' && e.shiftKey) { if (!e.repeat && isGM()) trocarGrade(); return; }      // (lote 130) Shift+G: Na grade / Livre
    if (lk === 'g') { if (App.mouse.inside) Act.ping(App.mouse.x, App.mouse.y); return; }
    if (lk === 'f') { if (e.shiftKey) Luta.rolagemGeral(); else Luta.atributos(); return; }   // F: os atributos do token sob o cursor (ou do selecionado); Shift+F: a rolagem geral
    if (lk === 's' && e.shiftKey) { if (!e.repeat) GolpeEsp.abrir(); return; }      // (lote 454) Shift+S: os golpes especiais
    if (lk === 'x' && e.shiftKey) { if (!e.repeat) Arremesso.abrir(); return; }      // (lote 441) Shift+X: destruir o cenário
    if (lk === 'o' && e.shiftKey && isGM()) { if (!e.repeat) Portais.abrir(); return; }      // (lote 466) Shift+O: portais e fendas
    if (lk === 'r' && e.shiftKey && isGM()) { if (!e.repeat) RegiaoUI.rapido(); return; }      // (lote 492) Shift+R: planejar em volta deste mapa
    if (lk === 'd' && e.shiftKey && isGM()) { if (!e.repeat) Pincel.abrir(); return; }      // (lote 531) Shift+D: o pincel da destruição
    if (lk === 'e' && e.shiftKey && isGM()) { if (!e.repeat) EfeitosMestre.abrir(); return; }      // (lote 436) Shift+E: lançar um efeito no mapa
    if (lk === 'e') { Luta.equipamentos(); return; }       // os equipamentos do token sob o cursor (ou do selecionado): um clique equipa
    if (lk === 'n') {                       // passar (N) e voltar (Shift+N) o turno — só o mestre
      if (!isGM()) { UI.toast('Quem passa a vez é o mestre.'); return; }
      UI.passarTurno(e.shiftKey ? -1 : 1);
      return;
    }
    // (lote 419) Shift+C: o chefe — cria o token do chefe onde está o mouse (ou o token sob o mouse vira chefe) e abre o "Montar o chefe"
    if (lk === 'm' && e.shiftKey && isGM()) { if (!e.repeat) Mundo.alterna(); return; }      // (lote 481) Shift+M: o painel do mundo espiritual
    if (lk === 'b' && e.shiftKey && isGM()) { if (!e.repeat) ChefePainel.alterna(); return; }      // (lote 472) Shift+B: a tela de comando do chefe
    if (lk === 'c' && e.shiftKey) { if (!e.repeat && isGM() && typeof Chefe !== 'undefined') Chefe.criarRapido(); return; }
    if (lk === 'c') { Luta.disputa(); return; }            // disputa entre dois tokens (só o mestre)
    if (lk === 'k') {                       // ataque com defesa: o token sob o cursor, ou os selecionados (só o mestre)
      if (!isGM()) { UI.toast('O ataque com defesa é do mestre.'); return; }
      const hit = App.mouse.inside ? hitTest(App.mouse, { tokensOnly: true, noProps: true }) : null, sel = selOf('tokens').filter(x => !x.prop);
      // sob o cursor um dos selecionados: vale a seleção inteira; outro token: só ele
      const toks = hit && !selHas('tokens', hit.id) ? [Store.get('tokens', hit.id)] : sel.length ? sel : [];
      if (toks.length) Luta.ataque(toks);
      else UI.toast('Para o ataque com defesa, passe o mouse sobre um token (ou selecione os alvos) e aperte K.');
      return;
    }
    // (lote 318) A: atacar com o token selecionado que é seu (o mestre: qualquer um); Shift+A: a mira de antes (marcar o alvo)
    if (lk === 'a' && !e.shiftKey && typeof Ataque !== 'undefined') {
      const meu = selOf('tokens').filter(x => !x.prop && (isGM() || ownsTok(x)));
      if (meu.length === 1 || (!isGM() && Store.scene().tokens.filter(x => ownsTok(x) && !x.prop).length === 1)) { if (!e.repeat) Ataque.atacar(meu[0] || null); return; }
    }
    if (lk === 'a') {                       // mira: o token sob o cursor, ou os selecionados
      if (!can('target')) return;
      const hit = App.mouse.inside ? hitTest(App.mouse, { tokensOnly: true, noProps: true }) : null;
      const toks = hit ? [Store.get('tokens', hit.id)] : selOf('tokens').filter(x => !x.prop);
      if (toks.length) Act.targetToggle(toks);
      else UI.toast('Para mirar, passe o mouse sobre um token e aperte A.');
      return;
    }
    // (lote 362) Q: o pincel do mapa em pixel (abre e fecha), para o mestre, em qualquer modo
    if (lk === 'q' && isGM() && typeof PixelPincel !== 'undefined') { if (PixelPincel.ativo()) PixelPincel.sair(); else PixelPincel.abrir(); if (UI.refresh) UI.refresh(); return; }
    if (lk === 'y' && App.tool === 'fx' && UI.procurarZona()) { e.preventDefault(); return; }      // (lote 440) Y de novo: escolher a zona pelo nome
    if (KEYS[lk] && CONSTRUCAO.has(KEYS[lk]) && mestrando()) { avisoMestrando(); return; }
    if (KEYS[lk] && allowed(KEYS[lk])) set(KEYS[lk], KEYS[lk] === 'wall' ? { wallKind: lk === 'd' ? 'door' : 'wall' } : null);
  });
  window.addEventListener('keyup', e => { if (e.code === 'Space') { App.keys.space = false; cursor(); } });
  window.addEventListener('blur', () => { App.keys.space = false; cursor(); });

  function drawPreview(ctx, px, sc) {
    const t = T[App.tool];
    if (t.preview) t.preview(ctx, px, sc);
  }

  Store.on('scene', id => { if (isGM()) { visaoDaCena(id || (Store.scene() || {}).id); Store.emit('tool'); } });
  return { blockedPath, bordaAgora: () => bordaP, prontoFx, pintarFx, pintandoFx: () => !!efPintado(), MINI, LIST, GRUPOS, set, allowed, naGrade: () => naGrade, trocarGrade, gradeDaImagem, mestrando, trocarVisao, visaoDaCena, ehDoMapa, handles, drawPreview, rascunhoLapis: () => (lapisR ? { id: lapisR.id, c: lapisR.c, s: 0, p: lapisR.p } : null), hitTest, hitTerrain, undo, redo, busy: () => !!g, hint: () => hoverHint || (mestrando() && App.tool === 'select' ? 'Mestrando: arraste os tokens; um clique abre e fecha portas; dois cliques acendem luzes e abrem baús e passagens. O resto do mapa fica parado.' : T[App.tool].hint) || '', cancel() { resetState(); Render.request(); } };
})();
