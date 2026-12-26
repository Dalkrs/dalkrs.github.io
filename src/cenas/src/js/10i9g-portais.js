/* ---------------------------------------------------------------
   10i9g. OS PORTAIS E AS FENDAS (lote 466). Shift+O (ou o botão direito no mapa, ou o botão no alto de "Lançar um efeito"). Só o mestre.
   · Três perguntas: que portal é, o que acontece e de que tamanho. Depois, o clique no mapa.
   · O que fica aberto mora na cena: sc.por = [{ id, j (o jeito), f: 'chao' | 'fenda', x, y, r, an, mj (os jogadores veem), nm, nt }]. O que
     o jogador não vê nem sai do aparelho do mestre (07c).
   · Pelo portal aberto: sair criaturas (as escondidas da cena, as que entraram, ou cópias), entrar alguém, puxar quem está perto, fechar.
   · O que passa (abrir, a estaca, fechar) é um sinal dos golpes ('porabre', 'porestaca'…), com o jeito em `al`. O desenho: 10i9h.
   --------------------------------------------------------------- */
const PORTAIS = {
  // [nome, a cor, a cor de dentro, a segunda cor, as marcas no chão, ['portal …', 'fenda …'], o que cai dele, o grupo]. Os 21 do lote 469 entram em 10i9j e 10i9k
  infernal: ['Demoníaco', '#ff5a1a', '#1a0404', '#ffd35a', ['queimado', 'veias'], ['demoníaco', 'demoníaca'], 'Estaca infernal', 'Clássicos'], dimensional: ['Dimensional', '#3ae8ff', '#0a0826', '#ff3ad8', ['raio', 'circulo'], ['dimensional', 'dimensional'], 'Lâmina dimensional', 'Clássicos'], vazio: ['Vazio', '#a06aff', '#000004', '#f4ecff', ['sombra', 'raio'], ['do vazio', 'do vazio'], 'Espinho do vazio', 'Clássicos'],
  espirito: ['Espiritual', '#a8dcff', '#0c2a4a', '#ffffff', ['luz', 'petalas'], ['espiritual', 'espiritual'], 'Lança espiritual', 'Clássicos'], arcano: ['Arcano', '#ffc23a', '#1c1238', '#fff0b0', ['circulo', 'luz'], ['arcano', 'arcana'], 'Estaca arcana', 'Clássicos'],
};
const Portais = (() => {
  const setTimeout = (fn, ms) => window.setTimeout(Previa.prende(fn), ms);      // (lote 467) cada relógio lembra de qual golpe ele é
  const K = () => GolpeEsp.kit, T = id => (id ? Store.get('tokens', id) : null), num = v => typeof v === 'number' && isFinite(v), MAX = 6, toast = (t, o) => UI.toast(t, Object.assign({ key: 'por' }, o));
  const ACOES = [['abre', '🌀', 'Abrir e deixar aberto', 'Fica no mapa. Você solta criaturas por ele quando quiser.'], ['fenda', '⚡', 'Rasgar uma fenda', 'Um rasgo comprido no espaço. Você clica onde começa e onde termina.'], ['estaca', '📍', 'O golpe do portal', 'Um portal abre no alto e lança o golpe dele.'], ['chuva', '🗡️', 'Chuva de golpes', 'Vários portais no alto, um golpe de cada um.'], ['puxa', '🕳️', 'Engolir a área', 'O portal abre no chão e puxa quem está perto.']];
  const TAM = [[1, 'Pequeno'], [2, 'Médio'], [3, 'Grande'], [5, 'Gigante']], op = { j: 'infernal', a: 'abre', r: 2, mj: 1, marca: true, co: false };
  const limpa = l => { const out0 = (Array.isArray(l) ? l : []).filter(p => p && typeof p === 'object' && num(p.x) && num(p.y) && PORTAIS[p.j]), ab = out0.filter(p => !p.ci).slice(0, MAX), out = ab.concat(out0.filter(p => p.ci).slice(-12)).map(p => Object.assign({ id: String(p.id || 'p').slice(0, 30), j: p.j, f: p.f === 'fenda' ? 'fenda' : 'chao', x: Math.round(p.x), y: Math.round(p.y), r: clamp(Number(p.r) || 2, 0.6, 12), an: clamp(Number(p.an) || 0, -7, 7), mj: p.mj ? 1 : 0, nt: Number(p.nt) || 0 }, p.ox || p.oy ? { ox: Math.round(Number(p.ox) || 0), oy: Math.round(Number(p.oy) || 0) } : null, p.co && Contagio.limpa(p.co) ? { co: Contagio.limpa(p.co) } : null, p.fe && (p.co || p.ci) ? { fe: 1 } : null, p.fe && p.ci ? { ci: 1 } : p.fe ? null : PortalMais.limpa(p))); return out.length ? out : null; };
  const lista = () => (Store.scene() && Store.scene().por) || [], de = id => lista().find(p => p.id === id), nomeDe = p => (p.f === 'fenda' ? 'Fenda ' + PORTAIS[p.j][5][1] : 'Portal ' + PORTAIS[p.j][5][0]);
  const poe = (rot, l) => Store.tx(rot, () => Store.scn({ por: limpa(l) })), muda = (rot, id, o) => poe(rot, lista().map(p => (p.id === id ? Object.assign({}, p, o) : p)));
  const sinal = (g, p, o) => { const s = Object.assign({ g, a: '', al: p.j, c: PORTAIS[p.j][1], c2: PORTAIS[p.j][3], r: p.r, ms: 1000, pts: [[p.x, p.y]] }, o); if (p.mj === 0) { GolpeEsp.toca(s); return; } K().manda(s); };      // o portal secreto só toca aqui
  const depois = (ms, fn) => { const c = Store.S.current; setTimeout(() => { if (Store.S.current === c) fn(); }, ms); };
  function marcaChao(p, k) { if (!op.marca || p.mj === 0) return; const c = Store.scene().cell; K().marcas(PORTAIS[p.j][4].slice(0, k || 2).map(m => [m, p.x, p.y, c * p.r * (m === 'veias' ? 1.5 : 1.15), m === 'veias' ? { c: PORTAIS[p.j][1] } : undefined]), 'O portal marca o chão'); }

  /* ---------------- fazer ---------------- */
  function abrirEm(x, y, r, o) {
    if (lista().filter(p => !p.ci).length >= MAX) { toast(`Já são ${MAX} portais abertos. Feche um.`); return null; } const p = limpa([Object.assign({ id: uid('po'), j: op.j, f: 'chao', x, y, r, mj: op.mj, nt: Date.now() }, o)])[0]; poe('Abrir ' + nomeDe(p).toLowerCase(), lista().concat(p));
    sinal('porabre', p, { ms: 1100, bat: [[0, 'som'], [420, 'clarao'], [460, 'treme']] }); depois(450, () => marcaChao(p)); if (op.co && !(o && o.semCo)) depois(1100, () => Contagio.ligar(p.id)); return p;
  }
  function estaca(x, y, n) {
    const sc = Store.scene(), c = sc.cell, r = op.r, p = { j: op.j, x: Math.round(x), y: Math.round(y), r, mj: 1 }, chuva = n > 1, pts = chuva ? Array.from({ length: n }, (_, i) => { const a = i * 2.4 + Math.random() * 0.7, d = i ? r * c * Math.sqrt(i / n) : 0; return [Math.round(clamp(x + Math.cos(a) * d, 0, sc.cols * c)), Math.round(clamp(y + Math.sin(a) * d, 0, sc.rows * c))]; }) : [[p.x, p.y]];
    const rs = chuva ? 0.75 : Math.max(0.7, r * 0.6), dur = 820 + (pts.length - 1) * 150; sinal(chuva ? 'porchuva' : 'porestaca', p, { r: rs, pts, ms: 3200 + (pts.length - 1) * 150, bat: [[0, 'som']].concat(pts.slice(0, 6).map((_, i) => [820 + i * 150, 'treme'])) });
    depois(dur, () => { if (op.marca) K().marcas(pts.slice(0, 8).map(q => ['cratera', q[0], q[1], rs * c]).concat([[PORTAIS[p.j][4][0], p.x, p.y, (chuva ? r : rs * 1.5) * c]]), 'A estaca marca o chão'); const l = Arremesso.kit.noCirculo(Store.scene(), p.x, p.y, (chuva ? r + 0.4 : rs + 0.2) * c, []); K().leva(PORTAIS[p.j][6] + (chuva ? ' (chuva)' : ''), '', chuva ? 3 : 4, l, null, undefined, { org: [p.x, p.y] }); });
  }
  const pertos = p => { const sc = Store.scene(), c = sc.cell, R = (p.f === 'fenda' ? p.r * 1.2 : p.r) + 2.5; return sc.tokens.filter(t => !t.prop && !t.hidden && !t.clone && Math.hypot(tokC(t, sc)[0] - p.x, tokC(t, sc)[1] - p.y) <= R * c); };
  function puxar(id) {
    const p = de(id); if (!p) return; const sc = Store.scene(), c = sc.cell, l = pertos(p).filter(t => !Previa.escapou(t.id)); sinal('porpuxa', p, { ms: 1500, bat: [[0, 'som'], [700, 'treme']] }); if (!l.length) return toast('Ninguém está perto do portal.');
    Store.tx('O portal puxa', () => l.forEach((t, i) => { const [x, y] = tokC(t, sc), g = Math.atan2(y - p.y, x - p.x), d = Math.hypot(x - p.x, y - p.y), m = Math.min(d, p.r * c * 0.45 + (i % 2) * c * 0.3), f = Arremesso.kit.atePara(sc, x, y, p.x + Math.cos(g) * m, p.y + Math.sin(g) * m); K().anda(t, f.x, f.y, K().vo(x, y, 'reto', 900, { e: 200 })); }));
    depois(1100, () => K().leva(nomeDe(p), '', 2, l, null, 'preso', { org: [p.x, p.y] }));
  }
  // (lote 467) a disputa antes da estaca e do puxão
  const previa = (nome, l, org, ms, fn) => Previa.pede({ nome, de: '', ids: l.map(t => t.id), cancela: () => toast('Cancelado.'), ok: r => { Previa.desvia(r.fora, org, ms); fn(); } });
  function decideEstaca(x, y, n) { const c = Store.scene().cell, r = n > 1 ? op.r + 0.4 : Math.max(0.7, op.r * 0.6) + 0.2; previa(PORTAIS[op.j][6] + (n > 1 ? ' (chuva)' : ''), Arremesso.kit.noCirculo(Store.scene(), x, y, r * c, []), [x, y], 700, () => estaca(x, y, n)); }
  const decidePuxar = id => { const p = de(id); if (p) previa(nomeDe(p), pertos(p), [p.x, p.y], 500, () => puxar(id)); };
  // as criaturas saem: { ids: as que estavam escondidas, cop: [[id do modelo, quantas]] }
  function sair(id, o) {
    const p = de(id); if (!p || !isGM()) return 0; const sc = Store.scene(), c = sc.cell, l = (o.ids || []).map(T).filter(t => t && !t.prop), cop = (o.cop || []).map(([i, n]) => [T(i), clamp(Math.round(n), 0, 12)]).filter(q => q[0] && q[1]), total = l.length + cop.reduce((a, q) => a + q[1], 0); if (!total) return 0;
    const lb = p.f === 'fenda' ? 1.4 : p.r * 2 + 0.2, borda = { size: lb, x: p.x - lb * c / 2, y: p.y - lb * c / 2 };      // ninguém para em cima do portal
    const novos = []; let i = 0; const vo = () => ({ x: p.x, y: p.y, nt: Date.now(), k: 'sai', d: 850 + i * 330, e: i * 330 }), lugar = s => { const n = Math.max(1, Math.round(s)), pos = Reforco.lugares({ cell: c, cols: sc.cols, rows: sc.rows, tokens: Store.scene().tokens.filter(t => !t.hidden).concat(borda) }, { x: p.x - c * n / 2, y: p.y - c * n / 2 }, 1, n)[0]; return pos; };
    Store.tx('Sair do portal', () => {
      for (const t of l) { const [x, y] = lugar(t.size); Store.upd('tokens', t.id, { x, y, hidden: false, vo: vo() }); novos.push(t.id); i++; }
      for (const [m, n] of cop) for (let k = 0; k < n; k++) { const b = Reforco.foto(m), [x, y] = lugar(m.size); delete b.char; const t = newToken(Store.scene(), x, y, Object.assign(b, { id: uid('tk'), name: n > 1 ? `${m.name} ${k + 1}` : m.name, hidden: false, vo: vo() })); Store.add('tokens', t); novos.push(t.id); i++; }
      const tn = Store.scene().turn; if (tn.on || tn.list.length) { const ja = new Set(tn.list.flatMap(e => [e.token].concat(e.toks || []))), fora = novos.filter(x => !ja.has(x)).map(T).filter(Boolean), antes = new Set(tn.list.map(e => e.id)); if (fora.length) { Act.turnAdd(fora); const q = Store.scene().turn.list.filter(e => !antes.has(e.id)).map(e => e.id); if (q.length) Act.turnRoll(q); } }
    });
    if (p.mj === 0) { muda('Mostrar o portal', p.id, { mj: 1, nt: Date.now() }); p.mj = 1; }      // quem sai, sai à vista
    sinal('porsai', Object.assign({}, p, { mj: 1 }), { n: Math.min(20, total), ms: Math.min(6000, 700 + total * 330), bat: Array.from({ length: Math.min(6, total) }, (_, k) => [k * 330, k % 2 ? 'som' : 'treme']) });
    toast(total === 1 ? 'Saiu pelo portal.' : `${total} saíram pelo portal.`, { action: 'Desfazer', run: Tools.undo }); return total;
  }
  function entrar(id, tid) {
    const p = de(id), t = T(tid); if (!p || !t) return; const sc = Store.scene(), [x, y] = tokC(t, sc), s = (t.size || 1) * sc.cell / 2; sinal('porsai', p, { n: 1, ms: 900, bat: [[500, 'som']] });
    Store.tx('Entrar no portal', () => Store.upd('tokens', t.id, { x: Math.round(p.x - s), y: Math.round(p.y - s), vo: { x: Math.round(x), y: Math.round(y), nt: Date.now(), k: 'entra', d: 800 } })); depois(780, () => { if (T(tid)) Store.tx('Entrar no portal', () => Store.upd('tokens', tid, { hidden: true, vo: undefined })); });
    toast(`${tokName(t)} entrou no portal. Para voltar, use "Sair alguém…" em qualquer portal.`, { long: true });
  }
  // com a terra corrompida: fechar cura a terra aos poucos, ou deixa como está
  function fechar(id, fica, cic) { const cura = !fica; const p = de(id); if (!p) return; const mais = l => (cic ? l.concat(PortalMais.cicatriz(p)) : l); sinal('porfecha', p, { ms: 900, pts: [[p.x, p.y]], n: p.f === 'fenda' ? 1 : 0, bat: [[380, 'clarao'], [420, 'treme']] }); if (p.co) { poe('Fechar o portal', mais(lista().map(q => (q.id === id ? Object.assign({}, q, { fe: 1, co: Object.assign({}, q.co, { n: Contagio.alvo(q, Store.scene()), v: '0', k: uid('k').slice(-8) }) }) : q)))); if (cura) Contagio.curar(id); } else poe('Fechar o portal', mais(lista().filter(q => q.id !== id))); }

  /* ---------------- a janela de quem sai ---------------- */
  function telaSair(id) {
    const p = de(id); if (!p) return; const sc = Store.scene(), esc = sc.tokens.filter(t => !t.prop && t.hidden && !t.clone), vis = sc.tokens.filter(t => !t.prop && !t.hidden && !t.clone && !t.owner), vai = new Set(), cop = new Map(), corpo = h('div', { class: 'arr-tela' });
    const conta = () => vai.size + [...cop.values()].reduce((a, b) => a + b, 0), bt = () => { const b = document.querySelector('.por-modal .modal-a .btn.primary'); if (b) { b.disabled = !conta(); b.textContent = conta() ? `Sair pelo portal (${conta()})` : 'Escolha quem sai'; } };
    const pinta = () => { corpo.replaceChildren(...[
      h('b', { class: 'ge-rot', text: 'Quem está escondido nesta cena' }), esc.length ? h('div', { class: 'por-l' }, esc.map(t => h('div', { class: vai.has(t.id) ? 'on' : '' }, UI.kit.tokenAvatar(t, 40), h('b', { text: tokName(t) }), h('button', { type: 'button', class: 'emp-p' + (vai.has(t.id) ? ' on' : ''), 'data-sai': t.id, 'aria-pressed': vai.has(t.id) ? 'true' : 'false', text: vai.has(t.id) ? '✓ Sai' : 'Sai', onclick: () => { if (vai.has(t.id)) vai.delete(t.id); else vai.add(t.id); pinta(); } })))) : h('p', { class: 'note', text: 'Ninguém. Esconda um token dos jogadores e ele aparece aqui.' }),
      vis.length ? h('b', { class: 'ge-rot', text: 'Ou cópias de quem já está no mapa' }) : null, vis.length ? h('div', { class: 'por-l' }, vis.map(t => { const n = cop.get(t.id) || 0, mais = d => { const v = clamp(n + d, 0, 12); if (v) cop.set(t.id, v); else cop.delete(t.id); pinta(); }; return h('div', { class: n ? 'on' : '' }, UI.kit.tokenAvatar(t, 40), h('b', { text: tokName(t) }), h('span', { class: 'por-n' }, h('button', { type: 'button', class: 'btn', 'aria-label': 'Menos', onclick: () => mais(-1) }, '−'), String(n), h('button', { type: 'button', class: 'btn', 'aria-label': 'Mais uma cópia de ' + tokName(t), 'data-cop': t.id, onclick: () => mais(1) }, '+'))); })) : null].filter(Boolean)); bt(); };
    pinta(); UI.modal({ title: 'Quem sai pelo portal?', cls: 'por-modal', body: corpo, actions: [{ label: 'Cancelar' }, { label: 'Escolha quem sai', kind: 'primary', run: () => { const o = { ids: [...vai], cop: [...cop] }; if (!conta()) return false; sair(id, o); } }] }); bt();
  }

  /* ---------------- na faixa de baixo ---------------- */
  let qual = '';      // com mais de um aberto: de qual são os botões
  const pedeFechar = (p, cic) => (p.co ? UI.modal({ title: 'Fechar o portal', text: 'E a terra corrompida?', actions: [{ label: 'Cancelar' }, { label: 'Fica como está', run: () => fechar(p.id, true, cic) }, { label: 'Vai se curando', kind: 'primary', run: () => fechar(p.id, false, cic) }] }) : fechar(p.id, false, cic));
  function linhaDe(p, bt) {
    if (p.fe) return [];
    return [p.mj ? null : h('span', { class: 'ge-rot', text: '🤫 Surpresa' }), bt('', 'Sair alguém…', () => telaSair(p.id), 'prim'), bt('', 'Entrar alguém…', () => comecar({ a: 'entra', id: p.id })), bt('', 'Puxar', () => decidePuxar(p.id)), p.mj ? null : bt('', 'Mostrar', () => { muda('Mostrar o portal', p.id, { mj: 1, nt: Date.now() }); const q = de(p.id); if (q) { sinal('porabre', q, { ms: 1100, bat: [[420, 'clarao'], [460, 'treme']] }); marcaChao(q); } }), p.co ? null : bt('co-liga', 'Corromper', () => Contagio.ligar(p.id)), ...PortalMais.botoes(p, bt), bt('', p.co ? 'Fechar…' : 'Fechar', () => pedeFechar(p, !!p.cz), 'fraco')];
  }
  function linhas(bt) {
    const l = lista().filter(q => !q.ci); if (!l.length) return []; const p = l.find(q => q.id === qual) || l[l.length - 1], um = l.length === 1, ver = q => { qual = q.id; Render.centerOn(q.x, q.y); GolpeEsp.painel(true); };
    return (um ? [] : [h('div', { class: 'ge-bs', role: 'group', 'aria-label': 'Portais abertos' }, l.map((q, i) => h('button', { type: 'button', class: 'emp-p' + (q === p ? ' on' : ''), 'data-qual': q.id, 'aria-pressed': q === p ? 'true' : 'false', text: `${i + 1}. ${nomeDe(q)}`, onclick: () => ver(q) })))]).concat(h('div', { class: 'ge-carga', 'data-por': p.id }, um || p.fe ? h('b', { text: p.fe ? 'O portal fechou, a terra ficou' : nomeDe(p) }) : null, linhaDe(p, bt)), ...PortalMais.linha(p, bt), Contagio.linha(p, bt) || []);
  }
  function ligar() {
    const m = GolpeEsp.mais, l0 = m.linhas, e0 = m.estado; m.estado = sc => (sc ? [e0(sc), sc.por] : null);
    m.linhas = (bt, gm) => l0(bt, gm).concat(gm ? linhas(bt) : []);
  }
  ligar();

  /* ---------------- a mira ---------------- */
  let mira = null;      // { a, id, x0, y0, p }
  const ativa = () => !!mira;
  function aviso() {
    const m = mira, ac = ACOES.find(q => q[0] === m.a), quem = m.a === 'entra', f = m.a === 'fenda', ver = m.a === 'abre' || f;
    Passos.mostra('por', { tit: quem ? 'Entrar no portal' : (m.a === 'estaca' ? PORTAIS[op.j][6] : ac[2]) + ' · ' + PORTAIS[op.j][0], i: f && m.x0 != null ? 1 : 0, passos: quem ? [{ n: 'Quem', d: 'Clique em quem entra no portal.' }] : f ? [{ n: 'Onde começa', d: 'Clique onde o rasgo começa.', ok: m.x0 != null ? 'Começo marcado' : '' }, { n: 'Onde termina', d: 'Agora clique onde ele termina.' }] : [{ n: 'Onde', d: 'Clique no mapa, no meio do portal.' }],
      botoes: ver ? [[1, 'Os jogadores veem'], [0, 'Surpresa: só eu vejo']].map(([v, t]) => ({ t, on: op.mj === v, run: () => { op.mj = v; aviso(); } })) : [], volta: m.x0 != null ? () => { m.x0 = m.y0 = null; aviso(); Render.request(); } : null, cancela: cancelar });
  }
  function comecar(o) { GolpeEsp.cancelar(); EfeitosMestre.cancelar(); if (Arremesso.ativa()) Arremesso.cancelar(); mira = Object.assign({ x0: null, y0: null, p: null }, o); aviso(); Render.request(); }
  function cancelar() { if (!mira) return false; mira = null; Passos.tira('por'); Render.request(); return true; }
  function clique(p) {
    if (!mira) return false; const m = mira, c = Store.scene().cell, { x, y } = p;
    if (m.a === 'entra') { const q = Arremesso.pecaEm(Store.scene(), p, 'pessoa'); if (!q) { toast('Clique num personagem.'); return true; } cancelar(); entrar(m.id, q.id); return true; }
    if (m.a === 'fenda') { if (m.x0 == null) { m.x0 = x; m.y0 = y; aviso(); Render.request(); return true; } const L = Math.hypot(x - m.x0, y - m.y0); if (L < c * 1.4) { toast('Clique um pouco mais longe.'); return true; } cancelar(); abrirEm((x + m.x0) / 2, (y + m.y0) / 2, Math.min(12, L / 2 / c), { f: 'fenda', an: Math.atan2(y - m.y0, x - m.x0) }); return true; }
    cancelar(); if (m.a === 'estaca') decideEstaca(x, y, 1); else if (m.a === 'chuva') decideEstaca(x, y, 4 + op.r); else { const q = abrirEm(x, y, op.r, m.a === 'puxa' ? { mj: 1, semCo: 1 } : null); if (q && m.a === 'puxa') depois(900, () => decidePuxar(q.id)); } return true;
  }
  function mover(p) { if (mira) { mira.p = { x: p.x, y: p.y }; Render.request(); } }
  function desenhar(ctx, px, sc) {
    if (!mira || !mira.p) return; const m = mira, p = m.p, c = sc.cell, cor = PORTAIS[op.j][1]; ctx.save(); ctx.lineWidth = 3 * px; ctx.setLineDash([8 * px, 6 * px]); ctx.strokeStyle = cor; ctx.fillStyle = hexA(cor, 0.2);
    const bola = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke(); };
    if (m.a === 'entra') { for (const q of Passos.naTela(Passos.pessoas(sc, []), p)) Passos.canto(ctx, px, q.x, q.y, q.r, null, 2); const q = Arremesso.pecaEm(sc, p, 'pessoa'), po = de(m.id); if (q) { bola(q.x, q.y, q.r + 3 * px); Passos.nome(ctx, px, q.x, q.y - q.r - 22 * px, q.nome); if (po) { ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(po.x, po.y); ctx.stroke(); } } }
    else if (m.a === 'fenda') { if (m.x0 != null) { ctx.beginPath(); ctx.moveTo(m.x0, m.y0); ctx.lineTo(p.x, p.y); ctx.stroke(); Passos.canto(ctx, px, m.x0, m.y0, c * 0.3, Passos.VERDE, 4); } bola(p.x, p.y, c * 0.3); }
    else { if (m.a === 'puxa') { ctx.globalAlpha = 0.5; bola(p.x, p.y, (op.r + 2.5) * c); ctx.globalAlpha = 1; } bola(p.x, p.y, (m.a === 'estaca' ? Math.max(0.7, op.r * 0.6) : op.r) * c); }
    ctx.restore();
  }
  document.addEventListener('keydown', e => { if (mira && e.key === 'Escape' && !UI.modalOpen()) { e.preventDefault(); e.stopPropagation(); cancelar(); } }, true);

  /* ---------------- a tela ---------------- */
  function abrir() {
    if (!isGM()) { toast('Os portais são do mestre.'); return; } cancelar(); const U = UI.kit, corpo = h('div', { class: 'arr-tela' }), GRUPOS = [...new Set(Object.values(PORTAIS).map(q => q[7]))]; let aba = PORTAIS[op.j][7];
    const pinta = () => corpo.replaceChildren(...[
      h('b', { class: 'ge-rot', text: '1. Que portal é? Escolhido: ' + PORTAIS[op.j][0] }), h('div', { class: 'ge-abas', role: 'tablist' }, GRUPOS.map(g => h('button', { type: 'button', role: 'tab', class: 'ge-aba' + (aba === g ? ' on' : ''), 'aria-selected': aba === g ? 'true' : 'false', 'data-grupo': g, text: g, onclick: () => { aba = g; pinta(); } }))), h('div', { class: 'por-j', role: 'group', 'aria-label': 'Que portal é' }, Object.entries(PORTAIS).filter(([, q]) => q[7] === aba).map(([id, q]) => h('button', { type: 'button', class: op.j === id ? 'on' : '', 'data-j': id, 'aria-pressed': op.j === id ? 'true' : 'false', style: { '--pc': q[1], '--pf': q[2] }, onclick: () => { op.j = id; pinta(); } }, h('i', { 'aria-hidden': 'true' }), h('span', {}, q[0], h('small', { text: Contagio.NOME[id] }))))),
      h('div', { class: 'por-ops' }, U.field('2. Tamanho (a fenda segue os seus cliques)', U.seg('por-r', String(op.r), TAM.map(([v, n]) => [String(v), n]), v => { op.r = Number(v); pinta(); }), 'stack'), U.field('Corrupção crescente', U.seg('por-co', op.co ? 's' : 'n', [['n', 'Não'], ['s', 'Sim']], v => { op.co = v === 's'; pinta(); }), 'stack'), U.field('Marca o chão', U.seg('por-marca', op.marca ? 's' : 'n', [['s', 'Sim'], ['n', 'Não']], v => { op.marca = v === 's'; pinta(); }), 'stack')),
      ...[PortalMais.secCicatriz(() => pinta())].filter(Boolean), h('b', { class: 'ge-rot', text: '3. O que acontece? Escolha e clique no mapa.' }), h('div', { class: 'arr-modos' }, ACOES.map(([k, ic, n, d]) => h('button', { type: 'button', class: 'cm-card arr-m', 'data-por': k, onclick: () => { UI.closeModal(); comecar({ a: k }); } }, h('span', { class: 'cm-ic', 'aria-hidden': 'true', text: ic }), h('b', { text: k === 'estaca' ? PORTAIS[op.j][6] : n }), h('small', { text: d }))))]);
    pinta(); UI.modal({ title: 'Portais e fendas', wide: true, cls: 'arr-modal ge-modal', body: corpo, actions: [{ label: 'Fechar' }] });
  }
  return { ACOES, op, limpa, lista, abrir, abrirEm, estaca, puxar, sair, entrar, fechar, telaSair, comecar, ativa, cancelar, clique, mover, desenhar };
})();
