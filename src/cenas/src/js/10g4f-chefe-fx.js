/* ---------------------------------------------------------------
   10g4f. CHEFE — o impacto dos golpes no mapa (lote 437)
   Quando o golpe do chefe cai, ele tem a animação, marca o chão na forma exata da área (círculo, linha, cone, anel) e o
   cenário reage: árvore queima, água congela, muro abre. É o mesmo motor das habilidades (EfeitosMestre e Marcas), então o
   "Restaurar o cenário" e o Desfazer valem aqui também. Todos na mesa veem.
   Que efeito sai: o da mecânica (fxi) → o de todos os golpes do chefe (chefe.fxp) → o automático do tipo (AUTO).
   'nada' desliga. chefe.semImp desliga tudo.
   --------------------------------------------------------------- */
const ChefeFx = (() => {
  const AUTO = { circulo: 'onda', linha: 'milcortes', cone: 'garras', rosca: 'onda', perto: 'pancada', juntar: 'queda', espalhar: 'explosao', bomba: 'explosao', corrente: 'correntes', olhar: 'psi', batata: 'sombra', teto: 'queda', pilar: 'pedra', despenca: 'onda', mare: 'fogo', vento: 'vento', torre: 'energia', conjura: 'energia', sequencia: 'raio', golpe: 'pancada' };
  // o que a mecânica é já diz o efeito: o "de todos os golpes" não troca (a lava continua fogo, o vento continua vento)
  const PROPRIO = new Set(['teto', 'pilar', 'despenca', 'mare', 'vento']);
  const DEPOIS = new Set(['olhar', 'sequencia']);      // quem foi pego só se sabe na janela: o efeito cai em cada um, no Aplicar
  const E = id => EfeitosMestre.de(id), doChefe = id => { const t = Store.get('tokens', id); return t && t.chefe ? t : null; };
  const liga = t => !!(t && t.chefe && !t.chefe.semImp && isGM());
  const autoDe = m => (m.k === 'mare' && m.fx === 'agua' ? 'agua' : AUTO[m.k] || 'pancada');
  function qual(t, m) { const id = m.fxi || (!PROPRIO.has(m.k) && t.chefe.fxp) || autoDe(m); return id === 'nada' || !E(id) ? '' : id; }
  const temEfeito = m => { const t = doChefe(m.de); return liga(t) && !DEPOIS.has(m.k) && !!qual(t, m); };
  const vai = (id, x, y, o, t) => EfeitosMestre.lancar(id, x, y, Object.assign({ semUso: true, semRevelar: true }, o), t || null);
  const ESPERA = 750;      // quanto a janela espera, para todos verem o golpe cair

  /* a mecânica caiu (es: as áreas dela; pegos: quem estava dentro) → quanto esperar antes da janela */
  function cair(m, es, pegos) {
    const t = doChefe(m.de); if (!liga(t) || DEPOIS.has(m.k)) return 0;
    if (m.k === 'arremesso') return Arremesso.doChefe(m, es) + 250;      // (lote 441)
    const id = qual(t, m); if (!id) return 0;
    const sc = Store.scene(), c = sc.cell;
    if (m.k === 'corrente') { for (const p of pegos) nele(id, p.t, t); return pegos.length ? ESPERA : 0; }
    if (m.k === 'vento') { nele(id, t, null, (t.size || 1) / 2 + 1.5); for (const p of pegos.slice(0, 6)) nele(id, p.t, null); return ESPERA; }
    let l = es.slice(0, 8);
    if (m.k === 'torre') l = l.filter(e => { const g = FX.geom(e, sc); return !tokensIn(g.path, sc).some(k => !k.prop && !k.chefe && !k.hidden && !k.inv); });      // só a torre vazia estoura
    for (const e of l) {
      if (e.token && !Store.get('tokens', e.token)) continue;
      const g = FX.geom(e, sc), x = g.x, y = g.y;
      if (e.k === 'line') {      // a linha comprida vai em pedaços
        const L = Math.min(Number(e.r) || 1, 30), n = Math.max(1, Math.ceil(L / 9)), d = (e.dir || 0) * Math.PI / 180;
        for (let i = 0; i < n; i++) vai(id, x + Math.cos(d) * L / n * i * c, y + Math.sin(d) * L / n * i * c, { r: L / n, f: 'line', w: e.w, dir: e.dir || 0 }, t);
      } else if (e.k === 'cone') vai(id, x, y, { r: Math.min(10, Number(e.r) || 1), f: 'cone', ang: e.ang, dir: e.dir || 0 }, t);
      else if (e.furo) vai(id, x, y, { r: Math.min(10, g.R / c), f: 'anel', furo: e.furo }, null);
      else vai(id, x, y, { r: Math.max(0.6, Math.min(10, g.R / c)), f: 'circ' }, e.token === t.id ? null : t);
    }
    return l.length ? ESPERA : 0;
  }
  const nele = (id, tk, de, r) => { const k = Store.get('tokens', tk.id); if (!k) return; const [x, y] = tokC(k, Store.scene()); vai(id, x, y, { r: r || 0.55, f: 'circ' }, de && de.id !== k.id ? de : null); };
  // o olhar e a sequência: o efeito em cada um que o mestre confirmou
  function nosPegos(m, pegos) { if (!DEPOIS.has(m.k) || !pegos.length) return; const t = doChefe(m.de); if (!liga(t)) return; const id = qual(t, m); if (id) for (const p of pegos.slice(0, 8)) nele(id, p.t, t); }
  function mare(t, m, p) { t = doChefe(t.id); if (!liga(t)) return; const id = qual(t, m); if (id) vai(id, p.x, p.y, { r: Math.max(0.6, m.r), f: 'circ' }, null); }
  // o golpe do roteiro: na hora, onde o mestre clicou
  function golpe(t, m, p) {
    t = doChefe(t.id); if (!liga(t)) return; const id = qual(t, m); if (!id) return;
    const c = Store.scene().cell, um = m.r <= 0.55; vai(id, um ? (Math.floor(p.x / c) + 0.5) * c : p.x, um ? (Math.floor(p.y / c) + 0.5) * c : p.y, { r: m.r, f: 'circ' }, t);
  }
  const doGolpe = (t, txt) => { const v = t.chefe && !t.chefe.semImp && t.chefe.rfx ? t.chefe.rfx[txt] : null; return v && E(v[0]) ? v : null; };
  // a magia que ninguém cortou: em cada jogador da cena (sem ninguém, em volta do chefe)
  function magia(bid, fxi) {
    setTimeout(() => { const t = doChefe(bid); if (!liga(t)) return; const id = qual(t, { k: 'conjura', fxi }); if (!id) return; const l = ChefeMec.jogadores(Store.scene()).slice(0, 8); if (l.length) for (const j of l) nele(id, j, t, 1.5); else nele(id, t, null, (t.size || 1) / 2 + 2); }, 0);
  }
  function final(bid) { setTimeout(() => { const t = doChefe(bid); if (liga(t)) nele(E(t.chefe.fxp) ? t.chefe.fxp : 'explosao', t, null, 8); }, 0); }
  // a fase nova e a fúria: o chão em volta do chefe
  function pulso(bid) { setTimeout(() => { const t = doChefe(bid); if (liga(t) && !t.chefe.semFase && !t.hidden && t.chefe.fxp !== 'nada') nele(E(t.chefe.fxp) ? t.chefe.fxp : 'onda', t, null, (t.size || 1) / 2 + 1.5); }, 0); }
  /* a entrada de cinema: o boneco chega (cai do céu, sai do chão…) e o chão sofre quando ele chega */
  const ENTRA = { ceu: ['onda', 420], chao: ['abre', 0], circulo: ['circulo', 0], sombra: ['sombra', 0], raizes: ['raizes', 0] };
  const chegada = t => { const c = (Store.get('tokens', t.id) || t).chefe || {}; return c.entk ? { k: c.entk, nt: Date.now() } : null; };
  function entrou(bid) { const t = doChefe(bid), x = t && ENTRA[t.chefe.entk]; if (!x) return; Render.request(); if (liga(t)) setTimeout(() => { const k = doChefe(bid); if (k) nele(x[0], k, null, (k.size || 1) / 2 + 0.4); }, x[1]); }

  /* ---------------- os campos do "Montar o chefe" ---------------- */
  // um botão que mostra o efeito de agora; o clique abre a grade
  function campo(pre, rot, v, auto, aoMudar) {
    const cx = h('div', { class: 'efm-aba cfx', id: pre }); let aberta = false;
    const pinta = () => {
      const e = E(v) || (v ? null : E(auto));
      cx.replaceChildren(h('span', { class: 'lb', text: rot }), h('button', { type: 'button', class: 'btn efm-abre' + (E(v) ? ' on' : ''), id: pre + '-bt', 'aria-expanded': String(aberta), style: e ? `--ec:${e.cor}` : null, onclick: () => { aberta = !aberta; pinta(); } }, h('span', { class: 'efm-i' + (e ? '' : ' vazio'), 'aria-hidden': 'true' }), h('span', { text: v === 'nada' ? 'Sem efeito' : E(v) ? E(v).n : 'Automático' + (e ? ': ' + e.n : '') }), h('span', { class: 'efm-seta', text: aberta ? '▴' : '▾' })),
        ...(aberta ? [EfeitosMestre.grade({ pre, nenhum: [['', 'Automático'], ['nada', 'Sem efeito']], sel: () => v || '', aoEscolher: x => { v = x; aberta = false; pinta(); aoMudar(x); } })] : []));
    };
    pinta(); return cx;
  }
  function campoGeral(t, K, mudaC) {
    const c = t.chefe || {};
    return h('div', { class: 'cfx-geral' }, K.toggle('cfx-on', !c.semImp, x => mudaC({ semImp: x ? undefined : 1 }, 'Impacto do chefe'), 'Os golpes do chefe mexem no mapa (animação, marca no chão, cenário)'),
      c.semImp ? null : campo('cfx-geral', 'Efeito de todos os golpes. Ex.: chefe de fogo, escolha Bola de fogo', c.fxp || '', '', x => mudaC({ fxp: x || undefined }, 'Efeito dos golpes do chefe')));
  }
  const campoMec = (t, m, K, aoMudar) => ((t.chefe || {}).semImp ? null : campo('cfx-' + m.id, 'Efeito quando cai no mapa', m.fxi || '', (!PROPRIO.has(m.k) && t.chefe.fxp) || autoDe(m), aoMudar));
  function campoRoteiro(t, sc, K, mudaC) {
    const c = t.chefe || {}, l = [...new Set((c.rot || []).concat(...(sc.fases || []).map(f => (f && f.rot) || [])))]; if (!l.length || c.semImp) return null;
    const poe = (g, v) => { const r = Object.assign({}, (Store.get('tokens', t.id).chefe || {}).rfx); if (v) r[g] = v; else delete r[g]; for (const k of Object.keys(r)) if (!l.includes(k)) delete r[k]; mudaC({ rfx: Object.keys(r).length ? r : undefined }, 'Efeito do golpe'); };
    return h('div', { class: 'cfx-rot' }, h('b', { text: 'O efeito de cada golpe' }), h('p', { class: 'cm-ajuda', text: 'Com efeito: na luta, "Próximo golpe" pede um clique no mapa. O golpe cai ali e o chão sofre. Sem efeito: só mostra o texto.' }),
      ...l.map((g, i) => { const v = (c.rfx || {})[g], pre = 'cfx-r' + i; let ab = false; const cx = h('div', { class: 'cfx-g' });
        const pinta = () => { const e = v && E(v[0]); cx.replaceChildren(...[h('div', { class: 'cfx-l' }, h('span', { class: 'cfx-t', text: g }), h('button', { type: 'button', class: 'btn small efm-abre' + (e ? ' on' : ''), id: pre, 'aria-expanded': String(ab), style: e ? `--ec:${e.cor}` : null, onclick: () => { ab = !ab; pinta(); } }, h('span', { class: 'efm-i' + (e ? '' : ' vazio'), 'aria-hidden': 'true' }), h('span', { text: e ? e.n : 'Sem efeito' }), h('span', { class: 'efm-seta', text: ab ? '▴' : '▾' }))),
          e ? K.seg(pre + '-tam', String(v[1]), [['0.55', '1'], ['1.5', '3 × 3'], ['2.5', '5 × 5'], ['4', '8 × 8']], x => poe(g, [v[0], Number(x)])) : null,
          ab ? h('div', { class: 'efm-aba' }, EfeitosMestre.grade({ pre, nenhum: [['', 'Sem efeito']], sel: () => (v ? v[0] : ''), aoEscolher: x => poe(g, x ? [x, v ? v[1] : 1.5] : null) })) : null].filter(Boolean)); };
        pinta(); return cx; }));
  }
  return { AUTO, qual, temEfeito, cair, nosPegos, mare, golpe, doGolpe, magia, final, pulso, chegada, entrou, campoGeral, campoMec, campoRoteiro };
})();
