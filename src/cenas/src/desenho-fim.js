// (lote 535) o fim do ajudante: recebe um plano, desenha e devolve a imagem com o que se mexe nela
self.onmessage = ev => {
  const { n, px, so } = ev.data;
  try {
    const cv = PixelMapa.desenhar(px), passa = [];
    const troca = (v, f) => { if (typeof v === 'function') return undefined; if (v instanceof OffscreenCanvas) { const b = v.transferToImageBitmap(); passa.push(b); return b; } if (!v || typeof v !== 'object' || ArrayBuffer.isView(v) || f > 5) return v; if (Array.isArray(v)) return v.length && typeof v[0] === 'object' ? v.map(x => troca(x, f + 1)) : v; const o = {}; for (const k in v) o[k] = troca(v[k], f + 1); return o; };
    const fx = so ? null : troca(cv._fx, 0), tetos = troca(cv._tetos, 0), bm = cv.transferToImageBitmap(); passa.push(bm);
    self.postMessage({ n, bm, fx, tetos }, passa);
  } catch (e) { self.postMessage({ n, erro: String((e && e.stack) || e).slice(0, 500) }); }
};
