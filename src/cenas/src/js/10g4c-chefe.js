/* ---------------------------------------------------------------
   10g4c. CHEFE — a luta com o chefe (lote 413)
   O token marcado como chefe (t.chefe) ganha:
     · a barra grande, embaixo do mapa, para todos: o nome, o título e a Vida em gomos (de 10 em 10%, ou 5, ou 20);
       quem joga vê os gomos (e os números, se o mestre deixar);
     · a entrada de cinema: a tela escurece, o nome e o título aparecem grandes e toca o som (para todos);
     · o aviso grande da fase (FASE 2) e da fúria, também para todos;
     · as fases pela Vida: cada fase da arena (sc.fases) pode ter o gatilho (gat { pct, modo }): na Vida do chefe em
       pct% ou menos, ela é acionada sozinha (auto) ou o site avisa o mestre e oferece acionar (aviso);
     · a fúria: na rodada marcada (fu.r), o aviso de fúria e a condição Fúria no chefe;
     · o golpe avisado: o mestre marca no mapa onde o próximo golpe cai (a zona Perigo, até a próxima vez do chefe);
     · o roteiro: os golpes do chefe (rot) e os de cada fase (fase.rot); "Próximo golpe" mostra o que vem.
   O aviso grande vai no próprio token (chefe.av { n, k, t, s }): cada aparelho mostra o que ainda não mostrou.
   --------------------------------------------------------------- */
const Chefe = (() => {
  const SEGS = [5, 10, 20];
  const vistos = new Set(), avisados = new Set();
  let barEl = null, ovEl = null, ultChave = '', mira = null;
  const chefes = sc => (sc && Array.isArray(sc.tokens) ? sc.tokens.filter(t => t && t.chefe && !t.prop) : []);
  const vidaDe = t => (t && Array.isArray(t.bars) ? barraDaVida(t.bars) : null);
  function pctDe(t) {
    if (t && t.chefe && typeof t.chefe.p === 'number' && !isGM()) return clamp(t.chefe.p, 0, 1);      // o que o jogador recebe (já em gomos)
    const b = vidaDe(t); return b && b.m > 0 ? clamp(b.v / b.m, 0, 1) : null;
  }
  // o que vai para os jogadores: a Vida em gomos (arredonda para cima: um arranhão não apaga um gomo)
  function publico(t) {
    const c = Object.assign({}, t.chefe), b = vidaDe(t), seg = SEGS.includes(c.seg) ? c.seg : 10;
    delete c.rot; delete c.ri;
    if (b && b.m > 0) { c.p = Math.ceil(clamp(b.v / b.m, 0, 1) * seg) / seg; if (c.num) { c.v = Math.round(b.v); c.m = Math.round(b.m); c.x = Math.round(barX(b)); } }
    if (c.fu) c.fu = { r: c.fu.r, on: !!c.fu.on };
    return c;
  }
  const muda = (t, p, rot) => Store.tx(rot || 'Chefe', () => { const t0 = Store.get('tokens', t.id); if (t0) Store.upd('tokens', t.id, { chefe: Object.assign({}, t0.chefe, p) }); });
  const novoAviso = (t, k, tt, s) => ({ av: { n: Date.now(), k, t: tt, s: s || '' } });

  /* ---------------- a barra grande ---------------- */
  function barra() {
    const sc = Store.scene(), st = document.getElementById('stage');
    if (!st) return;
    const tn = sc && sc.turn, l = chefes(sc).filter(t => !t.chefe.off && (isGM() || !t.hidden) && (tn && tn.on || t.chefe.ent));
    const chave = l.map(t => [t.id, t.name, t.chefe.tit, t.chefe.seg, Math.round((pctDe(t) || 0) * 1000), t.chefe.num, t.chefe.v, t.chefe.m, t.chefe.x, t.chefe.fu && t.chefe.fu.on, (vidaDe(t) || {}).x, faseTicks(sc).join('/')].join('|')).join('#');
    if (chave === ultChave && (barEl || !l.length)) return;
    ultChave = chave;
    if (!l.length) { if (barEl) { barEl.remove(); barEl = null; } return; }
    // na faixa de baixo do mapa (a dock), por cima da barrinha do token: uma não cobre a outra
    const dock = st.querySelector('.dock');
    if (!barEl || !barEl.isConnected) { barEl = h('div', { class: 'chefe-barras' + (dock ? ' na-dock' : ''), id: 'chefeBarras', 'aria-live': 'polite' }); if (dock) dock.prepend(barEl); else st.append(barEl); }
    barEl.replaceChildren(...l.slice(0, 2).map(t => {
      const c = t.chefe, seg = SEGS.includes(c.seg) ? c.seg : 10, p = pctDe(t), b = vidaDe(t), furia = c.fu && c.fu.on;
      const sv = isGM() ? (b ? barX(b) : 0) : (c.x || 0);
      const num = isGM() && b ? `${Math.round(b.v)} / ${Math.round(b.m)}` : c.num && Number.isFinite(c.v) ? `${c.v} / ${c.m}` : '';
      const gomos = Array.from({ length: seg }, (_, i) => { const a = i / seg, z = (i + 1) / seg, f = p == null ? 0 : clamp((p - a) / (z - a), 0, 1); return h('i', { class: 'cb-g' + (f >= 1 ? ' cheio' : f > 0 ? ' meio' : ''), style: f > 0 && f < 1 ? { '--f': (f * 100).toFixed(0) + '%' } : null }); });
      const ticks = faseTicks(sc).map(pc => h('b', { class: 'cb-tick', style: { left: pc + '%' }, title: 'Fase em ' + pc + '%' }));
      return h('div', { class: 'chefe-barra' + (furia ? ' furia' : ''), 'data-tok': t.id },
        h('div', { class: 'cb-nome' }, h('span', { class: 'cb-n', text: t.showName === false && !isGM() ? '???' : tokName(t) }), c.tit ? h('span', { class: 'cb-t', text: c.tit }) : null,
          furia ? h('span', { class: 'cb-furia', text: 'FÚRIA' }) : null, num ? h('span', { class: 'cb-num', text: num + (sv > 0 ? ' +' + Math.round(sv) : '') }) : null),
        h('div', { class: 'cb-trilho' + (sv > 0 ? ' sv' : ''), role: 'meter', 'aria-label': 'Vida de ' + tokName(t), 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': p == null ? 0 : Math.round(p * 100) }, ...gomos, ...ticks));
    }));
  }
  // as marcas das fases na barra (as que têm gatilho pela Vida e ainda não foram)
  function faseTicks(sc) {
    const l = sc && Array.isArray(sc.fases) ? sc.fases : [];
    return l.filter(f => f && !f.feita && f.gat && f.gat.pct > 0 && f.gat.modo !== 'mao').map(f => clamp(Math.round(f.gat.pct), 1, 99));
  }

  /* ---------------- o aviso grande (a entrada, a fase, a fúria) ---------------- */
  function avisos() {
    const sc = Store.scene(); if (!sc) return;
    for (const t of chefes(sc)) {
      const av = t.chefe.av; if (!av) continue;
      const k = t.id + ':' + av.n;
      if (vistos.has(k)) continue;
      vistos.add(k);
      if (Date.now() - av.n > 90000 || Date.now() - av.n < -60000) continue;      // velho: não mostra (quem entrou depois)
      mostrar(t, av);
    }
  }
  function mostrar(t, av) {
    if (ovEl) ovEl.remove();
    const st = document.getElementById('stage') || document.body;
    const nome = t.showName === false && !isGM() ? '???' : tokName(t);
    const big = av.k === 'ent' ? nome : av.t || (av.k === 'furia' ? 'FÚRIA' : 'NOVA FASE');
    const sub = av.k === 'ent' ? (t.chefe.tit || '') : av.k === 'fase' ? (nome + (av.s ? ' · ' + av.s : '')) : (av.s || nome + ' perdeu o controle');
    ovEl = h('div', { class: 'chefe-ov ' + av.k, id: 'chefeAviso', role: 'alert', onclick: () => fechar() },
      h('div', { class: 'co-faixa' }, av.k === 'ent' ? h('span', { class: 'co-pre', text: 'Chefe' }) : null, h('b', { class: 'co-big', text: big }), sub ? h('span', { class: 'co-sub', text: sub }) : null));
    st.append(ovEl);
    try { if (typeof Som !== 'undefined') Som.momento(av.k === 'ent' ? (t.chefe.som || 'tambores') : av.k === 'furia' ? 'trovao' : 'gongo'); } catch (e) { /* sem som */ }
    if (av.k !== 'ent') { try { document.body.classList.add('chefe-treme'); setTimeout(() => document.body.classList.remove('chefe-treme'), 700); } catch (e) { /* */ } }
    clearTimeout(mostrar.t); mostrar.t = setTimeout(fechar, av.k === 'ent' ? 5200 : 3600);
  }
  function fechar() { if (ovEl) { const e = ovEl; ovEl = null; e.classList.add('sai'); setTimeout(() => e.remove(), 600); } }

  /* ---------------- o mestre: as fases pela Vida e a fúria ---------------- */
  function vigiar() {
    if (!isGM()) return;
    const sc = Store.scene(); if (!sc) return;
    const l = chefes(sc); if (!l.length) return;
    const fs = Array.isArray(sc.fases) ? sc.fases : [];
    // as fases: a menor Vida entre os chefes da cena
    const ps = l.map(pctDe).filter(p => p != null);
    if (ps.length && typeof Arena !== 'undefined') {
      const p = Math.min(...ps) * 100;
      fs.forEach((f, i) => {
        if (!f || f.feita || !f.gat || !(f.gat.pct > 0) || f.gat.modo === 'mao' || p > f.gat.pct) return;
        const k = sc.id + ':' + i + ':' + (f.nome || i);
        if (avisados.has(k)) return;
        avisados.add(k);
        if (f.gat.modo === 'auto') setTimeout(() => Arena.acionarJa(i), 0);
        else UI.toast(`${tokName(l[0])} chegou a ${Math.round(p)}% da Vida: hora da ${String(f.nome || 'fase ' + (i + 2)).toLowerCase()}.`, { action: 'Acionar', run: () => Arena.acionarJa(i), long: true, key: 'chefe-fase-' + i });
      });
    }
    // a fúria: na rodada marcada, com o combate rolando
    const tn = sc.turn;
    if (tn && tn.on) for (const t of l) {
      const fu = t.chefe.fu;
      if (!fu || fu.on || !(fu.r > 0) || (tn.round || 1) < fu.r) continue;
      const k = sc.id + ':fu:' + t.id + ':' + tn.cid;
      if (avisados.has(k)) continue;
      avisados.add(k);
      setTimeout(() => furia(t), 0);
    }
  }
  function furia(t) {
    const t0 = Store.get('tokens', t.id); if (!t0 || !t0.chefe) return;
    Store.tx('Fúria do chefe', () => {
      const conds = t0.conds.includes('furia') || !COND_BY_ID.furia ? t0.conds : t0.conds.concat('furia');
      Store.upd('tokens', t0.id, { conds, chefe: Object.assign({}, t0.chefe, { fu: Object.assign({}, t0.chefe.fu, { on: 1 }) }, novoAviso(t0, 'furia', 'FÚRIA', t0.chefe.fu.txt)) });
    });
    UI.toast(`${tokName(t0)} entrou em fúria` + (t0.chefe.fu.txt ? ': ' + t0.chefe.fu.txt : '.'), { action: 'Desfazer', run: Tools.undo, long: true, key: 'chefe-furia' });
  }
  // chamada pela Arena, dentro do passo da fase: o aviso grande no chefe da cena
  function naFase(f) {
    const sc = Store.scene(), t = chefes(sc)[0]; if (!t) return;
    const raw = (sc.fases || [])[f.i] || {};
    Store.upd('tokens', t.id, { chefe: Object.assign({}, t.chefe, { ri: 0 }, novoAviso(t, 'fase', 'FASE ' + (f.n || f.i + 2), raw.nome || f.nome)) });
  }

  /* ---------------- o golpe avisado ---------------- */
  function marcar(t, r) { mira = { de: t.id, r: r || 2 }; UI.toast('Clique no mapa onde o próximo golpe vai cair. Todos veem o aviso até a próxima vez do chefe. (Botão direito cancela.)', { key: 'chefe-mira', long: true }); }
  const mirando = () => !!mira;
  const cancelar = () => { mira = null; };
  function clique(p) {
    if (!mira) return false;
    const sc = Store.scene(), t = sc.tokens.find(x => x.id === mira.de), r = mira.r; mira = null;
    if (!t) return true;
    const vez = sc.turn && Array.isArray(sc.turn.list) ? sc.turn.list.find(e => e.token === t.id) : null;
    Store.tx('Golpe avisado', () => Store.add('effects', { id: uid('fx'), fx: 'perigo', k: 'circ', x: p.x, y: p.y, r, w: 1, rw: r * 2, rh: r * 2, ang: 60, dir: 0, pow: 0.9, token: null, gm: false, seed: Math.floor(Math.random() * 99998) + 1, dur: 1, dur0: 1, at: vez ? vez.id : null, apply: null }));
    UI.toast('Golpe avisado: a área fica vermelha até a próxima vez do chefe.', { action: 'Desfazer', run: Tools.undo, key: 'chefe-mira' });
    Render.request();
    return true;
  }

  /* ---------------- o roteiro ---------------- */
  function golpes(sc, t) {
    const fs = (sc.fases || []).filter(f => f && f.feita), ult = fs[fs.length - 1];
    return ult && Array.isArray(ult.rot) && ult.rot.length ? { de: ult.nome || 'Fase', l: ult.rot } : { de: 'Fase 1', l: (t.chefe && t.chefe.rot) || [] };
  }
  function proximoGolpe(t) {
    const sc = Store.scene(), g = golpes(sc, t);
    if (!g.l.length) { UI.toast('Sem golpes no roteiro desta fase. Escreva na seção Chefe do token (ou na fase).', { key: 'chefe-golpe' }); return; }
    const i = (t.chefe.ri || 0) % g.l.length;
    UI.toast(`${g.de} · golpe ${i + 1} de ${g.l.length}: ${g.l[i]}`, { long: true, key: 'chefe-golpe' });
    muda(t, { ri: i + 1 }, 'Próximo golpe');
  }

  /* ---------------- a seção do token (o mestre) ---------------- */
  function secao(t, K) {
    if (!isGM() || t.prop) return null;
    const c = t.chefe, sc = Store.scene();
    if (!c) return K.secR('s-chefe', 'Chefe', false, '', K.toggle('cf-on', false, x => { if (x) Store.tx('É um chefe', () => Store.upd('tokens', t.id, { chefe: { seg: 10 } })); }, 'É um chefe (a barra grande, a entrada, as fases)'),
      K.note('O chefe ganha a barra grande embaixo do mapa, a entrada de cinema, as fases pela Vida, a fúria e o roteiro dos golpes.'));
    const fs = Array.isArray(sc.fases) ? sc.fases : [];
    const mudaFase = (i, p, rot) => Store.tx(rot, () => Store.scn({ fases: Store.scene().fases.map((f, k) => (k === i ? Object.assign({}, f, p) : f)) }));
    const g = golpes(sc, t);
    return K.secR('s-chefe', 'Chefe', true, c.tit || 'a barra grande',
      K.toggle('cf-on', true, x => { if (!x) Store.tx('Não é mais chefe', () => Store.upd('tokens', t.id, { chefe: undefined })); }, 'É um chefe'),
      K.field('Título', h('input', { class: 'in', id: 'cf-tit', maxlength: 60, value: c.tit || '', placeholder: 'ex.: O Devorador de Estrelas', onchange: e => muda(t, { tit: e.target.value.trim() || undefined }, 'Título do chefe') }), 'stack'),
      K.field('A barra em gomos de', K.seg('cf-seg', String(c.seg || 10), [['5', '20%'], ['10', '10%'], ['20', '5%']], x => muda(t, { seg: Number(x) }, 'Gomos da barra')), 'stack'),
      K.toggle('cf-num', !!c.num, x => muda(t, { num: x ? 1 : undefined }, 'Números do chefe'), 'Os jogadores veem os números da Vida'),
      K.toggle('cf-off', !c.off, x => muda(t, { off: x ? undefined : 1 }, 'Barra do chefe'), 'Mostrar a barra grande'),
      K.field('Som da entrada', K.seg('cf-som', c.som || 'tambores', SONS_MOMENTO.map(x => [x.id, x.n]), x => muda(t, { som: x }, 'Som da entrada')), 'stack'),
      h('div', { class: 'row' }, K.btn('Entrada de cinema', () => { const n = Date.now(); Store.tx('Entrada do chefe', () => Store.upd('tokens', t.id, { hidden: false, chefe: Object.assign({}, Store.get('tokens', t.id).chefe, { ent: n }, novoAviso(t, 'ent')) })); }, { kind: 'small primary', id: 'cf-ent', title: 'A tela de todos escurece, o nome e o título aparecem grandes e toca o som. O token aparece para os jogadores.' })),
      // a fúria
      K.field('Fúria na rodada', K.stepper('cf-fur', (c.fu && c.fu.r) || 0, 0, 30, x => muda(t, { fu: x > 0 ? Object.assign({}, c.fu, { r: x }) : undefined }, 'Fúria do chefe'), 'Rodada da fúria (0 = sem)')),
      c.fu ? K.field('O que muda na fúria', h('input', { class: 'in', id: 'cf-furtxt', maxlength: 160, value: c.fu.txt || '', placeholder: 'ex.: +1 tier de dano e age duas vezes', onchange: e => muda(t, { fu: Object.assign({}, Store.get('tokens', t.id).chefe.fu, { txt: e.target.value.trim() }) }, 'Fúria do chefe') }), 'stack') : null,
      c.fu && c.fu.on ? h('p', { class: 'note', text: 'Já está em fúria.' }) : null,
      // o golpe avisado
      h('div', { class: 'row' }, K.btn('Avisar o próximo golpe…', () => marcar(t, 2), { kind: 'small', id: 'cf-aviso', title: 'Clique no mapa: a área fica vermelha para todos até a próxima vez do chefe' }),
        K.btn('Golpe grande…', () => marcar(t, 4), { kind: 'small', id: 'cf-aviso4' })),
      // o roteiro
      K.field('Golpes da fase 1 (um por linha)', h('textarea', { class: 'in', id: 'cf-rot', rows: 3, placeholder: 'Garras em quem estiver perto\nRugido: todos testam medo\nVoa para o alto', text: (c.rot || []).join('\n'), onchange: e => muda(t, { rot: e.target.value.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 12), ri: 0 }, 'Roteiro do chefe') }), 'stack'),
      h('div', { class: 'row' }, K.btn('Próximo golpe', () => proximoGolpe(Store.get('tokens', t.id) || t), { kind: 'small', id: 'cf-golpe', title: 'Mostra o próximo golpe do roteiro da fase de agora: ' + g.de })),
      // as fases pela Vida
      fs.length ? h('div', { class: 'cf-fases' }, h('b', { text: 'As fases pela Vida' }), ...fs.map((f, i) => h('div', { class: 'cf-fase' + (f.feita ? ' feita' : ''), 'data-fi': i },
        h('span', { class: 'cf-fn', text: (f.nome || 'Fase ' + (i + 2)) + (f.feita ? ' · acionada' : '') }),
        K.seg('cf-fm' + i, (f.gat && f.gat.modo) || 'mao', [['mao', 'Eu aciono'], ['aviso', 'Avisa'], ['auto', 'Sozinha']], x => mudaFase(i, { gat: x === 'mao' ? undefined : { pct: (f.gat && f.gat.pct) || [66, 33, 15][i] || 50, modo: x } }, 'Gatilho da fase')),
        f.gat ? K.stepper('cf-fp' + i, f.gat.pct, 5, 95, x => mudaFase(i, { gat: Object.assign({}, f.gat, { pct: x }) }, 'Gatilho da fase'), 'Vida do chefe (%)') : null,
        h('textarea', { class: 'in cf-frot', id: 'cf-frot' + i, rows: 2, placeholder: 'Golpes desta fase (um por linha)', text: (f.rot || []).join('\n'), onchange: e => mudaFase(i, { rot: e.target.value.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 12) }, 'Golpes da fase') }))),
        h('div', { class: 'row' }, K.btn('+ Fase', () => Store.tx('Nova fase', () => Store.scn({ fases: (Store.scene().fases || []).concat([{ n: fs.length + 2, nome: 'Fase ' + (fs.length + 2), m: [], gat: { pct: 30, modo: 'aviso' } }]) })), { kind: 'small', id: 'cf-fmais' })))
        : h('div', { class: 'row' }, K.btn('+ Fase pela Vida', () => Store.tx('Nova fase', () => Store.scn({ fases: [{ n: 2, nome: 'Fase 2', m: [], gat: { pct: 50, modo: 'aviso' } }] })), { kind: 'small', id: 'cf-fmais' })),
      K.note('"Sozinha": a fase entra quando a Vida do chefe chega no número. "Avisa": o site pergunta antes. A barra mostra as fases com uma marca.'));
  }

  // a cada mudança: a barra, os avisos e (no mestre) as fases e a fúria
  let pend = 0;
  function tudo() { pend = 0; try { barra(); avisos(); vigiar(); } catch (e) { console.warn('chefe', e); } }
  const logo = () => { if (!pend) pend = setTimeout(tudo, 60); };
  Store.on('commit', logo); Store.on('scene', logo);
  setInterval(() => { try { barra(); avisos(); } catch (e) { /* */ } }, 1500);
  return { secao, publico, limpo: chefeLimpo, barra, avisos, naFase, furia, marcar, mirando, cancelar, clique, proximoGolpe, chefes, _tudo: tudo };
})();
