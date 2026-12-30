/* ---------------------------------------------------------------
   10h5d. A REGIÃO DURANTE O JOGO (lote 489) — só no aparelho do mestre:
     · o minimapa pequeno, com os lugares, os grupos, os chefes e os jogadores (os jogadores não têm minimapa: veem o mapa);
     · em volta de cada jogador (a parte dele e as 8 vizinhas) os grupos viram tokens escondidos; longe de todos, saem do mapa
       e ficam guardados no plano, com a Vida que tinham;
     · o mapa se revela onde os jogadores passam (opção do plano);
     · o aviso de quem chegou num lugar, de grupo por perto, do chefe que já pode aparecer e da beira do mapa;
     · "Passou um tempo": o site sugere para onde cada grupo anda, e o mestre confirma.
   Tudo entra por Store.remoteIn: não ocupa o Desfazer do mestre.
   --------------------------------------------------------------- */
const RegiaoViva = (() => {
  let el = null, mini = true, prop = null, lemb = [], t0 = 0, desenhado = '', fundoCv = null, menu = false; const visto = new Map(), agora = new Set(), depois = new Set(), estava = new Set();
  const Q = RegiaoGen.Q, cena = () => { const sc = Store.scene(); return isGM() && sc && sc.plano && Array.isArray(sc.plano.ps) ? sc : null; };
  const poe = (sc, P, ops) => Store.remoteIn(sc.id, (ops || []).concat([{ t: 'scn', p: { plano: Object.assign({}, P) } }]));
  const copia = sc => JSON.parse(JSON.stringify(sc.plano));
  // quem são os jogadores no mapa: os tokens com dono; sem nenhum (o mestre testando), os que estão à vista e não são do plano
  function jogs(sc) { const l = sc.tokens.filter(t => !t.prop && !t.armd && t.owner); return l.length ? l : sc.tokens.filter(t => !t.prop && !t.armd && !t.hidden && !t.rg && !t.best && t.lado !== 'Inimigo' && !t.gera); }
  const onde = (sc, P, t) => { const c = sc.cell; return [t.x / c + (t.size || 1) / 2 - (P.ox || 0), t.y / c + (t.size || 1) / 2 - (P.oy || 0)]; };
  const parte = (P, x, y) => (x < 0 || y < 0 || x >= P.n * Q || y >= P.n * Q ? null : Math.floor(y / Q) * P.n + Math.floor(x / Q));
  const longe = (P, b, l) => { let m = 99; for (const a of l) if (a != null) m = Math.min(m, Math.max(Math.abs(a % P.n - b % P.n), Math.abs(((a / P.n) | 0) - ((b / P.n) | 0)))); return m; };
  const nm = p => p.no || RegiaoUI.info(p)[0];

  /* ---- os tokens do plano ---- */
  function fazTokens(sc, P, p, longeDe, onde2) {      // onde2: a caixa onde eles nascem (a emboscada, em volta de quem entrou)
    const c = sc.cell, qt = p.t === 'g' ? clamp(p.qt || 1, 1, 12) : 1, F = P.fo && Object.entries(P.fo).find(([k]) => { const l = P.ps.find(q => String(q.id) === k); return l && l.t === 'l' && l.b === p.b; }), X = (p.b % P.n) * Q + (P.ox || 0), Y = ((p.b / P.n) | 0) * Q + (P.oy || 0);
    const area = onde2 ? onde2 : F && (p.t !== 'g' || p.q === 'fica') ? { x: F[1][0] - F[1][2], y: F[1][1] - F[1][3], w: F[1][2] * 2, h: F[1][3] * 2 } : { x: X + 4 + (p.id * 7 % 9), y: Y + 4 + (p.id * 5 % 9), w: 13, h: 13 };
    const r = RegiaoGen.rng(P.seed + p.id * 77 + (P.tempo || 0)), n = (p.gd && p.gd.length) || qt; let pts = Povoar.lugaresLivres(sc, n, longeDe, [area], r); if (pts.length < n) pts = pts.concat(Povoar.lugaresLivres(sc, n - pts.length, null, [{ x: X + 1, y: Y + 1, w: Q - 2, h: Q - 2 }], r));
    return pts.map(([i, j], k) => {
      const x = clamp(i, 0, sc.cols - 2) * c, y = clamp(j, 0, sc.rows - 2) * c; if (p.gd && p.gd[k]) return Object.assign(JSON.parse(JSON.stringify(p.gd[k])), { x, y, hidden: true });
      let t = null; if (p.best) try { t = Fichas.novoTokenBest(sc, p.best, x, y, { hidden: true }); } catch (e) { t = null; }
      if (p.t === 'x') { const pr = (RegiaoUI.COISA[p.k] || [])[2]; if (pr && Props.P[pr]) t = Props.novo(sc, pr, x, y, 0, true); else t = newToken(sc, x, y, { name: nm(p), hidden: true, color: { npc: '#4a6a8f', mercador: '#4a6a8f', animal: '#7a5a3a', pista: '#8a6a2a', perigo: '#a8402f', surp: '#6d4f9c' }[p.k] || '#6d4f9c' }); }
      else if (!t) { t = newToken(sc, x, y, { name: nm(p), hidden: true, res: TC.ferimentos.limpo(TC.ferimentos.sugere(nm(p))), color: p.t === 'c' ? '#8f3d4a' : p.pe > 0 || p.k === 'meu' ? '#8f3d4a' : '#3f6f86' }); t.bars = barDefaults().map((b, i) => (i ? b : Object.assign({}, b, { v: p.t === 'c' ? p.vida || 250 : [20, 40, 80][p.pe] || 20, m: p.t === 'c' ? p.vida || 250 : [20, 40, 80][p.pe] || 20, on: true }))); }
      if (p.t === 'c') { t.size = Math.max(2, t.size || 1); t.barVis = 'bar'; t.turns = 2; t.lado = 'Inimigo'; t.chefe = t.chefe || { seg: 10 }; } else if (p.t === 'g' && (p.pe > 0 || (RegiaoUI.GRU[p.k] || [])[2] > 0)) t.lado = 'Inimigo'; if (p.t === 'g' && (RegiaoUI.GRU[p.k] || [])[4] && !p.best) t.size = RegiaoUI.GRU[p.k][4];
      t.id = 'rg' + String(sc.id).slice(-5) + '-' + p.id + '-' + k; t.rg = p.id; t.hidden = true; t.name = (n > 1 ? nm(p).slice(0, 52) + ' ' + (k + 1) : nm(p)).slice(0, 60); if (p.se && !t.notes) t.notes = p.se; return t;
    });
  }
  // o chefe só entra quando a condição dele vale
  function chefePode(P, p, partes) { return p.ok ? false : p.solto || (p.g === 'chegar' ? partes.includes(p.b) : p.g === 'lugar' ? (P.vi || []).includes(p.gv) : p.g === 'tempo' ? (P.tempo || 0) >= (p.gv || 1) : false); }

  /* ---- o vigia ---- */
  let vez = 0, dentro = false; const logo = () => { clearTimeout(vez); vez = setTimeout(vigia, 220); };
  function vigia() {
    const sc = cena(); if (!sc) { fecha(); return; } if (dentro || (Store.inTx && Store.inTx())) return logo(); dentro = true;
    try {
      const P = copia(sc), js = jogs(sc), pos = js.map(t => onde(sc, P, t)), partes = [...new Set(pos.map(([x, y]) => parte(P, x, y)).filter(b => b != null))], ops = []; let mudou = false;
      // 1. o que se revela
      if (P.nevoa && js.length) {
        const G = 11, R = 14, rv = sc.rv && sc.rv.p ? sc.rv.p.slice() : [], ja = new Set(); for (let i = 0; i < rv.length; i += 2) ja.add(rv[i] + ',' + rv[i + 1]); const n0 = rv.length;
        js.forEach((t, i) => { const a = visto.get(sc.id + t.id) || pos[i], b = pos[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = d > 60 ? 0 : Math.ceil(d / 6); for (let u = 0; u <= n; u++) { const x = n ? a[0] + (b[0] - a[0]) * u / n : b[0], y = n ? a[1] + (b[1] - a[1]) * u / n : b[1], X = Math.round(x / G) * G + (P.ox || 0), Y = Math.round(y / G) * G + (P.oy || 0); if (!ja.has(X + ',' + Y)) { ja.add(X + ',' + Y); rv.push(X, Y); } } });
        if (rv.length !== n0) ops.push({ t: 'scn', p: { rv: { s: R * 2, p: rv } } });
      }
      js.forEach((t, i) => visto.set(sc.id + t.id, pos[i]));
      // 2. os lugares alcançados
      P.vi = P.vi || []; for (const p of P.ps) if (p.t === 'l' && !P.vi.includes(p.id)) { const F = P.fo && P.fo[p.id], perto = F ? pos.some(([x, y]) => Math.abs(x + (P.ox || 0) - F[0]) < F[2] + 5 && Math.abs(y + (P.oy || 0) - F[1]) < F[3] + 5) : partes.includes(p.b); if (perto) { P.vi.push(p.id); agora.add('l' + p.id); mudou = true; } }
      // 3. quem entra e quem sai do mapa
      const l0 = js[0] ? [js[0].x / sc.cell, js[0].y / sc.cell] : null, falso = Object.assign({}, sc, { tokens: sc.tokens.slice() });
      for (const p of P.ps) { if (p.t === 'l' || p.t === 'e' || p.ok) continue; const meus = sc.tokens.filter(t => t.rg === p.id), d = longe(P, p.b, partes);
        if (!p.on) { if (d <= 1 && (p.t !== 'c' || chefePode(P, p, partes)) && !meus.length) { const ts = fazTokens(falso, P, p, l0); if (ts.length) { for (const t of ts) { ops.push({ t: 'add', c: 'tokens', v: t }); falso.tokens.push(t); } p.on = 1; delete p.gd; mudou = true; if (p.t === 'c') agora.add('c' + p.id); } } }
        else if (!meus.length) { p.ok = 1; delete p.on; mudou = true; }                              // acabou (morreram, ou o mestre apagou)
        else if (d > 2 && meus.every(t => t.hidden)) { p.gd = meus.map(t => JSON.parse(JSON.stringify(t))); delete p.on; delete p.solto; for (const t of meus) ops.push({ t: 'del', c: 'tokens', id: t.id }); mudou = true; }
      }
      // (lote 492) os efeitos presos a uma parte: alguém acabou de entrar nela?
      for (const p of P.ps) if (p.t === 'e') { const k = 'e' + p.id, la = pos.map(([x, y]) => parte(P, x, y) === p.b), dentroDela = la.length && (p.qm === 'todos' ? la.every(Boolean) : la.some(Boolean)); if (!dentroDela) { estava.delete(k); agora.delete(k); } else if (!estava.has(k)) { estava.add(k); if (!p.nq && !p.ja && !p.at) agora.add(k); } }
      tuneis(sc, P, js);
      for (const p of P.ps) if (p.t !== 'l' && p.t !== 'e' && p.on && partes.includes(p.b) && !agora.has('g' + p.id) && !depois.has('g' + p.id)) agora.add('g' + p.id);
      if (mudou) poe(sc, P, ops); else if (ops.length) Store.remoteIn(sc.id, ops);
      beira(sc, P, js);
    } catch (e) { console.error('a região', e); } finally { dentro = false; }
    pintar();
  }
  // (lote 492) a boca do túnel: quem para nela, o mestre pode levar para a outra
  let noTunel = null; const tunelNao = new Set();
  function tuneis(sc, P, js) { noTunel = null; for (const t of js) { const [x, y] = onde(sc, P, t); for (const [k, par] of (P.tn || []).entries()) for (const z of [0, 1]) { const q = k + ':' + z + ':' + t.id; if (Math.hypot(par[z][0] - x, par[z][1] - y) < 1.8) { if (!tunelNao.has(q) && !noTunel) noTunel = { id: t.id, q, para: par[1 - z] }; } else tunelNao.delete(q); } } }
  function peloTunel() { const sc = cena(), n = noTunel; if (!sc || !n) return; const t = sc.tokens.find(q => q.id === n.id), P = sc.plano, c = sc.cell; noTunel = null; if (!t) return; const [k, z] = n.q.split(':'); tunelNao.add(k + ':' + (1 - z) + ':' + n.id); Store.tx('Pelo túnel', () => Store.upd('tokens', t.id, { x: clamp((n.para[0] + (P.ox || 0)) * c - (t.size || 1) * c / 2, 0, (sc.cols - 1) * c), y: clamp((n.para[1] + (P.oy || 0)) * c + c * 0.4, 0, (sc.rows - 1) * c) })); visto.delete(sc.id + t.id); logo(); }
  function ativa(id) { const sc = cena(); if (!sc) return; const P = copia(sc), p = P.ps.find(q => q.id === id); if (!p || p.t !== 'e') return; agora.delete('e' + id); try { RegiaoEfeitos.liga(sc, P, p, jogs(sc)); } catch (e) { console.error(e); UI.toast('Esse efeito não funcionou aqui.'); } if (p.at && p.du) p.ate = (P.tempo || 0) + p.du; poe(Store.scene(), P); pintar(1); }
  function desativa(id) { const sc = cena(); if (!sc) return; const P = copia(sc), p = P.ps.find(q => q.id === id); if (!p) return; RegiaoEfeitos.desliga(sc, p); delete p.ate; poe(Store.scene(), P); pintar(1); }
  function nunca(id) { const sc = cena(); if (!sc) return; const P = copia(sc), p = P.ps.find(q => q.id === id); if (!p) return; p.nq = 1; agora.delete('e' + id); poe(sc, P); pintar(1); }
  // perto da borda da cena: perguntar ao mestre se o mapa continua
  let naBeira = null; const naoQuis = new Set();
  function beira(sc, P, js) { naBeira = null; const c = sc.cell; for (const t of js) { const x = t.x / c, y = t.y / c, s = t.size || 1, l = x < 3 ? 'o' : x + s > sc.cols - 3 ? 'l' : y < 3 ? 'n' : y + s > sc.rows - 3 ? 's' : null; if (l) { const k = sc.id + l + sc.cols + 'x' + sc.rows; if (!naoQuis.has(k)) { naBeira = { l, k, t: tokName(t) }; return; } } } }
  const LADO = { n: 'norte', s: 'sul', l: 'leste', o: 'oeste' };
  async function continua(l) {
    const sc = cena(); if (!sc) return; naBeira = null; UI.toast('Fazendo o mapa continuar…', { key: 'regiao' }); await new Promise(r => setTimeout(r, 60)); await Pacotes.ger();
    const r = await Gerador.continuar(sc, l, { tam: 'g', conteudo: 'surpresa' }); if (!r) { UI.toast('O mapa já está no maior tamanho desse lado (400 quadrados).', { key: 'regiao' }); return; }
    visto.clear(); fundoCv = null; Vision.invalidate(); UI.toast(`O mapa continuou para o ${LADO[l]}.`, { key: 'regiao', action: 'Desfazer', run: () => { Gerador.desfazerContinuar(sc); visto.clear(); fundoCv = null; Vision.invalidate(); UI.refresh(); logo(); } }); UI.refresh(); logo();
  }

  /* ---- passou um tempo ---- */
  const viz = (P, b) => { const x = b % P.n, y = (b / P.n) | 0; return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, c]) => [x + a, y + c]).filter(([a, c]) => a >= 0 && c >= 0 && a < P.n && c < P.n).map(([a, c]) => c * P.n + a); };
  const dd = (P, a, b) => Math.abs(a % P.n - b % P.n) + Math.abs(((a / P.n) | 0) - ((b / P.n) | 0)), rumo = (P, a, b) => (b % P.n > a % P.n ? 'leste' : b % P.n < a % P.n ? 'oeste' : b > a ? 'sul' : 'norte');
  function passou() {
    const sc = cena(); if (!sc) return; const P = copia(sc); P.tempo = (P.tempo || 0) + 1; const js = jogs(sc).map(t => parte(P, ...onde(sc, P, t))).filter(b => b != null), perto = (b, f) => { const l = js.slice().sort((x, y) => dd(P, b, x) - dd(P, b, y)); return l.length ? l[0] : null; }; prop = [];
    for (const p of P.ps) { if (p.t !== 'g' || p.ok || p.q === 'fica' || sc.tokens.some(t => t.rg === p.id && !t.hidden)) continue; const v = viz(P, p.b).sort(() => Math.random() - 0.5), j = perto(p.b); let al = null, pq = '';
      if (p.q === 'caca' && j != null) { if (p.b === j) continue; al = v.sort((a, b) => dd(P, a, j) - dd(P, b, j))[0]; pq = 'seguem o rastro do grupo'; } else if (p.q === 'foge' && j != null) { al = v.sort((a, b) => dd(P, b, j) - dd(P, a, j))[0]; pq = 'querem distância'; }
      else if (p.q === 'busca') { const L = P.ps.filter(q => q.t === 'l' && !(p.fui || []).includes(q.id)).sort((a, b) => dd(P, a.b, p.b) - dd(P, b.b, p.b)); let d = L[0]; if (d && d.b === p.b) { p.fui = (p.fui || []).concat(d.id).slice(-8); d = L[1]; } if (!d) { delete p.fui; continue; } al = v.sort((a, b) => dd(P, a, d.b) - dd(P, b, d.b))[0]; pq = 'indo para ' + nm(d); } else { al = v[0]; pq = 'rondando'; }
      if (al != null) prop.push({ id: p.id, no: nm(p), ic: RegiaoUI.info(p)[1], de: p.b, al, pq, r: rumo(P, p.b, al), ok: true }); }
    lemb = P.ac.filter(a => { const m = /(\d+)\s*tempos?/.exec(a[0]); return m && +m[1] === P.tempo; }).map(a => a[1]); if (!P.sP && sc.tone !== 'breu' && !(sc.px && sc.px.sub)) { const de = Math.round(Sol.tempo(sc)) || 4, para = de % 10 + 1, muda = Sol.horaDo(para) !== Sol.horaDo(de); prop.unshift({ sol: para, no: muda ? 'A hora muda' : Sol.horaDo(para) === 'noite' ? 'A lua anda' : 'O sol anda', ic: Sol.horaDo(para) === 'noite' ? '🌙' : '🌕', tx: muda ? { amanhecer: 'Amanhece', dia: 'Já é dia', entardecer: 'Começa a entardecer', noite: 'Anoitece' }[Sol.horaDo(para)] : para + 'º tempo do dia', ok: true }); }      // (lote 490)
    const acaba = P.ps.filter(p => p.t === 'e' && p.at && p.ate && P.tempo >= p.ate); for (const p of acaba) { RegiaoEfeitos.desliga(sc, p); delete p.ate; } if (acaba.length) lemb.push(acaba.map(nm).join(', ') + (acaba.length === 1 ? ' acabou' : ' acabaram'));
    poe(Store.scene(), P); if (P.ps.some(p => p.t === 'c' && !p.ok && p.g === 'tempo' && p.gv === P.tempo)) lemb.push(P.ps.filter(p => p.t === 'c' && p.g === 'tempo' && p.gv === P.tempo).map(nm).join(', ') + ' já pode aparecer'); pintar();
  }
  function confirma() { const sc = cena(); if (!sc) return; const P = copia(sc), ops = []; for (const m of prop || []) { if (m.sol) { if (m.ok) ops.push({ t: 'scn', p: Sol.vaiPara(m.sol) }); continue; } const p = P.ps.find(q => q.id === m.id); if (!m.ok || !p) continue; const meus = sc.tokens.filter(t => t.rg === p.id); if (meus.length) { p.gd = meus.map(t => JSON.parse(JSON.stringify(t))); for (const t of meus) ops.push({ t: 'del', c: 'tokens', id: t.id }); delete p.on; } p.b = m.al; agora.delete('g' + p.id); depois.delete('g' + p.id); } prop = null; lemb = []; poe(sc, P, ops); logo(); }
  function mostra(id) { const sc = cena(); if (!sc) return; const l = sc.tokens.filter(t => t.rg === id && t.hidden); if (l.length) Store.tx('Mostrar aos jogadores', () => { for (const t of l) Store.upd('tokens', t.id, { hidden: false }); }); depois.add('g' + id); agora.delete('g' + id); agora.delete('c' + id); pintar(); }
  function solta(id) { const sc = cena(); if (!sc) return; const P = copia(sc), p = P.ps.find(q => q.id === id); if (!p) return; const js = jogs(sc).map(t => parte(P, ...onde(sc, P, t))).filter(b => b != null); p.solto = 1; if (js.length && longe(P, p.b, js) > 1) p.b = js[0]; poe(sc, P); logo(); UI.toast(`${nm(p)} entrou no mapa, escondido.`); }

  /* ---- o painel pequeno ---- */
  const bt = (t, fn, c, a) => h('button', Object.assign({ type: 'button', class: 'rgv-b ' + (c || ''), onclick: fn }, a), t);
  function avisos(sc, P) {
    const out = []; if (prop) return [h('div', { class: 'rgv-av', id: 'rgv-anda' }, h('b', { class: 'rgv-t' }, 'Quem anda agora?'), lemb.map(x => h('p', { class: 'rgv-lb' }, 'Lembrete: ' + x + '.')), prop.length ? prop.map(m => h('div', { class: 'rgv-l' }, h('span', { class: 'rgp-ic' }, m.ic), h('div', {}, h('b', {}, m.no), h('small', {}, m.tx || `Para o ${m.r}: ${m.pq}`), h('div', { class: 'rgv-s' }, bt('Anda', () => { m.ok = true; pintar(1); }, m.ok ? 'on' : ''), bt('Fica', () => { m.ok = false; pintar(1); }, m.ok ? '' : 'on'))))) : h('p', {}, 'Nenhum grupo quer andar.'), bt('Confirmar', confirma, 'p', { id: 'rgv-ok' }))];
    if (noTunel) { const t = sc.tokens.find(q => q.id === noTunel.id); if (t) out.push(h('div', { class: 'rgv-av', id: 'rgv-tunel' }, h('b', { class: 'rgv-t' }, 'Boca do túnel'), h('p', {}, `${tokName(t)} está na entrada. Levar para o outro lado?`), h('div', { class: 'rgv-s' }, bt('Levar', peloTunel, 'p', { id: 'rgv-levar' }), bt('Não', () => { tunelNao.add(noTunel.q); noTunel = null; pintar(1); })))); }
    if (naBeira) out.push(h('div', { class: 'rgv-av', id: 'rgv-beira' }, h('b', { class: 'rgv-t' }, 'Fim do mapa'), h('p', {}, `${naBeira.t} chegou na beira, ao ${LADO[naBeira.l]}. O mapa continua?`), h('div', { class: 'rgv-s' }, bt('Continuar', () => continua(naBeira.l), 'p', { id: 'rgv-cont' }), bt('Escolher como…', () => { const l = naBeira.l; naBeira = null; Pacotes.ger(() => { ContinuarUI.st.lado = l; ContinuarUI.abrir(); }); }), bt('Não', () => { naoQuis.add(naBeira.k); naBeira = null; pintar(1); }))));
    for (const k of [...agora].sort((a, b) => 'eclg'.indexOf(a[0]) - 'eclg'.indexOf(b[0]))) { const p = P.ps.find(q => q.id === +k.slice(1)); if (!p || p.ok) { agora.delete(k); continue; }
      if (k[0] === 'e') { out.push(h('div', { class: 'rgv-av', id: 'rgv-efeito' }, h('b', { class: 'rgv-t' }, h('span', { class: 'rgp-ic' }, RegiaoUI.info(p)[1]), nm(p)), h('p', {}, (p.qm === 'todos' ? 'O grupo todo entrou' : 'Entraram') + ' nesta parte. Ativar o efeito ' + (p.al === 'cena' ? 'na cena inteira' : 'aqui') + '?'), p.se ? h('p', {}, h('i', {}, 'Só você: '), p.se) : null, h('div', { class: 'rgv-s' }, bt('Ativar', () => ativa(p.id), 'p', { id: 'rgv-ativa' }), bt('Agora não', () => { agora.delete(k); pintar(1); }, '', { id: 'rgv-agoranao' }), bt('Nunca', () => nunca(p.id), '', { id: 'rgv-nunca' })))); continue; } const fim = () => { agora.delete(k); if (k[0] === 'g') depois.add(k); pintar(1); }; if (k[0] === 'g' && agora.has('c' + p.id)) continue; if (k[0] !== 'l' && !sc.tokens.some(t => t.rg === p.id && t.hidden)) { agora.delete(k); continue; }
      out.push(h('div', { class: 'rgv-av' }, h('b', { class: 'rgv-t' }, h('span', { class: 'rgp-ic' }, RegiaoUI.info(p)[1]), k[0] === 'l' ? 'Chegaram: ' + nm(p) : k[0] === 'c' ? 'O chefe pode aparecer: ' + nm(p) : 'Por perto: ' + nm(p) + (p.t === 'g' && p.qt > 1 ? ` (${p.qt})` : '')), p.se ? h('p', {}, h('i', {}, 'Só você: '), p.se) : null, h('div', { class: 'rgv-s' }, k[0] !== 'l' ? bt('Mostrar aos jogadores', () => mostra(p.id), 'p') : null, k[0] !== 'l' ? bt('Ver', () => vai(sc, p.id)) : null, bt(k[0] === 'l' ? 'Certo' : 'Depois', fim)))); }
    if (out.length > 1) out[0].append(h('small', { class: 'rgv-mais' }, `Mais ${out.length - 1} ${out.length === 2 ? 'aviso' : 'avisos'} depois deste.`));      // (um de cada vez: a tela do mestre é pequena)
    return out.slice(0, 1);
  }
  const vai = (sc, id) => { const t = sc.tokens.find(q => q.rg === id); if (t) { Render.centerOn(t.x + sc.cell, t.y + sc.cell); Render.request(); } };
  function fecha() { if (el) { el.remove(); el = null; } desenhado = ''; }
  function pintar(forca) {
    const sc = cena(); if (!sc) return fecha(); const P = sc.plano, st = document.getElementById('stage'); if (!st) return; if (!el) { el = h('section', { class: 'rgv', id: 'regiaoViva', 'aria-label': 'A região' }); st.append(el); Solto.liga(el, 'mini', '.rgv-cab'); }
    const js = jogs(sc), sig = JSON.stringify([sc.id, P.tempo, P.ps.map(p => [p.id, p.b, p.on, p.ok, p.no, p.at ? 1 : 0, p.nq]), noTunel, js.map(t => [Math.round(t.x / 32), Math.round(t.y / 32)]), mini, menu, [...agora], prop, naBeira, P.vi, sc.cols, sc.rows, sc.rv && sc.rv.p.length]); if (!forca && sig === desenhado) return; desenhado = sig;
    const cv = h('canvas', { width: 220, height: 220 * sc.rows / sc.cols, id: 'rgv-cv', title: 'Clique para ir até lá', onclick: e => { const r = cv.getBoundingClientRect(); Render.centerOn((e.clientX - r.left) / r.width * sc.cols * sc.cell, (e.clientY - r.top) / r.height * sc.rows * sc.cell); Render.request(); } }), px = (x, y) => ({ left: x / sc.cols * 100 + '%', top: y / sc.rows * 100 + '%' }), c = {};
    const marcas = P.ps.filter(p => !p.ok && !(p.t === 'e' && (p.nq || p.ja) && !p.at)).map(p => { const F = p.t === 'l' && P.fo && P.fo[p.id], i = F ? 0 : (c[p.b] = (c[p.b] == null ? -1 : c[p.b]) + 1), x = F ? F[0] : (p.b % P.n + 0.22 + (i % 3) * 0.28) * Q + (P.ox || 0), y = F ? F[1] : (((p.b / P.n) | 0) + 0.78 - Math.floor(i / 3) * 0.3) * Q + (P.oy || 0); return h('button', { type: 'button', class: 'rgv-m ' + p.t + ((P.vi || []).includes(p.id) || p.on ? ' ja' : ''), style: px(x, y), title: nm(p) + (p.se ? ': ' + p.se : ''), 'aria-label': nm(p), onclick: () => RegiaoUI.abrir({ vivo: true, sel: p.id }) }, RegiaoUI.info(p)[1]); });
    const ligados = P.ps.filter(p => p.t === 'e' && p.at);
    el.replaceChildren(...avisos(sc, P), ...(ligados.length && !prop ? [h('div', { class: 'rgv-cx', id: 'rgv-ligados' }, h('b', {}, ligados.length === 1 ? 'Efeito ligado' : 'Efeitos ligados'), ligados.map(p => h('div', { class: 'rgv-lig' }, h('span', { class: 'rgp-ic' }, RegiaoUI.info(p)[1]), h('span', {}, nm(p)), bt('Desligar', () => desativa(p.id), 'q', { 'data-efe': p.id }))))] : []), h('div', { class: 'rgv-cx' }, h('div', { class: 'rgv-cab' }, h('b', {}, 'Só você vê'), h('small', {}, 'Tempo ' + (P.tempo || 0)), prop ? null : bt(mini ? 'Esconder' : 'Minimapa', () => { mini = !mini; pintar(1); }, 'q', { id: 'rgv-mini' }), Solto.botoes('mini')),
      mini && !prop ? [h('div', { class: 'rgv-q' }, cv, marcas, js.map(t => h('i', { class: 'rgv-j', style: px(t.x / sc.cell + 0.5, t.y / sc.cell + 0.5), title: tokName(t) }))), h('div', { class: 'rgv-s' }, bt('Passou um tempo', passou, 'p', { id: 'rgv-tempo', disabled: prop ? true : null }), bt('Plano…', () => { menu = !menu; pintar(1); }, menu ? 'on' : '', { id: 'rgv-plano' })),
        menu ? h('div', { class: 'rgv-menu' }, bt('Abrir o plano', () => { menu = false; RegiaoUI.abrir({ vivo: true }); }, '', { id: 'rgv-abrir' }), P.ps.filter(p => p.t === 'c' && !p.ok && !p.on).map(p => bt('Soltar o chefe: ' + nm(p), () => { menu = false; solta(p.id); })), P.nevoa ? bt('Mostrar o mapa todo aos jogadores', () => { menu = false; const Z = copia(sc); Z.nevoa = false; poe(sc, Z, [{ t: 'scn', p: { fog: Object.assign({}, sc.fog, { manual: false }) } }]); Vision.invalidate(); logo(); }) : bt('Voltar a revelar aos poucos', () => { menu = false; const Z = copia(sc); Z.nevoa = true; poe(sc, Z, [{ t: 'scn', p: { fog: Object.assign({}, sc.fog, { manual: true }) } }].concat(sc.fogOps.some(o => o.k === 'all') ? [] : [{ t: 'add', c: 'fogOps', v: { id: uid('fg'), m: 'h', k: 'all' }, i: 0 }])); Vision.invalidate(); logo(); })) : null] : null));
    if (mini && !prop) { const g = cv.getContext('2d'); g.imageSmoothingEnabled = true; try { const im = PixelMapa.canvasDe(sc); if (im) { if (!fundoCv || fundoCv.im !== im) { const f = document.createElement('canvas'); f.width = cv.width; f.height = cv.height; const k = f.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(im, 0, 0, f.width, f.height); fundoCv = { im, f }; } g.drawImage(fundoCv.f, 0, 0); } } catch (e) { /* sem o fundo */ }
      if (P.nevoa) { const rv = (sc.rv && sc.rv.p) || []; const k = cv.width / sc.cols, f = document.createElement('canvas'); f.width = cv.width; f.height = cv.height; const z = f.getContext('2d'); z.fillStyle = 'rgba(8,10,16,.5)'; z.fillRect(0, 0, f.width, f.height); z.globalCompositeOperation = 'destination-out'; z.fillStyle = '#000'; for (let i = 0; i < rv.length; i += 2) { z.beginPath(); z.arc(rv[i] * k, rv[i + 1] * k, 14 * k, 0, TAU); z.fill(); } g.drawImage(f, 0, 0); } }
    Solto.poe(el, 'mini');
  }
  function comeca(nova) { visto.clear(); agora.clear(); depois.clear(); prop = null; naBeira = null; mini = true; fundoCv = null; desenhado = ''; const sc = cena(); if (sc && nova) { const [x, y] = RegiaoGen.centro(sc.plano, sc.plano.ini || 0); setTimeout(() => { App.view.z = 0.6; Render.centerOn((x + (sc.plano.ox || 0)) * sc.cell, (y + (sc.plano.oy || 0)) * sc.cell); Render.request(); }, 60); UI.toast('A região está pronta. Ponha os tokens dos jogadores na chegada.'); } logo(); }
  Store.on('commit', e => { if (e && e.sceneId === Store.S.current && isGM() && Store.scene() && Store.scene().plano) logo(); }); Store.on('scene', () => { estava.clear(); comeca(false); });
  // o plano que chega de fora (outro aparelho, um arquivo): só o que se entende
  function limpa(P) { if (!P || typeof P !== 'object' || P.v !== 1 || !Array.isArray(P.ps) || !(P.n >= 1 && P.n <= 12)) return undefined; P.li = Array.isArray(P.li) ? P.li : []; P.ac = Array.isArray(P.ac) ? P.ac.filter(a => Array.isArray(a) && a.length === 2) : []; P.ps = P.ps.filter(p => p && typeof p === 'object' && Number.isInteger(p.id) && p.b >= 0 && p.b < P.n * P.n).slice(0, 200); return P; }
  return { fazTokens, ativa, desativa, comeca, logo, vigia, passou, confirma, solta, mostra, limpa, pintar, continua, _st: () => ({ prop, naBeira, agora: [...agora], lemb }) };
})();
