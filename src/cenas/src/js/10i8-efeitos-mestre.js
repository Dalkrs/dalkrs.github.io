/* ---------------------------------------------------------------
   10i8. OS EFEITOS DO MESTRE (lote 436)
   Uma lista de efeitos prontos (físicos e mágicos), com busca e últimos usados, para quando ninguém tem a habilidade
   cadastrada: o golpe de um NPC, a magia de um monstro, uma armadilha, um desastre no cenário.
   · Shift+E (ou o botão direito no mapa → Lançar um efeito): escolhe e clica no mapa; cada clique lança. Também arma o efeito
     como armadilha, que dispara quando alguém pisa.
   · No confronto e na janela do dano: a seção "Efeitos", para o golpe sair com o efeito e marcar o chão no alvo.
   Só o mestre. O que o efeito faz no mapa é o de sempre: a animação (Nuvem.fxHab) e a marca com o cenário (Marcas.daHab).
   --------------------------------------------------------------- */
const EfeitosMestre = (() => {
  // [id, nome, 'f' físico | 'm' mágico, a animação, a marca ('nada': só a animação), o elemento, a cor, palavras da busca]
  const LISTA = [
    ['corte', 'Corte', 'f', 'cortex', 'corte', '', '#e8eef5', 'espada lamina faca'], ['estocada', 'Estocada', 'f', 'estocada', 'corte', '', '#e8eef5', 'lanca adaga furar'], ['milcortes', 'Mil cortes', 'f', 'milcortes', 'corte', '', '#e8eef5', 'laminas rajada'], ['garras', 'Garras', 'f', 'garra', 'corte', '', '#f0d8c8', 'monstro fera arranhao'], ['mordida', 'Mordida', 'f', 'mordida', 'sangue', '', '#f0e6d8', 'dente fera'],
    ['pancada', 'Pancada', 'f', 'impacto', 'cratera', '', '#e0c8a0', 'martelo clava soco'], ['punho', 'Punho gigante', 'f', 'punho', 'cratera', '', '#d8b890', 'soco golem'], ['onda', 'Onda de choque', 'f', 'onda', 'cratera', '', '#d8c8a8', 'tremor terremoto pisao'], ['queda', 'Queda do céu', 'f', 'queda', 'cratera', '', '#e8b070', 'meteoro pulo salto'], ['abre', 'Chão se abre', 'f', 'erguer', 'erguido', '', '#a8845a', 'rachar terremoto subir'],
    ['explosao', 'Explosão', 'f', 'explosao', 'explosao', '', '#ff9a3a', 'bomba polvora granada'], ['flechas', 'Chuva de espadas', 'f', 'espadas', 'corte', '', '#dfe6ee', 'flechas lancas'], ['agulhas', 'Agulhas e fios', 'f', 'agulhas', 'fios', '', '#ece4d0', 'marionete senbon'], ['correntes', 'Correntes', 'f', 'corrente', 'corte', '', '#b8bcc8', 'prender ferro'], ['maquina', 'Máquina quebrada', 'f', 'explosao', 'engrenagem', '', '#c8a060', 'oleo engrenagem automato'], ['sangue', 'Sangue', 'f', 'nada', 'sangue', '', '#a01820', 'ferida corte'],
    ['fogo', 'Bola de fogo', 'm', 'bola', 'queimado', 'FOGO', '#ff8a34', 'chama queimar incendio'], ['meteoros', 'Chuva de fogo', 'm', 'chuva', 'queimado', 'FOGO', '#ff7a2a', 'meteoro chama'], ['gelo', 'Gelo', 'm', 'implosao', 'gelo', 'GELO', '#9ad8ff', 'congelar neve lago'], ['raio', 'Raio do céu', 'm', 'raioceu', 'raio', 'TROVAO', '#ffe45c', 'trovao eletrico choque'], ['agua', 'Água', 'm', 'onda', 'poca', 'AGUA', '#5aa8ff', 'onda poca chuva'],
    ['pedra', 'Pedra', 'm', 'pedra', 'cratera', 'PEDRA', '#b59a78', 'rocha terra'], ['raizes', 'Raízes', 'm', 'brotar', 'raizes', 'PLANTA', '#7fd36a', 'planta mato prender'], ['vento', 'Tornado', 'm', 'tornado', 'vento', 'VENTO', '#cfe9df', 'ar furacao'], ['luz', 'Pilar de luz', 'm', 'pilar', 'luz', 'LUZ', '#fff1a8', 'sagrado revelar'], ['sombra', 'Sombras', 'm', 'garrasom', 'sombra', 'SOMBRAS', '#9b7bd6', 'escuro trevas'],
    ['psi', 'Mente', 'm', 'onda', 'psi', 'PSI', '#e58bd8', 'psiquico loucura'], ['circulo', 'Círculo mágico', 'm', 'selo', 'circulo', '', '#8a9cf0', 'runa invocacao portal'], ['tempo', 'Tempo', 'm', 'implosao', 'tempo', '', '#22d8ee', 'relogio areia'], ['esporos', 'Esporos', 'm', 'florada', 'esporos', '', '#b8d070', 'cogumelo veneno polen'], ['ossos', 'Ossos', 'm', 'caveira', 'ossos', '', '#e8dcc0', 'morto esqueleto caveira'], ['energia', 'Energia', 'm', 'explosao', 'circulo', '', '#7ac0ff', 'mana arcano'], ['cura', 'Cura', 'm', 'cura', 'nada', '', '#9af0b0', 'curar vida bencao'],
  ].map(x => ({ id: x[0], n: x[1], g: x[2], an: x[3], mk: x[4], el: x[5], cor: x[6], b: x[7] }))
    // (lote 462) as combinações de dois elementos: grupo 'c'
    .concat(Combos.TODOS.map(q => ({ id: q.id, n: q.n, g: 'c', an: 'combo', mk: q.mks[0], el: '', cor: q.c, b: ELEMENTOS[q.a][0] + ' ' + ELEMENTOS[q.b][0] + ' combinado combinacao', cb: q }))).concat(Explosoes.EFEITOS).concat([{ id: 'tornadovivo', n: 'Tornado que puxa', g: 'm', an: 'tornado', mk: 'nada', el: '', cor: '#cfc8b4', b: 'vento furacao ciclone suga gira puxar', tv: 1 }]);      // (lote 498) grupo 'b': as explosões e as bombas
  const de = id => LISTA.find(x => x.id === id) || null;
  const semAc = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const TAMS = [[0.55, '1'], [1.5, '3 × 3'], [2.5, '5 × 5'], [4, '8 × 8'], [6, '12 × 12']], FORMAS = [['circ', 'Círculo'], ['quad', 'Quadrado'], ['line', 'Linha'], ['cone', 'Cone']];
  const op = { r: 1.5, f: 'circ', marca: true, quando: 'ja' };
  const usados = () => (Array.isArray(App.opt.efUlt) ? App.opt.efUlt.map(de).filter(Boolean) : []);
  const usei = id => { App.opt.efUlt = [id].concat((App.opt.efUlt || []).filter(x => x !== id)).slice(0, 6); };

  /* a grade de escolher: busca, Todos / Físicos / Mágicos, os últimos primeiro. nenhum: mostra o botão "Nenhum" */
  function grade({ sel, aoEscolher, nenhum, pre }) {
    const st = { g: App.opt.efGrupo || '', q: '', e: '' }, cx = h('div', { class: 'efm-l' }), abas = h('div', { class: 'seg efm-abas', role: 'group' });
    const busca = h('input', { type: 'text', class: 'in', id: pre + '-busca', placeholder: 'Procurar: fogo, garra, relógio…', autocomplete: 'off', 'aria-label': 'Procurar um efeito', oninput: e => { st.q = e.target.value; pinta(); }, onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); const b = cx.querySelector('[data-ef]:not([data-ef=""])'); if (b) b.click(); } } });
    const bt = e => h('button', { type: 'button', class: 'efm-b' + (sel() === e.id ? ' on' : ''), 'data-ef': e.id, 'aria-pressed': String(sel() === e.id), style: `--ec:${e.cor}`, onclick: () => { aoEscolher(e.id); pinta(); } }, h('span', { class: 'efm-i', 'aria-hidden': 'true', style: e.cb ? { background: `linear-gradient(135deg, ${e.cb.c} 50%, ${e.cb.c2} 50%)` } : null }), h('b', null, e.n, e.cb ? h('small', { class: 'efm-par', text: `${ELEMENTOS[e.cb.a][0]} + ${ELEMENTOS[e.cb.b][0]}` }) : null));
    function pinta() {
      abas.replaceChildren(...[['', 'Todos'], ['f', 'Físicos'], ['m', 'Mágicos'], ['b', 'Explosões'], ['c', 'Combinados']].map(([v, n]) => h('button', { type: 'button', class: 'seg-b' + (st.g === v ? ' on' : ''), 'data-v': v, 'aria-pressed': String(st.g === v), onclick: () => { st.g = v; App.opt.efGrupo = v; pinta(); } }, n)));
      const q = semAc(st.q).trim(), u = usados(), l = LISTA.filter(e => (st.g ? e.g === st.g : (e.g !== 'c' && e.g !== 'b') || !!q || usados().includes(e)) && (st.g !== 'c' || !st.e || e.cb.a === st.e || e.cb.b === st.e) && (!q || semAc(e.n + ' ' + e.b + ' ' + e.el).includes(q))), ord = q ? l : u.filter(e => l.includes(e)).concat(l.filter(e => !u.includes(e)));
      cx.replaceChildren(...[st.g === 'c' && !q ? h('div', { class: 'efm-els', role: 'group', 'aria-label': 'Com qual elemento' }, h('span', { class: 'lb', text: 'Com:' }), [['', ['Todos', '#6a7080']]].concat(Object.entries(ELEMENTOS)).map(([id, x]) => h('button', { type: 'button', class: 'efm-el' + (st.e === id ? ' on' : ''), 'data-com': id, 'aria-pressed': String(st.e === id), style: `--ec:${x[1]}`, onclick: () => { st.e = id; pinta(); } }, x[0]))) : null, ...(nenhum && !q ? (Array.isArray(nenhum) ? nenhum : [['', 'Nenhum']]).map(([v, nm]) => h('button', { type: 'button', class: 'efm-b' + ((sel() || '') === v ? ' on' : ''), 'data-ef': v, style: '--ec:#6a7080', onclick: () => { aoEscolher(v); pinta(); } }, h('span', { class: 'efm-i vazio', 'aria-hidden': 'true' }), h('b', { text: nm }))) : []), ...ord.map(bt)].filter(Boolean));
      if (!ord.length) cx.append(h('p', { class: 'note', text: 'Nada com esse nome. Tente fogo, corte, pedra…' }));
    }
    pinta(); return h('div', { class: 'efm' }, h('div', { class: 'efm-top' }, abas, busca), cx);
  }
  /* a aba "Efeitos" das janelas do confronto e do dano: fechada mostra o escolhido; um clique abre a grade.
     st.ef: o id; st.efR: o tamanho */
  function aba(st, pre, aoMudar) {
    const cx = h('div', { class: 'efm-aba' }); let aberta = false;
    const pinta = () => {
      const e = de(st.ef);
      cx.replaceChildren(h('button', { type: 'button', class: 'btn efm-abre' + (e ? ' on' : ''), id: pre + '-efeitos', 'aria-expanded': String(aberta), style: e ? `--ec:${e.cor}` : null, onclick: () => { aberta = !aberta; pinta(); } }, h('span', { class: 'efm-i' + (e ? '' : ' vazio'), 'aria-hidden': 'true' }), h('span', { text: 'Efeitos: ' + (e ? e.n : 'nenhum') }), h('span', { class: 'efm-seta', text: aberta ? '▴' : '▾' })),
        ...(aberta ? [grade({ pre, nenhum: true, sel: () => st.ef || '', aoEscolher: id => { st.ef = id; if (id) usei(id); aberta = !id ? aberta : false; pinta(); if (aoMudar) aoMudar(); } })] : []),
        ...(e && e.mk !== 'nada' ? [h('div', { class: 'efm-tam' }, h('span', { class: 'lb', text: 'Tamanho no chão' }), h('div', { class: 'seg', role: 'group' }, TAMS.slice(0, 4).map(([r, n]) => h('button', { type: 'button', class: 'seg-b' + ((st.efR || 0.55) === r ? ' on' : ''), 'data-r': r, onclick: () => { st.efR = r; pinta(); } }, n))))] : []));
    };
    pinta(); return cx;
  }

  /* ---------------- lançar ---------------- */
  const areaDe = (e, x, y, o) => Object.assign({ k: o.f || 'circ', x, y, r: o.r, w: o.w || 1, ang: o.ang || 60, dir: o.dir || 0 }, o.furo ? { furo: o.furo } : null);
  const plano = (e, x, y, o, dt) => { const um = (o.r || 0.55) <= 0.55, sp = um ? { m: 'alvo' } : { m: 'ponto', f: o.f || 'circ', r: o.r }; return { de: dt ? dt.id : null, hab: { id: 'ef:' + e.id, nome: e.n, cor: e.cor, el: e.el || undefined, an: e.an === 'nada' || e.cb ? undefined : e.an, mk: o.marca === false ? 'nada' : e.mk }, sp, x, y, area: um ? null : areaDe(e, x, y, o), alvos: [], op: o.semRevelar || o.soDesenho ? { semRevelar: !!o.semRevelar, soDesenho: !!o.soDesenho } : null }; };
  function animar(e, x, y, o, dt) {
    if (e.an === 'nada') return 0;
    const sc = Store.scene(), voa = /^(bola|pedra|agulhas|corrente|caveira|lanca|feixe|tiro|flecha|faca)$/.test(e.an), [x0, y0] = dt ? tokC(dt, sc) : [x, y - (voa ? sc.cell * 5 : 0)], um = (o.r || 0.55) <= 0.55, pts = [[x, y]];
    if (!um && (o.f === 'line' || o.f === 'cone')) { const d = (o.dir || 0) * Math.PI / 180, L = o.r * sc.cell; pts.length = 0; for (const u of o.f === 'line' ? [0.12, 0.4, 0.66, 0.92] : [0.35, 0.75]) pts.push([x + Math.cos(d) * L * u, y + Math.sin(d) * L * u]); }
    if (!um && o.f === 'anel') { const m = o.r * sc.cell * (1 + (o.furo || 0.55)) / 2; pts.length = 0; for (const a of [0.4, 1.97, 3.54, 5.11]) pts.push([x + Math.cos(a) * m, y + Math.sin(a) * m]); }
    if (e.cb) { UI.tiraFaixa(); pts.slice(0, 3).forEach((p, i) => GolpeEsp.manda({ g: 'combo', a: '', c: e.cb.c, c2: e.cb.c2, n: e.cb.k, r: um ? 1.2 : pts.length > 1 ? 1.4 : Math.min(6, o.r), ms: 2400, pts: [p.map(Math.round)], bat: i ? [] : [[0, 'clarao'], [60, 'treme'], [700, 'treme']] })); return 380; }      // (lote 462)
    UI.tiraFaixa();      // (lote 437) a faixa "Vez de…" sai da frente do golpe (a "Sua vez!" fica)
    for (const [px, py] of pts) {
      const f = { x0: Math.round(x0), y0: Math.round(y0), x1: Math.round(px), y1: Math.round(py), r: um ? 0 : pts.length > 1 ? 1 : Math.min(6, o.r), c: e.cor, an: e.an }; if (e.el) f.el = e.el;
      App.habFx.push(Object.assign({ t0: performance.now(), seed: Math.random() * 6 }, f)); if (typeof Nuvem !== 'undefined' && Nuvem.fxHab) Nuvem.fxHab(f, null);
    }
    while (App.habFx.length > 48) App.habFx.shift(); Render.request();
    if (e.g === 'b') { const est = Math.max(0, e.espera - 220); setTimeout(() => { Marcas.tela('treme'); if (Nuvem.fxTela) Nuvem.fxTela('treme'); try { Ataque.som('acerto'); } catch (er) { /* sem som */ } }, est); return e.espera; }
    try { Ataque.som('acerto'); } catch (er) { /* sem som */ }
    return voa ? 420 : 200;
  }
  // o efeito inteiro num lugar: a animação e, quando ela chega, a marca e o cenário
  function lancar(id, x, y, o, dt) {
    let e = de(id); if (!e || !isGM()) return false; if (e.tv) { cancelar(); usei(id); return Tornado.nasce({ x, y, r: o && o.r > 0.6 ? o.r : 2, a: dt ? dt.id : '' }); } if (o && /^#[0-9a-f]{6}$/i.test(o.cor || '')) e = Object.assign({}, e, { cor: o.cor, el: '' }); const cena = Store.S.current, ms = (o || {}).soMarca ? 0 : animar(e, x, y, o || {}, dt); if (!(o || {}).semUso) usei(id);
    if ((o || {}).marca !== false && e.mk !== 'nada') setTimeout(() => { if (Store.S.current === cena) for (const mk of e.cb ? e.cb.mks : [e.mk]) Marcas.daHab(Store.scene(), plano(Object.assign({}, e, { mk }), x, y, o || {}, dt)); }, ms);
    return true;
  }
  // (lote 467) o clique do mestre: com gente ali, a disputa vem antes; o efeito acontece; e a janela do dano abre para quem levou
  function decide(id, x, y, o) {
    const e = de(id), sc = Store.scene(), um = o.r <= 0.55; if (o.per === 'n' || !e || e.tv) return lancar(id, x, y, o);
    const l = um ? Arremesso.kit.noCirculo(sc, x, y, sc.cell * 0.2, []) : tokensIn(FX.geom(Object.assign({ token: null }, areaDe(e, x, y, o)), sc).path, sc).filter(t => !t.prop); if (!l.length) return lancar(id, x, y, o);
    Previa.pede({ nome: e.n, de: '', ids: l.map(t => t.id), so: true, ok: r => {
      lancar(id, x, y, o); if (r.so) return; Previa.desvia(r.fora, [x, y], 400); const cena = Store.S.current, lv = l.filter(t => !r.fora.includes(t.id)); if (!lv.length) return;
      setTimeout(() => { const v = lv.map(t => Store.get('tokens', t.id)).filter(Boolean); if (Store.S.current === cena && v.length) ChefeMec.janela([{ mec: { k: 'arremesso', n: e.n, dn: 2, c: '', de: '', sd: 1, org: [x, y] } }], null, v.map(t => ({ t, nota: r.res[t.id] || '' }))); }, 1300);
    } });
  }
  // nos alvos de um golpe (a janela do dano): de = quem atacou → quanto esperar até chegar
  function nosAlvos(id, toks, r, dt) { let ms = 0; for (const t of toks) { const [x, y] = tokC(t, Store.scene()); lancar(id, x, y, { r: r || 0.55, f: 'circ' }, dt && dt.id !== t.id ? dt : null); ms = 420; } return ms; }
  // o efeito que espera alguém pisar
  function armar(id, x, y, o) {
    const e = de(id), sc = Store.scene(), c = sc.cell, cx = Math.floor(x / c), cy = Math.floor(y / c); if (!e || cx < 0 || cy < 0 || cx >= sc.cols || cy >= sc.rows) return false;
    if (sc.tokens.some(t => Armadilhas.armada(t) && Math.floor(t.x / c + 0.01) === cx && Math.floor(t.y / c + 0.01) === cy)) { UI.toast('Já há uma armadilha neste quadrado.', { key: 'efm' }); return false; }
    const um = o.r <= 0.55, h0 = window.TC.habilidades.norm({ id: 'ef_' + e.id, nome: e.n, desc: '', el: e.el || undefined, an: e.g === 'b' ? 'explosao' : e.an === 'nada' || e.cb ? undefined : e.an, mk: o.marca === false ? 'nada' : e.mk, cor: e.cor, sp: um ? { m: 'alvo', al: 1, q: 't', d: 1 } : { m: 'ponto', al: 1, f: o.f === 'quad' ? 'quad' : 'circ', r: Math.round(o.r), q: 't', d: 1 } });
    Store.tx('Armar: ' + e.n, () => { const t = Props.novo(sc, e.g !== 'f' && e.g !== 'b' ? 'runaChao' : e.id === 'explosao' || e.g === 'b' ? 'bombaChao' : 'armadilha', cx * c, cy * c, 1, false); Object.assign(t, { name: e.n, est: 'armada', hidden: true, x: cx * c, y: cy * c, armd: Armadilhas.limpa({ de: null, dono: null, lj: 0, q: 't', h: h0 }) }); Store.add('tokens', t); });
    usei(id); return true;
  }

  /* ---------------- a mira no mapa ---------------- */
  let mira = null;      // { id, p, a: o primeiro clique da linha e do cone }
  const ativa = () => !!mira, dois = () => (op.f === 'line' || op.f === 'cone') && op.r > 0.55 && op.quando === 'ja';
  function aviso() { const e = de(mira.id), a = op.quando === 'arm', d = dois(); Passos.mostra('efm', { tit: e.n, i: mira.a ? 1 : 0, passos: d ? [{ n: 'Onde começa', d: 'Clique onde o efeito começa.', ok: mira.a ? 'Começo marcado' : '' }, { n: 'Para onde vai', d: 'Agora clique para onde ele vai.' }] : [{ n: 'Onde', d: a ? 'Clique onde armar.' : 'Clique no mapa, onde o efeito acontece.' }], nota: a ? 'Cada clique arma uma.' : 'Dá para lançar de novo quantas vezes quiser.', botoes: [{ t: 'Trocar o efeito', run: abrir }], volta: mira.a ? () => { mira.a = null; aviso(); Render.request(); } : null, fim: 'Terminar', cancela: cancelar }); }
  function cancelar() { if (!mira) return false; mira = null; Passos.tira('efm'); Render.request(); for (const x of document.querySelectorAll('.toast[data-k="efm"]')) x.remove(); return true; }
  function clique(p) {
    if (!mira) return false;
    if (op.quando === 'arm') { armar(mira.id, p.x, p.y, op); return true; }
    if (dois()) { if (!mira.a) { mira.a = { x: p.x, y: p.y }; aviso(); Render.request(); return true; } const a = mira.a; mira.a = null; decide(mira.id, a.x, a.y, Object.assign({}, op, { dir: Math.atan2(p.y - a.y, p.x - a.x) * 180 / Math.PI })); aviso(); return true; }
    let { x, y } = p; if (op.r <= 0.55) { const c = Store.scene().cell; x = (Math.floor(x / c) + 0.5) * c; y = (Math.floor(y / c) + 0.5) * c; }
    decide(mira.id, x, y, op); return true;
  }
  function mover(p) { if (mira) { mira.p = { x: p.x, y: p.y }; Render.request(); } }
  function desenhar(ctx, px, sc) {
    if (!mira || !mira.p) return; const e = de(mira.id), p = mira.p, c = sc.cell; ctx.save(); ctx.strokeStyle = e.cor; ctx.fillStyle = hexA(e.cor, 0.22); ctx.lineWidth = 2.5 * px; ctx.setLineDash([7 * px, 5 * px]);
    if (op.r <= 0.55 || op.quando === 'arm') { const x = Math.floor(p.x / c) * c, y = Math.floor(p.y / c) * c; ctx.fillRect(x, y, c, c); ctx.strokeRect(x, y, c, c); if (op.r > 0.55) { ctx.beginPath(); ctx.arc(x + c / 2, y + c / 2, op.r * c, 0, TAU); ctx.stroke(); } }
    else if (dois() && !mira.a) { ctx.beginPath(); ctx.arc(p.x, p.y, c * 0.3, 0, TAU); ctx.fill(); ctx.stroke(); }
    else { const a = mira.a || p, g = FX.geom(Object.assign({ token: null }, areaDe(e, a.x, a.y, Object.assign({}, op, { dir: mira.a ? Math.atan2(p.y - a.y, p.x - a.x) * 180 / Math.PI : 0 }))), sc); ctx.fill(g.path); ctx.stroke(g.path); }
    ctx.restore();
  }
  document.addEventListener('keydown', e => { if (mira && e.key === 'Escape' && !UI.modalOpen()) { e.preventDefault(); e.stopPropagation(); cancelar(); } }, true);

  /* ---------------- a tela (Shift+E) ---------------- */
  function abrir(g) {
    if (typeof g === 'string') App.opt.efGrupo = g;      // (lote 498) já na aba pedida
    if (!isGM()) { UI.toast('Os efeitos no mapa são do mestre.'); return; }
    cancelar();
    const seg = (id, v, ops, f) => { const cx = h('div', { class: 'seg', role: 'group', id }), pinta = () => cx.replaceChildren(...ops.map(([x, n]) => h('button', { type: 'button', class: 'seg-b' + (v() === x ? ' on' : ''), 'data-v': x, 'aria-pressed': String(v() === x), onclick: () => { f(x); pinta(); } }, n))); pinta(); return cx; };
    const { field, toggle, note } = UI.kit;
    UI.modal({
      title: 'Lançar um efeito', wide: true, cls: 'efm-modal',
      body: h('div', {}, h('button', { type: 'button', class: 'btn efm-portal', id: 'efm-portais', onclick: () => { UI.closeModal(); Portais.abrir(); } }, '🌀 Portais e fendas…'), h('div', { class: 'efm-ops' },
        field('Tamanho (quadrados)', seg('efm-tam', () => op.r, TAMS, v => { op.r = v; }), 'stack'), field('Forma', seg('efm-forma', () => op.f, FORMAS, v => { op.f = v; }), 'stack'),
        field('Quando', seg('efm-quando', () => op.quando, [['ja', 'Agora'], ['arm', 'Quando alguém pisar']], v => { op.quando = v; }), 'stack'), field('Se tiver gente ali', seg('efm-per', () => op.per || 's', [['s', 'Pergunta disputa e dano'], ['n', 'Só o efeito']], v => { op.per = v; }), 'stack'), toggle('efm-marca', op.marca, v => { op.marca = v; }, 'Muda o chão e o cenário')),
      grade({ pre: 'efm', sel: () => '', aoEscolher: id => { UI.closeModal(); mira = { id, p: null, a: null }; usei(id); aviso(); Render.request(); } }), note('Clique num efeito e depois no mapa. Todos na mesa veem.')),
      actions: [{ label: 'Fechar' }],
    });
    setTimeout(() => { const b = document.getElementById('efm-busca'); if (b) b.focus(); }, 60);
  }
  return { semAc, LISTA, de, op, abrir, aba, grade, lancar, nosAlvos, armar, ativa, cancelar, clique, mover, desenhar };
})();
