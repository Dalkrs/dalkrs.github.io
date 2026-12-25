/* Fita Preta · a vida em batimentos e a munição contada (lote 446). Só desenho: devolve elementos prontos.
   TC_VIDA.pulso(epoca, fer, max, medo, parado)   o monitor: fita = o do hospital; hoje = o relógio; futuro = o visor do traje
   TC_VIDA.arma(epoca, arma)                      tambor, pente, cartuchos ou célula, com uma marca por tiro */
(() => {
  'use strict';
  const T = window.TC.terror, NS = 'http://www.w3.org/2000/svg';
  const s = (t, a, ...f) => { const e = document.createElementNS(NS, t); for (const k in a || {}) if (a[k] != null) e.setAttribute(k, a[k]); e.append(...f.flat()); return e; };
  const d = (cl, ...f) => { const e = document.createElement('div'); e.className = cl; e.append(...f.flat().filter(x => x != null)); return e; };
  const COR = { bem: '#86c08c', cuidado: '#dcb24c', perigo: '#e2493c', caido: '#e2493c' };
  // um batimento tem 100 de largura; quanto pior, mais baixo e mais torto
  function traco(st, desl) {
    if (st === 'caido') return 'M0 30L200 30.6L400 30';
    const um = { bem: [[30, 0], [35, -5], [40, 0], [46, 4], [50, -24], [54, 17], [58, 0], [70, -7], [78, 0]], cuidado: [[24, 0], [29, -4], [34, 0], [40, 5], [44, -19], [49, 14], [54, 0], [64, -9], [72, 0]], perigo: [[16, 0], [22, 3], [27, -14], [31, 10], [36, -2], [52, 0], [58, 4], [62, -9], [67, 6], [72, 0]] }[st];
    let p = 'M0 30'; for (let b = 0; b < 4; b++) for (const [x, y] of um) p += 'L' + (b * 100 + x) + ' ' + (30 + y * (desl || 1)).toFixed(1); return p + 'L400 30';
  }
  function pulso(ep, fer, max, medo, parado) {
    const v = T.vida(fer, max), bpm = T.bpm(fer, max, medo), cor = COR[v.k], dur = bpm ? 60 / bpm : 1, id = 'm' + Math.random().toString(36).slice(2, 8);
    const g = s('g', { class: bpm && !parado ? 'corre' : '', style: bpm && !parado ? `animation-duration:${dur.toFixed(2)}s;animation-delay:-${((Date.now() / 1000) % dur).toFixed(2)}s` : null }, s('path', { d: traco(v.k), fill: 'none', stroke: cor, 'stroke-width': ep === 'hoje' ? 2 : 2.6, 'stroke-linejoin': 'round', 'vector-effect': 'non-scaling-stroke' }), ep === 'futuro' ? s('path', { d: traco(v.k, 0.4), fill: 'none', stroke: '#6fc7d6', 'stroke-width': 1.2, opacity: 0.6, transform: 'translate(8 16)', 'vector-effect': 'non-scaling-stroke' }) : '');
    const tela = s('svg', { viewBox: '0 0 300 60', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, s('defs', {}, s('linearGradient', { id, gradientUnits: 'userSpaceOnUse', x1: 0, x2: 300, y1: 0, y2: 0 }, s('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': 0.08 }), s('stop', { offset: 0.75, 'stop-color': '#fff', 'stop-opacity': 1 })), s('mask', { id: id + 'k', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 300, height: 60 }, s('rect', { x: 0, y: 0, width: 300, height: 60, fill: `url(#${id})` }))), s('g', { mask: `url(#${id}k)` }, g));
    const nome = { bem: 'Bem', cuidado: 'Cuidado', perigo: 'Perigo', caido: 'Sem pulso' }, nomeF = { bem: 'Sinais estáveis', cuidado: 'Sinais alterados', perigo: 'Sinais críticos', caido: 'Sem sinais' };
    const est = d('est'); est.textContent = (ep === 'futuro' ? nomeF : nome)[v.k]; est.style.color = cor; const b = d('bpm'), n = document.createElement('b'), u = document.createElement('small'); n.textContent = bpm ? String(bpm) : '0'; u.textContent = 'bpm'; b.append(n, u); b.style.color = cor;
    const co = ep === 'hoje' ? s('svg', { viewBox: '0 0 24 24', class: 'coracao' + (bpm && !parado ? ' bate' : ''), style: `animation-duration:${dur.toFixed(2)}s`, 'aria-hidden': 'true' }, s('path', { d: 'M12 21S3 14.5 3 8.6A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 9 2.6C21 14.5 12 21 12 21z', fill: cor })) : null;
    const seg = d('seg', Array.from({ length: max }, (_, i) => { const e = document.createElement('i'); if (i < max - fer) e.style.background = cor; return e; }));
    const cx = d('pulso p-' + ep + ' v-' + v.k, d('cab', co, est, b), d('onda', tela), seg); cx.setAttribute('role', 'img'); cx.setAttribute('aria-label', `${est.textContent}. ${fer} de ${max} ferimentos. ${bpm} batimentos por minuto`); return cx;
  }

  /* ---------------- a munição ---------------- */
  const giro = new Map();          // de que ângulo cada tambor vem, para ele girar um passo no tiro
  function tambor(a) {
    const p = 360 / a.cap, ang = -(a.cap - a.mun) * p, de = giro.has(a.id) ? giro.get(a.id) : ang; giro.set(a.id, ang); const r = a.cap > 6 ? 30 : 28, f = a.cap > 6 ? 8.5 : 11;
    const g = s('g', { class: de !== ang ? 'gira' : '', style: `transform-origin:50px 50px;transform:rotate(${ang}deg);--de:${de}deg;--ate:${ang}deg` }, s('circle', { cx: 50, cy: 50, r: 45, fill: '#33383a', stroke: '#0c0e0f', 'stroke-width': 3 }), Array.from({ length: a.cap }, (_, i) => { const t = ((i + 0.5) * p - 90) * Math.PI / 180; return s('circle', { cx: 50 + Math.cos(t) * 46, cy: 50 + Math.sin(t) * 46, r: 5.5, fill: '#aeb09d', class: 'fundo' }); }),
      Array.from({ length: a.cap }, (_, i) => { const t = (i * p - 90) * Math.PI / 180, x = 50 + Math.cos(t) * r, y = 50 + Math.sin(t) * r, cheia = i >= a.cap - a.mun; return s('g', {}, s('circle', { cx: x, cy: y, r: f, fill: cheia ? '#c79a45' : '#0a0b0c', stroke: '#17191a', 'stroke-width': 2 }), cheia ? [s('circle', { cx: x, cy: y, r: f * 0.68, fill: 'none', stroke: '#8a6526', 'stroke-width': 1.4 }), s('circle', { cx: x, cy: y, r: f * 0.32, fill: '#e6c987' })] : ''); }), s('circle', { cx: 50, cy: 50, r: 7, fill: '#191c1d', stroke: '#555b5c', 'stroke-width': 2 }));
    return s('svg', { viewBox: '0 0 100 104', class: 'mun tambor' }, g, s('path', { d: 'M50 1l5 -0h-10z', fill: 'none' }), s('path', { d: 'M44 0h12l-6 9z', fill: '#a8261d' }));
  }
  function pente(a) {
    const n = a.cap, duplo = n > 9, passo = 104 / n, h = Math.min(13, duplo ? passo * 1.75 : passo * 0.86);
    return s('svg', { viewBox: '0 0 84 134', class: 'mun pente' }, s('path', { d: 'M12 6H70L74 122H20z', fill: '#24292b', stroke: '#0c0e0f', 'stroke-width': 3 }), s('path', { d: 'M18 12H64L67 116H25z', fill: '#0b0d0e' }), s('rect', { x: 15, y: 121, width: 64, height: 9, rx: 2, fill: '#3a4042', stroke: '#0c0e0f', 'stroke-width': 2 }),
      Array.from({ length: n }, (_, i) => { const y = 14 + i * passo, cheia = i >= n - a.mun, x = 21 + i * passo * 0.055 + (duplo ? (i % 2) * 8 : 2), w = duplo ? 32 : 36; return cheia ? s('g', {}, s('rect', { x, y, width: w * 0.68, height: h, rx: 1.5, fill: '#c79a45', stroke: '#5c431a', 'stroke-width': 1 }), s('path', { d: `M${x + w * 0.68} ${y + 0.5}q${w * 0.3} ${h * 0.1} ${w * 0.32} ${h / 2 - 0.5}q0 ${h * 0.4} ${-w * 0.32} ${h / 2 - 0.5}z`, fill: '#a8603a', stroke: '#4e2a18', 'stroke-width': 1 }), s('rect', { x, y, width: 2.4, height: h, fill: '#8a6526' })) : duplo && i % 2 ? '' : s('rect', { x, y: y + h * 0.4, width: w, height: 1.4, fill: '#23292b' }); }));
  }
  function cartuchos(a) { const L = 24; return s('svg', { viewBox: `0 0 ${a.cap * L + 6} 74`, class: 'mun cart', style: `width:${Math.min(230, a.cap * 34 + 8)}px` }, Array.from({ length: a.cap }, (_, i) => { const x = 4 + i * L, cheia = i < a.mun; return cheia ? s('g', {}, s('rect', { x, y: 4, width: 18, height: 50, rx: 3, fill: '#9a261d', stroke: '#3c0f0b', 'stroke-width': 1.5 }), s('rect', { x: x + 3, y: 7, width: 3, height: 44, fill: '#c8503f' }), s('rect', { x: x - 1, y: 52, width: 20, height: 17, rx: 1.5, fill: '#c79a45', stroke: '#5c431a', 'stroke-width': 1.5 })) : s('rect', { x, y: 4, width: 18, height: 64, rx: 3, fill: 'none', stroke: 'currentColor', opacity: 0.4, 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }); })); }
  function celula(a) {
    const n = a.cap, q = a.mun / n, cor = q > 0.5 ? '#6fd3e0' : q > 0.2 ? '#dcb24c' : '#e2493c', h = 92 / n;
    return s('svg', { viewBox: '0 0 74 128', class: 'mun celula' }, s('path', { d: 'M25 2h24v8h-24z', fill: '#4a5558' }), s('path', { d: 'M12 10H62L70 20V112L62 124H12L4 112V20z', fill: '#11191c', stroke: '#4a5558', 'stroke-width': 3 }), s('path', { d: 'M4 40h6M4 64h6M4 88h6M64 40h6M64 64h6M64 88h6', stroke: '#4a5558', 'stroke-width': 3 }),
      Array.from({ length: n }, (_, i) => { const cheia = i >= n - a.mun; return s('rect', { x: 16, y: 20 + i * h, width: 42, height: Math.max(3, h - 2.5), fill: cheia ? cor : '#1b2529', style: cheia ? `filter:drop-shadow(0 0 3px ${cor})` : null }); }));
  }
  // a seta (besta, arpão): na arma ou não. o tanque (lança-chamas, espuma): uma faixa por uso. o que não atira: o desenho dele
  function flecha(a) { const on = a.mun > 0, ar = a.k === 'arpao', c = on ? (ar ? '#8f9a9d' : '#8a6a3c') : 'none', tr = on ? '#17191a' : 'currentColor', x = on ? {} : { 'stroke-dasharray': '4 3', opacity: 0.45 }, S = (d2, f) => s('path', Object.assign({ d: d2, fill: on ? f : 'none', stroke: tr, 'stroke-width': 2, 'stroke-linejoin': 'round' }, x)); return s('svg', { viewBox: '0 0 130 46', class: 'mun cart', style: 'width:150px' }, S('M14 20H102V26H14z', c), S(ar ? 'M100 10L126 23L100 36L106 23z' : 'M100 13L122 23L100 33z', '#aeb4b2'), ar ? S('M2 17h14v12H2z', '#59656a') : [S('M4 10L20 20H8z', '#8f2f25'), S('M4 36L20 26H8z', '#8f2f25')]); }
  function tanque(a) { const n = a.cap, h = 86 / n, cor = a.k === 'espuma' ? '#9fd0d6' : '#e08a35'; return s('svg', { viewBox: '0 0 66 128', class: 'mun' }, s('path', { d: 'M24 2h18v10h-18z', fill: '#7f858a', stroke: '#0c0e0f', 'stroke-width': 2 }), s('rect', { x: 5, y: 12, width: 56, height: 112, rx: 13, fill: a.k === 'espuma' ? '#3c4a4f' : '#7c2f27', stroke: '#0c0e0f', 'stroke-width': 3 }), s('rect', { x: 17, y: 25, width: 32, height: 90, rx: 4, fill: '#0b0d0e' }), Array.from({ length: n }, (_, i) => s('rect', { x: 20, y: 28 + i * h, width: 26, height: h - 4, fill: i >= n - a.mun ? cor : '#23292b' }))); }
  function corpo(a, ep) { const c = window.TC_GAVETA.icone({ t: 'arma', k: a.k }, ep); c.style.cssText = 'width:96px;image-rendering:pixelated'; return c; }
  function arma(ep, a) { const f = { tambor, pente, cartuchos, celula, flecha, tanque, corpo }[a.v] || pente, e = f(a, ep), cx = d('caixa-mun', e); cx.setAttribute('role', 'img'); cx.setAttribute('aria-label', a.v === 'corpo' ? a.n : a.mun + ' de ' + a.cap); return cx; }
  // a lanterna: dez barras
  function pilha(n) { const cor = n > 5 ? '#5d8a4a' : n > 2 ? '#b98a2a' : '#8f1d17', e = d('bat', Array.from({ length: T.PILHA_MAX }, (_, i) => { const x = document.createElement('i'); if (i < n) x.style.background = cor; return x; })); e.setAttribute('role', 'img'); e.setAttribute('aria-label', 'Lanterna: ' + n + ' de ' + T.PILHA_MAX); return e; }
  window.TC_VIDA = { pulso, arma, pilha };
})();
