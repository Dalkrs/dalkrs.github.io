/* ---------------------------------------------------------------
   10i9v. O QUE SE MUDA DE LUGAR NA TELA (lote 494, Dalmo 26/12): a barra do chefe (mestre e jogador) e o minimapa do mestre.
   Cada aparelho guarda o seu, neste navegador: nada vai para a mesa. O lugar é guardado pelo canto mais perto, em parte da tela,
   para continuar certo em outra janela e para a caixa crescer para dentro.
   --------------------------------------------------------------- */
const Solto = (() => {
  const CH = 'tinycats:lugar:', cache = {}, vivos = new Map(); let pega = null;
  const le = k => { if (k in cache) return cache[k]; let v = null; try { v = JSON.parse(localStorage.getItem(CH + k) || 'null'); } catch (e) { /* sem armazenamento */ } return (cache[k] = v && typeof v === 'object' && Number.isFinite(v.x) && Number.isFinite(v.y) ? v : null); };
  const guarda = (k, v) => { cache[k] = v; try { if (v) localStorage.setItem(CH + k, JSON.stringify(v)); else localStorage.removeItem(CH + k); } catch (e) { /* segue */ } };
  const palco = () => document.getElementById('stage');
  const mudou = k => { const v = le(k); return !!v && v.x >= 0; }, tam = k => { const v = le(k); return v && [1, 2].includes(v.t) ? v.t : 0; };
  // põe a caixa no lugar guardado (sem lugar guardado, fica onde o site a põe)
  function poe(q, k) {
    const v = le(k), st = palco(); vivos.set(k, q); q.dataset.tam = tam(k); q.classList.toggle('solto', mudou(k)); const s = q.style; if (!mudou(k) || !st) { for (const p of ['left', 'right', 'top', 'bottom', 'transform']) s[p] = ''; return; }
    const W = st.clientWidth, H = st.clientHeight, w = Math.min(q.offsetWidth, W), hh = Math.min(q.offsetHeight, H), X = clamp(v.x * W, 4, Math.max(4, W - w - 4)), Y = clamp(v.y * H, 4, Math.max(4, H - hh - 4)); s.transform = 'none'; s.left = v.r ? 'auto' : X + 'px'; s.right = v.r ? X + 'px' : 'auto'; s.top = v.b ? 'auto' : Y + 'px'; s.bottom = v.b ? Y + 'px' : 'auto';
  }
  const refaz = { chefe: () => Chefe.barra(true), mini: () => RegiaoViva.pintar(1) };
  function volta(k) { guarda(k, tam(k) ? { x: -1, y: -1, t: tam(k) } : null); refaz[k](); }
  function tamanho(k) { const v = le(k) || { x: -1, y: -1 }, t = (tam(k) + 1) % 3; guarda(k, v.x < 0 && !t ? null : Object.assign({}, v, { t })); refaz[k](); }
  // os botões de mexer: a alça, o tamanho (só na barra do chefe) e voltar ao lugar
  function botoes(k, comTam) {
    const b = (id, ic, tt, f, cl) => h('button', { type: 'button', class: 'solto-b' + (cl || ''), id: `solto-${id}-${k}`, title: tt, 'aria-label': tt, onclick: f }, icon(ic, 14));
    return h('span', { class: 'solto-bs' }, mudou(k) ? b('volta', 'reset', 'Voltar ao lugar de sempre', () => volta(k)) : null, comTam ? b('tam', 'fit', 'Mudar o tamanho (3 tamanhos)', () => tamanho(k)) : null, h('span', { class: 'solto-alca', id: 'solto-alca-' + k, title: 'Puxe para mudar de lugar na sua tela' }, icon('pan', 15)));
  }
  // puxar: pela alça ou pelo cabeçalho. `raiz` é a caixa; `onde` diz se dá para pegar por ali
  function liga(raiz, k, onde) {
    if (raiz.dataset.solto) return; raiz.dataset.solto = k;
    raiz.addEventListener('pointerdown', ev => {
      if (ev.button !== 0 || pega || !(ev.target instanceof Element) || ev.target.closest('button, input, select, a') || !ev.target.closest(onde)) return; ev.preventDefault();
      const r = raiz.getBoundingClientRect(); pega = { k, raiz, pid: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: ev.clientX - r.left, dy: ev.clientY - r.top, on: false }; addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', solta); addEventListener('pointercancel', solta);
    });
  }
  function move(ev) {
    if (!pega || ev.pointerId !== pega.pid) return; if (!pega.on && Math.hypot(ev.clientX - pega.x, ev.clientY - pega.y) < 6) return; ev.preventDefault(); const st = palco(), S = st.getBoundingClientRect(), q = pega.raiz;
    if (!pega.on) { pega.on = true; const w = q.offsetWidth; if (q.parentElement !== st) st.append(q); q.classList.add('solto', 'movendo'); q.classList.remove('na-dock'); pega.dx = Math.min(pega.dx, Math.max(20, Math.min(w, q.offsetWidth) - 20)); }
    const w = q.offsetWidth, hh = q.offsetHeight, X = clamp(ev.clientX - S.left - pega.dx, 4, Math.max(4, S.width - w - 4)), Y = clamp(ev.clientY - S.top - pega.dy, 4, Math.max(4, S.height - hh - 4)), r = X + w / 2 > S.width / 2, b = Y + hh / 2 > S.height / 2;
    cache[pega.k] = { x: (r ? S.width - X - w : X) / S.width, y: (b ? S.height - Y - hh : Y) / S.height, r: r ? 1 : 0, b: b ? 1 : 0, t: tam(pega.k) }; poe(q, pega.k);
  }
  function solta(ev) { if (!pega || ev.pointerId !== pega.pid) return; const p = pega; pega = null; removeEventListener('pointermove', move); removeEventListener('pointerup', solta); removeEventListener('pointercancel', solta); if (!p.on) return; p.raiz.classList.remove('movendo'); guarda(p.k, cache[p.k]); refaz[p.k](); }
  addEventListener('resize', () => { for (const [k, q] of vivos) if (q.isConnected && mudou(k)) poe(q, k); });
  return { poe, liga, botoes, mudou, volta, tamanho, movendo: () => !!(pega && pega.on) };
})();
