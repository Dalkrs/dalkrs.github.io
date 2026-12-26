/* ---------------------------------------------------------------
   10i9u. JUNTAR E SEPARAR INICIATIVAS NA PRÓPRIA LISTA (lote 494, pedido do Bruno, 26/12). Só o mestre.
   · Puxar uma linha: soltar EM CIMA de outra junta as duas; soltar ENTRE duas só muda a ordem.
   · O elo entre dois vizinhos junta com um clique. Ctrl + clique marca várias linhas, e um botão junta todas.
   · Na faixa, clicar numa foto pergunta o que fazer; puxar a foto para fora tira só aquele.
   As contas (a maior iniciativa, a memória de cada um, de quem é a vez) moram em Act.turnJuntar / turnTirar / turnMover.
   --------------------------------------------------------------- */
const FaixaPuxar = (() => {
  let marcados = new Set(), cenaDe = null, pega = null, pulaClique = 0;
  const lista = () => { const sc = Store.scene(); return (sc && sc.turn && sc.turn.list) || []; };
  const linha = id => lista().find(e => e.id === id) || null;
  // pode entrar numa faixa: a linha de um token que existe, ou outra faixa com alguém (a avulsa e o fantasma não têm token)
  const junta = e => !!e && !isFantasma(e) && turnToks(e).length > 0 && (isBand(e) || !!e.token);
  const mesmo = (a, b) => !!a && !!b && !!a.token && a.token === b.token;      // o 1º e o 2º turno do mesmo
  const vivos = () => { const sc = Store.scene(), id = sc && sc.id; if (cenaDe !== id) { cenaDe = id; marcados = new Set(); } const ok = new Set(lista().filter(junta).map(e => e.id)); marcados = new Set([...marcados].filter(x => ok.has(x))); return marcados; };
  const redesenha = () => UI.refresh();
  function marca(id) { vivos(); if (!junta(linha(id))) return; if (marcados.has(id)) marcados.delete(id); else marcados.add(id); redesenha(); }
  function limpa() { if (!marcados.size) return; marcados.clear(); redesenha(); }
  const des = { key: 'faixa', action: 'Desfazer', run: () => Tools.undo() };
  function une(ids, alvo) {
    const antes = lista().filter(e => ids.includes(e.id) || e.id === alvo), some = antes.some(e => e.inv) && !antes.every(e => e.inv), e = Act.turnJuntar(ids, alvo); marcados.clear();
    if (!e) { UI.toast('Estes não dá para juntar.'); redesenha(); return; }
    UI.toast(`${e.name}: agora jogam juntos${e.init == null ? '' : ', na iniciativa ' + fmt(e.init)}.${some ? ' Alguém estava invisível, então a faixa ficou invisível.' : ''}`, des); redesenha();
  }
  function tira(id, toks, vez) {
    const r = Act.turnTirar(id, toks, vez); if (!r) return; const nm = toks.map(x => Store.get('tokens', x)).filter(Boolean).map(t => tokName(t)), ja = r.jaJogou.map(x => Store.get('tokens', x)).filter(Boolean).map(t => tokName(t));
    UI.toast((nm.length === 1 ? nm[0] + ' saiu da faixa.' : 'Cada um voltou para a própria linha.') + (ja.length ? ` ${nomeDaFaixa(ja)} já ${ja.length === 1 ? 'jogou' : 'jogaram'} nesta rodada e ${ja.length === 1 ? 'aparece' : 'aparecem'} de novo mais abaixo.` : ''), Object.assign({ long: ja.length > 0 }, des));
  }
  // as fotos da faixa: cada uma é um botão
  function fotos(e, membros) {
    return h('span', { class: 'band-av fotos' }, membros.map(t => h('button', { type: 'button', class: 'band-f', 'data-mt': t.id, title: tokName(t) + (bandKs(e, t.id) ? ` (${bandKs(e, t.id).map(k => k + 'º').join(' e ')} turno)` : '') + ': clique para separar', 'aria-label': 'Separar ' + tokName(t), onclick: ev => pergunta(e.id, t, ev.currentTarget) }, UI.kit.tokenAvatar(t, 28), bandKs(e, t.id) ? h('i', { class: 'band-k', text: bandKs(e, t.id).map(k => k + 'º').join(' ') }) : null)));
  }
  function pergunta(id, t, b) {
    const e = linha(id); if (!e) return; const r = b.getBoundingClientRect(), tn = Store.scene().turn, nm = tokName(t), n = turnToks(e).length, vez = tn.on && tn.cur === id, outros = turnToks(e).filter(x => x.id !== t.id);
    const it = n < 2 ? [{ id: 'fx-todos', label: 'Desfazer a faixa', run: () => tira(id, e.toks.slice()) }]
      : n === 2 ? (vez ? [{ head: 'Separar. A vez fica com quem?' }, { id: 'fx-outro', label: tokName(outros[0]), run: () => tira(id, e.toks.slice(), outros[0].id) }, { id: 'fx-este', label: nm, run: () => tira(id, e.toks.slice(), t.id) }] : [{ id: 'fx-todos', label: 'Separar os dois', run: () => tira(id, e.toks.slice()) }])
        : [{ id: 'fx-so', label: 'Tirar só ' + nm, run: () => tira(id, [t.id]) }, { id: 'fx-todos', label: vez ? 'Separar todos (a vez fica com ' + nm + ')' : 'Separar todos', run: () => tira(id, e.toks.slice(), t.id) }];
    UI.menuEm(r.left, r.bottom + 6, it.concat('-', { id: 'fx-mapa', label: 'Mostrar no mapa', run: () => { const sc = Store.scene(), c = tokC(t, sc); setSel([{ c: 'tokens', id: t.id }]); Render.centerOn(c[0], c[1]); Render.request(); } }));
  }
  // com linhas marcadas: o botão que junta
  function barra(tn) {
    const m = [...vivos()].map(linha).filter(Boolean); if (!m.length) return null; const n = new Set(m.flatMap(e => turnToks(e).map(t => t.id))).size;
    return h('div', { class: 'faixa-marc', id: 'faixaMarc' }, n > 1 ? h('button', { type: 'button', class: 'btn primary', id: 'faixaJunta', onclick: () => une(m.map(e => e.id)) }, icon('link', 15), 'Juntar ' + n) : h('span', { text: 'Ctrl + clique em mais um.' }), h('button', { type: 'button', class: 'btn', id: 'faixaLimpa', text: 'Desmarcar', onclick: limpa }));
  }

  /* ---------------- puxar ---------------- */
  // onde está o ponteiro: em cima de uma linha (junta) ou entre duas (muda a ordem)
  function onde(x, y) {
    const ol = document.querySelector('.turns.puxa'); if (!ol) return null; const R = ol.getBoundingClientRect(); if (x < R.left - 30 || x > R.right + 30 || y < R.top - 30 || y > R.bottom + 30) return { fora: true };
    const ls = [...ol.querySelectorAll('li[data-tl]')]; let ult = null;
    for (const li of ls) { const r = li.getBoundingClientRect(), id = li.dataset.tl; if (y < r.top) return { antes: id, li, fim: false }; if (y <= r.bottom) {
      const e = linha(id), f = (y - r.top) / r.height, pode = pega.mt ? pega.id !== id && junta(e) : pega.id !== id && junta(linha(pega.id)) && junta(e) && !mesmo(linha(pega.id), e); if (id === pega.id) return { mesmo: true };
      if (pode && f > 0.24 && f < 0.76) return { junta: id, li }; if (f < 0.5) return { antes: id, li, fim: false }; } ult = li; }
    // depois da última acima do ponteiro
    let k = -1; ls.forEach((li, i) => { if (y > li.getBoundingClientRect().top) k = i; }); const nx = ls[k + 1]; return nx ? { antes: nx.dataset.tl, li: nx, fim: false } : { antes: null, li: ult || ls[ls.length - 1], fim: true };
  }
  const limpaAlvos = () => document.querySelectorAll('.turns .alvo, .turns .alvo-a, .turns .alvo-d').forEach(q => q.classList.remove('alvo', 'alvo-a', 'alvo-d'));
  function move(ev) {
    if (!pega || ev.pointerId !== pega.pid) return;
    if (!pega.g) { if (Math.hypot(ev.clientX - pega.x, ev.clientY - pega.y) < 6) return; pega.g = h('div', { class: 'faixa-puxando', 'aria-hidden': 'true' }, pega.av, h('span', {})); document.body.append(pega.g); document.body.classList.add('puxando'); }
    ev.preventDefault(); const o = pega.o = onde(ev.clientX, ev.clientY); limpaAlvos(); const tx = pega.g.lastChild;
    if (o && o.junta) { o.li.classList.add('alvo'); tx.textContent = 'Juntar com ' + turnName(linha(o.junta)); }
    else if (pega.mt) tx.textContent = o && o.mesmo ? 'Puxe para fora' : 'Separar ' + pega.nm;
    else if (o && 'antes' in o && o.li) { o.li.classList.add(o.fim ? 'alvo-d' : 'alvo-a'); tx.textContent = 'Mudar a ordem'; }
    else tx.textContent = pega.nm;
    pega.g.style.left = Math.min(ev.clientX + 12, innerWidth - 190) + 'px'; pega.g.style.top = ev.clientY + 10 + 'px';
    const cx = document.querySelector('.turns.puxa'), rol = cx && rolavel(cx); if (rol) { const r = rol.getBoundingClientRect(); if (ev.clientY < r.top + 34) rol.scrollTop -= 12; else if (ev.clientY > r.bottom - 34) rol.scrollTop += 12; }
  }
  const rolavel = q => { for (let p = q; p && p !== document.body; p = p.parentElement) if (p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(p).overflowY)) return p; return null; };
  function solta(ev, larga) {
    if (!pega || (ev && ev.pointerId !== undefined && ev.pointerId !== pega.pid)) return; const p = pega; pega = null; limpaAlvos(); document.body.classList.remove('puxando');
    removeEventListener('pointermove', move); removeEventListener('pointerup', sobe); removeEventListener('pointercancel', cancela); removeEventListener('keydown', tecla, true);
    if (!p.g) return; p.g.remove(); pulaClique = performance.now() + 60; if (!larga || !linha(p.id)) return; const o = p.o;
    if (p.mt) { if (!o || o.mesmo) return; const e = linha(p.id), al = o.junta;
      if (al) { const t = Store.get('tokens', p.mt); if (!t) return; Store.tx('Trocar de faixa', () => troca(p, al)); } else tira(p.id, e.toks.length > 2 ? [p.mt] : e.toks.slice(), e.toks.length > 2 ? undefined : e.toks.find(x => x !== p.mt)); return; }
    if (!o) return; if (o.junta) une([p.id], o.junta); else if ('antes' in o && Act.turnMover(p.id, o.antes)) UI.toast(`${p.nm}: mudou de lugar na ordem.`, des);
  }
  // a foto puxada para cima de outra linha: sai de uma faixa e entra na outra
  function troca(p, alvo) { const e = linha(p.id), ks = (bandKs(e, p.mt) || []).slice(); Act.turnTirar(p.id, e.toks.length > 2 ? [p.mt] : e.toks.slice(), e.toks.length > 2 ? undefined : e.toks.find(x => x !== p.mt)); const n = lista().filter(q => q.token === p.mt && (!ks.length || ks.includes(q.k || 1))); if (n.length) une(n.map(q => q.id), alvo); }
  const sobe = ev => solta(ev, true), cancela = ev => solta(ev, false), tecla = ev => { if (ev.key === 'Escape' && pega && pega.g) { ev.preventDefault(); ev.stopPropagation(); solta(null, false); } };
  document.addEventListener('pointerdown', ev => {
    if (pega || ev.button !== 0 || !isGM() || !(ev.target instanceof Element)) return; const li = ev.target.closest('.turns.puxa > li[data-tl]'); if (!li || ev.target.closest('input, .ib, .turn-elo, .turn-mesa')) return;
    const foto = ev.target.closest('.band-f'); if (ev.pointerType === 'touch' && !ev.target.closest('.av')) return;      // no toque, só pela foto: o resto rola a lista
    const e = linha(li.dataset.tl); if (!e || isFantasma(e)) return; const mt = foto ? foto.dataset.mt : null, t = mt ? Store.get('tokens', mt) : turnToks(e)[0];
    pega = { id: e.id, mt, pid: ev.pointerId, x: ev.clientX, y: ev.clientY, nm: mt && t ? tokName(t) : turnName(e), av: t ? UI.kit.tokenAvatar(t, 26) : h('span', {}), g: null, o: null };
    addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', sobe); addEventListener('pointercancel', cancela); addEventListener('keydown', tecla, true);
  });
  // soltar em cima de um botão não conta como clique nele
  document.addEventListener('click', ev => { if (performance.now() < pulaClique) { ev.preventDefault(); ev.stopPropagation(); pulaClique = 0; } }, true);
  document.addEventListener('dragstart', ev => { if (ev.target instanceof Element && ev.target.closest('.turns.puxa')) ev.preventDefault(); });
  return { junta: e => junta(e), par: (a, b) => junta(a) && junta(b) && !mesmo(a, b), marcado: id => vivos().has(id), marca, limpa, une, tira, fotos, barra };
})();
