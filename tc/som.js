/* Tiny Cats · os sons de videogame (8 bits). Sem arquivos: cada som é montado na hora com o WebAudio (ondas quadradas,
   triangulares e ruído), curto e baixinho.
   A escolha (ligado ou não, e o volume) fica neste navegador (localStorage "tinycats:sons-jogo"; o "tinycats:som" é o som dos dados da mesa ao vivo, à parte) e vale para o site inteiro:
   todas as páginas são do mesmo site e ficam sabendo pelo evento "storage". Começa ligado, em volume baixo.
   Dentro da casca, as páginas tocam pelo som da casca (window.top.TinySom): um só tocador para todas as abas.
   Uso: TinySom.tocar('dado' | 'critico' | 'falha' | 'trofeu' | 'fanfarra' | 'moeda' | 'clique' | 'passo' | 'revela' |
   'dano' | 'cura' | 'livro' | 'fogo' | 'erro'). */
(function () {
  if (window.TinySom) return;
  try { if (window.top !== window && window.top.TinySom) { window.TinySom = window.top.TinySom; return; } } catch (e) { /* outra origem: toca aqui */ }
  var CHAVE = 'tinycats:sons-jogo', PADRAO = { on: true, vol: 0.25 };
  function pref() {
    var v = null;
    try { v = JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch (e) { v = null; }
    if (!v || typeof v !== 'object') return { on: PADRAO.on, vol: PADRAO.vol };
    var vol = Number(v.vol);
    return { on: v.on !== false, vol: isFinite(vol) ? Math.max(0, Math.min(1, vol)) : PADRAO.vol };
  }
  var ctx = null, mestre = null, ouvintes = [];
  function audio() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); mestre = ctx.createGain(); mestre.connect(ctx.destination); } catch (e) { ctx = null; }
    return ctx;
  }
  // uma nota: forma, frequência (ou [de, até]), começo, duração e volume relativo
  function nota(forma, f, t0, dur, v) {
    var c = ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
    o.type = forma;
    if (Array.isArray(f)) { o.frequency.setValueAtTime(f[0], t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f[1]), t + dur); }
    else o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v || 0.5, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(mestre); o.start(t); o.stop(t + dur + 0.02);
  }
  var ruidoBuf = null;
  function ruido(t0, dur, v, passaAlta) {
    var c = ctx;
    if (!ruidoBuf) { ruidoBuf = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate); var d = ruidoBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    var s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), t = c.currentTime + t0;
    s.buffer = ruidoBuf; f.type = 'highpass'; f.frequency.value = passaAlta || 1000;
    g.gain.setValueAtTime(v || 0.3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(mestre); s.start(t); s.stop(t + dur + 0.02);
  }
  var arpejo = function (forma, fs, passo, dur, v) { for (var i = 0; i < fs.length; i++) nota(forma, fs[i], i * passo, dur, v); };
  var SONS = {
    clique: function () { nota('square', 880, 0, 0.04, 0.25); },
    passo: function () { nota('triangle', 220, 0, 0.05, 0.35); },
    dado: function () { for (var i = 0; i < 6; i++) { ruido(i * 0.055, 0.04, 0.25, 2500); nota('square', 300 + Math.random() * 500, i * 0.055, 0.03, 0.12); } },
    critico: function () { arpejo('square', [523, 659, 784, 1047, 1319], 0.07, 0.14, 0.3); nota('triangle', 1568, 0.35, 0.35, 0.3); },
    falha: function () { nota('square', [392, 98], 0, 0.6, 0.35); ruido(0, 0.3, 0.15, 200); },
    trofeu: function () { arpejo('square', [523, 659, 784], 0.09, 0.12, 0.28); nota('square', 1047, 0.27, 0.45, 0.3); nota('triangle', 523, 0.27, 0.45, 0.3); },
    fanfarra: function () { arpejo('square', [392, 392, 392, 523], 0.11, 0.1, 0.28); nota('square', 659, 0.44, 0.18, 0.28); nota('square', 784, 0.62, 0.5, 0.3); nota('triangle', 392, 0.62, 0.5, 0.3); },
    moeda: function () { nota('square', 988, 0, 0.07, 0.25); nota('square', 1319, 0.07, 0.3, 0.25); },
    revela: function () { arpejo('triangle', [660, 880, 1175, 1568, 2093], 0.05, 0.25, 0.22); },
    dano: function () { nota('square', [220, 70], 0, 0.18, 0.4); ruido(0, 0.12, 0.25, 400); },
    cura: function () { arpejo('triangle', [523, 784, 1047], 0.06, 0.2, 0.3); },
    livro: function () { ruido(0, 0.12, 0.12, 3000); ruido(0.1, 0.12, 0.1, 3500); nota('triangle', 784, 0.18, 0.2, 0.2); },
    fogo: function () { for (var i = 0; i < 4; i++) ruido(i * 0.07 + Math.random() * 0.03, 0.03, 0.12, 1800); },
    erro: function () { nota('square', 196, 0, 0.12, 0.3); nota('square', 147, 0.13, 0.2, 0.3); },
  };
  var ultimo = {};
  function tocar(qual) {
    var p = pref(), fn = SONS[qual];
    if (!p.on || !(p.vol > 0) || !fn) return false;
    var agora = Date.now();
    if (ultimo[qual] && agora - ultimo[qual] < 60) return false;     // o mesmo som duas vezes seguidas: um só
    ultimo[qual] = agora;
    var c = audio(); if (!c) return false;
    if (c.state === 'suspended') { try { c.resume(); } catch (e) { /* sem gesto ainda: fica quieto */ } }
    mestre.gain.value = p.vol * 0.6;
    try { fn(); } catch (e) { return false; }
    return true;
  }
  function definir(campos) {
    var p = pref();
    if (campos && typeof campos === 'object') { if ('on' in campos) p.on = !!campos.on; if ('vol' in campos) { var v = Number(campos.vol); if (isFinite(v)) p.vol = Math.max(0, Math.min(1, v)); } }
    try { localStorage.setItem(CHAVE, JSON.stringify(p)); } catch (e) { /* só nesta página */ }
    for (var i = 0; i < ouvintes.length; i++) { try { ouvintes[i](p); } catch (e) { console.error(e); } }
    return p;
  }
  window.addEventListener('storage', function (e) { if (e.key === CHAVE) { var p = pref(); for (var i = 0; i < ouvintes.length; i++) { try { ouvintes[i](p); } catch (er) { console.error(er); } } } });
  window.TinySom = { tocar: tocar, pref: pref, definir: definir, aoMudar: function (fn) { ouvintes.push(fn); }, SONS: Object.keys(SONS) };
})();
