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
    delete c.rot; delete c.am; delete c.ri; delete c.mec; delete c.seq; delete c.falas; delete c.pr; delete c.prR; delete c.ditos; delete c.fxp; delete c.rfx; delete c.semImp; delete c.semFase; delete c.entk; delete c.lt; delete c.mt; delete c.reas; if (c.vf) c.nf = ChefeMais.nfDe(t);
    if (c.cj) { c.cj = Object.assign({}, c.cj); delete c.cj.fxi; }
    if (b && b.m > 0) { c.p = Math.ceil(clamp(b.v / b.m, 0, 1) * seg) / seg; if (c.num) { c.v = Math.round(b.v); c.m = Math.round(b.m); c.x = Math.round(barX(b)); } }
    if (c.fu) c.fu = { r: c.fu.r, on: !!c.fu.on };
    return c;
  }
  const muda = (t, p, rot) => Store.tx(rot || 'Chefe', () => { const t0 = Store.get('tokens', t.id); if (t0) Store.upd('tokens', t.id, { chefe: Object.assign({}, t0.chefe, p) }); });
  const novoAviso = (t, k, tt, s) => ({ av: { n: Date.now(), k, t: tt, s: s || '' } });

  /* (lote 442) O chefe caiu (a Vida chegou a 0): o mestre encerra a luta ou só tira a barra, na própria barra e na aba Turnos */
  const caido = t => { const b = vidaDe(t); return !!b && b.m > 0 && b.v <= 0 && !ChefeTempo.levanta(t) && !(t.chefe.par && t.chefe.par.em != null && (() => { const o = Store.get('tokens', t.chefe.par.id), q = vidaDe(o); return q && q.v > 0; })()); };
  const mortos = sc => chefes(sc).filter(t => !t.chefe.off && caido(t));
  function tirarBarra(ids, quieto) { const l = ids.map(id => Store.get('tokens', id)).filter(t => t && t.chefe && !t.chefe.off); if (!l.length) return; Store.tx('Tirar a barra do chefe', () => { for (const t of l) Store.upd('tokens', t.id, { chefe: Object.assign({}, t.chefe, { off: 1 }) }); }); if (!quieto) UI.toast('A barra do chefe saiu da tela de todos. Ela volta em "Mostrar a barra grande", no painel dele.', { action: 'Desfazer', run: Tools.undo, long: true }); }
  function fimDaLuta(sc, pre) {
    const l = isGM() ? mortos(sc) : [], on = !!(sc.turn && sc.turn.on); if (!l.length) return null; const ids = l.map(t => t.id);
    return h('div', { class: 'cb-fim', id: pre + 'fim' }, h('b', { text: l.length === 1 ? tokName(l[0]) + ' caiu!' : 'Os chefes caíram!' }), ...Mortes.botoes(l, pre),
      on ? h('button', { type: 'button', class: 'btn' + (l.every(t => t.chefe.mtf) ? ' primary' : ''), id: pre + 'encerrar', text: 'Encerrar o combate', onclick: () => UI.encerrarCombate() }) : null,
      h('button', { type: 'button', class: 'btn', id: pre + 'sumir', text: 'Só tirar a barra', onclick: () => tirarBarra(ids) }));
  }

  /* ---------------- a barra grande ---------------- */
  /* (lote 494) cada um põe a barra onde quiser (Solto), e o duplo clique do mestre leva até o chefe */
  function irAte(id) { const sc = Store.scene(), t = Store.get('tokens', id); if (!sc || !t || !isGM()) return; const c = tokC(t, sc); Render.centerOn(c[0], c[1]); setSel([{ c: 'tokens', id }]); Render.request(); }
  function barra(forca) {
    const sc = Store.scene(), st = document.getElementById('stage');
    if (!st) return;
    const tn = sc && sc.turn, l = chefes(sc).filter(t => !t.chefe.off && (isGM() || !t.hidden) && (tn && tn.on || t.chefe.ent));
    const chave = l.map(t => [t.id, t.name, t.chefe.tit, t.chefe.seg, Math.round((pctDe(t) || 0) * 1000), t.chefe.num, t.chefe.v, t.chefe.m, t.chefe.x, t.chefe.fu && t.chefe.fu.on, (vidaDe(t) || {}).x, JSON.stringify(faseTicks(t)), ChefeMais.chave(t), typeof ChefeArena !== 'undefined' ? ChefeArena.chave(t, sc) : ''].join('|')).join('#') + (isGM() ? mortos(sc).map(t => t.id + (t.chefe.mtf ? 'x' : '') + (Mortes.morrendo(t.id) ? 'm' : '') + ((t.chefe.mt || {}).k || '')).join() + (tn && tn.on ? 1 : 0) : '');
    if (forca !== true && chave === ultChave && (barEl || !l.length)) return;
    ultChave = chave;
    if (!l.length) { if (barEl) { barEl.remove(); barEl = null; } return; }
    // na faixa de baixo do mapa (a dock), por cima da barrinha do token: uma não cobre a outra
    const dock = st.querySelector('.dock');
    if (!barEl || !barEl.isConnected) { barEl = h('div', { class: 'chefe-barras' + (dock ? ' na-dock' : ''), id: 'chefeBarras', 'aria-live': 'polite' }); if (dock) dock.prepend(barEl); else st.append(barEl); Solto.liga(barEl, 'chefe', '.chefe-barra'); barEl.addEventListener('dblclick', ev => { const q = ev.target.closest('.chefe-barra'); if (q && !ev.target.closest('button')) irAte(q.dataset.tok); }); }
    if (!Solto.movendo()) { if (Solto.mudou('chefe')) { if (barEl.parentElement !== st) st.append(barEl); barEl.classList.remove('na-dock'); } else if (dock && barEl.parentElement !== dock) { dock.prepend(barEl); barEl.classList.add('na-dock'); } }
    barEl.replaceChildren(...l.slice(0, 2).map((t, iB) => {
      const c = t.chefe, seg = SEGS.includes(c.seg) ? c.seg : 10, p = pctDe(t), b = vidaDe(t), furia = c.fu && c.fu.on;
      const sv = isGM() ? (b ? barX(b) : 0) : (c.x || 0);
      const num = isGM() && b ? `${Math.round(b.v)} / ${Math.round(b.m)}` : c.num && Number.isFinite(c.v) ? `${c.v} / ${c.m}` : '';
      const gomos = Array.from({ length: seg }, (_, i) => { const a = i / seg, z = (i + 1) / seg, f = p == null ? 0 : clamp((p - a) / (z - a), 0, 1); return h('i', { class: 'cb-g' + (f >= 1 ? ' cheio' : f > 0 ? ' meio' : ''), style: f > 0 && f < 1 ? { '--f': (f * 100).toFixed(0) + '%' } : null }); });
      const ticks = faseTicks(t).map(m => h('b', { class: 'cb-tick' + (m.k === 'm' ? ' mom' : ''), style: { left: m.v + '%' }, title: m.n + ' em ' + m.v + '%' }));
      return h('div', { class: 'chefe-barra' + (furia ? ' furia' : ''), 'data-tok': t.id, title: isGM() ? 'Clique 2 vezes: ir até ele. Puxe: mudar de lugar.' : 'Puxe para mudar de lugar na sua tela' },
        h('div', { class: 'cb-nome' }, h('span', { class: 'cb-n', text: t.showName === false && !isGM() ? '???' : tokName(t) }), c.tit ? h('span', { class: 'cb-t', text: c.tit }) : null,
          furia ? h('span', { class: 'cb-furia', text: 'FÚRIA' }) : null, num ? h('span', { class: 'cb-num', text: num + (sv > 0 ? ' +' + Math.round(sv) : '') }) : null, isGM() ? h('button', { type: 'button', class: 'cb-cmd', id: 'cb-cmd-' + t.id, title: 'Abrir a tela de comando (Shift+B)', onclick: () => ChefePainel.abrir(t.id) }, '🎛 Comandar') : null, iB ? null : Solto.botoes('chefe', true)),
        h('div', { class: 'cb-trilho' + (sv > 0 ? ' sv' : ''), role: 'meter', 'aria-label': 'Vida de ' + tokName(t), 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': p == null ? 0 : Math.round(p * 100) }, ...gomos, ...ticks),
        ...(typeof ChefeArena !== 'undefined' ? ChefeArena.extras(t, sc) : []), ...ChefeMais.extras(t));
    }), ...[fimDaLuta(sc, 'cb-')].filter(Boolean));
    Solto.poe(barEl, 'chefe');
  }
  // as marcas das fases na barra (as que têm gatilho pela Vida e ainda não foram)
  const faseTicks = t => (isGM() ? ChefeTempo.marcas(t) : []);

  /* ---------------- o aviso grande (a entrada, a fase, a fúria) ---------------- */
  function avisos() {
    const sc = Store.scene(); if (!sc) return;
    for (const t of chefes(sc)) {
      const av = t.chefe.av; if (!av) continue;
      const k = t.id + ':' + av.n;
      if (vistos.has(k)) continue;
      vistos.add(k);
      if (horaMesa() - av.n > 90000 || horaMesa() - av.n < -60000) continue;      // velho: não mostra (quem entrou depois)
      mostrar(t, av);
    }
  }
  function mostrar(t, av) {
    if (ovEl) ovEl.remove();
    const st = document.getElementById('stage') || document.body;
    const nome = t.showName === false && !isGM() ? '???' : tokName(t);
    const big = av.k === 'ent' ? nome : av.t || (av.k === 'furia' ? 'FÚRIA' : 'NOVA FASE');
    const sub = av.k === 'ent' ? (t.chefe.tit || '') : av.k === 'cena' ? '' : av.k === 'fase' ? (nome + (av.s ? ' · ' + av.s : '')) : (av.s || nome + ' perdeu o controle');
    // (lote 417) a fala: um balão embaixo, sem escurecer a tela
    if (av.k === 'fala') { ovEl = h('div', { class: 'chefe-fala', id: 'chefeAviso', role: 'status', onclick: () => fechar() }, h('b', { text: nome }), h('span', { text: '“' + (av.s || '') + '”' })); st.append(ovEl); clearTimeout(mostrar.t); mostrar.t = setTimeout(fechar, Math.min(9000, 2500 + (av.s || '').length * 60)); return; }
    if (av.k === 'apagao') { ovEl = h('div', { class: 'chefe-ov apagao', id: 'chefeAviso' }); st.append(ovEl); clearTimeout(mostrar.t); mostrar.t = setTimeout(fechar, 1100); return; }      // (lote 471)
    ovEl = h('div', { class: 'chefe-ov ' + av.k, id: 'chefeAviso', role: 'alert', onclick: () => fechar() },
      h('div', { class: 'co-faixa' }, av.k === 'ent' ? h('span', { class: 'co-pre', text: 'Chefe' }) : null, h('b', { class: 'co-big', text: big }), sub ? h('span', { class: 'co-sub', text: sub }) : null));
    st.append(ovEl);
    try { if (typeof Som !== 'undefined') Som.momento(av.k === 'ent' ? (t.chefe.som || 'tambores') : av.k === 'furia' || av.k === 'final' ? 'trovao' : av.k === 'seq' || av.k === 'magia' ? 'misterio' : av.k === 'escudo' || av.k === 'parte' ? 'tremor' : 'gongo'); } catch (e) { /* sem som */ }
    if (av.k !== 'ent') { try { document.body.classList.add('chefe-treme'); setTimeout(() => document.body.classList.remove('chefe-treme'), 700); } catch (e) { /* */ } }
    clearTimeout(mostrar.t); mostrar.t = setTimeout(fechar, av.k === 'ent' ? 5200 : av.k === 'seq' ? 4500 : 3600);
  }
  // a frase de uma reação: o balão embaixo, sem gravar nada
  const fala = (t, s) => mostrar(t, { k: 'fala', s });
  function fechar() { if (ovEl) { const e = ovEl; ovEl = null; e.classList.add('sai'); setTimeout(() => e.remove(), 600); } }

  /* ---------------- o mestre: as fases pela Vida e a fúria ---------------- */
  function vigiar() {
    if (!isGM()) return;
    const sc = Store.scene(); if (!sc) return;
    const l = chefes(sc); if (!l.length) return;
    ChefeTempo.solta(sc); ChefeTempo.vigiar(sc); ChefeMais.vigiar(sc);      // (lotes 471 e 473) as fases e os momentos; a postura, o engolido e o par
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
    ChefeFx.pulso(t0.id);
    UI.toast(`${tokName(t0)} entrou em fúria` + (t0.chefe.fu.txt ? ': ' + t0.chefe.fu.txt : '.'), { action: 'Desfazer', run: Tools.undo, long: true, key: 'chefe-furia' });
  }
  // chamada pela Arena, dentro do passo da fase (o mestre acionou pela aba Cena): o aviso grande, e a linha do tempo acompanha
  function naFase(f, quieto) {
    const sc = Store.scene(), t = chefes(sc)[0]; if (!t || quieto) return;
    const raw = (sc.fases || [])[f.i] || {}, i = ChefeTempo.linha(t, sc).f.findIndex(x => x.fx.some(a => a.k === 'arena' && Number(a.v) === f.i));
    if (t.chefe.lt && i > t.chefe.lt.i) ChefeTempo.poe(t.id, lt => { lt.i = i; lt.r = (sc.turn && sc.turn.round) || 1; });
    const k = Store.get('tokens', t.id); Store.upd('tokens', t.id, { chefe: Object.assign({}, k.chefe, { ri: 0 }, novoAviso(t, 'fase', 'FASE ' + (f.n || f.i + 2), raw.nome || f.nome)) });
    ChefeFx.pulso(t.id);
  }

  /* ---------------- o golpe avisado ---------------- */
  function marcar(t, r) { mira = { de: t.id, r: r || 2 }; UI.toast('Clique no mapa onde o próximo golpe vai cair. Todos veem o aviso até a próxima vez do chefe. (Botão direito cancela.)', { key: 'chefe-mira', long: true }); }
  const mirando = () => !!mira || (typeof ChefeMec !== 'undefined' && ChefeMec.mirando()) || (typeof ChefeArena !== 'undefined' && ChefeArena.mirando());
  const cancelar = () => { mira = null; if (typeof ChefeMec !== 'undefined') ChefeMec.cancelar(); if (typeof ChefeArena !== 'undefined') ChefeArena.cancelar(); };
  function clique(p) {
    if (typeof ChefeMec !== 'undefined' && ChefeMec.clique(p)) return true;
    if (typeof ChefeArena !== 'undefined' && ChefeArena.clique(p)) return true;
    if (!mira) return false;
    const sc = Store.scene(), t = sc.tokens.find(x => x.id === mira.de), r = mira.r; mira = null;
    if (!t) return true;
    const vez = sc.turn && Array.isArray(sc.turn.list) ? sc.turn.list.find(e => e.token === t.id) : null;
    Store.tx('Golpe avisado', () => Store.add('effects', { id: uid('fx'), fx: 'perigo', k: 'circ', x: p.x, y: p.y, r, w: 1, rw: r * 2, rh: r * 2, ang: 60, dir: 0, pow: 0.9, token: null, gm: false, seed: Math.floor(Math.random() * 99998) + 1, dur: 1, dur0: 1, at: vez ? vez.id : null, apply: null, mec: { id: '', k: 'golpe', n: 'Golpe avisado', dn: 0, c: '', de: t.id, g: uid('mg'), r } }));
    UI.toast('Golpe avisado: a área fica vermelha até a próxima vez do chefe. Na hora, o golpe cai com o efeito dele.', { action: 'Desfazer', run: Tools.undo, key: 'chefe-mira' });
    Render.request();
    return true;
  }

  /* (lote 470) a entrada: primeiro a cartela com o nome; quando ela está saindo, ele chega pela fenda (ou como o mestre escolheu) */
  function entradaDeCinema(id, k) {
    const t = Store.get('tokens', id); if (!t || !t.chefe || !isGM()) return; const n = Date.now(), por = k === undefined ? t.chefe.entk || '' : k, p = x => ({ chefe: Object.assign({}, x.chefe, { ent: n, off: undefined }, novoAviso(x, 'ent')) });
    const comeco = ms => { const l = t.chefe.lt; if (l && l.i === 0 && l.f[0].fx.length) setTimeout(() => { if (Store.S.current === cena0) ChefeTempo.rodar(id, l.f[0].fx); }, ms); }, cena0 = Store.S.current;      // (lote 471) o que acontece no começo da luta
    if (!por || !App.anim) { Entradas.entrar([id], por, p); comeco(5200); return; }
    const cena = Store.S.current; Store.tx('Entrada do chefe', () => Store.upd('tokens', id, Object.assign({ hidden: true }, p(t)))); setTimeout(() => { if (Store.S.current === cena) Entradas.entrar([id], por); }, 2600); comeco(5600);
  }

  /* ---------------- o roteiro ---------------- */
  function golpes(sc, t) { const f = ChefeTempo.fase(t), l = f.rot.length ? f.rot : (t.chefe && t.chefe.rot) || []; return { de: f.n, l }; }
  const golpesDe = t => golpes(Store.scene(), t).l;
  function golpeN(t, i) { muda(t, { ri: i }, 'Escolher o golpe'); proximoGolpe(Store.get('tokens', t.id)); }
  function proximoGolpe(t) {
    const sc = Store.scene(), g = golpes(sc, t);
    if (!g.l.length) { UI.toast('Sem golpes no roteiro desta fase. Escreva na seção Chefe do token (ou na fase).', { key: 'chefe-golpe' }); return; }
    const i = (t.chefe.ri || 0) % g.l.length;
    const fx = ChefeFx.doGolpe(t, g.l[i]);      // (lote 437) o golpe com efeito: o próximo clique no mapa é onde ele acerta
    UI.toast(`${g.de} · golpe ${i + 1} de ${g.l.length}: ${g.l[i]}` + (fx ? ' — clique no mapa onde acerta. (Botão direito: sem efeito.)' : ''), { long: true, key: 'chefe-golpe' });
    muda(t, { ri: i + 1 }, 'Próximo golpe');
    if (fx) ChefeMec.soltar(Store.get('tokens', t.id) || t, { id: '', k: 'golpe', n: g.l[i].slice(0, 40), r: fx[1], fxi: fx[0], quieto: true });
  }

  /* ---------------- a seção do token (o mestre) ---------------- */
  function secao(t, K) {
    if (!isGM() || t.prop) return null;
    const c = t.chefe;
    if (!c) return K.secR('s-chefe', 'Chefe', false, '', K.toggle('cf-on', false, x => { if (x) Store.tx('É um chefe', () => Store.upd('tokens', t.id, { chefe: { seg: 10 } })); }, 'É um chefe'),
      h('div', { class: 'row' }, K.btn('Montar o chefe…', () => ChefeMec.editor(t), { kind: 'small primary', id: 'cf-montar' })),
      K.note('O chefe ganha a barra grande embaixo do mapa, a entrada de cinema, as mecânicas (as áreas para fugir), as fases pela Vida, a fúria e o roteiro dos golpes.'));
    const g = golpes(Store.scene(), t);
    return K.secR('s-chefe', 'Chefe', true, c.tit || 'a barra grande',
      h('div', { class: 'row' }, K.btn('🎛 Comandar', () => ChefePainel.abrir(t.id), { kind: 'primary', id: 'cf-comandar', title: 'A tela de comando do chefe (Shift+B)' }), K.btn('Montar o chefe…', () => ChefeMec.editor(t), { kind: 'small', id: 'cf-montar', title: 'Quem é, golpes, mecânicas, fases e fúria, passo a passo' }),
        K.btn('Entrada de cinema', () => { entradaDeCinema(t.id); }, { kind: 'small', id: 'cf-ent', title: 'A tela de todos escurece, o nome e o título aparecem grandes e toca o som. O token aparece para os jogadores.' })),
      ChefeMec.botoes(t, K),
      ChefeArena.painel(t, K),
      h('div', { class: 'row' }, K.btn('Avisar um golpe…', () => marcar(t, 2), { kind: 'small', id: 'cf-aviso', title: 'Clique no mapa: a área fica vermelha para todos até a próxima vez do chefe' }),
        K.btn('Golpe grande…', () => marcar(t, 4), { kind: 'small', id: 'cf-aviso4' }),
        K.btn('Próximo golpe', () => proximoGolpe(Store.get('tokens', t.id) || t), { kind: 'small', id: 'cf-golpe', title: 'Mostra o próximo golpe do roteiro: ' + g.de })),
      K.toggle('cf-off', !c.off, x => muda(t, { off: x ? undefined : 1 }, 'Barra do chefe'), 'Mostrar a barra grande'),
      K.toggle('cf-on', true, x => { if (!x) Store.tx('Não é mais chefe', () => Store.upd('tokens', t.id, { chefe: undefined })); }, 'É um chefe'));
  }

  /* (lote 419) O atalho do chefe (Shift+C): sobre um token, ele vira o chefe; no vazio, nasce o token do chefe ali (onde
     está o mouse, ou no meio da tela), grande, com 200 de Vida e escondido dos jogadores até a entrada de cinema. Fica
     selecionado e o "Montar o chefe" abre. Um passo de desfazer. */
  function criarRapido() {
    const sc = Store.scene(); if (!sc || !isGM()) return;
    const hit = App.mouse.inside ? Tools.hitTest(App.mouse, { tokensOnly: true, noProps: true }) : null;
    let t = hit ? Store.get('tokens', hit.id) : null;
    if (t && t.chefe) { selecionar(t); ChefeMec.editor(t); return; }
    if (t) Store.tx('Virou chefe', () => Store.upd('tokens', t.id, { chefe: { seg: 10 } }));
    else {
      const c = sc.cell;
      let px, py;
      if (App.mouse.inside) { px = App.mouse.x; py = App.mouse.y; } else { const [w, hh] = Render.size(); px = (w / 2 - App.view.x) / App.view.z; py = (hh / 2 - App.view.y) / App.view.z; }
      const [x, y] = snapTok(sc, px - c, py - c, 2, false);
      const n = sc.tokens.filter(k => k.chefe).length;
      t = newToken(sc, clamp(x, 0, (sc.cols - 2) * c), clamp(y, 0, (sc.rows - 2) * c), { name: n ? 'Chefe ' + (n + 1) : 'Chefe', size: 2, color: '#8f3d4a', owner: null, lado: 'Inimigo', hidden: true, barVis: 'bar', turns: 2 });
      t.bars = barDefaults().map((b, j) => (j === 0 ? Object.assign({}, b, { v: 200, m: 200, on: true }) : b));
      t.chefe = { seg: 10 };
      Store.tx('Novo chefe', () => Store.add('tokens', t));
    }
    const t2 = Store.get('tokens', t.id);
    selecionar(t2);
    UI.toast(hit ? `${tokName(t2)} virou chefe.` : 'Chefe criado (escondido dos jogadores até a entrada de cinema).', { action: 'Desfazer', run: Tools.undo, key: 'chefe-novo' });
    ChefeMec.editor(t2);
  }
  function selecionar(t) { try { setSel([{ c: 'tokens', id: t.id }]); Render.request(); } catch (e) { /* */ } }

  // a cada mudança: a barra, os avisos e (no mestre) as fases e a fúria
  let pend = 0;
  function tudo() { pend = 0; try { barra(); avisos(); vigiar(); } catch (e) { console.warn('chefe', e); } }
  const logo = () => { if (!pend) pend = setTimeout(tudo, 60); };
  Store.on('commit', logo); Store.on('scene', logo);
  setInterval(() => { try { barra(); avisos(); } catch (e) { /* */ } }, 1500);
  return { repinta: () => barra(true), entradaDeCinema, novoAviso, fala, golpesDe, golpeN, mortos, tirarBarra, fimDaLuta, criarRapido, quandoAcaba: e => { if (typeof ChefeMec !== 'undefined') ChefeMec.quandoAcaba(e); }, editor: t => ChefeMec.editor(t), secao, publico, limpo: chefeLimpo, barra, avisos, naFase, furia, marcar, mirando, cancelar, clique, proximoGolpe, chefes, _tudo: tudo };
})();
