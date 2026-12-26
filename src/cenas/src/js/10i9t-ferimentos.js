/* ---------------------------------------------------------------
   10i9t. O TOKEN QUE SE FERE (lote 491). A Vida cai, a imagem mostra: inteiro, arranhado, ferido, muito ferido.
   · O desenho mora em TC.ferimentos (a ficha usa o mesmo na prévia). Aqui: em que estado o token está, quem vê, e as escolhas do mestre.
   · t.res     o tipo de sangue ou ferimento (sem campo: sangue). t.resF: veio da ficha (a ficha é quem manda).
   · t.fso     o mestre escondeu o ferimento dos jogadores (o chefe que finge estar inteiro).
   · t.fe      1 a 3: só na cópia que vai para os jogadores (eles recebem o estado, nunca a Vida).
   · sc.fer    { p: [75, 50, 25], off }: abaixo de quanto da Vida cada estado começa.
   --------------------------------------------------------------- */
const Ferimentos = (() => {
  const F = TC.ferimentos, PADRAO = [75, 50, 25];
  const limites = sc => (sc && sc.fer && Array.isArray(sc.fer.p) ? sc.fer.p : PADRAO), ligado = sc => !(sc && sc.fer && sc.fer.off);
  function limpa(v) {
    if (!v || typeof v !== 'object') return null; const o = {}, p = Array.isArray(v.p) && v.p.length === 3 ? v.p.map(x => Math.max(0, Math.min(100, Math.round(Number(x) || 0)))) : null;
    if (p) { p[1] = Math.min(p[0], p[1]); p[2] = Math.min(p[1], p[2]); if (p.join() !== PADRAO.join()) o.p = p; } if (v.off) o.off = 1; return Object.keys(o).length ? o : null;
  }
  const barra = t => (t.bars || []).find(b => b.on !== false && b.m > 0 && (ehVida(b) || VIDA_NOMES.test(String(b.n || '').trim())));
  // o estado pela Vida (0 a 3), sem olhar quem vê
  function daVida(t, sc) { if (!t || t.prop || !ligado(sc) || Marcas.resDe(t) === 'nada') return 0; const b = barra(t); if (!b) return 0; const v = 100 * b.v / b.m, p = limites(sc); return v < p[2] || b.v <= 0 ? 3 : v < p[1] ? 2 : v < p[0] ? 1 : 0; }
  const publico = (t, sc) => (t.fso ? 0 : daVida(t, sc));
  const estado = (t, sc) => (isGM() ? daVida(t, sc) : t.fe | 0);
  let pede = 0;
  function noToken(c, t, sc, cx, cy, r, px) {
    const e = estado(t, sc); if (!e) return; const n = Math.max(24, Math.min(144, Math.round(48 * (t.size || 1)))), sd = hashStr(String(t.id)) & 15, a = F.arte(Marcas.resDe(t), e, n, sd); if (!a) return;
    const x0 = cx - r, y0 = cy - r, p = 2 * r / n, tela = 2 * r / px, sm = c.imageSmoothingEnabled, ga = c.globalAlpha; if (t.fso) c.globalAlpha = ga * 0.45;
    c.imageSmoothingEnabled = tela < n * 0.9; c.drawImage(a.cv, x0, y0, 2 * r, 2 * r); c.imageSmoothingEnabled = sm;
    if (a.viv && tela > 30 && Render.motion() && !t.conds.includes('morto')) {
      const g0 = c.globalAlpha; F.mexe(a, e, performance.now() / 1000, sd, (x, y, cor, al, w) => { c.globalAlpha = g0 * al; c.fillStyle = cor; c.fillRect(x0 + Math.round(x) * p, y0 + Math.round(y) * p, p * w, p * w); });
      if (!pede) pede = setTimeout(() => { pede = 0; if (!document.hidden) Render.request(); }, 140);      // (7 quadros por segundo bastam)
    }
    c.globalAlpha = ga;
  }
  /* ---------------- as escolhas ---------------- */
  // o <select>: os tipos prontos primeiro, depois todos os sangues e ferimentos. dá a chave do resíduo
  function escolha(id, v, ao, op) {
    const s = h('select', { class: 'in', id, disabled: !!(op && op.preso), 'aria-label': 'Tipo de sangue ou ferimento', onchange: e => { const x = e.target.value; ao(x.startsWith('p:') ? F.PRONTOS.find(q => q[0] === x.slice(2))[2] : x, x); } },
      op && op.prontos ? h('optgroup', { label: 'Tipos prontos' }, F.PRONTOS.map(([k, n]) => h('option', { value: 'p:' + k, text: n }))) : null,
      h('optgroup', { label: 'Sangue ou ferimento' }, F.LISTA.map(([k, n]) => h('option', { value: k, text: n }))));
    s.value = (op && op.pronto && F.PRONTOS.some(q => q[0] === op.pronto) ? 'p:' + op.pronto : null) || (F.ok(v) ? v : 'sangue'); return s;
  }
  const imgDe = t => { const a = t.img && Store.S.assets && Store.S.assets[t.img]; return (a && (a.url || a.src)) || null; };
  const diz = k => { const x = F.de(k); return k === 'nada' ? 'Não deixa marca e não aparece ferido.' : `No chão: ${x[2]}. No token: ${x[3]}.`; };
  function mostra(k, t, lado) { const d = h('div', { class: 'fer-mostra' }, h('p', { class: 'note', text: diz(k) })); if (k !== 'nada') d.appendChild(F.previa(k, t ? imgDe(t) : null, t && t.color, lado || 52)); return d; }
  // no painel do token
  function campo(t, U) {
    const k = Marcas.resDe(t), preso = !!(t.char && t.resF);
    return h('div', { class: 'fer-campo' }, UI.kit.field('Tipo de sangue ou ferimento', escolha('tk-res', k, v => U({ res: F.limpo(v) }, 'Tipo de sangue ou ferimento'), { prontos: true, preso }), 'stack'),
      preso ? h('p', { class: 'note', text: 'Vem da ficha: troque em Atributos, Quem é.' }) : null, mostra(k, t),
      isGM() ? UI.kit.toggle('tk-fso', !!t.fso, v => U({ fso: v ? 1 : undefined }, 'Esconder o ferimento'), 'Esconder o ferimento dos jogadores (ele parece inteiro)') : null);
  }
  // na janela Token novo: a escolha acompanha o nome até alguém mexer nela
  function campoNovo(nomeEl) {
    let k = F.sugere(nomeEl.value) || 'sangue', mexeu = false; const pv = h('div', {}, mostra(k, null, 44)), pinta = () => pv.replaceChildren(mostra(k, null, 44));
    const s = escolha('nt-res', k, v => { k = v; mexeu = true; pinta(); }, { prontos: true, pronto: k === 'sangue' ? 'pessoa' : '' });
    nomeEl.addEventListener('input', () => { if (mexeu) return; const q = F.sugere(nomeEl.value) || 'sangue'; if (q !== k) { k = q; s.value = q === 'sangue' ? 'p:pessoa' : q; pinta(); } });
    return { el: h('div', { class: 'fer-campo' }, UI.kit.field('Do que ele é feito? (sangue e ferimentos)', s, 'stack'), pv), poe: t => { const v = F.limpo(k); if (v) t.res = v; else delete t.res; } };
  }
  // na aba Cena, só do mestre
  function daCena(sc, S) {
    const p = limites(sc), grava = (i, el) => { const q = p.slice(); q[i] = Math.max(0, Math.min(100, Math.round(Number(el.value) || 0))); for (let k = i - 1; k >= 0; k--) q[k] = Math.max(q[k], q[k + 1]); for (let k = i + 1; k < 3; k++) q[k] = Math.min(q[k], q[k - 1]); S({ fer: limpa(Object.assign({}, sc.fer, { p: q })) || undefined }, 'Quando o token aparece ferido'); };
    return h('div', { class: 'fer-cena' }, UI.kit.toggle('sc-fer', ligado(sc), v => S({ fer: limpa(Object.assign({}, sc.fer, { off: v ? 0 : 1 })) || undefined }, 'Ferimentos no token'), 'O token aparece ferido quando a Vida cai'),
      ligado(sc) ? UI.kit.field('Abaixo de quanto da Vida?', h('div', { class: 'row fer-lim' }, ['Arranhado', 'Ferido', 'Muito ferido'].map((n, i) => h('label', { class: 'fer-l' }, h('span', { text: n }), h('input', { type: 'number', class: 'in num', id: 'sc-fer-' + i, min: 0, max: 100, step: 5, value: p[i], 'aria-label': n + ': abaixo de quantos % da Vida', onchange: e => grava(i, e.target) }), h('span', { text: '%' }))),
        UI.kit.btn('Usar em todas as cenas', () => { let n = 0; for (const id of Store.S.order) { const s2 = Store.S.scenes[id]; if (!s2 || id === sc.id) continue; const v = limpa(sc.fer); if (v) s2.fer = v; else delete s2.fer; try { Persist.scene(id); } catch (e) { /* segue */ } n++; } UI.toast(`Ferimentos iguais em ${n + 1} ${n ? 'cenas' : 'cena'}.`); }, { kind: 'small', id: 'sc-fer-todas' })), 'stack') : null);
  }
  return { limites, ligado, limpa, daVida, publico, estado, noToken, campo, campoNovo, daCena, escolha, F };
})();
