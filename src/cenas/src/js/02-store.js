/* ---------------------------------------------------------------
   2. STORE — estado + operações
   Toda alteração de cena passa por uma operação:
     { t:'add', c, v, i? }   inclui um objeto na coleção c
     { t:'del', c, id }      remove
     { t:'upd', c, id, p }   altera campos do objeto (p = patch raso)
     { t:'scn', p }          altera campos da própria cena
     { t:'ord', c, ids }     reordena a coleção
   Cada gesto do usuário é uma transação (begin/commit) e vira um passo
   de desfazer. Store.on('commit') recebe as operações já aplicadas:
   é ali que entra o envio para o Supabase.
   --------------------------------------------------------------- */
const Store = (() => {
  const S = { scenes: {}, order: [], current: null, players: [], assets: {}, prefs: {}, pastas: { lista: [], de: {}, mae: {} } };
  const hist = new Map();           // id da cena → { undo: [], redo: [] }
  const subs = {};
  let tx = null;
  const MAX_UNDO = 120;

  const on = (ev, fn) => { (subs[ev] = subs[ev] || []).push(fn); };
  const emit = (ev, a, b, c) => { for (const fn of subs[ev] || []) fn(a, b, c); };

  const scene = () => S.scenes[S.current];
  const get = (c, id) => { const sc = scene(); return sc && sc[c] ? sc[c].find(o => o.id === id) : undefined; };
  const H = () => { let x = hist.get(S.current); if (!x) { x = { undo: [], redo: [] }; hist.set(S.current, x); } return x; };

  // Aplica a operação (na cena aberta, ou na cena `em`) e devolve a operação inversa.
  function raw(op, em) {
    const sc = em || scene();
    switch (op.t) {
      case 'add': {
        const arr = sc[op.c];
        const i = op.i == null ? arr.length : clamp(op.i, 0, arr.length);
        arr.splice(i, 0, op.v);
        return { t: 'del', c: op.c, id: op.v.id };
      }
      case 'del': {
        const arr = sc[op.c];
        const i = arr.findIndex(o => o.id === op.id);
        if (i < 0) return null;
        const [v] = arr.splice(i, 1);
        return { t: 'add', c: op.c, v, i };
      }
      case 'upd': {
        const o = sc[op.c].find(x => x.id === op.id);
        if (!o) return null;
        const prev = {};
        for (const k in op.p) { prev[k] = o[k]; o[k] = op.p[k]; }
        return { t: 'upd', c: op.c, id: op.id, p: prev };
      }
      case 'scn': {
        const prev = {};
        for (const k in op.p) { prev[k] = sc[k]; sc[k] = op.p[k]; }
        return { t: 'scn', p: prev };
      }
      case 'ord': {
        const arr = sc[op.c];
        const prev = arr.map(o => o.id);
        const byId = new Map(arr.map(o => [o.id, o]));
        const next = op.ids.map(id => byId.get(id)).filter(Boolean);
        for (const o of arr) if (!op.ids.includes(o.id)) next.push(o);
        arr.length = 0; arr.push(...next);
        return { t: 'ord', c: op.c, ids: prev };
      }
    }
    return null;
  }

  function begin(label) {
    if (!tx) tx = { label: label || '', fwd: [], inv: [], idx: new Map(), scene: S.current };
    return tx;
  }
  const inTx = () => !!tx;

  function push(op) {
    const auto = !tx;
    if (auto) begin(op.label);
    // Junta alterações repetidas do mesmo objeto (arrastar gera centenas delas).
    const key = op.t === 'upd' ? op.c + ':' + op.id : op.t === 'scn' ? 'scn' : null;
    const merged = key && tx.idx.get(key);
    const inv = raw(op);
    if (inv) {
      if (merged) {
        for (const k in op.p) {
          if (!(k in merged.inv.p)) merged.inv.p[k] = inv.p[k];
          merged.fwd.p[k] = op.p[k];
        }
      } else {
        const f = op.t === 'upd' || op.t === 'scn' ? Object.assign({}, op, { p: Object.assign({}, op.p) }) : op;
        tx.fwd.push(f);
        tx.inv.unshift(inv);
        if (key) tx.idx.set(key, { fwd: f, inv });
        else tx.idx.clear();
      }
      emit('live', op, inv);         // quem escuta recebe também o estado anterior (inv)
    }
    if (auto) commit();
    return !!inv;
  }

  /* (lote 7) Quem acerta alguma coisa no fim de cada passo, dentro dele (o mesmo Desfazer): o Escudado sem sobrevida
     sai, e o Agigantado e o Encolhido mudam o tamanho do token. Cada um recebe o passo ({ fwd, inv }). */
  const finais = [];
  function commit() {
    if (!tx) return;
    if (tx.fwd.length && finais.length && !tx.fim) { tx.fim = true; for (const f of finais) { try { f(tx); } catch (e) { console.error(e); } } }
    const t = tx; tx = null;
    if (!t.fwd.length) return;
    const hh = H();
    hh.undo.push({ label: t.label, fwd: t.fwd, inv: t.inv });
    if (hh.undo.length > MAX_UNDO) hh.undo.shift();
    hh.redo.length = 0;
    emit('commit', { sceneId: S.current, label: t.label, ops: t.fwd, inv: t.inv });     // inv: como cada coisa estava antes
  }

  function cancel() {
    if (!tx) return;
    const t = tx; tx = null;
    for (const op of t.inv) { raw(op); emit('live', op); }
    emit('commit', { sceneId: S.current, label: '', ops: [] });
  }

  function undo() {
    if (tx) commit();
    const hh = H(); const e = hh.undo.pop();
    if (!e) return null;
    for (const op of e.inv) { raw(op); emit('live', op); }
    hh.redo.push(e);
    emit('commit', { sceneId: S.current, label: e.label, ops: e.inv, inv: e.fwd, undo: true });
    return e;
  }
  function redo() {
    if (tx) commit();
    const hh = H(); const e = hh.redo.pop();
    if (!e) return null;
    for (const op of e.fwd) { raw(op); emit('live', op); }
    hh.undo.push(e);
    emit('commit', { sceneId: S.current, label: e.label, ops: e.fwd, inv: e.inv, redo: true });
    return e;
  }

  return {
    S, on, emit, scene, get, begin, commit, cancel, inTx, undo, redo,
    /* (lote 82) Esquece, no desfazer de uma cena, os passos que mexem com estes ids (e os de antes deles, que vêm
       antes na mesma linha): usado quando tokens trocam de cena — desfazer aqui não pode trazer de volta uma vez na
       iniciativa, uma mira ou um movimento de quem já está em outra cena. O refazer, se fala deles, é esquecido todo. */
    esquecer(sceneId, ids) {
      const x = hist.get(sceneId);
      if (!x || !ids || !ids.length) return 0;
      const fala = e => { const j = JSON.stringify([e.fwd, e.inv]); return ids.some(id => j.includes('"' + id + '"')); };
      let i = -1;
      for (let k = x.undo.length - 1; k >= 0; k--) if (fala(x.undo[k])) { i = k; break; }
      const n = i + 1;
      if (n) x.undo.splice(0, n);
      if (x.redo.some(fala)) x.redo.length = 0;
      if (n && sceneId === S.current) emit('commit', { sceneId, label: '', ops: [] });
      return n;
    },
    limpaPassos(sceneId) { hist.delete(sceneId); },      // (lote 535) o mapa andou: os passos de antes falam de posições que mudaram
    canUndo: () => H().undo.length > 0,
    canRedo: () => H().redo.length > 0,
    add: (c, v, i) => push({ t: 'add', c, v, i }),
    del: (c, id) => push({ t: 'del', c, id }),
    // (lote 132) o guarda arrastado à mão vira para onde foi (Rondas.virar põe o rumo novo no mesmo passo)
    upd: (c, id, p) => push({ t: 'upd', c, id, p: (c === 'tokens' && typeof Rondas !== 'undefined' && Rondas.virar(id, p)) || p }),
    scn: p => push({ t: 'scn', p }),
    ord: (c, ids) => push({ t: 'ord', c, ids }),
    // Operação que veio de fora (a ficha do personagem, outro aparelho): vale na hora e avisa a tela, mas não entra no desfazer.
    remote(op) {
      if (tx) commit();
      const inv = raw(op);
      if (!inv) return false;
      emit('live', op, inv);
      emit('commit', { sceneId: S.current, label: '', ops: [op], inv: [inv], remote: true });
      return true;
    },
    /* Várias operações de fora de uma vez, numa cena qualquer da mesa (a que os jogadores estão vendo pode não ser a
       que o mestre tem aberta). Na cena aberta, a tela acompanha cada uma; nas outras, só o estado muda. Avisa uma
       vez no fim. Devolve quantas valeram. */
    remoteIn(sceneId, ops) {
      const sc = S.scenes[sceneId];
      if (!sc || !ops.length) return 0;
      const aqui = sceneId === S.current, done = [], invs = [];
      if (aqui && tx) commit();
      for (const op of ops) {
        const inv = raw(op, sc);
        if (!inv) continue;
        done.push(op); invs.unshift(inv);
        if (aqui) emit('live', op, inv); else emit('fora', op, inv, sceneId);      // (lote 309) o que mudou numa cena que não está aberta
      }
      if (done.length) emit('commit', { sceneId, label: '', ops: done, inv: invs, remote: true });
      return done.length;
    },
    // Agrupa várias operações num único passo de desfazer.
    tx(label, fn) { const own = !tx; begin(label); try { fn(); } finally { if (own) commit(); } },
    aoFechar(fn) { if (typeof fn === 'function') finais.push(fn); },

    /* Operações fora do desfazer: cenas, jogadores e preferências. */
    setCurrent(id) { if (tx) commit(); if (S.scenes[id]) { S.current = id; emit('scene', id); } },
    addScene(sc) {
      // (lote 535) a cópia de uma janela do mundo grande é uma cena comum: dois mapas não podem dividir o mesmo cofre
      if (sc.gm && Object.keys(S.scenes).some(k => { const g = S.scenes[k].gm; return g && g.m === sc.gm.m && !(sc.gm.x0 >= g.x0 + g.w || g.x0 >= sc.gm.x0 + sc.gm.w || sc.gm.y0 >= g.y0 + g.h || g.y0 >= sc.gm.y0 + sc.gm.h); })) { delete sc.gm; delete sc.gmz; }
      S.scenes[sc.id] = sc; S.order.push(sc.id); emit('meta', { scene: sc.id }); },
    removeScene(id) {
      delete S.scenes[id]; hist.delete(id);
      S.order = S.order.filter(x => x !== id);
      emit('meta', { removed: id });
    },
    meta(info) { emit('meta', info || {}); },
  };
})();
