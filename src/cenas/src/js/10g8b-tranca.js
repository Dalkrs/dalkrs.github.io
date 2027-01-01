/* ---------------------------------------------------------------
   10g8b. TRANCAR RÁPIDO (lote 584, pedido do Dalmo para o Bruno). Um cartão ao lado da porta (ou do baú), sem passar pelo Escudo:
   · abre com o botão direito na porta, com um clique na porta trancada, ou com Shift+T e o mouse em cima dela;
   · um clique no nível (Fácil a Absoluto) tranca e já cria o puzzle de gazuas, ligado a ela;
   · "Trancar várias": o mesmo nível em cada porta clicada, até o Esc;
   · quem joga clica na porta trancada e a fechadura chega para ele (o mapa do mestre entrega sozinho e avisa). Perdeu: o mestre decide
     se deixa tentar de novo. Porta trancada sem puzzle: o mestre recebe o aviso, com o botão de criar um na hora.
   O puzzle continua sendo um handout do Escudo (EscudoCenas.poeFechadura): dá para mexer nele lá.
   --------------------------------------------------------------- */
const Tranca = (() => {
  const CH = 'tinycats:tranca', JEITOS = [['sorteio', 'Sorteio'], ['girar', 'Girar a gazua'], ['pinos', 'Pinos'], ['perfil', 'Perfil da chave'], ['engrenagens', 'Engrenagens']];
  let op = { j: 'sorteio', s: false }, el = null, alvo = null, ped = '', serie = null, barra = null; const ult = new Map(), espera = new Set();
  try { const v = JSON.parse(localStorage.getItem(CH) || 'null'); if (v && JEITOS.some(x => x[0] === v.j)) op.j = v.j; } catch (e) { /* o padrão */ }
  const guarda = () => { try { localStorage.setItem(CH, JSON.stringify({ j: op.j })); } catch (e) { /* sem guardar */ } };
  const obj = a => (a ? Store.get(a.c, a.id) : null), ehPorta = w => !!w && (w.k === 'door' || w.k === 'window'), nivelDe = (a, o) => (a.c === 'walls' ? o.fech : o.tranca) || '';
  const serve = a => { const o = obj(a); return !!o && (a.c === 'walls' ? ehPorta(o) && !o.secret : EscudoCenas.trancavel(o)); }, nomeDe = (a, o) => (a.c === 'walls' ? (o.k === 'window' ? 'Janela' : 'Porta') : tokName(o) || 'Objeto');
  const jogadores = () => Store.S.players.map(p => ({ id: p.id, n: p.name || p.nome || 'Jogador' })), nomeJog = id => { const p = playerById(id); return (p && (p.name || p.nome)) || 'Alguém'; };

  /* ---------------- as ações do mestre ---------------- */
  function tranca(a, niv) {
    const o = obj(a); if (!o || !serve(a)) return false; const r = EscudoCenas.poeFechadura(a, niv, op.j), nn = (EscudoCenas.NIVEIS.find(x => x[0] === niv) || ['', niv])[1];
    UI.toast(`${nomeDe(a, o)}: ${nn}. ` + (r.sem ? 'O puzzle só existe com a mesa aberta.' : a.c === 'walls' ? 'Quem clicar nela tenta abrir.' : 'Dê a fechadura a quem for tentar.'), { key: 'tranca', action: 'Desfazer', run: Tools.undo }); return true;
  }
  const entrega = (pz, quem, novo) => (window.TC && TC.ponte && TC.ponte.escudo ? TC.ponte.escudo('entregar', { id: pz, para: quem, novo: novo ? 1 : 0 }) : Promise.reject(new Error('Só numa mesa aberta.')));
  function dar(pz, quem, novo, nome) { const k = pz + '|' + quem; if (espera.has(k)) return; espera.add(k); entrega(pz, quem === 'mesa' ? 'mesa' : [quem], novo).then(() => UI.toast(nome + ' está com a fechadura.', { key: 'tranca-d' }), e => UI.toast((e && e.message) || 'Não deu para entregar agora.', { long: true })).then(() => espera.delete(k)); }

  /* ---------------- o cartão ---------------- */
  function fechar() { if (el) el.remove(); el = null; alvo = null; ped = ''; }
  function abrir(a, quem) {
    if (!isGM() || !serve(a)) return false; fechar(); alvo = a; ped = quem || ''; const st = document.getElementById('stage'); if (!st) return false;
    el = h('div', { class: 'trc', id: 'trc', role: 'dialog', 'aria-label': 'Trancar', onpointerdown: e => e.stopPropagation(), onclick: e => e.stopPropagation(), oncontextmenu: e => { e.preventDefault(); e.stopPropagation(); }, onwheel: e => e.stopPropagation() }); st.append(el); pinta(); return true;
  }
  const bt = (t, f, o) => h('button', { type: 'button', class: 'trc-b' + (o && o.p ? ' p' : '') + (o && o.on ? ' on' : ''), id: o && o.id, 'aria-pressed': o && o.on != null ? String(!!o.on) : null, onclick: f }, t);
  function pinta() {
    const a = alvo, o = obj(a); if (!el) return; if (!o) { fechar(); return; } const porta = a.c === 'walls', niv = nivelDe(a, o), pz = o.pz && !EscudoCenas.resolvido(o.pz) ? o.pz : '', on = porta ? !!o.locked : !!niv, js = jogadores();
    const muda = (p, t) => { Store.tx(t, () => Store.upd(a.c, o.id, p)); if (el) pinta(); };
    el.replaceChildren(...[
      h('div', { class: 'trc-c' }, h('b', {}, nomeDe(a, o)), h('span', {}, on ? 'Trancada' + (niv ? ' · ' + (EscudoCenas.NIVEIS.find(x => x[0] === niv) || ['', ''])[1] : '') : porta && o.open ? 'Aberta' : 'Destrancada'), h('button', { type: 'button', class: 'trc-x', 'aria-label': 'Fechar', onclick: fechar }, '×')),
      ped ? h('p', { class: 'trc-q' }, `${nomeJog(ped)} quer abrir. Escolha o nível.`) : null,
      h('span', { class: 'trc-r' }, 'Trancar com puzzle'), h('div', { class: 'trc-n' }, EscudoCenas.NIVEIS.map(([k, n], i) => h('button', { type: 'button', class: 'trc-v' + (on && niv === k && o.pz ? ' on' : ''), id: 'trc-' + k, style: { '--q': i }, onclick: () => { const q = ped; if (!tranca(a, k)) return; const o2 = obj(a); if (q && o2 && o2.pz) dar(o2.pz, q, 0, nomeJog(q)); if (op.s && porta) ligaSerie(k); fechar(); } }, h('i', { 'aria-hidden': 'true' }, Array.from({ length: i + 1 }, () => h('s'))), n))),
      h('span', { class: 'trc-r' }, 'O jogo'), h('div', { class: 'trc-l' }, JEITOS.map(([k, n]) => bt(n, () => { op.j = k; guarda(); pinta(); }, { on: op.j === k, id: 'trc-j-' + k }))),
      pz && js.length ? [h('span', { class: 'trc-r' }, 'Dar a fechadura agora a'), h('div', { class: 'trc-l' }, js.map(p => bt(p.n, () => { dar(pz, p.id, 0, p.n); fechar(); }, { id: 'trc-d-' + p.id })), js.length > 1 ? bt('Todos', () => { dar(pz, 'mesa', 0, 'A mesa toda'); fechar(); }, { id: 'trc-d-mesa' }) : null)] : null,
      h('div', { class: 'trc-l pe' }, porta ? [o.locked ? null : bt('Só trancar', () => { muda({ locked: true, open: false }, 'Trancar'); fechar(); }, { id: 'trc-so' }), o.locked ? bt('Destrancar', () => { muda({ locked: false }, 'Destrancar'); fechar(); }, { id: 'trc-des' }) : null, bt(o.open ? 'Fechar a porta' : 'Abrir', () => { Act.toggleDoor(Store.get('walls', o.id)); fechar(); }, { id: 'trc-abre' }), h('label', { class: 'trc-s' }, h('input', { type: 'checkbox', id: 'trc-serie', checked: op.s || null, onchange: e => { op.s = e.target.checked; } }), 'Trancar várias')] : niv ? bt('Sem fechadura', () => { muda({ tranca: undefined, pz: undefined, pzOk: undefined }, 'Sem fechadura'); fechar(); }, { id: 'trc-des' }) : null),
    ].flat().filter(Boolean)); lugar(a, o);
  }
  // ao lado da porta, sem sair da tela
  function lugar(a, o) { const st = document.getElementById('stage').getBoundingClientRect(), c = Store.scene().cell, m = a.c === 'walls' ? [(o.x1 + o.x2) / 2, (o.y1 + o.y2) / 2] : [o.x + (o.size || 1) * c / 2, o.y + (o.size || 1) * c / 2], [x, y] = Render.toScreen(m[0], m[1]), w = el.offsetWidth, hh = el.offsetHeight, g = 26; const ex = x + g + w < st.width - 8 ? x + g : x - g - w; el.style.left = Math.round(clamp(ex, 8, Math.max(8, st.width - w - 8))) + 'px'; el.style.top = Math.round(clamp(y - hh / 2, 8, Math.max(8, st.height - hh - 8))) + 'px'; }
  document.addEventListener('pointerdown', e => { if (el && !el.contains(e.target)) fechar(); }, true);
  document.addEventListener('keydown', e => { if (e.key !== 'Escape' || !(el || serie)) return; e.preventDefault(); e.stopPropagation(); if (el) fechar(); else fimSerie(); }, true);

  /* ---------------- trancar várias ---------------- */
  function ligaSerie(niv) { fimSerie(); serie = niv; const st = document.getElementById('stage'); barra = h('div', { class: 'trc-serie', id: 'trcSerie', role: 'status' }, h('span', {}, `Trancando portas: ${(EscudoCenas.NIVEIS.find(x => x[0] === niv) || ['', ''])[1]}. Clique em cada uma.`), h('button', { type: 'button', class: 'trc-b p', id: 'trc-pronto', onclick: fimSerie }, 'Pronto')); st.append(barra); }
  function fimSerie() { serie = null; op.s = false; if (barra) barra.remove(); barra = null; }
  // o clique do mestre numa porta (09-tools): true se foi comigo
  function clique(w) { if (!isGM() || !ehPorta(w) || w.secret) return false; const a = { c: 'walls', id: w.id }; if (serie) { tranca(a, serie); return true; } if (w.locked) { setSel([a]); abrir(a); return true; } return false; }
  function atalho() { const p = App.mouse, w = p.inside ? Tools.hitDoor(p, 26) : null, t = !w && p.inside ? Tools.hitTest(p, {}) : null, a = w ? { c: 'walls', id: w.id } : t && t.c === 'tokens' ? { c: 'tokens', id: t.id } : App.sel.length === 1 ? { c: App.sel[0].c, id: App.sel[0].id } : null; if (!a || !serve(a)) { UI.toast('Ponha o mouse em cima de uma porta e aperte Shift+T.', { key: 'tranca' }); return; } setSel([a]); abrir(a); }

  /* ---------------- quem joga ---------------- */
  const docs = () => EscudoCenas.docs(), viva = l => !!(l && !l.apagado), doPz = (pre, pz) => { const D = docs(); return D && pz ? D.todas().find(l => viva(l) && typeof l.id === 'string' && (l.id === pre + pz || l.id.startsWith(pre + pz + '@'))) || null : null; };
  const perdeu = jg => !!(jg && jg.dados && jg.dados.estado && typeof jg.dados.estado.falhou === 'string' && !jg.dados.resolvido);
  // o jogador clicou na porta trancada: a fechadura que já é dele abre na hora; senão, o pedido vai ao mestre. Devolve true se cuidou do clique
  function tentar(w) {
    if (isGM() || !ehPorta(w) || !w.locked) return false; const pi = doPz('pista:', w.pz), jg = doPz('pista:jogo:', w.pz);
    if (pi && !perdeu(jg) && window.TC && TC.ponte && TC.ponte.ir) { if (TC.ponte.ir('pistas', { pista: pi.id })) return true; }
    if (Date.now() - (ult.get(w.id) || 0) < 4000) return true; ult.set(w.id, Date.now()); if (!Nuvem.pedirArr({ t: 'fech', w: w.id })) return false;
    UI.toast(w.pz ? (perdeu(jg) ? 'A fechadura venceu. Você pediu ao mestre para tentar de novo.' : 'Você mexe na fechadura…') : 'Está trancada. O mestre foi avisado.', { key: 'tranca' }); return true;
  }
  // no mapa do mestre: o pedido de quem joga
  function pedidoDe(quem, x, sc) {
    const w = sc && sc.walls.find(z => z.id === x.w); if (!ehPorta(w) || w.secret || !w.locked) return false; const n = nomeJog(quem), aqui = sc.id === Store.S.current;
    if (!w.pz || EscudoCenas.resolvido(w.pz)) { UI.toast(`${n} quer abrir uma porta trancada.`, { key: 'fech' + w.id, long: true, action: aqui ? 'Criar a fechadura' : undefined, run: aqui ? () => abrir({ c: 'walls', id: w.id }, quem) : undefined }); return true; }
    if (perdeu(doPz('pista:jogo:', w.pz))) { UI.toast(`A fechadura venceu. ${n} quer tentar de novo.`, { key: 'fech' + w.id, long: true, action: 'Deixar', run: () => dar(w.pz, quem, 1, n) }); return true; }
    dar(w.pz, quem, 0, n); return true;
  }
  return { abrir, fechar, clique, atalho, tentar, pedidoDe, tranca, serve, emSerie: () => serie };
})();
