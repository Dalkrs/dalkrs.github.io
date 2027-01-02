/* ---------------------------------------------------------------
   06zz. O DESENHISTA (lote 535) — o mapa em pixel desenhado fora da tela, num ajudante (Web Worker): abrir um mapa grande, ou
   andar para um pedaço novo do mundo, não congela mais a página. O ajudante roda os mesmos arquivos do desenho (06z*), juntos em
   cenas/js/desenho.js. Enquanto ele trabalha, a tela mostra o desenho anterior; se ele falhar, desenha-se como antes, aqui mesmo.
   A cena aberta passa por aqui e, desde o lote 593, a prévia da janela "Gerar um lugar" também (pega): a janela mostra primeiro o
   desenho simples e troca pelo em pixel quando ele chega. Os quadros e as outras prévias querem o desenho na hora.
   --------------------------------------------------------------- */
const Desenhista = (() => {
  const MIN = 1800, dbg = /[?&]debug\b/.test(location.search) && !/[?&]fora\b/.test(location.search);
  let lista = [], ouve = null; const prontas = new Map(), espera = new Set();
  let w = null, ruim = dbg || typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined', agora = null, fila = null, n = 0; const tempos = [];
  // os quadros que vieram do ajudante viram telas comuns (quem usa lê e escreve nelas)
  const tela = b => { const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); if (b.close) b.close(); return c; };
  function volta(v, f) { if (typeof ImageBitmap !== 'undefined' && v instanceof ImageBitmap) return tela(v); if (!v || typeof v !== 'object' || ArrayBuffer.isView(v) || f > 5) return v; if (Array.isArray(v)) { if (v.length && typeof v[0] === 'object') for (let i = 0; i < v.length; i++) v[i] = volta(v[i], f + 1); return v; } for (const k in v) if (v[k] && typeof v[k] === 'object') v[k] = volta(v[k], f + 1); return v; }
  function falhou(e) { console.warn('O desenho fora da tela falhou; daqui em diante, na tela.', e); ruim = true; try { if (w) w.terminate(); } catch (x) { /* já foi */ } w = null; const l = [agora, fila].concat(lista).filter(Boolean); agora = fila = null; lista = []; for (const p of l) p.fim(null); }
  function liga() {
    const src = document.documentElement.dataset.desenho; if (!src) { ruim = true; return false; }
    try { w = new Worker(src); } catch (e) { ruim = true; return false; }
    w.onerror = e => falhou(e.message || e); w.onmessage = ev => { const d = ev.data; if (!agora || d.n !== agora.n) return; if (d.erro) return falhou(d.erro); const p = agora; agora = null; tempos.push(Math.round(performance.now() - p.t)); let cv = null; try { cv = tela(d.bm); cv._fx = volta(d.fx, 0); cv._tetos = volta(d.tetos, 0); } catch (e) { return falhou(e); } p.fim(cv); proximo(); };
    return true;
  }
  function proximo() { if (agora || (!fila && !lista.length) || ruim) return; const tira = () => { if (fila) { const p = fila; fila = null; return p; } return lista.shift(); }; if (!w && !liga()) { const l = [fila].concat(lista).filter(Boolean); fila = null; lista = []; l.forEach(p => p.fim(null)); return; } agora = tira(); agora.t = performance.now(); try { w.postMessage({ n: agora.n, px: agora.px, so: agora.so }); } catch (e) { falhou(e); } }
  const vale = (sc, px) => !ruim && !!sc && px.W * px.H >= MIN && Store.S.current === sc.id && Store.S.scenes[sc.id] === sc;
  // pede um desenho; só o último pedido de cada vez espera na fila. fim(cv | null)
  function pede(k, px, fim) { if ((agora && agora.k === k) || (fila && fila.k === k)) return; if (fila) fila.fim(undefined); fila = { n: ++n, k, px, fim }; proximo(); }
  /* (lote 593) o desenho de um plano para a prévia: pronto, ou null enquanto o ajudante trabalha (e aí avisa quem pediu). Fora da
     janela, ou sem o ajudante, sai na hora, como sempre */
  function pega(pl) {
    const s = JSON.stringify(pl), k = hashStr(s) + ':' + s.length, ja = prontas.get(k); if (ja) { prontas.delete(k); prontas.set(k, ja); return ja; }
    const guarda = cv => { prontas.set(k, cv); if (prontas.size > 16) prontas.delete(prontas.keys().next().value); return cv; };
    if (ruim || !ouve) return guarda(PixelMapa.desenhar(pl));
    if (!espera.has(k)) { const avisa = ouve; espera.add(k); lista.push({ n: ++n, k: 'p' + k, px: JSON.parse(s), so: 1, fim: cv => { espera.delete(k); if (cv) guarda(cv); avisa(); } }); proximo(); } return null;
  }
  // roda fn (a pintura da prévia) com os desenhos indo para o ajudante; avisa: chamada quando cada um chega. Os pedidos velhos que não começaram saem
  function naPrevia(fn, avisa, novo) { if (novo) { for (const p of lista) espera.delete(p.k.slice(1)); lista = []; } const a = ouve; ouve = avisa; try { return fn(); } finally { ouve = a; } }
  return { vale, pede, pega, naPrevia, esperando: () => espera.size > 0, _st: () => ({ ruim, ocupado: !!agora, fila: !!fila, tempos }) };
})();
