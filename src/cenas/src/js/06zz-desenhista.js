/* ---------------------------------------------------------------
   06zz. O DESENHISTA (lote 535) — o mapa em pixel desenhado fora da tela, num ajudante (Web Worker): abrir um mapa grande, ou
   andar para um pedaço novo do mundo, não congela mais a página. O ajudante roda os mesmos arquivos do desenho (06z*), juntos em
   cenas/js/desenho.js. Enquanto ele trabalha, a tela mostra o desenho anterior; se ele falhar, desenha-se como antes, aqui mesmo.
   Só a cena aberta passa por aqui: as prévias e os quadros querem o desenho na hora.
   --------------------------------------------------------------- */
const Desenhista = (() => {
  const MIN = 1800, dbg = /[?&]debug\b/.test(location.search) && !/[?&]fora\b/.test(location.search);
  let w = null, ruim = dbg || typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined', agora = null, fila = null, n = 0; const tempos = [];
  // os quadros que vieram do ajudante viram telas comuns (quem usa lê e escreve nelas)
  const tela = b => { const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); if (b.close) b.close(); return c; };
  function volta(v, f) { if (typeof ImageBitmap !== 'undefined' && v instanceof ImageBitmap) return tela(v); if (!v || typeof v !== 'object' || ArrayBuffer.isView(v) || f > 5) return v; if (Array.isArray(v)) { if (v.length && typeof v[0] === 'object') for (let i = 0; i < v.length; i++) v[i] = volta(v[i], f + 1); return v; } for (const k in v) if (v[k] && typeof v[k] === 'object') v[k] = volta(v[k], f + 1); return v; }
  function falhou(e) { console.warn('O desenho fora da tela falhou; daqui em diante, na tela.', e); ruim = true; try { if (w) w.terminate(); } catch (x) { /* já foi */ } w = null; const l = [agora, fila].filter(Boolean); agora = fila = null; for (const p of l) p.fim(null); }
  function liga() {
    const src = document.documentElement.dataset.desenho; if (!src) { ruim = true; return false; }
    try { w = new Worker(src); } catch (e) { ruim = true; return false; }
    w.onerror = e => falhou(e.message || e); w.onmessage = ev => { const d = ev.data; if (!agora || d.n !== agora.n) return; if (d.erro) return falhou(d.erro); const p = agora; agora = null; tempos.push(Math.round(performance.now() - p.t)); let cv = null; try { cv = tela(d.bm); cv._fx = volta(d.fx, 0); cv._tetos = volta(d.tetos, 0); } catch (e) { return falhou(e); } p.fim(cv); proximo(); };
    return true;
  }
  function proximo() { if (agora || !fila || ruim) return; if (!w && !liga()) { const p = fila; fila = null; p.fim(null); return; } agora = fila; fila = null; agora.t = performance.now(); try { w.postMessage({ n: agora.n, px: agora.px }); } catch (e) { falhou(e); } }
  const vale = (sc, px) => !ruim && !!sc && px.W * px.H >= MIN && Store.S.current === sc.id && Store.S.scenes[sc.id] === sc;
  // pede um desenho; só o último pedido de cada vez espera na fila. fim(cv | null)
  function pede(k, px, fim) { if ((agora && agora.k === k) || (fila && fila.k === k)) return; if (fila) fila.fim(undefined); fila = { n: ++n, k, px, fim }; proximo(); }
  return { vale, pede, _st: () => ({ ruim, ocupado: !!agora, fila: !!fila, tempos }) };
})();
