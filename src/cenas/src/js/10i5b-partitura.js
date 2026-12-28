/* (lote 505) A PARTITURA DO BARDO — as notas que ele tocou, em ordem, no pé da tela.
   Quem tem a classe Bardo (lote 517: jogador ou NPC) ou um instrumento com notas (it.inst na ficha) vê a tira: as casas das notas, os botões das cores do instrumento
   que está na mão, e as músicas (as habilidades com notas), que acendem quando a partitura bate. A mesa vê as notas em
   cima do token (t.nt). As contas são de TC.musica; o que foi tocado fica na ficha (estado.nt) até o fim da luta. */
const Partitura = (() => {
  const Mu = () => window.TC && window.TC.musica;
  const TOM = { b: 523.25, z: 392, a: 587.33, v: 329.63, r: 440, g: 659.25, c: 261.63, x: 783.99 };
  let el = null, dando = null, aberta = null, modo = null, ass = '', esperando = null;      // modo: 'troca' (escolhendo a nota que muda) ou o lugar dela
  const falas = new Map();
  let ac = null;
  function som(k) {
    try { const S = window.TinySom || (window.top && window.top.TinySom), p = S && S.pref ? S.pref() : null; if (!p || !p.on || !TOM[k]) return;
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const t = ac.currentTime;
      for (const [m, v, d] of [[1, 0.5, 0.7], [2, 0.16, 0.4]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = TOM[k] * m; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * p.vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + 0.05); }
    } catch (e) { /* sem som */ }
  }
  // a mesa lê o que foi tocado: as notas seguidas viram uma linha só
  function falar(t, titulo) { try { const T = window.TC && window.TC.ponte; if (T && T.estado && T.estado.mesa && typeof T.publicar === 'function') T.publicar('cena', { kind: 'uso', titulo: String(titulo).slice(0, 120), resumo: '', total: null, char: t.char || null, oculto: !!(t.hidden || t.showName === false), dd: [] }); } catch (e) { /* sem a mesa */ } }
  function tocou(t, inst, k, acao, ef) {
    const f = falas.get(t.id) || { l: [], ac: 0, ef: [] }; f.l.push(k); if (acao) f.ac++; if (ef) f.ef.push(Mu().nome(k).toLowerCase() + ': ' + ef);
    clearTimeout(f.h); f.h = setTimeout(() => { falas.delete(t.id); falar(t, `${tokName(t)} tocou ${Mu().texto(f.l)} (${inst})${f.ac ? ` · ${f.ac} ${f.ac > 1 ? 'ações' : 'ação'}` : ''}.`); f.ef.forEach(x => falar(t, `${tokName(t)} · nota ${x}.`)); }, 1500); falas.set(t.id, f);
  }
  const musicas = char => { try { return (Fichas.habilidades(char) || []).filter(h => h.nt && h.tipo !== 'Passivo'); } catch (e) { return []; } };
  const ctx = () => PainelBarras.ctxRec();
  const tem = t => { if (!t || !t.char || !Fichas.musica) return null; const m = Fichas.musica(t.char, ctx()); return m && m.pode && ((Fichas.ehBardo && Fichas.ehBardo(t.char)) || m.todos.length || m.s.l.length || musicas(t.char).length) ? m : null; };
  // de quem é a tira: o jogador, o personagem dele; o mestre, o token selecionado (ou o da vez) que é de um bardo
  function quem(sc) {
    if (!Mu() || !sc) return null;
    const vez = PainelBarras.daVez(sc);
    if (!isGM()) { const l = PainelBarras.meus(sc).filter(tem); return l.find(t => vez.some(x => x.id === t.id)) || l[0] || null; }
    const sel = selOf('tokens'), a = sel.length === 1 && tem(sel[0]) ? sel[0] : null;
    return a || vez.find(t => !deJog(t) && tem(t)) || null;
  }
  const deJog = t => !!t.owner;
  // na luta com ordem, só na vez dele (o mestre pode sempre; quem está fora da ordem também)
  function naVez(t) { const sc = Store.scene(), tn = sc.turn; return isGM() || !tn || !tn.on || !inTurn(tn, t.id) || PainelBarras.daVez(sc).some(x => x.id === t.id); }
  function grava(t, s) { modo = null; if (!Fichas.gravarMusica(t.char, s)) { UI.toast('Não deu para gravar: esta ficha não é sua.'); return; } PainelBarras.render(); render(Store.scene(), true); }

  /* trocar de instrumento: fora da luta é de graça; na luta, o mestre diz quanto custa na hora */
  function trocar(t, id) {
    const m = tem(t), novo = m && m.todos.find(x => x.id === id); if (!novo || novo.on) return;
    const at = PainelBarras.atorDe(t), b = at && (at.barras.find(x => x.def.id === 'mana') || at.barras[0]), nome = 'Trocar para ' + novo.nome;
    const pend = { tok: t.id, troca: id, nome, ref: b ? b.ref : null };
    if (!ctx().cb) return pega(pend, 0);
    const fx = { b: b ? b.def.barra : 'custo', min: 0, max: Math.max(1, b ? (b.max != null ? b.max : b.def.max) : 20) };
    if (isGM()) { PainelBarras.escolherCusto(nome, fx, b ? b.v : fx.max, v => pega(pend, v)); return; }
    const pid = uid('fx'); PainelBarras.pendFaixa.set(pid, pend);
    const ok = Nuvem.usarHab && Nuvem.usarHab({ t: 'hab', de: t.id, hab: { id: 'inst:' + id, nome, grau: 1, texto: (m.mao ? `Guarda ${m.mao.nome} e pega ${novo.nome}. ` : '') + Mu().textoInst(novo.inst) }, fx: Object.assign({ pid }, fx), alvos: [] });
    if (!ok) { PainelBarras.pendFaixa.delete(pid); UI.toast('A mesa precisa estar no ar para pedir a troca ao mestre.', { key: 'partitura' }); return; }
    esperando = t.id; UI.toast(`${nome}: o pedido foi ao mestre. Ele diz quanto custa.`, { key: 'partitura', long: true }); render(Store.scene(), true);
  }
  function pega(pend, v) {
    const t = Store.get('tokens', pend.tok); if (!t) return;
    const r = Fichas.equipar(t, pend.troca, true); if (!r.ok) { UI.toast(r.error || 'Não deu para trocar.'); return; }
    // (um instrumento sem grupo de troca: os outros são guardados aqui)
    const m = Fichas.musica(t.char, ctx()); if (m) for (const x of m.todos) if (x.id !== pend.troca) { const l = Fichas.get(t.char), it = l && (l.ficha.itens || []).find(y => String(y.id) === x.id); if (it && it.equipado !== false) Fichas.equipar(t, x.id, false); }
    if (v > 0 && pend.ref) { const at = PainelBarras.atorDe(Store.get('tokens', t.id)), b = at && at.barras.find(x => x.ref === pend.ref); if (b) { b.v = Math.max(b.min != null ? b.min : 0, b.v - v); PainelBarras.gravar(at, 'Trocar de instrumento'); } }
    falar(t, `${tokName(t)}: ${pend.nome}${v ? ` (−${v})` : ''}.`); modo = null; PainelBarras.render(); render(Store.scene(), true);
  }
  // a resposta do mestre
  function pegou(pend, ok, v) { esperando = null; if (!ok) { UI.toast(`O mestre recusou: ${pend.nome}.`, { key: 'partitura' }); render(Store.scene(), true); return; } pega(pend, v); }

  const nota = (k, px) => { const n = h('span', { class: 'ptt-n' + (k ? '' : ' vazia') }); if (k) { n.style.setProperty('--mc', Mu().info(k)[2]); n.title = Mu().nome(k); n.innerHTML = Mu().icone(k, px || 22); } return n; };
  function render(sc, ja) {
    const t = quem(sc), m = t && tem(t), st = document.getElementById('stage');
    if (!t || !m || !st) { if (el) { el.remove(); el = null; ass = ''; } if (st) st.classList.remove('ptt-on'); return; }
    const cx = ctx(), L = musicas(t.char), vez = naVez(t), M = Mu(), i = m.mao && m.mao.inst, abre = aberta == null ? true : aberta;
    const na = JSON.stringify([t.id, tokName(t), m, L.map(q => [q.id, q.nome, q.nt, q.custo, q.grau]), vez, abre, modo, dando, esperando, cx.cb, document.body.dataset.pcta]);
    if (!ja && na === ass && el && el.isConnected) return; ass = na;
    const s = m.s, p = M.podeTocar(i, s), pe = M.podeEspecial(i, s), foco = el && el.contains(document.activeElement) ? document.activeElement.getAttribute('data-ptt') : null;
    const bt = (id, cls, on, fn, tit, ...f) => h('button', { type: 'button', class: 'ptt-b ' + cls, 'data-ptt': id, disabled: on ? null : true, title: tit || null, onclick: fn }, ...f);
    if (!el || !el.isConnected) { el = h('section', { class: 'ptt', 'aria-label': 'Partitura' }); st.appendChild(el); }
    st.classList.add('ptt-on'); el.classList.toggle('fechada', !abre);
    const cab = h('div', { class: 'ptt-cab' }, h('b', { text: tokName(t) }), h('div', { class: 'ptt-casas', role: 'img', 'aria-label': 'Partitura: ' + (M.texto(s.l) || 'vazia') },
      Array.from({ length: M.MAX }, (_, j) => (modo === 'troca' && s.l[j] ? bt('lug' + j, 'ptt-lug', true, () => { modo = j; render(Store.scene(), true); }, 'Mudar esta nota', nota(s.l[j])) : h('span', { class: modo === j ? 'ptt-esc' : null }, nota(s.l[j]))))),
      bt('del', '', vez && s.l.length > 0, () => grava(t, M.apagar(s)), 'De graça, no seu turno', 'Apagar a última'), s.l.length > 1 ? bt('limpa', '', vez, () => grava(t, M.apagar(s, s.l.length)), 'De graça, no seu turno', 'Limpar') : null,
      bt('abre', 'ptt-x', true, () => { aberta = !abre; render(Store.scene(), true); }, abre ? 'Recolher' : 'Abrir', abre ? '▾' : '▴'));
    const corpo = [];
    if (abre) {
      const escolhe = typeof modo === 'number', aviso = !i ? (m.todos.length ? 'Pegue um instrumento.' : isGM() ? 'Este bardo ainda não tem instrumento.' : 'Você ainda não tem instrumento. Peça um ao mestre.') : !vez ? 'Espere o seu turno para tocar.' : modo === 'troca' ? 'Clique na nota que vai mudar.' : escolhe ? 'Agora, a cor nova.' : !p.ok ? p.falta : p.acao ? 'Tocar agora gasta 1 ação.' : cx.cb ? `Falta${i.n - s.n % i.n === 1 ? '' : 'm'} ${i.n - s.n % i.n} nota${i.n - s.n % i.n === 1 ? '' : 's'} nesta vez.` : 'Fora da luta: toque à vontade.';
      const toca = i ? h('div', { class: 'ptt-toca' }, i.c.map(k => bt('t' + k, 'ptt-cor', vez && modo !== 'troca' && (escolhe || p.ok), () => {
        if (escolhe) { const r = M.especial(i, s, modo, k); if (r.ok) { som(k); falar(t, `${tokName(t)} trocou uma nota: ${M.nome(k).toLowerCase()}.`); grava(t, r.s); } return; }
        const r = M.tocar(i, s, k); if (!r.ok) { UI.toast(r.falta, { key: 'partitura' }); return; } som(k); tocou(t, m.mao.nome, k, r.acao, r.ef); grava(t, r.s);
      }, 'Tocar a nota ' + M.nome(k).toLowerCase(), nota(k, 24), h('span', { text: M.nome(k) }))),
        ['troca', 'coringa', 'repete'].includes(i.e) ? bt('esp', 'ptt-esp', vez && (pe.ok || modo != null), () => { if (i.e === 'troca') { modo = modo == null ? 'troca' : null; render(Store.scene(), true); return; } const r = M.especial(i, s); if (r.ok) { const k = r.s.l[r.s.l.length - 1]; som(k); falar(t, `${tokName(t)} ${i.e === 'repete' ? 'repetiu a nota ' + M.nome(k).toLowerCase() : 'tocou uma nota coringa'} (${m.mao.nome}).`); grava(t, r.s); } }, pe.falta || M.ESPECIAIS.find(x => x[0] === i.e)[2], modo != null ? 'Cancelar' : M.ESPECIAIS.find(x => x[0] === i.e)[1]) : null) : null;
      corpo.push(h('div', { class: 'ptt-lin' }, m.todos.length ? h('label', { class: 'ptt-inst' }, h('span', { text: 'Na mão' }), h('select', { 'data-ptt': 'inst', disabled: !vez || esperando === t.id ? true : null, onchange: ev => trocar(t, ev.target.value) }, m.mao ? null : h('option', { value: '', text: 'nenhum', selected: true }), m.todos.map(x => h('option', { value: x.id, text: x.nome, selected: x.on ? true : null })))) : null, toca, h('span', { class: 'ptt-av', role: 'status', text: esperando === t.id ? 'Esperando o mestre dizer o custo da troca.' : aviso })));
      /* (lote 517) o mestre dá um instrumento ali mesmo */
      if (isGM() && (!m.todos.length || dando === t.id)) corpo.push(h('div', { class: 'ptt-dar' }, h('span', { text: 'Dar um instrumento:' }), M.PRONTOS.map(([nm, x]) => bt('dar-' + nm, 'ptt-pr', true, () => { const r = Fichas.darInstrumento(t.char, nm, x); dando = null; modo = null; if (!r) return UI.toast('Não deu para gravar na ficha.', { key: 'partitura' }); UI.toast(`${tokName(t)} ganhou: ${nm}. Para mudar as notas, abra a ficha, em Itens.`, { key: 'partitura', long: true, action: 'Desfazer', run: () => { r.desfazer(); render(Store.scene(), true); } }); PainelBarras.render(); render(Store.scene(), true); }, M.textoInst(x), h('b', { text: nm }), h('span', { class: 'ptt-seq' }, x.c.map(k => nota(k, 14)))))));
      else if (isGM()) corpo.push(h('div', { class: 'ptt-dar' }, bt('dar', 'ptt-mais', true, () => { dando = t.id; render(Store.scene(), true); }, 'Entra na ficha, já na mão', '+ Outro instrumento')));
      if (isGM() && m.todos.length && !L.length) corpo.push(h('span', { class: 'ptt-av', text: 'Nenhuma habilidade dele pede notas ainda. Marque as notas no criador de habilidades, no passo Custo.' }));
      if (L.length) corpo.push(h('div', { class: 'ptt-mus' }, L.map(q => [q, M.situacao(q.nt, s.l)]).sort((a, b) => (b[1].bate - a[1].bate) || (b[1].comeca - a[1].comeca) || a[0].nt.length - b[0].nt.length).map(([q, z]) => bt('m' + q.id, 'ptt-m' + (z.bate ? ' bate' : z.comeca && s.l.length ? ' quase' : ''), z.bate, () => { const id = t.id; if (!PainelBarras.lancarHab(id, q.id)) UI.toast(`${q.nome}: este personagem precisa de uma classe com Mana na ficha.`, { key: 'partitura' }); setTimeout(() => render(Store.scene(), true), 60); }, z.bate ? 'Lançar' : M.trava(q.nt, s.l),
        h('span', { class: 'ptt-mn', text: q.nome }), h('span', { class: 'ptt-seq' }, q.nt.map((k, j) => { const n = nota(k, 14); if (!z.bate && z.comeca && j < s.l.length) n.classList.add('ja'); return n; })), q.custo && q.custo.v ? h('small', { text: window.TC.habilidades.custoTxt(q.custo) }) : null))));
    }
    el.replaceChildren(cab, ...corpo);
    if (foco) { const n = el.querySelector(`[data-ptt="${foco}"]`); if (n && !n.disabled) n.focus({ preventScroll: true }); }
  }

  /* no mapa: a tirinha de notas em cima do token (todos veem) */
  const imgs = new Map();
  function img(k) { let im = imgs.get(k); if (im) return im.complete && im.naturalWidth ? im : null; const s = Mu() && Mu().icone(k, 40); if (!s) return null; im = new Image(); im.onload = () => Render.request(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); imgs.set(k, im); return null; }
  function desenhar(c, t, sc, px) {
    const tn = sc.turn, cb = tn && tn.on ? tn.cid || 'cb' : null; if (!t.nt || (t.nt.cb || null) !== cb) return;
    const s = t.size * sc.cell, q = clamp(s * 0.26, 11 * px, 20 * px), L = [...t.nt.l], w = L.length * (q + 2 * px) + 4 * px, x0 = t.x + s / 2 - w / 2, y0 = t.y - q - (t.barVis !== 'none' && (t.bars || []).some(b => b.on) ? 30 : 9) * px;
    c.save(); c.fillStyle = '#16191f'; c.fillRect(x0 - px, y0 - px, w + 2 * px, q + 6 * px); c.fillStyle = '#e8d6a8'; c.fillRect(x0, y0, w, q + 4 * px);
    c.fillStyle = 'rgba(60,40,20,.35)'; for (let i = 0; i < 4; i++) c.fillRect(x0, y0 + (i + 1) * (q + 4 * px) / 5, w, Math.max(px, 0.6));
    c.imageSmoothingEnabled = false; L.forEach((k, i) => { const im = img(k); if (im) c.drawImage(im, x0 + 3 * px + i * (q + 2 * px), y0 + 2 * px, q, q); });
    c.restore();
  }
  return { render, desenhar, pegou, trocar, quem };
})();
