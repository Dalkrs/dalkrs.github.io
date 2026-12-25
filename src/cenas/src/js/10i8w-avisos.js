/* ---------------------------------------------------------------
   10i8w. ONDE OS AVISOS FICAM (lote 466). Nada que aparece na cena tapa outra informação:
   · embaixo(el): entra na fila de baixo do mapa (.dock), logo acima da barra do token. Os recados, a Vida do chefe, o aviso, a barra do
     token e a dica ficam um em cima do outro, cada um no seu espaço.
   · emcima(el): fica no alto, no meio, logo abaixo do que já está lá (as opções da ferramenta, a vez, a fila de turnos, o relógio). O
     lugar é medido de novo quando qualquer um deles aparece, some ou muda de tamanho.
   --------------------------------------------------------------- */
const Avisos = (() => {
  const st = () => document.getElementById('stage') || document.body, NO_ALTO = '#opts, #turnb, #fila, #relCanto'; let el = null, olho = null, junto = 0; const vistos = new WeakSet();
  function mede() {
    junto = 0; if (!el || !el.isConnected) { el = null; return; } const s = st().getBoundingClientRect(), r = el.getBoundingClientRect(); let y = 10;
    for (const e of st().querySelectorAll(NO_ALTO)) { if (e.hidden) continue; const q = e.getBoundingClientRect(); if (q.width < 2 || q.height < 2 || q.right < r.left - 6 || q.left > r.right + 6) continue; y = Math.max(y, q.bottom - s.top + 8); }
    el.style.top = Math.round(Math.min(y, Math.max(10, s.height * 0.45))) + 'px'; el.style.bottom = 'auto';
  }
  const pede = () => { if (!junto) junto = requestAnimationFrame(mede); };
  function vigia() {
    if (!window.ResizeObserver) return; if (!olho) { olho = new ResizeObserver(pede); olho.observe(st()); new MutationObserver(() => { vigia(); pede(); }).observe(st(), { childList: true }); }
    for (const e of st().querySelectorAll(NO_ALTO)) if (!vistos.has(e)) { vistos.add(e); olho.observe(e); }
  }
  function emcima(e) { el = e; st().append(e); vigia(); olho && olho.observe(e); mede(); }
  function embaixo(e) { if (el === e) el = null; e.style.top = e.style.bottom = ''; const d = st().querySelector('.dock'), hud = document.getElementById('hud'); if (d && hud) d.insertBefore(e, hud); else st().append(e); }
  return { emcima, embaixo, mede };
})();
